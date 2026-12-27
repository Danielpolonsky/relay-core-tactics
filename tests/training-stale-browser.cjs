// Two real tabs on the same guest profile. Seed only previously legal orders.
process.env.RELAY_TEST_LOCAL_ROUTE='1'
const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs')
const assert=require('node:assert/strict')
const url='http://127.0.0.1:4173/?entry=tutorial',key='relay.school.1:guest:'
const next={type:'next'},events=[next,next,{type:'inspect',id:'S:zip'},next,next,next,next,
 {type:'basic',action:'step',actorId:'S:zip',path:[{q:1,r:-2},{q:2,r:-3}]},next,
 {type:'basic',action:'jab',actorId:'S:zip',targetId:'N:matriarch'},{type:'end'},next,{type:'inspect',id:'S:sentinel'},next]
const tap=(p,q)=>p.locator(q).first().tap()
const read=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
const step=(p,id)=>p.waitForSelector('#ferry-lesson[data-step="'+id+'"]:not([hidden])')
;(async()=>{
 const browser=await playwright.chromium.launch(browserLaunchOptions()),errors=[]
 try{
 const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'})
 ctx.setDefaultTimeout(12000)
 ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)))
 const open=async(length,id)=>{
  const p=await ctx.newPage()
  if(length!==null)await p.addInitScript(({key,events})=>{
   if(sessionStorage.seeded)return
   sessionStorage.seeded='yes'
   localStorage.setItem('relay.first-visit-tutorial.v1','skip')
   localStorage.setItem(key,JSON.stringify({enabled:false,seen:[],runs:{1:{at:Date.now(),data:{v:1,n:1,seed:21,events,handView:'crew'}}}}))
  },{key,events:events.slice(0,length)})
  await p.goto(url,{waitUntil:'domcontentloaded'})
  await tap(p,'#continue-tutorial');await step(p,id)
  return p
 }
 const a=await open(7,'approach'),b=await open(null,'approach')
 await tap(b,'[id="unit-S:zip"] .unit-hit');await tap(b,'[data-hex].available');await step(b,'covered')
 const advanced=await read(b);assert.equal(advanced.runs[1].data.events.length,8)
 await tap(a,'#lesson-pause');await tap(a,'#exit-tutorial')
 await a.waitForSelector('.art-settings summary');assert.deepEqual((await read(a)).runs,advanced.runs)
 console.log('PASS stale exit preserves a newer move');await a.close()
 await b.evaluate(k=>{
  const set=Storage.prototype.setItem
  Storage.prototype.setItem=function(name,value){if(name===k)throw new DOMException('Full','QuotaExceededError');return set.call(this,name,value)}
  window.restore=()=>Storage.prototype.setItem=set
 },key)
 await tap(b,'#lesson-next');await b.waitForSelector('#training-reconnect')
 assert.deepEqual((await read(b)).runs,advanced.runs)
 await b.evaluate(()=>document.querySelector('#update-chip').click());await b.waitForSelector('#training-reconnect')
 await b.evaluate(()=>restore());await tap(b,'#training-reconnect');await step(b,'strike')
 assert.equal((await read(b)).runs[1].data.events.length,9)
 console.log('PASS blocked write and retry');await b.close()
 const c=await open(14,'finish')
 await tap(c,'[id="unit-S:sentinel"] .unit-hit');await tap(c,'[data-basic="jab"]')
 await tap(c,'[id="unit-N:matriarch"] .unit-hit')
 const won=await read(c)
 assert.ok(won.seen.includes('battle:1'));assert.equal(won.runs[1].data,null)
 assert.equal(await c.locator('#next-training').count(),0,'already showing result')
 await c.reload({waitUntil:'domcontentloaded'})
 assert.deepEqual((await read(c)).runs,won.runs)
 await step(c,'reserve')
 console.log('PASS winning blow saved before victory sheet and reload advances to lesson 2')
 await tap(c,'#lesson-pause');await tap(c,'#exit-tutorial')
 await tap(c,'.art-settings summary');await tap(c,'#learn');await tap(c,'[data-training="1"]')
 await step(c,'objective');await tap(c,'#lesson-next');await step(c,'protect')
 const replay=await read(c)
 assert.equal(replay.runs[1].data.events.length,1);assert.ok(replay.seen.includes('battle:1'))
 assert.ok(replay.runs[1].round>=won.runs[1].round);assert.deepEqual(errors,[])
 console.log('PASS deliberate replay with win retained')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
