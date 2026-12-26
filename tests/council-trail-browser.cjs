// Actual browser + actual production route handlers + isolated local SQLite/D1 API adapter.
// The only request interception substitutes the transport boundary (loopback sockets can be
// blocked in cloud runners); no API response or account/match outcome is fabricated.
const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs'),{chromium}=playwright,{DatabaseSync}=require('node:sqlite'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const origin='https://relay-fixture.test',out=process.env.RELAY_AUTH_QA_OUT||path.join(__dirname,'../artifacts/council-trail');fs.mkdirSync(out,{recursive:true});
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
 const browser=await chromium.launch(browserLaunchOptions());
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

 const proof=[],names={robots:'The Circuit',aliens:'The Bloom',squirrels:'The Bramblefolk',frost:'The Rimebound'},ids={robots:'mechanarch',aliens:'matriarch',squirrels:'kingbriar',frost:'wintermere'};
 const tap=async(p,selector)=>{const el=p.locator(selector).first();await el.waitFor({state:'visible',timeout:30000});await p.waitForTimeout(250);for(let i=0;i<3;i++){try{await el.scrollIntoViewIfNeeded();break;}catch(e){if(i===2)throw e;await p.waitForTimeout(200)}}const b=await el.boundingBox();assert(b);assert(await el.evaluate(e=>{const r=e.getBoundingClientRect(),x=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return e===x||e.contains(x);}),selector+' not hit-testable');if(p.viewportSize().width<700)await p.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);else await el.click();};
 async function check(p,t,tag){
   await p.locator('.council-rival').first().waitFor();
   assert.equal(await p.locator('.council-title').innerText(),names[t.faction]);assert.equal(await p.locator('[data-trail-faction="'+t.faction+'"]').getAttribute('aria-pressed'),'true');
   for(const o of t.opponents){const node=p.locator('[data-rival-id="'+o.id+'"]');assert.equal(await node.getAttribute('data-rival-status'),o.status);assert.equal(await node.locator('.council-rival-figure').getAttribute('data-portrait-id'),o.portrait);assert.equal(await node.isEnabled(),o.status==='ready'||o.status==='cleared');assert((await node.innerText()).includes(o.name.replace(/^The /,'')));}
   const geometry=await p.evaluate(()=>{const body=document.querySelector('.council-body'),dock=document.querySelector('.campaign-dock').getBoundingClientRect();const bounds=[...document.querySelectorAll('.council-choices button,.council-rival,.council-bottom button')].map(e=>{const r=e.getBoundingClientRect();return {label:e.getAttribute('aria-label'),x:r.x,y:r.y,w:r.width,h:r.height,b:r.bottom,right:r.right};});return {bounds,body:{height:body.clientHeight,scroll:body.scrollHeight,width:body.clientWidth,scrollWidth:body.scrollWidth},dock:dock.toJSON(),viewport:{w:innerWidth,h:innerHeight}}});
   assert(geometry.body.scrollWidth<=geometry.body.width+1,JSON.stringify(geometry));assert(geometry.bounds.every(r=>r.x>=0&&r.y>=0&&r.right<=geometry.viewport.w+1&&r.b<=geometry.dock.top+1&&r.h>40),JSON.stringify(geometry));
   await p.evaluate(()=>document.fonts.ready);await SS(p,tag);proof.push({tag,faction:t.faction,status:t.opponents.map(o=>o.status),geometry});
 }
 try{E.configure(JSON.parse(fs.readFileSync(path.join(dist,'content.json'))));
 for(const [starter,w,h] of [[0,390,759],[1,320,568],[2,1280,900],[3,390,759]]){
  const {ctx,p}=await open(w,h);await create(p,'council'+starter,starter,false);const v=(await profile(p)).campaign,tracks=v.tracks.filter(t=>t.faction!==v.starterFaction);assert.equal(tracks.length,3);assert.equal(await p.locator('.council-general').count(),3);assert.equal(await p.locator('[data-trail-faction="'+v.starterFaction+'"]').count(),0);
  for(const t of tracks){const btn=p.locator('[data-trail-faction="'+t.faction+'"]');assert.equal(await btn.locator('.council-figurine').getAttribute('data-general-id'),ids[t.faction]);assert.equal(await btn.locator('.council-score').innerText(),'0 / 2');await tap(p,'[data-trail-faction="'+t.faction+'"]');await check(p,t,'starter-'+starter+'-'+t.faction);
   await tap(p,'[data-preview-faction="'+t.faction+'"]');await p.waitForURL(u=>u.hash==='#unlock:'+t.faction);await p.locator('.squad-member').first().waitFor();assert.equal(await p.locator('.squad-member').count(),4);await tap(p,'[data-go=campaign]');await p.locator('.council-trail').waitFor();assert.equal(await p.locator('.council-title').innerText(),names[t.faction]);
  }
  await tap(p,'[data-preview]');const recommended={robots:'aliens',aliens:'frost',squirrels:'frost',frost:'robots'}[v.starterFaction],target=tracks.find(t=>t.faction===recommended);await p.waitForURL(u=>u.hash==='#unlock:'+target.faction);await tap(p,'[data-go=campaign]');await p.locator('.council-trail').waitFor();
  if(starter===1){
   // Explicit test-only, validated local progression records exercise visual
   // states past first clear; these are not claimed as earned live wins.
   const {createAuthoritativeCollectionStore}=await import('../server/chest-service.mjs'),{grantMissing}=await import('../dist/progression/collection.js');
   const collections=createAuthoritativeCollectionStore({store:cloudflareStore(db,'progression'),catalog:c}),owner=(await profile(p)).owner,t=tracks.find(t=>t.faction==='robots');
   await collections.transact(owner,prior=>{const n=structuredClone(prior);n.campaign.clears.push(t.opponents[0].id);n.revision++;return{profile:n};});
   await p.reload({waitUntil:'domcontentloaded'});await p.locator('.council-trail').waitFor();await tap(p,'[data-trail-faction="robots"]');let step=(await profile(p)).campaign.tracks.find(t=>t.faction==='robots');assert.equal(step.cleared,1);assert.deepEqual(step.opponents.map(o=>o.status),['cleared','ready']);await check(p,step,'fixture-one-clear');
   await collections.transact(owner,prior=>{const n=structuredClone(prior),deck=E.C.assaultPresets.find(d=>d.id===t.deckId);grantMissing(c,n,[...deck.characters,...deck.commonCards]);n.campaign.clears.push(t.opponents[1].id);n.campaign.owned.push(t.faction);n.revision++;return{profile:n};});
   await p.reload({waitUntil:'domcontentloaded'});await p.locator('.council-trail').waitFor();await tap(p,'[data-trail-faction="robots"]');step=(await profile(p)).campaign.tracks.find(t=>t.faction==='robots');assert.equal(step.cleared,2);assert(step.owned);assert.deepEqual(step.opponents.map(o=>o.status),['cleared','cleared']);await check(p,step,'fixture-two-clear-owned');assert.match(await p.locator('.council-preview').innerText(),/Review deck/);
  }
  if(starter===0){await tap(p,'[data-trail-faction="squirrels"]');await tap(p,'[data-rival="squirrels-stash-keepers"]');await p.waitForURL(u=>u.searchParams.get('campaign')==='battle',{timeout:90000});await p.waitForSelector('#art-south',{state:'visible',timeout:90000});const room=await api(p,'/api/ranked');assert.equal(room.room.kind,'campaign');assert.equal(room.room.stageId,'squirrels-stash-keepers');proof.push({tag:'actual Battle launch',roomId:room.room.id,stage:room.room.stageId});}
  await ctx.close();console.log('PASS starter '+starter+' '+w+'x'+h);
 }
 assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);console.log('PASS all '+proof.length+' Council renders + preview/launch checks');
 }finally{fs.writeFileSync(path.join(out,'proof.json'),JSON.stringify({proof,errors,failed,sent},null,2));await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
