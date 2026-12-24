import fs from 'node:fs';import assert from 'node:assert/strict';import {fx,E,P} from './strict-bramble-owned-fixture.mjs';import {go} from './bramble-common-fixtures.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../../private-progression/strict-stage.json',import.meta.url)));
const A='N:coil',W='N:loom',V='S:scrapper',p=(id,field,on,off)=>({pool:'units',id,field,on,off});
function bolt(f){const key=Object.keys(f.s.cardInstances).find(k=>f.s.cardInstances[k].owner==='S'&&f.s.cardInstances[k].definitionId==='cmd_bolt');for(const z of ['hand','drawPile','discardPile'])f.s.players.S[z]=f.s.players.S[z].filter(x=>x!==key);f.s.players.S.hand.push(key);return key;}
const V2={
 'sig_pip_scamper.2.b':{prepare:f=>{f.a.position=P(0,1);f.t.position=P(-1,2);f.v.position=P(1,0);f.f.position=P(3,0);f.g.position=P(0,-1);f.shot=bolt(f);},cast:{bown:{k:'trail',l:[P(1,1)]}},normal:{path:[P(1,1)]},shooter:V,on:A,off:W,p:[p(A,'health',5,7),p(W,'health',5,3)]},
 'sig_tuck_rob.3.b':{prepare:f=>{f.a.position=P(1,0);f.v.position=P(0,0);f.f.position=P(2,-1);f.g.position=P(3,0);f.shot=bolt(f);},cast:{bown:{k:'wanted',t:A}},normal:{targetId:A},shooter:'S:tuck',on:W,off:A,p:[p(A,'health',7,5),p(W,'health',3,5)]}
};
function setup(id,on){const f=fx(id,on);V2[id].prepare(f);return f}
function commands(id,on,use){let f=setup(id,on),v=V2[id],active=on&&use,cast={type:'play',mode:'printed',actorId:f.a.id,cardId:f.cardId,...(active?v.cast:v.normal)},shot={type:'play',actorId:v.shooter,cardId:f.shot,targetId:v.on};if(!active){const r=go(f.s,cast);assert.throws(()=>E.apply(r,shot));shot.targetId=v.off;}return [cast,shot]}
const cases=Object.entries(V2).map(([id,v])=>({id,create:on=>setup(id,on).s,positive:{commands:(_s,on)=>commands(id,on,true),probes:v.p.map(({pool,id,field})=>({pool,id,field})),active:v.p.map(x=>x.on),control:v.p.map(x=>x.off)},negative:{commands:(_s,on)=>commands(id,on,false),probes:v.p.map(({pool,id,field})=>({pool,id,field})),active:v.p.map(x=>x.off),control:v.p.map(x=>x.off)}}));
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
