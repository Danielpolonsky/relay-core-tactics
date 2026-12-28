// Rebuild a matched Assault result, verify every order and play it through
// the existing match replay. No edits to dist or player storage outside QA.
// node tools/replay-moments.mjs <study.jsonl> <zero-based row>
// Append <first order, 1-based> <last order> <private .webm> to film.
// Or <first> <last> <new private directory> --frames for 25 fps JPEGs.
// --portrait-frames uses the same 360×640 layout at 3× density and 30 fps.
// Supply the resulting match.jsonl as row 0 to repeat the same commands after
// a bot change. Both paths must pass the current engine and outcome checks.
import {captureFrames,installReplayClock} from './replay-frames.mjs'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import * as E from '../dist/engine.js'
import {edgeBotOrder} from '../server/edge-bot.mjs'
import {assaultFixture} from './assault-fixture.mjs'
const [file,index,first,last,path,flag]=process.argv.slice(2)
const portrait=flag==='--portrait-frames',stepped=portrait||flag==='--frames'
const fps=portrait?30:25,scale=portrait?3:1
assert(!flag||stepped&&path,'Expected a new output directory and --frames or --portrait-frames')
assert(file&&Number.isSafeInteger(+index)&&+index>=0,'Specify a private matched-study file and row number')
const row=JSON.parse(readFileSync(file,'utf8').split('\n')[+index])
const {seed,mapId,seats,firstTeam,rankedOpening}=row
const recorded=Object.hasOwn(row,'recordedOrders')
if(recorded)assert(Array.isArray(row.recordedOrders),'Malformed order list')
const initial=assaultFixture(row)
const states=[initial]
let state=initial
while(state.phase!=='ended'){
 assert(states.length<=600,'Match did not finish')
 const command=recorded?row.recordedOrders[states.length-1]:edgeBotOrder(state)
 assert(command,'Recorded orders ended before the match finished')
 state=E.apply(state,command)
 E.invariants(state)
 states.push(state)
 const events=state.events.filter(e=>['deploy','damage','freeze','thaw','ko','shield','chill','buildingDestroyed'].includes(e.type))
 if(!path&&events.length){
  const card=command.cardId&&state.cardInstances[command.cardId].definitionId
  console.log(state.history.length,card||command.action||command.type,command.actorId||command.unitId||'',
   events.map(e=>[e.type,e.unitId,e.amount].filter(Boolean).join('/')).join(' '))
 }
}
assert.equal(state.winner,row.winner)
assert.equal(state.resultReason,row.reason)
assert.equal(state.completedPlayerTurns+(state.history.at(-1).type==='end'?0:1),row.turns)
const commands=state.history
if(recorded)assert.deepEqual(commands,row.recordedOrders,'Unexpected or extra recorded orders')
assert.deepEqual(commands.reduce((s,c)=>E.apply(s,c),initial),state)
console.log({seed,mapId,seats,firstTeam,rankedOpening,winner:state.winner,orders:commands.length,recorded})
if(path){
 assert((stepped||path.endsWith('.webm'))&&!existsSync(path),'Choose a new output path')
 assert(Number.isInteger(+first)&&Number.isInteger(+last)&&+first>=1&&+last>=+first&&+last<=commands.length)
 const {launch}=await import('../tests/ferry-crew-game.mjs')
 const size={width:360,height:640}
 const g=await launch({...size,scale,speed:1})
 const {page}=g
 const check=async i=>{
  const actual=await page.evaluate(()=>({index:QA.index,units:QA.state.units,players:QA.state.players,winner:QA.state.winner,phase:QA.state.phase}))
  const {units,players,winner,phase}=states[i]
  assert.deepEqual(actual,JSON.parse(JSON.stringify({index:i,units,players,winner,phase})))
 }
 const settle=async()=>page.waitForFunction(()=>!document.querySelector('#cx-ink>*,.cx-held,.cx-num')&&
  ![...QACREW.actors.values()].some(a=>a.hidden||a.wait||a.slide||a.puppet?.move||a.puppet?.clip&&!['fidget','ready'].includes(a.puppet.playing))&&!QACREW.leaving.length,null,{timeout:30000})
 let recording=false
 try{
  if(stepped)await page.addInitScript(installReplayClock,fps)
  await g.open({initial,state,commands})
  await page.evaluate(i=>QA.back(i),+first-1)
  await page.waitForSelector('#crew-stage canvas')
  await page.waitForFunction(()=>document.querySelectorAll('.crew-live').length===Object.values(QA.state.units).filter(u=>u.position).length)
  await settle()
  await check(+first-1)
  // A direct seek replaces every token. Let the new hands, figures and
  // textures reach the compositor before recording the initial position.
  await page.waitForFunction(()=>[...QACREW.actors.values()].every(a=>
   a.puppet&&!a.hidden&&!a.wait&&!a.fresh&&a.shown>=1&&a.puppet.look.alpha>.99))
  await page.evaluate(async()=>{
   await document.fonts.ready
   for(let i=0;i<12;i++)await new Promise(requestAnimationFrame)
  })
  if(stepped){
   await captureFrames({page,check,first:+first,last:+last,path,row,commands,fps,scale})
  }else{
   await page.screencast.start({path,size})
   recording=true
   await page.waitForTimeout(500)
   for(let i=+first;i<=+last;i++){
    await page.evaluate(()=>QA.step())
    await page.waitForTimeout(350)
    await settle()
    await check(i)
    await page.waitForTimeout(220)
   }
   await page.waitForTimeout(800)
   await page.screencast.stop()
   recording=false
  }
  assert.deepEqual(g.errors,[])
  console.log('Captured verified replay orders',first,last,path)
 }finally{
  if(recording)await page.screencast.stop().catch(()=>{})
  await g.browser.close()
 }
}
