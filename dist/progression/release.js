import {mantleBindings} from './implemented.js';
import {bindings as brambleCommonBindings} from './bramble-common.js';
import {bindings as brambleOrderBindings} from './bramble-orders.js';
import {bindings as bownBindings} from './bramble-owned.js';
import {bindings as rimeSignatureBindings} from './rime-signatures.js';
import {fieldBindings as rimeFieldBindings} from './rime-fields.js';
import {bloomSpellBindings} from './bloom-spells-final.js';
import {bloomCompleteDeltas} from './bloom-crew-complete.js';
import {supplyBindings} from './bramble-supplies.js';
import {circuitBindings} from './circuit-crew.js';
import {circuitAreaBindings} from './circuit-area.js';
import {railBindings} from './rail-spells.js';
import {circuitFinalBindings} from './circuit-final.js';
import {circuitSupportBindings} from './circuit-support.js';
import {restraintBindings} from './bloom-restraints.js';
import {rimeBindings} from './rime-crew.js';
import {burstBindings} from './bloom-burst.js';
import {bloomFactionBindings} from './bloom-faction.js';
import {shoveBindings,markBindings} from './sight-posts.js';
import {purgeBindings} from './purge.js';
import {crossBindings} from './crossfire.js';
import {empBindings} from './emp-orders.js';
import {swapBindings} from './swap-orders.js';
import {brambleBindings} from './bramble-crew.js';
import {repairBindings} from './field-repair.js';
import {overloadBindings} from './overload.js';
import {generalChoices} from './generals.js';
import {bloomDeltas} from './bloom-crew.js';
import {formationBindings} from './formation.js';
// This list is the engine capability contract, not an invitation to display unimplemented design rows as live.
// Progression import reads every ID in the actual roster, including building records that project another card.
import {compileCatalog,getPath,MILESTONES} from './catalog.js';
import {structureDeltas} from './structures.js';
import {PASSIVE_SPEC} from './passive-bindings.js';
import {OP_SPEC} from './operation-bindings.js';
import {hasCombatReceipt} from './evidence.js';
import {COLLECTION_RULES_PROTOCOL} from '../engine.js';
import {PASSIVE_BASE,STRUCTURE_BASE,supportedGate} from './numbers.js';
import {validateReaction} from './reactions.js';
// Preserve the original Moonlit Garden room IDs alongside the live ladder.
export const ARENA_CAPS=Object.freeze({'moonlit-garden':5,'lily-pool':4,'mushroom-grotto':6,'tool-shed':10,'old-oak':15,'beacon-sound':15});
export const ENGINE_HOOKS=Object.freeze([...Object.values(mantleBindings).map(x=>x.hook),...Object.values(brambleCommonBindings).map(x=>x.hook),...Object.values(brambleOrderBindings).map(x=>x.hook),...Object.values(bownBindings).map(x=>x.hook),...Object.values(rimeSignatureBindings).map(x=>x.hook),...Object.values(rimeFieldBindings).map(x=>x.hook),...Object.values(bloomSpellBindings).map(x=>x.hook),...Object.values(bloomCompleteDeltas).map(x=>x.hook),...Object.values(supplyBindings).map(x=>x.hook),...Object.values(circuitBindings).map(x=>x.hook),...Object.values(circuitAreaBindings).map(x=>x.hook),...Object.values(railBindings).map(x=>x.hook),...Object.values(circuitFinalBindings).map(x=>x.hook),...Object.values(circuitSupportBindings).map(x=>x.hook),...Object.values(restraintBindings).map(x=>x.hook),...Object.values(rimeBindings).map(x=>x.hook),...Object.values(burstBindings).map(x=>x.hook),...Object.values(bloomFactionBindings).map(x=>x.hook),...Object.values(shoveBindings).map(x=>x.hook),...Object.values(markBindings).map(x=>x.hook),...Object.values(purgeBindings).map(x=>x.hook),...Object.values(crossBindings).map(x=>x.hook),...Object.values(empBindings).map(x=>x.hook),...Object.values(swapBindings).map(x=>x.hook),...Object.values(brambleBindings).map(x=>x.hook),...Object.values(repairBindings).map(x=>x.hook),...Object.values(overloadBindings).map(x=>x.hook),...Object.values(generalChoices).map(x=>x.hook),'patch.fieldMedic','patch.triage','patch.menderTriageTarget','patch.reserveMenderOnMove','patch.longLead','patch.nightShift','heal.splitBudget','heal.pressureGuard','heal.returnVisit','heal.evacuate','battle.reaction','spell.operation','dash.crossCrew','dash.leaveShield','dash.shareStep','dash.shedMark','dash.departureHandoff','dash.followThrough','ram.rubbleAdvance','crew.passiveTrade',...Object.values(bloomDeltas).map(x=>x.hook),...Object.values(formationBindings).map(x=>x.hook),...Object.values(structureDeltas).map(s=>s.hook)]);
const simpleStats={
 siphon:['shieldSteal','damage'],heal:['amount','fullHealthShield','shield'],shield_self:['amount','formationBonus'],intercept:['shield'],
 link_line:['shieldEach'],reel_in:['friendlyShield'],mark_many:['stripShield'],pulse:['damage','secondaryDamage'],scatterburst:['centerDamage','neighborDamage'],
 primer:['damage'],ricochet:['damage','secondaryDamage'],consume_signal:['damage'],snatch:['pickupShield'],grapple:['fullPullDamage'],repulsor:['damage'],
 lunge:['damage'],backstep:['damage','retreatShield'],damage:['damage','flankBonus','markedDamage'],cleanse:['shield','markedBonus'],emp:['stripShield']};
const numericOps=new Set(['shield','heal','healWounded','hit','spore','chill','areaChill','spreadChill','shatter','power','teamHeal','teamShield','teamPower','proliferate','spread','adjacentSpores','symbioticShield','splash','sporeBounce','drain','detonate','areaHit','stealShield','zone']);
function supported(def,kind,path){
 if(supportedGate(def.id,path))return true;
 if(kind==='crew'||kind==='general'){if(['maxHealth','basicAttack'].includes(path))return true;if(kind==='crew'&&path.startsWith('passive.')&&PASSIVE_BASE[def.passive?.type]?.[path.split('.')[1]]!==undefined)return true;}
 if(kind==='spell'&&path==='building.maxHealth'&&def.effect?.handler==='build')return true;
 const block=kind==='general'?'ability':'effect',p=path.split('.');
 if(p[0]===block&&p[1]==='ops'&&/^\d+$/.test(p[2])&&p.length===4){
  const op=def[block]?.ops?.[+p[2]];return !!op&&numericOps.has(op.type)&&['amount','perConsumed','perSpore','ifSpored','ifChilled','ifFrozen','chilledBonus','frozenBonus','maxAmount','maxDamage','maxHeal'].includes(p[3])&&typeof op[p[3]]==='number';}
 return kind==='spell'&&p.length===2&&p[0]==='effect'&&(simpleStats[def.effect?.handler]||[]).includes(p[1])&&typeof getPath(def,path)==='number';
}
function capabilityIssues(row,source,content){
 const findings=[];for(const g of row.grows||[])if(!supported(source.d,source.kind,g.path)&&!(g.path.startsWith('building.')&&source.d.effect?.handler==='build'&&STRUCTURE_BASE[content.buildings.find(b=>b.id===source.d.effect.buildingId)?.kind]?.[g.path.split('.')[1]]!==undefined))findings.push('Missing numeric resolver: '+g.path);
 const groups=row.milestones||[];if(row.collectible!==false&&(groups.length!==3||groups.some(m=>m.choices?.length!==2)))findings.push('Missing one or more two-way milestones');
 for(const m of groups)for(const e of m.choices||[]){
  if(!ENGINE_HOOKS.includes(e.hook))findings.push('Missing mechanic: '+e.id+' ('+e.hook+')');
  else if(e.hook.startsWith('mantle.')&&(mantleBindings[e.id]?.hook!==e.hook||row.id!==e.id.split('.')[0]||(source.d.passive?.type||source.d.effect?.handler)!=='mantle'))findings.push('Invalid Mantle assignment '+e.id);
  else if(e.hook.startsWith('bloomSpell.')&&(source.kind!=='spell'||source.d.faction!=='aliens'||row.id!==e.id.split('.')[0]||bloomSpellBindings[e.id]?.hook!==e.hook))findings.push('Invalid Bloom spell alternative '+e.id);
  else if(e.hook.startsWith('circuitCrew.')&&(!circuitBindings[e.id]||circuitBindings[e.id].hook!==e.hook||source.kind!=='crew'||source.d.faction!=='robots'||e.id.split('.')[0]!==row.id))findings.push('Invalid Circuit crew alternative '+e.id);
  else if(e.hook.startsWith('rimeSig.')&&(rimeSignatureBindings[e.id]?.hook!==e.hook||source.kind!=='spell'||source.d.kind!=='signature'||source.d.faction!=='frost'||e.id.split('.')[0]!==row.id))findings.push('Invalid Rime signature '+e.id);
  else if(e.hook.startsWith('rimeField.')&&(rimeFieldBindings[e.id]?.hook!==e.hook||source.kind!=='spell'||source.d.actor!=='anyFriendly'||source.d.faction!=='frost'||e.id.split('.')[0]!==row.id))findings.push('Invalid Rime field '+e.id);
  else if(e.hook.startsWith('rimeCrew.')&&(!rimeBindings[e.id]||rimeBindings[e.id].hook!==e.hook||source.kind!=='crew'||source.d.faction!=='frost'||e.id.split('.')[0]!==row.id))findings.push('Invalid Rime crew alternative '+e.id);
  else if(e.hook.startsWith('brambleCrew.')&&(!brambleBindings[e.id]||brambleBindings[e.id].hook!==e.hook||source.kind!=='crew'||source.d.faction!=='squirrels'||e.id.split('.')[0]!==row.id))findings.push('Invalid Bramble crew alternative '+e.id);
  else if(e.hook.startsWith('royal.')&&(!generalChoices[e.id]||generalChoices[e.id].hook!==e.hook||source.kind!=='general'||e.id.split('.')[0]!==row.id))findings.push('Royal order must match the original general and milestone: '+e.id);
  else if(bloomCompleteDeltas[e.id]||bloomDeltas[e.id]){if(e.hook!==(bloomCompleteDeltas[e.id]||bloomDeltas[e.id]).hook||source.kind!=='crew'||source.d.faction!=='aliens'||row.id!==e.id.split('.')[0])findings.push('Invalid Bloom crew assignment '+e.id);}
  else if(e.hook.startsWith('bespoke.')&&(!structureDeltas[e.id]||structureDeltas[e.id].hook!==e.hook||source.d.effect?.buildingId!==structureDeltas[e.id].constructionId))findings.push('Invalid construction mechanic for '+e.id);
  else if(e.hook.startsWith('emp.')&&(row.id!=='cmd_jam'||empBindings[e.id]?.hook!==e.hook))findings.push('Invalid cmd_jam option '+e.id);
  else if(e.hook.startsWith('cross.')&&(row.id!=='cmd_strike'||crossBindings[e.id]?.hook!==e.hook))findings.push('Invalid cmd_strike option '+e.id);
  else if(e.hook.startsWith('purge.')&&(row.id!=='cmd_cleanse'||purgeBindings[e.id]?.hook!==e.hook))findings.push('Invalid cmd_cleanse option '+e.id);
  else if(e.hook.startsWith('shove.')&&(row.id!=='cmd_shove'||shoveBindings[e.id]?.hook!==e.hook))findings.push('Invalid Shove option '+e.id);
  else if(e.hook.startsWith('scramble.')&&(row.id!=='cmd_mark'||markBindings[e.id]?.hook!==e.hook))findings.push('Invalid cmd_mark option '+e.id);
  else if(e.hook.startsWith('colonySpell.')&&(!e.hook.startsWith('colonySpell.'+row.id+'.')||bloomFactionBindings[e.id]?.hook!==e.hook))findings.push('Invalid fac_seed option '+e.id);
  else if(e.hook.startsWith('bloomBurst.')&&(!e.hook.startsWith('bloomBurst.'+row.id+'.')||burstBindings[e.id]?.hook!==e.hook))findings.push('Invalid fac_bloom option '+e.id);
  else if(e.hook.startsWith('bloomField.')&&(!e.hook.startsWith('bloomField.'+row.id+'.')||restraintBindings[e.id]?.hook!==e.hook))findings.push('Invalid fac_miasma option '+e.id);
  else if(e.hook.startsWith('circuitSupport.')&&(!e.hook.startsWith('circuitSupport.'+row.id+'.')||circuitSupportBindings[e.id]?.hook!==e.hook))findings.push('Invalid fac_grid option '+e.id);
  else if(e.hook.startsWith('rail.')&&(row.id!=='fac_rail'||railBindings[e.id]?.hook!==e.hook))findings.push('Invalid fac_rail option '+e.id);
  else if(e.hook.startsWith('circuitArea.')&&(!e.hook.startsWith('circuitArea.'+row.id+'.')||circuitAreaBindings[e.id]?.hook!==e.hook))findings.push('Invalid fac_vent option '+e.id);
  else if(e.hook.startsWith('brambleCommon.')&&(!e.hook.startsWith('brambleCommon.'+row.id+'.')||brambleCommonBindings[e.id]?.hook!==e.hook))findings.push('Invalid Bramble common spell '+e.id);
  else if(e.hook.startsWith('brambleOrder.')&&(!e.hook.startsWith('brambleOrder.'+row.id+'.')||brambleOrderBindings[e.id]?.hook!==e.hook))findings.push('Invalid Bramble program '+e.id);
  else if(e.hook.startsWith('brambleOwned.')&&(!e.hook.startsWith('brambleOwned.'+row.id+'.')||bownBindings[e.id]?.hook!==e.hook||source.d.actor==='anyFriendly'))findings.push('Invalid owned Bramble signature '+e.id);
  else if(e.hook.startsWith('brambleSupply.')&&(!e.hook.startsWith('brambleSupply.'+row.id+'.')||supplyBindings[e.id]?.hook!==e.hook))findings.push('Invalid fac_forage option '+e.id);
  else if(e.hook.startsWith('swap.')&&(row.id!=='cmd_swap'||swapBindings[e.id]?.hook!==e.hook))findings.push('Invalid allied Swap option '+e.id);
  else if(e.hook.startsWith('repair.')&&(row.id!=='cmd_repair'||repairBindings[e.id]?.hook!==e.hook))findings.push('Invalid Field Repair alternative '+e.id);
  else if(e.hook.startsWith('overload.')&&(row.id!=='cmd_bolt'||overloadBindings[e.id]?.hook!==e.hook))findings.push('Invalid Overload alternative '+e.id);
  else if(e.hook.startsWith('formation.')&&(row.id!=='cmd_guard'||formationBindings[e.id]?.hook!==e.hook))findings.push('Invalid Formation alternative '+e.id);
  else if(e.hook.startsWith('dash.')&&row.id!=='cmd_dash'||e.hook==='ram.rubbleAdvance'&&row.id!=='ram')findings.push('Movement operation requires its original card: '+e.id);
  else if(e.hook==='crew.passiveTrade'&&(!PASSIVE_SPEC[e.id]||JSON.stringify(e.params)!==JSON.stringify(PASSIVE_SPEC[e.id])||source.d.passive?.type!==e.params.sourcePassive))findings.push('Unverified printed passive contract: '+e.id);
  else if(e.hook==='spell.operation'&&(!OP_SPEC[e.id]||JSON.stringify(e.params)!==JSON.stringify(OP_SPEC[e.id])||!e.params.indices.every((idx,j)=>e.params.types[j]===source.d.effect?.ops?.[idx]?.type)))findings.push('Invalid or unsupported operation binding: '+e.id);
  else if(e.hook.startsWith('heal.')&&source.d.effect?.handler!=='heal')findings.push('Heal operations need a printed heal: '+e.id);
  else if(e.hook.startsWith('patch.')&&e.hook!=='patch.triage'&&row.id!=='patch'||e.hook==='patch.triage'&&row.id!=='sig_patch_up')findings.push('Hook does not apply to this card: '+e.id);
  else if(e.hook==='battle.reaction')try{validateReaction(e.params);
   if(source.kind==='spell'&&source.d.effect?.handler!=='build'&&e.params.after!=='cast')findings.push('Spell reaction requires actual cast: '+e.id);
   if(e.params.after==='menderHeal'&&source.d.passive?.type!=='mender')findings.push('Mender event has no emitter: '+e.id);
  }catch(err){findings.push(e.id+': '+err.message);}
 }
 return findings;
}
export function reviewReadiness({content,rows}){
 const byId=new Map((rows||[]).map(r=>[r.id,r])),out=[];
 for(const [kind,records] of [['crew',content.characters],['spell',content.cards],['building',content.buildings],['general',content.generals]])for(const d of records){
  const row=byId.get(d.id);const issues=row?capabilityIssues(row,{kind,d},content):['No design row'];
  out.push({id:d.id,kind,name:d.name,state:issues.length?'planned':row.collectible===false?'reference':'implemented',issues});}
 return out;
}
import {legacyContent} from '../family/catalog.js';
import {familyCatalog} from './family-economy.js';
import {validateFamilyProof} from './family-proof.js';
import {familyProofPin} from './family-proof-pin.js';
export function compileRelease(input){
 if(input.content?.familyVersion===1){
  const content=input.content,base=compileRelease({...input,content:legacyContent(content)});
  const family=familyCatalog({base,content});
  validateFamilyProof(family,base,input.familyEvidence,familyProofPin,COLLECTION_RULES_PROTOCOL,new Set(ENGINE_HOOKS));
  family.releaseChecked=true;
  return family;
 }
 const audit=reviewReadiness(input),blocked=audit.filter(r=>r.state==='planned');if(blocked.length)throw Error('Progression release blocked: '+blocked.length+' unfinished entries; first '+blocked[0].id+': '+blocked[0].issues[0]);const c=compileCatalog({...input,allowedHooks:new Set(ENGINE_HOOKS),full:true});
 const unproven=[];for(const row of input.rows)for(const m of row.milestones||[])for(const e of m.choices)if(!hasCombatReceipt(input.evidence,row,m,e,c.rules.id,COLLECTION_RULES_PROTOCOL))unproven.push(e.id);
 if(unproven.length)throw Error('Missing independently exercised combat cases: '+unproven.length+'; first '+unproven[0]);c.releaseChecked=true;return c;}

// Private game staging: keep the complete authored roadmap visible and retain saved research;
// unavailable effects can never be selected or dispatched. Release still uses stricter receipts for ALL choices.
export function compileStagingCatalog({content,rows,rules,rarities,acceptedChoices}){
 if(content?.familyVersion===1){
  const base=compileStagingCatalog({content:legacyContent(content),rows,rules,rarities,acceptedChoices});
  return familyCatalog({base,content});
 }
 if(!Array.isArray(acceptedChoices))throw Error('Staging requires an explicit exercised-choice list');const allow=new Set(acceptedChoices);
 const missing=[],accepted=[];const viewRows=rows.map(row=>({...row,milestones:row.milestones.map(m=>({...m,choices:m.choices.map(e=>{
  if(allow.has(e.id)&&ENGINE_HOOKS.includes(e.hook)){const src=(row.kind==='general'?content.generals:row.kind==='crew'?content.characters:content.cards).find(d=>d.id===row.id);
   const issue=capabilityIssues({...row,milestones:[{choices:[e,e]},{choices:[e,e]},{choices:[e,e]}]},{kind:row.kind,d:src},content);if(issue.length)throw Error('Invalid staging choice '+e.id+': '+issue[0]);accepted.push(e.id);return e;}
  missing.push(e.id);return {...e,disabled:true,plannedHook:e.hook,hook:'staging.unavailable',params:{}};
 })}))}));
 if([...allow].some(k=>!accepted.includes(k)))throw Error('Requested an unimplemented or unknown staging choice');
 const c=compileCatalog({content,rows:viewRows,rules,rarities,allowedHooks:new Set([...ENGINE_HOOKS,'staging.unavailable'])});c.stageReport={enabled:accepted,disabled:missing};return c;
}
