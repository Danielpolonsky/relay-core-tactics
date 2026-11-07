// Real friend rooms: both seats must fit, and reserve inspection must never send a move.
const {playwright,browserLaunchOptions,artifacts}=require('./browser-runtime.cjs');
const {assertOwnArmyBelow,assertOppositeBoards}=require('./friend-view.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const url=process.env.RELAY_TEST_URL||'http://127.0.0.1:4173/';
const sizes=[[320,568],[390,664],[390,844],[430,932],[844,390],[1365,950]];
async function fit(page,label){
 await page.waitForTimeout(90);
 const geometry=await page.evaluate(()=>{
  const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,width:r.width,height:r.height};};
  return {width:innerWidth,height:innerHeight,wrap:rect(document.querySelector('.board-wrap')),board:rect(document.querySelector('#board')),end:rect(document.querySelector('#end-turn')),toggle:rect(document.querySelector('#hand-view-toggle')),tiles:[...document.querySelectorAll('#tiles [data-hex]')].map(rect),overflow:document.documentElement.scrollWidth>innerWidth};
 });
 assert.equal(geometry.overflow,false,label+' has no horizontal overflow');
 const {wrap}=geometry;assert.ok(wrap.height>80,label+' has a usable board frame');
 for(const r of geometry.tiles)assert.ok(r.x>=wrap.x-1&&r.right<=wrap.right+1&&r.y>=wrap.y-1&&r.bottom<=wrap.bottom+1,label+' keeps every playable hex within the board frame: '+JSON.stringify({r,wrap}));
 for(const key of ['end','toggle']){const r=geometry[key];assert.ok(r.width>=40&&r.height>=40,label+' '+key+' is touch sized');assert.ok(r.x>=-1&&r.right<=geometry.width+1&&r.y>=-1&&r.bottom<=geometry.height+1,label+' '+key+' stays on screen');}
 if(await page.locator('#cycle-side').isVisible()){const r=await page.locator('#cycle-side').boundingBox();assert.ok(r.width>=44&&r.height>=44,label+' Cycle keeps a 44px touch target');}
 return geometry;
}
async function hold(page,locator,touch=false,drag=false){
 const r=await locator.boundingBox();assert.ok(r,'hold target is visible');const x=r.x+r.width/2,y=r.y+r.height/2;
 if(touch){const cdp=await page.context().newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:0}]});if(drag)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+24,y,id:0}]});await page.waitForTimeout(650);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}
 else{await page.mouse.move(x,y);await page.mouse.down();if(drag)await page.mouse.move(x+24,y);await page.waitForTimeout(650);await page.mouse.up();}
}
async function snapshot(page){return page.evaluate(async()=>{const session=JSON.parse(localStorage.getItem('relay.online.v1'));return (await fetch('/.netlify/functions/relay-rooms?room='+session.roomId,{headers:{Authorization:'Bearer '+session.token}})).json();});}
(async()=>{
 const E=await import('../dist/engine.js');E.configure(JSON.parse(fs.readFileSync(path.join(__dirname,'../dist/content.json'))));
 const browser=await playwright.chromium.launch(browserLaunchOptions()),errors=[];
 try{
  for(const objective of ['assault','heist']){
   const contexts=await Promise.all([0,1].map(()=>browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'})));
   const [host,guest]=await Promise.all(contexts.map(async ctx=>{await ctx.addInitScript(()=>localStorage.setItem('relay.settings.v1',JSON.stringify({motion:false,coach:99,confirmActions:true})));const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.stack));return p;}));
   await host.goto(url);await host.locator('#play-friend').click();await host.locator('#online-name').fill('Host');await host.locator('#online-objective').selectOption(objective);await host.locator('#online-create').click();const invite=await host.locator('#online-invite').inputValue();
   await guest.goto(invite);await guest.locator('#online-name').fill('Guest');await guest.locator('#online-join').click();await guest.locator('#online-ready').click();await host.waitForFunction(()=>!document.querySelector('#online-start')?.disabled);await host.locator('#online-start').click();
   for(const p of [host,guest])await p.locator('#online-bar').waitFor();
   for(const [seat,p] of [['south',host],['north',guest]]){
    await assertOwnArmyBelow(p,{initial:true});
    const before=await snapshot(p);
    for(const [width,height] of sizes){
     await p.setViewportSize({width,height});if(await p.locator('#rotate-continue').isVisible())await p.locator('#rotate-continue').click();
     const crew=await fit(p,`${objective} ${seat} ${width} crew`);assert.equal(await p.locator('#return-status').isVisible(),true);assert.equal(await p.locator('#hand').isVisible(),false);
     await p.locator('#hand-view-toggle').click();const actions=await fit(p,`${objective} ${seat} ${width} actions`);
     assert.deepEqual(actions.board,crew.board,'Switching panels does not resize or move the board');assert.equal(await p.locator('#return-status').isVisible(),false);assert.equal(await p.locator('#hand').isVisible(),true);
     if(seat==='north'&&(width===320||width===390&&height===844))await p.screenshot({path:path.join(artifacts,`multiplayer-${objective}-${width}-actions.png`)});
     await p.locator('#hand-view-toggle').click();
    }
    await p.setViewportSize({width:390,height:844});const reserve=p.locator('[data-deploy-pick]').first(),id=await reserve.getAttribute('data-deploy-pick');
    for(const touch of [false,true]){await hold(p,reserve,touch);await p.locator('.crew-inspection').waitFor();assert.match(await p.locator('.crew-inspection h2').innerText(),new RegExp(E.CH[before.state.units[id].characterId].name));await p.locator('[data-close]').first().click();assert.equal(await p.locator('.deploy-mode').count(),0,'Release after hold does not select deployment');}
    await hold(p,reserve,true,true);assert.equal(await p.locator('.crew-inspection').count(),0,'Dragging a reserve cancels inspection');
    assert.equal((await snapshot(p)).revision,before.revision,'Panel switching and hold inspection send no game commands');
    await p.screenshot({path:path.join(artifacts,`multiplayer-${objective}-${seat}-crew.png`)});
   }
   await assertOppositeBoards(host,guest);
   const s=await snapshot(host),active=s.state.activeTeam==='S'?host:guest,waiting=active===host?guest:host;
   const id=await active.locator('[data-deploy-pick].ready').first().getAttribute('data-deploy-pick'),idle=await fit(active,objective+' before selection');
   await active.locator(`[data-deploy-pick="${id}"]`).click();const choosing=await fit(active,objective+' choosing deployment');assert.deepEqual(choosing.board,idle.board,'Choosing deployment keeps the board fixed');
   await active.locator('#hand-view-toggle').click();assert.equal(await active.locator('body.deploy-mode').count(),0,'Switching panels cancels the pending selection');assert.equal((await snapshot(active)).revision,s.revision,'Switching away never deploys');
   await active.locator('#hand-view-toggle').click();await active.locator(`[data-deploy-pick="${id}"]`).click();await active.locator('[data-hex].available').last().click();await active.locator('#confirm').click();await waiting.locator(`[id="unit-${id}"]`).waitFor();
   const after=await snapshot(active);assert.ok(after.state.units[id].position);assert.equal(after.revision,s.revision+1,'Tap still deploys exactly once');
   await active.locator('#end-turn').click();await waiting.waitForFunction(()=>!document.querySelector('#end-turn').disabled);for(const p of [host,guest])await fit(p,objective+' after deploy/turn');
   await guest.reload();await guest.locator('#online-resume').click();await guest.locator('#online-bar').waitFor();await fit(guest,objective+' reconnected North');await assertOwnArmyBelow(guest);
   await Promise.all(contexts.map(ctx=>ctx.close()));
  }
  // A saved all-deployed match still offers the Crew panel, with a deliberate completion state.
  const state=E.createMatch({objective:'assault',mode:'local',deploymentMode:'paid'});
  for(const team of ['S','N']){for(const u of E.units(state).filter(u=>u.team===team&&!u.isGeneral)){u.position=E.deploymentHexes(state,u)[0];u.health=E.CH[u.characterId].maxHealth;u.deployments=1;}}
  E.invariants(state);const ctx=await browser.newContext({viewport:{width:320,height:568},serviceWorkers:'block'}),p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.stack));
  await p.addInitScript(s=>{localStorage.setItem('relay.settings.v1',JSON.stringify({motion:false,coach:99}));localStorage.setItem('relay.match.v7',JSON.stringify({version:1,state:s,initial:s,log:[]}));},state);await p.goto(url);await p.locator('#resume').click();await p.locator('#hand-view-toggle').click();await p.locator('.deploy-complete').waitFor();assert.match(await p.locator('.deploy-complete').innerText(),/Crew deployed/);await fit(p,'all crew deployed');await p.screenshot({path:path.join(artifacts,'multiplayer-crew-deployed.png')});
  await p.locator('#hand-view-toggle').click();const selected=E.units(state).find(u=>u.team==='S'&&!u.isGeneral).id;
  await p.locator(`[id="unit-${selected}"] .unit-hit`).click();await p.locator('#hand-view-toggle').click();assert.equal(await p.locator(`[id="unit-${selected}"].selected`).count(),1,'Switching panels retains the selected board unit');await p.locator('#hand-view-toggle').click();/* phones keep the order row unchanged while a unit is chosen (no ✕): Escape, or re-tapping the lit order, cancels */if(await p.locator('#cancel').isVisible())await p.locator('#cancel').click();else await p.keyboard.press('Escape');
  await p.locator('#end-turn').click();await p.locator('#ready').click();await p.locator('#hand-view-toggle').click();assert.equal(await p.locator('#return-status').isVisible(),true);
  await p.locator('#end-turn').click();await p.locator('#ready').click();assert.equal(await p.locator('#hand').isVisible(),true,"Pass and play remembers each side's chosen panel");await ctx.close();
  assert.deepEqual(errors,[]);console.log('Multiplayer layout: both seats, both objectives, six sizes, stable Crew/Actions switch, mouse/touch hold, drag cancellation, authoritative deployment, turns, reconnect and deployed status passed.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
