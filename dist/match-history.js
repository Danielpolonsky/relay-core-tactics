// Device-only recent results. This is independent of the title record,
// settlement receipts, active match slots and account sync.
import * as E from './engine.js';
import {soloRecordId} from './extras.js';
import {encodeReplay,REPLAY_BYTES} from './portable-replay.js';

export const HISTORY_LIMIT=50;
export const HISTORY_BYTES=512*1024;
export const labels=Object.freeze({solo:'Practice',bot:'AI rival',daily:'Daily',arena:'Arena',local:'Pass & play',
 friend:'Friend',ranked:'Ranked','ranked-ai':'Ranked AI',campaign:'Campaign',collection:'Collection'});
const seats=['S','N'];
const prefix='relay.match-history.v1:';
const encoder=new TextEncoder();
const bytes=text=>encoder.encode(text).length;
const validCrew=(crew,faction,size)=>Array.isArray(crew)&&crew.length===size&&new Set(crew).size===size&&
 crew.every(id=>typeof id==='string'&&E.C.characters.some(u=>u.id===id&&u.faction===faction));
function valid(r){
 return !!r&&typeof r.id==='string'&&/^[a-f0-9]{1,64}$/.test(r.id)&&Number.isSafeInteger(r.at)&&r.at>=0&&r.at<=8640000000000000&&
  typeof r.mode==='string'&&Object.hasOwn(labels,r.mode)&&['win','loss','draw'].includes(r.result)&&
  ['heist','assault'].includes(r.objective)&&Number.isInteger(r.rounds)&&r.rounds>0&&r.rounds<=32&&
  E.C.factions.some(f=>f.id===r.rival)&&validCrew(r.crew,r.faction,r.objective==='assault'?4:3)&&
  (r.replay===null||['solo','bot','daily','arena','local'].includes(r.mode)&&typeof r.replay==='string'&&r.replay.length<=REPLAY_BYTES);
}
async function digest(value){
 const data=await crypto.subtle.digest('SHA-256',encoder.encode(value));
 return Array.from(new Uint8Array(data),x=>x.toString(16).padStart(2,'0')).join('');
}
async function slot(scope){
 if(scope==='guest')return prefix+'guest';
 if(typeof scope!=='string'||!scope.startsWith('acct:')||scope.length<=5)throw Error('Missing history scope');
 return prefix+await digest(prefix+scope);
}
function read(storage,key){
 const text=storage.getItem(key);
 if(text===null)return [];
 if(text.length<=HISTORY_BYTES&&bytes(text)<=HISTORY_BYTES){
  const list=JSON.parse(text);
  if(Array.isArray(list)&&list.length<=HISTORY_LIMIT&&list.every(valid))return list;
 }
 throw Error('Unreadable match history');
}
export async function readHistory(scope,storage=localStorage){
 return read(storage,await slot(scope));
}

function write(storage,key,entry){
 const list=read(storage,key);
 if(list.some(r=>r.id===entry.id))return false;
 list.unshift(entry);
 list.splice(HISTORY_LIMIT);
 // Retain older summaries when a long game or a tight device quota
 // prevents keeping all recordings. Replace just this one key atomically.
 for(;;){
  const text=JSON.stringify(list);
  if(bytes(text)<=HISTORY_BYTES){
   try{storage.setItem(key,text);return true;}
   catch(e){if(e.name!=='QuotaExceededError')throw e;}
  }
  const oldest=list.findLast(r=>r.replay!==null);
  if(!oldest)throw Error('History storage full');
  oldest.replay=null;
 }
}

// The only online input is an already received, final player view. A
// redacted hand or room identity can never become a portable recording.
export async function rememberMatch(scope,state,initial,room=null,storage=localStorage){
 if(!scope||state.practiceSession||initial?.practiceSession||state.phase!=='ended'||state.boardTest||state.campaignRun||![...seats,null].includes(state.winner))return false;
 const seat=room?room.you:'S';
 if(!seats.includes(seat))return false;
 let mode,identity;
 if(room){
  if(room.state!==state||room.phase!=='ended'||!room.id||typeof room.id!=='string'||room.id.length>128)return false;
  mode=['ranked','ranked-ai','campaign'].includes(room.kind)?room.kind:room.kind==='solo'?'collection':'friend';
  identity=await digest('room:'+room.id+':'+seat);
 }else{
  if(!['local','solo'].includes(state.mode)||initial?.mode!==state.mode||[initial,state].some(s=>s.cabinetOwner!=null&&s.cabinetOwner!==scope))return false;
  mode=state.mode==='local'?'local':state.arenaRun?'arena':state.daily?'daily':state.botOpponentId?'bot':'solo';
  // HTTP LAN practice may not have Web Crypto. Its only identifiers are
  // numeric opening RNG values, plus a local UUID for repeat daily attempts.
  const id=soloRecordId(state,initial);
  if(globalThis.crypto?.subtle)identity=await digest(mode+':'+id);
  else{
   let hash=2166136261;
   for(const ch of mode+':'+id)hash=Math.imul(hash^ch.charCodeAt(0),16777619);
   identity=(hash>>>0).toString(16);
  }
 }
 const p=state.players[seat];
 const entry={id:identity,at:Date.now(),mode,objective:state.objective,rounds:Math.ceil(state.globalTurn/2),
  result:state.winner===null?'draw':state.winner===seat?'win':'loss',faction:p.faction,rival:state.players[E.other(seat)].faction,
  crew:[...p.characterIds],replay:null};
 if(!valid(entry))return false;
 const key=await slot(scope);
 if(read(storage,key).some(r=>r.id===identity))return false;
 if(!room)try{entry.replay=encodeReplay(initial,state);}catch{/* Keep the result for legacy or unsupported journals. */}
 const commit=()=>write(storage,key,entry);
 return globalThis.navigator?.locks? navigator.locks.request(key,commit):commit();
}

function tally(rows){
 const games=rows.length,wins=rows.filter(r=>r.result==='win').length,draws=rows.filter(r=>r.result==='draw').length;
 return {games,wins,draws,losses:games-wins-draws,rate:games?Math.round(100*wins/games):null};
}
export function statistics(list){
 // Pass & play has two local players and no unique owner.
 const rows=list.filter(r=>r.mode!=='local');
 const factions=E.C.factions.map(f=>({id:f.id,...tally(rows.filter(r=>r.faction===f.id))})).filter(f=>f.games);
 const favorites=E.C.characters.map(u=>({id:u.id,games:rows.filter(r=>r.crew.includes(u.id)).length}))
  .filter(u=>u.games).sort((a,b)=>b.games-a.games||a.id.localeCompare(b.id,'en')).slice(0,4);
 return {...tally(rows),factions,favorites};
}
