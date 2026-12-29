// Effects are cut paper: flat shapes with an ink edge, flung, floated or
// rippled on the water. Everything is in board units and lab time.
import {sin,cos,abs,min,max,hypot,atan2,PI,smooth,clamp,mix} from './puppet.js'
export const INK='#17313a',CREAM='#fff2ce',JADE='#2f9c8f',RUST='#b34a2d',AMBER='#ffc970',ICE='#dcf8fb',DEEPICE='#2a6b86',PLUM='#8a4e86',LEAF='#d7843c',SHIELD='#235675'
const TAU=PI*2,rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)]
const P=d=>new Path2D(d)
const SHAPES={
 leaf:P('M-6 3Q-5-5 6-4Q5 3-6 3Z'),chip:P('M-5 1L0-4 6-1 1 4Z'),shard:P('M-3 7L-1-9 4-2 2 7Z'),drop:P('M0-5Q4 0 0 4Q-4 0 0-5Z'),
 spore:P('M0-4A4 4 0 1 1-.01-4Z'),bolt:P('M-2-6L4-6 1-1 5-1-3 7 0 1-4 1Z'),cross:P('M-2-6H2V-2H6V2H2V6H-2V2H-6V-2H-2Z'),puff:P('M-6 2Q-8-4-2-5Q2-9 5-4Q10-2 6 3Q0 6-6 2Z'),flake:P('M0-6V6M-5-3L5 3M-5 3L5-3')
}
const ARROW=P('M-22-1.4H6V-5L20 0 6 5V1.4H-22Z'),FLETCH=P('M-24-5H-16L-12 0-16 5H-24L-20 0Z')
const NEEDLE=P('M-26 0Q-6-6 24 0Q-6 6-26 0Z'),POD=P('M-10 0Q-6-9 5-6Q13 0 5 6Q-6 9-10 0Z')
const NUT=P('M-8 1Q-8-7 0-8Q8-7 8 1Q5 9 0 11Q-5 9-8 1Z'),CAP=P('M-9 0Q-9-9 0-10Q9-9 9 0Q0 4-9 0Z')
const KIT=P('M-10-6Q-10-8-8-8H8Q10-8 10-6V7Q10 9 8 9H-8Q-10 9-10 7Z'),HANDLE=P('M-4-8V-11H4V-8'),HALF=P('M0-20Q9-22 17-16Q17 9 0 20Z')
// What the rest of the crew send across the water, drawn pointing right.
const THROWN={
 spark(c,u,t,[a,b]){const s=1+.16*sin(u*26);c.rotate(u*5);c.scale(s,s);c.fillStyle=a;c.beginPath();c.moveTo(0,-13);c.quadraticCurveTo(2,-2,13,0);c.quadraticCurveTo(2,2,0,13);c.quadraticCurveTo(-2,2,-13,0);c.quadraticCurveTo(-2,-2,0,-13);c.fill();c.stroke();c.fillStyle=CREAM;c.beginPath();c.arc(0,0,3.6,0,TAU);c.fill()},
 shell(c){c.fillStyle=INK;c.beginPath();c.moveTo(-10,-6);c.lineTo(3,-6);c.quadraticCurveTo(13,-4,14,0);c.quadraticCurveTo(13,4,3,6);c.lineTo(-10,6);c.closePath();c.fill();c.fillStyle='#dc963c';c.fillRect(-7,-6,4,12);c.fillStyle=CREAM;c.beginPath();c.moveTo(5,-4);c.quadraticCurveTo(11,-3,12,0);c.lineTo(5,0);c.fill()},
 bomb(c,u){c.rotate(u*9);c.fillStyle=INK;c.beginPath();c.arc(0,1,9.5,0,TAU);c.fill();c.fillStyle=RUST;c.beginPath();c.arc(0,1,9.5,PI,TAU);c.fill();c.strokeStyle='#dc963c';c.lineWidth=2.6;c.beginPath();c.moveTo(4,-8);c.quadraticCurveTo(7,-15,12,-13);c.stroke();c.fillStyle=AMBER;c.beginPath();c.arc(12,-13,3+sin(u*60),0,TAU);c.fill()},
 bolt(c,u,t,[a]){c.fillStyle=a;c.beginPath();c.moveTo(20,-2);c.lineTo(1,-9);c.lineTo(4,-2);c.lineTo(-19,-3);c.lineTo(2,9);c.lineTo(-1,2);c.closePath();c.fill();c.stroke();c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();c.moveTo(-10,-.6);c.lineTo(3,2.6);c.lineTo(2,-1.4);c.lineTo(13,-1.4);c.stroke()},
 disc(c,u,t,[a,b]){c.scale(1,.62);c.rotate(u*22);for(const [r,k] of [[14,CREAM],[11,a],[7.4,INK],[4.2,AMBER]]){c.fillStyle=k;c.beginPath();c.arc(0,0,r,0,TAU);c.fill();if(r===14)c.stroke()}c.fillStyle=CREAM;c.fillRect(-1.4,-11,2.8,5)},
 blade(c,u){c.rotate(u*24);c.fillStyle=CREAM;c.beginPath();c.moveTo(-5,-3);c.quadraticCurveTo(12,-11,19,3);c.quadraticCurveTo(8,1,-5,4);c.closePath();c.fill();c.stroke();c.fillStyle='#dc963c';c.fillRect(-8,-5,3.4,10);c.fillStyle=INK;c.fillRect(-15,-2,8,4)},
 spear(c){c.strokeStyle=INK;c.lineWidth=3.6;c.beginPath();c.moveTo(-30,0);c.lineTo(8,0);c.stroke();c.fillStyle='#fff';c.lineWidth=1.4;c.beginPath();c.moveTo(6,-5);c.lineTo(25,0);c.lineTo(6,5);c.closePath();c.fill();c.stroke()},
 shard(c){c.fillStyle=ICE;c.strokeStyle=DEEPICE;c.beginPath();c.moveTo(-15,0);c.lineTo(-3,-6.5);c.lineTo(17,0);c.lineTo(-3,6.5);c.closePath();c.fill();c.stroke();c.strokeStyle='#9fd5e2';c.beginPath();c.moveTo(-10,0);c.lineTo(11,0);c.stroke()},
 snowball(c,u){c.rotate(u*11);c.fillStyle='#fff';c.strokeStyle=DEEPICE;c.beginPath();c.arc(0,0,9.5,0,TAU);c.fill();c.stroke();c.fillStyle='#bfe3ec';c.beginPath();c.arc(-2.4,3,4.6,0,TAU);c.fill()},
 leaf(c,u){c.rotate(sin(u*22)*.5);c.scale(2.2,2.2);c.fillStyle=LEAF;c.lineWidth=.8;c.fill(SHAPES.leaf);c.stroke(SHAPES.leaf);c.beginPath();c.moveTo(-6,3);c.lineTo(4,-3);c.stroke()}
}
const ease=t=>1-(1-t)**3

export class Fx{
 constructor(){this.list=[];this.bits=[];this.wet=true;this.dust=['#f3e3c4','#d9c19a']}
 clear(){this.list.length=0;this.bits.length=0}
 add(layer,life,draw,{delay=0,done,tick}={}){const e={layer,life,draw,t:-delay,done,tick};this.list.push(e);return e}
 update(dt){
  for(const e of this.list){const was=e.t;e.t+=dt;if(e.t>=0)e.tick?.(min(1,e.t/e.life),dt);if(was<e.life&&e.t>=e.life)e.done?.()}
  this.list=this.list.filter(e=>e.t<e.life)
  for(const b of this.bits){
   if((b.wait-=dt)>0)continue
   b.t+=dt;const k=Math.exp(-b.drag*dt);b.vx*=k;b.vy*=k;b.vz=b.vz*k-b.g*dt
   b.x+=b.vx*dt+(b.sway?sin(b.t*b.sway+b.s)*9*dt:0);b.y+=b.vy*dt;b.z+=b.vz*dt;b.r+=b.vr*dt
   // Heavy bits drop back into the water and leave a ring.
   if(b.z<0&&b.g>90){if(b.rings&&Math.random()<b.rings)this.ripple(b.x,b.y,.24,0,.5);b.t=b.life}
  }
  this.bits=this.bits.filter(b=>b.t<b.life)
 }
 draw(c,layer){
  for(const e of this.list)if(e.layer===layer&&e.t>=0){c.save();e.draw(c,min(1,e.t/e.life),e.t);c.restore()}
  if(layer!=='over')return
  for(const b of this.bits){
   if(b.wait>0)continue
   const u=b.t/b.life,s=b.size*(b.grow?mix(.4,1.5,ease(u)):smooth(b.t/.06))*(b.hard?1:smooth((1-u)*2.6))
   c.save();c.translate(b.x,b.y-b.z);c.rotate(b.r);c.scale(s,s*(b.flip?abs(cos(b.t*b.flip+b.s))*.8+.2:1))
   if(b.shape==='flake'){c.strokeStyle=DEEPICE;c.lineWidth=4;c.stroke(SHAPES.flake);c.strokeStyle=b.color;c.lineWidth=2;c.stroke(SHAPES.flake)}
   else{c.fillStyle=b.color;c.fill(SHAPES[b.shape]);if(!b.soft){c.strokeStyle=INK;c.lineWidth=.9/max(.5,b.size);c.stroke(SHAPES[b.shape])}}
   c.restore()
  }
 }
 burst(x,y,z,n,o={}){
  for(let i=0;i<n;i++){
   const a=(o.dir??0)+rnd(-1,1)*(o.spread??PI),v=rnd(.45,1)*(o.speed??120)
   this.bits.push({x:x+rnd(-1,1)*(o.jitter??3),y:y+rnd(-1,1)*(o.jitter??3)*.4,z:z+rnd(-1,1)*(o.jitter??3),vx:cos(a)*v,vy:sin(a)*v*.35,vz:rnd(.4,1)*(o.up??90)-sin(a)*v*.4,g:o.g??260,drag:o.drag??1.2,
    r:rnd(0,TAU),vr:rnd(-9,9)*(o.vr??1),t:0,wait:(o.delay??0)+rnd(0,o.over??0),life:rnd(.7,1.15)*(o.life??.7),size:rnd(.7,1.2)*(o.size??1),color:pick(o.colors??[CREAM]),shape:Array.isArray(o.shape)?pick(o.shape):o.shape??'chip',sway:o.sway,flip:o.flip,s:rnd(0,9),rings:o.rings??0,soft:o.soft,grow:o.grow})
  }
 }
 // Motes drawn inward: something is about to happen here.
 gather(x,y,color,shape='spore',n=9,life=.42,radius=44){
  for(let i=0;i<n;i++){
   const a=i/n*TAU+rnd(-.3,.3),r=radius*rnd(.75,1.2),d=rnd(0,life*.35),size=rnd(.5,.95)
   this.add('over',life*.75,(c,u)=>{const e=u*u*(3-2*u),q=a+e*1.1,k=r*(1-e);c.translate(x+cos(q)*k,y+sin(q)*k*.8);c.rotate(q);const s=size*smooth(u*5)*(1-.55*e);c.scale(s,s);c.fillStyle=color;c.fill(SHAPES[shape]);c.strokeStyle=INK;c.lineWidth=1;c.stroke(SHAPES[shape])},{delay:d})
  }
 }
 ripple(x,y,size=1,delay=0,strength=1){
  for(const [j,w,color] of [[0,2.4,'#f7f3d2'],[.09,1.2,INK]])this.add('under',.78*(.7+.3*size),(c,u)=>{const e=ease(u),r=34*size*(.18+1.35*e);c.globalAlpha=(1-u)**1.6*strength*(j?.45:.9);c.lineWidth=w*(1-.6*u);c.strokeStyle=color;c.beginPath();c.ellipse(x,y+3,r,r*.36,0,0,TAU);c.stroke()},{delay:delay+j})
 }
 splash(x,y,power=1){
  if(!this.wet){this.ripple(x,y,1.1*power,0,.8);this.burst(x,y+2,2,Math.round(12*power),{speed:96*power,up:62*power,g:90,shape:'puff',colors:this.dust,life:.75,size:.95,drag:2.6,vr:.4,jitter:10,grow:1});return}
  this.ripple(x,y,1.05*power);this.ripple(x,y,1.5*power,.13,.7)
  this.burst(x,y+2,2,Math.round(11*power),{speed:74*power,up:165*power,g:430,shape:'drop',colors:['#f5f3dc','#cfe5d8','#9fc8bf'],life:.8,size:.72,drag:.4,vr:.3,rings:.5,jitter:9})
  // A sheet of water thrown outward: petals that lean out, thin and fall.
  const petals=Array.from({length:9},(_,i)=>[(i+.5)/9*TAU+rnd(-.16,.16),rnd(.6,1.1)])
  for(const back of [true,false])this.add(back?'under':'over',.46,(c,u)=>{
   const e=ease(u),rise=sin(PI*min(1,u*1.08)),r=mix(9,25,e)*power;c.translate(x,y+3);c.globalAlpha=(1-u**3)*.92;c.fillStyle=back?'#cfe5d8':'#eef1da'
   c.strokeStyle=c.fillStyle;c.lineJoin='round';c.lineWidth=2.6*power*(1-u*.7)
   for(const [a,l] of petals){if(sin(a)<0!==back)continue;const X=cos(a),Y=sin(a)*.36,w=mix(5,1,u)*power,h=21*power*l*rise,o=mix(4,17,e)*power*l,tx=X*(r+o),ty=Y*(r+o)-h;c.beginPath();c.moveTo(X*r-w,Y*r);c.bezierCurveTo(X*r-w*.5,Y*r-h*.6,tx-X*5-2,ty-3,tx,ty);c.bezierCurveTo(tx-X*2+1.5,ty+3,X*r+w*.6,Y*r-h*.4,X*r+w,Y*r);c.fill();c.stroke();c.beginPath();c.arc(tx,ty,1.9*power*l*(1-u*.5),0,TAU);c.fill()}
  })
 }
 // Contact: a cream star that snaps open, with the blow's direction in it.
 impact(x,y,dx,dy,{power=1,colors=[CREAM,AMBER],shape='chip',core=AMBER}={}){
  const a=atan2(dy,dx),spikes=Array.from({length:9},(_,i)=>[i/9*TAU+rnd(-.14,.14),rnd(.62,1.05)*(1+.55*max(0,cos(i/9*TAU)))])
  this.add('over',.27,(c,u)=>{const o=ease(min(1,u*2.4)),i=smooth((u-.22)/.78);c.translate(x,y);c.rotate(a);c.beginPath();for(const [q,l] of spikes){const r=26*power*l*o,b=max(0,r*i*.97),w=4*power*(1-i);c.moveTo(cos(q)*b-sin(q)*w,sin(q)*b+cos(q)*w);c.lineTo(cos(q)*r,sin(q)*r);c.lineTo(cos(q)*b+sin(q)*w,sin(q)*b-cos(q)*w)}c.closePath();c.fillStyle=CREAM;c.strokeStyle=INK;c.lineWidth=1.7;c.lineJoin='round';c.stroke();c.fill();if(u<.42){c.beginPath();c.arc(0,0,7*power*(1-u*2.2),0,TAU);c.fillStyle=core;c.fill()}})
  this.add('over',.3,(c,u)=>{c.translate(x,y);const r=mix(8,32,ease(u))*power;c.globalAlpha=(1-u)*.8;c.lineWidth=4*(1-u)*power;c.strokeStyle=CREAM;c.beginPath();c.arc(0,0,r,0,TAU);c.stroke()})
  this.burst(x,y+22,22,Math.round(8*power),{dir:a,spread:1.05,speed:190*power,up:95,colors,shape,life:.6,size:.85,drag:2.2,rings:.4})
 }
 projectile(kind,from,to,{arc=0,time=.22,done,trail,colors=[AMBER,CREAM],delay=0}={}){
  const pos=u=>[mix(from[0],to[0],u),mix(from[1],to[1],u)-arc*4*u*(1-u)],past=[]
  let next=0
  return this.add('over',time,(c,u)=>{
   const [x,y]=pos(u),[a,b]=pos(min(1,u+.02)),[p,q]=pos(max(0,u-.02)),r=atan2(b-q,a-p)
   past.push([x,y]);if(past.length>12)past.shift()
   if(kind!=='kit'&&past.length>2){c.beginPath();const n=past.length;for(let i=0;i<n;i++){const w=(kind==='nut'?6:4)*(i/n)**1.3;c.lineTo(past[i][0]-sin(r)*w,past[i][1]+cos(r)*w)}for(let i=n-1;i>=0;i--){const w=(kind==='nut'?6:4)*(i/n)**1.3;c.lineTo(past[i][0]+sin(r)*w,past[i][1]-cos(r)*w)}c.globalAlpha=.72;c.fillStyle={arrow:CREAM,nut:AMBER,pod:'#d98ba0',needle:'#e9a7ab',shard:'#cdeff4',snowball:'#fff',leaf:LEAF,spark:colors[0],bolt:colors[0]}[kind]||CREAM;c.fill();c.globalAlpha=1}
   c.translate(x,y);c.strokeStyle=INK;c.lineWidth=1.4;c.lineJoin='round'
   if(kind==='kit'){c.rotate(-5+u*9.6);c.stroke(HANDLE);c.fillStyle='#ead4b6';c.fill(KIT);c.stroke(KIT);c.save();c.scale(.95,.95);c.fillStyle=RUST;c.fill(SHAPES.cross);c.restore();return}
   c.rotate(r)
   if(THROWN[kind]){THROWN[kind](c,u,time,colors);return}
   if(kind==='arrow'){c.fillStyle=INK;c.fill(ARROW);c.fillStyle=CREAM;c.beginPath();c.moveTo(20,0);c.lineTo(5,-4.6);c.lineTo(8,0);c.lineTo(5,4.6);c.fill();c.stroke();c.fillStyle=RUST;c.fill(FLETCH);c.stroke(FLETCH)}
   if(kind==='needle'){c.fillStyle=INK;c.fill(NEEDLE);c.strokeStyle='#f0c3b5';c.lineWidth=1.6;c.beginPath();c.moveTo(-14,0);c.lineTo(17,0);c.stroke()}
   if(kind==='pod'){const s=1+.12*sin(u*30);c.scale(s,2-s);c.fillStyle=RUST;c.fill(POD);c.stroke(POD);c.fillStyle=CREAM;c.beginPath();c.arc(1,-2,2.4,0,TAU);c.arc(-4,1.6,1.4,0,TAU);c.fill()}
   if(kind==='nut'){c.rotate(u*13);c.fillStyle='#dc963c';c.fill(NUT);c.stroke(NUT);c.fillStyle='#803832';c.fill(CAP);c.stroke(CAP)}
  },{delay,done,tick:trail?(u,dt)=>{next-=dt;if(next<0){next=.022;const [x,y]=pos(u);trail(x,y)}}:null})
 }
 ribbon(points,c,color=CREAM){
  // points: [x,y,age]; the newest edge is the sharpest.
  // Smoothed, then widest two thirds along so both ends come to a point.
  if(points.length<3)return
  const P=[];for(let i=0;i<points.length-1;i++){const a=points[max(0,i-1)],b=points[i],d=points[i+1],e=points[min(points.length-1,i+2)];for(let s=0;s<6;s++){const t=s/6,f=j=>.5*(2*b[j]+(d[j]-a[j])*t+(2*a[j]-5*b[j]+4*d[j]-e[j])*t*t+(3*b[j]-a[j]-3*d[j]+e[j])*t*t*t);P.push([f(0),f(1),mix(b[2],d[2],t)])}}
  const n=P.length;let long=0;for(let i=1;i<n;i++)long+=hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1])
  if(long<26)return
  const wide=min(6.5,(long-22)*.09),L=[],R=[]
  for(let i=0;i<n;i++){const a=P[max(0,i-1)],b=P[min(n-1,i+1)],d=hypot(b[0]-a[0],b[1]-a[1])||1,v=i/(n-1),w=wide*sin(PI*v**1.7)*max(0,1-P[i][2]/.17),nx=-(b[1]-a[1])/d,ny=(b[0]-a[0])/d;L.push([P[i][0]+nx*w*.4,P[i][1]+ny*w*.4]);R.push([P[i][0]-nx*w,P[i][1]-ny*w])}
  c.beginPath();c.moveTo(...L[0]);for(const p of L.slice(1))c.lineTo(...p);for(const p of R.reverse())c.lineTo(...p);c.closePath();c.fillStyle=color;c.globalAlpha=.88;c.fill()
 }
 heal(x,y){
  this.add('under',.7,(c,u)=>{c.translate(x,y+3);c.globalAlpha=(1-u)*.8;c.fillStyle='#e9f3c9';c.beginPath();c.ellipse(0,0,mix(8,40,ease(u)),mix(3,14,ease(u)),0,0,TAU);c.fill()})
  for(let i=0;i<9;i++){const a=i/9*TAU,r=rnd(15,27),z=rnd(42,72),s=rnd(.8,1.25),shape=i%3?'leaf':'cross';this.add('over',rnd(.75,1.05),(c,u)=>{const q=a+u*2.6;c.translate(x+cos(q)*r,y+sin(q)*r*.34-ease(u)*z);c.rotate(shape==='cross'?0:q+u*2);const k=s*smooth(u*6)*smooth((1-u)*3);c.scale(k,k);c.fillStyle=shape==='cross'?RUST:i%2?'#79b58b':'#bcd89a';c.fill(SHAPES[shape]);c.strokeStyle=INK;c.lineWidth=1;c.stroke(SHAPES[shape])},{delay:i*.035})}
 }
 shield(x,y,delay=0){
  for(const s of [-1,1])this.add('over',.62,(c,u)=>{const k=ease(min(1,u*2.7));c.translate(x+s*mix(30,0,k),y-26);c.scale(s*1.15,1.15);c.globalAlpha=smooth(u*7)*smooth((1-u)*3.4);c.rotate(mix(.5,0,k));c.fillStyle=SHIELD;c.fill(HALF);c.strokeStyle='#cdf1f6';c.lineWidth=1.8;c.stroke(HALF)},{delay})
  this.add('over',.3,(c,u)=>{c.translate(x,y-26);c.globalAlpha=1-u;c.strokeStyle='#eaffff';c.lineWidth=4*(1-u);c.beginPath();c.arc(0,0,mix(14,36,ease(u)),0,TAU);c.stroke()},{delay:delay+.22})
 }
 // A blow stopped by a shield: the same two halves, already shut. They give
 // along its line and send sparks back. Only a gained shield closes from open.
 guard(x,y,dx,dy){
  for(const s of [-1,1])this.add('over',.4,(c,u,t)=>{const give=6*sin(PI*clamp(t/.18));c.translate(x+dx*give,y-26+dy*give*.6);c.scale(s*1.15,1.15);c.globalAlpha=smooth((1-u)*3);c.fillStyle=SHIELD;c.fill(HALF);c.strokeStyle='#cdf1f6';c.lineWidth=1.8;c.stroke(HALF)})
  this.burst(x-dx*10,y-dy*8,26,6,{dir:atan2(dy,dx)+PI,spread:1.15,speed:125,up:70,colors:['#cdf1f6',CREAM],shape:'shard',life:.42,size:.6,drag:3})
 }
 breakShield(x,y,dx){for(const s of [-1,1])this.add('over',.42,(c,u)=>{c.translate(x+s*24*ease(u)+dx*20*u,y-26+34*u*u);c.rotate(s*u*1.5);c.scale(s*1.15,1.15);c.globalAlpha=1-u*u;c.fillStyle=SHIELD;c.fill(HALF);c.strokeStyle='#cdf1f6';c.lineWidth=1.8;c.stroke(HALF)});this.burst(x,y,26,7,{colors:['#cdf1f6',SHIELD],shape:'shard',speed:130,life:.55,size:.8})}
 // Ice grows out of the water in a ring, holds, then drops away.
 crystals(x,y,radius,n=11,hold=.75){
  for(let i=0;i<n;i++){
   const a=i/n*TAU+rnd(-.1,.1),px=x+cos(a)*radius,py=y+3+sin(a)*radius*.4,h=rnd(18,34)*(1+.25*sin(a)),lean=cos(a)*.34,w=rnd(5.5,8)
   this.add(sin(a)<0?'under':'over',.5+hold,(c,u,t)=>{const up=ease(clamp(t/.17)),down=smooth((t-.3-hold)/.2),k=up*(1-down);c.translate(px,py);c.rotate(lean);c.scale(1,max(.001,k*(1+.14*sin(PI*clamp(t/.3)))));c.lineJoin='round';c.fillStyle=ICE;c.strokeStyle=DEEPICE;c.lineWidth=1.4;c.beginPath();c.moveTo(-w,1);c.lineTo(-w*.62,-h*.66);c.lineTo(0,-h);c.lineTo(w*.8,-h*.52);c.lineTo(w,1);c.closePath();c.fill();c.stroke();c.fillStyle='#86c7d8';c.beginPath();c.moveTo(0,-h);c.lineTo(w*.8,-h*.52);c.lineTo(w,1);c.lineTo(w*.15,1);c.closePath();c.fill()},{delay:abs(sin(a*.5))*.09})
  }
  this.add('under',.55+hold,(c,u,t)=>{const e=ease(clamp(t/.3));c.translate(x,y+3);c.globalAlpha=.6*smooth((1-u)*4);c.fillStyle='#d5f5f8';c.beginPath();for(let i=0;i<22;i++){const a=i/22*TAU,r=radius*1.12*e*(i%2?1:.8);c.lineTo(cos(a)*r,sin(a)*r*.4)}c.closePath();c.fill()})
 }
 spores(x,y,n=9){this.burst(x,y,30,n,{colors:['#d98ba0',PLUM,'#f0c3b5'],shape:'spore',speed:52,up:42,g:-12,drag:1.5,life:1.25,size:.8,sway:3.5,jitter:9})}
 leaves(x,y,n=14){this.burst(x,y,24,n,{colors:[RUST,LEAF,AMBER,'#8a4a2c'],shape:'leaf',speed:105,up:115,g:85,drag:2.4,life:1.25,size:1.05,flip:8,jitter:9,sway:4})}
 frost(x,y,n=12){this.burst(x,y,24,n,{colors:[ICE,'#fff','#9fd5e2'],shape:['shard','flake'],speed:125,up:110,g:240,drag:1.7,life:.8,size:.85,rings:.4,jitter:8})}
 number(x,y,text,tone){const w=rnd(-7,7);this.add('over',.95,(c,u,t)=>{const s=1+.55*(1-ease(clamp(t/.16)));c.translate(x+w*u,y-24*ease(u));c.scale(s,s);c.globalAlpha=smooth((1-u)*3.6);c.font='700 27px "Space Grotesk",sans-serif';c.textAlign='center';c.lineJoin='round';c.strokeStyle=tone;c.lineWidth=6.5;c.strokeText(text,0,0);c.fillStyle='#fff2ce';c.fillText(text,0,0)})}
}
