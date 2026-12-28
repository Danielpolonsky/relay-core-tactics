// Two separate Daily Battle attempts should share the matchup but not the result receipt.
process.env.RELAY_TEST_LOCAL_ROUTE='1'
const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs')
const assert=require('node:assert/strict')
const path=require('node:path'),fs=require('node:fs')
const out=process.env.RELAY_PRACTICE_OUT
const origin='http://127.0.0.1:4173/'
async function run(){
 const {daily,dayKey}=await import('../dist/extras.js')
 const content=require('../dist/content.json')
 const b=await playwright.chromium.launch(browserLaunchOptions())
 try{
  const ctx=await b.newContext({serviceWorkers:'block',offline:true,viewport:{width:375,height:667},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
  const p=await ctx.newPage(),errors=[]
  p.setDefaultTimeout(18000)
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>{if(!r.url().startsWith(origin)&&!r.url().match(/^(blob|data):/))errors.push('external request')})
  const tap=async(...ss)=>{for(const s of ss)await p.locator(s).first().tap()}
  const shot=async name=>{if(out){fs.mkdirSync(out,{recursive:true});await p.screenshot({path:path.join(out,'daily-'+name+'.png')})}}
  const save=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('relay.match.v7')))
  const record=()=>p.evaluate(()=>navigator.locks.request('relay.record.v1',()=>JSON.parse(localStorage.getItem('relay.record.v1'))))
  const enter=async()=>{
   await p.locator('#battle-entry').waitFor({state:'detached'})
   await p.waitForFunction(()=>JSON.parse(localStorage.getItem('relay.match.v7'))?.state.phase!=='ended')
   const {initial}=await save()
   const d=daily(content,dayKey())
   assert.equal(initial.daily,d.key)
   assert.equal(initial.mapId,d.mapId)
   assert.equal(initial.difficulty,d.difficulty)
   for(const [seat,id] of [['S',d.south],['N',d.north]])assert.deepEqual(initial.players[seat].characterIds,content.assaultPresets.find(deck=>deck.id===id).characters)
   return initial
  }
  const concede=async()=>{
   await tap('#menu','#concede','#confirm-concede')
   await p.locator('#rematch').waitFor()
   await p.locator('#practice-record .rs-record').waitFor()
   return record()
  }
  await p.addLocatorHandler(p.locator('#ferry-guide:not([hidden]) [data-fg-close]').first(),b=>b.evaluate(e=>e.click()))
  await p.goto(origin)
  await tap('#first-tutorial-skip','#home-more','#home-arenas','#arena-practice')
  await p.locator('[data-daily]').scrollIntoViewIfNeeded()
  await shot('entry')
  await tap('[data-daily]')
  const first=await enter()
  await shot('opening')
  const lost=await concede()
  assert.deepEqual([lost.games,lost.losses,lost.daily.wins],[1,1,0])
  await shot('result')
  await tap('#rematch')
  const second=await enter()
  assert.deepEqual(second.rngByTeam,first.rngByTeam)
  for(const t of ['S','N'])assert.deepEqual(second.players[t].hand,first.players[t].hand)
  await p.reload()
  await tap('#battle')
  await p.locator('#menu').waitFor()
  assert.deepEqual((await save()).initial,second)
  const repeated=await concede()
  console.log('Daily losses after two separate plays',repeated.losses,'unique receipts',new Set(repeated.settled).size)
  assert.deepEqual([repeated.games,repeated.losses,new Set(repeated.settled).size],[2,2,2])
  await p.reload()
  await p.locator('#battle').waitFor()
  assert.deepEqual(await record(),repeated)
  assert.deepEqual(errors,[])
  console.log('PASS Daily opening, retry, resume, separate attempts and reload deduplication')
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
