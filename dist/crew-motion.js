import {heave} from './lily-pond.js';
// Unit coordinates are in hundredths of a portrait. The painted atlas is the
// skin. Each tuple locates the head, the working paw/tool, the supporting
// leg split and the loose extremity (ear, wing, plume, cape or tail).
const books=['circuit','bloom','bramble','frost'];
const bones=[
[
 'patch 60 40 77 67 50 27 20 march punch',
 'coil 60 39 81 61 47 25 25 spring shield',
 'loom 55 44 69 69 52 24 22 hover pulse',
 'spark 56 37 85 48 49 22 58 march cannon',
 'fuse 55 37 80 66 52 24 31 march blast',
 'glint 45 39 75 35 48 24 59 hover star',
 'zip 62 42 73 62 51 21 50 jet dash',
 'hook 49 45 80 36 48 22 56 sneak hook',
 'rook 61 36 62 64 49 21 24 heavy shield',
 'volt 55 42 78 64 52 37 21 spring storm',
 'relay 55 43 73 67 51 29 33 march pulse',
 'bastion 51 32 74 55 47 25 34 heavy shield',
 'ram 64 55 74 68 50 24 36 heavy ram',
 'sentinel 56 42 84 49 55 27 21 march sword',
 'architect 53 35 76 56 52 23 62 march wrench',
 'mechanarch 53 40 81 38 48 20 67 royal sun'
],[
 'vesper 58 38 73 56 45 21 27 wing spore',
 'mycel 46 40 76 29 48 25 61 sneak vine',
 'leech 53 42 74 61 51 19 69 ooze lash',
 'oracle 49 43 80 49 48 24 60 hover star',
 'wisp 60 42 72 55 48 25 67 hover pulse',
 'brood 51 45 73 64 51 26 69 ooze crush',
 'thorn 58 46 79 66 49 22 37 spring thorn',
 'maw 49 36 68 55 47 20 56 heavy bite',
 'prism 56 46 71 65 50 22 34 wing star',
 'molt 58 55 79 59 51 31 34 sneak hook',
 'nexus 52 47 75 60 48 20 42 hover vine',
 'eclipse 50 48 76 39 48 20 66 hover storm',
 'stalker 58 47 78 75 46 26 35 sneak claw',
 'carapace 52 50 75 67 51 18 66 ooze crush',
 'grafter 52 40 77 60 50 20 36 march spore',
 'matriarch 51 43 70 64 49 18 63 hover bloom'
],[
 'pip 69 37 72 60 53 20 29 bound punch',
 'hazel 68 38 76 64 55 22 30 bound toss',
 'bramble 67 38 77 62 53 20 31 heavy shield',
 'flint 65 37 80 58 50 21 34 bound bow',
 'tuck 63 42 79 60 51 22 36 sneak dash',
 'willow 59 38 80 40 53 20 36 bound vine',
 'scout 62 42 80 59 52 19 30 bound cannon',
 'burrow 62 39 49 54 53 21 32 dig pick',
 'oak 55 43 78 67 51 18 33 heavy ram',
 'nib 58 44 68 66 54 21 37 bound toss',
 'maple 65 42 75 60 57 17 32 bound claw',
 'kingnut 65 42 78 62 54 22 37 bound punch',
 'scrapper 60 43 77 58 51 18 38 bound box',
 'dart 58 44 82 53 54 20 35 sneak bow',
 'waykeeper 60 42 80 61 53 19 40 bound sun',
 'kingbriar 61 37 82 35 54 21 33 royal crown'
],[
 'flurry 62 44 74 62 50 31 23 bound dash',
 'sleet 55 41 75 56 48 24 61 wing snow',
 'rimeguard 55 34 76 60 51 22 41 heavy shield',
 'icicle 66 43 76 62 53 24 39 swim frost',
 'snowcap 62 42 72 64 53 19 58 bound snow',
 'drift 65 42 70 68 52 21 54 skate dash',
 'hail 56 43 67 71 51 23 31 wing snow',
 'permafrost 53 38 81 56 50 20 46 heavy crush',
 'glaze 66 46 76 69 55 23 39 skate frost',
 'whiteout 63 46 76 63 50 22 35 sneak snow',
 'hoarfang 62 36 71 72 54 22 53 bound bite',
 'meltwick 55 43 77 62 50 24 60 march sun',
 null,null,null,'wintermere 53 40 77 58 50 21 63 wing blizzard'
]];
const profiles=new Map();
bones.forEach((rows,group)=>rows.forEach((line,index)=>{
 if(!line)return;
 const [id,...attrs]=line.split(' ');
 const [hx,hy,tx,ty,split,ax,ay]=attrs.slice(0,7).map(Number);
 profiles.set(id,{group,index,hx,hy,tx,ty,split,ax,ay,gait:attrs[7],attack:attrs[8]})
}));
const paints=[['#fffbe0','#5efefa','#0499ac'],['#fff4ff','#fc98ff','#a742da'],['#fff4ab','#ffc24b','#df551d'],['#f1ffff','#82eaff','#3272e0']];
const {sin,cos,PI,min,max,abs,sqrt}=Math,tau=PI*2;
const limit=n=>max(0,min(1,n));
const smooth=n=>(n=limit(n),n*n*(3-2*n));
const beat=(x,c,w)=>smooth(1-abs(x-c)/w);
const images=new Map();
// Low-density displays show a typical pawn at 60–72 pixels.
const grid=16;
let side=(globalThis.devicePixelRatio||1)>1.25?112:92,margin=Math.ceil(side/6),size=side+2*margin;
const svgNS='http://www.w3.org/2000/svg';
function texture(p){
 const src=books[p.group];
 if(!images.has(src)){
  const img=new Image();img.src='lagoon/'+src+'.webp';images.set(src,img)
 }
 const img=images.get(src);
 if(!img.naturalWidth)return;
 const c=document.createElement('canvas');c.width=c.height=side;
 const ctx=c.getContext('2d',{willReadFrequently:true});
 const w=img.naturalWidth/4,h=img.naturalHeight/4;
 ctx.drawImage(img,p.index%4*w,Math.floor(p.index/4)*h,w,h,0,0,side,side);
 const rgba=ctx.getImageData(0,0,side,side).data;
 p.ink=new Uint32Array(rgba.buffer);
 const vertices=p.vertices=[];
 for(let j=0;j<=grid;j++)for(let i=0;i<=grid;i++){
  const x=i*100/grid,y=j*100/grid;
  const joint=(a,b,r,s)=>smooth(1-((x-a)/r)**2-((y-b)/s)**2);
  const face=joint(p.hx,p.hy,32,32),tool=joint(p.tx,p.ty,31,32)*(1-.85*face);
  const loose=joint(p.ax,p.ay,36,42)*(1-face);
  const leg=smooth((y-61)/26)*(1-loose)*(1-tool);
  vertices.push({x,y,face,tool,loose,leg,left:1-2*smooth((x-p.split+5)/10),
   body:smooth((96-y)/38),eye:joint(p.hx,p.hy,20,11),z:12*face+16*tool-11*loose,
   u:i*(side-1)/grid,v:j*(side-1)/grid,X:0,Y:0})
 }
 const tris=p.tris=[];
 for(let j=0;j<grid;j++)for(let i=0;i<grid;i++){
  const a=j*(grid+1)+i,b=a+grid+1;
  let opaque=false;
  for(let y=Math.max(0,Math.floor(j*side/grid)-1);y<min(side,(j+1)*side/grid+1)&&!opaque;y++)
   for(let x=Math.max(0,Math.floor(i*side/grid)-1);x<min(side,(i+1)*side/grid+1);x++)
    if(rgba[(y*side+x)*4+3]){opaque=true;break}
  if(opaque)tris.push(vertices[a],vertices[a+1],vertices[b],vertices[a+1],vertices[b+1],vertices[b])
 }
}
// Scan textured triangles in local space. One pose buffer per actor, no
// per-frame image decoding, canvas readback or requests to the GPU.
function tile(a,b,c,src,dst){
 const x=b.X-a.X,y=b.Y-a.Y,q=c.X-a.X,r=c.Y-a.Y,det=x*r-y*q;
 if(det<.05)return;
 const l=max(0,Math.ceil(min(a.X,b.X,c.X))),h=min(size-1,Math.floor(max(a.X,b.X,c.X)));
 const top=max(0,Math.ceil(min(a.Y,b.Y,c.Y))),bottom=min(size-1,Math.floor(max(a.Y,b.Y,c.Y)));
 const du=b.u-a.u,dv=b.v-a.v,eu=c.u-a.u,ev=c.v-a.v;
 for(let j=top;j<=bottom;j++){
  let s=(l-a.X)*r-(j-a.Y)*q,t=(j-a.Y)*x-(l-a.X)*y;
  for(let i=l;i<=h;i++,s+=r,t-=y){
   if(s<-.0001||t<-.0001||s+t>det+.0001)continue;
   const u=min(side-1.001,a.u+(du*s+eu*t)/det),v=min(side-1.001,a.v+(dv*s+ev*t)/det);
   const n=(v|0)*side+(u|0),f=(u*256)&255,g=(v*256)&255;
   const A=src[n],B=src[n+1],C=src[n+side],D=src[n+side+1];
   if(!(A|B|C|D))continue;
   const mask=0xff00ff;
   const p=(((A&mask)*(256-f)+(B&mask)*f)>>>8)&mask;
   const m=(((C&mask)*(256-f)+(D&mask)*f)>>>8)&mask;
   const o=((((A>>>8)&mask)*(256-f)+((B>>>8)&mask)*f)>>>8)&mask;
   const k=((((C>>>8)&mask)*(256-f)+((D>>>8)&mask)*f)>>>8)&mask;
   dst[j*size+i]=(((p*(256-g)+m*g)>>>8)&mask)|((o*(256-g)+k*g)&0xff00ff00)
  }
 }
}

// Wind-up, contact and follow-through are timed to the command's release.
// A unit can walk and then attack in the same order.
// Additional pose controls relative to the character's own joints.
// Lift, wind-up, follow-through, tool reach & elevation, head nod, tail drag.
const gestures={
 aim:[0,-.03,.02,-6,-4,-.04,2],fire:[0,.02,-.084,-3,-2,-.06,1],
 bash:[1,-.04,.06,4,2,.06,-3],block:[0,-.02,.01,1,-6,-.06,2],
 breathe:[2,-.06,.045,-2,-1,-.10,4],bite:[2,-.03,.058,2,2,.08,4],
 conduct:[4,-.055,0,-3,-9,-.06,5],dive:[8,-.05,.07,3,3,.10,-5],
 draw:[0,.02,-.072,-6,0,-.04,-4],dig:[3,-.03,.084,-1,7,.12,4],
 gaze:[5,-.01,-.018,-3,-3,-.12,3],lash:[3,-.065,.044,4,0,.08,-5],
 lob:[4,-.095,.055,1,-8,-.08,-5],mend:[1,.045,.026,2,1,.115,2],
 pour:[0,.02,.05,1,0,.08,3],raise:[5,-.065,-.04,-3,-10,-.09,5],
 recoil:[3,.01,-.085,-5,-4,-.06,0],reel:[0,.05,-.087,-7,1,-.065,-5],
 signal:[1,-.02,.014,2,-7,-.076,6],sing:[4,-.04,-.03,-1,-5,-.13,4],
 skate:[2,.012,.034,2,-1,-.06,-6],slam:[6,-.065,.085,0,6,.11,-2],
 snatch:[2,.04,-.05,-6,3,.04,-3],spin:[4,-.05,.04,4,0,-.02,6],
 spring:[9,-.024,.029,2,-2,-.05,-4],sprint:[2,.024,.054,1,2,.04,-5],
 stab:[1,-.03,.046,5,-2,.02,-1],sweep:[2,-.045,.06,3,-4,.03,4],
 toss:[2,-.071,.031,2,-6,.051,-3],wrench:[0,.046,.02,-1,0,.07,2]
};

function pose(r,clock){
 const {p,buf,ctx}=r,{gait,attack}=p;
 const t=clock*.001+r.seed,phase=t*(1.88+p.index%5*.105);
 const frozen=r.frozen;
 const fly=['wing','hover','jet','swim'].includes(gait),heavy=gait==='heavy';
 const breath=frozen?0:sin(phase),look=frozen?0:sin(t*1.39)*(.5+.5*sin(t*.89));
 const blink=frozen?0:beat(t%(3.7+p.index*.073),2.3,.105);
 let walk=0,stride=0,raise=0,wind=0,fire=0,recover=0,hit=0,angle=0,charge=0,time=0;
 let facing=r.facing,gesture='',motion=null;
 for(const order of r.orders){
  const u=(clock-order.at)/order.ms;
  if(u<0||u>1)continue;
  if(order.kind==='hit'){hit=beat(u,.28,.28);continue}
  if(order.kind==='walk'){
   walk=smooth(u*7)*smooth((1-u)*7);
   stride=u*order.steps*tau;raise=sin(PI*(u*order.steps%1));
  }else{
   time=u;gesture=order.gesture;motion=gestures[gesture];
   const release=order.release;
   charge=smooth(u/(release*.8))*smooth((release+.1-u)/.15);
   wind=beat(u,release*.65,release*.35);
   fire=beat(u,release,min(.24,release*.43));
   recover=beat(u,release+(1-release)*.45,(1-release)*.42);
   angle=order.angle;
  }
  if(abs(order.x)>.12)facing=order.x<0?-1:1
 }
 while(r.orders.length&&r.orders[0].at+r.orders[0].ms<clock)r.orders.shift();
 // Pivot with the near foot, then plant it before striding or striking.
 const dt=max(0,min(.05,(clock-r.stamp)/1000));r.stamp=clock;
 if(facing!==r.facing)r.facing=facing;
 r.turn+=Math.sign(facing-r.turn)*min(abs(facing-r.turn),dt*17);
 const turn=(1-abs(r.turn))**2;
 const pace=sin(stride),step=walk*pace,load=walk*cos(stride);
 const leap=['bound','spring','dig'].includes(gait),slide=gait==='skate';
 const pumping=heavy?.74:slide?.47:1;
 const lift=walk*raise*(leap?6:fly?2:heavy?1.4:3);
 const float=fly?sin(phase*1.48)*2.6:0;
 const [up,draw,thrust,extend,elevate,head,drag]=motion||[0,0,0,0,0,0,0];
 const action=sin(time*PI)**2;
 const swivel=gesture==='spin'||gesture==='sweep'?action*sin(time*tau):0;
 const work=gesture==='mend'||gesture==='wrench'||gesture==='dig'?action*sin(time*tau*2):0;
 const bounce=walk*(.9*cos(stride*2)-.7)-lift+float-up*action+2.4*work;
 const kick=(leap?load*4:slide?step*7:step*5.2)*pumping;
 const wing=gait==='wing'&&!frozen?sin(t*6.1+stride)*(.46+.54*walk):0;
 const heavyHit=['crush','ram','shield','bite'].includes(attack),thrower=['pick','sword','hook','lash','claw','toss','wrench'].includes(attack);
 const aim=sin(angle),swing=fire-wind*.7;
 const lean=draw*wind+fire*thrust+.066*swivel+(heavyHit?.17:.108)*swing+walk*(heavy?.052:.09)+step*.026+look*.017-hit*.085;
 const pitch=turn*.45+wind*.12-fire*.14;
 const depth=sin(pitch);
 const shift=sin(lean),roll=cos(lean);
 const nod=head*action+.04*work+breath*.023+step*.07-wind*.09+fire*(.06+aim*.085)+look*.052;
 const curl=thrower?-.38*wind+.29*fire-.1*recover:attack==='bow'?-.08*wind:0;
 const punch=extend*action+swivel*4+(attack==='box'?11:heavyHit?5.3:8)*fire-4*wind+(attack==='cannon'?-4:1)*recover;
 const toolY=elevate*action+4*work-(thrower?9:3)*wind+(thrower?3:1)*fire+aim*fire*6;
 const wag=drag*action+swivel*4+(frozen?0:sin(phase*1.32-.5)*2.45)+step*3.8+wind*2.6-fire*4;
 const flap=frozen?0:sin(t*1.86)*1.45+wing*9+walk*2;
 const stomp=heavyHit?fire:0;
 const jaw=attack==='bite'?wind:0;
 const casting=['sun','bloom','blizzard','star','crown'].includes(attack)?charge:0;
 const reach=attack==='bow'?-6*wind+fire*3:0;
 const hop=gait==='ooze'?sin(phase*1.8)*1.1:0;
 const L=side/100;
 for(const v of p.vertices){
  const {x,y,body,face,tool,loose,leg,left,z}=v;
  let X=x-50,Y=y-84;
  // Perspective yaw and a counter-rotating head keep the visor aligned.
  X=X*(1-.48*turn)+depth*z;
  X+=(-nod*(y-p.hy)+look*1.45)*face+stomp*face*2.2;
  Y-=casting*(face*3+tool*8+loose*3);
  Y+=jaw*(tool*4.6-face*3);
  if(attack==='shield'){X+=tool*fire*3;Y+=leg*left*fire*2}
  if(attack==='box')X-=loose*fire*4.5;
  if(attack==='bow')X-=4.8*wind*v.body*max(0,1-tool-face-loose);
  if(gait==='swim')Y+=loose*sin(phase*1.6+stride)*4;
  Y+=nod*(x-p.hx)*face+blink*v.eye*(p.hy-y)*.7;
  const support=left*leg;
  X+=support*kick+(hop*(x-50)*.06)*(1-body);
  Y-=leg*(fly?0:slide?1.6:6.2)*max(0,(left*step));
  X+=(-step*4+reach)*body*max(0,1-face-loose-tool)*limit((50-x)/25);
  X+=tool*(punch-step*3.7-(y-p.ty)*curl);
  Y+=tool*(toolY+breath*.9+load*1.9+(x-p.tx)*curl);
  X+=loose*(wag*(p.group===2?1.25:1)-abs(wing)*2.8);
  Y+=loose*(flap+(gait==='royal'?walk*3:0));
  if(gait==='wing'){Y+=max(0,(x-74)/26)*wing*8;X-=max(0,(x-74)/26)*abs(wing)*3}
  const squash=body*(breath*(heavy?1.12:1.55)+walk*.9+wind*(heavyHit?5.1:3.3)+hit*3.1+turn*2.6+hop);
  Y+=squash;
  X+=body*(fire*2.2-hit*3.6)+X*.011*breath*body;
  v.X=margin+L*(50+X*roll-Y*shift);
  v.Y=margin+L*(84+bounce+Y*roll+X*shift*body)
 }
 r.pixels.fill(0);
 const a=p.tris;
 for(let i=0;i<a.length;i+=3)tile(a[i],a[i+1],a[i+2],p.ink,r.pixels);
 ctx.putImageData(buf,0,0);
 ctx.save();ctx.translate(margin,margin);ctx.scale(L,L);
 if(!frozen){
  const [white,hot,tint]=paints[p.group];
  if(fly||slide||gait==='dig'){
   const n=fly?3:walk>0?5:0;
   for(let j=0;j<n;j++){
    const f=(t*(.77+walk)+j/n)%1;
    star(ctx,32+13*cos(t+j*5)-walk*24*f,82+f*17,1.85*sin(f*PI),hot)
   }
  }
  if((!motion||['bash','stab','sweep','bite','dive','fire'].includes(gesture))&&(charge>0||fire>0||recover>0)){
   const origin=p.vertices[Math.round(p.ty*grid/100)*(grid+1)+Math.round(p.tx*grid/100)];
   drawStrike(ctx,attack,(origin.X-margin)/L,(origin.Y-margin)/L,charge,fire,recover,aim,time,white,hot,tint)
  }
  if(hit>0){star(ctx,46,48,hit*15,white);star(ctx,28,38,hit*6,hot)}
 }
 ctx.restore();
 if((r.turn<0)!==r.mirrored){r.mirrored=r.turn<0;r.setDirection(r.mirrored?'scale(-1 1)':'scale(1)')}
}
function star(c,x,y,r,color){
 c.fillStyle=color;c.beginPath();c.moveTo(x,y-r);
 for(let k=0;k<8;k++){const a=k*PI/4-PI/2,s=k%2?r*.3:r;c.lineTo(x+s*cos(a),y+s*sin(a))}
 c.closePath();c.fill()
}
function drawStrike(c,attack,x,y,charge,fire,recover,aim,u,white,hot,tint){
 const power=max(fire,charge,recover*.5);
 const magic=['sun','star','storm','spore','snow','frost','bloom','blizzard','crown','pulse'].includes(attack);
 c.save();c.translate(x,y);c.rotate(aim*.7);c.lineCap='round';c.globalAlpha=power;
 if(magic||attack==='cannon'||attack==='blast'){
  const r=12*charge+9*fire;
  if(r>.1){
   const g=c.createRadialGradient(0,0,0,0,0,r*1.5);
   g.addColorStop(0,'#fff');g.addColorStop(.38,hot);g.addColorStop(1,tint+'00');
   c.fillStyle=g;c.fillRect(-2*r,-2*r,4*r,4*r);
   c.strokeStyle=white;c.lineWidth=1.25;
   for(let i=0;i<(magic?6:4);i++){
    c.rotate(Math.PI/(magic?3:2));
    c.beginPath();c.moveTo(4,0);c.lineTo(r+4,0);c.stroke();
    if(magic)star(c,r*1.12,2,3.2,white)
   }
  }
 }else if(['shield','box','ram','punch','crush','dash','bite'].includes(attack)){
  c.globalAlpha=fire;
  for(let i=0;i<2;i++){
   c.strokeStyle=i?white:hot;c.lineWidth=i?2:4;
   c.beginPath();c.arc(-8,0,17+fire*7-i*5,-1.05,1.05);c.stroke()
  }
  for(let i=-1;i<=1;i++)star(c,16-abs(i)*4,i*15,4,white)
 }else if(attack==='bow'){
  c.strokeStyle=white;c.lineWidth=1.7;
  c.beginPath();c.moveTo(-19*charge,0);c.lineTo(14,0);c.stroke();star(c,14,0,5,hot)
 }else{
  const n=attack==='claw'?3:1;
  c.globalAlpha=fire*.95;
  for(let i=0;i<n;i++){
   c.translate(-4,5);c.rotate((u-.52)*1.9);
   c.fillStyle=i%2?white:hot;
   c.beginPath();c.moveTo(-12,-32);c.quadraticCurveTo(35,-9,3,28);c.quadraticCurveTo(24,-7,-12,-32);c.fill();
   c.strokeStyle=white;c.lineWidth=1.4;c.stroke()
  }
 }
 c.restore()
}

// Animate independently of board layout, pathfinding and scene painting.
// Only orders and state changes cross threads. An ordinary canvas stays
// in place until the worker has actually finished its first pose.
const background=typeof document==='undefined';
function buffer(canvas){
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 const buf=ctx.createImageData(size,size);
 return {ctx,buf,pixels:new Uint32Array(buf.data.buffer)}
}
if(background){
 const actors=new Map();
 let running=false,raf=0,offset=0,meter=false;
 function paint(now){
  raf=0;
  if(!running||!actors.size)return;
  let drawn=0;
  for(const r of actors.values()){
   if(r.frozen&&r.ready)continue;
   pose(r,now+offset);drawn++;
   if(!r.ready){r.ready=true;postMessage({id:r.id,ready:true})}
  }
  if(meter&&drawn)report(now,drawn);
  if(drawn)raf=requestAnimationFrame(paint)
 }
 self.onmessage=({data:d})=>{
  const {id}=d,r=actors.get(id);
  if(d.canvas){
   side=d.side;margin=d.margin;size=d.canvas.width;
   offset=d.origin-performance.timeOrigin;meter=d.measure;
   const setDirection=transform=>postMessage({id,transform});
   actors.set(id,{...d,...buffer(d.canvas),setDirection});
  }else if(d.drop)actors.delete(id);
  else if(d.order&&r)r.orders.push(d.order);
  else if(d.clear&&r)r.orders.length=0;
  else if('frozen' in d&&r){r.frozen=d.frozen;r.ready=false}
  if('active' in d)running=d.active;
  if(!raf&&running&&actors.size)raf=requestAnimationFrame(paint)
 }
}
let available=!background&&!!globalThis.Worker&&!!globalThis.HTMLCanvasElement?.prototype.transferControlToOffscreen;
const pool=[],registry=new Map();
let serial=0;
function fallback(){
 available=false;
 for(const w of pool)w.terminate();
 pool.length=0;
 for(const r of registry.values()){
  clearTimeout(r.timeout);r.thread=null;
  if(r.surface?.isConnected)r.surface.replaceWith(r.canvas);
  else r.node.replaceChildren(r.canvas);
  r.surface=null;r.ready=false;r.mirrored=undefined;r.host.classList.remove('playing')
 }
 registry.clear();resume()
}
function drawRemote(r){
 try{
  const id=++serial;
  const slot=(id-1)%(navigator.hardwareConcurrency>=4?2:1);
  if(!pool[slot]){
   const w=new Worker(import.meta.url,{type:'module'});
   pool[slot]=w;
   w.onerror=fallback;
   w.onmessage=({data})=>{
    if(data.fps){
     w.stats=data;
     const reports=pool.filter(worker=>worker.stats&&worker.count).map(worker=>worker.stats);
     if(reports.length)display(min(...reports.map(v=>v.fps)),max(...reports.map(v=>v.worst)),registry.size);
     return
    }
    const a=registry.get(data.id);if(!a)return;
    if(data.transform)mirrorPiece(a,data.transform);
    if(data.ready){
     clearTimeout(a.timeout);
     a.canvas.replaceWith(a.surface);a.ready=true;
     if(enabled())syncStage()
    }
   };
   w.count=0
  }
  const w=r.thread=pool[slot];
  w.count++;w.active=true;
  r.id=id;registry.set(id,r);
  r.surface=r.canvas.cloneNode();
  const canvas=r.surface.transferControlToOffscreen();
  const {p,seed,orders,turn,facing,stamp,frozen}=r;
  w.postMessage({id,p,seed,orders,turn,facing,stamp,frozen,side,margin,canvas,origin:performance.timeOrigin,measure,active:true},[canvas]);
  r.timeout=setTimeout(()=>{if(!r.ready&&enabled())fallback()},2500)
 }catch{fallback()}
}
// A transformed SVG foreignObject can create a separate Safari compositing
// layer at the page origin. Keep bitmap surfaces in normal HTML. The board
// owns hit testing and animations, including pan, zoom and movement paths.
let plane,fx;
function stage(){
 if(plane?.isConnected)return;
 const board=document.getElementById('board');
 plane=document.createElement('div');plane.className='crew-plane';
 plane.setAttribute('aria-hidden','true');
 fx=document.createElementNS(svgNS,'svg');fx.classList.add('crew-fx');
 fx.setAttribute('width','1');fx.setAttribute('height','1');
 fx.append(document.getElementById('effects'));plane.append(fx);board.after(plane)
}
function syncStage(){
 if(!plane?.isConnected)return;
 const board=document.getElementById('board'),box=plane.getBoundingClientRect(),m=board.getScreenCTM();
 if(!m||!m.a||!m.d||!box.width||!board.getClientRects().length){plane.style.visibility='hidden';return}
 const sx=box.width/100,sy=box.height/100;
 // The grid can be foreshortened to fit a short phone. Keep the figures
 // proportional and their feet locked to the projected cell centers.
 const kx=Math.min(1,m.d/m.a),ky=Math.min(1,m.a/m.d);
 const matrix=(v,x=1,y=1,rise=0)=>'matrix('+[x*v.a/sx,x*v.b/sy,y*v.c/sx,y*v.d/sy,(v.e-box.left)/sx,(v.f+m.d*rise-box.top)/sy].join(',')+')';
 const list=[];
 for(const [g,r] of cast){
  if(!g.isConnected)continue;
  const v=g.getScreenCTM();
  if(v){
   const rise=heave((v.e-m.e)/m.a,(v.f-m.f)/m.d);
   list.push([r,matrix(v,kx,ky,rise),getComputedStyle(g).opacity])
  }
 }
 plane.style.visibility='visible';
 fx.style.transform=matrix(m);
 for(const [r,transform,opacity] of list){
  r.wrap.style.transform=transform;r.wrap.style.opacity=opacity;
  const on=r.ready&&!reduce.matches&&!document.body.classList.contains('reduced-motion');
  if(on!==r.shown||r.host.classList.contains('playing')!==on){
   r.wrap.hidden=!on;r.host.classList.toggle('playing',on);r.shown=on
  }
 }
}
function layer(w,canvas){
 stage();
 const wrap=document.createElement('div'),node=document.createElement('div'),tags=document.createElementNS(svgNS,'svg');
 wrap.className='crew-piece';wrap.hidden=true;node.className='crew-body';tags.setAttribute('width','1');tags.setAttribute('height','1');
 const W=w*size/side;
 node.style.cssText='width:'+W+'px;height:'+W+'px;left:'+(-W/2)+'px;top:'+(15-w-margin*w/side)+'px';
 node.append(canvas);wrap.append(node,tags);plane.insertBefore(wrap,fx);
 return {wrap,node,tags}
}
function mirrorPiece(r,transform){r.node.style.transform=transform==='scale(-1 1)'?'scaleX(-1)':'none'}
function release(r){
 r?.wrap.remove();
 if(!r?.thread)return;
 clearTimeout(r.timeout);r.thread.postMessage({id:r.id,drop:true});
 r.thread.count--;registry.delete(r.id);r.thread=null
}
function runThreads(active){
 for(const w of pool)if(w.active!==active){w.active=active;w.postMessage({active})}
}
const cast=new Map(),reduce=!background&&matchMedia('(prefers-reduced-motion: reduce)');
let frame=0;
const measure=new URLSearchParams(location.search).get('fps')==='1';
let since=0,count=0,worst=0,prior=0;
function report(now,n){
 if(!since||now-prior>700){since=prior=now;count=worst=0}
 count++;worst=Math.max(worst,now-prior);prior=now;
 if(now-since>=2000){
  const fps=(count-1)*1000/(now-since);
  if(background)postMessage({fps,worst});else display(fps,worst,n);
  since=0
 }
}
function display(fps,gap,n){
 const el=document.getElementById('relay-fps');if(!el)return;
 el.textContent='RELAY · '+n+' units · '+fps.toFixed(1)+' fps · '+Math.round(gap)+'ms max'
}
function enabled(){return !document.hidden&&!reduce.matches&&!document.body.classList.contains('reduced-motion')&&!document.querySelector('#modal-root .overlay')}
function tick(now){
 frame=0;if(!enabled())return;
 let visible=false,drawn=0;
 for(const [g,r] of cast){
  if(!g.isConnected){release(r);cast.delete(g);continue}
  visible=true;
  if(!r.p.ink)texture(r.p);
  if(!r.p.ink)continue;
  const frozen=g.classList.contains('frozen');
  if(r.thread&&r.frozen!==frozen)r.thread.postMessage({id:r.id,frozen});
  if(frozen&&r.frozen&&r.ready)continue;
  r.frozen=frozen;
  if(available&&!r.thread)drawRemote(r);
  if(r.thread){
   while(r.orders.length&&r.orders[0].at+r.orders[0].ms<now)r.orders.shift()
  }else{pose(r,now);drawn++;r.ready=true}
  
 }
 syncStage();
 if(measure&&drawn)report(now,drawn);
 runThreads(visible);
 if(visible)frame=requestAnimationFrame(tick)
}
function resume(){
 runThreads(enabled());
 if(reduce.matches||document.body.classList.contains('reduced-motion')){
  for(const r of cast.values()){r.orders.length=0;r.thread?.postMessage({id:r.id,clear:true});r.host.classList.remove('playing');r.wrap.hidden=true;r.shown=false}
 }
 if(!frame&&cast.size&&enabled())frame=requestAnimationFrame(tick)
}
if(!background){
document.addEventListener('visibilitychange',resume);reduce.addEventListener('change',resume);
new MutationObserver(resume).observe(document.querySelector('#modal-root'),{childList:true});
new MutationObserver(resume).observe(document.body,{attributes:true,attributeFilter:['class']});
}
export function rig(g,id,rival){
 const p=profiles.get(id);if(!p)return;
 const host=g.querySelector('.unit-art');
 let r=cast.get(g);
 if(!r||r.p!==p){
  release(r);
  const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
  const local=buffer(canvas);
  const {wrap,node,tags}=layer(p.index===15?105:94,canvas);
  const facing=rival?-1:1;
  r={g,p,node,wrap,tags,canvas,setDirection:transform=>mirrorPiece(r,transform),...local,orders:[],seed:p.index*.83+p.group*.37+(rival?1.18:.14),turn:facing,facing,stamp:performance.now()};
  cast.set(g,r)
 }
 r.host=host;
 const badges=[];
 for(let tag=host.nextElementSibling;tag&&!tag.classList.contains('unit-name');tag=tag.nextElementSibling)badges.push(tag.cloneNode(true));
 r.tags.replaceChildren(...badges);
 r.wrap.style.zIndex=Array.prototype.indexOf.call(g.parentElement.children,g)+1;
 if(r.shown)host.classList.add('playing');
 if(!r.hit){r.hit=document.createElementNS(svgNS,'rect');r.hit.setAttribute('x',-30);r.hit.setAttribute('y',-54);r.hit.setAttribute('width',60);r.hit.setAttribute('height',55);r.hit.setAttribute('fill','transparent')}
 host.before(r.hit);
 if(!frame)frame=requestAnimationFrame(tick)
}
function cue(g,kind,delay,ms,steps,x,y,release=0,gesture=''){
 const r=cast.get(g);if(!r||reduce.matches||document.body.classList.contains('reduced-motion'))return;
 const length=Math.hypot(x,y)||1;
 const order={kind,at:performance.now()+delay,ms,steps,x:x/length,angle:Math.atan2(y,abs(x)),release,gesture};
 r.orders.push(order);r.thread?.postMessage({id:r.id,order});
}
export function walk(g,pts,at,duration,forced){
 const a=pts[0],b=pts.at(-1);
 cue(g,forced?'hit':'walk',at,duration,pts.length-1,b.x-a.x,b.y-a.y)
}
export function perform(g,from,to,delay,ms,gesture){
 const span=ms+205;
 cue(g,'attack',delay,span,1,to.x-from.x,to.y-from.y,ms/span,gesture)
}
export function attack(g,from,to,delay,contact){
 const windup=min(240,delay);
 cue(g,'attack',delay-windup,contact+windup+235,1,to.x-from.x,to.y-from.y,(contact+windup)/(contact+windup+235))
}
export function flinch(g,delay){cue(g,'hit',delay,315,1,0,0)}
export function clear(){
 for(const r of cast.values()){
  r.orders.length=0;r.thread?.postMessage({id:r.id,clear:true});
  for(const a of r.g.getAnimations())a.cancel();
 }
}
