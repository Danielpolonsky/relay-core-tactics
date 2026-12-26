import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {livingBoard} from '../dist/ferry/living-board.js'
import {ropePauseHTML} from '../dist/pause-rope.js'
const read=path=>fs.readFileSync(new URL('../dist/'+path,import.meta.url),'utf8')
test('each scenic layer belongs under the play surface and has its own motion',()=>{
 const layers=[0,1,2,3,4].map(livingBoard)
 assert.equal(new Set(layers).size,5)
 for(const layer of layers){
  assert.match(layer,/aria-hidden="true" pointer-events="none"/)
  assert.doesNotMatch(layer,/undefined|NaN|<image|<script|tabindex|role="button"/)
 }
 assert.match(layers[0],/wick/)
 assert.match(layers[1],/windfall/)
 assert.match(layers[2],/ember/)
 assert.match(layers[3],/gust/)
 assert.match(layers[4],/meteor/)
})
test('the pause rig keeps existing actions across practice, story, lesson and trial',t=>{
 const previous=globalThis.document
 t.after(()=>{if(previous===undefined)delete globalThis.document;else globalThis.document=previous})
 globalThis.document={body:{classList:{contains:k=>k==='ferry-ui'}}}
 for(const [kind,resumeId,menuId,lower] of [
  ['Campaign','online-return','online-home','online-concede'],
  ['Practice','return-game','main-menu','concede'],
  ['Lesson','return-tutorial','exit-tutorial','restart-tutorial'],
  ['Starter trial','trial-resume','trial-back',null],
  ['Test battle','resume-test','main-menu','reset-test']
 ]){
  const html=ropePauseHTML({kind,resumeId,menuId,status:'<player>',canConcede:kind==='Practice'||kind==='Campaign',concedeId:lower})
  assert.match(html,/&lt;player&gt;/)
  assert.doesNotMatch(html,/<player>|undefined/)
  assert.equal((html.match(/class="signal-fold /g)||[]).length,lower?3:2)
  for(const id of [resumeId,menuId,lower].filter(Boolean))assert.equal(html.split('id="'+id+'"').length,2)
  assert.match(html,/rp-more/)
  assert.match(html,/data-rp-close-preferences/)
 }
})
test('the guest and installed UI carry all of the illustrated screen styles',()=>{
 const html=read('index.html'),cache=read('sw.js')
 for(const style of ['living-board','signal-pause','home-motion','card-detail']){
  const path='ferry/'+style+'.css'
  assert.ok(html.includes('href="'+path+'"'))
  assert.ok(cache.includes('"'+path+'"'))
  assert.ok(read(path).includes('reduced-motion'))
 }
 assert.ok(cache.includes('"ferry/living-board.js"'))
})
