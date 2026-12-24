import fs from 'node:fs';import assert from 'node:assert/strict';
import {E,pt,end} from './strict-bloom-completion-fixture.mjs';
import {prepare} from './strict-bloom-crew-los-geometry.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../private-progression/strict-stage.json',import.meta.url),'utf8'));
const specs={
 'oracle.3.a':{stock:a=>a.targetId==='N:maw',p:[['N:maw','spores',1,2],['N:brood','spores',2,1]]},
 'oracle.3.b':{stock:a=>a.targetId==='N:brood',p:[['N:brood','health',6,5],['N:vesper','health',3,4],['N:vesper','spores',1,0]]},
 'eclipse.3.b':{stock:a=>a.targetId==='N:brood',p:[['N:brood','health',6,5],['N:vesper','health',3,4],['N:vesper','spores',1,0]]},
 'wisp.3.a':{stock:a=>a.hex&&E.eq(a.hex,pt(0,-4)),p:[['S:wisp','position',pt(0,0),pt(0,-4)],['N:maw','spores',1,0]]},
 'brood.3.a':{stock:a=>a.hex&&E.eq(a.hex,pt(0,-2)),p:[['N:brood','spores',2,0]]},
 'maw.2.b':{stock:a=>a.targetId==='N:maw',p:[['N:maw','health',5,3],['N:brood','health',4,6]]},
 'nexus.1.a':{stock:a=>a.targetId==='S:vesper',p:[['S:nexus','position',pt(-3,1),pt(0,-2)],['S:wisp','position',pt(-1,-2),pt(-3,1)]]},
 'stalker.1.a':{stock:a=>a.targetId==='N:maw',p:[['N:wisp','health',0,1],['N:wisp','position',null,pt(-3,1)],['N:maw','health',8,6]]},
};
const cases=Object.entries(specs).map(([id,{stock,p}])=>{
 const probes=p.map(([id,field])=>({pool:'units',id,field}));
 const commands=(on,selected)=>{const f=prepare(id,on).simulate(selected&&on);const ordinary=f.alternatives.find(stock);assert.ok(ordinary);return[...f.cmds,selected&&on?f.intended:ordinary,...id==='brood.3.a'?[end,{type:'basic',action:'step',actorId:f.f.aliases.z,path:[pt(0,-3)]}]:[]]};
 const active=p.map(x=>x[2]),control=p.map(x=>x[3]);
 return {id,create:on=>prepare(id,on).s,positive:{commands:(_s,on)=>commands(on,true),probes,active,control},negative:{commands:(_s,on)=>commands(on,false),probes,active:control,control}};
});
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
