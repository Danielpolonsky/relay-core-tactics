import fs from 'node:fs';
import A from 'node:assert/strict';
import {E,fx,xy,cast,jab,step} from './strict-rime-crew-fixture.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../private-progression/strict-stage.json',import.meta.url)));
const N='N:ram',C='N:coil',end={type:'end'},tag=(c,id,p={})=>({...c,rime:{id,...p}});
const ids=['hail.1.b','hail.2.a','sleet.1.b'];
function fixture(id,on){const f=fx(id,[],on),{s,u,h,z,y,t,g}=f;if(id==='hail.2.a'){t.position=xy(1,0);h.position=xy(0,2);g.position=xy(3,-2);}else {u.position=xy(-1,-1);t.position=xy(-2,1);h.position=xy(-2,-1);z.position=xy(1,0);y.position=xy(1,1);g.position=xy(-1,-2);if(id==='sleet.1.b')t.warm={untilOwnerTurn:4};}
 const spell=id.startsWith('hail')?cast(f,'sig_hail_storm'):null;return {f,spell};}
function make(id,on){const {f,spell}=fixture(id,true),{u,h,t,g}=f;
 if(id==='hail.2.a')return [on?tag(jab(u,t),id,{hex:xy(2,-1)}):jab(u,t),on?tag(spell,id):spell];
 if(id==='hail.1.b') {h.position=xy(0,1);return [on?tag(jab(u,t),id):jab(u,t),step(u,xy(-2,-1)),on?tag(spell,id):spell];}
 const ordinary=E.apply(board(id,false),jab(u,t));
 A.throws(()=>E.apply(ordinary,jab(h,t)),'stock has legal direct sight unexpectedly');
 A.throws(()=>E.apply(ordinary,{...jab(h,t),rimeSight:u.id}),'unequipped feather accepted');
 return [on?tag(jab(u,t),id):jab(u,t),on?{...jab(h,t),rimeSight:u.id}:jab(h,g)];
}
function board(id,on){const {f}=fixture(id,on);if(id==='hail.1.b')f.h.position=xy(0,1);return f.s;}
export {board,make};
const fields={
 'hail.1.b':[[N,'health',4,5],[N,'chill',1,1]],
 'hail.2.a':[[C,'health',6,7],[C,'chill',1,0]],
 'sleet.1.b':[[N,'health',5,6]]
};
const cases=ids.map(id=>{const v=fields[id],p=v.map(([id,field])=>({pool:'units',id,field}));return {id,create:on=>board(id,on),positive:{commands:(_,on)=>make(id,on),probes:p,active:v.map(x=>x[2]),control:v.map(x=>x[3])},negative:{commands:()=>make(id,false),probes:p,active:v.map(x=>x[3]),control:v.map(x=>x[3])}}});
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
