import fs from 'node:fs';
import {E,pt,end} from './strict-bloom-completion-fixture.mjs';
import {prepare} from './strict-bloom-completion-geometry.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../private-progression/strict-stage.json',import.meta.url),'utf8'));
const specs={
 'brood.2.b':[['b','shield',1,0],['v','spores',0,2]],
 'brood.3.b':[['v','spores',0,2],['z','spores',2,0]],
 'vesper.1.a':[['v','spores',2,3],['z','spores',1,0]],
 'wisp.3.b':[['a','shield',0,2],['b','shield',2,0]],
 'wisp.2.a':[['a','shield',0,1],['b','shield',1,0]],
 'mycel.3.a':[['h','health',3,2]],
 'mycel.3.b':[['b','health',5,4]],
 'nexus.3.b':[['h','health',3,2]],
 'nexus.3.a':[['a','position',pt(0,0),pt(0,2)],['b','position',pt(0,2),pt(0,1)],['h','position',pt(0,1),pt(0,0)]],
 'leech.3.a':[['b','health',2,1]],
 'leech.3.b':[['b','health',2,1]],
 'maw.3.a':[['a','health',7,8],['b','health',3,1]],
 'prism.1.b':[['w','spores',0,1]],
 'prism.2.a':[['w','spores',0,1],['y','spores',0,1]],
 'prism.3.b':[['b','shield',1,0],['z','health',6,5]],
 'grafter.1.a':[['a','shield',0,1],['host','health',2,1]],
 'grafter.3.a':[['a','shield',0,1],['host','health',2,1]],
 'molt.1.a':[['b','mark',null,{sourceTeam:'N',expiresAfterSourceTurn:20}]],
 'molt.3.a':[['h','health',4,2]],
 'carapace.3.b':[['b','health',2,1]],
 'molt.3.b':[['b','health',2,1]],
 'stalker.3.b':[['v','spores',0,1],['z','spores',1,0]],
 'stalker.3.a':[['a','shield',1,0],['v','spores',0,1]],
 'thorn.2.b':[['a','mark',null,{sourceTeam:'N',expiresAfterSourceTurn:99}]],
};
const cases=Object.entries(specs).map(([id,p])=>{
 const f=prepare(id,false);
 const probes=p.map(([v,field])=>({pool:v==='host'?'buildings':'units',id:v==='host'?f.host:f.aliases[v],field}));
 const commands=(on,selected)=>prepare(id,on).commands(selected&&on);
 const active=p.map(x=>x[2]),control=p.map(x=>x[3]);
 const auto=['molt.1.a','stalker.3.a','thorn.2.b'].includes(id);
 // Passive branch must be absent when only the opponent turn is started, before any hit or paid movement.
 const neg=id==='stalker.3.a'?[0,0]:control;
 return {id,create:on=>prepare(id,on).s,positive:{commands:(_s,on)=>commands(on,true),probes,active,control},negative:{commands:(_s,on)=>auto?[end]:commands(on,false),probes,active:neg,control:neg}};
});
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
