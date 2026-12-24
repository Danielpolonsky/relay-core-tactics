import fs from 'node:fs';
import {E,xy} from './strict-circuit-crew-fixture.mjs';
import {prepare} from './strict-circuit-crew-geometry.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../private-progression/strict-stage.json',import.meta.url),'utf8'));
const specs={
 'coil.2.a':[['u','shield',1,2],['y','shield',1,0]],
 'coil.3.a':[['z','shield',0,1],['y','shield',1,0],['t','position',xy(0,0),xy(0,-1)]],
 'coil.3.b':[['u','shield',1,2],['h','shield',1,0]],
 'loom.1.a':[['h','shield',1,0],['z','shield',0,1]],
 'loom.1.b':[['h','spores',0,1],['z','shield',0,1]],
 'relay.1.a':[['h','shield',1,0],['z','shield',0,1]],
 'relay.1.b':[['h','shield',1,0],['z','shield',0,1]],
 'relay.3.b':[['h','power',2,null],['z','power',0,2]],
 'volt.1.a':[['z','shield',1,0]],
 'volt.3.b':[['u','shield',0,3],['h','shield',2,0]],
 'sentinel.1.b':[['u','shield',0,1],['h','shield',1,0]],
 'sentinel.3.a':[['u','shield',0,1],['h','shield',1,0]],
 'loom.2.b':[['u','shield',0,1],['h','health',1,0]],
 'spark.3.b':[['h','health',1,0]],
 'bastion.2.a':[['u','health',5,6],['h','shield',1,0]],
 'bastion.2.b':[['patient','health',1,null]],
 'bastion.3.b':[['u','health',1,0],['u','root',{untilOwnerTurn:2},null]],
 'sentinel.1.a':[['u','shield',0,1],['patient','health',1,null]],
};
const cases=Object.entries(specs).map(([id,p])=>{
 const f=prepare(id,false);
 const probes=p.map(([v,field])=>({pool:f[v].isBuilding?'buildings':'units',id:f[v].id,field}));
 const commands=(on,selected)=>{const f=prepare(id,on);return selected&&on?f.commands:f.plain};
 const active=p.map(x=>x[2]),control=p.map(x=>x[3]);
 return {id,create:on=>prepare(id,on).s,positive:{commands:(_s,on)=>commands(on,true),probes,active,control},negative:{commands:(_s,on)=>commands(on,false),probes,active:control,control}};
});
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
