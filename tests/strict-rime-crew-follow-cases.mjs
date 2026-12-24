import fs from 'node:fs';
import {E,xy} from './strict-rime-crew-fixture.mjs';
import {prepare} from './strict-rime-crew-follow-geometry.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../private-progression/strict-stage.json',import.meta.url),'utf8'));
const specs={
 'flurry.2.a':[['t','mark',{sourceTeam:'S',expiresAfterSourceTurn:2},null],['t','chill',0,1]],
 'meltwick.1.a':[['z','health',5,4]],
 'meltwick.2.a':[['z','health',5,4]],
 'meltwick.2.b':[['z','health',4,3]],
 'permafrost.2.a':[['h','health',4,3]],
 'rimeguard.1.b':[['u','position',xy(0,1),xy(0,2)]],
 'permafrost.1.a':[['u','position',xy(0,1),xy(0,2)]],
};
const cases=Object.entries(specs).map(([id,p])=>{
 const f=prepare(id,false);
 const probes=p.map(([v,field])=>({pool:'units',id:f[v].id,field}));
 const commands=(on,selected)=>{const f=prepare(id,on);return selected&&on?f.active:f.control};
 const active=p.map(x=>x[2]),control=p.map(x=>x[3]);
 return {id,create:on=>prepare(id,on).s,positive:{commands:(_s,on)=>commands(on,true),probes,active,control},negative:{commands:(_s,on)=>commands(on,false),probes,active:control,control}};
});
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
