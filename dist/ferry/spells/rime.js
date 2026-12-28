// The Rimebound. Ice grows across the water from the caster, hex by hex, and only
// then climbs. Breaking it throws the same facets back into the water.
import {INK,CREAM,ICE,FROST,DEEP,pt,add,lerp,unit,gap,hexAt,poly,put,spin,clipBehind,seg,out,outHard,inn,spring,life,mix,clamp,random,hash,foot,chest,toss,landing} from './kit.js'
const WHITE='#fbffff',EDGE='#5fa9c4'

// ---- Pieces of ice ---------------------------------------------------------------
export function sheet(cell,seed){
 const r=random(hash(cell.hex)+seed),rim=hexAt(cell,1.01).flatMap((p,i,h)=>{const q=h[(i+1)%6],m=lerp(p,q,.35+r()*.3);return [p,add(m,unit(m,cell),r()*2.2-.4)]})
 const heart=pt(cell.x+(r()-.5)*20,cell.y+(r()-.5)*14),veins=[1,5,9].map(i=>[heart,lerp(heart,rim[i],.55),add(rim[i],pt((r()-.5)*6,0))])
 const floes=[[0,1,2,3,4],[4,5,6,7,8],[8,9,10,11,0]].map(k=>{const p=[heart,...k.map(i=>rim[i])],c=p.reduce((a,b)=>add(a,b,1/p.length),pt(0,0));return {p,c,go:unit(heart,c),lag:r()*90}})
 return {rim,heart,veins,floes,gleam:[lerp(heart,rim[10],.25),lerp(heart,rim[10],.8),lerp(heart,rim[0],.75),lerp(heart,rim[1],.3)]}
}
export function lay(pen,s,front,dir,grown){
 const p=grown>=1?s.rim:clipBehind(s.rim,front,dir);if(p.length<3)return
 pen.poly(p.map(v=>pt(v.x,v.y+5)),{fill:EDGE,alpha:.85});pen.poly(p,{fill:ICE,stroke:WHITE,width:2.2,alpha:.97})
 if(grown>.55){const k=seg(grown,.55,1);pen.poly(s.gleam,{fill:WHITE,alpha:.75*k});pen.shape(s.veins.map(v=>poly([v[0],lerp(v[0],v[1],k),lerp(v[0],v[2],k)],true)).join(''),{stroke:FROST,width:2.2,alpha:.95})}
}
export function breakup(pen,s,k){for(const f of s.floes){const m=inn(clamp(k)),q=f.p.map(v=>add(lerp(v,f.c,mix(.05,.94,m)),f.go,9*out(clamp(k))));pen.poly(q.map(v=>pt(v.x,v.y+4)),{fill:EDGE,alpha:.7*(1-m)});pen.poly(q,{fill:ICE,stroke:WHITE,width:1.6,alpha:.95*(1-m*.7)})}}
// One standing crystal: a light face, a dark face, a bright ridge.
export function crystal(pen,base,h,w,lean,k=1,alpha=1){
 if(k<=0)return
 const tip=pt(base.x+lean*h*k,base.y-h*k),L=pt(base.x-w,base.y),R=pt(base.x+w,base.y),M=pt(base.x+w*.15,base.y+w*.42),sl=lerp(L,tip,.62),sr=lerp(R,tip,.62);sl.x-=w*.28*k;sr.x+=w*.28*k
 pen.poly([L,sl,tip,sr,R,M],{fill:DEEP,stroke:'#1d5470',width:4,alpha});pen.poly([L,sl,tip,M],{fill:WHITE,alpha});pen.poly([M,tip,sr,R],{fill:'#69b9d4',alpha});pen.line([M,lerp(M,tip,.86)],{stroke:ICE,width:1.6,alpha})
}
const FLAKE=[0,1,2,3,4,5].map(i=>spin(pt(0,-1),i*Math.PI/3))
export function flake(pen,c,r,turn,alpha){const d=[0,1,2].map(i=>{const v=spin(FLAKE[i],turn,r);return poly([add(c,v),add(c,v,-1)],true)}).join('');pen.shape(d,{stroke:DEEP,width:4.2,alpha:alpha*.8});pen.shape(d,{stroke:WHITE,width:2.2,alpha})}
// Cold takes hold of a unit: as many crystals as Chill, or a full setting when frozen.
export function grip(water,air,u,t,seed,hold=430){
 if(t<=0)return
 const r=random(seed),leave=1-inn(seg(t,hold,hold+240)),f=foot(u)
 if(u.froze){
  const back=[[-25,46,9,-.12],[-9,64,10,-.05],[11,58,9,.08],[27,42,8,.16]],front=[[-29,27,8,.1],[-15,20,7,.05],[13,19,7,-.05],[28,29,8,-.12]]
  back.forEach(([x,h,w,l],i)=>crystal(water,pt(f.x+x,f.y-3),h,w,l,spring(seg(t,i*16,i*16+90))*leave));front.forEach(([x,h,w,l],i)=>crystal(air,pt(f.x+x,f.y+9-Math.abs(x)*.12),h,w,l,spring(seg(t,30+i*14,110+i*14))*leave))
 }else for(let i=0;i<clamp(u.chill||1,1,3);i++){
  const x=[27,-27,0][i],s=x<0?-1:1
  crystal(water,pt(f.x+x-s*3,f.y-2),41,8,s*.16,spring(seg(t,i*55,i*55+90))*leave);crystal(air,pt(f.x+x+s*6,f.y+5),27,7,s*.28,spring(seg(t,20+i*55,110+i*55))*leave);crystal(air,pt(f.x+x-s*8,f.y+9),17,5.5,-s*.1,spring(seg(t,40+i*55,130+i*55))*leave)
 }
}

// The area freezes over from the caster outward. Sight-blocked spaces stay water.
export function snowdrift(brief){
 const seed=hash(brief.seed),from=brief.from,sheets=brief.cells.map(c=>{
  const s=sheet(c,seed),own=c.hex===from.hex,dir=own?pt(0,-1):unit(from,c),r=random(hash(c.hex))
  return {c,s,own,dir,steps:c.steps,at:own?40:40+c.steps*150+r()*36,span:own?130:185,melt:r()*130}
 }).sort((a,b)=>a.c.y-b.c.y)
 const by=new Map(sheets.map(s=>[s.c.hex,s])),land=u=>{const s=by.get(u.hex);return s?s.at+s.span*.72:40+u.steps*150+130}
 const struck=brief.units.filter(u=>u.chill||u.froze).map(u=>({...u,at:land(u),hit:land(u)+(u.froze?110:80)})),last=Math.max(300,...struck.map(u=>u.hit)),thaw=last+430
 const drift=Array.from({length:20},(_,i)=>{const r=random(seed+i*17),a=(i+r())/20*Math.PI*2;return {a,go:mix(85,175,r()),at:120+r()*190,span:mix(420,640,r()),size:mix(3.4,6.6,r()),lift:mix(12,38,r()),turn:r()*3}})
 const contacts=Object.fromEntries(struck.map(u=>[u.id,u.hit]))
 return {first:Math.min(...struck.map(u=>u.hit),last),contacts,still:last+70,length:thaw+560,paint(t,water,air){
  const snow=[]
  for(const s of sheets){
   const k=seg(t,s.at,s.at+s.span);if(k<=0)continue
   const melt=seg(t,thaw+s.melt,thaw+s.melt+400);if(melt>=1)continue
   if(melt>0){breakup(water,s.s,melt);continue}
   const reach=mix(-42,44,out(k)),front=add(s.c,s.dir,reach);lay(water,s.s,front,s.dir,k)
   // The living edge: needles reaching into open water, snow heaped behind them.
   if(k<1&&!s.own){const side=pt(-s.dir.y,s.dir.x);for(let i=-2;i<=2;i++){const w=1-Math.abs(i)*.24,o=add(front,side,i*14*w),len=(1-k)*22*w+7;water.poly([add(o,side,-5.5),add(o,s.dir,len),add(o,side,5.5)],{fill:i%2?FROST:WHITE,stroke:DEEP,width:1.4})}
    for(let i=-3;i<=3;i++){const o=add(add(front,side,i*10.5),s.dir,-8-Math.abs(i)*1.5);snow.push({x:o.x,y:o.y-4,r:mix(11.5,5,k)*(i%2?1:.74)})}}
  }
  water.mass(snow,{fill:EDGE},2.4);water.mass(snow.map(l=>({...l,y:l.y-1.6})),{fill:WHITE})
  for(const d of drift){const k=seg(t,d.at,d.at+d.span);if(k<=0||k>=1)continue;const p=pt(from.x+Math.cos(d.a+k*.35)*d.go*out(k),from.y+Math.sin(d.a+k*.35)*d.go*.8*out(k)-d.lift*Math.sin(Math.PI*k));flake(air,p,d.size,d.turn+k*2.4,Math.min(1,4*(1-k)))}
  for(const u of struck){grip(water,air,u,t-u.at-20,seed+hash(u.id),thaw-u.at-60);water.ripple(foot(u),t-u.hit,u.froze?1.5:1.1,WHITE)
   const flash=life(t-u.hit+20,30,30,130);if(u.froze&&flash>0){const f=foot(u);for(let i=0;i<8;i++){const a=i*Math.PI/4+.2,d=pt(Math.cos(a),Math.sin(a)*.5);water.poly([add(f,d,30),add(add(f,d,42),pt(-d.y,d.x),4),add(f,d,42+26*flash),add(add(f,d,42),pt(-d.y,d.x),-4)],{fill:WHITE,stroke:DEEP,width:1.5,alpha:flash})}}}
 }}
}

// A ridge of ice runs at the target, the cold around it cracks, then lets go.
export function shatter(brief){
 const seed=hash(brief.seed),u=brief.units.find(v=>v.main)||brief.units[0]||{...brief.to},a=foot(brief.from),b=foot(u),d=unit(a,b),len=gap(a,b),side=pt(-d.y,d.x),r=random(seed)
 const count=Math.max(3,Math.round((len-40)/19)),run=clamp(len*1.5,160,270),arrive=110+run,crack=arrive+20,hit=crack+95
 const ridge=Array.from({length:count},(_,i)=>{const k=(i+.8)/(count+.6),s=i%2?1:-1;return {p:add(add(a,d,k*len),side,s*mix(3,8,r())),k,h:mix(24,46,k)*mix(.85,1.15,r()),w:mix(6.5,10,k),lean:d.x*.22+s*.07}}).filter(s=>gap(s.p,b)>27)
 const bed=[1,-1].flatMap(s=>{const row=Array.from({length:7},(_,i)=>add(add(a,d,mix(20,len-22,i/6)),side,s*(mix(8,15,i/6)+(i%2?4.5:0))));return s>0?row:row.reverse()})
 const cold=(u.shattered||u.thawed)?1:.45,ice=sheet({...u,hex:u.hex||'x'},seed)
 const debris=Array.from({length:Math.round(mix(8,15,cold))},(_,i)=>{
  const q=random(seed+i*31),dir=(i+q()*.7)/Math.round(mix(8,15,cold))*Math.PI*2,o=add(chest(u),pt(Math.cos(dir)*15,Math.sin(dir)*17+6)),v=pt(Math.cos(dir)*mix(.12,.31,q()),-.15-q()*.22+Math.sin(dir)*.07),s=mix(7.5,16,q())*mix(.8,1,cold),w=mix(.42,.68,q())
  const floor=foot(u).y+Math.sin(dir)*24+8;return {o,v,s,w,spin:(q()-.5)*.02,turn:dir,land:landing(o,v,floor),shape:[pt(-1,.05),pt(-.15,-w),pt(1,-.1),pt(.1,w)]}
 })
 const cracks=Array.from({length:7},(_,i)=>{const q=random(seed+i*7),dir=i/7*Math.PI*2+q()*.4,e=pt(Math.cos(dir),Math.sin(dir)*1.25),c=chest(u);return [c,add(add(c,e,mix(9,13,q())),pt(-e.y,e.x),(q()-.5)*9),add(c,e,mix(23,32,q()))]})
 return {first:hit,contacts:u.id?{[u.id]:hit}:{},still:hit+110,length:hit+Math.max(960,...debris.map(p=>p.land+370)),paint(t,water,air){
  const front=seg(t,110,arrive),melt=seg(t,hit+300,hit+760),after=t-hit
  if(t>30&&melt<1){
   const cut=clipBehind(bed,add(a,d,mix(16,len-12,front)),d);if(cut.length>2&&front>0){water.poly(cut.map(p=>pt(p.x,p.y+4)),{fill:EDGE,alpha:.85*(1-melt)});water.poly(cut,{fill:ICE,stroke:WHITE,width:2,alpha:.96*(1-melt)})
    const seam=Array.from({length:9},(_,i)=>add(add(a,d,mix(18,len-20,i/8)),side,(i%2?1:-1)*3.4)).filter((_,i)=>i/8<=front);water.line(seam,{stroke:DEEP,width:2.6,alpha:1-melt})}
   const gather=life(t-20,110,arrive-40,200);if(gather>0)for(let i=0;i<6;i++){const g=i/6*Math.PI*2+.4,e=pt(Math.cos(g),Math.sin(g)*.42),o=add(a,e,25);water.poly([add(o,pt(-e.y,e.x*.5),5),add(o,e,14*gather),add(o,pt(-e.y,e.x*.5),-5)],{fill:WHITE,stroke:DEEP,width:1.5,alpha:gather})}
  }
  // Spikes break the surface in order; the one that matters is the last.
  for(const s of ridge){const up=spring(seg(front,s.k-.1,s.k+.14))*(1-inn(seg(t,hit+120+s.k*120,hit+420+s.k*120)));const near=s.k<.5?a:b;crystal(s.p.y>near.y?air:water,s.p,s.h,s.w,s.lean,up)}
  // Target: held for a beat, split, then gone.
  if(t>arrive-40&&after<0)lay(water,ice,add(u,d,mix(-42,44,out(seg(t,arrive-40,crack)))),d,seg(t,arrive-40,crack))
  if(after>=0&&after<560)breakup(water,ice,after/560)
  if(t>crack&&after<50){const pen=after<0?air:water;const k=outHard(seg(t,crack,crack+55));for(const c of cracks){const p=[c[0],lerp(c[0],c[1],k),lerp(c[0],c[2],k)];pen.line(p,{stroke:DEEP,width:6,alpha:.9});pen.line(p,{stroke:WHITE,width:3})}}
  if(after>=0&&after<260){const k=outHard(clamp(after/75)),fade=1-inn(seg(after,90,260)),c=chest(u),m=cold>.5?10:7;for(let i=0;i<m;i++){const g=(i+.3)/m*Math.PI*2,e=pt(Math.cos(g),Math.sin(g)*.85),l=(i%2?54:78)*k*mix(.75,1,cold);water.poly([add(c,e,8),add(add(c,e,l*.45),pt(-e.y,e.x),10*fade),add(c,e,l+8),add(add(c,e,l*.45),pt(-e.y,e.x),-10*fade)],{fill:i%2?FROST:WHITE,stroke:DEEP,width:1.8,alpha:Math.min(1,fade*1.5)})}}
  if(after>=0)for(const p of debris){
   const k=Math.min(after,p.land),c=toss(p.o,p.v,k);if(after<p.land){const q=put(p.shape,c,p.turn+p.spin*k,p.s),from=chest(u),pen=Math.abs(c.x-from.x)<34&&c.y>from.y-52&&c.y<foot(u).y+4?water:air;pen.poly(q,{fill:DEEP,stroke:DEEP,width:3});pen.poly([q[0],q[1],q[2]],{fill:WHITE});pen.poly([q[0],q[2],q[3]],{fill:FROST})}
   else{const s=after-p.land;if(p.s>11)water.ripple(c,s,.5,WHITE,360);if(s<300){const q=put(p.shape,c,p.turn,p.s*.8*(1-s/300),.45);water.poly(q,{fill:ICE,stroke:EDGE,width:1.4,alpha:1-s/300})}}
  }
  water.ripple(foot(u),after,1.7,WHITE,620)
 }}
}
