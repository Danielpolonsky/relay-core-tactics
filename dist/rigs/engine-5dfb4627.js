export default DATA=>{
// A crew unit as a jointed figure, made by rig/lib. Do not edit: change rig/<id>/spec.json and rebuild.
// One small 3D skeleton; painted parts lie between its projected joints; clips are curves over time (or over ground covered);
// every act starts from the pose and speed of the one before. Hair, capes, tails, wings and tentacles are strands on springs.
const id=DATA.id,sheet=DATA.sheet,tall=DATA.top,MAX=6000
const info={solid:!!DATA.solid,gun:!!DATA.gun,name:DATA.name,order:DATA.order,quad:!!DATA.quad,lift:Math.min(1,DATA.fit.leg*(DATA.amp.walk??1)),wide:DATA.fit.turn>1.15,main:DATA.main,mirror:DATA.mirror,legs:DATA.legs,arms:DATA.arms,attack:DATA.attack.style||'custom',ability:DATA.ability.style||'custom',props:[...DATA.front.props.a,...DATA.front.props.b].map(p=>p.name),strands:DATA.extras.map(e=>e.name+':'+e.kind)}
const rects=DATA.rects // where each part lies in the sheet; for the tests only

const {abs,min,max,sin,cos,sqrt,atan2,hypot,PI,round,floor,sign}=Math,TAU=PI*2,DEG=PI/180
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,soft=v=>(v=clamp(v),v*v*v*(v*(v*6-15)+10))
const GROUND=.4,STEP=.62 // how far down the screen one unit toward the viewer lies, for the body and for the ground walked on

// ---- Channels of a pose. Everything is an offset from the painted stance, in units and radians.
const NAMES=['px','py','pz','pitch','roll','twist','cpitch','croll','ctwist','hpitch','hroll','htwist',
 'ax','ay','az','bx','by','bz','ma','mb','ea','eb','breath','squash','e0','e1','flap','tw','tilt','ox','oy','yaw',
 'fax','fad','fal','fap','fbx','fbd','fbl','fbp']
const C={};NAMES.forEach((n,i)=>C[n]=i)
// An act cut short carries its speed on: the last few units before the edge of the box give way softly, so nothing crosses it.
const EDGE=DATA.edge
const HOLD=Object.fromEntries(DATA.extras.filter(e=>e.hold).map(e=>[e.hold,1]))
const N=NAMES.length,FEET=C.fax
// Body frame: x to screen right when facing us, y up, z forward. Side A holds the main prop and has x < 0; a left-handed unit is
// worked out in a mirror and turned back on the way in and out.

// ---- Curves: monotone cubics through [time, value], or [time, value, slope in, slope out] where a blow breaks the flow.
function curve(keys){
 const n=keys.length,d=[],mi=[],mo=[]
 for(let i=0;i<n-1;i++)d.push((keys[i+1][1]-keys[i][1])/(keys[i+1][0]-keys[i][0]))
 for(let i=0;i<n;i++){
  let m=0;if(i&&i<n-1&&d[i-1]*d[i]>0){const a=keys[i][0]-keys[i-1][0],b=keys[i+1][0]-keys[i][0];m=3*(a+b)/((2*b+a)/d[i-1]+(b+2*a)/d[i])}
  mi.push(keys[i][2]??m);mo.push(keys[i][3]??keys[i][2]??m)
 }
 return t=>{
  if(t<=keys[0][0])return keys[0][1];if(t>=keys[n-1][0])return keys[n-1][1]
  let i=0;while(t>keys[i+1][0])i++
  const h=keys[i+1][0]-keys[i][0],u=(t-keys[i][0])/h,v=1-u
  return v*v*(1+2*u)*keys[i][1]+u*u*(3-2*u)*keys[i+1][1]+h*u*v*(v*mo[i]-u*mi[i+1])
 }
}
const table=o=>Object.entries(o).map(([k,v])=>{if(!(k in C||k in FOOT))throw Error(k);return [k,curve(v)]})
// Feet in clips are given in the body frame: step to the side, step forward, lift, heel up.
const FIT=DATA.fit,X=DATA.extras,LEGS=DATA.legs,ARMS=DATA.arms,MAIN=DATA.main // sizes against Patch, strands, what the body has
const FOOT={Ax:0,Az:1,Al:2,Ap:3,Bx:4,Bz:5,Bl:6,Bp:7}
const A0=DATA.mallet[0],B0=DATA.mallet[1],HANGS=A0===0,GUN=!!DATA.gun,D=d=>GUN?0:(HANGS?min(d,110):d)*DEG-A0,E=d=>GUN?0:HANGS?(180-d)*DEG*.3:d*DEG-A0,S=d=>GUN?d*DEG*.3:d*DEG-B0 // mallet angles: 0 hangs down, 90 forward, 180 up, 270 back

// Seconds in the game's own clip lengths. Angles in radians, distances in board units (5.49 to a phone pixel).
const IDLE=6.2,GAITLIFT=20,HOPLIFT=44,LIMIT=110,MODE=DATA.gait
const TIMES={idle:.42,walk:.3,attack:.3,ability:.4,hit:.26,defeat:.3,spawn:.3,leave:.3}
const LEAVE={attack:.42,ability:.5,hit:1} // share of the time after the blow that is always played out
// Every blow and every order, written once for Patch's build. Any of them can be an attack or an ability: the engine stretches
// the time before and after the beat to the game's clip. Two are full curves; the rest are key poses (degrees for ma/mb).
const ACTIONS={
 overhead:{length:1.02,beat:.375,out:curve([[.24,0],[.375,.36],[.55,.4],[.76,.42],[1.02,0]]),tracks:table({
  // shift back, whip the mallet up behind the head, step in, bring it down, sink into the blow, straighten
  pz:[[0,0],[.19,-9],[.375,15],[.46,18],[.92,0]],py:[[0,0],[.1,-6],[.22,-2],[.375,-14],[.46,-18],[.72,-4],[.95,0]],
  pitch:[[0,0],[.21,-.1],[.375,.2],[.46,.23],[1,0]],twist:[[0,0],[.21,-.14],[.375,.08],[.5,.1],[.95,0]],
  cpitch:[[0,0],[.18,-.1],[.375,.2],[.47,.31],[.98,0]],ctwist:[[0,0],[.21,-.19],[.375,.14],[.47,.18],[.95,0]],croll:[[0,0],[.21,.1],[.375,-.08],[.5,-.08],[.9,0]],
  hpitch:[[0,0],[.2,.16],[.375,-.16],[.47,-.06],[.62,-.2],[.95,0]],htwist:[[0,0],[.21,.32],[.375,-.14],[.5,-.16],[.95,0]],
  ax:[[0,0],[.17,2],[.375,25],[.5,30],[1,0]],ay:[[0,0],[.205,52],[.375,36],[.47,24],[.68,25],[1.02,0]],az:[[0,0],[.15,8],[.375,56],[.47,58],[.68,45],[1.02,0]],
  ma:[[0,0],[.23,D(201)],[.265,D(203)],[.375,D(62),-26,-1.2],[.42,D(59)],[.5,D(68)],[1.02,0,1.3]],mb:[[0,0],[.22,S(-9)],[.375,S(6)],[.55,S(4)],[.95,0]],
  ea:[[0,0],[.2,-.5],[.375,0],[.95,0]],
  bx:[[0,0],[.2,-6],[.42,12],[.95,0]],by:[[0,0],[.19,24],[.42,12],[.95,0]],bz:[[0,0],[.2,27],[.44,-20],[.6,-19],[.95,0]],
  Bz:[[0,0],[.14,0],[.33,24],[.62,24],[.86,0]],Bl:[[.14,0],[.235,13],[.33,0],[.62,0],[.74,9],[.86,0]],
  Az:[[0,0],[1,0]],Ap:[[.2,0],[.36,.3],[.56,.3],[.8,0]],
  breath:[[0,0],[.2,.05],[.375,-.02],[.7,0]]})},
 tap:{length:1.35,beat:.63,out:curve([[.44,0],[.63,.24],[.9,.24],[1.3,0]]),tracks:table({
  // dip, raise the mallet high on tiptoe, then one light, exact tap at arm's length; the free hand steadies
  pz:[[0,0],[.3,-6],[.63,12],[.85,12],[1.25,0]],py:[[0,0],[.13,-11],[.42,-1],[.63,-8],[.74,-6],[1.2,0]],
  pitch:[[0,0],[.35,-.06],[.63,.1],[.9,.09],[1.25,0]],twist:[[0,0],[.35,-.12],[.63,.1],[.9,.1],[1.25,0]],
  cpitch:[[0,0],[.13,.1],[.42,-.12],[.63,.12],[.9,.1],[1.25,0]],ctwist:[[0,0],[.38,-.2],[.63,.12],[.9,.11],[1.28,0]],
  hpitch:[[0,0],[.13,.14],[.42,-.14],[.63,.1],[.95,.06],[1.25,0]],htwist:[[0,0],[.4,.26],[.63,-.16],[.95,-.14],[1.28,0]],
  ax:[[0,0],[.13,2],[.42,4],[.63,22],[.9,22],[1.27,0]],ay:[[0,0],[.13,-5],[.45,70],[.63,58],[.9,57],[1.28,0]],az:[[0,0],[.13,8],[.42,22],[.63,66],[.9,60],[1.26,0]],
  ma:[[0,0],[.13,D(170)],[.42,D(196)],[.48,D(197)],[.63,D(98),-9,2],[.7,D(112)],[.8,D(104)],[.92,D(107)],[1.33,0]],mb:[[0,0],[.42,S(-4)],[.63,S(2)],[.95,S(2)],[1.29,0]],
  bx:[[0,0],[.4,-4],[.63,-14],[.9,-14],[1.25,0]],by:[[0,0],[.13,6],[.4,34],[.63,46],[.9,44],[1.25,0]],bz:[[0,0],[.13,6],[.4,34],[.63,50],[.9,48],[1.25,0]],
  Bz:[[0,0],[.3,0],[.55,16],[.95,16],[1.2,0]],Bl:[[.3,0],[.425,8],[.55,0],[.95,0],[1.075,6],[1.2,0]],
  breath:[[0,0],[.42,.06],[.63,0],[.95,.03],[1.25,0]]})},

 // ---- blows with the main hand
 slash:{length:1.02,beat:.375,out:.5,hard:['ma','ax'],keys:[
  [.21,{pz:-7,py:-5,twist:-.18,ctwist:-.3,cpitch:-.06,croll:.08,htwist:.34,ax:-14,ay:44,az:-2,ma:196,mb:-46,bx:-4,by:16,bz:24,e0:-.4}],
  [.375,{pz:15,py:-13,twist:.12,ctwist:.26,cpitch:.18,croll:-.05,htwist:-.2,ax:32,ay:34,az:52,ma:88,mb:20,bx:8,by:14,bz:-14,Bz:22,e0:1}],
  [.5,{pz:16,py:-14,twist:.14,ctwist:.32,cpitch:.2,ax:38,ay:26,az:48,ma:74,mb:30}],[.62,{Bz:22,bz:-12}]]},
 thrust:{length:1.02,beat:.375,hard:['az','pz'],keys:[
  [.21,{pz:-14,py:-9,twist:-.2,ctwist:-.26,cpitch:-.04,htwist:.36,ax:-2,ay:26,az:-18,ma:100,mb:-4,bx:4,by:26,bz:36,e0:-.4}],
  [.375,{pz:24,py:-14,twist:.12,ctwist:.22,cpitch:.2,hpitch:-.12,htwist:-.2,ax:20,ay:42,az:68,ma:90,mb:0,bx:4,by:10,bz:-20,Bz:26,e0:1}],
  [.5,{pz:22,py:-14,cpitch:.2,az:60,ay:40,ma:92,Bz:26,bz:-18}]]},
 jab:{length:.95,beat:.34,hard:['az','pz'],keys:[
  [.18,{pz:-11,py:-7,twist:-.2,ctwist:-.36,cpitch:-.05,croll:.05,htwist:.42,ax:-12,ay:36,az:-22,ma:150,mb:-14,bx:6,by:42,bz:38,e0:-.4}],
  [.34,{pz:21,py:-10,twist:.16,ctwist:.38,cpitch:.18,croll:-.05,htwist:-.3,ax:24,ay:56,az:74,ma:112,mb:-4,bx:2,by:34,bz:12,Bz:20,e0:1}],
  [.45,{pz:17,py:-9,cpitch:.17,az:62,ay:54,by:32,bz:14,Bz:20}]]},
 uppercut:{length:1.05,beat:.39,hard:['ay'],keys:[
  [.22,{pz:-6,py:-20,pitch:.12,cpitch:.14,ctwist:-.28,htwist:.3,ax:-2,ay:-6,az:-14,ma:140,bx:4,by:34,bz:32,e0:-.4}],
  [.39,{pz:14,py:3,pitch:-.02,cpitch:-.12,ctwist:.28,hpitch:-.12,htwist:-.22,ax:18,ay:78,az:56,ma:150,bx:2,by:16,bz:-6,Bz:18,Ap:.3,e0:1}],
  [.52,{pz:12,py:2,cpitch:-.1,ay:74,az:46,Bz:18}]]},
 // ---- at range. The prop points at the target; the kick comes after the beat
 aim:{length:1.1,beat:.4,keys:[
  [.24,{pz:-5,py:-8,twist:-.06,ctwist:-.12,cpitch:.03,hroll:.06,hpitch:.05,ax:14,ay:54,az:46,ma:92,mb:2,bx:-14,by:54,bz:50}],
  [.4,{pz:-4,py:-9,twist:-.06,ctwist:-.12,cpitch:.05,hroll:.07,hpitch:.06,ax:14,ay:56,az:52,ma:90,mb:2,bx:-14,by:56,bz:54,e0:0}],
  [.48,{pz:-14,py:-10,cpitch:-.08,ay:62,az:34,ma:104,by:58,bz:40,e0:1}],[.66,{pz:-6,cpitch:.02,ay:54,az:46,ma:92,by:52,bz:46}]]},
 hurl:{length:1.1,beat:.42,hard:['az'],keys:[
  [.24,{pz:-12,py:-8,twist:-.2,ctwist:-.32,cpitch:-.12,htwist:.4,ax:-10,ay:74,az:-10,ma:214,mb:-14,bx:4,by:36,bz:44,e0:-.4}],
  [.42,{pz:18,py:-8,twist:.14,ctwist:.3,cpitch:.18,htwist:-.24,ax:16,ay:80,az:62,ma:118,mb:0,bx:4,by:14,bz:-12,Bz:24,e0:1}],
  [.56,{pz:18,py:-10,cpitch:.24,ay:50,az:60,ma:84,Bz:24}]]},
 cast:{length:1.2,beat:.44,keys:[
  [.24,{pz:-8,py:-7,cpitch:-.05,ctwist:-.2,htwist:.22,ax:6,ay:30,az:14,ma:168,mb:-10,bx:4,by:18,bz:10,e0:-.4}],
  [.44,{pz:12,py:-3,cpitch:.09,ctwist:.18,htwist:-.14,hpitch:-.05,ax:18,ay:64,az:62,ma:128,mb:-2,bx:-2,by:24,bz:18,Bz:14,e0:1}],
  [.66,{pz:10,py:-4,cpitch:.08,ay:60,az:56,ma:134,by:22,bz:16,Bz:14,e0:.8}]]},
 // ---- orders
 raise:{length:1.35,beat:.63,keys:[
  [.2,{py:-13,cpitch:.13,hpitch:.16,ay:-4,az:12,ma:172,by:2,bz:14,e0:-.5}],
  [.63,{py:1,pz:4,cpitch:-.1,hpitch:-.2,ax:4,ay:98,az:26,ma:176,mb:-4,bx:10,by:34,bz:18,breath:.05,Ap:.12,Bp:.12,e0:1}],
  [.88,{py:0,cpitch:-.08,hpitch:-.16,ay:92,az:26,by:30,bz:18,e0:.8}]]},
 guard:{length:1.3,beat:.5,keys:[
  [.22,{py:4,cpitch:-.08,ay:30,az:20,by:32,bz:20,ma:182,e0:-.4}],
  [.5,{py:-22,pz:7,pitch:.08,cpitch:.13,hpitch:-.1,ax:24,ay:36,az:46,ma:168,mb:10,bx:-20,by:40,bz:50,Bz:14,e0:1}],
  [.9,{py:-20,pz:7,cpitch:.12,ax:24,ay:36,az:45,bx:-20,by:39,bz:48,Bz:14,e0:.9}]]},
 give:{length:1.3,beat:.56,keys:[
  [.24,{py:-8,cpitch:.08,ctwist:-.1,hpitch:.1,ax:18,ay:26,az:22,ma:160,bx:-18,by:28,bz:24,e0:-.3}],
  [.56,{pz:12,py:-5,cpitch:.13,hpitch:-.04,ax:18,ay:48,az:62,ma:130,mb:0,bx:-18,by:48,bz:60,Bz:14,e0:1}],
  [.86,{pz:11,py:-6,cpitch:.12,ax:18,ay:45,az:57,bx:-18,by:45,bz:55,Bz:14,e0:.8}]]},
 push:{length:1.2,beat:.46,hard:['az','bz'],keys:[
  [.25,{pz:-13,py:-13,cpitch:-.05,hpitch:.08,ax:14,ay:44,az:12,ma:160,bx:-14,by:44,bz:12,e0:-.5}],
  [.46,{pz:20,py:-11,cpitch:.19,hpitch:-.14,ax:14,ay:56,az:66,ma:122,bx:-14,by:56,bz:66,Bz:26,e0:1}],
  [.68,{pz:18,py:-12,cpitch:.17,ay:52,az:60,by:52,bz:60,Bz:26,e0:.8}]]},
 pull:{length:1.36,beat:.7,keys:[
  [.3,{pz:14,py:-8,cpitch:.17,ctwist:.14,ax:18,ay:52,az:66,ma:100,bx:-14,by:50,bz:56,Bz:20,e0:1}],[.46,{pz:15,py:-9,cpitch:.18,ay:50,az:64,by:50,bz:56,Bz:20,e0:1}],
  [.7,{pz:-15,py:-15,pitch:-.05,cpitch:-.16,ctwist:-.22,hpitch:.08,ax:2,ay:32,az:8,ma:142,bx:-2,by:32,bz:12,Bz:20,e0:-.6}],
  [.9,{pz:-13,py:-14,cpitch:-.12,ay:30,az:10,by:30,bz:12,Bz:20}]]},
 slam:{length:1.36,beat:.66,out:.1,hard:['ay','by','py','ma'],keys:[
  [.2,{py:-15,cpitch:.13,ay:4,az:14,ma:174,by:4,bz:14}],[.44,{py:5,pz:-4,cpitch:-.15,hpitch:-.1,ax:10,ay:86,az:18,ma:198,mb:-4,bx:-10,by:86,bz:18,Ap:.2,Bp:.2,e0:-.8}],
  [.66,{py:-30,pz:12,pitch:.12,cpitch:.29,hpitch:-.2,ax:22,ay:16,az:52,ma:52,bx:-22,by:16,bz:52,e0:1}],[.86,{py:-28,pz:12,cpitch:.27,ay:16,az:48,by:16,bz:48}]]},
 plant:{length:1.3,beat:.6,hard:['ay'],keys:[
  [.28,{py:0,cpitch:-.08,ctwist:-.12,hpitch:.06,ax:8,ay:60,az:26,ma:180,mb:-4,bx:4,by:14,bz:10,e0:-.5}],
  [.6,{py:-29,pz:8,pitch:.12,cpitch:.27,hpitch:.08,ax:16,ay:8,az:52,ma:174,mb:0,bx:0,by:16,bz:16,Bz:12,e0:1}],
  [.86,{py:-26,pz:8,cpitch:.24,ay:10,az:46,bz:14,Bz:12}]]},
 point:{length:1.2,beat:.48,hard:['az'],keys:[
  [.24,{pz:-6,py:-5,ctwist:-.2,htwist:.24,ax:0,ay:42,az:-4,ma:178,bx:2,by:10,bz:10,e0:-.4}],
  [.48,{pz:12,py:-5,ctwist:.22,cpitch:.08,htwist:-.18,hpitch:-.05,ax:14,ay:72,az:66,ma:104,mb:0,bx:4,by:8,bz:-8,Bz:16,e0:1}],
  [.76,{pz:11,py:-5,cpitch:.07,ay:70,az:62,ma:108,Bz:16,e0:.9}]]},
 dash:{length:1.05,beat:.36,keys:[
  [.2,{pz:-9,py:-22,pitch:.12,cpitch:.16,hpitch:-.16,ay:14,az:-20,ma:200,by:16,bz:-22,squash:.03,e0:-.6}],
  [.36,{pz:22,py:-6,pitch:.2,cpitch:.16,hpitch:-.24,ax:4,ay:30,az:28,ma:160,by:22,bz:-28,Bz:24,Ap:.35,squash:-.02,e0:1}],
  [.6,{pz:16,py:-12,pitch:.13,cpitch:.1,hpitch:-.14,ay:20,az:16,by:16,bz:-10,Bz:20}]]},
 // ---- the body itself: jaws, horns, shells, wings, tentacles (e0 opens or whips the strands that ask for it)
 bite:{length:1.0,beat:.375,hard:['pz','cpitch'],keys:[
  [.2,{pz:-20,py:-9,pitch:-.1,cpitch:-.16,hpitch:-.2,ax:-6,ay:18,az:-14,bx:6,by:18,bz:-14,squash:.03,e0:-.8}],
  [.375,{pz:32,py:-9,pitch:.16,cpitch:.26,hpitch:.1,ax:6,ay:28,az:34,bx:-6,by:28,bz:34,Bz:22,squash:-.03,e0:1}],
  [.5,{pz:27,py:-11,pitch:.14,cpitch:.24,ay:24,az:28,by:24,bz:28,Bz:22,e0:.4}]]},
 whip:{length:1.05,beat:.39,hard:['e0'],keys:[
  [.22,{pz:-10,py:-6,twist:-.3,ctwist:-.14,croll:-.08,htwist:.3,ay:16,by:20,bz:10,e0:-1}],
  [.39,{pz:13,py:-8,twist:.24,ctwist:.14,cpitch:.1,croll:.06,htwist:-.26,ax:10,ay:36,az:44,bx:0,by:24,bz:-8,e0:1.2}],
  [.55,{pz:11,py:-8,twist:.22,cpitch:.08,ay:32,az:38,e0:1}]]},
 burst:{length:1.2,beat:.5,hard:['breath'],keys:[
  [.3,{py:-14,cpitch:.1,ax:14,ay:12,az:16,bx:-14,by:12,bz:16,breath:-.05,squash:.09,e0:-1}],
  [.5,{py:4,cpitch:-.08,hpitch:-.14,ax:-26,ay:48,az:10,bx:26,by:48,bz:10,breath:.13,squash:-.06,e0:1.2}],
  [.72,{py:0,ax:-22,ay:40,bx:22,by:40,breath:.07,squash:-.02,e0:.8}]]},

 // ---- blows with something that is carried, not swung by its handle: shield, sack, wheel, spool, acorn (tw turns it in the hand)
 bash:{length:1.02,beat:.375,out:.4,hard:['ax','az','tw'],keys:[
  [.22,{pz:-13,py:-8,twist:-.26,ctwist:-.44,cpitch:-.08,croll:.1,htwist:.5,ax:-34,ay:52,az:-34,tw:-.85,bx:-4,by:26,bz:34}],
  [.375,{pz:24,py:-13,twist:.2,ctwist:.42,cpitch:.2,croll:-.08,htwist:-.36,hpitch:-.08,ax:42,ay:34,az:74,tw:.75,bx:8,by:14,bz:-26,Bz:24}],
  [.5,{pz:23,py:-14,twist:.2,ctwist:.44,cpitch:.2,ax:46,ay:24,az:66,tw:.9,Bz:24}],[.64,{ctwist:.2,ax:24,ay:18,az:44,tw:.35,Bz:24}]]},
 fling:{length:1.1,beat:.41,out:.2,hard:['az','tw'],keys:[
  [.23,{pz:-11,py:-10,twist:-.16,ctwist:-.34,cpitch:-.02,croll:.06,htwist:.38,ax:-22,ay:16,az:-24,tw:-.6,bx:4,by:22,bz:22}],
  [.41,{pz:19,py:-5,twist:.12,ctwist:.32,cpitch:.1,croll:-.05,htwist:-.26,hpitch:-.05,ax:24,ay:68,az:72,tw:.5,by:14,bz:-10,Bz:20}],
  [.58,{pz:17,py:-6,ctwist:.28,cpitch:.09,ay:62,az:64,tw:.3,Bz:20}]]},
 // ---- a rifle: rests across the body, swings to the target with the front shoulder leading (fw: 0 across, 1 at the target; gp: muzzle up, degrees)
 fire:{length:1.1,beat:.4,keys:[
  [.24,{pz:-3,py:-7,twist:-.24,ctwist:-.5,cpitch:.04,htwist:.62,hroll:.06,hpitch:.04,ax:18,ay:20,az:6,fw:1,gp:0,Bz:16}],
  [.4,{pz:-1,py:-9,twist:-.24,ctwist:-.52,cpitch:.06,htwist:.66,hroll:.07,hpitch:.05,ax:18,ay:22,az:10,fw:1,gp:0,Bz:16}],
  [.47,{pz:-14,py:-9,ctwist:-.46,cpitch:-.09,htwist:.58,ax:16,ay:25,az:-3,fw:1,gp:13,Bz:16}],[.62,{pz:-7,cpitch:.02,ctwist:-.44,ax:16,ay:22,az:4,fw:.92,gp:2,Bz:16}],[.84,{fw:.4}]]},
 snipe:{length:1.4,beat:.66,keys:[
  [.2,{fw:.34}],[.44,{py:-20,pz:-2,twist:-.24,ctwist:-.5,cpitch:.1,htwist:.62,hroll:.08,hpitch:.07,ax:18,ay:22,az:8,fw:1,gp:0,Bz:22,Az:-8}],
  [.66,{py:-24,pz:0,twist:-.24,ctwist:-.52,cpitch:.13,htwist:.66,hroll:.1,hpitch:.08,ax:18,ay:24,az:11,fw:1,gp:-1,Bz:22,Az:-8}],
  [.74,{py:-17,pz:-19,ctwist:-.42,cpitch:-.12,htwist:.54,ax:14,ay:28,az:-6,fw:1,gp:17,Bz:22,Az:-8}],[.96,{py:-12,pz:-7,cpitch:.02,ctwist:-.42,ax:16,ay:22,az:4,fw:.85,gp:2,Bz:20,Az:-6}],[1.16,{fw:.36}]]},
 // ---- a hand on a wing, by what it holds (tw turns the held thing in the hand; minus is outward)
 knell:{length:1.05,beat:.38,hard:['az'],keys:[
  [.21,{pz:-8,py:-5,ctwist:-.24,cpitch:-.06,htwist:.24,ax:-8,ay:66,az:-14,tw:-.6,e0:1.2}],
  [.38,{pz:18,py:-12,ctwist:.24,cpitch:.18,htwist:-.18,hpitch:-.08,ax:14,ay:26,az:64,tw:.55,Bz:20,e0:-.6}],
  [.52,{pz:17,py:-12,cpitch:.17,ay:28,az:58,tw:-.4,Bz:20}],[.68,{tw:.2}]]},
 ring:{length:1.4,beat:.6,keys:[
  [.24,{py:-8,cpitch:.05,ax:-6,ay:74,az:14,tw:-.4,hpitch:-.08}],[.42,{py:-2,croll:.05,ay:88,az:20,tw:.5}],
  [.6,{py:0,pz:5,cpitch:-.06,croll:-.05,hpitch:-.16,ax:-4,ay:92,az:24,tw:-.6,breath:.04,e0:1.4}],[.77,{croll:.04,ay:90,tw:.5}],[.94,{py:-1,croll:0,ay:84,az:22,tw:-.32,e0:1}],[1.1,{tw:.14}]]},
 toss:{length:1.05,beat:.4,hard:['ay'],keys:[
  [.22,{pz:-8,py:-16,cpitch:.12,ctwist:-.24,croll:.06,htwist:.24,ax:10,ay:-10,az:-6,tw:.2,e0:-.5}],
  [.4,{pz:14,py:-3,cpitch:.02,ctwist:.24,croll:-.05,htwist:-.2,ax:4,ay:62,az:52,tw:-.75,Bz:18,e0:1.6}],
  [.56,{pz:13,py:-4,ctwist:.2,ay:66,az:46,tw:-.6,Bz:18,e0:1.2}]]},
 pour:{length:1.35,beat:.6,keys:[
  [.26,{py:-3,cpitch:-.05,hpitch:-.08,ax:8,ay:62,az:16,tw:.08,e0:.6}],
  [.6,{pz:12,py:-9,cpitch:.13,croll:-.06,hpitch:.08,htwist:-.1,ax:2,ay:54,az:54,tw:-.95,Bz:14,e0:1.6}],
  [.92,{pz:11,py:-9,cpitch:.12,croll:-.05,hpitch:.07,ax:-8,ay:50,az:50,tw:-1,Bz:14,e0:1.3}]]},
 flash:{length:1.1,beat:.4,hard:['az'],keys:[
  [.22,{pz:-10,py:-7,ctwist:-.22,cpitch:.05,htwist:.22,ax:12,ay:30,az:10,tw:.35,e0:-.6}],
  [.4,{pz:16,py:-8,ctwist:.24,cpitch:.1,htwist:-.18,ax:10,ay:50,az:68,tw:-.2,Bz:20,e0:1.4}],
  [.6,{pz:15,py:-8,cpitch:.09,ay:48,az:62,tw:-.12,Bz:20,e0:1}]]},
 sight:{length:1.4,beat:.66,keys:[
  [.32,{pz:-3,py:-7,cpitch:.07,hroll:.12,hpitch:.08,htwist:.1,ax:18,ay:64,az:34,tw:.3}],[.46,{pz:-3,py:-7,hroll:.12,hpitch:.08,htwist:.08,ax:18,ay:66,az:36,tw:-.25}],
  [.66,{pz:11,py:-5,cpitch:.06,ctwist:.16,hroll:0,hpitch:-.06,htwist:-.14,ax:2,ay:74,az:58,tw:0,Bz:14,e0:1.2}],[.95,{pz:10,py:-5,cpitch:.05,ay:72,az:54,Bz:14,e0:1}]]},
 drop:{length:1.1,beat:.42,hard:['ay','py'],keys:[
  [.24,{pz:-6,py:3,cpitch:-.1,ctwist:-.14,hpitch:-.08,ax:2,ay:80,az:10,tw:-.25,e0:1.4}],
  [.42,{pz:15,py:-20,cpitch:.22,ctwist:.14,hpitch:-.12,ax:16,ay:8,az:58,tw:.25,Bz:18,e0:-.6}],
  [.58,{pz:14,py:-18,cpitch:.2,ay:10,az:54,tw:.12,Bz:18}]]},
 still:{length:1.45,beat:.6,keys:[
  [.26,{py:-13,cpitch:.12,hpitch:.14,ax:12,ay:16,az:18,tw:.25,e0:-.7}],
  [.6,{pz:4,py:2,cpitch:-.07,hpitch:-.12,ax:-2,ay:80,az:28,tw:-1.15,breath:.05,e0:2}],
  [1,{pz:4,py:2,cpitch:-.07,hpitch:-.12,ax:-2,ay:80,az:28,tw:-1.15,breath:.05,e0:2}]]},
 // ---- wings with nothing in them
 gust:{length:1.05,beat:.4,hard:['e0'],keys:[
  [.23,{pz:-12,py:2,cpitch:-.14,hpitch:-.06,squash:-.02,e0:2.6}],
  [.4,{pz:20,py:-11,pitch:.08,cpitch:.18,hpitch:-.16,Bz:20,squash:.03,e0:-1.4}],[.56,{pz:18,py:-10,cpitch:.15,Bz:20,e0:-.7}]]},
 stoop:{length:1.35,beat:.62,hard:['py'],keys:[
  [.22,{py:-14,cpitch:.1,hpitch:.1,e0:-.8,squash:.04}],[.44,{py:14,pz:2,cpitch:-.12,hpitch:-.1,e0:2.8,squash:-.03}],
  [.62,{py:-25,pz:10,pitch:.1,cpitch:.2,hpitch:-.18,squash:.04,e0:-1.1}],[.92,{py:-23,pz:10,cpitch:.18,hpitch:-.16,squash:.03,e0:-.9}]]},
 flare:{length:1.05,beat:.4,hard:['breath'],keys:[
  [.23,{pz:-9,py:-12,cpitch:.16,ctwist:-.18,hpitch:.12,breath:-.04,e0:-1.2}],
  [.4,{pz:26,py:0,cpitch:-.06,ctwist:.1,hpitch:-.06,Bz:18,breath:.12,e0:1.9}],[.58,{pz:23,py:-1,cpitch:-.05,Bz:18,breath:.07,e0:1.6}]]},
 bless:{length:1.45,beat:.64,keys:[
  [.28,{py:-9,cpitch:.15,hpitch:.2,e0:-1.3}],[.64,{py:3,pz:4,cpitch:-.08,hpitch:-.18,breath:.07,e0:2.5}],
  [.92,{py:-4,pz:6,cpitch:.1,hpitch:.1,breath:.04,e0:2.1}],[1.1,{cpitch:.08,hpitch:.08,e0:1.4}]]},
}
const ANGLES=new Set(['ma','mb'])
// Key poses to curves. {beat, length, out, end, hard, keys:[[time,{channel:value,...}],...]}: a channel starts at 0, passes its keys and
// is back at 0 at `end`. Channels in `hard` run into the beat at speed and stop dead there: that is what makes a blow land.
function poses(K){
 const o={},end=K.end??K.length*.93,hard=new Set(K.hard||[])
 for(const [t,p] of K.keys)for(const k in p)k==='fw'?(o.mb||=[[0,0]]).push([t,-B0*p[k]]):k==='gp'?(o.ma||=[[0,0]]).push([t,p[k]*DEG]):(o[k]||=[[0,0]]).push([t,ANGLES.has(k)?(k==='ma'?D(p[k]):S(p[k])):p[k]])
 for(const k in o){const a=o[k];if(a.at(-1)[0]<end)a.push([end,0]);if(hard.has(k)){const i=a.findIndex(q=>q[0]===K.beat);if(i>0){const m=(a[i][1]-a[i-1][1])/(a[i][0]-a[i-1][0]);a[i]=[...a[i].slice(0,2),m*1.5,0]}}}
 const w=K.out||0,b=K.beat;return {length:K.length,beat:b,out:curve([[0,0],[b*.65,0],[b,w],[Math.min(b+.35,end-.1),w],[end,0]]),tracks:table(o)}
}
const ACTION=a=>{const K=a.keys?a:ACTIONS[a.style];if(!K)throw Error('no action '+a.style);return K.tracks?K:poses(K)}
const CLIPS={
 attack:ACTION(DATA.attack),ability:ACTION(DATA.ability),
 hit:{length:.62,tracks:table({
  pz:[[0,0,0,-260],[.1,-17],[.3,-10],[.56,0]],py:[[0,0],[.12,-13],[.32,-5],[.58,0]],
  pitch:[[0,0,0,-2],[.1,-.13],[.3,.03],[.58,0]],cpitch:[[0,0,0,-4],[.1,-.3],[.3,.08],[.46,-.02],[.6,0]],croll:[[0,0],[.1,.1],[.32,-.03],[.6,0]],ctwist:[[0,0],[.1,-.3],[.34,.06],[.6,0]],
  hpitch:[[0,0],[.12,-.3],[.3,.18],[.46,-.03],[.6,0]],htwist:[[0,0],[.1,.3],[.34,0],[.6,0]],hroll:[[0,0],[.1,-.13],[.32,.04],[.6,0]],
  ax:[[0,0],[.11,-14],[.6,0]],ay:[[0,0],[.12,20],[.34,-2],[.6,0]],az:[[0,0],[.12,26],[.36,4],[.6,0]],
  bx:[[0,0],[.11,-8],[.6,0]],by:[[0,0],[.19,26],[.33,22],[.6,0]],bz:[[0,0],[.19,26],[.33,19],[.6,0]],
  ma:[[0,0],[.13,E(158)],[.34,E(188)],[.6,0]],mb:[[0,0],[.13,S(-32)],[.36,S(-13)],[.6,0]],
  Az:[[0,0],[.03,0],[.15,-20],[.34,-20],[.54,0]],Al:[[.03,0],[.09,9],[.15,0],[.34,0],[.44,8],[.54,0]],squash:[[0,0],[.1,.03],[.4,0]]})},
 defeat:{melt:1.32,length:1.75,tracks:table({
  // jolt, knees go, the mallet drops across, and over backwards; one small settle
  pz:[[0,0,0,-150],[.12,-13],[.45,-8],[.9,0]],py:[[0,0],[.12,-10],[.5,-46],[.62,-48],[.98,-9],[1.1,-9]],
  pitch:[[0,0],[.12,-.12],[.42,.12],[.85,0]],cpitch:[[0,0],[.12,-.24],[.42,.26],[.85,-.06],[1.02,.02],[1.12,0]],croll:[[0,0],[.4,.1],[.95,.04]],ctwist:[[0,0],[.12,-.2],[.5,.1],[1,0]],
  hpitch:[[0,0],[.12,-.26],[.42,.34],[.85,-.08],[1.0,.08],[1.13,0]],hroll:[[0,0],[.42,.14],[.9,-.2],[1.02,-.1],[1.12,-.12]],
  tilt:[[0,0],[.15,-.05],[.4,-.12],[.95,-1.47,-1.6,.5],[1.03,-1.43],[1.13,-1.46]],ox:[[0,0],[.36,6],[.95,112],[1.12,116]],oy:[[0,0],[.42,0],[.95,20,0,30],[1.02,23],[1.11,20]],
  ax:[[0,0],[.14,-8],[.5,4],[1.02,20]],ay:[[0,0],[.14,18],[.5,8],[.95,12],[1.1,10]],az:[[0,0],[.12,16],[.5,18],[.95,0]],
  ma:[[0,0],[.2,E(183)],[.76,E(84)],[1.1,E(26)],[1.2,E(24)]],mb:[[0,0],[.14,S(-22)],[.5,S(-18)],[1.04,S(12)]],
  bx:[[0,0],[.12,10],[.5,4],[.95,22],[1.1,20]],by:[[0,0],[.16,26],[.5,8],[.95,34],[1.1,30]],bz:[[0,0],[.16,24],[.5,22],[.95,0]],
  Az:[[0,0],[.5,0],[.98,8]],Bz:[[0,0],[1,0]],Bl:[[0,0],[.55,0],[.95,16],[1.1,13]],Al:[[0,0],[.6,0],[.95,3]]})},
 spawn:{length:1.25,land:.74,tracks:table({
  // knees tucked, mallet high; drops, lands heavily through the knees, stands up into the rest pose
  oy:[[0,36],[.3,44],[.44,42],[.74,0,-300,0]],py:[[0,-26],[.5,-20],[.74,-7,40,-260],[.885,-30],[1.07,3],[1.2,0]],
  Al:[[0,26],[.5,24],[.7,0]],Bl:[[0,14],[.5,14],[.7,0]],Ap:[[0,.5],[.5,.4],[.7,0]],
  pitch:[[0,.1],[.5,.04],[.74,.05],[.86,.2],[1.08,-.02],[1.22,0]],cpitch:[[0,.12],[.5,-.08],[.74,0],[.87,.22],[1.08,-.05],[1.23,0]],hpitch:[[0,.16],[.5,.1],[.74,.12],[.88,-.22],[1.1,.04],[1.24,0]],
  ax:[[0,2],[.5,-6],[.86,-6],[1.2,0]],ay:[[0,20],[.45,38],[.74,38],[.95,7],[1.1,4],[1.22,0]],az:[[0,14],[.45,16],[.88,18],[1.2,0]],
  bx:[[0,0],[.5,20],[.74,28],[.92,10],[1.2,0]],by:[[0,20],[.5,34],[.74,40],[.97,6],[1.2,0]],bz:[[0,22],[.5,12],[.9,18],[1.2,0]],
  ma:[[0,E(176)],[.45,E(194)],[.74,E(188)],[1.02,E(170)],[1.14,E(181)],[1.24,0]],mb:[[0,S(-20)],[.5,S(-13)],[.92,S(-25)],[1.1,S(-15)],[1.24,0]],
  squash:[[0,-.015],[.6,-.03],[.74,-.03],[.84,.07],[1.02,-.015],[1.16,0]]})},
}
if(DATA.fall==='sink')CLIPS.defeat={melt:1.32,length:1.75,tracks:table({
 pz:[[0,0,0,-120],[.12,-10],[.6,0]],py:[[0,0],[.14,12],[.55,-24],[.9,-30],[1.15,-30]],cpitch:[[0,0],[.13,-.2],[.5,.12],[1,.05]],croll:[[0,0],[.3,.12],[.7,-.06],[1.05,.04]],
 hpitch:[[0,0],[.12,-.26],[.55,.28],[1.1,.24]],hroll:[[0,0],[.5,.12],[1.1,.2]],squash:[[0,0],[.13,-.04],[.6,.25],[.76,.2],[.95,.26],[1.15,.25]],tilt:[[0,0],[.14,.06],[.6,-.42],[.76,-.34],[.95,-.44],[1.15,-.42]],
 ay:[[0,0],[.14,24],[.7,-6],[1.1,-8]],by:[[0,0],[.14,28],[.7,-6],[1.1,-8]],ax:[[0,0],[.7,-16],[1.1,-16]],bx:[[0,0],[.7,16],[1.1,16]],ma:[[0,0],[.2,E(180)],[.95,E(110)],[1.15,E(106)]],mb:[[0,0],[.3,S(-20)],[1.1,S(-40)]],
 e0:[[0,0],[.13,.8],[.7,-.5],[1.15,-.6]],flap:[[0,0],[.14,1],[.6,-.6],[1.1,-.5]]})}
// Rest: two breaths, one shift of weight and a look to each side in one loop. Everything repeats exactly.
const bump=(u,c,w)=>{let d=u-c;d-=Math.round(d);d=abs(d)/w;return d>=1?0:(1-d*d)*(1-d*d)*(1-d*d)}
function resting(p,u){
 const a=TAU*u,b=2*a,s=sin(a),q=sin(b),late=sin(b-.7),later=sin(b-1.25)
 p[C.breath]=(.032+.034*q)*DATA.idle.breath;p[C.py]=(-4.5+2.6*late-1.6*cos(2*a+.4))*DATA.idle.bob+DATA.idle.float*(1+late);p[C.px]=4.6*s*DATA.idle.sway;p[C.roll]=.022*s*DATA.idle.sway;p[C.croll]=-.05*s*DATA.idle.sway;p[C.cpitch]=.012-.022*q
 p[C.twist]=.05*sin(a-.4);p[C.ctwist]=.05*sin(a-.9)
 const I=DATA.idle,look=I.look*(.3*bump(u,.3,.2)-.27*bump(u,.77,.19));p[C.htwist]=look;p[C.hroll]=.03*sin(a-.8);p[C.hpitch]=.045*sin(b-1)
 p[C.ay]=3+3.6*later;p[C.az]=3+2.5*later;p[C.ax]=-1.5*q;p[C.by]=2+3.2*later;p[C.bz]=3+3.5*sin(a-1.2);p[C.bx]=1.5+2*q
 p[C.e0]=.05*q
 p[C.ma]=.05*sin(a-1.3)+.035*sin(b-1.6);p[C.mb]=.055*sin(a-1)-.035*sin(b-1.5)
}
// Walking: s is how far the mallet-side foot is ahead (-1..1), c2 is 1 as the feet pass and -1 at each contact.
function GAIT(p,s,c2,c,down){
 p[C.py]=-10+3.6*c2;p[C.pz]=8+22*down;p[C.pitch]=.1;p[C.cpitch]=.05-.03*c2;p[C.twist]=.1*s;p[C.ctwist]=-.31*s;p[C.htwist]=.23*s;p[C.roll]=.035*c;p[C.croll]=-.06*c
 p[C.hpitch]=-.05+.05*c2;p[C.az]=6-15*s;p[C.ay]=12+4*c2-3*s;p[C.bz]=8+26*s;p[C.by]=12+6*s*s+4*s;p[C.bx]=-3
 p[C.ma]=.05-.13*s+.05*c;p[C.mb]=-.03+.05*c;p[C.breath]=.03
}
// Hopping: h is the height of the leap (0..1). Gliding: no feet to place, so the body rides a soft wave and leans into the way.
function HOP(p,s,c2,c,down,h){
 p[C.py]=-15+h*HOPLIFT*.9+15*h;p[C.pz]=10+14*down;p[C.pitch]=.14-.08*h;p[C.cpitch]=.1-.1*h;p[C.hpitch]=-.12+.06*h;p[C.squash]=.035*(1-2*h);p[C.croll]=.03*s
 p[C.ay]=10+16*h;p[C.az]=8+12*h;p[C.by]=10+20*h;p[C.bz]=4-20*h;p[C.ma]=.04+.08*h;p[C.breath]=.03;p[C.e0]=.5*h-.2
}
function GLIDE(p,s,c2,c,down,h,th){
 p[C.py]=6+5*c2;p[C.pz]=8+10*down;p[C.pitch]=.09;p[C.cpitch]=.07-.03*c2;p[C.croll]=-.05*s;p[C.roll]=.03*s;p[C.twist]=.07*s;p[C.hpitch]=-.08+.03*c2;p[C.htwist]=.06*s
 p[C.az]=8-12*s;p[C.ay]=10+3*c2;p[C.bz]=8+14*s;p[C.by]=10+3*c2;p[C.ma]=.05-.08*s;p[C.breath]=.03;p[C.squash]=-.012*c2;p[C.e0]=.15*s
}

// Offsets are written for Patch's build; here they take this unit's arm, leg and body length, and its own strength per act.
const SIZE=new Float64Array(N).fill(1);for(const n of ['ax','ay','az','bx','by','bz'])SIZE[C[n]]=FIT.arm
for(const n of ['px','py','pz'])SIZE[C[n]]=FIT.leg;for(const n of ['ox','oy'])SIZE[C[n]]=FIT.tall
const AMP={attack:1,ability:1,hit:1,spawn:1,defeat:1,walk:1,...DATA.amp}

for(const a of ['attack','ability']){const o=new Float64Array(N);for(const [k,f] of CLIPS[a].tracks)if(k in C)o[C[k]]=f(CLIPS[a].beat);CLIPS[a].hit=o.slice(C.ax,C.mb+1)}
function make({seed=0,home='front'}={}){
 const MIR=DATA.mirror?-1:1
 const r=s=>{const v=sin((seed+1)*s)*43758.5453;return v-floor(v)}
 const cur=new Float64Array(N),old=new Float64Array(N),vel=new Float64Array(N),goal=new Float64Array(N),was=new Float64Array(N)
 const off=new Float64Array(N),rate=new Float64Array(N),span=new Float64Array(N).fill(.3),wait=new Float64Array(N),foot=new Float64Array(8)
 const LOOP=IDLE/(DATA.tempo||1)*(1+.07*(r(12.9898)*2-1));let rest=r(78.233)*LOOP
 let act='',t=0,last=0,since=0,blend=0,started=false,busy=false,view=home,flip=1,yawTo=0,len=1,beat=0,land=0,melt=0,aim=[1,0],tail=null
 const from=[0,0,0,0];let fresh=true,rush=0,lead=0,steps=1,stride=100,total=302,wayX=1,wayY=0,dist=0
 const homeYaw=()=>home==='back'?PI:0
 function heading(s,kind){
  if(kind==='idle')return s.view===home||!s.view?homeYaw():started?yawTo:s.view==='back'?PI:0
  const ax=abs(s.aim?.[0]??1),ay=s.aim?.[1]??0,q=clamp(atan2(ax,abs(ay)/.62),34*DEG,(kind==='walk'?56:50)*DEG)
  return (s.view==='back'?PI-q:q)*(s.flip||1)
 }
 // Where a foot of the painted stance stands on the ground, turned by a yaw. Screen units: across, down.
 const put=(o,i,x,z,yaw)=>{o[i]=x*cos(yaw)+z*sin(yaw);o[i+1]=GROUND*(-x*sin(yaw)+z*cos(yaw))}
 const footX=side=>{const w=back(yawTo);return mix(DATA.front.joints[side+'ankle'][0],-DATA.back.joints[side+'ankle'][0],w)}
 function stand(p,yaw,narrow=1){
  put(p,C.fax,(footX('a')+foot[0]*FIT.leg)*narrow,foot[1]*FIT.leg,yaw);p[C.fal]=foot[2]*FIT.leg;p[C.fap]=foot[3]
  put(p,C.fbx,(footX('b')+foot[4]*FIT.leg)*narrow,foot[5]*FIT.leg,yaw);p[C.fbl]=foot[6]*FIT.leg;p[C.fbp]=foot[7]
 }
 const play=(tracks,at,p)=>{for(const [k,f] of tracks){if(k in FOOT)foot[FOOT[k]]=f(at);else p[C[k]]=f(at)}}
 const fit=(p,k,jump)=>{for(let i=0;i<C.yaw;i++)p[i]*=SIZE[i]*(i===C.tilt||i===C.ox||i===C.oy&&!jump?1:k);if(!LEGS){p[C.squash]+=max(0,-p[C.py])*.0045;p[C.py]*=p[C.py]<0?.25:1}}
 // The pose an act asks for at a moment, before any blending.
 function pose(p,a,at){
  p.fill(0);foot.fill(0);p[C.yaw]=yawTo
  if(a==='idle'){resting(p,rest/LOOP);fit(p,1);stand(p,yawTo);return}
  if(a==='walk'){walking(p,at);return}
  if(a==='attack'||a==='ability'){
   const K=CLIPS[a],q=at<beat?at*K.beat/beat:K.beat+(at-beat)*(K.length-K.beat)/max(.05,len-beat)
   play(K.tracks,q,p)
   // Started from far away, the arms have no time for a full wind-up: they head for the blow more directly.
   if(rush>0&&q<K.beat){const g=soft(q/K.beat),m=rush*(1-g*g*g);for(let i=C.ax;i<=C.mb;i++)p[i]=mix(p[i],K.hit[i-C.ax]*g,m)}
   p[C.mb]+=K.out(q)*FIT.swing*sign(sin(yawTo)*cos(yawTo)) // the head swings out toward the target, whichever side that is
  }else if(a==='hit')play(CLIPS.hit.tracks,len>1&&at>.16?.16+(at-.16)*(.62-.16)/(1-.16):at*(len>1?1:.62/len),p)
  else if(a==='defeat')play(CLIPS.defeat.tracks,at*CLIPS.defeat.melt/melt,p)
  else{const K=CLIPS.spawn,q=a==='leave'?len-at:at;play(K.tracks,q<land?q*K.land/land:K.land+(q-land)*(K.length-K.land)/max(.05,len-land),p)}
  if(a==='defeat'&&DATA.rest){const q=min(1,abs(p[C.tilt])/1.46);p[C.ox]-=DATA.rest[0]/FIT.tall*q;p[C.oy]+=DATA.rest[1]/FIT.tall*q}
  const aimed=GUN&&(a==='attack'||a==='ability')?clamp(-p[C.mb]/B0):0
  fit(p,AMP[a==='leave'?'spawn':a]??1,a==='spawn'||a==='leave')
  // The body turns only three quarters of the way; the barrel points right at the target.
  if(aimed){const r=atan2(aim[0]*flip,aim[1])-p[C.yaw]-p[C.twist]-p[C.ctwist];p[C.mb]=aimed*(atan2(sin(r),cos(r))-B0)}
  if(a==='defeat'||a==='hit'){const m=flip;p[C.tilt]*=m;p[C.ox]*=m}
  stand(p,yawTo)
 }
 // One line of footprints. Foot k is down while the body passes; the other swings two prints on. First and last are half steps.
 function walking(p,d){
  d=clamp(d,0,total);const L=stride,th=PI*d/L,s=sin(th)*(lead?-1:1),c2=cos(2*th)
  const u=d/L-floor(d/L);(MODE==='walk'?GAIT:MODE==='hop'?HOP:GLIDE)(p,s,c2,cos(th)*(lead?-1:1),abs(wayY),MODE==='hop'?air(u):0,th)
  fit(p,AMP.walk);foot.fill(0);if(!LEGS){stand(p,yawTo);return}
  if(MODE==='hop'){hopping(p,d,L);return}
  const i=clamp(floor(d/L+.5)+1,1,steps+1) // swing now in the air
  foot.fill(0);const S0=new Float64Array(N);stand(S0,yawTo,.8)
  const S1=new Float64Array(N);stand(S1,yawTo)
  for(let side=0;side<2;side++){
   const first=side===lead?1:2,mine=(i-first)%2===0&&i>=first,f=side?C.fbx:C.fax
   const print=k=>{ // world place of print k of this foot; prints before the first are where it stood
    if(k<first)return [from[side*2],from[side*2+1]]
    const late=k===first&&k<steps?max(0,(S0[f]-from[side*2])*wayX+(S0[f+1]-from[side*2+1])*wayY)*.6:0 // a foot left far behind catches up over two steps
    const e=min(k*L,total)-late,q=k>=steps?S1:S0;return [q[f]+wayX*e,q[f+1]+wayY*e]
   }
   let X,Y,lift=0,heel=0
   if(mine){
    const a=i===1?0:(i-1.5)*L,b=i===steps+1?total:(i-.5)*L,u=clamp((d-a)/max(1,b-a)),g=glide(u),P=print(i-2),Q=print(i)
    X=mix(P[0],Q[0],g);Y=mix(P[1],Q[1],g);const h=sin(PI*u),e=i===1||i===steps+1?.65:1;lift=GAITLIFT*AMP.walk*FIT.leg*h*h*e*(1-.5*abs(wayY));heel=.38*AMP.walk*sin(TAU*u)*h*e
   }else{let k=i-1;if((k-first)%2)k--;[X,Y]=print(k)}
   p[f]=X-wayX*d;p[f+1]=Y-wayY*d;p[f+2]=lift;p[f+3]=heel
  }
 }
 // Both feet together: down while the body gathers, then through the air to the next print.
 const air=u=>u<.24?0:sin(PI*(u-.24)/.76)
 function hopping(p,d,L){
  const S1=new Float64Array(N);stand(S1,yawTo,.9);const k=min(steps-1,floor(d/L)),u=clamp(d/L-k),g=glide(clamp((u-.24)/.76))
  for(let side=0;side<2;side++){const f=side?C.fbx:C.fax,at=(j,o)=>j?S1[f+o]+(o?wayY:wayX)*j*L:from[side*2+o];for(let o=0;o<2;o++)p[f+o]=mix(at(k,o),at(k+1,o),g)-(o?wayY:wayX)*d;p[f+2]=air(u)*HOPLIFT*FIT.leg;p[f+3]=.35*air(u)}
 }
 function begin(a,s,dt){
  const at0=a==='walk'?0:a==='idle'?0:max(0,(s.at||0)-dt),snap=!started||a==='spawn'&&(act===''||act==='leave'||act==='defeat')
  const before=cur.slice(),speed=vel.slice()
  act=a;t=last=at0;since=0;view=s.view||home;flip=s.flip||1;aim=s.aim||[1,0];len=s.length||CLIPS[a]?.length||1;beat=s.beat||len*.4;land=s.land||len*.6;melt=s.melt||len*.75
  let to=heading(s,a==='spawn'||a==='leave'?'idle':a);if(started)to+=TAU*round((before[C.yaw]-to)/TAU);yawTo=to
  if(a==='walk'){
   total=max(1,s.total||302);wayX=aim[0]*flip;wayY=aim[1];stride=max(MODE==='walk'?72:44,(DATA.stride||100)*FIT.leg*(wayX*wayX+.76*wayY*wayY))
   steps=max(1,round(total/stride));stride=total/steps;dist=0
   if(!started){pose(goal,'idle',0);before.set(goal)}
   for(let k=0;k<4;k++)from[k]=before[(k<2?C.fax:C.fbx)+k%2]
   // From a stand the foot on the travel side goes first, so the legs do not cross; in mid stride, the one behind.
   const ahead=(from[0]-from[2])*wayX+(from[1]-from[3])*wayY;lead=abs(ahead)<62?(ahead>0?0:1):ahead>0?1:0
  }
  const swing=hypot(before[C.ax],before[C.ay],before[C.az])+60*abs(before[C.ma]);rush=a==='attack'||a==='ability'?max(soft((abs(before[C.yaw]-yawTo)-1.05)/.8),soft((swing-35)/60)):0
  const probe=a==='idle'||a==='walk'?0:at0;pose(goal,a,probe)
  if(snap){fresh=true;off.fill(0);rate.fill(0);old.set(goal);cur.set(goal);started=true;blend=0;return}
  // Speed the new act starts with, so that only the difference has to be carried over.
  const e=.004;if(a==='idle'){const k=rest;rest+=e;pose(was,a,0);rest=k}else pose(was,a,probe+(a==='walk'?0:e))
  const T=TIMES[a]??.3,turn=abs(before[C.yaw]-yawTo)
  blend=0
  for(let i=0;i<N;i++){
   off[i]=before[i]-goal[i];rate[i]=speed[i]-(was[i]-goal[i])/e
   let q=i===C.yaw?min(a==='idle'?.8:9,(FIT.turn||1)*max(a==='idle'?.36:a==='attack'?.26:a==='walk'?.21:.19,(FIT.turn||1)*turn/(a==='idle'?4.5:a==='defeat'?4:a==='walk'?5.6:a==='ability'?4.6:6))):T
   if(a!=='idle'&&a!=='walk'&&a!=='hit'&&a!=='defeat')q=min(q,(a==='attack'||a==='ability'?beat:land)-.03)
   span[i]=q;wait[i]=0
   if(i>=FEET){rate[i]=0;if(a!=='walk'){const second=i>=C.fbx;q=a==='idle'?.2:.15;span[i]=q;wait[i]=second?q*.8:0}}
   // A strong push the other way would overshoot: end that channel sooner in speed, not in place.
   else{const lim=4*abs(off[i])/span[i]+LIMIT;rate[i]=clamp(rate[i],-lim,lim)}
   blend=max(blend,span[i]+wait[i])
  }
 }
 // What is left of a difference x0 with speed v0 after u of its time T: a cubic that ends flat, the gentlest way there.
 const ease=(x,v,T,q)=>{if(q>=T)return 0;const u=q/T,w=1-u;return w*w*(x*(1+2*u)+v*T*u)}
 function update(dt,s){
  if(MIR<0)s={...s,flip:-(s.flip||1)}
  dt=clamp(+dt||0,0,.1);let a=s.act in TIMES?s.act:'idle'
  // The game may let go of an action before it is finished. Carry it to where it can be left.
  if(a==='idle'&&act in LEAVE){const K=CLIPS[act],stop=act==='hit'?min(.3,len*.5):beat+(len-beat)*LEAVE[act];if(tail===null)tail=t;if(tail<stop){tail+=dt;t=tail;a=null}}
  else if(a!=='idle')tail=null
  if(a!==null){
   if(a!==act||s.fresh&&a!=='idle'||a==='idle'&&(s.view||home)!==view){tail=null;begin(a,s,dt)}
   if(a==='walk'){dist=s.dist||0;t=dist}
   else if(a==='idle'){t+=dt}
   else t=s.at??t+dt
  }
  // Carried motion follows the act's own clock, so it freezes with a blow. Rest and walking use real time.
  since+=act==='idle'||act==='walk'||tail!==null?dt:max(0,t-last)
  const held=act!=='idle'&&act!=='walk'&&tail===null&&t===last
  last=t;rest=(rest+(held&&since>0?0:dt))%LOOP
  pose(goal,act,t)
  if(since<blend){
   const hump=(i,h)=>{const q=since-wait[i];if(q<=0||q>=span[i])return 0;const u=q/span[i],d=hypot(off[i],off[i+1]);return h*min(1,d/22)*16*u*u*(1-u)*(1-u)}
   if(act!=='walk'){goal[C.fal]+=hump(C.fax,15);goal[C.fbl]+=hump(C.fbx,15)}
   for(let i=0;i<N;i++)goal[i]+=ease(off[i],rate[i],span[i],max(0,since-wait[i]))
  }
  if(dt>1e-6)for(let i=0;i<N;i++)vel[i]=(goal[i]-cur[i])/dt
  old.set(cur);cur.set(goal);busy=!(act==='idle'&&since>=blend&&tail===null)
  solve(cur);strands(held?0:dt,fresh);choose(dt,fresh);fresh=false
 }
 // ---- What lies in front of what, and which head is painted. Each is a choice with a little give, so nothing hovers between
 // two states. A change is one clean swap, half way: a flat cutout that fades lets whatever is behind it show through. (Patch keeps its dissolve.)
 const sides={a:{v:1,to:1},b:{v:1,to:1},m:{v:1,to:1},leg:{v:0,to:0},head:{v:0,to:0},fa:{v:0,to:0},fb:{v:0,to:0},right:1},SOLID=!!DATA.solid,part2=v=>SOLID?+(v>=.5):v
 let rearSeen=false
 const isFront=()=>SOLID?!rearSeen:turnB<.5
 const folded=s=>{const p=J[s+'shoulder'],e=J[s+'elbow'],h=J[s+'wrist'];return ((e[0]-p[0])*(h[0]-e[0])+(e[1]-p[1])*(h[1]-e[1])+(e[2]-p[2])*(h[2]-e[2]))/1400}
 function choose(dt,snap){
  const go=(o,x,give,time)=>{if(x>give)o.to=1;else if(x<-give)o.to=0;o.v=snap?o.to:o.v<o.to?min(o.to,o.v+dt/time):max(o.to,o.v-dt/time)}
  if(snap)rearSeen=turnB>=.5;else if(turnB>.6)rearSeen=true;else if(turnB<.4)rearSeen=false
  if(SOLID&&ARMS)for(const s of ['a','b'])go(sides['f'+s],min(-.12-folded(s),(J[s+'wrist'][2]-J[s+'elbow'][2]-13)/70),.03,.03)
  const view=isFront()?DATA.front:DATA.back,low=isFront()?-10:-400 // an arm painted behind the body stays there until it clearly comes round
  for(const s of ['a','b'])go(sides[s],P[s+'shoulder'][2]*.4+P[s+'elbow'][2]*.3+P[s+'wrist'][2]*.3-P.neck[2]+(view.under[s]?low:view.fore?.[s]?200:23.5*FIT.wide),3,.05)
  go(sides.m,P.awrist[2]+(MAIN?malletDir[2]*80:0)-P.neck[2]+(view.under.a?low:view.fore?.a?200:28*FIT.wide),5,.04)
  go(sides.leg,P.aankle[2]+P.aknee[2]-P.bankle[2]-P.bknee[2],6,.04)
  const n=sin(yawHead);if(sides.head.v===0||snap)sides.right=n>=0?1:-1;go(sides.head,n*sides.right-.45,.03,.06)
 }
 // ---- Skeleton: body frame to screen.
 const J={},P={};for(const k of ['waist','neck','head','ashoulder','aelbow','awrist','bshoulder','belbow','bwrist','ahip','aknee','aankle','bhip','bknee','bankle']){J[k]=[0,0,0];P[k]=[0,0,0]}
 const F=[0,0,0],Hf=[0,0,0],L0={};let turnB=0,malletDir=[0,0,0],chestAx=[0,0,0],hipAx=[0,0,0],headAx=[0,0,0],yawBody=0,yawChest=0,yawHead=0
 const spin=(o,x,y,z,pitch,roll,yaw)=>{const c=cos(roll),n=sin(roll),X=x*c+y*n,Y=y*c-x*n,cp=cos(pitch),sp=sin(pitch),Y2=Y*cp-z*sp,Z=Y*sp+z*cp,cy=cos(yaw),sy=sin(yaw);o[0]=X*cy+Z*sy;o[1]=Y2;o[2]=Z*cy-X*sy;return o}
 const rel=(k,j)=>L0[k]&&[L0[k][0]-L0[j][0],L0[k][1]-L0[j][1],L0[k][2]-L0[j][2]]
 const T3=[0,0,0],two=[0,0,0]
 function solve(p){
  const yaw=p[C.yaw];turnB=back(yaw)
  for(const k in DATA.front.joints){const f=DATA.front.joints[k],b=DATA.back.joints[k],z=DATA.depth[k]||0;L0[k]=[mix(f[0],-b[0],turnB),-mix(f[1]-GROUND*z,b[1]+GROUND*z,turnB),z]}
  yawBody=yaw+p[C.twist];yawChest=yawBody+p[C.ctwist];yawHead=yawChest+p[C.htwist]
  const pr=p[C.pitch],rr=p[C.roll],cp=pr+p[C.cpitch],cr=rr+p[C.croll],W=J.waist,w0=L0.waist
  spin(W,p[C.px]+w0[0],0,p[C.pz]+w0[2],0,0,yaw);W[1]=w0[1]+p[C.py]
  const at=(o,base,k,j,a,b,c,sx=1,sy=1)=>{const v=rel(k,j);spin(o,v[0]*sx,v[1]*sy,v[2],a,b,c);o[0]+=base[0];o[1]+=base[1];o[2]+=base[2]}
  const br=1+p[C.breath]
  at(J.neck,W,'neck','waist',cp,cr,yawChest,1,br);at(J.ashoulder,W,'ashoulder','waist',cp,cr,yawChest,1+p[C.breath]*.6,br);at(J.bshoulder,W,'bshoulder','waist',cp,cr,yawChest,1+p[C.breath]*.6,br)
  at(J.head,J.neck,'head','neck',cp*.6+p[C.hpitch],cr*.5+p[C.hroll],yawHead)
  at(J.ahip,W,'ahip','waist',pr*.3,rr*.3,yawBody);at(J.bhip,W,'bhip','waist',pr*.3,rr*.3,yawBody)
  spin(chestAx,1,0,0,cp,cr,yawChest);spin(hipAx,1,0,0,pr*.3,rr*.5,yawBody);spin(headAx,1,0,0,0,cr*.5+p[C.hroll],yawHead)
  for(const s of ['a','b']){
   const h=s==='a'?C.ax:C.bx,sh=J[s+'shoulder'],a=rel(s+'elbow',s+'shoulder'),b=rel(s+'wrist',s+'elbow'),full=[a[0]+b[0],a[1]+b[1],a[2]+b[2]]
   const lift=DATA.room&&full[1]>0&&p[h+1]>0?DATA.room*Math.tanh(p[h+1]/DATA.room):p[h+1],to=[full[0]+p[h],full[1]+lift,full[2]+p[h+2]] // an arm painted overhead has little room to go higher
   if(DATA.two){const ma=A0+p[C.ma],mb=B0+p[C.mb],g=DATA.two,near=GUN?1-.33*soft((1-mb/B0)*2):1 // on an aimed rifle the front hand slides nearer
    if(s==='a')for(let i=0;i<3;i++)two[i]=p[C.ax+i]
    else{to[0]=full[0]+two[0]+g*(near*sin(mb)-sin(B0));to[1]=full[1]+two[1]+g*(cos(A0)*cos(B0)-near*cos(ma)*cos(mb));to[2]=full[2]+two[2]+g*near*sin(ma)*cos(mb)-g*sin(A0)*cos(B0)
     const l=hypot(...to),m=(hypot(...a)+hypot(...b))*1.12;if(l>m)for(let i=0;i<3;i++)to[i]*=m/l}}
   if(HOLD[s]){const l=hypot(...to),m=hypot(...full)*1.12;if(l>m)for(let i=0;i<3;i++)to[i]*=m/l}
   const e=bone(a,b,full,to,p[s==='a'?C.ea:C.eb],true)
   spin(J[s+'elbow'],e[0],e[1],e[2],cp,cr,yawChest);spin(J[s+'wrist'],to[0],to[1],to[2],cp,cr,yawChest)
   for(let i=0;i<3;i++){J[s+'elbow'][i]+=sh[i];J[s+'wrist'][i]+=sh[i]}
   if(DATA.quad){ // front legs stand on the ground and step with the hind leg of the other side
    const o=s==='a'?'b':'a',g=o==='a'?C.fax:C.fbx,w=L0[s+'wrist'],x0=mix(DATA.front.joints[o+'ankle'][0],-DATA.back.joints[o+'ankle'][0],turnB),B=J[s+'wrist'],c=cos(yaw),n=sin(yaw);B[0]=w[0]*c+w[2]*n+p[g]-x0*c;B[2]=w[2]*c-w[0]*n+(p[g+1]+GROUND*x0*n)/GROUND;B[1]=w[1]+p[g+2]*.8
    const u=rel(s+'elbow',s+'shoulder'),v=rel(s+'wrist',s+'elbow'),k=bone(u,v,[u[0]+v[0],u[1]+v[1],u[2]+v[2]],[(B[0]-sh[0])*c-(B[2]-sh[2])*n,B[1]-sh[1],(B[0]-sh[0])*n+(B[2]-sh[2])*c],0,false);J[s+'elbow'][0]=sh[0]+k[0]*c+k[2]*n;J[s+'elbow'][1]=sh[1]+k[1];J[s+'elbow'][2]=sh[2]+k[2]*c-k[0]*n
   }
   const f=s==='a'?C.fax:C.fbx,hip=J[s+'hip'],an=J[s+'ankle'];an[0]=p[f];an[2]=p[f+1]/STEP;an[1]=L0[s+'ankle'][1]+p[f+2]
   // Legs are solved facing the way the hips do.
   const c=cos(yawBody),n=sin(yawBody),dx=an[0]-hip[0],dz=an[2]-hip[2],l=[dx*c-dz*n,an[1]-hip[1],dx*n+dz*c],u=rel(s+'knee',s+'hip'),v=rel(s+'ankle',s+'knee'),k=bone(u,v,[u[0]+v[0],u[1]+v[1],u[2]+v[2]],l,0,false)
   J[s+'knee'][0]=hip[0]+k[0]*c+k[2]*n;J[s+'knee'][1]=hip[1]+k[1];J[s+'knee'][2]=hip[2]+k[2]*c-k[0]*n
  }
  const ma=A0+p[C.ma],mb=B0+p[C.mb];spin(malletDir,sin(mb),-cos(ma)*cos(mb),sin(ma)*cos(mb),cp*.7,cr,yawChest)
  for(const k in P){const j=J[k];P[k][0]=j[0];P[k][1]=(k.endsWith('ankle')?STEP:k.endsWith('knee')?(STEP+GROUND)/2:GROUND)*j[2]-j[1];P[k][2]=j[2]}
 }
 // Middle joint of a two-bone limb. The painted bend is carried along the shortest turn from the painted direction.
 function bone(a,b,rest0,to,swivel,arm){
  const la=hypot(...a),lb=hypot(...b),lr=hypot(...rest0),d=max(1e-3,hypot(...to)),r=[rest0[0]/lr,rest0[1]/lr,rest0[2]/lr],n=[to[0]/d,to[1]/d,to[2]/d]
  const k=a[0]*r[0]+a[1]*r[1]+a[2]*r[2];let q=[a[0]-r[0]*k,a[1]-r[1]*k,a[2]-r[2]*k];const ql=hypot(...q)||1;q=[q[0]/ql,q[1]/ql,q[2]/ql]
  const dot=r[0]*n[0]+r[1]*n[1]+r[2]*n[2],s=(q[0]*n[0]+q[1]*n[1]+q[2]*n[2])/(1+max(-.9,dot)) // q perpendicular to r, so this is the shortest turn
  q=[q[0]-s*(r[0]+n[0]),q[1]-s*(r[1]+n[1]),q[2]-s*(r[2]+n[2])]
  if(swivel){const c=cos(swivel),i=sin(swivel),x=[n[1]*q[2]-n[2]*q[1],n[2]*q[0]-n[0]*q[2],n[0]*q[1]-n[1]*q[0]];q=[q[0]*c+x[0]*i,q[1]*c+x[1]*i,q[2]*c+x[2]*i]}
  const m=la+lb,rs=min(1,lr/m),e=max(d,abs(la-lb)+1),f=e/m,z=max(1,f) // past its reach a limb stretches rather than comes apart
  const A=la*z,B=lb*z,along=clamp((A*A-B*B+e*e)/(2*e),-A,A),h2=A*A-along*along
  let h=f>=1?0:sqrt(max(0,h2));if(!arm)h=h*h/sqrt(h*h+260) // a leg eases out of straight, so the knee never snaps
  return [n[0]*along+q[0]*h,n[1]*along+q[1]*h,n[2]*along+q[2]*h]
 }
 // ---- Skin.
 let out=null,k=0,squX=1,squY=1,ct=1,st=0,OX=0,OY=0,tipX=0,tipY=0,headX=0,headY=0
 const grid=new Float32Array(400)
 function lay(part,alpha,place){
  if(alpha<=.002)return
  const {cols,rows,x,y,w,h,uv}=part;let g=0
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
   place(x+w*i/cols,y+h*j/rows);const X=F[0]*squX,Y=F[1]*squY
   let gx=X*ct-(Y+22)*st+OX,gy=X*st+(Y+22)*ct-22+OY
   if(EDGE){const a=EDGE[0],b=EDGE[1];if(gx>a)gx=a+(299.4-a)*Math.tanh((gx-a)/(299.4-a));else if(gx<-a)gx=-a-(299.4-a)*Math.tanh((-gx-a)/(299.4-a));if(gy<-b)gy=-b-(399.4-b)*Math.tanh((-gy-b)/(399.4-b))}
   grid[g++]=gx;grid[g++]=gy
  }
  const n=cols+1
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
   const a=j*n+i,u0=uv[0]+uv[2]*i/cols,u1=uv[0]+uv[2]*(i+1)/cols,v0=uv[1]+uv[3]*j/rows,v1=uv[1]+uv[3]*(j+1)/rows
   vert(a,u0,v0,alpha);vert(a+1,u1,v0,alpha);vert(a+n,u0,v1,alpha);vert(a+1,u1,v0,alpha);vert(a+n+1,u1,v1,alpha);vert(a+n,u0,v1,alpha)
  }
 }
 const vert=(g,u,v,w)=>{if(k+5>out.length)return;out[k++]=grid[g*2];out[k++]=grid[g*2+1];out[k++]=u;out[k++]=v;out[k++]=w}
 const half=(ax,ay,bx,by,l)=>.5*(ax*by-ay*bx)/l // half the bend; l is the product of the painted lengths, so a limb seen end-on asks for no bend and nothing jumps
 // A limb part between two joints. Its round ends keep their shape; near a joint it leans half way into the next part.
 function limb(V,name,A,B,prev,next,alpha){
  const part=V.parts[name];if(!part)return
  const a=part.from,b=part.to,lx=b[0]-a[0],ly=b[1]-a[1],l=hypot(lx,ly),ux=lx/l,uy=ly/l
  let dx=B[0]-A[0],dy=B[1]-A[1];const m=hypot(dx,dy)
  // Pointing almost at us it has no direction of its own: lean on the painted one.
  const lost=.55*max(0,1-m*m/(l*l)),qx=m>1e-3?dx/m:ux,qy=m>1e-3?dy/m:uy;let vx=dx/l+lost*ux,vy=dy/l+lost*uy;const vm=sqrt((vx*vx+vy*vy+.32)/1.32);vx/=vm;vy/=vm // end-on it folds through a thin moment instead of whirling round
  const f=m/l,no=part.after||part.before||[0,1],ll=l*hypot(no[0],no[1]),hb=next?half(dx,dy,next[0]-B[0],next[1]-B[1],ll)-half(lx,ly,no[0],no[1],ll):0,ha=prev?half(A[0]-prev[0],A[1]-prev[1],dx,dy,ll)-half(no[0],no[1],lx,ly,ll):0,R=l*.55
  lay(part,alpha,(x,y)=>{
   const px=x-a[0],py=y-a[1],s=px*ux+py*uy,n=ux*py-uy*px,e=hb*soft((s-l+R)/R)-ha*soft((R-s)/R),c=cos(e),i=sin(e),wx=vx*c-vy*i,wy=vy*c+vx*i
   const cs=clamp(s,0,l)*f,ex=s<0?s:s>l?s-l:0
   F[0]=A[0]+qx*cs+wx*ex-wy*n;F[1]=A[1]+qy*cs+wy*ex+wx*n
  })
 }
 // A leg in one piece, often shorter than its step: it slants between hip and ankle and never spins.
 function stub(V,name,A,B,alpha){const part=V.parts[name],a=part.from,b=part.to,lx=b[0]-a[0],ly=b[1]-a[1],ll=lx*lx+ly*ly,ex=B[0]-A[0]-lx,ey=B[1]-A[1]-ly;lay(part,alpha,(x,y)=>{const u=clamp(((x-a[0])*lx+(y-a[1])*ly)/ll);F[0]=A[0]+x-a[0]+ex*u;F[1]=A[1]+y-a[1]+ey*u})}
 // A part that only turns: hands, boots.
 function rigid(V,name,at,angle,alpha,shear=0,sx=1){
  const part=V.parts[name];if(!part)return;const o=part.from,c=cos(angle),i=sin(angle)
  lay(part,alpha,(x,y)=>{const X=(x-o[0])*sx+shear*max(0,y-o[1]),Y=y-o[1];F[0]=at[0]+X*c-Y*i;F[1]=at[1]+X*i+Y*c})
 }
 // A rounded mass: turning slides its face across it while the outline stays whole.
 function mass(V,name,base,top,axis,yaw,face,deep,alpha,wide,nod=0){
  const part=V.parts[name];if(!part)return
  const o=part.from,e=part.to,ly=o[1]-e[1],dx=(top[0]-base[0])/ly,dy=(top[1]-base[1])/ly,tx=(e[0]-o[0])/ly
  const c=cos(yaw),n=sin(yaw),W=sqrt(c*c+deep*deep*n*n)*wide,slope=(GROUND*axis[2]-axis[1])*face,hw=part.half,mid=part.mid,slide=n*face*hw*part.slide
  lay(part,alpha,(x,y)=>{
   const up=o[1]-y,X=x-o[0]-tx*up,q=clamp((x-mid)/hw,-1,1),bul=(1-q*q)*(1-q*q*.3),v=clamp((y-part.y)/part.h),round=sin(PI*clamp(v*.86+.07))
   const Xn=X*W+slide*bul*round
   F[0]=base[0]+dx*up+Xn;F[1]=base[1]+dy*up+Xn*slope*part.skew+nod*bul*round
  })
 }
 // How far a part has turned from the way it is painted. Seen end-on it settles toward the painting.
 const lean=(q,A,B)=>{const lx=q.to[0]-q.from[0],ly=q.to[1]-q.from[1],l=lx*lx+ly*ly,dx=B[0]-A[0],dy=B[1]-A[1],k=.55*max(0,1-(dx*dx+dy*dy)/l),x=dx+lx*k,y=dy+ly*k;return (lx*y-ly*x)/(sqrt(l)*sqrt((x*x+y*y+.12*l)/1.12))}
 // Length of the handle as drawn: true to the view, but never quite nothing.
 const fold0=l=>sqrt((l*l+.2)/1.2)
 // ---- Hands and what they hold. A swung prop follows ma/mb; a held one turns a little with the hand; a level one stays upright.
 const facing=y=>{const k=cos(y);return k/sqrt(k*k+.08)}
 const G0={x:0,y:0,turn:0,fa:0}
 function grip(V,s){
  const fo=V.parts[s+'forearm'],el=P[s+'elbow'],wr=P[s+'wrist'],fa=fo?lean(fo,el,wr):0,pr=V.props[s][0],G={x:wr[0],y:wr[1],turn:fa,fa}
  if(pr){
   const M=V.parts[pr.name],hand=J2(V,s+'wrist')
   if(pr.main){const mx=M.to[0]-M.from[0],my=M.to[1]-M.from[1],ml=hypot(mx,my),sx=malletDir[0],sy=GROUND*malletDir[2]-malletDir[1],pl=hypot(sx,sy)||1e-3
    G.sx=sx;G.sy=sy;G.pl=pl;G.turn=GUN?fa*.5:mix(fa,(mx*sy-my*sx)/(ml*fold0(pl))*.6,.5)}
   else{G.tw=s==='a'?cur[C.tw]*facing(yawChest):0;G.turn=fa*.5+G.tw*.6}
   const hx=M.from[0]-hand[0],hy=M.from[1]-hand[1],c=cos(G.turn),i=sin(G.turn);G.x+=hx*c-hy*i;G.y+=hx*i+hy*c;G.o=M.from
  }
  return G
 }
 const J2=(V,k)=>V.joints[k]
 function propPlace(V,G,pr){
  const M=V.parts[pr.name]
  if(!pr.main){const o=M.from,g=(pr.grip==='level'?0:(G.turn-G.tw*.6)*.8)+G.tw,c=cos(g),i=sin(g),n=sin(yawChest),W=pr.across?sqrt(1.03-n*n):pr.flat?sqrt(1-.6*n*n):1;const ox=o[0]-G.o[0],oy=o[1]-G.o[1];return (x,y)=>{const X=(x-o[0])*W+ox,Y=y-o[1]+oy;F[0]=G.x+X*c-Y*i;F[1]=G.y+X*i+Y*c}}
  // A rifle turns like a flat board standing on edge: its sights stay up whichever way it points.
  if(GUN){const o=M.from,k=M.to[0]>o[0]?1:-1;return (x,y)=>{const s=(x-o[0])*k;F[0]=G.x+G.sx*s;F[1]=G.y+G.sy*s+y-o[1]}}
  const mx=M.to[0]-M.from[0],my=M.to[1]-M.from[1],ml=hypot(mx,my),f=fold0(G.pl),ux=mx/ml,uy=my/ml,vx=G.sx/f,vy=G.sy/f,neck=ml*M.neck,fh=.62+.38*min(1,f)
  return (x,y)=>{const px=x-M.from[0],py=y-M.from[1],s=px*ux+py*uy,n=ux*py-uy*px,q=s>neck?neck*f+(s-neck)*fh:s*f;F[0]=G.x+vx*q-vy*n;F[1]=G.y+vy*q+vx*n}
 }
 const along=(V,G,pr)=>{const M=V.parts[pr.name];propPlace(V,G,pr)(M.to[0],M.to[1]);return [F[0],F[1]]}
 // ---- Strands. The far end of each one trails the place it belongs on a spring, solved exactly, so every frame rate agrees.
 const lines=X.map(x=>({x,base:[0,0],px:0,py:0,vx:0,vy:0,tx:0,ty:0,ux:0,uy:1,len:1,turn:0,bend:0,wide:1}))
 const D3=[0,0,0]
 function strands(dt,snap){
  const V=isFront()?DATA.front:DATA.back,b=turnB,walkV=act==='walk'&&dt>1e-6?clamp((dist-distWas)/dt,0,700):0;distWas=dist
  const cp=cur[C.pitch]+cur[C.cpitch],cr=cur[C.roll]+cur[C.croll],th=act==='walk'?PI*dist/stride:0,A=TAU*rest/LOOP,wk=act==='walk'
  walkMix+=((wk?1:0)-walkMix)*(1-Math.exp(-dt*9));wave+=dt*(wk?walkV/stride*PI:0)
  for(let i=0;i<lines.length;i++){
   const q=lines[i],x=q.x,o=x.at,bx=mix(o[0][0],-o[1][0],b),by=mix(o[0][1],o[1][1],b),e=x.to,tx=mix(e[0][0],-e[1][0],b),ty=mix(e[0][1],e[1][1],b),on=x.on
   let pit=cp,rol=cr,yw=yawChest,B=J.waist,R=L0.waist,parent=null
   if(on==='head'){pit=cp*.6+cur[C.hpitch];rol=cr*.5+cur[C.hroll];yw=yawHead;B=J.head;R=L0.head}
   else if(on==='hips'){pit=cur[C.pitch]*.3;rol=cur[C.roll]*.4;yw=yawBody}
   else if(x.parent>=0)parent=lines[x.parent]
   if(parent){ // the next link: starts at the end of the one before, and inherits its bend
    q.base[0]=parent.ex;q.base[1]=parent.ey;yw=parent.yw
    const s=parent.turn+parent.bend,c=cos(s),n=sin(s);spin(D3,tx-bx,-(ty-by),0,parent.pit,parent.rol,parent.yw);let ux=D3[0],uy=GROUND*D3[2]-D3[1];q.ux=ux*c-uy*n;q.uy=ux*n+uy*c;pit=parent.pit;rol=parent.rol
   }else if(on==='a'||on==='b'||on==='prop:a'||on==='prop:b'){
    const s=on.endsWith('a')?'a':'b',G=grip(V,s),pr=on[0]==='p'?V.props[s].find(p=>p.name===x.prop):null,E=V.strands[x.name]||x,f=E.from,h=J2(V,s+'wrist')
    if(pr){propPlace(V,G,pr)(f[0],f[1]);q.base[0]=F[0];q.base[1]=F[1]}else{const c=cos(G.turn),n=sin(G.turn),X=f[0]-h[0],Y=f[1]-h[1];q.base[0]=P[s+'wrist'][0]+X*c-Y*n;q.base[1]=P[s+'wrist'][1]+X*n+Y*c}
    const c=x.hang?1:cos(G.turn),n=x.hang?0:sin(G.turn),X=tx-bx,Y=ty-by,k=(b<.5?1:-1);q.ux=X*k*c-Y*n;q.uy=X*k*n+Y*c;yw=0
   }else{
    spin(D3,bx-R[0],-by-R[1],x.z,pit,rol,yw);q.base[0]=B[0]+D3[0];q.base[1]=GROUND*(B[2]+D3[2])-B[1]-D3[1]
    spin(D3,tx-bx,-(ty-by),x.zt||0,pit,rol,yw);q.ux=D3[0];q.uy=GROUND*D3[2]-D3[1]
   }
   q.pit=pit;q.rol=rol;q.yw=yw;const L=x.len,k=cos(yw),face=k/sqrt(k*k+.08);{const m=hypot(q.ux,q.uy)/L,f=sqrt((m*m+.12)/1.12);q.seen=m;q.ux/=L*f;q.uy/=L*f}
   // What it does by itself: a wave that repeats with the resting loop, beats and steps with the walk, and what the clip asks for.
   const calm=act==='defeat'?1-soft(t/melt/.6):1,w=calm*x.wave*sin(x.beat*A-x.phase)*(1-walkMix*.5)+x.wave*1.5*walkMix*sin(2*wave-x.phase)
   const own=(w+calm*x.flap*(sin(2*A-.4)*.35*(1-walkMix)+sin(2*wave)*walkMix)+x.flap*cur[C.flap]+x.step*sin(wave+x.phase)*walkMix+x.e0*cur[C.e0]+x.e1*cur[C.e1])*x.side*face*(x.hold?.25:1)
   // A wing with a hand on it goes where the hand goes.
   let h=0;if(x.hold){const w=x.hold+'wrist',f=DATA.front.joints[w],g=DATA.back.joints[w];spin(D3,mix(f[0],-g[0],b)-bx,-(mix(f[1],g[1],b)-by),0,pit,rol,yw);const rx=D3[0],ry=GROUND*D3[2]-D3[1],nx=P[w][0]-q.base[0],ny=P[w][1]-q.base[1];h=atan2(rx*ny-ry*nx,rx*nx+ry*ny+.55*x.len*x.len)*1.25;h=1.5*Math.tanh(h/1.5)}
   q.turn=own*(1-x.bend)+h;q.own=own*x.bend;const R2=max(L,64)
   const c=cos(own+h),n=sin(own+h),X0=q.base[0]+(q.ux*c-q.uy*n)*R2,Y0=q.base[1]+(q.ux*n+q.uy*c)*R2,X1=X0-(wk?wayX*walkV*x.drag:0),Y1=Y0-(wk?wayY*walkV*x.drag:0)
   if(snap){q.px=X1;q.py=Y1;q.vx=q.vy=0}
   else if(dt>0){
    const W=x.stiff*(act==='defeat'?1+1.5*soft((t/melt-.7)/.25):1),z=act==='defeat'?max(.85,x.damp):x.damp,g=Math.exp(-z*W*dt),wd=W*sqrt(1-z*z),cs=cos(wd*dt),sn=sin(wd*dt)
    for(const [a,v,o2,n2] of [['px','vx',q.tx,X1],['py','vy',q.ty,Y1]]){const s=(n2-o2)/dt,lag=2*z*s/W,y0=q[a]-(o2-lag),v0=q[v]-s,B1=(v0+z*W*y0)/wd,y=g*(y0*cs+B1*sn),vy=g*((B1*wd-z*W*y0)*cs-(y0*wd+z*W*B1)*sn);q[a]=n2-lag+y;q[v]=s+vy}
   }
   q.tx=X1;q.ty=Y1
   // Its lag, as an angle.
   const ax=X0-q.base[0],ay=Y0-q.base[1],dx=q.px-q.base[0],dy=q.py-q.base[1],lag=atan2(ax*dy-ay*dx,max(.3*R2*R2,ax*dx+ay*dy))
   q.bend=q.own+x.limit*Math.tanh(lag/x.limit);{const nn=sin(yw);q.wide=sqrt(1-x.thin*nn*nn)}
   q.scale=.35+.65*min(1.1,q.seen);curl(q,L);q.ex=F[0];q.ey=F[1]
  }
 }
 // A point s along a strand: a smooth arc from its root direction.
 function curl(q,s){
  const c=cos(q.turn),n=sin(q.turn),ux=q.ux*c-q.uy*n,uy=q.ux*n+q.uy*c,k=q.bend/q.x.len,a=k*s,f=q.scale;let l,h
  if(s<0){l=s;h=0}else if(abs(a)<1e-4){l=s;h=a*s/2}else{l=sin(a)/k;h=(1-cos(a))/k}
  F[0]=q.base[0]+(ux*l-uy*h)*f;F[1]=q.base[1]+(uy*l+ux*h)*f;const e=s<0?0:a;T3[0]=ux*cos(e)-uy*sin(e);T3[1]=uy*cos(e)+ux*sin(e)
 }
 let distWas=0,walkMix=0,wave=0
 // A part hung on another loose part starts where it is painted on it, in this view.
 function hangOn(V,i){
  const q=lines[i],p=q.x.parent;if(p<0)return;const me=V.strands[q.x.name],par=lines[p],on=V.strands[par.x.name];if(!me||!on)return;hangOn(V,p)
  const o=on.from,e=on.to,lx=e[0]-o[0],ly=e[1]-o[1],l=hypot(lx,ly),X=me.from[0]-o[0],Y=me.from[1]-o[1],n=(lx*Y-ly*X)/l*par.wide;curl(par,(X*lx+Y*ly)/l*par.x.len/l);q.base[0]=F[0]-T3[1]*n;q.base[1]=F[1]+T3[0]*n
 }
 function strandsIn(V,slot,alpha){
  const list=V.slots[slot];if(!list)return
  for(const i of list){let q=lines[i],i0=i;const part=V.strands[q.x.name];if(!part)continue
   while(q.x.lock&&V.strands[lines[q.x.parent].x.name])q=lines[i0=q.x.parent] // painted in one piece with its parent: moves exactly as it does
   hangOn(V,i0);const root=V.strands[q.x.name],o=root.from,e=root.to,lx=e[0]-o[0],ly=e[1]-o[1],l=hypot(lx,ly),ux=lx/l,uy=ly/l,k=q.x.len/l
   lay(part,q.x.hide?alpha*(1-part2(sides.head.v)):alpha,(x,y)=>{const X=x-o[0],Y=y-o[1],s=(X*ux+Y*uy)*k,n=(ux*Y-uy*X)*q.wide;curl(q,s);F[0]-=T3[1]*n;F[1]+=T3[0]*n})}
 }
 function figure(V,w,yaw,face){
  if(w<=.002)return
  // Alpha of the copy in front of the body; the copy behind is always whole, so a part changing sides never flickers.
  const arm=(s,al,over,only)=>{
   let held=null
   const m=s==='a',sh=P[s+'shoulder'],el=P[s+'elbow'],wr=P[s+'wrist']
   const G=grip(V,s),turn=G.turn,before=[],after=[]
   for(const pr of V.props[s]){if(pr.layer)continue;if(pr.main&&over&&nm<=.002)continue;const al2=pr.main&&over?al*nm:al;(pr.over?after:before).push(()=>{lay(V.parts[pr.name],al2,propPlace(V,G,pr));strandsIn(V,'on:'+pr.name,al2)})}
   if(m&&w>.5){const t=V.props.a[0]?.main?along(V,G,V.props.a[0]):[G.x,G.y];tipX=t[0];tipY=t[1]}
   if(before.length)held=()=>before.forEach(f=>f())
   if(!over)held?.()
   if(only){after.forEach(f=>f());return} // a thing held in front of the fist goes behind the body too
   if(V.parts[s+'upper']?.whole)limb(V,s+'upper',sh,wr,null,null,al)
   else{limb(V,s+'forearm',el,wr,sh,null,al);limb(V,s+'upper',sh,el,null,wr,al)}
   const p=J[s+'shoulder'],e=J[s+'elbow'],h=J[s+'wrist'],fold=((e[0]-p[0])*(h[0]-e[0])+(e[1]-p[1])*(h[1]-e[1])+(e[2]-p[2])*(h[2]-e[2]))/1400
   limb(V,s+'forearm',el,wr,sh,null,SOLID?al*part2(sides['f'+s].v):al*soft((-.02-fold)/.2)*soft((h[2]-e[2]-6)/14))
   if(over)held?.()
   rigid(V,s+'hand',wr,turn,al);after.forEach(f=>f());strandsIn(V,s+'arm',al)
  }
  const layered=l=>{if(ARMS)for(const s of ['a','b'])for(const pr of V.props[s])if(pr.layer===l){const G=grip(V,s);lay(V.parts[pr.name],w,propPlace(V,G,pr));strandsIn(V,'on:'+pr.name,w)}}
  const overs=early=>{if(!ARMS||DATA.quad)return;if(+(V.early?.b||0)===early&&nb>.002)arm('b',w*nb,true);if(+(V.early?.a||0)===early&&na>.002)arm('a',w*na,true)}
  layered('low');strandsIn(V,'under',w)
  const leg=(s,al)=>{
   const hip=P[s+'hip'],kn=P[s+'knee'],an=P[s+'ankle'],f=s==='a'?C.fap:C.fbp
   rigid(V,s+'boot',an,cur[f]*sin(yaw)*.9,al,sin(yaw)*.24,1);const short=p=>p&&FIT.leg<.7;if(short(V.parts[s+'shin']))stub(V,s+'shin',kn,an,al);else limb(V,s+'shin',kn,an,hip,null,al);const T=V.parts[s+'thigh']?.whole;if(T)stub(V,s+'thigh',hip,an,al);else if(short(V.parts[s+'thigh']))stub(V,s+'thigh',hip,kn,al);else limb(V,s+'thigh',hip,kn,null,an,al)
  }
  const na=part2(sides.a.v),nb=part2(sides.b.v),nm=part2(sides.m.v)
  const quad=DATA.quad,rear=V===DATA.back;if(quad){if(rear){arm('a',w);arm('b',w)}}else if(ARMS){if(na<.998)arm('a',w);else if(nm<.998)arm('a',w,false,true);if(nb<.998)arm('b',w)}
  const lz=part2(sides.leg.v)
  if(LEGS){if(lz<.998)leg('a',w);leg('b',w);if(lz>.002)leg('a',w*lz)}
  strandsIn(V,'waist',w)
  mass(V,'pelvis',P.waist,[P.waist[0],P.waist[1]-20],hipAx,yawBody,face,.8,w,1)
  const neckPart=()=>{if(V.parts.neck)rigid(V,'neck',P.neck,half(0,-1,P.head[0]-P.neck[0],P.head[1]-P.neck[1],max(12,abs(V.joints.head[1]-V.joints.neck[1])))*2,w)}
    mass(V,'torso',P.waist,P.neck,chestAx,yawChest,face,.8,w,1+cur[C.breath]*.7)
  if(quad&&!rear){arm('a',w);arm('b',w)}
  overs(1);neckPart();strandsIn(V,'mid',w);overs(2)
  const H=V.parts.head,hl=V.headLen,up=[0,0,0];spin(up,0,hl,0,(cur[C.pitch]+cur[C.cpitch])*.6+cur[C.hpitch],headRoll(),yawHead)
  const tx=P.head[0]+up[0],ty=P.head[1]-up[1]+GROUND*up[2]*.35
  // Square-on head, melting into the painted three-quarter head as the look turns; both are drawn on the same bones.
  const n=sin(yawHead),q=part2(sides.head.v),nod=cur[C.hpitch]*18*face,side=sides.right>0?'headRight':'headLeft'
  strandsIn(V,'headUnder',w)
  const turns=!!V.parts.headRight
  mass(V,'head',P.head,[tx,ty],headAx,yawHead,face,1,turns?w*clamp(2-2*q):w,1,nod);if(turns)mass(V,side,P.head,[tx,ty],headAx,yawHead-sides.right*.6*face,face,1,w*clamp(2*q),1,nod)
  if(w>.5){headX=tx;headY=ty;if(!ARMS){const e=DATA.tip>=0?lines[DATA.tip]:null;tipX=e?e.ex:tx+sin(yaw)*46*FIT.tall;tipY=e?e.ey:ty+24+cos(yaw)*18}}
  strandsIn(V,'headTop',w);strandsIn(V,'top',w)
  overs(0);layered('high')
 }
 const headRoll=()=>(cur[C.roll]+cur[C.croll])*.5+cur[C.hroll]
 function frame(){const q=cur[C.squash],a=cur[C.tilt];squY=1-q;squX=1+q*(q>.2?.6-(q-.2)*.9:.6)*(q>0?FIT.spread??1:1);ct=cos(a);st=sin(a);OX=cur[C.ox];OY=-cur[C.oy]}
 function mesh(o){
  if(!started)update(0,{act:'idle',view:home,flip:1});out=o;k=0;frame()
  // Seen edge-on, both paintings lie on the same bones; the new one fades in on top before the old one leaves.
  const y=cur[C.yaw]
  if(SOLID){if(rearSeen)figure(DATA.back,1,y,-1);else figure(DATA.front,1,y,1)}else
  if(turnB<.5){figure(DATA.back,turnB<=0?0:clamp(turnB*2),y,-1);figure(DATA.front,1,y,1)}
  else{figure(DATA.front,turnB>=1?0:clamp((1-turnB)*2),y,1);figure(DATA.back,1,y,-1)}
  if(MIR<0)for(let i=0;i<k;i+=5)out[i]=-out[i]
  return k/5
 }
 const map=(x,y)=>[MIR*(x*squX*ct-(y*squY+22)*st+OX),x*squX*st+(y*squY+22)*ct-22+OY]
 let scratch=null
 function points(){mesh(scratch||=new Float32Array(MAX*5));return {tip:map(tipX,tipY),head:map(headX,headY)}}
 function shown(){return {act,view:cos(cur[C.yaw])<0?'back':'front',flip:MIR*(sin(cur[C.yaw])<-1e-3?-1:sin(cur[C.yaw])>1e-3?1:flip),busy,loop:LOOP,phase:rest/LOOP,
  feet:LEGS&&[[MIR*cur[C.fax],cur[C.fad],cur[C.fal]],[MIR*cur[C.fbx],cur[C.fbd],cur[C.fbl]]],pose:Object.fromEntries(NAMES.map((n,i)=>[n,cur[i]]))}}
 return {update,mesh,points,shown}
}
const back=yaw=>soft((.26-cos(yaw))/.52)
// World travel of a swinging foot: quick to start, steady, soft landing.
const glide=u=>{const e=.16,v=1/(1-e);return u<e?v*u*u/(2*e):u>1-e?1-v*(1-u)*(1-u)/(2*e):v*(u-e/2)}
return {id,sheet,tall,MAX,info,rects,make}
}
