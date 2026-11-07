const {playwright,browserLaunchOptions,artifacts}=require('./browser-runtime.cjs');
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const offline=process.argv.includes('--offline'),url=process.env.RELAY_TEST_URL||'http://127.0.0.1:4173';
(async()=>{
 const browser=await playwright.chromium.launch(browserLaunchOptions()),errors=[];
 try{for(const width of [1365,390,320]){
  const height=width===320?568:width===390?844:950,ctx=await browser.newContext({viewport:{width,height},hasTouch:width<=700,offline}),page=await ctx.newPage();
  page.on('pageerror',e=>errors.push(e.stack));await page.goto(offline?pathToFileURL(path.join(__dirname,'../release/RELAY.html')).href:url);
  async function tap(locator){if(width<=700)await locator.tap();else await locator.click();}
  async function boldKeywords(selector){const styles=await page.locator(selector).evaluateAll(words=>words.map(word=>{const s=getComputedStyle(word);return {text:word.textContent,weight:Number(s.fontWeight),border:s.borderBottomWidth,decoration:s.textDecorationLine};}));assert.ok(styles.length,'Keyword styling is exercised');for(const style of styles){assert.ok(style.weight>=600,'Keywords stay bold: '+style.text);assert.equal(style.border,'0px','Keywords have no dotted border: '+style.text);assert.equal(style.decoration,'none','Keywords have no underline: '+style.text);}}
  async function pop(title){await page.locator('#kw-pop:not([hidden])').waitFor();assert.equal(await page.locator('#kw-pop').getAttribute('role'),'dialog');const box=await page.locator('#kw-pop').boundingBox();assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=width+1&&box.y+box.height<=height+1,'Explanation fits the viewport');if(title)assert.match(await page.locator('#kw-title').innerText(),title);}
  // The home Battle tab has no rules paragraph; the Factions tab's faction text carries the home keywords.
  await page.locator('[data-home-tab="factions"]').click();await page.locator('[data-open-faction="squirrels"]').click();await page.locator('.faction-rules summary').first().click();
  await tap(page.locator('.welcome .faction-body [data-kw]').first());await pop();
  await page.keyboard.press('Escape');assert.equal(await page.locator('#kw-pop').isHidden(),true);assert.equal(await page.locator('.welcome').isVisible(),true);
  await boldKeywords('.welcome .faction-body [data-kw]');await page.locator('[data-home-tab="battle"]').click();
  await page.locator('#learn-tutorial').click();const progress=await page.evaluate(()=>localStorage.getItem('relay.tutorial.v2'));
  await tap(page.locator('#spotlight-prompt [data-kw="general"]').first());await pop(/General/);await page.keyboard.press('Tab');assert.ok(await page.evaluate(()=>!!document.activeElement.closest('#kw-pop')));
  await page.keyboard.press('Escape');assert.equal(await page.locator('#kw-pop').isHidden(),true);assert.equal(await page.locator('#tutorial-guide').isVisible(),true);assert.equal(await page.locator('#exit-tutorial').count(),0,'Escape closes the explanation, not the lesson');
  assert.equal(await page.evaluate(()=>localStorage.getItem('relay.tutorial.v2')),progress);await page.locator('#tutorial-pause').click();await page.locator('#exit-tutorial').click();
  await page.locator('#customize').click();assert.ok(await page.locator('.deck-builder [data-kw="circuit"]').count());await tap(page.locator('.deck-builder [data-kw="circuit"]').first());await pop(/Circuit/);await page.locator('#kw-close').click();
  await page.locator('[data-peek="bastion"]').click();
  await boldKeywords('.crew-inspection .kw[data-kw]');
  const root=page.locator('.signature-box p [data-kw="root"]').first();assert.equal(await root.innerText(),'Root');await root.focus();await page.keyboard.press('Enter');await pop(/Root/);
  assert.match(await page.locator('.kw-pop-body').innerText(),/Jab and nonmoving cards still work/);assert.match(await page.locator('.kw-pop-body').innerText(),/next own turn/);
  await page.screenshot({path:path.join(artifacts,'keywords-bastion-'+width+(offline?'-offline':'')+'.png')});
  await tap(page.locator('#kw-pop [data-kw="cleanse"]').first());await pop(/Cleanse/);await tap(page.locator('#kw-pop [data-kw="frozen"]').first());await pop(/Frozen/);await tap(page.locator('#kw-pop [data-kw="thaw"]').first());await pop(/Thaw/);
  await page.keyboard.press('Escape');assert.equal(await page.locator('#back-builder').isVisible(),true);assert.ok(await page.locator('.signature-box [data-kw="charge"]').count());
  await page.locator('#back-builder').click();await page.locator('[data-peek="sentinel"]').click();await tap(page.locator('.signature-box strong [data-kw="passive_poweredArmor"]'));await pop(/Powered armor/);
  await tap(page.locator('#kw-pop [data-kw="circuit"]').first());await pop(/Circuit/);await tap(page.locator('#kw-pop [data-kw="building_charge_generator"]').first());await pop(/Charge Generator/);
  await page.locator('#kw-close').click();await page.locator('#back-builder').click();await page.locator('#back-setup').click();await page.locator('[data-home-tab="battle"]').click();await page.locator('#quick-play').click();await page.locator('#mode-select').selectOption('local');await page.locator('#start-match').click();
  const saved=await page.evaluate(()=>localStorage.getItem('relay.match.v7'));
  const layout=await page.evaluate(()=>{
   const instruction=document.querySelector('#instruction'),flow=instruction.querySelector('.kw-flow'),text=flow?.getBoundingClientRect(),parent=instruction.getBoundingClientRect();
   return {flowDisplay:flow&&getComputedStyle(flow).display,fits:!text||(text.x>=parent.x&&text.right<=parent.right+1),colors:[...document.querySelectorAll('#objective-text .kw,.hand-sub .kw,#instruction .kw')].every(word=>getComputedStyle(word).color===getComputedStyle(word.parentElement).color)};
  });assert.equal(layout.flowDisplay,'block','Instruction keeps the sentence in one flex item');assert.ok(layout.fits,'Instruction sentence fits beside the portrait');assert.ok(layout.colors,'Keywords inherit readable colors on dark surfaces');
  if(width<=700){await page.locator('[data-plaque="robots"]').first().click();await tap(page.locator('.signature-box [data-kw="charge"]').first());}
  else await tap(page.locator('.faction-meter strong [data-kw="charge"]').first());
  await pop(/Charge/);await page.locator('#kw-close').click();if(width<=700)await page.locator('#modal-root [data-close]').click();
  if(width>700){await page.locator('.crew-card .stat.rng').first().focus();await page.keyboard.press('Enter');await pop(/Range/);await page.keyboard.press('Escape');}
  const handWord=page.locator('.command-card .card-summary [data-kw]').first();if(await handWord.isVisible()){await tap(handWord);await pop();assert.equal(await page.locator('.command-card.active').count(),0,'Reading a keyword does not select its card');await page.locator('#kw-close').click();}
  await page.locator('#help').click();await tap(page.locator('.help-body [data-kw="personal"]').first());await pop(/Personal/);await page.keyboard.press('Escape');assert.equal(await page.locator('#back-game').isVisible(),true);
  await page.locator('[data-help-tab="keywords"]').click();await tap(page.locator('.glossary [data-kw="drive"]').first());await pop(/Drive/);
  await page.screenshot({path:path.join(artifacts,'keywords-'+width+(offline?'-offline':'')+'.png')});await page.locator('#kw-close').click();await page.locator('#back-game').click();
  assert.equal(await page.evaluate(()=>localStorage.getItem('relay.match.v7')),saved);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);await ctx.close();
  console.log(width+'px: Bastion Root explanation, nested frost help, tutorial, workshop, passives, cards, rules, keyboard/touch and unchanged saves passed'+(offline?' offline':'')+'.');
 }assert.deepEqual(errors,[]);}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
