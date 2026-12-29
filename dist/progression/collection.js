// A local collection is deliberately distinct from a saved deck, arena path or account token.
// Every transaction is pure: rejection leaves all prior resources and existing games intact.
import {TRAINING_VERSION,trainingCatalog,checkTrainingVersion,validTrainingItem,trainingRow,
 trainingCopies,spendCopies,remaining,exchangeSurplus,priorSelection} from './family-save.js';
import {migrateCollection} from '../family/legacy.js';
import {requireRule as need,copy,safeKey,has,obj} from './catalog.js';
import {ECONOMY,unlockCost,upgradeGold,validateDiscovery} from './economy.js';
import {readyAchievement,validateAchievements} from './achievements.js';
import {accessFaction,canTrain,isLegacy} from './family-economy.js';
export const COLLECTION_SCHEMA=1;
const item=(c,id)=>{need(safeKey(id)&&has(c.byId,id)&&c.byId[id].collectible&&c.byId[id].kind!=='general','Not a collectible: '+id);return c.byId[id];};
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const add=(n,x)=>{need(nat(n)&&nat(x)&&Number.isSafeInteger(n+x),'Invalid copy balance');return n+x;};
const wildcardUnit=(c,r)=>c.rules.wildcardUnit?.[r.rarity]??1;
const blank=()=>({level:1,copies:0,unlockedEvolutions:[]});
const evoList=r=>r.milestones.flatMap(m=>m.choices);
// Refuse to take Gold, copies or points for a level that would do nothing.
const trainable=r=>need(canTrain(r),isLegacy(r)?'This card is in reserve. Its level and copies are saved.':'Training for this card is not available yet. Its copies are saved.');
const exclusive=(i,r)=>r.milestones.every(m=>m.choices.filter(ch=>i.unlockedEvolutions.includes(ch.id)).length<=1);
// Joining the collection from any trusted grant keeps discovery copies as upgrade copies.
function recruit(s,c,id){const row=item(c,id);if(row.ownerId)need(s.items[row.ownerId],'Recruit this crew member first');s.items[id]??=blank();if(row.kind==='crew')for(const k of row.signatureIds)if(c.byId[k]?.collectible)s.items[k]??=blank();
 const held=s.discovery?.[id];if(held){delete s.discovery[id];store(s,c,row,held);}}
// Trusted, idempotent acquisition: a starter deck gives access, never extra copies.
export function grantMissing(c,s,ids){for(const id of [...new Set(ids)].sort((a,b)=>+!!c.byId[a]?.ownerId-+!!c.byId[b]?.ownerId))recruit(s,c,id);return s;}
// Only an existing Campaign unlock qualifies. Seeing a card in a saved
// recipe, or pinning it for research, never confers faction ownership.
const additions={frost:['hail'],aliens:['fac_rupture']};
export function migrateStarters(c,s){
 s=migrateCollection(c,s);
 const campaign=s.campaign;
 if(campaign?.version!==1||!Array.isArray(campaign.owned))return s;
 const grants=[];
 // Only a prior Bloom unlock entitles the owner to the new starter
 // replacing Stalker. grantMissing also preserves held discovery copies.
 const starters=c.familyVersion===1?{...additions,aliens:[...additions.aliens,'brood']}:additions;
 for(const [faction,ids] of Object.entries(starters)){
  if(!campaign.owned.includes(faction))continue;
  for(const id of ids){
   const row=c.byId[id];
   if(!row?.collectible||row.faction!==faction||row.ownerId)continue;
   if(!has(s.items,id)||(row.signatureIds||[]).some(card=>c.byId[card]?.collectible&&!has(s.items,card)))grants.push(id);
  }
 }
 // A lower threshold or a new roster never strands saved discovery copies.
 const found=Object.entries(s.discovery||{}).filter(([id,n])=>has(c.byId,id)&&(has(s.items,id)||n>=unlockCost(c.byId[id]))).map(([id])=>id);
 if(!grants.length&&!found.length)return s;
 const next=copy(s);
 for(const id of found){const n=next.discovery[id];delete next.discovery[id];depositCopies(c,next,id,n);}
 grantMissing(c,next,grants);
 next.revision=add(s.revision,1);
 return validateCollection(next,c);
}
// Gold joined the economy after launch. An account saved before it receives the
// new-player balance, or enough for every upgrade its saved copies already
// reach, whichever is more. This runs once, because the balance then exists.
export function migrateGold(c,s){
 // Also covers bare device storage and verified provisioning without Campaign.
 s=migrateCollection(c,s);
 if(s.gold!==undefined)return s;
 let owed=0;
 for(const [id,i] of Object.entries(s.items)){
  const r=c.byId[id];
  if(trainingRow(c,r)!==r)continue;
  const costs=c.rules.costs[r.rarity];let level=i.level,copies=trainingCopies(s,r);
  while(level<c.rules.maxLevel&&copies>=costs[level-1]){copies-=costs[level-1];owed+=upgradeGold(level++);}
 }
 return {...s,gold:Math.max(ECONOMY.gold.start,owed),revision:add(s.revision,1)};
}
export function addGold(s,n){s.gold=add(s.gold??0,n);return s;}
export function newCollection(c,{starters=[]}={}){
 const s={version:COLLECTION_SCHEMA,revision:0,items:{},generals:Object.fromEntries(Object.values(c.byId).filter(r=>r.kind==='general'&&r.collectible).map(r=>[r.id,{level:1,xp:0,unlockedEvolutions:[]}])),wildcards:{},gold:ECONOMY.gold.start,achievements:[],tracked:null,verifiedWins:0,stamps:0,earnedDrops:0,stageClears:[],receipts:{},pending:{}};
 // A crew owns its signature even when a saved deck included multiple copies or another deck uses it.
 if(c.familyVersion===1)s.familyVersion=1;
 if(trainingCatalog(c))s.familyProgressionVersion=TRAINING_VERSION;
 grantMissing(c,s,starters);
 return s;
}
// Optional legacy imports read IDs only. They never mutate or gate existing decks, sandbox or room saves.
export function grandfatherDecks(c,decks=[]){
 const ids=new Set();for(const d of decks){if(!obj(d))continue;for(const id of [...(Array.isArray(d.characters)?d.characters:[]),...(Array.isArray(d.commonCards)?d.commonCards:[])])if(c.byId[id]?.collectible){if(c.byId[id].ownerId)ids.add(c.byId[id].ownerId);ids.add(id);}}
 return [...ids];
}
export function validateCollection(s,c){
 need(obj(s)&&s.version===COLLECTION_SCHEMA,'Unsupported collection version; saved data was not changed');
 need(nat(s.revision)&&nat(s.verifiedWins)&&nat(s.stamps)&&nat(s.earnedDrops)&&obj(s.items)&&obj(s.wildcards)&&obj(s.receipts)&&obj(s.pending)&&Array.isArray(s.stageClears),'Invalid collection');
 checkTrainingVersion(c,s);
 for(const [k,v] of Object.entries(s.items)){const r=item(c,k);need(nat(v?.level)&&v.level>=1&&v.level<=c.rules.maxLevel&&nat(v.copies)&&Array.isArray(v.unlockedEvolutions)&&new Set(v.unlockedEvolutions).size===v.unlockedEvolutions.length,'Invalid item state: '+k);
  need(!r.ownerId||has(s.items,r.ownerId),'Signature without crew');need(trainingCatalog(c)?validTrainingItem(c,s,r,v):exclusive(v,r)&&v.unlockedEvolutions.every(x=>evoList(r).some(e=>e.id===x&&v.level>=e.level)),'Invalid unlocked evolution');}
 validateDiscovery(s.discovery,c);validateAchievements(s.achievements);
 need(s.gold===undefined||nat(s.gold),'Invalid Gold balance');
 need(obj(s.generals),'Missing individual General XP records');
 for(const [id,v] of Object.entries(s.generals)){const r=c.byId[id];need(r?.kind==='general'&&r.collectible&&nat(v.xp)&&nat(v.level)&&v.level>=1&&v.level<=c.rules.maxLevel&&v.level===c.rules.generalXPThresholds.filter(n=>n<=v.xp).length&&Array.isArray(v.unlockedEvolutions)&&new Set(v.unlockedEvolutions).size===v.unlockedEvolutions.length&&exclusive(v,r)&&v.unlockedEvolutions.every(k=>evoList(r).some(e=>e.id===k&&e.level<=v.level)),'Invalid individual General progression');}
 for(const [k,n] of Object.entries(s.wildcards))need(safeKey(k)&&nat(n),'Invalid faction wildcard balance');
 need(s.tracked===null||c.byId[s.tracked]?.collectible,'Invalid research target');need(s.stageClears.every(safeKey)&&new Set(s.stageClears).size===s.stageClears.length,'Invalid clears');
 for(const [id,g] of Object.entries(s.pending))need(safeKey(id)&&g.grantId===id&&Array.isArray(g.choices)&&g.choices.length&&g.choices.every(x=>c.byId[x.id]?.collectible&&nat(x.count)&&x.count>0),'Invalid unclaimed reward');
 return s;
}
function gate(e,s){return (e.requires||[]).filter(x=>(s.items[x.id]?.level||s.generals[x.id]?.level||0)<x.level);}
export function viewItem(c,s,id){
 const r=c.byId[id];need(r,'Unknown item');const isGeneral=r.kind==='general',i=(isGeneral?s.generals:s.items)[id],level=i?.level||0,L=c.rules.maxLevel;
 const nav=Math.max(level,1),cost=!isGeneral&&i&&level<L&&canTrain(r)?c.rules.costs[r.rarity][level-1]:null,gold=cost===null?null:upgradeGold(level),held=s.gold??0;
 const gates=Object.entries(r.levelGates||{}).filter(([l])=>+l===level+1).flatMap(([,g])=>gate({requires:g},s));
 const evos=evoList(r).map(e=>({...copy(e),unlocked:!!i?.unlockedEvolutions.includes(e.id),requirements:gate(e,s),linkedRequirements:(e.requires||[]).map(g=>({...g,itemName:c.byId[g.id]?.name,currentLevel:(s.items[g.id]||s.generals[g.id])?.level||0,met:!gate({requires:[g]},s).length})),ready:!e.disabled&&!!i&&level>=e.level&&!i.unlockedEvolutions.includes(e.id)&&!gate(e,s).length}));
 const milestones=r.milestones.map((m,index)=>{const choices=evos.filter(e=>e.milestoneId===m.id),selectedId=choices.find(e=>e.unlocked)?.id||null;
  for(const e of choices){e.active=e.unlocked&&!e.disabled;if(selectedId&&c.rules.allowRespec===false)e.ready=false;}
  const legacySelectedId=priorSelection(c,s,r,index);
  return {id:m.id,level:m.level,name:m.name,selectedId,...(legacySelectedId?{legacySelectedId,needsReselection:!selectedId}:{}),ready:choices.some(e=>e.ready),choices};});
 const copiesOwned=isGeneral?0:trainingCopies(s,r);
 const growth=r.grows.map(g=>({path:g.path,label:g.label,current:g.values[nav-1],next:nav<L?g.values[nav]:null}));
 return {itemId:id,itemKind:r.kind,readiness:!r.collectible?'reference':c.releaseChecked?'release-checked':'staged',currency:isGeneral?'generalXP':'copies',xp:isGeneral?(i?.xp??0):null,xpNeeded:isGeneral&&i&&level<L?c.rules.generalXPThresholds[level]-i.xp:null,name:r.access?c.source.get(id).d.name:r.name,rarity:r.rarity,faction:accessFaction(r),...(r.access||isLegacy(r)?{legacy:isLegacy(r),trainable:canTrain(r),family:r.family??null,wildcardFaction:r.faction}:{}),crewId:r.ownerId,signatureIds:[...r.signatureIds],level,maxLevel:L,copiesOwned,copiesRequired:cost,goldRequired:gold,goldOwned:held,discoveryCopies:i||isGeneral||r.ownerId?0:s.discovery?.[id]||0,discoveryRequired:isGeneral||r.ownerId||!r.collectible||isLegacy(r)?null:unlockCost(r),wildcardsAvailable:isGeneral?0:Math.floor((s.wildcards[r.faction]||0)/wildcardUnit(c,r)),wildcardUnitsPerCopy:isGeneral?0:wildcardUnit(c,r),wildcardUnitsOwned:isGeneral?0:s.wildcards[r.faction]||0,status:!r.collectible?'reference':!i?'locked':level===L?'max':gates.length||!canTrain(r)?'gated':isGeneral?'training':copiesOwned>=cost&&held>=gold?'ready':'collecting',requirements:gates.map(copy),tracked:s.tracked===id,currentStats:growth.map(g=>({path:g.path,label:g.label,value:g.current})),nextStats:growth.map(g=>({path:g.path,label:g.label,value:g.next})),growth,milestones,evolutions:evos,nextEvolution:milestones.find(m=>!m.selectedId)?.choices[0]||null};
}
// Extras count toward later levels. Surplus over the total remaining copy budget becomes same-faction wildcards.
function deposit(s,c,id,n){need(nat(n)&&n>0,'Invalid reward');const r=item(c,id);
 if(!s.items[id]){
  const linked=trainingRow(c,r);
  recruit(s,c,id);
  if(linked===r||!s.items[linked.id])n--;
 }
 store(s,c,r,n);
}
function store(s,c,r,n){
 const i=s.items[r.id],linked=trainingRow(c,r),target=s.items[linked.id]?linked:r;
 const left=remaining(c,target,s.items[target.id]);
 const keep=Math.min(Math.max(0,left-trainingCopies(s,target)),n);i.copies=add(i.copies,keep);if(n>keep)s.wildcards[r.faction]=add(s.wildcards[r.faction]||0,(n-keep)*wildcardUnit(c,r));
}
// Every new random or earned copy goes through this path. An unowned card fills
// its discovery bar first. Reaching the threshold unlocks it immediately and
// keeps the remainder for training. Older saved grants still use deposit().
export function depositCopies(c,s,id,n){
 need(nat(n)&&n>0,'Invalid reward');const r=item(c,id);
 const linked=trainingRow(c,r);
 if(linked!==r&&has(s.items,linked.id)&&!has(s.items,id))recruit(s,c,id);
 if(has(s.items,id)){store(s,c,r,n);return {unlocked:false};}
 need(!r.ownerId,'Unlock this crew member first');
 const required=unlockCost(r),before=s.discovery?.[id]||0,after=add(before,n);
 if(after<required){(s.discovery??={})[id]=after;return {unlocked:false,before,after,required};}
 if(before)delete s.discovery[id];
 recruit(s,c,id);if(after>required)store(s,c,r,after-required);
 return {unlocked:true,before,after,required};
}
// Only cards already in the collection can be trained. A pin saved under older
// rules on a card that is still undiscovered is cleared. Its points are kept.
export function normalizePin(s){
 return s.tracked&&!has(s.items,s.tracked)?{...s,tracked:null,revision:add(s.revision,1)}:s;
}
// Copies a card can still hold before extras turn into faction wildcards.
export function copyRoom(c,s,id){
 const i=s.items[id],r=c.byId[id];if(!i||!canTrain(r))return 0;
 return Math.max(0,remaining(c,r,i)-trainingCopies(s,r));
}
// Points pay out whole goals. Used by battles and by the surplus exchange.
// While a saved pin cannot be trained, its points wait for the next target.
export function payTraining(c,s,points){
 const goal=c.rules.stampCost,row=s.tracked&&c.byId[s.tracked];s.stamps=add(s.stamps,points);
 let count=0;
 if(row&&canTrain(row)&&has(s.items,s.tracked))while(s.stamps>=goal){s.stamps-=goal;s.earnedDrops=add(s.earnedDrops,1);count+=c.rules.researchCopies[row.rarity];}
 if(!count)return null;
 const copies=s.items[row.id].copies,wild=s.wildcards[row.faction]||0;store(s,c,row,count);
 return {id:row.id,name:row.name,kind:row.kind,rarity:row.rarity,faction:row.faction,count,recruited:false,copiesAdded:s.items[row.id].copies-copies,wildcardsAdded:(s.wildcards[row.faction]||0)-wild};
}
function addChoice(s,c,id,choices){need(safeKey(id)&&!has(s.pending,id),'Duplicate grant');const ids=new Set(),clean=[];for(const x of choices){item(c,x.id);if(ids.has(x.id)||c.byId[x.id].ownerId&&!s.items[c.byId[x.id].ownerId])continue;need(nat(x.count)&&x.count>0,'Bad reward');ids.add(x.id);clean.push({id:x.id,count:x.count});}need(clean.length,'No eligible choices');s.pending[id]={grantId:id,choices:clean};}
export function applyCommand(c,prior,a){
 validateCollection(prior,c);const s=copy(trainingCatalog(c)?migrateCollection(c,prior):prior);need(obj(a),'Missing action');if(a.type==='track'){if(a.id!==null){const r=item(c,a.id);need(has(s.items,a.id),'Unlock this card before researching it');trainable(r);}s.tracked=a.id;payTraining(c,s,0);}
 else if(a.type==='upgrade'){const r=item(c,a.id),i=s.items[a.id],v=viewItem(c,s,a.id);if(i)trainable(r);need(i&&v.copiesRequired!==null&&!v.requirements.length,'Upgrade unavailable');const use=a.wildcards??0;need(nat(use)&&use<=v.wildcardsAvailable&&use<=v.copiesRequired,'Invalid wildcard spend');need(v.copiesOwned>=v.copiesRequired-use,'Not enough copies');need(v.goldOwned>=v.goldRequired,'Not enough Gold');s.gold=v.goldOwned-v.goldRequired;spendCopies(s,r,v.copiesRequired-use);if(use)s.wildcards[r.faction]-=use*wildcardUnit(c,r);i.level++;
   exchangeSurplus(c,s,r);}
 else if(a.type==='evolve'){const i=c.byId[a.id]?.kind==='general'?s.generals[a.id]:s.items[a.id],v=viewItem(c,s,a.id),e=v.evolutions.find(e=>e.id===a.evolutionId||!a.evolutionId&&e.ready&&v.milestones.find(m=>m.id===e.milestoneId)?.choices.length===1);need(e?.ready,'Evolution unavailable or choose a branch');const same=v.milestones.find(m=>m.id===e.milestoneId);if(trainingCatalog(c)&&v.itemKind==='crew')i.legacyEvolutions??=[];
   i.unlockedEvolutions=i.unlockedEvolutions.filter(k=>!same.choices.some(ch=>ch.id===k));i.unlockedEvolutions.push(e.id);}
 else if(a.type==='claim'){need(safeKey(a.grantId)&&has(s.pending,a.grantId),'Reward already claimed or missing');const g=s.pending[a.grantId].choices.find(x=>x.id===a.choiceId);need(g,'Choice was not offered');deposit(s,c,g.id,g.count);delete s.pending[a.grantId];}
 else if(a.type==='exchange'){
  const units=s.wildcards[a.faction]||0,cost=ECONOMY.exchange.unitsPerPoint;
  need(safeKey(a.faction)&&nat(a.points)&&a.points>0&&a.points<=99,'Choose how many Research Points to buy');
  need(s.tracked&&has(s.items,s.tracked),'Pin a card to research first');trainable(c.byId[s.tracked]);need(units>=a.points*cost,'Not enough wildcards');need(copyRoom(c,s,s.tracked)>0,'This card already has every copy it needs. Research another card.');
  s.wildcards[a.faction]-=a.points*cost;payTraining(c,s,a.points);}
 else if(a.type==='achievement'){const t=readyAchievement(c,s,a.id);(s.achievements??=[]).push(t.id);addGold(s,t.gold);if(t.points)payTraining(c,s,t.points);}
 else throw Error('Unknown collection action');
 s.revision=add(s.revision,1);return validateCollection(s,c);
}
// Called by the arena settlement adapter, not by user-facing dispatch; an offline save is not a multiplayer proof.
export function settleArena(c,prior,outcome){return settleCompleted(c,prior,outcome,'arena');}
export function settleSolo(c,prior,outcome){return settleCompleted(c,prior,{...outcome,runValid:r=>r?.stageId==='solo',stageEligible:()=>true,firstClearChoices:[]},'solo');}
function settleCompleted(c,prior,{run,initial,commands,engine,runValid,stageEligible,researchPool=[],firstClearChoices=[]},origin){
 validateCollection(prior,c);const id=run?.runId,stage=run?.stageId;need(safeKey(id)&&safeKey(stage)&&runValid(run)&&stageEligible(stage),'Invalid or locked arena run');
 if(has(prior.receipts,id))return prior;
 // Replay the accepted commands from the immutable initial state, not a caller-supplied win flag / end screenshot.
 const actual=origin==='arena'?initial?.arenaRun:initial?.cabinetRun;need(initial?.mode==='solo'&&actual?.runId===id&&actual?.stageId===stage&&initial.phase==='actions'&&!initial.boardTest&&Array.isArray(commands),'Arena origin mismatch');
 let end=initial,humanActions=0,contested=false;for(const command of commands){
  const team=end.activeTeam;end=engine.apply(end,command,{record:false});
  if(team==='S'&&['basic','general','play','deploy','structure','travel','thaw'].includes(command.type))humanActions++;
  if(team==='S'&&end.events.some(e=>['damage','chill','freeze','spore','mark','root'].includes(e.type)&&
    (typeof e.unitId==='string'&&e.unitId.startsWith('N:')) && (e.type!=='damage'||e.amount>0&&(!e.sourceId||e.sourceId.startsWith('S:')))))contested=true;
 }need(end.phase==='ended','Match not complete');
 const s=copy(prior);s.receipts[id]=stage;const won=end.winner==='S',first=origin==='arena'&&won&&!s.stageClears.includes(stage);
 // No currency/XP on concession, abandonment, watching a replay or an idle sequence of End Turn.
 // Local campaign rewards are not a server-issued ranked or friend progression record.
 const earned=end.resultReason!=='concession'&&(won||c.rules.stampCost&&end.completedPlayerTurns>=c.rules.minimumLossTurns&&humanActions>=c.rules.minimumLossActions&&contested);
 if(earned){
  if(won)s.verifiedWins=add(s.verifiedWins,1);
  addGold(s,won?ECONOMY.battle.winGold:ECONOMY.battle.lossGold);
  const general=Object.values(initial.units||{}).find(u=>u.isGeneral&&u.team==='S'),progress=general&&s.generals[general.characterId];
  if(progress){const xp=(won?c.rules.generalXPWin:c.rules.generalXPLoss??0)+(first?c.rules.generalXPFirstClear??0:0);
   progress.xp=Math.min(c.rules.generalXPThresholds.at(-1),add(progress.xp,xp));progress.level=c.rules.generalXPThresholds.filter(x=>x<=progress.xp).length;}
  if(first){s.stageClears.push(stage);const owned=firstClearChoices.filter(x=>has(s.items,x.id)&&canTrain(c.byId[x.id]));if(owned.length)addChoice(s,c,'clear:'+stage,owned);}
  let drop=false;
  if(c.rules.stampCost){s.stamps=add(s.stamps,won?c.rules.stampWin:c.rules.stampLoss);drop=s.stamps>=c.rules.stampCost;if(drop)s.stamps-=c.rules.stampCost;}
  else drop=won&&s.verifiedWins%c.rules.winsPerDrop===0;
  if(drop){const eligible=k=>c.byId[k]?.collectible&&c.byId[k].kind!=='general'&&has(s.items,k)&&canTrain(c.byId[k]);
   let join=(researchPool.length?researchPool:c.playable).filter(eligible);
   // A retained arena list or pin can point entirely at retired cards.
   // Prefer another owned target. If none exists, keep the points banked.
   if(c.familyVersion&&!join.length)join=c.playable.filter(eligible);
   const rot=join.length?s.earnedDrops%join.length:0;
   const list=[...new Set([s.tracked,...join.slice(rot),...join.slice(0,rot)].filter(k=>k&&eligible(k)))].slice(0,3);
   if(!list.length&&c.familyVersion){
    if(c.rules.stampCost)s.stamps=add(s.stamps,c.rules.stampCost);
   }else{
    s.earnedDrops=add(s.earnedDrops,1);
    addChoice(s,c,'research:'+(c.rules.stampCost?s.earnedDrops:s.verifiedWins),list.map(k=>({id:k,count:c.rules.researchCopies?.[c.byId[k].rarity]??c.rules.copiesPerDrop})));
   }
  }
 }
 s.revision=add(s.revision,1);return validateCollection(s,c);
}
