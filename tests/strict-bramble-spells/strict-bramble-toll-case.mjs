import fs from 'node:fs';import C from '../../dist/content.json' with {type:'json'};import * as E from '../../dist/engine.js';E.configure(C);
const id='sig_tuck_ransom.1.b',stage=JSON.parse(fs.readFileSync(new URL('../../private-progression/strict-stage.json',import.meta.url))),P=(q,r)=>({q,r});
const south=E.completeDeck({characters:['scout','flint','oak','pip'],commonCards:['sig_tuck_ransom']}),north=E.completeDeck({characters:['oak','bramble','pip','kingnut']});
function setup(on){
 const s=E.createMatch({south,north,objective:'assault',deploymentMode:'paid',progression:{version:1,rulesId:stage.rules.id,kind:'solo',cap:15,teams:{S:{sig_tuck_ransom:{level:15,stats:{},evolutions:on?[id]:[],hooks:on?{'brambleCommon.sig_tuck_ransom.toll':{}}:{}}},N:{}}}});
 for(const [key,position] of [['S:scout',P(0,0)],['N:oak',P(1,-1)],['N:bramble',P(2,-2)]])Object.assign(s.units[key],{position,health:E.unitMaxHealth(s.units[key]),deployments:1});
 // Snapshot of an armored protector previously granted Hearth Guard and Briar Wall's
 // one-hit ward. Both are legal overlapping one-hit protections through the opposing turn.
 Object.assign(s.units['N:oak'],{shield:1,royalOrders:{guard:{until:s.globalTurn+1}},bown:{ward:{n:2,life:1,until:s.globalTurn+1}}});s.bownActive=true;s.players.S.energy=6;
 const cardId=Object.keys(s.cardInstances).find(k=>s.cardInstances[k].owner==='S'&&s.cardInstances[k].definitionId==='sig_tuck_ransom');for(const z of ['drawPile','discardPile','hand'])s.players.S[z]=s.players.S[z].filter(x=>x!==cardId);s.players.S.hand.push(cardId);return{s,cardId};
}
function cmds(on,yes){const f=setup(on);return [{type:'play',mode:'printed',actorId:'S:scout',cardId:f.cardId,targetId:'N:oak',...(on&&yes?{brambleSpell:{k:'toll'}}:{})}];}
const probes=[{pool:'units',id:'N:oak',field:'shield'},{pool:'units',id:'N:oak',field:'health'}];
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,all:false,cases:[{id,create:on=>setup(on).s,positive:{commands:(_s,on)=>cmds(on,true),probes,active:[0,8],control:[1,8]},negative:{commands:(_s,on)=>cmds(on,false),probes,active:[1,8],control:[1,8]}}]};
