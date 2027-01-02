import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {opening,sources} from '../dist/ferry/crew/lesson-stills.js'
import {crewStill} from '../dist/ferry/crew/rigs.js'
import {chalkAnchor} from '../dist/training-view.js'

test('tutorial arrows land in the upper interior of the intended hex at phone and tablet sizes',()=>{
 for(const w of [32,45,55,90]){
  const a=chalkAnchor({x:140,y:285,w,h:w})
  for(const x of [a.x-a.w/2,a.x+a.w/2])for(const y of [a.y-a.h/2,a.y+a.h/2]){
   assert.ok(y<285)
   assert.ok(Math.hypot(x-140,y-285)<w*.4)
  }
 }
})
test('both tutorial lineups are painted before any network rig loads',async()=>{
 for(const id of ['zip-back','volt-back','ram-back','mycel-front','scrapper-front','sleet-front','relay_pylon-front','pip-front','hazel-front','carapace-front','vesper-front','sentinel-front'])assert.ok(opening[id],id)
 for(const [name,data] of Object.entries(opening)){
  const bytes=readFileSync(new URL('../dist/rigs/'+name+'.webp',import.meta.url))
  assert.equal(createHash('sha256').update(bytes).digest('hex'),sources[name],name+' changed. Run node tools/pack-lesson-stills.mjs')
  assert.match(data,/^data:image\/webp;base64,UklGR/)
  const [id,face]=name.split('-')
  if(id!=='relay_pylon')assert.ok(crewStill(id,face==='front',true).includes(data),name)
 }
 assert.equal(crewStill('zip',true,true),'','never use the wrong side')
 const prior=globalThis.document
 try{
  globalThis.document={}
  const rigs=await import('../dist/ferry/crew/rigs.js?opening')
  assert.ok(rigs.buildingStill('relay_pylon',75).includes(opening['relay_pylon-front']))
  assert.ok(rigs.isCrew('zip'))
 }finally{if(prior===undefined)delete globalThis.document;else globalThis.document=prior}
})
test('nobody in the opening battles can fall back to the older drawings',async()=>{
 const text=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8')
 const E=await import('../dist/engine.js'),{createBattle,BATTLES}=await import('../dist/onboarding.js')
 E.configureClient(JSON.parse(text('dist/content.json')))
 const cast=new Set(BATTLES.flatMap(n=>Object.values(createBattle(n,5).s.units).filter(u=>!u.isGeneral).map(u=>u.characterId)))
 const rigs=await import('../dist/ferry/crew/rigs.js')
 for(const n of BATTLES)for(const u of Object.values(createBattle(n,5).s.units))assert.ok(rigs.hasStill(u.characterId,u.team==='N'),u.id+' has a current picture before its rig arrives')
 // The small single file carries a still of each, front and back.
 for(const id of cast)for(const view of ['front','back'])assert.ok(readFileSync(new URL('../release/offline-art/rigs/'+id+'-'+view+'.webp',import.meta.url)).length>2000,id+' '+view)
 assert.doesNotMatch(text('dist/ferry/results.js'),/mantle/,'Victory and Defeat draw the current crew')
 assert.match(text('dist/ferry/crew/live.js'),/if\(!rig&&hasStill\(a\.id,a\.front\)\)/)
})
