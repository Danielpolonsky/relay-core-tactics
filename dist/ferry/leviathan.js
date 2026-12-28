// The harbor serpent. He swims on the canal's own ground plane, so his size,
// speed and waterline come from where he is, and his body follows the path his
// neck took through the water. The scene owns the clock and advances him in
// equal small steps; painting blends the last two, so every display refresh
// has its own pose. All times are harbor seconds.
const {sin,cos,PI,min,max,abs,hypot,atan2,sqrt,round,floor,exp,sign}=Math,TAU=PI*2
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t
const ease=(a,b,v)=>{v=clamp((v-a)/(b-a));return v*v*(3-2*v)}
const wrap=a=>a-TAU*round(a/TAU),bell=(a,b,c,d,v)=>ease(a,b,v)*(1-ease(c,d,v))
const smin=(a,b,k)=>{const h=clamp(.5+.5*(b-a)/k);return b+(a-b)*h-k*h*(1-h)}

// ---- The painted atlas: 33 skulls, their 33 lower jaws, 17 neck rings, 7 back rings ----
export const SERPENT_ART='ferry/lantern-serpent.webp'
const CELL=224,COLS=11,JAWW=160,JAWH=112,JAWY=CELL*3,RING=80,RINGY=JAWY+JAWH*3,VIEW=5.625*PI/180
const HEAD=236,SIZE=1.36*HEAD,GAPE=.3,TILT=.27,ct=cos(TILT),st=sin(TILT)
// The camera the views were painted with: a point on the skull, into its cell.
const cast=(yaw,a,b,z)=>{const c=cos(yaw),s=sin(yaw),X=a-.2;return [(c*X-s*z)/1.36+.5,.5-(ct*b-st*(s*X+c*z)-.03)/1.36]}
const along=(yaw,a,b,z)=>{const c=cos(yaw),s=sin(yaw);return [c*a-s*z,st*(s*a+c*z)-ct*b]}
const HINGE=[.17,-.055,0],NECK=[.02,0,0]
// One painted jaw serves every gape: turn it about the hinge as the skull sees it.
function gape(yaw,open){
 const E=along(yaw,cos(GAPE),-sin(GAPE),0),N=along(yaw,sin(GAPE),cos(GAPE),0),e=along(yaw,cos(open),-sin(open),0),n=along(yaw,sin(open),cos(open),0),c=cos(yaw)
 // Side on it swings. Face on the swing is only a drop, and from behind it is hidden.
 const d=E[0]*N[1]-N[0]*E[1],w=abs(c)<.03?0:c*c,drop=1+(e[1]-E[1])/max(.3,E[1])*ease(-.2,.4,sin(yaw)),side=w?[(e[0]*N[1]-n[0]*E[1])/d,(e[1]*N[1]-n[1]*E[1])/d,(n[0]*E[0]-e[0]*N[0])/d,(n[1]*E[0]-e[1]*N[0])/d]:[0,0,0,0]
 return [1,0,0,drop].map((v,i)=>side[i]*w+v*(1-w))
}

// How deep the painted surface lies in each view, as a level sheet through it:
// middle, slope across, slope up. Measured on the shapes the atlas was made from.
const SKULLS=[[.282,0,-.344],[.276,.019,-.378],[.268,.045,-.424],[.251,.025,-.503],[.212,-.083,-.473],[.17,-.173,-.425],[.148,-.18,-.347],[.131,-.162,-.303],[.125,-.153,-.328],[.125,-.107,-.328],[.124,-.09,-.376],[.125,-.054,-.359],[.13,-.026,-.431],[.14,-.013,-.454],[.153,-.031,-.517],[.17,-.038,-.58],[.185,-.061,-.59],[.194,-.043,-.58],[.196,.01,-.544],[.196,.081,-.54],[.197,.157,-.53],[.198,.24,-.534],[.203,.317,-.562],[.207,.401,-.55],[.214,.482,-.582],[.222,.574,-.637],[.234,.672,-.696],[.24,.737,-.784],[.254,.811,-.911],[.253,.794,-1.085],[.19,.497,-1.098],[.142,.245,-1.061],[.134,0,-1.068]]
const JAWS=[[.08,0,.137],[.078,-.786,.338],[.072,-1.202,.326],[.052,-1.428,.091],[.07,-1.219,.22],[.067,-1.128,.127],[.054,-1.067,-.045],[.038,-.968,-.232],[.052,-.835,-.135],[.056,-.732,-.115],[.056,-.611,-.124],[.052,-.539,-.189],[.05,-.457,-.216],[.051,-.373,-.213],[.05,-.286,-.235],[.049,-.226,-.279],[.047,-.14,-.297],[.048,-.079,-.312],[.042,-.02,-.371],[.039,.026,-.444],[.036,.091,-.485],[.033,.14,-.542],[.028,.178,-.623],[.03,.254,-.619],[.023,.273,-.723],[.02,.325,-.791],[.014,.33,-.887],[.007,.303,-1.002],[.001,.25,-1.109],[-.003,.243,-1.177],[-.007,.207,-1.252],[-.011,.1,-1.319],[-.012,0,-1.337]]
// With its depth known, a painted view can be turned the few degrees to any
// angle beside it. A 2D matrix in cells: his features travel, they do not fade.
export function turned([z0,zx,zy],from,to){
 const c=cos(to-from),s=sin(to-from),m=z0+.03*zy,A=c-zx*s,B=st*(s-zx*(1-c)),C=zy*s,D=1+st*zy*(1-c)
 return [A,B,C,D,.5-m*s/1.36-(A+C)/2,.5-st*m*(1-c)/1.36-(B+D)/2]
}

// ---- Perspective ------------------------------------------------------------------
// One unit is a pixel on a boat at full size. D runs away from the bow.
const HORIZON=488,RISE=270,DEPTH=600,MID=434
export const ground=(X,D)=>{const s=DEPTH/D;return {x:MID+X*s,y:HORIZON+RISE*s,s}}
export const world=(x,y)=>{const s=(y-HORIZON)/RISE;return {X:(x-MID)/s,D:DEPTH/s}}

// ---- Solid shapes --------------------------------------------------------------------
// A hull is a capsule lying across the canal. He is a chain of rounds, each
// with its own place, depth and height. Sizes are in the same ground units.
export const HULL=108,BEAM=24,DRAFT=-6
export function hullOf(q,b){const w=world(q.x,q.y),k=q.s*w.D/DEPTH;return {X:w.X,D:w.D,half:HULL*k,beam:BEAM*k,b,on:1}}
export const clearance=(h,X,D,r)=>hypot(max(0,abs(X-h.X)-h.half),D-h.D)-h.beam-r
// Swept test: does a round moving from a to b meet a hull moving from p to q?
export function sweep(p,q,a,b,r){
 // In the hull's frame the round travels a straight line past a level segment.
 const x0=a.X-p.X,y0=a.D-p.D,x1=b.X-q.X,y1=b.D-q.D,R=p.beam+r,H=p.half,dx=x1-x0,dy=y1-y0
 if(min(y0,y1)>R||max(y0,y1)<-R||min(x0,x1)>H+R||max(x0,x1)<-H-R)return false
 const at=t=>hypot(max(0,abs(x0+dx*t)-H),y0+dy*t),best=[0,1]
 if(dy)best.push(clamp(-y0/dy));for(const e of [-H,H]){const l=dx*dx+dy*dy;if(l)best.push(clamp(((e-x0)*dx-y0*dy)/l));if(dx)best.push(clamp((e-x0)/dx))}
 return min(...best.map(at))<=R
}

const STEP=15,LENGTH=960,POINTS=LENGTH/STEP+4,WAVE=430
const girth=q=>q<120?mix(41,55,ease(0,120,q)):q<430?55:mix(55,5,((q-430)/(LENGTH-430))**1.15)
//              speed  wave  float  head
const gaits={
 cruise:       [118,  56,  -14,   74],
 glide:        [ 84,   9,   -4,   30],
 roll:         [168,  84,  -22,   52],
 look:         [ 26,  16,  -12,  196],
 under:        [150,  10, -150, -210]
}
// The King stands over the middle of the canal. Anything worth watching
// happens in the reach behind him or in the open water at either side.
export const inView=(x,y)=>y>=556&&y<=742&&(y<584?x>120&&x<735:(x>66&&x<205)||(x>650&&x<788))
// A capsize wants more room round it: whole boat on the painting, clear of his crown.
const onStage=(x,y)=>y>=572&&y<=742&&((x>112&&x<300)||(x>568&&x<740))
// rear, lunge, hold, toss, swallow
const beats={boat:[1.5,1.98,5.1,5.7,7.2],bridge:[1.7,2.1,3.3,3.9,6]}
// A boat is chewed: he grips it, opens slowly, snaps, waits, and goes again.
// Each snap has a moment the timber gives. [time, value], eased in between.
const CRACK=[3.36,4.56]
const CHEW=[[1.98,.66],[2.14,.3],[2.4,.4],[2.84,.37],[3.14,.6],[3.24,.6],[3.35,.02],[3.66,.25],[4.02,.23],[4.32,.55],[4.44,.55],[4.55,-.02],[4.84,.17],[5.1,.17]]
const NOD=[[1.98,.4],[2.12,.5],[2.7,-.16],[3.2,-.32],[3.37,.12],[3.64,-.24],[3.98,-.13],[4.4,-.32],[4.57,.1],[4.84,-.24],[5.1,-.2]]
const keyed=(K,t)=>{let i=0;while(i<K.length-2&&t>K[i+1][0])i++;return mix(K[i][1],K[i+1][1],ease(K[i][0],K[i+1][0],t))}
// Where the hull splits, measured outward from the middle of the painting.
const SEAM=[[[16,-60],[6,-40],[20,-26],[8,-12],[22,0],[10,14],[18,28],[12,44]],[[-48,-60],[-56,-38],[-42,-24],[-54,-8],[-40,4],[-52,18],[-44,30],[-50,44]]]
const edge=u=>[[u,44],[u,-60]],back=q=>q.slice().reverse()
// What falls first, what stays, what falls next, what he swallows.
const PARTS=[[...SEAM[0],...edge(126)],[...SEAM[0],...edge(-126)],[...SEAM[0],...back(SEAM[1])],[...SEAM[1],...edge(-126)]]
const HEART=[[66,2],[-55,2],[-16,2],[-86,2]]
// He keeps to a reach where his neck can clear the parapet.
const ARCH=562,LEAP=620
// Everything the painting needs, blended between two steps.
const PLAIN=['t','X','D','h','lift','jaw','pitch','run','bulge','shut','grab','ax','ay','as','share','hop','slope','front','free','inset']

export class Serpent{
 constructor(r,{shore,onBridge}){
  Object.assign(this,{r,shore,onBridge,t:0,run:r.span(0,900),hunt:null,prey:null,bulge:-1,meals:0,crossings:0,sinceBridge:0,sinceCross:0})
  this.next=r.span(3,8)
  this.rings=[];this.wake=[];this.drops=[];this.bits=[];this.ringAt=0;this.items=[];this.v={};this.turn=0;this.nod=0
  this.pose(r()<.5?1:-1)
  this.gait='cruise';this.until=r.span(4,8);this.wander()
 }
 // Laid out along a slow bend, already under way. Also the reduced-motion pose.
 pose(side,out=212,lean=.12){
  const at=world(MID+side*out,596);this.X=at.X;this.D=at.D;this.a=side>0?lean:PI-lean;this.ha=this.a
  Object.assign(this,{speed:110,amp:56,float:-14,lift:74,jaw:0,pitch:0,leap:-1,shut:0,grab:0,ax:0,ay:0,as:.5,share:0,hop:0,slope:0,front:0,free:0,inset:0})
  const high=q=>this.float+this.amp*sin((this.run-q)/WAVE*TAU);this.h=high(0);this.mark=floor(this.run/STEP)*STEP;const part=this.run-this.mark
  this.trail=Array.from({length:POINTS},(_,i)=>{const q=i*STEP+part;return {X:at.X-side*q*.94,D:at.D+170*sin(q/330),h:high(q)}})
  this.now=this.keep({});this.was={...this.now}
 }
 keep(o){for(const k of PLAIN)o[k]=this[k];o.a=this.a;o.ha=this.ha;return o}
 // The pose at a moment between the last two steps.
 between(k){const {was,now}=this,o=this.at||={};for(const n of PLAIN)o[n]=mix(was[n],now[n],k);if(was.bulge<0||now.bulge<0)o.bulge=now.bulge;o.a=was.a+wrap(now.a-was.a)*k;o.ha=was.ha+wrap(now.ha-was.ha)*k;return o}
 // Critically damped: it starts gently, arrives gently and never overshoots.
 spring(k,to,w,dt){const j=this[k]-to,v=this.v[k]||0,y=v+w*j,e=exp(-w*dt);this[k]=to+(j+y*dt)*e;this.v[k]=(v-w*y*dt)*e}
 wander(){
  // Of a few inviting places, take one he can reach without doubling back.
  const {r}=this;let best=9;this.patience=r.span(12,18)
  for(let i=0;i<3;i++){let x,y;if(r()<.44){x=r.span(150,700);y=r.span(560,582)}else{x=r()<.5?r.span(84,168):r.span(690,772);y=r.span(606,712)}
   const q=world(x,y),far=hypot(q.X-this.X,q.D-this.D),turn=abs(wrap(atan2(q.D-this.D,q.X-this.X)-this.a))+(far<420?2:0)+r()*.8;if(turn<best){best=turn;this.goal=q}}
 }
 change(){
  const {r}=this,last=this.gait,pool=['cruise','cruise','roll','glide','look','under','leap'].filter(g=>g!==last||g==='cruise')
  let g=r.pick(pool)
  if(g==='leap'){const q=ground(this.X,this.D);if(q.y<590&&q.y>558&&inView(q.x,q.y)&&abs(sin(this.a))<.5&&this.open(1150,230)){this.leap=0;g='roll'}else g='cruise'}
  this.gait=g;this.until=g==='look'?r.span(3.4,5):g==='under'?r.span(3.5,5.5):r.span(6,12)
 }
 // Is the water ahead free of hulls?
 open(far,room){for(const h of this.hulls||[])if(!h.b.gone)for(let q=-120;q<=far;q+=60)if(clearance(h,this.X+cos(this.a)*q,this.D+sin(this.a)*q,0)<room)return false;return true}
 // ---- Looking for something to do ----------------------------------------------------
 // A meal is picked from whatever is really passing, never a reserved victim.
 candidates(kind,scene){
  if(kind!=='bridge')return scene.boats.filter(b=>{
   if(b.gone||b.tip||b.late||b.u<=0||(kind==='cross'&&b.tipped))return false
   for(let k=kind==='cross'?3:1;k<=20;k++){const u=b.u+k/b.time;if(u>(kind==='cross'?.86:.96))return false;const q=scene.place({...b,u});if((kind==='cross'?onStage:inView)(q.x,q.y))return true}
   return false})
  return scene.walkers.filter(m=>{const x=m.x+m.dir*m.pace*(m.pause?0:5);return m.x>318&&m.x<552&&x>306&&x<564})
 }
 begin(kind,scene){
  if(this.hunt||this.leap>=0)return false
  const list=this.candidates(kind,scene);if(!list.length)return false
  // Prefer a crossing we can reach while it is still visible beside the King.
  let target=this.r.pick(list)
  if(kind!=='bridge'&&list.length>1){
   let best=Infinity
   for(const b of list){
    const q=scene.place({...b,u:b.u+6/b.time}),at=world(q.x,max(552,q.y))
    const score=hypot(at.X-this.X,at.D-this.D)+this.r.span(0,450)+((kind==='cross'?onStage:inView)(q.x,q.y)?0:1100)
    if(score<best){target=b;best=score}
   }
  }
  this.hunt={kind,target,stage:'stalk',t:0}
  return true
 }
 plan(scene){
  const bridge=this.sinceBridge>=3&&this.r()<.38,cross=!bridge&&this.sinceCross>=1&&this.r()<.6
  if((bridge&&this.begin('bridge',scene))||(cross&&this.begin('cross',scene))||this.begin('boat',scene))this.next=this.r.span(8,13)
  else this.next=2
 }
 release(){const m=this.hunt?.target;if(m&&this.hunt.kind==='bridge')m.wary=false;this.hunt=null;this.gait='cruise';this.until=this.r.span(5,9);this.wander()}
 // The boat must still be in clear water when the jaws arrive.
 bites(b,scene){const u=b.u+(beats.boat[1]+.1)/b.time,q=scene.place({...b,u});return u<.98&&inView(q.x,q.y)&&this.clear(scene,world(q.x,q.y),b)}
 // No other hull may drift through the place of a bite before it is over.
 clear(scene,at,b){return scene.boats.every(o=>{if(o===b||o.gone)return true;for(let t=0;t<=8;t+=1){const q=scene.place({...o,u:o.u+t/o.time});if(q.y<530)continue;const h=hullOf(q,o);if(clearance(h,at.X,at.D,0)<200||clearance(h,this.X,this.D,0)<220||clearance(h,this.X+(at.X<this.X?-250:250),this.D,0)<220)return false}return true})}
 // Room to come up on the far side of a crossing.
 beyond(){const q=ground(this.X+cos(this.a)*400,this.D+sin(this.a)*400);return q.x>40&&q.x<812&&q.y>550&&q.y<780}
 // Where the bite lands, on the painting.
 aim(scene){
  const {kind,target:b}=this.hunt
  if(kind==='bridge')return {x:b.x,y:this.onBridge(b.x)-b.h*.55,s:DEPTH/world(b.x,ARCH).D}
  const q=scene.place(b);return {x:q.x,y:q.y-30*q.s,s:q.s,ground:q.y,f:q.f}
 }
 // A heading seen from the side, turned v toward us.
 side(x,v){return x<0?PI+v:-v}

 // ---- One step ----------------------------------------------------------------------
 live(dt,scene){
  Object.assign(this.was,this.now);this.t+=dt;this.hulls=scene.hulls()
  if(!this.hunt){if((this.next-=dt)<=0)this.plan(scene);if((this.until-=dt)<=0)this.change()}
  let [speed,amp,float,lift]=gaits[this.gait],goal=this.goal,jaw=0,pitch=0,look=this.a,quick=2.8,shut=0
  this.grab=0;this.front=0;this.inset=0
  const h=this.hunt
  if(!h&&this.gait==='look')look=this.side(cos(this.ha),.86)
  if(h){
   h.t+=dt;const at=this.aim(scene),hull=this.hulls.find(o=>o.b===h.target)
   if(h.stage==='stalk'){
    // Only the dorsal fins show. The rest of him is a shadow.
    [speed,amp,float,lift]=[225,8,-82,h.kind==='cross'?-92:-130]
    const side=h.side||=ground(this.X,this.D).x<at.x?-1:1
    if(h.kind!=='bridge'){const q=scene.place({...h.target,u:min(.99,h.target.u+1.5/h.target.time)});goal=world(q.x,clamp(q.y,560,742))}
    else goal=world(at.x+side*30,ARCH)
    const gone=h.kind!=='bridge'?!scene.boats.includes(h.target)||h.target.gone||h.target.tip||h.target.u>.95:!scene.walkers.includes(h.target)||at.x<296||at.x>574
    const far=hypot(goal.X-this.X,goal.D-this.D),turn=abs(wrap(atan2(goal.D-this.D,goal.X-this.X)-this.a))
    if(gone||h.t>16){this.release();this.next=min(this.next,this.r.span(1,3))}
    else if(h.kind==='bridge'){speed=min(speed,max(40,far*.9));if(far<130&&this.clear(scene,goal)){h.stage='strike';h.t=0;h.side=ground(this.X,this.D).x<at.x?-1:1;h.target.wary=true}}
    else if(hull){
     const gap=clearance(hull,this.X+cos(this.a)*150,this.D+sin(this.a)*150,62)
     if(h.kind==='boat'){
      // Too close to rear up without touching: slip beneath and come round again.
      if(gap<16)h.past=2.4
      if((h.past=(h.past||0)-dt)>0)goal={X:this.X+cos(this.a)*600,D:this.D+sin(this.a)*600}
      else{speed=min(speed,max(70,(gap-30)*1.3+60));if(far<500&&gap>42&&gap<190&&turn<.95&&inView(at.x,at.ground)&&this.bites(h.target,scene)){h.stage='strike';h.t=0;h.side=ground(this.X,this.D).x<at.x?-1:1}}
     }else if(gap<50&&turn<1&&onStage(at.x,at.ground)&&this.beyond()&&this.clear(scene,hull,h.target)){
      // A deliberate crossing. The water he pushes ahead of him arrives first.
      h.stage='cross';h.t=0;h.way=this.a;h.dir=sign(cos(this.a))||1;scene.upset(h.target,h.dir)}
     else if(gap<30)h.past=2.4,goal={X:this.X+cos(this.a)*600,D:this.D+sin(this.a)*600}
    }
   }else if(h.stage==='cross'){
    // Straight on beneath the keel, then up on the far side to see what he did.
    const out=h.t>2.5;speed=out?88:205;amp=out?22:8;float=out?-20:-78;lift=out?178:-130;quick=out?3:4
    goal=h.t<1.5?{X:this.X+cos(h.way)*500,D:this.D+sin(h.way)*500}:world(MID,612)
    if(out&&hull)look=this.a+clamp(wrap(atan2(hull.D-this.D,hull.X-this.X)-this.a),-.75,.75)*bell(3,3.8,5,6,h.t)
    if(h.t>6.4){this.sinceCross=0;this.sinceBridge++;this.release()}
   }else{
    const [rear,lunge,hold,toss,end]=beats[h.kind],t=h.t,tall=h.kind==='bridge'
    speed=t<lunge?22:t>end-1.2?90:12;amp=30;float=-34;quick=mix(3,7,ease(0,.9,t))
    // Side on, turned a little our way, so the jaws read.
    if(!h.base){h.look=this.side(at.x-ground(this.X,this.D).x,clamp(at.ground?(this.D-world(at.x,at.ground).D)/420:0,-.12,tall?.2:.68))}
    look=h.look
    const s=DEPTH/this.D,reach=tall?(ground(this.X,this.D).y-(h.rest??=this.onBridge(at.x)-34))/s:236
    lift=t<hold+.3?reach:mix(reach,64,ease(toss+.5,end-.3,t))
    jaw=t<rear?.34*ease(rear*.25,rear,t):t<lunge?mix(.34,.66,ease(rear,rear+.26,t)):t<hold?mix(.66,.4,ease(lunge,lunge+.3,t)):mix(tall?.4:.17,.78,ease(hold,hold+.25,t))*(1-ease(toss-.16,toss+.02,t))
    if(!tall&&t>=lunge&&t<hold){jaw=keyed(CHEW,t);lift-=22*bell(CRACK[0]-.1,CRACK[0]+.06,CRACK[0]+.1,CRACK[0]+.6,t)+22*bell(CRACK[1]-.1,CRACK[1]+.06,CRACK[1]+.1,CRACK[1]+.6,t)}
    pitch=!tall&&t>=lunge&&t<hold?keyed(NOD,t):t<rear?-.24*ease(0,rear,t):t<lunge?mix(-.24,tall?-.05:.4,ease(rear,lunge,t)):t<hold?mix(tall?-.05:.4,-.2,ease(lunge,lunge+.7,t)):-.95*ease(hold,hold+.45,t)*(1-ease(toss+.25,toss+1.1,t))-.2*(1-ease(hold,hold+.45,t))
    this.inset=tall?0:bell(lunge,lunge+.8,hold,toss+1.1,t)
    this.grab=t<rear?0:t<lunge?ease(rear,lunge,t):1-ease(lunge+.03,lunge+.85,t)
    if(t<lunge+dt)h.at=at;this.ax=h.at.x;this.ay=h.at.y;this.as=h.at.s;this.share=tall?0:.5
    if(this.was.grab===0){this.was.ax=this.ax;this.was.ay=this.ay;this.was.as=this.as;this.was.share=this.share}
    this.front=max(0,(h.at.ground||0)-ground(this.X,this.D).y)+3
    if(t>=lunge&&!h.base){h.base=true;this.take(scene,at)}
    if(this.prey?.parts)this.chew(t-dt)
    if(this.prey&&t>=toss){this.prey=null;this.bulge=0;this.meals++}
    shut=bell(toss+.3,toss+.55,end-.6,end-.3,t)
    if(t>=end){if(tall)this.sinceBridge=0;else{this.sinceBridge++;this.sinceCross++}this.release()}
   }
  }
  if(this.bits.length)this.settle()
  if(this.bulge>=0){this.bulge+=dt*(h?250:300);if(this.bulge>880)this.bulge=-1}

  // ---- Steering. A sideways weave makes the coils, and the quays turn him back.
  const strike=h?.stage==='strike',here=ground(this.X+cos(this.a)*150,this.D+sin(this.a)*150)
  let want=atan2(goal.D-this.D,goal.X-this.X)
  if(!h&&((this.patience-=dt)<0||hypot(goal.X-this.X,goal.D-this.D)<190))this.wander()
  const out=here.y<this.shore(here.x)+20||here.y<553||here.x<44||here.x>808||here.y>738
  if(out){const c=world(MID,618);want=atan2(c.D-this.D,c.X-this.X);if(!h&&hypot(goal.X-this.X,goal.D-this.D)<420)this.wander()}
  else if(strike)want=this.ha
  else want+=.42*sin(this.run/165)*(h?.3:1)
  // Hulls are solid. He reads the water ahead and bends round them.
  if(!strike&&!out)for(const o of this.hulls){if(o.b.gone||(h&&o.b===h.target))continue
   let near=1e3,left=1e3,right=1e3;for(const q of [130,270,410]){near=min(near,clearance(o,this.X+cos(this.a)*q,this.D+sin(this.a)*q,60)+q*.12);left=min(left,clearance(o,this.X+cos(this.a+.5)*q,this.D+sin(this.a+.5)*q,60));right=min(right,clearance(o,this.X+cos(this.a-.5)*q,this.D+sin(this.a-.5)*q,60))}
   const press=ease(260,55,near)*(h?.75:1);if(press>0)want=this.a+mix(wrap(want-this.a),left>right?1.1:-1.1,press)}
  this.spring('speed',speed,strike?5:2.2,dt)
  const rate=strike?.8:this.speed/(h?150:160)+.12
  this.turn+=(clamp(wrap(want-this.a)*1.8,-rate,rate)-this.turn)*(1-exp(-dt*4.5));this.a=wrap(this.a+this.turn*dt)
  {const k=strike?2.8:2.2;this.nod+=(clamp(wrap(look-this.ha)*3.6,-k,k)-this.nod)*(1-exp(-dt*8));this.ha=wrap(this.ha+this.nod*dt)}
  this.spring('amp',amp,2.6,dt);this.spring('float',float,float<-100?3.4:2.7,dt);this.spring('lift',lift,quick,dt)
  this.spring('jaw',jaw,24,dt);this.spring('pitch',pitch,15,dt);this.spring('shut',shut,14,dt)
  const go=this.speed*dt,x0=this.X,d0=this.D,h0=this.h,run0=this.run
  this.run+=go;this.X+=cos(this.a)*go;this.D+=sin(this.a)*go
  let rise=this.float+this.amp*sin(this.run/WAVE*TAU);this.hop=0;this.slope=0
  if(this.leap>=0){if(!this.leap)this.splash(12,.8);this.leap+=go;const k=this.leap/LEAP
   if(k>=1){this.leap=-1;this.splash(16,1)}else{const full=bell(0,.16,.84,1,k);this.hop=sin(PI*k)**2*.35+sin(PI*k)*.65*full;rise=mix(rise,mix(-60,175,this.hop),full);this.slope=-cos(PI*k)*.62*full}}
  this.h=rise
  // The body goes exactly where the neck went, humps and all.
  while(this.mark+STEP<=this.run){this.mark+=STEP;const k=go?(this.mark-run0)/go:1,X=mix(x0,this.X,k),D=mix(d0,this.D,k);this.trail.pop();this.trail.unshift({X,D,h:mix(h0,rise,k)})
   if(this.float>-80&&(this.n=(this.n||0)+1)%2===0){this.wake.unshift({X,D,nx:-sin(this.a),nD:cos(this.a),t:this.t,k:clamp(this.speed/150,.3,1.2)});this.wake.length=min(this.wake.length,26)}}
  while(this.wake.length&&this.t-this.wake.at(-1).t>6)this.wake.pop()
  if((this.ringAt-=dt)<=0){this.ringAt=.62;this.ripple()}
  this.rings=this.rings.filter(o=>this.t-o.t<o.n)
  this.drops=this.drops.filter(o=>{const q=this.t-o.t;return q<2.4&&(q<.05||o.y+o.vy*q+o.g*q*q/2<o.w||o.vy+o.g*q<0)})
  const wet=this.lift+this.hop*170>-40;if(wet!==this.wet){if(this.wet!=null)this.splash(wet?9:6,.55);this.wet=wet}
  this.spring('free',strike?1:0,9,dt);this.keep(this.now);this.touchHulls(scene)
 }
 // The last word on contact. Anything of his that shows above the surface and
 // meets a hull, however fast either moved, tips that boat once and only once.
 touchHulls(scene){
  // Test the physical path before the painted coils dip beneath a keel.
  const now=this.rounds(this.now,[]),was=this.felt;this.felt={now,hulls:this.hulls}
  for(const o of this.hulls){const p=was?.hulls.find(q=>q.b===o.b)||o;if(o.on<=0||o.b.gone||o.b.tip||o.b.tipped||(this.hunt?.stage==='strike'&&this.hunt.target===o.b))continue
   for(let i=0;i<now.length;i++){const b=now[i],a=was?.now[i]||b;const top=max(a.top,b.top)-DRAFT
    if(top<=0)continue
    // At the keel a submerged coil presents only a chord of its full width.
    const r=top>=b.r?b.r:sqrt(top*(2*b.r-top))
    if(!sweep(p,o,a,b,r))continue
    scene.upset(o.b,sign(o.X-b.X)||1);break}}
 }
 // His own solid shape: skull, snout, neck, then the whole length of the body.
 rounds(P,hulls,out=[]){
  out.length=0;const G=this.stance(P,hulls),{H3}=G
  for(const [k,r] of [[118,34],[48,52]])out.push({part:'head',X:H3.X+cos(P.ha)*k,D:H3.D+sin(P.ha)*k,r,top:H3.h+r*.7})
  for(const k of [.25,.55,.85]){const q=this.curve(G,k);out.push({part:'neck',X:q.X,D:q.D,r:38,top:q.h+38})}
  for(let q=STEP;q<LENGTH;q+=STEP*2){const o=this.onPath(P,q),r=girth(q);out.push({part:q>700?'tail':'body',X:o.X,D:o.D,r,top:this.yieldTo(hulls,o.X,o.D,o.h,r).h+r})}
  return out
 }
 // Let the swell lift the boat before slipping under it. Fade this offset
 // back out as the wreck sinks or the hull rights itself.
 yieldTo(hulls,X,D,h,r,free=0){
  let fold=1
  for(const o of hulls||[]){
   const tip=o.b.tip
   if(!tip)continue
   const gap=clearance(o,X,D,r)
   if(gap>=185)continue
   const k=o.on*(1-free)*bell(0,.9,4,7,tip.t)*ease(185,0,gap)
   h=mix(h,smin(h,-42-r,34),k);fold*=1-k
  }
  return {h,fold}
 }
 onPath(P,q){
  // Catmull-Rom through the marks he left, so the back has no corners.
  const f=(this.mark-(P.run-q))/STEP,i=clamp(floor(f),0,this.trail.length-2),t=f-i,T=this.trail,a=T[max(0,i-1)],b=T[i],c=T[i+1],d=T[min(T.length-1,i+2)]
  const w=k=>.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(3*b[k]-a[k]-3*c[k]+d[k])*t*t*t)
  return {X:w('X'),D:w('D'),h:w('h')}
 }
 // Rings start wherever a coil enters or leaves the surface.
 ripple(){
  for(let i=1;i<this.trail.length-7;i++){const a=this.trail[i-1],b=this.trail[i],ra=girth(i*STEP)*.8,ha=this.yieldTo(this.hulls,a.X,a.D,a.h,ra).h,hb=this.yieldTo(this.hulls,b.X,b.D,b.h,ra).h;if((ha+ra>0)!==(hb+ra>0)){const q=ground(b.X,b.D);this.rings.push({x:q.x,y:q.y,s:q.s*.8,t:this.t,n:2.6,o:this.r()*6})}}
  if(this.lift>-60&&this.hop<.1){const q=ground(this.X+cos(this.a)*40,this.D+sin(this.a)*40);this.rings.push({x:q.x,y:q.y,s:q.s*1.15,t:this.t,n:3,o:this.r()*6})}
  if(this.rings.length>24)this.rings.splice(0,this.rings.length-24)
 }
 splash(n,k,at=ground(this.X+cos(this.a)*120,this.D+sin(this.a)*120),wide=60){
  const {r}=this,{x,y,s}=at;for(let i=0;i<n&&this.drops.length<60;i++)this.drops.push({x:x+r.span(-wide,wide)*s,y:y-2,w:y+r.span(0,16)*s,vx:r.span(-110,110)*s*k,vy:-r.span(160,430)*s*k,g:620*s,r:r.span(2,5.4)*s,t:this.t})
  for(let i=0;i<2;i++)this.rings.push({x,y,s:s*(1.5+i*.7)*k,t:this.t+i*.2,n:3.2,o:r()*6})
 }
 take(scene,at){
  const {kind,target:b}=this.hunt
  if(kind==='boat'){scene.prepareBoat(b);const side=this.head().facing*at.f;this.prey={kind,b,s:at.s,f:at.f,...scene.sway(b),side,w:at.ground,cut:[],drip:0,parts:this.split(b,side,scene)};scene.takeBoat(b);this.splash(20,1,{x:at.x,y:at.ground,s:at.s})}
  else{this.prey={kind,m:b,s:1,f:b.dir,bob:0,roll:0};scene.takeWalker(b)}
 }

 // The painted boat itself, torn along two ragged seams with raw timber showing.
 split(b,side,scene){
  const whole=b.tinted||b.tint;if(!whole)return [];const raw=[226,176,112].map((v,i)=>round(mix(v,scene.ink[i],.5*scene.w.night))).join()
  return PARTS.map((q,n)=>{const im=document.createElement('canvas');im.width=500;im.height=200;const c=im.getContext('2d');c.scale(2,2);c.translate(125,58)
   c.save();c.beginPath();q.forEach(([u,y],i)=>i?c.lineTo(u*side,y):c.moveTo(u*side,y));c.closePath();c.clip();c.drawImage(whole,-125,-58,250,100);c.restore()
   c.globalCompositeOperation='source-atop';c.strokeStyle=`rgb(${raw})`;c.lineWidth=5;c.lineJoin='round';for(const seam of n===1?[SEAM[0]]:n===3?[SEAM[1]]:n?SEAM:[SEAM[0]]){c.beginPath();seam.forEach(([u,y],i)=>i?c.lineTo(u*side,y):c.moveTo(u*side,y));c.stroke()}
   return im})
 }
 // Where the jaws have the boat at a moment: its middle, size and angle.
 grip(G,t){
  const o=this.prey,[,lunge,hold,toss]=beats.boat,into=ease(hold+.12,toss-.02,t),lifted=ease(lunge,lunge+.65,t),grind=ease(lunge,lunge+.3,t)*(1-into)
  const out=mix(60,80,ease(4.05,4.42,t)),reach=(into*92-out*lifted*(1-into))*G.s,k=mix(mix(o.s,G.s*.8,lifted),G.s*.22,into)
  // Dead weight: the free end sags between bites and is jolted by each one.
  const sag=.1*lifted*ease(2.6,3.2,t)*(1-into),jolt=CRACK.reduce((v,at)=>v+(t>at-.05?.2*sin((t-at+.05)*17)*exp(-(t-at+.05)*5):0),0)
  const lean=o.roll*(1-lifted)+sin(G.P.t*7)*.03*grind+o.side*(-.34*lifted+sag+jolt+into*.8),px=HEART[3][0]*o.side*into
  return {x:G.mouth[0]-G.facing*cos(G.pitch)*reach,y:G.mouth[1]-sin(G.pitch)*reach+o.bob*(1-lifted),k,f:o.f,lean,px}
 }
 // The timber gives at the end of a snap. What breaks off starts from exactly
 // where it was being held, so nothing is ever swapped or lost.
 chew(t){
  const o=this.prey,P=this.now,{r}=this,n=o.cut.length;if(t<beats.boat[1])return
  if(P.t>o.drip&&t<4.4){const G=this.head(P),g=this.grip(G,t);o.drip=P.t+.05+.05*(t-1.9);this.drops.push({x:g.x+r.span(-70,70)*g.k,y:g.y+22*g.k,w:max(G.water,o.w)+r.span(0,12)*g.k,vx:r.span(-8,8),vy:0,g:620*g.k,r:r.span(1.6,3.6)*g.k,t:P.t})}
  if(n>=CRACK.length||t<CRACK[n]||!o.parts.length)return
  const G=this.head(P),g=this.grip(G,t),way=o.side*g.f;o.cut.push(P.t)
  this.loose(g,o.parts[n*2],HEART[n*2],null,P.t,max(G.water+P.front,o.w)+(n?16:8)*g.k,way*(n?r.span(4,16):r.span(18,34)),n?15:-60,way*(n?-1.5:2.1),r.span(3.4,4.6)+n)
  for(let i=0;i<5;i++){const u=SEAM[n][3][0]+r.span(-26,26);this.loose(g,o.parts[n*2],[u,r.span(4,20)],[r.span(12,24),r.span(5,9)],P.t,max(G.water+P.front,o.w)+r.span(-4,26)*g.k,way*r.span(-50,130),-r.span(120,260),r.span(-7,7),r.span(1.6,4))}
 }
 // Set one piece falling. Its whole flight is a function of time from here.
 loose(g,im,[u,y],crop,t,w,vx,vy,spin,stay){
  const {side}=this.prey,lx=u*side-g.px,X=(lx*cos(g.lean)-y*sin(g.lean))*g.k*g.f,Y=(lx*sin(g.lean)+y*cos(g.lean))*g.k,s=g.k,y0=g.y+Y,fall=900*s,v=vy*s
  w=clamp(w,560,752);const land=max(.05,(-v+sqrt(max(0,v*v+2*fall*(w-y0))))/fall),a=g.lean+spin*g.f*land,flat=PI*round(a/PI)+(crop?.1:.2)*(this.r()<.5?-1:1)
  this.bits.push({im,u:u*side,v:y,crop,f:g.f,k:g.k,x:g.x+X,y:y0,vx:vx*s,vy:v,g:fall,w,land,a:g.lean,spin:spin*g.f,flat,stay,deep:(crop?16:78)*s,t,wet:false,ring:0,down:false,o:this.r()*6})
 }
 // Where a loose piece is, q seconds after it broke away.
 adrift(o,q){
  if(q<=o.land)return {x:o.x+o.vx*q,y:o.y+o.vy*q+o.g*q*q/2,a:o.a+o.spin*q,sink:0}
  // It plunges, is thrown back up, rocks itself level, then fills and goes down.
  const e=q-o.land,hit=o.vy+o.g*o.land,x=o.x+o.vx*o.land,j=o.a+o.spin*o.land-o.flat,sink=ease(o.stay,o.stay+3,e),plunge=min(hit*.3,150*o.k)*sin(4.4*e)*exp(-1.7*e)/4.4
  return {x:x+o.vx*.5*(1-exp(-1.4*e))+3*o.k*sin(e*.8),y:o.w-(o.crop?2:9)*o.k+plunge+2*o.k*sin(e*2+o.o)*(1-exp(-e))+o.deep*1.35*sink,a:o.flat+(j+(o.spin+2.6*j)*e)*exp(-2.6*e)+.05*sin(e*1.7+o.o)*(1-exp(-e))+.75*sink*(o.flat%PI<0?-1:1)*(o.crop?.3:1),sink}
 }
 // Splashes and rings belong to the steps. The pieces themselves do not.
 settle(){
  for(const o of this.bits){const q=this.t-o.t,e=q-o.land;if(e<0)continue
   const {x}=this.adrift(o,q),big=!o.crop;if(!o.wet){o.wet=true;o.ring=this.t+.9;if(big)this.splash(13,.75,{x,y:o.w,s:o.k*1.2},44);else this.rings.push({x,y:o.w,s:o.k*.45,t:this.t,n:1.8,o:o.o})}
   else if(big&&this.t>o.ring&&e<o.stay+2.6){o.ring=this.t+1.3;this.rings.push({x,y:o.w,s:o.k*.85,t:this.t,n:2.6,o:o.o+e})}
   if(big&&!o.down&&e>o.stay+2){o.down=true;this.splash(4,.35,{x,y:o.w,s:o.k*.8},20)}}
  this.bits=this.bits.filter(o=>this.t-o.t<o.land+o.stay+3.1)
 }
 // A loose piece, cut by the water once it has landed.
 flotsam(c,o){
  const q=this.t0-o.t,at=this.adrift(o,q),wet=ease(0,.12,q-o.land),{k}=o
  c.save();if(q>o.land){c.beginPath();c.rect(at.x-200*k,o.w-400*k,400*k,400*k+3*k);c.clip()}
  c.translate(at.x,at.y);c.scale(o.f*k,k);c.rotate(at.a)
  if(o.crop){const [w,h]=o.crop;c.drawImage(o.im,clamp((o.u+125-w/2)*2,0,500-w*2),clamp((o.v+58-h/2)*2,0,200-h*2),w*2,h*2,-w/2,-h/2,w,h)}else c.drawImage(o.im,-125-o.u,-58-o.v,250,100)
  c.restore()
  if(wet>0){const wide=(o.crop?10:46)*k*(1-ease(.55,1,at.sink));c.globalAlpha=.6*wet*(1-ease(.7,1,at.sink));c.fillStyle=this.foam;c.beginPath();for(const n of o.crop?[0]:[-1,0,1])this.touch(c,at.x+n*wide*.7+2*k*sin(this.t0*2.3+n*2+o.o),o.w+(2+abs(n))*k,wide*.62,(o.crop?1.6:3)*k,n*.3*k);c.fill();c.globalAlpha=1}
 }

 // ---- Where the head and neck are -----------------------------------------------------
 stance(P,hulls){
  const s=DEPTH/P.D,ha=P.ha,tall=clamp((P.lift-110)/260),fw=mix(168,54,tall*tall*(3-2*tall)),facing=cos(ha)<0?-1:1,yaw=Math.asin(clamp(-sin(ha),-1,1)),cv=abs(cos(ha))
  let X=P.X+cos(ha)*fw,D=P.D+sin(ha)*fw,hh=P.lift+sin(P.t*1.5)*5+4*sin(P.t*.83)+P.hop*175
  hh=this.yieldTo(hulls,X+cos(ha)*70,D+sin(ha)*70,hh,52,P.free).h
  const pitch=(P.pitch+P.slope+sin(P.t*1.1)*.03)*cv,M=cast(yaw,.52,-.05-.22*P.jaw,0),N=cast(yaw,...NECK),mx=(M[0]-N[0])*SIZE,my=(M[1]-N[1])*SIZE,cp=cos(pitch),sp=sin(pitch)
  const ox=facing*(mx*cp-my*sp),oy=mx*sp+my*cp,f=ground(X,D);let k=f.s,x=f.x,y=f.y-hh*k
  // Draw the jaws inboard as the boat lifts. The neck follows the same pose
  // for collisions and paint. Once timber separates its flight stays ballistic.
  if(P.inset>0){
   const mouth=x+ox*k,room=52+154*k
   x+=P.inset*(-smin(-smin(mouth,852-room,28),-room,28)-mouth)
  }
  if(P.grab>0){const ks=mix(k,P.as,P.share);x=mix(x,P.ax-ox*ks,P.grab);y=mix(y,P.ay-oy*ks,P.grab);k=mix(k,ks,P.grab)}
  const H3={X:(x-MID)/f.s,D,h:(f.y-y)/f.s},b=this.yieldTo(hulls,P.X,P.D,P.h,41).h
  return {P,hulls,x,y,s:k,facing,yaw,cv,pitch,N,mouth:[x+ox*k,y+oy*k],g:ground(P.X,P.D),f,H3,base:b,up:max(0,H3.h-b),water:max(ground(P.X,P.D).y,f.y)}
 }
 head(P=this.now){return this.stance(P,this.hulls)}
 // A swan's neck: up out of the water, then level into the skull.
 curve({P,H3,base,up,hulls},k){
  const l=1-k,a=l*l*l,b=3*l*l*k,e=3*l*k*k,d=k*k*k,ca=cos(P.a),sa=sin(P.a),ch=cos(P.ha),sh=sin(P.ha),back=62+up*.12,cp=cos(P.pitch)
  const p1=[P.X+ca*70,P.D+sa*70,base+up*.42],p2=[H3.X-ch*cp*back,H3.D-sh*cp*back,H3.h+sin(P.pitch)*90-min(up*.18,26)],p3=[H3.X-ch*10,H3.D-sh*10,H3.h]
  const X=a*P.X+b*p1[0]+e*p2[0]+d*p3[0],D=a*P.D+b*p1[1]+e*p2[1]+d*p3[1];return {X,D,h:this.yieldTo(hulls,X,D,a*base+b*p1[2]+e*p2[2]+d*p3[2],40,P.free).h}
 }

 // ---- Paint ----------------------------------------------------------------------------
 // Bring his colours to this hour, a strip at a time so no one frame pays for it.
 dye(scene,all){
  const {w,p}=scene,shade=.5*w.night+.2*(w.dusk+w.dawn)+.03*w.day,im=p.serpent
  if(!this.art||(!this.vat&&abs(this.shade-shade)>.012)){this.shade=shade;this.vat=[[0,CELL],[CELL,CELL],[CELL*2,CELL],[JAWY,JAWH*3],[RINGY,RING]];this.ink=scene.ink
   const lit=q=>`rgb(${q.map((v,i)=>round(mix(v,scene.ink[i],shade))).join()})`;this.fin=[lit([138,58,40]),lit([205,98,52]),lit([246,184,108])];this.lid=[lit([40,104,108]),lit([30,82,90])]
   this.skin=[[196,153,90],[249,201,123],[22,60,70],[25,83,88],[35,107,106],[54,130,119],[97,157,133],[155,188,142]].map(lit)
   if(!this.art){this.art=document.createElement('canvas');this.art.width=im.width;this.art.height=im.height;this.skull=document.createElement('canvas');this.chin=document.createElement('canvas');for(const c of [this.skull,this.chin])c.width=c.height=CELL;all=true}}
  if(!this.vat)return
  const x=this.art.getContext('2d');while(this.vat?.length){const [y,h]=this.vat.shift(),W=im.width;x.globalCompositeOperation='source-over';x.globalAlpha=1;x.clearRect(0,y,W,h);x.drawImage(im,0,y,W,h,0,y,W,h);x.globalCompositeOperation='source-atop';x.fillStyle=`rgba(${this.ink.map(round).join()},${this.shade})`;x.fillRect(0,y,W,h);if(!all)break}
  if(!this.vat.length)this.vat=null;this.seen=null
 }
 // Two neighbouring views, each turned to this very angle, then blended.
 face(yaw,open){
  const key=yaw.toFixed(4)+open.toFixed(4);if(key===this.seen)return;this.seen=key
  const v=clamp(yaw/VIEW+16,0,32),i=min(31,floor(v)),k=ease(.1,.9,v-i),s=this.skull.getContext('2d'),j=this.chin.getContext('2d')
  for(const c of [s,j]){c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='source-over';c.globalAlpha=1;c.clearRect(0,0,CELL,CELL);c.globalCompositeOperation='lighter'}
  for(const [n,a] of [[i,1-k],[i+1,k]]){if(a<.004)continue;const y=(n-16)*VIEW,F=turned(SKULLS[n],y,yaw),L=turned(JAWS[n],y,yaw),o=cast(y,...HINGE),m=gape(y,open),J=cast(y,.42,-.17,0),l=n%COLS,r=floor(n/COLS)
   s.globalAlpha=a;s.setTransform(F[0],F[1],F[2],F[3],F[4]*CELL,F[5]*CELL);s.drawImage(this.art,l*CELL,r*CELL,CELL,CELL,0,0,CELL,CELL)
   j.globalAlpha=a;j.setTransform(L[0],L[1],L[2],L[3],L[4]*CELL,L[5]*CELL);j.transform(m[0],m[1],m[2],m[3],(o[0]-m[0]*o[0]-m[2]*o[1])*CELL,(o[1]-m[1]*o[0]-m[3]*o[1])*CELL);j.drawImage(this.art,l*JAWW,JAWY+r*JAWH,JAWW,JAWH,round(J[0]*CELL)-JAWW/2,round(J[1]*CELL)-JAWH/2,JAWW,JAWH)}
 }
 // Everything that lies in the water itself, under every boat.
 under(c,scene,touch,k=1){
  this.dye(scene);const P=scene.lively?this.between(k):this.now,t=P.t,foam=scene.dash,rgb=(q,a)=>`rgba(${q.map(round).join()},${a})`
  const hulls=this.afloat=scene.lively?scene.hulls(k):[],G=this.G=this.stance(P,hulls),items=this.items;items.length=0
  for(let i=LENGTH/STEP;i>0;i--){const q=i*STEP,o=this.onPath(P,q),s=DEPTH/o.D,{h,fold}=this.yieldTo(hulls,o.X,o.D,o.h,girth(q))
   const r=girth(q)*(1+(P.bulge>=0?.42*exp(-(((q+190-P.bulge)/62)**2)):0));items.push({x:MID+o.X*s,y:HORIZON+(RISE-h)*s,w:HORIZON+RISE*s,s,r:r*s,i,q,fold})}
  this.t0=t;this.spots=items.slice().reverse()
  // Submerged coils read as a soft shadow that fades with depth.
  c.fillStyle=rgb(scene.ink,1)
  for(const [hi,a,wide] of [[44,.10,1.25],[80,.10,.95],[150,.09,.6]]){c.globalAlpha=a;c.beginPath();let some=false;for(const o of items){const deep=(o.y-o.r-o.w)/o.s,z=ease(-26,2,deep)*ease(hi,hi-34,deep);if(z<.03||o.w<this.shore(o.x)+6)continue;some=true;const e=o.r*wide*z;c.moveTo(o.x+e,o.w+deep*.18*o.s);c.ellipse(o.x,o.w+deep*.18*o.s,e,o.r*.4*wide*z,0,0,TAU)}if(some)c.fill()}
  // Broken reflections, pulled about by the same swell as the boats'.
  c.globalAlpha=.24;c.beginPath();for(const o of items){const up=o.w-(o.y-o.r),z=ease(1,12,up/o.s);if(z<.03||o.i%2)continue;for(const k of [.35,.8]){const y=o.w+up*k*.8+3*o.s;touch(c,o.x+sin(t*2.1-y*.09)*7*o.s*(1+k),y,o.r*(1.15-k*.4)*z,3.6*o.s*z,0)}}
  {const s=G.s,z=ease(10,50,(G.water-G.y)/s),tall=(G.water-G.y+40*s)*.72;if(z>.02)for(let k=0;k<11;k++){const u=k/10,y=G.water+5*s+u*tall;touch(c,mix(G.g.x,G.x+cos(P.ha)*46*s,u*u)+sin(t*2.1-k*.8)*(3+7*u)*s,y,mix(40,34+40*ease(.45,.8,u),u)*s*z,6.2*s*(1-.35*u)*z,0)}}
  c.fill()
  // The wake opens behind him and forgets.
  c.fillStyle=rgb(foam,1);for(let band=0;band<12;band++){c.globalAlpha=.5*(1-(band+.5)/12)**1.2;c.beginPath();let some=false;for(const o of this.wake){const old=t-o.t;if(old<0||floor(old*2)!==band)continue;const z=ease(0,.3,old);for(const side of [-1,1]){const off=side*(34+old*25),q=ground(o.X+o.nx*off,o.D+o.nD*off);if(q.y<this.shore(q.x)+10)continue;some=true;touch(c,q.x,q.y+2*sin(t*2-old),(17+old*5)*q.s*o.k*z,((2.6-old*.25)*q.s+.35)*z,side*.7)}}if(some)c.fill()}
  c.strokeStyle=rgb(foam,1);c.lineCap='round'
  for(const o of this.rings){const k=(t-o.t)/o.n;if(k<=0||k>=1||o.y<this.shore(o.x)+8)continue;c.globalAlpha=.62*(1-k)**1.4*ease(0,.08,k);c.lineWidth=(3.4*(1-k)+.7)*o.s;const w=(48+92*k)*o.s,h=(7+25*k)*o.s,e=PI*1.12;c.beginPath();c.ellipse(o.x,o.y+2*o.s,w,h,0,.25+o.o*.1,PI*.82);c.moveTo(o.x+w*cos(e),o.y+2*o.s+h*sin(e));c.ellipse(o.x,o.y+2*o.s,w,h,0,e,e+.9+.12*o.o);c.stroke()}
  c.globalAlpha=1
  // A single skin stays behind the boats as a hull rolls onto the swell.
  // Only separate objects can trade depth, never two neighbouring scales.
  this.foam=rgb(foam,1);this.touch=touch;this.back(c)
  items.length=0
  // Paint order. The neck and head go with the water they rise from.
  items.push({w:G.water+P.front,i:-1,head:G});for(const o of this.bits)if(t>o.t)items.push({w:max(o.w,t<o.t+o.land?G.water+P.front+1:0),i:-2,bit:o});items.sort((a,b)=>a.w-b.w||b.i-a.i);this.drawn=0
 }
 // Paint every part of him farther than this waterline that is still to come.
 to(c,w,scene){for(const {items}=this;this.drawn<items.length&&items[this.drawn].w<w;this.drawn++){const o=items[this.drawn];o.head?this.top(c,o.head,scene):this.flotsam(c,o.bit)}}
 dorsal(c,x,y,bx,by,ux,uy,h){ // base centre, half base, up vector, height
  const ax=x+ux*h-bx*1.5,ay=y+uy*h-by*1.5,p=(...q)=>{c.beginPath();c.moveTo(q[0],q[1]);for(let i=2;i<q.length;i+=4)c.quadraticCurveTo(q[i],q[i+1],q[i+2],q[i+3]);c.closePath();c.fill()}
  const lx=x+bx,ly=y+by,tx=x-bx,ty=y-by
  c.fillStyle=this.fin[0];p(lx,ly,lx+ux*h*.75,ly+uy*h*.75,ax,ay,mix(ax,tx,.5)+bx*.5,mix(ay,ty,.5)+by*.5,tx,ty)
  c.fillStyle=this.fin[1];p(lx,ly,lx+ux*h*.75,ly+uy*h*.75,ax,ay,mix(ax,x,.55)+bx*.32,mix(ay,y,.55)+by*.32,x+bx*.15,y+by*.15)
  c.fillStyle=this.fin[2];p(lx,ly,lx+ux*h*.75,ly+uy*h*.75,ax,ay,lx+ux*h*.55-bx*.22,ly+uy*h*.55-by*.22,lx-bx*.3,ly-by*.3)
 }
 // Sweep the same smooth spine through each paint band. Each band is one
 // nonzero fill, so even a tight turn has no internal edges or doubled ink.
 back(c){
  const S=this.spots,skin=this.skin,points=[]
  for(let i=0;i<S.length;i++){
   const o=S[i],{x,y,r,w,s,q,fold}=o,a=S[max(0,i-2)],b=S[min(S.length-1,i+2)]
   const dx=a.x-b.x,dy=a.y-b.y
   if(i%4===1&&q<LENGTH-90&&fold>.02){
    const h=(q<430?52:mix(52,22,(q-430)/440))*s*fold,top=y-r*.86
    // The fin turns edge-on before it faces the other way.
    if(top-h<w&&abs(dx)>.01){
     c.save();c.beginPath();c.rect(x-150*s,top-h*2,300*s,max(0,w-top+h*2));c.clip()
     this.dorsal(c,x,top,dx*.4,clamp(dy*.4,-abs(dx)*.4,abs(dx)*.4),0,-1,h);c.restore()
    }
   }
   if(i===S.length-1&&y<w){
    const l=hypot(dx,dy)||1,k=46*s*ease(0,14,(w-y)/s)
    c.fillStyle=this.fin[1];c.beginPath();c.moveTo(x,y)
    c.quadraticCurveTo(x-dx/l*k*.3,y-k*.7,x-dx/l*k*1.2,min(w,y-k*.85))
    c.quadraticCurveTo(x-dx/l*k*.7,y,x-dx/l*k,min(w,y+k*.4));c.closePath();c.fill()
   }
   const next=S[i+1]
   if(y-r>=w&&(!next||next.y-next.r>=next.w))continue
   points.push(o)
   // Taper to a connected tail even where the projected samples spread out.
   if(next){
    const steps=min(8,Math.ceil(hypot(next.x-x,next.y-y)/max(.5,next.r*.65)))
    for(let j=1;j<steps;j++){
     const u=j/steps
     points.push({x:mix(x,next.x,u),y:mix(y,next.y,u),r:mix(r,next.r,u),w:mix(w,next.w,u)})
    }
   }
  }
  if(!points.length)return
  const band=(paint,offset,width)=>{
   c.fillStyle=skin[paint];c.beginPath()
   for(const p of points){
    const cy=p.y+offset*p.r,R=p.r*width,d=p.w-cy
    if(d<=-R)continue
    const end=d>=R?PI/2:Math.asin(d/R)
    c.moveTo(p.x-R*cos(end),cy+min(R,d));c.arc(p.x,cy,R,PI-end,TAU+end);c.closePath()
   }
   c.fill()
  }
  band(0,0,1);band(1,.12,.81);band(2,-.2,.8);band(3,-.29,.7)
  band(4,-.39,.56);band(5,-.55,.37);band(6,-.73,.17)
  // Scutes move with the skin. Foreshorten and fade them into a turn
  // instead of stacking copies of the same circular sprite.
  c.lineCap='round'
  for(let i=1;i<S.length-1;i++){
   const {x,y,r,w,s}=S[i],show=clamp((w-y+r)/(2*r))
   if(!show)continue
   const dx=S[i-1].x-S[i+1].x,spread=ease(6,26,abs(dx)/s)
   if(spread>0&&show>.12){
    const dir=dx*.18,top=y-.77*r,low=min(w-.6*s,y+.42*r)
    c.globalAlpha=.65*spread*ease(.12,.32,show);c.strokeStyle=skin[2];c.lineWidth=2*s
    c.beginPath();c.moveTo(x,top);c.quadraticCurveTo(x-dir,(top+low)*.5,x,low);c.stroke()
    c.globalAlpha*=.78;c.strokeStyle=skin[7];c.beginPath();c.moveTo(x+dir*.5,top);c.lineTo(x,min(low,top+.31*r));c.stroke()
   }
   const lap=bell(0,.12,.86,.98,show)
   if(lap>.02&&i%3===0){c.globalAlpha=.55*lap;c.fillStyle=this.foam;c.beginPath();this.touch(c,x+2*sin(this.t0*2.4+i),w+.8*s,r*.95,2.6*s+.3,sin(i));c.fill()}
  }
  c.globalAlpha=1
 }
 top(c,G,scene){
  const {P,g,facing:f,s,pitch,yaw}=G,t=P.t,W=scene.view.width/scene.scale,low=ease(-34,-14,(G.y-G.water)/s),n=18
  let l=this.curve(G,-.04);const T=[0,0,0]
  for(let i=0;i<=n;i++){
   const k=i/n,q=this.curve(G,k),z=mix(DEPTH/q.D,s,k),e=DEPTH/q.D,x=MID+q.X*e,y=HORIZON+(RISE-q.h)*e
   const back=190*(1-k),r=mix(41,37,k)*z*(1+(P.bulge>=0?.5*exp(-(((back-P.bulge*.9)/42)**2)):0))
   // The neck in space: which way it runs, and which way the belly faces.
   T[0]=q.X-l.X;T[1]=q.h-l.h;T[2]=l.D-q.D;const m=hypot(...T)||1,tx=T[0]/m,tz=T[2]/m,ty=T[1]/m+.8*tz*tz,flat=(q.X-l.X)*cos(P.ha)+(q.D-l.D)*sin(P.ha),fl=flat/m,uh=T[1]/m
   const bx=uh*cos(P.ha),by=-fl,bz=-uh*sin(P.ha),psi=atan2(bx*ty-by*tx,bz+.0001),turn=atan2(tx,ty),v=abs(psi)/PI*16,j=min(15,floor(v)),mixv=v-j,flip=psi<0?-1:1;l=q
   // Each part of him is cut by the water directly beneath it.
   const line=HORIZON+RISE*e+3*s*(1-low);if(y-r*1.6>line)continue
   c.save();if(y+r>line){c.beginPath();c.rect(-W,0,W*3,line);c.clip()}c.translate(x,y);c.rotate(turn)
   if(i%4===2&&i<n-2){const sx=-sin(psi)*r*.86;c.save();c.translate(sx,0);const lean=-sin(psi);if(abs(lean)>.06)this.dorsal(c,0,0,0,-14*z,lean,0,34*z);c.restore()}
   c.scale(flip,1);c.drawImage(this.art,j*RING+1,RINGY+1,78,78,-r,-r,2*r,2*r);if(mixv>.02){c.globalAlpha=mixv;c.drawImage(this.art,(j+1)*RING+1,RINGY+1,78,78,-r,-r,2*r,2*r)}c.restore()}
  // Where the neck breaks the surface, the water folds round it.
  const fold=ease(50,130,G.up);if(fold>.02){const nx=g.x+cos(P.a)*8*g.s;c.fillStyle=this.foam;c.beginPath();for(let i=0;i<3;i++)this.touch(c,nx+(i-1)*24*s+3*s*sin(t*2.3+i*2),G.water-1.5*s+i%2*4*s,(38-i%2*8)*s,3.6*s,sin(i*4)*s);c.globalAlpha=.72*fold;c.fill();c.globalAlpha=1}
  if(G.y-150*s>G.water)return
  this.face(yaw,P.jaw-.1*(1-clamp(P.jaw*6)));const part=im=>{c.save();c.beginPath();c.rect(-W,0,W*3,max(1,G.water+300*s*(1-low)));c.clip();c.translate(G.x,G.y);c.scale(f*SIZE*s,SIZE*s);c.rotate(pitch);c.translate(-G.N[0],-G.N[1]);if(im)c.drawImage(im,0,0,CELL,CELL,0,0,1,1)}
  part(this.chin);c.restore()
  // Whatever he is holding sits on the tongue, behind the upper lip.
  if(this.prey)this.carry(c,G,scene)
  part(this.skull)
  const blink=max(P.shut,ease(.965,.99,cos(t*1.35+1)),ease(.985,.997,cos(t*.71+2)))
  for(const z of [1,-1]){const [ex,ey]=cast(yaw,.44,.118,z*.208),see=ease(.05,.4,(cos(yaw)*z*.9+sin(yaw)*.42)*.95);if(see<.02)continue
   if(scene.w.night>.3&&blink<.9){c.globalAlpha=.2*scene.w.night*see*(1-blink);c.fillStyle='#ffc45c';c.beginPath();c.ellipse(ex,ey,.1,.085,0,0,TAU);c.fill()}
   if(blink>.02){c.globalAlpha=see;const lid=c.createLinearGradient(0,ey-.06,0,ey+.06);lid.addColorStop(0,this.lid[0]);lid.addColorStop(1,this.lid[1]);c.fillStyle=lid;c.beginPath();c.ellipse(ex,ey-.05*(1-blink),.06*(.5+.5*see),.064*blink+.004,0,0,TAU);c.fill();c.strokeStyle='#17404a';c.lineWidth=.008;c.beginPath();c.moveTo(ex-.052*see,ey+.045*blink-.026);c.quadraticCurveTo(ex,ey+.085*blink-.026,ex+.052*see,ey+.045*blink-.026);c.stroke()}
   c.globalAlpha=1}
  c.restore()
  const lip=low*ease(-60,-34,(G.y-G.water)/s)*ease(60,34,(G.y-G.water)/s);if(lip>.02){c.globalAlpha=.7*lip;c.fillStyle=this.foam;c.beginPath();for(let i=0;i<4;i++)this.touch(c,mix(g.x,G.x+cos(P.ha)*150*s,(i+.4)/4)+2*sin(t*2.2+i),G.water+s*(i%2),34*s,3*s+.3,sin(i*3));c.fill();c.globalAlpha=1}
 }
 // Held between the jaws, then tipped in: a boat less whatever has broken off.
 carry(c,G,scene){
  if(this.prey.kind==='boat'){
   const o=this.prey,g=this.grip(G,(this.hunt?.t??beats.boat[3])-(this.now.t-G.P.t)),n=o.cut.filter(t=>G.P.t>t).length,im=n?o.parts[n*2-1]:o.b.tinted||o.b.tint
   if(im){c.save();c.translate(g.x,g.y);c.scale(g.f*g.k,g.k);c.rotate(g.lean);c.translate(-g.px,0);c.drawImage(im,-125,-58,250,100);c.restore()}
   return
  }
  const o=this.prey,[,lunge,hold,toss]=beats[o.kind],t=(this.hunt?.t??toss)-(this.now.t-G.P.t),into=ease(hold+.12,toss-.02,t),lifted=ease(lunge,lunge+.65,t),[mx,my]=G.mouth,wag=ease(lunge,lunge+.3,t)*(1-into)
  const depth=(into*92-16*(1-into))*G.s,x=mx-G.facing*cos(G.pitch)*depth,y=my-sin(G.pitch)*depth+o.bob*(1-lifted)
  c.save();c.translate(x,y)
  {const h=o.m.h*mix(mix(1,1.25,lifted),.4,into);c.rotate(sin(G.P.t*13)*.18*wag+G.facing*into*1.2);c.scale(o.f,1);c.strokeStyle=`rgb(${scene.ink.map(round).join()})`;c.lineWidth=h*.1;c.lineCap='round';c.beginPath();for(const k of [-1,1]){c.moveTo(k,h*.25);c.lineTo(k+sin(G.P.t*17+k*1.6)*h*.24*wag,h*.52)}c.stroke();c.drawImage(scene.people,o.m.who*96,4,96,78,-h/2,-h*.5,h,h*78/96)}
  c.restore()
 }
 over(c){
  if(!this.drops.length)return
  c.fillStyle=this.foam;c.globalAlpha=.85;c.beginPath();for(const o of this.drops){const q=this.t0-o.t;if(q<=0)continue;const y=o.y+o.vy*q+o.g*q*q/2,v=o.vy+o.g*q;if(y>o.w&&v>0)continue;const x=o.x+o.vx*q,r=o.r*ease(0,.08,q);c.moveTo(x+r*.75,y);c.ellipse(x,y,r*.75,r*(1+min(.7,abs(v)*.0022)),0,0,TAU)}c.fill();c.globalAlpha=1
 }
}
