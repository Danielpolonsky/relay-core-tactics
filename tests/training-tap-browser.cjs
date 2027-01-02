// A lesson layout can run after the crew has painted in the same frame.
// Sample the composited highlight after animation callbacks, not just after settling.
const assert=require('node:assert/strict')
const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs')
const url=process.env.RELAY_TEST_URL||'http://127.0.0.1:4173/'
;(async()=>{
 const browser=await playwright.chromium.launch({...browserLaunchOptions(),args:['--enable-unsafe-swiftshader']})
 try{
  const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block',reducedMotion:'no-preference'})
  const page=await ctx.newPage(),errors=[]
  page.setDefaultTimeout(45000)
  page.on('pageerror',e=>errors.push(e.message))
  // The older lesson, still resumable from a saved place.
  await page.addInitScript(()=>{if(!localStorage.getItem('relay.school.1:guest:'))localStorage.setItem('relay.school.1:guest:',JSON.stringify({seen:['path:start'],runs:{1:{at:1,data:{v:3,n:1,seed:21,events:[]}}}}))})
  await page.goto(url,{waitUntil:'domcontentloaded'})
  await page.tap('#battle')
  await page.tap('#lesson-next')
  await page.waitForSelector('#ferry-lesson[data-step="move"]')
  const id='unit-S:zip'
  await page.waitForFunction(id=>{
   const detail={}
   document.dispatchEvent(new CustomEvent('relay-crew-report',{detail}))
   return detail.report?.painted?.['S:zip']?.clip==='idle'&&document.getElementById(id).classList.contains('crew-live')
  },id)
  const point=await page.evaluate(id=>{
   const token=document.getElementById(id),hit=token.querySelector('.unit-hit'),crew=document.getElementById('teach-crew')
   const {x,y,width,height}=hit.getBoundingClientRect(),cx=x+width/2,cy=y+height/2
   function ink(){
    const pixels=crew.getContext('2d').getImageData(cx-14,cy-35,28,32).data
    let n=0
    for(let i=3;i<pixels.length;i+=4)if(pixels[i]>120)n++
    return n
   }
   window.tapFrames=[ink()]
   token.addEventListener('click',()=>{
    const channel=new MessageChannel()
    const sample=()=>requestAnimationFrame(()=>channel.port2.postMessage(0))
    channel.port1.onmessage=()=>{
     tapFrames.push(ink())
     if(tapFrames.length<11)sample()
     else{channel.port1.close();channel.port2.close()}
    }
    sample()
   },{once:true})
   return [cx,cy]
  },id)
  await page.touchscreen.tap(...point)
  await page.waitForSelector('[data-hex].available')
  await page.waitForFunction(()=>tapFrames.length===11)
  const frames=await page.evaluate(()=>tapFrames)
  console.log('Highlighted pixels before selection and in the next ten frames:',frames.join(', '))
  assert(frames.every(n=>n>0),'Kiro lost his highlight during selection')
  await page.locator('[data-hex].available').first().tap()
  await page.waitForSelector('#ferry-lesson[data-step="hit"]')
  assert.deepEqual(errors,[])
  console.log('PASS First Battle selection and movement')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
