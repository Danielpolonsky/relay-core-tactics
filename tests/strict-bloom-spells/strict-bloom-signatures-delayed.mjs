import assert from 'node:assert/strict';import S from '../../private-progression/strict-stage.json' with {type:'json'};import {start,E,P,end} from './signature-delay-fixture.mjs';
const prep={
 'sig_mycel_web.2.b':(f,on)=>{let {A,W,T,V,F}=f;f.place(W,-1,0,{spores:1});f.b.position=P(-1,1);f.place(f.G,-1,2);f.place(T,0,-1,{spores:1});f.place(V,1,-1,{spores:1});f.place(F,2,1);return [f.cast({}, {v:A.id}),f.jab(A,W),f.step(A,[P(1,0)])]},
 'sig_mycel_web.3.a':(f,on)=>{let {A,F,G,Q}=f;f.place(F,0,2,{health:2});f.place(G,0,3,{health:1});f.place(Q,1,0);A.bloomSpellTrace.mender={target:F.id,turn:f.s.globalTurn};return[f.cast(),end,end]},
 'sig_mycel_web.3.b':f=>{let {A,T}=f;T.spores=1;T.shield=1;return[f.cast({}, {v:A.id}),end,f.jab(T,A)]},
 'sig_mycel_grow.3.a':f=>{let {T,V,W,J}=f;T.spores=1;V.spores=0;W.spores=0;J.spores=1;return[f.cast({}, {b:f.b.id,v:J.id}),end,end]},
 'sig_mycel_grow.3.b':f=>{let {A,F,G,Q}=f;F.health=1;Q.health=1;f.place(Q,0,2);f.place(G,-2,2);return[f.cast({}, {b:f.b.id,v:F.id}),f.step(Q,[P(0,1),P(-1,1)])]},
 'sig_leech_drain.3.a':f=>{f.A.bloomLeechBank=1;f.A.health=3;f.G.health=2;f.T.health=4;f.T.spores=1;return[f.cast({targetId:f.T.id},{v:f.G.id})]},
 'sig_leech_drain.3.b':f=>{let {A,F,T,V}=f;T.health=1;f.place(V,3,-1);f.place(F,1,-1);return[f.cast({targetId:T.id}),f.step(F,[P(0,-1)])]},
 'sig_leech_harvest.3.a':f=>{let {A,F,G,Q,T}=f;T.spores=2;G.health=1;f.place(Q,1,2,{health:1});return[f.cast({targetId:T.id},{v:G.id}),f.step(Q,[P(1,1)])]},
 'sig_leech_harvest.3.b':f=>{let {A,F,T,V}=f;T.spores=2;f.place(F,1,0);f.place(V,1,-1);return[f.cast({targetId:T.id},{v:F.id}),end,f.jab(V,F)]},
 'sig_thorn_snare.1.a':(f,on)=>{let {A,V}=f;V.shield=1;return[f.cast({targetId:V.id},{hex:P(2,-1)}),end,...on?[f.step(V,[P(2,-1)])]:[]]},
 'sig_thorn_snare.2.b':(f,on)=>{let {A,V}=f;return[f.cast({targetId:V.id}),end,...on?[f.step(V,[P(2,-1)])]:[]]},
 'sig_thorn_snare.3.a':f=>{let {T,V}=f;f.place(V,2,-1);T.shield=1;let shove=f.hand('cmd_shove');return[f.cast({targetId:T.id},{hex:P(1,-1)}),{type:'play',actorId:f.A.id,cardId:shove,targetId:T.id},end,f.step(V,[P(1,-1)])]},
 'sig_thorn_barb.2.b':f=>{let {T,V}=f;T.spores=1;f.place(f.J,2,-3);return[f.cast({targetId:T.id},{hex:P(1,-2)}),end,f.step(V,[P(1,-2)])]},
 'sig_maw_bite.3.b':f=>{let {T,W}=f;f.place(W,-1,0);f.b.position=P(-1,-1);return[f.cast({targetId:T.id}),end,f.jab(W,f.A)]},

 'sig_maw_tug.1.a':(f,on)=>{f.place(f.T,0,-3);f.place(f.V,2,-2);f.place(f.W,-1,-1);f.place(f.J,3,-2);return[f.cast({targetId:f.T.id},{steps:1})]},
 'sig_maw_tug.1.b':(f,on)=>{f.place(f.T,0,-2);f.place(f.V,2,1);f.place(f.W,2,-1);f.place(f.J,2,-2);f.place(f.G,1,-2);return[f.cast({targetId:f.T.id},{b:f.b.id,hex:P(0,1)}),end,f.step(f.V,[P(1,1),P(0,1)])]},
 'sig_maw_tug.2.a':(f,on)=>{f.place(f.T,0,-2);f.place(f.V,-1,0);f.place(f.W,2,-1);f.place(f.J,2,-2);f.place(f.G,1,-2);return[f.cast({targetId:f.T.id},{hex:P(0,-2)}),end,f.step(f.V,[P(-1,-1),P(0,-2)])]},
 'sig_maw_tug.3.a':(f,on)=>{f.place(f.F,0,2);f.place(f.T,0,-2);f.place(f.V,-1,0);f.place(f.W,2,-1);f.place(f.J,2,-2);f.place(f.G,1,-2);return[f.cast({targetId:on?f.F.id:f.T.id})]},
 'sig_maw_tug.3.b':(f,on)=>{f.place(f.T,0,-2);f.place(f.V,-1,0);f.place(f.W,2,-1);f.place(f.J,2,-2);f.place(f.G,1,-2);return[f.cast({targetId:f.T.id}),end,f.step(f.T,[on?P(0,-3):P(0,-2)])]},
};

// Hand-reviewed resource outcomes based on equal base printed budgets and fixed
// fixture geometry. Actual delayed effects only: no escrow/log fields are probes.
const u=(id,field,on,off)=>({pool:'units',id,field,on,off}),p=(id,field,on,off)=>({pool:'players',id,field,on,off}),R1={untilOwnerTurn:1},R2={untilOwnerTurn:2};
const V={
 // Counterfire spends the ordinary immediate shield. Deferred shield remains
 // available until the later lawful movement adjacent to a new infected enemy.
 'sig_mycel_web.2.b':[u('S:mycel','shield',1,0),u('S:mycel','position',P(1,0),P(1,0))],
 // Ordinary web does not reach Thorn at distance3; traveling center heals one,
 // then actual next-turn Mender anchor heals one more.
 'sig_mycel_web.3.a':[u('S:thorn','health',3,1),u('S:vesper','health',3,3)],
 // One excess printed heal becomes nutrient. Infected adjacent Patch's paid
 // Jab causes the reserved single shield strip, ordinary leaves its shield.
 'sig_mycel_web.3.b':[u('N:patch','shield',0,1),u('S:mycel','health',6,6)],
 // One Spore dose held from Ram's growth; next organ pulse transfers it to
 // Hook instead of wasted or duplicating it.
 'sig_mycel_grow.3.a':[u('N:hook','spores',2,1),u('N:ram','spores',2,3)],
 // Thorn gives up one of its shields. Wisp crosses actual organ boundary
 // and receives that dose in addition to normal Quick Cover.
 'sig_mycel_grow.3.b':[u('S:thorn','shield',0,1),u('S:wisp','shield',3,2)],
 // Real Drain delivers stored transfusion to selected wounded Thorn on actual
 // health damage. Independent check below proves zero-damage retention.
 'sig_leech_drain.3.a':[u('S:thorn','health',3,2),u('S:leech','health',5,5),u('N:patch','health',2,2)],
 // Full-health Leech's lethal hit yields unused shield pickup, then
 // allied Vesper steps into the vacated victim hex.
 'sig_leech_drain.3.b':[u('S:vesper','shield',1,0),u('N:patch','health',0,0)],
 // One unused heal transferred from wounded Prism to Wisp crossing radius.
 'sig_leech_harvest.3.a':[u('S:prism','health',2,3),u('S:wisp','health',2,1)],
 'sig_leech_harvest.3.b':[u('S:thorn','health',6,5)],
 // A lawful move remains beside tether; ordinary rooted control must stay.
 'sig_thorn_snare.1.a':[u('N:zip','position',P(2,-1),P(1,-1)),u('N:zip','root',null,R1)],
 // Voluntary paid attempt is consumed without moving and triggers later root.
 'sig_thorn_snare.2.b':[u('N:zip','position',P(1,-1),P(1,-1)),u('N:zip','root',R2,R1),p('N','energy',1,2)],
 // Friendly forced shove takes original host beyond restraint; the next
 // enemy enters the escaped tether anchor and receives remaining root.
 'sig_thorn_snare.3.a':[u('N:zip','root',R1,null),u('N:patch','root',null,R1)],
 // Thorn's printed one damage remains on primary, two bonus damage is
 // conserved in a visible trap and lands when Zip actually enters.
 'sig_thorn_barb.2.b':[u('N:patch','health',4,2),u('N:zip','health',2,4)],
 // Full-health Maw banked one unused drain point, triggered by Hook's paid Jab.
 'sig_maw_bite.3.b':[u('S:maw','health',8,7),u('N:patch','health',2,2)],
 // Two available legal pull steps, select one vs ordinary maximum two.
 'sig_maw_tug.1.a':[u('N:patch','position',P(0,-2),P(0,-1)),u('N:patch','spores',1,1)],
 // One conserved spore on friendly structure's neighboring hex taken by actual entrant.
 'sig_maw_tug.1.b':[u('N:patch','spores',0,1),u('N:zip','spores',1,0)],
 // One conserved spore on actual vacated pull hex.
 'sig_maw_tug.2.a':[u('N:patch','spores',0,1),u('N:zip','spores',1,0)],
 // Ally target itself is legal only under choice; ordinary lawful enemy pull as control.
 'sig_maw_tug.3.a':[u('S:thorn','position',P(0,1),P(0,2)),u('N:patch','position',P(0,-2),P(0,-1)),u('N:patch','spores',0,1)],
 // Enemy moves one cell away on aligned line; conserved pull only now
 // resolves two steps, rather than normal immediate pull then later step.
 'sig_maw_tug.3.b':[u('N:patch','position',P(0,-1),P(0,-2)),u('N:patch','spores',0,1)]
};
function f(id,on){const x=start(id,on,8,id.startsWith('sig_maw_tug')?1:0);x.commands=prep[id](x,on);return x;}
for(const id of ['sig_thorn_snare.1.a','sig_thorn_snare.2.b']){const a=f(id,true),b=f(id,false);let q=E.apply(E.apply(b.s,b.commands[0]),end);assert.throws(()=>E.apply(q,a.commands[2]),'Root must reject the same attempted path');if(id.endsWith('1.a')){const z=E.apply(E.apply(a.s,a.commands[0]),end);assert.throws(()=>E.apply(z,a.step(a.V,[P(1,-2),P(1,-3)])),'Tether refuses leaving adjacency')}}
{
 const a=start('sig_leech_drain.3.a',true,8,0);a.A.bloomLeechBank=1;a.A.health=3;a.G.health=2;a.T.health=4;a.T.shield=3;a.T.spores=0;const cmd=a.cast({targetId:a.T.id},{v:a.G.id}),q=E.apply(a.s,cmd);E.invariants(q);assert.equal(q.units[a.T.id].health,4);assert.equal(q.units[a.G.id].health,2);assert.equal(q.units[a.A.id].bloomLeechBank,1,'Never lose bank on an actual shield-only Drain');
}
{
 const a=f('sig_maw_tug.3.a',true),b=f('sig_maw_tug.3.a',false);assert.throws(()=>E.apply(b.s,b.plain({targetId:a.F.id})));
}
const cases=Object.entries(V).map(([id,v])=>{const probes=v.map(({pool,id,field})=>({pool,id,field})),control=v.map(p=>p.off);return {id,create:on=>f(id,on).s,positive:{commands:(_s,on)=>f(id,on).commands,probes,active:v.map(p=>p.on),control},negative:{commands:()=>f(id,false).commands,probes,active:control,control}}});
export default {engine:E,rows:S.rows,rulesId:S.rules.id,cases,all:false};
