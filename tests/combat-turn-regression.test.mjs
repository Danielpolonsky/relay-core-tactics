import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../dist/engine.js';
import {encodeReplay,decodeReplay,checkSavedBattle} from '../dist/portable-replay.js';
import content from '../dist/content.json' with {type:'json'};

E.configure(content);
const deck = (characters, ...cards) => ({
  characters,
  commonCards: [...cards, ...['cmd_strike','cmd_dash','cmd_guard','cmd_shove','cmd_repair'].flatMap(id => [id,id])].slice(0,10),
});
const north = deck(['patch','coil','rook','zip'], 'build_relay_pylon', 'build_relay_pylon');
const match = (south, seed) => E.createMatch({objective:'assault', deploymentMode:'paid', mode:'local', south, north, seed});
const end = {type:'end'};
const deploy = (unitId, r) => ({type:'deploy', unitId, hex:{q:0,r}});
const step = (actorId, ...path) => ({type:'basic', action:'step', actorId, path:path.map(([q,r]) => ({q,r}))});
const jab = (actorId, targetId) => ({type:'basic', action:'jab', actorId, targetId});
function card(s, actorId, id, target) {
  const cardId = s.players[s.activeTeam].hand.find(i => s.cardInstances[i].definitionId === id);
  assert.ok(cardId, id + ' in hand');
  return {type:'play', mode:'printed', actorId, cardId, ...target};
}
function play(s, ...orders) {
  for (const order of orders) {
    s = E.apply(s, order);
    E.invariants(s);
  }
  return s;
}

test('Scramble on a Relay Pylon expires after the next source turn, including Consume Signal and Overload', () => {
  const south = deck(['spark','patch','volt','rook'], 'cmd_mark','sig_consume_signal','cmd_bolt');
  let s = play(match(south, 5), deploy('S:spark',3), end, deploy('N:patch',-3), end,
    step('S:spark',[0,2],[0,1]), end);
  s = play(s, card(s,'N:patch','build_relay_pylon',{hex:{q:0,r:-1}}), end);
  const targetId = E.structures(s,'N')[0].id;
  const consume = card(s,'S:spark','sig_consume_signal',{targetId});
  const bolt = card(s,'S:spark','cmd_bolt',{targetId});
  s = play(s, card(s,'S:spark','cmd_mark',{targetIds:[targetId]}), end, end);
  assert.deepEqual(E.legalActions(s,{cardId:consume.cardId}), [consume]);
  assert.equal(play(s,bolt).events.find(e => e.type==='damage').amount, 3);
  s = play(s, end, end);
  assert.deepEqual(E.legalActions(s,{cardId:consume.cardId}), []);
  assert.throws(() => E.apply(s,consume), /Marked/);
  assert.equal(play(s,bolt).events.find(e => e.type==='damage').amount, 2);
  assert.equal(s.buildings[targetId].mark, null);
});

test('Toll’s forecast shares the incoming turn’s ultimate charge cap with Overload and Attack', () => {
  const south = deck(['toll','hail','icicle','flurry'], 'cmd_bolt','cmd_bolt');
  const attack = jab('S:toll','N:patch');
  let s = play(match(south, 1), end, deploy('N:patch',-3), step('N:patch',[0,-2]), end,
    deploy('S:toll',3), end, step('N:patch',[0,-1]), end,
    step('S:toll',[0,2]), end, step('N:patch',[0,0]), end, attack, end, end);
  assert.ok(s.events.some(e => e.type==='rimeResolve' && e.kind==='strike'));
  assert.equal(s.units['N:patch'].health, 3);
  assert.equal(s.ultimates.S.charge, 2);
  const after = play(s, card(s,'S:toll','cmd_bolt',{targetId:'N:patch'}), attack);
  assert.equal(after.units['N:patch'].position, null);
  assert.equal(after.ultimates.S.charge, 1 + E.CHARGE_PER_TURN);
  assert.equal(s.ultimates.S.turn, s.globalTurn);
  assert.ok(!after.events.some(e => e.type==='ultimateCharge'));
});

test('Overdrive refunds and records both Attacks even when the second defeats the general', () => {
  const south = content.assaultPresets.find(d => d.id==='assault_first_crew');
  const attack = jab('S:rook','N:mechanarch');
  let s = play(match(south, 7), end, end, deploy('S:rook',3), end, end);
  for (const hex of [[0,2],[0,1],[0,0],[1,-1],[2,-2],[2,-3]]) {
    s = play(s, step('S:rook',hex), end, end);
  }
  s = play(s, attack, end, end, attack, {type:'ultimateSignal',targetId:'S:rook'}, end, end);
  const energy = s.players.S.energy;
  const first = play(s,attack);
  assert.equal(first.players.S.energy, energy);
  assert.ok(E.activeUltimate(first,first.units['S:rook']));
  const won = play(first,attack);
  assert.deepEqual([won.phase, won.resultReason, won.winner], ['ended','generalDefeated','S']);
  assert.equal(won.players.S.energy, energy);
  assert.equal(won.events.find(e => e.type==='ultimateUse')?.amount, 1);
  assert.equal(won.ultimates.S.active.jab, 2);
  assert.equal(E.activeUltimate(won,won.units['S:rook']), null);
  assert.deepEqual(E.legalActions(won), []);
  assert.throws(() => E.apply(won,end), /ended/);
  assert.deepEqual(play(match(south, 7), ...won.history), won);

  // An older victory must still produce the exact final board for replay
  // and settlement. v0.15.2 consumed energy for the finishing blow.
  const legacy=match(south,7);
  delete legacy.turnRulesVersion;
  const oldWin=play(legacy,...won.history);
  assert.equal(oldWin.players.S.energy,energy-1);
  assert.equal(oldWin.ultimates.S.active.jab,1);
  assert.ok(!Object.hasOwn(oldWin.events.find(e=>e.type==='damage'),'turn'));
  const file=decodeReplay(encodeReplay(legacy,oldWin));
  assert.deepEqual(play(file.initial,...file.commands),oldWin);
  assert.throws(()=>checkSavedBattle(legacy,won));
});
