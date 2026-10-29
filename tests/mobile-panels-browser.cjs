const {playwright,browserLaunchOptions,artifacts}=require('./browser-runtime.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const offline=process.argv.includes('--offline');
const url=process.env.RELAY_TEST_URL||(offline?pathToFileURL(path.join(__dirname,'../release/RELAY.html')).href:'http://127.0.0.1:4173');

(async()=>{
 const E=await import('../dist/engine.js'),T=await import('../dist/tutorial.js');
 const C=JSON.parse(fs.readFileSync(path.join(__dirname,'../dist/content.json')));E.configure(C);
 const browser=await playwright.chromium.launch(browserLaunchOptions()),errors=[];
 const point=(q,r)=>({q,r}),end=s=>E.apply(s,{type:'end'});
 function fixture(faction='robots'){
  const id={robots:'assault_circuit_foundry',aliens:'assault_bloom_evolution',squirrels:'assault_bramble_paths'}[faction];
  const s=E.createMatch({objective:'assault',mode:'local',south:C.assaultPresets.find(d=>d.id===id),north:C.assaultPresets[5]});
  s.globalTurn=9;s.players.S.turnsStarted=5;s.players.N.turnsStarted=4;s.players.S.energy=6;s.players.S.resource=faction==='squirrels'?6:5;
  const positions=[point(0,0),point(-1,0),point(-1,1),point(-2,2)];s.players.S.characterIds.forEach((id,i)=>s.units['S:'+id].position=positions[i]);
  s.players.N.characterIds.forEach((id,i)=>s.units['N:'+id].position=[point(2,-1),point(3,-2),point(1,-2),point(2,-3)][i]);s.events=[];s.history=[];E.invariants(s);return s;
 }
 function build(s,card,hex){
  const actor=card.kind==='signature'?'S:'+card.actor:'S:'+s.players.S.characterIds[0],id=s.players.S.hand[0];
  s.cardInstances[id].definitionId=card.id;s.players.S.energy=6;return E.apply(s,{type:'play',cardId:id,actorId:actor,...(card.effect.count===2?{hexes:[hex,point(-1,2)]}:{hex})});
 }
 async function open(viewport,s,tutorial=null){
  const ctx=await browser.newContext({viewport,offline});
  await ctx.addInitScript(data=>{localStorage.setItem('relay.settings.v1',JSON.stringify({coach:99,motion:false}));localStorage.setItem(data.key,JSON.stringify(data.value));},tutorial?{key:'relay.tutorial.v1',value:{version:T.TUTORIAL_VERSION,step:tutorial.step,waiting:tutorial.waiting,state:s,initial:s,log:[]}}:{key:'relay.match.v7',value:{version:1,state:s,initial:s,log:[]}});
  const page=await ctx.newPage();page.on('pageerror',error=>errors.push(error.stack));await page.goto(url);
  if(tutorial){await page.locator('#learn-tutorial').click();await page.locator('#continue-tutorial').click();}else await page.locator('#resume').click();
  return {ctx,page};
 }
 async function bounded(page){
  const measurements=await page.evaluate(()=>({width:innerWidth,height:innerHeight,docWidth:document.documentElement.scrollWidth,details:(()=>{const e=document.querySelector('#selected-details'),r=e.getBoundingClientRect();return {top:r.top,bottom:r.bottom,left:r.left,right:r.right,overflow:getComputedStyle(e).overflowY,client:e.clientHeight,scroll:e.scrollHeight};})(),dock:(()=>{const r=document.querySelector('.bottom-dock').getBoundingClientRect();return {top:r.top,bottom:r.bottom};})()}));
  assert.ok(measurements.docWidth<=measurements.width,'No horizontal page overflow');
  assert.ok(measurements.dock.bottom<=measurements.height+1,'Dock remains inside the viewport');
  assert.ok(measurements.details.top>=measurements.dock.top&&measurements.details.bottom<=measurements.height+1,'Selected details remain inside the dock');
  assert.ok(measurements.details.left>=0&&measurements.details.right<=measurements.width+1,'Selected details fit the phone width');
  if(measurements.details.scroll>measurements.details.client+1)assert.match(measurements.details.overflow,/auto|scroll/,'Overflowing details must be scrollable');
  for(const selector of ['#cancel','#confirm']){const control=page.locator(selector);if(await control.isVisible()){const r=await control.boundingBox();assert.ok(r.y>=measurements.dock.top&&r.y+r.height<=measurements.height+1,'Cancel and Confirm remain visible outside the scrolling details');}}
 }
 async function reachable(page,locator){
  await locator.scrollIntoViewIfNeeded();
  const result=await locator.evaluate(el=>{const r=el.getBoundingClientRect(),details=document.querySelector('#selected-details').getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {inside:r.top>=details.top-1&&r.bottom<=details.bottom+1&&r.bottom<=innerHeight+1&&r.left>=0&&r.right<=innerWidth+1,hit:!!hit&&(el===hit||el.contains(hit))};});
  assert.ok(result.inside,'Every action/actor must be reachable within the details pane and viewport');assert.ok(result.hit,'Actions must accept taps after scrolling');
 }
 async function expand(page){
  const text=page.locator('#selected-details .selected-card-text');await text.scrollIntoViewIfNeeded();
  const r=await text.boundingBox();await text.click({position:{x:r.width-3,y:r.height-3}});assert.ok((await text.getAttribute('class')).includes('open'),'Description expands when tapping more');await bounded(page);
 }
 try{for(const viewport of [{width:320,height:568},{width:360,height:640},{width:390,height:844}]){
  let training=T.makeTutorial();for(let i=0;i<=4;i++)training=T.applyTutorial(training,i,T.tutorialCommand(training,i));
  const pylon=E.structures(training,'S')[0];
  // A completed-order checkpoint opens a bounded inspection dialog.
  let {ctx,page}=await open(viewport,training,{step:4,waiting:true});if(await page.locator('#tutorial-title').isVisible())await page.locator('#tutorial-fold').click();await page.locator('[id="building-'+pylon.id+'"] .building-hit').click();
  const modal=await page.locator('.modal').boundingBox();assert.ok(modal.y>=0&&modal.y+modal.height<=viewport.height+1);assert.match(await page.locator('.modal').innerText(),/Relay Pylon/);await page.locator('[data-close]').click();if(await page.locator('#tutorial-next').isHidden())await page.locator('#tutorial-fold').click();await page.locator('#tutorial-next').click();
  // The next active step permits opening the building command pane.
  if(await page.locator('#tutorial-title').isVisible())await page.locator('#tutorial-fold').click();const boardBefore=await page.locator('#board').boundingBox();await page.locator('[id="building-'+pylon.id+'"] .building-hit').click();await bounded(page);
  assert.equal(await page.locator('.basic-tray').isVisible(),false,'Building menus do not waste space on crew-only orders');
  await expand(page);
  for(const button of await page.locator('#selected-details .building-actions button,#selected-details .actor-choices button').all())await reachable(page,button);
  const boardAfter=await page.locator('#board').boundingBox();assert.equal(boardBefore.height,boardAfter.height,'Opening a details pane keeps the regular board size');
  await page.screenshot({path:path.join(artifacts,'mobile-pylon-expanded-'+viewport.width+'.png')});await page.locator('#cancel').click();assert.equal(await page.locator('#selected-details').isVisible(),false);await ctx.close();
  // Exercise every structure's real action menu, including paired entrances.
  for(const definition of C.buildings){
   const card=C.cards.find(card=>card.effect?.buildingId===definition.id);let s=fixture(definition.faction);s=build(s,card,point(1,0));
   if(definition.kind==='tunnel')s=build(s,card,point(-1,2));
   s=end(end(s));s.players.S.energy=6;const building=E.structures(s,'S').find(b=>b.characterId===definition.id);if(definition.faction==='robots')building.health--;
   ({ctx,page}=await open(viewport,s));await page.locator('[id="building-'+building.id+'"] .building-hit').click();await bounded(page);await expand(page);
   const modes=await page.locator('[data-building-mode]').evaluateAll(nodes=>nodes.map(n=>n.dataset.buildingMode));
   for(const mode of modes){const button=page.locator('[data-building-mode="'+mode+'"]');await reachable(page,button);await button.click();await bounded(page);for(const actor of await page.locator('#selected-details [data-actor]').all())await reachable(page,actor);if(mode==='dismantle')assert.equal(await page.locator('#confirm').isVisible(),true);}
   await page.locator('#cancel').click();assert.equal(await page.locator('#selected-details').isVisible(),false);await ctx.close();
  }
  // Shared crew/card panes and unit inspectors also stay usable with long text.
  let s=fixture();const card=s.players.S.hand[0];s.cardInstances[card].definitionId='build_phase_gate';
  ({ctx,page}=await open(viewport,s));await page.locator('[data-card="'+card+'"] .card-name').click();await page.locator('[data-actor="S:architect"]').click();await expand(page);for(const actor of await page.locator('#selected-details [data-actor]').all())await reachable(page,actor);
  await page.locator('#inspect-selected').click();const inspector=await page.locator('.modal').boundingBox();assert.ok(inspector.y>=0&&inspector.y+inspector.height<=viewport.height+1);await page.locator('.modal p').last().scrollIntoViewIfNeeded();await ctx.close();
  console.log(viewport.width+'×'+viewport.height+': tutorial Pylon, all 11 building menus, paired travel, expanded descriptions, actor/action scrolling and unit inspection fit the viewport'+(offline?' offline':'')+'.');
 }
 assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exit(1);});
