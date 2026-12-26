const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..'),before=process.argv.includes('--before'),offline=process.argv.includes('--offline');
const url=offline?pathToFileURL(path.join(root,'release/RELAY.html')).href:process.env.RELAY_TEST_URL||'http://127.0.0.1:4173';
const shots=path.join(root,'artifacts/optional-confirmation');fs.mkdirSync(shots,{recursive:true});
(async()=>{
 const E=await import(pathToFileURL(path.join(root,'dist/engine.js')));E.configure(JSON.parse(fs.readFileSync(path.join(root,'dist/content.json'))));
 const browser=await playwright.chromium.launch(browserLaunchOptions()),errors=[];
 try{for(const [width,height]of [[390,844],[1365,950]]){
  const s=E.createMatch({objective:'assault',mode:'local'});s.globalTurn=9;s.players.S.turnsStarted=5;s.players.N.turnsStarted=4;s.players.S.energy=6;
  const actor=E.alive(s,'S').find(u=>!u.isGeneral&&E.legalActions(s,{mode:'step',actorId:u.id}).length),a=E.legalActions(s,{mode:'step',actorId:actor.id})[0],target=a.path.at(-1);
  const ctx=await browser.newContext({viewport:{width,height},isMobile:width<700,hasTouch:width<700,serviceWorkers:'block',offline});
  if(before){assert.ok(!offline);await ctx.route('**/app.js',route=>route.fulfill({contentType:'text/javascript',body:fs.readFileSync(path.join(root,'artifacts/app-before.js'))}));}
  await ctx.addInitScript(save=>{
   if(!localStorage.getItem('relay.match.v7'))localStorage.setItem('relay.match.v7',JSON.stringify(save));
   if(!localStorage.getItem('relay.settings.v1'))localStorage.setItem('relay.settings.v1',JSON.stringify({motion:false,coach:99}));
  },{version:1,state:s,initial:s,log:[]});
  const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.stack));
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('relay.match.v7')).state);
  await page.goto(url);await page.locator(before?'#resume':'#battle').click();await page.evaluate(()=>document.fonts.ready);
  if(!before){
   await page.locator('#menu').click();if(!before)await page.locator('.rp-preferences').click();assert.equal(await page.locator('#setting-confirm').isChecked(),false,'Missing confirmation preference defaults off');await page.locator('[data-rp-close-preferences]').click();await page.locator('#return-game').click();
   await page.locator('[id="unit-'+actor.id+'"] .unit-hit').click();
   await page.locator('[data-hex="'+target.q+','+target.r+'"]').click();
   await page.waitForFunction(({id,target})=>{const u=JSON.parse(localStorage.getItem('relay.match.v7')).state.units[id];return u.position.q===target.q&&u.position.r===target.r;},{id:actor.id,target});
   const direct=await read();assert.equal(direct.players.S.energy,5);assert.equal(direct.history.length,s.history.length+1);E.invariants(direct);
   assert.equal(await page.locator('#confirm').isVisible(),false,'Default first tap commits without Confirm');
   await page.locator('#undo').click();assert.deepEqual(await read(),s);
   await page.locator('#menu').click();if(!before)await page.locator('.rp-preferences').click();await page.locator('#setting-confirm').check();await page.locator('[data-rp-close-preferences]').click();await page.locator('#return-game').click();
  }
  await page.locator('[id="unit-'+actor.id+'"] .unit-hit').click();
  await page.locator('[data-hex="'+target.q+','+target.r+'"]').click();
  await page.locator('#confirm').waitFor({state:'visible'});assert.deepEqual(await read(),s,'Enabled confirmation makes target taps preview');
  const suffix=width+'x'+height+(offline?'-offline':'');
  if(before)await page.screenshot({path:path.join(shots,'before-match-'+suffix+'.png')});
  await page.locator('#menu').click();if(!before)await page.locator('.rp-preferences').click();
  if(before){assert.equal(await page.locator('#setting-confirm').count(),0);await page.screenshot({path:path.join(shots,'before-pause-'+suffix+'.png')});await ctx.close();continue;}
  assert.equal(await page.locator('#setting-confirm').isChecked(),true);
  await page.locator('#setting-confirm').uncheck();
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('relay.settings.v1')).confirmActions),false);
  assert.deepEqual(await read(),s,'Changing the preference does not submit the pending action');
  await page.screenshot({path:path.join(shots,'after-pause-'+suffix+'.png')});
  const fit=await page.locator('.modal').evaluate(e=>e.scrollWidth<=e.clientWidth+1);assert.ok(fit,'Settings fit the sheet width');
  await page.locator('[data-rp-close-preferences]').click();await page.locator('#return-game').click();
  assert.equal(await page.locator('#confirm').isVisible(),false,'Direct mode hides Confirm');
  assert.deepEqual(await read(),s,'Closing settings leaves the pending action untouched');
  await page.locator('[data-hex="'+target.q+','+target.r+'"]').click();
  await page.waitForFunction(({id,target})=>{const u=JSON.parse(localStorage.getItem('relay.match.v7')).state.units[id];return u.position.q===target.q&&u.position.r===target.r;},{id:actor.id,target});
  const after=await read();assert.equal(after.players.S.energy,5);assert.equal(after.history.length,s.history.length+1);E.invariants(after);
  await page.screenshot({path:path.join(shots,'after-match-'+suffix+'.png')});
  await page.reload();await page.locator(before?'#resume':'#battle').click();await page.locator('#menu').click();if(!before)await page.locator('.rp-preferences').click();assert.equal(await page.locator('#setting-confirm').isChecked(),false,'Preference survives reload');
  await page.locator('#setting-confirm').check();await page.locator('[data-rp-close-preferences]').click();await page.locator('#return-game').click();
  const other=E.alive(after,'S').find(u=>u.id!==actor.id&&!u.isGeneral&&E.legalActions(after,{mode:'step',actorId:u.id}).length),next=E.legalActions(after,{mode:'step',actorId:other.id})[0];
  await page.locator('[id="unit-'+other.id+'"] .unit-hit').click();const p=next.path.at(-1);await page.locator('[data-hex="'+p.q+','+p.r+'"]').click();
  await page.locator('#confirm').waitFor({state:'visible'});assert.deepEqual(await read(),after,'Re-enabling confirmation restores previews');
  await page.reload();await page.locator(before?'#resume':'#battle').click();await page.locator('#menu').click();if(!before)await page.locator('.rp-preferences').click();assert.equal(await page.locator('#setting-confirm').isChecked(),true,'Saved confirmation-on preference survives reload');
  await ctx.close();console.log(suffix+': first-tap default, confirmation toggle, pending order, persistence of both choices passed');
 }
 assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
