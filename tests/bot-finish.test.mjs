import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../dist/engine.js';
import C from '../dist/content.json' with {type:'json'};
import {edgeBotOrder,EDGE_BOT_PROBES} from '../server/edge-bot.mjs';
E.configure(C);
function deck(id){
 const preset=E.completeDeck(C.assaultPresets.find(p=>p.id===id));
 return {...preset,generalId:C.generals.find(g=>g.faction===E.factionOf(preset)).id};
}
function place(s,id,q,r){
 const u=s.units[id];
 Object.assign(u,{position:{q,r},health:E.unitMaxHealth(u),deployments:1});
 return u;
}
function choose(s){
 const before=structuredClone(s),diagnostics={},move=edgeBotOrder(s,{diagnostics});
 assert.deepEqual(s,before);
 assert.ok(diagnostics.probes<=EDGE_BOT_PROBES.standard);
 assert.deepEqual(edgeBotOrder(before),move);
 E.apply(s,move,{record:false});
 return move;
}
test('Two lower-health crew do not push an adjacent general out of the attack shortlist',()=>{
 const s=E.createMatch({south:deck('assault_breach_crew'),north:deck('assault_circuit_engine'),mapId:'atrium',difficulty:'standard',firstTeam:'N',deploymentMode:'paid',objective:'assault'});
 place(s,'N:volt',-2,3);
 place(s,'S:fuse',-2,2);
 place(s,'S:rook',-1,3);
 const p=s.players.N;
 p.drawPile.push(...p.hand);p.hand=[];p.energy=1;
 const a=choose(s);
 assert.equal(a.targetId,E.general(s,'S').id);
});
test('A direct hit spell wins now even when other targets would take more damage',()=>{
 const s=E.createMatch({south:deck('assault_circuit_engine'),north:deck('assault_rime_control'),mapId:'crosscut',difficulty:'standard',firstTeam:'S',deploymentMode:'paid',objective:'assault'});
 place(s,'S:volt',-1,0);
 place(s,'S:relay',0,-1);
 place(s,'S:bastion',1,-3).basicJabTurn=s.globalTurn;
 place(s,'N:sleet',1,0);
 place(s,'N:rimeguard',0,1);
 place(s,'N:snowcap',0,-3);
 E.general(s,'N').health=1;
 const p=s.players.S,all=[...p.drawPile,...p.hand];
 const spell=all.find(id=>s.cardInstances[id].definitionId==='fac_discharge');
 assert.ok(spell);
 p.hand=[spell];p.drawPile=all.filter(id=>id!==spell);p.energy=5;
 const move=choose(s);
 assert.equal(E.apply(s,move,{record:false}).winner,'S');
});
