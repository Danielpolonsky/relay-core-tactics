import {make,E,S,P,end} from './structure-fixture.mjs';
const M={sourceTeam:'N',expiresAfterSourceTurn:10};
const distant=f=>{f.place('N:patch',0,-4);f.place('N:zip',3,-1);f.place('N:hook',-3,1);f.place('N:ram',1,-4);};
const rifle=(f,id)=>{f.place(id,1,0);};
const u=(id,field,on,off,before)=>({pool:'units',id,field,on,off,before});
const V={
 'build_spore_organ.1.a':{prep:f=>{f.place('N:patch',0,-3);f.place('N:zip',1,-2);f.place('N:hook',-1,-1);f.place('N:ram',2,-3)},probes:[u('N:patch','spores',1,0,0),u('N:zip','spores',0,1,0),u('N:hook','spores',0,1,0)]},
 'build_spore_organ.1.b':{prep:distant,extra:[end,{type:'basic',action:'step',actorId:'N:zip',path:[P(2,-1),P(1,0)]}],probes:[u('N:zip','spores',1,0,0),u('N:zip','position',P(1,0),P(1,0),P(3,-1))]},
 'build_spore_organ.2.a':{prep:f=>f.unit('S:vesper').spores=1,probes:[u('S:vesper','spores',0,1,1),u('N:hook','spores',0,1,0),u('N:zip','spores',1,1,0)]},
 'build_spore_organ.2.b':{prep:f=>f.unit('S:vesper').mark=M,probes:[u('S:vesper','mark',null,M,M),u('N:hook','spores',0,1,0)]},
 'build_spore_organ.3.a':{prep:distant,extra:[end,{type:'basic',action:'step',actorId:'N:zip',path:[P(2,-1)]}],probes:[u('N:zip','spores',1,0,0),u('N:zip','position',P(2,-1),P(2,-1),P(3,-1))]},
 'build_spore_organ.3.b':{prep:f=>{f.unit('N:hook').spores=3;f.unit('N:patch').spores=3},probes:[u('N:hook','spores',2,3,3),u('N:ram','spores',1,1,0),u('N:zip','spores',0,1,0)]},
 // Both patients are two HP short, but Mycel has least shield; Grafter's ordinary
 // neighboring structure passive separately grants one health at activation.
 'build_mycel_root.1.a':{prep:f=>{f.unit('S:grafter').health=2;f.unit('S:grafter').shield=1;f.unit('S:mycel').health=4;},probes:[u('S:mycel','health',6,4,4),u('S:grafter','health',3,4,2)]},
 // Full printed heal is saved until two-point Jab lands, avoiding ordinary heal overflow.
 'build_mycel_root.1.b':{prep:f=>{f.unit('S:mycel').health=5;rifle(f,'N:hook')},extra:[end,{type:'basic',action:'jab',actorId:'N:hook',targetId:'S:mycel'}],probes:[u('S:mycel','health',5,4,5)]},
 // Half-health patient trades the printed 2-point heal for a guard. Patch's one-point jab is entirely prevented.
 'build_mycel_root.2.a':{prep:f=>{f.unit('S:mycel').health=3;rifle(f,'N:patch')},extra:[end,{type:'basic',action:'jab',actorId:'N:patch',targetId:'S:mycel'}],probes:[u('S:mycel','health',3,4,3)]},
};
function f(id,on){const x=make(id,on); V[id].prep(x);return x;}
const cases=Object.entries(V).map(([id,v])=>{const probes=v.probes.map(({pool,id,field})=>({pool,id,field}));return {id,create:on=>f(id,on).s,positive:{commands:(_s,on)=>[f(id,on).build,end,end,...(v.extra||[])],probes,active:v.probes.map(p=>p.on),control:v.probes.map(p=>p.off)},negative:{commands:(_s,on)=>[f(id,on).build],probes,active:v.probes.map(p=>p.before),control:v.probes.map(p=>p.before)}}});
export default {engine:E,rows:S.rows,rulesId:S.rules.id,cases,all:false};
