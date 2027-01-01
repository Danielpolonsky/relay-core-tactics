export default DATA=>{
// A building as a paper model, made by gb/lib. Do not edit: change gb/<id>/spec.json and rebuild.
// Every part hangs on a pivot and may turn, slide, stretch, bend and light up. A pose is one row of numbers: the resting loop, plus what the
// act asks for, plus what is left of the pose before. It falls apart along cuts through its own painting. Nothing is ever see-through:
// light is a brighter painting laid exactly over the whole one, and effects grow from nothing and shrink to nothing.
const id=DATA.id,sheet=DATA.sheet,tall=DATA.top,MAX=9000,building=true
const info={building:true,name:DATA.name,order:DATA.order,kind:DATA.kind,parts:DATA.parts.map(p=>p.name+':'+p.role),aims:DATA.parts.some(p=>p.aims)}
const rects=DATA.rects // where each part lies in the sheet; for the tests only

const {abs,min,max,sin,cos,sqrt,atan2,hypot,PI,floor,exp,tanh}=Math,TAU=PI*2,DEG=PI/180
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,soft=v=>(v=clamp(v),v*v*v*(v*(v*6-15)+10)),frac=v=>v-floor(v)
const hump=(u,a=.25)=>u<=0||u>=1?0:u<a?sin(PI/2*u/a):cos(PI/2*(u-a)/(1-a))**1.4 // from nothing to full and back to nothing
const pop=(u,o=1.4)=>{u=clamp(u);const v=u-1;return 1+(o+1)*v*v*v+o*v*v} // arrives a little too far, then settles

function curve(keys){ // monotone cubics through [time, value], or [time, value, slope in, slope out] where a blow breaks the flow
 const n=keys.length,d=[],mi=[],mo=[]
 for(let i=0;i<n-1;i++)d.push((keys[i+1][1]-keys[i][1])/(keys[i+1][0]-keys[i][0]))
 for(let i=0;i<n;i++){let m=0;if(i&&i<n-1&&d[i-1]*d[i]>0){const a=keys[i][0]-keys[i-1][0],b=keys[i+1][0]-keys[i][0];m=3*(a+b)/((2*b+a)/d[i-1]+(b+2*a)/d[i])}mi.push(keys[i][2]??m);mo.push(keys[i][3]??keys[i][2]??m)}
 return t=>{if(t<=keys[0][0])return keys[0][1];if(t>=keys[n-1][0])return keys[n-1][1];let i=0;while(t>keys[i+1][0])i++
  const h=keys[i+1][0]-keys[i][0],u=(t-keys[i][0])/h,v=1-u;return v*v*(1+2*u)*keys[i][1]+u*u*(3-2*u)*keys[i+1][1]+h*u*v*(v*mo[i]-u*mi[i+1])}
}
const LOOP0=6.4,PARTS=DATA.parts,K=['x','y','r','k','sx','sy','b','lit'],W=['sq','sw','br','jx','jy','aim','calm','sag','grow','fall'],NK=K.length,NP=PARTS.length,N=W.length+NP*NK
const w_=Object.fromEntries(W.map((n,i)=>[n,i])),at_=(i,k)=>W.length+i*NK+K.indexOf(k)
const ROLE={};PARTS.forEach((p,i)=>(ROLE[p.role]||=[]).push(i))
const GLOW=Array.from({length:N},(_,i)=>{const n=i-W.length;return n>=0&&(n%NK===7||n%NK===5&&PARTS[floor(n/NK)].role==='arc')}) // the channels that are light: lit itself, and the height of a lightning arc
const WHEEL=new Set((ROLE.wheel||[]).map(i=>at_(i,'r'))) // a turning wheel keeps turning through every act
// Tracks: "sq" for the whole, "role.channel" for parts. ~.03 starts each further part .03 s later; "open" and "curl" turn and bend outward on both sides.
function tracks(o){const out=[];for(const [name,keys] of Object.entries(o)){
 const f=typeof keys==='function'?keys:curve(keys);if(name in w_){out.push([w_[name],f,0,1]);continue}
 const m=name.match(/^(\w+)\.(\w+)(?:~([\d.]+))?$/);if(!m)throw Error('track '+name);const ch={open:'r',curl:'b'}[m[2]]||m[2];if(!K.includes(ch))throw Error('track '+name)
 ;(ROLE[m[1]]||[]).forEach((i,n)=>out.push([at_(i,ch),f,(+m[3]||0)*n,(ch!==m[2]?PARTS[i].side:1)*(ch==='lit'?1:PARTS[i].amp)]))}
 return out}

// Seconds in this file's own time; the engine stretches them so that `beat` falls on the game's beat. Distances in board units (5.49 to a
// phone pixel), angles in radians, sizes as shares (sx: .1 is 10% wider), lit from -1 (dull) over 0 (as painted) to 1 (bright).
const ringing=(t0,amp,freq,fade)=>t=>t<=t0?0:amp*sin(TAU*freq*(t-t0))*exp(-fade*(t-t0))*soft((1.3-t)/.25)
const THROB=(a,b,c=.03)=>[[0,0],[a,-c],[b,c*1.5],[b+.22,-c*.4],[b+.5,0]]
const shot=heavy=>({beat:.42,length:1.3,tracks:{
 aim:[[0,0],[.41,1],[.8,1],[1.3,0]],calm:[[0,0],[.35,-1],[.8,-1],[1.28,0]],sag:[[0,0],[.35,-1],[.8,-1],[1.28,0]],
 'barrel.k':[[0,0],[.26,0],[.39,-6*heavy],[.42,-4*heavy,60,-1100*heavy],[.475,-27*heavy],[.62,-15*heavy],[.95,0]],
 'barrel.sx':[[0,0],[.3,0],[.405,.1],[.47,-.05],[.7,0]],'barrel.lit':[[0,0],[.12,0],[.4,.4],[.46,.6],[.95,0]],
 'core.lit':[[0,0],[.4,1],[.5,1],[1.1,0]],'core.sx':[[0,0],[.38,-.1],[.47,.18],[.8,0]],'core.sy':[[0,0],[.38,-.1],[.47,.18],[.8,0]],
 'head.sy':[[0,0],[.3,.02],[.41,.035],[.49,-.05*heavy],[.7,.015],[.95,0]],'head.sx':[[0,0],[.41,-.02],[.49,.035*heavy],[.8,0]],'ring.lit':[[0,0],[.35,.8],[.5,1],[1.1,0]],
 jx:[[0,0],[.41,0],[.49,-5*heavy],[.66,1.5*heavy],[.9,0]],sq:[[0,0],[.41,-.006],[.49,.028*heavy],[.66,-.008],[.9,0]]},
 cues:[[.42,(add,spot)=>{const p=spot('barrel');add('flash',{x:p[0],y:p[1],life:.3,size:.75+.3*heavy});if(heavy>1)for(let i=0;i<4;i++)add('smoke',{x:p[0],y:p[1],vx:(i-1.5)*46,vy:-50-22*(i%2),size:.62+.12*i,life:.75,late:.09+.03*i})
  else for(let i=0;i<3;i++)add('spark',{x:p[0],y:p[1],vx:cos(i*2.1)*90,vy:sin(i*2.1)*70-30,size:.5,life:.45})}]]})
const ACTS={
 // A shield pulse: the gem dips, leaps up bright, and waves run out to both sides.
 pylon:{beat:.42,length:1.4,tracks:{
  'core.y':[[0,0],[.26,7],[.42,-20],[.6,-13],[.8,-15],[1.25,0]],'core.sx':[[0,0],[.26,.1],[.4,-.07],[.5,.16],[.72,0]],'core.sy':[[0,0],[.26,-.12],[.4,.12],[.5,.12],[.72,0]],'core.lit':[[0,0],[.22,.1],[.42,1],[.8,.9],[1.3,0]],
  'ring.y~.03':[[0,0],[.26,4],[.44,-9],[.66,2],[.95,0]],'ring.lit':[[0,0],[.4,.8],[1.1,0]],'wave.sx':[[0,0],[.28,-.25],[.46,.32],[.8,.05],[1.2,0]],'wave.sy':[[0,0],[.28,-.25],[.46,.32],[.8,.05],[1.2,0]],'wave.lit':[[0,0],[.42,1],[1.1,0]],
  'head.y':[[0,0],[.26,4],[.44,-7],[.7,0]],sq:THROB(.26,.42,-.03)},
  cues:[0,.15,.3].map((d,i)=>[.4+d,(add,spot)=>{const p=spot('core',.5);for(const s of [1,-1])add('wave',{x:p[0],y:p[1],side:s,life:.7,size:.8+i*.16,from:DATA.clear})}]).concat([[.42,add=>add('ring',{life:.7,to:215,wide:15})]])},
 // Power surges up: the housing shudders, the bolt blazes, an arc jumps between the posts.
 generator:{beat:.45,length:1.4,tracks:{
  'core.lit':[[0,0],[.18,.35],[.27,.2],[.45,1],[.85,.9],[1.3,0]],'core.sx':[[0,0],[.33,-.05],[.5,.13],[.8,0]],'core.sy':[[0,0],[.33,-.05],[.5,.13],[.8,0]],
  'node.y~.05':[[0,0],[.3,7],[.47,-13],[.64,3],[.85,0]],'node.lit':[[0,0],[.3,.4],[.45,1],[1,.6],[1.3,0]],'lid.y':[[0,0],[.3,4],[.48,-10],[.7,1],[.95,0]],'head.y':[[0,0],[.3,4],[.48,-8],[.7,1],[.95,0]],'ring.lit':[[0,0],[.45,1],[1.1,0]],
  'arc.sy':[[0,0],[.3,-.3],[.46,.7],[.62,.2],[.74,.5],[1.1,0]],'arc.lit':[[0,0],[.45,1],[1.1,0]],
  jx:t=>2.6*sin(TAU*9*t)*soft(t/.3)*soft((1-t)/.55),br:[[0,0],[.33,-.02],[.5,.045],[.75,0]],sq:THROB(.3,.47,-.035)},
  cues:[[.4,add=>{if(!ROLE.arc)add('arc',{life:.75,wide:15})}],[.45,(add,spot,o)=>{add('ring',{life:.65,to:225,wide:14});const p=spot('core',0);for(let i=0;i<7;i++){const a=PI*(1.05+.9*i/6);add('spark',{x:p[0]+cos(a)*70,y:p[1]+sin(a)*60,vx:cos(a)*150,vy:sin(a)*150,size:.75,life:.55,late:.02*(i%3)})}}]]},
 turret:shot(1),cannon:shot(1.55),
 // The way opens: the light draws together, bursts wide and flashes.
 gate:{beat:.5,length:1.45,tracks:{
  'door.lit':[[0,0],[.3,-.45],[.5,.2],[.78,.6],[1.35,0]],
  'ring.y~.05':[[0,0],[.3,3],[.5,-10],[.75,1],[1,0]],'ring.lit':[[0,0],[.3,.3],[.5,1],[1.2,0]],'core.y':[[0,0],[.3,3],[.5,-12],[.75,1],[1,0]],'core.lit':[[0,0],[.5,1],[1.2,0]],
  br:[[0,0],[.3,-.022],[.52,.04],[.8,0]],sq:THROB(.3,.5,-.03)},
  cues:[[.3,add=>add('open',{life:.85})],[.5,(add,spot)=>{const p=spot('door',.5);add('ring',{life:.7,to:220,wide:15});for(let i=0;i<8;i++){const a=TAU*(i+.4)/8;add('spark',{x:p[0]+cos(a)*46,y:p[1]+sin(a)*66,vx:cos(a)*170,vy:sin(a)*150,size:.8,life:.6,late:.025*(i%3)})}}],[.62,(add,spot)=>{const p=spot('door',.5);for(let i=0;i<4;i++)add('mote',{x:p[0]+(i-1.5)*26,y:p[1]+20,vx:(i-1.5)*30,vy:-120,size:.8,life:.7,late:.05*i})}]]},
 // The mouths draw in and cough out spores.
 organ:{beat:.48,length:1.5,tracks:{
  'stalk.sy~.05':[[0,0],[.28,-.1],[.47,.1],[.62,-.05],[.8,.02],[1.05,0]],'stalk.sx~.05':[[0,0],[.3,.12],[.46,-.07],[.62,.04],[.85,0]],'stalk.curl~.05':[[0,0],[.28,-.08],[.48,.1],[.7,-.05],[1.05,0]],
  'mouth.sx~.05':[[0,0],[.3,-.16],[.46,.22],[.68,-.04],[.95,0]],'mouth.sy~.05':[[0,0],[.3,-.12],[.46,.18],[.68,-.03],[.95,0]],'mouth.lit':[[0,0],[.46,1],[1.2,0]],'core.lit':[[0,0],[.46,1],[1.2,0]],'core.sx':[[0,0],[.3,-.14],[.48,.2],[.8,0]],'core.sy':[[0,0],[.3,-.14],[.48,.2],[.8,0]],
  'petal.open~.03':[[0,0],[.3,-.12],[.48,.2],[.75,-.04],[1.1,0]],'spore.y~.04':[[0,0],[.28,8],[.52,-20],[.8,-10],[1.2,0]],'spore.sx':[[0,0],[.3,-.1],[.5,.2],[.9,0]],'spore.sy':[[0,0],[.3,-.1],[.5,.2],[.9,0]],
  br:[[0,0],[.28,.045],[.47,-.035],[.66,.02],[.95,0]],sq:[[0,0],[.28,.055],[.47,-.045],[.66,.025],[.95,0]]},
  cues:[0,1,2].map(m=>[.46+m*.05,(add,spot,o)=>{for(let i=0;i<4;i++){const p=spot(DATA.vent,{n:m}),a=PI*(1.14+.24*i+.05*m);add('spore',{x:p[0],y:p[1],vx:cos(a)*(190+30*(i%2)),vy:sin(a)*170,size:.62+.2*((i+m)%3),life:.95,late:.02*i})}}])},
 // A slow warm pulse runs out along the roots and health rises.
 root:{beat:.5,length:1.55,tracks:{
  'core.lit':[[0,0],[.45,1],[.9,.85],[1.45,0]],'core.sx':[[0,0],[.3,-.06],[.52,.12],[.85,0]],'core.sy':[[0,0],[.3,-.06],[.52,.12],[.85,0]],'cap.sx':[[0,0],[.3,-.035],[.52,.06],[.85,-.01],[1.15,0]],'cap.sy':[[0,0],[.3,-.08],[.52,.09],[.85,-.02],[1.15,0]],'cap.y':[[0,0],[.3,4],[.52,-6],[.9,0]],'cap.lit':[[0,0],[.5,.5],[1.2,0]],
  'root.sx~.05':[[0,0],[.4,0],[.58,.2],[.85,0]],'root.sy~.05':[[0,0],[.4,0],[.58,.06],[.85,0]],'root.lit~.05':[[0,0],[.42,0],[.6,.8],[1.2,0]],'petal.open~.03':[[0,0],[.3,-.08],[.52,.13],[.95,0]],
  br:[[0,0],[.3,.03],[.5,-.02],[.7,.03],[1.1,0]],sq:[[0,0],[.3,.045],[.52,-.05],[.8,.012],[1.1,0]]},
  cues:[[.5,add=>add('ring',{life:.8,to:235,wide:17})],[.72,add=>add('ring',{life:.7,to:190,wide:11})],[.52,(add,spot,o)=>{for(let i=0;i<5;i++)add('plus',{x:(i-2)*46+(o.r(i)-.5)*14,y:-40-34*(i%2),vx:(i-2)*8,vy:-105,size:.8+.22*(i%2),life:.95,late:.06*(i*3%5)})}]]},
 // Only a wall, but a living one: it braces itself with one heavy breath.
 husk:{beat:.5,length:1.55,tracks:{
  'core.lit':[[0,0],[.45,.9],[1.3,0]],'core.sx':[[0,0],[.5,.12],[1,0]],'core.sy':[[0,0],[.5,.12],[1,0]],'petal.open~.04':[[0,0],[.28,-.05],[.52,.14],[.95,-.02],[1.3,0]],'stalk.curl~.04':[[0,0],[.28,-.06],[.52,.15],[1.2,0]],'root.sx~.04':[[0,0],[.5,.1],[1.1,0]],'root.open~.04':[[0,0],[.5,.05],[1.1,0]],'head.y':[[0,0],[.28,5],[.52,-9],[1.1,0]],'lid.open':[[0,0],[.5,.08],[1.1,0]],
  br:[[0,0],[.28,-.035],[.52,.08],[.95,-.01],[1.35,0]],sq:[[0,0],[.28,.045],[.52,-.055],[.95,.012],[1.35,0]]},
  cues:[[.5,(add,spot,o)=>{for(let i=0;i<5;i++)add('spore',{x:(i-2)*50,y:-60-60*(i%2),vx:(i-2)*30,vy:-70,size:.6,life:.9,late:.05*i})}]]},
 // The trail opens: everything ducks and pops, dust and leaves fly from the mouth.
 tunnel:{beat:.44,length:1.35,tracks:{
  sq:[[0,0],[.25,.07],[.44,-.065],[.62,.03],[.8,-.01],[1,0]],br:[[0,0],[.28,.05],[.44,-.03],[.62,.02],[.9,0]],
  'leaf.r~.03':[[0,0],[.26,.18],[.46,-.27],[.66,.14],[.86,-.06],[1.1,0]],'leaf.b~.03':[[0,0],[.28,.15],[.5,-.24],[.68,.15],[1,0]],'lid.y':[[0,0],[.28,5],[.45,-15],[.64,3],[.85,0]],'head.y':[[0,0],[.28,4],[.45,-10],[.64,2],[.85,0]],'ring.sx':[[0,0],[.28,-.04],[.45,.07],[.75,0]],'ring.sy':[[0,0],[.28,-.05],[.45,.07],[.75,0]],'ring.lit':[[0,0],[.45,.9],[1.1,0]],
  'door.sx':[[0,0],[.28,-.06],[.45,.06],[.8,0]],'door.sy':[[0,0],[.28,-.1],[.45,.05],[.8,0]],'root.open~.03':[[0,0],[.28,-.03],[.46,.07],[.75,0]],'core.lit':[[0,0],[.44,1],[1.1,0]],'banner.b':[[0,0],[.28,.2],[.46,-.4],[.7,.15],[1.1,0]]},
  cues:[[.43,(add,spot,o)=>{for(let i=0;i<5;i++)add('smoke',{x:(i-2)*30,y:-22,vx:(i-2)*72,vy:-36-30*(i%2),size:.75+.15*(i%3),life:.62,late:.02*(i%2)});for(let i=0;i<5;i++){const a=PI*(1.16+.17*i);add('leaf',{x:cos(a)*40,y:-70+sin(a)*20,vx:cos(a)*170,vy:sin(a)*250,size:.85,life:.95,turn:i%2?7:-6,late:.02*i})}}]]},
 // The lid jumps, light spills, sparkles.
 cache:{beat:.46,length:1.45,tracks:{
  'lid.y':[[0,0],[.28,5],[.46,-20],[.66,-13],[.95,-15],[1.2,2],[1.36,0]],'lid.r':[[0,0],[.28,-.015],[.47,.17],[.68,.12],[.95,.135],[1.2,0]],'strap.y':[[0,0],[.28,4],[.46,-18],[.66,-12],[.95,-13],[1.2,0]],
  'core.y':[[0,0],[.28,4],[.46,-9],[.62,2],[.8,0]],'core.r':[[0,0],[.3,.1],[.48,-.18],[.68,.1],[.95,0]],'core.lit':[[0,0],[.46,1],[1.25,0]],'glow.lit':[[0,0],[.46,1],[1.25,0]],'ring.lit':[[0,0],[.46,.8],[1.2,0]],'leaf.r~.03':[[0,0],[.28,.2],[.47,-.3],[.7,.12],[1.05,0]],
  sq:[[0,0],[.28,.07],[.46,-.05],[.64,.02],[1.14,0],[1.23,.03],[1.38,0]],br:[[0,0],[.28,.03],[.47,-.02],[.8,0]]},
  cues:[[.46,(add,spot,o)=>{for(let i=0;i<8;i++){const a=PI*(1.08+.84*i/7);add(i%2?'spark':'nut',{x:cos(a)*62,y:-DATA.top*.72+sin(a)*12,vx:cos(a)*140,vy:sin(a)*(165+40*(i%3)),size:.75+.2*(i%3),life:.95,turn:i%2?2:5-i,late:.03*(i*3%4)})}}]]},
 // It crouches, then snaps shut on whoever came near.
 drey:{beat:.42,length:1.3,tracks:{
  sq:[[0,0],[.24,.075],[.43,-.05],[.6,.035],[.76,-.012],[.95,0]],sw:[[0,0],[.24,-.045],[.43,.075],[.62,-.03],[.8,.012],[1,0]],jx:[[0,0],[.24,-7],[.43,11],[.64,-2],[.85,0]],br:[[0,0],[.3,.06],[.42,-.05],[.6,.03],[.9,0]],
  'head.y':[[0,0],[.24,13],[.43,-11],[.6,3],[.8,0]],'head.r':[[0,0],[.24,.05],[.43,-.075],[.62,.02],[.8,0]],'jaw.y':[[0,0],[.25,-22],[.43,8],[.58,-2],[.8,0]],'jaw.k':[[0,0],[.25,-6],[.43,11],[.62,-2],[.85,0]],
 'jaw.r':[[0,0],[.25,.15],[.43,-.08],[.58,.03],[.8,0]],'jaw.b':[[0,0],[.3,.2],[.42,-.06,-6,-2],[.55,.08],[.8,0]],'petal.open~.02':[[0,0],[.3,.42],[.42,-.12],[.58,.12],[.85,0]],'lid.open':[[0,0],[.3,.4],[.42,-.05],[.58,.08],[.85,0]],'lid.y':[[0,0],[.3,-22],[.42,3],[.55,-4],[.75,0]],'leaf.r~.02':[[0,0],[.3,.3],[.43,-.45],[.6,.22],[.8,-.08],[1.05,0]],'core.lit':[[0,0],[.3,.7],[.5,1],[1,0]],'banner.b':[[0,0],[.3,.3],[.45,-.5],[.7,.2],[1.05,0]],'tail.b':[[0,0],[.3,.3],[.45,-.4],[.7,.15],[1.05,0]]},
  cues:[[.42,(add,spot,o)=>{for(let i=0;i<7;i++){const a=PI*(1.04+.92*i/6);add(i%3===1?'spark':'leaf',{x:o.side*24+cos(a)*70,y:-95+sin(a)*40,vx:cos(a)*170+o.side*40,vy:sin(a)*190,size:.8+.15*(i%3),life:.8,turn:i%2?7:-7,late:.015*(i%3)})}add('snap',{x:o.side*105,y:-105,side:o.side,life:.34,size:1})}]]},
 // ---- Fort structures. Each rule has its own silhouette of motion and its own mark.
 // A card is pressed: rollers bear down, the sheet jumps up and a printed card flies off.
 press:{beat:.5,length:1.5,tracks:{
  'sheet.k':[[0,0],[.3,-26],[.52,24],[.7,14],[1.1,-6],[1.4,0]],'sheet.lit':[[0,0],[.5,.9],[1.2,0]],'core.y':[[0,0],[.28,7],[.46,-7],[.64,2],[.85,0]],'core.lit':[[0,0],[.25,.5],[.5,1],[1.2,0]],'core.sy':[[0,0],[.28,-.12],[.48,.12],[.75,0]],
  'head.y':[[0,0],[.28,11],[.48,-12],[.68,2],[.9,0]],'node.y~.05':[[0,0],[.28,5],[.48,-8],[.7,0]],'ring.lit':[[0,0],[.5,1],[1.2,0]],jx:t=>1.8*sin(TAU*8*t)*soft(t/.2)*soft((.5-t)/.2),sq:THROB(.3,.5,-.045)},
  cues:[[.5,(add,spot)=>{const p=spot('sheet',.6);add('card',{x:p[0],y:p[1],vx:26,vy:-150,size:1.25,life:.85,turn:.5});for(let i=0;i<5;i++){const a=PI*(1.15+.7*i/4);add('spark',{x:p[0]+cos(a)*36,y:p[1]+sin(a)*26,vx:cos(a)*130,vy:sin(a)*120,size:.62,life:.5,late:.02*(i%3)})}}]]},
 // The arm reaches, the torch blazes, a repair cross rises.
 welder:{beat:.5,length:1.55,tracks:{
  'arm.r':[[0,0],[.26,-.16],[.46,.2],[.6,.13],[.74,.2],[.9,.13],[1.3,0]],'arm.lit':[[0,0],[.45,.6],[1,.4],[1.4,0]],'flame.sy':[[0,0],[.3,-.2],[.48,.7],[.62,.35],[.76,.65],[1.2,0]],'flame.sx':[[0,0],[.48,.25],[1.2,0]],'flame.lit':[[0,0],[.45,1],[1.3,0]],'core.lit':[[0,0],[.45,1],[1.3,0]],
  'head.y':[[0,0],[.28,5],[.5,-7],[.75,0]],'node.y~.04':[[0,0],[.3,4],[.5,-6],[.75,0]],sq:THROB(.3,.5,-.03)},
  cues:[[.45,(add,spot)=>{const r=ROLE.flame?'flame':ROLE.arm?'arm':'core',p=spot(r);add('flash',{x:p[0],y:p[1],life:.34,size:.62});for(let i=0;i<9;i++){const a=PI*(.95+1.1*i/8);add('ember',{x:p[0],y:p[1],vx:cos(a)*(150+30*(i%3)),vy:sin(a)*150-20,g:360,size:.8+.2*(i%2),life:.62,late:.05*(i%4)})}}],[.62,add=>{for(let i=0;i<3;i++)add('plus',{x:(i-1)*56,y:-70-26*(i%2),vx:0,vy:-90,size:.95,life:.8,late:.07*i})}]]},
 // The jaws gape, lunge and shut. Teeth close on the bite.
 fang:{beat:.42,length:1.4,tracks:{
  'jaw.r':[[0,0],[.25,-.09],[.42,.15],[.56,.1],[.78,.02],[1.05,0]],'jaw.lit':[[0,0],[.42,.6],[1,0]],'head.y':[[0,0],[.27,6],[.42,-4],[.6,2],[.85,0]],'head.r':[[0,0],[.25,-.03],[.42,.04],[.62,-.01],[.9,0]],'stalk.sy':[[0,0],[.27,-.08],[.42,.09],[.65,-.02],[.95,0]],'stalk.b':[[0,0],[.27,-.09],[.42,.13],[.65,-.03],[1,0]],
  'core.lit':[[0,0],[.42,1],[1.1,0]],'core.sx':[[0,0],[.42,.25],[.8,0]],'core.sy':[[0,0],[.42,.25],[.8,0]],'petal.open~.03':[[0,0],[.27,.16],[.42,-.14],[.62,.05],[.95,0]],'root.open~.03':[[0,0],[.27,.06],[.42,-.05],[.8,0]],
  sq:[[0,0],[.27,.07],[.42,-.06],[.6,.03],[.85,0]],sw:[[0,0],[.25,-.03],[.42,.06],[.62,-.018],[.95,0]]},
  cues:[[.38,(add,spot,o)=>add('bite',{x:o.side*112,y:-120,side:o.side,life:.42,size:1.05})],[.44,(add,spot,o)=>{for(let i=0;i<5;i++){const a=PI*(1.1+.8*i/4);add('spore',{x:o.side*100+cos(a)*20,y:-110,vx:cos(a)*150,vy:sin(a)*150,size:.7,life:.6,late:.02*(i%2)})}}]]},
 // Tendrils rear up, then slap down and coil on the ground.
 tendril:{beat:.5,length:1.6,tracks:{
  'stalk.sy~.04':[[0,0],[.3,.13],[.5,-.1],[.75,.03],[1.1,0]],'stalk.curl~.04':[[0,0],[.3,-.17],[.5,.24],[.8,.1],[1.3,0]],'stalk.r~.04':[[0,0],[.3,-.07],[.5,.12],[.8,.03],[1.2,0]],'stalk.lit~.04':[[0,0],[.48,.6],[1.1,0]],
  'core.y':[[0,0],[.3,-12],[.5,13],[.75,-3],[1.05,0]],'core.lit':[[0,0],[.48,1],[1.3,0]],'core.sx':[[0,0],[.5,.14],[.9,0]],'core.sy':[[0,0],[.5,.14],[.9,0]],'ring.lit':[[0,0],[.5,.8],[1.2,0]],'root.open~.03':[[0,0],[.3,-.06],[.5,.1],[.9,0]],br:[[0,0],[.3,-.03],[.52,.04],[.9,0]],sq:[[0,0],[.3,-.04],[.5,.06],[.7,-.02],[1,0]]},
  cues:[[.48,add=>{for(let i=0;i<4;i++)add('coil',{x:[-118,118,-58,62][i],y:[-14,-10,34,38][i],life:.95,size:[.85,.85,.95,.95][i],late:.05*i,flip:i%2?-1:1})}],[.5,add=>add('ring',{life:.6,to:200,wide:12})]]},
 // The shell opens over its eggs, they flare and small shields rise.
 nursery:{beat:.5,length:1.55,tracks:{
  'petal.open~.03':[[0,0],[.28,-.05],[.52,.13],[.95,.08],[1.35,0]],'lid.y':[[0,0],[.28,5],[.52,-12],[.95,-8],[1.35,0]],'lid.r':[[0,0],[.28,.03],[.52,-.09],[.95,-.05],[1.35,0]],'core.lit~.05':[[0,0],[.5,1],[.9,.8],[1.4,0]],'core.y~.05':[[0,0],[.3,4],[.52,-12],[.72,2],[.95,0]],'core.sx~.05':[[0,0],[.52,.1],[.9,0]],'core.sy~.05':[[0,0],[.3,-.08],[.52,.14],[.9,0]],'root.open~.03':[[0,0],[.5,.05],[1.1,0]],
  br:[[0,0],[.28,.035],[.5,-.02],[.75,.02],[1.1,0]],sq:[[0,0],[.28,.05],[.52,-.045],[.8,.01],[1.1,0]]},
  cues:[[.5,add=>add('ring',{life:.75,to:225,wide:15})],[.52,add=>{for(let i=0;i<4;i++)add('shieldlet',{x:[-96,96,-34,38][i],y:[-60,-64,-120,-116][i],vx:0,vy:-62,size:[1,1,.85,.85][i],life:.95,late:.06*i})}]]},
 // The lantern swings out, flares, and the omen becomes a card.
 lantern:{beat:.5,length:1.6,tracks:{
  'swing.r':[[0,0],[.26,-.2],[.52,.26],[.8,-.13],[1.08,.05],[1.35,0]],'swing.lit':[[0,0],[.46,1],[.9,.7],[1.45,0]],'core.lit':[[0,0],[.46,1],[.9,.7],[1.45,0]],'core.sx':[[0,0],[.5,.16],[.95,0]],'core.sy':[[0,0],[.5,.16],[.95,0]],'stalk.b':[[0,0],[.28,-.09],[.52,.1],[.85,-.03],[1.2,0]],'petal.open~.03':[[0,0],[.28,-.06],[.52,.12],[1,0]],'root.open~.03':[[0,0],[.5,.05],[1,0]],sq:THROB(.28,.5,.035)},
  cues:[[.52,(add,spot)=>{const p=spot(ROLE.core?'core':'swing',.6);add('card',{x:p[0],y:p[1],vx:-18,vy:-120,size:1.2,life:.9,turn:-.45});for(let i=0;i<6;i++){const a=TAU*i/6;add('spore',{x:p[0]+cos(a)*30,y:p[1]+sin(a)*30,vx:cos(a)*110,vy:sin(a)*110,size:.6,life:.65,late:.02*(i%2)})}}]]},
 // An acorn drops in: it hops over the rim, everything bounces.
 granary:{beat:.52,length:1.45,tracks:{
  'core.y~.04':[[0,0],[.4,0],[.52,10],[.68,-11],[.86,2],[1.05,0]],'core.r~.04':[[0,0],[.5,0],[.66,.13],[.84,-.05],[1.05,0]],'core.lit~.04':[[0,0],[.5,.9],[1.2,0]],'lid.y':[[0,0],[.3,-16],[.5,-18],[.68,2],[.85,0]],'lid.r':[[0,0],[.3,.12],[.5,.13],[.7,0]],'ring.lit':[[0,0],[.55,.8],[1.2,0]],'leaf.r~.03':[[0,0],[.45,.05],[.62,-.28],[.82,.12],[1.1,0]],
  sq:[[0,0],[.42,0],[.56,.065],[.72,-.035],[.9,.01],[1.1,0]],br:[[0,0],[.42,0],[.56,.035],[.74,-.012],[1,0]]},
  cues:[[.02,(add,spot)=>{const p=spot('core',.4);add('drop',{x:p[0],y:p[1]-6,from:170,life:.52,size:1.55})}],[.54,(add,spot)=>{const p=spot('core',.5);for(let i=0;i<7;i++){const a=PI*(1.08+.84*i/6);add(i%2?'spark':'leaf',{x:p[0]+cos(a)*50,y:p[1]+sin(a)*18,vx:cos(a)*150,vy:sin(a)*170,size:.75,life:.7,turn:i%2?2:6,late:.02*(i%3)})}}]]},
 // The bow draws back and looses its quill.
 ballista:{beat:.42,length:1.35,tracks:{
  aim:[[0,0],[.4,1],[.76,1],[1.35,0]],calm:[[0,0],[.35,-1],[.76,-1],[1.3,0]],sag:[[0,0],[.35,-1],[.76,-1],[1.3,0]],
  'barrel.k':[[0,0],[.2,-3],[.4,-15],[.42,-13,60,620],[.48,14],[.6,-7],[.78,2],[1,0]],'barrel.sx':[[0,0],[.4,-.09],[.48,.1],[.62,-.03],[.85,0]],'barrel.lit':[[0,0],[.4,.4],[.5,.5],[1,0]],'head.y':[[0,0],[.4,3],[.5,-6],[.7,1],[.9,0]],'leaf.r~.03':[[0,0],[.4,.1],[.52,-.25],[.75,.1],[1,0]],'core.lit':[[0,0],[.42,.8],[1,0]],sq:[[0,0],[.4,.02],[.5,-.03],[.7,.012],[.9,0]]},
  cues:[[.42,(add,spot)=>{const p=spot('barrel');for(let i=0;i<4;i++){const a=TAU*(i+.3)/4;add('leaf',{x:p[0],y:p[1],vx:cos(a)*80,vy:sin(a)*70-30,size:.55,life:.55,turn:i%2?7:-7})}}]]},
 // The vine draws tight and thorns stab out all round.
 briar:{beat:.4,length:1.35,tracks:{
  'jaw.sx~.02':[[0,0],[.25,-.18],[.41,.34],[.58,.12],[.85,0]],'jaw.sy~.02':[[0,0],[.25,-.22],[.41,.5],[.58,.16],[.85,0]],'jaw.lit~.02':[[0,0],[.4,.9],[.95,0]],'strap.y':[[0,0],[.25,4],[.41,-6],[.6,1],[.8,0]],'ring.sx':[[0,0],[.25,-.05],[.41,.07],[.7,0]],'ring.lit':[[0,0],[.4,.6],[.95,0]],'post.y~.03':[[0,0],[.25,4],[.41,-6],[.6,0]],'leaf.r~.03':[[0,0],[.26,.22],[.42,-.36],[.62,.15],[.95,0]],
  br:[[0,0],[.25,-.045],[.41,.055],[.6,-.012],[.85,0]],sq:[[0,0],[.25,.04],[.41,-.04],[.6,.015],[.85,0]]},
  cues:[[.38,add=>{for(let i=0;i<8;i++){const a=TAU*(i+.5)/8;add('thorn',{x:cos(a)*92,y:-52+sin(a)*52,a,life:.55,size:1.05,late:.012*(i%3)})}}],[.42,add=>{for(let i=0;i<4;i++)add('leaf',{x:(i-1.5)*50,y:-90,vx:(i-1.5)*70,vy:-120,size:.7,life:.7,turn:i%2?6:-6})}]]},
 // The pot bubbles over, a ladle dips, steam and a meal rise.
 kitchen:{beat:.5,length:1.5,tracks:{
  'arm.r':[[0,0],[.25,.2],[.5,-.2],[.72,.12],[.95,-.03],[1.2,0]],'lid.y':[[0,0],[.28,4],[.5,-20],[.72,-5],[.9,-9],[1.15,0]],'lid.r':[[0,0],[.5,.14],[.72,-.06],[1.05,0]],'flame.sy':[[0,0],[.45,.55],[.65,.2],[.85,.4],[1.3,0]],'flame.lit':[[0,0],[.45,1],[1.3,0]],'core.lit':[[0,0],[.48,1],[1.3,0]],'core.sy':[[0,0],[.3,-.05],[.5,.12],[.75,0]],'core.y':[[0,0],[.3,3],[.5,-6],[.75,0]],'swing.r':[[0,0],[.3,-.05],[.5,.07],[.75,-.035],[1.05,0]],'leaf.r~.03':[[0,0],[.3,.12],[.5,-.2],[.85,0]],
  sq:[[0,0],[.28,.05],[.5,-.04],[.72,.015],[1,0]],br:[[0,0],[.28,.03],[.5,-.015],[.8,0]]},
  cues:[[.42,(add,spot)=>{const p=spot(ROLE.core?'core':'base',ROLE.core?.6:.8);for(let i=0;i<5;i++)add('steam',{x:p[0]+(i-2)*24,y:p[1]-8,vx:(i-2)*22,vy:-120-20*(i%2),size:.9+.2*(i%2),life:.95,late:.05*(i*2%5)})}],[.55,add=>{for(let i=0;i<4;i++)add('plus',{x:(i-1.5)*58,y:-56-30*(i%2),vx:0,vy:-100,size:.95,life:.85,late:.06*i})}]]},
 // Cold gathers up the crystal and one hard flake flies.
 spire:{beat:.5,length:1.5,tracks:{
  'crystal.lit~.04':[[0,0],[.45,1],[.85,.7],[1.35,0]],'crystal.sy~.04':[[0,0],[.3,-.05],[.5,.09],[.75,-.01],[1,0]],'crystal.sx~.04':[[0,0],[.3,.05],[.5,-.02],[.9,0]],'core.lit':[[0,0],[.45,1],[1.35,0]],'core.y':[[0,0],[.3,4],[.5,-10],[.8,0]],'core.sx':[[0,0],[.5,.16],[.9,0]],'core.sy':[[0,0],[.5,.16],[.9,0]],'ring.lit':[[0,0],[.5,.9],[1.2,0]],sq:THROB(.3,.5,-.03)},
  cues:[[.12,(add,spot)=>{const p=spot(ROLE.core?'core':'crystal',.7);for(let i=0;i<6;i++){const a=TAU*i/6;add('flake',{x:p[0]+cos(a)*88,y:p[1]+sin(a)*70,vx:-cos(a)*190,vy:-sin(a)*150,size:.55,life:.42,turn:2})}}],[.5,(add,spot)=>{const p=spot(ROLE.core?'core':'crystal',.7);add('flake',{x:p[0],y:p[1],vx:0,vy:-34,size:2,life:.6,turn:1.4});for(let i=0;i<8;i++){const a=TAU*(i+.5)/8;add('hail',{x:p[0]+cos(a)*30,y:p[1]+sin(a)*26,vx:cos(a)*190,vy:sin(a)*160,size:.7,life:.6,turn:i%2?5:-5})}}]]},
 mortar:(o=>({...o,tracks:{...o.tracks,'crystal.lit':[[0,0],[.4,1],[1,0]],'swing.y':[[0,0],[.41,2],[.5,-5],[.8,0]]},cues:[[.42,(add,spot)=>{const p=spot('barrel');add('flash',{x:p[0],y:p[1],life:.28,size:.85});for(let i=0;i<4;i++)add('smoke',{x:p[0],y:p[1],vx:(i-1.5)*50,vy:-46-22*(i%2),size:.6+.12*i,life:.72,late:.06+.03*i});for(let i=0;i<6;i++){const a=PI*(1.05+.9*i/5);add('hail',{x:p[0],y:p[1],vx:cos(a)*170,vy:sin(a)*170,g:300,size:.7,life:.6,turn:6})}}]]}))(shot(1.3)),
 // The hearth roars, warmth rolls out over the ground.
 hearth:{beat:.5,length:1.6,tracks:{
  'flame.sy~.03':[[0,0],[.28,-.18],[.5,.42],[.68,.2],[.86,.34],[1.35,0]],'flame.sx~.03':[[0,0],[.5,.16],[1.2,0]],'flame.lit':[[0,0],[.45,1],[1.4,0]],'core.lit':[[0,0],[.45,1],[.95,.8],[1.45,0]],'core.sx':[[0,0],[.5,.07],[.95,0]],'core.sy':[[0,0],[.5,.07],[.95,0]],'door.lit':[[0,0],[.45,1],[.95,.8],[1.45,0]],'lid.y':[[0,0],[.28,4],[.5,-7],[.75,1],[.95,0]],'head.y':[[0,0],[.28,3],[.5,-6],[.8,0]],br:[[0,0],[.3,-.02],[.52,.035],[.85,0]],sq:THROB(.3,.5,-.03)},
  cues:[[.5,add=>add('ring',{life:.85,to:235,wide:18,name:'heat'})],[.68,add=>add('ring',{life:.7,to:195,wide:11,name:'heat'})],[.46,(add,spot)=>{const p=spot(ROLE.flame?'flame':ROLE.core?'core':'base',.6);for(let i=0;i<9;i++)add('ember',{x:p[0]+(i-4)*13,y:p[1],vx:(i-4)*28,vy:-130-34*(i%3),size:.95,life:.95,late:.03*(i*4%5)})}],[.6,add=>{for(let i=0;i<2;i++)add('plus',{x:i?92:-92,y:-54,vx:0,vy:-90,size:.95,life:.85,late:.08*i})}]]},
 // A great shield stands up in front of the wall.
 bastion:{beat:.48,length:1.5,tracks:{
  'shield.y':[[0,0],[.28,7],[.48,-16],[.7,-11],[1.05,-11],[1.3,0]],'shield.sx':[[0,0],[.28,-.06],[.5,.16],[1,.11],[1.3,0]],'shield.sy':[[0,0],[.28,-.08],[.5,.16],[1,.11],[1.3,0]],'shield.lit':[[0,0],[.46,1],[1,.8],[1.4,0]],'core.lit':[[0,0],[.46,1],[1.35,0]],'core.y':[[0,0],[.28,4],[.48,-8],[.8,0]],'stone.y~.03':[[0,0],[.28,3],[.48,-8],[.66,1],[.85,0]],'crystal.lit':[[0,0],[.46,.9],[1.2,0]],'banner.b':[[0,0],[.3,.2],[.5,-.35],[.8,.1],[1.1,0]],sq:THROB(.28,.48,-.04),br:[[0,0],[.28,-.02],[.5,.03],[.8,0]]},
  cues:[[.46,add=>add('ring',{life:.7,to:225,wide:17})],[.5,add=>{for(const s of [-1,1])add('shieldlet',{x:s*104,y:-78,vx:0,vy:-52,size:1.5,life:.95})}]]},
 // The vane spins up, reads the sky and hands over a card.
 weather:{beat:.55,length:1.7,tracks:{
  'wheel.r':t=>{const u=clamp(t/1.7);return .64*TAU*u*u*(3-2*u)},'wheel.lit':[[0,0],[.5,.7],[1.4,0]],'arm.r':[[0,0],[.3,.12],[.55,-.16],[.85,.07],[1.2,0]],'banner.b':[[0,0],[.3,.2],[.55,-.35],[.9,.15],[1.3,0]],'core.lit':[[0,0],[.5,1],[1.4,0]],'core.y':[[0,0],[.3,3],[.55,-7],[.85,0]],'head.y':[[0,0],[.3,4],[.55,-7],[.8,1],[1,0]],'crystal.lit':[[0,0],[.5,.8],[1.3,0]],sq:THROB(.32,.55,-.028)},
  cues:[[.55,(add,spot)=>{const p=spot(ROLE.wheel?'wheel':'core',.2);add('card',{x:p[0]+8,y:p[1]+16,vx:30,vy:-96,size:1.2,life:.95,turn:.4});for(let i=0;i<6;i++){const a=TAU*(i+.5)/6;add('flake',{x:p[0]+cos(a)*34,y:p[1]+sin(a)*24,vx:cos(a)*120,vy:sin(a)*90,size:.6,life:.75,turn:2})}}]]},
 // The stones lift apart, glow between, and close: shields for those in contact.
 iceCairn:{beat:.5,length:1.5,tracks:{
  'stone.y~.03':[[0,0],[.28,4],[.5,-13],[.72,-7],[1.02,0]],'stone.r~.04':[[0,0],[.5,.045],[.75,-.02],[1.02,0]],'stone.lit~.03':[[0,0],[.48,.8],[1.25,0]],'crystal.lit':[[0,0],[.48,1],[1.3,0]],'crystal.sy':[[0,0],[.3,-.05],[.5,.12],[.85,0]],'core.lit':[[0,0],[.48,1],[1.3,0]],'core.sx':[[0,0],[.5,.14],[.9,0]],'core.sy':[[0,0],[.5,.14],[.9,0]],sq:THROB(.28,.5,-.025)},
  cues:[[.5,add=>add('ring',{life:.7,to:215,wide:14})],[.52,add=>{for(let i=0;i<3;i++){const a=PI*(1.02+.48*i);add('shieldlet',{x:cos(a)*112,y:-74+sin(a)*52,vx:cos(a)*34,vy:-20,size:1.05,life:.85,late:.05*i})}}]]},
 // The bell swings and hail falls on every hex around it.
 hailBell:{beat:.5,length:1.7,tracks:{
  'swing.r':[[0,0],[.25,-.2],[.5,.24],[.78,-.16],[1.06,.09],[1.32,-.03],[1.6,0]],'swing.lit':[[0,0],[.48,.9],[1.3,0]],'core.r':[[0,0],[.25,.18],[.5,-.3],[.78,.2],[1.06,-.1],[1.4,0]],'core.lit':[[0,0],[.48,1],[1.3,0]],'head.y':[[0,0],[.5,3],[.7,0]],'crystal.lit~.04':[[0,0],[.5,.8],[1.2,0]],sw:[[0,0],[.25,-.012],[.5,.018],[.78,-.012],[1.1,0]],sq:THROB(.28,.5,-.018)},
  cues:[0,.2].map((d,i)=>[.5+d,add=>add('ring',{life:.65,to:225-25*i,wide:14-3*i})]).concat([[.44,(add,spot,o)=>{for(let i=0;i<14;i++){const a=TAU*i/14,R=.72+.28*o.r(i);add('fallen',{x:cos(a)*165*R,y:-6+sin(a)*88*R,size:.95+.3*(i%2),life:.5+.12*(i%3),late:.045*(i*5%7)})}}]])},
}
const COLD={spire:1,mortar:1,hearth:1,bastion:1,weather:1,iceCairn:1,hailBell:1}
const HIT={tracks:{
 jx:[[0,0],[.05,9,120,60],[.09,10],[.2,-4],[.32,2],[.5,0]],sw:[[0,0],[.08,.045],[.21,-.022],[.34,.009],[.52,0]],sq:[[0,0],[.07,.04],[.19,-.02],[.32,.007],[.5,0]],
 'core.lit':[[0,0],[.05,.9],[.13,-.6],[.22,.5],[.33,-.2],[.5,0]],'door.lit':[[0,0],[.05,.8],[.13,-.5],[.24,.3],[.45,0]],'arc.sy':[[0,0],[.08,-.6],[.22,.3],[.45,0]],
 'barrel.r':[[0,0],[.08,.09],[.21,-.05],[.34,.02],[.5,0]],'head.r':[[0,0],[.08,.035],[.21,-.02],[.45,0]],'jaw.y':[[0,0],[.08,-6],[.2,2],[.4,0]],'node.y~.03':[[0,0],[.08,-6],[.2,2],[.36,0]],'lid.y':[[0,0],[.08,-7],[.2,1.5],[.36,0]],'ring.y~.03':[[0,0],[.08,-5],[.2,1.5],[.36,0]],
 'leaf.r~.03':[[0,0],[.08,.3],[.21,-.2],[.36,.08],[.55,0]],'petal.open~.03':[[0,0],[.09,-.16],[.24,.07],[.5,0]],'stalk.curl~.03':[[0,0],[.09,-.14],[.24,.06],[.5,0]],'cap.sy':[[0,0],[.08,-.09],[.22,.04],[.45,0]],'cap.r':[[0,0],[.08,.05],[.22,-.03],[.45,0]],'swing.r':[[0,0],[.1,.14],[.27,-.09],[.42,.03],[.58,0]],'arm.r':[[0,0],[.08,.1],[.22,-.05],[.45,0]],'flame.sy':[[0,0],[.08,-.35],[.26,.12],[.5,0]],'sheet.r':[[0,0],[.08,.06],[.22,-.03],[.45,0]],'stone.y~.03':[[0,0],[.08,-6],[.2,1.5],[.36,0]],'stone.r~.03':[[0,0],[.08,.04],[.22,-.015],[.4,0]],'crystal.r':[[0,0],[.08,.035],[.21,-.02],[.4,0]],'crystal.lit':[[0,0],[.05,.9],[.15,-.3],[.4,0]],'shield.y':[[0,0],[.08,-5],[.2,1],[.36,0]],'shield.lit':[[0,0],[.05,.8],[.4,0]],'spore.y~.03':[[0,0],[.1,9],[.28,-3],[.5,0]],'banner.b':[[0,0],[.1,.35],[.28,-.18],[.55,0]],'tail.b':[[0,0],[.1,.3],[.28,-.14],[.55,0]]},
 cues:[[.02,(add,spot,o)=>{for(let i=0;i<4;i++)add(DATA.living?'spore':DATA.kind in COLD?'hail':'chip',{x:-o.side*48,y:-DATA.top*.5+(i-1.5)*22,vx:-o.side*(60+45*(i%2)),vy:-120+45*i,g:420,size:.6+.15*(i%2),life:.5,turn:i%2?8:-8})}]]}
// How the whole gives way, over the fall (0 to 1, about 1.25 s).
const CRUMBLE=tracks({jx:t=>3.4*sin(TAU*15*t)*soft(t/.08)*soft((.3-t)/.16),sq:[[0,0],[.1,-.015],[.45,.14],[.7,.3]],'core.lit':[[0,0],[.05,.9],[.1,-.6],[.15,.4],[.22,-1]],'flame.sy':[[0,0],[.12,-.7],[.3,-.9]],'crystal.lit':[[0,0],[.06,1],[.2,0]],'door.lit':[[0,0],[.05,.8],[.1,-.5],[.15,.3],[.22,-1]]})
const WILT=tracks({sq:[[0,0],[.1,-.03],[.3,.2],[.55,.5],[.8,.62]],br:[[0,0],[.1,-.03],[.4,.1]],sw:[[0,0],[.12,-.03],[.45,.1]],'core.lit':[[0,0],[.08,.6],[.25,-1]],'mouth.lit':[[0,0],[.25,-.6]],'petal.open~.02':[[0,0],[.1,-.05],[.4,.55]],'stalk.curl~.03':[[0,0],[.1,-.08],[.42,.75]],'cap.r':[[0,0],[.45,.16]],'cap.sy':[[0,0],[.45,-.2]]})
const dust=(n,k)=>(add,spot,o)=>{for(let i=0;i<n;i++){const x=(i/(n-1)*2-1);add('smoke',{x:x*DATA.half*.72,y:-10-16*(i%2),vx:x*70,vy:-34-26*(i%3),size:(.9+.3*(i%3))*k,life:.62,late:.03*(i*2%5)})}}
const DUST=[[.3,dust(5,.75)],[.42,dust(6,.85)],[.52,(add,spot,o)=>{for(let i=0;i<6;i++){const a=PI*(1.1+.8*i/5);add(DATA.kind in COLD?'hail':'chip',{x:cos(a)*50,y:-30,vx:cos(a)*190,vy:sin(a)*230,g:620,size:.75+.25*(i%2),life:.62,turn:i%2?9:-9})}}]]
const SAG=[[.36,(add,spot,o)=>{for(let i=0;i<7;i++)add('spore',{x:(i-3)*36,y:-50-26*(i%2),vx:(i-3)*24,vy:-95-20*(i%3),size:.65+.2*(i%3),life:.85,late:.04*(i*3%5)})}],[.44,dust(6,.95)]]
const RISE=[[.03,dust(5,.8)],[.55,dust(4,.6)]]
// ---- At rest. Whole numbers of waves per loop, so it has no seam.
const wave=(A,n,o=0)=>sin(A*n+o)
const leaves=(put,A)=>{put('leaf.r',n=>.075*wave(A,3,n*1.3)+.03*wave(A,7,n*2.1));put('leaf.b',n=>.1*wave(A,3,n*1.3-.8));put('banner.b',n=>.16*wave(A,4,n)+.05*wave(A,9));put('banner.r',n=>.04*wave(A,4,n+.6));put('tail.b',.12*wave(A,2));put('tail.r',.03*wave(A,2,.7))}
const power_=(put,q,A,lit)=>{put('core.lit',mix(-.85,lit,q));put('circuit.lit',mix(-1,.1+lit,q));put('base.lit',mix(-.85,0,q));for(const r of ['head','sheet','arm','flame'])put(r+'.lit',mix(-.85,0,q))}
// What small parts do at rest, whatever they belong to.
const bits=(put,A)=>{put('flame.sy',n=>.13*wave(A,7,n*2)+.07*wave(A,11,n));put('flame.sx',n=>-.05*wave(A,7,n*2));put('flame.b',n=>.1*wave(A,5,n));put('flame.lit',n=>.28+.22*wave(A,7,n)+.1*wave(A,13));put('swing.r',.05*wave(A,2));put('stalk.b',n=>.08*wave(A,2,n*1.7)+.02*wave(A,5,n));put('petal.open',n=>.032*wave(A,2,n*1.1));put('crystal.lit',n=>.22+.22*wave(A,3,-n*1.1));put('wheel.r',A)}
const REST={
 any(put,A,q){leaves(put,A);put('sq',.012*wave(A,3))},
 pylon(put,A,q){power_(put,q,A,.32+.32*wave(A,4));put('core.y',mix(3,-3+4.6*wave(A,2),q));put('core.sx',.022*wave(A,4,.5)*q);put('core.sy',.022*wave(A,4,.5)*q);put('ring.y',n=>1.3*wave(A,2,-.7-n)*q);put('wave.sx',n=>(.07*wave(A,4,-n))*q);put('wave.sy',n=>(.07*wave(A,4,-n))*q);put('wave.lit',mix(-.8,.3+.3*wave(A,4,.5),q));put('sq',.005*wave(A,4,1))},
 generator(put,A,q){power_(put,q,A,.35+.35*wave(A,5));put('node.y',n=>2.6*wave(A,5,n*PI)*q);put('node.lit',n=>mix(-.6,.3+.3*wave(A,5,n*PI),q));put('lid.y',1.8*wave(A,5,.4)*q);put('head.y',1.8*wave(A,5,.4)*q);put('core.sx',.02*wave(A,5)*q);put('core.sy',.02*wave(A,5)*q);put('arc.sy',q*(.13*wave(A,7)+.07*wave(A,11,1))-1*(1-q));put('arc.x',2*wave(A,9)*q);put('br',.011*wave(A,5)*q);put('sq',.009*wave(A,5,2.2)*q)},
 turret(put,A,q){power_(put,q,A,.3+.3*wave(A,4));put('barrel.r',(.085*wave(A,1)+.03*wave(A,3,1))*q+.42*(1-q));put('head.r',.012*wave(A,1,-.4)*q);put('head.y',1.1*wave(A,3)*q);put('barrel.lit',mix(-.6,.1+.1*wave(A,4,1),q));put('ring.lit',mix(-.5,.2+.2*wave(A,4),q));put('sq',.005*wave(A,3))},
 cannon(put,A,q){power_(put,q,A,.3+.3*wave(A,3));put('barrel.r',(.045*wave(A,1)+.012*wave(A,3,1))*q+.3*(1-q));put('barrel.lit',mix(-.5,.08+.08*wave(A,3),q));put('barrel.k',1.3*wave(A,2)*q);put('head.r',.007*wave(A,1,-.4)*q);put('head.y',1*wave(A,3)*q);put('ring.lit',mix(-.5,.2+.2*wave(A,3),q));put('sq',.006*wave(A,3))},
 gate(put,A,q){put('door.lit',mix(-.75,.28+.28*wave(A,3)+.06*wave(A,8),q));put('door.sx',.006*wave(A,3)*q);put('ring.y',n=>1.6*wave(A,2,-n)*q);put('ring.lit',mix(-.4,.25+.25*wave(A,3,-1),q));put('core.y',2.2*wave(A,2)*q);power_(put,q,A,.3+.3*wave(A,3));put('br',.013*wave(A,2));put('sq',.013*wave(A,2,1))},
 organ(put,A){put('stalk.b',n=>.075*wave(A,2,n*1.7)+.025*wave(A,5,n));put('stalk.sy',n=>.022*wave(A,3,n*2.1));put('stalk.sx',n=>-.018*wave(A,3,n*2.1));put('mouth.sx',n=>.045*wave(A,3,n*2.1+.6));put('mouth.sy',n=>.045*wave(A,3,n*2.1+.6));put('mouth.lit',n=>.25+.25*wave(A,3,n*2.1));put('core.lit',.25+.25*wave(A,3));put('petal.open',n=>.035*wave(A,2,n*1.2));put('spore.y',n=>7*wave(A,2,n*1.9));put('spore.x',n=>4*wave(A,1,n*1.3));put('spore.r',n=>.16*wave(A,1,n));put('br',.014*wave(A,3,.3));put('sq',.013*wave(A,3))},
 root(put,A){put('cap.sy',.022*wave(A,2,.4));put('cap.sx',-.009*wave(A,2,.4));put('cap.r',.011*wave(A,1));put('core.lit',.3+.3*wave(A,3));put('core.sx',.025*wave(A,3));put('core.sy',.025*wave(A,3));put('root.sx',n=>.045*wave(A,2,-n));put('root.lit',n=>.1+.1*wave(A,2,-n));put('petal.open',n=>.03*wave(A,2,n*1.2));put('stalk.b',n=>.05*wave(A,2,n));put('sw',.006*wave(A,1,1));put('br',.014*wave(A,2));put('sq',.015*wave(A,2))},
 husk(put,A){put('petal.open',n=>.032*wave(A,2,n*1.1));put('stalk.b',n=>.05*wave(A,2,n*1.5));put('core.lit',.2+.2*wave(A,2));put('core.sx',.03*wave(A,2));put('core.sy',.03*wave(A,2));put('head.y',1.6*wave(A,2,.5));put('lid.open',.012*wave(A,2));put('root.sx',n=>.03*wave(A,2,-n));put('br',.024*wave(A,2));put('sq',.021*wave(A,2,.5))},
 tunnel(put,A){leaves(put,A);put('ring.lit',.16+.16*wave(A,3));put('core.lit',.25+.25*wave(A,3)+.08*wave(A,8));put('lid.y',1.1*wave(A,2));put('root.open',n=>.008*wave(A,2,n));put('sw',.004*wave(A,1));put('br',.008*wave(A,2));put('sq',.013*wave(A,2,.6))},
 cache(put,A){leaves(put,A);put('lid.y',-1.8+1.8*wave(A,2));put('lid.r',.007*wave(A,2,.6));put('strap.y',-1.2+1.2*wave(A,2));put('core.r',.055*wave(A,2,1));put('core.lit',.25+.25*wave(A,3));put('glow.lit',.3+.3*wave(A,3));put('sq',.011*wave(A,2,.5))},

 press(put,A,q){power_(put,q,A,.3+.3*wave(A,4));put('sheet.k',(-3+5*wave(A,2))*q-8*(1-q));put('core.y',1.4*wave(A,4)*q);put('core.sy',.03*wave(A,4,.8)*q);put('node.y',n=>2.4*wave(A,4,n*PI)*q);put('node.lit',n=>mix(-.6,.35+.35*wave(A,4,n*PI),q));put('head.y',2.2*wave(A,4,2)*q);put('ring.lit',mix(-.5,.2+.2*wave(A,4),q));put('sq',.007*wave(A,4,1)*q)},
 welder(put,A,q){power_(put,q,A,.3+.3*wave(A,4));put('arm.r',(.05*wave(A,1)+.02*wave(A,3,1))*q+.09*(1-q));put('flame.sy',q*(.16*wave(A,9)+.1*wave(A,13))-.92*(1-q));put('flame.sx',-.05*wave(A,9)*q);put('node.y',n=>1.8*wave(A,3,n*PI)*q);put('ring.lit',mix(-.5,.2+.2*wave(A,4),q));put('head.y',1.4*wave(A,3)*q);put('sq',.006*wave(A,3)*q)},
 fang(put,A){bits(put,A);put('jaw.r',n=>.03+.035*wave(A,2,n*.4));put('head.y',1.5+1.5*wave(A,2,.5));put('head.r',.012*wave(A,1));put('core.lit',.3+.3*wave(A,3));put('core.y',2.6*wave(A,2,1));put('root.open',n=>.025*wave(A,2,n));put('sw',.012*wave(A,1));put('br',.014*wave(A,2));put('sq',.014*wave(A,2,.4))},
 tendril(put,A){bits(put,A);put('stalk.b',n=>.05*wave(A,2,n*2.1+1));put('stalk.sy',n=>.025*wave(A,3,n*2));put('core.y',4*wave(A,2));put('core.r',.05*wave(A,1));put('core.lit',.3+.3*wave(A,3));put('ring.lit',.1+.1*wave(A,3));put('br',.01*wave(A,2));put('sq',.01*wave(A,2))},
 nursery(put,A){bits(put,A);put('lid.r',.012*wave(A,2));put('core.lit',n=>.3+.3*wave(A,3,n*1.6));put('core.sy',n=>.035*wave(A,3,n*1.6));put('core.y',n=>1.4*wave(A,3,n*1.6));put('root.open',n=>.02*wave(A,2,n));put('br',.02*wave(A,2));put('sq',.018*wave(A,2,.5))},
 lantern(put,A){bits(put,A);put('swing.r',.03*wave(A,2));put('swing.lit',.3+.3*wave(A,3));put('core.lit',.4+.4*wave(A,3));put('core.sx',.025*wave(A,3));put('core.sy',.025*wave(A,3));put('root.open',n=>.02*wave(A,2,n));put('sw',.008*wave(A,1));put('br',.01*wave(A,2));put('sq',.012*wave(A,2,.5))},
 granary(put,A){bits(put,A);leaves(put,A);put('core.y',n=>1.3*wave(A,2,n*2));put('core.r',n=>.022*wave(A,2,n*2));put('core.lit',n=>.16+.16*wave(A,3,n*1.4));put('lid.r',.012*wave(A,2));put('ring.lit',.12+.12*wave(A,3));put('br',.008*wave(A,2));put('sq',.013*wave(A,2,.6))},
 ballista(put,A){bits(put,A);leaves(put,A);put('barrel.r',.07*wave(A,1)+.02*wave(A,3,1));put('barrel.k',1.4*wave(A,2));put('head.r',.008*wave(A,1));put('core.lit',.15+.15*wave(A,3));put('sq',.008*wave(A,2))},
 briar(put,A){bits(put,A);leaves(put,A);put('jaw.sy',n=>.05*wave(A,2,n*1.7));put('jaw.lit',n=>.14+.14*wave(A,3,n*1.4));put('ring.sx',.008*wave(A,2));put('strap.y',1.2*wave(A,2));put('sw',.008*wave(A,1));put('br',.014*wave(A,2));put('sq',.012*wave(A,2,.6))},
 kitchen(put,A){put('stalk.b',.22*wave(A,2)+.08*wave(A,5));put('stalk.sy',.07*wave(A,3));put('stalk.sx',.1*wave(A,3,1));bits(put,A);leaves(put,A);put('arm.r',.07*wave(A,2)+.02*wave(A,5));put('lid.y',-1.6+1.6*wave(A,6)*(.6+.4*wave(A,1)));put('core.lit',.25+.25*wave(A,4));put('core.y',1.1*wave(A,4));put('sq',.01*wave(A,2))},
 spire(put,A){bits(put,A);put('core.lit',.35+.35*wave(A,3));put('core.y',-2+4*wave(A,2));put('core.r',.05*wave(A,1));put('crystal.sy',n=>.012*wave(A,2,n));put('ring.lit',.2+.2*wave(A,3));put('sq',.008*wave(A,2))},
 mortar(put,A){bits(put,A);put('barrel.r',.05*wave(A,1)+.012*wave(A,3,1));put('barrel.lit',.12+.12*wave(A,3));put('barrel.k',1.2*wave(A,2));put('core.lit',.3+.3*wave(A,3));put('head.y',1*wave(A,2));put('sq',.008*wave(A,2))},
 hearth(put,A){bits(put,A);put('core.lit',.35+.2*wave(A,5)+.12*wave(A,9));put('door.lit',.35+.2*wave(A,5)+.12*wave(A,9));put('lid.y',.8*wave(A,2));put('sq',.01*wave(A,2))},
 bastion(put,A){bits(put,A);leaves(put,A);put('shield.lit',.25+.25*wave(A,2));put('shield.y',1.6*wave(A,2));put('core.lit',.3+.3*wave(A,3));put('stone.y',n=>.8*wave(A,2,n));put('sq',.007*wave(A,2))},
 weather(put,A){bits(put,A);leaves(put,A);put('arm.r',.09*wave(A,1)+.03*wave(A,3));put('core.lit',.35+.35*wave(A,3));put('head.r',.008*wave(A,2));put('sw',.004*wave(A,1));put('sq',.007*wave(A,2))},
 iceCairn(put,A){bits(put,A);put('stone.y',n=>1.8*wave(A,2,-n*.8)-1.5);put('stone.r',n=>.008*wave(A,1,n));put('stone.lit',n=>.1+.1*wave(A,3,-n));put('core.lit',.35+.35*wave(A,3));put('sq',.005*wave(A,2))},
 hailBell(put,A){bits(put,A);put('swing.r',.004*wave(A,2));put('core.r',-.045*wave(A,2,-.5));put('core.lit',.3+.3*wave(A,3));put('swing.lit',.12+.12*wave(A,3));put('sq',.006*wave(A,2))},
 drey(put,A){leaves(put,A);put('core.lit',.2+.2*wave(A,3));put('petal.open',n=>.03*wave(A,2,n));put('lid.y',1.3*wave(A,2));put('jaw.r',.02*wave(A,2,1));put('head.y',2.4*wave(A,2));put('head.r',.02*wave(A,1));put('sw',.012*wave(A,1)+.004*wave(A,3));put('br',.013*wave(A,2));put('sq',.014*wave(A,2,.5))},
}
// ---- Flat effects. Each starts and ends at size nothing.
const fly=(m,s=m.age)=>[m.x+(m.vx||0)*s*(m.g?1:1-.35*m.age/m.life),m.y+(m.vy||0)*s*(m.g?1:1-.35*m.age/m.life)+(m.g||0)*s*s/2]
const thing=(name,a=.2)=>(pen,m,u,behind)=>{if(behind||!u)return;const [x,y]=fly(m),z=hump(u,a)*m.size;pen.sprite(name,x,y,z,z,(m.turn||0)*m.age)}
const oval=(R,w,from,to,pen,name)=>{const P=[];for(let i=0;i<=20;i++){const a=mix(from,to,i/20);P.push([cos(a)*R,sin(a)*R*.47-4,.55+.45*abs(sin(a))])}pen.band(name,P,w)}
const FX={
 spark:thing('spark',.3),mote:thing('mote'),spore:thing('spore',.18),plus:thing('plus',.22),leaf:thing('leaf',.15),nut:thing('nut',.18),chip:thing('chip',.12),smoke:thing('smoke',.3),card:thing('card',.22),shieldlet:thing('shieldlet',.25),flake:thing('flake',.25),hail:thing('hail',.15),steam:thing('steam',.35),ember:thing('ember',.2),
 bite(pen,m,u,behind){if(behind||!u)return;const z=hump(u,.3)*m.size;pen.sprite('bite',m.x,m.y,z*(1+.12*sin(PI*u)),z*(1.35-.6*soft(u/.4)),0)},
 coil(pen,m,u,behind){if(behind||!u)return;const z=hump(u,.35)*m.size;pen.sprite('coil',m.x,m.y,z*m.flip*(1.12-.12*soft(u*2)),z,0)},
 drop(pen,m,u,behind){if(behind||!u||u>=1)return;const y=m.y-m.from*(1-u*u),z=soft(u/.3)*(1-soft((u-.94)/.06))*m.size;pen.sprite('nut',m.x+16*(1-u),y,z,z,2.4*(1-u))},
 fallen(pen,m,u,behind){if(!u||(m.y<-6)!==behind)return;const y=m.y-190*(1-min(1,u/.7)**2)*(u<.7?1:0)-(u>.7?14*sin(PI*(u-.7)/.3):0),z=soft(u/.15)*(1-soft((u-.82)/.18))*m.size;pen.sprite('hail',m.x,y,z,z,m.n+u*4)},
 thorn(pen,m,u,behind){if(!u||(sin(m.a)<-.2)!==behind)return;const z=hump(u,.24)*m.size,d=26*(1-(1-u)**3);pen.sprite('spike',m.x+cos(m.a)*d,m.y+sin(m.a)*d*.7,z,z,atan2(sin(m.a)*.7,cos(m.a)))},
 flash(pen,m,u,behind){if(behind||!u)return;const z=hump(u,.22)*m.size;pen.sprite('flash',m.x,m.y,z,z,.35+.5*u)},
 snap(pen,m,u,behind){if(behind||!u)return;const z=hump(u,.25)*m.size;pen.sprite('flash',m.x+m.side*12*u,m.y,z*.8,z*.8,.3)},
 wave(pen,m,u,behind){if(behind||!u)return;const z=hump(u,.3)*m.size,e=1-(1-u)*(1-u);pen.sprite('wave',m.x+m.side*mix(m.from,m.from+88,e),m.y+4,z*m.side,z,0)},
 // A band of light on the ground, behind the building at the back and before it at the front.
 ring(pen,m,u,behind){const w=m.wide*hump(u,.2);if(w<3.2)return;const e=1-(1-u)**2.2,R=mix(60,m.to,e);const N=m.name||'band';if(behind)oval(R,w,PI,TAU,pen,N);else oval(R,w,0,PI,pen,N)},
 arc(pen,m,u,behind){if(behind||!u)return;jag(pen,m.wide*hump(u,.15),1.35,m.age*14)},
}
function jag(pen,wide,high,q){const L=ROLE.node;if(!DATA.nodes&&(!L||L.length<2))return;const [a,b]=DATA.nodes?DATA.nodes.map(n=>pen.at(...n)):[0,1].map(n=>pen.spot('node',{n})),P=[];for(let i=0;i<=5;i++){const u=i/5,z=i%5?(i%2?-1:1)*(20+7*sin(q+i*2.3))*high:0;P.push([mix(a[0],b[0],u)+(i%5?3*sin(q*.7+i):0),mix(a[1],b[1],u)-24*high*sin(PI*u)*1+z,i%5?1:.55])}pen.band('bolt',P,wide)}
const snowing=(pen,u,c,behind,n=5)=>{if(behind)return;for(let i=0;i<n;i++){const v=frac(u*2+i/n+.07*i),z=hump(v,.25)*(i%2?.42:.55)*c;pen.sprite('flake',(i/(n-1)*2-1)*DATA.half*.86+14*sin(v*5+i*2),-DATA.top*.98+DATA.top*.95*v,z,z,v*2+i)}}
const puff=(pen,u,c,role,n=3,name='steam',k=.62,end=.8)=>{const p=pen.spot(role,end);for(let i=0;i<n;i++){const v=frac(u*2+i/n),z=hump(v,.45)*k*c;pen.sprite(name,p[0]+12*sin(v*4+i*2)+14*v,p[1]-8-72*v,z,z,v*.8+i)}}
const DRIFT={
 press(pen,u,c,behind,q){if(behind)return;const v=frac(u*3)*1.8;if(v<1){const p=pen.spot('sheet',.5),z=hump(v,.4)*.55*c*q;pen.sprite('spark',p[0]+16,p[1]-10,z,z,v)}},
 welder(pen,u,c,behind,q){if(behind)return;const p=pen.spot(ROLE.flame?'flame':ROLE.arm?'arm':'core');for(let i=0;i<4;i++){const v=frac(u*6+i/4),z=hump(v,.2)*.6*c*q,a=PI*(1.1+.25*i);pen.sprite('ember',p[0]+cos(a)*46*v,p[1]+sin(a)*34*v+60*v*v,z,z,v*3)}},
 fang(pen,u,c,behind){if(behind)return;for(let i=0;i<3;i++){const v=frac(u*2+i/3),z=hump(v,.35)*.42*c;pen.sprite('spore',[-86,92,30][i]+9*sin(v*6+i),-46-66*v,z,z,v*2)}},
 tendril(pen,u,c,behind){if(behind)return;for(let i=0;i<4;i++){const v=frac(u*2+i/4),z=hump(v,.35)*.45*c;pen.sprite('spore',(i-1.5)*44+10*sin(v*5+i),-40-104*v,z,z,v*2)}},
 nursery(pen,u,c,behind){if(behind)return;for(let i=0;i<3;i++){const v=frac(u*2+i/3),z=hump(v,.35)*.42*c;pen.sprite('spore',(i-1)*70+9*sin(v*6+i),-70-70*v,z,z,v*2)}},
 lantern(pen,u,c,behind){if(behind)return;const p=pen.spot(ROLE.core?'core':'swing',.5);for(let i=0;i<4;i++){const v=frac(u*2+i/4),a=TAU*(v*.6+i/4),z=hump(v,.35)*.42*c;pen.sprite('mote',p[0]+cos(a)*(34+26*v),p[1]+sin(a)*(28+18*v),z,z,a)}},
 granary(pen,u,c,behind){if(behind)return;const v=frac(u*2+.2)*2,p=pen.spot('core',.5);if(v<1){const z=hump(v,.4)*.75*c;pen.sprite('spark',p[0]+16,p[1]-12,z,z,.5*v)}},
 kitchen(pen,u,c,behind){if(!behind)puff(pen,u,c,ROLE.core?'core':'base',3)},
 spire(pen,u,c,behind){if(behind)return;const p=pen.spot(ROLE.core?'core':'crystal',.6);for(let i=0;i<4;i++){const a=TAU*(u*1+i/4),d=sin(a);const z=(.45+.12*d)*c;pen.sprite('flake',p[0]+cos(a)*92,p[1]+30+d*26,z,z,a)}},
 mortar(pen,u,c,behind){if(behind)return;puff(pen,u,c,'barrel',2,'flake',.4,1)},
 hearth(pen,u,c,behind){if(!behind)puff(pen,u,c,DATA.smoke||'base',3,'steam',.6,.97)},
 bastion:(pen,u,c,b)=>snowing(pen,u,c,b),weather:(pen,u,c,b)=>snowing(pen,u,c,b),hailBell:(pen,u,c,b)=>snowing(pen,u,c,b,4),
 iceCairn(pen,u,c,behind){if(behind)return;for(let i=0;i<3;i++){const v=frac(u*2+i/3),z=hump(v,.35)*.5*c;pen.sprite('flake',[-80,86,10][i]+10*sin(v*5+i),-60-80*v,z,z,v*2)}}, // small things that come and go at rest
 organ(pen,u,c,behind){if(behind)return;for(let i=0;i<4;i++){const v=frac(u*2+i/4+.1),p=pen.spot(DATA.vent,{n:i}),z=hump(v,.35)*.5*c;pen.sprite('spore',p[0]+16*sin(v*5+i*2),p[1]-6-70*v,z,z,v*2)}},
 root(pen,u,c,behind){if(behind)return;for(let i=0;i<3;i++){const v=frac(u*2+i/3),z=hump(v,.4)*.42*c;pen.sprite('spore',[-88,96,30][i]+9*sin(v*6+i),-46-62*v,z,z,v*2)}},
 generator(pen,u,c,behind,q){if(behind||DATA.arc===false||ROLE.arc)return;const p=min(1,hump(frac(u*3),.35)*1.25);jag(pen,9*c*p*q,.8,TAU*u*9)},
 cache(pen,u,c,behind){if(behind)return;const v=frac(u*2+.2)*2.2,p=pen.spot('core',.5);if(v<1){const z=hump(v,.4)*.75*c;pen.sprite('spark',p[0]+13,p[1]-12,z,z,.5*v)}},
 gate(pen,u,c,behind,q){if(behind)return;const p=pen.spot('door',.45);for(let i=0;i<3;i++){const v=frac(u*2+i/3),z=hump(v,.4)*.55*c*q;pen.sprite('mote',p[0]+(i-1)*32+6*sin(v*5),p[1]+52-100*v,z,z,0)}},
}

const ACT=ACTS[DATA.kind],act_=tracks({...(ACT.tracks['core.lit']||ACT.tracks['ring.lit']?{'circuit.lit':ACT.tracks['core.lit']||ACT.tracks['ring.lit']}:{}),...ACT.tracks,...DATA.tracks}),HITS=tracks(HIT.tracks),IDLE=REST[DATA.kind]||REST.any,CUES=[...(ACT.cues||[]),...(DATA.cues||[])],FALLS=DATA.living?WILT:CRUMBLE
const KIN=a=>a==='attack'||a==='ability'?'act':a==='guard'?'hit':a==='spawn'?'build':a==='defeat'?'destroyed':a
const LENGTH={act:ACT.length,hit:.62,build:1.25,leave:1.25,destroyed:1.75}

function make({seed=0}={}){
 const r=s=>{const v=sin((seed+1)*s)*43758.5453;return v-floor(v)}
 const LOOP=LOOP0*(1+.08*(r(12.9898)*2-1));let rest=r(78.233)*LOOP
 const cur=new Float64Array(N),idle=new Float64Array(N),dark=new Float64Array(N),goal=new Float64Array(N),now=new Float64Array(N),vel=new Float64Array(N),was=new Float64Array(N),off=new Float64Array(N),rate=new Float64Array(N)
 let act='',t=0,last=0,since=0,span=.3,far=.3,started=false,len=1,beat=.4,land=.7,melt=1.3,side=1,to=0,stands=false,power=1,want=1,live=[],q0=-1,tail=null,turned=0 // how far past acts have left a wheel turned: it rolls on from there
 function pose(p,a,at){
  p.fill(0);p[w_.calm]=1;p[w_.sag]=1;p[w_.grow]=1
  const play=(list,q)=>{for(const [i,f,late,k] of list)p[i]+=f(q-late)*k}
  if(a==='act'){const q=scaled(at);play(act_,q);p[w_.aim]*=to;p[w_.jx]*=side;p[w_.sw]*=side}
  else if(a==='hit'){play(HITS,at);p[w_.jx]*=side;p[w_.sw]*=side}
  else if(a==='build'||a==='leave'){const q=a==='leave'?len-at:at;p[w_.grow]=stands?1:q<land?.8*q/land:.8+.2*clamp((q-land)/max(.05,(len-land)*.55));p[w_.calm]=soft((p[w_.grow]-.85)/.15)}
  else if(a==='destroyed'){const u=clamp(at/(melt*.94));p[w_.fall]=u;p[w_.calm]=1-soft(u/.15);play(FALLS,u)}
 }
 const scaled=at=>at<beat?at*ACT.beat/beat:ACT.beat+(at-beat)*(ACT.length-ACT.beat)/max(.05,len-beat)
 function begin(a,s,dt){
  const at0=a==='idle'?0:max(0,(s.at||0)-dt),gone=act===''||act==='leave'||act==='destroyed',snap=!started||a==='build'&&gone
  act=a;t=last=at0;since=0;tail=null;len=s.length||LENGTH[a]||1;beat=s.beat||len*.4;land=s.land||len*.6;melt=s.melt||len*.75;stands=a==='build'&&!gone
  const f=s.flip||1,ax=(s.aim?.[0]??1)*f,ay=s.aim?.[1]??0;side=a==='hit'?(ax<0?1:-1):ax<0?-1:1
  if(a==='act'){ // the barrel always swings over the top, never down through its own base
   let q=DATA.straight?atan2(ay,ax):atan2(ay*.8-.06,ax);if(DATA.turn){q-=DATA.aim;to=clamp(q>PI?q-TAU:q<-PI?q+TAU:q,-DATA.reach[1],DATA.reach[1])} // a barrel that rests toward the viewer turns the short way
   else{if(q>100*DEG)q-=TAU;to=clamp(q,DATA.reach[0],DATA.reach[1])-DATA.aim}}
  q0=a==='act'?scaled(at0)-1e-6:a==='destroyed'?at0/(melt*.94)-1e-6:at0-1e-6
  pose(now,a,at0)
  if(snap){off.fill(0);rate.fill(0);vel.fill(0);cur.set(now);started=true;span=far=0;live=[];return}
  const e=.004;pose(was,a,at0+(a==='idle'?0:e));span=min(a==='idle'?.4:a==='build'||a==='leave'?.4:.24,a==='act'?beat-.03:9);if(a==='idle'&&(cur[w_.fall]>.02||cur[w_.grow]<.98))span=.7
  far=a==='act'?max(span,beat-.02):a==='idle'?max(span,.55):max(span,.4) // the barrel has the longest way to go
  for(let i=0;i<N;i++){off[i]=cur[i]-now[i];if(WHEEL.has(i)){turned=(turned+off[i])%TAU;off[i]=0;cur[i]=now[i]}rate[i]=vel[i]-(was[i]-now[i])/e;const lim=4*abs(off[i])/(i===w_.aim?far:span)+(i<w_.aim?80:i<W.length?1:[80,80,.8,80,.8,.8,.8,3][(i-W.length)%NK]);rate[i]=clamp(rate[i],-lim,lim)}
 }
 function update(dt,s){
  dt=clamp(+dt||0,0,.1);let a=KIN(s.act);if(!(a in LENGTH))a='idle'
  want=s.power===undefined?1:clamp(+s.power);power=started?want+(power-want)*exp(-dt*7):want
  // The game may let go of an act before it is over: it is finished calmly.
  if(a==='idle'&&(act==='act'||act==='hit')){tail??=t;const stop=act==='act'?beat+(len-beat)*.55:min(.3,len*.5);if(tail<stop){tail+=dt;t=tail;a=null}}else if(a!=='idle')tail=null
  if(a!==null){if(a!==act||s.fresh&&a!=='idle')begin(a,s,dt);t=a==='idle'?t+dt:s.at??t+dt}
  const step=act==='idle'||tail!==null?dt:max(0,t-last);since+=step;last=t;rest=(rest+(step>0||act==='idle'?dt:0))%LOOP
  pose(goal,act,t)
  for(let i=0;i<N;i++){const T=i===w_.aim?far:span;if(since<T){const u=since/T,v=1-u;goal[i]+=v*v*(off[i]*(1+2*u)+rate[i]*T*u)}}
  if(dt>1e-6)for(let i=0;i<N;i++)vel[i]=(goal[i]-cur[i])/dt
  // It never assembles or falls faster than it would by itself, wherever it was cut short.
  if(started&&dt>0)for(const [i,v] of [[w_.grow,max(1.2,.84/land)],[w_.fall,max(1.2,1.1/melt)]])if(since>dt*.5||off[i])goal[i]=clamp(goal[i],cur[i]-v*dt,cur[i]+v*dt)
  cur.set(goal)
  for(const m of live)m.age+=step;live=live.filter(m=>m.age<m.life)
  const q=act==='act'?scaled(t):act==='destroyed'?t/(melt*.94):t,cue=act==='act'?CUES:act==='hit'?HIT.cues:act==='destroyed'?DATA.living?SAG:DUST:act==='build'?RISE:null
  if(cue){const real=act==='act'?(q>ACT.beat?(len-beat)/(ACT.length-ACT.beat):beat/ACT.beat):act==='destroyed'?melt*.94:1
   for(const [at,f] of cue){const e=act==='build'?at*land:at;if(e>q0&&e<=q)f((type,o)=>live.length<60&&live.push({type,life:.6,...o,age:max(0,(q-e)*real-(o.late||0)),n:live.length}),spot,{side,r:k=>frac(sin((seed+k+1)*91.7)*4375.85)})}q0=q}
  // Without power it stays dull and slack through every act: the acts bring no light of their own, and where one stills the resting loop
  // the look of standing without power stays. Only a barrel that aims (sag 0) lifts out of its droop.
  const c=clamp(cur[w_.calm]),lack=1-power,slack=lack*max(0,clamp(cur[w_.sag])-c);if(lack>.001){idle.fill(0);IDLE(set,TAU*rest/LOOP,0);dark.set(idle)}
  idle.fill(0);IDLE(set,TAU*rest/LOOP,power);for(let i=0;i<N;i++){const own=i<w_.aim||i>=W.length,turn=own&&WHEEL.has(i),lit=i>=W.length&&GLOW[i];now[i]=own?(turn?idle[i]+turned:idle[i]*c)+(lit?cur[i]*power:cur[i]):cur[i];if(lack>.001&&own)now[i]+=dark[i]*(lit?lack*(1-c):slack)}
  tip=null
 }
 const set=(name,v)=>{ // for the resting loop: like a track, with a value or a function of the part's number
  if(name in w_){idle[w_[name]]+=v;return}
  const d=name.indexOf('.'),c=name.slice(d+1),ch=c==='open'?'r':c==='curl'?'b':c,L=ROLE[name.slice(0,d)];if(!L)return
  for(let n=0;n<L.length;n++){const p=PARTS[L[n]];idle[at_(L[n],ch)]+=(typeof v==='function'?v(n):v)*(ch!==c?p.side:1)*(ch==='lit'?1:p.amp)}}
 // ---- Where a painted point is now.
 let X=0,Y=0
 function world(x,y){
  const h=-y/DATA.top,sq=1-now[w_.sq],bul=sin(PI*clamp(h*.9+.05));X=x*(1+now[w_.sq]*.55+now[w_.br]*bul)+now[w_.sw]*DATA.top*h*h*(h>0?1:0)+now[w_.jx];Y=y*sq+now[w_.jy]
  if(Y<-388)Y=-388-11*tanh((-388-Y)/11);if(X>288)X=288+11*tanh((X-288)/11);else if(X<-288)X=-288-11*tanh((-288-X)/11)
 }
 const grown=p=>{const g=now[w_.grow];return g>=1?1:clamp((g-p.grow[0])/(p.grow[1]-p.grow[0]))}
 function local(i,x,y){
  const p=PARTS[i],o=W.length+i*NK,g=grown(p),big=g>=1?1:g<=0?0:pop(g*(.55+.45*g*(2-g)),p.parent<0?.8:.8)
  let dx=x-p.at[0],dy=y-p.at[1];const [ux,uy]=p.axis;let s=dx*ux+dy*uy,n=ux*dy-uy*dx // along the part, and across it
  if(WHEEL.has(o+2)&&now[o+2]){const a=now[o+2],c=cos(a),q=sin(a),f=.7,v=dy/f;dy=(dx*q+v*c)*f;dx=dx*c-v*q;s=dx*ux+dy*uy;n=ux*dy-uy*dx} // a wheel lies flat, seen from above and in front
  // Upright parts stretch upward; the rest along their own line.
  s*=(1+now[o+5])*big*(p.short?1-p.short*min(1,abs(now[w_.aim])/2.4):1); // swung to the far side it points a little away from us
 n*=(1+now[o+4])*(p.parent<0?mix(.72,1,min(1,big)):big)
  const b=now[o+6]/p.len,r=(WHEEL.has(o+2)?0:now[o+2])+(p.aims?now[w_.aim]*p.aims:0)
  let l=s,h=n;if(abs(b)>1e-6&&s>0){const a=b*s,c=cos(a),i2=sin(a);l=i2/b-n*i2;h=(1-c)/b+n*c}
  l+=now[o+3]
  const c=cos(r),q=sin(r),vx=ux*c-uy*q,vy=uy*c+ux*q
  X=p.at[0]+vx*l-vy*h+now[o];Y=p.at[1]+vy*l+vx*h+now[o+1]-(g<1&&p.parent>=0&&!DATA.living?46*(1-soft(g*1.15)):0)
  if(p.parent>=0)local(p.parent,X,Y)
 }
 const place=(i,x,y)=>{local(i,x,y);world(X,Y)}
 let tip=null
 const spot=(role,end=1)=>{const L=ROLE[role]||ROLE.base,i=L[typeof end==='object'?end.n%L.length:0],p=PARTS[i],e=typeof end==='object'?end.end??1:end;place(i,p.at[0]+p.axis[0]*p.len*e,p.at[1]+p.axis[1]*p.len*e);return [X,Y]}
 // ---- Skin.
 let out=null,k=0;const grid=new Float32Array(300)
 const vert=(x,y,u,v,a)=>{if(k+5>out.length)return;out[k++]=x;out[k++]=y;out[k++]=u;out[k++]=v;out[k++]=a}
 function skin(i,uv,alpha){
  const p=PARTS[i],{cols,rows,box:[x,y,w,h]}=p;let g=0
  for(let j=0;j<=rows;j++)for(let q=0;q<=cols;q++){let a=x+w*q/cols,b=y+h*j/rows;if(zoom){a=zoom[0]+(a-zoom[0])*zoom[2];b=zoom[1]+(b-zoom[1])*zoom[3]}place(i,a,b);grid[g++]=X;grid[g++]=Y}
  const n=cols+1,V=(a,q,j)=>vert(grid[a*2],grid[a*2+1],uv[0]+uv[2]*q/cols,uv[1]+uv[3]*j/rows,alpha)
  for(let j=0;j<rows;j++)for(let q=0;q<cols;q++){const a=j*n+q;V(a,q,j);V(a+1,q+1,j);V(a+n,q,j+1);V(a+1,q+1,j);V(a+n+1,q+1,j+1);V(a+n,q,j+1)}
 }
 function shatter(i,f){ // each piece lets go in its turn, drops onto the heap and is buried by it
  const p=PARTS[i],{box:[x,y,w,h],uv}=p,dull=p.dim?clamp(-now[W.length+i*NK+7])*(1-power):0 // the pieces of a dark building are dark
  for(const s of p.shards){
   const u=clamp((f-s.go)/s.time),z=u<=0?1:mix(1,.62,soft(u))*(1-soft((f-max(.62,s.go+s.time*.8))/.24));
   place(i,s.c[0],s.c[1]);const cx=X,cy=Y,m=u*u*(1.6-.6*u),nx=mix(cx,s.to[0],u*(1.4-.4*u)),ny=mix(cy,s.to[1],m)-s.hop*4*u*(1-u),c=cos(s.spin*u)*z,q=sin(s.spin*u)*z,P=[]
   for(const [a,b] of s.poly){place(i,a,b);const dx=X-cx,dy=Y-cy;P.push([nx+dx*c-dy*q,ny+dx*q+dy*c,(a-x)/w,(b-y)/h])}
   for(const [m,al] of dull>.004?[[uv,1],[p.dim,dull]]:[[uv,1]])for(let j=1;j<P.length-1;j++)for(const v of [P[0],P[j],P[j+1]])vert(v[0],v[1],m[0]+m[2]*v[2],m[1]+m[3]*v[3],al)
  }
 }
 function sprite(name,x,y,sx,sy,rot){const e=DATA.fx[name],c=cos(rot),q=sin(rot),w=e.w/2,h=e.h/2,u=e.uv,V=(a,b)=>{const px=(a*2-1)*w*sx,py=(b*2-1)*h*sy;vert(bound(x+px*c-py*q),lid(y+px*q+py*c),u[0]+u[2]*a,u[1]+u[3]*b,1)};V(0,0);V(1,0);V(0,1);V(1,0);V(1,1);V(0,1)}
 const lid=y=>y<-378?-378-18*tanh((-378-y)/18):y
 const bound=x=>x>286?286+13*tanh((x-286)/13):x<-286?-286-13*tanh((-286-x)/13):x
 // A band of flat colour along a line of points; its edges are painted, so they are always smooth.
 function band(name,P,wide){const e=DATA.fx[name].uv,L=[];for(let i=0;i<P.length;i++){const a=P[max(0,i-1)],b=P[min(P.length-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],l=hypot(dx,dy)||1,w=wide*(P[i][2]??1)/2;L.push([P[i][0]-dy/l*w,P[i][1]+dx/l*w,P[i][0]+dy/l*w,P[i][1]-dx/l*w])}
  for(let i=0;i<L.length-1;i++){const a=L[i],b=L[i+1],u=e[0]+e[2]/2,v0=e[1],v1=e[1]+e[3];vert(bound(a[0]),a[1],u,v0,1);vert(bound(a[2]),a[3],u,v1,1);vert(bound(b[0]),b[1],u,v0,1);vert(bound(a[2]),a[3],u,v1,1);vert(bound(b[0]),b[1],u,v0,1);vert(bound(b[2]),b[3],u,v1,1)}}
 // Light that opens over a door from its middle, inside its frame.
 let zoom=null
 const flare=(i,u)=>{const p=PARTS[i],a=soft(u/.3)*(1-soft((u-.55)/.45))*power;if(a<.02)return;zoom=[p.box[0]+p.box[2]/2,p.box[1]+p.box[3]/2,a,.5+.5*a];skin(i,p.lit,1);zoom=null}
 const pen={at:(x,y)=>{world(x,y);return [X,Y]},sprite,band,spot,get cur(){return now}}
 function effects(behind){const f=now[w_.fall],c=clamp(now[w_.calm])*(f>0?0:1);if(c>.01&&DRIFT[DATA.kind])DRIFT[DATA.kind](pen,rest/LOOP,c,behind,power);for(const m of live){const F=FX[m.type];if(F)F(pen,m,clamp(m.age/m.life),behind)}}
 function mesh(o){
  if(!started)update(0,{act:'idle'});out=o;k=0;effects(true)
  const f=now[w_.fall]
  if(now[w_.grow]>.001)for(let i=0;i<NP;i++){const p=PARTS[i];if(grown(p)<=0||f>=.999)continue
   if(f>.02){shatter(i,f);continue}
   skin(i,p.uv,1)
   if(p.lit){const l=clamp(now[W.length+i*NK+7],-1,1);if(l>.004)skin(i,p.lit,l);else if(l<-.004)skin(i,p.dim,-l);if(p.role==='door')for(const m of live)if(m.type==='open')flare(i,m.age/m.life)}}
  const R=DATA.rubble,g=clamp((f-.4)/.36);if(R&&g>0){const s=pop(g,1),[x,y,w,h]=R.box,u=R.uv,V=(a,b)=>{const y0=y+h*b;vert((x+w*a)*mix(.7,1,min(1,s)),y0*s,u[0]+u[2]*a,u[1]+u[3]*b,1)};V(0,0);V(1,0);V(0,1);V(1,0);V(1,1);V(0,1)}
  effects(false);return k/5
 }
 function points(){return {tip:spot(DATA.tip),head:spot(DATA.crown,.6)}}
 const shown=()=>({act:act||'idle',view:'front',flip:1,busy:!(act==='idle'&&since>=max(span,far)&&tail===null&&cur[w_.grow]>.999&&cur[w_.fall]<.001),loop:LOOP,phase:rest/LOOP,fx:live.length})
 return {update,mesh,points,shown}
}
return {id,sheet,tall,MAX,info,rects,make}
}
