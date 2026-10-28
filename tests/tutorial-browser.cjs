const {playwright,browserLaunchOptions,artifacts}=require('./browser-runtime.cjs');
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
const url=process.env.RELAY_TEST_URL||'http://127.0.0.1:4173';
const offline=process.argv.includes('--offline');
(async()=>{
 const E=await import('../dist/engine.js');E.configure(JSON.parse(fs.readFileSync(path.join(__dirname,'../dist/content.json'))));
 const T=await import('../dist/tutorial.js');
 const browser=await playwright.chromium.launch(browserLaunchOptions()),errors=[];
 try{for(const width of [1365,390]){
  const ctx=await browser.newContext({viewport:{width,height:width===390?844:950},offline});
  const page=await ctx.newPage(),requests=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(r.url().startsWith('http'))requests.push(r.url());});
  await page.goto(offline?pathToFileURL(path.join(__dirname,'../release/RELAY.html')).href:url);
  await page.locator('#learn-tutorial').click();await page.locator('#start-tutorial').click();
  assert.match(await page.locator('#tutorial-title').innerText(),/Move into position/);
  assert.equal(await page.locator('#end-turn').isDisabled(),true);
  assert.equal(await page.evaluate(()=>localStorage.getItem('relay.match.v7')),null);
  // First order uses the real board directly, without the hint.
  await page.locator('[id="unit-S:zip"] .unit-hit').click();
  assert.equal(await page.locator('#confirm').isHidden(),true);
  await page.locator('[data-hex="0,1"]').click();await page.locator('#confirm').click();
  assert.match(await page.locator('.tutorial-explanation').innerText(),/1 energy left/);
  // A waiting checkpoint must resume after reload before allowing another order.
  await page.reload();await page.locator('#learn-tutorial').click();await page.locator('#continue-tutorial').click();
  assert.equal(await page.locator('#tutorial-guide').getAttribute('data-waiting'),'true');
  await page.locator('#tutorial-next').click();
  for(let i=1;i<T.tutorialSteps.length;i++){
   assert.equal(Number(await page.locator('#tutorial-guide').getAttribute('data-step')),i);
   const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('relay.tutorial.v1'))),command=T.tutorialCommand(saved.state,i);
   if(command.type==='end')await page.locator('#end-turn').click();
   else{
    if(i===8)await page.locator('#tutorial-hint').click();
    else if(command.type==='general')await page.locator('#general-command').click();
    else if(command.cardId){await page.locator('[data-card="'+command.cardId+'"]').click();await page.locator('[id="unit-'+command.actorId+'"] .unit-hit').click();}
    else{await page.locator('[data-basic="'+command.action+'"]').click();await page.locator('[id="unit-'+command.actorId+'"] .unit-hit').click();}
    if(command.targetId)await page.locator('[id="unit-'+command.targetId+'"] .unit-hit').click();
    else if(command.hex||command.path){const p=command.hex||command.path.at(-1);await page.locator('[data-hex="'+p.q+','+p.r+'"]').click();}
    await page.locator('#confirm').click();
   }
   assert.equal(await page.locator('#tutorial-guide').getAttribute('data-waiting'),'true');
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   const guide=await page.locator('#tutorial-guide').boundingBox();assert.ok(guide.x>=0&&guide.x+guide.width<=width+1);
   if(i===4||i===10)await page.screenshot({path:path.join(artifacts,'tutorial-'+i+'-'+width+(offline?'-offline':'')+'.png'),fullPage:true});
   await page.locator('#tutorial-next').click();
  }
  assert.match(await page.locator('.result').innerText(),/TUTORIAL COMPLETE/);
  assert.equal(await page.evaluate(()=>localStorage.getItem('relay.match.v7')),null);
  assert.equal(await page.evaluate(()=>localStorage.getItem('relay.tutorial.v1')),null);
  await page.locator('#tutorial-play').click();
  const beginner=await page.evaluate(()=>JSON.parse(localStorage.getItem('relay.match.v7')));
  assert.equal(beginner.state.difficulty,'easy');assert.deepEqual(beginner.state.players.S.characterIds,T.starterDeck.characters);
  // Tutorial exit must preserve an existing match byte for byte.
  const before=await page.evaluate(()=>localStorage.getItem('relay.match.v7'));
  await page.locator('#help').click();await page.locator('#guided-tutorial').click();await page.locator('#start-tutorial').click();
  await page.locator('#tutorial-pause').click();await page.locator('#exit-tutorial').click();
  assert.equal(await page.evaluate(()=>localStorage.getItem('relay.match.v7')),before);
  assert.equal(await page.locator('#tutorial-guide').isHidden(),true);
  assert.equal(await page.locator('#end-turn').isEnabled(),true);
  // An unfinished active step can also be resumed from How to play.
  await page.locator('#help').click();await page.locator('#guided-tutorial').click();await page.locator('#continue-tutorial').click();
  assert.equal(await page.locator('#tutorial-guide').getAttribute('data-step'),'0');
  await page.locator('#tutorial-pause').click();await page.locator('#restart-tutorial').click();
  assert.equal(await page.locator('#tutorial-guide').getAttribute('data-step'),'0');
  // Replaying a completed tutorial offers a safe return to an existing match.
  let finale=T.makeTutorial(true);for(let i=9;i<14;i++)finale=T.applyTutorial(finale,i,T.tutorialCommand(finale,i));
  const completion={version:T.TUTORIAL_VERSION,step:13,waiting:true,state:finale,initial:finale,log:[]};
  async function finishWithSavedMatch(){await page.evaluate(data=>localStorage.setItem('relay.tutorial.v1',JSON.stringify(data)),completion);await page.reload();await page.locator('#learn-tutorial').click();await page.locator('#continue-tutorial').click();await page.locator('#tutorial-next').click();}
  await finishWithSavedMatch();await page.locator('#tutorial-resume-match').click();
  assert.equal(await page.evaluate(()=>localStorage.getItem('relay.match.v7')),before);
  await finishWithSavedMatch();await page.locator('#tutorial-play').click();await page.locator('#keep-match').click();
  assert.equal(await page.evaluate(()=>localStorage.getItem('relay.match.v7')),before);
  await finishWithSavedMatch();await page.locator('#tutorial-play').click();await page.locator('#start-beginner').click();
  assert.equal((await page.evaluate(()=>JSON.parse(localStorage.getItem('relay.match.v7')))).state.difficulty,'easy');
  if(offline)assert.deepEqual(requests,[]);
  await ctx.close();console.log(width+'px: 14 guided orders, victory, reload/resume, starter match, restart and saved-match preservation passed'+(offline?' offline':'')+'.');
 }
 assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
