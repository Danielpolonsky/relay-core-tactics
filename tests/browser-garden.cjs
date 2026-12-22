// The three paintings share the 1086 x 1448 art reference, with the dock
// replaced by one independent, full-width row. Use real painted landmarks.
const {playwright,browserLaunchOptions,artifacts}=require('./browser-runtime.cjs');
const assert=require('node:assert/strict');
const path=require('node:path');
const engine=process.env.RELAY_TEST_BROWSER==='webkit'?'webkit':'chromium';
const url=process.env.RELAY_TEST_URL||'http://127.0.0.1:4173/';
const landmarks={
 battle:[['.art-settings summary',827,51],['#change-deck',542,871],['#battle',541,1003],
  ['#play-friend',327,1158],['#quick-play',536,1158],['#learn-tutorial',732,1158]],
 learn:[['summary',827,51],['[data-learn=tutorial]',543,925],['[data-learn=rules]',370,1061],
  ['[data-learn=factions]',693,1061],['[data-learn=keywords]',377,1160],['[data-learn=puzzles]',686,1160]],
 factions:[['[data-open-faction=robots]',543,275],['[data-unit-info=mechanarch]',539,544],
  ['[data-open-faction=aliens]',555,828],['[data-open-faction=squirrels]',550,975],['[data-open-faction=frost]',540,1134]]
};
(async()=>{
 const browser=await playwright[engine].launch(engine==='webkit'?{}:browserLaunchOptions());
 const errors=[];
 try{
  const page=await browser.newPage({viewport:{width:390,height:668},screen:{width:390,height:844},
   isMobile:true,hasTouch:true,serviceWorkers:'block',userAgent:playwright.devices['iPhone 13'].userAgent});
  page.setDefaultTimeout(8500);
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>localStorage.setItem('relay.settings.v1',JSON.stringify({motion:false,coach:99})));
  await page.goto(url);
  const tap=sel=>page.locator(sel).first().tap();
  const tab=name=>tap('[data-home-tab="'+name+'"]');
  await page.locator('#battle').waitFor();
  for(const [width,height] of [[390,668],[390,753],[390,797],[320,500],[375,550],[430,746],[390,668]]){
   await page.setViewportSize({width,height});
   let reference;
   for(const name of ['battle','factions','learn','decks']){
    if(!await page.locator('.garden-dock[data-current='+name+']').count())await tab(name);
    await page.locator('.garden-dock[data-current='+name+']').waitFor();
    const dock=await page.locator('.garden-dock').boundingBox();
    assert.ok(Math.abs(dock.width-width)<1&&Math.abs(dock.y+dock.height-height)<1,JSON.stringify(dock));
    const rects=await page.locator('.garden-dock button').evaluateAll(bs=>bs.map(b=>{
     const r=b.getBoundingClientRect();return [r.left,r.top,r.width,r.height].map(Math.round);
    }));
    if(reference)assert.deepEqual(rects,reference,name+' dock shifted');else reference=rects;
    if(name==='decks')continue;
    const missed=await page.evaluate(async targets=>{
     const art=document.querySelector('.home-art-plane');
     const img=art.querySelector('img.secondary-approved-bitmap');
     if(img){await img.decode();if(img.naturalWidth!==1086||getComputedStyle(img).content==='""')return ['missing art'];}
     const r=art.getBoundingClientRect();
     if(Math.abs(r.width-r.height*853/1844)>1)return ['art distorted'];
     return targets.filter(([selector,x,y])=>{
      const hit=document.elementFromPoint(innerWidth/2+(x-543)*r.height/1448,r.top+y*r.height/1448);
      return !hit?.closest(selector);
     });
    },landmarks[name]);
    assert.deepEqual(missed,[],name+' '+width+'x'+height);
   }
  }
  const filter='.dc-select select';
  for(const id of ['squirrels','robots','all']){
   await page.selectOption(filter,id);
   const cards=await page.locator('.dc-scroll .dc-card:visible').evaluateAll(bs=>bs.map(b=>b.dataset.catalogFaction));
   assert.ok(cards.length>0&&cards.every(f=>id==='all'||id===f));
   assert.equal(parseInt(await page.locator('.dc-count').innerText()),cards.length);
  }
  await tap('#relay-dc-mytab');
  await tap('[data-objective=heist]');
  await tap('[data-objective=assault]');
  const panel=page.locator('.dc-legacy');
  assert.ok(await panel.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
  await page.screenshot({path:path.join(artifacts,'my-decks-'+engine+'.png')});
  await tap('.sb-jump');
  const y=await panel.evaluate(e=>e.scrollTop);
  assert.ok(y>0);
  await tap('[data-starter-filter=frost]');
  assert.equal(await panel.evaluate(e=>e.scrollTop),y);
  await tap('.starters [data-deck-faction=frost] [data-use-deck]');
  assert.equal(await panel.evaluate(e=>e.scrollTop),0);
  await tap('.sb-lineup button');
  await tap('#back-factions');
  await tap('.my-card-grid .dc-card');
  await tap('#def-back');
  await panel.waitFor();
  await tab('battle');
  await tap('.art-settings summary');
  await tap('.art-settings summary');
  await tap('#battle');
  await page.locator('#hand').waitFor();
  const save=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('relay.match.v7')).state);
  const original=await save();
  for(const action of ['#keep-saved','#resume-match','#go-battle']){
   if(action!=='#resume-match'){await tap('#menu');await tap('#main-menu');}
   await tap('#battle');await page.locator('.garden-confirm').waitFor();
   await tap(action);
   if(action!=='#go-battle')assert.deepEqual(await save(),original);
   if(action!=='#keep-saved')await page.locator('#hand').waitFor();
  }
  assert.deepEqual(errors,[]);
  console.log(engine,'garden, navigation, deck switching, filters, inspection and battle prompt passed');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
