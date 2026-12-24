import fs from 'node:fs';import {fx,E,P} from './strict-bramble-owned-fixture.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../../private-progression/strict-stage.json',import.meta.url)));
const A='N:coil',U='S:dart',V='S:scrapper',mark={sourceTeam:'N',expiresAfterSourceTurn:8},sm={sourceTeam:'S',expiresAfterSourceTurn:2},end={type:'end'};
const step=(id,q,r)=>({type:'basic',action:'step',actorId:id,path:[P(q,r)]}),jab=(id,t)=>({type:'basic',action:'jab',actorId:id,targetId:t});
const u=(id,field,on,off)=>({pool:'units',id,field,on,off}),player=(field,on,off)=>({pool:'players',id:'S',field,on,off});
const hand=['S:c3','S:c11','S:c8','S:c2'],draw=['S:c1','S:c5','S:c13','S:c7','S:c10','S:c4','S:c6','S:c12','S:c9'];
const V2={
 'sig_scout_signal.1.a':{normal:{targetId:A},p:[player('hand',[...hand,'S:c5'],[...hand,'S:c1']),player('drawPile',[...draw.slice(2),'S:c1'],draw.slice(1))]},
 'sig_scout_signal.1.b':{normal:{targetId:A},p:[player('hand',hand,[...hand,'S:c1']),player('drawPile',['S:c5','S:c1',...draw.slice(2)],draw.slice(1))]},
 'sig_pip_scamper.1.a':{normal:{path:[P(0,-1)]},p:[u('S:pip','position',P(3,0),P(0,-1))]},
 'sig_nib_cache.1.a':{normal:{},follow:[step('S:nib',0,-1),step(V,0,0)],p:[u('S:nib','shield',0,1),u(V,'shield',1,0)]},
 'sig_nib_cache.2.a':{normal:{},follow:[end,step(A,2,-1)],p:[u(A,'mark',sm,null),u('S:nib','shield',0,1)]},
 'sig_nib_cache.2.b':{normal:{},prepare:f=>{f.v.position=P(1,2);},selected:{p:P(2,1)},follow:[step(V,2,1)],p:[u(V,'shield',1,0),u('S:nib','shield',0,1)]},
 'sig_nib_cache.3.a':{normal:{},prepare:f=>{f.v.mark=mark;},follow:[step(V,2,-1)],p:[u(V,'mark',null,mark),u('S:nib','shield',0,1)]},
 'sig_tuck_rob.2.b':{normal:{targetId:A},follow:[step(V,2,-1)],p:[u(V,'shield',2,0),u('S:tuck','shield',0,2)]},
 'sig_tuck_rob.3.a':{normal:{targetId:A},selected:{x:P(-1,0)},p:[u('S:tuck','position',P(-1,0),P(0,0))]},
 'sig_hazel_harvest.3.a':{normal:{targetId:U},prepare:f=>{f.z.health=1;f.a.bramble={reserve:{id:V,until:f.s.globalTurn+1}}},follow:[end,end],p:[u(V,'health',4,3)]},
 'sig_hazel_harvest.3.b':{normal:{targetId:U},follow:[step(U,-1,2),step(V,0,1)],p:[u(U,'health',1,3),u(V,'health',5,3)]},
 'sig_scout_signal.2.a':{normal:{targetId:A},follow:[end,step(A,2,-1)],p:[u(A,'mark',sm,sm)]},
 'sig_scout_signal.3.a':{normal:{targetId:A},follow:[end,end],p:[u(V,'shield',1,0)]},
 'sig_oak_shelter.1.b':{normal:{},follow:[step(U,0,1)],p:[u(U,'shield',2,0),u('S:oak','shield',0,2)]},
 'sig_oak_shelter.2.a':{normal:{},prepare:f=>{f.f.position=P(-1,-1);},follow:[end,jab(A,'cache')],p:[{pool:'buildings',id:'cache',field:'health',on:2,off:null},u(U,'shield',0,2)]},
 'sig_oak_shelter.3.a':{normal:{},prepare:f=>{f.f.position=P(1,1);},follow:[end,jab(A,U)],p:[u(V,'shield',3,2),u('S:oak','shield',2,3)]},
 'sig_willow_trail.2.b':{normal:{targetId:U},follow:[step(U,0,2)],p:[u(U,'mark',null,mark),u('S:willow','mark',mark,null)]},
 'sig_willow_trail.2.a':{normal:{targetId:U},follow:[step(U,0,2)],p:[u(U,'basicMoveTurn',null,1)]},
 'sig_kingnut_decree.2.a':{normal:{targetId:U},prepare:f=>{f.f.position=P(1,1);},follow:[jab(U,A)],p:[u(U,'basicJabTurn',null,1)]},
 'sig_maple_trade.3.b':{normal:{targetId:A},follow:[end,step(A,0,-1)],p:[u('S:maple','position',P(1,-1),P(1,-1)),u(A,'position',P(0,0),P(0,-1))]},
};
function setup(id,on){let f=fx(id,on);V2[id].prepare?.(f);return f}
function cmds(id,on,chosen,after){let f=setup(id,on),v=V2[id];let c=on&&chosen?{...f.cmd,bown:{...f.cmd.bown,...v.selected}}:{type:'play',mode:'printed',actorId:f.a.id,cardId:f.cardId,...v.normal};return [c,...(after?v.follow||[]:[])]}
const cases=Object.entries(V2).filter(([id])=>id==='sig_oak_shelter.2.a').map(([id,v])=>({id,create:on=>setup(id,on).s,positive:{commands:(_s,on)=>cmds(id,on,true,true),probes:v.p.map(({pool,id,field})=>({pool,id,field})),active:v.p.map(x=>x.on),control:v.p.map(x=>x.off)},negative:{commands:(_s,on)=>cmds(id,on,false,true),probes:v.p.map(({pool,id,field})=>({pool,id,field})),active:v.p.map(x=>x.off),control:v.p.map(x=>x.off)}}));
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
