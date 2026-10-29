const {playwright,browserLaunchOptions,artifacts}=require('./browser-runtime.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const offline=process.argv.includes('--offline'),url=process.env.RELAY_TEST_URL||'http://127.0.0.1:4173';
(async()=>{
 const browser=await playwright.chromium.launch(browserLaunchOptions()),errors=[];
 try{for(const width of [1365,390,320]){
  const ctx=await browser.newContext({viewport:{width,height:width===320?568:width===390?844:950},offline}),page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.stack));
  await page.goto(offline?pathToFileURL(path.join(__dirname,'../release/RELAY.html')).href:url);
  async function pop(key){await page.locator('#kw-pop:not([hidden])').waitFor();assert.equal(await page.locator('#kw-pop').getAttribute('role'),'dialog');const box=await page.locator('#kw-pop').boundingBox();assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=width+1&&box.y+box.height<=(width===320?568:width===390?844:950)+1);if(key)assert.match(await page.locator('#kw-title').innerText(),key);}
  await page.locator('.welcome .intro [data-kw="move"]').click();await pop(/Move/);
  await page.locator('#kw-pop [data-kw="energy"]').first().click();await pop(/Energy/);
  await page.keyboard.press('Escape');assert.equal(await page.locator('#kw-pop').isHidden(),true);assert.equal(await page.locator('.welcome').isVisible(),true);
  await page.locator('#learn-tutorial').click();await page.locator('#start-tutorial').click();
  const progress=()=>page.evaluate(()=>localStorage.getItem('relay.tutorial.v1'));
  const before=await progress();
  if(await page.locator('#tutorial-guide .tutorial-task [data-kw="hex"]').isHidden())await page.locator('#tutorial-fold').click();
  await page.locator('#tutorial-guide .tutorial-task [data-kw="hex"]').click();await pop(/Hex/);assert.equal(await progress(),before);
  await page.locator('#kw-close').click();assert.equal(await page.locator('#confirm').isHidden(),true);
  // Disabled training cards still expose their rules without selecting an order.
  const shield=page.locator('[data-card] .card-summary [data-kw="shield"]').first();
  if(await shield.isVisible()){await shield.click();await pop(/Shield/);await page.locator('#kw-close').click();assert.equal(await progress(),before);}
  await page.locator('#tutorial-pause').click();await page.locator('#exit-tutorial').click();
  await page.locator('#customize').click();
  assert.ok(await page.locator('.deck-builder [data-kw="circuit"]').count());
  await page.locator('.deck-builder [data-kw="circuit"]').first().click();await pop(/Circuit/);assert.equal(await page.locator('#save-crew').count(),1);
  await page.locator('#kw-close').click();await page.locator('[data-peek="sentinel"]').click();
  await page.locator('.signature-box strong [data-kw="passive_poweredArmor"]').click();await pop(/Powered armor/);
  await page.locator('#kw-pop [data-kw="circuit"]').first().click();await pop(/Circuit/);
  await page.locator('#kw-pop [data-kw="building_charge_generator"]').first().click();await pop(/Charge Generator/);
  await page.keyboard.press('Escape');assert.equal(await page.locator('#back-builder').isVisible(),true);
  await page.locator('#back-builder').click();await page.locator('#back-setup').click();await page.locator('#mode-select').selectOption('local');await page.locator('#start-match').click();
  const savedBefore=await page.evaluate(()=>localStorage.getItem('relay.match.v7'));
  if(width<=700){await page.locator('[data-plaque="robots"]').first().click();await page.locator('.signature-box [data-kw="charge"]').first().click();}
  else await page.locator('.faction-meter strong [data-kw="charge"]').first().click();
  await pop(/Charge/);await page.locator('#kw-close').click();if(width<=700)await page.locator('#modal-root [data-close]').click();
  if(width>700){await page.locator('.crew-card .stat.rng').first().focus();await page.keyboard.press('Enter');await pop(/Range/);await page.keyboard.press('Escape');}
  await page.locator('#help').click();assert.ok(await page.locator('.help-body [data-kw="energy"]').count());
  await page.locator('.help-body [data-kw="personal"]').first().click();await pop(/Personal/);await page.keyboard.press('Escape');assert.equal(await page.locator('#back-game').isVisible(),true);
  await page.locator('[data-help-tab="keywords"]').click();await page.locator('.glossary [data-kw="drive"]').first().click();await pop(/Drive/);
  await page.screenshot({path:path.join(artifacts,'keywords-'+width+(offline?'-offline':'')+'.png')});await page.locator('#kw-close').click();await page.locator('#back-game').click();
  assert.equal(await page.evaluate(()=>localStorage.getItem('relay.match.v7')),savedBefore);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await ctx.close();console.log(width+'px: keywords across welcome, tutorial, cards, workshop, passives, meters, stats and rules; nested help, keyboard/close, viewport fit and unchanged saves passed'+(offline?' offline':'')+'.');
 }assert.deepEqual(errors,[]);}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
