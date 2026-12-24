// Native coordinates of the approved illustration (the tall outpaint adds 96px above).
const W=557,H=881,TALL_H=1206,TALL_Y=96,TWOPI=Math.PI*2;
function stroke(c,path,color,width,alpha){c.save();c.globalAlpha=alpha;c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.stroke(path);c.restore();}
function oval(c,x,y,rx,ry,color,alpha){const p=new Path2D();p.ellipse(x,y,rx,ry,0,0,TWOPI);stroke(c,p,color,1.3,alpha);}
const lips=[
 {color:'#a3fff2',rim:'M72 615 C63 590 64 529 72 493 C77 454 106 419 137 408 C174 394 218 398 249 433 C270 455 278 488 280 520 L279 583 C277 603 271 617 264 623',mask:'M66 624 C57 581 58 531 69 487 C79 440 114 408 153 400 C192 394 225 403 251 431 C280 462 290 510 286 562 L280 628 Z M86 420 H268 V589 H86 Z',x:174,y:615,rx:84,ry:8},
 {color:'#fff0a4',rim:'M335 632 C328 593 330 545 347 511 C368 479 400 469 424 472 C460 475 492 510 499 551 C503 574 503 612 499 638',mask:'M331 645 C325 599 326 545 343 511 C363 478 396 467 425 468 C463 471 494 504 503 550 C509 586 508 618 503 645 Z M351 480 H486 V635 H351 Z',x:417,y:641,rx:67,ry:7}
].map(o=>({...o,path:new Path2D(o.rim),clip:new Path2D(o.mask)}));
function shimmer(c,t){for(let i=0;i<lips.length;i++){
 const o=lips[i],time=t*(i?.73:1)+i*2.4;
 c.save();c.clip(o.clip,'evenodd');c.lineCap='round';c.shadowColor=o.color;c.shadowBlur=7;
 stroke(c,o.path,o.color,4.1,.30+.19*Math.sin(time));
 c.shadowBlur=3;c.setLineDash([12,34,4,51,23,56]);c.lineDashOffset=-time*25;
 stroke(c,o.path,o.color,3.0,.74+.18*Math.sin(time*.7));
 c.lineDashOffset=time*16+50;stroke(c,o.path,'#fffde8',.9,.75);c.setLineDash([]);
 for(let j=0;j<3;j++){const p=(time*.28+j/3)%1;oval(c,o.x,o.y+3*(p-.5),o.rx*(.52+.44*p),o.ry*(.55+.45*p),o.color,.60*Math.sin(Math.PI*p));}
 // A soft moving threshold highlight breathes over the existing luminous floor.
 c.save();c.translate(o.x,o.y+1);c.scale(o.rx*.90,6.4);const glow=c.createRadialGradient(0,0,0,0,0,1);glow.addColorStop(0,o.color);glow.addColorStop(.5,o.color+'75');glow.addColorStop(1,'transparent');c.globalAlpha=.19+.17*Math.sin(time*1.2);c.fillStyle=glow;c.fillRect(-1,-1,2,2);c.restore();
 c.restore();
}}
// Exact painted leaves attached at their own stem. Rotate only the sampled
// silhouette, rather than moving the whole background or inventing floating leaves.
const leaves=[
 [[39,105],'M39 105 Q40 89 54 79 Q69 77 75 68 Q74 92 61 106 Q48 116 39 105 Z',.045],
 [[92,82],'M92 82 Q105 76 124 82 Q135 91 128 120 Q105 111 96 96 Z',.048],
 [[467,70],'M467 70 Q486 86 486 109 Q469 103 458 86 Q452 78 467 70 Z',.048],
 [[534,95],'M534 95 Q521 102 511 118 Q501 128 486 141 Q487 117 506 99 Q518 89 534 95 Z',.045],
 [[8,813],'M8 813 Q29 789 57 794 Q88 797 101 804 Q64 810 39 829 Q17 843 2 858 Z',.064],
 [[540,829],'M540 829 Q520 798 487 794 Q465 794 450 801 Q484 809 507 829 Q529 850 549 871 Z',.063],
 [[5,270],'M5 270 Q13 248 24 249 Q41 252 52 271 Q32 262 19 281 Q8 285 5 270 Z',.045],
 [[551,257],'M551 257 Q535 259 526 274 Q525 283 535 300 Q551 282 556 275 Z',.044]
].map(([pivot,path,amp])=>({pivot,path:new Path2D(path),amp}));
function rustle(c,t,art,off){for(let i=0;i<leaves.length;i++){
 const l=leaves[i],a=l.amp*(.74*Math.sin(t*1.12+i*1.4)+.26*Math.sin(t*2.37+i*.7));
 c.save();c.translate(...l.pivot);c.rotate(a);c.translate(-l.pivot[0],-l.pivot[1]);c.clip(l.path);c.drawImage(art,0,-off,W,art.naturalHeight);c.restore();
}}
const fallMask=new Path2D('M402 384 Q428 378 447 386 L454 400 Q437 410 439 426 Q429 434 394 434 L386 430 Q395 415 402 384 Z');
const pondMask=new Path2D('M375 431 Q415 427 451 433 L471 443 463 451 423 445 401 444 351 442 342 437 Z');
function water(c,t){
 c.save();c.clip(fallMask);for(let j=0;j<6;j++){const p=(t*.8+j*.19)%1,x=400+j*7.4,y=385+p*43,q=new Path2D();q.moveTo(x,y);q.bezierCurveTo(x-3,y+4,x-6,y+9,x-8,y+17);stroke(c,q,'#d9fff8',1.4+(j%2)*.8,.36*Math.sin(p*Math.PI));}c.restore();
 c.save();c.clip(pondMask);for(let j=0;j<4;j++){const p=(t*.53+j/4)%1;oval(c,418-16*p,434+7*p,9+28*p,1+3*p,'#b7f7e7',.46*Math.sin(p*Math.PI));}c.restore();
}
// Ladybird follows the tops of the lower stepping stones and the small grassy
// inter-path crossing. Real leg articulation, occasionally stopping to look.
const route=[[115,755],[137,755],[164,750],[200,752],[232,756],[260,754],[289,741],[317,730],[344,729],[370,735],[396,739],[424,755],[443,776],[485,806],[505,829]];
const times=[.9,1.1,1.2,1.2,.7,.9,1.2,.85,1.2,.8,1.2,1.1,1.4,1.1],pauses=[0,.35,0,.6,0,0,0,.7,0,.5,0,.8,0,0],total=times.reduce((s,v,i)=>s+v+pauses[i],0),cycle=total+3.1;
function insect(c,clock){
 let time=(clock+.35)%cycle,index=0;if(time>total)return;
 for(;index<times.length-1;index++){const span=times[index]+pauses[index];if(time<span)break;time-=span;}
 const a=route[index],b=route[index+1],walking=time<times[index],f=Math.min(1,time/times[index]),u=f*f*(3-2*f),x=a[0]+(b[0]-a[0])*u,y=a[1]+(b[1]-a[1])*u;
 c.save();c.translate(x,y);c.globalAlpha=Math.min(1,(clock+.35)%cycle*3,(total-(clock+.35)%cycle)*2);
 c.fillStyle='rgba(42,31,13,.32)';c.beginPath();c.ellipse(0,2.8,10,5.2,0,0,TWOPI);c.fill();
 c.rotate(Math.atan2(b[1]-a[1],b[0]-a[0])+Math.PI/2);c.scale(.9+(y-730)*.002,.9+(y-730)*.002);
 c.lineWidth=1.45;c.lineCap='round';c.strokeStyle='#392b1a';for(let i=0;i<3;i++)for(const side of [-1,1]){const u=(i-1)*3.5,leg=walking?Math.cos(clock*19+i*Math.PI+side)*1.6:0;c.beginPath();c.moveTo(side*3.5,u);c.lineTo(side*7.8,u+leg);c.lineTo(side*9.7,u+1.5+leg);c.stroke();}
 c.fillStyle='#302414';c.beginPath();c.ellipse(0,-5,3.8,4.4,0,0,TWOPI);c.fill();
 c.strokeStyle='#302414';c.lineWidth=1;c.beginPath();c.moveTo(-1.5,-8);c.quadraticCurveTo(-4,-12,-5,-11);c.moveTo(1.5,-8);c.quadraticCurveTo(4,-12,5,-11);c.stroke();
 const shell=c.createRadialGradient(-2,-3,0,0,1,8);shell.addColorStop(0,'#ffca62');shell.addColorStop(.32,'#ed6b32');shell.addColorStop(.76,'#be372a');shell.addColorStop(1,'#793219');
 c.fillStyle=shell;c.beginPath();c.ellipse(0,1.3,6.6,7.6,0,0,TWOPI);c.fill();c.strokeStyle='#793219';c.lineWidth=.8;c.stroke();
 c.strokeStyle='#743222';c.lineWidth=1.05;c.beginPath();c.moveTo(0,-5.5);c.quadraticCurveTo(-.7,2,0,8);c.stroke();
 c.fillStyle='#48291a';for(const [a,b,r] of [[-3,-1,1.6],[3,-2,1.45],[-3,4,1.35],[2.6,4.8,1.6]]){c.beginPath();c.ellipse(a,b,r,r*.85,0,0,TWOPI);c.fill();}
 c.fillStyle='#fff0aab9';c.beginPath();c.ellipse(-2.5,-2,1.05,2.5,.6,0,TWOPI);c.fill();c.restore();
}
// Two fixed branch anchors support the wooden sign. Both ropes tilt toward
// the same tiny lateral pendulum displacement; the board itself remains
// level and its real lettering moves rigidly with the wood. A local inverse
// pixel warp blends through the surrounding garden to unchanged outer edges:
// no duplicate sign, no ghost lettering and no transparent cut-out behind it.
const signRect={x:45,y:78,w:467,h:220};
const ramp=(lo,hi,v)=>{const u=Math.max(0,Math.min(1,(v-lo)/(hi-lo)));return u*u*(3-2*u);};
const band=(v,a,b,c,d)=>ramp(a,b,v)*(1-ramp(c,d,v));
function createSignSwing(){
 const {x,y,w,h}=signRect,patch=document.createElement('canvas');patch.width=w;patch.height=h;
 const context=patch.getContext('2d',{willReadFrequently:true});if(!context)return ()=>{};
 const weights=new Float32Array(w*h);
 for(let row=0;row<h;row++)for(let col=0;col<w;col++){
  const X=x+col,Y=y+row;
  const board=band(X,45,72,495,511)*band(Y,132,149,291,297);
  // The sloping strands begin at their branch hang points; the knot ends
  // move exactly as far as the wooden slab. The compass stays outside them.
  const left=band(X,130,144,162,176)*ramp(92,151,Y)*(1-ramp(170,178,Y));
  const right=band(X,394,408,427,443)*ramp(100,154,Y)*(1-ramp(170,178,Y));
  const compass=1-band(X,220,232,338,350)*(1-ramp(145,159,Y));
  weights[row*w+col]=Math.max(board*compass,left,right);
 }
 let source=null,image=null,previousArt='';
 return (c,t,art,offset)=>{
  const key=art.currentSrc+':'+offset;
  if(key!==previousArt||!source){
   try{context.clearRect(0,0,w,h);context.drawImage(art,x,y+offset,w,h,0,0,w,h);source=context.getImageData(0,0,w,h);image=context.createImageData(w,h);previousArt=key;}
   catch{return;} // original illustration remains usable if a browser disallows reads
  }
  const d=3.6*Math.sin(t*.84)+.54*Math.sin(t*1.67+.4),src=source.data,dst=image.data;
  dst.set(src);
  for(let row=0;row<h;row++){
   const line=row*w;
   for(let col=1;col<w-1;col++){
    const ix=line+col,weight=weights[ix];if(weight<.001)continue;
    const f=Math.max(0,Math.min(w-1,col-d*weight)),j=Math.floor(f),mix=f-j,A=(line+j)*4,B=A+4,O=ix*4;
    dst[O]=src[A]+(src[B]-src[A])*mix;dst[O+1]=src[A+1]+(src[B+1]-src[A+1])*mix;dst[O+2]=src[A+2]+(src[B+2]-src[A+2])*mix;
   }
  }
  context.putImageData(image,0,0);c.drawImage(patch,x,y);
 };
}
export function mountPortalAmbient({dialog,world,camera,art,reduced}){
 const canvas=document.createElement('canvas');canvas.className='portal-ambient';canvas.setAttribute('aria-hidden','true');canvas.width=W;canvas.height=H;camera.insertBefore(canvas,camera.querySelector('.portal-choice'));
 const c=canvas.getContext('2d',{alpha:true});if(!c){canvas.remove();return {pause(){},resume(){},dispose(){}};}
 const swing=createSignSwing(),motionQuery='(prefers-reduced-motion: reduce)',query=matchMedia(motionQuery);
 let frame=0,last=0,elapsed=0,paused=false,disposed=false,retry=0;
 function clear(){c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,W,canvas.height);}
 function draw(t){
  if(!art.naturalWidth||!art.naturalHeight)return;
  const offset=art.naturalHeight===TALL_H?TALL_Y:0,height=offset?TALL_H:H;
  if(canvas.height!==height)canvas.height=height;
  clear();c.translate(0,offset);
  swing(c,t,art,offset);shimmer(c,t);water(c,t);rustle(c,t,art,offset);insect(c,t);
  for(const [x,y,w,h] of [[93,299,384,62],[86,515,184,71],[350,535,139,101]])c.clearRect(x,y,w,h);
 }
 function noMotion(){return matchMedia(motionQuery).matches||(typeof reduced==='function'?reduced():reduced);}
 function stopped(){return disposed||paused||document.hidden||!dialog.isConnected||noMotion()||world.classList.contains('portal-art-failed');}
 function tick(now){frame=0;if(stopped()){last=0;if(!dialog.isConnected)dispose();else sync();return;}if(!last)last=now;
  const delta=now-last;if(delta>=32){elapsed+=Math.min(delta,90)/1000;last=now;draw(elapsed);}
  frame=requestAnimationFrame(tick);
 }
 function halt(){if(frame)cancelAnimationFrame(frame);if(retry)clearTimeout(retry);frame=retry=0;last=0;}
 function sync(){if(disposed)return;if(stopped()){halt();if(noMotion()||world.classList.contains('portal-art-failed'))clear();
  // Browser media-query change events can be delayed while a canvas is CSS-hidden.
  // Keep no RAF running in reduced mode; a lightweight preference-only retry
  // also handles restoration on older embedded WebViews.
  if(!paused&&!document.hidden&&dialog.isConnected&&matchMedia(motionQuery).matches)retry=setTimeout(sync,250);return;}if(retry){clearTimeout(retry);retry=0;}if(!frame){last=0;draw(elapsed);frame=requestAnimationFrame(tick);}}
 function pause(){paused=true;halt();} // freeze last frame for selected photo camera move
 function resume(){paused=false;sync();}
 function dispose(){if(disposed)return;disposed=true;halt();document.removeEventListener('visibilitychange',sync);query.removeEventListener?.('change',sync);art.removeEventListener('load',sync);art.removeEventListener('error',sync);observer.disconnect();canvas.remove();}
 const observer=new MutationObserver(()=>{if(!dialog.isConnected)dispose();});observer.observe(dialog.closest('#modal-root')||dialog.parentElement||document.body,{childList:true,subtree:true});
 document.addEventListener('visibilitychange',sync);query.addEventListener?.('change',sync);art.addEventListener('load',sync);art.addEventListener('error',sync);sync();
 return {pause,resume,dispose};
}
