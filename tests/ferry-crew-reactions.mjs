// node tests/ferry-crew-reactions.mjs [--rewind] [match numbers]
// --rewind interrupts each knockout via the replay buttons, then replays it.
// Each case enters through the real replay from a legal opening. Seek only
// between cases, never between impact and cleanup.
import assert from 'node:assert/strict'
import {launch} from './ferry-crew-game.mjs'
import {reactions} from './ferry-crew-orders.mjs'
import {trackCrew,readBoard} from './ferry-crew-observer.mjs'
import * as E from '../dist/engine.js'
const rewind=process.argv.includes('--rewind')
const args=process.argv.slice(2).filter(x=>x!=='--rewind')
const indices=args.length?args.map(Number):Array.from({length:28},(_,i)=>i)
const g=await launch({width:390,height:844,scale:.5})
const {page}=g
let first=true
try{
 for(const index of indices){
  const {initial,state,commands,cases}=reactions(index)
  const states=[initial]
  for(const command of commands)states.push(E.apply(states.at(-1),command))
  assert.deepEqual(states.at(-1),state)
  if(first){
   await g.open({initial,state,commands})
   await page.evaluate(trackCrew)
   first=false
  }else await g.show({initial,state,commands})
  const check=async (n,options)=>{
   const {draws,issues,...actual}=await page.evaluate(readBoard,options)
   const {units,players}=states[n]
   assert.deepEqual(actual,JSON.parse(JSON.stringify({index:n,units,players})))
   assert.deepEqual(issues,[],'Match '+index+' order '+n+' '+issues.join(', '))
   assert.deepEqual(g.errors,[])
   return draws
  }
  for(const {id,order,clip} of cases){
   if(rewind&&clip!=='die')continue
   const before=states[order-1].units[id],after=states[order].units[id]
   await check(order-1,{seek:order-1})
   if(rewind){
    // Use the actual buttons while the defeated figure is still on screen.
    const interrupted=await page.evaluate(async id=>{
     document.getElementById('rb-next').click()
     for(let i=0;i<150;i++){
      await new Promise(requestAnimationFrame)
      const actor=QACREW.leaving.find(a=>a.uid===id)
      if(actor?.fell&&actor.puppet.playing==='die'&&actor.puppet.look.alpha>.01){
       document.getElementById('rb-prev').click()
       return true
      }
     }
     return false
    },id)
    assert(interrupted,'Did not interrupt '+id)
    await check(order-1,{})
   }
   const draws=await check(order,rewind?{nextButton:true}:{step:true})
   const poses=draws[before.characterId]||{}
   console.log(JSON.stringify({index,id,order,clip,rewind,poses,before:before.health,after:after.health}))
   assert.ok(poses[clip],id+' missing '+clip+' at '+index+'/'+order)
   assert.ok(before.health>after.health)
   assert.equal(!after.position,clip==='die')
  }
 }
}finally{await g.browser.close()}
