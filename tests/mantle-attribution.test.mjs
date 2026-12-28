import test from 'node:test'
import assert from 'node:assert/strict'
import {E} from './mantle-fixture.mjs'
import {scenario} from './mantle-scenarios.mjs'
import fixtures from './mantle-combat.json' with {type:'json'}

const apply=(s,commands)=>commands.reduce((state,cmd)=>E.apply(state,cmd),s)
const ordinary=({mantle,...order})=>order
const serialized=c=>JSON.stringify(ordinary(c))
// A shorter control can only demonstrate a difference when its final
// board cannot perform the missing order. Check the reducer and every
// alternative program with the same card, actor, route and target.
test('Withheld follow-ups are unavailable, even after choosing a different program',()=>{
 for(const [id,{active,control}] of Object.entries(fixtures)){
  if(active.length===control.length)continue
  const on=active.length<control.length,short=on?active:control,long=on?control:active
  const board=apply(scenario(id,on).s,short),cmd=long[short.length]
  assert.throws(()=>E.apply(board,cmd),id)
  const orders=E.legalActions(board,{mode:cmd.action||cmd.mode||cmd.type,actorId:cmd.actorId,cardId:cmd.cardId,includeCrewEvolutions:true})
  assert.ok(!orders.some(o=>serialized(o)===serialized(cmd)),id+' has a legal substitute')
 }
})
test('Changed signature targets are inaccessible under the printed targeting rule',()=>{
 for(const [id,{active,control}] of Object.entries(fixtures)){
  if(!id.startsWith('sig_')||serialized(active[0])===serialized(control[0]))continue
  const {s,cardId}=scenario(id,false)
  assert.ok(!E.legalActions(s,{cardId}).some(c=>E.eq(c.hex,active[0].hex)),id)
 }
})
for(const [id,kind,radius] of [['sig_aurora_waylight.2.a','Beacon',2],['sig_filbert_bait.3.a','Bait',1]]){
 test(kind+' shifts once, within range, for one energy only',()=>{
  const {active}=fixtures[id],initial=scenario(id,true).s
  const before=apply(initial,active.slice(0,-1)),cmd=active.at(-1)
  const field=s=>s.mantle.fields.find(f=>f.kind===kind)
  const src=field(before).tiles[0],options=E.legalActions(before,{mode:'mantleOrder',actorId:cmd.actorId}).filter(o=>o.kind===kind)
  const distances=new Set()
  for(const order of options){
   const after=E.apply(before,order),d=E.dist(src,field(after).tiles[0])
   assert.ok(d>0&&d<=radius);distances.add(d)
   assert.equal(after.players.S.energy,before.players.S.energy-1)
   assert.equal(field(after).shift,false)
   assert.equal(field(after).expires,field(before).expires)
   assert.throws(()=>E.apply(after,order))
  }
  assert.ok(distances.has(radius))
  const empty=structuredClone(before);empty.players.S.energy=0
  assert.throws(()=>E.apply(empty,cmd))
  assert.ok(!field(apply(scenario(id,false).s,fixtures[id].control)).shift)
 })
}
