// Registered full-aperture light field; the original illustration is not replaced.
// A soft vortex texture plus luminous flowing ribbons animate under the real lettering.
const TAU=Math.PI*2,N=96;
const defs=[
 {x:64,y:395,w:226,h:236,cx:178,cy:513,rgb:[95,255,226],light:'#d3fff2',shade:'#085d60',clip:'M71 621 C64 602 62 557 69 507 C72 464 96 427 129 411 C155 395 199 397 226 416 C258 435 276 469 282 508 C287 550 284 602 273 624 Q177 636 71 621Z',icon:[107,420,134,100],label:[88,515,182,74],threshold:[177,619]},
 {x:329,y:465,w:179,h:185,cx:416,cy:558,rgb:[255,225,105],light:'#fffce1',shade:'#ba6d11',clip:'M334 643 C330 615 327 574 338 544 C346 508 369 485 394 477 C417 468 442 475 461 491 C487 514 500 547 504 585 L500 640 Q422 651 334 643Z',icon:[367,478,105,63],label:[350,535,139,101],threshold:[418,641]}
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
 const cv=makeCanvas(def.w,def.h),ctx=cv.getContext('2d'),texture=makeCanvas(N,N),tc=texture.getContext('2d'),tex=tc.createImageData(N,N),rad=new Float32Array(N*N),angle=new Float32Array(N*N);
 // Precompute polar coordinates once; the evolving phase is evaluated at 96×96,
 // then projected smoothly into the native illustrated opening.
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const a=(x+0.5)/N*2-1,b=(y+.5)/N*2-1,i=y*N+x;rad[i]=Math.hypot(a,b);angle[i]=Math.atan2(b,a);}
 let key='',protect=null;
 return (main,t,art,off)=>{
  const id=art.currentSrc+':'+off;if(id!==key){try{protect=protectOriginal(def,index,art,off);key=id;}catch{return;}}
  const time=t*(index?.83:1)+index*1.6,pulse=.5+.5*Math.sin(time*1.55),data=tex.data,[R,G,B]=def.rgb;
  for(let i=0;i<rad.length;i++){const r=rad[i],a=angle[i],o=i*4,
   wave=.5+.5*Math.sin(16*r-2.7*time+2.55*Math.sin(2*a+.63*time)+1.08*Math.sin(3*a-1.13*time)),
   second=.5+.5*Math.sin(10*r-1.75*time-2.2*Math.sin(a*2-time*.5)),
   ridge=wave*wave*wave,energy=Math.min(1,.67*ridge+.33*second*second);
   if(index){
    // The already bright gold opening needs warm-to-pale moving contrast,
    // not another identical flat yellow wash.
    data[o]=222+33*energy;data[o+1]=136+111*energy;data[o+2]=32+134*energy;data[o+3]=Math.round((44+108*energy)*(.72+.28*pulse));
   }else{data[o]=R;data[o+1]=G;data[o+2]=B;data[o+3]=Math.round((18+136*energy)*(.62+.38*pulse));}
  }tc.putImageData(tex,0,0);
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,def.w,def.h);ctx.translate(-def.x,-def.y);
  ctx.save();ctx.clip(new Path2D(def.clip));
  // Full inner surface breathes from dark, saturated color to a bright
  // traveling center. Neither the surrounding stones nor the pond moves.
  ctx.fillStyle=def.shade;ctx.globalAlpha=.12+.19*(1-pulse);ctx.fillRect(def.x,def.y,def.w,def.h);
  ctx.globalAlpha=1;const g=ctx.createRadialGradient(def.cx+Math.sin(time*.68)*15,def.cy+Math.cos(time*.8)*12,2,def.cx,def.cy,def.w*.67);
  g.addColorStop(0,index?'rgba(255,252,193,'+(.13+.37*pulse)+')':'rgba(94,255,223,'+(.08+.34*pulse)+')');
  g.addColorStop(.55,index?'rgba(255,217,100,.13)':'rgba(48,219,208,.14)');g.addColorStop(1,'transparent');
  ctx.fillStyle=g;ctx.fillRect(def.x,def.y,def.w,def.h);
  ctx.imageSmoothingEnabled=true;ctx.drawImage(texture,def.x,def.y,def.w,def.h);
  // Distinct slow, coherent energy bands curl upward from the illuminated
  // threshold, behind the extracted original letters and crest.
  for(let j=0;j<3;j++){
   const p=(time*.32+j/3)%1,sy=def.y+def.h*(.91-.79*p),sw=def.w*(.27+.12*Math.sin(Math.PI*p)),sx=def.cx+Math.sin(time*.85+j*2.1)*def.w*.09,alpha=Math.sin(Math.PI*p)*(.22+.24*pulse);
   ctx.beginPath();ctx.moveTo(sx-sw,sy+8);ctx.bezierCurveTo(sx-sw*.8,sy-25,sx+sw*.5,sy-23,sx+sw,sy+4);
   ctx.strokeStyle=def.light;ctx.lineCap='round';ctx.lineWidth=7;ctx.globalAlpha=alpha*.50;ctx.shadowColor=def.light;ctx.shadowBlur=9;ctx.stroke();
   ctx.lineWidth=2.0;ctx.globalAlpha=alpha;ctx.shadowBlur=5;ctx.stroke();
  }
  const [tx,ty]=def.threshold;for(let j=0;j<3;j++){const p=(time*.53+j/3)%1;ctx.beginPath();ctx.ellipse(tx,ty-5*p,def.w*(.20+.25*p),2.5+5.5*p,0,0,TAU);ctx.strokeStyle=def.light;ctx.lineWidth=1.9;ctx.shadowColor=def.light;ctx.shadowBlur=4;ctx.globalAlpha=.72*Math.sin(Math.PI*p);ctx.stroke();}
  ctx.restore();
  // Mask the actual title/icon cutouts back out of the luminous plane.
  ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation='destination-out';ctx.globalAlpha=1;ctx.drawImage(protect,0,0);ctx.globalCompositeOperation='source-over';
  main.drawImage(cv,def.x,def.y);
 };
}
export function createPortalLight(){const fields=defs.map(createField);return (c,t,art,off)=>{for(const field of fields)field(c,t,art,off);};}

export const portalLightMaskSpecs=()=>defs.map(({x,y,w,h,clip})=>({x,y,w,h,clip}));
