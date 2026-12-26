// Browser smoke with isolated local files and fresh storage for each battle.
process.env.RELAY_TEST_LOCAL_ROUTE='1';
const assert=require('node:assert/strict');
const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs');
const content=require('../dist/content.json');

async function ownedMatch(browser,errors){
 const {createAccountsHandler,memory,account,origin}=await import('./chest-ui-qa-harness.mjs');
 const {createProgressionAuthority}=await import('../server/progression-authority.mjs');
 const {releaseProgressionCatalog}=await import('../server/progression-catalog.mjs');
 const accountsHandler=createAccountsHandler(memory()),username='ferrymaps';
 const token=await account(accountsHandler,username);
 const authority=createProgressionAuthority({store:memory(),accountsHandler,catalog:releaseProgressionCatalog(),
  soloRandom:n=>n===5?4:0,journalOptions:{firstFor:()=> 'S'}});
 const headers={authorization:'Bearer '+token,'content-type':'application/json'};
 const api=origin+'/api/progression';
 const {profile}=await (await authority.handler(new Request(api,{headers}))).json();
 const starter=await authority.handler(new Request(api,{method:'POST',headers,body:JSON.stringify({
  op:'mutate',expectedRevision:profile.revision,requestId:'choose-starter',command:{type:'starter',faction:'robots'}})}));
 assert.equal(starter.status,200);
 const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,
  serviceWorkers:'block',reducedMotion:'reduce'});
 try{
  await ctx.addInitScript(session=>{
   localStorage.setItem('relay.settings.v1',JSON.stringify({motion:false,coach:99}));
   localStorage.setItem('relay.account.v1',JSON.stringify(session));
  },{token,username,displayName:username,revision:0,dirty:false});
  const page=await ctx.newPage();
  page.on('pageerror',e=>errors.push(e.message));
  await page.route(/\/(api\/|\.netlify\/functions\/relay-accounts)/,async route=>{
   const req=route.request(),url=new URL(req.url());
   const handler=url.pathname.endsWith('accounts')?accountsHandler:authority.handler;
   const res=await handler(new Request(url,{headers:req.headers(),method:req.method(),
    ...(req.postDataBuffer()?{body:req.postDataBuffer()}:{})}));
   await route.fulfill({status:res.status,headers:Object.fromEntries(res.headers),body:await res.text()});
  });
  await page.goto('http://127.0.0.1:4173/');
  await page.locator('#quick-play').click();
  const controls=['#map-select','#first-select','#difficulty-select','#rival-select'];
  const rule=value=>page.locator('[data-seg="collection-mode"] [data-val="'+value+'"]').click();
  assert.equal(await page.locator('#collection-mode').inputValue(),'owned');
  for(const id of controls)assert.ok(await page.locator(id).isDisabled(),id);
  assert.ok(await page.locator('.setup-view .setup-card').isHidden());
  assert.ok(await page.locator('#setup-ai-opponents').isHidden());
  await page.locator('[data-seg="objective-select"] [data-val="heist"]').click();
  assert.equal(await page.locator('#collection-mode').inputValue(),'practice');
  assert.ok(await page.locator('[data-seg="collection-mode"] [data-val="owned"]').isDisabled());
  await page.locator('[data-seg="objective-select"] [data-val="assault"]').click();
  await rule('practice');
  for(const id of controls)assert.ok(await page.locator(id).isEnabled(),id);
  await page.locator('[data-seg="map-select"] [data-val="causeway"]').click();
  await rule('owned');
  assert.doesNotMatch(await page.locator('#start-sub').textContent(),/Causeway/);
  await rule('practice');
  assert.equal(await page.locator('#map-select').inputValue(),'causeway');
  await rule('owned');
  const launch=page.waitForResponse(res=>res.url().endsWith('/api/ranked')&&res.request().postDataJSON()?.op==='start');
  await page.locator('#start-match').click();
  const {room}=await (await launch).json();
  assert.equal(room.mapId,'narrows');
  await page.waitForFunction(()=>document.querySelectorAll('#tiles [data-wrap]').length===51);
  const blocked=await page.locator('#tiles [data-wrap].blocked').evaluateAll(list=>list.map(x=>x.dataset.wrap).sort());
  assert.deepEqual(blocked,['-1,0','-2,0','1,0','2,0']);
  console.log('Owned match uses the server map. Practice settings survive switching modes.');
 }finally{await ctx.close();}
}

(async()=>{
 const browser=await playwright.chromium.launch(browserLaunchOptions());
 const errors=[];
 const sizes=[[320,568],[360,740],[390,844],[768,1024],[1365,950]];
 try{
  await ownedMatch(browser,errors);
  for(const [index,map] of content.maps.entries()){
   const [width,height]=sizes[index%sizes.length];
   const ctx=await browser.newContext({viewport:{width,height},isMobile:width<700,hasTouch:width<700,
    serviceWorkers:'block',reducedMotion:'reduce'});
   try{
    await ctx.addInitScript(()=>localStorage.setItem('relay.settings.v1',JSON.stringify({motion:false,coach:99})));
    const page=await ctx.newPage();
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto('http://127.0.0.1:4173/');
    await page.locator('#quick-play').click();
    await page.evaluate(()=>document.fonts.ready);
    const buttons=page.locator('[data-seg="map-select"] button');
    const measured=await buttons.evaluateAll(list=>list.map(el=>({id:el.dataset.val,
     fits:el.clientWidth>=el.scrollWidth-1&&el.clientWidth>=40})));
    assert.deepEqual(measured.map(x=>x.id),content.maps.map(m=>m.id));
    assert.ok(measured.every(x=>x.fits),width+'px arena layout: '+JSON.stringify(measured));
    if(index===0)await page.locator('#squad-select').selectOption('assault_frost_hail');
    if(index===1)await page.locator('#squad-select').selectOption('assault_frost_easy');
    if(index===2)await page.locator('#squad-select').selectOption('assault_bloom_signal');
    await buttons.nth(index).click();
    assert.equal(await page.locator('#map-select').inputValue(),map.id);
    await page.locator('#start-match').click();
    await page.waitForFunction(()=>document.querySelectorAll('#tiles [data-wrap]').length===51);
    const blocked=await page.locator('#tiles [data-wrap].blocked').evaluateAll(list=>list.map(x=>x.dataset.wrap).sort());
    assert.deepEqual(blocked,map.blocked.map(p=>p.q+','+p.r).sort());
    const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('relay.match.v7')));
    assert.equal(saved.initial.mapId,map.id);
    assert.equal(saved.state.mapId,map.id);
    if(index===0){
     assert.deepEqual(saved.initial.players.S.characterIds,['flurry','rimeguard','hail','icicle']);
     assert.equal(saved.initial.collectionRules,undefined);
    }
    if(index===1)assert.deepEqual(saved.initial.players.S.characterIds,['flurry','rimeguard','snowcap','icicle']);
    if(index===2){
     const spells=Object.values(saved.initial.cardInstances).filter(x=>x.owner==='S').map(x=>x.definitionId);
     for(const id of ['cmd_swap','fac_rupture'])assert.equal(spells.filter(x=>x===id).length,1);
    }
    console.log(width+'px '+map.name+' · 51 cells, '+blocked.length+' blockers, saved');
   }finally{await ctx.close();}
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
