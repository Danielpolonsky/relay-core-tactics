import fs from 'node:fs';
import {E,at} from './strict-bramble-crew-fixture.mjs';
import {prepare} from './strict-bramble-crew-geometry.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../private-progression/strict-stage.json',import.meta.url),'utf8'));
const mark={sourceTeam:'N',expiresAfterSourceTurn:9},ownMark={sourceTeam:'S',expiresAfterSourceTurn:2},oldMark={sourceTeam:'S',expiresAfterSourceTurn:10};
const specs={
 'pip.1.a':[['u','shield',0,1],['h','shield',1,0]],
 'pip.1.b':[['u','shield',0,1],['u','mark',null,mark]],
 'pip.2.b':[['h','shield',1,0],['z','shield',0,1]],
 'maple.1.a':[['u','shield',0,1],['h','shield',1,0]],
 'maple.1.b':[['u','shield',0,2],['h','shield',1,0]],
 'maple.2.a':[['u','shield',0,1],['u','spores',0,1]],
 'maple.2.b':[['u','shield',0,1],['h','mark',null,mark]],
 'nib.1.b':[['u','shield',1,0],['t','health',6,5]],
 'kingnut.1.b':[['h','shield',1,0],['t','health',5,4]],
 'scrapper.1.b':[['h','shield',1,0],['t','health',5,4]],
 'flint.2.b':[['h','shield',1,0],['t','health',6,5]],
 'scout.1.b':[['t','health',6,5],['t','mark',ownMark,null]],
 'nib.2.b':[['t','health',6,5],['t','mark',ownMark,null]],
 'scout.2.b':[['t','mark',null,oldMark],['g','mark',oldMark,null]],
 'scrapper.2.b':[['h','position',at(1,1),at(1,0)],['t','health',5,4]],
 'scrapper.3.a':[['u','position',at(1,0),at(0,1)],['h','position',at(0,1),at(1,0)],['t','health',5,4]],
};
const cases=Object.entries(specs).map(([id,p])=>{
 const f=prepare(id,false);
 const probes=p.map(([v,field])=>({pool:'units',id:f[v].id,field}));
 const commands=(on,selected)=>{const {c}=prepare(id,on);if(!selected||!on)delete c.crewEvolution;return[c]};
 const active=p.map(x=>x[2]),control=p.map(x=>x[3]);
 return {id,create:on=>prepare(id,on).s,positive:{commands:(_s,on)=>commands(on,true),probes,active,control},negative:{commands:(_s,on)=>commands(on,false),probes,active:control,control}};
});
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
