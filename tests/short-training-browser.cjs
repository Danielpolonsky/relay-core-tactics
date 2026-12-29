// Touch the actual controls, including the guest's first reload and handoff.
const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs')
const assert=require('node:assert/strict')
const url=process.env.RELAY_TEST_URL||'http://127.0.0.1:4173/'
const unit=id=>'[id="unit-'+id+'"] .unit-hit'
const card=id=>'#hand [data-design="'+id+'"]'
const tile='[data-hex].available'
const reserve=id=>'[data-deploy-pick="S:'+id+'"]'
;(async()=>{
 const browser=await playwright.chromium.launch(browserLaunchOptions())
 const errors=[]
 const ctx=await browser.newContext({viewport:{width:Number(process.argv[2])||390,height:Number(process.argv[3])||844},isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:'reduce'})
 const p=await ctx.newPage()
 p.setDefaultTimeout(14000)
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 const step=async name=>{await p.waitForSelector('#ferry-lesson[data-step="'+name+'"]:not([hidden])');console.log(name,await p.innerText('#lesson-task'))}
 const tap=async selector=>{await p.locator(selector).first().tap();await p.waitForTimeout(200)}
 const load=async()=>{await p.goto(url,{waitUntil:'domcontentloaded'});await p.waitForSelector('#battle',{timeout:30000})}
 const record=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('relay.school.1:guest:')))
 try{
  if(process.argv[4]==='practice'){
   const resume=async(n,v=2)=>{
    await p.goto(url,{waitUntil:'domcontentloaded'})
    await p.evaluate(({n,v})=>{
     localStorage.setItem('relay.first-visit-tutorial.v1','completed')
     localStorage.setItem('relay.school.1:guest:',JSON.stringify({seen:['battle:1','training:ready'],runs:{[n]:{at:1,data:{v,n,seed:21,events:[]}}}}))
     sessionStorage.setItem('relay.training.active:guest:',String(n))
    },{n,v})
    await p.goto(url+'?entry=tutorial',{waitUntil:'domcontentloaded'})
   }
   await resume(3)
   await step('recruit');await tap(reserve('zip'));await tap(tile)
   await step('opening');await tap('#end-turn')
   await step('enemy');await p.locator('[id="unit-N:sleet"]').press('i')
   await p.waitForSelector('.painted-inspector');await tap('.fc-close')
   await step('reach');await tap('#threat-toggle')
   await step('command');await tap('#general-command');await tap(unit('S:ram'))
   await step('optional');await tap(unit('S:ram'));await tap(unit('N:sleet'))
   assert.equal(await p.locator('#lesson-next').isVisible(),false)
   await tap('#end-turn');await step('thaw');await tap('#thaw-command')
   if(await p.getAttribute('#ferry-lesson','data-step')==='thaw')await tap(unit('S:ram'))
   await step('build');await tap('#hand-view-toggle');await tap(card('build_relay_pylon'));await tap(unit('S:ram'));await tap(tile)
   await step('activate');await tap('#end-turn');await step('angle')
   await tap(unit('S:ram'));await tap('[data-hex="-1,0"].available,[data-hex="-3,1"].available')
   await p.waitForSelector('#ferry-lesson',{state:'hidden'})
   await resume(4);await p.waitForSelector('#ult-own')
   await resume(1,1);await step('objective')
   await tap('#lesson-next');await tap('#lesson-next');await step('kiro')
   await tap('#lesson-next');await step('health')
   await p.keyboard.press('Enter');await step('range')
   assert.deepEqual(errors,[])
   console.log('PASS optional practice, current ultimates and old inspection')
   return
  }
  await load()
  await tap('#battle')
  await step('approach')
  await tap(unit('S:zip'));await tap(tile)
  await step('strike')
  await tap('#lesson-pause');await tap('#exit-tutorial')
  await load();await tap('#battle');await step('strike')
  await tap(unit('S:zip'));await tap(unit('N:matriarch'))
  await step('spent');await tap('#end-turn')
  await step('finish');await tap(unit('S:sentinel'));await tap(unit('N:matriarch'))
  await tap('#next-training')
  await step('deploy');await tap(reserve('zip'));await tap(tile)
  await step('pass');await tap('#end-turn')
  await step('cast');await tap('#hand-view-toggle');await tap(card('cmd_guard'));await tap(unit('S:zip'))
  await p.waitForSelector('#training-practice')
  assert.deepEqual((await record()).seen.filter(k=>k.startsWith('battle:')||k==='training:ready'),['battle:1','training:ready'])
  if(process.argv[4]==='campaign'){
   await tap('#training-play')
   await p.waitForURL('**/campaign/**')
   await p.waitForSelector('#app > *')
   assert.deepEqual(errors,[])
   console.log('PASS pending Campaign entry')
   return
  }
  if(process.argv[4]==='play'){
   await tap('#training-play')
   await p.waitForSelector('#play-practice')
   assert.deepEqual(errors,[])
   console.log('PASS direct handoff to battle choices')
   return
  }
  await tap('#training-practice');await step('forward')
  if(process.argv[4]==='extended'){
   await tap(unit('S:zip'));await tap(tile);await step('engage')
   await tap(unit('S:zip'));await tap(unit('N:ram'));await step('replenish')
   await tap('#end-turn');await step('volt')
   await tap('#hand-view-toggle');await tap(reserve('volt'));await tap(tile)
   await step('charge');await tap('#hand-view-toggle');await tap(card('sig_volt_capacitor'));await tap(unit('S:zip'))
   await step('counter');await tap('#end-turn');await step('cycle')
   await tap('#cycle-side');await tap('#lesson-next')
   assert.equal(await p.getAttribute('#cycle-side','aria-pressed'),'true')
   await tap(card('sig_slipstream'));await p.waitForSelector('#ferry-lesson',{state:'hidden'})
   await tap('#menu')
  }else await tap('#lesson-pause')
  await tap('#exit-tutorial')
  await load()
  assert.equal(await p.locator('.route-stage').count(),0)
  await tap('#battle')
  await p.waitForSelector('#play-practice')
  assert.deepEqual(errors,[])
  console.log('PASS graduation, saved practice and regular play')
 }catch(e){
  console.error(await p.locator('body').innerText().then(x=>x.slice(-450)))
  if(process.env.RELAY_SHOT)await p.screenshot({path:process.env.RELAY_SHOT,scale:'css'})
  throw e
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,900));process.exitCode=1})
