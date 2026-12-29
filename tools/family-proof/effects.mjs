// Minimum observable outcomes on the signature fixtures. A paid play event,
// a generic shield or a bookkeeping change alone cannot stand in for a cast.
import assert from 'node:assert/strict'
import {isDeepStrictEqual as same} from 'node:util'

export function checkEffect(E, id, before, after, cmd) {
  const actor = before.units[cmd.actorId]
  const next = u => after.units[u.id]
  const units = Object.values(before.units)
  const allies = units.filter(u => u.team === actor.team && u !== actor && !u.isGeneral)
  const foes = units.filter(u => u.team !== actor.team)
  const moved = u => !!next(u).position && !same(u.position, next(u).position)
  const shield = u => next(u).shield - u.shield
  const health = u => next(u).health - u.health
  const spores = u => next(u).spores - u.spores
  const hit = foes.some(u => health(u) < 0)
  const chilled = foes.some(u => next(u).chill > u.chill || (next(u).frozen && !u.frozen))
  const healed = allies.some(u => health(u) > 0)
  const protectedAlly = allies.some(u => shield(u) > 0)
  const field = kind => after.mantle.fields.some(f => f.kind === kind && f.team === actor.team &&
    !before.mantle.fields.some(old => same(old, f)))
  const grove = after.family.bramblefolk?.S
  const oldGrove = before.family.bramblefolk?.S
  const trap = kind => grove?.trap?.kind === kind && !same(grove.trap, oldGrove?.trap)
  const forecast = after.family.rimebound?.marks?.S
  const mark = (kind, n) => forecast?.kind === kind && forecast.n === n && same(forecast.at, cmd.hex)
  const boosted = (id === 'nib' || id === 'dart') && allies.some(u =>
    E.moveRange(after, next(u)) === E.moveRange(before, u) + 1)
  const extraAcorn = grove?.acorns > (oldGrove?.acorns ?? 0)
  const expected = {
    loom: field('Copy'), glint: moved(actor), relay: allies.filter(u => shield(u) === 1).length === 2,
    parallax: hit, crossbar: protectedAlly, spark: field('Copy'),
    patch: healed, architect: field('Node'), volt: protectedAlly,
    coil: shield(actor) === 2 && foes.some(moved), bastion: healed, solder: field('Cable'),
    hook: foes.some(moved), gantry: allies.some(moved), ram: moved(actor) && hit,
    rook: moved(actor) && hit, gyre: units.filter(moved).length === 2,
    ohm: shield(actor) === 1 && foes.some(moved),

    brood: field('Spore pod'),
    oracle: foes.some(u => spores(u) > 0) && after.events.some(e => e.type === 'draw' && e.team === 'S'),
    vesper: hit && foes.some(u => spores(u) > 0),
    puffball: health(actor) === -1 && foes.some(u => spores(u) > 0),
    prism: foes.some(u => spores(u) < 0) && foes.some(u => spores(u) > 0),
    tick: hit && foes.some(u => spores(u) < 0) && shield(actor) === 1,
    cordyx: hit, cuckoo: foes.some(moved), eclipse: foes.some(moved),
    nightcap: foes.filter(moved).length === 2, nexus: hit || foes.some(moved),
    molt: moved(actor) && foes.some(moved),
    gulper: field('Shelter') && allies.some(u => next(u).inside === actor.id),
    grafter: allies.some(moved), mycel: healed,
    barnacle: allies.some(u => shield(u) === 2), leech: hit && health(actor) > 0, lichen: protectedAlly,

    teasel: trap('snare'), filbert: trap('bait'), hickory: foes.some(moved),
    bramble: shield(actor) === 2 && trap('snare'), cleaver: foes.some(moved), bracken: trap('bait'),
    burrow: grove?.tunnel?.length === 2 && !same(grove.tunnel, oldGrove?.tunnel),
    waykeeper: grove?.tunnel?.length === 2 && !same(grove.tunnel, oldGrove?.tunnel),
    pip: moved(actor), maple: moved(actor) && allies.some(moved), scout: hit, tuck: moved(actor),
    hazel: healed, kingnut: protectedAlly, juniper: trap('pack'), sumac: hit,
    oak: shield(actor) === 1 && extraAcorn, nib: boosted && extraAcorn,

    flurry: moved(actor), icicle: hit, sleet: chilled, hail: hit && chilled,
    hoarfang: moved(actor) && hit, glaze: allies.some(u => shield(u) === 2),
    cairn: field('Ridge'),
    breakwater: after.family.ice?.breaches.some(b => same(b.position, cmd.hex)),
    rimeguard: shield(actor) === 2 && chilled, permafrost: foes.some(moved) || hit, auger: hit,
    tallow: after.family.ice?.shelves.some(s => s.tiles.length === 2 && s.tiles.some(p => same(p, cmd.hex))),
    sextant: mark('strike', 2), aurora: mark('heal', 2), whiteout: mark('area', 1),
    toll: mark('strike', 1), hush: protectedAlly, brume: allies.some(moved),

    fresnel: hit, flint: hit, scrapper: hit, maw: hit, lancet: moved(actor) && hit, longcoil: hit,
    willow: healed, tusk: health(actor) === -1 && healed,
    carapace: shield(actor) === 2, snowcap: healed,
    thorn: health(actor) === -1 && allies.filter(u => shield(u) === 1).length === 2,
    sentinel: moved(actor) && allies.some(u => moved(u) && shield(u) === 1),
    zip: moved(actor), dart: boosted, wisp: moved(actor), drift: moved(actor) && allies.some(moved),
    outrider: moved(actor), skiff: moved(actor) && allies.some(moved)
  }
  assert(Object.hasOwn(expected, id), 'Missing effect assertion for ' + id)
  assert(expected[id], 'Missing signature effect for ' + id)
}
