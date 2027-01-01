import {requireRule as need,has,safeKey} from './catalog.js';
import {canonical,hasCombatReceipt} from './evidence.js';
import {validateReaction} from './reactions.js';
import {fortRows} from './fortifications.js';
import {digestJSON} from './family-digest.js';

const same=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
const validDigest=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const requireSet=(table,keys,label)=>{
 need(table&&Object.keys(table).length===keys.size&&[...keys].every(k=>has(table,k)),label+' coverage differs');
};

// Include the whole projection, not just branch IDs. Pricing, prerequisites,
// reserve flags, unit/card definitions and even flat levels are significant.
export function familyBindings(c){
 return {content:c.content,rules:c.rules,owners:c.owners,playable:c.playable,byId:c.byId};
}

export function familyRequirements(c,base,hooks){
 need(c.familyVersion===1&&c.releaseChecked===false&&!c.stageReport&&base.releaseChecked===true,'Family proof requires audited original release');
 need(c.rules.maxLevel===15&&same(c.rules,base.rules),'Invalid family rules');
 const native=new Map(),shared=new Set(),archived=new Set(),growth=new Set(),plays=new Set(),seen=new Set();
 const forts=fortRows(c.content,c.rules),expanded=Object.keys(forts).length>0;
 const counts={crew:0,signature:0,fort:0,shared:0,general:0,reserve:0,oldSpell:0,building:0};
 const originalIDs=new Set(Object.values(base.byId).flatMap(r=>r.milestones.flatMap(m=>m.choices.map(e=>e.id))));
 need(originalIDs.size===1740,'Original release branch count changed');
 need(c.source.size===Object.keys(c.byId).length,'Family source coverage differs');
 for(const [id,{kind,d}] of c.source){
  const row=c.byId[id],prior=base.byId[id],fort=forts[id];
  need(row?.id===id&&row.kind===kind,'Missing projected row '+id);
  if(kind==='building'){
   need(!row.collectible&&same(row,fort??prior),'Unexpected building progression '+id);
   counts.building++;continue;
  }
  need(row.collectible===true&&row.milestones.length===3,'Missing family milestones '+id);
  if(row.legacy){
   need(d.legacy===true&&row.trainable===false&&prior?.collectible,'Invalid retirement '+id);
   counts[kind==='crew'?'reserve':'oldSpell']++;
   const old=structuredClone(prior);
   for(const m of old.milestones)for(const e of m.choices){e.disabled=true;archived.add(e.id);}
   need(same(row,{...old,legacy:true,trainable:false}),'Altered archived choice '+id);
   continue;
  }
  const crew=kind==='crew',signature=kind==='spell'&&d.kind==='signature',changed=crew||signature||!!fort;
  counts[crew?'crew':signature?'signature':fort?'fort':kind==='general'?'general':'shared']++;
  need(!d.legacy&&row.trainable!==false&&row.grows.length>0,'Untrainable active row '+id);
  if(!changed){
   need(same(row,prior)&&same(d,base.source.get(id)?.d),'Shared choice requires new evidence '+id);
  }else if(fort){
   need(!prior&&same(row,fort),'Invalid construction progression '+id);
  }else if(crew){
   need(d.active===true&&row.signatureIds.length===1&&row.signatureIds[0]==='family_'+id,'Invalid family crew '+id);
   const kept=prior.grows.filter(g=>g.path==='maxHealth'||g.path==='basicAttack');
   if(kept.length)need(same(row.grows,kept),'Unreviewed growth change '+id);
   else need(['oracle','wisp','eclipse'].includes(id)&&row.grows.length===1&&row.grows[0].path==='maxHealth'&&
    row.grows[0].values.every((n,i)=>n===(i<5?3:4)),'Missing replacement growth '+id);
  }else{
   need(row.ownerId===d.actor&&id==='family_'+d.actor&&c.owners[id]===d.actor&&row.replaces===(base.byId[d.actor].signatureIds[0]??null),'Signature ownership changed '+id);
   plays.add(id);
  }
  for(const g of row.grows){
   const key=id+'/'+g.path;
   need(!growth.has(key)&&g.values.length===15&&g.values.at(-1)>g.values[0]&&g.values.every((v,i)=>Number.isSafeInteger(v)&&v>=0&&(!i||g.values[i-1]<=v)),'Invalid family growth '+key);
   growth.add(key);
  }
  const previous=signature?base.byId[row.replaces]:prior;
  const levels=fort??previous??base.byId[row.ownerId];
  for(const [i,m] of row.milestones.entries()){
   need(safeKey(m.id)&&m.level===levels.milestones[i].level&&m.choices.length===2,'Missing paired choices '+id);
   for(const [j,e] of m.choices.entries()){
    need(safeKey(e.id)&&!seen.has(e.id)&&!e.disabled&&hooks.has(e.hook)&&e.level===m.level&&e.milestoneId===m.id&&e.name&&e.summary,'Invalid or disabled family choice '+e.id);
    seen.add(e.id);
    if(!changed){shared.add(e.id);continue;}
    const old=previous?.milestones[i].choices[j];
    if(originalIDs.has(e.id)){
     need(crew&&same(e,old),'Changed semantics under original ID '+e.id);
    }else{
     need((fort||e.replaces===(old?.id??null))&&e.hook==='battle.reaction','Invalid replacement '+e.id);
     validateReaction(e.params);
    }
    for(const gate of e.requires||[]){
     const peer=c.byId[gate.id];
     need(peer?.collectible&&!peer.legacy&&(peer.ownerId===id||row.ownerId===gate.id)&&
      gate.atPeerMilestoneIndex===i&&gate.level===peer.milestones[i].level,'Unreachable family prerequisite '+e.id);
    }
    native.set(e.id,{row,m,e});
   }
  }
 }
 need(same(counts,{crew:90,signature:90,fort:expanded?12:0,shared:92,general:4,reserve:10,oldSpell:94,building:expanded?28:11}),'Incomplete family collection');
 need(native.size===1080+6*counts.fort&&shared.size===576&&archived.size===624&&growth.size===314+counts.fort,'Incomplete family proof obligations');
 return {native,shared,archived,growth,plays,excluded:new Set([...originalIDs].filter(id=>!seen.has(id)))};
}

export function validateFamilyProof(c,base,proof,pin,protocol,hooks){
 need(proof?.familyVersion===1&&proof.version===1&&proof.rulesId===c.rules.id&&proof.engineProtocol===protocol,'Missing or incompatible family combat evidence');
 const {native,growth,plays,excluded}=familyRequirements(c,base,hooks);
 requireSet(proof.cases,new Set(native.keys()),'Family combat');
 requireSet(proof.plays,plays,'Family signatures');
 requireSet(proof.growth,growth,'Family growth');
 requireSet(proof.excluded,excluded,'Retired choice');
 for(const [id,{row,m,e}] of native){
  need(hasCombatReceipt(proof,row,m,e,c.rules.id,protocol)&&validDigest(proof.cases[id].outcome),'Missing independently exercised family combat case '+id);
 }
 for(const id of plays){
  const r=proof.plays[id];
  need(Number.isSafeInteger(r?.plays)&&r.plays>0&&r.rejects===r.plays+6&&validDigest(r.observed),'Missing family signature outcome '+id);
 }
 for(const key of growth)need(validDigest(proof.growth[key]),'Missing family growth outcome '+key);
 for(const id of excluded)need(validDigest(proof.excluded[id]),'Missing exclusion control '+id);
 need(validDigest(proof.sources)&&proof.definitions===digestJSON(familyBindings(c)),'Stale family content, rules or upgrades');
 need(validDigest(pin)&&digestJSON(proof)===pin,'Unpinned or stale family combat evidence');
}
