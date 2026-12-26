import test from 'node:test'
import assert from 'node:assert/strict'
import content from '../dist/content.json' with {type:'json'}
import * as engine from '../dist/engine.js'
import {TRACKS,firstChallengeFaction} from '../dist/progression/campaign.js'
import {starterTrialOptions} from '../dist/campaign/starter-codex.js'

engine.configure(content)
for(const t of TRACKS){
 test('A '+t.faction+' trial uses the current Campaign deck with no progression',()=>{
  const options=starterTrialOptions(content,t.faction),authored=content.assaultPresets.find(d=>d.id===t.deckId)
  assert.notEqual(options.south,authored)
  assert.deepEqual(options.south,authored)
  const target=firstChallengeFaction(t.faction)
  const rival=TRACKS.find(track=>track.faction===target).opponents[0]
  assert.deepEqual(options.north,content.assaultPresets.find(d=>d.id===rival.deckId))
  assert.equal(options.difficulty,rival.difficulty)
  assert.equal(options.mapId,rival.mapId)
  const start=engine.createMatch(options)
  engine.invariants(start)
  assert.equal(start.players.S.faction,t.faction)
  assert.notEqual(start.players.N.faction,t.faction)
  assert.equal(start.players.N.faction,target)
  assert.equal(start.mode,'solo')
  assert.equal(start.activeTeam,'S')
  assert.equal(start.deploymentMode,'paid')
  assert.equal(start.collectionRules,undefined)
  assert.equal(start.arenaRun,undefined)
  assert.equal(start.campaignRun,undefined)
  assert.equal(start.cabinetRun,undefined)
  assert.deepEqual(start.players.S.characterIds,authored.characters)
  if(t.faction==='frost'){
   assert.equal(authored.id,'assault_frost_hail')
   assert.ok(start.units['S:hail'])
   assert.ok(Object.values(start.cardInstances).some(c=>c.definitionId==='sig_hail_storm'))
  }
  const end=engine.apply(start,{type:'concede',team:'S'})
  assert.equal(end.winner,'N')
  assert.equal(end.phase,'ended')
  const retry=engine.createMatch(starterTrialOptions(content,t.faction))
  assert.deepEqual(retry,start)
 })
}
test('Unknown trial IDs and unavailable presets never fall back to a different faction',()=>{
 for(const id of [null,'constructor','__proto__','assault_frost_hail','frost#campaign'])assert.equal(starterTrialOptions(content,id),null)
 assert.equal(starterTrialOptions({...content,assaultPresets:[]},'frost'),null)
})
