// Painted crew inside the game's own Puppet, moving without frames. The Puppet keeps the clock, clips, cues, travel, dissolves
// and shadow. This file lays one unbroken path through the paintings for whatever the crew member does, and draws the place
// between two paintings by carrying every part of both along its own measured way. At rest one painting breathes.
// Crew come in two kinds: moved by bones, or laid out from painted frames (PAINTED). Both are loaded by rigs.js, one unit at a time.
import {bodies,sheetOf} from './rigs.js'
import {PAINTED} from './rig-list.js'
const {abs,min,max,round,floor,hypot,sin,cos,exp,PI}=Math,clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,smooth=v=>(v=clamp(v),v*v*(3-2*v))
// Board units a second. The approved mockup takes about 1.7 strides a second; the game's own pace would make it four.
export const PACE=110
const STEP=8,N=33,M=N-1,PTS=N*N,FX=128,FY=240 // the grid over a 256 painting, and the foot in it
const frames=new Set(PAINTED)
// The game's clip names, in painted clips. `guard` is a flinch behind the arms unless it is the unit's own order.
const PART={near:'attack',far:'attack',attack:'attack',strike:'attack',shot:'ability',lob:'ability',pull:'ability',slam:'ability',card:'ability',raise:'ability',whirl:'ability',sweep:'ability',royal:'ability',guard:'hit',hit:'hit',dash:'walk',spawn:'spawn',emerge:'spawn',plunge:'spawn',die:'defeat'}
export const clipOf=p=>p.clip?(typeof p.playing==='string'?p.playing:'raise'):p.move?'walk':'idle'
export const partOf=p=>{if(!p.clip)return p.move?'walk':'idle';const n=clipOf(p);return n==='guard'&&p.order?'ability':PART[n]||'idle'}
function build(id,view,prepare){
 if(!frames.has(id)){const g={origin:[0,0],bones:{torso:{at:[0,-160]},head:{at:[0,-250],up:'torso'}},layers:[],marks:{},travel:{idle(){},gait(){},pose:p=>p}};g.actor={id,view,face:1,bones:true};return prepare(g,...bodies[id].sheet)}
 const u=bodies[id],k=u.scale[view],f=u.views[view].idle.f[0]
 const rig={origin:[0,0],bones:{torso:{at:[0,-82]},head:{at:[f[8]*k,f[9]*k],up:'torso'}},layers:[],marks:{},travel:{idle(){},gait(){},pose:p=>p}}
 rig.actor={id,view,face:1};return prepare(rig,u.sheet[0],u.sheet[1])
}
// Both views and the sheet, once this unit's own files are here.
export async function look(id,prepare){
 const image=await sheetOf(id);return {views:{front:build(id,'front',prepare),back:build(id,'back',prepare)},image}
}
const bytes=s=>{const b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a}
export function stand(p){if(p.rig.actor)p.flip=1}
// The painting already jumps, leans and falls. Of the game's whole-body moves keep the ground covered:
// the lunge to a target and the push of a blow.
const SLIDE=new Set(['attack','hit','defeat'])
export function trim(p){if(!p.rig.actor)return;const part=partOf(p),q=p.pose,o={};if(q.along)o.along=part==='defeat'?max(-.25,q.along):SLIDE.has(part)?q.along:0;p.pose=o}

// ---- Motion between paintings
const books=new Map()
function book(id){
 if(books.has(id))return books.get(id)
 const U=bodies[id],raw=bytes(U.flow),all=new Int8Array(raw.buffer),edges=new Map(),near=new Map(),size=PTS*4
 const link=(a,b,c)=>{if(!near.has(a))near.set(a,[]);near.get(a).push([b,c])}
 // Walk paintings are named by their distance from the feet-passing one, so both views share one set of names.
 const name=(v,k)=>{const [c,i]=k.split(',');if(c!=='walk')return k;const w=U.views[v].walk;return 'walk,'+tidy((+i-w.pass+w.n)%w.n)}
 // Added paintings sit between whole numbers, and one view may have some the other lacks.
 const V0=U.views.front.walk,own={front:new Set(),back:new Set()},more=new Map(),feet={}
 for(const v of ['front','back'])for(const [c,C] of Object.entries(U.views[v])){for(const at of C.at){const k=name(v,c+','+at);own[v].add(k);const q=+k.split(',')[1];if(!Number.isInteger(q)){const l=c+','+floor(q);if(!more.has(l))more.set(l,new Set());more.get(l).add(q)}}if(c==='walk')feet[v]=C.at.map(at=>tidy((at-C.pass+C.n)%C.n)).sort((a,b)=>a-b)}
 U.edges.forEach(([v,a,b,len],i)=>{a=name(v,a);b=name(v,b);const at=i*size;edges.set(v+a+'>'+b,{len,f:all.subarray(at,at+size/2),r:all.subarray(at+size/2,at+size)});})
 // Ways are planned over the numbered paintings, by the front view's distances.
 const whole=k=>Number.isInteger(+k.split(',')[1]),far=new Map(),tie=(a,b,l)=>{far.set(a+'>'+b,l);far.set(b+'>'+a,l);link(a,b,l+6);link(b,a,l+6)}
 U.edges.forEach(([v,a,b,len])=>{if(v!=='front')return;a=name(v,a);b=name(v,b);if(whole(a)&&whole(b))tie(a,b,len);else if(whole(a)){let k=b,sum=len,g=0;while(!whole(k)&&g++<9){const e=U.edges.find(([w,x])=>w===v&&name(v,x)===k);sum+=e[3];k=name(v,e[2])}tie(a,k,sum)}})
 // Time in a stride: partly by the numbers, partly by how far things move, so no stretch rushes. Both feet-passing moments stay put.
 const n=V0.n,path=(v,a,b)=>{let k='walk,'+a,sum=0,g=0;const end='walk,'+(b%n);while(k!==end&&g++<9){const e=U.edges.find(([w,x,y])=>w===v&&name(v,x)===k&&y.startsWith('walk'));if(!e)return 0;sum+=e[3];k=name(v,e[2])}return sum},when=new Map(),seg=Array.from({length:n},(_,i)=>(path('front',i,i+1)+path('back',i,i+1))/2)
 for(const h of [0,n/2]){const S=seg.slice(h,h+n/2),avg=S.reduce((a,b)=>a+b,0)/S.length,W=S.map(x=>.2+.8*x/avg),sum=W.reduce((a,b)=>a+b,0);let t=h;W.forEach((w,i)=>{when.set(h+i,t);const d=w/sum*n/2;for(const at of more.get('walk,'+(h+i))||[])when.set(at,t+d*(at-h-i));t+=d})}
 when.set(n,n)
 const B={U,edges,near,far,own,more,feet,when,routes:new Map(),nets:new Map(),sway:{front:sway(id,'front'),back:sway(id,'back')}};books.set(id,B);return B
}
const tidy=x=>+x.toFixed(3)
const at2=(f,x,y,o)=>{x=clamp(x/STEP,0,N-1.001);y=clamp(y/STEP,0,N-1.001);const i=floor(x),j=floor(y),a=x-i,b=y-j,q=(j*N+i)*2;for(let c=0;c<2;c++)o[c]=((f[q+c]*(1-a)+f[q+2+c]*a)*(1-b)+(f[q+N*2+c]*(1-a)+f[q+N*2+2+c]*a)*b)/2;return o}
// The way from a to b, with how far each grid point can be believed: there and back again should be home.
function net(B,v,a,b){
 const key=v+a+'>'+b;let n=B.nets.get(key);if(n)return n
 const e=B.edges.get(key),q=e||B.edges.get(v+b+'>'+a);if(!q)return null
 const f=e?q.f:q.r,o=e?q.r:q.f,t=new Float32Array(PTS),w=[0,0];for(let k=0;k<PTS;k++){const x=f[k*2]/2,y=f[k*2+1]/2;at2(o,k%N*STEP+x,floor(k/N)*STEP+y,w);const d=(w[0]+x)**2+(w[1]+y)**2;t[k]=exp(-d/50)}
 n={f,t,len:q.len};B.nets.set(key,n);return n
}
// The shortest chain of paintings between two, or null when none is near enough.
function route(B,a,b,hops=99){
 if(a===b)return {way:[],cost:0};const key=a+'>'+b;let r=B.routes.get(key)
 if(r===undefined){const best=new Map([[a,[0,null]]]),open=new Set([a]);r=null;while(open.size){let u=null;for(const k of open)if(u===null||best.get(k)[0]<best.get(u)[0])u=k;open.delete(u);if(u===b)break;for(const [k,c] of B.near.get(u)||[]){const d=best.get(u)[0]+c;if(!best.has(k)||d<best.get(k)[0]){best.set(k,[d,u]);open.add(k)}}}
  if(best.has(b)){const way=[];for(let k=b;k!==a;k=best.get(k)[1])way.unshift(k);r={way,cost:best.get(b)[0]}}B.routes.set(key,r)}
 return r&&r.way.length<=hops?r:null
}
const paint=new Map()
function cells(U,v,k){ // -> frame box, painted cells
 const key=U.id+v+k;let c=paint.get(key);if(c)return c
 const [clip,n]=k.split(','),C=U.views[v][clip],place=clip==='walk'?tidy((+n+C.pass)%C.n):+n,i=C.at.indexOf(place),b=bytes(C.on[i]),on=new Uint8Array(M*M),list=[];for(let q=0;q<M*M;q++)if(b[q>>3]>>(q&7)&1){on[q]=1;list.push(q)}
 c={f:C.f[i],i:place,on,list};paint.set(key,c);return c
}
// One stretch from a to b, a the painting before it and z the one after. Every point follows a curve whose speed carries over
// from stretch to stretch, never overshoots, and rests only where the motion turns round.
const carry=(a,b)=>a*b<=0?0:2*a*b/(a+b)
function curve(B,v,p,a,b,z,dp,d,dz){
 const U=B.U,ab=net(B,v,a,b);if(!ab)return {melt:true,sides:[[a,cells(U,v,a),cells(U,v,a).list],[b,cells(U,v,b),cells(U,v,b).list]]}
 const ba=net(B,v,b,a),ap=p&&p!==b?net(B,v,a,p):null,bz=z&&z!==a?net(B,v,b,z):null,A=cells(U,v,a),Z=cells(U,v,b),w=[0,0],g=[0,0]
 const side=(own,other,f,back,o)=>{ // each point: where it starts, how far it goes, speed out, speed in
  const m=new Float32Array(PTS*4),t=new Float32Array(PTS)
  // Bare ground never outvotes paint the other side lacks: the two share the change evenly, so it comes and goes steadily.
  for(let k=0;k<PTS;k++)t[k]=min(f.t[k],.3);for(const h of own.list){const a=floor(h/M)*N+h%M;for(const k of [a,a+1,a+N,a+N+1])t[k]=max(f.t[k],.3)}
  // Paint of the other that has nothing to go to here: the bare spot where it ends up takes its half of the change, or it would stay whole and then vanish at once.
  const lone=new Set();for(const h of other.list){const a=floor(h/M)*N+h%M;if(max(o.t[a],o.t[a+1],o.t[a+N],o.t[a+N+1])>=.3)continue;const x=floor((h%M*STEP+4+o.f[a*2]/2)/STEP),y=floor((floor(h/M)*STEP+4+o.f[a*2+1]/2)/STEP);for(let b=-1;b<=1;b++)for(let c=-1;c<=1;c++){const X=x+c,Y=y+b;if(X>=0&&Y>=0&&X<M&&Y<M&&!own.on[Y*M+X])lone.add(Y*M+X)}}
  for(const h of lone){const a=floor(h/M)*N+h%M;for(const k of [a,a+1,a+N,a+N+1])t[k]=max(t[k],.3)}
  for(let k=0;k<PTS;k++){const X=k%N*STEP,Y=floor(k/N)*STEP,fx=f.f[k*2]/2,fy=f.f[k*2+1]/2,ax=back?X+fx:X,ay=back?Y+fy:Y,bx=back?X:X+fx,by=back?Y:Y+fy,dx=bx-ax,dy=by-ay
   let o0=0,o1=0,i0=0,i1=0;if(ap){at2(ap.f,ax,ay,w);o0=carry(-w[0]/dp*d,dx);o1=carry(-w[1]/dp*d,dy)}if(bz){at2(bz.f,bx,by,g);i0=carry(g[0]/dz*d,dx);i1=carry(g[1]/dz*d,dy)}
   m[k*4]=o0;m[k*4+1]=o1;m[k*4+2]=i0;m[k*4+3]=i1}
  // Empty cells matter too where the other painting has something: that is how it fades in rather than pops.
  const list=[];for(let j=0;j<M;j++)for(let i=0;i<M;i++){let yes=own.on[j*M+i]||lone.has(j*M+i);if(!yes){const k=j*N+i,x=floor((i*STEP+4+f.f[k*2]/2)/STEP),y=floor((j*STEP+4+f.f[k*2+1]/2)/STEP);for(let b=-1;b<=1&&!yes;b++)for(let a=-1;a<=1;a++)if(x+a>=0&&y+b>=0&&x+a<M&&y+b<M&&other.on[(y+b)*M+x+a]){yes=1;break}}if(yes)list.push(j*M+i)}
  return {own,f:f.f,t,m,list,back}
 }
 return {ab:side(A,Z,ab,false,ba),ba:side(Z,A,ba,true,ab)}
}

// ---- Rest. A handful of slow swings that never line up, each moving its own part of the painting.
// Places in the 256 painting. hair and prop hang from `at`; heavier things follow later and less.
const REST={
 coil:{front:{neck:[130,92],chest:112,hip:165,wide:34,hang:[[[100,108],[82,150],30,.9,1.5,.5],[[150,62],[160,104],20,1.1,2.2,1.1],[[112,60],[100,92],16,.7,1.9,.9]]},back:{neck:[130,92],chest:112,hip:165,wide:34,hang:[[[163,108],[175,150],30,.9,1.5,.5],[[130,70],[130,150],24,1.3,2.0,1]]},pace:1.9,rise:8,nod:1.5},
 solder:{front:{neck:[130,118],chest:134,hip:168,wide:30,hang:[[[122,74],[94,96],26,1.3,2.0,1],[[162,146],[162,170],18,1.6,2.4,1.2]]},back:{neck:[128,122],chest:136,hip:168,wide:30,hang:[[[127,66],[124,116],26,1.0,2.0,1],[[166,146],[167,172],18,1.6,2.4,1.2]]},pace:2.15,rise:7,nod:1.7},
 flint:{front:{neck:[130,105],chest:120,hip:172,wide:32,hang:[[[118,120],[148,136],36,.7,1.4,.6],[[130,165],[130,188],26,.9,2.1,1.1]]},back:{neck:[128,105],chest:120,hip:172,wide:32,hang:[[[112,96],[108,140],22,.7,1.6,.6],[[130,165],[130,188],26,.9,2.1,1.1]]},pace:2.0,rise:7.5,nod:1.8},
 scrapper:{front:{neck:[130,98],chest:118,hip:176,wide:40,hang:[[[85,112],[84,164],26,.9,1.5,.5],[[175,112],[176,164],26,-.9,1.3,.6],[[130,98],[130,132],20,.8,2.1,1.2]]},back:{neck:[130,98],chest:118,hip:176,wide:40,hang:[[[85,112],[84,164],26,.9,1.5,.5],[[175,112],[176,164],26,-.9,1.3,.6],[[130,98],[130,136],24,.8,2.1,1.2]]},pace:1.6,rise:7.5,nod:1.3}}
function sway(id,v){
 const R=REST[id],Q=R[v],n=5+Q.hang.length,b=new Float32Array(PTS*n*2)
 for(let k=0;k<PTS;k++){const x=k%N*STEP,y=floor(k/N)*STEP,up=clamp((FY-y)/(FY-Q.neck[1]),0,1.4),above=smooth((Q.neck[1]+10-y)/22),knee=smooth((FY-12-y)/(FY-12-Q.chest)),set=(s,X,Y)=>{b[(k*n+s)*2]=X;b[(k*n+s)*2+1]=Y}
  const g=exp(-((x-Q.neck[0])**2/(Q.wide*Q.wide)+(y-Q.chest-8)**2/600))
  set(0,(x-Q.neck[0])*.045*g*R.rise/2,-knee*R.rise/2)
  set(1,5*up**1.5,.0)
  set(2,-3.2*exp(-((y-Q.hip)**2)/900)*smooth((FY-14-y)/30),1.0*exp(-((y-Q.hip)**2)/1400)*smooth((FY-14-y)/30))
  const r=R.nod*PI/180;set(3,-(y-Q.neck[1])*r*above,(x-Q.neck[0])*r*above)
  const hy=Q.neck[1]-26;set(4,3.4*exp(-((x-Q.neck[0])**2/900+(y-hy)**2/700))*above,0)
  Q.hang.forEach(([p,c,wide,deg],s)=>{const L=hypot(c[0]-p[0],c[1]-p[1]),t=clamp(((x-p[0])*(c[0]-p[0])+(y-p[1])*(c[1]-p[1]))/(L*L),0,1.6),qx=p[0]+(c[0]-p[0])*min(t,1.15),qy=p[1]+(c[1]-p[1])*min(t,1.15),w=exp(-((x-qx)**2+(y-qy)**2)/(wide*wide*.7))*smooth(t/.9),a=deg*3.2*PI/180;set(5+s,-(y-p[1])*a*w,(x-p[0])*a*w)})
 }
 return {n,b,R,Q}
}
function swings(S,t,o){
 const w=S.R.pace,b=t*w;o[0]=sin(b-.35*sin(b))                       // in a little quicker than out
 o[1]=.72*sin(t*w*.41+1)+.28*sin(t*w*.67+2.2);o[2]=.72*sin(t*w*.41+.55)+.28*sin(t*w*.67+1.7)
 o[3]=.6*sin(t*w*.41+.1)+.4*sin(b*.73-.9);o[4]=.65*sin(t*w*.29+.4)+.35*sin(t*w*.53+1.3)
 S.Q.hang.forEach((h,i)=>{const l=h[5];o[5+i]=.55*sin(t*w*.41+1-l)+.45*sin(b-1.1-l*.6+i)});return o
}

// ---- Facing. The pose never stops for it: the figure swings through its edge and comes out as the other view or the other side.
function turnTo(s,v,f,time){
 const F=s.face;if(s.to){if(s.to[0]===v&&s.to[1]===f)return;if(F[0]===v&&F[1]===f){s.face=s.to;s.to=[v,f];s.sw=1-s.sw;s.swing=time}return}
 if(F[0]===v&&F[1]===f)return;s.to=[v,f];s.sw=0;s.swing=time
}
// ---- The path: paintings and the moments they are reached.
const URGENT=new Set(['hit','defeat'])
const where=(s,B)=>{const n=s.K.length;if(s.walk){const m=s.n,w=((s.w%m)+m)%m;let i=m-1;while(B.when.get(i)>w+1e-6)i--;const u=clamp((w-B.when.get(i))/(B.when.get(i+1)-B.when.get(i)));return u<1e-3?{a:'walk,'+(i%m+m)%m,u:0}:{a:'walk,'+(i%m+m)%m,b:'walk,'+((i+1)%m+m)%m,u}}
 if(s.k>=n-1)return {a:s.K[n-1],u:0}
 let i=s.k,j=s.k+1;const whole=k=>Number.isInteger(+k.split(',')[1]);while(!whole(s.K[i]))i--;while(!whole(s.K[j]))j++;return {a:s.K[i],b:s.K[j],u:clamp((s.t-s.T[i])/max(1e-6,s.T[j]-s.T[i]))}}
// Lay a path from where the figure is right now to `goal`, reached in `time`; then through `rest`, at their own times.
function lay(B,s,goal,time,rest=[],times=[],hops=99,least=0){
 const c=where(s,B),E=(a,b)=>B.far.get(a+'>'+b),len=c.b?(E(c.a,c.b)??20)+6:0
 let one=c.u<=0?route(B,c.a,goal,hops):null,K,part=1,cost
 if(c.b&&c.u>0){const x=route(B,c.a,goal,hops),y=route(B,c.b,goal,hops),X=x?x.cost+len*c.u:1e9,Y=y?y.cost+len*(1-c.u):1e9
  if(X===1e9&&Y===1e9){K=c.u>.5?[c.a,c.b,goal]:[c.b,c.a,goal];part=c.u>.5?1-c.u:c.u;s.melts=(s.melts||0)+1}
  else if(Y<=X){K=[c.a,c.b,...y.way];part=1-c.u}else{K=[c.b,c.a,...x.way];part=c.u}
 }else{if(!one)s.melts=(s.melts||0)+1;K=[c.a,...(one?one.way:[goal])]}
 const W=[];for(let i=1;i<K.length;i++)W.push(((E(K[i-1],K[i])??14)+6)*(i===1?part:1));const sum=W.reduce((a,b)=>a+b,0)||1
 time=max(min(time,sum/160),least,1e-3);const T=[0];let t=0;for(const w of W)T.push(t+=w/sum*time);if(part<1&&T.length>1)T[0]=T[1]-T[1]/max(part,.04)
 s.K=K;s.T=T.map(x=>x+s.t);s.k=0;const reach=s.t+(K.length>1?time:0);s.reach=reach
 rest.forEach((k,i)=>{if(k!==s.K.at(-1)){s.K.push(k);s.T.push(max(s.T.at(-1)+.016,times[i]))}})
 s.walk=null;fill(B,s)
}
// Slip the added paintings in at their share of the time between the numbered ones.
function fill(B,s){
 if(!B.more.size)return;const K=[s.K[0]],T=[s.T[0]];for(let i=1;i<s.K.length;i++){const [c,x]=s.K[i-1].split(','),[d,y]=s.K[i].split(',');if(c===d&&abs(x-y)===1){const L=[...B.more.get(c+','+min(x,y))||[]].sort((a,b)=>(a-b)*(y-x));for(const at of L){K.push(c+','+at);T.push(s.T[i-1]+(s.T[i]-s.T[i-1])*abs(at-x))}}K.push(s.K[i]);T.push(s.T[i])}s.K=K;s.T=T
}
// Add the way home after the last painting: back through the turn, to rest.
function home(B,s,after=.36){
 const from=s.K.at(-1),r=route(B,from,'idle,0');s.homeAt=s.T.at(-1)
 if(!r||!r.way.length)return
 const W=[];let a=from;for(const b of r.way){W.push(B.far.get(a+'>'+b)+6);a=b}
 const sum=W.reduce((x,y)=>x+y,0),time=max(.16,min(after,sum/110));let t=s.T.at(-1);r.way.forEach((k,i)=>{t+=W[i]/sum*time;s.K.push(k);s.T.push(t)});fill(B,s)
}
const list=(c,a,b)=>Array.from({length:abs(b-a)+1},(_,i)=>c+','+(a+(b>a?i:-i)))
// Times for a run of paintings between two moments: mostly the artists' even beat, eased where one step is far longer than the rest.
function even(B,K,a,b){const W=K.slice(1).map((k,i)=>B.far.get(K[i]+'>'+k)??10),avg=W.reduce((x,y)=>x+y,0)/W.length,w=W.map(x=>.6+.4*x/avg),sum=w.reduce((x,y)=>x+y,0);let t=a;return w.map(x=>t+=x/sum*(b-a))}
const after=(frames,fps,room)=>clamp(room,frames/fps,frames/fps*1.6)
// Bones: the rig keeps its own pose; it only hears what is going on, every frame.
function bones(p,dt){
 const id=p.rig.actor.id,G=p.bones||=bodies[id].make({seed:p.seed,home:p.home}),c=p.clip,name=clipOf(p),part=partOf(p),m=p.move&&(!c||part==='walk')?p.move:null,s=p.mime||={part:'idle',clip:null,at:0,move:null}
 const act=part==='defeat'||part==='hit'||part==='attack'||part==='ability'?part:part==='spawn'?(name==='plunge'?'leave':'spawn'):m?'walk':'idle'
 const fresh=act!==s.part||!!c&&act!=='idle'&&act!=='walk'&&(c!==s.clip||p.at<s.at-1e-9)||!!m&&m!==s.move;s.part=act;s.clip=c;s.at=c?p.at:0;s.move=m||null
 const rest=act==='idle'||act==='spawn'||act==='leave',aim=p.aim||[1,0]
 G.update(min(dt,.05),{act,fresh,at:act==='idle'?0:m?m.t:c?p.at:0,length:m?m.time:c?.length??0,beat:c?.beat??0,land:c?.events.find(e=>['land','slam','ring','ripple'].includes(e[1]))?.[0]??0,melt:c?.melt?.[0]??0,dist:m?p.phase??0:0,total:m?m.length:0,aim:[abs(aim[0]),aim[1]],view:rest?p.home:p.turn?.view??p.base,flip:rest&&s.flip?s.flip:p.turn?.flip??p.flip,home:p.home})
 if(!rest)s.flip=p.turn?.flip??p.flip
 const now=G.shown();s.shown=[act,now.view,now.flip,0,1];s.list=[s.shown];s.path=now.busy?[1]:[]
 // The step only moves the bones. The skin is laid once, when the stage draws, however many steps that frame took.
 p.quads||=new Float32Array(bodies[id].MAX*5);p.skin=skinBones
}
const skinBones=p=>skinned(p.bones,p,p.flip)
export function skinned(G,p,flip=1){
 const q=p.quads,n=G.mesh(q);for(let i=0;i<n*5;i+=5){q[i]*=flip;if(!(abs(q[i])<2000&&abs(q[i+1])<2000)){p.bad=(p.bad||0)+1;break}}
 p.quadCount=n;p.runs=[{over:true,weight:1,parts:[[0,n]]}]
}
export function bend(p,dt){
 const A=p.rig.actor;if(!A)return
 if(A.bones)return bones(p,dt)
 const B=book(A.id),U=B.U,V=U.views.front
 const s=p.mime||={face:[p.home==='back'?'back':'front',1],to:null,sw:0,swing:.16,K:['idle,0'],T:[0],k:0,u:0,t:0,clip:null,at:0,move:null,n:V.walk.n,w:0,walk:null,part:'idle',iw:1,iv:0,clock:p.seed*7.3,shown:null,list:[],path:[]}
 const clip=p.clip,part=partOf(p),name=clipOf(p),Q=()=>'turn,'+(V.turn.n-1)
 const fresh=clip&&(clip!==s.clip||p.at<s.at-1e-9)
 if(clip&&!fresh)s.t+=p.at>s.at?p.at-s.at:p.at>=clip.length?dt:0;else if(!fresh)s.t+=dt // a held blow holds the path too
 s.clock+=dt
 if(fresh){
  s.t+=p.at;const L=clip.length,t0=s.t-p.at,C=V[part],n=C?.n
  if(part==='attack'||part==='ability'){
   const beat=clip.beat,b=C.beat??round(n*.6),pre=min(.2,beat*.42),tail=after(n-1-b,C.fps,L-beat),K=list(part,0,n-1)
   lay(B,s,K[0],pre,K.slice(1),[...even(B,K.slice(0,b+1),t0+pre,t0+beat),...even(B,K.slice(b),t0+beat,t0+beat+tail)],7);home(B,s);s.part=part;s.beat=b
  }else if(part==='hit'){const T=min(L,n/C.fps*1.15),K=list('hit',0,n-1);lay(B,s,K[0],.07,K.slice(1),even(B,K,t0+.07,t0+T),5);home(B,s);s.part=part
  }else if(part==='defeat'){const stop=min(clip.melt?.[0]??L*.75,n/C.fps*1.35),K=list('defeat',0,n-1);lay(B,s,K[0],.1,K.slice(1),even(B,K,t0+.1,t0+stop),5);s.homeAt=1e9;s.part=part
  }else if(part==='spawn'){
   if(name==='plunge'){const K=list('spawn',n-1,0);lay(B,s,K[0],.12,K.slice(1),K.slice(1).map((_,i)=>t0+.12+(L-.12)*(i+1)/(n-1)));s.homeAt=1e9}
   else{const land=clip.events.find(e=>['land','slam','ring','ripple'].includes(e[1]))?.[0]??L*.5,b=C.beat??round((n-1)*.6),tail=after(n-1-b,C.fps,L-land);s.K=list('spawn',0,n-1);s.T=s.K.map((_,i)=>t0+(i<=b?land*i/b:land+(i-b)/(n-1-b)*tail));s.k=0;s.walk=null;s.homeAt=1e9;s.K.push('idle,0');s.T.push(s.T.at(-1)+.3);fill(B,s);s.iw=s.iv=0}
   s.part=part;s.face=[p.home==='back'?'back':'front',1];s.to=null
  }else if(part==='walk'){lay(B,s,Q(),.12);s.homeAt=s.t+L;s.K.push(Q());s.T.push(s.t+L);home(B,s);s.part=part}
 }
 s.clip=clip;s.at=clip?p.at:0
 // On foot. The turn into the first step, then steps from the ground covered, beginning and ending with the feet passing.
 const m=p.move&&(!clip||part==='walk')?p.move:null;if(m){ // a dash starts to run while its own clip is still ending
  const D=m.length,half=V.walk.stride/.7231/(p.scale||.252)/2,d=p.phase??0,H=s.n/2,steps=(from)=>max(1,min(round((D-from)/half),round(m.time*7*(1-from/D))))
  if(m!==s.move){if(s.walk){const g=s.w+steps(d)*H;s.walk={d,w:s.w,g:max(s.w+H*.5,round(g/H)*H)}}else{lay(B,s,'walk,0',min(.17,m.time*.24*min(1,m.time*2.5)),[],[],7);s.walkAt=s.reach}s.part='walk';s.homeAt=1e9;s.d0=d}
  if(!s.walk&&s.t>=s.walkAt){const over=clamp((s.t-s.walkAt)/max(dt,1e-4)),d0=d-(d-(s.d0??d))*over;s.w=0;s.walk={d:d0,w:0,g:steps(d0)*H};s.before=s.K.at(-2)}
  s.d0=d;if(s.walk)s.w=s.walk.w+(s.walk.g-s.walk.w)*clamp((d-s.walk.d)/max(1e-6,D-s.walk.d))
 }else if(s.move&&(!clip||part==='idle')){if(s.walk){s.w=s.walk.g;const e='walk,'+(round(s.w)%s.n+s.n)%s.n;s.walk=null;s.K=[e];s.T=[s.t];s.k=0;s.u=0}else lay(B,s,'idle,0',.2);home(B,s);s.homeAt=s.t}
 s.move=m
 // Which way to look: at the business in hand, then home once it is over.
 const urgent=URGENT.has(part),busy=clip&&part!=='idle'||m
 if(part==='spawn'&&clip);else if(s.t>=(s.homeAt??0)&&!m)turnTo(s,p.home,(s.to||s.face)[1],.2);else if(busy)turnTo(s,p.turn?.view??p.base,p.turn?.flip??p.flip,urgent?.1:.16)
 if(s.to){s.sw+=dt/s.swing;if(s.sw>=1){s.face=s.to;s.to=null;s.sw=0}}
 // Where on the path.
 let a,b,u=0
 if(s.walk){const q=where(s,B);a=q.a;b=q.b;u=q.u}
 else{while(s.k<s.K.length-1&&s.t>=s.T[s.k+1])s.k++
  if(s.k>=s.K.length-1){a=s.K.at(-1);if(s.K.length>1){s.K=[a];s.T=[s.t];s.k=0}s.u=0;if(!clip&&!m&&a==='idle,0')s.part='idle'}
  else{const k=s.k;a=s.K[k];b=s.K[k+1];u=s.u=clamp((s.t-s.T[k])/max(1e-3,s.T[k+1]-s.T[k]))}}
 if(b===a){b=null;u=0}
 // At rest the whole figure breathes; in action that fades out, and it comes back as gently.
 const rest=!b&&a==='idle,0'||!s.walk&&s.K.at(-1)==='idle,0'&&s.T.at(-1)-s.t<.16,aim=rest?1:0,w=rest?6:20;let left=min(dt,.1);while(left>1e-5){const h=min(left,.01);s.iv+=(w*w*(aim-s.iw)-2*w*s.iv)*h;s.iw+=s.iv*h;left-=h}
 const [clipA,iA]=a.split(','),[clipB,iB]=(b||a).split(',')
 s.frame=clipA===clipB?+iA+(iB-iA)*u:u<.5?+iA:+iB
 s.show=[];const e=s.to?smooth((s.sw-.34)/.32):0,q=sin(PI*clamp(s.sw)),thin=s.to?1-.6*q*q:1
 if(e<1)s.show.push([...s.face,1-e]);if(e>0)s.show.push([...s.to,e])
 s.thin=thin;s.turning=!!s.to
 const lead=e<.5?s.face:s.to;{const e=span(B,lead[0],s),k=e.b&&e.u>=.5?e.b:e.a;s.shown=[k.split(',')[0],lead[0],lead[1],cells(U,lead[0],k).i,1]}
 s.at2={};for(const [v] of s.show)s.at2[v]=span(B,v,s)
 s.list=s.show.flatMap(([v,f,w])=>{const e=s.at2[v],q=(k,w)=>[k.split(',')[0],v,f,cells(U,v,k).i,w];return e.b?[q(e.a,w*(1-e.u)),q(e.b,w*e.u)]:[q(e.a,w)]})
 s.path=s.k<s.K.length-1||s.to?[1]:[]
 swings(B.sway.front,s.clock,s.sf||=new Float32Array(9));swings(B.sway.back,s.clock,s.sb||=new Float32Array(9))
 mesh(p,B,s)
}
// The stretch one view is on: the paintings it has before and after this moment, and their neighbours for the speed.
function span(B,v,s){
 if(s.walk){const L=B.feet[v],m=L.length,w=((s.w%s.n)+s.n)%s.n;let i=m-1;const at=x=>B.when.get(x);while(at(L[i])>w+1e-6)i--;const lap=s.w-w,q=j=>at(L[(j%m+m)%m])+floor(j/m)*s.n,k=j=>'walk,'+L[(j%m+m)%m],u=clamp((w-q(i))/(q(i+1)-q(i))),first=lap+q(i)<1e-6
  return u<1e-4?{a:k(i),u:0}:{a:k(i),b:k(i+1),u,p:first&&s.before||k(i-1),z:lap+q(i+1)>=s.walk.g-1e-6?null:k(i+2),dp:first?1:q(i)-q(i-1),d:q(i+1)-q(i),dz:q(i+2)-q(i+1)}}
 const K=s.K,T=s.T,n=K.length,has=j=>B.own[v].has(K[j]);let i=s.k;while(i>0&&!has(i))i--;let j=s.k+1;while(j<n&&!has(j))j++
 if(j>=n||K[i]===K[j])return {a:K[i],u:0};let h=i-1;while(h>=0&&!has(h))h--;let g=j+1;while(g<n&&!has(g))g++
 const on=g>=n&&K[j]==='walk,0'&&s.move;return {a:K[i],b:K[j],u:clamp((s.t-T[i])/max(1e-3,T[j]-T[i])),p:h>=0?K[h]:null,z:g<n?K[g]:on?'walk,'+B.feet[v][1]:null,dp:h>=0?max(1e-3,T[i]-T[h]):1,d:max(1e-3,T[j]-T[i]),dz:g<n?max(1e-3,T[g]-T[j]):.05}
}
// Triangles for the stage: x y u v trust, one run per painting.
function mesh(p,B,s){
 const U=B.U,[W,H]=U.sheet;p.runs=[];let k=0,q=p.quads;const X=new Float32Array(PTS*2),room=n=>{if(!q||q.length<n){const o=new Float32Array(n*1.5|0);if(q)o.set(q);q=p.quads=o}}
 for(const [v,flip,weight] of s.show){
  const m=flip*p.flip*s.thin,z=U.scale[v],e=s.at2[v],S=B.sway[v],o=v==='front'?s.sf:s.sb,iw=s.iw>.002?s.iw:0
  // A stretch keeps its curve until it is done, even when it is walked back.
  let O=(s.of||={})[v];if(e.b&&!(O&&(O.a===e.a&&O.b===e.b||O.a===e.b&&O.b===e.a)))O=s.of[v]={a:e.a,b:e.b,c:curve(B,v,e.p,e.a,e.b,e.z,e.dp,e.d,e.dz)}
  const c=e.b?O.c:null,t=e.b&&O.a!==e.a?1-e.u:e.u;if(!e.b)s.of[v]=null
  const run={weight,parts:[],first:k/5};p.runs.push(run)
  const put=(f,moved,cellsOf,trust,share,on)=>{
   if(iw)for(let k=0;k<PTS;k++){let x=0,y=0;for(let j=0,g=k*S.n*2;j<S.n;j++){x+=S.b[g++]*o[j];y+=S.b[g++]*o[j]}X[k*2]+=x*iw;X[k*2+1]+=y*iw}
   room(k+cellsOf.length*30);const from=k,u0=f[0]-f[4]-FX,v0=f[1]-f[5]-FY
   const tri=(a,b,c,blank)=>{const ax=X[a*2],ay=X[a*2+1],bx=X[b*2],by=X[b*2+1],cx=X[c*2],cy=X[c*2+1];let g=share
    if(moved){if((bx-ax)*(cy-ay)-(cx-ax)*(by-ay)<.5)return;const e=max(hypot(bx-ax,by-ay),hypot(cx-ax,cy-ay),hypot(cx-bx,cy-by))/STEP;if(e>1.6)g*=exp((1.6-e)*2.2)}
    for(const [i,x,y] of [[a,ax,ay],[b,bx,by],[c,cx,cy]]){q[k++]=(x-FX)*z*m;q[k++]=(y-FY)*z;q[k++]=blank?0:(i%N*STEP+u0)/W;q[k++]=blank?0:(floor(i/N)*STEP+v0)/H;q[k++]=trust?g*(.004+trust[i]):g}}
   for(const h of cellsOf){const a=floor(h/M)*N+h%M,blank=on&&!on[h];tri(a,a+1,a+N,blank);tri(a+1,a+N+1,a+N,blank)}
   run.parts.push([from/5,(k-from)/5])
  }
  const flat=()=>{for(let i=0;i<PTS;i++){X[i*2]=i%N*STEP;X[i*2+1]=floor(i/N)*STEP}}
  if(!c){const f=cells(U,v,e.a);flat();put(f.f,false,f.list,null,1);continue}
  if(c.melt){run.melt=true;for(const [i,[,f,l]] of c.sides.entries()){flat();put(f.f,false,l,null,i?smooth(t):1-smooth(t))}continue}
  run.mix=true;const t2=t*t,t3=t2*t,h1=3*t2-2*t3,h2=t3-2*t2+t,h3=t3-t2,far=s.part==='hit'?(t<.5?.002:.998):smooth(t) // a blow is so quick that a hand changing shape swaps rather than fades
  for(const S of [c.ab,c.ba]){const f=S.f,g=S.m;for(let i=0;i<PTS;i++){const fx=f[i*2]/2,fy=f[i*2+1]/2,dx=S.back?-fx:fx,dy=S.back?-fy:fy,x=i%N*STEP+(S.back?fx:0),y=floor(i/N)*STEP+(S.back?fy:0);X[i*2]=x+dx*h1+g[i*4]*h2+g[i*4+2]*h3;X[i*2+1]=y+dy*h1+g[i*4+1]*h2+g[i*4+3]*h3}
   put(S.own.f,true,S.list,S.t,S.back?far:1-far,S.own.on)}
 }
 p.quadCount=k/5;for(let i=0;i<k;i+=97)if(!Number.isFinite(q[i])){p.bad=(p.bad||0)+1;break}
}
// Where shots leave and sparks gather: read off the painting that shows, or the beat painting as the beat arrives.
export function points(p){
 const A=p.rig.actor,s=p.mime;if(!A||!s?.shown)return
 if(A.bones){ // finding the tip takes a mesh of its own, so it waits until somebody asks
  if(p.tips)return;p.tips=true;const read=k=>()=>{const q=p.bones.points()[k];return [q[0]*p.flip,q[1]]}
  for(const k of ['gear','arm','shield','off','fn','ff','head'])Object.defineProperty(p.points,k,{get:read(k==='head'?'head':'tip'),set(){},enumerable:true,configurable:true});return}
 const [name,view,flip]=s.shown,e=span(book(A.id),view,s),U=bodies[A.id],c=U.views[view][name],z=U.scale[view],m=flip*p.flip,blend=(q,j)=>{const f=cells(U,view,e.a).f,g=cells(U,view,e.b||e.a).f;return f[j]+(g[j]-f[j])*smooth(e.u)}
 const f=c.beat!=null&&name===s.part&&abs(s.frame-c.beat)<1.6?c.f[c.at.indexOf(c.beat)]:null
 const tip=[(f?f[6]:blend(0,6))*z*m,(f?f[7]:blend(0,7))*z];for(const k of ['gear','arm','shield','off','fn','ff'])p.points[k]=tip
 p.points.head=[blend(0,8)*z*m,blend(0,9)*z]
}
// ---- The stage draws a figure into its own small picture. Between paintings, both are first gathered into a sum with its weights,
// then divided out: a torn or hidden spot in one is simply filled by the other.
const VS=`#version 300 es
in vec2 p,uv;in float w;uniform vec4 box;out vec2 v;out float k;void main(){v=uv;k=w;vec2 q=(p-box.xy)/box.zw;gl_Position=vec4(q.x*2.-1.,q.y*2.-1.,0,1);}`
const ONE=`#version 300 es
precision mediump float;in vec2 v;in float k;uniform sampler2D t;out vec4 o;void main(){o=texture(t,v,-.6)*k;}`
const SUM=`#version 300 es
precision highp float;in vec2 v;in float k;uniform sampler2D t;layout(location=0) out vec4 o;layout(location=1) out vec4 n;void main(){o=texture(t,v,-.6)*k;n=vec4(k);}`
const QUAD=`#version 300 es
void main(){vec2 q=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(q*2.-1.,0,1);}`
const DIV=`#version 300 es
precision highp float;uniform sampler2D c,n;uniform float w;out vec4 o;void main(){ivec2 q=ivec2(gl_FragCoord.xy);float g=texelFetch(n,q,0).r;o=g>1e-5?clamp(texelFetch(c,q,0)/g,0.,1.)*w:vec4(0);}`
const kits=new WeakMap()
function kit(gl){
 if(kits.has(gl))return kits.get(gl)
 const make=(...src)=>{const p=gl.createProgram();for(const [i,s] of src.entries()){const o=gl.createShader(i?gl.FRAGMENT_SHADER:gl.VERTEX_SHADER);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o)||'shader');gl.attachShader(p,o)}for(const [i,n] of ['p','uv','w'].entries())gl.bindAttribLocation(p,i,n);gl.linkProgram(p);return p}
 const vao=gl.createVertexArray(),buf=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);for(const [l,s,o] of [[0,2,0],[1,2,8],[2,1,16]]){gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,s,gl.FLOAT,false,20,o)}
 const one=make(VS,ONE),sum=make(VS,SUM),div=make(QUAD,DIV),K={vao,buf,none:gl.createVertexArray(),one,sum,div,size:0,w:0,h:0,half:!!(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float'))}
 K.boxOne=gl.getUniformLocation(one,'box');K.boxSum=gl.getUniformLocation(sum,'box');K.w0=gl.getUniformLocation(div,'w');gl.useProgram(div);gl.uniform1i(gl.getUniformLocation(div,'c'),0);gl.uniform1i(gl.getUniformLocation(div,'n'),1)
 kits.set(gl,K);return K
}
function sums(gl,K,w,h){
 if(K.w>=w&&K.h>=h)return;K.w=max(w,K.w);K.h=max(h,K.h);K.fbo||=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,K.fbo);K.tex||=[gl.createTexture(),gl.createTexture()]
 K.tex.forEach((t,i)=>{gl.bindTexture(gl.TEXTURE_2D,t);if(K.half)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,K.w,K.h,0,gl.RGBA,gl.HALF_FLOAT,null);else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,K.w,K.h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,gl.TEXTURE_2D,t,0)});gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1])
}
export function drawPainted(stage,p,s,BOX){
 p.skin?.(p);const gl=stage.gl,K=kit(gl);gl.bindFramebuffer(gl.FRAMEBUFFER,s.fbo);gl.viewport(0,0,s.w,s.h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT)
 if(!p.quadCount)return s
 gl.bindVertexArray(K.vao);gl.bindBuffer(gl.ARRAY_BUFFER,K.buf);gl.bufferData(gl.ARRAY_BUFFER,p.quads.subarray(0,p.quadCount*5),gl.DYNAMIC_DRAW);gl.blendFunc(gl.ONE,gl.ONE)
 for(const r of p.runs){
  if(!r.mix&&(r.weight===1||r.melt)&&p.runs.length===1){gl.useProgram(K.one);gl.uniform4f(K.boxOne,BOX.x,BOX.y,BOX.w,BOX.h);gl.bindTexture(gl.TEXTURE_2D,p.rig.texture);if(r.over)gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);for(const [f,n] of r.parts)gl.drawArrays(gl.TRIANGLES,f,n);continue}
  sums(gl,K,s.w,s.h);gl.bindFramebuffer(gl.FRAMEBUFFER,K.fbo);gl.viewport(0,0,s.w,s.h);gl.clear(gl.COLOR_BUFFER_BIT);gl.useProgram(K.sum);gl.uniform4f(K.boxSum,BOX.x,BOX.y,BOX.w,BOX.h);gl.bindTexture(gl.TEXTURE_2D,p.rig.texture);for(const [f,n] of r.parts)gl.drawArrays(gl.TRIANGLES,f,n)
  gl.bindFramebuffer(gl.FRAMEBUFFER,s.fbo);gl.useProgram(K.div);gl.uniform1f(K.w0,r.weight);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,K.tex[1]);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,K.tex[0]);gl.bindVertexArray(K.none);gl.drawArrays(gl.TRIANGLES,0,3);gl.bindVertexArray(K.vao)
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,null);gl.activeTexture(gl.TEXTURE0)
 }
 gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);return s
}
