import test from 'node:test';
import assert from 'node:assert/strict';
import {app,localMemory,content,engine as E} from './progression-campaign-harness.mjs';
import {freezeVerifiedLegacyDecks,sealLegacyDeckSnapshot} from '../dist/progression/ownership.js';
import {TRACKS} from '../dist/progression/campaign.js';
const starter=f=>E.completeDeck(content.assaultPresets.find(d=>d.id===TRACKS.find(t=>t.faction===f).deckId));
const full=id=>E.completeDeck(content.assaultPresets.find(d=>d.id===id));
for(const track of TRACKS)test('fresh '+track.faction+': only actual collection in earned play; practice never unlocks or settles',async()=>{
 const a=await app(localMemory()),d=starter(track.faction),pre=a.ownershipPolicy();
 assert.equal(pre.defaultDeck(),null);assert.equal(pre.canPlay(undefined),false);assert.equal(pre.canPlay(d),false);
 assert.equal(pre.canPlay(d,{practice:true}),true);
 assert.throws(()=>a.createTrainingMatch({south:d},{train:true,runId:'locked'}),/unavailable/);
 await a.chooseCampaignStarter(track.faction);
 const policy=a.ownershipPolicy();assert.equal(policy.canUseFaction(track.faction),true);
 assert.deepEqual(policy.defaultDeck('assault').characters,d.characters);
 assert.equal(policy.canPlay(d,{objective:'assault'}),true);
 assert.equal(policy.canBuild(d.characters[0]),true);assert.equal(policy.canResearch(d.characters[0]),true);
 for(const t of TRACKS.filter(x=>x!==track)){
  const rival=starter(t.faction);assert.equal(policy.canUseFaction(t.faction),false);
  assert.equal(policy.canPlay(rival),false);assert.equal(policy.canPlay(rival,{practice:true}),true);
  assert.equal(policy.canBuild(rival.characters[0]),false);assert.equal(policy.canResearch(rival.characters[0]),true);
 }
 const heist=policy.defaultDeck('heist');
 // The new faction orders also cover Frost's previously missing eleventh shared slot.
 assert.equal(policy.canPlay(heist,{objective:'heist'}),true);
 assert.ok(heist.commonCards.every(id=>policy.canBuild(id)));
 assert.doesNotThrow(()=>a.createTrainingMatch({objective:'heist',south:heist},{train:true,runId:'heist'}));
 const bad={...d,commonCards:d.commonCards.slice(1)};
 assert.equal(policy.canPlay(bad),false);assert.throws(()=>a.createTrainingMatch({south:bad},{train:true,runId:'bad'}),/unavailable/);
 const rival=starter(TRACKS.find(t=>t!==track).faction),before=a.snapshot();
 const baseline=a.createTrainingMatch({south:rival,objective:'assault'});
 assert.equal(baseline.collectionRules,undefined);assert.equal(baseline.cabinetRun,undefined);
 await assert.rejects(a.finish({initial:baseline,log:[{type:'concede'}]}),/No progression run/);
 assert.deepEqual(a.snapshot(),before);
 const actual=a.createTrainingMatch({south:d,north:rival},{train:true,runId:'owned'});
 assert.deepEqual(actual.players.S.characterIds,d.characters);assert.deepEqual(actual.players.N.characterIds,rival.characters);E.invariants(actual);
});
test('authenticated pre-import exact grandfather, immutable seal, no guest leakage or recipe-clone bypass',async()=>{
 const db=localMemory(),old=full('assault_circuit_foundry'),newer=starter('aliens'),remote={username:'Existing',decks:[old]};
 const a=await app(db,'acct:existing',{verifiedAccountProfile:remote}),p=a.snapshot(),o=a.ownershipPolicy();
 assert.equal(p.campaign.owned.length,0);assert.equal(o.canPlay(old),true);assert.equal(o.explain(old).reason,'legacy-exact');assert.equal(o.canUseFaction('robots'),false);
 assert.deepEqual(p.legacyDeckSnapshot.decks.map(d=>d.id),[old.id]);assert.equal(o.canBuild(old.characters[0]),false);
 assert.deepEqual(o.defaultDeck('assault').characters,old.characters);
 assert.equal(o.canPlay({...old,name:'Renamed'}),true);
 const copied={...old,id:'clone'};assert.equal(o.canPlay(copied),false);
 assert.equal(o.canPlay({...old,characters:[...old.characters].reverse()}),false);
 assert.equal(o.canPlay({...old,commonCards:[...old.commonCards].reverse()}),false);
 for(const v of Object.values(p.items)){assert.equal(v.level,1);assert.equal(v.copies,0);}
 assert.doesNotThrow(()=>a.createTrainingMatch({south:old},{train:true,runId:'historical'}));
 assert.throws(()=>a.createTrainingMatch({south:copied},{train:true,runId:'clone'}),/unavailable/);
 remote.decks.push(newer);
 const reopen=await app(db,'acct:existing',{verifiedAccountProfile:remote});
 assert.deepEqual(reopen.snapshot().items,p.items);assert.deepEqual(reopen.snapshot().legacyDeckSnapshot,p.legacyDeckSnapshot);
 assert.equal(reopen.ownershipPolicy().canPlay(newer),false);await assert.rejects(app(db,'acct:other',{verifiedAccountProfile:remote}),/Verify/);
 const separate=await app(db,'acct:other',{savedDecks:[old]});
 assert.deepEqual(separate.snapshot().items,{});assert.equal(separate.ownershipPolicy().canPlay(old),false);
 const guest=await app(db,'guest',{savedDecks:[old]});assert.equal(guest.ownershipPolicy().canPlay(old),false);
 assert.equal(guest.ownershipPolicy().canPlay(old,{practice:true}),true);assert.deepEqual(guest.snapshot().items,{});
});
test('invalid legacy owners and partial decks cannot be completed into free inventory',async()=>{
 const db=localMemory(),d=starter('robots'),wrong={...d,id:'wrong',commonCards:['cmd_guard']};
 const good=freezeVerifiedLegacyDecks({owner:'acct:valid',profile:{username:'Valid',decks:[wrong,d,d]},engine:E});
 assert.deepEqual(good.decks.map(x=>x.id),[d.id]);
 const frozen=sealLegacyDeckSnapshot({}, {owner:'acct:valid',engine:E,snapshot:good,firstOpen:true});
 assert.throws(()=>sealLegacyDeckSnapshot(frozen,{owner:'acct:somebody',engine:E}),/another collection/);
 const a=await app(db,'acct:partial',{verifiedAccountProfile:{username:'partial',decks:[wrong]}});
 assert.deepEqual(a.snapshot().items,{});
 const fake={version:1,owner:'guest',source:good.source,decks:[d]};
 const g=await app(db,'guest',{legacyDeckSnapshot:fake});assert.deepEqual(g.snapshot().items,{});
});
test('device training adds copies to owned cards only; an earlier saved choice still unlocks its card once',async()=>{
 const db=localMemory(),a=await app(db,'acct:earned'),b=await app(db,'acct:other');
 await a.chooseCampaignStarter('robots');await b.chooseCampaignStarter('robots');
 const d=starter('robots'),before=a.ownershipPolicy();assert.equal(before.canBuild('architect'),false);assert.equal(before.canBuild('build_arc_turret'),false);
 await a.dispatch({type:'track',id:'patch'});
 await assert.rejects(a.dispatch({type:'track',id:'architect'}),/Unlock this card/);
 await assert.rejects(a.dispatch({type:'track',id:'build_arc_turret'}),/Unlock this card/);
 await assert.rejects(a.dispatch({type:'claim',grantId:'fake',choiceId:'architect'}),/already claimed/);
 // Real legal Jab endings from deterministic one-HP tactical test scenarios, no fabricated win flag.
 function win(id){
  const initial=a.createTrainingMatch({south:d,north:starter('aliens')},{train:true,runId:id});
  const rival=E.general(initial,'N');rival.health=1;
  initial.units['S:ram'].position=E.cells(initial).find(p=>E.free(initial,p)&&E.dist(p,rival.position)===1);
  const command={type:'basic',action:'jab',actorId:'S:ram',targetId:rival.id};
  const end=E.apply(initial,command);assert.equal(end.phase,'ended');assert.equal(end.winner,'S');return {initial,log:[command]};
 }
 const r1=win('earned-1');await assert.rejects(b.finish(r1),/different collection/);
 await a.finish(r1);await a.finish(r1);assert.equal(a.snapshot().verifiedWins,1);
 await a.finish(win('earned-2'));const offered=a.rewardChoices().flatMap(x=>x.choices);assert.ok(offered.length);
 assert.ok(offered.every(x=>a.snapshot().items[x.id]),'new training never offers an undiscovered card');
 assert.equal(a.ownershipPolicy().canBuild('architect'),false);
 // Choices earned under the earlier rules keep their original promise.
 const reward={grantId:'older-choice'},saved=db.data.get('v1:acct:earned');
 for(const [grantId,id] of [['older-choice','architect'],['older-order','build_arc_turret']])saved.pending[grantId]={grantId,choices:[{id,count:1}]};
 db.data.set('v1:acct:earned',saved);await a.refresh();
 await a.dispatch({type:'claim',grantId:reward.grantId,choiceId:'architect'});
 assert.equal(a.ownershipPolicy().canBuild('architect'),true);
 for(const id of E.CH.architect.signatureCardIds)assert.ok(a.snapshot().items[id]);
 await assert.rejects(a.dispatch({type:'claim',grantId:reward.grantId,choiceId:'architect'}),/already claimed/);
 await a.finish(win('earned-3'));
 await a.dispatch({type:'claim',grantId:'older-order',choiceId:'build_arc_turret'});
 const withBuilding={...d,commonCards:[...d.commonCards]};withBuilding.commonCards[0]='build_arc_turret';
 assert.equal(a.ownershipPolicy().canBuild('build_arc_turret'),true);
 assert.equal(a.ownershipPolicy().canPlay(withBuilding),true);assert.equal(a.snapshot().tracked,'patch');
 assert.equal(b.ownershipPolicy().canBuild('build_arc_turret'),false);
 const initial=a.createTrainingMatch({south:withBuilding},{train:true,runId:'with-earned'});
 assert.ok(Object.values(initial.cardInstances).some(x=>x.owner==='S'&&x.definitionId==='build_arc_turret'));
});
