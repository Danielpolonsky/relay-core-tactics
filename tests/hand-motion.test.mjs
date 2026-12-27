import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as E from '../dist/engine.js'
import {createBoardTest} from '../dist/board-test.js'
import {handChange} from '../dist/hand-motion.js'
E.configureClient(JSON.parse(fs.readFileSync(new URL('../dist/content.json',import.meta.url))))
const seat = state => {
  const player=state.players.S
  return {seat:'S',ids:player.hand,sequence:state.nextCommandSequence,
    discard:player.discardPile.length,cycles:player.cyclesUsed,board:1,crew:false}
}
test('A zero-energy cycle animates the actual instance and leaves the deck order alone',()=>{
  const match=createBoardTest(), p=match.players.S
  p.energy=0
  const next=E.apply(match,{type:'cycle',cardId:p.hand[1]})
  const before=JSON.stringify(next)
  assert.deepEqual(handChange(seat(match),seat(next)),{
    advanced:true,switched:false,cycle:true,removed:[p.hand[1]],added:[p.drawPile[0]],shuffled:false
  })
  assert.equal(next.players.S.drawPile.at(-1),p.hand[1])
  assert.equal(next.players.S.energy,0)
  assert.equal(JSON.stringify(next),before)
  assert.throws(()=>E.apply(next,{type:'cycle',cardId:next.players.S.hand[0]}),/cycled/)
})
test('The refill after an empty deck animates the reshuffle and each actual new card',()=>{
  const match=createBoardTest(), p=match.players.S
  p.discardPile.push(...p.drawPile.splice(0),...p.hand.splice(3))
  const next=E.apply(match,{type:'end'})
  const delta=handChange(seat(match),seat(next))
  assert.equal(delta.shuffled,true)
  assert.deepEqual(delta.added,next.players.S.hand.slice(3))
  assert.equal(delta.added.length,2)
  assert.equal(delta.cycle,false)
  assert.equal(delta.removed.length,0)
})
test('A played card, extra draw and flip between hands are distinguishable',()=>{
  const a=seat(createBoardTest())
  const played={...a,sequence:1,ids:a.ids.slice(1),discard:1}
  assert.deepEqual(handChange(a,played).removed,[a.ids[0]])
  const extra={...played,sequence:2,ids:[...played.ids,'fresh','fresh-2']}
  assert.deepEqual(handChange(played,extra).added,['fresh','fresh-2'])
  assert.equal(handChange(played,extra).cycle,false)
  assert.equal(handChange(extra,{...extra,crew:true}).switched,true)
})
test('Pass-and-play, replay, undo, reconnect and unchanged revisions cannot leak or repeat a transition',()=>{
  const a=seat(createBoardTest())
  for(const change of [{seat:'N'},{board:2},{replay:true},{sequence:-1},{sequence:2},{ids:['replacement']}]){
    assert.equal(handChange(a,{...a,...change}),null)
  }
  assert.equal(handChange(a,{...a}).advanced,false)
  assert.deepEqual(handChange(a,{...a}).added,[])
  assert.equal(handChange({...a,training:true},{...a,training:true,sequence:4}).advanced,true)
})
