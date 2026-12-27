// SERVER ONLY — unapproved balance values intentionally have no production defaults.
// This code extends the existing collection in one durable transaction, using its
// real rarity curves, recruitment, paired ownership and surplus wildcard rules.
import {randomInt,createHash} from 'node:crypto';
import {TIERS,safeKey,has,obj,copy,requireRule as need} from '../dist/progression/catalog.js';
import {validateCollection,applyCommand} from '../dist/progression/collection.js';
import {LIVE_REWARD_POLICY,validateRankedProgress,readRankedProgress,rankedArenaForProfile,applyRankedResult,rewardCardAvailable,rankedMilestoneEntitlement,recordRankedEntry,pendingRankedUnlock,rankedAiIdentity} from './release-economy.mjs';
export const CHEST_TYPES=Object.freeze({
 robots:Object.freeze({type:'circuit',name:'Circuit Chest',faction:'robots'}),
 aliens:Object.freeze({type:'bloom',name:'Bloom Chest',faction:'aliens'}),
 squirrels:Object.freeze({type:'bramblefolk',name:'Bramblefolk Chest',faction:'squirrels'}),
 frost:Object.freeze({type:'rimebound',name:'Rimebound Chest',faction:'frost'})
});
const MODES=new Set(['ranked','ranked-ai','solo','arena','campaign']);
const FINISH_REASONS=new Set(['generalDefeated','crewExhausted','generalTurnCap']);
const nat=n=>Number.isSafeInteger(n)&&n>=0;
const pos=n=>nat(n)&&n>0;
const maybeCap=n=>n===null||pos(n);
const add=(n,x)=>{need(nat(n)&&nat(x)&&Number.isSafeInteger(n+x),'Reward counter overflow');return n+x;};
const own=(o,k)=>has(o,k)?o[k]:undefined;
const fail=(msg,status=400)=>{throw Object.assign(Error(msg),{status});};
const check=(v,msg,status=400)=>{if(!v)fail(msg,status);};
const idFor=proof=>'chest:'+createHash('sha256').update(proof.account+':'+proof.matchId).digest('hex').slice(0,40);
const ledger=()=>({version:1,chests:{},settled:{},rewardDays:{},chestDays:{},rankedPairs:{},rankedAiDays:{},rankedAiBots:{},soloStages:{},campaignClears:{},lastResearch:null});
const dayOf=ms=>new Date(ms).toISOString().slice(0,10);
const bucket=(...xs)=>xs.join(':');
function card(c,id){const r=own(c.byId,id);need(r?.collectible&&(r.kind==='crew'||r.kind==='spell'),'Reward is not a collectible crew/spell card: '+id);return r;}
export function validateRewardPolicy(p,c,{allowPrivateTest=false}={}){
 need(obj(p)&&safeKey(p.id)&&((p.status==='approved')||(p.status==='private-test'&&allowPrivateTest===true)),'Chest balance policy is not approved');
 need(Array.isArray(p.rewardModes)&&p.rewardModes.length&&new Set(p.rewardModes).size===p.rewardModes.length&&p.rewardModes.every(x=>MODES.has(x)),'Ineligible reward mode');
 need(pos(p.minimumTurns)&&pos(p.minimumActions)&&pos(p.minimumOpponentActions)&&nat(p.minimumElapsedMs)&&p.requireHostileContact===true&&typeof p.requireOpponentHostileContact==='boolean','Explicit anti-farm thresholds required');
 // Actual rank pair/account caps are required, rather than an unrestricted farming default.
 need(pos(p.maxRewardedMatchesPerDay)&&pos(p.maxRankedPairPerDay)&&pos(p.maxSoloStagePerDay)&&maybeCap(p.maxChestsPerDay)&&maybeCap(p.maxUnopened),'Explicit reward and chest caps required');
 need(typeof p.campaignFirstClearOnly==='boolean','Explicit campaign first-clear policy required');
 if(p.allowQualifiedConcessionWin!==undefined)need(typeof p.allowQualifiedConcessionWin==='boolean','Invalid concession rule');
 if(p.rankedOpponentContact!==undefined)need(typeof p.rankedOpponentContact==='boolean','Invalid ranked opponent contact rule');
 if(p.ranked!==undefined)need(p.ranked.enabled===true&&p.ranked.maxWinsPerOpponentDay===LIVE_REWARD_POLICY.ranked.maxWinsPerOpponentDay,'Unsupported ranked trophy policy');
 if(p.rewardModes.includes('ranked-ai'))need(p.ranked?.enabled===true&&Object.entries(LIVE_REWARD_POLICY.ranked.ai).every(([key,value])=>p.ranked?.ai?.[key]===value),'Invalid ranked AI earning policy');
 const d=p.drops;need(obj(d)&&pos(d.slots)&&d.slots<=10&&typeof d.distinct==='boolean'&&typeof d.includeNeutral==='boolean'&&d.factionSource==='played-faction','Explicit chest slot rule required');
 if(d.deckFocusedSlots!==undefined)need(nat(d.deckFocusedSlots)&&d.deckFocusedSlots<d.slots,'Invalid played-deck slot rule');
 if(d.arenaTierUnlocks!==undefined)need(typeof d.arenaTierUnlocks==='boolean','Invalid arena card availability rule');
 need(TIERS.every(k=>nat(d.weights?.[k]))&&pos(TIERS.reduce((n,k)=>n+d.weights[k],0))&&TIERS.reduce((n,k)=>n+d.weights[k],0)<=1000000,'Invalid rarity weights');
 for(const k of TIERS){const a=d.copies?.[k];need(Array.isArray(a)&&a.length===2&&pos(a[0])&&pos(a[1])&&a[0]<=a[1]&&a[1]<=100,'Invalid copy range for '+k);}
 need(obj(p.research)&&typeof p.research.accrueWhenUnpinned==='boolean'&&p.research.pinSwitchPolicy==='carry','Explicit targeted Research Points decision required');
 // Preserve the actual tested copy and XP/research curves. No new currency.
 if(p.status==='approved')need(c.releaseChecked===true,'A release-checked progression catalog is required for approved reward policy');
 need(pos(c.rules.stampCost)&&pos(c.rules.stampWin)&&nat(c.rules.stampLoss)&&TIERS.every(k=>pos(c.rules.researchCopies[k]))&&Array.isArray(c.rules.generalXPThresholds)&&pos(c.rules.generalXPWin),'Existing Research/General curve required');
 return copy(p);
}
export function validateChestLedger(profile,c){
 validateCollection(profile,c);
 if(profile.ranked!==undefined)validateRankedProgress(profile.ranked);
 if(profile.chestLedger===undefined){
  need(!Object.values(profile.ranked?.claims||{}).some(r=>r.chestId),'Missing earned ranked chest ledger');
  return profile;
 }
 const g=profile.chestLedger;
 need(obj(g)&&g.version===1&&['chests','settled','rewardDays','chestDays','rankedPairs','soloStages','campaignClears'].every(k=>obj(g[k])),'Unsupported chest ledger; saved data was not altered');
 for(const [id,x] of Object.entries(g.chests)){
  need(/^chest:[a-f0-9]{40}$/.test(id)&&x.id===id&&CHEST_TYPES[x.faction]?.type===x.type&&safeKey(x.sourceMatchId)&&nat(x.earnedAt)&&['unopened','opened'].includes(x.status)&&Array.isArray(x.sealedDrops)&&x.sealedDrops.length>0&&x.experience&&nat(x.experience.xpGranted),'Invalid earned chest');
  const seen=new Set();for(const d of x.sealedDrops){const r=card(c,d.id);need(!seen.has(d.id)&&pos(d.count)&&(r.faction===x.faction||r.faction==='neutral'&&x.neutralAllowed),'Invalid sealed reward');seen.add(d.id);}
  if(x.status==='opened'){
   need(nat(x.openedAt)&&x.openedAt>=x.earnedAt&&x.reveal?.chestId===id&&x.reveal.openedAt===x.openedAt&&Array.isArray(x.reveal.cards)&&x.reveal.cards.length===x.sealedDrops.length&&x.reveal.generalXP?.alreadyAwarded===true&&x.reveal.generalXP.xpGranted===x.experience.xpGranted,'Invalid opened chest receipt');
   for(const [i,row]of x.reveal.cards.entries()){
    const d=x.sealedDrops[i],actual=card(c,row.id);
    need(row.id===d.id&&row.count===d.count&&row.name===actual.name&&row.rarity===actual.rarity&&row.faction===actual.faction&&row.kind===actual.kind&&nat(row.copiesAdded)&&nat(row.wildcardsAdded)&&typeof row.recruited==='boolean','Opened reward differs from sealed cards');
   }
  }
  need(x.status==='opened'||!x.reveal,'An unopened chest may not contain a reveal receipt');
  if(x.sourceKind==='arena-milestone'){
   need(x.sourceMatchId==='rank-milestone:'+x.milestoneId&&profile.ranked?.claims?.[x.milestoneId]?.chestId===id,'Earned arena chest has no matching milestone receipt');
  }else need((x.sourceKind===undefined||x.sourceKind==='match')&&own(g.settled,x.sourceMatchId)?.chestId===id,'Earned chest has no matching settlement');
 }
 for(const r of Object.values(profile.ranked?.claims||{}))if(r.chestId)need(own(g.chests,r.chestId)?.milestoneId===r.id,'Ranked milestone chest missing');
 for(const [id,r]of Object.entries(g.settled)){
  need(safeKey(id)&&r.matchId===id&&r.sourceMatchId===id&&/^[a-f0-9]{64}$/.test(r.proofHash||'')&&MODES.has(r.kind)&&(r.kind==='ranked-ai'?rankedAiIdentity(r.opponentBotId):r.opponentBotId==null)&&['win','loss','draw'].includes(r.result)&&typeof r.eligible==='boolean'&&safeKey(r.policyId)&&nat(r.settledAt)&&r.generalXP?.alreadyAwarded===true&&nat(r.generalXP.xpGranted)&&r.research?.alreadyAwarded===true&&nat(r.research.pointsAfter)&&pos(r.research.goal)&&(r.chestId===null||own(g.chests,r.chestId)?.sourceMatchId===id),'Invalid durable settlement');
 }
 for(const key of ['rewardDays','chestDays','rankedPairs','soloStages'])for(const [k,n]of Object.entries(g[key]))need(safeKey(k)&&nat(n),'Invalid reward cap ledger');
 const ai=LIVE_REWARD_POLICY.ranked.ai;
 for(const [field,pattern,cap] of [['rankedAiDays',/^\d{4}-\d{2}-\d{2}$/,ai.maxRewardedMatchesPerDay],['rankedAiBots',/^\d{4}-\d{2}-\d{2}:[a-z0-9_-]{1,64}$/,ai.maxRewardedMatchesPerBotDay]]){
  if(g[field]!==undefined){need(obj(g[field]),'Invalid AI reward ledger');for(const [key,n] of Object.entries(g[field]))need(pattern.test(key)&&nat(n)&&n<=cap,'Invalid AI reward limit');}
 }
 for(const [k,v]of Object.entries(g.campaignClears))need(safeKey(k)&&v===true,'Invalid campaign reward receipt');
 return profile;
}
function extend(profile){if(!profile.chestLedger)profile.chestLedger=ledger();return profile.chestLedger;}
function randomPick(max,rng){const n=rng(max);need(nat(n)&&n<max,'Invalid private random draw');return n;}
function chooseWeighted(tiers,weights,rng){let left=randomPick(tiers.reduce((n,r)=>n+weights[r],0),rng);for(const r of tiers){if(left<weights[r])return r;left-=weights[r];}throw Error('Unreachable rarity draw');}
function planDrops(c,profile,p,faction,rng,{playedCardIds=null,allowNoPlayedDeck=false}={}){
 const unlocked=id=>!p.drops.arenaTierUnlocks||rewardCardAvailable(c,profile,id);
 const d=p.drops;
 // A signature without its recruited owner cannot be deposited under the current
 // collection rules. Rewards never grant access to another locked faction.
 let pool=c.playable.map(k=>c.byId[k]).filter(r=>r&&(r.kind==='crew'||r.kind==='spell')&&(r.faction===faction||d.includeNeutral&&r.faction==='neutral')&&(!r.ownerId||own(profile.items,r.ownerId))&&d.weights[r.rarity]>0&&unlocked(r.id)).sort((a,b)=>a.id.localeCompare(b.id,'en'));
 need(pool.length&&(!d.distinct||pool.length>=d.slots),'Not enough eligible cards for selected chest policy');
 const focus=d.deckFocusedSlots??0;
 if(focus&&!allowNoPlayedDeck)need(Array.isArray(playedCardIds)&&playedCardIds.length>0&&playedCardIds.length<=64&&playedCardIds.every(id=>safeKey(id)&&c.byId[id]?.collectible&&own(profile.items,id)),'Missing actual played deck for chest');
 const played=new Set(playedCardIds||[]),sum=new Map();
 for(let slot=0;slot<d.slots;slot++){
  const eligible=slot<focus&&played.size?pool.filter(row=>played.has(row.id)):pool;
  need(eligible.length>0,'No eligible played-deck card');
  const tiers=TIERS.filter(t=>d.weights[t]>0&&eligible.some(r=>r.rarity===t));
  const tier=chooseWeighted(tiers,d.weights,rng),candidates=eligible.filter(r=>r.rarity===tier),r=candidates[randomPick(candidates.length,rng)];
  const [a,b]=d.copies[tier],count=a+randomPick(b-a+1,rng);
  sum.set(r.id,add(sum.get(r.id)||0,count));
  if(d.distinct)pool=pool.filter(k=>k.id!==r.id);
 }
 return [...sum.entries()].map(([id,count])=>({id,count}));
}
// All deposits use exactly the preexisting claim operation. It consumes one
// copy to recruit new crew/cards, automatically unlocks associated signature
// access, and converts only surplus above copy budget into faction wildcards.
function depositViaClaim(c,s,id,count,grantId){
 const row=card(c,id);need(safeKey(grantId)&&!own(s.pending,grantId)&&pos(count),'Duplicate internal reward transaction');
 const before=s.items[id]?.copies||0,owned=has(s.items,id),wild=s.wildcards[row.faction]||0;
 const staged=copy(s);staged.pending[grantId]={grantId,choices:[{id,count}]};
 const next=applyCommand(c,staged,{type:'claim',grantId,choiceId:id});
 const effect={id,name:row.name,kind:row.kind,rarity:row.rarity,faction:row.faction,count,recruited:!owned,copiesAdded:next.items[id].copies-before,wildcardsAdded:(next.wildcards[row.faction]||0)-wild};
 return {next,effect};
}
function xpAward(c,s,proof,won,firstClear){
 const g=s.generals[proof.generalId],row=own(c.byId,proof.generalId);need(g&&row?.kind==='general'&&row.faction===proof.faction,'Played General unavailable');
 const before=g.xp,levelBefore=g.level;
 const grant=won?c.rules.generalXPWin:c.rules.generalXPLoss??0;
 const bonus=firstClear?c.rules.generalXPFirstClear??0:0;
 g.xp=Math.min(c.rules.generalXPThresholds.at(-1),add(g.xp,add(grant,bonus)));
 g.level=c.rules.generalXPThresholds.filter(x=>x<=g.xp).length;
 return {generalId:proof.generalId,name:row.name,xpGranted:g.xp-before,xpBefore:before,xpAfter:g.xp,levelBefore,levelAfter:g.level,alreadyAwarded:true};
}
function researchAward(c,prior,proof,won,p){
 let s=prior;const g=s.chestLedger,tracked=s.tracked;
 // Existing stamps are the one targeted Research Points counter. Preserve all
 // old unclaimed reward choices and any carried points; no spendable new currency.
 const before=s.stamps,goal=c.rules.stampCost,eligibleTarget=tracked&&(!p.drops.arenaTierUnlocks||rewardCardAvailable(c,s,tracked)),
  earned=eligibleTarget||p.research.accrueWhenUnpinned?(won?c.rules.stampWin:c.rules.stampLoss):0;
 s.stamps=add(s.stamps,earned);const rewards=[];
 if(eligibleTarget){
  const r=card(c,tracked);need(r.kind==='crew','Only crew may be pinned for research');
  // Normal curve awards at most one goal per battle, but preserve legacy saved
  // excess without silently destroying points. Any additional ready goals are
  // processed on later eligible settlements, avoiding unbounded transactions.
  if(s.stamps>=goal){
   s.stamps-=goal;s.earnedDrops=add(s.earnedDrops,1);
   const count=c.rules.researchCopies[r.rarity],{next,effect}=depositViaClaim(c,s,tracked,count,'chest-research:'+idFor(proof).slice(6));
   s=next;rewards.push(effect);
  }
 }
 const out={tracked,pointsBefore:before,pointsEarned:earned,pointsAfter:s.stamps,goal,rewards,alreadyAwarded:true};
 if(rewards.length)s.chestLedger.lastResearch={matchId:proof.matchId,...copy(out)};
 return {next:s,receipt:out};
}
function eligibility(profile,proof,p){
 const won=proof.winner===proof.seat;
 if(!p.rewardModes.includes(proof.kind))return {eligible:false,reason:'unrewarded-mode',won};
 if(!FINISH_REASONS.has(proof.resultReason)&&!(p.allowQualifiedConcessionWin&&proof.kind==='ranked'&&won&&proof.resultReason==='concession'))return {eligible:false,reason:'noncompetitive-result',won};
 if(!CHEST_TYPES[proof.faction]||!profile.campaign?.owned?.includes(proof.faction))return {eligible:false,reason:'locked-faction',won};
 if(!nat(proof.completedPlayerTurns)||proof.completedPlayerTurns<p.minimumTurns||proof.participationActions<p.minimumActions||proof.opponentParticipationActions<p.minimumOpponentActions||proof.endedAt-proof.startedAt<p.minimumElapsedMs||
   p.requireHostileContact&&!proof.contested||(p.requireOpponentHostileContact||p.rankedOpponentContact&&['ranked','ranked-ai'].includes(proof.kind))&&!proof.opponentContested)return {eligible:false,reason:'insufficient-participation',won};
 // Existing qualifying-loss gates remain a lower bound, not a new substitute
 // for the stricter configurable anti-farm policy.
 return {eligible:true,won};
}
const zeroXp=proof=>({generalId:proof.generalId,xpGranted:0,alreadyAwarded:true});
function zeroResearch(profile,c){return {tracked:profile.tracked,pointsBefore:profile.stamps,pointsEarned:0,pointsAfter:profile.stamps,goal:c.rules.stampCost,rewards:[],alreadyAwarded:true};}
function receiptFor(profile,proof,p,elig,extra={}){
 return {matchId:proof.matchId,sourceMatchId:proof.matchId,proofHash:proof.proofHash,kind:proof.kind,...(proof.kind==='ranked-ai'?{opponentBotId:proof.opponentBotId}:{}),stageId:proof.stageId??null,result:elig.won?'win':proof.winner===null?'draw':'loss',eligible:elig.eligible,reason:elig.reason??null,policyId:p.id,settledAt:proof.endedAt,...extra};
}
function validateProof(proof,c){
 const isAccount=x=>typeof x==='string'&&/^[a-z0-9_-]{3,20}$/.test(x);
 need(obj(proof)&&isAccount(proof.account)&&(proof.kind==='ranked'?isAccount(proof.opponentAccount)&&proof.opponentAccount!==proof.account:proof.opponentAccount===null)&&(proof.kind==='ranked-ai'?rankedAiIdentity(proof.opponentBotId):proof.opponentBotId==null)&&safeKey(proof.matchId)&&typeof proof.proofHash==='string'&&/^[a-f0-9]{64}$/.test(proof.proofHash)&&MODES.has(proof.kind)&&['S','N'].includes(proof.seat)&&['S','N',null].includes(proof.winner)&&nat(proof.startedAt)&&nat(proof.endedAt)&&proof.endedAt<=8640000000000000&&proof.endedAt>=proof.startedAt&&CHEST_TYPES[proof.faction]&&c.byId[proof.generalId]?.kind==='general'&&c.byId[proof.generalId].faction===proof.faction&&nat(proof.participationActions)&&nat(proof.opponentParticipationActions),'Invalid verified match receipt');
}
function hasUnpaidClear(ledger,stageId){
 let deferred=false;
 for(const r of Object.values(ledger.settled)){
  if(r.kind!=='arena'||r.stageId!==stageId||r.result!=='win')continue;
  if(r.firstClear)return false;
  if(r.stageCleared&&!r.eligible)deferred=true;
 }
 return deferred;
}
// Not a public API: accepts only the result of the canonical server journal.
// Caller must load it server-side, never deserialize a match proof from HTTP.
export function settleVerifiedReward(c,prior,proof,p,{rng=randomInt}={}){
 validateChestLedger(prior,c);validateProof(proof,c);
 const prev=prior.chestLedger?.settled?.[proof.matchId];
 if(prev){need(prev.proofHash===proof.proofHash,'Conflicting authority for already settled match');return {profile:prior,receipt:copy(prev)};}
 // Preserve all older collection receipts and prevent double reward if another
 // canonical settlement path already processed this same match ID.
 let s=copy(prior),g=extend(s),e=eligibility(s,proof,p);const day=dayOf(proof.endedAt);
 if(own(s.receipts,proof.matchId))e={...e,eligible:false,reason:'already-settled-previously'};
 if(e.eligible&&!e.won&&(proof.completedPlayerTurns<c.rules.minimumLossTurns||proof.participationActions<c.rules.minimumLossActions||!proof.contested))e={...e,eligible:false,reason:'nonqualifying-loss'};
 const rankEligible=e.eligible;
 // Route access depends on winning a qualified match, even after a payout cap.
 // This runs after participation and legacy receipt checks and inside the same
 // atomic settlement. Record the transition only once for this rival.
 const arenaWin=e.eligible&&e.won&&proof.kind==='arena'&&safeKey(proof.stageId);
 const stageCleared=arenaWin&&!s.stageClears.includes(proof.stageId);
 if(stageCleared)s.stageClears.push(proof.stageId);
 const ai=proof.kind==='ranked-ai',aiPair=ai?bucket(day,proof.opponentBotId):null;
 g.rankedAiDays??={};g.rankedAiBots??={};
 const pair=proof.kind==='ranked'?bucket(day,proof.opponentAccount):null,stage=proof.kind==='ranked'||ai?null:bucket(day,proof.kind,proof.stageId||proof.opponentFaction||'solo');
 if(e.eligible&&(g.rewardDays[day]||0)>=p.maxRewardedMatchesPerDay)e={...e,eligible:false,reason:'daily-match-cap'};
 if(e.eligible&&pair&&(g.rankedPairs[pair]||0)>=p.maxRankedPairPerDay)e={...e,eligible:false,reason:'ranked-opponent-cap'};
 if(e.eligible&&ai&&((g.rankedAiDays[day]||0)>=p.ranked.ai.maxRewardedMatchesPerDay||(g.rankedAiBots[aiPair]||0)>=p.ranked.ai.maxRewardedMatchesPerBotDay))e={...e,eligible:false,reason:'ranked-ai-cap'};
 if(e.eligible&&stage&&(g.soloStages[stage]||0)>=p.maxSoloStagePerDay)e={...e,eligible:false,reason:'solo-stage-cap'};
 if(e.eligible&&proof.kind==='campaign'&&p.campaignFirstClearOnly&&(!e.won||own(g.campaignClears,proof.stageId)))e={...e,eligible:false,reason:'campaign-first-clear-only'};
 let receipt;
 if(e.eligible){
  g.rewardDays[day]=add(g.rewardDays[day]||0,1);if(pair)g.rankedPairs[pair]=add(g.rankedPairs[pair]||0,1);
  if(ai){g.rankedAiDays[day]=add(g.rankedAiDays[day]||0,1);g.rankedAiBots[aiPair]=add(g.rankedAiBots[aiPair]||0,1);}
  if(stage)g.soloStages[stage]=add(g.soloStages[stage]||0,1);
  if(e.won)s.verifiedWins=add(s.verifiedWins,1);
  if(e.won&&proof.kind==='campaign')g.campaignClears[proof.stageId]=true;
  // Preserve a capped player's one-time bonus for the next eligible victory.
  // Only an explicit, unpaid clear can defer it. Existing saves with a prior
  // stage clear and no modern receipt must never be paid a second time.
  const firstClear=arenaWin&&(stageCleared||hasUnpaidClear(g,proof.stageId));
  if(firstClear){
   // Same first-clear partial recruitment choice as the existing Arena path,
   // using the actual opposing faction. Historical pending grants are retained.
   const choices=c.playable.filter(k=>c.byId[k].kind==='crew'&&c.byId[k].faction===proof.opponentFaction).sort((a,b)=>Number(!!s.items[a])-Number(!!s.items[b])||TIERS.indexOf(c.byId[a].rarity)-TIERS.indexOf(c.byId[b].rarity)||a.localeCompare(b,'en')).slice(0,3).map(id=>({id,count:1}));
   if(choices.length){const grantId='clear:'+proof.stageId;need(safeKey(grantId)&&!own(s.pending,grantId),'Duplicate first-clear reward');s.pending[grantId]={grantId,choices};}
  }
  const experience=xpAward(c,s,proof,e.won,firstClear);
  const r=researchAward(c,s,proof,e.won,p);s=r.next;g=s.chestLedger;
  let chest=null,chestReason=e.won?null:'no-chest-on-loss';
  if(e.won){
   if(p.maxChestsPerDay!==null&&(g.chestDays[day]||0)>=p.maxChestsPerDay)chestReason='daily-chest-cap';
   else if(p.maxUnopened!==null&&Object.values(g.chests).filter(x=>x.status==='unopened').length>=p.maxUnopened)chestReason='unopened-cap';
   else{
    const type=CHEST_TYPES[proof.faction],id=idFor(proof);need(!own(g.chests,id),'Duplicate chest identifier');
    // Roll once at grant; seal the real result. Delaying opening and retrying
    // the animation cannot reroll, and config changes do not reprice a chest.
    const sealedDrops=planDrops(c,s,p,proof.faction,rng,{playedCardIds:proof.playedCardIds});
    chest={id,...type,status:'unopened',earnedAt:proof.endedAt,sourceMatchId:proof.matchId,generalId:proof.generalId,experience:copy(experience),policyId:p.id,neutralAllowed:p.drops.includeNeutral,sealedDrops};
    g.chests[id]=chest;g.chestDays[day]=add(g.chestDays[day]||0,1);
   }
  }
  receipt=receiptFor(s,proof,p,e,{generalXP:experience,research:r.receipt,firstClear,chestId:chest?.id??null,chestReason});
 }else receipt=receiptFor(s,proof,p,e,{generalXP:zeroXp(proof),research:zeroResearch(s,c),firstClear:false,chestId:null,chestReason:e.reason});
 if(stageCleared)receipt.stageCleared=true;
 // Rank credit follows canonical participation (not the daily chest/XP
 // cap) and has its own per-opponent positive-win limit. Any completed
 // ranked loss may cost trophies; intentionally conceding cannot dodge it.
 if(p.ranked?.enabled&&['ranked','ranked-ai'].includes(proof.kind)){
  const rank=applyRankedResult(readRankedProgress(s),proof,rankEligible);
  s.ranked=rank.ranked;receipt.ranked=rank.receipt;
 }
 // No claim until the full collection + XP + research + immutable chest
 // ledger commit succeeds on the authoritative store's CAS.
 g.settled[proof.matchId]=receipt;
 if(!own(s.receipts,proof.matchId))s.receipts[proof.matchId]=proof.stageId||proof.kind;
 s.revision=add(s.revision,1);validateChestLedger(s,c);
 return {profile:s,receipt:copy(receipt)};
}
export function projectChest(x){
 if(!x)return null;
 const {id,type,faction,name,status,earnedAt,sourceMatchId,sourceKind,milestoneId,generalId,experience,openedAt,reveal}=x;
 return copy({id,type,faction,name,status,earnedAt,sourceMatchId,...(sourceKind?{sourceKind,milestoneId}:{}),generalId,experience,...(status==='opened'?{openedAt,reveal}:{})});
}
export function projectChestInventory(profile,c){
 validateChestLedger(profile,c);const g=profile.chestLedger;
 return {revision:profile.revision,chests:Object.values(g?.chests||{}).sort((a,b)=>Number(a.status==='opened')-Number(b.status==='opened')||b.earnedAt-a.earnedAt||a.id.localeCompare(b.id,'en')).map(projectChest),
   research:projectResearch(profile,c)};
}
export function projectResearch(profile,c){
 const r=profile.tracked&&own(c.byId,profile.tracked);
 return {tracked:profile.tracked,points:profile.stamps,goal:c.rules.stampCost,targetCopies:r?.kind==='crew'?c.rules.researchCopies[r.rarity]:null,lastReward:copy(profile.chestLedger?.lastResearch??null)};
}
export function openEarnedChest(c,prior,id,{now=Date.now()}={}){
 validateChestLedger(prior,c);check(safeKey(id),'Invalid chest id');
 const existing=own(prior.chestLedger?.chests||{},id);check(existing,'Chest not found',404);
 if(existing.status==='opened')return {profile:prior,chest:projectChest(existing),receipt:copy(existing.reveal)};
 need(nat(now)&&now>=existing.earnedAt,'Invalid server opening time');
 let s=copy(prior);const cards=[];
 for(const [index,d] of existing.sealedDrops.entries()){
  const {next,effect}=depositViaClaim(c,s,d.id,d.count,'chest-open:'+id.slice(6)+':'+index);
  s=next;cards.push(effect);
 }
 const x=s.chestLedger.chests[id];x.status='opened';x.openedAt=now;
 x.reveal={chestId:id,cards,generalXP:copy(x.experience),openedAt:now};
 s.revision=add(s.revision,1);validateChestLedger(s,c);
 return {profile:s,chest:projectChest(x),receipt:copy(x.reveal)};
}

// Arena milestone and entry operations share the *same* account CAS as
// the normal chest/research settlement. A chest reward is a genuine reserved
// sealed chest, not a fabricated match and not a player-provided amount.
export function claimArenaMilestone(c,prior,milestoneId,{now=Date.now(),rng=randomInt,policy=LIVE_REWARD_POLICY}={}){
 validateChestLedger(prior,c);
 const {milestone:m,already,faction}=rankedMilestoneEntitlement(prior,milestoneId);
 if(already)return {profile:prior,receipt:copy(already)};
 need(nat(now),'Invalid server milestone time');
 const s=copy(prior);s.ranked=copy(readRankedProgress(s));
 const receipt={id:m.id,arenaId:m.arenaId,kind:m.kind,faction,claimedAt:now,chestId:null,wildcardUnits:0};
 if(m.kind==='chest'){
  // No played match/General reward for a milestone chest. It uses the same
  // published broad-pool rarity and bundle values and can be opened immediately.
  const g=extend(s),general=c.content.generals.find(x=>x.faction===faction);
  need(g&&s.generals[general.id],'Missing milestone General identity');
  const current=s.generals[general.id],
   id='chest:'+createHash('sha256').update('rank-milestone:'+m.id).digest('hex').slice(0,40);
  need(!own(g.chests,id),'Duplicate milestone chest');
  const experience={generalId:general.id,name:general.name,xpGranted:0,xpBefore:current.xp,xpAfter:current.xp,levelBefore:current.level,levelAfter:current.level,alreadyAwarded:true};
  g.chests[id]={id,...CHEST_TYPES[faction],status:'unopened',earnedAt:now,sourceMatchId:'rank-milestone:'+m.id,sourceKind:'arena-milestone',milestoneId:m.id,generalId:general.id,experience,policyId:policy.id,neutralAllowed:policy.drops.includeNeutral,
    sealedDrops:planDrops(c,s,policy,faction,rng,{allowNoPlayedDeck:true})};
  receipt.chestId=id;
 }else{
  receipt.wildcardUnits=m.wildcardUnits;s.wildcards[faction]=add(s.wildcards[faction]||0,m.wildcardUnits);
 }
 s.ranked.claims[m.id]=receipt;s.revision=add(s.revision,1);validateChestLedger(s,c);
 return {profile:s,receipt:copy(receipt)};
}
export function enterRankedArena(c,prior,unlockId,{now=Date.now(),rng=randomInt,policy=LIVE_REWARD_POLICY}={}){
 validateChestLedger(prior,c);
 const ranked=readRankedProgress(prior),already=Object.values(ranked.entered).find(r=>r.unlockId===unlockId);
 if(already)return {profile:prior,receipt:copy(already)};
 const pending=pendingRankedUnlock(ranked);need(pending?.id===unlockId,'Arena entry is not earned');
 // Only one new earned arena at a time. Unclaimed rewards from the old arena
 // are deposited before advancing, so neither early entry nor refresh loses them.
 let s=prior;const autoClaims=[];
 for(const m of rankedArenaForProfile(prior).milestones)if(!own(ranked.claims,m.id)){
  const x=claimArenaMilestone(c,s,m.id,{now,rng,policy});s=x.profile;autoClaims.push(x.receipt);
 }
 const entry=recordRankedEntry(readRankedProgress(s),unlockId,now);s=copy(s);s.ranked=entry.ranked;
 s.ranked.entered[entry.receipt.arenaId].autoClaims=copy(autoClaims);
 s.revision=add(s.revision,1);validateChestLedger(s,c);
 return {profile:s,receipt:copy(s.ranked.entered[entry.receipt.arenaId])};
}
