// Real input regressions for reserve holds, card eligibility and free cycling.
const {playwright,browserLaunchOptions,artifacts}=require('./browser-runtime.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const offline=process.argv.includes('--offline'),url=offline?pathToFileURL(path.resolve(__dirname,'../release/RELAY.html')).href:process.env.RELAY_TEST_URL||'http://127.0.0.1:4173/';
(async()=>{
 const E=await import('../dist/engine.js');E.configure(JSON.parse(fs.readFileSync(path.join(__dirname,'../dist/content.json'))));
 const deck=E.C.assaultPresets.find(d=>d.id==='assault_circuit_foundry'),browser=await playwright.chromium.launch(browserLaunchOptions()),errors=[];
 function fixture(paid){const s=E.createMatch({objective:'assault',mode:'local',south:deck,north:deck,deploymentMode:paid?'paid':'classic',firstTeam:'S',seed:21});s.players.S.energy=6;
  if(paid){s.units['S:architect'].deployments=2;s.players.S.energy=0;s.cardInstances[s.players.S.hand[0]].definitionId='sig_architect_siege';}
  else{for(const [id,q,r] of [['S:architect',0,0],['S:volt',-1,1],['S:ram',0,2],['S:sentinel',-2,2],['N:ram',1,-1]])s.units[id].position={q,r};s.units['S:volt'].health-=2;s.units['S:ram'].frozen={untilOwnerTurn:2};['cmd_dash','cmd_strike','cmd_repair','sig_architect_siege'].forEach((def,i)=>s.cardInstances[s.players.S.hand[i]].definitionId=def);}
  E.invariants(s);return s;
 }
 try{for(const [width,height] of [[320,568],[390,844],[1365,950]])for(const paid of [true,false]){
  const touch=width<700,s=fixture(paid),ctx=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,serviceWorkers:'block',offline});if(paid&&width===390)s.players.S.energy=6;
  await ctx.addInitScript(({s,paid})=>{localStorage.setItem('relay.settings.v1',JSON.stringify({motion:false,coach:99,confirmActions:!paid}));localStorage.setItem('relay.match.v7',JSON.stringify({version:1,state:s,initial:s,log:[]}));},{s,paid});
  const page=await ctx.newPage(),requests=[];page.on('pageerror',e=>errors.push(e.stack));page.on('request',r=>{if(r.url().startsWith('http'))requests.push(r.url());});await page.goto(url);await page.locator('#resume').click();
  const saved=()=>page.evaluate(()=>localStorage.getItem('relay.match.v7')),before=await saved(),unit=id=>page.locator(`[id="unit-${id}"] .unit-hit`),card=i=>page.locator(`[data-card="${s.players.S.hand[i]}"]`);
  // Main's side tab arms cycling, then the chosen hand card completes it.
  // Keep its interaction rather than assuming the older local dock button is visible.
  async function cycleCard(id){if(await page.locator('#cycle').isVisible()){await page.locator('#cycle').click();return;}if(await page.locator('#cancel').isVisible())await page.locator('#cancel').click();const tab=page.locator('#cycle-side'),r=await tab.boundingBox();assert.ok(r&&r.height>=44&&r.y+r.height<=height,'Cycle is a reachable full-size touch control');await tab.click();await page.locator(`[data-card="${id}"]`).click();}
  const cdp=touch?await ctx.newCDPSession(page):null;
  async function down(el){await el.scrollIntoViewIfNeeded();await page.evaluate(()=>document.fonts.ready);await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));const r=await el.boundingBox();assert.ok(r);const pt={x:r.x+r.width/2,y:r.y+r.height/2};if(touch)await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...pt,id:0}]});else{await page.mouse.move(pt.x,pt.y);await page.mouse.down();}return pt;}
  async function up(){if(touch)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});else await page.mouse.up();}
  async function hold(id){const pt=await down(page.locator(`#return-status [data-return-id="${id}"]`));try{await page.locator('.crew-inspection').waitFor({timeout:2500});}catch(e){await page.screenshot({path:path.join(artifacts,'reserve-hold-failure.png')});console.log('Hold failed',id,pt,await page.evaluate(pt=>document.elementFromPoint(pt.x,pt.y)?.outerHTML.slice(0,350),pt));throw e;}await up();assert.equal(await page.locator('.crew-inspection h2').innerText(),E.CH[s.units[id].characterId].name);assert.equal(await page.locator('[data-crew-page]').count(),3,'Claude crew pages preserved');assert.equal(await saved(),before,'Inspection never changes the match');await page.locator('[data-close]').click();}
  if(paid){
   await card(0).click();assert.ok(await page.locator('#cycle').isEnabled(),'An out owner and zero energy do not block cycling');assert.equal(await page.locator('.unit.card-caster,.unit.targetable').count(),0);
   for(const id of ['S:architect','S:volt','N:volt']){await hold(id);assert.equal(await page.locator(`[data-card="${s.players.S.hand[0]}"]`).getAttribute('aria-pressed'),'true','Reserve hold preserves card selection');}
   // Native drag cancels the hold and consumes the release tap.
   const pt=await down(page.locator('[data-deploy-pick="S:volt"]'));if(touch)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:pt.x+24,y:pt.y,id:0}]});else await page.mouse.move(pt.x+24,pt.y);await page.waitForTimeout(550);await up();assert.equal(await page.locator('.modal').count(),0);assert.equal(await page.locator('body.deploy-mode').count(),0);
   await cycleCard(s.players.S.hand[0]);
   const actual=JSON.parse(await saved()).state,expected=E.apply(s,{type:'cycle',cardId:s.players.S.hand[0]});assert.deepEqual(actual,expected,'Cycle swaps exactly one card through the normal engine path');assert.equal(actual.players.S.energy,s.players.S.energy,'Cycling never spends energy, including at zero energy');assert.equal(actual.players.S.hand.length,s.players.S.hand.length);
   await page.locator('#hand [data-card]').first().click();assert.ok(await page.locator('#cycle-side').isHidden(),'Used cycle tab leaves the hand clear');assert.ok(await page.locator('#cycle').isDisabled());assert.match(await page.locator('#cycle-hint').innerText(),/used/);
   await page.locator('#cancel').click();for(let i=0;i<2;i++){await page.locator('#end-turn').click();await page.locator('#ready').click();}await page.locator('#hand [data-card]').first().click();assert.ok(await page.locator('#cycle').isEnabled(),'The free cycle refreshes on the next own turn');
  }else{
   await card(0).click();const actors=[...new Set(E.legalActions(s,{cardId:s.players.S.hand[0]}).map(a=>a.actorId))].sort();
   assert.deepEqual(await page.locator('.unit.card-caster').evaluateAll(es=>es.map(e=>e.id.slice(5)).sort()),actors,'Exactly legal casters glow, excluding generals and Frozen crew');assert.equal(await page.locator('.unit.targetable').count(),0,'Caster choice is distinct from recipient choice');
   assert.ok(await page.locator('.unit.card-caster .target-ring').first().evaluate(e=>getComputedStyle(e).opacity==='1'&&getComputedStyle(e).strokeDasharray!=='none'));
   await unit('S:architect').click();assert.ok(await page.locator('[data-wrap].available').count());await page.locator('#cancel').click();assert.equal(await page.locator('.unit.card-caster,.unit.targetable').count(),0);
   await card(1).click();await unit('S:architect').click();const targets=E.legalActions(s,{cardId:s.players.S.hand[1],actorId:'S:architect'}).map(a=>a.targetId).sort();assert.ok(targets.length);
   assert.deepEqual(await page.locator('.unit.targetable').evaluateAll(es=>es.map(e=>e.id.slice(5)).sort()),targets,'Only legal enemies glow for the selected attacker');
   await unit(targets[0]).click();assert.ok(await page.locator('#confirm').isVisible());assert.equal(await saved(),before,'A target tap only previews when confirmation is enabled');await page.locator('#cancel').click();
   await card(2).click();await unit('S:architect').click();assert.deepEqual(await page.locator('.unit.targetable').evaluateAll(es=>es.map(e=>e.id.slice(5))),['S:volt'],'Repair highlights wounded crew only');
   const boxes=await Promise.all(['#cycle','#confirm','#cancel','#end-turn'].map(sel=>page.locator(sel).boundingBox()));const intersects=(a,b)=>a.x<b.x+b.width&&a.x+a.width>b.x&&a.y<b.y+b.height&&a.y+a.height>b.y;if(boxes[0])for(const other of boxes.slice(1).filter(Boolean))assert.ok(!intersects(boxes[0],other),'Cycle never overlaps Confirm, Cancel or End turn');
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));const text=await page.locator('.selected-card-text').evaluate(e=>{const r=e.getBoundingClientRect(),p=e.closest('#selected-details').getBoundingClientRect();return {bottom:r.bottom,parent:p.bottom,font:getComputedStyle(e).fontSize,container:e.closest('#selected-details').outerHTML.slice(0,200),body:document.body.className};});assert.ok(text.bottom<=text.parent+1,'Full selected-card text remains visible: '+JSON.stringify(text));
   await page.screenshot({path:path.join(artifacts,`card-targets-${width}${offline?'-offline':''}.png`)});await cycleCard(s.players.S.hand[2]);assert.deepEqual(JSON.parse(await saved()).state,E.apply(s,{type:'cycle',cardId:s.players.S.hand[2]}),'Cycling a pending spell cancels its preview without casting it');
   await card(3).click();assert.equal(await page.locator('.unit.card-caster').count(),1,'Personal card stays bound to its owner');assert.equal(await page.locator('[id="unit-S:architect"].card-caster').count(),1);
  }
  if(offline)assert.deepEqual(requests,[]);await ctx.close();console.log(`${width}px ${paid?'reserve holds and cycle':'legal card highlights'} passed${offline?' offline':''}.`);
 }
 assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
