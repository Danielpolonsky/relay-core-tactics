import fs from 'node:fs';import assert from 'node:assert/strict';import {fx,E,P,O,U,V,J,A,W,step,end,go} from './bramble-common-fixtures.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../../private-progression/strict-stage.json',import.meta.url)));
const zone=P(2,-1),p=(id,field,on,off)=>({pool:'units',id,field,on,off});
function take(s,id){const key=Object.keys(s.cardInstances).find(k=>s.cardInstances[k].owner==='S'&&s.cardInstances[k].definitionId===id);for(const z of ['hand','drawPile','discardPile'])s.players.S[z]=s.players.S[z].filter(i=>i!==key);s.players.S.hand.push(key);return key;}
const V2={
 'sig_burrow_trap.1.a':{setup:f=>{delete f.cmd.targetId;f.cmd.hex=zone;f.o.how='disarm';f.dash=take(f.s,'cmd_dash');},follow:f=>[step(U,zone),{type:'play',cardId:f.dash,actorId:U,path:[P(3,-1)]},end,step(A,zone)],p:[p(A,'health',5,3)]},
 'sig_burrow_trap.2.b':{setup:f=>{delete f.cmd.targetId;f.cmd.hex=zone;f.o.direction=0;f.t.position=P(3,-1);},follow:f=>[end,step(A,zone)],p:[p(A,'health',5,3)]},
 'sig_burrow_trap.3.a':{setup:f=>{delete f.cmd.targetId;f.cmd.hex=zone;f.a.position=P(2,-2);},follow:f=>[end,end,end,end,step(O,zone)],p:[p(O,'shield',1,0)]},
 'sig_flint_bomb.3.b':{setup:f=>{f.s.units[W].position=P(1,-2);f.s.units[W].health=1;f.o.u=W;const tr=f.s.cardInstances[f.cardId].training;f.s.cardInstances[f.cardId].training={...tr,stats:{'effect.ops.1.amount':2}};},follow:f=>[end,step(A,P(1,-2))],p:[p(A,'health',2,3),p(W,'health',0,0)]}
};
function setup(id,on){let f=fx(id,on);V2[id].setup(f);return f}
function cmds(id,on,yes){let f=setup(id,on),v=V2[id],c={...f.cmd};if(!on||!yes)delete c.brambleSpell;
 if(id==='sig_burrow_trap.2.b'&&on&&yes){const start=structuredClone(f.s);start.units[A].position=P(1,-1);let r=go(start,c);r=go(r,end);r=go(r,step(A,zone));assert.equal(r.units[A].health,3,'valid directional entry still triggers');}
 return [c,...v.follow(f)];}
const cases=Object.entries(V2).map(([id,v])=>({id,create:on=>setup(id,on).s,positive:{commands:(_s,on)=>cmds(id,on,true),probes:v.p.map(({pool,id,field})=>({pool,id,field})),active:v.p.map(x=>x.on),control:v.p.map(x=>x.off)},negative:{commands:(_s,on)=>cmds(id,on,false),probes:v.p.map(({pool,id,field})=>({pool,id,field})),active:v.p.map(x=>x.off),control:v.p.map(x=>x.off)}}));
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
