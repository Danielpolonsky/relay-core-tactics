// Run after rebuilding release/RELAY.html. Use a new guest profile from disk.
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const assert=require('node:assert/strict')
const {playwright:{chromium},browserLaunchOptions,artifacts}=require('./browser-runtime.cjs')

async function main(){
 const browser=await chromium.launch(browserLaunchOptions())
 try{
  const context=await browser.newContext({offline:true,viewport:{width:1365,height:950}})
  const page=await context.newPage()
  const errors=[],requests=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(r.url().startsWith('http'))requests.push(r.url())})
  await page.addLocatorHandler(page.locator('#ferry-guide:not([hidden]) [data-fg-close]').first(),button=>button.click())
  await page.goto(pathToFileURL(process.argv[2]||path.resolve(__dirname,'../release/RELAY.html')).href)
  await page.locator('#first-tutorial-skip').click()
  await page.locator('#home-more').click()
  await page.locator('#quick-play').click()
  await page.locator('#squad-select').selectOption('assault_bloom_colony')
  await page.locator('#rival-select').selectOption('assault_bramble_pack')
  await page.locator('#start-match').click()
  await page.locator('#end-turn').click()
  await page.waitForFunction(()=>{
   const s=JSON.parse(localStorage.getItem('relay.match.v7'))?.state
   return s?.globalTurn>=3&&s.activeTeam==='S'
  },null,{timeout:45000})
  await page.waitForFunction(()=>document.querySelectorAll('.command-card').length===5)
  await page.evaluate(()=>document.fonts.ready)
  assert.ok(await page.evaluate(()=>[...document.fonts].some(f=>f.status==='loaded')))
  await page.screenshot({path:path.join(artifacts,'offline-desktop.png'),fullPage:true})
  await page.setViewportSize({width:390,height:844})
  await page.screenshot({path:path.join(artifacts,'offline-phone.png'),fullPage:true})
  assert.deepEqual(errors,[])
  assert.deepEqual(requests,[])
  console.log('Standalone passed offline from guest skip through bot turn, five cards, bundled fonts and no HTTP requests')
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
