import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {app,c,content,engine as E,localMemory} from './progression-campaign-harness.mjs';
import {newCollection,grandfatherDecks} from '../dist/progression/collection.js';import {TRACKS,factionKit} from '../dist/progression/campaign.js';
const starter=f=>E.completeDeck(content.assaultPresets.find(d=>d.id===f.deckId));
const crew=(t)=>starter(t).characters;
const owned=(a)=>a.campaign().tracks.filter(t=>t.owned).map(t=>t.faction);
for(const track of TRACKS)test('new '+track.faction+' player owns six crew, their signatures, two faction orders and the starter basics; other chapters available in any order',async()=>{
 const db=localMemory(),a=await app(db);assert.deepEqual(owned(a),[]);assert.ok(a.campaign().needsStarter);assert.deepEqual(a.snapshot().items,{});
 assert.equal(a.campaign().tracks.length,4);await assert.rejects(a.startCampaign(track.opponents[0].id),/starter/);await assert.rejects(a.chooseCampaignStarter('neutral'),/Unknown/);
 await a.chooseCampaignStarter(track.faction);assert.deepEqual(owned(a),[track.faction]);const d=starter(track);
 const {crew,orders}=factionKit(content,track.faction),ids=Object.keys(a.snapshot().items);
 assert.equal(ids.filter(id=>c.byId[id].kind==='crew').length,6);
 assert.equal(ids.filter(id=>E.CA[id]?.kind==='common'&&E.CA[id].faction===track.faction).length,2);
 assert.deepEqual(ids.sort(),[...new Set([...crew,...orders,...d.commonCards,...crew.flatMap(id=>E.CH[id].signatureCardIds)])].sort());const before=a.snapshot();
 await a.chooseCampaignStarter(track.faction);assert.deepEqual(a.snapshot(),before);await assert.rejects(a.chooseCampaignStarter(TRACKS.find(t=>t!==track).faction),/already/);
 const other=(await app(db)).campaign();assert.equal(other.starterFaction,track.faction);
 assert.deepEqual(other.tracks.map(t=>t.opponents.map(o=>o.status)),TRACKS.map(t=>t===track?['owned','owned']:['ready','locked']));
});
test('legacy: preserve holdings, duplicates, levels, selected research, Arena records and all four previously granted starter decks',async()=>{
 const db=localMemory();const p=newCollection(c,{starters:grandfatherDecks(c,TRACKS.map(starter))});Object.assign(p.items.patch,{level:3,copies:2});p.tracked='patch';p.verifiedWins=5;p.stamps=1;p.stageClears=['fence-runners'];db.data.set('v1:old',structuredClone(p));
 const a=await app(db,'old');assert.deepEqual(owned(a),TRACKS.map(t=>t.faction));const {campaign,legacyDeckSnapshot,...rest}=a.snapshot();assert.deepEqual(rest,p);assert.deepEqual(legacyDeckSnapshot.decks,[]);assert.equal(campaign.starterFaction,null);assert.deepEqual(campaign.clears,[]);
 await assert.rejects(a.chooseCampaignStarter('robots'),/already/);await a.refresh();assert.deepEqual(a.snapshot().items,p.items);
});
test('scoped verified historical deck import never credits another account; never imports additional decks after cabinet initialized',async()=>{
 const db=localMemory(),known=starter(TRACKS[0]);await assert.rejects(app(db,'acct:player1',{verifiedAccountProfile:{username:'player2',decks:[known]}}),/Verify/);
 const a=await app(db,'acct:player1',{savedDecks:[known]});assert.ok(a.campaign().needsStarter);
 const b=await app(db,'acct:player2',{verifiedAccountProfile:{username:'player2',decks:[known]}});assert.deepEqual(owned(b),['robots']);
 const retry=await app(db,'acct:player1',{verifiedAccountProfile:{username:'player1',decks:[known]}});assert.deepEqual(retry.snapshot().items,{});
});
test('concurrent tabs: one starter, one match, only current seat can move; closing/reopening resumes a saved board and cannot duplicate a move',async()=>{
 const db=localMemory(),a=await app(db,'p1'),b=await app(db,'p1'),outsider=await app(db,'p2');
 const picks=await Promise.allSettled([a.chooseCampaignStarter('robots'),b.chooseCampaignStarter('frost')]);assert.deepEqual(picks.map(x=>x.status),['fulfilled','rejected']);
 await b.refresh();assert.deepEqual(owned(b),['robots']);const target=TRACKS[1],id=target.opponents[0].id;await assert.rejects(a.startCampaign(target.opponents[1].id),/preceding/);
 await assert.rejects(a.startCampaign(id,{south:starter(target)}),/unlocked/);const run=await a.startCampaign(id);await b.refresh();
 assert.equal(run.initial.players.N.faction,target.faction);assert.equal(run.initial.difficulty,'very-easy');assert.deepEqual(run.initial.players.N.characterIds,content.assaultPresets.find(v=>v.id===target.opponents[0].deckId).characters);
 await assert.rejects(outsider.campaignTurn(run.runId,{type:'end'}),/active/);await assert.rejects(a.startCampaign(id),/active/);
 await assert.rejects(a.finish({initial:run.initial,log:[]}),/Campaign/);
 await assert.rejects(a.campaignTurn(run.runId,{type:'concede',team:'N'}),/own seat/);
 const both=await Promise.allSettled([a.campaignTurn(run.runId,{type:'end'}),b.campaignTurn(run.runId,{type:'end'})]);assert.equal(both.filter(x=>x.status==='fulfilled').length,1);
 const reopened=await app(db,'p1'),at=reopened.resumeCampaign();assert.equal(at.state.nextCommandSequence,1);assert.equal(at.state.activeTeam,'N');
 await assert.rejects(reopened.campaignTurn(run.runId,{type:'end'}),/AI/);const n=await reopened.campaignTurn(run.runId);assert.equal(n.state.nextCommandSequence,2);assert.ok(n.state.history[1]);E.invariants(n.state);
 await reopened.abandonCampaign(run.runId);assert.equal(reopened.resumeCampaign(),null);assert.equal(reopened.snapshot().stamps,0);assert.deepEqual(reopened.snapshot().campaign.clears,[]);assert.deepEqual(owned(outsider),[]);
 const retry=await reopened.startCampaign(id);const loss=await reopened.campaignTurn(retry.runId,{type:'concede'});assert.equal(loss.result.won,false);assert.equal(reopened.snapshot().generals.mechanarch.xp,0);assert.deepEqual(owned(reopened),['robots']);
});
const fixtures=JSON.parse(readFileSync(new URL('./ultimate-campaign-wins.json',import.meta.url)));
const originalBloom=content.assaultPresets.find(d=>d.id==='assault_aliens_easy');
async function victory(a,proof,expectFirst=true){const run=await a.startCampaign(proof.opponentId,proof.starter==='aliens'?{south:originalBloom}:{});let result,idx=0,state=run.initial;
 for(let n=0;n<600&&state.phase!=='ended';n++){const cmd=state.activeTeam==='S'?proof.commands[idx++]:undefined;result=await a.campaignTurn(run.runId,cmd);state=result.state;}
 assert.equal(idx,proof.commands.length);assert.equal(state.phase,'ended');assert.equal(state.resultReason,'generalDefeated');assert.equal(state.winner,'S');assert.equal(result.result.firstClear,expectFirst);assert.deepEqual(state.history.reduce((s,cmd)=>E.apply(s,cmd),run.initial),state);E.invariants(state);return {run,result};}
for(const proofs of fixtures)test('both real authored wins qualify against '+proofs[0].opponentId.split('-')[0]+'; a repeated first win is never a second rival',async()=>{
 const db=localMemory(),owner='campaign-replay';
 // These recorded orders depend on the original draw pile, including Swap.
 // Start with an actual legacy collection and replay that same legal recipe.
 if(proofs[0].starter==='aliens')db.data.set('v1:'+owner,newCollection(c,{starters:grandfatherDecks(c,[originalBloom])}));
 let a=await app(db,owner);
 if(proofs[0].starter!=='aliens')await a.chooseCampaignStarter(proofs[0].starter);
 const rival=proofs[0].opponentId.split('-')[0],baseline=Object.keys(a.snapshot().items);
 const first=await victory(a,proofs[0]);assert.equal(first.result.result.unlockedFaction,null);assert.deepEqual(Object.keys(a.snapshot().items),baseline);
 a=await app(db,owner);const after=a.snapshot();assert.ok(!owned(a).includes(rival));
 if(rival==='squirrels'){await victory(a,proofs[0],false);assert.equal(a.snapshot().verifiedWins,after.verifiedWins);assert.deepEqual(a.snapshot().generals,after.generals);assert.equal(a.snapshot().stamps,after.stamps);assert.deepEqual(a.snapshot().items,after.items);assert.deepEqual(a.snapshot().campaign.clears,after.campaign.clears);}
 const second=await victory(a,proofs[1]);assert.equal(second.result.result.unlockedFaction,rival);await assert.rejects(a.campaignTurn(second.run.runId,{type:'end'}),/active/);
 a=await app(db,owner);assert.ok(owned(a).includes(rival));assert.deepEqual(a.snapshot().stageClears,[]);assert.deepEqual(a.snapshot().campaign.clears,proofs.map(p=>p.opponentId));
 for(const id of crew(TRACKS.find(f=>f.faction===rival)))assert.ok(a.snapshot().items[id]);for(const id of baseline)assert.equal(a.snapshot().items[id].copies,after.items[id].copies);
 const untouched=await app(db,'unrelated');assert.deepEqual(owned(untouched),[]);
});

// Original recorded inputs remain valid when a pre-update game resumes.
import {createBot} from '../dist/bot.js';
test('a saved campaign keeps its original rule set and orders after the upgrade',async()=>{
 const [proof]=JSON.parse(readFileSync(new URL('./progression-campaign-wins.json',import.meta.url)))[0]
 const a=await app(localMemory(),'campaign-replay');await a.chooseCampaignStarter(proof.starter)
 const {initial}=await a.startCampaign(proof.opponentId)
 delete initial.ultimates
 let s=initial,i=0
 const bot=createBot()
 for(let j=0;s.phase!=='ended'&&j<500;j++){
  s=E.apply(s,s.activeTeam==='N'?bot(s):proof.commands[i++])
  assert.equal(s.ultimates,undefined)
 }
 assert.equal(s.winner,'S');assert.equal(i,proof.commands.length)
})
