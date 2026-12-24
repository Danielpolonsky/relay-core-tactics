import fs from 'node:fs';import assert from 'node:assert/strict';
import {E,fx,xy,hand,jab,end} from './strict-circuit-crew-fixture.mjs';
import {fx as voltFixture} from './strict-circuit-crew-volt-fixture.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../private-progression/strict-stage.json',import.meta.url),'utf8'));
const cases=[];
{
 const id='fuse.2.a';
 function prepare(on){const f=fx('fuse.1.a',on?[id]:[],true),{s,u,h,t}=f;t.shield=2;const burst={...hand(s,u,'sig_scatterburst'),hex:xy(1,1)},armed={...burst,circuit:{id:'fuse.1.a',ownerId:u.id}},pre=[{type:'end',circuitOrder:{id,ownerId:u.id,hex:xy(1,1)}},jab(t,u),end],stock=[end,jab(t,u),end];return {...f,burst,armed,pre,stock};}
 const create=on=>prepare(on).s,probes=[{pool:'units',id:'N:ram',field:'shield'},{pool:'units',id:'S:zip',field:'health'}];
 function commands(on,selected){const f=prepare(on),pre=selected&&on?f.pre:f.stock,cmds=[...pre,selected&&on?f.armed:f.burst];
 const state=pre.reduce((s,c)=>E.apply(s,c),f.s);
 if(selected&&on){const n=E.apply(state,f.armed),later=E.apply(n,end);E.invariants(later);assert.deepEqual(later,E.apply(JSON.parse(JSON.stringify(n)),end));assert.equal(n.units[f.h.id].health-later.units[f.h.id].health,1);}
 else assert.throws(()=>E.apply(state,f.armed));
 return cmds;}
 cases.push({id,create,positive:{commands:(_s,on)=>commands(on,true),probes,active:[2,4],control:[1,3]},negative:{commands:(_s,on)=>commands(on,false),probes,active:[1,3],control:[1,3]}});
}
{
 const id='volt.2.b';
 function prepare(on){return voltFixture(id,[],on);}
 const probes=[{pool:'units',id:'S:volt',field:'shield'}];
 function commands(on,selected){const f=prepare(on),cmds=[selected&&on?{type:'end',circuitOrder:{id,ownerId:f.u.id}}:end,end];if(selected&&on){
 const n=cmds.reduce((s,c)=>E.apply(s,c),f.s),action=jab(f.u,f.t),m=E.apply(n,action);assert.equal(n.units[f.u.id].shield,0);assert.equal(n.units[f.u.id].health,m.units[f.u.id].health);assert.ok(m.events.some(e=>e.type==='counterfire'));E.invariants(m);assert.deepEqual(m,E.apply(JSON.parse(JSON.stringify(n)),action));}
 return cmds;}
 cases.push({id,create:on=>prepare(on).s,positive:{commands:(_s,on)=>commands(on,true),probes,active:[0],control:[1]},negative:{commands:(_s,on)=>commands(on,false),probes,active:[1],control:[1]}});
}
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
