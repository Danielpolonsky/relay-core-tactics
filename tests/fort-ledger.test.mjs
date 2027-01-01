import test from 'node:test'
import assert from 'node:assert/strict'
import content from '../dist/content.json' with {type:'json'}
import design from '../dist/campaign/catalog.private.json' with {type:'json'}
import evidence from '../server/progression-evidence.json' with {type:'json'}
import * as E from '../dist/engine.js'
import {legacyContent} from '../dist/family/catalog.js'
import {getRarity} from '../dist/rarity.js'
import {compileRelease,compileStagingCatalog,ENGINE_HOOKS} from '../dist/progression/release.js'
import {familyCatalog} from '../dist/progression/family-economy.js'
import {familyRequirements} from '../dist/progression/family-proof.js'
import {applyCommand,depositCopies,migrateStarters,payTraining,validateCollection,viewItem} from '../dist/progression/collection.js'
import {unlockCost,upgradeGold} from '../dist/progression/economy.js'
import {createOwnershipPolicy} from '../dist/progression/ownership.js'
import {poolFor} from '../server/collection-rewards.mjs'
import {chooseStarter,lockedDeck,prepareAccountCollection} from '../server/collection-lifecycle.mjs'
import {composeMatch} from '../dist/progression/match.js'
import {verifyProgressionCases} from '../tools/verify-progression-cases.mjs'
import {verifyBranches} from '../tools/family-proof/branches.mjs'
import {replay} from '../tools/family-proof/context.mjs'
import {fortBoard,fortCases} from './fort-ledger-cases.mjs'

E.configure(content)
const {rows,rules,acceptedChoices}=design
const rarities=Object.fromEntries(rows.map(r=>[r.id,getRarity(r.kind==='spell'?'card':'unit',r.id)]))
const input={content,rows,rules,rarities,acceptedChoices}
const base=compileRelease({...input,content:legacyContent(content),evidence})
const catalog=familyCatalog({base,content})
const ctx={E,content,base,catalog,composeMatch,verifyProgressionCases}
const orders=content.cards.filter(d=>d.kind==='common'&&d.effect.handler==='build')
const additions=orders.filter(d=>d.fort)

test('The original catalog is complete and only the 12 family construction orders add collectibles',()=>{
 assert.equal(orders.length,20)
 assert.equal(additions.length,12)
 assert.equal(catalog.playable.length,284)
 assert.equal(catalog.source.size,Object.keys(catalog.byId).length)
 assert.equal(base.content.buildings.length,11)
 assert.ok(!base.content.cards.some(d=>d.fort))
 assert.deepEqual(catalog.rules,design.rules)
 for(const d of orders){
  const r=catalog.byId[d.id],ref=catalog.byId[d.effect.buildingId]
  assert.ok(catalog.playable.includes(d.id))
  assert.equal(r.kind,'spell')
  assert.equal(r.ownerId,null)
  assert.equal(r.faction,d.faction)
  assert.equal(r.rarity,getRarity('card',r.id))
  assert.equal(r.rarity,getRarity('building',ref.id))
  assert.equal(ref.constructionId,r.id)
  assert.equal(ref.faction,r.faction)
  assert.equal(r.grows[0].path,'building.maxHealth')
  assert.equal(r.milestones.length,3)
  assert.ok(r.milestones.every(m=>m.choices.length===2))
  if(!d.fort)assert.deepEqual(r,base.byId[d.id])
 }
 for(const b of content.buildings){
  const ref=catalog.byId[b.id]
  assert.equal(ref.collectible,false)
  assert.ok(!catalog.playable.includes(b.id))
  if(b.fort&&b.builderId)assert.equal(ref.builderId,b.builderId)
 }
})

test('All 72 new evolutions change the expected board resource only on their own construction',()=>{
 const req=familyRequirements(catalog,base,new Set(ENGINE_HOOKS))
 const native=new Map([...req.native].filter(([,v])=>v.row.fort))
 assert.equal(native.size,72)
 assert.equal(req.growth.size,326)
 const proof=verifyBranches(ctx,native,fortCases(ctx))
 assert.equal(Object.keys(proof.cases).length,72)
})

test('Paid plays give each building its trained health, with JSON replay at every breakpoint',()=>{
 for(const d of additions){
  const row=catalog.byId[d.id],b=E.CH[d.effect.buildingId]
  for(const [level,extra] of [[1,0],[2,1],[6,2],[11,3],[15,3]]){
   const {s,play}=fortBoard(ctx,row,level)
   const out=replay(E,s,[play])
   const [built]=Object.values(out.buildings)
   assert.equal(built.characterId,b.id)
   assert.equal(built.health,b.maxHealth+extra)
   assert.equal(E.unitMaxHealth(built),built.health)
   assert.equal(built.cardId,play.cardId)
   assert.equal(s.players.S.energy-out.players.S.energy,d.energy)
  }
 }
})

const d={c:catalog,content,engine:E}
const fresh=f=>chooseStarter(d,prepareAccountCollection(d),f)
const access=profile=>createOwnershipPolicy({catalog,engine:E,profile})

test('Campaign opens five construction drops per faction without altering any preset or granting a card',()=>{
 assert.equal(poolFor(catalog,prepareAccountCollection(d)).length,0)
 for(const faction of ['robots','aliens','squirrels','frost']){
  const profile=fresh(faction)
  const all=poolFor(catalog,profile,false).map(r=>r.id)
  const early=poolFor(catalog,profile).map(r=>r.id)
  const five=orders.filter(card=>card.faction===faction)
  assert.equal(five.length,5)
  for(const card of orders){
   assert.equal(all.includes(card.id),card.faction===faction)
   assert.equal(early.includes(card.id),card.faction===faction&&!['epic','legendary'].includes(getRarity('card',card.id)))
   assert.ok(!profile.items[card.id])
   assert.ok(!access(profile).canBuild(card.id))
  }
  const starter=access(profile).defaultDeck('assault')
  assert.deepEqual(starter.commonCards,content.assaultPresets.find(p=>p.id===starter.id).commonCards)
  assert.ok(!starter.commonCards.some(id=>id.startsWith('build_')))
  for(const {id} of five){
   const row=catalog.byId[id],cost=unlockCost(row)
   const recipe={...starter,id:'custom',commonCards:[id,...starter.commonCards.slice(1)]}
   assert.equal(access(profile).explain(recipe).reason,'unowned-cards')
   assert.equal(depositCopies(catalog,profile,id,cost-1).unlocked,false)
   assert.equal(viewItem(catalog,profile,id).discoveryCopies,cost-1)
   assert.equal(depositCopies(catalog,profile,id,2).unlocked,true)
   assert.equal(profile.items[id].copies,1)
   assert.ok(access(profile).canBuild(id))
   assert.ok(access(profile).canPlay(recipe,{objective:'assault'}))
   assert.deepEqual(lockedDeck(d,profile,{decks:[recipe]},recipe.id).commonCards,recipe.commonCards)
   const locked=structuredClone(profile)
   locked.campaign.owned=[]
   assert.ok(!access(locked).canBuild(id))
   assert.ok(!access(locked).canPlay(recipe))
   const heist=access(profile).defaultDeck('heist')
   if(row.fort){
    assert.ok(!heist.commonCards.includes(id))
    assert.throws(()=>E.validateDeck({...heist,commonCards:[id,...heist.commonCards.slice(1)]},{size:3}))
   }
  }
 }
})

test('New orders use the same Gold, copies, training, exclusive choices, ranked caps and wildcard surplus',()=>{
 for(const {id,faction} of additions){
  const row=catalog.byId[id],prices=rules.costs[row.rarity],budget=prices.reduce((n,v)=>n+v,0)
  let p=fresh(faction)
  const command=action=>applyCommand(catalog,p,{id,...action})
  assert.throws(()=>command({type:'track'}),/Unlock/)
  depositCopies(catalog,p,id,unlockCost(row))
  p=command({type:'track'})
  const n=rules.researchCopies[row.rarity]
  assert.equal(payTraining(catalog,p,rules.stampCost).copiesAdded,n)
  depositCopies(catalog,p,id,budget-n+1)
  assert.equal(p.wildcards[faction],rules.wildcardUnit[row.rarity])
  p.gold=prices.reduce((sum,_,i)=>sum+upgradeGold(i+1),0)
  for(let level=1;level<15;level++){
   const v=viewItem(catalog,p,id)
   assert.equal(v.copiesRequired,prices[level-1])
   assert.equal(v.goldRequired,upgradeGold(level))
   const m=row.milestones.find(m=>m.level===level+1)
   const choose=j=>command({type:'evolve',evolutionId:m.choices[j].id})
   if(m)assert.throws(()=>choose(0),/unavailable/)
   p=command({type:'upgrade'})
   if(m){
    p=choose(0)
    p=choose(1)
    assert.ok(!p.items[id].unlockedEvolutions.includes(m.choices[0].id))
    assert.ok(p.items[id].unlockedEvolutions.includes(m.choices[1].id))
   }
  }
  assert.equal(p.gold,0)
  assert.equal(p.items[id].copies,0)
  assert.equal(p.items[id].unlockedEvolutions.length,3)
  assert.strictEqual(validateCollection(p,catalog),p)
  const south=access(p).defaultDeck()
  south.commonCards[0]=id
  const north=access(p).defaultDeck()
  const ranked=composeMatch(catalog,{kind:'ranked',arenaId:'lily-pool',arenaCaps:{'lily-pool':4},south,north,profiles:{S:p,N:p}})
  assert.equal(ranked.teams.S[id].level,4)
  assert.deepEqual(ranked.teams.S[id].evolutions,[row.milestones[0].choices[1].id])
  assert.equal(ranked.teams.S[id].stats['building.maxHealth'],row.grows[0].values[3])
  assert.equal(ranked.teams.N[id],undefined)
 }
})

test('A pre-expansion collection keeps all balances, prior choices, saved rewards and exact recipes',()=>{
 const {legacy,...rest}=content
 const {buildings,...oldLegacy}=legacy
 const oldContent={...rest,legacy:oldLegacy,buildings,cards:content.cards.filter(d=>!d.fort)}
 const prior=familyCatalog({base,content:oldContent})
 assert.deepEqual(catalog.playable.filter(id=>!catalog.byId[id].fort),prior.playable)
 for(const [id,row] of Object.entries(prior.byId))assert.deepEqual(catalog.byId[id],row,id)
 const old={c:prior,content:oldContent,engine:E}
 const p=chooseStarter(old,prepareAccountCollection(old),'robots')
 const id='build_relay_pylon'
 depositCopies(prior,p,id,unlockCost(prior.byId[id])+15)
 Object.assign(p.items[id],{level:4,unlockedEvolutions:[id+'.1.a']})
 depositCopies(prior,p,'build_arc_turret',2)
 p.tracked=id
 p.wildcards.robots=12
 p.pending.saved={grantId:'saved',choices:[{id:'build_charge_generator',count:1}]}
 p.receipts.solo='won'
 p.achievements=['actions:all']
 const deck=access(p).defaultDeck()
 deck.commonCards[0]=id
 p.legacyDeckSnapshot={version:1,owner:'acct:existing',source:'verified-account-before-local-import',decks:[deck]}
 const before=structuredClone(validateCollection(p,prior))
 const after=migrateStarters(catalog,JSON.parse(JSON.stringify(before)))
 assert.deepEqual(validateCollection(after,catalog),before)
 assert.strictEqual(migrateStarters(catalog,after),after)
 assert.deepEqual(viewItem(catalog,after,id),viewItem(prior,before,id))
 assert.ok(applyCommand(catalog,after,{type:'claim',grantId:'saved',choiceId:'build_charge_generator'}).items.build_charge_generator)
})

test('Staging is conservative and an incomplete roster or unproven expansion cannot pass release',()=>{
 const staged=compileStagingCatalog(input),partial=compileStagingCatalog({...input,acceptedChoices:['cmd_guard.1.a']})
 assert.equal(staged.stageReport.enabled.length,1728)
 assert.deepEqual(partial.stageReport.enabled,['cmd_guard.1.a'])
 for(const {id} of additions){
  assert.deepEqual(staged.byId[id],catalog.byId[id])
  assert.ok(partial.byId[id].milestones.every(m=>m.choices.every(e=>e.disabled&&e.hook==='staging.unavailable')))
 }
 assert.throws(()=>familyCatalog({base,content:{...content,cards:content.cards.filter(d=>d.id!==additions[0].id)}}),/Incomplete/)
 const drift=structuredClone(catalog)
 drift.byId[additions[0].id].grows[0].values[1]++
 assert.throws(()=>familyRequirements(drift,base,new Set(ENGINE_HOOKS)),/Invalid construction progression/)
 assert.throws(()=>compileRelease({...input,evidence}),/Missing or incompatible family combat evidence/)
})
