import fs from 'node:fs';import {fx,E,P} from './strict-bramble-owned-fixture.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../../private-progression/strict-stage.json',import.meta.url)));
const A='N:coil',U='S:dart',V='S:scrapper',origin=P(0,0),peer=P(1,0),enemy=P(1,-1),mark={sourceTeam:'N',expiresAfterSourceTurn:8},sm={sourceTeam:'S',expiresAfterSourceTurn:2},oldsm={sourceTeam:'S',expiresAfterSourceTurn:8};
const u=(id,field,on,off)=>({pool:'units',id,field,on,off});
const V2={
 'sig_pip_scamper.1.b':[{path:[P(0,-1)]},[u('S:pip','position',origin,P(0,-1)),u(V,'position',P(2,-1),peer)]],
 'sig_pip_scamper.2.a':[{path:[P(0,-1)]},[u('S:pip','shield',0,1),u('S:pip','position',origin,P(0,-1)),u(V,'position',P(2,-1),peer)]],
 'sig_pip_scamper.3.b':[{path:[P(0,-1)]},[u('S:pip','position',peer,P(0,-1)),u(V,'position',origin,peer)]],
 'sig_willow_trail.3.b':[{targetId:U},[u(V,'basicMoveTurn',1,null),u(U,'basicMoveTurn',null,null)]],
 'sig_burrow_tunnel.1.a':[{hex:P(0,-3)},[u('S:burrow','position',peer,P(0,-3)),u(V,'position',origin,peer)]],
 'sig_burrow_tunnel.2.a':[{hex:P(0,-3)},[u('S:burrow','position',peer,P(0,-3)),u(V,'position',origin,peer),u('S:burrow','shield',0,2)]],
 'sig_burrow_tunnel.2.b':[{hex:P(0,-3)},[u('S:burrow','position',peer,P(0,-3)),u(V,'position',origin,peer),u('S:burrow','shield',0,1)]],
 'sig_oak_shelter.2.b':[{},[u(U,'health',2,1),u(U,'shield',0,2)]],
 'sig_oak_shelter.3.b':[{},[u('S:oak','shield',2,3),u(U,'shield',3,2)]],
 'sig_maple_trade.1.a':[{targetId:A},[u('S:maple','shield',1,2),u(A,'shield',1,0),u('S:maple','position',enemy,enemy)]],
 'sig_maple_trade.1.b':[{targetId:A},[u('S:maple','shield',0,2),u(A,'shield',2,0),u('S:maple','position',origin,enemy),u(A,'position',enemy,origin)]],
 'sig_maple_trade.2.a':[{targetId:A},[u(V,'mark',null,mark),u('S:maple','position',enemy,enemy)]],
 'sig_maple_trade.2.b':[{targetId:A},[u('S:maple','mark',null,mark),u(A,'mark',mark,null),u('S:maple','shield',0,1)]],
 'sig_kingnut_decree.1.a':[{targetId:U},[u(U,'basicMoveTurn',null,1)]],
 'sig_kingnut_decree.1.b':[{targetId:U},[u(U,'shield',1,0),u(U,'power',null,1)]],
 'sig_kingnut_decree.2.b':[{targetId:U},[u(U,'power',null,1),u(V,'power',1,null)]],
 'sig_kingnut_decree.3.a':[{targetId:U},[u(U,'power',null,1),u(V,'power',1,null)]],
 'sig_hazel_harvest.1.b':[{targetId:U},[u(U,'mark',null,mark)]],
 'sig_bramble_wall.1.a':[{targetId:U},[u(U,'shield',0,2),u(V,'shield',2,0)]],
 'sig_bramble_wall.2.b':[{targetId:U},[u(U,'shield',3,2),u(V,'shield',0,2)]],
 'sig_flint_slingshot.1.b':[{targetId:A},[u(A,'health',7,6),u(A,'mark',sm,null)]],
 'sig_flint_slingshot.2.a':[{targetId:A},[u(A,'mark',sm,null),u(A,'shield',1,1)]],
 'sig_flint_slingshot.2.b':[{targetId:A},[u(A,'mark',null,oldsm),u(A,'shield',0,1)]],
 'sig_tuck_rob.1.a':[{targetId:A},[u('S:tuck','shield',0,2),u(V,'shield',2,0)]],
 'sig_tuck_rob.1.b':[{targetId:A},[u('S:tuck','shield',1,2),u('S:tuck','mark',null,mark)]],
 'sig_tuck_rob.2.a':[{targetId:A},[u(A,'mark',sm,null)]],
 'sig_scout_signal.2.b':[{targetId:A},[u(V,'shield',1,0)]],
 'sig_nib_cache.1.b':[{},[u('S:nib','shield',0,1),u(V,'shield',1,0)]],
 'sig_nib_cache.3.b':[{},[u(V,'shield',0,1),u(V,'mark',null,mark)]],
};
function cmd(id,on,use){const f=fx(id,on);if(on&&use)return f.cmd;return {type:'play',mode:'printed',actorId:f.a.id,cardId:f.cardId,...V2[id][0]}}
const cases=Object.entries(V2).map(([id,v])=>({id,create:on=>fx(id,on).s,
positive:{commands:(_s,on)=>[cmd(id,on,true)],probes:v[1].map(({pool,id,field})=>({pool,id,field})),active:v[1].map(x=>x.on),control:v[1].map(x=>x.off)},
negative:{commands:(_s,on)=>[cmd(id,on,false)],probes:v[1].map(({pool,id,field})=>({pool,id,field})),active:v[1].map(x=>x.off),control:v[1].map(x=>x.off)}}));
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
