import fs from 'node:fs';import assert from 'node:assert/strict';import {fx,E,P,O,U,V,J,A,W,mark,step,end,jab,go} from './bramble-common-fixtures.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../../private-progression/strict-stage.json',import.meta.url)));
const p=(id,field,on,off)=>({pool:'units',id,field,on,off});
const V2={
 'sig_tuck_ransom.3.a':{setup:f=>{f.t.health=1;f.o.u=U;},p:[p(A,'health',1,0)],aux:f=>[end,jab(A,U)],auxExpected:r=>{assert.equal(r.units[A].mark,null);assert.equal(r.units[U].health,4);}},
 'sig_maple_pantry.2.a':{setup:f=>{f.cmd.targetId=U;f.u.health=3;f.u.mark={...mark};},follow:[end,jab(A,U)],p:[p(U,'health',4,3),p(U,'mark',null,null)]},
 'sig_kingnut_crown.3.a':{setup:f=>{delete f.cmd.targetId;f.o.u=U;},p:[p(U,'shield',0,1)],aux:f=>[end,jab(A,U)],auxExpected:r=>{assert.equal(r.units[U].shield,0);assert.equal(r.units[U].health,4);}},
};
function setup(id,on){let f=fx(id,on);V2[id].setup(f);return f}
function cmds(id,on,yes){let f=setup(id,on),v=V2[id],c={...f.cmd};if(!on||!yes)delete c.brambleSpell;if(on&&yes&&v.aux){let r=go(f.s,c);for(const a of v.aux(f))r=go(r,a);v.auxExpected(r);}return [c,...(v.follow||[])];}
const cases=Object.entries(V2).map(([id,v])=>({id,create:on=>setup(id,on).s,positive:{commands:(_s,on)=>cmds(id,on,true),probes:v.p.map(({pool,id,field})=>({pool,id,field})),active:v.p.map(x=>x.on),control:v.p.map(x=>x.off)},negative:{commands:(_s,on)=>cmds(id,on,false),probes:v.p.map(({pool,id,field})=>({pool,id,field})),active:v.p.map(x=>x.off),control:v.p.map(x=>x.off)}}));
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
