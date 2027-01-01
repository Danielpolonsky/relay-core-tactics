import test from 'node:test'
import assert from 'node:assert/strict'
import * as E from '../dist/engine.js'
import C from '../dist/content.json' with {type:'json'}
import {legacyContent} from '../dist/family/catalog.js'

E.configure(C)
const crews={
  robots:['architect','solder','volt','patch'],
  aliens:['grafter','brood','prism','vesper'],
  squirrels:['hazel','waykeeper','pip','tuck'],
  frost:['whiteout','cairn','sleet','hail']
}
const p=(q,r)=>({q,r}), center=p(0,0)
const north=['patch','loom','solder','volt']
const end=s=>E.apply(s,{type:'end'})
const round=s=>end(end(s))
const active=(s,id)=>E.structures(s,'S').find(b=>b.characterId===id)
const card=(s,definitionId)=>Object.keys(s.cardInstances).find(id=>s.cardInstances[id].owner==='S' && s.cardInstances[id].definitionId===definitionId)
const construct=(actorId,hex=center)=>({type:'construct',actorId,hex})
const scrap=b=>({type:'structure',action:'dismantle',buildingId:b.id,actorId:b.id,targetId:b.id})

function fixture(faction,cards=[]) {
  const south=E.completeDeck({characters:crews[faction],commonCards:cards})
  const s=E.createMatch({objective:'assault',mode:'local',deploymentMode:'paid',south,north:{characters:north}})
  // Midgame with a clean center, no carryover from deploy abilities.
  s.globalTurn=9
  Object.assign(s.players.S,{turnsStarted:5,energy:6})
  s.players.N.turnsStarted=4
  for (const [team,spots] of Object.entries({
    S:[p(-1,0),p(-1,1),p(-3,3),p(-4,4)],
    N:[p(1,0),p(1,-1),p(3,-3),p(4,-4)]
  })) s.players[team].characterIds.forEach((id,i)=>{
    const u=s.units[team+':'+id]
    Object.assign(u,{position:spots[i],health:E.unitMaxHealth(u),deployments:1,
      m:{seq:++s.mantle.sequence,once:{}},spores:0,chill:0})
  })
  const player=s.players.S
  for (const key of cards) {
    const id=card(s,key)
    assert.ok(id,key)
    if (!player.hand.includes(id)) {
      const at=player.hand.findIndex(x=>!cards.includes(s.cardInstances[x].definitionId))
      player.drawPile[player.drawPile.indexOf(id)]=player.hand[at]
      player.hand[at]=id
    }
  }
  E.invariants(s)
  return s
}

function prepare(d) {
  const s=fixture(d.faction,d.builderId?[]:['build_'+d.id])
  const actorId='S:'+(d.builderId||crews[d.faction][0])
  const action=d.builderId?construct(actorId):{type:'play',mode:'printed',actorId,cardId:card(s,'build_'+d.id),
    ...d.kind==='gate'?{hexes:[center,p(0,1)]}:{hex:center}}
  return {s,action}
}
function placed(id) {
  const {s,action}=prepare(E.CH[id])
  return E.apply(s,action)
}

test('Each faction has five shared plans and two builder actions. All signatures survive.',()=>{
  assert.equal(C.buildings.length,28)
  assert.equal(new Set(C.buildings.map(b=>b.id)).size,28)
  assert.equal(new Set(C.buildings.map(b=>b.kind)).size,28)
  assert.equal(new Set(C.cards.map(d=>d.id)).size,C.cards.length)
  assert.equal(C.cards.filter(d=>d.fort).length,12)
  assert.equal(C.buildings.filter(d=>d.fort).length,17)
  for (const f of Object.keys(crews)) {
    const plans=C.cards.filter(c=>c.kind==='common' && c.faction===f && c.effect.handler==='build')
    const native=C.buildings.filter(b=>b.faction===f && b.builderId)
    assert.equal(plans.length,5)
    assert.equal(new Set(native.map(b=>b.builderId)).size,2)
    for (const d of plans) {
      const b=E.CH[d.effect.buildingId]
      assert.equal(d.id,'build_'+b.id)
      assert.equal(d.actor,'anyFriendly')
      assert.equal(d.energy,b.energy)
      assert.equal(d.effect.range,2)
      assert.equal(d.maxCopies,2)
      assert.equal(b.builderId,undefined)
      assert.equal(b.faction,f)
    }
    for (const b of native) {
      const actor=E.CH[b.builderId]
      assert.equal(actor.faction,f)
      assert.ok(actor.active)
      assert.deepEqual(actor.signatureCardIds,['family_'+actor.id])
      assert.equal(E.CA[actor.signatureCardIds[0]].effect.handler,'mantle')
    }
  }
  const legacy=legacyContent(C)
  assert.equal(legacy.buildings.length,11)
  assert.equal(legacy.buildings.some(b=>b.builderId || b.fort),false)
  assert.equal(legacy.cards.some(d=>d.fort),false)
})

for (const d of C.buildings) test(d.name+' pays once, blocks, survives replay and can be destroyed before activation',()=>{
  const {s,action}=prepare(d), {actorId,cardId}=action
  const before=structuredClone(s)
  const orders=E.legalActions(s,d.builderId?{mode:'construct',actorId}:{cardId,actorId})
  assert.ok(orders.some(x=>x.hexes?x.hexes.some(h=>E.eq(h,center))&&x.hexes.some(h=>E.eq(h,p(0,1))):E.eq(x.hex,center)))
  const built=E.apply(s,action), b=E.at(built,center)
  assert.deepEqual(s,before)
  assert.equal(b.characterId,d.id)
  assert.equal(b.health,d.maxHealth)
  assert.equal(built.players.S.energy,6-d.energy)
  assert.equal(E.buildingActive(built,b),false)
  assert.equal(E.free(built,center),false)
  assert.equal(built.players.S.hand.length,5-Number(!d.builderId))
  assert.equal(built.players.S.discardPile.length,0)
  if (d.builderId) {
    assert.equal(b.builderId,actorId)
    assert.equal(b.cardId,null)
    assert.equal(built.units[actorId].builtDeployment,1)
    assert.deepEqual(built.players.S.hand,s.players.S.hand)
    assert.deepEqual(built.cardInstances,s.cardInstances)
    assert.equal(E.legalActions(built,{mode:'construct',actorId}).length,0)
  } else assert.equal(b.cardId,cardId)
  E.invariants(built)
  const ready=round(built)
  assert.ok(E.buildingActive(ready,ready.buildings[b.id]))
  assert.equal(ready.events.filter(e=>e.type==='buildingReady' && e.unitId===b.id).length,1)
  E.invariants(ready)
  assert.deepEqual(ready.history.reduce((state,c)=>E.apply(state,c),JSON.parse(JSON.stringify(s))),ready)
  const reply=end(built)
  reply.buildings[b.id].health=1
  const lost=E.apply(reply,{type:'basic',action:'jab',actorId:'N:patch',targetId:b.id})
  assert.equal(lost.buildings[b.id],undefined)
  assert.deepEqual(lost.players.S.discardPile,d.builderId||d.kind==='gate'?[]:[cardId])
  E.invariants(lost)
  if (d.kind==='gate') {
    const last=E.apply(end(lost),scrap(active(lost,d.id)))
    assert.deepEqual(last.players.S.discardPile,[cardId])
  }
})

test('Reject forged builder commands, occupied tiles, blocked sight, range and general encroachment atomically',()=>{
  const s=fixture('robots'), cmd=construct('S:architect')
  for (const change of [{actorId:'S:volt'},{actorId:'N:solder'},{actorId:'bad'},
    {actorId:E.general(s,'S').id},{cardId:s.players.S.hand[0]},{buildingId:'weld_station'},
    {energy:0},{hex:p(1,0)},{hex:p(3,-2)},{hex:p(-2,0)},{hex:p(-3,0)},
    {hex:{q:0,r:0,forged:1}},{hex:p(0.5,0)},{hex:null}]) {
    const before=structuredClone(s)
    assert.throws(()=>E.apply(s,{...cmd,...change}))
    assert.deepEqual(s,before)
  }
  const u=s.units[cmd.actorId]
  u.position=p(0,-2)
  assert.throws(()=>E.apply(s,construct(u.id,p(1,-3))),/general|build/i)
  for (const edit of [{health:0,position:null},{stasis:true},{frozen:{untilOwnerTurn:9}},{builtDeployment:1}]) {
    const copy=structuredClone(s)
    Object.assign(copy.units[u.id],edit)
    assert.throws(()=>E.apply(copy,cmd))
    assert.deepEqual(E.legalActions(copy,{mode:'construct',actorId:u.id}),[])
  }
  s.players.S.energy=3
  assert.throws(()=>E.apply(s,cmd),/energy/)
})

test('Cardless builds respect shared caps and cannot be farmed by dismantling. A second deployment restores a use.',()=>{
  let s=placed('living_husk')
  const b=active(s,'living_husk')
  s=E.apply(s,scrap(b))
  assert.deepEqual(s.players.S.discardPile,[])
  assert.throws(()=>E.apply(s,construct('S:grafter')))
  s.units['S:grafter'].deployments=2
  s=E.apply(s,construct('S:grafter'))
  assert.equal(s.units['S:grafter'].builtDeployment,2)
  E.invariants(s)
  s=E.apply(s,construct('S:brood',p(0,1)))
  assert.equal(E.structures(s,'S').length,2)
  s.players.S.energy=6
  const cardId=s.players.S.hand[0]
  s.cardInstances[cardId].definitionId='build_mycel_root'
  assert.throws(()=>E.apply(s,{type:'play',actorId:'S:grafter',cardId,hex:p(0,-1)}),/limit/)
  const copy=structuredClone(s)
  active(copy,'living_husk').builderId='S:brood'
  assert.throws(()=>E.invariants(copy))
})

test('A live building remains valid through builder defeat and still prevents duplicate construction',()=>{
  let s=placed('weld_station')
  const u=s.units['S:solder']
  Object.assign(u,{health:0,position:null,deployAvailableOwnerTurn:6})
  E.invariants(s)
  s=round(s)
  s=E.apply(s,{type:'deploy',unitId:u.id})
  assert.equal(s.units[u.id].deployments,2)
  assert.deepEqual(E.legalActions(s,{mode:'construct',actorId:u.id}),[])
  E.invariants(s)
  s=E.apply(s,scrap(active(s,'weld_station')))
  assert.ok(E.legalActions(s,{mode:'construct',actorId:u.id}).length)
})

test('Card training increases built health only. Unit builds never borrow the signature upgrade.',()=>{
  const {s,action}=prepare(E.CH.snow_bastion)
  s.collectionRules={version:1,rulesId:'fort-test'}
  s.cardInstances[action.cardId].training={stats:{'building.maxHealth':6}}
  s.cardInstances[card(s,'family_cairn')].training={stats:{'building.maxHealth':8}}
  const pair=E.apply(E.apply(s,action),construct('S:cairn',p(0,1)))
  assert.equal(active(pair,'snow_bastion').health,6)
  assert.equal(active(pair,'ice_cairn').health,5)
  E.invariants(pair)
})

test('Signal Press needs two connected crew and power, and cannot stockpile draws',()=>{
  const s=placed('signal_press')
  assert.equal(round(s).players.S.hand.length,5)
  s.units['S:volt'].position=p(0,1)
  const powered=round(s)
  assert.equal(powered.players.S.hand.length,6)
  assert.equal(round(powered).players.S.hand.length,6)
  s.units['S:architect'].position=p(-1,3)
  s.units['S:solder'].position=p(-3,2)
  assert.equal(round(s).players.S.hand.length,5)
})

test('Weld Station needs power, repairs a neighbor up to max and cannot heal itself',()=>{
  const s=fixture('robots',['build_arc_turret'])
  const turret=E.apply(s,{type:'play',actorId:'S:architect',cardId:card(s,'build_arc_turret'),hex:p(0,1)})
  const pair=E.apply(turret,construct('S:solder'))
  active(pair,'arc_turret').health=2
  active(pair,'weld_station').health=1
  assert.equal(active(round(pair),'arc_turret').health,2)
  pair.units['S:volt'].position=p(0,2)
  const repaired=round(pair)
  assert.equal(active(repaired,'arc_turret').health,4)
  assert.equal(active(repaired,'weld_station').health,1)
  assert.equal(active(round(repaired),'arc_turret').health,5)
})

test('Fang Bloom spends one Spore on a single visible crew with stable ties. Shields absorb damage.',()=>{
  const s=placed('fang_bloom'), patch=s.units['N:patch'], loom=s.units['N:loom']
  patch.spores=2
  loom.spores=1
  loom.shield=1
  const bitten=round(s)
  assert.equal(bitten.units[loom.id].spores,0)
  assert.equal(bitten.units[loom.id].health,loom.health-1)
  assert.equal(bitten.units[patch.id].spores,2)
  assert.equal(bitten.units[patch.id].health,patch.health)
  patch.spores=0
  loom.position=p(0,-3)
  assert.equal(round(s).units[loom.id].spores,1)
})

test('Tendril Pit uses one Spore, blocks the next Move and leaves attacks available',()=>{
  let s=placed('tendril_pit')
  s.units['N:patch'].spores=1
  s=round(s)
  assert.equal(s.units['N:patch'].spores,0)
  s=end(s)
  assert.ok(E.rooted(s,s.units['N:patch']))
  assert.deepEqual(E.legalActions(s,{mode:'step',actorId:'N:patch'}),[])
  assert.ok(E.legalActions(s,{mode:'jab',actorId:'N:patch'}).length)
  s=end(s)
  assert.equal(s.units['N:patch'].root,null)
})

test('Shell Nursery shields wounded neighbors only, respecting the shield cap',()=>{
  const s=placed('shell_nursery')
  s.units['S:grafter'].health--
  s.units['S:grafter'].shield=2
  s.units['S:prism'].health--
  const n=round(s)
  assert.equal(n.units['S:grafter'].shield,3)
  assert.equal(n.units['S:brood'].shield,0)
  assert.equal(n.units['S:prism'].shield,0)
  assert.equal(round(n).units['S:grafter'].shield,3)
})

test('Brood Lantern requires two visible Spores, does not spend them and cannot draw above six',()=>{
  const s=placed('brood_lantern'), t=s.units['N:patch']
  t.spores=1
  assert.equal(round(s).players.S.hand.length,5)
  t.spores=2
  const n=round(s)
  assert.equal(n.players.S.hand.length,6)
  assert.equal(n.units[t.id].spores,2)
  assert.equal(round(n).players.S.hand.length,6)
  t.position=p(3,0)
  assert.equal(E.los(s,center,t.position),false)
  assert.equal(round(s).players.S.hand.length,5)
})

test('Nut Granary requires a keeper and preserves the team tunnel while capping Acorns',()=>{
  const s=placed('nut_granary')
  const tunnel=[p(0,2),p(1,1)]
  s.family.bramblefolk={S:{acorns:2,tunnel,trap:null,tripTurn:0}}
  const n=round(s)
  assert.equal(n.family.bramblefolk.S.acorns,3)
  assert.deepEqual(n.family.bramblefolk.S.tunnel,tunnel)
  assert.equal(round(n).family.bramblefolk.S.acorns,3)
  s.units['S:hazel'].position=p(-1,3)
  s.units['S:waykeeper'].position=p(-3,2)
  assert.equal(round(s).family.bramblefolk.S.acorns,2)
})

test('Quill Ballista selects only a visible crew adjacent to a friendly crew',()=>{
  const s=placed('quill_ballista'), t=s.units['N:patch']
  assert.equal(round(s).units[t.id].health,t.health)
  s.units['S:pip'].position=p(0,1)
  const shot=round(s)
  assert.equal(shot.units[t.id].health,t.health-2)
  assert.equal(shot.units['N:loom'].health,s.units['N:loom'].health)
  t.position=p(3,0)
  s.units['S:pip'].position=p(2,1)
  assert.equal(round(s).units[t.id].health,t.health)
})

test('Briar Fence hits each adjacent enemy crew once, excluding allies and generals',()=>{
  const s=placed('briar_fence')
  const n=round(s)
  for (const u of E.alive(s)) {
    const hit=['N:loom','N:patch'].includes(u.id)
    assert.equal(n.units[u.id].health,u.health-Number(hit))
  }
  assert.equal(n.events.filter(e=>e.type==='damage' && e.sourceId===active(n,'briar_fence').id).length,2)
})

test('Field Kitchen rewards an actual full recovery and prioritizes missing health',()=>{
  const s=placed('field_kitchen')
  assert.equal(round(s).family.bramblefolk?.S?.acorns??0,0)
  s.units['S:hazel'].health-=3
  s.units['S:waykeeper'].health--
  const n=round(s)
  assert.equal(n.units['S:hazel'].health,s.units['S:hazel'].health+2)
  assert.equal(n.units['S:waykeeper'].health,s.units['S:waykeeper'].health)
  assert.equal(n.family.bramblefolk?.S?.acorns??0,0)
  n.units['S:waykeeper'].position=p(-1,3)
  assert.equal(round(n).family.bramblefolk.S.acorns,1)
})

test('Rime Spire skips Warm and Frozen crew and applies one Chill to one nearest target',()=>{
  const s=placed('rime_spire')
  const t=s.units['N:loom']
  const n=round(s)
  assert.equal(n.units[t.id].chill,1)
  assert.equal(n.units['N:patch'].chill,0)
  t.warm={untilOwnerTurn:7}
  const protectedState=round(s)
  assert.equal(protectedState.units[t.id].chill,0)
  assert.equal(protectedState.units['N:patch'].chill,1)
  t.warm=null
  t.frozen={untilOwnerTurn:7}
  assert.equal(round(s).units['N:patch'].chill,1)
})

test('Shard Mortar checks cold after turn-end decay, honors cover and thaws a wounded Frozen survivor',()=>{
  const s=placed('shard_mortar'), t=s.units['N:patch']
  t.chill=1
  assert.equal(round(s).units[t.id].health,t.health)
  t.chill=2
  assert.equal(round(s).units[t.id].health,t.health-2)
  t.position=p(3,0)
  assert.equal(round(s).units[t.id].health,t.health)
  t.position=p(1,0)
  t.chill=0
  t.frozen={untilOwnerTurn:7}
  const n=round(s)
  assert.equal(n.units[t.id].health,t.health-2)
  assert.equal(n.units[t.id].frozen,null)
  assert.ok(E.warmed(n,n.units[t.id]))
})

test('Hearth Lodge thaws and heals adjacent cold crew only',()=>{
  const s=end(placed('hearth_lodge'))
  for (const id of ['S:cairn','S:whiteout','S:hail']) s.units[id].health--
  s.units['S:cairn'].frozen={untilOwnerTurn:6}
  s.units['S:hail'].chill=2
  const n=end(s)
  assert.equal(n.units['S:cairn'].frozen,null)
  assert.ok(E.warmed(n,n.units['S:cairn']))
  assert.equal(n.units['S:cairn'].health,s.units['S:cairn'].health+1)
  assert.equal(n.units['S:whiteout'].health,s.units['S:whiteout'].health)
  assert.equal(n.units['S:hail'].chill,2)
})

test('Snow Bastion picks lowest current health among unshielded neighbors and will not stack',()=>{
  const s=placed('snow_bastion')
  const n=round(s)
  assert.equal(n.units['S:whiteout'].shield,2)
  assert.equal(n.units['S:cairn'].shield,0)
  const again=round(n)
  assert.equal(again.units['S:whiteout'].shield,2)
  assert.equal(again.units['S:cairn'].shield,2)
})

test('Weather Station draws only while tended and uncontested',()=>{
  const s=placed('weather_station')
  assert.equal(round(s).players.S.hand.length,5)
  s.units['N:loom'].position=p(0,-3)
  s.units['N:patch'].position=p(3,0)
  const n=round(s)
  assert.equal(n.players.S.hand.length,6)
  assert.equal(round(n).players.S.hand.length,6)
  s.units['S:whiteout'].position=p(-1,3)
  s.units['S:cairn'].position=p(-3,2)
  assert.equal(round(s).players.S.hand.length,5)
})

test('Ice Cairn guards engaged neighbors only',()=>{
  const s=placed('ice_cairn')
  s.units['N:patch'].position=p(0,1)
  const n=round(s)
  assert.equal(n.units['S:cairn'].shield,1)
  assert.equal(n.units['S:whiteout'].shield,0)
})

test('Hail Bell chills each adjacent enemy once, respects Warmth and never affects friendly units',()=>{
  const s=placed('hail_bell')
  const n=round(s)
  for (const u of E.alive(n))
    assert.equal(u.chill||0,Number(['N:loom','N:patch'].includes(u.id)))
  s.units['N:loom'].warm={untilOwnerTurn:7}
  assert.equal(round(s).units['N:loom'].chill,0)
})

for (const d of C.buildings.filter(b=>b.builderId)) test(d.builderId+' can still play the normal family signature while the building stands',()=>{
  let s=placed(d.id)
  const actorId='S:'+d.builderId, cardId=card(s,'family_'+d.builderId)
  const player=s.players.S
  if (!player.hand.includes(cardId)) {
    player.drawPile[player.drawPile.indexOf(cardId)]=player.hand[0]
    player.hand[0]=cardId
  }
  // Give each specialist a valid target after construction.
  if (d.builderId==='hazel') s.units['S:waykeeper'].health-=2
  if (d.builderId==='grafter') {
    s.units['S:prism'].position=p(-1,2)
    s.units['S:brood'].position=p(-3,2)
  }
  if (d.builderId==='solder') s.units['S:volt'].position=p(-1,3)
  if (player.energy<E.CA['family_'+d.builderId].energy) s=round(s)
  const [order]=E.legalActions(s,{cardId,actorId})
  assert.equal(order?.type,'play')
  const n=E.apply(s,order)
  assert.ok(active(n,d.id))
  assert.ok(n.players.S.discardPile.includes(cardId))
  assert.equal(n.units[actorId].builtDeployment,1)
  E.invariants(n)
})

test('Siege Cannon needs power and one energy per shot, has one shot per turn and cannot hit generals',()=>{
  const s=round(placed('siege_cannon')), b=active(s,'siege_cannon')
  const fire={type:'structure',action:'fire',buildingId:b.id,actorId:b.id,targetId:'N:patch'}
  assert.throws(()=>E.apply(s,fire),/power/)
  s.units['S:volt'].position=p(0,1)
  E.general(s,'N').position=p(0,-3)
  assert.throws(()=>E.apply(s,{...fire,targetId:E.general(s,'N').id}))
  s.units['N:loom'].position=p(3,0)
  assert.throws(()=>E.apply(s,{...fire,targetId:'N:loom'}))
  const n=E.apply(s,fire)
  assert.equal(n.players.S.energy,s.players.S.energy-1)
  assert.equal(n.units['N:patch'].health,s.units['N:patch'].health-3)
  assert.throws(()=>E.apply(n,fire),/already/)
  E.invariants(n)
})

test('Living Husk blocks immediately, withers after two active owner turns and leaves no discarded card',()=>{
  const s=placed('living_husk')
  const one=round(s), two=round(one), expired=round(two)
  assert.equal(E.free(s,center),false)
  assert.equal(E.free(one,center),false)
  assert.equal(E.free(two,center),false)
  assert.ok(E.free(expired,center))
  assert.equal(expired.players.S.discardPile.length,0)
  E.invariants(expired)
})

test('Decoy Drey reacts to the first adjacent landing after construction and consumes itself',()=>{
  const s=placed('decoy_drey')
  s.units['N:patch'].position=p(1,1)
  const step={type:'basic',action:'step',actorId:'N:patch',path:[p(1,0)]}
  const tooSoon=E.apply(end(s),step)
  assert.ok(active(tooSoon,'decoy_drey'))
  assert.equal(tooSoon.units['N:patch'].health,s.units['N:patch'].health)
  const n=E.apply(end(round(s)),step)
  assert.equal(n.units['N:patch'].health,s.units['N:patch'].health-2)
  assert.equal(active(n,'decoy_drey'),undefined)
  assert.deepEqual(n.players.S.discardPile,[])
  E.invariants(n)
})

test('North can construct from the legal preview without leaking state or changing the opposing hand',()=>{
  const s=end(fixture('aliens'))
  const before=structuredClone(s)
  const [row]=E.legalActions(s,{actorId:'N:solder',mode:'construct',withStates:true})
  assert.deepEqual(s,before)
  assert.equal(row.action.type,'construct')
  assert.deepEqual(E.apply(s,row.action,{record:false}),row.state)
  const b=E.at(row.state,row.action.hex)
  assert.equal(b.builderId,'N:solder')
  assert.equal(b.team,'N')
  assert.deepEqual(row.state.players.S.hand,s.players.S.hand)
  assert.deepEqual(row.state.players.N.hand,s.players.N.hand)
  E.invariants(row.state)
})
