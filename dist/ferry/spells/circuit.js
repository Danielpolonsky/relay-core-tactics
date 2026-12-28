// The Circuit. Power follows the board's own hex lines, arrives exactly, then jumps.
import {INK,CREAM,AMBER,GOLD,SHIELD,pt,add,lerp,unit,gap,hexAt,poly,brush,slice,along,seg,out,outHard,inn,spring,life,mix,clamp,random,hash,foot,chest,toss} from './kit.js'

// ---- Routing along hex edges --------------------------------------------------------
const id=p=>Math.round(p.x)+','+Math.round(p.y)
function lattice(cells){
 const nodes=new Map()
 for(const c of cells){const h=hexAt(c);h.forEach((p,i)=>{for(const q of [h[(i+1)%6],h[(i+5)%6]]){const k=id(p);if(!nodes.has(k))nodes.set(k,{p,next:new Map()});nodes.get(k).next.set(id(q),q)}})}
 return nodes
}
// Shortest path over the edges, keeping close to the straight line.
export function trace(cells,a,b){
 const nodes=lattice(cells),goal=new Set(hexAt(b).map(id)),best=new Map(),from=new Map(),open=[],line=unit(a,b)
 const off=p=>Math.abs((p.x-a.x)*line.y-(p.y-a.y)*line.x)
 for(const p of hexAt(a))if(nodes.has(id(p))){const c=gap(p,b)*.02;best.set(id(p),c);open.push([c,id(p)])}
 while(open.length){
  open.sort((x,y)=>x[0]-y[0]);const [cost,k]=open.shift();if(cost>best.get(k))continue
  if(goal.has(k)){const path=[];for(let v=k;v;v=from.get(v))path.unshift(nodes.get(v).p);return path}
  for(const [q,p] of nodes.get(k).next){const c=cost+gap(nodes.get(k).p,p)+off(p)*.35;if(c<(best.get(q)??1e9)){best.set(q,c);from.set(q,k);open.push([c,q])}}
 }
 return [a,b]
}
// Both ways round a hex from one corner, so a loop closes on the far side.
export function loop(c,corner){const h=hexAt(c),i=Math.max(0,h.findIndex(p=>id(p)===id(corner)));return [1,-1].map(s=>[0,1,2,3].map(k=>h[(i+s*k+6)%6]))}
export function wire(pen,p,{live=1,width=4.4}={}){
 if(p.length<2)return
 pen.line(p,{stroke:INK,width:width+4,alpha:.78*live});pen.line(p,{stroke:GOLD,width:width+.6,alpha:live});pen.line(p,{stroke:'#fff0b8',width:width*.42,alpha:live})
}
export function pad(pen,p,k,s=5.4){if(k<=0)return;const r=s*k;pen.poly([pt(p.x,p.y-r),pt(p.x+r,p.y),pt(p.x,p.y+r),pt(p.x-r,p.y)],{fill:CREAM,stroke:INK,width:1.8})}
export function head(pen,p){pad(pen,p,1,11);pad(pen,p,1,5)}

// ---- Lightning ---------------------------------------------------------------------
// Cut-paper lightning: straight edges, one clear direction, never a glow.
function bolt(a,b,seed,bends){
 const r=random(seed),d=unit(a,b),len=gap(a,b),count=bends||Math.max(3,Math.round(len/26)),side=r()<.5?1:-1,p=[a]
 for(let i=1;i<count;i++){const k=(i+(r()-.5)*.35)/count,w=(i%2?1:-1)*side*mix(7,13,r())*Math.min(1,len/90);p.push(pt(mix(a.x,b.x,k)-d.y*w,mix(a.y,b.y,k)+d.x*w))}
 p.push(b);return p
}
// Width jumps at every bend, so each stroke is a blade rather than a pipe.
export function strike(pen,p,w,alpha=1){
 const last=p.length-1,m=[0];for(let i=1;i<=last;i++)m.push(m[i-1]+gap(p[i-1],p[i]))
 const wide=(k,scale,more)=>{const d=k*m[last];let i=1;while(i<last&&m[i]<d-.01)i++;const near=Math.abs(m[i]-d)<.02?i:i-1;return (near===0||near===last?.34:near%2?1.34:.82)*w*scale+more}
 pen.shape(brush(p,k=>wide(k,1,6.5),false),{fill:INK,alpha});pen.shape(brush(p,k=>wide(k,1,0),false),{fill:AMBER,alpha});pen.shape(brush(p,k=>wide(k,.46,0),false),{fill:'#fffdf0',alpha})
}
// The bolt re-forms on twos: the same line, a new crackle.
export function crackle(pen,a,b,t,span,w,seed){
 if(t<0||t>=span)return
 const beat=Math.floor(t/46),grow=outHard(clamp(t/46)),fade=t>span-60?(span-t)/60:1
 strike(pen,slice(bolt(a,b,seed+beat*7),0,mix(.55,1,grow)),w*(beat%2?.72:1)*mix(.55,1,fade))
}
const SPIKE=[pt(0,-1),pt(1,0),pt(0,1),pt(-.1,0)]
export function sparks(pen,c,t,size,seed,count=8){
 if(t<0||t>=230)return
 const r=random(seed),k=outHard(clamp(t/70)),fade=1-inn(seg(t,90,230))
 for(let i=0;i<count;i++){const a=(i+r()*.5)/count*Math.PI*2,len=size*mix(.72,1.2,r()),d=pt(Math.cos(a),Math.sin(a)*.82),o=add(c,d,size*.3*k+t*.05),tip=add(c,d,(size*.3+len)*k+t*.05),w=5.4*fade
  pen.poly([o,add(lerp(o,tip,.35),pt(-d.y,d.x),w),tip,add(lerp(o,tip,.35),pt(-d.y,d.x),-w)],{fill:i%2?AMBER:CREAM,stroke:INK,width:1.7,alpha:Math.min(1,fade*1.6)})}
}
export function chips(pen,c,t,seed,count=5){
 if(t<0)return;const r=random(seed)
 for(let i=0;i<count;i++){const v=pt((r()-.5)*.34,-.16-r()*.16),k=seg(t,0,380+r()*120);if(k>=1)continue;const p=toss(c,v,t,.0009);pad(pen,p,1-k*.8,4.2)}
}
const DIRECTIONS={cast:170,edge:34}

// One bolt to the chosen enemy, then a shorter jump to everyone else it reached.
export function arcNetwork(brief){
 const chosen=brief.units.find(u=>u.main)||brief.units[0]||{...brief.to,id:null},others=brief.units.filter(u=>u!==chosen&&(u.damage!=null||u.marked)),seed=hash(brief.seed)
 const way=trace(brief.board,brief.from,chosen),run=clamp((way.length-1)*DIRECTIONS.edge,120,250),arrive=130+run,hit=arrive+85,jump=hit+115
 const start=loop(brief.from,way[0]),end=loop(chosen,way.at(-1)),contacts=Object.fromEntries([[chosen.id,hit],...others.map(o=>[o.id,jump])].filter(v=>v[0]))
 const hop=others.map(o=>({o,loop:loop(o,hexAt(o).reduce((a,b)=>gap(a,chosen)<gap(b,chosen)?a:b))}))
 const hand=pt(brief.from.x+(chosen.x<brief.from.x?-16:16),brief.from.y-34)
 return {first:hit,contacts,still:jump+40,length:jump+720,paint(t,water,air){
  const cool=1-inn(seg(t,jump+240,jump+560)),drain=inn(seg(t,jump+180,jump+620))
  // Terrain: the circuit is laid, then holds while current is in it.
  if(cool>0){
   for(const p of start)wire(water,slice(p,drain,out(seg(t,0,150))),{live:cool})
   wire(water,slice(way,drain,seg(t,120,arrive)),{live:cool,width:5})
   if(t>arrive-10){const lit=1-seg(t,hit,hit+260);water.poly(hexAt(chosen,.95),{fill:AMBER,alpha:.62*lit*seg(t,arrive,hit)});for(const p of end)wire(water,slice(p,drain,out(seg(t,arrive-10,hit-10))),{live:cool,width:5})}
   for(const {o,loop:l} of hop){water.poly(hexAt(o,.95),{fill:AMBER,alpha:.5*(t<jump?0:1-seg(t,jump,jump+240))});for(const p of l)wire(water,slice(p,drain,out(seg(t,jump-50,jump+60))),{live:cool,width:3.8})}
   way.forEach((p,i)=>{const at=130+run*i/Math.max(1,way.length-1);pad(water,p,spring(seg(t,at,at+60))*cool)})
  }
  if(t>120&&t<arrive)head(water,along(way,seg(t,120,arrive)))
  // Charge gathers in the hand while the line is drawn.
  if(t>60&&t<hit)crackle(air,add(hand,pt(-9,7)),add(hand,pt(9,-9)),(t-60)%138,138,5,seed+Math.floor(t/138))
  // Impact: the burst opens behind the target, so the figure stays readable.
  const at=chest(chosen);sparks(water,at,t-hit,34,seed,9);water.ripple(foot(chosen),t-hit-30,1.25,AMBER)
  crackle(air,hand,at,t-hit+46,300,15,seed)
  chips(air,at,t-hit,seed+3,6)
  hop.forEach(({o},i)=>{const c=chest(o);crackle(air,at,c,t-jump+46,215,9.5,seed+31*(i+1));sparks(water,c,t-jump,22,seed+i,7);water.ripple(foot(o),t-jump-20,.95,AMBER);chips(air,c,t-jump,seed+9+i,3)})
 }}
}

// Lines run out to each ally; walls come up out of the hex, one tier per shield.
export function shieldGrid(brief){
 const allies=brief.units.filter(u=>u.shield).map(u=>{
  const own=u.id===brief.from.id,way=own?null:trace(brief.board,brief.from,u),run=own?0:clamp((way.length-1)*DIRECTIONS.edge*1.15,90,260),reach=140+run
  return {...u,own,way,reach,ring:loop(u,way?way.at(-1):hexAt(u)[3]),rise:reach+90,tiers:clamp(u.shield,1,4)}
 })
 const lock=a=>a.rise+80*a.tiers+90,last=Math.max(200,...allies.map(lock)),contacts=Object.fromEntries(allies.map(a=>[a.id,lock(a)]))
 const start=loop(brief.from,hexAt(brief.from)[3]),farthest=Math.max(1,...brief.cells.map(c=>c.steps))
 const corners=[...new Map(brief.cells.flatMap(c=>hexAt(c).map(p=>[id(p),{p,steps:gap(p,brief.from)/76}]))).values()]
 // One live hoop per point of shield. Gaps between them keep the unit in view.
 const hoops=(pen,a,t,front)=>{
  const shut=outHard(seg(t,lock(a)-55,lock(a))),leave=front?110:190,gone=inn(seg(t,lock(a)+leave,lock(a)+leave+260)),h=hexAt(a,mix(.92,.72,shut)),corners=(front?[2,3,4]:[4,5,0,1,2]).map(i=>h[i])
  if(gone>=1)return
  const flash=life(t-lock(a)+30,30,60,170),level=tier=>(14+tier*24)*spring(seg(t,a.rise+tier*80,a.rise+tier*80+120))*(1-gone)
  for(let tier=0;tier<a.tiers;tier++){
   const l=level(tier);if(l<1)continue
   // The front half stays a thin wire so it never hides the crew it guards.
   const wire=corners.map(p=>pt(p.x,p.y-l)),wide=front?2.6:4.4
   pen.line(wire,{stroke:INK,width:wide+3.4});pen.line(wire,{stroke:flash>.05?CREAM:SHIELD,width:wide+1.6*flash})
   if(!front)for(const p of [corners[1],corners[3]]){pen.line([p,pt(p.x,p.y-l)],{stroke:INK,width:4.6});pen.line([p,pt(p.x,p.y-l)],{stroke:AMBER,width:2})}
  }
 }
 return {first:Math.min(...allies.map(lock),last),contacts,still:last+20,length:last+640,paint(t,water,air){
  const cool=1-inn(seg(t,last+120,last+440)),drain=inn(seg(t,last+60,last+480))
  // The whole area answers first: a pulse of contact points, no wider than the rule.
  for(const {p,steps} of corners){const at=60+steps*95,k=life(t-at,70,90,170);if(k>0)pad(water,p,k,4.6)}
  if(cool>0){
   for(const p of start)wire(water,slice(p,drain,out(seg(t,0,150))),{live:cool})
   for(const a of allies){
    if(a.way)wire(water,slice(a.way,drain,seg(t,130,a.reach)),{live:cool})
    if(t>a.reach-10)for(const p of a.ring)wire(water,slice(p,drain,out(seg(t,a.reach-10,a.rise))),{live:cool,width:5})
    const lit=life(t-lock(a)+20,30,60,260);water.poly(hexAt(a,.84),{fill:'#bfeef2',alpha:.62*lit})
   }
   for(const a of allies)if(a.way&&t>130&&t<a.reach)head(water,along(a.way,seg(t,130,a.reach)))
  }
  for(const a of allies){hoops(water,a,t,false);hoops(air,a,t,true);water.ripple(foot(a),t-lock(a),1.3,'#cdf1f6')}
 }}
}
