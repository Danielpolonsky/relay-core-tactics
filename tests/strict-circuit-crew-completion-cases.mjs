import fs from 'node:fs';import assert from 'node:assert/strict';
import {E,fx,xy,hand,ticket,structure,jab,step,end} from './strict-circuit-crew-fixture.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../private-progression/strict-stage.json',import.meta.url),'utf8'));
function prepare(id,on){
 const f=fx(id,[],on),{s,u,h,z,y,t,g}=f;let active=[],plain=[],preActive=[],prePlain=[],target,alternate;
 if(id==='rook.3.a'){t.health=1;g.position=xy(-1,0);z.position=xy(-2,2);const card=hand(s,u,'sig_lunge');target={...card,path:[t.position,xy(0,-1)],targetId:g.id,circuit:{id,ownerId:u.id}};alternate={...card,path:[xy(-1,1)],targetId:g.id};preActive=prePlain=[jab(u,t)];}
 if(id==='ram.3.a'||id==='ram.3.b'){let b=structure(f,'build_charge_generator',xy(1,1),'N');b.health=1;h.position=id.endsWith('a')?xy(-1,1):xy(-1,-1);z.position=xy(-2,2);const card=id.endsWith('a')?null:hand(s,h,'build_relay_pylon');target=id.endsWith('a')?{...step(h,u.position,b.position),circuit:{id,ownerId:u.id}}:{...card,hex:xy(2,1),circuit:{id,ownerId:u.id}};alternate=id.endsWith('a')?step(h,xy(-2,1),xy(-3,1)):{...card,hex:xy(-1,-3)};preActive=prePlain=[jab(u,b)];}
 if(id==='hook.3.b'){z.position=xy(-2,2);t.position=xy(1,-1);h.position=xy(1,0);const push={...hand(s,t,'cmd_shove'),targetId:h.id};preActive=[{type:'end',circuitOrder:{id,ownerId:u.id}},push,end];prePlain=[end,push,end];target=step(u,h.position,xy(2,-1));alternate=step(u,xy(0,0));}
 if(id==='relay.2.a'){u.position=xy(-1,-1);z.position=xy(-2,-1);h.position=xy(1,1);y.position=xy(0,2);t.position=xy(-2,1);g.position=xy(-1,-2);let b=structure(f,'build_relay_pylon',xy(-3,0));assert.ok(E.powered(s,b));const c=hand(s,u,'cmd_guard');preActive=[{...c,circuit:{id,ownerId:u.id,targetId:b.id}}];prePlain=[c];target=jab(z,t);alternate=jab(z,g);}
 if(id==='architect.3.a'){u.position=xy(-1,-1);h.position=xy(0,-1);z.position=xy(-1,-2);t.position=xy(-2,1);g.position=xy(0,-4);const pad=xy(-2,-1);ticket(s,u,'plan',{hex:pad});const c={...hand(s,u,'sig_architect_siege'),hex:pad};preActive=[{...c,circuit:{id,ownerId:u.id}},end,end];prePlain=[c,end,end];const b=prePlain.reduce((s,c)=>E.apply(s,c),s).buildings['S:b0'];target={type:'structure',action:'fire',buildingId:b.id,actorId:b.id,targetId:t.id};alternate={...target,targetId:g.id};}
 const stockState=prePlain.reduce((s,c)=>E.apply(s,c),s);let illegal={...target};delete illegal.circuit;assert.throws(()=>E.apply(stockState,illegal));if(!on)assert.throws(()=>E.apply(stockState,target));
 active=[...preActive,target];plain=[...prePlain,alternate];
 return {...f,active,plain};
}
const specs={
 'rook.3.a':[['u','position',xy(0,1),xy(0,0)]],
 'ram.3.a':[['h','position',xy(1,1),xy(-3,1)]],
 'ram.3.b':[['building','position',xy(2,1),xy(-1,-3)]],
 'hook.3.b':[['u','position',xy(2,-1),xy(0,0)]],
 'relay.2.a':[['t','health',6,7],['g','health',5,4]],
 'architect.3.a':[['t','health',4,7],['g','health',5,2]],
};
const cases=Object.entries(specs).map(([id,p])=>{
 const f=prepare(id,false),probes=p.map(([v,field])=>({pool:v==='building'?'buildings':'units',id:v==='building'?'S:b1':f[v].id,field}));
 const commands=(on,selected)=>{
 const f=prepare(id,on);
 if(id==='rook.3.a'){
 if(!selected)return[end];
 if(on){const n=E.apply(f.s,f.active[0]),m=E.apply(n,f.active[1]);assert.deepEqual(m.units[f.u.id].position,xy(0,-1));E.invariants(m);assert.deepEqual(m,E.apply(JSON.parse(JSON.stringify(n)),f.active[1]));}
 return [f.active[0]];
 }
 return selected&&on?f.active:f.plain;};
 const active=p.map(x=>x[2]),control=p.map(x=>x[3]);return {id,create:on=>prepare(id,on).s,positive:{commands:(_s,on)=>commands(on,true),probes,active,control},negative:{commands:(_s,on)=>commands(on,false),probes,active:id==='rook.3.a'?[xy(0,1)]:control,control:id==='rook.3.a'?[xy(0,1)]:control}};
});
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
