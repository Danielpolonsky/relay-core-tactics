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
 const h=createProgressionAuthority({store:cloudflareStore(db,'progression'),accountsHandler:accounts,catalog:c,policy:release?LIVE_REWARD_POLICY:{...LIVE_REWARD_POLICY,status:'private-test'},allowPrivateTest:!release,now:()=>at,rng:max=>0,journalOptions:{bot:(await import('../dist/bot.js')).createBot(),seedFor:s=>seed(s.stageId||'squirrels-stash-keepers'),firstFor:()=> 'S'},matchmakerOptions:{idFor:()=>('browser-'+String(++nonce).padStart(10,'0')),coin:()=>0}});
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
 const go=async(p,url='/')=>{await p.goto(origin+url);await p.waitForSelector('#battle',{timeout:60000});};
 const create=async(p,name,starter,direct=false)=>{if(direct){await p.goto(origin+'/?play=ranked');await p.waitForSelector('#play-create');}else{await go(p);await p.click('#battle');}await p.click('#play-create');await p.fill('#acct-user',name);await p.fill('#acct-pass','origin-fixture-password');await p.locator('#account-submit').focus();await p.keyboard.press('Enter');await p.waitForURL(u=>u.pathname.endsWith('/campaign/')&&(!direct||u.searchParams.get('play')==='ranked'),{timeout:90000});await p.waitForSelector('[data-pick="'+starter+'"]',{timeout:60000});assert((await profile(p)).campaign.needsStarter);await SS(p,name+'-starter');await p.click('[data-pick="'+starter+'"]');await p.click('[data-confirm]');if(direct){await p.waitForURL(u=>u.pathname==='/'&&u.searchParams.get('play')==='ranked');await p.waitForSelector('#ranked-start');await SS(p,name+'-direct-ranked');}else{await p.waitForSelector('[data-rival]');await SS(p,name+'-trail');}assert.equal((await profile(p)).campaign.needsStarter,false);};

 const dims=[[390,844],[390,759],[320,568]],captures=[];
 const shot=async(p,name)=>{await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(200);await SS(p,name);captures.push(name);};
 const each=async(p,name,fn)=>{for(const [w,hh] of dims){await p.setViewportSize({width:w,height:hh});await p.waitForTimeout(120);if(fn)await fn(p,w,hh);await shot(p,name+'-'+w+'x'+hh);}};
 const view=async(p,url='/')=>{await p.goto(origin+url,{waitUntil:'domcontentloaded',timeout:90000});};
 const home=async(p)=>{await view(p);await p.waitForSelector('#battle',{timeout:90000});};
 const fits=(p,loc,container)=>p.locator(loc).evaluate((e,selector)=>{const a=e.getBoundingClientRect(),b=document.querySelector(selector).getBoundingClientRect();return{top:a.top,bottom:a.bottom,limit:b.bottom,ok:a.top>=b.top-1&&a.bottom<=b.bottom+1};},container);
 const homeProof=async(p,w,h)=>{
 const b=await p.locator('.home-command-menu :is(.menu-friend,.menu-custom,.menu-tutorial)').evaluateAll(es=>es.map(e=>{let r=e.getBoundingClientRect();return{id:e.id,w:r.width,h:r.height,hit:document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')===e};}));assert(b.every(x=>x.w>=44&&x.h>=44&&x.hit),JSON.stringify(b));console.log('home targets',w,h,b);
 };
 const deckProof=async(p,w,h)=>{
 const g=await p.locator('.dc-legacy').evaluate(r=>{r.scrollTop=0;const a=r.getBoundingClientRect(),cs=[...r.querySelectorAll('.my-card-grid .dc-card')].slice(0,4);return{first:cs.map(e=>e.getBoundingClientRect().bottom),limit:a.bottom};});assert(g.first.every(b=>b<=g.limit+1),JSON.stringify(g));console.log('deck first row',w,h,g);
 };
 try{
 const guest=await open();await home(guest.p);await each(guest.p,'guest-home',homeProof);await guest.p.locator('.art-settings summary').click();await each(guest.p,'guest-settings');await guest.p.locator('.art-settings summary').click();await guest.p.click('[data-home-tab="decks"]');await guest.p.click('[data-catalog-tab="my"]');await each(guest.p,'guest-my-decks',deckProof);await guest.ctx.close();
 const acct=await accounts(new Request(origin+'/api/accounts',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'signup',username:'auditcampaign',password:'origin-fixture-password'})}));assert.equal(acct.status,201);const user=await acct.json();
 const auth=user.token;const direct=async(path,body)=>{at+=1600;const response=await handlers[path](new Request(origin+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+auth,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})}));return{code:response.status,...await response.json()};};
 const {p,ctx}=await open();await ctx.addInitScript(s=>localStorage.setItem('relay.account.v1',JSON.stringify(s)),{token:auth,username:user.profile.username,displayName:user.profile.displayName,revision:user.profile.revision,dirty:false});
 await view(p,'/campaign/');await p.waitForSelector('[data-pick="0"]');await p.click('[data-pick="0"]');await each(p,'starter-selected',async(p,w,h)=>{const q=await fits(p,'[data-confirm]','.body');assert(q.ok,JSON.stringify(q));assert.equal(await p.locator('[data-confirm]').innerText(),'Start with The Circuit');console.log('starter CTA',w,h,q);});
 await p.click('[data-confirm]');await p.waitForSelector('.roads');await each(p,'campaign-trail',async(p,w,h)=>{const q=await fits(p,'.road:last-child','.body'),cta=await fits(p,'[data-preview]','.body');assert(q.ok&&cta.ok,JSON.stringify({q,cta}));console.log('trail',w,h,q,cta);});
 await p.click('[data-preview]');await p.waitForSelector('.celebrationhero');await each(p,'locked-preview',async(p,w,h)=>{assert.match(await p.locator('.gtitle').innerText(),/awaits/);assert.equal(await p.locator('.squad-member').count(),4);assert.equal(await p.locator('.wonrival.pending').count(),2);const q=await fits(p,'.camppaper>.action','.body');assert(q.ok,JSON.stringify(q));});
 await home(p);await each(p,'account-home',homeProof);await p.locator('.art-settings summary').click();await each(p,'account-settings');await p.locator('.art-settings summary').click();await p.click('[data-home-tab="decks"]');await p.click('[data-catalog-tab="my"]');await each(p,'account-my-decks',deckProof);await p.click('[data-catalog-tab="catalog"]');await each(p,'account-catalog',async(p,w,h)=>{const g=await p.locator('.dc-scroll').evaluate(e=>{const a=e.getBoundingClientRect(),cards=[...e.querySelectorAll('.dc-card:not([hidden])')];return{count:cards.length,full:cards.filter(c=>c.getBoundingClientRect().bottom<=a.bottom+1).length,partial:cards.filter(c=>{const b=c.getBoundingClientRect();return b.top<a.bottom-1&&b.bottom>a.bottom+1}).length};});assert.equal(g.count,143);assert.equal(g.partial,0);console.log('catalog',w,h,g);});
 // Real, legal canonical campaign victories; only UI capture transport is mocked.
 const wins=JSON.parse(fs.readFileSync(path.join(__dirname,'progression-campaign-wins.json'),'utf8'))[0];
 for(const win of wins){
 let r=await direct('/api/ranked',{op:'start',mode:'campaign',stageId:win.opponentId});assert.equal(r.code,200,JSON.stringify(r).slice(0,180));let ix=0,k=0;
 while(r.room.phase==='playing'&&k++<500){if(r.room.state.activeTeam==='S'){const cmd=win.commands[ix++];assert(cmd);r=await direct('/api/ranked',{op:'command',matchId:r.room.id,revision:r.room.revision,requestId:'audit-win-'+String(++nonce).padStart(8,'0'),command:cmd});}else r=await direct('/api/ranked');assert.equal(r.code,200);}
 assert.equal(r.room.state.winner,'S');assert.equal(r.room.phase,'ended');assert(r.reward.receipt.campaign.firstClear);await direct('/api/ranked',{op:'leave'});console.log('canonical win',win.opponentId);
 }
 await view(p,'/campaign/#unlock:squirrels');await p.waitForSelector('.celebrationhero');await each(p,'earned-unlock',async(p,w,h)=>{assert.match(await p.locator('.gtitle').innerText(),/is yours/);assert.equal(await p.locator('.wonrival.cleared').count(),2);const q=await fits(p,'.camppaper>.action','.body');assert(q.ok,JSON.stringify(q));});
 const active=await direct('/api/ranked',{op:'start',mode:'campaign',stageId:'aliens-spore-nursery'});assert.equal(active.code,200);assert.equal(active.room.kind,'campaign');await view(p,'/?play=ranked');await p.waitForSelector('#resume-existing');assert.match(await p.locator('#resume-existing').innerText(),/Campaign/);assert.equal((await direct('/api/ranked')).room.id,active.room.id);await shot(p,'ranked-saved-campaign-prompt');await p.click('#back-existing');await p.waitForSelector('#battle');assert.equal((await direct('/api/ranked')).room.id,active.room.id);
 assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);console.log({captures,errors,failed});await browser.close();
 }catch(e){console.error(e);await browser.close();process.exitCode=1;}
})();
