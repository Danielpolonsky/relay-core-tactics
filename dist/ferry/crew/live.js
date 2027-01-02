// The crew, alive on the real board.
// The engine has already decided everything and the SVG board already holds the
// result: hit areas, rings, labels and health marks stay exactly where they
// were. This layer only replaces the painted figure. It reads the board, never
// writes to the match, and steps aside (leaving the drawn figures) when motion
// is reduced or the browser has no WebGL 2.
import {Puppet,sin,cos,abs,min,max,hypot,PI,exp,smooth,clamp,mix} from './puppet.js'
import {Stage,BOX} from './stage.js'
import {stand,clipOf,partOf,PACE} from './actor.js'
import {Wardrobe} from './wardrobe.js'
import {cast,missile,kindOf} from './roster.js'
import {Fx,INK,CREAM,AMBER,RUST,PLUM,ICE,LEAF,JADE} from './fx.js'
import {anatomy} from '../field.js'
import {Model,isModel,coat,coated,keepCoats,buildingLib} from './buildings.js'
import {isCrew,company,wantStill,hasGeneralStill,hasStill,crewGrow} from './rigs.js'
import {limelight} from '../../focus.js'

// Ferry guide: how strongly a figure should brighten just now, or null.
export const lamp={tone:null}
const bright=a=>{
 const v=lamp.tone?.(a.uid),L=a.puppet.look
 return v>L.flash?{...L,flash:v,flashTone:[1,.91,.6]}:L
}
const K=.252,ROYAL=1.098,FOOT=9,PIXELS=3.2e6
const NS='http://www.w3.org/2000/svg',$=id=>document.getElementById(id)
const DROPS=['#f5f3dc','#cfe5d8']
const crowned={patch:'forge',mechanarch:'forge',vesper:'bloom',matriarch:'bloom',pip:'grove',kingbriar:'grove',rimeguard:'snow',wintermere:'snow'}
const guildOf=id=>crowned[id]||anatomy.profiles[id]?.[0]||'forge'
const TONE={
 forge:{colors:[CREAM,AMBER,'#5b8f80'],shape:['chip','bolt'],trail:CREAM,edge:[.09,.2,.24]},
 bloom:{colors:['#d98ba0',PLUM],shape:'spore',core:'#d98ba0',trail:'#f0c3b5',edge:[.48,.2,.36]},
 grove:{colors:[RUST,LEAF,CREAM],shape:'leaf',trail:'#f3b173',edge:[.86,.47,.2]},
 snow:{colors:[ICE,'#9fd5e2','#fff'],shape:'shard',core:'#bfeaf2',trail:'#e2f6f6',edge:[.72,.93,.97]}
}
const HEAVY=new Set(['rimeguard','coil','rook','bastion','ram','sentinel','bramble','oak','permafrost','carapace','kingnut','mechanarch','kingbriar'])
const SMALL=new Set(['pip','nib','zip','scout','wisp'])
const SWIFT=new Set(['arrow','needle','shard','bolt','shell','blade','spear'])
const PROPS={orb:'spark',bolt:'bolt',bomb:'bomb',shield:'disc',arrow:'arrow',nut:'nut',berry:'nut',sand:'nut',spore:'pod',bud:'pod',thorn:'needle',vine:'needle',gem:'spark',eye:'spark',target:'spark',crown:'spark',lamp:'spark',cell:'bolt',leaf:'leaf',spear:'spear',ice:'shard',flake:'shard',snow:'snowball',kit:'kit',heart:'kit',cup:'kit',gear:'disc',wrench:'blade',log:'nut'}

let stage=null,wardrobe=null,box=null,under=null,skin=null,over=null,top=null,A=null,C=null
let broken=false,raf=0,then=0,clock=0,view=null,ticks=0,cost=0,lean=false,cue=null,due=0,holding=()=>false,match='',length=0,latest=null,asleep=false,shown=false
const actors=new Map(),leaving=[],ghosts=[],shards=[],later=[],fx=new Fx(),guests=new Set()

const still=()=>document.body.classList.contains('reduced-motion')||matchMedia('(prefers-reduced-motion: reduce)').matches
export const on=()=>!broken&&document.body.classList.contains('ferry-ui')&&!still()
const after=(seconds,fn)=>later.push([clock+seconds,fn])

// ---- The glass over the board ----------------------------------------------
function mount(){
 const board=$('board')
 if(!board)return false
 if(!box){
  box=document.createElement('div');box.id='crew-stage';box.setAttribute('aria-hidden','true')
  const sheet=()=>{const c=document.createElement('canvas');box.append(c);return c}
  under=sheet();skin=sheet();over=sheet()
  top=document.createElementNS(NS,'svg');top.id='board-top';top.setAttribute('preserveAspectRatio','xMidYMid meet');top.style.setProperty('--ff-scale-y','1');box.append(top)
  A=under.getContext('2d');C=over.getContext('2d')
  skin.addEventListener('webglcontextlost',e=>{e.preventDefault();broken=true;retire()})
  skin.addEventListener('webglcontextrestored',()=>{stage=null;broken=false;dress()})
  dress()
  if(broken)return false
  new ResizeObserver(()=>{view=null;wake()}).observe(board)
  document.addEventListener('visibilitychange',wake)
 }
 if(!stage)return false
 if(box.previousElementSibling!==board)board.after(box)
 // Marks and numbers belong above the figures: lift those layers onto the glass.
 for(const id of ['cx-ink','ff-readings','effects']){const layer=$(id);if(layer&&layer.parentNode!==top)top.append(layer)}
 return true
}
function dress(){
 try{stage=new Stage(skin);wardrobe=new Wardrobe(stage)}catch(e){console.warn(e);broken=true;stage=null}
 for(const a of actors.values())a.puppet=null
}
// Hand the board back to the drawn figures.
function retire(){
 for(const a of [...actors.values(),...leaving]){a.el?.classList.remove('crew-live','crew-soon');if(stage&&a.puppet)stage.drop(a.puppet)}
 actors.clear();leaving.length=ghosts.length=shards.length=later.length=0;fx.clear();guests.clear();match=''
 const board=$('board'),readings=$('ff-readings'),effects=$('effects')
 if(board&&readings&&readings.parentNode===top)$('tokens').after(readings)
 if(board&&effects&&effects.parentNode===top){const p=$('plaques');p?.parentNode===board?p.before(effects):board.append(effects)}
 $('cx-ink')?.remove();box?.remove()
 if(A)A.clearRect(0,0,under.width,under.height)
}
// The victory camera (app.js) moves the board and this glass by one transform, so
// they stay together whether or not a frame is drawn. Lay out as if it were not
// there, and give the sheets the pixels its closer view needs.
const lens=()=>box?.style.transform||''
function fit(){
 const board=$('board'),aim=lens(),zoom=aim?new DOMMatrixReadOnly(aim).a:1,vb=board.viewBox.baseVal;let r=board.getBoundingClientRect()
 if(aim){const m=new DOMMatrixReadOnly(getComputedStyle(board).transform),width=r.width/m.a,height=r.height/m.a;r={width,height,left:r.left+(r.width-width)/2-m.e,top:r.top+(r.height-height)/2-m.f}}
 if(!r.width||!r.height||!vb?.width)return null
 const w=box.offsetParent||board.parentElement,o=w.getBoundingClientRect(),left=r.left-o.left+w.scrollLeft-w.clientLeft,up=r.top-o.top+w.scrollTop-w.clientTop
 const key=[left,up,r.width,r.height,vb.x,vb.y,vb.width,vb.height,devicePixelRatio,zoom].map(v=>Math.round(v*10)).join()
 if(view?.key===key){view.aim=aim;return view}
 Object.assign(box.style,{left:left+'px',top:up+'px',width:r.width+'px',height:r.height+'px'})
 const d=min(2*zoom,(devicePixelRatio||1)*zoom,Math.sqrt(PIXELS/(r.width*r.height))),W=Math.round(r.width*d),H=Math.round(r.height*d)
 for(const c of [under,skin,over])if(c.width!==W||c.height!==H){c.width=W;c.height=H}
 const s=min(r.width/vb.width,r.height/vb.height),cw=r.width/s,ch=r.height/s
 top.setAttribute('viewBox',`${vb.x} ${vb.y} ${vb.width} ${vb.height}`)
 view={key,aim,s:s*W/r.width,x:vb.x-(cw-vb.width)/2,y:vb.y-(ch-vb.height)/2,w:cw,h:ch,W,H}
 return view
}

// ---- Who is on the board ------------------------------------------------------
function recruit(uid,id,front,rival,general,at){
 return {uid,id,front,rival,general,lib:cast(id),guild:guildOf(id),home:at,puppet:null,state:'up',hidden:0,shown:1,wait:0,size:1,chill:0,cold:false,trail:[],born:performance.now(),late:0,seed:[...uid].reduce((s,c)=>(s*31+c.charCodeAt(0))%9973,7)/200}
}
// A building: same list, same light, its own player.
const SOIL={relay_pylon:'forge',charge_generator:'forge',arc_turret:'forge',phase_gate:'forge',siege_cannon:'forge',spore_organ:'bloom',mycel_root:'bloom',living_husk:'bloom',tunnel_entrance:'grove',acorn_cache:'grove',decoy_drey:'grove',
 signal_press:'forge',weld_station:'forge',fang_bloom:'bloom',tendril_pit:'bloom',shell_nursery:'bloom',brood_lantern:'bloom',nut_granary:'grove',quill_ballista:'grove',briar_fence:'grove',field_kitchen:'grove',
 rime_spire:'snow',shard_mortar:'snow',hearth_lodge:'snow',snow_bastion:'snow',weather_station:'snow',ice_cairn:'snow',hail_bell:'snow'}
// What the guns send: the piece, how high it flies, its colours and what it leaves behind.
const GUNS={arc_turret:['bolt',3,[AMBER,CREAM],[AMBER,CREAM],'chip'],siege_cannon:['shell',16,[AMBER,CREAM],['#6d5c4a','#f3e3c4'],'puff'],quill_ballista:['arrow',5,[CREAM,RUST],[CREAM,LEAF],'leaf'],shard_mortar:['shard',16,[ICE,'#fff'],[ICE,'#fff'],'flake']}
function found(uid,id,rival,at){return {uid,id,front:true,rival,general:false,building:true,lib:buildingLib,guild:SOIL[id]||'forge',home:at,puppet:null,state:'up',hidden:2,shown:1,wait:0,size:1,chill:0,cold:false,trail:[],born:performance.now(),late:0,power:1,seed:[...uid].reduce((s,c)=>(s*31+c.charCodeAt(0))%9973,7)/200}}
function wear(a){
 if(a.building){
  if(a.puppet)return true
  if(!shown)return false
  const texture=coat(stage,a.id,wake);if(!texture||performance.now()<a.late)return false
  const p=a.puppet=new Model(a.id,texture,{seed:a.seed});a.scale=p.scale=K;p.power=a.power;p.pos=a.home.slice();p.look.edge=TONE[a.guild].edge;return true
 }
 if(!a.lib)return !!a.puppet
 // The board is also drawn for a moment behind the home screen. Nothing is
 // fetched before a frame of the match has really been seen.
 const rig=shown||!isCrew(a.id)?wardrobe.rig(a.id,wake):null
 if(a.puppet){if(rig&&!a.puppet.rig.actor&&idle(a))trade(a,rig);return true}
 // Nobody with a picture in the current art goes back to the older drawn
 // figure. If the rig is late the normal entrance timeout reveals the still.
 if(!rig&&hasStill(a.id,a.front)){
  if(rig===undefined){a.fresh=false;a.hidden=0;a.el?.classList.remove('crew-soon')}
  return false
 }
 if(rig===null&&a.fresh&&performance.now()-a.born<650)return false
 const views=rig||wardrobe.get(a.id,wake,a.rival)
 if(!views||performance.now()<a.late)return false
 const p=a.puppet=new Puppet(a.id,views,a.lib,{home:a.front?'front':'back',seed:a.seed})
 stand(p);a.scale=height(a,rig);p.scale=a.scale*a.size;p.pos=a.home.slice();p.look.edge=TONE[a.guild].edge
 return true
}
// Nothing is being played, nothing is about to be, and they stand in their place.
const height=(a,rig)=>K*(a.general?ROYAL:1)*(rig?crewGrow(a.id):1)
const idle=a=>a.state==='up'&&!a.hidden&&performance.now()>due&&!acting()
function trade(a,views){
 const old=a.puppet,p=a.puppet=new Puppet(a.id,views,a.lib,{home:old.home,seed:a.seed})
 stand(p);a.scale=height(a,true);p.scale=a.scale*a.size;p.pos=old.pos.slice();p.look.edge=old.look.edge;p.look.ice=old.look.ice
 stage.drop(old)
 if(![...actors.values(),...leaving].some(b=>b.puppet?.rig.texture===old.rig.texture))wardrobe.shed(a.id,a.rival)
}
const drawnOnly=state=>{const {crew,buildings}=company(state);for(const id of [...crew,...buildings])wantStill(id)}
const drawnSoon=state=>{clearTimeout(drawnSoon.t);drawnSoon.t=setTimeout(()=>{if(!on()&&document.body.classList.contains('ferry-ui')&&!covered())drawnOnly(state)},120)}
export function sync(state,xy,wait){
 if(!on()){if(box?.isConnected)retire();drawnSoon(state);return}
 if(wait)holding=wait
 // Behind the home screen or a menu there is nobody to perform for.
 latest=[state,xy];asleep=covered();if(asleep){nap();return}
 if(!mount()){if(broken&&box?.isConnected)retire();return}
 const steps=state.history?.length||0,name=[state.mapId,state.firstTeam,...Object.keys(state.units)].join()
 if(name!==match||!steps&&length>1){for(const a of [...actors.values(),...leaving])drop(a);actors.clear();leaving.length=0;fx.clear();shards.length=ghosts.length=0;match=name
  const {crew,buildings}=company(state);wardrobe.keep(new Set(crew));keepCoats(stage,new Set(buildings))
 }
 length=steps
 const seen=new Set()
 for(const g of $('board').querySelectorAll('#tokens>.unit')){
  const uid=g.id.slice(5),u=state.units[uid];if(!u?.position)continue
  const q=xy(u.position),at=[q.x,q.y+FOOT],front=(g.dataset.portrait||'').endsWith('-true'),rival=g.classList.contains('rival');seen.add(uid)
  let a=actors.get(uid)
  if(a&&(a.id!==u.characterId||a.front!==front||a.state!=='up'||a.rival!==rival)){drop(a);actors.delete(uid);a=null;g.classList.remove('crew-live')}
  if(!a){
   a=recruit(uid,u.characterId,front,rival,!!u.isGeneral,at);actors.set(uid,a)
   // The line-up walks on once. Someone deployed waits a moment for their cue.
   if(u.isGeneral||u.deployments==null){a.fresh=true;a.hidden=1}else a.hidden=2
  }
  const chosen=g.classList.contains('selected')
  if(chosen&&!a.chosen&&a.puppet&&!a.puppet.clip&&!a.puppet.move&&!a.wait&&!a.cold)a.puppet.play('ready',{events:common(a)})
  a.chosen=chosen;a.el=g;a.home=at;a.chill=u.chill||0
  wear(a);g.classList.toggle('crew-live',!!a.puppet);g.classList.toggle('crew-soon',!a.puppet&&!!a.fresh)
 }
 for(const g of $('board').querySelectorAll('#building-tokens>.building')){
  const uid=g.dataset.buildingId,b=state.buildings?.[uid];if(!b?.position||!isModel(b.characterId))continue
  const q=xy(b.position),at=[q.x,q.y+FOOT],rival=!!g.querySelector('.ff-token')&&b.team!==(xy({q:0,r:1}).y>xy({q:0,r:0}).y?'S':'N');seen.add(uid)
  let a=actors.get(uid);if(a&&(a.id!==b.characterId||a.state!=='up')){drop(a);actors.delete(uid);a=null;g.classList.remove('crew-live')}
  if(!a){a=found(uid,b.characterId,rival,at);actors.set(uid,a)}
  a.el=g;a.home=at;a.power=+(g.dataset.power??1);wear(a);if(a.puppet)a.puppet.power=a.power;g.classList.toggle('crew-live',!!a.puppet)
 }
 for(const [uid,a] of actors)if(!seen.has(uid)&&a.state==='up'){a.state='gone';a.gone=3}
 // Everyone who could still be called gets dressed ahead of time.
 clearTimeout(sync.warm);sync.warm=setTimeout(()=>warm(state),400)
 view=null;wake()
}
function warm(state){
 if(!stage)return
 if(covered()){asleep=true;nap();return}
 const {crew,buildings}=company(state),list=[...crew,...buildings];let i=0
 const then=()=>{wake();setTimeout(next,60)}
 // True while this one still has to be waited for.
 const dress=id=>{
  if(isModel(id))return !coated(stage,id)&&coat(stage,id,then)===null
  if(isCrew(id)){if(!wardrobe.worn.has('rig:'+id))return wardrobe.rig(id,then)===null;if(wardrobe.rig(id)!==undefined)return false}
  return !hasStill(id,true)&&!hasStill(id,false)&&cast(id)&&!wardrobe.worn.has(id)&&wardrobe.get(id,then)===null
 }
 const next=()=>{if(!stage)return;while(i<list.length){if(dress(list[i]))return;i++}drawnOnly(state)}
 next()
}
function drop(a){if(a.puppet)stage?.drop(a.puppet);a.el?.classList.remove('crew-live','crew-soon')}

// ---- What a body does to the world around it ----------------------------------
const chest=p=>p.place(0,-105)
const wet=()=>fx.wet
function drops(x,y,n,speed,up){fx.burst(x,y,2,n,wet()?{shape:'drop',colors:DROPS,speed,up,g:420,size:.62,life:.5}:{shape:'puff',colors:fx.dust,speed:speed*.8,up:up*.4,g:80,size:.6,life:.5,vr:.3,grow:1})}
function common(a){
 const p=a.puppet,g=a.guild,k=p.scale,ground=()=>[p.place(0,0)[0],p.pos[1]+p.along()[1]*k]
 return {
  gather(){
   const [x,y]=chest(p)
   if(g==='bloom'){const q=p.points.gill?p.world('gill'):[x,y];fx.gather(q[0],q[1]+4,'#d98ba0','spore',11,.36,40)}
   else if(g==='snow')fx.gather(x,y,ICE,'shard',a.general||HEAVY.has(a.id)?11:7,.42,50)
   else if(g==='forge')fx.gather(x,y+8,AMBER,'bolt',7,.42,38)
   else fx.ripple(p.pos[0],p.pos[1],.9)},
  leap(){fx.ripple(p.pos[0],p.pos[1],.85);drops(p.pos[0],p.pos[1],6,70,95)},
  land(){const [x,y]=ground();fx.ripple(x,y,1);if(p.playing==='spawn')fx.ripple(x,y,1.6,.1,.6);drops(x,y,p.playing==='spawn'?8:5,75,75)},
  rise(){const [x,y]=p.pos,bloom=g==='bloom';fx.splash(x,y,bloom?.75:1.1);if(bloom&&p.playing==='spawn')fx.gather(x,y-30,'#d98ba0','spore',12,.7,52)},
  slam(){const [x,y]=ground();if(g==='snow'){fx.splash(x,y,1.4);fx.crystals(x,y,34,10,.28);fx.frost(x,y,10)}else{fx.splash(x,y,1.35);fx.ripple(x,y,2,.08,.7);if(g==='grove')fx.leaves(x,y+4,9);else if(g==='forge')fx.burst(x,y,6,8,{shape:['bolt','chip'],colors:[AMBER,CREAM],speed:120,up:90,life:.55,size:.8})}p.stop=max(p.stop,.05)},
  ring(){fx.spores(p.pos[0],p.pos[1]-14,p.playing==='spawn'?14:9);fx.ripple(p.pos[0],p.pos[1],1.2)},
  tap(){fx.ripple(p.pos[0]+12*p.flip,p.pos[1],.6)},ripple(){const [x,y]=ground();fx.ripple(x,y,1)},
  puff(){g==='snow'?fx.frost(p.pos[0],p.pos[1]-10,6):g==='grove'?fx.leaves(p.pos[0],p.pos[1]-4,6):g==='forge'?this.spark():fx.spores(p.pos[0],p.pos[1]-18,8)},
  spark(){const h=p.world('head');if(g==='forge')fx.burst(h[0],p.pos[1],p.pos[1]-h[1]+18,7,{shape:['bolt','chip'],colors:[AMBER,CREAM],speed:110,up:80,g:330,life:.5,size:.75});else fx.burst(h[0],p.pos[1],p.pos[1]-h[1]+14,5,{...TONE[g],speed:80,up:70,life:.6,size:.7})},
  splash(){const [x,y]=ground();fx.splash(x,y,g==='bloom'?.7:1.05)},
  leaves(){const [x]=p.place(0,-60);g==='grove'?fx.leaves(x,p.pos[1]+4,p.playing==='die'?22:14):fx.burst(x,p.pos[1],24,12,{...TONE[g],speed:105,up:115,g:120,life:1,size:.9})},
  thud(){const [x,y]=ground();fx.ripple(x,y,1.2);fx.ripple(x,y,1.7,.1,.6);if(!wet())drops(x,y,8,90,40)},
  brace(){fx.ripple(p.pos[0],p.pos[1],1.3)},freeze(){fx.crystals(p.pos[0],p.pos[1],30,9,.34)},
  frost(){const [x,y]=ground();g==='snow'?fx.frost(x,y,8):fx.ripple(x,y,1.2)},
  burst(){const [x,y]=chest(p);fx.spores(x,p.pos[1]-10,22);fx.ripple(p.pos[0],p.pos[1],1.6);fx.add('over',.24,(c,v)=>{c.translate(x,y);c.globalAlpha=(1-v)*.85;c.strokeStyle='#f0c3b5';c.lineWidth=6*(1-v);c.beginPath();c.arc(0,0,mix(12,46,v),0,PI*2);c.stroke()})},
  shatter(){breakUp(a)},
  arrow(){
   if(p.rig.actor)return
   const [x,y]=p.pos
   fx.projectile('arrow',[x-150*p.flip,y-330],[x,y-7],{time:.17,done(){fx.ripple(x,y,.8);drops(x,y,5,60,90);fx.add('over',.5,(c,v)=>{c.translate(x,y-8);c.rotate(1.14*p.flip+sin(v*44)*.13*(1-v)**2+(p.flip<0?PI:0));c.globalAlpha=smooth((1-v)*6);c.strokeStyle=INK;c.lineWidth=2.4;c.beginPath();c.moveTo(-32,0);c.lineTo(4,0);c.stroke();c.fillStyle=RUST;c.lineWidth=1;c.beginPath();c.moveTo(-36,-5);c.lineTo(-27,-5);c.lineTo(-22,0);c.lineTo(-27,5);c.lineTo(-36,5);c.lineTo(-31,0);c.closePath();c.fill();c.stroke()})}})},
  dropbow(){
   if(!p.string)return
   p.lost='bow';const s=p.string,m=p.place(...s[0]),b=p.place(...s[2]);let down=false
   const x=(m[0]+b[0])/2,y=(m[1]+b[1])/2,floor=p.pos[1]+5,vx=62*p.flip,h=floor-y,land=.62
   fx.add('over',1.3,(c,v,t)=>{const q=min(t,land),yy=y-70*q+(h+70*land)*(q/land)**2,xx=x+vx*q;if(t>=land&&!down){down=true;fx.splash(xx,floor,.5)}c.globalAlpha=1-smooth((t-.95)/.3);c.translate(xx,yy);c.rotate((1.1+q*9)*p.flip);c.scale(p.flip*.86,.86*(t>land?.8:1));c.strokeStyle='#dc963c';c.lineWidth=4.4;c.lineCap='round';c.beginPath();c.moveTo(-4,-29);c.quadraticCurveTo(25,0,-4,29);c.stroke();c.strokeStyle='#e6d2af';c.lineWidth=1.3;c.beginPath();c.moveTo(-4,-29);c.lineTo(-4,29);c.stroke();c.strokeStyle=INK;c.lineWidth=5.4;c.beginPath();c.moveTo(10,-6);c.lineTo(10,6);c.stroke()})}
 }
}
function breakUp(a){
 const p=a.puppet,tag={};if(!stage.snapshot(p,tag))return
 p.look.alpha=0
 const nx=7,ny=9,X0=-170,Y0=-300,W=340,H=325,pt=[],rnd=()=>Math.random()-.5
 for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++)pt.push([X0+W*(i+(i%nx?rnd()*.75:0))/nx,Y0+H*(j+(j%ny?rnd()*.75:0))/ny])
 const tris=[];for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const q=j*(nx+1)+i,b=q+1,c=q+nx+1,d=c+1;for(const T of (i+j)%2?[[q,b,c],[b,d,c]]:[[q,b,d],[q,d,c]]){const P=T.map(n=>pt[n]),m=[(P[0][0]+P[1][0]+P[2][0])/3,(P[0][1]+P[1][1]+P[2][1])/3],f=.6+Math.random()*.8;tris.push({P,m,vx:(m[0]*1.9+rnd()*150)*f,vy:(-150+m[1]*1.15+rnd()*150)*f,vr:rnd()*13,wait:(1+m[1]/300)*.05})}}
 shards.push({tag,tris,t:0,life:1.05,p,look:{...p.look,alpha:1,ice:1,flash:0,dissolve:0},y:p.pos[1]})
 const [x,y]=p.pos;fx.frost(x,y,22);fx.ripple(x,y,1.7);fx.add('over',.22,(c,v)=>{c.translate(x,y-26);c.globalAlpha=1-v;c.fillStyle='#fff';c.beginPath();c.arc(0,0,mix(18,52,v),0,PI*2);c.fill()})
}

// ---- Getting about ----------------------------------------------------------------
// A rounded line through hex centres, measured so pace stays even.
function route(points){
 const P=[],n=points.length
 for(let i=0;i<n-1;i++){const a=points[max(0,i-1)],b=points[i],c=points[i+1],d=points[min(n-1,i+2)];for(let s=0;s<14;s++){const t=s/14,f=j=>.5*(2*b[j]+(c[j]-a[j])*t*.72+(-(c[j]-a[j])*.72*2+6*(c[j]-b[j])-(d[j]-b[j])*.72)*t*t+((c[j]-a[j])*.72-4*(c[j]-b[j])+(d[j]-b[j])*.72)*t*t*t);P.push([f(0),f(1)])}}
 P.push(points[n-1]);const L=[0];for(let i=1;i<P.length;i++)L.push(L[i-1]+hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]))
 return {length:L.at(-1),point(d){let i=1;while(i<L.length-1&&L[i]<d)i++;const u=clamp((d-L[i-1])/(L[i]-L[i-1]||1)),x=P[i][0]-P[i-1][0],y=P[i][1]-P[i-1][1],l=hypot(x,y)||1;return {x:mix(P[i-1][0],P[i][0],u),y:mix(P[i-1][1],P[i][1],u),dir:[x/l,y/l]}}}
}
const cruise=(time,ramp)=>{const a=min(.45,ramp/time),area=1-a;return u=>u<a?u*u/(2*a)/area:u>1-a?1-(1-u)**2/(2*a)/area:(u-a/2)/area}
const settle=a=>{const p=a.puppet;if(p&&a.state==='up')p.face(p.home,p.turn?.flip??p.flip)}
const speed=K=>1.15/max(.34,K)
const actor=uid=>actors.get(uid)||leaving.find(a=>a.uid===uid)

// How fast someone falls after being held `hold` seconds at the blow. Holding
// longer than the shortest hit is won back here, so they are gone on time.
export const fallRate=(length,rate,hold=0)=>length/(length/rate-max(0,hold-.075))

// The part combat.js talks to. Times are milliseconds from the start of the
// order; `cue` is combat's own clock, so blow, number and body stay together.
export const order={
 begin(at){cue=(ms,fn)=>{due=max(due,performance.now()+max(0,ms)+600);at(ms,fn)}},
 // Is this figure drawn here? If they are still being dressed, the drawn one
 // plays this order, and the swap waits until it is over.
 has(uid){
  if(!on()||!stage)return false
  const a=actor(uid);if(!a)return false
  if(a.puppet)return true
  a.late=performance.now()+2600;a.hidden=0;a.fresh=false;a.el?.classList.remove('crew-soon');return false
 },
 calm(hard){
  for(const a of actors.values()){
   a.wait=0
   if(a.hidden>2&&(hard||!a.due))a.hidden=a.due=0
   // Cut short between two hexes: they still come up where they belong.
   if(!hard&&a.puppet?.clip&&a.puppet.playing==='plunge'){const p=a.puppet;p.pos=a.home.slice();p.play('emerge',{events:common(a)}).then(()=>settle(a))}
   if(hard&&a.puppet){const p=a.puppet;a.slide=null;a.ghost=false;p.move=null;p.gait=0;if(p.playing!=='spawn'||!p.clip)p.release();p.pos=a.home.slice();p.look.water=0;p.look.alpha=1;p.look.dissolve=0;settle(a)}
  }
  if(hard){due=0;for(const a of leaving)drop(a);leaving.length=0;later.length=0;fx.clear();for(const s of shards)stage?.drop(s.tag);shards.length=0}
  else for(const a of leaving)if(!a.fell)a.out=true
  cue=null;wake()
 },
 // Someone arrives. Answers with the moment their feet touch down.
 enter(uid,t,K=1){
  const a=actor(uid),p=a.puppet,c=a.lib.clips.spawn,rate=1.2/max(.4,K);a.hidden=1e9;a.fresh=false
  cue(t,()=>arrive(a,rate))
  const land=c.events.find(e=>['land','slam','ring'].includes(e[1]))?.[0]??c.length*.6
  return t+min(.86,land)/rate*1000
 },
 // Someone struck down as they arrive never had a figure on the board at all.
 summon(uid,{id,front,rival,general},at){
  if(!on()||!stage||actors.get(uid)?.puppet)return false
  const a=recruit(uid,id,front,rival,general,[at.x,at.y+FOOT]);if(!wear(a))return false
  a.hidden=1e9;a.state='falling';leaving.push(a);return true
 },
 // On foot, wing or fin along the hexes. The caller moves the marks and the
 // hit area with the returned frames.
 walk(uid,pts,start,K=1,{rush=false,back=false}={}){
  const a=actor(uid),p=a.puppet,lib=a.lib,P=pts.map(q=>[q.x,q.y+FOOT]),r=route(P),k=p.scale
  const lead=rush?lib.clips.dash.length/speed(K)*1000*.92:40*K,ramp=rush?.1:.16,pace=(rush?560:p.rig.actor?PACE:lib.pace)/K
  const time=min((rush?.75:1.5)*max(.5,K),r.length/pace+ramp*K),ease=cruise(time,ramp*K),heavy=HEAVY.has(a.id),light=a.guild==='bloom'||a.general
  a.wait++
  const setOff=()=>{
   const f=r.point(1).dir,stride=light?70:heavy?31:28;let next=stride*.7,foot=1
   if(!back)p.toward(f[0]*50,f[1]*50)
   a.ghost=rush
   if(rush){const t=TONE[a.guild];a.guild==='grove'?fx.leaves(p.pos[0],p.pos[1],8):fx.burst(p.pos[0],p.pos[1],16,8,{...t,speed:90,up:70,life:.6,size:.8})}
   p.move={t:0,time,length:r.length/k,ease,face:!back,point(d){return r.point(d*k)},
    steps(d){while(!rush&&d*k>next){fx.ripple(p.pos[0]+foot*4,p.pos[1]+1,heavy?.72:light?.6:.5,0,.8);if(heavy||!light&&foot>0)drops(p.pos[0],p.pos[1],2,44,58);foot*=-1;next+=stride}},
    done(){a.ghost=false;a.wait=max(0,a.wait-1);p.pos=P.at(-1).slice();fx.ripple(p.pos[0],p.pos[1],.9);if(rush){if(!p.clip)p.play('finish',{events:common(a),rate:speed(K)})}settle(a)}}
  }
  cue(start,()=>{const f=r.point(1).dir;if(!back)p.toward(f[0]*50,f[1]*50);if(rush)p.play('dash',{events:common(a),rate:speed(K)})})
  cue(start+lead,setOff)
  const n=max(2,Math.ceil(time*30)),frames=Array.from({length:n+1},(_,i)=>{const q=r.point(ease(i/n)*r.length);return {offset:i/n,transform:`translate(${q.x.toFixed(2)}px,${(q.y-FOOT).toFixed(2)}px)`}})
  frames[n].transform=`translate(${pts.at(-1).x}px,${pts.at(-1).y}px)`
  return {lead,time:time*1000,end:start+lead+time*1000,frames,each:time*1000/(pts.length-1)}
 },
 // Knocked or dragged: the body goes where it is sent, feet trailing.
 shove(uid,pts,start,ms){
  const a=actor(uid),p=a.puppet,r=route(pts.map(q=>[q.x,q.y+FOOT]));a.wait++
  cue(start,()=>{const d=r.point(r.length*.5).dir;a.slide={r,t:0,time:ms/1000};p.aim=[abs(d[0]),-d[1]];p.face(p.home,d[0]>.05?-1:d[0]<-.05?1:undefined,.1);p.span=60;if(p.playing!=='hit'||!p.clip)p.play('hit',{events:common(a)});fx.ripple(p.pos[0],p.pos[1],.9)})
 },
 // Under in one hex, up in another.
 dive(uid,from,to,start,K=1){
  const a=actor(uid),p=a.puppet,rate=speed(K),down=a.lib.clips.plunge.length/rate*1000,up=a.lib.clips.emerge.length/rate*1000;a.wait++
  cue(start,()=>{p.play('plunge',{events:common(a),hold:true,rate})})
  cue(start+down,()=>{p.pos=[to.x,to.y+FOOT];a.wait=max(0,a.wait-1);p.play('emerge',{events:common(a),rate}).then(()=>settle(a))})
  return {down,total:down+up*.68}
 },
 // A blow or a throw. Answers with the moment it lands.
 attack(uid,t,{from,to,near,K=1,gesture='',prop=''}){
  const a=actor(uid),p=a.puppet,lib=a.lib,rate=speed(K),lead=70*K,far=to[0],d=hypot(far.x-from.x,far.y-from.y)
  let kind=gesture&&kindOf(gesture)
  if(kind==='shot'&&a.id==='flint'&&p.rig.actor)near=false
  if(near)kind={strike:'strike',slam:'slam',sweep:'sweep',whirl:'whirl'}[kind]||'near';else kind||='far'
  const c=lib.clips[kind],beat=c.beat/rate*1000,thrown=near||['slam','whirl'].includes(kind)?null:shotOf(a,kind,prop)
  const flight=near?0:thrown?airtime(thrown,d)*K*1000:min(170,d*.7)*K,when=t+lead+beat+flight
  cue(t,()=>p.toward(far.x-from.x,far.y-from.y))
  cue(t+lead,()=>{
   const dy=abs(far.y-from.y)/(d||1);p.toward(far.x-p.pos[0],far.y+FOOT-p.pos[1])
   p.span=near?max(40,d/p.scale-(HEAVY.has(a.id)?138:SMALL.has(a.id)?96:108)*(1-.3*dy)):thrown?70:110
   const go=p.play(kind,{aim:p.aim,rate,events:{...common(a),...(c.events.some(e=>e[1]==='again')&&thrown?{again(){launch(a,thrown,to[0],airtime(thrown,d)*K,{})}}:{})}});go.then(()=>settle(a))
  })
  if(thrown)cue(t+lead+beat,()=>{for(const q of to.slice(0,6))launch(a,thrown,q,flight/1000,{lob:kind==='lob'})})
  else if(!near)cue(t+lead+beat,()=>shock(a,to))
  a.strike={when,near};return when
 },
 // An order that helps instead of hurting: the same body, the same clock.
 act(uid,t,{from,to=[],K=1,gesture='',prop=''}){
  const a=actor(uid),p=a.puppet,rate=speed(K),kind=gesture?kindOf(gesture):'raise',c=a.lib.clips[kind]||a.lib.clips.raise,lead=(to.length?70:20)*K,beat=c.beat/rate*1000
  const thrown=prop!==false&&to.length&&!['slam','whirl','guard','sweep'].includes(kind)?shotOf(a,kind,prop):null,d=to[0]?hypot(to[0].x-from.x,to[0].y-from.y):0,flight=thrown?airtime(thrown,d)*K:0
  cue(t,()=>{if(to[0])p.toward(to[0].x-from.x,to[0].y-from.y)})
  cue(t+lead,()=>{p.span=60;p.order=true;p.play(kind,{aim:p.aim,rate,events:common(a)}).then(()=>settle(a))})
  if(thrown)cue(t+lead+beat,()=>{for(const q of to.slice(0,5))launch(a,thrown,q,flight,{kind:true})})
  return t+lead+beat+flight*1000
 },
 royal(uid,t,ms){
  const a=actor(uid),p=a.puppet,c=a.lib.clips.royal||a.lib.clips.raise
  cue(t,()=>{p.play(c,{events:common(a),rate:clamp(c.beat/max(.12,ms/1000),.7,3)}).then(()=>settle(a))})
 },
 // A building goes up, does what it is for, shoots, is taken down again.
 build(uid,t,K=1){
  const a=actor(uid),rate=1.2/max(.55,K);a.hidden=1e9;cue(t,()=>{const p=a.puppet;a.hidden=0;p.pos=a.home.slice();p.play('spawn',{events:common(a),rate})});return t+740/rate
 },
 work(uid,t,K=1){const a=actor(uid),rate=1.15/max(.55,K);cue(t,()=>a.puppet.play('act',{rate}));return t+500/rate},
 fire(uid,t,{from,to,K=1}){
  const a=actor(uid),p=a.puppet,rate=1.15/max(.55,K),beat=500/rate,[gun,arc,tint,wake_,bit]=GUNS[a.id]||[],goal=q=>[q.x,q.y+FOOT-27],d=hypot(to[0].x-from.x,to[0].y-from.y),fly=gun?airtime(gun,d)*max(.6,K):0
  cue(t,()=>{const h=p.world('head'),g=goal(to[0]);p.toward(g[0]-h[0],g[1]-h[1]);p.play('act',{aim:p.aim,rate})})
  if(gun)cue(t+beat,()=>{for(const q of to.slice(0,6))fx.projectile(gun,p.world('tip'),goal(q),{arc,time:max(.06,fly),colors:tint,trail:(x,y)=>fx.burst(x,y+20,20,1,{colors:wake_,shape:bit,speed:18,up:10,g:10,life:.5,size:.45})})})
  return t+beat+fly*1000
 },
 fold(uid,when,K=1){
  const a=actor(uid);a.state='falling';a.gone=0;if(actors.get(uid)===a){actors.delete(uid);leaving.push(a)}
  cue(when,()=>{a.fell=true;a.hidden=0;a.puppet.play('leave',{hold:true,rate:1.2/max(.55,K)})})
 },
 cheer(uid,t){const a=actor(uid);cue(t,()=>{const p=a.puppet;if(!p.clip&&!p.move&&!a.cold)p.play('ready',{events:common(a)})})},
 // Contact, on someone or something.
 hit(uid,at,when,dir,{by='',power=1,striker='',broken=false,held=false,painted=false,caught=false,fells='',spent=false}={}){
  const a=uid&&actor(uid),T=TONE[guildOf(by)]||TONE.forge
  // Nothing got through: they are already behind their guard when it lands.
  // Stopped by the last of a shield, they brace all the same: it cost no health.
  const braced=held||spent
  if(braced&&a?.puppet&&!a.cold){
   const c=a.lib.clips.guard,rate=1.5
   if(c)cue(max(0,when-c.beat/rate*1000),()=>{const p=a.puppet;if(p.clip&&!['fidget','ready'].includes(p.playing)||p.move||a.wait||a.slide||a.fell)return;p.toward(-dir.x*50,-dir.y*50);p.order=false;p.play('guard',{aim:p.aim,events:common(a),rate}).then(()=>settle(a))})
  }
  cue(when,()=>{
   const p=a?.puppet,s=striker&&actor(striker),q=p&&!a.hidden?chest(p):[at.x,at.y+FOOT-26],stop=fells?fells==='final'?.21:.165:braced?.06:power>1.3?.115:power>1?.1:.075
   // `painted`: the order's own effect draws the contact. The body still takes it.
   // A shield that holds stays shut, a spent one parts, a wound is a star, and
   // the blow that fells is the largest star over a figure gone to ink.
   if(broken)fx.breakShield(at.x,at.y+FOOT,dir.x);else if(caught||held)fx.guard(at.x-dir.x*12,at.y+FOOT-dir.y*5,dir.x,dir.y)
   if(!painted){
    if(!braced)fx.impact(q[0]-dir.x*9,q[1]-dir.y*5,dir.x,dir.y,{power:fells==='final'?2:fells?1.7:power,colors:T.colors,shape:T.shape,core:T.core})
    if(guildOf(by)==='snow')fx.frost(at.x-dir.x*14,at.y+FOOT,6)
    fx.ripple(at.x,at.y+FOOT,fells?1.7:braced?.7:1.1)
    if(fells==='final')fx.ripple(at.x,at.y+FOOT,2.4,.12,.8)
   }
   // Whoever struck waits no longer than a heavy hit always held them: their next
   // step is already timed.
   if(s?.puppet&&s.strike?.near)s.puppet.stop=max(s.puppet.stop,min(.115,stop))
   if(!p)return
   p.look.flash=braced?.45:1;p.look.flashTone=fells?SHADE:braced?[.8,.94,.97]:[1,.96,.86];p.look.kept=!!fells;p.span=130;p.stop=max(p.stop,stop);a.held=stop
   if(braced&&p.clip&&p.playing==='guard')return
   if(abs(dir.x)+abs(dir.y)>.01){p.aim=[abs(dir.x),dir.y];p.face(p.home,dir.x>.05?-1:dir.x<-.05?1:undefined,.1)}
   if(!a.fell)p.play('hit',{events:common(a)}).then(()=>settle(a))
  })
 },
 // They stay on their feet until the blow that ends it.
 fall(uid,when,K=1){
  const a=actor(uid),p=a.puppet;a.state='falling';a.wait=0;a.gone=0
  if(actors.get(uid)===a){actors.delete(uid);leaving.push(a)}
  cue(when+8,()=>{a.fell=true;a.hidden=0;a.ghost=false;p.move=null;p.play('die',{events:common(a),hold:true,rate:fallRate(a.lib.clips.die.length,1.12/max(.55,K),a.held)})})
 },
 // Something else paints on the crew's two sheets each frame, under them and
 // over them, in board units. Answers with the way to stop.
 paint(draw){guests.add(draw);wake();return ()=>guests.delete(draw)},
 // The marks an order leaves, cut from the same paper. False: use the drawn one.
 mark(type,at,when,n=1){
  const x=at.x,y=at.y+FOOT,draw={
   shield:()=>fx.shield(x,y),heal:()=>fx.heal(x,y),spore:()=>fx.spores(x,y-14,5+n*3),chill:()=>fx.frost(x,y-4,5+n*2),
   freeze:()=>{fx.crystals(x,y,32,12,.5);fx.frost(x,y,10)},thaw:()=>{fx.frost(x,y-8,12);fx.ripple(x,y,1.3)},break:()=>fx.breakShield(x,y,0),
   splash:()=>fx.splash(x,y,1),ripple:()=>fx.ripple(x,y,1.1)
  }[type]
  if(!draw)return false
  cue(max(0,when-(type==='shield'?170:type==='freeze'?90:0)),draw);return true
 },
 on
}
const shotOf=(a,kind,prop)=>{
 if(kind==='far')return missile(a.id)
 if(a.id==='flint'||a.id==='dart')return prop==='bomb'?'bomb':prop==='nut'?'nut':'arrow'
 return PROPS[prop]||missile(a.id)
}
const airtime=(kind,d)=>kind==='kit'||kind==='pod'||kind==='bomb'?.2+d/1000:SWIFT.has(kind)?.05+d/1250:.1+d/1100
function hand(p){
 for(const n of p.rig.marks.nock?['arrow']:p.rig.marks.gill?['gill','gear']:['gear','arm'])if(p.points[n])return p.world(n)
 return chest(p)
}
function launch(a,kind,to,time,{lob=false}={}){
 const p=a.puppet,T=TONE[a.guild],goal=[to.x,to.y+FOOT-(kind==='kit'?40:27)],heavy=['kit','bomb','nut','snowball'].includes(kind)
 const mist={pod:['#d98ba0','#f0c3b5'],needle:['#d98ba0','#f0c3b5'],nut:[AMBER,'#ffe7a8'],spark:[T.core||AMBER,CREAM],bolt:[AMBER,CREAM],shard:[ICE,'#fff'],snowball:['#fff',ICE],leaf:[LEAF,RUST],bomb:['#6d5c4a','#f3e3c4']}[kind]
 fx.projectile(kind,hand(p),goal,{arc:kind==='kit'?50:lob||heavy?34:kind==='pod'?28:kind==='leaf'?16:4,time:max(.06,time),colors:[kind==='bolt'?AMBER:kind==='disc'?JADE:T.core||T.colors[1],CREAM],
  trail:mist&&((x,y)=>fx.burst(x,y+20,20,1,{colors:mist,shape:kind==='pod'||kind==='needle'?'spore':kind==='shard'||kind==='snowball'?'flake':kind==='bomb'?'puff':'chip',speed:18,up:10,g:10,life:.5,size:.45})),
  done(){if(kind==='kit')fx.burst(goal[0],goal[1]+38,38,8,{colors:['#ead4b6',CREAM],shape:'chip',speed:90,up:60,life:.55,size:.75});if(kind==='bomb'){fx.splash(to.x,to.y+FOOT,1.3);fx.burst(goal[0],goal[1]+26,26,10,{colors:[RUST,AMBER,INK],shape:'chip',speed:170,up:130,life:.7})}}})
}
// No throw: the ground itself carries the blow outward.
function shock(a,to){
 const p=a.puppet,[x,y]=p.pos,g=a.guild;fx.ripple(x,y,2.1);fx.ripple(x,y,2.9,.1,.7)
 for(const q of to.slice(0,6))if(g==='snow')fx.crystals(mix(x,q.x,.6),mix(y,q.y+FOOT,.6),12,4,.2);else if(g==='bloom')fx.spores(mix(x,q.x,.6),mix(y,q.y+FOOT,.6)-6,5);else fx.burst(mix(x,q.x,.55),mix(y,q.y+FOOT,.55),4,5,{...TONE[g],speed:90,up:80,life:.5,size:.75})
}
function arrive(a,rate=1.1){
 const p=a.puppet;a.hidden=a.due=0;a.fresh=false;a.shown=0;p.pos=a.home.slice();p.pose={};p.off={};p.speed={};p.lost=null;p.span=150;p.aim=[1,0];p.view=p.base=p.home
 return p.play('spawn',{events:common(a),rate})
}

// ---- One frame -----------------------------------------------------------------------
function advance(a,dt,p=a.puppet){
 const L=p.look,snap=a.state==='up'&&!a.wait&&!a.slide&&!p.move
 // Shoulder to shoulder, everyone draws in a little.
 if(a.state==='up')a.size+=((CROWD[a.el?.dataset.neighbours]??1)-a.size)*(1-exp(-dt*9))
 p.scale=a.scale*a.size
 if(a.slide){const s=a.slide;s.t+=dt;const u=clamp(s.t/s.time),q=s.r.point((1-(1-u)**3)*s.r.length);p.pos=[q.x,q.y];if(u>=1){a.slide=null;a.wait=max(0,a.wait-1);fx.ripple(...p.pos,.9);settle(a)}}
 else if(snap){const x=a.home[0]-p.pos[0],y=a.home[1]-p.pos[1];if(x||y){const k=abs(x)+abs(y)<.3?1:1-exp(-dt*13);p.pos=[p.pos[0]+x*k,p.pos[1]+y*k]}}
 const mark=a.state==='up'&&a.el?.dataset.cxCold;a.cold=a.state==='up'?mark==='still'||a.el?.classList.contains('frozen')&&mark!=='soon':a.cold&&!a.fell
 // Frozen solid: nothing in them moves until something breaks the ice.
 const held=a.cold&&!p.clip&&!p.move&&!a.slide&&L.ice>.6
 if(!held)p.update(dt)
 L.flash=max(0,L.flash-dt*(p.stop>0?L.kept?0:2:9));const c=p.clip,t=p.at
 L.dissolve=c?.melt?smooth((t-c.melt[0])/(c.melt[1]-c.melt[0])):c?.form?1-smooth((t-c.form[0])/(c.form[1]-c.form[0])):0;L.dir=c?.melt?.3:0;L.band=.11
 L.water=c?.water&&t<c.water?1:0
 if(L.alpha)L.ice=c?.ice?smooth((t-c.ice[0])/(c.ice[1]-c.ice[0])):mix(L.ice,a.cold?.78:min(3,a.chill)*.13,1-exp(-dt*(a.cold?14:5)))
 if(p.playing!=='die'&&(p.playing!=='spawn'||!c||t>c.length*.6))a.shown=min(1,a.shown+dt*4);if(p.playing==='die')a.shown=max(0,a.shown-dt*5)
 for(const q of a.trail)q[2]+=dt;while(a.trail.length&&a.trail[0][2]>.17)a.trail.shift()
 if(c?.trail&&!p.rig.actor&&t>c.trail[1]&&t<c.trail[2]&&!(p.stop>0)){let q=p.world(c.trail[0]);if(a.id==='pip'&&c===a.lib.clips.near){const [X,Y]=p.place(0,-95),f=p.get('spin')*PI*2;q=[X-cos(f)*31*p.flip,Y+sin(f)*10]}a.trail.push([q[0],q[1],0])}
}
const CROWD={1:.93,2:.87}
const RIVAL=new Path2D('M-31 6L0 16 31 6'),OURS=new Path2D('M-31 6C-28 19 26 19 31 6')
function paint(list){
 const v=view,s=v.s,wetField=fx.wet
 for(const c of [A,C]){c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,v.W,v.H);c.setTransform(s,0,0,s,-v.x*s,-v.y*s)}
 for(const a of list){
  const p=a.puppet,L=p.look,k=p.scale,see=L.alpha*(1-smooth(L.dissolve*1.3))*(L.water?0:1);if(see<.01)continue
  const [ax,ay]=p.along(),x=p.pos[0]+ax*k,y=p.pos[1]+ay*k,h=clamp(p.get('y')/330),w=(1-.5*h)*a.size*(a.building?1.22:(a.general?1.1:1)*(.5+.5*a.scale/K/(a.general?ROYAL:1)))
  A.save();A.translate(x,y);A.globalAlpha=see*(1-.55*h)
  A.save();A.scale(35*w*(a.guild==='bloom'?.85:1),11.5*w);A.fillStyle=shade();A.fillRect(-1,-1,2,2);A.restore()
  A.globalAlpha=see*a.shown*(1-h*.6)*.86;A.translate(0,-FOOT);A.scale(w,w);A.lineWidth=2.6;A.lineCap='round';A.lineJoin='round'
  // The rigs stand without a side line. The drawn figures keep theirs.
  if(!p.rig.actor){A.strokeStyle=a.rival?'#a64130':'#104f60';A.stroke(a.rival?RIVAL:OURS)}
  if(a.cold&&L.ice>.4){A.globalAlpha=see*smooth((L.ice-.4)/.3)*.9;A.fillStyle=ICE;A.strokeStyle='#2a6b86';A.lineWidth=1.1;for(let i=0;i<7;i++){const f=PI*(.02+i*.16),X=cos(f)*29,Y=8+sin(f)*8,H=8+(i*5)%7;A.beginPath();A.moveTo(X-4,Y);A.lineTo(X+(X>0?3:-3),Y-H);A.lineTo(X+4,Y);A.closePath();A.fill();A.stroke()}}
  A.restore()
 }
 fx.draw(A,'under')
 const density=a=>clamp(Math.ceil(s*max(K,a.scale)*1.3*4)/4,.25,1.5)
 for(const a of list){
  if(!a.rested)stage.draw(a.puppet,density(a))
  if(a.ghost&&clock-(a.lastGhost||0)>.034){a.lastGhost=clock;const tag={};if(stage.snapshot(a.puppet,tag))ghosts.push({tag,verts:quad(a.puppet),t:0,look:{...a.puppet.look,flash:1,flashTone:ghosts.length%2?TONE[a.guild].edge:[1,.86,.62],band:.02}})}
 }
 // A lesson lights some figures and keeps their neighbours grey. Draw just those
 // figures, in the same order as the board, and hand the sheet over. Someone
 // only breathing is copied every other frame, which costs a phone half as much.
 if(limelight.paint&&(ticks%2||limelight.due||acting())){
  limelight.due=false
  stage.begin(v,clock);let any=false
  for(const a of list){const tone=limelight.tone(a.uid);if(tone==null)continue;any=true;stage.blit(a.puppet,quad(a.puppet),a.puppet.look,{grey:tone})}
  limelight.paint(skin,any)
 }
 stage.begin(v,clock)
 for(const a of list)if(!a.puppet.look.water)wetField?stage.blit(a.puppet,quad(a.puppet,1),a.puppet.look,{mirror:.36}):stage.blit(a.puppet,quad(a.puppet,2),{...a.puppet.look,flash:1,flashTone:SHADE},{alpha:.17})
 for(const g of ghosts)stage.blit(g.tag,g.verts,{...g.look,dissolve:.18+.8*g.t/.3},{alpha:.8*(1-g.t/.3)})
 for(const a of list){for(const q of shards)if(q.p===a.puppet)splinter(q);stage.blit(a.puppet,quad(a.puppet),bright(a))}
 for(const a of list)if(a.trail.length>2){fx.ribbon(a.trail,C,TONE[a.guild].trail);C.globalAlpha=1}
 fx.draw(C,'over')
 for(const draw of guests)draw(A,C)
}
const SHADE=[.1,.14,.15]
let blot=null
const shade=()=>{if(!blot){blot=A.createRadialGradient(0,0,0,0,0,1);blot.addColorStop(0,'rgba(9,24,33,.5)');blot.addColorStop(1,'rgba(9,24,33,0)')}return blot}
// Plain, mirrored in water (1), or cast along dry ground (2).
function quad(p,how=0){
 const k=p.scale,ground=p.pos[1]+p.along()[1]*k
 const v=[[BOX.x,BOX.y],[BOX.x+BOX.w,BOX.y],[BOX.x,BOX.y+BOX.h],[BOX.x+BOX.w,BOX.y+BOX.h]].map(([x,y],i)=>{const [X,Y]=p.place(x,y),h=ground-Y;return how===1?[X+h*.16,ground+3+h*.55,i%2,i>>1,h/k]:how===2?[X+h*.5,ground+h*.2,i%2,i>>1,h/k]:[X,Y,i%2,i>>1,h/k]})
 return [...v[0],...v[1],...v[2],...v[1],...v[3],...v[2]]
}
function splinter(s){
 const out=[],p=s.p
 for(const f of s.tris){const t=max(0,s.t-f.wait),fade=smooth((s.life-s.t)/.35),r=f.vr*t,c=cos(r)*fade,q=sin(r)*fade,mx=f.m[0]+f.vx*t*(1-.25*t),my=min(16+f.m[0]%9,f.m[1]+f.vy*t+780*t*t);for(const [x,y] of f.P){const dx=x-f.m[0],dy=y-f.m[1],[X,Y]=p.place(mx+dx*c-dy*q,my+dx*q+dy*c);out.push(X,Y,(x-BOX.x)/BOX.w,(y-BOX.y)/BOX.h,40)}}
 stage.blit(s.tag,out,s.look)
}
const acting=()=>guests.size||leaving.length||shards.length||fx.list.length||[...actors.values()].some(a=>a.wait||a.slide||a.puppet&&(a.puppet.move||a.puppet.clip&&a.puppet.playing!=='fidget'))
const covered=()=>{const b=$('board');return document.hidden||!b?.getClientRects().length||!!document.querySelector('#modal-root .modal')&&!acting()&&(view?.aim||'')===lens()}
function nap(){shown=false;clearTimeout(nap.t);nap.t=setTimeout(()=>covered()?nap():asleep?sync(...latest):wake(),160)}
function wake(){if(!raf&&box?.isConnected&&!broken)raf=requestAnimationFrame(frame)}
function frame(now){
 raf=0;if(!on()||!stage||!box.isConnected){if(box?.isConnected)retire();return}
 if(covered()){then=0;nap();return}
 shown=true;const board=$('board')
 const begun=performance.now();let left=then?min(.4,(now-then)/1000):.016;then=now
 if(!view||view.aim!==lens()||++ticks%20===0)fit();if(!view){raf=requestAnimationFrame(frame);return}
 fx.wet=['0','4'].includes(board.dataset.field);if(board.dataset.field==='1')fx.dust=['#ffffff','#dceef2'];else fx.dust=['#f3e3c4','#d9c19a']
 // Newcomers: dressed at last, or tired of waiting for their entrance.
 for(const [uid,a] of actors){
  if(a.puppet&&!a.building&&!a.puppet.rig.actor)wear(a)
  if(!a.puppet&&wear(a)){a.el?.classList.add('crew-live');a.el?.classList.remove('crew-soon')}
  if(!a.puppet&&a.fresh&&now-a.born>900){a.fresh=false;a.hidden=0;a.el?.classList.remove('crew-soon')}
  if(a.state==='gone'&&--a.gone<0){drop(a);actors.delete(uid);continue}
  if(a.puppet&&a.fresh&&!holding()){a.fresh=false;a.hidden=1e9;a.due=1;after((a.rival?.1:.3)+Math.random()*.25,()=>{if(a.due)arrive(a)})}
  else if(a.hidden&&a.hidden<=2&&!a.fresh)a.hidden--
 }
 const list=[...actors.values(),...leaving].filter(a=>a.puppet&&!a.hidden).sort((a,b)=>a.puppet.pos[1]-b.puppet.pos[1]);let n=0
 // Nobody idles about while an order plays out, and never two at once.
 const busy=acting()||list.some(a=>a.puppet.playing==='fidget'&&a.puppet.clip);let turn=busy
 for(const a of list){const p=a.puppet;p.idling=!turn;if(!turn&&!p.clip&&!p.move&&p.fidget<left)turn=true}
 for(const a of list){const quiet=!a.puppet.clip&&!a.puppet.move&&!a.slide&&!a.wait;a.rested=lean&&quiet&&(ticks+n++)%2===1;a.owed=(a.owed||0)+left}
 while(left>1e-4){
  const dt=min(.05,left);left-=dt;clock+=dt
  for(let i=0;i<later.length;i++)if(later[i][0]<=clock)later.splice(i--,1)[0][1]()
  for(const a of list)if(!a.rested&&!lean)advance(a,dt)
  fx.update(dt);for(const g of ghosts)g.t+=dt;for(const s of shards)s.t+=dt
 }
 if(lean)for(const a of list)if(!a.rested)for(let o=min(.4,a.owed);o>1e-4;o-=.05)advance(a,min(.05,o))
 for(const a of list)if(!a.rested)a.owed=0
 while(ghosts.length&&ghosts[0].t>.3)stage.drop(ghosts.shift().tag);while(shards.length&&shards[0].t>shards[0].life)stage.drop(shards.shift().tag)
 for(let i=leaving.length;i--;){const a=leaving[i],p=a.puppet;if(a.out||a.fell&&p.at>p.clip?.length+.7||a.fell&&!p.clip){drop(a);leaving.splice(i,1)}}
 paint(list.filter(a=>a.state!=='out'))
 // A slow phone: let anyone standing still share frames.
 cost+=(performance.now()-begun-cost)*.05;lean=lean?cost>5:cost>8.5
 raf=requestAnimationFrame(frame)
}
// For the tests and the curious: who is drawn here right now.
export const report=()=>({painted:Object.fromEntries([...actors.values(),...leaving].filter(a=>a.puppet?.rig.actor).map(a=>[a.uid,{clip:clipOf(a.puppet),part:partOf(a.puppet),view:a.puppet.mime?.shown?.[1],flip:a.puppet.mime?.shown?.[2],bad:a.puppet.bad||0}])),on:on(),live:[...actors.values()].filter(a=>a.puppet&&!a.hidden).length,waiting:[...actors.values()].filter(a=>!a.puppet).map(a=>a.id),falling:leaving.length,cost:+cost.toFixed(2),lean,running:!!raf,playing:Object.fromEntries([...actors].filter(([,a])=>a.puppet).map(([u,a])=>[u,a.puppet.clip?String(a.puppet.playing):a.puppet.move?'walk':'idle'])),at:Object.fromEntries([...actors].filter(([,a])=>a.puppet).map(([u,a])=>[u,a.puppet.pos.map(Math.round)]))})
if(globalThis.document)document.addEventListener('relay-crew-report',e=>{e.detail.report=report()})
