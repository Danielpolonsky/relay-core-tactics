// Actual opposing Bramble ward differentiates stripping before damage and
// transferring a cold bonus to the later hit. No shield or ward flags forged.
import fs from 'node:fs';
import {E} from './strict-rime-crew-fixture.mjs';
import {compileStagingCatalog} from '../dist/progression/release.js';
import {composeMatch} from '../dist/progression/match.js';
const stage=JSON.parse(fs.readFileSync(new URL('../private-progression/strict-stage.json',import.meta.url)));
const content=JSON.parse(fs.readFileSync(new URL('../dist/content.json',import.meta.url)));
const C=compileStagingCatalog({content,...stage,acceptedChoices:['hoarfang.2.b','hoarfang.3.b','sig_bramble_wall.2.a','bramble.2.b']});
function fixture(id,on){const tier=id.slice(0,-2),south=E.completeDeck({characters:['hoarfang','rimeguard','drift','sleet'],commonCards:['fac_rime_frostbite','cmd_mark','cmd_shove']}),north=E.completeDeck({characters:['bramble','oak','pip','maple'],commonCards:['cmd_shove','cmd_mark','cmd_bolt']});
 const progression=composeMatch(C,{kind:'friend-equalized',equalLevel:id==='hoarfang.3.b'?15:9,south,north,branchSelections:{S:{hoarfang:{[tier]:id}},N:{sig_bramble_wall:{'sig_bramble_wall.2':'sig_bramble_wall.2.a'},bramble:{'bramble.2':'bramble.2.b'}}}});
 const s=structuredClone(E.createMatch({objective:'assault',mapId:'atrium',deploymentMode:'paid',south,north,progression}));
 const put=(id,q,r)=>{const u=s.units[id];u.position={q,r};u.health=E.unitMaxHealth(u);u.shield=0;u.deployments=1;u.chill=0;u.frozen=null;u.warm=null;u.power=0;return u;};
 put('S:hoarfang',0,0);put('S:rimeguard',-1,0);put('S:drift',1,0);put('S:sleet',-1,2);
 put('N:bramble',0,-1);const oak=put('N:oak',1,-1);oak.shield=2;oak.frozen={untilOwnerTurn:3};put('N:pip',1,-2);put('N:maple',0,2);
 s.players.S.energy=6;s.players.N.energy=6;
 const key=Object.keys(s.cardInstances).find(k=>s.cardInstances[k].owner==='N'&&s.cardInstances[k].definitionId==='sig_bramble_wall');for(const p of ['hand','drawPile','discardPile'])s.players.N[p]=s.players.N[p].filter(x=>x!==key);s.players.N.hand.push(key);
 if(!on){const t=s.units['S:hoarfang'].training;t.evolutions=t.evolutions.filter(x=>x!==id);delete t.hooks['rimeCrew.'+id];}
 return {s,key};
}
function commands(id,on){const {key}=fixture(id,true),hit={type:'basic',action:'jab',actorId:'S:hoarfang',targetId:'N:oak'};if(on)hit.rime={id,...id==='hoarfang.3.b'&&{targetId:'S:drift'}};return [{type:'basic',action:'jab',actorId:'S:rimeguard',targetId:'N:bramble'},{type:'end'},{type:'play',actorId:'N:bramble',cardId:key,bown:{k:'ward',t:'N:bramble',v:'N:oak'}},{type:'end'},hit,...id==='hoarfang.3.b'?[{type:'basic',action:'jab',actorId:'S:drift',targetId:'N:oak'}]:[]];}
export {fixture,commands};
const probe2=[{pool:'units',id:'N:oak',field:'shield'}],probe3=[{pool:'units',id:'N:oak',field:'health'}];
const cases=[
 {id:'hoarfang.2.b',create:on=>fixture('hoarfang.2.b',on).s,positive:{commands:(_,on)=>commands('hoarfang.2.b',on),probes:probe2,active:[0],control:[2]},negative:{commands:()=>commands('hoarfang.2.b',false),probes:probe2,active:[2],control:[2]}},
 {id:'hoarfang.3.b',create:on=>fixture('hoarfang.3.b',on).s,positive:{commands:(_,on)=>commands('hoarfang.3.b',on),probes:probe3,active:[10],control:[11]},negative:{commands:()=>commands('hoarfang.3.b',false),probes:probe3,active:[11],control:[11]}},
];
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
