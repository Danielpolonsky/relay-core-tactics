import {C,CH,CA,alive,other,dist,side,carries,shortestDistance,legalActions,apply,los,contested,coreCanTravel,isAssault,general,jabPower,speed,cells,free} from './engine.js';
const clone=s=>({...s,history:[],events:[]});
// Estimate reply pressure from visible positions and public robot identities only.
function danger(s,u){const threats=alive(s,other(u.team)).map(v=>{const d=dist(v.position,u.position),visible=los(s,v.position,u.position),power=CH[v.characterId].family==='drive'?3:2;return d===1?power+1:d===2&&visible?2.5:d===3&&visible?1.4:0;}).sort((a,b)=>b-a);return (threats[0]||0)+(threats[1]||0)*.45;}
function assaultValue(s,team){let score=0;for(const t of [team,other(team)]){const sign=t===team?1:-1,g=general(s,t),enemy=general(s,other(t)),crew=alive(s,t).filter(u=>!u.isGeneral),foes=alive(s,other(t)).filter(u=>!u.isGeneral);score+=sign*(g.health*65+g.shield*3+(s.players[t].resource||0)*2+crew.reduce((n,u)=>n+u.health*3+u.shield*2+(u.power||0)*3+(u.momentum?3:0)-(u.spores||0)*2-(u.root?3:0),0)-(4-crew.length)*30);
 const goals=cells(s).filter(p=>dist(p,enemy.position)<=2&&(!Object.values(s.units).some(v=>v.isGeneral&&v.position&&v.position.q===p.q&&v.position.r===p.r)));
 for(const u of crew){const d=shortestDistance(s,u.position,goals);score-=sign*d*7;const range=dist(u.position,enemy.position);if(range<=2&&los(s,u.position,enemy.position))score+=sign*(10+Math.min(jabPower(u),2)*3);}
 const threats=foes.map(u=>{const d=dist(u.position,g.position);return d<=2&&los(s,u.position,g.position)?jabPower(u)+2:d<=speed(u)+1?1:0;}).sort((a,b)=>b-a);const pressure=(threats[0]||0)+(threats[1]||0)*.6;score-=sign*(pressure*8+Math.max(0,pressure-g.health-g.shield)*35);if(pressure>0)for(const u of crew)if(dist(u.position,g.position)<=2)score+=sign*4;
 }return score;}
export function evaluate(s,team){const foe=other(team);if(s.phase==='ended')return s.winner===team?1e6:s.winner===foe?-1e6:0;if(isAssault(s))return assaultValue(s,team);let score=(s.players[team].score-s.players[foe].score)*1200;
 for(const t of [team,foe]){const sign=t===team?1:-1,us=alive(s,t),them=alive(s,other(t));score+=sign*((s.players[t].resource||0)*2.5+us.reduce((n,u)=>n+u.health*4+u.shield*2.4+(u.momentum?3:0)+(u.power||0)*2.5-(u.mark?3:0)-(u.spores||0)*3-(u.root?4:0),0)+(s.zones||[]).filter(z=>z.team===t).length*2);score-=sign*(3-us.length)*36;
 const carrier=s.core.mode==='carried'?s.units[s.core.carrierId]:null;
 if(carrier?.team===t){const d=shortestDistance(s,carrier.position,side(t).extraction);score+=sign*(165-d*23+Math.min(carrier.health+carrier.shield,8)*5);if(s.extraction?.team===t)score+=sign*200;
 const pressure=danger(s,carrier),hp=carrier.health+carrier.shield;score-=sign*(pressure*5+Math.max(0,pressure-hp+1)*35);if(contested(s,carrier))score-=sign*18;
 for(const u of us.filter(u=>u.id!==carrier.id)){const near=dist(u.position,carrier.position);score+=sign*(near===1?8:-Math.min(5,near)*2);}
 }else{const goal=carrier?.position||(s.core.mode==='ground'?s.core.position:{q:0,r:0});const distances=us.map(u=>shortestDistance(s,u.position,[goal])).sort((a,b)=>a-b);score-=sign*((distances[0]??12)*10+(distances[1]??12)*2+(distances[2]??12));
 if(carrier)for(const u of us){const d=dist(u.position,carrier.position);if(d===1)score+=sign*16;else if(d===2)score+=sign*5;}}
 }return score;
}
function unique(actions,s){const seen=new Set();return actions.filter(a=>{const {cardId,...rest}=a;const card=a.type==='play'?s.cardInstances[cardId]?.definitionId:'basic';const k=JSON.stringify({...rest,card});if(seen.has(k))return false;seen.add(k);return true;});}
export function chooseAction(state,{difficulty=state.difficulty||'standard'}={}){const s=clone(state),team=s.activeTeam;const end=apply(s,{type:'end'},{record:false});let best={value:evaluate(end,team),first:{type:'end'}};
 if(!s.players[team].energy)return best.first;
 let beam=[{s,first:null}];const width=difficulty==='easy'?1:isAssault(s)?8:12,depth=difficulty==='easy'?1:Math.min(6,s.players[team].energy);
 for(let level=0;level<depth;level++){const next=[];for(const node of beam){const actions=unique(legalActions(node.s),node.s);for(const a of actions){const ns=apply(node.s,a,{record:false}),first=node.first||a;const ended=ns.phase==='ended'?ns:apply(ns,{type:'end'},{record:false});const value=evaluate(ended,team)-0.12*(level+1);if(value>best.value+0.001)best={value,first};
 // Keep planning with known cards after Tag. A future drawn card is not usable
 // in the search until that draw has actually happened in the real match.
 if(ns.events.some(e=>e.type==='draw'))ns.players[team].hand=ns.players[team].hand.filter(id=>node.s.players[team].hand.includes(id));
 next.push({s:ns,first,value:evaluate(ns,team)});}}
 next.sort((a,b)=>b.value-a.value);const positions=new Set();beam=next.filter(n=>{if(n.s.phase!=='actions'||!n.s.players[team].energy)return false;const k=JSON.stringify([Object.values(n.s.units).map(u=>[u.position,u.health,u.shield,u.momentum,u.mark,u.basicMoveTurn,u.basicJabTurn,u.spores,u.root,u.power,u.generalAbilityTurn,u.extraMoveReadiedTurn,u.extraJabReadiedTurn,u.forageAtTurn]),n.s.core,n.s.coreTravelTurn,n.s.coreTravelUsed,n.s.zones,n.s.players[team].resource,n.s.players[team].resourceTriggerTurn,n.s.players[team].forageTurn,n.s.players[team].forageUsed,n.s.players[team].symbiosisTurn,n.s.players[team].symbiosisUsed,n.s.players[team].hand,n.s.players[team].energy]);if(positions.has(k))return false;positions.add(k);return true;}).slice(0,width);if(!beam.length)break;
 }
 // Cycle only if no useful play exists. This uses its own hand, never the rival's.
 if(best.first.type==='end'&&s.players[team].cyclesUsed===0&&s.players[team].energy){const hand=s.players[team].hand;const cardId=[...hand].sort((a,b)=>CA[s.cardInstances[b].definitionId].energy-CA[s.cardInstances[a].definitionId].energy)[0];if(cardId)return {type:'cycle',cardId};}
 return best.first;
}
