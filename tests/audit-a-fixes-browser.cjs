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
 const h=createProgressionAuthority({store:cloudflareStore(db,'progression'),accountsHandler:accounts,catalog:c,policy:release?LIVE_REWARD_POLICY:{...LIVE_REWARD_POLICY,status:'private-test'},allowPrivateTest:!release,now:()=>at,rng:max=>0,journalOptions:{bot:(await import('../dist/bot.js')).createBot(),seedFor:s=>seed(s.stageId||'squirrels-stash-keepers'),firstFor:()=> 'S'},matchmakerOptions:{idFor:()=>('browser-'+String(++nonce).padStart(10,'0')),coin:()=>0}});
 const rooms=createRoomsHandler(cloudflareStore(db,'rooms'),{now:()=>at,collectionService:h.collectionRoomService});
 const {createGoogleAuthHandler,googleOAuthConfig}=await import('../server/google-auth.mjs');const google=createGoogleAuthHandler({accountStore:cloudflareStore(db,'accounts'),providerStore:cloudflareStore(db,'google-auth'),config:googleOAuthConfig({})});
 const handlers={'/.netlify/functions/relay-accounts':accounts,'/api/accounts':accounts,'/.netlify/functions/relay-rooms':rooms,'/api/rooms':rooms,'/api/progression':h.handler,'/api/ranked':h.handler,'/api/chests':h.handler};
 const mime={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.ttf':'font/ttf','.png':'image/png','.webp':'image/webp','.webmanifest':'application/manifest+json'};
 const dist=process.env.RELAY_A_BASELINE?path.resolve(process.env.RELAY_A_BASELINE,'dist'):path.resolve(__dirname,'../dist'),errors=[],failed=[],sent=[],evidence=[];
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

 const baseline=!!process.env.RELAY_A_BASELINE,proof=[],capture=[];
 const shot=async(p,n)=>{await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(80);await SS(p,n);capture.push(n);fs.writeFileSync(path.join(out,'checkpoint.json'),JSON.stringify({proof,capture,errors,failed},null,2));};
 const tap=async(p,selector,{scroll=false}={})=>{
  // Close a first-visit tip as a player would before using the page.
  const tip=p.locator('#ferry-guide [data-fg-close]').first();if(await tip.isVisible())await tip.tap();
  const x=p.locator(selector).first();await x.waitFor({state:'visible',timeout:30000});if(scroll)await x.scrollIntoViewIfNeeded();const b=await x.boundingBox();assert(b,selector);
  const hit=await x.evaluate(e=>{const a=e.getBoundingClientRect(),t=document.elementFromPoint(a.x+a.width/2,a.y+a.height/2);return t===e||e.contains(t);});assert(hit,'Actual tap center blocked: '+selector+' '+JSON.stringify(b));
  await p.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);
 };
 const direct=async(p,url)=>{await p.goto(origin+url,{waitUntil:'domcontentloaded',timeout:60000});};
 const home=async(p)=>{await direct(p,'/');await p.waitForSelector('#battle',{timeout:60000});};
 const snap=async(p,selector)=>p.locator(selector).evaluateAll(els=>els.map(e=>{const a=e.getBoundingClientRect(),t=document.elementFromPoint(a.x+a.width/2,a.y+a.height/2);return {id:e.id,aria:e.getAttribute('aria-label'),text:e.innerText,rect:a.toJSON(),hit:t===e||e.contains(t),style:{bg:getComputedStyle(e).backgroundImage,color:getComputedStyle(e).color,radius:getComputedStyle(e).borderRadius,clip:getComputedStyle(e).clipPath,mask:getComputedStyle(e).maskImage}};}));
 const fresh=async(p,user,starter)=>{
  await home(p);await tap(p,'#battle');await tap(p,'#play-create');await p.waitForSelector('#acct-user');
  if(!baseline){
   const submit=await snap(p,'#account-submit');assert(submit[0].hit&&submit[0].rect.height>=44);assert.equal(await p.locator('#account-submit').evaluate(e=>e.form?.id),'account-form');
   await p.fill('#acct-user','x');await p.fill('#acct-pass','short');await tap(p,'#account-submit');assert(await p.locator('#acct-user-err').isVisible());await shot(p,user+'-invalid-username');
   const a=await snap(p,'#account-submit');assert(a[0].hit&&a[0].rect.height>=44);
   await p.fill('#acct-user',user);await tap(p,'#account-submit');assert(await p.locator('#acct-pass-err').isVisible());await shot(p,user+'-invalid-password');
   const b=await snap(p,'#acct-pass, #account-submit');assert(b.every(x=>x.rect.height>=44));assert(b.find(x=>x.id==='account-submit').hit);
   proof.push({case:'A04 compact validation, real focus + submit footer',viewport:await p.viewportSize(),controls:b});
  }
  await p.fill('#acct-user',user);await p.fill('#acct-pass','origin-fixture-password');await tap(p,'#account-submit',{scroll:baseline});await p.waitForURL(u=>u.pathname.endsWith('/campaign/'),{timeout:90000});await p.waitForSelector('[data-pick="'+starter+'"]');await tap(p,'[data-pick="'+starter+'"]');await tap(p,'[data-confirm]',{scroll:true});await p.waitForSelector('.roads');await shot(p,user+'-campaign');assert.equal((await profile(p)).campaign.needsStarter,false);
 };
 try{
 const {ctx,p}=await open(Number(process.env.WIDTH||320),Number(process.env.HEIGHT||568));
 if(process.env.REWARD_ONLY==='1'||process.env.RECOVERY_ONLY==='1'){await create(p,'new_a',0);await home(p);}else{
 await home(p);await tap(p,'.art-settings summary');await p.waitForSelector('.home-privacy-link');await shot(p,'A01-settings');
 const privacy=await snap(p,'.home-privacy-link');proof.push({case:'A01 settings privacy',privacy});
 if(!baseline){assert.equal(privacy[0].style.color,'rgb(80, 40, 15)');assert(privacy[0].style.bg.includes('sign-brass.webp'));assert(privacy[0].rect.height>=44);await tap(p,'.home-privacy-link',{scroll:true});await p.waitForURL('**/privacy/');await p.getByRole('link',{name:'Return to Relay Core Tactics'}).click();await p.waitForSelector('#battle');await tap(p,'.art-settings summary');}
 await tap(p,'#secondary-settings-trigger');await p.waitForSelector('.home-preferences-sheet, .standard-sheet');await shot(p,'A02-preferences');const bg=await snap(p,'#modal-root .overlay');proof.push({case:'A02 menu-origin backdrop',bg});if(!baseline)assert(bg[0].style.bg.includes('home-garden.webp'));await tap(p,'[data-close]');await p.waitForSelector('#home-difficulty');await tap(p,'#home-difficulty');await shot(p,'A02-difficulty');await tap(p,'[data-close]');await home(p);
 await fresh(p,baseline?'baseline_a':'new_a',0);
 await home(p);await tap(p,'#home-chests');await p.waitForSelector('[data-chest-view=gallery]');await shot(p,'A03-chest-empty');
 const dock=await snap(p,'[data-chest-view=gallery] [aria-label="Battle"],[data-chest-view=gallery] [aria-label="Factions"]');const shell=await snap(p,'.progression-chest-page');proof.push({case:'A03 empty chest gallery actual dock center',dock,shell});assert.equal(dock.length,2);
 if(!baseline){assert(dock.every(x=>x.hit));assert.equal(shell[0].style.radius,'0px');await tap(p,'[data-chest-view=gallery] [aria-label="Factions"]');await p.waitForSelector('[data-approved-secondary=factions]');await home(p);await tap(p,'#home-chests');await p.waitForSelector('[data-chest-view=gallery]');await tap(p,'[data-chest-view=gallery] [aria-label="Battle"]');await p.waitForSelector('#battle');}
 await direct(p,'/campaign/#campaign');await p.waitForSelector('.roads');
 if(baseline){
  await tap(p,'[data-preview]',{scroll:true});await p.waitForSelector('.celebrationhero');await shot(p,'A05-original-preview');
 }else{
  const v=await profile(p),tracks=v.campaign.tracks.filter(t=>!t.owned);assert.equal(tracks.length,3);
  for(const t of tracks){await tap(p,'[data-preview-faction="'+t.faction+'"]',{scroll:true});await p.waitForSelector('.celebrationhero');assert(p.url().includes('unlock:'+t.faction));assert.equal(await p.locator('.squad-member').count(),4);await shot(p,'A05-preview-'+t.faction);await tap(p,'[data-go=campaign]',{scroll:true});await p.waitForSelector('.roads');}
  proof.push({case:'A05 independent actual faction preview paths',tracks:tracks.map(t=>t.faction)});
 }
 await direct(p,'/campaign/#rewards');await p.waitForSelector('.research-delivery');await shot(p,'A07-research-empty');if(!baseline){assert.equal(await p.locator('.tabbar').count(),0);assert.match(await p.locator('.campname').innerText(),/Campaign/);assert.match(await p.locator('.notice').innerText(),/Campaign research/);await tap(p,'.research-link',{scroll:true});await p.waitForURL('**/?tab=factions');await p.waitForSelector('[data-approved-secondary=factions]');}
 await direct(p,'/?play=ranked');await p.waitForSelector('#ranked-start');await shot(p,'A06-ranked');
 if(!baseline){assert((await snap(p,'.ranked-audit-sheet'))[0].style.bg==='none');await tap(p,'#ranked-start');await p.waitForSelector('#ranked-queue');await p.waitForFunction(()=>document.querySelector('[data-rank-caption]')?.textContent.includes('Searching'));await shot(p,'A06-ranked-queue');await tap(p,'#ranked-cancel');await p.waitForSelector('#battle');assert.equal((await api(p,'/api/ranked')).status,'idle');proof.push({case:'A06 actual isolated ranked queue/cancel',status:'idle'});}
 // Landscape check on existing actual account, same context, no second Chromium.
 await p.setViewportSize({width:844,height:390});await home(p);if(await p.locator('#rotate-continue').isVisible())await tap(p,'#rotate-continue');await shot(p,'A08-landscape-home');const buttons=await snap(p,'.home-command-menu button');proof.push({case:'A08 wide home controls',buttons});
 if(!baseline){assert(buttons.every(x=>x.hit&&x.rect.width>=44&&x.rect.height>=44),JSON.stringify(buttons));}
 await direct(p,'/campaign/#campaign');await p.waitForSelector('.roads');await shot(p,'A08-landscape-campaign');const campaign=await snap(p,'#app,.road header .faction-preview');proof.push({case:'A08 landscape campaign',campaign});if(!baseline){assert(campaign[0].rect.width>=500);assert(campaign.slice(1).every(x=>x.rect.width>100));}
 await direct(p,'/?tab=account');await p.waitForSelector('#sign-out');await shot(p,'A08-landscape-account');
 }
 if(!baseline&&(process.env.RECOVERY==='1'||process.env.RECOVERY_ONLY==='1')){
  await p.setViewportSize({width:1280,height:800});await home(p);await shot(p,'A08-desktop-home');
  await p.setViewportSize({width:320,height:568});await direct(p,'/?tab=account');await p.waitForSelector('#sign-out');
  await tap(p,'.account-recovery summary',{scroll:true});await p.fill('#recovery-current','wrong-password');await tap(p,'#recovery-generate button',{scroll:true});await p.waitForSelector('#recovery-status:visible');await shot(p,'A04-recovery-error');
  await p.fill('#recovery-current','origin-fixture-password');await tap(p,'#recovery-generate button',{scroll:true});await p.waitForSelector('#recovery-key:visible');const key=await p.locator('#recovery-key').innerText();assert(key.length>12);await tap(p,'#recovery-hide',{scroll:true});await p.waitForSelector('#sign-out');await tap(p,'#sign-out',{scroll:true});await p.waitForSelector('#acct-user');
  await tap(p,'[data-account-mode=recover]',{scroll:true});await p.waitForSelector('#acct-recovery');await p.fill('#acct-user','new_a');await p.fill('#acct-recovery',key);await p.fill('#acct-pass','new-fixture-password');await p.locator('#acct-pass').focus();await p.setViewportSize({width:320,height:360});await p.locator('#acct-pass').scrollIntoViewIfNeeded();const footer=await snap(p,'#account-submit');assert(footer[0].hit&&footer[0].rect.height>=44);await p.locator('#acct-recovery').evaluate(e=>e.type='password');await shot(p,'A04-recovery-compressed-viewport');await p.keyboard.press('Enter');await p.waitForURL(u=>u.searchParams.get('onboarding')==='1'||u.pathname.endsWith('/campaign/')||u.pathname==='/',{timeout:60000});await p.waitForFunction(()=>JSON.parse(localStorage.getItem('relay.account.v1')||'null')?.token);proof.push({case:'A04 actual recovery key, invalid password and successful reset via Enter',compressedViewport:footer});
  await p.setViewportSize({width:390,height:844});await home(p);await shot(p,'A08-normal-home');
 }
 // Back to compact; legitimate two first clears allow actual receipt and chest flow.
 if(!baseline&&process.env.FULL_REWARDS==='1'){
  await p.setViewportSize({width:320,height:568});
  const prof=await profile(p),mut=await api(p,'/api/progression',{op:'mutate',command:{type:'track',id:'patch'},expectedRevision:prof.profile.revision,requestId:'audit-a-track-patch-1'});assert.equal(mut.code,200);
  const wins=JSON.parse(fs.readFileSync(path.join(__dirname,'progression-campaign-wins.json'),'utf8'))[0];
  for(const [ix,win] of wins.entries()){
   let r=await api(p,'/api/ranked',{op:'start',mode:'campaign',stageId:win.opponentId});assert.equal(r.code,200);let i=0,k=0;
   while(r.room.phase==='playing'&&k++<500){if(r.room.state.activeTeam==='S'){const cmd=win.commands[i++];assert(cmd);r=await api(p,'/api/ranked',{op:'command',matchId:r.room.id,revision:r.room.revision,requestId:'audit-a-move-'+String(++nonce).padStart(8,'0'),command:cmd});}else r=await api(p,'/api/ranked');assert.equal(r.code,200,JSON.stringify(r).slice(0,200));}
   assert.equal(r.room.state.winner,'S');assert(r.reward.receipt.campaign.firstClear);assert(r.reward.receipt.chestId);
   await p.setViewportSize(ix?{width:390,height:844}:{width:320,height:568});await home(p);await tap(p,'.art-settings summary');await tap(p,'#resume-online',{scroll:true});await p.waitForSelector('[data-chest-view=victory]',{timeout:60000});await shot(p,'A03-'+ix+'-victory');
   assert.equal((await snap(p,'.progression-chest-page'))[0].style.radius,'0px');
   await tap(p,'[data-ch-action=open]');await p.waitForSelector('[data-chest-view=reveal]');await shot(p,'A03-'+ix+'-reveal');
   const geometry=await snap(p,'[data-ch-action=continue]');assert(geometry[0].hit);
   await tap(p,'[data-ch-action=continue]');await p.waitForSelector('[data-chest-view=recap]');await shot(p,'A03-'+ix+'-recap');await tap(p,'[data-ch-action=done]');
   await p.waitForTimeout(700);await p.waitForLoadState('domcontentloaded');const receipt=(await profile(p)).inventory.research;proof.push({case:'A03 legal canonical chest opened and recap',ix,match:r.room.id,research:receipt});
   if(await p.locator('.rp-complete-overlay').isVisible().catch(()=>false)){await shot(p,'A07-research-complete');await tap(p,'[data-rp-close]');await shot(p,'A07-research-receipt');}
   await p.waitForTimeout(1200);await p.waitForLoadState('domcontentloaded');const q=await api(p,'/api/ranked');if(q.status==='matched'&&q.room?.phase==='ended')await api(p,'/api/ranked',{op:'leave'});
  }
  await direct(p,'/campaign/#campaign');await p.waitForSelector('.roads');await tap(p,'[data-preview-faction=squirrels]',{scroll:true});await p.waitForSelector('.celebrationhero');assert.match(await p.locator('.gtitle').innerText(),/is yours/);await shot(p,'A05-earned-faction');
 }
 await ctx.close();assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);fs.writeFileSync(path.join(out,'results.json'),JSON.stringify({proof,capture,errors,failed},null,2));console.log(JSON.stringify({proof:proof.map(x=>x.case),captures:capture.length,errors,failed},null,2));
 }catch(e){fs.writeFileSync(path.join(out,'failure.json'),JSON.stringify({proof,capture,errors,failed,error:e.stack},null,2));throw e;}finally{await browser.close();sqlite.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
