import {usefulBuilder,blocks,deniedStep,fieldChoices,familyValue,extraRange} from '../dist/family/bot-evaluation.js';
// A server-side tactical policy, not the browser's exhaustive turn search.
// Fixed candidate/probe budgets apply to *both* level-one and evolved states.
// The policy considers only the acting hand and public board and never returns
// anything except an order verified by the same reducer used for human orders.
import {installBot} from '../dist/ultimate-bot.js';
import * as E from '../dist/engine.js';
import {actions as mantleOrders} from '../dist/mantle/rules.js';
import {botProfile} from '../dist/bot-opponents.js';
export const EDGE_BOT_PROBES=Object.freeze({'very-easy':2,easy:3,standard:4,hard:5,nightmare:6});
const DIRS=[[1,0],[-1,0],[0,1],[0,-1],[1,-1],[-1,1]];
// Break ties in the moving team's own frame. Absolute row order sent
// North on a different route through a rotationally symmetric position.
const perspective=(team,a,b)=>(team==='S'?1:-1)*(a.r-b.r||a.q-b.q);
const byId=(a,b)=>a.id.localeCompare(b.id);
const at=(p,d)=>({q:p.q+d[0],r:p.r+d[1]});
const key=p=>p.q+','+p.r;
const max=(u)=>E.unitMaxHealth(u);
const hasCold=u=>u.frozen||u.chill>0;
const valueOf=(u)=>u.isGeneral?3:1;
// Visible basic-attack modifiers for ordering the bounded set of probes.
// No look at either deck. The engine resolves reactions, armor and upgrades.
function jabEstimate(s,actor,target){
 const passive=E.CH[actor.characterId]?.passive?.type;
 const boosted=passive==='flankStrike'?
  E.alive(s,actor.team).some(u=>u.id!==actor.id&&E.dist(u.position,target.position)===1):
  passive==='icebreaker'&&E.cold(s,target);
 return E.jabPower(actor)+(actor.power||0)+Number(E.carries(s,target))+
  (boosted?(actor.training?.stats?.['passive.bonusDamage']??1):0);
}
const amount=o=>Number.isFinite(o.amount)?o.amount:1;
function scoreOps(e,a,t,allies,foes,goal){
 let value=0;
 for(const o of e.ops||[]){
  const n=amount(o),w=t?.isGeneral?1.5:1;
  switch(o.type){
   case 'hit':case 'areaHit':case 'splash':case 'drain':case 'shatter':case 'detonate':{
    const spores=t?.spores||0;
    const damage=n+((o.perConsumed||0)+(o.perSpore||0))*spores+(spores?o.ifSpored||0:0);
    value+=t?Math.min(t.health+t.shield,damage)*6*w:foes.some(x=>E.dist(a.position,x.position)<=3)?n*4:0;
    if(t&&damage>=t.health+t.shield&&(o.perConsumed||o.perSpore||o.ifSpored))value+=t.isGeneral?90:32;
    break;
   }
   case 'heal':value+=t?Math.min(n,max(t)-t.health)*5:0;break;
   case 'teamHeal':value+=allies.filter(x=>E.dist(a.position,x.position)<=(o.radius||2)).reduce((s,x)=>s+Math.min(n,max(x)-x.health)*3,0);break;
   case 'shield':case 'symbioticShield':value+=t&&t.shield<3&&(foes.some(x=>E.dist(x.position,t.position)<=3)||t.isGeneral)?n*4:0;break;
   case 'teamShield':case 'infectedShield':value+=allies.filter(x=>x.shield<2&&E.dist(a.position,x.position)<=(o.radius||2)).length*2;break;
   case 'cleanse':case 'thaw':case 'teamCleanse':value+=t&&(hasCold(t)||t.spores||t.root||t.mark)?8:0;break;
   case 'spore':case 'spread':case 'proliferate':case 'adjacentSpores':case 'sporeBounce':value+=t?Math.min(n,Math.max(0,3-(t.spores||0)))*3:0;break;
   case 'root':case 'chill':case 'areaChill':case 'spreadChill':case 'mark':case 'splashMark':value+=t&&!t.isGeneral?n*4:1;break;
   case 'readyMove':value+=t?.basicMoveTurn!==undefined&&t.basicMoveTurn!==null?4:0;break;
   case 'readyJab':value+=t?.basicJabTurn!==undefined&&t.basicJabTurn!==null?5:0;break;
   case 'power':case 'teamPower':value+=t&&foes.some(f=>E.dist(t.position,f.position)<=2)?5:1;break;
   case 'zone':value+=3;break;
   case 'blink':case 'move':value+=goal?4:0;break;
   case 'consume':value+=t?.spores?4:0;break;
   case 'draw':value+=2;break;
   default:value+=1;
  }
 }
 return value;
}
// Measure distance along walkable terrain. In Winter Pass the only way
// around the river rocks can start with a sideways step. A reverse search
// visits at most 51 hexes. The map cache contains no units or match data.
const terrainRoutes=new WeakMap();
function approachDistances(s,goal,actor){
 // A breach, a newly raised ridge or a reserved bank may change reachability
 // between any two orders. Never reuse the static map cache for these walks.
 const dynamic=s.familyVersion===1;
 const map=E.C.maps.find(m=>m.id===s.mapId);
 let routes=terrainRoutes.get(map);
 if(!routes)terrainRoutes.set(map,routes=new Map());
 const id=(E.isAssault(s)?'assault:':'heist:')+key(goal);
 if(!dynamic&&routes.has(id))return routes.get(id);
 const queue=[goal],distance=new Map([[key(goal),0]]);
 for(let i=0;i<queue.length;i++){
  const pos=queue[i],next=distance.get(key(pos))+1;
  for(const d of DIRS){
   const p=at(pos,d),k=key(p);
   if(!distance.has(k)&&!E.blocked(s,p)&&(!dynamic||!blocks(s,p,actor))){distance.set(k,next);queue.push(p);}
  }
 }
 if(!dynamic)routes.set(id,distance);
 return distance;
}
function pathsToward(s,a,goal,maxSteps){
 // Follow the original approach while a direct step is possible. If
 // terrain closes the lane, keep the steps already taken and use the
 // remaining movement to round the obstruction. Never revisit a hex.
 const lane=E.blocked(s,{q:goal.q,r:0})?-1:1;
 const family=s.familyVersion===1;
 const walkable=p=>family?!E.blocked(s,p)&&!deniedStep(s,a,pos,p,E)&&!E.at(s,p):E.free(s,p);
 const out=[];let pos=a.position;
 for(let i=0;i<Math.min(3,maxSteps);i++){
  const remaining=E.dist(pos,goal);
  if(remaining<=1)break;
  const nearby=DIRS.map(d=>at(pos,d));
  let forward=nearby.filter(p=>E.dist(p,goal)<remaining&&(family?walkable(p):!E.blocked(s,p)));
  if(!forward.length){
   const distance=approachDistances(s,goal,a),here=distance.get(key(pos));
   forward=nearby.filter(p=>distance.get(key(p))<here);
  }
  const options=forward.filter(p=>!out.some(v=>E.eq(v,p))&&walkable(p))
   .sort((x,y)=>E.dist(x,goal)-E.dist(y,goal)||lane*perspective(a.team,x,y));
  if(family){
   const trap=s.family?.bramblefolk?.[E.other(a.team)]?.trap;
   if(trap&&trap.kind!=='pack')options.sort((x,y)=>Number(E.eq(x,trap.at))-Number(E.eq(y,trap.at)));
  }
  if(!options.length)break;
  pos=options[0];out.push(pos);
 }
 return out;
}
const structureValue=2;
function boardGain(s,n,team,goal){
 if(n.phase==='ended')return n.winner===team?1e6:n.winner===null?0:-1e6;
 let value=0;
 for(const u of Object.values(s.units)){
  const v=n.units[u.id],sign=u.team===team?1:-1,w=valueOf(u);
  value+=sign*w*((v.health-u.health)*7+(v.shield-u.shield)*2.4);
  value+=sign*((u.spores||0)-(v.spores||0))*2+sign*((u.chill||0)-(v.chill||0))*3;
  if(u.position&&!v.position)value-=sign*14*w;
  if(!u.position&&v.position)value+=sign*12;
  if(u.team===team&&!u.isGeneral&&u.position&&v.position&&goal)value+=4.5*(E.dist(u.position,goal)-E.dist(v.position,goal));
 }
 value+=(Object.keys(n.buildings||{}).length-Object.keys(s.buildings||{}).length)*structureValue;
 if(s.familyVersion===1)value+=familyValue(n,team,E)-familyValue(s,team,E);
 return value;
}
const {finish}=installBot(E,{});
export function edgeBotOrder(s,{diagnostics}={}){
 if(E.C?.familyVersion===1&&s.familyVersion===undefined||E.previousFamilyMatch(s))return E.withMatchRules(s,()=>edgeBotOrder(s,{diagnostics}));
 const family=s.familyVersion===1;
 const team=s.activeTeam,p=s.players[team],profile=botProfile(s.botOpponentId),w=profile?.weights||{},limit=EDGE_BOT_PROBES[s.difficulty]??EDGE_BOT_PROBES.standard;
 const result=(a,probes,candidates)=>{if(diagnostics)Object.assign(diagnostics,{probes,candidates,limit});return s.ultimates?finish(s,a):a;};
 if(s.phase!=='actions')return result({type:'end'},0,0);
 // Standalone field orders can be free, including after the last paid cast.
 // Skip standing instructions. They do not themselves change the board.
 // Only standalone orders representable in the existing journal grammar.
 const fields=s.mantle?[...mantleOrders(s)].filter(a=>!family||a.kind!=='Plan'&&!a.hex):[];
 if(p.energy===0&&(!family||!fields.length)){
  if(fields.length)s=E.prepareSearchSnapshot(s);
  let probes=0;
  for(const action of fields){
   if(probes>=limit)break;
   probes++;
   try{
    const next=E.apply(s,action,{record:false});
    if(boardGain(s,next,team,null)>0)return result(action,probes,fields.length);
   }catch{}
  }
  if(!p.cyclesUsed&&p.hand.length){const choice=p.hand.slice().sort((a,b)=>(E.CA[s.cardInstances[b].definitionId]?.energy||0)-(E.CA[s.cardInstances[a].definitionId]?.energy||0)||a.localeCompare(b))[0];return result({type:'cycle',cardId:choice},probes,fields.length);}
  return result({type:'end'},probes,fields.length);
 }
 // A journal read loses the engine's immutable training references. Restore
 // them on a private snapshot once so all candidate probes can reuse them.
 s=E.prepareSearchSnapshot(s);
 const ours=E.alive(s,team).sort(byId),foes=E.combatants(s,E.other(team)).sort(byId),goal=E.general(s,E.other(team))?.position||{q:0,r:0},ar=[];
 const add=(a,score,signature=false)=>{if(Number.isFinite(score)&&score>0)ar.push({a,score,signature});};
 for(const action of fields)add(action,family?22:10,family);
 const mobile=ours.filter(u=>!E.frozen(s,u)),crew=mobile.filter(u=>!u.isGeneral);
 // Each actor/target pair's public distance/LOS is computed once, not
 // again for every card. Sort before filtering to retain deterministic ties.
 const foeOrder=foes.slice().sort((x,y)=>Number(!!y.isGeneral)-Number(!!x.isGeneral)||(x.health+x.shield)-(y.health+y.shield)||byId(x,y));
 const allyOrder=ours.slice().sort((x,y)=>(max(y)-y.health)-(max(x)-x.health)||x.shield-y.shield||byId(x,y)),vision=new Map();
 const visible=(a,t,range)=>{const d=E.dist(a.position,t.position);if(d>range)return false;const k=a.id+'|'+t.id;if(!vision.has(k))vision.set(k,E.los(s,a.position,t.position));return vision.get(k);};
 const own=E.general(s,team),danger=new Set();
 const detectThreats=own?.position&&limit>=EDGE_BOT_PROBES.standard;
 if(detectThreats){
  for(const t of foes)if(!t.isBuilding&&visible(t,own,E.jabRange(t))&&jabEstimate(s,t,own)>=own.health+own.shield)danger.add(t.id);
  // Select lethal attackers before the two-target shortlist is cut. Retain
  // the general first and preserve existing order for every other tie.
  if(danger.size)foeOrder.sort((x,y)=>Number(!!y.isGeneral)-Number(!!x.isGeneral)||Number(danger.has(y.id))-Number(danger.has(x.id)));
 }
 const rankedFoes=(a,range=3)=>foeOrder.filter(t=>visible(a,t,t.isGeneral?Math.min(2,range):range));
 const rankedAllies=(a,range=3)=>allyOrder.filter(t=>visible(a,t,range));
 const aggressive=1+(w.offense||0)*.13,advance=1+(w.advance||0)*.12,guard=1+(w.guard||0)*.12,support=1+(w.support||0)*.14,build=1+(w.build||0)*.2;
 // Only plan a setup when an available crew member can actually follow it
 // with damage this turn. Do not inspect the draw pile, expand the search
 // or give beginners the stronger two-order plan.
 const sporeSetup=(e,t)=>{
  if(limit<EDGE_BOT_PROBES.standard||t.isBuilding)return 0;
  const before=t.spores||0,spores=e.ops?.find(o=>o.type==='spore');
  if(!spores||before>=3)return 0;
  const after=Math.min(3,before+amount(spores)),hp=t.health+t.shield;
  let best=0;
  for(const id of p.hand){
   const card=E.matchCardDefinition(s,id),fx=card?.effect;
   if(fx?.handler!=='spell'||fx.target!=='enemy')continue;
   for(const o of fx.ops||[]){
    if(!['hit','drain'].includes(o.type)||!(o.perConsumed||o.perSpore||o.ifSpored))continue;
    const projected=n=>Math.min(hp,o.maxAmount??o.maxDamage??99,amount(o)+n*((o.perConsumed||0)+(o.perSpore||0))+(n?o.ifSpored||0:0));
    const damage=projected(after),gain=damage-projected(before);
    if(gain<=0||!crew.some(u=>(card.actor==='anyFriendly'||card.actor===u.characterId)&&E.cardCost(s,card,u)+e.energy<=p.energy&&visible(u,t,fx.range??2)))continue;
    best=Math.max(best,damage===hp?(t.isGeneral?180:78):gain*16);
   }
  }
  return best;
 };
 for(const u of Object.values(s.units).filter(u=>u.team===team&&E.canDeploy(s,u)).sort(byId)){
  const choices=E.deploymentHexes(s,u).sort((a,b)=>E.dist(a,u.originalSlot)-E.dist(b,u.originalSlot)||perspective(team,a,b));if(choices.length){const nearest=choices.reduce((a,b)=>E.dist(a,goal)<E.dist(b,goal)?a:b,choices[0]);for(const hex of [choices[0],nearest].filter((v,i,a)=>i===0||key(v)!==key(a[0])))add({type:'deploy',unitId:u.id,hex},(crew.length<2?27:14)+(w.formation||0)*2-E.dist(hex,goal)*.15);}
 }
 for(const a of mobile){
  if(family&&!p.energy)continue;
  // Rank adjacent placements from public positions. The normal bounded
  // probe checks sight, occupancy, slots and the once-per-deployment rule.
  const plan=family&&!a.isGeneral&&a.builtDeployment!==(a.deployments??1)&&E.C.buildings.find(b=>b.builderId===a.characterId);
  if(plan&&p.energy>=plan.energy&&E.structures(s,team).length<E.C.rules.buildingLimits[plan.faction]&&!E.structures(s,team).some(b=>b.characterId===plan.id)){
   const pressure=plan.role==='control'||plan.role==='offense';
   const value=x=>pressure?-E.dist(x,goal):crew.filter(v=>E.dist(x,v.position)===1).length;
   const hex=DIRS.map(v=>at(a.position,v)).filter(x=>E.free(s,x)&&E.dist(x,goal)>2&&usefulBuilder(s,a,E,x)).sort((x,y)=>value(y)-value(x)||perspective(team,x,y))[0];
   if(hex)add({type:'construct',actorId:a.id,hex},(crew.length>=2?13:6)*build);
  }
  if(family&&a.basicJabTurn!==s.globalTurn)for(const f of s.mantle.fields){
   if(!f.hp||f.team===team||E.dist(a.position,f.tiles[0])>E.jabRange(a))continue;
   add({type:'basic',action:'jab',actorId:a.id,hex:f.tiles[0]},f.ice?16:12);
  }
  if(a.basicJabTurn!==s.globalTurn)for(const t of rankedFoes(a,E.jabRange(a)+(family?extraRange(s,a):0)).slice(0,2))add({type:'basic',action:'jab',actorId:a.id,targetId:t.id},(18+E.jabPower(a)*6+(t.isGeneral?11:0)+(t.health+t.shield<=E.jabPower(a)?45:0))*aggressive);
  if(!a.isGeneral&&a.basicMoveTurn!==s.globalTurn&&!E.rooted(s,a)){const path=pathsToward(s,a,goal,E.moveRange(s,a));if(path.length){const n=path.length;add({type:'basic',action:'step',actorId:a.id,path},(5+6*n)*advance);if(n>1)add({type:'basic',action:'step',actorId:a.id,path:path.slice(0,1)},7*advance);}}
  if(a.isGeneral&&a.generalAbilityTurn!==s.globalTurn){const e=E.CH[a.characterId].ability;if(e?.energy<=p.energy){const targets=e.target==='enemy'?rankedFoes(a,e.range):rankedAllies(a,e.range).filter(t=>t.id!==a.id);for(const t of targets.slice(0,2))add({type:'general',actorId:a.id,targetId:t.id},(scoreOps(e,a,t,ours,foes,goal)+sporeSetup(e,t))*support);}}
 }
 if(!family||p.energy)for(const a of ours.filter(u=>hasCold(u)&&!u.isGeneral))add({type:'thaw',targetId:a.id},a.frozen?25:7);
 for(const id of p.hand){
  if(family&&!p.energy)break;
  const d=E.matchCardDefinition(s,id);if(!d)continue;const e=d.effect,h=e.handler;
  for(const a of crew.filter(u=>d.actor==='anyFriendly'||d.actor===u.characterId)){
   const base={type:'play',mode:'printed',cardId:id,actorId:a.id};
   // Equipped Mantle choices can lower the printed cost during resolution.
   if(h==='mantle'){
    if(d.energy<=p.energy||s.cardInstances[id].training?.evolutions?.length){
     // A generic Mantle effect carries no target or damage metadata. A
     // signature near the enemy general deserves a probe before a long move.
     const close=family&&E.dist(a.position,goal)<=2;
     add(base,family?(close?34:20):14,true);
    }
    continue;
   }
   if(E.cardCost(s,d,a)>p.energy)continue;
   const range=e.range??2;
   const es=rankedFoes(a,range),as=rankedAllies(a,range);
   if(h==='damage'||['pulse','primer','ricochet','consume_signal','grapple','repulsor','push','lunge','backstep','siphon','mark_many'].includes(h)){
    for(const t of es.slice(0,2)){const n=e.damage||e.amount||1,extra=t.health+t.shield<=n?30:0,cmd=h==='mark_many'?{...base,targetIds:[t.id]}:h==='lunge'||h==='backstep'?{...base,targetId:t.id,path:[]}:h==='siphon'?{...base,targetId:t.id,recipientId:a.id}:{...base,targetId:t.id};add(cmd,(n*7+extra+(t.isGeneral?8:0)+4)*aggressive);}
   }else if(h==='heal'||h==='cleanse'){for(const t of as.slice(0,2)){const n=h==='heal'?Math.min(e.amount||1,max(t)-t.health):hasCold(t)||t.root||t.mark||t.spores?3:0;add({...base,targetId:t.id},n*7*support);}}
   else if(h==='shield_self')add(base,a.shield<3&&es.length?(e.amount||1)*6*guard:0);
   else if(h==='move'){const path=pathsToward(s,a,goal,e.maxSteps||2);if(path.length)add({...base,path},(4+path.length*6)*advance);}
   else if(h==='build'){
    const spots=DIRS.map(v=>at(a.position,v)).filter(x=>E.free(s,x)).sort((x,y)=>E.dist(x,goal)-E.dist(y,goal)||perspective(team,x,y));
    if(e.count===2){
     const first=spots[0],exit=first&&spots.findLast(x=>E.dist(x,first)>1);
     if(exit)add({...base,hexes:[first,exit]},(crew.length>=2?9:4)*build);
    }else if(spots.length)add({...base,hex:spots[0]},(crew.length>=2?9:4)*build);
   }else if(h==='spell'){
    if(e.target==='self')add(base,scoreOps(e,a,a,ours,foes,goal)*support);
    else if(e.target==='enemy'){for(const t of es.slice(0,2))add({...base,targetId:t.id},(scoreOps(e,a,t,ours,foes,goal)+4)*aggressive);}
    else if(e.target==='ally'||e.target==='allyOther'){for(const t of as.filter(t=>e.target==='ally'||t.id!==a.id).slice(0,2))add({...base,targetId:t.id},scoreOps(e,a,t,ours,foes,goal)*support);}
    else if(e.target==='path'){const path=pathsToward(s,a,goal,e.maxSteps||e.range||2);if(path.length)add({...base,path},6*path.length*advance);}
    else if(e.target==='hex'){for(const t of es.slice(0,2))add({...base,hex:t.position},(scoreOps(e,a,t,ours,foes,goal)+3)*aggressive);const path=pathsToward(s,a,goal,e.range||1);if(path.length)add({...base,hex:path.at(-1)},(5+path.length*3)*advance);}
   }
  }
 }
 // Reserve early probes for direct finishes and answers to a visible
 // lethal jab. Estimates only order probes. The reducer verifies the result.
 if(detectThreats){
  for(const candidate of ar){
   const {a}=candidate,t=s.units[a.targetId],actor=s.units[a.actorId];
   if(!t||t.team===team||(!t.isGeneral&&!danger.has(t.id)))continue;
   const e=a.type==='play'?E.matchCardDefinition(s,a.cardId)?.effect:null;
   const flank=e?.flankBonus&&ours.some(u=>u!==actor&&E.dist(u.position,t.position)===1);
   // Count direct hits on targeted spells too. A general with one health
   // otherwise scores below a full-health crew member and misses the probe budget.
   const direct=e?.handler==='spell'&&e.target==='enemy'?
    (e.ops||[]).reduce((n,op)=>op.type==='hit'?n+amount(op):n,0):0;
   const power=a.action==='jab'?jabEstimate(s,actor,t):e?.handler==='damage'?
    e.damage+(flank?e.flankBonus:0)+(t.mark?e.markedDamage||0:0):direct;
   if(power>=t.health+t.shield)candidate.priority=t.isGeneral?2:1;
  }
 }
 ar.sort((x,y)=>(y.priority||0)-(x.priority||0)||y.score-x.score); // stable insertion order is deterministic
 const seen=new Set();let probes=0,best=null,bestValue=-Infinity;
 const lastOrdinary=ar.findLastIndex(x=>!x.signature);
 // Very Easy selects the first purposeful legal move. Higher difficulties
 // compare more actual consequences, prioritizing lethal and sound moves.
 for(const [index,{a,score,signature}] of ar.entries()){
  if(probes>=limit)break;const k=JSON.stringify(a);if(seen.has(k))continue;seen.add(k);
  const bonus=score*.45;
  if(signature){
   // Only this card and owner. Each fork consumes a real reducer probe,
   // including rejected prefixes. Reuse the successor instead of reapplying.
   // Keep one ordinary fallback probe if a deep choice tree might otherwise
   // consume the entire budget before finding any useful legal command.
   const cap=limit-Number(bestValue<=0&&index<lastOrdinary);
   const searchBudget={take(kind){
    if(kind!=='attempt')return true;
    if(probes>=cap)return false;
    probes++;
    return true;
   }};
   const moves=a.type==='mantleOrder'?fieldChoices(s,a,E,searchBudget):E.legalActions(s,{mode:'printed',cardId:a.cardId,actorId:a.actorId,withStates:true,searchBudget});
   for(const {action,state} of moves){
    const gain=boardGain(s,state,team,goal);
    if(state.phase==='ended'&&state.winner===team)return result(action,probes,ar.length);
    if(gain<=0&&(family||state.mantle.fields.length<=s.mantle.fields.length))continue;
    const value=gain+bonus;
    if(value>bestValue){best=action;bestValue=value;}
   }
   if(s.difficulty==='very-easy'&&best)break;
   continue;
  }
  // Crew construction adds one structure. Its pulse waits until next turn.
  // If that score already loses, let the next deployment use the last probe.
  if(a.type==='construct'&&probes===limit-1&&bestValue>structureValue+bonus&&
     ar.slice(index+1).find(x=>x.a.type!=='construct')?.a.type==='deploy')continue;
  probes++;
  try{const n=E.apply(s,a,{record:false}),v=boardGain(s,n,team,goal)+bonus+(danger.has(a.targetId)&&!n.units[a.targetId]?.position?100:0);if(n.phase==='ended'&&n.winner===team)return result(a,probes,ar.length);
   if(a.type==='mantleOrder'&&v<=bonus)continue;
   if(v>bestValue){best=a;bestValue=v;}if(s.difficulty==='very-easy'&&best)break;
  }catch{}
 }
 if(best&&bestValue>0)return result(best,probes,ar.length);
 if(!p.cyclesUsed&&p.hand.length)return result({type:'cycle',cardId:p.hand[0]},probes,ar.length);
 return result({type:'end'},probes,ar.length);
}
