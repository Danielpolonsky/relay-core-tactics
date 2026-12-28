import test from 'node:test';import assert from 'node:assert/strict';import * as E from '../dist/engine.js';import C from '../dist/content.json' with {type:'json'};import {circuitFinalBindings as B} from '../dist/progression/circuit-final.js';
E.configure(C);const P=(q,r)=>({q,r}),M={sourceTeam:'N',expiresAfterSourceTurn:10},R='S:patch',V='S:volt',Q='S:zip',T='N:rook',U='N:ram',W='N:patch',OP='N:zip',end={type:'end'},jab=(actorId,targetId)=>({type:'basic',action:'jab',actorId,targetId}),step=(actorId,p)=>({type:'basic',action:'step',actorId,path:[p]}),u=(s,i)=>s.units[i],hp=(s,i)=>u(s,i).health,sh=(s,i)=>u(s,i).shield,g=(s,i)=>u(s,i).position;
const kinds={sig_brace:'coil',sig_link_line:'loom',sig_tag:'spark',sig_scatterburst:'fuse',sig_ricochet:'glint'};
function go(s,c){const j=JSON.stringify(s),r=E.apply(s,c);E.invariants(r);assert.deepEqual(r,E.apply(JSON.parse(j),JSON.parse(JSON.stringify(c))));assert.equal(j,JSON.stringify(s));return r;}
function fx(id,k,on=true){
 const owner=kinds[id],A='S:'+owner,sid=id+'.'+k[0]+'.'+k[1],tr={level:1,stats:{},hooks:on?{[B[sid].hook]:{}}:{},evolutions:on?[sid]:[]};
 let s=E.createMatch({south:E.completeDeck({characters:[owner,'patch','volt','zip'],commonCards:['cmd_guard','cmd_mark']}),north:E.completeDeck({characters:['rook','ram','patch','zip']}),objective:'assault',mapId:'atrium',progression:{version:1,rulesId:'fixture',kind:'solo',cap:15,teams:{S:{[id]:tr},N:{}}}});
 const pp={[A]:[0,0],[R]:[-1,1],[V]:[0,-1],[Q]:[-1,-1],[T]:[1,0],[U]:[1,-1],[W]:[2,-1],[OP]:[1,1]};
 const set=(i,p)=>u(s,i).position=P(...p),hand=id=>{const c=Object.keys(s.cardInstances).find(x=>s.cardInstances[x].owner==='S'&&s.cardInstances[x].definitionId===id);assert.ok(c);for(const z of ['hand','drawPile','discardPile'])s.players.S[z]=s.players.S[z].filter(x=>x!==c);s.players.S.hand.push(c);return c;};
 for(const [i,p] of Object.entries(pp)){set(i,p);u(s,i).shield=0;u(s,i).mark=null;}
 const card=hand(id),o={k},c={type:'play',mode:'printed',cardId:card,actorId:A,circuitVariant:o};
 const wound=(id,n=1)=>u(s,id).health-=n,charge=()=>s.players.S.energy=6;
 const takeShare=()=>{set(V,[-1,-2]);set(Q,[-2,1]);charge();s=go(s,{type:'play',cardId:hand('cmd_guard'),actorId:A});charge();};
 const counter=()=>{charge();s=go(s,end);s=go(s,jab(T,A));s=go(s,end);charge();};
 if(id==='sig_brace'){
  if(k==='1a'||k==='1b')o.peer=T;
  if(k==='2a'){takeShare();o.peer=T;o.via=R;o.hex=P(0,1);}
  if(k==='2b')o.peer=R;
  if(k==='3a'){set(U,[2,-1]);set(W,[2,-2]);}
  if(k==='3b'){o.peer=T;o.hex=P(0,1);}
 }
 if(id==='sig_link_line'){c.targetIds=[R,V];u(s,R).shield=1;
  if(k==='1b'){o.peer=R;u(s,R).mark=M;}
  if(k==='2a'){takeShare();c.targetIds=[V];o.peer=V;o.via=R;o.from=V;u(s,V).shield=1;wound(V,2);}
  if(k==='2b'){c.targetIds=[R];wound(R,2);}
  if(k==='3a'||k==='3b'){u(s,V).shield=1;o.peer=R;o.via=V;}
 }
 if(id==='sig_tag'){c.targetIds=[T];if(['1a','2a','2b','3a'].includes(k))o.peer=R;
  if(k==='1b')o.hex=P(0,1);
  if(k==='2a')counter();if(k==='2a'||k==='2b')u(s,R).mark=M;
  if(k==='3a')u(s,T).health=1;
  if(k==='3b'){c.targetIds=[T,U];u(s,T).mark=M;}
 }
 if(id==='sig_scatterburst'){
  c.hex=P(0,1);if(k==='1a')o.dir=P(1,0);
  if(k==='1b'||k==='2b')c.hex=P(-1,1);
  if(k==='2a'){counter();c.hex={...g(s,A)};}
  if(k==='3a'){o.ignoreAlly=true;set(OP,[2,1]);}
 }
 if(id==='sig_ricochet'){
  c.targetId=T;
  if(k==='1a'){set(R,[0,1]);set(V,[-1,1]);set(W,[0,2]);o.via=R;o.peer=W;}
  if(k==='1b'){u(s,T).shield=3;}
  if(k==='2a'){counter();o.peer=U;}
  if(k==='2b')o.hex=P(0,1);
  if(k==='3b'){o.via=R;o.peer=A;}
 }
 charge();return{s,c,card,A};}
function outcome(id,k,b,r,c,A){
 const o=c.circuitVariant,parcel=slot=>r.circuitParcels?.find(x=>x.slot===slot);
 if(id==='sig_brace'){
  if(k==='1a'||k==='1b'){assert.deepEqual(g(r,T),g(b,T));if(k==='1b')assert.equal(u(r,T).mark.sourceTeam,'S');}
  if(k==='2a')assert.deepEqual(g(r,T),o.hex);
  if(k==='2b'){assert.equal(sh(r,R),sh(b,R)+1);assert.equal(sh(r,A),sh(b,A));}
  if(k==='3a')assert.equal(parcel('pushEntry').source,A+'@0');
  if(k==='3b')assert.deepEqual(g(r,A),o.hex);
 }
 if(id==='sig_link_line'){
  if(k==='1a'){assert.ok(sh(r,R)>sh(b,R));assert.ok(sh(r,V)>sh(b,V));}
  if(k==='1b'){assert.equal(u(r,R).mark,null);assert.equal(sh(r,R),sh(b,R));}
  if(k==='2a'){assert.equal(hp(r,V),hp(b,V));assert.equal(sh(r,R),sh(b,R)+1);}
  if(k==='2b'){assert.equal(hp(r,R),hp(b,R)+2);assert.equal(sh(r,V),sh(b,V));}
  if(k==='3a'){assert.equal(parcel('linkedShield').on,R+'@0');const n=go(r,end);u(n,T).position=P(-1,2);const z=go(n,jab(T,R));assert.equal(z.circuitParcels,undefined);assert.equal(sh(z,V),sh(n,V)-1);}
  if(k==='3b'){assert.equal(parcel('linkedPair').pair.length,2);assert.equal(go(r,end).circuitParcels,undefined);}
 }
 if(id==='sig_tag'){
  if(k==='1a'){assert.equal(u(r,T).mark.sourceTeam,'S');assert.ok(parcel('sight'));assert.equal(u(r,R).mark,null);}
  if(k==='1b'){assert.ok(parcel('tripMark'));const n=go(go(r,end),step(T,o.hex));assert.equal(u(n,T).mark.sourceTeam,'S');assert.equal(n.circuitParcels,undefined);}
  if(k==='2a'||k==='2b')assert.equal(u(r,R).mark,null);
  if(k==='3a'){assert.ok(parcel('tagSpot'));const n=go(r,jab(V,T));assert.equal(g(n,T),null);assert.equal(sh(n,R),sh(b,R)+1);}
  if(k==='3b'){assert.equal(u(r,T).mark,null);assert.deepEqual(u(r,U).mark,M);}
 }
 if(id==='sig_scatterburst'){
  if(k==='1a'){assert.equal(hp(r,T),hp(b,T)-1);assert.equal(hp(r,A),hp(b,A));}
  if(k==='1b')assert.equal(hp(r,R),hp(b,R));
  if(k==='2a'||k==='3a'||k==='3b')assert.ok(parcel('blast'));
  if(k==='2b'){assert.equal(hp(r,R),hp(b,R));assert.equal(sh(r,R),sh(b,R)+1);}
  if(k==='3a'){const n=go(r,step(R,P(0,1)));assert.ok(n.circuitParcels[0].ignored);const z=go(go(n,end),step(T,P(1,1)));assert.equal(z.circuitParcels,undefined);assert.ok(hp(z,R)<hp(n,R)||sh(z,R)<sh(n,R));}
  if(k==='3b'){const z=go(r,step(R,P(0,1)));assert.equal(z.circuitParcels,undefined);assert.ok(hp(z,R)<hp(r,R));}
 }
 if(id==='sig_ricochet'){
  if(k==='1a'){assert.equal(hp(r,W),hp(b,W)-1);assert.equal(hp(r,R),hp(b,R));}
  if(k==='1b'){assert.equal(sh(r,T),0);assert.equal(hp(r,U),hp(b,U));}
  if(k==='2a')assert.equal(hp(r,U),hp(b,U)-1);
  if(k==='2b'){assert.ok(parcel('bounceHit'));const n=go(r,end),z=go(n,step(T,o.hex));assert.equal(z.circuitParcels,undefined);assert.equal(hp(z,T),hp(n,T)-1);}
  if(k==='3a')assert.ok(parcel('sight'));
  if(k==='3b')assert.ok(parcel('prevent'));
 }
}
for(const id of Object.keys(kinds))for(const k of ['1a','1b','2a','2b','3a','3b'])test(id+' '+k+' actual paid signature, branch outcome and rejection',()=>{const{s,c,card,A}=fx(id,k),r=go(s,c);assert.equal(r.players.S.energy,s.players.S.energy-E.CA[id].energy);assert.equal(r.players.S.discardPile.filter(x=>x===card).length,1);assert.ok(E.legalActions(s,{cardId:card,actorId:A}).some(x=>x.circuitVariant?.k===k));assert.throws(()=>E.apply(fx(id,k,false).s,c));assert.throws(()=>E.apply(r,c));outcome(id,k,s,r,c,A);});

test('Remote primer distinguishes trigger and ignore on every legal destination without exposing the policy in public markers',async()=>{
 const ui=await import('../dist/progression/battle-ui.js');
 const {s,c,card,A}=fx('sig_scatterburst','3a');
 const pairs=new Map();
 for(const order of ui.battleOrders(E,s,{cardId:card,actorId:A})){
  if(order.circuitVariant?.k!=='3a')continue;
  const key=E.key(order.hex),ignore=order.circuitVariant.ignoreAlly;
  const policy=ui.orderTargets(s,order,C).rows.find(r=>r.label==='Primer')?.text;
  assert.equal(policy,ignore?'Ignore first allied entry':'Trigger on allied entry');
  if(!pairs.has(key))pairs.set(key,new Map());
  pairs.get(key).set(ignore,order);
 }
 assert.equal(pairs.size,25);
 for(const pair of pairs.values())assert.equal(pair.size,2);
 const markers=[];
 for(const [ignore,order] of pairs.get(E.key(c.hex))){
  const before=go(s,order);
  const after=go(before,{type:'basic',action:'step',actorId:'S:patch',path:[c.hex]});
  assert.equal(after.units['S:patch'].health,ignore?5:3);
  assert.equal(!!after.circuitParcels?.[0]?.ignored,ignore);
  assert.equal(after.circuitParcels?.length||0,ignore?1:0);
  markers.push([ui.battleMarkers(before,'N',C,{allowOwn:true}),ui.battleMarkers(before,'S',C,{allowOwn:true,replay:true})]);
 }
 assert.deepEqual(markers[0],markers[1]);
});
