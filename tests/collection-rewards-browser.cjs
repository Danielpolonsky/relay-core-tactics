// Phone flow for Gold, rewards, discovery and achievements against the real
// local server, a real account session and the authoritative collection store.
// Usage: node tests/collection-rewards-browser.cjs [WIDTHxHEIGHT] [shots folder] [hub|cards]
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawn}=require('node:child_process'),{pathToFileURL}=require('node:url');
const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs');
const [width,height]=(process.argv[2]||'390x844').split('x').map(Number),shots=process.argv[3]||null,part=process.argv[4]||'all',root=path.resolve(__dirname,'..');
const load=file=>import(pathToFileURL(path.join(root,file)));
(async()=>{
 const data=fs.mkdtempSync(path.join(os.tmpdir(),'relay-rewards-'));if(shots)fs.mkdirSync(shots,{recursive:true});
 const server=spawn(process.execPath,['server.mjs'],{cwd:root,env:{...process.env,PORT:'0',RELAY_LOCAL_PROGRESSION:'release',RELAY_LOCAL_DATA_DIR:data},stdio:['ignore','pipe','inherit']});
 let browser;
 try{
  const base=await new Promise((ok,no)=>{server.stdout.on('data',b=>{const m=/http:\S+/.exec(String(b));if(m)ok(m[0]);});server.on('exit',()=>no(Error('Server stopped')));});
  const post=async(url,body,token)=>{const r=await fetch(base+url,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body)});const d=await r.json();assert.ok(r.ok,JSON.stringify(d));return d;};
  const signed=await post('/api/accounts',{op:'signup',username:'phonecheck',password:'local-only-Phone-1'}),token=signed.token,read=async()=>(await fetch(base+'/api/progression',{headers:{Authorization:'Bearer '+token}})).json();
  const act=async command=>post('/api/progression',{op:'mutate',command,expectedRevision:(await read()).profile.revision,requestId:'seed-'+Math.random().toString(36).slice(2)},token);
  await act({type:'starter',faction:'robots'});await read();
  // Fixture balances only. Everything after this goes through the real screens.
  const {createAuthoritativeCollectionStore}=await load('server/chest-service.mjs'),{releaseProgressionCatalog}=await load('server/progression-catalog.mjs'),{localStore}=await load('server/local-store.mjs'),{depositCopies}=await load('dist/progression/collection.js');
  const catalog=releaseProgressionCatalog(),action=catalog.byId.patch.signatureIds[0],store=createAuthoritativeCollectionStore({store:localStore(path.join(data,'progression')),catalog});
  const seed=fn=>store.transact('phonecheck',p=>{const q=structuredClone(p);fn(q);q.revision++;return {profile:q};});
  await seed(q=>{q.items.patch.copies=9;q.items[action].copies=9;q.verifiedWins=6;q.gold=45;q.rewards.daily.forEach(d=>d.progress=d.goal);q.rewards.weekly.points=9;q.rewards.seasonal.points=11;q.rewards.reputation.robots={points:7,claimed:[]};q.wildcards.robots=20;
   const locked=Object.values(catalog.byId).find(r=>r.collectible&&!r.legacy&&r.kind==='spell'&&!r.ownerId&&r.faction==='robots'&&!q.items[r.id]);depositCopies(catalog,q,locked.id,2);});
  browser=await playwright.chromium.launch(browserLaunchOptions());
  const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:2,hasTouch:true,isMobile:true,serviceWorkers:'block'}),errors=[];
  await ctx.addInitScript(s=>{localStorage.setItem('relay.settings.v1',JSON.stringify({coach:99,motion:false}));if(!localStorage.getItem('relay.account.v1'))localStorage.setItem('relay.account.v1',JSON.stringify(s));},{token,username:'phonecheck',displayName:'phonecheck',revision:signed.profile?.revision??signed.revision??0,decks:[],activeDeck:{},deckBase:[],activeBase:{}});
  const p=await ctx.newPage();p.setDefaultTimeout(6000);
  await p.addLocatorHandler(p.locator('#ferry-guide:not([hidden]) [data-fg-close]').first(),b=>b.tap());
  const synced=()=>p.waitForFunction(()=>document.querySelector('#footer-status')?.textContent.includes('SYNCED'),null,{timeout:20000}),tap=s=>p.locator(s).first().tap();
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/favicon/.test(m.text()))errors.push(m.text());});
  let n=0;const shot=async name=>{if(shots)await p.screenshot({path:path.join(shots,width+'-'+String(++n).padStart(2,'0')+'-'+name+'.png')});};
  // No sideways scroll, no control under 44px and no clipped label on any page.
  const fits=async where=>{const bad=await p.evaluate(()=>{const page=document.querySelector('.fp-page'),out=[];if(!page)return ['no page'];
   if(document.documentElement.scrollWidth>innerWidth+1)out.push('page wider than screen');
   for(const el of page.querySelectorAll('button,.fp-row,.fp-block,h1,h2')){const r=el.getBoundingClientRect();if(!r.width||el.closest('[inert]'))continue;const name=el.className+' '+el.textContent.trim().slice(0,30);
    if(r.left<-1||r.right>innerWidth+1)out.push('outside: '+name);if(el.scrollWidth>el.clientWidth+2&&el.clientWidth)out.push('clipped: '+name);if(el.tagName==='BUTTON'&&(r.height<41||r.width<41))out.push('small '+Math.round(r.width)+'x'+Math.round(r.height)+': '+name);}
   return out;});assert.deepEqual(bad,[],where);};
  const gold=async()=>Number((await p.locator('.fp-purse b').textContent()).replace(/\D/g,''));
  if(part!=='cards'){
  await p.goto(base);await synced();
  await p.locator('#home-more:visible').first().tap();await p.locator('#home-chests:visible').first().tap();
  await p.locator('.fp-hub').waitFor();await shot('chests');await fits('Chests');
  await p.locator('[data-ch-action=hub-rewards]').tap();await p.locator('.fp-rewards [data-block=today]').waitFor();await shot('rewards');await fits('Rewards');
  assert.equal(await gold(),45);
  // A gift opens as a real one-roll chest and cannot be claimed again.
  await p.locator('[data-claim^="gift:"]').tap();await p.locator('.fp-won').waitFor();await shot('gift');await fits('Gift');
  assert.equal(await gold(),75);
  await p.locator('.fp-won [data-open]').tap();await p.locator('.fp-chest-odds').waitFor();await p.locator('.fp-chest-odds summary').tap();await shot('chest-odds');await fits('Chest odds');
  await p.locator('[data-ch-action=open]').tap();await p.locator('[data-ch-action=continue]').waitFor();await p.waitForTimeout(300);await shot('reveal');await fits('Reveal');
  await p.locator('[data-ch-action=continue]').tap();await p.locator('[data-ch-action=done]').waitFor();await shot('recap');
  await p.locator('[data-ch-action=done]').tap();await p.locator('.fp-rewards').waitFor();assert.equal(await p.locator('[data-claim^="gift:"]').count(),0);
  await p.locator('[data-claim^="daily:"]').first().tap();await p.locator('.fp-won [data-later]').tap();assert.equal(await gold(),115);
  await p.locator('[data-block=week] [data-claim]').first().tap();await p.waitForFunction(()=>/215/.test(document.querySelector('.fp-purse b')?.textContent));
  await p.locator('[data-more=season]').tap();await p.locator('[data-block=season]').scrollIntoViewIfNeeded();await shot('season');await fits('Season open');
  assert.equal(await p.locator('[data-block=season] .fp-row').count(),10);
  await p.locator('[data-block=pack]').scrollIntoViewIfNeeded();assert.match(await p.locator('[data-confirm=pack]').textContent(),/Need 185 more Gold/);await shot('pack');
  await p.locator('[data-block=odds]').scrollIntoViewIfNeeded();await shot('odds');await fits('Odds');
  // Achievements: earlier wins are ready, each claim stands alone.
  await p.locator('[data-hub=achievements]').tap();await p.locator('[data-block=goals]').waitFor();await shot('achievements');await fits('Achievements');
  const ready=await p.locator('[data-block=ready] [data-claim]').count();assert.equal(ready,2);
  await p.locator('[data-claim="wins:1"]').tap();await p.waitForFunction(()=>/275/.test(document.querySelector('.fp-purse b')?.textContent));
  assert.equal(await p.locator('[data-block=ready] [data-claim]').count(),1);await shot('claimed');
  await p.locator('.fp-goal [data-more=wins]').tap();await p.locator('.fp-goal ol').waitFor();await p.locator('.fp-goal ol').scrollIntoViewIfNeeded();await shot('goal-steps');await fits('Goal steps');
  // Reload: claims and balance are on the server, not the page.
  let v=await read();assert.equal(v.profile.gold,275);assert.deepEqual(v.profile.achievements,['wins:1']);
  await p.locator('[data-hub=chests]').tap();await p.locator('.fp-hub [data-ch-action=hub-chests][aria-current]').waitFor();await shot('chest-queue');
  // Upgrades show copies and Gold, then spend both.
  console.log('PASS rewards, chest and achievements at '+width+'x'+height);}
  if(part!=='hub'){
  const saved=async()=>(await read()).profile;let before=await saved();
  await p.goto(base+'/?tab=factions');await synced();
  await tap('[data-open-faction="robots"]');await tap('.gallery-pick[data-unit-info="patch"]');await p.locator('[data-cp-action=upgrade]').waitFor();await shot('crew-upgrade');
  assert.match(await p.locator('[data-cp-action=upgrade]').textContent(),/10 Gold/);
  await tap('[data-cp-action=upgrade]');await p.locator('.cp-notice',{hasText:'Upgraded'}).waitFor();
  let now=await saved();assert.equal(now.gold,before.gold-10);assert.equal(now.items.patch.level,2);await shot('crew-upgraded');
  await store.transact('phonecheck',q=>({profile:{...q,gold:3,revision:q.revision+1}}));
  await p.goto(base+'/?tab=factions');await synced();await tap('[data-open-faction="robots"]');await tap('.gallery-pick[data-unit-info="patch"]');
  await p.locator('.cp-cost[data-short=true]',{hasText:'17 short'}).waitFor();assert.ok(await p.locator('[data-cp-action=upgrade]').isDisabled());await shot('crew-short');
  await tap('[data-cp-tab=research]');await p.locator('[data-cp-action=track]').waitFor();await shot('crew-research');
  // A crew member still to find shows its bar and cannot be researched.
  const hidden=Object.values(catalog.byId).find(r=>r.collectible&&!r.legacy&&r.kind==='crew'&&(r.access??r.faction)==='robots'&&!now.items[r.id]).id;
  await p.goto(base+'/?tab=factions');await synced();await tap('[data-open-faction="robots"]');await tap('.gallery-pick[data-unit-info="'+hidden+'"]');await p.locator('.cp-content').waitFor();await shot('crew-locked');
  await tap('[data-cp-tab=research]');await p.locator('[data-research-state=locked]').first().waitFor();assert.equal(await p.locator('[data-cp-action=track]').count(),0);await shot('crew-locked-research');
  // Action cards: Gold on the upgrade, research pin, and a locked card's bar.
  await store.transact('phonecheck',q=>({profile:{...q,gold:60,revision:q.revision+1}}));
  await p.goto(base+'/?tab=decks');await synced();await p.locator('[data-catalog-tab="catalog"]').waitFor({timeout:20000});await tap('[data-catalog-tab="catalog"]');await p.locator('.dc-scroll [data-def-info]').first().waitFor();await shot('catalog');
  await tap('.dc-scroll [data-def-info="'+action+'"]');await p.locator('.sp-gold-row').waitFor();await shot('action-upgrade');
  await tap('[data-sp-upgrade]');await p.locator('.sp-message',{hasText:'Upgraded'}).waitFor();now=await saved();assert.equal(now.gold,50);assert.equal(now.items[action].level,2);
  await tap('[data-sp-track]');await p.locator('[data-sp-track][aria-pressed=true]').waitFor();assert.equal((await saved()).tracked,action);await shot('action-pinned');
  const partial=Object.keys(now.discovery)[0];await tap('[data-sp-back]');await tap('.dc-scroll [data-def-info="'+partial+'"]');await p.locator('.sp-found').waitFor();await shot('action-locked');
  console.log('PASS crew and action upgrades, Gold, research and discovery at '+width+'x'+height);}
  assert.deepEqual(errors,[]);await ctx.close();
 }catch(e){console.error(e);process.exitCode=1;}finally{await browser?.close();server.kill();fs.rmSync(data,{recursive:true,force:true});}
})();
