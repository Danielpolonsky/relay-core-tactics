// Bramble crew, ten new figures. Self-contained: paint(id,front,red) returns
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
const FT=[[48,58],[24,51],[14,30],[27,12],[52,4],[82,-1]],FLAME=[[48,58],[25,54],[14,36],[21,16],[23,2],[10,-9]],LASH=[[48,58],[28,58],[11,48],[10,28],[24,14],[12,0]],HOOK=[[48,58],[24,57],[9,42],[10,23],[23,11],[38,14]],PLUME=[[48,58],[27,53],[17,34],[23,14],[38,1],[34,-10]],BT=[[43,61],[53,66],[63,72],[65,82],[58,89],[62,98]]
function tail(front,F,o={}){
 const w=(front?(o.f||[3,8.5,11,10.5,8,0]).map((v,i)=>v*([1,1,1.1,1.05][i]||1)):o.b||[.8,5.4,7.6,8,6,0]),r=ribbon(o.path&&(front||o.own)?o.path:front?FT:BT,w,o.n||9,o.k??.28),[l,m,d]=F,s=front?1:-1,q=(a,b)=>s>0?[a,b]:[-b,-a],tip=o.tip||IVORY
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
HEAD.bare='M36 23Q40 13 50 12.5Q60 13 64 23Q69 26 69 32L73 36 68 37.5 69 42 62.5 42.5Q57 49 50 50Q43 49 37.5 42.5L31 42 32 37.5 27 36 31 32Q31 26 36 23Z'
const EAR={bare:['','',34],hunter:['M34.6 4L42 11 41.5 17 38.6 19Z','M65.4 4L58 11 58.5 17 61.4 19Z',33],brute:['M30 9L39 12.6 39 17 35.6 20Z','M70 9L61 12.6 61 17 64.4 20Z',36],lean:['M38 1L44 8 44 15 40.8 18Z','M62 1L56 8 56 15 59.2 18Z',31],torn:['M32 9L35 12 37.4 7 41.4 13 38 20Z','M66 2L59 10 59 17 62 18Z',34]}
function head(front,F,o={}){
 const ty=o.type||'hunter',[l,m,d]=F,P=shape(HEAD[ty],.14),[e1,e2,hw]=EAR[ty],k=hw/33,X=x=>f(50+(x-50)*k)
 let a=out(INK,swell(P,.9))+facet(m,P,[l,46,56,48,-8,20,-8,34,56],[d,58,56,55,-8])
 if(!front)return a+(e1&&p(d,e1)+p(INK,e2))+p(l,'M47 16L51 14 53 26 50 40 46.4 27Z')+p(d,'M38 42L44 43 47 40 50 45 54 40 58 43 62 41 57 48 50 50 43 48Z')+dry(m,46,24,46.6,36,-5,2,4)
 if(e1)a+=p(INK,e1)+p(INK,e2)+out(IVORY,shape(e1).map(([x,y])=>[x*.45+38*.55-1.6,y*.45+15*.55]))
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

// ---- Shared pieces for the new ten -----------------------------------------
const CREW={},WOOD=['#a87a48','#75502f','#432f24'],GREEN=['#a9b06a','#74834a','#414f31'],STRAW=['#f0d995','#d2ab5c','#8f6d38'],NUT=['#d9ab63','#a8743a','#694326']
export const motion={}
const ol=(c,d,...k)=>out(INK,swell(d,.75))+facet(c,d,...k)
const rod=(C,W,[l,m,d],k=.6)=>{const r=ribbon(C,W);return out(INK,swell(r.all,k))+out(d,r.all)+out(m,r.band(.02,.98,-.85,.45))+out(l,r.band(.05,.92,-.7,-.1))}
const pole=(x,y,X,Y,w=1.9)=>rod([[x,y],[(x+X)/2,(y+Y)/2],[X,Y]],[w,w*1.1,w*.9],[TAN,AGED,'#4f3823'],.5)
const star=(x,y,r,k,n,a0=0)=>Array.from({length:n*2},(_,i)=>{const a=a0+i/n*Math.PI,q=i%2?r*k:r*(1+(rnd()-.5)*.14);return[x+Math.cos(a)*q,y+Math.sin(a)*q]})
const burr=(x,y,r,c=GREEN)=>{const P=star(x,y,r,.62,11,.2);return out(INK,swell(P,.6))+out(c[1],P)+out(c[2],cut(P,[x+r*.25,y+r,x+r*.1,y-r]))+disc(c[0],x-r*.2,y-r*.2,r*.36,7)+disc(c[2],x-r*.1,y-r*.15,r*.14,6)}
const tag=(x,y,s=1)=>p(INK,`M${x-3*s} ${y-.6}L${x+3*s} ${y-1} ${x+3.6*s} ${y+9*s} ${x-2.6*s} ${y+9.6*s}Z`)+p(BONE,`M${x-2.3*s} ${y}L${x+2.4*s} ${y-.3} ${x+2.9*s} ${y+8.2*s} ${x-2*s} ${y+8.8*s}Z`)+p('#a3392c',`M${x-1.2*s} ${y+3*s}L${x+1.8*s} ${y+2.8*s} ${x+1.9*s} ${y+4.2*s} ${x-1.1*s} ${y+4.4*s}Z`)
const nutlet=(x,y,s=1)=>ol(NUT[1],`M${x-4*s} ${y}L${x+4*s} ${y} ${x+2.6*s} ${y+6*s} ${x} ${y+9*s} ${x-2.8*s} ${y+6*s}Z`,[NUT[0],x-.6,y-1,x-.4,y+10])+p('#4a3227',`M${x-5*s} ${y+.8}L${x-4*s} ${y-3*s} ${x-.6} ${y-4.4*s} ${x} ${y-6.4*s} ${x+1} ${y-4.4*s} ${x+4*s} ${y-3*s} ${x+5*s} ${y+.8}Z`)
// A frond with paired leaflets that shorten toward the tip.
const fern=(C,w,[l,m,d],n=8)=>{const r=ribbon(C,[w*.3,w*.95,w,w*.7,0],n,.62),v=ribbon(C,C.map((_,i)=>i===C.length-1?.2:.8))
 return out(INK,swell(r.all,.6))+out(m,r.all)+out(d,r.band(.02,.98,0,.98,.62))+out(l,r.band(.2,.86,-.62,-.12,.5))+out(BONE,v.all)}
const strap=(C,w,c=WOOD)=>rod(C,C.map(()=>w),c,.5)
const buckle=(x,y,s=1)=>p(INK,`M${x-3.4*s} ${y-3*s}L${x+3.4*s} ${y-3*s} ${x+3.4*s} ${y+3*s} ${x-3.4*s} ${y+3*s}Z`)+p(GOLD,`M${x-2.8*s} ${y-2.4*s}L${x+2.8*s} ${y-2.4*s} ${x+2.8*s} ${y+2.4*s} ${x-2.8*s} ${y+2.4*s}Z`)+p(INK,`M${x-1.4*s} ${y-1.1*s}L${x+1.5*s} ${y-1.1*s} ${x+1.5*s} ${y+1.1*s} ${x-1.4*s} ${y+1.1*s}Z`)+p(BONE,`M${x-2.8*s} ${y-2.4*s}L${x+1*s} ${y-2.4*s} ${x+.6*s} ${y-1.6*s} ${x-2.8*s} ${y-1.4*s}Z`)
const wrap=(T,F)=>{const P=F?'M31 38L40 41 50 44 60 41 69 38 67 47 58 52 50 54 41 52 33 47Z':'M30 38L50 35 70 38 69 47 50 52 31 47Z';return out(T.d,swell(P,.6))+facet(T.c,P,[T.l,47,60,44,30],[T.d,60,60,58,30])}

function crew(id,F,T){
 const u=CREW[id],c=FUR[u.fur],a=u.arm||{},b=u.off||{w:a.w,bare:a.bare}
 const o={tail:tail(F,c,u.tail),...legs(c,u.leg),body:trunk(F,T,c,u.trunk),cape:u.cape(F,T,c),collar:u.collar(F,T,c),arm:arm(T,c,a),off:(!F&&u.held?u.held(T,c):'')+off(T,c,b)+(F&&u.held?u.held(T,c):''),
  head:!F&&u.backHead?u.backHead(T,c):head(F,c,u.head)+(F&&u.face?u.face(T,c):''),gear:u.gear(F,T,c)}
 if(u.hat)o.hat=u.hat(F,T,c)
 if(u.grip)o.grip=grip(c)
 return o}
export function paint(id,front,red){
 if(!Object.hasOwn(CREW,id))return null
 seed=1;for(const ch of id)seed=Math.imul(seed^ch.charCodeAt(0),2654435761)|0
 return crew(id,!!front,red?RED:TEAL)
}
const ruff=(F,[l,m,d],n)=>{const P=F?'M27 40L36 36 50 42 64 36 73 40 68 43 72 48 63 47 62 53 55 49 50 57 45 49 37 53 37 47 28 48 32 43Z':'M26 40L36 34 50 37 64 34 74 40 69 44 72 50 62 49 58 56 50 51 42 56 38 49 28 50 31 44Z';return out(INK,swell(P,.7))+facet(m,P,[l,46,60,47,30],[d,58,60,57,30])+dry(l,46,42,58,42,0,8,4)}
const hood=(T,d,back)=>{const P=shape(d);let a=out(T.d,swell(P,.7))+facet(T.c,P,[T.l,34,60,45,-5,51,-5,45,60],[T.d,61,60,54,-5])
 if(back)a+=p(IVORY,'M50.4 6L52 6 51.4 26 49 44 47.4 43.6 49.6 26Z')+dry(T.c,39,40,44,16,-6,3,6)+dry(T.c,59,44,57,22,5,3,4)
 return a}

// ---- Cleaver: bailiff in a crooked stovepipe, burr on a gaff line -----------
CREW.cleaver={fur:'ash',grip:1,tail:{path:LASH,f:[2.4,6,7.5,8.5,8,0],n:9,k:.5,t:.86},leg:{boot:'boot',w:.92},trunk:{chest:'strap',w:.92},arm:{w:.95},off:{w:.95,mid:[25,46],to:[22,60]},head:{type:'bare'},
 cape:(F,T)=>F?cloth(T,'M36 39L25 43 19 60 12 78 5 92 17 88 25 96 33 82 40 62 45 45Z',{hem:[[5,92],[17,88],[25,96],[33,82]]})+cloth(T,'M57 40L66 39 73 52 74 70 80 90 70 86 64 94 59 74Z',{hem:[[59,74],[64,94],[70,86],[80,90]]})+tag(20,72,.9)+burr(20,70,4)+burr(31,62,3.4)
  :cloth(T,'M32 37L68 37 73 58 80 90 68 85 58 95 50 70 42 96 28 87 8 93 24 60Z',{hem:[[8,93],[28,87],[42,96],[50,70],[58,95],[68,85],[80,90]]})+tag(27,68)+burr(27,66,4.4)+tag(38,54,.9)+burr(38,52,3.8)+burr(22,80,3.4),
 collar:(F,T)=>F?ol(T.c,'M27 30L36 40 50 47 64 40 73 30 72 45 60 53 50 60 40 53 28 45Z',[T.l,44,62,34,28],[T.d,56,62,66,28])+facet(IVORY,'M45 46L55 46 53 54 50 62 47 54Z',[TAN,50,64,50,44]):ol(T.c,'M26 28L38 35 50 37 62 35 74 28 72 46 50 51 28 46Z',[T.l,40,55,38,26],[T.d,62,55,62,26]),
 face:()=>disc(INK,58.4,31.6,6.6,10)+disc(GOLD,58.4,31.6,5.8,10)+disc(ICE,58.4,31.6,4.3,9)+p('#fffbe6','M55.4 33L59.6 28.2 61 28.8 56.6 34.4Z')+trim(GOLD,[[63,35],[67,42],[64,50]],.6),
 hat:(F,T)=>ol(T.d,'M37 18L39 4 33 -8 45 -11 62 -8 60 4 63 18Z',[T.c,55,20,54,-12],[T.l,44,20,43,-12],[T.d,48,20,47,-12])+p(BONE,'M37.6 11L50 13.6 62.4 11 62.8 15.6 50 18.4 37.4 15.6Z')+ol(T.c,'M24 15L37 16.4 50 19 63 16.4 77 13 70 21 50 25 31 22Z',[T.l,46,30,46,10],[T.d,62,30,60,10])+(F?burr(58,10,5):burr(42,8,5)),
 gear:()=>pole(81,16,73,93)+rod([[81,19],[82,6],[91,0],[100,7],[96,17]],[2.4,2.9,2.9,2.2,.2],[BONE,ICE,STEEL],.7)+p(GOLD,'M77.6 17L84.6 17.6 84 23.6 77 23Z')+rod([[97,15],[96,23],[91,31]],[1,1,1],[BONE,TAN,AGED],.55)+burr(90,36,8.6)}
motion.cleaver={base:'burrow',walk:'stride',stance:'stand',near:'upper',far:'whip',fall:'spinout',arrive:'drop',pastime:'survey',tempo:.94,heft:.97,pace:215,tool:'pick',hat:'flare'}

// ---- Teasel: thorn-cone crest, goad and snare, eyes painted behind ----------
const THORN=['#c7a3b4','#8d6a86','#54405c']
CREW.teasel={fur:'honey',grip:1,tail:{path:HOOK,f:[2,5,6.6,7,6,0],n:12,k:.6,rings:[.3,.44,.58,.72],t:.88},leg:{boot:'wrap',w:.86},trunk:{chest:'strap',w:.86},arm:{w:.84,bare:1},off:{w:.84,bare:1,mid:[24,44],to:[18,55]},head:{type:'lean'},
 cape:(F,T)=>F?cloth(T,'M37 39L64 39 76 46 70 52 74 60 64 58 62 68 54 60 48 70 43 60 34 68 34 57 23 62 28 51 19 50Z',{g:.05,hem:[[23,62],[34,57],[34,68],[43,60],[48,70],[54,60],[62,68],[64,58],[74,60]],hw:.9}):cloth(T,'M33 37L67 37 80 50 72 56 74 68 62 66 58 80 49 70 40 82 35 68 20 74 25 58 13 54Z',{g:.05,hem:[[20,74],[35,68],[40,82],[49,70],[58,80],[62,66],[74,68]],hw:.9}),
 collar:(F,T)=>[[27,45,14,33],[34,46,24,28],[66,46,76,30],[73,45,86,36]].map(([x,y,X,Y])=>ol(THORN[1],`M${x-3} ${y}L${X} ${Y} ${x+3} ${y+1}Z`,[THORN[0],X,Y,x,y+2])).join('')+wrap(T,F),
 held:()=>rod([[18,58],[8,66],[6,79],[15,86],[24,79],[21,67],[17,60]],[1.1,1.2,1.2,1.2,1.2,1.2,1.1],[BONE,TAN,AGED],.5)+p(GOLD,'M14.6 57L21.6 57 21.6 62 14.6 62Z'),
 backHead:(T,c)=>head(0,c,{type:'lean'})+ol(IVORY,'M35 24L50 20 65 24 63 37 50 46 37 37Z',[TAN,55,48,54,18])+p(INK,'M37.4 26L48 30 46 35 39.4 33Z')+p(INK,'M62.6 26L52 30 54 35 60.6 33Z')+p(GLOW,'M40 28.4L46.4 31 44.6 33.2 41 32Z')+p(GLOW,'M60 28.4L53.6 31 55.4 33.2 59 32Z')+p(T.c,'M44 38L50 40 56 38 50 43Z'),
 hat:(F,T)=>{const b=(C,k)=>rod(C,[2.6,3,2,0],k,.6),A=[T.l,T.c,T.d];let a=b([[43,18],[28,14],[21,2],[26,-10]],A)+b([[57,18],[72,14],[79,2],[73,-10]],[T.c,T.d,T.d])
  const P=[];for(let i=0;i<=9;i++){const t=i/9,w=12.5*Math.sin(Math.PI*(.2+t*.72));P.push([50-w-2.6,17-t*27],[50-w+.6,15.2-t*27])}for(let i=9;i>=0;i--){const t=i/9,w=12.5*Math.sin(Math.PI*(.2+t*.72));P.push([50+w-.6,15.2-t*27],[50+w+2.6,17-t*27])}
  a+=out(INK,swell(P,.7))+out(THORN[1],P)+out(THORN[2],cut(P,[55,20,54,-12]))+out(THORN[0],cut(P,[43,-12,44,20]))
  for(let j=0;j<4;j++)for(let i=0;i<4;i++){const x=42.5+i*4.6+(j%2)*1.8,y=11-j*5.4;a+=p(j===2?BONE:i<2?THORN[2]:THORN[0],`M${x-1.2} ${y+1.6}L${x} ${y-2.8} ${x+1.2} ${y+1.6}Z`)}
  return a+ol(GOLD,'M37 16L50 18.6 63 16 62.6 20.6 50 23.6 37.4 20.6Z',[BONE,46,30,46,10],[AGED,57,30,56,10])},
 gear:()=>pole(80,20,73,95)+rod([[80,22],[74,14],[74,-4]],[2,2.2,0],[BONE,ICE,STEEL],.6)+rod([[81,22],[88,14],[89,-6]],[2,2.4,0],[BONE,ICE,STEEL],.6)+ol(THORN[1],star(80.4,26,7,.6,9),[THORN[0],80,18,79,36])}
motion.teasel={base:'willow',walk:'prowl',stance:'stand',near:'thrust',far:'cast',fall:'tumble',arrive:'drop',pastime:'peer',tempo:1.16,heft:.92,pace:228,tool:'sprig',hat:'leaf'}

// ---- Filbert: husk beret, waxed moustache, a coat lined with the same acorn --
CREW.filbert={fur:'walnut',tail:{path:PLUME,f:[2.6,7,10,9,5,0],n:8,k:.34},leg:{boot:'wrap',w:.8},trunk:{chest:'bib',w:.84},arm:{w:.84},off:{w:.84,mid:[22,43],to:[11,50]},head:{type:'bare'},
 cape:(F,T)=>F?cloth(T,'M58 39L66 39 76 54 82 80 72 77 66 86 59 66Z',{hem:[[59,66],[66,86],[72,77],[82,80]]})+cloth(T,'M42 38L28 41 9 47 -1 56 1 88 12 83 22 92 36 84 43 60Z',{hem:[[1,88],[12,83],[22,92],[36,84]],hw:1.6})+facet(TAN,'M39 46L28 48 11 54 5 60 7 80 14 77 23 84 33 78 39 60Z',[IVORY,20,90,18,40,30,40,32,90],[AGED,34,90,34,40])+[[13,62],[23,60],[32,57],[18,74],[28,71]].map(([x,y])=>nutlet(x,y,.82)).join('')
  :cloth(T,'M33 37L67 37 76 54 84 82 72 78 62 90 50 82 36 93 24 82 6 90 3 58 18 45Z',{hem:[[6,90],[24,82],[36,93],[50,82],[62,90],[72,78],[84,82]],hw:1.6})+[['M16 58L29 55 31 67 18 70Z',IVORY],['M36 66L47 65 48 77 37 78Z',TAN],['M42 50L51 50 51 59 43 60Z',GOLD]].map(([d,c])=>out(T.d,swell(d,1))+p(c,d)).join('')+trim(INK,[[14,63],[24,61],[33,59]],.5),
 collar:(F,T,c)=>ruff(F,[BONE,IVORY,TAN],4)+(F?ol(T.c,'M50 50L39 45 40 57Z',[T.l,42,60,42,40])+ol(T.c,'M50 50L61 45 60 57Z',[T.d,50,60,50,40])+disc(GOLD,50,51,2.6,8):''),
 face:()=>[1,-1].map(s=>{const X=x=>50+s*(x-50);return rod([[X(50.5),41],[X(59),44],[X(68),41],[X(70),34],[X(65),33]],[1.6,2.8,1.9,1.3,.2],['#8b6041','#432c27','#2a1c1c'],.5)}).join(''),
 hat:(F,T)=>{const r=ribbon([[55,19],[46,6],[29,0],[14,7],[8,20]],[13,14,11,7.5,3.4]);let a=nutlet(7,23,1.05)+out(INK,swell(r.all,.8))+out(T.c,r.all)+out(T.d,r.band(.02,.98,-1,-.35))+out(T.l,r.band(.05,.9,.3,.82));for(const t of[.4,.6,.79])a+=out(IVORY,r.band(t,t+.07,-1,1))
  return a+ol(GREEN[1],'M31 25L27 17 33 14 37 9 44 11 50 7 57 11 64 8 67 14 74 16 69 25 64 20 59 26 54 21 50 27 45 21 40 26 36 20Z',[GREEN[0],46,30,46,4],[GREEN[2],59,30,58,4])},
 gear:(F,T,c)=>ol('#2f2320','M66 40L92 38 90 46 69 47Z')+p(GLOW,'M71 41L88 40 85 31 76 24 73 32Z')+p('#fffbe6','M77 40L82 40 80 28Z')
  +ol(NUT[1],'M66 41L79 43 92 39Q94 52 84 60L80 64 76 60Q66 54 66 41Z',[NUT[0],73,66,72,36],[NUT[2],84,66,85,36])+ol('#5a3a2b','M66 38Q59 26 68 16L67 9 73 9 74 14Q86 14 92 25L83 29 74 30Z',[ '#8b6041',70,44,76,8],['#33262a',82,40,84,8])+p(GOLD,'M64 37.4L73 28 92 23.6 93 27 75 32 67 40.4Z')+disc(GOLD,66.4,40,2.6,8)+fist(c,76,59,1)+p(IVORY,'M70 63.4L81 64 80.6 68.4 71 68Z')}
motion.filbert={base:'kingnut',walk:'strut',stance:'stand',near:'swing',far:'hurl',fall:'short',arrive:'somersault',pastime:'toss',tempo:1.1,heft:.93,pace:208,tool:'nut',hat:'plume'}

// ---- Juniper: a pack taller than the runner, and a skillet ------------------
const BERRY=['#8fa3b8','#50677f','#2c3f55'],PACK=['#c69a62','#8f6840','#523a2a']
const roll=(T,x,X,y,r)=>ol(T.c,`M${x} ${y-r}L${X} ${y-r-1} ${X} ${y+r-1} ${x} ${y+r}Z`,[T.l,X,y-r*.35,x,y-r*.25],[T.d,x,y+r*.35,X,y+r*.25])+[x,X].map((q,i)=>disc(INK,q,y-(i?1:0),r+.8,12)+disc(i?T.d:T.c,q,y-(i?1:0),r,12)+disc(IVORY,q,y-(i?1:0),r*.66,11)+disc(T.d,q,y-(i?1:0),r*.42,9)).join('')
CREW.juniper={fur:'russet',grip:1,tail:{path:[[48,60],[27,66],[11,60],[4,44],[-3,30]],f:[3,7,9,8.5,0],n:8,k:.36,t:.74},leg:{boot:'boot',w:.98},trunk:{chest:'bib',w:.95},arm:{w:.95,bare:1},off:{w:.95,bare:1,mid:[26,48],to:[29,58]},head:{type:'bare'},
 cape:(F,T)=>F?pole(23,-8,27,70,2)+pole(77,-9,73,68,2)+ol(PACK[1],'M22 12L78 10 80 50 72 68 28 70 19 52Z',[PACK[0],32,80,31,0],[PACK[2],70,80,71,0])+roll(T,19,79,0,8.6)+[34,64].map(x=>strap([[x,-9],[x+.5,0],[x,9]],1.5)).join('')
   +ol('#c98145','M13 30L10 14 15 7 21 12 22 30Z',['#ddab62',17,34,16,4])+ol(PACK[1],'M9 28L24 27 25 52 13 54Z',[PACK[0],17,60,15,20])+p(IVORY,'M9 28L24 27 24.4 31 9.8 32.4Z')
  :cloth(T,'M30 56L68 56 78 72 72 86 60 79 50 90 38 81 24 88 20 72Z',{hem:[[24,88],[38,81],[50,90],[60,79],[72,86]]}),
 collar:(F,T)=>F?wrap(T,F)+strap([[36,42],[35,52],[38,66]],2)+strap([[64,42],[65,52],[62,66]],2)+buckle(36,53,.8)+buckle(64,53,.8)
  :pole(25,30,27,76,2)+pole(73,30,71,76,2)+ol(PACK[1],'M25 34L73 33 76 56 70 73 30 74 22 58Z',[PACK[0],37,80,35,20],[PACK[2],62,80,64,20])+ol(PACK[1],'M33 50L64 49.4 62 67 36 68Z',[PACK[0],46,74,46,40])+p(IVORY,'M33 50L64 49.4 63.4 54.6 34 55.4Z')+buckle(48.6,55,1)+ol(PACK[1],'M14 46L25 44 26 64 17 66Z',[PACK[0],20,70,18,40])+ol('#c98145','M15 46L14 34 18 30 23 34 24 45Z',['#ddab62',19,50,18,28]),
 face:(T)=>ol(T.c,'M35 24Q38 9 50 8Q62 9 65 24L50 20Z',[T.l,45,30,45,0],[T.d,57,30,57,0])+p(IVORY,'M34.6 21L50 16.6 65.4 21 65.6 25 50 20.8 34.4 25Z')+[[44,12],[50,9.6],[56,12]].map(([x,y])=>disc(INK,x,y,3.7,9)+disc(BERRY[1],x,y,3,9)+disc(BERRY[0],x-.8,y-.8,1.2,7)).join(''),
 backHead:(T,c)=>head(0,c,{type:'bare'})+ol(PACK[1],'M25 24L74 23 74.6 46 50 52 24.6 47Z',[PACK[0],37,60,35,0],[PACK[2],62,60,64,0])+roll(T,20,78,15,9)+[35,63].map(x=>strap([[x,5],[x+.5,16],[x,30]],1.5)).join('')+buckle(35,30,.9)+buckle(63,30,.9),
 gear:(F,T)=>pole(80,34,74,82,2.2)+disc(TAN,74,80,1.3,7)+(q=>out(INK,swell(q,1))+out('#334852',q))(star(83,20,15.6,.985,10))+disc(STEEL,82.6,19.6,13.4,16)+disc('#1b2f39',83,20.6,11.2,15)+p(STEEL,'M75 15L81 11 90 12 82 15 76 21Z')+p(ICE,'M69.4 22L69.6 15 74 8.6 75.6 9.8 71.6 15.6Z')+p(GOLD,'M76.6 33L83.6 34 82.6 40 76 39Z')}
motion.juniper={base:'nib',walk:'brisk',stance:'stand',near:'bash',far:'hurl',fall:'tumble',arrive:'drop',pastime:'rap',tempo:1.12,heft:.98,pace:232,tool:'sling',hat:'tuft'}

// ---- Bracken: a thicket with eyes, fern-toothed sickle ----------------------
CREW.bracken={fur:'umber',tail:{path:HOOK,f:[3,7,8,7.5,5.5,0],n:14,k:.6,t:.9,tip:'#a5764a'},leg:{boot:'paw',w:1.08},trunk:{chest:'plate',w:1.04},arm:{w:1.1,bare:1},off:{w:1.1,bare:1,mid:[23,48],to:[25,63]},head:{type:'bare',eye:'#ffd66f'},
 cape:(F,T)=>{const A=[T.l,T.c,T.d];return F?fern([[40,44],[22,30],[6,32],[-5,44]],8,GREEN)+fern([[60,44],[79,28],[94,24],[104,32]],7,GREEN)+cloth(T,'M34 39L66 39 80 56 74 60 77 74 64 70 58 80 50 68 42 82 34 70 22 78 24 62 14 62Z',{g:.06})+fern([[38,42],[22,46],[9,58],[3,76]],7.5,A)+fern([[42,44],[34,56],[26,72],[24,88]],6.5,GREEN)+fern([[61,44],[74,52],[82,66],[84,82]],6,A)
   :fern([[42,42],[24,28],[8,30],[-4,42]],8,GREEN)+cloth(T,'M31 37L69 37 84 58 76 64 78 78 64 76 56 90 46 78 34 92 28 78 14 84 18 66 8 64Z',{g:.06})+fern([[36,42],[20,48],[8,62],[3,80]],8,A)+fern([[44,42],[36,58],[26,74],[22,92]],8,GREEN)+fern([[52,42],[52,60],[46,78],[42,95]],7.5,A)+fern([[63,42],[76,46],[86,56],[91,70]],6,GREEN)},
 collar:(F,T)=>{const A=[T.l,T.c,T.d];return fern([[42,46],[34,50],[27,54],[21,62]],4.6,A,7)+fern([[58,46],[66,50],[72,53],[77,60]],4.4,A,7)+fern([[50,43],[50,52],[49,60],[50,70]],5,GREEN,8)+wrap(T,F)},
 backHead:(T)=>hood(T,'M50 3L63 9 72 24 70 42 58 49 50 51 41 49 29 42 28 24 37 9Z',1)+fern([[50,46],[50,32],[49,16],[50,0]],8.5,[T.l,T.c,T.d],10)+fern([[42,44],[34,32],[30,18],[32,4]],5.6,GREEN,8)+fern([[58,44],[67,32],[70,18],[68,4]],5.6,GREEN,8),
 hat:(F,T)=>{const A=[T.l,T.c,T.d];return F?fern([[48,14],[38,-4],[24,-9],[10,0]],6.6,GREEN)+fern([[52,14],[62,-3],[74,-9],[86,-4]],6,GREEN)+hood(T,'M50 1L63 7 73 23 74 41 66 46 65 31 58 24 50 27 42 24 35 31 34 46 26 41 27 23 37 7Z')+fern([[50,22],[50,10],[52,-2],[60,-12]],6,A)+fern([[42,22],[34,18],[27,24],[23,35]],5,A,7)+fern([[58,22],[66,18],[73,23],[77,33]],4.6,A,7)
  :hood(T,'M32 30L68 30 74 46 50 53 26 46Z')},
 gear:(F,T,c)=>{const r=ribbon([[80,42],[80,22],[91,9],[103,18],[104,36]],[3.4,5.2,6,4.4,0],10,.4);return pole(80,38,73,74,2.4)+out(INK,swell(r.all,.8))+out(STEEL,r.all)+out(ICE,r.band(.03,.97,-.15,.8))+out(BONE,r.band(.1,.85,.35,.75))+ol(WOOD[1],'M75 37L85 38 84 47 75 46Z',[WOOD[0],79,50,80,30])+fist(c,76,57,1.08)}}
motion.bracken={base:'tuck',walk:'prowl',stance:'stand',near:'rake',far:'cast',fall:'sink',arrive:'surface',pastime:'stretch',tempo:.82,heft:1.05,pace:188,tool:'knife',hat:'hood'}

// ---- Sumac: seven stolen buckles, one stolen shoulder, plate shears ---------
const DRUPE=['#c0584a','#8a3038','#4f1f2b']
CREW.sumac={fur:'mahog',tail:{path:FLAME,f:[3,9,12,11,8,0],n:6,k:.5,t:.8},leg:{boot:'greave',w:1.08},trunk:{chest:'strap',w:1.08},arm:{w:1.15},off:{w:1.25,mid:[20,48],to:[21,64]},head:{type:'torn'},
 cape:(F,T)=>F?cloth(T,'M36 40L64 40 72 56 66 58 70 70 60 68 58 80 50 72 44 86 36 72 26 80 28 60Z',{g:.05})+[[31,68,IVORY],[41,71,GOLD],[60,69,STEEL]].map(([x,y,c])=>ol(c,`M${x-5} ${y-4}L${x+5} ${y-4} ${x+4} ${y+7} ${x} ${y+11} ${x-4.6} ${y+7}Z`,[c===STEEL?NAVY:AGED,x+1.4,y+20,x+1.4,y-9])).join('')
  :cloth(T,'M30 37L70 37 80 58 72 62 74 78 62 74 54 90 44 78 32 92 26 76 12 82 18 60Z',{g:.05,slash:'M36 40L41 40 66 72 62 74Z'})+[[24,60,GOLD],[36,64,IVORY],[49,65,STEEL]].map(([x,y,c])=>ol(c,`M${x-6} ${y-4}L${x+6} ${y-4} ${x+5} ${y+8} ${x} ${y+13} ${x-5.4} ${y+8}Z`,[c===STEEL?NAVY:AGED,x+1.6,y+20,x+1.6,y-9])).join(''),
 collar:(F,T)=>wrap(T,F)+(F?strap([[34,45],[48,57],[63,69]],2.3)+strap([[66,46],[52,58],[37,69]],2.3,['#8b6f8a','#5b4560','#33273a'])+[[39,50],[56,64],[61,50.6],[43.6,64]].map(([x,y])=>buckle(x,y,.95)).join('')+buckle(50.4,57.6,1.35):strap([[31,42],[48,54],[67,66]],2.4)+strap([[69,43],[52,55],[33,66]],2.4,['#8b6f8a','#5b4560','#33273a'])+buckle(50,55,1.5)+buckle(38,47.4,1)+buckle(62,48.6,1)),
 held:()=>ol(STEEL,'M44 36L35 24 20 22 7 31 4 46 11 56 27 54 41 48Z',[ICE,20,60,32,14,14,14,8,60],[NAVY,34,60,38,14])+trim(GOLD,[[5,46],[12,55],[27,53],[41,47]],1.8)+[[13,30,5,17],[24,24,21,9],[35,27,37,13]].map(([x,y,X,Y])=>ol(BONE,`M${x-3.4} ${y+2}L${X} ${Y} ${x+3.6} ${y}Z`,[TAN,x+.6,y+4,X,Y])).join('')+disc(GOLD,23,40,4,9)+disc(INK,23,40,1.8,7),
 face:(T)=>strap([[33,21],[50,29],[68,38]],1.2)+ol(WOOD[2],'M54 26L66 27 64 36 56 36Z')+buckle(60,31,1.05),
 hat:(F,T)=>{const cone=[];for(let i=0;i<=8;i++){const t=i/8,w=10*Math.sin(Math.PI*(.26+t*.7));cone.push([52-w-2.2,10-t*21],[52-w+.8,8.6-t*21])}for(let i=8;i>=0;i--){const t=i/8,w=10*Math.sin(Math.PI*(.26+t*.7));cone.push([52+w-.8,8.6-t*21],[52+w+2.2,10-t*21])}
  const leaf=(d,...k)=>ol(T.c,d,...k)
  return leaf('M50 12L34 12 20 2 32 -1 42 3Z',[T.l,20,2,50,12])+leaf('M54 12L70 12 84 3 73 -1 62 3Z',[T.d,84,3,54,12])+out(INK,swell(cone,.7))+out(DRUPE[1],cone)+out(DRUPE[0],cut(cone,[47,-14,49,14]))+out(DRUPE[2],cut(cone,[56,14,55,-14]))
   +ol(STEEL,'M33 24L35 13 43 7 57 7 65 13 67 24 58 20 50 23 42 20Z',[ICE,44,30,46,0],[NAVY,57,30,56,0])+p(GOLD,'M47.6 8L52.4 8 52 21.6 50 23 48 21.6Z')},
 gear:(F,T,c)=>{const j=(d,...k)=>ol(STEEL,d,...k);return j('M70 56Q76 38 94 35L107 42 99 45 95 43Q86 46 82 58Z',[ICE,68,52,108,38])+j('M70 58Q75 76 93 81L107 75 99 71 95 73Q86 69 82 57Z',[NAVY,68,66,108,78])+[88,95].map(x=>p(BONE,`M${x-2.4} ${x>90?44.4:47}L${x+.4} ${x>90?50:53} ${x+2.4} ${x>90?44:45.6}Z`)+p(BONE,`M${x-2.4} ${x>90?71.6:69.6}L${x+.4} ${x>90?66:63.4} ${x+2.4} ${x>90?72:71}Z`)).join('')
  +ol(T.c,'M62 47L76 45 82 52 82 64 75 70 63 67Z',[T.l,69,76,69,40],[T.d,77,76,77,40])+trim(GOLD,[[63,48],[62.6,57],[64,66]],1.7)+disc(INK,78,58,5.6,10)+disc(GOLD,78,58,4.7,10)+disc(AGED,78.6,58.6,2.2,8)}}
motion.sumac={base:'scrapper',walk:'stride',stance:'stand',near:'bash',far:'hurl',fall:'topple',arrive:'slam',pastime:'twirl',tempo:.98,heft:1.06,pace:182,tool:'fist',hat:'band'}

// ---- Hickory: nineteen winters of beard, bark plate, the bend's own signpost -
CREW.hickory={fur:'silver',grip:1,tail:{path:HOOK,f:[5,11,12.5,11,7,0],n:6,k:.4,t:.84},leg:{boot:'greave',w:1.24,plate:'#6f5638'},trunk:{chest:'plate',w:1.2},arm:{w:1.28,pad:'M57 38L68 31 82 37 84 50 74 47 66 50Z'},off:{w:1.28,pad:'M43 38L32 31 17 37 15 51 26 47 34 50Z'},head:{type:'brute'},
 cape:(F,T)=>{const slab=(d,k,x)=>ol(WOOD[k],d,[WOOD[Math.max(0,k-1)],x,-20,x,99],[WOOD[2],x+7,99,x+7,-20]);return F?cloth(T,'M33 39L20 43 10 66 5 88 17 84 27 93 35 80 41 58Z',{hem:[[5,88],[17,84],[27,93],[35,80]],hw:1.6})+cloth(T,'M59 39L67 39 78 52 82 74 88 86 76 85 68 92 61 74Z',{hem:[[61,74],[68,92],[76,85],[88,86]],hw:1.6})+slab('M14 40L17 20 25 14 30 24 32 42Z',1,19)+slab('M68 42L71 22 77 14 84 22 86 40Z',1,74)
   :cloth(T,'M27 37L73 37 86 60 90 84 77 82 66 93 52 84 38 94 24 84 8 88 14 60Z',{hem:[[8,88],[24,84],[38,94],[52,84],[66,93],[77,82],[90,84]],hw:1.7})+slab('M15 58L17 34 26 26 34 32 35 64 25 70Z',1,21)+slab('M66 60L66 32 75 26 84 34 86 56 76 66Z',1,72)+slab('M32 62L33 30 42 24 50 31 50 70 41 76Z',1,37)+slab('M50 68L50 30 58 24 67 31 68 62 60 74Z',0,55)+p(GOLD,'M15 48L34 52 50 54 67 51 86 47 86 51.6 67 56 50 59 34 57 15 52.6Z')},
 collar:(F,T)=>F?ol(T.c,'M25 40L36 36 50 42 64 36 75 40 72 50 50 56 28 50Z',[T.l,43,60,41,30],[T.d,59,60,61,30]):ol(T.c,'M25 38L50 33 75 38 73 47 50 52 27 47Z',[T.l,40,60,38,28],[T.d,62,60,64,28]),
 face:()=>ol(IVORY,'M31 36L42 41 50 44 58 41 69 36 72 48 66 60 62 58 58 72 54 70 50 85 46 71 41 74 38 60 33 62 28 48Z',[BONE,44,90,42,30],[TAN,57,90,58,30])+p(INK,'M44 42L56 42 53 47 47 47Z')+p(BONE,'M47.4 42L49.8 42 49.8 47.6 48 47Z')+p(IVORY,'M50.3 42L52.6 42 52 47 50.3 47.6Z')+p(GOLD,'M45.4 66L54.6 66 54 70.4 46.4 70.4Z')+p(TAN,'M36 47L41 50 42 60 39 56Z')+p(BONE,'M33 25L45 29.4 44 25.4 35 21.4Z')+p(BONE,'M67 25L55 29.4 56 25.4 65 21.4Z')+p(IVORY,'M41.6 40L50 36.6 58.4 40 63 45 55 43 50 42 45 43 37 45Z'),
 hat:(F,T)=>[1,-1].map(s=>{const X=x=>50+s*(x-50),b=(C,W)=>rod(C.map(([x,y])=>[X(x),y]),W,s>0?[WOOD[1],WOOD[2],'#2f2320']:WOOD,.6);return b([[70,1],[80,2],[88,-3]],[1.9,1.6,.3])+b([[66,-2],[62,-9],[64,-15]],[1.8,1.5,.3])+b([[59,16],[66,4],[74,-5],[76,-15]],[3.6,3.1,2.3,.4])+ol(GREEN[s>0?2:1],`M${X(84)} -1L${X(92)} -9 ${X(94)} -2 ${X(88)} 1Z`)}).join('')
  +ol(WOOD[1],'M31 22L33 12 40 6 50 3.6 60 6 67 12 69 22 60 19 50 22 40 19Z',[WOOD[0],44,30,46,0],[WOOD[2],58,30,57,0])+p(T.c,'M31.4 17L50 13 68.6 17 69 22 50 18.6 31 22Z')+p(T.l,'M31.4 17L50 13 50 18.6 31 22Z')+(F?disc(GOLD,50,16,2.8,8):''),
 gear:()=>{const sign=(d,...k)=>ol(WOOD[0],d,...k);return pole(81,-10,75,88,2.7)+ol('#5d4634','M66 90L70 82 75 85 80 81 86 90 80 96 72 95Z',['#7d6045',73,99,74,78])+sign('M73 -4L96 -6 106 3 97 12 74 11Z',[WOOD[1],70,5,110,5])+p(INK,'M78 1.4L93 .4 91 -2 99 2.8 92 7.4 93.4 5 78 5.4Z')+disc(INK,79.6,-1.4,.8,6)+sign('M71 17L92 18 99 25 91 31 71 30Z',[WOOD[1],70,25,110,25])+p(INK,'M76 21.4L88 22 88 24 76 23.6ZM76 25.6L85 26 85 28 76 27.6Z')+disc(GOLD,92.6,24.6,1.5,7)}}
motion.hickory={base:'burrow',walk:'stomp',stance:'stand',near:'pound',far:'hurl',fall:'topple',arrive:'surface',pastime:'survey',tempo:.74,heft:1.15,pace:136,tool:'hammer',hat:'ram'}

// ---- Yarrow: broad straw cone, straw coat, and the stand-in on a stick -------
const kasa=(x,y,k,T,b)=>{const X=v=>f(x+v*k),Y=v=>f(y+v*k);return out(INK,swell(`M${X(0)} ${Y(-29)}L${X(35)} ${Y(1)} ${X(17)} ${Y(6)} ${X(0)} ${Y(8)} ${X(-17)} ${Y(6)} ${X(-35)} ${Y(1)}Z`,.8))+p(STRAW[1],`M${X(0)} ${Y(-29)}L${X(35)} ${Y(1)} ${X(17)} ${Y(6)} ${X(0)} ${Y(8)} ${X(-17)} ${Y(6)} ${X(-35)} ${Y(1)}Z`)+p(STRAW[0],`M${X(0)} ${Y(-29)}L${X(-1)} ${Y(8)} ${X(-17)} ${Y(6)} ${X(-24)} ${Y(4)}Z`)+p(STRAW[2],`M${X(0)} ${Y(-29)}L${X(35)} ${Y(1)} ${X(17)} ${Y(6)}Z`)+(b?p(T.c,`M${X(-14.6)} ${Y(-16.5)}L${X(0)} ${Y(-13)} ${X(14.6)} ${Y(-16.5)} ${X(21)} ${Y(-11)} ${X(0)} ${Y(-6)} ${X(-21)} ${Y(-11)}Z`)+p(T.l,`M${X(-14.6)} ${Y(-16.5)}L${X(-2)} ${Y(-13.4)} ${X(-3)} ${Y(-6.6)} ${X(-21)} ${Y(-11)}Z`):'')}
const thatch=(x0,x1,y,h,n,c=STRAW,bow=3)=>{const P=[],Q=[];for(let i=0;i<=n;i++){const t=i/n,x=x0+(x1-x0)*t,s=(t-.5)*2;P.push([x,y+bow*(1-s*s)]);if(i<n){const w=(x1-x0)/n,k=(i%2?.8:1)*(.9+rnd()*.2);Q.push([x+(s*4),y+h*k*.72+bow],[x+w*.5+s*5,y+h*k+bow],[x+w+s*4,y+h*k*.7+bow])}}const A=[...P,...Q.reverse()];let a=out(INK,swell(A,.6))+out(c[1],A);for(let i=0;i<n;i++){const x=x0+(x1-x0)*(i+.2)/n,s=((i+.5)/n-.5)*2,w=(x1-x0)/n*.42;a+=p(i%3===1?c[2]:c[0],`M${f(x)} ${f(y+4)}L${f(x+w)} ${f(y+4)} ${f(x+w*.6+s*4)} ${f(y+h*.74)}Z`)}return a}
CREW.yarrow={fur:'gold',grip:1,tail:{path:[[48,60],[30,63],[14,56],[7,40],[14,27]],f:[2.6,6.4,8,7,0],n:15,k:.62,t:.8,tip:STRAW[0]},leg:{boot:'wrap',w:.84},trunk:{chest:'strap',w:.86},arm:{w:.86},off:{w:.86,mid:[25,47],to:[22,58]},head:{type:'bare'},
 cape:(F,T)=>F?thatch(20,42,58,22,5)+thatch(58,78,56,22,4)+cloth(T,'M36 40L64 40 72 56 64 62 50 58 38 64 26 62Z',{hem:[[26,62],[38,64],[50,58],[64,62],[72,56]]}):cloth(T,'M34 38L66 38 72 74 58 80 42 80 24 76Z',{})+thatch(18,82,60,25,11)+thatch(24,77,44,22,9),
 collar:(F,T)=>thatch(27,73,37,F?13:16,9,STRAW,F?5:3)+wrap(T,F),
 face:()=>p(INK,'M54 44L72 49.4 72 51.2 53.6 45.8Z')+p(STRAW[0],'M54 44.4L71 49.8 71 50.6 54 45.4Z')+flower(74,50.6),
 hat:(F,T)=>kasa(50,18,1,T,1)+(F?'':ol(T.c,'M48 24L54 24 58 44 52 41 47 46Z',[T.d,52.6,50,51,20])),
 gear:(F,T)=>pole(84,30,73,95,2)+rod([[69,36],[82,35],[97,33]],[1.5,1.6,1.4],WOOD,.5)+cloth(T,'M71 33L96 31 100 44 93 41 90 52 84 46 77 53 76 42 68 45Z',{})+thatch(66,72,35,8,2)+thatch(95,101,32,8,2)+ol(TAN,'M75 10L92 9 95 20 90 29 83 32 76 29 72 21Z',[IVORY,80,40,80,0],['#94744f',89,40,89,0])+p(INK,'M76.6 17L82.4 20 80.6 23 77 21.4Z')+p(INK,'M91.4 17L85.6 20 87.4 23 91 21.4Z')+p(INK,'M77.6 26L83.6 27.4 90 25.6 89.8 27 83.6 29 77.8 27.6Z')+kasa(84,10,.56,T,1)}
const flower=(x,y)=>[[-3,-2],[1,-4],[3,0]].map(([a,b])=>disc(BONE,x+a,y+b,1.7,7)).join('')+disc(GOLD,x,y-1.6,1.4,7)
motion.yarrow={base:'waykeeper',walk:'lope',stance:'stand',near:'swing',far:'cast',fall:'spinout',arrive:'somersault',pastime:'twirl',tempo:1.08,heft:.94,pace:214,tool:'lamp',hat:'feather'}

// ---- Tamarack: iron-hooped acorn on the back, siege mallet in hand ----------
const great=(T,x,y,r,F)=>{const A=(a,b,k=1)=>Array.from({length:15},(_,i)=>{const t=a+(b-a)*i/14;return[x+Math.cos(t)*r*k,y+Math.sin(t)*r*k]}),all=Array.from({length:26},(_,i)=>{const t=i/26*6.283;return[x+Math.cos(t)*r*(1+(rnd()-.5)*.02),y+Math.sin(t)*r]}),cap=cut(all,[x+r+4,y-r*.1,x-r-4,y-r*.1])
 let a=out(INK,swell(all,1.1))+out(NUT[1],all)+out(NUT[0],cut(all,[x-r*.15,y-r,x-r*.3,y+r]))+out(NUT[2],cut(all,[x+r*.35,y+r,x+r*.4,y-r]))
 a+=out('#5a3a2b',cap)+out('#8b6041',cut(cap,[x-r*.1,y-r,x-r*.3,y+r]))+out('#33262a',cut(cap,[x+r*.4,y+r,x+r*.3,y-r]))
 for(let j=0;j<3;j++)for(let i=0;i<7;i++){const X=x+(i-3+(j%2)*.5)*r*.29,Y=y-r*(.24+j*.25);if(Math.hypot(X-x,Y-y)<r*.88)a+=p(i<3?NUT[1]:'#6b4735',`M${X-r*.1} ${Y-r*.06}L${X+r*.1} ${Y-r*.06} ${X} ${Y+r*.1}Z`)}
 const hoop=(C,w)=>rod(C,C.map(()=>w),[ICE,STEEL,NAVY],.6)
 a+=hoop([[x-r,y-r*.1],[x-r*.5,y+r*.02],[x,y+r*.05],[x+r*.5,y+r*.02],[x+r,y-r*.1]],r*.075)+hoop([[x-r*.72,y+r*.68],[x,y+r*.82],[x+r*.72,y+r*.68]],r*.06)
 for(const t of[-2.75,-2.3,-1.85,-1.3,-.85,-.4]){const c=Math.cos(t),s=Math.sin(t),q=[x+c*r,y+s*r];a+=ol(ICE,`M${f(q[0]-s*3)} ${f(q[1]+c*3)}L${f(x+c*(r+7))} ${f(y+s*(r+7))} ${f(q[0]+s*3)} ${f(q[1]-c*3)}Z`,[STEEL,q[0],q[1]+9,q[0]+.4,q[1]-9])}
 for(const u of[-.7,-.25,.25,.7])a+=disc(GOLD,x+u*r,y+r*(.04-u*u*.13),r*.05,7)
 return a}
CREW.tamarack={fur:'soot',grip:1,tail:{path:[[46,64],[28,72],[12,72],[2,82],[-6,76]],f:[3,7.6,8.4,6.6,0],n:7,k:.4,t:.78},leg:{boot:'greave',w:1.3,plate:STEEL},trunk:{chest:'plate',w:1.26},arm:{w:1.4,pad:'M57 38L69 32 83 38 84 51 66 49Z'},off:{w:1.4,mid:[22,48],to:[24,64],pad:'M43 38L31 32 16 39 16 53 34 49Z'},head:{type:'brute',eye:'#ffd66f'},
 cape:(F,T)=>F?great(T,45,27,34,1)+cloth(T,'M34 44L64 44 68 58 66 78 58 74 50 88 42 74 32 80 30 58Z',{g:.05,hem:[[32,80],[42,74],[50,88],[58,74],[66,78]],hw:1.6}):cloth(T,'M28 40L72 40 80 66 78 84 64 80 50 92 36 81 20 86 20 64Z',{hem:[[20,86],[36,81],[50,92],[64,80],[78,84]],hw:1.6}),
 collar:(F,T)=>F?ol(T.c,'M26 40L37 36 50 42 63 36 74 40 70 50 50 55 30 50Z',[T.l,43,60,41,30],[T.d,59,60,61,30])+strap([[30,42],[36,56],[38,72]],2.2)+strap([[70,42],[64,56],[62,72]],2.2)+buckle(35.4,54,1.1)+buckle(64.6,54,1.1):strap([[28,40],[30,58],[34,72]],2.4)+strap([[70,40],[69,58],[64,72]],2.4)+ol(WOOD[1],'M26 64L72 64 70 72 28 72Z',[WOOD[0],44,80,44,50]),
 backHead:(T)=>great(T,48,40,27,0),
 face:(T)=>ol(STEEL,'M36 34L45 38 55 38 64 34 63 46 56 52 50 54 44 52 37 46Z',[ICE,46,60,45,30],[NAVY,56,60,56,30])+[43,47.6,52.4,57].map(x=>p(INK,`M${x-.9} 41L${x+.9} 41 ${x+.7} 49 ${x-.7} 49Z`)).join(''),
 hat:(F,T)=>{const tier=(y,w,h,i)=>ol([T.c,T.c,T.c][i],`M50 ${y-h}L${50+w*.55} ${y-h*.4} ${50+w} ${y+1} ${50+w*.5} ${y-1} ${50+w*.3} ${y+3} 50 ${y} ${50-w*.3} ${y+3} ${50-w*.5} ${y-1} ${50-w} ${y+1} ${50-w*.55} ${y-h*.4}Z`,[T.l,50,y+9,50-w*.1,y-h-3,50-w*.9,y-h-3,50-w*.7,y+9].slice(0,5),[T.d,50+w*.2,y+9,50+w*.1,y-h-3]);const y=F?1.5:-1
  return (F?ol(STEEL,'M31 24L33 12 41 6 59 6 67 12 69 24 59 20 50 24 41 20Z',[ICE,43,30,45,0],[NAVY,58,30,57,0]):'')+tier(12+y,17,13,0)+tier(4+y,12.4,11,1)+tier(-4+y,8,11,2)},
 gear:()=>pole(81,16,73,95,2.7)+ol(WOOD[1],'M70 1L101 -3 104 22 73 27Z',[WOOD[0],70,9,110,4,110,-9,70,-9].slice(0,5),[WOOD[2],70,20,110,15])+ol(STEEL,'M68 -.4L76 -1.6 79 27.4 71 28.6Z',[ICE,72,40,70,-9])+ol(STEEL,'M95 -4L103 -5 107 22.6 98.6 24Z',[NAVY,102.4,40,99.4,-9])+p(GOLD,'M80 6L94 4 95.4 15 81.4 17Z')+p(INK,'M84 8L91 7 88.4 14.6Z')}
motion.tamarack={base:'willow',walk:'stomp',stance:'stand',near:'pound',far:'hurl',fall:'topple',arrive:'slam',pastime:'rap',tempo:.76,heft:1.16,pace:130,tool:'hammer',hat:'leaf'}

// ---- Outrider: horse-tail helm, wind-torn duster with the route stitched in --
const dash=(C,c=BONE,w=1.1,n=7)=>{const r=ribbon(C,C.map(()=>w));let a='';for(let i=0;i<n;i++)a+=out(c,r.band((i+.1)/n,(i+.68)/n,-1,1));return a},cross=(x,y,s=1)=>p(GOLD,`M${x-4*s} ${y-3*s}L${x-3*s} ${y-4*s} ${x+4*s} ${y+3*s} ${x+3*s} ${y+4*s}Z`)+p(GOLD,`M${x+4*s} ${y-3*s}L${x+3*s} ${y-4*s} ${x-4*s} ${y+3*s} ${x-3*s} ${y+4*s}Z`)
CREW.outrider={fur:'russet',grip:1,tail:{path:[[48,60],[30,70],[14,74],[2,68],[-6,56]],f:[2.6,6,7.4,7,0],n:6,k:.5,t:.76},leg:{boot:'greave',w:1,plate:'#4b3a30'},trunk:{chest:'plate',w:.96},arm:{w:1,pad:'M58 37L69 33 79 40 80 49 68 47Z'},off:{w:1,mid:[26,46],to:[28,59]},head:{type:'lean'},
 cape:(F,T)=>F?cloth(T,'M37 38L24 41 8 38 -5 46 3 52 -5 64 5 65 0 80 16 74 22 86 34 68 43 54Z',{g:.05,hem:[[-5,64],[5,65],[0,80],[16,74],[22,86],[34,68]],hw:1.5})+dash([[36,45],[24,51],[13,48],[4,57]],BONE,1,7)+cross(3,59,.8)+cloth(T,'M58 39L65 39 72 54 76 72 66 70 60 80 56 62Z',{hem:[[60,80],[66,70],[76,72]]})
   :cloth(T,'M32 37L68 37 74 56 76 76 62 74 52 90 42 78 28 92 20 80 2 84 7 70 -5 66 4 55 -4 45 14 42Z',{g:.05,hem:[[-5,66],[7,70],[2,84],[20,80],[28,92],[42,78],[52,90],[62,74],[76,76]],hw:1.6})+dash([[56,46],[44,52],[46,64],[30,68],[20,58],[8,62]],BONE,1.2,13)+cross(57,46,1)+cross(8,62,1),
 collar:(F,T)=>wrap(T,F)+(F?ol(GOLD,'M42 47L50 50.6 58 47 56 56 50 60 44 56Z',[BONE,48,66,48,40],[AGED,54,66,54,40]):''),
 face:(T)=>ol(T.c,'M36 35L46 37.6 50 35.6 54 37.6 64 35 61 46 50 57 39 46Z',[T.l,46,60,44,30],[T.d,55,60,57,30])+dash([[41,41],[50,44],[59,41]],BONE,.7,5),
 hat:(F,T)=>{const c=ribbon([[54,9],[42,0],[26,-2],[11,6],[0,20]],[4,7.4,8,6.8,0],8,.42);return out(INK,swell(c.all,.7))+out(IVORY,c.all)+out(TAN,c.band(.03,.97,-.95,-.2))+out(BONE,c.band(.1,.85,.3,.7))+out(T.c,c.band(.2,.29,-1.05,1.05))
  +ol(STEEL,'M32 25L34 11 44 3 58 2 66 10 68 25 59 21 53 23 50 34 47 23 41 21Z',[ICE,42,40,46,-5],[NAVY,57,40,56,-5])+ol(GOLD,'M50 0L55 7 53 21 50 25 47 21 45 7Z',[BONE,49,30,49,-5])+[1,-1].map(s=>{const X=x=>50+s*(x-50);return ol(s>0?AGED:GOLD,`M${X(65)} 20L${X(74)} 8 ${X(84)} 5 ${X(79)} 11 ${X(81)} 14 ${X(75)} 17 ${X(76)} 20 ${X(67)} 26Z`)}).join('')},
 gear:(F,T)=>pole(85,-2,72,96,2)+cloth(T,'M83 10L94 7 106 11 100 16 105 25 94 22 80.6 31Z',{hem:[[83.6,10],[94,7.4],[105,11]],hw:.8})+dash([[84,18],[92,14.6],[100,14.6]],BONE,.9,4)+ol(ICE,'M86.4 -12L91.4 -3 87 4 82.4 3 80 -4Z',[STEEL,85.6,9,87,-15])+p(GOLD,'M80.6 2L89 3.4 88 7.4 80 6.2Z')}
motion.outrider={base:'waykeeper',walk:'bound',stance:'stand',near:'thrust',far:'cast',fall:'tumble',arrive:'slam',pastime:'survey',tempo:1.06,heft:.92,pace:262,tool:'spear',hat:'feather'}
