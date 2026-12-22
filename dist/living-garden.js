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
function visor(t,x,y,gap,lookX,lookY,happy=0,large=1){
 const blink=max(cycle(t,6.7,1.57,.15),cycle(t,6.7,4.86,.13),cycle(t,13.4,5.16,.11));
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
function visit(t){
 const p=mod(t+1,18);
 if(p>12)return;
 const rest=ease((p-3.2)/1.1)*ease((7-p)/.7);
 const arrive=1-ease(p/4.2),depart=ease((p-6.2)/5.8);
 const x=624+211*arrive-550*depart+(1-rest)*sin(p*4)*11;
 const y=179+170*arrive-204*depart+(1-rest)*(sin(p*5)*8-sin(depart*TAU)*35);
 c.save();c.globalAlpha*=ease(p*1.7)*ease((12-p)*1.7);
 oval(x+3,y+9,10,3,'#29310a37');
 butterfly(t,x,y,.81,-.62+sin(t*2)*.27,rest);end()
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
  host=target;scene=kind;time=0;tap=-10;splashes.length=0;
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
 if(scene==='home'&&x>332&&x<558&&y>291&&y<544){tap=time;return}
 if(y<140||y>810)return;
 splashes.push([x,y,time]);if(splashes.length>4)splashes.shift()
}
if(c){
 new MutationObserver(sync).observe(root,{childList:true,subtree:true});
 new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['class']});
 document.addEventListener('visibilitychange',sync);reduce.addEventListener('change',sync);
 document.addEventListener('pointerdown',react,{passive:true});sync()
}
