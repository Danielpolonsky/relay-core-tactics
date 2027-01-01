export default DATA=>{
// A crew unit as one bending painting, made by rig/warp.mjs. The whole sprite lies on a grid, so nothing can come apart.
// Where a unit strikes with something (DATA.swing), that arm and what it holds are layers of their own: they are turned about the shoulder
// inside the painting first, more with every step away from the shoulder, and then bent with the rest. At rest that is the whole painting again.
const id=DATA.id,sheet=DATA.sheet,tall=DATA.top,MAX=6000
const info={solid:true,name:DATA.name,order:DATA.order,legs:false,arms:!!DATA.swing,wide:true,main:DATA.swing==='slash',quad:false,lift:1,attack:DATA.swing||'lunge',ability:'swell',props:DATA.held||(DATA.swing?['swung']:[]),strands:[]}
const rects=DATA.rects
const {abs,min,max,sin,cos,sqrt,hypot,PI}=Math,TAU=PI*2,clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,soft=v=>(v=clamp(v),v*v*v*(v*(v*6-15)+10))
const NAMES=['lx','ly','nod','bob','squ','sway','tilt','ox','yaw','hx','buzz','stl','str','rot','px','py','gx','gy'],N=NAMES.length,C=Object.fromEntries(NAMES.map((n,i)=>[n,i]))
const RIG=DATA.stiff?.3:1,STEP=DATA.gait==='walk'&&!DATA.stiff&&!DATA.nostep,MID=DATA.half*.16,SW=DATA.swing||'',AMP=DATA.amp??1,LUNGE=DATA.lunge??(SW?.05:.11)
const wrap=a=>Math.atan2(sin(a),cos(a))
const H=DATA.top,HOP=DATA.gait==='hop',LOOP=5.2
// Smooth curve through keys, flat at every key.
const key=(t,k)=>{if(t<=k[0][0])return k[0][1];for(let i=1;i<k.length;i++)if(t<k[i][0])return mix(k[i-1][1],k[i][1],soft((t-k[i-1][0])/(k[i][0]-k[i-1][0])));return k.at(-1)[1]}
function make({seed=0,home='front'}={}){
 const r=s=>{const v=sin((seed+1)*s)*43758.5453;return v-Math.floor(v)},loop=LOOP*(1+.07*(r(12.9898)*2-1));let rest=r(78.233)*loop
 const cur=new Float64Array(N),goal=new Float64Array(N),off=new Float64Array(N),vel=new Float64Array(N),rate=new Float64Array(N),was=new Float64Array(N)
 let act='',t=0,last=0,since=9,span=.3,busy=false,started=false,view=home,flip=1,aim=[1,0],len=1,beat=.4,land=.6,melt=.8,total=302,rear=home==='back',tail=null,yawTo=home==='back'?PI:0
 const P=(n,v)=>{goal[C[n]]=v}
 function pose(p,a,at){
  p.fill(0);p[C.yaw]=yawTo;const set=(n,v)=>{p[C[n]]+=v},ax=aim[0]*flip,ay=aim[1],q=TAU*rest/loop
  if(a==='idle'||a==='walk'){const k=a==='walk'?.35:1;set('bob',k*(1-cos(2*q))*.5*(DATA.bob||.022));set('sway',k*.03*sin(q));set('hx',k*.018*sin(q-.7));set('nod',k*.012*sin(2*q-.9))}
  if(a==='walk'){const n=max(1,Math.round(total/(HOP?120:100))),d=clamp(at/total)*n,e=soft(at/40)*soft((total-at)/40),s=sin(PI*d)
   if(HOP){p[C.squ]+=e*(.07*cos(TAU*d)-.02);p[C.buzz]+=e*s*s*.12}else{p[C.buzz]+=e*s*s*.045;set('sway',e*.055*sin(PI*d)*1);if(STEP)set(sin(PI*d)*1>0?'stl':'str',e*s*s*.075);set('squ',e*.025*cos(TAU*d))}
   set('lx',e*.09*ax);set('ly',e*.05*ay)}
  if(a==='attack'){const w=key(at,[[0,0],[beat*.4,-.6],[beat,1.15],[beat+.16,1],[len,0]]);set('lx',w*.17*ax);set('ly',w*.07*ay);set('nod',w*.02);set('squ',key(at,[[0,0],[beat*.4,.05],[beat,-.03],[beat+.12,.025],[len*.9,0]]));set('hx',w*.05*ax)}
  if(a==='attack'){const g=key(at,[[0,0],[beat*.45,-.35],[beat,1],[beat+.14,.95],[len*.97,0]]);p[C.gx]=g*LUNGE*ax;p[C.gy]=g*LUNGE*.55*ay}
  if(SW&&(a==='attack'||a==='ability')){
   const V=view==='back'?DATA.back:DATA.front,S=V.swing,rest_=Math.atan2(S.tip[1]-S.piv[1],S.tip[0]-S.piv[0]),to=Math.atan2(ay*.75,ax),d=wrap(to-rest_),side=S.tip[0]>=0?1:-1,far=view==='back'&&ax*side<-.2,up=S.tip[0]>=S.piv[0]?-1:1,E=len*.97
   if(a==='attack'){
    if(far&&SW!=='shoot'){const w=key(at,[[0,0],[beat*.45,-.3],[beat,1],[beat+.14,.95],[E,0]]),o=clamp(wrap(-PI/2+.95*side-rest_),-1.5,1.5);p[C.rot]=(abs(o)<.5?(o<0?-.5:.5):o)*w*AMP;p[C.py]=-.1*w*AMP}
    else if(SW==='slash'){const s=abs(d)>2.5?-up:abs(d)<.3?-up:Math.sign(d),b=s*clamp(abs(d),.75,1.75)*AMP,k=-s*clamp(1.5-abs(d),.45,.95)*AMP;p[C.rot]=key(at,[[0,0],[beat*.5,k],[beat,b],[beat+.1,b*.97],[E,0]])}
    else if(SW==='bash'){const b=clamp(d,-.45,.45)*.8*AMP,w=key(at,[[0,0],[beat*.45,-.45],[beat,1],[beat+.14,.94],[E,0]]);p[C.rot]=b*w;p[C.px]=.2*ax*w*AMP;p[C.py]=.15*ay*w*AMP}
    else if(SW==='shoot'){const b=clamp(abs(d)>2?-d*.3:d,-.5,.5)*AMP,l=hypot(ax,ay)||1;p[C.rot]=b*key(at,[[0,0],[beat*.7,1],[beat+.3,1],[E,0]])+up*.16*AMP*key(at,[[0,0],[beat,0],[beat+.09,1],[E*.8,0]]);const q=key(at,[[0,0],[beat*.6,.25],[beat,.3],[beat+.08,-1],[E*.85,0]])*.09*AMP;p[C.px]=q*ax/l;p[C.py]=q*ay/l}
    else{const w=key(at,[[0,0],[beat*.45,-.3],[beat,1],[beat+.14,.95],[E,0]]),h=key(at,[[0,0],[beat*.45,1],[beat,0],[len,0]]);p[C.rot]=(up*.55*h+clamp(d,-.9,.9)*.75*max(0,w))*AMP;p[C.px]=.13*ax*w*AMP;p[C.py]=(.1*ay*w-.05*h)*AMP}
   }else{const h=key(at,[[0,0],[beat*.55,-.25],[beat,1],[beat+.3,.95],[E,0]]),o=SW==='bash'?.25:SW==='shoot'?.3:SW==='slash'?.85:.6;p[C.rot]=up*o*h*AMP;p[C.py]=-.07*h*AMP;p[C.px]=.05*ax*h*AMP}
  }
  if(a==='ability'){const w=key(at,[[0,0],[beat*.5,-1],[beat,1],[beat+.25,.9],[len,0]]);set('squ',-.045*w);set('bob',.02*max(0,w));set('lx',.06*ax*w);set('nod',-.015*w)}
  if(a==='hit'){const T=min(len,.8),w=key(at,[[0,0],[.09,1],[.24,.5],[T,0]]);set('lx',-w*.135*ax);set('ly',-w*.07*ay);set('squ',w*.05);set('hx',-w*.05*ax)}
  if(a==='defeat'){const u=clamp(at/(melt*.86));if(DATA.fall==='sink'){set('squ',.62*soft(u));set('lx',.12*flip*soft(u*1.2));set('sway',.05*sin(u*PI))}else if(DATA.fall==='keel'){p[C.tilt]=-flip*.85*soft(u*1.05)**1.3;p[C.ox]=flip*H*.16*soft(u);set('squ',.2*soft(u))}else{p[C.tilt]=-flip*1.45*soft(u*1.05)**1.3;p[C.ox]=flip*H*.33*soft(u);set('squ',.05*sin(PI*clamp(u*2)))}}
  if(a==='spawn'||a==='leave'){const at2=a==='leave'?len-at:at;p[C.buzz]+=key(at2,[[0,.13],[land,0],[len,0]]);set('squ',key(at2,[[0,-.05],[land*.9,-.03],[land+.1,.08],[land+.3,-.02],[len*.96,0]]))}
 }
 const cont=()=>{let x=off;return x}
 function begin(a,s,dt){
  const before_=act,before=cur.slice(),v=vel.slice();act=a;t=last=a==='walk'||a==='idle'?0:max(0,(s.at||0)-dt);view=s.view||home;flip=s.flip||1;aim=s.aim||[1,0];len=s.length||1;beat=s.beat||len*.4;land=s.land||len*.6;melt=s.melt||len*.75;total=max(1,s.total||302);if(a==='idle'){view=home}
  let to=view==='back'?PI:0;to+=TAU*Math.round((before[C.yaw]-to)/TAU);yawTo=to
  pose(goal,a,t);const e=.004;pose(was,a,t+(a==='idle'||a==='walk'?0:e))
  if(!started||a==='spawn'&&(before_===''||before_==='leave'||before_==='defeat')){started=true;off.fill(0);rate.fill(0);cur.set(goal);since=9;return}
  since=0;span=(abs(before[C.tilt])>.3||abs(before[C.squ])>.35)&&a!=='attack'&&a!=='ability'?.5:a==='idle'?.42:a==='attack'||a==='ability'?min(.26,beat*.85):a==='spawn'||a==='leave'?.4:a==='walk'?.34:.31
  for(let i=0;i<N;i++){off[i]=before[i]-goal[i];const L=4*abs(off[i])/span+.4;rate[i]=clamp(v[i]-(was[i]-goal[i])/e,-L,L)}
 }
 function update(dt,s){
  dt=clamp(+dt||0,0,.1);let a=s.act||'idle';if(!'idle walk attack ability hit defeat spawn leave'.includes(a))a='idle'
  if(a==='idle'&&(act==='attack'||act==='ability'||act==='hit')){if(tail===null)tail=t;if(tail<len*.8){tail+=dt;t=tail;a=null}}else if(a!=='idle')tail=null
  if(a!==null){if(a!==act||s.fresh&&a!=='idle'){tail=null;begin(a,s,dt)}t=a==='walk'?s.dist||0:a==='idle'?t+dt:s.at??t+dt}
  const held=act!=='idle'&&act!=='walk'&&tail===null&&t===last;since+=act==='idle'||act==='walk'||tail!==null?dt:max(0,t-last);last=t;if(!held)rest=(rest+dt)%loop
  pose(goal,act,t);if(since<span){const u=since/span,w=1-u;for(let i=0;i<N;i++)goal[i]+=w*w*(off[i]*(1+2*u)+rate[i]*span*u)}
  if(dt>1e-6)for(let i=0;i<N;i++)vel[i]=(goal[i]-cur[i])/dt;cur.set(goal);busy=!(act==='idle'&&since>=span)
  const c=cos(cur[C.yaw]);if(c<-.08)rear=true;else if(c>.08)rear=false
 }
 // x,y of the painting -> bent place. Height above the soles decides how much a point gives.
 const F=[0,0]
 function place(x,y){
  const S=cur[C.squ];
  const h=clamp(-y/H,-.1,1.35),g=max(0,h),g2=g*g*(1.6-.6*min(1,g)),p=cur,c=cos(p[C.yaw]),thin=.42+.58*abs(c),sq=(p[C.tilt]?1:RIG)*S,slide=RIG<1?(1-RIG)*.45*H:0
  let X=x*thin*(1+sq*.55*sin(PI*clamp(g*.9+.05)))+slide*p[C.lx]+H*(RIG*p[C.lx]*g2+RIG*p[C.sway]*g2+p[C.hx]*soft((h-.55)/.45)),Y=y*(1-sq)*(1-0*p[C.bob])-H*p[C.bob]*soft(g/.6)
  Y+=slide*p[C.ly]+H*(RIG*p[C.ly]*g2*.62+p[C.nod]*soft((h-.55)/.4));Y-=H*p[C.buzz]
  // a step: one foot and its shin come up while the other stands
  if(STEP){const q=soft((.42-h)/.36);if(q>0){const k=soft((x/MID+1)/2);Y-=H*q*(p[C.stl]*(1-k)+p[C.str]*k)}}
  const a=p[C.tilt],s=sin(a),k=cos(a);F[0]=X*k-(Y+14)*s+p[C.ox]+H*p[C.gx];F[1]=X*s+(Y+14)*k-14+H*p[C.gy]-max(0,DATA.half*abs(s)-104)
  // the edge of the picture gives way softly
  if(abs(F[0])>270)F[0]=Math.sign(F[0])*(270+29*Math.tanh((abs(F[0])-270)/29));if(F[1]<-372)F[1]=-372-27*Math.tanh((-F[1]-372)/27)
 }
 // The striking arm inside the painting: nothing moves at the shoulder, everything past the first stretch of arm turns as one.
 const A=[0,0]
 function swung(S,x,y,held){ // what is held stays stiff: all of it turns as far as the hand does
  const dx=x-S.piv[0],dy=y-S.piv[1],ux=S.tip[0]-S.piv[0],uy=S.tip[1]-S.piv[1],l=hypot(ux,uy)||1,far=held?hypot(S.grip[0]-S.piv[0],S.grip[1]-S.piv[1]):hypot(dx,dy),u=soft(far/(S.root||l*.3)),t=cur[C.rot]*u,s=sin(t),k=cos(t),v=soft(far/(l*.6))
  A[0]=S.piv[0]+dx*k-dy*s+H*cur[C.px]*v;A[1]=S.piv[1]+dx*s+dy*k+H*cur[C.py]*v
 }
 function mesh(o){
  if(!started)update(0,{act:'idle',view:home});const V=rear?DATA.back:DATA.front,moves=SW&&(cur[C.rot]||cur[C.px]||cur[C.py]);let k=0
  // seen from the front, an arm that crosses the body passes before it
  const before=moves&&V===DATA.front&&abs(cur[C.rot])+2*abs(cur[C.px])>.22&&(act==='attack'||act==='ability'),list=before?[...V.layers.filter(L=>!L.arm),...V.layers.filter(L=>L.arm)]:V.layers
  for(const L of list){const n=L.n,m=L.m,g=[]
   for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){let x=L.x+L.w*i/n,y=L.y+L.h*j/m;if(L.arm&&moves){swung(V.swing,x,y,L.arm===2);x=A[0];y=A[1]}place(x,y);g.push([F[0],F[1],L.uv[0]+L.uv[2]*i/n,L.uv[1]+L.uv[3]*j/m])}
   for(let j=0;j<m;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i;for(const q of [a,a+1,a+n+1,a+1,a+n+2,a+n+1]){const v=g[q];o[k++]=v[0];o[k++]=v[1];o[k++]=v[2];o[k++]=v[3];o[k++]=1}}
  }
  return k/5
 }
 function points(){const V=rear?DATA.back:DATA.front;place(V.head[0],V.head[1]);const head=[F[0],F[1]];if(SW){swung(V.swing,V.swing.tip[0],V.swing.tip[1],1);place(A[0],A[1]);return {tip:[F[0],F[1]],head}}place(V.tip[0],V.tip[1]);return {tip:[F[0]+30*cur[C.lx]/.2,F[1]],head}}
 const shown=()=>({act,view:cos(cur[C.yaw])<0?'back':'front',flip,busy,loop,phase:rest/loop,feet:null,pose:Object.fromEntries(NAMES.map((n,i)=>[n,cur[i]]))})
 return {update,mesh,points,shown}
}
return {id,sheet,tall,MAX,info,rects,make}
}
