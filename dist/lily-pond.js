import * as GeneralFX from './general-ambience.js';
import {gradeLeafAtlas,leafPigmentFilter,standingGenerals,boardPoint,currentGeneralPose,updateGeneralCenters,boundedPadDisplacement,ambienceAvailable} from './pond-visual.js';
// Coordinates are in the board's own space. Movement never changes a cell's
// target, pathfinding, or the simulation's random stream.
const {sin,cos,PI,abs,min,max,hypot,exp,atan2}=Math;
const clamp=x=>max(0,min(1,x)),smooth=x=>(x=clamp(x),x*x*(3-2*x));
const mix=(a,b,u)=>a+(b-a)*u;
const positions=[
 [0,1,36,2,3],[4,5,6,7,8,9],[10,11,12,13,14],[15,24,17,18,9,3],
 [21,22,23,24,25,26,27],[14,6,30,31,1,33],[34,35,36,37,38],
 [39,40,12,8,41,27],[42,43,6,44,45]
];
const red=[16,19,20],blue=[28,29,32];
let pads=[],board,sheet,gradedSheet,bakedSheet,gradeSettled=false,gradeFailed=false,gradeFallback=false,left,right,top,bottom,cx,cy,pondTime=0,previous=0;
let generalRoster=[],generalCenters=[];const generalCache=new Map(),generalTargets=new Map(),generalPoses=new Map();let ambienceError=false,ambienceActive=false;
const resetAmbience=()=>{ambienceActive=false;generalCache.clear();generalPoses.clear();generalCenters=[];try{GeneralFX.resetGeneralAmbience?.()}catch{}};
function disableAmbience(err){if(!ambienceError)console.warn('General ambience disabled for this board:',err);ambienceError=true;resetAmbience();}
function paintAmbience(c,t,pass){
 if(!ambienceActive||ambienceError)return;
 c.save();try{GeneralFX.paintGeneralAmbience?.(c,t,generalCenters,pass,pads)}catch(err){disableAmbience(err)}finally{c.restore()}
}
function padAmbience(p,t){
 if(!ambienceActive||ambienceError)return boundedPadDisplacement(p,null);
 try{return boundedPadDisplacement(p,GeneralFX.mechanarchDisplacement?.(p.x,p.y,t,generalCenters))}catch(err){disableAmbience(err);return boundedPadDisplacement(p,null)}
}
function wildlifeAmbience(id,x,y,t,eligible=true){
 if(!ambienceActive||ambienceError)return null;
 try{return GeneralFX.mechanarchWildlifeReaction?.(id,x,y,t,generalCenters,eligible)||null}catch(err){disableAmbience(err);return null;}
}
function wildlifeSpark(c,x,y,size,reaction){
 if(!reaction||!ambienceActive||ambienceError)return;
 try{GeneralFX.paintWildlifeSpark?.(c,x,y,size,reaction)}catch(err){disableAmbience(err)}
}
// Separate illustrated skins use exactly the original pad placement and index
// variation. The engine, hit shapes, colors, terrain and crystal blockers stay
// untouched. Asset readiness never removes the existing first-paint fallback.
const arenaSkins=new Set(['mushroom-grotto','tool-shed','old-oak']),arenaTextures=new Map();
let arenaSkin='lily-pool',themeTexture=null;
const dryArena=()=>arenaSkin==='tool-shed'||arenaSkin==='old-oak';
const themeReady=()=>!!themeTexture?.naturalWidth&&themeTexture.complete;
function skinSource(p,ground=false){return (!p.rock||ground)&&themeReady()?{img:themeTexture,x:p.index%4*144,y:0}:null;}
// Preserve the original crystal silhouettes while replacing their grassy pond foundation.
// The two masks follow the painted crystal cluster; no terrain or hit geometry changes.
const crystalOutline=p=>red.includes(p.index)?[[32,48],[43,43],[57,53],[55,30],[74,9],[91,29],[89,55],[111,48],[108,66],[94,86],[78,88],[65,89],[51,83],[37,77]]:[[31,42],[45,47],[54,56],[56,30],[78,9],[99,31],[98,55],[113,48],[111,66],[101,79],[91,86],[71,89],[53,83],[40,73]];
const crystalClip=p=>crystalOutline(p).map(([x,y])=>x/144*100+'% '+y/124*100+'%').join(',');
function refreshSkin(){
 if(!board)return;const active=themeReady();
 const defs=board.querySelector('defs');let im=defs?.querySelector('#arena-themed-pond-sheet');
 if(active&&defs){if(!im){im=board.ownerDocument.createElementNS('http://www.w3.org/2000/svg','image');im.id='arena-themed-pond-sheet';im.setAttribute('width','576');im.setAttribute('height','124');defs.append(im);}im.setAttribute('href',themeTexture.src);}
 sprites.clear();
 if(active&&arenaSkin==='mushroom-grotto')for(const p of pads)if(!p.rock)grottoOccupiedSprite(p);
 for(const p of pads){if(p.rock){const art=board.querySelector('[data-wrap="'+p.key+'"] .lily-paver');if(art)art.innerHTML=tileLayers(p);continue;}
  const svg=board.querySelector('[data-wrap="'+p.key+'"] .lily-paver svg');if(svg){svg.setAttribute('viewBox',active?[p.index%4*144,0,144,124].join(' '):[p.index%7*144,Math.floor(p.index/7)*124,144,124].join(' '));svg.querySelector('use')?.setAttribute('href',active?'#arena-themed-pond-sheet':'#pond-sheet');if(active||p.color)svg.removeAttribute('filter');else svg.setAttribute('filter','url(#pond-olive)');}
  p.image=p.color&&sheetReady()?sprite(p):null;
 }
}
function selectArenaSkin(svg){
 const theme=svg.ownerDocument.body?.dataset.relayArena||'lily-pool';
 arenaSkin=arenaSkins.has(theme)?theme:'lily-pool';
 if(!arenaSkins.has(arenaSkin)){themeTexture=null;return;}
 const chosen=arenaSkin;let texture=arenaTextures.get(chosen);
 if(!texture){texture=new Image();arenaTextures.set(chosen,texture);texture.onload=()=>{if(arenaSkin===chosen){themeTexture=texture;refreshSkin();}};texture.src='arena-environments/'+chosen+'-tiles.webp';}
 themeTexture=texture;
 if(themeReady())refreshSkin();
}
const byKey=new Map(),drops=[],footfalls=[];
const fishSparks=[];
let flight=null,nextFlight=0,nextSpray=0;
const sheetReady=()=>sheet?.naturalWidth&&sheet.complete;
const ready=()=>sheetReady()&&gradeSettled;
// A failed request retains the exact old grade and appearance. Use the baked
// immutable image on normal connections, only a one-time conversion as fallback.
function fallbackGrade(){
 if(!gradeFailed||!sheetReady()||gradeFallback)return;
 gradeFallback=true;
 try{
  const graded=document.createElement('canvas');graded.width=sheet.naturalWidth;graded.height=sheet.naturalHeight;
  const ctx=graded.getContext('2d',{willReadFrequently:true});ctx.drawImage(sheet,0,0);
  const data=ctx.getImageData(0,0,graded.width,graded.height);
  if(!gradeLeafAtlas(data.data,graded.width,graded.height)){gradeSettled=true;return}
  ctx.putImageData(data,0,0);
  if(typeof createImageBitmap==='function')createImageBitmap(graded).then(bitmap=>{gradedSheet=bitmap;gradeSettled=true},()=>{gradedSheet=graded;gradeSettled=true});
  else {gradedSheet=graded;gradeSettled=true}
 }catch{gradedSheet=null;gradeSettled=true;}
}


// Map the painted luminance to a new set of leaf pigments. Keep the exact
// silhouette, veins, curled edges and highlights, including white dew.
// Only prepare the sprites being used. No pixel work in the animation loop.
const pigments={
 aqua: ['071840','043884','0089da','00cfff','87faff','ffffff'],
 coral:['410f30','8d1239','dc2146','ff5258','ffaa86','fffdf6'],
 amber:['5a2407','a94304','f17903','ffad04','ffe776','fffef2'],
 violet:['241847','513288','8156bc','ac82d6','d5b4f4','fff6ff'],
 pearl:['213276','487ce1','8accff','cffaff','faffff','ffffff']
};
const colors={},sprites=new Map();
const gray='.25 .625 .125 0 0 ';
export function filters(){
 return leafPigmentFilter()+'<clipPath id="pond-atlas-tile-clip" clipPathUnits="userSpaceOnUse"><rect x="-39" y="-34" width="78" height="68"/></clipPath>'+Object.entries(pigments).map(([name,stops])=>{
  const rgb=stops.map(h=>h.match(/../g).map(v=>parseInt(v,16)));
  colors[name]=Array.from({length:256},(_,i)=>{
   const x=i/255*(rgb.length-1),j=min(rgb.length-2,Math.floor(x));
   return rgb[j].map((v,k)=>mix(v,rgb[j+1][k],x-j))
  });
  const curves=['R','G','B'].map((id,k)=>'<feFunc'+id+' type="table" tableValues="'+rgb.map(c=>(c[k]/255).toFixed(4)).join(' ')+'"/>').join('');
  return '<filter id="pond-'+name+'" color-interpolation-filters="sRGB"><feColorMatrix values="'+gray.repeat(3)+'0 0 0 1 0"/><feComponentTransfer>'+curves+'</feComponentTransfer></filter>'
 }).join('')
}
function sprite(p){
 const key=arenaSkin+':'+(themeReady()?'themed':'pool')+':'+p.index+':'+p.color;
 if(sprites.has(key))return sprites.get(key);
 const img=document.createElement('canvas');img.width=144;img.height=124;
 const c=img.getContext('2d',{willReadFrequently:true}),i=p.index;
 const themed=skinSource(p);c.drawImage(themed?.img||sheet,themed?.x??i%7*144,themed?.y??Math.floor(i/7)*124,144,124,0,0,144,124);
 const src=c.getImageData(0,0,144,124),data=src.data,ramp=colors[p.color];
 for(let j=0;j<data.length;j+=4){
  if(!data[j+3])continue;
  const v=ramp[(data[j]*2+data[j+1]*5+data[j+2])>>3];
  data[j]=v[0];data[j+1]=v[1];data[j+2]=v[2]
 }
 c.putImageData(src,0,0);sprites.set(key,img);return img
}
// A cached occupied-pad grade for the purple arena only; silhouettes stand
// out without recoloring the unit, changing any target highlight or adding
// a false gameplay ring. No pixel edits run inside the animation frame.
function grottoOccupiedSprite(p){
 const base=skinSource(p);if(arenaSkin!=='mushroom-grotto'||!base)return null;
 const key='grotto-occupied:'+base.x;if(sprites.has(key))return sprites.get(key);
 const img=document.createElement('canvas');img.width=144;img.height=124;const c=img.getContext('2d',{willReadFrequently:true});
 c.drawImage(base.img,base.x,base.y,144,124,0,0,144,124);
 const frame=c.getImageData(0,0,144,124),d=frame.data;
 for(let i=0;i<d.length;i+=4){if(!d[i+3])continue;const l=(d[i]*2+d[i+1]*5+d[i+2])>>3;for(let j=0;j<3;j++)d[i+j]=Math.round(.68*(.72*d[i+j]+.28*l));}
 c.putImageData(frame,0,0);sprites.set(key,img);return img;
}
let drag=null,over=null,focus=null;
function applyColor(p){
 if(p.rock)return;
 const key=p.key,base=drag?drag.get(key):p.signal;
 const color=drag&&base&&over===key?'amber':!drag&&focus===key?'pearl':base||'';
 if((p.color||'')===color)return;
 p.color=color;
 p.art??=board.querySelector('[data-wrap="'+key+'"] .lily-paver');
 if(!color){p.image=null;p.art.removeAttribute('filter');if(themeReady())p.art.querySelector('svg')?.removeAttribute('filter');else p.art.querySelector('svg')?.setAttribute('filter','url(#pond-olive)');return}
 p.image=sheetReady()?sprite(p):null;
 p.art.querySelector('svg')?.removeAttribute('filter');
 p.art.setAttribute('filter','url(#pond-'+color+')')
}
export function signals(map){
 for(const p of pads){p.signal=map.get(p.key);applyColor(p)}
}
export function dragColors(map,key){
 const old=over;over=key;
 if(drag!==map){drag=map;pads.forEach(applyColor)}
 else for(const k of [old,key])if(byKey.has(k))applyColor(byKey.get(k))
}
export function focusColor(key){
 const old=focus;focus=key;
 for(const k of [old,key])if(byKey.has(k))applyColor(byKey.get(k))
}

export function layout(svg,cells){
 drag=over=focus=null;
 board=svg;
 if(!sheet){
  // Both images are immutable decoded textures. Do not put a mutable Canvas
  // source through dozens of per-frame lily sprite draws. Do not reveal the
  // canvas until the matching static and live color treatments are ready.
  sheet=new Image();bakedSheet=new Image();
  sheet.onload=()=>{for(const p of pads)if(p.color)p.image=sprite(p);fallbackGrade()};
  bakedSheet.onload=()=>{gradedSheet=bakedSheet;gradeSettled=true};
  bakedSheet.onerror=()=>{gradeFailed=true;fallbackGrade()};
  sheet.src='lagoon/pond-leaves.webp';bakedSheet.src='lagoon/pond-leaves-olive.webp';
 }
 board.classList.remove('pond-live');
 previous=0;pondTime=0;nextSpray=2.6;flight=null;nextFlight=.36;generalRoster=[];generalTargets.clear();resetAmbience();ambienceError=false;
 byKey.clear();drops.length=footfalls.length=fishSparks.length=0;
 pads=cells.sort((a,b)=>a.y-b.y||a.x-b.x);
 const ys=[...new Set(pads.map(p=>p.y))];
 top=ys[0];bottom=ys.at(-1);cy=(top+bottom)/2;
 left=min(...pads.map(p=>p.x));right=max(...pads.map(p=>p.x));cx=(left+right)/2;
 let i=0,j=0;
 for(const [row,y] of ys.entries()){
  const line=pads.filter(p=>p.y===y);
  const choices=positions[row+Math.floor((9-ys.length)/2)]||positions[4];
  line.forEach((p,k)=>{
   const index=choices[k%choices.length];
   p.index=p.rock?(y<cy?red[i++%3]:blue[j++%3]):index;
   const n=p.index,pick=p.seed;
   // Keep a sliver of open water even on the widest curled leaves.
   p.s=p.rock?1.025:([4,12,15,30,39].includes(n) ? .997 : 1.055)+.027*pick;
   p.sy=p.rock?p.s:1.078+.025*pick+([6,25].includes(n) ? .064 : 0);
   p.angle=p.rock?0:(pick-.5)*.095;
   p.phase=6.28*pick+n*.77;p.mass=0;p.dx=0;p.dy=0;p.tilt=0;
   p.motion=[];p.occupied=false;p.busy=false;
   byKey.set(p.key,p)
  })
 }
 for(const p of pads)p.neighbors=pads.filter(q=>p!==q&&!q.rock&&hypot(p.x-q.x,p.y-q.y)<85);
 selectArenaSkin(svg);
}
function tileLayers(p){
 const themed=skinSource(p,true),x=themed?.x??p.index%7*144,y=themed?.y??Math.floor(p.index/7)*124;
 const base='<g clip-path="url(#pond-atlas-tile-clip)"><svg x="-39" y="-34" width="78" height="68" viewBox="'+[x,y,144,124].join(' ')+'" overflow="hidden" preserveAspectRatio="none"'+(p.rock||themed?'':' filter="url(#pond-olive)"')+'><use href="'+(themed?'#arena-themed-pond-sheet':'#pond-sheet')+'"/></svg></g>';
 const stone=p.rock&&themed?'<g class="arena-crystal-grounded"><ellipse cy="10" rx="25" ry="13" fill="#160e18" opacity=".52"/><svg x="-39" y="-34" width="78" height="68" viewBox="'+[p.index%7*144,Math.floor(p.index/7)*124,144,124].join(' ')+'" overflow="hidden" preserveAspectRatio="none" style="clip-path:polygon('+crystalClip(p)+')"><use href="#pond-sheet"/></svg></g>':'';
 return '<ellipse cy="6" rx="34" ry="27" fill="#003042" opacity=".44"/>'+base+stone;
}
export function tile(key){
 const p=byKey.get(key);
 return '<g class="lily-paver" pointer-events="none" aria-hidden="true" transform="translate('+p.x+' '+p.y+') rotate('+p.angle*57.296+') scale('+p.s+' '+p.sy+')">'+tileLayers(p)+'</g>';
}
export function occupy(units,others){
 const blocked=new Set(others);generalRoster=standingGenerals(units);
 generalTargets.clear();
 const ids=new Set(generalRoster.map(g=>g.id));
 for(const [key,u] of units)if(ids.has(u.id)&&byKey.has(key))generalTargets.set(u.id,byKey.get(key));
 for(const id of generalPoses.keys())if(!ids.has(id))generalPoses.delete(id);
 for(const p of pads){
  const occupied=units.has(p.key);
  if(p.occupied!==occupied||!p.occupancyPainted){p.occupied=occupied;const wrap=board?.querySelector('[data-wrap="'+p.key+'"]');if(wrap){wrap.classList.toggle('piece-resting',occupied);p.occupancyPainted=true;}}
  p.busy=p.rock||p.occupied||p.base||blocked.has(p.key);
  if(!previous)p.mass=+p.occupied;
 }
}
// Called by Crew.syncStage with its already-computed screen matrices and
// opacity. No additional DOM reads or style/layout flushes from this hook.
export function observeGeneralPose(id,boardMatrix,unitMatrix,opacity){
 if(!generalTargets.has(id)||ambienceError)return;
 const point=boardPoint(boardMatrix,unitMatrix);
 if(point)generalPoses.set(id,{point,opacity:Number(opacity),stamp:performance.now()});
}
export function stop(){
 previous=0;resetAmbience();board?.classList.remove('pond-live')
}
export function clear(){
 footfalls.length=drops.length=0;resetAmbience();
 for(const p of pads){p.motion.length=0;p.release=p.land=0}
}
// Invert the walk's CSS ease-in-out so a three-hex stride lands on
// intermediate leaves at the same moment as the feet.
function contact(f){
 if(f===1||f===0)return f;
 let lo=0,hi=1;
 for(let i=0;i<13;i++){
  const t=(lo+hi)/2;
  if(smooth(t)<f)lo=t;else hi=t
 }
 const v=(lo+hi)/2;
 return 3*.42*v*(1-v)**2+3*.58*v*v*(1-v)+v**3
}
export function walk(keys,delay,duration,forced=false){
 const at=performance.now()+delay;
 for(let i=0;i<keys.length;i++){
  const p=byKey.get(keys[i]);if(!p||p.rock)continue;
  const last=i===keys.length-1;
  const other=byKey.get(keys[i-1]||keys[1]);
  const dir=other?Math.sign(other.x-p.x)||.45:1;
  const stamp=at+duration*contact(i/(keys.length-1));
  if(i===0)p.release=stamp;
  if(last)p.land=stamp;
  footfalls.push({p,at:stamp-(i?37:0),dir,weight:i===0?-1.9:last?(forced?5.8:4.6):3.5})
 }
}
export function deploy(key){
 const p=byKey.get(key);if(!p)return;
 p.land=performance.now()+108;p.mass=0;
 footfalls.push({p,at:p.land-32,dir:-.58,weight:5.8})
}
// Carry characters and their heart labels with the actual contact surface.
// Fade the offset out in transit, even on long card moves or a swap.
export function heave(x,y){
 if(!previous)return 0;
 for(const p of pads)if(abs(p.x-x)<31&&abs(p.y-y)<31)
  return p.dy*(1-smooth((hypot(p.x-x,p.y-y)-5)/26));
 return 0
}
function disturb(p,now,weight,dir,spread=true){
 if(!p||p.rock)return;
 p.motion.push({at:now,weight,dir});
 if(spread)for(const q of p.neighbors)q.motion.push({at:now+.13,weight:weight*.17,dir:(q.x-p.x)/76})
}
function spray(p,t,dir,strength){
 drops.push({p,t,x:p.x+dir*27,y:p.y+12,dir,strength})
}
function animatePads(t,now,dt){
 for(let i=footfalls.length-1;i>=0;i--){
  const h=footfalls[i];if(h.at>now)continue;
  footfalls.splice(i,1);
  if(now-h.at>850)continue;
  const a=t-(now-h.at)/1000;
  disturb(h.p,a,h.weight,h.dir);
  if(h.weight>3)spray(h.p,a+.048,h.dir,h.weight/6)
 }
 for(const p of pads){
  if(p.rock)continue;
  const loaded=p.occupied?now>=(p.land||0):now<(p.release||0);
  p.mass+=(+loaded-p.mass)*(1-exp(-dt*13));
  const a=p.phase+t*(1.16+.85*p.seed);
  const wave=sin(p.x*.022+p.y*.014-1.78*t);
  let dy=(1-.36*p.mass)*(1.32*sin(a)+.66*wave+.32*sin(2.57*t-p.phase));
  let tilt=.019*cos(a)+.013*wave;
  for(let n=p.motion.length-1;n>=0;n--){
   const h=p.motion[n],age=t-h.at;
   if(age<0)continue;
   if(age>1.55){p.motion.splice(n,1);continue}
   const q=1.52*h.weight*exp(-4.75*age)*sin(14.2*age);
   dy+=q;tilt+=h.dir*q*.013
  }
  const fx=padAmbience(p,t);
  const settle=dryArena()?.16:1;
  p.dy=max(-4.8,min(7.8,dy+1.38*p.mass+fx.dy))*settle;
  p.dx=(.58*sin(.68*a)+.49*cos(p.y*.023+t*.97)+fx.dx)*settle;
  p.tilt=(tilt*(1-.35*p.mass)+fx.tilt)*settle
 }
}
function arc(c,x,y,w,h,a,b,color,width){
 c.beginPath();c.ellipse(x,y,w,h,0,a,b);c.strokeStyle=color;c.lineWidth=width;c.stroke()
}
function dot(c,x,y,r,paint){
 c.fillStyle=paint;c.beginPath();c.arc(x,y,r,0,2*PI);c.fill()
}
function bob(c,p,t){
 const i=p.index,x=p.x+p.dx,y=p.y+p.dy;
 c.save();c.translate(x,y);c.rotate(p.angle+p.tilt);c.scale(p.s,p.sy);
 c.beginPath();c.ellipse(0,6,33,26,0,0,2*PI);c.fillStyle='#002c4590';c.fill();
 const a=t*1.86+p.phase,u=.5+.5*sin(a),v=.5+.5*cos(a*.71);
 c.globalAlpha=.20+.41*u;
 if(!dryArena()){arc(c,0,4,36+u*3,28+u*3,.32+v,1.96+v,'#8cf9ed',1.12);
 arc(c,0,4,37+v*2,28+v*2,2.46+u,3.41+u,'#b4ffff',.98);}
 c.globalAlpha=1;
 if(p.image)c.drawImage(p.image,-39,-34,78,68);
 else {const themed=skinSource(p,true);c.drawImage(themed?.img||(!p.rock&&gradedSheet?gradedSheet:sheet),themed?.x??i%7*144,themed?.y??Math.floor(i/7)*124,144,124,-39,-34,78,68);
  if(p.rock&&themed){c.save();c.fillStyle='#160e1885';c.beginPath();c.ellipse(0,10,25,13,0,0,2*PI);c.fill();c.beginPath();crystalOutline(p).forEach(([x,y],n)=>{const xx=-39+x/144*78,yy=-34+y/124*68;n?c.lineTo(xx,yy):c.moveTo(xx,yy)});c.closePath();c.clip();c.drawImage(sheet,i%7*144,Math.floor(i/7)*124,144,124,-39,-34,78,68);c.restore();}
 }
 if(!p.rock&&!p.color&&p.mass>.05&&arenaSkin==='mushroom-grotto'){const base=skinSource(p),dark=base&&sprites.get('grotto-occupied:'+base.x);if(dark){c.save();c.globalAlpha=clamp(p.mass);c.drawImage(dark,-39,-34,78,68);c.restore();}}
 // Quiet neutral contact shading only while a real crew rests on this leaf.
 // The existing heart/status/target art is above the pond and untouched.
 if(!p.rock&&!p.color&&p.mass>.05){
  c.save();c.globalAlpha=(arenaSkin==='mushroom-grotto'?.56:.27)*p.mass;c.fillStyle=arenaSkin==='mushroom-grotto'?'#20112f':'#183f26';c.beginPath();c.ellipse(1,arenaSkin==='mushroom-grotto'?4:11,arenaSkin==='mushroom-grotto'?28:17,arenaSkin==='mushroom-grotto'?20:7,0,0,PI*2);c.fill();
  c.globalAlpha=.13*p.mass;arc(c,0,9,23,13,.22,2.82,'#e8e5a2',1.05);c.restore()
 }
 c.restore()
}

// Fish cruise the exposed pockets along the banks and periodically cut
// through a row. The submerged layer is drawn before the floating leaves.
function swimmer(c,t,id,drawFish){
 const phase=[.31,2.95,1.7][id],sign=id===1?1:-1;
 const u=t*[.39,.34,.28][id]+phase;
 const x0=id===2?cx+sin(u)*(right-cx+7):
   (sign>0?right:left)-sign*(20+27*sin(2*u)+134*(.5+.5*cos(u*.83+phase))**5);
 const y0=id===2?cy+(bottom-top)*(.36*sin(.59*u+1.3)) + 12*sin(u*4):
   cy+(.46*(bottom-top))*cos(u);
 const vx=id===2?cos(u)*(right-cx+7):sign*(-54*cos(2*u)+278.05*sin(u*.83+phase)*(.5+.5*cos(u*.83+phase))**4);
 const vy=id===2?(bottom-top)*.2124*cos(.59*u+1.3)+48*cos(u*4):-.46*(bottom-top)*sin(u);
 const reaction=wildlifeAmbience('fish:'+id,x0,y0,t);
 const x=x0+(reaction?.dx||0),y=y0+(reaction?.dy||0);
 const heading=atan2(vy,vx)+(reaction?.yaw||0);
 const depth=.74+.17*sin(u*2.1);
 const size=[.90,.76,.98][id];
 const tx=x-cos(heading)*17*size,ty=y-sin(heading)*17*size;
 c.save();c.translate(tx,ty);c.rotate(heading);
 const pulse=(t*.97+phase)%1;
 c.globalAlpha=.65*sin(pulse*PI);
 arc(c,-pulse*12,0,16+15*pulse,6+9*pulse,-1.24,1.24,'#abfff4',1.25);
 c.restore();
 drawFish(x,y,heading,size,t+phase+(reaction?.beat||0),id===1?1:0,depth);
 // The real swimmer stays beneath the lily. Its tiny electric accents
 // briefly arc at the water surface so a nearby pad does not hide the reaction.
 // Record the actual drawn position; never invent or duplicate a swimmer.
 if(reaction?.spark>.035&&fishSparks.length<2)fishSparks.push({x,y,size,reaction});
 for(const p of pads){
  if(p.rock||t<p.wakeUntil)continue;
  const dx=p.x-x,dy=p.y-y;
  if(abs(dx)>41||abs(dy)>35||dx*dx+dy*dy>1480||dx*vx+dy*vy<0)continue;
  p.wakeUntil=t+1.23;
  disturb(p,t,1.56,-Math.sign(dx),false);
  if(p.busy||t<nextSpray||abs(dx)<12)continue;
  spray(p,t,-Math.sign(dx),1);nextSpray=t+3.4+(p.phase%2)
 }
}
function droplets(c,t){
 for(let i=drops.length-1;i>=0;i--){
  const {p,t:start,x,y,dir,strength:s}=drops[i],a=t-start;
  if(a<0)continue;
  if(a>1.38){drops.splice(i,1);continue}
  c.save();
  for(let j=0;j<2;j++){
   const w=(a-j*.18)/1.15;if(w<0||w>1)continue;
   c.globalAlpha=(1-w)*s;
   arc(c,x,y+2,6+32*Math.sqrt(w),2+14*w,-.3,3.5,'#aaffff',1.5)
  }
  if(a<.24){
   const q=a/.24;
   c.save();c.translate(x,y);c.scale(dir*s,s*4*q*(1-q));
   c.globalAlpha=.79*(1-q*q);c.beginPath();c.moveTo(-9,1);
   c.quadraticCurveTo(-4,-1,-5,-10);c.quadraticCurveTo(1,-2,4,-15);
   c.quadraticCurveTo(5,-4,11,-7);c.quadraticCurveTo(6,-4,9,1);
   c.fillStyle='#7fe5ef';c.fill();c.strokeStyle='#e7ffff';c.lineWidth=1.4;c.stroke();c.restore()
  }
  for(let j=0;j<7;j++){
   const u=(a-.018*j)/(.38+.039*(j%4));if(u<0||u>1)continue;
   const X=x+u*(dir*(5-5*j)+4*sin(j));
   const Y=y+p.dy*u-4*u*(1-u)*(14+11*sin(j*2.1)+9*s)+u*(5*cos(j)-5);
   c.globalAlpha=s*(1-smooth((u-.75)*4));
   const r=1.35+1.25*sin(j+.34)**2;
   dot(c,X,Y,r,'#4fbedacc');dot(c,X-.42,Y-.75,r*.64,'#eaffff')
   if(u>.8){
    const w=(u-.8)*5;
    arc(c,X,Y,1+5*w,.8+w,0,2*PI,'#e4ffff',.9)
   }
  }
  c.restore()
 }
}
function visit(c,t,drawButterfly){
 if(!flight){
  if(t<nextFlight)return;
  const possible=pads.filter(p=>!p.busy&&abs(p.x-cx)>90&&p.y>top+5&&p.y<bottom-5);
  if(!possible.length){nextFlight=t+2;return}
  const p=possible[Math.floor(Math.random()*possible.length)],side=p.x>cx?1:-1;
  const x=side>0?right+49:left-49,y=cy+(p.y<cy?-1:1)*(bottom-cy)*.92;
  flight={p,x,y,side,start:t,leave:t+5.5+Math.random()*3}
 }
 const f=flight,{p,x,y,side}=f,h=t-f.start;
 if(p.busy&&t<f.leave){
  if(h<2.5){f.leave=t-2.5+h}else f.leave=t
 }
 const out=t-f.leave,rest=out<0?smooth((h-1.9)/.6):1-smooth(out/.48);
 const u=out<0?min(1,h/2.5):1-out/2.5;
 if(u<=0&&out>=0){flight=null;nextFlight=t+3+Math.random()*4;return}
 if(h>=2.5&&!f.landed&&out<0){disturb(p,t,.84,side,false);f.landed=true}
 const k=smooth(u),arch=sin(PI*u);
 const X=mix(x,p.x+p.dx+side*9,k)+arch*(20*cos(u*7)+6*sin(t*6));
 const Y=mix(y,p.y+p.dy-6,k)+arch*(38*sin(u*6)+9*cos(t*4));
 const bank=side*(out<0?-.9:.92)+.42*sin(t*2.4)*(1-rest);
 // A resting butterfly can feel the same wave via its lily. Never shock
 // airborne creatures randomly; a little flutter naturally settles back.
 const reaction=wildlifeAmbience('butterfly',X,Y,t,rest>.75&&out<0);
 const bx=X+(reaction?.dx||0),by=Y+(reaction?.dy||0);
 c.save();c.globalAlpha=smooth(u*4);
 c.beginPath();c.ellipse(bx+3,by+6+arch*9,9,3,bank,0,PI*2);c.fillStyle='#112c364f';c.fill();
 const size=.68+.16*arch;
 drawButterfly(t+(reaction?.beat||0),bx,by,size,bank+(reaction?.yaw||0),rest*(1-(reaction?.flight||0)));c.restore();
 wildlifeSpark(c,bx,by,size,reaction)
}
export function paint(c,canvas,now,drawFish,drawButterfly){
 if(!ready()||!pads.length||!board.isConnected)return;
 const m=board.getScreenCTM(),box=canvas.getBoundingClientRect();
 if(!m?.a||!m.d||!box.width||!box.height)return;
 const sx=canvas.width/box.width,sy=canvas.height/box.height;
 const dt=previous?min(.065,(now-previous)/1000):0;
 previous=now;pondTime+=dt;
 const t=pondTime;
 if(!ambienceError&&ambienceAvailable(board.ownerDocument)){
  ambienceActive=true;
  try{generalCenters=updateGeneralCenters(generalRoster,generalCache,m,
   id=>currentGeneralPose(generalPoses.get(id),generalTargets.get(id),now),dt)}catch(err){disableAmbience(err)}
 }else if(ambienceActive)resetAmbience();
 c.save();
 c.setTransform(sx*m.a,sy*m.b,sx*m.c,sy*m.d,sx*(m.e-box.left),sy*(m.f-box.top));
 c.lineCap='round';
 fishSparks.length=0;if(!dryArena())for(let j=0;j<3;j++)swimmer(c,t,j,drawFish);
 animatePads(t,now,dt);
 // Both paint passes share the existing decorative canvas and its RAF.
 // Every SVG hit path, actor, health pill, status badge and marker is above it.
 if(!dryArena())paintAmbience(c,t,'water');
 for(const p of pads)bob(c,p,t);
 paintAmbience(c,t,'surface');
 for(const s of fishSparks)wildlifeSpark(c,s.x,s.y,s.size,s.reaction);
 if(!dryArena())droplets(c,t);if(arenaSkin!=='tool-shed')visit(c,t,drawButterfly);
 c.restore();
 if(!board.classList.contains('pond-live'))board.classList.add('pond-live')
}

