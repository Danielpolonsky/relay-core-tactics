import test from 'node:test'
import assert from 'node:assert/strict'
import * as E from '../dist/engine.js'
import {encodeReplay,decodeReplay,checkSavedBattle} from '../dist/portable-replay.js'
import {createSearchState,botVisibleKey,evaluate} from '../dist/bot.js'
import {validateBattleCommand} from '../server/battle-command-schema.mjs'
import {compatibleRoom,friendChoices} from '../dist/family/online-rules.js'
import raw from '../dist/content.json' with {type:'json'}
const C=E.configureClient(raw)
const end=s=>E.apply(s,{type:'end'})
const round=s=>end(end(s))
const byFaction=f=>C.buildings.filter(b=>b.faction===f)
const plans=f=>C.cards.filter(c=>c.kind==='common'&&c.faction===f&&c.effect.handler==='build')
function deck(f,ids=[]){
 const builders=byFaction(f).map(d=>d.builderId).filter(Boolean)
 const characters=[...new Set([...builders,...C.characters.filter(c=>c.active&&c.faction===f).map(c=>c.id)])].slice(0,4)
 const commonCards=[...ids,...C.assaultPresets[0].commonCards].slice(0,10)
 return {characters,commonCards,faction:f}
}
function fixture(d,team,seed=3,extra={}){
 return E.createMatch({objective:'assault',mode:'local',firstTeam:team,south:d,north:d,seed,...extra})
}
function replay(initial,s){
 checkSavedBattle(initial,s)
 const {initial:from,commands}=decodeReplay(encodeReplay(initial,s))
 const next=commands.reduce((board,cmd)=>E.apply(board,cmd),from)
 assert.deepEqual(JSON.parse(JSON.stringify(next.buildings)),JSON.parse(JSON.stringify(s.buildings)))
 assert.equal(next.contentHash,s.contentHash)
 assert.deepEqual(next.players,s.players)
 E.invariants(next)
}
function zones(s,t){
 const p=s.players[t],ids=[...p.discardPile,...p.drawPile,...p.hand,...new Set(E.structures(s,t).map(b=>b.cardId).filter(Boolean))]
 assert.equal(ids.length,14)
 assert.equal(new Set(ids).size,14)
 assert(ids.every(id=>s.cardInstances[id].owner===t))
}
for(const f of Object.keys(C.rules.buildingLimits)){
 test(f+' • five standalone cards, two builders, ten shared slots, no cross-faction plans',()=>{
  const cards=plans(f)
  assert.equal(cards.length,5)
  assert.equal(new Set(cards.map(d=>d.effect.buildingId)).size,5)
  assert.equal(byFaction(f).length,7)
  assert.equal(new Set(byFaction(f).map(b=>b.builderId).filter(Boolean)).size,2)
  assert.throws(()=>E.validateDeck(deck(f,cards.map(c=>c.id))),/four building/)
  for(const c of cards){
   E.validateDeck(deck(f,[c.id,c.id]))
   assert.throws(()=>E.validateDeck(deck(f,[c.id,c.id,c.id])),/two copies/)
   assert.throws(()=>E.validateDeck(deck(f==='robots'?'aliens':'robots',[c.id])),/faction/)
  }
 })
 for(const t of ['S','N']){
  for(const d of byFaction(f).filter(d=>d.builderId))test(t+' • '+d.id+' builder, wire, bot, recovery and discard',()=>{
   const initial=fixture(deck(f),t)
   const s=round(round(initial)),actorId=t+':'+d.builderId,p=s.players[t]
   const [cmd]=E.legalActions(s,{mode:'construct',actorId})
   assert(cmd)
   const raw=JSON.stringify(s)
   assert.throws(()=>validateBattleCommand({...cmd,cardId:'fake'}))
   for(const invalid of [{actorId:E.other(t)+':'+d.builderId},{hex:s.units[actorId].position},{hex:{q:10,r:10}},{hex:{...cmd.hex,other:1}},{cardId:p.hand[0]}]){
    assert.throws(()=>E.apply(s,{...cmd,...invalid}))
   }
   assert.equal(JSON.stringify(s),raw)
   const next=E.apply(s,validateBattleCommand(cmd)),b=E.at(next,cmd.hex)
   assert.equal(next.players[t].energy,p.energy-d.energy)
   assert.equal(b.characterId,d.id)
   assert.equal(b.builderId,actorId)
   assert.equal(b.cardId,null)
   assert.equal(E.buildingActive(next,b),false)
   E.invariants(next);zones(next,t)
   const enemy=end(next)
   assert(botVisibleKey(enemy))
   assert(Number.isFinite(evaluate(createSearchState(enemy),E.other(t))))
   const active=end(enemy)
   assert.equal(E.buildingActive(active,active.buildings[b.id]),true)
   const gone=E.apply(active,{type:'structure',action:'dismantle',buildingId:b.id,actorId:b.id})
   assert(!gone.buildings[b.id])
   assert.deepEqual(E.legalActions(gone,{mode:'construct',actorId}),[])
   assert.throws(()=>E.apply(gone,cmd))
   zones(gone,t)
   replay(initial,gone)
  })
  for(const c of plans(f))test(t+' • '+c.id+' deck, placement, activation, removal and portable replay',()=>{
   const d=deck(f,[c.id])
   let initial,id
   for(let seed=1;seed<80&&!id;seed++){
    initial=fixture(d,t,seed)
    id=initial.players[t].hand.find(i=>initial.cardInstances[i].definitionId===c.id)
   }
   assert(id)
   const s=round(round(initial))
   const [cmd]=E.legalActions(s,{mode:'printed',cardId:id,actorId:t+':'+d.characters[0]})
   assert(cmd)
   const next=E.apply(s,validateBattleCommand(cmd))
   const bs=E.structures(next,t)
   assert.equal(bs.length,c.effect.count??1)
   assert.equal(next.players[t].energy,s.players[t].energy-c.energy)
   assert(bs.every(b=>b.cardId===id&&b.characterId===c.effect.buildingId&&!E.buildingActive(next,b)))
   zones(next,t);E.invariants(next)
   let active=round(next)
   for(const b of bs){
    assert(E.buildingActive(active,b))
    active=E.apply(active,{type:'structure',action:'dismantle',buildingId:b.id,actorId:b.id})
    E.invariants(active);zones(active,t)
   }
   assert.equal(active.players[t].discardPile.filter(x=>x===id).length,1)
   replay(initial,active)
  })
 }
}
test('Pre-expansion family room and recordings stay on their original rules, including on rejection',()=>{
 const old={familyVersion:1,contentHash:'99fc26f3',objective:'assault',mapId:'atrium',phase:'lobby'}
 assert(compatibleRoom(old))
 assert.equal(E.withLegacy(()=>E.CONTENT_HASH),'5d87727e')
 const now=E.CONTENT_HASH
 const prior=E.withMatchRules(old,()=>fixture(deck('robots'),'S'))
 assert.equal(prior.contentHash,old.contentHash)
 const s=round(round(prior))
 assert.deepEqual(E.legalActions(s,{mode:'construct'}),[])
 assert.throws(()=>E.apply(s,{type:'construct',actorId:'S:solder',hex:{q:0,r:0}}))
 assert.equal(E.CONTENT_HASH,now)
 assert.equal(friendChoices(old,[deck('robots'),deck('robots',['build_signal_press'])]).length,1)
 replay(prior,s)
 assert(!E.compatibleContent({...s,contentHash:'invalid'}))
})
