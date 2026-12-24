import fs from 'node:fs';import {fx,E,P,O,U,V,J,A,W,mark,step,end,jab} from './bramble-common-fixtures.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../../private-progression/strict-stage.json',import.meta.url)));
const SM={sourceTeam:'S',expiresAfterSourceTurn:2},p=(id,field,on,off)=>({pool:'units',id,field,on,off});
const zone=P(2,-1);
const V2={
 'sig_pip_pocket.2.a':{setup:f=>{},follow:[end,step(A,P(3,-3))],p:[p(A,'health',5,3),p(A,'mark',SM,null)]},
 'sig_hazel_feast.2.a':{setup:f=>{delete f.cmd.targetId;f.o.u=U;f.o.p=P(1,1);f.s.units[V].position=P(0,2);},follow:[step(V,P(1,1))],p:[p(U,'shield',0,1),p(V,'shield',2,1)]},
 'sig_willow_rally.3.b':{setup:f=>{delete f.cmd.targetId;f.o.u=U;f.s.units[J].position=P(0,1);f.s.units[J].mark={...mark};f.o.p=P(1,1);},follow:[step(J,P(1,1))],p:[p(J,'mark',null,mark),p(U,'power',null,1)]},
 'sig_flint_bomb.2.a':{setup:f=>{f.s.units[W].position=P(1,-2);f.o.p=P(2,-2);},p:[p(A,'health',4,3),p(W,'health',3,3)]},
 'sig_flint_bomb.2.b':{setup:f=>{delete f.cmd.targetId;f.o.p=zone;f.s.zones=[{id:'test-mine',team:'N',sourceId:A,position:zone,kind:'mine',amount:2,expiresAfterOwnerTurn:3}];},control:f=>({...f.cmd,targetId:A,brambleSpell:undefined}),follow:[step(U,zone)],p:[p(U,'health',4,2),p(A,'health',5,3)]},
 'sig_flint_bomb.3.a':{setup:f=>{f.s.units[W].position=P(1,-2);f.o.u=W;f.o.p=zone;},follow:[end,step(A,zone)],p:[p(A,'health',2,3)]},
 'sig_tuck_ransom.2.b':{setup:f=>{},follow:[end,step(A,zone)],p:[p(A,'health',1,1)]},
 'sig_scout_ambush.1.a':{setup:f=>{delete f.cmd.targetId;f.o.p=zone;},control:f=>({...f.cmd,targetId:W,brambleSpell:undefined}),follow:[end,step(A,zone)],p:[p(A,'health',3,5)]},
 'sig_scout_ambush.2.b':{setup:f=>{},follow:[end,step(A,zone)],p:[p(A,'health',5,3),p(A,'mark',SM,null)]},
 'sig_scout_ambush.3.a':{setup:f=>{delete f.cmd.targetId;f.o.p=zone;f.o.how='disarm';},control:f=>({...f.cmd,targetId:W,brambleSpell:undefined}),follow:[end,step(A,zone)],p:[p(A,'health',3,5)]},
 'sig_scout_ambush.3.b':{setup:f=>{f.o.u=U;},p:[p(U,'shield',1,0),p(A,'health',4,3)]},
 'sig_burrow_trap.1.a':{setup:f=>{delete f.cmd.targetId;f.cmd.hex=zone;f.o.how='disarm';},follow:[step(U,zone),step(O,P(0,1)),end,step(A,P(2,-2))],p:[p(U,'health',4,4)]},
 'sig_burrow_trap.1.b':{setup:f=>{delete f.cmd.targetId;f.cmd.hex=zone;f.t.shield=1;},follow:[end,step(A,zone)],p:[p(A,'health',5,4),p(A,'shield',0,0),p(A,'mark',SM,null)]},
 'sig_burrow_trap.2.a':{setup:f=>{delete f.cmd.targetId;f.cmd.hex=zone;},follow:[end,step(A,zone)],p:[p(A,'health',5,3),p(A,'root',{untilOwnerTurn:2},null)]},
 'sig_nib_volley.3.a':{setup:f=>f.o.p=zone,follow:[end,step(A,zone)],p:[p(A,'health',2,2)]},
 'sig_kingnut_crown.1.b':{setup:f=>{delete f.cmd.targetId;f.o.v=A;},p:[p(A,'health',5,2),p(W,'health',1,1)]},
 'sig_kingnut_crown.2.a':{setup:f=>{delete f.cmd.targetId;f.o.u=U;f.s.units[V].position=P(1,1);},p:[p(V,'shield',1,0),p(J,'shield',0,1)]},
 'sig_kingnut_crown.2.b':{setup:f=>{delete f.cmd.targetId;f.o.u=U;f.s.units[W].position=P(3,-1);},p:[p(W,'health',1,4),p(O,'shield',0,1)]},
};
function setup(id,on){let f=fx(id,on);V2[id].setup(f);return f}
function cmds(id,on,selected,after){let f=setup(id,on),v=V2[id],cmd;if(on&&selected)cmd=f.cmd;else{cmd=v.control?v.control(f):{...f.cmd};delete cmd.brambleSpell;}return [cmd,...(after?v.follow||[]:[])]}
const cases=Object.entries(V2).filter(([id,v])=>v.p.some(x=>JSON.stringify(x.on)!==JSON.stringify(x.off))).map(([id,v])=>({id,create:on=>setup(id,on).s,positive:{commands:(_s,on)=>cmds(id,on,true,true),probes:v.p.map(({pool,id,field})=>({pool,id,field})),active:v.p.map(x=>x.on),control:v.p.map(x=>x.off)},negative:{commands:(_s,on)=>cmds(id,on,false,true),probes:v.p.map(({pool,id,field})=>({pool,id,field})),active:v.p.map(x=>x.off),control:v.p.map(x=>x.off)}}));
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
