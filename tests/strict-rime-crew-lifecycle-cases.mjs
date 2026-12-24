import fs from 'node:fs';
import {E,xy} from './strict-rime-crew-fixture.mjs';
import {prepare} from './strict-rime-crew-lifecycle-geometry.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../private-progression/strict-stage.json',import.meta.url),'utf8'));
const specs={
 'icicle.1.a':[['t','chill',1,0],['t','warm',null,{untilOwnerTurn:1}]],
 'icicle.3.a':[['t','chill',1,0],['g','chill',0,1],['g','warm',{untilOwnerTurn:1},null]],
 'hoarfang.3.a':[['u','position',xy(1,1),xy(0,1)],['t','health',6,5]],
 'permafrost.3.b':[['t','position',xy(0,-1),xy(0,0)],['t','chill',1,2]],
 'glaze.3.b':[['u','shield',1,3],['h','shield',3,1]],
 'glaze.1.a':[['h','shield',0,1],['y','shield',1,0]],
 'flurry.1.a':[['t','chill',1,0]],
 'drift.1.b':[['u','position',xy(1,0),xy(1,-1)]],
 'drift.2.a':[['u','basicMoveTurn',null,3]],
 'drift.2.b':[['h','chill',0,1],['h','warm',{untilOwnerTurn:2},null]],
 'drift.3.b':[['h','position',xy(0,2),xy(1,1)]],
 'whiteout.2.a':[['u','shield',0,1],['h','shield',1,0]],
 'whiteout.2.b':[['u','shield',0,1],['h','health',4,3]],
 'rimeguard.1.a':[['victim','health',4,3]],
 'rimeguard.2.a':[['victim','health',4,3]],
 'rimeguard.2.b':[['u','chill',1,0],['h','health',3,2],['h','chill',0,1]],
 'rimeguard.3.a':[['u','shield',0,2],['h','health',4,3],['h','shield',2,0]],
 'rimeguard.3.b':[['u','health',6,7],['victim','health',10,9]],
 'permafrost.1.b':[['u','root',{untilOwnerTurn:2},null],['h','health',4,3]],
};
const cases=Object.entries(specs).map(([id,p])=>{
 const f=prepare(id,false);
 const probes=p.map(([v,field])=>({pool:'units',id:f[v].id,field}));
 const commands=(on,selected)=>{const f=prepare(id,on);return selected&&on?f.active:f.control};
 const active=p.map(x=>x[2]),control=p.map(x=>x[3]);
 return {id,create:on=>prepare(id,on).s,positive:{commands:(_s,on)=>commands(on,true),probes,active,control},negative:{commands:(_s,on)=>commands(on,false),probes,active:control,control}};
});
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
