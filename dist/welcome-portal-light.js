// Registered full-aperture light field; the original illustration is not replaced.
// Soft outward rippling water-light pulses breathe inside the stone doorways.
const N=96,RADIAL_SAMPLES=512,MAX_RADIUS=1.6;
const defs=[
 {x:64,y:395,w:226,h:236,cx:178,cy:513,rgb:[95,255,226],shade:'#085d60',clip:'M71 621 C64 602 62 557 69 507 C72 464 96 427 129 411 C155 395 199 397 226 416 C258 435 276 469 282 508 C287 550 284 602 273 624 Q177 636 71 621Z',icon:[107,420,134,100],label:[88,515,182,74]},
 {x:329,y:465,w:179,h:185,cx:416,cy:558,rgb:[255,225,105],shade:'#ba6d11',clip:'M334 643 C330 615 327 574 338 544 C346 508 369 485 394 477 C417 468 442 475 461 491 C487 514 500 547 504 585 L500 640 Q422 651 334 643Z',icon:[367,478,105,63],label:[350,535,139,101]}
];
const makeCanvas=(w,h)=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;return cv;};
function dilate(mask,w,h,r){
 const out=new Uint8ClampedArray(mask.length);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){let v=0;for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++)if(x+i>=0&&x+i<w&&y+j>=0&&y+j<h)v=Math.max(v,mask[(y+j)*w+x+i]);out[y*w+x]=v;}
 return out;
}
function protectOriginal(def,index,art,off){
 const {x,y,w,h}=def,src=makeCanvas(w,h),ctx=src.getContext('2d',{willReadFrequently:true});
 ctx.drawImage(art,x,y+off,w,h,0,0,w,h);const data=ctx.getImageData(0,0,w,h).data,mask=new Uint8ClampedArray(w*h);
 const inside=(X,Y,[a,b,d,e])=>X>=a&&X<a+d&&Y>=b&&Y<b+e;
 // Trace the scroll/compass in gold where warm foreground and background
 // have similar colors. Teal's sword-and-laurel is separated by its original
 // silver, gold and green pigment; dark brown letterforms by their pigment.
 const goldIcon=new Path2D('M378 486 Q393 478 405 481 Q424 476 437 477 L451 483 Q461 488 459 497 Q466 508 461 520 Q459 532 446 536 Q432 540 423 531 L393 531 Q380 531 376 523 L381 514 Q375 508 377 501 Q369 495 378 486 Z');
 for(let Y=0;Y<h;Y++)for(let X=0;X<w;X++){
  const px=x+X,py=y+Y,i=(Y*w+X)*4,r=data[i],g=data[i+1],b=data[i+2],lum=.2126*r+.7152*g+.0722*b;
  let keep=false;
  if(index===0){
   if(inside(px,py,def.icon))keep=(r>30&&r>g*.40&&r>b*.63)||(g>60&&g>b*1.90);
   if(inside(px,py,def.label))keep=(r>88&&r>g*.64)||(r>100&&lum>120);
  }else{
   if(inside(px,py,def.icon)&&ctx.isPointInPath(goldIcon,px,py))keep=true;
   if(inside(px,py,def.label))keep=lum<165&&r>g*1.05;
  }
  if(keep)mask[Y*w+X]=255;
 }
 // Protect exact antialiased ink, its outlined edges and a small soft contour,
 // not a rectangular region that would freeze a block of portal atmosphere.
 const hard=dilate(mask,w,h,1),soft=dilate(hard,w,h,2),cv=makeCanvas(w,h),c=cv.getContext('2d'),im=c.createImageData(w,h);
 for(let i=0;i<mask.length;i++){im.data[i*4+3]=hard[i]?255:soft[i]?110:0;}
 c.putImageData(im,0,0);return cv;
}
function createField(def,index){
 const cv=makeCanvas(def.w,def.h),ctx=cv.getContext('2d'),texture=makeCanvas(N,N),tc=texture.getContext('2d'),tex=tc.createImageData(N,N),rad=new Uint16Array(N*N),radialInk=new Uint8ClampedArray(RADIAL_SAMPLES*4);
 // Precompute polar coordinates once; the evolving phase is evaluated at 96×96,
 // then projected smoothly into the native illustrated opening.
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const a=(def.x+(x+.5)/N*def.w-def.cx)/(def.w*.50),b=(def.y+(y+.5)/N*def.h-def.cy)/(def.h*.49),i=y*N+x,angle=Math.atan2(b,a);rad[i]=Math.min(RADIAL_SAMPLES-1,Math.round(Math.hypot(a,b)*(1+.026*Math.sin(3*angle)+.019*Math.sin(5*angle+.7))*(RADIAL_SAMPLES-1)/MAX_RADIUS));}
 let key='',protect=null;
 return (main,t,art,off)=>{
  const id=art.currentSrc+':'+off;if(id!==key){try{protect=protectOriginal(def,index,art,off);key=id;}catch{return;}}
  const time=t*(index?.83:1)+index*1.1,pulse=.5+.5*Math.cos(time*1.52),data=tex.data,[R,G,B]=def.rgb;
  // Each crest originates at the deep center and expands in all directions.
  // Two broad, overlapping ripples dissolve softly as they reach the stone;
  // nothing travels vertically from the threshold or crosses the painted rim.
  // The color field is radial; evaluate its profile once per radius, then
  // sample the precomputed pixel map. Keeps mobile animation inexpensive.
  const waves=[0,.5].map(phase=>{const p=(time*.28+phase)%1;return {radius:.035+1.36*p,spread:.10+.048*p,envelope:Math.min(1,p*7)*Math.min(1,(1-p)*4.5)};});
  for(let i=0;i<RADIAL_SAMPLES;i++){
   const r=i*MAX_RADIUS/(RADIAL_SAMPLES-1),o=i*4,edge=Math.max(0,Math.min(1,(1.47-r)/.34));
   let energy=0;
   for(const {radius,spread,envelope} of waves){
    const d=(r-radius)/spread,crest=Math.exp(-d*d*1.55),shoulder=Math.exp(-d*d*.38);
    energy+=envelope*(.72*crest+.28*shoulder);
   }
   energy=Math.min(1,energy)*edge;
   if(index){
    // Golden water-light, with pale crests and honey-colored troughs.
    radialInk[o]=221+34*energy;radialInk[o+1]=140+112*energy;radialInk[o+2]=36+152*energy;
    radialInk[o+3]=Math.round((29+149*energy)*(.79+.21*pulse));
   }else{radialInk[o]=R+(255-R)*energy*.33;radialInk[o+1]=G;radialInk[o+2]=B+(255-B)*energy*.7;radialInk[o+3]=Math.round((18+151*energy)*(.78+.22*pulse));}
  }
  for(let i=0;i<rad.length;i++){const a=rad[i]*4,b=i*4;data[b]=radialInk[a];data[b+1]=radialInk[a+1];data[b+2]=radialInk[a+2];data[b+3]=radialInk[a+3];}
  tc.putImageData(tex,0,0);
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,def.w,def.h);ctx.translate(-def.x,-def.y);
  ctx.save();ctx.clip(new Path2D(def.clip));
  // Full inner surface breathes from dark, saturated color to a bright
  // traveling center. Neither the surrounding stones nor the pond moves.
  ctx.fillStyle=def.shade;ctx.globalAlpha=.12+.19*(1-pulse);ctx.fillRect(def.x,def.y,def.w,def.h);
  ctx.globalAlpha=1;const g=ctx.createRadialGradient(def.cx,def.cy,2,def.cx,def.cy,def.w*.67);
  g.addColorStop(0,index?'rgba(255,252,193,'+(.13+.37*pulse)+')':'rgba(94,255,223,'+(.08+.34*pulse)+')');
  g.addColorStop(.55,index?'rgba(255,217,100,.13)':'rgba(48,219,208,.14)');g.addColorStop(1,'transparent');
  ctx.fillStyle=g;ctx.fillRect(def.x,def.y,def.w,def.h);
  ctx.imageSmoothingEnabled=true;ctx.drawImage(texture,def.x,def.y,def.w,def.h);
  ctx.restore();
  // Mask the actual title/icon cutouts back out of the luminous plane.
  ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation='destination-out';ctx.globalAlpha=1;ctx.drawImage(protect,0,0);ctx.globalCompositeOperation='source-over';
  main.drawImage(cv,def.x,def.y);
 };
}
export function createPortalLight(){const fields=defs.map(createField);return (c,t,art,off)=>{for(const field of fields)field(c,t,art,off);};}

export const portalLightMaskSpecs=()=>defs.map(({x,y,w,h,clip})=>({x,y,w,h,clip}));
