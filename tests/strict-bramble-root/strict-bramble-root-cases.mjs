import fs from 'node:fs';import assert from 'node:assert/strict';import {prep} from './root-bramble-fixture.mjs';import {E,at} from './strict-bramble-crew-travel-fixture.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../../private-progression/strict-stage.json',import.meta.url)));
const specs={
 // Real paid allied entry takes the movement shield.
 'pip.2.a':[['u','shield',0,1],['h','shield',1,0]],
 // Scamper crosses Hazel; subsequent selected legal return may cross Hazel, stock cannot.
 'pip.3.a':[['u','position',at(1,1),at(3,-1)]],
 // Enemy hits selected Pip, he retreats one hex and trades shield for exposure.
 'pip.3.b':[['u','position',at(0,1),at(1,0)],['u','health',1,2]],
 // The activated entrance permits actual single-helper crossing denied to stock.
 'burrow.1.a':[['h','position',at(-2,2),at(-1,1)]],
 // Three existing shields are full, reserved resource is not wasted; actual incoming hit protects one extra shield.
 'burrow.1.b':[['u','shield',2,1]],
 'burrow.2.a':[['u','shield',0,1],['h','shield',2,1]],
 // Mender heal delayed instead of immediate, independently prove the actual subsequent paid Move restores promised health.
 'willow.2.a':[['h','health',1,3]],
 // Actual cache pulse heals one before Mender; evolved Mender cleanses instead.
 'willow.2.b':[['h','health',2,3],['h','spores',1,2]],
 // Genuine Mender heal, spent Move, cast Safe Trail to ready it, crossing exact Willow tile then returning is not stock legal.
 'willow.3.a':[['h','position',at(0,2),at(1,2)]],
 // Forgo heal, ally actually enters vacated first patient's cell and obtains only one shield.
 'willow.3.b':[['h','health',1,3],['z','shield',1,0]],
};
const cases=Object.entries(specs).filter(([id])=>!process.env.FOCUS||process.env.FOCUS===id).map(([id,p])=>{
 const f=prep(id,false),probes=p.map(([v,field])=>({pool:'units',id:f[v].id,field}));
 if(['pip.3.a','burrow.1.a','willow.3.a'].includes(id)){const a=prep(id,true),b=prep(id,false);let s=b.s;for(let c of b.control.slice(0,-1)){s=E.apply(s,c);E.invariants(s)}assert.throws(()=>E.apply(s,a.active.at(-1)),'stock route must be illegal');}
 if(id==='willow.2.a'){for(let on of [true,false]){const c=prep(id,on);let s=c.s;for(let step of on?c.active:c.control)s=E.apply(s,step);s=E.apply(JSON.parse(JSON.stringify(s)),c.follow);E.invariants(s);assert.equal(s.units[c.h.id].health,3)}}
 const active=p.map(x=>x[2]),control=p.map(x=>x[3]);return {id,create:on=>prep(id,on).s,positive:{commands:(_s,on)=>on?prep(id,true).active:prep(id,false).control,probes,active,control},negative:{commands:()=>prep(id,false).control,probes,active:control,control}}
});
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
