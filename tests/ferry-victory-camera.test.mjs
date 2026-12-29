// The victory camera and the living crew stay one picture at any frame rate.
// Real live.js and the real camera functions from app.js run on a small model of
// the browser: layout boxes, one style flush, eased transitions, a stepped clock.
// RELAY_DIST points the same scenarios at another build.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
const dist=path.resolve(process.env.RELAY_DIST||path.join(import.meta.dirname,'../dist'))
const src=fs.readFileSync(path.join(dist,'app.js'),'utf8').replace(/\r/g,'')
const take=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>0&&j>i,a);return src.slice(i,j)}
const cameraSource=take('var victoryCamera;','// The engine records')+take('function coverVictoryScene','// First Battle victory (V2)')

// ---- The model ------------------------------------------------------------------
let now=0,frames=[],timers=[],id=0,screen,dirty=[],classes,modal=false,dpr=1,allocations=0
const NONE={x:0,y:0,k:1}
const parse=s=>{if(!s||s==='none')return {...NONE};let m=/^matrix\(([^)]+)\)/.exec(s);if(m){const v=m[1].split(',').map(Number);return {x:v[4],y:v[5],k:v[0]}}
 m=/translate\(([-\d.e]+)px, ?([-\d.e]+)px\) scale\(([-\d.e]+)\)/.exec(s);assert(m,'transform '+s);return {x:+m[1],y:+m[2],k:+m[3]}}
const ease=u=>{if(u<=0)return 0;if(u>=1)return 1;const f=(t,a,b)=>3*a*t*(1-t)**2+3*b*t*t*(1-t)+t**3;let a=0,b=1;for(let i=0;i<40;i++){const m=(a+b)/2;f(m,.22,.24)<u?a=m:b=m}return f(a,.8,1)}
const moving=[]
function shown(el){const g=el.go;if(!g)return parse(el.set);const u=ease((now-g.at)/g.ms);return {x:g.from.x+(g.to.x-g.from.x)*u,y:g.from.y+(g.to.y-g.from.y)*u,k:g.from.k+(g.to.k-g.from.k)*u}}
// Reading layout anywhere settles every pending style, as a browser does.
function flush(){for(const el of moving){const want=el.style.transform||'';if(want===el.set)continue;const from=shown(el),ms=+(/transform (\d+)ms/.exec(el.style.transition||'')||[])[1]||0;el.set=want;el.go=ms?{from,to:parse(want),at:now,ms}:null}}
const place=(r,m)=>({width:r.width*m.k,height:r.height*m.k,left:r.left+r.width/2+m.x-r.width*m.k/2,top:r.top+r.height/2+m.y-r.height*m.k/2})
function style(){const s={setProperty(k,v){s[k]=v},removeProperty(k){delete s[k]},getPropertyValue:k=>s[k]||'',getPropertyPriority:()=>'important'};return s}
const quiet=new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>0:quiet,apply:()=>quiet,set:()=>true})
function node(tag){
 const n={tag,id:'',children:[],style:style(),dataset:{},set:'',go:null,attrs:{},parentNode:null,classList:{add(){},remove(){},toggle(){},contains:()=>false},
  setAttribute(k,v){n.attrs[k]=v},getAttribute:k=>n.attrs[k]??null,removeAttribute(k){delete n.attrs[k]},addEventListener(){},querySelectorAll:()=>[],querySelector:()=>null,
  append(...c){for(const x of c){x.parentNode=n;n.children.push(x)}},after(x){n.next=x;x.parentNode=n.parentNode;x.previousElementSibling=n;x.isConnected=true;moving.includes(x)||moving.push(x)},remove(){n.isConnected=false;if(n.previousElementSibling)n.previousElementSibling=null}}
 if(tag==='canvas'){let w=300,h=150;const c={m:null,draws:0,setTransform(a,b,c2,d,e,f){if(a!==1)c.m=[a,e,f]},clearRect(){c.draws++}}
  Object.defineProperties(n,{width:{get:()=>w,set(v){w=v;c.m=null;allocations++}},height:{get:()=>h,set(v){h=v;c.m=null}}})
  const gl=new Proxy({},{get:(o,k)=>k==='getShaderParameter'?()=>true:k==='getProgramParameter'?()=>0:/^[A-Z_0-9]+$/.test(String(k))?1:()=>({})})
  n.ctx=c;n.getContext=k=>k==='2d'?new Proxy(c,{get:(o,q)=>q in o?o[q]:()=>quiet,set:(o,q,v)=>(o[q]=v,true)}):gl}
 return n
}
const wrap=node('div'),board=node('svg'),tile=node('g');wrap.getBoundingClientRect=()=>({left:screen.wrap[0],top:screen.wrap[1],width:innerWidth,height:innerHeight});Object.assign(wrap,{scrollLeft:0,scrollTop:0,clientLeft:0,clientTop:0})
Object.assign(board,{id:'board',parentElement:wrap,parentNode:wrap,isConnected:true,viewBox:{baseVal:{x:-20,y:-30,width:560,height:900}},getClientRects:()=>[1],getBoundingClientRect(){flush();return place(screen.board,shown(board))}});moving.push(board)
const HEX={x:300,y:210}
// Where a point of the board is drawn on screen, by the board itself.
const viaBoard=p=>{const r=board.getBoundingClientRect(),v=board.viewBox.baseVal,s=Math.min(r.width/v.width,r.height/v.height);return [r.left+r.width/2+(p.x-v.x-v.width/2)*s,r.top+r.height/2+(p.y-v.y-v.height/2)*s,s]}
tile.getBoundingClientRect=()=>{const [x,y,s]=viaBoard(HEX);return {left:x-38*s,top:y-38*s,width:76*s,height:76*s}}
const glass=()=>board.next,px=v=>parseFloat(v)
// The same point by a figure's canvas, and by the sheet of marks above it.
function glassBox(){flush();const b=glass(),r={left:px(b.style.left)+screen.wrap[0],top:px(b.style.top)+screen.wrap[1],width:px(b.style.width),height:px(b.style.height)};return {r,m:shown(b)}}
const through=({r,m},x,y)=>[r.left+r.width/2+m.x+(x-r.left-r.width/2)*m.k,r.top+r.height/2+m.y+(y-r.top-r.height/2)*m.k]
function viaCrew(p){const g=glassBox(),c=glass().children[0],[s,e,f]=c.ctx.m,k=g.r.width/c.width;return [...through(g,g.r.left+(p.x*s+e)*k,g.r.top+(p.y*s+f)*k),s*k*g.m.k]}
function viaMarks(p){const g=glassBox(),t=glass().children.find(n=>n.id==='board-top'),r=place(g.r,shown(t)),v=t.attrs.viewBox.split(' ').map(Number),s=Math.min(r.width/v[2],r.height/v[3]);return [...through(g,r.left+r.width/2+(p.x-v[0]-v[2]/2)*s,r.top+r.height/2+(p.y-v[1]-v[3]/2)*s),s*g.m.k]}
const P={x:80,y:640}
function gap(){const a=viaBoard(P),out={};for(const [n,b] of [['crew',viaCrew(P)],['marks',viaMarks(P)]])out[n]=Math.max(Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1]),Math.abs(a[2]-b[2])*100);return out}

const ids={board},doc={hidden:false,body:null,createElement:node,createElementNS:(n,t)=>{const e=node(t);moving.push(e);return e},addEventListener(){},
 getElementById:k=>ids[k]||(k==='crew-stage'?glass()?.isConnected?glass():null:k==='board-top'?glass()?.isConnected?glass().children.find(n=>n.id===k)||null:null:null),
 querySelector:s=>s==='#modal-root .modal'&&modal?{}:null}
const on=new Set(['ferry-ui']);classes={add:c=>on.add(c),remove:c=>on.delete(c),contains:c=>on.has(c)};doc.body={classList:classes}
let observed=null;const listeners={resize:new Set()}
Object.assign(globalThis,{document:doc,innerWidth:393,innerHeight:852,Path2D:class{},ResizeObserver:class{constructor(f){observed=f}observe(){}},matchMedia:()=>({matches:false}),
 requestAnimationFrame:f=>(frames.push(f),++id),cancelAnimationFrame(){},getComputedStyle:el=>{flush();const m=shown(el);return {transform:!el.go&&!el.set?'none':`matrix(${m.k}, 0, 0, ${m.k}, ${m.x}, ${m.y})`}},
 DOMMatrixReadOnly:class{constructor(s){const m=parse(s);this.a=this.d=m.k;this.e=m.x;this.f=m.y}},addEventListener:(k,f)=>listeners[k]?.add(f),removeEventListener:(k,f)=>listeners[k]?.delete(f)})
globalThis.setTimeout=(f,ms=0)=>{timers.push({f,at:now+ms,id:++id});return id};globalThis.clearTimeout=k=>{timers=timers.filter(t=>t.id!==k)}
Object.defineProperty(globalThis,'devicePixelRatio',{get:()=>dpr});performance.now=()=>now
const Living=await import(pathToFileURL(path.join(dist,'ferry/crew/live.js')))
const settings={motion:true},camera=new Function('$','E','settings','REDUCE_MQ','fallenGeneralHex','victoryCrown','svgEl',cameraSource+';return {focus:focusFallenGeneral,clear:clearVictoryCamera}')(
 s=>s==='#board'?board:s==='#tokens'?{after(){}}:s==='#island'?null:/data-hex/.test(s)?tile:null,{key:()=>'3,2'},settings,{matches:false},()=>({q:3,r:2}),()=>({remove(){}}),()=>null)

const tick=ms=>{now+=ms;const due=timers.filter(t=>t.at<=now);timers=timers.filter(t=>t.at>now);for(const t of due)t.f();const f=frames;frames=[];for(const g of f)g(now)}
const run=(ms,step,seen)=>{for(let t=0;t<ms;t+=step){tick(step);seen?.()}}
const PORTRAIT={wrap:[0,60],board:{left:-10,top:90,width:413,height:664}},LANDSCAPE={wrap:[0,20],board:{left:220,top:24,width:230,height:370}}
let stop=()=>{}
function setup({warm=7}={}){
 camera.clear();modal=false;stop();dpr=2;globalThis.innerWidth=393;globalThis.innerHeight=852;screen=structuredClone(PORTRAIT);settings.motion=true;observed?.()
 Living.sync({mapId:0,firstTeam:'S',units:{},history:[]},p=>p);run(warm*16,16);assert(glass().children[0].ctx.m,'the crew is drawn')
 assert(gap().crew<.2&&gap().marks<.2,'aligned in play');allocations=0
}
// The last knockout is still leaving when the result arrives, for `ms`.
const busy=ms=>{const off=Living.order.paint(()=>{});stop=off;const end=now+ms;return ()=>{if(now>=end)off()}}
const worst=()=>{const w={crew:0,marks:0};return [w,()=>{const g=gap();for(const k in w)w[k]=Math.max(w[k],g[k])}]}
export const measure=(fps,leaving)=>{setup();const [w,see]=worst(),end=busy(leaving);modal=true;camera.focus();run(700,1000/fps,()=>{see();end()});run(2500,1000/fps,end);return {fps,leaving,during:w,after:gap(),allocations}}

if(process.env.MEASURE){const rows=[];for(const fps of [60,30,20,10,5])for(const leaving of [0,300,900,2500])rows.push(measure(fps,leaving));fs.writeFileSync(process.env.MEASURE,JSON.stringify(rows.map(r=>({...r,during:{crew:+r.during.crew.toFixed(1),marks:+r.during.marks.toFixed(1)},after:{crew:+r.after.crew.toFixed(1),marks:+r.after.marks.toFixed(1)}})),null,1))}
else{
test('figures and marks ride with the board through the zoom, at any frame rate',()=>{
 for(const fps of [60,30,20,10,5,2])for(const leaving of [0,300,900,2500]){
  const r=measure(fps,leaving);for(const part of ['crew','marks'])for(const when of ['during','after'])assert(r[when][part]<.6,`${fps} fps, leaving ${leaving}: ${part} ${when} off by ${r[when][part]}`)
 }
})
test('it finishes with no crew frame at all',()=>{
 setup();modal=true;camera.focus();const [w,see]=worst()
 for(let i=0;i<20;i++){now+=50;see()}
 assert(w.crew<.6&&w.marks<.6);assert(shown(board).k>1.2);assert.equal(shown(glass()).k,shown(board).k)
})
test('the closer view keeps its sharpness, from one repaint, then the crew rests again',()=>{
 setup();modal=true;const before=glass().children[1].width,draws=glass().children[0].ctx.draws;camera.focus();run(1500,50)
 const k=shown(board).k,c=glass().children[1],r=board.getBoundingClientRect(),want=Math.min(2*r.width,Math.sqrt(3.2e6*r.width/r.height))
 assert(Math.abs(c.width-want)<=1,`${c.width} for ${want}`);assert(c.width>before&&k>1.2)
 assert.equal(glass().children[0].ctx.draws,draws+1);assert(allocations<=3,'each sheet is sized once')
})
test('leaving during or after the zoom hands back the play layout exactly',()=>{
 for(const at of [0,120,350,1200])for(const step of [16,100,250]){
  setup();const was={...glass().style},size=glass().children[1].width;modal=true;camera.focus();run(at,step);camera.clear()
  assert(gap().crew<.6&&gap().marks<.6,'the very moment it ends');modal=false;Living.sync({mapId:0,firstTeam:'S',units:{},history:[]},p=>p);run(400,step)
  assert(!glass().style.transform&&!glass().style.transition);assert(gap().crew<.2&&gap().marks<.2)
  for(const k of ['left','top','width','height'])assert.equal(glass().style[k],was[k]);assert.equal(glass().children[1].width,size)
  assert.equal(listeners.resize.size,0)
 }
})
test('a turned or resized screen is followed, mid-zoom and after the crew rests',()=>{
 for(const at of [150,1500])for(const step of [16,100,250])for(const same of [false,true]){
  setup();modal=true;camera.focus();run(at,step)
  if(same){globalThis.innerHeight=790;screen.board.top-=31}else{globalThis.innerWidth=852;globalThis.innerHeight=393;screen=structuredClone(LANDSCAPE)}
  for(const f of listeners.resize)f();if(!same)observed();run(600,step)
  const g=gap();assert(g.crew<.6&&g.marks<.6,JSON.stringify({at,step,same,g}))
 }
})
test('play itself is untouched: same sheet sizes, no camera transform, refits only on the old beat',()=>{
 for(const [d,W] of [[1,413],[2,826],[3,826]]){setup();dpr=d;observed();run(64,16);assert.equal(glass().children[1].width,W);assert(!glass().style.transform)}
 setup();let reads=0;const old=board.getBoundingClientRect;board.getBoundingClientRect=()=>{reads++;return old()};run(1600,16);board.getBoundingClientRect=old;assert.equal(reads,5)
})
test('the wider ice-shelf frame rides the zoom and is kept when it ends',()=>{
 const vb=board.viewBox.baseVal,usual={...vb}
 try{
  for(const fps of [60,20,5])for(const leaving of [0,900]){
   Object.assign(vb,usual);setup();Object.assign(vb,{x:-83,y:-130,width:686,height:1103});run(400,16)
   const wide={...vb};assert(gap().crew<.2&&gap().marks<.2,'framed in play')
   const [w,see]=worst(),end=busy(leaving);modal=true;camera.focus();run(1500,1000/fps,()=>{see();end()})
   for(const part of ['crew','marks'])assert(w[part]<.6,`${fps} fps, leaving ${leaving}: ${part} off by ${w[part]}`)
   assert.deepEqual({...vb},wide);camera.clear();assert.deepEqual({...vb},wide);assert(gap().crew<.6&&gap().marks<.6)
  }
 }finally{Object.assign(vb,usual)}
})
test('the water follows the board behind the results sheet, then rests',()=>{
 const river=fs.readFileSync(path.join(dist,'ferry/river.js'),'utf8').replace(/\r/g,'')
 const cut=(a,b)=>{const i=river.indexOf(a),j=river.indexOf(b,i);assert(i>0&&j>i,a);return river.slice(i,j)}
 const r={left:-10,top:90,width:413,height:664},v={x:0,y:0,width:560,height:900},page={hidden:false,querySelector:()=>({})},style={}
 let draws=0;const el={viewBox:{baseVal:v},getBoundingClientRect:()=>({...r}),getScreenCTM:()=>({a:r.width/v.width,d:r.height/v.height,e:r.left-v.x*r.width/v.width,f:r.top-v.y*r.height/v.height}),closest:()=>({getBoundingClientRect:()=>({left:0,top:60}),scrollLeft:0,scrollTop:0,clientLeft:0,clientTop:0})}
 const make=new Function('$','document','cv','paint','requestAnimationFrame','performance','devicePixelRatio',`let raf=0,shown=true,ready=true,then=0,tier=3,fitAt=0,box=null,seat='',bay=[0,0],clock=0,gap=33,judged=0
  const wanted=()=>true,calmed=()=>false,show=()=>{},track=()=>{},physics=()=>{},stirred=()=>false,draw=()=>{paint();bay=[...box.water]}
  ${/^const stand=.*$/m.exec(river)?.[0]||''}
  ${cut('function fit(){','const spot=')}${cut('const covered=','const stirred=')}${cut('function tick(now){','function wake()')}
  return {tick,fit,view:()=>box}`)
 const water=make(()=>el,page,{style,width:0,height:0},()=>draws++,()=>1,{now:()=>0},2)
 water.fit();const rest=n=>{draws=0;for(let i=0;i<n;i++)water.tick(i*16);return draws}
 assert.equal(rest(20),0,'still board, still water')
 for(let i=1;i<=10;i++){r.left-=9;r.top+=12;r.width+=20;r.height+=32;water.tick(i*16);assert.equal(parseFloat(style.left),r.left);assert.equal(parseFloat(style.top),r.top-60);assert.equal(parseFloat(style.width),r.width)}
 assert.equal(rest(20),0,'rests once the zoom ends')
 Object.assign(v,{x:-63,y:-100,width:686,height:1103});water.tick(1);assert.deepEqual(water.view().vb,[-63,-100,686,1103],'the ice-shelf frame, in the same rectangle');assert.equal(rest(20),0)
 Object.assign(r,{left:0,top:0,width:0,height:0});assert.equal(rest(20),0,'a hidden board costs no drawing')
 r.width=413;r.height=664;page.hidden=true;assert.equal(rest(20),0,'a hidden page neither')
})
test('with motion off the camera cuts straight to its place and the crew steps aside',()=>{
 setup();on.add('reduced-motion');Living.sync({mapId:0,firstTeam:'S',units:{},history:[]},p=>p);assert(!glass().isConnected);modal=true;camera.focus()
 flush();assert(!board.go&&shown(board).k>1.2);camera.clear();on.delete('reduced-motion');board.next=null
 Object.defineProperty(board,'next',{value:null,writable:true})
})
}
