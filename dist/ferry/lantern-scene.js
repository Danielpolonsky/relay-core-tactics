// The canal behind the ferry's bow. Every mover is its own layer, drawn back to
// front in the painting's own units (852 wide). The hour comes from the wall
// clock, so the sky is where it should be after any absence. A visit seed only
// decides who is about.
import {Serpent,SERPENT_ART,hullOf} from './leviathan.js'
import {lanternTime,lanternVisit} from './lantern-time.js'
const W=852,H=1846,VIEW=1086,{sin,cos,PI,min,max,abs,floor,hypot,round}=Math,TAU=PI*2
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,smooth=(a,b,v)=>{v=clamp((v-a)/(b-a));return v*v*(3-2*v)}
const files={
 town:['ferry/lantern-town-night.webp','ferry/lantern-town-dusk.webp','ferry/lantern-town-day.webp'],
 canal:['ferry/lantern-canal-night.webp','ferry/lantern-canal-dusk.webp','ferry/lantern-canal-day.webp'],
 deck:['ferry/lantern-deck-night.webp','ferry/lantern-deck-dusk.webp','ferry/lantern-deck-day.webp'],
 one:['ferry/lantern-streaks.webp','ferry/lantern-banks.webp','ferry/lantern-lamp.webp','ferry/lantern-crew.webp',SERPENT_ART]
}
let pictures
const load=()=>pictures||=Promise.all(Object.values(files).flat().map(src=>{const im=new Image();im.decoding='async';im.src=src;return im.decode().then(()=>im)})).then(all=>({town:all.slice(0,3),canal:all.slice(3,6),deck:all.slice(6,9),streaks:all[9],banks:all[10],lamp:all[11],crew:all[12],serpent:all[13]})).catch(e=>{pictures=null;throw e})

// ---- Colour through the hour ------------------------------------------------
const hex=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)),rgb=(c,a=1)=>`rgba(${c.map(v=>round(v)).join()},${a})`
const lights=Object.fromEntries(Object.entries({
 //          sky at 0, 130, 270, 390, 470            stroke high / low    far bank  dash     dip      air      ink
 night:['#22375a #2c4163 #3b5370 #618787 #7d9988','#7d6c93 #8fae9c','#3c6d80','#a8cdb0','#1d5160','#16344d','#0f2836'],
 dawn: ['#2c5275 #587692 #a298a2 #e8b69c #ffe0b0','#ffc9b4 #ffe9c4','#8d98a0','#ffe6bd','#3d6f7c','#806f80','#29404f'],
 day:  ['#286b86 #3c8395 #6ba7a6 #b1cdb1 #e2e5c0','#f1ead0 #fbf4d6','#7fa6a4','#d9efcd','#327f82','#a9bcaa','#28505a'],
 dusk: ['#31406c #5d527a #a9697a #ea966b #ffcf8c','#f08e76 #ffd08c','#8a6a7c','#ffd598','#7a5560','#7c5160','#2a2b41']
}).map(([k,v])=>[k,v.map(s=>s.split(' ').map(hex))]))
const blend=(w,i,j)=>[0,1,2].map(c=>w.night*lights.night[i][j][c]+w.dawn*lights.dawn[i][j][c]+w.day*lights.day[i][j][c]+w.dusk*lights.dusk[i][j][c])
export function lanternLight(phase){
 const up=-cos(TAU*phase),day=smooth(.1,.46,up),night=1-smooth(-.42,-.02,up),low=max(0,1-day-night)
 return {up,day,night,dawn:phase<.5?low:0,dusk:phase<.5?0:low}
}
// Rise in the gap beyond the bridge, swing wide of the title, cross overhead.
function arc(u){
 const half=u<.5?u*2:(1-u)*2,t=half,v=1-t,x=v*v*v*88+3*v*v*t*560+3*v*t*t*200,y=v*v*v*524+3*v*v*t*60+3*v*t*t*75+t*t*t*75
 return [434+(u<.5?x:-x*1.02)+7,y]
}

// It thins, as if behind cloud, while it passes the words at the top left.
const veil=(x,y)=>mix(.22,1,smooth(34,90,hypot(max(38-x,0,x-162),max(42-y,0,y-92))))

// ---- Where things are in the painting ------------------------------------------
const windows=[[71,346,78,347,78,380,71,379],[92,353,98,354,98,383,92,382],[134,439,141,440,141,479,134,478],[152,442,158,442,158,475,152,474],[706,382,710,382,710,403,706,403],[716,380,721,378,721,399,716,400],[771,436,778,435,778,461,771,462],[794,433,802,430,802,458,794,460],
 [22,352,29,352,29,379,22,378],[176,418,181,419,181,441,176,440],[752,383,757,383,757,402,752,402],[798,322,803,321,803,344,798,345],[826,440,833,438,833,464,826,466],[636,446,640,446,640,466,636,466]]
const farLights=[[353,490],[368,491],[374,491],[391,492],[467,491],[484,491],[496,491],[512,492],[405,489],[455,488]]
const lamps=[[66,452,41,610,815],[202,464,17,545,668],[250,474,10,522,612],[283,484,8,519,572],[577,484,8,519,572],[606,474,12,528,622],[671,464,23,557,690],[801,480,42,634,815]]
const crewCell=96,crewSize=12
const onBridge=x=>x<345?mix(462,432,(x-255)/90):x>525?mix(432,462,(x-525)/92):432-9*(1-((x-435)/90)**2)
const fresh=(w,h)=>{const c=document.createElement('canvas');c.width=max(1,ceil(w));c.height=max(1,ceil(h));return c},ceil=Math.ceil

function random(seed){let n=seed>>>0;const r=()=>{n=(n+0x6d2b79f5)>>>0;let t=Math.imul(n^n>>>15,1|n);t^=t+Math.imul(t^t>>>7,61|t);return((t^t>>>14)>>>0)/4294967296};r.span=(a,b)=>a+(b-a)*r();r.pick=a=>a[floor(r()*a.length)];r.whole=(a,b)=>floor(r.span(a,b+1));return r}
const poly=(c,fill,...p)=>{c.fillStyle=fill;c.beginPath();for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath();c.fill()}
const shape=(c,fill,d)=>{c.fillStyle=fill;c.fill(new Path2D(d))}
// One dry horizontal touch of the brush, never a plain ellipse.
function touch(c,x,y,w,h,lean=0){c.moveTo(x-w,y+lean);c.quadraticCurveTo(x-w*.55,y-h,x-w*.1,y-h*.7);c.quadraticCurveTo(x+w*.5,y-h*1.15,x+w,y-lean);c.quadraticCurveTo(x+w*.4,y+h*.9,x-w*.05,y+h*.75);c.quadraticCurveTo(x-w*.6,y+h,x-w,y+lean)}

// ---- Wind and current --------------------------------------------------------------
// The water is one surface: z is 0 at the bridge and 1 at the bow. Everything on
// it rides the same current and rises on the same two trains of waves.
// Keep the day cycle on wall time. Move the harbor at a gentler pace,
// keeping the reflections, wakes and rocking boats on the same clock.
const HARBOR_RATE=.74,CLOUD_DRIFT=.74
// Boats, walkers, fish and the serpent advance in equal steps whatever the
// display does, and are painted between two steps at every refresh. The far
// painting behind them drifts less than a third of a pixel in BACKDROP.
const TICK=HARBOR_RATE/60,BACKDROP=1/31*.92
// A boat tipped by the serpent: lifted on his swell, rolled, then keel up.
const OVER=1.95,RIGHTING=[4.5,6.3],AFLOAT=7.9,SUNK=7.6
const bell=(a,b,c,d,v)=>smooth(a,b,v)*(1-smooth(c,d,v))
const WAKE=10,FAR=512,REACH=500,CURRENT=.076
const bankSide=[[0,586],[60,565],[150,539],[230,520],[342,513],[530,513],[615,519],[744,546],[748,566],[852,594]]
function shore(x){x=clamp(x,0,W);let i=1;while(bankSide[i][0]<x)i++;const [a,b]=bankSide[i-1],[d,e]=bankSide[i];return mix(b,e,(x-a)/(d-a))}
const reachAt=z=>90+400*(1-Math.exp(-9*z)),hash=(n,k=0)=>{const v=sin(n*127.1+k*311.7)*43758.5453;return v-floor(v)}
const swell=(x,z,t)=>{const s=2/Math.sqrt(z);return sin(26*s+3.2*t+x*.01)+.62*sin(15*s+2.6*t-x*.019+1.3)}
// Slow cat's-paws of wind, so no two reaches of the water are equally bright.
const gust=(x,z,t,wind)=>{const a=x-wind*t*17,b=z*7-t*.23;return .62+.38*sin(a*.0083+1.7*sin(b*.6))*sin(b+a*.0031)}
// Three depths of cloud. The nearest is largest, highest and quickest.
const decks=[{n:[3,4],y:[318,388],s:[.36,.62],v:[5,7.5],a:[.5,.8],lobes:2,turn:[11,17]},{n:[3,3],y:[208,300],s:[.7,1.02],v:[11,15],a:[.55,.85],lobes:2,turn:[9,14]},{n:[2,3],y:[128,212],s:[1.2,1.65],v:[21,27],a:[.5,.78],lobes:3,turn:[8,12]}]

// ---- Boats: flat planes, one accent each, built facing right -------------------------
const craft={
 sampan(c,crew,r){
  shape(c,'#8a5a35','M88 62L92 20 95 20 94 62Z')
  crew(150,60,46)
  shape(c,'#17313c','M8 50Q30 66 62 67H176Q214 62 236 40L226 72Q206 88 168 90H66Q28 84 8 50Z')
  shape(c,'#8f4a30','M8 50Q30 66 62 67H176Q214 62 236 40L234 48Q212 70 176 74H62Q26 70 8 50Z')
  shape(c,'#d06a3c','M150 74Q206 70 234 48L236 40Q214 62 176 67H150Z')
  shape(c,'#b98a52','M52 66Q56 34 84 32H112Q136 36 138 66Z');shape(c,'#e2bd7c','M52 66Q56 34 84 32H96Q74 38 72 66Z');shape(c,'#7d5a3b','M112 32Q136 36 138 66H128Q126 42 104 32Z')
  shape(c,'#6d4a34','M214 50L222 12 225 12 220 47Z')
  return [223,20]},
 skiff(c,crew,r){
  const red=r()<.5
  shape(c,'#4b3a33','M112 6H117L118 70H112Z')
  shape(c,red?'#b4502f':'#ecd9ae','M110 8Q62 34 46 62L110 64Z');shape(c,red?'#d2703f':'#f8ecca','M110 8Q86 32 80 63L110 64Z')
  shape(c,red?'#ecd9ae':'#37807a','M121 14Q160 40 170 62L121 63Z')
  crew(146,66,40)
  shape(c,'#1b3a45','M22 58Q80 70 200 56Q188 82 160 87H62Q34 82 22 58Z');shape(c,'#dfc08b','M22 58Q80 70 200 56L198 62Q80 76 25 64Z')
  return [30,48]},
 raft(c,crew,r){
  crew(58,64,48);crew(172,64,44)
  shape(c,'#8d6440','M88 34H116V64H88Z');shape(c,'#b98652','M92 38H112V60H92Z');shape(c,'#5d7f76','M118 44H146V64H118Z');shape(c,'#86a898','M118 44H146V49H118Z');shape(c,'#a84c33','M97 20H122V35H97Z');shape(c,'#cf7146','M97 20H122V25H97Z')
  shape(c,'#1f3a42','M14 62H222L212 84H30Z');shape(c,'#a67849','M12 60H224V68H12Z');shape(c,'#d7ab6c','M12 60H224V63H12Z')
  shape(c,'#6d4a34','M30 60L28 16H31L34 60Z')
  return [30,24]}
}

export class LanternScene{
 constructor(view,bow,{seed=lanternVisit(),lively=true,front=null}={}){
  Object.assign(this,{view,bow,front,seed,lively,c:view.getContext('2d'),d:bow.getContext('2d'),f:(front||view).getContext('2d'),spare:0,part:1,aged:0,laid:0,t:0,scale:0,ready:false})
  this.cast(random(seed))
  // His own dice, so he never changes who else is out this visit.
  this.serpent=new Serpent(random(seed^0x5e47a11),{shore,onBridge})
  this.dice=random(seed^0x1b0a75)
  this.resting=new Serpent(random(7),{shore,onBridge});this.resting.pose(-1,122,-.34);this.resting.lift=112
  this.loading=load().then(p=>{this.p=p;this.ready=true})
 }
 // Who and what is out this visit.
 cast(r){
  this.r=r
  this.ripples=Array.from({length:80},()=>{const o=this.ripple({});o.age=r()*o.n;return o})
  this.stars=Array.from({length:r.whole(26,46)},()=>({x:r.span(8,844),y:r.span(6,300)**1,s:r.span(.7,1.9),o:r.span(0,9),n:r.span(1.4,4)}))
  this.windows=windows.map((q,i)=>({q,on:0,want:0,at:0,bias:i<8?r.span(-.1,.25):r.span(.25,.75),dusk:r.span(.2,.62)}))
  this.far=farLights.map(q=>({q,bias:r.span(0,.35),dusk:r.span(.2,.6),o:r.span(0,9)}))
  this.lamps=lamps.map(q=>({q,dusk:r.span(.24,.5),o:r.span(0,9),n:r.span(3.6,5.6)}))
  this.wind=r()<.5?1:-1;this.breeze=1
  this.clouds=decks.flatMap((q,deck)=>{const n=r.whole(...q.n),gap=1500/n,from=r.span(0,gap);return Array.from({length:n},(_,i)=>this.cloud({deck,x:-330+(from+i*gap+r.span(-.22,.22)*gap)%1500}))})
  // The two painted sweeps begin where the painting has them, with more upwind.
  this.wisps=[0,1,2,3].map(i=>({k:i%2,x:-20+i*470,y:r.span(-14,10),v:8,o:r.span(0,9),flip:i>1&&r()<.5}))
  this.sweep=[r.span(.45,1),r.span(.45,1),r.span(0,9)]
  this.walkers=[];this.boats=[];this.fish=[];this.flocks=[]
  this.nextWalker=r.span(2,9);this.nextBoat=r.span(6,14);this.nextFish=r.span(4,11);this.nextFlock=r.span(5,24)
  this.who=Array.from({length:crewSize},(_,i)=>i).sort(()=>r()-.5)
  for(let i=r.whole(1,3);i--;)this.walk(r.span(.12,.88))
  // Stagger the ferries along separate routes, already under way at startup.
  const side=r()<.5?1:-1
  this.launch(r.span(.21,.32),0,side)
  this.launch(r.span(.23,.34),1,-side)
  this.launch(r.span(.23,.36),2,-side)
  this.launch(r.span(.16,.24),3,side)
  this.pair=[{x:405,y:328,s:1,o:r.span(0,20)},{x:485,y:348,s:.59,o:r.span(0,20)}]
  this.away={at:r.span(22,50),n:0}
 }
 cloud(o){const {r}=this,q=decks[o.deck];return Object.assign(o,{y:r.span(...q.y),s:r.span(...q.s),v:r.span(...q.v),a:r.span(...q.a),k:r.whole(0,3),flip:r()<.5,turn:r.span(...q.turn),o:r.span(0,60)})}
 ripple(o){const {r}=this;return Object.assign(o,{X:r.span(-1,1),z:mix(.03,1,r()**1.25),w:r.span(9,34),n:r.span(3.2,7.5),age:0})}
 walk(at=0){const r=this.dice||this.r,dir=r()<.5?1:-1,pace=r.span(4.2,8),who=this.who.shift();this.who.push(who);this.walkers.push({who,dir,pace,x:dir>0?mix(250,625,at):mix(625,250,at),o:r.span(0,6),h:r.span(19,24),lamp:r()<.4,pause:r()<.45?r.span(365,505):0,wait:r.span(3,8)})}
 launch(at=0,route,dir){
  const r=this.dice||this.r,kind=r.pick(['sampan','sampan','skiff','raft'])
  const used=this.boats.filter(b=>!b.gone)
  if(route==null){
   const free=[0,1,2,3,4].filter(i=>!used.some(b=>b.route===i))
   if(!free.length)return
   route=free.includes(2)&&used.length<4?2:r.pick(free)
  }
  const lane=['cross','cross','come','go','cross'][route]
  const partner=used.find(b=>b.lane!=='cross')
  if(lane!=='cross'&&partner)dir=-partner.dir
  dir??=r()<.5?1:-1
  // Enter just outside the frame, or through the distant arch.
  const y=[665,734,0,0,610][route]+r.span(-5,5)
  if(!at&&lane==='cross')at=(140-125*(.48+.004*(y-640)))/1150
  const b={kind,route,lane,dir,u:at,was:at,off:0,wasOff:0,tip:null,o:r.span(0,9),time:r.span(lane==='cross'?60:74,lane==='cross'?84:105),y,trail:[]}
  const art=fresh(250*2,100*2),c=art.getContext('2d'),crew=[];c.scale(2,2)
  b.lamp=craft[kind](c,(x,y,h)=>{const who=this.who.shift();this.who.push(who);crew.push([who,x,y,h]);this.p?this.sit(c,who,x,y,h):b.late=true},r)
  b.crew=crew;b.art=art;this.boats.push(b)
 }
 sit(c,who,x,y,h){c.drawImage(this.p.crew,who*crewCell,4,crewCell,crewCell-12,x-h/2,y-h+4,h,h*(crewCell-12)/crewCell)}
 place(b){
  const {u}=b
  if(b.lane==='cross'){const s=mix(.48,.92,(b.y-640)/110);return {x:(b.dir>0?mix(-150,1000,u):mix(1000,-150,u))+(b.off||0)*s,y:b.y+4*sin(u*7+b.o),s,f:b.dir}}
  const k=b.lane==='come'?u:1-u,z=k*k*(.55+.45*k),side=b.dir
  return {x:436+side*(26+z*620)+(b.off||0)*mix(.085,1.05,z),y:mix(511,772,z),s:mix(.085,1.05,z),f:b.lane==='come'?side:-side}
 }
 // Where a boat is at a moment between its last two steps.
 seat(b,k=this.part){return this.place({...b,u:mix(b.was,b.u,k),off:mix(b.wasOff,b.off,k)})}
 sway(b){const {t}=this,{s}=this.seat(b);return {bob:(sin(t*1.35+b.o)*2.3+sin(t*.83+b.o*2)*1.2)*s,roll:sin(t*1.05+b.o+.7)*.026+sin(t*.61+b.o)*.01}}
 // Every hull he must respect, at the end of a step or between two.
 hulls(k=1){const o=[];for(const b of this.boats){const q=this.seat(b,k);if(q.y<=526)continue;const h=hullOf(q,b);h.on=b.gone?1-smooth(0,1.4,this.t-(b.left??=this.t)):smooth(0,.035,b.u)*(1-smooth(.965,1,b.u))*smooth(526,540,q.y);if(h.on>0)o.push(h)}return o}
 fit(w,h,ratio){
  const u=w/W*ratio,top=min(0,h*ratio-H*u)*.42
  if(this.scale===u&&this.top===top&&this.tall===h)return false
  Object.assign(this,{scale:u,top,tall:h,laid:0})
  this.view.width=round(w*ratio);this.view.height=round(min(h*ratio,VIEW*u+top))
  if(this.front){this.front.width=this.view.width;this.front.height=this.view.height}
  this.bow.width=this.view.width;this.bow.height=max(1,round(h*ratio-(956*u+top)))
  this.lit=null;return true
 }
 // Rare work: mix the three paintings for this minute of the hour.
 // While the harbor is moving the repaint is handed out one part per frame.
 grade(now,gently=false){
  const first=this.lit==null,clock=lanternTime(now),w=lanternLight(clock.phase),{p,scale:u}=this
  this.clock=clock;this.w=w
  if(this.lit==null||!gently)while(this.work?.length)this.work.shift()()
  if(this.work?.length){this.work.shift()();return}
  if(this.lit!=null&&abs(this.lit-clock.phase)<.0011&&this.lit<=clock.phase)return
  // Noon and midnight hold their colour. Only the general's shadow moves then.
  const hue=[w.night,w.dawn,w.day,w.dusk].map(v=>round(v*500)).join(),same=this.lit!=null&&hue===this.hue;this.hue=hue;this.lit=clock.phase
  const jobs=this.work=[],job=f=>{if(!same)jobs.push(f)}
  const low=w.dawn+w.dusk,a=[w.night,w.dusk+w.dawn*.62,w.day+w.dawn*.38]
  const mixed=(name,list,h,extra=0)=>{const c=this[name]||=fresh(1,1),hh=ceil(h*u);if(c.width!==this.view.width||c.height!==hh){c.width=this.view.width;c.height=hh}const x=c.getContext('2d');x.clearRect(0,0,c.width,c.height);let sum=0;list.forEach((im,i)=>{if(a[i]<.004)return;sum+=a[i];x.globalAlpha=a[i]/sum;x.drawImage(im,0,0,c.width,c.height)});x.globalAlpha=1;return [c,x]}
  job(()=>{const [,canal]=mixed('canal',p.canal,590)
  if(w.dawn>.01){canal.globalCompositeOperation='soft-light';canal.fillStyle=rgb([255,214,200],.4*w.dawn);canal.fillRect(0,0,9999,9999);canal.globalCompositeOperation='source-over'}
  if(w.night>.01){canal.globalCompositeOperation='source-atop';canal.fillStyle=`rgba(174,120,102,${.12*w.night})`;canal.fillRect(0,0,9999,9999);canal.globalCompositeOperation='source-over'}})
  job(()=>{const [,town]=mixed('town',p.town,320)
  // Glass. A dark pane by day, so an unlit window still reads as one.
  town.setTransform(u,0,0,u,0,-276*u)
  const pane=[0,1,2].map(i=>w.night*[17,38,50][i]+low*[66,44,58][i]+w.day*[54,92,98][i])
  for(const {q} of this.windows){poly(town,rgb(pane),...q);poly(town,`rgba(255,240,205,${.1+.24*w.day})`,q[0]+1,q[1]+2,mix(q[0],q[2],.45),q[1]+2,mix(q[0],q[2],.45),mix(q[1],q[7],.55),q[0]+1,mix(q[1],q[7],.7))}
  town.setTransform(1,0,0,1,0,0)})
  const tint=(name,im,draw)=>{const c=this[name]||=fresh(im.width,im.height),x=c.getContext('2d');x.globalCompositeOperation='source-over';x.clearRect(0,0,c.width,c.height);x.drawImage(im,0,0);x.globalCompositeOperation='source-in';draw(x,c);return c}
  job(()=>{tint('strokes',p.streaks,x=>{const g=x.createLinearGradient(0,0,0,470);g.addColorStop(0,rgb(blend(w,1,0),0));g.addColorStop(.12,rgb(blend(w,1,0)));g.addColorStop(.95,rgb(blend(w,1,1)));x.fillStyle=g;x.fillRect(0,0,W,470)})
  // The painted sweeps, cut free of the rooftops below them and feathered.
  {const k=this.sweeps||=fresh(860,300),x=k.getContext('2d');x.globalCompositeOperation='source-over';x.clearRect(0,0,860,300);x.drawImage(this.strokes,0,0,430,296,0,0,430,296);x.drawImage(this.strokes,422,0,430,296,430,0,430,296);for(const q of [[226,18,118,72],[285,90,30,28],[534,30,24,24],[532,94,22,16]])x.clearRect(...q)
   x.globalCompositeOperation='destination-in';const e=x.createLinearGradient(0,0,860,0);for(const [at,a] of [[0,0],[.13,1],[.4,1],[.5,0],[.6,1],[.87,1],[1,0]])e.addColorStop(at,`rgba(0,0,0,${a})`);x.fillStyle=e;x.fillRect(0,0,860,300);const f=x.createLinearGradient(0,0,0,300);f.addColorStop(.62,'#000');f.addColorStop(.97,'rgba(0,0,0,0)');x.fillStyle=f;x.fillRect(0,0,860,300)}
  })
  job(()=>{tint('masses',p.banks,(x,c)=>{for(let k=0;k<4;k++){const g=x.createLinearGradient(0,k*110+30,0,k*110+84);g.addColorStop(0,rgb(blend(w,1,1)));g.addColorStop(1,rgb(blend(w,1,0).map((v,i)=>mix(v,blend(w,0,2)[i],.55))));x.globalCompositeOperation='source-atop';x.fillStyle=g;x.fillRect(0,k*110,420,110)}
   x.globalCompositeOperation='destination-in';const e=x.createLinearGradient(0,0,420,0);for(const [at,a] of [[0,0],[.2,1],[.8,1],[1,0]])e.addColorStop(at,`rgba(0,0,0,${a})`);x.fillStyle=e;x.fillRect(0,0,420,440)})
  })
  const shade=(name,im,k)=>{const c=this[name]||=fresh(im.width,im.height),x=c.getContext('2d');x.globalCompositeOperation='source-over';x.clearRect(0,0,c.width,c.height);x.drawImage(im,0,0);x.globalCompositeOperation='source-atop';x.fillStyle=rgb(blend(w,6,0),k);x.fillRect(0,0,c.width,c.height);return c}
  this.shadeCrew=.9*w.night+.8*w.dusk+.6*w.dawn+.34*w.day
  job(()=>{shade('people',p.crew,this.shadeCrew);shade('unlit',p.lamp,0)
  {const x=this.unlit.getContext('2d');x.globalCompositeOperation='source-atop';x.fillStyle=rgb([0,1,2].map(i=>w.night*[70,76,70][i]+low*[160,120,96][i]+w.day*[214,196,150][i]),.74);x.fillRect(0,0,999,999)}})
  this.boatShade=.7*w.night+.36*low+.06*w.day
  for(const b of this.boats)job(()=>{b.tinted=null})
  this.air=blend(w,5,0);this.dash=blend(w,3,0);this.dip=blend(w,4,0);this.bank=blend(w,2,0);this.ink=blend(w,6,0)
  this.sky=this.c.createLinearGradient(0,0,0,500);[0,.27,.56,.8,.95].forEach((s,i)=>this.sky.addColorStop(s,rgb(blend(w,0,i))))
  jobs.push(()=>this.paintBow(a))
  if(!gently||first)while(jobs.length)jobs.shift()()
 }
 paintBow(a){
  const {d,bow,p,scale:u,top,w}=this;d.setTransform(1,0,0,1,0,0);d.clearRect(0,0,bow.width,bow.height)
  d.setTransform(u,0,0,u,0,-956*u-(this.top-top))
  let sum=0;p.deck.forEach((im,i)=>{if(a[i]<.004)return;sum+=a[i];d.globalAlpha=a[i]/sum;d.drawImage(im,0,956,W,890)});d.globalAlpha=1
  if(w.night>.01){d.globalCompositeOperation='source-atop';d.fillStyle=`rgba(63,99,118,${.2*w.night})`;d.fillRect(0,956,W,890)}
  // Evening settles over the planks toward the menu.
  const g=d.createLinearGradient(0,1112,0,1540);g.addColorStop(0,'rgba(16,37,50,0)');g.addColorStop(.12,`rgba(16,37,50,${.12+.3*w.day})`);g.addColorStop(.42,`rgba(16,37,50,${.48+.14*w.day})`);g.addColorStop(.86,'rgba(17,38,51,.97)');g.addColorStop(1,'rgb(18,39,52)')
  d.globalCompositeOperation='source-atop';d.fillStyle=g;d.fillRect(0,1112,W,738);d.globalCompositeOperation='source-over';d.fillStyle='rgb(18,39,52)';d.fillRect(0,1844,W,900)
  // The general's shadow falls away from the sun or the moon.
  const hour=((this.clock.phase+.75)%1)*2,lean=clamp((434-arc(hour>1?hour-1:hour)[0])/330,-1,1)*22
  d.save();d.translate(430+lean,1092);d.scale(1,.15);const s=d.createRadialGradient(0,0,20,0,0,232);s.addColorStop(0,`rgba(28,26,34,${.5+.08*w.day})`);s.addColorStop(.78,'rgba(28,26,34,.4)');s.addColorStop(.92,'rgba(28,26,34,.13)');s.addColorStop(1,'rgba(28,26,34,0)');d.fillStyle=s;d.beginPath();d.arc(0,0,232,0,TAU);d.fill();d.restore()
 }
 // ---- One moment ---------------------------------------------------------------------
 step(dt,now=Date.now()){
  if(!this.ready||!this.scale)return
  this.laid=0;this.grade(now);this.advance(dt);this.backdrop();this.players()
 }
 // Paint for a display refresh. Everything that travels is drawn every time;
 // the sky, town and open water behind it keep their quieter pace.
 frame(dt,now=Date.now()){
  if(!this.ready||!this.scale)return
  this.advance(dt);this.aged+=dt
  if(this.aged>=BACKDROP){this.aged=0;this.backdrop()}
  else{this.grade(now,true);for(const n=min(2,floor(2*(this.aged+dt)/BACKDROP+1e-6));this.laid<n;)this.lay()}
  this.players()
 }
 advance(dt){dt*=HARBOR_RATE;this.t+=dt;if(dt)this.live(dt)}
 live(dt){
  this.drift(dt);this.spare+=dt
  while(this.spare>=TICK-1e-9){this.spare-=TICK;this.act(TICK)}
  this.part=clamp(this.spare/TICK)
 }
 // One equal step for everyone who can meet.
 act(dt){
  const r=this.dice
  if((this.nextWalker-=dt)<=0){if(this.walkers.length<4)this.walk();this.nextWalker=r.span(7,24)}
  for(const m of this.walkers){if(m.wary){m.idle=true;continue}if(m.pause&&abs(m.x-m.pause)<1.5&&m.wait>0){m.wait-=dt;m.idle=true;continue}m.idle=false;m.hurry=max(0,(m.hurry||0)-dt);m.x+=m.dir*m.pace*(1+1.1*smooth(0,.8,m.hurry))*dt}
  this.walkers=this.walkers.filter(m=>m.x>248&&m.x<628)
  if((this.nextBoat-=dt)<=0){this.launch();this.nextBoat=r.span(16,29)}
  for(const b of this.boats){
   b.was=b.u;b.wasOff=b.off
   if(b.gone){while(b.trail.length&&this.t-b.trail.at(-1).t>WAKE)b.trail.pop();continue}
   if(b.tip)this.toss(b,dt)
   b.u+=dt/b.time*this.way(b);const q=this.place(b)
   if(!b.tip&&(!b.trail.length||hypot(q.x-b.trail[0].x,q.y-b.trail[0].y)>13*q.s+1)){b.trail.unshift({x:q.x-q.f*92*q.s,y:q.y+5*q.s,s:q.s,f:q.f,t:this.t});b.trail.length=min(b.trail.length,18)}
   while(b.trail.length&&this.t-b.trail.at(-1).t>WAKE)b.trail.pop()}
  this.boats=this.boats.filter(b=>b.gone?b.trail.length:b.u<1||b.tip)
  // A wake can outlive its ship. Count only sailing hulls when refilling.
  let sailing=0,visible=0
  for(const b of this.boats)if(!b.gone){
   sailing++
   const q=this.place(b)
   if(q.x>0&&q.x<W&&q.y>511)visible++
  }
  if(sailing<4||visible<3&&sailing<5)this.launch()
  this.serpent.live(dt,this)
  if((this.nextFish-=dt)<=0){const left=r()<.5;this.fish.push({x:left?r.span(52,190):r.span(660,800),y:r.span(800,930),dir:r()<.5?1:-1,t:0,h:r.span(24,44),kind:r.whole(0,1)});this.nextFish=r.span(9,26)}
  for(const f of this.fish)f.t+=dt;this.fish=this.fish.filter(f=>f.t<3.4)
 }
 // ---- A boat the serpent has tipped ------------------------------------------------
 // Called on contact. The same boat is never tipped twice.
 upset(b,dir=1){if(b.gone||b.tip||b.tipped)return false;b.tipped=true;b.tip={t:0,was:0,dir,from:b.off,sinks:this.dice()<.7,said:0};this.serpent.crossings++;return true}
 way(b){return b.tip?mix(1,.08,smooth(0,.9,b.tip.t))+.92*smooth(6.2,AFLOAT,b.tip.t):1}
 toss(b,dt){
  const o=b.tip;o.was=o.t;o.t+=dt;b.off=o.from+o.dir*52*smooth(.45,2.2,o.t)
  // Spray belongs to the moments that throw it: the lift, the slap, the righting.
  const q=this.place(b),at={x:q.x,y:q.y+3*q.s,s:q.s},cue=(n,t,f)=>{if(o.said<n&&o.t>=t){o.said=n;f()}},p=this.serpent
  cue(1,.5,()=>p.splash(12,.75,at,130));cue(2,1.5,()=>p.splash(20,1,at,110))
  if(o.sinks)cue(3,5.6,()=>p.splash(7,.4,at,40));else cue(3,5.5,()=>p.splash(12,.7,at,100))
  if(o.sinks&&o.t>=SUNK){b.gone=true;b.tip=null;this.nextBoat=min(this.nextBoat,this.dice.span(4,9))}
  else if(!o.sinks&&o.t>=AFLOAT){b.tip=null;b.tipped=false}
 }
 // How that boat lies at this moment: lift, roll about its length, pitch, depth.
 lie(b,k=this.part){
  const o=b.tip;if(!o)return null;const t=mix(o.was,o.t,k),up=mix(0,82,bell(0,1.05,1.25,2.5,t))+(o.sinks?0:26*bell(4.3,5.2,5.4,6.6,t))
  const settle=Math.exp(-max(0,t-OVER)*1.5)*sin(max(0,t-OVER)*4.6)*.3
  let roll=PI*smooth(.62,OVER,t)+settle*smooth(OVER,OVER+.3,t);if(!o.sinks)roll+=PI*smooth(...RIGHTING,t)+.2*Math.exp(-max(0,t-RIGHTING[1])*1.7)*sin(max(0,t-RIGHTING[1])*5)
  return {t,up,roll,dir:o.dir,wet:smooth(.2,1,t)*(o.sinks?1:1-smooth(5.9,7,t)),lean:o.dir*(.34*bell(.1,.85,.9,2.1,t)+.03*sin(t*2.6)*smooth(2,3,t)*(o.sinks?1:1-smooth(6.4,AFLOAT,t))),down:o.sinks?smooth(4.4,SUNK-.2,t):0}
 }
 // Sky, light and weather. Slow enough to take whatever time a frame gives it.
 drift(dt){
  const {r,w}=this
  if((this.nextFlock-=dt)<=0){const dir=r()<.5?1:-1;this.flocks.push({dir,x:dir>0?-40:892,y:r.span(300,385),v:r.span(17,28),n:Array.from({length:r.whole(3,8)},(_,i)=>[i*-13*dir+r.span(-4,4),(i%2?1:-1)*i*3.5+r.span(-3,3),r.span(0,6),r.span(.7,1.1)])});this.nextFlock=r.span(28,80)*(w.night>.7?2:1)}
  for(const f of this.flocks)f.x+=f.dir*f.v*dt;this.flocks=this.flocks.filter(f=>f.x>-200&&f.x<1050)
  this.breeze=1+.22*sin(this.t*.13+this.sweep[2])+.14*sin(this.t*.37);const air=this.wind*this.breeze*dt
  for(const o of this.clouds){o.x+=o.v*air*CLOUD_DRIFT;const ww=420*o.s;if(this.wind>0?o.x>W+ww*.35:o.x<-ww*1.35){this.cloud(o);o.x=this.wind>0?-420*o.s*1.35-r.span(0,160):W+420*o.s*.35+r.span(0,160)}}
  for(const o of this.wisps){o.x+=o.v*air*CLOUD_DRIFT;if(o.x>1410)o.x-=1880;if(o.x<-470)o.x+=1880}
  for(const o of this.ripples){o.age+=dt;o.z+=CURRENT*o.z**1.5*dt;o.X+=.014*air;if(o.age>=o.n||o.z>1.02)this.ripple(o)}
  // Lights are people. Each lamp and pane has its own hour and habits.
  const dark=1-this.clock.daylight
  for(const o of this.windows){if((o.at-=dt)<=0){o.want=dark>o.dusk&&r()>o.bias?1:0;o.at=r.span(5,46)}if(dark<o.dusk)o.want=0;o.on+=(o.want-o.on)*min(1,dt*5)}
  this.away.at-=dt;if(this.away.at<=0){this.away.n=(this.away.n+1)%2;this.away.at=this.away.n?r.span(12,22):r.span(35,80)}
  this.gone=clamp((this.gone||0)+(this.away.n?dt/7:-dt/7))
 }
 // The water keeps a taken boat's wake. Another boat is never far off.
 takeBoat(b){b.gone=true;this.nextBoat=min(this.nextBoat,this.dice.span(6,12))}
 takeWalker(m){this.walkers=this.walkers.filter(o=>o!==m);for(const o of this.walkers)o.hurry=4;this.nextWalker=min(this.nextWalker,this.dice.span(4,8))}
 // Settle everything that belongs to this minute without playing up to it.
 settle(now=Date.now()){const dark=1-lanternTime(now).daylight;for(const o of this.windows){o.on=o.want=dark>o.dusk&&this.r()>o.bias?1:0;o.at=this.r.span(4,40)}}
 draw(){this.backdrop();this.players()}
 // Sky and open water are laid ahead on a spare sheet in the refreshes between
 // two repaints, so no single refresh carries the whole painting.
 lay(){
  const {view}=this,q=this.plate||=fresh(1,1);if(q.width!==view.width||q.height!==view.height){q.width=view.width;q.height=view.height;this.laid=0}
  const x=this.ahead||=q.getContext('2d');this.laid++?this.waters(x):this.skies(x)
 }
 skies(c){
  const {scale:u,top,t,w}=this
  c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over'
  c.setTransform(u,0,0,u,0,top)
  c.fillStyle=this.sky;c.fillRect(0,-top/u-1,W,520+top/u+1)
  const night=w.night
  if(night>.02){c.fillStyle='#ffdca4';for(const s of this.stars){const fade=1-smooth(150,320,s.y);c.globalAlpha=night*fade*(.45+.55*sin(t/s.n+s.o)**2);c.fillRect(s.x,s.y,s.s,s.s*1.15)}c.globalAlpha=1}
  this.heavens(c)
  this.weather(c)
  c.globalAlpha=1
 }
 waters(c){
  const {scale:u,top,t}=this,dark=1-this.clock.daylight
  c.setTransform(u,0,0,u,0,top);c.globalAlpha=1;c.globalCompositeOperation='source-over'
  // Low mist over the far water, then the far bank with its own few lights.
  shape(c,rgb(this.bank),'M336 503V486L345 478 352 472H384L388 480H403L405 485 420 487 424 491 431 493 440 490 450 488 454 483 470 484 474 473H498L503 468 512 467 530 484V503Z')
  shape(c,rgb(this.bank.map((v,i)=>mix(v,this.air[i],.35)),.8),'M336 503V492L372 490 399 494 431 498 462 494 489 491 530 493V503Z')
  for(const o of this.far){const a=smooth(o.dusk,o.dusk+.12,dark)*(o.bias>.27?.5:1);if(a>.02){c.globalAlpha=a*(.8+.2*sin(t*.9+o.o));c.fillStyle='#ffd27c';c.fillRect(o.q[0]-1.300,o.q[1]-2,2.6,3.8)}}c.globalAlpha=1
  c.strokeStyle=rgb(this.ink,.75);c.lineWidth=1.4;c.lineCap='round'
  for(const f of this.flocks){c.beginPath();for(const [dx,dy,o,s] of f.n){const x=f.x+dx,y=f.y+dy+2*sin(t*.7+o),a=sin(t*(5+s)+o)*3.2*s;c.moveTo(x-5.500*s,y-a);c.quadraticCurveTo(x-2*s,y-2.500*s,x,y);c.quadraticCurveTo(x+2*s,y-2.500*s,x+5.5*s,y-a)}c.stroke()}
  this.surface(c)
  this.glitter(c)
 }
 backdrop(){
  const {c,scale:u,top}=this,dark=1-this.clock.daylight
  if(this.laid){while(this.laid<2)this.lay();c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='copy';c.drawImage(this.plate,0,0);c.globalCompositeOperation='source-over';this.laid=0}
  else{this.skies(c);this.waters(c)}
  c.setTransform(u,0,0,u,0,top);c.globalAlpha=1
  // A boat changes layer only here, so it is never in both or in neither.
  for(const b of this.boats){const q=this.seat(b);b.near=q.y>=518;if(!b.near)this.boat(c,b,q)}
  for(const m of this.walkers)this.stroll(c,m,dark)
  c.drawImage(this.town,0,276,W,320)
  for(const o of this.windows)if(o.on>.02){c.globalAlpha=o.on;const q=o.q;poly(c,'#f0992f',...q);poly(c,'#ffc460',mix(q[0],q[2],.28),q[1]+1.5,mix(q[0],q[2],.72),q[3]+1.5,mix(q[6],q[4],.72),q[5]-4,mix(q[6],q[4],.28),q[7]-4)}
  c.globalAlpha=1
  this.water(c,dark)
  // Lamps on the far quay stand behind anything rearing up in front of them.
  for(const o of this.lamps)if(o.q[3]<573)this.hang(c,o,dark)
 }
 players(){
  const c=this.f,{scale:u,top}=this,dark=1-this.clock.daylight,k=this.part
  if(this.front){c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,this.front.width,this.front.height)}
  c.setTransform(u,0,0,u,0,top);c.globalAlpha=1;c.globalCompositeOperation='source-over'
  const near=[];for(const b of this.boats)if(b.near??=this.place(b).y>=518)near.push([b,this.seat(b)])
  near.sort((a,b)=>a[1].y-b[1].y)
  const serpent=this.lively?this.serpent:this.resting;serpent.under(c,this,touch,k)
  for(const [b,q] of near){serpent.to(c,q.y,this);this.boat(c,b,q,dark)}
  serpent.to(c,9999,this);serpent.over(c)
  for(const o of this.lamps)if(o.q[3]>=573)this.hang(c,o,dark)
  for(const f of this.fish)this.leap(c,f)
  this.swallows(c)
 }
 // How clear a point of sky is of the words and buttons laid over it.
 open(x,y){const {view:{width:X},scale:u,top}=this,px=x*u/X,py=(y*u+top)/X;return (this.keep||[]).reduce((a,[l,t,r,b])=>min(a,smooth(.052,.1,hypot(max(l-px,0,px-r),max(t-py,0,py-b)))),1)}
 heavens(c){
  const {phase}=this.clock,{w}=this,ember=w.dusk+w.dawn*.8
  if(ember>.02){const x=w.dusk?330:548,g=c.createRadialGradient(x,500,10,x,500,300);g.addColorStop(0,`rgba(255,214,140,${.75*ember})`);g.addColorStop(.4,`rgba(255,180,110,${.3*ember})`);g.addColorStop(1,'rgba(255,170,110,0)');c.fillStyle=g;c.fillRect(20,200,812,320)}
  const sun=((phase+.75)%1)*2,moon=((phase+.25)%1)*2
  if(sun<=1.02){const [x,y]=arc(min(1,sun)),low=smooth(250,500,y),core=[255,mix(241,206,low),mix(198,122,low)]
   this.orb={x,y,k:1,low,color:core}
   c.globalAlpha=veil(x,y)
   const g=c.createRadialGradient(x,y,20,x,y,mix(120,250,low));g.addColorStop(0,rgb(core,.55));g.addColorStop(.35,rgb(core,.2));g.addColorStop(1,rgb(core,0));c.fillStyle=g;c.fillRect(x-260,y-260,520,520)
   c.fillStyle=rgb(core);c.beginPath();c.arc(x,y,mix(34,43,low),0,TAU);c.fill();c.globalAlpha=1}
  if(moon<=1.02){const [x,y]=arc(min(1,moon)),a=smooth(-.02,.35,1-w.day)*(1-.55*w.dusk);if(!(sun<=1.02))this.orb={x,y,k:.5,low:smooth(250,500,y),color:[246,226,184]}
   c.globalAlpha=a*veil(x,y)*this.open(x,y);const g=c.createRadialGradient(x+8,y+10,14,x+8,y+10,86);g.addColorStop(0,'rgba(250,220,170,.15)');g.addColorStop(1,'rgba(250,220,170,0)');c.fillStyle=g;c.fillRect(x-90,y-90,190,190)
   c.save();c.translate(x-441,y-75);shape(c,'#f6dcae','M462 33Q482 52 477 78 470 108 438 114 418 116 404 103 430 106 447 91 466 72 462 33Z');c.restore();c.globalAlpha=1}
 }
 // Wind carries every cloud, and each cloud rolls: lobes rise at its tail, pass
 // through the body and thin out ahead of it, never the same lobe twice.
 weather(c){
  const {t,w,wind}=this,thick=mix(.5,.78,1-w.night)
  this.wisps.forEach((o,i)=>{c.globalAlpha=this.sweep[i%2]*mix(.62,.5,w.day)*(.86+.14*sin(t*.23+o.o));c.save();c.translate(o.x+215,o.y+4*sin(t*.11+o.o));c.scale((o.flip?-1:1)*(1+.05*sin(t*.17+o.o)),1+.05*sin(t*.21+o.o*2));c.drawImage(this.sweeps,o.k*430,0,430,300,-215,0,430,300);c.restore()})
  for(const o of this.clouds){
   const ww=420*o.s,hh=110*o.s,a=o.a*thick,q=decks[o.deck],puff=(k,x,y,sx,sy,flip,alpha)=>{if(alpha<.01||x+ww*.6<0||x-ww*.6>W)return;c.globalAlpha=alpha;c.save();c.translate(x,y);c.scale(flip?-sx:sx,sy);c.drawImage(this.masses,0,k*110,420,110,-ww/2,-hh/2,ww,hh);c.restore()}
   const x=o.x+ww/2,y=o.y+hh/2+1.6*o.s*sin(t*.4+o.o)
   puff(o.k,x,y,1+.07*sin(t*.31+o.o),1+.13*sin(t*.43+o.o*1.7),o.flip,a*(.8+.12*sin(t*.27+o.o*3)))
   for(let j=0;j<q.lobes;j++){const n=t/o.turn+o.o+j/q.lobes,id=floor(n)*7+j,p=n-floor(n),size=.42+.3*hash(id,2);puff(floor(hash(id,1)*4),x+wind*mix(-.34,.38,p)*ww,y-hh*(.1+.2*sin(PI*p)*hash(id,3)),size*(.85+.3*p),size*(1.25-.35*p)*(.8+.35*sin(PI*p)),hash(id,4)<.5,a*.85*sin(PI*p)**1.2)}
  }
  c.globalAlpha=1
 }
 // The painted canal itself, sheared row by row as the swell runs under it. Whole
 // device rows keep the seams shut. It lies still by the painted bow posts.
 surface(c){
  const {t,scale:u,top,canal,wind}=this,X=canal.width
  c.drawImage(canal,0,498,W,590)
  c.save();c.setTransform(1,0,0,1,0,0)
  const end=min(this.view.height,round(952*u+top)),origin=498*u+top
  for(let y=max(0,round(520*u+top));y<end;){
   const z=((y-top)/u-FAR)/REACH,h=min(end-y,max(2,round((2.2+4*z)*u))),s=2/Math.sqrt(z),still=smooth(0,.14,z)*(1-smooth(.79,.875,z)),size=z**1.2*still*u
   const dx=(5.5*sin(17*s+2.3*t)+3.5*sin(7.300*s+1.37*t+wind*1.1))*size,dy=(3.4*sin(26*s+3.2*t)+1.8*sin(15*s+2.6*t+1.3))*size,pad=10*size
   c.drawImage(canal,0,clamp(y-origin+dy,0,canal.height-h),X,h,dx-pad,y,X+2*pad,h);y+=h}
  c.restore()
  // Clouds lie in the open water too, upside down and pulled about.
  const lit=mix(.2,.3,this.w.day)
  for(const o of this.clouds){if(!o.deck)continue;const ww=420*o.s,hh=110*o.s,y=FAR+(FAR-o.y)*.86-hh/2;c.globalAlpha=o.a*lit;for(let i=0;i<6;i++){const z=clamp((y+i*hh/6-FAR)/REACH,.05,1);c.save();c.translate(o.x+ww/2+8*z*sin(9/Math.sqrt(z)+1.7*t+o.o),y+i*hh/6);c.scale(o.flip?-1:1,-1);c.drawImage(this.masses,0,o.k*110+(5-i)*110/6,420,110/6,-ww/2,-hh/6,ww,hh/6);c.restore()}}
  c.globalAlpha=1
 }
 glitter(c){
  const {orb,t,w}=this;if(!orb)return
  const low=orb.low,power=orb.k*(orb.k===1?mix(.25,1,low):.5*w.night+.15);if(power<.05)return
  c.fillStyle=rgb(orb.color);const x0=mix(orb.x,434,.35),run=t*.85,lap=floor(run),part=run-lap
  // Each glint keeps its own shape as the current brings it down the canal.
  for(let j=0;j<28;j++){const i=j-lap,k=(j+part)/28,y=510+k*k*430,n=t*(.9+hash(i,1)*.5)+i*2.4,h=swell(x0,max(.03,(y-FAR)/REACH),t),ww=(8+k*66)*(.35+.4*sin(n)**2+.25*max(0,h))*mix(.6,1,low);c.globalAlpha=power*smooth(0,.08,k)*(1-k)**.8*(.3+.3*sin(n*1.3)**2+.2*max(0,h));c.beginPath();touch(c,x0+(434-x0)*k*.6+sin(i*7.1)*k*36+(3+9*k)*sin(n*.8+h),y,ww,1+k*3.4,sin(i)*.8);c.fill()}
  c.globalAlpha=1
 }
 water(c,dark){
  const {t,wind,w}=this
  // Strokes are gathered by strength, so a hundred of them cost some twenty fills.
  const pots=this.pots||=Array.from({length:30},()=>[]);for(const p of pots)p.length=0
  const lay=(set,a,x,y,ww,hh,lean)=>{const edge=smooth(1,9,y-shore(x+(x<434?-ww:ww)));a*=edge;if(a<.03)return;pots[set*10+min(9,floor(a*18))].push(x,y,ww,hh,lean)}
  for(const o of this.ripples){
   const {z}=o,x=434+o.X*reachAt(z)+3*z*sin(t*.9+o.w),h=swell(x,z,t),a=sin(PI*clamp(o.age/o.n))*gust(x,z,t,wind)*mix(.6,1,z),y=FAR+REACH*z-2.4*h*z,ww=o.w*mix(.3,1.45,z)*(.62+.34*abs(h))
   lay(h>0?0:1,a*min(1,abs(h)*1.1)*(h>0?.56:.44),x,y,ww,mix(.7,2.500,z)*(.75+.25*abs(h)),.5*wind)
   if(h>1.05&&o.w>17)lay(2,a*(h-1.05)*1.9*(.35+.65*w.day+.5*w.dusk+.5*w.dawn),x+ww*.2,y-1.4*z,ww*.34,mix(.6,1.6,z),.3*wind)}
  // Crests run ahead of the current in short broken lines, a few to a train.
  const base=3.2*t-PI/2
  for(let m=ceil((base+52)/TAU),stop=(base+26*6)/TAU;m<stop;m++){
   const s=(m*TAU-base)/26,z=4/(s*s),y=FAR+REACH*z
   for(let j=0;j<2;j++){const x=434+(hash(m,j)*2-1)*reachAt(z)*.94+wind*9*sin(t*.35+m),pack=.5+.5*sin(m*1.9+j*2.300+t*.31);lay(0,.46*pack*gust(x,z,t,wind)*smooth(.1,.24,z)*(1-smooth(.92,1,z)),x,y+3*z*sin(t*1.1+m*2+j),(26+64*hash(m,j+5))*mix(.35,1.2,z)*(.7+.3*pack),mix(.7,2.200,z),(hash(m,j+9)-.5)*3*z)}
  }
  const tone=[rgb(this.dash),rgb(this.dip),rgb(this.dash.map(v=>mix(v,255,.55)))]
  pots.forEach((p,i)=>{if(!p.length)return;c.fillStyle=tone[floor(i/10)];c.globalAlpha=(i%10+.5)/18;c.beginPath();for(let k=0;k<p.length;k+=5)touch(c,p[k],p[k+1],p[k+2],p[k+3],p[k+4]);c.fill()})
  // Lamplight breaks into strokes. Wider in the middle, loose at the end.
  const lights=this.lights||=Array.from({length:60},()=>[])
  for(const p of lights)p.length=0
  const streak=(tone,alpha,x,y,w,h,lean=0)=>lights[tone*20+min(19,floor(alpha*20))].push(x,y,w,h,lean)
  for(const o of this.lamps){const [x,,wide,a,b]=o.q,on=this.glow(o,dark);if(on<.02)continue
   const n=round(clamp((b-a)/11,5,19));for(let i=0;i<n;i++){const k=(i+.35)/n,v=t*(.8+(i%4)*.21)+i*1.9+o.o,body=sin(PI*min(1,k*1.25+.12))**.7,ww=wide*.5*body*(.68+.4*sin(v)**2)+1.5;const alpha=on*(k<.55?.95:mix(.95,.2,(k-.55)/.45))*(.78+.22*sin(v*.7));streak(i%3===1&&k<.6?0:1,alpha,x+(sin(k*8.5-t*2.3+o.o)*.17+sin(k*3.7-t*1.1)*.1+sin(v*.6+i)*.05)*wide*(.35+k),mix(a,b,k)+sin(k*11-t*2.6)*2.2*(.4+k),ww,mix(1.3,4.700,min(1,wide/36))*(1-.5*k)*(.75+.35*sin(i*2.3)**2),sin(i*3+t*.2)*.9)}}
  for(const o of this.windows)if(o.on>.05&&o.q[1]>425){const x=(o.q[0]+o.q[2])/2,y0=x<426?mix(590,520,x/230):mix(520,590,(x-630)/222);for(let i=0;i<6;i++){const v=t*.8+i*2+x;streak(2,o.on*.6*(1-i/6)*(.6+.4*sin(v)),x+2.6*sin(i*1.1-t*2.1+x),y0+12+i*15+1.5*sin(i*.9-t*2.4),4.5*(.6+.4*sin(v*1.2)**2)+1,1.5)}}
  const amber=['#ffe09a','#f8bd58','#e9a24a']
  lights.forEach((p,i)=>{if(!p.length)return;c.fillStyle=amber[floor(i/20)];c.globalAlpha=(i%20+.5)/20;c.beginPath();for(let k=0;k<p.length;k+=5)touch(c,p[k],p[k+1],p[k+2],p[k+3],p[k+4]);c.fill()})
  c.globalAlpha=1
 }
 glow(o,dark){return smooth(o.dusk,o.dusk+.1,dark)*(.94+.06*sin(this.t*2.1+o.o)*sin(this.t*.77+o.o*2))}
 hang(c,o,dark){
  const [x,y,wide]=o.q,s=wide/41,on=this.glow(o,dark),a=(sin(this.t*TAU/o.n+o.o)*.03+sin(this.t*.31+o.o)*.014-this.wind*(this.breeze-1)*.05)*(this.lively?1:0)
  if(on>.02){const r=wide*2.5,g=c.createRadialGradient(x,y+50*s,wide*.2,x,y+50*s,r);g.addColorStop(0,`rgba(255,186,92,${.34*on})`);g.addColorStop(1,'rgba(255,186,92,0)');c.fillStyle=g;c.fillRect(x-r,y+50*s-r,r*2,r*2)}
  c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);c.drawImage(this.unlit,-26,-2,54,156);if(on>.01){c.globalAlpha=on;c.drawImage(this.p.lamp,-26,-2,54,156)}c.restore();c.globalAlpha=1
 }
 stroll(c,m,dark){
  const y=onBridge(m.x)-(m.wary?3.4*abs(sin(this.t*9)):0),h=m.h,swing=m.idle?0:sin(this.t*m.pace*1.05+m.o),up=m.idle?.4*sin(this.t+m.o):abs(swing)*1.1
  c.save();c.translate(m.x,y-up);c.scale(m.dir,1);c.strokeStyle=rgb(this.ink);c.lineWidth=h*.1;c.lineCap='round';c.beginPath();c.moveTo(-1,-h*.24);c.lineTo(-1+swing*h*.17,up);c.moveTo(1,-h*.24);c.lineTo(1-swing*h*.17,up);c.stroke()
  c.rotate(.05*(m.idle?0:1)+.035*swing);c.drawImage(this.people,m.who*crewCell,4,crewCell,crewCell-18,-h/2,-h,h,h*(crewCell-18)/crewCell)
  const on=m.lamp?smooth(.35,.6,dark):0;if(on>.05){const lx=h*.52,ly=-h*.5+swing;c.globalAlpha=on*.4;c.fillStyle='#ffbf62';c.beginPath();c.arc(lx,ly,6,0,TAU);c.fill();c.globalAlpha=on;c.fillStyle='#ffdc90';c.fillRect(lx-1.5,ly-2.2,3,4.4)}
  c.restore();c.globalAlpha=1
 }
 prepareBoat(b){
  if(b.late){const x=b.art.getContext('2d');x.save();x.globalCompositeOperation='destination-over';for(const [who,cx,cy,h] of b.crew)this.sit(x,who,cx,cy,h);x.restore();b.late=false;b.tinted=null}
  if(!b.tinted){const k=b.tinted=b.tint||=fresh(b.art.width,b.art.height),x=k.getContext('2d');x.globalCompositeOperation='source-over';x.clearRect(0,0,k.width,k.height);x.drawImage(b.art,0,0);x.globalCompositeOperation='source-atop';x.fillStyle=rgb(this.ink,this.boatShade);x.fillRect(0,0,999,999)}
 }
 boat(c,b,q,dark=0){
  this.prepareBoat(b)
  const lie=this.lie(b)
  const {t}=this,{x,s,f}=q,wet=lie?.wet||0,y=q.y-(lie?.up||0)*s,bob=(sin(t*1.35+b.o)*2.3+sin(t*.83+b.o*2)*1.2)*s,roll=sin(t*1.05+b.o+.7)*.026+sin(t*.61+b.o)*.01
  // The wake spreads and thins as the water forgets.
  c.fillStyle=rgb(this.dash);b.trail.forEach((v,i)=>{const old=t-v.t,age=old/WAKE;if(age>=1)return;const open=(3+old*4.6)*v.s;c.globalAlpha=.62*(1-age)**1.3*smooth(0,.5,old);c.beginPath();for(const side of [-1,1])touch(c,v.x-v.f*old*1.4*v.s,v.y+old*.5*v.s+side*open*.62+1.8*v.s*sin(t*2.1-old*1.3),(10+old*2.5)*v.s*(.85+.15*sin(t*1.6+v.t)),1.7*v.s+.25,side*(.8+old*.12));c.fill()})
  if(b.gone){c.globalAlpha=1;return}
  if(lie)this.surge(c,b,q,lie)
  c.fillStyle=rgb(this.dash);c.globalAlpha=.8*(1-wet);c.beginPath();touch(c,x+f*(84+2*sin(t*2.2+b.o))*s,y+4*s,(20+5*sin(t*2.7+b.o))*s,2.3*s,1);touch(c,x-f*20*s,y+7*s,64*s,1.500*s,-.5);c.fill()
  // Its reflection is painted in broken bands.
  for(let i=0;i<6;i++){const sh=30,sy=176-i*sh-sh,off=sin(t*2.1-i*.95+b.o)*(1+i)*1.7*s;c.save();c.translate(x+off,y+6*s+i*8.500*s-bob*.5);c.scale(f*s,s);c.globalAlpha=.3*(1-i/6.500)*(1-wet);c.scale(1,-1);c.drawImage(b.tinted,0,sy,500,sh,-125,-8,250,8);c.restore()}
  c.globalAlpha=1;c.save();c.translate(x,y+bob);c.scale(f*s,s);c.rotate(roll+(lie?lie.lean*f:0));if(lie)this.keel(c,b,lie);else c.drawImage(b.tinted,-125,-88,250,100)
  const on=smooth(.3,.5,dark)*(1-wet);if(on>.02){const lx=b.lamp[0]-125,ly=b.lamp[1]-88,g=c.createRadialGradient(lx,ly,2,lx,ly,42);g.addColorStop(0,`rgba(255,196,104,${.6*on})`);g.addColorStop(1,'rgba(255,196,104,0)');c.fillStyle=g;c.fillRect(lx-42,ly-42,84,84);c.globalAlpha=on;shape(c,'#f4ad48',`M${lx-5} ${ly-7}H${lx+5}L${lx+7} ${ly-4}V${ly+5}L${lx+5} ${ly+8}H${lx-5}L${lx-7} ${ly+5}V${ly-4}Z`);c.fillStyle='#ffe09a';c.fillRect(lx-3,ly-4,6,9)}
  c.restore()
  if(on>.02&&s>.3){const lx=x+f*(b.lamp[0]-125)*s;c.fillStyle='#f2b551';for(let i=0;i<7;i++){const v=t*1.1+i*2.2;c.globalAlpha=on*(1-i/7)*.85;c.beginPath();touch(c,lx+sin(v)*2*s,y+(14+i*13)*s,(9-i*.6)*s*(.6+.4*sin(v*1.3)**2),2*s);c.fill()}}
  c.globalAlpha=1
 }
 // The canal itself heaved up under a hull: its own painted water, lit on the
 // rising side, dark in the lee, with a lip of foam where it runs away.
 surge(c,b,q,{up,t,dir}){
  if(up<.4)return
  const {x,y,s}=q,{scale:u,canal}=this,h=up*s,base=y+13*s,W0=168*s,crest=d=>h*1.06*Math.exp(-((d/W0)**2))*(1+.05*sin(d/s*.03-this.t*3*dir)),N=26,edge=(k,dx=0)=>{for(let i=0;i<=N;i++){const d=(i/N*2-1)*430*s;c.lineTo(x+d+dx,base-crest(d)*k)}}
  // Built on its own sheet, so its foot can melt into the open water.
  const out=c,sheet=this.sheet||=fresh(1,1),X0=x-430*s,Y0=base-h*1.25-9*s,w=ceil(903*u),tall0=ceil(190*u);if(sheet.width!==w)sheet.width=w,sheet.height=tall0
  c=sheet.getContext('2d');c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='source-over';c.clearRect(0,0,w,tall0);c.setTransform(u,0,0,u,-X0*u,-Y0*u)
  c.save();c.beginPath();edge(1);for(let i=0;i<=12;i++){const a=PI*i/12;c.lineTo(x+cos(a)*430*s,base+sin(a)*24*s)}c.closePath();c.clip()
  const from=base-26*s,tall=44*s;c.globalAlpha=1;c.drawImage(canal,0,(from-498)*u,canal.width,tall*u,-dir*7*s,base-h*1.14-8*s,W,h*1.14+8*s+18*s)
  const g=c.createLinearGradient(x-230*s*dir,0,x+230*s*dir,0),a=smooth(0,22,up);g.addColorStop(0,rgb(this.dip,0));g.addColorStop(.28,rgb(this.dip,.34*a));g.addColorStop(.52,rgb(this.dash,.05*a));g.addColorStop(.72,rgb(this.dash,.42*a));g.addColorStop(1,rgb(this.dash,0));c.fillStyle=g;c.fillRect(x-430*s,base-h*1.3,860*s,h*1.3+20*s)
  // Strokes that lie along the slope, not across it.
  for(const [k,al,tone] of [[.84,.5,this.dash],[.62,.34,this.dip],[.4,.4,this.dash],[.2,.3,this.dip]]){c.globalAlpha=al*a;c.fillStyle=rgb(tone);c.beginPath();for(let i=-3;i<=3;i++){const d=(i*66+18*sin(i*7+k*20)+14*sin(this.t*1.7+i))*s,slope=(crest(d+6*s)-crest(d-6*s))/(12*s);touch(c,x+d,base-crest(d)*k,(24+9*sin(i*3+k*9))*s,2.5*s,slope*22*s*k)}c.fill()}
  c.restore();const melt=c.createLinearGradient(0,base-10*s,0,base+21*s);melt.addColorStop(0,'rgba(0,0,0,1)');melt.addColorStop(1,'rgba(0,0,0,0)');c.globalAlpha=1;c.globalCompositeOperation='destination-in';c.fillStyle=melt;c.fillRect(X0-2,Y0-2,907,200)
  c=out;c.globalAlpha=1;c.drawImage(sheet,0,0,w,tall0,X0,Y0,w/u,tall0/u)
  c.globalAlpha=.8*a;c.fillStyle=rgb(this.dash);c.beginPath();for(let i=-7;i<=7;i++){const d=(i*34+7*sin(this.t*2.4+i*2))*s,slope=(crest(d+6*s)-crest(d-6*s))/(12*s),z=smooth(.03,.4,crest(d)/max(1,h));if(z>.02)touch(c,x+d,base-crest(d),23*s*z,(1.6+1.7*abs(sin(i*5)))*s*z,slope*20*s)}c.fill();c.globalAlpha=1
 }
 // Turned about its own length: the side foreshortens, the deck goes under and
 // the planks of the bottom come up, all cut by the water it is lying in.
 keel(c,b,{roll,down}){
  const co=cos(roll),si=sin(roll),P=-14,tone=q=>rgb(q.map((v,i)=>mix(v,this.ink[i],this.boatShade)))
  c.save();c.beginPath();c.rect(-170,-260,340,264);c.clip();if(down){c.translate(0,64*down);c.rotate(.42*down)}
  const side=()=>{if(abs(co)>.02){c.save();c.translate(0,P);c.scale(1,co);c.drawImage(b.tinted,-125,-88-P,250,100);c.restore()}}
  if(co<0)side()
  const mid=P+15*co,half=17*abs(si)+11*max(0,-co);if(co<=0||abs(si)>.05){const under=co<0||si>0,draw=(k,fill)=>{c.fillStyle=fill;c.beginPath();c.moveTo(-112,mid+3*co);c.quadraticCurveTo(-60,mid-half*k,0,mid-half*k);c.quadraticCurveTo(64,mid-half*k,108,mid+3*co);c.quadraticCurveTo(64,mid+half*.8,0,mid+half*.8);c.quadraticCurveTo(-60,mid+half*.8,-112,mid+3*co);c.fill()}
   if(co>0)side()
   draw(1,tone(under?[92,56,42]:[150,98,58]));draw(.45,tone(under?[122,75,52]:[185,134,84]));c.strokeStyle=tone([58,38,34]);c.lineWidth=1.6;c.beginPath();for(const k of [.1,.55]){c.moveTo(-88,mid-half*k*.7);c.quadraticCurveTo(0,mid-half*k*1.2,86,mid-half*k*.7)}c.stroke()
   c.fillStyle=tone([232,176,112]);c.beginPath();touch(c,-14,mid-half*.86,54,1.8*min(1,half/9),0);c.fill()}
  else side()
  c.restore()
 }
 leap(c,f){
  const now=f.t-(1-this.part)*TICK,k=max(0,now)/1.05,ring=(x,from)=>{const v=(now-from)/2;if(v<0||v>1)return;c.globalAlpha=.75*(1-v)**1.5;c.strokeStyle=rgb(this.dash);c.lineWidth=2.200*(1-v)+.4;c.beginPath();c.ellipse(x,f.y,5+34*v,1.6+8*v,0,0,TAU);c.stroke();c.globalAlpha=1}
  ring(f.x-f.dir*24,0);ring(f.x+f.dir*24,1)
  if(k<1){const x=f.x+f.dir*mix(-24,24,k),y=f.y-f.h*4*k*(1-k),a=Math.atan2(-f.h*4*(1-2*k),48*f.dir),kick=sin(now*22)*2.5
   c.save();c.beginPath();c.rect(0,0,W,f.y+1);c.clip();c.translate(x,y);c.rotate(a);shape(c,f.kind?'#e06f39':'#f0dcb0',`M14 0Q6 -6 -5 -3L-13 ${-6+kick}-10 0 -14 ${6+kick}-5 3Q6 6 14 0Z`);shape(c,f.kind?'#f6dcae':'#d8683a','M6 -4Q0 -6 -4 -3L1 1Z');shape(c,rgb(this.ink,this.boatShade*.7),'M14 0Q6 -6 -5 -3L-13 -6 -10 0 -14 6 -5 3Q6 6 14 0Z');c.restore()}
 }
 swallows(c){
  const {t}=this,out=smooth(0,1,this.gone||0),color=[246,222,178]
  this.pair.forEach((b,i)=>{
   const live=this.lively?1:0,glide=.5+.5*sin(t*.42+b.o),flap=live*max(out,smooth(.62,.95,sin(t*.42+b.o)))*sin(t*(13+i*2))
   const lift=this.drop||0,x=b.x+live*(9*sin(t*.33+b.o)+4*sin(t*.71))+out*(560-i*40),y=b.y+lift+live*(4*sin(t*.47+b.o*2))-out*(130+i*30)+out*sin(t*1.3+i)*14
   if(out>.98||this.noPair)return
   c.save();c.translate(x,y);c.scale(b.s,b.s);c.rotate(live*.05*sin(t*.33+b.o+1)-out*.12);c.fillStyle=rgb(color)
   const wing=(root,k,d)=>{c.save();c.translate(...root);c.rotate(flap*k);c.scale(1,1-.32*abs(flap));c.translate(-root[0],-root[1]);c.fill(new Path2D(d));c.restore()}
   wing([13,-7],.55,'M16 -9Q-6 -23 -36.500 -24Q-14 -15 -8 -10Q-2 -6 4 -5L12 -3Z')
   wing([12,2],-.5,'M24 -2Q22 13 2 29Q-16 37 -35 41Q-26 27 -9 11L4 0Z')
   c.fill(new Path2D('M36.500 -13.500Q31 -18 24 -15Q15 -11 8 -7Q-14 1 -26 1L-49 .5 -30 4 -45 12 -14 6Q8 8 19 4 26 0 29 -7Z'));c.restore()})
 }
}
