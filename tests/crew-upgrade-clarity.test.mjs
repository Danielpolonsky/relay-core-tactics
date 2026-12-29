import test from 'node:test'
import assert from 'node:assert/strict'
import {releaseProgressionCatalog} from '../server/progression-catalog.mjs'
import {newCollection,viewItem,applyCommand} from '../dist/progression/collection.js'
import {canTrain} from '../dist/progression/family-economy.js'
import {renderCrewProgression,upgradeState,upgradeLabel,evolutionPath} from '../dist/progression/crew-view.js'

const catalog=releaseProgressionCatalog(),id='patch'
const cabinet=(edit=()=>{})=>{
 const box={profile:newCollection(catalog,{starters:[id]})};edit(box.profile)
 box.api={catalog,content:catalog.content,view:k=>viewItem(catalog,box.profile,k),snapshot:()=>box.profile,campaign:()=>({tracks:[]})}
 box.html=tab=>renderCrewProgression(box.api,{crewId:id,tab})
 return box
}
const owned=(level,copies,gold)=>cabinet(p=>{Object.assign(p.items[id],{level,copies});p.gold=gold})

test('the Upgrade button names what is missing and opens only when both costs are met',()=>{
 for(const [copies,gold,label] of [[1,100,'Need 2 more copies'],[2,100,'Need 1 more copy'],[3,5,'Need 15 more Gold'],[0,0,'Need copies and Gold'],[3,20,'Upgrade · 20 Gold']]){
  const {api,html}=owned(2,copies,gold),v=api.view(id)
  assert.equal(upgradeLabel(v),label)
  assert.equal(upgradeState(v).ready,label.startsWith('Upgrade'))
  assert.match(html(),new RegExp('data-cp-action="upgrade"'+(upgradeState(v).ready?'':' disabled')+'[^>]*>'+label+'<'))
 }
})

test('the first evolution path adds up the real upgrade costs for every crew member',()=>{
 for(const row of Object.values(catalog.byId).filter(r=>r.collectible&&r.kind==='crew'&&canTrain(r))){
  let profile=newCollection(catalog,{starters:[row.id]});const view=()=>viewItem(catalog,profile,row.id)
  const path=evolutionPath(view(),{catalog})
  profile.items[row.id].copies=path.copies;profile.gold=path.gold
  for(let n=0;n<path.steps;n++)profile=applyCommand(catalog,profile,{type:'upgrade',id:row.id})
  assert.deepEqual([profile.items[row.id].level,profile.items[row.id].copies,profile.gold],[path.level,0,0],row.id)
  const choice=view().milestones[0].choices.find(c=>c.ready);assert.ok(choice,row.id+' has a choice without a linked level')
  const after=applyCommand(catalog,profile,{type:'evolve',id:row.id,evolutionId:choice.id})
  assert.deepEqual([after.items[row.id].copies,after.gold],[0,0]);assert.equal(evolutionPath(view(),{catalog}),null)
 }
})

test('unlock, linked action, evolution and Research are described separately',()=>{
 const locked=cabinet(p=>{delete p.items[id];for(const s of catalog.byId[id].signatureIds)delete p.items[s];p.discovery={[id]:5}}).html()
 assert.match(locked,/Unlock: 5 \/ 12 copies/);assert.match(locked,/No Gold needed/);assert.match(locked,/Unlocks with Patch/)
 const html=owned(2,3,100).html()
 assert.match(html,/aria-label="Cost of level 3"/);const spell=catalog.content.cards.find(c=>c.id===catalog.byId[id].signatureIds[0])
 assert.ok(html.includes('data-cp-card="'+spell.id+'"'));assert.ok(html.includes(spell.name+' · Lv 1'));assert.match(html,/Levels on its own, not with Patch/)
 assert.match(html,/1 upgrade away: 3 copies and 20 Gold in total/)
 assert.match(owned(2,3,100).html('evolution'),/Upgrade Patch to Lv 3 first\. Choosing costs no copies or Gold/)
 assert.match(owned(2,3,100).html('research'),/Pinning is free and leaves your deck alone/)
 assert.match(owned(3,0,0).html(),/Evolution available now\.<\/b><small>Choose one free/)
})

test('wildcards keep their family name and count toward the copies row',()=>{
 for(const [units,copies,text] of [[4,1,'Use 2 Circuit wildcard copies with 1 owned copy.'],[2,2,'Use 1 Circuit wildcard copy with 2 owned copies.']]){
  const {html}=cabinet(p=>{Object.assign(p.items[id],{level:2,copies});p.gold=100;p.wildcards.robots=units})
  assert.ok(html().includes(text));assert.ok(html().includes('+'+units/2+' from wildcards'))
  assert.ok(html().includes('Upgrade · '+units/2+(units===2?' wildcard':' wildcards')+' · 20 Gold'))
 }
})

test('a retired crew member the player owns shows no upgrade cost',()=>{
 const row=Object.values(catalog.byId).find(r=>r.kind==='crew'&&r.collectible&&!canTrain(r)),profile=newCollection(catalog,{starters:[row.id]})
 const api={catalog,content:catalog.content,view:k=>viewItem(catalog,profile,k),snapshot:()=>profile,campaign:()=>({tracks:[]})}
 const html=renderCrewProgression(api,{crewId:row.id})
 assert.match(html,/data-cp-action="upgrade" disabled[^>]*>Unavailable</)
 assert.doesNotMatch(html,/cp-costs|null|First evolution at/)
})
