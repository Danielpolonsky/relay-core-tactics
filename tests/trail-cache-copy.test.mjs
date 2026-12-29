import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as E from '../dist/engine.js'
import {createKeywords,displayBuilding} from '../dist/keywords.js'

const content=E.configureClient(JSON.parse(readFileSync(new URL('../dist/content.json',import.meta.url))))
test('Trail Cache explains the faction bonus without changing printed content',()=>{
 const original=structuredClone(E.CH.acorn_cache)
 const shown=displayBuilding(E.CH.acorn_cache)
 assert.match(shown.text,/Bramblefolk crew.*one extra hex/)
 assert.doesNotMatch(shown.text,/maximum 3/)
 assert.deepEqual(shown.points,[shown.text])
 assert.equal(createKeywords(content).glossary.building_acorn_cache[1],
  '2 health. '+shown.text+' Build within 2 of crew; active next own turn start.')
 assert.deepEqual(E.CH.acorn_cache,original)
})

test('A ready Trail Cache extends Pip to four hexes while neutral Dart stays at three',()=>{
 const preset=E.C.assaultPresets.find(p=>p.id==='assault_bramble_paths')
 const deck=E.completeDeck({...preset,characters:['waykeeper','scrapper','dart','pip']})
 for(const actorId of ['S:pip','S:dart']){
  let s=E.createMatch({mode:'local',objective:'assault',deploymentMode:'paid',mapId:'depot',south:deck,north:deck,seed:1})
  const cardId=s.players.S.hand.find(id=>s.cardInstances[id].definitionId==='build_acorn_cache')
  s=E.apply(s,{type:'deploy',unitId:actorId,hex:{q:-1,r:3}})
  s=E.apply(s,{type:'play',mode:'printed',actorId,cardId,hex:{q:-1,r:4}})
  assert.equal(E.moveRange(s,s.units[actorId]),3)
  s=E.apply(E.apply(s,{type:'end'}),{type:'end'})
  const expected=actorId==='S:pip'?4:3
  assert.equal(E.moveRange(s,s.units[actorId]),expected)
  const moves=E.legalActions(s,{mode:'step',actorId})
  assert.equal(Math.max(...moves.map(m=>E.dist(s.units[actorId].position,m.path.at(-1)))),expected)
 }
})
