const {playwright,browserLaunchOptions,artifacts}=require('./browser-runtime.cjs');
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const offline=process.argv.includes('--offline');
const url=offline?pathToFileURL(path.join(__dirname,'../release/RELAY.html')).href:process.env.RELAY_TEST_URL||'http://127.0.0.1:4173';
(async()=>{
 const browser=await playwright.chromium.launch(browserLaunchOptions());
 try{for(const width of [1365,390]){
  const context=await browser.newContext({offline,viewport:{width,height:950},hasTouch:width<700});
  await context.addInitScript(()=>localStorage.setItem('relay.settings.v1',JSON.stringify({motion:false,coach:99})));
  const page=await context.newPage(),errors=[],warnings=[],requests=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='warning')warnings.push(m.text());});
  page.on('request',r=>{if(r.url().startsWith('http'))requests.push(r.url());});
  await page.goto(url);await page.locator('#quick-play').click();
  assert.deepEqual(await page.locator('#difficulty-select option').allTextContents(),['Very Easy','Easy','Normal','Hard','Nightmare']);
  assert.equal(await page.locator('#difficulty-select').inputValue(),'standard');
  await page.locator('#difficulty-select').selectOption('nightmare');assert.match(await page.locator('#difficulty-description').innerText(),/strongest/i);
  await page.locator('#objective-select').selectOption('heist');assert.equal(await page.locator('#difficulty-select').inputValue(),'nightmare');
  await page.locator('#mode-select').selectOption('local');assert.ok(await page.locator('#difficulty-select').isDisabled());assert.ok(await page.locator('#difficulty-description').isHidden());
  await page.locator('#mode-select').selectOption('solo');assert.ok(await page.locator('#difficulty-select').isEnabled());
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.screenshot({path:path.join(artifacts,`bot-setup-${width}${offline?'-offline':''}.png`),fullPage:true});
  // Exercise every profile in both modes through a real worker, including the
  // generated classic worker in the fully offline release.
  for(const objective of ['assault','heist'])for(const difficulty of ['very-easy','easy','standard','hard','nightmare']){
   if(await page.locator('#start-match').count()===0){await page.locator('#menu').click();await page.locator('#new-match').click();if(await page.locator('#continue-new').count())await page.locator('#continue-new').click();}
   if(await page.locator('#objective-select').inputValue()!==objective)await page.locator('#objective-select').selectOption(objective);
   await page.locator('#difficulty-select').selectOption(difficulty);await page.locator('#first-select').selectOption('N');
   await page.locator('#start-match').click();
   await page.waitForFunction(()=>{const s=JSON.parse(localStorage.getItem('relay.match.v7'))?.state;return s?.globalTurn>=2&&s.activeTeam==='S';},null,{timeout:120000});
   const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('relay.match.v7')));
   assert.equal(saved.state.difficulty,difficulty);assert.equal(saved.state.objective,objective);
   assert.ok(saved.state.history.some(a=>a.type!=='end'),'Rival must make a useful opening order');
   assert.equal(await page.locator('.command-card').count(),5);
  }
  assert.deepEqual(errors,[]);assert.deepEqual(warnings.filter(w=>w.includes('Bot ended turn')),[]);
  if(offline)assert.deepEqual(requests,[]);
  await context.close();console.log(`${width}px ${offline?'offline':'hosted'}: five profiles, descriptions, persistence, both objectives, real worker replies and layout passed.`);
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
