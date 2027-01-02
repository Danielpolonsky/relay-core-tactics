// Durable account-keyed matchmaking. A SINGLE CAS queue owns both seat locks
// and immutable pair tickets. No client can pick an opponent, seat, cap, seed or
// duplicate active match. Existing friend rooms are outside this service.
import {randomUUID,randomInt} from 'node:crypto';
import {copy,safeKey} from '../dist/progression/catalog.js';
import {accountKey,matchIdFor,RANKED_IDLE_MS} from './reward-match-journal.mjs';
import {check,fail,nat} from './collection-lifecycle.mjs';
import {RECORD_BYTE_BUDGET,recordBytes} from './battle-command-schema.mjs';
import {rankedArena} from './release-economy.mjs';
import {rankedBattleMap} from './ranked-ai.mjs';
export const RANKED_AI_FALLBACK_MS=25_000;
const OPPONENT_READS=24;
const KEY='ranked-queue/v1',QUEUE_LEASE=120_000,EXPAND_AFTER=12_000,DEFAULT_LIMIT=512,
 SEARCH_TTL=35_000,CLOCK_SKEW=5_000,RANK_IDLE=RANKED_IDLE_MS,SOLO_IDLE=24*60*60_000,RESULT_RETENTION=7*24*60*60_000,RESULT_GRACE=2*60_000;
export const SEARCH_CLOSED='That search was already closed. Search again.';
const owned=(o,k)=>Object.hasOwn(o,k)?o[k]:null;
const put=(o,k,v)=>Object.defineProperty(o,k,{value:v,writable:true,enumerable:true,configurable:true});
const day=ms=>new Date(ms).toISOString().slice(0,10);
export function createRankedMatchmaker({store,collections,rankedArenaForProfile,rankMatchArena,policy,
 now=()=>Date.now(),idFor=()=>randomUUID(),coin=randomInt,maxEntries=DEFAULT_LIMIT,rowByteBudget=RECORD_BYTE_BUDGET,selectFallback=null,rulesStamp=undefined}={}){
 check(store&&collections&&rankedArenaForProfile&&rankMatchArena&&policy,500,'Ranked service not configured');
 check(Number.isSafeInteger(rowByteBudget)&&rowByteBudget>=1024&&rowByteBudget<=RECORD_BYTE_BUDGET&&Number.isSafeInteger(maxEntries)&&maxEntries>0&&maxEntries<=DEFAULT_LIMIT,500,'Invalid matchmaking capacity');
 let journal;
 // Only ranked searches carry a stamp. Never reinterpret a waiting deck
 // under another catalog, or release an existing game's seat on upgrade.
 const stale=x=>x?.status==='queued'&&x.rulesStamp!==rulesStamp;
 const stamp=rulesStamp?{rulesStamp}:{};
 const empty=()=>({version:1,entries:{},tickets:{}});
 async function load(){
  const old=await store.getWithMetadata(KEY,{type:'json'});
  const q=old?.data||empty();check(q.version===1&&q.entries&&q.tickets,503,'Matchmaking data unavailable');
  return {q,etag:old?.etag??null};
 }
 // Nothing is owed on these. They only let a returning player see the result.
 const finished=x=>x.status==='abandoned'||x.status==='ended'&&x.settled===true;
 function expired(x,at){
  return stale(x)||(['queued','changing-arena'].includes(x.status)&&x.expiresAt<=at)||
   finished(x)&&x.updatedAt+RESULT_RETENTION<=at;
 }
 // A search names a number this service issued to an idle account. Each number
 // enters the queue once, can be closed by name, and dies soon after the page
 // must have given up (15 s for the number, then 15 s for the search). A slow
 // request therefore cannot start a match that its player already left.
 // Requests without a number come from older pages and keep their old rules.
 const closedAt=(q,owner)=>owned(q.closed??{},owner)??0;
 const searchOpen=(q,owner,search,at)=>search>closedAt(q,owner)&&search>at-SEARCH_TTL&&search<=at+CLOCK_SKEW;
 const close=(q,owner,search)=>{if(search>closedAt(q,owner))put(q.closed??={},owner,search);};
 function cleanup(q,at){
  if(q.closed){
   for(const [owner,x] of Object.entries(q.closed))if(x<=at-2*SEARCH_TTL)delete q.closed[owner];
   if(!Object.keys(q.closed).length)delete q.closed;
  }
  for(const [owner,x] of Object.entries(q.entries)){
   if(expired(x,at))delete q.entries[owner];
  }
  const referenced=new Set(Object.values(q.entries).filter(x=>x.ticketId).map(x=>x.ticketId));
  for(const k of Object.keys(q.tickets))if(!referenced.has(k))delete q.tickets[k];
 }
 // Kept results must not stop other accounts from playing. Drop the oldest
 // first, but leave a fresh one long enough for both clients to read it.
 const finishedAt=x=>x.settledAt??x.updatedAt;
 function makeRoom(q,at){
  const extra=Object.keys(q.entries).length-maxEntries+1;if(extra<=0)return;
  const old=Object.entries(q.entries).filter(([,x])=>finished(x)&&finishedAt(x)+RESULT_GRACE<=at).sort((a,b)=>finishedAt(a[1])-finishedAt(b[1]));
  for(const [owner] of old.slice(0,extra))delete q.entries[owner];
  cleanup(q,at);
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
 const getEntry=async owner=>{const x=owned((await load()).q.entries,owner);return x&&expired(x,now())?null:x;};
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
  // Filter on the bounded queue snapshot before spending any collection
  // reads. An arena ID is only a hint until the opponent is revalidated.
  // A pair already at its limit cannot regain eligibility until UTC reset.
  // Keep that small exclusion list private to the queue, never the ticket.
  const today=day(at),prefix=today+':',blocked=new Set();
  for(const ledger of [p.ranked?.pairWins,p.chestLedger?.rankedPairs]){
   for(const [key,n] of Object.entries(ledger??{}))if(n>=limit&&key.startsWith(prefix))blocked.add(key.slice(prefix.length));
  }
  if(blocked.size)me.exclusions={day:today,accounts:[...blocked]};
  else delete me.exclusions;
  const pool=[];
  for(const [id,x] of Object.entries(q.entries)){
   if(id===owner||x.status!=='queued'||x.expiresAt<=at||blocked.has(id))continue;
   if(x.exclusions?.day===today&&x.exclusions.accounts.includes(owner))continue;
   if(x.arenaId!==me.arenaId){
    if(at-Math.min(x.queuedAt,me.queuedAt)<EXPAND_AFTER)continue;
    const cap=rankedArena(x.arenaId)?.cap;
    if(!cap||Math.max(myArena.cap,cap)>Math.min(myArena.cap,cap)*2)continue;
   }
   pool.push([id,x]);
  }
  pool.sort((a,b)=>Number(a[1].arenaId!==me.arenaId)-Number(b[1].arenaId!==me.arenaId)||
   a[1].queuedAt-b[1].queuedAt||a[0].localeCompare(b[0]));
  // A missing collection, changed arena or uncached reverse daily limit
  // may only be detected on read. Continue from the next account on a later poll, even
  // after a restart. Ordinary searches need no cursor or extra queue writes.
  const start=Math.max(0,pool.findIndex(([id])=>id===me.scanNext));
  for(let i=0;i<Math.min(pool.length,OPPONENT_READS);i++){
   const [other,x]=pool[(start+i)%pool.length];
   const op=await collections.loadAccountCollection(other);if(!op)continue;
   const theirArena=rankedArenaForProfile(op);
   if(theirArena.id!==x.arenaId||pairCount(op,owner,at)>=limit)continue;
   const capArena=rankMatchArena(myArena.id,theirArena.id);
   // Independent, server-only draws. The board stays in the same immutable
   // reservation as the seat assignment across retries and reconnects.
   const flipped=coin(2)===1,s=flipped?other:owner,n=flipped?owner:other,players={S:q.entries[s],N:q.entries[n]};
   reserve(q,at,[s,n],{kind:'ranked',...stamp,arenaId:capArena.id,accounts:{S:s,N:n},
    decks:{S:players.S.deck,N:players.N.deck},names:{S:players.S.name,N:players.N.name},mapId:rankedBattleMap(coin)});
   return copy(q.entries[owner]);
  }
  // Human-first fallback is inside the exact same two-seat reservation CAS.
  // If a compatible human arrives before this transaction wins, CAS retry
  // sees them and tries the human pair first; only one active ticket survives.
  if(selectFallback&&at-me.queuedAt>=RANKED_AI_FALLBACK_MS){
   const ai=await selectFallback({owner,profile:p,arena:myArena,now:at});
   check(ai&&safeKey(ai.botOpponentId)&&ai.deck,503,'Ranked AI opponent unavailable; retry');
   return reserve(q,at,[owner],{kind:'ranked-ai',...stamp,arenaId:myArena.id,botOpponentId:ai.botOpponentId,
    accounts:{S:owner,N:null},decks:{S:me.deck,N:ai.deck},names:{S:me.name,N:ai.name},mapId:ai.mapId,difficulty:ai.difficulty});
  }
  if(pool.length>OPPONENT_READS)me.scanNext=pool[(start+OPPONENT_READS)%pool.length][0];
  else delete me.scanNext;
  return copy(me);
 }
 async function nextSearch(owner){return Math.max(now(),closedAt((await load()).q,owner)+1);}
 async function canSearch(owner,search){return searchOpen((await load()).q,owner,search,now());}
 async function queue(owner,{deck,name,arenaId,search}){
  check(accountKey(owner)&&safeKey(arenaId),400,'Invalid queue account');
  return transaction(async(q,at)=>{
   const old=owned(q.entries,owner);
   if(search!==undefined&&!searchOpen(q,owner,search,at)){check(old,409,SEARCH_CLOSED);return copy(old);}
   if(old&&old.status!=='queued'){check(old.status!=='changing-arena',409,'Arena entry is changing; retry shortly');return copy(old);}
   if(!old)makeRoom(q,at);
   check(old||Object.keys(q.entries).length<maxEntries,503,'Matchmaking is full. Retry shortly.');
   if(search!==undefined)close(q,owner,search);
   put(q.entries,owner,{status:'queued',...stamp,...(search===undefined?{}:{search}),deck:copy(deck),name,arenaId,scanNext:old?.scanNext,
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
 // Naming the search makes cancelling safe in any order: it also stops that
 // request if it has yet to arrive, and never touches a newer search. Returns
 // what the account really has now, so a match found first is not hidden.
 async function cancel(owner,search){
  return transaction((q,at)=>{
   const x=owned(q.entries,owner);
   if(search!==undefined){
    check(search<=at+CLOCK_SKEW,400,'Invalid search');close(q,owner,search);
    if(x?.status!=='queued'||x.search>search)return copy(x);
    delete q.entries[owner];return null;
   }
   check(!x||x.status==='queued',409,'A match has already been found. Resume or concede the battle.');
   if(x)delete q.entries[owner];
  });
 }
 async function startSolo(owner,spec){
  return transaction((q,at)=>{
   const old=owned(q.entries,owner);if(old){check(old.status!=='queued',409,'Cancel your ranked search first');check(old.status!=='changing-arena',409,'Arena entry is changing; retry shortly');return copy(old);}
   makeRoom(q,at);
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
  return transaction((q,at)=>{const x=owned(q.entries,owner);if(x?.matchId===matchId&&x.status==='ended'&&!x.settled){x.settled=true;x.settledAt=at;}});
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
 return {queue,poll,cancel,nextSearch,canSearch,startSolo,mark,release,getEntry,ticketById,authorizeStart,
  reap,expire,activeFor,windowFor,noteSettlement,lockArenaEntry,unlockArenaEntry,setJournal:j=>{journal=j;}};
}
