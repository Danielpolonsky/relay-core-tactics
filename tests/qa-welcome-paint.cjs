// Exercise the actual first screen. A valid accessibility tree and a successful
// tap can coexist with missing paint on composited layers.
process.env.RELAY_TEST_LOCAL_ROUTE='1'
const {playwright,browserLaunchOptions,artifacts}=require('./browser-runtime.cjs')
const assert=require('node:assert/strict')
const path=require('node:path')
const origin='http://127.0.0.1:4173'
async function sample(page,label){
 const selectors=['#welcome-portal-title','#welcome-portal-description','#first-tutorial-start','#first-tutorial-skip']
 const rects=await page.evaluate(list=>list.map(s=>{
  const el=document.querySelector(s)
  const {left,top,width,height}=el.getBoundingClientRect()
  const hit=el.contains(document.elementFromPoint(left+width/2,top+height/2))
  return {x:Math.round(left),y:Math.round(top),w:Math.round(width),h:Math.round(height),hit}
 }),selectors)
 const bytes=await page.screenshot({path:path.join(artifacts,'welcome-'+label+'.png'),scale:'css'})
 const stats=await page.evaluate(async({data,rects})=>{
  const img=await createImageBitmap(new Blob([Uint8Array.from(atob(data),c=>c.charCodeAt(0))],{type:'image/png'}))
  const surface=document.createElement('canvas')
  surface.width=img.width
  surface.height=img.height
  const ctx=surface.getContext('2d',{willReadFrequently:true})
  ctx.drawImage(img,0,0)
  img.close()
  return rects.map(({x,y,w,h,hit})=>{
   const rgba=ctx.getImageData(x,y,w,h).data
   let cream=0,red=0
   for(let i=0;i<rgba.length;i+=4){
    const r=rgba[i],g=rgba[i+1],b=rgba[i+2]
    if(r>205&&g>187&&b>145)cream++
    if(r>135&&g<120&&b<92&&r>1.5*g)red++
   }
   return {y,h,hit,cream,red}
  })
 },{data:bytes.toString('base64'),rects})
 console.log(label,JSON.stringify(stats))
 const failures=[]
 stats.forEach(({y,h,hit,cream,red},i)=>{
  if(y<0||y+h>page.viewportSize().height)failures.push(selectors[i]+' clipped')
  if(cream<60)failures.push(selectors[i]+' missing text')
  if(i===2&&red<1000)failures.push('missing Start banner')
  if(i>=2&&!hit)failures.push(selectors[i]+' obstructed')
 })
 return failures
}
async function main(){
 const software=process.argv.includes('--software')
 const width=Number(process.env.VIEW_WIDTH)||390,height=Number(process.env.VIEW_HEIGHT)||844
 const browser=await playwright.chromium.launch({...browserLaunchOptions(),args:software?['--use-angle=swiftshader']:[]})
 try{
  const ctx=await browser.newContext({viewport:{width,height},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block'})
  const errors=[]
  await ctx.route(url=>url.origin!==origin,route=>{errors.push('external load');return route.abort()})
  const page=await ctx.newPage()
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(origin+'/',{waitUntil:'domcontentloaded'})
  await page.waitForSelector('#first-tutorial-start')
  await page.evaluate(()=>document.fonts.ready)
  await page.waitForTimeout(600)
  const label=width+(software?'-software':'-normal')
  const first=await sample(page,label)
  if(first.length){
   await page.waitForTimeout(2200)
   console.log('second paint',await sample(page,label+'-later'))
  }
  await page.tap('#first-tutorial-start')
  await page.waitForSelector('#ferry-lesson[data-step=objective]:not([hidden])')
  assert.deepEqual([...errors,...first],[])
 }finally{await browser.close()}
}
main().catch(err=>{console.error(err);process.exitCode=1})
