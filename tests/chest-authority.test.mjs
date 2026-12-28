import test from 'node:test';
import {edgeBotOrder} from '../server/edge-bot.mjs';
import {rankedResults} from '../tools/ferry-results.mjs';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,writeFileSync,mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {localStore} from '../server/local-store.mjs';
import {grantMissing} from '../dist/progression/collection.js';
import {catalog,policy,harness,realVictory,startCampaign,memory,account,request,profile,starter,opponent,encounter,createRewardedMatchFlow,createAuthoritativeCollectionStore,createChestService} from './chest-ui-qa-harness.mjs';
const seed=id=>Array.from(id).reduce((a,x)=>(Math.imul(a,31)+x.charCodeAt(0))>>>0,431)||1;
test('Actual complete server-generated campaign victory: accepted user commands and real server bot; exactly-once durable chest, XP, targeted research and opening',async()=>{
 const h=await harness();const aliceToken=await account(h.accountsHandler,'alice'),bobToken=await account(h.accountsHandler,'bobby');
 const {r,verified,commands}=await realVictory(h);
 // Genuine battle proof, not a seeded end position, generated winner or posted JSON outcome.
 assert.ok(commands>100);assert.equal(verified.generalId,'mechanarch');assert.equal(verified.faction,'robots');
 const before=await h.collections.loadAccountCollection('alice');
 assert.equal(before.generals.mechanarch.xp,0);assert.ok(!before.items.wisp);
 const forged=await request(h.api,aliceToken,{op:'settle',matchId:r.matchId,winner:'S',xp:999999,cards:[{id:'ram',count:800}]});assert.equal(forged.status,400);
 const outsider=await request(h.api,bobToken,{op:'settle',matchId:r.matchId});assert.equal(outsider.status,403);
 const concurrent=await Promise.all(Array.from({length:5},()=>request(h.api,aliceToken,{op:'settle',matchId:r.matchId}).then(async res=>{assert.equal(res.status,200);return res.json()})));
 const first=concurrent[0];for(const x of concurrent)assert.deepEqual(x.receipt,first.receipt);
 assert.equal(first.receipt.generalXP.xpGranted,catalog.rules.generalXPWin);assert.equal(first.chest.type,'circuit');assert.equal(first.chest.status,'unopened');assert.equal(first.chest.sealedDrops,undefined);
 assert.equal(first.receipt.research.pointsAfter,0);assert.equal(first.receipt.research.rewards.length,1);assert.equal(first.receipt.research.rewards[0].id,'patch');
 const v=await h.collections.loadAccountCollection('alice');assert.equal(v.verifiedWins,before.verifiedWins+1);assert.equal(v.generals.mechanarch.xp,catalog.rules.generalXPWin);assert.equal(v.items.patch.copies,before.items.patch.copies+catalog.rules.researchCopies.common);assert.ok(!v.items.wisp&&!v.campaign.owned.includes('aliens'));assert.equal(v.earnedDrops,before.earnedDrops+1);
 const inv=await (await request(h.api,aliceToken)).json();assert.equal(inv.chests.length,1);
 assert.ok(!JSON.stringify(inv).includes('sealedDrops'));assert.equal(inv.research.points,0);
 const id=first.chest.id;
 const badOpen=await request(h.api,bobToken,{op:'open',chestId:id});assert.equal(badOpen.status,404);
 const badCreate=await request(h.api,aliceToken,{op:'open',chestId:id,cardCopies:500});assert.equal(badCreate.status,400);
 const originDenied=await request(h.api,aliceToken,null,'https://other.test');assert.equal(originDenied.status,403);
 // Opening commits, then response is intentionally lost as if user closed app
 // during the reveal animation. Reload returns same immutable receipt.
 h.store.loseAfterCommit();await assert.rejects(h.service.openChest('alice',id),/lost response/);
 const committed=await h.collections.loadAccountCollection('alice');assert.equal(committed.chestLedger.chests[id].status,'opened');
 const newService=h.reopen({...policy,id:'test-policy-reloaded'}),retries=await Promise.all(Array.from({length:6},()=>newService.openChest('alice',id)));
 assert.ok(retries.every(x=>JSON.stringify(x.receipt)===JSON.stringify(retries[0].receipt)));
 assert.deepEqual(retries[0].receipt,committed.chestLedger.chests[id].reveal);
 assert.deepEqual(await h.collections.loadAccountCollection('alice'),committed);assert.deepEqual(committed.generals,v.generals);assert.equal(committed.stamps,v.stamps);assert.equal(committed.earnedDrops,v.earnedDrops);
 assert.equal(retries[0].receipt.generalXP.alreadyAwarded,true);
 if(process.env.CHEST_QA_OUT){
  mkdirSync(process.env.CHEST_QA_OUT,{recursive:true});
  writeFileSync(join(process.env.CHEST_QA_OUT,'actual-canonical-reward.json'),JSON.stringify({source:'Actual server journal, private policy test only',verified,earned:first.chest,settlement:first.receipt,unopenedInventory:inv,opened:retries[0],openedInventory:await newService.getChests('alice'),research:{before:{tracked:before.tracked,points:before.stamps,goal:catalog.rules.stampCost},after:await newService.getResearch('alice')},policy},null,2));
 }
 console.log('CANONICAL_VICTORY',JSON.stringify({commands,completedPlayerTurns:verified.completedPlayerTurns,winner:verified.winner,resultReason:verified.resultReason,actualGeneralXP:first.receipt.generalXP.xpGranted,actualResearch:first.receipt.research.rewards,actualChest:retries[0].receipt.cards,liveBalancePreserved:true}));
});
test('Authority refuses local/friend/unsupported or same-account ranked start, foreign seat, AI command, stale/mismatched duplicate request; non-terminal and unknown match cannot settle',async()=>{
 const h=await harness();
 await assert.rejects(h.journal.begin('unapproved'),/approved/);
 h.tickets.set('friend',{kind:'friend',accounts:{S:'alice',N:'bobby'}});await assert.rejects(h.journal.begin('friend'),/approved/);
 h.tickets.set('mirror',{kind:'ranked',accounts:{S:'alice',N:'alice'},decks:{S:starter('robots'),N:starter('robots')},mapId:'atrium',arenaId:'moonlit-garden'});await assert.rejects(h.journal.begin('mirror'),/distinct/);
 h.tickets.set('bad-owned',{kind:'solo',accounts:{S:'alice'},decks:{S:starter('squirrels'),N:opponent},mapId:'atrium'});await assert.rejects(h.journal.begin('bad-owned'),/unlocked faction/);
 const r=await startCampaign(h);const same=await Promise.all([h.journal.begin('campaign-ticket'),h.journal.begin('campaign-ticket')]);assert.ok(same.every(x=>x.matchId===r.matchId&&x.revision===r.revision));
 const locked=h.tickets.get('campaign-ticket');h.tickets.set('campaign-ticket',{...locked,mapId:'depot'});await assert.rejects(h.journal.begin('campaign-ticket'),/already consumed/);h.tickets.set('campaign-ticket',locked);await assert.rejects(h.service.settleMatch('alice',r.matchId),/not complete/);
 await assert.rejects(h.service.settleMatch('alice','unknown-match'),/not found/);
 await assert.rejects(h.journal.submit({matchId:r.matchId,account:'bobby',command:{type:'end'},expectedRevision:0,requestId:'fraudulent-action'}),/does not belong/);
 await assert.rejects(h.journal.submit({matchId:r.matchId,account:'alice',command:{type:'concede',team:'N'},expectedRevision:0,requestId:'fraudulent-concede'}),/own seat/);
 await assert.rejects(h.journal.advanceBot(r.matchId),/No authoritative AI turn/);
 const one={matchId:r.matchId,account:'alice',command:{type:'end'},expectedRevision:0,requestId:'accepted-end-turn'};
 const next=await h.journal.submit(one);assert.equal(next.revision,1);
 assert.deepEqual(await h.journal.submit(one),next);
 await assert.rejects(h.journal.submit({...one,command:{type:'concede'}}),/different move/);
 await assert.rejects(h.journal.submit({...one,requestId:'forged-bot-turn',expectedRevision:1}),/not your turn/);
 const b=await h.journal.advanceBot(r.matchId);assert.equal(b.revision,2);
 await assert.rejects(h.journal.submit({...one,requestId:'stale-end-turn'}),/Stale/);
 const result=await h.journal.submit({matchId:r.matchId,account:'alice',command:{type:'concede'},expectedRevision:2,requestId:'human-concession'});
 assert.equal(result.phase,'ended');const x=await h.service.settleMatch('alice',r.matchId);
 assert.equal(x.receipt.eligible,false);assert.equal(x.receipt.reason,'noncompetitive-result');assert.equal(x.chest,null);assert.equal(x.receipt.generalXP.xpGranted,0);assert.equal(x.receipt.research.pointsEarned,0);
});
test('Server record tampered after real own-seat concession does not pass canonical replay',async()=>{
 const h=await harness();const r=await startCampaign(h);
 await h.journal.submit({matchId:r.matchId,account:'alice',command:{type:'concede'},expectedRevision:0,requestId:'completed-concede'});
 const raw=h.store.rows.get('reward-matches/'+r.matchId);
 raw.data.state.winner='S';raw.data.state.resultReason='generalDefeated';
 await assert.rejects(h.service.settleMatch('alice',r.matchId),/Canonical result mismatch/);
 const p=await h.collections.loadAccountCollection('alice');assert.equal(p.chestLedger,undefined);assert.equal(p.generals.mechanarch.xp,0);
});
test('Actual canonical ranked idle turns end without rewards for either verified participant; opponent seat cannot play out of turn; no chest routes accept client balances',async()=>{
 const h=await harness(),a=starter('robots'),n=starter('squirrels');
 h.tickets.set('trusted-ranked',{kind:'ranked',accounts:{S:'alice',N:'bobby'},decks:{S:a,N:n},mapId:'atrium',arenaId:'moonlit-garden'});
 let r=await h.journal.begin('trusted-ranked');
 await assert.rejects(h.journal.submit({matchId:r.matchId,account:'bobby',command:{type:'end'},expectedRevision:0,requestId:'out-of-turn'}),/not your turn/);
 await assert.rejects(h.journal.advanceBot(r.matchId),/No authoritative AI turn/);
 let count=0;while(r.phase==='actions'&&count<70){
  const full=await h.journal.serverSnapshot(r.matchId);
  r=await h.journal.submit({matchId:r.matchId,account:full.participants[full.state.activeTeam],command:{type:'end'},expectedRevision:r.revision,requestId:'idle-turn-'+(++count)});
 }
 assert.equal(r.phase,'ended');assert.equal(count,64);
 const [p,q]=await Promise.all([h.service.settleMatch('alice',r.matchId),h.service.settleMatch('bobby',r.matchId)]);
 for(const x of [p,q]){assert.equal(x.receipt.reason,'insufficient-participation');assert.equal(x.receipt.generalXP.xpGranted,0);assert.equal(x.receipt.research.pointsEarned,0);assert.equal(x.chest,null);}
 assert.equal((await h.service.getChests('alice')).chests.length,0);assert.equal((await h.service.getChests('bobby')).chests.length,0);
});
test('Authoritative store refuses browser import HTTP, no authenticated collection fallback; actual durable local-store restart retains one pin and all resources',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'relay-chest-qa-'));
 try{
  const a=createAuthoritativeCollectionStore({store:localStore(dir),catalog});const p=profile('robots');p.stamps=1;
  await a.provisionVerifiedCollection('alice',p);const service=createChestService({catalog,collections:a,journal:{loadVerifiedMatch:()=>{throw Error('No canonical match')}} ,policy,allowPrivateTest:true});
  await service.setResearchTarget('alice','patch');
  await assert.rejects(service.setResearchTarget('alice','wisp'),/Unlock this card/);
  await assert.rejects(service.setResearchTarget('alice','mechanarch'),/crew or action/);
  const restarted=createAuthoritativeCollectionStore({store:localStore(dir),catalog});
  const b=createChestService({catalog,collections:restarted,journal:{loadVerifiedMatch:()=>{throw Error('No canonical match')}},policy,allowPrivateTest:true});
  assert.equal((await b.getResearch('alice')).tracked,'patch');assert.equal((await b.getResearch('alice')).points,1);
  const old=await restarted.loadAccountCollection('alice');await restarted.provisionVerifiedCollection('alice',profile('aliens'));assert.deepEqual(await restarted.loadAccountCollection('alice'),old);
  await assert.rejects(b.getChests('nobody'),/Authoritative collection unavailable/);
  assert.throws(()=>createChestService({catalog,collections:restarted,journal:{loadVerifiedMatch(){}},policy}),/not approved/);
 }finally{rmSync(dir,{recursive:true,force:true})}
});

test('Automatic terminal match flow provides immediate real chest; reload is idempotent and only owner reward is returned',async()=>{
 const h=await harness();const result=await realVictory(h,{automatic:true}),last=result.last;
 assert.equal(last.match.phase,'ended');assert.equal(last.rewardPending,false);assert.ok(last.reward.chest?.id);assert.equal(last.reward.chest.status,'unopened');
 assert.equal((await h.service.getChests('alice')).chests.length,1);
 const flow=createRewardedMatchFlow({journal:h.journal,service:h.service});const again=await flow.recover('alice',result.r.matchId);
 assert.deepEqual(again.receipt,last.reward.receipt);assert.deepEqual(await h.reopen().getChests('alice'),await h.service.getChests('alice'));
 console.log('AUTOMATIC_TERMINAL_REWARD',JSON.stringify({commands:result.commands,chestId:last.reward.chest.id,available:true,rewardPending:last.rewardPending}));
});
test('An undiscovered pin clears and an owned action pin stays, with all earned Research Points, pending choices and copies',async()=>{
 const store=memory(),collections=createAuthoritativeCollectionStore({store,catalog});
 const p=profile('robots');p.tracked='wisp';p.stamps=1;p.pending.legacy={grantId:'legacy',choices:[{id:'patch',count:2}]};
 const provisioned=await collections.provisionVerifiedCollection('legacyuser',p);assert.equal(provisioned.tracked,null);assert.equal(provisioned.stamps,1);assert.deepEqual(provisioned.pending,p.pending);assert.deepEqual(provisioned.items,p.items);
 const service=createChestService({catalog,collections,journal:{loadVerifiedMatch(){}},policy,allowPrivateTest:true});
 assert.equal((await service.getResearch('legacyuser')).tracked,null);assert.equal((await service.getResearch('legacyuser')).points,1);
 await service.setResearchTarget('legacyuser','sig_patch_up');assert.equal((await service.getResearch('legacyuser')).tracked,'sig_patch_up');
});

test('Actual non-concession ranked match with two authenticated test seats replays the real accepted battle orders and auto-settles each side independently',async()=>{
 const h=await harness();
 // Real legal battle orders obtained from the earlier server-authorized campaign.
 // The ranked match is separately created normally, without editing board/Hp/
 // turn counts. Test clients submit each real order under its own account.
 const campaign=await realVictory(h);
 h.tickets.set('canonical-ranked-win',{kind:'ranked',accounts:{S:'alice',N:'bobby'},decks:{S:starter('robots'),N:opponent},mapId:encounter.mapId,arenaId:'moonlit-garden',qaSeed:seed(encounter.id)});
 let r=await h.journal.begin('canonical-ranked-win'),n=0,last;
 const flow=createRewardedMatchFlow({journal:h.journal,service:h.service});
 for(const l of campaign.full.log){
  const full=await h.journal.serverSnapshot(r.matchId);
  assert.equal(full.state.activeTeam,l.seat);
  last=await flow.submit({matchId:r.matchId,account:full.participants[l.seat],command:l.command,expectedRevision:r.revision,requestId:'ranked-real-command-'+(++n)});
  r=last.match;
 }
 // Ranked alone grants the second general a shield. The same campaign
 // finish leaves one HP. No reward may be settled until a real follow-up.
 assert.equal(r.phase,'actions');
 const pending=await h.journal.serverSnapshot(r.matchId);
 const general=s=>Object.values(s.units).find(u=>u.isGeneral&&u.team==='N');
 assert.equal(general(pending.initial).shield,1);
 assert.equal(general(pending.state).shield,0);
 assert.equal(general(pending.state).health,1);
 assert.equal(last.reward,null);
 assert.equal((await h.service.getChests('alice')).chests.length,0);
 while(r.phase==='actions'&&n<400){
  const full=await h.journal.serverSnapshot(r.matchId),seat=full.state.activeTeam;
  const command=edgeBotOrder(full.state);
  assert.ok(command);
  last=await flow.submit({matchId:r.matchId,account:full.participants[seat],command,expectedRevision:r.revision,requestId:'ranked-real-command-'+(++n)});
  r=last.match;
 }
 assert.equal(r.phase,'ended');
 const winner=await flow.recover('alice',r.matchId),loser=await flow.recover('bobby',r.matchId);
 assert.equal(winner.receipt.result,'win');assert.ok(winner.chest);assert.equal(winner.receipt.generalXP.xpGranted,catalog.rules.generalXPWin);
 assert.equal(loser.receipt.result,'loss');assert.equal(loser.chest,null);assert.equal(loser.receipt.generalXP.xpGranted,catalog.rules.generalXPLoss);
 assert.equal(loser.receipt.eligible,true);assert.equal((await h.service.getChests('alice')).chests.length,1);assert.equal((await h.service.getChests('bobby')).chests.length,0);
 assert.equal(last.reward.receipt.matchId,r.matchId);assert.equal(last.reward.receipt.result,'win');
 const final=await h.journal.serverSnapshot(r.matchId);assert.equal(final.state.resultReason,'generalDefeated');assert.equal(final.state.winner,'S');
 const stats=await rankedResults([campaign.full,pending,final,await h.journal.serverSnapshot(r.matchId)]);
 assert.deepEqual(stats.skipped,{other:1,unfinished:1,repeated:1});
 assert.deepEqual(stats.ranked.energyAndShield.opener,{games:1,wins:1,draws:0});
 assert.equal(stats.ranked.energyAndShield.byFaction.robots.wins,1);
 console.log('CANONICAL_RANKED_WIN',JSON.stringify({acceptedCommands:n,winnerXP:winner.receipt.generalXP.xpGranted,loserXP:loser.receipt.generalXP.xpGranted,winnerChest:winner.chest.type,loserChest:loser.chest,actualCompetitiveResult:true}));
});

test('Terminal reward write loses its acknowledgement: visible pending recovery returns exactly one committed chest and earned XP/research receipt',async()=>{
 const h=await harness(),played=await realVictory(h,{automatic:true,loseTerminalReward:true});
 assert.equal(played.last.reward,null);assert.equal(played.last.rewardPending,true);
 const actual=await h.collections.loadAccountCollection('alice');assert.equal(Object.keys(actual.chestLedger.chests).length,1);assert.equal(actual.generals.mechanarch.xp,catalog.rules.generalXPWin);assert.equal(actual.earnedDrops,1);
 const next=await h.reopen().settleMatch('alice',played.r.matchId);assert.ok(next.chest);assert.deepEqual(await h.collections.loadAccountCollection('alice'),actual);
});
