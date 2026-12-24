import fs from 'node:fs';import assert from 'node:assert/strict';
import {E,xy,step} from './strict-circuit-crew-fixture.mjs';
import {prepare as share} from './strict-circuit-crew-geometry.mjs';
import {prepare as life} from './strict-circuit-crew-lifecycle-geometry.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../private-progression/strict-stage.json',import.meta.url),'utf8'));
const cases=[];
for(const [id,p] of [
 ['coil.2.b',[['S:coil','shield',2,3],['S:zip','shield',1,0],['S:patch','shield',0,1]]],
 ['loom.2.a',[['S:volt','shield',1,0],['S:patch','shield',0,1]]]
]){
 const probes=p.map(([id,field])=>({pool:'units',id,field}));function commands(on,sel){const f=share(id,on);assert.throws(()=>E.apply(f.s,f.plain[0]),/Shield is full/);if(!on)assert.throws(()=>E.apply(f.s,f.commands[0]));const stock=E.legalActions(f.s,{cardId:f.plain[0].cardId}).find(x=>!x.circuit&&x.actorId==='S:patch');assert.ok(stock);return sel&&on?f.commands:[stock];}
 const active=p.map(x=>x[2]),control=p.map(x=>x[3]);cases.push({id,create:on=>share(id,on).s,positive:{commands:(_s,on)=>commands(on,true),probes,active,control},negative:{commands:(_s,on)=>commands(on,false),probes,active:control,control}});
}
for(const id of ['rook.1.a','rook.1.b','rook.2.a','rook.2.b']){
 const f=life(id,false),banner=id==='rook.1.b'||id==='rook.2.a',probe={pool:'units',id:banner?f.h.id:f.u.id,field:banner?'shield':'position'};
 function commands(on,sel){const f=life(id,on);const a=sel&&on?f.active:f.control;
 if(banner){const first=E.apply(f.s,a[0]),desired=step(f.h,f.t.position),fallback=step(f.h,xy(1,-1));
 if(id==='rook.1.b'&&!(sel&&on)){assert.throws(()=>E.apply(first,desired));return [...a,fallback];}
 return [...a,desired];
 }
 if(id==='rook.2.b'&&on&&sel){const n=E.apply(f.s,a[0]),m=E.apply(n,step(f.h,xy(1,-1)));assert.deepEqual(m.units[f.u.id].position,f.t.position);assert.deepEqual(m,E.apply(JSON.parse(JSON.stringify(n)),step(f.h,xy(1,-1))));E.invariants(m);}
 return a;
 }
 const active=[banner?2:xy(0,1)],control=[banner?1:xy(0,0)];
 cases.push({id,create:on=>life(id,on).s,positive:{commands:(_s,on)=>commands(on,true),probes:[probe],active,control},negative:{commands:(_s,on)=>commands(on,false),probes:[probe],active:control,control}});
}
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
