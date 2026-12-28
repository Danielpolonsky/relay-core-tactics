import {E} from './mantle-fixture.mjs'
import {scenario} from './mantle-scenarios.mjs'
import {validateBattleCommand} from '../server/battle-command-schema.mjs'
import data from '../dist/campaign/catalog.private.json' with {type:'json'}
import fixtures from './mantle-combat.json' with {type:'json'}

// Pin the board effects, not reducer events or equipped metadata. Re-run each
// comparison at the same level without the selected hook and with an unrelated
// cycle to catch effects leaking into actions that should not trigger them.
const cases=Object.entries(fixtures).map(([id,{active,control,delta}])=>{
 const f=scenario(id,false)
 const probes=delta.map(([key,field])=>key==='S'||key==='N'?{pool:'players',id:key,field}:{pool:'units',id:f[key].id,field})
 const initial=probes.map(({pool,id,field})=>f.s[pool][id][field]??null)
 const cycle={type:'cycle',cardId:f.s.players[f.s.activeTeam].hand[0]}
 return {id,create:on=>scenario(id,on).s,
  positive:{commands:(_,on)=>(on?active:control).map(validateBattleCommand),probes,active:delta.map(v=>v[2]),control:delta.map(v=>v[3])},
  negative:{commands:[cycle],probes,active:initial,control:initial}}
})
export default {engine:E,rows:data.rows,rulesId:data.rules.id,cases,all:false}
