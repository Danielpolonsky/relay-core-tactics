import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as E from '../dist/engine.js';
import {compileStagingCatalog} from '../dist/progression/release.js';
import {getRarity} from '../dist/rarity.js';
import {newCollection,grantMissing,applyCommand,viewItem} from '../dist/progression/collection.js';
import {initializeCampaign,TRACKS} from '../dist/progression/campaign.js';
import {CHEST_TYPES,validateRewardPolicy,settleVerifiedReward,openEarnedChest,projectChestInventory,validateChestLedger} from '../server/chest-economy.mjs';
import {PRIVATE_CHEST_POLICY as DRAFT} from './chest-private-policy.mjs';
const content=JSON.parse(readFileSync(new URL('../dist/content.json',import.meta.url)));
const data=JSON.parse(readFileSync(new URL('../dist/campaign/catalog.private.json',import.meta.url)));
E.configure(content);
const catalog=compileStagingCatalog({content,rows:data.rows,rules:data.rules,acceptedChoices:data.acceptedChoices,rarities:Object.fromEntries(data.rows.map(r=>[r.id,getRarity(r.kind==='spell'?'card':'unit',r.id)]))});
const testPolicy=(over={})=>validateRewardPolicy({...structuredClone(DRAFT),...over},catalog,{allowPrivateTest:true});
const deck=f=>E.completeDeck(content.assaultPresets.find(x=>x.id==='assault_'+f+'_easy'));
const profile=f=>initializeCampaign({c:catalog,engine:E,content},newCollection(catalog,{starters:[...deck(f).characters,...deck(f).commonCards]}));
let seq=0;
const day=Date.parse('2026-12-23T12:00:00Z');
function proof(faction='robots',over={}){
 const matchId='private-test-'+(++seq),generalId=content.generals.find(x=>x.faction===faction).id;
 const x={matchId,kind:'ranked',stageId:null,arenaId:'moonlit-garden',seat:'S',account:'tester',opponentAccount:'opponent',startedAt:day-120000,endedAt:day,completedPlayerTurns:12,winner:'S',resultReason:'generalDefeated',participationActions:6,opponentParticipationActions:5,contested:true,opponentContested:true,generalId,faction,opponentFaction:faction==='robots'?'aliens':'robots',...over};
 x.proofHash=createHash('sha256').update(JSON.stringify(x)).digest('hex');return x;
}
const zero=max=>0,high=max=>max-1;
function tx(p,q,policy=testPolicy(),rng=zero){return settleVerifiedReward(catalog,p,q,policy,{rng});}
// Pure economics unit fixtures model verified canonical server proof fields.
// The separate journal/service suite actually plays a legal complete battle.
test('Provisional policy cannot enable itself; no default probabilities or caps',()=>{
 assert.throws(()=>validateRewardPolicy(DRAFT,catalog),/not approved/);
 assert.throws(()=>validateRewardPolicy({...DRAFT,status:'approved',rewardModes:['friend']},catalog),/mode/);
 assert.throws(()=>testPolicy({maxRankedPairPerDay:null}),/caps/);
 assert.throws(()=>testPolicy({drops:{...DRAFT.drops,weights:{common:0,uncommon:0,rare:0,epic:0,legendary:0}}}),/weights/);
});
for(const faction of Object.keys(CHEST_TYPES))test('Actual '+faction+' pool, one themed chest with three independent rolls; sealed contents stay private; exact copies or discovery on opening',()=>{
 const p=profile(faction);assert.ok(p.campaign.owned.includes(faction));const g=content.generals.find(v=>v.faction===faction);
 const snap=structuredClone(p),q=proof(faction),x=tx(p,q);
 assert.deepEqual(p,snap);assert.ok(x.receipt.eligible);assert.equal(x.receipt.generalXP.generalId,g.id);assert.equal(x.receipt.generalXP.xpGranted,catalog.rules.generalXPWin);
 const inventory=projectChestInventory(x.profile,catalog);assert.equal(inventory.chests.length,1);const chest=inventory.chests[0];assert.equal(chest.type,CHEST_TYPES[faction].type);assert.equal(chest.name,CHEST_TYPES[faction].name);
 assert.equal(chest.status,'unopened');assert.equal(chest.reveal,undefined);assert.equal(chest.sealedDrops,undefined);
 const sealed=x.profile.chestLedger.chests[chest.id].sealedDrops;
 assert.equal(sealed.length,3);assert.equal(chest.odds.reduce((n,t)=>n+t.percent,0).toFixed(0),'100');
 for(const d of sealed){const row=catalog.byId[d.id];assert.ok([faction,'neutral'].includes(row.faction));assert.ok(row.collectible&&row.kind!=='general'&&row.kind!=='building');assert.ok(!row.ownerId||x.profile.items[row.ownerId]);}
 const same=tx(x.profile,q);assert.equal(same.profile,x.profile);assert.deepEqual(same.receipt,x.receipt);
 const next=openEarnedChest(catalog,x.profile,chest.id,{now:day+2000});assert.equal(next.chest.status,'opened');assert.equal(next.receipt.cards.length,sealed.length);
 for(const [i,d] of next.receipt.cards.entries()){const r=catalog.byId[d.id];assert.equal(d.name,r.name);assert.equal(d.rarity,r.rarity);assert.equal(d.count,sealed[i].count);assert.ok(next.profile.items[d.id]||next.profile.discovery[d.id]);}
 assert.deepEqual(next.profile.generals,x.profile.generals);assert.deepEqual(next.profile.chestLedger.settled,x.profile.chestLedger.settled);
 const repeated=openEarnedChest(catalog,next.profile,chest.id,{now:day+999999});assert.equal(repeated.profile,next.profile);assert.deepEqual(repeated.receipt,next.receipt);
});
test('Delayed reveal uses locked drops, does not reroll, consume General XP again, change unrelated level or historical pending choices',()=>{
 let p=profile('robots');grantMissing(catalog,p,['wisp']);p.items.wisp.level=2;p.items.wisp.copies=1;p.pending['historic-grant']={grantId:'historic-grant',choices:[{id:'ram',count:2}]};
 const q=proof(),x=tx(p,q,testPolicy(),high);const id=x.receipt.chestId,content=structuredClone(x.profile.chestLedger.chests[id].sealedDrops);
 const changedPolicy=testPolicy({id:'new-test-table',drops:{...DRAFT.drops,copies:Object.fromEntries(Object.keys(DRAFT.drops.copies).map(k=>[k,[10,10]]))}});
 const retry=tx(x.profile,q,changedPolicy,zero);assert.deepEqual(retry.profile.chestLedger.chests[id].sealedDrops,content);
 const opened=openEarnedChest(catalog,retry.profile,id,{now:day+86400000*20});assert.deepEqual(opened.profile.items.wisp,p.items.wisp);assert.deepEqual(opened.profile.pending['historic-grant'],p.pending['historic-grant']);
 assert.equal(opened.profile.generals.mechanarch.xp,x.profile.generals.mechanarch.xp);assert.deepEqual(opened.receipt.cards.map(r=>[r.id,r.count]),content.map(r=>[r.id,r.count]));
});
test('A chest sealed under the earlier rules keeps its one-copy unlock, linked actions and max-copy conversion',()=>{
 const legacy=x=>{const chest=x.profile.chestLedger.chests[x.receipt.chestId];delete chest.rules;delete chest.odds;
  chest.sealedDrops=[{id:'patch',count:3},{id:'architect',count:2},{id:'fac_reboot',count:4}];return validateChestLedger(x.profile,catalog);};
 let p=profile('robots');let x=tx(p,proof());legacy(x);let id=x.receipt.chestId,rows=x.profile.chestLedger.chests[id].sealedDrops;
 // Exercise both an actual previously recruited max-level card and an unowned card when drawn.
 const r=rows[0];grantMissing(catalog,x.profile,[r.id]);x.profile.items[r.id].level=catalog.rules.maxLevel;x.profile.items[r.id].copies=0;
 const before=x.profile.wildcards.robots||0,opened=openEarnedChest(catalog,x.profile,id,{now:day+1});
 const got=opened.receipt.cards.find(d=>d.id===r.id);assert.equal(got.copiesAdded,0);assert.equal(got.wildcardsAdded,r.count*catalog.rules.wildcardUnit[catalog.byId[r.id].rarity]);
 assert.ok(opened.profile.wildcards.robots>=before+got.wildcardsAdded);
 let y=tx(profile('robots'),proof(),testPolicy(),high);legacy(y);const sealed=y.profile.chestLedger.chests[y.receipt.chestId].sealedDrops;
 const unowned=sealed.filter(d=>!y.profile.items[d.id]);assert.ok(unowned.length);
 const z=openEarnedChest(catalog,y.profile,y.receipt.chestId,{now:day+1});
 for(const d of unowned){const r=catalog.byId[d.id],reveal=z.receipt.cards.find(x=>x.id===d.id);assert.ok(reveal.recruited);assert.equal(reveal.copiesAdded,d.count-1);if(r.kind==='crew')for(const sig of r.signatureIds)assert.ok(z.profile.items[sig]);}
});
test('Training Points carry between owned cards, pay exact copies, and never touch an undiscovered card',()=>{
 let p=profile('robots');p.stamps=catalog.rules.stampCost-catalog.rules.stampWin;
 p=applyCommand(catalog,p,{type:'track',id:'patch'});const prior=p.stamps;
 p=applyCommand(catalog,p,{type:'track',id:'sig_patch_up'});assert.equal(p.stamps,prior);
 assert.throws(()=>applyCommand(catalog,p,{type:'track',id:'wisp'}),/Unlock this card/);
 p.pending['historic-research']={grantId:'historic-research',choices:[{id:'ram',count:2}]};
 const q=proof();const x=tx(p,q),r=x.receipt.research;
 assert.equal(r.tracked,'sig_patch_up');assert.equal(r.pointsBefore,prior);assert.equal(r.pointsEarned,catalog.rules.stampWin);assert.equal(r.pointsAfter,0);
 assert.equal(r.rewards.length,1);assert.equal(r.rewards[0].id,'sig_patch_up');assert.equal(r.rewards[0].count,catalog.rules.researchCopies[catalog.byId.sig_patch_up.rarity]);
 assert.equal(x.profile.items.sig_patch_up.copies,r.rewards[0].count);assert.equal(r.rewards[0].recruited,false);assert.ok(!x.profile.campaign.owned.includes('aliens'));assert.ok(x.profile.pending['historic-research']);
 assert.equal(x.profile.earnedDrops,p.earnedDrops+1);assert.deepEqual(tx(x.profile,q).profile,x.profile);
 const open=openEarnedChest(catalog,x.profile,x.receipt.chestId,{now:day+1});
 assert.equal(open.profile.stamps,x.profile.stamps);assert.equal(open.profile.earnedDrops,x.profile.earnedDrops);assert.deepEqual(open.profile.generals,x.profile.generals);
 const noPin=tx(profile('robots'),proof());assert.equal(noPin.receipt.research.pointsEarned,0);assert.equal(noPin.profile.stamps,0);
});
test('Qualifying loss earns existing XP and research exactly once, never chest; idle/concession/short/fake result never earns anything',()=>{
 let p=applyCommand(catalog,profile('robots'),{type:'track',id:'patch'});
 let loss=proof('robots',{winner:'N'}),x=tx(p,loss);assert.equal(x.receipt.result,'loss');assert.equal(x.receipt.chestId,null);assert.ok(x.receipt.eligible);assert.equal(x.receipt.generalXP.xpGranted,catalog.rules.generalXPLoss);assert.equal(x.receipt.research.pointsEarned,catalog.rules.stampLoss);
 assert.equal(x.profile.verifiedWins,p.verifiedWins);assert.deepEqual(tx(x.profile,loss).profile,x.profile);
 for(const overrides of [{resultReason:'concession'},{winner:null,resultReason:'turnCap',participationActions:0},{completedPlayerTurns:1},{opponentParticipationActions:0},{contested:false},{resultReason:'abandoned'}]){
  const z=tx(p,proof('robots',overrides));assert.ok(!z.receipt.eligible);assert.equal(z.receipt.chestId,null);assert.equal(z.profile.generals.mechanarch.xp,p.generals.mechanarch.xp);assert.equal(z.profile.stamps,p.stamps);
 }
});
test('All anti-farm caps explicit, same ranked pair cannot farm, across UTC day cap resets; day/chest/unopened limits do not duplicate economy',()=>{
 let p=profile('robots'),policy=testPolicy({maxRewardedMatchesPerDay:3,maxRankedPairPerDay:1,maxChestsPerDay:1,maxUnopened:1});
 let a=tx(p,proof(),policy);assert.ok(a.receipt.chestId);
 let b=tx(a.profile,proof(),policy);assert.equal(b.receipt.reason,'ranked-opponent-cap');assert.equal(b.profile.generals.mechanarch.xp,a.profile.generals.mechanarch.xp);
 let c=tx(b.profile,proof('robots',{opponentAccount:'rivalbot'}),policy);assert.ok(c.receipt.eligible);assert.equal(c.receipt.chestReason,'daily-chest-cap');assert.equal(c.receipt.chestId,null);
 let d=tx(c.profile,proof('robots',{opponentAccount:'rivaltwo'}),policy);assert.ok(d.receipt.eligible);let e=tx(d.profile,proof('robots',{opponentAccount:'rivalthree'}),policy);assert.equal(e.receipt.reason,'daily-match-cap');
 const f=tx(e.profile,proof('robots',{startedAt:day+85200000,endedAt:day+86400000}),policy);assert.ok(f.receipt.eligible);assert.equal(f.receipt.chestReason,'unopened-cap');
 const opened=openEarnedChest(catalog,f.profile,a.receipt.chestId,{now:day+86400000+1});const q=proof('robots',{opponentAccount:'nextopponent',startedAt:day+85200000,endedAt:day+86400000});
 const g=tx(opened.profile,q,policy);assert.ok(g.receipt.chestId);
});
test('Arena first clear gives one extra sealed roll and XP exactly once; repeated campaign authored stage does not farm',()=>{
 const p=profile('robots'),policy=testPolicy();
 let q=proof('robots',{kind:'arena',opponentAccount:null,stageId:'arena-fence'}),x=tx(p,q,policy);assert.equal(x.receipt.firstClear,true);
 assert.equal(x.receipt.generalXP.xpGranted,catalog.rules.generalXPWin+catalog.rules.generalXPFirstClear);assert.ok(x.profile.stageClears.includes('arena-fence'));assert.deepEqual(x.profile.pending,p.pending);const bonus=x.profile.chestLedger.chests[x.receipt.bonusChestId];assert.equal(bonus.sourceKind,'first-clear');assert.equal(bonus.sealedDrops.length,1);
 let y=tx(x.profile,proof('robots',{kind:'arena',opponentAccount:null,stageId:'arena-fence'}),policy);assert.equal(y.receipt.firstClear,false);assert.equal(y.receipt.bonusChestId,undefined);assert.equal(y.receipt.generalXP.xpGranted,catalog.rules.generalXPWin);
 let a=tx(profile('robots'),proof('robots',{kind:'campaign',opponentAccount:null,stageId:'squirrels-stash-keepers'}),policy);
 let b=tx(a.profile,proof('robots',{kind:'campaign',opponentAccount:null,stageId:'squirrels-stash-keepers'}),policy);assert.equal(b.receipt.reason,'campaign-first-clear-only');assert.equal(b.profile.generals.mechanarch.xp,a.profile.generals.mechanarch.xp);
});
test('Legacy receipts fail closed against double XP and copies; contradictory/malformed proof or corrupted ledger not accepted',()=>{
 const p=profile('robots'),q=proof();p.receipts[q.matchId]='solo';
 const x=tx(p,q);assert.equal(x.receipt.reason,'already-settled-previously');assert.equal(x.profile.generals.mechanarch.xp,0);assert.equal(x.receipt.chestId,null);
 const a=tx(profile('robots'),proof());const id=a.receipt.chestId;
 assert.throws(()=>openEarnedChest(catalog,a.profile,'chest:missing'),/not found/);
 const q2=structuredClone(q);q2.proofHash='a'.repeat(64);assert.throws(()=>tx(x.profile,q2),/Conflicting authority/);
 const corrupted=structuredClone(a.profile);corrupted.chestLedger.chests[id].sealedDrops[0].id='matriarch';assert.throws(()=>validateChestLedger(corrupted,catalog),/not a collectible/);
 assert.throws(()=>tx(profile('robots'),proof(),testPolicy(),max=>max),/Invalid private random draw/);
});
test('General mastery XP cap receipt reports actual delta, not illustrative +25; preserves other generals',()=>{
 const p=profile('robots'),g=p.generals.mechanarch,gmax=catalog.rules.generalXPThresholds.at(-1);g.xp=gmax-1;g.level=14;
 const before=structuredClone(p.generals.matriarch);const x=tx(p,proof());assert.equal(x.receipt.generalXP.xpGranted,1);assert.equal(x.profile.generals.mechanarch.xp,gmax);assert.equal(x.profile.generals.mechanarch.level,15);assert.deepEqual(x.profile.generals.matriarch,before);
});
test('a qualified Arena win after either daily cap advances without payout and defers the one-time bonus',()=>{
 for(const [cap,reason] of [['maxSoloStagePerDay','solo-stage-cap'],['maxRewardedMatchesPerDay','daily-match-cap']]){
  const policy=testPolicy({maxSoloStagePerDay:5,[cap]:3});
  const arena=over=>proof('robots',{kind:'arena',opponentAccount:null,stageId:'fence-runners',opponentFaction:'squirrels',...over});
  let p=profile('robots');
  for(let i=0;i<3;i++){
   const loss=tx(p,arena({winner:'N'}),policy);
   assert(loss.receipt.eligible);p=loss.profile;
  }
  assert.deepEqual(p.stageClears,[]);
  for(const invalid of [{winner:null},{participationActions:0},{contested:false},{resultReason:'concession'}]){
   const rejected=tx(p,arena(invalid),policy);
   assert.deepEqual(rejected.profile.stageClears,[]);
  }
  const win=arena(),capped=tx(p,win,policy);
  assert.equal(capped.receipt.reason,reason);
  assert.deepEqual(capped.profile.stageClears,['fence-runners']);
  assert.equal(capped.receipt.stageCleared,true);
  assert.equal(capped.receipt.chestId,null);
  assert.equal(capped.receipt.generalXP.xpGranted,0);
  assert.equal(capped.receipt.research.pointsEarned,0);
  for(const key of ['pending','verifiedWins','generals','items'])assert.deepEqual(capped.profile[key],p[key]);
  for(const key of ['soloStages','rewardDays','chests'])assert.deepEqual(capped.profile.chestLedger[key],p.chestLedger[key]);
  assert.deepEqual(tx(capped.profile,win,policy),capped);
  const again=tx(capped.profile,arena(),policy);
  assert.deepEqual(again.profile.stageClears,['fence-runners']);
  assert(!again.receipt.stageCleared);
  const tomorrow=()=>arena({startedAt:day+86280000,endedAt:day+86400000});
  const paid=tx(again.profile,tomorrow(),policy);
  assert.equal(paid.receipt.generalXP.xpGranted,catalog.rules.generalXPWin+catalog.rules.generalXPFirstClear);
  assert.ok(paid.profile.chestLedger.chests[paid.receipt.bonusChestId]);
  assert.deepEqual(paid.profile.stageClears,['fence-runners']);
  const replay=tx(paid.profile,win,policy);
  assert.deepEqual(replay.receipt,capped.receipt);
  assert.deepEqual(replay.profile,paid.profile);
  const repeat=tx(paid.profile,tomorrow(),policy);
  assert.equal(repeat.receipt.generalXP.xpGranted,catalog.rules.generalXPWin);
  assert.deepEqual(repeat.profile.pending,paid.profile.pending);assert.equal(repeat.receipt.bonusChestId,undefined);
  const legacy=profile('robots');legacy.stageClears.push('fence-runners');
  const old=tx(legacy,tomorrow(),policy);
  assert.equal(old.receipt.firstClear,false);
  assert.deepEqual(old.profile.pending,legacy.pending);assert.equal(old.receipt.bonusChestId,undefined);
 }
});
