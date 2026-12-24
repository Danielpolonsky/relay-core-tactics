import fs from 'node:fs';import assert from 'node:assert/strict';import {fx,E,P} from './strict-bramble-owned-fixture.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../../private-progression/strict-stage.json',import.meta.url)));
const A='N:coil',W='N:loom',U='S:dart',V='S:scrapper',p=(id,field,on,off)=>({pool:'units',id,field,on,off});
const variants={
 'sig_flint_slingshot.1.a':{setup:f=>{f.a.position=P(1,0);f.v.position=P(3,-1);f.f.position=P(3,0);f.g.position=P(0,0);},ineligible:A,normal:W,p:[p(A,'health',6,7),p(W,'health',5,4)]},
 'sig_flint_slingshot.3.a':{setup:f=>{},ineligible:A,normal:W,p:[p(V,'position',P(3,-2),P(3,-1)),p(A,'health',7,7)]},
 'sig_hazel_harvest.2.b':{setup:f=>{f.s.buildings.cache.position=P(0,3);f.t.position=P(0,4);f.v.health=3;},ineligible:U,normal:V,p:[p(U,'health',3,1),p(V,'health',3,5)]}
};
function setup(id,on){let f=fx(id,on),v=variants[id];v.setup(f);const bad={type:'play',mode:'printed',actorId:f.a.id,cardId:f.cardId,targetId:v.ineligible};assert.throws(()=>E.apply(f.s,bad),'normal cast cannot reach target');return f}
function command(id,on,yes){const f=setup(id,on),v=variants[id];if(on&&yes)return f.cmd;return {type:'play',mode:'printed',actorId:f.a.id,cardId:f.cardId,targetId:v.normal};}
const cases=Object.entries(variants).map(([id,v])=>({id,create:on=>setup(id,on).s,positive:{commands:(_s,on)=>[command(id,on,true)],probes:v.p.map(({pool,id,field})=>({pool,id,field})),active:v.p.map(x=>x.on),control:v.p.map(x=>x.off)},negative:{commands:(_s,on)=>[command(id,on,false)],probes:v.p.map(({pool,id,field})=>({pool,id,field})),active:v.p.map(x=>x.off),control:v.p.map(x=>x.off)}}));
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
