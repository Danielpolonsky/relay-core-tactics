// Family construction is an explicit crew action. It never substitutes a
// signature, borrows card training or creates an extra card in a 14-card deck.
import {enumerationWork} from '../search-enumeration.js'

const deployment = u => u.deployments ?? 1
const plan = d => ({handler:'build', range:2, buildingId:d.id})
const builder = (s,u,E) => s.familyVersion===1 && s.objective==='assault' &&
  s.phase==='actions' && E.isCrew(u) && u.team===s.activeTeam &&
  !E.frozen(s,u) && u.builtDeployment!==deployment(u) &&
  E.buildings.find(d => d.builderId===u.characterId && d.faction===s.players[u.team].faction)

// The engine rechecks every candidate on its own clone, including occupied
// cells, protected general space, sight, faction caps and duplicates.
export function* candidates(s,actorId,E) {
  const team=s.activeTeam, player=s.players[team]
  if (player.energy<1) return
  const owned=E.structures(s,team)
  if (owned.length>=E.limits[player.faction]) return
  for (const u of E.alive(s,team)) {
    enumerationWork()
    if (actorId && actorId!==u.id) continue
    const d=builder(s,u,E)
    if (!d || player.energy<d.energy || owned.some(b=>b.characterId===d.id)) continue
    const e=plan(d)
    for (const hex of E.cells(s)) {
      enumerationWork()
      if (E.dist(u.position,hex)<=e.range && E.buildHexAllowed(s,u,hex,e))
        yield {type:'construct',actorId:u.id,hex}
    }
  }
}

export function construct(s,command,E) {
  const {actorId,hex}=command
  E.need(command.type==='construct' && typeof actorId==='string' &&
    Object.keys(command).every(k=>['type','actorId','hex'].includes(k)) &&
    Number.isSafeInteger(hex?.q) && Number.isSafeInteger(hex?.r) &&
    Object.keys(hex).every(k=>k==='q'||k==='r'), 'Choose one construction hex')
  const u=s.units[actorId], d=builder(s,u,E)
  E.need(d,'Choose an available builder. Build once per deployment.')
  const player=s.players[u.team]
  E.need(player.energy>=d.energy,'Not enough energy to build')
  // Deliberately pass no player-supplied card, range, type or evolution.
  E.build(s,u,{hex,cardId:null},plan(d))
  const b=E.at(s,hex)
  b.builderId=u.id
  u.builtDeployment=deployment(u)
  player.energy-=d.energy
}

// A structure survives its builder, including shelter, KO and redeployment.
// The builder remains in s.units even when permanently out.
export function validBuilder(s,b,E) {
  const u=s.units[b.builderId], d=E.definition(b)
  return s.familyVersion===1 && s.objective==='assault' && b.cardId===null &&
    u?.id===b.builderId && u.team===b.team && !u.isGeneral &&
    d?.builderId===u.characterId && d.faction===s.players[b.team].faction &&
    d.kind===b.kind && b.isBuilding && Number.isInteger(u.builtDeployment) &&
    u.builtDeployment>0 && u.builtDeployment<=deployment(u) &&
    E.structures(s,b.team).filter(v=>v.builderId===u.id).length===1
}

const byId = (a,b) => a.id<b.id ? -1 : a.id>b.id ? 1 : 0
const mostDamaged = (xs,E) => xs.filter(u=>u.health<E.max(u))
  .sort((a,b)=>(E.max(b)-b.health)-(E.max(a)-a.health)||byId(a,b))[0]

// Acorns use the same public bank as Quartermaster orders. Keep any trap,
// tunnel and trip marker intact, even when construction opens the bank.
function acorn(s,b,E) {
  const banks=s.family.bramblefolk??={}
  const bank=banks[b.team]??={acorns:0,trap:null,tunnel:null,tripTurn:0}
  if (bank.acorns>=3) return
  bank.acorns++
  E.event(s,'acorn',{team:b.team,unitId:b.id,amount:1})
}

function consume(s,u,E) {
  u.spores--
  E.event(s,'consume',{unitId:u.id,amount:1})
}

// Called in the established building order after readiness and expiration,
// before crew turn-start effects. The original 11 use their native handlers.
export function pulse(s,b,E) {
  if (s.familyVersion!==1 || !E.definition(b)?.fort) return false
  const team=b.team, player=s.players[team]
  if (team!==s.activeTeam || !s.buildings[b.id] || !E.active(s,b) ||
      b.pulsedAt===player.turnsStarted) return true
  b.pulsedAt=player.turnsStarted
  const distance=u=>E.dist(b.position,u.position)
  const allies=()=>E.alive(s,team).filter(E.isCrew)
  const neighbors=()=>allies().filter(u=>distance(u)===1)
  const enemies=range=>E.alive(s,E.other(team))
    .filter(u=>E.isCrew(u) && distance(u)<=range && E.los(s,b.position,u.position))
    .sort((a,z)=>distance(a)-distance(z)||byId(a,z))
  const hit=(u,n)=>E.hit(s,b,u,n,false,{origin:{...b.position}})
  const draw=()=>{if (player.hand.length<6) E.draw(s,team)}
  const shield=(u,n)=>E.shield(s,u,n,false)

  switch (b.characterId) {
    case 'signal_press':
      if (E.powered(s,b) && E.circuit(s,b).filter(E.isCrew).length>=2) draw()
      break
    case 'weld_station': {
      if (!E.powered(s,b)) break
      const target=mostDamaged(E.structures(s,team).filter(v=>distance(v)===1),E)
      if (!target) break
      const amount=Math.min(2,E.max(target)-target.health)
      target.health+=amount
      E.event(s,'repairBuilding',{unitId:target.id,amount})
      break
    }
    case 'fang_bloom': {
      const u=enemies(2).find(u=>u.spores>0)
      if (u) { consume(s,u,E); hit(u,2) }
      break
    }
    case 'tendril_pit': {
      const u=enemies(1).find(u=>u.spores>0)
      if (u) { consume(s,u,E); E.root(s,u) }
      break
    }
    case 'shell_nursery':
      for (const u of neighbors()) if (u.health<E.max(u)) shield(u,1)
      break
    case 'brood_lantern':
      if (enemies(3).some(u=>u.spores>=2)) draw()
      break
    case 'nut_granary':
      if (neighbors().length) acorn(s,b,E)
      break
    case 'quill_ballista': {
      const friends=allies()
      const u=enemies(3).find(v=>friends.some(a=>E.dist(a.position,v.position)===1))
      if (u) hit(u,2)
      break
    }
    case 'briar_fence':
      for (const u of enemies(1)) if (E.isCrew(u) && distance(u)===1) hit(u,1)
      break
    case 'field_kitchen': {
      const u=mostDamaged(neighbors(),E)
      if (!u) break
      E.heal(s,u,2)
      if (u.health===E.max(u)) acorn(s,b,E)
      break
    }
    case 'rime_spire': {
      const u=enemies(2).find(u=>!E.frozen(s,u) && !E.warmed(s,u))
      if (u) E.chill(s,u,1)
      break
    }
    case 'shard_mortar': {
      const u=enemies(3).find(u=>E.cold(s,u))
      if (u) hit(u,2)
      break
    }
    case 'hearth_lodge':
      for (const u of neighbors()) if (E.cold(s,u)) {
        E.thaw(s,u)
        E.heal(s,u,1)
      }
      break
    case 'snow_bastion': {
      const u=neighbors().filter(u=>!u.shield).sort((a,z)=>a.health-z.health||byId(a,z))[0]
      if (u) shield(u,2)
      break
    }
    case 'weather_station':
      if (neighbors().length && !enemies(2).length) draw()
      break
    case 'ice_cairn': {
      const foes=E.alive(s,E.other(team)).filter(E.isCrew)
      for (const u of neighbors()) if (foes.some(v=>E.dist(u.position,v.position)===1)) shield(u,1)
      break
    }
    case 'hail_bell':
      for (const u of enemies(1)) E.chill(s,u,1)
      break
    default: throw Error('Unknown building pulse '+b.characterId)
  }
  return true
}
