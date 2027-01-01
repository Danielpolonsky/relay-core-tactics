import test from 'node:test'
import assert from 'node:assert/strict'
import content from '../dist/content.json' with {type:'json'}
import * as E from '../dist/engine.js'
import {BUILDINGS} from '../dist/ferry/crew/rig-list.js'
import {buildingArt,boardBuilding} from '../dist/ferry/field.js'
import {orderCard,paintingSlot} from '../dist/ferry/cards.js'
import {collectionDetail,collectionFace} from '../dist/ferry/collection.js'
import {renderDecksCatalog} from '../dist/deck-catalog.js'
import {renderCrewProgression} from '../dist/progression/crew-view.js'
import {renderConstruction} from '../dist/ferry/hud.js'
import {gatehouse} from '../dist/ferry/print.js'

E.configure(content)
const plans=content.cards.filter(c=>c.kind==='common'&&c.effect.handler==='build')
const builders=content.buildings.filter(b=>b.builderId)
const detail=(d,props={})=>collectionDetail({id:d.id,title:d.name,rule:d.text,...props})

test('all 28 structures draw for either side, each with its own rig',()=>{
 assert.equal(content.buildings.length,28)
 assert.equal(Object.keys(BUILDINGS).length,28)
 const shapes=new Set()
 for(const {id,fort} of content.buildings){
  const a=boardBuilding(id,'S',75),r=boardBuilding(id,'N',75)
  assert.match(a,/^<svg width="75" height="75"/,id)
  assert.notEqual(a,r,id)
  assert.ok(BUILDINGS[id]>30,id)
  assert.doesNotMatch(a,/DRAFT|provisional/i)
  if(fort){
   assert.doesNotMatch(a,/href=|<image|<script/)
   shapes.add(a.slice(a.indexOf('<g ')))
  }
  const inspection=detail(E.CH[id],{priceLabel:'1 / '+E.CH[id].maxHealth+' HP',owner:'Your structure'})
  assert.match(inspection,/data-kind="building"/)
  assert.match(inspection,/data-part="health"/)
  assert.doesNotMatch(inspection,/provisional/i)
 }
 assert.equal(shapes.size,17)
 assert.equal(buildingArt('constructor'),'')
})

test('20 shared plans use the same illustration in deck and hand, with a private locked face',()=>{
 assert.equal(plans.length,20)
 assert.equal(plans.filter(d=>d.fort).length,12)
 for(const d of plans){
  const b=E.CH[d.effect.buildingId],face=orderCard(d,d.energy,undefined,2)
  const slot=paintingSlot(d.id)
  assert.ok(slot,d.id)
  assert.match(face,/data-finish="gold"/)
  assert.ok(face.includes('data-cost="'+d.energy+'"'))
  const card=collectionFace(d),locked=collectionFace(d,d.energy,true)
  assert.ok(!locked.includes(d.name)&&!locked.includes(b.id)&&!locked.includes('DRAFT'))
  const inspector=detail(d,{closeMode:'builder',cost:d.energy,owner:'Any crew',target:'Free hex within 2'})
  assert.match(inspector,/wb-sheet-close/)
  assert.match(inspector,/data-part="health"/)
  assert.match(inspector,/data-part="range"/)
  assert.match(inspector,/Building plan/)
  assert.match(inspector,/class="hf-paint"/)
  if(d.fort){
   for(const surface of [card,face])assert.ok(surface.includes('fc-sheet-'+slot.page),d.id)
   for(const surface of [card,face,inspector])assert.doesNotMatch(surface,/provisional|draft/i,d.id)
   assert.match(inspector,/Played by<\/dt><dd>Any crew/)
  }
 }
})

test('the four faction shelves separate shared plans from crew construction',()=>{
 globalThis.document={body:{classList:{contains:c=>c==='ferry-ui'}}}
 try{
  const html=renderDecksCatalog({cards:content.cards,house:{crew:content.characters,families:content.families}})
  for(const faction of ['robots','aliens','squirrels','frost']){
   const shelf=html.split('data-shelf="'+faction+'-plans"')[1].split('</section>')[0]
   const ids=Array.from(shelf.matchAll(/data-def-info="([^"]+)"/g),m=>m[1])
   assert.equal(ids.length,5)
   assert.deepEqual(ids.sort(),plans.filter(d=>d.faction===faction).map(d=>d.id).sort())
  }
  for(const b of builders)assert.ok(!html.includes('data-def-info="'+b.id+'"'))
 }finally{delete globalThis.document}
})

test('builders retain their signatures and expose a separate construction rule only when unlocked',()=>{
 assert.equal(builders.length,8)
 assert.equal(builders.filter(d=>d.fort).length,5)
 for(const b of builders){
  const c=E.CH[b.builderId],sig=E.CA[c.signatureCardIds[0]]
  const crew=detail(c,{closeMode:'builder',cost:c.deploymentCost})
  assert.ok(crew.includes(sig.name)&&crew.includes('Build '+b.name),c.id)
  assert.ok(crew.includes(b.text))
  assert.doesNotMatch(crew,/provisional/i)
  const api={content,catalog:{byId:{[c.id]:{kind:'crew',grows:[]}}},snapshot:()=>({}),campaign:()=>null}
  const show=owned=>renderCrewProgression({...api,view:()=>({status:owned?'max':'locked',level:owned?15:0,milestones:[],copiesRequired:null})},{crewId:c.id})
  assert.ok(show(true).includes('Build '+b.name))
  assert.doesNotMatch(show(false),/fc-builder-note/)
 }
})

test('the HUD quotes the builder cost and uses the supplied legal sites without spending anything',()=>{
 const plan=builders.find(d=>d.fort),actor={characterId:plan.builderId,team:'S',position:{q:0,r:0},deployments:1}
 const s={familyVersion:1,objective:'assault',phase:'actions',activeTeam:'S',players:{S:{faction:plan.faction,energy:0}}}
 const panel={},ins={classList:{toggle:(k,v)=>ins.warn=v}}
 globalThis.document={querySelector:q=>q==='#instruction'?ins:panel}
 try{
  renderConstruction(s,actor,[],x=>x)
  assert.equal(ins.textContent,'Need '+plan.energy+' energy.')
  assert.ok(ins.warn)
  actor.builtDeployment=1
  renderConstruction(s,actor,[],x=>x)
  assert.match(ins.textContent,/Already built/)
  actor.deployments=2
  s.players.S.energy=plan.energy
  renderConstruction(s,actor,[{type:'construct',hex:{q:0,r:1}}],x=>x)
  assert.ok(!ins.warn&&panel.innerHTML.includes(plan.name)&&panel.innerHTML.includes(plan.text))
  assert.equal(s.players.S.energy,plan.energy)
  const draw=build=>gatehouse({north:{name:'North',max:2,hp:2},south:{name:'South',max:2,hp:1},paid:true,energy:4,budget:4,selected:true,build}).header
  assert.match(draw({energy:plan.energy}),/>Build</)
  assert.match(draw({energy:plan.energy,spent:true}),/>Built</)
  assert.doesNotMatch(draw(null),/>Build</)
 }finally{delete globalThis.document}
})
