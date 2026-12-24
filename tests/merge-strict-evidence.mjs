import fs from 'node:fs';
import assert from 'node:assert/strict';
import {choiceDefinition,hasCombatReceipt} from '../dist/progression/evidence.js';
const stage=JSON.parse(fs.readFileSync('private-progression/strict-stage.json','utf8'));
const defs=new Map(stage.rows.flatMap(row=>row.milestones.flatMap(m=>m.choices.map(e=>[e.id,{row,m,e}]))));
const actual=JSON.parse(fs.readFileSync('dist/campaign/catalog.private.json','utf8'));
const live=new Map(actual.rows.flatMap(row=>row.milestones.flatMap(m=>m.choices.map(e=>[e.id,choiceDefinition(row,m,e)]))));
assert.equal(stage.rules.id,actual.rules.id,'Stage rule ID differs from current source catalog');
assert.equal(defs.size,live.size,'Stage branch count differs from current source catalog');
for(const [id,{row,m,e}] of defs)assert.equal(choiceDefinition(row,m,e),live.get(id),'Stale staged definition: '+id);

const folder='private-progression/';
const files=fs.readdirSync(folder).filter(n=>/^strict-.+-receipts\.json$/.test(n));
const evidence={version:1,engineProtocol:1,rulesId:stage.rules.id,cases:{}};
function append(file,target){const doc=JSON.parse(fs.readFileSync(file,'utf8'));
assert.equal(doc.version,target.version);assert.equal(doc.engineProtocol,target.engineProtocol);assert.equal(doc.rulesId,target.rulesId);
for(const [id,r] of Object.entries(doc.cases)){assert.ok(!target.cases[id],'duplicate '+id);const {row,m,e}=defs.get(id);assert.ok(hasCombatReceipt(doc,row,m,e,target.rulesId,target.engineProtocol),'invalid '+id);target.cases[id]=r;}}
for(const f of files)append(folder+f,evidence);
fs.writeFileSync(folder+'partial-strict-evidence.json',JSON.stringify(evidence,null,2));
const overall=structuredClone(evidence);
append(folder+'final-circuit-combat-receipts.json',overall);
fs.writeFileSync(folder+'verified-strict-partial.json',JSON.stringify(overall,null,2));
const gap={rulesId:overall.rulesId,required:defs.size,ourVerified:Object.keys(evidence.cases).length,circuitVerified:Object.keys(overall.cases).length-Object.keys(evidence.cases).length,totalVerified:Object.keys(overall.cases).length,missing:[],byHook:{},byKind:{},sources:files};
for(const [id,{row,m,e}] of defs){const ok=!!overall.cases[id],h=e.hook.split('.')[0];for(const [obj,key] of [[gap.byHook,h],[gap.byKind,row.kind]]){obj[key]??={required:0,verified:0,missing:0};obj[key].required++;obj[key][ok?'verified':'missing']++;}if(!ok)gap.missing.push({id,cardId:row.id,kind:row.kind,hook:e.hook,level:m.level,summary:e.summary});}
fs.writeFileSync(folder+'strict-gap-report.json',JSON.stringify(gap,null,2));
console.log(JSON.stringify({...gap,missing:gap.missing.length},null,2));
