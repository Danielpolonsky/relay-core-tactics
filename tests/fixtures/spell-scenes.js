// Eight real positions, one per card. The same file sets up the playable
// chooser and the checks. Positions are written for the caster's side; when the
// rival casts, sides and hexes are mirrored. The engine resolves everything.
// crew: [id, q, r, extra]. `full` adds units for the crowded version.
export const SCENES=[
 {id:'arc-network',card:'sig_volt_arc',name:'Arc Network',faction:'robots',tip:'Hazel takes the hit. It jumps to every enemy beside her.',actor:'volt',target:'hazel',
  us:[['volt',0,2],['patch',-2,2],['zip',2,1]],them:['squirrels',['hazel',1,-1],['pip',0,-1],['scout',2,-2],['bramble',-2,-1]],
  full:{us:[['bastion',1,1]],move:{patch:[-1,2],zip:[1,0],bramble:[2,-1]}}},
 {id:'shield-grid',card:'fac_grid',name:'Shield Grid',faction:'robots',tip:'Every ally within 2 gets 2 shield. Zip is out of range.',actor:'patch',
  us:[['patch',0,1],['volt',1,0],['bastion',-1,0],['zip',3,0]],them:['squirrels',['pip',0,-2],['bramble',2,-2]],
  full:{move:{zip:[1,1]},them:[['hazel',0,0],['scout',-1,-1]]}},
 {id:'snowdrift',card:'fac_rime_snowdrift',name:'Snowdrift',faction:'frost',tip:'Mycel already has 2 Chill, so this freezes them. Thorn is out of range.',actor:'rimeguard',
  us:[['rimeguard',0,1],['sleet',-2,2],['icicle',1,2]],them:['aliens',['vesper',1,-1],['mycel',-1,0,{chill:2}],['thorn',2,-3]],
  full:{us:[['drift',1,1]],them:[['leech',0,0]],move:{sleet:[-1,1],thorn:[0,-1]}}},
 {id:'shatter',card:'fac_rime_shatter',name:'Shatter',faction:'frost',tip:'Rook is frozen: the ice comes off and 4 damage lands.',actor:'rimeguard',target:'rook',
  us:[['rimeguard',0,1],['icicle',-2,2],['sleet',1,2]],them:['robots',['rook',2,-1,{frozen:1}],['zip',-1,-1],['patch',0,-2]],
  full:{us:[['drift',1,1]],them:[['coil',1,-1]],move:{icicle:[0,0],patch:[2,-2],zip:[3,-2],sleet:[1,0]}}},
 {id:'miasma',card:'fac_miasma',name:'Miasma',faction:'aliens',tip:'Each enemy within 2 gains 1 Spore and takes 1 damage. Zip is out of range.',actor:'vesper',
  us:[['vesper',0,1],['mycel',-2,2],['thorn',1,2]],them:['robots',['patch',1,-1],['rook',-1,0],['zip',2,-3]],
  full:{us:[['leech',1,1]],them:[['coil',0,0]],move:{zip:[0,-1],mycel:[-1,1]}}},
 {id:'host-rupture',card:'fac_rupture',name:'Host Rupture',faction:'aliens',tip:'Rook carries 3 Spores: all burst for 5 damage.',actor:'vesper',target:'rook',
  us:[['vesper',0,1],['thorn',-2,2],['mycel',1,2]],them:['robots',['rook',2,-1,{spores:3}],['patch',-1,-1],['zip',0,-2]],
  full:{us:[['leech',1,0]],them:[['coil',1,-1]],move:{mycel:[0,0],zip:[2,-2],patch:[3,-2]}}},
 {id:'bramble-trap',card:'sig_burrow_trap',name:'Bramble Trap',faction:'squirrels',tip:'Set it on the marked hex and end your turn. The rival walks in.',actor:'pip',hex:[0,-1],step:'patch',
  us:[['pip',0,1],['burrow',-1,2],['bramble',2,1]],them:['robots',['patch',1,-2],['rook',-1,-2],['zip',3,-3]],
  full:{us:[['scout',1,0]],them:[['coil',1,-1]],move:{rook:[-1,-1],burrow:[-1,1],bramble:[0,0]}}},
 {id:'pincer-attack',card:'fac_pincer',name:'Pincer Attack',faction:'squirrels',tip:'One enemy within 2, hit from both sides.',actor:'pip',target:'patch',
  us:[['pip',0,1],['bramble',-2,2],['scout',2,1]],them:['robots',['patch',1,-1],['coil',-1,-1],['zip',2,-3]],
  full:{us:[['burrow',1,1]],them:[['rook',0,0]],move:{bramble:[0,-1],scout:[2,-1],coil:[1,-2],zip:[2,-2]}}}
]
const other=t=>t==='S'?'N':'S'
// The library scenes are short, so their crowded version is worked out: both
// crews are topped up to four, on the free hexes closest to the action.
function fill(E,scene){
 const [foe,...them]=scene.them,taken=new Set([...[...scene.us,...them].map(u=>u[1]+','+u[2]),...[...Object.values(scene.ends||{}),...scene.keep||[]].map(p=>p.join())]),aim=scene.hex||[...scene.us,...them].find(u=>u[0]===scene.target)?.slice(1,3)||scene.us[0].slice(1,3)
 const span=(a,b)=>Math.max(Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1]),Math.abs(a[0]+a[1]-b[0]-b[1])),from=scene.us[0].slice(1,3),between=(q,r)=>span(from,[q,r])+span([q,r],aim)===span(from,aim) // the way there stays open
 const near=[];for(let q=-3;q<=3;q++)for(let r=-2;r<=2;r++){const d=Math.max(Math.abs(q-aim[0]),Math.abs(r-aim[1]),Math.abs(q+r-aim[0]-aim[1]));if(Math.abs(q+r)<=3&&d&&!taken.has(q+','+r)&&![[2,2],[-2,0],[2,0]].some(p=>p[0]===q&&p[1]===r)&&!between(q,r))near.push([d,Math.abs(r),q,r])}
 near.sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2]);const add=(faction,list)=>E.C.characters.filter(c=>c.faction===faction&&!c.isGeneral&&!list.some(u=>u[0]===c.id)).slice(0,Math.max(0,4-list.length)).map(c=>{const [,,q,r]=near.shift();return [c.id,q,r]})
 return {them:add(foe,them),us:add(scene.faction,scene.us)}
}
export function build(E,scene,{side='S',crowded=false,seed=11,change}={}){
 const x=crowded?scene.full||(scene.library?fill(E,scene):{}):{},[foe,...them]=scene.them,at=p=>side==='S'?{q:p[0],r:p[1]}:{q:-p[0],r:-p[1]}
 const move=x.move||{},teams={[side]:[...scene.us,...x.us||[]],[other(side)]:[...them,...x.them||[]]}
 const deck=(faction,list,card)=>{
  const d=structuredClone(E.C.assaultPresets.find(p=>p.faction===faction)),spare=E.C.characters.filter(c=>c.faction===faction).map(c=>c.id)
  d.characters=[...new Set([...list.map(c=>c[0]),...d.characters,...spare])].filter(id=>!E.CH[id].isGeneral).slice(0,Math.max(4,list.length))
  if(card&&!d.commonCards.includes(card))d.commonCards=[card,...d.commonCards.slice(1)]
  return E.completeDeck(d)
 }
 const decks={[side]:deck(scene.faction,teams[side],scene.card),[other(side)]:deck(foe,teams[other(side)])}
 const s=E.createMatch({objective:'assault',deploymentMode:'paid',mode:'solo',mapId:'atrium',south:decks.S,north:decks.N,firstTeam:side,seed,difficulty:'normal'})
 s.globalTurn=9;s.players[side].turnsStarted=5;s.players[other(side)].turnsStarted=4;s.players[side].energy=6
 for(const team of ['S','N'])for(const [id,q,r,more={}] of teams[team]){
  const p=move[id]||[q,r],u=s.units[team+':'+id];if(!u)throw Error(scene.id+': no '+id)
  Object.assign(u,{position:at(p),deployments:1,health:E.CH[id].maxHealth,...structuredClone(more),...id===scene.actor?scene.own:{}})
  // Crew with an order book of their own keep it from the moment they deploy.
  if(s.mantle){const m={...more.m,...id===scene.actor?scene.own?.m:{}};u.m={seq:++s.mantle.sequence,once:{},...m,...m.route&&{route:m.route.map(at)},...m.burr&&{burr:{owner:side+':'+scene.actor,expires:99}}};u.spores??=0;u.chill??=0}
  if(more.mark)u.mark={sourceTeam:other(team),expiresAfterSourceTurn:s.players[other(team)].turnsStarted+1}
  if(more.frozen)u.frozen={untilOwnerTurn:s.players[team].turnsStarted+1}
 }
 for(const [kind,q,r,more={}] of scene.fields||[])s.mantle.fields.push({kind,owner:side+':'+scene.actor,team:side,tiles:[at([q,r])],expires:s.globalTurn+2,...more})
 // The deck really holds the card. Bring it into the opening hand as if drawn.
 const p=s.players[side],card=Object.keys(s.cardInstances).find(k=>s.cardInstances[k].owner===side&&s.cardInstances[k].definitionId===scene.card)
 if(!card)throw Error(scene.card+' is not in the deck')
 if(!p.hand.includes(card)){const pile=Object.values(p).find(v=>Array.isArray(v)&&v!==p.hand&&v.includes(card));pile[pile.indexOf(card)]=p.hand[0];p.hand[0]=card}
 change?.(s,{side,at,unit:id=>s.units[side+':'+id]||s.units[other(side)+':'+id]})
 E.invariants(s);return s
}
// The order this scene is about, as the engine lists it. Nothing is invented.
export function order(E,s,scene,side='S'){
 const at=p=>side==='S'?{q:p[0],r:p[1]}:{q:-p[0],r:-p[1]},hex=scene.hex&&at(scene.hex),same=(id,name)=>id===side+':'+name||id===other(side)+':'+name
 const fits=a=>a.type==='play'&&s.cardInstances[a.cardId].definitionId===scene.card&&a.actorId===side+':'+scene.actor
  &&(!scene.target||same(a.targetId||a.hex&&!a.path&&E.at(s,a.hex)?.id,scene.target)||a.targetIds?.some(id=>same(id,scene.target)))
  &&(!scene.also||same(a.recipientId,scene.also)||a.targetIds?.length===2&&a.targetIds.some(id=>same(id,scene.also)))
  &&(!hex||(a.hex||a.path?.at(-1))&&E.eq(a.hex||a.path.at(-1),hex))
 // Some orders name only the first hex and settle the rest in numbered choices.
 // `ends` and `when` say which outcome is meant; the engine works each one out.
 const meant=a=>{if(!scene.ends&&!scene.when)return true;const v=E.apply(s,a),unit=id=>v.units[side+':'+id]||v.units[other(side)+':'+id];return Object.entries(scene.ends||{}).every(([id,p])=>unit(id).position&&E.eq(unit(id).position,at(p)))&&(!scene.when||scene.when(unit))}
 // Listing one card is much quicker than listing the whole turn.
 const held=scene.library&&s.players[side].hand.find(k=>s.cardInstances[k].definitionId===scene.card)
 return E.legalActions(s,held?{cardId:held,actorId:side+':'+scene.actor}:{}).filter(fits).find(meant)
}
// Whoever the trap is waiting for, stepping onto it.
export function step(E,s,scene,side='S'){
 const id=other(side)+':'+scene.step,z=(s.zones||[]).find(v=>v.kind==='mine'&&v.team===side);if(!z||s.activeTeam!==other(side))return
 return E.legalActions(s).filter(a=>a.actorId===id&&a.path?.length&&E.eq(a.path.at(-1),z.position)).sort((a,b)=>a.path.length-b.path.length)[0]
}
