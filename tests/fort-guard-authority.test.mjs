import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../dist/engine.js';
import content from '../dist/content.json' with {type:'json'};
import {fixture,owner,recoveredResult} from './fort-guard-fixture.mjs';

test('Two tabs spending the last pack price commit one sealed pack and replay the same receipt', async()=>{
 const {store,call,profile}=await fixture();
 const before=await profile();
 const spend=requestId=>({op:'mutate',requestId,expectedRevision:before.profile.revision,command:{type:'buyPack'}});
 const send=body=>call(owner,'progression',body);
 const requests=['guard-pack-one','guard-pack-two'].map(spend);
 const results=await Promise.all(requests.map(send));
 assert.deepEqual(results.map(r=>r.status).sort(),[200,409]);
 const winner=results.findIndex(r=>r.status===200);
 const after=await profile();
 assert.equal(after.profile.gold,0);
 assert.equal(after.profile.revision,before.profile.revision+1);
 assert.deepEqual(after.inventory.chests.map(c=>c.id),[results[winner].data.receipt.chestId]);
 const saved=structuredClone(store.rows);
 assert.deepEqual(await send(requests[winner]),results[winner]);
 assert.equal((await send({...requests[winner],command:{type:'track',id:null}})).status,409);
 assert.equal((await send({...spend('guard-pack-empty'),expectedRevision:after.profile.revision})).status,409);
 assert.deepEqual(store.rows,saved);
});

test('An incomplete deck and a locked saved faction cannot reserve a ranked seat or alter holdings',async()=>{
 const {store,accounts,profile,ranked}=await fixture();
 const account=accounts.get(owner);
 const deck=content.assaultPresets.find(d=>d.id==='assault_robots_easy');
 const other=content.assaultPresets.find(d=>d.id==='assault_squirrels_easy');
 account.decks=[{...deck,id:'partial',commonCards:deck.commonCards.slice(1)},{...other,id:'foreign'}];
 const before=await profile();
 const saved=structuredClone(store.rows);
 for(const id of ['partial','foreign']){
  assert.equal(before.decks.find(d=>d.id===id).owned,false);
  assert.equal((await ranked(owner,{op:'queue',deckId:id})).status,409);
  assert.deepEqual(store.rows,saved);
 }
 assert.equal((await ranked(owner,{op:'queue',deckId:deck.id})).data.status,'queued');
 assert.deepEqual((await profile()).profile,before.profile);
});

test('Ranked deployment retry and a competing end turn preserve one action and private reconnect views',async()=>{
 const {store,ranked}=await fixture();
 assert.equal((await ranked('bobby',{op:'queue'})).data.status,'queued');
 const {room}=(await ranked(owner,{op:'queue'})).data;
 assert.equal(room.you,'S');
 const matchId=room.id,key='reward-matches/'+matchId;
 const before=structuredClone(store.rows.get(key));
 const move={op:'command',matchId,revision:room.revision,requestId:'guard-deploy-0001',
  command:E.legalActions(room.state,{mode:'deploy'})[0]};
 assert.ok(move.command);
 const invalid=[
  ['bobby',move,403],
  [owner,{...move,command:{...move.command,hex:{q:0,r:0}}},400],
  [owner,{...move,command:{type:'concede',team:'N'}},403]
 ];
 for(const [seat,body,status] of invalid){
  assert.equal((await ranked(seat,body)).status,status);
  assert.deepEqual(store.rows.get(key),before);
 }
 const set=store.set;
 let duplicate;
 // Commit the duplicate in the window between the original read and write.
 store.set=async(k,...args)=>{
  if(k===key){store.set=set;duplicate=await ranked(owner,move);}
  return set(k,...args);
 };
 const ack=await ranked(owner,move);
 assert.equal(ack.status,200,ack.data.error);
 assert.deepEqual(ack,duplicate);
 const committed=structuredClone(store.rows.get(key));
 assert.equal(committed.version,before.version+1);
 assert.equal(committed.data.log.length,1);
 assert.equal(committed.data.state.units[move.command.unitId].deployments,1);
 assert.equal(committed.data.state.players.S.energy,room.state.players.S.energy-E.deployCost(room.state,room.state.units[move.command.unitId]));
 for(const requestId of [move.requestId,'guard-same-turn-2']){
  assert.equal((await ranked(owner,{...move,requestId,command:{type:'end'}})).status,409);
 }
 for(const [seat,team] of [[owner,'S'],['bobby','N']]){
  const {data:{room:view}}=await ranked(seat);
  assert.equal(view.revision,1);
  assert.equal(view.you,team);
  assert.deepEqual(view.state.history,[]);
  const rival=E.other(team);
  assert.equal(view.players[rival].deck,undefined);
  assert.deepEqual(view.state.players[team].hand,committed.data.state.players[team].hand);
  for(const id of committed.data.state.players[rival].hand)assert.equal(view.state.cardInstances[id],undefined);
 }
 assert.deepEqual(store.rows.get(key),committed);
});

test('A lost concession receipt recovers at the same revision without a second settlement or a prize',async()=>{
 const {settled,ranked,store}=await recoveredResult();
 assert.equal(settled.reward.receipt.eligible,false);
 assert.equal(settled.reward.receipt.ranked.change,0);
 assert.equal(settled.reward.chest,null);
 const saved=structuredClone(store.rows);
 assert.deepEqual((await ranked(owner)).data,settled);
 assert.deepEqual(store.rows,saved);
});
