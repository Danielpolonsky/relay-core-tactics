import assert from 'node:assert/strict';import fs from 'node:fs';import {E,fx} from './circuit-movement-final-fixture.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../../dist/campaign/catalog.private.json',import.meta.url))),P=(q,r)=>({q,r}),end={type:'end'};
function fixture(id,on){const k=id.split('.').slice(1).join(''),f=fx('sig_snatch',k,on),base={...f.c};delete base.circuitVariant;let extra=[];
 if(k==='1b'){const s=f.s; s.units['S:ram'].position=P(-2,1);const card=Object.keys(s.cardInstances).find(i=>s.cardInstances[i].definitionId==='sig_repulsor'&&s.cardInstances[i].owner==='N');for(const z of ['hand','drawPile','discardPile'])s.players.N[z]=s.players.N[z].filter(x=>x!==card);s.players.N.hand.push(card);extra=[end,{type:'play',cardId:card,actorId:'N:ram',targetId:'S:rook'}];}
 if(k==='3b')extra=[{type:'basic',actorId:'S:patch',action:'jab',targetId:'N:zip'}];
 return {s:f.s,c:f.c,base,extra};
}
const specs={
 'sig_snatch.1.b':[['S:rook','position',P(0,0),P(-1,1)],['S:rook','health',4,5]],
 'sig_snatch.2.a':[['core','carrierId','S:patch','S:rook']],
 'sig_snatch.3.a':[['core','carrierId','S:patch','S:rook'],['S:patch','shield',1,0],['S:rook','shield',0,1]],
 'sig_snatch.3.b':[['core','carrierId','S:rook',null],['core','mode','carried','ground']],
};
const cases=Object.entries(specs).map(([id,p])=>{const probes=p.map(([id,field])=>({pool:id==='core'?'core':'units',id,field}));return {id,create(on){return fixture(id,on).s},positive:{commands(s,on){const f=fixture(id,on);if(id==='sig_snatch.3.b'&&!on){assert.throws(()=>E.apply(s,f.c));assert.throws(()=>E.apply(s,f.base));return f.extra;}return [on?f.c:f.base,...f.extra]},probes,active:p.map(x=>x[2]),control:p.map(x=>x[3])},negative:{commands(_s,on){const f=fixture(id,on);return id==='sig_snatch.3.b'?f.extra:[f.base,...f.extra]},probes,active:p.map(x=>x[3]),control:p.map(x=>x[3])}}});
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
