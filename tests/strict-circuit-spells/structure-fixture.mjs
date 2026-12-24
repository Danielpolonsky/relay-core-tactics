import fs from 'node:fs';import * as E from '../../dist/engine.js';import {structureDeltas as B} from '../../dist/progression/structures.js';
const content=JSON.parse(fs.readFileSync(new URL('../../dist/content.json',import.meta.url)));E.configure(content);
const stage=JSON.parse(fs.readFileSync(new URL('../../dist/campaign/catalog.private.json',import.meta.url)));
const P=(q,r)=>({q,r}),M={sourceTeam:'N',expiresAfterSourceTurn:10};
const end={type:'end'},shot=(buildingId,targetId)=>({type:'structure',action:'fire',buildingId,actorId:buildingId,targetId}),step=(actorId,p)=>({type:'basic',action:'step',actorId,path:[p]}),jab=(actorId,targetId)=>({type:'basic',action:'jab',actorId,targetId});
const aliases={relay_pylon:'pylon',charge_generator:'generator',arc_turret:'turret',phase_gate:'gate',siege_cannon:'cannon'};
const deck=E.completeDeck({characters:['architect','volt','ram','coil'],commonCards:['build_relay_pylon','build_charge_generator','build_arc_turret','build_phase_gate']});
function fixture(id,on){
 const [card,n,k]=id.split('.'),b=Object.values(B).find(x=>x.id===id),tr={level:15,stats:{},evolutions:on?[id]:[],hooks:on?{[b.hook]:{}}:{}};
 const s=E.createMatch({south:deck,north:deck,objective:'assault',mapId:'atrium',deploymentMode:'paid',progression:{version:1,rulesId:stage.rules.id,kind:'solo',cap:15,teams:{S:{[card]:tr},N:{}}}});
 const set=(key,pos,hp)=>{const u=s.units[key];u.position=pos;u.health=hp??E.unitMaxHealth(u);u.deployments=1;u.shield=0;};
 const get=(team,id)=>Object.keys(s.cardInstances).find(x=>s.cardInstances[x].owner===team&&s.cardInstances[x].definitionId===id);
 const build=(team,def,key,pos,shared)=>{const cardId=shared||get(team,def),characterId=E.CA[def].effect.buildingId;for(const z of ['hand','drawPile','discardPile'])s.players[team][z]=s.players[team][z].filter(x=>x!==cardId);return s.buildings[key]={id:key,cardId,characterId,kind:aliases[characterId],training:s.cardInstances[cardId].training,position:pos,health:E.CH[characterId].maxHealth,team,isBuilding:true,shield:0,spores:0,readyAtOwnerTurn:0};};
 const A='S:architect',V='S:volt',R='S:ram',C='S:coil',N='N:coil',W='N:ram',S='S:device',T='N:device';
 const u=s.units;set(A,P(0,1));set(V,P(-1,0));set(N,P(0,-1));
 s.players.S.energy=6;s.players.N.energy=6;
 const d=build('S',card,S,P(0,0));let actions=[],ordinary=null;
 if(card==='build_relay_pylon'){
  if(n==='1'&&k==='a'){set(R,P(1,0),1);u[R].shield=1;actions=[end,end];}
  if(n==='1'&&k==='b'){u[A].mark=M;actions=[end,end];}
  if(n==='3'&&k==='a'){u[A].shield=3;u[V].shield=3;set(R,P(2,-2));actions=[end,end];}
  if(n==='3'&&k==='b'){u[V].shield=1;actions=[end,jab(N,S)];}
 }
 if(card==='build_charge_generator'){
  if(n==='1'&&k==='b'){const gun=build('S','build_arc_turret','S:gun',P(1,0));gun.health=1;actions=[end,end];}
  if(n==='2'&&k==='b'){u[A].health=1;u[A].mark=M;actions=[end,end];}
  if(n==='3'&&k==='a'){build('S','build_arc_turret','S:gun',P(1,-1));actions=[end,jab(N,'S:gun')];}
  if(n==='3'&&k==='b'){u[V].shield=1;actions=[end,jab(N,S)];}
 }
 if(card==='build_arc_turret'){
  if(n==='1'&&k==='b')actions=[shot(S,N)];
  if(n==='2'&&k==='a'){u[N].shield=2;actions=[shot(S,N)];}
  if(n==='2'&&k==='b'){set(W,P(1,-1));actions=[shot(S,N)];}
  if(n==='3'&&k==='a'){set(N,P(1,-2));actions=[end,step(N,P(0,-1))];}
  if(n==='3'&&k==='b'){set(R,P(1,-1));u[R].shield=1;u[A].health=2;set(A,P(1,0),2);actions=[shot(S,N)];}
 }
 if(card==='build_phase_gate'){
  const h=build('S',card,'S:exit',P(1,1),d.cardId);set(V,P(1,0));u[A].mark=M;const pos=P(1,2);
  if(n==='2'&&k==='b')u[A].health=2;
  if(n==='3'&&k==='a'){u[A].shield=3;u[V].spores=1;}
  if(n==='3'&&k==='b'){u[A].shield=1;u[V].health=2;}
  actions=[{type:'travel',actorId:A,buildingId:S,exitId:h.id,hex:pos}];if(n==='1'&&k==='b')actions.push(step(V,P(0,1)));
 }
 if(card==='sig_architect_siege'){
  if(n==='1'&&k==='a'){build('N','build_arc_turret',T,P(1,-1));actions=[shot(S,T)];}
  if(n==='2'&&k==='a'){const t=build('N','build_arc_turret',T,P(1,-1));t.fireUsedTurn=s.globalTurn-1;u[N].shield=1;actions=[shot(S,T)];}
  if(n==='2'&&k==='b'){u[N].shield=2;u[A].health=2;actions=[shot(S,N)];}
 }
 return {s,actions,ordinary:ordinary||actions};
}
export {E,fixture};
