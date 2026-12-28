// Shared staging for spell effects: when each unit is reached, how things
// travel, and the few marks every faction draws in its own material.
import {INK,CREAM,AMBER,pt,add,lerp,unit,gap,put,soft,poly,brush,arc,slice,along,seg,out,outHard,inn,inOut,spring,life,mix,clamp,random,hash,foot,chest} from './kit.js'

// ---- One effect --------------------------------------------------------------
// `at` says when a unit is reached. Everyone the order changed is asked, so no
// changed unit can be forgotten and nobody else is ever touched.
export function show(brief,{at,parts,first,still,tail=720,...rest}){
 const contacts=Object.fromEntries(brief.units.filter(u=>u.id).map(u=>[u.id,Math.round(at?.(u)??first)])),times=Object.values(contacts)
 const begin=first??(times.length?Math.min(...times):300),last=Math.max(begin,...times)
 const length=last+tail
 // Whatever is still about leaves together in the last moments, never at a cut.
 return {first:begin,contacts,still:still??last+70,length,paint(t,water,air){const left=1-inn(seg(t,length-240,length-8));if(left<=0)return;if(left<1)water=dim(water,left),air=dim(air,left);for(const part of parts)part(t,water,air)},...rest}
}
const dim=(pen,k)=>{const p=Object.create(pen);p.shape=(d,s={})=>pen.shape(d,{...s,alpha:(s.alpha??1)*k});return p}
export const target=b=>b.units.find(u=>u.main)||(b.to?{...b.to,id:null}:b.units.find(u=>u.id!==b.from.id)||{...b.from,id:null})
// After a pull, what happens to a unit happens where the rope left it.
export const landed=b=>({...b,units:b.units.map(u=>u.moved&&u.now?{...u,...u.now}:u)})
export const others=(b,u)=>b.units.filter(v=>v!==u)
export const own=(b,u)=>u.id===b.from.id
// What an order left behind, where it left it. Spores a host quietly gave away are spent ones.
export const given=b=>landed({...b,units:b.units.map(u=>u.tapped&&!u.spent?{...u,spent:u.tapped}:u)})
export const harmed=b=>b.units.filter(u=>u.id!==b.from.id&&u.damage!=null)
// The hexes straight ahead of the caster through the chosen one, as far as the board goes.
export const lane=(b,n)=>{const l=[],d=b.to?pt(b.to.x-b.from.x,b.to.y-b.from.y):pt(0,0);if(gap(d,pt(0,0))>4)for(let i=1;i<=n;i++){const c=b.board.find(h=>gap(h,add(b.from,d,i))<8);if(!c?.open)break;l.push(c)}return l}
// A walk that may not have happened: a caster already in place still gets a line of no length.
export const stride=(b,ms,marks)=>{const path=b.path.length>1?b.path:[b.from,b.end];return {path,where:walker(path,marks?.length===path.length?marks:pacing({path},ms))}}
export const seedOf=b=>hash(b.seed)
export const hand=(b,to)=>pt(b.from.x+(to&&to.x<b.from.x-1?-16:16),b.from.y-33)
export const flight=(a,b,pace=.95,lo=120,hi=270)=>clamp(70+gap(a,b)*pace,lo,hi)
export const each=(list,make)=>{const parts=list.map(make).flat();return (t,w,a)=>{for(const p of parts)p?.(t,w,a)}}

// ---- Travel --------------------------------------------------------------------
// A high throw: the shadow line stays straight, the height is added on top.
export const lob=(a,b,h=60,steps=18)=>Array.from({length:steps+1},(_,i)=>{const k=i/steps,p=lerp(a,b,k);return pt(p.x,p.y-4*h*k*(1-k))})
export function mover(path,from,span,ease=k=>k){
 return t=>{if(t<from||t>from+span)return null;const e=clamp(ease(seg(t,from,from+span)),.004,1),p=along(path,e),q=along(path,Math.min(1,e+.04)),o=along(path,Math.max(.001,e-.04));return {k:e,p,turn:Math.atan2(q.y-o.y,q.x-o.x)}}
}
// The stroke a thrown thing leaves behind it.
export function streak(pen,path,k,len,w,tone,ink=INK){const p=slice(path,Math.max(0,k-len),k);if(p.length<2)return;pen.shape(brush(p,v=>v*w+2.6),{fill:ink,alpha:.75});pen.shape(brush(p,v=>v*w),{fill:tone})}
// Where a walker is, from the moments their feet reach each hex.
export function walker(path,marks){return t=>{let i=1;while(i<marks.length-1&&t>marks[i])i++;return along(path,clamp((i-1+seg(t,marks[i-1],marks[i]))/(path.length-1),.001,1))}}
export const pacing=(b,ms,marks)=>marks||b.path.map((_,i,l)=>l.length<2?ms:ms*(.12+.88*i/(l.length-1)))

// ---- Cut paper -------------------------------------------------------------------
export function stamp(pen,shape,c,s,fill,{turn=0,flat=1,ink=INK,edge=1.8,round=false,alpha=1}={}){if(s>.3)pen.shape((round?soft:poly)(put(shape,c,turn,s,flat)),{fill,stroke:ink,width:edge,alpha})}
export const ngon=(n,r=1,turn=0,inner=0)=>Array.from({length:inner?n*2:n},(_,i,l)=>{const a=turn+i/(inner?n*2:n)*Math.PI*2,q=inner&&i%2?inner:r;return pt(Math.cos(a)*q,Math.sin(a)*q)})
export const cog=(teeth,depth=.24)=>Array.from({length:teeth*4},(_,i)=>{const a=(i+.5)/(teeth*4)*Math.PI*2,r=i%4<2?1:1-depth;return pt(Math.cos(a)*r,Math.sin(a)*r)})
export const CROSS=[pt(-.34,-1),pt(.34,-1),pt(.34,-.34),pt(1,-.34),pt(1,.34),pt(.34,.34),pt(.34,1),pt(-.34,1),pt(-.34,.34),pt(-1,.34),pt(-1,-.34),pt(-.34,-.34)]
export const HEATER=[pt(0,-1.05),pt(.52,-.86),pt(.92,-.86),pt(.86,.1),pt(.5,.72),pt(0,1.12),pt(-.5,.72),pt(-.86,.1),pt(-.92,-.86),pt(-.52,-.86)]
export const DROP=[pt(-1.5,0),pt(-.2,-.72),pt(.8,-.5),pt(1,.1),pt(.7,.6),pt(-.2,.72)]
export const CARD=[pt(-.68,-1),pt(.68,-1),pt(.68,1),pt(-.68,1)]
export const FLAME=[pt(0,-1.5),pt(.5,-.6),pt(.82,.1),pt(.55,.78),pt(0,1),pt(-.55,.78),pt(-.82,.1),pt(-.36,-.5)]
// A curved stroke on a circle: a sound wave, a slash, a turning arrow.
export function sweep(pen,c,r,a,half,w,tone,{flat=1,ink=INK,edge=2.8,alpha=1}={}){
 if(r<1||w<.4||alpha<.01)return
 const p=Array.from({length:13},(_,i)=>{const g=a+half*(i/6-1);return pt(c.x+Math.cos(g)*r,c.y+Math.sin(g)*r*flat)})
 pen.shape(brush(p,v=>Math.sin(Math.PI*mix(.06,.94,v))*w+edge),{fill:ink,alpha});pen.shape(brush(p,v=>Math.sin(Math.PI*mix(.06,.94,v))*w),{fill:tone,alpha})
}
// Light behind a struck figure. Blades never cross the chest: they start outside it.
export function star(pen,c,t,{size=1,count=9,tones=[AMBER,CREAM],ink=INK,w=12,span=250,turn=.3,round=false}={}){
 if(t<0||t>=span)return
 const k=outHard(clamp(t/70)),gone=1-inn(seg(t,80,span))
 for(let i=0;i<count;i++){const a=turn+i/count*Math.PI*2,e=pt(Math.cos(a),Math.sin(a)*.86),l=(i%2?50:67)*size*k;pen.shape(brush([add(c,e,13*k),add(c,e,l*.55),add(c,e,l)],v=>Math.sin(Math.PI*mix(.1,.97,v))*w*gone+.8,round),{fill:tones[i%tones.length],stroke:ink,width:1.9,alpha:Math.min(1,gone*1.5)})}
}
// Small things thrown off by a blow. `draw` puts one down in its own material.
export function shards(water,air,c,t,seed,count,draw,{force=1,up=1,span=720}={}){
 if(t<0||t>=span*1.15)return
 for(let i=0;i<count;i++){const r=random(seed+i*23),a=(i+r()*.7)/count*Math.PI*2,go=mix(34,66,r())*force,life=span*mix(.75,1.12,r()),k=t/life;if(k>=1)continue
  const e=out(k),p=pt(c.x+Math.cos(a)*go*e,c.y+Math.sin(a)*go*.5*e-36*up*Math.sin(Math.PI*Math.min(1,k*1.3))*mix(.6,1.2,r())+34*k*k);draw(Math.abs(Math.cos(a))<.45||i%3===0?water:air,p,1-inn(seg(k,.68,1)),a+k*mix(3,7,r())*(i%2?1:-1),i)}
}
// Gifts climb past the body, half behind it, half in front, and are gone.
const SEATS=[[-21,2],[20,-3],[-9,-7],[27,5],[-29,-8],[8,-10]]
export const climb=(u,at,n,draw,{high=46,span=520,gap:wait=52}={})=>(t,water,air)=>{
 for(let i=0;i<n;i++){const s=SEATS[i%6],k=seg(t,at-70+i*wait,at-70+i*wait+span);if(k<=0||k>=1)continue
  draw(Math.abs(s[0])<16?water:air,pt(u.x+s[0]+Math.sin(k*6+i)*3,u.y+s[1]-high*out(k)),spring(seg(k,0,.26))*(1-inn(seg(k,.66,1))),i,k)}
}
// Something closes in from outside and holds: aim, focus, a lock.
export const reticle=(u,at,tone,{lead=170,hold=330,size=1,ink=INK}={})=>(t,water)=>{
 const k=outHard(seg(t,at-lead,at)),gone=inn(seg(t,at+hold,at+hold+190));if(t<=at-lead||gone>=1)return
 const c=foot(u),r=mix(74,36,k)*size*(1+.12*life(t-at,40,0,120)),turn=(1-k)*1.5
 for(let i=0;i<4;i++)sweep(water,c,r,turn+i*Math.PI/2+Math.PI/4,.46,7.4,tone,{flat:.5,ink,alpha:Math.min(1,k*2)*(1-gone)})
 for(let i=0;i<4;i++){const a=turn+i*Math.PI/2,e=pt(Math.cos(a),Math.sin(a)*.5);water.line([add(c,e,r-9),add(c,e,r+8)],{stroke:ink,width:6.4,alpha:k*(1-gone)});water.line([add(c,e,r-8),add(c,e,r+7)],{stroke:tone,width:3,alpha:k*(1-gone)})}
}
// The spent action comes back: marks for a step run outward, a blow is two crossed strokes.
export const ready=(u,at,tone,ink=INK)=>(t,water,air)=>{
 const c=foot(u)
 if(u.step)for(const s of [-1,1])for(let i=0;i<3;i++){const k=life(t-at+60-i*62,90,120,190);if(k<=0)continue;const x=c.x+s*(29+i*11+7*out(seg(t,at+i*62,at+300+i*62))),h=8-i*1.1;water.line([pt(x-s*5,c.y-h),pt(x+s*4,c.y),pt(x-s*5,c.y+h)],{stroke:ink,width:7.6,alpha:k});water.line([pt(x-s*5,c.y-h),pt(x+s*4,c.y),pt(x-s*5,c.y+h)],{stroke:tone,width:4,alpha:k})}
 if(u.jab)for(const s of [-1,1]){const g=t-at+50-(s>0?60:0),k=outHard(seg(g,0,110)),gone=1-inn(seg(g,240,430));if(k<=0||gone<=0)continue;const o=pt(u.x-s*24,u.y-62),e=pt(u.x+s*24,u.y-88),p=slice([o,e],0,k);air.shape(brush(p,v=>mix(3,8,v)*gone+3),{fill:ink});air.shape(brush(p,v=>mix(3,8,v)*gone),{fill:tone})}
}
// A fresh card for the hand.
export const drawn=(c,at,back,front,ink=INK)=>(t,water,air)=>{const k=seg(t,at,at+560);if(k<=0||k>=1)return;const p=pt(c.x+22*Math.sin(k*2.4),c.y-46-34*out(k)),s=13*spring(seg(k,0,.3))*(1-inn(seg(k,.72,1)));stamp(air,CARD.map(v=>pt(v.x*Math.max(.12,Math.abs(Math.cos(k*4.6))),v.y)),p,s,k<.34?back:front,{ink,turn:.16})
 if(k>.36&&k<.9)for(let i=0;i<3;i++){const g=i*2.1+k*3;air.dot(add(p,pt(Math.cos(g),Math.sin(g)),20),2.4*(1-k),{fill:CREAM,stroke:ink,width:1})}}
// Water dragged along behind someone who is pushed or pulled.
export const wake=(u,at,tone=CREAM,ink=INK)=>(t,water)=>{
 const a=foot(u.old||u),b=foot(u.now||u);if(gap(a,b)<4)return
 const d=unit(a,b),n=pt(-d.y,d.x),k=out(seg(t,at,at+210)),tail=inn(seg(t,at+110,at+460));if(k<=0||tail>=1)return
 for(const s of [-1,0,1]){const o=add(a,n,s*15),p=slice([o,add(o,pt(b.x-a.x,b.y-a.y))],tail*.98,Math.max(tail,k-(s?.12:0)));if(p.length>1){water.shape(brush(p,v=>mix(1,s?5:8,v)+2.8),{fill:ink,alpha:.6});water.shape(brush(p,v=>mix(1,s?5:8,v)),{fill:tone})}}
}
// Someone's guard is knocked off: its two halves swing away.
export const unguard=(u,at,tone,ink=INK)=>(t,water,air)=>{const k=seg(t,at,at+330);if(k<=0||k>=1)return;for(const s of [-1,1])stamp(s<0?water:air,HEATER.filter(p=>p.x*s>=0).concat(pt(.12*s,.3)),pt(u.x+s*(9+27*out(k)),u.y-20+24*k*k),19*(1-inn(seg(k,.6,1))),tone,{turn:s*k*1.1,ink})}
export const pulse=(u,at,tone,size=1.2)=>(t,water)=>water.ripple(foot(u),t-at,size,tone)
// ---- What the order changed --------------------------------------------------------
// Every change on every unit gets its mark, whichever card, level or passive made
// it. A faction brings its own drawing of each; the rest are shared.
const PLAIN={
 mark:(u,at)=>reticle(u,at,'#d2573b'),
 ready:(u,at)=>ready(u,at,AMBER),
 stripped:(u,at)=>unguard(u,at,'#3d7f99'),
 unmarked:(u,at)=>(t,w)=>{const k=seg(t,at,at+300);if(k>0&&k<1)for(let i=0;i<4;i++)sweep(w,foot(u),36+26*out(k),i*Math.PI/2+.8,.4*(1-k)+.08,6*(1-k),'#d2573b',{flat:.5,alpha:1-k})},
 moved:(u,at)=>wake(u,at)
}
export const outcome=look=>(b,at,skip='')=>each(b.units,u=>{
 const l={...PLAIN,...look},when=at(u),has=(k,v)=>v&&!skip.includes(k)&&l[k]?l[k](u,when,v):null
 return [has('shield',u.shield),has('heal',u.heal),has('power',u.power),has('ready',u.step||u.jab),has('spores',u.spores),has('spent',u.spent),has('cold',u.chill||u.froze),has('clean',u.cleansed||u.thawed),has('mark',u.marked),has('root',u.rooted),has('stripped',u.stripped||u.jammed),has('unmarked',u.unmarked),has('moved',u.moved)]
})
