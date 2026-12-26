const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
process.env.RELAY_TEST_LOCAL_ROUTE='1';const {playwright,browserLaunchOptions}=require('../../tests/browser-runtime.cjs')
const out=path.resolve(__dirname,'../../artifacts/studio')
fs.mkdirSync(out,{recursive:true})
;(async()=>{
 process.env.RELAY_TEST_LOCAL_ROUTE='1';const browser=await playwright.chromium.launch(process.env.RELAY_BROWSER_EXE?{executablePath:process.env.RELAY_BROWSER_EXE}:browserLaunchOptions())
 try {
  for(const [width,height] of [[375,667],[393,852],[430,932],[1366,820]]){
   const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,hasTouch:width<600,isMobile:width<600,serviceWorkers:'block',reducedMotion:'reduce'})
   const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message))
   await page.goto('http://127.0.0.1:4173/?board-test=1')
   await page.waitForFunction(()=>document.body.innerText.includes('Mechanarch')||document.querySelector('#hand [aria-label]'))
   await page.locator('[data-deploy-pick]').first().waitFor({state:'visible',timeout:10000})
   await page.evaluate(()=>document.fonts.ready);await page.waitForFunction(()=>[...document.images].filter(im=>im.getBoundingClientRect().height>0).every(im=>im.complete))
   for(const view of ['crew','actions']){
    if(view==='actions')await page.locator('#hand-view-toggle').click()
    for(const id of ['board',view==='crew'?'return-status':'hand','end-turn']){
     let b=await page.locator('#'+id).boundingBox()
     assert(b&&b.width>0&&b.height>0&&b.y>=-1&&b.y+b.height<=height+1,id+' is outside viewport '+width)
    }
    await page.screenshot({path:path.join(out,width+'-'+view+'.png'),animations:'disabled'})
   }
   assert.deepEqual(errors,[]);console.log('PASS',width,height);await ctx.close()
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
