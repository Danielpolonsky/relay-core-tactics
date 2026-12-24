import fs from 'node:fs';import assert from 'node:assert/strict';
import {E,xy,jab,step,end} from './strict-circuit-crew-fixture.mjs';
import {prepare} from './strict-circuit-crew-last-geometry.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../private-progression/strict-stage.json',import.meta.url),'utf8'));
const specs={
 'hook.2.b':[['h','shield',1,2],['u','shield',1,0],['h','position',xy(0,1),xy(0,-1)]],
 'bastion.1.a':[['u','position',xy(0,1),xy(0,2)]],
 'bastion.1.b':[['u','health',5,6],['u','position',xy(0,1),xy(0,2)]],
 'architect.1.a':[['building','position',xy(-2,1),xy(-1,-3)]],
 'architect.2.a':[['building','position',xy(0,0),xy(-1,-3)]],
 'architect.3.b':[['building','position',xy(0,0),xy(-1,-3)]],
 'spark.2.b':[['t','health',7,6]],
 'fuse.1.a':[['u','health',4,2],['h','health',4,3],['t','health',7,5]],
 'volt.2.a':[['u','shield',0,1]],
};
const cases=Object.entries(specs).map(([id,p])=>{
 const f=prepare(id,false),probes=p.map(([v,field])=>({pool:v==='building'?'buildings':'units',id:v==='building'?'S:b0':f[v].id,field}));
 const commands=(on,selected)=>{const f=prepare(id,on),cmds=selected&&on?f.active:f.control;
 // Timing substitutions are proven with a concrete intermediate resource difference and a
 // supplemental following legal action demonstrating the delayed budget is actually delivered.
 if(selected&&on&&['spark.2.b','fuse.1.a','volt.2.a'].includes(id)){
 const s=cmds.reduce((s,c)=>E.apply(s,c),f.s),next=id==='spark.2.b'?jab(f.u,f.t):id==='fuse.1.a'?end:step(f.u,xy(1,1)),n=E.apply(s,next);
 E.invariants(n);assert.deepEqual(n,E.apply(JSON.parse(JSON.stringify(s)),next));
 if(id==='spark.2.b')assert.equal(s.units[f.t.id].health-n.units[f.t.id].health,E.CH.spark.basicAttack+1);
 if(id==='fuse.1.a')assert.equal(s.units[f.t.id].health-n.units[f.t.id].health,2);
 if(id==='volt.2.a')assert.equal(n.units[f.u.id].shield,1);
 }
 return cmds;};
 const active=p.map(x=>x[2]),control=p.map(x=>x[3]);
 return {id,create:on=>prepare(id,on).s,positive:{commands:(_s,on)=>commands(on,true),probes,active,control},negative:{commands:(_s,on)=>commands(on,false),probes,active:control,control}};
});
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
