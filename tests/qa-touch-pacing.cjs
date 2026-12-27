// node tests/qa-touch-pacing.cjs [local standalone HTML file]
// Compare the same guest save with reduced and normal motion. Timings in
// milliseconds cover pointer release through DOM mutation, not display scanout.
// Browser/host timing varies, so assert the game and input invariants only.
const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs')
const {pathToFileURL}=require('node:url')
const path=require('node:path'),assert=require('node:assert/strict')
const file=pathToFileURL(process.argv[2]||path.join(__dirname,'../release/RELAY.html')).href
const at=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('relay.match.v7')).state)
const tap=(p,s)=>p.locator(s).first().tap()
async function run(){
 const browser=await playwright.chromium.launch(browserLaunchOptions())
 try{
  const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,offline:true,serviceWorkers:'block',reducedMotion:'reduce'})
  const p=await context.newPage(),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  p.setDefaultTimeout(20000)
  await p.goto(file)
  for(const s of ['#first-tutorial-skip','#quick-play','#start-match'])await tap(p,s)
  await p.locator('.deploy-card.ready').first().waitFor()
  await p.locator('#battle-entry').waitFor({state:'detached'})
  const initial=await p.evaluate(()=>localStorage.getItem('relay.match.v7'))
  assert.equal(JSON.parse(initial).state.history.length,0)
  let expected
  for(const motion of [false,true,true,false]){
   await p.emulateMedia({reducedMotion:motion?'no-preference':'reduce'})
   await p.evaluate(({motion,initial})=>{
    localStorage.setItem('relay.match.v7',initial)
    const k='relay.settings.v1'
    localStorage.setItem(k,JSON.stringify({...JSON.parse(localStorage.getItem(k)||'{}'),motion}))
   },{motion,initial})
   await p.reload()
   await tap(p,'#battle')
   await tap(p,'#resume-match')
   const card=p.locator('.deploy-card.ready').first()
   await card.waitFor()
   await p.locator('#battle-entry').waitFor({state:'detached'})
   const id=await card.getAttribute('data-deploy-pick')
   await p.waitForTimeout(900)
   await p.evaluate(id=>{
    const data=window.metrics={frames:[],long:[],events:[],crew:!!document.querySelector('#crew-stage canvas'),reduced:document.body.classList.contains('reduced-motion')}
    new PerformanceObserver(list=>{for(const e of list.getEntries())if(e.startTime>=data.zero)data.long.push(e.duration)}).observe({type:'longtask'})
    const frame=()=>{data.frames.push(performance.now());requestAnimationFrame(frame)}
    data.zero=performance.now();requestAnimationFrame(frame)
    document.addEventListener('pointerup',()=>data.events.push(performance.now()),true)
    const observer=new MutationObserver(()=>{
      if(!data.target&&document.querySelector('[data-hex].available'))data.target=performance.now()
      if(!data.token&&document.getElementById('unit-'+id)){data.token=performance.now();observer.disconnect()}
    })
    observer.observe(document.getElementById('app'),{childList:true,subtree:true,attributes:true,attributeFilter:['class']})
   },id)
   await card.tap()
   await tap(p,'[data-hex].available')
   if(await p.locator('#confirm').isVisible())await tap(p,'#confirm')
   await p.locator('[id="unit-'+id+'"]').first().waitFor()
   await p.waitForTimeout(1600)
   const m=await p.evaluate(()=>window.metrics)
   const state=await at(p),cmd=state.history[0]
   assert.equal(state.history.length,1)
   assert.equal(m.reduced,!motion)
   assert.equal(cmd.type,'deploy')
   assert.equal(cmd.unitId,id)
   if(expected)assert.deepEqual(expected,cmd)
   else expected=cmd
   assert(m.events.length>=2&&m.target&&m.token)
   const gaps=m.frames.slice(1).map((v,i)=>v-m.frames[i]).sort((a,b)=>a-b)
   assert(gaps.length&&m.target>=m.events[0]&&m.token>=m.events.at(-1))
   const score={
    motion,crew:m.crew,reduced:m.reduced,frames:gaps.length,
    median:Math.round(gaps[Math.floor(gaps.length/2)]),p95:Math.round(gaps[Math.floor(gaps.length*.95)]),
    longestFrame:Math.round(gaps.at(-1)),longestTask:Math.round(Math.max(0,...m.long)),
    select:Math.round(m.target-m.events[0]),deploy:Math.round(m.token-m.events.at(-1))
   }
   console.log(JSON.stringify(score))
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
