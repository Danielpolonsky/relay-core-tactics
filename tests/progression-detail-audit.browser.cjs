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
 const {createGoogleAuthHandler,googleOAuthConfig}=await import('../server/google-auth.mjs');const google=createGoogleAuthHandler({accountStore:cloudflareStore(db,'accounts'),providerStore:cloudflareStore(db,'google-auth'),config:googleOAuthConfig({})});
 const handlers={'/.netlify/functions/relay-accounts':accounts,'/api/accounts':accounts,'/.netlify/functions/relay-rooms':rooms,'/api/rooms':rooms,'/api/progression':h.handler,'/api/ranked':h.handler,'/api/chests':h.handler};
 const mime={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.ttf':'font/ttf','.png':'image/png','.webp':'image/webp','.webmanifest':'application/manifest+json'};
 const dist=path.resolve(__dirname,'../dist'),errors=[],failed=[],sent=[],evidence=[];
 const browser=await chromium.launch({headless:true,...process.env.CHROME_BIN&&{executablePath:process.env.CHROME_BIN},args:['--no-sandbox','--disable-dev-shm-usage']});
 const open=async(w=390,height=844)=>{const ctx=await browser.newContext({viewport:{width:w,height},deviceScaleFactor:1,hasTouch:w<700,isMobile:w<700,reducedMotion:'reduce',serviceWorkers:'block',offline:true});await ctx.addInitScript(origin=>{if(location.origin!==origin)return;localStorage.setItem('relay.settings.v1',JSON.stringify({motion:false,coach:99,confirmActions:true}));},origin);const p=await ctx.newPage();
  // First-visit explanations can cover the controls on short screens.
  await p.addLocatorHandler(p.locator('#ferry-guide:not([hidden]) [data-fg-close]').first(),button=>button.tap());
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

 const store=cloudflareStore(db,'progression');
 const fixture=async(p,mutate)=>{
  const a=await profile(p),k='collections/'+a.owner,old=await store.getWithMetadata(k),data=structuredClone(old.data);
  mutate(data.profile);
  data.profile.revision++;
  const {validateCollection}=await import('../dist/progression/collection.js');
  validateCollection(data.profile,c);
  assert((await store.set(k,JSON.stringify(data),{onlyIfMatch:old.etag})).modified);
 };
 async function login(p,name,create){
  await p.goto(origin+'/?play=ranked');await p.waitForSelector('#play-create');await p.click(create?'#play-create':'#play-signin');
  await p.fill('#acct-user',name);await p.fill('#acct-pass','origin-fixture-password');await p.click('#account-submit');
  if(create){await p.waitForURL(u=>u.pathname==='/campaign/',{timeout:90000});await p.waitForSelector('[data-pick="0"]');await p.click('[data-pick="0"]');await p.click('[data-confirm]');await p.waitForSelector('#ranked-start',{timeout:60000});}
  else await p.waitForSelector('#ranked-start',{timeout:90000});
  await p.click('#ranked-back');await p.waitForSelector('#battle');
 }
 const deck=async p=>{await p.click('[data-home-tab="decks"]');await p.waitForSelector('[data-def-info="cmd_dash"]');};
 const crew=async(p,id)=>{await p.click('[data-home-tab="factions"]');await p.click('[data-open-faction="robots"]');const node=p.locator('.gallery-list [data-unit-info="'+id+'"]:visible').first();await node.click();await p.waitForSelector('[data-crew-view="'+id+'"]');};
 const branches=async(p,selector,item)=>{
  const marks=await p.locator(selector+' [data-evo-branch]').evaluateAll(nodes=>nodes.map(n=>({
   branch:n.dataset.evoBranch,art:n.dataset.evoArt,print:n.innerHTML,label:n.closest('button').innerText,
   visible:n.checkVisibility()&&n.getBoundingClientRect().width>0
  })));
  assert.deepEqual(marks.map(m=>m.branch),[item+'.1.a',item+'.1.b']);
  assert(marks.every(m=>m.art&&m.visible),JSON.stringify(marks));
  // Related effects can share a symbol. Ferry uses distinct printed sides and names.
  assert.notEqual(marks[0].print,marks[1].print);
  assert.notEqual(marks[0].label,marks[1].label);
 };
 const complete=async (p,sel)=>{const l=p.locator(sel);assert(await l.count(),sel);const g=await l.first().evaluate(e=>({height:e.clientHeight,scroll:e.scrollHeight,width:e.clientWidth,sw:e.scrollWidth}));assert(g.height>=g.scroll-2&&g.width>=g.sw-2,sel+' clipped '+JSON.stringify(g));};
 const sizes=[[390,844],[320,568]];
 if(process.argv.includes('--phones'))sizes.push([360,800],[375,667],[430,932]);
 try{
  for(const [w,hgt] of sizes){
   const {p,ctx}=await open(w,hgt);const name='auditdetail'+w;await login(p,name,true);
   await fixture(p,state=>{
    Object.assign(state.generals.mechanarch,{level:4,xp:c.rules.generalXPThresholds[3]});
    Object.assign(state.items.cmd_dash,{level:2,copies:c.rules.costs.common[1]+c.rules.costs.common[2]});
   });
   await p.reload();await p.waitForSelector('#ranked-start');await p.click('#ranked-back');
   // Each open crew panel listens for compact layout changes. Returning to
   // the roster, another unit, or Decks must release the old listener.
   await p.evaluate(()=>{
    const listeners=new Set(),proto=MediaQueryList.prototype;
    const {addEventListener:add,removeEventListener:remove}=proto;
    proto.addEventListener=function(type,fn,...rest){
     if(type==='change'&&this.media==='(max-height: 650px)')listeners.add(fn);
     return add.call(this,type,fn,...rest);
    };
    proto.removeEventListener=function(type,fn,...rest){
     if(type==='change'&&this.media==='(max-height: 650px)')listeners.delete(fn);
     return remove.call(this,type,fn,...rest);
    };
    window.countCrewListeners=()=>listeners.size;
   });
   const checkListeners=async count=>assert.equal(await p.evaluate(()=>window.countCrewListeners()),count,'active crew layout listeners');
   const before=await profile(p);
   await crew(p,'mechanarch');await p.waitForSelector('.cp-general-training');assert.match(await p.locator('.cp-general-summary').innerText(),/Level 4/);assert.match(await p.locator('.cp-general-summary').innerText(),/XP to Lv 5/);
   assert.equal(await p.locator('[data-cp-tab="research"]').count(),0);assert.equal(await p.locator('[data-cp-action="upgrade"]').count(),0);
   await complete(p,'.cp-passive-copy p');await SS(p,w+'-general-training');await p.click('[data-cp-tab="evolution"]');
   await branches(p,'.cp-branch-art','mechanarch');
   await p.locator('[data-cp-choice="mechanarch.1.a"]').scrollIntoViewIfNeeded();await p.click('[data-cp-choice="mechanarch.1.a"]');await SS(p,w+'-general-evolution');await p.click('[data-cp-action="evolve"]');
   await p.waitForFunction(async()=>{const t=JSON.parse(localStorage.getItem('relay.account.v1')).token;const a=await(await fetch('/api/progression',{headers:{Authorization:'Bearer '+t}})).json();return a.profile.generals.mechanarch.unlockedEvolutions.includes('mechanarch.1.a');});
   const after=await profile(p);assert.equal(after.profile.generals.mechanarch.xp,before.profile.generals.mechanarch.xp);assert.equal(after.profile.generals.mechanarch.level,4);evidence.push(w+' real General evolution CAS; XP not spent');
   await checkListeners(1);
   await p.click('.gallery-back');await checkListeners(0);await p.locator('[data-unit-info="patch"]:visible').first().click();await p.waitForSelector('[data-crew-view="patch"]');await complete(p,'.cp-passive-copy p');await SS(p,w+'-patch-upgrade');await p.click('[data-cp-tab="evolution"]');await p.locator('.cp-branches').scrollIntoViewIfNeeded();for(const r of await p.locator('.cp-branch-text').all()){const g=await r.evaluate(e=>({h:e.clientHeight,sh:e.scrollHeight,txt:e.innerText}));assert(g.h+2>=g.sh,JSON.stringify(g));assert(g.txt.includes('Read full rule'));}
   await SS(p,w+'-patch-evolution');await p.click('[data-cp-detail="patch.1.a"]');assert.match(await p.locator('.cp-expanded').innerText(),/Ordinary 3-hex reach and LOS apply/);await SS(p,w+'-patch-full-rule');await p.click('[data-cp-action="close-details"]');
   await checkListeners(1);
   await deck(p);await checkListeners(0);await p.click('[data-def-info="cmd_dash"]');await p.waitForSelector('.sp-plateau');assert.match(await p.locator('.sp-plateau').innerText(),/Next evolution at Lv 4/);assert.equal(await p.locator('.sp-stat-row').count(),0);await SS(p,w+'-dash-plateau');
   await p.click('[data-sp-tab="evolution"]');await branches(p,'.sp-branch-art','cmd_dash');await SS(p,w+'-dash-evolution');await p.click('[data-sp-choice="cmd_dash.1.b"]');await p.click('[data-sp-read-rule]');assert.match(await p.locator('.sp-rule-detail').innerText(),/last vacated hex/);await SS(p,w+'-dash-full-rule');await p.click('[data-sp-close-rule]');
   for(let j=0;j<4;j++){
    assert(await p.locator('.sp-header-art').evaluate(e=>e.complete&&e.naturalWidth>0));
    const back=p.locator('[data-sp-back]');
    const target=await back.evaluate(el=>{
     const b=el.getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2;
     const hits=[[-21,0],[21,0],[0,-21],[0,21]].map(([dx,dy])=>document.elementFromPoint(x+dx,y+dy)?.closest('[data-sp-back]')===el);
     return {x,y,hits,width:b.width,height:b.height};
    });
    assert(target.hits.every(Boolean),'44px Back target '+JSON.stringify(target));
    await p.touchscreen.tap(target.x+(j%2?21:-21),target.y);
    await p.waitForSelector('[data-def-info="sig_patch_up"]');
    await p.click('[data-def-info="sig_patch_up"]');
    await p.waitForSelector('.spell-progression-page');
    await p.locator('.sp-header-art').evaluate(e=>e.decode());
    assert.equal(await back.count(),1);
   }
   await SS(p,w+'-patch-up-spell');await p.click('[data-sp-tab="evolution"]');await SS(p,w+'-patch-up-evolution');await p.click('[data-sp-back]');await p.reload();
   await p.waitForSelector('#ranked-start');
   const reopened=await profile(p);
   assert.deepEqual(reopened.profile.generals,after.profile.generals);
   assert.deepEqual(reopened.profile.items,before.profile.items,'Reading spell rules must not spend copies');
   assert.deepEqual(reopened.profile.generals.mechanarch.unlockedEvolutions,['mechanarch.1.a']);
   // Use the shipped upgrade and evolution controls and the local authority.
   // A plateau still costs exactly the advertised number of copies.
   await p.click('#ranked-back');
   await deck(p);
   await p.tap('[data-def-info="cmd_dash"]');
   for(const level of [3,4]){
    await p.tap('[data-sp-upgrade]');
    await p.locator('.sp-message').filter({hasText:'Upgraded to Lv '+level}).waitFor();
    const upgraded=(await profile(p)).profile;
    assert.equal(upgraded.items.cmd_dash.level,level);
    assert.equal(upgraded.items.cmd_dash.copies,level===3?c.rules.costs.common[2]:0);
    assert.deepEqual(upgraded.wildcards,before.profile.wildcards);
   }
   await p.tap('[data-sp-tab="evolution"]');
   await p.tap('[data-sp-choice="cmd_dash.1.b"]');
   await p.tap('[data-sp-evolve]');
   await p.locator('.sp-message').filter({hasText:'Breadcrumb chosen'}).waitFor();
   await p.reload();
   await p.waitForSelector('#ranked-start');
   const final=(await profile(p)).profile;
   assert.deepEqual(final.generals,after.profile.generals);
   const expected=structuredClone(before.profile.items);
   Object.assign(expected.cmd_dash,{level:4,copies:0,unlockedEvolutions:['cmd_dash.1.b']});
   assert.deepEqual(final.items,expected);
   assert.deepEqual(final.wildcards,before.profile.wildcards);
   assert.equal(final.revision,before.profile.revision+4);
   evidence.push(w+' Dash Lv2 to Lv4 and Breadcrumb retained after reload, no wildcard spend');
   // A previously earned choice can be available with no copies left.
   const current=p.locator('.cp-growlist').getByText('Evolution available now.',{exact:true});
   await fixture(p,state=>Object.assign(state.items.patch,{level:7,copies:0}));
   await p.reload();
   await p.click('#ranked-back');
   await crew(p,'patch');
   await current.scrollIntoViewIfNeeded();
   assert.equal(await current.isVisible(),true);
   await complete(p,'.cp-growlist .cp-note');
   assert.match(await p.locator('.cp-growlist').innerText(),/Next evolution at Lv 8/);
   await SS(p,w+'-patch-earned');
   await p.tap('[data-cp-tab="evolution"]');
   const equip=p.locator('[data-cp-action="evolve"]');
   await p.tap('[data-cp-choice="patch.1.a"]');
   assert.equal(await equip.isDisabled(),true);
   await p.tap('[data-cp-choice="patch.1.b"]');
   await equip.tap();
   await p.locator('.cp-evo-state').filter({hasText:'Equipped'}).waitFor();
   await p.tap('[data-cp-tab="upgrade"]');
   assert.equal(await current.count(),0);
   assert.match(await p.locator('.cp-growlist').innerText(),/Next evolution at Lv 8/);
   const equipped=(await profile(p)).profile;
   assert.deepEqual(equipped.items.patch.unlockedEvolutions,['patch.1.b']);
   assert.equal(equipped.items.patch.copies,0);
   assert.deepEqual(equipped.wildcards,final.wildcards);
   evidence.push(w+' earned Pocket Splint, linked Field Medic stayed locked, cue cleared after equip');
   // Use the last real copy price and the actual upgrade button. The
   // initial level and copies are the only edits to this local fixture.
   const cap=c.rules.maxLevel,copies=c.rules.costs[c.byId.patch.rarity][cap-2];
   await fixture(p,state=>Object.assign(state.items.patch,{level:cap-1,copies}));
   await p.reload();
   await p.click('#ranked-back');
   await crew(p,'patch');
   const upgrade=p.locator('[data-cp-action="upgrade"]');
   await upgrade.scrollIntoViewIfNeeded();
   assert.equal(await upgrade.isEnabled(),true);
   await complete(p,'.cp-growlist .cp-note');
   assert.match(await p.locator('.cp-growlist').innerText(),/Next evolution at Lv 15/);
   assert.equal(await current.isVisible(),true);
   await SS(p,w+'-patch-eligible');
   await upgrade.tap();
   await p.locator('[data-cp-action="upgrade"]:disabled').filter({hasText:'Max Level'}).waitFor();
   await upgrade.scrollIntoViewIfNeeded();
   await SS(p,w+'-patch-max');
   const max=(await profile(p)).profile;
   const latest=structuredClone(equipped.items);
   Object.assign(latest.patch,{level:cap,copies:0});
   assert.deepEqual(max.items,latest);
   assert.deepEqual(max.wildcards,final.wildcards);
   assert.equal(max.revision,equipped.revision+2);
   await p.reload();
   await p.click('#ranked-back');
   await crew(p,'patch');
   assert.equal(await upgrade.isDisabled(),true);
   assert.equal((await profile(p)).profile.revision,max.revision);
   evidence.push(w+' Patch reached Lv '+cap+' once using '+copies+' copies and stayed capped after reload');
   await ctx.close();console.log('PASS',w,hgt);
  }
  assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);fs.writeFileSync(path.join(out,'detail-proof.json'),JSON.stringify({fixture:'Only isolated authority DB: General XP at Lv4 , Dash Lv2 copies and final Patch upgrade. No production changes.',evidence,errors,failed,viewports:sizes.length},null,2));console.log('PASS detail audit',evidence);
 }finally{await browser.close();}
})();
