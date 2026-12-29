// Open the private local bundle at the normal test origin. No account traffic.
process.env.RELAY_TEST_LOCAL_ROUTE='1'
const {playwright:{chromium},browserLaunchOptions}=require('./browser-runtime.cjs')
const assert=require('node:assert/strict')
async function check(browser,width,height){
 const touch=width<900
 const context=await browser.newContext({viewport:{width,height},isMobile:touch,hasTouch:touch,serviceWorkers:'block',reducedMotion:width===375?'no-preference':'reduce'})
 try{
  await context.addInitScript(()=>{
   localStorage.setItem('relay.first-visit-tutorial.v1','skip')
   localStorage.setItem('relay.school.1:guest:',JSON.stringify({enabled:false,seen:[]}))
   if(!localStorage.getItem('relay.settings.v1'))localStorage.setItem('relay.settings.v1',JSON.stringify({sound:false,music:false,coach:99,motion:true,contrast:false}))
  })
  await context.route(url=>url.origin!=='http://127.0.0.1:4173',route=>route.abort())
  const page=await context.newPage(),errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  const key=k=>page.keyboard.press(k)
  const press=async selector=>touch?page.tap(selector):page.click(selector)
  const active=async selector=>assert(await page.locator(selector).evaluate(e=>document.activeElement===e),'expected focus on '+selector)
  const gear='.art-settings summary',close='.log-dismiss',last='.home-privacy-link'
  async function checkVersion(){
   const tag=page.locator('.log-settings .relay-version')
   assert.equal(await tag.innerText(),'v'+require('../package.json').version)
   const box=await tag.boundingBox()
   assert(box&&box.y>=0&&box.y+box.height<=height&&box.x>=0&&box.x+box.width<=width,'version must be visible on open')
  }
  await page.goto('http://127.0.0.1:4173/')
  if(width>height&&height<520){
   await press('#rotate-continue')
   await press(gear)
   await page.evaluate(()=>document.fonts.ready)
   await checkVersion()
   const metrics=await page.locator('.log-settings').evaluate(panel=>{
    const title=new Range()
    title.selectNodeContents(panel.querySelector('.log-cap h2'))
    const close=panel.querySelector('.log-dismiss').getBoundingClientRect()
    const bounds=panel.getBoundingClientRect()
    return {gap:close.left-title.getBoundingClientRect().right,top:bounds.top,bottom:bounds.bottom}
   })
   assert(metrics.gap>0,'Settings heading overlaps close button')
   assert(metrics.top>=0&&metrics.bottom<=height+1,'Settings extends past viewport')
   await page.locator(last).scrollIntoViewIfNeeded()
   await page.locator(last).tap({trial:true,timeout:5000})
   await press(close)
   await active(gear)
   assert.deepEqual(errors,[])
   console.log(width,height,'rotated title, scrolling, privacy and close passed')
   return
  }
  await page.focus('#home-more')
  await key('Enter')
  await active('#campaign-trail')
  await key('Escape')
  await active('#home-more')
  await press(gear)
  await checkVersion()
  await page.focus(last)
  await key('Tab')
  await active(close)
  await key('Shift+Tab')
  await active(last)
  await key('Escape')
  await active(gear)
  assert.equal(await page.locator('.art-settings[open]').count(),0)
  await key('Enter')
  await key('Tab')
  await active(close)
  await press('#secondary-settings-trigger')
  await press('label[for=setting-contrast]')
  await key('Escape')
  await active('#secondary-settings-trigger')
  await press('#home-difficulty')
  await press('[data-diff=hard]')
  await active('#home-difficulty')
  await press(close)
  await active(gear)
  await page.reload()
  await page.waitForSelector('#home-more')
  await press(gear)
  assert.match(await page.locator('#home-difficulty').innerText(),/Hard/)
  await press('#secondary-settings-trigger')
  assert.equal(await page.isChecked('#setting-contrast'),true)
  assert.deepEqual(errors,[])
  console.log(width,height,'More, focus wrap, Escape, preference and difficulty round trips passed')
 }finally{await context.close()}
}
;(async()=>{
 const browser=await chromium.launch(browserLaunchOptions())
 try{for(const size of [[568,320],[844,390],[320,568],[375,667],[390,844],[360,800],[430,932],[768,1024],[1280,800]])await check(browser,...size)}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
