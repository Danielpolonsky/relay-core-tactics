import fs from 'node:fs';
import {E,at} from './strict-bramble-crew-fixture.mjs';
import {prepare} from './strict-bramble-crew-lifecycle-geometry.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../private-progression/strict-stage.json',import.meta.url),'utf8'));
const specs={
 'hazel.1.a':[['normal','health',5,7],['second','health',3,1]],
 'hazel.1.b':[['normal','health',6,7],['normal','shield',1,0]],
 'hazel.2.a':[['normal','health',5,7],['second','health',3,1]],
 'hazel.3.b':[['normal','health',6,7],['second','health',2,1]],
 'willow.1.b':[['normal','health',1,3],['normal','mark',null,{sourceTeam:'N',expiresAfterSourceTurn:9}]],
 'tuck.1.a':[['u','position',at(0,1),at(0,0)]],
 'tuck.1.b':[['u','position',at(0,2),at(0,0)]],
 'tuck.2.b':[['h','shield',1,0]],
 'tuck.3.b':[['u','position',at(-1,1),at(1,0)],['h','position',at(0,1),at(-1,1)]],
 'bramble.1.b':[['victim','health',2,1]],
 'oak.1.a':[['victim','health',2,1]],
 'oak.2.a':[['victim','health',4,3]],
 'oak.2.b':[['u','shield',0,1],['h','shield',1,0]],
 'oak.3.b':[['u','shield',0,2],['h','health',3,1]],
 'hazel.3.a':[['z','health',7,6]],
 'tuck.3.a':[['u','shield',0,1],['u','position',at(1,1),at(0,1)]],
 'burrow.3.a':[['u','shield',0,1],['z','shield',1,0]],
 'nib.1.a':[['u','shield',0,1],['z','shield',1,0]],
 'maple.3.b':[['u','mark',{sourceTeam:'S',expiresAfterSourceTurn:8},null],['t','mark',null,{sourceTeam:'S',expiresAfterSourceTurn:8}]],
 'kingnut.1.a':[['h','power',null,1],['z','power',1,null]],
};
const cases=Object.entries(specs).map(([id,p])=>{
 const f=prepare(id,false);
 const probes=p.map(([v,field])=>({pool:'units',id:f[v].id,field}));
 const commands=(on,selected)=>{const f=prepare(id,on);return selected&&on?f.active:f.control};
 const active=p.map(x=>x[2]),control=p.map(x=>x[3]);
 return {id,create:on=>prepare(id,on).s,positive:{commands:(_s,on)=>commands(on,true),probes,active,control},negative:{commands:(_s,on)=>commands(on,false),probes,active:control,control}};
});
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
