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

 const {newRankedProgress}=await import('../server/release-economy.mjs');
 const seedTrophies=(name,trophies)=>{
  // Explicit isolated DB fixture only: grant no cards, chests, claims, levels, or
  // entries; subsequent claims/entry go through the real authoritative service.
  const key='collections/'+name,row=sqlite.prepare('select value from relay_records where namespace=? and key=?').get('progression',key),record=JSON.parse(row.value);
  record.profile.ranked??=newRankedProgress();record.profile.ranked.trophies=trophies;record.profile.ranked.highTrophies=Math.max(record.profile.ranked.highTrophies,trophies);record.profile.revision++;
  sqlite.prepare('update relay_records set value=?, version=version+1 where namespace=? and key=?').run(JSON.stringify(record),'progression',key);
 };
 const logs=[];
 const checkWithin=async(p,selector,w,h)=>{const result=await p.locator(selector).evaluateAll(els=>els.filter(e=>e.getClientRects().length).map(e=>({text:e.innerText||e.getAttribute('aria-label')||'',...e.getBoundingClientRect().toJSON()})));assert(result.every(b=>b.x>=-2&&b.right<=w+2&&b.y>=-2&&b.bottom<=h+2),JSON.stringify(result));return result;};
 const returnHome=async(p)=>{await go(p);await p.waitForSelector('[data-cohesive-home]');};
 const themeReady=async(p,id)=>{await p.waitForSelector('[data-cohesive-home][data-arena-theme="'+id+'"]',{timeout:60000});await p.waitForFunction(()=>document.querySelector('.home-menu-paint')?.complete&&document.querySelector('.home-menu-paint')?.naturalWidth>0);};
 const boardCheck=async(p,id,prefix)=>{
  await p.click('#quick-play');await p.waitForSelector('#collection-mode');await p.selectOption('#collection-mode','practice');await p.click('#start-match');await p.waitForSelector('#modal-root .overlay',{state:'hidden',timeout:60000});await p.waitForSelector('#board',{timeout:60000});
  await p.waitForSelector('#tiles [data-wrap] .lily-paver',{state:'attached',timeout:60000});
  await p.waitForFunction(id=>id==='lily-pool'||document.querySelector('#arena-themed-pond-sheet')?.getAttribute('href')?.includes(id+'-tiles.webp'),id,{timeout:30000});
  const info=await p.evaluate(id=>{const cells=[...document.querySelectorAll('#tiles [data-wrap]')],normal=cells.filter(x=>!x.matches('.blocked')),rocks=cells.filter(x=>x.matches('.blocked')),href=x=>x.querySelector('.lily-paver use')?.getAttribute('href');return {id,count:cells.length,normal:normal.length,blocked:rocks.length,normalRefs:[...new Set(normal.map(href))],rockRefs:rocks.map(x=>[...x.querySelectorAll('.lily-paver use')].map(u=>u.getAttribute('href'))),background:getComputedStyle(document.body).backgroundImage,hitCount:document.querySelectorAll('#tiles [data-hex]').length};},id);
  assert(info.normal>0&&info.hitCount===info.count,JSON.stringify(info));assert(info.normalRefs.every(x=>x===(id==='lily-pool'?'#pond-sheet':'#arena-themed-pond-sheet')),JSON.stringify(info));assert(info.rockRefs.every(x=>id==='lily-pool'?x.length===1&&x[0]==='#pond-sheet':x.length===2&&x[0]==='#arena-themed-pond-sheet'&&x[1]==='#pond-sheet'));
  if(id!=='lily-pool')assert(info.background.includes(id+'-board.webp'),info.background);
  await p.waitForSelector('#battle-entry',{state:'hidden',timeout:30000});await p.waitForSelector('#match-turn-note',{state:'hidden',timeout:30000});await SS(p,prefix+'-'+id+'-board');logs.push({type:'actual practice board, real hit map and crystal refs',...info});await returnHome(p);
 };
 try{
  for(const [w,height] of (process.env.COMPACT==='1'?[[320,568]]:[[390,844]])){
   const name='arenaqa'+w;const {p,ctx}=await open(w,height);await create(p,name,0);await returnHome(p);await themeReady(p,'lily-pool');
   // Starting state, locked reward details, no mutation from viewing.
   let prior=await profile(p);assert.equal(prior.arena.current.id,'lily-pool');await p.click('#home-arenas');await p.waitForSelector('.ar-route-shell');await SS(p,`${w}-pool-route`);
   const locked=p.locator('[data-arena-milestone]').first();const label=await locked.getAttribute('aria-label');await locked.click();await p.waitForSelector('.ar-milestone-sheet');assert.match(await p.locator('.ar-milestone-sheet').innerText(),/Locked|Reach this trophy/);assert.equal(await p.locator('[data-arena-milestone-claim]').count(),0);await SS(p,`${w}-locked-milestone`);assert.equal((await profile(p)).profile.revision,prior.profile.revision);await p.click('[data-arena-milestone-close]');await p.click('[data-arena-back]');await themeReady(p,'lily-pool');
   await boardCheck(p,'lily-pool',w);
   for(const [id,threshold] of [['mushroom-grotto',500],['tool-shed',1200],['old-oak',2400]]){
    seedTrophies(name,threshold);await returnHome(p);prior=await profile(p);assert.equal(prior.arena.pendingUnlock.arena.id,id); console.log(w,'boundary',id,'claim',prior.arena.milestones.map(x=>x.status));
    await p.click('#home-arenas');await p.waitForSelector('.ar-route-shell');assert.match(await p.locator('.ar-earned-note').innerText(),/claim your milestone rewards/);
    await SS(p,`${w}-${id}-earned-prior`);
    for(const m of prior.arena.milestones){
     if(m.status==='claimed')continue;
     await p.locator('[data-arena-milestone="'+m.id+'"]').click();
     await p.waitForSelector('.ar-milestone-sheet');assert.match(await p.locator('.ar-milestone-sheet').innerText(),/Ready to claim/);
     await SS(p,`${w}-${id}-${m.slot}-claimable`);
     await p.click('[data-arena-milestone-claim="'+m.id+'"]');
     await p.waitForFunction(async id=>{const t=JSON.parse(localStorage.getItem('relay.account.v1')).token;let x=await(await fetch('/api/progression',{headers:{Authorization:'Bearer '+t}})).json();return x.arena.milestones.some(m=>m.id===id&&m.status==='claimed');},m.id);
     await p.waitForFunction(()=>!!document.querySelector('.ar-unlock-shell')||!!document.querySelector('.ar-milestone-sheet')?.innerText.includes('Claimed'));if(await p.locator('[data-arena-milestone-close]').isVisible()){await SS(p,`${w}-${id}-${m.slot}-claimed`);await p.click('[data-arena-milestone-close]');}
    }
    await p.waitForSelector('.ar-unlock-shell',{timeout:60000});assert.match(await p.locator('.ar-unlock-shell').innerText(),id==='old-oak'?/Level cap 15 unlocked/:/New cards available to earn/);
    const gallery=await p.locator('.ar-unlock-card').evaluateAll(els=>els.map(e=>({label:e.getAttribute('aria-label'),crew:e.classList.contains('ar-unlock-crew'),portrait:!!e.querySelector('.ar-crew-thumb image'),picture:!!e.querySelector('img')})));
    if(id==='mushroom-grotto'){assert(gallery.some(x=>x.crew&&x.portrait),JSON.stringify(gallery));assert(gallery.every(x=>x.portrait||x.picture));}
    if(id==='old-oak')assert.equal(gallery.length,0);await checkWithin(p,'[data-arena-card-page], [data-arena-enter]',w,height);await SS(p,`${w}-${id}-unlock`);
    if(await p.locator('.ar-card-next:not(:disabled)').count()){await p.click('.ar-card-next');await SS(p,`${w}-${id}-unlock-page2`);}
    await p.click('[data-arena-enter]');await themeReady(p,id);let current=await profile(p);assert.equal(current.arena.current.id,id);await SS(p,`${w}-${id}-home`);
    const hits=await p.locator('.home-command-menu button').evaluateAll(els=>els.map(el=>{let a=el.getBoundingClientRect(),hit=document.elementFromPoint(a.x+a.width/2,a.y+a.height/2);return {id:el.id,hit:hit?.closest('button')?.id,bottom:a.bottom};}));assert.equal(hits.length,9);assert(hits.every(x=>x.id===x.hit&&x.bottom<=height),JSON.stringify(hits));
    await p.click('#home-arenas');await p.waitForSelector('.ar-route-shell');if(id==='old-oak'){assert.match(await p.locator('.ar-route-shell').innerText(),/Highest arena reached/i);assert.equal(await p.locator('.ar-world-progress-track span').evaluate(e=>e.style.width),'100%');}
    await SS(p,`${w}-${id}-route`);await p.click('[data-arena-back]');await themeReady(p,id);
    await p.click('[data-home-tab="decks"]');await p.waitForSelector('.relay-deck-catalog');assert((await p.locator('.dc-hero').evaluate(e=>getComputedStyle(e).backgroundImage)).includes(id+'-decks.webp'));await SS(p,`${w}-${id}-decks`);await p.click('[data-home-tab="factions"]');await p.waitForSelector('[data-approved-secondary="factions"]');await p.waitForFunction(id=>document.querySelector('.secondary-approved-bitmap')?.getAttribute('src')?.includes(id+'-factions.webp')&&document.querySelector('.secondary-approved-bitmap')?.naturalWidth>0,id);await SS(p,`${w}-${id}-factions`);await p.click('[data-home-tab="battle"]');await themeReady(p,id);
    await boardCheck(p,id,w);
    logs.push({type:'actual authoritative boundary/claims/entry',id,threshold,viewport:[w,height],gallery,hits});
   }
   await ctx.close();
  }
  fs.writeFileSync(path.join(out,'proof.json'),JSON.stringify({test:'isolated starting trophy fixtures; actual authoritative milestone claims/entry',logs,errors,failed,sent},null,2));console.log(JSON.stringify({logs:logs.map(x=>({type:x.type,id:x.id,threshold:x.threshold,viewport:x.viewport})),errors,failed},null,2));
  assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
