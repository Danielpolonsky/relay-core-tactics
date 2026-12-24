// Usage: node tools/assemble-progression-staging.mjs design.json contracts.json linked.json accepted.json
// Review-only product asset. Does not modify saves, private accounts or live source.
import {readFileSync} from 'node:fs';import {normalizeDesign} from '../dist/progression/design-source.js';
import {compileStagingCatalog,reviewReadiness} from '../dist/progression/release.js';import {STAGING_RULES as rules} from '../dist/progression/tuning.js';import {getRarity} from '../dist/rarity.js';
const rd=x=>JSON.parse(readFileSync(x)),[design,ops,links,enabled]=process.argv.slice(2).map(rd),content=rd(new URL('../dist/content.json',import.meta.url));
const rows=normalizeDesign(design,content,undefined,{gates:links.gates,patches:design.schema==='relay.progression.design/v3.2'?[]:ops.patches}),rarities=Object.fromEntries(rows.map(r=>[r.id,getRarity(r.kind==='spell'?'card':'unit',r.id)]));
const catalog=compileStagingCatalog({rows,content,rules,rarities,acceptedChoices:enabled}),audit=reviewReadiness({rows,content});
const branches=rows.flatMap(r=>r.milestones.flatMap(m=>m.choices));const report={counts:{records:rows.length,collectible:rows.filter(r=>r.collectible!==false).length,milestones:rows.reduce((a,r)=>a+r.milestones.length,0),choices:branches.length,linked:branches.filter(x=>x.requires.length).length,enabled:catalog.stageReport.enabled.length,unavailable:catalog.stageReport.disabled.length},items:audit.map(r=>({id:r.id,missing:r.issues}))};
process.stdout.write(JSON.stringify({schema:'relay.progression-staging/1',rules,rows,acceptedChoices:enabled,report})+'\n');
