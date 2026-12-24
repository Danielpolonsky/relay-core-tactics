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
 let dist=path.resolve(__dirname,'../dist'),errors=[],failed=[],sent=[],evidence=[];
 const browser=await chromium.launch({headless:true,...process.env.CHROME_BIN&&{executablePath:process.env.CHROME_BIN},args:['--no-sandbox','--disable-dev-shm-usage']});
 const open=async(w=390,height=844)=>{const ctx=await browser.newContext({viewport:{width:w,height},deviceScaleFactor:1,hasTouch:w<700,isMobile:w<700,reducedMotion:'no-preference',serviceWorkers:'block'});await ctx.addInitScript(()=>{localStorage.setItem('relay.settings.v1',JSON.stringify({motion:true,coach:99,confirmActions:true}));});const p=await ctx.newPage();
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

 // Account and starter are issued by real production handlers. Only the
 // entered-arena view fixture is seeded in isolated test SQLite, never a
 // public account or grant/reward. The browser uses real account projection.
 const {newRankedProgress}=await import('../server/release-economy.mjs');
 async function accountFixture(name,id,trophies){
 const signup=await accounts(new Request(origin+'/api/accounts',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'signup',username:name,password:'origin-fixture-password',decks:[],activeDeck:{}})}));assert.equal(signup.status,201);const d=await signup.json();
 const call=async(body)=>{let q=await h.handler(new Request(origin+'/api/progression',{method:body?'POST':'GET',headers:{Authorization:'Bearer '+d.token,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})}));assert(q.ok,await q.clone().text());return q.json();};
 const start=await call();await call({op:'mutate',command:{type:'starter',faction:'robots'},expectedRevision:start.profile.revision,requestId:crypto.randomUUID()});
 const key='collections/'+name,row=sqlite.prepare('select value from relay_records where namespace=? and key=?').get('progression',key),record=JSON.parse(row.value);
 record.profile.ranked??=newRankedProgress();record.profile.ranked.trophies=trophies;record.profile.ranked.highTrophies=trophies;record.profile.ranked.enteredArenaId=id;for(const [arenaId,threshold] of [['mushroom-grotto',500],['tool-shed',1200],['old-oak',2400]])if(threshold<=trophies)record.profile.ranked.entered[arenaId]={unlockId:'rank-entry:'+arenaId,arenaId,trophies:threshold,enteredAt:at};record.profile.revision++;
 sqlite.prepare('update relay_records set value=?,version=version+1 where namespace=? and key=?').run(JSON.stringify(record),'progression',key);
 return {username:d.profile.username,token:d.token,revision:d.profile.revision,displayName:d.profile.username,dirty:false};
 }
 const result=[],candidate=dist,baseline=process.env.BASELINE_DIST,baseFixtures=[
 ['tool-shed',1200,390,844,'assault_bramble_pack','assault_rime_control'],
 ['old-oak',2400,1280,800,'assault_bloom_colony','assault_circuit_engine'],
 ['mushroom-grotto',500,390,844,'assault_bloom_colony','assault_circuit_engine'],
 ['lily-pool',0,320,568,'assault_robots_easy','assault_bloom_colony']];
 try{
 for(const [id,trophy,w,height,ours,rival] of baseFixtures){
 const session=await accountFixture('audit'+id.replace('-',''),id,trophy);
 for(const variant of (baseline&&['tool-shed','old-oak','mushroom-grotto'].includes(id)?['before','after']:['after'])){
 dist=variant==='before'?baseline:candidate;
 const {ctx,p}=await open(w,height);
 try{
 await ctx.addInitScript(session=>localStorage.setItem('relay.account.v1',JSON.stringify(session)),session);
 await go(p);await p.waitForSelector('[data-cohesive-home][data-arena-theme="'+id+'"]',{timeout:60000});
 await p.locator('#quick-play').click({noWaitAfter:true});await p.selectOption('#collection-mode','practice');await p.selectOption('#squad-select',ours);await p.selectOption('#rival-select',rival);
 await p.locator('#start-match').click({noWaitAfter:true});await p.waitForSelector('#battle-entry',{state:'hidden',timeout:30000});await p.waitForSelector('#match-turn-note',{state:'hidden',timeout:30000});await p.waitForTimeout(1500);
 await SS(p,variant+'-'+id+'-board-'+w);await p.waitForTimeout(800);await SS(p,variant+'-'+id+'-ambient-'+w);
 const cells=await p.evaluate(()=>({hit:document.querySelectorAll('#tiles [data-hex]').length,tiles:document.querySelectorAll('#tiles [data-wrap]').length,rockRefs:[...document.querySelectorAll('#tiles .blocked')].map(r=>[...r.querySelectorAll('.lily-paver use')].map(e=>e.getAttribute('href'))),board:document.querySelector('#board').getBoundingClientRect().toJSON(),roster:[...document.querySelectorAll('#crew .crew-card .crew-name')].map(x=>({text:x.textContent,size:getComputedStyle(x).fontSize})),terrain:document.body.dataset.relayArena,pieceResting:document.querySelectorAll('#tiles .piece-resting').length}));
 assert.equal(cells.hit,cells.tiles);assert(cells.rockRefs.length>0);if(variant==='after'){assert(cells.rockRefs.every(r=>id==='lily-pool'?r.length===1&&r[0]==='#pond-sheet':r.length===2&&r[0]==='#arena-themed-pond-sheet'&&r[1]==='#pond-sheet'));assert(cells.pieceResting>=2);}
 await p.locator('#menu').click();await SS(p,variant+'-'+id+'-pause-'+w);result.push({variant,id,w,height,arena:(await profile(p)).arena.current.id,cells});
 console.log('theme',variant,id,w,'okay',JSON.stringify(cells.board));
 }catch(e){console.error('theme failure',variant,id,e.message);await SS(p,variant+'-'+id+'-error').catch(()=>{});result.push({variant,id,error:e.message});}
 finally{await ctx.close();}
 }
 }
 assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);assert(result.length>=4);
 }finally{fs.writeFileSync(path.join(out,'theme-proof.json'),JSON.stringify({result,errors,failed,sent},null,2));await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
