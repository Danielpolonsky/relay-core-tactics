import test from 'node:test';
import assert from 'node:assert/strict';
import {memory} from './chest-ui-qa-harness.mjs';
import {day,deck,starter} from './release-economy-fixture.mjs';
import {createRankedMatchmaker} from '../server/ranked-matchmaker.mjs';
import {rankedBotSelection} from '../server/ranked-ai.mjs';
import {LIVE_REWARD_POLICY,RANKED_ARENAS,newRankedProgress,rankedArenaForProfile,rankMatchArena} from '../server/release-economy.mjs';

const robots=deck('robots'),base=starter('robots');
function player(tier=0,level=1,trophies=RANKED_ARENAS[tier].threshold){
 const p=structuredClone(base),r=p.ranked=newRankedProgress();
 r.enteredArenaId=RANKED_ARENAS[tier].id;
 r.trophies=r.highTrophies=trophies;
 for(const a of RANKED_ARENAS.slice(1,tier+1)){
  r.entered[a.id]={arenaId:a.id,unlockId:'rank-entry:'+a.id,enteredAt:day-1,trophies:a.threshold};
 }
 for(const item of Object.values(p.items))item.level=level;
 return p;
}
const block=(p,name)=>p.ranked.pairWins['2026-12-23:'+name]=3;
function fixture(){
 const store=memory(),profiles=new Map(),reads=[];
 let time=day,hook=null,conflicts=0;
 const set=store.set;
 store.set=async(...args)=>{
  if(hook){const run=hook;hook=null;await run();}
  const result=await set(...args);
  if(!result.modified)conflicts++;
  return result;
 };
 const collections={async loadAccountCollection(name){reads.push(name);return profiles.get(name);}};
 const q=createRankedMatchmaker({store,collections,rankedArenaForProfile,rankMatchArena,now:()=>time,
  policy:LIVE_REWARD_POLICY,coin:()=>0,selectFallback:args=>rankedBotSelection({...args,random:()=>0})});
 return {q,profiles,reads,at:ms=>time=day+ms,beforeWrite:fn=>hook=fn,conflicts:()=>conflicts,
  join(name,p=profiles.get(name)??player()){
   profiles.set(name,p);
   return q.queue(name,{name,deck:robots,arenaId:rankedArenaForProfile(p).id});
  }};
}

test('32 older incompatible waiters cannot hide an active human pair beyond expansion',async()=>{
 const f=fixture();
 for(let i=0;i<32;i++){
  const p=player(3+i%2);
  for(let j=i%2;j<i;j+=2)block(p,'busy'+j);
  assert.equal((await f.join('busy'+i,p)).status,'queued');
 }
 f.at(1);await f.join('rival',player(1));
 f.at(2);await f.join('seeker');
 for(let t=900;t<=12600;t+=900){
  f.reads.length=0;
  f.at(t+1);const a=await f.q.poll('rival');
  f.at(t+2);const b=await f.q.poll('seeker');
  if(t<12000)assert.deepEqual([a.status,b.status],['queued','queued']);
  else{
   assert.equal(a.kind,'ranked');assert.equal(b.ticketId,a.ticketId);
   assert.equal(a.arenaId,'lily-pool');
   assert.deepEqual(f.reads,['rival','seeker']);
  }
 }
});

test('a bounded search continues past stale collections on subsequent polls',async()=>{
 const f=fixture();
 for(let i=0;i<30;i++){
  const p=player(1);
  for(let j=0;j<i;j++)block(p,'old'+j);
  await f.join('old'+i,p);
  f.profiles.delete('old'+i);
 }
 f.at(1);await f.join('rival',player(1));
 f.at(2);await f.join('seeker');
 f.at(12001);f.reads.length=0;
 assert.equal((await f.q.poll('seeker')).status,'queued');
 assert.ok(f.reads.length<=25);
 f.at(12901);f.reads.length=0;
 assert.equal((await f.q.poll('seeker')).kind,'ranked');
 assert.ok(f.reads.length<=25);
});

test('deadline CAS retries keep the first reservation or cancellation, never two tickets',async()=>{
 for(const winner of ['cancel','pair','ai','human']){
  const f=fixture();await f.join('old');f.at(25000);
  if(winner==='cancel'){f.beforeWrite(()=>f.q.cancel('old'));assert.equal((await f.join('new')).status,'queued');}
  if(winner==='pair'){f.beforeWrite(()=>f.join('new'));await assert.rejects(f.q.cancel('old'),{status:409});}
  if(winner==='ai'){f.beforeWrite(()=>f.q.poll('old'));assert.equal((await f.join('new')).status,'queued');}
  if(winner==='human'){f.beforeWrite(()=>f.join('new'));assert.equal((await f.q.poll('old')).kind,'ranked');}
  assert.equal(f.conflicts(),1);
  const a=await f.q.getEntry('old'),b=await f.q.getEntry('new');
  if(winner==='cancel')assert.equal(a,null);
  else if(winner==='ai')assert.equal(a.kind,'ranked-ai');
  else{assert.equal(a.kind,'ranked');assert.equal(b.ticketId,a.ticketId);}
  if(['cancel','ai'].includes(winner))assert.equal(b.status,'queued');
 }
});

test('either daily ledger can block a long prefix without blocking a later opponent',async()=>{
 for(const reverse of [false,true]){
  const f=fixture(),seeker=player();
  for(let i=0;i<31;i++){
   const p=player(1);
   for(let j=0;j<i;j++)block(p,'busy'+j);
   if(reverse)p.chestLedger={rankedPairs:{'2026-12-23:seeker':3}};
   else block(seeker,'busy'+i);
   await f.join('busy'+i,p);
  }
  const rival=player(1);
  for(let i=0;i<31;i++)block(rival,'busy'+i);
  f.at(1);await f.join('rival',rival);
  f.at(2);await f.join('seeker',seeker);
  for(const t of [12002,12902]){
   f.at(t);f.reads.length=0;await f.q.poll('seeker');
   if(t===12002)assert.equal(f.reads.length,2);
   assert.ok(f.reads.length<=25);
  }
  assert.equal((await f.q.getEntry('seeker')).kind,'ranked');
  assert.equal((await f.q.getEntry('rival')).ticketId,(await f.q.getEntry('seeker')).ticketId);
 }
});

test('a cached pair limit expires at UTC midnight even if only the other player polls',async()=>{
 const midnight=12*60*60*1000;
 for(const first of ['alice','bob']){
  const f=fixture(),alice=player();
  block(alice,'bob');
  f.at(midnight-5000);
  assert.equal((await f.join('alice',alice)).status,'queued');
  assert.equal((await f.join('bob')).status,'queued');
  f.at(midnight-1);
  assert.equal((await f.q.poll(first)).status,'queued');
  f.at(midnight);
  const pair=await f.q.poll(first);
  assert.equal(pair.kind,'ranked');
  const other=await f.q.getEntry(first==='alice'?'bob':'alice');
  assert.equal(other.ticketId,pair.ticketId);
  const ticket=await f.q.ticketById(pair.ticketId);
  assert.deepEqual(new Set(Object.values(ticket.spec.accounts)),new Set(['alice','bob']));
  for(const record of [pair,other,ticket])assert.doesNotMatch(JSON.stringify(record),/"(?:exclusions|scanNext)"/);
 }
});
