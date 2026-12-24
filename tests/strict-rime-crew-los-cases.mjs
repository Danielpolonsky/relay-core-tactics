import fs from 'node:fs';import assert from 'node:assert/strict';
import {E} from './strict-rime-crew-fixture.mjs';
import {prepare} from './strict-rime-crew-los-geometry.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../private-progression/strict-stage.json',import.meta.url),'utf8'));
const specs={
 'sleet.3.a':{stock:'N:coil',p:[['N:ram','chill',2,0],['N:coil','chill',0,2]]},
 'sleet.3.b':{stock:'N:coil',p:[['N:ram','health',6,7],['N:coil','health',7,6]]},
 'whiteout.1.a':{stock:'N:coil',p:[['N:ram','chill',2,0],['N:coil','chill',0,2]]},
 'whiteout.3.a':{stock:'N:coil',p:[['N:ram','chill',2,0],['N:coil','chill',0,2]]},
 'glaze.3.a':{stock:'S:drift',p:[['S:drift','shield',0,1],['S:whiteout','shield',1,0]]},
 'permafrost.3.a':{stock:'N:coil',p:[['N:ram','health',4,7],['N:ram','chill',1,0],['N:coil','health',7,4]]},
};
const cases=Object.entries(specs).map(([id,{stock,p}])=>{
 const probes=p.map(([id,field])=>({pool:'units',id,field}));
 const commands=(on,selected)=>{const f=prepare(id,on);const ordinary=f.alternatives.find(x=>x.targetId===stock);assert.ok(ordinary);return[selected&&on?f.active:ordinary]};
 const active=p.map(x=>x[2]),control=p.map(x=>x[3]);
 return {id,create:on=>prepare(id,on).s,positive:{commands:(_s,on)=>commands(on,true),probes,active,control},negative:{commands:(_s,on)=>commands(on,false),probes,active:control,control}};
});
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
