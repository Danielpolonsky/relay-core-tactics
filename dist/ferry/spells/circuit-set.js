// The Circuit, the rest of the workshop. Brass, cable and current: each order is a
// machine that can be read in one glance, and power always arrives on the hex lines.
import {INK,CREAM,AMBER,GOLD,SHIELD,JADE,BRICK,pt,add,lerp,unit,gap,hexAt,put,spin,poly,brush,slice,along,seg,out,outHard,inn,inOut,spring,life,mix,clamp,random,hash,foot,chest} from './kit.js'
import {trace,loop,wire,pad,head,crackle,sparks,chips} from './circuit.js'
import {show,target,landed,others,own,given,harmed,lane,stride,seedOf,hand,flight,each,lob,mover,streak,walker,pacing,stamp,ngon,cog,CROSS,HEATER,FLAME,sweep,star,shards,climb,reticle,drawn,wake,pulse,outcome} from './stage.js'
const CYAN='#8fe3dc',PALE='#cdf1f6',MINT='#8fd8ae',STEEL='#3f6f7c',STEAM='#f3efe0'
const GEAR=cog(8),NUT=ngon(6),R=Math.PI*2

// ---- Workshop parts ------------------------------------------------------------------
export function gear(pen,c,r,turn,tone=GOLD,k=1){if(k<.03)return;stamp(pen,GEAR,c,r*k,tone,{turn,edge:2.4});pen.dot(c,r*.42*k,{fill:INK});pen.dot(c,r*.2*k,{fill:CREAM})}
const nut=(pen,p,s,turn)=>{stamp(pen,NUT,p,s,CREAM,{turn,edge:1.6});pen.dot(p,s*.4,{fill:INK})}
const rivet=(pen,p,s)=>pen.dot(p,s,{fill:AMBER,stroke:INK,width:1.6})
// A cable with slack: it sags, tightens, and lets go from the far end.
export function cable(pen,a,b,k,slack,tone=AMBER,w=3.4,tail=0){
 if(k<=tail)return;const p=slice(Array.from({length:17},(_,i)=>{const v=i/16;return pt(mix(a.x,b.x,v),mix(a.y,b.y,v)+Math.sin(Math.PI*v)*slack)}),tail,k);if(p.length<2)return
 pen.line(p,{stroke:INK,width:w+3.6});pen.line(p,{stroke:tone,width:w});pen.line(p,{stroke:CREAM,width:w*.3})
}
// Live walls out of the hex, one hoop per shield, as Shield Grid raises them.
const hoops=(u,at,n)=>(t,water,air)=>{
 const tiers=clamp(n,1,4),rise=at-90-55*tiers,shut=outHard(seg(t,at-55,at)),h=hexAt(u,mix(.92,.72,shut));if(t<rise-60)return
 for(const p of loop(u,hexAt(u)[3])){const live=1-inn(seg(t,at+160,at+420));if(live>0)wire(water,slice(p,0,out(seg(t,rise-60,rise+20))),{live,width:4.4})}
 const lit=life(t-at+20,30,50,240);if(lit>0)water.poly(hexAt(u,.84),{fill:'#bfeef2',alpha:.6*lit})
 for(const front of [false,true]){
  const gone=inn(seg(t,at+(front?110:190),at+(front?370:450)));if(gone>=1)continue
  const side=(front?[2,3,4]:[4,5,0,1,2]).map(i=>h[i]),pen=front?air:water,flash=life(t-at+30,30,60,170)
  for(let i=0;i<tiers;i++){const l=(14+i*22)*spring(seg(t,rise+i*55,rise+i*55+110))*(1-gone);if(l<1)continue;const w=side.map(p=>pt(p.x,p.y-l)),s=front?2.6:4.4;pen.line(w,{stroke:INK,width:s+3.4});pen.line(w,{stroke:flash>.05?CREAM:SHIELD,width:s+1.6*flash});if(!front)for(const p of [side[1],side[3]]){pen.line([p,pt(p.x,p.y-l)],{stroke:INK,width:4.6});pen.line([p,pt(p.x,p.y-l)],{stroke:AMBER,width:2})}}
 }
 water.ripple(foot(u),t-at,1.2,PALE)
}
const mend=(u,at,n)=>climb(u,at,clamp(n+1,2,5),(pen,p,k,i)=>i%2?rivet(pen,p,4.4*k):stamp(pen,CROSS,p,8*k,MINT))
// Extra power winds up around the body as a coil, then stands as one bright filament.
const wound=(u,at)=>(t,water,air)=>{
 const k=seg(t,at-150,at+40),gone=inn(seg(t,at+250,at+430));if(k<=0||gone>=1)return
 for(let i=0;i<4;i++){const v=spring(seg(k,i*.18,i*.18+.4))*(1-gone);if(v<=.05)continue;const y=u.y+8-i*15-6*gone,r=25-i*1.6;sweep(water,pt(u.x,y),r*v,-Math.PI/2,1.5,5*v,GOLD,{flat:.36});sweep(air,pt(u.x,y),r*v,Math.PI/2,.62,3.6*v,AMBER,{flat:.36,edge:2.2})}
 const f=life(t-at+30,60,170,190);if(f>0)stamp(water,FLAME,pt(u.x,u.y-68-6*f),14*f,AMBER,{round:true})
}
// Clamps bite into the water on both sides and are screwed down.
const clampOn=(u,at)=>(t,water,air)=>{
 const k=spring(seg(t,at-60,at+30)),gone=inn(seg(t,at+400,at+600));if(k<=0||gone>=1)return;const c=foot(u)
 for(const [x,y,f] of [[-30,-7,0],[30,-7,0],[-23,10,1],[23,10,1]]){const pen=f?air:water,s=Math.sign(x),b=pt(c.x+x*mix(1.5,1,k),c.y+y+10*gone),h=(f?15:27)*k*(1-gone);pen.shape(brush([b,pt(b.x-s*2,b.y-h),pt(b.x-s*12,b.y-h-3)],()=>10,false),{fill:INK});pen.shape(brush([b,pt(b.x-s*2,b.y-h),pt(b.x-s*12,b.y-h-3)],()=>5.6,false),{fill:STEEL});if(h>8)nut(pen,pt(b.x,b.y-h*.5),4.4,t*.012*(1-seg(t,at+60,at+160)))}
}
const clean=(u,at)=>(t,water,air)=>{const k=seg(t,at-120,at+240);if(k<=0||k>=1)return;const y=u.y+12-74*inOut(k),fade=1-inn(seg(k,.75,1));sweep(water,pt(u.x,y),31,-Math.PI/2,1.5,6*fade,CYAN,{flat:.32});sweep(air,pt(u.x,y),31,Math.PI/2,1.4,3.4*fade,CREAM,{flat:.32,edge:2})}
const said=(b,at,skip)=>outcome({shield:hoops,heal:mend,power:wound,root:clampOn,clean,mark:(u,at)=>reticle(u,at,GOLD)})(b,at,skip)
// A hit in this workshop: a spark burst behind, chips off the front.
const spark=(u,at,seed,size=1)=>(t,water,air)=>{sparks(water,chest(u),t-at,30*size,seed,9);chips(air,chest(u),t-at,seed+3,Math.round(5*size));water.ripple(foot(u),t-at-20,1.2*size,AMBER)}
const blows=(b,at,seed,size)=>each(b.units.filter(u=>u.damage!=null),(u,i)=>spark(u,at(u),seed+i*7,size?.(u)??1))
// Power on the board's own lines, from the caster to a hex.
const line=(b,u,from,to,{hold=240,width=4.6}={})=>{const way=trace(b.board,b.from,u);return (t,water)=>{const live=1-inn(seg(t,to+hold,to+hold+240)),k=seg(t,from,to);if(k<=0||live<=0)return;wire(water,slice(way,inn(seg(t,to+hold-40,to+hold+260)),k),{live,width});if(t<to)head(water,along(way,k))}}
const lens=(pen,c,r,k,turn=0)=>{if(k<=0)return;pen.dot(c,r*k+3,{fill:INK});pen.dot(c,r*k,{fill:GOLD});pen.dot(c,r*.7*k,{fill:PALE,stroke:INK,width:1.4});const d=spin(pt(1,0),turn-.8,r*.35*k);pen.dot(add(c,d),r*.17*k,{fill:'#fff'})}
const beam=(pen,a,b,k,tail,w,tone=AMBER)=>{const p=slice([a,b],tail,k);if(p.length<2||gap(p[0],p.at(-1))<2)return;pen.line(p,{stroke:INK,width:w+4,cap:'butt'});pen.line(p,{stroke:tone,width:w,cap:'butt'});pen.line(p,{stroke:'#fffdf0',width:w*.38})}

// ---- Orders that hit --------------------------------------------------------------------
// Siphon: a hose clamps on, the stolen plates are pumped through it to a friend.
export const siphon=b=>{
 const u=target(b),v=b.units.find(w=>w!==u&&(w.shield||w.heal)),s=seedOf(b),hit=130+flight(b.from,u),a=chest(u),c=v&&chest(v),done=hit+(v?110+flight(u,v,.7):0)
 return show(b,{at:w=>w===u?hit:done,first:hit,parts:[
  (t,w,air)=>{const h=hand(b,u);cable(air,h,a,out(seg(t,60,hit-20)),20*(1-outHard(seg(t,hit-40,hit))),STEEL,5,inn(seg(t,done,done+230)));if(t>hit-30&&t<done+80)gear(w,add(a,pt(0,2)),24,-t*.012,GOLD,spring(seg(t,hit-60,hit+20))*(1-inn(seg(t,done-40,done+80))))
   if(v)for(let i=0;i<4;i++){const m=mover(lob(a,c,26),hit+20+i*28,done-hit-90,inOut)(t);if(m){streak(air,lob(a,c,26),m.k,.16,5,CYAN);stamp(air,HEATER,m.p,7.5,CYAN,{turn:m.turn*.3})}}},
  blows(b,w=>hit,s),said(b,w=>w===u?hit:done)]})
}
// Pulse: sound rings go out, and come back off a marked target to find one more.
export const pulseShot=b=>{
 const u=target(b),rest=others(b,u),s=seedOf(b),fly=flight(b.from,u),hit=110+fly,far=hit+190
 const waves=(p,q,from,span,n,size)=>(t,w,air)=>{const d=Math.atan2(q.y-p.y,q.x-p.x);for(let i=0;i<n;i++){const k=seg(t,from+i*48,from+i*48+span);if(k<=0||k>=1)continue;const c=lerp(p,q,k*.9);sweep(i%2?w:air,c,mix(9,23,k)*size,d,.95,7*(1-.35*k)*size,i%2?AMBER:CYAN)}}
 return show(b,{at:w=>w===u?hit:far,parts:[waves(hand(b,u),chest(u),60,fly+30,4,1),...rest.map(v=>waves(chest(u),chest(v),hit+10,170,3,.8)),(t,w)=>w.poly(hexAt(u,.92),{fill:AMBER,alpha:.5*life(t-hit,20,60,220)}),blows(b,w=>w===u?hit:far,s,w=>w===u?1.1:.75),said(b,w=>w===u?hit:far)]})
}
// Scatterburst: a lit bomb on a high arc; the blast takes the hex, then the six around it.
export const scatterburst=b=>{
 const c=b.to,s=seedOf(b),hit=170+flight(b.from,c,1.05),path=lob(hand(b,c),pt(c.x,c.y-8),74),fly=mover(path,90,hit-90,k=>mix(k,k*k,.35)),ring=b.board.filter(h=>h.hex!==c.hex&&gap(h,c)<82&&h.open),near=u=>u.hex===c.hex?hit:hit+75
 return show(b,{at:near,first:hit,parts:[
  (t,w,air)=>{w.poly(hexAt(c,.95),{fill:BRICK,alpha:.32*life(t-40,120,hit-190,60)});const m=fly(t);if(m){w.dot(lerp(foot(b.from),foot(c),m.k),mix(5,13,m.k),{fill:INK,alpha:.3},mix(2,5,m.k));streak(air,path,m.k,.14,6,CREAM);air.dot(m.p,12,{fill:STEEL,stroke:INK,width:2.6});air.dot(add(m.p,pt(-4,-4)),3.2,{fill:PALE});const f=add(m.p,spin(pt(0,-15),t*.01));air.line([m.p,f],{stroke:INK,width:3});stamp(air,ngon(5,1,t*.05,.42),f,7.5,AMBER)}
   const g=t-hit;if(g<0)return;star(w,pt(c.x,c.y-6),g,{size:1.35,count:12,w:16});for(const [i,h] of ring.entries()){const k=outHard(seg(g,20,95)),q=inn(seg(g,60,330));if(q<1){w.poly(hexAt(h,.9),{fill:AMBER,alpha:.55*(1-q)*k});const p=slice([c,h],q,Math.max(q,k));if(p.length>1&&gap(p[0],p.at(-1))>2){w.shape(brush(p,v=>mix(12,2,v)+3,false),{fill:INK,alpha:1-q});w.shape(brush(p,v=>mix(12,2,v),false),{fill:i%2?CREAM:AMBER,alpha:1-q})}}}
   shards(w,air,pt(c.x,c.y-6),g,s,9,(pen,p,k,a,i)=>i%2?nut(pen,p,6*k,a):gear(pen,p,8*k,a,GOLD),{force:1.3});w.ripple(foot(c),g,1.9,CREAM,620)},
  blows(b,near,s,()=>.7),said(b,near)]})
}
// Primer: a magnet disc snaps on, ticks round, and goes off under the mark.
export const primer=b=>{
 const u=target(b),s=seedOf(b),stick=70+flight(b.from,u,.8,100,220),hit=stick+190,path=lob(hand(b,u),chest(u),16),m=mover(path,60,stick-60)
 return show(b,{at:()=>hit,parts:[(t,w,air)=>{const f=m(t),c=chest(u);if(f){streak(air,path,f.k,.2,6,AMBER);gear(air,f.p,11,t*.03,GOLD)}
  if(t>=stick&&t<hit){const k=seg(t,stick,hit),p=pt(c.x+(b.from.x>u.x?17:-17),c.y+4);w.dot(c,33,{stroke:INK,width:8.5});for(let i=0;i<8;i++)if(k*8>i){const a=-Math.PI/2+i/8*R;w.dot(add(c,pt(Math.cos(a),Math.sin(a)),33),4.3,{fill:i>5?BRICK:AMBER,stroke:INK,width:1.3})}gear(air,p,10*(1+.14*Math.sin(t*.07)),Math.floor(k*8)*.4,k>.7?BRICK:GOLD)}},blows(b,()=>hit,s,()=>1.05),said(b,()=>hit)]})
}
// Ricochet: one straight ray off the mirror, one hard angle, the second enemy.
export const ricochet=b=>{
 const u=target(b),rest=others(b,u),s=seedOf(b),h=hand(b,u),c=chest(u),hit=250,far=hit+110
 return show(b,{at:w=>w===u?hit:far,parts:[(t,w,air)=>{const on=life(t-40,120,hit-60,260);lens(air,add(h,pt(0,-4)),12,on,t*.004);if(t>90&&t<hit-60)for(let i=0;i<4;i++){const a=i*1.6+t*.01,k=1-(t%110)/110;air.line([add(h,spin(pt(1,0),a,10+16*k)),add(h,spin(pt(1,0),a,13+22*k))],{stroke:CREAM,width:2.4})}
   beam(air,h,c,outHard(seg(t,hit-60,hit)),inn(seg(t,hit+70,hit+230)),9)
   if(t>hit-10&&t<hit+260){const k=spring(seg(t,hit-10,hit+70))*(1-inn(seg(t,hit+150,hit+260)));stamp(w,[pt(-1,-.3),pt(0,-1),pt(1,-.3),pt(0,.35)],pt(c.x,c.y-20),22*k,PALE,{turn:.4})}
   for(const v of rest)if(v.damage!=null)beam(air,c,chest(v),outHard(seg(t,hit+40,far)),inn(seg(t,far+60,far+210)),6.5,CYAN)},blows(b,w=>w===u?hit:far,s,w=>w===u?1.05:.8),said(b,w=>w===u?hit:far)]})
}
// Consume Signal: the mark itself is called in. Its rings shut on the target and burn out.
export const consumeSignal=b=>{
 const u=target(b),s=seedOf(b),hit=350,c=foot(u),q=chest(u)
 return show(b,{at:()=>hit,parts:[(t,w,air)=>{if(t<hit)for(let i=0;i<3;i++){const k=seg(t,40+i*70,hit-70+i*35);if(k>0&&k<1)for(let j=0;j<4;j++)sweep(w,c,mix(78,20,inn(k)),j*Math.PI/2+k*1.8+i*.5,.5,8,i%2?AMBER:BRICK,{flat:.5,alpha:Math.min(1,k*3)})}
  const h=hand(b,u);lens(air,h,11,life(t-30,100,hit-60,220));if(t>110&&t<hit)for(let i=0;i<5;i++){const k=((t-110)/210+i/5)%1,p=lerp(q,h,k);air.dot(p,4*(1-k)+1.6,{fill:AMBER,stroke:INK,width:1.4})}
  const g=t-hit;if(g>=0)star(w,q,g,{size:1.2,count:8,w:15,tones:[BRICK,AMBER,CREAM]})},blows(b,()=>hit,s,()=>1.25),said(b,()=>hit)]})
}
// Shared Discharge: a plug finds its socket; the overflow leaves marks on the neighbours.
export const discharge=b=>{
 const u=target(b),s=seedOf(b),hit=130+flight(b.from,u),far=hit+120,h=hand(b,u),c=chest(u)
 return show(b,{at:w=>w===u?hit:far,parts:[line(b,u,50,hit-20),(t,w,air)=>{const k=outHard(seg(t,80,hit-30)),p=lerp(h,c,Math.min(.86,k));if(t>80&&t<hit+170){cable(air,h,p,1,18*(1-k),STEEL,5.4,inn(seg(t,hit+60,hit+170)));const d=unit(h,c),n=pt(-d.y,d.x);if(t<hit+90){air.poly([add(add(p,d,-9),n,8),add(add(p,d,5),n,8),add(add(p,d,5),n,-8),add(add(p,d,-9),n,-8)],{fill:GOLD,stroke:INK,width:2.4});for(const q of [4,-4])air.line([add(add(p,d,5),n,q),add(add(p,d,13),n,q)],{stroke:INK,width:4})}}
   crackle(air,add(c,pt(-22,14)),add(c,pt(24,-20)),t-hit+30,170,8,s);for(const [i,v] of others(b,u).entries())crackle(w,c,chest(v),t-far+60,190,7,s+i*9)},blows(b,w=>w===u?hit:far,s,()=>1.2),said(b,w=>w===u?hit:far)]})
}
// Rail Lance: track is laid dead straight, then one slug uses all of it.
export const railLance=b=>{
 const u=target(b),s=seedOf(b),a=foot(b.from),c=foot(u),d=unit(a,c),n=pt(-d.y,d.x),len=gap(a,c),hit=330,beds=Math.max(3,Math.round(len/19))
 return show(b,{at:()=>hit,parts:[(t,w,air)=>{const k=out(seg(t,40,230)),gone=inn(seg(t,hit+150,hit+430));if(k>0&&gone<1){for(let i=0;i<beds;i++){const v=(i+.7)/beds;if(v<k){const p=add(a,d,len*v),z=spring(seg(k,v,v+.2))*(1-gone);w.line([add(p,n,-15*z),add(p,n,15*z)],{stroke:INK,width:7.5});w.line([add(p,n,-13*z),add(p,n,13*z)],{stroke:'#8a5a33',width:3.6})}}for(const z of [-9,9]){const p=slice([add(a,n,z),add(c,n,z)],gone,k);if(p.length>1){w.line(p,{stroke:INK,width:6.4});w.line(p,{stroke:PALE,width:2.8})}}}
  const g=seg(t,hit-70,hit+50),p=[add(a,pt(0,-18)),add(add(c,pt(0,-18)),d,58)];if(g>0&&g<1){const q=slice(p,Math.max(0,g-.42),g);air.shape(brush(q,v=>mix(1,13,v)+3.4,false),{fill:INK});air.shape(brush(q,v=>mix(1,13,v),false),{fill:AMBER});air.shape(brush(q,v=>mix(0,5,v),false),{fill:'#fffdf0'})}
  const f=t-hit;if(f>=0&&f<230)for(const z of [-1,1]){const k=outHard(seg(f,0,110)),e=add(add(chest(u),d,-26),n,z*8),z2=add(add(e,d,-34*k),n,z*30*k);w.shape(brush([e,lerp(e,z2,.5),z2],v=>Math.sin(Math.PI*mix(.1,.95,v))*12*(1-inn(seg(f,80,230)))+1),{fill:CREAM,stroke:INK,width:2})}},blows(b,()=>hit,s,()=>1.1),said(b,()=>hit)]})
}
// Siege Formation: braces are driven in round the target, front and back.
export const siege=b=>{const u=target(b),s=seedOf(b),hit=120+flight(b.from,u,1.1);return show(b,{at:()=>hit,parts:[line(b,u,40,hit-60,{width:5.6}),(t,w,air)=>{for(const [i,x] of [-1,1].entries()){const k=seg(t,hit-170+i*30,hit-10+i*10);if(k<=0||t>hit+230)continue;const p=pt(u.x+x*34,mix(u.y-96,u.y+2,inn(k))),fade=1-inn(seg(t,hit+80,hit+230));const q=add(p,pt(-x*5,-34));w.shape(brush([q,p],v=>mix(12,3,v)*fade+3.4,false),{fill:INK});w.shape(brush([q,p],v=>mix(12,3,v)*fade,false),{fill:STEEL});gear(w,q,9,t*.02,GOLD,fade)}},blows(b,()=>hit,s,()=>.9),said(b,()=>hit)]})}

// ---- Orders that push and pull ----------------------------------------------------------
const reel=(hooked)=>b=>{
 const u=target(b),s=seedOf(b),h=hand(b,u),far=chest(u.old||u),near=chest(u.now||u),grab=90+flight(b.from,u,.8,110,240),steps=u.moved?210:1,hit=grab+steps
 return show(b,{at:()=>hit,drag:grab,first:grab,parts:[(t,w,air)=>{
  const k=out(seg(t,50,grab-15)),q=t<grab?lerp(h,far,k):lerp(far,near,out(seg(t,grab,hit))),gone=inn(seg(t,hit+70,hit+260)),tight=outHard(seg(t,grab-30,grab+20))
  if(t>50&&gone<1){cable(air,h,q,1,26*(1-tight)+3*Math.sin(t*.09)*(1-seg(t,grab,hit)),hooked?'#c79a5b':CYAN,hooked?4.2:3.6,gone)
   const d=unit(h,q);if(hooked)for(const a of [-.75,0,.75]){const e=spin(d,a);air.shape(brush([q,add(q,e,14),add(add(q,e,18),d,-9)],()=>6.6),{fill:INK});air.shape(brush([q,add(q,e,14),add(add(q,e,18),d,-9)],()=>3),{fill:PALE})}
   else{const o=t<grab?.7*Math.sin(t*.02)+.9:.25;for(const z of [-1,1]){const e=spin(d,z*o);air.shape(brush([q,add(q,e,13),add(add(q,d,21),e,2)],()=>7.4),{fill:INK});air.shape(brush([q,add(q,e,13),add(add(q,d,21),e,2)],()=>3.8),{fill:GOLD})}}}
  // The drum beside the caster turns the way the rope runs.
  const z=life(t-30,110,hit-30,220);gear(w,pt(b.from.x+(h.x>b.from.x?-1:1)*24,b.from.y-4),17,t<grab?t*.014:-t*.03,GOLD,z)},
  blows(landed(b),()=>hit,s,()=>.95),said(landed(b),()=>hit)]})
}
export const reelIn=reel(false),grapple=reel(true)
// Repulsor: a palm, a flat wall of force, and the ground gives way.
export const repulsor=b=>{const u=target(b),s=seedOf(b),hit=230,p=chest(b.from),q=chest(u),d=unit(p,q),a=Math.atan2(d.y,d.x);return show(b,{at:()=>hit,parts:[(t,w,air)=>{const g=life(t-30,120,60,80);if(g>0){air.dot(add(p,d,24),12*g+3,{fill:INK});air.dot(add(p,d,24),12*g,{fill:CYAN});air.dot(add(p,d,24),5*g,{fill:'#fff'})}
 for(let i=0;i<4;i++){const k=seg(t,150+i*34,330+i*34);if(k>0&&k<1)sweep(i<2?air:w,add(p,d,12+k*66),17+k*26,a,.92,10*(1-k)+2,i%2?CREAM:CYAN)}},blows(b,()=>hit,s,()=>.9),said(b,()=>hit)]})}
// Emergency Vent: the valve spins open and steam leaves on every side at once.
export const vent=b=>{
 const s=seedOf(b),hit=260,c=b.from,sides=b.board.filter(h=>h.hex!==c.hex&&gap(h,c)<82)
 const puffs=(k,h,i,grow=0)=>Array.from({length:4},(_,j)=>{const v=clamp(k*1.25-j*.1),p=lerp(foot(c),foot(h),.2+v*.95);return {x:p.x+Math.sin(j*3+i)*6,y:p.y-10-j*4-12*k,r:mix(5,17-j*1.5,v)*(1-inn(seg(k,.62,1)))+grow}})
 return show(b,{at:()=>hit,first:hit,parts:[(t,w,air)=>{const g=life(t-20,100,hit+60,200),shake=Math.sin(t*.11)*2.4*seg(t,120,hit)*(1-seg(t,hit,hit+60));gear(w,pt(c.x+shake,c.y-60),16,t<hit?-t*.02:-hit*.02-(t-hit)*.004,BRICK,g);const k=seg(t,hit-40,hit+480);if(k<=0||k>=1)return
   const back=[],front=[];sides.forEach((h,i)=>(h.y>c.y+5?front:back).push(...puffs(k,h,i)));for(const [pen,l] of [[w,back],[air,front]]){pen.mass(l,{fill:INK,alpha:.75},2.6);pen.mass(l,{fill:STEAM});pen.mass(l.map(q=>({...q,y:q.y+q.r*.3,r:q.r*.72})),{fill:'#cfd8cf'},0,.6)}w.ripple(foot(c),t-hit,2,CREAM,600)}
  ,said(b,()=>hit)],tail:680})
}
// Bulwark: the shield fills the hex, then its rim runs outward and takes the neighbours with it.
export const bulwark=b=>{const s=seedOf(b),me=b.units.find(u=>own(b,u)),lock=290,c=b.from;return show(b,{at:u=>own(b,u)?lock:lock+40,first:lock,parts:[said(b,u=>own(b,u)?lock:lock+40),(t,w,air)=>{const k=seg(t,lock-30,lock+330);if(k>0&&k<1)for(let i=0;i<3;i++){const q=clamp(k*1.3-i*.14);if(q>0&&q<1)w.poly(hexAt(foot(c),mix(.8,2.15,out(q))),{stroke:INK,width:10*(1-q)+2,alpha:1-q});if(q>0&&q<1)w.poly(hexAt(foot(c),mix(.8,2.15,out(q))),{stroke:i%2?AMBER:PALE,width:6*(1-q)+1,alpha:1-q})}
 const z=life(t-60,130,lock-150,190);stamp(w,HEATER,pt(c.x,c.y-26),42*z,SHIELD,{edge:3.4});stamp(w,HEATER,pt(c.x,c.y-26),33*z,'#2f8f9b',{edge:0})}]})}

// ---- Orders that help --------------------------------------------------------------------
// Patch Up: a plate flies over, is bolted down corner by corner, and glows mint.
export const patchUp=b=>{const u=target(b),self=own(b,u),set=self?160:80+flight(b.from,u,.85,120,230),at=set+120,path=lob(hand(b,u),pt(u.x,u.y-16),34),m=mover(path,70,Math.max(1,set-70),inOut);return show(b,{at:()=>at,parts:[(t,w,air)=>{const f=m(t),draw=(pen,p,s,turn)=>{stamp(pen,[pt(-1,-.8),pt(1,-.8),pt(1,.8),pt(-1,.8)],p,s,CREAM,{turn,edge:2.4});stamp(pen,CROSS,p,s*.46,'#d2573b',{turn,edge:0})};if(f&&!self){streak(air,path,f.k,.18,5,MINT);draw(air,f.p,13,f.turn*.4)}
 if(t>=set-(self?90:0)){const k=self?spring(seg(t,set-90,set)):1,gone=inn(seg(t,at+150,at+320)),c=pt(u.x,u.y-55);if(gone<1){draw(w,c,17*k*(1-gone),0);for(const [i,q] of [[-1,-1],[1,-1],[1,1],[-1,1]].entries()){const r=spring(seg(t,set+i*28,set+i*28+60))*(1-gone);if(r>.05)rivet(w,add(c,pt(q[0]*13,q[1]*10)),3.6*r)}}}
 },said(b,()=>at)]})}
// Link Line: one cable threads the crew; lamps come on along it.
export const linkLine=b=>{const list=[...b.units].sort((x,y)=>gap(b.from,x)-gap(b.from,y)),stops=[b.from,...list.filter(u=>!own(b,u))],leg=150,at=u=>own(b,u)?230:150+leg*Math.max(1,stops.indexOf(u))+60;return show(b,{at,parts:[(t,w,air)=>{for(let i=1;i<stops.length;i++){const a=pt(stops[i-1].x,stops[i-1].y-44),c=pt(stops[i].x,stops[i].y-44),from=70+leg*(i-1),k=inOut(seg(t,from,from+leg)),end=150+leg*stops.length,gone=inn(seg(t,end+130,end+360));cable(w,a,c,k,24,GOLD,4.2,gone);for(let j=1;j<5;j++){const v=j/5,p=pt(mix(a.x,c.x,v),mix(a.y,c.y,v)+Math.sin(Math.PI*v)*24),on=spring(seg(k,v,v+.15))*(1-inn(seg(gone,v-.2,v)));if(on>.05){w.dot(pt(p.x,p.y+7),6.4*on,{fill:t%180<90===(j%2>0)?CREAM:AMBER,stroke:INK,width:2})}}}},said(b,at)]})}
// Capacitor: the cell on the caster fills bar by bar, then all of it goes to one ally.
export const capacitor=b=>{const u=target(b),go=170,at=go+80+flight(b.from,u,.8,90,200)+60;return show(b,{at:()=>at,parts:[line(b,u,go-20,at-110),(t,w)=>{const c=pt(b.from.x+(u.x<b.from.x?24:-24),b.from.y-46),k=spring(seg(t,20,120))*(1-inn(seg(t,at,at+190)));if(k<=.05)return;w.poly(put([pt(-10,-17),pt(-4,-17),pt(-4,-21),pt(4,-21),pt(4,-17),pt(10,-17),pt(10,17),pt(-10,17)],c,0,k),{fill:STEEL,stroke:INK,width:2.8});for(let i=0;i<4;i++){const f=t<go+30?seg(t,60+i*28,80+i*28):1-seg(t,go+30+(3-i)*26,go+50+(3-i)*26);if(f>0)w.poly(put([pt(-6.5,11-i*7),pt(6.5,11-i*7),pt(6.5,6.5-i*7),pt(-6.5,6.5-i*7)],c,0,k),{fill:AMBER,alpha:f})}},said(b,()=>at)]})}
// Fresh Orders: an aerial calls, the paper tape prints out ahead of the ally's feet.
export const freshOrders=b=>{const u=target(b),at=120+flight(b.from,u,.9,140,240),h=pt(b.from.x,b.from.y-58),q=pt(u.x,u.y-54),d=Math.atan2(q.y-h.y,q.x-h.x);return show(b,{at:()=>at,parts:[(t,w,air)=>{const k=life(t-20,100,at,180);if(k>0){w.line([add(b.from,pt(0,-34)),h],{stroke:INK,width:5});w.dot(h,6.5*k,{fill:BRICK,stroke:INK,width:2})}for(let i=0;i<4;i++){const v=seg(t,70+i*45,at-30+i*45);if(v>0&&v<1)sweep(air,lerp(h,q,v*.86),10+15*v,d,.8,5.6*(1-.5*v),i%2?AMBER:CYAN)}
 const z=out(seg(t,at-60,at+160)),gone=inn(seg(t,at+300,at+520));if(z>0&&gone<1){const p=Array.from({length:12},(_,i)=>pt(u.x-30+i*5.6,u.y+17+Math.sin(i*1.1+t*.004)*3)),l=slice(p,gone,z);if(l.length>1){w.line(l,{stroke:INK,width:12,cap:'butt'});w.line(l,{stroke:CREAM,width:8.6,cap:'butt'});w.line(l,{stroke:GOLD,width:2.4,dash:'4 6',cap:'butt'})}}},said(b,()=>at)]})}
// Self Repair: three gears mesh behind the caster and the plates come round with them.
export const selfRepair=b=>{const u=b.from,at=330;return show(b,{at:()=>at,first:at,parts:[(t,w,air)=>{const k=seg(t,20,at+300);if(k>=1)return;[[-24,-34,17,1],[23,-42,13,-1.31],[25,-12,10,1.7]].forEach(([x,y,r,v],i)=>gear(w,pt(u.x+x,u.y+y),r,v*t*.009,i===1?CYAN:GOLD,spring(seg(t,20+i*50,130+i*50))*(1-inn(seg(t,at+90+i*30,at+260+i*30)))));if(t>120&&t<at+30){const a=t*.02,p=pt(u.x+26*Math.cos(a),u.y-6+7*Math.sin(a));sparks(air,p,(t-120)%110,9,Math.floor(t/110),5)}},said(b,()=>at)]})}
// Overcharge: current climbs the hex lines and will not stop at the body.
export const overcharge=b=>{const u=target(b),s=seedOf(b),at=130+flight(b.from,u,.9);return show(b,{at:()=>at,parts:[line(b,u,40,at-70,{width:5.8}),(t,w)=>{crackle(w,pt(u.x-6,u.y+10),pt(u.x+4,u.y-92),t-at+60,250,13,s);w.poly(hexAt(u,.92),{fill:AMBER,alpha:.6*life(t-at+20,30,60,260)})},said(b,()=>at)]})}
// Recalibrate: the progress ring runs once round; whatever was wrong drops off as loose bits.
export const recalibrate=b=>{const u=target(b),s=seedOf(b),from=70+flight(b.from,u,.6,60,150),at=from+240,c=chest(u);return show(b,{at:()=>at,parts:[line(b,u,30,from),(t,w,air)=>{const k=inOut(seg(t,from-20,at)),gone=inn(seg(t,at+110,at+280));if(k<=0||gone>=1)return;const ring=Array.from({length:33},(_,i)=>{const a=-Math.PI/2+i/32*R;return pt(c.x+Math.cos(a)*38,c.y+Math.sin(a)*38)});w.line([...ring],{stroke:INK,width:11,alpha:.55*(1-gone)});const p=slice(ring,gone,k);if(p.length>1){w.line(p,{stroke:INK,width:10});w.line(p,{stroke:t>at?MINT:CYAN,width:6})}
 for(let i=0;i<8;i++){const a=i/8*R;w.line([add(c,pt(Math.cos(a),Math.sin(a)),45),add(c,pt(Math.cos(a),Math.sin(a)),51)],{stroke:INK,width:4,alpha:1-gone})}shards(w,air,c,t-from-90,s,5,(pen,q,z,a)=>stamp(pen,NUT,q,6*z,'#8a6f86',{turn:a}),{force:.8,up:.4})},said(b,()=>at)]})}
// Tag: thin ranging lines, one lock for each target.
export const tag=b=>{const list=b.units,at=u=>230+list.indexOf(u)*95,h=hand(b,list[0]);return show(b,{at,parts:[(t,w,air)=>{for(const u of list){const q=chest(u),k=outHard(seg(t,at(u)-130,at(u)-40)),gone=inn(seg(t,at(u)+40,at(u)+190)),p=slice([h,q],gone,k);if(k>0&&p.length>1){air.line(p,{stroke:INK,width:4.6,dash:'11 7',cap:'butt'});air.line(p,{stroke:BRICK,width:2.4,dash:'11 7',cap:'butt'})}}lens(air,h,8,life(t-30,90,260,180))},said(b,at)]})}

// ---- Orders that move the caster -----------------------------------------------------------
const TRAILS={
 // Slipstream: four long air lines bend round every corner behind the wings.
 air:(t,w,air,p,tail,k,c)=>{for(const z of [-15,-5,6,16]){const q=slice(p.map(v=>pt(v.x,v.y-16+z*1.5)),Math.min(k,tail+Math.abs(z)*.006),k);if(q.length>1&&k>tail){w.shape(brush(q,v=>mix(1,Math.abs(z)<8?8:5,v)+2.6),{fill:INK,alpha:.7});w.shape(brush(q,v=>mix(1,Math.abs(z)<8?8:5,v)),{fill:Math.abs(z)<8?CREAM:CYAN})}}}
}
export const slipstream=(b,ms=430,marks)=>{const at=ms+20,p=b.path.length>1?b.path:[b.from,b.end],m=pacing(b,ms,marks),where=walker(p,m),prog=t=>{let i=1;while(i<m.length-1&&t>m[i])i++;return clamp((i-1+seg(t,m[i-1],m[i]))/(p.length-1))};return show(b,{at:()=>at,first:at,tail:560,parts:[(t,w,air)=>{const k=prog(t),tail=inn(seg(t,ms*.45,ms+380));if(k>.01)TRAILS.air(t,w,air,p,tail,k);if(t>m[0]&&t<ms){const c=where(t);for(const s of [-1,1])sweep(w,pt(c.x+s*17,c.y-30),20,s>0?-.4:Math.PI+.4,.9,8,CYAN)}for(const [i,q] of p.entries())w.ripple(foot(q),t-m[i],.9,PALE)},said(b,()=>at)]})}
// Snatch: the claw goes first, closes on something, and brings a shield back.
export const snatch=(b,ms=380,marks)=>{const at=ms+130,e=b.end,p=b.path,q=pt(e.x+(e.x<b.from.x?-1:1)*30,e.y-24),m=pacing(b,ms,marks),where=walker(p.length>1?p:[b.from,e],m);return show(b,{at:()=>at,first:at,parts:[(t,w,air)=>{const c=add(where(Math.min(t,ms)),pt(0,-26)),k=out(seg(t,ms*.35,ms-10)),back=inOut(seg(t,ms+20,at)),tip=lerp(lerp(c,q,k),pt(e.x,e.y-24),back),gone=1-inn(seg(t,at-20,at+130));if(t>ms*.35&&gone>0){cable(air,c,tip,1,10*(1-k),CYAN,3.6);for(const z of [-1,1]){const o=mix(.95,.2,seg(t,ms-10,ms+40)),d=unit(c,add(tip,pt(.1,0))),n=spin(d,z*o);air.shape(brush([tip,add(tip,n,12*gone),add(tip,d,19*gone)],()=>6.4),{fill:INK});air.shape(brush([tip,add(tip,n,12*gone),add(tip,d,19*gone)],()=>3),{fill:GOLD})}}sparks(w,q,t-ms,16,seedOf(b),7);for(const [i,h] of p.entries())w.ripple(foot(h),t-m[i],.8,CREAM)},said(b,()=>at)]})}
// Intercept: two arrows trade hexes; the shield is up before the splash settles.
export const intercept=(b,ms=420)=>{const at=ms+80,a=b.from,c=b.end;return show(b,{at:()=>at,first:at,parts:[(t,w)=>{const k=inOut(seg(t,10,ms*.8)),gone=inn(seg(t,ms*.6,ms+260));for(const [p,q,tone] of [[a,c,AMBER],[c,a,CYAN]]){const d=unit(p,q),n=pt(-d.y,d.x),l=Array.from({length:17},(_,i)=>{const v=i/16,h=lerp(foot(p),foot(q),mix(.12,.88,v));return add(h,n,20*Math.sin(Math.PI*v))}),s=slice(l,gone,Math.max(gone,k));if(s.length>1&&k>gone){w.shape(brush(s,v=>mix(4,10,v)+3.4),{fill:INK});w.shape(brush(s,v=>mix(4,10,v)),{fill:tone});const e=s.at(-1),z=unit(s.at(-2),e);w.poly([add(e,z,13),add(e,pt(-z.y,z.x),11),add(e,pt(-z.y,z.x),-11)],{fill:tone,stroke:INK,width:2.4})}}},pulse(c,ms*.55,PALE,1.4),pulse(a,ms*.55,CREAM,1.2),said(b,()=>at)]})}
// Phase Gate: a hoop of teeth drops round the caster here and lets them out there.
export const phaseGate=(b,ms=430)=>{const at=ms+150;const ring=(c,from,open,close)=>(t,w,air)=>{const k=spring(seg(t,from,open))*(1-inn(seg(t,close,close+200)));if(k<.03)return;const o=pt(c.x,c.y-24);w.dot(o,34*k,{fill:'#0f5f66',alpha:.85},42*k);for(let i=0;i<3;i++)sweep(w,o,(26-i*8)*k,t*.012+i*2,1.1,5,CYAN,{flat:1.2,ink:'#0b4a52'});for(let i=0;i<10;i++){const a=i/10*R+t*.0022,p=pt(o.x+Math.cos(a)*35*k,o.y+Math.sin(a)*43*k);stamp(p.y>o.y+24?air:w,[pt(-1,-.7),pt(1,-.7),pt(1,.7),pt(-1,.7)],p,6.4*k,i%2?GOLD:CREAM,{turn:a+Math.PI/2})}};return show(b,{at:()=>at,first:at,parts:[ring(b.from,0,130,ms*.5),ring(b.end,ms*.3,ms*.52,ms+20),pulse(b.from,ms*.4,CYAN),pulse(b.end,ms*.75,CYAN,1.5),said(b,()=>at)]})}
// Lunge: the last step is the blow. The shield's edge draws one long wedge into the hit.
export const lunge=b=>{const u=target(b),s=seedOf(b),hit=180,a=chest(b.from),c=chest(u),d=unit(a,c),n=pt(-d.y,d.x);return show(b,{at:()=>hit,parts:[(t,w,air)=>{const k=outHard(seg(t,hit-90,hit)),gone=inn(seg(t,hit+30,hit+190));if(k>0&&gone<1){const p=slice([add(a,d,-34),add(c,d,-9)],gone,k);if(p.length>1){w.shape(brush(p,v=>mix(1,30,v)+4,false),{fill:INK});w.shape(brush(p,v=>mix(1,30,v),false),{fill:AMBER});w.shape(brush(p,v=>mix(0,13,v),false),{fill:CREAM})}}
 const g=t-hit;star(w,c,g,{size:1.2,count:9,w:15});if(g>=0&&g<220)for(const z of [-1,1]){const k=outHard(seg(g,0,90)),f=1-inn(seg(g,90,220)),p=[add(add(c,n,z*20),d,-4),add(add(c,n,z*(26+26*k)),d,-10*k)];if(gap(...p)>2)air.shape(brush([p[0],lerp(...p,.5),p[1]],v=>Math.sin(Math.PI*mix(.1,.9,v))*11*f+2),{fill:CREAM,stroke:INK,width:2})}},blows(b,()=>hit,s,()=>1.2),said(b,()=>hit)]})}
// Backstep: a short jab, then springs in the boots leave three rings on the way out.
export const backstep=b=>{const u=target(b),s=seedOf(b),hit=190,a=chest(b.from),c=chest(u),d=unit(a,c),away=b.end;return show(b,{at:v=>own(b,v)?hit+190:hit,first:hit,parts:[(t,w,air)=>{const k=outHard(seg(t,hit-60,hit)),z=inn(seg(t,hit+20,hit+130)),p=slice([add(a,d,14),add(c,d,-6)],z,Math.max(z,k));if(k>z&&p.length>1&&gap(p[0],p.at(-1))>2){air.shape(brush(p,v=>mix(3,11,v)+3,false),{fill:INK});air.shape(brush(p,v=>mix(3,11,v),false),{fill:MINT})}
 const o=foot(b.from);for(let i=0;i<3;i++){const g=seg(t,hit+20+i*45,hit+260+i*45);if(g>0&&g<1){const q=pt(o.x,o.y-i*9*(1-g));w.dot(q,(17+13*g)*1,{stroke:INK,width:6*(1-g)+1.6},(17+13*g)*.4);w.dot(q,17+13*g,{stroke:i%2?AMBER:PALE,width:3.4*(1-g)+.4},(17+13*g)*.4)}}
 if(gap(away,b.from)>4){const e=unit(foot(b.from),foot(away)),g=seg(t,hit+70,hit+420);if(g>0&&g<1)for(let i=0;i<3;i++){const q=add(foot(b.from),e,20+i*17+16*g),n=pt(-e.y,e.x),f=life(g*350-i*45,60,80,130);if(f>0)w.line([add(add(q,e,-6),n,9),add(q,e,3),add(add(q,e,-6),n,-9)],{stroke:INK,width:7,alpha:f}),w.line([add(add(q,e,-6),n,9),add(q,e,3),add(add(q,e,-6),n,-9)],{stroke:MINT,width:3.6,alpha:f})}}},blows(b,()=>hit,s,()=>.8),said(b,v=>own(b,v)?hit+190:hit)],tail:720})}

// ---- The second crew ---------------------------------------------------------------------------
const rod=(pen,a,c,w,tone=PALE)=>{if(gap(a,c)<2)return;pen.line([a,c],{stroke:INK,width:w+4.4,cap:'butt'});pen.line([a,c],{stroke:tone,width:w,cap:'butt'});pen.line([a,c],{stroke:'#fffdf0',width:w*.28,cap:'butt'})}
const slab=(pen,c,d,long,wide,tone,edge=2.6)=>{const n=pt(-d.y,d.x);pen.poly([[1,1],[1,-1],[-1,-1],[-1,1]].map(([x,y])=>add(add(c,d,x*long/2),n,y*wide/2)),{fill:tone,stroke:INK,width:edge})}
const puff=(pen,c,k,r=13)=>{if(k<=0||k>=1)return;const l=Array.from({length:4},(_,i)=>pt(c.x+Math.cos(i*1.7)*r*k*1.5,c.y-14*k+Math.sin(i*1.7)*r*k)).map((p,i)=>({...p,r:(r-i*1.5)*spring(clamp(k*3))*(1-inn(k))}));pen.mass(l,{fill:INK,alpha:.75},2.4);pen.mass(l,{fill:STEAM})}
// Piston Rush: the cylinder stays behind, its rod carries the runner, and the last stroke is the push.
export const pistonRush=(b,ms=380,marks)=>{const at=ms+80,{path,where}=stride(b,ms,marks),a=foot(b.from),e=foot(b.end),u=b.units.find(v=>!own(b,v)&&(v.moved||v.damage!=null))||b.units.find(v=>!own(b,v)),d=u?unit(e,foot(u.old||u)):unit(a,gap(a,e)>4?e:foot(b.to||pt(a.x,a.y-20))),back=unit(a,gap(a,e)>4?e:add(a,d));return show(b,{at:()=>at,first:at,tail:640,parts:[(t,w,air)=>{
  const gone=inn(seg(t,at+190,at+400)),k=spring(seg(t,0,90))*(1-gone),p=foot(where(Math.min(t,ms)));if(k<.04)return
  rod(w,add(a,back,8),add(p,back,-9),8*k);const len=gap(a,p);for(let i=1;i*24<len-14;i++)slab(w,add(a,back,i*24),back,6,19*k,GOLD,2)
  slab(w,add(a,back,-7),back,34*k,29*k,STEEL,3);for(const z of [-9,9])rivet(w,add(add(a,back,-15),pt(-back.y,back.x),z),2.8*k);slab(w,add(a,back,10),back,7,33*k,GOLD,2.4)
  const far=u?gap(e,foot(u.old||u))-22:38,go=outHard(seg(t,at-75,at)),carry=u?.moved?gap(foot(u.old),foot(u.now))*out(seg(t,at,at+210)):0,h=add(e,d,mix(12,far,go)*(1-.8*inn(seg(t,at+220,at+330)))+carry),pen=d.y>.2?w:air
  if(t>ms-20&&gone<1){rod(pen,add(e,d,6),h,8*(1-gone));slab(pen,h,d,13*(1-gone),39*(1-gone),GOLD,3);slab(pen,add(h,d,5*(1-gone)),d,5*(1-gone),39*(1-gone),CREAM,2)}
  for(let i=0;i<3;i++)puff(w,add(a,back,-26),seg(t,30+i*95,330+i*95),12);if(!u)w.ripple(add(e,d,40),t-at,.9,PALE)}, (t,w)=>{const g=t-at;if(u&&g>=0&&g<210)star(w,chest(u),g,{size:.72,count:7,w:9,tones:[CREAM,AMBER],span:210})},each([...path.slice(1)],q=>(t,w)=>w.ripple(foot(q),t-ms*.9,.8,CREAM)),blows(b,()=>at,seedOf(b),()=>.8),said(given(b),()=>at)]})}
// Hoist: a jib swings out, the hook goes down, and the load travels over whatever is in between.
export const hoist=b=>{const u=b.units.find(v=>v.moved)||target(b),grab=230,at=grab+210,o=foot(u.old||u),z=foot(u.now||u),c=b.from,side=(o.x+z.x)/2<c.x?-1:1,mast=pt(c.x-side*20,c.y+6),top=pt(mast.x,mast.y-104);return show(b,{at:()=>at,drag:grab,first:grab,parts:[(t,w,air)=>{
  const k=spring(seg(t,10,130))*(1-inn(seg(t,at+140,at+330)));if(k<.04)return
  const q=t<grab?o:lerp(o,z,out(seg(t,grab,at))),tip=pt(q.x,Math.min(q.y-96,top.y+10)),m=pt(mast.x,mix(mast.y,top.y,k)),j=lerp(m,tip,k*out(seg(t,40,170)))
  slab(w,pt(mast.x,mast.y+3),pt(1,0),30*k,10,STEEL);rod(w,mast,m,8,GOLD);rod(w,m,j,7,GOLD);w.line([pt(mast.x,mast.y-52*k),lerp(m,j,.42)],{stroke:INK,width:5});w.line([pt(mast.x,mast.y-52*k),lerp(m,j,.42)],{stroke:PALE,width:2.2});gear(w,m,11,t<grab?t*.02:-t*.03,CYAN,k)
  const drop=out(seg(t,130,grab-15)),lift=inn(seg(t,at+20,at+150)),hook=lerp(j,pt(q.x,q.y-61),drop*(1-lift));if(gap(j,hook)>2){w.line([j,hook],{stroke:INK,width:5});w.line([j,hook],{stroke:CREAM,width:2})}
  w.shape(brush([hook,pt(hook.x+9*k,hook.y+7),pt(hook.x+3,hook.y+15),pt(hook.x-7,hook.y+11)],()=>8),{fill:INK});w.shape(brush([hook,pt(hook.x+9*k,hook.y+7),pt(hook.x+3,hook.y+15),pt(hook.x-7,hook.y+11)],()=>4),{fill:GOLD})
  // The sling: a ring of cable that is tight only while the load hangs.
  const s=spring(seg(t,grab-50,grab+20))*(1-inn(seg(t,at-10,at+110)));if(s>.05){for(const x of [-1,1]){const e=pt(q.x+x*25*s,q.y-13);w.line([pt(q.x,q.y-55),e],{stroke:INK,width:5});w.line([pt(q.x,q.y-55),e],{stroke:AMBER,width:2.2})}sweep(w,pt(q.x,q.y-12),26*s,-Math.PI/2,1.5,5,AMBER,{flat:.4});sweep(air,pt(q.x,q.y-12),26*s,Math.PI/2,1.4,4,AMBER,{flat:.4})}
  w.ripple(o,t-grab,1.1,CREAM);w.ripple(z,t-at,1.5,PALE,580)}, said(given(b),()=>at,'moved')]})}
// Burning Lens: the light passes over everyone near and is only small enough to burn at the far end.
export const burningLens=b=>{const l=lane(b,4),hits=harmed(b).sort((x,y)=>gap(b.from,y)-gap(b.from,x)),u=hits[0]||others(b,b.from)[0]||l.at(-1)||target(b),hit=360,h=hand(b,u),c=chest(u),d=unit(h,c),n=pt(-d.y,d.x),g=add(h,d,18);return show(b,{at:()=>hit,first:hit,parts:[(t,w,air)=>{
  const on=life(t-20,140,hit-60,260),k=out(seg(t,110,230)),fine=inn(seg(t,170,hit)),gone=inn(seg(t,hit+90,hit+280));if(on<=0)return
  const e=lerp(g,c,k),wide=mix(26,4,fine)*(1-gone);if(k>0&&gone<1){const p=(x,r)=>[add(g,n,x*17*on),add(e,n,x*r),add(e,n,-x*r),add(g,n,-x*17*on)];w.poly(p(1,wide+3),{fill:INK,alpha:.55*(1-gone)});w.poly(p(1,wide),{fill:AMBER,alpha:.85*(1-gone)});w.poly([add(g,n,8*on),add(e,n,wide*.4),add(e,n,-wide*.4),add(g,n,-8*on)],{fill:'#fffdf0',alpha:.9*(1-gone)})
   w.dot(foot(u),mix(38,13,fine)*k*(1-gone)+.2,{fill:AMBER,stroke:INK,width:2,alpha:.8*(1-gone)},mix(17,6,fine)*k*(1-gone)+.2)}
  const f=pt(g.x,g.y);air.line([add(f,pt(0,16)),pt(f.x,f.y+36*on)],{stroke:INK,width:9});air.line([add(f,pt(0,18)),pt(f.x,f.y+34*on)],{stroke:'#8a5a33',width:4.6});lens(air,f,18,on,t*.002)
  for(let i=0;i<3;i++){const z=life(t-hit-10+i*8,60,150,190),x=(i-1)*13;if(z>0)stamp(i===1?w:air,FLAME,pt(foot(u).x+x,foot(u).y-10-(i===1?46:0)),(i===1?14:8.5)*z*(1+.1*Math.sin(t*.05+i)),i===1?AMBER:GOLD,{round:true});if(z>0)stamp(i===1?w:air,FLAME,pt(foot(u).x+x,foot(u).y-8-(i===1?44:0)),(i===1?7:4.2)*z,CREAM,{round:true,edge:.8})}},blows(b,()=>hit,seedOf(b),v=>v===u?1.05:.7),said(given(b),()=>hit)]})}
// Jumper Cable: two clamps, two colours, and a length of slack that keeps humming.
export const jumperCable=b=>{const list=b.units.filter(u=>u.tied),far=list.filter(u=>!own(b,u)),u=far.at(-1)||target(b),v=far.length>1?far[0]:b.end,s=seedOf(b),stick=150+flight(b.from,u,.7,90,200),at=stick+80,a=pt(v.x,v.y-28),c=pt(u.x,u.y-28);return show(b,{at:()=>at,tail:900,parts:[(t,w,air)=>{
  const k=out(seg(t,60,stick)),gone=inn(seg(t,at+330,at+600));if(t<=60||gone>=1)return;const q=lerp(a,c,k),slack=mix(46,24,out(seg(t,stick,at)))+3*Math.sin(t*.03)
  for(const [i,tone] of [BRICK,STEEL].entries()){const y=i*9,x=i*5;cable(w,pt(a.x+x,a.y+y),pt(q.x+x,q.y+y),1,slack+y,tone,5,gone)}
  const jaw=(p,to,o)=>{const d=unit(p,to);for(const z of [-1,1]){const e=spin(d,z*o);air.shape(brush([add(p,d,-9),add(p,e,3),add(p,d,14)],()=>8),{fill:INK});air.shape(brush([add(p,d,-9),add(p,e,3),add(p,d,14)],()=>4),{fill:z>0?BRICK:GOLD})}}
  const side=c.x<a.x?-1:1,open=t<stick?1.1+.3*Math.sin(t*.04):.35;if(gone<.6){jaw(pt(q.x-side*13,q.y+3),c,open);if(t>40)jaw(pt(a.x+side*13,a.y+3),a,.35)}
  if(t>stick&&gone<=0){const v2=((t-stick)%260)/260,p=pt(mix(a.x,c.x,v2),mix(a.y,c.y,v2)+Math.sin(Math.PI*v2)*slack);w.dot(p,8,{fill:CREAM,stroke:INK,width:2.2});for(const z of [0,1]){const o=z?c:a;crackle(w,add(o,pt(-20,14)),add(o,pt(19,-22)),(t-stick+z*90)%240,150,5,s+z+Math.floor((t-stick)/240))}}},...[u,v].map((q,i)=>(t,w)=>{const g=t-at;sparks(w,chest(q),g,22,s+i,8);w.poly(hexAt(q,.9),{fill:AMBER,alpha:.5*life(g+20,30,140,300)});for(const p of loop(q,hexAt(q)[3])){const live=1-inn(seg(t,at+260,at+520));if(live>0)wire(w,slice(p,0,out(seg(t,stick,at))),{live,width:3.4})}}),said(given(b),()=>at)]})}
// Ground Out: the stake goes in, and everything stored runs out along the ground.
export const groundOut=b=>{const s=seedOf(b),hit=310,c=b.from,o=foot(c),ring=b.board.filter(h=>h.hex!==c.hex&&gap(h,c)<82&&h.open),list=b.units.filter(u=>!own(b,u));return show(b,{at:()=>hit,first:hit,parts:[(t,w,air)=>{
  const down=inn(seg(t,90,220)),gone=inn(seg(t,hit+180,hit+370)),k=spring(seg(t,20,100))*(1-gone),x=o.x+27,y=mix(o.y-54,o.y+2,down);if(k>.04){rod(air,pt(x,y-46*k),pt(x,y-6),7,GOLD);air.poly([pt(x-8*k,y-9),pt(x+8*k,y-9),pt(x,y+7*k)],{fill:STEEL,stroke:INK,width:2.4});slab(air,pt(x,y-46*k),pt(1,0),25*k,9,BRICK)}w.ripple(pt(x,o.y+4),t-220,.8,CREAM)
  const cool=1-inn(seg(t,hit+190,hit+430));for(const h of [c,...ring]){const near=h===c,go=near?220:250;if(cool>0&&t>go)for(const p of loop(h,hexAt(h)[near?3:0]))wire(w,slice(p,0,out(seg(t,go,go+80))),{live:cool,width:near?5:3})}
  ring.forEach((h,i)=>{const g=t-hit+45;if(g<0||g>230)return;crackle(w,lerp(o,foot(h),.2),lerp(o,foot(h),1.02),g,230,list.some(u=>u.hex===h.hex||u.old&&gap(u.old,h)<4)?11:6,s+i*5)})
  w.poly(hexAt(c,.92),{fill:AMBER,alpha:.6*life(t-215,40,90,260)})},blows(b,()=>hit,s,()=>.85),said(given(b),()=>hit)]})}
// Drop Plate: a shadow, a whistle, and a slab of wall is standing where there was water.
export const dropPlate=b=>{const c=b.laid[0]||b.to||b.from,f=foot(c),land=330,s=seedOf(b);return show(b,{at:()=>land,first:land,tail:860,parts:[line(b,c,30,200,{width:3.6,hold:60}),(t,w,air)=>{
  const k=inn(seg(t,150,land)),y=mix(f.y-190,f.y,k),gone=inn(seg(t,land+440,land+700)),sq=1-.16*life(t-land,40,0,150),o=1-gone;w.dot(f,mix(8,37,seg(t,60,land)),{fill:INK,alpha:.36*o},mix(3,15,seg(t,60,land)));if(t<150||gone>=1||y<-6)return
  const pen=t<land?air:w,g=l=>l.map(([x,z])=>pt(f.x+x*(2-sq),y+4+z*sq*o));pen.poly(g([[-34,0],[-34,-49],[-24,-60],[24,-60],[34,-49],[34,0]]),{fill:STEEL,stroke:INK,width:3.6});pen.poly(g([[-27,-6],[-27,-46],[-20,-53],[20,-53],[27,-46],[27,-6]]),{fill:'#5b909c',stroke:INK,width:1.8})
  for(let i=0;i<3;i++)pen.poly(g([[-27+i*18,-6],[-18+i*18,-6],[-9+i*18,-20],[-18+i*18,-20]]),{fill:i%2?INK:AMBER});for(const [x,z] of [[-30,-7],[30,-7],[-28,-49],[28,-49]])rivet(pen,g([[x,z]])[0],3.2);pen.line(g([[-19,-46],[-19,-30]]),{stroke:PALE,width:3})
  if(t<land)for(const x of [-26,0,26])pen.line([pt(f.x+x,y-70),pt(f.x+x,y-98)],{stroke:CREAM,width:3,alpha:.8})},(t,w,air)=>{const g=t-land;if(g<0)return;for(const x of [-1,1])for(let i=0;i<2;i++)puff(i?air:w,pt(f.x+x*(34+i*7),f.y+3+i*6),seg(g,i*30,330+i*30),12);shards(w,air,f,g,s,6,(pen,p,z,a)=>nut(pen,p,5*z,a),{force:1.05});w.ripple(f,g,1.9,CREAM,640)},said(given(b),()=>land)]})}
// Cross Angle: two sightings of one enemy. Where the lines cross there is no cover left.
export const crossAngle=b=>{const u=target(b),s=seedOf(b),hit=330,seen=b.bodies.filter(v=>v.friend&&v.reach<=3&&v.sees).sort((x,y)=>(x.steps-y.steps)*((u.damage||0)+(u.absorbed||0)>2?-1:1)),v=seen[0],c=chest(u),eyes=[pt(b.from.x,b.from.y-36),v&&pt(v.x,v.y-36)].filter(Boolean);return show(b,{at:w=>hit,parts:[(t,w,air)=>{
  eyes.forEach((e,i)=>{const from=50+i*55,k=out(seg(t,from,from+130)),d=unit(e,c),far=add(c,d,26),gone=inn(seg(t,hit+40,hit+210));if(k>gone){const p=slice([e,far],gone,k);if(p.length>1){air.line(p,{stroke:INK,width:5.4,dash:'13 7',cap:'butt'});air.line(p,{stroke:i?CYAN:AMBER,width:3,dash:'13 7',cap:'butt'})}}lens(i?w:air,add(e,d,i?0:10),i?10:12,life(t-from+20,80,hit,220),i)
   beam(air,e,c,outHard(seg(t,hit-55,hit)),inn(seg(t,hit+50,hit+190)),i?7:9,i?CYAN:AMBER)})
  if(eyes[1]&&t>190&&t<hit+60){const a=Math.atan2(eyes[0].y-c.y,eyes[0].x-c.x),z=Math.atan2(eyes[1].y-c.y,eyes[1].x-c.x),half=Math.atan2(Math.sin(z-a),Math.cos(z-a))/2;sweep(w,c,46*spring(seg(t,190,290)),a+half,Math.max(.12,Math.abs(half)),5,CREAM)}
  const q=life(t-hit+90,80,50,200);if(q>0)for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4,e=pt(Math.cos(a),Math.sin(a)),o=add(c,e,mix(56,33,q));w.line([add(o,pt(-Math.sign(e.x)*11,0)),o,add(o,pt(0,-Math.sign(e.y)*11))],{stroke:INK,width:7,alpha:q});w.line([add(o,pt(-Math.sign(e.x)*11,0)),o,add(o,pt(0,-Math.sign(e.y)*11))],{stroke:CREAM,width:3.4,alpha:q})}},blows(b,()=>hit,s,()=>1.12),said(given(b),()=>hit)]})}
// Turntable: a toothed deck rises under six hexes, and everyone on it goes round by one.
export const turntable=(b,ms=380)=>{const c=foot(b.to||b.from),grab=300,ride=b.units.filter(u=>u.moved),r0=ride[0],way=r0?Math.sign((r0.old.x-c.x)*(foot(r0.now).y-c.y)-(foot(r0.old).y-c.y)*(r0.now.x-c.x))||1:1,F=.88;return show(b,{at:()=>grab,first:grab,parts:[(t,w)=>{
  const k=spring(seg(t,30,190))*(1-inn(seg(t,grab+290,grab+500))),turn=way*(Math.PI/3)*(out(seg(t,grab,grab+210))-.1*Math.sin(Math.PI*seg(t,grab-110,grab)));if(k<.04)return
  const at=(a,r)=>pt(c.x+Math.cos(a)*r*k,c.y+Math.sin(a)*r*F*k),rim=(r,n=48,cut)=>Array.from({length:n},(_,i)=>at(turn+i/n*R,cut&&i%4<2?r+9:r));w.poly(rim(101,72,1).map(p=>pt(p.x,p.y+5)),{fill:INK});w.poly(rim(101,72,1),{fill:GOLD,stroke:INK,width:2.6});w.poly(rim(93),{fill:STEEL,stroke:INK,width:2.4});w.poly(rim(47),{fill:'#5b909c',stroke:INK,width:2.4});w.poly(rim(41),{fill:'#3a8d96'})
  for(let i=0;i<6;i++){const a=turn+i/6*R+Math.PI/6;w.line([at(a,48),at(a,92)],{stroke:INK,width:5});w.line([at(a,48),at(a,92)],{stroke:GOLD,width:2.2});rivet(w,at(a+.09,84),2.8*k)}},
  (t,w)=>{const k=life(t-90,130,300,220);for(let i=0;i<3;i++){const a=i*R/3+way*(t*.0022),l=Array.from({length:9},(_,j)=>{const g=a+way*(j/8)*1.1;return pt(c.x+Math.cos(g)*70,c.y+Math.sin(g)*70*F)}),q=slice(l,0,Math.max(.03,k));if(k<=.03||q.length<2)continue;w.shape(brush(q,v=>mix(2,9,v)*k+3),{fill:INK});w.shape(brush(q,v=>mix(2,9,v)*k),{fill:CREAM});const e=q.at(-1),d=unit(q.at(-2),e),n=pt(-d.y,d.x);w.poly([add(e,d,15*k),add(e,n,11*k),add(e,n,-11*k)],{fill:CREAM,stroke:INK,width:2.2})}},each(ride,u=>pulse(u.now,grab+190,PALE,1.1)),blows(b,()=>grab,seedOf(b),()=>.8),said(given(b),()=>grab,'moved')]})}
// Slow Round: the line is chalked for everyone to see, and one heavy shell starts to creep along it.
export const slowRound=b=>{const line=b.laid.length?b.laid:lane(b,4),a=foot(b.from),end=foot(line.at(-1)||b.to||b.from),d=unit(a,end),n=pt(-d.y,d.x),set=Math.max(1,line.length)*70+180,s=seedOf(b);return show(b,{at:()=>set,first:set,tail:900,parts:[(t,w)=>{
  const gone=inn(seg(t,set+430,set+700)),k=out(seg(t,50,set));if(gone>=1)return;for(const z of [-13,13]){const p=slice([add(a,n,z),add(add(end,d,26),n,z)],gone,k);if(p.length>1){w.line(p,{stroke:INK,width:6,cap:'butt'});w.line(p,{stroke:AMBER,width:2.8,dash:'12 8',cap:'butt'})}}
  line.forEach((h,i)=>{const on=spring(seg(t,90+i*70,210+i*70))*(1-gone),f=foot(h);if(on<.05)return;w.poly(hexAt(h,.8*on),{fill:BRICK,alpha:.34});w.dot(f,17*on,{stroke:INK,width:6},8*on);w.dot(f,17*on,{stroke:CREAM,width:2.8},8*on);w.line([add(f,n,-9*on),add(f,n,9*on)],{stroke:BRICK,width:3})})},
  (t,w,air)=>{const k=spring(seg(t,30,140)),gone=inn(seg(t,set+420,set+640)),x=mix(4,58,out(seg(t,170,set)))+18*seg(t,set,set+600),q=add(pt(a.x,a.y-17),d,x),z=k*(1-gone);if(z<.05)return;const g=l=>put(l,q,Math.atan2(d.y,d.x),17*z);puff(w,add(q,d,-24),seg(t,170,520),12);air.shape(brush([add(q,d,-22*z),add(q,d,4*z)],()=>23*z+4,false),{fill:INK});air.poly(g([pt(-1.2,-.64),pt(.35,-.64),pt(.35,.64),pt(-1.2,.64)]),{fill:GOLD,stroke:INK,width:2.6});air.shape(poly(g([pt(.35,-.64),pt(1.05,-.4),pt(1.5,0),pt(1.05,.4),pt(.35,.64)])),{fill:BRICK,stroke:INK,width:2.6});air.line(g([pt(-.7,-.6),pt(-.7,.6)]),{stroke:INK,width:3});air.line(g([pt(-.4,-.34),pt(1,-.24)]),{stroke:CREAM,width:2.6})
   // It is on a clock: the hand goes round once while the line is still lit.
   const o=pt(b.from.x-(d.x<0?-24:24),b.from.y-52);w.dot(o,14*z,{fill:CREAM,stroke:INK,width:3});const r=-Math.PI/2+R*seg(t,set-160,set+430);w.line([o,add(o,pt(Math.cos(r),Math.sin(r)),10*z)],{stroke:BRICK,width:3.2})},blows(b,()=>set,s,()=>.8),said(given(b),()=>set)]})}
// Call Forward: a doorway of light opens round one ally, facing out. The next shot leaves from there.
export const callForward=b=>{const list=b.units.filter(u=>u.tied&&!own(b,u)),all=list.length?list:[target(b)],at=130+Math.max(...all.map(u=>flight(b.from,u,.9)));return show(b,{at:()=>at,tail:820,parts:[each(all,u=>{const h=pt(b.from.x,b.from.y-48),q=pt(u.x,u.y-34),a=Math.atan2(q.y-h.y,q.x-h.x);return [(t,w,air)=>{
  for(let i=0;i<4;i++){const k=seg(t,50+i*42,at-50+i*12);if(k>0&&k<1){const p=lerp(h,q,k*.9),d=pt(Math.cos(a),Math.sin(a)),n=pt(-d.y,d.x),l=[add(add(p,d,-7),n,11),add(p,d,6),add(add(p,d,-7),n,-11)];air.line(l,{stroke:INK,width:9});air.line(l,{stroke:i%2?AMBER:CYAN,width:4.8})}}
  const k=spring(seg(t,at-90,at+30)),gone=inn(seg(t,at+400,at+600)),z=k*(1-gone);if(z<.05)return;const f=foot(u),x=31*z,top=f.y-81*k;w.poly([pt(f.x-x,f.y),pt(f.x-x,top),pt(f.x+x,top),pt(f.x+x,f.y)],{fill:CYAN,alpha:.42*(1-gone)});for(const s of [-1,1]){rod(w,pt(f.x+s*x,f.y+2),pt(f.x+s*x,top),7,GOLD);slab(air,pt(f.x+s*x,f.y+4),pt(1,0),17*z,8,STEEL)}rod(w,pt(f.x-x-5,top),pt(f.x+x+5,top),8,GOLD);w.dot(pt(f.x,top),8*z,{fill:t%200<100?CREAM:AMBER,stroke:INK,width:2.4})
  for(const s of [-1,1])for(let i=0;i<2;i++){const g=((t-at)/360+i*.5)%1,v=Math.sin(Math.PI*clamp(g))*z;if(t<at||v<.08)continue;const p=pt(f.x+s*(43+20*g),f.y-34),l=[pt(p.x-s*6,p.y-10),pt(p.x+s*5,p.y),pt(p.x-s*6,p.y+10)];w.line(l,{stroke:INK,width:8,alpha:v});w.line(l,{stroke:AMBER,width:4.2,alpha:v})}},pulse(u,at,PALE,1.3)]}),said(given(b),()=>at)]})}
