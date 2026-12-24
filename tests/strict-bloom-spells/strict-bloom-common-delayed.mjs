import assert from 'node:assert/strict';import {baseFixture,E,S,P,A,F,G,T,V,H,end} from './common-delay-fixture.mjs';
const z='N:ram',M={sourceTeam:'S',expiresAfterSourceTurn:2},R={untilOwnerTurn:1};
const u=(id,field,on,off,negative)=>({pool:'units',id,field,on,off,negative});
const shove=f=>({type:'play',actorId:A,cardId:f.shove,targetId:T});
const Vals={
 // Bury the two printed spores on a cell then push actual carrier off. A different
 // enemy enters the freed cell and collects both, rather than initial host hitting cap.
 'fac_seed.2.a':{prep:f=>[f.cast({kind:'bury'},T),shove(f),end,f.step(V,[P(0,-1)])],probes:[u(T,'spores',2,3,3),u(V,'spores',3,1,1)]},
 // Split 2 spores between immediate and eventual paid primary Jab. A Rupture
 // before the Jab is one damage smaller because only one Spore has arrived.
 'fac_seed.2.b':{prep:f=>{f.place(T,0,-3);f.place(z,0,-1);let rupture=f.hand('fac_rupture');return[f.cast({kind:'incubate'},z),{type:'play',actorId:A,cardId:rupture,targetId:z},f.jab(A,z)]},probes:[u(z,'health',3,2,7),u(z,'spores',1,0,2)]},
 // At full HP, ordinary heal is wasted; after actual retaliatory hit one
 // delayed printed heal restores Mycel completely instead of leaving 5 HP.
 'fac_bloom.1.b':{prep:f=>{f.place(H,-1,0);return[f.cast({kind:'deferHeal'}),f.jab(A,H)]},probes:[u(A,'health',6,5,6),u(H,'health',5,5,6)]},
 // Host growth held, one dose goes to a different enemy stepping adjacent.
 'fac_bloom.2.b':{prep:f=>[f.cast({kind:'drop',host:T,hex:P(1,-2)}),end,f.step(V,[P(1,-2)])],probes:[u(T,'spores',2,3,3),u(V,'spores',3,2,2)]},
 'fac_bloom.3.a':{prep:f=>[f.cast({kind:'wake',host:T}),shove(f),end,f.step(V,[P(0,-1)])],probes:[u(T,'spores',2,3,3),u(V,'spores',3,2,2)]},
 // Reduced primary still kills 2-HP patch; a different entrant obtains the one preserved dose.
 'fac_rupture.2.b':{prep:f=>{f.unit(T).health=2;return[f.cast({kind:'trace',hex:P(1,-2)},T),end,f.step(V,[P(1,-2)])]},probes:[u(T,'health',0,0,0),u(V,'spores',2,1,1)]},
 // Primary survives at one; separate adjacent field hits a different enemy for consumed-spore bonus.
 'fac_rupture.3.a':{prep:f=>{f.unit(T).health=2;return[f.cast({kind:'spare',hex:P(1,-2)},T),end,f.step(V,[P(1,-2)])]},probes:[u(T,'health',1,0,0),u(V,'health',2,4,4)]},
 // Delayed warning is disarmed by an actual paid voluntary movement.
 'fac_rupture.3.b':{prep:f=>[f.cast({kind:'telegraph'},T),end,f.step(T,[P(0,-2)]),end],probes:[u(T,'health',5,1,1),u(T,'spores',0,0,0)]},
 // One printed area hit withheld, then used by a different outside enemy
 // entering the visible chosen field. Spore side remains immediate.
 'fac_miasma.3.a':{prep:f=>[f.cast({kind:'trap',hex:P(2,-1)}),end,f.step(z,[P(2,-1)])],probes:[u(z,'health',6,7,7),u(T,'health',5,4,4),u(T,'spores',3,3,3)]},
 // Empty area at creation, only the later occupant gains one unused dose.
 'fac_miasma.3.b':{prep:f=>{f.place(T,0,-3);f.place(V,2,-3);return[f.cast({kind:'empty',hex:P(2,-1)}),end,f.step(z,[P(2,-1)])]},probes:[u(z,'spores',1,0,0),u(z,'health',7,7,7)]},
 // Rooted legal ordinary control cannot move; alternate allows a lawful
 // shorter step. Independent rejected-path checks below verify restrictions.
 'fac_tendrils.1.a':{prep:(f,on)=>[f.cast({kind:'leash'},V),end,...on?[f.step(V,[P(1,-2)])]:[]],probes:[u(V,'position',P(1,-2),P(1,-1),P(1,-1)),u(V,'root',null,R,R)]},
 'fac_tendrils.1.b':{prep:(f,on)=>[f.cast({kind:'slow'},V),end,...on?[f.step(V,[P(1,-2),P(1,-3)])]:[]],probes:[u(V,'position',P(1,-3),P(1,-1),P(1,-1)),u(V,'root',null,R,R)]},
 // Distinct adjacent opponents suffer paid health hits. First root released
 // only once both are hit, one existing Spore becomes mark.
 'fac_tendrils.3.a':{prep:f=>[f.cast({kind:'link',peer:T},V),f.jab(G,V),f.jab(A,T)],probes:[u(V,'root',null,R,R),u(V,'spores',0,1,1),u(V,'mark',M,null,null)]},
 'fac_tendrils.3.b':{prep:(f,on)=>{f.unit(V).shield=1;return[f.cast({kind:'tax'},V),end,...on?[f.step(V,[P(1,-2)])]:[]]},probes:[u(V,'position',P(1,-2),P(1,-1),P(1,-1)),u(V,'spores',0,1,1),u(V,'shield',1,1,1),u(V,'root',null,R,R)]},
};
function f(id,on){const x=baseFixture(id,on);x.commands=Vals[id].prep(x,on);return x;}
for(const id of ['fac_tendrils.1.a','fac_tendrils.1.b','fac_tendrils.3.b']){
 const a=f(id,true),b=f(id,false),s=E.apply(E.apply(a.s,a.commands[0]),end),plain=E.apply(E.apply(b.s,b.commands[0]),end);
 assert.throws(()=>E.apply(plain,a.commands[2]),'Ordinary Root must refuse the same paid path');
 if(id.endsWith('1.a'))assert.throws(()=>E.apply(s,a.step(V,[P(1,-2),P(1,-3)])));
 if(id.endsWith('1.b'))assert.throws(()=>E.apply(s,a.step(V,[P(1,-2),P(1,-3),P(1,-4)])));
}
const cases=Object.entries(Vals).map(([id,v])=>{const probes=v.probes.map(({pool,id,field})=>({pool,id,field}));return {id,create:on=>f(id,on).s,positive:{commands:(_s,on)=>f(id,on).commands,probes,active:v.probes.map(p=>p.on),control:v.probes.map(p=>p.off)},negative:{commands:(_s,on)=>f(id,false).commands.slice(0,1),probes,active:v.probes.map(p=>p.negative),control:v.probes.map(p=>p.negative)}}});
export default {engine:E,rows:S.rows,rulesId:S.rules.id,cases,all:false};
