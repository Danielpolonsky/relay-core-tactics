import {rulesHeaders} from '../dist/family/online-rules.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {memory} from './chest-ui-qa-harness.mjs';
import content from '../dist/content.json' with {type:'json'};
import * as E from '../dist/engine.js';
import {releaseProgressionCatalog} from '../server/progression-catalog.mjs';
import {prepareAccountCollection,chooseStarter} from '../server/collection-lifecycle.mjs';
import {createRankedMatchmaker} from '../server/ranked-matchmaker.mjs';
import {rankedBotSelection,verifyRankedBot} from '../server/ranked-ai.mjs';
import {createRewardMatchJournal} from '../server/reward-match-journal.mjs';
import {createRoomsHandler} from '../server/rooms.mjs';
import {rankedArenaForProfile,rankMatchArena,LIVE_REWARD_POLICY,RANKED_ARENA_CAPS} from '../server/release-economy.mjs';

const ranked=['atrium','depot','crosscut','causeway','narrows'];
const starter=f=>E.completeDeck(E.C.assaultPresets.find(d=>d.id==='assault_'+f+'_easy'));
const catalog=releaseProgressionCatalog(),d={content,engine:E,c:catalog};
const player=f=>chooseStarter(d,prepareAccountCollection(d),f);
E.configure(content);

test('five distinct 180-degree symmetric layouts keep all starting, capture and respawn cells connected',()=>{
 const layouts=new Set();
 for(const id of ranked){
  const map=content.maps.find(m=>m.id===id);
  const blocked=new Set(map.blocked.map(E.key));
  assert.equal(blocked.size,map.blocked.length);
  layouts.add([...blocked].sort().join(';'));
  for(const objective of ['assault','heist']){
   const board={objective,mapId:id};
   for(const p of map.blocked){
    assert.ok(!E.offBoard(board,p)&&blocked.has(E.key({q:-p.q,r:-p.r})),id);
    assert.ok(Math.abs(p.r)<2,'clear home deployment rows');
   }
   const origin={q:0,r:0};
   assert.equal(E.blocked(board,origin),false);
   const visited=new Set([E.key(origin)]),queue=[origin];
   for(const p of queue)for(const direction of E.dirs){
    const next=E.add(p,direction);
    if(!visited.has(E.key(next))&&!E.blocked(board,next)){
     visited.add(E.key(next));
     queue.push(next);
    }
   }
   assert.equal(visited.size+blocked.size,objective==='assault'?51:37,id);
   for(const deploymentMode of ['classic','paid']){
    const initial=E.createMatch({mapId:id,objective,deploymentMode});
    E.invariants(initial);
    for(const unit of E.units(initial))assert.ok(visited.has(E.key(unit.originalSlot)));
    const next=E.apply(initial,{type:'end'});
    E.invariants(next);
    assert.deepEqual(E.apply(JSON.parse(JSON.stringify(initial)),next.history[0]),next);
   }
  }
 }
 assert.equal(layouts.size,ranked.length);
});

test('server-assigned human and AI ranked tickets lock every tested board independently of trophy cap',async()=>{
 const profiles={alice:player('robots'),bobby:player('frost')};
 const collections={loadAccountCollection:async user=>profiles[user]};
 for(const [i,id] of ranked.entries()){
  const store=memory(),random=n=>n===ranked.length?i:0;
  const queue=createRankedMatchmaker({store,collections,rankedArenaForProfile,rankMatchArena,
   policy:LIVE_REWARD_POLICY,coin:random});
  const arena=rankedArenaForProfile(profiles.alice);
  assert.equal((await queue.queue('alice',{name:'Alice',deck:starter('robots'),arenaId:arena.id})).status,'queued');
  const frostDeck=E.completeDeck(content.assaultPresets.find(p=>p.id==='assault_frost_hail'));
  assert.ok(frostDeck.characters.includes('hail'));
  const matched=await queue.queue('bobby',{name:'Bobby',deck:frostDeck,arenaId:arena.id});
  assert.equal(matched.status,'matched');
  const ticket=await queue.ticketById(matched.ticketId);
  assert.equal(ticket.spec.mapId,id);
  assert.equal(ticket.spec.arenaId,arena.id);
  assert.equal((await queue.poll('alice')).matchId,matched.matchId);
  const journal=createRewardMatchJournal({engine:E,catalog,store,...collections,authorizeStart:queue.authorizeStart,arenaCaps:RANKED_ARENA_CAPS});
  await journal.begin(matched.ticketId);
  const record=await journal.serverSnapshot(matched.matchId);
  assert.equal(record.state.mapId,id);
  E.invariants(record.state);
  const ai=rankedBotSelection({profile:profiles.alice,arena,random});
  assert.equal(ai.mapId,id);
  const set={...ai,decks:{N:ai.deck},names:{N:ai.name}};
  assert.equal(verifyRankedBot(set,arena).id,ai.botOpponentId);
  assert.throws(()=>verifyRankedBot({...set,mapId:'unreleased'},arena));
 }
});

// The three-board journal and its intervening map update both predate families.
const activeContent=content;
{
const catalog=releaseProgressionCatalog().legacyCatalog,content=catalog.content;
const original={...content,maps:content.maps.filter(m=>ranked.slice(0,3).includes(m.id))};
const d={content,engine:E,c:catalog};
const player=f=>chooseStarter(d,prepareAccountCollection(d),f);
test('real three-board save and in-flight journal survive the map expansion, never a different rule set',async t=>{
 t.after(()=>E.configure(activeContent));
 E.configure(original);
 const saved=original.maps.map(m=>E.apply(E.createMatch({objective:'assault',mapId:m.id}),{type:'end'}));
 const store=memory(),profile=player('robots');
 const journal=createRewardMatchJournal({engine:E,catalog,store,loadAccountCollection:async()=>profile,
  firstFor:()=> 'S',authorizeStart:async()=>({kind:'solo',authorizationId:'before-maps',mapId:'depot',
   accounts:{S:'alice',N:null},decks:{S:starter('robots'),N:starter('frost')}})});
 const {matchId}=await journal.begin('before-maps');
 await journal.submit({matchId,account:'alice',expectedRevision:0,requestId:'before-map-change',command:{type:'end'}});
 const before=await journal.serverSnapshot(matchId);
 E.configure(content);
 assert.notEqual(E.CONTENT_HASH,before.contentHash);
 for(const state of saved){
  assert.ok(E.compatibleContent(state));
  E.invariants(E.apply(state,{type:'end'}));
  assert.ok(!E.compatibleContent({...state,mapId:'narrows'}));
  assert.ok(!E.compatibleContent({...state,contentHash:'wrong'}));
 }
 assert.deepEqual(await journal.serverSnapshot(matchId),before);
 await journal.submit({matchId,account:'alice',expectedRevision:1,requestId:'after-map-change',command:{type:'concede'}});
 const proof=await journal.loadVerifiedMatch(matchId,'alice');
 assert.equal(proof.resultReason,'concession');
 const incompatible=structuredClone(content);
 incompatible.cards[0].name+=' changed';
 E.configure(incompatible);
 assert.ok(!E.compatibleContent(saved[0]));
 await assert.rejects(journal.serverSnapshot(matchId),/Invalid authoritative match record/);
});

test('friend lobby started after update can resume but stale clients cannot create new matches',async t=>{
 t.after(()=>E.configure(activeContent));
 E.configure(original);
 const handler=createRoomsHandler(memory());
 const call=async(seat,body,status=200)=>{
  const res=await handler(new Request('https://relay.test/api/rooms',{method:'POST',
   headers:{...rulesHeaders(),authorization:'Bearer '+seat.repeat(64)},body:JSON.stringify(body)}));
  const result=await res.json();
  assert.equal(res.status,status,JSON.stringify(result));
  return result;
 };
 const start={op:'create',contentHash:E.CONTENT_HASH,objective:'assault',mapId:'depot',deck:starter('robots')};
 const lobby=await call('a',start,201),roomId=lobby.id;
 E.configure(content);
 await call('c',start,409);
 const join=await call('b',{op:'join',roomId});
 const ready=await call('b',{op:'deck',roomId,revision:join.revision,deck:starter('aliens')});
 const battle=await call('a',{op:'start',roomId,revision:ready.revision});
 assert.equal(battle.contentHash,E.CONTENT_HASH);
 assert.equal((await call('b',{op:'get',roomId})).state.mapId,'depot');
});
}
