// Exercise real touch targets in a new browser profile, without writing game state.
// RELAY_TEST_LOCAL_ROUTE=1 RELAY_TEST_BROWSER=chrome node tests/onboarding-browser.cjs
const {playwright,browserLaunchOptions,artifacts}=require('./browser-runtime.cjs')
const assert=require('node:assert/strict')
const url='http://127.0.0.1:4173/'
const options={waitUntil:'domcontentloaded',timeout:90000}
const step=name=>'#ferry-lesson[data-step="'+name+'"]:not([hidden])'
const unit=id=>'[id="unit-'+id+'"] .unit-hit'
const move='[data-basic=step]',attack='[data-basic=jab]'
;(async()=>{
 const browser=await playwright.chromium.launch(browserLaunchOptions())
 const context=await browser.newContext({isMobile:true,hasTouch:true,viewport:{width:390,height:844},serviceWorkers:'block',reducedMotion:'reduce'})
 const errors=[]
 context.on('page',page=>page.on('pageerror',e=>errors.push(e.message)))
 const p=await context.newPage()
 const shot=name=>p.screenshot({path:artifacts+'/onboarding-'+name+'.png'})
 const tap=async s=>{await p.locator(s).first().tap();await p.waitForTimeout(160)}
 const pressed=async(s,value)=>assert.equal(await p.locator(s).getAttribute('aria-pressed'),String(value),s)
 const ready=async(page,at)=>{await page.waitForSelector(step(at),{timeout:65000});assert.equal(await page.locator('.home-shell').count(),0)}
 try{
  await p.goto(url,options)
  await p.waitForSelector('#first-tutorial-start')
  await p.keyboard.press('Escape')
  await shot('welcome')
  await tap('#first-tutorial-start');await tap('#lesson-next');await ready(p,'protect')
  const q=await context.newPage()
  await q.goto(url+'?tab=decks',options);await ready(q,'protect')
  await q.tap('#lesson-next');await ready(q,'kiro')
  await p.bringToFront()
  await p.evaluate(()=>window.dispatchEvent(new Event('focus')))
  await ready(p,'kiro');await q.close()
  const r=await p.locator(unit('S:zip')).boundingBox()
  await p.mouse.move(r.x+r.width/2,r.y+r.height/2)
  await p.mouse.down();await p.waitForTimeout(730);await p.mouse.up()
  await ready(p,'health')
  await p.reload(options);await ready(p,'health');await p.waitForSelector('.painted-inspector')
  for(let i=0;i<4;i++)await tap('#lesson-next')
  await ready(p,'approach')
  await tap(unit('S:zip'));await pressed(move,true);await shot('move')
  await p.touchscreen.tap(4,385);await pressed(move,false)
  await tap(move);await pressed(move,true)
  await tap(move);await pressed(move,false)
  await tap(move);await tap('[data-hex]:not(.available)');await pressed(move,false)
  await tap(move);await tap('[data-hex].available');await tap('#lesson-next')
  await ready(p,'strike')
  await tap(attack);await pressed(attack,true);await shot('attack')
  await tap('#threat-toggle');await pressed(attack,false)
  await tap(attack);await tap(unit('N:matriarch'));await ready(p,'spent')
  await p.reload(options);await ready(p,'spent')
  await tap('#lesson-pause');await shot('pause')
  assert.equal(await p.locator('#exit-tutorial').count(),0)
  await tap('#ask-skip-training');await shot('confirm')
  await p.keyboard.press('Escape');await ready(p,'spent')
  await tap('#lesson-pause');await tap('#ask-skip-training');await tap('#skip-training')
  await p.waitForSelector('#battle')
  await p.reload(options);await p.waitForSelector('#battle')
  console.log('PASS new tab, focus, inspect, reload, move, attack, skip and return')
  await tap('#battle');await tap('#play-practice');await tap('#start-match')
  await p.waitForSelector('#app .ferry-card')
  await p.waitForTimeout(3500);await shot('practice')
  await tap('#tokens .unit:not(.rival) .unit-hit');await pressed(move,true)
  await p.touchscreen.tap(4,385);await pressed(move,false)
  await tap(move);await pressed(move,true);await tap('#threat-toggle');await pressed(move,false)
  assert.deepEqual(errors,[])
  console.log('PASS ordinary practice controls')
 }catch(e){
  console.error(errors,e.message.slice(0,700))
  await shot('failure');process.exitCode=1
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
