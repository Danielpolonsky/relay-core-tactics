// The Bramblefolk. The landscape does the work: something moves in the leaves, goes
// quiet, and closes from more than one side.
import {INK,CREAM,MOSS,LEAF,RUST,BRICK,AMBER,pt,add,lerp,unit,gap,put,spin,soft,poly,brush,arc,slice,along,seg,out,outHard,inn,inOut,spring,life,mix,clamp,random,hash,foot,chest,measure} from './kit.js'
const BARK='#2c3a22',CANE='#6f5a2c',CANE_LIGHT='#a98a45',LEAVES=[RUST,LEAF,AMBER,MOSS,BRICK]

const LEAFLET=[pt(-1,0),pt(-.35,-.52),pt(.35,-.46),pt(1.05,0),pt(.35,.46),pt(-.35,.52)]
export function leaf(pen,c,s,turn,tone,flat=1){pen.shape(soft(put(LEAFLET,c,turn,s+1.5,flat)),{fill:BARK});pen.shape(soft(put(LEAFLET,c,turn,s,flat)),{fill:tone});const d=spin(pt(1,0),turn,s*.7);pen.line([pt(c.x-d.x,c.y-d.y*flat),pt(c.x+d.x,c.y+d.y*flat)],{stroke:BARK,width:1,alpha:.55})}
// Leaves tumble: thrown out, then falling side to side.
export function scatter(pen,water,c,t,seed,count,force=1){
 if(t<0)return
 for(let i=0;i<count;i++){const r=random(seed+i*19),a=(i+r()*.6)/count*Math.PI*2,go=mix(34,76,r())*force,span=mix(560,900,r()),k=t/span;if(k>=1)continue
  const e=out(k),p=pt(c.x+Math.cos(a)*go*e+Math.sin(k*9+i)*6*k,c.y+Math.sin(a)*go*.55*e-34*Math.sin(Math.PI*Math.min(1,k*1.35))*mix(.6,1.2,r())+30*k*k);leaf(i%3?pen:water,p,mix(6,9.5,r())*(1-inn(seg(k,.72,1))),a+k*mix(3,8,r())*(i%2?1:-1),LEAVES[i%5],mix(.35,1,Math.abs(Math.cos(k*7+i))))}
}
// Contact opens behind the target, never over it.
export function burst(pen,c,t,size){
 if(t<0||t>=260)return
 const k=outHard(clamp(t/70)),gone=1-inn(seg(t,90,260));for(let i=0;i<9;i++){const g=(i+.5)/9*Math.PI*2,e=pt(Math.cos(g),Math.sin(g)*.85),l=(i%2?52:70)*size*k;pen.shape(brush([add(c,e,14*k),add(c,e,l*.5),add(c,e,l)],v=>Math.sin(Math.PI*mix(.12,.97,v))*13*gone+1,false),{fill:i%2?AMBER:CREAM,stroke:INK,width:2,alpha:Math.min(1,gone*1.5)})}
}
// A thorned cane. `p` is its line; thorns lean with the direction of growth.
export function cane(pen,p,w,seed,leaves=true){
 if(p.length<3)return
 const width=k=>w*mix(1,.34,k),len=measure(p).at(-1),count=Math.floor(len/13),spikes=[]
 for(let i=1;i<=count;i++){const k=i/(count+.6),c=along(p,k),d=unit(along(p,Math.max(.01,k-.04)),along(p,Math.min(1,k+.04))),s=i%2?1:-1,b=add(c,pt(-d.y,d.x),s*width(k)*.35);spikes.push([add(b,d,-3.4),add(add(b,pt(-d.y,d.x),s*(6.5+w*.35)),d,2.4),add(b,d,3.4)])}
 for(const s of spikes)pen.poly(s,{fill:BARK,stroke:BARK,width:2.2})
 pen.shape(brush(p,k=>width(k)+3.6),{fill:BARK});for(const s of spikes)pen.poly(s,{fill:CREAM});pen.shape(brush(p,width),{fill:CANE});pen.shape(brush(p,k=>width(k)*.32),{fill:CANE_LIGHT})
 if(leaves){const r=random(seed);for(const k of [.3,.62])if(len>26){const c=along(p,k),d=unit(along(p,k-.05),along(p,k+.05)),s=r()<.5?1:-1;leaf(pen,add(c,pt(-d.y,d.x),s*8),6.6,Math.atan2(d.y,d.x)+s*.9,LEAVES[Math.floor(r()*5)])}}
}
// The jaws of the trap: canes rooted on the rim of the hex. shut 0 is a low tangle
// across the water, 1 stands up and crosses around whoever is inside.
const JAWS=[[-35,-6,66,0],[35,-8,70,0],[-29,13,33,1],[30,15,37,1]]
function jaw([x,y,h],c,shut,grow=1){
 const at=(open,shutTo)=>pt(c.x+mix(open[0],shutTo[0],shut),c.y+mix(open[1],shutTo[1],shut)),base=at([x,y],[x*1.04,y]),mid=at([x*.8,y-22],[x*.98,y-h*1.32]),tip=at([x*.02,y+(y>0?-5:2)],[-x*.5,y-h*.5])
 return slice(Array.from({length:15},(_,i)=>{const t=i/14;return pt((1-t)**2*base.x+2*t*(1-t)*mid.x+t*t*tip.x,(1-t)**2*base.y+2*t*(1-t)*mid.y+t*t*tip.y)}),0,Math.max(.02,grow))
}
const REST=6.6
const LITTER=[[-13,-15,9,.4],[17,-12,9.5,2.6],[1,1,10.5,1.2],[25,6,8.5,.1],[-21,9,9,2.9]]
function nest(water,air,c,t,seed,{open=1,hide=1,stir=0}={}){
 LITTER.forEach(([x,y,s,turn],i)=>{const k=spring(clamp(hide*1.6-i*.09)),w=stir*Math.sin(t*.045+i*2);if(k>0)leaf(water,pt(c.x+x+w*2,c.y+y-Math.abs(w)*4),s*k,turn+w*.3,LEAVES[(i+seed)%5],.62)})
}
// Resting state of a set trap, for as long as the field stays on the board.
export function trapAtRest(at,seed=1,stir=0){
 const c=foot(at);return {paint(t,water){JAWS.forEach((j,i)=>cane(water,jaw(j,c,0),REST,seed+i,false));nest(water,water,c,t,hash(seed),{stir})}}
}
// Placing the trap: a runner creeps under the surface and the hex grows teeth.
export function snare(brief){
 const litter=hash(brief.to.hex),seed=hash(brief.seed),a=foot(brief.from),c=foot(brief.to),run=clamp(gap(a,c)*1.9,220,380),there=60+run,show=there+60,set=show+210
 const path=arc(a,c,.12,22).map((p,i,all)=>{const d=unit(all[Math.max(0,i-1)],all[Math.min(all.length-1,i+1)]),w=Math.sin(i*.95)*6*Math.sin(Math.PI*i/22);return pt(p.x-d.y*w,p.y+d.x*w)}),len=measure(path).at(-1),count=Math.max(4,Math.round(len/15))
 const sprigs=Array.from({length:count},(_,i)=>{const r=random(seed+i*3),k=(i+.6)/(count+.2),p=along(path,k),d=unit(along(path,Math.max(.01,k-.03)),along(path,Math.min(1,k+.03))),s=i%2?1:-1;return {k,p:add(p,pt(-d.y,d.x),s*9),turn:Math.atan2(d.y,d.x)+s*.95,s:mix(7.4,10,r()),tone:LEAVES[Math.floor(r()*5)]}})
 return {first:set,contacts:{},still:set+440,length:set+440,field:brief.to.hex,paint(t,water,air){
  const k=inOut(seg(t,50,there)),gone=inn(seg(t,show,set+260))
  if(k>0&&gone<1){const p=slice(path,gone,k);water.shape(brush(p,v=>mix(7,3.4,v)+4),{fill:BARK});water.shape(brush(p,v=>mix(7,3.4,v)),{fill:MOSS});water.shape(brush(p,v=>mix(7,3.4,v)*.3),{fill:LEAF})}
  for(const s of sprigs){const up=spring(seg(k,s.k,s.k+.13))*(1-inn(seg(t,show+s.k*200,show+s.k*200+190)));if(up>0)leaf(water,s.p,s.s*up,s.turn,s.tone,.8)}
  if(t>50&&t<there+30){const p=along(path,Math.max(.02,k));water.ripple(p,(t%150)+40,.52,CREAM,260)}
  // The canes rear up once, showing the thorns, then lie down under the leaves.
  if(t>there-10){const grow=out(seg(t,there-10,show+90)),rear=Math.sin(Math.PI*clamp(seg(t,show-20,set+30)))*.62;JAWS.forEach((j,i)=>cane(j[3]&&t<set?air:water,jaw(j,c,rear,grow),mix(REST,8,rear),seed+i,false));nest(water,air,c,t,litter,{hide:seg(t,set-120,set+170),stir:1-seg(t,set,set+260)})}
  water.ripple(c,t-show,1.35,CREAM,520);water.ripple(c,t-set,1,LEAF,460)
 }}
}
// Springing it. contact is when the arriving foot comes down.
export function snap(brief){
 const litter=hash(brief.units[0].hex),seed=hash(brief.seed),u=brief.units.find(v=>v.damage)||brief.units[0],c=foot(u),hit=150,rest=trapAtRest(u,u.hex)
 return {first:hit,contacts:{[u.id]:hit},still:hit+90,length:hit+980,lead:hit,paint(t,water,air){
  if(t<0)return rest.paint(0,water)
  const after=t-hit,shut=after<0?-.14*Math.sin(Math.PI*seg(t,20,hit-40)):spring(clamp(after/75))*(1+.05*Math.sin(after*.07)*(1-seg(after,75,330))),sink=inn(seg(after,470,860)),rustle=seg(t,0,60)*(1-seg(t,hit,hit+60))
  if(sink<1)JAWS.forEach((j,i)=>{const s=after<0?shut:spring(clamp((after-(i%2)*16)/75))*(1-.35*inn(seg(after,330,560)));cane(j[3]&&after>-50?air:water,jaw(j,pt(c.x,c.y+sink*8),s,1-sink),mix(REST,8.6,seg(t,0,hit))*(1-sink*.6),seed+i,false)})
  if(after<140)nest(water,air,c,t,litter,{hide:1-seg(after,0,130),stir:rustle*1.4})
  if(after>=0){
   burst(water,pt(u.x,u.y-20),after,1)
   scatter(air,water,pt(u.x,u.y-4),after,seed,10,1.15);water.ripple(c,after,1.65,CREAM,620);water.ripple(c,after-90,1.1,LEAF,520)
  }
 }}
}

const REED=[[-.5,34,-.12],[.35,42,.05],[1.1,30,.2]]
export function reeds(pen,at,k,side,seed){
 if(k<=0)return
 REED.forEach(([x,h,l],i)=>{const b=pt(at.x+x*9*side,at.y+(i%2)*4),tip=pt(b.x+l*h*side*k,b.y-h*k),p=[b,pt(b.x,b.y-h*.5*k),tip];pen.shape(brush(p,v=>mix(6.4,1.4,v)+2.8),{fill:BARK});pen.shape(brush(p,v=>mix(6.4,1.4,v)),{fill:i%2?LEAF:MOSS});if(i===1){const q=[lerp(b,tip,.62),lerp(b,tip,.8),lerp(b,tip,.94)];pen.shape(brush(q,()=>9),{fill:BARK});pen.shape(brush(q,()=>6),{fill:RUST})}})
}
// Two trails split around the target, take cover on its flanks, and cross through it.
export function pincer(brief){
 const seed=hash(brief.seed),u=brief.units.find(v=>v.main)||brief.units[0]||{...brief.to},a=foot(brief.from),b=foot(u),d=unit(a,b),side=pt(-d.y,d.x),run=clamp(gap(a,b)*2,230,360),there=50+run,hit=there+150
 const flank=[1,-1].map(s=>{const end=add(b,pt(s*(side.x>=0?1:-1),0),43);end.y+=2;const swing=add(lerp(a,b,.5),side,s*62*(side.x>=0?1:1)),e=side.x*s>=0?add(b,pt(43,2)):add(b,pt(-43,2));const path=Array.from({length:22},(_,i)=>{const t=i/21;return pt((1-t)**2*a.x+2*t*(1-t)*swing.x+t*t*e.x,(1-t)**2*a.y+2*t*(1-t)*swing.y+t*t*e.y)});return {s:e.x>b.x?1:-1,path,end:e,tone:s>0?RUST:MOSS,light:s>0?AMBER:LEAF}})
 const c=pt(u.x,u.y-17)
 // A slash passes straight through: the tail is already leaving as the tip arrives.
 const blade=(pen,f,t)=>{
  if(t<=0||t>=150)return
  const from=pt(c.x+f.s*58,c.y+27),to=pt(c.x-f.s*56,c.y-29),line=arc(from,to,f.s*.07,16),q=slice(line,inOut(seg(t,42,150)),outHard(clamp(t/80)));if(q.length<2)return
  const w=v=>Math.sin(Math.PI*mix(.04,.985,v**1.35))*9.5;pen.shape(brush(q,v=>w(v)+3.6,false),{fill:INK});pen.shape(brush(q,w,false),{fill:f.light});pen.shape(brush(q,v=>w(v)*.5,false),{fill:CREAM})
 }
 return {first:hit,contacts:u.id?{[u.id]:hit}:{},still:hit+60,length:hit+900,paint(t,water,air){
  const after=t-hit
  for(const [i,f] of flank.entries()){
   const lag=i*24,k=inOut(seg(t,40+lag,there+lag)),tail=inOut(seg(t,190+lag,there+140+lag))
   if(k>0&&tail<1){const p=slice(f.path,tail,k);water.shape(brush(p,v=>mix(2,13,v)+4.5),{fill:BARK,alpha:.95});water.shape(brush(p,v=>mix(2,13,v)),{fill:f.tone});water.shape(brush(p,v=>mix(.4,4,v)),{fill:f.light})
    // The leaves travel with the trail, not after it.
    for(let n=0;n<7;n++){const r=random(seed+n*41+i),q=clamp(k-n*.05*mix(.8,1.3,r()));if(q>tail&&q>.02&&k<1){const c=along(f.path,q),w=Math.sin(t*.024+n*2)*9;leaf(n%2?water:air,pt(c.x+w,c.y-6-r()*12),mix(6.5,10,r()),t*.013+n,LEAVES[(n+i)%5],mix(.5,1,Math.abs(Math.sin(t*.012+n))))}}
    if(k<1)water.ripple(along(f.path,Math.max(.02,k)),(t%130)+30,.46,CREAM,250)}
   // Cover: reeds stand up at the flank. They shake once, just before the strike.
   const shake=Math.sin(t*.12)*seg(t,hit-75,hit-20)*(1-seg(after,0,30))*3.4,up=spring(seg(t,there+lag-70,there+lag+60))*(1-inn(seg(after,230+lag,520+lag)));reeds(f.end.y>b.y+1?air:water,pt(f.end.x+shake+f.s*3,f.end.y),up,f.s,seed+i)
  }
  blade(air,flank[0],after+34);blade(air,flank[1],after+6)
  if(after>=0){
   burst(water,c,after,1.08)
   scatter(air,water,c,after,seed,13,1.3);water.ripple(b,after,1.55,CREAM,600)
  }
 }}
}
