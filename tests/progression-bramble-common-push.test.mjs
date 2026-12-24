import test from 'node:test';import {B,assert,E,fx,prove,go,P,O,U,V,J,A,W,end,step,mark}from './bramble-common-fixtures.mjs';
for(const [id,b] of Object.entries(B).filter(([k])=>/pip_pocket|bramble_stampede|oak_ram/.test(k)))test(id+' paid, selectable, conservative and reproducible',()=>{
let f=fx(id),{s,k,o,a,t,u,cmd}=f;const blocked=['brace','protect','unblock','oneWalker'].includes(k);
if(blocked){s.units[J].position=P(2,-2);if(k==='protect'||k==='unblock'||k==='oneWalker')o.u=J;}
if(['pass','brace','flankGift','circle','originate','angle','relayPush','clear'].includes(k))o.u=U;
if(k==='lateral'||k==='sidestep')o.p=P(0,1);if(k==='unblock'||k==='oneWalker')o.p=P(2,-1);
if(['pass','flankGift'].includes(k))a.shield=1;if(k==='flankGift')t.shield=1;if(k==='mercyPush')t.health=1;if(k==='clear'){u.mark={...mark};u.health--;}
let r=prove(f),ra=r.units[O],rt=r.units[A],ru=r.units[U],n=E.matchCardDefinition(s,f.cardId).effect.ops[0].amount;const loss=t.health-rt.health;
if(k==='farMark'){assert.equal(rt.health,t.health);assert.deepEqual(rt.position,P(2,-2));let field=r.bcFields[0];assert.deepEqual(field.p,P(3,-3));let next=go(r,end);next.players.N.energy=4;assert.equal(go(next,step(A,P(3,-3))).units[A].mark.sourceTeam,'S');assert.equal(go(next,end).bcFields.length,0);}
if(k==='dust'||k==='circle'){assert.equal(rt.mark.sourceTeam,'S');assert.deepEqual(rt.position,t.position);assert.equal(loss,n);}
if(k==='pass'||k==='flankGift'){assert.equal(ra.shield,0);assert.equal(ru.shield,1);assert.deepEqual(rt.position,P(2,-2));assert.equal(loss,k==='flankGift'?0:n);}
if(k==='brace'||k==='protect'){assert.deepEqual(rt.position,t.position);assert.equal(r.units[o.u].shield,1);assert.equal(loss,n-1);}
if(k==='lateral'||k==='sidestep'){assert.deepEqual(ra.position,o.p);assert.deepEqual(rt.position,k==='sidestep'?t.position:P(2,-2));assert.equal(loss,k==='sidestep'?n-1:n);}
if(k==='unblock'||k==='oneWalker'){assert.deepEqual(r.units[J].position,o.p);assert.deepEqual(rt.position,t.position);assert.equal(loss,n);}
if(k==='angle'||k==='originate'||k==='relayPush'){assert.deepEqual(rt.position,P(1,-2));assert.equal(loss,k==='angle'?n-1:n);}
if(k==='follow'){assert.equal(ra.basicMoveTurn,r.globalTurn);assert.deepEqual(ra.position,t.position);assert.deepEqual(rt.position,P(2,-2));assert.equal(r.players.S.energy,s.players.S.energy-1-E.matchCardDefinition(s,f.cardId).energy);}
if(k==='mercyPush'){assert.equal(rt.health,1);assert.equal(rt.mark.sourceTeam,'S');assert.deepEqual(rt.position,P(2,-2));const safe=structuredClone(s);safe.units[A].health=E.unitMaxHealth(safe.units[A]);assert.throws(()=>E.apply(safe,cmd));}
if(k==='clear'){assert.equal(ru.mark,null);assert.equal(loss,n-1);assert.deepEqual(rt.position,P(2,-2));}
});
