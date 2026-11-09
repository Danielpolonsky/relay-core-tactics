// Behaviour and geometry checks for the 50-item UI audit; use --offline for the standalone build.
const {playwright,browserLaunchOptions,artifacts}=require('./browser-runtime.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..'),offline=process.argv.includes('--offline');
const url=offline?pathToFileURL(path.join(root,'release/RELAY.html')).href:process.env.RELAY_TEST_URL||'http://127.0.0.1:4173';
const output=path.join(artifacts,'ui-fixes-verification'+(offline?'-offline':''));fs.mkdirSync(output,{recursive:true});
(async()=>{
 const E=await import(pathToFileURL(path.join(root,'dist/engine.js')));E.configure(JSON.parse(fs.readFileSync(path.join(root,'dist/content.json'))));
 const deck=E.C.assaultPresets.find(d=>d.id==='assault_circuit_foundry');
 function fixture(){
  let s=E.createMatch({objective:'assault',mode:'local',south:deck,north:deck,seed:314159});
  s.globalTurn=9;s.players.S.turnsStarted=5;s.players.N.turnsStarted=4;s.players.S.energy=6;
  for(const [id,p]of Object.entries({'S:architect':{q:0,r:0},'S:volt':{q:-2,r:2},'S:ram':{q:0,r:2},'S:sentinel':{q:-1,r:2},'N:ram':{q:1,r:-1}}))s.units[id].position=p;
  const card=[...s.players.S.hand,...s.players.S.drawPile].find(id=>s.cardInstances[id].definitionId==='build_relay_pylon');
  s.players.S.hand=s.players.S.hand.filter(id=>id!==card);s.players.S.drawPile=s.players.S.drawPile.filter(id=>id!==card);s.players.S.hand.push(card);
  s=E.apply(s,{type:'play',cardId:card,actorId:'S:architect',hex:{q:1,r:0}});
  s.deploymentMode='paid';for(const u of E.units(s).filter(u=>!u.isGeneral)){u.deployments=1;u.deployAvailableOwnerTurn=0;u.respawnAtOwnerTurn=null;}
  for(const team of ['S','N'])Object.assign(s.units[team+':sentinel'],{position:null,health:0,deployments:0});
  s.players.S.energy=6;s.history=[];s.events=[];E.invariants(s);return {version:1,state:s,initial:s,log:[]};
 }
 const browser=await playwright.chromium.launch(browserLaunchOptions()),errors=[];
 async function open(width,height,save,ios=false){
  const ctx=await browser.newContext({viewport:{width,height},hasTouch:width<700,isMobile:width<700,offline,serviceWorkers:'block',...(ios?{userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile Safari/604.1'}:{})});ctx.setDefaultTimeout(10000);
  await ctx.addInitScript(save=>{localStorage.setItem('relay.settings.v1',JSON.stringify({motion:false,coach:99,confirmActions:true}));if(save)localStorage.setItem('relay.match.v7',JSON.stringify(save));},save);
  const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.stack));await p.goto(url);await p.evaluate(()=>document.fonts.ready);return {ctx,p};
 }
 async function frame(p){await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));}
 async function capture(p,name){await frame(p);await p.screenshot({path:path.join(output,name+'.png')});}
 async function inside(p,selector){const r=await p.locator(selector).boundingBox(),v=p.viewportSize();assert.ok(r&&r.x>=-1&&r.y>=-1&&r.x+r.width<=v.width+1&&r.y+r.height<=v.height+1,selector+' stays inside viewport: '+JSON.stringify(r));}
 async function textFits(locator){
  const result=await locator.evaluate(e=>{const b=e.getBoundingClientRect(),r=document.createRange();r.selectNodeContents(e);return {text:e.textContent.trim(),b:b.toJSON(),lines:[...r.getClientRects()].filter(x=>x.width&&x.height).map(x=>x.toJSON())};});
  for(const r of result.lines)assert.ok(r.left>=result.b.left-1&&r.right<=result.b.right+1&&r.top>=result.b.top-1&&r.bottom<=result.b.bottom+1,'Full label fits: '+JSON.stringify(result));
 }
 async function buttonText(p,selector){
  const result=await p.locator(selector).evaluate(e=>{const b=e.getBoundingClientRect(),walk=document.createTreeWalker(e,NodeFilter.SHOW_TEXT),rects=[];let n;while(n=walk.nextNode()){if(!n.textContent.trim()||n.parentElement.closest('svg'))continue;const r=document.createRange();r.selectNodeContents(n);for(const x of r.getClientRects())if(x.width&&x.height)rects.push(x.toJSON());}return {b:b.toJSON(),rects};});
  assert.ok(result.rects.length,selector+' has text');for(const r of result.rects)assert.ok(r.left>=result.b.left+5&&r.right<=result.b.right-5&&r.top>=result.b.top+3&&r.bottom<=result.b.bottom-4,selector+' text clears its border: '+JSON.stringify(result));
 }
 async function closes(p){
  await frame(p);
  assert.equal(await p.locator('.close-control,.close-icon').count(),0,'The rejected SVG close redesign stays removed');
  for(const el of await p.locator('.close-modal:visible,.wb-sheet-close:visible,#hide-install:visible,body.board-focus #board-zoom').all()){
   assert.equal(await el.innerText(),'×','Close uses its original cross');
   if(await el.evaluate(e=>e.matches('.close-modal,.wb-sheet-close')))assert.equal(await el.getAttribute('style'),null,'Close uses its original CSS positioning');
  }
 }
 async function hold(p,selector){const el=p.locator(selector).first();await el.scrollIntoViewIfNeeded();const b=await el.boundingBox();await p.mouse.move(b.x+b.width/2,b.y+b.height/2);await p.mouse.down();await p.locator('.modal h2').waitFor();await p.mouse.up();}
 try{
  for(const [width,height]of [[320,568],[390,844],[768,1024],[844,390],[1365,950]]){
   const tag=width+'x'+height;let {ctx,p}=await open(width,height,fixture());
   if(width>=701&&height>500){const a=await p.locator('#battle').boundingBox(),b=await p.locator('#change-deck').boundingBox();assert.ok(Math.abs(a.x+a.width/2-b.x-b.width/2)<2,'Battle shares the home centre line');}
   if(width===844)await inside(p,'#battle');
   if(width<=390){await textFits(p.locator('#change-deck b'));await textFits(p.locator('.arena-row-text b'));}
   await p.locator('#quick-play').click();await p.locator('.setup-view').evaluate(e=>e.scrollTop=e.scrollHeight);await buttonText(p,'#start-match');
   await textFits(p.locator('[data-seg="difficulty-select"] [data-val="nightmare"]'));await textFits(p.locator('[data-seg="map-select"] [data-val="crosscut"]'));
   assert.ok(!/miss 3 turns/.test(await p.locator('.setup-rules').innerText()));await capture(p,'setup-'+tag);await p.locator('[data-close]').click();
   await p.locator('[data-home-tab="learn"]').click();await p.locator('[data-learn="rules"]').click();
   await p.locator('.help-body details.sb-more').evaluateAll(ds=>ds.forEach(d=>{d.open=true;}));const rules=await p.locator('.help-body').innerText();assert.match(rules,/in reserve/);assert.match(rules,/Second knockout: permanently out/);assert.doesNotMatch(rules,/misses its next 3 turns/);assert.match(await p.locator('#back-game').innerText(),/Back to home/i);await closes(p);await p.locator('[data-close]').click();
   await p.locator('[data-home-tab="factions"]').click();await p.locator('[data-open-faction="frost"]').click();await p.locator('.faction-panel.frost .crew-tile').filter({hasText:'Permafrost'}).click();await closes(p);await textFits(p.locator('.cs-card-ribbon'));await capture(p,'crew-'+tag);await p.locator('[data-close]').click();
   await p.locator('[data-home-tab="decks"]').click();await p.locator('[data-copy-deck="assault_circuit_foundry"]').click();
   for(const el of await p.locator('.wb-crew-slot b').all())await textFits(el);
   const info=await p.locator('[data-peek]').first().boundingBox();assert.ok(info.height>=44&&info.width>=44,'Crew details has a usable touch target');
   await p.locator('.wb-view').evaluate(e=>e.scrollTop=e.scrollHeight);
   for(const el of await p.locator('.wb-count button').all()){const b=await el.boundingBox();assert.ok(b.width>=44&&b.height>=44,'Card quantity controls have usable targets');}
   await p.locator('[data-card-info]').last().click();await closes(p);await p.locator('.wb-sheet-close').click();await capture(p,'workshop-'+tag);
   await p.locator('#deck-name').fill('UI Verification Deck');await p.locator('#save-crew').click();await p.locator('.deck-card.in-use').waitFor();
   for(const el of await p.locator('.deck-tools button').all()){const b=await el.boundingBox();assert.ok(b.width>=44&&b.height>=44,'Deck tools are touch-sized');}
   await p.locator('[data-delete-deck]').first().click();await p.locator('[data-cancel-delete]').click();assert.equal(await p.locator('.deck-delete-confirm').count(),0,'Deletion can be cancelled');
   await p.locator('[data-delete-deck]').first().click();await p.locator('[data-confirm-delete]').click();assert.equal(await p.locator('[data-delete-deck]').count(),0,'Explicit delete removes only the test deck');await ctx.close();
   ({ctx,p}=await open(width,height,fixture()));await p.locator('#resume').click();if(!(await p.locator('#hand').isVisible())&&await p.locator('#hand-view-toggle').isVisible())await p.locator('#hand-view-toggle').click();
   if(width>=701&&height>500){await inside(p,'#hand .command-card:first-child');await inside(p,'#hand .command-card:last-child');}
   if(width===844){await p.locator('#hand').evaluate(e=>e.scrollLeft=e.scrollWidth);await inside(p,'#hand .command-card:last-child');await p.locator('#hand').evaluate(e=>e.scrollLeft=0);}
   if(width===844){assert.ok(await p.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+1),'Landscape keeps board, hand and controls in one viewport');for(const b of await p.locator('[data-hex]').all())await inside(p,'[data-hex="'+await b.getAttribute('data-hex')+'"]');}
   if(width===320){await p.locator('#board-zoom').click();const tile=await p.locator('[data-hex]').first().boundingBox();assert.ok(tile.width>=44&&tile.height>=44,'Enlarged board has touch-sized hexes');await closes(p);await p.keyboard.press('Tab');assert.ok(await p.evaluate(()=>!!document.activeElement.closest('.board-wrap')),'Keyboard focus stays in the enlarged board');await p.keyboard.press('Escape');assert.equal(await p.locator('body.board-focus').count(),0);
    await p.locator('#board-zoom').click();await p.locator('[id="unit-S:architect"] .unit-hit').click();await p.locator('[data-hex="0,1"]').click();assert.equal(await p.locator('body.board-focus').count(),0,'A target tap returns to the normal command controls');assert.ok(await p.locator('#confirm').isVisible());assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('relay.match.v7')).state.players.S.energy),6,'Expanded targeting preserves confirmation and energy');await p.locator('#cancel').click();}
   await p.locator('[id="unit-S:architect"] .unit-hit').click();await p.locator('[data-hex="0,1"]').click();await buttonText(p,'#confirm');await closes(p);await capture(p,'confirm-'+tag);await p.locator('#cancel').click();
   await hold(p,'[id="unit-S:architect"] .unit-hit');assert.equal(await p.locator('.crew-spell-gem').innerText(),'3');assert.match(await p.locator('.crew-spell-kind').innerText(),/Base cost 4/i);await closes(p);await p.locator('[data-close]').click();
   const building=E.structures(fixture().state,'S')[0];await hold(p,'[id="building-'+building.id+'"] .building-hit');assert.match(await p.locator('.building-info-meta').innerText(),/Under construction/i);await closes(p);await p.locator('[data-close]').click();
   await p.locator('#menu').click();await closes(p);await capture(p,'pause-top-'+tag);await p.locator('.modal').evaluate(e=>e.scrollTop=e.scrollHeight);await closes(p);await capture(p,'pause-bottom-'+tag);await p.locator('#concede').click();await p.locator('#confirm-concede').click();await p.locator('.modal.result').waitFor();await inside(p,'#watch');assert.equal(await p.locator('.confetti:visible').count(),0,'Reduced motion hides confetti');await capture(p,'result-'+tag);await ctx.close();
   console.log(tag+': home, setup, rules, crosses, crew, deck controls/deletion, match, confirmation, inspection, pause and results passed'+(offline?' offline':''));
  }
  if(!offline){const {ctx,p}=await open(390,844,null,true);await closes(p);await inside(p,'#hide-install');await p.locator('#hide-install').click();assert.equal(await p.locator('#hide-install').count(),0,'Installation tip close still dismisses the tip');await ctx.close();}
  assert.deepEqual(errors,[],'No runtime page errors');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
