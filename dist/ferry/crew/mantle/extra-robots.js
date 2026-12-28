// New Circuit crew, Mantle board art. Self-contained: no imports, no DOM.
// paint(id, front, red) -> {layerName: svgFragment} on the base rig named in motion[id].base, or null.

// ---- Pigment ---------------------------------------------------------------
// edge: ink for needle-thin tips, kept at full width.
const BASE={ink:'#102b35',edge:'#102b36',night:'#0a1f28',navy:'#234d5e',steel:'#42707f',berg:'#7ba9b0',ice:'#bfe3de',snow:'#e8f7ef',ivory:'#ead8b6',bone:'#f8ecd0',tan:'#bd9c70',gold:'#cf9f55',lit:'#efcd88',bronze:'#8d6033',eye:'#e6fff4',ember:'#ffd27a',cross:'#b0432c'}
const TEAL={...BASE,c:'#216467',l:'#438984',d:'#123e46',h:'#69a69c'}
const RED={...BASE,c:'#b0432c',l:'#d36747',d:'#76272a',h:'#e58c67'}

// ---- Brush -----------------------------------------------------------------
const r1=v=>Math.round(v*10)/10
function rng(d){let a=2166136261;for(let i=0;i<d.length;i++)a=Math.imul(a^d.charCodeAt(i),16777619);return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
// Reads absolute M L Q Z only.
function trace(d,step=1.5){
 const t=d.match(/[MLQZ]|-?\d*\.?\d+/g),rings=[];let i=0,cmd='',ring,x=0,y=0
 const n=()=>+t[i++]
 while(i<t.length){
  if(/[MLQZ]/.test(t[i]))cmd=t[i++]
  if(cmd==='Z'){const [a,b]=ring[0],L=Math.hypot(a-x,b-y),m=Math.max(1,Math.round(L/step));for(let j=1;j<m;j++)ring.push([x+(a-x)*j/m,y+(b-y)*j/m,1]);continue}
  if(cmd==='M'){x=n();y=n();ring=[[x,y,0]];rings.push(ring);cmd='L';continue}
  let cx,cy;if(cmd==='Q'){cx=n();cy=n()}
  const a=n(),b=n();if(cmd==='L'){cx=(x+a)/2;cy=(y+b)/2}
  const L=Math.hypot(cx-x,cy-y)+Math.hypot(a-cx,b-cy),m=Math.max(1,Math.round(L/step))
  for(let j=1;j<=m;j++){const u=j/m,v=1-u;ring.push([v*v*x+2*u*v*cx+u*u*a,v*v*y+2*u*v*cy+u*u*b,j<m?1:0])}
  x=a;y=b
 }
 return rings
}
const inside=(R,x,y)=>{let c=false;for(let i=0,j=R.length-1;i<R.length;j=i++){const [a,b]=R[i],[e,f]=R[j];if(b>y!==f>y&&x<(e-a)*(y-b)/(f-b)+a)c=!c}return c}
const tag=(fill,d,o)=>`<path fill="${fill}"${o?` fill-opacity="${o}"`:''} d="${d}"/>`
// Ink silhouettes thin out on the lit upper-left side, so light has a direction.
function lit(R){
 let area=0;R.forEach(([x,y],i)=>{const q=R[(i+1)%R.length];area+=x*q[1]-q[0]*y});if(Math.abs(area)<240)return R
 const s=Math.sign(area);return R.map(([x,y,k],i)=>{const a=R[(i+R.length-1)%R.length],b=R[(i+1)%R.length],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,m=Math.hypot(x-a[0],y-a[1])+Math.hypot(b[0]-x,b[1]-y),u=l<m*.6?0:Math.max(0,(-dy+dx)/l*.71*s)*.95;return [x+u*.71,y+u*.71,k]})
}
// One plane of paint: wobbling edge, then n broken bristle strokes kept inside it.
function p(fill,d,n=0){
 const r=rng(d+fill),rings=fill===BASE.ink?trace(d).map(lit):trace(d);let out='';n=Math.round(n*1.6)
 for(const R of rings){let o=0
  out+='M'+R.map(([x,y,soft])=>{if(!soft)return r1(x)+' '+r1(y);o=o*.45+(r()-.5)*.36;return r1(x+o)+' '+r1(y+o)}).join(' ')+'Z'}
 let s=tag(fill,out)
 if(n){const R=rings[0],X=R.map(q=>q[0]),Y=R.map(q=>q[1]),x0=Math.min(...X),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y);let lit='',dim='',got=0
  for(let k=0;k<n*14&&got<n;k++){
   const x=x0+r()*(x1-x0),y=y0+r()*(y1-y0),L=2+r()*5,a=-1.02+(r()-.5)*.4,dx=Math.cos(a)*L,dy=Math.sin(a)*L,w=.16+r()*.34
   if(!inside(R,x,y)||!inside(R,x+dx,y+dy)||!inside(R,x+dx/2,y+dy/2))continue
   const q=`M${r1(x)} ${r1(y)}L${r1(x+dx*.5+w)} ${r1(y+dy*.5+w*.6)} ${r1(x+dx)} ${r1(y+dy)} ${r1(x+dx*.4-w)} ${r1(y+dy*.4-w*.6)}Z`
   if(got++%5<3)lit+=q;else dim+=q}
  if(lit)s+=tag('#fff1d2',lit,.17);if(dim)s+=tag('#061c26',dim,.22)}
 return s
}
// Dry bristles dragged off an edge (x0,y0)-(x1,y1) along (bx,by).
function dry(fill,x0,y0,x1,y1,bx,by,n=5){
 const r=rng([x0,y0,bx,by].join()),dx=x1-x0,dy=y1-y0;let d=''
 for(let i=0;i<n;i++){const t=(i+.2+r()*.6)/n,w=(.3+r()*.3)/n,k=.35+r()*.65;d+=`M${r1(x0+dx*(t-w))} ${r1(y0+dy*(t-w))}L${r1(x0+dx*(t+w))} ${r1(y0+dy*(t+w))} ${r1(x0+dx*t+bx*k)} ${r1(y0+dy*t+by*k)}Z`}
 return tag(fill,d)
}
// A tapering ribbon along an open path: shafts, horns, hooks, coils, straps.
function rib(fill,d,w0,w1=w0,n=0){
 const R=trace(d,2)[0],m=R.length-1,A=[],B=[]
 R.forEach(([x,y],i)=>{const a=R[Math.max(0,i-1)],b=R[Math.min(m,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,w=(w0+(w1-w0)*i/m)/2;A.push([r1(x-dy/l*w),r1(y+dx/l*w)]);B.unshift([r1(x+dy/l*w),r1(y-dx/l*w)])})
 return p(fill,'M'+[...A,...B].map(q=>q.join(' ')).join('L')+'Z',n)
}
const oval=(x,y,rx,ry=rx,n=14,t=.2)=>'M'+Array.from({length:n},(_,i)=>{const a=t+i/n*Math.PI*2;return r1(x+Math.cos(a)*rx)+' '+r1(y+Math.sin(a)*ry)}).join('L')+'Z'
const disc=(fill,x,y,rx,ry=rx,n=0)=>p(fill,oval(x,y,rx,ry,rx>6?18:12),n)
// Mirror a path around x=c.
const flip=(d,c=50)=>{let odd=0;return d.replace(/[MLQZ]|-?\d*\.?\d+/g,v=>/[MLQZ]/.test(v)?v:odd++%2?v:String(r1(2*c-v)))}
const eyes=(c,x,y,w=6,h=3,gap=3,tone=c.eye)=>p(tone,`M${x-gap} ${y+h*.5}L${x-gap-w} ${y-h*.7} ${x-gap-w+.8} ${y+h*.55} ${x-gap-1} ${y+h}Z`)+p(tone,`M${x+gap} ${y+h*.5}L${x+gap+w} ${y-h*.7} ${x+gap+w-.8} ${y+h*.55} ${x+gap+1} ${y+h}Z`)

// ---- Limbs -----------------------------------------------------------------
// Hips (45,66)/(57,66), soles y=97/93.5: the walk cycle plants these exactly.
function leg(c,near,front,kind='band',w=9){
 const x=near?43:59,b=near?97:93.5,s=near?-1:1,h=w/2,X=v=>x+v*s
 const toe=front?4.2:1.2,dark=near?c.ink:'#0d2530'
 let a=p(dark,`M${x-h} 60L${x+h} 60 ${x+h-.4} ${b-14} ${x+h-1} ${b-7} ${x-h+1} ${b-7} ${x-h+.2} ${b-14}Z`,4)
 a+=p(c.navy,`M${x-h+1} 66L${x-.6} 65 ${x-1.6} ${b-13} ${x-h+1.2} ${b-12}Z`)
 const boot=(k=0)=>p(dark,`M${X(-h+.2)} ${b-13}L${X(h+k)} ${b-13} ${X(h+k)} ${b-6} ${X(h+toe+k)} ${b-2.4} ${X(h+toe+k)} ${b} ${X(-h-.6-k*.5)} ${b} ${X(-h)} ${b-6}Z`,3)+(front?p(c.navy,`M${X(h-2.6)} ${b-10}L${X(h+k-.4)} ${b-6} ${X(h+toe+k-1)} ${b-2.2} ${X(h-1.5)} ${b-2.6}Z`):p(c.navy,`M${x-h+1.2} ${b-11}L${x-1} ${b-11} ${x-1.6} ${b-3} ${x-h+.8} ${b-3}Z`))
 if(kind==='band')a+=boot()+p(c.ivory,`M${x-h-1.2} ${b-16}L${x+h+1} ${b-16.6} ${x+h+.8} ${b-12} ${x-h-.8} ${b-11.4}Z`,3)+p(c.tan,`M${x+h-2.4} ${b-16.4}L${x+h+1} ${b-16.6} ${x+h+.8} ${b-12} ${x+h-2} ${b-11.8}Z`)
 if(kind==='greave')a+=boot()+p(c.d,`M${x-h-.8} ${b-18}L${x} ${b-23} ${x+h+.8} ${b-18} ${x+h-.6} ${b-5} ${x} ${b-2.6} ${x-h+.6} ${b-5}Z`)+p(front?c.l:c.c,`M${x-h-.2} ${b-17.6}L${x} ${b-22} ${x-.3} ${b-3.6} ${x-h+1.2} ${b-5.4}Z`,3)+p(c.ivory,`M${x-h-.8} ${b-18}L${x} ${b-23} ${x+h+.8} ${b-18} ${x+h} ${b-16} ${x} ${b-20.6} ${x-h} ${b-16}Z`)
 if(kind==='wrap')a+=boot()+[17,13.4,9.8].map((q,i)=>p(i%2?c.tan:c.ivory,`M${x-h} ${b-q}L${x+h} ${b-q-1.4} ${x+h-.2} ${b-q+.8} ${x-h+.2} ${b-q+2.2}Z`)).join('')
 if(kind==='plate')a+=boot(1.2)+p(c.steel,`M${x-h-1.4} ${b-17}L${x+h+1.4} ${b-17} ${x+h+1} ${b-6} ${x-h-1} ${b-6}Z`,4)+p(c.berg,`M${x-h-1} ${b-16.6}L${x-.8} ${b-16.6} ${x-2} ${b-6.4} ${x-h-.6} ${b-6.4}Z`)+p(c.gold,`M${x-h-2} ${b-18.6}L${x+h+2} ${b-18.6} ${x+h+1.6} ${b-15.6} ${x-h-1.6} ${b-15.6}Z`)
 if(kind==='pants')a+=p(c.d,`M${x-h-.6} 60L${x+h+.6} 60 ${x+h+1.4} ${b-19} ${x+h-1} ${b-11} ${x-h+1} ${b-11} ${x-h-1.4} ${b-19}Z`,4)+p(c.c,`M${x-h} 62L${x} 62 ${x-1} ${b-12} ${x-h+1.6} ${b-12} ${x-h-.8} ${b-19}Z`)+boot()+p(c.gold,`M${x-h} ${b-13}L${x+h} ${b-13.4} ${x+h-.2} ${b-10.8} ${x-h+.2} ${b-10.4}Z`)
 return a
}
// Weapon arm: shoulder (65,40), fist closed on the grip at (76,56).
const FIST='M70.6 52.4L76 49.8 81.6 52.6 82.6 58.6 78.4 62.4 72 61.4 69.8 57Z'
function arm(c,kind='cloth',cuff=c.ivory){
 let a=p(c.ink,'M59 35Q67 30.5 74 35.5Q81.5 41 84 49L82.6 57 71 58 69.4 51 64 48 58 46Z',6)+p(c.navy,'M63 36Q69 33.6 73.6 38L79.4 45 76.6 49 70 45 64 43Z')+dry(c.navy,70,45,76.6,49,1.5,5,4)
 a+=p(cuff,'M68.6 49.4L82 45 84.6 50.4 70.8 55.2Z',2)+p(c.tan,'M78 46.4L82 45 84.6 50.4 80.4 51.9Z')+p(c.ink,FIST)+p(c.navy,'M71.6 53.4L76 51.4 78 54.4 74 58.4 71.4 57Z')
 if(kind==='cap')a+=p(c.d,'M57 34L66 29.6 75 32.6 79.6 41 74.6 45.4 66 44 58 46Z')+p(c.l,'M58 34.4L66 30.6 72 33 67 38.6 59 41Z',3)+p(c.c,'M72 33L78.4 41 74.4 44 67 38.6Z')+p(c.gold,'M57.6 44L66 42 74.4 43.6 79.6 40.4 79.4 43 74.8 46.6 66 45 58 47Z')
 if(kind==='spike')a+=p(c.d,'M57 35L66 31 86 25.6 79.6 37 76 44.6 66 43 58 45Z')+p(c.l,'M59 35.6L67 32 84 27 70 37.4 59 41.4Z',3)+p(c.ivory,'M86 25.6L79.6 37 76 44.6 73.6 43.6 77 35.6Z')
 if(kind==='slab')a+=p(c.d,'M56 31L62 26.6 80 28 85 34 84 46 73 47.6 58 46Z')+p(c.c,'M58 32L63 28 79 29.4 82.6 34 72 37 58 37Z',4)+p(c.l,'M58 32L63 28 73 28.8 68 34.4 58 36.6Z')+p(c.ivory,'M57 42.6L72.6 43.4 84.4 41.6 84 46 73 47.6 58 46.4Z')
 if(kind==='puff')a+=p(c.d,'M58 34Q69 27.6 77 35Q83 43 78 49.6L68.6 50 61 47Z')+p(c.c,'M59 34.6Q68 29.4 75 35Q78 41 73 47L68 48 61 45Z',4)+p(c.l,'M60 35Q67 31 71 34.4L66 45.4 61 43Z')
 return a
}
// Free arm: shoulder (36,41), hand near (23,62).
function off(c,kind='fist',cuff=c.ivory,pad=''){
 const sleeve=p(c.ink,'M41 34Q31 31.6 25.4 39Q18.6 47 16.8 57L28.8 60Q33 52 42 48Z',5)+p(c.navy,'M38 36Q31 34.6 27 40.6L20.6 54.6 24 55.6 32 44Z')+dry(c.navy,24,55.6,32,44,4,2.4,5)
 const band=p(cuff,'M16.4 52.6L29.6 56 28.4 61 15 58Z',2)+p(c.tan,'M16.4 52.6L20 53.6 18.6 58.8 15 58Z')
 const hand={
  fist:p(c.ink,'M15.4 58.4L27.6 60.6 28.8 66.6 25 70.6 17.8 70 14.6 65Z')+p(c.navy,'M17 60.6L21.4 61.4 20 68.6 17.4 67.8 16 64.6Z'),
  open:p(c.ink,'M16 58L27.4 60.4 27 66 29.4 71.6 26.4 71 24.4 68 24.6 75 21.8 74.6 21 69 18.6 73.6 16.4 72.4 18 67 13 69.4 11.6 67.2 15.6 63Z')+p(c.navy,'M17.4 60L21.6 61 20 66 17.4 65.6Z'),
  point:p(c.ink,'M15.4 58L27.6 60.6 27.6 67.6 21 70.6 11 72.6 9.4 70.8 9.8 68 16.4 65.4 14.6 63Z')+p(c.navy,'M17 60L22 61.2 20 66 16.8 65Z'),
  plate:p(c.steel,'M14 56L29.6 59.4 29.8 68.6 24.8 72.6 15.6 71.6 12.4 65.4Z',3)+p(c.berg,'M15 57.6L20.6 58.8 18.4 70 15.4 69.4 13.6 65Z')+p(c.ink,'M15.6 71.6L24.8 72.6 29.8 68.6 24 69.2 16.6 68Z')
 }[kind]
 return sleeve+hand+band+pad
}
const padL=(c,kind)=>kind==='slab'?p(c.d,'M44 31L38 26.6 20 28.6 14.6 35 16 47 28 48 43 46Z')+p(c.l,'M42 31.6L37 28 21 30 16.6 35.4 28 38 42 37Z',4)+p(c.ivory,'M43 42.6L28 44 15.6 42.6 16 47 28 48.4 43 46.6Z')
 :kind==='spike'?p(c.d,'M43 35L34 31 14 25.6 20.4 37 24 45 34 43.4 42 45Z')+p(c.l,'M41 35.6L33 32 16 27 27 38 41 41Z',3)+p(c.ivory,'M14 25.6L20.4 37 24 45 26.6 43.8 23 35.4Z')
 :kind==='puff'?p(c.d,'M42 34Q31 27.6 23 35Q17 43 20 50.6L31 51.6 40 47Z')+p(c.l,'M41 34.6Q32 29.4 25 35.6Q20 42 21.6 49L28 49.6 33 40 41 39Z',4)
 :p(c.d,'M43 34L34 29.6 25 32.6 20 41 25 45.6 34 44 42 46Z')+p(c.l,'M42 34.4L34 30.6 26 33.4 21.4 40.6 33 40 41 41Z',3)+p(c.gold,'M42.4 44L34 42 25.4 43.8 20.2 40.4 20.4 43 25 46.8 34 45.2 42 47Z')
// Two gauntlet fingers over a shaft at the grip.
const grip=c=>p(c.ink,'M70 52.8Q76 49 82.4 53L82.8 59.6Q77 63.6 70.8 60.6Z')+p(c.navy,'M71.4 53.8L76 51.6 78.6 53 77.4 55.6 71.8 56.6Z')+p(c.steel,'M71.8 57.6L78 56.8 78 58.6 72.4 59.6Z')
const shaft=(c,top,bot=88,w=3)=>rib(c.ink,`M74.4 ${top}L77.4 ${bot}`,w+1.6)+rib(c.bronze,`M74.2 ${top+1}L77 ${bot-1}`,w-.6)+p(c.gold,`M75.2 ${bot-4}L79.4 ${bot-4.4} 78.4 ${bot+3} 77 ${bot+3}Z`)
// Torso block: shoulders sh, waist wa, hip hp, hem y.
const trunk=(c,sh=17,wa=12,hp=14,hem=74)=>p(c.ink,`M${50-sh} 39Q50 31 ${50+sh} 39L${50+wa} 58 ${50+hp} ${hem} ${50-hp} ${hem+1} ${50-wa} 58Z`,10)+p(c.navy,`M${50-sh+2} 41L44 38 41 56 ${50-hp+3} ${hem-2} ${50-hp+1} ${hem-2} ${50-wa+1.4} 57Z`)
const belt=(c,w=13,y=61,buckle=c.gold)=>p(c.ivory,`M${50-w} ${y-1}Q50 ${y+3} ${50+w} ${y-1.4}L${50+w+.6} ${y+3.4}Q50 ${y+7.6} ${50-w-.6} ${y+4}Z`,4)+p(c.tan,`M${50+w-6} ${y+.2}L${50+w} ${y-1.4} ${50+w+.6} ${y+3.4} ${50+w-5} ${y+5}Z`)+p(buckle,`M46 ${y}L54 ${y} 53.4 ${y+7} 46.6 ${y+7}Z`)

const crew={},motion={}
crew.tappet=(f,c)=>{ // Courier piston: twin poppet valves for antlers, a ram for an arm, satchel on the hip.
 const valve=(x,y,b)=>rib(c.ink,`M${x} ${y}L${x+2} ${b}`,5)+rib(c.berg,`M${x} ${y}L${x+2} ${b}`,2.6)+[0,1,2,3].map(i=>rib(i%2?c.lit:c.gold,`M${x-3.6} ${y+7.4+i*3.4}L${x+5} ${y+5.6+i*3.4}`,1.9)).join('')+p(c.ink,`M${x-10} ${y-3.6}L${x+10} ${y-4.6} ${x+9} ${y+1.6} ${x+3} ${y+4.6} ${x-3} ${y+4.8} ${x-9} ${y+2.2}Z`)+p(c.ivory,`M${x-8.6} ${y-2.4}L${x+8.6} ${y-3.2} ${x+7.4} ${y+.6} ${x-7.6} ${y+1.2}Z`,2)+p(c.tan,`M${x+3} ${y-3}L${x+8.6} ${y-3.2} ${x+7.4} ${y+.6} ${x+2.4} ${y+.8}Z`)
 return{
 legF:leg(c,0,f,'greave',7.6),legN:leg(c,1,f,'greave',7.6),
 body:trunk(c,14,9,11,72)+p(c.c,'M39 41L61 41 57 57 60 70 50 74 40 70 43 57Z',7)+p(c.l,'M40 42L48 42 47 72 41 69 44 57Z')+(f?[46,50.4,54.8].map(y=>p(c.night,`M43 ${y}L58 ${y} 57.4 ${y+2} 43.6 ${y+2}Z`)).join(''):'')+belt(c,10,60)
  +(f?p(c.ink,'M24 60L44 63 43 80 23 77Z')+p(c.bronze,'M25.6 62L42.4 64.6 41.4 78 24.8 75.4Z',5)+p(c.tan,'M25.6 62L42.4 64.6 41.6 71 33 74 25 68Z',4)+disc(c.lit,33,71,1.9):''),
 cape:f?p(c.d,'M42 37L30 39 16 34 21 42 7 45 20 50 34 49 43 45Z')+p(c.l,'M41 38L30 40.6 19 37 24 42.6 12 45 22 47.6 34 46.6Z',4)+p(c.ivory,'M7 45L20 50 24 49.6 15 45Z')
  :p(c.d,'M35 36L65 36 68 54 58 62 54 72 46 60 34 66 22 74 26 60 14 58 30 48Z')+p(c.c,'M36 37.6L63 37.6 65.6 53 56 60 53.4 66 46 57 33 63 25.6 69 28.6 58 20 56.4 32 48.6Z',9)+p(c.l,'M37 39L48 39 40 55 30 61 32 55 26 54.4 34 49Z')+p(c.ivory,'M22 74L26 60 14 58 17 56.2 28.8 57.6 26 68.4Z'),
 off:off(c,'point',c.gold,padL(c,'cap')),arm:arm(c,'cap',c.gold),
 collar:p(c.ink,'M34 37Q50 31 66 37L62 46 50 50 38 46Z')+p(c.steel,'M35.4 37.6L50 41 64.6 37.6 61 44.4 50 47.8 39 44.4Z',3)+p(c.berg,'M35.4 37.6L50 41 50 47.8 39 44.4Z')+(f?'':p(c.ink,'M38 48L62 45 65 64 41 68Z')+p(c.bronze,'M39.8 49.6L60.6 47 63 62.4 42.4 65.8Z',5)+p(c.tan,'M39.8 49.6L60.6 47 61.6 54 52 60 41 57Z',4)+disc(c.lit,51.6,57.4,2)),
 head:p(c.ink,'M35.6 15Q50 9 64.4 15L65 40 58 46 42 46 35 40Z')+p(c.steel,'M37 17L63 17 63.4 39 57 44.4 43 44.4 36.8 39Z',6)+p(c.berg,'M37.2 17L46 17 45 44.4 43 44.4 37 39Z')+[17.4,21.4].map((y,i)=>p(i?c.gold:c.lit,`M35.4 ${y}Q50 ${y+4} 64.6 ${y}L64.8 ${y+2.4}Q50 ${y+6.4} 35.4 ${y+2.4}Z`)).join('')+(f?p(c.night,'M37 28L63 28 61.6 36 50 38.6 38.4 36Z')+eyes(c,50,31.4,7.6,3.4,1.8,c.ember):p(c.navy,'M42 27L58 27 57 42 43 42Z',3)),
 hat:p(c.ink,'M37 13L63 13 64 18 36 18Z')+p(c.bronze,'M38.4 13.6L61.6 13.6 62.4 16.8 37.6 16.8Z')+valve(39,-1,14)+valve(59,-9,14),
 gear:p(c.ink,'M60 48L83 45 85 50 85 68 83 72 62 71 58 66 57 53Z')+p(c.c,'M61.6 50L81.6 47.4 83 51 83 67 81.6 69.8 63 69 60 65 59.2 54Z',6)+p(c.l,'M61.6 50L81.6 47.4 82.4 54 60 56.6 59.2 54Z',3)+[65,71,77].map(x=>p(c.ivory,`M${x} ${49.6-(x-65)*.12}L${x+2.4} ${49.3-(x-65)*.12} ${x+2.8} 69.4 ${x+.6} 69.2Z`)).join('')
  +p(c.ink,'M84 53.6L92 53.6 92 64.6 84 64.6Z')+p(c.berg,'M84 55.4L92 55.4 92 59 84 59Z')+p(c.steel,'M84 59L92 59 92 62.8 84 62.8Z')+p(c.ink,'M90 43L98 42 101 46 101 72 98 76 90 75Z')+p(c.gold,'M91.6 45L97.4 44 99.2 47 99.2 71 97.4 74 91.6 73Z',3)+p(c.lit,'M91.6 45L95 44.4 95 73.6 91.6 73Z')}
}
motion.tappet={base:'coil',walk:'bound',stance:'stand',near:'punch',far:'cast',fall:'tumble',arrive:'somersault',pastime:'rap',tempo:1.28,heft:.9,pace:250,tool:'buckler',hat:'band'}
crew.gantry=(f,c)=>{ // Dockyard crane: lattice jib over the shoulder with a swinging block, cab for a head, clamshell grab.
 const jib=()=>rib(c.ink,'M66 60L24 -5',11.4,8.4)+rib(c.gold,'M62.6 60L21.6 -3',2.2)+rib(c.bronze,'M69 58L27 -5',2.2)+[0,1,2,3,4,5,6].map(i=>rib(i%2?c.lit:c.gold,i%2?`M${61-i*5.6} ${54-i*8.8}L${61.4-i*5.6} ${46-i*8.8}`:`M${64.6-i*5.6} ${52-i*8.8}L${57.6-i*5.6} ${47-i*8.8}`,1.7)).join('')
  +p(c.ink,'M14 -5L28 -9 32 0 18 5Z')+p(c.c,'M16 -3.6L27 -6.8 29.8 -.6 19 3Z',2)+rib(c.ink,'M18 1L13 24',1.8)+p(c.ink,'M7.6 21L18.4 21 19 31 8 31Z')+p(c.c,'M9.2 22.4L16.8 22.4 17.2 29.6 9.6 29.6Z')+p(c.lit,'M9.2 24.6L17 24.6 17 26.8 9.4 26.8Z')+rib(c.ink,'M13 30L13.4 36Q21 38 19 44Q14 49.6 7.4 44',4.6,2.6)+rib(c.berg,'M13 31L13.4 36.6Q20 38.6 18 43.6Q14 47.6 8.6 44.4',1.8,1.2)
 return{
 legF:leg(c,0,f,'plate',10.6),legN:leg(c,1,f,'plate',10.6),
 body:(f?jib():'')+p(c.ink,'M29 40Q50 30 71 40L70 60 72 77 50 81 28 77 30 60Z',9)+p(c.c,'M31 41.6L69 41.6 68 60 69.6 75 50 78.6 30.4 75 32 60Z',10)+p(c.l,'M31 41.6L43 40 42 77 30.4 75 32 60Z',4)+(f?p(c.ink,'M37 60L63 60 65 77 50 80 35 77Z')+[0,1,2,3].map(i=>p(i%2?c.ink:c.ivory,`M${36.4+i*7} 62L${43.4+i*7} 62 ${42+i*7.4} 77.6 ${35+i*7.4} 77Z`,2)).join('')+disc(c.ink,50,52,6)+disc(c.gold,50,52,4.6)+disc(c.night,50,52,2):'')+p(c.ivory,'M28.6 57L71.4 57 71.8 61.4 28.2 61.4Z',3),
 cape:f?p(c.d,'M35 38L22 44 18 58 21 70 30 66 33 52 41 46Z')+p(c.c,'M34 39.4L24 45 20 58 22.4 66.6 28.4 64 31.4 51 39 45Z',5)+p(c.gold,'M18.4 62L31 58.4 30 66 21 70Z')
  :p(c.d,'M31 36L69 36 80 54 82 72 68 77 50 73 32 77 18 72 20 54Z')+p(c.c,'M32 37.4L67 37.4 77.6 54 79.6 70 67.6 74.4 50 70.4 32.4 74.4 20.4 70 22.4 54Z',12)+p(c.l,'M33 38.6L46 38.6 36 72 22.6 69 24.6 54Z',4)+[0,1,2,3,4,5].map(i=>p(i%2?c.ink:c.ivory,`M${19+i*10.4} ${70+(i<3?i:5-i)*.9}L${27+i*10.4} ${71+(i<3?i:5-i)*.9} ${28+i*10.4} ${76+(i<3?-i:i-5)*1} ${20+i*10.2} ${74+(i<3?0:0)}Z`)).join(''),
 off:off(c,'plate',c.gold,padL(c,'slab')),arm:arm(c,'slab',c.gold),
 collar:p(c.ink,'M31 37Q50 30 69 37L66 47 50 51 34 47Z')+p(c.steel,'M32.6 38L50 42 67.4 38 64.6 45.6 50 49 35.4 45.6Z',4)+p(c.berg,'M32.6 38L50 42 50 49 35.4 45.6Z')+(f?'':jib()+p(c.ink,'M56 44L74 44 76 64 58 66Z')+p(c.steel,'M57.8 46L72.4 46 74 62.4 59.6 64Z',5)+p(c.berg,'M57.8 46L64 46 65.4 63.4 59.6 64Z')+disc(c.ink,66,55,5)+disc(c.gold,66,55,3.6)+disc(c.ink,66,55,1.4)),
 head:p(c.ink,'M30 17L70 15 69 38 60 46 40 46 31 38Z')+p(c.c,'M32 19L68 17 67.2 37 59.4 44 40.6 44 32.8 37Z',7)+p(c.l,'M32 19L46 18.2 44 44 40.6 44 32.8 37Z')+(f?p(c.ivory,'M34 23L66 22 65 36 35 36Z',2)+p(c.night,'M35.8 25L64.2 24.2 63.4 34.4 36.6 34.4Z')+p(c.navy,'M37 25.4L46 25 41 34 37.4 34Z')+eyes(c,50,29,8,3.6,3,c.ember)+[38.4,41.2].map(y=>p(c.night,`M43 ${y}L57 ${y} 56.6 ${y+1.4} 43.4 ${y+1.4}Z`)).join(''):p(c.navy,'M38 24L62 23 61 36 39 37Z',3)+[27,30.4,33.8].map(y=>p(c.berg,`M41 ${y}L59 ${y-.6} 59 ${y+.8} 41 ${y+1.4}Z`)).join(''))+p(c.ink,'M27 13L73 10 73 18 27 20.6Z')+p(c.gold,'M28.6 14.4L71.4 11.6 71.4 16.4 28.6 19Z',4)+p(c.lit,'M28.6 14.4L50 13 50 17.6 28.6 19Z')+p(c.ink,'M43 13L45 4.4 53 3.8 55 12Z')+p(c.ember,'M45 11.6L46.6 5.8 51.8 5.4 53 11Z'),
 ...(f?{hat:p(c.ink,'M28 18L72 15.6 74 23.4 50 25.6 26 25.4Z')+p(c.ivory,'M29.4 19L70.8 17 72 21.8 50 23.8 28.2 23.8Z',3)+p(c.tan,'M56 17.8L70.8 17 72 21.8 55 23.4Z')}:{}),
 gear:shaft(c,30,86,3.6)+p(c.ink,'M66 23L85 21 87 31 80 36 71 36 65 31Z')+p(c.steel,'M68 24.6L83.4 23 85 30 79 34.2 71.8 34.4 67 30.4Z',4)+disc(c.gold,76,29,3)+p(c.ink,'M70 26Q56 20 60 4L66 -1 72 1 67.6 7Q66 15 76 21Z')+p(c.berg,'M69 23.6Q59.6 18 62 5.4L66.4 1.4 69 2 65.6 7Q64 15.6 73 21.6Z',3)+p(c.ink,'M81 25Q98 19 93 3L87 -2 81 1 85.6 7Q87 14 77 21Z')+p(c.steel,'M82 23Q94.6 17.6 91 4.6L86.8 .4 84 1.6 87.6 7Q89 15 80 21Z',3)+p(c.lit,'M64 12L67.6 12 69 15.6 65.6 16.6ZM85.6 12L90 11 88.6 15.8 84.6 15.6Z'),
 grip:grip(c)}
}
motion.gantry={base:'hook',walk:'tread',stance:'stand',near:'upper',far:'cast',fall:'sink',arrive:'drop',pastime:'stretch',tempo:.78,heft:1.13,pace:142,tool:'hook',hat:'beak'}
crew.fresnel=(f,c)=>{ // A lighthouse on the march: lantern room, domed roof, banded tower coat, searchlight gun.
 const band=(y,h,w0,w1,k)=>p(k,`M${50-w0} ${y}Q50 ${y+3} ${50+w0} ${y}L${50+w1} ${y+h}Q50 ${y+h+3.4} ${50-w1} ${y+h}Z`,4)
 return{
 legF:leg(c,0,f,'band',8.6),legN:leg(c,1,f,'band',8.6),
 body:p(c.ink,'M35 38Q50 32 65 38L72 82Q50 89 28 82Z',8)+band(40,9.6,13.6,14.9,c.c)+band(50.4,9.6,15,16.4,c.ivory)+band(60.8,9.6,16.6,18.1,c.c)+band(71.2,9.4,18.2,19.6,c.ivory)+p(c.l,'M37 41L43.6 42 42 51.4 35.6 50ZM34 61.6L41 62.8 40 72 32.2 70.6Z')+p(c.tan,'M57 52.6L65 51 66.4 60 58 61.6ZM59 73.4L68 72 69.6 80.6 60 82.6Z')+(f?p(c.ink,'M46 74Q50 68 54 74L54 84 46 84Z')+p(c.ember,'M47.4 75Q50 71 52.6 75L52.6 80 47.4 80Z')+disc(c.ink,50,57,3)+disc(c.ember,50,57,1.7):''),
 cape:f?p(c.d,'M39 36L26 41 21 52 31 56 38 46ZM61 36L72 40 74 47 63 47Z')+p(c.l,'M38 37.4L28 42 23.6 51 30 53.6 36.6 44.6Z',4)
  :p(c.d,'M36 35L64 35 74 46 78 60 64 56 50 62 36 56 22 60 26 46Z')+p(c.c,'M37 36.4L63 36.4 72 47 75 57 64 53 50 59 36 53 25 57 28 47Z',8)+p(c.l,'M38 37.6L48 37.6 38 52 27.6 55 30 47Z')+p(c.gold,'M22 60L36 56 50 62 64 56 78 60 77 57 64 53.4 50 59.2 36 53.4 23 57Z'),
 off:off(c,'open',c.gold),arm:arm(c,'cloth',c.gold),
 collar:p(c.ink,'M30 38Q50 32 70 38L69 45 50 49 31 45Z')+p(c.gold,'M31.4 39Q50 44 68.6 39L68 41.6Q50 46.6 32 41.6Z',2)+[35,41,47,53,59,65].map(x=>p(c.lit,`M${x-.9} 41L${x+.9} 41 ${x+.9} 46 ${x-.9} 46Z`)).join('')+p(c.bronze,'M32 44Q50 49 68 44L67.6 46 50 50 32.4 46Z'),
 head:p(c.ink,'M35 12L65 12 66 40 60 44 40 44 34 40Z')+p(c.navy,'M37 14L63 14 64 39 59 42 41 42 36 39Z')+p(f?c.ember:c.berg,'M39 15L61 15 62 38 38 38Z')+p(f?c.bone:c.ice,'M43 15L57 15 56 38 44 38Z',2)+[19,33.6].map(y=>p(c.gold,`M38 ${y}Q50 ${y+2} 62 ${y}L62 ${y+1.5}Q50 ${y+3.5} 38 ${y+1.5}Z`)).join('')+(f?p(c.night,'M39.4 23.6L49 27 48 32 40.6 30ZM60.6 23.6L51 27 52 32 59.4 30Z')+eyes(c,50,27.4,5.4,2.4,2.8)+p(c.night,'M38 35.8L62 35.8 61 40 39 40Z'):p(c.ice,'M44 21L50 17 50 34 44 34Z'))+[36.6,62].map(x=>p(c.bronze,`M${x-.6} 13L${x+1.8} 13 ${x+1.8} 41 ${x-.6} 41Z`)).join(''),
 hat:p(c.ink,'M29 16Q32 9 38 7Q41 -3 48.6 -5L48.6 -12 51.4 -12 51.4 -5Q59 -3 62 7Q68 9 71 16L66 19 34 19Z')+p(c.c,'M33 14.6Q36 10 40 8.6Q43 -1.6 50 -3Q57 -1.6 60 8.6Q64 10 67 14.6Z',6)+p(c.l,'M34 14Q37 10 41 9Q43.6 0 49 -2.4L46 13.6Z')+p(c.gold,'M30.6 14.8Q50 19 69.4 14.8L66 17.6Q50 21 34 17.6Z',2)+disc(c.lit,50,-9.6,2.9),
 gear:p(c.ink,'M69 74L67 60 60 44 58 30 94 30 92 44 85 60 83 74 76 78Z')+p(c.c,'M70.4 73L69 60 62 44 60.4 34 91.6 34 90 44 83 60 81.6 73 76 75.6Z',6)+p(c.l,'M69.4 60L62 44 60.4 34 70 36 72 60 72.6 74 70.4 73Z',3)+p(c.gold,'M66.4 56L85.6 56 83.6 60.6 68.4 60.6Z',2)+disc(c.ink,76,30,20,9.6)+disc(c.gold,76,29.4,18.4,8.2,3)+disc(c.berg,76,29.6,15.2,6.4)+disc(c.ice,76,29.6,12,4.9)+disc(c.ember,76,29.6,8.4,3.4)+disc(c.eye,75.6,29.4,4.6,1.8)+p(c.ink,FIST)+p(c.navy,'M71.6 53.4L76 51.4 78 54.4 74 58.4 71.4 57Z')}
}
motion.fresnel={base:'spark',walk:'strut',stance:'stand',near:'bash',far:'shoot',fall:'topple',arrive:'surface',pastime:'survey',tempo:.92,heft:1.02,pace:158,tool:'cannon',hat:'band'}
crew.solder=(f,c)=>{ // Bench tech: long-chinned weld mask, loupe on one eye, copper spool on the back, hot iron like a lance.
 const spool=(x,y,r)=>disc(c.ink,x,y,r+1.8)+disc(c.d,x,y,r+.2)+disc(c.bronze,x,y,r-2.4,r-2.4,4)+[.84,.7,.56,.42].map((k,i)=>disc(i%2?c.bronze:i?c.gold:c.lit,x,y,r*k)).join('')+disc(c.ink,x,y,r*.3)+disc(c.berg,x,y,r*.18)
 return{
 legF:leg(c,0,f,'wrap',8.4),legN:leg(c,1,f,'wrap',8.4),
 body:(f?spool(24,31,17.6):'')+trunk(c,15,11,13,73)+p(c.c,'M37 41L63 41 60 58 62 72 50 76 38 72 40 58Z',8)+p(c.l,'M37 41L46 40 45 74 38 72 40 58Z')+(f?p(c.bronze,'M41 48L60 48 63 76 50 82 37 76Z')+p(c.tan,'M42 49.4L58.6 49.4 61 74.8 50 80 39 74.8Z',8)+p(c.ivory,'M42 49.4L50 49.4 48 79 39 74.8Z',3)+p(c.bronze,'M51.6 63L60 62.4 60.6 71 52 72Z')+rib(c.lit,'M54 64Q53 57 57.4 57.4Q60 59 57.6 65',1.6):'')+belt(c,11.4,57),
 cape:f?p(c.d,'M39 37L27 43 23 55 26 66 33 60 35 50 42 45Z')+p(c.l,'M38 38.6L29 44 25.4 55 27.4 62 31.6 58 33.4 48.6 41 44Z',4)
  :p(c.d,'M35 37L25 54 22 77 36 73 43 81 50 74 58 82 65 74 78 78 75 54 65 37Z')+p(c.c,'M36 38.4L27.6 54.6 25.4 73 36 70 43 77 49 70 50 39Z',9)+p(c.l,'M37 39.6L30 55 28.4 70 33 68.6 44 40Z')+p(c.c,'M61 39L64 39 72.6 55 74.6 74 65 70.6Z',4)+p(c.ivory,'M22 77L36 73 43 81 50 74 58 82 65 74 78 78 77.6 74.6 65 70.8 58 78 50 70.6 43 77.4 36 69.8 22.4 73.8Z'),
 off:off(c,'open',c.ivory),arm:arm(c,'puff'),
 collar:p(c.ink,'M33 37L50 33 67 37 62 47 50 51 38 47Z')+p(c.ivory,'M34.4 38L50 43 65.6 38 61 45 50 49 39 45Z',3)+p(c.tan,'M50 43L65.6 38 61 45 50 49Z')+(f?'':rib(c.ink,'M34 38L62 72',5)+rib(c.bronze,'M34 38L62 72',2.8)+spool(48,57,16.4)),
 head:p(c.ink,'M34 20Q38 8 50 8Q62 8 66 20L65 36 57 50 50 54 43 50 35 36Z')+(f?p(c.steel,'M35.8 21Q40 10 50 10Q60 10 64.2 21L63.2 35.6 56 48.4 50 52 44 48.4 36.8 35.6Z',8)+p(c.berg,'M35.8 21Q40 10 49 10L47 24 48 51 44 48.4 36.8 35.6Z')+p(c.c,'M47 9.6L53 9.6 53.6 22 46.4 22Z',2)+p(c.night,'M37 22L63 22 62.4 32 37.8 32Z')+p(c.ember,'M39 27L49 28.6 47.8 31 39.8 30.4Z')+[36.6,40,43.4].map((y,i)=>p(c.night,`M${44.4+i} ${y}L${55.6-i} ${y} ${55.2-i} ${y+1.5} ${44.8+i} ${y+1.5}Z`)).join('')
   :p(c.c,'M36 21Q40 10 50 10Q60 10 64 21L62.6 36 55 47 45 47 37.4 36Z',7)+p(c.l,'M36 21Q40 10 48 10L45 47 37.4 36Z')+p(c.ink,'M34 22L66 22 65.6 28 34.4 28Z')+p(c.tan,'M35 23.4L65 23.4 64.6 26.6 35.4 26.6Z',2)+p(c.gold,'M46 21.6L54 21.6 54 28.4 46 28.4Z')),
 ...(f?{hat:p(c.ink,'M34 17.6L66 17.6 66.4 23 33.6 23Z')+p(c.tan,'M35 18.8L65 18.8 65 21.6 35 21.6Z',2)+disc(c.ink,58,27,9)+disc(c.gold,58,27,7.6)+disc(c.navy,58,27,5.6)+disc(c.eye,57.6,26.6,4.2)+p(c.berg,'M58 31L61.4 27.6 60.2 25 56.4 30.6Z')}:{}),
 gear:rib(c.ink,'M78 82Q92 92 95 78Q96 66 88 66',3.4)+rib(c.l,'M78 82Q92 91 94.6 78Q95.4 67 88.4 66.4',1.5)+p(c.ink,'M71 48L82 47.4 83.6 78 80.6 84 74.6 84 71.6 79Z')+p(c.c,'M72.8 49.6L80.4 49.2 81.8 77.4 79.6 82 75.4 82 73.2 78Z',4)+p(c.l,'M72.8 49.6L75.6 49.4 76.4 82 75.4 82 73.2 78Z')+[66,70.4,74.8].map(y=>p(c.ivory,`M72.6 ${y}L82 ${y-.4} 82.2 ${y+1.8} 72.8 ${y+2.2}Z`)).join('')+p(c.ink,'M67 43L85 42 86 49.6 68 50.6Z')+p(c.gold,'M68.6 44.4L83.6 43.6 84.4 48.2 69.4 49Z',2)+p(c.ink,'M70.6 43L70 20 72.4 16 74.6 1 78 16 81 20 82 43Z')+p(c.steel,'M72.2 42L71.6 21 79.4 21 80.2 42Z',4)+p(c.berg,'M72.2 42L71.6 21 74.4 21 75 42Z')+[24.6,29.4,34.2].map(y=>p(c.ink,`M71.4 ${y}L80 ${y-.4} 80 ${y+1.2} 71.4 ${y+1.6}Z`)).join('')+p(c.cross,'M72.2 20L74.8 6 78.8 20Z')+p(c.ember,'M73.6 15.6L74.8 5 76.8 14.6Z')+p(c.eye,'M74.2 10L74.8 4 75.6 9.6Z'),
 grip:grip(c)}
}
motion.solder={base:'architect',walk:'brisk',stance:'stand',near:'thrust',far:'whip',fall:'short',arrive:'surface',pastime:'peer',tempo:1.1,heft:.95,pace:212,tool:'wrench',hat:'goggles'}
crew.ohm=(f,c)=>{ // Load-bearer: a great omega yoke framing a sunk dome, resistor-banded barrel, stacked-insulator mace.
 const arch='M23 41L31 40Q17 27 25 11Q34 -3 50 -3Q66 -3 75 11Q83 27 69 40L77 41'
 const drum=(w,y0,y1,k,n)=>p(k,`M${50-w} ${y0}Q50 ${y0+6} ${50+w} ${y0}L${50+w+.6} ${y1}Q50 ${y1+6} ${50-w-.6} ${y1}Z`,n)
 return{
 legF:leg(c,0,f,'plate',11.4),legN:leg(c,1,f,'plate',11.4),
 body:p(c.ink,'M31 38Q50 28 69 38Q79 50 77 66L70 78Q50 85 30 78L23 66Q21 50 31 38Z',9)+p(c.ivory,'M32 40Q50 31 68 40Q76.6 50 75 65L69 76Q50 82.4 31 76L25 65Q23.4 50 32 40Z',14)+p(c.bone,'M32 40L43 36.6Q35 56 41 78.6L31 76 25 65Q23.4 50 32 40Z')+p(c.tan,'M66 39L68 40Q76.6 50 75 65L69 76 61 78.4Q70 58 66 39Z',4)+drum(25.4,49,54.4,c.c,6)+drum(26,58.4,62.6,c.ink,0)+drum(24.4,66.6,71.6,c.gold,5)+p(c.l,'M24.8 49.4Q32 52.4 39 53L39.4 58 24.4 54.6Z')+p(c.lit,'M25.8 67Q32 69.6 39 70.4L39.6 75 25.4 72Z'),
 cape:f?p(c.d,'M37 36L25 39 15 50 13 62 24 60 29 49 40 44Z')+p(c.c,'M36 37.4L26.4 40.6 17.4 51 15.6 59 22.6 57.6 27.6 47.6 38 43Z',5)
  :p(c.d,'M31 35L69 35 82 47 85 64 70 60 60 68 50 62 40 68 30 60 15 64 18 47Z')+p(c.c,'M32 36.6L68 36.6 79.6 48 82 60 70 56.6 60 64 50 58 40 64 30 56.6 18 60 20.6 48Z',11)+p(c.l,'M33 38L46 38 36 58.4 30 55.6 20.6 58 23 49Z')+p(c.gold,'M15 64L30 60 40 68 50 62 60 68 70 60 85 64 84.4 61 70 57 60 64.8 50 58.8 40 64.8 30 57 15.6 61Z'),
 off:off(c,'plate',c.gold,padL(c,'cap')),arm:arm(c,'cap',c.gold),
 collar:p(c.ink,'M27 38Q50 30 73 38L71 47 50 52 29 47Z')+p(c.steel,'M29 39.4Q50 46 71 39.4L69.4 45.6 50 50 30.6 45.6Z',5)+p(c.berg,'M29 39.4Q40 43 50 43L50 50 30.6 45.6Z'),
 head:p(c.ink,'M35 42L34 26Q38 13 50 13Q62 13 66 26L65 42 56 46 44 46Z')+p(c.c,'M36.6 41L36 27Q39.6 15 50 15Q60.4 15 64 27L63.4 41 55.4 44 44.6 44Z',7)+p(c.l,'M36.6 41L36 27Q39.6 15 49 15L46 44 44.6 44Z')+(f?p(c.ivory,'M36 26Q50 21 64 26L63.4 37Q50 40 36.6 37Z',3)+p(c.night,'M38 27.6Q50 23.6 62 27.6L61.4 35.4Q50 38 38.6 35.4Z')+eyes(c,50,30.4,7.6,3.6,2.4)+p(c.cross,'M49 15.6L51 15.6 51.6 23 48.4 23Z'):p(c.navy,'M42 26L58 26 57 40 43 40Z',3)+[29,32.6,36.2].map(y=>p(c.berg,`M44 ${y}L56 ${y} 56 ${y+1.4} 44 ${y+1.4}Z`)).join('')),
 hat:rib(c.ink,arch,10.4)+rib(c.bronze,arch,7.4)+rib(c.gold,arch,6,6,8)+rib(c.lit,'M29 32Q21 22 27.6 11Q36 -.6 49 -1',2.2)+[[25,12],[50,-3],[75,12]].map(([x,y],i)=>p(c.ink,i===1?'M45 -8.4L55 -8.4 55 2.6 45 2.6Z':`M${x-6.6} ${y-5.6}L${x+6} ${y-6} ${x+6.6} ${y+5} ${x-6} ${y+5.6}Z`)+p(c.c,i===1?'M46.6 -6.8L53.4 -6.8 53.4 1 46.6 1Z':`M${x-4.8} ${y-4}L${x+4.4} ${y-4.4} ${x+4.8} ${y+3.4} ${x-4.4} ${y+4}Z`,1)+(i===1?p(c.l,'M46.6 -6.8L50 -6.8 50 1 46.6 1Z'):'')).join(''),
 gear:shaft(c,40,90,3.8)+[[44,10.6],[37,12.6],[30,12.6],[23,10.6]].map(([y,w],i)=>p(c.ink,`M${76-w} ${y+3.6}Q${76-w+1} ${y-2.4} 71 ${y-4.6}L81 ${y-4.8}Q${76+w-1} ${y-2.8} ${76+w} ${y+3.2}L${76+w-2} ${y+6} ${76-w+2} ${y+6.4}Z`)+p(i%2?c.c:c.ivory,`M${76-w+1.8} ${y+3.2}Q${76-w+3} ${y-1.4} 72 ${y-3}L80 ${y-3.2}Q${76+w-3} ${y-1.6} ${76+w-1.8} ${y+2.8}L${76+w-3} ${y+4.4} ${76-w+3} ${y+4.8}Z`,3)+p(i%2?c.l:c.bone,`M${76-w+1.8} ${y+3.2}Q${76-w+3} ${y-1.4} 72 ${y-3}L75 ${y-3.1} 72 ${y+4.6} ${76-w+3} ${y+4.8}Z`)).join('')+p(c.ink,'M70 18.6L76 3 82 18.4Z')+p(c.ice,'M72.4 17.2L76 6.4 76.4 17Z')+p(c.steel,'M76 6.4L79.8 17 76.4 17Z'),
 grip:grip(c)}
}
motion.ohm={base:'ram',walk:'stomp',stance:'stand',near:'pound',far:'cast',fall:'short',arrive:'slam',pastime:'rap',tempo:.7,heft:1.18,pace:128,tool:'hammer',hat:'ram'}
crew.caisson=(f,c)=>{ // Diver-mason: riveted dome with a barred port, hatch wheel on top, and a wall for a shield.
 const rivet=(x,y,r=1.3)=>disc(c.lit,x,y,r)
 return{
 legF:leg(c,0,f,'plate',11),legN:leg(c,1,f,'plate',11),
 body:p(c.ink,'M29 38L71 38 73 56 70 76 60 80 40 80 30 76 27 56Z',9)+p(c.c,'M31 40L69 40 71 56 68.4 74.6 59.6 78 40.4 78 31.6 74.6 29 56Z',12)+p(c.l,'M31 40L43 40 41 78 31.6 74.6 29 56Z',4)+p(c.ink,'M30 60L70 60 70 66 30 66Z')+p(c.steel,'M30.6 61.4L69.4 61.4 69.2 64.6 30.8 64.6Z',2)+(f?p(c.ink,'M40 46L60 46 60 58 40 58Z')+p(c.bronze,'M41.6 47.6L58.4 47.6 58.4 56.4 41.6 56.4Z',4)+p(c.ivory,'M41.6 47.6L46 47.6 51 56.4 46.6 56.4ZM50 47.6L54.4 47.6 58.4 54.6 58.4 56.4 55 56.4Z')+[34,42,50,58,66].map(x=>rivet(x,71)).join(''):''),
 cape:f?p(c.d,'M36 37L23 40 17 52 18 66 28 64 31 50 40 44Z')+p(c.c,'M35 38.4L24.6 41.6 19.4 52.6 20 63 26.4 61.6 29.4 48.8 38 43Z',5)+p(c.ivory,'M18 62L28.4 60 28 64 18 66Z')
  :p(c.d,'M31 37L69 37 76 52 77 72 23 72 24 52Z')+p(c.c,'M32.4 38.6L67.6 38.6 74 52.6 74.8 69.6 25.2 69.6 26 52.6Z',11)+p(c.l,'M33.4 39.6L45 39.6 41 69.6 25.8 69.6 27 53Z')+p(c.ivory,'M23.2 67.4L76.8 67.4 77 72 23 72Z',3),
 off:off(c,'plate',c.gold,padL(c,'slab')),arm:arm(c,'slab',c.gold),
 collar:p(c.ink,'M28 36Q50 28 72 36L73 46 50 52 27 46Z')+p(c.bronze,'M29.6 38Q50 46 70.4 38L71 45 50 50 29 45Z',4)+p(c.gold,'M29.6 38Q50 46 70.4 38L70.6 40.6Q50 48.4 29.4 40.6Z')+[34,42,50,58,66].map((x,i)=>rivet(x,44.4+(i<3?i:4-i)*1.2)).join('')+(f?'':[41,59].map((x,i)=>p(c.ink,`M${x-7} 47L${x+7} 47 ${x+7} 70 ${x} 74 ${x-7} 70Z`)+p(i?c.steel:c.berg,`M${x-5.4} 49L${x+5.4} 49 ${x+5.4} 69 ${x} 72 ${x-5.4} 69Z`,4)+p(c.gold,`M${x-5.8} 54.6L${x+5.8} 54.6 ${x+5.8} 57.6 ${x-5.8} 57.6Z`)).join('')+rib(c.ink,'M41 47Q50 38 59 47',3.6)+rib(c.gold,'M41 47Q50 39 59 47',1.6)),
 head:p(c.ink,'M30 40L29 25Q32 7 50 7Q68 7 71 25L70 40 60 46 40 46Z')+p(c.bronze,'M32 39L31 25Q34 9 50 9Q66 9 69 25L68 39 59 44 41 44Z')+p(c.gold,'M32 39L31 25Q34 9 50 9Q60 9 64.4 15Q61 32 63 41L59 44 41 44Z',9)+p(c.lit,'M33 37L32.6 25Q35.6 11.6 47 10.4Q38 19 38.6 41Z')+(f?disc(c.ink,50,28,14.6)+disc(c.ivory,50,28,13,13,3)+disc(c.night,50,28,10)+eyes(c,50,27,6,3,2.2,c.ember)+p(c.steel,'M48.6 17.6L51.4 17.6 51.4 38.4 48.6 38.4Z')+p(c.steel,'M39.6 32.6L60.4 32.6 60 34.8 40 34.8Z')+[0,1,2,3,4,5].map(i=>rivet(50+Math.cos(i*1.047+.52)*11.6,28+Math.sin(i*1.047+.52)*11.6)).join(''):p(c.ink,'M46.6 9L53.4 9 54 44 46 44Z')+p(c.bronze,'M48 10L52 10 52.6 44 47.4 44Z')+[36,42,58,64].map(x=>rivet(x,37)).join('')),
 hat:p(c.ink,'M43 14L45 5 55 5 57 14Z')+p(c.steel,'M45 13L46.6 5 53.4 5 55 13Z')+p(c.berg,'M45 13L46.6 5 49 5 48.4 13Z')+disc(c.ink,50,3,17,7.2)+disc(c.c,50,2.4,15.4,5.8,3)+p(c.l,'M35 1.6Q39 -3 50 -3.2L50 -.6Q42 -.4 38 2.4Z')+disc(c.ink,50,2.8,11,3.6)+rib(c.gold,'M38.6 1L61.4 4.6',2.2)+rib(c.gold,'M61 .6L39 5',2.2)+disc(c.lit,50,2.4,3.6,2.6),
 gear:p(c.ink,'M59 25L64 20 95 20 100 25 100 89 95 94 64 94 59 89Z')+p(c.steel,'M61 26L65 22 94 22 98 26 98 88 94 92 65 92 61 88Z',9)+p(c.berg,'M61 26L65 22 94 22 98 26 94 28 66 28 65 86 61 88Z')+p(c.ink,'M66 28L93 28 93 86 66 86Z')+p(c.d,'M67.4 29.4L91.6 29.4 91.6 84.6 67.4 84.6Z',3)+p(c.c,'M67.4 34L73 29.4 91.6 80 91.6 84.6 86 84.6 67.4 38Z',4)+p(c.ivory,'M86 29.4L91.6 29.4 91.6 34 73 84.6 67.4 84.6 67.4 80Z',4)+p(c.ink,'M70 47L89 47 91 57 89 67 70 67 68 57Z')+p(c.gold,'M71.6 49L87.4 49 89 57 87.4 65 71.6 65 70 57Z',4)+p(c.lit,'M71.6 49L87.4 49 88 52 74 52 73 65 71.6 65 70 57Z')+p(c.ink,'M76 53L83 53 83 61 76 61Z')+p(c.c,'M77.4 54.4L81.6 54.4 81.6 59.6 77.4 59.6Z')+[[64,25],[95,25],[64,89],[95,89],[63.4,57],[95.6,57]].map(q=>rivet(...q,1.5)).join('')}
}
motion.caisson={base:'rook',walk:'waddle',stance:'stand',near:'bash',far:'hurl',fall:'sink',arrive:'slam',pastime:'survey',tempo:.74,heft:1.1,pace:134,tool:'tower',hat:'tower'}
crew.parallax=(f,c)=>{ // Rangefinder: a wide sighting bar with an eye at each end, half-and-half cloak, prism rod.
 const lens=(x,y,tone,s)=>p(c.ink,`M${x+s*-3} ${y-8.6}L${x+s*8} ${y-9.6} ${x+s*10.6} ${y-5} ${x+s*10.6} ${y+5} ${x+s*8} ${y+9.6} ${x+s*-3} ${y+8.6}Z`)+(f?disc(c.ink,x,y,11)+disc(c.gold,x,y,9.6,9.6,2)+disc(c.night,x,y,7.4)+disc(tone,x,y,5.2)+disc(c.night,x+.8,y+.4,2.2)+p(c.eye,`M${x-3.4} ${y-.6}L${x-1} ${y-3.6} ${x+.6} ${y-3} ${x-2} ${y+.4}Z`):disc(c.ink,x,y,10.6)+disc(s<0?c.l:c.ivory,x,y,9,9,3)+disc(c.ink,x,y,5)+disc(s<0?c.c:c.tan,x,y,3.6))
 return{
 legF:leg(c,0,f,'wrap',7),legN:leg(c,1,f,'greave',7),
 body:trunk(c,13,8.6,11,74)+p(c.c,'M38 41L50 38 50 76 40 72 43 57Z',5)+p(c.ivory,'M50 38L62 41 57 57 60 72 50 76Z',5)+(f?p(c.ink,'M44 46L56 46 54 60 50 64 46 60Z')+p(c.gold,'M45.6 47.6L54.4 47.6 52.8 59.4 50 62 47.2 59.4Z',2)+rib(c.ink,'M50 48L50 61',1.3)+rib(c.ink,'M46 53.6L54 53.6',1.3):''),
 cape:f?p(c.d,'M43 36L31 39 24 54 19 80 29 76 34 84 40 60 45 46Z')+p(c.c,'M42 37.4L32.4 40.4 26 55 21.8 76 29.6 72.6 33 78 37.6 59 43.4 45Z',6)+p(c.l,'M40 38.4L33.4 41.4 27.6 55 24.6 72 28.6 70.4 35 48Z')+p(c.tan,'M57 36L68 39 72 52 75 78 67 74 62 80 60 58 55 46Z')+p(c.ivory,'M58 37.4L66.8 40 70.4 53 72.6 74 66.6 71 63.4 74 61.8 57.6 57 45Z',5)
  :p(c.ink,'M35 35L65 35 76 55 82 84 68 78 59 86 50 79 41 86 32 78 18 84 24 55Z')+p(c.c,'M36 36.6L50 36.6 50 76.4 41 83 32.4 75 20.6 80.6 26 55.6Z',9)+p(c.l,'M37 37.6L43 37.6 31 73 23.6 77 28.6 56Z')+p(c.ivory,'M50 36.6L64 36.6 74 55.6 79.4 80.6 67.6 75 59 83 50 76.4Z',9)+p(c.tan,'M60 36.6L64 36.6 74 55.6 79.4 80.6 67.6 75Z',4)+p(c.d,'M48.8 37L51.2 37 51.2 77 48.8 77Z'),
 off:off(c,'point',c.gold),arm:arm(c,'cloth',c.gold),
 collar:p(c.ink,'M33 38L42 31 58 31 67 38 60 47 50 51 40 47Z')+p(c.c,'M35 38.4L43 33 50 41 50 49 41 45.6Z',3)+p(c.ivory,'M65 38.4L57 33 50 41 50 49 59 45.6Z',3)+p(c.tan,'M65 38.4L59 45.6 50 49 50 46.4Z'),
 head:p(c.ink,'M44 40L42 21 58 21 56 40 50 44Z')+p(c.steel,'M45.6 39L43.8 23 56.2 23 54.4 39 50 42Z',4)+p(c.berg,'M45.6 39L43.8 23 49 23 48.6 41Z')+(f?[29,32.6,36.2].map(y=>p(c.night,`M46 ${y}L54 ${y} 53.8 ${y+1.5} 46.2 ${y+1.5}Z`)).join(''):'')+p(c.ink,'M14 9L86 9 87 22 60 26 40 26 13 22Z')+p(c.c,'M15 11L50 11 50 24 40.4 24 15 20.4Z',6)+p(c.l,'M15 11L50 11 50 15 15 15Z',2)+p(c.ivory,'M50 11L85 11 85 20.4 59.6 24 50 24Z',6)+p(c.tan,'M50 20L85 17.4 85 20.4 59.6 24 50 24Z')+[31,66].map(x=>p(c.gold,`M${x} 9.8L${x+3.4} 9.8 ${x+3.4} 22.6 ${x} 22.4Z`)).join('')+p(c.ink,'M43 8L57 8 58 25 42 25Z')+p(c.gold,'M44.8 9.8L55.2 9.8 56 23.2 44 23.2Z',3)+(f?p(c.night,'M46.6 13L53.4 13 53.4 20 46.6 20Z')+p(c.cross,'M49.2 13L50.8 13 50.8 20 49.2 20Z'):'')+lens(12,15.4,c.ember,-1)+lens(88,15.4,c.eye,1),
 hat:rib(c.ink,'M50 12Q50 2 58 -4',4.2,3)+rib(c.steel,'M50 11Q50 2 57.6 -3.6',2,1.4)+p(c.ink,'M54 -9L68 -5 57 2Z')+p(c.c,'M56 -6.6L64.4 -4.6 57.8 -.4Z'),
 gear:shaft(c,48,90,3)+p(c.ink,'M76 27L88 41 77 55 65 42Z')+p(c.ice,'M76 29.8L85.6 41 77 52.4 67.4 42Z',2)+p(c.berg,'M76 29.8L85.6 41 77 52.4Z',2)+p(c.snow,'M76 29.8L77 41 67.4 42Z')+p(c.steel,'M77 41L85.6 41 77 52.4Z')+rib(c.ink,'M65 40Q65 53 76.6 57Q88 53 88 40',5)+rib(c.gold,'M65 41Q65.4 53 76.6 56.6Q87.6 53 88 41',2.6),
 grip:grip(c)}
}
motion.parallax={base:'relay',walk:'prowl',stance:'stand',near:'slash',far:'cast',fall:'spinout',arrive:'drop',pastime:'peer',tempo:1.16,heft:.92,pace:228,tool:'signal',hat:'spire'}
crew.gyre=(f,c)=>{ // Carousel gone to war: scalloped canopy, spinning-top skirts, a toothed ring held through its open middle.
 const tier=(y,h,w0,w1,k,n)=>p(c.ink,`M${50-w0-1.4} ${y-1}Q50 ${y+4} ${50+w0+1.4} ${y-1}L${50+w1+1.6} ${y+h}Q50 ${y+h+8} ${50-w1-1.6} ${y+h}Z`)+p(k,`M${50-w0} ${y}Q50 ${y+5} ${50+w0} ${y}L${50+w1} ${y+h-1}Q50 ${y+h+5.6} ${50-w1} ${y+h-1}Z`,n)
 const R=(r,n,k)=>'M'+Array.from({length:n*4},(_,i)=>{const a=(i-.5)/(n*4)*Math.PI*2,q=r+(i%4<2?k:0);return r1(77+Math.cos(a)*q)+' '+r1(60+Math.sin(a)*q)}).join('L')+'Z'
 const ring=(o,i,n,k)=>R(o,n,k)+flip(oval(77,60,i,i,20),77)
 const up=(s,k)=>s.replace(/ d="([^"]+)"/g,(_,d)=>{let odd=0;return ` d="${d.replace(/-?\d*\.?\d+/g,v=>odd++%2?String(r1(v-k)):v)}"`})
 const top=()=>[0,1,2,3,4,5].map(i=>{const a=12+i*12.67,b=a+12.67,e=x=>24+(1-((x-50)/38)**2)*4,t=x=>50+(x-50)*.1;return p(i%2?c.ivory:i<3?c.l:c.c,`M${r1(t(a))} -3L${r1(t(b))} -3Q${r1(50+(b-50)*.5)} 8 ${r1(b)} ${r1(e(b)-5)}L${r1(a)} ${r1(e(a)-5)}Q${r1(50+(a-50)*.5)} 8 ${r1(t(a))} -3Z`,2)+p(i%2?c.tan:i<3?c.c:c.d,`M${r1(a)} ${r1(e(a)-5)}L${r1(b)} ${r1(e(b)-5)} ${r1(b-.8)} ${r1(e(b)+.6)} ${r1((a+b)/2)} ${r1(e((a+b)/2)+4.4)} ${r1(a+.8)} ${r1(e(a)+.6)}Z`)}).join('')
 return{
 legF:leg(c,0,f,'band',8),legN:leg(c,1,f,'band',8),
 body:p(c.ink,'M36 39Q50 32 64 39L62 52 38 52Z')+p(c.steel,'M37.6 40.4Q50 34 62.4 40.4L60.6 52 39.4 52Z',4)+p(c.berg,'M37.6 40.4L45 38 45 52 39.4 52Z')+tier(66,9,21,15,c.d,3)+tier(57,8.4,17,23,c.ivory,6)+tier(48,8,11,18,c.c,6)+p(c.l,'M39.4 49Q43 50.8 47 51.2L44 59.4 32.8 56.4Z')+(f?[36,45,54,62].map((x,i)=>p(i%2?c.ink:c.cross,`M${x} ${61.4+(i%3?1.4:0)}L${x+3} ${59.6+(i%3?1.4:0)} ${x+5} ${63+(i%3?1.4:0)} ${x+2} ${65.4+(i%3?1.4:0)}Z`)).join(''):''),
 cape:f?p(c.d,'M40 37L29 41 25 50 34 51 41 45Z')+p(c.l,'M39 38.4L30.4 42 27.6 48.6 33.4 49 39.4 44Z',3)
  :p(c.d,'M36 36L64 36 70 52 74 68 62 63 50 70 38 63 26 68 30 52Z')+p(c.c,'M37 37.6L63 37.6 68 52.6 71 64.4 62 60 50 66.6 38 60 29 64.4 32 52.6Z',8)+p(c.l,'M38 38.6L47 38.6 40 59 37.6 57.6 30.6 62 34 52.6Z')+p(c.gold,'M26 68L38 63 50 70 62 63 74 68 73.4 65 62 60.2 50 67 38 60.2 26.8 65Z'),
 off:off(c,'open',c.gold,padL(c,'puff')),arm:arm(c,'puff',c.gold),
 collar:p(c.ink,'M35 38Q50 32 65 38L61 46 50 49 39 46Z')+p(c.gold,'M36.6 38.6Q50 43 63.4 38.6L60 44.6 50 47 40 44.6Z',3)+p(c.lit,'M36.6 38.6Q43 41 50 41L50 47 40 44.6Z'),
 head:p(c.ink,'M37 20L63 20 63 38.6 56 48 44 48 37 38.6Z')+(f?p(c.ivory,'M39 22L61 22 61 38 55 46 45 46 39 38Z',5)+p(c.bone,'M39 22L50 22 50 46 45 46 39 38Z')+p(c.night,'M39.4 29L49.4 33 48.4 38.6 41 37.2ZM60.6 29L50.6 33 51.6 38.6 59 37.2Z')+eyes(c,50,34.4,5.8,3,2.6,c.ember)+p(c.night,'M45.4 41L54.6 41 53 43.8 47 43.8Z'):p(c.navy,'M39 22L61 22 61 36 55 43 45 43 39 36Z',4)+p(c.gold,'M39 33L61 33 61 36 39 36Z')),
 hat:up(p(c.ink,'M50 -11L55 -5 56 -2Q70 9 90.4 17L89 25 84 28 50 34.6 16 28 11 25 9.6 17Q30 9 44 -2L45 -5Z')+top()+p(c.gold,'M50 -9L53.6 -4.6 52.6 -1.6 47.4 -1.6 46.4 -4.6Z')+p(c.lit,'M50 -9L50 -1.6 47.4 -1.6 46.4 -4.6Z'),3.6),
 gear:p(c.ink,ring(20,11.4,10,4.6))+p(c.steel,ring(18.8,13,10,4),8)+p(c.berg,'M59.6 60Q60 45.4 74 42.4L75 46.4Q64.4 49 63.6 60Z')+p(c.gold,ring(15.8,13,6,0),2)+rib(c.ink,'M77 47L77.6 73',6.4)+rib(c.bronze,'M77 47.6L77.6 72.4',3.6)+p(c.ink,FIST)+p(c.navy,'M71.6 53.4L76 51.4 78 54.4 74 58.4 71.4 57Z')}
}
motion.gyre={base:'coil',walk:'skate',stance:'stand',near:'slash',far:'hurl',fall:'spinout',arrive:'skate',pastime:'twirl',tempo:1.02,heft:1.06,pace:178,tool:'buckler',hat:'band'}
crew.longcoil=(f,c)=>{ // Lane gunner: stacked coil hat, one slit eye, long duster, rail rifle taller than its owner.
 const turn=(x,y,w,k)=>p(c.ink,`M${x-w} ${y}Q${x} ${y+3.4} ${x+w} ${y-.8}L${x+w} ${y+3.6}Q${x} ${y+8} ${x-w} ${y+4.6}Z`)+p(k,`M${x-w+1} ${y+1}Q${x} ${y+4.4} ${x+w-1} ${y+.2}L${x+w-1} ${y+2.6}Q${x} ${y+6.6} ${x-w+1} ${y+3.4}Z`)
 return{
 legF:leg(c,0,f,'pants',7),legN:leg(c,1,f,'pants',7),
 body:p(c.ink,'M37 38Q50 33 63 38L59 56 65 84 57 88 50 80 43 88 35 85 41 56Z',8)+p(c.c,'M38.6 40L61.4 40 57.4 56 63 83 57.6 85.6 50 77 42.6 85.6 37 83.4 42.6 56Z',9)+p(c.l,'M38.6 40L46 39 47 78 42.6 85.6 37 83.4 42.6 56Z',3)+(f?p(c.ink,'M50 40L52 57 50.8 78 49.4 78 48.8 57Z')+[45,50,64,70].map(y=>disc(c.lit,55,y,1.3)).join('')+rib(c.ink,'M38 42L61 58',5)+rib(c.bronze,'M38.6 42.4L60.4 57.6',3)+[0,1,2,3].map(i=>rib(c.lit,`M${42+i*5} ${42.6+i*3.4}L${40+i*5} ${46+i*3.4}`,1.8)).join(''):'')+belt(c,9.4,57),
 cape:f?p(c.d,'M41 36L31 40 25 56 23 82 29 78 34 87 38 60 43 46Z')+p(c.l,'M40 37.6L32.4 41.4 27.4 56 25.8 77 29.4 74.6 34 52 40 44Z',5)+p(c.d,'M59 36L67 40 71 54 73 80 67 76 63 82 61 58 57 46Z')+p(c.c,'M60 38L66 41 69 54 70.6 75 66.4 73 63.6 58Z',3)
  :p(c.d,'M37 35L63 35 71 54 77 88 63 82 51 91 50 70 49 91 36 82 22 88 29 54Z')+p(c.c,'M38 36.6L62 36.6 69 54.4 74 84 63 78.6 53 86 51 62 47.4 86 36.4 78.6 25.4 84 31 54.4Z',11)+p(c.l,'M39 37.6L46 37.6 37 74 28.4 79 33.4 55Z')+p(c.ink,'M49.4 58L50.6 58 51.2 88 49 88Z')+p(c.gold,'M37 48L63 48 63.8 51.4 36.2 51.4Z',2)+disc(c.lit,45,49.8,1.6)+disc(c.lit,55,49.8,1.6),
 off:off(c,'point',c.gold,padL(c,'spike')),arm:arm(c,'cloth',c.gold),
 collar:p(c.ink,'M33 38L36 28 44 36 50 34 56 36 64 28 67 38 60 47 50 50 40 47Z')+p(c.l,'M35 37.6L37 31 45 40 50 48.4 41 45.6Z',3)+p(c.c,'M65 37.6L63 31 55 40 50 48.4 59 45.6Z',3)+p(c.ivory,'M37 31L45 40 50 48.4 48 47.8 42.6 40.8 36.4 33.4ZM63 31L55 40 50 48.4 52 47.8 57.4 40.8 63.6 33.4Z'),
 head:p(c.ink,'M38 16L62 16 62 34 55 47 50 49 45 47 38 34Z')+p(c.steel,'M39.8 18L60.2 18 60.2 33.4 54 45.4 50 47 46 45.4 39.8 33.4Z',5)+p(c.berg,'M39.8 18L48 18 48 46 46 45.4 39.8 33.4Z')+(f?p(c.night,'M39.8 23L60.2 23 60.2 30.6 53 32.6 52.6 43 47.4 43 47 32.6 39.8 30.6Z')+p(c.ember,'M42 25.2L58 25.2 57 28.4 43 28.4Z')+p(c.eye,'M52 24.4L57 24.4 56.4 29 52.4 29Z'):p(c.navy,'M43 21L57 21 56 40 50 44 44 40Z',3)),
 hat:p(c.ink,'M44 14L45.4 -11 54.6 -11 56 14Z')+[0,1,2,3,4].map(i=>turn(50,12.4-i*5.2,14.4-i*1.9,i%2?c.lit:i===2?c.c:c.gold)).join('')+p(c.ink,'M44.6 -10.4L55.4 -11 55 -7 45 -6.6Z')+p(c.cross,'M46 -9.6L54 -10 53.8 -8 46.2 -7.8Z'),
 gear:p(c.ink,'M71 60L82 58.6 87 82 84 90 75 91 71.6 84Z')+p(c.c,'M72.8 61.4L80.6 60.4 85 81.6 82.8 88 76.2 89 73.4 83.4Z',5)+p(c.l,'M72.8 61.4L76 61 78 88.6 76.2 89 73.4 83.4Z')+p(c.gold,'M74.6 86L84.4 84.6 83 88.4 76.2 89.4Z')+p(c.ink,'M69.6 -11L74 -12 75 40 82.4 40 81.4 -12 86 -11 85.4 46 83 62 72 62 69 46Z')+p(c.steel,'M71 -9.4L73 -9.8 74 44 82 44 80.8 58 73.4 60 70.6 45Z',5)+p(c.berg,'M71 -9.4L73 -9.8 74 44 73 58 70.6 45Z')+p(c.steel,'M82.6 -9.8L84.6 -9.4 84 45 82.6 52Z')+p(c.ice,'M76.4 -4L79.6 -4 79 40 77 40Z')+p(c.eye,'M77.4 2L78.6 2 78.4 36 77.6 36Z')+[2,12,22,32].map((y,i)=>turn(77.6,y,10.4,i%2?c.lit:c.gold)).join('')+p(c.ink,'M85 42L93 41 93 50 85 50Z')+p(c.gold,'M86 43.4L91.6 42.6 91.6 48.6 86 48.6Z')+p(c.eye,'M87.6 44.6L90.4 44.2 90.4 47 87.6 47Z')+p(c.ink,FIST)+p(c.navy,'M71.6 53.4L76 51.4 78 54.4 74 58.4 71.4 57Z')}
}
motion.longcoil={base:'spark',walk:'lope',stance:'stand',near:'upper',far:'shoot',fall:'topple',arrive:'drop',pastime:'survey',tempo:.86,heft:1.04,pace:164,tool:'cannon',hat:'band'}
crew.crossbar=(f,c)=>{ // The exchange itself: crossed gold crown, jack-field robe, four spare arms trailing live patch cords.
 const wing=s=>{const m=d=>s?flip(d):d,arm2=(d,w)=>rib(c.ink,m(d),w+2.6,w+.8)+rib(c.steel,m(d),w,w-1.4,3),plug=(x,y,k)=>p(c.ink,m(`M${x-5.4} ${y+5}L${x-6} ${y-4} ${x-2} ${y-6} ${x-1.6} ${y-13} ${x+1.8} ${y-13} ${x+2.2} ${y-6} ${x+6} ${y-4} ${x+5.4} ${y+5}Z`))+p(k,m(`M${x-3.8} ${y+3.4}L${x-4.2} ${y-3} ${x+4.2} ${y-3} ${x+3.8} ${y+3.4}Z`),1)+p(c.gold,m(`M${x-.6} ${y-5}L${x-.4} ${y-11.4} ${x+.6} ${y-11.4} ${x+.8} ${y-5}Z`)),joint=(x,y,r)=>disc(c.ink,s?100-x:x,y,r)+disc(c.gold,s?100-x:x,y,r-1.4)+disc(c.ink,s?100-x:x,y,r*.3)
  return rib(c.ink,m('M9 10Q-2 40 6 53'),4)+rib(s?c.d:c.l,m('M9 10Q-1.4 40 6 52'),2.2)
  +rib(c.ink,m('M19 1Q30 24 46 44'),3.4)+rib(s?c.l:c.cross,m('M19 1Q30 24 46 44'),1.7)
  +arm2('M46 50L27 58 7 56',5)+arm2('M46 46L24 38 9 12',6)+arm2('M46 43L33 26 20 4',5)
  +joint(27,57.6,4.6)+joint(24,38,5.4)+joint(33,26,4.6)+plug(9,11,s?c.d:c.c)+plug(20,3,c.ivory)+p(c.ink,m('M12 50L4 48 1 52 -5 52 -5 57 1 58 4 62 12 61Z'))+p(s?c.c:c.l,m('M10.4 51.6L5 50 3 53 3 57 5 60 10.4 59.4Z'))+p(c.gold,m('M2 53.6L-3.6 53.6 -3.6 55.8 2 56.2Z'))}
 const jacks=(y0,n)=>Array.from({length:n},(_,r)=>[0,1,2,3].map(i=>{const x=41.6+i*5.6,y=y0+r*6;return disc(c.ink,x,y,2)+disc((i*3+r*5)%4===0?c.ember:(i+r)%3?c.bronze:c.eye,x,y,1.1)}).join('')).join('')
 return{
 wingL:wing(0),wingR:wing(1),
 legF:leg(c,0,f,'greave',7.4),legN:leg(c,1,f,'greave',7.4),
 body:p(c.ink,'M36 38Q50 32 64 38L61 55 70 83 59 80 50 88 41 80 30 83 39 55Z',9)+p(c.c,'M37.6 40L62.4 40 59.4 55 67 80.4 58.6 77.6 50 85 41.4 77.6 33 80.4 40.6 55Z',10)+p(c.l,'M37.6 40L43 39 42 77 33 80.4 40.6 55Z',3)+(f?p(c.ink,'M38 42L62 42 62 76 50 82 38 76Z')+p(c.ivory,'M39.4 43.4L60.6 43.4 60.6 75 50 80.4 39.4 75Z',6)+p(c.tan,'M55 43.4L60.6 43.4 60.6 75 55 78Z')+jacks(48,5)+rib(c.cross,'M41.6 54Q46 72 58.4 60',1.7)+rib(c.d,'M47.2 48Q56 60 52.8 72',1.7):''),
 cape:f?p(c.d,'M39 36L30 41 25 56 21 76 29 72 34 80 38 58 43 46Z')+p(c.l,'M38 37.6L31.4 42 27 57 24 71.6 28.4 69 33 52 39.4 44.6Z',4)+p(c.d,'M61 36L69 41 73 55 76 74 68 71 64 78 61 58 57 46Z')+p(c.gold,'M21 76L29 72 34 80 34.8 76 29 68.4 21.8 72.4ZM76 74L68 71 64 78 63.6 74.4 68 67.6 75.4 70.6Z')
  :p(c.d,'M36 36L64 36 73 54 79 82 66 77 58 86 50 78 42 86 34 77 21 82 27 54Z')+p(c.c,'M37 37.6L63 37.6 71 54.4 76 78 66 73.4 58 82 50 74 42 82 34 73.4 24 78 29 54.4Z',11)+p(c.l,'M38 38.6L45 38.6 34 71 26.6 74.4 31 55Z')+p(c.gold,'M21 82L34 77 42 86 50 78 58 86 66 77 79 82 78.2 78.4 66 73.6 58 82 50 74.4 42 82 34 73.6 21.8 78.4Z'),
 off:off(c,'open',c.gold),arm:arm(c,'cap',c.gold),
 collar:p(c.ink,'M32 37L50 32 68 37 61 47 50 52 39 47Z')+p(c.gold,'M33.6 37.6L50 42 66.4 37.6 60 45.6 50 50 40 45.6Z',3)+p(c.lit,'M33.6 37.6L50 42 50 50 40 45.6Z')+(f?'':p(c.ink,'M39 44L61 44 63 68 50 73 37 68Z')+p(c.ivory,'M40.6 45.6L59.4 45.6 61.2 67 50 71 38.8 67Z',5)+p(c.tan,'M55 45.6L59.4 45.6 61.2 67 55 69.4Z')+jacks(49.6,3)+rib(c.cross,'M41.6 55.6Q50 70 58.4 55.6',1.7)),
 head:p(c.ink,'M46 20L27 3 34 -5 50 9 66 -5 73 3 54 20Z')+p(c.gold,'M48 18L29.4 3 34.2 -2.6 50 11.4 65.8 -2.6 70.6 3 52 18Z',4)+p(c.lit,'M48 18L29.4 3 34.2 -2.6 50 11.4 50 14Z')+[[31.6,-.6],[68.4,-.6]].map(([x,y])=>disc(c.ink,x,y,5)+disc(c.ember,x,y,3.4)+disc(c.eye,x-.6,y-.6,1.6)).join('')+p(c.ink,'M35 24Q38 11 50 11Q62 11 65 24L64 38 56 46 44 46 36 38Z')+p(c.ivory,'M37 25Q40 13 50 13Q60 13 63 25L62 37 55 44 45 44 38 37Z',6)+p(c.bone,'M37 25Q40 13 49 13L48 44 45 44 38 37Z')+p(c.c,'M47.4 9.6L52.6 9.6 53.6 24 50 27 46.4 24Z',2)+(f?p(c.night,'M37.6 25L50 28.6 62.4 25 61 34.6 53 35.6 50 40 47 35.6 39 34.6Z')+eyes(c,50,30,7,3.2,2.4):p(c.d,'M39 27L61 27 60 38 55 42 45 42 40 38Z',3)+p(c.gold,'M36.6 26L63.4 26 63.2 29.4 36.8 29.4Z',2))
  +[35,65].map((x,i)=>disc(c.ink,x,29,6.6)+disc(i?c.bronze:c.gold,x,29,5.2)+disc(c.c,x,29,3)+disc(c.l,x-.6,28.4,1.4)).join('')+(f?rib(c.ink,'M36 33Q38 43 46 41.6',3)+rib(c.gold,'M36.4 33Q38.6 41.8 45.6 41',1.3)+disc(c.ink,47,41.4,2.4):''),
 gear:shaft(c,44,90,3.6)+p(c.ink,'M71 47L71 41 66 41 66 29 71 29 71 19 81 19 81 29 92 29 92 41 81 41 81 47Z')+p(c.gold,'M72.8 45.4L72.8 39.4 67 39.4 67 30.8 72.8 30.8 72.8 20.8 79.2 20.8 79.2 30.8 90.2 30.8 90.2 39.4 79.2 39.4 79.2 45.4Z',5)+p(c.lit,'M72.8 45.4L72.8 39.4 67 39.4 67 30.8 72.8 30.8 72.8 20.8 75 20.8 75 33 69 33 69 37 75 37 75 45.4Z')+disc(c.ink,76,35,7)+disc(c.c,76,35,5.6)+disc(c.eye,75.6,34.6,3)+[[76,17.6],[66,35],[93,35]].map(([x,y])=>disc(c.ink,x,y,4.4)+disc(c.l,x,y,3)).join('')+grip(c)}
}
motion.crossbar={base:'loom',walk:'fly',stance:'hover',near:'swing',far:'whip',fall:'short',arrive:'swoop',pastime:'flutter',tempo:.9,heft:1,pace:192,tool:'lens',hat:'wings'}

// ---- Contract --------------------------------------------------------------
const FRONT='wingL wingR legF legN body cape off arm collar head hat gear grip'.split(' '),BACK='wingL wingR off legF legN body cape arm collar gear grip head hat'.split(' ')
export function paint(id,front,red){
 if(!Object.hasOwn(crew,id))return null
 const art=crew[id](!!front,red?RED:TEAL),out={}
 for(const name of front?FRONT:BACK)if(art[name])out[name]=art[name]
 return out
}
export {motion}
