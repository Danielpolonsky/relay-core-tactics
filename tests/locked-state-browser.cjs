// Actual browser + actual production route handlers + isolated local SQLite/D1 API adapter.
// The only request interception substitutes the transport boundary (loopback sockets can be
// blocked in cloud runners); no API response or account/match outcome is fabricated.
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright'),{DatabaseSync}=require('node:sqlite'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const origin='https://relay-fixture.test',out=process.env.RELAY_AUTH_QA_OUT||path.join(__dirname,'../artifacts/locked-state');fs.mkdirSync(out,{recursive:true});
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
 const handlers={'/.netlify/functions/relay-accounts':accounts,'/api/accounts':accounts,'/.netlify/functions/relay-rooms':rooms,'/api/rooms':rooms,'/api/progression':h.handler,'/api/ranked':h.handler,'/api/chests':h.handler};
 const mime={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.ttf':'font/ttf','.png':'image/png','.webp':'image/webp','.webmanifest':'application/manifest+json'};
 const dist=path.resolve(__dirname,'../dist'),errors=[],failed=[],sent=[],evidence=[];
 const launch=()=>chromium.launch({headless:true,...process.env.CHROME_BIN&&{executablePath:process.env.CHROME_BIN},args:['--no-sandbox','--disable-dev-shm-usage','--single-process','--no-zygote','--disable-gpu']});let browser;
 const open=async(w=390,height=844)=>{const ctx=await browser.newContext({viewport:{width:w,height},deviceScaleFactor:1,hasTouch:w<700,isMobile:w<700,reducedMotion:'reduce',serviceWorkers:'block'});await ctx.addInitScript(()=>{localStorage.setItem('relay.settings.v1',JSON.stringify({motion:false,coach:99,confirmActions:true}));});const p=await ctx.newPage();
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
 const create=async(p,name,starter,direct=false)=>{if(direct){await p.goto(origin+'/?play=ranked');await p.waitForSelector('#play-create');}else{await go(p);await p.click('#battle');}await p.click('#play-create');await p.fill('#acct-user',name);await p.fill('#acct-pass','origin-fixture-password');await p.locator('#account-submit').focus();await p.keyboard.press('Enter');await p.waitForURL(u=>u.pathname.endsWith('/campaign/')&&(!direct||u.searchParams.get('play')==='ranked'),{timeout:90000});await p.waitForSelector('[data-pick="'+starter+'"]',{timeout:60000});assert((await profile(p)).campaign.needsStarter);await SS(p,name+'-starter');await p.click('[data-pick="'+starter+'"]');await p.click('[data-confirm]');if(direct){await p.waitForURL(u=>u.pathname==='/'&&u.searchParams.get('play')==='ranked');await p.waitForSelector('#ranked-start');await SS(p,name+'-direct-ranked');}else{await p.waitForSelector('[data-rival]');await SS(p,name+'-trail');}assert.equal((await profile(p)).campaign.needsStarter,false);};
const records=[];const record=(name,data)=>{records.push({name,data});console.log(name,JSON.stringify(data));fs.writeFileSync(path.join(out,'checks.json'),JSON.stringify({records,errors,failed},null,2))};
const shot=async(p,name)=>{await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(150);await SS(p,name);};const click=async(p,s)=>{await p.locator(s).first().click({timeout:10000});await p.waitForTimeout(100)};const rect=(p,s)=>p.locator(s).first().evaluate(e=>e.getBoundingClientRect().toJSON());
const ensure=async(name,fn)=>{try{await fn();record(name,'pass')}catch(e){record(name,{FAIL:e.message.split('\n')[0]})}};
try {
 const res=await accounts(new Request(origin+'/api/accounts',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'signup',username:'lockstatefixture',password:'origin-fixture-password'})}));const account=await res.json(),auth=account.token;
 const direct=async(path,body)=>{at+=1600;const q=await handlers[path](new Request(origin+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+auth,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})}));return{code:q.status,...await q.json()};};
 const init=await direct('/api/progression');assert.equal((await direct('/api/progression',{op:'mutate',command:{type:'starter',faction:'robots'},expectedRevision:init.profile.revision,requestId:'locked-state-starter'})).code,200);
 const actual=await direct('/api/progression');
 for(const [w,height] of [[390,759],[320,568],[430,932],[1280,800]]){
  browser=await launch();
  const {p,ctx}=await open(w,height);await ctx.addInitScript(s=>localStorage.setItem('relay.account.v1',JSON.stringify(s)),{token:auth,username:account.profile.username,displayName:account.profile.displayName,revision:account.profile.revision,dirty:false});
  await go(p);await click(p,'[data-home-tab="decks"]');await p.waitForSelector('.dc-scroll .dc-progression[data-progress-status="locked"]');
  await p.waitForTimeout(500);await shot(p,'catalog-'+w);
  const locks=await p.locator('.dc-scroll .dc-card').evaluateAll(es=>es.slice(0,16).map(e=>{const im=e.querySelector('img.dc-painted-card'),r=im?.getBoundingClientRect(),c=e.getBoundingClientRect();return {id:e.dataset.defInfo,state:e.querySelector('.dc-progression')?.dataset.progressStatus,img:im?.src.slice(-100),natural:[im?.naturalWidth,im?.naturalHeight],display:[r?.width,r?.height],card:[c.width,c.height],fit:im&&getComputedStyle(im).objectFit}}));record('faces-'+w,locks);assert(locks.every(x=>!x.img?.includes('#svgView')&&x.fit==='contain'));assert(locks.filter(x=>x.state==='locked').every(x=>x.display[1]/x.display[0]>1.4&&x.display[1]/x.display[0]<1.65));
  const vis=await p.locator('.dc-scroll .dc-card').evaluateAll(es=>es.map(e=>({id:e.dataset.defInfo,state:e.dataset.collectionState,label:e.getAttribute('aria-label'),text:e.innerText,title:e.getAttribute('title'),src:e.querySelector('.dc-painted-card')?.getAttribute('src'),full:e.querySelector('.dc-painted-card')?.dataset.fullFace})));
  for(const e of vis){const def=c.content.cards.find(d=>d.id===e.id);assert(def);if(e.state==='locked'){assert(e.label.startsWith('Locked card,'));assert(!e.text.includes(def.name));assert(!e.title);assert(!e.label.includes(def.name));assert(!e.full||e.full.includes('foliage/locked/'));}else{assert(e.label.includes(def.name));}}
  const lockedId='sig_willow_trail';assert(!actual.profile.items[lockedId]);
  await click(p,'.dc-scroll [data-def-info="'+lockedId+'"]');await p.waitForSelector('.spell-progression-page[data-mystery=true]');
  const dialog=p.locator('.spell-progression-page');assert((await dialog.innerText()).includes('Locked card'));assert(!(await dialog.innerText()).includes('Safe Trail'));assert.equal(await dialog.locator('[data-sp-upgrade],[data-sp-evolve]').count(),0);
  assert(await dialog.locator('[data-sp-go-campaign]').isVisible());assert(await dialog.locator('[data-sp-owner]').isVisible());await shot(p,'mystery-detail-'+w);
  if(w===390){await click(p,'[data-sp-owner]');await p.waitForSelector('[data-crew-view="willow"]');assert.equal(await p.locator('.gallery-stage').getAttribute('data-collection-state'),'locked');await click(p,'[data-cp-tab=research]');assert(await p.locator('[data-cp-action=track]').isVisible());await shot(p,'mystery-owner-research-'+w);await click(p,'[data-home-tab="decks"]');}
  else await click(p,'[data-sp-back]');await p.waitForSelector('.dc-scroll .dc-card');
  if(w===390){await click(p,'.dc-scroll [data-def-info="sig_patch_up"]');await p.waitForSelector('.spell-progression-page');assert(!(await p.locator('.spell-progression-page').getAttribute('data-mystery')));assert((await p.locator('.sp-info h2').innerText()).includes('Patch Up'));await shot(p,'owned-detail-'+w);await click(p,'[data-sp-back]');}
  await click(p,'[data-home-tab="factions"]');await click(p,'[data-open-faction="robots"]');await shot(p,'roster-'+w);record('roster-'+w,await p.locator('.gallery-pick').evaluateAll(es=>es.map(e=>({id:e.dataset.unitInfo,state:e.dataset.collectionState,label:e.getAttribute('aria-label')}))));
  const roster=await p.locator('.gallery-pick').evaluateAll(es=>es.map(e=>({id:e.dataset.unitInfo,state:e.dataset.collectionState})));assert(roster.every(e=>e.state===(actual.profile.items[e.id]?'owned':'locked')));
  const missing=c.content.characters.filter(x=>x.faction==='robots').find(x=>!actual.profile.items[x.id]).id;
  await click(p,'[data-unit-info="'+missing+'"]');await p.waitForSelector('[data-crew-view="'+missing+'"]');await shot(p,'locked-detail-'+w);
  record('detail-'+w,await p.locator('.gallery-stage').evaluate(e=>({state:e.dataset.collectionState,lockedLevel:document.querySelector('.cp-levelchip')?.innerText})));assert.equal(await p.locator('.gallery-stage').getAttribute('data-collection-state'),'locked');assert.equal(await p.locator('.cp-levelchip').innerText(),'Locked');
  await click(p,'[data-cp-tab=research]');assert(await p.locator('[data-cp-action=track]').isVisible());
  if(w===390){
   // Scroll other factions and validate the actual account state, including the locked General.
   for(const fac of ['aliens','squirrels','frost']){
    await click(p,'[data-faction-index]');await click(p,'[data-faction-index]');await click(p,'[data-open-faction="'+fac+'"]');
    const all=await p.locator('.gallery-pick').evaluateAll(es=>es.map(e=>({id:e.dataset.unitInfo,state:e.dataset.collectionState,filter:getComputedStyle(e.querySelector('.figurine')).filter})));
    assert(all.every(e=>e.state===(actual.profile.items[e.id]?'faction-locked':'locked')&&e.filter.includes('brightness(0)')));
    await shot(p,'locked-'+fac+'-390');
    const g=c.content.generals.find(x=>x.faction===fac).id;await click(p,'.gallery-end [data-unit-info="'+g+'"]');await p.waitForSelector('[data-crew-view="'+g+'"]');
    assert.equal(await p.locator('.gallery-stage').getAttribute('data-collection-state'),'locked');assert.equal(await p.locator('.cp-levelchip').innerText(),'Locked');assert(!((await p.locator('.cp-content').innerText()).includes('Level 0')));
   }
   await shot(p,'locked-general-390');
   const after=await profile(p);assert.deepEqual(after.profile,actual.profile,'inspection and research preview may not mutate holdings');
  }
  await ctx.close();await browser.close();
 }
 browser=await launch();{const {p,ctx}=await open(390,844);await go(p);await click(p,'[data-home-tab="decks"]');await p.waitForSelector('.dc-scroll .dc-card');assert.equal(await p.locator('.dc-scroll .dc-card[data-collection-state=locked]').count(),0);assert.equal(await p.locator('.dc-scroll .dc-card[data-collection-state=practice]').count(),c.content.cards.length);await click(p,'[data-home-tab="factions"]');await click(p,'[data-open-faction="robots"]');assert.equal(await p.locator('.gallery-pick[data-collection-state=practice]').count(),c.content.characters.filter(x=>x.faction==='robots').length);assert.equal(await p.locator('.gallery-lock-chip').count(),0);await shot(p,'guest-practice-390');await ctx.close();await browser.close();}
 assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);console.log('PASS local authoritative and guest browser');
 }catch(e){console.error(e);process.exitCode=1}finally{await browser?.close()}
})();