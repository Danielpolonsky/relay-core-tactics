import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const read=f=>readFile(new URL('../dist/'+f,import.meta.url),'utf8')
test('ranked arenas and chests offer the same places as other inner screens',async()=>{
 const arena=await read('progression/arena-route-view.js'),chest=await read('chest-ui.js')
 assert.match(arena,/const tabs=\['battle','decks','factions'\];/)
 assert.match(chest,/const TABS=\[\['battle','Battle'\],\['decks','Decks'\],\['factions','Factions'\]\];/)
})
test('pause preferences share the Home preferences page and keep every control',async()=>{
 const {ropePauseHTML}=await import('../dist/pause-rope.js'),before=globalThis.document
 globalThis.document={body:{classList:{contains:c=>c==='ferry-ui'}}}
 try{
  const html=ropePauseHTML({prefs:'<div class="toggle-line" id="pref"></div>',extra:'<button id="tool">Rules</button>',note:'A <note>'})
  assert.match(html,/class="pause-paper guidebook option-sheet" role="region" aria-label="Preferences"/)
  assert.match(html,/id="pref"/);assert.match(html,/id="tool"/);assert.match(html,/A &lt;note&gt;/);assert.match(html,/data-rp-close-preferences/)
 }finally{if(before===undefined)delete globalThis.document;else globalThis.document=before}
})
