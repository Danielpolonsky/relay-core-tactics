import fs from 'node:fs';import * as E from '../../dist/engine.js';import {CHOICE_BINDINGS as B} from '../../dist/progression/implemented.js';
const content=JSON.parse(fs.readFileSync(new URL('../../dist/content.json',import.meta.url)));E.configure(content);
const stage=JSON.parse(fs.readFileSync(new URL('../../dist/campaign/catalog.private.json',import.meta.url)));
const P=(q,r)=>({q,r}),M={sourceTeam:'N',expiresAfterSourceTurn:9};
const deck=E.completeDeck({characters:['patch','ram','zip','coil'],commonCards:['cmd_dash']});
function fixture(id,on){const train={level:15,evolutions:on?[id]:[],hooks:on?{[B[id].hook]:true}:{},stats:{}},s=E.createMatch({objective:'assault',south:deck,north:deck,mapId:'atrium',progression:{version:1,teams:{S:{cmd_dash:train},N:{}},kind:'solo',cap:15,rulesId:stage.rules.id}}),a=s.units['S:ram'],v=s.units['S:patch'],w=s.units['S:zip'];
 a.position=P(0,0);v.position=P(0,1);w.position=P(-1,1);a.mark=M;s.players.S.energy=5;
 const card=Object.keys(s.cardInstances).find(x=>s.cardInstances[x].definitionId==='cmd_dash'&&s.cardInstances[x].owner==='S');
 for(const z of ['hand','drawPile','discardPile'])s.players.S[z]=s.players.S[z].filter(x=>x!==card);s.players.S.hand.push(card);
 const base={type:'play',actorId:a.id,cardId:card,path:[P(1,0)]};let variant;
 switch(id){case 'cmd_dash.1.a':variant={...base,path:[P(0,1),P(0,2)]};break;case 'cmd_dash.1.b':variant={...base,dash:{dropShield:true}};break;case 'cmd_dash.2.a':variant={...base,dash:{allyStep:{from:'arrival',unitId:v.id,hex:P(1,1)}}};break;case 'cmd_dash.2.b':variant={...base,dash:{clearMark:true}};break;case 'cmd_dash.3.a':variant={...base,dash:{allyStep:{from:'departure',unitId:w.id,hex:P(-1,0)}}};break;case 'cmd_dash.3.b':variant={...base,dash:{allyStep:{from:'vacated',unitId:v.id,hex:P(0,0)}}};break;}
 return {s,base,variant};
}
const spec={
 'cmd_dash.1.a':[['S:ram','position',P(0,2),P(1,0)]],
 'cmd_dash.1.b':[['S:patch','shield',1,0]],
 'cmd_dash.2.a':[['S:patch','position',P(1,1),P(0,1)]],
 'cmd_dash.2.b':[['S:ram','mark',null,M]],
 'cmd_dash.3.a':[['S:zip','position',P(-1,0),P(-1,1)]],
 'cmd_dash.3.b':[['S:patch','position',P(0,0),P(0,1)]],
};
const follow=id=>id==='cmd_dash.1.b'?[{type:'basic',actorId:'S:patch',action:'step',path:[P(0,0)]}]:[];
const cases=Object.entries(spec).map(([id,p])=>{const probes=p.map(([id,field])=>({pool:'units',id,field}));return {id,create(on){return fixture(id,on).s},positive:{commands(_s,on){const f=fixture(id,on);return [on?f.variant:f.base,...follow(id)]},probes,active:p.map(x=>x[2]),control:p.map(x=>x[3])},negative:{commands(_s,on){return [fixture(id,on).base,...follow(id)]},probes,active:p.map(x=>x[3]),control:p.map(x=>x[3])}}});
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
