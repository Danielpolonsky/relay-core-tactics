import * as HUD from '../family/hud.js';
import * as Engine from '../engine.js';
import {orderLabel} from '../mantle/rules.js';
// Battle-side client adapter. No invented command payloads: the caller passes
// exact engine-produced orders, the view only describes/selects them.
import {dirs,reservedApproach} from '../engine.js';
export const BASE_ORDER_KEYS=new Set(['type','action','mode','actorId','unitId','cardId','targetId','targetIds','recipientId','hex','hexes','path','buildingId','exitId']);
export const STANDING_TYPES=Object.freeze(['mantleOrder','passiveOrder','bloomOrder','nominateMender','brambleRelease','packTransfer','ownedBrambleMove']);
const validSeat=t=>t==='S'||t==='N';
const capWords=x=>String(x||'').replace(/([a-z0-9])([A-Z])/g,'$1 $2').replace(/[_-]+/g,' ').replace(/^./,v=>v.toUpperCase());
const isHex=x=>x&&typeof x==='object'&&Number.isInteger(x.q)&&Number.isInteger(x.r);
export const hexText=p=>isHex(p)?'Lily '+p.q+', '+p.r:'';
const entity=(s,id)=>s.units?.[id]||s.buildings?.[id];
const defFor=(s,c)=>s.cardInstances?.[c.cardId]?.definitionId;
export function isVariant(c){return !!c&&(STANDING_TYPES.includes(c.type)||Object.keys(c).some(k=>!BASE_ORDER_KEYS.has(k)));}
// A plain Move can cross a trap or set up Drift's lane without a variant payload.
function crossedZones(s,c){
 if(c.action!=='step'||!s.zones?.length)return [];
 return c.path.filter(p=>s.zones.some(z=>z.team!==s.activeTeam&&Engine.eq(z.position,p)));
}
export function needsOrderChoice(s,actions){
 if(actions.some(isVariant)||s.familyVersion===1&&actions.some(c=>HUD.shelf(s,c)))return true;
 if(actions.length<2)return false;
 const hazards=c=>crossedZones(s,c).map(Engine.key).join('|');
 const first=reservedApproach(s,actions[0]),zones=hazards(actions[0]);
 return actions.some(c=>{
  const via=reservedApproach(s,c);
  return via?.q!==first?.q||via?.r!==first?.r||hazards(c)!==zones;
 });
}
export const uniqueOrders=orders=>[...new Map(orders.map(o=>[JSON.stringify(o),o])).values()];
const tryLegal=(E,s,o)=>{try{return E.legalActions(s,{...o,includeCrewEvolutions:true});}catch{return [];}};
export function battleOrders(E,s,request={}){return s.collectionRules||s.mantle?uniqueOrders(tryLegal(E,s,request)):E.legalActions(s,request);}
export const endOrders=(E,s)=>uniqueOrders([{type:'end'},...battleOrders(E,s,{mode:'end'}).filter(c=>c.type==='end'&&isVariant(c))]);
// Build only the selected combination. The engine supplies every individual
// choice and remains the authority on whether the combined command is legal.
export function bramblePlan(orders,indices){
 const single=c=>c?.type==='end'&&c.brambleOrders?.length===1&&Object.keys(c).length===2?c.brambleOrders[0]:null;
 if(!indices.length||!single(orders[indices[0]]))return null;
 const groups=new Map();
 orders.forEach((c,i)=>{
  const step=single(c);if(!step)return;
  if(!groups.has(step.actorId))groups.set(step.actorId,[]);
  groups.get(step.actorId).push(i);
 });
 if(groups.size<2)return null;
 const choices=indices.map(i=>single(orders[i]));
 if(choices.some(v=>!v)||new Set(choices.map(v=>v.actorId)).size!==indices.length||indices.length>4)throw Error('Choose one order per crew member.');
 return {groups:[...groups.values()],command:indices.length===1?orders[indices[0]]:{type:'end',brambleOrders:choices}};
}
// Standalone/deliberate order drawer. Ordinary board controls need only their
// contextual subsets. The drawer enumerates exactly legal evolution and
// standing orders (including choices with an independent supporting target).
export function availableEvolutionOrders(E,s){
 if(!(s.collectionRules||s.mantle)||s.phase!=='actions')return[];
 return uniqueOrders([...battleOrders(E,s,{includeCycle:false}),...endOrders(E,s)]).filter(c=>isVariant(c));
}
export function displayCatalog(data){
 const label=s=>s.replace(/\bZip\b/g,'Kiro').replace(/\bJab(s?)\b/g,'Attack$1').replace(/\ba Attack\b/g,'an Attack');
 for(const row of data.rows)for(const milestone of row.milestones||[])for(const choice of milestone.choices||[]){
  for(const field of ['name','summary','linkReason'])if(typeof choice[field]==='string')choice[field]=label(choice[field]);
 }
 return data;
}
export function indexCatalog(rows=[]){return Object.fromEntries(rows.flatMap(r=>(r.milestones||[]).flatMap(m=>(m.choices||[]).map(ch=>[ch.id,{...ch,itemId:r.id,level:m.level}]))));}
const tagHooks={bown:'brambleOwned',brambleSpell:'brambleCommon',packOrder:'brambleOrder',supplyOrder:'brambleSupply',circuitVariant:'circuitFinal',circuitArea:'circuitArea',circuitSupport:'circuitSupport',railOrder:'rail',bloomField:'bloomField',burstOrder:'bloomBurst',colonySpell:'colonySpell',crossfire:'cross',empOrder:'emp',fieldRepair:'repair',formation:'formation',overload:'overload',purgeOrder:'purge',scramble:'scramble',shoveOrder:'shove',swapOrder:'swap'};
const singleHooks={healSplit:'heal.splitBudget',pressureDressing:'heal.pressureGuard',returnVisit:'heal.returnVisit',evacHex:'heal.evacuate',medicalOriginId:'patch.fieldMedic',menderPatientId:'patch.reserveMenderOnMove',bankMender:'patch.nightShift',rubbleAdvance:'ram.rubbleAdvance'};
const tagTitle={bown:'Signature technique',brambleSpell:'Signature technique',packOrder:'Pack tactic',supplyOrder:'Supply order',circuitVariant:'Circuit technique',circuitArea:'Circuit field',circuitSupport:'Circuit support',railOrder:'Rail technique',bloomField:'Bloom field',burstOrder:'Bloom burst',colonySpell:'Colony technique',crossfire:'Crossfire',empOrder:'EMP field',fieldRepair:'Repair technique',formation:'Formation',overload:'Overload',purgeOrder:'Purge',scramble:'Scramble',shoveOrder:'Shove',swapOrder:'Exchange',rimeCross:'Use reserved crossing',rimeLookout:'Borrow cold lookout',rimeSight:'Borrow cold sight',rimeLane:'Use reserved route',brambleLookout:'Borrow lookout',brambleSight:'Borrow lookout',bramblePass:'Pass reserved effect',bloomSight:'Borrow colony sight',bloomWatch:'Use watched target',railBreach:'Borrow rail sight',circuitSight:'Borrow circuit sight',sightOrder:'Use reserved sight',royalRoadPath:'Royal Road',rubbleAdvance:'Rubble advance',dischargeAim:'Use stored discharge aim',medicalOriginId:'Use Mender origin',menderPatientId:'Reserve Mender patient',bankMender:'Bank Mender',returnVisit:'Return visit',healSplit:'Split healing',pressureDressing:'Pressure dressing',evacHex:'Evacuate patient',end:'End turn'};
const standingTitle={passiveOrder:'Crew stance',bloomOrder:'Colony stance',nominateMender:'Nominate Mender patient',brambleRelease:'Release reserved dose',packTransfer:'Pass reserved effect',ownedBrambleMove:'Use reserved movement'};
function equipped(s,c,copy){const actors=[s.units?.[c.actorId],s.units?.[c.unitId],s.cardInstances?.[c.cardId]];for(const a of Object.values(s.units||{}))if(a.team===s.activeTeam)actors.push(a);return [...new Set(actors.flatMap(a=>a?.training?.evolutions||[]))].map(id=>copy[id]).filter(Boolean);}
function directIDs(x,copy,out){if(typeof x==='string'){if(copy[x])out.add(x);return;}if(x&&typeof x==='object')Object.values(x).forEach(v=>directIDs(v,copy,out));}
export function choiceRows(s,c,copy={}){
 if(!isVariant(c))return[];const ids=new Set();directIDs(c,copy,ids);
 if(c.mantle)for(const id of s.cardInstances[c.cardId]?.training?.evolutions||[])if(copy[id]&&orderLabel(c)?.includes(id))ids.add(id);
 const choices=equipped(s,c,copy),card=defFor(s,c),actor=s.units?.[c.actorId]?.characterId;
 const findHook=(hook,item)=>choices.filter(r=>r.hook===hook&&(!item||r.itemId===item)).forEach(r=>ids.add(r.id));
 for(const [key,v]of Object.entries(c)){
  if(singleHooks[key]&&v)findHook(singleHooks[key],key==='bankMender'?'patch':undefined);
  if(key==='dash'&&v){if(v.dropShield)findHook('dash.leaveShield',card);if(v.clearMark)findHook('dash.shedMark',card);if(v.allyStep){const hook=v.allyStep.from==='departure'?'dash.departureHandoff':v.allyStep.from==='vacated'?'dash.followThrough':'dash.shareStep';findHook(hook,card);if(!ids.size&&v.allyStep.from==='arrival')findHook('dash.departureHandoff',card);}}
  const h=tagHooks[key],k=v?.kind||v?.k;if(!h||typeof k!=='string'||!card)continue;
  // Numeric slot codes and explicitly bound tactic keys, not fuzzy name guessing.
  if(/^[123][ab]$/.test(k)){const id=card+'.'+k[0]+'.'+k[1];if(copy[id])ids.add(id);continue;}
  for(const r of choices)if(r.itemId===card&&(r.hook===h+'.'+k||r.hook===h+'.'+card+'.'+k))ids.add(r.id);
 }
 if(c.type==='nominateMender')findHook('patch.menderTriageTarget','patch');
 if(c.type==='ownedBrambleMove'&&actor)for(const r of choices)if(r.itemId?.startsWith('sig_')&&r.hook?.startsWith('brambleOwned.')&&r.hook.endsWith('.'+c.k))ids.add(r.id);
 return [...ids].map(id=>copy[id]).filter(Boolean);
}
// End choices render before the optional catalog request resolves. Keep the
// small set of standing response names here, checked against the catalog.
const endNames={
 "patch.3.b":"Night Shift", "hazel.1.a":"Forager's care", "hazel.1.b":"First aid",
 "hazel.2.a":"Field Care", "hazel.2.b":"Harvest keeper", "hazel.3.b":"Forager's basket",
 "willow.1.b":"Refuge", "willow.2.a":"Field Care", "willow.2.b":"Orchard Beacon",
 "willow.3.b":"Trailkeeper", "bramble.1.a":"Bark guard", "bramble.1.b":"Briar cover",
 "bramble.2.a":"Stand Guard", "bramble.3.b":"Thicket line", "oak.1.a":"Oak ward",
 "oak.1.b":"Rooted guard", "oak.2.a":"Field Tactics", "oak.2.b":"Fallen bough",
 "oak.3.b":"Canopy rotation", "rimeguard.1.a":"Interpose", "rimeguard.1.b":"Brace",
 "rimeguard.2.a":"Stand Guard", "rimeguard.2.b":"Snowbound", "rimeguard.3.a":"Shield rotation",
 "rimeguard.3.b":"Long winter", "permafrost.1.a":"Planted feet", "permafrost.1.b":"Icicle guard",
 "permafrost.2.a":"Stand Guard", "permafrost.3.a":"Footing strike", "glaze.1.a":"Ice mirror",
 "glaze.2.a":"Shield Transfer", "glaze.2.b":"Clear pane", "whiteout.2.a":"Marked Route",
 "whiteout.2.b":"Hidden warmth", "loom.2.b":"Loose stitch", "spark.2.b":"Cold solder",
 "spark.3.b":"Capacitor duel", "fuse.2.a":"Marked Route", "fuse.3.b":"Controlled burn",
 "glint.2.a":"Clear Sight", "glint.2.b":"Edge light", "hook.1.b":"Anchor guard",
 "hook.2.a":"Change Position", "hook.3.b":"Life line", "volt.1.a":"Charge bank",
 "volt.2.a":"Shield Transfer", "volt.2.b":"Spark reserve", "volt.3.b":"Power exchange",
 "bastion.1.a":"Anchor plate", "bastion.1.b":"Stand fast", "bastion.2.a":"Shield Transfer",
 "bastion.2.b":"Fortress duty", "bastion.3.b":"Last brace", "sentinel.1.a":"Power watch",
 "sentinel.1.b":"Power sink", "sentinel.2.a":"Stand Guard", "sentinel.2.b":"Power surge",
 "sentinel.3.a":"Circuit patrol", "sentinel.3.b":"Sanctuary"
};
function endTitle(c,copy){
 if(!isVariant(c))return 'End turn normally';
 const ids=(c.brambleOrders||[]).map(o=>o.choice.id);
 if(c.rimeOrder)ids.push(c.rimeOrder.choice.id);
 if(c.circuitOrder)ids.push(c.circuitOrder.id);
 if(c.bankMender)ids.push('patch.3.b');
 const fallback='End with crew order';
 return ids.map(id=>Object.hasOwn(endNames,id)?copy[id]?.name||endNames[id]:fallback).join(' + ')||fallback;
}
export function orderTitle(s,c,C,copy={}){
 const familyTitle=HUD.title(s,c,C);if(familyTitle)return familyTitle;
 if(c.mantle||c.type==='mantleOrder'){
  const title=orderLabel(c)?.replace(/[a-z_]+\.[123]\.[ab]/g,id=>copy[id]?.name||'Evolution');
  if(title)return title;
 }
 if(c.type==='end')return endTitle(c,copy);
 const rows=choiceRows(s,c,copy);if(c.rimeField?.id==='sig_drift_froststep.2.a'&&isHex(c.rimeField.origin)){const partner=entity(s,c.rimeField.unit),name=C.characters.find(x=>x.id===partner?.characterId)?.name||'Ally';return (rows[0]?.name||'Mirror Blink')+' · '+name+' via '+hexText(c.rimeField.origin);}
 if(rows.length)return rows.map(r=>r.name).join(' + ');
 if(STANDING_TYPES.includes(c.type))return standingTitle[c.type];
 for(const k of Object.keys(c))if(tagTitle[k]&&k!=='end')return tagTitle[k];
 if(c.dash)return 'Dash technique';
 if(c.type==='play')return 'Printed '+(C.cards.find(d=>d.id===defFor(s,c))?.name||'card');
 if(c.type==='general')return 'General command';
 return ({deploy:'Deploy',thaw:'Thaw',travel:'Travel',structure:capWords(c.action),basic:{step:'Move',jab:'Attack',handoff:'Pass core'}[c.action]})[c.type]||'Order';
}
export function orderGroup(s,c,C){
 const who=entity(s,c.actorId||c.unitId),d=who&&[...C.characters,...C.generals,...C.buildings].find(v=>v.id===who.characterId);
 return c.type==='end'?'End of turn':c.type==='play'?(d?.name||'Crew')+' · '+(C.cards.find(x=>x.id===defFor(s,c))?.name||'Card'):(d?.name||'Crew')+' · '+(STANDING_TYPES.includes(c.type)?'Standing orders':({basic:{step:'Move',jab:'Attack',handoff:'Pass'}[c.action],general:'General command',deploy:'Deployment',travel:'Travel',structure:capWords(c.action),thaw:'Thaw'})[c.type]||'Orders');
}
export function drawChoice(c){
 if(c.bown?.k==='drawPick'&&[0,1].includes(c.bown.i))return{id:'sig_scout_signal.1.a',index:c.bown.i,kind:'draw'};
 if(c.bloomSpell?.id==='sig_oracle_vision.1.a'&&[0,1].includes(c.bloomSpell.index))return{id:c.bloomSpell.id,index:c.bloomSpell.index,kind:'draw'};
 if(c.bloomCrew?.id==='oracle.1.a'&&[0,1].includes(c.bloomCrew.index))return{id:c.bloomCrew.id,index:c.bloomCrew.index,kind:'draw'};
 if(c.rimeSignature?.id==='sig_whiteout_deepfreeze.2.b')return{id:c.rimeSignature.id,bottom:c.rimeSignature.bottom,kind:'bottom'};
 return null;
}
// Only call for an exact current legal command. Do not reveal generic draw
// previews, any unchosen tail, any enemy order, or raw hidden-instance IDs.
export function ownDrawFaces(s,c,view,{online=false,preview=null,replay=false,legal=false}={}){
 const q=drawChoice(c);if(!legal||replay||!q||!validSeat(view)||s.phase!=='actions'||s.activeTeam!==view||s.cardInstances?.[c.cardId]?.owner!==view||s.units?.[c.actorId]?.team!==view)return null;
 const draw=s.players[view]?.drawPile;if(!draw||draw.length<2)return null;
 let faces;
 if(online&&q.kind==='draw'){
  if(!preview?.choiceIds?.includes(q.id))return null;
  faces=[0,1].map(index=>({index,definitionId:preview.faces?.find(f=>f.index===index)?.definitionId}));
 }else faces=draw.slice(0,2).map((id,index)=>({index,definitionId:s.cardInstances?.[id]?.owner===view?s.cardInstances[id].definitionId:null}));
 if(faces.some(f=>typeof f.definitionId!=='string'))return null;
 const index=q.kind==='draw'?q.index:draw.slice(0,2).indexOf(q.bottom);if(index<0)return null;
 return{faces,drawIndex:q.kind==='draw'?index:1-index,bottomIndex:q.kind==='draw'?1-index:index};
}
const roleKeys={actorId:'Acts',unitId:'Crew',targetId:'Target',targetIds:'Targets',recipientId:'Recipient',buildingId:'Building',exitId:'Exit',via:'Via',helperId:'Helper',secondId:'Second target',who:'Crew',t:'Target',u:'Crew',v:'Other target',peer:'Teammate',vId:'Other target',target:'Target',otherId:'Other crew',menderPatientId:'Patient',medicalOriginId:'Cast from',p:'Destination',hex:'Destination',hexes:'Sites',skip:'Spare tile',origin:'Origin',from:'From',to:'To',path:'Route',l:'Route',royalRoadPath:'Royal route',evacHex:'Evacuation lily',amount:'Amount',n:'Amount',phase:'Timing',status:'Status to clear',mode:'Method',dir:'Direction'};
const rawNever=new Set(['mantle','plan','id','cardId','choiceId','type','k','kind','index','i','bottom','top','ownerId','sourceId','source','turn','life','receipt','definitionId','bankMender','circuitSight','bloomWatch','bloomSight','railBreach','rubbleAdvance']);
const bankLabel=action=>action==='step'?'Move':action==='jab'?'Attack':null;
// The engine tests previous position + direction against the trap hex.
function trapOrigin(tile,dir){
 if(!isHex(tile)||!dirs.some(d=>d.q===dir?.q&&d.r===dir?.r))return null;
 return hexText({q:tile.q-dir.q,r:tile.r-dir.r});
}
const alliedEntry=how=>how==='disarm'?'Disarms trap':how==='keep'?'Leaves trap armed':null;
export function orderTargets(s,c,C){
 const rows=[],hexes=[],actors=[],names=Object.fromEntries([...C.characters,...C.generals,...C.buildings].map(x=>[x.id,x.name]));const seen=new Set();
 function add(key,text){const token=key+'|'+text;if(text&&!seen.has(token)){seen.add(token);rows.push({label:key,text});}}
 function visit(v,key='',outer=false){
  if(key==='rimeSignature'&&v?.id==='sig_hail_storm.2.a'&&['ray','ring'].includes(v.shape)){
   add('Shape',v.shape==='ring'?'Chill ring':'Damage ray');
   if(v.shape==='ring')return; // dir=0 is required by the engine but the ring has no direction.
  }
  if(v==null||rawNever.has(key)||key==='action'||key==='mode'&&outer)return;
  if(isHex(v)){hexes.push({key:roleKeys[key]||'Lily',pos:{q:v.q,r:v.r}});add(roleKeys[key]||'Lily',hexText(v));return;}
  if(typeof v==='string'){
   const u=entity(s,v);if(u){actors.push(v);add(roleKeys[key]||'Crew', (u.team===s.activeTeam?'Your ':'Rival ')+(names[u.characterId]||'crew'));return;}
   // Only explicitly enumerated public method/status choices. Never print arbitrary strings or hidden IDs.
   if(['phase','status','mode','from','dir'].includes(key)&&/^[a-z][a-zA-Z -]{0,23}$/.test(v))add(roleKeys[key]||capWords(key),capWords(v));return;
  }
  if(typeof v==='number'){if(['amount','n','dir','steps','count','damage','shield','spores'].includes(key))add(roleKeys[key]||capWords(key),String(v));return;}
  if(typeof v==='boolean')return;
  if(Array.isArray(v)){if(v.length&&v.every(isHex)){hexes.push(...v.map(pos=>({key:roleKeys[key]||'Route',pos:{q:pos.q,r:pos.r}})));add(roleKeys[key]||'Route',v.map(hexText).join(' → '));return;}v.forEach(f=>visit(f,key));return;}
  if(typeof v==='object')for(const [k,x]of Object.entries(v))visit(x,k);
 }
 for(const p of crossedZones(s,c))add('Enemy field',hexText(p));
 const approach=reservedApproach(s,c);
 if(approach){
  const actor=s.units[c.actorId];
  const label=actor.characterId==='dart'?'Retreat to':actor.training.hooks['rimeCrew.drift.1.a']?'Lane starts at':'Ice Skate setup';
  add(label,hexText(approach));
 }
 const spell=c.brambleSpell,pack=c.packOrder,card=defFor(s,c);
 // Several crews share a response name. Show the owner for Circuit as
 // Bramble and Rime already do through actorId, without echoing raw IDs.
 if(c.type==='end'&&c.circuitOrder)visit(c.circuitOrder.ownerId,'actorId');
 const bloom=c.bloomSpell;
 if(['sig_wisp_veil.1.b','sig_nexus_awakening.1.b'].includes(bloom?.id)&&['mark','root','spores','cold'].includes(bloom.st))add('Clear',capWords(bloom.st));
 if(bloom?.id==='sig_brood_chorus.3.a'&&['hit','spore'].includes(bloom.hold))add('On entry',bloom.hold==='hit'?'Damage':'Spores');
 if(card==='sig_burrow_trap'&&spell?.k==='oneWay'&&Number.isInteger(spell.direction)){
  add('Entry from',trapOrigin(c.hex,dirs[spell.direction]));
 }
 if((card==='sig_burrow_trap'&&spell?.k==='letPass')||(card==='sig_scout_ambush'&&spell?.k==='friendSafe')){
  add('Allied entry',alliedEntry(spell.how));
 }
 if(card==='fac_rally'&&pack){
  const slot=bankLabel(pack.slot);
  if(['wait','bank','handoff'].includes(pack.k))add('Reserve',slot);
  if(pack.k==='divide')add('Refresh on target',slot);
  if(pack.k==='redirect')add('Refresh on teammate',slot);
  if(pack.k==='protect')add('Give up',slot);
 }
 if(c.type==='packTransfer'&&s.units?.[c.actorId]?.team===s.activeTeam)add('Pass',bankLabel(s.units[c.actorId].packReserve?.slot));
 if(c.circuitVariant?.k==='3a'&&defFor(s,c)==='sig_scatterburst'&&typeof c.circuitVariant.ignoreAlly==='boolean'){
  add('Primer',c.circuitVariant.ignoreAlly?'Ignore first allied entry':'Trigger on allied entry');
 }
 if(c.circuitSupport?.kind==='bank')add('Reserve',bankLabel(c.circuitSupport.action));
 for(const [k,v]of Object.entries(c))visit(v,k,true);
 if(s.familyVersion===1)HUD.explain(Engine,s,c,rows,hexes);
 return {rows,hexes,actors:[...new Set(actors)]};
}
// Supplement only the primary focus for commands whose target is encoded in an
// alternate payload. Other legal secondary choices stay selectable in the sheet.
export function alternativeFocus(s,c){
 const sites=HUD.sites(Engine,s,c);if(sites)return sites;
 if(c.type==='ownedBrambleMove'&&isHex(c.p))return[c.p];
 if(c.generalEvolution?.hex&&!c.targetId)return[c.generalEvolution.hex];
 const v=c.bown||c.brambleSpell||c.packOrder;
 if(v&&!c.targetId&&!c.hex&&!c.path?.length){const t=entity(s,v.t||v.targetId);if(t?.position)return[t.position];if(isHex(v.p))return[v.p];if(isHex(v.hex))return[v.hex];if(v.path?.length)return[v.path.at(-1)];if(v.l?.length)return[v.l.at(-1)];}
 return null;
}
// Public-only board position/effect evidence. Do not infer hidden outcomes from
// draw events or distinguish private future deck positions.
// A socket belongs to Patch, but its patient is the current spell origin.
// Use the simulated socket even when a remote-only cast chose its origin implicitly.
function wrenchHolder(s,actor){
 const holder=s.units?.[actor?.menderSocket?.patient];
 return holder?.position&&holder.team===actor.team?holder:null;
}
export function wrenchPreview(s,next,c,C,{view,allowOwn=false,replay=false}={}){
 if(!allowOwn||replay||view!==s.activeTeam||!validSeat(view)||!s.collectionRules||defFor(s,c)!=='sig_patch_up')return null;
 const actor=s.units[c.actorId];
 if(actor?.team!==view||!actor.menderSocket)return null;
 const old=wrenchHolder(s,actor),now=wrenchHolder(next,next.units[c.actorId]);
 if(!old)return null;
 const name=u=>C.characters.find(d=>d.id===u.characterId)?.name||'ally';
 if(!now)return 'Mender wrench used by '+name(old);
 return old.id===now.id?'Mender wrench stays with '+name(now):'Mender wrench moves from '+name(old)+' to '+name(now);
}
export function publicOutcome(E,s,c,C,scope={}){
 let next;try{next=E.apply(s,c,{record:false});}catch{return null;}
 const names=Object.fromEntries([...C.characters,...C.generals,...C.buildings].map(x=>[x.id,x.name])),rows=[],used=s.activeTeam,fmt=(u,k)=> (u.team===used?'Your ':'Rival ')+(names[u.characterId]||'crew')+': '+k;
 for(const u of [...Object.values(s.units||{}),...Object.values(s.buildings||{})]){
  const v=entity(next,u.id);if(!u.position&&!v?.position)continue;
  if(u.position&&!v?.position){rows.push(fmt(u,v?.inside?'sheltered':u.isBuilding?'destroyed':'knocked out'));continue;}
  if(!u.position&&v?.position){rows.push(fmt(u,'deploys at '+hexText(v.position)));continue;}
  if(v&&v.health!==u.health)rows.push(fmt(u,(v.health-u.health>0?'+':'')+(v.health-u.health)+' health'));
  if(v&&v.shield!==u.shield)rows.push(fmt(u,(v.shield-u.shield>0?'+':'')+(v.shield-u.shield)+' shield'));
  if(v&&isHex(v.position)&&isHex(u.position)&&(v.position.q!==u.position.q||v.position.r!==u.position.r))rows.push(fmt(u,'moves to '+hexText(v.position)));
  if(v&&v.chill!==u.chill)rows.push(fmt(u,(v.chill||0)+' Chill'));
  if(v&&v.spores!==u.spores)rows.push(fmt(u,(v.spores||0)+' Spores'));
  if(v&&JSON.stringify(v.mark??null)!==JSON.stringify(u.mark??null))rows.push(fmt(u,v.mark?(u.mark?'Mark refreshed':'Marked'):'Mark cleared'));
  if(v&&(v.power||0)!==(u.power||0))rows.push(fmt(u,'Power '+(v.power||0)));
  if(v&&v.basicMoveTurn!==u.basicMoveTurn&&v.basicMoveTurn==null&&u.basicMoveTurn===s.globalTurn)rows.push(fmt(u,'Move readied'));
  if(v&&v.basicJabTurn!==u.basicJabTurn&&v.basicJabTurn==null&&u.basicJabTurn===s.globalTurn)rows.push(fmt(u,'Attack readied'));
  if(v&&!!v.root!==!!u.root)rows.push(fmt(u,v.root?'Rooted':'Root cleared'));
  if(v&&!!v.frozen!==!!u.frozen)rows.push(fmt(u,v.frozen?'Frozen':'Thawed'));
 }
 for(const b of Object.values(next.buildings||{}))if(!s.buildings?.[b.id])rows.push(fmt(b,'built at '+hexText(b.position)));
 if(next.core?.carrierId!==s.core?.carrierId)rows.push(next.core?.carrierId?'Core changes carrier':'Core dropped/banked');
 if(next.extraction&&!s.extraction)rows.push('Extraction begins');
 if(s.extraction&&!next.extraction)rows.push('Extraction ends');
 if(next.phase==='ended')rows.push(next.winner===used?'Wins the match':next.winner===null?'Draws the match':'Loses the match');
 const wrench=wrenchPreview(s,next,c,C,scope);
 if(wrench)rows.push(wrench);
 const allowOwn=scope.view===used&&scope.allowOwn&&!scope.replay;
 const markers=board=>battleMarkers(board,used,C,{allowOwn}).filter(m=>!wrench||m.title!=='Mender wrench');
 const markersBefore=markers(s),markersAfter=markers(next),markerKey=m=>[m.scope,m.team,m.title,m.position?.q,m.position?.r,m.detail].join('|'),beforeSet=new Set(markersBefore.map(markerKey)),afterSet=new Set(markersAfter.map(markerKey));
 for(const m of markersAfter)if(s.familyVersion===1&&m.kind&& !beforeSet.has(markerKey(m)))rows.push((m.team===used?'Your ':'Rival ')+m.title+' · '+m.detail);
 for(const m of markersAfter)if(!m.kind&&!beforeSet.has(markerKey(m)))rows.push((m.team===used?'Your ':'Rival ')+m.title+' pending'+(['Banked reset','Reserved basic action','Night Shift'].includes(m.title)?' · '+m.detail:'')+(m.position?' at '+hexText(m.position):''));
 for(const m of markersBefore)if(!afterSet.has(markerKey(m))&&(!m.kind||!markersAfter.some(n=>n.kind===m.kind&&n.team===m.team&&n.position?.q===m.position?.q&&n.position?.r===m.position?.r)))rows.push((m.team===used?'Your ':'Rival ')+m.title+' consumed or cleared');
 let cost=s.players[used].energy-next.players[used].energy;const turnEnds=next.activeTeam!==used||next.phase==='ended';
 return {rows,cost:cost>=0?cost:null,turnEnds};
}
const fieldGroups=[
 ['dashTokens','hex','Dash shield pickup','Dash',{}],
 ['bcFields','p','Bramble field','Bramble',{mark:'Mark post',cleanMark:'Cleansing post',supply:'Shield supply',lookout:'Lookout',rootTrap:'Root trap',oneWay:'One-way trap',mineRecover:'Recoverable mine',recovery:'Recoverable supply',mine:'Mine',root:'Root trap'}],
 ['bownFields','p','Signature field','Bramble',{sightPost:'Sight post',shield:'Shield pickup',heal:'Healing pickup',stop:'Stopping field',cleanse:'Cleansing pickup',mark:'Mark trap'}],
 ['brambleMarks','p','Pack tactic field','Bramble',{}],
 ['supplyCrates','p','Supply crate','Bramble',{}],
 ['rimeFields','tile','Cold reservation','Rime',{}],
 ['rimeSigTickets','tile','Cold reservation','Rime',{}],
 ['circuitParcels','hex','Circuit reservation','Circuit',{sight:'Sight anchor',preShield:'Reserved shield',longMove:'Extended paid Move',returnCell:'Return cell',antiForce:'Displacement ward',drop:'Recovery reserve',gunSight:'Gun sight'}],
 ['circuitFields','p','Circuit field','Circuit',{pulse:'Delayed pulse'}],
 ['empFields','center','Delayed EMP','Circuit',{}],
 ['stickyPosts','hex','Sticky Mark post','Circuit',{}],
 ['seedFields','hex','Seed field','Bloom',{}],
 ['bloomFields','hex','Bloom field','Bloom',{spore:'Spore field',rupture:'Rupture field'}],
 ['bloomEscrows','hex','Bloom reservation','Bloom',{}],
 ['structureFields','pos','Structure reservation','Structure',{}]
];
// Explicit, readable reserved effects. These are observed game state, not
// readiness claims: a corresponding legal action is still required.
const ownGroups={
 bramble:{pipCoin:'Reserved Pip shield',burrowCoin:'Tunnel shield',tuckCoin:'Reserved shield',nibCache:'Cache pickup',willowCoin:'Trail shield',packBonus:'Reserved flank strike',angle:'Reserved attack angle',heldPierce:'Reserved armor pierce',dartJabStep:'Reserved Attack step',shotOrigin:'Reserved shot origin',trailGuard:'Guard against a push',tunnelParcel:'Tunnel supply',tunnelEnds:'Stored tunnel route',waypoint:'Waypoint',returnPath:'Return route',mapleHome:'Return route',burrowEntrance:'Tunnel entrance',dreyExit:'Decoy Drey exit',escort:'Named escort',flintSignal:'Named flank target',royalBonus:'Royal power',order:'Crew stance'},
 bcReceipts:{brace:'Reserved brace',mercyGuard:'Mercy guard',bandage:'Reserved heal',release:'Withheld dose',newShield:'Fresh shield transfer'},
 bown:{brace:'Reserved brace',canopy:'Canopy watch',runner:'Runner witness',armor:'Armor witness',follow:'Reserved follow',patient:'Patient witness',lastPack:'Pack witness',pocket:'Reserved pack effect',allocatedStep:'Allocated move',cross:'Reserved crossing',reserveJab:'Reserved Attack',reserveMove:'Reserved Move',retreat:'Reserved retreat',shed:'Marked relay',split:'Split movement',stop:'Stopping reservation',delayedHeal:'Delayed heal',ambush:'Prepaid ambush'},
 cfo:{share:'Shared shield reserve',attacker:'Attack witness',counter:'Counterattack witness',armor:'Armor witness',departure:'Departure witness',runner:'Runner witness',cap:'Capacity reserve',rally:'Rally reserve'},
 cx:{broken:'Broken shield witness',thread:'Thread anchor',cell:'Stored shield',anchor:'Braced position',braceOne:'Brace reservation',braceSource:'Brace reservation',recipient:'Named recipient',lifeline:'Lifeline route',rubble:'Rubble route',plan:'Build plan',emergency:'Emergency build',splashPoint:'Splash point',attacker:'Attacker witness',banner:'Power banner',baton:'Baton reserve',buildingGuard:'Building ward',delayed:'Delayed effect',departure:'Departure witness',firstSpark:'First Spark reservation',fuse:'Delayed fuse',intent:'Circuit stance',pendingBlast:'Pending blast',powerWatch:'Power watch',rally:'Rally reserve',reflector:'Reflector',reserveHit:'Reserved hit',standFast:'Stand fast',storedSpark:'Stored spark',surge:'Surge reserve',survey:'Survey origin',tether:'Tether',toolkit:'Toolkit reserve'},
 rime:{beacon:'Rime beacon',bearer:'Shield bearer',brace:'Ice brace',chillTile:'Chill tile',cup:'Thaw cup',depart:'Departure witness',fang:'Fang reserve',feather:'Feather reserve',firstThaw:'First thaw',forecast:'Forecast',gauge:'Cold gauge',lane:'Reserved lane',lantern:'Lantern reserve',lastLane:'Lane witness',left:'Departure witness',mirror:'Mirrored reserve',oldFeather:'Feather reserve',order:'Rime stance',pounce:'Pounce reserve',preyStep:'Prey witness',print:'Footprint',protected:'Protected crew',quarry:'Quarry',refill:'Refill reserve',refreshRetreat:'Ready retreat',retreat:'Retreat reserve',route:'Reserved route',routeMark:'Marked route',selfLantern:'Own lantern',shieldCover:'Shield cover',shieldTile:'Shield tile',sidestep:'Sidestep reserve',sight:'Sight reserve',soft:'Softened reserve',thawTile:'Thaw tile',track:'Track witness',veil:'Veil reserve'},
 bloomMemory:{trail:'Trail anchor',witness:'Contagion witness',shadow:'Shadow anchor',husk:'Husk anchor',thorn:'Thorn anchor',prism:'Prism witness',shell:'Shell anchor',patient:'Patient witness',nucleus:'Nucleus',blood:'Damage witness',vesper:'Designated host',stalk:'Stalked host',escape:'Escape anchor',markTrap:'Mark trap',drop:'Reserved dose',brood:'Designated host',bank:'Held dose',carapace:'Carapace',follow:'Follow reserve',hostWard:'Host ward',moltHeal:'Stored heal',needle:'Needle reserve',poolDose:'Pool dose',rootPatient:'Root patient'},
 bloomSpellTrace:{armor:'Armor witness',shell:'Shell anchor'},royalOrders:{standby:'Royal standby',road:'Royal Road',packet:'Royal power relay'}
};
const scalarOwn={packReserve:'Reserved basic action',menderSocket:'Mender wrench',menderNominee:'Nominated Mender patient',bloomPlan:'Colony stance',bloomOrder:'Colony stance',bloomOneHit:'Single-hit shield',purgeReceipt:'Reserved cleanse',freedPath:'Reserved path',formationBrace:'Formation brace',handoffPower:'Reserved power',railSight:'Rail sight',scopeSight:'Scope sight',flagSight:'Flag sight',pressureDressing:'Pressure dressing',slowBloom:'Movement restriction',royalShieldDebt:'Shield debt',passiveIntent:'Selected passive stance',repairBank:'Banked repair',formationReserve:'Reserved Formation shield',railWarning:'Rail warning',dischargeAim:'Stored discharge aim',ventGuard:'Vent guard',counterCharge:'Counter Charge',gridGuard:'Grid guard',pierceCharge:'Piercing Charge',resetBank:'Banked reset',settlePower:'Power reserve',leashBloom:'Leash',linkBloom:'Linked crew',buriedSeed:'Buried seed',seedPatient:'Seed patient',sporeGuard:'Spore guard',deferredBloom:'Deferred Bloom',ruptureWarning:'Rupture warning',overloadBank:'Stored overload',evoBank:'Building reserve',evoCrumbs:'Building supply',evoHiker:'Building travel reserve',evoTicket:'Building effect',supplyMove:'Supply move'};
const teamOf=(s,f)=>f.team||entity(s,f.source||f.owner||f.actor)?.team||null;
function fieldName(f,fallback,known,copy){return copy[f.id]?.name||known[f.kind||f.slot||f.k]||fallback;}
function fieldTarget(s,f){for(const k of ['target','who','subject','on','only','receiver','center']){const v=f[k];if(typeof v==='string'){const u=entity(s,v)||entity(s,v.split('@')[0]);if(u?.position)return u;}}return null;}
export function battleMarkers(s,view,C,{allowOwn=false,replay=false,copy={}}={}){
 if(!s.collectionRules&&!s.mantle)return [];
 const units=[...Object.values(s.units||{}),...Object.values(s.buildings||{})],names=Object.fromEntries([...C.characters,...C.generals,...C.buildings].map(d=>[d.id,d.name])),out=[];
 const push=(title,team,position,detail,scope='public',faction='Field')=>{if(!validSeat(team))return;out.push({title,team,position:isHex(position)?{q:position.q,r:position.r}:null,detail,scope,faction});};
 if(s.mantle){
  out.push(...HUD.markers(s,C));
  for(const f of s.mantle.fields){
   if(s.familyVersion===1&&HUD.fieldKind(f))continue;
   const owner=names[s.units[f.owner]?.characterId];
   const places=f.tiles.length?f.tiles:[...(f.ends||[]),f.who].map(id=>s.units[id]?.position).filter(Boolean);
   for(const p of places)push(f.kind,f.team,p,[owner,hexText(p),f.hp&&f.hp+' health',s.familyVersion===1&&f.expires==null?'Until triggered':f.end?'Through turn '+f.expires:'Until turn '+f.expires].filter(Boolean).join(' · '));
  }
  for(const u of units)if(u.position&&u.m){
   const m=u.m;
   for(const p of m.route||[])push('Trail',u.team,p,names[u.characterId]+' · '+hexText(p));
   for(const [k,label] of [['hidden','Hidden'],['cement','Cement'],['burr','Burr'],['wheel','Flywheel'],['breath','Bated Breath'],['guide','Guide Star'],['unseen','Unseen Growth'],['latch','Latch'],['spoils','Spoils'],['rations','Rations']])if(m[k])push(label,u.team,u.position,names[u.characterId]+(['spoils','rations'].includes(k)?' · '+m[k]:''));
  }
 }
 for(const [key,pKey,fallback,faction,known]of fieldGroups)for(const f of s[key]||[]){
  const team=teamOf(s,f);if(!validSeat(team))continue;
  const tile=isHex(f[pKey])?f[pKey]:null,host=fieldTarget(s,f);
  // Explicit ground effects are board-public. Unit-bound receipts without a
  // public location belong to the owner only. Do not render source bookkeeping.
  if(!tile&&(!allowOwn||replay||team!==view))continue;
  const scope=tile&&(key!=='bloomEscrows'||f.field===true)?'public':'own';if(scope==='own'&&(!allowOwn||replay||team!==view))continue;const title=fieldName(f,fallback,known,copy),details=[tile?hexText(tile):host?names[host.characterId]:null];
  if(Number.isInteger(f.n)&&f.n>0)details.push('Stored amount '+f.n);else if(Number.isInteger(f.amount)&&f.amount>0)details.push('Stored amount '+f.amount);
  if(f.expiry==='turn'||f.end===true)details.push('Expires at turn end');
  if(f.expiry==='next')details.push('Expires at next own turn');
  if(Number.isInteger(f.expires)&&['rimeFields','rimeSigTickets','bloomEscrows','empFields','brambleMarks','stickyPosts'].includes(key))details.push('Owner-turn limit '+f.expires);
  // Public markers retain the visible tile. Only the owner can read the selected policy.
  if(key==='bcFields'&&tile&&allowOwn&&!replay&&team===view){
   const from=f.kind==='mineWay'&&trapOrigin(tile,f.direction);
   const policy=f.kind==='minePass'?alliedEntry('keep'):f.kind==='friendShot'?alliedEntry('disarm'):null;
   if(from||policy){
    details.push(from?'Entry from '+from:'Allied entry: '+policy);
    push(title,team,tile,details.filter(Boolean).join(' · '),'own',faction);
    continue;
   }
  }
  push(title,team,tile||host?.position,details.filter(Boolean).join(' · ')||'Pending until spent or expired',scope,faction);
 }
 for(const u of units)if(u.position){
  // Beacon is a deliberate public face reveal, not a live hand/draw preview.
  const shown=u.bown?.shownTop;
  if(shown){const face=shown.definitionIdAtReveal||s.cardInstances?.[shown.id]?.definitionId,card=C.cards.find(v=>v.id===face);if(card)push('Revealed card',u.team,u.position,names[u.characterId]+' revealed '+card.name+' earlier','public','Bramble');}
  if(!allowOwn||replay||u.team!==view)continue;
  if(u.characterId==='patch'&&u.nightShift){
   const status=u.nightShift.used?'Spent this turn':'Ready until your next turn · Heal the first adjacent friendly crew to survive enemy health damage';
   push('Night Shift',u.team,u.position,'Patch · '+status,'own','Circuit');
  }
  for(const [field,keys]of Object.entries(ownGroups))for(const [k,label]of Object.entries(keys)){
   const v=u[field]?.[k];if(!v||typeof v!=='object'||Number.isInteger(v.until)&&v.until<s.globalTurn||v.life!==undefined&&v.life!==u.deployments)continue;
   const at=v.hex||v.p||v.anchor,detail=[names[u.characterId],isHex(at)?hexText(at):null,Number.isInteger(v.n)&&v.n>0?'Stored '+v.n:null].filter(Boolean).join(' · ');
   push(copy[v.p?.id]?.name||copy[v.id]?.name||label,u.team,isHex(at)?at:u.position,detail,'own',names[u.characterId]);
  }
  for(const [field,label]of Object.entries(scalarOwn)){
   const v=u[field];if(!v)continue;
   const other=field==='menderSocket'?wrenchHolder(s,u):typeof v==='string'?entity(s,v):null;
   const action=field==='resetBank'?bankLabel(v.action):field==='packReserve'?bankLabel(v.slot):null;
   const detail=[names[u.characterId],other&&names[other.characterId],action].filter(Boolean).join(' · ');
   push(copy[v.id]?.name||label,u.team,u.position,detail,'own',names[u.characterId]);
  }
 }
 return out;
}
export const trainedLevel=x=>x?.training?.level||1;
const boardCSS=`
.command-card .battle-card-level{position:absolute;z-index:8;left:8%;bottom:19%;padding:2px 4px;border:1px solid #986127;border-radius:7px;background:#ffe8ad;color:#573317;font:800 clamp(9px,2.35cqw,13px)/1.1 var(--display,serif);box-shadow:0 1px 2px #56341c77;pointer-events:none}
/* Carved garden order sheet; all dimensions remain separate from the existing
   illustrated battlefield and only exist for collection-enabled states. */
#battle-evo-open{display:inline-flex;align-items:center;justify-content:center;gap:.28em;background:linear-gradient(#ffe4a2,#dca85e);border:2px solid #9a5a21;border-radius:999px;box-shadow:inset 0 0 0 1px #fff1bb,0 2px 4px #39290f80;color:#472716;font:800 13px/1.15 var(--display,serif);padding:6px 10px;white-space:nowrap;cursor:pointer;min-height:34px}
#battle-evo-open[hidden]{display:none!important}
#battle-evo-open svg{width:20px;height:20px;flex-shrink:0}
@media(max-width:700px) and (orientation:portrait){body.illustrated:not(.board-focus) #app #battle-evo-open{position:absolute;z-index:7;top:8.55%;left:32%;width:36%;height:4.8%;min-height:40px;max-height:44px;font-size:clamp(11px,3cqw,16px);padding:1px 4px}body.illustrated:not(.board-focus) #app #battle-evo-open svg{width:16px;height:16px}}
@media(min-width:701px){#app .top-actions #battle-evo-open{position:relative!important;inset:auto!important;min-width:130px!important;width:auto!important;height:40px!important;min-height:40px!important;padding:4px 10px!important;border-radius:22px!important;display:inline-flex!important;background:linear-gradient(#ffe4a2,#dca85e)!important;border:2px solid #9a5a21!important;font-size:13px!important;box-shadow:inset 0 0 0 1px #fff1bb,0 2px 4px #39290f80!important}#app .top-actions #battle-evo-open[hidden]{display:none!important}}
#modal-root .modal.battle-evo-sheet{width:min(94vw,540px)!important;max-width:540px!important;max-height:calc(100dvh - 24px)!important;padding:18px!important;border:5px solid #b97b36!important;border-radius:23px!important;box-shadow:inset 0 0 0 2px #fff1c6,0 12px 32px #10271f99!important;background:linear-gradient(150deg,#fff2cc,#f7dda1)!important;color:#472716!important;overflow:auto;overscroll-behavior:contain;text-align:left}
.battle-evo-sheet .close-modal{position:absolute!important;right:6px!important;top:6px!important}
.battle-evo-heading{margin:0 34px 9px;text-align:center;color:#532f17;font:800 clamp(21px,5.5vw,31px)/1.15 var(--display,serif)}
.battle-evo-eyebrow{text-align:center;color:#79512b;font:800 11px/1.5 var(--display,serif);letter-spacing:.1em;text-transform:uppercase;margin:0 0 4px}
.battle-evo-help,.battle-evo-empty{font:600 14px/1.44 var(--display,serif);color:#6e4828;margin:7px 0}
.battle-evo-tabs{display:flex;gap:7px;margin:8px 0;align-items:stretch}
.battle-evo-tabs button,.battle-evo-nav button,.battle-evo-commit,.battle-evo-back{border:2px solid #9f672a;border-radius:12px;background:linear-gradient(#ffe9b7,#eec782);box-shadow:inset 0 0 0 1px #fff4d5,0 2px 1px #7b4d2660;color:#4e2b17;padding:9px 12px;min-height:42px;font:800 14px/1.25 var(--display,serif)}
.battle-evo-tabs button{flex:1}.battle-evo-tabs button.active,.battle-evo-commit{background:linear-gradient(#229b91,#116760);border-color:#a86b2b;color:#fff3c7;box-shadow:inset 0 0 0 1px #fbdf89,0 2px 1px #613d18a0;text-shadow:0 1px #27473a}
.battle-evo-commit{width:100%;margin-top:10px;min-height:46px;position:sticky;bottom:0;z-index:3}
.battle-evo-list{display:grid;gap:7px}
.battle-evo-row{width:100%;display:grid;grid-template-columns:1fr auto;align-items:start;text-align:left;padding:10px 11px;border:2px solid #b98244;border-radius:13px;background:linear-gradient(#ffedc3,#f2d399);box-shadow:inset 0 0 0 1px #fff8de;color:#422512;min-height:50px;white-space:normal;font:800 15px/1.22 var(--display,serif)}
.battle-evo-row small{grid-column:1/-1;display:block;color:#6f4c29;font:600 12px/1.3 var(--display,serif);overflow-wrap:anywhere;margin-top:4px}
.battle-evo-row svg{width:15px;height:15px;align-self:center;margin-left:6px}
.battle-evo-group{color:#754822;font:800 12px/1.3 var(--display,serif);letter-spacing:.02em;margin:7px 4px 0;text-transform:uppercase}
.battle-evo-filter{width:100%;font:700 14px/1.2 var(--display,serif);min-height:42px;padding:8px;border:2px solid #b48043;border-radius:10px;color:#4d2f18;background:#fff4d4;margin:5px 0 9px}
.battle-evo-nav{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:10px}
.battle-evo-nav button:disabled{opacity:.42}
.battle-evo-nav span{font:700 12px var(--display,serif);color:#724922}
.battle-evo-detail{background:#ffedc5;border:2px solid #b17b3e;border-radius:15px;padding:12px;box-shadow:inset 0 0 0 1px #fff8e2}
.battle-evo-detail h3{font:800 20px/1.15 var(--display,serif);color:#5b351a;margin:0 0 7px}
.battle-evo-detail p,.battle-evo-detail li{color:#5b3b22;font:600 14px/1.38 var(--display,serif);margin:5px 0}
.battle-evo-detail ul{padding-left:20px;margin:8px 0}
.battle-evo-detail strong,.battle-evo-detail b{color:#452817}
.battle-evo-map{display:block;width:100%;height:145px;background:radial-gradient(ellipse,#27a5ac,#167583);border:2px solid #bb8747;border-radius:15px;margin:8px 0}
.battle-evo-pick{display:flex;margin:8px 0;gap:8px}.battle-evo-pick>div{flex:1;padding:7px;border:2px solid #ad7a43;border-radius:12px;background:#ead4a3;text-align:center;font:800 13px/1.25 var(--display,serif)}.battle-evo-pick>div.draw{background:#dce7ab;border-color:#608a3d}.battle-evo-pick>div small{display:block;font-weight:600;margin:5px 0}
.battle-evo-face{display:block;width:64px;max-height:85px;object-fit:contain;margin:4px auto}
.battle-evo-marker{display:grid;grid-template-columns:auto 1fr;gap:5px 8px;align-items:center;padding:9px;border:2px solid #b9854b;border-radius:11px;background:#fff0cf;color:#563217;font:800 14px/1.2 var(--display,serif);margin:5px 0}
.battle-evo-marker small{display:block;font:600 12px/1.3 var(--display,serif);color:#74512e;margin-top:3px}
.battle-evo-mark{width:24px;height:24px;border-radius:50%;border:2px solid #8d592b;box-shadow:inset 0 0 0 1px #fff1bc;background:#239788;color:white;display:grid;place-items:center}.battle-evo-marker.rival .battle-evo-mark{background:#ce704b}.battle-evo-marker.own .battle-evo-mark{background:#b88c40}
@media(max-width:700px){.battle-evo-map{height:100px;margin:5px 0}.battle-evo-back{min-height:34px;padding:5px 12px;margin-bottom:3px}.battle-evo-detail{padding:9px 10px}.battle-evo-face{max-height:72px;width:51px}.battle-evo-pick>div{padding:5px}.battle-evo-pick>div small{margin:3px 0}.battle-evo-detail p,.battle-evo-detail li{margin:3px 0}.battle-evo-commit{margin-top:6px}}
@media(max-width:360px){#modal-root .modal.battle-evo-sheet{padding:10px!important}.battle-evo-row{font-size:13px}.battle-evo-map{height:84px}}
`;
export const markerIcon='<svg viewBox="0 0 30 30" aria-hidden="true"><path d="M15 3 26 9 26 21 15 27 4 21 4 9Z" fill="#ffd989" stroke="#805124" stroke-width="2.5"/><path d="M15 7 20 15 15 23 10 15Z" fill="#219c88" stroke="#795322" stroke-width="1.5"/><path d="M15 8v14" stroke="#fff1a6" stroke-width="1.2"/></svg>';
export function installBattleUIStyle(doc){if(doc.getElementById('battle-evo-css'))return;const style=doc.createElement('style');style.id='battle-evo-css';style.textContent=boardCSS+HUD.style;doc.head.append(style);}
