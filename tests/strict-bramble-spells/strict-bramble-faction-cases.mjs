import fs from 'node:fs';import {fx as order,E,P} from './strict-bramble-orders-fixture.mjs';import {fx as supply} from './strict-bramble-supplies-fixture.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../../private-progression/strict-stage.json',import.meta.url)));
const A='N:patch',W='N:zip',O='S:scout',U='S:flint',V='S:oak',J='S:pip',mark={sourceTeam:'S',expiresAfterSourceTurn:2},M={sourceTeam:'N',expiresAfterSourceTurn:5};
const move=(id,q,r)=>({type:'basic',action:'step',actorId:id,path:[P(q,r)]}),u=(id,field,on,off)=>({pool:'units',id,field,on,off});
const orders={
 'fac_barrage.2.b':[u(A,'health',3,2),u(W,'health',3,4)],
 'fac_barrage.3.b':[u(A,'mark',null,mark),u(A,'position',P(2,-2),P(1,-1))],
 'fac_pincer.2.a':[u(U,'position',P(1,1),P(1,0)),u(A,'health',4,3)],
 'fac_pincer.2.b':[u(U,'shield',0,1),u(O,'shield',1,0)],
 'fac_pincer.3.a':[u(U,'shield',1,0),u(A,'health',4,3)],
 'fac_pincer.3.b':[u(U,'position',P(1,-1),P(1,0)),u(U,'basicMoveTurn',1,null)],
 'fac_rally.1.a':[u(O,'basicMoveTurn',null,null),u(O,'basicJabTurn',1,null),u(U,'basicJabTurn',null,1)],
 'fac_rally.1.b':[u(O,'basicMoveTurn',1,null),u(U,'basicMoveTurn',null,1),u(O,'basicJabTurn',null,null)],
 'fac_rally.3.b':[u(O,'basicMoveTurn',1,null),u(U,'shield',1,0)]
};
const supplies={
 'fac_forage.1.a':{p:[u(O,'shield',0,1),u(U,'shield',1,0)],after:[move(O,-1,0),move(U,0,0)]},
 'fac_forage.1.b':{p:[u(V,'shield',1,0),u(O,'shield',0,1)],after:[move(V,0,-1)]},
 'fac_forage.2.a':{p:[u(U,'mark',null,M),u(O,'shield',0,1)]},
 'fac_forage.2.b':{p:[u(U,'shield',1,0),u(O,'shield',0,1)],after:[move(O,0,1)]},
 'fac_forage.3.a':{p:[u(O,'shield',0,1),u(U,'shield',1,0)],after:[move(O,-1,0),move(U,0,0)]},
 'fac_forage.3.b':{p:[u(U,'mark',null,M),u(O,'shield',3,3)]},
 'fac_picnic.1.b':{p:[u(U,'health',3,4),u(V,'health',7,8),u(O,'health',3,3)]},
 'fac_picnic.3.b':{p:[u(U,'health',2,4),u(U,'mark',null,M)]},
 'fac_cache.1.a':{p:[u(J,'shield',2,0)]},
 'fac_cache.2.a':{p:[u(U,'shield',0,2),u(V,'shield',3,2)],after:[move(U,1,1),move(V,1,0)]},
 'fac_cache.3.a':{p:[u(U,'shield',0,2),u(V,'shield',3,2)],after:[move(U,1,1),move(V,1,0)]},
 'fac_cache.3.b':{p:[u(U,'shield',3,3),u(V,'spores',0,1),u(V,'shield',2,2)]}
};
function cmds(fx,id,on,use,after){const f=fx(id,on),q={...f.cmd};if(!(on&&use)){delete q.packOrder;delete q.supplyOrder;}return [q,...(after||[])];}
function cases(fx,dict){return Object.entries(dict).map(([id,obj])=>{const p=obj.p||obj,after=obj.after;
return {id,create:on=>fx(id,on).s,positive:{commands:(_s,on)=>cmds(fx,id,on,true,after),probes:p.map(({pool,id,field})=>({pool,id,field})),active:p.map(x=>x.on),control:p.map(x=>x.off)},negative:{commands:(_s,on)=>cmds(fx,id,on,false,after),probes:p.map(({pool,id,field})=>({pool,id,field})),active:p.map(x=>x.off),control:p.map(x=>x.off)}};});}
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases:[...cases(order,orders),...cases(supply,supplies)],all:false};
