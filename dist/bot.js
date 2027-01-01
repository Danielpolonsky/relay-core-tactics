import {usefulBuilder,deniedStep,fieldOrders,fieldChoices,familyValue,extraRange} from './family/bot-evaluation.js';
// Engine commands select their own version. Search also reads live definition
// bindings outside commands (including for hidden-hand sampling and scoring).
const savedView=s=>C?.familyVersion===1&&s.familyVersion===undefined||Rules.previousFamilyMatch(s);
const boundedMatch=s=>s.familyVersion===1||s.collectionRules;
import {C,CH,CA,alive,other,dist,side,carries,shortestDistance,legalActions,prepareSearchSnapshot,apply,los,contested,isAssault,general,jabPower,speed,cells,jabRange,structures,powered,buildingActive,surrounded,personalCards,circuit,frozen,warmed,paths,moveRange,unitMaxHealth,matchCardDefinition,dirs,blocked,homeAllowed,free} from './engine.js';
import {practiceBot,opponentStyleValue,opponentActionBonus} from './bot-opponents.js';
// Evaluation repeatedly asks about the same visible pieces. Cache lists only
// for the duration of one evaluation; callers may freely mutate fixtures later.
let evaluationContext=null;
const visibleAlive=(s,t)=>evaluationContext?.s===s?evaluationContext.units.filter(u=>!t||u.team===t):alive(s,t);
const visibleStructures=(s,t)=>evaluationContext?.s===s?evaluationContext.buildings.filter(b=>!t||b.team===t):structures(s,t);
// Estimate reply pressure from visible positions and public robot identities only.
const coldPenalty=(s,u)=>frozen(s,u)?16+(carries(s,u)?22:0):(u.chill||0)*3;
function danger(s,u){const threats=visibleAlive(s,other(u.team)).map(v=>{const d=dist(v.position,u.position),visible=los(s,v.position,u.position),range=u.isGeneral?Math.min(2,jabRange(v)):jabRange(v),power=jabPower(v)+(v.power||0);return frozen(s,v)?0:d<=range&&visible?power:d<=range+speed(v)?power*.55:0;}).sort((a,b)=>b-a);return (threats[0]||0)+(threats[1]||0)*.65;}
function tacticsValue(s,t){let score=0;for(const u of visibleAlive(s,t).filter(u=>!u.isGeneral)){
 const pressure=danger(s,u),health=u.health+u.shield;
 score-=Math.max(0,pressure-health+1)*5;
 if(surrounded(s,u,other(t)))score-=5;

 // Crew with infection can fuel Bloom consumption. Frozen crew
 // are already penalized above; their shields still protect the next thaw.
 if(s.players[other(t)].faction==='aliens')score-=(u.spores||0)*1.5;
 }return score;}
// Reserves retain value; losing a unit's final life is a permanent material loss.
function reserveValue(s,t){if(s.deploymentMode!=='paid')return 0;return Object.values(s.units).filter(u=>u.team===t&&!u.isGeneral).reduce((n,u)=>n+(u.position?30:u.deployments>=2?-40:u.deployments===1?8:16),0);}
function assaultValue(s,team){let score=0;for(const t of [team,other(team)]){const sign=t===team?1:-1,g=general(s,t),enemy=general(s,other(t)),crew=visibleAlive(s,t).filter(u=>!u.isGeneral),foes=visibleAlive(s,other(t)).filter(u=>!u.isGeneral);score+=sign*(infrastructureValue(s,t)+g.health*65+g.shield*3+crew.reduce((n,u)=>n+u.health*3+u.shield*2+(u.power||0)*3-(u.spores||0)*2-(u.root?3:0)-coldPenalty(s,u)+(warmed(s,u)?1:0),0)-(4-crew.length)*30);
 const goals=cells(s).filter(p=>dist(p,enemy.position)<=2&&(!Object.values(s.units).some(v=>v.isGeneral&&v.position&&v.position.q===p.q&&v.position.r===p.r)));
 for(const u of crew){const d=shortestDistance(s,u.position,goals);score-=sign*d*7;const range=dist(u.position,enemy.position);if(range<=2&&los(s,u.position,enemy.position))score+=sign*(10+Math.min(jabPower(u),2)*3);}
 const threats=foes.map(u=>{const d=dist(u.position,g.position);return d<=2&&los(s,u.position,g.position)?jabPower(u)+2:d<=speed(u)+1?1:0;}).sort((a,b)=>b-a);const pressure=(threats[0]||0)+(threats[1]||0)*.6;score-=sign*(pressure*8+Math.max(0,pressure-g.health-g.shield)*35);if(pressure>0)for(const u of crew)if(dist(u.position,g.position)<=2)score+=sign*4;
 }return score+tacticsValue(s,team)-tacticsValue(s,other(team))+reserveValue(s,team)-reserveValue(s,other(team));}
function infrastructureValue(s,t){let score=0;for(const b of visibleStructures(s,t)){const active=buildingActive(s,b),on=powered(s,b),enemies=visibleAlive(s,other(t)).filter(u=>!u.isGeneral&&dist(u.position,b.position)<=3&&los(s,b.position,u.position));score+=b.health*.5+(active?2:0);if(['turret','cannon'].includes(b.kind))score+=(on?6:0)+enemies.length*(on?12:2);if(b.kind==='generator')score+=(circuit(s,b).some(u=>!u.isBuilding&&!u.isGeneral)?4:0)+circuit(s,b).filter(u=>['turret','cannon'].includes(u.kind)).length*8;if(b.kind==='pylon')score+=on?5:1;if(['gate','tunnel'].includes(b.kind)){const exits=visibleStructures(s,t).filter(v=>v.id!==b.id&&v.kind===b.kind);score+=exits.length?Math.min(12,dist(exits[0].position,b.position)*2):1;}if(b.kind==='organ')score+=enemies.length*4;if(b.kind==='root')score+=visibleAlive(s,t).filter(u=>dist(u.position,b.position)<=2&&u.health<CH[u.characterId].maxHealth).length*3;if(CH[b.characterId].fort){
 const near=visibleAlive(s,t).filter(u=>!u.isGeneral&&dist(u.position,b.position)===1);
 const role=CH[b.characterId].role;
 if(role==='offense'||role==='control')score+=Math.min(2,enemies.length)*3;
 else if(role==='economy')score+=(near.length||on)?5:1;
 else if(b.characterId==='ice_cairn'){
  const actor=s.units[b.builderId];
  score+=actor&&usefulBuilder(s,actor,Rules,b.position)?4:-4;
 }else if(near.some(u=>u.health<CH[u.characterId].maxHealth||u.shield<2))score+=4;
}if(b.kind==='cache')score+=visibleAlive(s,t).some(u=>dist(u.position,b.position)===1)?6:1;}return score;}
function coreEvaluate(s,team,style=null){
 if(s.phase==='ended')return s.winner===team?1e6:s.winner===other(team)?-1e6:0;
 const previous=evaluationContext;evaluationContext={s,units:alive(s),buildings:structures(s)};
 if(s.familyVersion===1&&team==='N'&&!style)style=practiceBot(s);
 try{return evaluatePosition(s,team)+familyValue(s,team,Rules)+(style?opponentStyleValue(s,team,style):0);}finally{evaluationContext=previous;}
}
function evaluatePosition(s,team){const foe=other(team);if(isAssault(s))return assaultValue(s,team);let score=(s.players[team].score-s.players[foe].score)*1200;
 for(const t of [team,foe]){const sign=t===team?1:-1,us=visibleAlive(s,t),them=visibleAlive(s,other(t));score+=sign*(infrastructureValue(s,t)+us.reduce((n,u)=>n+u.health*4+u.shield*2.4+(u.power||0)*2.5-(u.mark?3:0)-(u.spores||0)*3-(u.root?4:0)-coldPenalty(s,u)+(warmed(s,u)?1:0),0)+(s.zones||[]).filter(z=>z.team===t).length*2);score-=sign*(3-us.length)*36;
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
 {id:'very-easy',name:'Very Easy',description:'Forgiving; sometimes misses better moves.',width:1,depth:1,nodes:300,plans:6,replies:0,samples:1},
 {id:'easy',name:'Easy',description:'Spots attacks and short combinations.',width:2,depth:2,nodes:700,plans:3,replies:0,samples:1},
 {id:'standard',name:'Normal',description:'Plans turns; checks counterattacks.',width:5,depth:6,nodes:1800,plans:3,replies:2,replyNodes:300,samples:1},
 {id:'hard',name:'Hard',description:'Searches wider; weighs enemy hands and next response.',width:8,depth:6,nodes:2600,plans:4,replies:3,replyNodes:400,samples:2},
 {id:'nightmare',name:'Nightmare',description:'Strongest rival. Anticipates replies; plans next turn. Thinks longer.',width:12,depth:6,nodes:3600,plans:4,replies:4,replyNodes:600,samples:3}
].map(Object.freeze));
export const difficultyProfile=id=>DIFFICULTIES.find(d=>d.id===(id==='normal'?'standard':id))||DIFFICULTIES[2];
const hashText=text=>{let n=2166136261;for(const c of text)n=Math.imul(n^c.charCodeAt(0),16777619);return n>>>0;};
const randomSource=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
function mixCards(ids,random){const result=[...ids];for(let i=result.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[result[i],result[j]]=[result[j],result[i]];}return result;}

// Only an actually available private-top-two choice justifies reading our next two cards.
// This is the solo AI equivalent of the server's active-seat private preview. The
// hypothetical world never receives hidden enemy choices or true enemy deck order.
const whiteoutPeek='sig_whiteout_deepfreeze.2.b',oraclePeek='sig_oracle_vision.1.a',oracleCrewPeek='oracle.1.a',scoutPeek='sig_scout_signal.1.a';
const equipped=(v,id)=>v?.training?.evolutions?.includes(id)===true;
function ownPeek(s,budget=null,peekCommands=null){
 const p=s.players[s.activeTeam];if(!s.collectionRules||s.phase!=='actions'||p.energy<=0||p.drawPile.length<2)return [];
 const top=p.drawPile.slice(0,2);
 for(const cardId of p.hand){const c=s.cardInstances[cardId],name=CA[c?.definitionId]?.actor;if(!['whiteout','oracle','scout'].includes(name))continue;const a=s.units[s.activeTeam+':'+name];
  if(!a?.position||frozen(s,a))continue;
  if(name==='whiteout'&&!equipped(c,whiteoutPeek)||name==='oracle'&&!equipped(c,oraclePeek)&&!equipped(a,oracleCrewPeek)||name==='scout'&&!equipped(c,scoutPeek))continue;
  const preview=budget?sliceBudget(budget,24,1800):null;
  const options=legalActions(s,{actorId:a.id,cardId,includeCrewEvolutions:true,...(preview?{searchBudget:preview}:{})});
  if(name==='whiteout'&&top.every(id=>options.some(o=>o.rimeSignature?.id===whiteoutPeek&&o.rimeSignature.bottom===id))||
     name==='oracle'&&[0,1].every(i=>options.some(o=>o.bloomSpell?.id===oraclePeek&&o.bloomSpell.index===i||o.bloomCrew?.id===oracleCrewPeek&&o.bloomCrew.index===i))||
     name==='scout'&&[0,1].every(i=>options.some(o=>o.bown?.k==='drawPick'&&o.bown.i===i))){if(peekCommands)peekCommands.push(...options.filter(o=>knownDrawSelection(o,top)));return top;}
 }return [];
}
function publicBoard(state,team){
 const {players,cardInstances,rngByTeam,history,events,...board}=state,foe=other(team);
 // Passive bookkeeping can be created merely because an unseen spell is trained.
 // Drop private receipts/flags for unrevealed hostile spell tracks, retaining
 // already paid effects (fields, status, captured board and spent tokens).
 const result=structuredClone(board),ids=[...players[foe].discardPile,...visibleStructures(state,foe).map(b=>b.cardId).filter(Boolean)];
 const revealed=ids.map(id=>cardInstances[id]).filter(Boolean),knownOwner=(u,prefix)=>revealed.some(c=>CA[c.definitionId]?.actor===u.characterId&&Object.keys(c.training?.hooks||{}).some(k=>k.startsWith(prefix)));
 const knownSlip= revealed.some(c=>c.definitionId==='sig_slipstream'&&equipped(c,'sig_slipstream.1.a'));
 for(const u of Object.values(result.units)){if(u.bown?.shownTop&&Object.hasOwn(u.bown.shownTop,'id')){const v=u.bown.shownTop,face=cardInstances[v.id]?.definitionId;delete v.id;if(face)v.definitionIdAtReveal=face;}if(u.team!==foe)continue;
  if(!knownOwner(u,'brambleOwned.')){delete u.bownTracked;if(u.bown)for(const k of ['runner','armor','follow','patient','lastPack'])delete u.bown[k];}if(!knownOwner(u,'circuitFinal.')&&u.cfo)for(const k of Object.keys(u.cfo))if(k!=='departure')delete u.cfo[k];
  if(u.bown&&!Object.keys(u.bown).length)delete u.bown;
  if(u.cfo){if(!knownSlip)delete u.cfo.departure;if(!Object.keys(u.cfo).length)delete u.cfo;}
 }
 return result;
}
export function createSearchState(state,sample=0,knownPeek=null){
 if(savedView(state))return Rules.withMatchRules(state,()=>createSearchState(state,sample,knownPeek));
 if(!boundedMatch(state))return legacyCreateSearchState(state,sample);
 const {players,cardInstances}=state,team=state.activeTeam,foe=other(team),board=publicBoard(state,team);
 const result={...board,players:{},cardInstances:{},rngByTeam:{S:1,N:1},history:[],events:[]};
 const own=players[team],enemy=players[foe],peek=knownPeek??ownPeek(state);
 const attached=[...new Set(visibleStructures(state).map(b=>b.cardId).filter(Boolean))];
 const known=[...own.hand,...own.drawPile,...own.discardPile,...enemy.discardPile,...attached];
 for(const id of known)result.cardInstances[id]=structuredClone(cardInstances[id]);
 result.players[team]=structuredClone(own);
 const {hand,drawPile,...publicEnemy}=enemy;
 result.players[foe]=structuredClone({...publicEnemy,hand:[],drawPile:[]});
 const ownUnknown=own.drawPile.filter(id=>!peek.includes(id)).sort((a,b)=>cardInstances[a].definitionId.localeCompare(cardInstances[b].definitionId)||a.localeCompare(b));
 const seed=hashText(JSON.stringify([board.units,board.buildings,board.core,board.zones,board.globalTurn,own.hand.map(id=>cardInstances[id].definitionId),enemy.discardPile.map(id=>cardInstances[id].definitionId),peek.map(id=>cardInstances[id].definitionId),sample]));
 const random=randomSource(seed);
 result.players[team].drawPile=[...peek,...mixCards(ownUnknown,random)];
 const revealedIds=[...enemy.discardPile,...attached.filter(id=>cardInstances[id].owner===foe)],revealed=revealedIds.map(id=>cardInstances[id].definitionId);
 const revealedTraining=new Map(revealedIds.map(id=>[cardInstances[id].definitionId,cardInstances[id].training]));
 const remaining=personalCards({characters:enemy.characterIds});
 for(const id of revealed){const i=remaining.indexOf(id);if(i>=0)remaining.splice(i,1);}
 const hiddenCount=hand.length+drawPile.length;
 const pool=C.cards.filter(c=>c.kind==='common'&&(!c.faction||c.faction===enemy.faction)).map(c=>c.id);
 while(remaining.length<hiddenCount){const choices=pool.filter(id=>revealed.filter(d=>d===id).length+remaining.filter(d=>d===id).length<(CA[id]?.maxCopies??2));if(!choices.length)break;remaining.push(choices[Math.floor(random()*choices.length)]);}
 const hidden=mixCards(remaining,random).slice(0,hiddenCount).map((definitionId,i)=>{const id=`bot:${foe}:${i}`,training=revealedTraining.get(definitionId);result.cardInstances[id]={definitionId,owner:foe,...(training?{training:structuredClone(training)}:{})};return id;});
 result.players[foe].hand=hidden.slice(0,hand.length);
 result.players[foe].drawPile=hidden.slice(hand.length);
 result.rngByTeam={S:Math.floor(random()*4294967295)||1,N:Math.floor(random()*4294967295)||1};
 return prepareSearchSnapshot(result);
}

// Card instances and their training are immutable within a hypothetical world;
// the cards themselves are distinguished by zones, and by a separate command
// key. Everything else except per-command events/history is rules gameplay state.
// New progression fields automatically participate rather than silently merging
// a trapped board, escrow, queued reaction or spent milestone with a plain board.
export function searchPositionKey(s){const {cardInstances,history,events,...rules}=s;return JSON.stringify(rules);}
function orderKey(s,a,deckKeys){const {cardId,...rest}=a;return JSON.stringify({...rest,card:cardId?deckKeys.get(cardId):null});}
function diverse(nodes,count){
 nodes.sort((a,b)=>b.value-a.value);
 const chosen=[],left=[],positions=new Set(),families=new Map(),cap=Math.max(2,Math.ceil(count/3));
 for(const node of nodes){const key=searchPositionKey(node.s);if(positions.has(key))continue;positions.add(key);const family=JSON.stringify(node.first);if((families.get(family)||0)>=cap){left.push(node);continue;}families.set(family,(families.get(family)||0)+1);chosen.push(node);if(chosen.length===count)return chosen;}
 return chosen.concat(left.slice(0,count-chosen.length));
}
const endSearchTurn=s=>s.phase==='ended'?s:apply(s,{type:'end'},{record:false});
// Paid deployment: consider a few distinct home hexes per reserve unit — its usual
// slot, the one nearest the objective and the one nearest our general — instead of
// every free hex. Keeps search time down and leaves budget for real tactics.
const same=(a,b)=>a&&b&&a.q===b.q&&a.r===b.r;
function deployChoices(s,u,hexes){if(hexes.length<=3)return hexes;const objective=isAssault(s)?general(s,other(u.team))?.position:(s.core.mode==='carried'?s.units[s.core.carrierId]?.position:s.core.position),home=isAssault(s)?general(s,u.team)?.position:null,closest=t=>t?hexes.reduce((b,h)=>dist(h,t)<dist(b,t)?h:b,hexes[0]):null,pick=[hexes[0]];for(const h of [closest(objective),closest(home)])if(h&&!pick.some(p=>same(p,h)))pick.push(h);return pick;}

// A plan ends at any draw, hidden-deck order change or private reveal. Its
// next command must be selected using the newly authorized information, never a
// sampled card handle. Candidate reply simulation can still assess sample draws.
function knownDrawSelection(cmd,known){
 if(known.length!==2)return null;
 if(cmd.rimeSignature?.id===whiteoutPeek&&known.includes(cmd.rimeSignature.bottom))return known.find(id=>id!==cmd.rimeSignature.bottom);
 if(cmd.bown?.k==='drawPick'&&[0,1].includes(cmd.bown.i))return known[cmd.bown.i];
 if(cmd.bloomSpell?.id===oraclePeek&&[0,1].includes(cmd.bloomSpell.index))return known[cmd.bloomSpell.index];
 if(cmd.bloomCrew?.id===oracleCrewPeek&&[0,1].includes(cmd.bloomCrew.index))return known[cmd.bloomCrew.index];
 return null;
}
function peekPreference(s,cmd,known){
 const selected=knownDrawSelection(cmd,known);if(!selected)return 0;
 const value=id=>{const d=CA[s.cardInstances[id].definitionId],a=s.units[s.activeTeam+':'+d.actor];return (d.actor==='anyFriendly'||a?.position&&!frozen(s,a)?4:0)-d.energy;};
 return value(selected)>=Math.max(...known.map(value))?.6:0;
}

function knowledgeBoundary(before,after,command){
 if(after.events.some(e=>['draw','cycle'].includes(e.type))||command.bown?.k==='beacon')return true;
 const team=before.activeTeam,a=before.players[team].drawPile,b=after.players[team].drawPile;
 return a.length!==b.length||a.some((id,i)=>id!==b[i]);
}
// Deterministic work budgets are global to one decision (including hypothetical
// opponent replies), not per node. An engine attempt is weighted because it
// executes the actual reducer; candidate construction and scans also count.
export const EVOLVED_SEARCH_LIMITS=Object.freeze({
 'very-easy':Object.freeze({attempts:120,work:8400,depth:1,width:1,plans:3,replies:0,samples:1}),
 easy:Object.freeze({attempts:210,work:14700,depth:2,width:2,plans:3,replies:0,samples:1}),
 standard:Object.freeze({attempts:900,work:63000,depth:3,width:2,plans:3,replies:2,samples:1}),
 hard:Object.freeze({attempts:1150,work:80500,depth:4,width:3,plans:4,replies:3,samples:2}),
 nightmare:Object.freeze({attempts:1500,work:105000,depth:4,width:3,plans:4,replies:3,samples:3})
});
function makeBudget(attempts,work){
 const used={attempts:0,work:0,kinds:{},lanes:{}};
 const b={used,limits:{attempts,work},record(group,rows){const a=used.lanes[group]||{queries:0,accepted:0,evolved:0};a.queries++;a.accepted+=rows.length;a.evolved+=rows.filter(x=>hasVariant(x.action)).length;used.lanes[group]=a;},remaining:()=>({attempts:Math.max(0,attempts-used.attempts),work:Math.max(0,work-used.work)}),
  take(kind='attempt',units=1){if(!Number.isSafeInteger(units)||units<=0)return false;const n=kind==='attempt'?units:0,w=kind==='attempt'?4*units:units;
   if(used.attempts+n>attempts||used.work+w>work)return false;
   used.attempts+=n;used.work+=w;used.kinds[kind]=(used.kinds[kind]||0)+units;return true;}
 };return b;
}
function sliceBudget(parent,attempts,work){
 const local=makeBudget(Math.min(attempts,parent.remaining().attempts),Math.min(work,parent.remaining().work));
 const take=local.take.bind(local),note=local.record.bind(local);local.record=(g,x)=>{note(g,x);parent.record(g,x);};local.take=(k='attempt',n=1)=>{const r=local.remaining(),p=parent.remaining(),a=k==='attempt'?n:0,w=k==='attempt'?4*n:n;if(r.attempts<a||r.work<w||p.attempts<a||p.work<w)return false;if(!parent.take(k,n))return false;return take(k,n);};return local;
}
const budgetLeft=b=>b.remaining().attempts>0&&b.remaining().work>0;
// One family is a paid card+actor/ordinary action+actor/standing order; many
// paths to the same destination cannot crowd out all other tactical families.
function family(a){return [a.type,a.action||'',a.actorId||a.unitId||a.buildingId||'',a.cardId||'',a.circuit?.id||a.rime?.id||a.bloomCrew?.id||a.brambleOrders?.[0]?.id||a.circuitVariant?.k||a.rimeSignature?.id||a.brambleSpell?.kind||a.bown?.k||a.circuitOrder?.id||a.rimeOrder?.id||''].join(':');}
const ordinaryKeys=new Set(['type','action','actorId','unitId','targetId','targetIds','recipientId','mode','cardId','hex','hexes','path','buildingId','exitId']);
function hasVariant(a){return ['mantleOrder','passiveOrder','nominateMender','bloomOrder','brambleRelease','packTransfer','ownedBrambleMove'].includes(a.type)||Object.keys(a).some(k=>!ordinaryKeys.has(k));}
function picks(nodes,n,keepEnd=false){const sorted=[...nodes].sort((a,b)=>b.value-a.value),out=[],seen=new Set(),first=new Set(),reserved=new Set();
 const add=x=>{if(!x||out.includes(x)||out.length>=n)return false;const key=searchPositionKey(x.s);if(seen.has(key))return false;seen.add(key);out.push(x);first.add(family(x.first));return true;};
 // Always reserve strongest score. At least one genuine standing order (which
 // can pay off during the opposing response) and a paid evolved alternative
 // may fill separate diversity slots when the beam has room.
 if(sorted.length)add(sorted[0]);
 if(keepEnd&&n>1&&!out.some(x=>x.first.type==='end'&&hasVariant(x.first)))add(sorted.find(x=>x.first.type==='end'&&hasVariant(x.first)));
 if(keepEnd&&n>2&&!out.some(x=>hasVariant(x.first)&&x.first.type!=='end'))add(sorted.find(x=>x.first.type!=='end'&&hasVariant(x.first)));
 for(const node of sorted){if(out.length>=n)break;if(!first.has(family(node.first)))add(node);}
 for(const node of sorted){if(out.length>=n)break;add(node);}
 return out.sort((a,b)=>b.value-a.value);
}

const roundRobin=groups=>{const out=[],max=Math.max(0,...groups.map(g=>g.length));for(let i=0;i<max;i++)for(const group of groups)if(group[i])out.push(group[i]);return out;};
function partitions(s,limit){
 const team=s.activeTeam,p=s.players[team],members=alive(s,team).filter(u=>!frozen(s,u)),foes=alive(s,other(team)),goal=isAssault(s)?general(s,other(team))?.position:(s.core.mode==='carried'?s.units[s.core.carrierId]?.position:s.core.position);
 const threat=u=>foes.reduce((n,f)=>Math.min(n,dist(u.position,f.position)),99);
 members.sort((a,b)=>Number(b.isGeneral)-Number(a.isGeneral)||threat(a)-threat(b)||a.id.localeCompare(b.id));
 const mk=(group,opts,prio=0)=>({group,opts,prio}),end=[mk('end',{mode:'end'},2)],jab=[],move=[],card=[],help=[],build=[],utility=[];
 for(const a of members){
  if(s.familyVersion===1&&a.builtDeployment!==(a.deployments??1)&&C.buildings.some(d=>d.builderId===a.characterId&&d.energy<=p.energy)&&usefulBuilder(s,a,Rules))
   build.push(mk('construct',{mode:'construct',actorId:a.id},1));
  if(p.energy){jab.push(mk('jab',{mode:'jab',actorId:a.id},3));move.push(mk('move',{mode:'step',actorId:a.id},1));if(a.isGeneral)help.push(mk('general',{mode:'general',actorId:a.id}));if(carries(s,a))help.push(mk('handoff',{mode:'handoff',actorId:a.id},2));}
  if(a.training?.evolutions?.length){utility.push(mk('prep',{mode:'passiveOrder',actorId:a.id}));utility.push(mk('prep',{mode:'bloomOrder',actorId:a.id}));}
 }
 const frozenCrew=alive(s,team).filter(a=>frozen(s,a)||a.chill>0);if(p.energy)for(const a of frozenCrew)help.unshift(mk('thaw',{mode:'thaw',actorId:a.id},2));
 for(const id of p.hand){const d=CA[s.cardInstances[id]?.definitionId];if(!d||d.energy>p.energy+1)continue;
  const trained=s.cardInstances[id].training?.evolutions?.length>0;
  const actors=members.filter(a=>!a.isGeneral&&(d.actor==='anyFriendly'||d.actor===a.characterId));
  // A common card may be cast by four crew; round-robin across the cards at
  // each actor index rather than spend the entire budget on the first caster.
  const signature=s.familyVersion===1&&d.effect.handler==='mantle';
  if(signature&&!trained&&d.energy>p.energy)continue;
  if(actors.length)card.push(actors.map(a=>mk(signature?'signature':trained?'evo-card':'card',{cardId:id,actorId:a.id},signature||trained?3:1)));
 }
 const cards=roundRobin(card.sort((a,b)=>b[0].prio-a[0].prio));
 if(p.energy){for(const b of visibleStructures(s,team)){if(['turret','cannon'].includes(b.kind))build.push(mk('fire',{mode:'fire',buildingId:b.id},2));if(b.kind==='gate'||b.kind==='tunnel')build.push(mk('travel',{mode:'travel',buildingId:b.id}));if(b.health<unitMaxHealth(b))help.push(mk('repair',{mode:'repair',buildingId:b.id}));}
  if(s.deploymentMode==='paid')for(const u of Object.values(s.units).filter(u=>u.team===team&&!u.isGeneral&&!u.position&&u.deployments<2))build.push(mk('deploy',{mode:'deploy',actorId:u.id},2));}
 if(s.bloomEscrows?.length||s.bcFields?.length||s.bownActive||Object.values(s.units).some(u=>u.team===team&&(u.packReserve||u.bcReceipts||u.bown)))for(const mode of ['brambleRelease','packTransfer','ownedBrambleMove','nominateMender'])utility.push(mk('support',{mode}));
 // Major lanes alternated on the first pass; deepening a single hand card
 // cannot consume the allowance belonging to defense, movement, or paid Jab.
 const orders=Array.from(fieldOrders(s),order=>({group:'field',order,prio:3}));
 return {parts:roundRobin([end,jab,cards,move,help,build,orders,utility]),members,foes,goal};
}
function actualCandidate(s,a,b){if(!b.take('attempt'))return null;try{return {action:a,state:apply(s,a,{record:false})};}catch{return null;}}
// Objective probes choose a small number of directional routes based solely on
// printed movement/attack geometry, then execute them with the real reducer.
// Never assume a heuristic route is legal (roots, blockers, traps and carrier
// travel are authoritatively checked). Keeping a few alternate paths avoids
// short-lexicographic prefix bias without exhaustive path combinations.
const pkey=p=>p.q+','+p.r;
function objectiveGoals(s,a){
 if(isAssault(s)){const g=general(s,other(a.team));return g?.position?[g.position]:[];}
 if(carries(s,a))return side(a.team,s).extraction;
 const core=s.core.mode==='carried'?s.units[s.core.carrierId]?.position:s.core.position;
 return core?[core]:[];
}
function objectiveRank(s,a,p,goals){
 const d=Math.min(...goals.map(g=>dist(p,g)));
 if(!isAssault(s))return 10*d;
 const g=general(s,other(a.team)),range=Math.min(2,jabRange(a));
 // For a Jab to happen THIS turn, the destination must reach that crew's
 // actual range, not merely the two-hex general targetability boundary.
 if(g?.position&&d<=range&&los(s,p,g.position))return d*.2-30;
 return 12*Math.max(0,d-range)+d*.5;
}
function directedRoutes(s,a,max,cross,b,goal,limit=2){
 if(a.root||frozen(s,a)||max<=0||!goal.length)return [];
 if(carries(s,a))max=1;
 max=Math.min(4,max);
 const occupied=new Map([...alive(s),...structures(s)].filter(u=>u.position&&u.health>0).map(u=>[pkey(u.position),u]));
 const endpoint=x=>x.at(-1)||a.position,rank=x=>objectiveRank(s,a,endpoint(x),goal)+x.length*.03;
 let beam=[[]],found=[];
 for(let d=0;d<max&&budgetLeft(b);d++){
  const next=[],counts=new Map();
  for(const path of beam){for(const dir of dirs){if(!b.take('generate'))return found.sort((x,y)=>rank(x)-rank(y)).slice(0,limit);
   const p=endpoint(path),q={q:p.q+dir.q,r:p.r+dir.r},k=pkey(q),occ=occupied.get(k);
   if(blocked(s,q)||deniedStep(s,a,p,q,Rules)||!homeAllowed(s,a,q)||pkey(a.position)===k||path.some(z=>pkey(z)===k)||occ&&(!cross||occ.team!==a.team||occ.isBuilding))continue;
   const line=[...path,q];next.push(line);if(!occ)found.push(line);
  }}
  next.sort((x,y)=>rank(x)-rank(y));
  beam=[];for(const path of next){const k=pkey(endpoint(path));if((counts.get(k)||0)>=2)continue;counts.set(k,(counts.get(k)||0)+1);beam.push(path);if(beam.length>=12)break;}
 }
 const out=[],used=new Set();for(const path of found.sort((x,y)=>rank(x)-rank(y))){const k=pkey(endpoint(path));if(used.has(k))continue;used.add(k);out.push(path);if(out.length===limit)break;}return out;
}
function isDamageCard(e){return !!e&&(Number(e.damage)>0||Number(e.centerDamage)>0||e.ops?.some(op=>['hit','damage','shatter','lifesteal'].includes(op.type)));}
function immediateObjectiveHits(s,b,onlyCard=null){
 if(!isAssault(s)||!s.players[s.activeTeam].energy)return [];
 const team=s.activeTeam,g=general(s,other(team));if(!g?.position)return [];
 const actors=alive(s,team).filter(a=>!a.isGeneral&&!frozen(s,a)&&dist(a.position,g.position)<=2).sort((a,z)=>jabPower(z)+(z.power||0)-jabPower(a)-(a.power||0)||a.id.localeCompare(z.id));
 const hits=[];
 const add=c=>{const x=actualCandidate(s,c,b);if(x&&(x.state.phase==='ended'&&x.state.winner===team||general(x.state,other(team)).health<g.health||general(x.state,other(team)).shield<g.shield))hits.push(x);};
 for(const a of actors){if(!budgetLeft(b))break;
  if(!onlyCard&&a.basicJabTurn!==s.globalTurn&&dist(a.position,g.position)<=Math.min(2,jabRange(a)))add({type:'basic',action:'jab',actorId:a.id,targetId:g.id});
  for(const id of onlyCard?[onlyCard]:s.players[team].hand){if(!budgetLeft(b))break;const d=matchCardDefinition(s,id),e=d?.effect;
   if(!d||!isDamageCard(e)||d.actor!=='anyFriendly'&&d.actor!==a.characterId||d.energy>s.players[team].energy+1||e.target==='self'||e.target==='ally'||e.target==='hex'||e.target==='path'||e.crewOnly)continue;
   add({type:'play',mode:'printed',cardId:id,actorId:a.id,targetId:g.id,...(e.handler==='lunge'?{path:[]}:{})});
  }
 }return hits.sort((a,z)=>Number(z.state.winner===team)-Number(a.state.winner===team)||general(a.state,other(team)).health-general(z.state,other(team)).health);
}
function movementObjectives(s,b){
 const team=s.activeTeam,p=s.players[team],out=[],actors=alive(s,team).filter(a=>!a.isGeneral&&!frozen(s,a)&&!a.root);
 actors.sort((a,z)=>Number(carries(s,z))-Number(carries(s,a))||objectiveRank(s,a,a.position,objectiveGoals(s,a))-objectiveRank(s,z,z.position,objectiveGoals(s,z))||a.id.localeCompare(z.id));
 const specs=[];
 for(const a of actors){
  const goals=objectiveGoals(s,a);if(!goals.length)continue;
  if(a.basicMoveTurn!==s.globalTurn)specs.push({a,goals,max:moveRange(s,a),cost:1,base:{type:'basic',action:'step',actorId:a.id},cross:false});
  for(const cardId of p.hand){const d=matchCardDefinition(s,cardId),e=d?.effect;if(!d||d.actor!=='anyFriendly'&&d.actor!==a.characterId||d.energy>p.energy+1||!e)continue;
   const op=e.ops?.find(x=>x.type==='move'),blink=e.target==='hex'&&e.ops?.some(x=>x.type==='blink');
   const max=e.handler==='move'||e.handler==='lunge'||e.handler==='snatch'?e.maxSteps||1:e.target==='path'&&op?op.amount:0;
   if(blink||max>0)specs.push({a,goals,max,blink,range:e.range,cost:d.energy,cross:!!(e.mayCrossAllies||op?.cross),attack:e.handler==='lunge',base:{type:'play',mode:'printed',actorId:a.id,cardId}});
  }
 }
 // Interleave spell and ordinary movement by likely directional payoff, not
 // deck definition name/order; keep the carrier privileged in Core Heist.
 const scored=specs.map(x=>({...x,hope:Math.max(0,objectiveRank(s,x.a,x.a.position,x.goals)-Math.max(x.max||x.range||0,0)*12)+(isAssault(s)&&x.a.basicJabTurn!==s.globalTurn?0:5)+x.cost*.2+(carries(s,x.a)?-100:0)})).sort((a,z)=>a.hope-z.hope||a.a.id.localeCompare(z.a.id));
 const tried=new Map();
 for(const x of scored){if(!budgetLeft(b))break;const n=tried.get(x.a.id)||0;if(n>=3)continue;tried.set(x.a.id,n+1);
  const slice=sliceBudget(b,3,1800);let routes=[];
  if(x.blink){for(const h of cells(s)){if(!slice.take('scan'))break;if(dist(x.a.position,h)<=x.range&&free(s,h)&&homeAllowed(s,x.a,h)&&los(s,x.a.position,h))routes.push([h]);}routes.sort((a,z)=>objectiveRank(s,x.a,a[0],x.goals)-objectiveRank(s,x.a,z[0],x.goals));routes=routes.slice(0,2);}
  else routes=directedRoutes(s,x.a,x.max,x.cross,slice,x.goals,2);
  for(const route of routes){if(!budgetLeft(slice))break;const last=route.at(-1);if(objectiveRank(s,x.a,last,x.goals)>objectiveRank(s,x.a,x.a.position,x.goals)&&!x.attack)continue;
   const g=isAssault(s)?general(s,other(team)):null;if(x.attack&&(!g?.position||dist(last,g.position)!==1))continue;
   const a={...x.base,...(x.blink?{hex:last}:{path:route}),...(x.attack?{targetId:g.id}:{})},z=actualCandidate(s,a,slice);
   if(z)out.push(z);
  }
 }
 return out;
}
function objectiveTactics(s,b,hideDraws,knownPeek,peekCommands=[]){
 const team=s.activeTeam,results=[],baseline=evaluate(s,team);
 const done=x=>{b.record('objective',results.map(x=>({action:x.first,state:x.s})));return [x];};
 function push(state,commands){const preference=commands.length?peekPreference(s,commands[0],knownPeek):0;
  const x={s:state,first:commands[0],steps:commands.length,paid:commands.length,commands,preference,value:evaluate(state,team)+preference-commands.length*.12,switched:state.phase==='ended'||state.activeTeam!==team};results.push(x);return x;}
 // Exact adjacent hits catch immediate lethal before any wider evaluation.
 for(const x of immediateObjectiveHits(s,sliceBudget(b,18,1400))) {const r=push(x.state,[x.action]);if(x.state.winner===team)return done(r);}
 // Only a *legally entitled* two-card preview can supply a known drawn face.
 // Verify the selected known card is exactly what this cast drew; if no
 // immediate winning paid hit exists, stop at the draw and replan normally.
 if(hideDraws&&isAssault(s)&&knownPeek.length===2&&s.players[team].energy>=2){
  const peekBudget=sliceBudget(b,24,3000),used=new Set();
  for(const cmd of peekCommands){if(!budgetLeft(peekBudget))break;const id=knownDrawSelection(cmd,knownPeek),key=JSON.stringify(cmd);if(!id||used.has(key))continue;used.add(key);
   const z=actualCandidate(s,cmd,peekBudget);if(!z||!z.state.players[team].hand.includes(id)||z.state.players[team].hand.filter(x=>!s.players[team].hand.includes(x)).join()!==id)continue;
   for(const x of immediateObjectiveHits(z.state,peekBudget,id))if(x.state.winner===team)return done(push(x.state,[cmd,x.action]));
  }
 }
 const r=b.remaining(),moveBudget=sliceBudget(b,Math.max(4,Math.floor(r.attempts*.58)),Math.max(300,Math.floor(r.work*.65)));
 const routes=movementObjectives(s,moveBudget),setup=routes.filter(x=>x.state.phase==='actions'&&x.state.activeTeam===team&&(!hideDraws||!knowledgeBoundary(s,x.state,x.action)));
 const good=setup.map(x=>push(x.state,[x.action])).sort((a,z)=>z.value-a.value);
 // Keep offensive route continuations even if a heal scores better before
 // damage lands; actual paid follow-up attacks supply their own score.
 const front=[...good].sort((a,z)=>{
  const rank=x=>{const u=x.s.units[x.first.actorId];return u?.position?objectiveRank(x.s,u,u.position,objectiveGoals(x.s,u)):999;};
  return rank(a)-rank(z)||z.value-a.value;
 }).slice(0,8);
 const attacksBudget=sliceBudget(b,Math.min(34,b.remaining().attempts),Math.min(4500,b.remaining().work));
 for(const x of [...new Set([...front,...good.slice(0,3)])]){if(!budgetLeft(attacksBudget))break;
  for(const h of immediateObjectiveHits(x.s,attacksBudget)){const z=push(h.state,[...x.commands,h.action]);if(h.state.winner===team)return done(z);}
 }
 // When a flank needs one more movement, use the remaining reserved slice
 // on the best two directional setups, then immediately validate the hit.
 if(isAssault(s))for(const x of front.slice(0,2)){if(!budgetLeft(b)||x.s.players[team].energy<2)continue;const next=sliceBudget(b,Math.min(18,b.remaining().attempts),Math.min(2100,b.remaining().work));
  for(const z of movementObjectives(x.s,next).slice(0,3)){if(hideDraws&&knowledgeBoundary(x.s,z.state,z.action))continue;
   if(!budgetLeft(b))break;
   for(const h of immediateObjectiveHits(z.state,b)){const line=push(h.state,[...x.commands,z.action,h.action]);if(h.state.winner===team)return done(line);}
  }
 }
 // A carrier near the pad can secure an actual visible extraction at turn
 // end. Evaluate real end orders (including equipped standing variants)
 // for its best few moved states, not just their pre-end positions.
 if(!isAssault(s))for(const x of good.slice(0,3)){if(!budgetLeft(b))break;const carrier=x.s.units[x.s.core.carrierId];if(!carrier?.position||carrier.team!==team)continue;
  const local=sliceBudget(b,8,800),opts=legalActions(x.s,{mode:'end',withStates:true,includeCrewEvolutions:true,searchBudget:local});for(const z of opts){if(z.action.type==='end')push(z.state,[...x.commands,z.action]);}}
 b.record('objective',results.map(x=>({action:x.first,state:x.s})));return results.filter(x=>x.value>baseline-30);
}
function tacticalProbe(s,members,foes,goal,b){
 const out=[],team=s.activeTeam,p=s.players[team];if(!p.energy)return out;
 const enemyGeneral=isAssault(s)?general(s,other(team)):null;
 // Immediate lethal/general defense probes and long useful routes are not
 // biased by the engine's lexicographic target or short-path enumeration.
 const targetRank=v=>Number(v===enemyGeneral)*1000-10*v.health-2*v.shield+Number(carries(s,v))*500;
 for(const a of members){if(!budgetLeft(b))break;if(a.basicJabTurn===s.globalTurn)continue;const ts=foes.filter(t=>dist(a.position,t.position)<=jabRange(a)+(s.familyVersion===1?extraRange(s,a):0)).sort((x,y)=>targetRank(y)-targetRank(x));
  for(const t of ts.slice(0,2)){const x=actualCandidate(s,{type:'basic',action:'jab',actorId:a.id,targetId:t.id},b);if(x)out.push(x);}
 }
 if(goal)for(const a of members){if(!budgetLeft(b))break;if(a.basicMoveTurn===s.globalTurn||a.isGeneral||a.root)continue;
  if(!b.take('generate',8))break;
  const desired=!isAssault(s)&&carries(s,a)?side(a.team,s).extraction:[goal];
  const route=paths(s,a,Math.min(3,moveRange(s,a))),last=x=>x.at(-1),rank=x=>Math.min(...desired.map(g=>dist(last(x),g)))*5-x.length*.1;if(route.length>8&&!b.take('generate',route.length-8))break;
  route.sort((x,y)=>rank(x)-rank(y));const picked=[];for(const path of route){if(picked.some(x=>same(last(x),last(path))))continue;picked.push(path);if(picked.length===2)break;}
  for(const path of picked){if(!budgetLeft(b))break;const x=actualCandidate(s,{type:'basic',action:'step',actorId:a.id,path},b);if(x)out.push(x);}
 }return out;
}
function enumerate(s,b,{root=false,reply=false,onAccepted=null}={}){
 const {parts,members,foes,goal}=partitions(s),out=[],seen=new Set(),keys=new Map(Object.entries(s.cardInstances).map(([id,c])=>[id,JSON.stringify([c.definitionId,c.training||null])]));
 const add=x=>{const key=orderKey(s,x.action,keys);if(seen.has(key))return;seen.add(key);out.push(x);if(onAccepted)onAccepted(x);};
 // 15–25% on direct useful probes, leaving the majority to real evolved APIs.
 const r=b.remaining(),probe=sliceBudget(b,Math.max(2,Math.min(16,Math.floor(r.attempts*.18))),Math.max(16,Math.floor(r.work*.16)));
 const probes=tacticalProbe(s,members,foes,goal,probe);b.record('direct',probes);for(const x of probes)add(x);
 const initial=b.remaining(),attemptQuota=Math.max(3,Math.min(root?12:8,Math.floor(initial.attempts/Math.max(1,parts.length))||3)),workQuota=Math.max(100,attemptQuota*65);
 const query=(part,local)=>part.order?fieldChoices(s,part.order,Rules,local):
  legalActions(s,{...part.opts,withStates:true,deployHexes:deployChoices,includeCrewEvolutions:true,searchBudget:local});
 const visited=[];
 for(const part of parts){if(!budgetLeft(b))break;
  // Each ridge placement rebuilds the safe terrain graph twice. Sample a
  // few complete choices, then leave the remaining probes to other orders.
  const ridge=part.group==='signature'&&s.units[part.opts.actorId].characterId==='cairn';
  const n=ridge?(root&&!reply?4:2):part.prio>=2?attemptQuota+2:attemptQuota,local=sliceBudget(b,n,workQuota+part.prio*8);
  const rows=query(part,local);
  b.record(part.group,rows);for(const x of rows)add(x);if(!ridge)visited.push({part,found:rows.length,variants:rows.filter(x=>hasVariant(x.action)).length});
 }
 // If a category's first slice exposed an interesting evolved order, deepen
 // it once with the remaining work. Revisited prefix attempts still count.
 if(root&&!reply&&budgetLeft(b))for(const item of visited.filter(v=>v.part.group==='signature'||v.found&&v.part.prio>=2).sort((a,b)=>b.variants-a.variants||b.part.prio-a.part.prio)){
  if(!budgetLeft(b))break;const remain=b.remaining(),local=sliceBudget(b,Math.min(36,remain.attempts),Math.min(2500,remain.work));
  const rows=query(item.part,local);b.record(item.part.group,rows);for(const x of rows)add(x);
 }
 return out;
}
function boundedTurn(s,settings,b,hideDraws=false,knownPeek=[],reply=false,onCandidate=null,peekCommands=[],verifyKnownWin=null){
 const team=s.activeTeam,paidEnd=b.take('attempt'),ended=paidEnd?endSearchTurn(s):s,initial={s:ended,first:{type:'end'},value:evaluate(ended,team),steps:0,commands:[],preference:0,provisional:!paidEnd};
 let beam=[{s,first:null,steps:0,paid:0,commands:[],preference:0}],finished=[initial],bestProvisional=-Infinity;const seen=new Set(),available=b.remaining(),depth=Math.min(settings.depth,Math.max(1,s.players[team].energy));
 if(!reply&&s.players[team].energy>0&&budgetLeft(b)){
  const reserve=sliceBudget(b,Math.min(145,Math.floor(available.attempts*.28)),Math.min(11000,Math.floor(available.work*.29))),objective=objectiveTactics(s,reserve,hideDraws,knownPeek,peekCommands);
  for(const line of picks(objective,6,true)){
   if(line.s.phase==='ended'&&line.s.winner===team){if(knownDrawSelection(line.first,knownPeek)&&(!verifyKnownWin||!verifyKnownWin(line.commands)))continue;if(onCandidate)onCandidate(line.first);return [line];}
   if(line.switched){finished.push(line);continue;}
   if(!b.take('attempt'))break;const end=endSearchTurn(line.s),z={...line,s:end,value:evaluate(end,team)+line.preference-line.steps*.12};finished.push(z);
   if(onCandidate&&z.value>bestProvisional){bestProvisional=z.value;onCandidate(line.first);}
   if(end.phase==='ended'&&end.winner===team)return [z];
  }
 }

 for(let level=0;level<depth&&beam.length&&budgetLeft(b);level++){
  const next=[],leaves=[],remaining=b.remaining();
  const phaseAttempts=level===0&&depth>1?Math.floor(remaining.attempts*.67):remaining.attempts,phaseWork=level===0&&depth>1?Math.floor(remaining.work*.67):remaining.work;
  const phase=sliceBudget(b,Math.max(1,phaseAttempts),Math.max(1,phaseWork));
  for(let i=0;i<beam.length&&budgetLeft(phase);i++){
   const node=beam[i],r=phase.remaining(),left=beam.length-i;
   // Keep a few probes for the end-of-turn shortlist on a busy family board.
   const reserve=s.familyVersion===1?Math.min(settings.plans+3,Math.floor(r.attempts/4)):0;
   const local=sliceBudget(phase,Math.ceil((r.attempts-reserve)/left),Math.ceil(Math.max(1,r.work-4*reserve)/left));
   const accepted=hideDraws&&level===0&&onCandidate?x=>{const a=x.action;if(a.rimeSignature?.id===whiteoutPeek&&!knownPeek.includes(a.rimeSignature.bottom))return;const value=x.score=evaluate(x.state,team)+peekPreference(node.s,a,knownPeek);if(value>bestProvisional){bestProvisional=value;onCandidate(a);}}:null;
   for(const result of enumerate(node.s,local,{root:level===0,reply,onAccepted:accepted})){const {action:a,state:ns}=result;
    if(hideDraws&&a.rimeSignature?.id===whiteoutPeek&&!knownPeek.includes(a.rimeSignature.bottom))continue;
    const switched=ns.phase==='ended'||ns.activeTeam!==team,first=node.first||a,steps=node.steps+1,paid=node.paid+Number(ns.players[team].energy<node.s.players[team].energy&&ns.activeTeam===team);
    const preference=node.preference+(hideDraws?peekPreference(node.s,a,knownPeek):0),thaw=a.type==='thaw'&&frozen(node.s,node.s.units[a.targetId])?4:0,value=(result.score??(evaluate(ns,team)+preference))+thaw-steps*.12;
    const leaf={s:ns,first,steps,paid,commands:[...node.commands,a],preference,value,switched};
    if(ns.phase==='ended'&&ns.winner===team)return [leaf];
    leaves.push(leaf);
    if(!switched&&ns.players[team].energy>0&&(!hideDraws||!knowledgeBoundary(node.s,ns,a))){const k=searchPositionKey(ns);if(!seen.has(k)){seen.add(k);next.push(leaf);}}
   }
  }
  // Evaluate end-of-turn effects only for a broad shortlist; doing a full end
  // simulation for a thousand nearly identical routes caused the prior delay.
  const candidates=picks(leaves,Math.max(settings.plans+3,settings.width+2),true);
  for(const x of candidates){if(x.switched){finished.push(x);continue;}if(!b.take('attempt'))break;let end;try{end=endSearchTurn(x.s);}catch{continue;}
   const z={...x,s:end,value:evaluate(end,team)+x.preference-x.steps*.12};finished.push(z);
   if(end.phase==='ended'&&end.winner===team)return [z];
  }
  // Guarantee that a cheap high-value legal action survives even if the
  // final-turn valuation allowance is exhausted. Mark its hypothetical
  // snapshot as provisional; reply simulation will only use committed turns.
  if(leaves.length&&!finished.some(x=>x.commands.length))finished.push({...picks(leaves,1)[0],provisional:true});
  beam=picks(next,settings.width);
  finished=picks(finished,Math.max(settings.plans*3,settings.width+2),true);
 }
 return picks(finished,settings.plans,true);
}

function cycleCard(s){
 const p=s.players[s.activeTeam];if(p.cyclesUsed||!p.hand.length)return null;
 return [...p.hand].sort((a,b)=>{
  const useless=id=>{const d=CA[s.cardInstances[id].definitionId],u=s.units[s.activeTeam+':'+d.actor];return d.energy+(d.actor!=='anyFriendly'&&(!u?.position||frozen(s,u))?10:0)+(d.energy>p.energy?3:0);};
  return useless(b)-useless(a);
 })[0];
}

function choosePlan(state,{difficulty=state.difficulty||'standard',diagnostics=null,bounded=false,onCandidate=null}={}){
 if(state.phase!=='actions')return [{type:'end'}];
 const profile=difficultyProfile(difficulty);if(state.familyVersion!==1&&profile.id!=='standard'&&!bounded)return exactEvolvedChoosePlan(state,{difficulty});
 const settings=EVOLVED_SEARCH_LIMITS[profile.id],budget=makeBudget(settings.attempts,settings.work),team=state.activeTeam;
 const peekCommands=[],knownPeek=ownPeek(state,budget,peekCommands),s=createSearchState(state,0,knownPeek);
 const report=(result,details={})=>{if(diagnostics)Object.assign(diagnostics,{...budget.used,limits:budget.limits,...details});return result;};
 if(!s.players[team].energy&&fieldOrders(s).next().done){const id=cycleCard(s);if(id)return report([{type:'cycle',cardId:id}],{cycled:true});}
 const r=budget.remaining(),share=settings.replies?.64:1,root=sliceBudget(budget,Math.floor(r.attempts*share),Math.floor(r.work*share));
 let provisionalChecks=0;const safeCandidate=typeof onCandidate==='function'?a=>{if(provisionalChecks>=12)return;try{provisionalChecks++;apply(state,a,{record:false});onCandidate(a);}catch{}}:null;
 const verifyKnownWin=commands=>{try{if(commands.length!==2||!knownDrawSelection(commands[0],knownPeek)||!root.take('attempt'))return false;const after=apply(state,commands[0],{record:false});if(!after.players[team].hand.includes(knownDrawSelection(commands[0],knownPeek))||!root.take('attempt'))return false;return apply(after,commands[1],{record:false}).winner===team;}catch{return false;}};
 const candidates=boundedTurn(s,settings,root,true,knownPeek,false,safeCandidate,peekCommands,verifyKnownWin);
 let best=candidates[0],bestValue=-Infinity,replyCount=0;
 if(best.s.phase!=='ended'&&settings.replies&&budgetLeft(budget)){
  const possible=candidates.filter(x=>!x.provisional).slice(0,settings.plans),outcomes=new Map(possible.map(x=>[x,[]]));
  for(let i=0;i<settings.samples&&budgetLeft(budget);i++){
   const world=i===0?s:createSearchState(state,i,knownPeek);
   for(let c=0;c<possible.length&&budgetLeft(budget);c++){
    const candidate=possible[c],remain=budget.remaining(),left=(settings.samples-i-1)*possible.length+possible.length-c,sub=sliceBudget(budget,Math.floor(remain.attempts/left),Math.floor(remain.work/left));let reply=i===0?candidate.s:world;
    if(i!==0){try{for(const command of candidate.commands){if(!sub.take('attempt'))throw Error('budget');reply=apply(reply,command,{record:false});}if(reply.activeTeam===team){if(!sub.take('attempt'))throw Error('budget');reply=endSearchTurn(reply);}}catch{outcomes.get(candidate).push(-1e6);continue;}}
    const response=reply.phase==='ended'?{s:reply}:boundedTurn(reply,{...settings,width:1,plans:1,depth:2},sub,false,[],true)[0];
    outcomes.get(candidate).push(evaluate(response.s,team));replyCount++;
   }
  }
  // Only compare reply scores if each inspected candidate has equal sample
  // coverage. An unexpanded candidate is not treated as safe by default.
  const allCount=Math.min(...possible.map(x=>outcomes.get(x).length));
  if(allCount>0)for(const candidate of possible){const xs=outcomes.get(candidate).slice(0,allCount),avg=xs.reduce((n,v)=>n+v,0)/xs.length,caution=profile.id==='nightmare'?.25:.15,value=avg*(1-caution)+Math.min(...xs)*caution-candidate.steps*.12+(candidate.preference||0);if(value>bestValue){bestValue=value;best=candidate;}}
 }else if(profile.id==='very-easy'){
  const alternatives=candidates.filter(c=>c.first.type!=='end'&&c.value>=best.value-45&&(best.first.type!=='deploy'||c.first.type==='deploy'));
  if(alternatives.length){const random=randomSource(hashText(JSON.stringify([s.units,s.globalTurn,s.players[team].energy])));if(random()<.6)best=alternatives[Math.floor(random()*alternatives.length)];}
 }
 if(best.first.type==='end'&&Object.keys(best.first).length===1){const id=cycleCard(s);if(id)return report([{type:'cycle',cardId:id}],{replyCount});}
 // Actual paid first order must be legal, even if a hidden hypothetical world
 // is inconsistent. Replanning never consults hidden instance identities.
 let validationAttempts=0;for(const plan of [best,...candidates]){const commands=plan.commands.length?plan.commands:[plan.first];try{validationAttempts++;apply(state,commands[0],{record:false});return report(commands,{replyCount,candidates:candidates.length,rootAttempts:root.used.attempts,validationAttempts,provisionalChecks});}catch{}}
 return report([{type:'end'}],{replyCount,fallback:true});
}

// Preserve unchanged evolved non-Normal profiles until separately evaluated.
function exactEvolvedSearchTurn(s,{width,depth,nodes,plans},hideDraws=false,knownPeek=[]){
 const team=s.activeTeam,ended=endSearchTurn(s),initial={s:ended,first:{type:'end'},value:evaluate(ended,team),steps:0,commands:[],preference:0};
 let beam=[{s,first:null,steps:0,paid:0,commands:[],preference:0}],finished=[initial],work=0;
 const seen=new Set(),extra=s.collectionRules?2:0;
 const deckKeys=new Map();for(const [id,c] of Object.entries(s.cardInstances))deckKeys.set(id,JSON.stringify([c.definitionId,c.training||null]));
 for(let level=0;level<Math.max(1,Math.min(depth+extra,s.players[team].energy+extra));level++){
  const next=[];
  for(const node of beam){
   const actions=new Set();
   for(const {action:a,state:ns} of legalActions(node.s,{withStates:true,deployHexes:deployChoices,includeCrewEvolutions:!!node.s.collectionRules,...node.paid>=depth&&{mode:'end'}})){
    // This one command identifies a particular top-two instance. A sampled
    // choice is never a real order unless the root own-peek legally exposed it.
    if(hideDraws&&a.rimeSignature?.id===whiteoutPeek&&!knownPeek.includes(a.rimeSignature.bottom))continue;
    const key=orderKey(node.s,a,deckKeys);if(actions.has(key))continue;actions.add(key);work++;
    const first=node.first||a,steps=node.steps+1,paid=node.paid+Number(ns.players[team].energy<node.s.players[team].energy&&ns.activeTeam===team),thaw=a.type==='thaw'&&frozen(node.s,node.s.units[a.targetId])?4:0;
    if(paid>depth)continue;
    const switched=ns.phase==='ended'||ns.activeTeam!==team;
    const preference=node.preference+(hideDraws?peekPreference(node.s,a,knownPeek):0);
    const end=switched?ns:endSearchTurn(ns),value=evaluate(end,team)+thaw-steps*.12+preference;
    const commands=[...node.commands,a],candidate={s:end,first,value,steps,commands,preference};
    finished.push(candidate);
    if(end.phase==='ended'&&end.winner===team)return [candidate];
    if(!switched&&(ns.players[team].energy||ns.collectionRules)&&paid<=depth&&(!hideDraws||!knowledgeBoundary(node.s,ns,a))){
     const token=searchPositionKey(ns);if(!seen.has(token)){seen.add(token);next.push({s:ns,first,steps,paid,commands,preference,value:evaluate(ns,team)+thaw-steps*.12+preference});}
    }
   }
   if(work>=nodes)break;
  }
  beam=diverse(next,width);
  finished=diverse(finished,Math.max(plans*4,width));
  if(!beam.length||work>=nodes)break;
 }
 return diverse(finished,plans);
}

function exactEvolvedChoosePlan(state,{difficulty=state.difficulty||'standard'}={}){
 if(state.phase!=='actions')return [{type:'end'}];
 const profile=difficultyProfile(difficulty),s=createSearchState(state),team=s.activeTeam;
 // Cycling is free, including at zero energy. Replan after the actual draw.
 if(!s.players[team].energy){const id=cycleCard(s);if(id)return [{type:'cycle',cardId:id}];if(!s.collectionRules)return [{type:'end'}];}
 const candidates=exactEvolvedSearchTurn(s,profile,true,ownPeek(state));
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
    try{for(const command of candidate.commands)reply=apply(reply,command,{record:false});}catch{outcomes.push(-1e6);continue;}
    if(reply.activeTeam===team)reply=endSearchTurn(reply);
    const response=reply.phase==='ended'?{s:reply}:exactEvolvedSearchTurn(reply,{width:profile.replies,depth:6,nodes:profile.replyNodes,plans:1})[0];
    let value=evaluate(response.s,team);
    if(['hard','nightmare'].includes(profile.id)&&response.s.phase!=='ended'){
     // Own next-turn hand is sampled from our known remaining deck, never the
     // real draw order. Use a short continuation to value delayed setups.
     const continuation=exactEvolvedSearchTurn(response.s,{width:profile.id==='nightmare'?2:1,depth:profile.id==='nightmare'?3:1,nodes:profile.id==='nightmare'?300:150,plans:1})[0];
     value=value*.35+evaluate(continuation.s,team)*.65;
    }
    outcomes.push(value);
   }
   const mean=outcomes.reduce((n,v)=>n+v,0)/outcomes.length;
   const caution=profile.id==='nightmare'?.25:.15;
   const value=mean*(1-caution)+Math.min(...outcomes)*caution-candidate.steps*.12+(candidate.preference||0);
   if(value>bestValue){bestValue=value;best=candidate;}
  }
 }else if(profile.id==='very-easy'){
  // Repeatable, bounded mistakes: choose a near-best purposeful order, never
  // a random illegal command or a pass while useful movement is available.
  // When deploying is best, the mistake is a weaker deployment (unit or hex), never skipping crew.
  const alternatives=candidates.filter(c=>c.first.type!=='end'&&c.value>=best.value-45&&(best.first.type!=='deploy'||c.first.type==='deploy'));
  if(alternatives.length){const random=randomSource(hashText(JSON.stringify([s.units,s.globalTurn,s.players[team].energy])));if(random()<.6)best=alternatives[Math.floor(random()*alternatives.length)];}
 }
 if(best.first.type==='end'&&Object.keys(best.first).length===1){const id=cycleCard(s);if(id)return [{type:'cycle',cardId:id}];}
 return best.commands.length?best.commands:[best.first];
}

function coreChooseAction(state,options){return (boundedMatch(state)?choosePlan(state,options):legacyChoosePlan(state,options))[0];}

// The worker follows the plan it just evaluated instead of repeating an entire
// search after each animation. A draw, changed board, undo, new difficulty or
// turn always invalidates it. No cache is shared between opponents/matches.
export function botVisibleKey(s){
 if(savedView(s))return Rules.withMatchRules(s,()=>botVisibleKey(s));
 if(!boundedMatch(s))return legacyVisibleKey(s);
 const team=s.activeTeam,board=publicBoard(s,team),own=s.players[team];
 const players=Object.fromEntries(Object.entries(s.players).map(([seat,p])=>{const {hand,drawPile,...pub}=p;
  return [seat,{...pub,hand:seat===team?hand:hand.length,drawCount:drawPile.length,revealed:[...p.discardPile,...(seat===team?hand:[]),...visibleStructures(s,seat).map(b=>b.cardId).filter(Boolean)].map(id=>[id,s.cardInstances[id]])}];
 }));
 const knownDeck=own.drawPile.map(id=>[id,s.cardInstances[id]]).sort((a,b)=>a[0].localeCompare(b[0],'en'));
 return JSON.stringify([board,players,knownDeck,ownPeek(s,difficultyProfile(s.difficulty).id==='standard'?makeBudget(24,1800):null)]);
}

function evolvedCreateBot({onCandidate=null}={}){
 let pending=[],expected=null;
 return state=>{
  if(expected!==botVisibleKey(state))pending=[];
  let action;
  if(pending.length){action=pending.shift();try{apply(state,action,{record:false});}catch{pending=[];action=null;}}
  if(!action){pending=choosePlan(state,{onCandidate});action=pending.shift();}
  const next=apply(state,action,{record:false});
  if(next.phase!=='actions'||next.activeTeam!==state.activeTeam||knowledgeBoundary(state,next,action))pending=[];
  expected=botVisibleKey(next);return action;
 };
}


// Regression boundary: original untrained bot behaviour; no progression code or
// revised seed, branch widths, draw treatment or dedup changes on legacy matches.
function legacyCreateSearchState(state,sample=0){
 const {players,cardInstances,rngByTeam,history,events,...board}=state,team=state.activeTeam,foe=other(team);
 const result=structuredClone({...board,players:{},cardInstances:{},rngByTeam:{S:1,N:1},history:[],events:[]});
 const own=players[team],enemy=players[foe];
 const attached=[...new Set(visibleStructures(state).map(b=>b.cardId).filter(Boolean))];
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
function legacyPositionKey(s){return JSON.stringify([s.units,s.buildings,s.players,s.core,s.extraction,s.zones,s.coreTravelTurn,s.coreTravelUsed,s.globalTurn,s.completedPlayerTurns,s.nextCommandSequence,s.rngByTeam,s.phase,s.winner]);}
function legacyOrderKey(s,a){const {cardId,...rest}=a;return JSON.stringify({...rest,card:cardId?s.cardInstances[cardId]?.definitionId:null});}
function legacyDiverse(nodes,count){
 nodes.sort((a,b)=>b.value-a.value);
 const chosen=[],left=[],positions=new Set(),families=new Map(),cap=Math.max(2,Math.ceil(count/3));
 for(const node of nodes){const key=legacyPositionKey(node.s);if(positions.has(key))continue;positions.add(key);const family=JSON.stringify(node.first);if((families.get(family)||0)>=cap){left.push(node);continue;}families.set(family,(families.get(family)||0)+1);chosen.push(node);if(chosen.length===count)return chosen;}
 return chosen.concat(left.slice(0,count-chosen.length));
}

function legacySearchTurn(s,{width,depth,nodes,plans},hideDraws=false,style=null){
 const team=s.activeTeam,ended=endSearchTurn(s),initial={s:ended,first:{type:'end'},value:evaluate(ended,team,style),steps:0,commands:[],styleBonus:0};
 let beam=[{s,first:null,steps:0,commands:[],styleBonus:0}],finished=[initial],work=0;
 const seen=new Set();
 for(let level=0;level<Math.min(depth,s.players[team].energy);level++){
  const next=[];
  for(const node of beam){
   const actions=new Set();
   for(const {action:a,state:ns} of legalActions(node.s,{withStates:true,deployHexes:deployChoices})){
    const key=legacyOrderKey(node.s,a);if(actions.has(key))continue;actions.add(key);work++;
    // A real draw triggers another decision. Do not build root plans that rely
    // on the identity of a card that has not yet been drawn.
    if(hideDraws&&ns.events.some(e=>e.type==='draw')){
     const drawn=ns.players[team].hand.filter(id=>!node.s.players[team].hand.includes(id));
     ns.players[team].hand=ns.players[team].hand.filter(id=>!drawn.includes(id));ns.players[team].drawPile.push(...drawn);
    }
    const first=node.first||a,steps=node.steps+1,thaw=a.type==='thaw'&&frozen(node.s,node.s.units[a.targetId])?4:0;
    const bonus=node.styleBonus+(style?opponentActionBonus(node.s,ns,a,team,style):0);
    const end=endSearchTurn(ns),value=evaluate(end,team,style)+bonus+thaw-steps*.12;
    const commands=[...node.commands,a],candidate={s:end,first,value,steps,commands,styleBonus:bonus};
    finished.push(candidate);
    if(end.phase==='ended'&&end.winner===team)return [candidate];
    if(ns.phase==='actions'&&ns.players[team].energy){const token=legacyPositionKey(ns);if(!seen.has(token)){seen.add(token);next.push({s:ns,first,steps,commands,styleBonus:bonus,value:evaluate(ns,team,style)+bonus+thaw-steps*.12});}}
   }
   if(work>=nodes)break;
  }
  // Keep several different first orders so setup moves survive beam pruning.
  beam=legacyDiverse(next,width);
  finished=legacyDiverse(finished,Math.max(plans*4,width));
  if(!beam.length||work>=nodes)break;
 }
 // Compare different plans, including different endings after the same first
 // order; counterattack search can reject a greedy ending without losing it.
 return legacyDiverse(finished,plans);
}


function legacyChoosePlan(state,{difficulty=state.difficulty||'standard'}={}){
 if(state.phase!=='actions')return [{type:'end'}];
 const profile=difficultyProfile(difficulty),s=legacyCreateSearchState(state),team=s.activeTeam,style=team==='N'?practiceBot(state):null;
 // Cycling is free, including at zero energy. Replan after the actual draw.
 if(!s.players[team].energy){const id=cycleCard(s);return [id?{type:'cycle',cardId:id}:{type:'end'}];}
 const candidates=legacySearchTurn(s,profile,true,style);
 let best=candidates[0];
 if(best.s.phase!=='ended'&&profile.replies){
  let bestValue=-Infinity;
  const worlds=Array.from({length:profile.samples},(_,i)=>legacyCreateSearchState(state,i));
  for(const candidate of candidates){
   const outcomes=[];
   for(const world of worlds){
    // Replay known orders in each world. This also samples our future refill
    // and any draw effects without consulting the real shuffled order.
    let reply=world;
    for(const command of candidate.commands)reply=apply(reply,command,{record:false});
    reply=endSearchTurn(reply);
    const response=reply.phase==='ended'?{s:reply}:legacySearchTurn(reply,{width:profile.replies,depth:6,nodes:profile.replyNodes,plans:1})[0];
    let value=evaluate(response.s,team,style);
    if(['hard','nightmare'].includes(profile.id)&&response.s.phase!=='ended'){
     // Own next-turn hand is sampled from our known remaining deck, never the
     // real draw order. Use a short continuation to value delayed setups.
     const continuation=legacySearchTurn(response.s,{width:profile.id==='nightmare'?2:1,depth:profile.id==='nightmare'?3:1,nodes:profile.id==='nightmare'?300:150,plans:1},false,style)[0];
     value=value*.35+evaluate(continuation.s,team,style)*.65;
    }
    outcomes.push(value);
   }
   const mean=outcomes.reduce((n,v)=>n+v,0)/outcomes.length;
   const caution=profile.id==='nightmare'?.25:.15;
   const value=mean*(1-caution)+Math.min(...outcomes)*caution+(candidate.styleBonus||0)-candidate.steps*.12;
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


function legacyVisibleKey(s){
 const players=Object.fromEntries(Object.entries(s.players).map(([team,p])=>{const {hand,drawPile,...publicPlayer}=p;return [team,{...publicPlayer,hand:team===s.activeTeam?hand:hand.length,drawCount:drawPile.length,revealed:[...p.discardPile,...(team===s.activeTeam?hand:[])].map(id=>s.cardInstances[id])}];}));
 return JSON.stringify([s.contentHash,s.objective,s.mapId,s.difficulty,s.botOpponentId||null,s.phase,s.winner,s.activeTeam,s.globalTurn,s.nextCommandSequence,s.units,s.buildings,s.core,s.extraction,s.zones,s.coreTravelTurn,s.coreTravelUsed,s.completedPlayerTurns,players]);
}
function legacyCreateBot(){
 let pending=[],expected=null;
 return state=>{
  if(expected!==legacyVisibleKey(state))pending=[];
  let action;
  if(pending.length){action=pending.shift();try{apply(state,action,{record:false});}catch{pending=[];action=null;}}
  if(!action){pending=legacyChoosePlan(state);action=pending.shift();}
  const next=apply(state,action,{record:false});
  if(next.phase!=='actions'||next.activeTeam!==state.activeTeam||next.events.some(e=>['draw','cycle'].includes(e.type)))pending=[];
  expected=legacyVisibleKey(next);return action;
 };
}

function coreCreateBot(options={}){const legacy=legacyCreateBot(),evolved=evolvedCreateBot(options);return state=>boundedMatch(state)?evolved(state):legacy(state);}

import * as Rules from './engine.js';
import {installBot} from './ultimate-bot.js';
const UltimateBot=installBot(Rules,{chooseAction:coreChooseAction,createBot:coreCreateBot,evaluate:coreEvaluate});
export function evaluate(state,team,style){
 if(savedView(state))return Rules.withMatchRules(state,()=>UltimateBot.evaluate(state,team,style));
 return UltimateBot.evaluate(state,team,style);
}
export function chooseAction(state,options){
 if(savedView(state))return Rules.withMatchRules(state,()=>UltimateBot.chooseAction(state,options));
 return UltimateBot.chooseAction(state,options);
}
export function createBot(options){
 const choose=UltimateBot.createBot(options);
 return state=>savedView(state)?Rules.withMatchRules(state,()=>choose(state)):choose(state);
}
