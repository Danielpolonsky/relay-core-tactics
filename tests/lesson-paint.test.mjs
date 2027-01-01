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
 for(const id of ['zip-back','volt-back','ram-back','mycel-front','scrapper-front','sleet-front','relay_pylon-front'])assert.ok(opening[id],id)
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
