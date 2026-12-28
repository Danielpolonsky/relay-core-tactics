// Keep the browser exercise tied to legal, complete matches and the live cast.
import assert from 'node:assert/strict'
import test from 'node:test'
import content from '../dist/content.json' with {type:'json'}
import * as E from '../dist/engine.js'
import {reactions} from './ferry-crew-orders.mjs'

test('every crew member and general has both a nonlethal hit and a knockout in legal replay',()=>{
 const everyone=[...content.characters,...content.generals].map(c=>c.id)
 const covered=new Set()
 for(let index=0;index<28;index++){
  const {initial,state,commands,cases}=reactions(index)
  assert.equal(initial.history.length,0)
  assert.equal(initial.objective,'assault')
  assert.equal(initial.deploymentMode,'paid')
  const byOrder=new Map(cases.map(c=>[c.order,c]))
  assert.equal(byOrder.size,cases.length)
  let current=initial
  for(const [i,command] of commands.entries()){
   const prev=current
   current=E.apply(current,command)
   const item=byOrder.get(i+1)
   if(!item)continue
   const {id,clip}=item,before=prev.units[id],after=current.units[id]
   assert.ok(before.position&&before.health>after.health)
   assert.ok(current.events.some(e=>e.type==='damage'&&e.unitId===id))
   assert.equal(current.events.some(e=>e.type==='ko'&&e.unitId===id),clip==='die')
   assert.equal(after.health===0&&!after.position,clip==='die')
   covered.add(before.characterId+'/'+clip)
  }
  assert.deepEqual(current,state)
 }
 assert.deepEqual(covered,new Set(everyone.flatMap(id=>[id+'/hit',id+'/die'])))
})
