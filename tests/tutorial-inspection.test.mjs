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
