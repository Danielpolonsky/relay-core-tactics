import test from 'node:test';
import assert from 'node:assert/strict';
import content from '../dist/content.json' with {type:'json'};
import design from '../dist/campaign/catalog.private.json' with {type:'json'};
import evidence from '../private-progression/verified-strict-partial.json' with {type:'json'};
import familyEvidence from '../server/family-evidence.json' with {type:'json'};
import ledger from '../private-progression/strict-gap-report.json' with {type:'json'};
import {getRarity} from '../dist/rarity.js';
import {compileRelease} from '../dist/progression/release.js';
import {hasCombatReceipt} from '../dist/progression/evidence.js';
import {COLLECTION_RULES_PROTOCOL} from '../dist/engine.js';
test('Strict ledger matches exact source definitions and release compile honestly counts missing cases',()=>{
 const missing=[];
 const known=new Set();
 for(const row of design.rows)for(const m of row.milestones)for(const e of m.choices){known.add(e.id);if(!hasCombatReceipt(evidence,row,m,e,design.rules.id,COLLECTION_RULES_PROTOCOL))missing.push(e.id);}
 assert.equal(known.size,ledger.required);assert.deepEqual(missing,ledger.missing.map(e=>e.id));assert.equal(known.size-missing.length,ledger.totalVerified);assert.equal(Object.keys(evidence.cases).length,ledger.totalVerified);
 const rarities=Object.fromEntries(design.rows.map(r=>[r.id,getRarity(r.kind==='spell'?'card':'unit',r.id)])),config={content,rows:design.rows,rules:design.rules,rarities,evidence,familyEvidence};
 if(missing.length)assert.throws(()=>compileRelease(config),new RegExp('Missing independently exercised combat cases: '+missing.length+'; first '+missing[0].replaceAll('.','\\.')));
 else {
  assert.equal(compileRelease(config).releaseChecked,true);
  const first=[...known][0],partial={...evidence,cases:{...evidence.cases}};delete partial.cases[first];
  assert.throws(()=>compileRelease({...config,evidence:partial}),/Missing independently exercised combat cases: 1;/);
 }
});
