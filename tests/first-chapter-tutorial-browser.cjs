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
 const handlers={'/.netlify/functions/relay-accounts':accounts,'/api/accounts':accounts,'/.netlify/functions/relay-rooms':rooms,'/api/rooms':rooms,'/api/progression':h.handler,'/api/ranked':h.handler,'/api/chests':h.handler};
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

 try {
  let p,ctx;
  // First-time prompt on real fresh-storage visits, skip persists and resumes the selected route.
  ({p,ctx}=await open(390,759,true));await p.goto(origin+'/');await p.waitForSelector('#first-tutorial-start');await SS(p,'tutorial-first-390x759');await p.click('#first-tutorial-skip');await p.waitForSelector('#battle');assert.equal(await p.evaluate(()=>localStorage.getItem('relay.first-visit-tutorial.v1')),'skip');await p.reload({waitUntil:"domcontentloaded"});await p.waitForSelector('#battle');assert.equal(await p.locator('#first-tutorial-start').count(),0);await ctx.close();
  ({p,ctx}=await open(320,568,true));await p.goto(origin+'/?play=ranked');await p.waitForSelector('#first-tutorial-start');await SS(p,'tutorial-first-320x568');await p.click('#first-tutorial-skip');await p.waitForSelector('#play-create');await p.reload({waitUntil:"domcontentloaded"});await p.waitForSelector('#play-create');assert.equal(await p.locator('#first-tutorial-start').count(),0);await ctx.close();
  ({p,ctx}=await open(390,844,true));await p.goto(origin+'/?play=ranked');await p.waitForSelector('#first-tutorial-start');await SS(p,'tutorial-first-390x844');await p.click('#first-tutorial-start');await p.waitForSelector('body.tutorial-active');assert.equal(await p.evaluate(()=>localStorage.getItem('relay.first-visit-tutorial.v1')),'tutorial');await SS(p,'tutorial-started');await p.click('#tutorial-pause');await p.click('#exit-tutorial');await p.waitForSelector('#play-create');assert.equal(await p.locator('#first-tutorial-start').count(),0);await ctx.close();
  ({p,ctx}=await open(1280,800,true));await p.goto(origin+'/#room=abcdef123456');await p.waitForSelector('#first-tutorial-start');await SS(p,'tutorial-first-1280x800');await p.click('#first-tutorial-skip');await p.waitForSelector('#online-code');assert.equal(await p.locator('#online-code').inputValue(),'abcdef123456');assert.equal(await p.locator('#first-tutorial-start').count(),0);assert.equal(new URL(p.url()).hash,'#room=abcdef123456');await ctx.close();
  ({p,ctx}=await open(390,844,true));await p.goto(origin+'/campaign/');await p.waitForURL(u=>u.pathname==='/'&&u.searchParams.get('entry')==='campaign');await p.waitForSelector('#first-tutorial-start');await p.click('#first-tutorial-skip');await p.waitForSelector('#play-create');await p.click('#play-create');await p.fill('#acct-user','chapter_directcamp');await p.fill('#acct-pass','chapter-fixture-password');await p.click('#account-submit');await p.waitForURL(u=>u.pathname==='/campaign/',{timeout:90000});await p.waitForSelector('[data-pick="0"]');assert((await profile(p)).campaign.needsStarter);await SS(p,'direct-campaign');await ctx.close();
  assert.equal(errors.length,0,JSON.stringify(errors));assert.equal(failed.length,0,JSON.stringify(failed));console.log(JSON.stringify({viewports:4,routes:['fresh root skip reload','fresh rank skip reload','fresh rank tutorial then exit','fresh friend invite skip','fresh campaign direct signup'],errors,failed},null,2));
 } finally {await browser.close();}
})();
