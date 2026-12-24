import {createPortalSign} from './welcome-portal-sign.js';
import {createPortalLight} from './welcome-portal-light.js';
import {createPortalLeaves} from './welcome-portal-leaves.js';
// Native coordinates of the approved illustration (the tall outpaint adds 96px above).
const W=557,H=881,TALL_H=1206,TALL_Y=96,TWOPI=Math.PI*2;
function stroke(c,path,color,width,alpha){c.save();c.globalAlpha=alpha;c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.stroke(path);c.restore();}
function oval(c,x,y,rx,ry,color,alpha){const p=new Path2D();p.ellipse(x,y,rx,ry,0,0,TWOPI);stroke(c,p,color,1.3,alpha);}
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
export function mountPortalAmbient({dialog,world,camera,art,reduced}){
 const canvas=document.createElement('canvas');canvas.className='portal-ambient';canvas.setAttribute('aria-hidden','true');canvas.width=W;canvas.height=H;camera.insertBefore(canvas,camera.querySelector('.portal-choice'));
 const c=canvas.getContext('2d',{alpha:true});if(!c){canvas.remove();return {pause(){},resume(){},dispose(){}};}
 const sign=createPortalSign(),light=createPortalLight(),foliage=createPortalLeaves(),motionQuery='(prefers-reduced-motion: reduce)',query=matchMedia(motionQuery);
 let frame=0,last=0,elapsed=0,paused=false,disposed=false,retry=0;
 function clear(){c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,W,canvas.height);}
 function draw(t){
  if(!art.naturalWidth||!art.naturalHeight)return;
  const offset=art.naturalHeight===TALL_H?TALL_Y:0,height=offset?TALL_H:H;
  if(canvas.height!==height)canvas.height=height;
  clear();c.translate(0,offset);
  sign.draw(c,t,art,offset);light(c,t,art,offset);water(c,t);foliage(c,t,art,offset);insect(c,t);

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
