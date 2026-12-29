// Collection schema, match rules and the training rollout have separate clocks.
// The original catalog provides a strict allowlist for pre-rollout choices.
import {has,requireRule as need} from './catalog.js';

export const TRAINING_VERSION=1;
export const trainingCatalog=c=>c.familyVersion===1&&!!c.legacyCatalog;
const crew=r=>r.kind==='crew'&&!r.legacy;
const contains=(row,id)=>row.milestones.some(m=>m.choices.some(e=>e.id===id));
const selected=(m,ids)=>m?.choices.find(e=>ids?.includes(e.id))?.id??null;

export function checkTrainingVersion(c,s){
 if(c.familyVersion!==1)return;
 const v=s.familyProgressionVersion;
 need(v===undefined||v===0||v===TRAINING_VERSION&&trainingCatalog(c),'Unsupported family progression version');
}

// An import can contain both generations of crew. A retired choice is valid
// only at its original level, on its original row and in its original slot.
// The active list can never carry two selections at one milestone.
function validChoices(ids,level,row,prior){
 if(!Array.isArray(ids)||new Set(ids).size!==ids.length)return false;
 const used=new Set();
 for(const id of ids){
  const index=row.milestones.findIndex((m,j)=>m.level<=level&&m.choices.some((e,k)=>
   e.id===id||prior&&e.replaces===id&&prior.milestones[j]?.level===m.level&&
    prior.milestones[j].id===m.id&&prior.milestones[j].choices[k]?.id===id));
  if(index<0||used.has(index))return false;
  used.add(index);
 }
 return true;
}
export function validTrainingItem(c,s,r,i){
 const original=trainingCatalog(c)&&crew(r)&&c.legacyCatalog.byId[r.id];
 if(has(i,'legacyEvolutions')&&(!original||!validChoices(i.legacyEvolutions,i.level,original)))return false;
 const importing=original&&!has(i,'legacyEvolutions')&&!s.familyProgressionVersion;
 return validChoices(i.unlockedEvolutions,i.level,r,importing&&original);
}

// Keep both receipt IDs and both physical balances. Only the family row is
// trainable. Legacy grants still increment the exact item named by the seal.
export function trainingRow(c,r){
 if(!trainingCatalog(c)||!r.legacy||!r.ownerId)return r;
 const target=c.byId[c.byId[r.ownerId].signatureIds[0]];
 return target?.replaces===r.id&&target.trainable?target:r;
}
export function trainingCopies(s,r){
 const n=(s.items[r.id]?.copies??0)+(r.trainable&&r.replaces?s.items[r.replaces]?.copies??0:0);
 need(Number.isSafeInteger(n)&&n>=0,'Invalid copy balance');
 return n;
}
export function spendCopies(s,r,n){
 const old=r.trainable&&r.replaces&&s.items[r.replaces],fromOld=old?Math.min(old.copies,n):0;
 if(fromOld)old.copies-=fromOld;
 s.items[r.id].copies-=n-fromOld;
}
export const remaining=(c,r,i)=>c.rules.costs[r.rarity].slice(i.level-1).reduce((a,b)=>a+b,0);
export function exchangeSurplus(c,s,r){
 const extra=trainingCopies(s,r)-remaining(c,r,s.items[r.id]);
 if(extra<=0)return;
 const units=(s.wildcards[r.faction]??0)+extra*(c.rules.wildcardUnit?.[r.rarity]??1);
 need(Number.isSafeInteger(units)&&units>=0,'Invalid wildcard balance');
 spendCopies(s,r,extra);
 s.wildcards[r.faction]=units;
}

// Called after link repair, inside the same single revision. Clone only rows
// we change. Never traverse nested receipts, pending commands or battle saves.
export function migrateTraining(c,s){
 checkTrainingVersion(c,s);
 if(!trainingCatalog(c))return s;
 const importing=s.familyProgressionVersion!==TRAINING_VERSION;
 let next=s;
 const edit=()=>{
  if(next===s)next={...s,items:{...s.items},familyProgressionVersion:TRAINING_VERSION};
  return next;
 };
 if(importing)edit();
 for(const [id,i] of Object.entries(s.items)){
  const r=c.byId[id];
  if(!r)continue;
  if(crew(r)&&importing){
   need(validTrainingItem(c,s,r,i),'Invalid unlocked evolution');
   if(has(i,'legacyEvolutions'))continue;
   const before=c.legacyCatalog.byId[id];
   const legacyEvolutions=i.unlockedEvolutions.filter(key=>contains(before,key));
   if(i.unlockedEvolutions.length){
    const unlockedEvolutions=i.unlockedEvolutions.filter(key=>contains(r,key));
    edit().items[id]={...i,legacyEvolutions,unlockedEvolutions};
   }
  }
  if(!r.replaces||!s.items[r.replaces])continue;
  const old=c.byId[r.replaces];
  need(r.trainable&&trainingRow(c,old)===r&&old.rarity===r.rarity&&old.faction===r.faction,'Invalid family training link');
  if(s.tracked===old.id)edit().tracked=id;
  // A mixed save can have two legitimate copy balances above the remaining
  // budget of the higher level. Apply the ordinary same-wallet surplus rule.
  if(trainingCopies(s,r)>remaining(c,r,i)){
   const out=edit();
   out.items[id]={...i};
   out.items[old.id]={...s.items[old.id]};
   if(out.wildcards===s.wildcards)out.wildcards={...s.wildcards};
   exchangeSurplus(c,out,r);
  }
 }
 return next;
}

export function priorSelection(c,s,r,index){
 if(!trainingCatalog(c))return null;
 if(r.replaces)return selected(c.byId[r.replaces].milestones[index],s.items[r.replaces]?.unlockedEvolutions);
 if(!crew(r))return null;
 const i=s.items[r.id];
 return selected(c.legacyCatalog.byId[r.id].milestones[index],i?.legacyEvolutions??(s.familyProgressionVersion?[]:i?.unlockedEvolutions));
}

// Re-selecting in family rules replaces an earned slot. It does not award
// another lifetime achievement for the same crew/order milestone.
export function evolutionCount(c,s){
 let count=Object.values(s.generals).reduce((n,i)=>n+i.unlockedEvolutions.length,0);
 for(const [id,i] of Object.entries(s.items)){
  const row=c.byId[id];
  count+=i.unlockedEvolutions.length;
  if(!trainingCatalog(c)||!row)continue;
  for(const [index,m] of row.milestones.entries()){
   if(!priorSelection(c,s,row,index))continue;
   if(row.replaces&&selected(m,i.unlockedEvolutions))count--;
   if(crew(row)&&!selected(m,i.unlockedEvolutions)&&i.legacyEvolutions)count++;
  }
 }
 return count;
}

// Read-only combat projection. Already recorded battles use their own exact
// initial state and never call this helper. No historical grants or writes.
export function legacyProfile(base,profile,{heist=false}={}){
 if(!profile?.items)return profile;
 const items={};
 for(const [id,i] of Object.entries(profile.items)){
  const row=base.byId[id];
  if(!row)continue;
  items[id]=i;
  if(row.kind!=='crew')continue;
  if(i.legacyEvolutions){
   const {legacyEvolutions=[],...rest}=i;
   items[id]={...rest,unlockedEvolutions:[...legacyEvolutions]};
  }
  if(heist)for(const key of row.signatureIds)if(!has(profile.items,key))
   items[key]={level:1,copies:0,unlockedEvolutions:[]};
 }
 return {...profile,items};
}
