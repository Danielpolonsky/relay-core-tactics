import test from 'node:test';import assert from 'node:assert/strict';import * as E from '../dist/engine.js';import C from '../dist/content.json' with {type:'json'};import {circuitFinalBindings as B} from '../dist/progression/circuit-final.js';
E.configure(C);const P=(q,r)=>({q,r}),M={sourceTeam:'N',expiresAfterSourceTurn:10},R='S:patch',V='S:volt',Q='S:zip',L='S:relay',T='N:zip',U='N:ram',W='N:patch',OP='N:rook',G='S:gun',end={type:'end'},jab=(actorId,targetId)=>({type:'basic',action:'jab',actorId,targetId}),step=(actorId,p)=>({type:'basic',action:'step',actorId,path:Array.isArray(p)?p:[p]}),u=(s,i)=>s.units[i]||s.buildings[i],hp=(s,i)=>u(s,i).health,sh=(s,i)=>u(s,i).shield,g=(s,i)=>u(s,i).position;
const kinds={sig_slipstream:'zip',sig_grapple:'hook',sig_lunge:'rook',sig_volt_capacitor:'volt',sig_relay_orders:'relay',sig_bastion_battery:'bastion'};
function go(s,c){const j=JSON.stringify(s),r=E.apply(s,c);E.invariants(r);assert.deepEqual(r,E.apply(JSON.parse(j),JSON.parse(JSON.stringify(c))));assert.equal(j,JSON.stringify(s));return r;}
function fx(id,k,on=true){
 const owner=kinds[id],A='S:'+owner,sid=id+'.'+k[0]+'.'+k[1],tr={level:1,stats:{},hooks:on?{[B[sid].hook]:{}}:{},evolutions:on?[sid]:[]},heist=id==='sig_grapple'&&k==='3a';
 let s=E.createMatch({south:E.completeDeck({characters:[...new Set([owner,'patch','volt','zip','relay'])].slice(0,heist?3:4),commonCards:['cmd_guard','cmd_dash','build_arc_turret','build_phase_gate']}),north:E.completeDeck({characters:(heist?['zip','ram','patch']:['zip','ram','patch','rook']),commonCards:['build_arc_turret','build_charge_generator']}),objective:heist?'heist':'assault',mapId:'atrium',progression:{version:1,rulesId:'fixture',kind:'solo',cap:15,teams:{S:{[id]:tr},N:{}}}});
 const pp={[R]:[-1,1],[V]:[0,-1],[Q]:[-1,-1],[L]:[0,2],[T]:[1,0],[U]:[1,-1],[W]:[2,-1],[OP]:[1,1],[A]:[0,0]};
 const set=(i,p)=>{if(u(s,i))u(s,i).position=P(...p)},hand=(id,team='S',tohand=true)=>{const c=Object.keys(s.cardInstances).find(x=>s.cardInstances[x].owner===team&&s.cardInstances[x].definitionId===id);assert.ok(c,id);for(const z of ['hand','drawPile','discardPile'])s.players[team][z]=s.players[team][z].filter(x=>x!==c);if(tohand)s.players[team].hand.push(c);return c;};
 for(const [i,p] of Object.entries(pp))if(u(s,i)){set(i,p);u(s,i).shield=0;u(s,i).mark=null;}
 const card=hand(id),o={k},c={type:'play',mode:'printed',cardId:card,actorId:A,circuitVariant:o};
 const wound=(i,n=1)=>u(s,i).health-=n,charge=()=>s.players.S.energy=6;
 const counter=(p=[1,0])=>{set(T,p);charge();s=go(s,end);s=go(s,jab(T,A));s=go(s,end);charge();};
 const guard=()=>{charge();s=go(s,{type:'play',cardId:hand('cmd_guard'),actorId:A});charge();};
 const gun=(i,team,p,kind='turret',sharedCard)=>{const characterId={turret:'arc_turret',generator:'charge_generator',gate:'phase_gate'}[kind],cardId=sharedCard||hand('build_'+characterId,team,false);s.buildings[i]={id:i,kind,characterId,cardId,isBuilding:true,shield:0,health:kind==='gate'?3:4,spores:0,team,position:P(...p),readyAtOwnerTurn:0};return cardId;};
 if(id==='sig_slipstream'){
  c.path=[P(-1,1),P(-1,2)];
  if(k==='1a'){set(R,[-1,2]);set(T,[2,1]);set(U,[2,-2]);set(OP,[-2,-1]);charge();s=go(s,step(R,P(-1,1)));c.path=[P(1,0),P(0,1),P(-1,1),P(-2,2),P(-1,2)];}
  if(k==='2a'){charge();s=go(s,step(A,P(-1,0)));c.path=[P(-1,1),P(-1,2)];}
  if(k==='2b'){c.path=[];o.peer=R;}
  if(k==='3a'){u(s,A).shield=1;o.peer=R;o.hex=P(0,1);}
  if(k==='3b'){c.path=[P(0,1)];o.hex=P(0,2);set(L,[-1,2]);}
 }
 if(id==='sig_grapple'){
  c.targetId=T;set(T,[0,3]);set(W,[2,-2]);set(OP,[1,1]);
  if(k==='1a'){c.targetId=R;set(R,[0,3]);set(T,[1,0]);}
  if(k==='2a'){set(T,[0,1]);charge();s=go(s,end);s=go(s,jab(T,A));s.players.N.energy=6;s=go(s,step(T,[P(0,2),P(0,3),P(0,4)]));s=go(s,end);charge();s=go(s,step(R,P(0,1)));o.peer=R;}
  if(k==='2b')u(s,T).shield=1;
  if(k==='3a'){set(R,[1,-1]);set(U,[2,-1]);set(T,[1,0]);s.core={mode:'carried',carrierId:T};charge();s=go(s,end);s=go(s,jab(T,A));s.players.N.energy=6;s=go(s,step(T,P(1,1)));s=go(s,end);o.via=R;}
 }
 if(id==='sig_lunge'){
  c.targetId=T;c.path=[];
  if(k==='1a')c.path=[P(0,1)];
  if(k==='2a'){u(s,T).health=1;set(R,[0,1]);charge();s=go(s,jab(A,T));charge();s=go(s,{type:'play',cardId:hand('cmd_dash'),actorId:A,path:[P(0,0)]});c.targetId=U;}
  if(k==='2b'){set(T,[2,-1]);set(W,[2,-2]);gun('N:gun','N',[1,0]);gun(G,'S',[-1,0]);o.via=G;c.targetId='N:gun';}
  if(k==='3a'){u(s,T).health=1;o.peer=R;}
  if(k==='3b'){set(R,[0,1]);o.peer=R;o.hex=P(1,1);set(OP,[3,-2]);}
 }
 if(id==='sig_volt_capacitor'){
  c.targetId=R;
  if(k==='2a'||k==='3a'){set(Q,[-1,0]);u(s,A).shield=3;u(s,R).shield=3;u(s,Q).mark=M;charge();s=go(go(s,end),end);o.peer=Q;}
  if(k==='2b'){u(s,R).shield=3;u(s,R).mark=M;}
  if(k==='3b'){o.peer=Q;set(Q,[-1,0]);}
 }
 if(id==='sig_relay_orders'){
  c.targetId=R;
  if(k==='1b'||k==='2a'||k==='2b'){if(k==='2a'){set(V,[-1,-2]);set(Q,[-2,1]);guard();}charge();s=go(s,step(R,P(0,1)));if(k==='1b')u(s,R).mark=M;if(k==='2a')u(s,R).spores=1;if(k==='2b'){o.peer=A;}}
  if(k==='3a'){set(R,[0,1]);set(V,[-1,0]);set(Q,[-1,-1]);const card=gun('S:gate1','S',[-1,1],'gate');gun('S:gate2','S',[-2,1],'gate',card);}
  if(k==='3b'){c.targetId=Q;set(Q,[-1,0]);set(R,[-1,1]);}
 }
 if(id==='sig_bastion_battery'){
  if(k==='1a')wound(A,1);
  if(k==='1b')wound(A,1);
  if(k==='2a'||k==='3a'){counter();if(k==='2a'){gun(G,'S',[-1,0]);wound(G,2);o.peer=G;}else{wound(R,2);o.peer=R;}}
  if(k==='2b'){wound(A,2);u(s,A).mark=M;u(s,A).spores=2;}
  if(k==='3b'){wound(A,2);u(s,A).shield=1;wound(R,1);o.peer=R;}
 }
 charge();return {s,c,card,A};}
function outcome(id,k,b,r,c,A){
 const o=c.circuitVariant,parcel=slot=>r.circuitParcels?.find(x=>x.slot===slot);
 if(id==='sig_slipstream'){
  if(k==='1a'){assert.deepEqual(g(r,A),P(-1,2));assert.equal(r.units[R].cfo.departure,undefined);}if(k==='1b')assert.equal(sh(r,R),sh(b,R)+1);
  if(k==='2a'){assert.equal(sh(r,A),sh(b,A)-1);assert.equal(sh(r,R),sh(b,R)+1);}
  if(k==='2b'){assert.deepEqual(g(r,A),g(b,R));assert.deepEqual(g(r,R),g(b,A));}
  if(k==='3a'){assert.deepEqual(g(r,R),o.hex);assert.equal(sh(r,A),sh(b,A)-1);assert.ok(parcel('shieldCell'));}
  if(k==='3b'){assert.ok(parcel('retreatHit'));const z=go(go(r,end),jab(T,A));assert.deepEqual(g(z,A),o.hex);assert.equal(z.circuitParcels,undefined);}
 }
 if(id==='sig_grapple'){
  if(k==='1a'){assert.deepEqual(g(r,R),P(0,1));assert.equal(hp(r,R),hp(b,R));}
  if(k==='1b'){assert.deepEqual(g(r,T),P(0,2));assert.ok(parcel('sight'));}
  if(k==='2a'){assert.deepEqual(g(r,T),P(0,2));assert.equal(sh(r,R),sh(b,R)+1);}
  if(k==='2b'){assert.equal(sh(r,T),0);assert.equal(sh(r,A),sh(b,A)+1);}
  if(k==='3a'){assert.deepEqual(g(r,T),P(1,0));assert.equal(r.core.carrierId,T);}
  if(k==='3b'){assert.deepEqual(g(r,T),g(b,T));assert.ok(u(r,T).root);}
 }
 if(id==='sig_lunge'){
  if(k==='1a'){assert.equal(hp(r,T),hp(b,T));assert.deepEqual(g(r,A),c.path[0]);}
  if(k==='1b'){assert.equal(sh(r,A),sh(b,A)+1);assert.equal(hp(r,T),hp(b,T)-2);}
  if(k==='2a'){assert.ok(parcel('rallyRoute'));const n=go(r,step(A,[P(0,1),P(1,0)]));assert.equal(n.circuitParcels,undefined);assert.deepEqual(g(n,A),P(1,0));}
  if(k==='2b'){assert.ok(parcel('gunSight'));assert.equal(hp(r,'N:gun'),hp(b,'N:gun')-2);}
  if(k==='3a'){assert.equal(g(r,T),null);const n=go(r,step(R,[P(0,0),P(1,0)]));assert.equal(n.circuitParcels,undefined);}
  if(k==='3b')assert.deepEqual(g(r,R),o.hex);
 }
 if(id==='sig_volt_capacitor'){
  if(k==='1b'){assert.ok(parcel('preShield'));assert.equal(sh(r,R),sh(b,R));}
  if(k==='2a'){assert.equal(u(r,Q).mark,null);assert.equal(sh(r,R),3);}
  if(k==='2b'){assert.equal(u(r,R).mark,null);assert.equal(sh(r,R),3);}
  if(k==='3a'){assert.equal(sh(r,Q),sh(b,Q)+1);assert.ok(r.cfoSpent[A+':cap']);}
  if(k==='3b'){assert.equal(sh(r,R),sh(b,R)+1);assert.equal(sh(r,Q),sh(b,Q)+1);}
 }
 if(id==='sig_relay_orders'){
  if(k==='1a'){const n=go(r,step(R,P(0,1)));assert.equal(u(n,R).basicMoveTurn,null);assert.equal(n.circuitParcels,undefined);assert.equal(u(n,R).extraMoveReadiedTurn,n.globalTurn);}
  if(k==='1b'){assert.equal(u(r,R).mark,null);assert.equal(u(r,R).basicMoveTurn,null);}
  if(k==='2a'){assert.equal(u(r,R).spores,0);assert.equal(u(r,R).basicMoveTurn,null);}
  if(k==='2b'){assert.equal(u(r,A).basicMoveTurn,r.globalTurn);assert.equal(u(r,R).basicMoveTurn,null);}
  if(k==='3a'){const n=go(r,{type:'travel',buildingId:'S:gate1',exitId:'S:gate2',actorId:R,hex:P(-2,2)});assert.equal(u(n,R).basicMoveTurn,null);assert.equal(n.circuitParcels,undefined);}
  if(k==='3b'){const n=go(r,step(Q,[P(-1,1),P(0,1)]));assert.equal(n.circuitParcels,undefined);assert.deepEqual(g(n,Q),P(0,1));}
 }
 if(id==='sig_bastion_battery'){
  if(k==='1a'){assert.equal(hp(r,A),E.unitMaxHealth(u(r,A)));assert.equal(sh(r,A),sh(b,A)+1);}
  if(k==='1b'){assert.equal(hp(r,A),hp(b,A));assert.ok(parcel('healHit'));}
  if(k==='2a')assert.equal(hp(r,G),hp(b,G)+2);
  if(k==='2b'){assert.equal(u(r,A).mark,null);assert.equal(u(r,A).spores,1);assert.equal(hp(r,A),hp(b,A));}
  if(k==='3a')assert.equal(hp(r,R),hp(b,R)+2);
  if(k==='3b'){assert.equal(hp(r,A),hp(b,A)+2);assert.equal(sh(r,A),sh(b,A)-1);assert.equal(sh(r,R),sh(b,R)+1);}
 }
}
for(const id of Object.keys(kinds))for(const k of id==='sig_volt_capacitor'?['1b','2a','2b','3a','3b']:['1a','1b','2a','2b','3a','3b'])test(id+' '+k+' paid cast, gated option and board effect',()=>{const{s,c,card,A}=fx(id,k),r=go(s,c);assert.equal(r.players.S.energy,s.players.S.energy-E.CA[id].energy);assert.equal(r.players.S.discardPile.filter(x=>x===card).length,1);assert.ok(E.legalActions(s,{cardId:card,actorId:A}).some(x=>x.circuitVariant?.k===k));assert.throws(()=>E.apply(fx(id,k,false).s,c));assert.throws(()=>E.apply(r,c));outcome(id,k,s,r,c,A);});

test('Self Repair reserves, heals only after new surviving health damage, then expires',()=>{const {s,c,A}=fx('sig_bastion_battery','1b'),r=go(s,c);assert.equal(hp(r,A),hp(s,A));const n=go(r,end);n.players.N.energy=6;const z=go(n,jab(U,A));assert.ok(hp(z,A)>hp(r,A)-1);assert.equal(z.circuitParcels,undefined);assert.equal(go(n,end).circuitParcels,undefined);});
test('Ready Move is one refresh only and expires if not used',()=>{const {s,c}=fx('sig_relay_orders','1a'),r=go(s,c),n=go(r,step(R,P(0,1))),z=go(n,step(R,P(-1,1)));assert.throws(()=>E.apply(z,step(R,P(0,1))));assert.equal(z.circuitParcels,undefined);assert.equal(go(r,end).circuitParcels,undefined);});
