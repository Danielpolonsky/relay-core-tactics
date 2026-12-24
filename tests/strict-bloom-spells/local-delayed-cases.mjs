import assert from 'node:assert/strict';import fs from 'node:fs';import {fixture,E,P} from './bloom-final-fixture.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../../private-progression/strict-stage.json',import.meta.url)));
const end={type:'end'},move=(actorId,positions)=>({type:'basic',action:'step',actorId,path:positions}),step=(id,q,r)=>move(id,[P(q,r)]),jab=(actorId,targetId)=>({type:'basic',action:'jab',actorId,targetId});
const spec={
 // Actual crate blocks the later Vesper cast, but Prism's surviving first victim
 // supplies a one-use sight anchor. Compare a legal equally paid stock cast on that victim.
 'sig_prism_ray.2.b':{prep:f=>{for(const u of Object.values(f.s.units))if(!u.isGeneral){u.shield=0;u.health=E.unitMaxHealth(u);}f.W.position=P(2,-1);f.J.position=P(3,0);f.W.spores=1;f.J.spores=1;const cid='S:c1';for(const k of ['hand','drawPile','discardPile'])f.s.players.S[k]=f.s.players.S[k].filter(x=>x!==cid);f.s.players.S.hand.push(cid);},targetId:'N:hook',activeFollow:[{type:'play',cardId:'S:c1',mode:'printed',actorId:'S:vesper',targetId:'N:ram',bloomWatch:true}],stockFollow:[{type:'play',cardId:'S:c1',mode:'printed',actorId:'S:vesper',targetId:'N:hook'}],p:[['N:ram','spores',3,1],['N:hook','health',4,3]]},
 // GuardNear reserves the normal shield; a true counter-hit on the adjacent caster
 // is absorbed, leaving the shield recipient's prior two shields (not three).
 'sig_prism_shell.2.a': {targetId:'S:prism',follow:[jab('S:vesper','N:hook')],p:[['S:vesper','health',2,1],['S:prism','shield',2,3]]},
 // Glass gives up the shield and infects the actual attacker rather than guarding twice.
 'sig_prism_shell.3.a': {targetId:'S:prism',follow:[jab('S:vesper','N:hook')],p:[['S:prism','shield',2,3],['N:hook','spores',2,1]]},
 // Existing spent shell at -2,2 is crossed by a real friendly paid move.
 'sig_molt_shed.3.a': {extra:{v:'S:thorn'},follow:[move('S:prism',[P(-1,2),P(-2,2)])],p:[['S:thorn','health',5,6],['S:prism','spores',0,2]]},
 // The omitted heal belongs to a different patient; another actual crew collects it after Molt leaves.
 'sig_molt_shed.3.b':{variant:11,prep:f=>f.G.health=1,extra:{v:'S:vesper'},follow:[step('S:molt',0,1),step('S:thorn',0,0)],p:[['S:thorn','health',4,3],['S:vesper','health',3,4]]},
 // Leave and then enter the spent shell with a different, eligible friendly crew.
 'sig_molt_adapt.2.a':{follow:[step('S:vesper',0,1),step('S:thorn',0,0)],p:[['S:vesper','shield',0,2],['S:thorn','shield',3,1]]},
 // Guard consumes exactly once: actual first hostile Jab does no damage, second can wound;
 // ordinary shield instead absorbs both. This proves distinct one-use health protection.
 'sig_molt_adapt.2.b':{prep:f=>{f.A.health=E.unitMaxHealth(f.A);f.A.shield=0;},follow:[end,jab('N:patch','S:vesper'),jab('N:zip','S:vesper')],p:[['S:vesper','health',3,4],['S:vesper','shield',0,0]]},
 // Enemy enters vacated shell after a real caster Move and receives Mark, not a shield.
 'sig_molt_adapt.3.a':{prep:f=>f.T.mark=null,follow:[step('S:vesper',0,1),end,step('N:patch',0,0)],p:[['S:vesper','shield',0,2],['N:patch','mark',{sourceTeam:'S',expiresAfterSourceTurn:2},null]]},
 // One guard point inherited by adjacent ally, actual hostile hit is prevented.
 'sig_molt_adapt.3.b':{prep:f=>{f.F.shield=0;f.F.health=E.unitMaxHealth(f.F);},extra:{v:'S:thorn'},follow:[end,jab('N:zip','S:thorn')],p:[['S:vesper','shield',1,2],['S:thorn','health',6,5]]},
 // Actual patient's paid Move completes the reserved single swap.
 'sig_nexus_fold.3.a':{targetId:'S:vesper',follow:[step('S:vesper',0,1)],p:[['S:nexus','position',P(0,1),P(1,0)],['S:vesper','position',P(0,0),P(0,1)]]},
 'sig_nexus_fold.3.b':{targetId:'S:prism',follow:[step('S:prism',0,1)],p:[['S:nexus','position',P(0,1),P(0,2)],['S:prism','position',P(0,0),P(0,1)]]},
 // One consumed Spore traded for actual trap and reduced hit; surviving target steps onto it.
 'sig_eclipse_nova.1.b':{extra:{v:'N:ram',hex:P(2,-2)},follow:[end,step('N:ram',2,-2)],p:[['N:ram','health',3,2],['N:ram','spores',1,0]]},
 // Warning detonates at next owner turn, with target actually staying in the zone.
 'sig_eclipse_nova.3.b':{follow:[end,end],p:[['N:zip','health',1,0],['N:zip','spores',1,0],['N:ram','health',3,2]]},
 // Alternative legal geometry chooses an ally occupied cell instead of the ordinary free trap.
 'sig_eclipse_dark.1.a':{hex:P(0,0),stockHex:P(0,-3),follow:[step('S:vesper',0,1),end,step('N:patch',0,0)],p:[['N:patch','spores',2,0],['S:vesper','shield',1,1]]},
 'sig_eclipse_dark.1.b':{hex:P(1,0),stockHex:P(0,-3),p:[['S:vesper','shield',0,1],['S:thorn','shield',2,1]]},
 // Actual ally steps onto trap; ordinary enemy-only trap cannot grant the deferred shield.
 'sig_eclipse_dark.2.a':{hex:P(0,1),follow:[step('S:thorn',0,1)],p:[['S:vesper','shield',0,1],['S:thorn','shield',2,1]]},
 // Crate blocks caster's normal placement at 3,0, but infected anchor at 3,-1
 // grants specific alternative placement. A real enemy enters before expiry.
 'sig_eclipse_dark.2.b':{prep:f=>{f.A.position=P(1,0);f.F.position=P(0,0);f.W.position=P(3,-1);f.W.spores=1;f.T.position=P(2,1);f.T.spores=0;},hex:P(3,0),stockHex:P(0,1),extra:{v:'N:hook'},follow:[end,step('N:patch',3,0)],p:[['S:vesper','shield',0,1],['N:patch','spores',2,0]]},
 // Five actual ends reach the original trap's expiry. No premature shield; an adjacent ally receives it.
 'sig_eclipse_dark.3.a':{hex:P(0,1),follow:[end,end,end,end,end],p:[['S:vesper','shield',0,1],['S:prism','shield',3,2]]},
 // Real enemy entering trap loses one shield rather than getting the normal full Spore payload.
 'sig_eclipse_dark.3.b':{hex:P(1,-3),follow:[end,step('N:ram',1,-3)],p:[['N:ram','shield',1,2]]},
};
function make(id,on,d){
 const f=fixture(id,{layout:0,variant:d.variant??8,on});for(const u of Object.values(f.s.units))if(!u.isGeneral){u.root=null;u.shield=Math.min(u.shield,2);u.health=Math.max(2,u.health);}
 d.prep?.(f);
 const common={type:'play',cardId:f.card,mode:'printed',actorId:f.A.id,...(d.targetId?{targetId:d.targetId}:{}),...(d.hex?{hex:d.hex}:{})};
 const alt={...common,bloomSpell:{id,...d.extra}},base=d.stockHex?{...common,hex:d.stockHex}:common;
 if(d.stockHex){assert.throws(()=>E.apply(f.s,common));assert(E.legalActions(f.s,{cardId:f.card,actorId:f.A.id}).some(x=>JSON.stringify(x)===JSON.stringify(base)));}
 if(on)assert(E.legalActions(f.s,{cardId:f.card,actorId:f.A.id}).some(x=>JSON.stringify(x)===JSON.stringify(alt)));else assert.throws(()=>E.apply(f.s,alt));
 E.invariants(f.s);return {s:f.s,alt,base};
}
const cases=Object.entries(spec).map(([id,d])=>{const probes=d.p.map(([id,field])=>({pool:'units',id,field})),a=d.p.map(x=>x[2]),b=d.p.map(x=>x[3]);
 const commands=(on,active)=>{const f=make(id,on,d),chosen=on&&active;
 if(d.activeFollow){const after=E.apply(f.s,chosen?f.alt:f.base),{bloomWatch,...unarmed}=d.activeFollow[0];assert.throws(()=>E.apply(after,unarmed));if(chosen)assert(E.legalActions(after,{cardId:unarmed.cardId,actorId:unarmed.actorId}).some(x=>JSON.stringify(x)===JSON.stringify(d.activeFollow[0])));else assert.throws(()=>E.apply(after,d.activeFollow[0]));}
 return [chosen?f.alt:f.base,...(d.follow|| (chosen?d.activeFollow:d.stockFollow)||[])];};
 return {id,create:on=>make(id,on,d).s,positive:{commands:(_s,on)=>commands(on,true),probes,active:a,control:b},negative:{commands:(_s,on)=>commands(on,false),probes,active:b,control:b}};
});
// Empty nucleus: first actual alternate cast establishes remote surviving target.
// The real opponent moves it before the next owner turn. The exhausted deck is
// reshuffled by the ordinary refill (fixed RNG seed 9), returning the same
// printed Nova card. The second paid cast uses the new orbital origin, and its
// real remote victim loses 2 HP and one Spore; stock casts cannot reach it.
{
 const id='sig_eclipse_nova.3.a';
 const setup=on=>{const f=fixture(id,{layout:0,variant:8,on});
  for(const u of Object.values(f.s.units))if(!u.isGeneral){u.root=null;u.shield=0;u.health=E.unitMaxHealth(u);u.spores=0;u.mark=null;}
  f.T.position=P(1,1);f.T.spores=1;f.V.position=P(3,-3);f.V.spores=1;f.J.position=P(0,-3);f.J.spores=1;f.W.position=P(0,-1);
  f.A.bloomMemory.nucleus={kind:'emptyNucleus',hex:P(0,-2),until:f.s.globalTurn};
  const p=f.s.players.S,available=Object.keys(f.s.cardInstances).filter(k=>k.startsWith('S:')&&k!==f.b.cardId&&k!==f.card);
  p.hand=[f.card,...available.slice(0,3)];p.drawPile=[];p.discardPile=available.slice(3);f.s.rngByTeam.S=9;
  E.invariants(f.s);return f;};
 const orders=(on,active)=>{const f=setup(on),base={type:'play',cardId:f.card,mode:'printed',actorId:f.A.id},alt={...base,bloomSpell:{id}},again={...base,bloomSpell:{id,anchor:true}},select=on&&active;
  const commands=[select?alt:base,end,step('N:ram',1,-3),end];let s=f.s;for(const c of commands)s=E.apply(s,c);assert(s.players.S.hand.includes(f.card),'Actual ordinary refill must recover the paid card');
  if(select){assert.equal(s.units['N:zip'].health,4);assert.equal(s.units['N:zip'].spores,1);assert.ok(E.legalActions(s,{cardId:f.card,actorId:f.A.id}).some(c=>JSON.stringify(c)===JSON.stringify(again)));}else assert.throws(()=>E.apply(s,again));
  return [...commands,select?again:base];};
 const probes=[{pool:'units',id:'N:zip',field:'health'},{pool:'units',id:'N:zip',field:'spores'},{pool:'units',id:'N:patch',field:'health'}];
 cases.push({id,create:on=>setup(on).s,positive:{commands:(_s,on)=>orders(on,true),probes,active:[2,0,5],control:[4,1,3]},negative:{commands:(_s,on)=>orders(on,false),probes,active:[4,1,3],control:[4,1,3]}});
}
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
