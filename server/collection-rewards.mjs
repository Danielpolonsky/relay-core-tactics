// SERVER ONLY. Earned reward tracks: daily gift and challenges, weekly, faction
// and season milestones, and packs bought with earned Gold. Everything here runs
// inside the account's existing compare-and-set collection transaction. Rolls
// are sealed when granted. No client time, progress, amount or roll is accepted.
import {createHash,randomInt} from 'node:crypto';
import {has,obj,copy,safeKey,requireRule as need} from '../dist/progression/catalog.js';
import {ECONOMY,REWARD_SOURCES,periods,rollPool,rollCards,effectiveOdds,seasonName} from '../dist/progression/economy.js';
import {addGold} from '../dist/progression/collection.js';
import {accessFaction,isLegacy} from '../dist/progression/family-economy.js';
import {rewardCardAvailable} from './release-economy.mjs';
const nat=n=>Number.isSafeInteger(n)&&n>=0;
const add=(n,x)=>{need(nat(n)&&nat(x)&&Number.isSafeInteger(n+x),'Reward counter overflow');return n+x;};
const stop=message=>{throw Object.assign(Error(message),{status:409});};
const TRACK={week:ECONOMY.weekly,season:ECONOMY.season};
export const CHEST_TYPES=Object.freeze({
 robots:Object.freeze({type:'circuit',name:'Circuit Chest',faction:'robots'}),
 aliens:Object.freeze({type:'bloom',name:'Bloom Chest',faction:'aliens'}),
 squirrels:Object.freeze({type:'bramblefolk',name:'Bramblefolk Chest',faction:'squirrels'}),
 frost:Object.freeze({type:'rimebound',name:'Rimebound Chest',faction:'frost'})
});
const newRewards=()=>({version:1,clock:0,day:null,week:null,season:null,gift:null,daily:[],
 weekly:{points:0,claimed:[]},seasonal:{points:0,claimed:[]},reputation:{},packs:0});
const available=(c,p)=>id=>rewardCardAvailable(c,p,id);
export const poolFor=(c,p,gated=true)=>rollPool(c,p,gated?available(c,p):undefined);
// Published with every sealed chest, so its odds cannot differ from its rolls.
export const oddsFor=pool=>effectiveOdds(pool).map(({rarity,cards,percent})=>({rarity,cards,percent}));
export const chestId=(source,key)=>'chest:'+createHash('sha256').update(source+':'+key).digest('hex').slice(0,40);
export function validateRewards(g,c){
 if(g===undefined)return;
 const claims=(list,size)=>Array.isArray(list)&&new Set(list).size===list.length&&list.every(i=>nat(i)&&i<size);
 need(obj(g)&&g.version===1&&nat(g.clock)&&nat(g.packs)&&[g.day,g.week,g.season,g.gift].every(k=>k===null||safeKey(k))&&
  Array.isArray(g.daily)&&g.daily.every(q=>obj(q)&&['daily','card'].includes(q.kind)&&safeKey(q.id)&&nat(q.progress)&&nat(q.goal)&&q.goal>0&&typeof q.claimed==='boolean')&&
  // Track length may change between balance passes. Never lock out a save for it.
  [g.weekly,g.seasonal].every(t=>obj(t)&&nat(t.points)&&claims(t.claimed,100))&&
  obj(g.reputation)&&Object.entries(g.reputation).every(([f,t])=>has(CHEST_TYPES,f)&&obj(t)&&nat(t.points)&&claims(t.claimed,100)),
  'Unsupported reward ledger; saved data was not altered');
}
const homeFaction=p=>{const own=p.campaign?.owned||[];return own.includes(p.ranked?.rewardFaction)?p.ranked.rewardFaction:p.campaign?.starterFaction||own[0];};
// Seals the actual random result into a normal chest. It opens through the same
// exactly-once receipt as a battle chest.
export function grantRollChest(c,s,{source,key,rolls,at,rng,faction=homeFaction(s)}){
 const id=chestId(source,key),general=c.content.generals.find(g=>g.faction===faction),xp=s.generals[general.id],pool=poolFor(c,s);
 need(!has(s.chestLedger.chests,id),'Duplicate reward chest');
 s.chestLedger.chests[id]={id,...CHEST_TYPES[faction],status:'unopened',earnedAt:at,sourceMatchId:'claim:'+source+':'+key,sourceKind:source,
  generalId:general.id,experience:{generalId:general.id,name:general.name,xpGranted:0,xpBefore:xp.xp,xpAfter:xp.xp,levelBefore:xp.level,levelAfter:xp.level,alreadyAwarded:true},
  policyId:ECONOMY.id,neutralAllowed:true,rules:2,odds:oddsFor(pool),sealedDrops:rollCards(pool,rolls,rng)};
 return id;
}
const GIFT={rolls:ECONOMY.giftRolls,gold:ECONOMY.giftGold},CHALLENGE={rolls:ECONOMY.challengeRolls,gold:ECONOMY.challengeGold};
const ready=q=>!q.claimed&&q.progress>=q.goal;
const dailyId=(day,q)=>'daily:'+day+':'+q.kind;
function pickDaily(c,s,rng,previous){
 const pick=list=>{const n=rng(list.length);need(nat(n)&&n<list.length,'Invalid private random draw');return list[n];},old=k=>previous.find(q=>q.kind===k)?.id;
 const fresh=ECONOMY.daily.filter(x=>x.id!==old('daily')),task=pick(fresh);
 // Only a card this player can put in a deck today. Signatures follow their crew.
 const cards=c.playable.map(id=>c.byId[id]).filter(r=>!isLegacy(r)&&r.collectible&&(r.kind==='crew'||r.kind==='spell'&&!r.ownerId)&&has(s.items,r.id)&&
  (accessFaction(r)==='neutral'||s.campaign.owned.includes(accessFaction(r))));
 const others=cards.filter(r=>r.id!==old('card')),card=cards.length?pick(others.length?others:cards):null;
 return [{kind:'daily',id:task.id,goal:task.goal,progress:0,claimed:false},
  ...(card?[{kind:'card',id:card.id,goal:ECONOMY.cardGoal,progress:0,claimed:false}]:[])];
}
function payStep(c,s,step,options){
 if(step.gold)addGold(s,step.gold);
 return {gold:step.gold||0,rolls:step.rolls||0,chestId:step.rolls?grantRollChest(c,s,{...options,rolls:step.rolls}):null};
}
// True when a new UTC day has started for an account with a faction.
export function rewardsDue(p,now){
 return !!p.campaign?.owned?.length&&p.rewards?.day!==periods(Math.max(now,p.rewards?.clock||0)).day;
}
// Starts any new day, week or season on a private copy. Finished but unclaimed
// rewards become unopened chests and Gold first. The clock never moves back.
export function advanceRewards(c,s,now,rng=randomInt){
 need(nat(now),'Invalid server reward clock');
 if(!s.campaign?.owned?.length)return null;
 const g=s.rewards??=newRewards();s.chestLedger??=newLedger();
 g.clock=Math.max(g.clock,now);
 const p=periods(g.clock),at=g.clock;
 if(g.day!==p.day){
  for(const q of g.daily)if(ready(q))payStep(c,s,CHALLENGE,{source:q.kind,key:g.day,at,rng});
  g.daily=pickDaily(c,s,rng,g.daily);g.day=p.day;
 }
 for(const [key,track,period] of [['week','weekly',p.week],['season','seasonal',p.season]])if(g[key]!==period){
  if(g[key])TRACK[key].forEach((step,i)=>{if(g[track].points>=step.at&&!g[track].claimed.includes(i))payStep(c,s,step,{source:key,key:g[key]+':'+i,at,rng});});
  g[track]={points:0,claimed:[]};g[key]=period;
 }
 return g;
}
export const newLedger=()=>({version:1,chests:{},settled:{},rewardDays:{},chestDays:{},rankedPairs:{},rankedAiDays:{},rankedAiBots:{},soloStages:{},campaignClears:{},lastResearch:null});
// Called once per verified, eligible battle, inside the settlement transaction.
export function creditBattle(c,s,proof,won,rng){
 const g=advanceRewards(c,s,proof.endedAt,rng);if(!g)return null;
 const {win,loss,winGold,lossGold}=ECONOMY.battle,points=won?win:loss,gold=won?winGold:lossGold;
 const totals={wins:won?1:0,battles:1,...proof.actionTotals};
 for(const q of g.daily){
  const task=q.kind==='daily'&&ECONOMY.daily.find(x=>x.id===q.id),n=q.kind==='card'?proof.cardUses?.[q.id]:totals[task?.metric];
  q.progress=Math.min(q.goal,q.progress+(nat(n)?n:0));
 }
 g.weekly.points=add(g.weekly.points,points);g.seasonal.points=add(g.seasonal.points,points);
 const rep=g.reputation[proof.faction]??={points:0,claimed:[]};rep.points=add(rep.points,points);
 addGold(s,gold);
 return {gold,points};
}
// Reward IDs name an authored step in the current period. The server decides
// whether it is earned and what it pays.
export function claimReward(c,prior,id,now,rng=randomInt){
 const s=copy(prior),g=advanceRewards(c,s,now,rng);
 if(!g)stop('Choose your starter faction first');
 const at=g.clock,done=(paid)=>{s.revision=add(s.revision,1);return {profile:s,receipt:{type:'claimReward',id,...paid}};};
 const [kind,period,step]=String(id).split(':');
 if(kind==='gift'){
  if(id!=='gift:'+period||period!==g.day)stop('A new daily gift is ready. Refresh to claim it.');
  if(g.gift===g.day)stop('Today’s gift is already claimed.');
  g.gift=g.day;return done(payStep(c,s,GIFT,{source:'gift',key:g.day,at,rng}));
 }
 if(kind==='daily'){
  const q=id==='daily:'+period+':'+step&&period===g.day&&g.daily.find(q=>q.kind===step);
  if(!q)stop('This challenge has ended. Finished rewards moved to your chests.');
  if(q.claimed)stop('This challenge is already claimed.');
  if(!ready(q))stop('Finish this challenge first.');
  q.claimed=true;return done(payStep(c,s,CHALLENGE,{source:q.kind,key:g.day,at,rng}));
 }
 const rep=kind==='rep'&&has(CHEST_TYPES,period),track=rep?g.reputation[period]:kind==='week'&&period===g.week?g.weekly:kind==='season'&&period===g.season?g.seasonal:null;
 const steps=rep?ECONOMY.reputation:TRACK[kind],i=/^\d{1,2}$/.test(step||'')?Number(step):-1;
 if(!steps?.[i]||id!==kind+':'+period+':'+i)stop('This reward is not available. Refresh and try again.');
 if(!track)stop(rep?'Earn more reputation first.':'This track has ended. Finished rewards moved to your chests.');
 if(track.claimed.includes(i))stop('This reward is already claimed.');
 if(track.points<steps[i].at)stop('Earn more points to claim this reward.');
 track.claimed.push(i);
 return done(payStep(c,s,steps[i],{source:kind,key:period+':'+i,at,rng,...(rep?{faction:period}:{})}));
}
export function buyPack(c,prior,now,rng=randomInt){
 const s=copy(prior),g=advanceRewards(c,s,now,rng);
 if(!g)stop('Choose your starter faction first');
 if((s.gold??0)<ECONOMY.pack.cost)stop('Earn more Gold to open a pack.');
 s.gold-=ECONOMY.pack.cost;g.packs=add(g.packs,1);s.revision=add(s.revision,1);
 return {profile:s,receipt:{type:'buyPack',...payStep(c,s,{rolls:ECONOMY.pack.rolls},{source:'pack',key:String(g.packs),at:g.clock,rng}),gold:-ECONOMY.pack.cost}};
}
const track=(kind,period,t,steps)=>({points:t.points,goal:steps.at(-1).at,steps:steps.map((x,i)=>({id:kind+':'+period+':'+i,at:x.at,rolls:x.rolls||0,gold:x.gold||0,
 status:t.claimed.includes(i)?'claimed':t.points>=x.at?'ready':'locked'}))});
// Read-only account view. It holds no sealed result, only published odds.
export function projectRewards(c,p,now){
 if(!p.campaign?.owned?.length||!p.rewards)return null;
 const g=p.rewards,at=Math.max(now,g.clock),t=periods(at);
 const view={chests:Object.values(p.chestLedger?.chests||{}).filter(x=>x.status==='unopened').length,day:g.day,gold:p.gold??0,pack:{...ECONOMY.pack},
  endsIn:{day:t.dayEnds-at,week:t.weekEnds-at,season:t.seasonEnds-at},
  gift:{id:'gift:'+g.day,...GIFT,status:g.gift===g.day?'claimed':'ready'},
  daily:g.daily.map(q=>({id:dailyId(g.day,q),kind:q.kind,cardId:q.kind==='card'?q.id:null,task:q.kind==='daily'?q.id:null,progress:Math.min(q.progress,q.goal),goal:q.goal,...CHALLENGE,
   status:q.claimed?'claimed':ready(q)?'ready':'active'})),
  weekly:track('week',g.week,g.weekly,ECONOMY.weekly),
  season:{name:seasonName(g.season),...track('season',g.season,g.seasonal,ECONOMY.season)},
  reputation:p.campaign.owned.map(f=>({faction:f,...track('rep',f,g.reputation[f]||{points:0,claimed:[]},ECONOMY.reputation)})),
  odds:oddsFor(poolFor(c,p))};
 const steps=[view.gift,...view.daily,...view.weekly.steps,...view.season.steps,...view.reputation.flatMap(r=>r.steps)];
 return copy({...view,ready:steps.filter(x=>x.status==='ready').length});
}
export const sourceKinds=new Set(Object.keys(REWARD_SOURCES));
