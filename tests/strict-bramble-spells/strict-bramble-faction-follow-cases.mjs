import fs from 'node:fs';import {fx as order,E,P} from './strict-bramble-orders-fixture.mjs';import {fx as supply} from './strict-bramble-supplies-fixture.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../../private-progression/strict-stage.json',import.meta.url)));
const A='N:patch',O='S:scout',U='S:flint',V='S:oak',J='S:pip',SM={sourceTeam:'S',expiresAfterSourceTurn:2},end={type:'end'};
const step=(id,q,r)=>({type:'basic',action:'step',actorId:id,path:[P(q,r)]}),u=(id,field,on,off)=>({pool:'units',id,field,on,off});
const V2={
 'fac_barrage.1.b':{kind:order,normal:{targetId:'N:zip'},follow:[end,step(A,2,-1)],p:[u(A,'health',2,5)]},
 'fac_barrage.3.a':{kind:order,follow:[end,step(A,2,-1)],p:[u(A,'health',3,2),u(A,'mark',SM,null)]},
 'fac_rally.2.a':{kind:order,follow:[step(O,0,1)],p:[u(O,'basicMoveTurn',null,1)]},
 'fac_rally.2.b':{kind:order,follow:[step(O,0,1)],p:[u(O,'basicMoveTurn',null,1)]},
 'fac_rally.3.a':{kind:order,activeFollow:[{type:'packTransfer',actorId:O,targetId:U}],p:[u(U,'basicMoveTurn',null,1)]},
 'fac_picnic.3.a':{kind:supply,prepare:f=>{f.s.units[V].position=P(2,-1);},follow:[step(U,1,-1)],p:[u(U,'health',2,4),u(V,'health',8,6)]},
 'fac_cache.1.b':{kind:supply,prepare:f=>{f.s.units[J].position=P(2,1);},p:[u(J,'shield',2,0)]},
 'fac_cache.2.b':{kind:supply,follow:[{type:'basic',action:'step',actorId:O,path:[P(0,1),P(1,1)]}],p:[u(U,'shield',0,2),u(O,'shield',3,2)]},
};
function setup(id,on){let v=V2[id],f=v.kind(id,on);v.prepare?.(f);return f}
function cmds(id,on,chosen){let f=setup(id,on),v=V2[id],cmd={...f.cmd};if(!(on&&chosen)){delete cmd.packOrder;delete cmd.supplyOrder;Object.assign(cmd,v.normal)}return [cmd,...(v.follow||[]),...(on&&chosen?v.activeFollow||[]:[])];}
const cases=Object.entries(V2).map(([id,v])=>({id,create:on=>setup(id,on).s,positive:{commands:(_s,on)=>cmds(id,on,true),probes:v.p.map(({pool,id,field})=>({pool,id,field})),active:v.p.map(x=>x.on),control:v.p.map(x=>x.off)},negative:{commands:(_s,on)=>cmds(id,on,false),probes:v.p.map(({pool,id,field})=>({pool,id,field})),active:v.p.map(x=>x.off),control:v.p.map(x=>x.off)}}));
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
