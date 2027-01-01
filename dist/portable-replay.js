// RELAY v1 remains a starting position and an order list. Never trust a file
// as a saved game. Build a fresh engine position from public game choices,
// and replay only bounded, fixed-stat orders against that position.
import * as E from './engine.js';

export const REPLAY_BYTES=128*1024;
const MAX_ORDERS=768;
const DECK_SIZE=14;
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

function inCatalog(source,run){
 if(source.familyVersion===undefined)return E.C.familyVersion===1?E.withLegacy(run):run();
 check(source.familyVersion===1&&E.C.familyVersion===1&&source.objective==='assault');
 return E.withMatchRules(source,run);
}
function readDeck(source,team){
 const {characterIds:characters,faction}=source.players[team],size=source.objective==='assault'?4:3;
 check(Array.isArray(characters)&&characters.length===size&&characters.every(id=>typeof id==='string'&&Object.hasOwn(E.CH,id)));
 const cards=[];
 for(let i=0;i<DECK_SIZE;i++){
  const {owner,definitionId:id}=source.cardInstances[team+':c'+i];
  check(owner===team&&typeof id==='string'&&Object.hasOwn(E.CA,id));
  cards.push(id);
 }
 const deck={characters:[...characters],commonCards:cards.filter(id=>E.CA[id].kind==='common')};
 E.validateDeck(deck,{size});
 check(E.factionOf(deck)===faction&&same(cards,[...E.personalCards(deck),...deck.commonCards]));
 return deck;
}

// Local snapshots may contain training data and a mid-turn board. Check
// immutable match choices without rebuilding or changing either snapshot.
export function checkSavedBattle(initial,state){
 check(['assault','heist'].includes(initial.objective)&&['solo','local'].includes(initial.mode));
 for(const key of ['familyVersion','turnRulesVersion','contentHash','mapId','mode','objective','deploymentMode','firstTeam'])
  check(initial[key]===state[key]);
 check(E.compatibleContent(initial)&&E.compatibleContent(state));
 for(const s of [initial,state]){
  check(sides.includes(s.activeTeam)&&sides.includes(s.firstTeam));
  check(s.familyVersion===1?object(s.family):s.family===undefined);
  check(Array.isArray(s.history)&&s.history.length===s.nextCommandSequence&&
   s.history.every(c=>object(c)&&typeof c.type==='string'&&c.type.length>0));
 }
 check(initial.history.length===0);
 inCatalog(initial,()=>{
  for(const team of sides){
   const deck=readDeck(initial,team);
   check(same(deck,readDeck(state,team)));
   for(const s of [initial,state]){
    const {hand,drawPile,discardPile}=s.players[team];
    check([hand,drawPile,discardPile].every(Array.isArray));
    // One build card can be attached to both halves of a phase gate.
    const cards=new Set([...hand,...drawPile,...discardPile,...E.structures(s,team).map(b=>b.cardId)]);
    check(cards.size===DECK_SIZE);
    for(let i=0;i<DECK_SIZE;i++)check(cards.has(team+':c'+i));
    for(const id of deck.characters){
     const unit=s.units[team+':'+id];
     check(unit.characterId===id&&unit.team===team&&unit.familyVersion===s.familyVersion);
    }
    if(s.objective==='assault')check(E.CH[E.general(s,team).characterId].faction===s.players[team].faction);
   }
  }
  E.invariants(initial);
  E.invariants(state);
 });
}

function opening(source){
 const {objective,mode,mapId,difficulty,deploymentMode,firstTeam}=source;
 check(['solo','local'].includes(mode)&&sides.includes(firstTeam)&&!source.collectionRules&&!source.boardTest&&!source.campaignRun);
 check(['very-easy','easy','standard','normal','hard','nightmare'].includes(difficulty));
 check(['heist','assault'].includes(objective)&&['classic','paid'].includes(deploymentMode)&&E.C.maps.some(m=>m.id===mapId));
 const clean=E.createMatch({familyVersion:source.familyVersion??0,objective,mode,mapId,difficulty,deploymentMode,firstTeam,south:readDeck(source,'S'),north:readDeck(source,'N'),ultimates:!!source.ultimates});
 // A v1 save has the shuffled piles and PRNG state, not the starting seed.
 // Only accept a full permutation of each side's own 14 generated cards.
 for(const t of sides){
  const p=clean.players[t],{hand,drawPile}=source.players[t],rng=source.rngByTeam[t];
  check(uint(rng,0xffffffff)&&rng>0&&Array.isArray(hand)&&hand.length===p.hand.length&&Array.isArray(drawPile)&&drawPile.length===p.drawPile.length);
  const ids=new Set([...p.hand,...p.drawPile]);
  check([...hand,...drawPile].every(id=>ids.delete(id))&&!ids.size);
  p.hand=[...hand];p.drawPile=[...drawPile];clean.rngByTeam[t]=rng;
 }
 // Pre-versioned recordings retain their original charge and expiry rules.
 if(source.turnRulesVersion===undefined)delete clean.turnRulesVersion;
 else check(source.turnRulesVersion===clean.turnRulesVersion);
 clean.contentHash=source.contentHash;
 check(E.compatibleContent(clean));
 E.invariants(clean);
 return clean;
}

const orders={
 end:[],concede:['team'],cycle:['cardId'],thaw:['targetId'],ultimateSignal:['targetId'],
 construct:['actorId','hex'],deploy:['unitId','hex','cost','deployments'],basic:['actorId','action','hex','path','targetId'],
 general:['actorId','targetId'],play:['actorId','cardId','mode','targetId','targetIds','recipientId','path','hex','hexes'],
 structure:['actorId','action','buildingId','targetId'],travel:['actorId','buildingId','exitId','hex'],
 mantleOrder:['actorId','kind','plan']
};
function order(s,c){
 check(s.phase==='actions'&&object(c)&&typeof c.type==='string'&&Object.hasOwn(orders,c.type));
 const familyOrder=s.familyVersion===1&&c.type==='mantleOrder'&&['bloom:release','bramblefolk:travel'].includes(c.kind);
 fields(c,['type','mantle',...(familyOrder?['actorId','kind']:orders[c.type])]);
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
   case 'kind':check(familyOrder||['Plan','Cement','Burr'].includes(v)||s.mantle?.fields.some(f=>f.kind===v));break;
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
 // Deck validation and command costs consult the configured catalog. Scope
 // the complete synchronous rebuild, including failures, to the opening.
 return inCatalog(source,()=>{
  const initial=opening(source);
  if(importing)check(same(source,JSON.parse(JSON.stringify(initial))));
  const final=commands.reduce(order,initial);
  return {initial,final};
 });
}
function withinLimit(text){
 check(typeof text==='string'&&text.length<=REPLAY_BYTES&&new TextEncoder().encode(text).length<=REPLAY_BYTES);
}
export function encodeReplay(source,state){
 check(source.familyVersion===state.familyVersion&&source.turnRulesVersion===state.turnRulesVersion&&source.contentHash===state.contentHash&&
  source.mapId===state.mapId&&source.objective===state.objective&&source.mode===state.mode);
 const commands=state.history;
 const {initial,final}=rebuild(source,commands);
 // Changes to a local ruleset or a partial journal must never silently
 // export a different game. Ignore save-only fields on the live board.
 for(const key of ['units','players','cardInstances','buildings','core','winner','phase','globalTurn','activeTeam','completedPlayerTurns','zones','extraction','resultReason','nextCommandSequence','rngByTeam','mantle','ultimates','family'])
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
