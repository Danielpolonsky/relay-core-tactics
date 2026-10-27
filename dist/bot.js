import {C,CH,CA,alive,other,dist,side,carries,shortestDistance,legalActions,apply,los} from './engine.js';
const clone=s=>({...s,history:[],events:[]});
export function evaluate(s,team){const foe=other(team);if(s.phase==='ended')return s.winner===team?1e6:s.winner===foe?-1e6:0;let score=(s.players[team].score-s.players[foe].score)*1200;
 for(const t of [team,foe]){const sign=t===team?1:-1,us=alive(s,t),them=alive(s,other(t));score+=sign*us.reduce((n,u)=>n+u.health*3+u.shield*1.7+(u.momentum?2:0)-(u.mark?1.5:0),0);score-=sign*(3-us.length)*24;
 const carrier=s.core.mode==='carried'?s.units[s.core.carrierId]:null;
 if(carrier?.team===t){const d=shortestDistance(s,carrier.position,side(t).extraction);score+=sign*(145-d*21+Math.min(carrier.health+carrier.shield,8)*3);if(s.extraction?.team===t)score+=sign*155;
 const threats=them.filter(v=>dist(v.position,carrier.position)<=2&&los(s,v.position,carrier.position)).length;score-=sign*threats*(carrier.health+carrier.shield<=3?20:5);
 for(const u of us.filter(u=>u.id!==carrier.id))score-=sign*Math.min(4,dist(u.position,carrier.position))*1.3;
 }else{const goal=carrier?.position||(s.core.mode==='ground'?s.core.position:{q:0,r:0});const distances=us.map(u=>shortestDistance(s,u.position,[goal])).sort((a,b)=>a-b);score-=sign*((distances[0]??12)*10+(distances[1]??12)*2+(distances[2]??12));
 if(carrier)for(const u of us){const d=dist(u.position,carrier.position);if(d===1)score+=sign*6;}}
 }return score;
}
function unique(actions,s){const seen=new Set();return actions.filter(a=>{const {cardId,...rest}=a;const card=a.mode==='printed'?s.cardInstances[cardId]?.definitionId:'basic';const k=JSON.stringify({...rest,card});if(seen.has(k))return false;seen.add(k);return true;});}
export function chooseAction(state,{difficulty=state.difficulty||'standard'}={}){const s=clone(state),team=s.activeTeam;const end=apply(s,{type:'end'},{record:false});let best={value:evaluate(end,team),first:{type:'end'}};
 if(!s.players[team].energy)return best.first;
 let beam=[{s,first:null}];const width=difficulty==='easy'?1:6,depth=difficulty==='easy'?1:3;
 for(let level=0;level<depth;level++){const next=[];for(const node of beam){const actions=unique(legalActions(node.s),node.s);for(const a of actions){const ns=apply(node.s,a,{record:false}),first=node.first||a;const ended=apply(ns,{type:'end'},{record:false});const value=evaluate(ended,team)-0.12*(level+1);if(value>best.value+0.001)best={value,first};next.push({s:ns,first,value:evaluate(ns,team)});}}
 next.sort((a,b)=>b.value-a.value);beam=next.filter(n=>n.s.players[team].energy>0).slice(0,width);if(!beam.length)break;
 }
 // Cycle only if no useful play exists. This uses its own hand, never the rival's.
 if(best.first.type==='end'&&s.players[team].cyclesUsed===0&&s.players[team].energy){const hand=s.players[team].hand;const cardId=[...hand].sort((a,b)=>CA[s.cardInstances[b].definitionId].energy-CA[s.cardInstances[a].definitionId].energy)[0];if(cardId)return {type:'cycle',cardId};}
 return best.first;
}
