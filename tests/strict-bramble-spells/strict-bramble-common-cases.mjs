import fs from 'node:fs'; import {fx,E,P,O,U,V,J,A,W,mark,step,end} from './bramble-common-fixtures.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../../private-progression/strict-stage.json',import.meta.url)));
const S={sourceTeam:'S',expiresAfterSourceTurn:2};
const cell=P(2,-2),origin=P(0,0),target=P(1,-1),side=P(0,1),angled=P(1,-2);
const probes=(...entries)=>entries.map(([id,field,on,off])=>({pool:'units',id,field,on,off}));
const variants={
 'sig_pip_pocket.1.a':{p:probes([A,'position',target,cell],[A,'mark',S,null])},
 'sig_pip_pocket.1.b':{setup:f=>{f.a.shield=1;f.o.u=U;},p:probes([O,'shield',0,1],[U,'shield',1,0])},
 'sig_pip_pocket.2.b':{setup:f=>{f.s.units[J].position=cell;f.o.u=U;},p:probes([A,'health',4,3],[U,'shield',1,0])},
 'sig_pip_pocket.3.a':{setup:f=>f.o.p=side,p:probes([O,'position',side,origin])},
 'sig_pip_pocket.3.b':{setup:f=>{f.a.shield=1;f.t.shield=1;f.o.u=U;},p:probes([O,'shield',0,1],[U,'shield',1,0],[A,'health',5,4])},
 'sig_bramble_stampede.1.a':{setup:f=>f.o.p=side,p:probes([O,'position',side,origin],[A,'health',4,3],[A,'position',target,cell])},
 'sig_bramble_stampede.1.b':{setup:f=>f.o.u=U,p:probes([A,'position',target,cell],[A,'mark',S,null])},
 'sig_bramble_stampede.2.a':{setup:f=>{f.s.units[J].position=cell;f.o.u=J;f.o.p=P(2,-1);},p:probes([J,'position',P(2,-1),cell])},
 'sig_bramble_stampede.2.b':{setup:f=>f.o.u=U,p:probes([A,'position',angled,cell])},
 'sig_bramble_stampede.3.a':{setup:f=>{f.s.units[J].position=cell;f.o.u=J;f.o.p=P(2,-1);},p:probes([J,'position',P(2,-1),cell])},
 'sig_bramble_stampede.3.b':{p:[...probes([O,'position',target,origin]),{pool:'players',id:'S',field:'energy',on:3,off:4}]},
 'sig_oak_ram.1.a':{setup:f=>f.o.u=U,p:probes([A,'position',angled,cell],[A,'health',3,2])},
 'sig_oak_ram.1.b':{setup:f=>f.t.health=1,p:probes([A,'position',cell,null],[A,'health',1,0],[A,'mark',S,null])},
 'sig_oak_ram.2.a':{setup:f=>{f.o.u=U;f.u.mark={...mark};f.u.health--;},p:probes([U,'mark',null,mark],[A,'health',3,2])},
 'sig_oak_ram.2.b':{setup:f=>{f.s.units[J].position=cell;f.o.u=J;},p:probes([J,'shield',1,0],[A,'health',3,2])},
 'sig_oak_ram.3.a':{p:[...probes([O,'position',target,origin]),{pool:'players',id:'S',field:'energy',on:3,off:4}]},
 'sig_oak_ram.3.b':{setup:f=>f.o.u=U,p:probes([A,'position',angled,cell])},
 'sig_tuck_ransom.1.a':{setup:f=>f.t.health=1,p:probes([A,'health',1,0],[A,'mark',S,null])},
 'sig_tuck_ransom.2.a':{setup:f=>f.t.shield=1,p:probes([A,'health',5,2],[A,'mark',S,null])},
 'sig_tuck_ransom.3.b':{setup:f=>{f.t.health=1;f.t.mark={...S};},p:probes([A,'health',1,0],[O,'shield',1,0])},
 'sig_nib_volley.1.b':{p:probes([A,'health',3,2],[A,'mark',S,null])},
 'sig_flint_bomb.1.b':{setup:f=>{f.s.units[W].position=P(1,-2);f.o.u=W;},p:probes([A,'health',4,3],[W,'health',3,3])},
 'sig_maple_pantry.2.b':{setup:f=>{f.cmd.targetId=U;f.u.health--;f.u.mark={...mark};f.o.u=J;f.s.units[J].health--;},p:probes([U,'health',3,4],[J,'health',3,2],[U,'mark',null,null])},
 'sig_maple_pantry.3.a':{setup:f=>{f.cmd.targetId=U;f.u.health--;f.u.mark={...mark};f.o.u=O;f.a.health--;},p:probes([O,'health',3,2],[U,'health',4,4])},
 'sig_maple_pantry.3.b':{setup:f=>{f.cmd.targetId=U;f.u.health--;f.u.mark={...mark};},p:probes([U,'shield',1,0],[U,'mark',null,null])},
 'sig_hazel_feast.1.b':{setup:f=>{delete f.cmd.targetId;f.o.u=U;f.u.health-=2;f.u.spores=1;f.v.health-=2;f.v.spores=1;f.o.v=V;},p:probes([U,'health',2,4],[U,'spores',0,1],[V,'health',6,8],[V,'spores',0,1])},
 'sig_hazel_feast.2.b':{setup:f=>{delete f.cmd.targetId;f.o.u=U;f.u.spores=2;},p:probes([U,'spores',1,2],[U,'shield',0,1])},
 'sig_hazel_feast.3.a':{setup:f=>{delete f.cmd.targetId;f.o.u=U;f.u.health--;f.s.units[V].position=P(1,1);f.v.health-=4;f.o.v=V;},p:probes([V,'health',7,6])},
 'sig_willow_rally.2.a':{setup:f=>{delete f.cmd.targetId;f.o.u=U;f.u.health--;f.s.units[V].position=P(1,1);f.v.health-=4;f.o.v=V;},p:probes([V,'health',6,5],[U,'power',null,1])},
 'sig_willow_rally.3.a':{setup:f=>{delete f.cmd.targetId;f.o.u=U;f.s.units[U].position=P(1,1);f.s.units[V].position=P(1,2);f.o.v=V;},p:probes([V,'power',1,null],[U,'power',null,1])}
};
function setup(id,on){let f=fx(id,on); variants[id].setup?.(f);return f}
function cmd(id,on,chosen){let f=setup(id,on);if(chosen&&on)return f.cmd;const q={...f.cmd};delete q.brambleSpell;return q}
const cases=Object.entries(variants).map(([id,v])=>({id,create:on=>setup(id,on).s,
positive:{commands:(_s,on)=>[cmd(id,on,true)],probes:v.p.map(({pool,id,field})=>({pool,id,field})),active:v.p.map(p=>p.on),control:v.p.map(p=>p.off)},
negative:{commands:(_s,on)=>[cmd(id,on,false)],probes:v.p.map(({pool,id,field})=>({pool,id,field})),active:v.p.map(p=>p.off),control:v.p.map(p=>p.off)}
}));
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
