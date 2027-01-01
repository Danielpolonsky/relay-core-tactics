// The one light for lessons and page guides (approved "Clear tiles", 27 Dec).
// Everything turns grey except the thing being taught, which keeps its own flat
// colour. Purely visual: nothing here can be tapped, focused or read aloud.
//
// light(owner, measure) paints what measure() returns:
//  rects   [{x,y,w,h,r}]      controls, cards and stat rows
//  hexes   [{x,y,w,h}]        board tiles the player may choose
//  shapes  [{x,y,w,h,paths,over}]  painted signs and lamps, cut to their drawn
//                             outline; over holds the paint hanging in front
//  figures [{token}]          units and buildings, cut to their painted outline
//  others  [{token}]          neighbours close enough to overlap, kept grey
// Nothing around a lit thing is lit with it: no tile under a unit, no margin
// around a card. The living crew paint themselves here each frame (limelight).
// The rest repaints when the lesson, page or window changes, and looks again
// about ten times a second while a living crew member is lit.
const NS='http://www.w3.org/2000/svg',GREY='#808080',DIM='rgba(9,14,20,.56)'
// crew/live.js calls paint(sheet) once a frame with only the figures that have a
// tone: 0 in colour, 1 grey.
export const limelight={paint:null,tone:()=>null,due:false}
let grey,dim,art,crew,cut,now=null,timer=0,last='',rest=0
function build(){
 const layer=(tag,id)=>{
  const el=tag==='svg'?document.createElementNS(NS,tag):document.createElement(tag)
  el.id=id;el.setAttribute('class','teach-veil');el.setAttribute('aria-hidden','true');document.body.append(el);return el
 }
 grey=layer('canvas','teach-grey');dim=layer('canvas','teach-dim');art=layer('svg','teach-art');crew=layer('canvas','teach-crew')
 cut=document.createElement('canvas')
}
let routeObserver
function watchRoute(owner){
 routeObserver?.disconnect()
 const tiles=owner==='lesson'&&document.getElementById('tiles')
 if(!tiles)return
 // Touch and keyboard previews can change without advancing the lesson, even
 // when reduced motion has stopped the repaint timer.
 routeObserver??=new MutationObserver(()=>relight('lesson'))
 routeObserver.observe(tiles,{subtree:true,attributes:true,attributeFilter:['data-walk']})
 // Cycle opens up while a card is dragged. The light opens with it.
 routeObserver.observe(document.body,{attributes:true,attributeFilter:['class']})
}
export function light(owner,measure){
 watchRoute(owner)
 now={owner,measure}
 if(!grey)build()
 for(const el of [grey,dim,art,crew])el.style.display=''
 last='';look()
}
export function dark(owner){
 if(owner&&now?.owner!==owner)return
 routeObserver?.disconnect()
 now=null;limelight.paint=null;clearTimeout(timer)
 if(grey)for(const el of [grey,dim,art,crew])el.style.display='none'
}
export function relight(owner){if(now?.owner===owner)look()}

const box=el=>el.getBoundingClientRect()
const live=f=>f.token.classList.contains('crew-live')&&document.querySelectorAll('#crew-stage canvas')[1]
const uid=f=>f.token.id.replace(/^(unit|building)-/,'')
// Painted outlines as path data, so a badge or sign is cut exactly where its ink
// ends. m places the path on the screen.
export function inks(root){
 return [...root.querySelectorAll('path,rect,circle')].map(el=>{
  const n=k=>Number(el.getAttribute(k))||0,line=el.getAttribute('stroke'),{a,b,c,d,e,f}=el.getScreenCTM()
  let path=el.getAttribute('d')
  if(el.tagName==='circle'){const r=n('r'),x=n('cx'),y=n('cy');path=`M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0Z`}
  if(el.tagName==='rect'){const x=n('x'),y=n('y'),w=n('width'),h=n('height'),r=Math.min(n('rx'),w/2,h/2),q=`a${r} ${r} 0 0 1 `;path=`M${x+r} ${y}h${w-2*r}${q}${r} ${r}v${h-2*r}${q}${-r} ${r}h${2*r-w}${q}${-r} ${-r}v${2*r-h}${q}${r} ${-r}Z`}
  return {d:path,m:[a,b,c,d,e,f],line:line&&line!=='none'?n('stroke-width')||1:0,solid:el.getAttribute('fill')!=='none'}
 })
}
// Health and status stamps belong to their unit but sit on another layer.
const stamps=f=>[...document.querySelectorAll('#ff-readings>[data-actor="'+CSS.escape(f.token.id)+'"] .ff-stamps>*')].filter(el=>el.getBoundingClientRect().width).flatMap(inks)
const foot=f=>{const r=box(f.token.querySelector('.unit-hit,.building-hit')||f.token);return {x:r.left+r.width/2,y:r.top+r.height/2,u:r.width*.5813}}
function hexPath(c,{x,y,w,h}){
 const X=x+w/2,Y=y+h/2
 c.beginPath();for(let i=0;i<6;i++){const a=(i+.5)*Math.PI/3;c.lineTo(X+Math.cos(a)*w*.5774*.965,Y+Math.sin(a)*h*.5*.965)}c.closePath()
}
const round=(c,x,y,w,h,r)=>{c.beginPath();c.roundRect?c.roundRect(x,y,w,h,r):c.rect(x,y,w,h)}
// Optional. A guide page lights only plain boxes.
const shapes=scene=>scene.shapes||[]
function outline(c,{paths}){
 c.save();c.strokeStyle='#000';c.lineCap='round'
 for(const {d,m,line,solid} of paths){
  const path=new Path2D(d)
  c.save();c.transform(...m);if(solid)c.fill(path);if(line){c.lineWidth=line;c.stroke(path)}c.restore()
 }
 c.restore()
}
function size(c){
 const d=Math.min(2,devicePixelRatio||1),W=Math.round(innerWidth*d),H=Math.round(innerHeight*d)
 if(c.width!==W||c.height!==H){c.width=W;c.height=H}
 const x=c.getContext('2d');x.setTransform(d,0,0,d,0,0);return x
}
function veil(scene){
 const c=size(cut);c.clearRect(0,0,innerWidth,innerHeight);c.fillStyle='#000'
 const keep=draw=>{c.globalCompositeOperation='destination-out';draw();c.globalCompositeOperation='source-over'}
 for(const h of scene.hexes){hexPath(c,h);c.fill()}
 if(scene.hexes.length)keep(()=>{for(const f of scene.others)outline(c,{paths:stamps(f)})})
 for(const f of scene.figures)outline(c,{paths:stamps(f)})
 for(const r of scene.rects){round(c,r.x,r.y,r.w,r.h,Math.min(r.r??10,r.w/2,r.h/2));c.fill()}
 for(const s of shapes(scene)){outline(c,s);if(s.over?.length)keep(()=>outline(c,{paths:s.over}))}
 for(const [el,tone] of [[grey,GREY],[dim,DIM]]){
  const x=size(el);x.setTransform(1,0,0,1,0,0)
  x.globalCompositeOperation='copy';x.fillStyle=tone;x.fillRect(0,0,el.width,el.height)
  x.globalCompositeOperation='destination-out';x.drawImage(cut,0,0);x.globalCompositeOperation='source-over'
 }
}
// Drawn figures: buildings, and every unit when motion is off. Only the figure
// itself is copied, never its reflection, shadow or ring.
function drawn(scene){
 const W=innerWidth,H=innerHeight,all=[...scene.figures.map(f=>({f,on:true})),...scene.others.map(f=>({f}))]
  .filter(({f})=>!live(f)).sort((a,b)=>foot(a.f).y-foot(b.f).y)
 const copy=({f,on})=>{
  const el=f.token.querySelector('.unit-art,.building-art')||f.token,m=el.parentNode.getScreenCTM?.();if(!m)return ''
  el.id||='teach-of-'+f.token.id
  return '<g transform="matrix('+[m.a,m.b,m.c,m.d,m.e,m.f].join(' ')+')"'+(on?'':' class="teach-far"')+'><use href="#'+el.id+'"/></g>'
 }
 const marks=all.flatMap(({f})=>stamps(f)).map(i=>'<path d="'+i.d+'" transform="matrix('+i.m.join(' ')+')" stroke="#000" stroke-width="'+i.line+'"/>').join('')
 art.setAttribute('viewBox','0 0 '+W+' '+H)
 art.innerHTML=!all.length?'':'<defs><filter id="teach-muted" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values=".13 .26 .05 0 .02 .13 .26 .05 0 .03 .13 .26 .05 0 .04 0 0 0 1 0"/></filter><mask id="teach-stamps" maskUnits="userSpaceOnUse" x="0" y="0" width="'+W+'" height="'+H+'"><path fill="#fff" d="M0 0H'+W+'V'+H+'H0Z"/>'+marks+'</mask></defs>'+
  '<g mask="url(#teach-stamps)">'+all.map(copy).join('')+'</g>'
}
// The living crew. live.js has just drawn only the lit figures and their grey
// neighbours, each in its real place, so nothing else can come along.
let marked=[],area=null
function follow(scene){
 const lit=new Map([...scene.others.map(f=>[f,1]),...scene.figures.map(f=>[f,0])].filter(([f])=>live(f)).map(([f,t])=>[uid(f),t]))
 const everyone=[...scene.figures,...scene.others]
 marked=everyone.flatMap(stamps)
 limelight.tone=id=>lit.get(id)
 limelight.paint=lit.size?sheet=>{
  const c=crew.getContext('2d'),s=box(sheet)
  if(area)c.clearRect(...area)
  // Two hexes around each figure is more room than any pose needs.
  let l=1/0,t=1/0,r=-1/0,b=-1/0
  for(const f of everyone){const {x,y,u}=foot(f);l=Math.min(l,x-u*4);r=Math.max(r,x+u*4);t=Math.min(t,y-u*5);b=Math.max(b,y+u*3)}
  area=[l-9,t-9,r-l+18,b-t+18]
  c.save();c.beginPath();c.rect(l,t,r-l,b-t);c.clip()
  c.drawImage(sheet,s.left,s.top,s.width,s.height)
  c.globalCompositeOperation='destination-out';outline(c,{paths:marked})
  c.restore()
 }:null
}
// A card's cost disc hangs below its frame, so a lit card keeps the whole disc
// and the dark ring drawn around it.
export function seals(el,view){
 const face=el.closest('.ferry-card')||el,b=view?.getBoundingClientRect()
 return [...face.querySelectorAll('.ferry-card-cost,.crew-cost')].map(d=>d.getBoundingClientRect())
  .filter(r=>r.width&&(!b||r.top>b.top&&r.bottom<b.bottom)).map(r=>{const rim=r.width*.07;return {x:r.left-rim,y:r.top-rim,w:r.width+2*rim,h:r.height+2*rim,r:99}})
}
const shape=s=>JSON.stringify([innerWidth,innerHeight,s.rects,s.hexes,shapes(s).map(x=>[x.x,x.y,x.w,x.h]),[s.figures,s.others].map(l=>l.map(f=>[f.token.id,!!live(f),foot(f),stamps(f).map(i=>[i.d,...i.m])]))],(k,v)=>typeof v==='number'?Math.round(v*2)/2:v)
function look(){
 clearTimeout(timer)
 if(!now)return
 const scene=now.measure()
 const show=!!scene;for(const el of [grey,dim,art,crew])el.style.visibility=show?'':'hidden'
 if(!show){last='';grey.dataset.lit='';limelight.paint=null;return}
 const next=shape(scene),moved=next!==last;last=next
 if(moved){
  rest=performance.now()+1000
  const ids=scene.figures.map(uid).join(';')
  const sameFocus=limelight.paint&&grey.dataset.crew===ids
  veil(scene);drawn(scene);follow(scene)
  // A tap can reflow the lesson after the crew has drawn this frame. Keep
  // the same figures lit until follow's next paint clears and replaces them.
  const ctx=size(crew)
  if(!sameFocus||!limelight.paint){ctx.clearRect(0,0,innerWidth,innerHeight);area=null}
  limelight.due=true
  grey.dataset.lit=[...scene.rects,...scene.hexes,...shapes(scene)].map(r=>[r.x,r.y,r.w,r.h].map(Math.round)).join(';')
  grey.dataset.crew=ids
 }
 if(limelight.paint)timer=setTimeout(look,moved?16:90)
 else if(performance.now()<rest)timer=setTimeout(look,document.body.classList.contains('order-drag')?16:120)
}
