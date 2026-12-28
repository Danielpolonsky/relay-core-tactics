const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const out=process.env.RELAY_PRACTICE_OUT||'artifacts';fs.mkdirSync(out,{recursive:true});
const url=process.env.RELAY_TEST_URL||'http://127.0.0.1:4173';
(async()=>{
const launch=browserLaunchOptions(),bin=process.env.CHROMIUM_PATH||(fs.existsSync('/tmp/chromium')?'/tmp/chromium':null);if(bin){delete launch.channel;launch.executablePath=bin;launch.args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--no-zygote'];}
const browser=await playwright.chromium.launch(launch);
try{
for(const [width,height] of [[390,844],[320,568],[1280,800]]){
 const context=await browser.newContext({viewport:{width,height},hasTouch:width<=500,isMobile:width<=500,offline:process.env.RELAY_TEST_LOCAL_ROUTE==='1',serviceWorkers:'block'});
 const page=await context.newPage(),errors=[],warnings=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='warning')warnings.push(m.text())});page.setDefaultTimeout(18000);
 await page.goto(url,{waitUntil:'domcontentloaded'});
 await page.locator('#first-tutorial-skip').click();
 await page.locator('#home-more').click();await page.locator('#quick-play').click({timeout:45000});await page.locator('#setup-ai-opponents').click();
 const profiles=page.locator('[data-ai-profile]');assert.equal(await profiles.count(),20);assert.equal(await page.locator('[data-ai-count]').innerText(),'20 AI rivals');assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await page.screenshot({path:`${out}/ai-roster-${width}.png`});
 for(const f of ['robots','aliens','squirrels','frost']){
  await page.locator(`[data-ai-faction="${f}"]`).click();assert.equal(await profiles.count(),5);assert.equal(await page.locator('[data-ai-count]').innerText(),'5 AI rivals');
  for(let i=0;i<5;i++){
   const to=profiles.nth(i),id=await to.getAttribute('data-ai-profile');await to.click();await page.locator('.ai-profile-ai').waitFor();assert.match(await page.locator('.ai-profile-ai').innerText(),/AI PRACTICE RIVAL/);assert.match(await page.locator('.ai-profile-deck p').innerText(),/14 action cards/);assert.equal(await page.locator('.ai-profile-deck>ul li').count(),5);assert.ok(await page.locator('#ai-challenge').isVisible());await page.locator('.ai-profile-deck summary').click();const counts=await page.locator('.ai-profile-spells li b').allTextContents();assert.equal(counts.reduce((sum,v)=>sum+Number(v.replace('×','')),0),14);
   await page.keyboard.press('Escape');assert.equal(await page.locator(`[data-ai-profile="${id}"]`).count(),1);
  }
 }
 await page.locator('[data-ai-faction="all"]').click();await page.locator('[data-ai-profile="relay-smith"]').click();await page.screenshot({path:`${out}/ai-profile-${width}.png`});
 await page.locator('#ai-rival-back').click();await page.locator('#ai-rival-back').click();await page.locator('[data-choice-group=objective-select][data-val=heist]').click();await page.locator('#setup-ai-opponents').click();await page.locator('[data-ai-profile="copper-rush"]').click();assert.equal(await page.locator('.ai-profile-deck>ul li').count(),3);
 if(width===390){
  await page.locator('#ai-rival-back').click();await page.locator('#ai-rival-back').click();await page.locator('[data-choice-group=objective-select][data-val=assault]').click();await page.locator('[data-choice-group=first-select][data-val=N]').click();await page.locator('#setup-ai-opponents').click();await page.locator('[data-ai-profile="patch-pilot"]').click();await page.locator('#ai-challenge').click();await page.waitForFunction(()=>{const v=JSON.parse(localStorage.getItem('relay.match.v7')||'null');return v?.state?.activeTeam==='S'&&v.state.globalTurn>=2;},null,{timeout:120000});
  let save=await page.evaluate(()=>JSON.parse(localStorage.getItem('relay.match.v7')));assert.equal(save.state.botOpponentId,'patch-pilot');assert.equal(save.initial.botOpponentId,'patch-pilot');assert.equal(save.state.difficulty,'very-easy');assert.ok(save.state.history.some(a=>a.type!=='end'));assert.equal(await page.locator('#north-name').innerText(),'PatchPilot · AI');await page.screenshot({path:path.join(out,'ai-battle-390.png')});
  await page.reload({waitUntil:'domcontentloaded'});await page.locator('#battle.menu-resume').click();await page.waitForFunction(()=>document.querySelector('#north-name').textContent.includes('PatchPilot'));assert.equal(await page.locator('#north-name').innerText(),'PatchPilot · AI');
  await page.locator('#menu').click();await page.locator('#concede').click();await page.locator('#confirm-concede').click();await page.locator('#rematch').waitFor();
  const actualRecord=await page.evaluate(()=>JSON.parse(localStorage.getItem('relay.practice-bot-record.v1')));
  assert.deepEqual(actualRecord.results,[{id:'patch-pilot',result:'lost'}]);await page.locator('#result-home').click();await page.locator('#home-more').click();await page.locator('#quick-play').click();await page.locator('#setup-ai-opponents').click();await page.locator('[data-ai-profile="patch-pilot"]').click();assert.match(await page.locator('.ai-profile-record p').innerText(),/0 wins · 0 draws · 1 loss/);
  await page.locator('#ai-rival-back').click();await page.locator('#ai-rival-back').click();await page.locator('.setup-shell [data-close]').click();await page.locator('details.art-settings summary').click();await page.locator('#home-ai-opponents').click();assert.equal(await page.locator('[data-ai-profile]').count(),20);
 }
 assert.deepEqual(errors,[]);assert.deepEqual(warnings.filter(w=>w.includes('Bot ended turn')),[]);console.log(width+'×'+height+': all 20 profiles / four filters / legal full decks / responsive controls'+(width===390?' / real worker AI opening / saved rival identity':'')+' passed.');await context.close();
}
}finally{await browser.close();}
})().catch(err=>{console.error(err);process.exit(1)});
