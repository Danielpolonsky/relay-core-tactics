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
 const handlers={'/.netlify/functions/relay-accounts':accounts,'/api/accounts':accounts,'/.netlify/functions/relay-rooms':rooms,'/api/rooms':rooms,'/api/progression':h.handler,'/api/ranked':h.handler,'/api/chests':h.handler};
 const mime={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.ttf':'font/ttf','.png':'image/png','.webp':'image/webp','.webmanifest':'application/manifest+json'};
 const dist=path.resolve(__dirname,'../dist'),errors=[],failed=[],sent=[],evidence=[];
 const browser=await chromium.launch({headless:true,...process.env.CHROME_BIN&&{executablePath:process.env.CHROME_BIN},args:['--no-sandbox','--disable-dev-shm-usage']});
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
 try{
  const {p,ctx}=await open();console.log('signup');await create(p,'alice',0);assert.deepEqual((await profile(p)).campaign.tracks.filter(t=>t.owned).map(t=>t.faction),['robots']);evidence.push('new account through normal keyboard signup and starter selection');
  if(process.env.RELAY_TEST_RANKED_ONLY!=='1'){
  let winPaths=JSON.parse(fs.readFileSync(path.join(__dirname,'progression-campaign-wins.json'),'utf8'))[0];
  for(let ix=0;ix<winPaths.length;ix++){
   console.log('campaign',ix);const win=winPaths[ix];await p.goto(origin+'/campaign/');await p.click('[data-rival="'+win.opponentId+'"]');await p.waitForURL('**/?campaign=battle',{timeout:60000});await p.waitForSelector('#online-bar',{timeout:60000});await p.waitForSelector('[data-deploy-pick="S:patch"]',{state:"attached",timeout:60000});if(!await p.locator('[data-deploy-pick="S:patch"]').isVisible())await p.click("#hand-view-toggle");await p.waitForSelector('[data-deploy-pick="S:patch"]');
   await SS(p,'campaign-'+ix+'-battle');
   let offset=0;
   if(ix===0){
    await p.click('[data-deploy-pick="S:patch"]');
    assert(await p.locator('[data-wrap="-3,3"].available').count(),'Canonical deploy target must glow');
    const response=p.waitForResponse(r=>r.url().endsWith('/api/ranked')&&r.request().method()==='POST');
    await p.locator('[data-hex="-3,3"]').click({force:true});
    await SS(p,'campaign-0-deploy-selected');
    if(await p.locator('#confirm').isVisible())await p.click('#confirm');
    else console.log('confirm absent',await p.locator('#instruction').innerText(),await p.locator('#toast').innerText());
    const deployed=await(await response).json();assert.deepEqual(deployed.room.state.units['S:patch'].position,{q:-3,r:3});offset=1;evidence.push('actual touch reserve deployment accepted by authenticated canonical server');
   }
   await p.click('#menu');await p.click('#online-home');await p.waitForSelector('#battle');
   // Execute remaining known real legal strategy via the same authenticated command endpoint; the server makes the bot moves and records every step.
   let room=await api(p,'/api/ranked');let k=offset,attempts=0;
   while(room.room.phase==='playing'&&attempts++<500){
    if(room.room.state.activeTeam==='S'){const cmd=win.commands[k++];assert.ok(cmd,'Legal strategy exhausted');room=await api(p,'/api/ranked',{op:'command',matchId:room.room.id,revision:room.room.revision,requestId:'browser-move-'+String(++nonce).padStart(8,'0'),command:cmd});}
    else room=await api(p,'/api/ranked');assert.equal(room.code,200,JSON.stringify(room).slice(0,200));}
   assert.equal(room.room.phase,'ended');assert.equal(room.room.state.winner,'S');assert.ok(room.reward.receipt.campaign.firstClear);
   let prof=await profile(p);assert.equal(prof.campaign.tracks.find(t=>t.faction==='squirrels').cleared,ix+1);
   // Resume through the normal UI, never fabricate a result screen or set client profile.
   await go(p);await p.locator('.art-settings summary').click();await p.click('#resume-online');
   if(room.reward.receipt.chestId){
    await p.waitForSelector('[data-chest-view="victory"]',{timeout:60000});await SS(p,'campaign-'+ix+'-victory');
    await p.click('[data-ch-action="open"]');await p.waitForSelector('[data-chest-view="reveal"]');
    const countGeometry=await p.locator('.ch-reveal-count').evaluateAll(els=>els.map(el=>{const a=el.getBoundingClientRect(),b=el.closest('.ch-reveal-item').querySelector('.ch-reveal-face').getBoundingClientRect(),bank=el.closest('.ch-reveal-bank').getBoundingClientRect();return {text:el.textContent,a:a.toJSON(),b:b.toJSON(),bottom:bank.bottom};}));
    assert(countGeometry.length>=1&&countGeometry.every(x=>/^×[1-9][0-9]*$/.test(x.text)&&x.a.height>=20&&x.a.top>=x.b.bottom-1&&x.a.bottom<=x.bottom+4),'All real chest copy counters must fit directly beneath their cards '+JSON.stringify(countGeometry));
    await SS(p,'campaign-'+ix+'-reveal');
    await p.click('[data-ch-action="continue"]');await p.waitForSelector('[data-chest-view="recap"]');await SS(p,'campaign-'+ix+'-recap');
    const before=(await profile(p)).profile.revision;assert.ok((await profile(p)).inventory.chests.some(c=>c.status==='opened'));await p.click('[data-ch-action="done"]');
    assert((await profile(p)).profile.revision>=before);
   }else{await p.waitForSelector('#online-home');await p.click('#online-home');}
   await p.waitForTimeout(400);
  }
  const done=await profile(p);console.log('earned copies',Object.entries(done.profile.items).filter(([k,v])=>v.copies).map(([k,v])=>[k,v.copies]));assert.ok(done.campaign.tracks.find(t=>t.faction==='squirrels').owned);evidence.push('two actual canonical victories unlocked Bramblefolk and persisted receipt-backed chest opening');
  await p.goto(origin+'/campaign/#unlock:squirrels');await p.waitForSelector('.celebrationhero');await SS(p,'faction-unlock');
  await go(p);await p.click('[data-home-tab="decks"]');await p.waitForSelector('[data-def-info="sig_patch_up"]');await p.waitForFunction(()=>{const i=document.querySelector('[data-def-info="sig_patch_up"] .dc-painted-card');return [i?.currentSrc,i?.src,i?.dataset.fullFace].some(v=>v?.includes('svgView'));});await SS(p,'catalog');
  const {viewItem}=await import('../dist/progression/collection.js');
  const ready=Object.keys(done.profile.items).find(id=>c.byId[id]?.kind!=='crew'&&viewItem(c,done.profile,id).status==='ready');
  if(ready&&ready!=='sig_patch_up'){
    await p.click('[data-def-info="'+ready+'"]');await p.waitForSelector('[data-sp-upgrade]');assert(await p.locator('[data-sp-upgrade]').isEnabled());
    const pre=done.profile.items[ready].level;await p.click('[data-sp-upgrade]');
    await p.waitForFunction(async({id,pre})=>{const s=JSON.parse(localStorage.getItem('relay.account.v1'));const r=await(await fetch('/api/progression',{headers:{Authorization:'Bearer '+s.token}})).json();return r.profile.items[id].level>pre},{id:ready,pre});evidence.push('actual earned-copy upgrade: '+ready);
    await SS(p,'actual-upgrade');
    const milestone=c.byId[ready].milestones[0];
    let observed=(await profile(p)).profile.items[ready];
    while(milestone&&observed.level<milestone.level&&await p.locator('[data-sp-upgrade]').isEnabled()){
      const prior=observed.level;await p.click('[data-sp-upgrade]');
      await p.waitForFunction(async({id,pre})=>{const s=JSON.parse(localStorage.getItem('relay.account.v1'));const r=await(await fetch('/api/progression',{headers:{Authorization:'Bearer '+s.token}})).json();return r.profile.items[id].level>pre},{id:ready,pre:prior});
      observed=(await profile(p)).profile.items[ready];
    }
    if(milestone&&observed.level>=milestone.level){await p.click('[data-sp-tab="evolution"]');await p.click('[data-sp-milestone="'+milestone.id+'"]');
      const choice=viewItem(c,(await profile(p)).profile,ready).milestones[0].choices.find(x=>x.ready);
      if(choice){await p.click('[data-sp-choice="'+choice.id+'"]');await p.waitForSelector('[data-sp-evolve]');assert(await p.locator('[data-sp-evolve]').isEnabled());await p.click('[data-sp-evolve]');
        await p.waitForFunction(async({id,ch})=>{const s=JSON.parse(localStorage.getItem('relay.account.v1'));const r=await(await fetch('/api/progression',{headers:{Authorization:'Bearer '+s.token}})).json();return r.profile.items[id].unlockedEvolutions.includes(ch)},{id:ready,ch:choice.id});await SS(p,'actual-evolution');evidence.push('actual earned-copy evolution: '+choice.id);}
    }
    await p.click('[data-sp-back]');await p.waitForSelector('[data-def-info="sig_patch_up"]');
  }
  await p.click('[data-def-info="sig_patch_up"]');await p.waitForSelector('[data-sp-tab="upgrade"]');await SS(p,'spell-upgrade');
  if(await p.locator('[data-sp-upgrade]').isEnabled()){const pre=(await profile(p)).profile.items.sig_patch_up.level;await p.click('[data-sp-upgrade]');await p.waitForFunction(async n=>{const s=JSON.parse(localStorage.getItem('relay.account.v1'));const r=await(await fetch('/api/progression',{headers:{Authorization:'Bearer '+s.token}})).json();return r.profile.items.sig_patch_up.level>n},pre);evidence.push('actual card upgrade from earned copies');}
  await p.click('[data-sp-tab="evolution"]');await SS(p,'spell-evolution');await p.click('[data-sp-tab="upgrade"]');await p.click('[data-sp-owner]');await p.waitForSelector('[data-crew-progression]');await SS(p,'crew-upgrade');
  const research=p.locator('[data-cp-tab="research"]');
  await research.click();await p.waitForSelector('[data-cp-action="track"]',{timeout:15000});await SS(p,'research');
  const pin=p.locator('[data-cp-action="track"]').first();await pin.click();await p.waitForFunction(async()=>{const s=JSON.parse(localStorage.getItem('relay.account.v1'));const r=await(await fetch('/api/progression',{headers:{Authorization:'Bearer '+s.token}})).json();return r.profile.tracked==='patch';});evidence.push('actual account-owned research pin mutation');
  await go(p);await p.click('[data-arena-route-entry]');await p.waitForSelector('.ar-route-shell');await SS(p,'arena');
  }
  const other=await open(320,568);await create(other.p,'bobby',2);
  await go(other.p);await other.p.click('#battle');await other.p.click('#battle-ranked');
  await go(p);await p.click('#battle');await p.click('#battle-ranked');await p.click('#ranked-start');await p.waitForSelector('#ranked-queue');await SS(p,'queued');
  await other.p.click('#ranked-start');
  await other.p.waitForSelector('#online-bar',{timeout:60000});await p.waitForSelector('#online-bar',{timeout:60000});
  const [ra,rb]=await Promise.all([api(p,'/api/ranked'),api(other.p,'/api/ranked')]);assert.equal(ra.room.id,rb.room.id);assert.notEqual(ra.room.you,rb.room.you);await SS(other.p,'ranked-compact');assert.equal(ra.room.kind,'ranked');assert.equal(rb.room.kind,'ranked');
  evidence.push('two real distinct browser accounts matched, compact second seat');
  if(process.env.RELAY_TEST_RANKED_AI==='1'){
   const botUser=await open(390,844);await create(botUser.p,'charlie',1,true);evidence.push('new visitor follows a single shareable ranked URL through signup and starter directly to ranked choice');
   await botUser.p.click('#ranked-start');
   await botUser.p.waitForSelector('#ranked-queue');await SS(botUser.p,'queued-ai-fallback');
   // Advance the test fixture clock only; honest server route must create the named AI match.
   const begin=await api(botUser.p,'/api/ranked');assert.equal(begin.status,'queued');assert(begin.fallbackAt>at);
   at=begin.fallbackAt+100;await botUser.p.waitForSelector('#online-bar',{timeout:60000});
   const fallback=await api(botUser.p,'/api/ranked');assert.equal(fallback.room.kind,'ranked-ai');assert.equal(fallback.room.players.N.isAI,true);assert(fallback.room.botOpponentId);
   await SS(botUser.p,'ranked-ai');assert.match(await botUser.p.locator('#online-bar').innerText(),/AI rival/i);
   const initial=fallback.room.revision;
   if(fallback.room.state.activeTeam===fallback.room.you){await botUser.p.click('#end-turn');if(await botUser.p.locator('#confirm-end-turn').isVisible())await botUser.p.click('#confirm-end-turn');}
   let moved=await api(botUser.p,'/api/ranked');for(let i=0;i<40&&moved.room.revision<=initial+1;i++)moved=await api(botUser.p,'/api/ranked');
   assert(moved.room.revision>initial+1,'Canonical named AI must execute actual gameplay, not a cosmetic name');
   assert.equal(moved.room.kind,'ranked-ai');
   await botUser.p.reload();await botUser.p.waitForSelector('#online-bar');const resumed=await api(botUser.p,'/api/ranked');assert.equal(moved.room.id,resumed.room.id);
   await SS(botUser.p,'ranked-ai-resumed');assert.equal(await botUser.p.evaluate(()=>localStorage.getItem('relay.practice-bot-record.v1')),null);
   evidence.push('ranked queue waits then actual server assigns named AI; in-game badge identifies AI, actual AI gameplay advances and reload resumes same room without local practice credit');
   await botUser.ctx.close();
  }
  assert.equal(errors.length,0,errors.join('\n'));fs.writeFileSync(path.join(out,'results.json'),JSON.stringify({pass:true,mode:release?'strict-release':'private-staging',evidence,requests:sent,errors,failed},null,2));console.log(JSON.stringify({evidence,requests:sent.length,errors,failed:failed.slice(0,20)}));await ctx.close();await other.ctx.close();
 }catch(e){fs.writeFileSync(path.join(out,'failed.json'),JSON.stringify({evidence,errors,failed,sent,error:e.stack},null,2));throw e;}
 finally{await browser.close();sqlite.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
