// A phone passed to the next player must stay private across reloads.
const assert=require('node:assert/strict');
process.env.RELAY_TEST_LOCAL_ROUTE='1';
const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs');
(async()=>{
 const E=await import('../dist/engine.js');
 E.configureClient(require('../dist/content.json'));
 const state=E.createMatch({seed:721,mode:'local',firstTeam:'S',objective:'assault',deploymentMode:'paid'});
 const browser=await playwright.chromium.launch(browserLaunchOptions());
 try{
  const ctx=await browser.newContext({viewport:{width:375,height:667},hasTouch:true,isMobile:true,reducedMotion:'reduce',serviceWorkers:'block'});
  const page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(30000);
  await page.addInitScript(state=>{
   if(localStorage.getItem('relay.match.v7'))return;
   localStorage.setItem('relay.first-visit-tutorial.v1','skip');
   localStorage.setItem('relay.school.1:guest:',JSON.stringify({enabled:false,seen:['screen:home','battle:1','training:ready']}));
   localStorage.setItem('relay.match.v7',JSON.stringify({version:1,state,initial:state,log:[]}));
  },state);
  await page.goto('http://127.0.0.1:4173/');
  await page.locator('#battle').tap();
  const ready=page.locator('#ready'),cards=page.locator('#hand [data-card]');
  await page.locator('#ready,#hand [data-card]').first().waitFor({state:'attached'});
  await ready.tap();
  await cards.first().waitFor({state:'attached'});
  await page.locator('#end-turn').tap();
  await ready.waitFor();
  assert.match(await page.locator('.handover').innerText(),/North/i);
  assert.equal(await cards.count(),0);
  await page.reload();
  await page.locator('#battle').tap();
  await page.locator('#ready,#hand [data-card]').first().waitFor({state:'attached'});
  assert.equal(await cards.count(),0,'resume must not disclose the incoming hand');
  assert.match(await page.locator('.handover').innerText(),/North/i);
  await ready.tap();
  await cards.first().waitFor({state:'attached'});
  assert.equal(await cards.count(),state.players.N.hand.length);
  assert.ok(await page.locator('#end-turn').isEnabled());
  console.log('South passed to North, reloaded and resumed with the hand hidden until Reveal.');

  // On an older Heist board, both equally short paths must remain selectable.
  const south=E.withLegacy(()=>E.C.presets.find(d=>d.id==='first_crew'));
  const heist=E.createMatch({mode:'local',mapId:'atrium',firstTeam:'S',seed:721,south});
  heist.units['S:zip'].position={q:-1,r:3};
  heist.units['S:coil'].position={q:-2,r:3};
  heist.zones=[{kind:'trap',team:'N',sourceId:'N:vesper',position:{q:0,r:2},amount:1,expiresAfterOwnerTurn:2}];
  E.invariants(heist);
  await page.evaluate(state=>localStorage.setItem('relay.match.v7',JSON.stringify({version:1,state,initial:state,log:[]})),heist);
  await page.reload();
  await page.locator('#battle').tap();
  await ready.tap();
  await page.locator('[id="unit-S:zip"] .ff-token').tap();
  await page.locator('#tiles [data-hex="0,1"].available').tap();
  const choices=page.locator('[data-be-option]');
  await choices.first().waitFor();
  assert.equal(await choices.count(),2);
  assert.equal(await choices.filter({hasText:'Enemy field'}).count(),1);
  await choices.filter({hasNotText:'Enemy field'}).tap();
  await page.locator('#be-execute').tap();
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('relay.match.v7')).state.history.length===1);
  const after=await page.evaluate(()=>JSON.parse(localStorage.getItem('relay.match.v7')).state);
  assert.deepEqual(after.units['S:zip'].position,{q:0,r:1});
  assert.equal(after.units['S:zip'].health,4);
  assert.equal(after.zones.length,1);
  assert.deepEqual(errors,[]);
  console.log('Selected the safe Heist route by tapping the destination and choosing the path without an enemy field.');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
