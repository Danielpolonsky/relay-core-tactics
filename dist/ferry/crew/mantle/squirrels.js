// Bramble crew, Mantle board art. Self-contained: paint(id,front,red) returns
// {layerName: svgFragment} in the rig's own 100-unit square, bottom to top.
const INK='#102b35',NAVY='#1d4350',STEEL='#3b6875',IVORY='#ead8b6',BONE='#f8ecd0',TAN='#bfa078',GOLD='#d3a954',GLOW='#ffe9a6',AGED='#94692f',ICE='#c3dcd3'
const TEAL={c:'#216467',l:'#438984',d:'#123e46'},RED={c:'#b0432c',l:'#d36747',d:'#76272a'}
// Natural coats stay browner or greyer than either team cloth.
const FUR={
 russet:['#c98145','#9c5530','#5b3127'],walnut:['#a5764a','#77492f','#432c27'],umber:['#7d5a45','#553930','#2f2526'],ash:['#a9aba0','#76807d','#414f54'],
 silver:['#d3d1bd','#a3a898','#637073'],gold:['#ddab62','#b27a3a','#6b4328'],mahog:['#9a5a40','#6a3630','#39232a'],soot:['#5c6668','#374449','#1b2a31'],honey:['#d59a5b','#a8693a','#603c2b']}
let seed=1
const rnd=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
const f=v=>+v.toFixed(2)
const out=(c,P)=>P.length<3?'':`<path fill="${c}" d="M${P.map(p=>f(p[0])+' '+f(p[1])).join('L')}Z"/>`
// Walk an edge with a loaded brush: small correlated wobble, crisp corners.
function edge(o,a,b,amp){const L=Math.hypot(b[0]-a[0],b[1]-a[1]),m=Math.max(1,Math.round(L/1.9)),nx=(a[1]-b[1])/(L||1),ny=(b[0]-a[0])/(L||1);let w=0
 for(let j=1;j<=m;j++){const t=j/m;w=j===m?0:w*.4+(rnd()-.5)*2*amp;o.push([a[0]+(b[0]-a[0])*t+nx*w,a[1]+(b[1]-a[1])*t+ny*w])}}
function shape(d,amp=.2){
 if(Array.isArray(d))return d
 const k=d.match(/[MLQCZ]|-?[\d.]+/g),o=[];let i=0,c='M',p=[0,0],s
 const n=()=>+k[i++]
 while(i<k.length){if(/[A-Z]/.test(k[i]))c=k[i++];if(c==='Z')break
  if(c==='M'){p=s=[n(),n()];o.push(p);c='L'}
  else if(c==='L'){const q=[n(),n()];edge(o,p,q,amp);p=q}
  else{const q=c==='Q'?[p,[n(),n()],[n(),n()]]:[p,[n(),n()],[n(),n()],[n(),n()]],e=q[q.length-1],m=8
   for(let j=1;j<=m;j++){let r=q;const t=j/m;while(r.length>1)r=r.slice(1).map((v,z)=>[r[z][0]+(v[0]-r[z][0])*t,r[z][1]+(v[1]-r[z][1])*t]);o.push(j<m?[r[0][0]+(rnd()-.5)*amp,r[0][1]+(rnd()-.5)*amp]:e)}
   p=e}}
 edge(o,p,s,amp);o.pop();return o}
const p=(c,d,a)=>out(c,shape(d,a))
// Keep what lies on the right hand while walking a to b (up keeps right, right keeps below).
function clip(P,[x,y,X,Y]){const g=q=>(X-x)*(q[1]-y)-(Y-y)*(q[0]-x),o=[]
 P.forEach((a,i)=>{const b=P[(i+1)%P.length],u=g(a),v=g(b);if(u>=0)o.push(a);if(u>=0!==v>=0){const t=u/(u-v);o.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}});return o}
const rough=P=>{const o=[];P.forEach((a,i)=>{o.push(a);const b=P[(i+1)%P.length];if(Math.hypot(b[0]-a[0],b[1]-a[1])>3){edge(o,a,b,.32);o.pop()}});return o}
const cut=(P,...ls)=>{for(const l of ls){P=clip(P,l);if(P.length<3)return[]}return rough(P)}
// Silhouette, then light planes cut out of that exact silhouette.
const facet=(c,d,...cuts)=>{const P=shape(d);return out(c,P)+cuts.map(([k,...n])=>{const l=[];for(let i=0;i<n.length;i+=4)l.push(n.slice(i,i+4));return out(k,cut(P,...l))}).join('')}
const box=P=>P.reduce((b,[x,y])=>[Math.min(b[0],x),Math.min(b[1],y),Math.max(b[2],x),Math.max(b[3],y)],[99,99,-99,-99])
const swell=(d,k=1)=>{const P=shape(d),b=box(P),x=(b[0]+b[2])/2,y=(b[1]+b[3])/2,sx=1+2*k/(b[2]-b[0]),sy=1+2*k/(b[3]-b[1]);return P.map(q=>[x+(q[0]-x)*sx,y+(q[1]-y)*sy])}
// Dry bristles dragged from an edge.
const dry=(c,x,y,X,Y,bx,by,n=5)=>{let d='';for(let i=0;i<n;i++){const t=(i+rnd()*.8)/n,w=(.25+rnd()*.5)/n,k=.35+rnd()*.65,a=x+(X-x)*t,b=y+(Y-y)*t
 d+=`M${f(a-(X-x)*w)} ${f(b-(Y-y)*w)}L${f(a+(X-x)*w)} ${f(b+(Y-y)*w)} ${f(a+bx*k)} ${f(b+by*k)}Z`}return `<path fill="${c}" d="${d}"/>`}
const disc=(c,x,y,r,n=11)=>out(c,Array.from({length:n},(_,i)=>{const a=i/n*6.283+.2,k=r*(1+(rnd()-.5)*.05);return[x+Math.cos(a)*k,y+Math.sin(a)*k]}))
// A tapering body along a spline; v runs -1..1 across it.
function ribbon(C,W,teeth=0,bite=0){
 const at=(A,t,z)=>{const u=t*(A.length-1),i=Math.min(A.length-2,Math.floor(u)),q=u-i,g=j=>{const v=A[Math.max(0,Math.min(A.length-1,j))];return z===undefined?v:v[z]},a=g(i-1),b=g(i),c=g(i+1),d=g(i+2)
  return .5*(2*b+(c-a)*q+(2*a-5*b+4*c-d)*q*q+(3*b-a-3*c+d)*q*q*q)}
 const pt=(t,v)=>{const e=.012,a=Math.max(0,t-e),b=Math.min(1,t+e),dx=at(C,b,0)-at(C,a,0),dy=at(C,b,1)-at(C,a,1),l=Math.hypot(dx,dy)||1,w=Math.max(0,at(W,t))*v;return[at(C,t,0)-dy/l*w,at(C,t,1)+dx/l*w]}
 const band=(a,b,u,v,z=0)=>{const n=Math.max(6,Math.round((b-a)*44)),L=[],R=[]
  for(let i=0;i<=n;i++){const t=a+(b-a)*i/n,s=z?1+z*((t*teeth)%1):1,j=(rnd()-.5)*.04;L.push(pt(t,(u+j)*(z?s:1)));R.push(pt(t,(v+j)*(z?1+z*((t*teeth+.45)%1):1)))}
  return[...L,...R.reverse()]}
 return{all:band(0,1,-1,1,bite),band,pt}}
const trim=(c,C,w=.9)=>out(c,ribbon(C,C.map((_,i)=>i===0||i===C.length-1?w*.45:w)).all)

// ---- Anatomy -------------------------------------------------------------
const FT=[[48,58],[24,51],[14,30],[27,12],[52,4],[82,-1]],FLAME=[[48,58],[25,54],[14,36],[21,16],[23,2],[10,-9]],LASH=[[48,58],[28,58],[11,48],[10,28],[24,14],[12,0]],HOOK=[[48,58],[24,57],[9,42],[10,23],[23,11],[38,14]],PLUME=[[48,58],[27,53],[17,34],[23,14],[38,1],[34,-10]],BT=[[42,60],[62,49],[79,57],[77,73],[66,83],[71,95]]
function tail(front,F,o={}){
 const w=(front?(o.f||[3,8.5,11,10.5,8,0]).map((v,i)=>v*([1,1,1.1,1.05][i]||1)):o.b||[.8,7,10.6,10.4,7,0]),r=ribbon(o.path&&(front||o.own)?o.path:front?FT:BT,w,o.n||9,o.k??.28),[l,m,d]=F,s=front?1:-1,q=(a,b)=>s>0?[a,b]:[-b,-a],tip=o.tip||IVORY
 let a=out(d,r.all)+out(m,r.band(.04,.9,...q(-.2,.86)))+out(l,r.band(.16,.72,...q(.36,.8)))
 if(o.rings)for(const t of o.rings)a+=out(o.ring||d,r.band(t,t+.055,-1,1))
 a+=out(tip,r.band(o.t||.8,1,-.72,.8))+out(BONE,r.band((o.t||.8)+.03,.98,...q(.1,.7)))
 for(let i=0;i<4;i++){const t=.2+i*.15;a+=out(i%2?l:d,r.band(t,t+.13,...q(-.5+i*.1,-.42+i*.12)))}
 return a}
function legs(F,o={}){
 const one=(x,y,far)=>{const s=far?1:-1,w=o.w||1,b=o.boot||'wrap',[l,m,d]=F,h=[[x+(far?-1:1),64],[x+s*.8,74-y*.4],[x-s*.4,84-y*.7],[x,92-y]]
  const L=ribbon(h,[5.4*w,5*w,3.5*w,3.1*w]),fur=b==='greave'?[NAVY,INK,INK]:[far?m:l,far?d:m,d]
  let a=out(fur[2],L.all)+out(fur[1],L.band(.02,.98,-.5,.9))+out(fur[0],L.band(.12,.8,.35,.85))
  const g=99-y,k=4.4*w
  if(b==='paw')a+=facet(d,`M${x-k} ${g-8}L${x+k} ${g-8} ${x+k+(s>0?2.4:0)} ${g}L${x-k-(s<0?2.4:0)} ${g}Z`,[m,x,g,x-1,g-9])+[-1,.4,1.8].map(i=>p(BONE,`M${x+s*1+i*2-1.2} ${g-2.6}L${x+s*1+i*2+.8} ${g-2.6} ${x+s*2+i*2.2} ${g+.6}Z`)).join('')
  else{const c=b==='greave'?o.plate||STEEL:INK
   a+=facet(c,`M${x-k} ${g-11}L${x+k} ${g-11} ${x+k*.95} ${g-4} ${x+k+(s>0?2.6:.2)} ${g}L${x-k-(s<0?2.6:.2)} ${g}L${x-k*.95} ${g-4}Z`,[b==='greave'?ICE:STEEL,x-k*.3,g,x-k*.1,g-12,x-k*.9,g-20,x-k*.8,g],[b==='greave'?NAVY:'#0b1f28',x+k*.45,g,x+k*.4,g-12])
   a+=p(IVORY,`M${x-k-.7} ${g-13.4}L${x+k+.6} ${g-13} ${x+k+.4} ${g-9.8} ${x-k-.4} ${g-10.2}Z`)+p(b==='greave'?GOLD:TAN,`M${x+1.4} ${g-13.2}L${x+k+.6} ${g-13} ${x+k+.4} ${g-9.8} ${x+1.8} ${g-10}Z`)}
  return a}
 return{legN:one(45,0,0),legF:one(57,4,1)}}
function trunk(front,T,F,o={}){
 const w=o.w||1,X=x=>f(50+(x-50)*w),P=shape(`M${X(36)} 40L50 36 ${X(65)} 40 ${X(63)} 57 ${X(65)} 70 ${X(63)} 78 55 75 50 79 45 75 ${X(37)} 79 ${X(35)} 70 ${X(38)} 57Z`)
 let a=facet(INK,P,[NAVY,X(43),80,X(45),36,X(36),30,X(35),80],['#0b1f28',X(58),80,X(59),36])
 if(front){const c=o.chest||'bib'
  if(c==='bib')a+=facet(IVORY,'M43 41L58 41 57 53 50 65 44 54Z',[BONE,48,66,50,38],[TAN,55,66,56,38])+dry(INK,46,58,54,59,-1,-6,5)
  if(c==='plate')a+=facet(T.c,`M${X(38)} 42L${X(63)} 42 ${X(61)} 57 50 68 ${X(40)} 57Z`,[T.l,50,69,50,40,40,40,40,69],[T.d,57,69,59,40])+trim(GOLD,[[X(40),57],[50,68],[X(61),57]],1)
  if(c==='gold')a+=facet(GOLD,`M${X(38)} 42L${X(63)} 42 ${X(61)} 58 50 69 ${X(40)} 58Z`,[BONE,44,69,46,40],[AGED,54,69,57,40])
  if(c==='strap')a+=facet(T.c,`M${X(37)} 43L${X(64)} 43 ${X(62)} 68 ${X(38)} 68Z`,[T.l,46,70,47,40],[T.d,56,70,58,40])+p(IVORY,'M38 43L43 42 63 64 61 68Z')
 }
 a+=facet(IVORY,`M${X(35)} 67.5L50 70 ${X(65)} 67 ${X(65.4)} 71 50 74.4 ${X(35)} 71.6Z`,[TAN,56,80,57,60])
 if(front)a+=facet(GOLD,'M46.6 68.6L53.4 68.6 53.8 75 50 77 46.4 75Z',[AGED,51,78,51,66])
 return a}
// sleeve: fur or ink arm; pad: shoulder plate in team colour.
function arm(T,F,o={}){
 const C=o.bow?[[63,41],[73,45],[82,52]]:[[63,41],[73.5,45.5],[76,57]],w=o.w||1,L=ribbon(C,[5.6*w,4.7*w,3.7*w]),e=o.bow?[82,52]:[76,56.5]
 const c=o.bare?F:[STEEL,NAVY,INK]
 return out(c[2],L.all)+out(c[1],L.band(.05,.95,-.85,.15))+out(c[0],L.band(.12,.6,-.75,-.3))+out(o.cuff||IVORY,L.band(.66,.86,-1.25,1.25))+out(TAN,L.band(.66,.86,.2,1.25))+
  fist(F,e[0],e[1],w)+(o.pad?facet(T.c,o.pad,[T.l,64,30,60,50],[T.d,73,54,71,30]):'')}
const fist=([l,m,d],x,y,w=1)=>facet(d,`M${x-4.4*w} ${y-3.6}L${x+2*w} ${y-4.6} ${x+4.6*w} ${y-1} ${x+3.8*w} ${y+4} ${x-2*w} ${y+4.8} ${x-4.8*w} ${y+2}Z`,[m,x+1,y+6,x+1.6,y-6],[l,x-2,y+6,x-1,y-6,x-5,y-1.2,x+4,y-1.6].slice(0,9).slice(0,5))
const grip=F=>facet(F[2],'M71 53.4L76 51.6 81.4 53.4 81.8 58.6 76.6 60.8 71.4 59Z',[F[1],71,57,82,56.4],[F[0],82,55.4,71,55.8])+p(INK,'M72 56L81 55.7 81 56.6 72 57Z')
function off(T,F,o={}){
 const e=o.to||[23,61],m=o.mid||[27,47],w=o.w||1,L=ribbon([[38,41],m,e],[5.4*w,4.8*w,3.7*w]),c=o.bare?F:[STEEL,NAVY,INK]
 return out(c[2],L.all)+out(c[1],L.band(.05,.95,-.2,.85))+out(c[0],L.band(.14,.62,.25,.75))+out(o.cuff||IVORY,L.band(.66,.86,-1.25,1.25))+out(TAN,L.band(.66,.86,-1.25,-.4))+fist(F,e[0],e[1]+1,w)+
  (o.pad?facet(T.c,o.pad,[T.l,34,54,37,30],[T.d,38,54,40,30]):'')}
// Four heads: hunter (tall ears), brute (broad jowls), fox-lean, torn (notched ear).
const HEAD={
 hunter:'M38 21L33.5 6 30.5 -1 36 2 38 -2 44 8 46 13.5 50 12.5 54 13.5 56 8 62 -2 64 2 69.5 -1 66.5 6 62 21Q68 26 68.5 32L72 36 67.5 37 68 41 62 42Q57 49 50 50Q43 49 38 42L32 41 32.5 37 28 36 31.5 32Q32 26 38 21Z',
 brute:'M34 22L28 12 25 6 31 7 34 4 41 11 44 13.5 50 12.5 56 13.5 59 11 66 4 69 7 75 6 72 12 66 22Q72 26 73 33L77 37 71.5 38.5 71 43 64 44Q58 50 50 50.5Q42 50 36 44L29 43 28.5 38.5 23 37 27 33Q28 26 34 22Z',
 lean:'M40 20L36.5 4 35 -6 40 -1 43 -5 46 6 47 12.5 50 12 53 12.5 54 6 57 -5 60 -1 65 -6 63.5 4 60 20Q65 25 65.5 32L68 37 63 38Q58 48 50 51Q42 48 37 38L32 37 34.5 32Q35 25 40 20Z',
 torn:'M37 22L30.5 9 27 3 33 5 34 9 37 2 43 11 46 14 50 12.5 54 13.5 57 7 65 -4 66 1 71 0 68 8 63 21Q69 26 69.5 32L74 35 69 37 70 42 63 42.5Q57 49 50 49.5Q43 49 37 43L30 44 31 38 26 37 30.5 32Q31 26 37 22Z'}
const EAR={hunter:['M34.6 4L42 11 41.5 17 38.6 19Z','M65.4 4L58 11 58.5 17 61.4 19Z',33],brute:['M30 9L39 12.6 39 17 35.6 20Z','M70 9L61 12.6 61 17 64.4 20Z',36],lean:['M38 1L44 8 44 15 40.8 18Z','M62 1L56 8 56 15 59.2 18Z',31],torn:['M32 9L35 12 37.4 7 41.4 13 38 20Z','M66 2L59 10 59 17 62 18Z',34]}
function head(front,F,o={}){
 const ty=o.type||'hunter',[l,m,d]=F,P=shape(HEAD[ty],.14),[e1,e2,hw]=EAR[ty],k=hw/33,X=x=>f(50+(x-50)*k)
 let a=out(INK,swell(P,.9))+facet(m,P,[l,46,56,48,-8,20,-8,34,56],[d,58,56,55,-8])
 if(!front)return a+p(d,e1)+p(INK,e2)+p(l,'M47 16L51 14 53 26 50 40 46.4 27Z')+p(d,'M38 42L44 43 47 40 50 45 54 40 58 43 62 41 57 48 50 50 43 48Z')+dry(m,46,24,46.6,36,-5,2,4)
 a+=p(INK,e1)+p(INK,e2)+out(IVORY,shape(e1).map(([x,y])=>[x*.45+38*.55-1.6,y*.45+15*.55]))
 // pale cheek slashes, blocky muzzle and long gnawing teeth: squirrel, not fox
 a+=p(IVORY,`M${X(33)} 34L${X(40)} 37 ${X(41.4)} 42.4 ${X(35.5)} 40Z`)+p(TAN,`M${X(67)} 34L${X(60)} 37 ${X(58.6)} 42.4 ${X(64.5)} 40Z`)
 a+=p(IVORY,`M${X(33.4)} 24.5L${X(37)} 21.4 46 26.6 48 29Z`)+p(TAN,`M${X(66.6)} 24.5L${X(63)} 21.4 54 26.6 52 29Z`)
 a+=p(INK,`M${X(33)} 25.5L46 28.6 50 30.6 54 28.6 ${X(67)} 25.5 ${X(63.6)} 33 56 36 50 33.6 44 36 ${X(36.4)} 33Z`)
 a+=p(o.eye||GLOW,`M${X(35.6)} 27.3L46.8 31.8 44.4 34.2 ${X(39)} 32.4Z`)+p(o.eye||GLOW,`M${X(64.4)} 27.3L53.2 31.8 55.6 34.2 ${X(61)} 32.4Z`)+p('#fffbe6',`M${X(37.6)} 28.8L43 31.4 ${X(41)} 32.2Z`)
 a+=p(l,'M48 14.6L51.4 13.8 52.4 27 50 36 47.4 27Z')
 a+=p(INK,'M45.4 42L54.6 42 53.4 47.2 50 48.8 46.6 47.2Z')+facet(IVORY,'M45.4 36.4L50 34.8 54.6 36.4 58.4 41 55.6 44 50 42.6 44.4 44 41.6 41Z',[TAN,52.4,48,51,30])+p(INK,'M46.4 35.6L53.6 35.6 51.6 39.4 48.4 39.4Z')+p(BONE,'M47.7 42.6L49.8 42.4 49.8 47 48.2 46.6Z')+p(IVORY,'M50.3 42.4L52.3 42.6 51.8 46.6 50.3 47Z')
 if(o.scar)a+=p(BONE,'M58 19L59.8 19.4 63.4 39 61.8 38.6Z')
 return a}
// Broad cloth: automatic light, half-tone and shade folds, plus trims.
function cloth(T,d,o={}){const P=shape(d,.24),[x,y,X,Y]=box(P),w=X-x,g=o.g??.12,v=(k,j)=>[x+w*(k-g),Y+1,x+w*(k+g),y-1]
 let a=out(T.d,swell(P,.5))+facet(T.c,P)
 const L=(k,q,r)=>{const A=v(q),B=v(k);return out(r,cut(P,A,[B[2],B[3],B[0],B[1]]))}
 a+=L(o.l||.3,-.3,T.l)+L(.62,.5,T.d)+L(1.6,o.d||.78,T.d)
 if(o.slash)a+=p(IVORY,o.slash)
 a+=dry(T.c,x+w*(o.l||.3)-w*g*.3,y+(Y-y)*.6,x+w*(o.l||.3)+w*g*.4,y+(Y-y)*.3,-w*.09,(Y-y)*.05,5)+dry(T.l,x+w*.6,y+(Y-y)*.55,x+w*.64,y+(Y-y)*.3,w*.07,(Y-y)*.06,4)
 return a+(o.hem?trim(o.gold||GOLD,o.hem,o.hw||1.3):'')}
const shaft=(x=76,y=30,X=77,Y=90)=>{const r=ribbon([[x,y],[(x+X)/2,(y+Y)/2],[X,Y]],[1.7,1.9,1.5]);return out(INK,r.all)+out(AGED,r.band(.02,.98,-.1,.75))+out(TAN,r.band(.1,.8,.35,.7))}

function bowStave(c,l,recurve){const r=ribbon(recurve?[[64,19],[70,20],[85,39],[84.5,52],[84,65],[76,83],[70,86]]:[[66,18],[80,32],[84.5,52],[81,71],[72,86]],recurve?[.7,1.8,2.5,2.3,2.5,1.8,.7]:[.9,2.2,2.6,2.2,.9])
 return out(INK,swell(r.all,.7))+out(c,r.all)+out(l,r.band(.08,.92,.1,.75))+out(INK,r.band(.42,.58,-1.3,1.3))+out(IVORY,r.band(.38,.42,-1.3,1.3))+out(IVORY,r.band(.58,.62,-1.3,1.3))}
const arrow=(a,b)=>p(INK,'M54 51L91 51.2 91 53 54 53.2Z')+facet(b,'M100 52L88 46 90.6 52 88 58Z',[BONE,100,52,86,52])+facet(a,'M53 52L48 46.6 57 46.6 63 52 57 57.4 48 57.4Z',[IVORY,64,52,46,52])
const acorn=(T,royal)=>{const nut='M61 59L91 56Q94 74 80 85L77 89 73 85Q60 76 61 59Z',cap='M57 61Q56 45 71 43L73 37 79 36 80 43Q95 44 95 58L86 62 76 60 67 65Z'
 return out(INK,swell(nut,1))+facet(royal?GOLD:'#a8743a',nut,[royal?BONE:'#d9ab63',69,90,68,50],[royal?AGED:'#694326',82,90,84,50])+out(INK,swell(cap,1))+facet(royal?T.c:'#5a3a2b',cap,[royal?T.l:'#8b6041',69,70,72,34],[royal?T.d:'#33262a',85,70,84,34])+
  p(royal?GOLD:TAN,'M58 60L67 63.6 76 59 86 61 94.6 57 94.6 60 86 64.4 76 62.4 67 67Z')}

// ---- Fifteen fighters on the shared rig ------------------------------------
const CREW={
 hazel:{fur:'walnut',tail:{path:FLAME,f:[4,10,14,13,8,0],n:8},leg:{boot:'wrap',w:1.12},trunk:{chest:'bib',w:1.05},arm:{bare:1,w:1.15},head:{type:'brute'},
  cape:(F,T)=>F?cloth(T,'M33 40L50 36 68 40 76 52 63 55 50 70 40 58 18 62Z',{hem:[[18,62],[40,58],[50,70],[63,55],[76,52]]}):cloth(T,'M32 38L68 38 82 60 66 66 52 82 34 70 12 68Z',{hem:[[12,68],[34,70],[52,82],[66,66],[82,60]],slash:'M50 46L54 46 52 78 44 72Z'}),
  collar:(F,T,c)=>ruff(F,c,8),gear:(F,T,c)=>(F?'':fist(c,59,55))+acorn(T)},
 bramble:{fur:'umber',tail:{path:LASH,f:[4,8,10,11,10,0],n:11,k:.45,t:.86},leg:{boot:'greave',w:1.15},trunk:{chest:'plate',w:1.12},arm:{w:1.2,pad:'M58 37L70 33 79 41 77 50 66 47Z'},off:{w:1.2,pad:'M42 37L30 32 20 41 24 50 35 47Z'},head:{type:'brute'},
  cape:(F,T)=>F?cloth(T,'M34 39L20 44 9 80 20 77 30 84 37 58 50 45 63 58 69 82 77 76 84 78 74 42 66 39Z',{hem:[[9,80],[20,77],[30,84],[37,58]]}):cloth(T,'M30 36L70 36 84 80 73 77 62 86 50 80 38 87 27 79 12 82Z',{hem:[[12,82],[27,79],[38,87],[50,80],[62,86],[73,77],[84,80]]}),
  collar:(F,T)=>spikes(T,F),hat:(F,T,c)=>F?hood(T,'M50 1L62 6 72 20 74 40 66 45 65 28 57 20 50 24 43 20 35 28 34 45 26 40 28 20 38 6Z')+thorns():hood(T,'M32 30L68 30 74 46 50 52 26 46Z'),
  backHead:(T,c)=>ears(c)+hood(T,'M50 1L63 6 73 21 73 41 60 47 50 49 40 47 27 41 27 21 37 6Z',1)+thorns(),gear:(F,T,c)=>tower(T,F)},
 flint:{fur:'ash',bow:1,tail:{path:LASH,f:[2,6,7.5,8,8,0],n:7,k:.35,rings:[.3,.45,.6]},leg:{boot:'wrap',w:.88},trunk:{chest:'strap',w:.9},arm:{w:.9,pad:'M58 38L68 35 74 41 70 47 60 46Z'},off:{w:.9},head:{type:'lean'},
  cape:(F,T)=>F?cloth(T,'M64 39L38 38 24 46 2 66 13 67 14 78 30 68 44 56Z',{hem:[[2,66],[13,67],[14,78],[30,68],[44,56],[62,41]]}):cloth(T,'M34 37L66 37 68 56 52 68 30 88 26 76 6 80 20 56Z',{hem:[[6,80],[26,76],[30,88],[52,68],[68,56]],slash:'M46 40L51 40 34 78 29 78Z'})+quiver(T),
  collar:(F,T,c)=>band(T,F),hat:(F,T)=>feather(BONE,TAN,'M45 17L32 13 22 0 17 -6 34 -3 45 7 51 16Z')+circlet(),backHat:T=>feather(BONE,TAN,'M45 17L32 13 22 0 17 -6 34 -3 45 7 51 16Z'),bowArt:()=>bowStave(AGED,GOLD),arrow:T=>arrow(T.c,IVORY)},
 tuck:{fur:'honey',tail:{f:[3,8,9.5,10,10,0],n:7,t:.84},leg:{boot:'boot',w:.95},trunk:{chest:'strap',w:.95},arm:{w:.95},off:{w:.95,mid:[23,45],to:[25,60]},head:{type:'hunter'},
  cape:(F,T)=>F?cloth(T,'M36 39L64 39 72 47 60 52 50 48 40 60 30 58 26 76 20 66 8 72 20 48Z',{hem:[[8,72],[20,66],[26,76],[30,58],[40,60],[50,48]]}):cloth(T,'M32 37L68 37 78 58 66 62 62 76 50 66 40 86 32 72 14 80 20 52Z',{hem:[[14,80],[32,72],[40,86],[50,66],[62,76],[66,62],[78,58]]}),
  collar:(F,T)=>band(T,F),hat:(F,T)=>F?hood(T,'M48 3L60 7 70 22 71 41 65 46 63 29 50 20 37 29 35 46 29 41 30 25 24 20 10 24 2 18 16 13 34 7Z'):hood(T,'M34 30L66 30 72 45 50 54 28 45Z'),
  backHead:(T,c)=>hood(T,'M48 2L61 7 71 22 70 41 50 49 30 41 30 25 22 21 9 25 1 18 16 12 34 6Z',1)+p(IVORY,'M9 25L1 18 9 15.4 13 20Z'),gear:(F,T,c)=>fang(c)},
 willow:{fur:'silver',tail:{path:PLUME,f:[3,8,13,12,7,0],n:12,k:.5,t:.74},leg:{boot:'paw',w:.86},trunk:{chest:'bib',w:.86},arm:{w:.85,bare:1},off:{w:.85,bare:1,mid:[24,45],to:[20,57]},head:{type:'lean'},
  cape:(F,T)=>leaves(T,F),collar:(F,T,c)=>ruff(F,c,6),hat:(F,T)=>sprout(T),gear:()=>sprigStaff()},
 scout:{fur:'russet',tail:{f:[3,7,10,13,12,0],n:6,t:.84},leg:{boot:'boot',w:.95},trunk:{chest:'strap',w:.95},arm:{w:1,bare:1},off:{w:1,bare:1},head:{type:'torn'},
  cape:(F,T)=>F?cloth(T,'M36 40L66 39 60 49 44 54 28 57 16 68 14 59 2 59 14 49Z',{hem:[[2,59],[14,59],[16,68],[28,57],[44,54],[60,49]]}):cloth(T,'M33 37L68 37 72 56 50 64 32 62 14 74 14 63 1 62 16 50Z',{hem:[[1,62],[14,63],[14,74],[32,62],[50,64],[72,56]]})+facet('#6b4630','M54 60L69 58 71 72 57 75Z',['#8f6442',60,76,60,56],[IVORY,72,63,54,65,54,63,72,61]),
  collar:(F,T)=>band(T,F),hat:()=>goggles(),gear:(F,T,c)=>buckler(T)},
 burrow:{fur:'walnut',tail:{path:HOOK,f:[4,9,10.5,9,6,0],n:6,rings:[.34,.5,.66],t:.86},leg:{boot:'greave',w:1.2,plate:'#6f5638'},trunk:{chest:'gold',w:1.12},arm:{w:1.3,bare:1},off:{w:1.35,bare:1,mid:[23,47],to:[23,63]},head:{type:'brute',eye:GLOW},
  cape:(F,T)=>F?cloth(T,'M34 38L66 38 72 48 62 50 61 74 55 86 47 84 40 74 39 50 28 50Z',{g:.02,hem:[[40,74],[47,84],[55,86],[61,74]]}):cloth(T,'M28 37L72 37 78 60 72 80 56 74 44 80 28 74 22 80 20 56Z',{hem:[[22,80],[28,74],[44,80],[56,74],[72,80]]}),
  collar:(F,T)=>yoke(F),hat:F=>flare(F),gear:()=>pick()},
 oak:{fur:'umber',tail:{path:HOOK,f:[5,12,13,11,7,0],n:7,t:.86,tip:'#a5764a'},leg:{boot:'greave',w:1.28},trunk:{chest:'plate',w:1.24},arm:{w:1.35,pad:'M57 37L70 31 83 39 82 52 67 48Z'},off:{w:1.35,pad:'M43 37L30 30 15 40 19 53 34 48Z'},head:{type:'brute'},
  cape:(F,T)=>F?cloth(T,'M34 38L14 44 3 78 14 72 22 86 34 66 40 48 60 48 68 64 78 84 85 70 80 42 66 38Z',{hem:[[3,78],[14,72],[22,86],[34,66]]}):cloth(T,'M26 36L74 36 90 68 80 74 72 88 58 80 44 90 32 78 18 86 5 72Z',{hem:[[5,72],[18,86],[32,78],[44,90],[58,80],[72,88],[80,74],[90,68]],slash:'M48 48L53 48 50 82 42 82Z'}),
  collar:(F,T,c)=>ruff(F,[BONE,IVORY,TAN],14),hat:F=>ram(F),gear:(F,T,c)=>aegis(T)},
 nib:{fur:'honey',tail:{path:PLUME,f:[2,6,8,11,10,0],n:6,k:.4},leg:{boot:'paw',w:.8},trunk:{chest:'bib',w:.8},arm:{w:.82,bare:1},off:{w:.82,bare:1,mid:[26,43],to:[18,54]},head:{type:'torn',scar:1},
  cape:(F,T)=>F?cloth(T,'M39 40L62 40 60 50 64 64 72 74 60 72 56 84 50 70 40 78 40 62 28 68 38 52Z',{hem:[[28,68],[40,62],[40,78],[50,70],[56,84],[60,72],[72,74]]}):cloth(T,'M36 38L64 38 66 56 74 70 62 68 58 84 50 72 40 86 38 70 22 76 34 56Z',{slash:'M36 40L41 39 65 60 65 65Z'}),
  collar:(F,T)=>band(T,F),gear:(F,T)=>sling(T)},
 maple:{fur:'mahog',tail:{path:FLAME,f:[3,9,11,12,12,0],n:7,k:.62,t:.84},leg:{boot:'paw',w:1.05},trunk:{chest:'plate',w:1.02},arm:{w:1.15,bare:1},off:{w:1.15,bare:1,mid:[22,44],to:[17,58]},head:{type:'torn',scar:1},
  cape:(F,T)=>F?cloth(T,'M36 39L64 39 80 33 77 46 88 50 70 56 64 50 50 46 36 52 32 64 26 60 20 74 16 60 2 62 12 50 4 40 20 42Z'):cloth(T,'M34 37L66 37 84 34 80 48 93 56 78 62 80 74 64 70 50 92 38 72 20 80 22 66 4 64 16 52 8 38 22 42Z',{slash:'M49 44L52 44 51 86 48 74Z'})+(F?'':p(T.l,'M50 60L72 46 74 48 51 64Z')+p(T.l,'M50 66L22 50 21 53 50 70Z')),
  collar:(F,T,c)=>ruff(F,c,10),hat:(F,T)=>leafCrest(T),gear:(F,T,c)=>claws(c)},
 kingnut:{fur:'gold',tail:{path:HOOK,f:[4,11,12,10,7,0],n:9,t:.76},leg:{boot:'greave',w:1.1,plate:AGED},trunk:{chest:'gold',w:1.08},arm:{w:1.15,pad:'M57 38L68 31 80 38 80 47 67 48Z'},off:{w:1.1},head:{type:'hunter'},
  cape:(F,T)=>F?cloth(T,'M66 38L34 38 18 44 8 62 3 86 18 82 32 88 36 62 46 48Z',{hem:[[3,86],[18,82],[32,88],[36,62],[46,48],[66,39]],hw:1.7}):cloth(T,'M32 36L68 36 80 62 78 84 62 82 46 90 26 84 6 88 14 58Z',{hem:[[6,88],[26,84],[46,90],[62,82],[78,84]],hw:1.8,slash:'M44 48L49 46 40 85 32 84Z'}),
  collar:(F,T)=>gorget(F),hat:(F,T)=>galea(T,F),gear:(F,T,c)=>(F?'':fist(c,59,55))+acorn(T,1)},
 scrapper:{fur:'ash',tail:{path:LASH,f:[3,8,9,6,7,0],n:5,k:.6,t:.9},leg:{boot:'wrap',w:1.12},trunk:{chest:'bib',w:1.12},arm:{w:1.3,bare:1},off:{w:1.3,bare:1,mid:[20,47],to:[26,60]},head:{type:'brute',scar:1},
  cape:(F,T)=>F?cloth(T,'M33 40L44 38 42 56 46 68 64 66 68 72 58 74 60 88 54 82 48 76 34 74 32 58 25 52Z',{g:.02})+cloth(T,'M57 38L68 40 73 50 66 56 64 66 57 64Z'):cloth(T,'M31 37L69 37 74 50 67 62 68 72 58 73 42 74 34 92 28 78 16 82 32 70 33 58 25 52Z',{slash:'M35 68L66 68 66 72 35 73Z'}),
  collar:(F,T,c)=>ruff(F,c,7),hat:(F,T)=>headband(T,F),gear:(F,T)=>gauntlet(T)},
 dart:{fur:'soot',bow:1,tail:{path:FLAME,f:[2,5,7,7,5.5,0],n:10,k:.45,t:.88},leg:{boot:'boot',w:.8},trunk:{chest:'strap',w:.8},arm:{w:.82},off:{w:.82},head:{type:'lean'},
  cape:(F,T)=>F?cloth(T,'M36 38L63 38 68 48 58 52 50 46 42 56 34 74 18 94 22 72 14 74 26 50Z',{hem:[[18,94],[34,74],[42,56],[50,46]],hw:.9}):cloth(T,'M34 36L66 36 70 58 62 74 66 94 50 74 28 97 30 78 16 84 26 52Z',{slash:'M49 46L52 46 50 70 46 74Z'}),
  collar:(F,T)=>band(T,F),hat:(F,T)=>F?hood(T,'M50 -3L61 9 68 24 66 42 60 48 61 30 50 23 39 30 40 48 34 42 32 24 39 9Z'):hood(T,'M36 30L64 30 68 44 50 56 32 44Z'),
  backHead:(T,c)=>hood(T,'M50 -3L62 9 69 25 65 42 50 52 35 42 31 25 38 9Z',1),bowArt:T=>bowStave(NAVY,STEEL,1),arrow:T=>arrow(IVORY,ICE)},
 waykeeper:{fur:'russet',tail:{path:HOOK,f:[3,8,9,8,6.5,0],n:8,rings:[.62,.72]},leg:{boot:'boot',w:1},trunk:{chest:'plate',w:1},arm:{w:1.05,pad:'M58 37L70 35 78 44 70 48Z'},off:{w:1,mid:[26,48],to:[27,61]},head:{type:'hunter'},
  cape:(F,T)=>F?cloth(T,'M36 40L46 39 42 58 44 72 36 90 26 84 14 88 24 62 27 46Z',{hem:[[14,88],[26,84],[36,90],[44,72]]})+cloth(T,'M57 39L66 40 72 54 82 84 72 82 66 88 58 72Z',{hem:[[58,72],[66,88],[72,82],[82,84]]}):cloth(T,'M34 37L67 37 70 58 84 86 68 84 54 92 50 76 44 93 28 85 12 88 28 58Z',{hem:[[12,88],[28,85],[44,93],[50,76],[54,92],[68,84],[84,86]],slash:'M33 60L68 60 68 64 32 64Z'}),
  collar:(F,T)=>gorgetCloth(T,F),hat:(F,T)=>brim(T),gear:()=>lantern()}
}
const ears=([l,m,d])=>facet(m,'M31 20L26 3 43 12Z',[l,34,22,30,0])+facet(m,'M69 20L74 3 57 12Z',[d,66,22,70,0])
const ruff=(F,[l,m,d],n)=>{const P=F?'M27 40L36 36 50 42 64 36 73 40 68 43 72 48 63 47 62 53 55 49 50 57 45 49 37 53 37 47 28 48 32 43Z':'M26 40L36 34 50 37 64 34 74 40 69 44 72 50 62 49 58 56 50 51 42 56 38 49 28 50 31 44Z';return out(INK,swell(P,.7))+facet(m,P,[l,46,60,47,30],[d,58,60,57,30])+dry(l,46,42,58,42,0,8,4)}
const spikes=(T,F)=>facet(T.c,'M26 42L34 35 50 40 66 35 74 42 64 50 50 54 36 50Z',[T.l,44,60,45,30],[T.d,58,60,57,30])+[28,36,44,56,64,72].map((x,i)=>facet(IVORY,`M${x-3} ${44+(i>0&&i<5?3:0)}L${x+3} ${44+(i>0&&i<5?3:0)} ${x+(x<50?-3:3)} ${54+(i%5?3:0)}Z`,[TAN,x+.5,60,x+.5,40])).join('')
const band=(T,F)=>{const P=F?'M31 38L40 41 50 44 60 41 69 38 67 47 58 52 50 54 41 52 33 47Z':'M30 38L50 35 70 38 69 47 50 52 31 47Z';return out(T.d,swell(P,.6))+facet(T.c,P,[T.l,47,60,44,30],[T.d,60,60,58,30],[T.d,70,45,30,46,30,44.4,70,43.4])}
const yoke=()=>facet(AGED,'M26 41L36 36 50 41 64 36 74 41 70 50 50 53 30 50Z',[GOLD,45,60,46,30],['#5c4326',60,60,60,30])+[34,50,66].map(x=>disc(BONE,x,46.5,1.5,7)).join('')
const gorget=()=>facet(GOLD,'M28 41L37 35 50 42 63 35 72 41 66 49 50 57 34 49Z',[BONE,43,60,45,30],[AGED,57,60,55,30])+facet(IVORY,'M46 45L54 45 53 52 50 55 47 52Z',[TAN,50,60,50,40])
const gorgetCloth=(T,F)=>{const P='M26 34L38 40 50 44 62 40 74 34 70 48 58 50 50 56 42 50 30 48Z';return out(T.d,swell(P,.6))+facet(T.c,P,[T.l,43,60,40,30],[T.d,61,60,59,30])+trim(GOLD,[[26,34],[38,40],[50,44],[62,40],[74,34]],1.1)}
const hood=(T,d,back)=>{const P=shape(d);let a=out(T.d,swell(P,.7))+facet(T.c,P,[T.l,34,60,45,-5,51,-5,45,60],[T.d,61,60,54,-5])
 if(back)a+=p(IVORY,'M50.4 6L52 6 51.4 26 49 44 47.4 43.6 49.6 26Z')+dry(T.c,39,40,44,16,-6,3,6)+dry(T.c,59,44,57,22,5,3,4)
 return a}
const thorns=()=>[[38,7,33,-3],[50,3,50,-8],[62,7,68,-3]].map(([x,y,X,Y])=>facet(IVORY,`M${x-3} ${y}L${X} ${Y} ${x+3} ${y+1}Z`,[TAN,x+.5,y+3,X,Y])).join('')
const feather=(l,d,s)=>out(INK,swell(s,.7))+facet(l,s,[d,17,-6,50,16])
const circlet=()=>facet(GOLD,'M39 17L50 20 61 17 61 21 50 25 39 21Z',[BONE,47,30,47,10],[AGED,56,30,56,10])
const quiver=T=>[54,58,62].map(x=>p(IVORY,`M${x} 40L${x+3} 27 ${x+5} 30 ${x+3} 42Z`)).join('')+facet('#5b3d2d','M51 40L66 43 57 74 47 70Z',['#8b6041',52,76,60,38],[GOLD,68,47,48,43,48,39,68,43])
const fang=c=>{const P=shape('M70 61L80 57Q93 52 95 29Q104 52 92 66 84 72 74 68Z');return out(INK,swell(P,.7))+facet(IVORY,P,[BONE,72,64,98,34],[TAN,98,46,76,72])+facet(GOLD,'M69 52L82 66 78 71 65 57Z',[AGED,68,64,82,64])+fist(c,71,58)}
const tower=(T)=>{const P=shape('M58 38L76 33 95 38 95 68 77 90 58 68Z');return out(INK,swell(P,1))+out(GOLD,P)+facet(T.c,'M61 41L76 37 92 41 92 67 77 86 61 67Z',[T.l,72,90,73,30],[T.d,84,90,83,30])+facet(IVORY,'M67 48L71 48 71 52 74.6 52 74.6 48 79 48 79 52 82.6 52 82.6 48 87 48 85 69 77 76 69 69Z',[TAN,79,80,79,40])}
const aegis=T=>{const P=shape('M55 42L66 33 77 37 88 33 99 42 98 66 77 93 56 66Z');return out(INK,swell(P,1))+facet('#6f5638',P,['#a58757',77,95,77,30,60,30,60,95],['#43352c',90,95,90,30])+facet(T.c,'M62 45L77 42 92 45 91 64 77 84 63 64Z',[T.l,72,90,74,30],[T.d,84,90,83,30])+facet(IVORY,'M77 47L82 56 88 55 82 64 77 77 72 64 66 55 72 56Z',[TAN,77,80,77,40])}
const buckler=T=>disc(INK,77,62,18.5,13)+disc(GOLD,77,62,17.3,13)+facet(T.c,'M77 47L88 51 92 62 88 73 77 77 66 73 62 62 66 51Z',[T.l,74,80,80,44],[T.d,84,80,88,44])+facet(IVORY,'M77 44L81 57 95 62 81 67 77 80 73 67 59 62 73 57Z',[TAN,77,80,77,40])+disc(INK,77,62,5.6,9)+disc(GOLD,76.6,61.6,4,8)
const leaves=(T,F)=>{const lobe=(x,y,X,Y,w,c,l)=>{const r=ribbon([[x,y],[(x+X)/2+(X<50?-3:3),(y+Y)/2],[X,Y]],[2,w,0]);return out(T.d,swell(r.all,.5))+out(c,r.all)+out(l,r.band(.05,.9,X<50?.05:.1,.85))+trim(GOLD,[[x,y],[(x+X)/2+(X<50?-3:3),(y+Y)/2],[X,Y]],.5)}
 return F?lobe(35,42,10,76,6.5,T.d,T.c)+lobe(39,42,24,86,6.5,T.c,T.l)+lobe(62,42,82,74,6,T.d,T.d)+lobe(60,42,68,84,5.6,T.c,T.d)+lobe(42,40,40,72,5,T.c,T.l)
  :lobe(36,38,8,72,8,T.d,T.c)+lobe(64,38,88,72,8,T.d,T.c)+lobe(40,38,24,84,9,T.c,T.l)+lobe(60,38,72,84,8,T.d,T.c)+lobe(50,36,46,92,11,T.c,T.l)}
const sprout=T=>{const L=(d,...k)=>out(INK,swell(d,.6))+facet(T.c,d,...k);return L('M49 17L36 13 26 -2 40 1 50 12Z',[T.l,26,-2,50,17])+L('M51 17L52 2 66 -7 65 6 55 17Z',[T.l,52,19,66,-7])+facet(GOLD,'M40 17L50 14 60 17 58 21 50 19 42 21Z',[BONE,48,24,48,10])}
const sprigStaff=()=>{const h=ribbon([[76,34],[67,25],[70,10],[83,7],[89,17],[82,24]],[2,2.4,2.4,2.1,1.7,.6]);return shaft()+out(INK,swell(h.all,.8))+out(AGED,h.all)+out(TAN,h.band(.05,.9,-.7,.1))+facet(GLOW,'M78 12L84 17 79 24 73 18Z',['#fffbe6',78,26,79,8])+[['M76 47L66 46 59 38 71 38Z',59,38,76,47],['M76 42L89 41 98 32 84 32Z',76,42,98,32]].map(([d,...l])=>facet('#6d8a5a',d,['#a3b67c',...l])).join('')}
const goggles=()=>p(INK,'M33 17L67 17 68 24 32 24Z')+[42,58].map(x=>disc(INK,x,19,8)+disc(GOLD,x,19,7)+disc(INK,x,19,5)+p(GLOW,`M${x-4} 20L${x+1} 15 ${x+3} 16 ${x-2} 22Z`)).join('')
const flare=()=>{const P='M33 22L25 5 37 10 41 -4 50 7 59 -4 63 10 75 5 67 22 50 18Z';return out(INK,swell(P,.7))+facet(GOLD,P,[BONE,41,30,43,-8,33,-8,34,30],[AGED,56,30,58,-8])+facet('#5c4326','M32 19L50 15.6 68 19 67.4 24 50 21 32.6 24Z',[AGED,48,30,48,10])}
const pick=()=>{const P='M62 31Q66 20 76 19Q95 18 102 44Q90 30 77 30Q68 28 62 31Z';return shaft(76,26)+out(INK,swell(P,.9))+facet(STEEL,P,[ICE,102,25,48,25],[NAVY,84,50,86,10])+facet(GOLD,'M70 19L82 19 82 33 70 33Z',[AGED,77,40,77,10])}
const ram=()=>[1,-1].map(s=>{const X=x=>50+s*(x-50),r=ribbon([[X(40),15],[X(26),4],[X(12),14],[X(15),31],[X(27),32],[X(25),23]],[5,6,5.6,4.6,3,.3]);let a=out(INK,swell(r.all,.8))+out(s>0?IVORY:TAN,r.all)+out(s>0?BONE:IVORY,r.band(.02,.8,s>0?-.8:0,s>0?0:.8));for(const t of[.18,.34,.5,.66])a+=out(AGED,r.band(t,t+.03,-1,1));return a}).join('')
const sling=T=>{const a=ribbon([[77,42],[69,33],[68,15]],[2.6,2.8,1.8]),b=ribbon([[77,42],[87,33],[92,14]],[2.6,2.8,1.8]);return shaft(76,38)+out(INK,swell(a.all,.6))+out(INK,swell(b.all,.6))+out(AGED,b.all)+out(TAN,a.all)+trim(IVORY,[[68,17],[79,31],[92,16]],1)+facet(T.c,'M74 26L85 26 83 34 76 34Z',[T.l,79,40,79,20])+disc(STEEL,79.5,25.5,4.6,8)+disc(ICE,78.4,24.4,2.1,6)}
const leafCrest=T=>{const P='M50 21L42 15 31 17 35 9 26 3 38 3 39 -6 47 1 53 -9 57 1 67 -4 64 5 75 7 65 12 66 18 56 15Z';return out(INK,swell(P,.7))+facet(T.c,P,[T.l,50,21,53,-9,30,-9,30,21],[T.d,58,24,62,-9])+trim(GOLD,[[50,21],[52,6],[53,-6]],.8)}
const claws=c=>[[70,54,68,84,-6],[76,56,80,90,0],[81,53,94,82,5]].map(([x,y,X,Y,b])=>{const r=ribbon([[x,y],[(x+X)/2+6,(y+Y)/2],[X,Y]],[2.8,3,0]);return out(INK,swell(r.all,.6))+out(ICE,r.all)+out(STEEL,r.band(0,.95,-1,-.1))}).join('')+facet(GOLD,'M65 49L84 47 87 57 78 62 66 60Z',[BONE,70,66,71,40],[AGED,79,66,80,40])+facet(c[1],'M68 47L82 45 84 51 67 53Z',[c[0],74,56,75,40])
const galea=(T,F)=>{const c=ribbon([[50,17],[44,3],[28,-1],[14,9],[7,24]],[4,6.5,7,5.5,0],7,.4);return out(INK,swell(c.all,.6))+out(T.c,c.all)+out(T.l,c.band(.04,.85,.05,.8))+facet(GOLD,'M34 22L38 13 50 8 62 13 66 22 58 20 53 24 50 31 47 24 42 20Z',[BONE,45,40,47,0],[AGED,55,40,54,0])}
const headband=(T,F)=>{const t=ribbon([[33,20],[22,17],[12,23],[3,18]],[2.4,3,2.6,.3]),u=ribbon([[33,21],[24,25],[17,32],[8,32]],[2,2.6,2,.2]);return out(T.d,u.all)+out(T.c,t.all)+out(T.l,t.band(.1,.9,0,.8))+facet(T.c,'M32 17L50 14 68 17 68.6 23.6 50 21 31.4 23.6Z',[T.l,45,30,46,10],[T.d,60,30,60,10])+(F?disc(GOLD,50,17.6,2.4,7):'')}
const gauntlet=T=>{const P=shape('M60 47L72 40 88 41 98 50 99 66 92 77 74 80 63 72Z');let a=out(INK,swell(P,1.1))+facet(STEEL,P,[ICE,102,49,58,52],[NAVY,60,68,100,65])
 a+=facet(T.c,'M58 45L69 38 75 44 74 62 69 77 60 72Z',[T.l,64,82,66,34],[T.d,71,80,71,34])+trim(GOLD,[[75,43],[74,62],[69,78]],1.6)
 for(const x of[81,87.5,93.5])a+=p(INK,`M${x-.6} 52L${x+.6} 52 ${x-.4} 78 ${x-1.4} 78Z`)
 a+=[[78,49],[84.5,49],[90.6,50],[96,53]].map(([x,y])=>facet(GOLD,`M${x-3.2} ${y+3}L${x-1.6} ${y-3} ${x+1+(x-77)*.12} ${y-8} ${x+2.4} ${y-2} ${x+3} ${y+3.4}Z`,[BONE,x-.4,y+5,x+.6,y-9])).join('')
 return a+facet(STEEL,'M73 64L90 61 93 67 88 71 74 72Z',[ICE,95,64.4,70,67.4])}
const brim=T=>{const b='M26 20L42 15 50 13 58 15 76 17 62 24 50 26 38 25Z',c='M39 17L43 4 57 2 61 16 50 20Z';return feather(BONE,TAN,'M44 14L30 9 18 -5 34 -4 45 6 50 13Z')+out(INK,swell(c,.6))+facet(T.c,c,[T.l,47,24,49,0],[T.d,56,24,55,0])+out(INK,swell(b,.6))+facet(T.c,b,[T.l,45,30,45,8],[T.d,60,30,58,8])+facet(GOLD,'M39.6 14L50 17 60.6 13.4 61 16.4 50 20 39 17Z',[AGED,54,24,54,8])}
const lantern=()=>shaft(76,10)+facet(GOLD,'M70 15L76 1 82 15Z',[AGED,76,16,76,0])+out(INK,swell('M64 24L76 14 88 24 86 43 76 47 66 43Z',1))+facet(AGED,'M64 24L76 14 88 24 86 43 76 47 66 43Z',[GOLD,76,50,76,10])+facet('#ffd66f','M68 26L84 26 82 41 76 43 70 41Z',[GLOW,79,46,80,20])+p('#fffbe6','M76 28L79 35 76 40 73 35Z')+p(INK,'M75.3 25L76.7 25 76.7 30 75.3 30Z')

function crew(id,F,T){
 const u=CREW[id],c=FUR[u.fur],L=legs(c,u.leg),h=u.hat
 const o={tail:tail(F,c,u.tail),...L,body:trunk(F,T,c,u.trunk),cape:u.cape(F,T,c),collar:u.collar(F,T,c),arm:arm(T,c,{...u.arm,bow:u.bow}),off:off(T,c,u.off||{w:u.arm.w,bare:u.arm.bare}),
  head:!F&&u.backHead?u.backHead(T,c):head(F,c,u.head)}
 if(h&&(F||id!=='scout'))o.hat=!F&&u.backHat?u.backHat(T):h(F,T,c)
 if(!F&&id==='scout')o.head+=p(INK,'M31 19L50 16 69 19 69 24 50 21.4 31 24Z')
 if(u.bow){o.bow=u.bowArt(T)+fist(c,83,52,.9);o.arrow=u.arrow(T)}else o.gear=u.gear(F,T,c)
 if(['willow','burrow','nib','waykeeper'].includes(id))o.grip=grip(c)
 return o}

function pip(F,T){
 const c=FUR.russet,[l,m,d]=c
 const limb=(C,W,foot)=>{const r=ribbon(C,W);return out(d,r.all)+out(m,r.band(.03,.96,-.4,.9))+out(INK,r.band(.62,1,-1.15,1.15))+out(IVORY,r.band(.56,.66,-1.3,1.3))+(foot||'')}
 const scarfTail=(P,h)=>cloth(T,P,{hem:h,hw:.9})
 if(F){const t={f:[3,9,10,10,11,8,0],path:[[45,58],[42,44],[50,31],[62,28],[72,21],[70,10],[58,3]],n:8,k:.42,t:.82}
  return{tail:tail(1,c,t),off:limb([[31,65],[27,71],[29,78]],[3.6,3.2,2.8]),arm:limb([[57,64],[61,69],[58,75]],[3.6,3.2,2.8]),
   legF:limb([[37,72],[36,81],[39,88]],[4.6,3.6,2.8],p(INK,'M35 86L42 86 41.6 92 34 92Z')),legN:limb([[47,73],[47,85],[44,95]],[5,3.9,3],p(INK,'M40.6 93L47.6 93 47 100 38.6 100Z')),
   body:facet(INK,'M32 62L44 57 58 62 57 74 52 80 44 83 35 78 31 70Z',[NAVY,40,86,42,54],['#0b1f28',52,86,53,54])+facet(IVORY,'M40 66L50 66 47 78 43 78Z',[TAN,46,82,47,62])+p(GOLD,'M33 74L45 78 57 73 56 76 45 81 34 77Z'),
   scarf:scarfTail('M36 60L24 61 10 73 1 72 8 80 5 87 19 80 31 72 40 70Z',[[1,72],[8,80],[5,87],[19,80],[31,72]])+cloth(T,'M31 59L46 64 61 58 64 65 57 72 45 76 34 72 29 65Z',{hem:[[29,65],[34,72],[45,76],[57,72],[64,65]],hw:1}),
   head:small(head(1,c,{type:'hunter'}),46,59)}}
 return{off:limb([[33,41],[29,48],[30,55]],[3.6,3.2,2.8]),arm:limb([[54,41],[58,48],[57,55]],[3.6,3.2,2.8]),
  legF:limb([[50,62],[51,72],[52,80]],[4.8,3.7,2.8],p(INK,'M48.4 78L55 78 56.6 84 48 84Z')),legN:limb([[39,62],[39.6,73],[42,82]],[4.8,3.7,2.8],p(INK,'M38.4 80L45 80 45.4 87 36.6 87Z')),
  head:small(head(0,c,{type:'hunter'}),47,32),body:facet(INK,'M31 40L44 35 57 40 56 58 52 67 43 70 34 66 31 54Z',[NAVY,38,74,42,32],['#0b1f28',51,74,51,32])+p(GOLD,'M32 60L44 64 56 59 55 62 44 67 33 63Z'),
  scarf:scarfTail('M36 37L22 40 10 50 0 50 6 59 2 67 17 60 30 52 40 47Z',[[0,50],[6,59],[2,67],[17,60],[30,52]])+cloth(T,'M31 35L46 33 61 35 63 43 46 50 30 43Z',{hem:[[30,43],[46,50],[63,43]],hw:1}),
  tail:tail(0,c,{b:[1,6,9.5,11,10,7,0],own:1,path:[[45,50],[60,48],[75,55],[76,69],[65,78],[55,85],[58,97]],n:8,k:.42,t:.8})}}
const small=(a,x,y,k=.68)=>`<g transform="translate(${f(x-50*k)} ${f(y-40*k)}) scale(${k})">${a}</g>`

function briar(F,T){
 const c=FUR.gold,[l,m,d]=c,fur=FUR.russet,path=[[42,72],[17,67],[13,46],[36,35],[37,16],[11,9]],R=q=>q.map(([x,y])=>[100-x,y])
 const tl=tail(F,fur,{own:1,path:F?path:R(path),f:[4,9,11.5,11.5,11,0],b:[1,9,10,8,6.6,0],n:9,k:.36,t:.8})
 const crown=(()=>{const P='M35 21L28 2 39 10 42 -4 50 8 58 -7 62 9 74 0 66 21 51 25Z';return out(INK,swell(P,.7))+facet(GOLD,P,[BONE,43,30,45,-8,35,-8,37,30],[AGED,57,30,59,-8])+facet(T.c,'M50 9L55 15 51 23 46 15Z',[T.l,50,26,50,4])})()
 const leg=(x,y,s)=>{const r=ribbon([[x+(s<0?2:-2),54],[x,72],[x-s*.4,y-3]],[6.4,5.2,4]);return out(INK,r.all)+out(NAVY,r.band(.1,.95,.1,.8))+facet(AGED,`M${x-5} ${y-14}L${x+5} ${y-14} ${x+4.6} ${y-3} ${x+(s>0?8:5)} ${y+3}L${x-(s<0?8:5)} ${y+3}L${x-4.6} ${y-3}Z`,[GOLD,x-1,y+6,x,y-20],['#5c4326',x+2.4,y+6,x+2.4,y-20])+p(IVORY,`M${x-5.8} ${y-16}L${x+5.8} ${y-16} ${x+5.4} ${y-12} ${x-5.4} ${y-12}Z`)}
 const H=small(head(F,fur,{type:'hunter'}),51,46,1)
 const ermine=(P,cuts)=>out(INK,swell(P,.7))+facet(IVORY,P,...cuts)
 if(F)return{tail:tl,legs:leg(57,90,1)+leg(42,94,-1),
  coat:cloth(T,'M37 45L22 52 6 84 20 80 32 88 41 72 50 62 60 72 68 84 80 78 86 80 77 54 64 45Z',{hem:[[6,84],[20,80],[32,88],[41,72],[50,62],[60,72],[68,84],[80,78],[86,80]],hw:1.8})+facet(T.l,'M62 46L72 43 81 48 77 56 66 56Z',[T.c,70,60,72,40]),
  chest:facet(GOLD,'M39 48L63 48 62 62 51 76 40 62Z',[BONE,46,80,48,44],[AGED,56,80,57,44])+facet(INK,'M40 68L51 78 62 68 60 80 51 84 42 80Z',[NAVY,51,86,51,60]),
  off:(()=>{const r=ribbon([[38,51],[28,57],[29,67]],[6,5,4]);return out(T.d,r.all)+out(T.c,r.band(.02,.75,-.2,.9))+out(IVORY,r.band(.66,.88,-1.35,1.35))+fist(fur,29,68,1.1)})(),
  gear:(()=>{const P='M73 53L81 51 88 80 85 91 78 82Z';return out(INK,swell(P,.7))+facet(ICE,P,[BONE,82,92,76,48],['#7fa3a5',85,92,79,48])+facet(GOLD,'M65 53L86 47 87.4 51 80 54 67 57.4Z',[AGED,66,57,88,51])+facet(GOLD,'M72 33L77 32 78 39 73 40Z',[BONE,75,44,75,30])+fist(fur,75.6,45,1.15)})(),
  collar:ermine('M26 47L38 42 51 47 64 42 77 46 71 51 74 57 64 56 60 63 51 57 42 63 38 56 28 58 31 52Z',[[BONE,46,66,48,38],[TAN,58,66,58,38]])+[[35,52],[43,56],[59,56],[67,51]].map(([x,y])=>p(INK,`M${x-1} ${y-1.6}L${x+1} ${y-1.6} ${x} ${y+2.6}Z`)).join(''),
  head:H+crown,badge:disc(INK,51,59,5.4,9)+disc(GOLD,51,59,4.5,9)+facet(T.c,'M51 55.4L54 59 51 62.8 48 59Z',[T.l,51,64,51,54])}
 return{legs:leg(57,87,1)+leg(41,94,-1),
  coat:cloth(T,'M32 43L68 43 82 64 90 82 74 78 58 83 46 79 28 88 6 84 19 62Z',{hem:[[6,84],[28,88],[46,79],[58,83],[74,78],[90,82]],hw:2,slash:'M43 54L49 54 42 80 35 84Z'}),
  arm:(()=>{const r=ribbon([[62,48],[72,51],[76,57]],[6.4,5.4,4]);return out(T.d,r.all)+out(T.c,r.band(.02,.75,-.9,.1))+out(IVORY,r.band(.66,.88,-1.3,1.3))+fist(fur,76,57,1.1)})(),
  gear:(()=>{const P='M70.6 48L71 16 76 3 82 16 82.4 48Z';return out(INK,swell(P,.7))+facet(ICE,P,[BONE,74.4,50,74,4],['#7fa3a5',78,50,76,4])+facet(GOLD,'M63 47L76 49 89 46 89 50 76 53.6 63 51Z',[AGED,77,60,77,40])+p(AGED,'M74 52L78.4 52 79 64 75 64Z')+disc(GOLD,77,66,2.8,8)})(),grip:grip(fur),
  head:H+crown,collar:ermine('M20 46L36 39 51 43 66 39 81 46 73 51 76 58 65 57 60 65 51 59 42 65 36 57 25 58 29 51Z',[[BONE,46,66,48,36],[TAN,60,66,60,36]])+[[33,50],[43,55],[59,55],[69,50]].map(([x,y])=>p(INK,`M${x-1} ${y-1.6}L${x+1} ${y-1.6} ${x} ${y+2.6}Z`)).join(''),tail:tl}}

export function paint(id,front,red){
 if(id!=='pip'&&id!=='kingbriar'&&!Object.hasOwn(CREW,id))return null
 seed=1;for(const ch of id)seed=Math.imul(seed^ch.charCodeAt(0),2654435761)|0
 const T=red?RED:TEAL,F=!!front
 return id==='pip'?pip(F,T):id==='kingbriar'?briar(F,T):crew(id,F,T)
}
