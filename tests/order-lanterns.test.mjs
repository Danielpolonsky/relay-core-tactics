import test from 'node:test'
import assert from 'node:assert/strict'
import content from '../dist/content.json' with {type:'json'}
import * as E from '../dist/engine.js'
import {orderLamps,collectionDetail} from '../dist/ferry/collection.js'

E.configureClient(content)
const card=id=>content.cards.find(c=>c.id===id)
const lamps=(id,target='')=>orderLamps(card(id),card(id).assaultText||card(id).text,target)

test('order lanterns state the current rule, never a stale effect number',()=>{
  assert.deepEqual(lamps('sig_volt_arc','Enemy within 3'),[['Damage','3'],['Adjacent','1'],['Range',3]])
  // Assault prints 3 hexes while the card's base effect still says 1.
  assert.deepEqual(lamps('sig_snatch'),[['Shield','1'],['Move','3']])
  assert.deepEqual(lamps('cmd_strike','Enemy adjacent'),[['Damage','2+'],['Range',1]])
  assert.deepEqual(orderLamps(card('sig_volt_arc'),'Changed rule.','Self'),[])
})

test('every lantern number appears in its rule and leaves room for range',()=>{
  for(const def of content.cards){
    const rule=def.assaultText||def.text,found=orderLamps(def,rule,'within '+def.effect?.range)
    assert.ok(found.length<=4,def.id)
    for(const [name,n] of found)if(name!=='Range')assert.ok(rule.includes(String(n).replace('+','')),def.id+' '+name)
  }
})

test('the faction frame shows a fielded crew cost without adding a tutorial target',()=>{
  const html=collectionDetail({id:'zip',title:'Kiro',detailStats:[['HP','2 / 4'],['Shield','0 / 3'],['Move',3],['Attack',1],['Range',1]]})
  assert.match(html,/class="hf-cost" aria-label="2 energy">2</)
  assert.doesNotMatch(html,/data-part="cost"/)
  assert.match(collectionDetail({id:'zip',title:'Kiro',detailStats:[['Health',4]]}),/data-part="cost"/)
  assert.match(html,/data-part="shield"[^>]*data-out/)
  assert.doesNotMatch(html,/data-part="health"[^>]*data-out/)
})
