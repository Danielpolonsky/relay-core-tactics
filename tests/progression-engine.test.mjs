import legacyFixture from './legacy-content.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as E from '../dist/engine.js';
import * as A from '../dist/arena.js';
import {compileCatalog,TIERS,MILESTONES} from '../dist/progression/catalog.js';
import {newCollection,viewItem,applyCommand,settleArena,grandfatherDecks,validateCollection} from '../dist/progression/collection.js';
import {composeMatch} from '../dist/progression/match.js';
import {openProgression} from '../dist/progression/storage.js';
import {CARD_RARITY,UNIT_RARITY} from '../dist/rarity.js';
const content=structuredClone(legacyFixture); E.configure(content);
const rules={...MILESTONES,id:'test-not-shipping',costs:Object.fromEntries(TIERS.map((t,i)=>[t,Array.from({length:14},(_,j)=>2*(j+1)*(5-i))])),winsPerDrop:3,copiesPerDrop:2};
const curve=(b)=>Array.from({length:15},(_,i)=>b+Math.floor((i+1)/3));
const growth=(path,b)=>({path,label:path,values:curve(b)});
const ev=(id,level,hook,requires=[])=>({id,level,name:id,summary:id,hook,requires});
const rows=[
 {id:'patch',kind:'crew',faction:'robots',rarity:'common',grows:[growth('maxHealth',5),growth('passive.heal',1)],evolutions:[ev('patch_field_medic',3,'patch.fieldMedic')]},
 {id:'sig_patch_up',kind:'spell',faction:'robots',rarity:'common',ownerId:'patch',grows:[growth('effect.amount',2)],evolutions:[ev('patch_triage',3,'patch.triage'),ev('patch_duo',8,'test.pair',[{id:'patch',level:8}])]},
 {id:'ram',kind:'crew',faction:'robots',rarity:'common',grows:[growth('basicAttack',2)]},
 {id:'build_relay_pylon',kind:'spell',faction:'robots',rarity:'common',grows:[growth('building.maxHealth',4)]},
 {id:'cmd_dash',kind:'spell',faction:'neutral',rarity:'common',grows:[]},
];
const hooks=new Set(['patch.fieldMedic','patch.triage','test.pair']);
const cfg={content,rows,rules,rarities:{...CARD_RARITY,...UNIT_RARITY},virtual:{patch:{'passive.heal':1}},allowedHooks:hooks};
const ram=content.characters.find(u=>u.id==='ram');rows[2].grows=[growth('basicAttack',ram.basicAttack)];
const c=compileCatalog(cfg);
const s0=()=>newCollection(c,{starters:['ram','patch','build_relay_pylon','cmd_dash']});
const evolved=(s,id,l)=>{s.items[id].level=l;s.items[id].unlockedEvolutions=c.byId[id].evolutions.filter(e=>e.level<=l).map(e=>e.id);};
const deck=E.completeDeck({characters:['patch','ram','zip','coil'],commonCards:['build_relay_pylon','cmd_dash']});
const opts={objective:'assault',south:deck,north:deck,mapId:'atrium'};
const track=(id)=>({type:'track',id});
const p=(q,r)=>({q,r});
function moveTo(s,id,pos){s.units['S:'+id].position=pos;}
function addHand(s,id){const ci=Object.keys(s.cardInstances).find(k=>s.cardInstances[k].owner==='S'&&s.cardInstances[k].definitionId===id);
 for(const pile of ['hand','drawPile','discardPile'])s.players.S[pile]=s.players.S[pile].filter(k=>k!==ci);
 s.players.S.hand.push(ci);return ci;}
test('catalog fails closed for missing base stats, fake owners, missing rows, ambiguous presentation and unsafe balance paths',()=>{
 assert.equal(c.byId.sig_patch_up.ownerId,'patch');
 for(const change of [{id:'oops'},{kind:'general'},{faction:'neutral'},{rarity:'epic'},{ownerId:'ram'},{grows:[growth('passive.nonexistent',1)]},{grows:[growth('effect.energy',1)]},{grows:[growth('maxHealth',10)]},{evolutions:[ev('x',6,'unknown')]}]){
  assert.throws(()=>compileCatalog({...cfg,rows:[{...rows[0],...change},...rows.slice(1)]}));}
 assert.throws(()=>compileCatalog({...cfg,full:true}));
});
test('migration preserves unrelated legacy decks; absent signature automatically unlocks exactly once',()=>{
 const saved={characters:['patch','ram'],commonCards:['cmd_dash','cmd_dash'],name:'mine'};
 const before=structuredClone(saved),s=newCollection(c,{starters:grandfatherDecks(c,[saved,saved])});assert.deepEqual(saved,before);
 assert.deepEqual(Object.keys(s.items).sort(),['cmd_dash','patch','ram','sig_patch_up']);assert.equal(s.items.sig_patch_up.copies,0);
 assert.throws(()=>validateCollection({...s,version:99},c));
});
test('upgrade preview shows real magnitudes and 15 levels; spending, gates, evolution and mastery are separate',()=>{
 let s=s0();s.items.patch.copies=30;const baseline=structuredClone(s);
 s=applyCommand(c,s,{type:'upgrade',id:'patch'});assert.equal(s.items.patch.level,2);assert.equal(s.items.patch.copies,20);assert.equal(baseline.items.patch.level,1);
 const v=viewItem(c,s,'patch');assert.equal(v.growth[0].next,6);assert.equal(v.maxLevel,15);assert.equal(v.evolutions[0].ready,false);
 s=applyCommand(c,s,{type:'upgrade',id:'patch'});assert.equal(viewItem(c,s,'patch').nextEvolution.ready,true);s=applyCommand(c,s,{type:'evolve',id:'patch'});assert.equal(s.items.patch.unlockedEvolutions.length,1);assert.throws(()=>applyCommand(c,s,{type:'evolve',id:'patch'}));
 s.items.sig_patch_up.level=8;let duo=viewItem(c,s,'sig_patch_up').evolutions[1];assert.deepEqual(duo.requirements,[{id:'patch',level:8}]);assert.equal(duo.ready,false);assert.throws(()=>applyCommand(c,s,{type:'evolve',id:'sig_patch_up',evolutionId:'patch_duo'}));
});
test('extra copies convert to faction wildcards at capacity, never consumed silently; claim is single-use',()=>{
 let s=s0();s.items.patch.level=15;s.pending.batch={grantId:'batch',choices:[{id:'patch',count:22}]};s=applyCommand(c,s,{type:'claim',grantId:'batch',choiceId:'patch'});
 assert.equal(s.wildcards.robots,22);assert.equal(s.items.patch.copies,0);assert.throws(()=>applyCommand(c,s,{type:'claim',grantId:'batch',choiceId:'patch'}));
 assert.throws(()=>applyCommand(c,s,{type:'upgrade',id:'sig_patch_up'}));assert.throws(()=>applyCommand(c,s,{type:'upgrade',id:'cmd_dash',wildcards:10}));
 let upgraded=applyCommand(c,s,{type:'upgrade',id:'sig_patch_up',wildcards:10});assert.equal(upgraded.items.sig_patch_up.level,2);assert.equal(upgraded.wildcards.robots,12);
});
test('base matches, level-one previews and both same-faction sides stay independent; ranked caps and friend equalization apply to mechanics',()=>{
 const s=s0(),p0=composeMatch(c,{kind:'arena',south:deck,north:deck,profiles:{S:s},allOwned:true});
 assert.deepEqual(E.createMatch({...opts,progression:p0}),E.createMatch(opts));evolved(s,'patch',15);
 const cap=composeMatch(c,{kind:'ranked',arenaId:'pool',arenaCaps:{pool:2},south:deck,north:deck,profiles:{S:s,N:s0()},allOwned:true});assert.equal(cap.teams.S.patch.level,2);assert.deepEqual(cap.teams.S.patch.hooks,{});assert.throws(()=>composeMatch(c,{kind:'ranked',arenaId:'other',south:deck,north:deck}));
 const fair=composeMatch(c,{kind:'friend-equalized',equalLevel:8,south:deck,north:deck,profiles:{S:s}});assert.deepEqual(fair.teams.S,fair.teams.N);assert.ok(fair.teams.N.patch.hooks['patch.fieldMedic']);assert.ok(fair.teams.N.sig_patch_up.hooks['test.pair']);
 const full=composeMatch(c,{kind:'friend-collection',south:deck,north:deck,profiles:{S:s,N:s0()},allOwned:true});const m=E.createMatch({...opts,progression:full});
 assert.equal(m.units['S:patch'].health,10);assert.equal(m.units['N:patch'].health,5);assert.equal(E.CH.patch.maxHealth,5);E.invariants(m);
 s.items.patch.level=1;assert.equal(E.unitMaxHealth(m.units['S:patch']),10);
 for(const a of [{type:'end'},{type:'end'}]){const a1=E.apply(m,a),a2=E.apply(JSON.parse(JSON.stringify(m)),a);assert.deepEqual(a1,a2);}
});
test('deployed and recovered crew use level HP; construction inherits its card level without a second inventory item',()=>{
 const s=s0();evolved(s,'patch',8);evolved(s,'build_relay_pylon',8);const p0=composeMatch(c,{kind:'solo',south:deck,north:deck,profiles:{S:s},allOwned:true});
 let m=E.createMatch({...opts,deploymentMode:'paid',progression:p0});let a=E.legalActions(m,{mode:'deploy'}).find(a=>a.unitId==='S:patch');assert.ok(a);m=E.apply(m,a);assert.equal(m.units['S:patch'].health,7);
 m.players.S.energy=5;const id=addHand(m,'build_relay_pylon'),cmd=E.legalActions(m,{cardId:id,actorId:'S:patch'})[0];assert.ok(cmd);m=E.apply(m,cmd);assert.equal(Object.values(m.buildings)[0].health,6);E.invariants(m);
});
test('Field Medic truly changes legal actions: optional alternate cast origin; max once; Triage only selects an eligible wounded ally',()=>{
 const s=s0();evolved(s,'patch',3);evolved(s,'sig_patch_up',3);const p0=composeMatch(c,{kind:'solo',south:deck,north:deck,profiles:{S:s},allOwned:true});let m=E.createMatch({...opts,progression:p0});
 // Pick an unobstructed chain of 4 edges, with the patient in the first link, not a mock cast.
 const origins=E.cells(m),occupied=new Set(E.alive(m).filter(u=>u.team==='N'||u.isGeneral).map(u=>E.key(u.position)));
 let chain;for(const origin of origins){for(const socket of origins){if(E.dist(origin,socket)!==1)continue;for(const target of origins){if(E.dist(origin,target)!==4||E.dist(socket,target)!==3||!E.los(m,socket,target)||[origin,socket,target].some(x=>E.blocked(m,x)||occupied.has(E.key(x))))continue;chain=[origin,socket,target];break;}if(chain)break;}if(chain)break;}assert.ok(chain);
 ['patch','ram','zip'].forEach((id,j)=>moveTo(m,id,chain[j]));m.units['S:ram'].health=1;m.units['S:zip'].health=1;
 m=E.apply(E.apply(m,{type:'end'}),{type:'end'});assert.equal(m.units['S:patch'].menderSocket.patient,'S:ram');assert.equal(m.units['S:ram'].health,3);
 const id=addHand(m,'sig_patch_up'),cast=E.legalActions(m,{cardId:id,actorId:'S:patch'}).find(a=>a.targetId==='S:zip');assert.ok(cast);const baseline=structuredClone(m);delete baseline.units['S:patch'].training;
 assert.throws(()=>E.apply(baseline,cast),/out of range/);
 const after=E.apply(m,cast);assert.equal(after.units['S:zip'].health,4);assert.equal(after.units['S:patch'].triagePatient,'S:zip');assert.equal(after.units['S:patch'].menderSocket,undefined);
 assert.ok(after.events.some(e=>e.type==='fieldMedicCast'&&e.via==='S:ram'));assert.deepEqual(after,E.apply(JSON.parse(JSON.stringify(m)),cast));assert.equal(E.CA.sig_patch_up.effect.amount,2);
});
test('only validated completed arena wins grant progress, with deterministic frozen alternatives, no duplicates or concession farming',()=>{
 let s=applyCommand(c,s0(),track('patch'));const cfg={engine:E,runValid:A.validRun,stageEligible:stage=>stage==='fence-runners',researchPool:['ram'],firstClearChoices:[{id:'ram',count:4}]};
 function battle(n,action){const run={arenaId:A.ARENA_ID,stageId:'fence-runners',runId:'match'+n};let initial=E.createMatch(opts);initial.arenaRun=run;
   // Real engine hits an actual general one hit from KO; no outcome flag is accepted.
   const rival=E.general(initial,'N');rival.health=1;const spot=E.cells(initial).find(p=>E.dist(p,rival.position)===1&&E.free(initial,p));initial.units['S:ram'].position=spot;
   return {...cfg,initial,run,commands:[action||{type:'basic',action:'jab',actorId:'S:ram',targetId:rival.id}]};}
 const b=battle(0,{type:'concede',team:'N'});s=settleArena(c,s,b);assert.equal(s.verifiedWins,0);assert.equal(settleArena(c,s,b),s);
 const lost=battle(1,{type:'concede',team:'S'});s=settleArena(c,s,lost);assert.equal(s.verifiedWins,0);
 for(let n=2;n<5;n++){const b=battle(n);s=settleArena(c,s,b);assert.equal(settleArena(c,s,b),s);}
 assert.equal(s.verifiedWins,3);assert.deepEqual(Object.keys(s.pending).sort(),['clear:fence-runners','research:3']);
 assert.throws(()=>applyCommand(c,newCollection(c,{starters:['patch']}),track('ram')),/Unlock this card/);assert.equal(s.pending['research:3'].choices[0].id,'patch');
 assert.throws(()=>settleArena(c,s,{...battle(9),commands:[]}),/not complete/);
});
test('storage adapter only exposes committed writes; old collections and deck saves are not clobbered',async()=>{
 let stored;const db={fail:false,async transact(k,f){if(this.fail)throw Error('Storage full');stored=f(stored);return stored;}};
 const app=await openProgression({catalog:c,storage:db,starters:['patch']});stored.items.patch.copies=10;
 await app.dispatch({type:'upgrade',id:'patch'});assert.equal(app.view('patch').level,2);
 db.fail=true;await assert.rejects(()=>app.dispatch(track('patch')),/Storage full/);assert.equal(app.view('patch').tracked,false);
 db.fail=false;stored={version:2};await assert.rejects(()=>app.refresh(),/Unsupported/);assert.deepEqual(stored,{version:2});
});
test('XP advances only the general used, not a shared balance; cannot spend wildcards, pin, or collect general cards',()=>{
 const generals=content.generals.slice(0,2).map(g=>({id:g.id,kind:'general',faction:g.faction,rarity:UNIT_RARITY[g.id],grows:[growth('maxHealth',g.maxHealth)],evolutions:[]}));
 const gC=compileCatalog({...cfg,rows:[...rows,...generals],rules:{...rules,generalXPThresholds:Array.from({length:15},(_,i)=>2*i),generalXPWin:4}});
 let s=newCollection(gC,{starters:['patch']});const id=generals[0].id,opposite=generals[1].id;
 assert.equal(viewItem(gC,s,id).currency,'generalXP');assert.equal(viewItem(gC,s,id).copiesRequired,null);assert.equal(viewItem(gC,s,id).xpNeeded,2);
 for(const type of ['upgrade','track'])assert.throws(()=>applyCommand(gC,s,{type,id,wildcards:5}));
 let initial=E.createMatch(opts);const run={arenaId:A.ARENA_ID,stageId:'fence-runners',runId:'xp'};initial.arenaRun=run;
 const rival=E.general(initial,'N');rival.health=1;initial.units['S:ram'].position=E.cells(initial).find(p=>E.dist(p,rival.position)===1&&E.free(initial,p));
 const receipt={engine:E,runValid:A.validRun,stageEligible:()=>true,researchPool:[],run,initial,commands:[{type:'basic',action:'jab',actorId:'S:ram',targetId:rival.id}]};
 s=settleArena(gC,s,receipt);assert.equal(s.generals[id].xp,4);assert.equal(s.generals[id].level,3);assert.equal(s.generals[opposite].xp,0);
 s=settleArena(gC,s,receipt);assert.equal(s.generals[id].xp,4);
 const generalDeck={...deck,generalId:id};const snap=composeMatch(gC,{kind:'arena',south:generalDeck,north:generalDeck,profiles:{S:s},allOwned:true});
 let m=E.createMatch({...opts,progression:snap});assert.equal(E.general(m,'S').health,13);assert.equal(E.general(m,'N').health,12);assert.equal(E.general(m,'S').training.level,3);E.invariants(m);
});
test('two choices per bespoke milestone, eight loadouts, only selected behaviors execute, and later respec cannot change a running match',()=>{
 const phases=[4,9,15],signals=['move','basicHit','ownTurn'],variants=['shield','heal'];
 const milestones=phases.map((level,j)=>({id:'ram_m'+j,level,name:j===2?'Mastery':'Evolution '+(j+1),choices:variants.map((action,k)=>({id:'ram_m'+j+'_'+k,name:action,summary:'QA '+action,hook:'battle.reaction',params:{after:signals[j],target:'self',action,amount:1,limit:'ownerTurn'}}))}));
 const rC=compileCatalog({...cfg,rows:rows.map(r=>r.id==='ram'?{...r,milestones}:r),allowedHooks:new Set([...hooks,'battle.reaction'])});let s=newCollection(rC,{starters:['ram']});s.items.ram.level=3;
 assert.equal(viewItem(rC,s,'ram').milestones[0].level,4);assert.throws(()=>applyCommand(rC,s,{type:'evolve',id:'ram',evolutionId:'ram_m0_0'}));
 s.items.ram.level=15;let snapshots=[];
 for(let mask=0;mask<8;mask++){let profile=s;for(let j=0;j<3;j++)profile=applyCommand(rC,profile,{type:'evolve',id:'ram',evolutionId:'ram_m'+j+'_'+((mask>>j)&1)});
  assert.equal(profile.items.ram.unlockedEvolutions.length,3);const snap=composeMatch(rC,{kind:'arena',south:deck,north:deck,profiles:{S:profile},allOwned:true});
  snapshots.push(snap);assert.equal(snap.teams.S.ram.hooks['battle.reaction'].length,3);assert.deepEqual(snap.teams.S.ram.evolutions,profile.items.ram.unlockedEvolutions);}
 assert.equal(new Set(snapshots.map(snap=>JSON.stringify(snap.teams.S.ram.evolutions))).size,8);
 const first=E.createMatch({...opts,progression:snapshots[0]}),last=E.createMatch({...opts,progression:snapshots[7]});
 assert.equal(first.units['S:ram'].shield,1);assert.equal(last.units['S:ram'].shield,0);
 let s1=applyCommand(rC,s,{type:'evolve',id:'ram',evolutionId:'ram_m0_0'});s1=applyCommand(rC,s1,{type:'evolve',id:'ram',evolutionId:'ram_m0_1'});assert.deepEqual(s1.items.ram.unlockedEvolutions,['ram_m0_1']);assert.deepEqual(first.units['S:ram'].training.evolutions,['ram_m0_0','ram_m1_0','ram_m2_0']);
 let both=structuredClone(s1);both.items.ram.unlockedEvolutions.push('ram_m0_0');assert.throws(()=>validateCollection(both,rC));
 let f=composeMatch(rC,{kind:'friend-equalized',equalLevel:4,south:deck,north:deck,branchSelections:{N:{ram:{ram_m0:'ram_m0_1'}}}});
 assert.deepEqual(f.teams.S.ram.evolutions,['ram_m0_0']);assert.deepEqual(f.teams.N.ram.evolutions,['ram_m0_1']);
 assert.throws(()=>composeMatch(rC,{kind:'friend-equalized',equalLevel:4,south:deck,north:deck,branchSelections:{N:{ram:{ram_m0:'not-a-branch'}}}}));
 const cap=composeMatch(rC,{kind:'ranked',arenaId:'pool',arenaCaps:{pool:3},south:deck,north:deck,profiles:{S:s1,N:s0()},allOwned:true});assert.deepEqual(cap.teams.S.ram.evolutions,[]);
 const fixed=compileCatalog({...cfg,rules:{...rules,allowRespec:false},rows:rows.map(r=>r.id==='ram'?{...r,milestones}:r),allowedHooks:new Set([...hooks,'battle.reaction'])});assert.throws(()=>applyCommand(fixed,s1,{type:'evolve',id:'ram',evolutionId:'ram_m0_0'}));
});
test('trusted room policy: rated caps selected branches; guests get fair equalized options, not claimed max profiles',async()=>{
 const {resolveRoomProgression}=await import('../server/collection-match-policy.mjs'),{ARENA_CAPS}=await import('../dist/progression/release.js');
 assert.deepEqual(ARENA_CAPS,{'moonlit-garden':5,'lily-pool':4,'mushroom-grotto':6,'tool-shed':10,'old-oak':15,'beacon-sound':15});
 const room={objective:'assault',players:{S:{deck},N:{deck}}};
 assert.equal(await resolveRoomProgression({catalog:c,room,policy:{kind:'baseline'}}),null);
 const eq=await resolveRoomProgression({catalog:c,room,policy:{kind:'friend-equalized'}});assert.deepEqual(eq.teams.S,eq.teams.N);
 await assert.rejects(()=>resolveRoomProgression({catalog:c,room,policy:{kind:'friend-collection'},loadAccountCollection:()=>s0()}),/Verified collections/);
 room.players.S.verifiedAccountId='s';room.players.N.verifiedAccountId='n';const south=s0(),north=s0();evolved(south,'patch',15);
 let calls=[];const rated=await resolveRoomProgression({catalog:c,room,policy:{kind:'ranked',arenaId:'moonlit-garden'},loadAccountCollection:id=>(calls.push(id),id==='s'?south:north)});
 assert.deepEqual(calls,['s','n']);assert.equal(rated.teams.S.patch.level,5);assert.equal(rated.teams.N.patch,undefined);
});
test('release report must not present unsupported hooks, all-branches-incomplete items or missing IDs as playable',async()=>{
 const {reviewReadiness,compileRelease}=await import('../dist/progression/release.js');
 const a=reviewReadiness({content,rows});assert.equal(a.length,301);assert.equal(a.filter(r=>r.state==='planned').length,301);
 assert.ok(a.find(r=>r.id==='patch').issues.some(m=>m.includes('two-way')));assert.throws(()=>compileRelease(cfg),/301 unfinished/);
});
test('actual arena candidates: four current starter teams, deterministic rarity packet and XP totals; first-clear gated once, no end-turn farming',async()=>{
 const {STAGING_RULES,STARTER_PRESETS}=await import('../dist/progression/tuning.js');
 assert.equal(STAGING_RULES.generalXPThresholds.at(-1),880);for(const id of STARTER_PRESETS){const d=content.assaultPresets.find(d=>d.id===id);assert.ok(d);E.validateDeck(E.completeDeck(d),{size:4});}
 const gen={id:'mechanarch',kind:'general',faction:'robots',rarity:'legendary',grows:[]};
 const sc=compileCatalog({...cfg,rows:[...rows,gen],rules:STAGING_RULES});let s=applyCommand(sc,newCollection(sc,{starters:['patch']}),track('patch'));
 function begin(id){const initial=E.createMatch(opts),run={arenaId:A.ARENA_ID,stageId:'fence-runners',runId:id};initial.arenaRun=run;return {initial,run,engine:E,runValid:A.validRun,stageEligible:()=>true,researchPool:['cmd_dash','ram'],firstClearChoices:[{id:'ram',count:1}]};}
 const win=id=>{let b=begin(id);const rival=E.general(b.initial,'N');rival.health=1;b.initial.units['S:ram'].position=E.cells(b.initial).find(p=>E.dist(p,rival.position)===1&&E.free(b.initial,p));return {...b,commands:[{type:'basic',action:'jab',actorId:'S:ram',targetId:rival.id}]};};
 s=settleArena(sc,s,win('w1'));assert.equal(s.generals.mechanarch.xp,27);assert.equal(s.stamps,2);assert.equal(s.earnedDrops,0);
 s=settleArena(sc,s,win('w2'));assert.equal(s.generals.mechanarch.xp,39);assert.equal(s.stamps,1);assert.equal(s.earnedDrops,1);assert.deepEqual(s.pending['research:1'].choices[0],{id:'patch',count:6});
 const idle=begin('idle');idle.initial.completedPlayerTurns=63;E.general(idle.initial,'S').health=1;s=settleArena(sc,s,{...idle,commands:[{type:'end'}]});assert.equal(s.generals.mechanarch.xp,39);assert.equal(s.stamps,1);
 // Two legal actions, one actual enemy hit, then a natural turn-limit loss. No surrender, fake winner flag or idle rounds.
 const l=begin('contested');l.initial.completedPlayerTurns=63;E.general(l.initial,'S').health=1;const foe=E.general(l.initial,'N');
 l.initial.units['S:ram'].position=E.cells(l.initial).find(p=>E.dist(p,foe.position)===1&&E.free(l.initial,p));
 const a1={type:'basic',action:'jab',actorId:'S:ram',targetId:foe.id},mid=E.apply(l.initial,a1);const a2=E.legalActions(mid,{mode:'step',actorId:'S:zip'})[0];assert.ok(a2);s=settleArena(sc,s,{...l,commands:[a1,a2,{type:'end'}]});assert.equal(s.generals.mechanarch.xp,47);assert.equal(s.stamps,2);
});
test('illustrated cabinet adapter creates honest progression solo, rejects replay rewards and leaves browser sandbox match untouched',async()=>{
 const {createCabinet}=await import('../dist/progression/client.js');const {c:full}=await import('./progression-campaign-harness.mjs');let stored;const db={async transact(k,fn){return stored=fn(stored);}};
 const app=await createCabinet({content,stagingCatalog:full,db,engine:E});
 assert.deepEqual(app.createTrainingMatch(opts),E.createMatch(opts));assert.equal(app.view('patch').level,0);
 await app.chooseCampaignStarter('robots');assert.equal(app.view('patch').level,1);
 const legal={...opts,south:app.ownershipPolicy().defaultDeck('assault')};
 const initial=app.createTrainingMatch(legal,{train:true,runId:'local-test'});assert.equal(initial.cabinetRun.stageId,'solo');assert.equal(initial.cabinetRun.runId,'local-test');
 const rival=E.general(initial,'N');rival.health=1;initial.units['S:ram'].position=E.cells(initial).find(p=>E.dist(p,rival.position)===1&&E.free(initial,p));
 const log=[{type:'basic',action:'jab',actorId:'S:ram',targetId:rival.id}];await assert.rejects(()=>app.finish({initial,log,replay:true}),/Only own/);
 await app.finish({initial,log});await app.finish({initial,log});assert.equal(app.snapshot().verifiedWins,1);assert.deepEqual(app.snapshot().stageClears,[]);
 assert.deepEqual(app.createTrainingMatch(opts),E.createMatch(opts));
});
test('Mender, targeted spell cleanse and building-only destruction reactions use their real source and target',()=>{
 const a=(after,target,action)=>({after,target,action,amount:1,limit:'ownerTurn'});
 const mk=(id,params)=>({id,level:3,name:id,summary:id,hook:'battle.reaction',params});
 const rc=compileCatalog({...cfg,allowedHooks:new Set([...hooks,'battle.reaction']),rows:rows.map(r=>({...r,evolutions:r.id==='patch'?[mk('pocketsplint',a('menderHeal','recipient','shield'))]:r.id==='sig_patch_up'?[mk('cleanstitch',a('cast','recipient','cleanse'))]:r.id==='ram'?[mk('rubbleguard',a('destroyStructure','self','shield'))]:[]}))});
 const s=newCollection(rc,{starters:['patch','ram','build_relay_pylon','cmd_dash']});for(const id of ['patch','sig_patch_up','ram']){s.items[id].level=3;s.items[id].unlockedEvolutions=rc.byId[id].evolutions.map(e=>e.id);}
 const snap=composeMatch(rc,{kind:'arena',south:deck,north:deck,profiles:{S:s},allOwned:true});let m=E.createMatch({...opts,progression:snap});
 const patch=m.units['S:patch'],ram=m.units['S:ram'];ram.position=E.cells(m).find(p=>E.dist(p,patch.position)===1&&E.free(m,p));ram.health=1;
 m=E.apply(E.apply(m,{type:'end'}),{type:'end'});assert.equal(m.units[ram.id].shield,1);assert.equal(m.units[patch.id].shield,0);assert.ok(m.events.some(e=>e.evolutionId==='pocketsplint'&&e.unitId===ram.id));
 m.units[ram.id].root={untilOwnerTurn:999};m.units[patch.id].mark={sourceTeam:'N',expiresAfterSourceTurn:999};const id=addHand(m,'sig_patch_up');m=E.apply(m,{type:'play',cardId:id,actorId:patch.id,targetId:ram.id});assert.equal(m.units[ram.id].root,null);assert.ok(m.units[patch.id].mark);
 // A rival crew KO is deliberately not rubble. Destroy the actual rival structure after resetting its initial life.
 let k=E.createMatch({...opts,progression:snap});const southRam=k.units['S:ram'];const before=southRam.shield,spot=E.cells(k).find(p=>E.dist(p,southRam.position)===1&&E.free(k,p));const enemy=k.units['N:ram'];enemy.position=spot;enemy.health=1;
 const ko=E.apply(k,{type:'basic',action:'jab',actorId:southRam.id,targetId:enemy.id});assert.equal(ko.units[southRam.id].shield,before);
 enemy.position=E.cells(k).find(p=>E.dist(p,southRam.position)>2&&E.free(k,p));const bid=Object.keys(k.cardInstances).find(id=>k.cardInstances[id].owner==='N'&&k.cardInstances[id].definitionId==='build_relay_pylon');
 for(const a of ['drawPile','hand','discardPile'])k.players.N[a]=k.players.N[a].filter(id=>id!==bid);k.buildings['N:fixture']={id:'N:fixture',isBuilding:true,characterId:'relay_pylon',kind:'pylon',position:spot,team:'N',health:1,shield:0,readyAtOwnerTurn:20,cardId:bid};
 const win=E.apply(k,{type:'basic',action:'jab',actorId:southRam.id,targetId:'N:fixture'});assert.deepEqual(win.events.filter(e=>e.evolutionId==='rubbleguard').map(e=>e.unitId),[southRam.id]);assert.equal(win.units[southRam.id].shield,before+1);E.invariants(win);
});
test('all eight Patch routes isolate choices; nominations, post-Move priorities and Night Shift trade the actual Mender heal, not extra healing',()=>{
 const mk=(k,hook,params)=>({id:'patch.'+k,name:k,summary:k,hook,...(params?{params}:{})});
 const groups=[
  [mk('1.a','patch.fieldMedic'),mk('1.b','battle.reaction',{after:'menderHeal',target:'recipient',action:'shield',amount:1,limit:'ownerTurn'})],
  [mk('2.a','patch.menderTriageTarget'),mk('2.b','patch.reserveMenderOnMove')],
  [mk('3.a','patch.longLead'),mk('3.b','patch.nightShift')]];
 const conf=compileCatalog({...cfg,allowedHooks:new Set([...hooks,...groups.flat().map(e=>e.hook)]),rows:rows.map(r=>r.id==='patch'?{...r,evolutions:[],milestones:groups.map((choices,i)=>({id:'gate.'+i,level:[3,8,15][i],choices}))}:r)});
 const setup=(bits)=>{const profile=newCollection(conf,{starters:['patch','ram','build_relay_pylon','cmd_dash']});profile.items.patch.level=15;profile.items.patch.unlockedEvolutions=groups.map((g,i)=>g[(bits>>i)&1].id);
  const snap=composeMatch(conf,{kind:'solo',south:deck,north:deck,profiles:{S:profile},allOwned:true}),m=E.createMatch({...opts,progression:snap});
  const a=m.units['S:patch'],v=m.units['S:ram'],w=m.units['S:zip'];const by=(u,n)=>E.cells(m).filter(q=>E.dist(q,u.position)===n&&E.free(m,q));
  a.position=E.cells(m).filter(q=>E.free(m,q)).sort((x,y)=>E.dist(x,{q:0,r:0})-E.dist(y,{q:0,r:0}))[0];v.position=by(a,1)[0];w.position=by(a,1)[0];v.health=1;w.health=Math.max(1,E.unitMaxHealth(w)-1);
  return {m,a,v,w,by};};
 for(let bits=0;bits<8;bits++){const {m,a,v,w}=setup(bits);assert.equal(a.training.evolutions.length,3);assert.deepEqual(a.training.evolutions,groups.map((g,i)=>g[(bits>>i)&1].id));const end={type:'end'};
  // A normal turn without additional commands always applies Mender only once; L3 determines socket vs shield.
  const next=E.apply(E.apply(m,end),end);assert.ok(next.units[v.id].health>1);assert.equal(next.units[w.id].health,w.health);
  assert.equal(!!next.units[a.id].menderSocket,!(bits&1)||!(bits&4));assert.equal(next.units[v.id].shield>v.shield,!!(bits&1));
  const nominate={type:'nominateMender',actorId:a.id,targetId:w.id};
  if(!(bits&2)){assert.ok(E.legalActions(m,{mode:'nominateMender'}).some(c=>c.targetId===w.id));const picked=E.apply(m,nominate);
   assert.throws(()=>E.apply(picked,{...nominate,targetId:v.id}));assert.equal(E.apply(E.apply(picked,end),end).units[v.id].health,1);
   // If a nominee becomes ineligible, choose another eligible actual patient, do not heal the old tile.
   picked.units[w.id].health=E.unitMaxHealth(w);assert.ok(E.apply(E.apply(picked,end),end).units[v.id].health>1);
  }else{assert.throws(()=>E.apply(m,nominate));const moves=E.legalActions(m,{mode:'step',actorId:a.id}),chosen=moves.find(x=>x.menderPatientId===w.id);assert.ok(chosen);
   const after=E.apply(m,chosen);assert.equal(after.units[a.id].menderNominee,w.id);assert.ok(E.apply(E.apply(after,end),end).units[w.id].health>w.health);}
  if(bits&4){const bank=E.apply(m,{type:'end',bankMender:true});assert.ok(bank.units[a.id].nightShift&&!bank.units[a.id].nightShift.used);
   const misses=E.apply(bank,end);assert.equal(misses.units[v.id].health,1);assert.equal(misses.units[a.id].nightShift,undefined);
   const bad=structuredClone(bank);const rival=bad.units['N:ram'];rival.position=E.cells(bad).find(p=>E.dist(p,bad.units[v.id].position)===1&&E.free(bad,p));bad.units[v.id].health=E.unitMaxHealth(v);const attack={type:'basic',action:'jab',actorId:rival.id,targetId:v.id};
   const resolved=E.apply(bad,attack),base=structuredClone(bad);delete base.units[a.id].nightShift;const ordinary=E.apply(base,attack);assert.ok(resolved.units[v.id].health>ordinary.units[v.id].health);assert.equal(resolved.units[a.id].nightShift.used,true);
   assert.deepEqual(resolved,E.apply(JSON.parse(JSON.stringify(bad)),attack));const exhausted=E.apply(resolved,end);assert.equal(exhausted.units[w.id].health,w.health);assert.equal(exhausted.units[a.id].nightShift,undefined);
   // Lethal and purely shield-absorbed hits are not healed.
   for(const [health,shield] of [[1,0],[3,3]]){const sim=structuredClone(bad);sim.units[v.id].health=health;sim.units[v.id].shield=shield;const post=E.apply(sim,attack);assert.equal(post.units[a.id].nightShift.used,false);}
  }else assert.throws(()=>E.apply(m,{type:'end',bankMender:true}));E.invariants(next);}
 // Pocket Splint + Long Lead gets only one root wrench, and never a third hop.
 const {m,a,v,w}=setup(1);let x=E.apply(E.apply(m,{type:'end'}),{type:'end'});assert.equal(x.units[a.id].longLeadFallbackSpent,true);
 const cast=(s,from,to)=>{const id=addHand(s,'sig_patch_up');return E.apply(s,{type:'play',cardId:id,actorId:a.id,targetId:to,medicalOriginId:from});};
 x=cast(x,v.id,w.id);assert.equal(x.units[a.id].menderSocket.depth,1);assert.equal(x.units[a.id].menderSocket.patient,w.id);assert.ok(v.id!==w.id);
 x.units[v.id].health=1;x.players.S.energy=5;x=cast(x,w.id,v.id);assert.equal(x.units[a.id].menderSocket,undefined);
 x.units[v.id].health=1;x=E.apply(E.apply(x,{type:'end'}),{type:'end'});assert.equal(x.units[a.id].menderSocket,undefined);E.invariants(x);
});
test('combat evidence rejects no-op choices, unreviewed text or facts, stale evidence, and log-only assertions',async()=>{
 const {verifyProgressionCases}=await import('../tools/verify-progression-cases.mjs');const {hasCombatReceipt}=await import('../dist/progression/evidence.js');
 const first={id:'patch.1.b',hook:'battle.reaction',name:'Pocket Splint',summary:'Patients actually healed by Mender also receive one shield.',params:{after:'menderHeal',target:'recipient',action:'shield',amount:1,limit:'ownerTurn'}};
 const group={id:'patch.1',level:3,choices:[first]},row={id:'patch',kind:'crew',grows:[],milestones:[group]};
 const base=()=>{const s=E.createMatch(opts),a=s.units['S:patch'],v=s.units['S:ram'];v.position=E.cells(s).find(p=>E.dist(a.position,p)===1&&E.free(s,p));v.health=1;return s;};
 const end={type:'end'},probe={pool:'units',id:'S:ram',field:'shield'},f={id:first.id,create(on){const s=base();if(on){s.collectionRules={rulesId:rules.id,cap:15,kind:'solo',version:E.COLLECTION_RULES_PROTOCOL};s.units['S:patch'].training={level:3,stats:{},hooks:{'battle.reaction':[{id:first.id,...first.params}]},evolutions:[first.id]};}return s;},positive:{commands:[end,end],probes:[probe],active:[1],control:[0]},negative:{commands:[end],probes:[probe],active:[0],control:[0]}};
 const opt={engine:E,rows:[row],rulesId:rules.id,cases:[f]},evd=verifyProgressionCases(opt);assert.equal(hasCombatReceipt(evd,row,group,first,rules.id,E.COLLECTION_RULES_PROTOCOL),true);
 assert.equal(hasCombatReceipt(evd,row,group,{...first,params:{...first.params,amount:2}},rules.id,E.COLLECTION_RULES_PROTOCOL),false);
 assert.equal(hasCombatReceipt(evd,row,group,first,'v-new',E.COLLECTION_RULES_PROTOCOL),false);
 assert.throws(()=>verifyProgressionCases({...opt,cases:[]}));assert.throws(()=>verifyProgressionCases({...opt,cases:[{...f,create:()=>base()}]}));
 assert.throws(()=>verifyProgressionCases({...opt,cases:[{...f,positive:{...f.positive,probes:[{pool:'match',field:'events'}]}}]}));
});
test('converting a maxed common bundle yields one equivalent rare or legendary bundle, never six legendaries',async()=>{
 const {STAGING_RULES}=await import('../dist/progression/tuning.js');const cat=compileCatalog({...cfg,rules:STAGING_RULES});
 const add=(s,k,n)=>{s.pending.one={grantId:'one',choices:[{id:k,count:n}]};return applyCommand(cat,s,{type:'claim',grantId:'one',choiceId:k});};
 let s=newCollection(cat,{starters:['patch','ram','build_relay_pylon','cmd_dash']});s.items.patch.level=15;s=add(s,'patch',6);
 assert.equal(s.wildcards.robots,12);const v=viewItem(cat,s,'ram');assert.equal(v.wildcardsAvailable,6);assert.equal(v.wildcardUnitsPerCopy,2);
 // A maxed common card from a different faction cannot finance a robot (or vice versa).
 assert.equal(viewItem(cat,s,'cmd_dash').wildcardsAvailable,0);const fakeCfg={...cfg,rules:{...STAGING_RULES,wildcardUnit:{...STAGING_RULES.wildcardUnit,legendary:1}}};assert.throws(()=>compileCatalog(fakeCfg));
 let u=applyCommand(cat,s,{type:'upgrade',id:'ram',wildcards:2});assert.equal(u.wildcards.robots,8);
 assert.equal(u.wildcards.robots/STAGING_RULES.wildcardUnit.legendary,2/3);
});
test('Patch Up’s two evolution pairs conserve real healing, positional choices and spent charges across all eight loadouts',async()=>{
 const {CHOICE_BINDINGS}=await import('../dist/progression/implemented.js');const one=(id,hook,p={})=>({id,name:id,summary:id,hook,params:p});
 const cs=[[one('sig_patch_up.1.a','patch.triage'),one('sig_patch_up.1.b','battle.reaction',{after:'cast',target:'recipient',action:'cleanse',amount:1,limit:'command'})],
 ['a','b'].map(k=>one('sig_patch_up.2.'+k,CHOICE_BINDINGS['sig_patch_up.2.'+k].hook)),['a','b'].map(k=>one('sig_patch_up.3.'+k,CHOICE_BINDINGS['sig_patch_up.3.'+k].hook))];
 const cfg2=compileCatalog({...cfg,allowedHooks:new Set([...hooks,...cs.flat().map(e=>e.hook)]),rows:rows.map(r=>r.id==='sig_patch_up'?{...r,evolutions:[],milestones:cs.map((choices,i)=>({id:'dose.'+i,level:[3,8,15][i],choices}))}:r)});
 const fixture=(bits)=>{const s=newCollection(cfg2,{starters:['patch','ram','build_relay_pylon','cmd_dash']});s.items.sig_patch_up.level=15;s.items.sig_patch_up.unlockedEvolutions=cs.map((g,i)=>g[(bits>>i)&1].id);
 const tr=composeMatch(cfg2,{kind:'solo',south:deck,north:deck,profiles:{S:s},allOwned:true}),m=E.createMatch({...opts,progression:tr});
 const a=m.units['S:patch'],b=m.units['S:ram'],d=m.units['S:zip'],caster=m.units['N:ram'];a.position=p(0,0);b.position=p(0,2);d.position=p(-1,2);caster.position=p(1,1);b.health=1;d.health=1;
 m.players.S.energy=5;const hand=addHand(m,'sig_patch_up');return {m,a,b,d,caster,hand,basic:{type:'play',cardId:hand,actorId:a.id,targetId:b.id}};};
 for(let bits=0;bits<8;bits++){
  const {m,a,b,d,caster,hand,basic}=fixture(bits);let cmd;
  if(bits&2){cmd={...basic,pressureDressing:true};const got=E.apply(m,cmd),ordinary=E.apply(m,basic);assert.ok(got.units[b.id].pressureDressing);assert.ok(got.units[b.id].health<=ordinary.units[b.id].health);assert.equal(got.units[b.id].shield,ordinary.units[b.id].shield);const beforeHit=E.apply(got,{type:'end'});beforeHit.units[b.id].health=5;
   const strike={type:'basic',action:'jab',actorId:caster.id,targetId:b.id};const clean=structuredClone(beforeHit);delete clean.units[b.id].pressureDressing;assert.equal(E.apply(beforeHit,strike).units[b.id].health-E.apply(clean,strike).units[b.id].health,1);assert.equal(E.apply(beforeHit,strike).units[b.id].pressureDressing,undefined);
   assert.equal(E.apply(beforeHit,{type:'end'}).units[b.id].pressureDressing,undefined);assert.throws(()=>E.apply(m,{...basic,healSplit:{targetId:d.id,amount:1}}));
  }else{cmd={...basic,healSplit:{targetId:d.id,amount:2}};const got=E.apply(m,cmd);assert.equal(got.units[d.id].health,3);assert.equal(got.units[b.id].health,6);
   const shielded=structuredClone(m);shielded.units[b.id].health=E.unitMaxHealth(b)-1;shielded.units[d.id].health=E.unitMaxHealth(d)-1;const two=E.apply(shielded,cmd);assert.equal((two.units[b.id].shield-b.shield)+(two.units[d.id].shield-d.shield),1);
   assert.throws(()=>E.apply(m,{...basic,healSplit:{targetId:d.id,amount:99}}));assert.throws(()=>E.apply(m,{...basic,pressureDressing:true}));}
  assert.deepEqual(E.apply(m,cmd),E.apply(JSON.parse(JSON.stringify(m)),cmd));
  if(bits&4){const near=p(0,1);m.units[b.id].health=E.unitMaxHealth(b)-1;const evacuate={...basic,evacHex:near};assert.ok(E.legalActions(m,{cardId:hand}).some(c=>c.targetId===b.id&&c.evacHex));const got=E.apply(m,evacuate);assert.deepEqual(got.units[b.id].position,near);assert.equal(got.units[b.id].shield,b.shield);assert.equal(got.units[b.id].health,E.unitMaxHealth(b));m.units[b.id].root={untilOwnerTurn:99};assert.throws(()=>E.apply(m,evacuate));
  }else{a.position=p(0,1);b.position=p(1,2);d.position=p(-1,1);d.health=1;
   let turn=E.apply(E.apply(m,{type:'end'}),{type:'end'});assert.equal(turn.units[a.id].menderSocket.patient,d.id);turn.units[b.id].health=1;
   assert.throws(()=>E.apply(turn,{...basic,returnVisit:true}));const debt={...basic,medicalOriginId:d.id,returnVisit:true},reserved=E.apply(turn,debt);assert.ok(reserved.units[b.id].returnVisit);assert.equal(reserved.units[a.id].returnVisitSpent,true);
   const beforeHit=E.apply(reserved,{type:'end'});beforeHit.units[b.id].health=5;const strike={type:'basic',action:'jab',actorId:caster.id,targetId:b.id},control=structuredClone(beforeHit);delete control.units[b.id].returnVisit;const hit=E.apply(beforeHit,strike);assert.equal(hit.units[b.id].health-E.apply(control,strike).units[b.id].health,1);assert.equal(hit.units[b.id].returnVisit,undefined);assert.equal(E.apply(beforeHit,{type:'end'}).units[b.id].returnVisit,undefined);}
 }
});
test('independent levels: only the paired choice needs the counterpart’s own milestone; lower arena cap suspends without erasing it',async()=>{
 const {previewEffectiveBranches}=await import('../dist/progression/match.js');
 const mk=(k,i,side,req=[])=>({id:k+'.'+(i+1)+'.'+side,hook:'test.'+k+i+side,name:side,summary:k,requires:req});
 const row=(r,levels)=>({...r,evolutions:[],milestones:levels.map((lvl,i)=>({id:r.id+'.m'+i,level:lvl,choices:[mk(r.id,i,'a',r.id==='patch'&&i===0?[{id:'sig_patch_up',kind:'spell',atPeerMilestoneIndex:0,level:5}]:[]),mk(r.id,i,'b')]}))});
 const rr=rows.map(r=>r.id==='patch'?row(r,[3,8,15]):r.id==='sig_patch_up'?row(r,[5,10,15]):r),allows=new Set([...hooks,...rr.flatMap(r=>(r.milestones||[]).flatMap(m=>m.choices.map(c=>c.hook)))]),cc=compileCatalog({...cfg,rows:rr,allowedHooks:allows});
 let s=newCollection(cc,{starters:['patch','ram','build_relay_pylon','cmd_dash']});s.items.patch.level=3;s.items.sig_patch_up.level=4;s.items.patch.copies=100;
 assert.throws(()=>applyCommand(cc,s,{type:'evolve',id:'patch',evolutionId:'patch.1.a'}));assert.ok(viewItem(cc,s,'patch').milestones[0].choices[1].ready);
 // Neither numerical upgrade nor the independently trained alternative depends on the partner.
 s=applyCommand(cc,s,{type:'upgrade',id:'patch'});s=applyCommand(cc,s,{type:'evolve',id:'patch',evolutionId:'patch.1.b'});s.items.sig_patch_up.level=5;s=applyCommand(cc,s,{type:'evolve',id:'patch',evolutionId:'patch.1.a'});const saved=JSON.stringify(s);
 for(const cap of [4,5]){const m=composeMatch(cc,{kind:'ranked',arenaId:'x',arenaCaps:{x:cap},south:deck,north:deck,profiles:{S:s,N:s},allOwned:true});assert.equal(m.teams.S.patch.evolutions.includes('patch.1.a'),cap===5);
  const q=previewEffectiveBranches(cc,'patch',{profile:s,cap}).milestones[0].options[0];assert.ok(q.selected);assert.equal(q.eligible,cap===5);assert.equal(q.requires[0].effectiveLevel,cap);assert.equal(q.requires[0].ownedLevel,5);}
 assert.equal(JSON.stringify(s),saved);const broken=structuredClone(rr);broken.find(r=>r.id==='patch').milestones[0].choices[0].requires[0].level=3;assert.throws(()=>compileCatalog({...cfg,rows:broken,allowedHooks:allows}));
});
test('Dash’s eight routes spend printed steps, expose the right legal helpers, and never duplicate a shield token or a spare travel hex',async()=>{
 const {CHOICE_BINDINGS}=await import('../dist/progression/implemented.js');
 const fixture=(bits)=>{const ids=[0,1,2].map((_,i)=>'cmd_dash.'+(i+1)+'.'+((bits>>i)&1?'b':'a'));
 const step={level:15,evolutions:ids,hooks:Object.fromEntries(ids.map(id=>[CHOICE_BINDINGS[id].hook,true])),stats:{}};
 const s=E.createMatch({...opts,progression:{version:1,teams:{S:{cmd_dash:step},N:{}},kind:'solo',cap:15,rulesId:'dash-test'}}),a=s.units['S:ram'],v=s.units['S:patch'],w=s.units['S:zip'];
 a.position=p(0,0);v.position=p(0,1);w.position=p(-1,1);a.mark={sourceTeam:'N',expiresAfterSourceTurn:9};s.players.S.energy=5;
 const cast={type:'play',actorId:a.id,cardId:addHand(s,'cmd_dash')};return{s,a,v,w,cast};};
 for(let bits=0;bits<8;bits++){const {s,a,v,w,cast}=fixture(bits);
  const crossed={...cast,path:[p(0,1),p(0,2)]};if(!(bits&1)){assert.deepEqual(E.apply(s,crossed).units[a.id].position,p(0,2));assert.throws(()=>E.apply(s,{...cast,path:[p(0,1)]}));}else{assert.throws(()=>E.apply(s,crossed));}
  const short={...cast,path:[p(1,0)]},drop={...short,dash:{dropShield:true}};
  if(bits&1){const placed=E.apply(s,drop);assert.deepEqual(placed.dashTokens.map(t=>t.hex),[p(0,0)]);const take={type:'basic',action:'step',actorId:v.id,path:[p(0,0)]};const claim=E.apply(placed,take);assert.equal(claim.dashTokens.length,0);assert.equal(claim.units[v.id].shield,v.shield+1);assert.equal(E.apply(placed,{type:'end'}).dashTokens,undefined);}
  else assert.throws(()=>E.apply(s,drop));
  if(bits&2){const shed=E.apply(s,{...short,dash:{clearMark:true}});assert.equal(shed.units[a.id].mark,null);assert.throws(()=>E.apply(s,{...cast,path:[p(1,0),p(1,1),p(0,2)],dash:{clearMark:true}}));}
  else assert.throws(()=>E.apply(s,{...short,dash:{clearMark:true}}));
  const share=(from,unitId,hex)=>({...short,dash:{allyStep:{from,unitId,hex}}}),variant=bits&4?share('vacated',v.id,a.position):share('departure',w.id,p(-1,0));
  const joined=E.apply(s,variant);assert.deepEqual(joined.units[variant.dash.allyStep.unitId].position,variant.dash.allyStep.hex);assert.deepEqual(joined,E.apply(JSON.parse(JSON.stringify(s)),variant));E.invariants(joined);
  if(!(bits&2))assert.deepEqual(E.apply(s,share('arrival',v.id,p(1,1))).units[v.id].position,p(1,1));
  const actions=E.legalActions(s,{cardId:cast.cardId,actorId:a.id});assert.ok(actions.some(x=>x.dash?.allyStep?.from===variant.dash.allyStep.from));
  assert.throws(()=>E.apply(s,{...variant,dash:{...variant.dash,dropShield:true,clearMark:true}}),'cannot spend one spare move three times');
 }
});
test('Ram clearing an adjacent enemy building can occupy only that newly vacated tile; no free move on ordinary jab or root',()=>{
 const training={level:3,hooks:{'ram.rubbleAdvance':true},stats:{},evolutions:['ram.1.a']},tr={version:1,rulesId:'ram',kind:'solo',cap:15,teams:{S:{ram:training},N:{}}},s=E.createMatch({...opts,progression:tr}),ram=s.units['S:ram'];
 const tile=E.cells(s).find(q=>E.free(s,q)&&E.dist(q,ram.position)===1);const id=Object.keys(s.cardInstances).find(k=>s.cardInstances[k].owner==='N'&&s.cardInstances[k].definitionId==='build_relay_pylon');for(const k of ['drawPile','hand','discardPile'])s.players.N[k]=s.players.N[k].filter(x=>x!==id);
 const b=s.buildings['N:test']={id:'N:test',characterId:'relay_pylon',team:'N',position:tile,health:1,shield:0,spores:0,kind:'pylon',isBuilding:true,cardId:id,readyAtOwnerTurn:9};
 const jab={type:'basic',action:'jab',actorId:ram.id,targetId:b.id},take={...jab,rubbleAdvance:true};
 assert.deepEqual(E.apply(s,take).units[ram.id].position,tile);assert.deepEqual(E.apply(s,jab).units[ram.id].position,ram.position);assert.ok(E.legalActions(s,{mode:'jab',actorId:ram.id}).some(x=>x.rubbleAdvance));
 ram.root={untilOwnerTurn:9};assert.throws(()=>E.apply(s,take));delete ram.root;ram.training={...ram.training,stats:{basicAttack:1}};s.buildings[b.id].health=E.unitMaxHealth(b);assert.throws(()=>E.apply(s,take));E.invariants(E.apply(s,jab));
});
