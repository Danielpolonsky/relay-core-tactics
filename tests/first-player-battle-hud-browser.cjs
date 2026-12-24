// Actual browser + actual production route handlers + isolated local SQLite/D1 API adapter.
// The only request interception substitutes the transport boundary (loopback sockets can be
// blocked in cloud runners); no API response or account/match outcome is fabricated.
const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs'),{chromium}=playwright,{DatabaseSync}=require('node:sqlite'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const origin='https://relay-fixture.test',out=process.env.RELAY_AUTH_QA_OUT||path.join(__dirname,'../artifacts/battle-hud-firstplayer');fs.mkdirSync(out,{recursive:true});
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
 const browser=await chromium.launch(browserLaunchOptions());let failPoll=false,delayCommand=false;
 const open=async(w=390,height=844)=>{const ctx=await browser.newContext({viewport:{width:w,height},deviceScaleFactor:1,hasTouch:w<700,isMobile:w<700,reducedMotion:'reduce',serviceWorkers:'block'});await ctx.addInitScript(()=>{localStorage.setItem('relay.settings.v1',JSON.stringify({motion:false,coach:99,confirmActions:true}));});const p=await ctx.newPage();
  p.on('pageerror',e=>errors.push(e.message));p.on('requestfailed',r=>{if(!r.failure()?.errorText?.includes('ERR_ABORTED'))failed.push(r.url());});
  await p.route(origin+'/**',async route=>{const rq=route.request(),u=new URL(rq.url()),hnd=u.pathname.startsWith('/api/auth/google/')?google:handlers[u.pathname];
   if(hnd){try{if(failPoll&&u.pathname==='/api/ranked'&&rq.method()==='GET'){await route.fulfill({status:503,body:'temporarily unavailable'});return;}if(delayCommand&&u.pathname==='/api/ranked'&&rq.method()==='POST'){await new Promise(r=>setTimeout(r,1800));}at+=1600;const b=rq.postDataBuffer(),req=new Request(rq.url(),{method:rq.method(),headers:rq.headers(),...(b?{body:b}:{})});const resp=await hnd(req);let bytes=Buffer.from(await resp.arrayBuffer());const body=b?JSON.parse(b):null;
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
 const visible=async(p,sel)=>{await p.locator(sel).waitFor({state:'visible',timeout:20000});const box=await p.locator(sel).boundingBox();const v=p.viewportSize();assert(box.width>0&&box.height>0&&box.x>=-1&&box.y>=-1&&box.x+box.width<=v.width+1&&box.y+box.height<=v.height+1,JSON.stringify({sel,box,v}));return box;};
 async function inspect(p,tag){
   const a=await api(p,'/api/ranked'),r=a.room;assert.equal(a.status,'matched');
   for(const [side,team] of [['south',r.you],['north',E.other(r.you)]]){
     const g=E.general(r.state,team);assert((await p.locator('#art-'+side).getAttribute('aria-label')).startsWith(E.CH[g.characterId].name));
     await visible(p,'#art-'+side);await visible(p,'#battle-seat-'+side);
     assert(await p.locator('#battle-seat-'+side).innerText());
   }
   await visible(p,'#energy');await visible(p,'#hand-view-toggle');
   assert.equal(await p.locator('#battle-seat-south .battle-seat-turn').count(),r.state.activeTeam===r.you?1:0);
   assert.equal(await p.locator('#battle-seat-north .battle-seat-turn').count(),r.state.activeTeam!==r.you?1:0);
   await SS(p,tag);proof.push({tag,active:r.state.activeTeam,seat:r.you});return r;
 }
 try{
 E.configure(JSON.parse(fs.readFileSync(path.join(dist,'content.json'))));
 for(const [w,h] of [[390,759],[320,568]]){
  const {ctx,p}=await open(w,h);await create(p,'hudfirst'+w,0,false);
  await p.locator('[data-rival="aliens-spore-nursery"]').click();
  await p.waitForURL(u=>u.searchParams.get('campaign')==='battle',{timeout:90000});
  await p.waitForSelector('#art-south',{state:'visible',timeout:90000});
  await p.waitForSelector('#battle-entry',{state:'hidden',timeout:30000});
  await p.waitForSelector('#match-turn-note',{state:'hidden',timeout:30000});
  const r=await inspect(p,'start-'+w);assert.equal(await p.locator('#online-bar').isVisible(),false,'quiet connected ribbon should not be visible');
  await visible(p,'#battle-deploy-hint');assert(await p.locator('#return-status').isVisible(),'new empty board opens crew tray');
  const u=E.units(r.state).find(u=>u.team===r.you&&E.canDeploy(r.state,u)&&E.deployCost(r.state,u)===r.state.players[r.you].energy);
  assert(u,'fixture has affordable exact-cost crew');
  await p.locator('[data-deploy-pick="'+u.id+'"]').click();
  const target=p.locator('[data-hex].available').first();await target.click();
  await visible(p,'#confirm');await SS(p,'deploy-confirm-'+w);
  delayCommand=true;await p.locator('#confirm').click();
  await visible(p,'#battle-network-note');assert.match(await p.locator('#battle-network-note').innerText(),/Sending move/);await visible(p,'#art-south');await visible(p,'#energy');await SS(p,'pending-'+w);delayCommand=false;
  await p.waitForFunction(()=>document.querySelector('#energy .ec-now')?.textContent==='0',{},{timeout:30000});
  assert(await p.locator('[data-deploy-pick].poor').count()>0,'unaffordable crew is grey');
  await p.locator('#hand-view-toggle').click();await visible(p,'#cycle-side');
  const before=await api(p,'/api/ranked'),hand=before.room.state.players[r.you].hand;
  const cards=await p.locator('#hand [data-card]').all();assert(cards.length>0);
  const grey=await p.locator('#hand [data-card].disabled,#hand [data-card].dim,#hand [data-card].unaffordable,#hand [data-card].poor,#hand [data-card].unplayable').count();
  assert.equal(grey,cards.length,'all unaffordable action cards are grey at zero energy');await SS(p,'zero-energy-'+w);
  await p.locator('#cycle-side').click();assert(await p.locator('#cycle-side').getAttribute('aria-pressed')==='true');
  await p.locator('[data-card="'+hand[0]+'"]').click();
  await p.waitForFunction(()=>document.querySelector('#cycle-side').hidden,{},{timeout:30000});
  const after=await api(p,'/api/ranked');assert.equal(after.room.state.players[r.you].cyclesUsed,1);assert(!after.room.state.players[r.you].hand.includes(hand[0]));assert.equal(after.room.state.players[r.you].energy,0);
  await inspect(p,'cycled-zero-'+w);
  proof.push({tag:'zero-energy-cycle-'+w,grayCandidateCount:grey,energy:0,cyclesUsed:1});
  failPoll=true;await p.waitForSelector('#battle-network-note:not([hidden])',{state:'visible',timeout:30000});assert.match(await p.locator('#battle-network-note').innerText(),/Reconnecting/);await visible(p,'#art-south');await visible(p,'#energy');await SS(p,'reconnecting-'+w);
  failPoll=false;await p.waitForSelector('#battle-network-note',{state:'hidden',timeout:30000});await inspect(p,'recovered-'+w);
  await ctx.close();console.log('PASS '+w+'x'+h);
 }
 assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);console.log(JSON.stringify(proof,null,2));
 }finally{fs.writeFileSync(path.join(out,'proof.json'),JSON.stringify({proof,errors,failed,sent},null,2));await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
