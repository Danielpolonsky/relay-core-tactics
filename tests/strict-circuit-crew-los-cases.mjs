import fs from 'node:fs';import assert from 'node:assert/strict';
import {E,xy} from './strict-circuit-crew-fixture.mjs';
import {prepare} from './strict-circuit-crew-los-geometry.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../private-progression/strict-stage.json',import.meta.url),'utf8'));
const mark={sourceTeam:'S',expiresAfterSourceTurn:2};
const specs={
 'spark.1.a':{stock:a=>a.targetIds?.join(',')==='N:glint',p:[['N:ram','mark',mark,null],['N:glint','mark',null,mark]]},
 'spark.3.a':{stock:a=>a.targetIds?.join(',')==='N:glint',p:[['N:ram','mark',mark,null],['N:glint','mark',null,mark]]},
 'loom.3.a':{stock:a=>a.targetIds?.join(',')==='S:loom,S:patch',p:[['S:volt','shield',1,0],['S:loom','shield',0,1],['S:patch','shield',0,2]]},
 'loom.3.b':{stock:a=>a.targetIds?.join(',')==='S:loom,S:patch',p:[['S:volt','shield',1,0],['S:loom','shield',0,1],['S:patch','shield',0,2]]},
 'relay.3.a':{stock:a=>a.targetId==='S:patch',p:[['S:volt','shield',1,0],['S:volt','basicMoveTurn',null,1],['S:patch','shield',0,1]]},
 'ram.2.b':{stock:a=>a.targetId==='N:ram',p:[['N:ram','health',7,4],['build','health',1,5]]},
 'fuse.2.b':{stock:a=>a.hex&&E.eq(a.hex,xy(1,-4)),p:[['N:ram','health',5,7],['N:glint','health',4,5],['S:fuse','health',3,4]]},
 'fuse.3.a':{stock:a=>a.hex&&E.eq(a.hex,xy(1,-4)),p:[['N:ram','health',5,7],['N:glint','health',4,5],['S:fuse','health',3,4]]},
};
const cases=Object.entries(specs).map(([id,{stock,p}])=>{
 const f=prepare(id,false),probes=p.map(([id,field])=>({pool:id==='build'?'buildings':'units',id:id==='build'?f.build.id:id,field}));
 const commands=(on,selected)=>{const f=prepare(id,on);const ordinary=f.alternatives.find(stock);assert.ok(ordinary);return[selected&&on?f.active:ordinary]};
 const active=p.map(x=>x[2]),control=p.map(x=>x[3]);
 return {id,create:on=>prepare(id,on).s,positive:{commands:(_s,on)=>commands(on,true),probes,active,control},negative:{commands:(_s,on)=>commands(on,false),probes,active:control,control}};
});
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
