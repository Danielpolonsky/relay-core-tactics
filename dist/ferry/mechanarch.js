// Dock portrait. Y points down, positive depth points toward the viewer.
// The feet, hip and shoulder girdle turn independently. All routines drive
// the same skeleton, including the fingers and the three belt sockets.
const {PI,sin,cos,abs,sqrt,atan2,hypot}=Math
const tau=2*PI
const clamp=x=>Math.max(0,Math.min(1,x))
const mix=(a,b,t)=>a+(b-a)*t
const lerp=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)]
const add=(a,x,y)=>[a[0]+x,a[1]+y]
const ramp=(t,a,b)=>{const x=clamp((t-a)/(b-a));return x*x*(3-2*x)}
const hold=(t,a,b,c,d)=>ramp(t,a,b)-ramp(t,c,d)
const beat=(t,a,w)=>.5+.5*cos(PI*Math.min(1,abs(t-a)/w))
const sides=[-1,1]
const ink='#102a36',deep='#143944',dark='#0c2230',jade='#276861',sea='#419185',mist='#80b4a0'
const linen='#eed8b2',white='#fff1cf',shadow='#c99c61',brass='#e8a54b',shine='#ffda82',rust='#a45229',light='#9cf1dd'
const colors=[['#a93e29','#f47646'],['#206564','#5be0c9'],['#bf621f','#ffc752']]

export const dockActs={juggle:8.9,crown:7.65,gull:10.5,
 flip:5.65,jig:7.12,spar:6,snooze:7.54,butterfly:8.1,sparks:8.52,
 concertina:8.24,chart:8.85,umbrella:8.83,glider:8.65}

// Each score sets the weight and gaze before posing the skeleton. Its finish
// pass uses the resulting joints as anchors for fingers, boots and props.
const routines={
 flip(t){
  const ready=hold(t,.16,.86,2.9,3.64),dip=beat(t,1.61,.47),land=beat(t,2.96,.36)
  const u=clamp((t-1.79)/1.05),jump=4*u*(1-u),tuck=hold(u,.03,.39,.68,.99)
  const salute=hold(t,3.26,3.89,4.69,5.35)
  return {yaw:-.52*ready,look:-.77*ready,lean:-.18*dip+.14*land,lower:8*dip+7*land,
   up:2*ready-5*dip-3*land,tilt:-.13*ready,glance:-ready,finish(s){
    s.angle=tau*(u-.065*sin(tau*u))
    s.air=23*jump
    s.wind=8*tuck
    sides.forEach((d,i)=>{
     const f=s.feet[i]
     f.p=add(f.p,-(9+d*3)*tuck,-16*tuck)
     f.lift=tuck
     let p=lerp(s.hands[i],add(s.collar,32*d,-10),ready)
     p=lerp(p,add(s.hip,23*d+9,3),dip)
     p=lerp(p,add(s.hip,12*d-4,2),tuck)
     p=lerp(p,add(s.collar,d*37,3),land)
     s.hands[i]=lerp(p,add(s.head,d*31,-8),salute)
     s.open[i]=Math.max(land,salute,ready*(1-tuck))
    })
   }}
 },
 jig(t){
  const w=hold(t,.12,.84,5.46,6.36),b=(t-.84)*PI/.46
  const swing=w*sin(b),kick=hold(t,1.68,2.2,4.75,5.4)
  const end=hold(t,5.44,5.94,6.24,6.92)
  return {shift:7*swing,yaw:.38*swing,lean:-.15*swing,tilt:.19*swing-.15*end,
   lower:3*w*cos(b*2)+2*end,look:.41*w*sin(b-.8),up:w*cos(2*b-.8),finish(s){
    sides.forEach((d,i)=>{
     const lift=Math.max(0,-d*swing),f=s.feet[i]
     f.p=add(f.p,d*(4+10*kick)*lift,-(8+7*kick)*lift)
     f.lift=lift;f.a=d*lift*.82
     const p=add(s.collar,d*(26+9*cos(b)),7+d*19*sin(b+.6))
     s.hands[i]=lerp(lerp(s.hands[i],p,w),add(s.collar,d*28,i?-22:18),end)
     s.roll[i]=w*d*.8*cos(b);s.open[i]=w*.55+end*.4
    })
   }}
 },
 spar(t){
  const guard=hold(t,.23,.88,4.91,5.75),duck=beat(t,2.91,.57)
  const jab=beat(t,1.34,.31)+beat(t,2.08,.28)+beat(t,3.6,.3),hook=beat(t,4.29,.47)
  const bounce=sin(t*10)*guard
  return {yaw:.57*guard-.55*jab+.16*hook,look:.82*guard,shift:3*guard+4*jab-7*duck,
   lean:.16*jab-.22*duck+.13*hook,lower:guard*2+1.6*bounce+8*duck-4*hook,
   tilt:-.22*duck+.1*jab,up:-2*guard+2*hook,finish(s){
    for(const [i,d] of sides.entries()){
     const f=s.feet[i]
     f.p=add(f.p,d*5*guard,0)
     let p=add(s.collar,14*d+6,1+2*d*bounce)
     if(i)p=lerp(p,add(s.collar,48,-9),jab)
     else p=lerp(p,add(s.collar,10,-21),hook)
     s.hands[i]=lerp(s.hands[i],p,guard)
     s.roll[i]=guard*d*.58
    }
   }}
 },
 snooze(t){
  const droop=hold(t,.2,2.64,4.82,5.19),nod=beat(t,1.31,.52)+beat(t,2.65,.45)
  const start=beat(t,5.24,.39),straighten=hold(t,5.38,5.96,6.39,7.18)
  const slip=hold(t,3.87,4.94,5.96,6.34)
  return {lean:-.18*droop,lower:4*droop+3*nod+4*beat(t,5.65,.24),tilt:-.28*droop+.11*start,
   blink:Math.max(droop,nod),up:-5*droop-3*nod+3*start,look:-.26*droop,
   glance:2*droop-2*straighten,finish(s){
    s.air=6*start;s.crown.p=add(s.crown.p,-3*slip,4*slip-5*start)
    s.crown.tilt-=.24*slip
    sides.forEach((d,i)=>{
     let p=lerp(s.hands[i],add(s.hip,23*d,4),droop)
     p=lerp(p,add(s.collar,34*d,-13),start)
     s.hands[i]=lerp(p,add(s.crown.p,d*16,-d*4*slip),straighten)
     s.open[i]=start
    })
    s.steam=hold(t,4.92,5.16,5.28,5.91)
   }}
 },
 butterfly(t){
  const fly=ramp(t,.1,3.4),away=ramp(t,5.31,7.89),land=hold(t,2.73,3.45,5.24,5.74)
  const brace=beat(t,4.92,.5),sneeze=beat(t,5.43,.25)
  const follow=hold(t,.1,1,6.55,7.69),track=(2*ramp(t,2.93,5.62)-1)*follow*(1-land)
  return {look:track+.49*sin(fly*tau)*follow,yaw:.48*track,lean:.14*track-.13*brace+.22*sneeze,
   glance:-2*land+1.6*sneeze,tilt:.21*land-.19*brace,up:3*brace-5*sneeze,
   lower:6*sneeze,blink:sneeze,finish(s){
    let p=lerp([-67,38],add(s.crown.p,0,-14),fly)
    p=add(p,16*sin(tau*fly),-18*sin(tau*fly)+4*sin(6*PI*fly))
    p=lerp(p,[171,28],away)
    p[1]+=9*sin(away*PI*3)-15*beat(t,5.77,.49)
    s.butterfly={p,flap:.2+.8*abs(cos(t*12-7*land)),tilt:.15*sin(t*7)}
    const cover=hold(t,4.71,5.31,5.65,6.56)
    s.hands[1]=lerp(s.hands[1],add(s.head,5,11),cover)
    s.hands[0]=lerp(s.hands[0],add(s.collar,-36,8),sneeze)
    s.open=[sneeze,cover]
   }}
 },
 sparks(t){
  const gather=hold(t,.42,1.83,5.02,5.94),release=hold(t,4.84,5.42,6.1,7.12)
  const cup=hold(t,2.7,3.68,4.8,5.52),rock=sin(t*2)*gather*(1-cup)
  return {look:.63*rock,yaw:.32*rock,glance:1.6*gather-2*release,tilt:.12*rock,
   up:-2*cup+3*release,lower:4*beat(t,4.79,.44),finish(s){
    sides.forEach((d,i)=>{
     const p=add(s.collar,d*(25-18*cup)+7*rock,12+3*d*rock)
     s.hands[i]=lerp(lerp(s.hands[i],p,gather),add(s.collar,d*32,-10),release)
     s.open[i]=Math.max(gather,release)
     s.roll[i]=-d*cup*.4
    })
    s.lights=Array.from({length:7},(_,i)=>{
     const d=i%2?1:-1,k=t*3.4+i*2.4
     const u=ramp(t,.17*i,1.8+.18*i),v=ramp(t,4.91+i*.06,7.24+.12*i)
     let p=lerp([50+d*114,40+26*sin(i*3.7)],add(s.hands[i%2],7*cos(k),-9+5*sin(k)),u)
     p=lerp(p,[50+d*123,20+19*sin(i*6.9)],v)
     p[1]-=18*sin(PI*u)+(28+i*2)*sin(PI*v)
     return {p,a:.78+.22*sin(k*2)}
    })
   }}
 }
}

// Folded props slide out from behind the right side of the cape. The grip
// and artwork follow the same anchor throughout the handoff and return.
function drawFromBelt(s,t,end){
 const reach=hold(t,.04,.5,end-.52,end-.05)
 const pull=hold(t,.5,1.05,end-1.08,end-.52)
 const p=add(s.hip,12+21*pull,1-6*pull)
 s.hands[1]=lerp(s.hands[1],p,reach)
 return {p,pull}
}

function twoHanded(t,music){
 const end=music?8.24:8.85,carry=hold(t,1,1.77,end-1.85,end-1.05)
 const unfold=hold(t,1.84,2.43,end-2.53,end-1.9)
 const rhythm=sin((t-2.04)*5.6)
 const playing=music?unfold:0,read=music?0:unfold
 const scan=read*(.5*sin(3*t)+.76*beat(t,5.43,.7))
 const angle=playing*.147*sin(t*2.8)+read*(.13*sin(t*3)+.23*beat(t,4.34,.43))
 const lean=.11*playing*sin(t*2.8)
 const weight=hold(t,.1,.45,1.06,1.84)+hold(t,end-1.83,end-1,end-.5,end)
 return {yaw:.31*weight+.14*scan,look:.52*weight+scan,lean,
  tilt:.17*playing*sin(2.8*t-.4)-.26*read*beat(t,4.37,.66),lower:2*weight+playing*1.8*rhythm,
  shift:4*playing*sin(2.8*t),up:-2*read+playing*rhythm,glance:1.9*read-3*beat(t,5.43,.7)*read,finish(s){
   const {p,pull}=drawFromBelt(s,t,end)
   const half=7+unfold*(music?11+6*rhythm:17)
   const center=lerp(p,add(s.collar,0,16+2*playing*rhythm-1.5*read),carry)
   s.prop={type:music?'concertina':'chart',p:center,angle,half,pull,unfold}
   const left=hold(t,1.09,1.79,end-1.85,end-1.24)
   sides.forEach((d,i)=>{
    const target=add(center,d*(half-1)*cos(angle),3+d*(half-1)*sin(angle))
    s.hands[i]=lerp(s.hands[i],target,i?carry:left)
    s.roll[i]=angle
    if(music){
     const tap=playing*Math.max(0,d*sin(2.8*t))**2
     s.feet[i].p[1]-=tap*6
     s.feet[i].lift=tap
    }
   })
  }}
}

routines.concertina=t=>twoHanded(t,true)
routines.chart=t=>twoHanded(t,false)
routines.umbrella=t=>{
 const lift=hold(t,1.07,1.94,6.86,7.76),open=hold(t,1.95,2.42,6.31,6.87)
 const gust=hold(t,2.69,3.9,4.68,5.94),rock=sin(3*t)*gust
 const land=beat(t,6.04,.31)
 return {look:.74*lift-.94*gust,yaw:.36*lift-.43*gust,lean:.11*lift-.26*gust,tilt:-.15*open+.24*rock,
  glance:-1.8*lift,up:1.9*lift,lower:6*land+3*beat(t,2.73,.23),shift:6*rock,finish(s){
   const {p,pull}=drawFromBelt(s,t,8.83)
   const grip=lerp(p,add(s.collar,32-2*gust,1-3*gust),lift)
   s.prop={type:'umbrella',p:grip,angle:.43*(1-lift)-.24*open+.045*rock,open,lift,pull}
   s.hands[1]=lerp(s.hands[1],grip,lift)
   s.hands[0]=lerp(s.hands[0],add(s.collar,-42,4+6*rock),gust)
   s.roll[0]=-.88*gust;s.open[0]=gust
   s.wind=-12*gust;s.air=gust*(8+1.5*sin(5*t))
   sides.forEach((d,i)=>{
    s.feet[i].p=add(s.feet[i].p,-10*gust+d*rock*3,-(i?2:8)*gust)
    s.feet[i].lift=gust
   })
  }}
}
routines.glider=t=>{
 const aim=hold(t,1,1.84,6.67,7.58)
 const cast=hold(t,2.19,2.68,2.73,3.36)
 const turn=hold(t,2.14,2.74,3.48,4.95)-hold(t,4.19,5.14,5.56,6.6)
 const receive=hold(t,4.64,5.31,6.48,6.78)
 return {yaw:.44*turn,look:.98*turn+.45*(aim-cast)*(1-receive),lean:.19*cast-.15*receive,
  tilt:.12*turn,glance:-1.78*hold(t,2.61,3.9,4.37,5.21),lower:3*beat(t,2.02,.48)+2.4*beat(t,5.55,.32),
  finish(s){
   const {p,pull}=drawFromBelt(s,t,8.65)
   const transfer=hold(t,5.85,6.48,6.76,7.51)
   const right=lerp(lerp(p,[70,44],aim),[103,35],cast)
   const left=lerp(s.hands[0],[6,47],receive)
   s.hands[1]=lerp(s.hands[1],lerp(right,[54,57],transfer),aim)
   s.hands[0]=lerp(left,[45,57],transfer)
   s.open=[receive,hold(t,2.49,2.74,5.92,6.43)]
   // Bank into the distance, then glide back into the opposite palm.
   const u=clamp((t-2.67)/2.86)
   const flight=lerp([103,30],[6,42],.5-.5*cos(PI*u))
   flight[0]+=47*sin(u*tau)
   flight[1]-=40*sin(u*PI)
   const handoff=ramp(t,6.44,6.71)
   const pos=t<2.67?add(right,0,-5):t<5.53?flight:
    lerp(add(s.hands[0],4*transfer,-5),add(s.hands[1],-4*transfer,-5),handoff)
   const bank=1-2*hold(u,.135,.295,.725,.895)
   s.prop={type:'glider',p:pos,pull,angle:-.34*cast+.26*receive,bank,size:1-.24*sin(PI*u)}
  }}
}


function pose(name,t,clock){
 const breathe=sin(clock*1.75),idle=sin(clock*.93)
 let yaw=.035*idle,look=.09*sin(clock*.82),lean=0,lower=0,tilt=.033*idle
 let up=0,step=0,open=0,glance=0,spin=0,squint=0,shift=0
 if(name==='juggle'){
  const w=hold(t,0,.72,8.06,8.9),b=(t-1.48)/.395
  const run=hold(b,-.5,1,13.6,15)
  shift=1.6*sin(PI*b)*run
  lower=beat(t,1.12,.5)*3+beat(t,6.95,.4)*3+.83*run*cos(2*PI*b)
  lean=-.028*run*sin(PI*b)
  look+=run*.17*sin(PI*b-.54)
  up=run*1.6-2*beat(t,.83,.7)-2*beat(t,7.7,.68)
  glance=-run*1.55+1.8*(beat(t,.85,.5)+beat(t,7.65,.54))
  open=w
 }else if(name==='crown'){
  const show=hold(t,1.55,2.62,4.49,5.43)
  const bow=beat(t,6.75,.6)
  yaw+=.44*show
  shift=-3*show
  look+=.87*show
  tilt+=.13*show-.19*beat(t,5.93,.32)
  lower=2*beat(t,.49,.38)+2.8*beat(t,2.67,.28)+2.8*beat(t,5.75,.23)+5*bow
  up=1.2*beat(t,1.21,.43)+1.3*beat(t,5.28,.52)-4*bow
  glance=-1.5*hold(t,.49,1,1.69,2.47)+1.3*show-1.5*beat(t,5.18,.44)+2*bow
  squint=bow
  spin=show
 }else if(name==='gull'){
  // Weight goes onto the stationary boot before lifting the other one.
  const perch=hold(t,.4,1.93,5.08,6.58)
  const turn=hold(t,5.64,7.27,8.04,9.95)
  step=hold(t,5.86,7.39,8.21,10.04)
  shift=3*perch+2.7*sin(step*4*PI)
  yaw+=.58*perch+PI*turn
  look+=.95*hold(t,0,1.05,5.1,6.3)+PI*hold(t,5.25,7,7.8,9.68)
  lean=.064*perch+.08*beat(t,3.88,.64)
  tilt+=-.14*beat(t,3.7,.53)+.135*beat(t,4.43,.33)
  lower=2*beat(t,2.25,.3)+1.2*sin(4*PI*step)**2
  up=1.8*beat(t,1.15,.65)+1.3*beat(t,5.65,.83)-1.5*beat(t,3.81,.55)
  glance=-1.5*beat(t,1.15,.7)+1.6*beat(t,3.81,.55)-1.6*beat(t,5.83,.7)
  open=perch
 }
 const score=routines[name]?.(t)
 if(score){
  yaw+=score.yaw||0;look+=score.look||0;lean+=score.lean||0
  lower+=score.lower||0;tilt+=score.tilt||0;up+=score.up||0
  glance+=score.glance||0;shift+=score.shift||0;squint=score.blink||0
 }
 const hip=[50+shift,66+lower]
 const collar=add(hip,23*sin(lean),-23+.65*breathe)
 const head=add(collar,12*sin(lean)+1.4*sin(look),-14-up+.22*breathe)
 const blink=Math.max(squint,beat((clock+1.15)%4.83,.15,.108),beat((clock+.4)%7.3,.13,.09))
 const at=(p,x,z,a=yaw)=>add(p,x*cos(a)+z*sin(a),.115*(z*cos(a)-x*sin(a)))
 const sockets=[-1,0,1].map(s=>at(hip,10.4*s,11-3*abs(s)))
 const feet=sides.map((side,i)=>{
  let a=0,lift=0
  for(let j=i;j<4;j+=2){
   const d=ramp(step,j*.25,j*.25+.25)
   a+=d*PI/2
   lift+=sin(d*PI)
  }
  const p=at([50,94-4.8*lift],side*10,0,a)
  // Pass the far boot around the planted one on a pivot.
  p[0]+=side*5*lift*cos(a)
  p[1]+=side*.6*cos(a)
  return {p,a,lift}
 })
 const shoulders=sides.map(side=>at(collar,side*18.3,0))
 const hands=shoulders.map(([x,y],i)=>{
  const s=sides[i]
  return [x+5*s*cos(yaw)+4*sin(yaw)+s*.7*idle,y+24.6+.65*sin(clock*1.75+s)]
 })
 const state={clock,hip,collar,head,yaw,look,lean,tilt,glance,blink,step,feet,shoulders,hands,
  open:[0,0],roll:[0,0],gems:sockets.slice(),sockets,turn:spin,at,
  crown:{p:add(head,0,-7.85),yaw:look,tilt},bird:null}
 if(name==='juggle')juggle(state,t,open)
 if(name==='crown')crownTrick(state,t)
 if(name==='gull')visitor(state,t)
 score?.finish(state)
 return state
}

function juggle(s,t,w){
 // Each gem leaves and returns to a specific clasp. The first two are
 // drawn together, then the free hand collects the third under the toss.
 const b=(t-1.48)/.395,air=2.48
 const end=11+air
 function palm(side,u){
  const v=((u+(side<0?1:0))%2+2)%2
  if(v<1.48){
   const a=v/1.48
   return [50+side*(26+14*ramp(a,0,1)-3*sin(tau*a)),51-9*sin(PI*a)]
  }
  const a=(v-1.48)/.52
  return [50+side*(40-14*a),51+36*a*(1-a)]
 }
 // First and last two catches are staggered, so no gem vanishes in transit.
 const grip=(p)=>add(p,0,3.7)
 const L=s.hands[0],R=s.hands[1]
 let r=lerp(R,grip(s.sockets[2]),ramp(b,-3.25,-1.95))
 r=lerp(r,palm(1,b),ramp(b,-1.8,0))
 let l=lerp(L,grip(s.sockets[0]),ramp(b,-3.05,-1.67))
 l=lerp(l,palm(-1,b),ramp(b,-1.5,1))
 const third=hold(b,0,.93,1.05,2)
 r=lerp(r,grip(s.sockets[1]),third)
 // Twelve throws. The penultimate catch goes
 // straight to the belt, freeing that hand to take the last one.
 r=lerp(r,grip(s.sockets[2]),hold(b,end-2,end-1.14,end-.98,end))
 l=lerp(l,grip(s.sockets[0]),ramp(b,end-1,end+.62))
 r=lerp(r,grip(s.sockets[1]),ramp(b,end,end+1.52))
 s.hands=[lerp(l,L,ramp(b,end+.74,end+3.82)),lerp(r,R,ramp(b,end+1.64,end+4.68))]
 s.open=[w,w]
 s.roll=[-.32*sin(PI*b)*w,.32*sin(PI*b)*w]
 for(let i=0;i<3;i++){
  const n=i+3*Math.max(0,Math.min(Math.floor((b-i)/3),Math.floor((11-i)/3)))
  const start=[-1.8,-1.5,1.05][i],finish=[end-1.14,end+.62,end+1.52][i]
  if(b<start||b>finish)continue
  const from=n%2?0:1,u=(b-n)/air
  const dest=[2,0,1][i]
  if(u>=0&&u<=1){
   const h=n===11?48:44
   s.gems[dest]=[50+sides[from]*mix(26,-40,u),46-4*h*u*(1-u)]
  }else s.gems[dest]=add(s.hands[u<0?from:1-from],0,-mix(3.7,5,hold(b,start,start+.25,finish-.24,finish)))
 }
}

function crownTrick(s,t){
 const base=s.crown.p
 const apex=[50,14],perch=[87,39]
 const lift=hold(t,1.04,1.58,5.22,5.72)
 const side=hold(t,1.58,2.66,4.5,5.22)
 let p=lerp(base,apex,lift)
 p=lerp(p,perch,side)
 p[1]+=-11*sin(PI*side)+.7*sin(6*t)*side
 const toss=hold(t,1.58,1.88,2.46,2.66)
 const catchUp=hold(t,4.5,4.75,5.04,5.24)
 const crooked=hold(t,5.52,5.77,6.07,6.39)
 s.crown={p,yaw:s.look*(1-lift)+tau*(ramp(t,1.58,2.66)+3*ramp(t,2.58,4.59)+ramp(t,4.5,5.22)),
  tilt:s.tilt*(1-lift)+.19*crooked+.21*sin(t*5)*side+.36*toss-.3*catchUp}
 for(let i=0;i<2;i++){
  const sign=sides[i]
  const brim=add(lerp(base,apex,lift),sign*16,sign*3*crooked)
  const off=hold(t,.27,1,1.58,2.45)+hold(t,4.38,5.18,6.27,6.92)
  s.hands[i]=lerp(s.hands[i],brim,off)
  if(i===1){
   const finger=add(perch,0,12+.7*sin(6*t)+3*beat(t,2.7,.21)-3*beat(t,4.53,.24))
   s.hands[i]=lerp(s.hands[i],finger,hold(t,1.58,2.52,4.5,5.21))
   s.point=hold(t,1.77,2.48,4.61,5.12)
  }else s.hands[i]=lerp(s.hands[i],add(s.hip,-13,-6),hold(t,1.83,2.63,4.32,5.12))
  s.roll[i]=sign*.39*off
 }
}

function visitor(s,t){
 const offer=hold(t,.81,2,5.18,6.5)
 const wrist=[95,47+3*beat(t,2.22,.26)-5*beat(t,5.13,.3)+sin(t*3)*.55]
 s.hands[1]=lerp(s.hands[1],wrist,offer)
 s.open[1]=offer
 const wave=hold(t,6.65,7.24,8.06,8.91)
 s.hands[0]=lerp(s.hands[0],[79+5*sin(t*10),32+3*cos(t*10)],wave)
 s.open[0]=wave
 s.roll[0]=wave*(.33+.57*sin(10*t))
 const approach=ramp(t,.42,2.16),leave=ramp(t,5.12,8.6)
 const land=add(wrist,0,-9)
 let p=lerp([158,14],land,approach)
 p[1]-=10*sin(PI*approach)
 p=lerp(p,[-70,3],leave)
 p[1]-=23*sin(PI*leave)+18*beat(t,6.12,.94)+7*beat(t,5.52,.38)
 s.bird={p,size:mix(.67,1,approach)*(1-.65*leave),flap:1-hold(t,2.08,2.49,4.77,5.17),t,
  nod:beat(t,3.14,.46)+beat(t,4.32,.34),behind:leave>.1}
}

// Local ink shapes are cached. Moving points use paths in portrait space.
export function dockPainter(canvas){
 const c=canvas.getContext('2d')
 const cache=new Map()
 function path(fill,d){
  if(!cache.has(d))cache.set(d,new Path2D(d))
  c.fillStyle=fill;c.fill(cache.get(d))
 }
 function poly(fill,...points){
  c.beginPath()
  for(const p of points)c.lineTo(...p)
  c.closePath();c.fillStyle=fill;c.fill()
 }
 function oval(fill,x,y,rx,ry=rx){
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);c.fillStyle=fill;c.fill()
 }
 function line(color,w,...pts){
  c.lineWidth=w;c.strokeStyle=color;c.beginPath()
  for(const p of pts)c.lineTo(...p)
  c.stroke()
 }
 function local([x,y],angle,fn,sx=1,sy=sx){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(sx,sy);fn();c.restore()
 }
 function segment(a,b,fn){
  local(a,atan2(a[0]-b[0],b[1]-a[1]),fn,1,hypot(b[0]-a[0],b[1]-a[1])/16)
 }
 function jewel(color,p,r){
  local(p,0,()=>{
   oval(ink,0,0,5.3);oval(colors[color][0],0,0,4.55)
   oval(colors[color][1],-.3,-.65,3.86)
   path(colors[color][0],'M0 -3.6L2.6 0 0 3.6 -2.6 0Z')
   path(white,'M0 -2.7L.45 .6 -1.5 .2Z')
   oval(white,-2.15,-2.5,.96)
  },r/5.3)
 }
 function leg(s,i){
  const side=sides[i],{p,a,lift}=s.feet[i]
  const h=s.at(s.hip,side*7,0,s.step*PI)
  const knee=add(lerp(h,p,.44),side*1.4*cos(a)+(2+lift*4)*sin(a),-3*lift)
  line(dark,9,h,knee,add(p,0,-4))
  segment(knee,add(p,0,-2),()=>{
   path(ink,'M-5 0L-3 -4 4 -3 6 2 4 16 -5 16Z')
   path(jade,'M-4 1L0 -2 4 0 2 11 -1 14Z')
   path(shadow,'M-5 2L0 4 5 1 5 4 0 7 -5 5Z')
  })
  local(p,0,()=>{
   const toe=side*2.15*cos(a)+4*sin(a)
   oval(dark,toe*.7,-2,7.1,3.3)
   poly(deep,[-5,-7],[4,-7],[toe+6,-3],[toe+5,0],[toe-6,0],[toe-6,-3])
   poly('#477479',[-4,-6],[3,-6],[toe+4,-3],[toe-4,-3])
   line(ink,1.7,[toe-5,0],[toe+5,0])
  })
 }
 function cape(s,back){
  const {collar:[x,y],yaw,clock}=s
  const wind=(s.wind||0)-4+2*sin(clock*1.9)-5*sin(yaw)
  const wide=.61+.39*abs(cos(yaw))
  local([x-6*sin(yaw),y-5],s.lean*.36,()=>{
   const edge=wind-10*sin(yaw)
   c.beginPath();c.moveTo(-16,1);c.quadraticCurveTo(-25,8,edge-36,44)
   c.bezierCurveTo(edge-23,38,edge-15,53,edge-3,48)
   c.bezierCurveTo(edge+6,44,edge+20,54,edge+32,43)
   c.quadraticCurveTo(23,29,16,0);c.closePath();c.fillStyle=deep;c.fill()
   poly(jade,[-16,6],[edge-33,41],[edge-23,39],[edge-14,43],[-6,39],[edge+10,46],[edge+25,43],[14,3])
   poly('#367d71',[-14,8],[edge-29,39],[edge-21,37])
   poly(ink,[-8,8],[edge-15,45],[edge-6,39],[0,21],[edge+2,46],[edge+16,47],[9,24],[edge+25,43],[edge+29,42],[10,3])
   if(back){
    poly(linen,[edge-30,41],[edge-17,42],[edge-4,45],[edge+12,44],[edge+25,40],[edge+21,44],[edge+10,47],[edge-6,47])
    local([edge*.55,26],0,()=>{
     path(shadow,'M-9 -7L0 -2 9 -7 0 12Z')
     path(white,'M0 -10L4 -3 0 4 -4 -3Z')
     path(jade,'M0 -7L2 -3 0 1 -2 -3Z')
    })
   }
  },wide,1)
 }
 function tunic(s){
  const {yaw,hip,collar}=s,front=cos(yaw)
  const waist=s.at(hip,0,10)
  const a=s.at(collar,0,11)
  const w=14+3*abs(front)
  poly(ink,add(collar,-w,-2),add(collar,w,-2),add(hip,14,3),add(hip,16,10),add(hip,0,15),add(hip,-16,10),add(hip,-14,2))
  poly(jade,add(collar,-w,1),add(collar,w,1),add(hip,12,3),add(hip,12,9),add(hip,0,13),add(hip,-13,9),add(hip,-13,2))
  if(front>0){
   local(waist,0,()=>{
    path(shadow,'M-12 0H12L8 10 0 16 -9 10Z')
    path(linen,'M-10 0H10L6 9 0 13 -7 8Z')
    path(sea,'M-5 0H5L0 11Z')
   },front,1)
  }
  local(hip,0,()=>{
   path(dark,'M-15 -5Q0 -3 15 -5L14 4Q0 7 -14 4Z')
   path('#774032','M-14 -4Q0 -2 14 -4L13 3Q0 6 -13 3Z')
   path(brass,'M-14 -4Q0 -2 14 -4V-2Q0 0 -14 -3Z')
  })
  if(front>0)for(const socket of s.sockets){
   oval(brass,...socket,5*front,5)
   oval(ink,...socket,4.1*front,4.1)
  }
  local(collar,s.lean,()=>{
   path(shadow,'M-22 2Q-19 -9 -10 -8L11 -8Q21 -7 23 3L15 1 14 8 0 16 -14 8 -16 2Z')
   path(linen,'M-22 1Q-17 -10 0 -8Q18 -10 22 1L16 -1Q12 8 0 13Q-12 8 -16 -1Z')
   path(white,'M-21 0Q-15 -10 -4 -7L-12 -4 -14 -1ZM16 -2L7 -7Q19 -8 22 1Z')
  },.77+.23*abs(front),1)
  if(front>0)local(a,0,()=>{
   path('#b58245','M-15 0L0 9 15 0 11 7 0 13 -11 7Z')
   oval(rust,0,11,5.4);oval(brass,0,10.6,4.9);oval(ink,0,10.6,3.6)
   path(shine,'M0 6L2 10 0 15 -2 10Z')
  },front,1)
 }
 function head(s){
  const angle=s.look
  local(s.head,s.tilt,()=>{
   oval(dark,0,0,16.2,15.65)
   oval(deep,-.3,-1.1,15.6,14.3)
   path('#306161','M-14 -5Q-8 -18 6 -13Q-3 -13 -6 -7Z')
   const front=cos(angle)
   for(const side of sides){
    const a=angle+side*PI/2
    if(cos(a)<-.1)continue
    local([sin(a)*15,1],0,()=>{
     oval(dark,0,0,4.7,6);oval(shadow,0,0,3.6,5);oval(brass,0,-1,3.3,3.9);oval(ink,0,0,2.3,3)
    },Math.max(.32,cos(a)),1)
   }
   c.save()
   c.beginPath();c.ellipse(0,0,15.5,15.1,0,0,tau);c.clip()
   if(front>-.45){
    const center=15*sin(angle)
    local([center,0],0,()=>{
     path(dark,'M-16 -3Q0 -8 16 -3L12 9 0 17 -12 9Z')
     path(shadow,'M0 7L2.4 11 0 14 -2.4 11Z')
    },Math.max(.35,front),1)
    for(const side of sides){
     const a=angle+side*.48
     if(cos(a)<=0)continue
     local([14*sin(a),2.3+s.glance],0,()=>{
      path('#347979','M-5 -1L5 -3Q2 5 -4 2Z')
      path(light,'M-5 -1L5 -3Q2 4 -4 2Z')
      path('#ecffe0','M-4 -1L5 -3 2 -1Z')
     },side*cos(a),1-.92*s.blink)
    }
   }
   if(front<-.15){
    local([-13*sin(angle),0],0,()=>{
     path(jade,'M-16 -3Q0 -9 16 -3L16 2Q0 -3 -16 2Z')
     path(brass,'M-16 -4Q0 -10 16 -4V-2Q0 -8 -16 -2Z')
     path(ink,'M-7 7H7L5 10H-5Z')
    },-front,1)
   }
   c.restore()
  })
 }
 function crown({p,yaw,tilt}){
  local(p,tilt,()=>{
   // The eight points share a circular band. Draw its far rim first.
   const sectors=Array.from({length:8},(_,i)=>{
    const angle=i*PI/4+yaw
    const point=(a,r,y)=>[sin(a)*r,cos(a)*2+y]
    const base=point(angle,17,-1)
    const l=point(angle-PI/8,17,-2),r=point(angle+PI/8,17,-2)
    const top=point(angle,21,i===0?-14:i%2?-9:-11)
    return {z:cos(angle),top,base,l,r,i}
   }).sort((a,b)=>a.z-b.z)
   oval(rust,0,-1,17,3.7)
   for(const {z,top,base,l,r} of sectors){
    const bottom=add(base,0,4)
    poly(z<0?rust:brass,l,top,r,bottom)
    poly(z<0?'#c37a35':shine,l,top,bottom)
    if(z>.1)poly(white,top,lerp(top,l,.74),lerp(top,bottom,.68))
   }
   path(rust,'M-17 -2Q0 2 17 -2L16 4Q0 9 -16 4Z')
   path(brass,'M-17 -2Q0 2 17 -2L16 3Q0 7 -16 3Z')
   path(shine,'M-16 1Q-6 4 6 3L-7 5 -15 3Z')
   for(const {z,base,i} of sectors)if(z>0){
    local(base,0,()=>{
     if(i===0){
      path(shadow,'M0 -13L7 0 0 8 -7 0Z')
      path(jade,'M0 -11L5.4 0 0 7 -5.4 0Z')
      path(light,'M0 -9L.3 0 -3.8 -1Z')
      path(sea,'M.3 0L4 0 0 6Z')
     }else path(i%2?rust:jade,'M0 -3L2 0 0 3 -2 0Z')
    },z,1)
   }
  })
 }
 function arm(s,i){
  const side=sides[i],hand=s.hands[i],root=s.shoulders[i]
  const dx=hand[0]-root[0],dy=hand[1]-root[1],d=hypot(dx,dy)
  const reach=sqrt(Math.max(0,16.6**2-d*d/4))
  const bend=side*cos(s.yaw)
  const elbow=add(lerp(root,hand,.5),reach*((.7+.25*clamp(-dy/12))*bend-.22*sin(s.yaw)),reach*(.5-.48*clamp(-dy/14)))
  segment(root,elbow,()=>{
   path(dark,'M-6 -2H6L5 17 -5 17Z')
   path(deep,'M-5 0H5L3 15 -3 14Z')
   path(sea,'M-4 0L-1 1 -3 12Z')
  })
  oval(ink,...elbow,5.35)
  oval(shadow,...elbow,3.3)
  oval(jade,...elbow,2.15)
  local(root,0,()=>{
   path(ink,'M-8 0Q-6 -8 1 -7Q8 -6 9 3L5 9 -6 7Z')
   path(shadow,'M-8 0Q-4 -9 4 -6L9 2 5 7 -7 4Z')
   path(linen,'M-8 0Q-4 -8 3 -6L8 2 3 4 -7 1Z')
   path(white,'M-7 -1Q-2 -8 3 -5L-3 -1Z')
   path(brass,'M-7 3L4 5 8 2 5 7 -6 5Z')
  },side,1)
  segment(elbow,hand,()=>{
   path(ink,'M-4 0L4 -1 7 6 6 16 -6 16 -7 6Z')
   path(jade,'M-3 0L3 0 5 5 4 15 -5 14 -5 5Z')
   path(sea,'M-3 2L0 1 -2 11 -5 8Z')
   path(shadow,'M-6 10L5 8 6 13 -6 15Z')
   path(shine,'M-6 10L5 8 5 10 -6 12Z')
  })
 }
 function hand(s,i){
  local(s.hands[i],s.roll[i],()=>{
   const spread=s.open[i],point=i===1?s.point||0:0
   oval(dark,0,0,5.3,4.5)
   oval(deep,-.3,-.35,4.6,3.7)
   for(let j=0;j<3;j++){
    const x=j*2.6-1.8
    const tip=[x+spread*(j*1.2-.6),-3.2-spread*(1+j*.8)-(j===1?point*8:0)]
    line(dark,3.2,[x,1],tip)
    line(jade,2.1,[x,.1],tip)
    line(mist,1.3,tip,add(tip,0,1))
   }
   line(ink,3.8,[-4,1],[-5-spread,-2-spread])
   line(sea,2.2,[-4,1],[-5-spread,-2-spread])
   path(shadow,'M-3 1L3 1 1 3 -2 3Z')
  },sides[i],1)
 }
 function gull({p,size,t,nod,flap}){
  local(p,0,()=>{
   const wing=sin(t*13)*.9*flap
   for(const x of [-2,1])line(rust,1,[x,1],[x,4],[x-2,4])
   path(ink,'M-8 -4Q-6 -9 -2 -4L5 -2 12 -4 9 1Q0 7 -6 2Z')
   path(linen,'M-8 -4Q-6 -8 -2 -4L5 -2 11 -4 8 0Q1 6 -6 1Z')
   path(white,'M-7 -3Q-5 -7 -2 -4L6 -1 0 1 -6 0Z')
   local([-5,-4],-.54*nod,()=>{
    oval(white,0,0,3.3)
    path(brass,'M-2 -1L-7 1 -2 1Z')
    oval(ink,-1,-.4,.74)
   })
   local([-1,-.5],-flap*.55+wing,()=>{
    path(ink,'M-1 1Q1 -5 7 -3L14 -3Q9 3 0 2Z')
    path('#829d9b','M-1 0Q1 -4 7 -3L11 -2Q6 2 0 1Z')
    path(white,'M0 -1Q2 -4 7 -3L9 -2 3 -2Z')
   },1+flap*.3,1)
  },size)
 }
 function prop(s){
  const o=s.prop
  if(!o||o.pull<=0)return
  c.save()
  if(o.pull<1){
   c.beginPath();c.rect(s.hip[0]+27-9*o.pull,0,100,110);c.clip()
  }
  local(o.p,o.angle,()=>{
   const w=o.half
   if(o.type==='concertina'){
    const edge=w-4
    poly(dark,[-edge,-8],[edge,-8],[edge,8],[-edge,8])
    for(let j=0;j<8;j++){
     const x=-edge+j*edge/4,b=edge/8
     poly('#963e2b',[x,-7],[x+b,-8],[x+2*b,-7],[x+2*b,7],[x+b,8],[x,7])
     poly('#e57e43',[x,-7],[x+b,-8],[x+b,8],[x,7])
    }
    for(const d of sides)local([w*d,0],0,()=>{
     path(dark,'M-5 -9H0L3 -5V6L0 10H-5Z')
     path(shadow,'M-4 -8H0L2 -4V5L0 8H-4Z')
     path(ink,'M-3 -6H0L1 0 -3 5Z')
     for(let j=0;j<3;j++)oval(white,-1.9,-4+2*j,.69)
    },d,1)
   }else if(o.type==='chart'){
    local([0,0],0,()=>{
     path('#805330','M-25 -12L-8 -10 8 -13 25 -10 24 12 8 10 -8 13 -25 11Z')
     path(white,'M-24 -11L-8 -9 8 -12 24 -9 23 11 8 9 -8 12 -24 10Z')
     path(linen,'M-8 -9L8 -12V9L-8 12Z')
     path('#77aaa0','M-23 -10L-12 -8 -14 -5 -9 0 -17 2 -20 8 -23 9ZM23 -8L11 -10 17 -5 14 3 19 4 22 9Z')
     c.setLineDash([1.8,2])
     line(rust,1.1,[-15,6],[-7,3],[-5,-3],[2,-5],[6,1],[12,5])
     c.setLineDash([])
     line('#bd4125',1.8,[9,2],[14,7]);line('#bd4125',1.8,[14,2],[9,7])
     path(ink,'M-1 1L0 4 3 5 0 6 -1 9 -2 6 -5 5 -2 4Z')
    },w/24,1)
   }else if(o.type==='umbrella'){
    const length=13+33*o.lift
    line(ink,2.6,[0,6],[0,-length-3]);line(brass,1.35,[0,5],[0,-length-3])
    local([0,-length],0,()=>{
     const w=4+35*o.open,h=20-5*o.open
     for(let j=-3;j<3;j++){
      const x=w*j/3,X=w*(j+1)/3
      c.beginPath();c.moveTo(0,0)
      c.quadraticCurveTo(x*.75,.6,x,h)
      c.quadraticCurveTo((x+X)/2,h-4*o.open,X,h)
      c.quadraticCurveTo(X*.75,.6,0,0)
      c.fillStyle=['#9f3926','#db6238','#f9aa54','#e26935','#b43d2c','#86332b'][j+3]
      c.fill()
      line(shine,.63,[x,h],[(x+X)/2,h-2*o.open],[X,h])
     }
     oval(brass,0,-.6,1.6)
    })
   }else if(o.type==='glider'){
    c.scale(o.bank,1)
    const wing=10*(.4+.6*abs(o.bank))
    poly('#925328',[-10,-wing],[14,0],[-6,4])
    poly(white,[-11,-wing],[14,0],[-6,1])
    poly(brass,[-6,1],[14,0],[-6,6])
    poly(linen,[-6,1],[14,0],[-12,wing*.65])
    line(rust,.9,[-5,1],[7,.4])
   }
  },o.size||1)
  c.restore()
 }
 function visitors(s,t){
  if(s.butterfly){
   const {p,flap,tilt}=s.butterfly
   local(p,tilt,()=>{
    line(dark,1.6,[0,0],[0,-5])
    for(const d of sides)local([0,-2],0,()=>{
     path(ink,'M0 1Q0 -9 9 -8Q10 -2 6 -1Q9 5 3 4Z')
     path('#ed793c','M1 1Q2 -6 8 -7Q8 -2 4 -1Q7 4 3 3Z')
     path(shine,'M1 0L4 -4 6 -4 3 -1Z')
     oval(white,7,-5.5,.8)
    },d*flap,1)
   })
  }
  for(const {p,a} of s.lights||[]){
   oval('#ffc64529',...p,7*a);oval('#ffd06470',...p,4*a)
   oval('#ffb74a',...p,2.1*a);oval('#ffffce',...p,1.36*a)
  }
  if(s.steam){
   const u=ramp(t,4.92,5.91)
   for(const d of sides)for(let i=0;i<4;i++){
    const p=add(s.head,d*(15+u*24+2*i),1-u*(8+3*i)+sin(i*3))
    oval('#fff4da99',...p,(2+.7*i)*s.steam)
   }
  }
 }
 return function paint(name,t,clock){
  const s=pose(name,t,clock)
  c.setTransform(canvas.width/200,0,0,canvas.height/150,canvas.width*.25,canvas.height*.26)
  c.clearRect(-50,-39,200,150);c.lineCap='round';c.lineJoin='round'
  const front=cos(s.yaw),far=sin(s.yaw)>0?1:0
  const depth=ramp(-front,-.72,-.36),wrap=ramp(-front,-.03,.44)
  const height=s.air||0
  for(const {p,lift} of s.feet)oval('#33252c67',mix(p[0],50,lift*.45),94,9-3*lift-height*.14,2)
  c.save()
  c.translate(50,52-height);c.rotate(s.angle||0);c.translate(-50,-52)
  if(s.bird?.behind)gull(s.bird)
  if(wrap<1)cape(s,false)
  const limb=i=>{arm(s,i);hand(s,i)}
  if(depth>0)limb(far)
  leg(s,far);leg(s,1-far)
  tunic(s)
  if(wrap>0){
   c.globalAlpha=wrap;cape(s,true);c.globalAlpha=1
  }
  if(front>.01)for(let i=0;i<3;i++){
   const p=s.gems[i],w=clamp((front-.01)*2)
   if(w>0)local(p,0,()=>jewel(i,[0,0],4.45),w,1)
  }
  head(s)
  if(depth<1){
   c.globalAlpha=1-depth;limb(far);c.globalAlpha=1
  }
  limb(1-far)
  if(s.prop){
   prop(s)
   if(s.prop.type!=='glider'||s.prop.pull<1)hand(s,1)
   if(['chart','concertina'].includes(s.prop.type))hand(s,0)
  }
  crown(s.crown)
  visitors(s,t)
  c.restore()
  if(s.bird&&!s.bird.behind)gull(s.bird)
 }
}
