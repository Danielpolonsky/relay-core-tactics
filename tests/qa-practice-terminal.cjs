// Real guest moves and terminal saves on a disposable static origin.
// Only the record-only refusal is injected. The board pressure is real.
process.env.RELAY_TEST_LOCAL_ROUTE='1'
const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs')
const assert=require('node:assert/strict')
const origin='http://127.0.0.1:4173/'
const board=p=>p.evaluate(()=>localStorage.getItem('relay.match.v7'))
const record=p=>p.evaluate(()=>navigator.locks.request('relay.record.v1',()=>JSON.parse(localStorage.getItem('relay.record.v1'))))
const tap=async(p,...selectors)=>{for(const s of selectors)await p.locator(s).first().tap()}
const ready=p=>p.locator('#battle-entry').waitFor({state:'detached'})
const fill=()=>{let lo=0,hi=8*1024*1024,blocked=false
 while(lo+1<hi){
  const n=(lo+hi)>>1
  try{localStorage.setItem('qa.disposable.fill','q'.repeat(n));lo=n}
  catch(e){if(e.name!=='QuotaExceededError')throw e;hi=n;blocked=true}
 }
 return blocked&&lo>0
}
async function main(){
 const browser=await playwright.chromium.launch(browserLaunchOptions())
 try{
  const errors=[]
  const ctx=await browser.newContext({serviceWorkers:'block',offline:true,reducedMotion:'reduce',
   viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)))
  const p=await ctx.newPage()
  await p.goto(origin)
  await tap(p,'#first-tutorial-skip','#battle','#play-practice','#start-match')
  await ready(p)
  const before=await board(p)
  await tap(p,'#menu','#concede')
  assert(await p.evaluate(fill))
  await tap(p,'#confirm-concede')
  await p.locator('#retry-save').waitFor()
  assert.ok(await board(p)===before)
  assert.equal(await record(p),null)
  await p.evaluate(()=>localStorage.removeItem('qa.disposable.fill'))
  await tap(p,'#retry-save')
  await p.locator('#practice-record .rs-record').waitFor()
  assert.equal(JSON.parse(await board(p)).state.phase,'ended')
  const first=await record(p)
  assert.deepEqual([first.games,first.losses],[1,1])
  await tap(p,'#rematch')
  await ready(p)
  await p.locator('.deploy-card.ready').first().waitFor()
  assert.equal(JSON.parse(await board(p)).state.phase,'actions')
  await p.reload()
  await tap(p,'#battle')
  await p.locator('.deploy-card.ready').first().waitFor()
  assert.deepEqual(await record(p),first)
  console.log('PASS real quota rejection, successful retry, rematch and reload counted once')
  const other=await ctx.newPage()
  await other.goto(origin)
  await tap(other,'#battle','.deploy-card.ready','[data-hex].available')
  if(await other.locator('#confirm').isVisible())await tap(other,'#confirm')
  const newer=await board(other)
  assert.equal(JSON.parse(newer).state.history[0].type,'deploy')
  await p.bringToFront()
  await tap(p,'#menu','#concede','#confirm-concede','#retry-save','#keep-playing')
  await p.locator('#result-home').waitFor()
  assert.equal(await p.locator('.rs-record').count(),0)
  await tap(p,'#result-home')
  await p.reload()
  await p.locator('#battle').waitFor()
  assert.ok(await board(p)===newer)
  assert.deepEqual(await record(p),first)
  console.log('PASS stale concession, retry, unsaved view and reload preserved newer board and totals')
  await other.close()
  await tap(p,'#battle','#menu','#concede')
  await p.evaluate(()=>{
   const put=Storage.prototype.setItem
   Storage.prototype.setItem=function(k,v){
    if(k==='relay.record.v1')throw new DOMException('Full','QuotaExceededError')
    put.call(this,k,v)
   }
   window.allowRecord=()=>{Storage.prototype.setItem=put}
  })
  await tap(p,'#confirm-concede')
  await p.locator('#practice-record button').waitFor()
  const ended=await board(p)
  assert.equal(JSON.parse(ended).state.phase,'ended')
  assert.deepEqual(await record(p),first)
  await tap(p,'#rematch')
  await p.locator('#toast.show').filter({hasText:'Previous result not saved'}).waitFor()
  assert.ok(await board(p)===ended)
  await tap(p,'#watch','#rb-leave')
  await p.evaluate(()=>window.allowRecord())
  await tap(p,'#practice-record button')
  await p.locator('#practice-record .rs-record').waitFor()
  const second=await record(p)
  assert.deepEqual([second.games,second.losses,second.settled.length],[2,2,2])
  console.log('PASS rejected record blocked replacement, replay preserved retry, record recovered')
  await tap(p,'#again','#setup-ai-opponents','[data-ai-profile="patch-pilot"]','#ai-challenge')
  await ready(p)
  await tap(p,'#menu','#concede','#confirm-concede')
  assert.equal(JSON.parse(await board(p)).state.botOpponentId,'patch-pilot')
  for(let i=0;i<2;i++){
   await p.reload()
   await p.locator('#battle').waitFor()
   assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('relay.practice-bot-record.v1'))?.results),
    [{id:'patch-pilot',result:'lost'}])
   assert.deepEqual(await record(p),second)
  }
  assert.deepEqual(errors,[])
  console.log('PASS named rival interruption and repeated reload saved one separate loss')
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
