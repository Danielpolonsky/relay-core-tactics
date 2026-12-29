import {legacyContent} from '../dist/family/catalog.js';
// Assemble staging only from explicitly exercised branches. A binding entry alone does NOT grant acceptance.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {normalizeDesign} from '../dist/progression/design-source.js';
import {compileStagingCatalog,reviewReadiness} from '../dist/progression/release.js';
import {STAGING_RULES as rules} from '../dist/progression/tuning.js';
import {getRarity} from '../dist/rarity.js';
const dir=new URL('../private-progression/',import.meta.url),read=n=>JSON.parse(fs.readFileSync(new URL(n,dir)));
export function stage(){
 const content=legacyContent(read('../dist/content.json')), design=read('design-v3.2.json'),gates=read('paired-gates.json'),baseline=read('verified-baseline-630.json'),tranches=read('verified-tranches.json');
 const acceptedChoices=[...baseline,...Object.values(tranches).flatMap(t=>t.ids)],ids=new Set(acceptedChoices);
 if(ids.size!==acceptedChoices.length)throw Error('Duplicate acceptance receipt across private tranches.');
 for(const group of Object.values(tranches))if(!group.tests?.length||!group.tests.every(file=>fs.existsSync(new URL('../'+file,dir))))throw Error('Missing command-level regression tests');
 const rows=normalizeDesign(design,content,undefined,{gates:gates.gates}),rarities=Object.fromEntries(rows.map(r=>[r.id,getRarity(r.kind==='spell'?'card':'unit',r.id)]));
 const catalog=compileStagingCatalog({content,rows,rules,rarities,acceptedChoices});
 const choices=rows.flatMap(r=>r.milestones.flatMap(m=>m.choices));const full=reviewReadiness({content,rows});
 const report={counts:{records:rows.length,collectible:rows.filter(r=>r.collectible!==false).length,milestones:rows.reduce((n,r)=>n+r.milestones.length,0),choices:choices.length,linked:choices.filter(e=>e.requires?.length).length,enabled:catalog.stageReport.enabled.length,unavailable:catalog.stageReport.disabled.length},items:full.map(r=>({id:r.id,missing:r.issues}))};
 return {catalog,content,doc:{schema:'relay.progression-staging/1',rules,rows,acceptedChoices,report}};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))process.stdout.write(JSON.stringify(stage().doc)+'\n');
