// Mantle board art for ten new Bloom crew. Same knife, same pigment, same drifter rig.
// paint(id,front,red) -> {layer: svg fragment}. motion[id] names the base rig and the performance.
const INK='#102b35',DEEP='#0a1f28',NAVY='#1d4655',STEEL='#3a6a78',IVORY='#ead8b6',BONE='#f8ecd0',TAN='#c2a678',GOLD='#dcab55',AMBER='#b9782f',
 FROST='#bfe3de',ICE='#7fb4bb',SNOW='#e6f6ee',MOSS='#7d9659',FERN='#a5b877',PINE='#475f3d',PLUM='#5d4460',MAUVE='#8a6a86',EYE='#dffcf0',SUN='#ffe59a'
const TEAL={c:'#216467',l:'#438984',d:'#123e46'},RED={c:'#b0432c',l:'#d36747',d:'#76272a'}

// ---- Pigment ---------------------------------------------------------------
const n2=v=>+v.toFixed(2)
const seedOf=s=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return h>>>0}
const random=a=>()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
const fill=(c,d)=>`<path fill="${c}" d="${d}"/>`
// Flatten a drawn path (absolute M L Q Z) and let the knife wander a little.
function cut(d,amp=.2){
 const r=random(seedOf(d)),t=d.match(/[MLQZ]|-?\d*\.?\d+/g);let i=0,op='',x=0,y=0,sx=0,sy=0,out=''
 const num=()=>+t[i++]
 const run=(cx,cy,ex,ey)=>{
  const len=Math.hypot(cx-x,cy-y)+Math.hypot(ex-cx,ey-cy),m=Math.max(1,Math.round(len/1.7));let o=0
  for(let j=1;j<=m;j++){const k=j/m,u=1-k;let px=u*u*x+2*u*k*cx+k*k*ex,py=u*u*y+2*u*k*cy+k*k*ey
   if(j<m){const tx=u*(cx-x)+k*(ex-cx),ty=u*(cy-y)+k*(ey-cy),l=Math.hypot(tx,ty)||1;o=o*.4+(r()-.5)*2*amp;px-=ty/l*o;py+=tx/l*o}
   out+='L'+n2(px)+' '+n2(py)}
  x=ex;y=ey}
 while(i<t.length){
  if(/[MLQZ]/.test(t[i]))op=t[i++]
  if(op==='M'){x=sx=num();y=sy=num();out+='M'+x+' '+y;op='L'}
  else if(op==='L'){const ex=num(),ey=num();run((x+ex)/2,(y+ey)/2,ex,ey)}
  else if(op==='Q'){const cx=num(),cy=num(),ex=num(),ey=num();run(cx,cy,ex,ey)}
  else{if(Math.hypot(x-sx,y-sy)>.1)run((x+sx)/2,(y+sy)/2,sx,sy);out+='Z';op='M'}
 }
 return out
}
const F=(c,d,amp)=>fill(c,cut(d,amp))
const all=(...a)=>a.flat().join('')
// Dry bristles dragged from an edge.
function dry(c,x0,y0,x1,y1,bx,by,n){
 const r=random(seedOf([x0,y0,x1,y1,bx,by].join())),dx=x1-x0,dy=y1-y0;let d=''
 for(let i=0;i<n;i++){const t=(i+.2+r()*.6)/n,w=(.3+r()*.35)/n,k=.35+r()*.65,p=(q,e)=>n2(x0+dx*q+bx*e)+' '+n2(y0+dy*q+by*e);d+='M'+p(t-w,0)+'L'+p(t+w,0)+'L'+p(t+w*.3,k)+'Z'}
 return fill(c,d)
}
// A faceted round: never a perfect circle.
function gem(c,x,y,rx,ry=rx,n=11,turn=.2){
 const r=random(seedOf([x,y,rx].join()));let d=''
 for(let i=0;i<n;i++){const a=turn+i/n*Math.PI*2,k=.96+r()*.08;d+=(i?'L':'M')+n2(x+Math.cos(a)*rx*k)+' '+n2(y+Math.sin(a)*ry*k)}
 return fill(c,d+'Z')
}
// A tapered limb along its spine, with one lit plane and an optional pale tip.
function limb(pts,w,o={}){
 const {c=INK,l=NAVY,end=.5,pow=.8,tip,from=.06,to=.78,flip=1}=o,P=[],m=22,g=i=>pts[Math.max(0,Math.min(pts.length-1,i))]
 for(let j=0;j<=m;j++){const u=j/m*(pts.length-1),i=Math.min(pts.length-2,Math.floor(u)),t=u-i,[a,b,q,e]=[g(i-1),g(i),g(i+1),g(i+2)]
  P.push([0,1].map(k=>.5*(2*b[k]+(q[k]-a[k])*t+(2*a[k]-5*b[k]+4*q[k]-e[k])*t*t+(3*b[k]-a[k]-3*q[k]+e[k])*t*t*t)))}
 const at=(j,s)=>{const a=P[Math.max(0,j-1)],b=P[Math.min(m,j+1)],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1,h=(end+(w-end)*(1-j/m)**pow)/2;return n2(P[j][0]+dy/L*h*s)+' '+n2(P[j][1]-dx/L*h*s)}
 const strip=(j0,j1,s0,s1)=>{let d='';for(let j=j0;j<=j1;j++)d+=(j>j0?'L':'M')+at(j,s0);for(let j=j1;j>=j0;j--)d+='L'+at(j,s0+(s1-s0)*Math.min(1,(j1-j)/3,(j-j0+.6)/2));return d+'Z'}
 return fill(c,strip(0,m,1,-1))+(l?fill(l,strip(Math.round(m*from),Math.round(m*to),.82*flip,.05*flip)):'')+(tip?fill(tip,strip(Math.round(m*.74),m,1,-1)):'')
}
const limbs=(list,o)=>list.map(([w,...pts])=>limb(pts,w,o)).join('')
// Two hard, slanted eyes. drop is how far the inner corners fall.
const eyes=(x,y,gap,w,h,drop,c=EYE)=>[-1,1].map(s=>fill(c,`M${n2(x+s*gap)} ${n2(y+drop)}L${n2(x+s*(gap+w))} ${n2(y-drop*.6)}L${n2(x+s*(gap+w*.86))} ${n2(y+h*.55)}L${n2(x+s*(gap+w*.3))} ${n2(y+drop+h*.62)}Z`)).join('')
// Living grip: a tendril comes off the body and wraps the shaft at (74,57).
const coil=all(limb([[61,66],[67,64],[72,61],[79,58]],5.4,{end:3,l:NAVY}),limb([[69,54],[74,56.5],[80,54.5]],4,{end:1.6,l:STEEL}))
const pole=(top,c=INK,l=STEEL)=>all(F(c,`M72.4 ${top}L76 ${top}L79.6 91L77.6 93L75.6 91Z`,.12),F(l,`M73 ${top+3}L74.3 ${top+3}L76.6 86L75.9 86Z`,.08))
// A hard-jointed leg: straight tapered segments with a knuckle at every bend.
const joints=(pts,w,c=INK,l=NAVY)=>{let s='';for(let i=0;i<pts.length-1;i++){const [x,y]=pts[i],[X,Y]=pts[i+1],L=Math.hypot(X-x,Y-y)||1,a=w*(1-i/pts.length)/2,b=i===pts.length-2?.25:w*(1-(i+1)/pts.length)/2,nx=(Y-y)/L,ny=-(X-x)/L,q=(u,v,k)=>n2(u+nx*k)+' '+n2(v+ny*k)
 s+=fill(c,`M${q(x,y,a)}L${q(X,Y,b)}L${q(X,Y,-b)}L${q(x,y,-a)}Z`)+(i<pts.length-2?gem(c,X,Y,b*1.25,b*1.25,7):'')+(l?fill(l,`M${q(x,y,a*.75)}L${q(X,Y,b*.7)}L${q(X,Y,0)}L${q(x,y,0)}Z`):'')}return s}
const legs=(list,c,l)=>list.map(([w,...p])=>joints(p,w,c,l)).join('')

const crew={
 // Engorged tick: a vast tilted abdomen, a hard scutum, eight hooked legs, a barbed straw.
 tick(f,K){return {
  near:legs([[6,[42,48],[22,46],[9,60],[12,80]],[6,[42,52],[25,56],[18,70],[24,88]],[5.4,[45,56],[34,66],[32,78],[37,92]]]),
  far:legs([[5.6,[64,54],[80,66],[89,78],[86,93]],[5.4,[60,58],[69,70],[74,82],[71,94]]]),
  mid:legs([[5.4,[50,58],[47,70],[52,80],[47,94]],[5,[55,58],[60,70],[58,80],[62,90]]]),
  bowl:all(F(INK,'M30 46L72 44L74 60L60 72L46 71L32 62Z'),F(NAVY,'M34 52L46 54L48 68L38 62Z')),
  cap:all(F(K.d,'M7 45Q1 25 17 11Q34 -1 54 5Q74 13 76 34Q76 50 62 57Q42 65 24 60Q12 56 7 45Z'),F(K.c,'M8 44Q3 25 18 12Q34 1 53 6Q66 11 66 24L58 42L44 56L26 58Q13 55 8 44Z'),F(K.l,'M9 40Q6 24 19 13Q32 4 46 6L30 16L22 32L24 48L15 50Z'),dry(K.l,23,48,24,28,10,1,8),
   F(BONE,'M20 20L30 11L35 12L26 21L22 29Z'),
   F(IVORY,'M9 48L15 45L19 50L25 47L30 53L37 50L43 55L50 52L56 56L62 57Q42 65 24 60Q13 56 9 48Z'),F(TAN,'M43 55L50 52L56 56L62 57Q52 61 42 61.6Z'),
   F(K.d,'M34 14L37 13L36 30L33 42L31 41L33 29ZM48 9L51 10L50 24L48 24Z')),
  crest:all(F(TAN,'M40 38L48 25L62 22L75 29L80 43L72 53L55 54L43 49Z'),F(IVORY,'M41 38L49 26L62 23L64 36L58 53L44 48Z'),F(BONE,'M43 38L50 28L58 26L53 35L47 45Z'),F(K.c,'M62 27L67 36L62 47L57 36Z'),F(K.d,'M62 27L67 36L62 47Z'),f?'':F(TAN,'M45 47L58 51L74 47L70 52L56 53L46 50Z')),
  face:all(F(DEEP,'M43 52L56 48L72 51L73 62L64 73L52 73L43 63Z'),F(TAN,'M49 69L53 71L52 81L48 77ZM62 71L66 68L67 77L62 81Z'),eyes(58,58.4,2.4,9.4,4.2,2.4,SUN)),
  gear:all('<g transform="translate(64.6 66) rotate(-25)">',F(INK,'M-5 -6.4L7 -6.4L8.4 -3.6L14 -3.6L9.6 -11.4L25 -4.4L20.6 -11L37.6 0L20.6 11L25 4.4L9.6 11.4L14 3.6L8.4 3.6L7 6.4L-5 6.4Z'),F(BONE,'M7 -2.2L17 -2.2L13.4 -8L27 -2.6L24.6 -6.8L35 0L7 0Z'),F(TAN,'M7 2.2L17 2.2L13.4 8L27 2.6L24.6 6.8L35 0L7 0Z'),F(K.c,'M-4 -5L4.6 -5L4.6 5L-4 5Z'),F(K.l,'M-4 -5L4.6 -5L4.6 -1L-4 -1Z'),F(GOLD,'M4 -5.4L7 -5.4L7 5.4L4 5.4Z'),'</g>',limb([[53,70],[59,78],[69,77],[72,69]],4.6,{end:1.6,l:STEEL}))
 }},
 // Earthball with a torn star vent and far too wide a smile.
 puffball(f,K){const toe=(x,y)=>gem(TAN,x,y,3.6,2.6,9)+gem(IVORY,x-.6,y-.6,2.3,1.5,8);return {
  near:all(limb([[38,66],[30,74],[27,84]],9,{end:5}),toe(26,86.4),limb([[45,68],[40,80],[41,91]],8,{end:4.4}),toe(40.4,93)),
  far:all(limb([[64,66],[70,75],[71,85]],8.4,{end:4.6}),toe(72,87)),
  mid:all(limb([[53,68],[55,80],[53,92]],8.4,{end:4.4}),toe(53,94.4)),
  bowl:all(F(INK,'M22 58L80 58L74 72L62 80L40 80L27 72Z'),F(TAN,'M18 62L30 66L36 76L44 70L51 80L58 70L67 77L72 66L84 61L72 57L30 57Z'),F(IVORY,'M18 62L30 66L36 76L44 70L51 80L51 60L30 57Z')),
  cap:all(F(K.d,'M12 44Q11 24 26 14Q38 7 51 7Q66 7 77 15Q91 26 90 44Q89 60 76 68Q64 74 51 74Q37 74 25 67Q13 59 12 44Z'),F(K.c,'M13 44Q12 25 27 15Q38 8 51 8L62 22L64 44L54 64L36 70Q14 62 13 44Z'),F(K.l,'M14 42Q14 26 27 16Q34 11 43 10L31 24L25 42L30 60Q15 54 14 42Z'),dry(K.l,28,58,28,30,9,1,10),
   [[26,30,4.6],[36,20,3.8],[20,45,3.6],[41,33,3.4],[70,22,3.8],[79,36,4],[66,36,3],[83,50,3],...f?[]:[[52,46,5],[36,52,4],[66,56,4],[50,62,3]]].map(([x,y,r])=>F(IVORY,`M${x-r} ${y+r*.6}L${x-r*.2} ${y-r}L${x+r*.1} ${y+r}Z`,.08)+F(TAN,`M${x-r*.2} ${y-r}L${x+r} ${y+r*.5}L${x+r*.1} ${y+r}Z`,.08))),
  crest:all(F(TAN,'M30 14L37 1L43 9L51 0L58 9L67 1L72 15L62 21L51 23L40 21Z'),F(IVORY,'M30 14L37 1L43 9L51 0L51 23L40 21Z'),F(BONE,'M33 13L37 5L41 12L39 18Z'),F(DEEP,'M39 14L46 11L56 11L63 14L57 19L45 19Z'),gem(AMBER,47,13.6,2.6),gem(GOLD,54,14.4,3),gem(SUN,50.4,11.4,2.2)),
  face:all(F(DEEP,'M22 45L36 52L51 53L66 52L80 44L76 58L64 67L51 70L38 67L27 59Z'),F(BONE,'M27 49L36 53L33 58ZM38 53.4L46 54.4L42 60ZM48 54.4L56 54.4L52 61ZM58 54.4L66 53L62 60ZM68 52.4L76 48.6L71 58Z'),F('#7c3440','M40 66Q51 58 63 66L51 69.4Z'),F(DEEP,'M29 33L45 39L43 46L32 45ZM73 33L57 39L59 46L70 45Z'),F(SUN,'M31.6 36L43 40.4L41.4 44L34 43.4ZM70.4 36L59 40.4L60.6 44L68 43.4Z')),
  gear:all(limb([[60,70],[67,68],[73,61],[79,55]],5,{end:2.6}),limb([[75,57],[83,58],[87,63],[87,69]],2.6,{c:GOLD,l:0,end:2}),
   F(TAN,'M87 60L91 66L98 65L95 72L100 78L93 81L92 89L85 86L78 90L77 82L71 78L76 73L74 66L82 67Z'),F(IVORY,'M87 60L82 67L74 66L76 73L71 78L77 82L78 90L85 86L86 74Z'),gem(K.d,86,75.6,8,8,12),gem(K.c,85.2,75,6.6,6.6,12),gem(K.l,83,72.6,3.4,3.2,9),F(DEEP,'M83 69L87 67.4L90 70L87 72Z'),F(GOLD,'M70.6 57L76 53L79 57.6L73.6 62Z'))
 }},
 // An acorn barnacle: ridged volcano on its own rock, feather legs in the crater, an anchor.
 barnacle(f,K){return {
  near:limbs([[11,[34,66],[22,72],[15,80],[8,90]],[10,[42,70],[34,80],[32,87],[25,96]]],{end:3,pow:.6,tip:TAN}),
  far:limbs([[10,[64,68],[72,78],[74,86],[82,95]]],{end:3,pow:.6,tip:TAN}),
  mid:limbs([[11,[51,70],[53,80],[50,88],[46,98]]],{end:3,pow:.6,tip:TAN}),
  bowl:all(F(INK,'M13 62L88 62L90 72L78 82L64 80L52 86L36 81L24 83L12 73Z'),F('#596a68','M15 64L50 64L48 82L37 79L25 80L15 72Z'),F('#8d988c','M15 64L36 64L30 72L26 79L16 72Z'),F('#3b4e52','M50 64L86 64L87 71L77 79L64 77L52 83Z'),F(MOSS,'M20 74L28 72L33 78L25 80Z')),
  cap:all(F(INK,'M3 69L11 56L30 17L42 12L62 12L73 17L90 55L99 68L84 72L70 68L52 74L34 69L18 74Z'),
   F(K.l,'M5 68L13 56L31 19L37 16L30 44L20 72Z'),F(K.c,'M22 71L32 44L39 16L49 14L47 42L36 67Z'),F(IVORY,'M20 72L30 44L37 16L39.6 15.4L33 45L24 71Z'),F(K.c,'M38 67.6L49 42L51 14L60 14L58 42L66 67.6L52 72Z'),F(K.l,'M39 67L49.6 42L51 15L53 28L48 58L44 69Z'),F(IVORY,'M36 68L47 42L48 14L51 14L50 43L40 67Z'),
   F(K.d,'M61 14L70 17L84 48L82 70L70 66L61 42Z'),F(K.d,'M72 19L89 56L97 68L85 70Z'),F(TAN,'M60 14L62.6 14L63 41L72 66L69 67L59 42Z'),F(TAN,'M70 17L73 18L87 54L86 71L83 70L84 54Z'),dry(K.l,36,64,43,30,7,1,6),
   f?'':all(F(IVORY,'M30 52L36 47L42 52L40 59L32 59Z'),F(DEEP,'M33.6 53L36.4 50L39 53L36.6 57Z'),F(TAN,'M56 60L60 56L64 60L63 65L57 65Z'),F(DEEP,'M58.6 61L60.4 58.6L62 61L60.4 63Z'))),
  crest:all(gem(IVORY,51.6,17,23.4,7.4,16),gem(DEEP,51.6,16.6,19.4,5.2,16),
   limbs([[4.4,[43,19],[34,12],[24,8],[14,14]],[4.4,[60,19],[69,12],[79,8],[89,15]],[4.6,[46,19],[40,10],[34,4],[24,2]],[4.6,[57,19],[62,10],[69,4],[79,2]],[5,[51,20],[51,12],[48,6],[52,.6]]],{c:TAN,l:BONE,end:1,to:.96}),
   F(IVORY,'M20 8L15 4L23 7ZM28 9L23 13L26 8ZM31 3.4L29 .4L34 4ZM74 9L78 13L76 7ZM83 9L88 6L80 7ZM70 3.6L73 .6L67 5Z',0),
   F(IVORY,'M28.4 18L33 21L40 20.6L46 24L53 21.4L60 24L66 20.4L75 18L70 25L60 29L52 26L44 29L33 25Z'),F(TAN,'M53 21.4L60 24L66 20.4L75 18L70 25L60 29L52 26Z')),
  face:all(F(DEEP,'M20 50L42 56L64 49L60 60L43 66L25 60Z'),eyes(42,57,3.4,11.4,4.4,2.6,EYE)),
  gear:all(F(INK,'M74 42L80 42L81 78Q90 76 92 66L87 67L95 54L100 69L96 68Q94 86 78 93Q62 87 59 70L55 71L60 58L68 68L63.6 68Q66 76 74 78Z'),F(IVORY,'M75.6 44L77.6 44L78 90Q64 84 61.4 69L58 69L60.4 62L65 67L62.4 67Q66 79 76 80Z'),F('#8d988c','M78 44L79 44L79.6 80Q92 78 93.6 65.4L90 65.6L94.6 58L98 67L94.6 66.4Q92 84 78 90Z'),
   F(INK,'M64 46L91 45L91 51L64 52Z'),F(GOLD,'M65.6 47.4L89.6 46.6L89.6 49.6L65.6 50.4Z'),gem(INK,77,37,6.6,6.6,12),gem(GOLD,77,37,5,5,12),gem(K.d,77,37,2.6,2.6,9),limb([[58,64],[65,64],[72,60],[81,60]],5,{end:2,l:STEEL}))
 }},
 // A pitcher plant: one tall flared jug under a raised hood, eyes down in the throat, nectar on a hook.
 pitcher(f,K){return {
  near:limbs([[7,[42,64],[31,72],[23,80],[14,86]],[6,[44,68],[36,80],[34,88],[25,95]]],{c:PINE,l:MOSS}),
  far:limbs([[6.6,[60,66],[68,76],[70,86],[79,94]]],{c:PINE,l:MOSS}),
  mid:limbs([[8,[51,72],[53,84],[50,91],[43,98]]],{c:PINE,l:MOSS}),
  bowl:all(F(PINE,'M46 74Q28 78 14 66Q6 58 2 46Q16 46 28 54Q42 62 48 72Z'),F(MOSS,'M44 71Q28 72 16 62Q8 55 4 48Q18 50 28 57Q38 63 44 71Z'),F(FERN,'M34 63Q18 52 5 48Q14 57 24 60Z'),F(PINE,'M54 74Q70 80 82 72Q90 66 95 56Q82 56 72 62Q60 68 54 74Z'),F(MOSS,'M58 73Q70 76 81 69Q88 64 92 58Q80 60 58 73Z')),
  cap:all(F(K.d,'M27 27Q33 38 30 50Q26 64 34 75Q41 84 51 86Q62 84 68 75Q76 63 71 50Q68 38 75 27L51 34Z'),F(K.c,'M28 28Q35 40 32 51Q28 64 36 75Q42 83 51 85Q56 74 54 62Q58 44 55 34Z'),F(K.l,'M29 30Q36 41 33 52Q30 64 36 73Q42 70 41 60Q44 44 40 33Z'),dry(K.l,41,64,43,38,9,1,8),
   F(IVORY,'M46 34L52 35L50 48L54 60L51 72L52 85L47 84L45 71L49 60L45 47Z'),F(K.l,'M64 40L67 38L66 50L70 62L65 74L62 76L66 62L62 50Z'),
   f?'':all(F(GOLD,'M22 27Q24 20 36 21L66 21Q79 20 80 27Q78 34 66 35L51 38L36 35Q24 34 22 27Z'),F(SUN,'M23 27Q25 22 36 22L50 22L50 36L36 34Q25 33 23 27Z'),F(AMBER,'M30 22L33 34L36 35L34 22ZM42 22L43 36L46 36.6L46 22ZM56 22L56 36.6L59 36L60 22ZM68 21L66 35L69 34.6L72 21Z'))),
  crest:all(F(K.d,'M22 20Q16 8 30 3Q50 -3 72 3Q90 8 92 21Q78 14 62 15Q58 22 50 24Q40 22 38 15Q28 15 22 20Z'),F(K.c,'M23 18Q18 8 31 4Q50 -1 66 3L58 12Q56 20 50 23Q41 20 39 14Q29 13 23 18Z'),F(K.l,'M23 16Q20 8 31 5Q44 1 54 2L42 8L38 13Q29 12 23 16Z'),F(IVORY,'M49 1L53 1L52 12L50.6 22L48.6 12Z'),F(PINE,'M46 14L55 14L54 30L47 30Z'),F(MOSS,'M47 14L51 14L50.6 30L48 30Z'),F(GOLD,'M88 20Q93 26 89 29Q84 28 88 20ZM76 15Q80 20 77 22.6Q73 21 76 15Z')),
  face:all(F(AMBER,'M20 28Q22 18 36 19L66 19Q81 18 83 28Q80 38 66 39L51 43L36 39Q22 38 20 28Z'),F(GOLD,'M21 28Q23 19 36 20L52 20L51 42L36 38Q23 37 21 28Z'),F(SUN,'M22 26Q25 20.6 35 21L31 26L34 36Q23 34 22 26ZM40 36.4L45 37.6L45 40.4L39 38.6Z'),F(DEEP,'M26 28Q28 22.6 38 23L65 23Q75 22.6 77 28Q74 34 65 35L51 38L37 35Q28 34 26 28Z'),eyes(51,29,3,14,4,2.6,SUN),F(BONE,'M33 35L38 36L37 43ZM44 37L50 38.6L46.6 46ZM53 38.6L59 37L56.4 46ZM65 35.6L70 34.6L67 43Z')),
  gear:all(limb([[58,66],[70,66],[84,60],[93,46],[89,33],[79,35],[80,43]],7,{c:PINE,l:FERN,end:2.4,to:.94}),F(MOSS,'M88 56Q99 52 99 42Q90 44 88 56Z'),F(GOLD,'M78.6 42L82 42L81.6 50L79 50Z'),F(INK,'M80.6 46Q92 62 91 70Q89 81 80 81Q71 80 70 70Q71 61 80.6 46Z'),F(AMBER,'M80.6 50Q90 63 89 70Q87 79 80 79Q73 78 72 70Q73 62 80.6 50Z'),F(GOLD,'M80.6 50Q83 64 81 78Q73 78 72 70Q73 62 80.6 50Z'),F(SUN,'M79.4 56Q80 66 77 74Q73.6 70 75 65Z'))
 }},
 // Nest thief in profile: hooked beak, raked plume, barred tail, and an egg that is not its own.
 cuckoo(f,K){const quill=(pts,w)=>all(limb(pts,w,{end:w*.8,l:STEEL,to:.9}),[.42,.62,.82].map(t=>{const i=Math.min(pts.length-2,Math.floor(t*(pts.length-1))),u=t*(pts.length-1)-i,[a,b]=[pts[i],pts[i+1]],x=a[0]+(b[0]-a[0])*u,y=a[1]+(b[1]-a[1])*u,L=Math.hypot(b[0]-a[0],b[1]-a[1]),X=(b[1]-a[1])/L*w*.44,Y=-(b[0]-a[0])/L*w*.44;return F(IVORY,`M${n2(x+X)} ${n2(y+Y)}L${n2(x-X)} ${n2(y-Y)}L${n2(x-X-Y*.7)} ${n2(y-Y+X*.7)}L${n2(x+X-Y*.7)} ${n2(y+Y+X*.7)}Z`,0)}));return {
  near:all(quill([[34,56],[24,62],[14,72],[6,86]],10),quill([[38,58],[30,66],[22,78],[17,94]],10)),
  far:limbs([[6,[64,56],[68,66],[65,78],[72,90]]],{tip:GOLD}),
  mid:limbs([[7,[50,60],[52,72],[48,82],[40,93]],[5,[56,60],[58,72],[55,82],[58,92]]],{tip:GOLD}),
  bowl:all(F(INK,'M26 50L74 44L74 58L62 70L46 72L32 65Z'),F(NAVY,'M34 58L48 60L50 70L40 67Z')),
  cap:all(F(K.d,'M12 60Q14 40 32 28Q38 12 56 9Q74 9 80 24Q82 38 76 48Q70 62 54 67Q34 70 12 60Z'),F(K.c,'M34 28Q40 13 56 10Q68 10 74 18L64 28L66 42L52 54L34 44Z'),F(K.l,'M36 27Q42 14 55 11L48 22L46 34L37 36Z'),
   F(IVORY,'M80 32Q81 42 75 49Q69 61 54 66Q46 67 42 66Q56 58 62 46Q68 36 80 32Z'),F(TAN,'M78 40L75 49Q69 61 54 66L62 55Z'),F(K.d,'M62 48L73 45L72 48L61 51ZM56 56L69 52L67 55L54 59Z'),
   F(INK,'M8 63L20 42L36 32L54 40L58 50L48 63L44 56L36 70L31 60L22 72L19 62Z'),F(K.c,'M11 60L22 43L36 34L52 41L55 50L48 59L44 52L36 65L31 56L22 67L19 58Z'),F(K.l,'M12 58L23 44L36 35L42 38L30 47L28 55L21 62L19 55Z'),F(IVORY,'M19 58L22 67L31 56L36 65L44 52L48 59L55 50L56 53L48 62L44 56L36 69L31 60L22 71L18.6 62L11 63Z'),dry(K.l,34,48,48,42,3,8,6),
   f?'':all(F(AMBER,'M77 21Q92 20 97 37Q88 31 78 34Z'),F(GOLD,'M77 21Q90 21 96 34Q87 27 77 28Z'),F(DEEP,'M66 19L80 21L79 26L67 26Z'))),
  crest:all(F(INK,'M52 14Q40 2 18 4Q32 9 38 14Q24 12 12 20Q30 19 40 24Q30 24 22 32Q40 30 52 30L66 14Q60 4 42 0Q50 6 52 14Z'),F(K.c,'M52 16Q40 5 24 5Q36 10 43 17Q28 14 17 19Q32 18 45 24Q34 25 27 30Q42 28 52 28L62 14Q58 6 47 1.6Q53 8 52 16Z'),F(K.l,'M50 17Q40 7 28 6Q40 12 46 20ZM45 21Q32 16 21 18.6Q34 18 45 24Z'),F(IVORY,'M24 5L18 4L30 8L33 7.4ZM17 19L12 20L24 19.4L26 17.4ZM27 30L22 32L33 30L36 27.6Z',0)),
  face:all(F(DEEP,'M56 24L68 16L82 20L80 32L68 36L59 33Z'),F(AMBER,'M76 19Q94 18 98 40Q90 33 78 36L72 30Z'),F(GOLD,'M76 19Q92 19 97.4 37Q88 28 74 29Z'),F(SUN,'M78 20.6Q88 21 93 28Q86 25 78 25Z'),F(DEEP,'M75 30L88 30L79 32Z',0),gem(GOLD,67,26,6.2,6.2,11),gem(SUN,67,26,4.4,4.4,10),gem(DEEP,68.4,26.4,2.3,2.5,9),F(DEEP,'M58 18L76 22L74 25L60 22Z')),
  gear:all(limb([[56,64],[62,74],[72,84],[84,83]],6,{end:2.6,l:STEEL}),F(INK,'M68 63Q69 48 80 46Q92 48 93 63Q92 77 81 78Q69 77 68 63Z'),F(TAN,'M70 63Q71 50 80 48Q90 50 91 63Q90 75 81 76Q71 75 70 63Z'),F(IVORY,'M70 63Q71 50 80 48L85 56L82 70L79 76Q71 74 70 63Z'),F(BONE,'M72 60Q73 52 79 50L78 58L74 66Z'),F(K.c,'M80 53L84 52L85 57L81 57ZM84 62L89 60L88 66ZM75 66L79 64L79 68Z'),F(K.d,'M86 55L88 57L87 59ZM80 60L82 61L80 62.6ZM73 57L75 56L75 59Z'),
   F(AMBER,'M62 70L72 73L81 70L90 73L99 67L93 82L82 88L70 84Z'),F(GOLD,'M62 70L72 74L81 71.6L90 74L99 67L95 74L81 78L68 77Z'),F(INK,'M66 75.6L80 79L95 75L94 77L80 81.4L67 78ZM70 82L82 85.4L91 81.4L90 83L82 87L71 84Z'))
 }},
 // Plague fly: glass wings, enormous eyes, a hanging striped abdomen, and a syringe.
 vector(f,K){return {
  near:legs([[4.6,[44,50],[28,54],[18,68],[22,82]],[4.2,[45,53],[34,64],[30,78],[36,90]]],INK,STEEL),
  far:legs([[4.4,[60,50],[72,62],[70,78],[76,92]]],INK,STEEL),
  mid:all(F(INK,'M42 50L61 50L65 62L62 76L53 88L46 98L45 86L41 74L39 61Z'),F(K.c,'M41 58L52 60L51 66L40.6 64Z'),F(K.d,'M52 60L64 58L64 64L51 66Z'),F(GOLD,'M41.4 68L51 70L51 75.6L43 74Z'),F(AMBER,'M51 70L63 68L61 74L51 75.6Z'),F(K.c,'M44.4 78L50.6 79.4L50 84L45.6 83Z'),F(K.d,'M50.6 79.4L59.6 77.6L56 82.4L50 84Z'),F(IVORY,'M47 87L52 87L47 96Z')),
  bowl:all(F(INK,'M34 40L68 40L66 53L58 61L45 61L36 53Z'),F(NAVY,'M37 48L48 51L48 59L41 55Z')),
  cap:all(F(K.d,'M28 46L33 30L43 21L60 21L70 30L75 46L66 53L52 58L37 53Z'),F(K.c,'M29 46L34 31L44 22L53 22L56 36L52 56L38 52Z'),F(K.l,'M30 45L35 32L45 23L42 34L42 48L36 50Z'),dry(K.l,42,48,43,32,6,1,6),F(IVORY,'M28 46L38 50L52 54L66 50L75 46L66 56L52 61L37 56Z'),f?'':all(F(IVORY,'M52 24L57 38L52 52L47 38Z'),F(TAN,'M52 24L57 38L52 52Z'))),
  wingL:all(F(INK,'M45 36Q30 32 16 20Q8 12 1 1Q24 2 38 14Q48 24 50 34Z'),F(ICE,'M44 34Q30 30 18 20Q10 13 4 3Q24 5 37 16Q46 25 48 33Z'),F(FROST,'M40 30Q26 25 5 4Q24 7 36 17Z'),F(INK,'M44 40Q26 44 14 40Q7 36 2 28Q22 24 34 29Q42 33 46 38Z'),F(ICE,'M42 38.6Q26 42 15 38Q9 35 5 29.4Q22 27 33 31Z'),F(FROST,'M38 36Q22 36 6 30Q22 28 32 31.6Z'),
   F(K.c,'M20 14L27 16L26 22ZM30 18L37 23L33 26ZM16 33L23 33L22 37Z')),
  wingR:all(F(INK,'M58 36Q74 32 86 20Q94 12 99.6 1Q78 2 65 14Q55 24 53 34Z'),F(ICE,'M59 34Q73 30 84.6 19Q92 12 97 3Q78 5 66 16Q57 25 55 33Z'),F('#4f8795','M59 34Q73 30 84.6 19Q92 12 97 3Q80 22 58 33Z'),F(INK,'M59 40Q76 44 88 40Q95 36 99.6 28Q80 24 69 29Q61 33 57 38Z'),F(ICE,'M61 38.6Q76 42 87 38Q93 35 97 29.4Q80 27 70 31Z'),F('#4f8795','M61 38.6Q76 42 87 38Q93 35 97 29.4Q80 36 61 38Z'),
   F(K.c,'M80 14L74 16L74 22ZM70 19L64 23L68 26ZM86 33L79 33L80 37Z')),
  crest:all(F(INK,'M44 38L46 24L52 16L58 24L60 38L52 44Z'),F(K.l,'M46 37L48 25L52 19L52 42Z'),F(K.d,'M52 19L56.4 25L58 37L52 42Z')),
  face:all(F(DEEP,'M36 44L52 40L68 44L64 58L52 66L40 58Z'),F(DEEP,'M49 60L55 60L53 76L51 76Z'),F(TAN,'M51 63L53 63L52 75Z',0),F(GOLD,'M29 42L38 36L48 44L48 55L40 60L31 54ZM75 42L66 36L56 44L56 55L64 60L73 54Z'),F(EYE,'M31 43L38 38L46 45L46 54L40 57.6L33 53ZM73 43L66 38L58 45L58 54L64 57.6L71 53Z'),F(ICE,'M38 48L46 47L46 54L40 57.6L34 53.4ZM66 48L58 47L58 54L64 57.6L70 53.4Z'),F(DEEP,'M29 40L50 47L49 51L30 45ZM75 40L54 47L55 51L74 45ZM40 49L45 50L44 55L40 54ZM64 49L59 50L60 55L64 54Z')),
  gear:all(F(INK,'M58 57L64 51L68 55.6L73 50L89 66L82.6 73L99 91L98 93L80 75.6L74 82L57.6 66L63 60.6Z'),F(GOLD,'M60 57L64 53.4L69 58.6L65.4 62ZM73 53L86.6 66.6L84.4 69L70.6 55.4Z'),F(FROST,'M69 57L83 71L75 79L61 65.4Z'),F(SNOW,'M69 57L73 61L64.6 68.8L61 65.4Z'),F(K.c,'M73 61L83 71L75 79L64.6 68.8Z'),F(K.l,'M73 61L76 64L67.6 71.8L64.6 68.8Z'),F(INK,'M76 64L77.4 65.4L74 68.6L72.6 67.2ZM79.4 67.4L80.8 68.8L77.4 72L76 70.6Z'),F(BONE,'M80.6 73L82.4 71.4L98.6 92.4Z',0),limb([[56,60],[60,72],[66,77],[74,71]],4.2,{end:1.4,l:STEEL}))
 }},
 // Two organisms, one body: a ruffled crimson or teal host and the pale one that moved in.
 lichen(f,K){return {
  near:limbs([[8,[38,54],[27,62],[20,72],[24,85]],[5,[42,58],[36,70],[37,80],[31,91]]],{tip:K.c}),
  far:limbs([[7,[66,58],[71,68],[68,79],[75,90]]],{c:PINE,l:FERN,tip:FROST}),
  mid:limbs([[8,[49,60],[52,72],[48,83],[41,95]],[5,[57,62],[60,74],[58,84],[63,94]]],{c:PINE,l:MOSS}),
  bowl:all(F(INK,'M16 50L52 50L54 74L38 74L22 66Z'),F(NAVY,'M20 54L34 58L36 72L25 65Z'),F(PINE,'M50 54L86 56L78 70L64 78L52 74Z'),F(MOSS,'M52 58L64 60L62 75L54 72Z')),
  cap:all(F('#4d7a70','M44 58Q42 42 54 35Q66 29 80 34Q94 41 97 55L90 53L88 62L80 57L75 66L67 59L60 66L54 59L48 64Z'),F(ICE,'M45 57Q44 43 55 36Q66 31 78 35L70 43L72 54L67 57L60 63L54 57L48 61Z'),F(FROST,'M46 54Q46 43 56 37Q62 34 70 34L60 42L59 52L54 55L49 58Z'),F(SNOW,'M56 40L64 36L68 38L61 42ZM76 42L82 41L84 46L78 47Z'),F(GOLD,'M68 45L72 43L74 48L70 50ZM84 50L88 49L89 53L85 54Z'),
   F(K.d,'M2 56Q0 44 9 39Q6 28 18 25Q26 14 40 18Q54 16 57 28Q65 34 60 44L62 56L53 53L49 62L41 55L34 64L27 56L18 63L13 55Z'),F(K.c,'M3 54Q2 45 11 40Q8 29 19 26Q27 15 40 19L48 22L42 32L46 42L42 52L34 60L27 53L18 59L13 52Z'),F(K.l,'M4 51Q4 45 13 41Q10 30 20 27Q26 19 36 19L26 30L28 38L18 44L18 54L13 49Z'),F(K.l,'M34 31L46 25L55 31L46 35L38 38Z'),dry(K.l,19,54,24,42,10,2,6),F(IVORY,'M2 56L13 52L18 60L27 53L34 61L42 52L49 59L53 50L62 56L53 56L49 65L41 58L34 67L27 59L18 66L13 58Z'),F(IVORY,'M30 39L41 36L52 39L58 36L52 43L41 40L31 43Z')),
  crest:all(limbs([[8,[34,30],[31,20],[24,12],[23,2]],[5.6,[30,19],[20,17],[12,11],[8,3]],[5,[27,14],[33,9],[36,2]],[4.6,[19,17],[11,19],[4,16]]],{c:TAN,l:BONE,end:1.4,to:.95}),limb([[60,38],[62,28],[59,20]],5,{c:PINE,l:FERN,end:3.4}),F('#4d7a70','M50 9L68 8L64 18L59 22L54 18Z'),F(FROST,'M50 9L60 8.6L59 21L54 18Z'),gem(GOLD,59,8.8,9,2.6,12),gem(AMBER,59,9.2,6,1.4,10)),
  face:all(F(DEEP,'M15 57L32 60L48 56L44 69L33 73L21 68Z'),eyes(32,63,1.8,8.4,3.8,2,EYE),F(DEEP,'M50 58L62 61L74 58L70 69L61 72L53 68Z'),F(SUN,'M53 61.6L60 64L58.6 67L54.4 66ZM71 61.6L64 64L65.4 67L69.6 66Z')),
  gear:all(F(INK,'M78.6 44L83 44L85.6 93L83.6 96L81.4 93Z'),F(STEEL,'M79.6 50L80.8 50L83.4 90L82.4 90Z'),gem(INK,81,40,14.6,14.6,15),gem(GOLD,81,40,13,13,15),F(FROST,'M84 29.6Q92 32 91.4 40Q91 50 79 50.4L82 45L78 40L84 35Z'),F(ICE,'M91.4 40Q91 50 79 50.4L82 45Q88 46 91.4 40Z'),F(K.c,'M82 29.6Q71 30 70.6 40Q71 49 77 50.4L80 45L76 40L82 35Z'),F(K.l,'M79 30.6Q72 32 71.6 40L75 37L79 34Z'),F(DEEP,'M82 29.6L84 29.6L84.4 35L79 40L82.6 45L79.4 50.4L77 50.4L80 45L76 40L82 35Z'),F(BONE,'M78.6 33L86.6 34.6L86 36.4L78.2 34.8ZM75.4 42L84 43.4L83.6 45.2L75 43.8Z',0),F(GOLD,'M78 53L84.6 53L84.8 57L78.2 57Z'),limb([[66,68],[72,71],[78,67],[86,63]],5,{end:1.8,l:STEEL}))
 }},
 // Cordyceps in a borrowed skull: one enormous fruiting stalk, taut strings for limbs, a puppet on a cross.
 cordyx(f,K){return {
  near:limbs([[4,[41,52],[33,62],[31,76],[27,93]],[3.4,[38,52],[24,60],[20,72],[14,86]]],{l:MAUVE,tip:AMBER}),
  far:limbs([[4,[60,54],[63,66],[62,80],[66,94]]],{l:MAUVE,tip:AMBER}),
  mid:all(F(K.d,'M38 52L64 52L66 68L61 88L56 82L51 97L45 82L39 90L35 70Z'),F(K.c,'M38 53L52 53L51 95L46 80L39.6 87L36 70Z'),F(K.l,'M38 54L43 55L42 80L39.6 86L36.4 70Z')),
  bowl:all(F(INK,'M32 44L70 44L68 58L58 66L44 66L34 58Z'),F(K.d,'M24 60L30 46L72 46L78 59L64 57L51 66L37 58Z'),F(K.c,'M25 59L31 47L51 47L51 64L37 57Z'),F(IVORY,'M24 60L37 57L51 64L64 56L78 59L65 61L51 70L37 62Z')),
  cap:f?all(F(INK,'M24 30L33 19L44 16L52 21L60 16L69 19L76 30L74 44L64 53L60 62L51 57L42 62L38 53L27 44Z'),F(IVORY,'M26 30L34 21L43 18L51 23L51 55L43 59L40 51L29 43Z'),F(TAN,'M51 23L60 18L68 21L74 30L72 43L62 51L59 59L51 55Z'),F(BONE,'M28 30L35 22L42 20L38 30L32 38Z'),F(PLUM,'M44 17L52 21L59 17L56 26L52 34L48 26Z')):
   all(F(INK,'M24 30L33 19L44 16L52 21L60 16L69 19L76 30L74 44L64 54L51 59L38 54L27 44Z'),F(IVORY,'M26 30L34 21L43 18L51 23L51 56L39 52L29 43Z'),F(TAN,'M51 23L60 18L68 21L74 30L72 43L63 52L51 56Z'),F(BONE,'M28 30L35 22L42 20L38 30L32 38Z'),F(PLUM,'M44 17L52 21L59 17L57 30L54 44L51 50L49 40L46 30Z'),F(MAUVE,'M44 17L52 21L51 48L49 40L46 30Z')),
  crest:all(limb([[43,24],[33,18],[26,20],[20,15]],5,{c:PLUM,l:MAUVE,end:3.4}),gem(AMBER,19,14.4,4,3.6,9),limb([[60,24],[68,17],[69,10]],5,{c:PLUM,l:MAUVE,end:3.4}),gem(AMBER,69,8.6,4,4.4,9),
   limb([[52,34],[49,25],[53,17],[47,10],[38,7]],11,{c:PLUM,l:MAUVE,end:7,to:.96}),
   F(AMBER,'M46 14Q38 20 26 14Q14 9 9 1Q24 -1 36 2Q46 4 49 9Z'),F(GOLD,'M46 11Q36 15 25 10Q16 6 11 2Q25 1 36 3.4Q44 5 46 11Z'),[[18,4.4],[25,6.4],[32,8],[39,9.4],[27,11.6],[35,13]].map(([x,y])=>F(K.d,`M${x-1.7} ${y}L${x} ${y-1.6}L${x+1.8} ${y+.2}L${x} ${y+1.7}Z`,0)),F(SUN,'M14 2.4Q26 1.6 36 4.4Q26 4.6 14 2.4Z')),
  face:all(F(DEEP,'M29 30L39 32L48 41L45 48L35 44L30 38ZM72 30L62 32L54 41L57 48L66 44L71 38Z'),gem(AMBER,39.4,39.4,3.2,3.2,9),gem(SUN,39.4,39.2,1.7,1.7,8),gem(AMBER,62,39.4,3.2,3.2,9),gem(SUN,62,39.2,1.7,1.7,8),F(BONE,'M41 55L46 60L49 72L42 66ZM61 55L56 60L53 72L60 66Z'),F(TAN,'M61 55L58 60L53 72L60 66Z')),
  gear:all(F(TAN,'M67.4 47L68.4 47L73.4 75L72.6 75ZM94 47L95 47L89.4 75L88.6 75ZM80.4 48L81.6 48L81.4 66L80.6 66Z',0),F(INK,'M66 35L72.4 34.6L72.8 40.6L78 39L84 38.8L90.6 39.6L90.2 33.6L96.6 33.2L97.4 51.4L91 51.8L90.8 46.4L85 47.6L79 47.8L73 47.4L73.4 52.8L67 53.2Z'),F(GOLD,'M67.6 36.4L71 36.2L71.8 51.4L68.4 51.6Z'),F(AMBER,'M91.8 35.2L95.2 35L95.8 49.8L92.4 50Z'),F(GOLD,'M71.4 42L81.6 40.4L81.8 46L71.6 46Z'),F(AMBER,'M81.6 40.4L92 41L92.2 45L81.8 46Z'),
   F(INK,'M75.4 67L81 63.4L87 67L86.4 73L91.6 75L90.6 79L86 78L87.6 95L82.6 96L81 87L79 96L74.4 95L76 78L71.4 79L70.4 75L75.8 73Z'),F(IVORY,'M77 68L81 65.4L81 85L78 93.4L76 93L78 76L72.6 77L72 75.8L77.4 74Z'),F(TAN,'M85.4 68L81 65.4L81 85L84 94L86 93.4L84 76L89.4 77L90 75.8L84.8 74Z'),F(DEEP,'M78 69L80.4 70.4L79 71.4ZM84.4 69L82 70.4L83.4 71.4Z',0),limb([[60,64],[66,62],[72,56],[82,53]],4.6,{end:1.8,l:STEEL}))
 }},
 // Gulper eel in profile: a lid of a head thrown wide, a sagging pouch with a passenger, a lamp on its tail.
 gulper(f,K){return {
  near:all(limbs([[8,[30,68],[20,76],[16,86],[7,95]]],{tip:K.l}),F(K.d,'M20 56L2 62L10 68L3 76L22 74Z'),F(K.l,'M20 58L6 62.6L20 65Z')),
  far:limbs([[8,[66,72],[72,82],[70,90],[78,98]]],{tip:K.l}),
  mid:limbs([[9,[46,76],[49,86],[44,93],[35,99]]],{tip:K.l}),
  bowl:all(F(DEEP,'M8 46L24 34L66 24L74 34L79 50L40 58L14 54Z'),f?F('#4a2333','M20 44L62 29L68 38L71 50L40 54Z'):'',F(INK,'M8 44L20 40L87 47L90 54Q91 74 72 86Q52 96 32 87Q10 76 8 44Z'),f?F('#4a2333','M20 44L84 49L78 60L50 64L28 58Z'):'',F(PLUM,'M11 50L28 58L50 63L74 60L87 54Q88 72 71 83Q52 93 34 85Q14 75 11 50Z'),F(MAUVE,'M11 50L28 58L42 62L38 74L42 87Q15 80 11 50Z'),
   f?all(F('#7c3440','M34 57Q50 48 70 57L50 62Z'),F(BONE,'M80 56L82 47L86 54ZM71 59.6L74 50L78 57.6ZM61 61.6L64 53L68 60ZM51 62.6L54 55L58 62ZM41 61.4L44 54L48 62ZM31 58.6L34 52L38 60Z')):F(K.c,'M22 52L40 56L62 58L82 54L72 66L50 70L32 64Z'),
   gem(DEEP,43,73.4,14,9.6,15),gem(ICE,43,73.4,12.2,8,15),F(FROST,'M31.6 72Q34 66 44 65.8L38 80Q32 78 31.6 72Z'),F(INK,'M35 80.4Q35 70 43 69.4Q51 70 51 80.4Q43 83 35 80.4Z'),F(BONE,'M38.6 74L42 75.4L41 77.6L38.4 76.4ZM47.6 74L44.4 75.4L45.4 77.6L47.8 76.4Z',0),F(SNOW,'M46 66.6L51 68.6L53 72L49 70Z')),
  cap:all(F(INK,'M4 48L8 32Q18 16 40 11L74 3L92 7L97 16L90 25L70 33L44 41L24 48L10 53Z'),F(K.d,'M6 47L10 33Q20 18 41 13L74 5L90 9L94 15L88 22L68 30L42 38L22 45L11 50Z'),F(K.c,'M6 46L10 33Q20 18 41 13L74 5L86 8L70 15L48 24L30 36L18 45L11 49Z'),F(K.l,'M9 42L12 34Q21 20 41 15L62 10L42 22L26 32L16 42Z'),dry(K.l,20,38,46,20,5,5,8),
   f?F(BONE,'M89 23L84 24.8L88.6 34ZM79 26.6L73 29L78 39ZM68 30.6L62 32.4L66 43ZM56 34.4L50 36.4L54 46ZM44 38.4L38 40.4L42 49ZM33 42L28 44L31 51Z'):F(IVORY,'M94 16L88 23.6L68 31.4L42 39.4L22 46.4L11 51L22 41L44 33L70 24Z'),F(IVORY,'M10 51L22 46L44 38.6L68 30.6L88 23L94 16L92 22L70 32L44 41L24 47.6L11 53Z')),
  crest:all(F(K.d,'M18 28L12 10L26 14L28 1L42 9L49 0L58 11L42 16L28 22Z'),F(K.l,'M19 25L14 12L26 16L24 21ZM29 18L30 4L41 11L38 14ZM44 13L49 3L55 11Z'),F(INK,'M17 29L30 20L44 14.6L59 10L60 13L45 18L31 24L20 33Z')),
  face:all(gem(INK,73,14.6,6.4,6,11),gem(GOLD,73,14.6,5,4.6,11),gem(SUN,72.4,14,3.4,3,9),F(DEEP,'M72.6 11L75 14.6L73 18.4L71 14.6Z'),F(INK,'M64 9L82 11.6L80 13.6L65 12.4Z'),F(DEEP,'M88 10L91 12L89 13.6Z')),
  gear:all(limb([[64,76],[78,82],[91,78],[96,64],[93,49],[84,43]],10,{end:3,l:K.c,to:.94}),F(INK,'M94 72L100 76L98 84L88 82Z'),F(K.l,'M95 75L98.4 77L96.6 81.6L91 80.4Z'),F(GOLD,'M84 38L89 44L84 50L79 44Z'),gem(INK,80,42,8.4,8.4,12),gem(GOLD,80,42,6.8,6.8,12),gem(EYE,79.4,41.4,4.6,4.6,10),gem(BONE,78,40,1.9))
 }},
 // The mushroom that was always there: a flopped nightcap, a closed cloak, and a candle-snuffer.
 nightcap(f,K){return {
  near:limbs([[6,[40,60],[32,72],[31,84],[22,95]]],{l:PLUM}),
  far:limbs([[6,[60,62],[65,74],[64,84],[71,95]]],{l:PLUM}),
  mid:limbs([[7,[50,66],[52,78],[49,89],[43,99]]],{l:PLUM}),
  bowl:all(F(INK,'M33 52L70 52L75 72L78 87L69 82L63 91L55 83L47 92L40 83L31 90L26 85L29 70Z'),F(PLUM,'M34 56L51 60L49 87L41 79L31.6 86.6L28.6 84L31 70Z'),F(MAUVE,'M34 57L39 60L37 78L31 85L29.4 83L32 70Z'),F('#3c2f4a','M52 60L69 55L73 73L75 83L68.6 78.6L62.6 87L55 79.4L51 84Z'),F(GOLD,'M48 66L54 66L56 70L52 75L47 70Z')),
  cap:all(F(INK,'M22 60L82 59L72 67L62 70L51 66L41 70L31 66Z'),F(TAN,'M25 60L79 59L71 65L63 68L51 63L40 68L32 64Z'),F(INK,'M35 60L36.4 60L37 67L35.6 66ZM45 58L46.4 58L46 66L44.6 66ZM56 58L57.4 58L58 66L56.6 65.6ZM68 58L69.4 58L68.4 66.4L67 66.6Z',0),F(K.d,'M20 61Q22 40 35 25L44 12L60 9L70 24Q80 40 83 60L73 54L63 61L51 55L40 62L30 55Z'),F(K.c,'M21 60Q24 40 36 26L45 13L54 11L55 30L52 53L40 60L30 53Z'),F(K.l,'M22 57Q26 40 37 27L44 17L43 32L36 44L33 53L29 51Z'),dry(K.l,35,51,42,32,8,1,7),
   F(IVORY,'M20 61L30 53L40 60L51 53L63 59L73 52L83 60L73 56L63 62.6L51 56.6L40 63.6L30 56.6Z'),F(GOLD,'M66 34Q58 32 57 40Q58 49 67 49Q61 45 61.6 40.6Q62 36 66 34Z'),F(GOLD,'M43 34L44.6 38L48.4 39.4L44.6 41L43 45L41.6 41L37.8 39.4L41.6 38Z')),
  crest:all(F(K.d,'M42 24Q42 6 56 2Q64 3 68 14L70 27L56 23Z'),F(K.d,'M66 14Q60 0 42 1Q22 3 12 22L10 33L17 32Q28 17 44 18L60 26Z'),F(K.c,'M62 10Q54 2 42 3Q24 5 14 22L12 30L17 28Q28 13 46 14L58 20Z'),F(K.l,'M56 7Q50 3 42 4.4Q26 7 17 20Q30 9 44 9Z'),F(K.d,'M42 22Q52 17 60 21L70 27L69 31Q56 22 42 26Z'),F(BONE,'M50 7L55 6L58 10L54 13L50 11ZM33 8L37 7L38 11L34 13ZM60 13L64 14L65 18L61 18Z'),F(INK,'M12.6 29L14.4 29L13.6 40L12.2 40Z'),F(INK,'M17 36Q4 34 3 46Q4 58 17 57Q21 55 21 52Q12 53 12 46Q12 41 20 41Q20 38 17 36Z'),F(GOLD,'M16 38Q6 37 5 46Q6 56 17 55Q10 53 10 46Q10 40 16 38Z'),F(SUN,'M13 39Q7 40 6.6 46Q7 50 9 52Q7 43 13 39Z')),
  face:all(F(DEEP,'M31 58L41 64L51 58L63 63L72 57L68 70L59 75L51 77L42 75L34 70Z'),F(SUN,'M37 65.4L49 68L45.6 71.4L40 70ZM66 64.6L54 68L57.4 71.4L63 69.6Z'),F(DEEP,'M36 64L50 67L49 68.6L37 66.6ZM67 63.4L53 67L54 68.6L66 66Z',0)),
  gear:all(F(INK,'M70 83L82 32L86 33L74.4 85L71 88Z'),F(GOLD,'M73 80L83 35L84.4 35.4L74.4 81Z'),F(INK,'M80 35L84 20L90 18L92 24L88 36Z'),F(INK,'M84 14L96 17L100 39L92 43L80 40L77 33Z'),F(IVORY,'M85.4 16.4L90.4 17.6L88 40.4L81.6 38.4L79 33.4Z'),F(TAN,'M90.4 17.6L94.8 18.8L98 38L92 41L88 40.4Z'),F(GOLD,'M78.4 32L98 36.6L98.4 40L92 42L81 39Z'),gem(GOLD,90,14.6,3,3,9),
   limb([[78,58],[84,62],[89,66],[91,77]],1.8,{c:STEEL,l:0,end:1.6}),[[85,62.6,3.4],[90,70,3.8],[91,79.4,4.6]].map(([x,y,q])=>all(gem(INK,x,y,q+1.2,q+1.2,10),gem(K.c,x,y,q,q,10),gem(K.l,x-.8,y-.9,q*.5,q*.5,8))),limb([[62,70],[68,68],[74,64],[82,60]],5,{end:1.8,l:STEEL}))
 }},
}
const drifter=[['near','far','mid','bowl','cap','crest','face','gear'],['near','far','mid','bowl','cap','crest','gear']]
export function paint(id,front,red){
 if(!Object.hasOwn(crew,id))return null
 const art=crew[id](!!front,red?RED:TEAL),out={}
 if(id==='vector'){out.wingL=art.wingL;out.wingR=art.wingR}
 for(const name of drifter[front?0:1])out[name]=art[name]
 return out
}

// Performances use only clips whose moving parts a drifter has: no legs, sleeves or wings to miss.
export const motion={
 // Low and quick, no bounce: it scuttles, stabs, and pops like what it is.
 tick:{base:'leech',walk:'glide',stance:'drift',near:'bite',far:'spit',fall:'burst',arrive:'seed',pastime:'twist',tempo:1.2,heft:.9,pace:215,tool:'fang',hat:'curl'},
 // Bobs like a toy, breathes out its spores, dies the way everyone fears.
 puffball:{base:'brood',walk:'pulse',stance:'drift',near:'bite',far:'exhale',fall:'burst',arrive:'bud',pastime:'throb',tempo:1.22,heft:.94,pace:145,tool:'spores',hat:'shell'},
 // The slowest thing on the board. Drags its rock, raps its anchor.
 barnacle:{base:'wisp',walk:'glide',stance:'drift',near:'bite',far:'spit',fall:'wilt',arrive:'bud',pastime:'rap',tempo:.7,heft:1.18,pace:120,tool:'lens',hat:'bud'},
 // Hardly travels. Sways, whips the hook, then exhales something sweet.
 pitcher:{base:'maw',walk:'pulse',stance:'drift',near:'lash',far:'exhale',fall:'wilt',arrive:'bud',pastime:'peer',tempo:.8,heft:1.08,pace:138,tool:'fang',hat:'shell'},
 // Swoops in, pecks, and shakes out its feathers as if nothing happened.
 cuckoo:{base:'grafter',walk:'swim',stance:'drift',near:'bite',far:'spit',fall:'wilt',arrive:'swoop',pastime:'flutter',tempo:1.14,heft:.92,pace:228,tool:'spores',hat:'spores'},
 // Never lands. Fast wing-beat hover, a diving jab, a restless circuit.
 vector:{base:'stalker',walk:'fly',stance:'hover',near:'bite',far:'spit',fall:'burst',arrive:'swoop',pastime:'twist',tempo:1.32,heft:.86,pace:282,tool:'claw',hat:'curl'},
 // Unhurried and soothing; the light comes from both halves at once.
 lichen:{base:'prism',walk:'pulse',stance:'drift',near:'lash',far:'gleam',fall:'wilt',arrive:'seed',pastime:'survey',tempo:.88,heft:1.04,pace:152,tool:'star',hat:'petal'},
 // Glides as if hung from above. Slow, exact, never surprised.
 cordyx:{base:'nexus',walk:'glide',stance:'drift',near:'lash',far:'gleam',fall:'wilt',arrive:'seed',pastime:'throb',tempo:.76,heft:1.1,pace:142,tool:'tendril',hat:'bud'},
 // Heaviest bite in the Bloom, with a long swallow afterwards.
 gulper:{base:'molt',walk:'swim',stance:'drift',near:'bite',far:'exhale',fall:'burst',arrive:'bud',pastime:'throb',tempo:.78,heft:1.16,pace:156,tool:'hook',hat:'briar'},
 // Quick, quiet, one clean turn of the snuffer and gone.
 nightcap:{base:'thorn',walk:'swim',stance:'drift',near:'lash',far:'gleam',fall:'wilt',arrive:'seed',pastime:'survey',tempo:1.06,heft:.88,pace:236,tool:'thorn',hat:'briar'}
}
