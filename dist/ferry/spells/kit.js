// Shared drawing kit for spell effects. Everything is a pure function of time in
// board units, so a sequence can be slowed, paused, replayed or filmed exactly.
export const INK='#17313a',CREAM='#fff2ce',JADE='#2f9c8f',BRICK='#a7432b',AMBER='#ffc970',GOLD='#e59a2f',ICE='#dcf8fb',FROST='#8fd2e2',DEEP='#2a6b86',PLUM='#8a4e86',ROSE='#d98bb4',LIME='#d9ea86',MOSS='#5f7d3d',LEAF='#8da84c',RUST='#c4602c',SHIELD='#235675'

export const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v
export const seg=(t,a,b)=>clamp((t-a)/(b-a))
export const mix=(a,b,k)=>a+(b-a)*k
export const out=k=>1-(1-k)**3
export const outHard=k=>1-(1-k)**5
export const inn=k=>k*k*k
export const inOut=k=>k<.5?4*k*k*k:1-(-2*k+2)**3/2
export const spring=k=>k<=0?0:k>=1?1:1+2.2*(k-1)**3+1.2*(k-1)**2
// Up quickly, stay, leave. The three numbers are lengths in milliseconds.
export const life=(t,rise,stay,leave)=>t<=0?0:t<rise?out(t/rise):t<rise+stay?1:1-inn(seg(t,rise+stay,rise+stay+leave))
export function random(seed){let a=seed>>>0||1;return ()=>{a=a+0x6d2b79f5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
export const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0}

// ---- Points and paths ----------------------------------------------------------
const n=v=>Math.round(v*10)/10
export const poly=(p,open)=>p.length?'M'+p.map(v=>n(v.x)+' '+n(v.y)).join('L')+(open?'':'Z'):''
export const pt=(x,y)=>({x,y})
export const add=(a,b,k=1)=>({x:a.x+b.x*k,y:a.y+b.y*k})
export const lerp=(a,b,k)=>({x:mix(a.x,b.x,k),y:mix(a.y,b.y,k)})
export const gap=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y)
export const unit=(a,b)=>{const d=gap(a,b)||1;return {x:(b.x-a.x)/d,y:(b.y-a.y)/d}}
export const spin=(p,r,s=1)=>{const c=Math.cos(r)*s,k=Math.sin(r)*s;return {x:p.x*c-p.y*k,y:p.x*k+p.y*c}}
export const put=(shape,at,r=0,s=1,sy=1)=>shape.map(p=>{const q=spin(p,r,s);return {x:at.x+q.x,y:at.y+q.y*sy}})
// A soft closed outline through the points.
export function soft(p){
 const m=p.map((v,i)=>lerp(v,p[(i+1)%p.length],.5)),k=p.length
 return `M${n(m[k-1].x)} ${n(m[k-1].y)}`+p.map((v,i)=>`Q${n(v.x)} ${n(v.y)} ${n(m[i].x)} ${n(m[i].y)}`).join('')+'Z'
}
export function measure(p){const at=[0];for(let i=1;i<p.length;i++)at.push(at[i-1]+gap(p[i-1],p[i]));return at}
export function slice(p,a,b){
 const m=measure(p),total=m.at(-1),A=a*total,B=b*total,res=[]
 if(B<=A)return res
 if(total<.01)return [p[0],p[0]] // neighbours share a corner: a route of no length
 const where=d=>{let i=1;while(i<m.length-1&&m[i]<d)i++;return lerp(p[i-1],p[i],m[i]===m[i-1]?0:clamp((d-m[i-1])/(m[i]-m[i-1])))}
 res.push(where(A));for(let i=0;i<p.length;i++)if(m[i]>A&&m[i]<B)res.push(p[i]);res.push(where(B));return res
}
export const along=(p,k)=>slice(p,0,Math.max(.0001,k)).at(-1)||p[0]
// A curve sampled into points, bowed to one side by `bow` of its length.
export function arc(a,b,bow=.15,steps=18){
 const dx=b.x-a.x,dy=b.y-a.y,c={x:(a.x+b.x)/2-dy*bow*2,y:(a.y+b.y)/2+dx*bow*2}
 return Array.from({length:steps+1},(_,i)=>{const t=i/steps;return {x:(1-t)**2*a.x+2*t*(1-t)*c.x+t*t*b.x,y:(1-t)**2*a.y+2*t*(1-t)*c.y+t*t*b.y}})
}
// A brush stroke with real thickness: width(0..1) is the full width at that point.
export function brush(p,width,smooth=true){
 if(p.length<2)return ''
 const m=measure(p),total=m.at(-1),L=[],R=[];if(total<.01)return ''
 for(let i=0;i<p.length;i++){
  const a=p[Math.max(0,i-1)],b=p[Math.min(p.length-1,i+1)],d=unit(a,b),w=width(m[i]/total)/2
  L.push({x:p[i].x-d.y*w,y:p[i].y+d.x*w});R.push({x:p[i].x+d.y*w,y:p[i].y-d.x*w})
 }
 const ring=[...L,...R.reverse()];return smooth?soft(ring):poly(ring)
}
// Hexes as the board draws them.
export const CORNERS=[pt(0,-38.1),pt(38.1,-19.05),pt(38.1,19.05),pt(0,38.1),pt(-38.1,19.05),pt(-38.1,-19.05)]
export const hexAt=(c,s=1)=>CORNERS.map(v=>({x:c.x+v.x*s,y:c.y+v.y*s}))
export const clipBehind=(p,o,d)=>{ // keep the part of a polygon where (v-o)·d <= 0
 const res=[],f=v=>(v.x-o.x)*d.x+(v.y-o.y)*d.y
 for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],A=f(a),B=f(b);if(A<=0)res.push(a);if(A<0!==B<0&&A!==B)res.push(lerp(a,b,A/(A-B)))}
 return res
}
// Thrown pieces: straight up and out, then down onto the water.
export const toss=(o,v,t,g=.0011)=>({x:o.x+v.x*t,y:o.y+v.y*t+g*t*t})
export const landing=(o,v,ground,g=.0011)=>{const c=o.y-ground,b=v.y;return (-b+Math.sqrt(Math.max(0,b*b-4*g*c)))/(2*g)}

// ---- Pens ------------------------------------------------------------------------
// Every effect draws through this. A pen only has to know how to put down one shape.
class Pen{
 poly(p,style){this.shape(poly(p),style)}
 line(p,style){this.shape(poly(p,true),style)}
 dot(c,r,style,ry=r){if(r>.1)this.shape(`M${n(c.x-r)} ${n(c.y)}a${n(r)} ${n(ry)} 0 1 0 ${n(2*r)} 0a${n(r)} ${n(ry)} 0 1 0 ${n(-2*r)} 0`,style)}
 // Many round lumps as one silhouette: smoke, spore cloud, heaped snow.
 mass(lumps,style,grow=0,squash=.8){this.shape(lumps.map(l=>{const r=l.r+grow;return r>.6?`M${n(l.x-r)} ${n(l.y)}a${n(r)} ${n(r*squash)} 0 1 0 ${n(2*r)} 0a${n(r)} ${n(r*squash)} 0 1 0 ${n(-2*r)} 0`:''}).join(''),style)}
 // Water reacting to something that touched it: one light ring, one dark.
 ripple(c,t,size=1,tone=CREAM,span=520){
  if(t<=0||t>=span)return;const k=t/span,r=30*size*mix(.3,1.45,out(k))
  this.dot(c,r,{stroke:INK,width:1.6,alpha:.4*(1-k)},r*.34);this.dot(c,r*.86,{stroke:tone,width:3*(1-k)+.6,alpha:(1-k)**.7},r*.86*.34)
 }
}
// On the living crew's own canvases: one sheet under the figures, one over them.
export class Brush extends Pen{
 constructor(){super();this.c=null;this.fade=1}
 begin(c,fade=1){this.c=c;this.fade=fade;c.save();c.lineJoin='round'}
 shape(d,{fill='none',stroke='none',width=0,alpha=1,dash='',cap='round'}={}){
  if(!d||alpha<=.004)return
  const c=this.c,path=new Path2D(d);c.globalAlpha=Math.min(1,alpha)*this.fade
  if(fill!=='none'){c.fillStyle=fill;c.fill(path)}
  if(stroke!=='none'){c.strokeStyle=stroke;c.lineWidth=width;c.lineCap=cap;c.setLineDash(dash?dash.split(/[ ,]+/).map(Number):[]);c.stroke(path)}
 }
 end(){this.c.restore();this.c=null}
}
// Without the living crew: pooled SVG paths in the drawn board's effect planes.
const NS='http://www.w3.org/2000/svg'
export class Paths extends Pen{
 constructor(host){super();this.host=host;this.pool=[];this.used=0}
 begin(){this.used=0}
 shape(d,{fill='none',stroke='none',width=0,alpha=1,dash='',cap='round'}={}){
  if(!d||alpha<=.004)return
  let p=this.pool[this.used]
  if(!p){p={el:document.createElementNS(NS,'path'),is:{}};p.el.setAttribute('stroke-linejoin','round');this.host.append(p.el);this.pool.push(p)}
  this.used++
  this.set(p,'d',d);this.set(p,'fill',fill);this.set(p,'stroke',stroke);this.set(p,'opacity',alpha>=.996?'1':alpha.toFixed(2))
  if(stroke!=='none'){this.set(p,'stroke-width',n(width)+'');this.set(p,'stroke-dasharray',dash);this.set(p,'stroke-linecap',cap)}
  this.set(p,'visibility','visible')
 }
 set(p,k,v){if(p.is[k]!==v){p.is[k]=v;v===''?p.el.removeAttribute(k):p.el.setAttribute(k,v)}}
 end(){for(let i=this.used;i<this.pool.length;i++)this.set(this.pool[i],'visibility','hidden')}
}
// As markup, for something that stays on the board.
export class Ink extends Pen{
 constructor(){super();this.html=''}
 shape(d,{fill='none',stroke='none',width=0,alpha=1}={}){if(d&&alpha>.004)this.html+=`<path d="${d}" fill="${fill}" stroke-linejoin="round" stroke-linecap="round"${stroke==='none'?'':` stroke="${stroke}" stroke-width="${n(width)}"`}${alpha>=.996?'':` opacity="${alpha.toFixed(2)}"`}/>`}
}
export const foot=p=>pt(p.x,p.y+9)
export const chest=p=>pt(p.x,p.y-20)
