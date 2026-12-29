import legacyFixture from './legacy-content.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as E from '../dist/engine.js';

const content = structuredClone(legacyFixture);
E.configure(content);
const preset = id => content.assaultPresets.find(d => d.id === 'assault_' + id);
const match = (south, north, options = {}) => E.createMatch({
  objective: 'assault', deploymentMode: 'paid', mode: 'local', seed: 937,
  south: preset(south), north: preset(north), ...options,
});
const end = s => E.apply(s, {type: 'end'});
const deploy = (s, unitId) => E.apply(s, {type: 'deploy', unitId});
const jab = (actorId, targetId) => ({type: 'basic', action: 'jab', actorId, targetId});

// Swap an existing copy into the opening hand without creating cards or changing deck size.
function deal(s, team, definitionId) {
  const {hand, drawPile} = s.players[team];
  const matches = id => s.cardInstances[id].definitionId === definitionId;
  if (hand.some(matches)) return hand.find(matches);
  const i = drawPile.findIndex(matches);
  assert.notEqual(i, -1, definitionId);
  [hand[0], drawPile[i]] = [drawPile[i], hand[0]];
  return hand[0];
}

function reject(s, command, reason) {
  const before = structuredClone(s);
  assert.throws(() => E.apply(s, command), reason);
  assert.deepEqual(s, before);
}

for (const firstTeam of ['S', 'N']) {
  test('Ranked reply after ' + firstTeam + ' opens: spend the extra energy once, keep mirror copies separate', () => {
    let s = match('first_crew', 'first_crew', {firstTeam, rankedOpening: true});
    const reply = E.other(firstTeam);
    const rivalCard = deal(s, firstTeam, 'sig_patch_up');
    const cardId = deal(s, reply, 'sig_patch_up');
    s = end(deploy(s, firstTeam + ':patch'));
    s = JSON.parse(JSON.stringify(s));
    assert.equal(s.players[reply].energy, 3);
    assert.equal(E.general(s, reply).shield, 1);
    const actorId = reply + ':patch';
    const play = {type: 'play', actorId, cardId, targetId: actorId};
    assert.deepEqual(E.legalActions(s, {cardId}), []);
    s = deploy(s, actorId);
    s.units[actorId].health--; // Only a wounded patient is eligible for Patch Up.
    reject(s, {...play, cardId: rivalCard}, /not in this hand/);
    reject(s, {...play, actorId: firstTeam + ':patch'}, /active friendly/);
    s = E.apply(s, play);
    assert.equal(s.units[actorId].shield, 1);
    assert.equal(s.players[reply].energy, 1);
    assert.deepEqual(s.players[reply].discardPile, [cardId]);
    assert.ok(s.players[firstTeam].hand.includes(rivalCard));
    const [step] = E.legalActions(s, {mode: 'step', actorId});
    s = E.apply(s, step);
    assert.equal(s.players[reply].energy, 0);
    reject(s, {type: 'deploy', unitId: reply + ':zip'}, /energy/);
    s = end(end(s));
    assert.equal(s.players[reply].energy, 3);
    assert.equal(E.general(s, reply).shield, 1);
    E.invariants(s);
  });
}

function sightFixture(mapId) {
  let s = match('rime_control', 'first_crew', {mapId});
  const cardId = deal(s, 'S', 'sig_sleet_feather');
  const patchCard = deal(s, 'N', 'sig_patch_up');
  s = end(deploy(s, 'S:sleet'));
  s = end(deploy(s, 'N:patch'));
  // Both attacks are in range. Only Depot has a crate on the intervening (1,1).
  s.units['S:sleet'].position = {q: 1, r: 2};
  Object.assign(s.units['N:patch'], {position: {q: 1, r: 0}, health: 4, shield: 1});
  E.invariants(s);
  return {s, cardId, patchCard};
}

test('The same sight line blocks both Sleet actions on Depot and admits both on Atrium', () => {
  const actorId = 'S:sleet', targetId = 'N:patch';
  for (const map of ['depot', 'atrium', 'depot']) {
    const {s, cardId} = sightFixture(map);
    const spell = {type: 'play', cardId, actorId, targetId};
    for (const [command, filter] of [[spell, {cardId}], [jab(actorId, targetId), {mode: 'jab', actorId}]]) {
      const shown = E.legalActions(s, filter).some(a => a.targetId === targetId);
      assert.equal(shown, map === 'atrium', map + ' ' + command.type);
      if (shown) E.apply(s, command);
      else reject(s, command, /crate|sight/i);
    }
  }
});

test('Shield loss completes Frost Touch freeze, paid thaw restores the personal spell before turn end', () => {
  let {s, cardId, patchCard} = sightFixture('atrium');
  const actorId = 'S:sleet', targetId = 'N:patch';
  const hp = s.units[targetId].health;
  s = E.apply(s, {type: 'play', actorId, targetId, cardId});
  assert.equal(s.units[targetId].chill, 2);
  assert.equal(s.players.S.energy, 1);
  s = E.apply(s, jab(actorId, targetId));
  assert.equal(s.players.S.energy, 0);
  assert.equal(s.units[targetId].shield, 0);
  assert.equal(s.units[targetId].health, hp);
  assert.ok(E.frozen(s, s.units[targetId]));
  s = end(s);
  const heal = {type: 'play', cardId: patchCard, actorId: targetId, targetId};
  assert.deepEqual(E.legalActions(s, {cardId: patchCard}), []);
  reject(s, heal, /Frozen/);
  const thaw = {type: 'thaw', targetId};
  s = E.apply(s, thaw);
  assert.equal(s.players.N.energy, 2);
  assert.ok(E.warmed(s, s.units[targetId]));
  reject(s, thaw, /Chilled or Frozen/);
  s = E.apply(s, heal);
  assert.equal(s.players.N.energy, 1);
  assert.equal(s.units[targetId].shield, 1);
  E.invariants(s);
});

test('Counterfire KO on each life keeps Tag in hand, usable only by a redeployed Spark', () => {
  let s = match('signal_chain', 'signal_chain');
  const cardId = deal(s, 'S', 'sig_tag');
  const actorId = 'S:spark', targetId = 'N:spark';
  const tag = {type: 'play', actorId, targetId, cardId};
  s = end(deploy(s, actorId));
  s = end(deploy(s, targetId));
  s = deploy(s, 'S:zip');
  s.units[targetId].position = {q: 0, r: 0};
  for (const life of [1, 2]) {
    // Stage the same lethal retaliation on each life. Both Sparks have Counterfire.
    Object.assign(s.units[actorId], {position: {q: 0, r: 1}, health: 1});
    s.units[targetId].shield = 1;
    E.invariants(s);
    assert.ok(E.legalActions(s, {cardId}).some(a => a.actorId === actorId));
    const energy = s.players.S.energy;
    s = E.apply(s, jab(actorId, targetId));
    assert.equal(s.players.S.energy, energy - 1);
    assert.equal(s.units[targetId].shield, 0);
    assert.equal(s.units[actorId].position, null);
    assert.equal(s.units[actorId].deployments, life);
    assert.deepEqual(s.events.filter(e => e.type === 'ko').map(e => [e.unitId, e.permanent]), [[actorId, life === 2]]);
    assert.ok(s.players.S.hand.includes(cardId));
    assert.deepEqual(E.legalActions(s, {cardId}), []);
    reject(s, {type: 'deploy', unitId: actorId}, life === 1 ? /next turn/ : /permanently/);
    s = end(end(s));
    reject(s, {...tag, actorId: 'S:zip'}, /belongs to another unit/);
    reject(s, tag, /active friendly/);
    if (life === 1) {
      const before = s.players.S.energy;
      s = deploy(s, actorId);
      assert.equal(s.players.S.energy, before - 2);
      assert.equal(s.units[actorId].health, E.unitMaxHealth(s.units[actorId]));
    }
  }
  assert.deepEqual(E.legalActions(s, {mode: 'deploy', actorId}), []);
  reject(s, {type: 'deploy', unitId: actorId}, /permanently/);
  s = E.apply(s, {type: 'cycle', cardId});
  assert.equal(s.players.S.hand.includes(cardId), false);
  assert.equal(s.players.S.energy, 5);
  E.invariants(s);
});

test('Every personal order stays locked in reserve even with an active faction teammate and full energy', () => {
  const covered = [];
  for (const owner of content.characters) {
    for (const id of owner.signatureCardIds) {
      const others = content.characters.filter(c => c.faction === owner.faction && c.id !== owner.id);
      const characters = [owner.id, ...others.slice(0, 3).map(c => c.id)];
      let s = match('first_crew', 'first_crew', {south: {characters}});
      const cardId = deal(s, 'S', id);
      const actorId = 'S:' + characters[1];
      s.players.S.energy = 6;
      s = deploy(s, actorId);
      s.players.S.energy = 6;
      assert.equal(E.matchCardDefinition(s, cardId).actor, owner.id, id);
      assert.deepEqual(E.legalActions(s, {cardId}), [], id);
      reject(s, {type: 'play', actorId, cardId}, /belongs to another unit/);
      reject(s, {type: 'play', actorId: 'S:' + owner.id, cardId}, /active friendly/);
      assert.deepEqual(E.legalActions(s, {cardId, includeCycle: true}), [{type: 'cycle', cardId}], id);
      covered.push(id);
    }
  }
  assert.deepEqual(covered.sort(), content.cards.filter(c => c.kind === 'signature').map(c => c.id).sort());
});
