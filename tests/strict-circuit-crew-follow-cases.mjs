import fs from 'node:fs';
import {E,xy} from './strict-circuit-crew-fixture.mjs';
import {prepare} from './strict-circuit-crew-follow-geometry.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../private-progression/strict-stage.json',import.meta.url),'utf8'));
const specs={
 'glint.2.a':[['t','health',3,4]],
 'glint.2.b':[['t','health',3,4]],
 'hook.1.b':[['u','position',xy(0,1),xy(0,2)],['t','health',7,6]],
 'hook.2.a':[['u','position',xy(0,1),xy(0,2)],['t','health',7,6]],
 'sentinel.2.a':[['u','shield',0,1],['build','health',2,1]],
 'sentinel.2.b':[['u','shield',0,1],['h','shield',1,0]],
 'sentinel.3.b':[['u','shield',1,3],['build','health',3,1]],
};
const cases=Object.entries(specs).map(([id,p])=>{
 const f=prepare(id,false);
 const probes=p.map(([v,field])=>({pool:f[v].isBuilding?'buildings':'units',id:f[v].id,field}));
 const commands=(on,selected)=>{const f=prepare(id,on);return selected&&on?f.active:f.control};
 const active=p.map(x=>x[2]),control=p.map(x=>x[3]);
 return {id,create:on=>prepare(id,on).s,positive:{commands:(_s,on)=>commands(on,true),probes,active,control},negative:{commands:(_s,on)=>commands(on,false),probes,active:control,control}};
});
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
