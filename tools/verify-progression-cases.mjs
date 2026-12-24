// node tools/verify-progression-cases.mjs ./tests/my-reviewed-cases.mjs > evidence.json
// Cases deliberately use hand-reviewed board fixtures; a generated 'log emitted' is not gameplay evidence.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {EVIDENCE_VERSION,choiceDefinition} from '../dist/progression/evidence.js';
const fields=new Set(['position','health','shield','spores','mark','root','chill','frozen','warm','power','basicMoveTurn','basicJabTurn','readyAtOwnerTurn','menderSocket','menderNominee','triagePatient','nightShift','score','energy','carriedBy','carrierId','mode','winner','phase','remaining','cardIds','drawPile','hand','discardPile','zone','unit']);
function sample(s,{pool,id,field}){assert.ok(fields.has(field),'Sample a board resource, not event or selection metadata.');assert.ok(['units','buildings','general','players','core','match','zones'].includes(pool));let c;
 if(pool==='match')c=s;else if(pool==='core')c=s.core;else if(pool==='zones')c=s.zones?.find(z=>z.id===id);else if(pool==='general')c=Object.values(s.units).find(v=>v.team===id&&v.isGeneral);else c=s[pool][id];return c?.[field]??null;}
function runScenario(E,entry,enabled,spot){const init=entry.create(enabled),saved=JSON.stringify(init),state=JSON.parse(saved);E.invariants(state);
 const actions=typeof spot.commands==='function'?spot.commands(state,enabled):spot.commands;assert.ok(Array.isArray(actions)&&actions.length,'At least one gameplay order per test.');
 const left=[],right=[];let a=state,b=JSON.parse(saved);for(const cmd of actions){const previous=JSON.stringify(a);a=E.apply(a,structuredClone(cmd));b=E.apply(JSON.parse(JSON.stringify(b)),structuredClone(cmd));assert.deepEqual(a,b,'JSON restore replay diverged');assert.equal(previous===JSON.stringify(a),false,'Command did nothing');E.invariants(a);left.push(spot.probes.map(p=>sample(a,p)));right.push(spot.probes.map(p=>sample(b,p)));}
 assert.deepEqual(left,right);assert.equal(JSON.stringify(init),saved,'Fixture was mutated');return left.at(-1);}
export function verifyProgressionCases({engine,rows,rulesId,cases,all=true}){const evidence={version:EVIDENCE_VERSION,engineProtocol:engine.COLLECTION_RULES_PROTOCOL,rulesId,cases:{}};
 const by=new Map(rows.flatMap(row=>(row.milestones||[]).flatMap(m=>m.choices.map(choice=>[choice.id,{row,m,choice}]))));
 for(const fixture of cases){const found=by.get(fixture.id);assert.ok(found&&!evidence.cases[fixture.id],'Unknown or duplicate case '+fixture.id);
  for(const [name,needsDiff] of [['positive',true],['negative',false]]){const t=fixture[name];assert.ok(t&&t.probes?.length>0,'Missing evidence for '+fixture.id+' '+name);
   assert.ok(Array.isArray(t.active)&&Array.isArray(t.control)&&t.active.length===t.probes.length&&t.control.length===t.probes.length,'Expected probe counts differ');
   const active=runScenario(engine,fixture,true,t),control=runScenario(engine,fixture,false,t);
   assert.deepEqual(active,t.active,fixture.id+' enabled '+name);assert.deepEqual(control,t.control,fixture.id+' control '+name);
   if(needsDiff)assert.notDeepEqual(active,control,'No causal board-state difference');else assert.deepEqual(active,control,'Unexpected trigger');}
  const {row,m,choice}=found;evidence.cases[fixture.id]={cardId:row.id,definition:choiceDefinition(row,m,choice),positive:true,negative:true,replay:true,invariants:true};}
 if(all)assert.equal(Object.keys(evidence.cases).length,by.size,'Unproven evolutions remain');return evidence;}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const spec=(await import(pathToFileURL(resolve(process.argv[2])).href)).default;process.stdout.write(JSON.stringify(verifyProgressionCases(spec))+'\n');}
