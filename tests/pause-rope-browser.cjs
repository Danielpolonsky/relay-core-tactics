// Actual browser + actual production route handlers + isolated local SQLite/D1 API adapter.
// The only request interception substitutes the transport boundary (loopback sockets can be
// blocked in cloud runners); no API response or account/match outcome is fabricated.
const {chromium}=require('playwright'),{DatabaseSync}=require('node:sqlite'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const origin='https://relay-fixture.test',out=process.env.RELAY_AUTH_QA_OUT||path.join(__dirname,'../artifacts/account-release');fs.mkdirSync(out,{recursive:true});
(async()=>{
 const [E,{createProgressionAuthority},{createAccountsHandler},{cloudflareStore},{createRoomsHandler},{stagingProgressionCatalog,releaseProgressionCatalog},{LIVE_REWARD_POLICY}]=await Promise.all([import('../dist/engine.js'),import('../server/progression-authority.mjs'),import('../server/accounts.mjs'),import('../server/cloudflare-store.mjs'),import('../server/rooms.mjs'),import('../server/progression-catalog.mjs'),import('../server/release-economy.mjs')]);
 const release=process.env.RELAY_TEST_RELEASE==='1',c=release?releaseProgressionCatalog():stagingProgressionCatalog(),sqlite=new DatabaseSync(':memory:');
 sqlite.exec(fs.readFileSync(path.join(__dirname,'../migrations/0001_relay_records.sql'),'utf8'));
 const db={withSession(){return this;},prepare(sql){return{bind(...args){return{async first(){return sqlite.prepare(sql).get(...args)||null;}}}}}};
 let at=Date.parse('2026-12-23T16:00:00Z'),nonce=0;
 const accounts=createAccountsHandler(cloudflareStore(db,'accounts'),{now:()=>at,signupLimit:100});
 const seed=id=>Array.from(id).reduce((a,x)=>(Math.imul(a,31)+x.charCodeAt(0))>>>0,431)||1;
 const h=createProgressionAuthority({store:cloudflareStore(db,'progression'),accountsHandler:accounts,catalog:c,policy:release?LIVE_REWARD_POLICY:{...LIVE_REWARD_POLICY,status:'private-test'},allowPrivateTest:!release,now:()=>at,rng:max=>0,journalOptions:{seedFor:s=>seed(s.stageId||'squirrels-stash-keepers'),firstFor:()=> 'S'},matchmakerOptions:{idFor:()=>('browser-'+String(++nonce).padStart(10,'0')),coin:()=>0}});
 const rooms=createRoomsHandler(cloudflareStore(db,'rooms'),{now:()=>at,collectionService:h.collectionRoomService});
 const {createGoogleAuthHandler}=await import('../server/google-auth.mjs');
 const google=createGoogleAuthHandler({accountStore:cloudflareStore(db,'accounts'),providerStore:cloudflareStore(db,'google'),config:null});
 const handlers={'/api/auth/google/status':google,'/.netlify/functions/relay-accounts':accounts,'/api/accounts':accounts,'/.netlify/functions/relay-rooms':rooms,'/api/rooms':rooms,'/api/progression':h.handler,'/api/ranked':h.handler,'/api/chests':h.handler};
 const mime={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.ttf':'font/ttf','.png':'image/png','.webp':'image/webp','.webmanifest':'application/manifest+json'};
 const dist=path.resolve(__dirname,'../dist'),errors=[],failed=[],sent=[],evidence=[];
 const browser=await chromium.launch({headless:true,...process.env.CHROME_BIN&&{executablePath:process.env.CHROME_BIN},args:['--no-sandbox','--disable-dev-shm-usage']});
 const open=async(w=390,height=844,fresh=false)=>{const ctx=await browser.newContext({viewport:{width:w,height},deviceScaleFactor:1,hasTouch:w<700,isMobile:w<700,reducedMotion:'reduce',serviceWorkers:'block'});if(!fresh)await ctx.addInitScript(()=>{localStorage.setItem('relay.settings.v1',JSON.stringify({motion:false,coach:99,confirmActions:true}));});const p=await ctx.newPage();p.setDefaultTimeout(90000);p.setDefaultNavigationTimeout(90000);
  p.on('pageerror',e=>errors.push(e.message));p.on('requestfailed',r=>{if(!r.failure()?.errorText?.includes('ERR_ABORTED'))failed.push(r.url());});
  await p.route(origin+'/**',async route=>{const rq=route.request(),u=new URL(rq.url()),hnd=handlers[u.pathname];
   if(hnd){try{at+=1600;const b=rq.postDataBuffer(),req=new Request(rq.url(),{method:rq.method(),headers:rq.headers(),...(b?{body:b}:{})});const resp=await hnd(req);let bytes=Buffer.from(await resp.arrayBuffer());const body=b?JSON.parse(b):null;
    sent.push({path:u.pathname,op:body?.op??'GET',status:resp.status,command:body?.command?.type??null});await route.fulfill({status:resp.status,headers:Object.fromEntries(resp.headers),body:bytes});}catch(e){errors.push('handler:'+e.message);await route.fulfill({status:500,body:'error'});}return;}
   try{const f=path.resolve(dist,'.'+(u.pathname.endsWith('/')?u.pathname+'index.html':u.pathname));if(!f.startsWith(dist+path.sep))throw Error('invalid');await route.fulfill({status:200,contentType:mime[path.extname(f)]||'application/octet-stream',body:fs.readFileSync(f)});}catch(e){failed.push(u.pathname);await route.fulfill({status:404,body:'Not found'});}
  });return {ctx,p};
 };
 const SS=(p,name)=>p.screenshot({path:path.join(out,name+'.png')});
 const token=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('relay.account.v1')).token);
 const api=(p,path,body)=>p.evaluate(async({path,body})=>{const token=JSON.parse(localStorage.getItem('relay.account.v1')).token;const r=await fetch(path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});return {code:r.status,...await r.json()};},{path,body});
 const profile=p=>api(p,'/api/progression');
 const go=async(p,url='/')=>{await p.goto(origin+url);await p.waitForSelector('#battle',{timeout:60000});};

 try{
  for(const [w,height] of [[390,759],[320,568],[1280,800]]){
   const {p,ctx}=await open(w,height,true),id=w+'x'+height;
   await p.goto(origin+'/');await p.locator('#first-tutorial-skip').click();await p.locator('#battle').click();await p.locator('#play-create').click();await p.fill('#acct-user','pause'+w);await p.fill('#acct-pass','pause-fixture-password');await p.locator('#account-submit').click();await p.waitForURL(u=>u.pathname==='/campaign/');await p.locator('[data-pick="0"]').click();await p.locator('[data-confirm]').click();await p.waitForSelector('[data-rival]');await p.locator('[data-rival]:not([disabled])').first().click();await p.waitForURL(u=>u.pathname==='/'&&u.searchParams.get('campaign')==='battle');await p.waitForSelector('#menu');
   await p.waitForTimeout(2200);
   // The board is measured once it has stopped fitting itself to the page.
   await p.waitForFunction(()=>{const r=document.querySelector('#board').getBoundingClientRect(),k=[r.x,r.y,r.width,r.height].join();if(window.__fit?.k!==k)window.__fit={k,at:performance.now()};return performance.now()-window.__fit.at>900},null,{polling:100});
   const before=await p.locator('#board').boundingBox();
   await p.locator('#menu').click();await p.waitForSelector('.rope-pause');await p.locator('.rope-pause img').evaluateAll(async imgs=>{await Promise.all(imgs.map(x=>x.decode()));});
   const controls=await p.locator('.rope-pause .rp-sign').evaluateAll(nodes=>nodes.map(n=>{const r=n.getBoundingClientRect();return {id:n.id,aria:n.getAttribute('aria-label'),height:r.height,width:r.width,left:r.left,top:r.top,right:r.right,bottom:r.bottom}}));console.log(id,controls);
   assert(controls.every(r=>r.height>=43.5&&r.width>=44&&r.left>=-1&&r.right<=w+1&&r.top>=-1&&r.bottom<=height+1),JSON.stringify(controls));assert.deepEqual(await p.locator('#board').boundingBox(),before);
   assert.equal(await p.locator('.rp-swing').evaluate(e=>getComputedStyle(e).animationName),'none');await SS(p,id+'-campaign-quiet');
   await p.locator('.rp-options summary').click();await p.locator('.rp-drawer').waitFor();await SS(p,id+'-preferences');assert(await p.locator('#setting-motion').isVisible());await p.locator('[data-rp-close-preferences]').click();await p.locator('.rp-drawer').waitFor({state:'hidden'});
   await p.locator('#online-concede').click();await p.locator('#confirm-concede').waitFor();assert((await profile(p)).campaign.active);await p.locator('#keep-match').click();assert.equal(await p.locator('.rope-pause').count(),0);
   if(w===390){
    // Turn on motion through real preferences, then capture independent geometry
    // at timed points: board stays still while the hinged assembly descends.
    await p.emulateMedia({reducedMotion:'no-preference'});await p.locator('#menu').click();await p.locator('.rp-options summary').click();await p.locator('#setting-motion').check();await p.locator('[data-rp-close-preferences]').click();await p.locator('#online-return').click();
    // The sign falls and folds open in under half a second: read it every frame.
    const watch=p.evaluate(()=>new Promise(done=>{const rows=[];let start=0;const step=t=>{
     const drop=document.querySelector('.signal-hoist');
     if(drop){start||=t;rows.push({ms:t-start,board:document.querySelector('#board').getBoundingClientRect().toJSON(),drop:getComputedStyle(drop).transform,hinges:[...document.querySelectorAll('.signal-fold')].map(n=>getComputedStyle(n).transform)})}
     if(start&&t-start>900)done(rows);else requestAnimationFrame(step)};requestAnimationFrame(step)}));
    await p.locator('#menu').click();await p.waitForSelector('.rope-pause');
    const records=await watch;await SS(p,'motion-settled');
    console.log('motion',records.length,'frames',JSON.stringify([...new Set(records.map(r=>r.drop))].slice(0,4)),JSON.stringify([...new Set(records.map(r=>Object.values(r.board).slice(0,4).join()))]));
    assert(new Set(records.map(r=>r.drop)).size>2);assert(records.some(r=>r.hinges.some(x=>x!=='none'&&x!=='matrix(1, 0, 0, 1, 0, 0)')));assert(records.every(r=>r.board.x===records[0].board.x&&r.board.y===records[0].board.y&&r.board.width===records[0].board.width&&r.board.height===records[0].board.height));assert.equal(records.at(-1).drop,'none','the sign comes to rest');console.log('motion',records.length,'frames');await p.locator('#online-return').click({force:true});await p.locator('#menu').click();await p.waitForTimeout(1600);
   } else await p.locator('#menu').click();
   await p.locator('#online-home').click({force:true});await p.waitForSelector('#battle');assert((await profile(p)).campaign.active);
   await ctx.close();
  }
  assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);console.log('Campaign pause geometry, resume/preferences/concede cancel/save-to-menu, animation, reduced motion: passed at all sizes.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});