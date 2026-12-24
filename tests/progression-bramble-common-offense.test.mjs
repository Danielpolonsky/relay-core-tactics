import test from 'node:test';import {B,assert,E,fx,prove,go,P,O,U,V,J,A,W,end,step,jab}from './bramble-common-fixtures.mjs';
const eq=(a,b)=>a.q===b.q&&a.r===b.r;
function take(s,id){const c=Object.keys(s.cardInstances).find(z=>s.cardInstances[z].owner==='S'&&s.cardInstances[z].definitionId===id);assert(c,id);for(const k of ['hand','drawPile','discardPile'])s.players.S[k]=s.players.S[k].filter(x=>x!==c);s.players.S.hand.push(c);return c;}
function loss(a,b){return a.health+a.shield-b.health-b.shield;}
for(const [id,b]of Object.entries(B).filter(([id])=>/flint_bomb|tuck_ransom|scout_ambush|burrow_trap|nib_volley/.test(id)))test(id+' damage, entry and cancellation via genuine game commands',()=>{
 const f=fx(id),{s,k,cmd,o,a,u,t}=f,zone=P(2,-1),ring=s.units[W];ring.position=P(1,-2);let follow;
 const tr=s.cardInstances[f.cardId].training;
 if(k==='splitBlast'||k==='scatter'||k==='lastSpark'){o.u=W;if(k==='scatter')o.p=zone;if(k==='lastSpark'){ring.health=1;s.cardInstances[f.cardId].training={...tr,stats:{'effect.ops.1.amount':2}};}}
 if(k==='bounce')o.p=P(2,-2);
 if(k==='disarm'){delete cmd.targetId;o.p=zone;s.zones=[{team:'N',sourceId:A,position:zone,kind:'mine',amount:2,expiresAfterOwnerTurn:3}];}
 if(['mercy','mercySelf','mercyGuard'].includes(k)){t.health=1;if(k==='mercySelf')t.mark={sourceTeam:'S',expiresAfterSourceTurn:2};if(k==='mercyGuard')o.u=U;}
 if(k==='toll'||k==='note')t.shield=1;
 if(k==='trapShot'||k==='friendSafe'){delete cmd.targetId;o.p=zone;if(k==='friendSafe')o.how='disarm';}
 if(['originShot','lookaround','overhead','spotShield'].includes(k))o.u=U;
 if(f.cd==='sig_burrow_trap'){delete cmd.targetId;cmd.hex=zone;if(k==='letPass')o.how='disarm';if(k==='oneWay'){o.direction=E.dirs?.findIndex?.(d=>eq(d,P(1,0)))??0;const opts=E.legalActions(s,{actorId:O,cardId:f.cardId});const v=opts.filter(q=>q.brambleSpell?.k===k&&eq(q.hex,zone));assert.equal(v.length,6);o.direction=0;}if(k==='stripMark')t.shield=1;if(k==='lookout'){a.position=P(-1,-2);u.position=P(-2,-1);t.position=P(0,-3);ring.position=P(-3,1);t.health=1;cmd.hex=P(-1,-3);follow=take(s,'sig_flint_slingshot');}}
 if(k==='landing')o.p=zone;
 if(k==='lastAcorn'){follow=take(s,'cmd_shove');}
 if(k==='cacheLaunch'){const c=take(s,'build_acorn_cache');s.players.S.hand=s.players.S.hand.filter(x=>x!==c);s.buildings['S:cache']={id:'S:cache',isBuilding:true,kind:'cache',characterId:'acorn_cache',team:'S',readyAtOwnerTurn:0,spores:0,cardId:c,health:2,shield:0,position:P(0,1)};o.u='S:cache';}
 const r=prove(f),ra=r.units[O],ru=r.units[U],rt=r.units[A],rw=r.units[W],n=E.matchCardDefinition(s,f.cardId).effect.ops[0].amount,m=E.matchCardDefinition(s,f.cardId).effect.ops[1]?.amount;
 const enemy=()=>{const z=go(r,end);z.players.N.energy=6;return z;};
 if(k==='splitBlast'){assert.equal(loss(t,rt),n-1);assert.equal(loss(ring,rw),1);}
 if(k==='bounce'){assert.equal(loss(t,rt),m);assert.equal(loss(ring,rw),m);}
 if(k==='disarm'){assert.equal(r.zones.length,0);assert.equal(loss(t,rt),0);}
 if(k==='scatter'){assert.equal(loss(t,rt),n);assert.equal(loss(ring,rw),m-1);const y=go(enemy(),step(A,zone));assert.equal(loss(rt,y.units[A]),1);assert.equal(y.bcFields.length,0);}
 if(k==='lastSpark'){assert.equal(rw.position,null);assert.equal(r.bcFields[0].amount,1);assert.deepEqual(r.bcFields[0].p,ring.position);const y=go(enemy(),step(A,ring.position));assert.equal(loss(rt,y.units[A]),1);}
 if(k==='mercy'){assert.equal(rt.health,1);assert.equal(rt.mark.sourceTeam,'S');}
 if(k==='mercyGuard'){assert.equal(rt.health,1);assert(ru.bcReceipts.mercyGuard);const y=go(enemy(),jab(A,U));assert.equal(y.units[U].health,ru.health);assert.equal(y.units[A].mark,null);assert.equal(y.units[U].bcReceipts.mercyGuard,undefined);}
 if(k==='mercySelf'){assert.equal(rt.health,1);assert.equal(rt.mark,null);assert.equal(ra.shield,1);}
 if(k==='toll'){assert.equal(rt.shield,0);assert.equal(t.health-rt.health,n-1);assert(r.events.some(e=>e.type==='shieldBroken'&&e.unitId===A));}
 if(k==='note'){assert.equal(rt.shield,0);assert.equal(rt.mark.sourceTeam,'S');assert.equal(rt.health,t.health);}
 if(k==='ultimatum'||k==='exitMark'){assert.equal(rt.health,t.health);assert(rt.bcReceipts);const y=go(enemy(),step(A,zone));if(k==='ultimatum')assert.equal(loss(rt,y.units[A]),n);else assert.equal(y.units[A].mark.sourceTeam,'S');}
 if(k==='trapShot'||k==='friendSafe'){assert.equal(loss(t,rt),0);const x=go(r,step(U,zone));assert.equal(x.units[U].health,ru.health);assert.equal(x.bcFields.length,k==='friendSafe'?0:1);const y=go(enemy(),step(A,zone));assert.equal(loss(rt,y.units[A]),n);}
 if(k==='originShot'||k==='lookaround'){assert.equal(loss(t,rt),n);}
 if(k==='spotShield'){assert.equal(loss(t,rt),n-1);assert.equal(ru.shield,1);}
 if(k==='paint'){assert.equal(loss(t,rt),n-1);assert.equal(rt.mark.sourceTeam,'S');}
 if(k==='overhead'||k==='cacheLaunch')assert.equal(loss(t,rt),n-1);
 if(k==='landing'){assert.equal(loss(t,rt),n-1);const y=go(enemy(),step(A,zone));assert.equal(loss(rt,y.units[A]),1);}
 if(k==='lastAcorn'){assert.equal(loss(t,rt),n-1);const y=go(r,{type:'play',actorId:O,cardId:follow,targetId:A});assert.equal(loss(t,y.units[A]),n);assert.equal(y.units[A].bcReceipts.departHit,undefined);}
 if(k==='letPass'){const friendly=go(r,step(U,zone));assert.equal(friendly.bcFields.length,0);assert.equal(friendly.units[U].health,u.health);}
 if(k==='stripMark'||k==='rootTrap'){const y=go(enemy(),step(A,zone)),yy=y.units[A];assert.equal(yy.health,t.health);assert.equal(y.bcFields.length,0);if(k==='stripMark'){assert.equal(yy.shield,0);assert.equal(yy.mark.sourceTeam,'S');}else assert(yy.root);}
 if(k==='oneWay'){const z=enemy();const dir=r.bcFields[0].direction;z.units[A].position=P(zone.q-dir.q,zone.r-dir.r);if(eq(z.units[A].position,z.units[U].position))z.units[U].position=P(0,1);if(eq(z.units[A].position,z.units[W].position))z.units[W].position=P(-1,2);assert(!E.blocked(z,z.units[A].position));z.units[A].basicMoveTurn=null;const y=go(z,step(A,zone));assert.equal(loss(rt,y.units[A]),n);const z2=enemy();z2.units[A].position=P(3,-1);const wrong=go(z2,step(A,zone));if(!eq(P(3,-1),z.units[A].position)){assert.equal(loss(rt,wrong.units[A]),0);assert.equal(wrong.bcFields.length,1);}}
 if(k==='recover'){let z=r;for(let i=0;i<4;i++)z=go(z,end);assert.equal(z.bcFields[0].kind,'recovery');z.players.S.energy=6;z.units[O].position=P(2,-2);const y=go(z,step(O,zone));assert.equal(y.units[O].shield,1);assert.equal(y.bcFields.length,0);assert.equal(go(z,end).bcFields.length,0);}
 if(k==='lookout'){const z=enemy();const killed=go(z,step(A,cmd.hex));assert.equal(killed.units[A].position,null);assert.equal(killed.bcFields[0].kind,'lookout');let own=go(killed,end);own.players.S.energy=6;own.units[U].position=P(-1,-2);own.units[O].position=P(0,0);if(!own.players.S.hand.includes(follow)){for(const k of ['drawPile','discardPile'])own.players.S[k]=own.players.S[k].filter(x=>x!==follow);own.players.S.hand.push(follow);}const shot={type:'play',actorId:U,cardId:follow,targetId:W};assert(!E.los(own,own.units[U].position,own.units[W].position));assert.throws(()=>E.apply(own,shot));assert(E.legalActions(own,{actorId:U,cardId:follow}).some(x=>x.targetId===W&&x.brambleLookout));const y=go(own,{...shot,brambleLookout:cmd.hex});assert.equal(y.bcFields.length,0);assert(y.units[W].health<own.units[W].health);}
});
