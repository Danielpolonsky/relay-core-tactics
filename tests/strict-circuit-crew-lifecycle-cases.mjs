import fs from 'node:fs';
import {E,xy} from './strict-circuit-crew-fixture.mjs';
import {prepare} from './strict-circuit-crew-lifecycle-geometry.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../private-progression/strict-stage.json',import.meta.url),'utf8'));
const specs={
 'fuse.3.b':[['u','health',4,3],['u','shield',1,0]],
 'glint.1.a':[['g','health',4,3]],
 'glint.3.a':[['g','health',4,3]],
 'glint.3.b':[['t','health',7,6],['e','health',7,8]],
 'zip.1.a':[['u','shield',0,1],['h','shield',1,0]],
 'zip.2.a':[['u','shield',0,1],['h','shield',1,0]],
 'zip.2.b':[['u','shield',1,2],['h','shield',1,0]],
 'zip.3.a':[['u','shield',0,1],['h','shield',1,0]],
 'zip.3.b':[['h','position',xy(1,2),xy(1,1)]],
 'hook.1.a':[['h','shield',1,0],['t','health',7,6],['t','position',xy(0,0),xy(0,1)]],
 'hook.3.a':[['u','position',xy(1,2),xy(0,2)],['t','health',7,6],['t','position',xy(0,0),xy(0,1)]],
 'rook.3.b':[['u','position',xy(0,1),xy(0,0)],['h','position',xy(0,0),xy(1,0)]],
 'volt.3.a':[['z','shield',1,0]],
 'bastion.3.a':[['build','health',4,3]],
 'ram.2.a':[['t','shield',1,2],['build','health',2,1]],
 'architect.1.b':[['h','shield',1,0]],
 'architect.2.b':[['build','health',4,3]],
};
const cases=Object.entries(specs).map(([id,p])=>{
 const f=prepare(id,false);
 const probes=p.map(([v,field])=>({pool:f[v].isBuilding?'buildings':'units',id:f[v].id,field}));
 const commands=(on,selected)=>{const f=prepare(id,on);return selected&&on?f.active:f.control};
 const active=p.map(x=>x[2]),control=p.map(x=>x[3]);
 return {id,create:on=>prepare(id,on).s,positive:{commands:(_s,on)=>commands(on,true),probes,active,control},negative:{commands:(_s,on)=>commands(on,false),probes,active:control,control}};
});
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
