import {C,CH,CA,alive,other,dist,side,carries,shortestDistance,legalActions,apply,los,contested,isAssault,general,jabPower,speed,cells,jabRange,structures,powered,buildingActive,surrounded,personalCards,circuit,frozen,warmed} from './engine.js';
// Evaluation repeatedly asks about the same visible pieces. Cache lists only
// for the duration of one evaluation; callers may freely mutate fixtures later.
let evaluationContext=null;
const visibleAlive=(s,t)=>evaluationContext?.s===s?evaluationContext.units.filter(u=>!t||u.team===t):alive(s,t);
const visibleStructures=(s,t)=>evaluationContext?.s===s?evaluationContext.buildings.filter(b=>!t||b.team===t):structures(s,t);
// Estimate reply pressure from visible positions and public robot identities only.
const coldPenalty=(s,u)=>frozen(s,u)?16+(carries(s,u)?22:0):(u.chill||0)*3;
function danger(s,u){const threats=visibleAlive(s,other(u.team)).map(v=>{const d=dist(v.position,u.position),visible=los(s,v.position,u.position),range=u.isGeneral?Math.min(2,jabRange(v)):jabRange(v),power=jabPower(v)+(v.power||0)+(v.momentum?1:0);return frozen(s,v)?0:d<=range&&visible?power:d<=range+speed(v)?power*.55:0;}).sort((a,b)=>b-a);return (threats[0]||0)+(threats[1]||0)*.65;}
function tacticsValue(s,t){let score=0;for(const u of visibleAlive(s,t).filter(u=>!u.isGeneral)){
 const pressure=danger(s,u),health=u.health+u.shield;
 score-=Math.max(0,pressure-health+1)*5;
 if(surrounded(s,u,other(t)))score-=5;
 if(u.evolved)score+=10;
 // Crew with infection can fuel Bloom consumption/evolution. Frozen crew
 // are already penalized above; their shields still protect the next thaw.
 if(s.players[other(t)].faction==='aliens')score-=(u.spores||0)*1.5;
 }return score;}
// Reserves retain value; losing a unit's final life is a permanent material loss.
function reserveValue(s,t){if(s.deploymentMode!=='paid')return 0;return Object.values(s.units).filter(u=>u.team===t&&!u.isGeneral).reduce((n,u)=>n+(u.position?30:u.deployments>=2?-40:u.deployments===1?8:16),0);}
function assaultValue(s,team){let score=0;for(const t of [team,other(team)]){const sign=t===team?1:-1,g=general(s,t),enemy=general(s,other(t)),crew=visibleAlive(s,t).filter(u=>!u.isGeneral),foes=visibleAlive(s,other(t)).filter(u=>!u.isGeneral);score+=sign*(infrastructureValue(s,t)+g.health*65+g.shield*3+(s.players[t].resource||0)*2+crew.reduce((n,u)=>n+u.health*3+u.shield*2+(u.evolved?10:0)+(u.power||0)*3+(u.momentum?3:0)-(u.spores||0)*2-(u.root?3:0)-coldPenalty(s,u)+(warmed(s,u)?1:0),0)-(4-crew.length)*30);
 const goals=cells(s).filter(p=>dist(p,enemy.position)<=2&&(!Object.values(s.units).some(v=>v.isGeneral&&v.position&&v.position.q===p.q&&v.position.r===p.r)));
 for(const u of crew){const d=shortestDistance(s,u.position,goals);score-=sign*d*7;const range=dist(u.position,enemy.position);if(range<=2&&los(s,u.position,enemy.position))score+=sign*(10+Math.min(jabPower(u),2)*3);}
 const threats=foes.map(u=>{const d=dist(u.position,g.position);return d<=2&&los(s,u.position,g.position)?jabPower(u)+2:d<=speed(u)+1?1:0;}).sort((a,b)=>b-a);const pressure=(threats[0]||0)+(threats[1]||0)*.6;score-=sign*(pressure*8+Math.max(0,pressure-g.health-g.shield)*35);if(pressure>0)for(const u of crew)if(dist(u.position,g.position)<=2)score+=sign*4;
 }return score+tacticsValue(s,team)-tacticsValue(s,other(team))+reserveValue(s,team)-reserveValue(s,other(team));}
function infrastructureValue(s,t){let score=0;for(const b of visibleStructures(s,t)){const active=buildingActive(s,b),on=powered(s,b),enemies=visibleAlive(s,other(t)).filter(u=>!u.isGeneral&&dist(u.position,b.position)<=3&&los(s,b.position,u.position));score+=b.health*.5+(active?2:0);if(['turret','cannon'].includes(b.kind))score+=(on?6:0)+enemies.length*(on?12:2);if(b.kind==='generator')score+=(circuit(s,b).some(u=>!u.isBuilding&&!u.isGeneral)?4:0)+circuit(s,b).filter(u=>['turret','cannon'].includes(u.kind)).length*8;if(b.kind==='pylon')score+=on?5:1;if(['gate','tunnel'].includes(b.kind)){const exits=visibleStructures(s,t).filter(v=>v.id!==b.id&&v.kind===b.kind);score+=exits.length?Math.min(12,dist(exits[0].position,b.position)*2):1;}if(b.kind==='organ')score+=enemies.length*4;if(b.kind==='root')score+=visibleAlive(s,t).filter(u=>dist(u.position,b.position)<=2&&u.health<CH[u.characterId].maxHealth).length*3;if(b.kind==='cache')score+=visibleAlive(s,t).some(u=>dist(u.position,b.position)===1)?6:1;}return score;}
export function evaluate(s,team){
 if(s.phase==='ended')return s.winner===team?1e6:s.winner===other(team)?-1e6:0;
 const previous=evaluationContext;evaluationContext={s,units:alive(s),buildings:structures(s)};
 try{return evaluatePosition(s,team);}finally{evaluationContext=previous;}
}
function evaluatePosition(s,team){const foe=other(team);if(isAssault(s))return assaultValue(s,team);let score=(s.players[team].score-s.players[foe].score)*1200;
 for(const t of [team,foe]){const sign=t===team?1:-1,us=visibleAlive(s,t),them=visibleAlive(s,other(t));score+=sign*(infrastructureValue(s,t)+(s.players[t].resource||0)*2.5+us.reduce((n,u)=>n+u.health*4+u.shield*2.4+(u.momentum?3:0)+(u.power||0)*2.5-(u.mark?3:0)-(u.spores||0)*3-(u.root?4:0)-coldPenalty(s,u)+(warmed(s,u)?1:0),0)+(s.zones||[]).filter(z=>z.team===t).length*2);score-=sign*(3-us.length)*36;
 const carrier=s.core.mode==='carried'?s.units[s.core.carrierId]:null;
 if(carrier?.team===t){const d=shortestDistance(s,carrier.position,side(t).extraction);score+=sign*(165-d*23+Math.min(carrier.health+carrier.shield,8)*5);if(s.extraction?.team===t)score+=sign*200;
 const pressure=danger(s,carrier),hp=carrier.health+carrier.shield;score-=sign*(pressure*5+Math.max(0,pressure-hp+1)*35);if(contested(s,carrier))score-=sign*18;
 for(const u of us.filter(u=>u.id!==carrier.id)){const near=dist(u.position,carrier.position);score+=sign*(near===1?8:-Math.min(5,near)*2);}
 }else{const goal=carrier?.position||(s.core.mode==='ground'?s.core.position:{q:0,r:0});const distances=us.map(u=>shortestDistance(s,u.position,[goal])).sort((a,b)=>a-b);score-=sign*((distances[0]??12)*10+(distances[1]??12)*2+(distances[2]??12));
 if(carrier)for(const u of us){const d=dist(u.position,carrier.position);if(d===1)score+=sign*16;else if(d===2)score+=sign*5;}}
 }return score+tacticsValue(s,team)-tacticsValue(s,foe)+reserveValue(s,team)-reserveValue(s,foe);
}
// Fixed work budgets make decisions reproducible, including on slower phones.
// 'standard' remains the saved-game ID for Normal.
export const DIFFICULTIES=Object.freeze([
 {id:'very-easy',name:'Very Easy',description:'A forgiving rival that sometimes overlooks a better move.',width:1,depth:1,nodes:300,plans:6,replies:0,samples:1},
 {id:'easy',name:'Easy',description:'Spots simple attacks and short combinations.',width:2,depth:2,nodes:700,plans:3,replies:0,samples:1},
 {id:'standard',name:'Normal',description:'Plans a turn and checks enemy counterattacks.',width:5,depth:6,nodes:1800,plans:3,replies:2,replyNodes:300,samples:1},
 {id:'hard',name:'Hard',description:'Searches wider, weighs possible enemy hands and checks its next response.',width:8,depth:6,nodes:2600,plans:4,replies:3,replyNodes:400,samples:2},
 {id:'nightmare',name:'Nightmare',description:'Our strongest rival. Anticipates replies and plans its following turn. May think longer.',width:12,depth:6,nodes:3600,plans:4,replies:4,replyNodes:600,samples:3}
].map(Object.freeze));
export const difficultyProfile=id=>DIFFICULTIES.find(d=>d.id===(id==='normal'?'standard':id))||DIFFICULTIES[2];
const hashText=text=>{let n=2166136261;for(const c of text)n=Math.imul(n^c.charCodeAt(0),16777619);return n>>>0;};
const randomSource=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
function mixCards(ids,random){const result=[...ids];for(let i=result.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[result[i],result[j]]=[result[j],result[i]];}return result;}

// Construct a hypothetical game using the board, own deck/hand and revealed cards.
// Enemy private IDs, definitions, draw ordering, RNG and history never enter search.
// Public crew imply their personal spells; unrevealed shared cards are sampled
// from faction/neutral definitions, respecting the two-copy deck limit.
export function createSearchState(state,sample=0){
 const {players,cardInstances,rngByTeam,history,events,...board}=state,team=state.activeTeam,foe=other(team);
 const result=structuredClone({...board,players:{},cardInstances:{},rngByTeam:{S:1,N:1},history:[],events:[]});
 const own=players[team],enemy=players[foe];
 const attached=[...new Set(visibleStructures(state).map(b=>b.cardId))];
 const known=[...own.hand,...own.drawPile,...own.discardPile,...enemy.discardPile,...attached];
 for(const id of known)result.cardInstances[id]={...cardInstances[id]};
 result.players[team]=structuredClone(own);
 const {hand,drawPile,...publicEnemy}=enemy;
 result.players[foe]=structuredClone({...publicEnemy,hand:[],drawPile:[]});
 const ownUnknown=[...own.drawPile].sort((a,b)=>cardInstances[a].definitionId.localeCompare(cardInstances[b].definitionId)||a.localeCompare(b));
 const seed=hashText(JSON.stringify([board.units,board.buildings,board.core,board.zones,board.globalTurn,own.hand.map(id=>cardInstances[id].definitionId),enemy.discardPile.map(id=>cardInstances[id].definitionId),sample]));
 const random=randomSource(seed);
 result.players[team].drawPile=mixCards(ownUnknown,random);
 const revealed=[...enemy.discardPile,...attached.filter(id=>cardInstances[id].owner===foe)].map(id=>cardInstances[id].definitionId);
 const remaining=personalCards({characters:enemy.characterIds});
 for(const id of revealed){const i=remaining.indexOf(id);if(i>=0)remaining.splice(i,1);}
 const hiddenCount=hand.length+drawPile.length;
 const pool=C.cards.filter(c=>c.kind==='common'&&(!c.faction||c.faction===enemy.faction)).map(c=>c.id);
 while(remaining.length<hiddenCount){const choices=pool.filter(id=>revealed.filter(d=>d===id).length+remaining.filter(d=>d===id).length<2);if(!choices.length)break;remaining.push(choices[Math.floor(random()*choices.length)]);}
 const hidden=mixCards(remaining,random).slice(0,hiddenCount).map((definitionId,i)=>{const id=`bot:${foe}:${i}`;result.cardInstances[id]={definitionId,owner:foe};return id;});
 result.players[foe].hand=hidden.slice(0,hand.length);
 result.players[foe].drawPile=hidden.slice(hand.length);
 result.rngByTeam={S:Math.floor(random()*4294967295)||1,N:Math.floor(random()*4294967295)||1};
 return result;
}

// Include every rules field, including passive stamps, cold, card zones and RNG.
// Command counters are included because they determine future building IDs.
function positionKey(s){return JSON.stringify([s.units,s.buildings,s.players,s.core,s.extraction,s.zones,s.coreTravelTurn,s.coreTravelUsed,s.globalTurn,s.completedPlayerTurns,s.nextCommandSequence,s.rngByTeam,s.phase,s.winner]);}
function orderKey(s,a){const {cardId,...rest}=a;return JSON.stringify({...rest,card:cardId?s.cardInstances[cardId]?.definitionId:null});}
function diverse(nodes,count){
 nodes.sort((a,b)=>b.value-a.value);
 const chosen=[],left=[],positions=new Set(),families=new Map(),cap=Math.max(2,Math.ceil(count/3));
 for(const node of nodes){const key=positionKey(node.s);if(positions.has(key))continue;positions.add(key);const family=JSON.stringify(node.first);if((families.get(family)||0)>=cap){left.push(node);continue;}families.set(family,(families.get(family)||0)+1);chosen.push(node);if(chosen.length===count)return chosen;}
 return chosen.concat(left.slice(0,count-chosen.length));
}
const endSearchTurn=s=>s.phase==='ended'?s:apply(s,{type:'end'},{record:false});
// Paid deployment: consider a few distinct home hexes per reserve unit — its usual
// slot, the one nearest the objective and the one nearest our general — instead of
// every free hex. Keeps search time down and leaves budget for real tactics.
const same=(a,b)=>a&&b&&a.q===b.q&&a.r===b.r;
function deployChoices(s,u,hexes){if(hexes.length<=3)return hexes;const objective=isAssault(s)?general(s,other(u.team))?.position:(s.core.mode==='carried'?s.units[s.core.carrierId]?.position:s.core.position),home=isAssault(s)?general(s,u.team)?.position:null,closest=t=>t?hexes.reduce((b,h)=>dist(h,t)<dist(b,t)?h:b,hexes[0]):null,pick=[hexes[0]];for(const h of [closest(objective),closest(home)])if(h&&!pick.some(p=>same(p,h)))pick.push(h);return pick;}

function searchTurn(s,{width,depth,nodes,plans},hideDraws=false){
 const team=s.activeTeam,ended=endSearchTurn(s),initial={s:ended,first:{type:'end'},value:evaluate(ended,team),steps:0,commands:[]};
 let beam=[{s,first:null,steps:0,commands:[]}],finished=[initial],work=0;
 const seen=new Set();
 for(let level=0;level<Math.min(depth,s.players[team].energy);level++){
  const next=[];
  for(const node of beam){
   const actions=new Set();
   for(const {action:a,state:ns} of legalActions(node.s,{withStates:true,deployHexes:deployChoices})){
    const key=orderKey(node.s,a);if(actions.has(key))continue;actions.add(key);work++;
    // A real draw triggers another decision. Do not build root plans that rely
    // on the identity of a card that has not yet been drawn.
    if(hideDraws&&ns.events.some(e=>e.type==='draw')){
     const drawn=ns.players[team].hand.filter(id=>!node.s.players[team].hand.includes(id));
     ns.players[team].hand=ns.players[team].hand.filter(id=>!drawn.includes(id));ns.players[team].drawPile.push(...drawn);
    }
    const first=node.first||a,steps=node.steps+1,thaw=a.type==='thaw'&&frozen(node.s,node.s.units[a.targetId])?4:0;
    const end=endSearchTurn(ns),value=evaluate(end,team)+thaw-steps*.12;
    const commands=[...node.commands,a],candidate={s:end,first,value,steps,commands};
    finished.push(candidate);
    if(end.phase==='ended'&&end.winner===team)return [candidate];
    if(ns.phase==='actions'&&ns.players[team].energy){const token=positionKey(ns);if(!seen.has(token)){seen.add(token);next.push({s:ns,first,steps,commands,value:evaluate(ns,team)+thaw-steps*.12});}}
   }
   if(work>=nodes)break;
  }
  // Keep several different first orders so setup moves survive beam pruning.
  beam=diverse(next,width);
  finished=diverse(finished,Math.max(plans*4,width));
  if(!beam.length||work>=nodes)break;
 }
 // Compare different plans, including different endings after the same first
 // order; counterattack search can reject a greedy ending without losing it.
 return diverse(finished,plans);
}

function cycleCard(s){
 const p=s.players[s.activeTeam];if(p.cyclesUsed||!p.hand.length)return null;
 return [...p.hand].sort((a,b)=>{
  const useless=id=>{const d=CA[s.cardInstances[id].definitionId],u=s.units[s.activeTeam+':'+d.actor];return d.energy+(d.actor!=='anyFriendly'&&(!u?.position||frozen(s,u))?10:0)+(d.energy>p.energy?3:0);};
  return useless(b)-useless(a);
 })[0];
}

function choosePlan(state,{difficulty=state.difficulty||'standard'}={}){
 if(state.phase!=='actions')return [{type:'end'}];
 const profile=difficultyProfile(difficulty),s=createSearchState(state),team=s.activeTeam;
 // Cycling is free, including at zero energy. Replan after the actual draw.
 if(!s.players[team].energy){const id=cycleCard(s);return [id?{type:'cycle',cardId:id}:{type:'end'}];}
 const candidates=searchTurn(s,profile,true);
 let best=candidates[0];
 if(best.s.phase!=='ended'&&profile.replies){
  let bestValue=-Infinity;
  const worlds=Array.from({length:profile.samples},(_,i)=>createSearchState(state,i));
  for(const candidate of candidates){
   const outcomes=[];
   for(const world of worlds){
    // Replay known orders in each world. This also samples our future refill
    // and any draw effects without consulting the real shuffled order.
    let reply=world;
    for(const command of candidate.commands)reply=apply(reply,command,{record:false});
    reply=endSearchTurn(reply);
    const response=reply.phase==='ended'?{s:reply}:searchTurn(reply,{width:profile.replies,depth:6,nodes:profile.replyNodes,plans:1})[0];
    let value=evaluate(response.s,team);
    if(['hard','nightmare'].includes(profile.id)&&response.s.phase!=='ended'){
     // Own next-turn hand is sampled from our known remaining deck, never the
     // real draw order. Use a short continuation to value delayed setups.
     const continuation=searchTurn(response.s,{width:profile.id==='nightmare'?2:1,depth:profile.id==='nightmare'?3:1,nodes:profile.id==='nightmare'?300:150,plans:1})[0];
     value=value*.35+evaluate(continuation.s,team)*.65;
    }
    outcomes.push(value);
   }
   const mean=outcomes.reduce((n,v)=>n+v,0)/outcomes.length;
   const caution=profile.id==='nightmare'?.25:.15;
   const value=mean*(1-caution)+Math.min(...outcomes)*caution-candidate.steps*.12;
   if(value>bestValue){bestValue=value;best=candidate;}
  }
 }else if(profile.id==='very-easy'){
  // Repeatable, bounded mistakes: choose a near-best purposeful order, never
  // a random illegal command or a pass while useful movement is available.
  // When deploying is best, the mistake is a weaker deployment (unit or hex), never skipping crew.
  const alternatives=candidates.filter(c=>c.first.type!=='end'&&c.value>=best.value-45&&(best.first.type!=='deploy'||c.first.type==='deploy'));
  if(alternatives.length){const random=randomSource(hashText(JSON.stringify([s.units,s.globalTurn,s.players[team].energy])));if(random()<.6)best=alternatives[Math.floor(random()*alternatives.length)];}
 }
 if(best.first.type==='end'){const id=cycleCard(s);if(id)return [{type:'cycle',cardId:id}];}
 return best.commands.length?best.commands:[best.first];
}

export function chooseAction(state,options){return choosePlan(state,options)[0];}

// The worker follows the plan it just evaluated instead of repeating an entire
// search after each animation. A draw, changed board, undo, new difficulty or
// turn always invalidates it. No cache is shared between opponents/matches.
function visibleKey(s){
 const players=Object.fromEntries(Object.entries(s.players).map(([team,p])=>{const {hand,drawPile,...publicPlayer}=p;return [team,{...publicPlayer,hand:team===s.activeTeam?hand:hand.length,drawCount:drawPile.length,revealed:[...p.discardPile,...(team===s.activeTeam?hand:[])].map(id=>s.cardInstances[id])}];}));
 return JSON.stringify([s.contentHash,s.objective,s.mapId,s.difficulty,s.phase,s.winner,s.activeTeam,s.globalTurn,s.nextCommandSequence,s.units,s.buildings,s.core,s.extraction,s.zones,s.coreTravelTurn,s.coreTravelUsed,s.completedPlayerTurns,players]);
}
export function createBot(){
 let pending=[],expected=null;
 return state=>{
  if(expected!==visibleKey(state))pending=[];
  let action;
  if(pending.length){action=pending.shift();try{apply(state,action,{record:false});}catch{pending=[];action=null;}}
  if(!action){pending=choosePlan(state);action=pending.shift();}
  const next=apply(state,action,{record:false});
  if(next.phase!=='actions'||next.activeTeam!==state.activeTeam||next.events.some(e=>['draw','cycle'].includes(e.type)))pending=[];
  expected=visibleKey(next);return action;
 };
}
