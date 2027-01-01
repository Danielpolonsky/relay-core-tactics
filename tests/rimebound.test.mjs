import legacyFixture from './legacy-content.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as E from '../dist/engine.js';
import {chooseAction,evaluate} from '../dist/bot.js';

const C=structuredClone(legacyFixture);E.configure(C);
const p=(q,r)=>({q,r});
const frost=C.characters.filter(u=>u.faction==='frost');
const common=['cmd_dash','cmd_dash','cmd_guard','cmd_guard','cmd_strike','cmd_strike','cmd_cleanse','cmd_swap'];
const deck=characters=>E.completeDeck({characters,commonCards:common});
function fixture(chars=['flurry','sleet','icicle'],{north=['hook','coil','patch'],objective='heist'}={}){
 const s=E.createMatch({objective,south:deck(chars),north:deck(north),mode:'local',seed:38172});
 s.globalTurn=5;s.players.S.turnsStarted=3;s.players.N.turnsStarted=2;s.players.S.energy=6;
 if(objective==='heist')s.core={mode:'ground',position:p(3,0)};
 const southSpots=[p(0,0),p(0,1),p(-1,1),p(1,1)],northSpots=[p(1,0),p(1,-1),p(0,-2),p(2,-2)];
 chars.forEach((id,i)=>Object.assign(s.units['S:'+id],{position:southSpots[i],shield:0}));north.forEach((id,i)=>Object.assign(s.units['N:'+id],{position:northSpots[i],shield:0}));
 s.events=[];s.history=[];E.invariants(s);return s;
}
function addCard(s,definitionId){const id='frost-test:'+Object.keys(s.cardInstances).length;s.cardInstances[id]={definitionId,owner:s.activeTeam};s.players[s.activeTeam].hand.push(id);return id;}
function play(s,definitionId,actorId,args={}){return E.apply(s,{type:'play',cardId:addCard(s,definitionId),mode:'printed',actorId,...args});}
const end=s=>E.apply(s,{type:'end'});
const jab=(s,actorId,targetId)=>E.apply(s,{type:'basic',action:'jab',actorId,targetId});
const freeze=(s,id)=>Object.assign(s.units[id],{chill:0,frozen:{untilOwnerTurn:s.players[s.units[id].team].turnsStarted+1},warm:null});
const coldUnit=(s,id,n=1)=>Object.assign(s.units[id],{chill:n,frozen:null,warm:null});
const damage=n=>n.events.find(e=>e.type==='damage')?.amount;

test('Rimebound has 25 crew, 45 owned/shared spells and seven valid 14-card presets including both starters',()=>{
 assert.equal(frost.length,25);assert.equal(C.cards.filter(d=>d.faction==='frost').length,45);
 assert.equal(C.cards.filter(d=>d.faction==='frost'&&d.kind==='common').length,20);
 assert.equal(new Set(C.cards.map(d=>d.id)).size,C.cards.length);
 for(const u of frost){assert.equal(u.signatureCardIds.length,1);for(const id of u.signatureCardIds){assert.equal(E.CA[id].actor,u.id);assert.equal(E.CA[id].faction,'frost');}}
 const presets=[...C.presets,...C.assaultPresets].filter(d=>d.faction==='frost');assert.equal(presets.length,7);
 assert.ok(presets.find(d=>d.id==='assault_frost_easy').characters.includes('snowcap'));
 assert.ok(presets.find(d=>d.id==='assault_frost_hail').characters.includes('hail'));
 for(const d of presets){const objective=d.objective||'heist';E.validateDeck(d,{size:objective==='assault'?4:3});const s=E.createMatch({south:d,north:d,objective});E.invariants(s);assert.equal(s.players.S.hand.length,5);assert.equal(E.personalCards(d).length+d.commonCards.length,14);assert.equal(E.general(s,'S')?.characterId,objective==='assault'?'wintermere':undefined);}
});

test('Three Chill becomes Frozen without mutating its input; repeated cold cannot extend it',()=>{
 let s=fixture();const target='N:hook';s=play(s,'fac_rime_flashfreeze','S:sleet',{targetId:target});assert.equal(s.units[target].chill,2);assert.equal(E.frozen(s,s.units[target]),false);
 const cardId=addCard(s,'fac_rime_frostbite'),before=structuredClone(s);const n=E.apply(s,{type:'play',cardId,actorId:'S:sleet',targetId:target});
 assert.deepEqual(s,before);assert.equal(n.units[target].chill,0);assert.ok(E.frozen(n,n.units[target]));assert.deepEqual(n.units[target].frozen,{untilOwnerTurn:3});assert.ok(n.events.some(e=>e.type==='freeze'));
 const blocked=addCard(n,'fac_rime_frostbite'),unchanged=structuredClone(n);assert.throws(()=>E.apply(n,{type:'play',cardId:blocked,actorId:'S:flurry',targetId:target}),/Warm|Frozen/);assert.deepEqual(n,unchanged);
});

test('Frozen lasts the whole next own turn, then Thaws with Warm for one further own turn',()=>{
 let s=fixture();s=play(s,'fac_rime_flashfreeze','S:sleet',{targetId:'N:hook'});s=play(s,'fac_rime_frostbite','S:flurry',{targetId:'N:hook'});
 s=end(s);assert.equal(s.activeTeam,'N');assert.equal(s.players.N.turnsStarted,3);assert.ok(E.frozen(s,s.units['N:hook']));
 s=end(s);assert.equal(E.frozen(s,s.units['N:hook']),false);assert.deepEqual(s.units['N:hook'].warm,{untilOwnerTurn:4});
 assert.throws(()=>play(s,'fac_rime_frostbite','S:sleet',{targetId:'N:hook'}),/Warm/);
 s=end(s);assert.equal(s.players.N.turnsStarted,4);assert.ok(E.warmed(s,s.units['N:hook']));s=end(s);assert.equal(E.warmed(s,s.units['N:hook']),false);
 s=play(s,'fac_rime_frostbite','S:sleet',{targetId:'N:hook'});assert.equal(s.units['N:hook'].chill,1);
});

test('Chill decays only at its owner turn end, one stack at a time',()=>{
 let s=fixture();coldUnit(s,'N:hook',2);s=end(s);assert.equal(s.units['N:hook'].chill,2);s=end(s);assert.equal(s.units['N:hook'].chill,1);s=end(s);assert.equal(s.units['N:hook'].chill,1);s=end(s);assert.equal(s.units['N:hook'].chill,0);assert.equal(E.warmed(s,s.units['N:hook']),false);
});

test('Only health damage breaks Frozen; fully absorbed shield damage preserves it',()=>{
 let s=fixture();freeze(s,'N:hook');s.units['N:hook'].shield=2;const hp=s.units['N:hook'].health;s=jab(s,'S:flurry','N:hook');assert.equal(s.units['N:hook'].health,hp);assert.ok(E.frozen(s,s.units['N:hook']));assert.equal(s.units['N:hook'].shield,1);
 s=fixture();freeze(s,'N:hook');const hp2=s.units['N:hook'].health;s=jab(s,'S:flurry','N:hook');assert.equal(s.units['N:hook'].health,hp2-1);assert.equal(E.frozen(s,s.units['N:hook']),false);assert.ok(E.warmed(s,s.units['N:hook']));assert.equal(s.units['N:hook'].chill,0,'Frost Touch cannot immediately refreeze the freed target');
});

test('Frozen blocks Move, Jab, passing, movement spells and other crew spells',()=>{
 const s=fixture();freeze(s,'S:flurry');s.core={mode:'carried',carrierId:'S:flurry'};
 const dash=addCard(s,'cmd_dash'),guard=addCard(s,'cmd_guard'),before=structuredClone(s);
 for(const command of [{type:'basic',action:'step',actorId:'S:flurry',path:[p(-1,0)]},{type:'basic',action:'jab',actorId:'S:flurry',targetId:'N:hook'},{type:'basic',action:'handoff',actorId:'S:flurry',targetId:'S:sleet'},{type:'play',cardId:dash,actorId:'S:flurry',path:[p(-1,0)]},{type:'play',cardId:guard,actorId:'S:flurry'}]){assert.throws(()=>E.apply(s,command),/Frozen/);assert.deepEqual(s,before);}
 assert.deepEqual(E.paths(s,s.units['S:flurry'],3),[]);assert.deepEqual(E.legalActions(s,{mode:'jab',actorId:'S:flurry'}),[]);assert.deepEqual(E.legalActions(s,{mode:'printed',cardId:guard,actorId:'S:flurry'}),[]);
});

test('Universal Thaw works without a caster even when every friendly crew is Frozen',()=>{
 let s=fixture();for(const id of s.players.S.characterIds)freeze(s,'S:'+id);const energy=s.players.S.energy,hand=[...s.players.S.hand];
 const commands=E.legalActions(s,{mode:'thaw'});assert.equal(commands.length,3);assert.ok(commands.every(a=>a.type==='thaw'&&!a.actorId));
 s=E.apply(s,{type:'thaw',targetId:'S:flurry'});assert.equal(s.players.S.energy,energy-1);assert.deepEqual(s.players.S.hand,hand);assert.equal(E.frozen(s,s.units['S:flurry']),false);assert.ok(E.warmed(s,s.units['S:flurry']));assert.ok(E.frozen(s,s.units['S:sleet']));
 s=E.apply(s,{type:'basic',action:'step',actorId:'S:flurry',path:[p(-1,0)]});assert.deepEqual(s.units['S:flurry'].position,p(-1,0));
 const before=structuredClone(s);assert.throws(()=>E.apply(s,{type:'thaw',targetId:'N:hook'}),/friendly/);assert.deepEqual(s,before);s.players.S.energy=0;assert.throws(()=>E.apply(s,{type:'thaw',targetId:'S:sleet'}),/energy/);
});

test('Purge removes cold and other statuses, grants Warm and its cleansing shield bonus',()=>{
 let s=fixture();freeze(s,'S:flurry');Object.assign(s.units['S:flurry'],{mark:{sourceTeam:'N',expiresAfterSourceTurn:8},root:{untilOwnerTurn:8},spores:2});
 s=play(s,'cmd_cleanse','S:sleet',{targetId:'S:flurry'});const u=s.units['S:flurry'];assert.equal(u.frozen,null);assert.equal(u.chill,0);assert.equal(u.mark,null);assert.equal(u.root,null);assert.equal(u.spores,0);assert.ok(E.warmed(s,u));assert.equal(u.shield,2);
});

test('Hearthkeeper heals only on actual cold removal and Crystal Shell grants a thaw shield',()=>{
 let s=fixture(['snowcap','glaze','meltwick']);coldUnit(s,'S:glaze');s.units['S:glaze'].health=2;
 s=play(s,'fac_rime_shelter','S:snowcap',{targetId:'S:glaze'});assert.equal(s.units['S:glaze'].health,3);assert.equal(s.units['S:glaze'].shield,2);assert.ok(E.warmed(s,s.units['S:glaze']));
 s=play(s,'fac_rime_shelter','S:snowcap',{targetId:'S:glaze'});assert.equal(s.units['S:glaze'].health,3,'No passive healing when no cold was removed');assert.equal(s.units['S:glaze'].shield,3,'Only the printed shield remains');
});

test('Guiding Glow team cleanse Thaws and heals cold crew without healing the general',()=>{
 let s=fixture(['meltwick','glaze','snowcap','flurry'],{north:['hook','coil','patch','zip'],objective:'assault'});
 coldUnit(s,'S:glaze');freeze(s,'S:snowcap');s.units['S:glaze'].health=2;s.units['S:snowcap'].health=2;s.units['S:meltwick'].mark={sourceTeam:'N',expiresAfterSourceTurn:8};
 const g=E.general(s,'S');g.position=p(-1,3);g.health=8;
 s=play(s,'sig_meltwick_glow','S:meltwick');assert.equal(s.units['S:glaze'].health,3);assert.equal(s.units['S:snowcap'].health,3);assert.ok(E.warmed(s,s.units['S:glaze']));assert.ok(E.warmed(s,s.units['S:snowcap']));assert.equal(s.units['S:meltwick'].mark,null);assert.equal(E.general(s,'S').health,8);assert.equal(E.general(s,'S').shield,0);E.invariants(s);
});

test('Shatter consumes cold before damage, grants Warm, and uses the larger Frozen bonus',()=>{
 for(const [isFrozen,expected]of [[false,3],[true,4]]){let s=fixture();if(isFrozen)freeze(s,'N:hook');else coldUnit(s,'N:hook');const health=s.units['N:hook'].health;s=play(s,'fac_rime_shatter','S:icicle',{targetId:'N:hook'});assert.equal(health-s.units['N:hook'].health,expected);assert.equal(s.units['N:hook'].chill,0);assert.equal(s.units['N:hook'].frozen,null);assert.ok(E.warmed(s,s.units['N:hook']));assert.deepEqual(s.events.filter(e=>['thaw','damage','shatter'].includes(e.type)&&!(e.type==='damage'&&e.unitId.startsWith('S:'))).map(e=>e.type),['thaw','damage','shatter']);}
 const s=fixture(),cardId=addCard(s,'fac_rime_shatter'),before=structuredClone(s);assert.throws(()=>E.apply(s,{type:'play',cardId,actorId:'S:icicle',targetId:'N:hook'}),/Shatter needs/);assert.deepEqual(s,before);
});

test('Icebreaker adds one basic damage against cold; Glass Cut checks Frozen before health damage Thaws',()=>{
 let s=fixture();s.units['S:flurry'].position=p(-1,0);s.units['S:icicle'].position=p(0,0);coldUnit(s,'N:hook');s=jab(s,'S:icicle','N:hook');assert.equal(damage(s),3);
 s=fixture();s.units['S:flurry'].position=p(-1,0);s.units['S:icicle'].position=p(0,0);freeze(s,'N:hook');s=play(s,'sig_icicle_cut','S:icicle',{targetId:'N:hook'});assert.equal(damage(s),3);assert.equal(s.units['N:hook'].frozen,null);assert.ok(E.warmed(s,s.units['N:hook']));
});

test('Frost Touch is limited to one successful basic hit per own turn, including readied Jabs',()=>{
 let s=fixture();s=jab(s,'S:flurry','N:hook');assert.equal(s.units['N:hook'].chill,1);
 s.units['S:flurry'].basicJabTurn=null;s=jab(s,'S:flurry','N:hook');assert.equal(s.units['N:hook'].chill,1,'Readying Jab does not reset Frost Touch');
 s=end(end(s));assert.equal(s.units['N:hook'].chill,0);s=jab(s,'S:flurry','N:hook');assert.equal(s.units['N:hook'].chill,1);
});

test('Frost Touch does not trigger on a hit fully stopped by armor',()=>{
 let s=fixture(['flurry','sleet','icicle'],{north:['rimeguard','flurry','sleet']});s=jab(s,'S:flurry','N:rimeguard');assert.equal(damage(s),0);assert.equal(s.units['N:rimeguard'].chill||0,0);assert.notEqual(s.units['S:flurry'].passiveUsedTurn,s.globalTurn);
});

test('Cold respects crate sight; area Chill skips friends, immune and Warm targets',()=>{
 let s=fixture();s.units['S:sleet'].position=p(-1,0);s.units['N:hook'].position=p(-3,0);const cardId=addCard(s,'fac_rime_frostbite'),before=structuredClone(s);assert.throws(()=>E.apply(s,{type:'play',cardId,actorId:'S:sleet',targetId:'N:hook'}),/crate/);assert.deepEqual(s,before);
 s=fixture();s=play(s,'fac_rime_snowdrift','S:sleet');assert.equal(s.units['N:hook'].chill,1);assert.equal(s.units['N:coil'].chill,1);assert.equal(s.units['N:patch'].chill||0,0);assert.ok(E.alive(s,'S').every(u=>!u.chill));
 s.units['N:hook'].warm={untilOwnerTurn:3};s.units['N:hook'].chill=0;freeze(s,'N:coil');assert.throws(()=>play(s,'fac_rime_snowdrift','S:sleet'),/No crew/);
});

test('A lethal area hit or empty arrival does not roll back a completed movement/damage combo',()=>{
 let s=fixture(['hail','sleet','flurry']);for(const u of E.alive(s,'N'))u.health=1;const energy=s.players.S.energy;s=play(s,'sig_hail_storm','S:hail');assert.equal(s.players.S.energy,energy-2);assert.equal(E.alive(s,'N').length,0);assert.equal(s.events.filter(e=>e.type==='ko').length,3);E.invariants(s);
 s=fixture();s=play(s,'sig_flurry_pounce','S:flurry',{path:[p(-1,0)]});assert.deepEqual(s.units['S:flurry'].position,p(-1,0));assert.equal(s.players.S.energy,4);assert.ok(E.alive(s,'N').every(u=>!u.chill));E.invariants(s);
});

test('Generals and buildings resist cold while damage riders still work',()=>{
 let s=fixture(['flurry','sleet','icicle','glaze'],{north:['hook','coil','patch','volt'],objective:'assault'});s.activeTeam='N';s.players.N.energy=6;s=play(s,'build_arc_turret','N:hook',{hex:p(0,-1)});s.activeTeam='S';s.players.S.energy=6;s.units['S:sleet'].position=p(1,-2);const building=E.structures(s,'N')[0],general=E.general(s,'N');
 for(const targetId of [building.id,general.id]){const id=addCard(s,'fac_rime_flashfreeze'),before=structuredClone(s);assert.throws(()=>E.apply(s,{type:'play',cardId:id,actorId:'S:sleet',targetId}),/crew unit/);assert.deepEqual(s,before);}
 s=play(s,'fac_rime_icebolt','S:sleet',{targetId:general.id});assert.equal(E.general(s,'N').health,10);assert.equal(E.general(s,'N').chill||0,0);assert.equal(E.general(s,'N').frozen||null,null);
 s=play(s,'fac_rime_icebolt','S:sleet',{targetId:building.id});assert.equal(E.structures(s,'N')[0].health,3);assert.equal(E.structures(s,'N')[0].chill||0,0);E.invariants(s);
});

test('Wintermere adds exactly two Chill once per turn and does not Freeze a clean target alone',()=>{
 let s=fixture(['flurry','sleet','icicle','glaze'],{north:['hook','coil','patch','volt'],objective:'assault'});s.units['N:hook'].position=p(-1,2);const actorId=E.general(s,'S').id,command={type:'general',actorId,targetId:'N:hook'};s=E.apply(s,command);assert.equal(s.units['N:hook'].chill,2);assert.equal(E.frozen(s,s.units['N:hook']),false);assert.equal(s.players.S.energy,4);assert.throws(()=>E.apply(s,command),/already used/);E.invariants(s);
});

test('Frozen targets may be displaced by an unfrozen ally without gaining voluntary actions',()=>{
 let s=fixture();freeze(s,'S:flurry');const a={...s.units['S:flurry'].position},b={...s.units['S:sleet'].position};s=play(s,'cmd_swap','S:sleet',{targetId:'S:flurry'});assert.deepEqual(s.units['S:flurry'].position,b);assert.deepEqual(s.units['S:sleet'].position,a);assert.ok(E.frozen(s,s.units['S:flurry']));assert.throws(()=>jab(s,'S:flurry','N:hook'),/Frozen/);E.invariants(s);
});

test('Snowrunner uses the existing two-hex basic movement and shield-piercing rule',()=>{
 let s=fixture(['drift','sleet','icicle']);s.units['N:hook'].position=p(-1,-2);s.units['N:hook'].shield=2;const health=s.units['N:hook'].health;
 s=E.apply(s,{type:'basic',action:'step',actorId:'S:drift',path:[p(0,-1),p(-1,-1)]});
 assert.equal(s.units['S:drift'].runningShotTurn,s.globalTurn);s=jab(s,'S:drift','N:hook');assert.equal(s.units['N:hook'].health,health-1);assert.equal(s.units['N:hook'].shield,2);assert.equal(s.units['S:drift'].runningShotTurn,null);E.invariants(s);
});

test('Frozen crew cannot repair buildings or use completed paired transport',()=>{
 let s=fixture(['patch','coil','volt']);s=play(s,'build_phase_gate','S:patch',{hexes:[p(-1,0),p(0,-1)]});s=end(end(s));const [entry,exit]=E.structures(s,'S');entry.health--;freeze(s,'S:patch');
 assert.throws(()=>E.apply(s,{type:'structure',action:'repair',actorId:'S:patch',buildingId:entry.id}),/Frozen/);
 assert.throws(()=>E.apply(s,{type:'travel',actorId:'S:patch',buildingId:entry.id,exitId:exit.id,hex:p(1,-2)}),/Frozen/);assert.deepEqual(E.legalActions(s,{mode:'repair',actorId:'S:patch',buildingId:entry.id}),[]);
});

test('Freezing an armed Heist carrier cancels extraction and prevents banking during its Frozen turn',()=>{
 let s=E.createMatch({south:deck(['patch','coil','zip']),north:deck(['flurry','sleet','icicle']),mode:'local'});s.activeTeam='N';s.globalTurn=2;s.players.N.turnsStarted=1;s.players.N.energy=6;s.units['S:zip'].position=p(-1,3);s.units['N:sleet'].position=p(0,1);s.units['S:patch'].position=p(-3,2);s.units['S:coil'].position=p(-2,2);s.core={mode:'carried',carrierId:'S:zip'};s.extraction={team:'S',carrierId:'S:zip',armedAtTurn:1};
 coldUnit(s,'S:zip',1);s=play(s,'fac_rime_flashfreeze','N:sleet',{targetId:'S:zip'});assert.equal(s.extraction,null);assert.ok(E.frozen(s,s.units['S:zip']));s=end(s);assert.equal(s.players.S.score,0);assert.ok(E.frozen(s,s.units['S:zip']));E.invariants(s);
 s.players.S.score=1;
 const expired=end(s);
 assert.equal(expired.extraction,null,'automatic thaw cannot retroactively arm extraction');
 assert.ok(!E.frozen(expired,expired.units['S:zip']));
 const waiting=end(expired);
 assert.equal(waiting.players.S.score,1);
 assert.equal(waiting.phase,'actions');
 const ready=end(E.apply(s,{type:'thaw',targetId:'S:zip'}));
 assert.equal(ready.extraction?.carrierId,'S:zip');
 assert.equal(end(ready).resultReason,'twoCores');
 const old=structuredClone(s);delete old.turnRulesVersion;
 assert.equal(end(end(old)).resultReason,'twoCores','replay pre-fix turns using their original timing');
});

test('Cold clears on knockout and cannot survive a crew respawn',()=>{
 let s=fixture();freeze(s,'N:hook');s.units['N:hook'].health=1;s=jab(s,'S:flurry','N:hook');assert.equal(s.units['N:hook'].position,null);assert.equal(s.units['N:hook'].chill,0);assert.equal(s.units['N:hook'].frozen,null);assert.equal(s.units['N:hook'].warm,null);
 for(let i=0;i<8;i++)s=end(s);assert.ok(s.units['N:hook'].position);assert.equal(s.units['N:hook'].health,E.CH.hook.maxHealth);assert.equal(s.units['N:hook'].chill,0);assert.equal(s.units['N:hook'].frozen,null);assert.equal(s.units['N:hook'].warm,null);E.invariants(s);
});

test('Every frost spell has a reachable real command in both modes and personal cards stay owner-locked',()=>{
 for(const objective of ['heist','assault']){const covered=new Set();for(const u of frost){const chars=[u.id,...frost.filter(v=>v.id!==u.id).slice(0,objective==='assault'?3:2).map(v=>v.id)],north=objective==='assault'?['hook','coil','patch','zip']:['hook','coil','patch'];const s=fixture(chars,{north,objective});
  for(const id of chars){s.units['S:'+id].health=Math.max(1,E.CH[id].maxHealth-2);coldUnit(s,'S:'+id);}
  coldUnit(s,'N:hook');freeze(s,'N:coil');
  for(const d of C.cards.filter(d=>d.faction==='frost'&&(d.actor===u.id||d.kind==='common'))){const cardId=addCard(s,d.id),actions=E.legalActions(s,{cardId,mode:'printed',actorId:'S:'+u.id});assert.ok(actions.length,d.id+' must be playable in '+objective);covered.add(d.id);for(const a of actions)E.invariants(E.apply(s,a));if(d.kind==='signature'){const other=chars.find(id=>id!==u.id);assert.equal(E.legalActions(s,{cardId,mode:'printed',actorId:'S:'+other}).length,0);}}
 }assert.equal(covered.size,45);}
});

test('Cold, damage, Thaw and turn transitions reproduce exactly through command replay',()=>{
 let s=fixture();const flash=addCard(s,'fac_rime_flashfreeze'),bite=addCard(s,'fac_rime_frostbite'),initial=structuredClone(s),commands=[{type:'play',cardId:flash,actorId:'S:sleet',targetId:'N:hook'},{type:'play',cardId:bite,actorId:'S:flurry',targetId:'N:hook'},{type:'end'},{type:'thaw',targetId:'N:hook'},{type:'end'},{type:'basic',action:'jab',actorId:'S:flurry',targetId:'N:hook'},{type:'end'},{type:'end'}];
 for(const a of commands){s=E.apply(s,a);E.invariants(s);}let replay=initial;for(const a of s.history)replay=E.apply(replay,a);assert.deepEqual(replay,s);
});

test('Easy bot spends energy to Thaw when all crew are Frozen even if natural expiry is this turn',()=>{
 const s=fixture();s.players.S.energy=2;for(const id of s.players.S.characterIds){freeze(s,'S:'+id);s.units['S:'+id].frozen.untilOwnerTurn=s.players.S.turnsStarted;}
 const before=structuredClone(s),a=chooseAction(s,{difficulty:'easy'});assert.equal(a.type,'thaw');assert.equal(s.units[a.targetId].team,'S');assert.ok(E.frozen(s,s.units[a.targetId]));assert.deepEqual(s,before);const n=E.apply(s,a);E.invariants(n);assert.equal(n.players.S.energy,1);assert.equal(E.frozen(n,n.units[a.targetId]),false);
});

test('Bot evaluations are finite and value Chilled and Frozen enemies above equally healthy Warm enemies',()=>{
 for(const objective of ['heist','assault']){const chars=objective==='assault'?['flurry','sleet','icicle','glaze']:['flurry','sleet','icicle'],north=objective==='assault'?['hook','coil','patch','zip']:['hook','coil','patch'];const warm=fixture(chars,{north,objective});warm.units['N:hook'].warm={untilOwnerTurn:3};const chilled=structuredClone(warm);coldUnit(chilled,'N:hook',2);const frozen=structuredClone(warm);freeze(frozen,'N:hook');const scores=[warm,chilled,frozen].map(s=>evaluate(s,'S'));assert.ok(scores.every(Number.isFinite));assert.ok(scores[1]>scores[0]);assert.ok(scores[2]>scores[1]);}
});

test('Standard bot uses a known Shatter to finish cold crew with private rival piles reordered',()=>{
 const s=fixture();s.players.S.energy=2;for(const u of E.alive(s,'S')){u.basicMoveTurn=s.globalTurn;u.basicJabTurn=s.globalTurn;}
 s.players.S.discardPile.push(...s.players.S.hand.splice(0));s.units['N:hook'].characterId='zip';const cardId=addCard(s,'fac_rime_shatter');coldUnit(s,'N:hook');s.units['N:hook'].health=3;s.players.N.hand.reverse();s.players.N.drawPile.reverse();
 const before=structuredClone(s),a=chooseAction(s,{difficulty:'standard'});assert.equal(a.type,'play');assert.equal(a.cardId,cardId);assert.equal(a.targetId,'N:hook');assert.equal(s.units[a.actorId].team,'S');assert.deepEqual(s,before);const n=E.apply(s,a);E.invariants(n);assert.equal(n.units['N:hook'].health,0);assert.ok(n.events.some(e=>e.type==='shatter'));
});
