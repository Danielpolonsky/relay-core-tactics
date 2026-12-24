import fs from 'node:fs';import {fx,E,P} from './strict-bramble-owned-fixture.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../../private-progression/strict-stage.json',import.meta.url)));
const A='N:coil',U='S:dart',V='S:scrapper',J='S:waykeeper',end={type:'end'};
const u=(id,field,on,off)=>({pool:'units',id,field,on,off}),step=(id,q,r)=>({type:'basic',action:'step',actorId:id,path:[P(q,r)]}),jab=(id,t)=>({type:'basic',action:'jab',actorId:id,targetId:t});
function take(f,team,id){const p=f.s.players[team],key=Object.keys(f.s.cardInstances).find(x=>f.s.cardInstances[x].definitionId===id&&f.s.cardInstances[x].owner===team);for(const z of ['hand','drawPile','discardPile'])p[z]=p[z].filter(x=>x!==key);p.hand.push(key);return key;}
const V2={
 'sig_bramble_wall.1.b':{normal:{targetId:U},prepare:f=>{f.f.position=P(1,1);f.z.position=P(-1,2);take(f,'N','cmd_shove');},follow:[end,{type:'play',actorId:A,cardId:'N:c10',targetId:U}],p:[u(U,'position',P(0,1),P(-1,1)),u(U,'shield',0,2)]},
 'sig_bramble_wall.2.a':{normal:{targetId:U},prepare:f=>{f.f.position=P(1,-1);},follow:[end,jab(A,V)],p:[u(V,'health',5,3),u(U,'shield',0,2)]},
 'sig_bramble_wall.3.b':{normal:{targetId:U},prepare:f=>{f.f.position=P(1,1);},follow:[end,jab(A,U)],p:[u('S:bramble','shield',0,1),u(U,'health',2,3)]},
 'sig_hazel_harvest.2.a':{normal:{targetId:U},prepare:f=>{f.f.position=P(1,1);f.t.health=3;},follow:[end,jab(A,U)],p:[u(U,'health',3,1)]},
 'sig_scout_signal.2.a':{normal:{targetId:'N:loom'},follow:[end,step(A,2,-1)],p:[u(A,'mark',{sourceTeam:'S',expiresAfterSourceTurn:2},null)]},
 'sig_kingnut_decree.3.b':{normal:{targetId:U},follow:[end,step(A,1,2)],p:[u(A,'health',5,7)]},
};
function setup(id,on){let f=fx(id,on);V2[id].prepare?.(f);return f}
function cmds(id,on,chosen){let f=setup(id,on),v=V2[id];return [on&&chosen?f.cmd:{type:'play',mode:'printed',actorId:f.a.id,cardId:f.cardId,...v.normal},...(v.follow||[])]}
const cases=Object.entries(V2).map(([id,v])=>({id,create:on=>setup(id,on).s,positive:{commands:(_s,on)=>cmds(id,on,true),probes:v.p.map(({pool,id,field})=>({pool,id,field})),active:v.p.map(x=>x.on),control:v.p.map(x=>x.off)},negative:{commands:(_s,on)=>cmds(id,on,false),probes:v.p.map(({pool,id,field})=>({pool,id,field})),active:v.p.map(x=>x.off),control:v.p.map(x=>x.off)}}));
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
