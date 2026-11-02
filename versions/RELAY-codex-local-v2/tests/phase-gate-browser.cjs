const {playwright,browserLaunchOptions,artifacts}=require('./browser-runtime.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
(async()=>{
 const E=await import('../dist/engine.js'),C=JSON.parse(fs.readFileSync(path.join(__dirname,'../dist/content.json')));E.configure(C);
 const browser=await playwright.chromium.launch(browserLaunchOptions()),errors=[],p=(q,r)=>({q,r});
 try{for(const width of [1365,390]){
  const deck=C.assaultPresets.find(d=>d.id==='assault_circuit_foundry'),s=E.createMatch({objective:'assault',south:deck,north:C.assaultPresets[5],mode:'local'});
  s.globalTurn=9;s.players.S.turnsStarted=5;s.players.N.turnsStarted=4;s.players.S.energy=6;
  const positions={architect:p(-1,1),volt:p(0,1),ram:p(0,0),sentinel:p(-2,2)};
  for(const [id,pos]of Object.entries(positions))s.units['S:'+id].position=pos;
  s.players.N.characterIds.forEach((id,i)=>s.units['N:'+id].position=[p(2,-1),p(3,-2),p(1,-2),p(2,-3)][i]);s.events=[];s.history=[];
  const cardId=s.players.S.hand[0];s.cardInstances[cardId].definitionId='build_phase_gate';E.invariants(s);
  const ctx=await browser.newContext({viewport:{width,height:950}});
  await ctx.addInitScript(s=>{localStorage.setItem('relay.settings.v1',JSON.stringify({coach:99,motion:false,confirmActions:true}));if(!localStorage.getItem('relay.match.v7'))localStorage.setItem('relay.match.v7',JSON.stringify({version:1,state:s,initial:s,log:[]}));},s);
  const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.stack));await page.goto(process.env.RELAY_TEST_URL||'http://127.0.0.1:4182');await page.locator('#resume').click();
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('relay.match.v7')).state);
  const select=async()=>{await page.locator('[data-card="'+cardId+'"] .card-name').click();await page.locator('[data-actor="S:ram"]').click();};
  const place=async()=>{await select();await page.locator('[data-hex="1,0"]').click();await page.locator('[data-hex="-2,1"]').click();};
  await select();assert.match(await page.locator('#instruction').innerText(),/first of 2.*3 energy/);
  await page.locator('[data-hex="1,0"]').click();assert.match(await page.locator('#instruction').innerText(),/Gate 1 selected.*Gate 2/);assert.equal(await page.locator('#confirm').isVisible(),false);assert.equal(E.structures(await saved()).length,0);assert.equal((await saved()).players.S.energy,6);
  await page.locator('[data-hex="0,3"]').click();assert.equal(await page.locator('#confirm').isVisible(),false);
  await page.locator('[data-hex="-2,1"]').click();assert.equal(await page.locator('#confirm').isVisible(),true);assert.match(await page.locator('#preview').textContent(),/construct 2 Phase Gates/);assert.equal(await page.locator('[data-wrap].chosen').count(),2);
  await page.screenshot({path:path.join(artifacts,'phase-gate-pair-'+width+'.png')});
  await page.locator('#cancel').click();assert.equal(await page.locator('[data-wrap].chosen').count(),0);assert.equal((await saved()).players.S.energy,6);
  await place();await page.locator('#confirm').click();let n=await saved();assert.equal(n.players.S.energy,3);assert.equal(E.structures(n).length,2);assert.ok(!n.players.S.hand.includes(cardId));
  await page.locator('#undo').click();n=await saved();assert.equal(E.structures(n).length,0);assert.equal(n.players.S.energy,6);assert.ok(n.players.S.hand.includes(cardId));
  await place();await page.locator('#confirm').click();await page.reload();await page.locator('#resume').click();assert.equal(await page.locator('[data-building-id]').count(),2);
  for(let i=0;i<2;i++){await page.locator('#end-turn').click();await page.locator('#ready').click();}
  n=await saved();const [a,b]=E.structures(n);assert.ok(E.buildingActive(n,a)&&E.buildingActive(n,b)&&E.powered(n,a)&&E.powered(n,b));
  const open=async b=>page.locator('[id="building-'+b.id+'"] .building-hit').click();
  await open(a);await page.locator('[data-actor="S:ram"]').click();await page.locator('[data-hex="-3,2"]').click();await page.locator('#confirm').click();n=await saved();assert.deepEqual(n.units['S:ram'].position,p(-3,2));assert.equal(n.units['S:ram'].shield,1);
  for(const [i,gate]of [a,b].entries()){await open(gate);await page.locator('[data-building-mode="dismantle"]').click();await page.locator('#confirm').click();n=await saved();assert.equal(n.players.S.discardPile.filter(id=>id===cardId).length,i===0?0:1);E.invariants(n);}
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await ctx.close();console.log(width+'px: two-step placement, 3-energy payment, cancel, undo, reload, activation, powered travel and shared-card recycling pass.');
 }}finally{await browser.close();}assert.deepEqual(errors,[]);
})().catch(e=>{console.error(e);process.exit(1);});
