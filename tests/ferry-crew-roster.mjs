// Isolated Chromium, no server. node tests/ferry-crew-roster.mjs [match numbers]
// Each line reports an actual order and which poses reached the WebGL draw call.
import assert from 'node:assert/strict'
import {trackCrew,readBoard} from './ferry-crew-observer.mjs'
import {launch} from './ferry-crew-game.mjs'
import {exercise,kind,subject} from './ferry-crew-orders.mjs'
import * as E from '../dist/engine.js'
const indices=process.argv.length>2?process.argv.slice(2).map(Number):[0,1,2,3,4,5,6,7]
// Recheck selected orders in one match at normal speed, e.g.
// RELAY_ROSTER_ORDERS=27,50 node tests/ferry-crew-roster.mjs 3
const selected=process.env.RELAY_ROSTER_ORDERS?.split(',').map(Number)
if(selected)assert(indices.length===1&&selected.every(i=>Number.isInteger(i)&&i>0))
const required={deploy:['spawn'],step:['walk'],jab:['near','far'],general:['royal'],
 play:['shot','guard','slam','whirl','sweep','lob','finish','raise','dash','pull','near','far','strike','plunge','emerge']}
const g=await launch({width:375,height:667,scale:.45,speed:selected?1:2.5})
const {page}=g
try{
 for(const index of indices){
  const {initial,state,commands,missing}=exercise(index)
  assert.deepEqual(missing,[],'Missing coverage in match '+index)
  console.log(JSON.stringify({index,orders:commands.length,missing}))
  await g.open({initial,state,commands})
  await page.evaluate(trackCrew)
  for(const order of selected||[0]){
   assert(order<=commands.length)
   const from=order?order-1:0
   const seen=new Set()
   if(order)await page.evaluate(i=>QA.back(i),from)
   let expected=commands.slice(0,from).reduce((s,a)=>E.apply(s,a),initial)
   for(let i=from;i<=(order||commands.length);i++){
    const a=i===from?null:commands[i-1]
    if(a)expected=E.apply(expected,a)
    const result=await page.evaluate(readBoard,{step:i!==from})
    const {draws,issues,...position}=result
    const uid=a&&subject(a),id=uid&&expected.units[uid]?.characterId
    console.log(JSON.stringify({match:index,i,id,kind:a?kind(a):'open',draws,issues}))
    assert.deepEqual(position,JSON.parse(JSON.stringify({index:i,units:expected.units,players:expected.players})))
    assert.deepEqual(issues,[])
    assert.deepEqual(g.errors,[])
    if(id){
     const names=Object.keys(draws[id]||{})
     if(names.some(n=>required[kind(a)]?.includes(n)))seen.add(uid+'/'+kind(a))
     if(order)assert(seen.has(uid+'/'+kind(a)),id+' did not show '+kind(a))
    }
   }
   if(!order)for(const u of Object.values(initial.units)){
    for(const k of u.isGeneral?['general']:['deploy','step','jab','play']){
     assert(seen.has(u.id+'/'+k),'No '+k+' drawn for '+u.id+' in match '+index)
    }
   }
  }
 }
}finally{await g.browser.close()}
