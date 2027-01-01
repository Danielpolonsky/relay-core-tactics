import test from 'node:test'
import assert from 'node:assert/strict'
import catalog from '../dist/content.json' with { type: 'json' }
import { RARITY_META, getRarityMeta } from '../dist/rarity.js'
import { crewCard, orderCard } from '../dist/ferry/cards.js'
import { setCollectionLevels, collectionFace } from '../dist/ferry/collection.js'
import { levelFrameHint } from '../dist/ferry/insignia.js'
import { newCollection, applyCommand } from '../dist/progression/collection.js'
import { releaseProgressionCatalog } from '../server/progression-catalog.mjs'

const patch = catalog.characters.find(unit => unit.id === 'patch')
const dash = catalog.cards.find(card => card.id === 'cmd_dash')

test('level 2 adds one engraving to every card without replacing any level 1 art, rarity, pips or cost', () => {
  for (const def of [...catalog.characters,...catalog.generals,...catalog.cards]) {
    const face = level => def.energy != null ? orderCard(def,def.energy,undefined,level) :
      crewCard(def,def.deploymentCost,undefined,2,level)
    const base = face(), gold = face(2)
    assert.equal(face(1),base,def.id)
    assert.equal(face(15),gold,def.id)
    assert.equal(gold.match(/class="ferry-card-gold"/g)?.length,1,def.id)
    assert.match(gold,/aria-label="[^"]+, Gold frame"/)
    const stripped = gold.replace(' data-finish="gold"','').replace(', Gold frame"','"')
      .replace(/<g class="ferry-card-gold">.*?(?=<g class="ferry-card-pennant")/s,'')
    assert.equal(stripped,base,def.id)
  }
})

test('upgrading a Dash earns a permanent frame from its own level, without issuing rewards or revealing locked cards', () => {
  const rules = releaseProgressionCatalog()
  let profile = newCollection(rules,{starters:[patch.id,dash.id]})
  profile.items[dash.id].copies = 2
  const priorDocument = globalThis.document
  let calls = 0
  setCollectionLevels(id => {
    calls++
    return profile.items[id]?.level
  })
  try {
    globalThis.document = {body:{classList:{contains:key=>key==='ferry-ui'}}}
    const render = () => collectionFace(dash)
    const note = () => levelFrameHint(profile.items[dash.id].level)
    assert.doesNotMatch(render(),/data-finish=/)
    assert.match(note(),/Level 2 unlocks a gold frame/)
    const upgrade = {type:'upgrade',id:dash.id}
    const before = structuredClone(profile)
    profile = applyCommand(rules,profile,upgrade)
    assert.equal(profile.items[dash.id].copies,0)
    assert.deepEqual(profile.wildcards,before.wildcards)
    assert.match(note(),/Gold frame unlocked at level 2/)
    const gilded = render()
    assert.match(gilded,/data-finish="gold"/)
    assert.doesNotMatch(collectionFace(patch),/data-finish=/)
    const reads = calls
    assert.doesNotMatch(collectionFace(dash,1,true),/Dash|cmd_dash|data-finish=/)
    assert.equal(calls,reads)
    assert.throws(()=>applyCommand(rules,profile,upgrade),/Not enough copies/)
    profile = JSON.parse(JSON.stringify(profile))
    assert.equal(render(),gilded)
    profile = before
    assert.doesNotMatch(render(),/data-finish=/)
  } finally {
    setCollectionLevels(null)
    if (priorDocument===undefined) delete globalThis.document
    else globalThis.document = priorDocument
  }
})

test('R01 keeps the five tier shapes on both hands', () => {
  const shapes = new Set()
  for (const {id,label} of Object.values(RARITY_META)) {
    const crew = crewCard(patch, 1, label, 2)
    const order = orderCard(dash, 1, label)
    assert.ok(crew.includes('data-rarity="'+id+'"') && order.includes('data-rarity="'+id+'"'))
    const crest = html => html.match(/class="ferry-card-pennant"[^>]*>.*?fill="#211c25" d="([^"]+)"/)[1]
    assert.equal(crest(crew), crest(order))
    shapes.add(crest(crew))
  }
  assert.equal(shapes.size, 5)
})

test('a free reserve still has a seal, exhausted units and collection items can omit it', () => {
  for (const lives of [0,1,2]) {
    const html = crewCard(patch, 0, 'Common', lives)
    assert.match(html, /class="ferry-card-cost"[^>]*>0</)
    assert.equal(html.match(/fill="#fff0bc"/g)?.length ?? 0, lives)
    assert.equal(html.match(/fill="#60535b"/g)?.length ?? 0, 2-lives)
  }
  const html = crewCard(patch, null, null, null)
  assert.doesNotMatch(html,/ferry-card-(cost|lives)/)
  assert.match(orderCard(dash, 0), /class="ferry-card-cost"[^>]*>0</)
})

for(const [version,orders,count] of [['legacy',catalog.cards.filter(c=>!c.fort&&(c.kind==='common'||c.legacy)),186],['active',catalog.cards.filter(c=>!c.fort&&!c.legacy),182]])test(version+' orders have distinct illustrated scenes and real rarity', () => {
  assert.equal(orders.length,count)
  const scenes=new Set()
  for(const card of orders){
    const html=orderCard(card,card.energy)
    assert.ok(html.includes('data-rarity="'+getRarityMeta('card',card.id).id+'"'),card.id)
    assert.ok(html.includes('data-cost="'+card.energy+'"'),card.id)
    const art=html.match(/fc-oil fc-sheet-[0-9]\b[^>]*><div class="ferry-card-subject" style="background-position:[^"]+"/)?.[0]
    assert.ok(art,card.id+' needs an action painting')
    assert.ok(!scenes.has(art),card.id+' repeats another illustration')
    scenes.add(art)
  }
})

test('all crew and generals have an individual portrait in the approved card frame', () => {
  const portraits=new Set()
  for (const unit of [...catalog.characters,...catalog.generals]) {
    const html=crewCard(unit,unit.deploymentCost)
    assert.ok(html.includes('data-rarity="'+getRarityMeta('unit',unit.id).id+'"'),unit.id)
    const portrait=html.match(/fc-oil fc-sheet-\d+[^>]*><div class="ferry-card-subject" style="background-position:[^"]+"/)?.[0]
    assert.ok(portrait && !portraits.has(portrait),unit.id+' needs a distinct portrait')
    portraits.add(portrait)
  }
})

test('the caller owns the interactive button and labels stay plain text', () => {
  const name='Dash <img src=x> & "Thunder"'
  const html=orderCard({...dash,name},2,'Uncommon')
  assert.doesNotMatch(html,/<button|<img|<script/)
  assert.match(html,/Dash &lt;img src=x&gt; &amp; &quot;Thunder&quot;/)
})
