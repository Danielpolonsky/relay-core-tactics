// A local collection is deliberately distinct from a saved deck, arena path or account token.
// Every transaction is pure: rejection leaves all prior resources and existing games intact.
import {requireRule as need,copy,safeKey,has,obj} from './catalog.js';
export const COLLECTION_SCHEMA=1;
const item=(c,id)=>{need(safeKey(id)&&has(c.byId,id)&&c.byId[id].collectible&&c.byId[id].kind!=='general','Not a collectible: '+id);return c.byId[id];};
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const add=(n,x)=>{need(nat(n)&&nat(x)&&Number.isSafeInteger(n+x),'Invalid copy balance');return n+x;};
const wildcardUnit=(c,r)=>c.rules.wildcardUnit?.[r.rarity]??1;
const blank=()=>({level:1,copies:0,unlockedEvolutions:[]});
const evoList=r=>r.milestones.flatMap(m=>m.choices);
const exclusive=(i,r)=>r.milestones.every(m=>m.choices.filter(ch=>i.unlockedEvolutions.includes(ch.id)).length<=1);
function recruit(s,c,id){const row=item(c,id);if(row.ownerId)need(s.items[row.ownerId],'Recruit this crew member first');s.items[id]??=blank();if(row.kind==='crew')for(const k of row.signatureIds)if(c.byId[k]?.collectible)s.items[k]??=blank();}
// Trusted, idempotent acquisition: a starter deck gives access, never extra copies.
export function grantMissing(c,s,ids){for(const id of [...new Set(ids)].sort((a,b)=>+!!c.byId[a]?.ownerId-+!!c.byId[b]?.ownerId))recruit(s,c,id);return s;}
// Only an existing Campaign unlock qualifies. Seeing a card in a saved
// recipe, or pinning it for research, never confers faction ownership.
const additions={frost:['hail'],aliens:['fac_rupture']};
export function migrateStarters(c,s){
 const campaign=s.campaign;
 if(campaign?.version!==1||!Array.isArray(campaign.owned))return s;
 const grants=[];
 for(const [faction,ids] of Object.entries(additions)){
  if(!campaign.owned.includes(faction))continue;
  for(const id of ids){
   const row=c.byId[id];
   if(!row?.collectible||row.faction!==faction||row.ownerId)continue;
   if(!has(s.items,id)||(row.signatureIds||[]).some(card=>c.byId[card]?.collectible&&!has(s.items,card)))grants.push(id);
  }
 }
 if(!grants.length)return s;
 const next=copy(s);
 grantMissing(c,next,grants);
 next.revision=add(s.revision,1);
 return validateCollection(next,c);
}
export function newCollection(c,{starters=[]}={}){
 const s={version:COLLECTION_SCHEMA,revision:0,items:{},generals:Object.fromEntries(Object.values(c.byId).filter(r=>r.kind==='general'&&r.collectible).map(r=>[r.id,{level:1,xp:0,unlockedEvolutions:[]}])),wildcards:{},tracked:null,verifiedWins:0,stamps:0,earnedDrops:0,stageClears:[],receipts:{},pending:{}};
 // A crew owns its signature even when a saved deck included multiple copies or another deck uses it.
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
 for(const [k,v] of Object.entries(s.items)){const r=item(c,k);need(nat(v?.level)&&v.level>=1&&v.level<=c.rules.maxLevel&&nat(v.copies)&&Array.isArray(v.unlockedEvolutions)&&new Set(v.unlockedEvolutions).size===v.unlockedEvolutions.length,'Invalid item state: '+k);
  need(!r.ownerId||has(s.items,r.ownerId),'Signature without crew');need(exclusive(v,r)&&v.unlockedEvolutions.every(x=>evoList(r).some(e=>e.id===x&&v.level>=e.level)),'Invalid unlocked evolution');}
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
 const nav=Math.max(level,1),cost=!isGeneral&&i&&level<L?c.rules.costs[r.rarity][level-1]:null;
 const gates=Object.entries(r.levelGates||{}).filter(([l])=>+l===level+1).flatMap(([,g])=>gate({requires:g},s));
 const evos=evoList(r).map(e=>({...copy(e),unlocked:!!i?.unlockedEvolutions.includes(e.id),requirements:gate(e,s),linkedRequirements:(e.requires||[]).map(g=>({...g,itemName:c.byId[g.id]?.name,currentLevel:(s.items[g.id]||s.generals[g.id])?.level||0,met:!gate({requires:[g]},s).length})),ready:!e.disabled&&!!i&&level>=e.level&&!i.unlockedEvolutions.includes(e.id)&&!gate(e,s).length}));
 const milestones=r.milestones.map(m=>{const choices=evos.filter(e=>e.milestoneId===m.id),selectedId=choices.find(e=>e.unlocked)?.id||null;
  for(const e of choices){e.active=e.unlocked&&!e.disabled;if(selectedId&&c.rules.allowRespec===false)e.ready=false;}
  return {id:m.id,level:m.level,name:m.name,selectedId,ready:choices.some(e=>e.ready),choices};});
 const growth=r.grows.map(g=>({path:g.path,label:g.label,current:g.values[nav-1],next:nav<L?g.values[nav]:null}));
 return {itemId:id,itemKind:r.kind,readiness:!r.collectible?'reference':c.releaseChecked?'release-checked':'staged',currency:isGeneral?'generalXP':'copies',xp:isGeneral?(i?.xp??0):null,xpNeeded:isGeneral&&i&&level<L?c.rules.generalXPThresholds[level]-i.xp:null,name:r.name,rarity:r.rarity,faction:r.faction,crewId:r.ownerId,signatureIds:[...r.signatureIds],level,maxLevel:L,copiesOwned:i?.copies||0,copiesRequired:cost,wildcardsAvailable:isGeneral?0:Math.floor((s.wildcards[r.faction]||0)/wildcardUnit(c,r)),wildcardUnitsPerCopy:isGeneral?0:wildcardUnit(c,r),wildcardUnitsOwned:isGeneral?0:s.wildcards[r.faction]||0,status:!r.collectible?'reference':!i?'locked':level===L?'max':gates.length?'gated':isGeneral?'training':i.copies>=cost?'ready':'collecting',requirements:gates.map(copy),tracked:s.tracked===id,currentStats:growth.map(g=>({path:g.path,label:g.label,value:g.current})),nextStats:growth.map(g=>({path:g.path,label:g.label,value:g.next})),growth,milestones,evolutions:evos,nextEvolution:milestones.find(m=>!m.selectedId)?.choices[0]||null};
}
// Extras count toward later levels. Surplus over the total remaining copy budget becomes same-faction wildcards.
function deposit(s,c,id,n){need(nat(n)&&n>0,'Invalid reward');const r=item(c,id);
 if(!s.items[id]){recruit(s,c,id);n--;}const i=s.items[id],left=c.rules.costs[r.rarity].slice(i.level-1).reduce((a,b)=>a+b,0);
 const keep=Math.min(Math.max(0,left-i.copies),n);i.copies=add(i.copies,keep);if(n>keep)s.wildcards[r.faction]=add(s.wildcards[r.faction]||0,(n-keep)*wildcardUnit(c,r));
}
function addChoice(s,c,id,choices){need(safeKey(id)&&!has(s.pending,id),'Duplicate grant');const ids=new Set(),clean=[];for(const x of choices){item(c,x.id);if(ids.has(x.id)||c.byId[x.id].ownerId&&!s.items[c.byId[x.id].ownerId])continue;need(nat(x.count)&&x.count>0,'Bad reward');ids.add(x.id);clean.push({id:x.id,count:x.count});}need(clean.length,'No eligible choices');s.pending[id]={grantId:id,choices:clean};}
export function applyCommand(c,prior,a){
 validateCollection(prior,c);const s=copy(prior);need(obj(a),'Missing action');if(a.type==='track'){if(a.id!==null)need(item(c,a.id).kind==='crew','Only crew can be pinned for research');s.tracked=a.id;}
 else if(a.type==='upgrade'){const r=item(c,a.id),i=s.items[a.id],v=viewItem(c,s,a.id);need(i&&v.copiesRequired!==null&&!v.requirements.length,'Upgrade unavailable');const use=a.wildcards??0;need(nat(use)&&use<=v.wildcardsAvailable&&use<=v.copiesRequired,'Invalid wildcard spend');need(i.copies>=v.copiesRequired-use,'Not enough copies');i.copies-=v.copiesRequired-use;if(use)s.wildcards[r.faction]-=use*wildcardUnit(c,r);i.level++;
   const left=c.rules.costs[r.rarity].slice(i.level-1).reduce((x,y)=>x+y,0);if(i.copies>left){s.wildcards[r.faction]=add(s.wildcards[r.faction]||0,(i.copies-left)*wildcardUnit(c,r));i.copies=left;}}
 else if(a.type==='evolve'){const i=c.byId[a.id]?.kind==='general'?s.generals[a.id]:s.items[a.id],v=viewItem(c,s,a.id),e=v.evolutions.find(e=>e.id===a.evolutionId||!a.evolutionId&&e.ready&&v.milestones.find(m=>m.id===e.milestoneId)?.choices.length===1);need(e?.ready,'Evolution unavailable or choose a branch');const same=v.milestones.find(m=>m.id===e.milestoneId);i.unlockedEvolutions=i.unlockedEvolutions.filter(k=>!same.choices.some(ch=>ch.id===k));i.unlockedEvolutions.push(e.id);}
 else if(a.type==='claim'){need(safeKey(a.grantId)&&has(s.pending,a.grantId),'Reward already claimed or missing');const g=s.pending[a.grantId].choices.find(x=>x.id===a.choiceId);need(g,'Choice was not offered');deposit(s,c,g.id,g.count);delete s.pending[a.grantId];}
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
  const general=Object.values(initial.units||{}).find(u=>u.isGeneral&&u.team==='S'),progress=general&&s.generals[general.characterId];
  if(progress){const xp=(won?c.rules.generalXPWin:c.rules.generalXPLoss??0)+(first?c.rules.generalXPFirstClear??0:0);
   progress.xp=Math.min(c.rules.generalXPThresholds.at(-1),add(progress.xp,xp));progress.level=c.rules.generalXPThresholds.filter(x=>x<=progress.xp).length;}
  if(first){s.stageClears.push(stage);if(firstClearChoices.length)addChoice(s,c,'clear:'+stage,firstClearChoices);}
  let drop=false;
  if(c.rules.stampCost){s.stamps=add(s.stamps,won?c.rules.stampWin:c.rules.stampLoss);drop=s.stamps>=c.rules.stampCost;if(drop)s.stamps-=c.rules.stampCost;}
  else drop=won&&s.verifiedWins%c.rules.winsPerDrop===0;
  if(drop){s.earnedDrops=add(s.earnedDrops,1);const eligible=k=>c.byId[k]?.collectible&&c.byId[k].kind!=='general';
   const pool=researchPool.length?researchPool:c.playable,tracked=s.tracked&&(c.byId[s.tracked]?.ownerId&&!s.items[c.byId[s.tracked].ownerId]?c.byId[s.tracked].ownerId:s.tracked);
   const join=pool.filter(k=>eligible(k)&&(!c.byId[k].ownerId||s.items[c.byId[k].ownerId])),rot=join.length?(s.earnedDrops-1)%join.length:0;
   const list=[...new Set([tracked,...join.slice(rot),...join.slice(0,rot)].filter(k=>k&&eligible(k)))].slice(0,3);
   addChoice(s,c,'research:'+(c.rules.stampCost?s.earnedDrops:s.verifiedWins),list.map(k=>({id:k,count:c.rules.researchCopies?.[c.byId[k].rarity]??c.rules.copiesPerDrop})));
  }
 }
 s.revision=add(s.revision,1);return validateCollection(s,c);
}
