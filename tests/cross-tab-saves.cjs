// Run with RELAY_TEST_LOCAL_ROUTE=1. Real guest pages in one disposable browser context.
const assert=require('node:assert/strict')
const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs')
const url='http://127.0.0.1:4173/'
const lesson='#ferry-lesson:not([hidden])'
const focus=p=>p.evaluate(()=>window.dispatchEvent(new Event('focus')))
const saved=p=>p.evaluate(()=>localStorage.getItem('relay.match.v7'))
async function run(){
 const browser=await playwright.chromium.launch(browserLaunchOptions())
 const failures=[]
 async function check(name,fn){
  const c=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce',serviceWorkers:'block'})
  const errors=[]
  c.on('page',p=>p.on('pageerror',e=>errors.push(e.message)))
  c.setDefaultTimeout(25000)
  const open=async(selector)=>{
   const p=await c.newPage()
   await p.goto(url,{waitUntil:'domcontentloaded'})
   await p.waitForSelector(selector)
   return p
  }
  try{await fn(open);assert.deepEqual(errors,[]);console.log('PASS',name)}
  catch(e){failures.push(name);console.error('FAIL',name,e.message.slice(0,250))}
  finally{await c.close()}
 }
 try{
  await check('training writes cannot follow an unrelated login',async open=>{
   const a=await open('#first-tutorial-start')
   await a.tap('#first-tutorial-start')
   await a.waitForSelector('#lesson-next')
   const result=await a.evaluate(async()=>{
    const school=await import('./training-save.js')
    const key='relay.school.1:guest:',before=localStorage.getItem(key)
    // Simulate another tab replacing the session before any storage event is handled.
    localStorage.setItem('relay.account.v1',JSON.stringify({username:'Other',token:'local-fixture'}))
    school.saveRun(1,{n:1,seed:10,events:[]})
    school.mark('battle:1')
    return [localStorage.getItem('relay.school.1:other')===null,localStorage.getItem(key)===before]
   })
   assert.deepEqual(result,[true,true])
  })
  await check('an explicit skip dismisses a stale invitation and lesson',async open=>{
   const first=await open('#first-tutorial-start'),second=await open('#first-tutorial-start')
   await second.tap('#first-tutorial-start')
   await second.waitForSelector(lesson)
   const third=await open(lesson)
   await third.tap('#lesson-pause')
   await third.tap('#ask-skip-training')
   await third.tap('#skip-training')
   await third.waitForSelector('#battle')
   for(const p of [first,second]){
    await p.bringToFront()
    await focus(p)
    await p.waitForSelector('#battle',{timeout:9000})
    assert.equal(await p.locator(lesson).count(),0)
   }
  })
  await check('leaving an older practice tab preserves the newer deployment',async open=>{
   const a=await open('#first-tutorial-skip')
   await a.tap('#first-tutorial-skip')
   for(const selector of ['#battle','#play-practice','#start-match'])await a.tap(selector)
   await a.waitForSelector('.deploy-card.ready')
   const before=await saved(a)
   const b=await open('#battle')
   await b.tap('#battle')
   await b.locator('.deploy-card.ready').first().tap()
   await b.locator('[data-hex].available').first().tap()
   await b.waitForFunction(old=>localStorage.getItem('relay.match.v7')!==old,before)
   const after=await saved(b)
   assert.equal(JSON.parse(after).state.history.length,1)
   await a.goto('about:blank')
   assert.ok(await saved(b)===after,'stale pagehide replaced the newer position')
   await b.reload({waitUntil:'domcontentloaded'})
   await b.tap('#battle')
   await b.waitForSelector('#tokens [data-unit-id],#tokens .unit')
   assert.ok(await saved(b)===after,'reload lost the newer position')
  })
  assert.deepEqual(failures,[])
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
