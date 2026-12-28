// Finished matches played by the release engine and bot. Seeds are fixed, so
// every run rebuilds the same boards. Nothing here touches an account.
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import * as E from '../dist/engine.js'
import {chooseAction} from '../dist/bot.js'
const content=JSON.parse(fs.readFileSync(new URL('../dist/content.json',import.meta.url)))
E.configure(content)
const preset=id=>structuredClone(content.assaultPresets.find(p=>p.id===id))
const pairs=[['assault_circuit_engine','assault_bloom_colony'],['assault_rime_control','assault_bramble_pack'],['assault_bramble_stash','assault_rime_shatter'],['assault_bloom_rift','assault_circuit_foundry']]
export function play(seed,south,north){
 const initial=E.createMatch({objective:'assault',mode:'solo',difficulty:'easy',seed,firstTeam:'S',south:preset(south),north:preset(north)})
 let state=initial,before=initial
 for(let i=0;i<900&&state.phase!=='ended';i++){
  before=state
  state=E.apply(state,chooseAction(state,{difficulty:'easy'}))
 }
 if(state.phase!=='ended')throw new Error('Match did not finish: '+seed)
 return {initial,before,state}
}
export function build(file){
 const found={}
 for(let seed=1;seed<40&&!(found.win&&found.loss);seed++){
  const [s,n]=pairs[seed%pairs.length],m=play(seed,s,n)
  if(m.state.resultReason!=='generalDefeated')continue
  // A win must end on the player's own order so the browser can play it.
  if(m.state.winner==='S'&&m.before.activeTeam==='S')found.win??={seed,...m}
  if(m.state.winner==='N')found.loss??={seed,...m}
 }
 const base=found.loss.initial
 found.concede={initial:base,state:E.apply(base,{type:'concede',team:'S'})}
 fs.mkdirSync(path.dirname(file),{recursive:true})
 fs.writeFileSync(file,JSON.stringify(found))
 return found
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const f=build(process.argv[2])
 for(const [k,m] of Object.entries(f))console.log(k,m.seed??'',m.state.winner,m.state.resultReason,'round',Math.ceil(m.state.globalTurn/2),E.general(m.state,'S').characterId,E.general(m.state,'S').health,E.general(m.state,'N').health)
}
