// Relay launch-balance v1. This is a server-side policy; no client result,
// trophy total, drop table or wildcard count is taken from an HTTP request.
// No cash costs or opening timers. Gold is only ever earned. The cabinet's existing
// per-rarity price curve, General XP and Research Points stay unchanged.
import {ECONOMY,rollPool} from '../dist/progression/economy.js';
import {copy,obj,safeKey,requireRule as need} from '../dist/progression/catalog.js';
const freeze=x=>{for(const v of Object.values(x))if(v&&typeof v==='object'&&!Object.isFrozen(v))freeze(v);return Object.freeze(x);};
export const LIVE_REWARD_POLICY=freeze({
 id:'relay-earning-v2',status:'approved',rewardModes:['ranked','ranked-ai','solo','arena','campaign'],
 minimumTurns:4,minimumActions:3,minimumOpponentActions:2,minimumElapsedMs:45000,
 requireHostileContact:true,requireOpponentHostileContact:false,rankedOpponentContact:true,
 allowQualifiedConcessionWin:true,
 maxRewardedMatchesPerDay:40,maxRankedPairPerDay:3,maxSoloStagePerDay:3,
 // Never lose an earned chest because you have not opened your previous ones.
 // A normal player may earn many wins/day without needing to spend or wait.
 maxChestsPerDay:20,maxUnopened:null,campaignFirstClearOnly:true,
 drops:{slots:ECONOMY.chestRolls,independent:true,includeNeutral:true,factionSource:'unlocked-factions',
  arenaTierUnlocks:true,weights:ECONOMY.odds,copies:ECONOMY.copies},
 research:{accrueWhenUnpinned:false,pinSwitchPolicy:'carry'},
 ranked:{enabled:true,maxWinsPerOpponentDay:3,ai:{winTrophies:18,lossTrophies:8,maxWinsPerDay:10,maxWinsPerBotDay:2,maxRewardedMatchesPerDay:16,maxRewardedMatchesPerBotDay:4}}
});
export const RANKED_ARENAS=freeze([
 {id:'lily-pool',name:'Lily Pool',threshold:0,cap:4,theme:'lily-pool',maxNewRarity:'rare',milestones:[
  {id:'lily-pool-pouch',slot:0,name:'Card pouch',kind:'pouch',threshold:120,wildcardUnits:12},
  {id:'lily-pool-crystals',slot:1,name:'Faction wildcards',kind:'crystals',threshold:260,wildcardUnits:24},
  {id:'lily-pool-chest',slot:2,name:'Faction chest',kind:'chest',threshold:400}]},
 {id:'mushroom-grotto',name:'Mushroom Grotto',threshold:500,cap:6,theme:'mushroom-grotto',maxNewRarity:'epic',milestones:[
  {id:'mushroom-grotto-pouch',slot:0,name:'Card pouch',kind:'pouch',threshold:650,wildcardUnits:18},
  {id:'mushroom-grotto-crystals',slot:1,name:'Faction wildcards',kind:'crystals',threshold:850,wildcardUnits:36},
  {id:'mushroom-grotto-chest',slot:2,name:'Faction chest',kind:'chest',threshold:1050}]},
 {id:'tool-shed',name:'The Tool Shed',threshold:1200,cap:10,theme:'mushroom-grotto',maxNewRarity:'legendary',milestones:[
  {id:'tool-shed-pouch',slot:0,name:'Card pouch',kind:'pouch',threshold:1450,wildcardUnits:24},
  {id:'tool-shed-crystals',slot:1,name:'Faction wildcards',kind:'crystals',threshold:1800,wildcardUnits:48},
  {id:'tool-shed-chest',slot:2,name:'Faction chest',kind:'chest',threshold:2150}]},
 {id:'old-oak',name:'The Old Oak',threshold:2400,cap:15,theme:'mushroom-grotto',maxNewRarity:'legendary',milestones:[
  {id:'old-oak-pouch',slot:0,name:'Card pouch',kind:'pouch',threshold:2700,wildcardUnits:32},
  {id:'old-oak-crystals',slot:1,name:'Faction wildcards',kind:'crystals',threshold:3200,wildcardUnits:64},
  {id:'old-oak-chest',slot:2,name:'Faction chest',kind:'chest',threshold:3800}]},
 // The Old Oak already reaches the permanent collection ceiling. The final
 // crossing grants new milestones and a trophy floor, never extra levels.
 {id:'beacon-sound',name:'Beacon Sound',threshold:4200,cap:15,theme:'beacon-sound',maxNewRarity:'legendary',milestones:[
  {id:'beacon-sound-pouch',slot:0,name:'Card pouch',kind:'pouch',threshold:4650,wildcardUnits:40},
  {id:'beacon-sound-crystals',slot:1,name:'Faction wildcards',kind:'crystals',threshold:5200,wildcardUnits:80},
  {id:'beacon-sound-chest',slot:2,name:'Faction chest',kind:'chest',threshold:5800}]}
]);
export const RANKED_ARENA_CAPS=freeze(Object.fromEntries(RANKED_ARENAS.map(a=>[a.id,a.cap])));
const RARITIES=['common','uncommon','rare','epic','legendary'];
const FACTIONS=['robots','aliens','squirrels','frost'];
const nat=x=>Number.isSafeInteger(x)&&x>=0;
export const rankedAiIdentity=id=>typeof id==='string'&&/^[a-z0-9_-]{1,64}$/.test(id);
const own=(x,k)=>Object.prototype.hasOwnProperty.call(x,k);
const plus=(x,n)=>{need(nat(x)&&Number.isSafeInteger(x+n)&&x+n>=0,'Ranked balance overflow');return x+n;};
const dayOf=ms=>new Date(ms).toISOString().slice(0,10);
export const rankedArena=id=>RANKED_ARENAS.find(a=>a.id===id)||null;
const indexOf=id=>RANKED_ARENAS.findIndex(a=>a.id===id);
const nextArena=id=>RANKED_ARENAS[indexOf(id)+1]||null;
const arenaSummary=a=>a?{id:a.id,name:a.name,threshold:a.threshold,cap:a.cap,theme:a.theme}:null;
export const arenaForTrophies=trophies=>{
 need(nat(trophies),'Invalid trophies');return RANKED_ARENAS.filter(a=>a.threshold<=trophies).at(-1);
};
export const rankMatchArena=(a,b)=>{
 const x=rankedArena(a),y=rankedArena(b);need(x&&y,'Unknown verified ranked arenas');
 // Preserve the lower entered tier even when the level caps match.
 return x.cap===y.cap?(x.threshold<=y.threshold?x:y):x.cap<y.cap?x:y;
};
export const newRankedProgress=()=>({version:1,trophies:0,highTrophies:0,enteredArenaId:RANKED_ARENAS[0].id,entered:{},claims:{},pairWins:{},aiWinDays:{},aiBotWins:{},rewardFaction:null});
const milestoneById=id=>RANKED_ARENAS.flatMap(a=>a.milestones.map(m=>({...m,arenaId:a.id}))).find(m=>m.id===id)||null;
export function validateRankedProgress(s){
 need(obj(s)&&s.version===1&&nat(s.trophies)&&nat(s.highTrophies)&&s.highTrophies>=s.trophies&&rankedArena(s.enteredArenaId)&&s.trophies>=rankedArena(s.enteredArenaId).threshold&&
 obj(s.entered)&&obj(s.claims)&&obj(s.pairWins)&&(s.rewardFaction===null||FACTIONS.includes(s.rewardFaction)),'Invalid authoritative ranked progress');
 // Entry records cannot skip an arena or magically unlock a future arena.
 for(const a of RANKED_ARENAS.slice(1)){
  const r=s.entered[a.id],should=indexOf(a.id)<=indexOf(s.enteredArenaId);
  need(should?obj(r)&&r.unlockId==='rank-entry:'+a.id&&r.arenaId===a.id&&nat(r.enteredAt)&&nat(r.trophies)&&r.trophies>=a.threshold&&r.trophies<=s.highTrophies:!own(s.entered,a.id),'Invalid ranked entry receipt');
 }
 need(Object.keys(s.entered).every(id=>indexOf(id)>0),'Unknown ranked arena entry receipt');
 for(const [id,r] of Object.entries(s.claims)){
  const m=milestoneById(id);
  need(m&&r.id===id&&r.arenaId===m.arenaId&&r.kind===m.kind&&FACTIONS.includes(r.faction)&&nat(r.claimedAt)&&s.highTrophies>=m.threshold&&indexOf(m.arenaId)<=indexOf(s.enteredArenaId),'Invalid ranked milestone receipt');
  need(m.kind==='chest'?/^chest:[a-f0-9]{40}$/.test(r.chestId||'')&&r.wildcardUnits===0:r.chestId===null&&r.wildcardUnits===m.wildcardUnits,'Ranked milestone reward differs from its authored entitlement');
 }
 for(const [key,n] of Object.entries(s.pairWins))need(/^\d{4}-\d{2}-\d{2}:[a-z0-9_-]{3,20}$/.test(key)&&nat(n)&&n<=LIVE_REWARD_POLICY.ranked.maxWinsPerOpponentDay,'Invalid ranked pair limit');
 // These fields are optional for existing version-1 profiles and are
 // initialized only in the next durable settlement.
 const ai=LIVE_REWARD_POLICY.ranked.ai;
 for(const [field,pattern,cap] of [['aiWinDays',/^\d{4}-\d{2}-\d{2}$/,ai.maxWinsPerDay],['aiBotWins',/^\d{4}-\d{2}-\d{2}:[a-z0-9_-]{1,64}$/,ai.maxWinsPerBotDay]]){
  if(s[field]!==undefined){need(obj(s[field]),'Invalid ranked AI ledger');for(const [key,n] of Object.entries(s[field]))need(pattern.test(key)&&nat(n)&&n<=cap,'Invalid ranked AI credit limit');}
 }
 return s;
}
export function readRankedProgress(p){return p?.ranked===undefined?newRankedProgress():validateRankedProgress(p.ranked);}
export const rankedArenaForProfile=p=>rankedArena(readRankedProgress(p).enteredArenaId);
export function rankedTrophyDelta({result,arenaId,trophies,eligible,kind='ranked'}){
 const a=rankedArena(arenaId);need(a&&nat(trophies)&&trophies>=a.threshold&&['win','loss','draw'].includes(result)&&typeof eligible==='boolean'&&['ranked','ranked-ai'].includes(kind),'Invalid trophy settlement');
 // Only genuine contested wins earn trophies. Losing a real ranked game
 // including a surrender always costs trophies unless at the attained floor.
 const ai=kind==='ranked-ai'?LIVE_REWARD_POLICY.ranked.ai:null;
 return result==='win'?(eligible?(ai?.winTrophies??30):0):result==='loss'&&trophies>a.threshold?-Math.min(ai?.lossTrophies??12,trophies-a.threshold):0;
}
export const pendingRankedUnlock=s=>{
 const a=nextArena(s.enteredArenaId);
 return a&&s.highTrophies>=a.threshold?{id:'rank-entry:'+a.id,arena:arenaSummary(a),eligible:true}:null;
};
// Only the canonical journal's outcome can call this. The enclosing account
// receipt CAS deduplicates the matchId and prevents repeated application.
export function applyRankedResult(prior,proof,eligible){
 const s=copy(validateRankedProgress(prior)),result=proof.winner===proof.seat?'win':proof.winner===null?'draw':'loss';
 const isAI=proof.kind==='ranked-ai';
 need((proof.kind==='ranked'||isAI)&&['S','N'].includes(proof.seat)&&['S','N',null].includes(proof.winner)&&safeKey(proof.matchId)&&FACTIONS.includes(proof.faction)&&(isAI?proof.opponentAccount===null&&rankedAiIdentity(proof.opponentBotId):/^[a-z0-9_-]{3,20}$/.test(proof.opponentAccount||''))&&nat(proof.endedAt),'Invalid verified ranked result');
 // Per-opponent credit limits independent of chest cap. A win after
 // the limit has no positive effect, but a loss still has a fair cost.
 const day=dayOf(proof.endedAt),pair=day+':'+(isAI?proof.opponentBotId:proof.opponentAccount),before=s.trophies;
 s.aiWinDays??={};s.aiBotWins??={};
 const ai=LIVE_REWARD_POLICY.ranked.ai,
  rewarded=result==='win'&&eligible&&(isAI?(s.aiWinDays[day]||0)<ai.maxWinsPerDay&&(s.aiBotWins[pair]||0)<ai.maxWinsPerBotDay:(s.pairWins[pair]||0)<LIVE_REWARD_POLICY.ranked.maxWinsPerOpponentDay);
 if(rewarded){if(isAI){s.aiWinDays[day]=plus(s.aiWinDays[day]||0,1);s.aiBotWins[pair]=plus(s.aiBotWins[pair]||0,1);}else s.pairWins[pair]=plus(s.pairWins[pair]||0,1);}

 // Retain the original day buckets with match receipts so late recovery of
 // an old verified match cannot reset an earlier pair limit.
 const delta=rankedTrophyDelta({result,arenaId:s.enteredArenaId,trophies:before,eligible:rewarded,kind:proof.kind});
 s.trophies=plus(before,delta);s.highTrophies=Math.max(s.highTrophies,s.trophies);s.rewardFaction=proof.faction;
 return {ranked:validateRankedProgress(s),receipt:{trophiesBefore:before,trophiesAfter:s.trophies,change:delta,arenaId:s.enteredArenaId,pendingUnlockId:pendingRankedUnlock(s)?.id??null}};
}
export function rewardCardAvailable(c,profile,id,{arena=rankedArenaForProfile(profile)}={}){
 const row=c.byId[id];if(!row?.collectible||!['crew','spell'].includes(row.kind))return false;
 return own(profile.items||{},id)||RARITIES.indexOf(row.rarity)<=RARITIES.indexOf(arena.maxNewRarity);
}
export function newlyAvailableCardIds(c,profile,from,to){
 // Arena entry changes the rarity gate only. Keep the same faction and
 // signature ownership requirements as the player's actual chest rolls.
 return rollPool(c,profile,id=>rewardCardAvailable(c,profile,id,{arena:to})&&
  !rewardCardAvailable(c,profile,id,{arena:from})).map(row=>row.id);
}
export function projectArenaView(profile,catalog){
 const s=readRankedProgress(profile),current=rankedArena(s.enteredArenaId),next=nextArena(current.id),pending=pendingRankedUnlock(s);
 return {available:true,current:arenaSummary(current),next:arenaSummary(next),trophies:s.trophies,highTrophies:s.highTrophies,canPractice:true,
 milestones:current.milestones.map(m=>({id:m.id,slot:m.slot,name:m.name,kind:m.kind,threshold:m.threshold,status:own(s.claims,m.id)?'claimed':s.highTrophies>=m.threshold?'claimable':'locked'})),
 pendingUnlock:pending?{...pending,cards:newlyAvailableCardIds(catalog,profile,current,next)}:null};
}
export function rankedRewardFaction(profile){
 const s=readRankedProgress(profile),owned=profile.campaign?.owned||[],f=s.rewardFaction&&owned.includes(s.rewardFaction)?s.rewardFaction:profile.campaign?.starterFaction||owned[0];
 need(FACTIONS.includes(f)&&owned.includes(f),'Choose an unlocked faction first');
 return f;
}
export function rankedMilestoneEntitlement(profile,id){
 const s=readRankedProgress(profile),m=milestoneById(id);
 need(safeKey(id)&&m&&indexOf(m.arenaId)<=indexOf(s.enteredArenaId),'Unknown or locked arena reward');
 if(own(s.claims,id))return {milestone:m,already:s.claims[id],faction:s.claims[id].faction};
 need(s.highTrophies>=m.threshold,'Earn more trophies to claim this milestone');
 return {milestone:m,already:null,faction:rankedRewardFaction(profile)};
}
// The chest transaction module wraps entry and claims atomically so the
// player cannot accidentally skip or lose already-earned milestone rewards.
export function recordRankedEntry(prior,unlockId,now){
 const s=copy(validateRankedProgress(prior));need(safeKey(unlockId)&&nat(now),'Invalid arena entry');
 const id=unlockId.startsWith('rank-entry:')?unlockId.slice(11):'';
 if(own(s.entered,id))return {ranked:prior,receipt:copy(s.entered[id])};
 const p=pendingRankedUnlock(s);need(p&&p.id===unlockId,'Arena entry is not earned');
 const a=rankedArena(s.enteredArenaId);need(a.milestones.every(m=>own(s.claims,m.id)),'Claim prior earned arena milestones first');
 s.trophies=Math.max(s.trophies,p.arena.threshold);s.enteredArenaId=p.arena.id;s.entered[p.arena.id]={unlockId,arenaId:p.arena.id,trophies:s.trophies,enteredAt:now};
 return {ranked:validateRankedProgress(s),receipt:copy(s.entered[p.arena.id])};
}
