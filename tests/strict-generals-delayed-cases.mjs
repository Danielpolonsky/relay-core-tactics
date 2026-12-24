import fs from 'node:fs';
import {E,hex} from './strict-generals-fixture.mjs';
import {prepare} from './strict-generals-delayed-geometry.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../private-progression/strict-stage.json',import.meta.url),'utf8'));
const specs={
 'mechanarch.1.b':[['a','position',hex(-1,2),hex(-2,2)]],
 'mechanarch.2.b':[['a','power',0,1],['h','health',1,2]],
 'mechanarch.3.a':[['a','power',null,1],['f','health',3,4]],
 'matriarch.1.b':[['f','spores',null,2],['h','spores',2,null]],
 'kingbriar.2.b':[['a','basicMoveTurn',null,1]],
 'kingbriar.3.a':[['b','position',hex(1,1),hex(0,2)],['b','basicMoveTurn',1,null]],
 'kingbriar.3.b':[['a','shield',3,2],['b','shield',0,3]],
 'wintermere.1.b':[['f','chill',1,2],['h','chill',1,null]],
};
const cases=Object.entries(specs).map(([id,p])=>{
 const f=prepare(id,false);
 const probes=p.map(([v,field])=>({pool:'units',id:f[v],field}));
 const commands=(on,selected)=>{const f=prepare(id,on);return selected&&on?f.active:f.control};
 const active=p.map(x=>x[2]),control=p.map(x=>x[3]);
 return {id,create:on=>prepare(id,on).s,positive:{commands:(_s,on)=>commands(on,true),probes,active,control},negative:{commands:(_s,on)=>commands(on,false),probes,active:control,control}};
});
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
