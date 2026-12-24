import test from 'node:test';import {B,assert,E,fx,prove,go,P,O,U,V,J,A,W,end,step,jab,mark}from './bramble-common-fixtures.mjs';
for(const [id,b]of Object.entries(B).filter(([id])=>/hazel_feast|willow_rally|maple_pantry|kingnut_crown/.test(id)))test(id+' actual bounded support, legal command and replay',()=>{
 const f=fx(id),{s,k,cmd,o,a,u,v,t}=f;const c=E.matchCardDefinition(s,f.cardId).effect;const n=c.ops[0].amount,m=c.ops[1]?.amount;
 if(f.cd==='sig_maple_pantry'){cmd.targetId=U;u.health-=1;u.mark={...mark};if(k==='keepDose'){u.health--;u.spores=1;o.how='mark';}
 if(k==='bandage'){s.units[A].health=5;u.health=3;}
 if(k==='otherPatient'){o.u=J;s.units[J].health--;}if(k==='surplus'){o.u=O;a.health--;}}
 else{delete cmd.targetId;o.u=U;if(k==='sporeHeal'){u.health-=2;u.spores=1;v.health-=2;v.spores=1;delete o.v;}if(k==='escrow'){o.p=P(1,1);}if(k==='sporeShield')u.spores=2;if(k==='spareHeal'||k==='neighborHeal'){u.health-=1;s.units[V].position=P(1,1);v.health-=4;o.v=V;}
 if(k==='braceFull'||k==='fieldMedic')u.health--;
 if(k==='relayPower'){s.units[U].position=P(1,1);s.units[V].position=P(1,2);o.v=V;}
 if(k==='unmarkWard'){s.units[J].position=P(0,1);s.units[J].mark={...mark};o.p=P(1,1);}
 if(k==='narrow'){u.mark={...mark};delete o.direction;const choices=E.legalActions(s,{actorId:O,cardId:f.cardId}).filter(q=>q.brambleSpell?.k===k&&q.brambleSpell.u===U);assert(choices.length);o.direction=choices[0].brambleSpell.direction;}
 if(k==='spare'){delete o.u;o.v=A;}if(k==='newCenter'){s.units[V].position=P(1,1);}
 if(k==='localRing'){s.units[W].position=P(3,-1);}
 if(k==='royalShare'){u.health--;s.units[V].position=P(1,1);o.v=V;}
 }
 const r=prove(f),ru=r.units[U],rv=r.units[V],ra=r.units[O];
 if(k==='sporeHeal'){assert.equal(ru.spores,0);assert.equal(ru.health,u.health);assert.equal(rv.health,v.health+n);assert.equal(ru.shield,m);}
 if(k==='escrow'){assert.equal(ru.shield,0);assert.equal(r.bcFields[0].amount,m);const x=go(r,step(U,o.p));assert.equal(x.units[U].shield,m);assert.equal(x.bcFields.length,0);assert.equal(go(r,end).bcFields.length,0);}
 if(k==='sporeShield'){assert.equal(ru.spores,1);assert.equal(ru.shield,0);}
 if(k==='spareHeal'){assert.equal(ru.health,E.unitMaxHealth(u));assert.equal(rv.health-v.health,n+1);}
 if(k==='braceFull'||k==='resist'){assert(ru.bcReceipts?.brace);if(k==='braceFull')assert.equal(ru.shield,0);else assert.equal(ru.power||0,0);assert.equal(go(go(r,end),end).units[U].bcReceipts.brace,undefined);}
 if(k==='neighborHeal'){assert.equal(ru.power||0,0);assert.equal(rv.health-v.health,m+1);}
 if(k==='fieldMedic'){assert.equal(ru.health,u.health);assert.equal(ru.power,n);const x=go(r,step(U,P(1,1)));assert.equal(x.units[U].health,u.health+m);assert.equal(x.units[U].bcReceipts.stepHeal,undefined);}
 if(k==='relayPower'){assert.equal(ru.power||0,0);assert.equal(rv.power,n);}
 if(k==='unmarkWard'){assert.equal(ru.power||0,0);const x=go(r,step(J,P(1,1)));assert.equal(x.units[J].mark,null);}
 if(k==='keepDose'){assert.equal(ru.mark,null);assert.equal(ru.spores,1);assert.equal(ru.health-u.health,n-1);const action={type:'brambleRelease',actorId:U};assert(E.legalActions(r,{mode:'brambleRelease'}).some(q=>q.actorId===U));const released=go(r,action);assert.equal(released.units[U].health-u.health,n);assert.throws(()=>E.apply(released,action));}
 if(k==='bandage'){assert.equal(ru.mark,null);assert.equal(ru.health,u.health);let z=go(r,end);z.players.N.energy=4;let y=go(z,jab(A,U));assert.equal(y.units[U].bcReceipts.bandage,undefined);assert(y.units[U].health>=u.health);}
 if(k==='otherPatient'){assert.equal(ru.health,u.health);assert.equal(ru.mark,null);assert.equal(r.units[J].health,E.unitMaxHealth(s.units[J]));}
 if(k==='surplus'){assert.equal(ra.health-a.health,1);assert.equal(ru.health,E.unitMaxHealth(u));}
 if(k==='cleanGuard'){assert.equal(ru.shield,1);assert.equal(ru.mark,null);assert.equal(ru.health,E.unitMaxHealth(u));}
 if(k==='narrow'){assert.equal(ru.mark,null);assert([A,W].some(id=>r.units[id].health===s.units[id].health));}
 if(k==='spare'){assert.equal(r.units[A].health,s.units[A].health);assert.equal(r.units[W].health,s.units[W].health-n);}
 if(k==='newCenter'){assert.equal(rv.shield,m);assert.equal(r.units[J].shield,0);}
 if(k==='localRing'){assert.equal(r.units[W].health,s.units[W].health-n);assert.equal(ra.shield,0);}
 if(k==='intercept'){assert.equal(ru.shield,0);assert(ru.bcReceipts.ward);const z=go(r,end);z.players.N.energy=4;let x=go(z,jab(A,U));assert.equal(x.units[U].bcReceipts.ward,undefined);assert.equal(x.units[U].health,ru.health-Math.max(0,1-m));}
 if(k==='royalShare'){assert.equal(ru.shield,m);assert.equal(rv.shield,0);const x=go(r,step(U,P(0,1)));assert.equal(x.units[U].shield,m-1);assert.equal(x.units[V].shield,1);assert.equal(x.units[U].bcReceipts.newShield,undefined);}
});
