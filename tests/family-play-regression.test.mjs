import test from 'node:test'
import assert from 'node:assert/strict'
import * as E from '../dist/engine.js'
import content from '../dist/content.json' with {type:'json'}

E.configure(content)
const deck=characters=>({
  characters,
  commonCards:['cmd_strike','cmd_dash','cmd_guard','cmd_shove','cmd_repair'].flatMap(id=>[id,id])
})
const end={type:'end'}
const deploy=(unitId,q,r)=>({type:'deploy',unitId,hex:{q,r}})
function play(s,...orders){
  for(const order of orders){
    s=E.apply(s,order)
    E.invariants(s)
  }
  return s
}

for(const [caster,kind] of [['architect','Node'],['spark','Copy'],['cairn','Ridge']]){
  test(`Scout's three-step Move extends its next basic Attack against a ${kind}`,()=>{
    const south=deck(['scout','hazel','oak','pip'])
    const north=deck([caster,...(caster==='cairn'?['sleet','hail','icicle']:['patch','coil','rook'])])
    const match=()=>E.createMatch({objective:'assault',deploymentMode:'paid',mode:'local',seed:1,south,north})
    const actorId='S:scout',hex={q:0,r:-2},attack={type:'basic',action:'jab',actorId,hex}
    function approach(steps){
      // Reach the same hex three spaces from the field, with or without the bonus.
      const s=play(match(),deploy(actorId,-1,steps+1),end,end,end,deploy('N:'+caster,0,-3),end,end)
      const cardId=s.players.N.hand.find(id=>s.cardInstances[id].definitionId==='family_'+caster)
      assert.ok(cardId)
      const cast=E.legalActions(s,{cardId}).find(c=>c.hex?.q===hex.q&&c.hex.r===hex.r)
      assert.ok(cast)
      const path=Array.from({length:steps},(_,i)=>({q:0,r:steps-i}))
      const ready=play(s,cast,end,{type:'basic',action:'step',actorId,path})
      assert.equal(ready.mantle.fields[0].kind,kind)
      return ready
    }
    const short=approach(2)
    assert.throws(()=>E.apply(short,attack),/Unavailable crew order/)
    const ready=approach(3)
    assert.deepEqual(E.legalActions(ready,{actorId,mode:'jab'}),[attack])
    const after=play(ready,attack)
    assert.deepEqual(after.mantle.fields.map(f=>f.hp),kind==='Ridge'?[1]:[])
    assert.equal(after.units[actorId].m.brambleRange,undefined)
    assert.deepEqual(play(match(),...after.history),after)
  })
}
