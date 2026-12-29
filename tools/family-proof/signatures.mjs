// Adapted from family29/tests native acceptance. Pinned preset-six roster
// identities are independent of the generated catalog under test.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {checkEffect} from './effects.mjs'
import {hash,snapshot,replay} from './context.mjs'

export function signatures(ctx) {
const {E,content,root,catalog}=ctx
const file=name=>resolve(root,'dist',name)
const read=path=>JSON.parse(readFileSync(path,'utf8'))
const roster=new URL('./roster.json',import.meta.url)
const native = {Circuit:'robots', Bloom:'aliens', Bramblefolk:'squirrels', Rimebound:'frost', Neutral:'neutral'}
const wire = value => JSON.parse(JSON.stringify(value))

function cases() {
  assert.equal(content.familyVersion, 1, 'Combined family catalog required')
  // HQ stage.py can fill missing modules with the same four-target shield spell.
  // Never let those (or the empty ice module) qualify as an integrated build.
  for (const name of [...Object.keys(native).map(f => f.toLowerCase()), 'ice']) {
    const src = readFileSync(file('family/' + name + '.js'), 'utf8')
    const compact = src.replace(/\s+/g, '')
    assert(compact && !/r\.pick\(r\.crew\(r\.team\),['"]Test['"]\)|^export\{\};?$/.test(compact),
      'HQ placeholder in family/' + name + '.js — supply the real combined build')
  }
  const rows = read(roster)
  assert.equal(rows.length, 90)
  assert.equal(new Set(rows.map(r => r.id)).size, 90)
  assert.equal(new Set(rows.map(r => r.signature.id)).size, 90)
  assert.equal(rows.filter(r => r.faction === 'Neutral').length, 18)
  const groups = Object.groupBy(rows, r => r.family)
  assert.equal(Object.keys(groups).length, 15)
  for (const group of Object.values(groups)) assert.equal(group.length, 6)
  assert.deepEqual(content.characters.filter(u => u.active && !u.legacy).map(u => u.id).sort(),
    rows.map(r => r.id).sort(), 'Active crew differ from preset-six')
  assert.deepEqual(content.cards.filter(d => d.kind === 'signature' && !d.legacy).map(d => d.id).sort(),
    rows.map(r => r.signature.id).sort(), 'Signature IDs differ from preset-six')
  return rows.map(r => ({...r, faction:native[r.faction]}))
}

const rows = cases()
function deck(first, faction) {
  const ids = content.characters.filter(u => u.faction === faction && !u.isBuilding && !u.isGeneral && u.active && u.id !== first).map(u => u.id)
  const d = E.completeDeck({characters:[first, ...ids].slice(0, 4)})
  E.validateDeck(d, {size:4})
  assert.equal(d.commonCards.length, 10)
  return d
}

const hex = (q,r) => ({q,r})
function setup({id, signature, faction, family},level) {
  const u = E.CH[id], card = E.CA[signature.id]
  assert.deepEqual(u.signatureCardIds, [signature.id])
  assert.equal(u.passive.type, 'mantle')
  assert.equal(u.faction, faction)
  assert.equal(u.family, family)
  assert.equal(card.actor, id)
  assert.equal(card.faction, faction)
  assert.equal(card.energy, signature.energy)
  assert.equal(card.effect.handler, 'mantle')
  const south = deck(id, faction === 'neutral' ? 'robots' : faction)
  const north = deck('patch', 'robots')
  const progression=level ? snapshot(ctx,south,north,catalog.byId[signature.id],level) : null
  let s = E.createMatch({south, north, progression, seed:2912, objective:'assault', deploymentMode:'classic', mapId:'atrium'})
  // Grafter can start with a passenger. Finish that choice on the original
  // board before moving any crew, so the pull fixture has four live allies.
  if (id === 'grafter' && s.family.bloom?.pending) {
    const release = E.legalActions(s, {mode:'mantleOrder', actorId:'S:grafter'})
      .find(cmd => cmd.kind === 'bloom:release')
    assert(release, 'No legal release for Grafter’s opening passenger')
    s = E.apply(s, release)
    assert(!s.family.bloom?.pending, 'Opening release still pending')
  }
  const p = s.players.S
  const members = t => s.players[t].characterIds.map(key => s.units[t + ':' + key])
  const [a,b,c,d] = members('S'), [x,y,z,w] = members('N')
  // Synthetic mid-turn arrangement. Leave an open lane north for a charge,
  // adjacent crew for pushes, and wounded patients on both teams.
  // The two cut edge hexes for Tallow are out of reach from center.
  a.position = id === 'tallow' ? hex(-3,0) : hex(0,0)
  b.position = hex(-1,0)
  c.position = hex(-1,1)
  d.position = hex(0,1)
  x.position = hex(1,-1)
  y.position = hex(2,-1)
  z.position = hex(0,-2)
  w.position = hex(-1,-1)
  for (const v of [a,b,c,d,x,y,z,w]) {
    v.health = Math.max(2, E.unitMaxHealth(v) - 1)
    v.shield = 0
    if (v.team === 'N') v.spores = v === x ? 2 : 1
  }
  x.chill = 1
  b.chill = 1
  p.energy = content.rules.maxEnergy
{
    if (['lancet','hook','cleaver','nightcap'].includes(id)) z.position = hex(0,-3)
    if (['solder','grafter','bramble'].includes(id)) d.position = hex(0,2)
    if (['outrider','molt'].includes(id)) c.position = hex(-2,1)
  }
  const matches = Object.keys(s.cardInstances).filter(k =>
    s.cardInstances[k].owner === 'S' && s.cardInstances[k].definitionId === signature.id)
  assert.equal(matches.length, 1, 'Expected one owned signature instance')
  const [cardId] = matches
  if (!p.hand.includes(cardId)) {
    const i = p.drawPile.indexOf(cardId)
    assert(i >= 0, 'Signature absent from hand and draw pile')
    ;[p.hand[0], p.drawPile[i]] = [cardId, p.hand[0]]
  }
  return {s, cardId, actorId:a.id, wrongActor:b.id}
}

function checkState(s) {
  assert.equal(E.invariants(s), true)
  assert(E.compatibleContent(s), 'Content incompatibility')
  assert.equal(s.familyVersion, 1)
  {
    assert(s.family && typeof s.family === 'object' && !Array.isArray(s.family))
    assert.deepEqual(wire(s.family), s.family, 'Family state did not survive JSON serialization')
  }
  for (const t of ['S','N']) {
    const p = s.players[t]
    assert.equal(Object.values(s.units).filter(u => u.team === t && u.isGeneral).length, 1)
    for (const id of p.characterIds) {
      const u = s.units[t+':'+id]
      assert.equal(u.familyVersion, 1)
      if (u.inside) assert.equal(u.position, null, 'Sheltered crew still on the board')
    }
    const owned = Object.keys(s.cardInstances).filter(k => s.cardInstances[k].owner === t)
    assert.equal(owned.length, 14)
    assert.deepEqual([...p.hand, ...p.drawPile, ...p.discardPile].sort(), owned.sort(), 'Lost or duplicated order')
  }
}

function reject(s, cmd, name) {
  const before = structuredClone(s), original = structuredClone(cmd)
  assert.throws(() => E.apply(s, cmd), e => e.constructor === Error && !!e.message,
    name + ' must be rejected by the rules')
  assert.deepEqual(s, before, name + ' mutated the state')
  assert.deepEqual(cmd, original, name + ' mutated the command')
}

function test(row) {
  const {s, cardId, actorId, wrongActor} = setup(row)
  checkState(s)
  const before = structuredClone(s)
  const opts = {mode:'printed', cardId, actorId}
  const actions = E.legalActions(s, opts)
  assert.deepEqual(s, before, 'Enumeration mutated the state')
  assert(actions.length, 'No printed play enumerated')
  const previews = E.legalActions(wire(before), {...opts, withStates:true})
  assert.deepEqual(previews.map(x => x.action), actions, 'Unstable legal actions after reload')
  assert.equal(new Set(actions.map(a => JSON.stringify(a))).size, actions.length, 'Duplicate choices')
  let badTargets = 0
  const observed=[]
  for (const [index, cmd] of actions.entries()) {
    try {
      assert.equal(cmd.type, 'play')
      assert.equal(cmd.mode, 'printed')
      assert.equal(cmd.cardId, cardId)
      assert.equal(cmd.actorId, actorId)
      assert(Number.isInteger(cmd.hex?.q) && Number.isInteger(cmd.hex?.r), 'Missing native hex')
      const original = structuredClone(cmd)
      const after = E.apply(s, cmd)
      assert.deepEqual(s, before, 'Play mutated the state')
      assert.deepEqual(cmd, original, 'Play mutated the command')
      checkState(after)
      assert.equal(after.nextCommandSequence, before.nextCommandSequence + 1)
      assert.deepEqual(after.history, [...before.history, original])
      assert(after.players.S.discardPile.includes(cardId), 'Played card not discarded')
      assert.equal(before.players.S.energy - after.players.S.energy, row.signature.energy, 'Wrong payment')
      assert(after.events.some(e => e.type === 'play' && e.actorId === actorId && e.cardId === row.signature.id),
        'No corresponding native play event')
      // Preview applies with record:false, so only the command log differs.
      assert.deepEqual(wire(previews[index].state), wire({...after, history:before.history}),
        'Enumerated outcome differs from real play')
      const replay = E.apply(wire(before), wire(original))
      checkState(replay)
      assert.deepEqual(wire(replay), wire(after), 'Replayed state differs')
      checkEffect(E, row.id, before, after, original)
      observed.push(hash([cmd,after.units,after.family,after.mantle]))
      {
        // Keep the choice path intact but aim at another valid branch's hex
        // where possible. Even an otherwise legal hex must match this path.
        const other = actions.find(a => !E.eq(a.hex, cmd.hex))?.hex ??
          E.cells(s).find(p => E.free(s,p) && !E.eq(p,cmd.hex))
        assert(other)
        reject(s, {...original, hex:other}, 'wrong focus')
        badTargets++
      }
    } catch (e) {
      throw new Error(JSON.stringify(cmd) + ' ' + e.message, {cause:e})
    }
  }
  const play = actions[0]
  const forged = {
    'off board': {...play, hex:hex(99,99)},
    'missing hex': {...play, hex:undefined},
    'invalid branch': {...play, mantle:[9999, ...(play.mantle || []).slice(1)]},
    'extra choice': {...play, mantle:[...(play.mantle || []), 0]},
    'wrong owner': {...play, actorId:wrongActor}
  }
  for (const [name, cmd] of Object.entries(forged)) reject(s, structuredClone(cmd), name)
  const poor = structuredClone(s)
  poor.players.S.energy = row.signature.energy - 1
  reject(poor, structuredClone(play), 'insufficient energy')
  assert.deepEqual(E.legalActions(poor, opts), [], 'Unaffordable play enumerated')
  assert.deepEqual(E.legalActions(s, {...opts, actorId:wrongActor}), [], 'Wrong actor offered signature')
  return {observed:hash(observed), plays:actions.length, rejects:badTargets + Object.keys(forged).length + 1}
}

function guard(row){
 const id=row.signature.id, growth=catalog.byId[id].grows
 assert.equal(growth.length,1,id)
 assert.equal(growth[0].path,'progression.guardOnMarkedCast')
 assert.deepEqual(growth[0].values,Array.from({length:15},(_,i)=>Number(i>=9)))
 const samples=[]
 for(const marked of [true,false]){
  const run=(level,action)=>{
   const {s,cardId,actorId}=setup(row,level)
   const u=s.units[actorId]
   u.mark=marked?{sourceTeam:'N',expiresAfterSourceTurn:s.players.N.turnsStarted+1}:null
   const cmd=action??E.legalActions(s,{mode:'printed',cardId,actorId})[0]
   assert.ok(cmd,'No trained signature command '+id)
   const after=replay(E,s,[cmd])
   assert.ok(after.units[actorId].position)
   return {cmd,shield:after.units[actorId].shield}
  }
  const control=run(9),active=run(10,control.cmd)
  assert.ok(control.shield<3,'Saturated guard control '+id)
  assert.equal(active.shield,control.shield+Number(marked),'Marked cast difference '+id)
  samples.push({marked,control,active})
 }
 return hash(samples)
}
const plays={},growth={}
for(const row of rows){
 const id=row.signature.id
 try{
  plays[id]=test(row)
  growth[id+'/progression.guardOnMarkedCast']=guard(row)
 }catch(e){throw new Error(id+' '+e.message,{cause:e})}
}
return {plays,growth}
}
