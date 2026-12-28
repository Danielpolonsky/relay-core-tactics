import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const read=f=>fs.readFileSync(new URL('../dist/'+f,import.meta.url),'utf8')
const canvas=()=>{const c=new Proxy({},{get:(o,k)=>k in o?o[k]:/Gradient$/.test(k)?()=>({addColorStop(){}}):()=>{}});return {width:1,height:1,getContext:()=>c}}
globalThis.document??={createElement:canvas,createElementNS:canvas};globalThis.Path2D??=class{};globalThis.Image??=class{decode(){this.width=852;this.height=470;return Promise.resolve()}}
const {LanternScene}=await import('../dist/ferry/lantern-scene.js')
test('the moon is gone wherever it would touch the title, account link or gear, and whole in open sky',async()=>{
 const s=new LanternScene(canvas(),canvas(),{seed:3});await s.loading;s.fit(375,667,2)
 const at=(px,py)=>s.open(px*750/s.scale,(py*750-s.top)/s.scale)
 assert.equal(at(.5,.15),1,'nothing laid over the sky');s.keep=[[.2,.1,.8,.25],[.88,.04,1,.16]]
 assert.equal(at(.5,.15),0);assert.equal(at(.17,.15),0,'edge of the crescent');assert.equal(at(.9,.1),0);assert.equal(at(.5,.4),1)
 let last=at(.5,.25);for(let y=.25;y<.4;y+=.001){const v=at(.5,y);assert(v>=last&&v-last<.05,'fades evenly');last=v}
})
test('a sheet opened from Home is marked, and only marked sheets lose the board behind them',()=>{
 assert.match(read('app.js'),/const fromHome=!!\$\('#modal-root \.home-shell,#modal-root>\.home-origin'\);\$\('#modal-root'\)\.innerHTML=/)
 assert.match(read('ferry/inspection.css'),/\.overlay\.home-origin:has\(> :is\(\.match-setup,\.battle-picker\)\)/)
 assert.match(read('guides.css'),/\.overlay\.home-origin:has\(>\.guidebook\)/)
})
test('gallery controls are 44 px and Factions text never drops under 11 px',()=>{
 assert.match(read('ferry/collection.css'),/\.gallery-sign :is\(\.gallery-back,\.gallery-help\) \{flex-basis:44px!important;width:44px!important;height:44px!important\}/)
 assert.equal(read('ferry/world.css').match(/fac-sign (?:small|span)\{[^}]*max\(11px,/g)?.length,2)
 assert.match(read('ferry/lantern-home.css'),/:has\(\.lr-more:not\(\[hidden\]\)\) \.lr-menu\{visibility:hidden!important\}/)
})
