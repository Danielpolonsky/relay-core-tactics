import test from 'node:test';import assert from 'node:assert/strict';
import * as E from '../dist/engine.js';import C from '../dist/content.json' with {type:'json'};import {bindings as B} from '../dist/progression/bramble-orders.js';
E.configure(C);const P=(q,r)=>({q,r}),by=(s,id)=>s.units[id],D=E.completeDeck({characters:['scout','flint','oak','pip'],commonCards:['fac_barrage','fac_pincer','fac_rally']}),N=E.completeDeck({characters:['zip','patch','spark','volt']});
const O='S:scout',U='S:flint',V='S:oak',J='S:pip',A='N:patch',W='N:zip',finish={type:'end'},step=(id,p)=>({type:'basic',action:'step',actorId:id,path:[p]}),jab=(id,t)=>({type:'basic',actorId:id,action:'jab',targetId:t}), go=(s,c)=>{let r=E.apply(s,c);assert.ok(E.invariants(r));assert.deepEqual(r,E.apply(structuredClone(s),structuredClone(c)));return r;};
function fx(id,enabled=true){const cd=id.split('.')[0],b=B[id],tr={level:15,evolutions:enabled?[id]:[],stats:{},hooks:enabled?{[b.hook]:{}}:{}};const s=E.createMatch({south:D,north:N,objective:'assault',deploymentMode:'paid',progression:{version:1,rulesId:'qa',kind:'solo',cap:15,teams:{S:{[cd]:tr},N:{}}}});s.players.S.energy=6;for(const [i,p]of [[O,P(0,0)],[U,P(1,0)],[J,P(0,-1)],[V,P(-1,0)],[A,P(1,-1)],[W,P(0,-2)]]){let u=s.units[i];u.position=p;u.health=E.unitMaxHealth(u);u.deployments=1;}
 let cardId=Object.keys(s.cardInstances).find(z=>s.cardInstances[z].owner==='S'&&s.cardInstances[z].definitionId===cd);assert.ok(cardId,cd);for(const k of ['drawPile','discardPile','hand'])s.players.S[k]=s.players.S[k].filter(x=>x!==cardId);s.players.S.hand.push(cardId);
 const k=b.hook.split('.').at(-1),o={k},cmd={type:'play',mode:'printed',cardId,actorId:O,targetId:A,packOrder:o};if(['spot','flank','signal','scoot','donate','cover','pursue'].includes(k))o.v=U;
 if(k==='scoot')o.p=P(1,1);if(k==='donate')s.units[U].shield=1;if(k==='shunt')s.units[A].mark={sourceTeam:'S',expiresAfterSourceTurn:2};if(k==='pursue')s.units[A].health=1;if(k==='waymark')o.p=P(2,-1);if(k==='split'){o.w=W;o.v=J;}if(k==='snare'){delete cmd.targetId;o.p=P(2,-1);}
 if(cd==='fac_rally'){cmd.targetId=O;o.slot='step';if(['divide','redirect','protect'].includes(k))o.v=U;for(const id of [U,O])Object.assign(s.units[id],{basicMoveTurn:s.globalTurn,basicJabTurn:s.globalTurn});if(['wait','bank','handoff'].includes(k))s.units[O].basicMoveTurn=null;}
 return{s,k,cardId,cmd,cd};}
for(const id of Object.keys(B))test(id+' genuine action + replay + branch negatives',()=>{
 const {s,k,cmd,cardId,cd}=fx(id);const snapshot=structuredClone(s),u=s.units[U],a=s.units[A],n=E.matchCardDefinition(s,cardId).effect.ops[0].amount,opts=E.legalActions(s,{actorId:O,cardId});assert.ok(opts.some(o=>o.packOrder&&Object.entries(cmd.packOrder).every(([k,v])=>JSON.stringify(o.packOrder[k])===JSON.stringify(v))&&o.targetId===cmd.targetId),'legalActions missing '+JSON.stringify(cmd));const r=go(s,cmd);assert.deepEqual(snapshot,s);assert(!r.players.S.hand.includes(cardId));assert(r.players.S.discardPile.includes(cardId));assert.throws(()=>go(fx(id,false).s,cmd));assert.throws(()=>go(s,{...cmd,evolutionOps:[{}]}));assert.throws(()=>go(s,{...cmd,packOrder:{...cmd.packOrder,k:'forged'}}));assert.equal(r.players.S.energy,s.players.S.energy-E.matchCardDefinition(s,cardId).energy-(k==='pursue'?1:0));
 const t=r.units[A],caster=r.units[O],partner=r.units[U],delta=(x,y)=>x.health+x.shield-y.health-y.shield;
 if(k==='snare'||k==='waymark'){assert.equal(r.brambleMarks.length,1);assert.equal(delta(a,t),k==='waymark'?n-1:0);let enemy=go(r,finish);enemy.players.N.energy=4;const hit=go(enemy,step(A,cmd.packOrder.p));assert.equal(hit.brambleMarks.length,0);if(k==='snare')assert.equal(delta(t,hit.units[A]),n);else assert.equal(hit.units[A].mark.sourceTeam,'S');assert.equal(go(enemy,finish).brambleMarks.length,0);}
 if(k==='spot'||k==='signal')assert.equal(delta(a,t),n-1);if(k==='flank')assert.equal(delta(a,t),n);if(k==='split'){assert.equal(delta(a,t),n-1);assert.equal(delta(s.units[W],r.units[W]),1);}
 if(k==='shunt'){assert.equal(t.mark,null);assert.equal(delta(a,t),n-1);assert.deepEqual(t.position,P(2,-2));}
 if(k==='scoot'){assert.deepEqual(partner.position,cmd.packOrder.p);assert.equal(delta(a,t),n-1);}
 if(k==='donate'){assert.equal(caster.shield,1);assert.equal(partner.shield,0);assert.equal(delta(a,t),n);}
 if(k==='cover'){assert.equal(partner.shield-u.shield,1);assert.equal(delta(a,t),n-1);}
 if(k==='pursue'){assert.equal(t.position,null);assert.deepEqual(partner.position,a.position);assert.equal(partner.basicMoveTurn,r.globalTurn);assert.throws(()=>go(r,step(U,P(2,-1))));}
 if(k==='divide'){assert.equal(caster.basicMoveTurn,null);assert.equal(partner.basicJabTurn,null);assert.equal(caster.basicJabTurn,s.globalTurn);}
 if(k==='redirect'){assert.equal(caster.basicJabTurn,null);assert.equal(partner.basicMoveTurn,null);assert.equal(caster.basicMoveTurn,s.globalTurn);}
 if(k==='wait'||k==='bank'){assert(caster.packReserve);assert.equal(caster.basicJabTurn,k==='wait'?s.globalTurn:null);const first=go(r,step(O,P(0,1)));assert.equal(first.units[O].basicMoveTurn,null);assert.equal(first.units[O].packReserve,undefined);const next=go(first,step(O,P(0,0)));assert.equal(next.units[O].basicMoveTurn,s.globalTurn);assert.throws(()=>go(next,step(O,P(0,1))));assert.equal(go(r,finish).units[O].packReserve,undefined);}
 if(k==='handoff'){const transfer={type:'packTransfer',actorId:O,targetId:U};assert(E.legalActions(r,{mode:'packTransfer'}).some(x=>x.actorId===O&&x.targetId===U));const x=go(r,transfer);assert.equal(x.units[O].packReserve,undefined);assert.equal(x.units[U].basicMoveTurn,null);assert.throws(()=>go(x,transfer));}
 if(k==='protect'){assert.equal(partner.shield,1);assert.equal(caster.basicMoveTurn,s.globalTurn);assert.equal(caster.basicJabTurn,null);}
});

for(const branch of ['2.a','2.b','3.a'])test('Second Wind '+branch+' distinguishes reserved Move from Attack',async()=>{
 const ui=await import('../dist/progression/battle-ui.js');
 const {s,cardId}=fx('fac_rally.'+branch);
 const orders=ui.battleOrders(E,s,{cardId,actorId:O}).filter(c=>c.targetId===V&&c.packOrder);
 assert.equal(orders.length,2);
 for(const c of orders){
  const slot=c.packOrder.slot,label=slot==='step'?'Move':'Attack';
  assert.ok(ui.orderTargets(s,c,C).rows.some(r=>r.label==='Reserve'&&r.text===label));
  const next=go(s,c);
  assert.equal(next.units[V].packReserve.slot,slot);
  const ledger=(team,opts)=>ui.battleMarkers(next,team,C,opts).find(m=>m.title==='Reserved basic action');
  assert.ok(ledger('S',{allowOwn:true}).detail.includes(label));
  assert.equal(ledger('S',{allowOwn:false}),undefined);
  assert.equal(ledger('N',{allowOwn:true}),undefined);
  assert.equal(ledger('S',{allowOwn:true,replay:true}),undefined);
  if(branch==='3.a'){
   const transfer=ui.battleOrders(E,next,{mode:'packTransfer'}).find(t=>t.actorId===V);
   assert.ok(transfer);
   assert.ok(ui.orderTargets(next,transfer,C).rows.some(r=>r.label==='Pass'&&r.text===label));
   assert.equal(go(next,transfer).units[V].packReserve,undefined);
  }
 }
});
