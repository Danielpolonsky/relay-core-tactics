// Presentation-only math shared by the first-paint artwork and pond canvas.
// No engine imports, no game RNG, no changes to board coordinates/hit areas.
export const LEAF_PIGMENT=Object.freeze({
 R:Object.freeze([0,.158,.31,.49,.73,1]),
 G:Object.freeze([0,.183,.35,.55,.75,1]),
 B:Object.freeze([0,.194,.39,.59,.80,1])
});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function pigmentChannel(value,curve){
 const x=clamp(value,0,255)/255*(curve.length-1),i=Math.min(curve.length-2,Math.floor(x));
 return Math.round((curve[i]+(curve[i+1]-curve[i])*(x-i))*255);
}
const tables=Object.fromEntries(Object.entries(LEAF_PIGMENT).map(([k,curve])=>[k,Uint8Array.from({length:256},(_,i)=>pigmentChannel(i,curve))]));
const rocks=new Set([16,19,20,28,29,32]);
export function gradeLeafAtlas(rgba,width,height,{cols=7,cellWidth=144,cellHeight=124}={}){
 if(!rgba||rgba.length!==width*height*4)return false;
 // Only ordinary leaves. Crystal cells and transparent alpha are untouched.
 for(let y=0;y<height;y++){
  const row=Math.floor(y/cellHeight)*cols;
  for(let x=0,i=y*width*4;x<width;x++,i+=4){
   if(!rgba[i+3]||rocks.has(row+Math.floor(x/cellWidth)))continue;
   rgba[i]=tables.R[rgba[i]];rgba[i+1]=tables.G[rgba[i+1]];rgba[i+2]=tables.B[rgba[i+2]];
  }
 }
 return true;
}
export function leafPigmentFilter(){return '<filter id="pond-olive" color-interpolation-filters="sRGB"><feComponentTransfer>'+Object.entries(LEAF_PIGMENT).map(([id,curve])=>'<feFunc'+id+' type="table" tableValues="'+curve.join(' ')+'"/>').join('')+'</feComponentTransfer></filter>';}
const generalIds=new Set(['mechanarch','wintermere','matriarch','kingbriar']);
export function standingGenerals(units){
 if(!units?.values)return[];
 return Array.from(units.values()).filter(u=>u?.isGeneral&&u.position&&u.health>0&&generalIds.has(u.characterId)).map(u=>({id:u.id,characterId:u.characterId,team:u.team}));
}
// Invert the exact board-space affine projection without DOMPoint, allowing
// both seats, CSS movement and zoom. Singular/missing legacy CTMs are ignored.
export function boardPoint(boardMatrix,unitMatrix){
 if(!boardMatrix||!unitMatrix)return null;
 const {a,b,c,d,e,f}=boardMatrix,x=unitMatrix.e-e,y=unitMatrix.f-f,det=a*d-b*c;
 if(![a,b,c,d,e,f,x,y,det].every(Number.isFinite)||Math.abs(det)<1e-10)return null;
 return {x:(d*x-c*y)/det,y:(a*y-b*x)/det};
}
// Reuse the existing crew renderer’s visual sample instead of performing a
// second SVG/DOM layout and computed-style read during pond animation. A
// roster pad is authoritative only when the crew layer has no recent pose.
export function currentGeneralPose(sample,fallback,now){
 const valid=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
 if(valid(sample?.point)&&Number.isFinite(sample.stamp)&&now-sample.stamp<300&&now-sample.stamp>=-50)return sample;
 return valid(fallback)?{point:fallback,opacity:1}:null;
}
export function updateGeneralCenters(roster,cache,matrix,readUnit,dt){
 const step=clamp(dt||0,0,.065),live=new Set();
 for(const u of roster){
  const frame=readUnit(u.id),p=frame?.point||boardPoint(matrix,frame?.matrix);
  if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y))continue;
  const old=cache.get(u.id),opacity=clamp((old?.fade||0)+step*4,0,1),visible=clamp(Number.isFinite(frame.opacity)?frame.opacity:1,0,1);
  cache.set(u.id,{...u,...p,fade:opacity,opacity:opacity*visible});live.add(u.id);
 }
 for(const [id,row] of cache){
  if(live.has(id))continue;
  const fade=Math.max(0,row.fade-step*3.2),opacity=Math.max(0,row.opacity-step*3.2);
  if(fade<=.0001||opacity<=.0001)cache.delete(id);else cache.set(id,{...row,fade,opacity});
 }
 return [...cache.values()].map(({id,characterId,team,x,y,opacity})=>({id,characterId,team,x,y,opacity}));
}
// A pulse can tilt nearby free leaves and vertically bob occupied leaves
// (the existing crew rig follows heave). Fixed crystals, buildings, the core,
// home extraction markers and active targeting artwork never get shifted.
// The unmodified pad center x/y is still authoritative for targeting and layout.
export function boundedPadDisplacement(p,v){
 if(!v||p.rock||p.base||p.color||p.busy&&!p.occupied)return {dx:0,dy:0,tilt:0};
 const finite=x=>Number.isFinite(x)?x:0,dx=clamp(finite(v.dx),-2.6,2.6),dy=clamp(finite(v.dy),-2.8,2.8),tilt=clamp(finite(v.tilt),-.025,.025);
 return p.occupied?{dx:0,dy:clamp(dy,-1.5,1.5),tilt:0}:{dx,dy,tilt};
}
const capabilities=new WeakMap();
export function ambienceAvailable(doc){
 // This is additional ornament, not the existing pond renderer. Fail closed
 // on outdated WebViews without modern CSS units or Canvas/SVG CTM support.
 if(!doc?.defaultView)return false;
 const w=doc.defaultView;
 try{
  if(!capabilities.has(doc))capabilities.set(doc,{supported:!!(w.CSS?.supports?.('width','1cqw')&&w.CanvasRenderingContext2D&&w.Path2D),motion:w.matchMedia?.('(prefers-reduced-motion: reduce)')});
  const {supported,motion}=capabilities.get(doc);return supported&&!doc.hidden&&!doc.body?.classList.contains('reduced-motion')&&!motion?.matches;
 }catch{return false;}
}
