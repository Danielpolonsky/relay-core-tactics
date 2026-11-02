const {playwright,browserLaunchOptions,artifacts}=require('./browser-runtime.cjs');
const {assertOwnArmyBelow,assertOppositeBoards}=require('./friend-view.cjs');
const assert=require('node:assert/strict'),path=require('node:path');
const url=process.env.RELAY_TEST_URL||'http://127.0.0.1:4173';
(async()=>{
 const browser=await playwright.chromium.launch(browserLaunchOptions()),errors=[];
 try{
  const hostContext=await browser.newContext({viewport:{width:390,height:844},hasTouch:true}),guestContext=await browser.newContext({viewport:{width:1365,height:950}});
  const host=await hostContext.newPage(),guest=await guestContext.newPage();
  for(const page of [host,guest])page.on('pageerror',e=>errors.push(e.message));
  await host.goto(url);
  for(const width of [320,390]){
   await host.setViewportSize({width,height:width===320?568:844});
   await host.locator('#play-friend').waitFor();
   const box=await host.locator('#play-friend').boundingBox();assert.ok(box.x>=0&&box.x+box.width<=width,'Friend entry fits the phone');
   const tabs=await host.locator('.home-tabs').boundingBox();assert.ok(box.y+box.height<=tabs.y,'Friend button stays fully above navigation');
   await host.screenshot({path:path.join(artifacts,'friend-home-'+width+'.png'),fullPage:true});
  }
  await host.locator('#play-friend').click();
  await host.locator('[data-close]').click();await host.locator('#quick-play').click();await host.locator('#start-match').click();
  const soloSave=await host.evaluate(()=>localStorage.getItem('relay.match.v7'));assert.ok(soloSave);
  await host.locator('#menu').click();await host.locator('#new-match').click();await host.locator('#continue-new').click();
  await host.locator('#setup-friend').click();await host.locator('#online-name').fill('Phone host');await host.locator('#online-objective').selectOption('heist');
  assert.equal(await host.locator('#online-name').inputValue(),'Phone host');
  await host.locator('#online-create').click();await host.locator('#online-invite').waitFor();
  const code=(await host.locator('.room-code').innerText()).replace('Room ','');assert.match(code,/^[A-F0-9]{4}(-[A-F0-9]{4}){3}$/);
  await host.screenshot({path:path.join(artifacts,'friend-room-phone.png'),fullPage:true});
  await guest.goto(url);await guest.locator('#play-friend').click();await guest.locator('#online-code').fill('bad code');await guest.locator('#online-join').click();await guest.locator('#online-error').filter({hasText:'valid invite'}).waitFor();
  await guest.locator('#online-code').fill(code.toLowerCase());await guest.locator('#online-join').click();await guest.locator('#online-ready').click();
  await host.waitForFunction(()=>!document.querySelector('#online-start').disabled);await host.locator('#online-start').click();
  for(const page of [host,guest]){await page.locator('#online-bar').waitFor();assert.equal(await page.locator('.command-card').count(),5);assert.equal(await page.locator('[data-crew]').count(),3);}
  for(const page of [host,guest])await assertOwnArmyBelow(page,{initial:true});await assertOppositeBoards(host,guest);
  await guest.reload();await guest.locator('#play-friend').click();await guest.locator('#online-resume').click();await guest.locator('#online-bar').waitFor();await assertOwnArmyBelow(guest,{initial:true});await assertOppositeBoards(host,guest);
  await host.locator('#menu').click();await host.locator('#online-home').click();await host.locator('#play-friend').click();await host.locator('#online-resume').click();await host.locator('#online-bar').waitFor();
  assert.equal(await host.evaluate(()=>localStorage.getItem('relay.match.v7')),soloSave,'Online play preserves the solo save');
  assert.deepEqual(errors,[]);
  console.log('Friend entry: phone home and setup buttons, close/back, visible code, invalid/lowercase code join, Heist start, reconnect and solo save preservation passed.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});

