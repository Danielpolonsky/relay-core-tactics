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
// The lobby Mechanarch. The original helmet and scarf are separate rigid
// pieces here. The shoulder, elbow, cuff and fingers are drawn in depth order.
const portrait=new Image();
portrait.src=new URL('./lagoon/home-wide.webp',import.meta.url).href;
const brass='#7d3e10',chestnut='#633214',ivory='#ffedbe';
const mix=(a,b,f)=>a+(b-a)*f;
const gate=(v,a,b,w=.55)=>ease((v-a)/w)*ease((b-v)/w);
function stroke(x,y,u,v,w,color){
 c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.lineWidth=w;c.strokeStyle=color;c.stroke()
}
function bend(x,y,u,v,bx,by,w,color){
 c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(bx,by,u,v);c.lineWidth=w;c.strokeStyle=color;c.stroke()
}
function enamel(x,y,r,inks){
 return colors(c.createRadialGradient(x-r*.34,y-r*.52,r*.06,x,y,r),inks)
}
function metal(a,b){return ramp(a,b,'#b26015','#ffce34','#fff8af','#ed9716','#a7530a')}
function bead(x,y,r,inks,edge=brass){
 oval(x,y,r,r,enamel(x,y,r,inks),edge,1.1);oval(x-r*.32,y-r*.45,r*.22,r*.13,'#fffbe9b5',null,1,-.48)
}
const teal=['#ecfff8','#24ecdb','#068a91','#034657'],amber=['#ffffcb','#ffd743','#fe9210','#a8480b'];
const pearl=['#fffef4','#fff0cb','#e7b87c','#99602d'];
const helmet='M383 410L383 393L379 388L380 382Q364 369 362 356Q364 354 371 360L367 348Q366 344 370 345L381 349L381 352Q388 356 391 357L395 338L390 336L394 326L406 330L404 335L416 339L425 326L422 324L426 320L424 319L433 304Q435 302 437 306L445 314L444 316L453 325L453 330L459 335L464 330L462 328L470 322Q473 322 475 334L473 335Q477 345 473 355Q477 358 476 364Q485 370 488 386Q493 395 487 404Q466 427 420 416Z';
const scarf='M358 432Q360 409 389 406Q419 403 439 419L448 428L455 422Q458 418 465 421L470 425Q476 410 492 400Q505 413 494 429L486 459L369 452Z';
// Render the water visible through the gaps in the moving crown once.
// A soft border blends the reflections into the surrounding pool.
let behind;
function pondBehindHelmet(){
 if(!behind){
  behind=document.createElement('canvas');behind.width=314;behind.height=276;
  const g=behind.getContext('2d');
  g.setTransform(2,0,0,2,-688,-582);
  g.lineJoin='round';g.fillStyle=g.strokeStyle='#fff';
  // Use a rounded matte, never the jagged silhouette of the crown.
  g.shadowColor='white';g.shadowBlur=15;g.lineWidth=4;
  const matte=path('M358 350 Q359 341 384 338 Q401 316 420 313 Q433 294 451 311 Q480 314 479 349 L494 400 Q472 429 383 415 Z');
  g.fill(matte);g.stroke(matte);
  g.shadowBlur=0;g.globalCompositeOperation='source-in';
  const {naturalWidth:w,naturalHeight:h}=portrait;
  g.drawImage(portrait,w*309/875,h*299/1167,w*46/875,h*122/1167,344,291,157,138)
 }
 c.drawImage(behind,344,291,157,138)
}
function head(t,pose,joy){
 const {roll,dx,dy,lx,ly,lids,smile}=pose;
 const ready=portrait.complete&&portrait.naturalWidth;
 if(ready){
  c.save();
  c.clip(path('M345 336L375 333L384 314L420 315L432 294L464 308L480 310L482 365L490 377L495 399L477 428L381 413Z'));
  pondBehindHelmet();
  oval(437,420,52,24,ramp(395,443,'#301d0e','#8c5525','#dc9d50'));
  oval(474,412,15,10,ramp(402,422,'#805128','#d3a66d','#f2daaa'),null,1,-.6);
  end()
 }
 at(437+dx,413+dy,roll);c.translate(-437,-413);
 if(ready)oval(444,394,46,28,ramp(366,422,'#ffe9b3','#f6d09d','#9f6735','#633c1f'));
 if(ready){
  c.save();c.clip(path(helmet));c.drawImage(portrait,0,0,875,1167);end()
 }
 visor(t,455,388,12,lx,ly,max(joy,smile),1,lids);
 light(441,331,18,'#55fffd',.22+.13*sin(2*t));
 glint(421,323,6*cycle(t,5.45,2,.66));
 end();
 if(ready){
  c.save();c.clip(path(scarf));c.drawImage(portrait,0,0,875,1167);end()
 }
}
function sleeve(x,y,u,v,r){
 const n=Math.hypot(u-x,v-y);
 at(x,y,atan2(v-y,u-x));
 const cloth=ramp(-r,r,'#00372e','#026359','#059889','#36c2a6','#00655b','#003527');
 stroke(0,0,n,0,r*2+1.35,'#483314');stroke(0,0,n,0,r*2,cloth);
 oval(n*.35,0,r*.37,r,null,'#00372e72',1.3);
 oval(n*.48,r*.37,n*.39,1.3,'#befff888');end()
}
function arm(x,y,w,pose,angle,drawHeld){
 if(w<.015)return;
 const ax=393,ay=440;
 // Bend toward the outside of the cloak. As the wrist approaches the shoulder
 // more of the arm points toward the viewer and the forearm foreshortens.
 const dist=Math.hypot(x-ax,y-ay),bendBy=Math.sqrt(max(0,54*54-dist*dist/4));
 const ex=(ax+x)*.5-bendBy*.64,ey=(ay+y)*.5+bendBy*.51;
 const r=atan2(y-ey,x-ex);
 c.save();c.globalAlpha*=ease(w*4);
 oval(386,447,21,13,'#38190945');
 sleeve(ax,ay,ex,ey,11.2);
 if(portrait.complete&&portrait.naturalWidth){c.save();c.clip(path('M358 428Q362 408 390 406Q427 404 447 432L438 439Q405 431 369 441Q359 441 358 428'));c.drawImage(portrait,0,0,875,1167);end()}
 bead(ex,ey,11.6,amber);
 sleeve(ex,ey,x,y,9.4);
 at(x,y,r);
 for(const j of [-18,-13]){
  stroke(j,-10,j,10,6.4,chestnut);stroke(j,-10,j,10,5,metal(-11,11))
 }
 end();
 drawHeld();
 at(x,y,angle, .66+.34*w);
 const cream=enamel(0,-1,16,pearl);
 if(pose==='open'||pose==='point'){
  for(let i=-1;i<2;i++){
   const h=pose==='point'&&i!==1?-5:-16+abs(i)*3;
   stroke(i*5,1,i*7,h,9.2,'#965e32');stroke(i*5,1,i*7,h,8.2,ramp(-17,3,'#fffdf1','#ffe1a8','#b96e30'))
  }
 }
 oval(0,2,12.4,11.8,cream,'#935626',.85);
 if(pose==='grip'){
  for(let i=0;i<3;i++){
   const Y=i*6-5;
   oval(-4,Y,9.2,4.8,ramp(Y-5,Y+5,'#fffdef','#ffe4b2','#cb8f52'),'#965625',.71)
  }
 }
 oval(8,1,5.9,8,enamel(7,-1,9,pearl),'#9e6a37',.75,-.65);end();end()
}
// Timings are in seconds of visible lobby time. A shuffled bag gives every
// routine a turn before any repeats, even after a trip to another menu.
const acts={wave:4.1,fish:12,scratch:4.7,look:5.6,tea:6.4,orbits:6.5,bubbles:7.2,
 nap:7.4,book:7,salute:4.2,scope:6.2,watch:5.4,flower:6.8,whistle:5.6,coin:5.7,plane:6.4};
let queue=[],current='',started=0,until=0,previous='';
function refill(){
 const first=!previous;
 const bag=Object.keys(acts).filter(k=>!first||!['wave','fish','scratch','look'].includes(k));
 for(let i=bag.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));
  [bag[i],bag[j]]=[bag[j],bag[i]]
 }
 if(bag[0]===previous)bag.push(bag.shift());
 queue=first?['wave','fish','scratch','look',...bag]:bag
}
function nextAct(t){
 if(!queue.length)refill();
 current=queue.shift();previous=current;started=t;until=t+acts[current]+.85+Math.random()*1.15
}
function poseAt(t,name,u){
 const duration=acts[name]||0,w=gate(u,0,duration,.7),k=gate(u,.62,duration-.58,.42);
 const a=sin(u*2.5),b=sin(u*5.8);
 const p={x:348,y:397,roll:0,dx:0,dy:0,lx:0,ly:0,lids:0,smile:0,angle:0,
  hand:'grip',w,k,u,name,duration};
 switch(name){
 case 'wave':
  Object.assign(p,{x:342+10*b,y:389+4*a,hand:'open',angle:-.3+.48*b,roll:.1,smile:k});break;
 case 'scratch':
  Object.assign(p,{x:393+3*b,y:371+5*sin(u*10),hand:'point',angle:.55+.25*b,roll:.14,dx:3,lx:-5,ly:-3});break;
 case 'look':{
  const scan=-gate(u,.28,2.69,.47)+gate(u,2.55,5.37,.6);
  Object.assign(p,{noArm:true,dx:scan*5,lx:scan*6,ly:-2.4*a,roll:scan*.13,dy:2*a});break}
 case 'fish':{
  const draw=gate(u,.6,1.86,.49),pull=gate(u,6.9,10.35,.55),dip=pulse(u-6.85,.32);
  Object.assign(p,{x:340+21*draw+15*pull,y:420-29*draw-38*pull+6*dip+2*a,roll:-.10+.22*pull,
   lx:-6,ly:4-8*pull,dy:dip*5,smile:gate(u,8.5,10.55,.55),angle:-.25});break}
 case 'tea':{
  const sip=gate(u,1.67,4.8,.87);
  Object.assign(p,{x:357+66*sip,y:425-14*sip,roll:.07-.13*sip,lx:-4,ly:5,lids:sip,smile:gate(u,4.65,6,.4)});break}
 case 'orbits':Object.assign(p,{x:338+6*a,y:418+5*a,hand:'open',angle:-1.24,roll:.1*a,lx:-5+2*a,ly:-3});break;
 case 'bubbles':Object.assign(p,{x:366+4*a,y:422+5*a,roll:-.09,lx:-5,ly:-3+2*a});break;
 case 'nap':{
  const sleep=gate(u,.44,6.15,.9),wake=pulse(u-6.34,.38);
  Object.assign(p,{noArm:true,roll:-.15*sleep+.14*wake,dy:(7+1.8*a)*sleep-7*wake,lids:sleep,ly:4*sleep});break}
 case 'book':Object.assign(p,{x:362,y:458+1.8*a,roll:-.07,ly:5,lx:-3+3*(mod(u*.86)*2-1),dy:3});break;
 case 'salute':Object.assign(p,{x:406,y:371,angle:1.09,hand:'open',roll:.11,dy:-3,smile:k});break;
 case 'scope':Object.assign(p,{x:402,y:392+6*a,roll:.08*a,lx:-6,ly:1.6*a});break;
 case 'watch':Object.assign(p,{x:363,y:425,roll:-.12,lx:-6,ly:4,dy:4});break;
 case 'flower':Object.assign(p,{x:343,y:437,roll:-.08,smile:gate(u,3.6,6,.68),lx:-5,ly:-2});break;
 case 'whistle':Object.assign(p,{x:392,y:407+2*b,roll:.09*a,lids:.92,dy:2*b});break;
 case 'coin':{
  const toss=sin(PI*mod((u-1.1)/1.6));
  Object.assign(p,{x:347,y:418+7*(1-toss),angle:-1.18,hand:'open',lx:-6,ly:3-9*toss,roll:-.12*toss});break}
 case 'plane':{
  const back=gate(u,1.07,2.8,.6),send=gate(u,2.37,4,.38);
  Object.assign(p,{x:355+44*back-29*send,y:419-26*back-15*send,angle:-.9,hand:'open',lx:-6,ly:-3,roll:.11*back-.13*send});break}
 }
 p.roll=p.roll*w+.021*sin(t*2.09);p.dx*=w;p.dy=p.dy*w+1.3*sin(t*2.09);
 p.lx=p.lx*w+(1-w)*2*sin(1.9*t);p.ly*=w;p.lids*=w;
 p.x=mix(386,p.x,w);p.y=mix(451,p.y,w);
 return p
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
function angling(t,{x,y,u,k}){
 if(!k)return;
 const back=gate(u,.61,2,.58),bite=pulse(u-6.94,.26),lift=gate(u,7,10.94,.8);
 const launch=ease((u-1.51)/.9),reel=ease((u-7.2)/1.23);
 const theta=-2.54+.89*back+.68*lift-.085*bite+.018*sin(t*3.5);
 const a=x+116*cos(theta)*k,b=y+116*sin(theta)*k;
 const tx=a-7*k,ty=b+(9+8*bite)*k;
 const endX=mix(tx,269,launch*(1-reel))+4*sin(4*u)*k;
 const endY=mix(ty+52*k,412+2.2*sin(u*4)+7*bite,launch*(1-reel))-39*sin(PI*launch);
 bend(tx,ty,endX,endY,(tx+endX)/2-9*k,ty+21*k,2,'#1252578c');
 bend(tx,ty,endX,endY,(tx+endX)/2-9*k,ty+21*k,1.15,'#fff8ca');
 for(const [color,width] of [[chestnut,5],['#f6ba48',3],['#ffe69b',1]]){
  bend(x,y,tx,ty,mix(x,tx,.55)+7*k,mix(y,ty,.55)-(26+12*bite)*k,width*k,color)
 }
 at(x,y,theta,k);
 stroke(-22,0,21,0,10,brass);stroke(-21,0,20,0,7,metal(-4,4));
 for(let j=-19;j<21;j+=6)stroke(j,-3,j+2,3,1.35,'#95421e');
 bead(14,-10,8,amber);bead(14,-10,4,teal);end();
 at(endX,endY,0,k);
 stroke(0,-12,0,0,2,chestnut);
 oval(0,-4,6,7,ramp(-11,3,'#fffbd5','#fbfaf2','#f44d14','#c42a09'),brass,.8);
 stroke(-5,-4,5,-4,1.8,'#f7501e');oval(-2,-8,1.8,1,'#ffffda');end();
 splash(u,269,412,2.29);splash(u,269,412,6.8);
 if(u>2.4&&u<7.2)ripple(269,413,mod(u*.91),25,.3,.94);
 // A little sunfish takes the bait, clears the surface, then splashes back in.
 const f=(u-7.05)/1.45;
 if(f>0&&f<1){
  const X=272+41*f,Y=417-97*4*f*(1-f);
  at(X,Y,atan2(-1+2*f,.26),.97*gate(f,0,1,.11));
  paint('M-11 0Q-30 -17 -26 -6L-23 0L-26 10Q-22 11 -11 1',metal(-9,11),brass,1.3);
  paint('M-9 -6Q-8 -16 6 -12L10 -5','#ffac14',brass,1.1);
  oval(0,0,16,10,ramp(-10,10,'#ff9834','#ff6514','#ffad22','#fff5b9'),brass,1.1);
  paint('M-6 -9Q-2 0 -5 8L1 9Q5 1 0 -10','#fff9d4');
  oval(9,-2,4.5,4.5,'#fff9c4');oval(10,-2,3,3,'#341c15');oval(11,-3,1,1,'white');
  oval(-5,3,6,2,'#ffd140',brass,.7,-.44);end()
 }
 splash(u,313,418,8.44)
}
function cup(t,{x,y,k,u}){
 const sip=gate(u,1.67,4.8,.87);
 at(x+19*k,y-5*k,.41*sip,k);
 oval(-17,2,9,9,null,brass,6);oval(-17,2,9,9,null,'#ffe9ab',3.5);
 paint('M-17 -8L-13 10Q0 21 13 10L17 -8Z',ramp(-9,15,'#ffe788','#fff9da','#f3d49a','#be7536'),brass,1.2);
 oval(0,-8,17,5,'#ab5116','#ffd347',2);
 oval(-3,-7,7,1.3,'#ffbe6d');
 stroke(-12,9,12,9,2,'#ba7723');bead(0,2,5,teal);
 for(let i=0;i<3;i++){
  const p=mod(t*.72+i/3);
  c.save();c.globalAlpha*=sin(p*PI)*.85;
  bend(-6+i*6,-10-30*p,i*6-6,-21-30*p,sin(t*5+i)*12,-16-30*p,2.4,'#fff9d7');end()
 }
 end()
}
function handbook(t,{x,y,k}){
 at(x+35*k,y-8*k,.09,k);
 const cover='M0 -15Q-20 -25 -37 -19L-32 15Q-10 14 0 22Q13 15 35 18L39 -18Q14 -21 0 -15Z';
 paint(cover,ramp(-19,19,'#33cdb1','#01776f','#064841'),brass,3);
 paint(cover,null,'#ffbd2d',1.45);
 paint('M-35 -19Q-18 -29 0 -18Q13 -26 36 -18L0 -13Z','#ffefb9','#ac7530',.9);
 const p=mod(t*.65);
 at(0,-16,-PI*(1-p));
 paint('M0 0Q10 -3 26 0L23 -4Q9 -8 0 0','#fff8cb','#b68844',.8);end();
 stroke(0,-14,0,20,3,metal(-15,22));bead(20,-1,8,amber);bead(20,-1,4,teal);
 for(let i=0;i<3;i++)stroke(-27,-7+6*i,-8,-5+6*i,1.7,'#ecc973');
 end()
}
function scope({x,y,k}){
 const h=mix(x,442,k),v=mix(y,388,k);
 at(h,v,atan2(v-y+5,40),k);
 for(let i=0;i<3;i++){
  const r=8+i*3,j=-30*i;
  stroke(j,0,j-32,0,2*r+2,chestnut);
  stroke(j,0,j-32,0,2*r,i===1?metal(-r,r):ramp(-r,r,'#092f3c','#37dcca','#0a655d','#002e2e'));
  oval(j,0,4,r+2,metal(-r,r),brass,.95)
 }
 oval(-91,0,8,18,metal(-18,18),brass,1.6);oval(-94,0,6,14,enamel(-94,0,14,teal),'#044048',1);
 glint(-96,-7,4);end()
}
function pocket(t,{x,y,k}){
 at(x+15*k,y-19*k,.08*sin(t*4),k);
 bend(-9,7,-7,38,-25,27,2.4,'#ffbc38');
 oval(0,-22,5,6,null,'#aa5b17',3);oval(0,0,20,20,metal(-20,20),chestnut,1.6);
 oval(0,0,16,16,'#fff5c3',brass,1.5);
 for(let i=0;i<12;i++){
  const a=i*PI/6;stroke(12*cos(a),12*sin(a),14*cos(a),14*sin(a),1.4,brass)
 }
 stroke(0,0,8*cos(t),8*sin(t),2.8,'#024841');stroke(0,0,11*cos(t*5),11*sin(t*5),1.8,'#9b330d');
 bead(0,0,2,amber);end()
}
function bloom(t,{x,y,k,u}){
 at(x,y,0,k);
 const f=ease((u-1.27)/2.12);
 const X=-13+6*sin(t*3),Y=-18-f*47;
 bend(0,0,X,Y,-21,-29,5,'#526913');bend(0,0,X,Y,-21,-29,2,'#b8db2c');
 leaf(-12,-14-f*9,-.55,.44*f,t);leaf(-13,-15-f*18,3.5,.51*f,t,-1);
 const open=ease((u-2.35)/1.31);
 at(X,Y,t*.34,.16+.84*open);
 for(let i=0;i<7;i++){
  at(0,0,TAU*i/7);
  oval(0,-13,7,11,ramp(-24,-2,'#fff9ed','#fff3cc','#e3a963'),'#c58c43',.85);end()
 }
 bead(0,0,8,amber);end();
 for(let i=0;i<7;i++){
  const a=i*2.4,r=25+10*sin(t*3+i);
  glint(X+r*cos(a),Y+r*sin(a),open*(2+2*sin(t*4+i)))
 }
 end()
}
function flight(t,{x,y,u,k}){
 const f=ease((u-2.63)/3.4),a=gate(u,.55,6,.42);
 const X=mix(x-14,669,f)-159*sin(TAU*f),Y=mix(y-24,303,f)-124*sin(PI*f)+21*sin(f*TAU*2);
 if(!a)return;
 at(X,Y,-.24+f*PI-.36*sin(f*TAU),a);
 paint('M-31 0L17 -16L9 1L19 14Z',ramp(-16,14,'#fff9ce','#fffdea','#edc77f'),brass,1);
 paint('M-31 0L9 1L16 12Z','#ffb633','#aa6516',.8);
 paint('M-31 0L9 1L12 -6Z','#38bcae','#136559',.7);end()
}

function perform(t,p){
 const {x,y,u,k,name}=p;
 function held(){if(k>0)switch(name){
 case 'fish':angling(t,p);break;
 case 'tea':cup(t,p);break;
 case 'book':handbook(t,p);break;
 case 'scope':scope(p);break;
 case 'watch':pocket(t,p);break;
 case 'flower':bloom(t,p);break;
 case 'plane':flight(t,p);break;
 case 'nap':
  for(let i=0;i<3;i++){
   const f=mod(u*.49+i/3);
   at(368-60*f,355-42*f+4*sin(t*3+i),-.24,k*(.55+.65*f));
   c.globalAlpha*=sin(f*PI);
   paint('M-7 -7L7 -7L-7 7H7',null,'#015760',6);
   paint('M-7 -7L7 -7L-7 7H7',null,'#c7fffa',3.4);end()
  }break;
 case 'orbits':
  for(let i=0;i<3;i++){
   const a=u*3.15+TAU*i/3;
   const X=x+37*cos(a)*k,Y=y-53*k+30*sin(a)*k;
   light(X,Y,22*k,'#ffeba6',.65);at(X,Y,.2*sin(a),k*(.87+.14*sin(a)));
   paint('M0 -14L11 0L0 14L-11 0Z',i===0?metal(-14,14):i===1?ramp(-14,14,'#fffaff','#e08af9','#9234d7'):ramp(-14,14,'#efffff','#06d6d4','#006fa4'),brass,1.4);
   paint('M0 -13L0 5L-10 0Z','#ffffff89');glint(-3,-5,4);end()
  }break;
 case 'bubbles':
  at(x,y,.18,k);
  stroke(0,1,0,-25,4,brass);stroke(0,1,0,-25,2.3,'#ffcf47');
  oval(0,-30,10,10,'#7ffff842','#ffcf47',2.7);end();
  for(let i=0;i<6;i++){
   const f=(u-.95-i*.56)/2.93;
   if(f<0||f>1)continue;
   const X=x+5-109*f+12*sin(f*7),Y=y-30-72*f-18*f*f+7*sin(f*8+i);
   const r=(10+5*sin(i*9))*(.4+.6*ease(f*4));
   if(f<.92){
    oval(X,Y,r,r,'#a5ffff35','#c8ffffde',1.3);
    oval(X-r*.35,Y-r*.48,r*.31,r*.15,'#fffbea',null,1,-.55);
    bend(X,Y+r*.8,X+r*.76,Y+r*.05,X+r*.63,Y+r*.68,1.65,'#fbb8ff')
   }else glint(X,Y,11*sin((f-.92)*PI/.08))
  }break;
 case 'coin':{
  const f=mod((u-1.1)/1.6),h=gate(u,1.07,4.34,.13);
  const X=x-11*k,Y=y-k*(17+111*h*4*f*(1-f));
  at(X,Y,0,k,k*(1-h*.91*abs(sin(PI*f*5))));
  oval(0,0,14,14,metal(-14,14),brass,1.8);
  oval(0,0,10,10,'#ffa916','#ffe773',1.6);
  paint('M0 -9L6 0L0 9L-6 0Z','#fff7a3',brass,.86);end();
  glint(X-9,Y-8,4*h);break}
 case 'whistle':
  at(x,y,-.12,k);
  stroke(-56,0,50,0,9,brass);stroke(-56,0,50,0,6.2,metal(-3,3));
  for(let j=-4;j<4;j++)oval(j*11,0,2,2,chestnut);
  oval(-53,0,3,7,metal(-7,7),brass);end();
  for(let i=0;i<4;i++){
   const f=mod(u*.46+i/4);
   at(339-57*f+12*sin(t*3+i),406-95*f,.19*sin(t*4+i),k);
   c.globalAlpha*=sin(f*PI);
   paint('M0 0V-20Q13 -17 10 -7L3 -13V1Z','#ffea60',brass,1.1);
   oval(-3,1,6,4,metal(-4,5),brass,.88,-.34);end()
  }break
 }
 }
 if(p.noArm)held();else arm(x,y,p.w,p.hand,p.angle,held)
}
function monarch(t,dy,tap){
 const age=t-tap,joy=age<1.55?ease(age*7)*ease((1.55-age)*5):0;
 const cast=max(cycle(t,9,3.2,1.35),joy),left=cycle(t,9,6.65,1.3);
 if(dy)visor(t,455,388+dy,12,3*cast-4*left+sin(t)*.8,-3*cast+1.5*left,joy);
 else {if(t>=until)nextAct(t);const pose=poseAt(t,current,t-started);head(t,pose,joy);perform(t,pose)}
 const x=519,y=363+dy;
 light(x,y,33+cast*22,'#24fff5',.38+.2*sin(3*t)+.38*cast);
 light(x-2,y-2,11+cast*6,'#faffff',.68+.23*sin(t*4));
 for(let i=0;i<5;i++){
  const a=TAU*(i/5+t*.31),r=18+cast*18;

  glint(x+r*cos(a),y+sin(a)*r*.42-cos(a)*6,1.6+cast*3,(.53+cast*.47)*ease((sin(a)+.6+cast*2)*3),'#caffff')
 }
 const p=mod(t-2.2,9)/2.45;
 if(dy&&p<1){
  const q=ease(p),k=sin(p*PI);
  glint(x-77*q,y-33*q-30*k,7*k,1,'#ecffff');
  light(441,331+dy,23,'#5ffffa',.6*cycle(t,9,4.6,.63))
 }
 light(466,445+dy,14,'#4effea',.21+.32*cast);
 if(dy)glint(424,323+dy,7*cycle(t,5.7,2,.6));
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
const poolCut={
 home:'M0 370Q390 220 875 379V536L723 548L656 525L635 560L620 460L584 456L574 488L521 458L534 400L552 372L550 344L518 327L488 337L484 371L477 310L429 296L404 328L353 344L377 401L345 461L288 480L287 453L240 452L242 544L208 554L171 535L0 489Z',
 factions:'M192 377Q390 316 680 379V465L588 466L528 431L532 375L554 342L547 309L516 301L488 313L483 352L478 287L430 273L401 310L355 320L381 376L347 433L300 457L193 459Z',
 learn:'M150 263L223 241L198 307L169 530L147 514ZM653 248L798 301L792 378L701 502L682 375Z',
 battle:'M0 234Q235 52 540 228V728Q272 868 0 727Z'
};
function pool(t,kind){
 const battle=kind==='battle',home=kind==='home',learn=kind==='learn';
 c.save();c.clip(path(poolCut[kind]));

 const holes=battle?[[30,249,25,23],[536,271,62,52],[34,728,31,20]]:
 home?[[179,451,43,21],[215,440,50,19],[643,344,78,28],[688,439,45,19],[754,389,34,13],[242,329,64,24]]:
 learn?[[170,322,38,14],[700,297,35,15],[780,343,47,20]]:
 [[235,446,37,13],[645,453,36,14],[619,386,63,22],[262,383,61,18]];
 for(const [x,y,a,b] of holes){c.beginPath();c.rect(-1,-1,880,1170);c.moveTo(x+a,y);c.ellipse(x,y,a,b,0,0,TAU);c.clip('evenodd')}
 if(battle){
  // Drawn underneath #app. Fish duck under the real board silhouette.
  shoal(t,94,440,69,218,.374,PI,1.02,0);
  shoal(t,94,445,58,219,.374,PI-.36,.64,1);
  shoal(t,462,463,53,196,-.426,.41,.96,1);
  shoal(t,270,696,193,65,.38,1.9,.92,2);
  shoal(t,259,225,175,48,-.43,2.2,.74,2);
 }else if(home){
  shoal(t,270,406,79,34,.535,3.83,1.09,0);
  shoal(t,266,406,87,36,.535,3.17,.71,1);
  shoal(t,631,407,71,46,-.48,4.12,1.02,1);
  shoal(t,662,436,61,58,.42,.25,.81,2)
 }else if(learn){
  shoal(t,182,385,39,105,.57,3,.78,0);
  shoal(t,703,370,33,80,-.73,.08,.87,1)
 }else{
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
function arena(t){
 sun(t,false);pool(t,'battle');
 for(let i=0;i<2;i++){
  ripple(30,262,mod(t*.54+i*.5),55,.46,.85);
  ripple(527,288,mod(t*.38+i*.5),84,.52,.58);
  ripple(32,731,mod(t*.4+i*.5),47,.5,.6);
 }
 for(let i=0;i<10;i++){
  const p=mod(t*(.27+i%3*.041)+.627*i);
  const x=(i%2?508:28)+sin(t*2+i)*4+13*cos(i*5),y=370+(i%5)*83-p*59;
  const r=2+(i%4)*1.23;
  c.save();c.globalAlpha*=sin(p*PI)*.92;
  oval(x,y,r,r,'#03a0af50','#befffbbe',.9);oval(x-r*.33,y-r*.51,r*.29,r*.2,'white');end()
 }
 leaf(-7,38,1.31,1,t);leaf(552,69,2.67,.98,t,-1);
 leaf(-9,933,-.38,.82,t);leaf(549,925,3.5,.92,t,-1);
 // On a wide screen keep the pace of the beetle and its proportions natural.
 const phase=t*.24+.13*sin(t*1.25);
 const x=269+302*sin(phase);
 beetle(t,x,889+5*sin(x*.043)+.6*sin(t*14),atan2(.215*cos(.043*x)*cos(phase),cos(phase)),.89);
 const flight=mod(t,15);
 if(flight<8){
  const u=flight/8;
  butterfly(t,547-115*sin(PI*u)+35*cos(u*TAU),-30+202*sin(PI*u)+12*sin(t*4),.78,-1.2+u*3.1,0)
 }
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
 if(kind!=='decks')sun(t,true);
 if(kind==='decks'){
  at(-65,0,0,.42);sun(t,true);end();fountain(t,347,47,.49);glint(195,16,6*cycle(t,4,1.2,.65));return
 }
 pool(t,kind);
 const home=kind==='home',learn=kind==='learn';
 if(home){
  fountain(t,241,280,1);monarch(t,0,tap);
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
  fountain(t,262,335,.87);monarch(t,-25,tap);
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
const art=document.createElement('canvas');
art.setAttribute('aria-hidden','true');
art.className='living-garden';
c=art.getContext('2d');
let animalX=1,animalY=1;
const splashes=[];
let scene='',host=null,frame=0,last=0,time=0,tap=-10,ratio=1;
function measure(){
 const width=art.clientWidth,height=art.clientHeight;
 if(!width||!height)return;
 const d=min(2,devicePixelRatio,Math.sqrt(1750000/(width*height)));
 const w=Math.round(width*d),h=Math.round(height*d);
 if(art.width!==w)art.width=w;
 if(art.height!==h)art.height=h;
 const sx=w/(scene==='decks'?390:scene==='battle'||scene==='realm'?540:875),sy=h/(scene==='decks'?91.64:scene==='realm'?202.5:1167);
 c.setTransform(sx,0,0,sy,0,0);c.lineJoin=c.lineCap='round';
 ratio=sy/sx;animalX=min(1,ratio);animalY=min(1,1/ratio)
}
const size=new ResizeObserver(measure);
function animate(now){
 frame=requestAnimationFrame(animate);
 if(last&&now-last<1000/60-1)return;
 if(last)time+=min(.064,(now-last)/1000);
 last=now;c.clearRect(0,0,880,1170);
 if(scene==='realm')realm(time,host.dataset.realm);else if(scene==='battle')arena(time);else menu(time,scene,tap)
}
function sync(){
 const plane=root.querySelector('.home-art-plane'),decks=root.querySelector('.dc-hero');
 const battle=!root.querySelector('.overlay')&&document.body.matches('.illustrated:not(.board-focus)');
 const banner=root.querySelector('.realm-header');
 const target=plane||decks||banner||(battle?document.body:null);
 const kind=plane?(plane.dataset.approvedSecondary||'home'):decks?'decks':banner?'realm':'battle';
 const stop=document.hidden||reduce.matches||document.body.classList.contains('reduced-motion');
 if(host!==target||stop||!target||scene!==kind){
  cancelAnimationFrame(frame);frame=last=0;size.disconnect();art.remove();host=null;
  if(!target||stop)return;
  host=target;scene=kind;time=0;tap=-10;current='';until=.7;splashes.length=0;
  // Match the full painting, including the bleed on short and wide screens.
  const layout=battle?'position:fixed;top:0;left:0;width:100%;height:'+
   (document.documentElement.classList.contains('standalone')?'calc(100vh + var(--safe-top,0px) * .7)':'100%')+';z-index:0':
   decks||banner?'position:absolute;inset:0;width:100%;height:100%;z-index:'+(banner?-1:1):
   'position:absolute;top:0;left:-31.067%;width:162.134%;height:100%;z-index:0';
  art.style.cssText=layout+';display:block;pointer-events:none;max-width:none;max-height:none;user-select:none';
  if(battle)host.insertBefore(art,document.getElementById('app'));else host.append(art);
  measure();size.observe(art)
 }
 if(!frame)frame=requestAnimationFrame(animate)
}
function react(e){
 if(!host||!poolCut[scene]||e.target.closest('button,details,.garden-dock')||host.querySelector('details[open]'))return;
 const box=art.getBoundingClientRect();
 const x=(scene==='battle'?540:875)*(e.clientX-box.left)/box.width,y=1167*(e.clientY-box.top)/box.height;
 if(scene==='home'&&x>332&&x<558&&y>291&&y<544){tap=time;if(!current||time-started>acts[current])nextAct(time);return}
 if(y<140||y>810)return;
 splashes.push([x,y,time]);if(splashes.length>4)splashes.shift()
}
if(c){
 new MutationObserver(sync).observe(root,{childList:true,subtree:true});
 new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['class']});
 document.addEventListener('visibilitychange',sync);reduce.addEventListener('change',sync);
 document.addEventListener('pointerdown',react,{passive:true});sync()
}
