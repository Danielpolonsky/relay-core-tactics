import assert from 'node:assert/strict';
import test from 'node:test';
import {app,engine,localMemory} from './progression-campaign-harness.mjs';
import {day,proof,rng} from './release-economy-fixture.mjs';
import {campaignView,campaignWinNote,firstChallengeFaction,initializeCampaign,TRACKS} from '../dist/progression/campaign.js';
import {releaseProgressionCatalog} from '../server/progression-catalog.mjs';
import {prepareAccountCollection,chooseStarter,campaignEncounter,afterVerifiedSettlement} from '../server/collection-lifecycle.mjs';
import {settleVerifiedReward} from '../server/chest-economy.mjs';
import {LIVE_REWARD_POLICY} from '../server/release-economy.mjs';
import {viewAchievements} from '../dist/progression/achievements.js';
import {applyCommand} from '../dist/progression/collection.js';

const c=releaseProgressionCatalog(),d={c,content:c.content,engine};
engine.configure(d.content);
const view=(p,t)=>campaignView(d,p).tracks.find(v=>v.faction===t.faction);
const saved=p=>initializeCampaign(d,JSON.parse(JSON.stringify(p)));
test('opening hints point to a ready authored encounter and leave all three trails playable',()=>{
 const first={robots:'frost-snow-patrol',aliens:'frost-snow-patrol',squirrels:'frost-snow-patrol',frost:'squirrels-stash-keepers'};
 assert.equal(firstChallengeFaction(null),null);
 assert.equal(firstChallengeFaction('unknown'),null);
 for(const track of TRACKS){
  const p=chooseStarter(d,prepareAccountCollection(d),track.faction);
  const before=structuredClone(p);
  const tracks=campaignView(d,p).tracks.filter(t=>!t.owned);
  assert.equal(tracks.length,3);
  const suggestion=tracks.find(t=>t.faction===firstChallengeFaction(track.faction));
  assert.equal(suggestion.opponents[0].id,first[track.faction]);
  for(const t of tracks){
   const [opening,followup]=t.opponents;
   assert.equal(opening.status,'ready');
   assert.equal(campaignEncounter(d,p,opening.id).difficulty,'very-easy');
   assert.throws(()=>campaignEncounter(d,p,followup.id),/preceding/);
  }
  assert.deepEqual(p,before);
 }
});
// Use the existing synthetic settlement fixture. The live path still requires
// the server's own replay and signed-in account before this step.
function win(p,t,id,n,{elapsed=120000,policy=LIVE_REWARD_POLICY}={}){
 const startedAt=day+n*135000;
 const deck=d.content.assaultPresets.find(deck=>deck.id===TRACKS.find(x=>x.faction===p.campaign.starterFaction).deckId);
 const playedCardIds=[...new Set([...deck.characters,...engine.personalCards(deck),...deck.commonCards])];
 const match=proof(p.campaign.starterFaction,{kind:'campaign',stageId:id,arenaId:null,
  playedCardIds,opponentAccount:null,opponentFaction:t.faction,startedAt,endedAt:startedAt+elapsed});
 const {profile,receipt}=settleVerifiedReward(c,p,match,policy,{rng:rng(123+n)});
 return afterVerifiedSettlement(d,profile,receipt,match);
}

test('every starter can finish Rival waters and claim its final 500 Gold exactly once',()=>{
 const final=p=>viewAchievements(c,p).find(f=>f.id==='rivals').tiers.at(-1);
 for(const starter of TRACKS){
  let p=chooseStarter(d,prepareAccountCollection(d),starter.faction);
  for(const track of TRACKS)for(const rival of track.opponents){
   if(track===starter&&!rival.mastery)continue;
   assert.equal(final(p).status,'locked');
   campaignEncounter(d,p,rival.id);
   p=saved(win(p,track,rival.id,p.campaign.clears.length+1).profile);
  }
  const goal=final(p);
  assert.equal(goal.status,'ready',starter.faction);
  assert.equal(goal.goal,10);
  const claim=profile=>applyCommand(c,profile,{type:'achievement',id:goal.id});
  const paid=saved(claim(p));
  assert.equal(paid.gold,p.gold+500);
  assert.throws(()=>claim(paid),/already claimed/);
  assert.throws(()=>claim({...p,achievements:['rivals:12']}),/already claimed/);
 }
});

test('a brief clear opens the next rival without spending the first qualifying reward',()=>{
 const p=chooseStarter(d,prepareAccountCollection(d),'robots'),t=TRACKS[1],id=t.opponents[0].id;
 const brief=win(p,t,id,1,{elapsed:LIVE_REWARD_POLICY.minimumElapsedMs-1});
 assert.equal(brief.receipt.reason,'insufficient-participation');
 assert.equal(brief.receipt.firstClear,false);
 assert.equal(brief.receipt.campaign.firstClear,true);
 assert.equal(view(brief.profile,t).opponents[1].status,'ready');
 assert.match(campaignWinNote(brief.receipt),/^Rival cleared.*No chest.*too short.*too little combat/);
 const earned=win(saved(brief.profile),t,id,2);
 assert.ok(earned.receipt.chestId);
 assert.equal(earned.receipt.campaign,undefined);
 assert.equal(campaignWinNote(earned.receipt),'');
 const repeat=win(saved(earned.profile),t,id,3);
 assert.equal(repeat.receipt.reason,'campaign-first-clear-only');
 assert.match(campaignWinNote(repeat.receipt),/already earned/i);
 assert.equal(repeat.receipt.chestId,null);
 assert.deepEqual(repeat.profile.campaign.clears,[id]);
});

test('a daily chest limit and a daily reward limit give distinct messages on deck unlock',()=>{
 const p=chooseStarter(d,prepareAccountCollection(d),'robots'),t=TRACKS[1];
 const one=win(p,t,t.opponents[0].id,1).profile;
 const second=options=>win(one,t,t.opponents[1].id,2,{policy:{...LIVE_REWARD_POLICY,...options}}).receipt;
 const capped=second({maxChestsPerDay:1});
 assert.equal(capped.eligible,true);
 assert.equal(capped.reason,null);
 assert.ok(capped.generalXP.xpGranted>0);
 assert.equal(campaignWinNote(capped),'Deck unlocked. Daily chest limit reached.');
 const limited=second({maxRewardedMatchesPerDay:1});
 assert.equal(limited.eligible,false);
 assert.equal(limited.generalXP.xpGranted,0);
 assert.equal(campaignWinNote(limited),'Deck unlocked. Daily battle reward limit reached.');
});

test('only recognized win receipts explain a missing chest, and only a campaign clear confirms progress',()=>{
 const win={kind:'campaign',result:'win',eligible:false,chestId:null,reason:'insufficient-participation'};
 assert.doesNotMatch(campaignWinNote({...win,firstClear:true}),/cleared|unlocked/i);
 for(const other of [null,{},...['loss','draw'].map(result=>({...win,result})),{...win,kind:'ranked-ai'},
  {...win,reason:'unknown'},{...win,reason:null},{...win,eligible:true},{...win,chestId:'earned'}])
  assert.equal(campaignWinNote(other),'');
});

for(const track of TRACKS)test(track.faction+' retains both unlock stages and earns one optional mastery reward',()=>{
 const [first,second,mastery]=track.opponents,starter=track.faction==='robots'?'aliens':'robots';
 const original=chooseStarter(d,prepareAccountCollection(d),starter);
 assert.equal(view(original,track).mastery.status,'locked');
 assert.throws(()=>campaignEncounter(d,original,mastery.id),/preceding/);
 const one=win(original,track,first.id,1).profile;
 assert.equal(view(one,track).owned,false);
 assert.equal(view(one,track).cleared,1);
 assert.throws(()=>campaignEncounter(d,one,mastery.id),/preceding/);
 const two=win(one,track,second.id,2);
 assert.equal(two.receipt.campaign.unlockedFaction,track.faction);
 // A v1 account saved before these optional stages had exactly these clears.
 const legacy=saved(two.profile),v=view(legacy,track);
 assert.deepEqual(legacy.campaign.clears,[first.id,second.id]);
 assert.deepEqual(legacy.items,two.profile.items);
 assert.equal(v.owned,true);
 assert.equal(v.total,2);
 assert.equal(v.cleared,2);
 assert.equal(v.mastery.status,'ready');
 const run=campaignEncounter(d,legacy,mastery.id);
 assert.equal(run.difficulty,'standard');
 assert.ok(['causeway','crosscut','narrows'].includes(run.mapId));
 assert.ok(run.deck.characters.includes(mastery.portrait));
 const result=win(legacy,track,mastery.id,3);
 assert.equal(result.receipt.eligible,true);
 assert.equal(result.receipt.campaign.firstClear,true);
 assert.equal(result.receipt.campaign.unlockedFaction,null);
 const cleared=saved(result.profile);
 assert.deepEqual(cleared.campaign.owned,[starter,track.faction]);
 assert.deepEqual(cleared.campaign.clears,[first.id,second.id,mastery.id]);
 assert.deepEqual(cleared.items,legacy.items);
 assert.equal(view(cleared,track).mastery.status,'cleared');
 assert.equal(view(cleared,track).cleared,2);
 assert.deepEqual(campaignEncounter(d,cleared,mastery.id),run);
 const replay=win(cleared,track,mastery.id,4);
 assert.equal(replay.receipt.eligible,false);
 assert.equal(replay.receipt.chestId,null);
 assert.equal(replay.receipt.generalXP.xpGranted,0);
 for(const key of ['campaign','items','stamps','generals','verifiedWins'])assert.deepEqual(replay.profile[key],cleared[key]);
});

test('starter mastery is available immediately, a concession keeps it ready, and other factions stay locked',async()=>{
 const db=localMemory(),a=await app(db);
 const [robots,aliens]=TRACKS,id=robots.opponents[2].id;
 await assert.rejects(a.startCampaign(id),/starter/);
 await a.chooseCampaignStarter('robots');
 await assert.rejects(a.startCampaign(aliens.opponents[2].id),/preceding/);
 const run=await a.startCampaign(id);
 assert.equal(run.initial.difficulty,'standard');
 assert.equal(run.initial.players.N.faction,'robots');
 const loss=await a.campaignTurn(run.runId,{type:'concede'});
 assert.equal(loss.result.won,false);
 const b=await app(db);
 assert.deepEqual(b.snapshot().campaign.clears,[]);
 assert.equal(b.campaign().tracks[0].mastery.status,'ready');
 assert.equal(b.campaign().tracks[1].mastery.status,'locked');
 const starter=chooseStarter(d,prepareAccountCollection(d),'robots');
 assert.equal(campaignEncounter(d,starter,id).stageId,id);
 const complete=saved(win(starter,robots,id,5).profile);
 assert.deepEqual(complete.campaign.owned,['robots']);
 assert.deepEqual(complete.campaign.clears,[id]);
 assert.equal(view(complete,robots).mastery.status,'cleared');
});
