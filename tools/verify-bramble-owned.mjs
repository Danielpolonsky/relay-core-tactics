// Recreate the private tranche manifest only from a freshly green combat + gate run.
// Usage: node tools/verify-bramble-owned.mjs design-v3.2.json linked-gates.json
import fs from 'node:fs';import assert from 'node:assert/strict';import {spawnSync} from 'node:child_process';
import {bindings} from '../dist/progression/bramble-owned.js';import C from '../dist/content.json' with {type:'json'};import {normalizeDesign} from '../dist/progression/design-source.js';import {compileStagingCatalog} from '../dist/progression/release.js';import {STAGING_RULES} from '../dist/progression/tuning.js';import {getRarity} from '../dist/rarity.js';import {COLLECTION_RULES_PROTOCOL} from '../dist/engine.js';import {choiceDefinition} from '../dist/progression/evidence.js';
const read=p=>JSON.parse(fs.readFileSync(p));const [d,g]=process.argv.slice(2).map(read);assert.equal(d.schema,'relay.progression.design/v3.2');const rows=normalizeDesign(d,C,undefined,{gates:g.gates});const ids=Object.keys(bindings).sort();assert.equal(ids.length,69);
const raw=spawnSync(process.execPath,['--test','--test-reporter=tap','tests/progression-bramble-owned.test.mjs','tests/progression-bramble-owned-gates.test.mjs'],{encoding:'utf8',maxBuffer:8000000});if(raw.status!==0)throw Error(raw.stdout+raw.stderr);
const out={version:1,engineProtocol:COLLECTION_RULES_PROTOCOL,rulesId:STAGING_RULES.id,cases:{},acceptedChoices:ids};let linked=0;
const cats=compileStagingCatalog({content:C,rows,rules:STAGING_RULES,acceptedChoices:ids,rarities:Object.fromEntries(rows.map(r=>[r.id,getRarity(r.kind==='spell'?'card':'unit',r.id)]))});assert.equal(cats.stageReport.enabled.length,ids.length);
for(const row of rows)for(const ms of row.milestones)for(const ch of ms.choices)if(bindings[ch.id]){
 for(const name of [ch.id+' paid cast,',ch.id+' | real own/paired ordinal'])assert(raw.stdout.split('\n').some(line=>/^ok [0-9]+ /.test(line)&&line.includes(name)),name);
 if(ch.requires.length)linked++;out.cases[ch.id]={cardId:row.id,definition:choiceDefinition(row,ms,ch),positive:true,negative:true,replay:true,invariants:true,gate:true};}
assert.equal(Object.keys(out.cases).length,ids.length);out.counts={choices:ids.length,linked};console.log(JSON.stringify(out,null,2));

