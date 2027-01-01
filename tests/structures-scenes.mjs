// One staged position for each structure: it is built at the centre, the rival passes, and its owner's turn begins.
import assert from 'node:assert/strict'
import * as E from '../dist/engine.js'
import C from '../dist/content.json' with {type:'json'}
E.configure(C)
const crews={robots:['architect','solder','volt','patch'],aliens:['grafter','brood','prism','vesper'],squirrels:['hazel','waykeeper','pip','tuck'],frost:['whiteout','cairn','sleet','hail']}
const p=(q,r)=>({q,r}),center=p(0,0)
// What each one needs around it to have something to do at the start of a turn. Those left out only stand, link, open or guard.
export const WORK={relay_pylon:{power:1},charge_generator:{power:1},spore_organ:{},mycel_root:{hurt:1},living_husk:{},acorn_cache:{hurt:1},signal_press:{power:1},weld_station:{power:1,broken:1},fang_bloom:{spores:3},tendril_pit:{spores:3},shell_nursery:{hurt:1},brood_lantern:{spores:3},
 nut_granary:{},quill_ballista:{},briar_fence:{},field_kitchen:{hurt:1},rime_spire:{},shard_mortar:{chill:2},hearth_lodge:{cold:2},snow_bastion:{},weather_station:{alone:1},ice_cairn:{},hail_bell:{}}
export function scene(id){
 const d=E.CH[id],need=WORK[id]||{},faction=d.faction,plan=d.builderId?null:C.cards.find(c=>c.effect?.buildingId===id),cards=plan?[plan.id]:[]
 const s=E.createMatch({objective:'assault',mode:'local',deploymentMode:'paid',south:E.completeDeck({characters:crews[faction],commonCards:cards}),north:{characters:['patch','loom','solder','volt']},seed:7})
 s.globalTurn=9;Object.assign(s.players.S,{turnsStarted:5,energy:6});s.players.N.turnsStarted=4
 const spots={S:[p(-1,0),p(-1,1),p(-3,3),p(-4,4)],N:need.alone?[p(3,-1),p(3,-2),p(3,-3),p(4,-4)]:[p(0,-1),p(1,-1),p(3,-3),p(4,-4)]}
 for(const t of ['S','N'])s.players[t].characterIds.forEach((c,i)=>{const u=s.units[t+':'+c];Object.assign(u,{position:spots[t][i],health:E.unitMaxHealth(u),deployments:1,m:{seq:++s.mantle.sequence,once:{}},spores:t==='N'&&need.spores||0,chill:t==='N'&&need.chill||t==='S'&&need.cold||0});if(t==='S'&&need.hurt)u.health-=2})
 const actorId='S:'+(d.builderId||crews[faction][0])
 if(plan){const h=s.players.S,card=Object.keys(s.cardInstances).find(k=>s.cardInstances[k].owner==='S'&&s.cardInstances[k].definitionId===plan.id);if(!h.hand.includes(card)){for(const k of ['drawPile','discardPile'])h[k]=h[k].filter(x=>x!==card);h.drawPile.push(h.hand.pop());h.hand.push(card)}}
 // The builder stands beside the site.
 {const u=s.units[actorId],at=u.position,other=Object.values(s.units).find(v=>v.position?.q===-1&&v.position.r===0);if(other!==u){other.position=at;u.position=p(-1,0)}}
 let action=E.legalActions(s).find(a=>a.actorId===actorId&&(plan?a.type==='play'&&a.mode!=='basic'&&s.cardInstances[a.cardId]?.definitionId===plan.id:a.type==='construct')&&((a.hex&&a.hex.q===0&&a.hex.r===0)||a.hexes?.some(h=>h.q===0&&h.r===0)))
 assert(action,id+' can be built')
 const commands=[action],events=[]
 // Power, and something broken to mend: a generator that already stands beside it.
 if(need.power&&id!=='charge_generator'){
  const spare=Object.keys(s.cardInstances).find(k=>s.cardInstances[k].owner==='S'&&k!==action.cardId&&!s.players.S.hand.includes(k))
  s.buildings={'S:bgen':{id:'S:bgen',characterId:'charge_generator',kind:'generator',isBuilding:true,team:'S',position:p(0,1),health:need.broken?1:E.CH.charge_generator.maxHealth,shield:0,spores:0,mark:null,cardId:spare,readyAtOwnerTurn:1}}
 }
 let state=E.apply(s,action);const uid=Object.values(state.buildings).find(b=>b.characterId===id&&b.position.q===0&&b.position.r===0).id
 // The rival passes, then our turn begins.
 for(let i=0;i<2;i++){commands.push({type:'end'});state=E.apply(state,{type:'end'});events.push(...state.events||[])}
 return {initial:s,commands,state,events,uid}
}
