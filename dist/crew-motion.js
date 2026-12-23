import {heave} from './lily-pond.js';
// Gait and strike style are shared by both views.
const books=['circuit','bloom','bramble','frost'];
const bones=[
[
 'patch march punch',
 'coil spring shield',
 'loom hover pulse',
 'spark march cannon',
 'fuse march blast',
 'glint hover star',
 'zip jet dash',
 'hook sneak hook',
 'rook heavy shield',
 'volt spring storm',
 'relay march pulse',
 'bastion heavy shield',
 'ram heavy ram',
 'sentinel march sword',
 'architect march wrench',
 'mechanarch royal sun'
],[
 'vesper wing spore',
 'mycel sneak vine',
 'leech ooze lash',
 'oracle hover star',
 'wisp hover pulse',
 'brood ooze crush',
 'thorn spring thorn',
 'maw heavy bite',
 'prism wing star',
 'molt sneak hook',
 'nexus hover vine',
 'eclipse hover storm',
 'stalker sneak claw',
 'carapace ooze crush',
 'grafter march spore',
 'matriarch hover bloom'
],[
 'pip bound punch',
 'hazel bound toss',
 'bramble heavy shield',
 'flint bound bow',
 'tuck sneak dash',
 'willow bound vine',
 'scout bound cannon',
 'burrow dig pick',
 'oak heavy ram',
 'nib bound toss',
 'maple bound claw',
 'kingnut bound punch',
 'scrapper bound box',
 'dart sneak bow',
 'waykeeper bound sun',
 'kingbriar royal crown'
],[
 'flurry bound dash',
 'sleet wing snow',
 'rimeguard heavy shield',
 'icicle swim frost',
 'snowcap bound snow',
 'drift skate dash',
 'hail wing snow',
 'permafrost heavy crush',
 'glaze skate frost',
 'whiteout sneak snow',
 'hoarfang bound bite',
 'meltwick march sun',
 null,null,null,'wintermere wing blizzard'
]];
// Anchors measured in the paired 100-unit cells. Each tuple gives the front
// eye line, then tool and trailing part centers for front and back art.
const anchors=[
 [
 [46,72,69,50,15,74,68,50,14], [33,75,63,23,64,23,62,77,63],
 [50,50,76,20,30,50,71,20,30], [36,50,58,18,61,20,60,79,62],
 [42,75,67,25,15,23,67,69,17], [40,79,37,22,72,20,35,72,76],
 [43,74,66,18,43,72,66,18,43], [37,81,33,22,70,80,31,28,75],
 [43,50,68,27,19,30,65,72,20], [40,74,62,24,37,74,61,23,39],
 [48,70,71,30,19,28,22,74,27], [25,50,59,18,65,24,56,78,58],
 [53,70,76,26,39,73,69,26,40], [48,78,52,38,19,21,48,42,19],
 [38,72,61,21,58,74,56,28,56], [42,81,37,22,74,82,37,28,75]
 ],[
 [49,50,62,14,54,50,43,14,54], [46,78,35,31,68,19,37,74,73],
 [44,78,71,21,70,78,68,21,70], [42,77,48,22,71,82,42,23,70],
 [50,50,62,22,72,49,28,71,77], [49,75,62,24,70,74,68,26,68],
 [51,80,72,21,70,77,63,22,63], [36,51,68,21,42,76,70,25,36],
 [49,50,65,17,43,51,39,17,43], [63,72,75,23,27,77,73,23,24],
 [56,50,27,20,60,50,24,20,61], [50,84,43,22,73,84,45,20,75],
 [53,77,74,23,73,77,69,23,68], [56,74,73,24,72,77,73,24,70],
 [44,79,63,25,65,23,62,60,25], [46,75,67,22,66,76,69,22,68]
 ],[
 [43,68,70,24,31,72,69,39,49],[42,50,75,26,29,67,71,39,49],
 [45,50,72,22,28,74,69,38,48],[43,50,66,23,32,76,62,39,52],
 [42,66,68,25,31,73,67,37,47],[44,78,37,26,30,20,38,44,53],
 [44,68,64,25,35,24,55,42,49],[44,22,50,24,30,77,48,39,52],
 [45,66,71,25,33,73,68,39,52],[43,50,68,28,29,66,68,40,51],
 [44,68,68,24,31,77,70,38,51],[46,66,66,26,30,74,70,39,52],
 [42,70,63,24,30,73,68,39,53],[41,74,62,22,28,22,62,39,51],
 [43,71,67,25,32,20,68,41,55],[43,77,47,23,68,77,45,39,51]
 ],[
 [51,65,70,34,24,74,58,35,23],[35,77,62,19,61,78,63,19,61],
 [30,50,64,18,64,23,57,73,67],[53,73,65,24,39,50,23,51,76],
 [38,50,69,22,51,71,66,29,64],[40,72,61,24,72,28,65,67,59],
 [47,52,75,16,43,50,25,16,43],[43,78,67,22,66,77,65,23,65],
 [46,73,68,22,61,75,74,25,71],[46,69,71,50,23,73,70,34,52],
 [37,70,75,22,57,70,66,49,70],[43,75,67,24,57,23,66,72,60],
 null,null,null,[38,76,65,22,62,75,60,23,63]
 ]];
const profiles=new Map();
bones.forEach((rows,group)=>rows.forEach((line,index)=>{
 if(!line)return;
 const [id,gait,attack]=line.split(' '),[hy,...joints]=anchors[group][index];
 const pair=[false,true].map(back=>{
  const [tx,ty,ax,ay]=joints.slice(back?4:0);
  const src='lagoon/crew-'+books[group]+(back?'N':'S')+'.webp';
  return {id,src,back,group,index,hx:50,hy:back?group===2?32:36:hy,tx,ty,split:50,ax,ay,gait,attack};
 });
 profiles.set(id,pair);
}));
// Each packed cell uses the same overhead projection and ground contact.
const aligned=new Map();
for(const [slot,id,back,hy,tx,ty,ax,ay] of [
 [0,'patch',false,68,73,76,50,30],[5,'patch',true,43,75,73,50,34],
 [1,'vesper',false,62,50,75,15,54],[6,'vesper',true,49,50,74,15,54],
 [2,'pip',false,73,67,83,50,36],[7,'pip',true,39,71,66,48,70],
 [3,'rimeguard',false,60,50,82,24,61],[8,'rimeguard',true,38,20,62,54,81],
 [4,'matriarch',false,59,50,78,76,74],[9,'mechanarch',true,39,84,50,30,80]
]){
 const p=profiles.get(id)[+back];
 aligned.set(p,{...p,src:'lagoon/overhead.webp',slot,hy,tx,ty,ax,ay});
}
function profile(id,front,test){
 const p=profiles.get(id)?.[front?0:1];
 return (test||p?.index!==15)&&aligned.get(p)||p
}
export function overhead(id,front,test){return profile(id,front,test)?.slot!==undefined}
function width(p){return p.slot!==undefined?84:p.index===15?103:p.id==='vesper'||p.id==='hail'?98:p.gait==='heavy'?92:87}
export function figure(id,front,test=false){
 const p=profile(id,front,test),w=width(p),slot=p.slot??p.index;
 return '<svg class="board-skin" x="'+(-w/2)+'" y="'+((p.slot!==undefined?21:15)-w)+'" width="'+w+'" height="'+w+'" overflow="hidden" viewBox="'+slot%4*100+' '+Math.floor(slot/4)*100+' 100 100"><image href="'+p.src+'" width="400" height="400"/></svg>'
}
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
 const src=p.src;
 if(!images.has(src)){
  const img=new Image();img.src=src;images.set(src,img)
 }
 const img=images.get(src);
 if(!img.naturalWidth)return;
 const c=document.createElement('canvas');c.width=c.height=side;
 const ctx=c.getContext('2d',{willReadFrequently:true});
 const w=img.naturalWidth/4,h=img.naturalHeight/4;
 const slot=p.slot??p.index;
 ctx.drawImage(img,slot%4*w,Math.floor(slot/4)*h,w,h,0,0,side,side);
 const rgba=ctx.getImageData(0,0,side,side).data;
 p.ink=new Uint32Array(rgba.buffer);
 const vertices=p.vertices=[];
 for(let j=0;j<=grid;j++)for(let i=0;i<=grid;i++){
  const x=i*100/grid,y=j*100/grid;
  const joint=(a,b,r,s)=>smooth(1-((x-a)/r)**2-((y-b)/s)**2);
  const face=joint(p.hx,p.hy,32,32),tool=joint(p.tx,p.ty,31,32)*(1-.85*face);
  const tail=p.group===2&&p.back;
  const loose=joint(p.ax,p.ay,tail?27:35,tail?34:39)*(tail?1:1-face);
  const leg=smooth((y-61)/26)*(1-loose)*(1-tool);
  vertices.push({x,y,face,tool,loose,leg,left:1-2*smooth((x-p.split+5)/10),
   span:smooth((abs(x-50)-17)/32)*smooth((94-y)/26),
   hem:smooth((y-47)/36)*smooth((abs(x-50)-9)/23),
   spring:smooth((82-y)/44),body:smooth((96-y)/38),eye:p.back||p.id==="maw"?0:joint(p.hx,p.hy,24,11),z:12*face+16*tool-11*loose,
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
 let lateral=0,forward=0,gesture='',motion=null;
 for(const order of r.orders){
  const u=(clock-order.at)/order.ms;
  if(u<0||u>1)continue;
  if(order.kind==='hit'){hit=beat(u,.28,.28);continue}
  if(order.kind==='walk'){
   walk=smooth(u*7)*smooth((1-u)*7);
   const distance=(u<.5?2*u*u:1-2*(1-u)**2)*order.steps;
   stride=distance*tau;raise=sin(PI*(distance%1))**2;
   const segment=order.route?.[Math.min(order.steps-1,Math.floor(distance))];
   lateral=segment?segment[0]:order.x;forward=segment?segment[1]:sin(order.angle);
  }else{
   time=u;gesture=order.gesture;motion=gestures[gesture];
   const release=order.release;
   charge=smooth(u/(release*.8))*smooth((release+.1-u)/.15);
   wind=beat(u,release*.65,release*.35);
   fire=beat(u,release,min(.24,release*.43));
   recover=beat(u,release+(1-release)*.45,(1-release)*.42);
   angle=order.angle;lateral=order.x;forward=sin(angle);
  }

 }
 while(r.orders.length&&r.orders[0].at+r.orders[0].ms<clock)r.orders.shift();
 // Keep equipment on its painted side. Ease into the direction of travel
 // and bring the shoulders back over the feet as the step settles.
 const dt=max(0,min(.05,(clock-r.stamp)/1000));r.stamp=clock;
 r.yaw+=(lateral*walk-r.yaw)*(1-Math.exp(-dt*22));
 const turn=r.yaw;
 const pace=sin(stride),step=walk*pace,load=walk*cos(stride);
 const leap=['bound','spring','dig'].includes(gait),slide=gait==='skate';
 const pumping=heavy?.74:slide?.47:1;
 const lift=walk*raise*(leap?6:fly?2:heavy?1.4:3);
 const float=fly&&!frozen?sin(phase*1.48)*2.6:0;
 const [up,draw,thrust,extend,elevate,head,drag]=motion||[0,0,0,0,0,0,0];
 const action=sin(time*PI)**2;
 const swivel=gesture==='spin'||gesture==='sweep'?action*sin(time*tau):0;
 const work=gesture==='mend'||gesture==='wrench'||gesture==='dig'?action*sin(time*tau*2):0;
 const bounce=walk*(.9*cos(stride*2)-.7)-lift+float-up*action+2.4*work;
 const kick=(leap?load*4:slide?step*7:step*5.2)*pumping;
 const wing=gait==='wing'&&!frozen?sin(t*(p.id==="wintermere"?3.9:6.1)+stride)*(.46+.54*walk):0;
 const heavyHit=['crush','ram','shield','bite'].includes(attack),thrower=['pick','sword','hook','lash','claw','toss','wrench'].includes(attack);
 const aim=forward,swing=fire-wind*.7;
 const lean=lateral*(draw*wind+fire*thrust+(heavyHit?.135:.094)*swing)+.062*swivel+turn*(heavy?.047:.084)+step*.034+look*.017+hit*.042;
 const pitch=turn*.22+lateral*(wind*.1-fire*.12);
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
 const hop=!frozen&&gait==='ooze'?sin(phase*1.8)*1.1:0;
 const L=side/100;
 const pinions=gait==='wing'||gait==='jet',spring=gait==='spring';
 const cloak=gait==='royal'||p.id==='glint'||p.id==='matriarch'||p.id==='rimeguard'||p.id==='wintermere';
 const arm=p.tx<44?-1:1,tail=p.group===2&&p.back;
 const surge=forward*((heavyHit?7:5)*fire-3*wind)+walk*forward*1.8;
 const pulse=frozen?0:sin(phase*1.54+1.1);
 const coil=spring?2.2*pulse+4*load+5*wind-3*fire:0;
 for(const v of p.vertices){
  const {x,y,body,face,tool,loose,leg,left,z}=v;
  let X=x-50,Y=y-84;
  // Perspective yaw and a counter-rotating head keep the visor aligned.
  X=X*(1-.037*turn*turn)+depth*z;
  X+=(-nod*(y-p.hy)+look*1.45)*face+stomp*face*2.2*lateral;
  Y-=casting*(face*3+tool*8+loose*3);
  Y+=jaw*(tool*4.6-face*3);
  if(attack==='shield'){X+=tool*fire*3*lateral;Y+=leg*left*fire*2}
  if(attack==='box')X-=loose*fire*4.5;
  if(attack==='bow')X-=4.8*lateral*wind*v.body*max(0,1-tool-face-loose);
  if(gait==='swim')Y+=loose*sin(phase*1.6+stride)*4;
  Y+=nod*(x-p.hx)*face+blink*v.eye*(p.hy-y)*.7;
  const support=left*leg;
  X+=support*kick*(.32+.68*abs(lateral))+(hop*(x-50)*.06)*(1-body);
  Y-=leg*(fly?0:slide?1.6:6.2)*max(0,(left*step));
  X+=(-step*4+reach)*body*max(0,1-face-loose-tool)*limit((50-x)/25);
  X+=tool*(lateral*punch-step*2.3-arm*(y-p.ty)*curl*.69);
  Y+=tool*(toolY*.78+breath*.9+load*1.9+arm*(x-p.tx)*curl*.75+forward*punch*.52);
  X+=loose*(wag*(tail?1.36:pinions?.25:.85)-turn*2.5);
  Y+=loose*(pinions?0:flap+(gait==='royal'?walk*3:0));
  if(pinions&&!frozen){
   const span=v.span;
   const flex=gait==='jet'?sin(t*13)*(.4+walk):wing;
   Y+=span*(flex*11-5*charge);X-=(x-50)*span*abs(flex)*.11;
  }
  if(cloak&&!frozen){
   const hem=v.hem;
   X+=hem*(sin(phase*1.6+y*.047)*1.85-turn*4-lateral*fire*4);
   Y-=hem*(pulse+walk*3+charge*4);
  }
  if(gait==='ooze')Y+=support*(pulse*2.4+step*3);
  if(gait==='dig')Y+=body*walk*(3+load*3);
  if(gait==='sneak')Y+=body*walk*3.2;
  Y+=coil*v.spring+surge*body;
  const squash=body*(breath*(heavy?1.12:1.55)+walk*.9+wind*(heavyHit?5.1:3.3)+hit*3.1+abs(turn)*1.2+hop);
  Y+=squash;
  X+=body*(fire*2.2*lateral+hit*.9)+X*.011*breath*body;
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
    star(ctx,50+15*cos(t+j*5)-turn*22*f,82+f*17,1.85*sin(f*PI),hot)
   }
  }
  if((!motion||['bash','stab','sweep','bite','dive','fire'].includes(gesture))&&(charge>0||fire>0||recover>0)){
   const origin=p.vertices[Math.round(p.ty*grid/100)*(grid+1)+Math.round(p.tx*grid/100)];
   drawStrike(ctx,attack,(origin.X-margin)/L,(origin.Y-margin)/L,charge,fire,recover,angle,time,white,hot,tint)
  }
  if(hit>0){star(ctx,46,48,hit*15,white);star(ctx,28,38,hit*6,hot)}
 }
 ctx.restore();
 
}
function star(c,x,y,r,color){
 c.fillStyle=color;c.beginPath();c.moveTo(x,y-r);
 for(let k=0;k<8;k++){const a=k*PI/4-PI/2,s=k%2?r*.3:r;c.lineTo(x+s*cos(a),y+s*sin(a))}
 c.closePath();c.fill()
}
function drawStrike(c,attack,x,y,charge,fire,recover,aim,u,white,hot,tint){
 const power=max(fire,charge,recover*.5);
 const magic=['sun','star','storm','spore','snow','frost','bloom','blizzard','crown','pulse'].includes(attack);
 c.save();c.translate(x,y);c.rotate(aim);c.lineCap='round';c.globalAlpha=power;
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
   // Orders use the page timeline. A worker starts later than the page.
   offset=performance.timeOrigin-d.origin;meter=d.measure;
   
   actors.set(id,{...d,...buffer(d.canvas)});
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
  r.surface=null;r.ready=false;r.host.classList.remove('playing')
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
  const {p,seed,orders,yaw,stamp,frozen}=r;
  w.postMessage({id,p,seed,orders,yaw,stamp,frozen,side,margin,canvas,origin:performance.timeOrigin,measure,active:true},[canvas]);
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

 const matrix=(v,x=1,y=1,rise=0)=>'matrix('+[x*v.a/sx,x*v.b/sy,y*v.c/sx,y*v.d/sy,(v.e-box.left)/sx,(v.f+m.d*rise-box.top)/sy].join(',')+')';
 const list=[];
 for(const [g,r] of cast){
  if(!g.isConnected)continue;
  const v=g.getScreenCTM();
  if(v){
   const rise=heave((v.e-m.e)/m.a,(v.f-m.f)/m.d);
   const scale=r.p.slot===undefined?Math.min(m.a,m.d):Math.min(m.a,m.d*1.18);
   list.push([r,matrix(v,scale/m.a,scale/m.d,rise),getComputedStyle(g).opacity])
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
function layer(w,canvas,base){
 stage();
 const wrap=document.createElement('div'),node=document.createElement('div'),tags=document.createElementNS(svgNS,'svg');
 wrap.className='crew-piece';wrap.hidden=true;node.className='crew-body';tags.setAttribute('width','1');tags.setAttribute('height','1');
 const W=w*size/side;
 node.style.cssText='width:'+W+'px;height:'+W+'px;left:'+(-W/2)+'px;top:'+(base-w-margin*w/side)+'px';
 node.append(canvas);wrap.append(node,tags);plane.insertBefore(wrap,fx);
 return {wrap,node,tags}
}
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
export function rig(g,id,front,test=false){
 const p=profile(id,front,test);if(!p)return;
 const host=g.querySelector('.unit-art');
 let r=cast.get(g);
 if(!r||r.p!==p){
  release(r);
  const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
  const local=buffer(canvas);
  const {wrap,node,tags}=layer(width(p),canvas,p.slot!==undefined?21:15);
  wrap.dataset.view=front?"front":"back";wrap.dataset.unit=id;
  r={g,p,node,wrap,tags,canvas,...local,orders:[],seed:p.index*.83+p.group*.37+(front?1.18:.14),yaw:0,stamp:performance.now()};
  cast.set(g,r)
 }
 r.host=host;
 const badges=[];
 for(let tag=host.nextElementSibling;tag&&!tag.classList.contains('unit-name');tag=tag.nextElementSibling)badges.push(tag.cloneNode(true));
 r.tags.replaceChildren(...badges);
 r.wrap.style.zIndex=Array.prototype.indexOf.call(g.parentElement.children,g)+1;
 if(r.shown)host.classList.add('playing');
 if(!r.hit){r.hit=document.createElementNS(svgNS,'rect');r.hit.setAttribute('x',-30);r.hit.setAttribute('y',p.slot!==undefined?-38:-54);r.hit.setAttribute('width',60);r.hit.setAttribute('height',55);r.hit.setAttribute('fill','transparent')}
 host.before(r.hit);
 if(!frame)frame=requestAnimationFrame(tick)
}
function cue(g,kind,delay,ms,steps,x,y,release=0,gesture='',route=null){
 const r=cast.get(g);if(!r||reduce.matches||document.body.classList.contains('reduced-motion'))return;
 const length=Math.hypot(x,y)||1;
 const order={kind,at:performance.now()+delay,ms,steps,x:x/length,angle:x||y?Math.atan2(y,x):r.p.back?-PI/2:PI/2,release,gesture,route};
 r.orders.push(order);r.thread?.postMessage({id:r.id,order});
}
export function walk(g,pts,at,duration,forced){
 const a=pts[0],b=pts.at(-1);
 cue(g,forced?'hit':'walk',at,duration,pts.length-1,b.x-a.x,b.y-a.y,0,'',pts.slice(1).map((v,i)=>{
  const dx=v.x-pts[i].x,dy=v.y-pts[i].y,n=Math.hypot(dx,dy)||1;
  return [dx/n,dy/n]
 }))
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
