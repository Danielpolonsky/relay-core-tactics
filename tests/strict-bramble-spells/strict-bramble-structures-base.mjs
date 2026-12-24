import fs from 'node:fs';import C from '../../dist/content.json' with {type:'json'};import * as E from '../../dist/engine.js';
E.configure(C);const stage=JSON.parse(fs.readFileSync(new URL('../../private-progression/strict-stage.json',import.meta.url)));
const P=(q,r)=>({q,r}),T={type:'end'},S='S:scout',U='S:flint',V='S:oak',J='S:waykeeper',N='N:coil',mark={sourceTeam:'N',expiresAfterSourceTurn:5};
const move=(i,q,r)=>({type:'basic',action:'step',actorId:i,path:[P(q,r)]}),u=(id,field,on,off)=>({pool:'units',id,field,on,off});
const deck=E.completeDeck({characters:['scout','flint','oak','waykeeper'],commonCards:['build_acorn_cache','build_tunnel_entrance','build_tunnel_entrance']}),enemy=E.completeDeck({characters:['coil','patch','loom','zip']});
function create(id,on,extra={}){
 const card=id.split('.')[0],hook=stage.rows.find(r=>r.id===card).milestones.flatMap(m=>m.choices).find(c=>c.id===id).hook;
 const tr={level:15,stats:{},evolutions:on?[id]:[],hooks:on?{[hook]:{}}:{}};
 const s=E.createMatch({south:deck,north:enemy,objective:'assault',deploymentMode:'paid',progression:{version:1,rulesId:stage.rules.id,kind:'solo',cap:15,teams:{S:{[card]:tr},N:{}}}});
 s.players.S.energy=6;s.players.N.energy=6;
 const put=(id,p)=>{const x=s.units[id];x.position=p;x.health=E.unitMaxHealth(x);x.deployments=1;return x;};
 const add=(id,cd,position)=>{const key=Object.keys(s.cardInstances).find(k=>s.cardInstances[k].owner==='S'&&s.cardInstances[k].definitionId===cd&&!Object.values(s.buildings).some(b=>b.cardId===k));if(!key)throw Error(cd);for(const zone of ['drawPile','discardPile','hand'])s.players.S[zone]=s.players.S[zone].filter(i=>i!==key);const c=E.matchCardDefinition(s,key).effect.buildingId,b=E.CH[c]; return s.buildings[id]={id,characterId:c,team:'S',position,isBuilding:true,kind:b.kind,health:b.maxHealth,shield:0,spores:0,cardId:key,readyAtOwnerTurn:0,training:structuredClone(s.cardInstances[key].training)};};
 if(card==='build_tunnel_entrance'){
  add('entry',card,P(0,0));add('exit',card,P(2,-1));const a=put(S,P(0,1)),rear=put(U,P(-1,1)),guard=put(V,P(2,-2));put(J,P(0,2));put(N,P(-2,-1));
  if(id.endsWith('.1.a'))a.mark=mark;
  if(id.endsWith('.1.b'))a.shield=2;
  if(id.endsWith('.2.a'))a.shield=1;
  if(id.endsWith('.2.b')){a.health--;guard.shield=1;}
  if(id.endsWith('.3.a')){a.shield=1;guard.spores=2;}
 }else if(card==='build_acorn_cache'){
  add('cache',card,P(0,0));const a=put(S,P(0,1)),v=put(U,P(1,0));put(V,P(-1,2));put(J,P(0,2));put(N,P(-2,-1));
  if(id.endsWith('.1.a')){a.health--;v.health--;v.shield=1;}
  if(id.endsWith('.1.b')){a.health--;a.mark=mark;}
  if(id.endsWith('.3.a')){s.units[V].health--;}
 }else{
  add('decoy',card,P(0,0));put(S,P(-1,2));put(U,P(-1,1));put(V,P(1,1));put(J,P(2,-1));put(N,P(0,-2));
 }
 return s;
}
const travel={type:'travel',actorId:S,buildingId:'entry',exitId:'exit',hex:P(3,-2)};
const consumed=(on,off)=>({pool:'buildings',id:'decoy',field:'health',on,off});
const specs={
 'build_tunnel_entrance.1.a':[[travel],[u(S,'mark',null,mark)]],
 'build_tunnel_entrance.1.b':[[travel,move(U,0,1)],[u(S,'shield',1,2),u(U,'shield',1,0)]],
 'build_tunnel_entrance.2.a':[[travel],[u(S,'shield',0,1),u(U,'shield',1,0)]],
 'build_tunnel_entrance.2.b':[[travel],[u(S,'shield',1,0),u(V,'shield',0,1)]],
 'build_tunnel_entrance.3.a':[[travel],[u(S,'shield',0,1),u(V,'spores',1,2)]],
 'build_acorn_cache.1.a':[[T,T],[u(S,'health',3,2),u(U,'health',3,4)]],
 'build_acorn_cache.1.b':[[T,T],[u(S,'health',2,3),u(S,'mark',null,mark)]],
 'build_acorn_cache.2.a':[[move(S,1,1)],[u(S,'shield',1,0)]],
 'build_acorn_cache.3.a':[[T,T,move(V,-1,1)],[u(V,'health',8,7)]],
 'sig_waykeeper_decoy.1.a':[[T,move(N,0,-1)],[u(N,'health',6,5),u(N,'root',{untilOwnerTurn:2},null),consumed(null,null)]],
 'sig_waykeeper_decoy.1.b':[[T,move(N,0,-1)],[u(N,'health',7,5),u(N,'mark',{sourceTeam:'S',expiresAfterSourceTurn:2},null),consumed(null,null)]],
 'sig_waykeeper_decoy.2.a':[[T,move(N,0,-1)],[u(N,'health',4,5),consumed(null,null)]],
 'sig_waykeeper_decoy.2.b':[[move(S,0,1)],[u(S,'shield',1,0),consumed(null,E.CH.decoy_drey.maxHealth)]],
};
const cases=Object.entries(specs).map(([id,[cmd,p]])=>({id,create:on=>create(id,on),positive:{commands:cmd,probes:p.map(({pool,id,field})=>({pool,id,field})),active:p.map(x=>x.on),control:p.map(x=>x.off)},negative:{commands:id.startsWith('build_tunnel')?[move(J,-1,2)]:id.startsWith('build_acorn_cache')?[move(J,1,1)]:[move(V,2,1)],probes:p.map(({pool,id,field})=>({pool,id,field})),active:p.map(x=>null),control:p.map(x=>null)}}));
// Negative probes measure the untouched initial mark/shield/health state of actor and unrelated recipient after a non-trigger command.
for(const c of cases){const s=create(c.id,false),probes=c.negative.probes; c.negative.active=c.negative.control=probes.map(p=>s[p.pool][p.id]?.[p.field]??null);}
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};

export {create,E,P,move};
