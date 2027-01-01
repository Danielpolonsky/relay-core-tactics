import test from 'node:test'
import assert from 'node:assert/strict'
import content from '../dist/content.json' with {type:'json'}
import * as E from '../dist/engine.js'
import {collectionDetail} from '../dist/ferry/collection.js'

E.configureClient(content)
const facts = html => [...html.matchAll(/data-part="([^"]+)"/g)].map(m => m[1])

test('the Kiro lesson can focus two independent stat pairs without lighting shield', () => {
  const detailStats = Object.freeze([['HP','4 / 4'],['Shield','0 / 3'],['Move',3],['Attack',1],['Range',1]])
  const html = collectionDetail({guided:true,id:'zip', title:'Kiro', detailStats, extra:'<p>In play</p>'})
  assert.deepEqual(facts(html), ['health','shield','move','attack','range'])
  assert.match(html,/class="fd-ability"/)
  assert.match(html,/class="fd-live"/)
  const reserve = collectionDetail({guided:true,id:'zip', title:'Kiro', detailStats:detailStats.slice(2), cost:2, extra:'<p>Two lives</p>'})
  assert.deepEqual(facts(reserve), ['move','attack','range','cost'])
  assert.match(reserve,/class="fc-notes fd-status"/)
})

test('opening the same building repeatedly keeps a single target for health and leaves source stats intact', () => {
  for (const def of Object.values(E.CH).filter(u => u.isBuilding)) {
    const input = {id:def.id,title:def.name,priceLabel:'1 / '+def.maxHealth+' HP',detailStats:Object.freeze([])}
    for (let i=0;i<2;i++) assert.deepEqual(facts(collectionDetail(input)),['health'],def.name)
  }
})

test('all printed cards retain a single focus target per cost, owner and targeting rule', () => {
  for (const def of content.cards) {
    const html=collectionDetail({guided:true,id:def.id,title:def.name,owner:'Crew',cost:def.energy,printedCost:def.energy,target:'Target'})
    assert.deepEqual(facts(html), ['cost','owner','target'], def.id)
  }
})

test('every current card has its own full painting, the twelve new building plans included',async()=>{
 const {painting,paintingSlot}=await import('../dist/ferry/cards.js')
 const all=[...content.generals,...content.characters,...content.cards].filter(c=>!c.legacy)
 assert.equal(all.length,288)
 const current=all
 assert.equal(all.filter(c=>c.fort).length,12)
 const images=new Set()
 for(const c of current){
  const html=collectionDetail({id:c.id,title:c.name,rule:c.text||''})
  const art=painting(c.id)
  const {page,x,y}=paintingSlot(c.id)
  assert.ok(art.includes('fc-sheet-'+page)&&html.includes('href="ferry/mantle-cards-'+page+'.webp"'),c.id)
  assert.ok(html.includes(`viewBox="${x} ${y} 288 288"`),c.id)
  assert.doesNotMatch(html,/<foreignObject/i,c.id)
  assert.ok(html.includes('fc-detail herald-card'),c.id)
  images.add(art)
 }
 assert.equal(images.size,current.length)
})

test('inspecting a general during a lesson preserves live health, shield and ability cost',()=>{
 for(const general of content.generals){
  const html=collectionDetail({guided:true,id:general.id,title:general.name,
   detailStats:[['HP','1 / 12'],['Shield','0 / 2'],['Move',1],['Attack',1],['Range',1]],rule:general.ability.text})
  assert.match(html,/class="fc-detail herald-card"/)
  assert.ok(html.includes(general.ability.name))
  assert.ok(html.includes('Ability cost, '+general.ability.energy+' energy'))
  assert.match(html,/>1\/12</)
  assert.match(html,/>0\/2</)
  assert.doesNotMatch(html,/null energy|undefined energy|· Passive/)
 }
})
