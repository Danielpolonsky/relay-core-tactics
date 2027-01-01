// Project the original checked or staged collection into family play. Opened
// receipts and wildcard balances depend on the original row.faction and name.
// Use accessFaction for today's roster, including cross-faction neutral crew.
import {copy,getPath,has,requireRule as need} from './catalog.js';
import {completeCrewBranches} from './family-branches.js';
import {fortRows} from './fortifications.js';
import {completeSignatureGrowth} from './signature-growth.js';
import {getRarity} from '../rarity.js';

export const accessFaction=row=>row.access??row.faction;
export const isLegacy=row=>row?.legacy===true;
export const canTrain=row=>!!row&&!isLegacy(row)&&row.trainable!==false;
// A crew member without a compatible training curve can still be discovered.
export const canDrop=(row,owned)=>!!row&&!isLegacy(row)&&(canTrain(row)||!owned&&!row.ownerId);

// Only options with a matching native trigger, payment and usable board
// effect survive. Exclude slots requiring retired spells, passengers or
// passive budgets that no longer exist. Each retained ID has a paired case.
const retained=new Set(`
coil.2.b loom.2.b loom.3.b glint.3.b
zip.1.a zip.1.b zip.2.a zip.2.b zip.3.b hook.3.b
rook.1.a rook.1.b rook.2.a rook.2.b rook.3.b bastion.3.b
ram.1.a ram.1.b ram.2.b ram.3.a ram.3.b
architect.1.b architect.2.a architect.3.b
vesper.1.b vesper.2.a vesper.2.b vesper.3.b
mycel.1.a mycel.1.b mycel.2.a mycel.2.b mycel.3.b
leech.1.a leech.1.b leech.2.a leech.3.b maw.2.b thorn.2.b
pip.1.a pip.1.b pip.2.a pip.2.b pip.3.b
flint.1.a flint.2.a flint.3.b
tuck.1.b tuck.2.a tuck.2.b tuck.3.b
burrow.2.b burrow.3.b oak.3.b waykeeper.3.b
scrapper.1.a scrapper.1.b scrapper.2.a scrapper.2.b scrapper.3.a scrapper.3.b
sleet.1.b sleet.2.a sleet.2.b sleet.3.b
icicle.2.a icicle.2.b icicle.3.b drift.3.b
`.trim().split(/\s+/));

// Each of these light crew lost its entire one-point growth budget when
// its passive changed. Keep the paid breakpoint, using a single HP like
// Pip, Kiro, Prism and Molt. Never infer a bonus from a new rule's text.
const replacements={
 wisp:['common','runners','passive.shield'],
 oracle:['uncommon','sporecasters','passive.spores'],
 eclipse:['epic','puppeteers','passive.spores']
};
function familyGrowth(row,u){
 const stats=row.grows.filter(g=>g.path==='maxHealth'||g.path==='basicAttack');
 if(!has(replacements,u.id))return stats;
 const [rarity,family,path]=replacements[u.id],g=row.grows[0];
 need(row.rarity===rarity&&row.family===family&&u.maxHealth===3&&u.basicAttack===1&&
  row.grows.length===1&&g.path===path&&g.values.length===15&&g.values.every((n,i)=>n===(i<5?1:2)),
  'Unexpected family growth budget: '+u.id);
 return [{path:'maxHealth',label:'Health',values:g.values.map(n=>u.maxHealth+n-g.values[0])}];
}

const factions=new Set(['robots','aliens','squirrels','frost']);
function disableChoices(row){
 for(const m of row.milestones)for(const e of m.choices)e.disabled=true;
}
function retire(prior){
 const row=copy(prior);
 disableChoices(row);
 return {...row,legacy:true,trainable:false};
}

export function familyCatalog({base,content}){
 need(base?.byId&&!base.familyVersion&&content?.familyVersion===1&&Array.isArray(content.characters)&&Array.isArray(content.cards),'Family content and original collection are required');
 const byId={...base.byId},owners={...base.owners},source=new Map();
 for(const [kind,defs] of [['crew',content.characters],['spell',content.cards],['general',content.generals],['building',content.buildings]]){
  for(const d of defs){
   need(!source.has(d.id),'Duplicate family definition: '+d.id);
   source.set(d.id,{kind,d});
  }
 }
 for(const [id,prior] of base.source)need(source.get(id)?.kind===prior.kind,'Missing collection definition: '+id);
 const forts=fortRows(content,base.rules);
 for(const [id,row] of Object.entries(forts)){
  need(!has(base.byId,id),'Construction overlaps the original collection: '+id);
  byId[id]=row;
 }
 const families=new Map(content.families.map(f=>[f.id,f]));
 for(const u of content.characters){
  const prior=has(base.byId,u.id)&&base.byId[u.id];
  need(prior?.kind==='crew','Family crew has no collection row: '+u.id);
  if(u.legacy){byId[u.id]=retire(prior);continue;}
  const family=families.get(u.familyId);
  need(u.active&&family?.faction===u.faction&&family.members.includes(u.id),'Invalid crew family: '+u.id);
  need(u.neutral===true?u.faction==='neutral':u.neutral===false&&factions.has(u.faction)&&u.faction===prior.faction,'Invalid family faction: '+u.id);
  need(u.signatureCardIds?.length===1&&u.signatureCardIds[0]==='family_'+u.id,'Active crew need one family signature: '+u.id);
  const row=copy(prior);
  row.access=u.faction;row.family=u.familyId;row.signatureIds=[...u.signatureCardIds];
  row.grows=familyGrowth(row,u);
  for(const g of row.grows)need(getPath(u,g.path)===g.values[0],'Family stats differ from the upgrade curve: '+u.id+' '+g.path);
  for(const m of row.milestones)for(const e of m.choices){
   if(!retained.has(e.id))e.disabled=true;
   else{
    need(!e.requires?.length,'Retained choice uses a retired order: '+e.id);
    // During projection disabled flags identify vacancies for the branch
    // library. A withheld retained slot must keep its ID and unavailable
    // hook. Restore the staging mask below before exposing any rows.
    if(base.stageReport&&e.disabled)delete e.disabled;
   }
  }
  row.trainable=row.grows.some(g=>g.values.at(-1)!==g.values[0]);
  byId[u.id]=row;
 }
 for(const d of content.cards){
  if(has(forts,d.id))continue;
  if(has(base.byId,d.id)){
   const prior=base.byId[d.id];
   need(prior.ownerId?d.kind==='signature'&&d.legacy===true&&prior.ownerId===d.actor:d.kind==='common'&&!d.legacy,'Unexpected release card state: '+d.id);
   if(d.legacy)byId[d.id]=retire(prior);
   continue;
  }
  const owner=byId[d.actor],rarity=getRarity('card',d.id);
  need(!d.legacy&&d.kind==='signature'&&owner?.kind==='crew'&&!owner.legacy&&owner.signatureIds[0]===d.id&&owner.access===d.faction,'Invalid family signature: '+d.id);
  const replaces=base.byId[d.actor].signatureIds[0]??null;
  need(rarity===(replaces?base.byId[replaces].rarity:owner.rarity),'Invalid signature rarity: '+d.id);
  owners[d.id]=d.actor;
  byId[d.id]={id:d.id,kind:'spell',name:d.name,ownerId:d.actor,faction:owner.faction,access:owner.access,family:owner.family,rarity,replaces,
   collectible:true,signatureIds:[],grows:[],milestones:[],trainable:false};
 }
 for(const row of Object.values(byId))if(row.kind==='crew'&&!row.legacy){
  need(byId[row.signatureIds[0]]?.ownerId===row.id,'Missing family signature: '+row.id);
 }
 completeCrewBranches({byId,base,content});
 completeSignatureGrowth({byId,base,content});
 const playable=Object.values(byId).filter(r=>r.collectible&&r.kind!=='general'&&!isLegacy(r)).map(r=>r.id).sort();
 // Legacy combat receipts cannot establish the new mechanics. Report disabled
 // choices accurately and keep approved policy blocked until full release proof.
 const result={...base,byId,owners,source,content,playable,familyVersion:1,legacyCatalog:base,releaseChecked:false};
 if(base.stageReport){
  // Partial staging opts into original slots explicitly. Signatures with no
  // predecessor and new construction cards require the complete original list.
  const allowed=new Set(base.stageReport.enabled);
  const full=allowed.size>0&&base.stageReport.disabled.length===0;
  for(const row of Object.values(byId))if((row.family||row.fort)&&!row.legacy){
   for(const m of row.milestones)for(const e of m.choices){
    if((row.fort||e.replaces===null)?full:allowed.has(e.replaces??e.id))continue;
    e.disabled=true;
    if(e.hook!=='staging.unavailable'){
     e.plannedHook=e.hook;e.hook='staging.unavailable';e.params={};
    }
   }
  }
  const choices=Object.values(byId).flatMap(r=>r.milestones.flatMap(m=>m.choices));
  result.stageReport={enabled:choices.filter(e=>!e.disabled).map(e=>e.id),disabled:choices.filter(e=>e.disabled).map(e=>e.id)};
 }
 return result;
}
