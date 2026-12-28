// Focused motion checks. Nothing is rasterised: canvases only record their calls.
// Run: node --test weather-motion.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
let id=0
const canvas=()=>{
 const el={id:++id,width:1,height:1,log:[]};let m=[1,0,0,1,0,0],stack=[],path=[]
 const mul=(a,b)=>[a[0]*b[0]+a[2]*b[1],a[1]*b[0]+a[3]*b[1],a[0]*b[2]+a[2]*b[3],a[1]*b[2]+a[3]*b[3],a[0]*b[4]+a[2]*b[5]+a[4],a[1]*b[4]+a[3]*b[5]+a[5]]
 const at=(x,y)=>[m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]]
 const own={globalAlpha:1,canvas:el,save(){stack.push(m)},restore(){m=stack.pop()},setTransform(...a){m=a},translate(x,y){m=mul(m,[1,0,0,1,x,y])},scale(x,y){m=mul(m,[x,0,0,y,0,0])},rotate(a){m=mul(m,[Math.cos(a),Math.sin(a),-Math.sin(a),Math.cos(a),0,0])},
  beginPath(){path=[]},moveTo(x,y){path.push(at(x,y))},lineTo(x,y){path.push(at(x,y))},quadraticCurveTo(a,b,x,y){path.push(at(x,y))},
  fill(){el.log.push({k:'fill',a:own.globalAlpha,style:own.fillStyle,path})},
  drawImage(im,...a){for(const v of a)assert(Number.isFinite(v));if(a.length===8&&!(im.width===500)){assert(a[1]>=-1e-6&&a[1]+a[3]<=im.height+1e-6,'source row outside picture');assert(a[2]>0&&a[3]>0)}
   const d=a.length===8?a.slice(4):a;el.log.push({k:'image',im,a:own.globalAlpha,src:a.length===8?a.slice(0,4):null,p:at(d[0],d[1]),q:at(d[0]+(d[2]??0),d[1]+(d[3]??0))})}}
 const c=new Proxy(own,{get:(o,k)=>k in o?o[k]:/Gradient$/.test(k)?()=>({addColorStop(){}}):()=>{},set:(o,k,v)=>{if(typeof v==='number')assert(Number.isFinite(v),k);if(k==='globalAlpha')assert(v>=0&&v<=1.0001,'alpha '+v);assert.doesNotMatch(String(v),/NaN|undefined/);o[k]=v;return true}})
 el.getContext=()=>c;return el
}
globalThis.document={createElement:canvas};globalThis.Path2D=class{}
globalThis.Image=class{decode(){const s=this.src;[this.width,this.height]=/banks/.test(s)?[420,440]:/streaks/.test(s)?[852,470]:/town/.test(s)?[852,320]:/deck/.test(s)?[852,890]:/crew/.test(s)?[1152,96]:/lamp/.test(s)?[54,156]:/serpent/.test(s)?[2464,1088]:[852,590];return Promise.resolve()}}
const {LanternScene}=await import('../dist/ferry/lantern-scene.js')
const hour=3600000,noon=500000*hour+hour/2
const make=async(seed,{now=noon,w=390,h=844,ratio=2,lively=true}={})=>{const s=new LanternScene(canvas(),canvas(),{seed,lively});await s.loading;s.fit(w,h,ratio);s.settle(now);s.frame=dt=>{s.view.log.length=0;s.step(dt,now);return s.view.log.slice()};s.run=sec=>{let l;for(let i=0;i<Math.round(sec*30);i++)l=s.frame(1/30);return l};s.skip=sec=>{for(let i=0;i<Math.round(sec*10);i++){s.t+=.1;s.live(.1)}};return s}
const mid=o=>[(o.p[0]+o.q[0])/2,(o.p[1]+o.q[1])/2]

test('each layer of cloud drifts across the sky over four seconds, nearest fastest, all downwind',async()=>{
 for(let seed=1;seed<=12;seed++){const s=await make(seed);s.frame(0);const before=s.clouds.map(o=>[o,o.x,o.s]),wisp=s.wisps.map(o=>o.x);s.run(4)
  const gone=[[],[],[]];for(const [o,x,size] of before)if(o.s===size)gone[o.deck].push((o.x-x)*s.wind)
  for(const g of gone)for(const v of g)assert(v>0)
  const css=g=>Math.max(...g)*390/852;if(gone[2].length)assert(css(gone[2])>11&&css(gone[2])<38,'near '+css(gone[2]));assert(css(gone[1])>6);assert(css(gone[0])>2.8)
  if(gone[2].length)assert(Math.min(...gone[2])>Math.max(...gone[1])&&Math.min(...gone[1])>Math.max(...gone[0]))
  s.wisps.forEach((o,i)=>assert(Math.abs(o.x-wisp[i])>9))}
})
test('the harbor slows evenly without slowing daylight or losing frame-rate independence',async()=>{
 const a=await make(15),b=await make(15),start=a.t
 for(let i=0;i<60;i++)a.step(1/30,noon+hour/4)
 for(let i=0;i<120;i++)b.step(1/60,noon+hour/4)
 assert(Math.abs(a.t-start-1.48)<1e-8)
 assert(Math.abs(b.t-a.t)<1e-8)
 assert.equal(a.clock.phase,.75)
 for(let i=0;i<a.clouds.length;i++)assert(Math.abs(a.clouds[i].x-b.clouds[i].x)<.1)
})
test('some cloud is always in view and clouds change outline',async()=>{
 const s=await make(5),bodies=l=>l.filter(o=>o.k==='image'&&o.im===s.masses&&o.a>.12&&o.p[1]<s.scale*500&&Math.max(o.p[0],o.q[0])>0&&Math.min(o.p[0],o.q[0])<s.view.width)
 const a=bodies(s.frame(0)),b=bodies(s.run(2));const wide=o=>Math.abs(o.q[0]-o.p[0]);assert(new Set([...a,...b].map(o=>wide(o).toFixed(1))).size>a.length)
 for(let i=0;i<120;i++)s.skip(5),assert(bodies(s.frame(0)).length>=3,'empty sky at '+i*5)
})
test('water strokes keep off the quays and flow toward the bow',async()=>{
 const s=await make(9);const z=s.ripples.map(o=>[o,o.z,o.n]);s.run(1);let n=0;for(const [o,was,life] of z)if(o.n===life){assert(o.z>was);n++}assert(n>40)
 const quay=x=>x<342?586-(586-513)*Math.min(1,x/230):x>530?513+(594-513)*Math.max(0,(x-615)/237):511
 for(let i=0;i<200;i++){const l=s.run(.2),at=l.findIndex(o=>o.im===s.town);for(const o of l.slice(at+1)){if(o.k!=='fill'||o.path.length<20||!/^rgba/.test(o.style))continue;for(const [x,y] of o.path)assert((y-s.top)/s.scale>quay(x/s.scale)-8,`${x/s.scale},${(y-s.top)/s.scale}`)}}
})
test('the painted water bends in whole rows, covers both edges and spares the bow posts',async()=>{
 for(const [w,h,ratio] of [[390,844,2],[360,640,3],[1040,800,1],[320,568,2]]){const s=await make(4,{w,h,ratio});const rows=s.run(1.7).filter(o=>o.im===s.canal&&o.src);assert(rows.length>40&&rows.length<=170,'rows '+rows.length)
  let end=rows[0].p[1],moved=0;for(const o of rows){assert.equal(o.p[1],end);assert(Number.isInteger(o.q[1]));end=o.q[1];assert(o.p[0]<=.001&&o.q[0]>=s.canal.width-.001,'gap');moved=Math.max(moved,Math.abs(mid(o)[0]-s.canal.width/2)/s.scale)}
  assert(moved>2&&moved<9,'moved '+moved);assert((end-s.top)/s.scale<=953)}
})
test('no frame repeats, and motion never jumps',async()=>{
 const s=await make(7),seen=new Set();let last
 for(let i=0;i<3600;i++){s.frame(1/30);const x=s.clouds.map(o=>o.x),k=JSON.stringify(s.ripples.map(o=>Math.round(o.z*1e4)));assert(!seen.has(k));seen.add(k);if(last)x.forEach((v,j)=>{const d=Math.abs(v-last[j]);assert(d<1.6||d>800,'jump '+d)});last=x
  for(const b of s.boats){assert(b.trail.length<=18);const y=s.place(b);assert(Number.isFinite(y.y))}}
})
test('a still scene stays still',async()=>{
 const s=await make(3,{lively:false}),shot=()=>JSON.stringify(s.frame(0).map(o=>[o.k,o.a,o.p,o.q,o.path]));const a=shot();s.settle(noon);assert.equal(shot(),a)
})
test('the frame stays affordable',async()=>{
 for(const [name,now] of [['noon',noon],['night',noon+hour/2],['dusk',noon+hour/4]]){const s=await make(2,{now});let fills=0,images=0,area=0;const n=300,t0=performance.now();for(let i=0;i<n;i++){const l=s.frame(1/30);for(const o of l)if(o.k==='fill')fills++;else{images++;area+=Math.abs((Math.min(s.view.width,Math.max(o.p[0],o.q[0]))-Math.max(0,Math.min(o.p[0],o.q[0])))*(o.q[1]-o.p[1]))}}
  const px=s.view.width*s.view.height;console.log(name,{fills:fills/n|0,images:images/n|0,screens:+(area/n/px).toFixed(2),jsMs:+((performance.now()-t0)/n).toFixed(2)})
  assert(fills/n<330);assert(images/n<300);assert(area/n/px<5)}
})
