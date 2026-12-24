import fs from 'node:fs';
import {E,at} from './strict-bramble-crew-travel-fixture.mjs';
import {prepare} from './strict-bramble-crew-travel-geometry.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../private-progression/strict-stage.json',import.meta.url),'utf8'));
const specs={
 'waykeeper.1.a':[['u','shield',0,1],['z','shield',1,0]],
 'waykeeper.1.b':[['u','shield',0,1],['h','shield',1,0]],
 'waykeeper.3.b':[['h','shield',1,0],['z','shield',0,1]],
 'burrow.2.b':[['u','shield',0,1],['h','shield',1,0]],
 'bramble.3.b':[['v','position',at(1,0),at(1,1)]],
 'oak.1.b':[['v','position',at(0,1),at(0,2)]],
 'kingnut.2.a':[['z','shield',1,0],['t','health',5,4]],
 'hazel.2.b':[['h','health',3,2]],
 'bramble.2.a':[['tree','health',1,null]],
 'nib.2.a':[['u','shield',0,1],['z','health',4,3]],
 'nib.3.a':[['u','shield',0,1],['z','shield',1,0]],
};
const cases=Object.entries(specs).map(([id,p])=>{
 const f=prepare(id,false);
 const probes=p.map(([v,field])=>({pool:f[v].isBuilding?'buildings':'units',id:f[v].id,field}));
 const commands=(on,selected)=>{const f=prepare(id,on);return selected&&on?f.active:f.control};
 const active=p.map(x=>x[2]),control=p.map(x=>x[3]);
 return {id,create:on=>prepare(id,on).s,positive:{commands:(_s,on)=>commands(on,true),probes,active,control},negative:{commands:(_s,on)=>commands(on,false),probes,active:control,control}};
});
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
