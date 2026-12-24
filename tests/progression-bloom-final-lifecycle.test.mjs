import test from 'node:test';import assert from 'node:assert/strict';import {fixture,E,lay,binds,metrics} from './bloom-final-fixture.mjs';
const use=(s,c)=>{const prior=JSON.stringify(s),r=E.apply(s,c);assert.deepEqual(r,E.apply(JSON.parse(prior),c));assert.equal(JSON.stringify(s),prior);E.invariants(r);return r;};
const tokens=s=>s.bloomEscrows||[],same=(e,t)=>e.kind===t.kind&&e.source===t.source&&e.target===t.target&&JSON.stringify(e.hex)===JSON.stringify(t.hex),live=(s,t)=>tokens(s).some(e=>same(e,t)),without=(s,t)=>{const x=structuredClone(s);x.bloomEscrows=x.bloomEscrows.filter(e=>!same(e,t));return x;},
 castOptions=function*(id,prep=()=>{}){for(let layout=0;layout<3;layout++)for(let variant=0;variant<16;variant++){const f=fixture(id,{layout,variant});prep(f);try{E.invariants(f.s);}catch{continue;}for(const c of E.legalActions(f.s,{cardId:f.card,actorId:f.A.id}).filter(c=>c.bloomSpell?.id===id))yield[f,c,E.apply(f.s,c)];}};
const change=(s,c,t,kind)=>{const r=E.apply(s,c);if(live(r,t))return false;let ordinary;try{ordinary=E.apply(without(s,t),c);}catch{return false;}
 if(kind==='armFirstExit')return tokens(r).some(e=>e.kind==='dose'&&e.source===t.source&&JSON.stringify(e.hex)===JSON.stringify(t.hex));
 if(kind==='delayedRoot')return !!r.units[c.actorId]?.root&&r.players[s.activeTeam].energy===s.players[s.activeTeam].energy-1&&JSON.stringify(r.units[c.actorId].position)===JSON.stringify(s.units[c.actorId].position)&&JSON.stringify(ordinary.units[c.actorId].position)!==JSON.stringify(s.units[c.actorId].position);
 if(kind==='delayedFold')return JSON.stringify(r.units[t.source].position)!==JSON.stringify(ordinary.units[t.source].position);
 if(kind==='drawMoved')return r.players[t.team].hand.length===ordinary.players[t.team].hand.length+1;
 if(kind==='shieldBesideHost'||kind==='fieldShield'||kind==='shieldArea'||kind==='restoredShield')return r.events.some(e=>e.type==='shield'&&e.amount>0);
 if(kind==='afterWound'||kind==='healArea'||kind==='fieldHeal'||kind==='menderAnchor')return r.events.some(e=>e.type==='heal'&&e.amount>0)&&JSON.stringify(metrics(r).units)!==JSON.stringify(metrics(ordinary).units);
 if(kind==='dose'||kind==='watchDose'||kind==='splitDose'||kind==='structureDose'||kind==='wildHatch')return JSON.stringify(metrics(r).units)!==JSON.stringify(metrics(ordinary).units)&&r.events.some(e=>e.type==='spore');
 return JSON.stringify(metrics(r).units)!==JSON.stringify(metrics(ordinary).units);};
function tryRelease(id,kind,{modes=['step'],prep=()=>{},turns=2,allowEnd=false}={}){for(const [f,c,x] of castOptions(id,prep)){const t=tokens(x).find(e=>e.kind===kind);if(!t)continue;let s=x,trail=[c];
 for(let i=0;i<=turns;i++){if(s.phase!=='actions'||!live(s,t))break;const candidates=E.alive(s,s.activeTeam).filter(u=>!u.isGeneral&&!u.isBuilding&&(
 ('armFirstExit'===kind)?u.id===t.source:
 (['drawMoved','laterPull','foretold','delayedFold','delayedRoot','shieldBesideHost'].includes(kind))?u.id===t.target:
 t.field?(!t.target||u.id===t.target)&&((u.team===t.team)===!!t.friendly||t.any)&&E.dist(u.position,t.hex)<=E.moveRange(s,u)&&E.dist(u.position,t.hex)>0&&(kind!=='fieldHeal'||u.health<E.unitMaxHealth(u))&&(kind!=='fieldShield'||u.shield<3):
 modes.includes('jab')?u.team!==t.team&&E.alive(s,t.team).some(v=>v.id===t.target&&E.dist(u.position,v.position)<=E.jabRange(u)):true));
 const actions=modes.flatMap(mode=>candidates.flatMap(u=>E.legalActions(s,{mode,actorId:u.id})));if(allowEnd)actions.push({type:'end'});
  for(const a of actions){if(a.type==='end'&&!allowEnd||a.type==='basic'&&!['step','jab'].includes(a.action))continue;
    if(kind==='drawMoved'||kind==='laterPull'||kind==='foretold'||kind==='delayedFold'||kind==='delayedRoot'){if(a.type!=='basic'||a.action!=='step'||a.actorId!==t.target)continue;}
    try{if(change(s,a,t,kind))return{f,cast:c,trail,settle:a,s,t};}catch{}
  }
  if(i===turns)break;try{s=E.apply(s,{type:'end'});trail.push({type:'end'});}catch{break;}
 }
}return null;}
const mobile=f=>{for(const u of Object.values(f.s.units))if(!u.isGeneral){u.root=null;u.shield=Math.min(u.shield,2);u.health=Math.max(2,u.health);}};
const cases=[
 ['sig_vesper_seed.1.a','dose',{prep:mobile}],
 ['sig_vesper_seed.3.a','splitDose',{prep:mobile}],
 ['sig_oracle_vision.3.b','drawMoved',{prep:mobile}],
 ['sig_brood_pool.1.a','fieldShield',{prep:mobile}],
 ['sig_brood_pool.1.b','watchDose',{prep:mobile}],
 ['sig_brood_pool.2.a','armFirstExit',{prep:mobile}],
 ['sig_brood_pool.3.b','wildHatch',{prep:mobile,modes:[],turns:5,allowEnd:true}],
 ['sig_thorn_snare.2.b','delayedRoot',{prep:mobile}],
 ['sig_nexus_fold.3.b','delayedFold',{prep:mobile}],
 ['sig_eclipse_nova.3.b','novaWarning',{prep:mobile,modes:[],allowEnd:true}],
 ['sig_eclipse_dark.2.a','fieldShield',{prep:mobile}],
 ['sig_molt_adapt.2.b','guardSelf',{prep:f=>{mobile(f);f.A.health=E.unitMaxHealth(f.A);f.A.shield=0;},modes:['jab']}],
 
 ['sig_eclipse_dark.3.b','nightThorn',{prep:mobile}],
 ['sig_oracle_doom.3.a','foretold',{prep:f=>{mobile(f);for(let u of [f.T,f.V,f.W,f.J])u.health=E.unitMaxHealth(u);}}],
 ['sig_brood_chorus.2.b','fieldHit',{prep:mobile}],
 ['sig_mycel_grow.3.a','structureDose',{prep:mobile,modes:[],allowEnd:true}],
 
 
 ['sig_molt_shed.3.a','singleCleanse',{prep:mobile}],
 ['sig_maw_tug.3.b','laterPull',{prep:mobile}],
 ['sig_leech_harvest.3.b','afterWound',{prep:mobile,modes:['jab']}],
 ['sig_leech_drain.3.b','restoredShield',{prep:f=>{mobile(f);f.A.health=E.unitMaxHealth(f.A);}}],
 ['sig_mycel_web.2.b','shieldBesideHost',{prep:mobile}],
 ['sig_mycel_web.3.b','nutrient',{prep:f=>{mobile(f);for(const v of [f.T,f.V,f.W,f.J]){v.spores=1;v.shield=2;}f.A.shield=0;f.A.health=E.unitMaxHealth(f.A);},modes:['jab']}],
 ['sig_mycel_web.3.a','menderAnchor',{prep:mobile,modes:[],allowEnd:true}],
 ['sig_mycel_grow.3.b','shieldArea',{prep:mobile}],
 ['sig_leech_harvest.3.a','healArea',{prep:f=>{mobile(f);f.Q.health=1;}}],

];
for(const [id,kind,opts] of cases)test(id+' | '+kind+' release through real game commands, compared with no reservation',()=>{
 const r=tryRelease(id,kind,opts);assert(r,'could not exercise actual release from legal scenario');
 let s=r.f.s;for(const c of r.trail)s=use(s,c);assert.deepEqual(s,r.s);const next=use(s,r.settle);assert(!live(next,r.t));assert(change(s,r.settle,r.t,kind));
});

// Prove several prerequisite records actually come from paid actions, not only fixture snapshots.
const learned=(f,s,id)=>E.legalActions(s,{cardId:f.card,actorId:f.A.id}).filter(x=>x.bloomSpell?.id===id);
const reset=f=>{delete f.A.bloomSpellTrace;delete f.A.bloomMemory;delete f.A.bloomLeechBank;f.A.root=null;f.A.power=0;f.A.shield=0;f.A.health=E.unitMaxHealth(f.A);for(const u of [f.F,f.G,f.Q,f.T,f.V,f.W,f.J]){u.root=null;u.shield=0;u.health=E.unitMaxHealth(u);u.spores=0;u.mark=null;}};
const jab=(s,a,v)=>use(s,{type:'basic',action:'jab',actorId:a.id,targetId:v.id});
for(const id of ['sig_vesper_seed.2.a','sig_brood_pool.2.a'])test(id+' | real first-basic infection generates the branch, never an invented witness',()=>{
 const f=fixture(id,{layout:0,variant:8}),{s,A,T}=f;reset(f);T.shield=3;T.spores=2;assert.equal(learned(f,s,id).length,0);
 const after=jab(s,A,T);assert.equal(after.units[A.id].bloomSpellTrace?.infected?.target,T.id);let cmd=learned(f,after,id).find(c=>!c.targetId||c.targetId===T.id);assert(cmd);use(after,cmd);
});
test('sig_leech_drain.2.a | actual prior health restored by a basic attack pays the shield-drain trade',()=>{
 const id='sig_leech_drain.2.a',f=fixture(id,{layout:0,variant:8}),{s,A,T,V}=f;reset(f);A.health=1;T.health=E.unitMaxHealth(T);V.spores=3;V.shield=2;assert.equal(learned(f,s,id).length,0);
 const after=jab(s,A,T);assert(after.units[A.id].bloomSpellTrace.lifesteal.amount>0);const c=learned(f,after,id).find(c=>c.targetId===V.id);assert(c);const out=use(after,c);assert.equal(out.units[A.id].health,after.units[A.id].health);
});
test('sig_wisp_rift.2.a | shield from a real paid Move makes willing swap available',()=>{
 const id='sig_wisp_rift.2.a',f=fixture(id,{layout:0,variant:8}),{s,A,F}=f;reset(f);assert.equal(learned(f,s,id).length,0);
 const a=E.legalActions(s,{mode:'step',actorId:A.id}).find(c=>E.dist(c.path.at(-1),F.position)===1);assert(a);
 const after=use(s,a);assert(after.units[A.id].bloomSpellTrace.runner?.amount>0);const cmd=learned(f,after,id).find(c=>c.bloomSpell.v===F.id);assert(cmd);use(after,cmd);
});
test('sig_oracle_vision.2.a | actual spread witness enables Quiet Future',()=>{
 const id='sig_oracle_vision.2.a',f=fixture(id,{layout:0,variant:8}),{s,A,T,V}=f;reset(f);T.spores=1;f.G.position={q:-2,r:-1};assert.equal(learned(f,s,id).length,0);
 const after=jab(s,A,T);const witness=after.units[A.id].bloomSpellTrace.witness;assert(witness?.target);assert(after.units[witness.target].spores>0);const c=learned(f,after,id)[0];assert(c);use(after,c);
});
test('sig_thorn_snare.2.a | real counterfire from opposing turn qualifies only the actual attacker',()=>{
 const id='sig_thorn_snare.2.a',f=fixture(id,{layout:0,variant:8}),{A,T}=f;reset(f);T.root={untilOwnerTurn:8};T.shield=3;let s=f.s;assert.equal(learned(f,s,id).length,0);
 s=use(s,{type:'end'});s=jab(s,T,A);assert.equal(s.units[A.id].bloomSpellTrace.counter?.target,T.id);s=use(s,{type:'end'});const cmd=learned(f,s,id).find(c=>c.targetId===T.id);assert(cmd);use(s,cmd);
});
test('sig_molt_shed.2.a | same-turn counterfire triggers real armor reduction before cleanse',()=>{
 const id='sig_molt_shed.2.a',f=fixture(id,{layout:0,variant:8}),{s,A,F,T,W}=f;reset(f);T.position={q:2,r:-2};W.position={q:0,r:-1};F.health=1;F.mark={sourceTeam:'N',expiresAfterSourceTurn:9};assert.equal(learned(f,s,id).length,0);
 const after=jab(s,A,W);assert(after.units[A.id].bloomSpellTrace.armor.amount>0);const cmd=learned(f,after,id).find(c=>c.bloomSpell.v===F.id);assert(cmd);use(after,cmd);
});
test('sig_mycel_web.2.a | actual start-of-turn Mender patient, not any invented ally',()=>{
 const id='sig_mycel_web.2.a',f=fixture(id,{layout:0,variant:8}),{A,F,T,V}=f;reset(f);F.health=1;T.spores=1;V.spores=1;let s=use(use(f.s,{type:'end'}),{type:'end'});assert.equal(s.units[A.id].bloomSpellTrace.mender?.target,F.id);const c=learned(f,s,id)[0];assert(c);use(s,c);
});
// A held trap which no unit visits expires; do not leave an indefinitely replayable resource.
for(const id of ['sig_vesper_seed.1.a','sig_oracle_vision.3.b','sig_brood_pool.1.a','sig_thorn_snare.2.b','sig_nexus_fold.3.b','sig_eclipse_dark.2.a','sig_molt_adapt.2.b','sig_wisp_veil.2.a'])test(id+' | expired reservation cannot be used on a later turn',()=>{
 const result=castOptions(id,mobile).next().value;assert(result);const [f,c,x]=result,t=tokens(x)[0];assert(t);let s=use(f.s,c);for(let turn=0;turn<6&&live(s,t)&&s.phase==='actions';turn++)s=use(s,{type:'end'});assert(!live(s,t));assert(!tokens(s).some(e=>e.kind===t.kind&&e.source===t.source));
});

test('reserve infection only on a building with an actual future natural infection pulse',()=>{const id='sig_mycel_grow.3.a',[f,c]=castOptions(id).next().value;assert.equal(f.s.buildings[c.bloomSpell.b].kind,'organ');const q=structuredClone(f.s);q.buildings[c.bloomSpell.b].kind='husk';q.buildings[c.bloomSpell.b].characterId='living_husk';assert.throws(()=>E.apply(q,c));assert(!E.legalActions(q,{cardId:f.card,actorId:f.A.id}).some(a=>a.bloomSpell?.id===id));});
test('Rupture Seed pays for a field only on a real KO with its reduced packet',()=>{const id='sig_oracle_doom.2.a',[f,c,r]=castOptions(id).next().value;assert(!r.units[c.targetId].position);assert(tokens(r).some(e=>e.kind==='dose'));const q=structuredClone(f.s),u=q.units[c.targetId];u.health=E.unitMaxHealth(u);u.shield=3;u.spores=1;assert.throws(()=>E.apply(q,c));});
for(const id of ['sig_brood_pool.1.a','sig_eclipse_dark.2.a'])test(id+' retains the same full last owner turn as the printed field',()=>{const [f,c,r]=castOptions(id,mobile).next().value,token=tokens(r).find(e=>e.atOwnerEnd);assert(token);let s=r;while(s.players[token.team].turnsStarted<token.expires||s.activeTeam!==token.team){assert.equal(s.phase,'actions');s=use(s,{type:'end'});}assert(live(s,token),'live throughout the final owner action phase');s=use(s,{type:'end'});assert(!live(s,token),'expired at the printed end-of-owner-turn boundary');});

test('Shield Web yields a real net transfer at its paired level-8 unlock, never when the ordinary grant already fills the recipient at level 15',async()=>{
 const {stage}=await import('../tools/private-progression-checkpoint.mjs'),{composeMatch}=await import('../dist/progression/match.js'),cat=stage().catalog,id='sig_mycel_web.2.a';
 for(const level of [8,15]){const f=fixture(id,{variant:0}),s=f.s,caster=f.A.id,patient=s.units[f.A.bloomSpellTrace.mender.target],d={characters:s.players.S.characterIds,commonCards:[]};const pr=composeMatch(cat,{kind:'friend-equalized',equalLevel:level,south:d,north:{characters:s.players.N.characterIds,commonCards:[]},branchSelections:{S:{sig_mycel_web:{'sig_mycel_web.2':id}}}});s.cardInstances[f.card].training=pr.teams.S.sig_mycel_web;
 for(const u of Object.values(s.units)){if(u.isGeneral)continue;u.shield=0;if(u.team==='N')u.spores=1;}const opts=E.legalActions(s,{cardId:f.card,actorId:caster});const alt=opts.find(c=>c.bloomSpell?.id===id&&c.bloomSpell.v===caster);assert.equal(E.matchCardDefinition(s,f.card).effect.ops[1].amount,level===8?2:3);
 if(level===15){assert(!alt);continue;}assert(alt);const base={...alt};delete base.bloomSpell;const ordinary=use(s,base),redirected=use(s,alt);assert.equal(ordinary.units[caster].shield,2);assert.equal(redirected.units[caster].shield,3);assert.equal(ordinary.units[patient.id].shield,2);assert.equal(redirected.units[patient.id].shield,0);
 const capped=structuredClone(s);capped.units[patient.id].shield=3;assert.throws(()=>E.apply(capped,alt));}
});
