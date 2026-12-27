const {playwright,browserLaunchOptions,artifacts}=require('./browser-runtime.cjs');
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const offline=process.argv.includes('--offline'),url=process.env.RELAY_TEST_URL||'http://127.0.0.1:4173';
(async()=>{
 const browser=await playwright.chromium.launch(browserLaunchOptions()),errors=[];
 try{for(const width of [1365,390,320]){
  const height=width===320?568:width===390?844:950,ctx=await browser.newContext({viewport:{width,height},hasTouch:width<=700,offline}),page=await ctx.newPage();
  await ctx.addInitScript(()=>localStorage.setItem('relay.settings.v1',JSON.stringify({motion:false,coach:99,confirmActions:true})));
  page.on('pageerror',e=>errors.push(e.stack));await page.goto(offline?pathToFileURL(path.join(__dirname,'../release/RELAY.html')).href:url);
  async function tap(locator){if(width<=700)await locator.tap();else await locator.click();}
  async function checkKeywords(selector,{book=false}={}){
   const styles=await page.locator(selector).evaluateAll(words=>words.map(word=>{
    const s=getComputedStyle(word);
    return {text:word.textContent,weight:Number(s.fontWeight),color:s.color,body:getComputedStyle(word.parentElement).color,
     border:s.borderBottomWidth,decoration:s.textDecorationLine,tab:word.tabIndex,popup:word.getAttribute('aria-haspopup')};
   }));
   assert.ok(styles.length,'Keyword styling is exercised');
   for(const style of styles){
    // Crew pages inherit their paragraph font and use a distinct ink for interactive terms.
    if(book)assert.notEqual(style.color,style.body,'Crew keywords stand out: '+style.text);
    else assert.ok(style.weight>=600,'Keywords stay bold: '+style.text);
    assert.equal(style.tab,0,style.text);
    assert.equal(style.popup,'dialog',style.text);
    assert.equal(style.border,'0px','Keywords have no dotted border: '+style.text);
    assert.equal(style.decoration,'none','Keywords have no underline: '+style.text);
   }
  }
  async function pop(title){await page.locator('#kw-pop:not([hidden])').waitFor();assert.equal(await page.locator('#kw-pop').getAttribute('role'),'dialog');const box=await page.locator('#kw-pop').boundingBox();assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=width+1&&box.y+box.height<=height+1,'Explanation fits the viewport');if(title)assert.match(await page.locator('#kw-title').innerText(),title);}
  // The home Battle tab has no rules paragraph; the Factions tab's faction text carries the home keywords.
  await page.locator('[data-home-tab="factions"]').click();await page.locator('[data-open-faction="squirrels"]').click();await page.locator('.gallery-help').first().click();
  const guide=page.locator('#ferry-guide:visible'),guideText=await guide.innerText();
  const realmTerm=page.locator('#realm-rules [data-kw]').first();
  await tap(realmTerm);await pop();
  await page.keyboard.press('Escape');assert.equal(await page.locator('#kw-pop').isHidden(),true);assert.equal(await page.locator('.welcome').isVisible(),true);
  assert.equal(await guide.innerText(),guideText);
  assert.ok(await realmTerm.evaluate(el=>el===document.activeElement));
  await checkKeywords('#realm-rules [data-kw]');await page.locator('[data-faction-index]').click();await page.locator('[data-home-tab="battle"]').click();
  const click=async sel=>page.locator(sel).first().click()
  await click('.art-settings summary')
  await click('#learn')
  await click('[data-training="1"]')
  await page.locator('#ferry-lesson[data-step="objective"]').waitFor()
  const progress=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('relay.school.1:guest:')).runs[1])
  const savedLesson=await progress()
  assert.ok(savedLesson?.data)
  await click('#lesson-pause')
  await click('.rp-preferences')
  await click('#training-rules')
  const term=page.locator('.help-body [data-kw="general"]').first()
  if(!await term.isVisible())await click('.help-body details:has([data-kw="general"]) summary')
  await tap(term)
  await pop(/General/)
  await page.keyboard.press('Tab')
  assert.ok(await page.evaluate(()=>!!document.activeElement.closest('#kw-pop')))
  await page.keyboard.press('Escape')
  assert.equal(await page.locator('#kw-pop').isHidden(),true)
  assert.equal(await page.locator('#back-game').isVisible(),true,'Escape closes only the explanation')
  assert.deepEqual(await progress(),savedLesson)
  await click('#back-game')
  await click('#exit-tutorial')
  await page.locator('#quick-play').click();await page.locator('#edit-crew').click();
  await page.locator('[data-tab="neutral"]').click();await tap(page.locator('.wb-lib [data-card-info="cmd_guard"]'));await tap(page.locator('#wb-sheet [data-kw="shield"]').first());await pop(/Shield/);await page.locator('#kw-close').click();await page.locator('.wb-sheet-close').click();
  await page.locator('[data-peek="bastion"]').click();await page.locator('[data-roster-codex]').click();
  await checkKeywords('.crew-inspection .kw[data-kw]',{book:true});
  const armor=page.locator('.crew-inspection .book-entry').filter({hasText:'Armor'}).first();assert.match(await armor.textContent(),/Reduce the first enemy hit each turn by 1\./);
  assert.equal(await page.locator('.crew-inspection .book-entry [data-kw="charge"]').count(),0,'Removed resources have no explanations');
  await page.locator('#back-builder').click();await page.locator('[data-peek="sentinel"]').click();await page.locator('[data-roster-codex]').click();const powered=page.locator('.crew-inspection .book-entry').filter({hasText:'Powered armor'}).first();assert.match(await powered.textContent(),/gain 1 shield/i);
  await tap(powered.locator('[data-kw="circuit"]').first());await pop(/Circuit/);await tap(page.locator('#kw-pop [data-kw="building_charge_generator"]').first());await pop(/Power Generator/);
  await page.locator('#kw-close').click();await page.locator('#back-builder').click();await page.locator('#back-setup').click();await page.locator('[data-seg=mode-select] [data-val=local]').click();await page.locator('#start-match').click();await page.waitForFunction(()=>!document.querySelector('#app').inert);
  const saved=await page.evaluate(()=>localStorage.getItem('relay.match.v7'));
  // H02 puts the faction rules under the general's banner and order
  // keywords on the selected order. Both must preserve the active match.
  await tap(page.locator('#art-south'));
  await page.locator('#modal-root .fx-rules .sb-fold-head').first().click();
  await tap(page.locator('#modal-root .fx-rules [data-kw]:visible').first());await pop();
  await page.locator('#kw-close').click();await page.locator('#modal-root [data-close]').click();
  await tap(page.locator('#general-command'));
  const order=page.locator('#selected-details .selected-card-text');
  await order.waitFor();
  const layout=await order.evaluate(el=>{
   const b=el.getBoundingClientRect(),s=getComputedStyle(el);
   return {readable:parseFloat(s.fontSize)>=12,visible:b.width>100&&b.height>10&&b.left>=0&&b.right<=innerWidth+1&&b.top>=0&&b.bottom<=innerHeight+1,fits:el.scrollWidth<=el.clientWidth+1};
  });
  assert.deepEqual(layout,{readable:true,visible:true,fits:true});
  const word=order.locator('[data-kw="shield"]').first();
  if(width>700){await word.focus();await page.keyboard.press('Enter');}else await tap(word);
  await pop(/Shield/);await page.keyboard.press('Escape');
  assert.equal(await order.isVisible(),true);assert.equal(await page.locator('#hand [aria-pressed=true]').count(),0);
  assert.equal(await page.evaluate(()=>localStorage.getItem('relay.match.v7')),saved);
  await page.locator('#cancel').click();
  await page.locator('#menu').click();await page.locator('.rp-preferences').press('Enter');await page.locator('#rules-menu').click();const personal=page.locator('.help-body [data-kw="personal"]').first();if(!await personal.isVisible())await page.locator('.help-body details:has([data-kw="personal"]) summary').first().click();await tap(personal);await pop(/Personal/);await page.keyboard.press('Escape');assert.equal(await page.locator('#back-game').isVisible(),true);
  await page.locator('[data-help-tab="keywords"]').click();assert.equal(await page.locator('.glossary [data-kw="drive"],.glossary [data-kw="charge"],.glossary [data-kw="evolve"]').count(),0);
  const rootWord=page.locator('.glossary [data-kw="root"]').first();if(!await rootWord.isVisible())await page.locator('.glossary .gl-term:has([data-kw="root"]) .sb-fold-head').first().click();await tap(rootWord);await pop(/Root/);assert.match(await page.locator('.kw-pop-body').innerText(),/Attack and nonmoving cards still work/);
  await tap(page.locator('#kw-pop [data-kw="cleanse"]').first());await pop(/Cleanse/);await tap(page.locator('#kw-pop [data-kw="frozen"]').first());await pop(/Frozen/);await tap(page.locator('#kw-pop [data-kw="thaw"]').first());await pop(/Thaw/);
  await page.screenshot({path:path.join(artifacts,'keywords-'+width+(offline?'-offline':'')+'.png')});await page.locator('#kw-close').click();await page.locator('#back-game').click();
  assert.equal(await page.evaluate(()=>localStorage.getItem('relay.match.v7')),saved);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);await ctx.close();
  console.log(width+'px: Bastion Root explanation, nested frost help, tutorial, workshop, passives, cards, rules, keyboard/touch and unchanged saves passed'+(offline?' offline':'')+'.');
 }assert.deepEqual(errors,[]);}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
