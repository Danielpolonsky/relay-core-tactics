// The canal behind the ferry's bow. Every mover is its own layer, drawn back to
// front in the painting's own units (852 wide). The hour comes from the wall
// clock, so the sky is where it should be after any absence. A visit seed only
// decides who is about.
import {lanternTime,lanternVisit} from './lantern-time.js'
const W=852,H=1846,VIEW=1086,{sin,cos,PI,min,max,abs,floor,hypot,round}=Math,TAU=PI*2
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,smooth=(a,b,v)=>{v=clamp((v-a)/(b-a));return v*v*(3-2*v)}
const files={
 town:['ferry/lantern-town-night.webp','ferry/lantern-town-dusk.webp','ferry/lantern-town-day.webp'],
 canal:['ferry/lantern-canal-night.webp','ferry/lantern-canal-dusk.webp','ferry/lantern-canal-day.webp'],
 deck:['ferry/lantern-deck-night.webp','ferry/lantern-deck-dusk.webp','ferry/lantern-deck-day.webp'],
 one:['ferry/lantern-streaks.webp','ferry/lantern-banks.webp','ferry/lantern-lamp.webp','ferry/lantern-crew.webp']
}
let pictures
const load=()=>pictures||=Promise.all(Object.values(files).flat().map(src=>{const im=new Image();im.decoding='async';im.src=src;return im.decode().then(()=>im)})).then(all=>({town:all.slice(0,3),canal:all.slice(3,6),deck:all.slice(6,9),streaks:all[9],banks:all[10],lamp:all[11],crew:all[12]})).catch(e=>{pictures=null;throw e})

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
 constructor(view,bow,{seed=lanternVisit(),lively=true}={}){
  Object.assign(this,{view,bow,seed,lively,c:view.getContext('2d'),d:bow.getContext('2d'),t:0,scale:0,ready:false})
  this.cast(random(seed))
  this.loading=load().then(p=>{this.p=p;this.ready=true})
 }
 // Who and what is out this visit.
 cast(r){
  this.r=r
  this.ripples=Array.from({length:72},(_,i)=>{const z=r();return {x:r.span(0,W),z,y:mix(520,1040,z**1.35),n:r.span(5,13),o:r.span(0,20),w:r.span(10,38),d:r()<.42}})
  this.stars=Array.from({length:r.whole(26,46)},()=>({x:r.span(8,844),y:r.span(6,300)**1,s:r.span(.7,1.9),o:r.span(0,9),n:r.span(1.4,4)}))
  this.windows=windows.map((q,i)=>({q,on:0,want:0,at:0,bias:i<8?r.span(-.1,.25):r.span(.25,.75),dusk:r.span(.2,.62)}))
  this.far=farLights.map(q=>({q,bias:r.span(0,.35),dusk:r.span(.2,.6),o:r.span(0,9)}))
  this.lamps=lamps.map(q=>({q,dusk:r.span(.24,.5),o:r.span(0,9),n:r.span(3.6,5.6)}))
  const wide=r.whole(2,5);this.clouds=Array.from({length:wide},(_,i)=>({x:r.span(-250,900),y:r.span(150,392),k:r.whole(0,3),s:r.span(.45,1.25),v:r.span(1.1,3.2)*(this.wind||=r()<.5?1:-1),flip:r()<.5,a:r.span(.4,.95)}))
  this.sweep=[r.span(.45,1),r.span(.45,1),r.span(0,9)]
  this.walkers=[];this.boats=[];this.fish=[];this.flocks=[]
  this.nextWalker=r.span(2,9);this.nextBoat=r.span(16,34);this.nextFish=r.span(4,11);this.nextFlock=r.span(5,24)
  this.who=Array.from({length:crewSize},(_,i)=>i).sort(()=>r()-.5)
  for(let i=r.whole(1,3);i--;)this.walk(r.span(.12,.88))
  this.launch(r.span(.12,.3));if(r()<.6)this.launch(r.span(.55,.75))
  this.pair=[{x:405,y:314,s:1,o:r.span(0,20)},{x:485,y:334,s:.59,o:r.span(0,20)}]
  this.away={at:r.span(22,50),n:0}
 }
 walk(at=0){const {r}=this,dir=r()<.5?1:-1,pace=r.span(4.2,8),who=this.who.shift();this.who.push(who);this.walkers.push({who,dir,pace,x:dir>0?mix(250,625,at):mix(625,250,at),o:r.span(0,6),h:r.span(19,24),lamp:r()<.4,pause:r()<.45?r.span(365,505):0,wait:r.span(3,8)})}
 launch(at=0){
  const {r}=this,kind=r.pick(['sampan','sampan','skiff','raft']),used=this.boats.map(b=>b.lane)
  const lanes=['cross','cross','come','go'].filter(l=>!used.includes(l)),lane=r.pick(lanes.length?lanes:['cross']),dir=r()<.5?1:-1
  const y=r.span(652,742),b={kind,lane,dir,u:at,o:r.span(0,9),time:r.span(lane==='cross'?64:80,lane==='cross'?96:120),y,trail:[]}
  const art=fresh(250*2,100*2),c=art.getContext('2d'),crew=[];c.scale(2,2)
  b.lamp=craft[kind](c,(x,y,h)=>{const who=this.who.shift();this.who.push(who);crew.push([who,x,y,h]);this.p?this.sit(c,who,x,y,h):b.late=true},r)
  b.crew=crew;b.art=art;this.boats.push(b)
 }
 sit(c,who,x,y,h){c.drawImage(this.p.crew,who*crewCell,4,crewCell,crewCell-12,x-h/2,y-h+4,h,h*(crewCell-12)/crewCell)}
 place(b){
  const {u}=b
  if(b.lane==='cross')return {x:b.dir>0?mix(-150,1000,u):mix(1000,-150,u),y:b.y+4*sin(u*7+b.o),s:mix(.48,.92,(b.y-640)/110),f:b.dir}
  const k=b.lane==='come'?u:1-u,z=k*k*(.55+.45*k),side=b.dir
  return {x:436+side*(26+z*620),y:mix(511,772,z),s:mix(.085,1.05,z),f:b.lane==='come'?side:-side}
 }
 fit(w,h,ratio){
  const u=w/W*ratio,top=min(0,h*ratio-H*u)*.42
  if(this.scale===u&&this.top===top&&this.tall===h)return false
  Object.assign(this,{scale:u,top,tall:h})
  this.view.width=round(w*ratio);this.view.height=round(min(h*ratio,VIEW*u+top))
  this.bow.width=this.view.width;this.bow.height=max(1,round(h*ratio-(956*u+top)))
  this.lit=null;return true
 }
 // Rare work: mix the three paintings for this minute of the hour.
 grade(now){
  const clock=lanternTime(now),w=lanternLight(clock.phase),{p,scale:u}=this
  this.clock=clock;this.w=w
  if(this.lit!=null&&abs(this.lit-clock.phase)<.0011&&this.lit<=clock.phase)return
  this.lit=clock.phase
  const low=w.dawn+w.dusk,a=[w.night,w.dusk+w.dawn*.62,w.day+w.dawn*.38]
  const mixed=(name,list,h,extra=0)=>{const c=this[name]||=fresh(1,1),hh=ceil(h*u);if(c.width!==this.view.width||c.height!==hh){c.width=this.view.width;c.height=hh}const x=c.getContext('2d');x.clearRect(0,0,c.width,c.height);let sum=0;list.forEach((im,i)=>{if(a[i]<.004)return;sum+=a[i];x.globalAlpha=a[i]/sum;x.drawImage(im,0,0,c.width,c.height)});x.globalAlpha=1;return [c,x]}
  const [,town]=mixed('town',p.town,320),[,canal]=mixed('canal',p.canal,590)
  if(w.dawn>.01){canal.globalCompositeOperation='soft-light';canal.fillStyle=rgb([255,214,200],.4*w.dawn);canal.fillRect(0,0,9999,9999);canal.globalCompositeOperation='source-over'}
  if(w.night>.01){canal.globalCompositeOperation='source-atop';canal.fillStyle=`rgba(174,120,102,${.12*w.night})`;canal.fillRect(0,0,9999,9999);canal.globalCompositeOperation='source-over'}
  // Glass. A dark pane by day, so an unlit window still reads as one.
  town.setTransform(u,0,0,u,0,-276*u)
  const pane=[0,1,2].map(i=>w.night*[17,38,50][i]+low*[66,44,58][i]+w.day*[54,92,98][i])
  for(const {q} of this.windows){poly(town,rgb(pane),...q);poly(town,`rgba(255,240,205,${.1+.24*w.day})`,q[0]+1,q[1]+2,mix(q[0],q[2],.45),q[1]+2,mix(q[0],q[2],.45),mix(q[1],q[7],.55),q[0]+1,mix(q[1],q[7],.7))}
  town.setTransform(1,0,0,1,0,0)
  const tint=(name,im,draw)=>{const c=this[name]||=fresh(im.width,im.height),x=c.getContext('2d');x.globalCompositeOperation='source-over';x.clearRect(0,0,c.width,c.height);x.drawImage(im,0,0);x.globalCompositeOperation='source-in';draw(x,c);return c}
  tint('strokes',p.streaks,x=>{const g=x.createLinearGradient(0,0,0,470);g.addColorStop(0,rgb(blend(w,1,0),0));g.addColorStop(.12,rgb(blend(w,1,0)));g.addColorStop(.95,rgb(blend(w,1,1)));x.fillStyle=g;x.fillRect(0,0,W,470)})
  tint('masses',p.banks,(x,c)=>{for(let k=0;k<4;k++){const g=x.createLinearGradient(0,k*110+30,0,k*110+84);g.addColorStop(0,rgb(blend(w,1,1)));g.addColorStop(1,rgb(blend(w,1,0).map((v,i)=>mix(v,blend(w,0,2)[i],.55))));x.globalCompositeOperation='source-atop';x.fillStyle=g;x.fillRect(0,k*110,420,110)}
   x.globalCompositeOperation='destination-in';const e=x.createLinearGradient(0,0,420,0);for(const [at,a] of [[0,0],[.2,1],[.8,1],[1,0]])e.addColorStop(at,`rgba(0,0,0,${a})`);x.fillStyle=e;x.fillRect(0,0,420,440)})
  const shade=(name,im,k)=>{const c=this[name]||=fresh(im.width,im.height),x=c.getContext('2d');x.globalCompositeOperation='source-over';x.clearRect(0,0,c.width,c.height);x.drawImage(im,0,0);x.globalCompositeOperation='source-atop';x.fillStyle=rgb(blend(w,6,0),k);x.fillRect(0,0,c.width,c.height);return c}
  this.shadeCrew=.9*w.night+.8*w.dusk+.6*w.dawn+.34*w.day
  shade('people',p.crew,this.shadeCrew);shade('unlit',p.lamp,0)
  {const x=this.unlit.getContext('2d');x.globalCompositeOperation='source-atop';x.fillStyle=rgb([0,1,2].map(i=>w.night*[70,76,70][i]+low*[160,120,96][i]+w.day*[214,196,150][i]),.74);x.fillRect(0,0,999,999)}
  this.boatShade=.7*w.night+.36*low+.06*w.day
  for(const b of this.boats)b.tinted=null
  this.air=blend(w,5,0);this.dash=blend(w,3,0);this.dip=blend(w,4,0);this.bank=blend(w,2,0);this.ink=blend(w,6,0)
  this.sky=this.c.createLinearGradient(0,0,0,500);[0,.27,.56,.8,.95].forEach((s,i)=>this.sky.addColorStop(s,rgb(blend(w,0,i))))
  this.paintBow(a)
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
  this.grade(now);this.t+=dt
  if(dt)this.live(dt)
  this.draw()
 }
 live(dt){
  const {r,w}=this
  if((this.nextWalker-=dt)<=0){if(this.walkers.length<4)this.walk();this.nextWalker=r.span(7,24)}
  for(const m of this.walkers){if(m.pause&&abs(m.x-m.pause)<1.5&&m.wait>0){m.wait-=dt;m.idle=true;continue}m.idle=false;m.x+=m.dir*m.pace*dt}
  this.walkers=this.walkers.filter(m=>m.x>248&&m.x<628)
  if((this.nextBoat-=dt)<=0){if(this.boats.length<3)this.launch();this.nextBoat=r.span(26,60)}
  for(const b of this.boats){b.u+=dt/b.time;const q=this.place(b);if(!b.trail.length||hypot(q.x-b.trail[0].x,q.y-b.trail[0].y)>13*q.s+1){b.trail.unshift({x:q.x-q.f*92*q.s,y:q.y+5*q.s,s:q.s,f:q.f,t:this.t});b.trail.length=min(b.trail.length,13)}}
  this.boats=this.boats.filter(b=>b.u<1)
  if((this.nextFish-=dt)<=0){const left=r()<.5;this.fish.push({x:left?r.span(52,190):r.span(660,800),y:r.span(800,930),dir:r()<.5?1:-1,t:0,h:r.span(24,44),kind:r.whole(0,1)});this.nextFish=r.span(9,26)}
  for(const f of this.fish)f.t+=dt;this.fish=this.fish.filter(f=>f.t<3.4)
  if((this.nextFlock-=dt)<=0){const dir=r()<.5?1:-1;this.flocks.push({dir,x:dir>0?-40:892,y:r.span(300,385),v:r.span(17,28),n:Array.from({length:r.whole(3,8)},(_,i)=>[i*-13*dir+r.span(-4,4),(i%2?1:-1)*i*3.5+r.span(-3,3),r.span(0,6),r.span(.7,1.1)])});this.nextFlock=r.span(28,80)*(w.night>.7?2:1)}
  for(const f of this.flocks)f.x+=f.dir*f.v*dt;this.flocks=this.flocks.filter(f=>f.x>-200&&f.x<1050)
  for(const o of this.clouds){o.x+=o.v*dt;if(o.x>1000)o.x=-300;if(o.x<-320)o.x=990}
  // Lights are people. Each lamp and pane has its own hour and habits.
  const dark=1-this.clock.daylight
  for(const o of this.windows){if((o.at-=dt)<=0){o.want=dark>o.dusk&&r()>o.bias?1:0;o.at=r.span(5,46)}if(dark<o.dusk)o.want=0;o.on+=(o.want-o.on)*min(1,dt*5)}
  this.away.at-=dt;if(this.away.at<=0){this.away.n=(this.away.n+1)%2;this.away.at=this.away.n?r.span(12,22):r.span(35,80)}
  this.gone=clamp((this.gone||0)+(this.away.n?dt/7:-dt/7))
 }
 // Settle everything that belongs to this minute without playing up to it.
 settle(now=Date.now()){const dark=1-lanternTime(now).daylight;for(const o of this.windows){o.on=o.want=dark>o.dusk&&this.r()>o.bias?1:0;o.at=this.r.span(4,40)}}
 draw(){
  const {c,view,scale:u,top,t,w,p}=this,X=view.width,dark=1-this.clock.daylight
  c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over'
  c.setTransform(u,0,0,u,0,top)
  c.fillStyle=this.sky;c.fillRect(0,-top/u-1,W,520+top/u+1)
  const night=w.night
  if(night>.02){c.fillStyle='#ffdca4';for(const s of this.stars){const fade=1-smooth(150,320,s.y);c.globalAlpha=night*fade*(.45+.55*sin(t/s.n+s.o)**2);c.fillRect(s.x,s.y,s.s,s.s*1.15)}c.globalAlpha=1}
  this.heavens(c)
  // Strokes of high cloud breathe along their own direction.
  const drift=sin(t*.021+this.sweep[2])*16
  c.save();c.beginPath();c.rect(0,0,426,470);c.clip();c.globalAlpha=this.sweep[0]*mix(.62,.5,w.day);c.drawImage(this.strokes,drift-20,drift*.3-6,W+40,482);c.restore()
  c.save();c.beginPath();c.rect(426,0,426,470);c.clip();c.globalAlpha=this.sweep[1]*mix(.62,.5,w.day);c.drawImage(this.strokes,-20-drift,drift*.3-6,W+40,482);c.restore()
  for(const o of this.clouds){const ww=420*o.s,hh=110*o.s;c.globalAlpha=o.a*mix(.34,.72,1-night);c.save();c.translate(o.x,o.y);if(o.flip){c.translate(ww,0);c.scale(-1,1)}c.drawImage(this.masses,0,o.k*110,420,110,0,0,ww,hh);c.restore()}
  c.globalAlpha=1
  // Low mist over the far water, then the far bank with its own few lights.
  shape(c,rgb(this.bank),'M336 503V486L345 478 352 472H384L388 480H403L405 485 420 487 424 491 431 493 440 490 450 488 454 483 470 484 474 473H498L503 468 512 467 530 484V503Z')
  shape(c,rgb(this.bank.map((v,i)=>mix(v,this.air[i],.35)),.8),'M336 503V492L372 490 399 494 431 498 462 494 489 491 530 493V503Z')
  for(const o of this.far){const a=smooth(o.dusk,o.dusk+.12,dark)*(o.bias>.27?.5:1);if(a>.02){c.globalAlpha=a*(.8+.2*sin(t*.9+o.o));c.fillStyle='#ffd27c';c.fillRect(o.q[0]-1.300,o.q[1]-2,2.6,3.8)}}c.globalAlpha=1
  c.strokeStyle=rgb(this.ink,.75);c.lineWidth=1.4;c.lineCap='round'
  for(const f of this.flocks){c.beginPath();for(const [dx,dy,o,s] of f.n){const x=f.x+dx,y=f.y+dy+2*sin(t*.7+o),a=sin(t*(5+s)+o)*3.2*s;c.moveTo(x-5.500*s,y-a);c.quadraticCurveTo(x-2*s,y-2.500*s,x,y);c.quadraticCurveTo(x+2*s,y-2.500*s,x+5.5*s,y-a)}c.stroke()}
  c.drawImage(this.canal,0,498,W,590)
  this.glitter(c)
  const near=[];for(const b of this.boats){const q=this.place(b);if(q.y<518)this.boat(c,b,q);else near.push([b,q])}
  for(const m of this.walkers)this.stroll(c,m,dark)
  c.drawImage(this.town,0,276,W,320)
  for(const o of this.windows)if(o.on>.02){c.globalAlpha=o.on;const q=o.q;poly(c,'#f0992f',...q);poly(c,'#ffc460',mix(q[0],q[2],.28),q[1]+1.5,mix(q[0],q[2],.72),q[3]+1.5,mix(q[6],q[4],.72),q[5]-4,mix(q[6],q[4],.28),q[7]-4)}
  c.globalAlpha=1
  this.water(c,dark)
  near.sort((a,b)=>a[1].y-b[1].y);for(const [b,q] of near)this.boat(c,b,q,dark)
  for(const o of this.lamps)this.hang(c,o,dark)
  for(const f of this.fish)this.leap(c,f)
  this.swallows(c)
 }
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
   c.globalAlpha=a*veil(x,y);const g=c.createRadialGradient(x+8,y+10,14,x+8,y+10,86);g.addColorStop(0,'rgba(250,220,170,.15)');g.addColorStop(1,'rgba(250,220,170,0)');c.fillStyle=g;c.fillRect(x-90,y-90,190,190)
   c.save();c.translate(x-441,y-75);shape(c,'#f6dcae','M462 33Q482 52 477 78 470 108 438 114 418 116 404 103 430 106 447 91 466 72 462 33Z');c.restore();c.globalAlpha=1}
 }
 glitter(c){
  const {orb,t,w}=this;if(!orb)return
  const low=orb.low,power=orb.k*(orb.k===1?mix(.25,1,low):.5*w.night+.15);if(power<.05)return
  c.fillStyle=rgb(orb.color);const x0=mix(orb.x,434,.35)
  for(let i=0;i<26;i++){const k=(i+.5)/26,y=510+k*k*430,n=t*(.5+(i%5)*.13)+i*2.4,ww=(8+k*66)*(.5+.5*sin(n)**2)*mix(.6,1,low);c.globalAlpha=power*(1-k)**.8*(.35+.4*sin(n*1.3)**2);c.beginPath();touch(c,x0+(434-x0)*k*.6+sin(i*7.1)*k*34+3*sin(n),y,ww,1+k*3.4,sin(i)*.8);c.fill()}
  c.globalAlpha=1
 }
 water(c,dark){
  const {t}=this
  for(const d of [0,1]){c.fillStyle=rgb(d?this.dip:this.dash);for(const o of this.ripples){if(+o.d!==d)continue;const k=((t+o.o)%o.n)/o.n,a=sin(PI*k);c.globalAlpha=a*(d?.36:.3)*mix(.6,1,o.z);c.beginPath();touch(c,o.x+(k-.5)*16*o.z,o.y,o.w*mix(.45,1.4,o.z)*(.7+.3*a),mix(.8,2.300,o.z),.5);c.fill()}}
  // Lamplight breaks into strokes. Wider in the middle, loose at the end.
  for(const o of this.lamps){const [x,,wide,a,b]=o.q,on=this.glow(o,dark);if(on<.02)continue
   const n=round(clamp((b-a)/11,5,19));for(let i=0;i<n;i++){const k=(i+.35)/n,v=t*(.8+(i%4)*.21)+i*1.9+o.o,body=sin(PI*min(1,k*1.25+.12))**.7,ww=wide*.5*body*(.68+.4*sin(v)**2)+1.5;c.globalAlpha=on*(k<.55?.95:mix(.95,.2,(k-.55)/.45))*(.78+.22*sin(v*.7));c.fillStyle=i%3===1&&k<.6?'#ffe09a':'#f8bd58';c.beginPath();touch(c,x+sin(v*.6+i)*wide*.07,mix(a,b,k)+sin(v*.4)*1.2,ww,mix(1.3,4.700,min(1,wide/36))*(1-.5*k)*(.75+.35*sin(i*2.3)**2),sin(i*3+t*.2)*.9);c.fill()}}
  for(const o of this.windows)if(o.on>.05&&o.q[1]>425){const x=(o.q[0]+o.q[2])/2,y0=x<426?mix(590,520,x/230):mix(520,590,(x-630)/222);c.fillStyle='#e9a24a';for(let i=0;i<6;i++){const v=t*.8+i*2+x;c.globalAlpha=o.on*.6*(1-i/6)*(.6+.4*sin(v));c.beginPath();touch(c,x+sin(v)*1.2,y0+12+i*15,4.5*(.6+.4*sin(v*1.2)**2)+1,1.5);c.fill()}}
  c.globalAlpha=1
 }
 glow(o,dark){return smooth(o.dusk,o.dusk+.1,dark)*(.94+.06*sin(this.t*2.1+o.o)*sin(this.t*.77+o.o*2))}
 hang(c,o,dark){
  const [x,y,wide]=o.q,s=wide/41,on=this.glow(o,dark),a=(sin(this.t*TAU/o.n+o.o)*.022+sin(this.t*.31+o.o)*.012)*(this.lively?1:0)
  if(on>.02){const r=wide*2.5,g=c.createRadialGradient(x,y+50*s,wide*.2,x,y+50*s,r);g.addColorStop(0,`rgba(255,186,92,${.34*on})`);g.addColorStop(1,'rgba(255,186,92,0)');c.fillStyle=g;c.fillRect(x-r,y+50*s-r,r*2,r*2)}
  c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);c.drawImage(this.unlit,-26,-2,54,156);if(on>.01){c.globalAlpha=on;c.drawImage(this.p.lamp,-26,-2,54,156)}c.restore();c.globalAlpha=1
 }
 stroll(c,m,dark){
  const y=onBridge(m.x),h=m.h,swing=m.idle?0:sin(this.t*m.pace*1.05+m.o),up=m.idle?.4*sin(this.t+m.o):abs(swing)*1.1
  c.save();c.translate(m.x,y-up);c.scale(m.dir,1);c.strokeStyle=rgb(this.ink);c.lineWidth=h*.1;c.lineCap='round';c.beginPath();c.moveTo(-1,-h*.24);c.lineTo(-1+swing*h*.17,up);c.moveTo(1,-h*.24);c.lineTo(1-swing*h*.17,up);c.stroke()
  c.rotate(.05*(m.idle?0:1)+.035*swing);c.drawImage(this.people,m.who*crewCell,4,crewCell,crewCell-18,-h/2,-h,h,h*(crewCell-18)/crewCell)
  const on=m.lamp?smooth(.35,.6,dark):0;if(on>.05){const lx=h*.52,ly=-h*.5+swing;c.globalAlpha=on*.4;c.fillStyle='#ffbf62';c.beginPath();c.arc(lx,ly,6,0,TAU);c.fill();c.globalAlpha=on;c.fillStyle='#ffdc90';c.fillRect(lx-1.5,ly-2.2,3,4.4)}
  c.restore();c.globalAlpha=1
 }
 boat(c,b,q,dark=0){
  if(b.late){const x=b.art.getContext('2d');x.save();x.globalCompositeOperation='destination-over';for(const [who,cx,cy,h] of b.crew)this.sit(x,who,cx,cy,h);x.restore();b.late=false;b.tinted=null}
  if(!b.tinted){const k=b.tinted=b.tint||=fresh(b.art.width,b.art.height),x=k.getContext('2d');x.globalCompositeOperation='source-over';x.clearRect(0,0,k.width,k.height);x.drawImage(b.art,0,0);x.globalCompositeOperation='source-atop';x.fillStyle=rgb(this.ink,this.boatShade);x.fillRect(0,0,999,999)}
  const {t}=this,{x,y,s,f}=q,bob=sin(t*1.1+b.o)*1.6*s,roll=sin(t*.8+b.o)*.014
  // The wake spreads and thins as the water forgets.
  c.fillStyle=rgb(this.dash);b.trail.forEach((v,i)=>{const age=(i+1)/13,open=(3+i*3.4)*v.s;c.globalAlpha=.5*(1-age);c.beginPath();for(const side of [-1,1])touch(c,v.x-v.f*4*i*v.s*.3,v.y+side*open*.62+1.500*sin(t*1.7+i),(9+i*2.200)*v.s,1.5*v.s+.25,side*.8);c.fill()})
  c.globalAlpha=.8;c.beginPath();touch(c,x+f*84*s,y+4*s,20*s,2*s,1);touch(c,x-f*20*s,y+7*s,64*s,1.500*s,-.5);c.fill()
  // Its reflection is painted in broken bands.
  for(let i=0;i<6;i++){const sh=30,sy=176-i*sh-sh,off=sin(t*1.5+i*1.1+b.o)*(1+i)*1.1*s;c.save();c.translate(x+off,y+6*s+i*8.500*s);c.scale(f*s,s);c.globalAlpha=.3*(1-i/6.500);c.scale(1,-1);c.drawImage(b.tinted,0,sy,500,sh,-125,-8,250,8);c.restore()}
  c.globalAlpha=1;c.save();c.translate(x,y+bob);c.scale(f*s,s);c.rotate(roll);c.drawImage(b.tinted,-125,-88,250,100)
  const on=smooth(.3,.5,dark);if(on>.02){const lx=b.lamp[0]-125,ly=b.lamp[1]-88,g=c.createRadialGradient(lx,ly,2,lx,ly,42);g.addColorStop(0,`rgba(255,196,104,${.6*on})`);g.addColorStop(1,'rgba(255,196,104,0)');c.fillStyle=g;c.fillRect(lx-42,ly-42,84,84);c.globalAlpha=on;shape(c,'#f4ad48',`M${lx-5} ${ly-7}H${lx+5}L${lx+7} ${ly-4}V${ly+5}L${lx+5} ${ly+8}H${lx-5}L${lx-7} ${ly+5}V${ly-4}Z`);c.fillStyle='#ffe09a';c.fillRect(lx-3,ly-4,6,9)}
  c.restore()
  if(on>.02&&s>.3){const lx=x+f*(b.lamp[0]-125)*s;c.fillStyle='#f2b551';for(let i=0;i<7;i++){const v=t*1.1+i*2.2;c.globalAlpha=on*(1-i/7)*.85;c.beginPath();touch(c,lx+sin(v)*2*s,y+(14+i*13)*s,(9-i*.6)*s*(.6+.4*sin(v*1.3)**2),2*s);c.fill()}}
  c.globalAlpha=1
 }
 leap(c,f){
  const k=f.t/1.05,ring=(x,from)=>{const v=(f.t-from)/2;if(v<0||v>1)return;c.globalAlpha=.75*(1-v)**1.5;c.strokeStyle=rgb(this.dash);c.lineWidth=2.200*(1-v)+.4;c.beginPath();c.ellipse(x,f.y,5+34*v,1.6+8*v,0,0,TAU);c.stroke();c.globalAlpha=1}
  ring(f.x-f.dir*24,0);ring(f.x+f.dir*24,1)
  if(k<1){const x=f.x+f.dir*mix(-24,24,k),y=f.y-f.h*4*k*(1-k),a=Math.atan2(-f.h*4*(1-2*k),48*f.dir),kick=sin(f.t*22)*2.5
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
