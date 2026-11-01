const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..'),url=process.env.RELAY_TEST_URL||'http://127.0.0.1:4173';
(async()=>{
 const E=await import(pathToFileURL(path.join(root,'dist/engine.js')));E.configure(JSON.parse(fs.readFileSync(path.join(root,'dist/content.json'))));
 const browser=await playwright.chromium.launch(browserLaunchOptions()),errors=[];
 const fixture=()=>{const s=E.createMatch({mode:'local'});s.units['S:patch'].position={q:0,r:1};s.players.S.energy=2;E.invariants(s);return s;};
 const saved=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('relay.match.v7')).state);
 const unit=(page,id)=>page.locator('[id="unit-'+id+'"] .unit-hit');
 async function open(s,width=1365,touch=false){
  const context=await browser.newContext({viewport:{width,height:950},hasTouch:touch});
  await context.addInitScript(save=>{localStorage.setItem('relay.settings.v1',JSON.stringify({coach:5,motion:false,confirmActions:true}));localStorage.setItem('relay.match.v7',JSON.stringify(save));},{version:1,state:s,initial:s,log:[]});
  const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));await page.goto(url);await page.locator('#resume').click();return {context,page};
 }
 async function chooseMove(page){await page.locator('[data-basic="step"]').click();await page.locator('[data-actor="S:patch"]').click();}
 for(const width of [1365,390]){
  const s=fixture(),{context,page}=await open(s,width);await chooseMove(page);
  const tile=page.locator('[data-hex="0,0"]');
  await tile.click();assert.deepEqual((await saved(page)).units['S:patch'].position,{q:0,r:1});assert.equal(await page.locator('#confirm').isVisible(),true);
  await page.locator('[data-hex="-3,1"]').dblclick();assert.deepEqual(await saved(page),s); // An invalid tile cannot confirm an older preview.
  await tile.dblclick();let after=await saved(page);assert.deepEqual(after.units['S:patch'].position,{q:0,r:0});assert.equal(after.players.S.energy,s.players.S.energy-1);assert.equal(after.history.length,s.history.length+1);
  await page.locator('#undo').click();assert.deepEqual(await saved(page),s);
  await chooseMove(page);await tile.focus();await page.keyboard.press('Enter');assert.equal(await page.locator('#confirm').isVisible(),true);assert.deepEqual(await saved(page),s);
  await page.locator('#confirm').click();assert.deepEqual((await saved(page)).units['S:patch'].position,{q:0,r:0});
  await page.locator('#undo').click();await page.locator('[data-hex="0,0"]').dblclick();assert.deepEqual(await saved(page),s); // No selected action.
  await context.close();console.log(width+'px: single-click preview, double-click executes once, invalid targets, undo and keyboard/button confirmation passed.');
 }
 {
  const s=fixture(),dash=Object.keys(s.cardInstances).find(id=>s.cardInstances[id].owner==='S'&&s.cardInstances[id].definitionId==='cmd_dash');
  if(!s.players.S.hand.includes(dash)){s.players.S.drawPile=s.players.S.drawPile.filter(id=>id!==dash);s.players.S.drawPile.push(s.players.S.hand.pop());s.players.S.hand.push(dash);}E.invariants(s);
  const {context,page}=await open(s);await page.locator('[data-card="'+dash+'"]').locator('.card-name').click();await page.locator('[data-actor="S:patch"]').click();await page.locator('[data-hex="1,0"]').dblclick();
  const after=await saved(page);assert.deepEqual(after.units['S:patch'].position,{q:1,r:0});assert.equal(after.players.S.hand.includes(dash),false);assert.equal(after.history.length,s.history.length+1);await context.close();console.log('Card movement double-click spends the card once.');
 }
 {
  const s=fixture(),{context,page}=await open(s);await chooseMove(page);await page.locator('[data-hex="0,0"]').click();
  const point=await unit(page,'S:patch').boundingBox();await page.mouse.move(point.x+point.width/2,point.y+point.height/2);await page.mouse.down();
  await page.locator('.modal h2').filter({hasText:'Patch',exact:true}).waitFor();await page.mouse.up();assert.deepEqual(await saved(page),s);
  await page.locator('.modal [data-close]').click();assert.equal(await page.locator('#confirm').isVisible(),true);assert.deepEqual(await saved(page),s);
  const target=await unit(page,'S:patch').boundingBox();await page.mouse.move(target.x+target.width/2,target.y+target.height/2);await page.mouse.down();await page.mouse.move(target.x+target.width/2+20,target.y+target.height/2);await page.waitForTimeout(650);assert.equal(await page.locator('.modal').count(),0);await page.mouse.up();
  await context.close();console.log('Mouse hold opens info without executing the preview; moving the pointer cancels the hold.');
 }
 {
  const s=fixture(),{context,page}=await open(s,390,true),cdp=await context.newCDPSession(page);
  const point=await unit(page,'S:patch').boundingBox(),touchPoints=[{x:point.x+point.width/2,y:point.y+point.height/2}];
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints});await page.locator('.modal h2').filter({hasText:'Patch',exact:true}).waitFor();await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});assert.deepEqual(await saved(page),s);
  await page.locator('.modal [data-close]').click();assert.equal(await page.locator('#confirm').isVisible(),false);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints});await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});await page.waitForTimeout(650);assert.equal(await page.locator('.modal').count(),0);
  await context.close();console.log('Real touch hold opens info without a move; touch cancellation does not open info.');
 }
 assert.deepEqual(errors,[]);await browser.close();
})().catch(e=>{console.error(e);process.exit(1);});
