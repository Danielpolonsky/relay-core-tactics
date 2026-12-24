import {make,E,S,P,end} from './structure-fixture.mjs';
const u=(id,field,on,off,before)=>({pool:'units',id,field,on,off,before}),b=(id,field,on,off,before)=>({pool:'buildings',id,field,on,off,before});
const V={
 // Root heals one now, banks one; patient moves out of reach to (1,2) while
 // Thorn is adjacent to him and still inside reach. Hook damages Thorn by two;
 // one conserved heal transfers from the bank to the actually wounded Thorn.
 'build_mycel_root.3.a':{prep:f=>{f.place('S:vesper',0,2,{health:1});f.place('S:thorn',1,1,{health:4});f.place('S:mycel',-2,2);f.place('N:hook',2,1);return[end,end,{type:'basic',action:'step',actorId:'S:vesper',path:[P(1,2)]},end,{type:'basic',action:'jab',actorId:'N:hook',targetId:'S:thorn'}]},probes:[u('S:vesper','health',2,3,1),u('S:thorn','health',3,2,4),u('S:vesper','position',P(1,2),P(1,2),P(0,2))]},
 // Root destroyed by two real 4-point Ram Jabs with bank remaining. Wounded
 // Vesper moves into the freed hex at next own turn and recovers one.
 'build_mycel_root.3.b':{prep:f=>{f.unit('S:thorn').health=2;f.unit('S:vesper').health=3;f.place('N:patch',0,-3);f.place('N:zip',3,-1);f.place('N:hook',-3,1);f.place('N:ram',1,-1);const jab={type:'basic',action:'jab',actorId:'N:ram',targetId:'S:b0'};return[end,end,end,jab,end,end,jab,end,{type:'basic',action:'step',actorId:'S:vesper',path:[P(0,0)]}]},probes:[u('S:vesper','health',4,3,3),b('S:b0','position',null,null,P(0,0))]},
};
function f(id,on){const x=make(id,on); x.commands=V[id].prep(x);return x}
const cases=Object.entries(V).map(([id,v])=>{const probes=v.probes.map(({pool,id,field})=>({pool,id,field}));return {id,create:on=>f(id,on).s,positive:{commands:(_s,on)=>{const x=f(id,on);return [x.build,...x.commands]},probes,active:v.probes.map(p=>p.on),control:v.probes.map(p=>p.off)},negative:{commands:(_s,on)=>[f(id,on).build],probes,active:v.probes.map(p=>p.before),control:v.probes.map(p=>p.before)}}});
export default {engine:E,rows:S.rows,rulesId:S.rules.id,cases,all:false};
