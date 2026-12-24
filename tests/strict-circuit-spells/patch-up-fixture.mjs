import fs from 'node:fs';import * as E from '../../dist/engine.js';import {CHOICE_BINDINGS as B} from '../../dist/progression/implemented.js';
const content=JSON.parse(fs.readFileSync(new URL('../../dist/content.json',import.meta.url)));E.configure(content);
const stage=JSON.parse(fs.readFileSync(new URL('../../dist/campaign/catalog.private.json',import.meta.url)));
const P=(q,r)=>({q,r}),end={type:'end'},jab=(actorId,targetId)=>({type:'basic',action:'jab',actorId,targetId});
const deck=E.completeDeck({characters:['patch','ram','zip','coil'],commonCards:['cmd_dash']});
function fixture(id,on){
 const tr={level:15,evolutions:on?[id]:[],hooks:on?{[stage.rows.find(r=>r.id==='sig_patch_up').milestones.flatMap(m=>m.choices).find(c=>c.id===id).hook]:true}:{},stats:{'effect.amount':4}};
 const patch={level:15,evolutions:['patch.1.a'],hooks:{'patch.fieldMedic':true},stats:{}};
 let s=E.createMatch({objective:'assault',south:deck,north:deck,mapId:'atrium',progression:{version:1,teams:{S:{sig_patch_up:tr,patch},N:{}},kind:'solo',cap:15,rulesId:stage.rules.id}});
 const A='S:patch',V='S:ram',W='S:zip',N='N:ram',u=s.units;
 u[A].position=P(0,0);u[V].position=P(0,2);u[W].position=P(-1,2);u[N].position=P(1,1);u[V].health=1;u[W].health=1;
 s.players.S.energy=5;const card=Object.keys(s.cardInstances).find(x=>s.cardInstances[x].definitionId==='sig_patch_up'&&s.cardInstances[x].owner==='S');
 for(const z of ['hand','drawPile','discardPile'])s.players.S[z]=s.players.S[z].filter(x=>x!==card);s.players.S.hand.push(card);
 let base={type:'play',actorId:A,cardId:card,targetId:V},variant=base,follow=[];
 if(id==='sig_patch_up.1.a'){u[V].position=P(0,1);u[N].position=P(1,0);u[W].position=P(-1,1);follow=[end,end];}
 if(id==='sig_patch_up.2.a')variant={...base,healSplit:{targetId:W,amount:2}};
 if(id==='sig_patch_up.2.b'){u[V].health=6;variant={...base,pressureDressing:true};follow=[end,jab(N,V)];}
 if(id==='sig_patch_up.3.a'){
  u[A].position=P(0,1);u[V].position=P(1,2);u[W].position=P(-1,1);
  s=E.apply(E.apply(s,end),end);s.players.S.energy=5;s.units[V].health=6;
  base={...base,medicalOriginId:W};variant={...base,returnVisit:true};follow=[end,jab(N,V)];
 }
 if(id==='sig_patch_up.3.b'){u[V].health=E.unitMaxHealth(u[V])-1;variant={...base,evacHex:P(0,1)};}
 return {s,base,variant,follow};
}
export {E,fixture};
