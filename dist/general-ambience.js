// General ambience only: board-space canvas paint and bounded cosmetic pad displacement.
// No game-state mutation, RNG, actions, DOM overlays, timers or input targets.
// Imported transitively by the wildlife worker: all images load lazily in paint().
const {PI,sin,cos,hypot,atan2,min,max,exp,abs,floor}=Math,TAU=2*PI;
const clamp=(v,a=0,b=1)=>max(a,min(b,v)),smooth=v=>(v=clamp(v),v*v*(3-2*v));
const frac=v=>v-floor(v),mix=(a,b,k)=>a+(b-a)*k;
const KINDS={mechanarch:'circuit',wintermere:'rime',matriarch:'bloom',kingbriar:'bramble'};
const props=['mushrooms','root-daisy','violets','amber-leaf','green-leaf','frost-sheet','winter-eddy','bloom-wisp','briar-wisp','curling-vine'];
let assets=null,terrain=new Map(),lastFrame=null,lastPulse=null,sources=new Map(),pulses=[],trails=[],fadedSources=new Map();
let decorCache=new Map(),decorAt=-Infinity,decorPads=null,boundsCache=null,boundsPads=null;const glowStamps=new Map(),flakeStamps=new Map();
// Only the three actual pond koi and the existing perched butterfly may react.
// State is presentation-only, bounded and cleared with the board's ambience.
const wildlife=new Map(),wildlifeIds=new Set(['fish:0','fish:1','fish:2','butterfly']);
const shockLife=.72,shockCooldown=2.6,shockCap=2,shockBand=7;
let sparkStamp=null;
const hash=s=>{let h=2166136261;for(const c of String(s)){h=Math.imul(h^c.charCodeAt(0),16777619)}return (h>>>0)/4294967296};
const key=p=>p.key??p.x+':'+p.y;
const worldDist=(x,y,g)=>hypot(x-g.x,(y-g.y)/.77);
function clean(generals){return (Array.isArray(generals)?generals:[]).filter(g=>KINDS[g.characterId]&&Number.isFinite(g.x)&&Number.isFinite(g.y)&&(g.opacity??1)>.001).slice(0,4).map(g=>({...g,id:g.id??g.characterId,kind:KINDS[g.characterId],a:clamp(g.opacity??1)}));}
function getAssets(){if(!assets&&typeof Image==='function'){assets={};for(const p of props){const img=new Image();img.src=new URL('./lagoon/general-ambient/'+p+'.webp',import.meta.url).href;assets[p]=img;}}return assets||{}}
const available=p=>!p.rock&&!p.occupied&&!p.busy&&!p.base&&!p.color&&!p.signal;
const strength=(d,r=161)=>1-smooth((d-32)/(r-32));
const safeTime=t=>Number.isFinite(t)?max(0,t):0;
export function resetGeneralAmbience(){terrain.clear();sources.clear();fadedSources.clear();wildlife.clear();pulses.length=trails.length=0;lastPulse=lastFrame=null;decorCache.clear();decorAt=-Infinity;decorPads=boundsPads=null;boundsCache=null;}
// Real water pulses are emitted from their position at release, not teleported
// with a moving General. Their exact radial front drives the leaf displacement.
const pulseLife=2.48,pulseBase=17,pulseSpeed=59,emitEvery=1.38;
function pulsesAt(t,generals){
 t=safeTime(t);
 if(lastPulse!==null&&t<lastPulse){resetGeneralAmbience();}
 if(lastPulse===t)return pulses;
 const prev=lastPulse;lastPulse=t;
 const circuit=clean(generals).filter(g=>g.kind==='circuit'),seen=new Set();
 for(const g of circuit){seen.add(g.id);let old=sources.get(g.id);
  if(!old){
   const phase=.46+hash(g.id)*.32;
   pulses.push({x:g.x,y:g.y,start:t-phase,a:g.a,seed:hash(g.id)});
   pulses.push({x:g.x,y:g.y,start:t-phase-emitEvery,a:g.a*.68,seed:hash(g.id)+.3});
   old={x:g.x,y:g.y,next:t+emitEvery-phase};sources.set(g.id,old);
  }
  if(old.next<=t){
   // A resumed hidden tab cannot produce a backlog. A valid pulse is emitted
   // at its last known center, interpolated along the real rendered movement.
   if(t-old.next>pulseLife)old.next=t;
   let n=0;while(old.next<=t&&n++<2){
    const k=prev===null||t<=prev?1:clamp((old.next-prev)/(t-prev));
    pulses.push({x:mix(old.x,g.x,k),y:mix(old.y,g.y,k),start:old.next,a:g.a,seed:hash(g.id)+old.next*.19});old.next+=emitEvery;
   }
  }
  old.x=g.x;old.y=g.y;
 }
 for(const k of sources.keys())if(!seen.has(k))sources.delete(k);
 pulses=pulses.filter(p=>t-p.start>=0&&t-p.start<pulseLife).slice(-12);return pulses;
}
function wave(p,t,d){const age=t-p.start,r=pulseBase+age*pulseSpeed;if(age<0||age>=pulseLife||d<19||d>177)return 0;
 const q=(d-r)/13.5;
 return p.a*exp(-q*q*.68)*sin(q*1.75)*(.95-.58*age/pulseLife)*smooth(age*3);}
// Contact uses the painted front, not the signed pad-heave zero crossing.
// Centre, radius, decay and visible arc sectors are shared with circuitWater.
const pulseOpacity=(p,age)=>p.a*smooth(age*4)*(1-smooth((age-1.15)/(pulseLife-1.15)));
const circuitStart=(p,age,i)=>p.seed*TAU+i*TAU/3+.18*sin(age*2+p.seed+i);
const circuitLength=(p,i)=>1.56+.20*sin(i*3+p.seed);
const wrap=a=>(a%TAU+TAU)%TAU;
function shownArc(p,age,angle){
 for(let i=0;i<3;i++){const a=wrap(angle-circuitStart(p,age,i)+.15);
  if(a<=circuitLength(p,i)+.30)return true;
 }return false;
}
function wildlifeContact(previous,x,y,t,waves){
 if(!previous||t<=previous.t||t-previous.t>.14)return null;
 for(const p of waves){
  const age=t-p.start,oldAge=previous.t-p.start,a=pulseOpacity(p,age);
  if(age<.04||age>=pulseLife||a<.19||oldAge<0)continue;
  const X=p.x,Y=p.y+5,dx=x-X,dy=y-Y,d=hypot(dx,dy/.77);
  if(d<20||d>174)continue;
  const q=d-pulseBase-age*pulseSpeed;
  const before=hypot(previous.x-X,(previous.y-Y)/.77)-pulseBase-oldAge*pulseSpeed;
  // Enter a narrow body-contact band, or cross it between real consecutive
  // samples. Being near a General or continuously inside a band never fires.
  if(abs(before)<=shockBand||abs(q)>shockBand&&before*q>0)continue;
  const k=clamp((before-Math.sign(before)*shockBand)/(before-q));
  const hitAge=mix(oldAge,age,k),hitX=mix(previous.x,x,k),hitY=mix(previous.y,y,k);
  if(!shownArc(p,hitAge,atan2((hitY-Y)/.77,hitX-X)))continue;
  const orientation=atan2(hitY-Y,hitX-X),radius=pulseBase+hitAge*pulseSpeed;
  return {x:X,y:Y,orientation,at:mix(previous.t,t,k),radius,distance:hypot(hitX-X,(hitY-Y)/.77),age:hitAge,intensity:clamp(a,.40,1)};
 }
 return null;
}
// Consume the same real wildlife pose which will be drawn this frame. A brief
// startled swim/flutter returns smoothly to its original cruise; no extra
// creatures, game state, changes to hits/statuses or arbitrary spark timers.
// No work for old/reduced-motion clients: the pond caller never invokes this.
export function mechanarchWildlifeReaction(id,x,y,t,generals,eligible=true){
 if(!wildlifeIds.has(id)||!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(t))return null;
 const waves=pulsesAt(t,generals);let s=wildlife.get(id),previous=s?.point;
 if(!s||previous&& (t<previous.t||t-previous.t>.18)){s={point:null,until:-Infinity,shock:null};wildlife.set(id,s);previous=null;}
 if(s.shock&&t-s.shock.at>=shockLife)s.shock=null;
 if(!s.shock&&eligible&&t>=s.until&&waves.length){
  let count=0;for(const v of wildlife.values())if(v.shock&&t-v.shock.at<shockLife)count++;
  if(count<shockCap){const contact=wildlifeContact(previous,x,y,t,waves);
   if(contact){s.shock=contact;s.until=t+shockCooldown;}
  }
 }
 s.point={x,y,t};
 if(!s.shock){s.response=null;return null;}
 const h=s.shock,u=clamp((t-h.at)/shockLife),e=sin(PI*u),dart=e*(1+.17*sin(u*TAU*2));
 const extent=(id==='butterfly'?14:11)*h.intensity;
 const dx=cos(h.orientation)*extent*dart,dy=sin(h.orientation)*extent*dart-(id==='butterfly'?9:3)*e;
 const response={dx,dy,yaw:.32*sin(u*TAU)*e,beat:.20*e,spark:(1-smooth(u))*h.intensity,
  flight:id==='butterfly'?e:0,age:t-h.at,contact:h};
 s.response=response;return response;
}
export function mechanarchWildlifeSnapshot(){
 return [...wildlife].map(([id,s])=>({id,point:{...s.point},until:s.until,shock:s.shock?{...s.shock}:null,
  rendered:s.response?{x:s.point.x+s.response.dx,y:s.point.y+s.response.dy,dx:s.response.dx,dy:s.response.dy,
   yaw:s.response.yaw,spark:s.response.spark,age:s.response.age}:s.point?{x:s.point.x,y:s.point.y,dx:0,dy:0,spark:0}:null}));
}
export function mechanarchDisplacement(x,y,t,generals){
 if(!Number.isFinite(x)||!Number.isFinite(y))return null;
 let dx=0,dy=0,tilt=0;
 for(const p of pulsesAt(t,generals)){const vx=x-p.x,vy=y-p.y,d=hypot(vx,vy/.77),w=wave(p,t,d);if(abs(w)<.001||d<1)continue;
  dx+=w*1.2*vx/d;dy+=w*1.94;tilt+=w*.019*vx/d;
 }
 return abs(dx)+abs(dy)+abs(tilt)<.002?null:{dx:clamp(dx,-1.45,1.45),dy:clamp(dy,-2.2,2.2),tilt:clamp(tilt,-.022,.022)};
}
function targetFor(p,gens,kind){let a=0;for(const g of gens)if(g.kind===kind)a=max(a,g.a*strength(worldDist(p.x,p.y,g),kind==='rime'?176:161));return a;}
function chooseDecor(pads,gens){const result=new Map();
 for(const g of gens.filter(g=>g.kind==='bloom'||g.kind==='bramble')){
  const ordered=pads.filter(p=>available(p)&&worldDist(p.x,p.y,g)>36&&worldDist(p.x,p.y,g)<156)
   .map(p=>({p,d:worldDist(p.x,p.y,g),rank:worldDist(p.x,p.y,g)+hash(key(p)+g.id)*30}))
   .sort((a,b)=>a.rank-b.rank).slice(0,4);
  ordered.forEach(({p,d},i)=>{const k=key(p)+':'+g.kind,v={a:g.a*strength(d,171),origin:{x:g.x,y:g.y},type:g.kind==='bloom'?(i%2===0?'mushrooms':'violets'):'root-daisy'};
   if(!result.has(k)||result.get(k).a<v.a)result.set(k,v);});
 }return result;
}
function updateFrame(t,gens,pads){
 t=safeTime(t);if(lastFrame!==null&&t<lastFrame)resetGeneralAmbience();
 if(lastFrame===t)return;
 const first=lastFrame===null,dt=first?0:min(.12,t-lastFrame);lastFrame=t;
 if(decorPads!==pads||t-decorAt>=.12){decorCache=chooseDecor(pads,gens);decorPads=pads;decorAt=t;}
 const all=decorCache,keys=new Set(),current=new Set();
 for(const g of gens){current.add(g.id);const old=fadedSources.get(g.id);
  if(old&&hypot(old.x-g.x,old.y-g.y)>15&&t-old.stamp>.18){
   trails.push({...old,start:t});fadedSources.set(g.id,{...g,stamp:t});
  }else if(!old)fadedSources.set(g.id,{...g,stamp:t});
 }
 for(const id of fadedSources.keys())if(!current.has(id))fadedSources.delete(id);
 trails=trails.filter(v=>t-v.start<.95).slice(-8);
 for(const p of pads){const k=key(p);keys.add(k);let v=terrain.get(k)||{rime:0,bloom:0,bramble:0,circuit:0};
  for(const f of ['rime','circuit','bloom','bramble']){
   const decoration=all.get(k+':'+f);
   const a=available(p)?f==='rime'||f==='circuit'?targetFor(p,gens,f):decoration?.a||0:0;
   v[f]=first?a:mix(v[f],a,1-exp(-dt*(a>v[f]?3.0:2.0)));
   if(decoration&&(!v[f+'Type']||v[f]<.035))v[f+'Type']=decoration.type;
   if(decoration)v[f+'Origin']=decoration.origin;
   if(v[f]<.002){v[f]=0;delete v[f+'Type'];delete v[f+'Origin'];}
  }terrain.set(k,v);
 }
 for(const k of terrain.keys())if(!keys.has(k))terrain.delete(k);
}
function glow(c,x,y,r,color,a){
 if(a<=.006||r<=0)return;
 // Cache each soft glowing mote on a tiny detached canvas once. Hot frames use
 // one composited stamp instead of four paths and all the repeated fills.
 let stamp=glowStamps.get(color);
 if(!stamp&&typeof document!=='undefined'){
  stamp=document.createElement('canvas');stamp.width=stamp.height=32;const cx=stamp.getContext('2d');
  if(cx){const g=cx.createRadialGradient(15,14,0,16,16,16);g.addColorStop(0,'#ffffff');g.addColorStop(.25,color);g.addColorStop(.55,color+'52');g.addColorStop(1,color+'00');cx.fillStyle=g;cx.fillRect(0,0,32,32);glowStamps.set(color,stamp);}
 }
 if(stamp){c.globalAlpha=a;c.drawImage(stamp,x-r*2.4,y-r*2.4,r*4.8,r*4.8);return;}
 c.globalAlpha=a;c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
}
function arcPath(c,x,y,r,start,len,seed,t,twist=1){
 c.beginPath();const steps=max(5,Math.ceil(len*7));
 for(let j=0;j<=steps;j++){const a=start+j/steps*len,rr=r+twist*sin(a*4.7+seed*5+t*1.45)*(2.1+sin(a*2.5+seed)*1.4);
  const px=x+cos(a)*rr,py=y+sin(a)*rr*.77;
  if(j===0)c.moveTo(px,py);else c.lineTo(px,py);
 }
}
function strokeGlow(c,color,outer,inner,a,wide=5){
 c.lineCap='round';c.lineJoin='round';
 c.globalAlpha=a*.17;c.strokeStyle=outer;c.lineWidth=wide;c.stroke();
 c.globalAlpha=a*.48;c.strokeStyle=color;c.lineWidth=wide*.46;c.stroke();
 c.globalAlpha=a*.82;c.strokeStyle=inner;c.lineWidth=max(.65,wide*.17);c.stroke();
}
function circuitWater(c,t,generals){
 for(const p of pulsesAt(t,generals)){
  const age=t-p.start,r=pulseBase+age*pulseSpeed,a=pulseOpacity(p,age);
  if(a<.025)continue;
  // Slightly more legible, longer cyan strokes; same number of paths, same
  // emitted centres, lifetime, speed and physical pad displacement.
  for(let i=0;i<3;i++){const start=circuitStart(p,age,i);
   arcPath(c,p.x,p.y+5,r,start,circuitLength(p,i),p.seed+i,t,1.35);
   strokeGlow(c,'#40faff','#00b9ed','#f2fffd',a,10.4);
   if(age>.23&&i!==1){arcPath(c,p.x,p.y+5,max(8,r-7),start+.17,.88,p.seed+i,t,1.1);strokeGlow(c,'#66fff1','#0ab8db','#d8fffc',a*.57,5.9);}
   // Small bright discontinuities read as electric ripples in water, never a gear.
   const an=start+.61,px=p.x+cos(an)*r,py=p.y+5+sin(an)*r*.77;
   if(i!==1)glow(c,px,py,2.2,'#a5fff9',a*.9);
  }
 }
}
function sparkPaths(c){
 c.beginPath();
 // Small, playful hand-drawn lightning accents around the swimmer, never
 // a gear, explosion or dark damage overlay; leave its body completely clear.
 c.moveTo(-22,-13);c.lineTo(-26,-20);c.lineTo(-18,-19);c.lineTo(-20,-27);
 c.moveTo(19,-12);c.lineTo(26,-16);c.lineTo(21,-21);c.lineTo(28,-25);
 c.moveTo(16,13);c.lineTo(23,17);c.lineTo(18,22);c.lineTo(26,26);
 strokeGlow(c,'#8bfcff','#16b0e2','#fffbd6',1,4.8);
 c.fillStyle='#fff4ab';c.globalAlpha=.96;c.beginPath();
 c.moveTo(-25,8);c.lineTo(-23,11);c.lineTo(-20,12);c.lineTo(-23,13);c.lineTo(-25,16);c.lineTo(-26,13);c.lineTo(-29,12);c.lineTo(-26,11);c.closePath();c.fill();
}
export function paintWildlifeSpark(c,x,y,size,reaction){
 if(!c||!reaction||reaction.spark<.035)return;
 if(!sparkStamp&&typeof document!=='undefined'){
  const stamp=document.createElement('canvas');stamp.width=stamp.height=72;const ctx=stamp.getContext('2d');
  if(ctx){ctx.translate(36,36);sparkPaths(ctx);sparkStamp=stamp;}
 }
 c.save();
 try{
  c.translate(x,y);c.rotate(reaction.yaw*.6);const s=size*1.22*(1+.08*sin(reaction.age*21));c.scale(s,s);
  if(sparkStamp){c.globalAlpha=clamp(reaction.spark*1.09);c.drawImage(sparkStamp,-36,-36,72,72);}
  else { // Node/mock path for focused tests; modern clients use one stamp.
   c.globalAlpha=reaction.spark;sparkPaths(c);
  }
 }finally{c.restore();}
}
function drawProp(c,im,x,y,w,h,angle,alpha){if(!im?.complete||!im.naturalWidth||alpha<.013)return;
 c.save();c.translate(x,y);c.rotate(angle);c.globalAlpha=clamp(alpha);c.drawImage(im,-w/2,-h/2,w,h);c.restore();}
function winterWater(c,t,g,im,fade=1){
 // Frozen eddy, paint traces and translucent ice plates are one alpha texture.
 // Only a gentle asymmetric rocking/scaling movement is recalculated per frame;
 // snow still drifts separately across the board. Old eddies melt where emitted.
 const seed=hash(g.id)*TAU,breathe=1+.026*sin(t*.81+seed);
 drawProp(c,im,g.x+2.8*sin(t*.57+seed),g.y+8+2.3*cos(t*.68+seed),342*breathe,267*breathe,.23*sin(seed)+.075*sin(t*.61+seed),g.a*fade*(.91+.08*sin(t*.92+seed)));
}
function floraWater(c,t,g,im,fade=1){
 const seed=hash(g.id)*TAU,bloom=g.kind==='bloom',breathe=1+.032*sin(t*.88+seed);
 // Wisps are baked translucent illustration, not an extra surface/status ring.
 // The old trail gently vanishes at its prior board position.
 drawProp(c,im[bloom?'bloom-wisp':'briar-wisp'],g.x+3.4*sin(t*.62+seed),g.y+7+2.6*cos(t*.71+seed),310*breathe,242*breathe,.24*cos(seed)+.11*sin(t*.65+seed),g.a*fade*(bloom?.92:.75));
}
function rootWater(c,p,v,t,im){
 const o=v.brambleOrigin;if(!o||v.bramble<.03||!available(p))return;
 const dx=p.x-o.x,dy=p.y-o.y,d=hypot(dx,dy);if(d<18||d>165)return;
 const seed=hash(key(p)),a=v.bramble;
 // One painted curling stem in place of three dynamically stroked thin lines.
 // Its inner end points back toward the General, with the new plot following
 // the real neighboring leaf; actual pads cover the underwater part.
 const center=.66+.015*sin(t*.85+seed*TAU);
 drawProp(c,im,mix(o.x,p.x,center),mix(o.y,p.y,center)+6,d*.96+12,36+min(13,d*.085),atan2(dy,dx)+.035*sin(t*1.1+seed*TAU),clamp(a*1.32));
}
function frostPad(c,p,a,t,im){
 if(!im?.complete||!im.naturalWidth||a<.02)return;
 const i=p.index;if(!Number.isInteger(i)||i<0||i>=49)return;
 c.save();c.translate(p.x+(p.dx||0),p.y+(p.dy||0));c.rotate((p.angle||0)+(p.tilt||0));c.scale(p.s||1,p.sy||1);
 c.globalAlpha=clamp(a*(1.13+.07*sin(t*1.5+hash(key(p))*6)));
 c.drawImage(im,i%7*144,floor(i/7)*124,144,124,-39,-34,78,68);c.restore();
}
function electronicPad(c,p,t,generals){
 // Same moving pulse front as pad motion. A current peaks where the physical
 // wave passes, even at the zero crossing of its signed displacement.
 let charge=0;for(const w of pulsesAt(t,generals)){const age=t-w.start,d=worldDist(p.x,p.y,w),r=pulseBase+age*pulseSpeed;if(d<24||d>177)continue;charge=max(charge,w.a*exp(-(((d-r)/15)**2))*(.96-.36*age/pulseLife));}
 const a=clamp(charge)*.95;if(a<.10)return;
 const h=hash(key(p)),s=h>.5?1:-1;
 c.save();c.translate(p.x+(p.dx||0),p.y+(p.dy||0));c.rotate((p.angle||0)+(p.tilt||0));
 c.beginPath();c.moveTo(s*29,-10);c.lineTo(s*18,-6);c.lineTo(s*14,3);c.lineTo(s*5,1);c.lineTo(s*0,11);
 c.moveTo(s*14,3);c.lineTo(s*22,10);c.lineTo(s*26,13);c.moveTo(s*18,-6);c.lineTo(s*10,-11);
 strokeGlow(c,'#ffdb62','#dc8c1c','#fff5bf',a,4.8);glow(c,s*29,-10,2.4,'#ffd769',a);glow(c,s*26,13,1.5,'#fff19a',a*.72);
 c.restore();
}
function localProps(c,p,v,t,im){
 const phase=hash(key(p))*TAU,px=p.x+(p.dx||0),py=p.y+(p.dy||0);
 if(v.bloom>.025){const mushroom=(v.bloomType||'mushrooms')==='mushrooms',s=smooth(v.bloom),scale=.70+.30*s,w=(mushroom?39:29)*scale,h=w*(mushroom?.96:.87);
  const x=px+20*cos(phase),y=py+11*sin(phase)-h*.38;
  drawProp(c,im[mushroom?'mushrooms':'violets'],x,y,w,h,.045*sin(t*1.55+phase),clamp(v.bloom*(1.22+.08*sin(t*.8+phase))));
  if(mushroom&&s>.42)glow(c,x+2,y-h*.13,1.7,'#ed88ff',s*.59);
 }
 if(v.bramble>.025){const s=smooth(v.bramble),scale=.70+.30*s,org=v.brambleOrigin;
  const dx=org?p.x-org.x:cos(phase),dy=org?p.y-org.y:sin(phase),d=max(1,hypot(dx,dy));
  const x=px+dx/d*20,y=py+dy/d*11-9*scale,w=45*scale,h=45*scale;
  drawProp(c,im['root-daisy'],x,y,w,h,atan2(dy,dx)*.31+.065*sin(t*1.45+phase),clamp(v.bramble*1.25));
 }
}
function frostAir(c,t,gens,pads){
 const frosts=gens.filter(g=>g.kind==='rime');if(!frosts.length||!pads.length)return;
 if(boundsPads!==pads||!boundsCache){boundsPads=pads;let x1=Infinity,x2=-Infinity,y1=Infinity,y2=-Infinity;for(const p of pads){x1=min(x1,p.x);x2=max(x2,p.x);y1=min(y1,p.y);y2=max(y2,p.y);}boundsCache=[x1-30,x2+30,y1-28,y2+28];}
 const [loX,hiX,loY,hiY]=boundsCache,total=min(27,15+6*frosts.length),overall=max(...frosts.map(g=>g.a));
 const flake=(x,y,r,a,phase)=>{if(a<.03)return;
  const detailed=r>2.65?'branch':'simple';let stamp=flakeStamps.get(detailed);
  if(!stamp&&typeof document!=='undefined'){
   stamp=document.createElement('canvas');stamp.width=stamp.height=32;const ctx=stamp.getContext('2d');
   if(ctx){ctx.translate(16,16);ctx.globalAlpha=.26;ctx.fillStyle='#b8ecff';ctx.beginPath();ctx.arc(0,0,15,0,TAU);ctx.fill();ctx.globalAlpha=1;ctx.strokeStyle='#f4fdff';ctx.lineWidth=3.1;ctx.lineCap='round';ctx.beginPath();
    for(let k=0;k<3;k++){const u=k*PI/3;ctx.moveTo(cos(u)*-11,sin(u)*-11);ctx.lineTo(cos(u)*11,sin(u)*11);}
    if(detailed==='branch')for(let k=0;k<6;k++){const u=k*PI/3,m=6.2;ctx.moveTo(cos(u)*m,sin(u)*m);ctx.lineTo(cos(u)*11-cos(u+.62)*4.5,sin(u)*11-sin(u+.62)*4.5);ctx.moveTo(cos(u)*m,sin(u)*m);ctx.lineTo(cos(u)*11-cos(u-.62)*4.5,sin(u)*11-sin(u-.62)*4.5);}
    ctx.stroke();flakeStamps.set(detailed,stamp);}
  }
  c.save();c.translate(x,y);c.rotate(t*.16+phase);c.globalAlpha=a;
  if(stamp)c.drawImage(stamp,-r*1.45,-r*1.45,r*2.9,r*2.9);
  else {c.strokeStyle='#f4fdff';c.lineWidth=.95;c.beginPath();for(let k=0;k<3;k++){const u=k*PI/3;c.moveTo(cos(u)*-r,sin(u)*-r);c.lineTo(cos(u)*r,sin(u)*r);}c.stroke();}
  c.restore();};
 for(let i=0;i<total;i++){
  const h=hash('snow:'+i),life=frac(t*(.032+.018*h)+hash('life'+i)),x=loX+(hiX-loX)*frac(hash('x'+i)+t*.013+h*.08)+9*sin(t*.56+i);
  const y=loY+(hiY-loY)*life,r=1.55+1.85*hash('size'+i);let nearby=0;for(const g of frosts)nearby=max(nearby,strength(worldDist(x,y,g),190));
  flake(x,y,r,overall*(.38+.38*nearby)*smooth(life*9)*smooth((1-life)*9),h*TAU);
 }
 // The local Wintermere eddy contains a few much more legible drifting crystals
 // even when the global flurry happens to be away from the general.
 for(const g of frosts)for(let i=0;i<7;i++){const h=hash(g.id+':localflake'+i),u=frac(t*(.115+.04*h)+h),an=i*2.399+hash(g.id)*TAU+t*.22;
  const r=36+u*105,x=g.x+cos(an)*r,y=g.y+sin(an)*r*.74-6;flake(x,y,2.1+1.65*h,g.a*.88*smooth(u*6)*smooth((1-u)*6),h*TAU);}
}
function nearbyAir(c,t,g,im){
 const seed=hash(g.id),bloom=g.kind==='bloom',briar=g.kind==='bramble';if(!bloom&&!briar)return;
 const n=bloom?14:9;
 for(let i=0;i<n;i++){
  const h=hash(g.id+':p'+i),u=frac(t*(.115+.045*h)+hash('phase'+i+seed)),an=seed*TAU+i*2.399+t*(bloom?.39:.24)+u*.54;
  const rr=32+u*(bloom?112:132),x=g.x+cos(an)*rr+sin(u*TAU+i)*7,y=g.y+sin(an)*rr*.72-8-u*9;
  const a=g.a*smooth(u*7)*smooth((1-u)*5);
  if(bloom){const r=1.65+1.35*h;glow(c,x,y,r,i%3===0?'#efa7ff':'#db76fb',a*.91);}
  else {
   const w=(10.5+5.7*h)*(.92+.1*sin(t+i)),name=i%3?'amber-leaf':'green-leaf';
   drawProp(c,im[name],x,y,w,w*.62,an+.65*sin(t*.75+i),a*.98);
  }
 }
}
export function paintGeneralAmbience(c,t,generals,pass,pads=[]){
 if(!c||!['water','surface'].includes(pass)||!Array.isArray(pads))return;
 t=safeTime(t);const gens=clean(generals);
 // Both passes share the same immutable frame selection. No random global state.
 pulsesAt(t,generals);updateFrame(t,gens,pads);
 if(!gens.length&&!pulses.length&&!trails.length&&![...terrain.values()].some(v=>v.rime||v.bloom||v.bramble))return;
 const im=getAssets();c.save();c.lineCap='round';c.lineJoin='round';
 try{
  if(pass==='water'){
   circuitWater(c,t,generals);
   for(const g of gens){if(g.kind==='circuit')continue;
    if(g.kind==='rime')winterWater(c,t,g,im['winter-eddy']);else floraWater(c,t,g,im);
   }
   for(const old of trails)if(old.kind!=='circuit'){
    const fade=(1-(t-old.start)/.95)*.44;
    if(old.kind==='rime')winterWater(c,t,old,im['winter-eddy'],fade);else floraWater(c,t,old,im,fade);
   }
   for(const p of pads){const v=terrain.get(key(p));if(v?.bramble>.025)rootWater(c,p,v,t,im['curling-vine']);}
  }else{
   for(const p of pads){if(!available(p))continue;const v=terrain.get(key(p));if(!v)continue;
    frostPad(c,p,v.rime,t,im['frost-sheet']);if(v.circuit>.03)electronicPad(c,p,t,generals);
    localProps(c,p,v,t,im);
   }
   frostAir(c,t,gens,pads);for(const g of gens)nearbyAir(c,t,g,im);
  }
 } finally {c.restore();}
}
// Debug-friendly pure snapshots of the cosmetic system only; useful for test receipts.
export function generalAmbienceSnapshot(){return {pulses:pulses.map(p=>({...p})),terrain:[...terrain].map(([key,v])=>[key,{rime:v.rime,bloom:v.bloom,bramble:v.bramble,circuit:v.circuit}]),trails:trails.length};}

