import {bend as bendPaint,points as paintPoints,trim} from './actor.js'
// Puppet: one crew member as jointed, meshed paint.
// Pose channels drive bones, feet are solved with two-bone IK so they stay
// planted, and every cape, tail, scarf and tendril is a simulated chain that
// trails the joint it hangs from. Units are painting pixels; y grows downward.
const RAD=Math.PI/180
export const {sin,cos,abs,min,max,hypot,atan2,PI,exp,sqrt,sign}=Math
export const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v
export const smooth=v=>(v=clamp(v),v*v*(3-2*v))
export const mix=(a,b,t)=>a+(b-a)*t
const wrap=a=>a-2*PI*Math.round(a/(2*PI))

// ---- Tracks -------------------------------------------------------------
// [t,v, t,v ...] read as a monotone cubic: no corners between keys, and no
// overshoot unless a key asks for it.
export function track(keys){
 const n=keys.length/2,T=[],V=[],S=[],M=[]
 for(let i=0;i<n;i++){T.push(keys[i*2]);V.push(keys[i*2+1])}
 for(let i=0;i<n-1;i++)S.push((V[i+1]-V[i])/(T[i+1]-T[i]))
 for(let i=0;i<n;i++){
  if(i===0||i===n-1)M.push(0)
  else if(S[i-1]*S[i]<=0)M.push(0)
  else{const a=T[i]-T[i-1],b=T[i+1]-T[i],p=2*b+a,q=b+2*a;M.push((p+q)/(p/S[i-1]+q/S[i]))}
 }
 return t=>{
  if(t<=T[0])return V[0]
  if(t>=T[n-1])return V[n-1]
  let i=0;while(t>T[i+1])i++
  const h=T[i+1]-T[i],u=(t-T[i])/h,u2=u*u,u3=u2*u
  return (2*u3-3*u2+1)*V[i]+(u3-2*u2+u)*h*M[i]+(3*u2-2*u3)*V[i+1]+(u3-u2)*h*M[i+1]
 }
}
export function clip(length,tracks,extra={}){
 return {length,idle:.25,events:[],...extra,tracks:Object.entries(tracks).map(([k,v])=>[k,track(v)])}
}

// ---- Rig preparation ----------------------------------------------------
function toSegment(x,y,a,b){
 const dx=b[0]-a[0],dy=b[1]-a[1],t=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1))
 return hypot(x-a[0]-dx*t,y-a[1]-dy*t)
}
// Everything that never changes per frame is worked out once: segment frames,
// vertex positions inside them, and how strongly each vertex follows.
export function prepare(rig,size=2048,height=size){
 let n=0,m=0;for(const L of rig.layers){n+=L.verts.length/2;m+=L.tris.length}
 rig.count=n+4;rig.uv=new Float32Array(rig.count*2);const index=[]
 let at=0
 for(const L of rig.layers){
  const V=L.verts,count=L.count=V.length/2,k=L.zoom||1;L.start=at
  for(let i=0;i<count;i++){rig.uv[(at+i)*2]=(V[i*2]*k+L.uv[0])/size;rig.uv[(at+i)*2+1]=(V[i*2+1]*k+L.uv[1])/height}
  for(const i of L.tris)index.push(at+i)
  at+=count
  for(const c of L.chains||=[]){
   c.angle=[];c.len=[];const segs=c.pts.length-1
   for(let i=0;i<segs;i++){const [a,b]=[c.pts[i],c.pts[i+1]];c.angle.push(atan2(b[1]-a[1],b[0]-a[0]));c.len.push(hypot(b[0]-a[0],b[1]-a[1]))}
   // A rigid stub ahead of the first joint keeps the seam attached.
   const [a,b]=c.pts,stub=[a[0]-(b[0]-a[0])*.8,a[1]-(b[1]-a[1])*.8]
   const W=c.weights=new Float32Array(count*(segs+1)),P=c.local=new Float32Array(count*segs*2)
   for(let v=0;v<count;v++){
    const x=V[v*2],y=V[v*2+1],o=v*(segs+1);let sum=0
    for(let j=0;j<=segs;j++){const e=j?toSegment(x,y,c.pts[j-1],c.pts[j]):toSegment(x,y,stub,a),w=1/(e+4)**3.2;W[o+j]=w;sum+=w}
    for(let j=0;j<=segs;j++)W[o+j]/=sum
    for(let j=0;j<segs;j++){const p=c.pts[j],cs=cos(c.angle[j]),sn=sin(c.angle[j]),dx=x-p[0],dy=y-p[1];P[(v*segs+j)*2]=dx*cs+dy*sn;P[(v*segs+j)*2+1]=dy*cs-dx*sn}
   }
   c.mask||=c.zone?Float32Array.from({length:count},(_,v)=>c.zone(V[v*2],V[v*2+1])):new Float32Array(count).fill(1)
  }
  // The bowstring is the only thing drawn from nothing: a four-point strip.
  if(L.name==='bow'){rig.string=n;for(const i of [0,1,2,1,3,2])index.push(n+i)}
 }
 const cream=rig.cream||[size-4,height-4];for(let i=0;i<4;i++){rig.uv[(n+i)*2]=cream[0]/size;rig.uv[(n+i)*2+1]=cream[1]/height}
 rig.index=new Uint16Array(index);return rig
}

// ---- Bones --------------------------------------------------------------
// Lengthen a limb along its own drawn direction, whatever angle it rests at.
function limb(at,tip,x,y,r,s){
 const dx=tip[0]-at[0],dy=tip[1]-at[1],d=hypot(dx,dy),u=dx/d,v=dy/d,k=s-1,a=1+k*u*u,b=k*u*v,e=1+k*v*v,c=cos(r),n=sin(r)
 const m=[c*a-n*b,n*a+c*b,c*b-n*e,n*b+c*e];return [...m,at[0]+x-m[0]*at[0]-m[2]*at[1],at[1]+y-m[1]*at[0]-m[3]*at[1]]
}
const mul=(m,n)=>[m[0]*n[0]+m[2]*n[1],m[1]*n[0]+m[3]*n[1],m[0]*n[2]+m[2]*n[3],m[1]*n[2]+m[3]*n[3],m[0]*n[4]+m[2]*n[5]+m[4],m[1]*n[4]+m[3]*n[5]+m[5]]
const put=(m,x,y)=>[m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]]
function joint(at,x,y,r,sx,sy){const c=cos(r),s=sin(r);return [c*sx,s*sx,-s*sy,c*sy,at[0]+x-c*sx*at[0]+s*sy*at[1],at[1]+y-s*sx*at[0]-c*sy*at[1]]}
const ONE=new Set(['sx','sy','torso.sx','torso.sy','head.s','arm.s','off.s','shield.s','bow.s','tail.s','gear.s','gear.v','wingL.s','wingR.s'])
export const neutral=k=>ONE.has(k)?1:0

export class Puppet{
 constructor(id,views,lib,{home='back',seed=Math.random()*50}={}){
  this.id=id;this.views=views;this.lib=lib;this.seed=seed;this.home=home
  this.view=this.base=this.home;this.flip=1;this.turn=null
  this.pose={};this.speed={};this.off={};this.time=seed;this.clip=null;this.at=0
  this.pos=[0,0];this.last=null;this.vel=[0,0];this.move=null;this.gait=0;this.phase=0
  this.stop=0;this.idleW=1;this.look={flash:0,flashTone:[1,.98,.9],dissolve:0,ice:0,water:0,alpha:1,edge:[.09,.2,.24]}
  this.aim=[1,0];this.chains={};this.trail=null;this.points={};this.wait=[];this.fidget=3+Math.random()*4
  for(const v of ['front','back']){
   const rig=this.views[v]
   this.chains[v]=rig.layers.flatMap(L=>L.chains.filter(c=>!c.ik).map(c=>({c,L,phi:c.angle.slice(),w:c.angle.map(()=>0),q:c.pts.map(p=>p.slice()),prev:null})))
  }
  this.buffer=new Float32Array(max(this.views.front.count,this.views.back.count)*2)
  this.solve(0)
 }
 get rig(){return this.views[this.view]}
 // Start a clip from wherever the body is now; the difference melts away.
 play(name,{aim,events={},hold=false,rate=1}={}){
  const c=typeof name==='string'?this.lib.clips[name]:name
  if(this.done)this.done('cut')
  if(aim)this.aim=aim
  this.clip=c;this.at=0;this.rate=rate;this.hold=hold||c.hold;this.melt=name!=='spawn';if(!this.melt)this.off={},this.pose={},this.speed={} // an arrival starts cold
  this.playing=name
  this.queue=[...c.events.map(([t,k])=>[t,()=>{(events[k]||events.any)?.(k)}])].sort((a,b)=>a[0]-b[0])
  return new Promise(ok=>{this.done=r=>{this.done=null;ok(r)}})
 }
 release(){this.clip=null;this.hold=false;this.melt=true}
 // Paper turn: the figure narrows to its edge, swaps view, and opens again.
 face(view,flip,time=.17){
  if(this.turn){view??=this.turn.view;flip??=this.turn.flip}else{view??=this.base;flip??=this.flip}
  // A route asks for the same direction each frame. Keep the in-flight turn.
  if(this.turn&&this.turn.view===view&&this.turn.flip===flip)return
  if(view===this.base&&flip===this.flip&&!this.turn)return
  this.turn={view,flip,t:0,time,swapped:false}
 }
 // Point toward a direction on the board: view by up/down, mirror by left/right.
 toward(dx,dy,{turnBack=true}={}){
  const flip=abs(dx)<4?this.turn?.flip??this.flip:dx<0?-1:1
  const view=!turnBack||abs(dy)<6?this.home:dy<0?'back':'front'
  this.face(view,flip);const n=hypot(dx,dy)||1
  this.aim=[abs(dx)/n,dy/n]
 }
 set(k,v){this.want[k]=(this.want[k]??neutral(k))+v}
 update(dt){
  if(this.stop>0){this.stop-=dt;dt*=.06}
  this.time+=dt
  const t=this.time,want=this.want={},add=(k,v)=>{want[k]=(want[k]??neutral(k))+v}
  // Clip clock and its cues.
  if(this.clip){
   this.at+=dt*this.rate
   while(this.queue.length&&this.queue[0][0]<=this.at)this.queue.shift()[1]()
   if(this.clip&&this.at>=this.clip.length&&!this.hold){this.clip=null;this.melt=true;this.done?.('end')}
   else if(this.clip&&this.at>=this.clip.length&&this.done)this.done('end')
  }
  // Travel along a rounded route at an eased pace.
  const m=this.move
  if(m){
   m.t+=dt;const u=clamp(m.t/m.time),e=m.ease(u)
   const d=e*m.length,p=m.point(d);this.phase=d
   this.pos=[p.x,p.y];m.dir=p.dir
   const w=smooth(m.t/.12)*smooth((m.time-m.t)/.14)
   this.gait+=(w-this.gait)*(1-exp(-dt*26))
   if(m.face)this.toward(p.dir[0]*50,p.dir[1]*50)
   m.steps?.(d)
   if(u>=1){this.move=null;m.done()}
   this.course=p.dir
  }else this.gait*=exp(-dt*16)
  const rest=this.clip?this.clip.idle:1
  this.idleW+=(rest-this.idleW)*(1-exp(-dt*9))
  const travel=this.rig.travel||this.lib
  travel.idle(add,t,this.idleW*(1-.75*this.gait),this)
  if(this.gait>.004){const c=this.course||[1,0];travel.gait(add,this.phase,this.gait,[c[0]*this.flip,c[1]],this)}
  // A clip may carry other values for the front, where a prop is painted over the face.
  if(this.clip){const front=this.view==='front'&&this.clip.front;for(const [k,f] of this.clip.tracks)add(k,(front&&front[k]||f)(this.at)-neutral(k))}
  if(!this.clip&&!m&&this.idling!==false){this.fidget-=dt;if(this.fidget<0){this.fidget=7+Math.random()*11;if(this.lib.clips.fidget)this.play('fidget')}}
  // Inertial blend: carry pose and speed across every change of clip.
  if(this.melt){
   this.melt=false
   for(const k of new Set([...Object.keys(this.pose),...Object.keys(want)])){
    let d=(this.pose[k]??neutral(k))-(want[k]??neutral(k))
    // Whole turns are already home: never unwind them.
    if(k==='spin')d-=Math.round(d);else if(k==='rot'||k.endsWith('.r'))d-=360*Math.round(d/360)
    this.off[k]=[d,clamp(this.speed[k]||0,-900,900)*.6]
   }
  }
  const next={}
  for(const k in this.off){
   const o=this.off[k],L=17,x=o[0],v=o[1],e=exp(-L*dt),j=(v+L*x)*dt
   o[0]=(x+j)*e;o[1]=(v-L*j)*e
   if(abs(o[0])<1e-4&&abs(o[1])<1e-3)delete this.off[k];else if(!(k in want))want[k]=neutral(k)
  }
  for(const k in want){const v=want[k]+(this.off[k]?.[0]||0);next[k]=v;if(dt>1e-5)this.speed[k]=(v-(this.pose[k]??neutral(k)))/dt}
  this.pose=next;trim(this)
  if(this.turn){
   const T=this.turn;T.t+=dt/T.time
   if(T.t>=.5&&!T.swapped){T.swapped=true;this.base=T.view;this.flip=T.flip}
   if(T.t>=1)this.turn=null
  }
  this.solve(dt)
 }
 swap(view){
  if(view===this.view)return
  const from=this.chains[this.view],to=this.chains[view]
  for(const b of to){const a=from.find(o=>o.c.name===b.c.name);b.prev=null;b.phi.forEach((_,i)=>{const j=min(i,(a?.phi.length??1)-1);b.phi[i]=b.c.angle[i]+(a?wrap(a.phi[j]-a.c.angle[j])*.6:0);b.w[i]=a?a.w[j]*.6:0})}
  this.view=view
 }
 get(k){return this.pose[k]??neutral(k)}
 solve(dt){
  const pose=this.rig.travel?this.rig.travel.pose({...this.pose}):this.pose
  const g=k=>pose[k]??neutral(k)
  // A spin shows whichever painted side faces us.
  const spin=g('spin'),half=Math.round(spin*2),odd=abs(half)%2===1
  const show=odd?(this.base==='front'?'back':'front'):this.base;if(show!==this.view)this.swap(show)
  this.width=max(.05,abs(cos(spin*2*PI)))*(this.turn?max(.05,abs(cos(this.turn.t*PI))):1)*(odd?-1:1)
  if(this.rig.actor)this.width=1
  const rig=this.rig,[ox,oy]=rig.origin,B=rig.bones,M={root:[1,0,0,1,0,0]},R={root:0}
  const aim=atan2(this.aim[1],max(.02,this.aim[0]))
  for(const name in B){
   const b=B[name],parent=b.up||'root';let r=g(name+'.r')*RAD,x=g(name+'.x'),y=g(name+'.y'),s=g(name+'.s')
   if(!ONE.has(name+'.s'))s=1
   let sx=s,sy=s
   if(name==='torso'){sx=g('torso.sx');sy=g('torso.sy');r+=aim*g('torso.aim')}
   if(name==='arm'||name==='shield'||(name==='gear'&&!B.arm))r+=aim*g('aim')
   if(name==='gear'&&rig.marks.down)r-=2*g('gear.r')*RAD
   if((name==='arm'||name==='off')&&rig.drawn){M[name]=mul(M[parent],limb(b.at,b.tip,x,y,r,s));R[name]=R[parent]+r;continue}
   // Whatever the hand holds goes where the hand goes, but never stretches.
   if(name==='gear'&&parent==='torso'&&!B.arm){const p=put(M.torso,...b.at),q=R[name]=R.torso+r,c=cos(R.torso),n=sin(R.torso);M[name]=joint(b.at,p[0]-b.at[0]+c*x-n*y,p[1]-b.at[1]+n*x+c*y,q,s,s);continue}
   if(name==='gear'&&parent==='arm'){const p=put(M.arm,...b.at),q=R[name]=R.arm+r;M[name]=joint(b.at,p[0]-b.at[0]+x,p[1]-b.at[1]+y,q,s,s);continue}
   if(name==='arm'){sx=1;sy=s}
   if(name==='off'){sx=1;sy=s}
   if(name==='bow'||name==='arrow')r=r+aim*g('aim')-R[parent]
   if(name==='arrow'){const a=r+R[parent];const u=g('arrow.x');const c=cos(-R[parent]),q=sin(-R[parent]);const dx=cos(a)*u,dy=sin(a)*u;x+=dx*c-dy*q;y+=dx*q+dy*c}
   M[name]=mul(M[parent],joint(b.at,x,y,r,sx,sy));R[name]=R[parent]+r
  }
  // Flint's drawing hand holds the nock of the arrow.
  if(rig.marks.nock){
   const n=put(M.arrow,...rig.marks.nock),grip=clamp(g('grip'));this.nock=n
   if(grip>.01){
    const b=B.off,p=put(M.torso,...b.at),rest=atan2(b.tip[1]-b.at[1],b.tip[0]-b.at[0]),L=hypot(b.tip[1]-b.at[1],b.tip[0]-b.at[0])
    const want=wrap(atan2(n[1]-p[1],n[0]-p[0])-rest-R.torso),now=g('off.r')*RAD,reach=clamp(hypot(n[0]-p[0],n[1]-p[1])/L,.55,1.5)
    const r=now+wrap(want-now)*grip;M.off=mul(M.torso,joint(b.at,0,0,r,1,mix(g('off.s'),reach,grip)))
   }
  }
  // Cloth. The board's own movement counts, so a cape streams behind a run.
  const K=this.scale||.262,wx=(this.pos[0]/K+this.along()[0])*this.flip,wy=this.pos[1]/K+this.along()[1]-g('y')
  const list=this.chains[this.view]
  for(const o of list){
   const {c}=o,m=M[o.L.bone],a=put(m,...c.pts[0]),A=[a[0]+wx+g('rot')*2.2,a[1]+wy]
   if(!o.prev||dt===0||hypot(A[0]-o.prev[0],A[1]-o.prev[1])>420){o.prev=A;o.v=[0,0]}
   if(dt>0){
    const v=[(A[0]-o.prev[0])/dt,(A[1]-o.prev[1])/dt],k=1-exp(-dt*40),nv=[mix(o.v[0],v[0],k),mix(o.v[1],v[1],k)]
    const ac=[clamp((nv[0]-o.v[0])/dt,-9000,9000),clamp((nv[1]-o.v[1])/dt,-9000,9000)];o.v=nv;o.prev=A
    const steps=max(1,Math.ceil(dt/.0042)),h=dt/steps,bone=R[o.L.bone],curl=g(c.name+'.curl')*RAD,gust=1+g('wind'),grip=1+g(c.name+'.hold'),t=this.time,flare=abs(this.speed.spin||0)*2.4+(this.turn?2.2:0)
    for(let s=0;s<steps;s++)for(let i=0;i<o.phi.length;i++){
     const rest=c.angle[i]-(i?c.angle[i-1]:0),wave=c.ripple*.012*c.wind*gust*sin(t*(2.1+c.ripple*.12)-i*1.05+this.seed)
     const goal=(i?o.phi[i-1]:bone)+rest+curl/o.phi.length+wave
     const dx=cos(o.phi[i]),dy=sin(o.phi[i]),tip=(i+1)/o.phi.length
     const push=(dx*-nv[1]-dy*-nv[0])*.05*c.give*(.5+.5*tip)*c.stiff/60/grip,jolt=(dx*-ac[1]-dy*-ac[0])*.0052*c.give/grip
     const out=flare?(dx*0-dy*(dx>0?1:-1))*flare*flare*2.2*c.give*c.wind*(.4+.6*tip):0
     o.w[i]+=((goal-o.phi[i])*c.stiff*1.7*(1+.5*(i===0))-o.w[i]*c.damp*grip+push+jolt+out)*h
     o.w[i]=clamp(o.w[i],-26,26);o.phi[i]+=o.w[i]*h
     // Paper cloth folds, it does not wind around itself.
     const bendy=o.phi[i]-goal,most=c.bend||1.15;if(abs(bendy)>most){o.phi[i]=goal+sign(bendy)*most;o.w[i]*=.4}
    }
   }
   const sill=c.floor&&!g('rot')?c.floor+max(0,g('y')):0
   o.q[0]=a;for(let i=0;i<o.phi.length;i++){
    // A brush that reaches the ground lies along it.
    const drop=sill-o.q[i][1];if(sill&&drop<c.len[i]&&sin(o.phi[i])*c.len[i]>drop){const s=max(-1,drop/c.len[i]);o.phi[i]=atan2(s,sqrt(1-s*s)*(cos(o.phi[i])<0?-1:1));o.w[i]*=.5}
    o.q[i+1]=[o.q[i][0]+cos(o.phi[i])*c.len[i]*g('torso.sx'),o.q[i][1]+sin(o.phi[i])*c.len[i]*g('torso.sy')]}
  }
  bendPaint(this,dt)
  // Skin every layer.
  const out=this.buffer,bend=g('bend'),bell=g('bell'),yaw=g('head.yaw'),pitch=g('head.pitch');let n=0
  for(const L of rig.layers){
   const m=M[L.bone]||M.root,bone=R[L.bone]||0,sets=[]
   for(const c of L.chains){
    if(c.ik){
     const near=c.name==='legN',hip=put(M.torso,...c.pts[0]),rest=c.pts[2],foot=[rest[0]+g(near?'fn.x':'ff.x'),rest[1]-g(near?'fn.y':'ff.y')]
     const L1=c.len[0],L2=c.len[1],dx=foot[0]-hip[0],dy=foot[1]-hip[1],d=max(6,hypot(dx,dy)),fold=max(0,1-d/(L1+L2)),side=near?-1:1
     const f=L1/(L1+L2),k=[hip[0]+dx*f-dy/d*side*fold*-16,hip[1]+dy*f+dx/d*side*fold*-16]
     sets.push({c,q:[hip,k,foot],phi:[atan2(k[1]-hip[1],k[0]-hip[0]),atan2(foot[1]-k[1],foot[0]-k[0])],stretch:[hypot(k[0]-hip[0],k[1]-hip[1])/L1,hypot(foot[0]-k[0],foot[1]-k[1])/L2],m0:joint(c.pts[0],hip[0]-c.pts[0][0],hip[1]-c.pts[0][1],0,1,1)})
     this.points[near?'fn':'ff']=foot
    }else{const o=list.find(e=>e.c===c);sets.push({c,q:o.q,phi:o.phi,m0:m})}
   }
   const soft=bell&&(L.name!=='gear'||B.arm),hide=(L.name==='arrow'&&g('arrow.v')<.5)||(L.name==='gear'&&g('gear.v')<.5)||(L.slot&&this.lost===L.slot),bg=L.bulge,V=L.verts,mid=B.torso.at
   const S=sets.map(s=>{const c=s.c,k=c.pts.length-1,A=new Float64Array(k*6);for(let j=0;j<k;j++){const st=s.stretch?s.stretch[j]:1,c1=cos(s.phi[j]),s1=sin(s.phi[j]);A[j*6]=st*c1;A[j*6+1]=-s1;A[j*6+2]=s.q[j][0];A[j*6+3]=st*s1;A[j*6+4]=c1;A[j*6+5]=s.q[j][1]}return {k,A,W:c.weights,P:c.local,mask:c.mask,m0:s.m0}})
   for(let i=0;i<L.count;i++,n++){
    let x=V[i*2],y=V[i*2+1]
    if(hide){out[n*2]=0;out[n*2+1]=0;continue}
    if(bg&&(yaw||pitch)){const u=(x-bg[0])/bg[2],v=(y-bg[1])/bg[3],d=1-u*u-v*v;if(d>0){const z=sqrt(d);x+=yaw*z*bg[2]*.32;y+=pitch*z*bg[3]*.3}}
    if(soft){const far=abs(x-mid[0])/140;x=mid[0]+(x-mid[0])*(1-.27*bell*min(1.2,far));y+=(y<mid[1]+14?1:.6)*bell*(30*far*far-12*(1-min(1,far)))}
    let X=m[0]*x+m[2]*y+m[4],Y=m[1]*x+m[3]*y+m[5]
    if(S.length){
     let sX=0,sY=0,total=0
     for(const s of S){
      const k=s.mask[i];if(k<.004)continue
      const N=s.k,W=s.W,P=s.P,A=s.A,m0=s.m0,o=i*(N+1),w0=W[o];let cx=w0*(m0[0]*x+m0[2]*y+m0[4]),cy=w0*(m0[1]*x+m0[3]*y+m0[5])
      for(let j=0;j<N;j++){const w=W[o+j+1],e=(i*N+j)*2,lx=P[e],ly=P[e+1],a=j*6;cx+=w*(A[a+2]+lx*A[a]+ly*A[a+1]);cy+=w*(A[a+5]+lx*A[a+3]+ly*A[a+4])}
      sX+=k*cx;sY+=k*cy;total+=k
     }
     if(total>1){sX/=total;sY/=total;total=1}
     X=X*(1-total)+sX;Y=Y*(1-total)+sY
    }
    const h=(oy-Y)/200;if(h>0)X+=bend*h*h
    out[n*2]=X-ox;out[n*2+1]=Y-oy
   }
  }
  if(rig.string!=null){
   const a=put(M.bow,...rig.marks.bowTop),b=put(M.bow,...rig.marks.bowEnd),lost=this.lost==='bow',held=g('arrow.v')>.5&&!lost
   const c=held?this.nock:[(a[0]+b[0])/2,(a[1]+b[1])/2],w=2.4,d=atan2(b[1]-a[1],b[0]-a[0]),px=-sin(d)*w,py=cos(d)*w
   // Two sides of the string meet in the drawing hand: a thin folded strip.
   const P=lost?[[ox,oy],[ox,oy],[ox,oy],[ox,oy]]:[a,c,[c[0]+px,c[1]+py],b];P.forEach((p,i)=>{out[(rig.string+i)*2]=p[0]-ox;out[(rig.string+i)*2+1]=p[1]-oy})
   this.string=lost?null:[a,c,b].map(p=>[p[0]-ox,p[1]-oy])
  }
  this.points.tail=list.find(o=>o.c.name==='tail')?.q.at(-1);for(const n of ['arm','shield','off'])if(B[n]?.tip)this.points[n]=put(M[n],...B[n].tip)
  if(rig.marks.nock)this.points.arrow=put(M.arrow,320,168)
  this.points.head=B.head?put(M.head,...B.head.at):put(M.torso,B.torso.at[0],B.torso.at[1]-60)
  if(rig.marks.tip&&M.gear)this.points.gear=put(M.gear,...rig.marks.tip)
  if(rig.marks.gill)this.points.gill=put(M.torso,...rig.marks.gill)
  paintPoints(this)
 }
 along(){const a=this.get('along')*this.reach();return [this.aim[0]*a*this.flip+this.get('x')*this.flip,this.aim[1]*a]}
 reach(){return this.span||150}
 // A painted point, on the board.
 world(name){
  const p=this.points[name];if(!p)return [this.pos[0],this.pos[1]-22]
  const [ox,oy]=this.rig.origin;return this.place(p[0]-ox,p[1]-oy)
 }
 place(lx,ly){
  const g=k=>this.get(k),K=this.scale||.262,pv=g('pivot'),r=g('rot')*RAD,c=cos(r),s=sin(r)
  let x=lx*g('sx'),y=ly*g('sy')+pv;const X=x*c-y*s,Y=x*s+y*c-pv,[ax,ay]=this.along()
  return [this.pos[0]+K*(X*this.flip*this.width+ax),this.pos[1]+K*(Y-g('y')+ay)]
 }
}
