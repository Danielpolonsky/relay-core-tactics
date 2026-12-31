// Fresh Campaign guide and the three signed-in pages that share the chest shell.
// All traffic is intercepted by the in-memory account and progression fixture.
const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs')
const assert=require('node:assert/strict')
const {localServices,username,password}=require('./ferry-journey.cjs')
;(async()=>{
 const sv=await localServices(),b=await playwright.chromium.launch(browserLaunchOptions())
 try{
  const c=await b.newContext({viewport:{width:390,height:669},isMobile:true,hasTouch:true,serviceWorkers:'block',deviceScaleFactor:1,reducedMotion:'reduce'})
  await c.route('**/*',sv.routeRequest)
  await c.addInitScript(()=>{localStorage.setItem('relay.first-visit-tutorial.v1','skip');localStorage.setItem('relay.school.1:guest:',JSON.stringify({enabled:false,seen:['battle:1','training:ready']}))})
  const p=await c.newPage(),origin='https://relay-fixture.test/'
  p.setDefaultTimeout(35000)
  p.on('pageerror',e=>sv.errors.push(e.message))
  const closeGuide=async()=>{const d=p.locator('#ferry-guide:not([hidden]) [data-fg-close]').first();if(await d.isVisible())await d.tap()}
  const shot=async tag=>{
   await p.waitForTimeout(1100)
   const overlap=await p.evaluate(()=>{
    const b=document.getElementById('bug-report'),r=b.getBoundingClientRect()
    return [...document.querySelectorAll('button,summary,input,a,[role=button]')]
     .filter(el=>el!==b&&!el.closest('[inert],[hidden]')&&getComputedStyle(el).visibility!=='hidden')
     .filter(el=>{
      const q=el.getBoundingClientRect()
      return q.width&&q.height&&q.left<r.right&&q.right>r.left&&q.top<r.bottom&&q.bottom>r.top
     }).map(el=>el.id||el.className||el.tagName)
   })
   if(process.env.RELAY_SHOTS)await p.screenshot({path:process.env.RELAY_SHOTS+'/signed-'+tag+'.png'})
   await p.tap('#bug-report')
   const source=await p.innerText('#bug-screen')
   console.log(tag,source,'overlap',overlap)
   assert.deepEqual(overlap,[])
   if(tag==='starter')assert.match(source,/Campaign .*starter .*Guide/)
   if(['Chests','Rewards','Achievements'].includes(tag))assert(source.includes(tag))
   await p.tap('#bug-close');await closeGuide()
  }
  await p.goto(origin+'?tab=account',{waitUntil:'domcontentloaded'})
  await p.tap('[data-account-mode=create]')
  await p.fill('#acct-user',username);await p.fill('#acct-pass',password)
  await closeGuide();await p.tap('#account-submit')
  await p.waitForSelector('[data-pick="0"]');await p.waitForSelector('#ferry-guide [data-fg-close]');await shot('starter');await p.tap('[data-pick="0"]')
  await p.tap('[data-confirm]');await p.waitForSelector('[data-rival]');await shot('campaign')
  await p.goto(origin,{waitUntil:'domcontentloaded'});await closeGuide();await p.tap('#home-more');await p.tap('#home-chests')
  await p.waitForSelector('.fp-hub')
  await shot('Chests')
  for(const id of ['Rewards','Achievements']){
   await p.tap('.fp-hub [aria-label^="'+id+'"]')
   await p.waitForSelector('.fp-hub [aria-current=page][aria-label^="'+id+'"]')
   await shot(id)
  }
  assert.deepEqual(sv.errors,[])
 }finally{await b.close();sv.close()}
})().catch(e=>{console.error(e.message.slice(0,340));process.exitCode=1})
