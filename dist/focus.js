// The one light for lessons and page guides (approved "Clear tiles", 27 Dec).
// Everything turns grey except the thing being taught, which keeps its own flat
// colour. Purely visual: nothing here can be tapped, focused or read aloud.
//
// light(owner, measure) paints what measure() returns:
//  rects   [{x,y,w,h,r}]      controls, cards and stat rows
//  hexes   [{x,y,w,h,tint}]   board tiles; tint marks the one a unit stands on
//  shapes  [{x,y,w,h,paths}]  painted signs and lamps, cut to their drawn outline
//  figures [{token,big}]      units and buildings, cut to their painted outline
//  others  [{token,big}]      neighbours who lean over a lit tile, kept grey
// It paints when the lesson, page or window changes. Only while a living crew
// member is lit does it look again, about ten times a second, to follow them;
// otherwise it checks for one second after a change, then stops.
const NS='http://www.w3.org/2000/svg',GREY='#808080',DIM='rgba(9,14,20,.56)'
let grey,dim,art,crew,cut,now=null,timer=0,frame=0,last='',rest=0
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
 now=null;clearTimeout(timer);cancelAnimationFrame(frame)
 if(grey)for(const el of [grey,dim,art,crew])el.style.display='none'
}
export function relight(owner){if(now?.owner===owner)look()}

const box=el=>el.getBoundingClientRect()
const live=f=>f.token.classList.contains('crew-live')&&document.querySelectorAll('#crew-stage canvas')[1]
// Health and status stamps belong to their unit but sit on another layer.
const stamps=f=>[...document.querySelectorAll('#ff-readings>[data-actor="'+CSS.escape(f.token.id)+'"] .ff-stamps>*')].map(box).filter(r=>r.width)
const foot=f=>{const r=box(f.token.querySelector('.unit-hit,.building-hit')||f.token);return {x:r.left+r.width/2,y:r.top+r.height/2,u:r.width*.5813}}
function hexPath(c,{x,y,w,h}){
 const X=x+w/2,Y=y+h/2
 c.beginPath();for(let i=0;i<6;i++){const a=(i+.5)*Math.PI/3;c.lineTo(X+Math.cos(a)*w*.5774*.965,Y+Math.sin(a)*h*.5*.965)}c.closePath()
}
const round=(c,x,y,w,h,r)=>{c.beginPath();c.roundRect?c.roundRect(x,y,w,h,r):c.rect(x,y,w,h)}
const pill=(c,r,o=0)=>round(c,r.left-o,r.top-o,r.width+2*o,r.height+2*o,Math.min(r.width,r.height)/2+o)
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
// One figure from the crew's own canvas, clipped to the room it stands in.
function pose(c,f,wide=1.35){
 const skin=live(f);if(!skin)return
 const {x,y,u}=foot(f),s=box(skin),big=f.big?1.5:1,w=u*wide*big
 c.save();c.beginPath();c.rect(x-w,y-u*2.2*big,2*w,u*(2.2*big+.6));c.clip();c.drawImage(skin,s.left,s.top,s.width,s.height);c.restore()
}
function size(c){
 const d=Math.min(2,devicePixelRatio||1),W=Math.round(innerWidth*d),H=Math.round(innerHeight*d)
 if(c.width!==W||c.height!==H){c.width=W;c.height=H}
 const x=c.getContext('2d');x.setTransform(d,0,0,d,0,0);return x
}
function veil(scene,posed){
 const c=size(cut);c.clearRect(0,0,innerWidth,innerHeight);c.fillStyle='#000'
 for(const h of scene.hexes){hexPath(c,h);c.fill()}
 if(scene.hexes.length&&scene.others.length){
  c.globalCompositeOperation='destination-out'
  for(const f of scene.others){if(posed)pose(c,f,1.7);for(const r of stamps(f)){pill(c,r,3.5);c.fill()}}
  c.globalCompositeOperation='source-over'
 }
 for(const f of scene.figures)for(const r of stamps(f)){pill(c,r);c.fill()}
 for(const r of scene.rects){round(c,r.x,r.y,r.w,r.h,Math.min(r.r??10,r.w/2,r.h/2));c.fill()}
 for(const s of shapes(scene))outline(c,s)
 for(const [el,tone] of [[grey,GREY],[dim,DIM]]){
  const x=size(el);x.setTransform(1,0,0,1,0,0)
  x.globalCompositeOperation='copy';x.fillStyle=tone;x.fillRect(0,0,el.width,el.height)
  x.globalCompositeOperation='destination-out';x.drawImage(cut,0,0);x.globalCompositeOperation='source-over'
 }
}
// Tile wash, then drawn figures (buildings, and every unit when motion is off).
function drawn(scene){
 const marks=scene.figures.flatMap(stamps),W=innerWidth,H=innerHeight
 const m=document.querySelector('#board')?.getScreenCTM?.()
 const points=h=>Array.from({length:6},(_,i)=>{const a=(i+.5)*Math.PI/3;return (h.x+h.w/2+Math.cos(a)*h.w*.5774*.965).toFixed(1)+','+(h.y+h.h/2+Math.sin(a)*h.h*.5*.965).toFixed(1)}).join(' ')
 const stand=(f,c='')=>live(f)?'':'<use'+c+' href="#'+f.token.id+'"/>'
 const figures=scene.figures.map(f=>stand(f)).join(''),others=scene.hexes.length?scene.others.map(f=>stand(f,' class="teach-far"')).join(''):''
 const frame=s=>s&&m?'<g transform="matrix('+[m.a,m.b,m.c,m.d,m.e,m.f].join(' ')+')">'+s+'</g>':''
 art.setAttribute('viewBox','0 0 '+W+' '+H)
 art.innerHTML='<defs><mask id="teach-stamps" maskUnits="userSpaceOnUse" x="0" y="0" width="'+W+'" height="'+H+'"><path fill="#fff" d="M0 0H'+W+'V'+H+'H0Z"/>'+
  marks.map(r=>'<rect x="'+r.left+'" y="'+r.top+'" width="'+r.width+'" height="'+r.height+'" rx="'+Math.min(r.width,r.height)/2+'"/>').join('')+'</mask></defs>'+
  '<g mask="url(#teach-stamps)">'+scene.hexes.filter(h=>h.tint).map(h=>'<polygon points="'+points(h)+'"/>').join('')+frame(others)+frame(figures)+'</g>'
}
function living(scene){
 const c=size(crew);c.clearRect(0,0,innerWidth,innerHeight)
 for(const f of scene.figures)pose(c,f)
 c.globalCompositeOperation='destination-out'
 for(const f of scene.figures)for(const r of stamps(f)){pill(c,r);c.fill()}
 c.globalCompositeOperation='source-over'
}
// A card's cost disc hangs below its frame, so a lit card keeps the whole disc.
export function seals(el,view){
 const face=el.closest('.ferry-card')||el,b=view?.getBoundingClientRect()
 return [...face.querySelectorAll('.ferry-card-cost')].map(d=>d.getBoundingClientRect())
  .filter(r=>r.width&&(!b||r.top>b.top&&r.bottom<b.bottom)).map(r=>({x:r.left-4,y:r.top-4,w:r.width+8,h:r.height+8,r:99}))
}
const shape=s=>JSON.stringify([innerWidth,innerHeight,s.rects,s.hexes,shapes(s),s.figures.map(f=>[f.token.id,!!live(f),foot(f),stamps(f).map(r=>[r.left,r.top,r.width])]),s.others.map(f=>[f.token.id,!!live(f),foot(f)])],(k,v)=>typeof v==='number'?Math.round(v*2)/2:v)
function look(){
 clearTimeout(timer);cancelAnimationFrame(frame)
 if(!now)return
 const scene=now.measure()
 const show=!!scene;for(const el of [grey,dim,art,crew])el.style.visibility=show?'':'hidden'
 if(!show){last='';grey.dataset.lit='';return}
 const next=shape(scene),moved=next!==last;last=next
 if(moved)rest=performance.now()+1000
 if(moved){
  veil(scene,false);drawn(scene);size(crew).clearRect(0,0,innerWidth,innerHeight)
  grey.dataset.lit=[...scene.rects,...scene.hexes,...shapes(scene)].map(r=>[r.x,r.y,r.w,r.h].map(Math.round)).join(';')
 }
 if(!scene.figures.some(live)&&!scene.others.some(f=>scene.hexes.length&&live(f))){if(performance.now()<rest)timer=setTimeout(look,120);return}
 // The crew's canvas is only readable in the frame that painted it. A resize
 // observer reports after that frame's drawing and before it reaches the screen.
 frame=requestAnimationFrame(()=>new ResizeObserver((_,o)=>{
  o.disconnect();if(!now)return
  if(moved&&scene.hexes.length&&scene.others.length)veil(scene,true)
  living(scene)
  if(scene.figures.some(live))timer=setTimeout(look,moved?16:90)
  else if(performance.now()<rest)timer=setTimeout(look,120)
 }).observe(crew))
}
