// Exercise the room and the in-battle rules on a local guest account.
const assert = require('node:assert/strict')
const {playwright, browserLaunchOptions} = require('./browser-runtime.cjs')
const {localServices} = require('./ferry-journey.cjs')

async function check(browser,services,width,height) {
 const ctx = await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,
  serviceWorkers:'block',reducedMotion:'reduce'})
 try {
  await ctx.route('**/*',services.routeRequest)
  await ctx.addInitScript(()=>{
   localStorage.setItem('relay.first-visit-tutorial.v1','skip')
   localStorage.setItem('relay.school.1:guest:',JSON.stringify({enabled:false,seen:[]}))
  })
  const page = await ctx.newPage()
  page.on('pageerror',e=>services.errors.push(e.message))
  const tap = selector=>page.locator(selector).first().tap()
  await page.goto('https://relay-fixture.test/')
  await tap('#home-more')
  await tap('#play-friend')
  await page.fill('#online-name','Tester')
  assert.equal(await page.locator('label .kw').count(),0)
  await tap('#online-create')
  await page.waitForSelector('#online-invite')
  const link = page.locator('#online-invite')
  assert.ok(new URL(await link.inputValue()).hash.includes('room='))
  assert.ok(await link.evaluate(el=>el.readOnly && el.scrollHeight<=el.clientHeight+1))
  const gaps = await page.locator('.friend-room .inner-paper-scroll').evaluate(scroller=>{
   const code = document.querySelector('.room-code-card')
   const back = document.querySelector('#online-back')
   const values = [0,.5,1].map(fraction=>{
    scroller.scrollTop=(scroller.scrollHeight-scroller.clientHeight)*fraction
    return code.getBoundingClientRect().top-back.getBoundingClientRect().bottom
   })
   scroller.scrollTop=0
   return values
  })
  console.log(width,'room gaps',gaps)
  assert.ok(gaps.every(x=>x>=0))
  await tap('#online-back')
  await tap('#home-more')
  await tap('#quick-play')
  await tap('#start-match')
  await tap('#art-south')
  const sheet=page.locator('.faction-sheet')
  await sheet.waitFor()
  const heading=sheet.locator('.sb-head span').filter({hasText:'Rules'})
  const ink=await heading.evaluate(el=>getComputedStyle(el).webkitTextFillColor)
  const heights=await sheet.locator('.sb-fold-head').evaluateAll(rows=>rows.map(el=>el.getBoundingClientRect().height))
  console.log(width,'heading',ink,'heights',heights)
  assert.equal(ink,'rgb(48, 37, 49)')
  assert.ok(heights.length && heights.every(h=>h>=44))
  assert.equal(await sheet.locator('h2 .kw,h3 .kw').count(),0)
  await tap('.fx-rules .sb-fold-head')
  assert.equal(await page.getAttribute('.fx-rules .sb-fold-head','aria-expanded'),'true')
  await sheet.locator('.sb-fold-body .kw').first().waitFor({state:'attached'})
  assert.deepEqual(services.errors,[])
 } finally { await ctx.close() }
}

async function main(){
 const opts=browserLaunchOptions()
 const browser=await playwright.chromium.launch({...opts,args:[...(opts.args||[]),'--disable-gpu']})
 const services=await localServices()
 try {
  for(const [width,height] of [[320,568],[375,667],[430,932]])await check(browser,services,width,height)
 } finally {await browser.close();services.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
