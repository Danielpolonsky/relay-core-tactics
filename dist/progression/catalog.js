import {implicitBaseline,supportedGate} from './numbers.js';
import {validateReaction} from './reactions.js';
// Compile author-reviewed absolute values. Never infer stats from a rarity or from the word "damage".
export const TIERS = Object.freeze(['common','uncommon','rare','epic','legendary']);
export const MILESTONES = Object.freeze({maxLevel:15, evolutionLevels:[3,8], masteryLevel:15});
export function requireRule(ok, why){if(!ok)throw new Error(why);}
export const copy = x => structuredClone(x);
export const obj = (x) => !!x && typeof x==='object' && !Array.isArray(x);
export const has = (o,k) => Object.prototype.hasOwnProperty.call(o,k);
export const safeKey = x => typeof x==='string'&&/^[a-z0-9][a-z0-9_:.\-]{0,119}$/i.test(x)&&!['constructor','prototype','__proto__','toString','valueOf','hasOwnProperty','isPrototypeOf','propertyIsEnumerable','toLocaleString'].includes(x);
const int=(n,min=0)=>Number.isSafeInteger(n)&&n>=min;
// Only explicit balance paths; costs/range/durations/targets/moves must be reviewed as mechanics, not scaled.
const kinetic = /^(?:maxHealth|basicAttack|progression\.[a-zA-Z][a-zA-Z0-9]*|passive\.[a-zA-Z][a-zA-Z0-9]*|effect\.(?:[A-Za-z][A-Za-z0-9]*|ops\.\d+\.[A-Za-z][A-Za-z0-9]*)|ability\.ops\.\d+\.[a-zA-Z]+|building\.[a-zA-Z][a-zA-Z0-9]*)$/;
const forbidden=/energy|cost|range|duration|turns?|radius|distance|targets?|copies|who|requires|lifetime|owner|prototype|constructor|__proto__|deploy/i;
export const getPath=(o,p)=>p.split('.').reduce((v,k)=>v!=null&&has(v,k)?v[k]:undefined,o);
export function writePath(o,p,value){let v=o;const parts=p.split('.');for(const k of parts.slice(0,-1)){if(!has(v,k))v[k]={};v=v[k];}v[parts.at(-1)]=value;}
export function compileCatalog({content,rows,rules,rarities,virtual={},allowedHooks=new Set(),full=false}){
 requireRule(obj(content)&&Array.isArray(rows)&&obj(rules)&&typeof rules.id==='string'&&safeKey(rules.id),'Invalid progression configuration');
 const {maxLevel,evolutionLevels,masteryLevel}=rules;
 requireRule(int(maxLevel,2)&&maxLevel<=100&&int(masteryLevel,2)&&masteryLevel===maxLevel&&Array.isArray(evolutionLevels)&&evolutionLevels.every((x,i)=>int(x,2)&&x<maxLevel&&(!i||x>evolutionLevels[i-1])),'Invalid milestones');
 for(const t of TIERS)requireRule(Array.isArray(rules.costs?.[t])&&rules.costs[t].length===maxLevel-1&&rules.costs[t].every(c=>int(c,1))&&Number.isSafeInteger(rules.costs[t].reduce((a,b)=>a+b,0)),'Invalid copy curve: '+t);
 if(rules.stampCost!==undefined){
  requireRule(int(rules.stampCost,1)&&int(rules.stampWin,1)&&int(rules.stampLoss)&&rules.stampWin<=rules.stampCost&&rules.stampLoss<=rules.stampWin&&int(rules.minimumLossTurns,2)&&int(rules.minimumLossActions,1)&&TIERS.every(t=>int(rules.researchCopies?.[t],1)),'Invalid research-stamp cadence');
 }else requireRule(int(rules.winsPerDrop,1)&&int(rules.copiesPerDrop,1),'Invalid reward cadence');
 if(rules.wildcardUnit)requireRule(TIERS.every(t=>int(rules.wildcardUnit[t],1)&&int(rules.researchCopies?.[t],1)&&rules.wildcardUnit[t]*rules.researchCopies[t]===rules.wildcardUnit.common*rules.researchCopies.common),'Invalid rarity-neutral wildcard exchange');
 const source=new Map();for(const [kind,defs] of [['crew',content.characters],['spell',content.cards],['general',content.generals],['building',content.buildings]])for(const d of defs||[]){requireRule(safeKey(d.id)&&!source.has(d.id),'Conflicting source id: '+d.id);source.set(d.id,{kind,d});}
 const owners={};for(const u of content.characters)for(const id of u.signatureCardIds||[]){requireRule(!has(owners,id)&&source.get(id)?.d.kind==='signature'&&source.get(id)?.d.actor===u.id,'Orphan, conflicting or invalid signature: '+id);owners[id]=u.id;}
 const usesGenerals=rows.some(r=>r.kind==='general'&&r.collectible!==false);
 if(usesGenerals)requireRule(Array.isArray(rules.generalXPThresholds)&&rules.generalXPThresholds.length===maxLevel&&rules.generalXPThresholds[0]===0&&rules.generalXPThresholds.every((v,i,a)=>int(v)&&(!i||v>a[i-1]))&&int(rules.generalXPWin,1),'Invalid individual General XP curve');
 const byId={},playable=[],seenEvo=new Set();
 for(const input of rows){
  const row=copy(input),record=source.get(row.id);
  requireRule(record&&record.kind===row.kind&&!has(byId,row.id),'Unknown/duplicate/mistyped design row: '+row.id);
  const d=record.d,owner=owners[row.id]||null,faction=d.faction||source.get(owner)?.d.faction||'neutral';
  requireRule(row.faction===faction&&TIERS.includes(row.rarity)&&(!rarities||rarities[row.id]===row.rarity),'Faction or rarity mismatch: '+row.id);
  requireRule((row.ownerId||null)===owner,'Owner mismatch: '+row.id);
  row.name=d.name;row.ownerId=owner;row.signatureIds=row.kind==='crew'?[...(d.signatureCardIds||[])]:[];
  row.collectible=row.collectible!==false;row.grows??=[];row.evolutions??=[];
  requireRule(Array.isArray(row.grows)&&Array.isArray(row.evolutions),'Malformed design: '+row.id);
  if(row.kind==='building')requireRule(!row.collectible,'Structure must inherit construction card progression: '+row.id);if(row.collectible&&row.kind!=='general')playable.push(row.id);
  const paths=new Set();for(const g of row.grows){
   requireRule(typeof g.path==='string'&&kinetic.test(g.path)&&(!forbidden.test(g.path)||supportedGate(row.id,g.path))&&!paths.has(g.path)&&typeof g.label==='string'&&g.label.length>0,'Unapproved/duplicate stat path: '+row.id+' '+g.path);paths.add(g.path);
   if(g.path.startsWith('progression.'))requireRule(supportedGate(row.id,g.path),'Unreviewed numeric effect '+g.path);
   if(supportedGate(row.id,g.path))requireRule(Array.isArray(g.values)&&g.values.at(-1)-g.values[0]<=1,'Tactical growth exceeds reviewed maximum: '+row.id);
   const v=g.path==='building.maxHealth'?source.get(d.effect?.buildingId)?.d.maxHealth:getPath(d,g.path)??implicitBaseline(d,g.path,source)??virtual[row.id]?.[g.path];
   requireRule(int(v)&&Array.isArray(g.values)&&g.values.length===maxLevel&&g.values[0]===v&&g.values.every((n,i)=>int(n)&&(!i||n>=g.values[i-1])),'Bad baseline or curve: '+row.id+' '+g.path);
  }
  if(row.milestones!==undefined){
   requireRule(Array.isArray(row.milestones)&&(!row.collectible||row.milestones.length===3)&&row.milestones.every((m,i,a)=>safeKey(m.id)&&int(m.level,2)&&m.level<=maxLevel&&(!i||a[i-1].level<m.level)&&Array.isArray(m.choices)&&m.choices.length===2)&&new Set(row.milestones.map(m=>m.id)).size===row.milestones.length&&(!row.collectible||row.milestones.at(-1)?.level===masteryLevel),'Expected two branches at each of three ordered milestones, with mastery at max: '+row.id);
   row.milestones=row.milestones.map(m=>({...m,choices:m.choices.map(e=>({...e,level:m.level,milestoneId:m.id}))}));
  }else{
   requireRule(!full||!row.collectible,'Release row needs three explicit choice pairs: '+row.id);
   row.milestones=[...row.evolutions,...(row.mastery?[row.mastery]:[])].map(e=>({id:e.id,level:e.level,name:e.name,choices:[{...e,milestoneId:e.id}]}));
  }
  for(const e of row.milestones.flatMap(m=>m.choices)){
   requireRule(safeKey(e.id)&&!seenEvo.has(e.id)&&int(e.level,2)&&e.level<=masteryLevel&&typeof e.summary==='string'&&typeof e.name==='string'&&allowedHooks.has(e.hook),'Missing/duplicate/unsupported evolution: '+row.id+' '+e.id);seenEvo.add(e.id);
   if(e.hook==='battle.reaction')validateReaction(e.params);if(e.disabled)requireRule(!full&&e.hook==='staging.unavailable','Unavailable choices may never enter release');
   for(const g of e.requires||[])requireRule(source.has(g.id)&&int(g.level,1)&&g.level<=maxLevel,'Invalid evolution prerequisite: '+e.id);
  }
  byId[row.id]=row;
 }
 if(full)requireRule(source.size===rows.length,'Catalog does not cover the complete roster');
 for(const row of Object.values(byId))for(const [idx,m] of row.milestones.entries())for(const e of m.choices)for(const g of e.requires||[]){const peer=byId[g.id];requireRule(peer?.collectible,'Missing or noncollectible prerequisite: '+g.id);
   if(g.atPeerMilestoneIndex!==undefined){requireRule(g.atPeerMilestoneIndex===idx&&peer.milestones[idx]?.level===g.level&&(!g.kind||g.kind===peer.kind)&&(row.ownerId===peer.id||peer.ownerId===row.id),'Link must match actual owner/card and the peer’s own milestone threshold: '+e.id);}
  }
 return {byId,playable:playable.sort(),rules:copy(rules),source,owners,content,releaseChecked:false};
}
