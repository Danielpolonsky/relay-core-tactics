import fs from 'node:fs';import assert from 'node:assert/strict';import {fx as common,E,P,O,U,V,J,A,W} from './bramble-common-fixtures.mjs';import {fx as order} from './strict-bramble-orders-fixture.mjs';import {fx as owned} from './strict-bramble-owned-fixture.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../../private-progression/strict-stage.json',import.meta.url)));
const p=(id,field,on,off)=>({pool:'units',id,field,on,off});
const V2={
 'sig_scout_ambush.1.b':{kind:common,option:'brambleSpell',spot:P(3,-1),p:[p(A,'health',3,5),p(W,'health',4,2)]},
 'sig_scout_ambush.2.a':{kind:common,option:'brambleSpell',spot:P(1,1),p:[p(A,'health',3,5),p(W,'health',4,2)]},
 'sig_nib_volley.2.a':{kind:common,option:'brambleSpell',spot:P(3,-1),p:[p(A,'health',3,5),p(W,'health',4,1)]},
 'sig_nib_volley.2.b':{kind:common,option:'brambleSpell',spot:P(3,-1),cache:true,p:[p(A,'health',3,5),p(W,'health',4,1)]},
 'fac_barrage.2.a':{kind:order,option:'packOrder',spot:P(1,1),p:[p(A,'health',3,5),p(W,'health',4,1)]},
 'fac_pincer.1.a':{kind:order,option:'packOrder',spot:P(3,-1),p:[p(A,'health',3,5),p(W,'health',4,2)]},
 'fac_pincer.1.b':{kind:order,option:'packOrder',spot:P(1,1),p:[p(A,'health',4,5),p(W,'health',4,2)]},
};
function setup(id,on){const v=V2[id],f=v.kind(id,on);let {s}=f;s.units[O].position=P(1,0);s.units[U].position=v.spot;s.units[A].position=P(3,0);s.units[W].position=P(0,0);
 if(v.cache){s.units[U].position=P(1,-1);const ci=Object.keys(s.cardInstances).find(i=>s.cardInstances[i].owner==='S'&&s.cardInstances[i].definitionId==='build_acorn_cache');for(const z of ['hand','drawPile','discardPile'])s.players.S[z]=s.players.S[z].filter(i=>i!==ci);s.buildings['S:cache']={id:'S:cache',isBuilding:true,kind:'cache',characterId:'acorn_cache',team:'S',readyAtOwnerTurn:0,spores:0,cardId:ci,health:2,shield:0,position:P(1,1)};}
 const cmd=f.cmd,opt=cmd[v.option];if(v.option==='brambleSpell')opt.u=v.cache?'S:cache':U;else opt.v=U;
 assert(!E.los(s,s.units[O].position,s.units[A].position));
 assert(E.los(s,v.cache?s.buildings['S:cache'].position:s.units[U].position,s.units[A].position));
 const plain={...cmd,targetId:A};delete plain[v.option];assert.throws(()=>E.apply(s,plain),'ordinary caster cannot target obstructed enemy');
 return f;}
function cmd(id,on,yes){let f=setup(id,on),v=V2[id],c={...f.cmd};if(!on||!yes){delete c[v.option];c.targetId=W;}return c;}
const cases=Object.entries(V2).map(([id,v])=>({id,create:on=>setup(id,on).s,positive:{commands:(_s,on)=>[cmd(id,on,true)],probes:v.p.map(({pool,id,field})=>({pool,id,field})),active:v.p.map(x=>x.on),control:v.p.map(x=>x.off)},negative:{commands:(_s,on)=>[cmd(id,on,false)],probes:v.p.map(({pool,id,field})=>({pool,id,field})),active:v.p.map(x=>x.off),control:v.p.map(x=>x.off)}}));
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
