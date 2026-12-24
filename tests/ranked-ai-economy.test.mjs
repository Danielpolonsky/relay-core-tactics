import test from 'node:test';
import assert from 'node:assert/strict';
import {catalog,starter,day,proof,settle,launchFixture,open} from './release-economy-fixture.mjs';
import {validateChestLedger,validateRewardPolicy} from '../server/chest-economy.mjs';
import {validateRankedProgress,rankedTrophyDelta} from '../server/release-economy.mjs';
const bot=(over={})=>proof('robots',{kind:'ranked-ai',opponentAccount:null,opponentBotId:'rival_01',...over});

test('Ranked fallback is qualified, separately identified, opens real chest and retries exactly once',()=>{
 const p=starter('robots'),q=bot(),x=settle(p,q);
 assert.equal(x.receipt.kind,'ranked-ai');assert.equal(x.receipt.opponentBotId,'rival_01');
 assert.equal(x.receipt.ranked.change,18);assert.equal(x.receipt.generalXP.xpGranted,12);
 assert.equal(x.profile.chestLedger.rankedAiDays['2026-12-23'],1);assert.deepEqual(x.profile.chestLedger.rankedPairs,{});
 assert.equal(x.profile.ranked.aiBotWins['2026-12-23:rival_01'],1);assert.deepEqual(x.profile.ranked.pairWins,{});
 assert.equal(settle(x.profile,q).profile,x.profile);assert.equal(open(x.profile,x.receipt.chestId).receipt.cards.length,3);
});
test('Ranked AI requires the canonical bot identity and mutual actual combat',()=>{
 const p=starter('robots');
 for(const o of [{opponentBotId:null},{opponentBotId:'fake:id'},{opponentAccount:'opponent'}])assert.throws(()=>settle(p,bot(o)),/Invalid verified match receipt/);
 for(const o of [{completedPlayerTurns:1},{opponentContested:false},{opponentParticipationActions:0},{contested:false},{startedAt:day-1000}]){
  const x=settle(p,bot(o));assert(!x.receipt.eligible);assert.equal(x.receipt.ranked.change,0);assert.equal(x.receipt.chestId,null);
 }
 assert.throws(()=>settle(p,proof('robots',{opponentBotId:'rival_01'})),/Invalid verified match receipt/);
});
test('AI positive trophies and card earnings have separate bot/day and total caps, while PvP stays unchanged',()=>{
 let p=starter('robots');
 for(let i=0;i<5;i++){const x=settle(p,bot());p=x.profile;assert.equal(x.receipt.ranked.change,i<2?18:0);assert.equal(x.receipt.eligible,i<4);}
 for(let i=1;i<15;i++){const x=settle(p,bot({opponentBotId:'rival_'+(i+1)}));p=x.profile;assert.equal(x.receipt.ranked.change,i<=8?18:0);assert.equal(x.receipt.eligible,i<=12);}
 assert.equal(p.ranked.aiWinDays['2026-12-23'],10);assert.equal(p.chestLedger.rankedAiDays['2026-12-23'],16);
 const x=settle(p,proof());assert.equal(x.receipt.ranked.change,30);assert(x.receipt.eligible);
 const y=settle(x.profile,bot({startedAt:day+86400000-120000,endedAt:day+86400000}));
 assert.equal(y.receipt.ranked.change,18);assert(y.receipt.eligible);
});
test('AI concession and defeat cost trophies without awarding unqualified XP, no bypass of attained arena floor',()=>{
 let p=settle(starter('robots'),bot()).profile;
 let x=settle(p,bot({winner:'N',resultReason:'concession',completedPlayerTurns:0}));
 assert(!x.receipt.eligible);assert.equal(x.receipt.ranked.change,-8);assert.equal(x.receipt.generalXP.xpGranted,0);
 x=settle(x.profile,bot({winner:'N'}));assert.equal(x.receipt.ranked.change,-8);assert.equal(x.receipt.generalXP.xpGranted,8);
 x=settle(x.profile,bot({winner:'N'}));assert.equal(x.receipt.ranked.change,-2);
 assert.equal(rankedTrophyDelta({result:'loss',arenaId:'mushroom-grotto',trophies:503,eligible:false,kind:'ranked-ai'}),-3);
});
test('Legacy ledgers migrate without overwriting existing human credits; altered policy and inconsistent receipts rejected',()=>{
 let p=settle(starter('robots'),proof()).profile;
 delete p.ranked.aiWinDays;delete p.ranked.aiBotWins;delete p.chestLedger.rankedAiDays;delete p.chestLedger.rankedAiBots;
 assert.doesNotThrow(()=>validateChestLedger(p,catalog));
 const x=settle(p,bot());assert.equal(x.profile.ranked.aiWinDays['2026-12-23'],1);assert.equal(x.profile.ranked.pairWins['2026-12-23:opponent'],1);
 assert.throws(()=>validateRankedProgress({...x.profile.ranked,aiWinDays:{'2026-12-23':11}}),/AI credit limit/);
 const tampered=structuredClone(x.profile);delete tampered.chestLedger.settled[x.receipt.matchId].opponentBotId;
 assert.throws(()=>validateChestLedger(tampered,catalog),/durable settlement/);
 assert.throws(()=>validateRewardPolicy({...launchFixture,ranked:{enabled:true,maxWinsPerOpponentDay:3}},catalog,{allowPrivateTest:true}),/ranked AI earning policy/);
});
