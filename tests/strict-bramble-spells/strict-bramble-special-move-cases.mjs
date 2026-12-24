import fs from 'node:fs';import assert from 'node:assert/strict';import {fx,E,P} from './strict-bramble-owned-fixture.mjs';import {go} from './bramble-common-fixtures.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../../private-progression/strict-stage.json',import.meta.url)));
const U='S:dart',V='S:scrapper',A='N:coil',p=(id,field,on,off)=>({pool:'units',id,field,on,off}),energy=(on,off)=>({pool:'players',id:'S',field:'energy',on,off});
const step=(id,...path)=>({type:'basic',action:'step',actorId:id,path});
const V2={
 'sig_pip_scamper.3.a':{normal:{path:[P(0,-1)]},activeFollow:[{type:'ownedBrambleMove',actorId:V,k:'allocatedStep',p:P(2,-1)}],normalFollow:[step(V,P(2,-1))],p:[p(V,'position',P(2,-1),P(2,-1)),p(V,'shield',1,0),p('S:pip','shield',0,1),energy(4,3)]},
 'sig_willow_trail.3.a':{normal:{targetId:U},activeFollow:[{type:'ownedBrambleMove',actorId:U,k:'split',p:P(2,-1),l:[P(1,1)]}],normalFollow:[step(U,P(1,1))],p:[p(U,'position',P(1,1),P(1,1)),p(V,'position',P(2,-1),P(1,0))]},
 'sig_willow_trail.1.a':{normal:{targetId:U},activeFollow:[step(U,P(1,0),P(2,-1))],normalFollow:[step(U,P(1,1))],p:[p(U,'position',P(2,-1),P(1,1))],blocked:step(U,P(1,0),P(2,-1))},
 'sig_burrow_tunnel.1.b':{normal:{hex:P(0,-3)},activeFollow:[step(V,P(0,0))],normalFollow:[step(V,P(0,0))],p:[p('S:burrow','shield',0,1),p(V,'shield',1,0)]},
 'sig_burrow_tunnel.3.a':{normal:{hex:P(0,-3)},activeFollow:[step(V,P(1,1))],normalFollow:[step(V,P(1,1))],p:[p('S:burrow','shield',0,1),p(V,'shield',1,0)]},
 'sig_burrow_tunnel.3.b':{normal:{hex:P(0,-3)},activeFollow:[{type:'ownedBrambleMove',actorId:'S:burrow',k:'retreat',p:P(1,-3)}],normalFollow:[step('S:burrow',P(1,-3))],p:[p('S:burrow','shield',1,2),p('S:burrow','position',P(1,-3),P(1,-3)),energy(2,2)]},
};
function setup(id,on){return fx(id,on)}
function cmds(id,on,yes){const f=setup(id,on),v=V2[id],active=on&&yes,c=active?f.cmd:{type:'play',mode:'printed',actorId:f.a.id,cardId:f.cardId,...v.normal};if(!active&&v.blocked){const r=go(f.s,c);assert.throws(()=>E.apply(r,v.blocked));}return [c,...(active?v.activeFollow:v.normalFollow)];}
const cases=Object.entries(V2).map(([id,v])=>({id,create:on=>setup(id,on).s,positive:{commands:(_s,on)=>cmds(id,on,true),probes:v.p.map(({pool,id,field})=>({pool,id,field})),active:v.p.map(x=>x.on),control:v.p.map(x=>x.off)},negative:{commands:(_s,on)=>cmds(id,on,false),probes:v.p.map(({pool,id,field})=>({pool,id,field})),active:v.p.map(x=>x.off),control:v.p.map(x=>x.off)}}));
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
