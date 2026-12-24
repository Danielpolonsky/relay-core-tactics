// Actual browser + actual production route handlers + isolated local SQLite/D1 API adapter.
// The only request interception substitutes the transport boundary (loopback sockets can be
// blocked in cloud runners); no API response or account/match outcome is fabricated.
const {chromium}=require('playwright'),{DatabaseSync}=require('node:sqlite'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const origin='https://relay-fixture.test',out=process.env.RELAY_AUTH_QA_OUT||path.join(__dirname,'../artifacts/account-release');fs.mkdirSync(out,{recursive:true});
(async()=>{
 const [E,{createProgressionAuthority},{createAccountsHandler},{cloudflareStore},{createRoomsHandler},{stagingProgressionCatalog,releaseProgressionCatalog},{LIVE_REWARD_POLICY}]=await Promise.all([import('../dist/engine.js'),import('../server/progression-authority.mjs'),import('../server/accounts.mjs'),import('../server/cloudflare-store.mjs'),import('../server/rooms.mjs'),import('../server/progression-catalog.mjs'),import('../server/release-economy.mjs')]);
 const release=true,c=release?releaseProgressionCatalog():stagingProgressionCatalog(),sqlite=new DatabaseSync(':memory:');
 sqlite.exec(fs.readFileSync(path.join(__dirname,'../migrations/0001_relay_records.sql'),'utf8'));
 const db={withSession(){return this;},prepare(sql){return{bind(...args){return{async first(){return sqlite.prepare(sql).get(...args)||null;}}}}}};
 let at=Date.parse('2026-12-23T16:00:00Z'),nonce=0;
 const accounts=createAccountsHandler(cloudflareStore(db,'accounts'),{now:()=>at,signupLimit:100});
 const seed=id=>Array.from(id).reduce((a,x)=>(Math.imul(a,31)+x.charCodeAt(0))>>>0,431)||1;
 const h=createProgressionAuthority({store:cloudflareStore(db,'progression'),accountsHandler:accounts,catalog:c,policy:release?LIVE_REWARD_POLICY:{...LIVE_REWARD_POLICY,status:'private-test'},allowPrivateTest:!release,now:()=>at,rng:max=>0,journalOptions:{seedFor:s=>seed(s.stageId||'squirrels-stash-keepers'),firstFor:()=> 'S'},matchmakerOptions:{idFor:()=>('browser-'+String(++nonce).padStart(10,'0')),coin:()=>0}});
 const rooms=createRoomsHandler(cloudflareStore(db,'rooms'),{now:()=>at,collectionService:h.collectionRoomService});
 const {createGoogleAuthHandler,googleOAuthConfig}=await import('../server/google-auth.mjs');const google=createGoogleAuthHandler({accountStore:cloudflareStore(db,'accounts'),providerStore:cloudflareStore(db,'google-auth'),config:googleOAuthConfig({})});
 const handlers={'/.netlify/functions/relay-accounts':accounts,'/api/accounts':accounts,'/.netlify/functions/relay-rooms':rooms,'/api/rooms':rooms,'/api/progression':h.handler,'/api/ranked':h.handler,'/api/chests':h.handler};
 const mime={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.ttf':'font/ttf','.png':'image/png','.webp':'image/webp','.webmanifest':'application/manifest+json'};
 const dist=path.resolve(__dirname,'../dist'),errors=[],failed=[],sent=[],evidence=[];
 const browser=await chromium.launch({headless:true,...process.env.CHROME_BIN&&{executablePath:process.env.CHROME_BIN},args:['--no-sandbox','--disable-dev-shm-usage']});
 const open=async(w=390,height=844)=>{const ctx=await browser.newContext({viewport:{width:w,height},deviceScaleFactor:1,hasTouch:w<700,isMobile:w<700,reducedMotion:'reduce',serviceWorkers:'block'});await ctx.addInitScript(()=>{localStorage.setItem('relay.settings.v1',JSON.stringify({motion:false,coach:99,confirmActions:true}));});const p=await ctx.newPage();
  p.on('pageerror',e=>errors.push(e.message));p.on('requestfailed',r=>{if(!r.failure()?.errorText?.includes('ERR_ABORTED'))failed.push(r.url());});
  await p.route(origin+'/**',async route=>{const rq=route.request(),u=new URL(rq.url()),hnd=u.pathname.startsWith('/api/auth/google/')?google:handlers[u.pathname];
   if(hnd){try{at+=1600;const b=rq.postDataBuffer(),req=new Request(rq.url(),{method:rq.method(),headers:rq.headers(),...(b?{body:b}:{})});const resp=await hnd(req);let bytes=Buffer.from(await resp.arrayBuffer());const body=b?JSON.parse(b):null;
    sent.push({path:u.pathname,op:body?.op??'GET',status:resp.status,command:body?.command?.type??null});await route.fulfill({status:resp.status,headers:Object.fromEntries(resp.headers),body:bytes});}catch(e){errors.push('handler:'+e.message);await route.fulfill({status:500,body:'error'});}return;}
   try{const f=path.resolve(dist,'.'+(u.pathname.endsWith('/')?u.pathname+'index.html':u.pathname));if(!f.startsWith(dist+path.sep))throw Error('invalid');await route.fulfill({status:200,contentType:mime[path.extname(f)]||'application/octet-stream',body:fs.readFileSync(f)});}catch(e){failed.push(u.pathname);await route.fulfill({status:404,body:'Not found'});}
  });return {ctx,p};
 };
 const SS=(p,name)=>p.screenshot({path:path.join(out,name+'.png')});
 const token=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('relay.account.v1')).token);
 const api=(p,path,body)=>p.evaluate(async({path,body})=>{const token=JSON.parse(localStorage.getItem('relay.account.v1')).token;const r=await fetch(path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});return {code:r.status,...await r.json()};},{path,body});
 const profile=p=>api(p,'/api/progression');
 const go=async(p,url='/')=>{await p.goto(origin+url,{waitUntil:'domcontentloaded'});await p.waitForSelector('#battle',{timeout:60000});};
 const create=async(p,name,starter,direct=false)=>{if(direct){await p.goto(origin+'/?play=ranked');await p.waitForSelector('#play-create');}else{await go(p);await p.click('#battle');}await p.click('#play-create');await p.fill('#acct-user',name);await p.fill('#acct-pass','origin-fixture-password');await p.locator('#account-submit').focus();await p.keyboard.press('Enter');await p.waitForURL(u=>u.pathname.endsWith('/campaign/')&&(!direct||u.searchParams.get('play')==='ranked'),{timeout:90000});await p.waitForSelector('[data-pick="'+starter+'"]',{timeout:60000});assert((await profile(p)).campaign.needsStarter);await SS(p,name+'-starter');await p.click('[data-pick="'+starter+'"]');await p.click('[data-confirm]');if(direct){await p.waitForURL(u=>u.pathname==='/'&&u.searchParams.get('play')==='ranked');await p.waitForSelector('#ranked-start');await SS(p,name+'-direct-ranked');}else{await p.waitForSelector('[data-rival]');await SS(p,name+'-trail');}assert.equal((await profile(p)).campaign.needsStarter,false);};

 const proof=[];
 async function check(p,tag){
 const x=await api(p,'/api/ranked');assert.equal(x.status,'matched');const room=x.room;const g=Object.values(room.state.units).find(u=>u.isGeneral&&u.team===room.you),base=E.CH[g.characterId].ability,cost=g.training?.stats?.['ability.energy']??base.energy,expected=base.name+' · general command · '+cost+' energy';
 await p.waitForFunction(({expected,mine})=>document.querySelector('#general-command')?.getAttribute('aria-label')?.startsWith(expected)&&document.querySelector('#end-turn')?.disabled===!mine,{expected,mine:room.state.activeTeam===room.you});
 const ui=await p.locator('#general-command').evaluate(e=>({label:e.getAttribute('aria-label'),title:e.title,disabled:e.disabled,paint:e.querySelector('.enamel')?.outerHTML?.slice(0,200)}));
 assert(ui.label.startsWith(expected));assert.equal(ui.disabled,room.state.activeTeam!==room.you);
 assert(ui.title.startsWith(base.name+' · '+cost+' energy'));
 assert.equal(await p.locator('#energy .ec-now').textContent(),String(room.state.players[room.you].energy));assert.equal(await p.locator('#energy .ec-max').textContent(),' / '+E.energyAllowance(room.state,room.you));
 proof.push({tag,seat:room.you,active:room.state.activeTeam,general:g.characterId,cost,ui,revision:room.revision});await SS(p,tag);return room;
 }
 try{
 E.configure(JSON.parse(fs.readFileSync(path.join(dist,'content.json'))));
 const a=await open(390,844),b=await open(320,568);
 await create(a.p,'hudfixcircuit',0,true);await create(b.p,'hudfixbloom',1,true);
 await a.p.locator('#ranked-start').click();await b.p.locator('#ranked-start').click();
 for(const {p} of [a,b]){await p.waitForSelector('#online-bar',{timeout:60000});await p.waitForSelector('#battle-entry',{state:'hidden',timeout:30000});await p.waitForSelector('#match-turn-note',{state:'hidden',timeout:30000});}
 const ar=await check(a.p,'before-turn-390'),br=await check(b.p,'before-turn-320');assert.equal(ar.id,br.id);assert.notEqual(ar.you,br.you);
 const first=ar.state.activeTeam===ar.you?a.p:b.p,waiting=first===a.p?b.p:a.p;
 // Spend real energy so rival HUD cannot accidentally pass equality on equal initial values.
 if(!await first.locator('[data-deploy-pick]:visible').count())await first.locator('#hand-view-toggle').click();
 await first.locator('[data-deploy-pick].ready:visible').first().click();await first.locator('[data-hex].available').first().click();if(await first.locator('#confirm').isVisible())await first.locator('#confirm').click();
 await first.waitForFunction(()=>document.querySelector('#energy .ec-now')?.textContent!=='2');await check(first,'spent-active');await check(waiting,'spent-waiting');
 await first.locator('#end-turn').click();await waiting.waitForFunction(()=>!document.querySelector('#end-turn').disabled);
 await check(a.p,'after-turn-390');await check(b.p,'after-turn-320');
 await first.reload({waitUntil:'domcontentloaded'});await first.waitForSelector('#battle, #online-bar, #ranked-start',{timeout:60000});
 if(!await first.locator('#online-bar').isVisible()&&await first.locator('#resume-online').isVisible())await first.locator('#resume-online').click();else if(!await first.locator('#online-bar').isVisible()&&await first.locator('#battle').isVisible()){await first.locator('#battle').click();if(await first.locator('#battle-resume').isVisible())await first.locator('#battle-resume').click();}
 await first.waitForSelector('#online-bar',{timeout:60000});await check(first,'reconnected-own-hud');
 const n=sent.filter(x=>x.op==='command').length;await first.locator('#general-command').evaluate(e=>e.click());await first.waitForTimeout(600);assert.equal(sent.filter(x=>x.op==='command').length,n,'waiting seat must not submit rival general');
 assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);console.log(JSON.stringify(proof,null,2));
 }finally{fs.writeFileSync(path.join(out,'proof.json'),JSON.stringify({proof,errors,failed,sent},null,2));await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
