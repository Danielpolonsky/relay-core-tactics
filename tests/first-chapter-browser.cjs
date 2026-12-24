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
  for(const [w,h] of [[320,568],[390,759],[390,844],[1280,800]]){
   const {p,ctx}=await open(w,h);await p.goto(origin+'/?play=ranked');await p.waitForSelector('#play-create');await p.waitForTimeout(300);
   await p.locator('.chapter-choice img,.chapter-crest').evaluateAll(img=>Promise.all(img.map(i=>i.decode())));
   const geo=await p.locator('.first-chapter-sheet,.chapter-choice,.chapter-label,.chapter-crest,.close-modal').evaluateAll(els=>els.map(e=>({cls:e.className,id:e.id,b:e.getBoundingClientRect().toJSON(),width:e.clientWidth,scroll:e.scrollWidth,sh:e.scrollHeight,ch:e.clientHeight})));
   for(const g of geo){assert(g.b.x>=0&&g.b.right<=w+1&&g.b.y>=0&&g.b.bottom<=h+1,JSON.stringify(g));assert(g.scroll<=g.width+2&&g.sh<=g.ch+2,JSON.stringify(g));}
   for(const id of ['play-create','play-signin','play-practice'])assert(await p.locator('#'+id).isEnabled());
   await SS(p,'after-'+w+'x'+h);await ctx.close();
  }
  // Normal Home modal: back returns to Home, practice bypasses accounts and fixed-stat setup is selected.
  let {p,ctx}=await open();await go(p);await p.click('#battle');await p.waitForSelector('#play-create');await p.click('.first-chapter-sheet [data-close]');await p.waitForSelector('#battle');
  await p.click('#battle');await p.click('#play-practice');await p.waitForSelector('#start-match');assert.equal(await p.locator('#collection-mode').inputValue(),'practice');assert.equal(await p.evaluate(()=>localStorage.getItem('relay.account.v1')),null);await SS(p,'practice');
  await ctx.close();
  // Normal signup through start Campaign.
  ({p,ctx}=await open());await go(p);await p.click('#battle');await p.click('#play-create');assert.equal(await p.locator('#account-submit').innerText(),'Create account');
  await p.fill('#acct-user','chapter_normal');await p.fill('#acct-pass','chapter-fixture-password');await p.click('#account-submit');
  await p.waitForURL(u=>u.pathname==='/campaign/',{timeout:90000});await p.waitForSelector('[data-pick="0"]',{timeout:60000});assert((await profile(p)).campaign.needsStarter);await p.click('[data-pick="0"]');await p.click('[data-confirm]');await p.waitForSelector('[data-rival]');assert.equal((await profile(p)).campaign.needsStarter,false);await SS(p,'campaign');await ctx.close();
  // Existing-account sign-in from a separate browser.
  ({p,ctx}=await open());await go(p);await p.click('#battle');await p.click('#play-signin');assert.equal(await p.locator('#account-submit').innerText(),'Sign in');await p.fill('#acct-user','chapter_normal');await p.fill('#acct-pass','chapter-fixture-password');await p.click('#account-submit');await p.waitForFunction(()=>!!JSON.parse(localStorage.getItem('relay.account.v1')||'null')?.token);await p.waitForSelector('#battle',{timeout:90000});assert.equal((await profile(p)).campaign.needsStarter,false);await SS(p,'signin');await ctx.close();
  // Public link invitation preserves rank intention through signup and starter selection.
  ({p,ctx}=await open());await p.goto(origin+'/?play=ranked');await p.click('#play-create');await p.fill('#acct-user','chapter_ranked');await p.fill('#acct-pass','chapter-fixture-password');await p.click('#account-submit');await p.waitForURL(u=>u.pathname==='/campaign/'&&u.searchParams.get('play')==='ranked',{timeout:90000});await p.waitForSelector('[data-pick="0"]');await p.click('[data-pick="0"]');await p.click('[data-confirm]');await p.waitForURL(u=>u.pathname==='/'&&u.searchParams.get('play')==='ranked');await p.waitForSelector('#ranked-start');await SS(p,'direct-ranked');await ctx.close();
  assert.equal(errors.length,0,JSON.stringify(errors));assert.equal(failed.length,0,JSON.stringify(failed));console.log(JSON.stringify({viewports:4,routes:['home back','no-account practice','new-account campaign','existing-account sign in','direct-rank signup'],errors,failed},null,2));
 } finally {await browser.close();}
})();
