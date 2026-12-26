// Durable account-keyed matchmaking. A SINGLE CAS queue owns both seat locks
// and immutable pair tickets. No client can pick an opponent, seat, cap, seed or
// duplicate active match. Existing friend rooms are outside this service.
import {randomUUID,randomInt} from 'node:crypto';
import {copy,safeKey} from '../dist/progression/catalog.js';
import {accountKey,matchIdFor,RANKED_IDLE_MS} from './reward-match-journal.mjs';
import {check,fail,nat} from './collection-lifecycle.mjs';
import {RECORD_BYTE_BUDGET,recordBytes} from './battle-command-schema.mjs';
import {rankedBattleMap} from './ranked-ai.mjs';
export const RANKED_AI_FALLBACK_MS=25_000;
const KEY='ranked-queue/v1',QUEUE_LEASE=120_000,EXPAND_AFTER=12_000,DEFAULT_LIMIT=512,
 RANK_IDLE=RANKED_IDLE_MS,SOLO_IDLE=24*60*60_000,RESULT_RETENTION=7*24*60*60_000;
const owned=(o,k)=>Object.hasOwn(o,k)?o[k]:null;
const put=(o,k,v)=>Object.defineProperty(o,k,{value:v,writable:true,enumerable:true,configurable:true});
const day=ms=>new Date(ms).toISOString().slice(0,10);
export function createRankedMatchmaker({store,collections,rankedArenaForProfile,rankMatchArena,policy,
 now=()=>Date.now(),idFor=()=>randomUUID(),coin=randomInt,maxEntries=DEFAULT_LIMIT,rowByteBudget=RECORD_BYTE_BUDGET,selectFallback=null}={}){
 check(store&&collections&&rankedArenaForProfile&&rankMatchArena&&policy,500,'Ranked service not configured');
 check(Number.isSafeInteger(rowByteBudget)&&rowByteBudget>=1024&&rowByteBudget<=RECORD_BYTE_BUDGET&&Number.isSafeInteger(maxEntries)&&maxEntries>0&&maxEntries<=DEFAULT_LIMIT,500,'Invalid matchmaking capacity');
 let journal;
 const empty=()=>({version:1,entries:{},tickets:{}});
 async function load(){
  const old=await store.getWithMetadata(KEY,{type:'json'});
  const q=old?.data||empty();check(q.version===1&&q.entries&&q.tickets,503,'Matchmaking data unavailable');
  return {q,etag:old?.etag??null};
 }
 function cleanup(q,at){
  for(const [owner,x] of Object.entries(q.entries)){
   if(['queued','changing-arena'].includes(x.status)&&x.expiresAt<=at||(x.status==='abandoned'||x.status==='ended'&&x.settled===true)&&x.updatedAt+RESULT_RETENTION<=at)delete q.entries[owner];
  }
  const referenced=new Set(Object.values(q.entries).filter(x=>x.ticketId).map(x=>x.ticketId));
  for(const k of Object.keys(q.tickets))if(!referenced.has(k))delete q.tickets[k];
 }
 async function transaction(fn){
  for(let i=0;i<18;i++){
   const {q,etag}=await load(),next=copy(q),at=now();check(nat(at),503,'Clock unavailable');
   cleanup(next,at);const result=await fn(next,at);cleanup(next,at);
   const previous=JSON.stringify(q),encoded=JSON.stringify(next);
   if(previous===encoded)return result;
   // Never grow the global queue past the reserved D1 row budget. Permit
   // cleanup of any historical oversized record only when it shrinks.
   check(recordBytes(encoded)<=rowByteBudget||recordBytes(encoded)<recordBytes(previous),503,'Matchmaking storage is full; retry shortly');
   const write=await store.set(KEY,encoded,etag===null?{onlyIfNew:true}:{onlyIfMatch:etag});
   if(write.modified)return result;
  }
  fail(503,'Matchmaking is busy; retry shortly.');
 }
 const getEntry=async owner=>{const x=owned((await load()).q.entries,owner);return x&&['queued','changing-arena'].includes(x.status)&&x.expiresAt<=now()?null:x;};
 async function ticketById(id){
  if(!safeKey(id))return null;
  const {q}=await load(),t=owned(q.tickets,id);if(!t)return null;
  return copy(t);
 }
 function activeFor(entry,ticket){return entry?.ticketId===ticket.id&&entry.matchId===ticket.matchId;}
 function reserve(q,at,players,spec){
  check(Object.keys(q.tickets).length<maxEntries,503,'Too many matches are currently active.');
  const id='ticket:'+idFor(),matchId=matchIdFor(id);
  check(safeKey(id)&&!owned(q.tickets,id),503,'Match ticket collision; retry');
  const t={id,matchId,createdAt:at,spec:{...spec,authorizationId:id}};
  put(q.tickets,id,t);
  for(const owner of players)put(q.entries,owner,{status:'matched',kind:spec.kind,stageId:spec.stageId??null,
   arenaId:spec.arenaId??null,botOpponentId:spec.botOpponentId??null,matchId,ticketId:id,updatedAt:at});
  return copy(q.entries[players[0]]);
 }
 function pairCount(p,other,at){const k=day(at)+':'+other;return Math.max(p.chestLedger?.rankedPairs?.[k]||0,p.ranked?.pairWins?.[k]||0);}
 const limit=policy.maxRankedPairPerDay;
 async function seek(q,owner,at){
  const me=owned(q.entries,owner);if(me?.status!=='queued')return copy(me);
  const p=await collections.loadAccountCollection(owner);check(p,409,'Authoritative collection unavailable');
  const myArena=rankedArenaForProfile(p);
  // Entering a new arena while queued must never preserve an obsolete cap.
  if(me.arenaId!==myArena.id){delete q.entries[owner];return null;}
  const pool=Object.entries(q.entries).filter(([id,x])=>id!==owner&&x.status==='queued'&&x.expiresAt>at&&
   (x.arenaId===me.arenaId||at-Math.min(x.queuedAt,me.queuedAt)>=EXPAND_AFTER)).sort((a,b)=>
    Number(a[1].arenaId!==me.arenaId)-Number(b[1].arenaId!==me.arenaId)||a[1].queuedAt-b[1].queuedAt||a[0].localeCompare(b[0]));
  for(const [other,x] of pool.slice(0,24)){
   if(pairCount(p,other,at)>=limit)continue;
   const op=await collections.loadAccountCollection(other);if(!op)continue;
   const theirArena=rankedArenaForProfile(op);
   if(theirArena.id!==x.arenaId||pairCount(op,owner,at)>=limit)continue;
   const capArena=rankMatchArena(myArena.id,theirArena.id);
   // Equal caps preferred: widen to nearby arenas only, never pair brand-new
   // players against max-level accounts merely because the queue is empty.
   // rankMatchArena returns the lower cap; difference across multiple tier
   // transitions is excluded by the cap ratio.
   if(myArena.id!==theirArena.id&&Math.max(myArena.cap,theirArena.cap)>Math.min(myArena.cap,theirArena.cap)*2)continue;
   // Independent, server-only draws. The board stays in the same immutable
   // reservation as the seat assignment across retries and reconnects.
   const flipped=coin(2)===1,s=flipped?other:owner,n=flipped?owner:other,players={S:q.entries[s],N:q.entries[n]};
   reserve(q,at,[s,n],{kind:'ranked',arenaId:capArena.id,accounts:{S:s,N:n},
    decks:{S:players.S.deck,N:players.N.deck},names:{S:players.S.name,N:players.N.name},mapId:rankedBattleMap(coin)});
   return copy(q.entries[owner]);
  }
  // Human-first fallback is inside the exact same two-seat reservation CAS.
  // If a compatible human arrives before this transaction wins, CAS retry
  // sees them and tries the human pair first; only one active ticket survives.
  if(selectFallback&&at-me.queuedAt>=RANKED_AI_FALLBACK_MS){
   const ai=await selectFallback({owner,profile:p,arena:myArena,now:at});
   check(ai&&safeKey(ai.botOpponentId)&&ai.deck,503,'Ranked AI opponent unavailable; retry');
   return reserve(q,at,[owner],{kind:'ranked-ai',arenaId:myArena.id,botOpponentId:ai.botOpponentId,
    accounts:{S:owner,N:null},decks:{S:me.deck,N:ai.deck},names:{S:me.name,N:ai.name},mapId:ai.mapId,difficulty:ai.difficulty});
  }
  return copy(me);
 }
 async function queue(owner,{deck,name,arenaId}){
  check(accountKey(owner)&&safeKey(arenaId),400,'Invalid queue account');
  return transaction(async(q,at)=>{
   const old=owned(q.entries,owner);
   if(old&&old.status!=='queued'){check(old.status!=='changing-arena',409,'Arena entry is changing; retry shortly');return copy(old);}
   check(old||Object.keys(q.entries).length<maxEntries,503,'Matchmaking is full. Retry shortly.');
   put(q.entries,owner,{status:'queued',deck:copy(deck),name,arenaId,
    queuedAt:old?.queuedAt??at,expiresAt:at+QUEUE_LEASE,updatedAt:at});
   return seek(q,owner,at);
  });
 }
 async function poll(owner){
  return transaction(async(q,at)=>{
   const x=owned(q.entries,owner);if(!x||x.status!=='queued')return copy(x);
   // Polling renews the lease only halfway through, limiting D1 writes.
   if(x.expiresAt-at<QUEUE_LEASE/2){x.expiresAt=at+QUEUE_LEASE;x.updatedAt=at;}
   return seek(q,owner,at);
  });
 }
 async function cancel(owner){
  return transaction(q=>{
   const x=owned(q.entries,owner);
   check(!x||x.status==='queued',409,'A match has already been found. Resume or concede the battle.');
   if(x)delete q.entries[owner];
  });
 }
 async function startSolo(owner,spec){
  return transaction((q,at)=>{
   const old=owned(q.entries,owner);if(old){check(old.status!=='queued',409,'Cancel your ranked search first');check(old.status!=='changing-arena',409,'Arena entry is changing; retry shortly');return copy(old);}
   check(Object.keys(q.entries).length<maxEntries,503,'Matchmaking is full. Retry shortly.');
   return reserve(q,at,[owner],spec);
  });
 }
 async function mark(ticket,status,at=null){
  check(['matched','ended','abandoned'].includes(status),500,'Invalid matchmaking transition');
  return transaction((q,clock)=>{
   const t=owned(q.tickets,ticket.id);if(!t||t.matchId!==ticket.matchId)return;
   for(const owner of Object.values(t.spec.accounts).filter(accountKey)){
    const x=owned(q.entries,owner);if(!activeFor(x,t))continue;
    if(x.status==='ended'||x.status==='abandoned')continue;
    x.status=status;x.updatedAt=at??clock;
   }
  });
 }
 async function lockArenaEntry(owner,requestId){
  return transaction((q,at)=>{
   const x=owned(q.entries,owner);
   check(!x||x.status==='changing-arena'&&x.requestId===requestId,409,'Finish or leave your current match first');
   put(q.entries,owner,{status:'changing-arena',requestId,expiresAt:at+5*60_000,updatedAt:at});
  });
 }
 async function unlockArenaEntry(owner,requestId){
  return transaction(q=>{const x=owned(q.entries,owner);if(x?.status==='changing-arena'&&x.requestId===requestId)delete q.entries[owner];});
 }
 async function noteSettlement(owner,matchId){
  return transaction(q=>{const x=owned(q.entries,owner);if(x?.matchId===matchId&&x.status==='ended')x.settled=true;});
 }
 async function release(owner,matchId){
  return transaction(q=>{
   const x=owned(q.entries,owner);
   if(!x)return;
   check(x.matchId===matchId&&(x.status==='abandoned'||x.status==='ended'&&x.settled===true),409,'Only a settled or abandoned battle may be left');
   delete q.entries[owner];
  });
 }
 function windowFor(t){return ['ranked','ranked-ai'].includes(t.spec.kind)?RANK_IDLE:SOLO_IDLE;}
 async function expire(ticket){
  const idle=windowFor(ticket);
  if(now()-ticket.createdAt<idle)return null;
  if(!(await journal.exists(ticket.matchId))){await mark(ticket,'abandoned');return {phase:'abandoned'};}
  const r=await journal.retireIdle(ticket.matchId,idle);
  if(r.phase==='abandoned')await mark(ticket,'abandoned');
  if(r.phase==='ended')await mark(ticket,'ended',r.endedAt);
  return r;
 }
 async function reap(settle=null){
  // Opportunistic reclamation of silent disconnected matches. At most two
  // tickets per request, and only tickets with no accepted recent activity.
  if(!journal)return;
  const {q}=await load(),at=now();
  // Recover old terminal receipts even if a browser disconnected after the
  // canonical terminal command, before one of the collection commits.
  if(settle)for(const [owner,x] of Object.entries(q.entries).filter(([,e])=>e.status==='ended'&&!e.settled&&at-e.updatedAt>60_000).slice(0,1)){
   try{await settle(owner,x.matchId);await noteSettlement(owner,x.matchId);}catch{/* retry safely on the next maintenance pass */}
  }
  const aged=[...new Set(Object.values(q.entries).filter(x=>x.status==='matched'&&at-x.updatedAt>=(['ranked','ranked-ai'].includes(x.kind)?RANK_IDLE:SOLO_IDLE)).map(x=>x.ticketId))].slice(0,1);
  for(const id of aged){
   const t=owned(q.tickets,id);if(!t)continue;
   try{const result=await expire(t);if(result?.phase==='actions'){const r=await journal.serverSnapshot(t.matchId);await mark(t,'matched',r.log.at(-1)?.at??r.createdAt);}}catch{/* Keep the lock on uncertain storage/network failure. */}
  }
 }
 async function authorizeStart(id){
  const t=await ticketById(id);if(!t)return null;
  const {q}=await load(),owners=Object.values(t.spec.accounts).filter(accountKey);
  // Begin is allowed only for active paired reservations, never from an old
  // unpaired client ticket. After begin every command checks its seat lock.
  if(!owners.every(owner=>activeFor(owned(q.entries,owner),t)&&owned(q.entries,owner)?.status==='matched'))return null;
  return copy(t.spec);
 }
 return {queue,poll,cancel,startSolo,mark,release,getEntry,ticketById,authorizeStart,
  reap,expire,activeFor,windowFor,noteSettlement,lockArenaEntry,unlockArenaEntry,setJournal:j=>{journal=j;}};
}
