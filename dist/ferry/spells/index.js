// Which effect plays for which card. An effect reads the outcome, so only this
// table changes when a card is added. Cards that are not listed keep the
// choreography in ferry/combat.js, unchanged.
//   tells   the engine events this effect draws by itself
//   release when the caster's gesture lets go, in the effect's own milliseconds
import {arcNetwork,shieldGrid} from './circuit.js'
import {snowdrift,shatter} from './rime.js'
import {miasma,hostRupture} from './bloom.js'
import {snare,snap,pincer,trapAtRest} from './bramble.js'
import {readOrder} from './brief.js'
import {Brush,Paths,Ink} from './kit.js'
const spell=(make,release,...tells)=>({make,release,tells:new Set(['damage',...tells])})
export const SPELLS={
 sig_volt_arc:spell(arcNetwork,300),
 fac_grid:spell(shieldGrid,150,'shield'),
 fac_rime_snowdrift:spell(snowdrift,150,'chill','freeze'),
 fac_rime_shatter:spell(shatter,130,'thaw','shatter'),
 fac_miasma:spell(miasma,250,'spore'),
 fac_rupture:spell(hostRupture,90,'consume'),
 sig_burrow_trap:spell(snare,90,'field'),
 fac_pincer:spell(pincer,90)
}
// Evolved orders carry extra choices. They do other things, so they keep today's look.
const PLAIN=new Set(['type','mode','cardId','actorId','targetId','hex','team'])
let on=true
export const use=v=>{on=!!v}
export const enabled=()=>on
const same=(a,b)=>a.q===b.q&&a.r===b.r
// An effect is decoration. If one cannot be read, the order plays as it always did.
export function forOrder(order){
 if(!on)return null
 try{return read(order)}catch(err){console.warn(err);return null}
}
function read({command,prev,next,E,xy}){
 let main=null;const traps=[]
 if(command.type==='play'&&Object.keys(command).every(k=>PLAIN.has(k))){
  const def=E.matchCardDefinition(prev,command.cardId),s=SPELLS[def?.id]
  if(s&&E.entity(prev,command.actorId)?.position){
   const effect=def.effect,own=effect.target==='self'
   const brief=readOrder({command,prev,next,E,xy,tells:s.tells,radius:own?Math.max(0,...effect.ops.map(o=>o.radius||0)):0,sight:own&&!!effect.requiresLOS})
   main={...s.make(brief),release:s.release,tells:s.tells,goal:brief.to}
  }
 }
 // A set trap answers on whatever move brings an enemy onto it.
 const gone=(prev.zones||[]).filter(z=>z.kind==='mine'&&!(next.zones||[]).some(v=>same(v.position,z.position)&&v.team===z.team))
 next.events.forEach((e,i)=>{
  if(e.type!=='fieldTriggered'||e.kind!=='mine')return
  const near=next.events.slice(0,i).findLast(d=>d.unitId===e.unitId&&['damage','fieldTriggered'].includes(d.type)),hit=near?.type==='damage'?near:null
  const spot=hit?.position||E.entity(next,e.unitId)?.position,at=gone.findIndex(z=>spot&&same(z.position,spot)),zone=at<0?gone.shift():gone.splice(at,1)[0]
  if(!zone)return
  const p=xy(zone.position),u={id:e.unitId,...p,hex:E.key(zone.position),damage:hit?.amount||0}
  traps.push({...snap({units:[u],seed:u.hex}),unitId:e.unitId,at:p,hit})
 })
 return main||traps.length?{main,traps,pens:{Brush,Paths}}:null
}
// The set trap, for as long as the engine keeps the field on the board.
const drawn=new Map()
export function field(zone,key){
 if(!on||zone.kind!=='mine')return ''
 if(!drawn.has(key)){const ink=new Ink();trapAtRest({x:0,y:0},key).paint(0,ink);drawn.set(key,ink.html)}
 return `<g data-trap="${key}">${drawn.get(key)}</g>`
}
