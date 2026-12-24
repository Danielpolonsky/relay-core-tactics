import fs from 'node:fs';import assert from 'node:assert/strict';import {fx,E,P} from './strict-bramble-owned-fixture.mjs';import {go} from './bramble-common-fixtures.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../../private-progression/strict-stage.json',import.meta.url)));
const U='S:dart',V='S:scrapper',A='N:coil',N='N:zip',p=(id,field,on,off)=>({pool:'units',id,field,on,off}),pp=(field,on,off)=>({pool:'players',id:'S',field,on,off});
const step=(id,...path)=>({type:'basic',action:'step',actorId:id,path}),end={type:'end'},jab=(id,t)=>({type:'basic',action:'jab',actorId:id,targetId:t});
const hand=['S:c3','S:c11','S:c8','S:c2'];
const V2={
 'sig_bramble_wall.3.a':{normal:{targetId:U},prepare:f=>{const z=f.s.units[N];z.position=P(1,1);z.health=E.unitMaxHealth(z);z.deployments=1;f.z.position=P(-1,0);},follow:[end,step(N,P(0,1),P(-1,1))],p:[p(N,'position',P(0,1),P(-1,1)),p(U,'shield',0,2)]},
 'sig_scout_signal.3.b':{normal:{targetId:A},aux:[jab(V,A)],p:[pp('hand',hand,[...hand,'S:c1'])]},
 'sig_maple_trade.3.a':{normal:{targetId:A},prepare:f=>{f.v.position=P(0,-1);f.z.position=P(-1,2);const ci=Object.keys(f.s.cardInstances).find(i=>f.s.cardInstances[i].owner==='S'&&f.s.cardInstances[i].definitionId==='cmd_shove');for(const z of ['hand','drawPile','discardPile'])f.s.players.S[z]=f.s.players.S[z].filter(x=>x!==ci);f.s.players.S.hand.push(ci);f.shove={type:'play',actorId:'S:maple',cardId:ci,targetId:A};},activeFollow:f=>[f.shove,step('S:maple',P(0,-1),P(0,0))],normalFollow:f=>[f.shove,step('S:maple',P(2,-1))],p:[p('S:maple','position',P(0,0),P(2,-1))]},
};
function setup(id,on){const f=fx(id,on);V2[id].prepare?.(f);return f}
function cmds(id,on,yes){const f=setup(id,on),v=V2[id],active=on&&yes,cast=active?f.cmd:{type:'play',mode:'printed',actorId:f.a.id,cardId:f.cardId,...v.normal};if(v.aux){let r=go(f.s,cast);for(const a of v.aux)r=go(r,a);assert.deepEqual(r.players.S.hand,[...hand,'S:c1']);assert(r.units[A].position);}
 const af=active?v.activeFollow:v.normalFollow;return [cast,...(v.follow||[]),...(af?af(f):[])];}
const cases=Object.entries(V2).map(([id,v])=>({id,create:on=>setup(id,on).s,positive:{commands:(_s,on)=>cmds(id,on,true),probes:v.p.map(({pool,id,field})=>({pool,id,field})),active:v.p.map(x=>x.on),control:v.p.map(x=>x.off)},negative:{commands:(_s,on)=>cmds(id,on,false),probes:v.p.map(({pool,id,field})=>({pool,id,field})),active:v.p.map(x=>x.off),control:v.p.map(x=>x.off)}}));
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
