// These strip alternatives are not a material sidegrade against an isolated
// ordinary shield. A legal combination of previously earned successive
// pressure dressing and Vent Ward on Bastion (first-hit Armor) proves why
// pre-impact shield removal differs: the other mitigation layers cannot
// intercept shield stripping directly.
import fs from 'node:fs';import * as E from '../../dist/engine.js';
const content=JSON.parse(fs.readFileSync(new URL('../../dist/content.json',import.meta.url)));E.configure(content);
const stage=JSON.parse(fs.readFileSync(new URL('../../dist/campaign/catalog.private.json',import.meta.url)));
const P=(q,r)=>({q,r}),T='N:bastion',A='S:patch',H='S:ram';
function fixture(id,on){
 const card=id.startsWith('cmd_strike')?'cmd_strike':'cmd_bolt',hook=card==='cmd_strike'?'cross.strip':'overload.peel';
 const south=E.completeDeck({characters:['patch','ram','zip','coil'],commonCards:[card]}),
 north=E.completeDeck({characters:['bastion','patch','zip','volt'],commonCards:['fac_vent']});
 const s=E.createMatch({objective:'assault',south,north,mapId:'atrium',progression:{version:1,rulesId:stage.rules.id,kind:'solo',cap:15,teams:{S:{[card]:{level:15,stats:{},hooks:on?{[hook]:{}}:{},evolutions:on?[id]:[]}},N:{}}}});
 s.units[A].position=P(0,0);s.units[H].position=P(1,0);s.units[T].position=P(1,-1);s.units[T].shield=1;s.units[T].pressureDressing={expires:2};s.units[T].ventGuard={expires:2};s.units[T].mark={sourceTeam:'S',expiresAfterSourceTurn:3};
 const ci=Object.keys(s.cardInstances).find(x=>s.cardInstances[x].owner==='S'&&s.cardInstances[x].definitionId===card);
 for(const z of ['hand','drawPile','discardPile'])s.players.S[z]=s.players.S[z].filter(x=>x!==ci);s.players.S.hand.push(ci);s.players.S.energy=6;
 const base={type:'play',actorId:A,cardId:ci,targetId:T},variant={...base,...(card==='cmd_strike'?{crossfire:{kind:'strip',helperId:H}}:{overload:{kind:'peel'}})};
 return {s,base,variant};
}
const cases=['cmd_strike.1.b','cmd_bolt.1.b'].map(id=>({id,create(on){return fixture(id,on).s},positive:{commands(_s,on){const f=fixture(id,on);return [on?f.variant:f.base]},probes:[{pool:'units',id:T,field:'shield'},{pool:'units',id:T,field:'health'}],active:[0,8],control:[1,8]},negative:{commands(_s,on){return [fixture(id,on).base]},probes:[{pool:'units',id:T,field:'shield'},{pool:'units',id:T,field:'health'}],active:[1,8],control:[1,8]}}));
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
