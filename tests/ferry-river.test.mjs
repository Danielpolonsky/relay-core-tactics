import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const at=f=>new URL('../dist/'+f,import.meta.url),read=f=>readFileSync(at(f),'utf8')
const river=read('ferry/river.js'),app=read('app.js'),sw=read('sw.js')
test('the living river is on by default only in the Last Ferry field',()=>{
 assert.match(river,/RELAY_RIVER!==false&&\$\('board'\)\?\.dataset\.field==='0'/)
 for(const f of ['app.js','index.html','sw.js','ferry/field.js'])assert(!read(f).includes('RELAY_RIVER'),f+' does not override the map check')
})
test('it only listens to the battle',()=>{
 for(const hook of ['River.sync(state,xy)','River.order(command,prev,next,E,xy)','River.hit(prev,next,hitAt,hits,E,xy)','River.reset()'])assert.equal(app.split(hook).length,2,hook)
 assert(!/E\.apply|localStorage|fetch\(|addEventListener\('(pointer|touch|click|key)/.test(river))
 assert.match(river,/setAttribute\('aria-hidden','true'\)/)
})
test('a lost context gives the painting back and recovers a bounded number of times',()=>{
 assert.match(river,/webglcontextlost[^\n]+preventDefault\(\);ready=false/)
 assert.match(river,/webglcontextrestored[^\n]+lost<=3/)
})
test('its art installs with the rest and can carry mipmaps on every device',()=>{
 for(const f of ['ferry/river.js','ferry/river-plate.webp','ferry/river-sheet.webp','ferry/river-mask.png'])assert(sw.includes('"'+f+'"'),f)
 const b=readFileSync(at('ferry/river-sheet.webp')),i=b.indexOf('VP8X')
 assert.deepEqual([b.readUIntLE(i+12,3)+1,b.readUIntLE(i+15,3)+1],[1024,1024])
})
