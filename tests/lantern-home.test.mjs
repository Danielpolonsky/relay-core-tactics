import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
// A canvas that refuses bad numbers. The scene runs unchanged on top of it.
const refuse=(k,a)=>{for(const v of a)if(typeof v==='number'&&!Number.isFinite(v))throw Error('Bad number in '+k)}
const pen=()=>new Proxy({},{get:(o,k)=>k in o?o[k]:/Gradient$/.test(k)?(...a)=>{refuse(k,a);return {addColorStop(s,c){assert(s>=0&&s<=1);assert.doesNotMatch(c,/NaN|undefined/)}}}:(...a)=>{refuse(k,a);if(k==='drawImage')assert(a[0],'missing picture')},set:(o,k,v)=>{assert.doesNotMatch(String(v),/NaN|undefined/);o[k]=v;return true}})
const canvas=()=>{const c=pen();return {width:1,height:1,getContext:()=>c}}
globalThis.document??={createElement:canvas,createElementNS:canvas}
globalThis.Path2D??=class{constructor(d){assert.doesNotMatch(d,/NaN|undefined/)}}
globalThis.Image??=class{decode(){this.width=852;this.height=470;return Promise.resolve()}}
const {LanternScene,lanternLight}=await import('../dist/ferry/lantern-scene.js')
const hour=3600000,base=500000*hour
test('four lights always share the hour, night at :00 and day at :30',()=>{
 for(let m=0;m<60;m+=.25){const w=lanternLight(m/60);assert(Math.abs(w.night+w.dawn+w.day+w.dusk-1)<1e-9);assert(w.night>=0&&w.day>=0&&w.dawn>=0&&w.dusk>=0)}
 assert.equal(lanternLight(0).night,1);assert.equal(lanternLight(.5).day,1);assert(lanternLight(.75).dusk>.9);assert(lanternLight(.25).dawn>.9)
})
test('every visit draws cleanly through the hour and stays small',async()=>{
 for(let seed=1;seed<=6;seed++){const s=new LanternScene(canvas(),canvas(),{seed:seed*7919});await s.loading;s.fit(390,844,2);const from=base+seed*hour/6;s.settle(from)
  for(let i=0;i<420;i++){s.step(1/10,from+i*8000);assert(s.boats.filter(b=>!b.gone).length<=5&&s.boats.every(b=>!b.gone||b.trail.length>0)&&s.walkers.length<=5&&s.fish.length<=2)}}
})
test('lamps and windows are lit at midnight and dark at noon',async()=>{
 const s=new LanternScene(canvas(),canvas(),{seed:3});await s.loading;s.fit(390,844,1)
 s.settle(base);s.step(0,base);assert(s.windows.filter(w=>w.on).length>=3);assert(s.lamps.every(l=>s.glow(l,1)>.8))
 s.settle(base+hour/2);assert.equal(s.windows.filter(w=>w.on).length,0);assert(s.lamps.every(l=>s.glow(l,0)===0))
})
test('different visits bring different company',async()=>{
 const mark=seed=>{const s=new LanternScene(canvas(),canvas(),{seed});return JSON.stringify([s.clouds,s.walkers.map(w=>w.who),s.boats.map(b=>[b.kind,b.lane,b.dir])])}
 assert.equal(new Set([1,2,3,4,5,6].map(mark)).size,6);assert.equal(mark(8),mark(8))
})
test('home keeps every destination and its handler hook',()=>{
 const home=fs.readFileSync(new URL('../dist/ferry/harbor.js',import.meta.url),'utf8')+fs.readFileSync(new URL('../dist/ferry/lantern-home.js',import.meta.url),'utf8'),app=fs.readFileSync(new URL('../dist/app.js',import.meta.url),'utf8')
 for(const id of ['home-ranked','home-arenas','home-chests','play-friend','quick-play','home-help'])assert(home.includes("'"+id+"'"),id)
 for(const id of ['campaign-trail','home-ranked','home-chests','play-friend','quick-play','battle','change-deck','home-account-entry'])assert(app.includes("$('#"+id+"').onclick="),id)
 for(const [,f] of (home+fs.readFileSync(new URL('../dist/ferry/lantern-scene.js',import.meta.url),'utf8')).matchAll(/'(ferry\/lantern-[\w-]+\.webp)'/g))assert(fs.existsSync(new URL('../dist/'+f,import.meta.url)),f)
})
