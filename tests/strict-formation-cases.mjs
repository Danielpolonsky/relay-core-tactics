import fs from 'node:fs';
import {setup,E,F,T,play} from './strict-formation-fixture.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../private-progression/strict-stage.json',import.meta.url),'utf8'));
const mark={sourceTeam:'N',expiresAfterSourceTurn:5};
const specs={
'cmd_guard.1.a':[['S:patch','shield',1,2],['S:zip','shield',1,0]],
'cmd_guard.1.b':[['S:patch','shield',1,2],['S:patch','mark',null,mark]],
'cmd_guard.2.a':[['S:patch','shield',1,2],['S:zip','health',4,3]],
'cmd_guard.2.b':[['S:patch','shield',0,2],['S:zip','shield',1,0]],
'cmd_guard.3.b':[['S:patch','shield',0,2],['S:zip','position',{q:1,r:0},{q:1,r:1}]],
};
// Reclaim requires genuine unused-expiry comparison and is not certified here.
function cmds(id, on, select){
const f=setup(on?[id]:[]), kind=F[id].hook.split('.')[1], actions=[select&&on?play(f,kind):{type:'play',actorId:f.a,cardId:f.card}];
if(kind==='reserve')actions.push(T,{type:'basic',action:'jab',actorId:f.e,targetId:f.b});
if(kind==='rootward')actions.push(T,{type:'play',actorId:f.e,targetId:f.b,cardId:f.shove});
return actions;
}
const cases=Object.entries(specs).map(([id,p])=>({
 id,create:on=>setup(on?[id]:[]).s,
 positive:{commands:(_s,on)=>cmds(id,on,true),probes:p.map(([id,field])=>({pool:'units',id,field})),active:p.map(x=>x[2]),control:p.map(x=>x[3])},
 negative:{commands:(_s,on)=>cmds(id,on,false),probes:p.map(([id,field])=>({pool:'units',id,field})),active:p.map(x=>x[3]),control:p.map(x=>x[3])}
}));
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
