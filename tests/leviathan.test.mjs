import {test} from 'node:test'
import assert from 'node:assert/strict'
import {encounter} from '../dist/ferry/leviathan.js'

test('a lantern boat meets the open jaw before the splash, then clears before resurfacing',()=>{
 for(const seed of [0,1,17,4294967295]){
  const at=t=>encounter(t,seed,true)
  assert.equal(at(0).boat,1)
  assert.equal(at(0).jaw,0)
  assert(at(0).boatX>at(0).x+150)
  assert(at(5.75).jaw>.95)
  assert(at(5.75).boatX-at(5.75).x<95)
  assert.equal(at(6.12).boat,0)
  assert.equal(at(6.12).jaw,0)
  assert.equal(at(9).dive,1)
  assert.equal(at(16).dive,0)
  assert.equal(at(16).boat,0)
  assert.equal(at(32+seed%7).boat,1)
  assert.equal(at(0).direction,seed%2?1:-1)
 }
})
test('the encounter loops without a jump or a second boat during the dive',()=>{
 for(let seed=0;seed<7;seed++){
  let last=encounter(0,seed,true)
  for(let frame=1;frame<=2400;frame++){
   const s=encounter(frame/30,seed,true)
   if(s.dive>0)assert.equal(s.boat,0)
   assert(Math.abs(s.x-last.x)<3)
   assert(Math.abs(s.boat-last.boat)<(s.chase>=-.2&&s.chase<.04?.27:.05))
   last=s
  }
 }
})
test('reduced motion holds a single resting pose',()=>{
 assert.deepEqual(encounter(0,11,false),encounter(6,11,false))
 assert.deepEqual(encounter(0,10,false),encounter(900,10,false))
})
