import assert from 'node:assert/strict';import fs from 'node:fs';
import * as E from '../../dist/engine.js';import {fx as slip} from './circuit-signatures2-fixture.mjs';
const content=JSON.parse(fs.readFileSync(new URL('../../dist/content.json',import.meta.url)));E.configure(content);
const stage=JSON.parse(fs.readFileSync(new URL('../../dist/campaign/catalog.private.json',import.meta.url))),P=(q,r)=>({q,r});
const slipId='sig_slipstream.1.a',gateId='sig_relay_gate.3.a';
function lane(on){const f=slip('sig_slipstream','1a',on),base={...f.c,path:f.c.path.slice(0,-1)};delete base.circuitVariant;return {s:f.s,variant:f.c,base,card:f.card,A:f.A};}
function recall(on){
 const deck=E.completeDeck({characters:['patch','zip','volt','relay'],commonCards:['sig_relay_gate']});
 const tr={level:15,stats:{},hooks:on?{'circuitFinal.sig_relay_gate.3a':{}}:{},evolutions:on?[gateId]:[]};
 let s=E.createMatch({south:deck,north:deck,objective:'assault',mapId:'atrium',progression:{version:1,rulesId:stage.rules.id,kind:'solo',cap:15,teams:{S:{sig_relay_gate:tr},N:{}}}});
 const a='S:patch',v='S:zip',w='S:volt';
 s.units[a].position=P(0,0);s.units[v].position=P(-1,0);s.units[v].shield=1;s.units[w].position=P(-1,1);s.units['S:relay'].position=P(1,0);
 s.players.S.energy=6;const card=Object.keys(s.cardInstances).find(x=>s.cardInstances[x].owner==='S'&&s.cardInstances[x].definitionId==='sig_relay_gate');
 for(const z of ['hand','drawPile','discardPile'])s.players.S[z]=s.players.S[z].filter(x=>x!==card);s.players.S.hand.push(card);
 s=E.apply(s,{type:'basic',action:'step',actorId:v,path:[P(-2,1),P(-2,2)]});
 const base={type:'play',actorId:a,cardId:card,hex:P(-1,0)},variant={...base,circuitVariant:{k:'3a',peer:v}};
 return{s,base,variant,card,A:a,v};
}
const cases=[
 {id:slipId,create:on=>lane(on).s,positive:{commands(s,on){const f=lane(on);if(!on){assert.throws(()=>E.apply(s,f.variant));assert.throws(()=>E.apply(s,{...f.variant,circuitVariant:undefined}));}return [on?f.variant:f.base]},probes:[{pool:'units',id:'S:zip',field:'position'}],active:[P(-1,2)],control:[P(-2,2)]},negative:{commands(_s,on){return [lane(on).base]},probes:[{pool:'units',id:'S:zip',field:'position'}],active:[P(-2,2)],control:[P(-2,2)]}},
 {id:gateId,create:on=>recall(on).s,positive:{commands(s,on){const f=recall(on);if(!on)assert.throws(()=>E.apply(s,f.variant));return [on?f.variant:f.base]},probes:[{pool:'units',id:'S:patch',field:'shield'},{pool:'units',id:'S:zip',field:'shield'},{pool:'units',id:'S:volt',field:'shield'}],active:[0,3,2],control:[1,2,2]},negative:{commands(_s,on){return [recall(on).base]},probes:[{pool:'units',id:'S:patch',field:'shield'},{pool:'units',id:'S:zip',field:'shield'},{pool:'units',id:'S:volt',field:'shield'}],active:[1,2,2],control:[1,2,2]}},
];
export {E,lane,recall,slipId,gateId};
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
