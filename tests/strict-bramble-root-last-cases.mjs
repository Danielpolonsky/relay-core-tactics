import fs from 'node:fs';import assert from 'node:assert/strict';import {prep} from './root-bramble-last-fixture.mjs';import {E,at} from './strict-bramble-crew-travel-fixture.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../private-progression/strict-stage.json',import.meta.url)));
const specs={
 // Molt's Armor reduces initial flanked hit leaving exactly one existing shield; Pip's real follow-up strips it before the ordinary 1-point Jab.
 'scrapper.2.a':[['t','health',3,4]],
 // Actual flanked KO earns loan; later enemy ram's Jab uses one existing lender shield, not new shield.
 'scrapper.3.b':[['u','health',3,2],['z','shield',0,1]],
 // Real travel spends printed shield on tunnel; lethal enemy Jab leaves one HP instead of destruction.
 'waykeeper.2.a':[['out','health',1,null],['u','shield',0,1]],
 // Second actual ally travel through same pair receives guard, then actual enemy hit deducts one less HP.
 'waykeeper.2.b':[['h','health',2,1],['u','shield',0,1]],
 // Actual travel and dismantle, then real Decoy Drey build from prior exit origin, inaccessible stock casting location.
 'waykeeper.3.a':[['S:b2','position',at(-1,-1),at(1,1)]]
};
const cases=Object.entries(specs).filter(([id])=>!process.env.FOCUS||process.env.FOCUS===id).map(([id,p])=>{
 const f=prep(id,false),probes=p.map(([v,field])=>f[v]?{pool:'units',id:f[v].id,field}:{pool:'buildings',id:v,field});
 if(id==='waykeeper.3.a'){let a=prep(id,true),b=prep(id,false),s=b.s;for(let c of b.control.slice(0,-1)){s=E.apply(s,c);E.invariants(s)}let c={...a.active.at(-1)};delete c.crewEvolution;assert.throws(()=>E.apply(s,c),'stock remote build should reject')}
 const active=p.map(x=>x[2]),control=p.map(x=>x[3]);return {id,create:on=>prep(id,on).s,positive:{commands:(_s,on)=>on?prep(id,true).active:prep(id,false).control,probes,active,control},negative:{commands:()=>prep(id,false).control,probes,active:control,control}}
});
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
