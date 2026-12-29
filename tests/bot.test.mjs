import legacyFixture from './legacy-content.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as E from '../dist/engine.js';
import {chooseAction,createBot,createSearchState,DIFFICULTIES,difficultyProfile} from '../dist/bot.js';

const content=structuredClone(legacyFixture);
E.configure(content);
const deck=characters=>E.completeDeck({characters,commonCards:[]});
function tacticalPosition(){
 const s=E.createMatch({objective:'assault',south:deck(['zip','sentinel','coil','patch']),north:deck(['sentinel','rook','ram','volt'])});
 for(const u of E.alive(s))if(!u.isGeneral)Object.assign(u,{position:null,health:0,respawnAtOwnerTurn:99});
 for(const [id,q,r,health] of [['S:zip',0,-2,4],['S:sentinel',1,0,4],['N:sentinel',0,0,1]]){
  Object.assign(s.units[id],{position:{q,r},health,respawnAtOwnerTurn:null,basicMoveTurn:s.globalTurn});
 }
 for(const u of E.alive(s,'S')){u.basicMoveTurn=s.globalTurn;if(u.isGeneral)u.basicJabTurn=s.globalTurn;}
 Object.assign(E.general(s,'S'),{position:{q:0,r:3},health:2,shield:0});
 Object.assign(E.general(s,'N'),{position:{q:0,r:-3},health:12,shield:0});
 s.players.S.discardPile.push(...s.players.S.hand.splice(0));s.players.S.energy=1;
 E.invariants(s);return s;
}

test('Five distinct profiles preserve Standard saves and accept Normal as an alias',()=>{
 assert.deepEqual(DIFFICULTIES.map(d=>d.name),['Very Easy','Easy','Normal','Hard','Nightmare']);
 assert.equal(difficultyProfile('normal').id,'standard');
 assert.equal(difficultyProfile('standard').id,'standard');
 assert.equal(difficultyProfile('old-unknown-value').id,'standard');
 assert.ok(DIFFICULTIES.every(Object.isFrozen));
});

test('Normal and above prevent a move-and-Jab general defeat instead of taking greedy damage',()=>{
 const s=tacticalPosition(),greedy=chooseAction(s,{difficulty:'easy'});
 assert.equal(greedy.targetId,E.general(s,'N').id);
 let punished=E.apply(E.apply(s,greedy),{type:'end'});
 punished=E.apply(punished,{type:'basic',action:'step',actorId:'N:sentinel',path:[{q:0,r:1}]});
 punished=E.apply(punished,{type:'basic',action:'jab',actorId:'N:sentinel',targetId:E.general(s,'S').id});
 assert.equal(punished.winner,'N');
 for(const difficulty of ['standard','hard','nightmare']){
  const a=chooseAction(s,{difficulty});assert.equal(a.targetId,'N:sentinel',difficulty);
  const n=E.apply(s,a);assert.equal(n.units['N:sentinel'].health,0);E.invariants(n);
 }
});

test('All levels take an immediate general defeat with no deliberate mistakes above Very Easy',()=>{
 const s=tacticalPosition();E.general(s,'N').health=1;
 for(const {id:difficulty} of DIFFICULTIES){
  const a=chooseAction(s,{difficulty}),n=E.apply(s,a);assert.equal(n.winner,'S',difficulty);E.invariants(n);
 }
});

test('Normal and above find a movement setup followed by the winning Jab',()=>{
 const s=tacticalPosition();s.players.S.energy=2;E.general(s,'N').health=1;
 s.units['S:zip'].position={q:0,r:-1};s.units['S:zip'].basicMoveTurn=null;
 for(const difficulty of ['standard','hard','nightmare']){
  let n=s;
  for(let i=0;i<2&&n.phase!=='ended';i++)n=E.apply(n,chooseAction(n,{difficulty}));
  assert.equal(n.winner,'S',difficulty);E.invariants(n);
 }
});

test('Search cannot inspect enemy private definitions, hand assignment, draw order, RNG or history',()=>{
 const s=tacticalPosition(),altered=structuredClone(s),p=altered.players.N;
 const hidden=[...p.hand,...p.drawPile].reverse();
 p.hand=hidden.slice(0,p.hand.length);p.drawPile=hidden.slice(p.hand.length);
 for(const id of hidden)altered.cardInstances[id].definitionId='fac_rime_shatter';
 altered.players.S.drawPile.reverse();altered.rngByTeam={S:42,N:9};
 altered.history=[{type:'play',cardId:'secret',privateHint:'must not affect search'}];
 altered.events=[{type:'draw',privateHint:'must not affect search'}];
 for(let sample=0;sample<3;sample++)assert.deepEqual(createSearchState(altered,sample),createSearchState(s,sample));
 for(const {id:difficulty} of DIFFICULTIES)assert.deepEqual(chooseAction(altered,{difficulty}),chooseAction(s,{difficulty}),difficulty);
});

test('Sampling creates legal faction decks, preserves revealed cards and varies possible hands',()=>{
 for(const objective of ['assault','heist']){
  const presets=objective==='assault'?content.assaultPresets:content.presets;
  for(const faction of ['robots','aliens','squirrels','frost']){
   const north=presets.find(d=>E.factionOf(d)===faction),s=E.createMatch({objective,north});
   // Reveal a real spell without exposing any remaining private definition.
   s.players.N.discardPile.push(s.players.N.drawPile.pop());
   const hands=new Set();
   for(let sample=0;sample<4;sample++){
    const model=createSearchState(s,sample);E.invariants(model);
    assert.deepEqual(model.players.N.discardPile,s.players.N.discardPile);
    const ids=[...model.players.N.hand,...model.players.N.drawPile,...model.players.N.discardPile];
    const defs=ids.map(id=>model.cardInstances[id].definitionId);
    assert.equal(ids.length,14);
    for(const id of E.personalCards(north))assert.ok(defs.includes(id));
    for(const id of defs){const d=E.CA[id];assert.ok(!d.faction||d.faction===faction);if(d.kind==='common')assert.ok(defs.filter(x=>x===id).length<=2);}
    hands.add(model.players.N.hand.map(id=>model.cardInstances[id].definitionId).join(','));
   }
   assert.ok(hands.size>1,faction+' '+objective);
  }
 }
});

test('Search is deterministic, legal and leaves input untouched at every level in both modes',()=>{
 for(const objective of ['assault','heist']){
  const s=objective==='assault'?tacticalPosition():E.createMatch({objective}),before=structuredClone(s);
  for(const {id:difficulty} of DIFFICULTIES){
   const a=chooseAction(s,{difficulty});E.invariants(E.apply(s,a));
   assert.deepEqual(chooseAction(s,{difficulty}),a);assert.deepEqual(s,before);
  }
 }
});

test('Zero-energy bots can cycle a card once before ending their turn',()=>{
 const s=E.createMatch();s.players.S.energy=0;
 const a=chooseAction(s);assert.equal(a.type,'cycle');
 const n=E.apply(s,a);E.invariants(n);assert.equal(chooseAction(n).type,'end');
});

test('Worker plans complete a winning sequence and invalidate after a board or difficulty change',()=>{
 const initial=tacticalPosition();initial.players.S.energy=2;initial.difficulty='hard';E.general(initial,'N').health=1;
 initial.units['S:zip'].position={q:0,r:-1};initial.units['S:zip'].basicMoveTurn=null;
 const bot=createBot(),first=bot(initial),next=E.apply(initial,first);
 assert.equal(E.apply(next,bot(next)).winner,'S');
 const changed=structuredClone(next);E.general(changed,'N').health=12;changed.players.S.energy=1;changed.difficulty='standard';
 assert.deepEqual(bot(changed),chooseAction(changed));
 assert.deepEqual(bot(initial),chooseAction(initial),'undo/new match invalidates the old sequence');
});

test('Worker replans after a real card draw and remains independent of private enemy piles',()=>{
 const initial=tacticalPosition(),bot=createBot();initial.players.S.energy=0;
 const id=initial.players.S.drawPile.shift();initial.players.S.hand.push(id);
 const cycle=bot(initial);assert.equal(cycle.type,'cycle');
 const next=E.apply(initial,cycle);next.players.S.energy=1;
 assert.deepEqual(bot(next),chooseAction(next));
 const altered=structuredClone(initial);altered.players.N.hand.reverse();altered.players.N.drawPile.reverse();altered.rngByTeam.N=9;
 assert.deepEqual(createBot()(altered),createBot()(initial));
});

test('Normal interrupts an armed enemy extraction instead of allowing a second bank',()=>{
 const s=E.createMatch({south:deck(['sentinel','coil','patch']),north:deck(['zip','rook','volt'])});
 for(const u of E.alive(s))Object.assign(u,{position:null,health:0,respawnAtOwnerTurn:99});
 Object.assign(s.units['N:zip'],{position:{q:0,r:-3},health:1,respawnAtOwnerTurn:null});
 Object.assign(s.units['S:sentinel'],{position:{q:1,r:-2},health:4,respawnAtOwnerTurn:null,basicMoveTurn:s.globalTurn});
 s.core={mode:'carried',carrierId:'N:zip'};s.extraction={team:'N',carrierId:'N:zip',armedAtTurn:0};s.players.N.score=1;
 s.players.S.energy=1;s.players.S.discardPile.push(...s.players.S.hand.splice(0));
 E.invariants(s);const a=chooseAction(s),n=E.apply(s,a);assert.equal(a.targetId,'N:zip');assert.equal(n.extraction,null);E.invariants(n);
});

test('Validated successors match ordinary actions, including paired construction and infrastructure',()=>{
 let s=E.createMatch({objective:'assault',south:deck(['architect','volt','ram','sentinel'])});
 s.players.S.energy=6;s.units['S:architect'].position={q:0,r:1};
 const cardId='qa:gates';s.cardInstances[cardId]={definitionId:'build_phase_gate',owner:'S'};s.players.S.hand.push(cardId);
 for(const options of [{},{cardId,actorId:'S:architect'}]){
  const ordinary=E.legalActions(s,options),transitions=E.legalActions(s,{...options,withStates:true});
  assert.deepEqual(transitions.map(t=>t.action),ordinary);
  for(const {action,state} of transitions)assert.deepEqual(state,E.apply(s,action,{record:false}));
 }
 s=E.apply(s,{type:'play',cardId,actorId:'S:architect',hexes:[{q:1,r:1},{q:-1,r:1}]});
 for(const options of [{},{mode:'dismantle'}]){
  const transitions=E.legalActions(s,{...options,withStates:true});
  assert.deepEqual(transitions.map(t=>t.action),E.legalActions(s,options));
  for(const {action,state} of transitions)assert.deepEqual(state,E.apply(s,action,{record:false}));
 }
});
