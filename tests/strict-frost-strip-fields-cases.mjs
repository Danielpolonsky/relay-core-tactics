// These two pre-hit shield strips usually have equal arithmetic to the stock
// damage. A real paid Bramble armor-derived damage ward makes the distinction:
// the shield strip happens even while the entire ordinary hit is prevented.
import fs from 'node:fs';
import {E,fieldBindings} from './strict-frost-fields-fixture.mjs';
import {compileStagingCatalog} from '../dist/progression/release.js';
import {composeMatch} from '../dist/progression/match.js';
const stage=JSON.parse(fs.readFileSync(new URL('../private-progression/strict-stage.json',import.meta.url)));
const content=JSON.parse(fs.readFileSync(new URL('../dist/content.json',import.meta.url)));
const stag=JSON.parse(fs.readFileSync(new URL('./fixtures/rime-fields-staging.json',import.meta.url)));
const C=compileStagingCatalog({content,...stage,acceptedChoices:[...Object.keys(fieldBindings),'sig_bramble_wall.2.a','bramble.2.b']});
function fixture(id,on){const [card,tier]=id.split('.'),south=E.completeDeck({characters:['rimeguard','drift','flurry','sleet'],commonCards:[card,'fac_rime_frostbite','cmd_mark','cmd_shove']}),north=E.completeDeck({characters:['bramble','oak','pip','maple'],commonCards:['cmd_shove','cmd_mark','cmd_bolt']});
 const progression=composeMatch(C,{kind:'friend-equalized',equalLevel:9,south,north,branchSelections:{S:{[card]:{[card+'.'+tier]:id}},N:{sig_bramble_wall:{'sig_bramble_wall.2':'sig_bramble_wall.2.a'},bramble:{'bramble.2':'bramble.2.b'}}}});
 const s=structuredClone(E.createMatch({objective:'assault',mapId:'atrium',deploymentMode:'paid',south,north,progression}));
 const put=(id,q,r)=>{const u=s.units[id];u.position={q,r};u.health=E.unitMaxHealth(u);u.shield=0;u.deployments=1;u.chill=0;u.frozen=null;u.warm=null;u.power=0;return u};
 put('S:rimeguard',0,0);put('S:drift',0,1);put('S:flurry',-1,1);put('S:sleet',-1,2);
 put('N:bramble',0,-1);const oak=put('N:oak',1,-1);oak.shield=2;if(id==='sig_icicle_cut.2.a')oak.chill=2;put('N:pip',1,-2);put('N:maple',0,2);
 s.players.S.energy=6;s.players.N.energy=6;
 const draw=(team,def)=>{const k=Object.keys(s.cardInstances).find(k=>s.cardInstances[k].owner===team&&s.cardInstances[k].definitionId===def);for(const p of ['hand','drawPile','discardPile'])s.players[team][p]=s.players[team][p].filter(x=>x!==k);s.players[team].hand.push(k);return k};
 const key=draw('S',card),wall=draw('N','sig_bramble_wall');
 if(!on){const t=s.cardInstances[key].training;t.evolutions=t.evolutions.filter(x=>x!==id);delete t.hooks[fieldBindings[id].hook]}
 return {s,key,wall};
}
function commands(id,on){const {key,wall}=fixture(id,true);const cast={type:'play',actorId:'S:rimeguard',cardId:key,targetId:'N:oak'};if(on)cast.rimeField={id};return [{type:'basic',action:'jab',actorId:'S:rimeguard',targetId:'N:bramble'},{type:'end'},{type:'play',actorId:'N:bramble',cardId:wall,bown:{k:'ward',t:'N:bramble',v:'N:oak'}},{type:'end'},cast]}
export {fixture,commands};
const probe=[{pool:'units',id:'N:oak',field:'shield'}];
const cases=['sig_icicle_cut.2.a','fac_rime_icebolt.2.a'].map(id=>({id,create:on=>fixture(id,on).s,positive:{commands:(_,on)=>commands(id,on),probes:probe,active:[1],control:[2]},negative:{commands:()=>commands(id,false),probes:probe,active:[2],control:[2]}}));
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
