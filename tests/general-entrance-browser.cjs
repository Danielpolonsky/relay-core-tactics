// Hold both animation modules past the old fallback timeout. Observe from
// board creation, including the frames before the lesson becomes interactive.
const assert=require('node:assert/strict')
const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs')
const url=process.env.RELAY_TEST_URL||'http://127.0.0.1:4173/'
const ids=['S:mechanarch','N:matriarch']
async function check(browser,mode){
 const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block',reducedMotion:mode==='reduced'?'reduce':'no-preference'})
 const page=await ctx.newPage(),errors=[],requests=[]
 let release
 const gate=new Promise(resolve=>release=resolve)
 try{
  page.setDefaultTimeout(45000)
  page.on('pageerror',e=>errors.push(e.message))
  await page.route(/\/rigs\/(mechanarch|matriarch)\.js/,async route=>{
   requests.push(route.request().url())
   if(mode==='failed')return route.abort()
   await gate
   return route.fallback()
  })
  await page.addInitScript(ids=>{
   window.entrance=Object.fromEntries(ids.map(id=>[id,[]]))
   function frame(){
    const detail={}
    document.dispatchEvent(new CustomEvent('relay-crew-report',{detail}))
    for(const id of ids){
     const token=document.getElementById('unit-'+id)
     if(!token||!token.getClientRects().length)continue
     const still=token.querySelector('.unit-art .rig-still')
     const art=token.classList.contains('crew-live')?(detail.report?.painted?.[id]?'animated':'old animation'):
      token.classList.contains('crew-soon')?'pending':still?.getAttribute('href')?.startsWith('data:image/webp;base64,')?'current still':'old drawing'
     if(entrance[id].at(-1)!==art)entrance[id].push(art)
    }
    requestAnimationFrame(frame)
   }
   requestAnimationFrame(frame)
  },ids)
  await page.goto(url,{waitUntil:'domcontentloaded'})
  await page.tap('#battle')
  await page.waitForSelector('#ferry-lesson[data-step="goal"]')
  await page.waitForTimeout(2000)
  const start=await page.evaluate(()=>entrance)
  console.log(mode,'while loading',start)
  if(process.env.RELAY_SHOTS)await page.screenshot({path:process.env.RELAY_SHOTS+'/'+mode+'.png'})
  release()
  if(mode==='slow'){
   await page.waitForFunction(ids=>ids.every(id=>entrance[id].at(-1)==='animated'),ids)
   await page.waitForTimeout(700)
  }
  const end=await page.evaluate(()=>entrance)
  console.log(mode,'final',end)
  assert.equal(requests.length,mode==='reduced'?0:2)
  for(const id of ids){
   assert.equal(start[id].at(-1),'current still',id)
   assert.deepEqual(end[id].filter(x=>x!=='pending'),mode==='slow'?['current still','animated']:['current still'],id)
  }
  assert.deepEqual(errors,[])
 }finally{release();await ctx.close()}
}
;(async()=>{
 const browser=await playwright.chromium.launch({...browserLaunchOptions(),args:['--enable-unsafe-swiftshader']})
 try{for(const mode of ['slow','failed','reduced'])await check(browser,mode)}
 finally{await browser.close()}
})()
