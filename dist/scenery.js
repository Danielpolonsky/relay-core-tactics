// One transparent effects layer for the visible scene. Gallery scenery is
// a sibling of the scrolling shelves so even elastic scrolling leaves it still.
const root=document.getElementById('modal-root');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const canvas=document.createElement('canvas'),c=canvas.getContext('2d');
canvas.className='scene-air';canvas.setAttribute('aria-hidden','true');
const {sin,cos,PI,abs}=Math;
const tau=2*PI;
let host,scene,frame=0,last=0;
function ellipse(x,y,w,h,fill){
 c.fillStyle=fill;c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fill()
}
function light(x,y,r,color,power){
 const g=c.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,color);g.addColorStop(1,color+'00');
 c.save();c.globalAlpha*=power;c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore()
}
function glimmer(x,y,r,color){
 light(x,y,2.6*r,color,.52);
 c.fillStyle='#fffce4';c.beginPath();
 for(let j=0;j<8;j++){
  const a=j*PI/4,d=j%2?r*.24:r;
  c.lineTo(x+cos(a)*d,y+sin(a)*d*1.4)
 }
 c.closePath();c.fill()
}
function clockwork(t){
 c.save();c.globalCompositeOperation='screen';
 light(219,165,128,'#ffb436',.32+.15*sin(t*1.6));
 light(350,75,46,'#ffd041',.42+.16*cos(t*2));
 for(const [x,y,len] of [[12,75,134],[14,525,160],[423,465,100],[429,103,145]]){
  const f=(t*.42+x)%1;
  light(x,y+len*f,22,'#36ffff',sin(f*PI)*.94)
 }
 c.restore();
 // Minute hand pivots on the painted clock axle.
 c.save();c.translate(219,165);c.rotate(t*.24);
 c.fillStyle='#8d4018';c.strokeStyle='#ffce68';c.lineWidth=1.5;
 c.beginPath();c.moveTo(-3,9);c.lineTo(-2,-67);c.lineTo(-6,-69);c.lineTo(0,-84);c.lineTo(6,-69);c.lineTo(2,-67);c.lineTo(3,9);c.closePath();c.fill();c.stroke();
 ellipse(0,0,10,10,'#a04e13');ellipse(-1,-1,6,6,'#fabe47');c.restore();
 for(const [x,y,r,dir] of [[36,171,44,1],[388,191,42,-1],[135,388,23,1]]){
  c.save();c.translate(x,y);c.rotate(t*dir*.31);
  const gold=c.createLinearGradient(-r,-r,r,r);
  ['#794018','#ffcb69','#ad5a14','#ffdd75','#733109'].forEach((v,i)=>gold.addColorStop(i*.25,v));
  c.strokeStyle=gold;c.fillStyle=gold;c.lineWidth=r*.19;
  for(let k=0;k<12;k++){c.rotate(PI/6);c.fillRect(-r*.085,-r,r*.17,.21*r)}
  c.beginPath();c.arc(0,0,r*.76,0,tau);c.stroke();
  for(let k=0;k<6;k++){c.rotate(PI/3);c.fillRect(-r*.05,-.73*r,.1*r,.63*r)}
  ellipse(0,0,r*.24,r*.24,'#753916');ellipse(-1,-1,.16*r,.16*r,gold);c.restore()
 }
}
function leaf(x,y,size,angle,purple){
 c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size);
 const g=c.createLinearGradient(0,-6,0,8);
 g.addColorStop(0,purple?'#ffaeff':'#ffe462');g.addColorStop(.5,purple?'#bd4add':'#ed7c15');g.addColorStop(1,purple?'#651490':'#b52b08');
 c.fillStyle=g;c.beginPath();c.moveTo(0,0);c.bezierCurveTo(4,-8,15,-8,25,1);c.bezierCurveTo(15,6,5,10,0,0);c.fill();
 c.strokeStyle=purple?'#fca9ff':'#ffd662';c.lineWidth=.72;
 c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(11,-1,22,1);c.stroke();c.restore()
}
function grove(t,alien){
 for(const [x,y,dir] of [[5,167,1],[432,310,-1],[3,593,1],[431,735,-1]]){
  c.save();c.translate(x,y);c.scale(dir,1);
  for(let i=0;i<4;i++)leaf(i*3,i*4,1.52-i*.13,-.71+i*.54+sin(t*2.1+i*.7+y)*.16,alien);
  c.restore()
 }
 if(alien){
  for(const [x,y] of [[328,190],[360,479],[130,610],[82,320]])light(x,y,83,'#ff6ded',.28+.17*sin(t*1.7+x));
  // A tiny winged spore drifts from one mushroom to the next.
  const x=207+168*sin(t*.39),y=340+135*sin(.84*t)+11*sin(4*t);
  c.save();c.translate(x,y);c.scale(1.2,1.2);light(0,0,25,'#f488ff',.65);
  for(let i of [-1,1]){
   c.save();c.scale(i,1);c.rotate(-.43+.58*sin(10*t));
   ellipse(8,0,8,3.6,'#feaef5');ellipse(11,-1,3,1.4,'#ffecff');c.restore()
  }
  ellipse(0,1,6,6,'#4c1767');ellipse(0,-3,8,4.5,'#db71fa');ellipse(-3,-4,2,1,'#fff');
  for(let i of [-1,1])ellipse(i*2.4,2,1.15,2,'#fff578');c.restore()
 }else{
  for(let i=0;i<8;i++){
   const a=(t*.079+i*.29)%1;
   leaf(216+182*sin(i*31)+30*sin(t*1.7+i),a*945-24,.55+.24*cos(i),t*1.4+i*42,false)
  }
  const f=(t*.083+.2)%1;
  if(f<.5){
   const x=96+f*510,y=226+42*sin(f*PI*2)-4*abs(sin(21*t));
   c.save();c.translate(x,y);
   ellipse(-9,-8+sin(t*9),7,9,'#b45216');ellipse(-10,-10+sin(t*9),4,5,'#ef923c');
   ellipse(0,-3,7,5,'#a54f18');ellipse(5,-7,5,5,'#f88c34');ellipse(8,-7,1,1,'#35170e');
   ellipse(3,-12,1.7,2.6,'#bd5313');c.restore()
  }
 }
}
function frost(t){
 c.save();c.globalCompositeOperation='screen';
 for(let i=0;i<25;i++){
  const x=35+i*15;
  light(x,220-4*i+28*sin(t*.83+i*.23),49,i<16?'#32efeb':'#896aff',.12)
 }
 c.restore()
}
function paint(now){
 frame=requestAnimationFrame(paint);
 const menu=scene==='menu';
 if(now-last<(menu?40:30))return;
 last=now;
 const t=now*.001,snow=scene==='frost';
 c.clearRect(0,0,440,887);
 if(scene==='robots')clockwork(t);
 else if(snow)frost(t);
 else if(!menu)grove(t,scene==='aliens');
 const color=({frost:'#e9ffff',aliens:'#ffb5fc',robots:'#78fafa'})[scene]||'#ffdb75';
 // In text-heavy menus leave the reading column entirely clear.
 for(let i=0;i<(snow?66:menu?16:36);i++){
  const a=(i*.618+t*(.052+.011*(i%5)))%1;
  const x=menu?(i%2?440:0)+(i%2?-1:1)*(11+13*sin(i*47+t*.73)+16*abs(cos(i))):218+204*sin(i*35)+sin(i+2.4*a*PI)*23;
  const y=(snow?a:1-a)*887;
  c.globalAlpha=sin(PI*a)*(.66+.28*sin(t*2.6+i))*(menu?.74:1);
  if(i%5===0)glimmer(x,y,3.8+1.4*cos(t*3+i),color);
  else if(snow)ellipse(x,y,1+i%3,1+i%3,color);
  else{light(x,y,7,color,.49);ellipse(x,y,1.8,1.8,'#fffbd8')}
 }
 c.globalAlpha=1
}
function sync(){
 const overlay=root.querySelector('.overlay'),world=overlay?.querySelector('.gallery-world');
 // The ferry menus supply their own ambient motion. Do not keep another
 // animation frame running over the controls, even when its canvas is hidden.
 const menuAir=!document.body.classList.contains('ferry-ui');
 const target=document.hidden||reduce.matches||document.body.classList.contains('reduced-motion')?null:
  world||(menuAir&&overlay&&!overlay.querySelector('.home-art-plane,.dc-hero,.realm-header')?overlay:null);
 if(host===target&&(!target||canvas.parentNode===target))return;
 cancelAnimationFrame(frame);frame=0;canvas.remove();host=target;
 if(!host)return;
 scene=world?world.closest('.gallery').dataset.gallery:'menu';
 canvas.width=440;canvas.height=887;
 host.append(canvas);last=0;frame=requestAnimationFrame(paint)
}
if(c&&root){
 const observer=new MutationObserver(sync);
 observer.observe(root,{childList:true,subtree:true});
 observer.observe(document.body,{attributes:true,attributeFilter:['class']});
 reduce.addEventListener('change',sync);document.addEventListener('visibilitychange',sync);sync()
}

