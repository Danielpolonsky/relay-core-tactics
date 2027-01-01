import * as Fort from './rules/building.js';
import {migrateDeck} from './family/legacy.js';
import {legacyContent} from './family/catalog.js';
import * as M from './mantle/rules.js';
import * as Ice from './family/ice.js';
import {enumerationActive,enumerationWork,checkEnumerationStop,enumerationInterrupted,withEnumerationBudget} from './search-enumeration.js';
import * as BCommon from './progression/bramble-common.js';
import * as BO from './progression/bramble-orders.js';
import * as BOWN from './progression/bramble-owned.js';
import * as BZ from './progression/bloom-spells-final.js';
import * as BS from './progression/bramble-supplies.js';
import * as CCX from './progression/circuit-crew.js';
import * as CX from './progression/circuit-area.js';
import * as RL from './progression/rail-spells.js';
import * as CF from './progression/circuit-final.js';
import * as CFO from './progression/circuit-owned.js';
import * as CS from './progression/circuit-support.js';
import * as BR from './progression/bloom-restraints.js';
import * as RSIG from './progression/rime-signatures.js';
import * as RF from './progression/rime-fields.js';
import * as RX from './progression/rime-crew.js';
import * as BB from './progression/bloom-burst.js';
import * as BF from './progression/bloom-faction.js';
import * as SP from './progression/sight-posts.js';
import * as PG from './progression/purge.js';
import * as XF from './progression/crossfire.js';
import * as EMP from './progression/emp-orders.js';
import * as SWP from './progression/swap-orders.js';
import * as BX from './progression/bramble-crew.js';
import * as FR from './progression/field-repair.js';
import * as OL from './progression/overload.js';
import * as FT from './progression/formation.js';
import * as BC from './progression/bloom-crew-complete.js';
import * as BL from './progression/bloom-crew.js';
import * as GX from './progression/generals.js';
import * as SX from './progression/structures.js';
// Pure, deterministic rules. The browser, bot and tests share this implementation.
// WebView 95 and Chrome 95 do not expose structuredClone (added in 98).
// All Relay snapshots, deck definitions and commands contain plain data.
// Install this narrow fallback before app.js or the bot Worker calls the engine.
if(typeof globalThis.structuredClone!=='function'){
 globalThis.structuredClone=function cloneRelayData(value){
  const seen=new Map();
  const copy=v=>{
   if(typeof v==='function'||typeof v==='symbol')throw new DOMException('Value cannot be cloned','DataCloneError');
   if(v===null||typeof v!=='object')return v;
   if(seen.has(v))return seen.get(v);
   const array=Array.isArray(v),proto=Object.getPrototypeOf(v);
   if(!array&&proto!==Object.prototype&&proto!==null)throw new DOMException('Value is not Relay plain data','DataCloneError');
   const out=array?new Array(v.length):{};seen.set(v,out);
   for(const k of Object.keys(v))Object.defineProperty(out,k,{value:copy(v[k]),writable:true,enumerable:true,configurable:true});
   return out;
  };
  return copy(value);
 };
}
export let C, CH, CA, CONTENT_HASH;
export const COLLECTION_RULES_PROTOCOL=1;
const originalMaps=new Set(['atrium','depot','crosscut']);
let originalContentHash,priorHash,priorOriginalHash;
function contentHash(maps,characters=C.characters,cards=C.cards){
 let h=2166136261;
 for(const c of JSON.stringify({rules:C.rules,characters,cards,maps,generals:C.generals,assaultBoard:C.assaultBoard,buildings:C.buildings}))h=Math.imul(h^c.charCodeAt(0),16777619);
 return (h>>>0).toString(16);
}
// Preserve both complete definition sets and their original fingerprints.
// Commands run synchronously. Always restore the caller's view, even on rejection.
let legacyView,previousFamily;
function view(){return {C,CH,CA,CONTENT_HASH,originalContentHash,priorHash,priorOriginalHash}}
function selectView(v){({C,CH,CA,CONTENT_HASH,originalContentHash,priorHash,priorOriginalHash}=v)}
export function withLegacy(run){
 if(!C?.familyVersion||!legacyView)return run();
 const active=view();
 try{selectView(legacyView);return run()}finally{selectView(active)}
}
// Before construction, the family catalog had the same crew but fewer orders.
// Recompute its fingerprint from the unchanged definitions. Never promote a
// saved match, portable replay or waiting Friend room to the expanded rules.
export function previousFamilyMatch(s){
 return !!previousFamily && s?.familyVersion===1 && s.contentHash===previousFamily.CONTENT_HASH && CONTENT_HASH!==s.contentHash;
}
export function withMatchRules(s,run){
 if(oldMatch(s))return withLegacy(run);
 if(!previousFamilyMatch(s))return run();
 const active=view();
 try{selectView(previousFamily);return run()}finally{selectView(active)}
}
function oldMatch(s){return C.familyVersion===1&&s?.familyVersion===undefined}
export function configure(content){
 assert(content.familyVersion===undefined||content.familyVersion===1,'Unsupported family catalog');
 legacyView=previousFamily=undefined;
 if(content.familyVersion===1){
  configureView(legacyContent(content));
  legacyView=view();
  if(content.legacy.buildings && content.cards.some(d=>d.fort)){
   configureView({...content,buildings:content.legacy.buildings,cards:content.cards.filter(d=>!d.fort)});
   previousFamily=view();
  }
 }
 configureView(content);
}
function configureView(content){
 C=content;
 CH=Object.fromEntries([...C.characters,...(C.generals||[]),...(C.buildings||[])].map(c=>[c.id,c]));
 CA=Object.fromEntries(C.cards.map(c=>[c.id,c]));
 CONTENT_HASH=contentHash(C.maps);
 // Existing matches can resume only if the entire original ruleset and all
 // three original maps still match. An old stamp never covers a new board.
 const original=C.maps.filter(m=>originalMaps.has(m.id));
 originalContentHash=contentHash(original);
 // The additional cards cannot occur in a pre-expansion deck. Recompute
 // both older fingerprints so any edits to existing rules still invalidate them.
 const crew=C.characters.filter(u=>u.passive?.type!=='mantle'),cards=C.cards.filter(d=>d.effect.handler!=='mantle');
 priorHash=contentHash(C.maps,crew,cards);
 priorOriginalHash=contentHash(original,crew,cards);
}
// The server and older saves share a rules fingerprint that includes printed text.
// Project the new labels only after configuring the untouched match data.
export function configureClient(content){
 configure(content);
 if(legacyView)legacyView.C=withLegacy(()=>projectClient(C));
 if(previousFamily)previousFamily.C=withMatchRules({familyVersion:1,contentHash:previousFamily.CONTENT_HASH},()=>projectClient(previousFamily.C));
 return projectClient(content);
}
function projectClient(content){
 const characters=content.characters.map(unit=>{
  if(unit.id==='zip')return {...unit,name:'Kiro'};
  if(unit.passive?.type!=='runningShot')return unit;
  const label=text=>text.replace(/\bJab\b/g,'Attack');
  return {...unit,passive:{...unit.passive,text:label(unit.passive.text),points:unit.passive.points?.map(label)}};
 });
 C={...content,characters};
 for(const unit of characters)CH[unit.id]=unit;
 return C;
}
export function compatibleContent(state){
 if(oldMatch(state)||previousFamilyMatch(state))return withMatchRules(state,()=>compatibleContent(state));
 if(state?.familyVersion!==C.familyVersion)return false;
 if(C.familyVersion===1)return state.contentHash===CONTENT_HASH&&C.maps.some(m=>m.id===state.mapId);
 return !!state&&C.maps.some(m=>m.id===state.mapId)&&(state.contentHash===CONTENT_HASH||
  originalMaps.has(state.mapId)&&state.contentHash===originalContentHash||
  (state.contentHash===priorHash||originalMaps.has(state.mapId)&&state.contentHash===priorOriginalHash)&&
  !Object.values(state.units||{}).some(u=>CH[u.characterId]?.passive?.type==='mantle')&&
  !Object.values(state.cardInstances||{}).some(c=>CA[c.definitionId]?.effect.handler==='mantle'));
}
export const dirs=[{q:1,r:0},{q:1,r:-1},{q:0,r:-1},{q:-1,r:0},{q:-1,r:1},{q:0,r:1}];
export const key=p=>`${p.q},${p.r}`;
export const eq=(a,b)=>!!a&&!!b&&a.q===b.q&&a.r===b.r;
export const add=(a,b)=>({q:a.q+b.q,r:a.r+b.r});
export const dist=(a,b)=>Math.max(Math.abs(a.q-b.q),Math.abs(a.r-b.r),Math.abs(a.q+a.r-b.q-b.r));
export const isAssault=s=>s?.objective==='assault';
export const radius=s=>isAssault(s)?4:3;
export const speed=u=>Math.min(3,CH[u.characterId].moveSpeed||1);
export const jabRange=u=>Math.min(3,CH[u.characterId].jabRange||1);
export const moveRange=(s,u)=>M.travel(s,u,speed(u)+(!u.isGeneral&&CH[u.characterId].faction==='squirrels'&&(s.collectionRules?SX.structureMoveBonus(s,u,structureOps(s)):structures(s,u.team).some(b=>b.kind==='cache'&&buildingActive(s,b)&&dist(b.position,u.position)===1))?1:0));
// Progression snapshots are per instance. If absent, the pre-progression room, training and
// replay rules remain byte-for-byte compatible; catalog definitions are never overwritten.
export const unitMaxHealth=u=>u.training?.stats?.[u.isBuilding?'building.maxHealth':'maxHealth']??CH[u.characterId].maxHealth;
export const jabPower=u=>u.training?.stats?.basicAttack??Math.min(3,CH[u.characterId].basicAttack||1);
export function matchCardDefinition(s,instanceId){const ci=s.cardInstances[instanceId],def=ci&&CA[ci.definitionId];return applyMatchStats(def,ci?.training,'effect');}
const effectiveStatsCache=new WeakMap();
function applyMatchStats(def,training,section){if(!def||!training?.stats)return def;const cacheable=frozenTraining.has(training),cached=cacheable&&effectiveStatsCache.get(training);
 if(cached?.def===def&&cached.section===section)return cached.out;let out=def;
 for(const [path,n] of Object.entries(training.stats)){const parts=path.split('.');if(parts[0]!==section||!Number.isSafeInteger(n)||n<0||parts.some(k=>['__proto__','constructor','prototype'].includes(k)))continue;
  if(out===def)out=structuredClone(def);let dest=out;for(const k of parts.slice(0,-1)){if(!Object.prototype.hasOwnProperty.call(dest,k)||typeof dest[k]!=='object'){dest=null;break;}dest=dest[k];}if(dest)dest[parts.at(-1)]=n;}
 if(cacheable){if(out!==def)freezeTraining(out);effectiveStatsCache.set(training,{def,section,out});}return out;}
const passiveMagnitude=(u,field)=>u.training?.stats?.['passive.'+field]??1;
const structureMagnitude=(u,field,base)=>u.training?.stats?.['building.'+field]??base;
const hasTrainingHook=(entity,key)=>!!entity?.training?.hooks?.[key];
export const general=(s,t)=>units(s).find(u=>u.team===t&&u.isGeneral);
export const homeAllowed=(s,u,p)=>!u.isGeneral||(u.team==='S'?p.r>=3:p.r<=-3);
export const offBoard=(s,p)=>(dist(p,{q:0,r:0})>radius(s)||isAssault(s)&&(C.assaultBoard.removed||[]).some(b=>eq(b,p)))&&(!s||!Ice.ice(s,p));
export const cells=s=>{const a=[],n=radius(s);for(let r=-n;r<=n;r++)for(let q=-n;q<=n;q++)if(!offBoard(s,{q,r}))a.push({q,r});return a;};
export const other=t=>t==='S'?'N':'S';
export const side=(t,s)=> (isAssault(s)?C.assaultBoard:C.board)[t==='S'?'south':'north'];
// Same order as sorting by id every call; the collation is done once per roster because the bot asks thousands of times a turn.
const unitOrder=new Map();
export const units=s=>{const ids=Object.keys(s.units),k=ids.join('|');let order=unitOrder.get(k);if(!order){if(unitOrder.size>64)unitOrder.clear();order=Object.values(s.units).sort((a,b)=>a.id.localeCompare(b.id,'en')).map(u=>ids.find(id=>s.units[id]===u));unitOrder.set(k,order);}return order.map(id=>s.units[id]);};
export const alive=(s,t)=>units(s).filter(u=>u.position&&(!t||u.team===t));
export const structures=(s,t)=>Object.values(s.buildings||{}).filter(b=>b.position&&(!t||b.team===t)).sort((a,b)=>a.id.localeCompare(b.id,'en'));
export const entity=(s,id)=>s.units[id]||s.buildings?.[id];
export const combatants=(s,t)=>[...alive(s,t),...structures(s,t)];
export const at=(s,p)=>combatants(s).find(u=>eq(u.position,p));
export const buildingActive=(s,b)=>!!b?.position&&s.players[b.team].turnsStarted>=b.readyAtOwnerTurn;
export const carries=(s,u)=>s.core.mode==='carried'&&s.core.carrierId===u.id;
export const blocked=(s,p)=>offBoard(s,p)||C.maps.find(m=>m.id===s.mapId).blocked.some(b=>eq(b,p))&&!Ice.opened(s,p);
// The final hex of a walk may be ice or the walker's own bank.
const stopBlocked=(s,p,u)=>M.blocks(s,p,Ice.rest(s,p,u)?u:undefined);
export const free=(s,p)=>!blocked(s,p)&&!at(s,p)&&!M.blocks(s,p);
export const onPad=(u)=>u.position&&side(u.team).extraction.some(p=>eq(u.position,p));
export const contested=(s,u)=>!!u.position&&alive(s,other(u.team)).some(v=>dist(u.position,v.position)===1);
export const coreTravelLeft=s=>Math.max(0,(C.rules.coreOrdinaryTravelHexesPerTurn||2)-(s.coreTravelTurn===s.globalTurn?(s.coreTravelUsed||0):0));
export const coreCanTravel=s=>coreTravelLeft(s)>0;
function spendCoreTravel(s,n=1){assert(coreTravelLeft(s)>=n,'The core has already traveled its limit this turn');s.coreTravelUsed=(s.coreTravelTurn===s.globalTurn?(s.coreTravelUsed||0):0)+n;s.coreTravelTurn=s.globalTurn;}
export const cardCost=(s,d,a)=>d.effect.handler==='build'&&CH[a?.characterId]?.passive?.type==='builderDiscount'?Math.max(1,d.energy-1):d.energy;
const assert=(b,msg='Illegal command')=>{if(!b)throw new Error(msg);};
// Match state is plain data (objects, arrays, primitives). This copy is several times faster than structuredClone, which the bot's search calls thousands of times a turn.
const frozenTraining=new WeakSet();
function freezeTraining(v){if(!v||typeof v!=='object'||frozenTraining.has(v))return v;for(const value of Object.values(v))freezeTraining(value);Object.freeze(v);frozenTraining.add(v);return v;}
function cloneTraining(v){return frozenTraining.has(v)?v:freezeTraining(structuredClone(v));}
// These ops adapt the extension to the engine's real shield caps, KO and event handlers.
function colonyOps(s){return {need:assert,eq,dist,free:p=>free(s,p),los:(p,q)=>los(s,p,q),entity:id=>entity(s,id),foes:t=>combatants(s,other(t)),max:unitMaxHealth,shield:(u,n)=>shield(s,u,n),spore:(u,n)=>infect(s,u,n),mark:(u,t)=>mark(s,u,t),heal:(u,n)=>healUnit(s,u,n),event:(k,d)=>event(s,k,d)};}
function finalBloomOps(s,ctx={}){return {...burstOps(s,ctx),unit:id=>entity(s,id),root:u=>rootUnit(s,u),thaw:u=>thawUnit(s,u),cold:u=>cold(s,u),home:(u,p)=>homeAllowed(s,u,p),voluntary:(u,p)=>BZ.voluntary(s,u,p,finalBloomOps(s)),mobile:u=>brambleOps(s).mobile(u)&&CCX.movable(s,u)&&RX.mayMove(s,u)&&BX.mayWalk(s,u),carrier:u=>carries(s,u),walk:(u,p)=>move(s,u,[p],1),swap:(u,v)=>{const first={...u.position};swap(s,u,v);return !eq(first,u.position);},blink:(u,p,n)=>{assert(brambleOps(s).mobile(u)&&CCX.movable(s,u)&&RX.mayMove(s,u)&&free(s,p)&&homeAllowed(s,u,p)&&dist(u.position,p)>0&&dist(u.position,p)<=n,'Illegal evolved blink');if(carries(s,u)){assert(dist(u.position,p)===1,'Carriers blink one hex');spendCoreTravel(s);}const old={...u.position};u.position={...p};BC.moved(s,u,old,false,bloomOps(s));BZ.recordMove(s,u,old);enterZones(s,u,old,{voluntary:true});if(u.position)rimeEnter(s,u,old);if(u.position)pickup(s,u);RX.blinked(s,u,old);checkExtraction(s);event(s,'move',{unitId:u.id});return !!u.position;},draw:t=>drawOne(s,t),force:(a,t,n,p)=>force(s,a,t,n,p),previewLoss:(a,t,n)=>{const draft=cloneState(s),v=entity(draft,t.id),hp=v.health;hit(draft,entity(draft,a.id),v,n,true,{...ctx});return Math.max(0,hp-v.health);},lethal:(a,t,n)=>{const draft=cloneState(s),v=entity(draft,t.id);hit(draft,entity(draft,a.id),v,n,true,{...ctx});return v.health===0;}};}
function burstOps(s,ctx={}){return {...colonyOps(s),adj:p=>dirs.map(d=>add(p,d)),living:t=>structures(s,t).filter(b=>CH[b.characterId].faction==='aliens'&&buildingActive(s,b)),hit:(a,t,n,primary,o={})=>hit(s,a,t,n,primary,{...ctx,...o})};}
function restraintOps(s,ctx={}){return {...burstOps(s,ctx),dirs,add,get cells(){return cells(s);},root:u=>rootUnit(s,u),rooted:u=>rooted(s,u)};}
function railOps(s,ctx={}){return {...structureOps(s),dist,dirs,need:assert,active:u=>buildingActive(s,u),byId:id=>entity(s,id),at:p=>at(s,p),hit:(a,t,n,p)=>hit(s,a,t,n,p,ctx),event:(k,v)=>event(s,k,v)};}
function circuitAreaOps(s,ctx={}){return {...railOps(s,ctx),eq,entity:id=>entity(s,id),own:t=>alive(s,t),hostiles:t=>combatants(s,other(t)),buildings:t=>structures(s,t),force:(a,t,n,p)=>force(s,a,t,n,p),wouldPush:(a,t)=>{const probe=cloneState(s);return force(probe,probe.units[a.id],probe.units[t.id],1,false)===1;}};}
function commonBrambleOps(s,ctx={},cost=0){return {...boOps(s,ctx,cost),draw:t=>drawOne(s,t),wouldHurt:(a,t,n)=>{const q=cloneState(s),v=entity(q,t.id),x=v.health+v.shield;hit(q,q.units[a.id],v,n,true,{...ctx});return v.health+v.shield<x;},thaw:u=>thawUnit(s,u),carries:u=>carries(s,u),push:(a,u)=>force(s,a,u,1,false),lethal:(a,t,n,primary=true)=>{if(!t?.position)return false;const q=cloneState(s);hit(q,q.units[a.id],q.units[t.id],n,primary,{...ctx});return !q.units[t.id].position;},spare:(a,t,n)=>hit(s,a,t,n,true,{...ctx,spareId:t.id}),breakShield:t=>{if(t.shield>0){t.shield--;if(!t.shield)CCX.onBroken(s,t,cxOps(s));event(s,'shieldBroken',{unitId:t.id,amount:1});}}};}
function boOps(s,ctx={},cost=0){return {...circuitAreaOps(s,ctx),...brambleOps(s),cost,cells:()=>cells(s),neighbors:p=>dirs.map(d=>add(p,d)),foes:t=>combatants(s,other(t)),gift:(u,n)=>shield(s,u,n,false),need:assert,canReady:(u,k)=>canReadyBasic(s,u,k),ready:(u,k)=>readyBasic(s,u,k),paidStep:(u,p)=>{const cmd={type:'basic',action:'step',actorId:u.id,path:[p]};if(u.handoffPower)CS.beforeBasic(s,u,csOps(s));paidBasicStep(s,u,cmd);CS.afterBasic(s,u,cmd,csOps(s));if(u.deferredSwap)resolveDeferredBasic(s,u);if(u.bcReceipts)BCommon.afterBasic(s,u,'step',commonBrambleOps(s));BO.afterBasic(s,u,'step',boOps(s));},force:(a,u)=>force(s,a,u,1,false),hit:(a,t,n,primary=true)=>hit(s,a,t,n,primary,ctx),trap:(a,t,n,p)=>hit(s,a,t,n,false,{trap:true,origin:p}),event:(k,d)=>event(s,k,d)};}
function bownOps(s,ctx={},cost=0){return {cost,unbound:u=>CCX.movable(s,u)&&RX.mayMove(s,u)&&BX.mayWalk(s,u),paid:(u,path,n)=>{if(u.handoffPower)CS.beforeBasic(s,u,csOps(s));paidBasicStep(s,u,{type:"basic",actorId:u.id,action:"step",path},n);CS.afterBasic(s,u,{type:"basic",action:"step"},csOps(s));if(u.deferredSwap)resolveDeferredBasic(s,u);},jab:(u,v,bonus)=>hit(s,u,v,jabPower(u)+(bonus||0),true,{basic:true}),...brambleOps(s),need:assert,gift:(u,n)=>shield(s,u,n,false),byId:id=>id&&entity(s,id),buildings:t=>structures(s,t),entities:()=>combatants(s),other,neighbors:p=>dirs.map(d=>add(p,d)),cells:()=>cells(s),draw:t=>drawOne(s,t),canReady:(u,k)=>canReadyBasic(s,u,k),ready:(u,k)=>readyBasic(s,u,k),amtMove:u=>moveRange(s,u),blocked:p=>blocked(s,p),off:p=>offBoard(s,p),pathList:(a,n,c)=>paths(s,a,n,c),hit:(a,t,n,p)=>hit(s,a,t,n,p,ctx),blink:(a,p,n)=>spell(s,a,null,{target:'hex',range:n,ops:[{type:'blink'}]},{hex:p},ctx),land:(u,p)=>{const old={...u.position};if(s.bloomEscrows?.length&&BZ.voluntary(s,u,p,finalBloomOps(s)))return;u.position={...p};if(s.collectionRules)BZ.recordMove(s,u,old);enterZones(s,u,old,{voluntary:true});if(u.position)rimeEnter(s,u,old);if(u.position)pickup(s,u);checkExtraction(s);event(s,'move',{unitId:u.id});},jabRange,attack:u=>jabPower(u)};}
function supplyOps(s){return {...circuitAreaOps(s),heal:(u,n)=>healUnit(s,u,n),shield:(u,n)=>shield(s,u,n),gift:(u,n)=>shield(s,u,n,false)};}
function cfOps(s,ctx={}){return {moveRange:u=>moveRange(s,u),forceFrom:(a,t,b,n)=>{const len=dist(b.position,t.position);assert(len>0,'Alternate pull needs a distinct anchor');return force(s,a,t,n,true,{q:(b.position.q-t.position.q)/len,r:(b.position.r-t.position.r)/len});},exists:p=>!!p&&Number.isInteger(p.q)&&Number.isInteger(p.r)&&!blocked(s,p),get cells(){return cells(s);},cleanse:u=>{u.mark=null;u.root=null;u.spores=0;if(cold(s,u))thawUnit(s,u);},canReady:u=>canReadyBasic(s,u,'step'),ready:u=>readyBasic(s,u,'step'),open:p=>free(s,p),claim:u=>{s.core={mode:'carried',carrierId:u.id};s.coreTravelTurn=s.globalTurn;s.coreTravelUsed=C.rules.coreOrdinaryTravelHexesPerTurn||2;s.extraction=null;event(s,'pickup',{unitId:u.id,position:{...u.position}});},warm:u=>warmed(s,u),rooted:u=>rooted(s,u),frozen:u=>frozen(s,u),routes:(u,n,c)=>paths(s,u,n,c),forceDir:(a,t,p)=>force(s,a,t,1,false,{q:p.q-t.position.q,r:p.r-t.position.r}),blink:(a,hex,range)=>spell(s,a,null,{range,ops:[{type:'blink'}]},{hex},{}),...circuitAreaOps(s,ctx),max:unitMaxHealth,carrier:u=>carries(s,u),heal:(u,n)=>healUnit(s,u,n),gift:(u,n)=>shield(s,u,n,false),shield:(u,n)=>shield(s,u,n),mark:(u,t)=>mark(s,u,t),swap:(a,b)=>swap(s,a,b),move:(a,p,n,c=false)=>move(s,a,p,n,c),attack:(a,t,n,p)=>hit(s,a,t,n,p,ctx),echo:a=>echo(s,a,ctx)};}
function csOps(s){return {...purgeOps(s),eq,dirs,max:unitMaxHealth,cold:u=>cold(s,u),shield:(u,n)=>shield(s,u,n),gift:(u,n)=>shield(s,u,n,false),counters:u=>CH[u.characterId]?.passive?.type==='counterfire',canReady:(u,k)=>canReadyBasic(s,u,k),ready:(u,k)=>readyBasic(s,u,k),allies:t=>alive(s,t),circuit:u=>circuit(s,u)};}
function sightOps(s){return {need:assert,eq,dist,los:(p,q)=>los(s,p,q),adj:p=>dirs.map(d=>add(p,d)),at:p=>at(s,p),moves:a=>moveRange(s,a),free:p=>free(s,p),push:(a,t,n)=>force(s,a,t,n,false),walk:(a,path,n)=>move(s,a,path,n),fixed:(a,t)=>FT.resists(s,a,t),resisted:t=>s.events.some(e=>e.type==='brambleForcedGuard'&&e.unitId===t.id),mark:(v,t)=>mark(s,v,t),grant:(v,n)=>shield(s,v,n,false),event:(k,d)=>event(s,k,d)};}
function purgeOps(s){return {dist,cold,need:assert,thaw:u=>thawUnit(s,u),grant:(u,n)=>shield(s,u,n),event:(k,d)=>event(s,k,d)};}
function empOps(s){return {need:assert,eq,dist,wall:p=>blocked(s,p),los:(p,q)=>los(s,p,q),foes:t=>combatants(s,other(t)),mark:(u,t)=>mark(s,u,t),event:(k,d)=>event(s,k,d)};}
function cxOps(s){return {...brambleOps(s),shared:u=>passiveMagnitude(u,'sharedShield'),counter:(a,t,n)=>{hit(s,a,t,n,false,{retaliation:true});event(s,'counterfire',{unitId:a.id,targetId:t.id});},split:(a,t,n)=>hit(s,a,t,n,false,{retaliation:true})};}
function rimeOps(s){return {...brambleOps(s),valid:h=>h&&Number.isInteger(h.q)&&Number.isInteger(h.r)&&!blocked(s,h),warm:u=>warmed(s,u),cold:u=>cold(s,u),chill:(u,n)=>chillUnit(s,u,n),thaw:u=>thawUnit(s,u),warmOnly:u=>{u.warm={untilOwnerTurn:s.players[u.team].turnsStarted+1};event(s,'warm',{unitId:u.id});},coldHit:(a,t,n)=>hit(s,a,t,n,true,{keepCold:true}),pushable:(a,t)=>{if(!a?.position||!t?.position||t.isGeneral||t.isBuilding||FT.resists(s,a,t))return false;const z=dist(a.position,t.position),d={q:(t.position.q-a.position.q)/z,r:(t.position.r-a.position.r)/z};return dirs.some(v=>eq(v,d))&&free(s,add(t.position,d));},push:(a,t)=>force(s,a,t,1,false)};}
function rimePorts(s,ctx={}) {
 let first=true;
 const h={
 effective:(ci,a,id)=>({effectiveCard:ci.training?.level,effectivePeer:a.training?.level<=s.collectionRules.cap?a.training.level:0,equipped:ci.training?.level<=s.collectionRules.cap&&ci.training?.evolutions?.includes(id)&&hasTrainingHook(ci,'rimeSig.'+id)?id:null}),
 cost:(d,a)=>cardCost(s,d,a),cells:()=>cells(s),free:p=>free(s,p),pushResists:(a,t)=>FT.resists(s,a,t)||t.isGeneral||t.isBuilding,gift:(u,n)=>shield(s,u,n,false),at:p=>at(s,p),entity:id=>entity(s,id),max:unitMaxHealth,log:(k,v)=>event(s,k,v),
 los:(x,y)=>!!x&&!!y&&los(s,x,y),legalCell:p=>p&&Number.isInteger(p.q)&&Number.isInteger(p.r)&&!blocked(s,p),
 empty:p=>p&&free(s,p)&&!(s.zones||[]).some(z=>eq(p,z.position))&&!(s.rimeSigTickets||[]).some(x=>eq(p,x.tile))&&!(s.rimeFields||[]).some(x=>eq(p,x.tile)),
 warm:x=>warmed(s,x),frozen:x=>frozen(s,x),
 hit:(a,u,n)=>{if(n>0){const primary=first;first=false;hit(s,a,u,n,primary,ctx);}},
 shield:(a,u,n)=>{const old=u.shield;shield(s,u,n);return u.shield-old},
 heal:(a,u,n)=>{const old=u.health;healUnit(s,u,n);return u.health-old},
 chill:(a,u,n)=>chillUnit(s,u,n),thawSpell:(a,u)=>{const had=thawUnit(s,u),old=u.health;if(had&&CH[a.characterId]?.passive?.type==='frostMender'&&!passiveTrade(s,a,'frostMender',{patient:u})){const n=passiveMagnitude(a,'heal');if(!RX.healBudget(s,a,u,n,rimeOps(s)))healUnit(s,u,n);}return {had,casterHeal:u.health-old}},
 shatterClear:(a,u)=>thawUnit(s,u),removeChill:(u,n)=>{assert(!frozen(s,u)&&u.chill>=n&&n>0);u.chill-=n;},strip:(u,n)=>{assert(u.shield>=n&&n>0);u.shield-=n},
 clearMark:u=>{u.mark=null},swapShield:(a,b)=>{assert(a.shield<=3-(b.pressureDressing?1:0)&&b.shield<=3-(a.pressureDressing?1:0));[a.shield,b.shield]=[b.shield,a.shield]},
 walk:(a,p,n,cross)=>move(s,a,p,n,cross),push:(a,u)=>force(s,a,u,1,false),draw:t=>drawOne(s,t),
 hasBrace:a=>!!a.rime?.brace&&a.rime.brace.until>=s.globalTurn,consumeBrace:a=>{if(a.rime)delete a.rime.brace},
 canReady:a=>canReadyBasic(s,a,'step'),ready:a=>readyBasic(s,a,'step'),
 mark:(a,u)=>mark(s,u,a.team),warmOnly:u=>{assert(!cold(s,u));u.warm={untilOwnerTurn:s.players[u.team].turnsStarted+1};},
 blink:(a,to,range,launch=null)=>{const from={...a.position},origin=launch||from;assert(!rooted(s,a)&&CCX.movable(s,a)&&RX.mayMove(s,a)&&h.empty(to)&&homeAllowed(s,a,to)&&dist(from,to)>0&&dist(from,to)<=range+(launch?1:0)&&dist(origin,to)<=range&&h.los(origin,to)&&(!launch||dist(from,launch)===1&&h.empty(launch)&&homeAllowed(s,a,launch)&&h.los(from,launch)&&!eq(launch,to)),'Illegal blink');if(s.bloomEscrows?.length&&BZ.voluntary(s,a,to,finalBloomOps(s)))return;if(carries(s,a)){assert(dist(from,to)===1);spendCoreTravel(s);}a.position={...to};BC.moved(s,a,from,false,bloomOps(s));BZ.recordMove(s,a,from);enterZones(s,a,from,{voluntary:true});if(a.position)rimeEnter(s,a,from);if(a.position)pickup(s,a);RX.blinked(s,a,from);checkExtraction(s);event(s,'move',{unitId:a.id});},
 canPush:(a,u)=>rimeOps(s).pushable(a,u)&&RX.mayMove(s,u)&&CCX.movable(s,u),left:u=>Math.max(0,3-u.shield-(u.pressureDressing?1:0)),dist,eq,add,dirs,foes:a=>combatants(s,other(a.team)),friends:a=>alive(s,a.team),
 };return h;
}
function rimeNote(s,u,k,d){if(s.collectionRules&&u&&!u.isGeneral&&!u.isBuilding&&u.position&&u.health>0&&RSIG.cardsByOwner?.[u.characterId])RSIG.note(s,u,k,d);}
function rimeEvent(s,e){if(!s.collectionRules)return 0;let n=0;if(s.rimeSigTickets?.length&&['turnStart','turnEnd','enter','paidMove','paidJab','beforeHpLoss','beforeChill','beforePush','hurt','actualThaw','freeze','allowCross','allowSight'].includes(e.kind))n=RSIG.respond(s,e,rimePorts(s));if(s.rimeFields?.length&&(!n||!['allowCross','allowSight','beforePush','beforeMark'].includes(e.kind)))n+=RF.respond(s,{...e,amount:Math.max(0,(e.amount||0)-n)},rimePorts(s));return n}
function rimeEnter(s,u,from){if(u?.position&&!eq(from,u.position))rimeEvent(s,{kind:'enter',unit:u.id,from});}

function paidBasicStep(s,a,command,budget=moveRange(s,a),ordinaryPaid=false){const cfBefore={...a.position},cfShield=!!(s.collectionRules&&a.shield&&circuit(s,a).length>1);if(s.circuitParcels)budget+=CF.paidCapacity(s,a)+CFO.extraRoute(s,a,command.path,cfOps(s));budget+=rimeEvent(s,{kind:'beforeStep',unit:a.id,wanted:command.path?.length>budget});if(s.collectionRules&&CCX.hookRoute(s,a,command.path,cxOps(s)))budget+=1;assert(a.basicMoveTurn!==s.globalTurn,'This unit already used its basic Move');const start={...a.position};if(s.bownActive&&a.bown&&BOWN.beforeMove(s,a,command.path,bownOps(s))){a.basicMoveTurn=s.globalTurn;return;}if(s.bloomEscrows?.length&&command.path?.length&&paths(s,a,budget).some(x=>JSON.stringify(x)===JSON.stringify(command.path))&&BZ.voluntary(s,a,command.path.at(-1),finalBloomOps(s))){a.basicMoveTurn=s.globalTurn;return;}if((a.taxBloom||a.slowBloom)&&BR.beforeStep(s,a,command.path,budget,{need:assert})){a.basicMoveTurn=s.globalTurn;event(s,'slowedStep',{unitId:a.id});return;}if(command.royalRoadPath!==undefined)GX.beforeRoad(s,a,command,royalOps(s));const br=s.collectionRules&&BX.beforePaidStep(s,a,command.path,brambleOps(s)),steps=br==='swapped'?1:move(s,a,command.path,budget,(command.rimeCross!==undefined?(assert(!command.path.slice(0,-1).some(h=>at(s,h)?.isGeneral),'Rime crossing cannot cross a general'),assert(rimeEvent(s,{kind:'allowCross',unit:a.id,nominate:command.rimeCross,ordinaryMove:true,withinPrintedBudget:command.path.length<=budget,end:command.path.at(-1),crossed:command.path.slice(0,-1).map(h=>at(s,h)).find(Boolean)?.id,allyCrossings:command.path.slice(0,-1).filter(h=>{const u=at(s,h);return u&&u.team===a.team&&!u.isBuilding&&!u.isGeneral}).length}),'No earned Rime crossing'),true):false)||(s.collectionRules&&CCX.moveReceipt(s,a,command.path,cxOps(s)))||(s.collectionRules&&RX.beforeStep(s,a,command.path,rimeOps(s)))||(a.freedPath&&PG.crossing(s,a,command.path,{at:p=>at(s,p)}))||br==='cross'||s.collectionRules&&CFO.checkCross(s,a,command.path,cfOps(s))||s.bownActive&&a.bown&&BOWN.crossing(s,a,command.path,bownOps(s)));if(s.collectionRules&&steps>0){CF.moveDone(s,a,cfBefore,cfOps(s),cfShield,ordinaryPaid?command.path?.at(-1):null);CFO.departure(s,a,cfBefore);}if(s.collectionRules&&steps>0)SX.afterBasicStep(s,a,start,structureOps(s));if(s.collectionRules&&steps>0)BC.stepDone(s,a,start,bloomOps(s));if(a.position&&CH[a.characterId].passive?.type==='runnerShield'&&!(s.collectionRules&&CCX.stepShield(s,a,start,command.path,steps,budget,passiveMagnitude(a,'shield'),cxOps(s)))&&!(s.collectionRules&&BX.stepShield(s,a,start,command.path,passiveMagnitude(a,'shield'),brambleOps(s)))&&!passiveTrade(s,a,'runnerShield')&&(!s.collectionRules||!BL.runner(s,a,start,passiveMagnitude(a,'shield'),bloomOps(s))&&!BC.runner(s,a,start,passiveMagnitude(a,'shield'),bloomOps(s)))){const old=a.shield;shield(s,a,passiveMagnitude(a,'shield'),false);if(s.collectionRules&&a.shield>old)BOWN.receipt(s,a,'runner',{p:start});if(s.collectionRules){{BC.runnerPaid(s,a,start,a.shield-old);CFO.runnerReceipt(s,a,a.shield-old);}if(a.shield>old)BZ.trace(s,a,'runner',{amount:a.shield-old,hex:start});}}if(a.position&&steps>=2&&CH[a.characterId].passive?.type==='runningShot'){a.runningShotTurn=s.globalTurn;rimeNote(s,a,'longMove',{hex:start});}if(s.collectionRules){RX.afterStep(s,a,start,command.path,steps,budget,rimeOps(s));BX.afterPaidStep(s,a,start,command.path,steps,brambleOps(s));}if(command.menderPatientId){const v=s.units[command.menderPatientId];assert(hasTrainingHook(a,'patch.reserveMenderOnMove')&&menderEligible(s,a,v),'Steady Hands needs a wounded ally beside the destination');a.menderNominee=v.id;event(s,'menderNominee',{unitId:a.id,targetId:v.id});}a.basicMoveTurn=s.globalTurn;if(a.position&&steps>0)rimeEvent(s,{kind:'paidMove',unit:a.id,path:command.path.slice(0,steps)});if(s.collectionRules&&steps>0)CFO.basicDone(s,a,command.path,cfOps(s));if(s.collectionRules)RX.afterBasicMarker(s,a,rimeOps(s));if(a.supplyMove)BS.onStep(s,a,steps,supplyOps(s));if(a.repairBank)FR.moved(s,a,healUnit);if(a.royalOrders||command.royalRoadPath!==undefined)GX.paidStep(s,a,command,steps,budget,royalOps(s));}
function resolveDeferredBasic(s,a){SWP.after(s,a,{ok:(u,v,range)=>!frozen(s,u)&&dist(u.position,v.position)<=range&&los(s,u.position,v.position)&&((!carries(s,u)&&!carries(s,v))||dist(u.position,v.position)===1&&coreCanTravel(s)),swap:(x,y)=>swap(s,x,y),event:(k,d)=>event(s,k,d)});}
function royalOps(s){return {dist,eq,neighbors:p=>dirs.map(d=>add(p,d)),los:(p,q)=>los(s,p,q),active:u=>buildingActive(s,u),faction:u=>CH[u.characterId]?.faction,circuit:u=>circuit(s,u),powered:u=>powered(s,u),counter:u=>CH[u.characterId]?.passive?.type==='counterfire',free:p=>free(s,p)&&!(s.core.mode==='ground'&&eq(s.core.position,p)),shield:(u,n)=>shield(s,u,n),infect:(u,n)=>infect(s,u,n),chill:(u,n)=>chillUnit(s,u,n),mark:(u,t)=>mark(s,u,t),cold:u=>cold(s,u),warmed:u=>warmed(s,u),frozen:u=>frozen(s,u),event:(k,d)=>event(s,k,d),canReady:u=>canReadyBasic(s,u,'step'),ready:u=>readyBasic(s,u,'step'),moveRange:u=>moveRange(s,u),carrier:u=>carries(s,u),move:(u,path,n)=>move(s,u,path,n),followPaths:(c,u,n)=>{try{const next=apply(s,c,{record:false});return next.phase==='actions'&&next.units[u.id]?.position?paths(next,next.units[u.id],n):[];}catch{return []; }},companionStep:(v,path,n)=>{const cmd={type:'basic',action:'step',actorId:v.id,path};if(v.handoffPower)CS.beforeBasic(s,v,csOps(s));paidBasicStep(s,v,cmd,n);if(s.collectionRules)CS.afterBasic(s,v,cmd,csOps(s));if(v.deferredSwap)resolveDeferredBasic(s,v);}};}
function brambleOps(s){return {...structureOps(s),at:p=>at(s,p),active:b=>buildingActive(s,b),canReady:u=>canReadyBasic(s,u,'step'),ready:u=>readyBasic(s,u,'step'),frozen:u=>frozen(s,u),rooted:u=>rooted(s,u),mobile:u=>!!u?.position&&!u.isBuilding&&!u.isGeneral&&!frozen(s,u)&&!rooted(s,u)&&(!carries(s,u)||coreCanTravel(s)),home:(u,p)=>homeAllowed(s,u,p),canStep:(u,p)=>!!u?.position&&p&&Number.isInteger(p.q)&&Number.isInteger(p.r)&&dist(u.position,p)===1&&free(s,p)&&homeAllowed(s,u,p)&&!u.isGeneral&&!u.isBuilding&&!rooted(s,u)&&!frozen(s,u)&&BX.mayWalk(s,u)&&(!carries(s,u)||coreCanTravel(s)),walk:(u,path,n,cross)=>move(s,u,path,n,cross),swap:(u,v)=>{const i=s.events.length;swap(s,u,v);return s.events.slice(i).some(e=>e.type==='move'&&e.unitId===u.id);},armor:u=>passiveMagnitude(u,'reduction'),pierce:u=>passiveMagnitude(u,'pierce'),printShield:(u,n)=>shield(s,u,n)};}
function structureOps(s){return {max:unitMaxHealth,amount:structureMagnitude,circuit:b=>circuit(s,b),powered:b=>powered(s,b),carrier:u=>carries(s,u),los:(a,b)=>los(s,a,b),free:p=>free(s,p)&&!(s.core.mode==='ground'&&eq(s.core.position,p)),shield:(u,n)=>shield(s,u,n,false),heal:(u,n)=>healUnit(s,u,n),infect:(u,n)=>infect(s,u,n),mark:(u,t)=>mark(s,u,t),root:u=>rootUnit(s,u),hit:(b,u,n,extra)=>hit(s,b,u,n,false,{origin:{...b.position},...extra}),remove:(b,why)=>destroyBuilding(s,b,why),log:(e,p)=>event(s,e,p)};}
function bloomOps(s){return {...structureOps(s),active:b=>buildingActive(s,b),mobile:u=>!rooted(s,u)&&!frozen(s,u)&&RX.mayMove(s,u)&&BX.mayWalk(s,u),carrier:u=>carries(s,u),swap:(v,w)=>swap(s,v,w),enemies:a=>combatants(s,other(a.team)).filter(v=>!v.isGeneral||dist(a.position,v.position)<=2),attack:(a,t,n,ctx)=>hit(s,a,t,n,true,ctx),passive:passiveMagnitude,disabled:u=>frozen(s,u),walkable:(u,p)=>!frozen(s,u)&&!rooted(s,u)&&free(s,p)&&homeAllowed(s,u,p)&&(!carries(s,u)||coreCanTravel(s)),step:(u,p)=>move(s,u,[p],1)};}
const cloneState=v=>{if(v===null||typeof v!=='object')return v;if(Array.isArray(v)){const n=v.length,a=new Array(n);for(let i=0;i<n;i++)a[i]=cloneState(v[i]);return a;}const o={};for(const k in v)o[k]=k==='training'&&v[k]&&typeof v[k]==='object'?cloneTraining(v[k]):cloneState(v[k]);return o;};
// This is a private immutable-training normalization, not an in-place freeze of a user's
// match. A bot owns its hypothetical state and may request the same normalization before
// entering its custom deployment-filtered enumeration. A legacy state is returned as-is.
export function prepareSearchSnapshot(s){return s.collectionRules&&[...Object.values(s.units),...Object.values(s.cardInstances),...Object.values(s.buildings||{})].some(x=>x.training&&!frozenTraining.has(x.training))?cloneState(s):s;}
const project=p=>({x:Math.sqrt(3)*(p.q+p.r/2),y:1.5*p.r});
// Clip a segment against each crate's open hex interior. Tangencies remain visible.
const visibility=new Map(),distanceCache=new Map();
export function los(s,a,b){const walls=s.mantle?.fields.filter(f=>f.opaque).flatMap(f=>f.tiles).filter(p=>!eq(p,a)&&!eq(p,b))||[];const cache=`${walls.map(key).join(";")}:${s.mapId}:${Ice.sightKey(s)}:${key(a)}:${key(b)}`;if(visibility.has(cache))return visibility.get(cache);const p=project(a),end=project(b),v={x:end.x-p.x,y:end.y-p.y};let visible=true;
 for(const crate of [...C.maps.find(m=>m.id===s.mapId).blocked.filter(p=>!Ice.opened(s,p)),...walls]){const c=project(crate);let lo=0,hi=1;for(let i=0;i<6;i++){const angle=i*Math.PI/3,n={x:Math.cos(angle),y:Math.sin(angle)},num=Math.sqrt(3)/2-1e-8-n.x*(p.x-c.x)-n.y*(p.y-c.y),den=n.x*v.x+n.y*v.y;if(Math.abs(den)<1e-10){if(num<0){lo=2;break;}}else if(den>0)hi=Math.min(hi,num/den);else lo=Math.max(lo,num/den);}if(hi-lo>1e-8&&hi>0&&lo<1){visible=false;break;}}
 visibility.set(cache,visible);return visible;
}
const rng=(s,t)=>{let x=s.rngByTeam[t]|0;x^=x<<13;x^=x>>>17;x^=x<<5;s.rngByTeam[t]=x>>>0;return (x>>>0)/4294967296;};
const shuffle=(s,t,a)=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(rng(s,t)*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
function refill(s,t){const p=s.players[t];while(p.hand.length<C.rules.startingHand){if(!p.drawPile.length){p.drawPile=shuffle(s,t,p.discardPile.splice(0));if(!p.drawPile.length)break;}p.hand.push(p.drawPile.shift());}}
function drawOne(s,t){const p=s.players[t];if(!p.drawPile.length)p.drawPile=shuffle(s,t,p.discardPile.splice(0));if(p.drawPile.length){p.hand.push(p.drawPile.shift());event(s,'draw',{team:t});}}
const event=(s,type,data={})=>s.events.push({type,...data});
export const factionOf=deck=>C.familyVersion===1&&deck.characters.length===4
 ?deck.characters.map(id=>CH[id]?.faction).find(f=>f&&f!=='neutral')
 :withLegacy(()=>CH[deck.characters[0]]?.faction||'robots');
// The opening rule travels with the authoritative initial state and replay.
// Missing rules keep the original energy curve, even for an older ranked save.
export const openingReply=(s,t=s.activeTeam)=>s.openingRule==='ranked-reply-v1'&&t===other(s.firstTeam)&&s.players[t].turnsStarted===1;
export const energyAllowance=(s,t=s.activeTeam)=>Math.min(C.rules.maxEnergy,C.rules.startingEnergy+Math.max(0,s.players[t].turnsStarted-1)*C.rules.energyGrowthPerOwnerTurn+(openingReply(s,t)?1:0));
export const returnTurns=(s,u)=>u.position||u.isGeneral?0:Math.max(0,(s.deploymentMode==='paid'?u.deployAvailableOwnerTurn||0:u.respawnAtOwnerTurn)-s.players[u.team].turnsStarted);
export const deployCost=(s,u)=> (CH[u?.characterId]?.deploymentCost||0)+Number(u?.deployments===1&&u.characterId==='puffball'&&M.has(u,'3b'));
export function deploymentHexes(s,u){if(!u||u.isGeneral||u.position||u.inside||s.deploymentMode!=='paid'||u.deployments>=2)return [];return cells(s).filter(p=>side(u.team,s).respawnRows.includes(p.r)&&free(s,p)).sort((a,b)=>dist(a,u.originalSlot)-dist(b,u.originalSlot)||a.r-b.r||a.q-b.q);}
export const canDeploy=(s,u)=>s.phase==='actions'&&s.deploymentMode==='paid'&&!!u&&!u.isGeneral&&!u.position&&u.team===s.activeTeam&&u.deployments<2&&(u.deployAvailableOwnerTurn||0)<=s.players[u.team].turnsStarted&&s.players[u.team].energy>=deployCost(s,u)&&deploymentHexes(s,u).length>0;
export const rooted=(s,u)=>!!u.root&&u.root.untilOwnerTurn>=s.players[u.team].turnsStarted;
export const frozen=(s,u)=>!!u?.position&&!!u.frozen&&u.frozen.untilOwnerTurn>=s.players[u.team].turnsStarted;
export const warmed=(s,u)=>!!u?.position&&!!u.warm&&u.warm.untilOwnerTurn>=s.players[u.team].turnsStarted;
export const cold=(s,u)=>!!u?.position&&((u.chill||0)>0||frozen(s,u));
export const personalCards=deck=>C.familyVersion===1&&deck.characters.length===3?withLegacy(()=>personalCards(deck)):deck.characters.flatMap(id=>CH[id]?.signatureCardIds||[]);
export const commonSlots=deck=>14-personalCards(deck).length;
// Complete older saved decks and provide convenient defaults for generated teams.
export function completeDeck(deck){
 if(C.familyVersion===1&&deck.characters.length===3)return withLegacy(()=>completeDeck(deck));
 if(C.familyVersion===1&&deck.characters.length===4&&Array.isArray(deck.commonCards)&&deck.commonCards.length>=10){
  const converted=migrateDeck({C,CH,withLegacy,factionOf,validateDeck},deck);
  return structuredClone(converted??deck);
 }
 const d=structuredClone(deck),need=commonSlots(d);d.commonCards=(d.commonCards||[]).filter(id=>CA[id]?.kind==='common'&&(!CA[id].faction||CA[id].faction===factionOf(d))).slice(0,need);const pool=['cmd_dash','cmd_guard','cmd_strike','cmd_shove','cmd_swap','cmd_repair','cmd_cleanse',...C.cards.filter(c=>c.kind==='common'&&c.faction===factionOf(d)).map(c=>c.id)];while(d.commonCards.length<need){const id=pool.find(id=>d.commonCards.filter(c=>c===id).length<2);assert(id,'Not enough shared cards');d.commonCards.push(id);}return d;}
// Old recipes stay legal. A deck using the expansion always has at least
// six shared non-building cards in addition to its four crew signatures.
export function planOverflow(ids){
 return ids.some(id=>CA[id]?.fort)&&ids.filter(id=>CA[id]?.effect?.handler==='build').length>4;
}
export function validateDeck(deck,{size=null}={}){
 if(C.familyVersion===1&&(size===3||size===null&&deck.characters.length===3))return withLegacy(()=>validateDeck(deck,{size}));
 if(C.familyVersion===1){
  const ids=deck.characters,f=factionOf(deck);
  assert(ids.length===4&&ids.every(id=>CH[id]?.active&&!CH[id].legacy),'Choose four active crew');
  assert(ids.filter(id=>CH[id].faction==='neutral').length<=2,'Choose at most two neutral crew');
  assert(C.generals.some(g=>g.faction===f)&&(!deck.faction||deck.faction===f)&&ids.every(id=>['neutral',f].includes(CH[id].faction)),'Choose one faction');
  assert(deck.generalId===undefined||deck.generalId===C.generals.find(g=>g.faction===f)?.id,'Choose the general of this faction');
  assert(!planOverflow(deck.commonCards),'Keep at most four building cards when using new plans');
  assert(deck.commonCards.length===10&&personalCards(deck).length===4,'Choose ten shared cards');
 }
 assert((size?deck.characters.length===size:[3,4].includes(deck.characters.length))&&new Set(deck.characters).size===deck.characters.length&&deck.characters.every(c=>CH[c]&&!CH[c].isGeneral&&!CH[c].isBuilding),'Choose '+(size||'three or four')+' different crew units');assert(C.familyVersion===1||new Set(deck.characters.map(id=>CH[id].faction)).size===1,'Choose units from one faction');assert(deck.commonCards.length===commonSlots(deck)&&deck.commonCards.every(c=>CA[c]?.kind==='common'),'Choose '+commonSlots(deck)+' faction or neutral cards to make 14');assert(deck.commonCards.every(id=>!CA[id].faction||CA[id].faction===factionOf(deck)),'A deck may use only its own faction spells and neutral spells');assert(deck.commonCards.every(c=>deck.commonCards.filter(x=>x===c).length<=2),'At most two copies of a common card');}
function coreCreateMatch({south=null,north=null,mapId='atrium',seed=314159,mode='solo',difficulty='standard',firstTeam='S',objective='heist',deploymentMode='classic',progression=null,rankedOpening=false}={}){
 assert(['classic','paid'].includes(deploymentMode),'Unknown deployment mode');
 assert(['heist','assault'].includes(objective),'Unknown game mode');const presets=objective==='assault'?C.assaultPresets:C.presets;south??=presets.find(d=>d.recommended&&d.faction==='robots')||presets[0];north??=presets.find(d=>d.recommended&&d.faction==='aliens')||presets[1];if(C.familyVersion===1){
  // Only fill omitted orders. Reject illegal explicit lineups at the boundary.
  for(const d of [south,north])if(d.commonCards!==undefined)validateDeck(d,{size:4});
 }
 south=completeDeck(south);north=completeDeck(north);validateDeck(south,{size:objective==='assault'?4:3});validateDeck(north,{size:objective==='assault'?4:3});assert(C.maps.some(m=>m.id===mapId));
 const s={...(C.familyVersion===1?{familyVersion:1,family:{}}:{}),schemaVersion:2,designVersion:C.designVersion,contentHash:CONTENT_HASH,objective,mapId,mode,difficulty,firstTeam,activeTeam:firstTeam,globalTurn:1,completedPlayerTurns:0,phase:'actions',units:{},buildings:{},players:{},cardInstances:{},core:objective==='assault'?{mode:'disabled'}:{mode:'ground',position:{q:0,r:0}},coreTravelTurn:0,coreTravelUsed:0,extraction:null,rngByTeam:{S:seed||1,N:(seed^0x7f4a7c15)>>>0||2},winner:null,resultReason:null,nextCommandSequence:0,events:[],history:[],zones:[]};
 for(const [t,deck]of [['S',south],['N',north]]){s.players[t]={characterIds:[...deck.characters],hand:[],drawPile:[],discardPile:[],energy:0,cyclesUsed:0,turnsStarted:0,score:0,faction:factionOf(deck),resource:0};deck.characters.forEach((id,i)=>{const p={...side(t,s).startingSlots[i]};s.units[`${t}:${id}`]={id:`${t}:${id}`,characterId:id,...(s.familyVersion?{familyVersion:1}:{}),team:t,position:p,originalSlot:{...p},health:CH[id].maxHealth,shield:0,mark:null,momentum:false,respawnAtOwnerTurn:null,shieldSharedTurn:null};});
 if(isAssault(s)){const def=C.generals.find(g=>g.faction===factionOf(deck)),pos=side(t,s).generalSlot;s.units[t+':'+def.id]={id:t+':'+def.id,characterId:def.id,team:t,isGeneral:true,position:{...pos},originalSlot:{...pos},health:def.maxHealth,shield:0,mark:null,momentum:false,respawnAtOwnerTurn:null};}
 const defs=[...deck.characters.flatMap(id=>CH[id].signatureCardIds),...deck.commonCards];defs.forEach((id,i)=>{const instance=`${t}:c${i}`;s.cardInstances[instance]={definitionId:id,owner:t};s.players[t].drawPile.push(instance);});shuffle(s,t,s.players[t].drawPile);refill(s,t);}
 if(progression){assert(progression.version===1&&typeof progression.rulesId==='string'&&progression.teams?.S&&progression.teams?.N,'Unsupported progression snapshot');let changed=false;
  for(const u of Object.values(s.units)){const p=progression.teams[u.team][u.characterId];if(p){u.training=cloneTraining(p);u.health=unitMaxHealth(u);changed=true;}}
  for(const ci of Object.values(s.cardInstances)){const p=progression.teams[ci.owner][ci.definitionId];if(p){ci.training=cloneTraining(p);changed=true;if(BOWN.supports(ci.definitionId)&&Object.keys(p.hooks||{}).some(k=>k.startsWith('brambleOwned.'))){const u=s.units[ci.owner+':'+CA[ci.definitionId].actor];if(u)u.bownTracked=true;}}}
  if(changed)s.collectionRules={version:COLLECTION_RULES_PROTOCOL,rulesId:progression.rulesId,kind:progression.kind,cap:progression.cap};
 }
 // The journal replays from the opening board, including old matches still
 // waiting for settlement. An absent version keeps the original turn rules.
 s.turnRulesVersion=2;
 s.deploymentMode=deploymentMode;
 if(deploymentMode==='paid')for(const u of units(s).filter(u=>!u.isGeneral)){u.position=null;u.health=0;u.deployments=0;u.deployAvailableOwnerTurn=0;}
 M.init(s,mantlePorts);startTurn(s);if(s.collectionRules)runTrainingReactions(s,{type:'start'});
 // The energy rule is unchanged. Store the shield in the initial board only,
 // so a resume, replay or old energy-only journal never creates another one.
 if(rankedOpening){
  assert(isAssault(s)&&deploymentMode==='paid','Ranked opening requires paid assault');
  s.openingRule='ranked-reply-v1';
  const defender=general(s,other(firstTeam));
  defender.shield=Math.min(2,defender.shield+1);
 }
 return s;
}
function extractionValid(s){const e=s.extraction,u=e&&s.units[e.carrierId];return e&&u?.position&&!frozen(s,u)&&carries(s,u)&&onPad(u)&&!contested(s,u);}
function checkExtraction(s){if(s.extraction&&!extractionValid(s)){s.extraction=null;event(s,'disarmed');}}
function pickup(s,u){if(s.core.mode==='ground'&&eq(s.core.position,u.position)){s.core={mode:'carried',carrierId:u.id};s.coreTravelTurn=s.globalTurn;s.coreTravelUsed=C.rules.coreOrdinaryTravelHexesPerTurn||2;event(s,'pickup',{unitId:u.id,position:{...u.position}});}}
function startTurn(s){const t=s.activeTeam,p=s.players[t];p.turnsStarted++;M.current(s)?.early();rimeEvent(s,{kind:'turnStart',team:t});if(s.bownActive)BOWN.expire(s,t,bownOps(s));if(s.circuitParcels)CF.expire(s,t,'start');if(s.empFields)EMP.start(s,t);if(s.collectionRules){BCommon.start(s,t,commonBrambleOps(s));BO.start(s,t);BS.start(s,t);CX.start(s,t);CS.start(s,t);PG.start(s,t);SP.begin(s,t);BF.start(s,t);BB.start(s,t);}if(s.collectionRules)GX.expire(s,t,royalOps(s));if(s.collectionRules)FT.maintain(s,{shield},t);if(s.collectionRules)for(const u of units(s).filter(u=>u.team===t)){if(u.pressureDressing?.expires<=p.turnsStarted)delete u.pressureDressing;if(u.returnVisit?.expires<=p.turnsStarted)delete u.returnVisit;}if(extractionValid(s)&&s.extraction.team===t){p.score++;event(s,'bank',{team:t,unitId:s.extraction.carrierId});s.extraction=null;s.core={mode:'pendingRespawn',afterTurn:s.globalTurn};if(p.score>=2){s.phase='ended';s.winner=t;s.resultReason='twoCores';return;}}
 for(const u of units(s).filter(u=>s.deploymentMode!=='paid'&&u.team===t&&!u.position&&!u.inside&&!u.isGeneral&&u.respawnAtOwnerTurn<=p.turnsStarted)){const choices=[u.originalSlot,...cells(s).filter(p=>side(t,s).respawnRows.includes(p.r)).sort((a,b)=>dist(a,u.originalSlot)-dist(b,u.originalSlot)||a.r-b.r||a.q-b.q)];const pos=choices.find(p=>free(s,p));if(pos){u.position={...pos};u.health=unitMaxHealth(u);u.shield=0;u.respawnAtOwnerTurn=null;u.spores=0;u.root=null;u.power=0;u.evolved=false;u.passiveUsedTurn=null;u.armorUsedTurn=null;u.chill=0;u.frozen=null;u.warm=null;M.current(s)?.deploy(u);pickup(s,u);event(s,'respawn',{unitId:u.id});}}
 p.energy=energyAllowance(s,t);if(s.collectionRules)BZ.start(s,t,finalBloomOps(s));startInfrastructureTurn(s,t);if(s.bloomEscrows?.length)BZ.afterStart(s,t);if(s.collectionRules)BL.afterOwnStart(s,t,bloomOps(s));p.cyclesUsed=0;s.phase='actions';M.current(s)?.start();event(s,'turn',{team:t});
}
function endTurn(s){M.current(s)?.end();const t=s.activeTeam,p=s.players[t];rimeEvent(s,{kind:'turnEnd',team:t});if(s.circuitParcels)CF.expire(s,t,'end');if(s.collectionRules){BCommon.end(s,t,commonBrambleOps(s));BO.end(s,t);BS.end(s,t);CX.end(s,t,circuitAreaOps(s));RL.end(s);CS.end(s,csOps(s));BB.finish(s,t,burstOps(s));BR.finish(s,t);OL.end(s);XF.end(s);PG.end(s);SP.end(s);FR.end(s);SWP.expire(s);}if(s.collectionRules)BL.afterOwnEnd(s,t);if(s.collectionRules)for(const b of structures(s,t))SX.structureReserve(s,b,structureOps(s));if(s.dashTokens)delete s.dashTokens;for(const u of units(s)){if(u.stasis)continue;u.momentum=false;u.power=0;if(u.root&&u.team===t&&u.root.untilOwnerTurn<=p.turnsStarted){if(s.collectionRules)BC.rootLoss(s,u);u.root=null;}}
 // Scramble and EMP can mark structures as well as crew and generals.
 const expireMark=u=>{if(!u.stasis&&u.mark?.sourceTeam===t&&u.mark.expiresAfterSourceTurn<=p.turnsStarted)u.mark=null;};
 units(s).forEach(expireMark);
 if(s.turnRulesVersion===2)structures(s).forEach(expireMark);
 // Voluntary Thaw restores extraction. Expiring Frozen after play is too late to arm it.
 const frozenCarrier=s.turnRulesVersion===2&&s.core.mode==='carried'&&frozen(s,s.units[s.core.carrierId])?s.core.carrierId:null;
 for(const u of units(s).filter(x=>x.team===t&&(x.position||x.inside)&&!x.stasis)){if(u.warm&&u.warm.untilOwnerTurn<=p.turnsStarted)u.warm=null;if(u.frozen&&u.frozen.untilOwnerTurn<=p.turnsStarted)thawUnit(s,u);else if(u.chill>0){u.chill--;event(s,'chillDecay',{unitId:u.id,amount:u.chill});}}
 if(s.collectionRules)BZ.expiringZones(s,t,finalBloomOps(s));s.zones=(s.zones||[]).filter(z=>z.team!==t||z.expiresAfterOwnerTurn>p.turnsStarted);
 const carrier=s.core.mode==='carried'&&s.units[s.core.carrierId];if(carrier&&carrier.id!==frozenCarrier&&carrier.team===t&&!frozen(s,carrier)&&onPad(carrier)&&!contested(s,carrier)){s.extraction={team:t,carrierId:carrier.id,armedAtTurn:s.globalTurn};event(s,'armed',{unitId:carrier.id});}refill(s,t);
 if(s.core.mode==='pendingRespawn'){s.core={mode:'ground',position:{q:0,r:0}};const u=at(s,s.core.position);if(u)pickup(s,u);event(s,'coreSpawn');}
 s.completedPlayerTurns++;if(isAssault(s)&&s.completedPlayerTurns>=64){s.phase='ended';const a=general(s,'S').health,b=general(s,'N').health;s.winner=a===b?null:a>b?'S':'N';s.resultReason='generalTurnCap';return;}if(!isAssault(s)&&s.completedPlayerTurns>=48){s.phase='ended';s.winner=s.players.S.score===s.players.N.score?null:s.players.S.score>s.players.N.score?'S':'N';s.resultReason='turnCap';return;}
 if(s.collectionRules)BC.afterEnd(s);s.activeTeam=other(t);s.globalTurn++;startTurn(s);
}
// A standing tactical order belongs to the owner, not the opponent whose attack may trigger it.
// Arm only equipped paths, on the owner's turn. Invalid future opportunities do not clear or spend the plan.
function passiveIntent(u,kind){return u?.passiveIntent&&u.training?.hooks?.['crew.passiveTrade']?.find(o=>o.id===u.passiveIntent.id&&o.sourcePassive===kind);}
function claimPassive(s,u,o,v){delete u.passiveIntent;event(s,'passiveOrderSpent',{unitId:u.id,recipient:v?.id,choiceId:o.id});}
function passiveTrade(s,u,kind,z={}){const o=passiveIntent(u,kind);if(!o||!u.position)return false;const picked=s.units[u.passiveIntent.targetId],att=z.source,near=(v,a)=>v?.position&&a?.position&&dist(v.position,a.position)===1,crew=v=>v?.position&&!v.isBuilding&&!v.isGeneral&&v.health>0;
 const cap=v=>crew(v)&&v.shield+Number(!!v.pressureDressing)<3;let v={self:u,passivePatient:z.patient,actualThawedCrew:z.patient,basicVictim:z.victim,attacker:att,adjacentChosenFriendlyCrew:picked,adjacentChosenEnemyCrew:picked,neighborOfActualPatient:picked}[o.target];
 if(o.target==='leastShieldedAdjacentAlly')v=alive(s,u.team).filter(x=>crew(x)&&x.id!==u.id&&near(x,u)&&cap(x)).sort((a,b)=>a.shield-b.shield||a.id.localeCompare(b.id,'en'))[0];
 if(!crew(v))return false;
 if(o.target==='adjacentChosenFriendlyCrew'&&(v.team!==u.team||!near(v,u))||o.target==='adjacentChosenEnemyCrew'&&(v.team===u.team||!near(v,u)||!los(s,u.position,v.position))||o.target==='neighborOfActualPatient'&&(v.team!==u.team||v.id===u.id||!near(v,z.patient)))return false;
 const go=({hasMark:()=>!!v.mark,hasSpore:()=>v.spores>0,enemyHitDidHealthDamageAndHaveShieldCapacity:()=>z.lost>0&&cap(v),attackerVisibleAndRecipientHasShieldCapacity:()=>cap(v),
 healthDamageZeroAndShieldLossPositiveAndMarked:()=>z.lost===0&&z.absorbed>0&&v.mark,hasShieldAndUnmarkedAndSurvived:()=>v.shield>0&&!v.mark,
 coldEnemyHasShield:()=>v.shield>0,coldSurvivesWithoutBonusAndUnmarked:()=>!v.mark,friendlyRecipientHasMark:()=>v.team===u.team&&v.mark,recipientHasMark:()=>v.team===u.team&&v.mark,
 hasShieldCapacity:()=>cap(v),visibleUnmarked:()=>!v.mark,enemyWasWarmAndShieldCapacity:()=>warmed(s,z.victim)&&cap(v),victimWarmAndRecipientShieldCapacity:()=>warmed(s,z.victim)&&cap(v),
 mitigationActuallyPreventedDamageAndHasChill:()=>z.prevented>0&&v.chill>0,actualPatientGrantedPositiveShieldAndNewRecipientHasCapacity:()=>z.gain>0&&cap(v)})[o.when];
 if(!go?.())return false;
 if(o.operation==='removeMark')v.mark=null;else if(o.operation==='removeSpore')v.spores--;else if(o.operation==='grantShield')shield(s,v,o.amount==='printedPassiveAmount'?passiveMagnitude(u,'shield'):o.amount,false);
 else if(o.operation==='peelShieldAndMark'){v.shield--;mark(s,v,u.team);}else if(o.operation==='removeShield')v.shield--;else if(o.operation==='grantMark')mark(s,v,u.team);else if(o.operation==='removeChill')v.chill--;
 else if(o.operation==='transferGrantedShield'){if(z.patient.shield<1)return false;z.patient.shield--;shield(s,v,1,false);}else return false;
 claimPassive(s,u,o,v);return true;
}
function shield(s,u,n,printed=true){if(!u?.position||u.isBuilding||u.stasis)return;let gain=Math.min(n,(u.isGeneral?2:3)-u.shield-(u.pressureDressing?1:0));if(gain>0&&s.mantle)gain=M.current(s)?.gain(u,gain,"shield")??gain;if(gain<=0){if(printed&&s.collectionRules)CCX.overflow(s,u,n,cxOps(s));return;}u.shield+=gain;M.current(s)?.grants.push(u);event(s,'shield',{unitId:u.id,amount:gain});if(s.familyVersion===1)M.current(s)?.dispatch('afterShield',{unit:u,amount:gain});if(printed&&CH[u.characterId].passive?.type==='shieldShare'&&u.shieldSharedTurn!==s.globalTurn){u.shieldSharedTurn=s.globalTurn;const v=alive(s,u.team).filter(v=>v.id!==u.id&&v.shield<(v.isGeneral?2:3)&&dist(u.position,v.position)===1).sort((a,b)=>a.shield-b.shield||a.id.localeCompare(b.id,'en'))[0];if(s.collectionRules&&!passiveIntent(u,'shieldShare')){const before=alive(s,u.team).filter(x=>x!==u).map(x=>[x,x.shield]);if(CCX.share(s,u,v,passiveMagnitude(u,'sharedShield'),cxOps(s))){for(const [w,old] of before)if(w.shield>old)CFO.shared(s,u,w,w.shield-old);return;}}if(v){const trade=passiveIntent(u,'shieldShare'),post=trade?.operation==='transferGrantedShield';if(!post&&passiveTrade(s,u,'shieldShare',{patient:v}))return;const old=v.shield;shield(s,v,passiveMagnitude(u,'sharedShield'),false);if(post)passiveTrade(s,u,'shieldShare',{patient:v,gain:v.shield-old});if(s.collectionRules)CFO.shared(s,u,v,v.shield-old);}}}
function mark(s,u,team){if(u.stasis||M.current(s)?.beforeMark(u,team))return;if(rimeEvent(s,{kind:'beforeMark',unit:u.id}))return;const fresh=!u.mark;if(s.bloomEscrows?.length&&BZ.resist(s,u,'mark',finalBloomOps(s)))return;u.mark={sourceTeam:team,expiresAfterSourceTurn:s.players[team].turnsStarted+1};event(s,'mark',{unitId:u.id});if(fresh)rimeEvent(s,{kind:'newStatus',unit:u.id});}
function hit(s,source,target,n,primary,ctx){if(!target?.position||target.stasis)return;const forward=M.current(s)?.forward;if(primary&&forward?.t===target&&!forward.used){forward.used=true;if(forward.f.source)source=forward.exit;if(forward.f.bonus)n++;}if(target.isGeneral&&source.team!==target.team&&(!(source.position||ctx.origin)||dist(source.position||ctx.origin,target.position)>2)&&!ctx.trap)return;if(target.gridGuard&&source.team!==target.team)CS.guard(target,csOps(s));if(target.sporeGuard)BF.beforeHit(s,source,target,colonyOps(s));const pos={...target.position},beforeHealth=target.health,beforeShield=target.shield,initialPower=source.power,wasSpored=(target.spores||0)>0;let amount=n+(source.counterCharge?CS.retaliation(source,ctx):0)+(source.royalOrders?GX.damageBonus(s,source,target,primary,ctx,royalOps(s)):0);
 if(target.overloadBank&&source.team!==target.team)amount+=OL.spend(s,source,target,primary);
 if(primary&&source.team!==target.team&&source.power){amount+=source.power;source.power=0;CS.onPowerSpent(source);}
 if(primary&&source.team!==target.team&&carries(s,target))amount++;
 if(ctx.basic&&source.team!==target.team&&CH[source.characterId].passive?.type==='flankStrike'&&(alive(s,source.team).some(v=>v.id!==source.id&&dist(v.position,target.position)===1)||s.collectionRules&&BX.incomingFlank(s,source,target))){const n=passiveMagnitude(source,'bonusDamage');ctx.bramblePrintedFlank=n;ctx.brambleAppliedFlank=s.collectionRules?BX.flank(s,source,target,n,ctx,brambleOps(s)):n;amount+=ctx.brambleAppliedFlank;if(source.bownTracked&&ctx.brambleAppliedFlank>0)BOWN.pack(s,source,target,ctx.brambleAppliedFlank);}if(s.collectionRules)amount=BX.attackBudget(s,source,target,amount,ctx,brambleOps(s));
 let iceTrade=false;if(ctx.basic&&source.team!==target.team&&CH[source.characterId].passive?.type==='icebreaker'&&cold(s,target)&&!ctx.noIceBonus){const ord=passiveIntent(source,'icebreaker');
  if(ord&&!target.isGeneral&&!target.isBuilding){const tmp=cloneState(s),u=tmp.units[source.id],v=tmp.units[target.id];u.power=initialPower;hit(tmp,u,v,n,primary,{...ctx,noIceBonus:true});iceTrade=!!v.position&&v.health>0&&(ord.operation==='removeShield'?v.shield>0:!v.mark);}
  if(!iceTrade){const inc=passiveMagnitude(source,'bonusDamage');const earned=s.collectionRules?RX.coldBonus(s,source,target,inc,ctx,rimeOps(s)):inc;amount+=earned;if(earned>0)rimeNote(s,source,'coldBonus',{targetId:target.id});}}
 if(s.collectionRules)amount=RX.adjustHit(s,source,target,amount,ctx);
 if(ctx.basic&&target.isBuilding&&CH[source.characterId].passive?.type==='demolition')amount+=s.collectionRules?CCX.shotStrip(s,source,target,passiveMagnitude(source,'bonusDamage'),cxOps(s)):passiveMagnitude(source,'bonusDamage');
 if(s.collectionRules)amount=CCX.damageBudget(s,source,target,amount,primary,ctx,cxOps(s));
 let bloomCleanAfter=false;const armor=CH[target.characterId]?.passive?.type==='armor';if(source.team!==target.team&&armor&&target.armorUsedTurn!==s.globalTurn&&(!s.collectionRules||RX.selfArmor(s,target,amount,rimeOps(s))&&BX.ownArmor(s,target,amount,passiveMagnitude(target,'reduction'),brambleOps(s),ctx))){bloomCleanAfter=!!s.collectionRules&&BL.armorBefore(s,target,source,passiveMagnitude(target,'reduction'),amount,bloomOps(s));if(!bloomCleanAfter){const original=amount;amount=Math.max(0,amount-(s.collectionRules?CCX.armor(s,target,amount,passiveMagnitude(target,'reduction'),cxOps(s)):passiveMagnitude(target,'reduction')));if(original>amount){rimeNote(s,target,'armorAbsorb',{});if(s.collectionRules)BOWN.receipt(s,target,'armor',{},1);if(s.collectionRules)CFO.armorReceipt(s,target,original-amount);if(s.collectionRules){BC.armor(s,target);BZ.trace(s,target,'armor',{amount:original-amount});}passiveTrade(s,target,'armor',{prevented:original-amount});}}target.armorUsedTurn=s.globalTurn;}
 if(s.familyVersion===1)amount=Math.max(0,M.current(s)?.dispatch('beforeHit',{source,target,amount,ctx,primary}).amount??amount);
 if(s.mantle)amount=M.current(s)?.defend(source,target,amount,ctx)??amount;let piercing=ctx.pierce||0;piercing=Math.max(piercing,source.pierceCharge?Math.min(amount,CS.pierce(source,primary)):0);if(ctx.basic&&source.runningShotTurn===s.globalTurn){piercing=Math.max(piercing,Math.min(passiveMagnitude(source,'pierce'),amount));source.runningShotTurn=null;event(s,'pierce',{unitId:target.id,amount:piercing});}
 if(s.collectionRules)amount=RX.defense(s,source,target,amount,rimeOps(s));if(s.collectionRules)amount=BL.armorGuard(s,source,target,amount,bloomOps(s));
 if(s.collectionRules){piercing=Math.max(piercing,BX.piercing(s,source,ctx,amount));amount=BX.mitigate(s,source,target,amount,piercing,brambleOps(s));piercing=Math.min(piercing,amount);}if(s.collectionRules)amount=SX.structureGuard(s,source,target,amount,structureOps(s));
 if(s.collectionRules)FT.onHit(s,source,target,amount,{shield,event});
 if(amount>0&&target.ventGuard&&source.team!==target.team)amount=CX.guard(target,amount);if(s.collectionRules)amount=BC.guard(s,source,target,amount,bloomOps(s));if(target.royalOrders?.guard)amount=GX.guardDamage(s,source,target,amount,royalOps(s));piercing=Math.min(piercing,amount);
 if(s.collectionRules){amount=CCX.intercept(s,source,target,amount,piercing,cxOps(s));piercing=Math.min(amount,piercing);}
 if(s.circuitParcels){amount=CF.guard(s,source,target,amount,cfOps(s),piercing);piercing=Math.min(piercing,amount);}
 if(s.bownActive&&source.team!==target.team){amount=BOWN.guard(s,target,amount);piercing=Math.min(piercing,amount);}
 const dressed=target.pressureDressing&&amount-piercing>0?1:0;if(dressed){delete target.pressureDressing;event(s,'pressureBlocked',{unitId:target.id});}
 if(s.bloomEscrows?.length)BZ.incoming(s,source,target,amount,finalBloomOps(s));const ordinary=Math.min(target.shield,Math.max(0,amount-piercing-dressed)),absorbed=ordinary+dressed+(source.team!==target.team&&target.bcReceipts&&(target.bcReceipts.ward||target.bcReceipts.mercyGuard)?BCommon.healthWard(s,target,Math.max(0,amount-ordinary-dressed),commonBrambleOps(s)):0);target.shield-=ordinary;const guarded=amount>absorbed?rimeEvent(s,{kind:'beforeHpLoss',unit:target.id,amount:amount-absorbed,hostile:source.team!==target.team}):0;amount-=guarded;let healthLoss=s.bloomEscrows?.length?BZ.beforeLoss(s,source,target,amount-absorbed,finalBloomOps(s)):amount-absorbed;if(s.mantle&&healthLoss>0){const kept=M.current(s)?.health(source,target,healthLoss,ctx)??healthLoss;amount-=healthLoss-kept;healthLoss=kept;}target.health=Math.max(ctx.spareId===target.id?1:0,target.health-healthLoss);event(s,'damage',{unitId:target.id,amount,absorbed,position:pos,sourceId:source.id,...(s.ultimates?{sourceTeam:source.team,healthLost:beforeHealth-target.health,...(s.turnRulesVersion===2?{turn:s.globalTurn}:{})}:{})});




 if(s.collectionRules&&ordinary&&target.shield===0)CCX.onBroken(s,target,cxOps(s));
 if(s.collectionRules&&source.team!==target.team)BC.shieldLost(s,target,ordinary);const actualWound=beforeHealth-target.health;
 if(s.familyVersion===1)M.current(s)?.dispatch('afterHit',{source,target,wound:actualWound,absorbed:ordinary,ctx,primary});
 M.current(s)?.damaged(source,target,actualWound,ordinary,ctx,wasSpored);if(actualWound>0&&target.health>0&&s.bloomEscrows?.length)BZ.afterLoss(s,target,actualWound,finalBloomOps(s));if(s.bownActive&&target.bown)BOWN.afterHit(s,source,target,actualWound,bownOps(s));if(s.collectionRules){CFO.hitReceipt(s,source,target,Math.max(0,actualWound)+Math.max(0,beforeShield-target.shield),!!ctx.retaliation,source.position||pos);}if(target.seedPatient&&target.health>0)BF.afterBasic(s,source,target,primary,ctx,colonyOps(s));if(s.collectionRules&&beforeHealth>target.health&&target.health>0&&!target.isBuilding&&!target.isGeneral)target.lastHealthLossTurn=s.globalTurn;
 if(iceTrade&&target.health>0)passiveTrade(s,source,'icebreaker',{victim:target});
 if(bloomCleanAfter&&target.health>0&&target.spores>0)target.spores--;
 if(s.collectionRules)RX.afterHit(s,source,target,pos,ctx,rimeOps(s));if(s.collectionRules)BX.onDamage(s,source,target,{beforeShield,beforeHealth,pos},ctx,brambleOps(s));if(ctx.basic&&source.team!==target.team&&CH[source.characterId].passive?.type==='lifesteal'){const amt=Math.max(0,beforeHealth-target.health);if(!s.collectionRules||!BL.steal(s,source,target,amt,bloomOps(s),ordinary>0&&target.shield===0)){if(s.collectionRules)BC.blood(s,source,target,amt,pos,bloomOps(s));const old=source.health;if(source.characterId==='leech'&&amt>unitMaxHealth(source)-source.health)BZ.trace(s,source,'transfusion',{amount:1});healUnit(s,source,amt);if(source.health>old)BZ.trace(s,source,'lifesteal',{amount:source.health-old});}}
 if(ctx.basic&&source.team!==target.team&&wasSpored&&CH[source.characterId].passive?.type==='contagion'){const others=combatants(s,target.team).filter(v=>v.id!==target.id&&dist(v.position,pos)===1&&(!v.isGeneral||dist(source.position,v.position)<=2)),amt=passiveMagnitude(source,'spores');const prior=s.collectionRules?others.map(x=>x.spores||0):null;if(!s.collectionRules||!BL.propagation(s,source,target,others,amt,bloomOps(s))&&!BC.spread(s,source,target,others,amt,bloomOps(s)))for(const v of others)infect(s,v,amt);if(s.collectionRules){BC.spreadDone(s,source,target,others,prior,bloomOps(s));const fresh=others.find((v,i)=>v.position&&!v.isGeneral&&!v.isBuilding&&(v.spores||0)>prior[i]);if(fresh)BZ.trace(s,source,'witness',{target:fresh.id,hex:{...fresh.position}});}}
 if(target.health>0&&beforeHealth>target.health)rimeEvent(s,{kind:'hurt',unit:target.id,hp:beforeHealth-target.health});if(s.collectionRules&&target.health>0&&beforeHealth>target.health){SX.structureAfterHealthLoss(s,target,structureOps(s));if(source.team!==target.team)BL.postHealthLoss(s,target,bloomOps(s));}
 if(target.health>0&&beforeHealth>target.health&&source.team!==target.team&&target.returnVisit){delete target.returnVisit;healUnit(s,target,1);event(s,'returnVisitHeal',{unitId:target.id});}
 if(target.health>0&&beforeHealth>target.health&&source.team!==target.team&&!target.isBuilding&&!target.isGeneral&&s.units[target.team+':patch']?.nightShift)interruptMender(s,target);
 if(!ctx.keepCold&&target.health>0&&amount-absorbed>0&&frozen(s,target))thawUnit(s,target);
 if(target.health>0&&amount>0&&source.team!==target.team&&!ctx.retaliation&&CH[target.characterId]?.passive?.type==='counterfire'&&source.position&&(dist(target.position,source.position)<=2&&los(s,target.position,source.position)||s.collectionRules&&CCX.counterOrigin(s,target,source,ordinary,cxOps(s)))){if(!passiveTrade(s,target,'counterfire',{source,lost:Math.max(0,amount-absorbed),absorbed:ordinary})&&(!s.collectionRules||!BL.counter(s,target,source,passiveMagnitude(target,'counterDamage'),bloomOps(s)))&&!(s.collectionRules&&CCX.ownsCounter(target)&&CCX.counter(s,target,source,passiveMagnitude(target,'counterDamage'),cxOps(s)))){const retaliate=()=>hit(s,target,source,passiveMagnitude(target,'counterDamage'),false,{retaliation:true});if(ctx.defer)(M.current(s).retaliate??=[]).push(retaliate);else retaliate();if(s.collectionRules){BC.counter(s,target,source,bloomOps(s));BZ.trace(s,target,'counter',{target:source.id});}event(s,'counterfire',{unitId:target.id,targetId:source.id});}}
 if(target.bcReceipts&&source.team!==target.team)BCommon.afterHit(s,target,actualWound,ordinary,commonBrambleOps(s));if(target.deferredBloom&&source.team!==target.team)BB.wounded(s,target,actualWound,burstOps(s));
 if(target.isBuilding){if(target.health===0)destroyBuilding(s,target,source.team!==target.team?'enemy':'friendly');return;}
 if(target.health===0)knockout(s,source,target,pos,ctx);
 if(s.collectionRules&&target.position&&target.health>0&&s.circuitParcels)CFO.afterHit(s,source,target,actualWound,cfOps(s),Math.max(0,actualWound)+ordinary);checkExtraction(s);
}
function knockout(s,source,target,pos,ctx){
 if(s.familyVersion===1)M.current(s)?.dispatch('ko',{source,target,position:pos,ctx});
 if(s.collectionRules)BZ.lose(s,target);if(s.collectionRules){CFO.knockoutReceipt(s,source,target,pos,ctx);CF.onKO(s,target,cfOps(s));}delete target.cfVacated;if(s.collectionRules){delete target.bcReceipts;delete target.packReserve;CCX.lose(s,target);BC.ko(s,target,pos,bloomOps(s));RX.lose(s,target);BX.onKnockout(s,target);delete target.bown;if(s.collectionRules)for(const k of ['supplyMove','ventGuard','railSight','handoffPower','settlePower','counterCharge','pierceCharge','gridGuard','resetBank','leashBloom','slowBloom','taxBloom','deferredBloom','ruptureWarning','purgeReceipt','freedPath','crossfireReserve','buriedSeed','seedPatient','sporeGuard','scopeSight','flagSight','deferredSwap'])delete target[k];}delete target.royalOrders;if(s.collectionRules)BL.loseBody(target);target.evolved=false;delete target.deferredSwap;delete target.repairBank;delete target.lastHealthLossTurn;delete target.overloadBank;delete target.triagePatient;delete target.menderSocket;delete target.menderNominee;delete target.nightShift;delete target.passiveIntent;delete target.returnVisit;delete target.pressureDressing;if(carries(s,target)){s.core={mode:'ground',position:pos};s.extraction=null;event(s,'drop',{position:pos});const prev=target.position;target.position=null;if(s.circuitParcels)CF.dropped(s,target,cfOps(s));}target.position=null;target.shield=0;target.spores=0;target.root=null;target.power=0;target.mark=null;target.momentum=false;target.chill=0;target.frozen=null;target.warm=null;target.respawnAtOwnerTurn=target.isGeneral||s.deploymentMode==='paid'?null:s.players[target.team].turnsStarted+C.rules.respawnOwnerTurnOffset;if(s.deploymentMode==='paid'&&!target.isGeneral)target.deployAvailableOwnerTurn=s.players[target.team].turnsStarted+1;M.current(s)?.ko(target,pos);event(s,'ko',{unitId:target.id,permanent:!target.isGeneral&&s.deploymentMode==='paid'&&target.deployments>=2});}
function loseLastHealth(s,u){
 const p={...u.position};u.health=0;knockout(s,u,u,p,{});checkExtraction(s);
}
function nearest(s,source,pos,exclude,range,marked,needsLOS=true){return combatants(s,other(source.team)).filter(u=>u.id!==exclude&&(!u.isGeneral||source.position&&dist(source.position,u.position)<=2)&&(!marked||u.mark)&&dist(pos,u.position)<=range&&(!needsLOS||los(s,pos,u.position))).sort((a,b)=>dist(pos,a.position)-dist(pos,b.position)||a.id.localeCompare(b.id,'en'))[0];}
function echo(s,source,ctx){if(ctx.echo){const e=ctx.echo,t=nearest(s,source,e.pos,e.exclude,2,true);if(t){hit(s,source,t,1,false,{});event(s,'echo',{sourceId:source.id,unitId:t.id});}ctx.echo=null;}}
function move(s,u,path,max,cross=false){const mr=M.current(s);mr?.beforeWalk(u);const walkStart=u.position;if(s.collectionRules){assert(CCX.movable(s,u),'Circuit: anchored');CCX.preMove(s,u,path||[],cross,cxOps(s));}if(s.collectionRules)assert(CCX.movable(s,u)&&RX.mayMove(s,u)&&BX.mayWalk(s,u),'Guard has reserved armor against forced movement');assert(!frozen(s,u),'This unit is Frozen. Thaw it for 1 energy before acting');assert(!rooted(s,u),'This unit is Rooted through its next turn; walking and blink are blocked');assert(Array.isArray(path)&&path.length>0&&path.length<=max,'Choose a legal path');assert(!carries(s,u)||path.length<=1,'Carriers move one hex per command');if(s.bloomEscrows?.length&&paths(s,u,max,cross).some(x=>JSON.stringify(x)===JSON.stringify(path))&&BZ.voluntary(s,u,path.at(-1),finalBloomOps(s)))return 0;if(u.leashBloom&&s.activeTeam===u.team)BR.validatePath(u,path,{need:assert,dist});const visited=new Set([key(u.position)]);let steps=0,carried=carries(s,u);
 if(carried)spendCoreTravel(s);
 for(let i=0;i<path.length;i++){const p=path[i];assert(p&&Number.isInteger(p.q)&&Number.isInteger(p.r)&&dist(u.position,p)===1&&!blocked(s,p)&&homeAllowed(s,u,p)&&!visited.has(key(p)),'Blocked path');const occ=at(s,p);assert(!blockedStep(s,u,u.position,p)&&(i<path.length-1||!stopBlocked(s,p,u)),"Blocked route");assert(!occ||mr?.cross(u,occ,p)&&i<path.length-1||(cross&&!occ.isBuilding&&occ.team===u.team&&i<path.length-1),'Occupied destination');visited.add(key(p));const prior=u.position;u.position={...p};steps++;if(!occ){if(s.collectionRules){BC.moved(s,u,prior,false,bloomOps(s));BZ.recordMove(s,u,prior);}enterZones(s,u,prior,{voluntary:true});if(u.position)rimeEnter(s,u,prior);if(!u.position)break;pickup(s,u);if(carries(s,u)){carried=true;break;}if(s.collectionRules&&(rooted(s,u)||frozen(s,u)))break;if(mr?.stopped.has(u.id)||s.bownActive&&BOWN.stop(s,u))break;}}

 mr?.afterWalk(u,walkStart,path.slice(0,steps));checkExtraction(s);event(s,'move',{unitId:u.id});return steps;
}
function force(s,actor,target,n,pull,direction=null){if(target.isGeneral||target.isBuilding)return 0;const d=dist(actor.position,target.position);const delta={q:(target.position.q-actor.position.q)/d,r:(target.position.r-actor.position.r)/d};assert(d>0&&dirs.some(v=>eq(v,direction||delta)),'Target must be aligned');const step=direction|| (pull?{q:-delta.q,r:-delta.r}:delta);const mr=M.current(s);if(mr?.resist(actor,target,pull?'pull':'push'))return 0;if(FT.resists(s,actor,target)){event(s,'formationBraced',{unitId:target.id});return 0;}let moved=0;const oldPos={...target.position};for(let i=0;i<n;i++){const p=add(target.position,step);if(!free(s,p)){if(!pull)mr?.collision(actor,target,p);break;}if(i===0&&s.circuitParcels&&CF.denyForce(s,target))return -1;if(i===0&&s.bownActive&&BOWN.brace(s,target))return -1;if(s.collectionRules&&BCommon.consumeBrace(s,target,commonBrambleOps(s)))return -1;if(s.collectionRules&&(CCX.brace(s,target,actor)||RX.forceBlocked(s,target))){event(s,'rimeBlocked',{unitId:target.id});return -1;}if(i===0&&rimeEvent(s,{kind:'beforePush',unit:target.id,legal:true,hostile:actor.team!==target.team}))return -1;if(i===0&&target.royalOrders?.steadfast&&GX.blockForce(s,actor,target,royalOps(s)))return -1;if(s.collectionRules&&BX.beforeForcedStep(s,target,step,i===n-1||!free(s,add(p,step)),brambleOps(s))){event(s,'brambleForcedGuard',{unitId:target.id});break;}const prev=target.position;target.position=p;if(s.collectionRules){BC.moved(s,target,prev,true,bloomOps(s));BZ.recordMove(s,target,prev);}moved++;enterZones(s,target,prev);if(target.position)rimeEnter(s,target,prev);if(!target.position)break;pickup(s,target);checkExtraction(s);if(mr?.stopped.has(target.id))break;}if(moved){mr?.forced(target,oldPos,step);if(s.collectionRules)CCX.pushed(s,target,oldPos,cxOps(s));event(s,'move',{unitId:target.id});}return moved;}
function swap(s,a,b){assert(!Ice.ice(s,a.position)&&!Ice.ice(s,b.position),'Walk onto ice instead of swapping');const mr=M.current(s);if(mr?.resist(a,b,'swap')||mr?.resist(b,a,'swap'))return;if(s.collectionRules&&!BX.canSwap(s,a,b,brambleOps(s)))return;assert(!a.isGeneral&&!b.isGeneral&&!a.isBuilding&&!b.isBuilding,'Generals and buildings cannot be swapped or displaced');if(s.collectionRules){assert(CCX.movable(s,a)&&RX.mayMove(s,a),'Rime: braced actor');if(a.team===b.team)assert(CCX.movable(s,b)&&RX.mayMove(s,b),'Rime: braced crew');else if(CCX.brace(s,b,a)||RX.forceBlocked(s,b))return;}if(a.team!==b.team&&s.collectionRules&&BCommon.consumeBrace(s,b,commonBrambleOps(s)))return;if(s.bownActive&&a.team!==b.team&&BOWN.brace(s,b))return;if(FT.resists(s,a,b)){event(s,'formationBraced',{unitId:b.id});return;}if(b.royalOrders?.steadfast&&GX.blockForce(s,a,b,royalOps(s)))return;if(a.team===b.team&&s.bloomEscrows?.length&&(BZ.voluntary(s,a,b.position,finalBloomOps(s))||BZ.voluntary(s,b,a.position,finalBloomOps(s))))return;if(carries(s,a)||carries(s,b))spendCoreTravel(s);[a.position,b.position]=[b.position,a.position];if(s.collectionRules){BC.moved(s,a,b.position,true,bloomOps(s));BZ.recordMove(s,a,b.position);BC.moved(s,b,a.position,true,bloomOps(s));BZ.recordMove(s,b,a.position);}const oldA={...b.position},oldB={...a.position};enterZones(s,a,oldA,{voluntary:a.team===b.team});if(a.position)rimeEnter(s,a,oldA);enterZones(s,b,oldB,{voluntary:a.team===b.team});if(b.position)rimeEnter(s,b,oldB);if(a.position)pickup(s,a);if(b.position)pickup(s,b);checkExtraction(s);if(s.collectionRules)CCX.postSwap(s,a,b,cxOps(s));event(s,'move',{unitId:a.id});event(s,'move',{unitId:b.id});}


function dashAlternatives(s,a,path,max,ci){enumerationWork('generate');const out=[],end=path.at(-1),start=a.position,vacated=path.at(-2)||start,space=max-path.length;
 const drops=hasTrainingHook(ci,'dash.leaveShield')?[false,true]:[false],clears=hasTrainingHook(ci,'dash.shedMark')&&a.mark?[false,true]:[false],shares=[null];if(space<=0)return [];
 const share=hasTrainingHook(ci,'dash.shareStep'),long=hasTrainingHook(ci,'dash.departureHandoff'),follow=hasTrainingHook(ci,'dash.followThrough');
 if(share||long||follow)for(const v of alive(s,a.team).filter(v=>(enumerationWork('scan'),!v.isGeneral&&v.id!==a.id&&!rooted(s,v)&&!frozen(s,v)))){enumerationWork('scan');for(const d of dirs){enumerationWork('scan');const hex=add(v.position,d);
  if(!(eq(hex,start)||free(s,hex))||eq(hex,end))continue;
  if((share||long)&&dist(v.position,end)===1)shares.push({unitId:v.id,hex,from:'arrival'});
  if(long&&dist(v.position,start)===1)shares.push({unitId:v.id,hex,from:'departure'});
  if(follow&&eq(hex,vacated))shares.push({unitId:v.id,hex,from:'vacated'});}}
 for(const dropShield of drops){enumerationWork('scan');for(const clearMark of clears){enumerationWork('scan');for(const allyStep of shares){enumerationWork('scan');const spend=+dropShield + +clearMark + !!allyStep;if(spend&&spend<=space)out.push({...dropShield&&{dropShield},...clearMark&&{clearMark},...allyStep&&{allyStep}});}}}return out;
}
function resolveDash(s,a,cmd,e,ci){
 const path=cmd.path;if(!Array.isArray(path)||!path.length)return move(s,a,path,e.maxSteps,false);
 const cross=hasTrainingHook(ci,'dash.crossCrew'),crossed=path.slice(0,-1).map(q=>at(s,q)).filter(Boolean);
 if(crossed.length)assert(cross&&crossed.length===1&&crossed[0].team===a.team&&!crossed[0].isGeneral&&!crossed[0].isBuilding,'Dash crosses at most one allied crew');
 const opt=cmd.dash||{},start={...a.position},vacated=path.at(-2)||start;
 assert(Object.keys(opt).every(k=>['dropShield','clearMark','allyStep'].includes(k)),'Unknown Dash option');
 const price=+!!opt.dropShield + +!!opt.clearMark + +!!opt.allyStep;assert(!opt.clearMark||hasTrainingHook(ci,'dash.shedMark')&&a.mark,'No Mark to trade a step for');
 assert(!opt.dropShield||hasTrainingHook(ci,'dash.leaveShield'),'No shield token technique');
 if(price)assert(!carries(s,a),'Core carriers cannot spend unused movement for linked bonuses');
 move(s,a,path,e.maxSteps-price,cross);if(!price)return;
 assert(a.position&&eq(a.position,path.at(-1))&&!carries(s,a),'Dash must complete before allocating its unused movement');
 if(opt.clearMark){a.mark=null;event(s,'dashMarkShed',{unitId:a.id});}
 if(opt.dropShield){assert(!blocked(s,vacated)&&!at(s,vacated),'Shield token needs a clear vacated tile');s.dashTokens=(s.dashTokens||[]).filter(t=>t.team!==a.team);s.dashTokens.push({team:a.team,turn:s.globalTurn,hex:{...vacated}});event(s,'dashShieldLeft',{unitId:a.id,position:vacated});}
 if(opt.allyStep){const q=opt.allyStep,v=s.units[q.unitId];assert(v?.position&&v.team===a.team&&v.id!==a.id&&!v.isGeneral&&!v.isBuilding&&!carries(s,v),'Choose an eligible crew for the shared step');
  const arrival=(hasTrainingHook(ci,'dash.shareStep')||hasTrainingHook(ci,'dash.departureHandoff'))&&q.from==='arrival'&&dist(a.position,v.position)===1;
  const departure=hasTrainingHook(ci,'dash.departureHandoff')&&q.from==='departure'&&dist(start,v.position)===1;
  const follow=hasTrainingHook(ci,'dash.followThrough')&&q.from==='vacated'&&q.hex&&eq(q.hex,vacated);
  assert(arrival||departure||follow,'No matching Dash handoff from that location');move(s,v,[q.hex],1);event(s,'dashHandoff',{unitId:v.id,sourceId:a.id});}
}
export function canReadyBasic(s,u,action){const field=action==='step'?'basicMoveTurn':'basicJabTurn',bonus=action==='step'?'extraMoveReadiedTurn':'extraJabReadiedTurn';return !!u?.position&&u[field]===s.globalTurn&&u[bonus]!==s.globalTurn;}
function readyBasic(s,u,action){if(!canReadyBasic(s,u,action))return;const field=action==='step'?'basicMoveTurn':'basicJabTurn',bonus=action==='step'?'extraMoveReadiedTurn':'extraJabReadiedTurn';u[field]=null;u[bonus]=s.globalTurn;event(s,'ready',{unitId:u.id,action});}


function healUnit(s,u,n){if(!u?.position||u.isGeneral||u.isBuilding||u.stasis||n<=0)return;let actual=Math.min(n,unitMaxHealth(u)-u.health);if(actual>0)actual=M.current(s)?.gain(u,actual,"heal")??actual;if(actual>0){u.health+=actual;event(s,'heal',{unitId:u.id,amount:actual});if(s.familyVersion===1)M.current(s)?.dispatch('afterHeal',{unit:u,amount:actual});}}
function wounded(s,a){return alive(s,a.team).filter(u=>!u.isGeneral&&CH[u.characterId].faction==='aliens'&&dist(a.position,u.position)<=C.rules.symbiosisHealRange&&u.health<unitMaxHealth(u)).sort((a,b)=>(unitMaxHealth(b)-b.health)-(unitMaxHealth(a)-a.health)||a.id.localeCompare(b.id,'en'))[0];}
function infect(s,u,n){if(!u?.position||u.stasis)return;if(s.familyVersion===1&&n>0)n=Math.max(0,M.current(s)?.dispatch('beforeSpore',{unit:u,amount:n}).amount??n);if(n>0&&M.current(s)?.beforeSpore(u))n--;const before=u.spores||0;if(n>0&&before<3&&s.bloomEscrows?.length&&BZ.resist(s,u,'spores',finalBloomOps(s)))return;u.spores=Math.min(3,before+n);if(u.spores!==before)event(s,'spore',{unitId:u.id,amount:u.spores-before});}
function rootUnit(s,u){if(u?.position&&!u.stasis){if(!u.root)rimeEvent(s,{kind:'newStatus',unit:u.id});if(s.bloomEscrows?.length&&BZ.resist(s,u,'root',finalBloomOps(s)))return;u.root={untilOwnerTurn:s.players[u.team].turnsStarted+1};event(s,'root',{unitId:u.id});}}
function thawUnit(s,u){if(!u?.position||u.stasis||u.isGeneral||u.isBuilding)return false;const had=cold(s,u),beforeShield=u.shield;u.chill=0;u.frozen=null;u.warm={untilOwnerTurn:s.players[u.team].turnsStarted+1};if(had&&CH[u.characterId].passive?.type==='thawShield'&&!passiveTrade(s,u,'thawShield')){const n=passiveMagnitude(u,'shield');if(!s.collectionRules||!RX.thawShield(s,u,n,rimeOps(s)))shield(s,u,n,false);}if(had&&CH[u.characterId]?.passive?.type==='thawShield'&&u.shield>beforeShield)rimeNote(s,u,'thawShield',{});if(had)rimeEvent(s,{kind:'actualThaw',unit:u.id});if(had&&s.collectionRules)RX.onThaw(s,u,rimeOps(s));event(s,'thaw',{unitId:u.id});if(had)M.current(s)?.thawed(u);return had;}
function chillUnit(s,u,n){if(!u?.position||u.isGeneral||u.isBuilding||frozen(s,u)||warmed(s,u)||n<=0||u.stasis)return false;n=M.current(s)?.beforeChill(u,n)??n;if(n<=0)return false;n-=rimeEvent(s,{kind:'beforeChill',unit:u.id,amount:n});if(n<=0||warmed(s,u)||frozen(s,u))return false;if(s.bloomEscrows?.length&&BZ.resist(s,u,'cold',finalBloomOps(s)))return false;const count=(u.chill||0)+n;if(count>=3){u.chill=0;u.frozen={untilOwnerTurn:s.players[u.team].turnsStarted+1};rimeEvent(s,{kind:'newStatus',unit:u.id});rimeEvent(s,{kind:'freeze',unit:u.id});event(s,'freeze',{unitId:u.id});checkExtraction(s);}else{u.chill=count;rimeEvent(s,{kind:'newStatus',unit:u.id});event(s,'chill',{unitId:u.id,amount:count});}return true;}
function enterZones(s,u,prior=null,opts={}){if(!u.position||u.stasis)return;M.current(s)?.entry(u,prior,opts);if(!u.position)return;if(s.bloomEscrows?.length)BZ.entered(s,u,finalBloomOps(s),opts);if(!u.position)return;if(s.bcFields?.length||u.bcReceipts)BCommon.enter(s,u,commonBrambleOps(s),prior);if(!u.position)return;if(s.brambleMarks?.length)BO.enter(s,u,boOps(s));if(!u.position)return;if(s.circuitParcels)CF.onEntry(s,u,cfOps(s));if(s.bownActive){const h=bownOps(s);if(u.bown)BOWN.moved(s,u,h);if(!u.position)return;BOWN.enter(s,u,h);}if(s.collectionRules)BC.entered(s,u,bloomOps(s));if(s.supplyCrates?.length)BS.enter(s,u,supplyOps(s));if(s.circuitFields?.length)CX.enter(s,u,circuitAreaOps(s));if(u.ruptureWarning||s.bloomFields?.length)BB.entered(s,u,burstOps(s));if(!u.position)return;if(u.buriedSeed||s.seedFields?.length)BF.entered(s,u,colonyOps(s));if(s.stickyPosts?.length)SP.entered(s,u,sightOps(s));if(s.empFields?.length)EMP.entered(s,u,empOps(s));if(s.collectionRules){CCX.runnerArrived(s,u,null,u.position,cxOps(s));RX.entered(s,u,rimeOps(s));BX.entered(s,u,brambleOps(s));}if(u.royalOrders?.host)GX.entered(s,u,royalOps(s));if(s.collectionRules)FT.maintain(s,{shield});if(s.collectionRules){SX.structureEnter(s,u,structureOps(s));if(!u.position)return;}if(s.dashTokens&&!u.isGeneral&&!u.isBuilding){const token=s.dashTokens.find(z=>eq(z.hex,u.position)&&z.team===u.team&&z.turn===s.globalTurn);
 if(token){s.dashTokens=s.dashTokens.filter(z=>z!==token);shield(s,u,1,false);event(s,'dashShieldClaimed',{unitId:u.id,position:u.position});}}triggerDecoys(s,u);if(!u.position)return;for(const z of [...(s.zones||[])]){if(!u.position||!eq(z.position,u.position)||z.team===u.team)continue;s.zones=s.zones.filter(v=>v!==z);if(z.royalRune)GX.rune(s,u,z,royalOps(s));else if(z.kind==='spore'){if(!s.collectionRules||!BC.pool(s,u,z,bloomOps(s)))infect(s,u,z.amount);}else hit(s,s.units[z.sourceId],u,z.amount,false,{trap:true});event(s,'fieldTriggered',{unitId:u.id,kind:z.kind});if(u.characterId==='drift'&&u.position)rimeNote(s,u,'fieldConsumed',{hex:u.position});}}
function spell(s,a,t,e,command,ctx){const team=a.team,p=s.players[team],origin=t?.position?{...t.position}:null;let consumed=0,center=a.position,selected=null,omit=null;
 const opBy=new Map(),declared=command.evolutionOps||[],available=s.cardInstances[command.cardId]?.training?.hooks?.['spell.operation']||[];
 assert(Array.isArray(declared)&&declared.length<=3,'Invalid evolution operation count');
 for(const arg of declared){const opt=available.find(op=>op.id===arg?.id);assert(opt&&opt.indices.every((j,i)=>!opBy.has(j)&&opt.types[i]===e.ops[j]?.type),'Unknown, conflicting or incompatible operation');
  assert(Object.keys(arg).every(k=>['id','targetId','amount','departure'].includes(k)),'Unknown operation field');const v=arg.targetId&&entity(s,arg.targetId),f=opt.family;
  if(f==='retargetAreaCenter'){assert(v?.position&&v.team===team&&v.id!==a.id&&!v.isGeneral,'Choose a friendly center');const cache=opt.anchor==='friendlyActiveTrailCache';
   assert(dist(a.position,v.position)<=(cache?e.range:1),'Center is too far from caster');
   if(opt.anchor==='adjacentWoundedFriendlyCrew')assert(!v.isBuilding&&v.health<unitMaxHealth(v),'Center needs wounds');else if(opt.anchor==='adjacentFriendlyCrew')assert(!v.isBuilding,'Center needs crew');
   else assert(v.isBuilding&&buildingActive(s,v)&&(cache?v.kind==='cache':opt.anchor==='adjacentActiveFriendlyLivingStructure'?CH[v.characterId].faction==='aliens':powered(s,v)),'Choose an eligible active structure');}
  else if(f==='moveBurstOrigin')assert(arg.departure===true,'Choose the origin or leave the printed arrival burst');
  else if(f==='consumeSporeSubset')assert(t&&Number.isInteger(arg.amount)&&arg.amount>=1&&arg.amount<=t.spores,'Not enough Spores to consume');
  else if(f==='omitOneAreaMember')assert(v?.position&&v.team!==team,'Choose an enemy actually in the affected footprint');
  else if(f==='moveShieldToCrossed'){const first=command.path?.slice(0,-1).map(q=>at(s,q)).find(u=>u?.position&&u.team===team&&!u.isBuilding&&!u.isGeneral&&u.id!==a.id);assert(first&&v?.id===first.id,'Only first ally actually crossed can receive this shield');}
  else{assert(t?.position&&(f!=='splitSinglePayload'||!t.isGeneral&&!t.isBuilding)&&v?.position&&v.id!==t.id&&!v.isGeneral&&!v.isBuilding&&v.team===t.team,'Choose another crew on the same side as primary');
   assert(opt.casterSplit?v.id===a.id:dist(v.position,t.position)===1,'Second recipient out of scope');
   if(opt.wounded||f==='splitSinglePayload'&&opt.types[0]==='heal')assert(v.health<unitMaxHealth(v),'Second patient needs wounds');
   if(f==='splitSinglePayload'&&opt.types[0]==='heal')assert(t.health<unitMaxHealth(t),'Primary patient must be wounded');
   if(opt.types[0]==='thaw')assert(cold(s,v),'Second recipient must be cold');if(opt.types[0]==='cleanse')assert(v.root||v.spores||v.mark||cold(s,v),'No eligible status to remove');if(opt.types[0]==='readyMove')assert(canReadyBasic(s,v,'step'),'Second crew needs a spent Move');
   if(opt.behind)assert(eq(v.position,add(t.position,{q:t.position.q-a.position.q,r:t.position.r-a.position.r})),'Second crew must be in line beyond the primary');}
  for(const j of opt.indices)opBy.set(j,{...opt,arg,v});
 }
 const originOfCast={...a.position};
 const area=xs=>{if(!omit)return xs;assert(xs.some(w=>w.id===omit),'Selected omission is outside the real footprint');return xs.filter(x=>x.id!==omit);};
 const friends=(o={})=>alive(s,team).filter(u=>(!(o.excludeSelf||selected?.excludeCaster)||u.id!==a.id)&&(!o.crewOnly||!u.isGeneral)&&dist(center,u.position)<=(o.radius??2));
 const enemies=()=>combatants(s,other(team)).filter(u=>!u.isGeneral||dist(a.position,u.position)<=2);
 const cleanse=u=>{if(u?.position){u.mark=null;u.spores=0;u.root=null;if(cold(s,u)){thawUnit(s,u);if(CH[a.characterId].passive?.type==='frostMender'&&!passiveTrade(s,a,'frostMender',{patient:u})){const n=passiveMagnitude(a,'heal');if(!s.collectionRules||!RX.healBudget(s,a,u,n,rimeOps(s)))healUnit(s,u,n);}}event(s,'cleanse',{unitId:u.id});}};
 const attack=(u,n)=>{if(u?.position)hit(s,a,u,n,true,ctx);};
 const amount=(o,u=t)=>{let n=(o.amount||0)+consumed*(o.perConsumed||0);if(u){n+=(u.spores||0)*(o.perSpore||0);if(u.spores)n+=o.ifSpored||0;if((u.chill||0)>0)n+=o.ifChilled||0;if(frozen(s,u))n+=o.ifFrozen||0;if(o.flank)n+=Math.min(2,alive(s,team).filter(v=>v.id!==a.id&&u.position&&dist(v.position,u.position)===1).length)*o.flank;}if(o.armoredAllies)n+=Math.min(o.bonusCap||2,friends({radius:1,excludeSelf:true}).filter(v=>v.shield>0).length)*o.armoredAllies;if(o.infectedBonus)n+=enemies().filter(v=>v.spores>0).length*o.infectedBonus;return Math.min(o.maxAmount??o.maxDamage??99,n);};
 for(let k=0;k<e.ops.length;k++){if(!a.position)break;const o=e.ops[k];selected=opBy.get(k);center=selected?.family==='retargetAreaCenter'?selected.v.position:selected?.family==='moveBurstOrigin'?originOfCast:a.position;omit=selected?.family==='omitOneAreaMember'?selected.v.id:null;
  if(ctx.bloomCrew)center=BC.center(ctx.bloomCrew,center);let u=o.who==='actor'?a:t||a,n=amount(o,u);if(ctx.bloomCrew&&BC.castOp(s,a,u,ctx.bloomCrew,o,n,command,originOfCast,ctx,bloomOps(s)))continue;if(selected?.family==='separatePayloadTargets'||selected?.family==='moveShieldToCrossed'){if(selected.onePoint&&n>1){infect(s,u,n-1);n=1;}u=selected.v;}
  if(s.collectionRules&&!selected&&CCX.beforeShieldSpell(s,a,u,o.type,n,cxOps(s)))continue;let rimeAim=null;if(s.collectionRules){const areaR=rimeAim=RX.area(s,a,s.cardInstances[command.cardId]?.definitionId,o.type,originOfCast,rimeOps(s));if(areaR){center=areaR.pos;omit=areaR.omit;}if((!selected||command.rime?.id==='drift.3.a'&&selected.family==='moveShieldToCrossed')&&RX.spellOp(s,a,u,s.cardInstances[command.cardId]?.definitionId,o,n,originOfCast,command,rimeOps(s)))continue;}
  if(!selected&&s.collectionRules&&BX.op(s,a,u,s.cardInstances[command.cardId]?.definitionId,o.type,n,originOfCast,command,brambleOps(s)))continue;if(selected?.family==='splitSinglePayload'){const n2=selected.arg.amount,v=selected.v;assert(Number.isInteger(n2)&&n2>=1&&n2<n,'Split must conserve printed budget and give each at least one');const n1=n-n2;
   if(o.type==='hit'){attack(u,n1);hit(s,a,v,n2,false,ctx);}else{const fn={heal:healUnit,chill:chillUnit,spore:infect,shield}[o.type];assert(fn,'Unavailable split operation');fn(s,u,n1);fn(s,v,n2);}continue;}switch(o.type){

 case 'shield':if(u.position&&!(command.type==='general'&&a.royalShieldDebt&&GX.consumeShieldDebt(a,royalOps(s))))shield(s,u,n);break;
 case 'heal':healUnit(s,u,n);break;
 case 'healWounded':healUnit(s,wounded(s,a),n);break;
 case 'hit':attack(u,n);break;
 case 'spore':infect(s,u,n);break;
 case 'chill':chillUnit(s,u,n);break;
 case 'areaChill':{const ts=enemies().filter(v=>(!rimeAim||v.id!==rimeAim.omit)&&!v.isGeneral&&!v.isBuilding&&dist(center,v.position)<=o.radius&&(los(s,center,v.position)||rimeAim?.sight===v.id)&&!warmed(s,v)&&!frozen(s,v));if(e.ops.length===1)assert(ts.length,'No crew in range can receive Chill');for(const v of ts)chillUnit(s,v,n);break;}
 case 'spreadChill':for(const v of area(enemies().filter(v=>v.id!==t.id&&dist(v.position,origin)<=(o.radius||1)&&los(s,origin,v.position)&&los(s,a.position,v.position))))chillUnit(s,v,n);break;
 case 'shatter':{assert(cold(s,u),'Shatter needs a Chilled or Frozen crew target');const bonus=frozen(s,u)?o.frozenBonus||0:o.chilledBonus||0;thawUnit(s,u);attack(u,n+bonus);event(s,'shatter',{unitId:u.id});break;}
 case 'thaw':{const removed=thawUnit(s,u);if(removed&&CH[a.characterId].passive?.type==='frostMender'&&!passiveTrade(s,a,'frostMender',{patient:u})){const n=passiveMagnitude(a,'heal');if(!s.collectionRules||!RX.healBudget(s,a,u,n,rimeOps(s)))healUnit(s,u,n);}break;}
 case 'mark':if(u.position)mark(s,u,team);break;
 case 'draw':drawOne(s,team);break;
 case 'cleanse':cleanse(u);break;
 case 'root':rootUnit(s,u);break;
 case 'power':if(u.position){u.power=Math.max(u.power||0,n);event(s,'power',{unitId:u.id,amount:n});}break;
 case 'readyMove':readyBasic(s,u,'step');break;
 case 'readyJab':readyBasic(s,u,'jab');break;
 case 'requireSpore':assert(u.spores>0,'Choose an enemy with Spores');break;
 case 'consume':assert(u.spores>0,'Choose an enemy with Spores to consume');consumed=selected?.family==='consumeSporeSubset'?selected.arg.amount:u.spores;u.spores-=consumed;event(s,'consume',{unitId:u.id,amount:consumed});break;
 case 'teamHeal':for(const v of friends(o))healUnit(s,v,n);break;
 case 'teamShield':for(const v of friends(o))shield(s,v,n);break;
 case 'teamCleanse':for(const v of friends(o))cleanse(v);break;
 case 'teamPower':for(const v of friends(o)){v.power=Math.max(v.power||0,n);event(s,'power',{unitId:v.id,amount:n});}break;
 case 'proliferate':for(const v of enemies().filter(v=>v.spores>0))infect(s,v,n);break;
 case 'spread':for(const v of area(enemies().filter(v=>v.id!==t.id&&dist(v.position,origin)===1)))infect(s,v,n);break;
 case 'adjacentSpores':for(const v of enemies().filter(v=>dist(center,v.position)<=(o.radius||1)))infect(s,v,n);break;
 case 'symbioticShield':for(const v of friends())if(enemies().some(w=>w.spores>0&&dist(v.position,w.position)===1))shield(s,v,n);break;
 case 'infectedShield':{const count=enemies().filter(v=>v.spores>0).length;assert(count,'Requires a spored enemy');shield(s,u,count);break;}
 case 'splash':case 'splashMark':case 'sporeBounce':for(const v of area(enemies().filter(v=>v.id!==t.id&&dist(v.position,origin)<=(o.type==='sporeBounce'?2:1)&&los(s,origin,v.position)&&(o.type!=='sporeBounce'||v.spores>0)))){if(o.type==='splashMark')mark(s,v,team);else hit(s,a,v,n,false,ctx);}break;
 case 'drain':{const before=u.health;attack(u,n);healUnit(s,a,Math.min(o.maxHeal??99,Math.max(0,before-u.health)));break;}
 case 'detonate':{const ts=area(enemies().filter(v=>v.spores>0&&dist(ctx.bloomCrew?center:a.position,v.position)<=o.radius&&los(s,ctx.bloomCrew?center:a.position,v.position)&&!(ctx.bloomCrew?.id==='eclipse.3.a'&&ctx.bloomCrew.v?.id===v.id)));assert(ts.length,'Requires a spored enemy within range');for(const v of ts){const count=v.spores;v.spores=0;attack(v,o.amount+count*o.perSpore);}break;}
 case 'areaHit':for(const v of enemies().filter(v=>(!rimeAim||v.id!==rimeAim.omit)&&dist(rimeAim?.pos||a.position,v.position)<=o.radius&&(los(s,rimeAim?.pos||a.position,v.position)||rimeAim?.sight===v.id)))attack(v,n);break;

 case 'sacrifice':assert(a.health>n,'Need more than '+n+' health');a.health-=n;event(s,'damage',{unitId:a.id,amount:n,absorbed:0,position:{...a.position},sourceId:a.id});break;
 case 'stealShield':{const count=Math.min(n,u.shield);u.shield-=count;shield(s,a,count);break;}




 case 'shelter':for(const v of friends(o))shield(s,v,n);break;
 case 'push':case 'pull':if(t.position){const d=dist(a.position,t.position),delta={q:(t.position.q-a.position.q)/d,r:(t.position.r-a.position.r)/d};if(d>0&&dirs.some(v=>eq(v,delta)))force(s,a,t,n,o.type==='pull');else if(o.type==='pull')assert(false,'Pull requires an aligned enemy');}break;
 case 'pushAll':for(const v of area(enemies().filter(v=>dist(a.position,v.position)===1)))force(s,a,v,n,false);break;
 case 'swap':assert((!carries(s,a)&&!carries(s,t))||dist(a.position,t.position)===1,'Carrier swaps require adjacency');swap(s,a,t);break;
 case 'move':move(s,a,command.path,o.amount,o.cross);break;
 case 'blink':{const pos=command.hex;assert(!rooted(s,a)&&(!s.collectionRules||CCX.movable(s,a)&&RX.mayMove(s,a)),'This unit is Rooted or braced; blink is blocked');assert(pos&&free(s,pos)&&homeAllowed(s,a,pos)&&(ctx.bloomCrew?.id==='wisp.3.a'||dist(a.position,pos)<=e.range)&&dist(a.position,pos)>0,'Choose a free destination in range');if(s.bloomEscrows?.length&&BZ.voluntary(s,a,pos,finalBloomOps(s)))return;if(carries(s,a)){assert(dist(a.position,pos)===1,'Carriers blink only one hex');spendCoreTravel(s);}a.position={...pos};if(s.collectionRules){BC.moved(s,a,originOfCast,false,bloomOps(s));BZ.recordMove(s,a,originOfCast);}enterZones(s,a,originOfCast,{voluntary:true});if(a.position)rimeEnter(s,a,originOfCast);if(a.position)pickup(s,a);if(ctx.bloomCrew)BC.postBlink(s,a,ctx.bloomCrew,bloomOps(s));if(s.collectionRules)RX.blinked(s,a,originOfCast);checkExtraction(s);event(s,'move',{unitId:a.id});break;}
 case 'zone':{const pos=command.hex;assert(pos&&free(s,pos)&&((p)=>dist(p,pos)<=e.range&&los(s,p,pos))(ctx.bloomCrew&&['brood.1.a','brood.3.a'].includes(ctx.bloomCrew.id)?ctx.bloomCrew.r.hex:a.position),'Place a field on a visible free hex');assert(!(s.zones||[]).some(z=>eq(z.position,pos))&&!(s.bloomEscrows||[]).some(z=>z.field&&eq(z.hex,pos)),'This hex already has a field');s.zones??=[];assert(s.zones.filter(z=>z.team===team).length<3,'At most three fields per crew');s.zones.push({team,sourceId:a.id,position:{...pos},kind:o.zone,amount:n,expiresAfterOwnerTurn:p.turnsStarted+2});event(s,'field',{team,position:pos,kind:o.zone});break;}
 default:throw new Error('Unimplemented spell operation '+o.type);
 }}echo(s,a,ctx);checkExtraction(s);
}

function coreApply(state,command,{record=true}={}){enumerationWork('attempt');if(command.circuitVariant!==undefined)assert(state.collectionRules&&command.type==='play'&&command.circuitVariant&&Object.keys(command).every(k=>['type','cardId','mode','actorId','targetId','targetIds','recipientId','hex','path','circuitVariant'].includes(k)),'Choose exactly one Circuit card variant');if(command.circuitSight!==undefined)assert(command.circuitSight===true&&state.collectionRules&&(command.type==='basic'&&command.action==='jab'||command.type==='play')&&Object.keys(command).every(k=>['type','cardId','mode','actorId','targetId','action','circuitSight'].includes(k)),'Borrow sight only for one paid attack');if('rimeSignature' in command||'rimeField' in command){const own='rimeSignature' in command,tag=own?command.rimeSignature:command.rimeField,card=state.cardInstances?.[command.cardId],bindings=own?RSIG.bindings:RF.fieldBindings;assert(own!==('rimeField' in command)&&command.type==='play'&&state.collectionRules&&(!command.mode||command.mode==='printed')&&tag&&typeof tag==='object'&&!Array.isArray(tag)&&typeof tag.id==='string'&&Object.hasOwn(bindings,tag.id)&&card?.definitionId===tag.id.split('.')[0]&&CA[card.definitionId]?.effect?.handler==='spell'&&card.training?.evolutions?.includes(tag.id),'Rime cast requires one equipped option on its own printed spell');}if(command.rimeLookout!==undefined)assert(command.type==='basic'&&command.action==='jab'&&state.collectionRules,'Rime lookout only on paid Attack');if(command.rimeCross!==undefined)assert(command.type==='basic'&&command.action==='step'&&state.collectionRules,'Rime crossing only on paid step');if(state.collectionRules?.version!==undefined)assert(state.collectionRules.version===COLLECTION_RULES_PROTOCOL,'Unsupported saved progression rules');if(command.brambleLookout!==undefined)assert(state.collectionRules&&['basic','play'].includes(command.type)&&Object.keys(command).every(k=>['type','action','mode','actorId','cardId','targetId','brambleLookout'].includes(k)),'Invalid sight anchor order');if(command.brambleSpell!==undefined)assert(state.collectionRules&&command.type==='play'&&command.brambleSpell&&Object.keys(command).every(k=>['type','mode','actorId','cardId','targetId','hex','path','brambleSpell'].includes(k)),'Conflicting Bramble spell programs');if(command.packOrder!==undefined)assert(state.collectionRules&&command.type==='play'&&command.packOrder&&Object.keys(command).every(k=>['type','mode','actorId','cardId','targetId','hex','path','packOrder'].includes(k)),'Only one Bramble card program');if(command.bown!==undefined)assert(state.collectionRules&&command.type==='play'&&command.bown&&BOWN.supports(state.cardInstances[command.cardId]?.definitionId)&&Object.keys(command).every(k=>['type','mode','actorId','cardId','bown'].includes(k)),'Bramble signature requires a single printed card order');if(command.bloomSpell!==undefined)BZ.preflight(state,command);if(command.generalEvolution!==undefined)assert(command.type==='general'&&state.collectionRules&&command.generalEvolution,'General order only in a progression royal command');if(command.royalRoadPath!==undefined)assert(command.type==='basic'&&command.action==='step'&&state.collectionRules,'Royal Road is a paid Move');const s=cloneState(state);s.events=[];const mr=M.begin(s,command,mantlePorts);assert(s.phase==='actions','Match has ended');if(s.familyVersion===1)mr.dispatch('beforeCommand',{command});const team=s.activeTeam,p=s.players[team];
 if(s.collectionRules||command.circuit||command.circuitOrder)CCX.begin(s,command,cxOps(s));
 if(s.collectionRules||command.rime||command.rimeOrder||command.rimeSight||command.rimeLane)RX.begin(s,command,rimeOps(s));
 if(s.collectionRules||command.crewEvolution||command.brambleOrders||command.brambleSight||command.bramblePass)BX.begin(s,command,brambleOps(s));
 if(command.type==='construct'){Fort.construct(s,command,constructionPorts())}
 else if(command.type==='mantleOrder'){assert(mr);mr.orderAction()}else if(command.type==='deploy'){const u=s.units[command.unitId];assert(s.deploymentMode==='paid','Deployment is unavailable in this training match');assert(u&&u.team===team&&!u.isGeneral&&!u.position,'Choose a friendly crew unit in reserve');assert(u.deployments<2,'This unit is permanently knocked out');assert((u.deployAvailableOwnerTurn||0)<=p.turnsStarted,'This unit can return on your next turn');const cost=deployCost(s,u);assert(Number.isInteger(cost)&&cost>=1&&p.energy>=cost,'Not enough energy to deploy this unit');const choices=deploymentHexes(s,u),hex=command.hex||choices[0];assert(hex&&choices.some(p=>eq(p,hex)),'Choose a free home hex');p.energy-=cost;Object.assign(u,{position:{...hex},health:unitMaxHealth(u),shield:0,mark:null,momentum:false,respawnAtOwnerTurn:null,spores:0,root:null,power:0,evolved:false,passiveUsedTurn:null,armorUsedTurn:null,chill:0,frozen:null,warm:null,deployAvailableOwnerTurn:0,deployments:u.deployments+1});mr?.deploy(u);event(s,'deploy',{unitId:u.id,team,cost,redeployment:u.deployments===2});enterZones(s,u);if(u.position)pickup(s,u);if(s.familyVersion===1&&u.position)mr.dispatch('deploy',{unit:u});
 }else if(command.type==='brambleRelease'){assert(s.collectionRules&&Object.keys(command).every(k=>['type','actorId'].includes(k)),'Invalid withheld dose');BCommon.release(s,s.units[command.actorId],commonBrambleOps(s));}else if(command.type==='packTransfer'){assert(s.collectionRules&&Object.keys(command).every(k=>['type','actorId','targetId'].includes(k)),'Invalid Bramble reserve command');BO.transfer(s,command,boOps(s));}else if(command.type==='ownedBrambleMove'){assert(s.bownActive&&s.collectionRules,'No move reservation');BOWN.follow(s,command,bownOps(s));}else if(command.type==='passiveOrder'){const u=s.units[command.actorId],id=command.choiceId,v=s.units[command.targetId];assert(u?.position&&u.team===team&&!u.isGeneral&&!frozen(s,u)&&u.passiveOrderTurn!==s.globalTurn,'Choose your active crew once per owner turn');
  const o=u.training?.hooks?.['crew.passiveTrade']?.find(q=>q.id===id);assert(id===null?u.passiveIntent:o,'Not an equipped passive response');
  if(o){if(['neighborOfActualPatient','adjacentChosenFriendlyCrew','adjacentChosenEnemyCrew'].includes(o.target))assert(v?.position&&!v.isGeneral&&v.id!==u.id&&(o.target==='adjacentChosenEnemyCrew'?v.team!==team:v.team===team),'Select an eligible crew recipient');u.passiveIntent={id,...v&&{targetId:v.id}};}else delete u.passiveIntent;
  u.passiveOrderTurn=s.globalTurn;event(s,'passiveOrderSet',{unitId:u.id,choiceId:id});
 }else if(command.type==='bloomOrder'){const u=s.units[command.actorId];assert(s.collectionRules&&u?.position&&!frozen(s,u),'Bloom orders unavailable');if(BC.bloomCompleteDeltas[command.choiceId]){BC.order(s,command,bloomOps(s));delete u.bloomOrder;}else{BL.order(s,command,bloomOps(s));delete u.bloomPlan;}
 }else if(command.type==='nominateMender'){const u=s.units[command.actorId],v=s.units[command.targetId];assert(u?.position&&u.team===team&&!frozen(s,u)&&hasTrainingHook(u,'patch.menderTriageTarget')&&u.menderNominationTurn!==s.globalTurn&&menderEligible(s,u,v),'Choose an eligible adjacent wounded patient once per turn');u.menderNominee=v.id;u.menderNominationTurn=s.globalTurn;event(s,'menderNominee',{unitId:u.id,targetId:v.id});
 }else if(command.type==='thaw'){const u=s.units[command.targetId];assert(p.energy>=1,'Not enough energy');assert(u?.position&&u.team===team&&!u.isGeneral&&!u.stasis&&cold(s,u),'Choose a friendly Chilled or Frozen crew unit');thawUnit(s,u);p.energy--;}else if(command.type==='structure'||command.type==='travel'){infrastructureCommand(s,command);}else if(command.type==='end'){if(command.bankMender){const u=s.units[team+':patch'];assert(u?.position&&!frozen(s,u)&&hasTrainingHook(u,'patch.nightShift'),'Night Shift unavailable');u.nightShift={used:false};}endTurn(s);}else if(command.type==='concede'){/* A named side concedes even on the other side's turn; older commands concede for the side to act. */const loser=['S','N'].includes(command.team)?command.team:team;s.phase='ended';s.winner=other(loser);s.resultReason='concession';}else{
 const basic=command.type==='basic',royal=command.type==='general';let def;
 if(royal){const g=s.units[command.actorId];assert(isAssault(s)&&g?.isGeneral&&g.team===team&&g.position,'Choose your living general');assert(g.generalAbilityTurn!==s.globalTurn,'Your general already used its ability this turn');const ability=applyMatchStats(CH[g.characterId],g.training,'ability').ability;def={id:'general_'+g.characterId,actor:g.characterId,energy:ability.energy,effect:{handler:'spell',...ability}};}
 else if(basic){assert(['step','jab','handoff'].includes(command.action),'Unknown basic action');def={id:'basic_'+command.action,energy:1,effect:{handler:command.action},actor:'anyFriendly'};}
 else{const card=s.cardInstances[command.cardId];assert(card&&p.hand.includes(command.cardId),'Card is not in this hand');def=matchCardDefinition(s,command.cardId);}
 if(command.type==='cycle'){assert(p.cyclesUsed===0,'Already cycled this turn');if(!p.drawPile.length)p.drawPile=shuffle(s,team,p.discardPile.splice(0));p.hand.splice(p.hand.indexOf(command.cardId),1);p.drawPile.push(command.cardId);p.hand.push(p.drawPile.shift());p.cyclesUsed++;event(s,'cycle',{team});}
 else{assert(royal||basic||command.type==='play','Unknown command');assert(basic||!command.mode||command.mode==='printed','Basic actions do not use cards');const mode=basic?command.action:'printed';const a=s.units[command.actorId];assert(a?.position&&a.team===team,'Select an active friendly unit');assert(!frozen(s,a),'This unit is Frozen. Thaw it for 1 energy before acting');let cost=basic?1:s.collectionRules&&def.effect.handler==='build'?CCX.buildCost(s,a,cardCost(s,def,a),def.energy):cardCost(s,def,a);assert(def.effect.handler==='mantle'||p.energy>=cost,'Not enough energy');assert(royal||basic||def.actor==='anyFriendly'||a.characterId===def.actor,'This signature belongs to another unit');
 assert(basic||!def.faction||def.faction===p.faction||s.familyVersion===1&&def.faction==='neutral'&&def.kind==='signature','This spell belongs to another faction');
 assert(!a.isGeneral||basic||royal,'Generals use basics and their command ability, not crew cards');
 mr?.before(a,def);const handler=basic?mode:def.effect.handler,e=basic?{}:def.effect,ctx={origin:{...a.position}};if(command.brambleSpell)assert(handler==='spell'&&BCommon.supports(def.id),'Bramble spell mode belongs to a supported card');if(command.packOrder)assert(handler==='spell'&&BO.supports(def.id),'Bramble pack mode belongs to a supported card');if(command.brambleLookout)assert(basic&&mode==='jab'||handler==='spell'&&e.target==='enemy'&&e.ops?.some(o=>o.type==='hit'),'Lookout requires a hostile hit');
 if(command.circuitSight)assert(['jab','primer','consume_signal','damage','pulse','ricochet'].includes(handler),'Not an eligible single-target attack');
 if(command.bloomCrew){ctx.bloomCrew=BC.beginCast(s,a,command,def.id,bloomOps(s));}const target=(range,faction='enemy',allowSelf=false)=>{const t=entity(s,command.targetId);assert(t?.position&&(allowSelf||t.id!==a.id),'Select a target');assert(faction==='any'||(faction==='ally'?t.team===team&&!t.isBuilding:t.team!==team),'Wrong target team');mr?.direct(a,t,basic);const reach=t.isGeneral&&t.team!==team?Math.min(range,2):range;if(mr?.alternate(a,t,def,reach,ctx))return t;
   if(command.bloomWatch){assert(BZ.watchAim(s,command,t,a,reach,finalBloomOps(s,ctx)),'No active legal Bloom sight anchor');return t;}
   if(command.bloomSpell&&BZ.altAim(s,command,t,a,reach,finalBloomOps(s,ctx)))return t;if(command.brambleLookout){assert(faction==='enemy'&&(basic&&command.action==='jab'||!basic&&!royal&&e.target==='enemy'&&e.ops?.some(o=>o.type==='hit')),'Sight anchor applies to a ranged hostile hit');BCommon.sight(s,a,t,command.brambleLookout,reach,commonBrambleOps(s));return t;}
   if(command.circuitSight){assert(faction==='enemy'&&!allowSelf);CF.useSight(s,a,t,reach,cfOps(s));return t;}if(command.rimeLookout!==undefined){assert(dist(a.position,t.position)<=reach&&!los(s,a.position,t.position)&&rimeEvent(s,{kind:'allowSight',unit:t.id,actor:a.id,nominate:command.rimeLookout,ordinaryJab:true,inPrintedRange:true,blocked:true}),'No earned Rime sight');return t;}if(command.railOrder||command.railBreach){assert(def.id==='fac_rail'||command.railBreach,'Wrong Railgun card');assert(faction==='enemy'&&!allowSelf&&!command.targetIds&&!royal&&!command.sightOrder&&!command.rimeSight&&!command.brambleSight&&!command.bloomSight&&!(command.evolutionOps||[]).length&&!(command.railOrder&&command.railBreach),'A single Railgun sight program only');if(command.railBreach){RL.useBreach(s,a,t,reach,railOps(s));return t;}if(RL.override(s,a,t,s.cardInstances[command.cardId],e,command.railOrder,railOps(s)))return t;}
   if(s.bownActive&&faction==='enemy'&&!royal&&!command.targetIds&&(basic&&command.action==='jab'||!basic&&(handler==='damage'||handler==='spell'&&e.target==='enemy'&&e.ops.some(o=>o.type==='hit')))&&BOWN.sight(s,a,t,reach,bownOps(s)))return t;if(command.bloomSight){assert(faction==='enemy'&&!allowSelf&&!command.targetIds&&!royal&&(!basic||command.action==='jab'));if(BC.sight(s,a,t,command,reach,bloomOps(s)))return t;}if(ctx.bloomCrew&&BC.castSight(a,t,ctx.bloomCrew,reach,bloomOps(s)))return t;if(command.sightOrder){assert(faction==='enemy'&&!allowSelf&&!command.targetIds&&(!basic||command.action==='jab')&&!royal,'Sight post requires a single hostile target');SP.useSight(s,a,t,command.type,command.sightOrder,reach,sightOps(s));return t;}if(s.collectionRules&&(CCX.alternateSight(s,a,t,def.id,reach,cxOps(s))||RX.sight(s,a,t,def.id,reach,rimeOps(s))||BX.altSight(s,a,t,def.id,reach,brambleOps(s))))return t;if(command.medicalOriginId||dist(a.position,t.position)>reach||!los(s,a.position,t.position)){
    const relay=def.id==='sig_patch_up'&&(hasTrainingHook(a,'patch.fieldMedic')||hasTrainingHook(a,'patch.longLead')||hasTrainingHook(s.cardInstances[command.cardId],'heal.returnVisit'))&&s.units[a.menderSocket?.patient];
    assert((!command.medicalOriginId||command.medicalOriginId===relay?.id)&&relay?.position&&relay.team===team&&relay.id!==a.id&&a.menderSocket.turn===s.globalTurn&&dist(relay.position,t.position)<=reach&&los(s,relay.position,t.position),'Target out of range or behind a crate');
    const depth=a.menderSocket.depth||0;delete a.menderSocket;if(hasTrainingHook(a,'patch.longLead')&&depth===0&&t.id!==a.id&&t.id!==relay.id){a.menderSocket={patient:t.id,turn:s.globalTurn,depth:1};event(s,'longLeadReady',{unitId:a.id,targetId:t.id});}event(s,'fieldMedicCast',{unitId:a.id,via:relay.id,targetId:t.id});}return t;};
 const targets=(range,faction,max,allowSelf=false)=>{const ids=command.targetIds||[command.targetId];assert(ids.length>=1&&ids.length<=max&&new Set(ids).size===ids.length,'Select distinct targets');return ids.map(id=>{const before=command;command={...before,targetId:id};try{return target(range,faction,allowSelf);}finally{command=before;}}).sort((a,b)=>a.id.localeCompare(b.id,'en'));};
 if(command.bloomWatch)assert(!basic&&!royal&&e.target==='enemy'&&!command.bloomSpell&&!command.bloomCrew&&!command.sightOrder&&!command.rimeSight&&!command.brambleSight&&!command.railBreach&&!command.evolutionOps?.length,'Single paid hostile cast through watch anchor');
 if(command.bloomSpell)assert(handler==='spell'&&command.bloomSpell.id?.startsWith(def.id+'.'),'Bloom spell must match its card');
 if(command.empOrder)assert(def.id==='cmd_jam','empOrder requires its printed card');
 if(command.crossfire)assert(def.id==='cmd_strike','crossfire requires its printed card');
 if(command.purgeOrder)assert(def.id==='cmd_cleanse','purgeOrder requires its printed card');
 if(command.shoveOrder)assert(def.id==='cmd_shove','Only Shove supports a shove order');
 if(command.scramble)assert(def.id==='cmd_mark','scramble requires its printed card');
 if(command.colonySpell)assert(['fac_seed','fac_exchange'].includes(def.id)&&!(command.evolutionOps||[]).length,'Only one colony program per eligible card');
 if(command.burstOrder)assert(['fac_bloom','fac_rupture'].includes(def.id)&&!(command.evolutionOps||[]).length,'Use one eligible burst program only');
 if(command.bloomField)assert(['fac_tendrils','fac_miasma'].includes(def.id)&&!(command.evolutionOps||[]).length,'Only one eligible Bloom field program');
 if(command.circuitSupport)assert(['fac_grid','fac_overcharge','fac_reboot'].includes(def.id)&&!(command.evolutionOps||[]).length,'Choose one eligible Circuit support program');
 if(command.railOrder)assert(def.id==='fac_rail','railOrder requires its printed card');
 if(command.circuitArea)assert(['fac_discharge','fac_vent'].includes(def.id)&&!(command.evolutionOps||[]).length,'Only one eligible Circuit area program');
 if(command.supplyOrder)assert(['fac_forage','fac_picnic','fac_cache'].includes(def.id)&&!(command.evolutionOps||[]).length,'Choose one applicable supply program');
 if(command.swapOrder)assert(def.id==='cmd_swap'&&handler==='swap','Swap variant requires the printed allied card');
 if(command.fieldRepair)assert(def.id==='cmd_repair'&&handler==='heal','Field Repair requires its own card');
 if(command.overload)assert(def.id==='cmd_bolt'&&handler==='damage','Overload requires the printed card');
 if(command.formation)assert(def.id==='cmd_guard'&&handler==='shield_self','Formation requires its own card');
 if(basic&&a.handoffPower)CS.beforeBasic(s,a,csOps(s));const damage=(t,n)=>{hit(s,a,t,n,true,ctx);};
 if(command.circuitVariant){CF.resolve(s,a,s.cardInstances[command.cardId],e,command,cfOps(s,ctx));}else switch(handler){
 case 'mantle':cost=mr.cast(def,ctx);break;
 case 'build':build(s,a,command,e);break;
 case 'spell':{if(command.brambleSpell){BCommon.cast(s,a,s.cardInstances[command.cardId],e,command,commonBrambleOps(s,ctx,cost));break;}if(command.packOrder){const card=s.cardInstances[command.cardId];assert(BO.supports(card.definitionId),'Not a Bramble order card');BO.cast(s,a,card,e,command,boOps(s,ctx,cost));break;}if(command.bown){s.bownActive=true;BOWN.cast(s,a,s.cardInstances[command.cardId],e,command.bown,bownOps(s,ctx,cost));break;}if(command.rimeSignature!==undefined||command.rimeField!==undefined){(command.rimeSignature!==undefined?RSIG:RF).perform(s,command,def,rimePorts(s,ctx));echo(s,a,ctx);checkExtraction(s);break;}if(royal&&command.generalEvolution){GX.cast(s,a,e,command,royalOps(s));break;}let t=null;if(e.target==='enemy')t=command.bloomSpell?.id==='sig_maw_tug.3.a'?target(e.range,'ally'):target(e.range);else if(e.target==='ally'||e.target==='allyOther')t=target(e.range,'ally',e.target==='ally');else if(e.target==='self')t=a;if(e.crewOnly)assert(t&&!t.isGeneral&&!t.isBuilding,'Choose a crew unit; generals and buildings cannot be frozen');if(e.crewOnly&&e.ops.every(o=>['chill','spreadChill'].includes(o.type)))assert(!warmed(s,t)&&!frozen(s,t),'This crew cannot gain Chill while Warm or Frozen');if(command.bloomSpell){BZ.cast(s,a,s.cardInstances[command.cardId],command,e,finalBloomOps(s,ctx));echo(s,a,ctx);checkExtraction(s);}else if(command.supplyOrder)BS.cast(s,a,s.cardInstances[command.cardId],e,command.supplyOrder,supplyOps(s));else if(command.circuitArea)CX.cast(s,a,t,s.cardInstances[command.cardId],e,command.circuitArea,circuitAreaOps(s,ctx));else if(command.railOrder)RL.cast(s,a,t,s.cardInstances[command.cardId],e,command.railOrder,railOps(s,ctx));else if(command.circuitSupport)CS.cast(s,a,t,s.cardInstances[command.cardId],e,command.circuitSupport,csOps(s));else if(command.bloomField)BR.cast(s,a,t,s.cardInstances[command.cardId],e,command.bloomField,restraintOps(s,ctx));else if(command.burstOrder)BB.cast(s,a,t,s.cardInstances[command.cardId],e,command.burstOrder,burstOps(s,ctx));else if(command.colonySpell)BF.cast(s,a,t,s.cardInstances[command.cardId],e,command.colonySpell,colonyOps(s));else spell(s,a,t,e,command,ctx);break;}
 case 'step':paidBasicStep(s,a,command,moveRange(s,a),basic);break;
 case 'move':if(def.id==='cmd_dash')resolveDash(s,a,command,e,s.cardInstances[command.cardId]);else move(s,a,command.path,e.maxSteps,!!e.mayCrossAllies);break;
 case 'jab':assert(a.basicJabTurn!==s.globalTurn,'This unit already used its basic Attack');ctx.basic=true;if(command.hex){assert(mr);mr.attackField(a,command.hex);a.basicJabTurn=s.globalTurn;break}{const t=target(jabRange(a)+M.extraRange(s,a)),pos={...t.position},preShield=t.shield,before=t.health+t.shield;const n=jabPower(a)+rimeEvent(s,{kind:'beforeJab',unit:a.id})+(a.crossfireReserve?XF.onJab(s,a,t):0);if(mr)mr.jab(a,t,n,ctx);else damage(t,n);if(s.collectionRules&&a.characterId==='tuck'&&!t.position&&!t.isGeneral&&!t.isBuilding&&dist(a.position,pos)===1&&free(s,pos)&&!rooted(s,a)&&!frozen(s,a)&&(!carries(s,a)||coreCanTravel(s)))BOWN.receipt(s,a,'follow',{p:pos},1);const skipAdvance=s.collectionRules&&(CCX.followThrough(s,a,t,pos,cxOps(s))||BX.afterJab(s,a,t,pos,preShield,ctx,brambleOps(s)));if(t.position&&t.health+t.shield<before&&CH[a.characterId].passive?.type==='frostTouch'&&a.passiveUsedTurn!==s.globalTurn){if(!passiveTrade(s,a,'frostTouch',{victim:t})){const n=passiveMagnitude(a,'chill');if((!s.collectionRules||!RX.frostTouch(s,a,t,n,rimeOps(s)))&&chillUnit(s,t,n))rimeNote(s,a,'frostTouch',{targetId:t.id,hex:t.position});}a.passiveUsedTurn=s.globalTurn;}if(CH[a.characterId].passive?.type==='infectious'&&a.passiveUsedTurn!==s.globalTurn){const pre=t.spores||0;if(!s.collectionRules||!BL.infection(s,a,t,passiveMagnitude(a,'spores'),pos,bloomOps(s))&&!BC.infection(s,a,t,passiveMagnitude(a,'spores'),bloomOps(s))){if(t.position)infect(s,t,passiveMagnitude(a,'spores'));}if(s.collectionRules){BC.infected(s,a,t,(t.spores||0)-pre);if(t.position&&(t.spores||0)>pre)BZ.trace(s,a,'infected',{target:t.id});}a.passiveUsedTurn=s.globalTurn;}if(!skipAdvance&&a.position&&!t.position&&!t.isBuilding&&!t.isGeneral&&CH[a.characterId].passive?.type==='followThrough'&&dist(a.position,pos)===1&&!rooted(s,a)&&!frozen(s,a)&&(!carries(s,a)||coreCanTravel(s))&&free(s,pos))move(s,a,[pos],1);}if(s.collectionRules)RX.afterJab(s,a,s.units[command.targetId],rimeOps(s));a.basicJabTurn=s.globalTurn;if(a.position)rimeEvent(s,{kind:'paidJab',unit:a.id});echo(s,a,ctx);break;
 case 'damage':{if(command.crossfire){const t=entity(s,command.targetId);XF.cast(s,a,t,s.cardInstances[command.cardId],e,command.crossfire,{need:assert,dist,los:(x,y)=>los(s,x,y),hit:damage,mark:(v,t)=>mark(s,v,t),shield:(v,n)=>shield(s,v,n,false),event:(k,d)=>event(s,k,d)});echo(s,a,ctx);break;}const t=target(e.range);if(command.overload){OL.cast(s,a,t,s.cardInstances[command.cardId],e,command.overload,{assert,visible:(x,y)=>los(s,x,y),hit:(v,n,primary)=>hit(s,a,v,n,primary,ctx),shield:(v,n)=>shield(s,v,n,false),event:(kind,d)=>event(s,kind,d)});echo(s,a,ctx);break;}const flank=e.flankBonus&&(alive(s,team).some(v=>v.id!==a.id&&dist(v.position,t.position)===1)||s.familyVersion===1&&def.id==='cmd_strike'&&s.mantle?.fields.some(f=>f.kind==='Copy'&&f.team===team&&f.hp>0&&dist(f.tiles[0],t.position)===1));damage(t,e.damage+(flank?e.flankBonus:0)+(t.mark?(e.markedDamage||0):0));echo(s,a,ctx);break;}
 case 'handoff':{const t=target(1,'ally');assert(carries(s,a),'Only a carrier can pass');spendCoreTravel(s);s.core={mode:'carried',carrierId:t.id};s.extraction=null;event(s,'pickup',{unitId:t.id});break;}
 case 'shield_self':if(command.formation){FT.perform(s,a,s.cardInstances[command.cardId],e,command.formation,{shield,event,assert});break;}assert(a.shield<3||s.collectionRules&&CCX.canOverflow(s,a)||e.pushAdjacent&&alive(s,other(team)).some(t=>dist(a.position,t.position)===1),'Shield is full');shield(s,a,e.amount+(e.formationBonus&&alive(s,team).some(t=>t.id!==a.id&&dist(a.position,t.position)===1)?e.formationBonus:0));if(e.pushAdjacent)for(const t of alive(s,other(team)).filter(t=>dist(a.position,t.position)===1)){if(!s.collectionRules||!CCX.spare(s,t.id))force(s,a,t,1,false);}break;
 case 'heal':{if(command.fieldRepair){const t=entity(s,command.targetId);FR.cast(s,a,t,s.cardInstances[command.cardId],e,command.fieldRepair,{assert,visible:(x,y)=>los(s,x,y),distance:dist,max:unitMaxHealth,shield:(v,n)=>shield(s,v,n),heal:(v,n)=>healUnit(s,v,n),event:(kind,d)=>event(s,kind,d)});break;}const t=target(e.range,'ally',true);assert(!t.isGeneral&&!t.isBuilding,'General health damage is permanent');assert(t.health<unitMaxHealth(t),'Health is full');
  const card=s.cardInstances[command.cardId],can=h=>hasTrainingHook(card,h),exp=s.players[a.team].turnsStarted+1;
  const recipients=[[t,e.amount]];let reserve=0;
  if(command.pressureDressing){assert(can('heal.pressureGuard')&&!t.pressureDressing&&t.shield<3,'Pressure dressing unavailable');reserve++;t.pressureDressing={expires:exp};}
  if(command.returnVisit){assert(can('heal.returnVisit')&&!a.returnVisitSpent&&!t.returnVisit&&s.events.some(ev=>ev.type==='fieldMedicCast'&&ev.unitId===a.id),'Return Visit needs an actual unused wrench cast');reserve++;a.returnVisitSpent=true;t.returnVisit={expires:exp};}
  recipients[0][1]-=reserve;
  if(command.healSplit){const v=s.units[command.healSplit.targetId],n=command.healSplit.amount;assert(can('heal.splitBudget')&&v?.position&&v.id!==t.id&&!v.isGeneral&&v.team===a.team&&v.health<unitMaxHealth(v)&&dist(v.position,t.position)===1&&Number.isInteger(n)&&n>=1&&n<recipients[0][1],'Split dose requires two wounded neighboring patients and a conserved budget');recipients[0][1]-=n;recipients.push([v,n]);}
  assert(recipients[0][1]>=1,'A cast must actually heal the first patient');for(const [v,n] of recipients)healUnit(s,v,n);
  if(e.shield)shield(s,t,e.shield);const full=recipients.find(([u])=>u.health===unitMaxHealth(u))?.[0];
  if(command.evacHex){assert(can('heal.evacuate')&&full?.id===t.id&&full.id!==a.id&&e.fullHealthShield&&dist(command.evacHex,a.position)<dist(t.position,a.position)&&free(s,command.evacHex)&&dist(t.position,command.evacHex)===1&&!rooted(s,t)&&!frozen(s,t)&&(!carries(s,t)||coreCanTravel(s)),'Discharge needs a free closer tile and a patient who reached full health');move(s,t,[command.evacHex],1);}
  else if(full&&e.fullHealthShield)shield(s,full,e.fullHealthShield);
  if(def.id==='sig_patch_up'&&can('patch.triage'))a.triagePatient=t.id;break;}
 case 'cleanse':{const t=target(e.range,'ally',true);if(command.purgeOrder){PG.cast(s,a,t,s.cardInstances[command.cardId],e,command.purgeOrder,purgeOps(s));break;}const removed=!!t.mark||e.cleanseAll&&(!!t.root||(t.spores||0)>0||cold(s,t));assert(removed||t.shield<(t.isGeneral?2:3),'Nothing to cleanse');t.mark=null;if(e.cleanseAll){t.root=null;t.spores=0;if(cold(s,t))thawUnit(s,t);}shield(s,t,e.shield+(removed?(e.markedBonus||0):0));break;}
 case 'jam':{const t=target(e.range);assert(t.shield>0,'Target has no shield');t.shield=0;event(s,'jam',{unitId:t.id});break;}
 case 'mark_many':{if(command.scramble){assert(!command.targetIds,'One Scramble target only');SP.castMark(s,a,target(e.range),s.cardInstances[command.cardId],e,command.scramble,sightOps(s));break;}const ts=targets(e.range,'enemy',e.maxTargets);for(const t of ts){if(e.stripShield)t.shield=Math.max(0,t.shield-e.stripShield);mark(s,t,team);}if(e.drawOnPair&&ts.length===2)drawOne(s,team);break;}
 case 'link_line':{const ts=targets(e.range,'ally',e.maxTargets,true);assert(ts.some(t=>t.shield<3||t.health<unitMaxHealth(t)),'No effect');for(const t of ts){const armored=t.shield>0;shield(s,t,e.shieldEach??1);if(!t.isGeneral&&armored&&e.healArmored){healUnit(s,t,1);}}break;}
 case 'siphon':{const t=target(e.range),r=s.units[command.recipientId];assert(r?.position&&r.team===team&&dist(a.position,r.position)<=(e.recipientRange||2)&&los(s,a.position,r.position),'Choose a shield recipient within range');const stolen=Math.min(e.shieldSteal,t.shield);t.shield-=stolen;if(stolen)shield(s,r,stolen);else if(!r.isGeneral&&e.healUnshielded&&r.health<unitMaxHealth(r)){r.health++;event(s,'heal',{unitId:r.id,amount:1});}damage(t,e.damage??1);echo(s,a,ctx);break;}
 case 'swap':case 'intercept':{const t=target(e.range,'ally');assert((!carries(s,a)&&!carries(s,t))||dist(a.position,t.position)===1,'Carrier swaps require adjacency');if(command.swapOrder)SWP.cast(s,a,t,s.cardInstances[command.cardId],e.range,command.swapOrder,{need:assert,swap:(x,y)=>swap(s,x,y),event:(k,d)=>event(s,k,d)});else swap(s,a,t);if(handler==='intercept')shield(s,a,e.shield??1);break;}
 case 'grapple':case 'reel_in':{const t=target(e.range,handler==='reel_in'||s.collectionRules&&command.circuit?.id==='hook.2.b'?'any':'enemy'),budget=s.collectionRules?CCX.beforePull(s,a,t):2,moved=force(s,a,t,budget,true);if(s.collectionRules)CCX.afterPull(s,a,t,moved,budget,cxOps(s));assert(moved!==0||FT.resists(s,a,t)||s.events.some(e=>e.type==='brambleForcedGuard'&&e.unitId===t.id),'Pull is blocked');if(handler==='reel_in'&&t.team===team)shield(s,t,e.friendlyShield??1);if(e.fullPullDamage&&moved===2&&!(s.collectionRules&&command.circuit?.id==='hook.2.b')){damage(t,e.fullPullDamage);echo(s,a,ctx);}break;}
 case 'push':case 'repulsor':{if(command.shoveOrder){const t=target(1,['friendly','counterweight'].includes(command.shoveOrder.kind)?'ally':'enemy');SP.castShove(s,a,t,s.cardInstances[command.cardId],e,command.shoveOrder,sightOps(s));break;}const t=target(1),moved=force(s,a,t,e.push??1,false);assert(moved||handler==='repulsor'||FT.resists(s,a,t)||s.events.some(e=>e.type==='brambleForcedGuard'&&e.unitId===t.id),'Push is blocked');if(handler==='repulsor'){damage(t,e.damage??1);echo(s,a,ctx);}break;}
 case 'pulse':case 'ricochet':{const t=target(e.range),pos={...t.position},marked=!!t.mark,id=t.id;damage(t,e.damage);if(handler==='ricochet'||marked){const t2=nearest(s,a,pos,id,e.secondaryRange+(marked?(e.markedRangeBonus||0):0),handler==='pulse',handler==='pulse');const secondary=handler==='ricochet'&&s.collectionRules?CCX.bounce(s,a,t,pos,t2,cxOps(s)):t2;if(secondary)hit(s,a,secondary,e.secondaryDamage??1,false,ctx);}echo(s,a,ctx);break;}
 case 'primer':{const t=target(e.range);mark(s,t,team);damage(t,e.damage??1);echo(s,a,ctx);break;}
 case 'consume_signal':{const t=target(e.range);assert(t.mark,'Target must be Marked');t.mark=null;damage(t,e.damage??3);echo(s,a,ctx);break;}
 case 'scatterburst':{const pos=command.hex;assert(pos&&!blocked(s,pos)&&(s.collectionRules?CCX.splash(s,a,pos,dist(a.position,pos)<=e.range&&los(s,a.position,pos),cxOps(s)):dist(a.position,pos)<=e.range&&los(s,a.position,pos)),'Choose a visible hex within range');const center=at(s,pos),neighbors=combatants(s).filter(t=>dist(t.position,pos)===1).sort((a,b)=>a.id.localeCompare(b.id,'en'));assert(center||neighbors.length,'No units in blast');for(const v of [center,...neighbors].filter(Boolean)){const n=v===center?e.centerDamage??2:e.neighborDamage??1,m=s.collectionRules?CCX.absorbSplash(s,a,v,n,cxOps(s)):n;if(m)damage(v,m);}echo(s,a,ctx);break;}
 case 'emp':{const pos=command.hex;if(command.empOrder){EMP.cast(s,a,s.cardInstances[command.cardId],pos,e,command.empOrder,empOps(s));break;}assert(pos&&!blocked(s,pos)&&dist(a.position,pos)<=e.range&&los(s,a.position,pos),'Choose a visible hex within two');const ts=combatants(s,other(team)).filter(t=>dist(t.position,pos)<=1&&(!t.isGeneral||dist(a.position,t.position)<=2));assert(ts.length,'No enemies in the field');for(const t of ts){t.shield=Math.max(0,t.shield-e.stripShield);mark(s,t,team);}break;}
 case 'snatch':{if(isAssault(s)){move(s,a,command.path,3);shield(s,a,1);break;}const moved=command.path?.length,hadCore=carries(s,a);if(moved)move(s,a,command.path,1);if(!a.position)break;let picked=false;if(!carries(s,a)&&s.core.mode==='ground'&&dist(a.position,s.core.position)===1&&!at(s,s.core.position)){s.core={mode:'carried',carrierId:a.id};s.coreTravelTurn=s.globalTurn;s.coreTravelUsed=C.rules.coreOrdinaryTravelHexesPerTurn||2;picked=true;event(s,'pickup',{unitId:a.id});}if(!hadCore&&carries(s,a)&&e.pickupShield)shield(s,a,e.pickupShield);assert(moved||picked,'Must move or pick up the core');break;}
 case 'lunge':if(command.path?.length)move(s,a,command.path,s.collectionRules&&CCX.lunge(s,a,command.path,cxOps(s))?2:1);if(!a.position)break;damage(target(1),e.damage??3);echo(s,a,ctx);break;
 case 'backstep':damage(target(1),e.damage??1);echo(s,a,ctx);if(command.path?.length){move(s,a,command.path,e.maxStepsAfter||1);if(e.retreatShield)shield(s,a,e.retreatShield);}break;
 default:throw new Error('Unimplemented card '+handler);
 }
 if(s.familyVersion===1&&command.type==='play')mr.dispatch('afterCast',{actor:a,card:mr.card,def,ctx});
 mr?.after(a,def);if(basic&&a.bown&&s.bownActive)BOWN.afterBasic(s,a,command.action,bownOps(s));if(basic&&command.action==='step'&&s.bloomEscrows?.length)BZ.paidMove(s,a,ctx.origin,finalBloomOps(s));if(basic&&s.collectionRules)CS.afterBasic(s,a,command,csOps(s));if(basic&&a.deferredSwap)resolveDeferredBasic(s,a);
 if(basic&&a.bcReceipts)BCommon.afterBasic(s,a,command.action,commonBrambleOps(s));if(basic&&a.packReserve)BO.afterBasic(s,a,command.action,boOps(s));if(s.collectionRules)CCX.finishPaid(s,a,cxOps(s));if(royal)a.generalAbilityTurn=s.globalTurn;p.energy-=cost;if(!basic&&!royal){p.hand.splice(p.hand.indexOf(command.cardId),1);if(handler!=='build')p.discardPile.push(command.cardId);}event(s,royal?'general':basic?'basic':'play',{team,actorId:a.id,cardId:basic?null:def.id,mode});}
 }
 if(command.bloomSight)assert(s.events.some(e=>e.type==='bloomSightUsed'),'No eligible crew sight used');if(command.bloomCrew)assert(command.type==='play'&&s.events.some(e=>e.type==='bloomEvolution'&&e.choiceId===command.bloomCrew.id),'No eligible crew cast');if(command.sightOrder)assert(s.events.some(e=>e.type==='sightAnchorUsed'),'This action did not use an authorized sight anchor');
 if(command.rubbleAdvance){const a=s.units[command.actorId],victim=state.buildings?.[command.targetId],tile=victim?.position;
  assert(command.type==='basic'&&command.action==='jab'&&hasTrainingHook(a,'ram.rubbleAdvance')&&a.position&&victim?.team!==a.team&&tile&&!s.buildings?.[victim.id]&&s.events.some(ev=>ev.type==='damage'&&ev.unitId===victim.id&&ev.sourceId===a.id)&&dist(a.position,tile)===1&&free(s,tile),'Rubble advance requires a destroyed adjacent enemy structure');move(s,a,[tile],1);}
 if(s.collectionRules&&s.phase==='actions'){if(command.type==='play'||command.type==='general')runTrainedMagnitude(state,s,command);runTrainingReactions(s,command);BR.after(s,state,command,{need:assert,dist,mark:(u,t)=>mark(s,u,t)});PG.afterPaid(state,s,command,purgeOps(s));}
 if(isAssault(s)){const gs=['S','N'].map(t=>general(s,t));if(gs.some(g=>g.health===0)){s.phase='ended';s.winner=gs.every(g=>g.health===0)?null:gs[0].health===0?'N':'S';s.resultReason='generalDefeated';}}
 if(s.phase==='actions'&&s.deploymentMode==='paid'){
  const exhausted=t=>units(s).filter(u=>u.team===t&&!u.isGeneral).every(u=>!u.position&&!u.inside&&u.deployments>=2),a=exhausted('S'),b=exhausted('N');
  if(!isAssault(s)&&(a||b)){s.phase='ended';s.winner=a&&b?null:a?'N':'S';s.resultReason='crewEliminated';}
  else if(isAssault(s)&&a&&b){const south=general(s,'S').health,north=general(s,'N').health;s.phase='ended';s.winner=south===north?null:south>north?'S':'N';s.resultReason='crewExhausted';}
 }
 if(s.collectionRules)FT.maintain(s,{shield});if(s.collectionRules){CCX.finish(s);RX.finish(s);RX.expire(s);BX.finish(s);BX.sweep(s);}mr?.finish();s.nextCommandSequence++;if(record)s.history.push(structuredClone(command));return s;
}
// Bot probes and real walks need the same terrain queries, including
// protected landing sites and safe returns from a temporary ice shelf.
export function blockedStep(s,u,from,p){
 return M.blocks(s,p,u)||Ice.denies(s,u,from,p,mantlePorts);
}
export function paths(s,u,max,cross=false){enumerationWork('generate');const out=[];if(rooted(s,u)||frozen(s,u))return out;if(carries(s,u)){if(!coreCanTravel(s))return out;max=1;}function visit(pos,path,seen){enumerationWork('generate');if(path.length>=max)return;for(const d of dirs){enumerationWork('scan');const p=add(pos,d);if(blocked(s,p)||!homeAllowed(s,u,p)||seen.has(key(p)))continue;const occ=at(s,p);if(blockedStep(s,u,pos,p)||occ&&(occ.isBuilding||!cross||occ.team!==u.team)&&!M.canCross(s,u,occ,p))continue;const next=[...path,p];if(!occ&&!stopBlocked(s,p,u))out.push(next);if(s.core.mode==='ground'&&eq(p,s.core.position))continue;visit(p,next,new Set([...seen,key(p)]));}}visit(u.position,[],new Set([key(u.position)]));return out.sort((a,b)=>a.length-b.length);}
// Search may reuse the already validated successor instead of applying every order twice.
// deployHexes(s,unit,hexes) may narrow the home hexes considered (bots use it to keep search small).
// Bounded enumeration only: sort-free stable path stream, shortest first and original
// directional DFS tie order. Eager public paths() remains the original implementation.
function* boundedPaths(s,u,max,cross=false){
 if(rooted(s,u)||frozen(s,u))return;if(carries(s,u)){if(!coreCanTravel(s))return;max=1;}
 function* depth(pos,path,seen,target){if(path.length>=target)return;for(const d of dirs){
  enumerationWork('scan');const p=add(pos,d);if(blocked(s,p)||!homeAllowed(s,u,p)||seen.has(key(p)))continue;
  const occ=at(s,p);if(occ&&(occ.isBuilding||!cross||occ.team!==u.team))continue;if(s.familyVersion===1&&blockedStep(s,u,pos,p))continue;const next=[...path,p];
  if(next.length===target){if(!occ&&!(s.familyVersion===1&&stopBlocked(s,p,u)))yield next;continue;}
  if(s.core.mode==='ground'&&eq(p,s.core.position))continue;yield* depth(p,next,new Set([...seen,key(p)]),target);
 }}
 for(let n=1;n<=max;n++)yield* depth(u.position,[],new Set([key(u.position)]),n);
}
const candidatePaths=(...args)=>enumerationActive()?boundedPaths(...args):paths(...args);
function* initialPaths(...args){yield [];yield* candidatePaths(...args);}
export function spellEvolutionActions(s,cmd,{append=[]}={}){enumerationWork('generate');
 const available=s.cardInstances[cmd.cardId]?.training?.hooks?.['spell.operation']||[],ops=matchCardDefinition(s,cmd.cardId)?.effect?.ops||[],target=entity(s,cmd.targetId),all=[...alive(s),...structures(s)],out=[];
 const occupied=new Set(append.flatMap(choice=>(enumerationWork('scan'),available.find(b=>(enumerationWork('scan'),b.id===choice.id))?.indices||[])));
 for(const o of available){enumerationWork('scan');if(o.indices.some(k=>(enumerationWork('scan'),occupied.has(k))))continue;const add=v=>out.push({...cmd,evolutionOps:[...append,{id:o.id,...v}]});
  if(o.family==='consumeSporeSubset'){for(let n=1;n<=(target?.spores||0);n++){enumerationWork('scan');add({amount:n});}}
  else if(o.family==='moveBurstOrigin')add({departure:true});
  else if(o.family==='splitSinglePayload'){for(const v of all.filter(x=>(enumerationWork('scan'),target?.position&&x.team===target.team&&x.id!==target.id&&(!x.isGeneral&&!x.isBuilding)&&(o.casterSplit?x.id===cmd.actorId:dist(x.position,target.position)===1)))){enumerationWork('scan');for(let n=1;n<(ops[o.indices[0]]?.amount||0);n++){enumerationWork('scan');add({targetId:v.id,amount:n});}}}
  else for(const v of all){enumerationWork('scan');add({targetId:v.id});}
 }return out;
}
export function circuitPublicChoices(s,c){const out=[];for(const v of CCX.candidates(s,c,cells(s))){try{apply(s,v,{record:false});out.push(v);}catch{}}return out;}
export function rimePublicChoices(s,c){const out=[];for(const v of RX.candidates(s,c,cells(s))){try{apply(s,v,{record:false});out.push(v);}catch{}}return out;}
export function bramblePublicChoices(s,cmd){const out=[];for(const variant of BX.candidates(s,cmd,cells(s))){try{apply(s,variant,{record:false});out.push(variant);}catch{}}return out;}
export function legalActions(s,options={}){
 if(oldMatch(s)||previousFamilyMatch(s))return withMatchRules(s,()=>legalActions(s,options));
 assert(s.familyVersion===C.familyVersion,'Unsupported match version');
 if(!options.searchBudget)return enumerateLegal(s,options);
 const prefix=[];return withEnumerationBudget(options.searchBudget,()=>enumerateLegal(s,options,prefix),prefix);
}
// Some Moves reserve the last hex left behind. Retain one route per
// approach instead of keeping every permutation of earlier steps.
const retreatChoices=new Set(['dart.1.a','dart.2.b','dart.3.a','dart.3.b']);
export function reservedApproach(s,c){
 if(!s.collectionRules||c.type!=='basic'||c.action!=='step'||!(c.path?.length>=2))return null;
 if(retreatChoices.has(c.crewEvolution?.id))return c.path.at(-2);
 const u=s.units[c.actorId];
 if(u?.characterId==='drift'&&(hasTrainingHook(u,'rimeCrew.drift.1.a')||hasTrainingHook(u,'rimeCrew.drift.3.a')))return c.path.at(-2);
 return null;
}
function enumerateLegal(s,{cardId=null,mode=null,actorId=null,buildingId=null,includeCycle=false,withStates=false,deployHexes=null,includeCrewEvolutions=false}={},out=[]){enumerationWork('generate');if(s.phase!=='actions')return [];
 // A serialized/server snapshot has lost the internal frozen-training marker. Normalize a
 // private working copy once per enumeration, not once per candidate. The reducer still
 // clones mutable game state for EVERY successor. Frozen training is safe to share and
 // effective definition caching is now available throughout the enumeration.
 // A custom deploy callback gets the original caller's state/identity as before.
 if(!deployHexes)s=prepareSearchSnapshot(s);
 const p=s.players[s.activeTeam],seen=new Set();
 // When a real dynamic field, directional mine, tether, or departure reservation is active, two paths of the same length to the same tile can have different costs or outcomes. Do not discard the safe route.
 const distinctRoutes=!!s.mantle||!!(s.collectionRules&&(s.rimeFields?.length||s.rimeSigTickets?.length||s.bownFields?.length||s.bcFields?.length||s.brambleMarks?.length||s.bloomEscrows?.length));
 const rawAdd=a=>{enumerationWork('scan');const route=a.path?.filter(p=>(enumerationWork('scan'),s.circuitParcels?.some(x=>(enumerationWork('scan'),x.hex&&eq(x.hex,p)))||s.collectionRules&&BC.pathTouchesTrace(s,p)||(s.zones||[]).some(z=>(enumerationWork('scan'),eq(z.position,p)))||(s.empFields||[]).some(z=>(enumerationWork('scan'),eq(z.center,p)))||(s.seedFields||[]).some(z=>(enumerationWork('scan'),eq(z.hex,p)))||(s.stickyPosts||[]).some(z=>(enumerationWork('scan'),eq(z.hex,p)))||(s.bloomFields||[]).some(z=>(enumerationWork('scan'),eq(z.hex,p)))||(s.circuitFields||[]).some(z=>(enumerationWork('scan'),eq(z.p,p)))||(s.supplyCrates||[]).some(z=>(enumerationWork('scan'),eq(z.p,p)))||(s.bcFields||[]).some(z=>(enumerationWork('scan'),eq(z.p,p)))||(s.brambleMarks||[]).some(z=>(enumerationWork('scan'),eq(z.p,p)))||(s.bloomEscrows||[]).some(z=>(enumerationWork('scan'),z.field&&eq(z.hex,p)))||s.core.mode==='ground'&&eq(s.core.position,p)));const token=JSON.stringify({...a,path:a.path?.length?(distinctRoutes||a.rimeSignature||a.rimeField||a.rimeCross?a.path:[a.path.at(-1),a.path.length>=2?(reservedApproach(s,a)||'long'):'short',route]):a.path});if(seen.has(token))return;try{const state=s.mantle?M.probe(a,()=>apply(s,a,{record:false}),rawAdd):apply(s,a,{record:false});if(!state)return;checkEnumerationStop();enumerationWork('scan');seen.add(token);out.push(withStates?{action:a,state}:a);}catch(err){if(enumerationInterrupted(err))throw err;}};
 const tryAdd=a=>{rawAdd(a);if(s.collectionRules&&a.type==='play'&&s.cardInstances[a.cardId]?.training?.evolutions?.length){const d=matchCardDefinition(s,a.cardId),port=rimePorts(s);if(d?.faction==='frost'){for(const v of (enumerationActive()?RSIG.candidateStream(s,a,d,port):RSIG.candidates(s,a,d,port))){enumerationWork('scan');rawAdd(v);}for(const v of (enumerationActive()?RF.candidateStream(s,a,d,port):RF.candidates(s,a,d,port))){enumerationWork('scan');rawAdd(v);}}}if(s.collectionRules&&a.type==='basic'){if(a.action==='step')for(const x of [...(s.rimeFields||[]),...(s.rimeSigTickets||[])]){enumerationWork('scan');if((x.who||x.subject)===a.actorId&&['cross','nextCross'].includes(x.kind))rawAdd({...a,rimeCross:x.source||x.owner});}if(a.action==='jab')for(const x of [...(s.rimeFields||[]),...(s.rimeSigTickets||[])]){enumerationWork('scan');if(x.kind==='sight'&&(x.who||x.subject)===a.targetId)rawAdd({...a,rimeLookout:x.source||x.owner});}}if(s.bcFields?.length&&a.targetId&&(a.type==='basic'&&a.action==='jab'||a.type==='play'))for(const p of BCommon.sightOptions(s,s.units[a.actorId],entity(s,a.targetId),commonBrambleOps(s))){enumerationWork('scan');rawAdd({...a,brambleLookout:p});}if(s.circuitParcels?.some(x=>(enumerationWork('scan'),x.slot==='sight'))&&a.targetId&&((a.type==='basic'&&a.action==='jab')||a.type==='play'))rawAdd({...a,circuitSight:true});if(a.type==='play'&&s.cardInstances[a.cardId]?.training?.evolutions?.length){const c=s.cardInstances[a.cardId];if(CF.cards[c.definitionId])for(const circuitVariant of CF.options(s,s.units[a.actorId],c,matchCardDefinition(s,a.cardId).effect,a,cfOps(s))){enumerationWork('scan');rawAdd({...a,circuitVariant});}if(c.training.evolutions.some(id=>(enumerationWork('scan'),BZ.bloomSpellBindings[id]))){for(const bloomSpell of BZ.plans(s,s.units[a.actorId],c,a,matchCardDefinition(s,a.cardId).effect,finalBloomOps(s))){enumerationWork('scan');rawAdd({...a,bloomSpell});}}if(['fac_forage','fac_picnic','fac_cache'].includes(c.definitionId)){const caster=s.units[a.actorId];for(const supplyOrder of BS.plans(s,caster,c,matchCardDefinition(s,c.id||a.cardId).effect,supplyOps(s))){enumerationWork('scan');rawAdd({...a,supplyOrder});}}if(['fac_discharge','fac_vent'].includes(c.definitionId)){const caster=s.units[a.actorId];for(const circuitArea of CX.plans(s,caster,entity(s,a.targetId)||caster,c,circuitAreaOps(s))){enumerationWork('scan');rawAdd({...a,circuitArea});}}if(c.definitionId==='fac_rail'&&a.targetId){const t=entity(s,a.targetId);for(const railOrder of RL.options(s,s.units[a.actorId],t,c,railOps(s))){enumerationWork('scan');rawAdd({...a,railOrder});}}if(['fac_overcharge','fac_reboot','fac_grid'].includes(c.definitionId)){const who=s.units[a.actorId],t=a.targetId&&entity(s,a.targetId)||who;for(const circuitSupport of CS.plans(s,who,t,c,matchCardDefinition(s,a.cardId).effect,csOps(s))){enumerationWork('scan');rawAdd({...a,circuitSupport});}}if(['fac_tendrils','fac_miasma'].includes(c.definitionId)){const who=s.units[a.actorId],t=a.targetId&&entity(s,a.targetId)||who;for(const bloomField of BR.plans(s,who,t,c,matchCardDefinition(s,a.cardId).effect,restraintOps(s))){enumerationWork('scan');rawAdd({...a,bloomField});}}if(['fac_bloom','fac_rupture'].includes(c.definitionId)){const who=s.units[a.actorId],t=a.targetId&&entity(s,a.targetId)||who;for(const burstOrder of BB.plans(s,who,t,c,matchCardDefinition(s,a.cardId).effect,burstOps(s))){enumerationWork('scan');rawAdd({...a,burstOrder});}}}if(s.collectionRules&&a.type==='play'&&a.targetId&&!a.targetIds&&s.bloomEscrows?.some(e=>(enumerationWork('scan'),e.kind==='watchDose'||e.kind==='sightAnchor'))&&matchCardDefinition(s,a.cardId)?.effect?.target==='enemy')rawAdd({...a,bloomWatch:true});if(s.collectionRules&&a.targetId&&!a.targetIds&&(a.type==='play'||a.type==='basic'&&a.action==='jab')){const u=s.units[a.actorId],t=entity(s,a.targetId);if(u?.railSight&&t&&t.team!==u.team)rawAdd({...a,railBreach:true});if(u&&t&&(u.scopeSight||t.flagSight||s.players[u.team].shoveAnchor)){const range=a.type==='basic'?jabRange(u):matchCardDefinition(s,a.cardId)?.effect?.range;if(range)for(const k of ['scope','flag','shove']){enumerationWork('scan');if(SP.canSight(s,u,t,a.type,k,range,sightOps(s)))rawAdd({...a,sightOrder:k});}}}if(includeCrewEvolutions&&s.collectionRules){for(const x of BC.candidates(s,a)){enumerationWork('scan');rawAdd(x);}for(const x of BX.candidates(s,a,cells(s))){enumerationWork('scan');rawAdd(x);}for(const x of RX.candidates(s,a,cells(s))){enumerationWork('scan');rawAdd(x);}for(const x of CCX.candidates(s,a,cells(s))){enumerationWork('scan');rawAdd(x);}}if(a.type==='basic'&&a.action==='step'&&s.units[a.actorId]?.royalOrders?.road)for(const path of GX.roadPaths(s,s.units[a.actorId],a,royalOps(s))){enumerationWork('scan');rawAdd({...a,royalRoadPath:path});}if(a.type==='basic'&&a.action==='jab'&&s.buildings?.[a.targetId]&&hasTrainingHook(s.units[a.actorId],'ram.rubbleAdvance'))rawAdd({...a,rubbleAdvance:true});if(a.type==='play'&&s.cardInstances[a.cardId]?.training?.hooks?.['spell.operation']?.length)for(const v of spellEvolutionActions(s,a)){enumerationWork('scan');rawAdd(v);}};
 if(includeCrewEvolutions&&s.collectionRules&&!cardId&&(!mode||mode==='end'))for(const x of CCX.candidates(s,{type:'end'},cells(s))){enumerationWork('scan');if(!actorId||x.circuitOrder.ownerId===actorId)rawAdd(x);}
 if(includeCrewEvolutions&&s.collectionRules&&!cardId&&(!mode||mode==='end'))for(const x of RX.candidates(s,{type:'end'},cells(s))){enumerationWork('scan');if(!actorId||x.rimeOrder.actorId===actorId)rawAdd(x);}
 if(!cardId&&(!mode||mode==='deploy'))for(const u of units(s).filter(u=>(enumerationWork('scan'),(!actorId||u.id===actorId)&&canDeploy(s,u)))){enumerationWork('scan');for(const hex of deployHexes?deployHexes(s,u,deploymentHexes(s,u)):deploymentHexes(s,u)){enumerationWork('scan');tryAdd({type:'deploy',unitId:u.id,hex});}}
 if(s.mantle&&!cardId){
  if(!mode||mode==='mantleOrder')for(const a of M.actions(s,actorId,includeCrewEvolutions||mode==='mantleOrder'))rawAdd(a);
  if(mode==='end')rawAdd({type:'end'});
  if(!mode||mode==='jab')for(const f of s.mantle.fields.filter(f=>f.hp))for(const u of alive(s,s.activeTeam))if(!actorId||actorId===u.id)rawAdd({type:'basic',action:'jab',actorId:u.id,hex:f.tiles[0]});
 }
 if(['fire','repair','travel','dismantle'].includes(mode)){return infrastructureActions(s,{mode,actorId,buildingId,withStates,includeCrewEvolutions},out);}if(!mode&&!cardId)infrastructureActions(s,{withStates,includeCrewEvolutions},out);
 if(!cardId&&(!mode||mode==='thaw')&&p.energy>=1)for(const u of alive(s,s.activeTeam).filter(u=>(enumerationWork('scan'),(!actorId||u.id===actorId)&&cold(s,u)))){enumerationWork('scan');tryAdd({type:'thaw',targetId:u.id});}
 if(includeCrewEvolutions&&s.collectionRules&&!cardId&&(!mode||mode==='end'))for(const x of CCX.candidates(s,{type:'end'},cells(s))){enumerationWork('scan');if(!actorId||x.circuitOrder.ownerId===actorId)rawAdd(x);}
 if(includeCrewEvolutions&&s.collectionRules&&!cardId&&(!mode||mode==='end'))for(const x of BX.candidates(s,{type:'end'},[])){enumerationWork('scan');if(!actorId||x.brambleOrders[0].actorId===actorId)rawAdd(x);}const actors=alive(s,s.activeTeam).filter(a=>(enumerationWork('scan'),(!actorId||a.id===actorId)&&!frozen(s,a)));
 if(s.collectionRules&&!cardId&&(!mode||mode==='brambleRelease'))for(const u of actors){enumerationWork('scan');if(u.bcReceipts?.release)rawAdd({type:'brambleRelease',actorId:u.id});}
 if(s.collectionRules&&!cardId&&(!mode||mode==='packTransfer'))for(const a of actors){enumerationWork('scan');if(a.packReserve?.mayPass)for(const v of BO.transfers(s,a,boOps(s))){enumerationWork('scan');rawAdd(v);}}
 if(!cardId&&s.bownActive&&(!mode||mode==='step'||mode==='ownedBrambleMove'))for(const u of actors){enumerationWork('scan');if(u.bown)for(const variant of BOWN.followOptions(s,u,bownOps(s))){enumerationWork('scan');rawAdd(variant);}}
 if(!cardId&&(!mode||mode==='passiveOrder'))for(const u of actors){enumerationWork('scan');for(const op of u.training?.hooks?.['crew.passiveTrade']||[]){enumerationWork('scan');const base={type:'passiveOrder',actorId:u.id,choiceId:op.id};if(['neighborOfActualPatient','adjacentChosenFriendlyCrew','adjacentChosenEnemyCrew'].includes(op.target))for(const v of alive(s)){enumerationWork('scan');tryAdd({...base,targetId:v.id});}else tryAdd(base);}}
 if(s.collectionRules&&!cardId&&(!mode||mode==='bloomOrder'))for(const u of actors){enumerationWork('scan');for(const a of [...BL.orderOptions(s,u),...BC.options(s,u)]){enumerationWork('scan');tryAdd(a);}}
 if(!cardId&&(!mode||mode==='nominateMender'))for(const a of actors.filter(a=>(enumerationWork('scan'),hasTrainingHook(a,'patch.menderTriageTarget')))){enumerationWork('scan');for(const v of alive(s,a.team).filter(v=>(enumerationWork('scan'),menderEligible(s,a,v)))){enumerationWork('scan');tryAdd({type:'nominateMender',actorId:a.id,targetId:v.id});}}
 if(!cardId&&(!mode||mode==='end')&&actors.some(a=>(enumerationWork('scan'),hasTrainingHook(a,'patch.nightShift'))))tryAdd({type:'end',bankMender:true});
 if(!cardId&&mode!=='printed'&&p.energy>=1)for(const action of mode?[mode]:['step','jab','handoff']){enumerationWork('scan');for(const a of actors){enumerationWork('scan');const base={type:'basic',action,actorId:a.id};if(action==='step'){if(a.slowBloom&&moveRange(s,a)===1&&a.basicMoveTurn!==s.globalTurn)tryAdd({...base,path:[]});if(a.basicMoveTurn!==s.globalTurn)for(const path of candidatePaths(s,a,moveRange(s,a)+(s.circuitParcels?CF.paidCapacity(s,a)+CFO.extraRoute(s,a,null,cfOps(s)):0)+(s.rimeFields?.some(x=>(enumerationWork('scan'),x.kind==='stepBonus'&&x.who===a.id))?1:0)+(includeCrewEvolutions&&a.cx?.lifeline?1:0),a.freedPath||s.rimeFields?.some(x=>(enumerationWork('scan'),['cross','nextCross'].includes(x.kind)&&x.who===a.id))||s.rimeSigTickets?.some(x=>(enumerationWork('scan'),x.kind==='cross'&&x.subject===a.id))||s.bownActive&&BOWN.canCross(s,a)||s.collectionRules&&(CFO.canCross(s,a)||BX.canCrossPath(s,a)||includeCrewEvolutions&&(RX.canCross(s,a)||a.team===s.activeTeam&&s.units[a.team+':ram']?.cx?.rubble)))){enumerationWork('scan');tryAdd({...base,path});if(hasTrainingHook(a,'patch.reserveMenderOnMove'))for(const v of alive(s,a.team).filter(v=>(enumerationWork('scan'),menderEligible(s,a,v,path.at(-1))))){enumerationWork('scan');tryAdd({...base,path,menderPatientId:v.id});}}}else for(const t of combatants(s).filter(t=>(enumerationWork('scan'),action==='jab'&&s.circuitParcels?.some(p=>(enumerationWork('scan'),p.slot==='sight'&&p.on.startsWith(a.id+'@')&&dist(p.hex,t.position)<=jabRange(a)))||dist(a.position,t.position)<=(action==='jab'?jabRange(a)+M.extraRange(s,a)+Number(a.characterId==='gulper'&&M.has(a,'1b'))+(includeCrewEvolutions&&a.training?.hooks?.['circuitCrew.ram.2.b']&&t.isBuilding?1:0):1)))){enumerationWork('scan');tryAdd({...base,targetId:t.id});}}}
 if(isAssault(s)&&(!mode||mode==='general')&&!cardId){for(const a of actors.filter(a=>(enumerationWork('scan'),a.isGeneral))){enumerationWork('scan');for(const t of alive(s)){enumerationWork('scan');tryAdd({type:'general',actorId:a.id,targetId:t.id});}if(a.training?.evolutions?.length&&a.generalAbilityTurn!==s.globalTurn&&p.energy>=CH[a.characterId].ability.energy)for(const cmd of GX.variants(s,a,applyMatchStats(CH[a.characterId],a.training,'ability').ability,royalOps(s))){enumerationWork('scan');tryAdd(cmd);}}}
 if(!cardId && (!mode||mode==='construct') && s.familyVersion===1){
  for(const cmd of Fort.candidates(s,actorId,constructionPorts()))rawAdd(cmd);
 }
 if(mode&&mode!=='printed')return out;
 for(const id of cardId?[cardId]:p.hand){enumerationWork('scan');const def=matchCardDefinition(s,id);if(!def)continue;if(includeCycle&&p.cyclesUsed===0)tryAdd({type:'cycle',cardId:id});for(const a of actors){enumerationWork('scan');if(a.isGeneral||def.actor!=='anyFriendly'&&def.actor!==a.characterId||def.effect.handler!=='mantle'&&cardCost(s,def,a)>p.energy)continue;const base={type:'play',cardId:id,mode:'printed',actorId:a.id},h=def.effect.handler,e=def.effect;
 if(h==='mantle'){rawAdd(base);continue;}
 if(s.collectionRules&&s.cardInstances[id].training?.evolutions?.length&&BOWN.supports(def.id))for(const variant of BOWN.options(s,a,s.cardInstances[id],e,bownOps(s))){enumerationWork('scan');rawAdd({...base,...variant});}
 if(s.collectionRules&&s.cardInstances[id].training?.evolutions?.length&&BCommon.supports(def.id))for(const v of BCommon.options(s,a,s.cardInstances[id],e,commonBrambleOps(s))){enumerationWork('scan');rawAdd({...base,...v});}
 if(s.collectionRules&&s.cardInstances[id].training?.evolutions?.length&&BO.supports(def.id))for(const v of BO.options(s,a,s.cardInstances[id],e,boOps(s))){enumerationWork('scan');rawAdd({...base,...v});}
 const socket=def.id==='sig_patch_up'&&(hasTrainingHook(a,'patch.fieldMedic')||hasTrainingHook(a,'patch.longLead')||hasTrainingHook(s.cardInstances[id],'heal.returnVisit'))&&a.menderSocket?.turn===s.globalTurn&&s.units[a.menderSocket.patient];const candidates=combatants(s).filter(t=>(enumerationWork('scan'),s.circuitParcels?.some(p=>(enumerationWork('scan'),p.slot==='sight'&&p.on.startsWith(a.id+'@')&&dist(p.hex,t.position)<=(e.range||1)))||s.mantle?.fields.some(f=>f.kind==='Forward'&&f.team===a.team)||dist(a.position,t.position)<=(e.range||1)+Number(a.characterId==='brume'&&M.has(a,'3a'))||def.id==='fac_rail'&&s.cardInstances[id]?.training?.evolutions?.length&&dist(a.position,t.position)<=e.range+2||socket?.position&&dist(socket.position,t.position)<=(e.range||1)||includeCrewEvolutions&&(CCX.longRange(s,a,def.id)||RX.longRange(s,a,def.id)||BC.extraTargets(s,a,def.id))||includeCrewEvolutions&&def.id==='sig_kingnut_decree'&&BX.escortReach(s,a,t)));
 if(h==='build'){const spots=cells(s).filter(hex=>(enumerationWork('scan'),buildHexAllowed(s,a,hex,e)||includeCrewEvolutions&&(a.cx?.plan||a.cx?.emergency||s.units[a.team+':ram']?.cx?.rubble)||includeCrewEvolutions&&e.buildingId==='decoy_drey'&&BX.hasDreyOrigin(s,a)));if(e.count===2){if(structures(s,a.team).length+2<=C.rules.buildingLimits[CH[e.buildingId].faction])for(let i=0;i<spots.length;i++){enumerationWork('scan');for(let j=i+1;j<spots.length;j++){enumerationWork('scan');tryAdd({...base,hexes:[spots[i],spots[j]]});}}}else for(const hex of spots){enumerationWork('scan');tryAdd({...base,hex});}}
 else if(h==='spell'){if(e.target==='self')tryAdd(base);else if(e.target==='hex'){for(const hex of cells(s)){enumerationWork('scan');if(dist(a.position,hex)<=e.range||includeCrewEvolutions&&a.cx?.fuse||includeCrewEvolutions&&BC.extraHex(s,a,def.id,hex)||s.collectionRules&&BZ.extraHex(s,a,s.cardInstances[id],hex,e,finalBloomOps(s)))tryAdd({...base,hex});else if(s.collectionRules&&def.id==='sig_drift_froststep'&&dist(a.position,hex)===e.range+1)for(const v of RF.mirrorBlinkCandidates(s,{...base,hex},def,rimePorts(s))){enumerationWork('scan');rawAdd(v);}}}else if(e.target==='path'){const o=e.ops.find(o=>(enumerationWork('scan'),o.type==='move'));for(const path of candidatePaths(s,a,o.amount,o.cross)){enumerationWork('scan');tryAdd({...base,path});}}else {if(def.id==='fac_rime_frostbite'&&s.cardInstances[id]?.training?.evolutions?.includes('fac_rime_frostbite.1.a'))for(const v of (enumerationActive()?RF.candidateStream(s,base,def,rimePorts(s)):RF.candidates(s,base,def,rimePorts(s)))){enumerationWork('scan');rawAdd(v);}for(const t of candidates){enumerationWork('scan');const cmd={...base,targetId:t.id};tryAdd(cmd);if(s.cardInstances[id]?.training?.evolutions?.length&&['fac_seed','fac_exchange'].includes(def.id))for(const colonySpell of BF.plans(s,a,t,s.cardInstances[id],e,colonyOps(s))){enumerationWork('scan');tryAdd({...cmd,colonySpell});}}}}
 else if(h==='move'){if(def.id==='sig_slipstream'&&s.cardInstances[id]?.training?.evolutions?.length)tryAdd({...base,path:[]});if(def.id==='sig_slipstream'&&hasTrainingHook(s.cardInstances[id],'circuitFinal.sig_slipstream.1a')&&units(s).some(u=>u.team===a.team&&u.position&&u.cfo?.departure?.turn===s.globalTurn&&free(s,u.cfo.departure.hex)))for(const path of candidatePaths(s,a,e.maxSteps+1,true)){enumerationWork('scan');if(path.length===e.maxSteps+1&&path.slice(0,-1).some(p=>{const u=at(s,p);return u?.team===a.team&&u.cfo?.departure?.turn===s.globalTurn&&eq(u.cfo.departure.hex,path.at(-1));}))rawAdd({...base,path,circuitVariant:{k:'1a'}});}for(const path of candidatePaths(s,a,e.maxSteps,e.mayCrossAllies||hasTrainingHook(s.cardInstances[id],'dash.crossCrew'))){enumerationWork('scan');tryAdd({...base,path});
 if(def.id==='cmd_dash'&&path.length<e.maxSteps&&s.cardInstances[id]?.training?.evolutions?.length)for(const dash of dashAlternatives(s,a,path,e.maxSteps,s.cardInstances[id])){enumerationWork('scan');tryAdd({...base,path,dash});}}}
 else if(def.id==='cmd_strike'&&s.cardInstances[id]?.training?.evolutions?.length){for(const t of combatants(s,other(a.team)).filter(v=>(enumerationWork('scan'),dist(a.position,v.position)<=2))){enumerationWork('scan');const cmd={...base,targetId:t.id};tryAdd(cmd);for(const crossfire of XF.plans(s,a,t,s.cardInstances[id],{dist,los:(p,q)=>los(s,p,q)})){enumerationWork('scan');tryAdd({...cmd,crossfire});}}}
 else if(def.id==='cmd_cleanse'&&s.cardInstances[id]?.training?.evolutions?.length){for(const t of candidates.filter(v=>(enumerationWork('scan'),v.team===a.team&&!v.isBuilding))){enumerationWork('scan');const cmd={...base,targetId:t.id};tryAdd(cmd);for(const purgeOrder of PG.plans(s,t,s.cardInstances[id],purgeOps(s))){enumerationWork('scan');tryAdd({...cmd,purgeOrder});}}}
 else if(def.id==='cmd_mark'&&s.cardInstances[id]?.training?.evolutions?.length){for(const t of candidates.filter(v=>(enumerationWork('scan'),v.team!==a.team))){enumerationWork('scan');const cmd={...base,targetId:t.id};tryAdd(cmd);for(const scramble of SP.marks(s,a,t,s.cardInstances[id],sightOps(s))){enumerationWork('scan');tryAdd({...cmd,scramble});}}}
 else if(def.id==='cmd_shove'&&s.cardInstances[id]?.training?.evolutions?.length){for(const t of candidates.filter(v=>(enumerationWork('scan'),v.id!==a.id))){enumerationWork('scan');const cmd={...base,targetId:t.id};tryAdd(cmd);for(const shoveOrder of SP.shoves(s,a,t,s.cardInstances[id],sightOps(s))){enumerationWork('scan');tryAdd({...cmd,shoveOrder});}}}
 else if(def.id==='cmd_swap'){for(const t of candidates.filter(t=>(enumerationWork('scan'),t.team===a.team&&t.id!==a.id))){enumerationWork('scan');const cmd={...base,targetId:t.id};tryAdd(cmd);for(const swapOrder of SWP.plans(s,a,t,s.cardInstances[id])){enumerationWork('scan');tryAdd({...cmd,swapOrder});}}}
 else if(def.id==='cmd_bolt'){for(const t of candidates.filter(t=>(enumerationWork('scan'),t.team!==a.team))){enumerationWork('scan');const cmd={...base,targetId:t.id};tryAdd(cmd);for(const overload of OL.plans(s,a,t,s.cardInstances[id])){enumerationWork('scan');tryAdd({...cmd,overload});}}}
 else if(h==='shield_self'){tryAdd(base);if(def.id==='cmd_guard')for(const formation of FT.plans(s,a,s.cardInstances[id])){enumerationWork('scan');tryAdd({...base,formation});}}
 else if(h==='snatch'){for(const path of isAssault(s)?candidatePaths(s,a,3):initialPaths(s,a,1)){enumerationWork('scan');tryAdd({...base,path});}}
 else if(def.id==='cmd_jam'&&s.cardInstances[id]?.training?.evolutions?.length){const ops=empOps(s);for(const hex of cells(s)){enumerationWork('scan');if(dist(a.position,hex)<=e.range||includeCrewEvolutions&&a.cx?.fuse)tryAdd({...base,hex});for(const empOrder of EMP.plans(s,a,s.cardInstances[id],hex,e,ops)){enumerationWork('scan');tryAdd({...base,hex,empOrder});}}}
 else if(['scatterburst','emp'].includes(h)){for(const hex of cells(s)){enumerationWork('scan');if(dist(a.position,hex)<=e.range||includeCrewEvolutions&&a.cx?.fuse)tryAdd({...base,hex});}}
 else if(h==='lunge'){for(const path of [[],...paths(s,a,includeCrewEvolutions&&a.cx?.rally?2:1)]){enumerationWork('scan');for(const t of (CF.cards[def.id]&&s.cardInstances[id]?.training?.evolutions?.length?combatants(s,other(a.team)):alive(s,other(a.team)))){enumerationWork('scan');tryAdd({...base,path,targetId:t.id});}}}
 else if(h==='backstep'){if(CF.cards[def.id]&&s.cardInstances[id].training?.evolutions?.length)for(const t of combatants(s,other(a.team))){enumerationWork('scan');for(const path of candidatePaths(s,a,e.maxStepsAfter||2,true)){enumerationWork('scan');tryAdd({...base,targetId:t.id,path});}}for(const t of alive(s,other(a.team)).filter(t=>(enumerationWork('scan'),dist(a.position,t.position)===1))){enumerationWork('scan');tryAdd({...base,targetId:t.id,path:[]});for(const path of candidatePaths(s,a,e.maxStepsAfter||1)){enumerationWork('scan');tryAdd({...base,targetId:t.id,path});}}}
 else if(h==='siphon'){for(const t of candidates.filter(t=>(enumerationWork('scan'),t.team!==a.team))){enumerationWork('scan');for(const r of alive(s,a.team)){enumerationWork('scan');tryAdd({...base,targetId:t.id,recipientId:r.id});}}}
 else if(['mark_many','link_line'].includes(h)){const ts=(h==='link_line'&&s.cardInstances[id]?.training?.hooks?.['circuitFinal.sig_link_line.1a']?combatants(s,a.team):candidates).filter(t=>(enumerationWork('scan'),h==='link_line'?t.team===a.team:t.team!==a.team));for(let i=0;i<ts.length;i++){enumerationWork('scan');tryAdd({...base,targetIds:[ts[i].id]});if(e.maxTargets>1)for(let j=i+1;j<ts.length;j++){enumerationWork('scan');tryAdd({...base,targetIds:[ts[i].id,ts[j].id]});if(CF.cards[def.id]&&s.cardInstances[id]?.training?.evolutions?.length)tryAdd({...base,targetIds:[ts[j].id,ts[i].id]});if(e.maxTargets>2)for(let k=j+1;k<ts.length;k++){enumerationWork('scan');tryAdd({...base,targetIds:[ts[i].id,ts[j].id,ts[k].id]});}}}}
 else if(def.id==='cmd_repair'&&s.cardInstances[id]?.training?.evolutions?.length){for(const t of candidates.filter(v=>(enumerationWork('scan'),v.team===a.team))){enumerationWork('scan');const cmd={...base,targetId:t.id};tryAdd(cmd);for(const fieldRepair of FR.plans(s,a,s.cardInstances[id],t)){enumerationWork('scan');tryAdd({...cmd,fieldRepair});}}}
 else if(h==='heal'&&s.cardInstances[id]?.training?.evolutions?.length){const card=s.cardInstances[id],has=h=>hasTrainingHook(card,h);
  for(const t of candidates.filter(u=>(enumerationWork('scan'),u.team===a.team&&!u.isBuilding&&!u.isGeneral&&u.health<unitMaxHealth(u)))){enumerationWork('scan');const first={...base,targetId:t.id};
   const origins=[{}];if(socket?.position&&dist(socket.position,t.position)<=e.range&&los(s,socket.position,t.position))origins.push({medicalOriginId:socket.id});
   const budget=[{}];if(has('heal.pressureGuard')&&!t.pressureDressing&&t.shield<3)budget.push({pressureDressing:true});
   if(has('heal.splitBudget'))for(const v of alive(s,a.team).filter(v=>(enumerationWork('scan'),!v.isGeneral&&v.id!==t.id&&v.health<unitMaxHealth(v)&&dist(v.position,t.position)===1))){enumerationWork('scan');for(let n=1;n<e.amount;n++){enumerationWork('scan');budget.push({healSplit:{targetId:v.id,amount:n}});}}
   const endings=[{}];if(has('heal.returnVisit')&&socket?.position&&!a.returnVisitSpent)endings.push({returnVisit:true});
   if(has('heal.evacuate')&&t.id!==a.id&&t.health+e.amount>=unitMaxHealth(t))for(const d of dirs){enumerationWork('scan');const q=add(t.position,d);if(free(s,q)&&dist(q,a.position)<dist(t.position,a.position))endings.push({evacHex:q});}
   for(const origin of origins){enumerationWork('scan');for(const alloc of budget){enumerationWork('scan');for(const finish of endings){enumerationWork('scan');tryAdd({...first,...origin,...alloc,...finish});}}}
  }}else for(const t of candidates){enumerationWork('scan');tryAdd({...base,targetId:t.id});if(socket&&dist(a.position,t.position)<=(e.range||1)&&los(s,a.position,t.position)&&dist(socket.position,t.position)<=(e.range||1)&&los(s,socket.position,t.position))tryAdd({...base,targetId:t.id,medicalOriginId:socket.id});}
 }}return out;
}
function coreInvariants(s){if(s.collectionRules)assert(s.collectionRules.version===COLLECTION_RULES_PROTOCOL,'Unsupported saved progression rules');const seen=new Set();for(const u of units(s)){if(u.isGeneral&&u.position)assert(homeAllowed(s,u,u.position),'General home-zone invariant');assert(Number.isInteger(u.chill||0)&&(u.chill||0)>=0&&(u.chill||0)<=2,'Chill invariant');assert(!(u.isGeneral&&((u.chill||0)>0||u.frozen||u.warm)),'General cold immunity invariant');assert(!u.frozen||Number.isInteger(u.frozen.untilOwnerTurn),'Frozen duration invariant');assert(!u.warm||Number.isInteger(u.warm.untilOwnerTurn),'Warm duration invariant');assert(!(u.frozen&&u.warm),'Cold immunity invariant');assert((u.spores||0)>=0&&(u.spores||0)<=3,'Spore invariant');assert(u.shield>=0&&u.shield<=(u.isGeneral?2:3),'Shield invariant');assert(u.health>=0&&u.health<=unitMaxHealth(u),'Health invariant');if(u.position){assert(u.health>0&&!blocked(s,u.position)&&!seen.has(key(u.position)),'Position invariant');seen.add(key(u.position));}else if(u.inside)assert(u.health>0&&s.units[u.inside]?.position&&s.mantle?.fields.some(f=>f.who===u.id&&f.owner===u.inside),'Passenger invariant');else assert(u.health===0&&(u.isGeneral||s.deploymentMode==='paid'||u.respawnAtOwnerTurn!==null),'KO invariant');if(s.deploymentMode==='paid'&&!u.isGeneral){assert(Number.isInteger(u.deployments)&&u.deployments>=0&&u.deployments<=2,'Deployment count invariant');assert(!u.position||u.deployments>=1,'Deployed unit invariant');assert(u.respawnAtOwnerTurn===null,'Paid recovery invariant');assert(Number.isInteger(u.deployAvailableOwnerTurn)&&u.deployAvailableOwnerTurn>=0,'Deployment availability invariant');}}for(const b of structures(s)){assert(b.health>0&&b.health<=unitMaxHealth(b)&&!blocked(s,b.position)&&!seen.has(key(b.position)),'Building invariant');seen.add(key(b.position));if(b.builderId)assert(Fort.validBuilder(s,b,mantlePorts),'Building builder invariant');else assert(s.cardInstances[b.cardId]?.owner===b.team&&CH[b.characterId].faction===s.players[b.team].faction&&CA[s.cardInstances[b.cardId].definitionId].effect.buildingId===b.characterId,'Building card ownership invariant');assert(![...s.players[b.team].hand,...s.players[b.team].drawPile,...s.players[b.team].discardPile].includes(b.cardId),'Attached card invariant');}for(const t of ['S','N'])assert(structures(s,t).length<=C.rules.buildingLimits[s.players[t].faction],'Building limit invariant');if(s.core.mode==='carried')assert(s.units[s.core.carrierId]?.position,'Carrier invariant');if(s.core.mode==='ground')assert(!at(s,s.core.position),'Ground core invariant');if(s.extraction)assert(extractionValid(s),'Extraction invariant');for(const p of Object.values(s.players)){assert((p.resource||0)>=0&&(p.resource||0)<=(p.faction==='squirrels'?6:5),'Resource invariant');assert(p.energy>=0&&p.energy<=C.rules.maxEnergy);assert(new Set([...p.hand,...p.drawPile,...p.discardPile]).size===p.hand.length+p.drawPile.length+p.discardPile.length,'Card zones invariant');}return true;}
export function shortestDistance(s,start,goals,{ignoreUnits=true}={}){const structureCells=new Set(structures(s).map(b=>key(b.position)));if(s.familyVersion===1){for(const f of s.mantle?.fields||[])if(f.solid)for(const p of f.tiles)structureCells.add(key(p));for(const bank of s.family?.ice?.banks||[])structureCells.add(key(bank.position));}const footprint=[...structureCells].sort().join(';');
 // A walker can return via its own reserved bank. Touching shelves are
 // distinct projects, so even adjacent tiles can require a detour on land.
 const shelves=s.familyVersion===1?s.family?.ice?.shelves:undefined;
 const ownerBank=shelves?.length&&Ice.ice(s,start)?s.family.ice.banks?.find(b=>s.units?.[b.unitId]?.position&&eq(s.units[b.unitId].position,start)):null;
 if(ownerBank)structureCells.delete(key(ownerBank.position));
 const project=shelves?.length>1?new Map(shelves.flatMap((shelf,i)=>shelf.tiles.map(tile=>[key(tile),i]))):null;
 const shelfKey=project?shelves.map(shelf=>shelf.tiles.map(key).sort().join(';')).sort().join('|'):'';
 const cache=ignoreUnits?`${CONTENT_HASH}:${radius(s)}:${s.mapId}:${Ice.boardKey(s)}:${key(start)}:${goals.map(key).sort().join(';')}:${footprint}:${ownerBank?key(ownerBank.position):''}:${shelfKey}`:null;if(cache&&distanceCache.has(cache))return distanceCache.get(cache);const queue=[[start,0]],seen=new Set([key(start)]);while(queue.length){const [p,d]=queue.shift();if(goals.some(g=>eq(p,g))){if(cache)distanceCache.set(cache,d);return d;}for(const dir of dirs){const v=add(p,dir);if(project&&project.has(key(p))&&project.has(key(v))&&project.get(key(p))!==project.get(key(v)))continue;if(!blocked(s,v)&&!structureCells.has(key(v))&&!seen.has(key(v))&&(ignoreUnits||!at(s,v))){seen.add(key(v));queue.push([v,d+1]);}}}if(cache)distanceCache.set(cache,20);return 20;}
// Public infrastructure state stays separate from the crew: buildings never draw cards,
// carry a core, use crew basics, respawn, or count as members of a surround.
export function circuit(s,u){if(!u?.position||CH[u.characterId]?.faction!=='robots')return [];const nodes=[...alive(s,u.team).filter(v=>CH[v.characterId].faction==='robots'),...structures(s,u.team).filter(b=>CH[b.characterId].faction==='robots'&&buildingActive(s,b))],seen=new Set([u.id]),out=[u];for(let i=0;i<out.length;i++)for(const n of nodes)if(!seen.has(n.id)&&(dist(n.position,out[i].position)===1||M.linked(s,n,out[i])||M.plateLink(s,n,out[i],dist))){seen.add(n.id);out.push(n);}return out;}
export function powered(s,u){const nodes=circuit(s,u),base=(!u?.isBuilding||buildingActive(s,u))&&(nodes.some(n=>n.isGeneral||n.characterId==='volt'||n.kind==='generator')||s.familyVersion===1&&M.familyPower(s,nodes));return s.collectionRules?SX.structurePower(s,u,nodes,base,structureOps(s)):base;}
export function surrounded(s,target,team){return !!target?.position&&alive(s,team).some(u=>CH[u.characterId].passive?.type==='flankStrike'&&dist(u.position,target.position)<=jabRange(u)&&alive(s,team).some(v=>v.id!==u.id&&dist(v.position,target.position)===1));}

function destroyBuilding(s,b,why='dismantle'){if(!s.buildings?.[b.id])return;if(s.collectionRules){CCX.onDestroyed(s,b,why,cxOps(s));SX.structureRemoved(s,b,why,structureOps(s));}event(s,'buildingDestroyed',{unitId:b.id,position:{...b.position},name:CH[b.characterId].name});delete s.buildings[b.id];if(b.cardId&&!structures(s,b.team).some(v=>v.cardId===b.cardId))s.players[b.team].discardPile.push(b.cardId);}
function buildHexAllowed(s,a,pos,e){return pos&&Number.isInteger(pos.q)&&Number.isInteger(pos.r)&&free(s,pos)&&((origin)=>{const ok=dist(origin,pos)<=e.range&&los(s,origin,pos);return s.collectionRules?CCX.buildRange(s,a,pos,e,ok,cxOps(s)):ok;})(s.collectionRules?BX.buildOrigin(s,a,e.buildingId,pos,brambleOps(s)):a.position)&&!(s.core.mode==='ground'&&eq(pos,s.core.position))&&(isAssault(s)||!eq(pos,{q:0,r:0}))&&(isAssault(s)||!['S','N'].some(t=>side(t,s).extraction.some(p=>eq(p,pos))))&&(!isAssault(s)||dist(pos,general(s,other(a.team)).position)>2);}
function constructionPorts(){
 return {...mantlePorts,build,buildHexAllowed,need:assert,limits:C.rules.buildingLimits,buildings:C.buildings};
}
// Test both ends of a Gate together. Temporary occupants may move away,
// but a permanent wall must not close the route between home zones.
function keepsPassage(s,positions){
 const south=general(s,'S').position,north=general(s,'N').position;
 if(!south||!north)return false;
 const buildings={...s.buildings};
 positions.forEach((position,i)=>{buildings['plan'+i]={id:'plan'+i,position}});
 const after={...s,buildings};
 if(s.deploymentMode==='paid'){
  const rows=side(s.activeTeam,s).respawnRows;
  if(positions.some(p=>rows.includes(p.r))&&!cells(s).some(p=>rows.includes(p.r)&&free(after,p)))return false;
 }
 return shortestDistance(after,south,[north])<20 || shortestDistance(s,south,[north])===20;
}
function build(s,a,command,e){
 const d=CH[e.buildingId],count=e.count||1,positions=count===2?command.hexes:[command.hex];
 assert(d?.isBuilding&&d.faction===s.players[a.team].faction,'Choose a building of your faction');
 assert(structures(s,a.team).length+count<=C.rules.buildingLimits[d.faction],count===2?'Phase Gate needs 2 free building slots (4-building limit). Dismantle a structure first.':'Your faction building limit is reached. Dismantle a structure first.');
 assert(Array.isArray(positions)&&positions.length===count,'Choose two distinct Phase Gate hexes');
 assert(positions.every(pos=>buildHexAllowed(s,a,pos,e)),'Build on visible free hexes within 2, clear of core spawns, extraction pads and the enemy general');
 assert(new Set(positions.map(key)).size===count,'Choose two distinct Phase Gate hexes');
 assert(!structures(s,a.team).some(b=>b.characterId===d.id)||['tunnel','gate'].includes(d.kind),'This building is already in play');
 if(s.familyVersion===1&&C.legacy.buildings&&C.buildings!==C.legacy.buildings)assert(keepsPassage(s,positions),'Leave a deployment hex and an open route between generals');
 s.buildings??={};positions.forEach((pos,i)=>{const id=a.team+':b'+s.nextCommandSequence+(count>1?':'+i:'');s.buildings[id]={id,characterId:d.id,kind:d.kind,isBuilding:true,team:a.team,position:{...pos},health:d.maxHealth,shield:0,spores:0,mark:null,cardId:command.cardId,readyAtOwnerTurn:s.players[a.team].turnsStarted+1};const trained=s.cardInstances[command.cardId]?.training;if(trained){s.buildings[id].training=cloneTraining(trained);s.buildings[id].health=unitMaxHealth(s.buildings[id]);}event(s,'build',{unitId:id,actorId:a.id,position:{...pos},name:d.name});});if(s.collectionRules)CCX.built(s,a,positions,e,cxOps(s));
}
// Patch owns one Mender budget per friendly turn. Nominations reorder eligible patients;
// banking moves that heal into the opposing turn but never creates a second heal.
function menderEligible(s,u,v,pos=u?.position){
 return !!(pos&&v?.position&&!v.isGeneral&&!v.isBuilding&&v.team===u.team&&v.id!==u.id&&v.health>0&&v.health<unitMaxHealth(v)&&dist(pos,v.position)===1);
}
function mendPatient(s,u,v){if(!menderEligible(s,u,v))return;
 const old=v.health;healUnit(s,v,passiveMagnitude(u,'heal'));if(s.collectionRules&&v.health>old)BOWN.receipt(s,u,'patient',{id:v.id},1);if(s.collectionRules){BC.healed(s,u,v,v.health-old);if(v.health>old)BZ.trace(s,u,'mender',{target:v.id});}if(u.training?.hooks?.['battle.reaction']?.some(r=>r.after==='menderHeal'))event(s,'menderHeal',{sourceId:u.id,unitId:v.id});
 const base=hasTrainingHook(u,'patch.fieldMedic'),fallback=!u.longLeadFallbackSpent&&(hasTrainingHook(u,'patch.longLead')||s.collectionRules&&u.characterId==='patch'&&Object.values(s.cardInstances).some(ci=>ci.owner===u.team&&ci.definitionId==='sig_patch_up'&&hasTrainingHook(ci,'heal.returnVisit')));
 if(base||fallback){if(!base)u.longLeadFallbackSpent=true;
  // A Mender interrupt during the enemy turn earns a socket usable on Patch's NEXT own turn.
  u.menderSocket={patient:v.id,turn:s.globalTurn+(s.activeTeam===u.team?0:1),depth:0};event(s,'fieldMedicReady',{unitId:u.id,targetId:v.id});}
}
function resolveMender(s,u){
 const prefer=[u.menderNominee,u.triagePatient];delete u.menderNominee;delete u.triagePatient;
 if(u.menderSocket&&u.menderSocket.turn!==s.globalTurn)delete u.menderSocket;
 if(u.nightShift){delete u.nightShift;return;}if(s.bloomEscrows?.length&&BZ.mendFromAnchor(s,u,passiveMagnitude(u,'heal'),finalBloomOps(s)))return;
 const patients=alive(s,u.team).filter(v=>menderEligible(s,u,v));if(s.collectionRules){const h=brambleOps(s),results=[];if(u.bownTracked)h.heal=(v,n)=>{const old=v.health;healUnit(s,v,n);if(v.health>old)results.push(v.id);};if(BX.mender(s,u,patients,passiveMagnitude(u,'heal'),h)){if(results.length)BOWN.receipt(s,u,'patient',{id:results[0]},1);return;}}if(s.collectionRules&&(BL.mend(s,u,patients,bloomOps(s))||BC.mend(s,u,bloomOps(s))))return;const chosen=prefer.map(id=>patients.find(v=>v.id===id)).find(Boolean)||
   patients.sort((a,b)=>(unitMaxHealth(b)-b.health)-(unitMaxHealth(a)-a.health)||a.id.localeCompare(b.id,'en'))[0];if(chosen)mendPatient(s,u,chosen);
}
function interruptMender(s,v){const u=s.units[v.team+':patch'];if(!u?.position||!u.nightShift||u.nightShift.used||s.activeTeam===u.team||!menderEligible(s,u,v))return;
 u.nightShift.used=true;mendPatient(s,u,v);event(s,'nightShiftHeal',{unitId:u.id,targetId:v.id});
}
function startInfrastructureTurn(s,team){for(const b of structures(s,team)){if(b.expiresAfterOwnerTurn&&s.players[team].turnsStarted>=b.expiresAfterOwnerTurn){if(s.collectionRules)BC.wither(s,b,bloomOps(s));destroyBuilding(s,b,'wither');continue;}if(buildingActive(s,b)&&!b.activationAnnounced){b.activationAnnounced=true;if(b.kind==='husk')b.expiresAfterOwnerTurn=s.players[team].turnsStarted+(s.collectionRules&&SX.hasStructureChoice(b,2)?3:2);event(s,'buildingReady',{unitId:b.id});}}
 for(const b of structures(s,team).filter(b=>buildingActive(s,b))){if(b.railWarning){RL.activate(s,b,railOps(s));if(!s.buildings[b.id])continue;}if(Fort.pulse(s,b,mantlePorts))continue;if(s.collectionRules&&SX.structurePulse(s,b,structureOps(s)))continue;if(b.kind==='pylon'&&powered(s,b)){const u=circuit(s,b).filter(u=>!u.isBuilding&&!u.isGeneral&&u.shield<3).sort((a,b)=>a.shield-b.shield||a.id.localeCompare(b.id,'en'))[0];if(u)shield(s,u,structureMagnitude(b,'shield',1),false);}if(b.kind==='organ')for(const u of combatants(s,other(team)).filter(u=>dist(u.position,b.position)<=2&&los(s,b.position,u.position)))infect(s,u,s.bloomEscrows?.length?BZ.structureDose(s,b,u,structureMagnitude(b,'spores',1),finalBloomOps(s)):structureMagnitude(b,'spores',1));if(b.kind==='root'){const u=alive(s,team).filter(u=>!u.isGeneral&&dist(u.position,b.position)<=2&&u.health<unitMaxHealth(u)).sort((a,b)=>(unitMaxHealth(b)-b.health)-(unitMaxHealth(a)-a.health)||a.id.localeCompare(b.id,'en'))[0];const before=u?.health||0;healUnit(s,u,structureMagnitude(b,'heal',2));if(s.collectionRules&&u?.health>before)BC.rootPatient(s,b,u,u.health-before);}if(b.kind==='cache'){const us=alive(s,team).filter(u=>!u.isGeneral&&dist(u.position,b.position)===1);if(us.length){const u=us.filter(u=>u.health<unitMaxHealth(u)).sort((a,b)=>(unitMaxHealth(b)-b.health)-(unitMaxHealth(a)-a.health)||a.id.localeCompare(b.id,'en'))[0];healUnit(s,u,structureMagnitude(b,'heal',1));}}}
 for(const u of alive(s,team).filter(u=>!u.isGeneral)){const d=CH[u.characterId];if(d.passive?.type==='poweredArmor'&&powered(s,u)&&(!s.collectionRules||!CCX.turnShield(s,u,passiveMagnitude(u,'shield'),cxOps(s))))shield(s,u,passiveMagnitude(u,'shield'),false);if(d.passive?.type==='colonyArmor'&&!(s.collectionRules&&BC.colony(s,u,bloomOps(s)))&&structures(s,team).some(b=>buildingActive(s,b)&&dist(b.position,u.position)===1)&&(!s.collectionRules||!BL.colony(s,u,bloomOps(s))))shield(s,u,passiveMagnitude(u,'shield'),false);if(d.passive?.type==='shieldStart'&&!passiveTrade(s,u,'shieldStart')&&(!s.collectionRules||!CCX.turnShield(s,u,passiveMagnitude(u,'shield'),cxOps(s)))){if(s.collectionRules)CFO.startReceipt(s,u,passiveMagnitude(u,'shield'));shield(s,u,passiveMagnitude(u,'shield'),false);}if(d.passive?.type==='mender')resolveMender(s,u);}}
function triggerDecoys(s,u){for(const b of structures(s,other(u.team)).filter(b=>b.kind==='decoy'&&buildingActive(s,b)&&!u.isGeneral&&dist(b.position,u.position)===1)){if(s.collectionRules&&SX.structureDecoy(s,b,u,structureOps(s))){if(!u.position)break;continue;}hit(s,b,u,structureMagnitude(b,'damage',2),false,{trap:true});event(s,'decoyTriggered',{unitId:b.id,targetId:u.id});destroyBuilding(s,b);if(!u.position)break;}}
function infrastructureCommand(s,a){const p=s.players[s.activeTeam],b=s.buildings?.[a.buildingId];assert(p.energy>=1,'Not enough energy');assert(b?.team===s.activeTeam,'Choose your building');if(a.type==='travel'){const u=s.units[a.actorId],exit=s.buildings?.[a.exitId];assert(u?.position&&u.team===b.team&&!u.isGeneral,'Choose an active friendly crew unit');assert(!frozen(s,u),'Frozen units cannot use tunnels or gates');assert(!rooted(s,u),'Rooted units cannot use tunnels or gates');assert(!carries(s,u),'Core carriers cannot use tunnels or gates');assert(u.basicMoveTurn!==s.globalTurn,'This unit already used its basic Move');assert(['tunnel','gate'].includes(b.kind)&&exit?.id!==b.id&&exit?.team===b.team&&exit.kind===b.kind,'Choose a paired entrance');assert(buildingActive(s,b)&&buildingActive(s,exit),'Both entrances must finish construction');if(s.collectionRules&&b.kind==='gate'&&(b.training||exit.training))assert(b.cardId===exit.cardId,'Evolved gates must use their own paired exit');assert(b.kind!=='gate'||powered(s,b)&&powered(s,exit),'Both phase gates need power');if(s.collectionRules)assert(CCX.movable(s,u)&&RX.mayMove(s,u)&&BX.mayWalk(s,u),'Cannot travel while standing guard');const guideTravel=s.collectionRules&&SX.structureGuide(s,b,exit,a.hex);const alternateTravel=s.collectionRules&&BX.altTravel(s,u,b,exit,a.hex,brambleOps(s),guideTravel);assert(dist(u.position,b.position)===1&&a.hex&&Number.isInteger(a.hex.q)&&Number.isInteger(a.hex.r)&&(alternateTravel||dist(a.hex,exit.position)===1||guideTravel)&&free(s,a.hex),'Choose a free exit hex and a crew member beside the entrance');if(s.bloomEscrows?.length&&BZ.voluntary(s,u,a.hex,finalBloomOps(s))){u.basicMoveTurn=s.globalTurn;p.energy--;return;}const old={...u.position};if(alternateTravel)BX.consumeAltTravel(s,u);if(guideTravel)SX.structureGuide(s,b,exit,a.hex,true);u.position={...a.hex};u.basicMoveTurn=s.globalTurn;if(s.collectionRules)CFO.travel(s,u,cfOps(s));if(s.collectionRules)BZ.recordMove(s,u,old);enterZones(s,u,old,{voluntary:true});if(u.position)rimeEnter(s,u,old);if(u.position){if(s.collectionRules&&!alternateTravel)BX.recordTunnelTrip(s,u,b,exit,a.hex,brambleOps(s));const printed=Math.max(b.kind==='gate'?structureMagnitude(b,'shield',1):0,CH[u.characterId].passive?.type==='safePassage'?passiveMagnitude(u,'shield'):0);const evolved=s.collectionRules&&SX.structureTravel(s,b,exit,u,old,printed,structureOps(s));pickup(s,u);if(!evolved&&!(s.collectionRules&&BX.onTravel(s,u,b,exit,old,printed,brambleOps(s)))&&printed)shield(s,u,printed,false);}checkExtraction(s);event(s,'travel',{unitId:u.id,entryId:b.id,exitId:exit.id});}
 else if(a.action==='fire'){assert(!(b.cfJam>=p.turnsStarted),'This paid gun is jammed');assert(buildingActive(s,b)&&['turret','cannon'].includes(b.kind),'Choose an active gun building');assert(powered(s,b),'Reconnect this building to a power source');assert(b.fireUsedTurn!==s.globalTurn,'This building already fired this turn');const t=entity(s,a.targetId);assert(t?.position&&t.team!==b.team&&!t.isGeneral&&dist(b.position,t.position)<=3&&((s.circuitParcels&&CF.gunSight(s,b,t,cfOps(s)))||a.dischargeAim?(!a.dischargeAim||b.dischargeAim?.turn===s.globalTurn&&los(s,b.dischargeAim.p,t.position)):(s.collectionRules?SX.structureSight(s,b,t,structureOps(s))||CCX.survey(s,b,t,cxOps(s)):los(s,b.position,t.position))),'Choose enemy crew or a building within 3; buildings cannot fire at generals');if(a.dischargeAim)delete b.dischargeAim;if(s.collectionRules)SX.beforeGunFire(s,b,structureOps(s));if(!s.buildings[b.id]){p.energy--;return;}if(!(s.collectionRules&&SX.structureShot(s,b,t,structureMagnitude(b,'damage',b.kind==='cannon'?3:2),structureOps(s))))hit(s,b,t,structureMagnitude(b,'damage',b.kind==='cannon'?3:2),false,{origin:{...b.position}});b.fireUsedTurn=s.globalTurn;event(s,'fire',{unitId:b.id,targetId:t.id});}
 else if(a.action==='repair'){const u=s.units[a.actorId];assert(p.faction==='robots'&&u?.position&&u.team===b.team&&!u.isGeneral&&dist(u.position,b.position)<=1,'A robot crew member must be beside the building');assert(!frozen(s,u),'Frozen crew cannot repair a building');assert(b.health<unitMaxHealth(b)&&b.repairUsedTurn!==s.globalTurn,'This building is full or already repaired this turn');const n=Math.min(2,unitMaxHealth(b)-b.health);b.health+=n;b.repairUsedTurn=s.globalTurn;event(s,'repairBuilding',{unitId:b.id,amount:n});}
 else if(a.action==='dismantle')destroyBuilding(s,b);else assert(false,'Unknown building action');p.energy--;}
function infrastructureActions(s,{mode=null,actorId=null,buildingId=null,withStates=false,includeCrewEvolutions=false}={},out=[]){enumerationWork('generate');if(s.players[s.activeTeam].energy<1)return out;const add=a=>{for(const cmd of [a,...(s.collectionRules&&includeCrewEvolutions?BX.candidates(s,a,cells(s)):[])]){enumerationWork('scan');try{const state=apply(s,cmd,{record:false});checkEnumerationStop();enumerationWork('scan');out.push(withStates?{action:cmd,state}:cmd);}catch(err){if(enumerationInterrupted(err))throw err;}}};for(const b of structures(s,s.activeTeam).filter(b=>(enumerationWork('scan'),!buildingId||b.id===buildingId))){enumerationWork('scan');if(!mode||mode==='fire')for(const t of combatants(s,other(b.team))){enumerationWork('scan');const fire={type:'structure',action:'fire',buildingId:b.id,actorId:b.id,targetId:t.id};add(fire);if(b.dischargeAim)add({...fire,dischargeAim:true});}if(!mode||mode==='repair')for(const u of alive(s,b.team).filter(u=>(enumerationWork('scan'),!actorId||u.id===actorId))){enumerationWork('scan');add({type:'structure',action:'repair',buildingId:b.id,actorId:u.id,targetId:b.id});}if(mode==='dismantle')add({type:'structure',action:'dismantle',buildingId:b.id,actorId:b.id,targetId:b.id});if((!mode||mode==='travel')&&['gate','tunnel'].includes(b.kind))for(const exit of structures(s,b.team).filter(v=>(enumerationWork('scan'),v.id!==b.id&&v.kind===b.kind))){enumerationWork('scan');for(const u of alive(s,b.team).filter(u=>(enumerationWork('scan'),(!actorId||u.id===actorId)&&dist(u.position,b.position)===1))){enumerationWork('scan');const options=dirs.map(d=>(enumerationWork('scan'),addHex(exit.position,d)));if(includeCrewEvolutions&&u.training?.hooks?.['brambleCrew.burrow.3.b']&&u.bramble?.tunnelEnds)for(const d of dirs){enumerationWork('scan');const h=addHex(b.position,d);if(!options.some(v=>(enumerationWork('scan'),eq(v,h))))options.push(h);}if(s.collectionRules)for(const f of s.structureFields||[]){enumerationWork('scan');if(SX.structureGuide(s,b,exit,f.pos))options.push(f.pos);}for(const hex of options){enumerationWork('scan');if(free(s,hex))add({type:'travel',buildingId:b.id,exitId:exit.id,actorId:u.id,hex});}}}}
 return out;}
const addHex=(a,b)=>({q:a.q+b.q,r:a.r+b.r});

// Runtime dispatch is kept in this pure module for the standalone build and bot worker.
function runTrainedMagnitude(before,s,cmd){
 const ci=s.cardInstances[cmd.cardId],a=s.units[cmd.actorId],tr=cmd.type==='general'?a?.training:ci?.training;if(!tr||!a?.position)return;
 const fid=cmd.type==='general'?a.characterId:ci.definitionId;
 const key=Object.keys(tr.stats).find(k=>k.startsWith('progression.')&&tr.stats[k]>0);if(!key)return;
 const t=s.units[cmd.targetId],prior=before.units[cmd.targetId],wasA=before.units[a.id],ev=s.events.slice(),of=(type,id)=>ev.some(e=>e.type===type&&(!id||e.unitId===id));
 const allies=alive(s,a.team).filter(v=>v.id!==a.id&&!v.isGeneral),crew=v=>v?.position&&!v.isGeneral&&!v.isBuilding;
 const changedCell=(v)=>v?.position&&before.units[v.id]?.position&&!eq(v.position,before.units[v.id].position);
 const strip=(v)=>{if(!crew(v)||v.team===a.team||v.shield<1)return false;v.shield--;event(s,'shieldRemoved',{sourceId:a.id,unitId:v.id,amount:1});return true;};
 const guard=(v)=>{if(crew(v)&&v.team===a.team)shield(s,v,1,false);};
 switch(key.slice(12)){
 case 'guardOnMarkedCast':if(s.familyVersion===1&&cmd.type==='play'&&fid==='family_'+a.characterId&&wasA?.mark)guard(a);break;
 case 'guardOnIsolatedMark':if(new Set(ev.filter(e=>e.type==='mark'&&s.units[e.unitId]?.team!==a.team).map(e=>e.unitId)).size===1)guard(a);break;
 case 'guardOnAllyCross':if(of('move',a.id)&&cmd.path?.slice(0,-1).some(p=>{const v=at(before,p);return crew(v)&&v.team===a.team&&v.id!==a.id;}))guard(a);break;
 case 'guardOnShortMove':{const max=CA[fid].effect.maxSteps||CA[fid].effect.ops?.find(o=>o.type==='move')?.amount;
  if(Array.isArray(cmd.path)&&cmd.path.length>=1&&cmd.path.length<max&&of('move',a.id)&&eq(a.position,cmd.path.at(-1))&&!carries(before,wasA)&&!carries(s,a)&&(fid!=='sig_pip_scamper'||allies.some(u=>dist(u.position,a.position)===1)))guard(a);break;}
 case 'guardOnSuccessfulPush':if(crew(t)&&t.team!==a.team&&changedCell(t)&&of('move',t.id))guard(a);break;
 case 'shieldOnAllySwap':if(crew(t)&&t.team===a.team&&changedCell(t)&&changedCell(a)){if(a.shield===t.shield){if(a.shield>0&&t.shield<3){a.shield--;guard(t);}}else guard(a.shield<t.shield?a:t);}break;
 case 'guardOnCompletedSwap':if(crew(t)&&changedCell(t)&&changedCell(a)){if(fid==='sig_maple_trade'&&t.team!==a.team&&dist(prior.position,wasA.position)===1)guard(a);else if(fid==='sig_nexus_fold'&&t.team===a.team&&t.health<unitMaxHealth(t))guard(t);}break;
 case 'stripOnMarkedTarget':if(prior?.mark&&of('mark',t?.id))strip(t);break;
 case 'guardOnVent':if(alive(before,other(a.team)).filter(v=>crew(v)&&of('move',v.id)&&changedCell(s.units[v.id])).length>=2)guard(a);break;
 case 'shieldOnCleanse':if(crew(t)&&of('cleanse',t.id)&&(prior?.mark&&!t.mark||prior?.root&&!t.root||(prior?.spores||0)>(t?.spores||0)||cold(before,prior)&&!cold(s,t)))guard(t);break;
 case 'stripOnRoot':if(crew(t)&&prior?.spores>0&&!rooted(before,prior)&&rooted(s,t)&&of('root',t.id))strip(t);break;
 case 'guardOnDoubleRefresh':if(crew(t)&&prior?.basicMoveTurn===s.globalTurn&&prior.basicJabTurn===s.globalTurn&&t.basicMoveTurn!==s.globalTurn&&t.basicJabTurn!==s.globalTurn)guard(t);break;
 case 'guardOnActualThaw':{const v=fid==='sig_drift_froststep'?a:t;if(crew(v)&&cold(before,before.units[v.id])&&of('thaw',v.id)&&!cold(s,v))guard(v);break;}
 case 'stripShieldOnCold':{const impacted=new Set(ev.filter(e=>['chill','freeze','damage'].includes(e.type)).map(e=>e.unitId));
  const candidates=(t?[t]:alive(s,other(a.team)).sort((x,y)=>x.id.localeCompare(y.id,'en'))).filter(v=>crew(v)&&v.team!==a.team&&impacted.has(v.id)&&cold(before,before.units[v.id])&&!warmed(before,before.units[v.id])&&v.shield>0);
  if(cmd.coldStripTargetId)assert(candidates.some(u=>u.id===cmd.coldStripTargetId),'Choose one already cold enemy affected by this cast');strip(candidates.find(u=>u.id===cmd.coldStripTargetId)||candidates[0]);break;}
 case 'stripOnSaturatedSpore':if(!['matriarch.1.b','matriarch.2.b'].includes(cmd.generalEvolution?.id)&&crew(t)&&prior?.spores>=3)strip(t);break;
 }
}
function runTrainingReactions(s,cmd){
 const signals=s.events.slice(),actor=s.units[cmd.actorId],ci=cmd.type==='play'?s.cardInstances[cmd.cardId]:null;
 const was=event=>signals.filter(e=>e.type===event);
 const casts=was('play'),damage=was('damage'),downs=was('ko'),starts=was('turn');
 const bindings=[];
 for(const u of [...alive(s),...structures(s)])for(const r of u.training?.hooks?.['battle.reaction']||[])bindings.push({u,r,card:false});
 if(ci&&casts.length&&actor?.position)for(const r of ci.training?.hooks?.['battle.reaction']||[])bindings.push({u:actor,r,card:true});
 for(const {u,r,card} of bindings){
  let found;if(card&&r.after!=='cast')continue;
  switch(r.after){
   case 'ownTurn':found=starts.find(e=>e.team===u.team);break;
   case 'cast':found=casts.find(e=>e.actorId===u.id);break;
   case 'move':found=was('move').find(e=>e.unitId===u.id);break;
   case 'basicHit':found=cmd.type==='basic'&&cmd.action==='jab'&&damage.find(e=>e.sourceId===u.id&&e.amount>0);break;
   case 'menderHeal':found=was('menderHeal').find(e=>e.sourceId===u.id);break;
   case 'destroyStructure':found=was('buildingDestroyed').find(e=>damage.some(hit=>hit.sourceId===u.id&&hit.unitId===e.unitId&&hit.amount>0));break;
   case 'ko':found=downs.find(e=>damage.some(hit=>hit.sourceId===u.id&&hit.unitId===e.unitId));break;
   case 'build':found=was('build').find(e=>e.actorId===u.id);break;
   case 'deploy':case 'freeze':case 'thaw':case 'fieldTriggered':found=was(r.after).find(e=>e.unitId===u.id);break;
   case 'healed':case 'shielded':found=was(r.after==='healed'?'heal':'shield').find(e=>e.unitId===u.id&&e.amount>0);break;
  }
  if(!found)continue;
  const ownerTurn=s.players[u.team].turnsStarted; if(r.limit==='ownerTurn'&&u.trainingUses?.[r.id]===ownerTurn)continue;
  const near=alive(s).filter(v=>!v.isGeneral&&v.id!==u.id&&dist(u.position,v.position)===1);
  const candidates=r.target==='self'?[u]:r.target==='recipient'?[entity(s,(r.after==='cast'?cmd.targetId:null)||found.unitId)]:r.target==='adjacentEnemy'?near.filter(v=>v.team!==u.team):
   r.target==='adjacentWoundedAlly'?near.filter(v=>v.team===u.team&&v.health<unitMaxHealth(v)).sort((a,b)=>unitMaxHealth(b)-b.health-(unitMaxHealth(a)-a.health)||a.id.localeCompare(b.id,'en')):
   r.target==='adjacentLowShieldAlly'?near.filter(v=>v.team===u.team&&v.shield<3).sort((a,b)=>a.shield-b.shield||a.id.localeCompare(b.id,'en')):[];
  const hostile=['mark','chill','spore'].includes(r.action);const v=candidates.find(x=>x?.position&&!x.isGeneral&&!x.isBuilding&&(hostile?x.team!==u.team:x.team===u.team));if(!v)continue;
  const at=s.events.length;switch(r.action){
   case 'heal':healUnit(s,v,r.amount);break;case 'shield':shield(s,v,r.amount,false);break;case 'mark':mark(s,v,u.team);break;
   case 'spore':infect(s,v,r.amount);break;case 'chill':chillUnit(s,v,r.amount);break;case 'thaw':if(cold(s,v))thawUnit(s,v);break;
   case 'readyMove':readyBasic(s,v,'step');break;case 'readyJab':readyBasic(s,v,'jab');break;
   case 'cleanse':if(v.mark||v.root||v.spores||cold(s,v)){v.mark=null;v.root=null;v.spores=0;if(cold(s,v))thawUnit(s,v);event(s,'cleanse',{unitId:v.id});}break;
  }
  if(s.events.length>at){if(r.limit==='ownerTurn')(u.trainingUses??={})[r.id]=ownerTurn;event(s,'evolutionTrigger',{evolutionId:r.id,actorId:u.id,unitId:v.id});}
 }
}

import {install as installUltimates, ULTIMATES, CHARGE_PER_TURN} from './ultimates.js';

// Retained family crew training. No calls from legacy rules.
const familyTraining={
 runner(r,u,from,steps){
  const s=r.s;
  if(!s.collectionRules||!u.training||r.c.type!=='basic'||r.c.action!=='step'||r.a!==u)return false;
  if(u.characterId==='pip')return BX.stepShield(s,u,from,r.c.path,1,brambleOps(s));
  return CCX.stepShield(s,u,from,r.c.path,steps,moveRange(s,u),1,cxOps(s))||passiveTrade(s,u,'runnerShield');
 },
 flank(r,d){
  const {source:u,target:t,ctx}=d;
  if(!r.s.collectionRules||!u.training)return 1;
  ctx.bramblePrintedFlank=1;
  return ctx.brambleAppliedFlank=BX.flank(r.s,u,t,1,ctx,brambleOps(r.s));
 },
 frost(r,u,t){
  return r.s.collectionRules&&u.training&&RX.frostTouch(r.s,u,t,1,rimeOps(r.s));
 },
 coldHit(r,d){
  const {source:u,target:t,ctx}=d;
  if(!r.s.collectionRules||!u.training)return 1;
  return RX.coldBonus(r.s,u,t,1,ctx,rimeOps(r.s));
 },
 infect(r,u,t){
  return r.s.collectionRules&&u.bloomOrder&&BL.infection(r.s,u,t,1,t.position,bloomOps(r.s));
 },
 blood(r,u,t,wound){
  if(r.s.collectionRules&&u.training)BC.blood(r.s,u,t,wound,t.position,bloomOps(r.s));
 },
 leech(r,u,t){
  return r.s.collectionRules&&u.bloomOrder&&BL.steal(r.s,u,t,1,bloomOps(r.s));
 },
 mycel(r,u){
  const s=r.s;
  if(!s.collectionRules||!(u.bloomOrder||u.bloomPlan))return false;
  const patients=alive(s,u.team).filter(v=>menderEligible(s,u,v)),ops=bloomOps(s);
  const used=BL.mend(s,u,patients,ops)||BC.mend(s,u,ops);
  if(u.bloomOrder&&s.globalTurn>=u.bloomOrder.turn+2)delete u.bloomOrder;
  return used;
 }
};
const mantlePorts={...M,familyTraining,draw:drawOne,definition:u=>CH[u.characterId],card:c=>CA[c.definitionId],alive,structures,loss:loseLastHealth,active:buildingActive,offBoard,other,dist,eq,add,dirs,key,at,free,blocked,cells,side,los,paths,move,force,swap,rooted,frozen,warmed,carries,cold,circuit,powered,max:unitMaxHealth,ready:readyBasic,heal:healUnit,shield,mark,root:rootUnit,thaw:thawUnit,chill:chillUnit,infect,hit,enter:enterZones,rimeEnter,pickup,check:checkExtraction,event,jabPower,jabRange,speed};
const Ultimate=installUltimates({apply:coreApply,createMatch:coreCreateMatch,invariants:coreInvariants,isAssault,alive,general,other,dist,eq,cells,free,frozen,chillUnit,force,hit,shield,readyBasic,canReadyBasic});
export function apply(state,command,options){
 if(oldMatch(state)||previousFamilyMatch(state))return withMatchRules(state,()=>apply(state,command,options));
 assert(state.familyVersion===C.familyVersion,'Unsupported match version');
 return Ultimate.apply(state,command,options);
}
export function createMatch(options={}){
 const v=options.familyVersion;
 assert(v===undefined||v===0||v===1&&C.familyVersion===1&&options.objective==='assault','Unsupported family match');
 if(C.familyVersion===1&&(v===0||options.objective!=='assault'))return withLegacy(()=>Ultimate.createMatch(options));
 return Ultimate.createMatch(options);
}
export function invariants(state){
 assert(state.turnRulesVersion===undefined||state.turnRulesVersion===2,'Unsupported turn rules');
 if(oldMatch(state)||previousFamilyMatch(state))return withMatchRules(state,()=>invariants(state));
 assert(state.familyVersion===C.familyVersion,'Unsupported match version');
 return Ultimate.invariants(state);
}
export const {ultimateTargets,ultimateHexes,ultimateResisting,ultimateWarning,activeUltimate}=Ultimate;
export {ULTIMATES, CHARGE_PER_TURN};
