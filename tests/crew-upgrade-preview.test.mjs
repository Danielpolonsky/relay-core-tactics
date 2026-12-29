import test from 'node:test'
import assert from 'node:assert/strict'
import {releaseProgressionCatalog} from '../server/progression-catalog.mjs'
import {newCollection,viewItem,applyCommand} from '../dist/progression/collection.js'
import {renderCrewProgression} from '../dist/progression/crew-view.js'

test('crew upgrades show actual gains or the next benefit at each published level',()=>{
 const catalog=releaseProgressionCatalog()
 for(const row of Object.values(catalog.byId).filter(r=>r.collectible&&r.kind==='crew')){
  const id=row.id,profile=newCollection(catalog,{starters:[id]})
  const api={catalog,content:catalog.content,view:k=>viewItem(catalog,profile,k),snapshot:()=>profile,campaign:()=>({tracks:[]})}
  for(let level=1;level<=catalog.rules.maxLevel;level++){
   profile.items[id].level=level
   const html=renderCrewProgression(api,{crewId:id}),context=id+' level '+level
   const ready=api.view(id).milestones.some(m=>!m.selectedId&&m.choices.some(choice=>choice.ready))
   assert.equal(html.includes('Evolution available now.'),ready,context)
   const gained=row.grows.filter(g=>g.values[level-1]!==g.values[level])
   if(level===catalog.rules.maxLevel){
    assert.match(html,/data-cp-action="upgrade" disabled[^>]*>Max Level/,context)
    assert.doesNotMatch(html,/Next (evolution|stat increase) at Lv/,context)
   }else if(gained.length){
    assert.equal(html.match(/class="cp-growrow"/g)?.length,gained.length,context)
    assert.doesNotMatch(html,/No stat change/,context)
   }else{
    // Read forward independently. An evolution takes priority on a tie.
    for(let next=level+1;next<=catalog.rules.maxLevel;next++){
     const evo=row.milestones.some(m=>m.level===next)
     if(!evo&&!row.grows.some(g=>g.values[next-1]!==g.values[level-1]))continue
     assert.ok(html.includes('Next '+(evo?'evolution':'stat increase')+' at Lv '+next+'.'),context)
     break
    }
    assert.match(html,/No stat change/,context)
    assert.doesNotMatch(html,/class="cp-growrow"/,context)
   }
  }
 }
})

test('an earned branch stays visible without copies and clears after equipping',()=>{
 const catalog=releaseProgressionCatalog(),id='patch'
 let profile=newCollection(catalog,{starters:[id]})
 const api={catalog,content:catalog.content,view:k=>viewItem(catalog,profile,k),snapshot:()=>profile,campaign:()=>({tracks:[]})}
 const render=()=>renderCrewProgression(api,{crewId:id})
 assert.doesNotMatch(render(),/Evolution available now/)
 profile.gold=210
 profile.items.patch.copies=catalog.rules.costs.common.slice(0,6).reduce((a,b)=>a+b)
 for(let n=0;n<6;n++)profile=applyCommand(catalog,profile,{type:'upgrade',id})
 assert.equal(profile.items.patch.copies,0)
 assert.deepEqual(api.view(id).milestones[0].choices.map(c=>c.ready),[false,true])
 assert.match(render(),/Evolution available now\./)
 assert.match(render(),/No stat change\. Next evolution at Lv 8\./)
 profile=applyCommand(catalog,profile,{type:'evolve',id,evolutionId:api.view(id).milestones[0].choices[1].id})
 assert.doesNotMatch(render(),/Evolution available now/)
 assert.match(render(),/Next evolution at Lv 8\./)
})
