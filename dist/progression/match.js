// The rules/policy id and resolved deck-only numbers travel with the match initial state.
// No references to the cabinet, DOM, storage, time, random number source or a global leveled roster.
import {legacyProfile,trainingCatalog} from './family-save.js';
import {copy,requireRule as need,writePath} from './catalog.js';
export function composeMatch(c,{kind='baseline',arenaId=null,south,north,profiles={},arenaCaps={},equalLevel=1,allOwned=false,branchSelections={}}={}){
 if(kind==='baseline')return null;
 need(['solo','arena','ranked','friend-equalized','friend-collection'].includes(kind),'Unknown progression match');
 if(kind==='ranked')need(Object.hasOwn(arenaCaps,arenaId)&&Number.isInteger(arenaCaps[arenaId])&&arenaCaps[arenaId]>=1&&arenaCaps[arenaId]<=c.rules.maxLevel,'Missing arena level cap');
 if(kind==='friend-equalized')need(Number.isInteger(equalLevel)&&equalLevel>=1&&equalLevel<=c.rules.maxLevel,'Invalid equalized level');
 // The room adapter supplies a legacy source for pre-rollout lobbies.
 // Heist is always a three-crew game. Use original rows as well as links.
 if(trainingCatalog(c)){
  const heist=south.characters.length===3&&north.characters.length===3;
  const legacy=heist||south.characters.length===4&&north.characters.length===4&&[...south.characters,...north.characters].every(id=>
   c.source.get(id)?.d.signatureCardIds?.[0]===c.legacyCatalog.source.get(id)?.d.signatureCardIds?.[0]);
  if(legacy){
   c=c.legacyCatalog;
   profiles=Object.fromEntries(Object.entries(profiles).map(([team,p])=>[team,legacyProfile(c,p,{heist})]));
  }
 }
 const cap=kind==='ranked'?arenaCaps[arenaId]:c.rules.maxLevel;
 const out={version:1,rulesId:c.rules.id,kind,cap,teams:{S:{},N:{}}};
 for(const [t,d] of [['S',south],['N',north]]){
  if(kind==='ranked'||kind==='friend-collection')need(profiles[t],'A verified profile is required for each online seat');
  const ids=[...new Set([...d.characters,...d.characters.flatMap(k=>c.source.get(k)?.d.signatureCardIds||[]),...d.commonCards,...(d.generalId?[d.generalId]:[])])].sort();
  const profile=profiles[t],owned=id=>(c.byId[id]?.kind==='general'?profile?.generals:profile?.items)?.[id];
  const at=id=>kind==='friend-equalized'?equalLevel:Math.min(cap,owned(id)?.level||1);
  for(const id of ids){const r=c.byId[id];if(!r?.collectible)continue;
   if(!allOwned&&kind!=='friend-equalized'&&profile)need(owned(id),'Deck contains a card the collection has not unlocked: '+id);
   const level=at(id),p=owned(id);need(Number.isSafeInteger(level)&&level>=1&&level<=c.rules.maxLevel,'Invalid match level');
   const stats={},hooks={},evolutions=[];for(const g of r.grows){const v=g.values[level-1];if(v!==g.values[0])stats[g.path]=v;}
   for(const m of r.milestones){if(level<m.level)continue;const eligible=e=>!e.disabled&&(e.requires||[]).every(g=>at(g.id)>=g.level);
    const requested=branchSelections[t]?.[id]?.[m.id];
    if(requested)need(kind==='friend-equalized'&&m.choices.some(e=>e.id===requested&&eligible(e)),'Invalid equalized branch selection');
    const e=kind==='friend-equalized'?(m.choices.find(ch=>ch.id===requested)||m.choices.find(ch=>p?.unlockedEvolutions.includes(ch.id)&&eligible(ch))||m.choices.find(eligible)):m.choices.find(ch=>p?.unlockedEvolutions.includes(ch.id)&&eligible(ch));if(!e)continue;
    if(['battle.reaction','spell.operation','crew.passiveTrade'].includes(e.hook)){(hooks[e.hook]??=[]).push({id:e.id,...copy(e.params)});}else{need(!Object.hasOwn(hooks,e.hook),'Two milestone hooks need unique dispatch ids for '+id);hooks[e.hook]=e.params?copy(e.params):true;}evolutions.push(e.id);}
   if(level>1||evolutions.length)out.teams[t][id]={level,stats,hooks,evolutions};
  }
 }
 return out;
}
export function effectiveDefinition(def,training){
 if(!training||!Object.keys(training.stats).length)return def;const out=copy(def);
 for(const [p,v] of Object.entries(training.stats))if(!p.startsWith('building.'))writePath(out,p,v);
 return out;
}
export const hasHook=(t,k)=>!!t?.hooks?.[k];

export function previewEffectiveBranches(c,id,{profile,cap=c.rules.maxLevel,equalizedLevel=null}={}){
 const r=c.byId[id];need(r&&Number.isInteger(cap)&&cap>=1&&cap<=c.rules.maxLevel,'Invalid match preview');if(equalizedLevel!==null)need(Number.isInteger(equalizedLevel)&&equalizedLevel>=1&&equalizedLevel<=c.rules.maxLevel,'Invalid normalized level');
 const owned=k=>(c.byId[k]?.kind==='general'?profile?.generals:profile?.items)?.[k],level=k=>Math.min(cap,equalizedLevel??(owned(k)?.level||0));
 return {itemId:id,ownedLevel:owned(id)?.level||0,effectiveLevel:level(id),milestones:r.milestones.map(m=>({id:m.id,level:m.level,options:m.choices.map(e=>{
 const requires=(e.requires||[]).map(g=>({...g,itemName:c.byId[g.id].name,ownedLevel:owned(g.id)?.level||0,effectiveLevel:level(g.id),eligible:level(g.id)>=g.level}));
 return {id:e.id,selected:!!owned(id)?.unlockedEvolutions.includes(e.id),eligible:!e.disabled&&level(id)>=m.level&&requires.every(x=>x.eligible),requires};})}))};
}
