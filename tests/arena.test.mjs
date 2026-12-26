import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as A from '../dist/arena.js';
import * as E from '../dist/engine.js';
const content=JSON.parse(fs.readFileSync(new URL('../dist/content.json',import.meta.url)));E.configure(content);
const run=(stageId,i=1)=>({arenaId:A.ARENA_ID,stageId,runId:'run-'+i});
test('Arena starts with one ready encounter and a complete legal deck for each distinct rival',()=>{
 const p=A.emptyProgress();assert.deepEqual(A.OPPONENTS.map(o=>A.stageStatus(p,o.id)),['ready','locked','locked']);assert.equal(new Set(A.OPPONENTS.map(o=>o.faction)).size,3);
 for(const o of A.ALL_OPPONENTS){const deck=E.completeDeck(A.opponentDeck(content,o.id));E.validateDeck(deck,{size:4});assert.equal(E.factionOf(deck),o.faction);const s=E.createMatch({south:content.assaultPresets[0],north:deck,objective:'assault',deploymentMode:'paid',difficulty:o.difficulty,mapId:o.mapId});E.invariants(s);assert.equal(s.mapId,o.mapId);assert.ok([...s.players.N.characterIds,E.general(s,'N').characterId].includes(o.portrait),o.name+' portrait must belong to the rival roster');assert.equal(s.players.N.hand.length,5);assert.equal(s.players.N.hand.length+s.players.N.drawPile.length,14);}
});
test('A saved nine-rival path carries all records forward and unlocks six new rivals in order',()=>{
 const old=['fence-runners','bloomkeeper','wintermere','night-shift','burrow-gang','rift-garden','stash-guard','shatter-hunt','grand-circuit'];
 const record={wins:2,losses:1,draws:0,bestRounds:8,lastOutcome:'win'};
 let p=A.normalizeProgress({version:1,arenaId:'moonlit-garden',completed:old,records:{'grand-circuit':record},selectedDeckId:'assault_signal_chain',settledRuns:['old-run']});
 assert.deepEqual(p.completed,old);assert.deepEqual(p.records['grand-circuit'],record);
 assert.equal(A.summary(p).arenaCount,5);assert.equal(A.summary(p).totalRivals,15);
 assert.equal(A.summary(p).arenaIndex,3);assert.equal(A.summary(p).badges.length,3);
 assert.equal(new Set(A.ALL_OPPONENTS.map(o=>o.deckId)).size,15);
 assert.equal(A.settle(p,run('bellroot'),{winner:'S',rounds:10}).changed,false);
 for(const [i,o] of A.ALL_OPPONENTS.slice(9).entries()){
  assert.equal(A.summary(p).nextOpponent,o.id);assert.equal(A.stageStatus(p,o.id),'ready');
  assert.equal(o.mapId,i<3?'causeway':'narrows');
  const loss=A.settle(p,run(o.id,i+'-loss'),{winner:'N',rounds:8});
  assert.equal(A.summary(loss.progress).nextOpponent,o.id);
  const play=run(o.id,i),victory={winner:'S',rounds:9};
  p=A.settle(loss.progress,play,victory).progress;
  assert.equal(A.settle(p,play,victory).changed,false);
 }
 const summary=A.summary(p);
 assert.equal(summary.complete,true);assert.equal(summary.totalCleared,15);
 assert.equal(summary.badges.length,5);assert.equal(summary.nextOpponent,null);
 assert.equal(p.selectedDeckId,'assault_signal_chain');assert.deepEqual(p.records['grand-circuit'],record);
 assert.ok(p.settledRuns.includes('old-run'));
});
test('Only a win unlocks the next rival; losses and draws retain all earned clears',()=>{
 let p=A.emptyProgress();let r=A.settle(p,run(A.OPPONENTS[0].id),{winner:'N',rounds:8});assert.equal(r.progress.completed.length,0);assert.equal(r.progress.records[A.OPPONENTS[0].id].losses,1);
 r=A.settle(r.progress,run(A.OPPONENTS[0].id,2),{winner:null,rounds:32});assert.equal(r.progress.completed.length,0);assert.equal(r.progress.records[A.OPPONENTS[0].id].draws,1);
 r=A.settle(r.progress,run(A.OPPONENTS[0].id,3),{winner:'S',rounds:12});assert.equal(r.firstClear,true);assert.equal(A.stageStatus(r.progress,A.OPPONENTS[1].id),'ready');assert.equal(A.stageStatus(r.progress,A.OPPONENTS[2].id),'locked');
 const lost=A.settle(r.progress,run(A.OPPONENTS[1].id,4),{winner:'N',rounds:10});assert.deepEqual(lost.progress.completed,[A.OPPONENTS[0].id]);
});
test('Settling the same saved result twice does not duplicate rewards or records',()=>{
 const r=run(A.OPPONENTS[0].id),first=A.settle(A.emptyProgress(),r,{winner:'S',rounds:12});const again=A.settle(JSON.parse(JSON.stringify(first.progress)),r,{winner:'S',rounds:12});assert.equal(again.changed,false);assert.deepEqual(again.progress,first.progress);
 const replay=A.settle(first.progress,run(A.OPPONENTS[0].id,2),{winner:'S',rounds:9});assert.equal(replay.firstClear,false);assert.equal(replay.progress.records[A.OPPONENTS[0].id].wins,2);assert.equal(replay.progress.records[A.OPPONENTS[0].id].bestRounds,9);assert.equal(replay.progress.completed.length,1);
});
test('Three consecutive clears earn the first arena badge, open the next arena and survive serialization',()=>{
 let p=A.emptyProgress();A.OPPONENTS.forEach((o,i)=>{p=A.settle(p,run(o.id,i),{winner:'S',rounds:10+i}).progress;});const s=A.summary(JSON.parse(JSON.stringify(p)));assert.equal(s.complete,false);assert.deepEqual(s.badges,[A.ARENA.badge]);assert.equal(s.arenaIndex,1);assert.equal(s.cleared,0);assert.equal(s.nextOpponent,A.ARENAS[1].opponents[0].id);
});
test('Invalid and out-of-order records cannot skip rivals',()=>{
 assert.equal(A.settle(A.emptyProgress(),run(A.OPPONENTS[2].id),{winner:'S',rounds:1}).changed,false);
 assert.equal(A.settle(A.emptyProgress(),{...run(A.OPPONENTS[0].id),arenaId:'other'},{winner:'S',rounds:1}).changed,false);
 assert.equal(A.settle(A.emptyProgress(),run(A.OPPONENTS[0].id),{winner:'other',rounds:1}).changed,false);
 assert.deepEqual(A.normalizeProgress({version:1,arenaId:A.ARENA_ID,completed:[A.OPPONENTS[2].id]}).completed,[]);
 assert.deepEqual(A.normalizeProgress(null),A.emptyProgress());
 assert.deepEqual(A.normalizeProgress({version:1,arenaId:A.ARENA_ID,completed:{},records:[],settledRuns:'broken'}),A.emptyProgress());
});
test('Arena metadata follows real commands and exact replay without changing content or normal save keys',()=>{
 let s=E.createMatch({objective:'assault'});s.arenaRun=run(A.OPPONENTS[0].id);const initial=structuredClone(s);s=E.apply(s,{type:'end'});s=E.apply(s,{type:'concede'});E.invariants(s);assert.deepEqual(s.arenaRun,initial.arenaRun);let replay=initial;for(const action of s.history)replay=E.apply(replay,action);assert.deepEqual(replay,s);assert.equal(A.PROGRESS_KEY==='relay.match.v7'||A.MATCH_KEY==='relay.match.v7',false);
});
