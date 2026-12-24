import fs from 'node:fs';import assert from 'node:assert/strict';
import {E} from './strict-bramble-crew-fixture.mjs';
import {prepare} from './strict-bramble-crew-los-geometry.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../private-progression/strict-stage.json',import.meta.url),'utf8'));
const mark={sourceTeam:'S',expiresAfterSourceTurn:2};
const specs={
 'flint.1.a':{stock:'N:ram',p:[['t','health',5,7],['g','health',7,6]]},
 'flint.2.a':{stock:'N:ram',p:[['t','health',6,7],['g','health',7,5]]},
 'flint.3.a':{stock:'N:ram',p:[['t','health',6,7],['g','health',7,6]]},
 'flint.3.b':{stock:'N:ram',p:[['t','health',5,7],['g','health',7,5]]},
 'scout.3.a':{stock:'N:ram',p:[['t','mark',mark,null],['g','mark',null,mark]]},
 'kingnut.3.a':{stock:'S:bramble',p:[['z','power',1,null],['z','basicJabTurn',null,1],['y','power',null,1]]},
};
const cases=Object.entries(specs).map(([id,{stock,p}])=>{
 const f=prepare(id,false),probes=p.map(([v,field])=>({pool:'units',id:f[v].id,field}));
 const commands=(on,selected)=>{const f=prepare(id,on);const ordinary=f.alternatives.find(x=>x.targetId===stock);assert.ok(ordinary);return[selected&&on?f.active:ordinary]};
 const active=p.map(x=>x[2]),control=p.map(x=>x[3]);
 return {id,create:on=>prepare(id,on).s,positive:{commands:(_s,on)=>commands(on,true),probes,active,control},negative:{commands:(_s,on)=>commands(on,false),probes,active:control,control}};
});
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
