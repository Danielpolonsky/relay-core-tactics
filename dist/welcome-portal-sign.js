// The title, two ropes and old silhouette repair are independent alpha layers.
// Coordinates refer to the 557x881 approved portal art, before tall offset.
const specs = Object.freeze({
  board:[72,140,422,159], 'rope-left':[145,86,17,68], 'rope-right':[410,91,18,66],
  clean:[66,80,435,225], 'crest-occluder':[223,110,121,49],
  'ribbon-occluder':[50,274,479,45]
});
export const SIGN_ASSET_BOUNDS = specs;
let promise;
export function warmPortalSign() {
  if (!promise) promise=Promise.all(Object.keys(specs).map(async name=>{
    const image=new Image();
    image.src=new URL('./first-chapter-assets/welcome-sign-'+name+'.png',import.meta.url).href;
    if (image.decode) await image.decode(); else await new Promise((resolve,reject)=>{image.onload=resolve; image.onerror=reject;});
    return [name,image];
  })).then(Object.fromEntries);
  return promise;
}
const pivot=[286,165], ropes=[
  ['rope-left',[154,89],[153,148]],
  ['rope-right',[419,95],[419,151]]
];
// Slow, smooth pendulum with the two suspended ends moving opposite ways
// under the slight rigid-body tilt. The board never stretches.
export function portalSignPose(t) {
  const phase=2*Math.PI*t/3.85;
  const s=Math.sin(phase);
  const dx=7.2*s, dy=0.42*s*s;
  const angle=2.1*Math.PI/180*s;
  return {dx,dy,angle};
}
function moved(point,{dx,dy,angle}) {
  const x=point[0]-pivot[0],y=point[1]-pivot[1];
  return [pivot[0]+dx+x*Math.cos(angle)-y*Math.sin(angle),
    pivot[1]+dy+x*Math.sin(angle)+y*Math.cos(angle)];
}
export function createPortalSign(){
  let images=null;
  const ready=warmPortalSign().then(x=>{images=x;return true;}).catch(()=>false);
  function layer(c,name){
    const [x,y]=specs[name]; c.drawImage(images[name],x,y);
  }
  function moving(c,t) {
    const pose=portalSignPose(t);
    for(const [name,top,end] of ropes){
      const e=moved(end,pose),vx=end[0]-top[0],vy=end[1]-top[1],
        ux=e[0]-top[0],uy=e[1]-top[1],v=Math.atan2(vy,vx),u=Math.atan2(uy,ux);
      c.save(); c.translate(...top); c.rotate(u); c.scale(Math.hypot(ux,uy)/Math.hypot(vx,vy),1); c.rotate(-v);
      c.translate(-top[0],-top[1]);layer(c,name);c.restore();
    }
    c.save();c.translate(pivot[0]+pose.dx,pivot[1]+pose.dy);c.rotate(pose.angle);c.translate(-pivot[0],-pivot[1]);
    layer(c,'board');c.restore();
  }
  return {ready, draw(c,t){
    if(!images)return false;
    layer(c,'clean'); moving(c,t);layer(c,'crest-occluder');layer(c,'ribbon-occluder');return true;
  },drawMotionMask(c,t){if(images)moving(c,t);}};
}
