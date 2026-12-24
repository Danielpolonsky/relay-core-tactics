import fs from 'node:fs';
import {E,xy} from './strict-rime-crew-fixture.mjs';
import {prepare} from './strict-rime-crew-geometry.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../private-progression/strict-stage.json',import.meta.url),'utf8'));
const specs={
 'flurry.3.b':[['h','frozen',null,{untilOwnerTurn:2}],['h','warm',{untilOwnerTurn:2},null],['t','chill',1,2]],
 'sleet.2.a':[['t','mark',{sourceTeam:'S',expiresAfterSourceTurn:2},null]],
 'sleet.2.b':[['u','shield',0,1],['h','shield',1,0]],
 'icicle.2.a':[['t','health',5,4],['t','position',xy(0,-1),xy(0,0)]],
 'icicle.2.b':[['h','chill',0,1],['t','health',5,4]],
 'icicle.3.b':[['t','health',5,4],['g','health',6,7]],
 'snowcap.1.a':[['z','health',5,4]],
 'snowcap.2.a':[['z','health',5,4]],
 'snowcap.3.a':[['z','health',5,4],['y','health',4,3]],
 'snowcap.3.b':[['z','health',5,4]],
 'meltwick.3.a':[['z','basicMoveTurn',null,1]],
 'meltwick.3.b':[['h','shield',0,1],['z','shield',1,0]],
 'glaze.2.a':[['u','shield',0,1],['h','warm',{untilOwnerTurn:2},null]],
 'glaze.2.b':[['u','shield',0,1],['h','spores',0,1]],
};
const cases=Object.entries(specs).map(([id,p])=>{
 const f=prepare(id,false);
 const probes=p.map(([v,field])=>({pool:'units',id:f[v].id,field}));
 const commands=(on,selected)=>{const {c}=prepare(id,on);if(!selected||!on)delete c.rime;return[c]};
 const active=p.map(x=>x[2]),control=p.map(x=>x[3]);
 return {id,create:on=>prepare(id,on).s,positive:{commands:(_s,on)=>commands(on,true),probes,active,control},negative:{commands:(_s,on)=>commands(on,false),probes,active:control,control}};
});
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
