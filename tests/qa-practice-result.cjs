// A real offline guest concedes, then reloads without waiting for the result
// animation or for the record lock. No injected match history or storage seeds.
process.env.RELAY_TEST_LOCAL_ROUTE='1'
const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs')
const assert=require('node:assert/strict')
const origin='http://127.0.0.1:4173/',key='relay.record.v1'
async function main(){
 const browser=await playwright.chromium.launch(browserLaunchOptions())
 try{
  const errors=[]
  const ctx=await browser.newContext({serviceWorkers:'block',offline:true,reducedMotion:'reduce',
   viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)))
  const observer=await ctx.newPage(),p=await ctx.newPage()
  await observer.goto(origin+'icon.svg')
  const tap=async(...selectors)=>{for(const s of selectors)await p.locator(s).first().tap()}
  await p.goto(origin)
  await tap('#first-tutorial-skip')
  for(const delayed of [false,true]){
   await tap('#battle','#play-practice','#start-match')
   await p.locator('#battle-entry').waitFor({state:'detached'})
   if(delayed)await observer.evaluate(k=>new Promise(ready=>{
    window.held=navigator.locks.request(k,()=>new Promise(release=>{window.release=release;ready()}))
   }),key)
   await tap('#menu','#concede','#confirm-concede')
   assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('relay.match.v7')).state.phase),'ended')
   if(delayed){
    await p.locator('#rematch').waitFor()
    await observer.waitForFunction(async k=>(await navigator.locks.query()).pending.some(r=>r.name===k),key)
    await p.goto('about:blank')
    await observer.evaluate(()=>{window.release();return window.held})
    await p.goto(origin)
   }else await p.reload()
   const expected=delayed?2:1
   await p.waitForFunction(({key,expected})=>JSON.parse(localStorage.getItem(key))?.games===expected,{key,expected})
   await p.reload()
   await p.locator('#battle').waitFor()
   const record=await p.evaluate(k=>navigator.locks.request(k,()=>JSON.parse(localStorage.getItem(k))),key)
   assert.equal(record.games,expected)
   assert.equal(record.losses,expected)
   assert.equal(new Set(record.settled).size,expected)
  }
  // Simulate a browser without either lock API. Leave the page after the
  // claim is durable, before the first attempt to update the totals.
  await p.addInitScript(()=>{
   Object.defineProperty(navigator,'locks',{value:undefined})
   Object.defineProperty(window,'indexedDB',{value:undefined})
  })
  await p.reload()
  await tap('#battle','#play-practice','#start-match')
  await p.locator('#battle-entry').waitFor({state:'detached'})
  await tap('#menu','#concede')
  await p.evaluate(k=>{
   const put=Storage.prototype.setItem
   Storage.prototype.setItem=function(name,value){
    put.call(this,name,value)
    if(name===k+'.writer')location.replace('about:blank')
   }
  },key)
  await Promise.all([p.waitForURL('about:blank'),tap('#confirm-concede')])
  const snapshot=k=>[!!localStorage.getItem(k+'.writer'),JSON.parse(localStorage.getItem(k)).games]
  assert.deepEqual(await observer.evaluate(snapshot,key),[true,2])
  await p.goto(origin)
  await p.waitForFunction(k=>!localStorage.getItem(k+'.writer')&&JSON.parse(localStorage.getItem(k)).games===3,key)
  await p.reload()
  await p.locator('#battle').waitFor()
  const final=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
  assert.deepEqual([final.games,final.losses,new Set(final.settled).size],[3,3,3])
  assert.deepEqual(errors,[])
  console.log('PASS Practice counted once after immediate reload, queued lock interruption and abandoned storage claim')
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
