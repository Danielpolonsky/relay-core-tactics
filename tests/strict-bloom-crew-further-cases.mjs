import fs from 'node:fs';import assert from 'node:assert/strict';
import {E} from './strict-bloom-completion-fixture.mjs';
import {prepare} from './strict-bloom-crew-further-geometry.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../private-progression/strict-stage.json',import.meta.url),'utf8'));
const specs={
 'brood.2.a':[['v','spores',1,2]],
 'prism.1.a':[['z','health',6,5],['y','health',2,3]],
 'prism.3.a':[['w','health',4,3]],
 'eclipse.1.a':[['y','health',1,3],['y','spores',0,1]],
 'eclipse.2.a':[['y','health',1,3],['y','spores',0,1]],
 'eclipse.3.a':[['z','health',6,4],['z','spores',1,0]],
 'grafter.2.a':[['host','health',4,null]],
 'grafter.3.b':[['b','health',2,1]],
 'stalker.2.a':[['v','spores',1,2],['z','mark',{sourceTeam:'S',expiresAfterSourceTurn:8},null]],
 'thorn.3.a':[['v','root',null,{untilOwnerTurn:8}],['z','root',{untilOwnerTurn:8},null]],
};
const cases=Object.entries(specs).map(([id,p])=>{
 const f=prepare(id,false),probes=p.map(([v,field])=>({pool:v==='host'?'buildings':'units',id:v==='host'?f.host:f.aliases[v],field}));
 const commands=(on,selected)=>{const f=prepare(id,on),cmds=f.commands(selected&&on);if(id==='brood.2.a'){const n=cmds.reduce((s,c)=>E.apply(s,c),f.s);assert.equal(n.zones.length,1);assert.equal(n.zones[0].amount,selected&&on?3:2);}return cmds};
 const active=p.map(x=>x[2]),control=p.map(x=>x[3]);return {id,create:on=>prepare(id,on).s,positive:{commands:(_s,on)=>commands(on,true),probes,active,control},negative:{commands:(_s,on)=>commands(on,false),probes,active:control,control}};
});
{
 const id='oracle.1.a',f=prepare(id,false),[first,second,...rest]=f.s.players.S.drawPile;
 const probes=[{pool:'players',id:'S',field:'hand'},{pool:'players',id:'S',field:'drawPile'}];
 const active=[[second],[...rest,first]],control=[[first],[second,...rest]];
 const commands=(on,selected)=>prepare(id,on).commands(on&&selected);
 cases.push({id,create:on=>prepare(id,on).s,positive:{commands:(_s,on)=>commands(on,true),probes,active,control},negative:{commands:(_s,on)=>commands(on,false),probes,active:control,control}});
}
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
