// RELAY v1 remains a starting position and an order list. Never trust a file
// as a saved game. Build a fresh engine position from public game choices,
// and replay only bounded, fixed-stat orders against that position.
import * as E from './engine.js';

export const REPLAY_BYTES=128*1024;
const MAX_ORDERS=768;
const sides=['S','N'];
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const uint=(v,max)=>Number.isSafeInteger(v)&&v>=0&&v<=max;
function check(ok){if(!ok)throw Error('Invalid or incompatible Relay replay.');}
function fields(v,allowed){
 check(object(v)&&Object.keys(v).every(k=>allowed.includes(k)));
}
function same(actual,expected){
 if(actual===expected)return true;
 if(!expected||typeof expected!=='object'||!actual||typeof actual!=='object'||Array.isArray(actual)!==Array.isArray(expected))return false;
 const keys=Object.keys(expected);
 return keys.length===Object.keys(actual).length&&keys.every(k=>Object.hasOwn(actual,k)&&same(actual[k],expected[k]));
}

function opening(source){
 const {objective,mode,mapId,difficulty,deploymentMode,firstTeam}=source;
 check(['solo','local'].includes(mode)&&sides.includes(firstTeam)&&!source.collectionRules&&!source.boardTest&&!source.campaignRun);
 check(['very-easy','easy','standard','normal','hard','nightmare'].includes(difficulty));
 check(['heist','assault'].includes(objective)&&['classic','paid'].includes(deploymentMode)&&E.C.maps.some(m=>m.id===mapId));
 function deck(team){
  const characters=source.players[team].characterIds,size=objective==='assault'?4:3;
  check(Array.isArray(characters)&&characters.length===size&&characters.every(id=>typeof id==='string'&&Object.hasOwn(E.CH,id)));
  const commonCards=[];
  for(let i=0;i<14;i++){
   const id=source.cardInstances[team+':c'+i].definitionId;
   check(typeof id==='string'&&Object.hasOwn(E.CA,id));
   if(E.CA[id].kind==='common')commonCards.push(id);
  }
  const d={characters:[...characters],commonCards};
  E.validateDeck(d,{size});
  return d;
 }
 const clean=E.createMatch({objective,mode,mapId,difficulty,deploymentMode,firstTeam,south:deck('S'),north:deck('N'),ultimates:!!source.ultimates});
 // A v1 save has the shuffled piles and PRNG state, not the starting seed.
 // Only accept a full permutation of each side's own 14 generated cards.
 for(const t of sides){
  const p=clean.players[t],{hand,drawPile}=source.players[t],rng=source.rngByTeam[t];
  check(uint(rng,0xffffffff)&&rng>0&&Array.isArray(hand)&&hand.length===p.hand.length&&Array.isArray(drawPile)&&drawPile.length===p.drawPile.length);
  const ids=new Set([...p.hand,...p.drawPile]);
  check([...hand,...drawPile].every(id=>ids.delete(id))&&!ids.size);
  p.hand=[...hand];p.drawPile=[...drawPile];clean.rngByTeam[t]=rng;
 }
 clean.contentHash=source.contentHash;
 check(E.compatibleContent(clean));
 E.invariants(clean);
 return clean;
}

const orders={
 end:[],concede:['team'],cycle:['cardId'],thaw:['targetId'],ultimateSignal:['targetId'],
 deploy:['unitId','hex','cost','deployments'],basic:['actorId','action','hex','path','targetId'],
 general:['actorId','targetId'],play:['actorId','cardId','mode','targetId','targetIds','recipientId','path','hex','hexes'],
 structure:['actorId','action','buildingId','targetId'],travel:['actorId','buildingId','exitId','hex'],
 mantleOrder:['actorId','kind','plan']
};
function order(s,c){
 check(s.phase==='actions'&&object(c)&&typeof c.type==='string'&&Object.hasOwn(orders,c.type));
 fields(c,['type','mantle',...orders[c.type]]);
 function point(p){
  fields(p,['q','r']);
  check(Number.isInteger(p.q)&&Number.isInteger(p.r)&&E.cells(s).some(cell=>E.eq(cell,p)));
 }
 const known=id=>typeof id==='string'&&(Object.hasOwn(s.units,id)||Object.hasOwn(s.buildings,id));
 for(const [key,v] of Object.entries(c)){
  switch(key){
   case 'type':break;
   case 'team':check(sides.includes(v));break;
   case 'action':check((c.type==='basic'?['step','jab','handoff']:['fire','repair','dismantle']).includes(v));break;
   case 'mode':check(v==='printed');break;
   case 'cardId':check(typeof v==='string'&&Object.hasOwn(s.cardInstances,v));break;
   case 'cost':check(v===E.deployCost(s,s.units[c.unitId]));break;
   case 'deployments':check(v===s.units[c.unitId].deployments);break;
   case 'hex':point(v);break;
   case 'path':case 'hexes':check(Array.isArray(v)&&v.length<=16);v.forEach(point);break;
   case 'targetIds':check(Array.isArray(v)&&v.length<=10&&v.every(known));break;
   case 'mantle':check(!!s.mantle&&Array.isArray(v)&&v.length>0&&v.length<=16&&v.every(n=>uint(n,255)));break;
   case 'kind':check(['Plan','Cement','Burr'].includes(v)||s.mantle?.fields.some(f=>f.kind===v));break;
   case 'plan':check(['first','decline'].includes(v)||known(v));break;
   default:check(key.endsWith('Id')&&known(v));
  }
 }
 const next=E.apply(s,c,{record:false});
 E.invariants(next);
 return next;
}

function rebuild(source,commands,importing=false){
 check(Array.isArray(commands)&&commands.length<=MAX_ORDERS);
 const initial=opening(source);
 if(importing)check(same(source,JSON.parse(JSON.stringify(initial))));
 const final=commands.reduce(order,initial);
 return {initial,final};
}
function withinLimit(text){
 check(typeof text==='string'&&text.length<=REPLAY_BYTES&&new TextEncoder().encode(text).length<=REPLAY_BYTES);
}
export function encodeReplay(source,state){
 const commands=state.history;
 const {initial,final}=rebuild(source,commands);
 // Changes to a local ruleset or a partial journal must never silently
 // export a different game. Ignore save-only fields on the live board.
 for(const key of ['units','players','cardInstances','buildings','core','winner','phase','globalTurn','activeTeam','completedPlayerTurns','zones','extraction','resultReason','nextCommandSequence','rngByTeam','mantle','ultimates'])
  check(same(JSON.parse(JSON.stringify(state[key]??null)),JSON.parse(JSON.stringify(final[key]??null))));
 const text=JSON.stringify({game:'RELAY',version:1,initial,commands});
 withinLimit(text);
 return text;
}
export function decodeReplay(text){
 withinLimit(text);
 const file=JSON.parse(text);
 fields(file,['game','version','initial','commands']);
 check(file.game==='RELAY'&&file.version===1);
 const {initial}=rebuild(file.initial,file.commands,true);
 return {initial,commands:file.commands};
}
export function downloadFile(text){
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));
 a.download='relay-match.json';
 a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
