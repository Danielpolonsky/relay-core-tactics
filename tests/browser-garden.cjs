// The three paintings share the 1086 x 1448 art reference, with the dock
// replaced by one independent, full-width row. Use real painted landmarks.
const {playwright,browserLaunchOptions,artifacts}=require('./browser-runtime.cjs');
const assert=require('node:assert/strict');
const path=require('node:path');
const engine=process.env.RELAY_TEST_BROWSER==='webkit'?'webkit':'chromium';
const url=process.env.RELAY_TEST_URL||'http://127.0.0.1:4173/';
const landmarks={
 battle:[['#change-deck',542,871],['#battle',541,1003],
  ['#play-friend',327,1158],['#quick-play',536,1158],['#learn-tutorial',732,1158]],
 learn:[['[data-learn=tutorial]',543,925],['[data-learn=rules]',370,1061],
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
    // The gear is independent of the painted center, even on short phones.
    if(name==='battle'||name==='learn'){
     assert.ok(await page.locator('.home-art-plane summary').evaluate(el=>{
      const r=el.getBoundingClientRect();
      return r.right<=innerWidth&&r.right>=innerWidth-10&&r.top>=0&&r.top<=10&&
       r.width>=44&&r.height>=44&&getComputedStyle(el).backgroundImage.includes('gear.webp')&&
       el.contains(document.elementFromPoint(r.right-r.width/2,r.top+r.height/2));
     }),name+' settings not reachable in the corner');
    }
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
  // Follow each painted hit target, not just the default screenshot.
  const factions=['robots','aliens','squirrels','frost'];
  await tab('learn');
  await tap('.secondary-settings summary');
  await tap('#secondary-settings-trigger');
  await tap('[data-close]');
  await tap('[data-learn=rules]');
  assert.ok(await page.locator('.guide-sign.rules').evaluate(el=>getComputedStyle(el).backgroundImage.includes('guide-titles.webp')));
  await tap('.sb-more summary');
  assert.ok(await page.locator('.sb-more[open] .sb-pts').first().isVisible());
  await tap('[data-help-tab=board]');
  assert.ok(await page.locator('.legend-row').count()>2);
  await tap('[data-help-tab=factions]');
  await tap('.fx-faction .sb-fold-head');
  assert.ok(await page.locator('.fx-faction.open .sb-fold-body').isVisible());
  await tap('[data-help-tab=keywords]');
  const search=page.locator('#glossary-filter');
  await search.fill('zzzzzz');
  assert.equal(await page.locator('.gl-term:visible').count(),0);
  await search.fill('Adjacent');
  await tap('[data-term=adjacent] .sb-fold-head');
  assert.ok(await page.locator('[data-term=adjacent] .sb-fold-body').isVisible());
  await tap('#practice');
  assert.equal(await page.locator('[data-lesson] .guide-medal').count(),6);
  await tap('.quest-board [data-close]');
  await tap('[data-learn=factions]');
  const dock=await page.locator('.garden-dock').boundingBox();
  await tap('[data-unit-info=mechanarch]');
  await tap('#back-factions');
  for(const id of factions){
   await tap('[data-open-faction='+id+']');
   const header=page.locator('.realm-header'),list=page.locator('.realm-scroll');
   assert.equal(await header.getAttribute('data-realm'),id);
   assert.equal(await page.locator('.home-top,.home-view').count(),0);
   assert.deepEqual(await page.locator('.garden-dock').boundingBox(),dock);
   const checkFrames=async()=>assert.ok(await list.evaluate((el,id)=>{
    const cards=[...el.querySelectorAll('.realm-card')];
    return cards.length===(id==='frost'?12:15)&&el.clientWidth>=el.scrollWidth&&
     cards.every(card=>card.dataset.realm===id&&card.clientWidth>85&&card.clientHeight>75&&
      card.querySelector('.realm-price .gold-bolt')&&card.dataset.relayRarity&&
      card.querySelector('.rarity-badge')?.dataset.rarity===card.dataset.relayRarity&&
      getComputedStyle(card).backgroundImage.includes('frames.webp')&&card.querySelector('.realm-caption').textContent);
   },id),id+' roster is clipped or missing');
   await checkFrames();
   await page.setViewportSize({width:320,height:500});
   await checkFrames();
   await page.setViewportSize({width:390,height:668});
   if(id==='robots'){
    await tap('.realm-unit');
    assert.equal(await page.locator('.realm-inspector .realm-name').innerText(),'Patch');
    await page.locator('.book-card img').waitFor();
    assert.equal(await page.locator('.book-card .card-type').count(),0);
    await tap('.realm-arrow[data-close]');
   }
   await tap('.realm-model');
   await tap('#back-factions');
   await tap('.realm-rules-toggle');
   assert.ok(await page.locator('#realm-rules').isVisible());
   const scroll=await list.evaluate(el=>{el.scrollTop=el.scrollHeight;return el.scrollTop});
   assert.ok(scroll>0);
   const last=page.locator('.realm-unit').last();
   const name=await last.locator('.realm-caption').innerText();
   await last.tap();
   assert.equal(await page.locator('.realm-inspector .realm-name').innerText(),name);
   assert.ok(await page.locator('.book-stat.health').evaluate(el=>getComputedStyle(el).backgroundImage.includes('badges.webp')));
   assert.ok(await page.locator('.book-entry h4').count()>0);
   for(const index of [1,2,0]){
    await tap('[data-crew-page="'+index+'"]');
    await page.waitForFunction(i=>{const el=document.querySelector('.crew-pager');return Math.abs(el.scrollLeft-i*el.clientWidth)<2},index);
   }
   await tap('.realm-arrow[data-close]');
   assert.ok(await page.locator('#realm-rules').isVisible());
   assert.ok(Math.abs(await list.evaluate(el=>el.scrollTop)-scroll)<2);
   await tap('.realm-rules-toggle');
   await tap('.realm-arrow.right');
   assert.equal(await header.getAttribute('data-realm'),factions[(factions.indexOf(id)+1)%4]);
   assert.equal(await list.evaluate(el=>el.scrollTop),0);
   await tap('.realm-arrow.left');
   assert.equal(await header.getAttribute('data-realm'),id);
   await tap('[data-faction-index]');
  }
  await tab('decks');
  const filter='.dc-select select';
  for(const id of ['neutral',...factions,'all']){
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
  await tap('.dc-edit');
  const builder=page.locator('.wb-view');
  for(const id of factions){
   await tap('[data-faction='+id+']');
   assert.equal(await page.locator('.wb-shell').getAttribute('data-realm'),id);
   assert.ok(await builder.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.scrollTop===0));
   await page.fill('#deck-name','Draft '+id);
   if(id!=='frost'){
    await tap('[data-peek]');
    await tap('#pick-detail');
    assert.equal(await page.locator('[data-robot][aria-pressed=true]').count(),1);
   }
   await tap('.wb-jump');
   assert.ok(await builder.evaluate(el=>el.scrollTop>0));
  }
  for(const id of factions){
   await tap('[data-faction='+id+']');
   assert.equal(await page.inputValue('#deck-name'),'Draft '+id);
   assert.equal(await page.locator('[data-robot][aria-pressed=true]').count(),id==='frost'?4:1);
  }
  // A glossary word in a user-supplied deck name must not create nested links.
  await page.fill('#deck-name','Flower Crew');
  await tap('#save-crew');
  await panel.waitFor();
  const label=page.locator('.dc-active-name>span');
  assert.equal(await label.innerText(),'Flower Crew');
  assert.ok(await label.evaluate(el=>!el.childElementCount&&el.offsetHeight<=el.parentElement.clientHeight));
  assert.equal(await page.locator('.sb-lineup button').count(),5);
  await tab('battle');
  await tap('.art-settings summary');
  const menu=await page.locator('.home-ill-menu-panel').boundingBox();
  assert.ok(menu&&menu.y>=0&&menu.y+menu.height<=669,'settings must open inside the screen');
  const sound=page.locator('#home-sound');
  const originalSound=await sound.getAttribute('aria-label');
  await tap('#home-sound');
  assert.notEqual(await sound.getAttribute('aria-label'),originalSound);
  await tap('#home-sound');
  await tap('[data-objective=heist]');
  assert.equal(await page.locator('[data-objective=heist]').getAttribute('aria-checked'),'true');
  await tap('[data-objective=assault]');
  await tap('.art-settings summary');
  await tap('#battle');
  await page.locator('#hand').waitFor();
  const save=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('relay.match.v7')).state);
  const original=await save();
  const checkHand=async(selector,width,height)=>{
   const cards=await page.locator(selector).evaluateAll(nodes=>nodes.map(el=>{
    const r=el.getBoundingClientRect(),under=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
    return {...r.toJSON(),reachable:el.contains(under)};
   }));
   const end=await page.locator('#end-turn').boundingBox();
   assert.equal(cards.length,5);
   assert.ok(cards.every((r,i)=>r.reachable&&r.width>=Math.min(.175*width,.102*height)&&
    Math.abs(r.height/r.width-1.5)<.04&&r.top>=end.y+end.height-1&&r.bottom<=height+1&&
    r.left>=(i?cards[i-1].right:0)&&r.right<=width+1),JSON.stringify({width,height,cards,end}));
  };
  for(const [width,height] of [[320,500],[375,550],[390,797],[430,746],[390,668]]){
   await page.setViewportSize({width,height});
   await checkHand('#hand [data-card]',width,height);
  }
  await tap('#hand-view-toggle');
  await checkHand('#return-status :is(.deploy-card,.deploy-more)',390,668);
  await tap('#hand-view-toggle');
  await tap('#art-south');
  await tap('[data-fx-unit]');
  await tap('[data-crew-page="1"]');
  await page.locator('.book-stat.health').waitFor();
  await tap('#back-to-match');
  await tap('#menu');
  await tap('.pause-options summary');
  await page.locator('#setting-motion').waitFor();
  await tap('.pause-options summary');
  await tap('#return-game');
  assert.deepEqual(await save(),original);
  for(const action of ['#keep-saved','#resume-match','#go-battle']){
   if(action!=='#resume-match'){await tap('#menu');await tap('#main-menu');}
   await tap('#battle');await page.locator('.garden-confirm').waitFor();
   await tap(action);
   if(action!=='#go-battle')assert.deepEqual(await save(),original);
   if(action!=='#keep-saved')await page.locator('#hand').waitFor();
  }
  await tap('#menu');await tap('#main-menu');
  const saved=await save();
  for(let index=0;index<6;index++){
   await tab('learn');
   await tap('[data-learn=puzzles]');
   await tap('[data-lesson="'+index+'"]');
   await page.locator('.quest-board').waitFor({state:'detached'});
   await page.locator('#hand').waitFor();
   assert.deepEqual(await save(),saved,'puzzle changed regular save');
   await tap('#menu');await tap('#main-menu');
  }
  // Reopen an old match with the original North/South log strings. The recap
  // and desktop journal share a renderer, even when the sidebar is hidden.
  await page.reload();
  await page.locator('#battle').waitFor();
  await page.evaluate(()=>{
   const key='relay.match.v7',match=JSON.parse(localStorage.getItem(key));
   match.log=['Sentinel deployed for 2 energy.','—— Rival crew · turn 1 ——',
    'Dart deployed for 1 energy.','North · Dart used basic Move.','—— Your crew · turn 2 ——'];
   localStorage.setItem(key,JSON.stringify(match));
  });
  await page.reload();
  await tap('#battle');
  await tap('#resume-match');
  await page.locator('#turn-recap').evaluate(el=>el.click());
  const title=page.locator('.journal-sheet h2');
  assert.equal(await title.textContent(),'Match journal');
  for(const [width,height] of [[390,668],[320,500]]){
   await page.setViewportSize({width,height});
   assert.ok(await title.evaluate(el=>{
    const box=el.getBoundingClientRect(),text=document.createRange();
    text.selectNodeContents(el);
    const r=text.getBoundingClientRect();
    return text.getClientRects().length===1&&r.top>box.top+box.height*.16&&r.bottom<box.bottom-box.height*.16&&
     r.width<box.width*.7&&box.top>=0;
   }),'journal title must stay inside its painted banner');
  }
  const rival=page.locator('.journal-turn').nth(1);
  assert.equal(await rival.locator('h3').textContent(),'Rival crew · Turn 1');
  assert.deepEqual(await rival.locator('.journal-entry').allTextContents(),
   ['Dart deployed for 1 energy.','Dart used basic Move.']);
  await tap('.journal-sheet [data-close]');
  await page.locator('#hand').waitFor();
  assert.deepEqual(errors,[]);
  console.log(engine,'garden, navigation, deck switching, filters, inspection and battle prompt passed');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
