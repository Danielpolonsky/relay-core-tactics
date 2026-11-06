// Layout regressions: real content must fit its surface, and controls must not cover it.
const {playwright,browserLaunchOptions,artifacts}=require('./browser-runtime.cjs');
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const offline=process.argv.includes('--offline');
const url=offline?pathToFileURL(path.resolve(__dirname,'../release/RELAY.html')).href:process.env.RELAY_TEST_URL||'http://127.0.0.1:4173';
(async()=>{
 const browser=await playwright.chromium.launch(browserLaunchOptions()),errors=[];
 const intersects=(a,b)=>a.x<b.x+b.width&&a.x+a.width>b.x&&a.y<b.y+b.height&&a.y+a.height>b.y;
 async function contained(page,selector){
  for(const el of await page.locator(selector).all()){
   const result=await el.evaluate(e=>({text:e.innerText,client:e.clientWidth,scroll:e.scrollWidth}));
   assert.ok(result.scroll<=result.client+2,selector+' overflows: '+JSON.stringify(result));
  }
 }
 async function dialog(page){
  const modal=page.locator('.modal');await modal.waitFor();
  const fit=await modal.evaluate(e=>({client:e.clientWidth,scroll:e.scrollWidth,r:e.getBoundingClientRect().toJSON()}));
  assert.ok(fit.scroll<=fit.client+2,'Dialog has no horizontal scrolling');
  const close=page.locator('.close-modal');
  if(await close.count()){
   const x=await close.boundingBox();
   for(const content of await page.locator('.modal>.eyebrow,.modal>.inspect-row,.modal>h2').all()){
    const box=await content.boundingBox();if(box)assert.ok(!intersects(x,box),'Close button must not cover dialog content');
   }
  }
  await contained(page,'.inspect-row h2,.inspect-row>div');
 }
 try{
  for(const [width,height] of [[320,568],[360,640],[390,844],[768,1024],[844,390],[1365,950]]){
   const ctx=await browser.newContext({viewport:{width,height},isMobile:width<700,hasTouch:width<700,serviceWorkers:'block',offline});
   await ctx.addInitScript(()=>localStorage.setItem('relay.settings.v1',JSON.stringify({motion:false,coach:99})));
   const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.stack));await page.goto(url);await page.locator('.modal.home').waitFor();await page.evaluate(()=>document.fonts.ready);
   if(width<700&&height<=600){
    const stage=await page.locator('.arena-stage').boundingBox();
    for(const portrait of await page.locator('.stage-unit svg,.stage-general svg').all()){const r=await portrait.boundingBox();assert.ok(r.y>=stage.y&&r.y+r.height<=stage.y+stage.height+1,'Home crew artwork stays inside its stage');}
    const last=await page.locator('.home-battle .sb-coasters').boundingBox(),tabs=await page.locator('.home-tabs').boundingBox();assert.ok(last.y+last.height<=tabs.y,'The whole home fits above navigation without scrolling');
    await page.screenshot({path:path.join(artifacts,`ui-home-${width}${offline?'-offline':''}.png`)});
   }
   await page.locator('[data-home-tab="factions"]').click();await page.locator('[data-open-faction="frost"]').click();
   await contained(page,'.faction-text,.crew-grid,.crew-tile');
   // Check the longest crew name and all four factions' inspection headers.
   await page.locator('.crew-tile').filter({hasText:'Permafrost'}).click();await dialog(page);await page.locator('[data-close]').click();
   for(const faction of ['robots','aliens','squirrels','frost']){
    await page.locator(`[data-open-faction="${faction}"]`).click();await page.locator('.faction-panel.'+faction+' .crew-tile').first().click();await dialog(page);await page.locator('[data-close]').click();
   }
   await page.locator('[data-home-tab="battle"]').click();await page.locator('#customize').click();await dialog(page);
   await page.locator('.wb-view').evaluate(e=>e.scrollTop=e.scrollHeight);
   await contained(page,'.wb-slots,.wb-crew-row,.wb-unit,.wb-card,.wb-name,.wb-count,.builder-footer,#save-crew');
   // Card grid: every card keeps a readable width and the footer never covers the last row.
   for(const card of await page.locator('.wb-lib .wb-card').all()){assert.ok((await card.boundingBox()).width>=(width<=360?120:96),'Collection cards stay readable');}
   const lastCard=await page.locator('.wb-lib .wb-card').last().boundingBox(),footer=await page.locator('.builder-footer').boundingBox();assert.ok(lastCard.y+lastCard.height<=footer.y+1,'Footer does not cover the collection');
   await page.locator('.wb-lib [data-card-info]').first().click();const sheet=await page.locator('.wb-sheet-card').boundingBox();assert.ok(sheet.x>=0&&sheet.x+sheet.width<=width+1&&sheet.y>=0&&sheet.y+sheet.height<=height+1,'Card sheet fits the screen');await page.locator('.wb-sheet-close').click();
   await page.screenshot({path:path.join(artifacts,`ui-builder-${width}${offline?'-offline':''}.png`)});await page.locator('[data-close]').click();
   await page.locator('#quick-play').click();await contained(page,'.seg,.seg button,.setup-pair');await page.locator('[data-close]').click();
   await page.locator('[data-open-arena]').click();await dialog(page);await contained(page,'.arena-stop,.arena-stop>div');
   await page.screenshot({path:path.join(artifacts,`ui-arena-${width}${offline?'-offline':''}.png`)});await page.locator('[data-arena-close]').click();
   if(!offline){await page.locator('#play-friend').click();await dialog(page);await contained(page,'.setup-grid,.setup-grid label,.online-join');
    for(const input of await page.locator('#online-name,#online-code').all()){const r=await input.boundingBox();assert.ok(r.x>=0&&r.x+r.width<=width,'Friend inputs fit the viewport');}await page.locator('[data-close]').click();}
   // Start an untimed local match so the bot cannot change the screen during measurements.
   await page.locator('#quick-play').click();await page.locator('[data-seg="mode-select"] [data-val="local"]').click();await page.locator('#start-match').click();
   const slot=await page.locator('#end-turn>span').boundingBox(),arrow=await page.locator('#end-turn>span svg').boundingBox();
   assert.ok(arrow.x>=slot.x&&arrow.y>=slot.y&&arrow.x+arrow.width<=slot.x+slot.width&&arrow.y+arrow.height<=slot.y+slot.height,'Arrow stays inside its dark circle');
   assert.ok(!intersects(await page.locator('#energy').boundingBox(),await page.locator('#end-turn').boundingBox()),'Energy and End turn do not overlap');
   await contained(page,'#energy,.card-name,.card-chips,.topbar');
   const banner=await page.locator('#turn-banner').boundingBox();assert.ok(banner.x>=0&&banner.x+banner.width<=width+1,'Turn banner fits the viewport');
   const unit=page.locator('[id="unit-S:mechanarch"] .unit-hit');await unit.scrollIntoViewIfNeeded();const r=await unit.boundingBox();
   await page.mouse.move(r.x+r.width/2,r.y+r.height/2);await page.mouse.down();await page.locator('.modal').waitFor();await page.mouse.up();await dialog(page);
   await page.screenshot({path:path.join(artifacts,`ui-inspect-${width}${offline?'-offline':''}.png`)});await page.locator('[data-close]').click();
   await page.locator('#menu').click();await dialog(page);await page.locator('#rules-menu').click();await dialog(page);
   if(width<700){
    const overfull=await page.evaluate(()=>{const save=JSON.parse(localStorage.getItem('relay.match.v7'));while(save.state.players.S.hand.length<8)save.state.players.S.hand.push(save.state.players.S.drawPile.shift());return save;});
    await ctx.addInitScript(save=>localStorage.setItem('relay.match.v7',JSON.stringify(save)),overfull);
    await page.reload();await page.locator('#resume').click();await page.locator('#hand-view-toggle').click();assert.equal(await page.locator('.command-card').count(),8);
    const hand=page.locator('.hand'),first=await page.locator('.command-card').first().boundingBox();assert.ok(first.width>=50,'Extra draws retain readable card widths');
    await hand.evaluate(e=>e.scrollLeft=e.scrollWidth);const last=await page.locator('.command-card').last().boundingBox();assert.ok(last.x>=0&&last.x+last.width<=width+1,'Every card in an overfull hand is reachable');
    await contained(page,'.card-name,.card-chips');
   }
   await ctx.close();console.log(`${width}×${height}: inspection, factions, builder, setup, arena, menus, cards and battle controls fit${offline?' offline':''}.`);
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
