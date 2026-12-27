// Counterfactual using matched games from assault-study. Keep the ranked
// shield and energy. Only the second player's first order is constrained
// to their ordinary opening unit AND hex. Both are legal in both rulesets.
// node tools/assault-reply.mjs <study.jsonl> <new-private-result.jsonl>
import assert from 'node:assert/strict'
import {readFileSync,appendFileSync} from 'node:fs'
import * as E from '../dist/engine.js'
import {edgeBotOrder} from '../server/edge-bot.mjs'
import {assaultFixture} from './assault-fixture.mjs'
const [file,out]=process.argv.slice(2)
assert(file&&out)
const rows=readFileSync(file,'utf8').trim().split('\n').map(JSON.parse)
const key=r=>JSON.stringify([r.seed,r.mapId,r.firstTeam,r.seats])
const controls=new Map(rows.filter(r=>!r.rankedOpening).map(r=>[key(r),r]))
assert.equal(controls.size*2,rows.length)
function reply(row){
 let s=assaultFixture(row)
 for(let i=0;i<40&&s.activeTeam===s.firstTeam;i++)s=E.apply(s,edgeBotOrder(s))
 assert.notEqual(s.activeTeam,s.firstTeam)
 const order=edgeBotOrder(s)
 assert.equal(order.type,'deploy')
 assert.equal(row.opens[s.activeTeam].line[0],'deploy/'+s.units[order.unitId].characterId)
 return {s,order}
}
let total=0,changed=0
for(const ranked of rows.filter(r=>r.rankedOpening)){
 const control=controls.get(key(ranked))
 assert(control&&controls.delete(key(ranked)))
 const a=reply(control),b=reply(ranked),team=b.s.activeTeam
 assert.deepEqual(a.s.history,b.s.history)
 assert.deepEqual(a.s.players[team].hand,b.s.players[team].hand)
 assert.equal(b.s.players[team].energy,a.s.players[team].energy+1)
 const same=a.order.unitId===b.order.unitId&&a.order.hex.q===b.order.hex.q&&a.order.hex.r===b.order.hex.r
 let winner=ranked.winner
 if(!same){
  changed++
  let s=E.apply(b.s,a.order)
  E.invariants(s)
  while(s.phase!=='ended'){
   assert(s.history.length<600)
   s=E.apply(s,edgeBotOrder(s))
   E.invariants(s)
  }
  assert.deepEqual(s.history.reduce((m,c)=>E.apply(m,c),assaultFixture(ranked)),s)
  winner=s.winner
 }
 const {seed,mapId,seats,firstTeam}=ranked
 const result={seed,mapId,seats,firstTeam,reply:seats[team==='S'?0:1],same,
  ordinary:a.order,ranked:b.order,winners:[control.winner,ranked.winner,winner]}
 appendFileSync(out,JSON.stringify(result)+'\n',{flag:total?'a':'wx',mode:0o600})
 total++
}
assert.equal(controls.size,0)
console.log({pairs:total,replayedWithDifferentDeployment:changed})
