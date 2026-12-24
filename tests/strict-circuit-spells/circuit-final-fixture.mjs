import test from 'node:test'; import assert from 'node:assert/strict'; import * as E from '../../dist/engine.js'; import C from '../../dist/content.json' with {type:'json'}; import {circuitFinalBindings as B} from '../../dist/progression/circuit-final.js';
E.configure(C); const P=(q,r)=>({q,r}),F=(s,id)=>s.units[id],A='S:rook',R='S:patch',V='S:ram',Q='S:zip',T='N:zip',U='N:ram',W='N:patch',OP='N:rook',M=()=>({sourceTeam:'N',expiresAfterSourceTurn:5}),end={type:'end'},step=(actorId,hex)=>({type:'basic',action:'step',actorId,path:[hex]}),jab=(actorId,targetId,x={})=>({type:'basic',action:'jab',actorId,targetId,...x});
const native=(s,cmd)=>{const j=JSON.stringify(s),n=E.apply(s,cmd); E.invariants(n);assert.deepEqual(n,E.apply(JSON.parse(j),JSON.parse(JSON.stringify(cmd))));assert.equal(JSON.stringify(s),j);return n;};
function fx(id,k,on=true){
 const sid=id+'.'+k[0]+'.'+k[1],dc=C.cards.find(x=>x.id===id),south=E.completeDeck({characters:['rook','patch','ram','zip'],commonCards:[id]}),north=E.completeDeck({characters:['rook','patch','ram','zip']});
 const train={level:15,stats:{},hooks:on?{[B[sid].hook]:{}}:{},evolutions:on?[sid]:[]};
 const s=E.createMatch({south,north,objective:'assault',mapId:'atrium',progression:{version:1,rulesId:'fixture',kind:'solo',cap:15,teams:{S:{[id]:train},N:{}}}});s.players.S.energy=6;
 const pp={[A]:[0,0],[T]:[1,0],[U]:[1,-1],[R]:[0,1],[V]:[-1,1],[Q]:[0,-1],[W]:[2,-1],[OP]:[-1,-1]};for(const [i,pos] of Object.entries(pp)){F(s,i).position=P(...pos);F(s,i).shield=0;F(s,i).mark=null;}
 const card=Object.keys(s.cardInstances).find(x=>s.cardInstances[x].owner==='S'&&s.cardInstances[x].definitionId===id);assert.ok(card,id);for(const z of ['hand','drawPile','discardPile'])s.players.S[z]=s.players.S[z].filter(i=>i!==card);s.players.S.hand.push(card);
 const o={k},c={type:'play',mode:'printed',cardId:card,actorId:A,targetId:T,circuitVariant:o},w=(i,n=1)=>F(s,i).health-=n;
 if(id==='sig_siphon'){c.recipientId=R;F(s,T).shield=2;
  if(k==='1a')o.n=1;if(k==='1b')F(s,R).mark=M();if(k==='2a'||k==='3b'){F(s,R).shield=3;o.peer=V;w(V);}
  if(k==='2b')o.hex=P(-1,2);if(k==='3a'){w(R);o.peer=R;}}
 if(id==='sig_intercept'){c.targetId=R;if(k==='1a')o.peer=R;if(k==='1b')F(s,R).mark=M();if(k==='2a')F(s,R).shield=2;if(k==='2b')w(R);if(k==='3b'){F(s,A).shield=1;F(s,R).shield=2;}}
 if(id==='sig_pulse'){F(s,T).mark=M();F(s,U).mark=M();if(['1a','1b','2b','3a'].includes(k))o.peer=U;if(k==='1b')F(s,U).mark=null;if(k==='2a'){F(s,T).shield=3;F(s,T).training={level:1,stats:{},hooks:{},evolutions:[]};}if(k==='2b'){F(s,T).shield=1;F(s,U).shield=2;}if(k==='3a'){F(s,R).shield=1;o.via=R;}if(k==='3b'){F(s,T).health=1;o.hex=P(2,-1);F(s,W).position=P(2,-2);}}
 if(id==='sig_primer'){if(k==='1b'){o.peer=V;F(s,V).mark=M();}if(k==='2b'){o.peer=U;F(s,U).mark=M();}if(k==='3a')o.peer=R;if(k==='3b')F(s,T).health=1;}
 if(id==='sig_consume_signal'){F(s,T).mark=M();if(k==='1a')o.peer=U;if(k==='1b'){F(s,T).position=P(1,1);o.hex=P(1,0);}if(k==='2a'){F(s,U).shield=2;F(s,W).shield=1;}
  if(k==='2b'){o.peer=U;o.via=Q;F(s,U).shield=2;}if(k==='3a'){o.peer=R;F(s,T).health=1;}}
 return {s,c,o,card,dc};}
function check(id,k,s,r,c){const a=F(r,A),t=F(r,T),u=F(r,U),b=F(r,R),v=F(r,V),pre=i=>F(s,i),p=()=>r.circuitParcels?.[0];
 if(id==='sig_siphon'){assert.equal(t.shield,0);if(k==='1a'){assert.equal(a.shield,1);assert.equal(b.shield,1);}if(k==='1b'){assert.equal(t.health,pre(T).health);assert.equal(b.mark,null);assert.equal(b.shield,2);}if(k==='2a'){assert.equal(b.shield,3);assert.equal(v.shield,2);}if(k==='2b'){assert.equal(b.shield,0);assert.equal(p().n,2);const n=native(r,step(V,c.circuitVariant.hex));assert.equal(F(n,V).shield,2);assert.equal(n.circuitParcels,undefined);assert.equal(native(native(r,end),end).circuitParcels,undefined);}if(k==='3a'){assert.equal(t.health,pre(T).health);assert.equal(b.shield,2);}if(k==='3b')assert.equal(v.health,pre(V).health+1);}
 if(id==='sig_intercept'){assert.deepEqual(a.position,pre(R).position);assert.deepEqual(b.position,pre(A).position);
  if(k==='1a'){assert.equal(b.shield,1);assert.equal(a.shield,0);}if(k==='1b'){assert.deepEqual(a.mark,pre(R).mark);assert.equal(b.mark,null);}
  if(k==='2a'){assert.equal(a.shield,1);assert.equal(b.shield,1);}if(k==='3b'){assert.equal(a.shield,2);assert.equal(b.shield,1);}
  if(k==='2b'||k==='3a'){assert.equal(a.shield+b.shield,0);const n=native(r,end),hit=native(n,jab(T,R));assert.equal(F(hit,R).health,b.health);assert.equal(hit.circuitParcels,undefined);assert.equal(native(n,end).circuitParcels,undefined);}}
 if(id==='sig_pulse'){if(k==='1a'||k==='3a'){assert.equal(u.health,pre(U).health-1);assert.equal(t.health,pre(T).health-2);}if(k==='1b'){assert.equal(u.health,pre(U).health);assert.equal(u.mark.sourceTeam,'S');}if(k==='2a'){assert.equal(t.shield,0);assert.equal(u.health,pre(U).health);}if(k==='2b'){assert.equal(t.shield,0);assert.equal(u.shield,1);assert.equal(t.health,pre(T).health);}if(k==='3b'){assert.equal(t.position,null);assert.equal(p().slot,'sight');const hit=native(r,jab(A,W,{circuitSight:true}));assert.equal(hit.circuitParcels,undefined);assert.equal(F(hit,W).health,pre(W).health-C.characters.find(x=>x.id==='rook').basicAttack);}}
 if(id==='sig_primer'){if(k==='1a'||k==='3a'){const who=k==='1a'?A:R;assert.equal(t.health,pre(T).health);assert.equal(t.mark.sourceTeam,'S');const n=native(r,jab(who,W,{circuitSight:true}));assert.equal(F(n,W).health,pre(W).health-C.characters.find(x=>x.id===F(s,who).characterId).basicAttack);assert.equal(n.circuitParcels,undefined);assert.equal(native(r,end).circuitParcels,undefined);}
  if(k==='1b'){assert.deepEqual(t.mark,pre(V).mark);assert.equal(v.mark,null);assert.equal(t.health,pre(T).health);}
  if(k==='2a'){assert.equal(t.mark,null);assert.equal(t.health,pre(T).health-1);const n=native(native(r,end),step(T,P(1,1)));assert.equal(F(n,T).mark.sourceTeam,'S');assert.equal(n.circuitParcels,undefined);}if(k==='2b'){assert.equal(t.health,pre(T).health);assert.equal(u.health,pre(U).health-1);assert.equal(t.mark.sourceTeam,'S');}
  if(k==='3b'){assert.equal(t.position,null);const n=native(native(r,end),step(U,pre(T).position));assert.deepEqual(F(n,U).mark,p().mark);assert.equal(n.circuitParcels,undefined);}}
 if(id==='sig_consume_signal'){assert.equal(t.mark,null);if(k==='1a'){assert.equal(t.health,pre(T).health-1);assert.equal(u.mark.sourceTeam,'S');}
  if(k==='1b'){assert.deepEqual(a.position,P(1,0));assert.equal(t.health,pre(T).health);}if(k==='2a'){assert.equal(u.shield,1);assert.equal(F(r,W).shield,0);assert.equal(t.health,pre(T).health);}if(k==='2b'){assert.equal(u.shield,0);assert.equal(t.health,pre(T).health);}
  if(k==='3a'){assert.equal(t.position,null);const n=native(r,jab(R,W,{circuitSight:true}));assert.equal(F(n,W).health,pre(W).health-1);assert.equal(n.circuitParcels,undefined);}if(k==='3b'){assert.equal(t.health,pre(T).health-2);assert.equal(p().n,1);assert.equal(native(r,end).circuitParcels,undefined);}}
}
export {E,fx};
