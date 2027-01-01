// Local browser regression. Never submit a report or contact an outside site.
const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs')
const {localServices}=require('./ferry-journey.cjs')
const assert=require('node:assert/strict')
const url='https://relay-fixture.test/'
async function run(browser,svc,width,height){
 const ctx=await browser.newContext({viewport:{width,height},hasTouch:true,isMobile:true,deviceScaleFactor:1,serviceWorkers:'block',reducedMotion:'reduce'})
 const errors=[]
 try{
  await ctx.route('**/*',route=>{
   const u=new URL(route.request().url())
   if(['blob:','data:'].includes(u.protocol))return route.continue()
   if(u.origin+'/'!==url||u.pathname==='/api/bug-reports'){errors.push(u.pathname);return route.abort()}
   return svc.routeRequest(route)
  })
  const p=await ctx.newPage()
  p.on('pageerror',e=>errors.push(e.message))
  const tap=async q=>{await p.locator(q).first().tap();await p.waitForTimeout(180)}
  await p.goto(url+'icon.svg')
  await p.evaluate(()=>{
   localStorage.setItem('relay.school.1:guest:',JSON.stringify({enabled:false,seen:['battle:1','training:ready']}))
   localStorage.setItem('relay.first-visit-tutorial.v1','completed')
   localStorage.setItem('relay.settings.v1',JSON.stringify({coach:99,sound:false,music:false,tutorialComplete:true}))
  })
  await p.goto(url,{waitUntil:'domcontentloaded'})
  await p.waitForSelector('#battle',{timeout:60000})
  if(await p.locator('#rotate-continue').isVisible())await tap('#rotate-continue')
  await p.evaluate(()=>{document.querySelector('#update-chip').hidden=false})
  const draft='A private note about the battle picker'
  async function check(label,write=false,prior=''){
   const blocked=await p.evaluate(()=>{
    const items=[...document.querySelectorAll('button,summary,input,a[href],[role=button],[data-hex],.unit-hit')]
     .filter(e=>!e.closest('[inert],[hidden]')&&getComputedStyle(e).visibility!=='hidden'&&getComputedStyle(e).pointerEvents!=='none')
    const out=[]
    for(const id of ['bug-report','update-chip']){
     const el=document.getElementById(id),r=el.getBoundingClientRect()
     if(!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))out.push(id+' unreachable')
     for(const n of items){
      if(n===el)continue
      const s=n.getBoundingClientRect()
      if(Math.min(s.right,r.right)-Math.max(s.left,r.left)>1&&Math.min(s.bottom,r.bottom)-Math.max(s.top,r.top)>1)out.push(id+' over '+(n.id||n.tagName))
     }
    }
    return out
   })
   assert.deepEqual(blocked,[],label+' overlap '+blocked.join(', '))
   await tap('#bug-report')
   assert.equal((await p.innerText('#bug-screen')).split(' · v')[0],label)
   assert.equal(await p.inputValue('#bug-comment'),prior)
   if(write)await p.fill('#bug-comment',draft)
   await tap('#bug-close')
   console.log(width,height,label)
  }
  await tap('#battle');await p.waitForSelector('#play-practice')
  await check('Battle picker',true)
  await check('Battle picker',false,draft)
  await tap('#play-practice');await p.waitForSelector('#start-match')
  await check('Match setup')
  await tap('#start-match')
  await p.waitForSelector('#ff-readings .ff-hp')
  await p.waitForSelector('#battle-entry',{state:'detached'})
  if(await p.locator('#ferry-guide:not([hidden]) [data-fg-close]').isVisible())await tap('#ferry-guide [data-fg-close]')
  const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('relay.match.v7')).state.history)
  const before=await saved()
  await check('Battle')
  await tap('.deploy-card.ready');await p.waitForSelector('[data-hex].available')
  await check('Battle / Deploy')
  await tap('#cancel')
  await tap('#menu');await check('Pause')
  await tap('.rp-options summary');await check('Pause / Settings')
  await tap('[data-rp-close-preferences]');await tap('#concede');await check('Confirm concede')
  await tap('#keep-match')
  assert.deepEqual(await saved(),before)
  assert.deepEqual(errors,[])
 }finally{await ctx.close()}
}
;(async()=>{
 const svc=await localServices()
 const browser=await (process.env.W?playwright.webkit:playwright.chromium).launch(browserLaunchOptions())
 try{
  for(const size of process.argv.slice(2).length?process.argv.slice(2):['320x568','390x669','1024x768'])await run(browser,svc,...size.split('x').map(Number))
  assert.deepEqual(svc.errors,[])
 }finally{await browser.close();svc.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
