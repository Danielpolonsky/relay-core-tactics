import * as Pond from './lily-pond.js';
import {createPlayer} from './court.js';
// A single, non-interactive paint layer. Coordinates follow the wide menu prints
// (875 x 1167) or the full-bleed pool (540 x 1167), including their cropped edges.
const {sin,cos,PI,abs,pow,min,max,atan2}=Math, TAU=2*PI;
const clamp=x=>min(1,max(0,x)), mod=(x,n=1)=>((x%n)+n)%n;
const ease=x=>(x=clamp(x),x*x*(3-2*x));
const pulse=(x,w)=>ease(1-abs(x)/w);
const cycle=(t,n,start,width)=>pulse(mod(t-start+n/2,n)-n/2,width);
const paths=new Map();
function path(d){
 if(!paths.has(d))paths.set(d,new Path2D(d));
 return paths.get(d);
}
let c;
function at(x,y,rot=0,s=1,sy=s){c.save();c.translate(x,y);if(rot)c.rotate(rot);c.scale(s,sy)}
function end(){c.restore()}
function paint(d,fill,line,w=1){
 const p=path(d);
 if(fill){c.fillStyle=fill;c.fill(p)}
 if(line){c.lineWidth=w;c.strokeStyle=line;c.stroke(p)}
}
function oval(x,y,a,b,fill,line,w=1,r=0){
 c.beginPath();c.ellipse(x,y,a,b,r,0,TAU);
 if(fill){c.fillStyle=fill;c.fill()}
 if(line){c.lineWidth=w;c.strokeStyle=line;c.stroke()}
}
function colors(g,stops){stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s));return g}
function ramp(a,b,...stops){return colors(c.createLinearGradient(0,a,0,b),stops)}
function light(x,y,r,col,alpha=1){
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');
 c.save();c.globalAlpha*=alpha;c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);end()
}
function glint(x,y,r,opacity=1,col='#fffdd8'){
 if(r<.3||opacity<.015)return;
 at(x,y,0,r);c.globalAlpha*=opacity;light(0,0,2.2,col,.56);
 paint('M0 -1.4 Q.09 -.09 1.1 0 Q.09 .09 0 1.4 Q-.09 .09 -1.1 0 Q-.09 -.09 0 -1.4',col);end()
}
function ripple(x,y,p,r,h=.26,a=1){
 at(x,y,0,1,h);c.globalAlpha*=a*(1-p)*ease(p*9);
 const size=2+r*pow(p,.71);
 oval(0,2,size,size,null,'#00658280',2);
 oval(0,0,size,size,null,'#afffffcc',1.8);
 c.beginPath();c.arc(0,0,size,.45,1.72);c.strokeStyle='#ffffff';c.lineWidth=3;c.stroke();end()
}
// The tail travels behind the turn. Paired fins paddle independently of the
// spine so coasting fish can still steer. All the markings move with the body.
function koi(x,y,heading,size,t,variant,depth){
 const beat=t*5.3+sin(t*2.3)*.8, kick=sin(beat),sway=sin(beat-1.15);
 const gold=variant===1, pale=variant===2;
 const ink=gold?'#a54f10':'#964129',red=gold?'#ffab08':'#f55521';

 at(x,y,0,animalX,animalY);
 at(.5,6*size,heading+.09*kick,size);
 c.globalAlpha*=depth;
 oval(0,0,21,7,'#003c493c');oval(-19,3*sway,11,3,'#003c4922');
 end();
 at(0,0,heading+.09*kick,size);c.globalAlpha*=depth;
 const fin=ramp(-11,11,'#fffec5','#ffc150','#fff4c9');
 const tail='M-11 -4 Q-23 -3 -29 -12 Q-31 -3 -24 0 Q-31 3 -30 11 Q-24 5 -11 4Z';
 at(-10,0,.28*sway);
 at(-2,0,.39*sin(beat-1.9),.83,.82);
 paint(tail,fin,ink,.8);
 paint('M-14 0L-27 -8M-16 0L-27 7M-16 0L-24 0',null,'#e7752c',.8);
 end();
 paint('M4 -6Q-9 -3 -13 -3L-13 3Q-9 3 4 6',red,ink,.75);end();
 for(let side of [-1,1]){
  at(5,side*5,.25*sin(beat+.8)*side,1,side);
  paint('M3 0Q2 9 -11 10Q-11 5 -5 0Z',fin,ink,.8);
  paint('M0 1L-8 8M1 2L-3 7',null,'#eb8c34',.8);end()
 }
 const body='M21 0C21 -9 5 -11 -6 -7Q-13 -5 -19 0Q-13 5 -6 7C5 11 21 9 21 0Z';
 paint(body,gold?ramp(-9,9,'#f17713','#fff465','#ffac08','#ec711b'):ramp(-9,9,'#e6c794','#fffce6','#fff8d4','#ffbc79'),ink,1);
 c.save();c.clip(path(body));
 oval(12,-2,5.4,5,red);oval(8,-4,4,4,red);
 oval(-6,3,5,5.5,red);oval(-11,1,4,4,red);
 if(!pale)oval(1,-6,5,5,red);
 if(pale){oval(1,5,2.5,2.3,'#224449');oval(-10,-2,3,2,'#224449')}
 paint('M-13 0Q-7 -4 5 0 Q-3 2 -13 0','#ffed9b','#da7317',.55);
 paint('M-5 -4 Q1 -8 10 -6',null,'#ffffffa0',1.6);
 oval(14,-4,2,1,'#fffacd');end();
 for(let side of [-1,1]){
  oval(15,5.5*side,1.95,1.8,'#272535','#ffdf87',.7);
  oval(15.5,5.5*side-.5,.69,.69,'white')
 }
 end();end()
}
function shoal(t,x,y,rx,ry,speed,offset,scale,type=0){
 const a=t*speed+offset+.057*sin(t*2+offset),b=ry*sin(a);
 const X=x+rx*cos(a),Y=y+b;
 const angle=atan2(speed*ry*cos(a)*ratio,-speed*rx*sin(a));
 const depth=.7+.17*sin(a+.4)+.06*sin(t*2+offset);
 koi(X,Y,angle,scale,t+offset,type,depth);
 const p=mod(t*.63+offset);
 if(p<.7){
  const u=p/.7;c.save();c.globalAlpha*=sin(u*PI);
  const bx=X-25*scale*cos(angle),by=Y-18*scale*sin(angle)-u*6;
  oval(bx,by,1.9*scale,1.6*scale,'#32dfeb40','#ceffff99',.8);
  oval(bx-.5,by-.6,.7,.6,'white');end();
 }
}
function fountain(t,x,y,s){
 at(x,y,0,s);
 for(let i=0;i<4;i++){
  const side=i<2?-1:1,k=i%2;
  const start=side*(k?20:11),dx=side*(k?40:23),dy=k?55:65;
  const point=p=>[start+dx*(1-(1-p)**1.55),p*(dy+31)*p-31*p];
  for(let j=0;j<3;j++){
   const p=mod(.84*t+j/3+i*.257),[a,b]=point(p),[u,v]=point(min(1,p+.19));
   c.beginPath();c.moveTo(a,b);const m=point((p+min(1,p+.19))/2);
   c.quadraticCurveTo(2*m[0]-(a+u)/2,2*m[1]-(b+v)/2,u,v);
   c.lineWidth=1.6+j*.3;c.strokeStyle='#ecffff95';c.stroke();
   const q=mod(t*1.8+i*.13+j/3),z=4*q*(1-q);
   oval(start+dx+(j-1)*q*13,dy-(5+j*4)*z,1.2,1.8,'#efffffcc')
  }
  ripple(start+dx,dy+1,mod(.82*t+i*.31),30,.21,.95);
  light(start+dx,dy,12,'#cfffff',.5+.2*sin(t*8+i))
 }
 end()
}
// The two heroes share a visor, but have different eye spacing and poses.
// Paint only the dark glass inside the metal rim, then draw the luminous eyes.
function visor(t,x,y,gap,lookX,lookY,happy=0,large=1,lids=0){
 const blink=max(lids,cycle(t,6.7,1.57,.15),cycle(t,6.7,4.86,.13),cycle(t,13.4,5.16,.11));
 at(x,y,-.068,large);
 const glass='M-32 4 C-29 -10 -14 -17 3 -17 Q26 -18 29 3 Q31 17 8 17 Q-20 17 -32 4Z';
 c.save();c.clip(path(glass));
 const tint=colors(c.createRadialGradient(0,0,3,0,0,31),['#211916','#241b15','#36251cdd','#47342300']);
 oval(0,0,37,24,tint);
 for(const side of [-1,1]){
  const u=side*gap+lookX;
  light(u,lookY,14,'#00fff6',.51-.31*blink);
  at(u,lookY,-.06,1,1-.88*blink);
  if(happy>.01){
   c.beginPath();c.moveTo(-4*happy,6-4*happy);c.quadraticCurveTo(0,-13*happy,4*happy,-6+8*happy);
   c.lineWidth=6;c.strokeStyle='#37fff5';c.stroke();c.lineWidth=2.6;c.strokeStyle='#ecffff';c.stroke()
  }else{
   oval(0,0,4.2,9,'#12f8eb');oval(.2,-.1,2.4,7.8,'#daffff');oval(-.4,-4,1.4,2.5,'white')
  }
  end()
 }
 end();end()
}
const mix=(a,b,f)=>a+(b-a)*f;
const gate=(v,a,b,w=.55)=>ease((v-a)/w)*ease((b-v)/w);
function bend(x,y,u,v,bx,by,w,color){
 c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(bx,by,u,v);c.lineWidth=w;c.strokeStyle=color;c.stroke()
}
function splash(t,x,y,delay=0){
 const u=t-delay;
 if(u<0||u>=1.8)return;
 for(let i=0;i<3;i++){
  const p=(u-.2*i)/1.4;
  if(p>=0&&p<1)ripple(x,y,p,50,.34,.97)
 }
 const f=u/.57;
 if(f<1)for(let i=-3;i<=3;i++){
  const j=sin(i*13.57);
  const X=x+i*f*8,Y=y-(21+7*j)*4*f*(1-f);
  oval(X,Y,1.8*(1-f),3.3*(1-f),'#d2ffff','#e2fff6a0',.7,.34*i)
 }
}
// Legacy sprite fallback for browsers without AVC decoding. Each atlas contains 48 complete
// poses (six columns by eight rows), trimmed against the same lily-pad origin.
// The bird visits first, then juggling, then fishing on wraparound.
const crops=[[30,71,228,230],[20,72,238,230],[18,76,240,226],[30,70,228,232],[27,66,232,236],[28,67,230,234],[33,75,228,230],[40,82,226,224],[40,71,236,234],[32,65,240,236],[26,65,280,236],[36,70,286,230],[45,70,278,234],[39,72,284,228],[37,70,286,234],[42,61,280,240],[42,62,280,244],[39,71,278,230],[36,71,254,232],[44,71,220,230],[46,69,242,232],[33,69,254,232],[35,63,250,238],[44,63,276,236],[44,70,234,234],[36,80,232,226],[35,78,228,228],[31,67,228,234],[25,66,234,236],[19,71,240,230],[18,76,240,226],[30,72,228,230],[30,71,228,230],[12,73,246,228],[8,53,250,248],[21,19,238,282],[31,30,228,272],[20,37,238,264],[17,33,242,268],[28,38,240,264],[30,77,228,224],[19,78,240,224],[17,77,242,224],[27,69,278,232],[31,37,292,264],[17,32,292,270],[17,75,242,226],[30,72,228,230],[30,71,228,230],[27,72,232,230],[19,75,240,226],[20,13,238,288],[27,22,232,280],[22,16,236,286],[20,21,238,280],[36,16,222,286],[31,18,228,284],[26,12,232,290],[16,17,242,284],[32,19,226,282],[23,45,236,256],[22,78,236,224],[19,77,240,224],[29,72,230,230]];
const pageFrames=48, fps=60, period=crops.length*pageFrames;
const pages=new Map();
let plate=null,loadingPad=false,playhead=25.6,previousTime=0;
let cursor=32*pageFrames,poseNumber=cursor;
function preparePad(){
 if(plate||loadingPad)return;
 loadingPad=true;
 const bg=new Image();
 bg.onload=()=>{
  const pad=document.createElement('canvas');
  pad.width=pad.height=590;
  const ctx=pad.getContext('2d');
  ctx.drawImage(bg,0,0);
  ctx.globalCompositeOperation='destination-in';
  for(const vertical of [false,true]){
   const mask=ctx.createLinearGradient(0,0,vertical?0:590,vertical?590:0);
   const edges=vertical?[.136,.19,.70,.76]:[.18,.255,.742,.809];
   edges.forEach((stop,index)=>mask.addColorStop(stop,index===0||index===3?'transparent':'black'));
   ctx.fillStyle=mask;ctx.fillRect(0,0,590,590)
  }
  plate=pad
 };
 bg.onerror=()=>{setTimeout(()=>{loadingPad=false},5000)};
 bg.src='lagoon/quiet-pad.webp'
}

// Queue compressed sheets ahead of the playhead. Decode only the current
// page and two successors, so the full timeline never occupies GPU memory.
function discard(i){
 const entry=pages.get(i);
 pages.delete(i);
 entry.img?.close?.()
}
async function decodeSheet(blob){
 if(typeof createImageBitmap==='function'){
  try{return await createImageBitmap(blob)}catch{}
 }
 const img=new Image(),url=URL.createObjectURL(blob);
 img.decoding='async';
 try{
  await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=reject;img.src=url});
  if(img.decode)await img.decode();
  return img
 }finally{URL.revokeObjectURL(url)}
}
function requestSheet(i,decode){
 let entry=pages.get(i);
 if(!entry){
  entry={};pages.set(i,entry);
  fetch('lagoon/royal-'+i+'.webp').then(res=>{
   if(!res.ok)throw Error('sheet unavailable');
   return res.blob()
  }).then(blob=>{entry.blob=blob}).catch(()=>retry(i,entry))
 }
 if(decode&&entry.blob&&!entry.pending&&!entry.img){
  entry.pending=true;
  decodeSheet(entry.blob).then(img=>{
   if(pages.get(i)!==entry){img.close?.();return}
   entry.img=img;entry.blob=null
  }).catch(()=>retry(i,entry))
 }
 return entry
}
function retry(i,entry){
 setTimeout(()=>{if(pages.get(i)===entry)discard(i)},2500)
}
const sheetIndex=n=>Math.floor(n/pageFrames);
function prepareFisher(t){
 const delta=min(.05,max(0,t-previousTime));previousTime=t;
 preparePad();
 const i=sheetIndex(poseNumber);
 const current=requestSheet(i,true);
 if(!plate||!current.img)return false;
 const depth=navigator.connection?.saveData?2:5;
 for(let j=1;j<=depth;j++)requestSheet((i+j)%crops.length,j<=2);
 for(const k of pages.keys())if(mod(k-i,crops.length)>depth)discard(k);
 // Quantize only the displayed pose. Keep the fractional time to avoid
 // duplicate frames when requestAnimationFrame timestamps vary by fractions of a ms.
 const proposal=mod(cursor+delta*fps,period);
 const n=Math.round(proposal)%period;
 if(pages.get(sheetIndex(n))?.img){
  cursor=proposal;poseNumber=n;playhead=n/fps
 }
 return true
}
function actionName(t){
 return t<25.6?'Fishing':t<38.4?'Bird':t<51.2?'Juggling':t<60.8?'Spyglass':t<70.4?'Tea':t<80?'Rope':t<89.6?'Plane':'Bubbles'
}
function groundEffects(){
 const t=playhead;
 const turned=gate(t,3.17,23.55,1.73),lifted=gate(t,5.96,20.58,1.21);
 const jump=clamp((t-38.4-9.83)/.49),rope=clamp((mod(t-72.96,.73)-.125)/.508),air=t>=72.96&&t<77.34?4*rope*(1-rope):4*jump*(1-jump);
 const step=gate(t,31,35.7,1.14)*6+gate(t,34.78,37.2,.87)*7;
 at(432+turned*8+step,518,0,1,.29);
 light(0,0,98+air*8,'#142904',.73-air*.29);light(0,-1,68,'#1e2203',.64-air*.36);end();
 if(lifted<1){
  at(513,510,-.52,1,.29);light(0,0,53,'#292101',.68*(1-lifted));end()
 }
 splash(t,627,407,9.16);
 if(t>9.7&&t<12.8)ripple(627,407,mod((t-9.7)*1.19),25,.34,.83);
 splash(t,626,407,12.4);splash(t,613,407,13.53);
 splash(t,624,413,18.66);
}
function fisher(){
 const index=sheetIndex(poseNumber),local=poseNumber%pageFrames;
 const [x,y,w,h]=crops[index];
 c.drawImage(pages.get(index).img,local%6*w,Math.floor(local/6)*h,w,h,316+x,230+y,w,h);
}
function monarch(t,dy,tap){
 const age=t-tap,joy=age<1.55?ease(age*7)*ease((1.55-age)*5):0;
 const cast=max(cycle(t,9,3.2,1.35),joy),left=cycle(t,9,6.65,1.3);
 visor(t,455,388+dy,12,3*cast-4*left+sin(t)*.8,-3*cast+1.5*left,joy);
 const x=519,y=363+dy;
 light(x,y,33+cast*22,'#24fff5',.38+.2*sin(3*t)+.38*cast);
 light(x-2,y-2,11+cast*6,'#faffff',.68+.23*sin(t*4));
 for(let i=0;i<5;i++){
  const a=TAU*(i/5+t*.31),r=18+cast*18;

  glint(x+r*cos(a),y+sin(a)*r*.42-cos(a)*6,1.6+cast*3,(.53+cast*.47)*ease((sin(a)+.6+cast*2)*3),'#caffff')
 }
 const p=mod(t-2.2,9)/2.45;
 if(p<1){
  const q=ease(p),k=sin(p*PI);
  glint(x-77*q,y-33*q-30*k,7*k,1,'#ecffff');
  light(441,331+dy,23,'#5ffffa',.6*cycle(t,9,4.6,.63))
 }
 light(466,445+dy,14,'#4effea',.21+.32*cast);
 glint(424,323+dy,7*cycle(t,5.7,2,.6));
 if(age<1.6){
  for(let i=0;i<19;i++){
   const u=clamp(age/(1.03+i%4*.17)),a=i*2.4,r=(42+i%5*14)*(1-(1-u)**2);
   glint(x+r*cos(a),y+r*sin(a)-u*33+54*u*u,(3+i%4)*(1-u),1,i%2?'#fff8a6':'#b3fffc')
  }
 }
}
function leaf(x,y,angle,size,t,flip=1){
 const wind=sin(t*1.72+x*.031)+.42*sin(t*3.25+y)+.26*sin(5*t+x);
 at(x,y,angle+.076*wind,size,size*flip);
 const blade='M0 0Q7 -19 26 -18Q43 -17 55 -4Q37 -7 25 1Q11 8 0 0';
 at(1,3);paint(blade,'#16350056');end();
 paint(blade,ramp(-18,4,'#d3e733','#9ac412','#5d9904','#316905'),'#52790a',.85);
 paint('M1 0Q27 -18 55 -4Q31 -11 2 1','#f2f77d');
 paint('M6 -10Q22 -25 44 -13Q26 -21 6 -10','#fff99d');
 paint('M16 -7L23 -15M24 -8L33 -14M13 -4L22 0M24 -7L31 -4',null,'#d2e44991',.85);
 oval(20,-12,6,1.9,'#fffe9980',null,1,-.36);end()
}
function sun(t,wide){
 at(wide?160:0,0);
 for(let i=0;i<3;i++){
  at(i*21,0,-.44-.08*i+.043*sin(.66*t+i*.44));
  c.globalAlpha=.13+.075*sin(t*.94+i);
  paint('M-4 0L8 0L47 336L-25 336Z',ramp(0,336,'#fff9a8','#fff29590','#fff48b00'));end()
 }
 for(let i=0;i<15;i++){
  const p=mod(i*.637+t*(.064+.009*(i%4))),k=sin(PI*p);
  const x=12+119*p+62*sin(i*57)+sin(t*.9+i)*9,y=p*275;
  light(x,y,6,'#fff488',.65*k);oval(x,y,k*(1+i%3*.5),k*1.5,'#fffab6')
 }
 end()
}
// A swallowtail with a hinged pair of wings. The wing beat slows during a perch.
function butterfly(t,x,y,scale,turn,rest){
 at(x,y,0,animalX,animalY);at(0,0,turn,scale);
 const beat=(1-rest)*sin(t*26)+rest*sin(t*3.1);
 for(let k of [-1,1]){
  at(0,0,0,k*(.68+.33*beat),1);
  paint('M0 1Q11 -1 14 9Q12 16 8 14L7 18L5 13Q1 13 0 1',ramp(1,16,'#ffdc47','#f87710','#b33713'),'#552006',1.8);
  paint('M1 4C-1 -5 5 -17 18 -18 Q23 -15 18 -5Q18 1 13 2Q9 6 1 4',ramp(-18,4,'#fff997','#ffce1a','#ff750f'),'#60280a',2);
  paint('M1 2L15 -12M2 2L17 -4M1 3L11 9',null,'#be511b',.9);
  oval(15,-13,2,2,'#fffdd3');oval(9,10,2.3,2.3,'#4d361a');oval(9,9.5,1.3,1.3,'#a2ffff');
  paint('M0 -4Q1 -9 5 -11',null,'#4d1b0c',1);end()
 }
 oval(0,1,2.25,7,'#482616');oval(0,-4,2.7,2.7,'#522e13');oval(-.7,-4.6,1.15,1.15,'#fff0a4');end();end()
}
// Flower centers are on the wide print. The lower two landings sit on
// the inner petals so that both are visible on a tall phone.
const stops=[
 [625,182,2.6,5.3,139,50],[683,734,3,4.8,-74,-96],
 [221,683,3.3,5.6,-86,44],[236,186,2.5,4.7,6,118],
 [667,243,2.2,4.5,-52,12],[683,734,2.7,5.2,71,75],
 [218,684,2.4,4.8,-126,-28],[240,254,2.9,5.1,0,-120]
];
const lap=stops.reduce((sum,v)=>sum+v[2]+v[3],0);
function visit(t){
 let p=mod(t+1.35,lap),i=0;
 while(i<stops.length-1&&p>=stops[i][2]+stops[i][3]){
  p-=stops[i][2]+stops[i][3];i++
 }
 const [ax,ay,perch,travel,bx,by]=stops[i],[cx,cy]=stops[(i+1)%stops.length];
 const f=ease((p-perch)/travel),k=sin(f*PI);
 const move=gate(p,perch-.25,perch+travel,.69);
 const x=mix(ax,cx,f)+bx*k+sin(t*3.65)*10*k;
 const y=mix(ay,cy,f)+by*k+sin(t*4.52)*9*k-7;
 const turn=atan2(cx-ax,ay-cy);
 const lean=.22*sin(t*.88)+.13*sin(t*2);
 const heading=lean+move*(turn+.35*sin(t*3));
 oval(x+3,y+6+9*move,11,4,'#47240342');
 butterfly(t,x,y,.93+.1*move,heading,1-move)
}
const openPool='M0 370Q390 220 875 379V536L723 548L656 525L635 560L628 459L580 456L574 484Q451 419 294 480L287 453L240 452L242 544L208 554L171 535L0 489Z';
const poolCut={
 home:'M0 370Q390 220 875 379V536L723 548L656 525L635 560L620 460L584 456L574 488L521 458L534 400L552 372L550 344L518 327L488 337L484 371L477 310L429 296L404 328L353 344L377 401L345 461L288 480L287 453L240 452L242 544L208 554L171 535L0 489Z',
 factions:'M192 377Q390 316 680 379V465L588 466L528 431L532 375L554 342L547 309L516 301L488 313L483 352L478 287L430 273L401 310L355 320L381 376L347 433L300 457L193 459Z',
 learn:'M150 263L223 241L198 307L169 530L147 514ZM653 248L798 301L792 378L701 502L682 375Z',
 battle:'M0 99Q206 13 540 108V800Q295 922 0 806Z'
};
function pool(t,kind){
 const battle=kind==='battle',home=kind==='home',learn=kind==='learn';
 c.save();c.clip(path(home&&painting?openPool:poolCut[kind]));

 const holes=battle?[]:home?[[179,451,43,21],[215,440,50,19],[643,344,78,28],[688,439,45,19],[754,389,34,13],[242,329,64,24]]:
 learn?[[170,322,38,14],[700,297,35,15],[780,343,47,20]]:
 [[235,446,37,13],[645,453,36,14],[619,386,63,22],[262,383,61,18]];
 for(const [x,y,a,b] of holes){c.beginPath();c.rect(-1,-1,880,1170);c.moveTo(x+a,y);c.ellipse(x,y,a,b,0,0,TAU);c.clip('evenodd')}
 if(home){
  shoal(t,270,406,79,34,.535,3.83,1.09,0);
  shoal(t,266,406,87,36,.535,3.17,.71,1);
  // The cast scatters the koi away from the bobber and the returning fish.
  const scatter=gate(playhead,9.07,21.65,1.63);
  shoal(t,631+101*scatter,407,71,46,-.48,4.12,1.02,1);
  shoal(t,662+81*scatter,436,61,58,.42,.25,.81,2)
 }else if(learn){
  shoal(t,182,385,39,105,.57,3,.78,0);
  shoal(t,703,370,33,80,-.73,.08,.87,1)
 }else if(!battle){
  shoal(t,283,423,78,19,.67,1.68,.88,1);
  shoal(t,603,420,65,17,-.7,1,.85,0)
 }
 // Broken crests refract the reflected sun. All strokes share the fish
 // mask, so they disappear beneath the lily pads, props and battle tiles.
 {
  const sources=battle?
   [[34,323,94,0],[481,669,117,3],[33,615,115,1.4],[516,405,94,4.8],[178,758,92,3.9],[392,178,82,2]]:
   home?[[292,393,83,0],[575,418,77,2.4],[216,505,79,1.4],[689,494,95,4],[347,346,72,3.3],[640,372,67,1]]:
   learn?[[196,418,53,1],[699,350,61,3]]:[[272,409,58,1],[607,427,67,3]];
  for(const [x,y,r,off] of sources){
   const p=mod(t+off,5.3+.41*sin(off));
   for(let j=0;j<3;j++){
    const f=(p-j*.48)/3.8;
    if(f<=0||f>=1)continue;
    const radius=r*(1-(1-f)**1.45);
    at(x+4*sin(t+off),y+2*cos(t+off),.03*sin(off+t),1,battle?.44:.26);
    c.globalAlpha*=sin(PI*f)**1.4*(.56-.1*j);
    for(let q=0;q<3;q++){
     const a=2.1*q+.43*sin(off+t*.79+j)+off;
     const b=a+1.59-.3*cos(off+q+t);
     c.beginPath();c.ellipse(0,2,radius,radius,0,a,b);
     c.strokeStyle='#08758997';c.lineWidth=3.5;c.stroke();
     c.beginPath();c.ellipse(0,0,radius,radius,0,a,b);
     c.strokeStyle='#affdf8';c.lineWidth=2.55;c.stroke();
     c.beginPath();c.ellipse(0,0,radius,radius,0,a+.3,a+.68);
     c.strokeStyle='#fffedb';c.lineWidth=3.1;c.stroke()
    }
    end()
   }
  }
  for(let i=0;i<(battle?34:21);i++){
   const x=(battle?540:875)*mod(.615*i)+7*sin(i+t*.85);
   const y=(battle?183:302)+(battle?601:218)*mod(i*.341)+2.4*sin(i+t*1.38);
   const w=6+9*(1+sin(t+i*7)),f=pow(.5+.5*sin(t*1.82+i*17.3),3);
   c.save();c.globalAlpha*=f*.52;
   bend(x-w,y,x+w,y-.6,x+4,y+3.6,1.65,'#afffff');
   bend(x-w*.65,y+4,x+w*.38,y+4,x,y+5,1.2,'#fffbd4');end()
  }
 }
 const points=battle?[[55,223],[24,348],[31,556],[468,465],[531,322],[411,734],[113,711],[484,667]]:
 home?[[277,388],[312,405],[571,424],[615,405],[327,452],[196,388],[670,493],[373,313],[688,395]]:
 learn?[[197,267],[686,354],[176,398],[728,392]]:[[285,420],[593,421],[319,389],[674,413]];
 for(const [x,y,when] of splashes){
  const age=t-when;
  if(age<0||age>1.8)continue;
  for(let i=0;i<3;i++){
   const k=(age-.17*i)/1.4;
   if(k>0&&k<1)ripple(x,y,k,67,.39,.89);
  }
  if(age<.42){
   const u=age/.42;
   for(let j=-2;j<=2;j++){
    const height=(1-u)*u*(55+14*cos(j*4));
    oval(x+u*j*12,y-height,1.8*(1-u),3*(1-u),'#eaffff')
   }
  }
 }
 points.forEach(([x,y],i)=>{
  const k=pow(.5+.5*sin(t*(1.45+.23*(i%4))+i*4),4);
  glint(x+sin(t+i)*4,y+2*cos(t*1.4+i),3+6*k,k*.88)
 });
 end()
}
function beetle(t,x,y,heading,s){
 at(x,y,0,animalX,animalY);at(0,0,heading,s);
 oval(-1,2,13,9,'#14330b45');
 for(let side of [-1,1]){
  for(let i=-1;i<=1;i++){
   at(i*6,side*6,sin(t*16+PI*i+side*1.57)*.6,1,side);
   paint('M0 0L1 4L-1 5',null,'#382118',1.55);end()
  }
  at(8,side*3,0,1,side);
  paint('M1 0Q4 0 6 3',null,'#302423',1);
  oval(6,3,1.25,1.25,'#26160f');end()
 }
 oval(7,0,6,6,'#281e19');
 for(let k of [-1,1])oval(10,k*3,1.45,1.45,'#ffecb0');
 oval(-2,0,10,8.7,ramp(-9,9,'#ffb154','#ff360f','#b4190c'),'#5c2109',1.35);
 paint('M-12 0L7 0',null,'#561e10',1.2);
 for(let k of [-1,1]){oval(1,k*4,2,1.9,'#301b17');oval(-6,k*3.5,1.65,1.55,'#361f17')}
 oval(-2,-5,3.6,1.6,'#fff9cda9',null,1,.24);end();end()
}
function arena(t,now){
 const dry=['tool-shed','old-oak'].includes(document.body.dataset.relayArena);
 if(!dry&&budget<=1.25){
  // Keep moving wakes and touch rings on slower devices without compositing
  // the extra full-screen layer for reflected light.
  for(const [x,y,stamp] of splashes){
   const a=(t-stamp)/.95;
   if(a>=0&&a<1)ripple(x,y,a,51,.49,.9)
  }
  for(let i=0;i<4;i++){
   const u=mod(.39*t+i*.31);
   ripple(i%2?509:37,250+i*143,u,52,.47,.54)
  }
 }else if(!dry&&glow&&now-lastGlint>=65){
  const front=c;c=glow;
  c.clearRect(0,0,540,1167);sun(t,false);pool(t,'battle');
  c=front;lastGlint=now
 }
 // Wildlife and the pads share the board's coordinate system.
 const ax=animalX,ay=animalY;
 animalX=animalY=1;
 try{Pond.paint(c,art,now,koi,butterfly)}finally{animalX=ax;animalY=ay}
}
// Drifting snow, spores, falling leaves and tiny sparks stay in the scene
// behind each faction's general and the two navigation arrows.
function realm(t,id){
 for(let i=0;i<24;i++){
  const p=mod(t*(.11+.018*(i%5))+i*.638),a=i*14.171;
  const x=540*mod(i*.382)+sin(a+t)*12;
  if(x>197&&x<343)continue;
  c.save();c.globalAlpha=sin(PI*p)*.88*ease((abs(x-270)-73)/24);
  if(id==='frost'){
   const y=p*204;
   oval(x,y,1+i%3,1+i%3,'#f4ffff');if(i%3===0)glint(x,y,5,.87,'#dfffff')
  }else if(id==='squirrels'){
   if(i%3===0)leaf(x,p*204,a+t,.25,t,sin(t+a))
  }else if(id==='aliens'){
   const y=202-p*203;
   light(x,y,11,'#ffe4ff',.84);oval(x,y,1.5,1.5,'#fff7ef')
  }else{
   const y=200-p*158;
   glint(x,y,3.6,.88,i%2?'#85fff8':'#ffeb7e')
  }
  end()
 }
}
function menu(t,kind,tap){
 if(kind==='home'&&painting)c.drawImage(plate,199.82,209.54,475.37,475.51);
 if(kind!=='decks')sun(t,true);
 if(kind==='decks'){
  at(-65,0,0,.42);sun(t,true);end();fountain(t,347,47,.49);glint(195,16,6*cycle(t,4,1.2,.65));return
 }
 if(kind!=='factions')pool(t,kind);
 const home=kind==='home',learn=kind==='learn';
 if(home){
  fountain(t,241,280,1);if(painting)groundEffects();
  leaf(149,575,-.37,.94,t);leaf(722,548,3.26,.9,t,-1);
  leaf(155,130,-.28,.98,t);leaf(720,146,3.15,.88,t,-1);
  ripple(645,355,mod(t*.42),77,.18,.47);
  visit(t);
  glint(693,667,6*cycle(t,4.3,2,.48));
  glint(315,786,8*cycle(t,6.3,1.12,.59));
 }else if(learn){
  fountain(t,235,194,.83);
  const step=mod(t,6)/2,idx=Math.floor(step);
  const [x,y]=[[496,393],[533,343],[567,393]][idx],power=sin(PI*mod(step));
  visor(t,375,358,13.3,3.1*power,idx===1?-2*power:2*power,0,1.09);
  light(x,y,37,'#fff562',power*.59);glint(x-9,y-10,7*power,.88);
  glint(482,358,5+2*sin(t*4),.78);
  leaf(142,567,.08,.94,t);leaf(737,550,3.07,1,t,-1)
 }else{
  // Tiny electrical sparks instead of water over the Circuit workshop.
  for(let i=0;i<10;i++){
   const p=mod(t*.27+i*.319);
   glint((i%2?614:259)+22*sin(i*4+t),522-182*p,4*sin(PI*p),.9,i%2?'#83fffc':'#fff29e')
  }
  light(289,668,24,'#d597ff',.55+.32*sin(t*2.8));
  for(let i=0;i<6;i++){
   const p=mod(.36*t+i*.317);glint(246+sin(i*4+t*.56)*46,690-61*p,3.6*sin(PI*p),.9,'#ffe0ff')
  }
  glint(307,911,6*cycle(t,3.8,1,.8),1,'#c2ffff');
  glint(331,801,5*cycle(t,5.2,2,.61));
  leaf(163,716,-.37,.83,t);leaf(718,745,3.62,.64,t,-1)
 }
 glint(437,home?51:learn?62:39,10*cycle(t,5.45,1,.67));
}
const root=document.querySelector('#modal-root');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
// The slow light patterns have a separate paint budget from feet and wakes.
const glints=document.createElement('canvas');
glints.setAttribute('aria-hidden','true');
glints.className='living-garden';
const glow=glints.getContext('2d');
let lastGlint=-100,budget=2,samples=0,late=0;
const art=document.createElement('canvas');
art.setAttribute('aria-hidden','true');
art.className='living-garden';
c=art.getContext('2d');
// A small foreground surface decouples high-refresh character animation from
// the cost of repainting the entire garden. Use native atlas resolution.
const actor=document.createElement('canvas');
actor.width=360;actor.height=328;actor.setAttribute('aria-hidden','true');
actor.style.cssText='position:absolute;display:block;pointer-events:none;max-width:none;max-height:none;z-index:0;will-change:transform;'+
 'left:'+(-31.067+162.134*316/875)+'%;top:'+23000/1167+'%;width:'+162.134*360/875+'%;height:'+32800/1167+'%';
const stage=actor.cloneNode();
let legacy=false,releaseTimer=0;
const player=createPlayer(stage,()=>{
 legacy=true;player.surface.replaceWith(actor);previousTime=time;playhead=25.6;drawnPose=-1
},(id,stamp)=>{
 playhead=id/120;
 meter?.(actionName(playhead),id,stamp)
});
const foreground=actor.getContext('2d');
foreground.setTransform(1,0,0,1,-316,-230);
foreground.lineJoin=foreground.lineCap='round';
let painting=false,backdropFrame=-1,drawnPose=-1;
let animalX=1,animalY=1;
const splashes=[];
let scene='',host=null,frame=0,last=0,time=0,tap=-10,ratio=1;
function measure(){
 const width=art.clientWidth,height=art.clientHeight;

 if(!width||!height)return;
 const pixels=scene==='home'?340000:scene==='battle'?1270000:1750000;
 if(scene==='battle'&&glow){
  glints.hidden=budget<=1.25;
  glints.style.display=glints.hidden?'none':'block';
  const scale=min(1.15,Math.sqrt(420000/(width*height)));
  glints.width=Math.round(width*scale);glints.height=Math.round(height*scale);
  glow.setTransform(glints.width/540,0,0,glints.height/1167,0,0);
  glow.lineJoin=glow.lineCap='round';lastGlint=-100
 }
 const d=min(scene==='battle'?budget:2,devicePixelRatio,Math.sqrt(pixels/(width*height)));
 backdropFrame=-1;
 const w=Math.round(width*d),h=Math.round(height*d);
 if(art.width!==w)art.width=w;
 if(art.height!==h)art.height=h;
 const sx=w/(scene==='home'?575:scene==='decks'?390:scene==='battle'||scene==='realm'?540:875),sy=h/(scene==='home'?850:scene==='decks'?91.64:scene==='realm'?202.5:1167);
 c.setTransform(sx,0,0,sy,scene==='home'?-150*sx:0,0);c.lineJoin=c.lineCap='round';
 ratio=sy/sx;animalX=min(1,ratio);animalY=min(1,1/ratio)
}
const size=new ResizeObserver(measure);
// Optional, local-only frame pacing meter. Counts changed canvas frames,
// including sheet waits in elapsed time. No network reporting.
function frameMeter(){
 if(new URLSearchParams(location.search).get('fps')!=='1')return null;
 const el=document.createElement('pre');el.id='relay-fps';
 el.style.cssText='position:fixed;z-index:2147483646;top:env(safe-area-inset-top,0px);left:0;margin:0;padding:6px;background:#11241bef;color:white;font:bold 12px/15px monospace;pointer-events:none';
 document.body.append(el);
 const rows=new Map();
 let start=0,stamp=0,prev=0,lastPose=-1,label='',draws=0,maxGap=0,misses=0,round=0;
 return (name,n,now=performance.now())=>{
  if(!name){prev=stamp=0;lastPose=-1;return}
  if(!prev){start=prev=now;draws=misses=maxGap=0;label=name}
  if(n===lastPose)return;
  const gap=now-prev;prev=now;lastPose=n;
  if(gap>45)misses++;
  maxGap=Math.max(gap,maxGap);
  if(name!==label){
   const dur=(now-start)/1000;
   rows.set(label,label.padEnd(9)+' '+(draws/dur).toFixed(1)+' fps  '+Math.round(maxGap)+'ms  '+misses);
   start=now;draws=misses=maxGap=0;label=name;round++;stamp=0;
  }
  draws++;
  if(now-stamp>500){
   stamp=now;
   el.textContent='RELAY '+(legacy?'sheets':player.threaded?'worker':'motion')+' · '+label+' · '+((now-start)/1000).toFixed(1)+'s · '+Math.round((draws-1)*1000/Math.max(now-start,1))+' fps\nCompleted    avg     worst   >45ms\n'+Array.from(rows.values()).join('\n')
  }
 }
}
const meter=frameMeter();
function animate(now){
 frame=requestAnimationFrame(animate);
 if(scene!=='home'&&last&&now-last<1000/60-1)return;
 // Drop only the pond resolution on sustained missed frames, never the controls or units.
 if(scene==='battle'&&last&&devicePixelRatio>1&&budget>1.25){
  if(now-last>24&&now-last<120)late++;
  if(++samples===48){
   if(late>12){budget=budget>1.6&&late<25?1.55:1.25;measure()}
   samples=late=0
  }
 }
 if(last)time+=min(.064,(now-last)/1000);
 last=now;
 if(scene==='home'){
  let ready=false;
  if(!legacy){
   preparePad();const dt=time-previousTime;previousTime=time;
   const id=plate?player.tick(dt):-1;
   ready=id>=0;
   if(ready!==painting)player.surface.style.visibility=ready?'visible':'hidden'
  }
  if(legacy){
  ready=prepareFisher(time);
  if(ready&&drawnPose!==poseNumber){
   const background=c;c=foreground;
   c.clearRect(316,230,360,328);
   try{fisher()}finally{c=background}
   drawnPose=poseNumber;
   meter?.(playhead<25.6?"Fishing":playhead<38.4?"Bird":"Juggling",poseNumber)
  }
  }
  const tick=Math.round(time*30);
  if(backdropFrame===tick&&painting===ready)return;
  painting=ready;backdropFrame=tick
 }
 c.clearRect(0,0,880,1170);
 if(scene==='realm')realm(time,host.dataset.realm);
 else if(scene==='battle')arena(time,now);else menu(time,scene,tap)
}
function sync(){
 const plane=root.querySelector('.home-art-plane'),decks=root.querySelector('.dc-hero');
 const battle=!root.querySelector('.overlay')&&document.body.matches('.illustrated,.puzzle-play,.board-focus,.replaying,.paid-deployment,.assault,.learning-match');
 const banner=root.querySelector('.realm-header');
 const target=plane||decks||banner||(battle?document.body:null);
 const kind=plane?(plane.dataset.approvedSecondary||'home'):decks?'decks':banner?'realm':'battle';
 const stop=document.hidden||reduce.matches||document.body.classList.contains('reduced-motion')||(kind==='home'&&['tool-shed','old-oak'].includes(plane?.dataset.arenaTheme));
 if(host!==target||stop||!target||scene!==kind){
  if(scene==='home'){
   meter?.(null);player.pause();player.surface.remove();actor.remove();clearTimeout(releaseTimer);releaseTimer=setTimeout(()=>player.close(),15000);foreground.clearRect(316,230,360,328);
   painting=false;drawnPose=backdropFrame=-1;
   for(const i of pages.keys())if(i!==sheetIndex(poseNumber))discard(i)
  }
  if(scene==='battle'){Pond.stop();glints.remove();samples=late=0}
  cancelAnimationFrame(frame);frame=last=0;size.disconnect();art.remove();host=null;
  if(!target||stop)return;
  host=target;scene=kind;time=0;tap=-10;previousTime=0;splashes.length=0;
  // The shared canvas may keep its dimensions across screens. Clear its old
  // pixels before reparenting, rather than painting a stale scene for one frame.
  art.width=art.width;
  // Match the full painting, including the bleed on short and wide screens.
  const layout=battle?'position:fixed;top:0;left:0;width:100%;height:'+
   (document.documentElement.classList.contains('standalone')?'calc(100vh + var(--safe-top,0px) * .7)':'100%')+';z-index:0':
   decks||banner?'position:absolute;inset:0;width:100%;height:100%;z-index:'+(banner?-1:1):
   kind==='home'?'position:absolute;top:0;left:'+(-31.067+162.134*150/875)+'%;width:'+162.134*575/875+'%;height:'+85000/1167+'%;z-index:0':
   'position:absolute;top:0;left:-31.067%;width:162.134%;height:100%;z-index:0';
  art.style.cssText=layout+';display:block;pointer-events:none;max-width:none;max-height:none;user-select:none';
  if(battle){
   art.style.willChange='transform';
   const app=document.getElementById('app');
   glints.style.cssText=art.style.cssText;
   host.insertBefore(glints,app);host.insertBefore(art,app)
  }else host.append(art);
  if(scene==='home'){clearTimeout(releaseTimer);player.surface.style.visibility='hidden';host.append(legacy?actor:player.surface)}
  measure();size.observe(art)
 }
 if(!frame)frame=requestAnimationFrame(animate)
}
function react(e){
 if(!host||!poolCut[scene]||e.target.closest('button,details,.garden-dock')||host.querySelector('details[open]'))return;
 const box=art.getBoundingClientRect();
 const x=(scene==='home'?150:0)+(scene==='battle'?540:scene==='home'?575:875)*(e.clientX-box.left)/box.width,y=(scene==='home'?850:1167)*(e.clientY-box.top)/box.height;
 if(scene==='home'&&x>332&&x<558&&y>291&&y<544)return;
 if(y<140||y>810)return;
 splashes.push([x,y,time]);if(splashes.length>4)splashes.shift()
}
if(c){
 new MutationObserver(sync).observe(root,{childList:true,subtree:true,attributes:true,attributeFilter:['data-arena-theme']});
 new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['class']});
 document.addEventListener('visibilitychange',sync);reduce.addEventListener('change',sync);
 document.addEventListener('pointerdown',react,{passive:true});sync()
}
