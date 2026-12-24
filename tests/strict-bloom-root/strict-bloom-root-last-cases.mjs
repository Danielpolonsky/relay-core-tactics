import fs from 'node:fs';import assert from 'node:assert/strict';import {fixture,E,P} from './bloom-root-follow-fixture.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../../private-progression/strict-stage.json',import.meta.url)));
const strip='sig_oracle_doom.1.b',sight='sig_oracle_doom.3.b',grid={fac_grid:{level:15,stats:{},evolutions:['fac_grid.2.b'],hooks:{'circuitSupport.fac_grid.reserve':{}}}};
const mk=(id,field)=>({pool:'units',id,field});
function shieldFixture(on){let f=fixture(strip,{on,northCommon:['fac_grid'],northTraining:grid}),s=f.s;f.J.health=7;f.J.shield=2;f.J.spores=1;f.T.root=null;s.activeTeam='N';s.players.N.energy=6;s.players.N.turnsStarted=1;let cid=Object.keys(s.cardInstances).find(k=>s.cardInstances[k].definitionId==='fac_grid');for(let z of ['hand','drawPile','discardPile'])s.players.N[z]=s.players.N[z].filter(k=>k!==cid);s.players.N.hand.push(cid);return {s,pre:[{type:'play',mode:'printed',cardId:cid,actorId:'N:zip',circuitSupport:{kind:'reserve',unit:'N:ram'}},{type:'end'}],card:f.card}}
function stripCommands(s,on){const f=shieldFixture(on);return [...f.pre,{type:'play',mode:'printed',actorId:'S:vesper',cardId:f.card,targetId:'N:ram',...on&&{bloomSpell:{id:strip}}}]}
function sightFixture(on){let f=fixture(sight,{on});f.A.position=P(-1,-2);f.F.position=P(-3,0);f.J.position=P(-3,1);return f}
const c=(id,target,b=false)=>{let f=sightFixture(b);return {type:'play',mode:'printed',actorId:'S:vesper',cardId:f.card,targetId:target,...b&&{bloomSpell:{id,v:'S:thorn'}}}};
assert.ok(!E.los(sightFixture(true).s,P(-1,-2),P(-3,1)));
assert.throws(()=>E.apply(sightFixture(false).s,c(sight,'N:ram')));
assert.ok(E.los(sightFixture(true).s,P(-3,0),P(-3,1)));
const cases=[
 {id:strip,create:on=>shieldFixture(on).s,positive:{commands:stripCommands,probes:[mk('N:ram','health'),mk('N:ram','shield')],active:[4,0],control:[3,0]},negative:{commands:s=>stripCommands(s,false),probes:[mk('N:ram','health'),mk('N:ram','shield')],active:[3,0],control:[3,0]}},
 {id:sight,create:on=>sightFixture(on).s,positive:{commands:(_s,on)=>[on?c(sight,'N:ram',true):c(sight,'N:zip')],probes:[mk('N:ram','health')],active:[0],control:[1]},negative:{commands:()=>[c(sight,'N:zip')],probes:[mk('N:ram','health')],active:[1],control:[1]}}
];
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
