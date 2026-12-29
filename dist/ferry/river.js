// A living Last Ferry: the painted water, ferry and reeds drawn as one quiet pass
// behind the board. It listens to the battle and never answers it. Rules, input,
// crew and orders do not depend on this file.
//
// Only the Last Ferry field uses it. Without WebGL, or after a lost context, the
// original painting underneath simply shows again.
const RIPS=10,CREW=12,LANES=10,SPEED=27,REST=41.5
const $=id=>document.getElementById(id)
const PLATE='ferry/river-plate.webp',SHEET='ferry/river-sheet.webp',MASK='ferry/river-mask.png'
// The ferry keeps the painting's own pixels. The sheet only holds its cut edge.
const PAINT='ferry/land0.png'
const media=()=>[PLATE,SHEET,MASK,PAINT]
const GLSL=`precision highp float;
varying vec2 v;
uniform vec4 M;            // painting space = M.xy + v * M.zw
uniform float T,gust,flare,dusk;
uniform vec4 swell;        // x, y, age, strength
uniform vec4 rip[RIPS];    // x, y, age, strength
uniform vec2 aim[RIPS];    // the way a blow was travelling, or nothing
uniform vec4 lane[LANES];  // from x, y to x, y, one stretch of a walk
uniform vec2 lag[LANES];   // age, strength
uniform vec4 land;         // x, y, age, strength of the newest arrival
uniform vec2 stir;         // left and right bank, brushed by a neighbour
uniform vec4 crew[CREW];   // x, y, phase, size
uniform sampler2D plate,sheet,mask,grain;
vec4 ink(vec2 p,vec4 at,vec2 cell){ // sprite at x0,y0,w,h from sheet cell, all px
 vec2 q=p*10.24-at.xy;
 if(q.x<1.||q.y<1.||q.x>at.z-1.||q.y>at.w-1.)return vec4(0.);
 vec4 s=texture2D(sheet,(q+cell)/1024.);
 return vec4(s.rgb/max(s.a,.004),s.a);
}
float ring(vec2 p,vec2 c,float r,float w,out vec2 dir){
 vec2 q=(p-c)*vec2(1.,1.7);float l=length(q)+.001,e=(l-r)/w;dir=q/l;return exp(-e*e);
}
void main(){
 vec2 p=M.xy+v*M.zw;
 vec2 uv=clamp(p/vec2(100.,148.),.002,.998);
 vec3 m=texture2D(mask,uv).rgb;
 // The fighting area keeps the calmest water. The edges carry the show.
 vec2 e=abs(p-vec2(50.,81.))-vec2(39.,44.);
 float calm=smoothstep(-3.,8.,max(e.x,e.y));
 vec4 a=texture2D(grain,p*vec2(.0052,.0135)+vec2(T*.0043,T*.0016));
 vec4 b=texture2D(grain,p*vec2(.0081,.021)-vec2(T*.0061,T*.0022)+.37);
 vec2 d=(vec2(a.r+b.g,a.g+b.r)-1.)*vec2(1.5,.75);
 // Painted reflections break into sliding bands instead of tilting as a block.
 d.x+=m.g*(sin(p.y*2.9-T*1.7+a.r*5.)*.62+sin(p.y*1.3-T*.9)*.4)*smoothstep(24.,32.,p.y);
 d.y+=m.g*(a.b-.5)*1.1;
 float crest=0.,trough=0.;vec2 n;
 float rough=smoothstep(.3,.62,texture2D(grain,p*vec2(.055,.075)).b);
 for(int i=0;i<RIPS;i++){vec4 r=rip[i];if(r.w<=0.)continue;
  float o=1.+r.z*(6.4-r.z*1.1),fade=r.w*exp(-r.z*1.35)*smoothstep(0.,.08,r.z),w=.34+r.z*.24;
  float k=ring(p,r.xy,o,w,n)*fade*max(.12,1.+.95*dot(n,aim[i]));crest+=k*rough;d-=n*k*.75;
  trough+=ring(p,r.xy,o-w*1.9,w*1.1,n)*fade*.8;
  crest+=ring(p,r.xy,o*.56,w*.8,n)*fade*.55*rough;}
 // A walk parts the water. Two edges open behind the feet, calm between them.
 for(int i=0;i<LANES;i++){vec2 g=lag[i];if(g.y<=0.)continue;
  vec2 q=(p-lane[i].xy)*vec2(1.,1.5),b=(lane[i].zw-lane[i].xy)*vec2(1.,1.5);
  float h=dot(q,b)/max(dot(b,b),.01),on=step(0.,h)*step(h,1.),l=length(q-b*h),o=.9+g.x*3.1,w=.28+g.x*.32;
  float fade=on*g.y*exp(-g.x*1.25)*smoothstep(0.,.1,g.x),k=exp(-(l-o)*(l-o)/(w*w));
  crest+=k*fade*.82*(.3+.7*rough);trough+=exp(-l*l/(o*o*.7))*fade*.42;d+=normalize(q-b*h+.001)*k*fade*.5;}
 // An arrival draws the water in, then lets it go.
 float pool=0.;
 if(land.w>0.){float l=length((p-land.xy)*vec2(1.,1.7)),f=land.w*exp(-land.z*1.15)*smoothstep(0.,.12,land.z);
  float e=l-11.*(1.-land.z/.55);crest+=exp(-e*e*2.2)*step(land.z,.55)*land.w*.7*(.4+.6*rough);
  pool=f*exp(-l*l*.0085);}
 float lift=0.;
 if(swell.w>0.){float o=swell.z*SPEED,w=2.4+swell.z*1.5,fade=swell.w*exp(-swell.z*.4)*smoothstep(0.,.1,swell.z);
  float k=ring(p,swell.xy,o,w,n);lift=k*fade;d-=n*lift*2.4;
  crest+=ring(p,swell.xy,o+w*.55,w*.2,n)*fade*1.05*(.35+.65*rough);
  crest+=ring(p,swell.xy,o-w*1.3,w*.15,n)*fade*.6*rough;
  trough+=ring(p,swell.xy,o-w*.7,w*.6,n)*fade*1.15;}
 vec3 c=texture2D(plate,clamp((p+d*m.r)/vec2(100.,148.),.002,.998)).rgb;
 float wet=m.r*(1.-m.b);
 // Two brushed sheets cross at different speeds.
 float sheets=(a.b+b.b-1.);
 c*=1.+sheets*mix(.12,.24,calm)*wet;
 // A cloud passes about once a minute, light follows from upper left.
 float cloud=smoothstep(.44,.66,texture2D(grain,p*vec2(.0019,.0024)-vec2(T*.0021,-T*.0004)+.13).r);
 c*=mix(vec3(1.),vec3(.85,.915,.95),cloud*.62*wet);
 float sun=smoothstep(112.,0.,length(p*vec2(1.,.92)-vec2(-6.,-4.)));
 c+=vec3(.085,.06,.008)*sun*(1.-cloud*.7);
 c*=mix(vec3(1.),vec3(.86,.9,.93),smoothstep(70.,150.,p.x*.35+p.y)*.42);
 // The gust darkens water as it travels, like a cat's paw.
 float paw=exp(-pow((p.x-gust+(p.y-80.)*.34+(a.g-.5)*26.)/17.,2.));
 float scratch=texture2D(grain,vec2(p.x*.011-T*.012,p.y*.058+p.x*.004)).g;
 c*=1.-paw*wet*mix(.35,1.,calm)*(.03+.12*smoothstep(.42,.72,scratch));
 // Short dry-brush glints gather toward the light and around the lantern.
 // They come in loose clusters with open water between, like lifted brush hair.
 float flock=smoothstep(.5,.72,texture2D(grain,p*vec2(.0068,.0092)+vec2(-T*.0052,.21)).b+sun*.1+paw*.12);
 float dash=texture2D(grain,vec2((p.x+d.x)*.0125-T*.0036,(p.y+d.y)*.165)).r*.62+texture2D(grain,vec2(p.x*.0075+T*.006,p.y*.083+.4)).b*.5;
 float near=sun*.8+.35*exp(-length((p-vec2(65.,27.))*vec2(.05,.1)));
 float glint=smoothstep(.675,.735,dash+near*.02+paw*.02+lift*.05)*wet*flock;
 c=mix(c,vec3(1.,.955,.8),glint*mix(.1,.38,calm)*(.5+near));
 c+=vec3(.34,.27,.13)*pool*wet;
 // Crew: soft cast shade away from the light, and slow rings at the feet.
 float shade=0.,feet=0.;
 for(int i=0;i<CREW;i++){vec4 u=crew[i];if(u.w<=0.)continue;
  vec2 q=(p-u.xy-vec2(2.5,1.3)*u.w);q=vec2(q.x-q.y*.7,q.y*2.1);shade+=exp(-dot(q,q)/(15.*u.w));
  float ph=fract(T/6.5+u.z);feet+=ring(p,u.xy+vec2(0.,.9),3.+ph*4.6,.3+ph*.25,n)*(1.-ph)*(1.-ph)*smoothstep(0.,.12,ph);}
 c*=1.-min(shade,1.)*.2*m.r;
 c=mix(c,c*.72,clamp(trough,0.,1.)*.42*m.r);
 c=mix(c,vec3(1.,.975,.86),clamp(crest*.72+feet*rough*.34,0.,.78)*m.r);
 // Low mist gathers behind the ferry and at the bank, never over the hexes.
 float veil=texture2D(grain,p*vec2(.0033,.011)+vec2(T*.0031,0.)).g;
 float far=smoothstep(34.,6.,p.y)+smoothstep(126.,140.,p.y)*.55;
 c=mix(c,vec3(.80,.87,.80),smoothstep(.42,.78,veil)*far*.3);
 // The lantern's broken trail. The ferry itself is drawn over this pass.
 float trail=exp(-pow((p.x+d.x*1.4-65.)/2.1,2.))*smoothstep(24.,27.,p.y)*smoothstep(52.,28.,p.y);
 c+=vec3(1.,.7,.3)*trail*smoothstep(.4,.62,texture2D(grain,vec2(p.x*.02,p.y*.17-T*.05)).r)*.3*flare*m.r;
 // Reeds: rooted at the bank, tips lag, shade falls on the water beside them.
 float up=clamp((144.5-p.y)/36.,0.,1.);
 float side=p.x<50.?-1.:1.;
 float sway=sin(T*.92+p.x*.07)*.55+sin(T*1.63+p.x*.19+up*1.2)*.24;
 sway+=2.7*exp(-pow((p.x-gust+4.+up*3.)/15.,2.))+side*2.6*lift+(p.x<50.?-stir.x:stir.y)*(2.6+sin(T*7.+p.x*.3)*.5);
 vec2 bent=p-vec2(sway*up*up,-abs(sway)*.12*up*up);
 float leafy=ink(bent-vec2(2.1,1.5)*(.3+up),vec4(0.,1109.,1024.,407.),vec2(0.,392.)).a;
 c*=1.-leafy*.17*(1.-m.b);
 vec4 g=ink(bent,vec4(0.,1109.,1024.,407.),vec2(0.,392.));
 g.rgb*=1.+.13*sun+.16*up*(sway*.35);
 c=mix(c,g.rgb,g.a);
 // Three fireflies by the bank. Slow and small, clear of every hex.
 for(int i=0;i<3;i++){float k=float(i);vec2 f=vec2(k<.5?7.:k<1.5?17.:90.,126.+k*2.5)+vec2(sin(T*.31+k*2.1)*4.,cos(T*.43+k*1.7)*4.);
  float z=length(p-f);c+=vec3(1.,.82,.4)*(exp(-z*z*9.)*.8+exp(-z*z*.7)*.16)*(.5+.5*sin(T*.8+k*2.4))*step(0.,dusk);}
 gl_FragColor=vec4(c,1.);
}
`
// The ferry goes over the finished water at the screen's own density. Its art is
// read four times inside each drawn pixel, so it stays crisp while it rocks.
const HULL=`precision highp float;
varying vec2 v;
uniform vec4 M;
uniform vec2 px;           // one drawn pixel, in painting space
uniform float T,flare,near; // near: 0 lays down the water alone, 1 adds the ferry
uniform vec4 boat;         // drop, roll, sail, lantern swing
uniform sampler2D water,ferry;
vec2 turn(vec2 p,vec2 c,float a){float s=sin(a),k=cos(a);p-=c;return c+vec2(k*p.x+s*p.y,k*p.y-s*p.x);}
vec4 tap(vec2 p,vec4 at,vec2 cell){ // the painting has 10.24 pixels across, 1536/112 down
 vec2 q=p*vec2(10.24,13.7143)-at.xy,on=step(vec2(1.),q)*step(q,at.zw-1.);
 return texture2D(ferry,(q+cell)/512.,-1.)*on.x*on.y;
}
vec4 cut(vec2 p,vec4 at,vec2 cell){
 vec4 s=tap(p+px*vec2(-.08,-.25),at,cell)+tap(p+px*vec2(.25,-.08),at,cell)+tap(p+px*vec2(.08,.25),at,cell)+tap(p+px*vec2(-.25,.08),at,cell);
 // Give back the brush contrast that scaling takes. Solid paint only, so the cut edge gains no outline.
 vec4 w=tap(p-vec2(px.x,0.),at,cell)+tap(p+vec2(px.x,0.),at,cell)+tap(p-vec2(0.,px.y),at,cell)+tap(p+vec2(0.,px.y),at,cell);
 vec3 e=s.rgb/max(s.a,.004);
 e+=(e-w.rgb/max(w.a,.004))*clamp(.7-1.6*px.x,.25,.5)*step(3.6,w.a);
 return vec4(clamp(e,0.,1.),s.a*.25);
}
void main(){
 vec2 p=M.xy+v*M.zw;
 vec3 c=texture2D(water,vec2(v.x,1.-v.y)).rgb;
 if(near<.5){gl_FragColor=vec4(c,1.);return;}
 // Ferry. One solid cut on clean water, so nothing doubles behind it.
 vec2 q=turn(p-vec2(0.,boat.x),vec2(48.2,21.),boat.y);
 float hold=smoothstep(47.6,32.,q.x)*smoothstep(17.,4.,q.y);
 float leech=smoothstep(49.,57.,q.x)*smoothstep(3.,12.,q.y)*smoothstep(20.,14.,q.y);
 vec2 s=q+vec2(0.,1.)*hold*hold*boat.z*1.35+vec2(1.,0.)*leech*boat.z*.35;
 vec4 h=cut(s,vec4(250.,0.,450.,384.),vec2(0.));
 float cloth=smoothstep(.12,.3,h.r-h.g);
 h.rgb*=1.+cloth*(.1*sin(q.x*.42-q.y*.2-T*1.25)*(.5+abs(boat.z)*.5)+.05);
 h.rgb+=vec3(.42,.25,.07)*flare*exp(-length(q-vec2(64.8,18.))*.17)*h.a;
 c=mix(c,h.rgb,h.a);
 vec2 hook=vec2(64.85,15.6);
 vec4 l=cut(turn(q,hook,boat.w),vec4(640.,204.,52.,80.),vec2(458.,0.));
 // Lantern light: a small halo, a pool on the water and its broken trail.
 vec2 bulb=hook+vec2(-sin(boat.w)*2.7,2.7);
 float r=length(q-bulb);
 c+=vec3(1.,.66,.24)*(exp(-r*r*.055)*.24+exp(-r*.16)*.1)*flare;
 c=mix(c,l.rgb*(.86+.2*flare),l.a);
 gl_FragColor=vec4(c,1.);
}
`
const wanted=()=>globalThis.RELAY_RIVER!==false&&$('board')?.dataset.field==='0'
const calmed=()=>document.body.classList.contains('reduced-motion')||matchMedia('(prefers-reduced-motion: reduce)').matches
let cv=null,gl=null,U={},H={},wet=null,dry=null,pond=null,basin=null,bay=[0,0],ready=false,starting=null,broken='',lost=0,box=null,fitAt=-1e9
let clock=REST,then=0,raf=0,frames=0,gap=33,tier=0,judged=0,poke=0
let seat='' // where the board stood, and what it framed, at the last fit
let rips=[],lanes=[],land=null,swell=null,gustAt=-9,flare=0,busyUntil=0
const crew=new Map(),stir=[0,0],ferry={y:0,vy:0,a:0,va:0,lamp:0,vl:0}
let latest=null,era=0,orderedUntil=0
// ---- Setting up ------------------------------------------------------------
function shader(type,src){
 const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s)
 if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)&&!gl.isContextLost())throw Error(gl.getShaderInfoLog(s)||'shader')
 return s
}
// Tiling soft noise with three unrelated channels.
function grain(){
 const n=128,o=new Uint8Array(n*n*4);let seed=9127
 const rnd=()=>(seed=seed*16807%2147483647)/2147483647
 const layers=[[8,.55],[16,.28],[32,.17]].map(([g,w])=>({g,w,v:Array.from({length:g*g*3},rnd)})),ease=t=>t*t*(3-2*t)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++)for(let c=0;c<3;c++){
  let s=0
  for(const {g,w,v} of layers){
   const X=x/n*g,Y=y/n*g,i=X|0,j=Y|0,u=ease(X-i),t=ease(Y-j),k=(a,b)=>v[(b%g*g+a%g)*3+c]
   s+=w*((k(i,j)*(1-u)+k(i+1,j)*u)*(1-t)+(k(i,j+1)*(1-u)+k(i+1,j+1)*u)*t)
  }
  o[(y*n+x)*4+c]=Math.max(0,Math.min(255,((s-.5)*1.55+.5)*255));o[(y*n+x)*4+3]=255
 }
 return o
}
const picture=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(Error('Missing river art'));i.src=src})
// Ferry and lantern at the painting's full size, inside the cut kept on the sheet.
function rig(paint,sheet){
 const c=document.createElement('canvas');c.width=c.height=512
 const x=c.getContext('2d');if(!x)throw Error('No canvas')
 x.drawImage(paint,250,0,450,384,0,0,450,384);x.drawImage(paint,640,204,52,80,458,0,52,80)
 x.globalCompositeOperation='destination-in';x.drawImage(sheet,0,0,512,384,0,0,512,384)
 return c
}
async function boot(){
 const opts={alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'low-power'}
 gl||=cv.getContext('webgl2',opts)||cv.getContext('webgl',opts)
 if(!gl)throw Error('WebGL is not available')
 const modern=!!globalThis.WebGL2RenderingContext&&gl instanceof WebGL2RenderingContext
 const src=GLSL.replace(/RIPS/g,RIPS).replace(/CREW/g,CREW).replace(/LANES/g,LANES).replace(/SPEED/g,SPEED+'.')
 const link=(frag,names)=>{
  const pr=gl.createProgram(),at={}
  gl.attachShader(pr,shader(gl.VERTEX_SHADER,'attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x,1.-a.y);gl_Position=vec4(a*2.-1.,0.,1.);}'))
  gl.attachShader(pr,shader(gl.FRAGMENT_SHADER,frag));gl.bindAttribLocation(pr,0,'a');gl.linkProgram(pr)
  if(gl.isContextLost())throw Error('lost')
  if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr)||'link')
  for(const n of names)at[n]=gl.getUniformLocation(pr,n)
  return [pr,at]
 }
 ;[wet,U]=link(src,['M','T','gust','flare','dusk','swell','rip','aim','lane','lag','land','stir','crew','plate','sheet','mask','grain'])
 ;[dry,H]=link(HULL,['M','px','T','flare','near','boat','water','ferry'])
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),gl.STATIC_DRAW)
 gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0)
 const art=await Promise.all(media().map(picture));if(gl.isContextLost())throw Error('lost')
 const hull=rig(art.pop(),art[1])
 ;[...art,null,hull].forEach((img,i)=>{
  gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
  // Colour is weighted by its own edge, and shrinks through mipmaps. Thin
  // blades stay blades at any size instead of breaking into bright specks.
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,i===1||i===4)
  if(img)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img)
  else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,128,128,0,gl.RGBA,gl.UNSIGNED_BYTE,grain())
  const wrap=img?gl.CLAMP_TO_EDGE:gl.REPEAT,mips=i===1||i===4||i===0&&modern
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wrap);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wrap)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mips?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR)
  if(mips)gl.generateMipmap(gl.TEXTURE_2D)
 })
 // The water is painted here first, then the ferry over it on the way to the screen.
 pond=gl.createTexture();basin=gl.createFramebuffer();bay=[0,0]
 gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,pond)
 for(const [k,to] of [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_MIN_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,to)
 gl.useProgram(wet);['plate','sheet','mask','grain'].forEach((n,i)=>gl.uniform1i(U[n],i))
 gl.useProgram(dry);gl.uniform1i(H.ferry,4);gl.uniform1i(H.water,5)
 ready=true;broken=''
}
function mount(){
 if(starting)return
 const board=$('board'),wrap=board.closest('.board-wrap');if(!wrap)return
 if(!cv){
  cv=document.createElement('canvas');cv.id='river';cv.setAttribute('aria-hidden','true');wrap.insertBefore(cv,board)
  // The painting takes over at once. If the phone gives the context back, the
  // river is rebuilt from scratch. After three losses it stays with the painting.
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;lost++;broken='lost';show()})
  cv.addEventListener('webglcontextrestored',()=>{if(lost<=3)begin()})
  new ResizeObserver(()=>{fitAt=-1e9;if(calmed()||tier>2)wake()}).observe(board)
  new MutationObserver(()=>{fitAt=-1e9;then=0;show()}).observe(document.body,{attributes:true,attributeFilter:['class']})
  document.addEventListener('visibilitychange',()=>{then=0;wake()})
 }
 if(!broken)begin()
}
function begin(){starting=boot().then(()=>{starting=null;show()},e=>{starting=null;ready=false;broken=String(e?.message||e).slice(0,200);show()})}
let shown=false
function show(){
 const on=wanted()&&ready,board=$('board')
 if(on!==shown){shown=on;crew.clear()
  document.body.classList.toggle('river-on',on)
  // The board's own ground colour would hide a layer placed behind it.
  on?board.style.setProperty('background','none','important'):board.style.removeProperty('background')}
 if(on){fit();if(box)track(true);wake()}
}
const stand=(r,v)=>[r.left,r.top,r.width,r.height,v.x,v.y,v.width,v.height].join()
// ---- Where the painting sits. The camera and the hexes own this. -------------
function fit(){
 fitAt=performance.now()
 const board=$('board'),wrap=board.closest('.board-wrap'),m=board.getScreenCTM(),vb=board.viewBox.baseVal,r=board.getBoundingClientRect(),w=wrap.getBoundingClientRect()
 if(!m||!vb.width||!r.width)return
 seat=stand(r,vb)
 // Every canvas pixel lands on whole screen pixels, or the browser softens it again.
 const dpr=devicePixelRatio||1,snap=n=>Math.round(n*dpr)/dpr
 const x=snap(r.left),y=snap(r.top),wide=Math.max(1,Math.round(r.width*dpr)),tall=Math.max(1,Math.round(r.height*1.07*dpr)),w1=wide/dpr,h1=tall/dpr
 const left=x-w.left+wrap.scrollLeft-wrap.clientLeft,top=y-w.top+wrap.scrollTop-wrap.clientTop
 const at=(x,y)=>[((x-m.e)/m.a-vb.x)/vb.width*100,((y-m.f)/m.d-vb.y)/vb.height*153-10],[x0,y0]=at(x,y),[x1,y1]=at(x+w1,y+h1)
 // The ferry pass is light and follows the screen. The water pass is not: a busy
 // phone gives up frames before water sharpness, and never goes below one drawn
 // pixel per layout pixel at phone width.
 const full=Math.min(1,3/dpr,Math.sqrt(3.2e6/(wide*tall)),tier>1?2/dpr:1),W=Math.max(1,Math.round(wide*full)),h=Math.max(1,Math.round(tall*full))
 const k=Math.min(full*dpr,tier>1?Math.max(1,Math.min(1.35,dpr)):Math.min(2,dpr),Math.sqrt(1.1e6/(w1*h1)))
 Object.assign(cv.style,{left:left+'px',top:top+'px',width:w1+'px',height:h1+'px'})
 box={M:[x0,y0,x1-x0,y1-y0],vb:[vb.x,vb.y,vb.width,vb.height],water:[Math.max(1,Math.round(w1*k)),Math.max(1,Math.round(h1*k))]}
 // Resizing wipes a canvas. Repaint in the same breath so rotation never flashes.
 if(cv.width!==W||cv.height!==h||bay[0]!==box.water[0]||bay[1]!==box.water[1]){cv.width=W;cv.height=h;draw()}
}
const spot=({x,y})=>[(x-box.vb[0])/box.vb[2]*100,(y-box.vb[1])/box.vb[3]*153-10]
// ---- Things that touch the water ---------------------------------------------
const alive=()=>shown&&ready&&box&&!calmed()
const later=(fn,ms)=>{const now=era;setTimeout(()=>{if(now===era&&alive()){fn();wake()}},Math.max(0,ms))}
const drop=(p,k=1,aim=[0,0])=>{rips.push({p,t:clock,k,aim});if(rips.length>RIPS)rips.shift()}
const brush=(p,k)=>{if(p[1]>104){if(p[0]<40)stir[0]=Math.min(1,stir[0]+k);else if(p[0]>60)stir[1]=Math.min(1,stir[1]+k)}}
function track(force){
 const {state}=latest||{},live=force||performance.now()<busyUntil,seen=new Set();if(!state)return
 for(const g of document.querySelectorAll('#tokens>.unit')){
  const u=state.units[g.id.slice(5)];if(!u?.position)continue
  seen.add(g.id);let c=crew.get(g.id);if(c&&!live)continue
  const t=getComputedStyle(g).transform;if(!t||t==='none')continue
  const m=new DOMMatrixReadOnly(t),p=spot({x:m.e,y:m.f+8})
  if(!c){crew.set(g.id,{p,from:p,phase:crew.size*.381%1,size:u.isGeneral?1.12:.95});continue}
  const gone=Math.hypot(p[0]-c.from[0],p[1]-c.from[1])
  // Follow the body, not the plan. A leap through a tunnel leaves no lane.
  if(gone>24){if(!calmed()&&performance.now()<orderedUntil){drop(c.from,.8);drop(p,1.1)}c.from=p}
  else if(gone>1.7){
   if(!calmed()){lanes.push({a:c.from,b:p,t:clock,k:u.isGeneral?1.2:1});if(lanes.length>LANES)lanes.shift();c.far=(c.far||0)+gone;if(c.far>6.5){drop(p,.42);c.far=0}brush(p,.16)}
   c.from=p
  }
  c.p=p
 }
 for(const id of [...crew.keys()])if(!seen.has(id))crew.delete(id)
}
function surge(p,k){
 swell={p,t:clock,k}
 later(()=>{ferry.vy-=5.5*k;ferry.va+=(p[0]<48?-1:1)*.085*k;ferry.vl+=1.5*k;flare=Math.min(1,flare+.8*k)},Math.hypot(p[0]-48,(p[1]-25)*1.7)/SPEED*1000)
}
// An accepted order, before its motion starts.
export function order(command,prev,next,E,xy){
 busyUntil=orderedUntil=performance.now()+4200;if(!alive())return
 if(command.type==='end')gustAt=clock
 for(const u of E.units(next)){
  if(!u.position||prev.units[u.id]?.position)continue
  later(()=>{const p=spot(xy(u.position));p[1]+=1.5;land={p,t:clock,k:1};brush(p,.9)},40)
  later(()=>{const p=spot(xy(u.position));p[1]+=1.5;drop(p,1.25)},590)
 }
}
// The frame a blow lands. It rings outward in the direction it was thrown.
export function hit(prev,next,at,hits,E,xy){
 if(!alive())return
 const sum=new Map()
 for(const e of hits||next.events.filter(e=>e.type==='damage')){
  const where=e.position||E.entity(prev,e.unitId)?.position,src=e.sourceId&&e.sourceId!==e.unitId&&(E.entity(prev,e.sourceId)||E.entity(next,e.sourceId))?.position
  const s=sum.get(e.unitId)||{n:0};sum.set(e.unitId,{n:s.n+(e.amount||0),where,src:src||s.src})
 }
 later(()=>{
  let big=null
  for(const [id,{n,where,src}] of sum){
   if(!where)continue
   const p=spot(xy(where));p[1]+=1.5
   let aim=[0,0];if(src){const q=spot(xy(src)),x=p[0]-q[0],y=p[1]-1.5-q[1],l=Math.hypot(x,y)||1;aim=[x/l,y/l]}
   drop(p,Math.min(1.8,.85+n*.22),aim);brush(p,.35)
   const u=E.entity(next,id)||E.entity(prev,id),ko=next.events.some(e=>['ko','buildingDestroyed'].includes(e.type)&&e.unitId===id)
   const k=u?.isGeneral?1:ko?.62:0;if(k>(big?.[1]||0))big=[p,k]
  }
  if(big)surge(...big)
 },at)
}
// After every board render.
export function sync(state,xy){
 if(globalThis.RELAY_RIVER===false&&!cv)return
 latest={state,xy};if(!wanted()){if(shown)show();return}
 if(!ready){mount();return}
 busyUntil=Math.max(busyUntil,performance.now()+900)
 clearTimeout(poke);poke=setTimeout(()=>{fitAt=-1e9;show()},60)
}
// ---- Clock ---------------------------------------------------------------------
function physics(dt){
 const t=clock,y=Math.sin(t*.9)*.42,a=Math.sin(t*.9-.7)*.0105
 ferry.vy+=((y-ferry.y)*9-ferry.vy*2.1)*dt;ferry.y+=ferry.vy*dt
 ferry.va+=((a-ferry.a)*11-ferry.va*1.7)*dt;ferry.a+=ferry.va*dt
 ferry.vl+=((ferry.a*-2.4+Math.sin(t*1.21)*.035-ferry.lamp)*14-ferry.vl*1.1)*dt;ferry.lamp=Math.max(-.5,Math.min(.5,ferry.lamp+ferry.vl*dt))
 flare*=Math.exp(-dt*.75);stir[0]*=Math.exp(-dt*1.6);stir[1]*=Math.exp(-dt*1.6)
 if(clock-gustAt>11.5)gustAt=clock
 rips=rips.filter(r=>clock-r.t<3.4);lanes=lanes.filter(l=>clock-l.t<3.2)
 if(swell&&clock-swell.t>6)swell=null
 if(land&&clock-land.t>4)land=null
}
const list=(n,size,from,each)=>{const o=new Float32Array(n*size);from.forEach((v,i)=>{if(i<n)o.set(each(v),i*size)});return o}
function draw(){
 if(!ready||!box)return
 const still=calmed(),t=still?REST:clock,g=clock-gustAt
 gl.activeTexture(gl.TEXTURE5);gl.bindFramebuffer(gl.FRAMEBUFFER,basin)
 if(bay[0]!==box.water[0]||bay[1]!==box.water[1]){
  bay=[...box.water]
  gl.bindTexture(gl.TEXTURE_2D,pond);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,...bay,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,pond,0)
 }
 gl.bindTexture(gl.TEXTURE_2D,null)
 gl.useProgram(wet);gl.viewport(0,0,...bay)
 gl.uniform4f(U.M,...box.M);gl.uniform1f(U.T,t);gl.uniform1f(U.dusk,still?-1:1)
 gl.uniform1f(U.gust,still||g>6?-90:-25+g*27)
 const glow=still?1:.93+.07*Math.sin(t*2.1)*Math.sin(t*1.27)+flare*.75
 gl.uniform1f(U.flare,glow)
 gl.uniform4f(U.swell,...(swell&&!still?[...swell.p,clock-swell.t,swell.k]:[0,0,0,0]))
 gl.uniform4f(U.land,...(land&&!still?[...land.p,clock-land.t,land.k]:[0,0,0,0]))
 gl.uniform2f(U.stir,...(still?[0,0]:stir))
 const r=still?[]:rips,l=still?[]:lanes
 gl.uniform4fv(U.rip,list(RIPS,4,r,v=>[...v.p,clock-v.t,v.k]));gl.uniform2fv(U.aim,list(RIPS,2,r,v=>v.aim))
 gl.uniform4fv(U.lane,list(LANES,4,l,v=>[...v.a,...v.b]));gl.uniform2fv(U.lag,list(LANES,2,l,v=>[clock-v.t,v.k]))
 gl.uniform4fv(U.crew,list(CREW,4,[...crew.values()],v=>[...v.p,v.phase,v.size]))
 gl.drawArrays(gl.TRIANGLE_STRIP,0,4)
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindTexture(gl.TEXTURE_2D,pond)
 gl.useProgram(dry);gl.viewport(0,0,cv.width,cv.height)
 gl.uniform4f(H.M,...box.M);gl.uniform2f(H.px,box.M[2]/cv.width,box.M[3]/cv.height);gl.uniform1f(H.T,t);gl.uniform1f(H.flare,glow)
 gl.uniform4f(H.boat,...(still?[0,0,.1,0]:[ferry.y,ferry.a,Math.sin(t*.78)*.6+Math.sin(t*1.9)*.18+Math.max(0,1-Math.abs(g-2.6)/1.3)*.9,ferry.lamp]))
 gl.uniform1f(H.near,0);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)
 // Only the ferry and its lantern light pay for the fine sampling.
 const [mx,my,mw,mh]=box.M,X=x=>Math.max(0,Math.min(cv.width,Math.round((x-mx)/mw*cv.width))),Y=y=>Math.max(0,Math.min(cv.height,Math.round((1-(y-my)/mh)*cv.height)))
 gl.enable(gl.SCISSOR_TEST);gl.scissor(X(18),Y(50),X(98)-X(18),cv.height-Y(50))
 gl.uniform1f(H.near,1);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.disable(gl.SCISSOR_TEST);frames++
}
const covered=()=>document.hidden||!!document.querySelector('#modal-root .modal')
const stirred=()=>rips.length||lanes.length||swell||land||performance.now()<busyUntil
function tick(now){
 raf=0;if(!shown||!ready)return
 if(!wanted()){show();return}
 if(calmed()){fit();track(true);draw();return}
 if(covered()){raf=requestAnimationFrame(tick);then=0
  // The result camera moves the board behind its sheet. The painting follows, then rests.
  if(!document.hidden){const board=$('board'),r=board.getBoundingClientRect();if(r.width&&stand(r,board.viewBox.baseVal)!==seat){fit();draw()}}
  return}
 // The last resort for a struggling phone: rest between events, not during them.
 if(tier>2&&!stirred()){then=0;draw();return}
 raf=requestAnimationFrame(tick)
 if(then&&now-then<(tier?47:30))return
 const took=then?now-then:33;then=now;const dt=Math.min(.05,took/1000);clock+=dt
 if(now-fitAt>600)fit();if(!box)return
 physics(dt);track(false);draw()
 gap+=(took-gap)*.05
 if(++judged>60){judged=0;const late=[46,68,68,1e9][tier];if(gap>late){tier++;gap=33;fitAt=-1e9}}
}
function wake(){if(!raf&&shown)raf=requestAnimationFrame(tick)}
// A new field starts on undisturbed water.
export function reset(){era++;rips=[];lanes=[];land=swell=null;stir[0]=stir[1]=flare=0;crew.clear();busyUntil=orderedUntil=0}
export const enabled=()=>shown
export const refresh=()=>{if(globalThis.RELAY_RIVER!==false)mount();show()}
// For the checks: hold the clock, step it, and read what is on the water.
export const lab={
 hold(t){cancelAnimationFrame(raf);raf=1;clock=t;then=0;fit();track(true);physics(1e-4);draw()},
 step(s){const n=Math.max(1,Math.round(s*30));for(let i=0;i<n;i++){clock+=s/n;physics(s/n)}busyUntil=performance.now()+500;track(true);draw()},
 go(){raf=0;then=0;wake()},
 load(n){tier=n;gap=33;judged=0;fit();raf||draw()},
 lose(){const x=gl.getExtension('WEBGL_lose_context');x.loseContext();return()=>x.restoreContext()},
 drop,surge,arrive(p){land={p,t:clock,k:1}},walk(a,b){lanes.push({a,b,t:clock,k:1})},
 get report(){return {shown,ready,broken,lost,tier,frames,gap:Math.round(gap),size:cv&&[cv.width,cv.height],water:[...bay],crew:crew.size,rips:rips.length,lanes:lanes.length,land:!!land,swell:!!swell,stir:[...stir],running:!!raf,still:calmed()}}
}
