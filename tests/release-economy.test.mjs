import test from 'node:test';
import assert from 'node:assert/strict';
import {grantMissing,applyCommand,viewItem} from '../dist/progression/collection.js';
import {composeMatch} from '../dist/progression/match.js';
import {validateRewardPolicy,validateChestLedger,projectChestInventory,claimArenaMilestone,enterRankedArena} from '../server/chest-economy.mjs';
import {LIVE_REWARD_POLICY,RANKED_ARENAS,RANKED_ARENA_CAPS,newRankedProgress,validateRankedProgress,rankedArenaForProfile,rankMatchArena,projectArenaView,rewardCardAvailable,rankedTrophyDelta} from '../server/release-economy.mjs';
import {catalog,content,launchFixture,factions,deck,played,starter,day,proof,settle,open,zero,high,rng} from './release-economy-fixture.mjs';

test('Launch configuration is immutable, matches existing price and research economy, and does not bypass release catalog gate',()=>{
 assert(Object.isFrozen(LIVE_REWARD_POLICY.drops.weights));assert.equal(Object.values(LIVE_REWARD_POLICY.drops.weights).reduce((x,y)=>x+y,0),100);
 assert.throws(()=>validateRewardPolicy(LIVE_REWARD_POLICY,catalog),/release-checked/);
 assert.equal(catalog.rules.maxLevel,15);assert.deepEqual(catalog.rules.costs.common.slice(0,5),[2,3,4,5,6]);
 assert.equal(catalog.rules.generalXPThresholds.at(-1),880);assert.equal(catalog.rules.generalXPWin,12);assert.equal(catalog.rules.generalXPLoss,8);
 assert.deepEqual([catalog.rules.stampCost,catalog.rules.stampWin,catalog.rules.stampLoss],[3,2,1]);
 assert.equal(LIVE_REWARD_POLICY.maxUnopened,null);assert(!LIVE_REWARD_POLICY.rewardModes.includes('friend'));
 assert(RANKED_ARENAS.every((a,i,l)=>!i||a.threshold>l[i-1].threshold&&a.cap<=catalog.rules.maxLevel&&
  (a.cap>l[i-1].cap||a.cap===l[i-1].cap&&a.cap===catalog.rules.maxLevel)));
 assert.deepEqual(RANKED_ARENAS.map(x=>[x.threshold,x.cap]),[[0,4],[500,6],[1200,10],[2400,15],[4200,15]]);
});
for(const f of factions)test('Live-balance starter '+f+': first slot always played deck, every other draw compatible, real counts and no hidden cards',()=>{
 let p=starter(f);const random=rng(f.charCodeAt(0)*1234);
 for(let i=0;i<12;i++){
  const q=proof(f,{opponentAccount:'rival'+i,endedAt:day+i*120000,startedAt:day+i*120000-90000}),x=settle(p,q,launchFixture,random);
  assert(x.receipt.eligible);const chest=x.profile.chestLedger.chests[x.receipt.chestId],drops=chest.sealedDrops;
  assert.equal(drops.length,3);assert.equal(new Set(drops.map(d=>d.id)).size,3);
  assert(played(f).includes(drops[0].id));
  for(const d of drops){const row=catalog.byId[d.id];assert([f,'neutral'].includes(row.faction));assert(!row.ownerId||x.profile.items[row.ownerId]);assert(rewardCardAvailable(catalog,p,d.id));
   const [lo,hi]=LIVE_REWARD_POLICY.drops.copies[row.rarity];assert(d.count>=lo&&d.count<=hi);}
  assert.equal(projectChestInventory(x.profile,catalog).chests.find(c=>c.id===chest.id).sealedDrops,undefined);
  assert.equal(settle(x.profile,q).profile,x.profile);const t=open(x.profile,chest.id,q.endedAt+1);
  assert.deepEqual(t.receipt.cards.map(d=>[d.id,d.count]),drops.map(d=>[d.id,d.count]));
  assert.equal(open(t.profile,chest.id,q.endedAt+1).profile,t.profile);p=t.profile;
 }
 assert.equal(p.ranked.trophies,360);assert.equal(p.generals[content.generals.find(x=>x.faction===f).id].xp,144);
});
test('Invalid/forged absent deck, too short match, idling and opponent nonparticipation fail closed for rank credit/chest',()=>{
 const p=starter('robots');for(const over of [{playedCardIds:null},{playedCardIds:['eclipse']},{playedCardIds:['non-existent']}])assert.throws(()=>settle(p,proof('robots',over)),/played deck/i);
 for(const over of [{completedPlayerTurns:1},{participationActions:1},{opponentParticipationActions:0},{contested:false},{opponentContested:false},{startedAt:day-1000}]){
  const x=settle(p,proof('robots',over));assert.equal(x.receipt.eligible,false);assert.equal(x.receipt.chestId,null);assert.equal(x.receipt.ranked.change,0);assert.equal(x.profile.ranked.trophies,0);}
 assert.equal(p.ranked,undefined);
});
test('Trophies derive only from authenticated settled ranked result; conquest, late concession win, loss and draw',()=>{
 let p=starter('robots');
 for(let i=0;i<3;i++){const q=proof('robots',{opponentAccount:'rival'+i}),t=settle(p,q);assert.equal(t.receipt.ranked.change,30);assert.equal(settle(t.profile,q).profile,t.profile);p=t.profile;}
 let x=settle(p,proof('robots',{opponentAccount:'rivalx',resultReason:'concession'}));assert.equal(x.receipt.eligible,true);assert(x.receipt.chestId);assert.equal(x.receipt.ranked.change,30);
 x=settle(x.profile,proof('robots',{opponentAccount:'rivalx',winner:'N',resultReason:'concession',completedPlayerTurns:0,participationActions:0,contested:false}));assert.equal(x.receipt.eligible,false);assert.equal(x.receipt.ranked.change,-12);assert.equal(x.receipt.chestId,null);
 x=settle(x.profile,proof('robots',{opponentAccount:'rivaly',winner:null}));assert.equal(x.receipt.ranked.change,0);assert.equal(x.receipt.generalXP.xpGranted,8);assert.equal(x.receipt.chestId,null);
 x=settle(x.profile,proof('robots',{kind:'solo',opponentAccount:null,opponentContested:false}));assert.equal(x.receipt.ranked,undefined);assert.equal(x.profile.ranked.trophies,108);assert(x.receipt.chestId);
});
test('Same opponent cannot award rank credit after 3 wins/day; recovery idempotent and UTC new day resets allowance',()=>{
 let p=starter('robots');
 const outcomes=[];
 for(let i=0;i<4;i++){const x=settle(p,proof());p=x.profile;outcomes.push([x.receipt.eligible,x.receipt.ranked.change]);}
 assert.deepEqual(outcomes,[[true,30],[true,30],[true,30],[false,0]]);assert.equal(p.ranked.pairWins['2026-12-23:opponent'],3);
 const t=settle(p,proof('robots',{startedAt:day+86400000-120000,endedAt:day+86400000}));assert.equal(t.receipt.ranked.change,30);
});
test('Reward caps never remove already-entitled chests; ranked gain independent of daily XP/chest cap',()=>{
 let p=starter('robots');const policy={...launchFixture,maxRewardedMatchesPerDay:2,maxChestsPerDay:1};
 let a=settle(p,proof('robots',{opponentAccount:'one'}),policy);p=a.profile;assert(a.receipt.chestId);
 a=settle(p,proof('robots',{opponentAccount:'two'}),policy);p=a.profile;assert(a.receipt.eligible);assert.equal(a.receipt.chestReason,'daily-chest-cap');
 a=settle(p,proof('robots',{opponentAccount:'three'}),policy);p=a.profile;assert(!a.receipt.eligible);assert.equal(a.receipt.ranked.change,30);
 assert.equal(Object.keys(p.chestLedger.chests).length,1);assert.equal(p.ranked.trophies,90);
 assert(open(p,Object.keys(p.chestLedger.chests)[0]).receipt.cards.length===3);
});
test('Pin existing owned or arena-available crew; preserve unspent points when switch/unpin; locked future rarity earns no new points',()=>{
 let p=starter('robots');const epic=catalog.playable.find(id=>catalog.byId[id].kind==='crew'&&catalog.byId[id].rarity==='epic');
 assert(!rewardCardAvailable(catalog,p,epic));p=applyCommand(catalog,p,{type:'track',id:epic});const locked=settle(p,proof());assert.equal(locked.profile.stamps,0);assert.equal(locked.receipt.research.pointsEarned,0);
 p=applyCommand(catalog,p,{type:'track',id:'wisp'});p.stamps=1;
 let a=settle(p,proof());assert.equal(a.receipt.research.rewards[0].id,'wisp');assert.equal(a.receipt.research.rewards[0].count,6);assert.equal(a.profile.items.wisp.copies,5);assert.equal(a.profile.stamps,0);
 assert(!a.profile.campaign.owned.includes('aliens'));assert.equal(a.profile.items[catalog.byId.wisp.signatureIds[0]].level,1);
 a.profile.stamps=2;a.profile=applyCommand(catalog,a.profile,{type:'track',id:null});const b=settle(a.profile,proof('robots',{winner:'N'}));assert.equal(b.profile.stamps,2);assert.equal(b.receipt.research.pointsEarned,0);
});
test('Arena progression from actual server-shaped rank settlements expands pool, preserves floor, claims real milestones/chests once and never fabricates matches',()=>{
 let p=starter('robots');assert.equal(projectArenaView(p,catalog).current.id,'lily-pool');assert.equal(projectArenaView(p,catalog).pendingUnlock,null);
 assert.throws(()=>claimArenaMilestone(catalog,p,'lily-pool-pouch'),/trophies/);assert.throws(()=>enterRankedArena(catalog,p,'rank-entry:mushroom-grotto'),/not earned/);
 for(let i=0;i<17;i++){const x=settle(p,proof('robots',{opponentAccount:'rival'+i}));p=x.profile;}
 assert.equal(p.ranked.trophies,510);const v=projectArenaView(p,catalog);assert(v.milestones.every(m=>m.status==='claimable'));assert.equal(v.pendingUnlock.id,'rank-entry:mushroom-grotto');
 assert(v.pendingUnlock.cards.length>0&&v.pendingUnlock.cards.every(id=>catalog.byId[id].rarity==='epic'&&!p.items[id]));
 const pouch=claimArenaMilestone(catalog,p,'lily-pool-pouch',{now:day+3});p=pouch.profile;assert.equal(p.wildcards.robots,12);assert.equal(claimArenaMilestone(catalog,p,'lily-pool-pouch',{now:day+4}).profile,p);
 // Falls below threshold while the earned unlock is still pending. Entry
 // never requires another win or loses previously earned rewards.
 p=settle(p,proof('robots',{opponentAccount:'rivalx',winner:'N',resultReason:'concession'})).profile;assert.equal(p.ranked.trophies,498);
 assert.equal(projectArenaView(p,catalog).pendingUnlock.id,'rank-entry:mushroom-grotto');
 const entriesBefore=Object.keys(p.chestLedger.settled).length,x=enterRankedArena(catalog,p,v.pendingUnlock.id,{now:day+10,rng:zero});p=x.profile;
 assert.equal(p.ranked.trophies,500);assert.equal(p.ranked.enteredArenaId,'mushroom-grotto');assert.deepEqual(x.receipt.autoClaims.map(c=>c.kind),['crystals','chest']);
 assert.equal(p.wildcards.robots,36);assert.equal(Object.keys(p.chestLedger.settled).length,entriesBefore);assert.equal(enterRankedArena(catalog,p,v.pendingUnlock.id,{now:day+20}).profile,p);
 const chest=x.receipt.autoClaims.at(-1).chestId,chestView=projectChestInventory(p,catalog).chests.find(c=>c.id===chest);
 assert.equal(chestView.sourceKind,'arena-milestone');assert.equal(chestView.experience.xpGranted,0);const y=open(p,chest,day+11);assert.equal(y.receipt.cards.length,3);assert.deepEqual(y.profile.generals,p.generals);assert.equal(open(y.profile,chest,day+20).profile,y.profile);
 p=settle(y.profile,proof('robots',{opponentAccount:'rivalz',winner:'N',resultReason:'concession'})).profile;assert.equal(p.ranked.trophies,500);
 assert(v.pendingUnlock.cards.every(id=>rewardCardAvailable(catalog,p,id)));assert.equal(projectArenaView(p,catalog).current.id,'mushroom-grotto');
 assert.throws(()=>enterRankedArena(catalog,p,'rank-entry:old-oak'),/not earned/);
});
test('Cross-arena cap is symmetric, higher cap and friend mode do not mutate ranked collection',()=>{
 for(const a of RANKED_ARENAS)for(const b of RANKED_ARENAS){
  const arena=rankMatchArena(a.id,b.id);
  assert.equal(arena.cap,Math.min(a.cap,b.cap));
  assert.equal(arena.threshold,Math.min(a.threshold,b.threshold));
  assert.equal(arena.id,rankMatchArena(b.id,a.id).id);
 }
 for(const kind of ['ranked','ranked-ai']){
  const loss={kind,result:'loss',arenaId:'beacon-sound',eligible:true};
  assert.equal(rankedTrophyDelta({...loss,trophies:4205}),-5);
  assert.equal(rankedTrophyDelta({...loss,trophies:4200}),0);
 }
 const south=deck('robots'),north=deck('aliens');south.generalId='mechanarch';north.generalId='matriarch';
 const p=starter('robots'),q=starter('aliens');p.items.patch.level=15;q.items.vesper.level=15;
 const rank=composeMatch(catalog,{kind:'ranked',arenaId:rankMatchArena('lily-pool','old-oak').id,arenaCaps:RANKED_ARENA_CAPS,south,north,profiles:{S:p,N:q}});
 assert.equal(rank.cap,4);assert.equal(rank.teams.S.patch.level,4);assert.equal(rank.teams.N.vesper.level,4);
 const before=structuredClone(p),friend=composeMatch(catalog,{kind:'friend-collection',south,north,profiles:{S:p,N:q}});assert.equal(friend.teams.S.patch.level,15);
 assert.deepEqual(p,before);assert.equal(rankedTrophyDelta({result:'loss',arenaId:'mushroom-grotto',trophies:505,eligible:false}),-5);
});
test('Persisted milestone/chest/arena records cannot fake skipping, threshold, duplicate reward, or unlinked source',()=>{
 const p=starter('robots');p.ranked=newRankedProgress();assert.throws(()=>validateRankedProgress({...p.ranked,trophies:500}),/Invalid/);
 assert.throws(()=>validateRankedProgress({...p.ranked,enteredArenaId:'mushroom-grotto',trophies:500,highTrophies:500}),/entry receipt/);
 assert.throws(()=>validateRankedProgress({...p.ranked,claims:{'lily-pool-pouch':{id:'lily-pool-pouch',arenaId:'lily-pool',kind:'pouch',faction:'robots',claimedAt:day,chestId:null,wildcardUnits:12}}}),/milestone/);
 assert.doesNotThrow(()=>validateChestLedger(p,catalog));
});
