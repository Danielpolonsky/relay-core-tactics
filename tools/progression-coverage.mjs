// Review queue, not a deploy switch: consumes exactly the exercised IDs in the dated build manifest.
import fs from 'node:fs';import content from '../dist/content.json' with {type:'json'};
const d=JSON.parse(fs.readFileSync(process.argv[2])),a=new Set(d.acceptedChoices),by={},queue=[],next={};
for(const r of d.rows.filter(x=>x.collectible!==false)){
 const def=content.cards.find(x=>x.id===r.id),group=r.kind==='general'?'generals':r.kind==='crew'?'crew/'+r.faction:def?.effect?.handler==='build'?'construction':('spells/'+(r.faction||'neutral'));
 const m=by[group]??={tracks:0,choices:0,tested:0,unavailable:0,allSix:0,partial:0,none:0};const ids=r.milestones.flatMap(m=>m.choices.map(x=>x.id)),passed=ids.filter(x=>a.has(x)),missing=ids.filter(x=>!a.has(x));m.tracks++;m.choices+=ids.length;m.tested+=passed.length;m.unavailable+=missing.length;m[passed.length===0?'none':missing.length===0?'allSix':'partial']++;if(missing.length){(next[group]??=[]).push({id:r.id,name:r.name||def?.name||content.characters.find(x=>x.id===r.id)?.name,missing});}queue.push({id:r.id,kind:r.kind,group,linked:r.milestones.flatMap(m=>m.choices.filter(x=>x.requires?.length).map(x=>x.id)),passed,missing});}
console.log(JSON.stringify({protocol:'relay.progression.qa-queue/1',totals:d.report.counts,summary:by,queue:next,tracks:queue},null,2));
