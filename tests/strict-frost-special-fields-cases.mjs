// Purpose-built legal boards for cross-faction armor interactions and
// delayed Thaw healing. No trigger markers are inserted into save state.
import fs from 'node:fs';
import {E,fx,fieldBindings} from './strict-frost-fields-fixture.mjs';
import {compileStagingCatalog} from '../dist/progression/release.js';
import {composeMatch} from '../dist/progression/match.js';
const stage=JSON.parse(fs.readFileSync(new URL('../private-progression/strict-stage.json',import.meta.url)));
const D=JSON.parse(fs.readFileSync(new URL('../dist/content.json',import.meta.url)));
const stag=JSON.parse(fs.readFileSync(new URL('./fixtures/rime-fields-staging.json',import.meta.url)));
const C=compileStagingCatalog({content:D,...stag,acceptedChoices:Object.keys(fieldBindings)});
const define=(id)=>{const [card,tier]=id.split('.'),level=fieldBindings[id].params.level;
 const south=E.completeDeck({characters:id==='sig_glaze_compress.2.b'?['snowcap','glaze','flurry','sleet']:['rimeguard','drift','flurry','sleet'],commonCards:[card,'fac_rime_frostbite','cmd_mark','cmd_shove']});
 const north=E.completeDeck({characters:id==='sig_glaze_compress.2.b'?['icicle','flurry','rimeguard','sleet']:['rimeguard','drift','flurry','sleet'],commonCards:['cmd_shove','cmd_mark','cmd_bolt','fac_rime_frostbite']});
 const progression=composeMatch(C,{kind:'friend-equalized',equalLevel:level,south,north,branchSelections:{S:{[card]:{[card+'.'+tier]:id}}}});
 const s=E.createMatch({objective:'assault',mapId:'atrium',deploymentMode:'paid',south,north,progression});
 const put=(id,q,r)=>{const u=s.units[id];u.position={q,r};u.health=E.unitMaxHealth(u);u.shield=0;u.deployments=1;u.chill=0;u.frozen=null;u.warm=null;u.power=0;return u};
 put('S:'+south.characters[0],0,0);put('S:'+south.characters[1],0,1);put('S:flurry',-1,1);put('S:sleet',-1,2);
 if(id==='sig_glaze_compress.2.b'){put('N:icicle',0,2);put('N:flurry',1,0);put('N:rimeguard',1,-1);put('N:sleet',0,-1);s.units['S:glaze'].chill=2;s.units['S:glaze'].health--}
 else {put('N:rimeguard',1,-1).shield=3;put('N:drift',0,-1);put('N:flurry',2,-2);put('N:sleet',0,2)}
 s.players.S.energy=6;s.players.N.energy=6;
 const cardId=Object.keys(s.cardInstances).find(k=>s.cardInstances[k].owner==='S'&&s.cardInstances[k].definitionId===card);for(const p of ['hand','drawPile','discardPile'])s.players.S[p]=s.players.S[p].filter(x=>x!==cardId);s.players.S.hand.push(cardId);
 return {s,c:{type:'play',actorId:'S:'+south.characters[0],cardId,rimeField:{id},targetId:id==='sig_glaze_compress.2.b'?'S:glaze':'N:rimeguard'}};
};
const f=define;
const end={type:'end'},jab=(actorId,targetId)=>({type:'basic',action:'jab',actorId,targetId});
const specs={
 'sig_hail_hailstone.1.a':{route:[],probe:[['N:rimeguard','shield',0,1]]},
 'sig_glaze_compress.2.b':{route:[end,jab('N:icicle','S:glaze'),jab('N:flurry','S:glaze')],probe:[['S:glaze','health',5,7],['S:glaze','shield',2,0]]},
};
function fixture(id,enabled){const v=f(id);v.s=structuredClone(v.s);if(!enabled){const t=v.s.cardInstances[v.c.cardId].training;t.evolutions=t.evolutions.filter(x=>x!==id);delete t.hooks[fieldBindings[id].hook];}return v}
function commands(id,variant,route){const c=fixture(id,true).c;if(!variant)delete c.rimeField;return [c,...route]}
export {fixture,commands,specs};
const cases=Object.entries(specs).map(([id,{route,probe:v}])=>({id,create:on=>fixture(id,on).s,positive:{commands:(_,on)=>commands(id,on,route),probes:v.map(([id,field])=>({pool:'units',id,field})),active:v.map(x=>x[2]),control:v.map(x=>x[3])},negative:{commands:()=>commands(id,false,route),probes:v.map(([id,field])=>({pool:'units',id,field})),active:v.map(x=>x[3]),control:v.map(x=>x[3])}}));
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
