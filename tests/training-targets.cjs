// Normal-motion regressions. Restore deterministic, legal training checkpoints,
// then tap the live board and check the spotlight in screen coordinates.
const assert=require('node:assert/strict')
const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs')
const content=require('../dist/content.json')
const url='http://127.0.0.1:4173/'
async function main(){
 const E=await import('../dist/engine.js'),T=await import('../dist/training.js')
 E.configureClient(content)
 function checkpoint(n,step){
  const seed=21,events=[]
  let run=T.createTraining(n,seed)
  while(run.step!==step){
   assert(run.step&&events.length<40,'unreachable '+step)
   const {s}=run,{expect,id,actorId,action}=T.current(s,run.step)
   const input=['inspect','next','eye','crew','actions','end'].includes(expect)?{type:expect,...((id||expect==='inspect')?{id:id||'S:volt'}:{})}:
    E.legalActions(s,{mode:expect==='play'?'printed':action||expect,cardId:expect==='play'?id:null,actorId}).find(a=>T.allowed(s,run.step,a))
   assert(input,run.step)
   events.push(input)
   run=T.advance(s,run.step,input)
  }
  return {v:1,n,seed,events,handView:'crew'}
 }
 const browser=await playwright.chromium.launch(browserLaunchOptions())
 const problems=[]
 try{
  const coverage=process.argv.includes('--coverage')
  const width=Number(process.env.VIEW_WIDTH)||390,height=Number(process.env.VIEW_HEIGHT)||844
  const ctx=await browser.newContext({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:coverage?'reduce':'no-preference',serviceWorkers:'block'})
  const page=await ctx.newPage()
  page.setDefaultTimeout(45000)
  page.on('pageerror',err=>problems.push(err.message))
  const wait=step=>page.waitForSelector('#ferry-lesson[data-step="'+step+'"]:not([hidden])')
  async function resume(n,step){
   const data=checkpoint(n,step)
   await page.evaluate(data=>{
    localStorage.setItem('relay.first-visit-tutorial.v1','tutorial')
    localStorage.setItem('relay.school.1:guest:',JSON.stringify({runs:{[data.n]:{at:1,data}}}))
   },data)
   await page.reload({waitUntil:'domcontentloaded'})
   await wait(step)
   await page.evaluate(()=>document.fonts.ready)
  }
  async function check(label,selector,count){
   const result=await page.evaluate(selector=>{
    const veil=document.querySelector('#teach-grey'),scale=veil?veil.width/innerWidth:1
    const alpha=(c,x,y)=>c.getContext('2d').getImageData(Math.round(x*scale),Math.round(y*scale),1,1).data[3]
    // In colour: a hole in the grey, or the unit's own figure painted over it.
    const lit=(x,y)=>!!veil&&getComputedStyle(veil).visibility==='visible'&&getComputedStyle(veil).display!=='none'&&(alpha(veil,x,y)<8||alpha(document.querySelector('#teach-crew'),x,y)>200)
    const panel=document.querySelector('#ferry-lesson section').getBoundingClientRect()
    return Array.from(document.querySelectorAll(selector),el=>{
     const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2
     if(!r.width||!r.height)return null
     return {inside:lit(x,y),visible:!(panel.left<x&&panel.right>x&&panel.top<y&&panel.bottom>y)}
    }).filter(Boolean)
   },selector)
   console.log(label,result)
   if(result.length!==count||result.some(hit=>!hit.inside||!hit.visible))problems.push(label)
  }
  await page.goto(url,{waitUntil:'domcontentloaded'})
  await page.waitForSelector('#first-tutorial-start')
  if(coverage){
   for(const [n,step,selector] of [
    [1,'kiro','[id="unit-N:matriarch"] .unit-hit'],
    [1,'approach','[id="unit-N:matriarch"] .unit-hit'],
    [2,'crewLives','.fc-detail-portrait'],
    [2,'timing','.fc-detail-portrait'],
    [3,'reach','[id="unit-N:wintermere"] .unit-hit,#threat-toggle'],
    [3,'threats','[id="unit-N:wintermere"] .unit-hit,#threat-toggle'],
    [3,'gestures','#hand-view-toggle,[data-basic=step],[data-basic=jab],#end-turn,#hand,#return-status']
   ]){
    await resume(n,step)
    await page.locator(selector).first().waitFor()
    await page.waitForTimeout(550)
    const report=await page.evaluate(selector=>{
     const panel=document.querySelector('#ferry-lesson section').getBoundingClientRect()
     const bounds=r=>[Math.round(r.top),Math.round(r.bottom)]
     const protectedAreas=Array.from(document.querySelectorAll(selector),e=>e.getBoundingClientRect()).filter(r=>r.width&&r.height)
     return {panel:bounds(panel),protected:protectedAreas.map(bounds),overlap:protectedAreas.some(r=>
      Math.min(r.right,panel.right)>Math.max(r.left,panel.left)&&Math.min(r.bottom,panel.bottom)>Math.max(r.top,panel.top))}
    },selector)
    console.log(width,height,step,report)
    if(report.overlap||!report.protected.length)problems.push(step)
   }
   assert.deepEqual(problems,[])
   return
  }
  await resume(1,'energy')
  await check('lit lanterns','.f-lamp.burning',2)
  await page.tap('#lesson-next')
  await wait('approach')
  const kiro='[id="unit-S:zip"] .unit-hit'
  await page.tap(kiro)
  await page.locator('[data-hex].available').first().tap()
  await wait('covered')
  await page.waitForFunction(()=>!document.getElementById('unit-S:zip').getAnimations().some(a=>a.playState==='running'&&Number.isFinite(a.effect.getComputedTiming().endTime)))
  await page.waitForTimeout(750)
  await check('Kiro after movement',kiro,1)
  await resume(3,'cold')
  await page.waitForSelector('.fd-live .fc-notes')
  assert.match(await page.locator('.fd-live .fc-notes').innerText(),/Frozen/i)
  await check('Frozen status','.fd-live .fc-notes',1)
  assert.deepEqual(problems,[])
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
