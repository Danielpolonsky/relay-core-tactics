// Sample composited pixels, including canvas labels, SVG masks and overlays.
// A valid mask path alone doesn't establish that the target is actually visible.
process.env.RELAY_TEST_LOCAL_ROUTE='1'
const assert=require('node:assert/strict')
const path=require('node:path')
const {playwright,browserLaunchOptions,artifacts}=require('./browser-runtime.cjs')
const {PNG}=require('playwright-core/lib/utilsBundle')
function chroma(png,box){
 const {data,width,height}=png
 const {x,y,width:w,height:h}=box
 // Skip the rim where a nearby cutout, rounding or shadow may overlap.
 let sum=0,n=0
 for(let j=Math.max(0,Math.ceil(y+.22*h));j<Math.min(height,y+.78*h);j++){
  for(let i=Math.max(0,Math.ceil(x+.20*w));i<Math.min(width,x+.8*w);i++){
   const k=4*(j*width+i),r=data[k],g=data[k+1],b=data[k+2]
   sum+=Math.max(r,g,b)-Math.min(r,g,b)
   n++
  }
 }
 assert.ok(n>40,'sample outside the viewport '+JSON.stringify(box))
 return Math.round(sum/n)
}
async function check(browser,width,height,motion){
 const ctx=await browser.newContext({viewport:{width,height},hasTouch:true,isMobile:width<600,deviceScaleFactor:1,serviceWorkers:'block',reducedMotion:motion})
 const errors=[]
 const origin='http://127.0.0.1:4173'
 await ctx.route(url=>url.origin!==origin,route=>{errors.push('unexpected request '+route.request().url());return route.abort()})
 const p=await ctx.newPage()
 p.setDefaultTimeout(35000)
 p.on('pageerror',err=>errors.push(err.message))
 const wait=selector=>p.locator(selector).first().waitFor()
 const tap=selector=>p.locator(selector).first().tap()
 const next=()=>tap('#ferry-guide .fg-actions button:last-child')
 const dismiss=async()=>{
  await tap('#ferry-guide [data-fg-close]')
  await p.locator('#ferry-guide').waitFor({state:'detached'})
 }
 async function sample(label,lit,grey){
  const keys=[...lit,...grey]
  for(const s of keys)await wait(s)
  await p.evaluate(()=>document.fonts.ready)
  await p.waitForTimeout(420)
  if(await p.locator('#ferry-guide').count()){
   const title=await p.locator('#ferry-guide .fg-head').innerText()
   assert.doesNotMatch(title,/\d+\s*\/\s*\d+/)
  }
  const boxes=await p.evaluate(keys=>keys.map(s=>{
   const el=Array.from(document.querySelectorAll(s)).find(e=>e.getClientRects().length)
   return el.getBoundingClientRect().toJSON()
  }),keys)
  const png=PNG.sync.read(await p.screenshot({path:path.join(artifacts,'focus-'+width+'-'+motion+'-'+label+'.png')}))
  const colors=boxes.map(box=>chroma(png,box))
  console.log(width,motion,label,'lit',colors.slice(0,lit.length),'grey',colors.slice(lit.length))
  keys.forEach((s,i)=>{
   const on=i<lit.length
   if(on?colors[i]<14:colors[i]>9)errors.push(label+' '+s+' should be '+(on?'in color':'grey')+', chroma '+colors[i])
  })
 }
 try{
  await p.goto(origin+'/',{waitUntil:'domcontentloaded'})
  await tap('#first-tutorial-skip')
  await wait('#ferry-guide[data-guide=home]')
  const battle='#battle',campaign='#campaign-trail',decks='[data-home-tab=decks]',settings='.art-settings summary'
  const targets=[battle,campaign,decks,settings]
  for(const [index,el] of targets.entries()){
   if(index)await next()
   await sample('home-'+index,[el],targets.filter(other=>other!==el))
  }
  await dismiss()
  await sample('home-dismiss',[battle,campaign,decks],[])
  await tap(decks)
  await wait('#ferry-guide[data-guide=decks]')
  const strip='.dc-deck-strip',tabs='.dc-tabs'
  // On this step the coloured prompt itself covers most of the inactive tabs.
  // Check a visible catalogue card beneath it, then the strip on step two.
  await sample('deck',[strip],['.dc-card:nth-of-type(2)'])
  await next()
  await sample('tabs',[tabs],[strip])
  await dismiss()
  await sample('decks-dismiss',[tabs,strip],[])
  // Resume a valid inspection immediately after a hold on Kiro.
  await p.evaluate(()=>{
   localStorage.setItem('relay.first-visit-tutorial.v1','tutorial')
   localStorage.setItem('relay.school.1:guest:',JSON.stringify({runs:{1:{at:Date.now(),data:{
    v:1,n:1,seed:21,handView:'crew',events:[{type:'next'},{type:'next'},{type:'inspect',id:'S:zip'}]
   }}}}))
  })
  await p.goto(origin+'/?entry=tutorial',{waitUntil:'domcontentloaded'})
  await wait('#ferry-lesson[data-step=health]:not([hidden])')
  const [hp,move,attack,range,shield]=['health','move','attack','range','shield'].map(n=>'.fd-sign [data-part='+n+']')
  await sample('health',[hp,move],[attack,range,shield])
  await tap('#lesson-next')
  await wait('#ferry-lesson[data-step=range]:not([hidden])')
  await sample('range',[attack,range],[hp,move,shield])
  assert.deepEqual(errors,[])
 }finally{await ctx.close()}
}
;(async()=>{
 const browser=await playwright.chromium.launch(browserLaunchOptions())
 try{
  await check(browser,Number(process.argv[2]||390),Number(process.argv[3]||844),process.argv[4]||'reduce')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
