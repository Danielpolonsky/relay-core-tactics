import assert from 'node:assert/strict';import fs from 'node:fs';import * as E from '../../dist/engine.js';import {fixture as neutral} from './neutral-fixture.mjs';import {fx as movement} from './circuit-movement-final-fixture.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../../dist/campaign/catalog.private.json',import.meta.url))),P=(q,r)=>({q,r}),end={type:'end'};
function purge(on){
 const f=neutral('cmd_cleanse.2.b',on),s=f.s,ci=Object.keys(s.cardInstances).find(i=>s.cardInstances[i].definitionId==='sig_patch_up'&&s.cardInstances[i].owner==='S');
 s.cardInstances[ci].training={level:3,evolutions:['sig_patch_up.1.b'],stats:{},hooks:{'battle.reaction':[{id:'sig_patch_up.1.b',after:'cast',target:'recipient',action:'cleanse',amount:1,limit:'command'}]}};
 for(const z of ['hand','drawPile','discardPile'])s.players.S[z]=s.players.S[z].filter(x=>x!==ci);s.players.S.hand.push(ci);s.players.S.energy=6;
 s.zones=[{team:'N',kind:'hit',position:P(1,-2),amount:3,sourceId:'N:patch'},{team:'N',kind:'spore',position:P(0,-2),amount:1,sourceId:'N:patch'}];
 const tail=[{type:'basic',action:'step',actorId:'S:zip',path:[P(1,-2),P(0,-2)]},{type:'play',actorId:'S:patch',cardId:ci,targetId:'S:zip'}];
 return {s,commands:[on?f.c:f.b,...tail],ordinary:[f.b,...tail]};
}
function siege(on){
 const f=movement('sig_bastion_siege','3a',on),s=f.s;
 s.units['S:rook'].position=P(-2,-1);s.buildings['S:gun'].position=P(-1,-2);s.units['N:zip'].position=P(-3,1);s.units['S:volt'].position=P(-1,-3);
 const shot={type:'structure',action:'fire',buildingId:'S:gun',actorId:'S:gun',targetId:'N:zip'},b={...f.c};delete b.circuitVariant;
 return {s,commands:on?[f.c,shot]:[b,end],ordinary:[b,end],shot,b};
}
const spec=[
 {id:'cmd_cleanse.2.b',fixture:purge,probes:[{pool:'units',id:'S:zip',field:'health'},{pool:'units',id:'S:zip',field:'shield'},{pool:'units',id:'S:zip',field:'spores'}],active:[3,3,0],control:[4,2,0]},
 {id:'sig_bastion_siege.3.a',fixture:siege,probes:[{pool:'units',id:'N:zip',field:'health'}],active:[1],control:[3]},
];
const cases=spec.map(({id,fixture,probes,active,control})=>({id,create(on){return fixture(on).s},positive:{commands(s,on){const f=fixture(on);if(id==='sig_bastion_siege.3.a'&&!on)assert.throws(()=>E.apply(E.apply(s,f.b),f.shot));return f.commands},probes,active,control},negative:{commands(_s,on){return fixture(on).ordinary},probes,active:control,control}}));
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
