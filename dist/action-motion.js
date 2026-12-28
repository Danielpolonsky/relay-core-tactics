// Order, motion path, painted prop, palette, acting pose and beats.
// Keyed by definition ID, so deck order and localization do not affect playback.
const book=`sig_siphon drain orb aqua draw 2
sig_patch_up mend heart mint mend 2
sig_brace ward shield gold block 3
sig_intercept swap shield sky spring 1
sig_link_line chain orb sky conduct 2
sig_reel_in pull hook aqua reel 3
sig_tag mark target ruby aim 2
sig_pulse bounce orb aqua fire 2
sig_scatterburst blast bomb ruby lob 6
sig_primer mark bomb amber fire 1
sig_ricochet bounce bolt amber fire 3
sig_consume_signal drain target amber draw 3
sig_slipstream trail orb aqua dive 4
sig_snatch snatch fist aqua reel 2
sig_grapple pull hook gold reel 2
sig_repulsor push fist aqua bash 3
sig_lunge slash arrow gold stab 1
sig_backstep back arrow mint recoil 2
cmd_dash trail leaf gold sprint 3
cmd_strike cross arrow amber aim 2
cmd_shove push log amber bash 2
cmd_swap swap orb gold spin 2
cmd_guard ward shield gold block 2
cmd_mark mark target ruby signal 4
cmd_bolt arc bolt amber raise 3
cmd_repair mend kit mint mend 3
cmd_cleanse cleanse shield mint sweep 4
cmd_jam wave bolt violet slam 3
sig_volt_capacitor ward cell sky conduct 2
sig_volt_arc chain bolt aqua fire 5
sig_relay_orders rally gear gold signal 2
sig_relay_gate portal orb aqua spin 3
sig_bastion_battery mend gear mint wrench 2
sig_bastion_siege trap gear amber slam 3
sig_vesper_seed shot thorn plum stab 2
sig_vesper_bloom spread spore lime breathe 5
sig_mycel_web web vine plum conduct 6
sig_mycel_grow rise spore lime raise 3
sig_leech_drain drain spore plum draw 4
sig_leech_harvest drain heart lime draw 3
sig_oracle_vision mark eye violet gaze 3
sig_oracle_doom blast gem violet raise 4
sig_wisp_rift portal gem plum dive 2
sig_wisp_veil ward bud plum sweep 1
sig_brood_pool plant spore plum pour 3
sig_brood_chorus wave spore rose sing 3
sig_thorn_snare bind vine lime lash 4
sig_thorn_barb shot thorn lime lash 3
sig_maw_bite fang thorn rose bite 2
sig_maw_tug pull vine plum reel 3
sig_prism_ray fan gem rose fire 3
sig_prism_shell ward gem violet block 3
sig_molt_shed cleanse bud plum spin 5
sig_molt_adapt ward thorn violet block 2
sig_nexus_fold swap gem violet spin 3
sig_nexus_awakening rally bud lime sing 4
sig_eclipse_nova blast spore violet raise 8
sig_eclipse_dark plant bud plum raise 5
sig_pip_scamper trail leaf lime spring 5
sig_pip_pocket fan sand amber toss 8
sig_hazel_harvest mend berry gold pour 3
sig_hazel_feast feast berry mint signal 4
sig_bramble_wall wall log mint block 4
sig_bramble_stampede push leaf gold dive 4
sig_flint_slingshot shot nut gold draw 1
sig_flint_bomb blast nut ruby lob 7
sig_tuck_rob drain nut gold snatch 3
sig_tuck_ransom slash nut amber lash 2
sig_willow_trail trail leaf mint signal 4
sig_willow_rally rally leaf gold raise 5
sig_scout_signal mark leaf mint signal 3
sig_scout_ambush cross arrow mint fire 3
sig_burrow_tunnel portal nut amber dig 2
sig_burrow_trap trap vine lime dig 3
sig_oak_shelter wall leaf mint sweep 5
sig_oak_ram push log gold dive 1
sig_nib_cache rise nut gold dig 3
sig_nib_volley fan nut amber lob 4
sig_maple_trade swap leaf gold spin 1
sig_maple_pantry mend kit amber pour 4
sig_kingnut_decree rally crown gold signal 3
sig_kingnut_crown rain arrow gold raise 5
fac_overcharge rise bolt gold conduct 3
fac_discharge arc bolt aqua slam 2
fac_grid web shield aqua block 6
fac_vent wave gear amber breathe 4
fac_reboot cleanse wrench aqua wrench 3
fac_rail beam bolt sky aim 1
fac_seed shot spore lime toss 1
fac_bloom spread bud plum sing 4
fac_rupture blast thorn rose slam 5
fac_tendrils bind vine plum dig 3
fac_exchange chain spore plum conduct 3
fac_miasma mist spore lime breathe 7
fac_forage rise nut mint dig 2
fac_barrage rain nut amber toss 6
fac_picnic feast berry gold pour 3
fac_pincer cross leaf amber sweep 2
fac_rally cleanse leaf mint breathe 3
fac_cache wall shield gold block 3
build_relay_pylon build bolt aqua wrench 3
build_charge_generator build gear gold conduct 4
build_arc_turret build orb sky wrench 2
build_phase_gate build gem aqua spin 2
sig_architect_siege build bomb amber slam 2
build_spore_organ build spore plum pour 4
build_mycel_root build vine lime dig 3
sig_grafter_husk build thorn plum raise 5
build_tunnel_entrance build log amber dig 4
build_acorn_cache build nut mint dig 2
sig_waykeeper_decoy build leaf gold raise 3
sig_flurry_pounce trail snow sky spring 4
sig_flurry_snowball shot snow sky lob 1
sig_sleet_feather fan flake aqua sweep 3
sig_sleet_read mark eye sky gaze 2
sig_rimeguard_shell ward ice sky block 4
sig_rimeguard_shelter wall snow sky raise 3
sig_icicle_pierce beam spear aqua stab 2
sig_icicle_cut slash spear sky sweep 3
sig_snowcap_cocoa mend cup amber pour 3
sig_snowcap_blanket mist flake sky sweep 6
sig_drift_skate trail spear aqua skate 2
sig_drift_froststep portal flake sky skate 3
sig_hail_storm rain snow sky raise 6
sig_hail_hailstone push snow sky lob 3
sig_permafrost_fist push fist sky slam 4
sig_permafrost_avalanche wave snow aqua slam 7
sig_glaze_polish cleanse gem sky wrench 3
sig_glaze_compress mend snow aqua mend 3
sig_whiteout_deepfreeze bind spear sky slam 4
sig_whiteout_veil portal snow sky dive 4
sig_hoarfang_fang fang spear aqua bite 3
sig_hoarfang_howl wave flake sky sing 3
sig_meltwick_trail trail lamp amber raise 4
sig_meltwick_glow cleanse lamp gold signal 5
fac_rime_frostbite fang flake sky bite 2
fac_rime_flashfreeze bind flake aqua fire 5
fac_rime_icebolt shot spear sky fire 1
fac_rime_shatter blast spear aqua sweep 6
fac_rime_snowdrift mist snow aqua sing 5
fac_rime_shelter ward lamp amber raise 2
fac_rime_slide trail snow aqua skate 3
fac_rime_whiteout mist flake aqua spin 7
tappet push shield aqua block 2
sig_tappet_piston push fist aqua bash 3
gantry pull hook amber reel 1
sig_gantry_hoist pull hook aqua reel 3
fresnel shot bolt gold fire 1
sig_fresnel_lens beam spear aqua stab 2
solder slash gear amber wrench 2
sig_solder_jumper chain orb sky conduct 2
ohm push fist gold dive 1
sig_ohm_ground chain bolt aqua fire 5
caisson slash shield gold bash 1
sig_caisson_plate ward shield gold block 2
parallax wave orb aqua signal 2
sig_parallax_cross cross arrow amber aim 2
gyre push shield aqua block 2
sig_gyre_turntable swap orb gold spin 2
longcoil shot bolt gold fire 1
sig_longcoil_slow beam spear aqua stab 2
crossbar chain orb mint conduct 2
sig_crossbar_forward chain orb sky conduct 2
tick drain spore plum draw 2
sig_tick_vein drain orb aqua draw 2
puffball wave spore rose slam 2
sig_puffball_burst shot spore lime toss 1
barnacle slash orb violet spin 1
sig_barnacle_cement ward shield gold block 3
pitcher fang thorn plum bite 2
sig_pitcher_nectar shot spore lime toss 1
cuckoo shot spore plum toss 2
sig_cuckoo_egg shot spore lime toss 1
vector slash thorn plum dive 3
sig_vector_flyby trail orb aqua dive 4
lichen fan gem violet fire 3
sig_lichen_skin mend heart mint mend 2
cordyx web vine rose conduct 3
sig_cordyx_walk pull hook aqua reel 3
gulper slash gem plum sweep 2
sig_gulper_swallow snatch fist aqua reel 2
nightcap slash thorn lime lash 3
sig_nightcap_chain spread bud plum sing 4
cleaver rise log amber dig 2
sig_cleaver_yank pull hook gold reel 2
teasel bind vine mint raise 2
sig_teasel_goad push log amber bash 2
filbert slash crown gold bash 1
sig_filbert_bait rise nut mint dig 2
juniper fan nut gold lob 3
sig_juniper_drop snatch fist aqua reel 2
bracken cross leaf mint snatch 2
sig_bracken_burst slash arrow gold stab 1
sumac slash fist amber bash 2
sig_sumac_spoils cross arrow amber aim 2
hickory rise log amber dig 2
sig_hickory_deadfall rise nut mint dig 2
yarrow wave leaf lime signal 2
sig_yarrow_wrong swap orb gold spin 2
tamarack bind vine mint raise 2
sig_tamarack_acorn push log amber bash 2
outrider wave leaf lime signal 2
sig_outrider_ride trail leaf gold sprint 3
tusk bounce gem sky skate 2
sig_tusk_shoulder push snow sky lob 3
sprat shot lamp amber raise 1
sig_sprat_windward swap orb gold spin 2
skiff trail flake sky skate 3
sig_skiff_towline pull hook aqua reel 3
auger push fist aqua slam 1
sig_auger_borehole mist snow aqua sing 5
sextant shot flake aqua sweep 2
sig_sextant_plotfall rain snow sky raise 6
tallow shot lamp amber raise 1
sig_tallow_borrow fang flake sky bite 2
lancet slash flake sky spring 2
sig_lancet_keelrush trail spear aqua skate 2
brume slash flake sky spring 2
sig_brume_fogbound portal snow sky dive 4
cairn push fist aqua slam 1
sig_cairn_waymark wall snow sky raise 3
toll push fist aqua slam 1
sig_toll_terms bind spear sky slam 4
aurora shot lamp amber raise 1
sig_aurora_waylight ward lamp amber raise 2
hush shot lamp amber raise 1
sig_hush_suspend bind flake aqua fire 5
breakwater push fist aqua slam 1
sig_breakwater_breakline wave snow aqua slam 7
patch slash wrench mint wrench 1
coil push shield aqua block 2
loom chain orb mint conduct 2
spark shot bolt gold fire 1
fuse blast bomb amber lob 3
glint bounce orb gold fire 2
zip trail orb aqua dive 3
hook pull hook amber reel 1
rook slash shield gold bash 1
volt arc bolt sky slam 3
relay wave orb aqua signal 2
bastion wall shield sky block 2
ram push fist gold dive 1
sentinel beam spear gold stab 1
architect slash gear amber wrench 2
mechanarch wave crown aqua raise 3
vesper shot thorn lime stab 1
mycel bind vine violet lash 2
leech drain spore plum draw 2
oracle beam eye plum gaze 1
wisp slash orb violet spin 1
brood wave spore rose slam 2
thorn slash thorn lime lash 3
maw fang thorn plum bite 2
prism fan gem violet fire 3
molt slash gem plum sweep 2
nexus web vine rose conduct 3
eclipse blast orb violet raise 4
stalker slash thorn plum dive 3
carapace push thorn rose block 2
grafter shot spore plum toss 2
matriarch spread bud plum breathe 4
pip slash nut amber spring 1
hazel fan berry gold toss 2
bramble push log mint block 2
flint shot arrow amber aim 1
tuck cross leaf mint snatch 2
willow bind vine mint raise 2
scout shot nut mint fire 1
burrow rise log amber dig 2
oak push log amber dive 1
nib fan nut gold lob 3
maple slash leaf ruby sweep 3
kingnut slash crown gold bash 1
scrapper slash fist amber bash 2
dart shot arrow mint recoil 2
waykeeper wave leaf lime signal 2
kingbriar slash crown amber signal 2
flurry slash flake sky spring 2
sleet shot flake aqua sweep 2
rimeguard push ice sky block 2
icicle slash spear aqua stab 1
snowcap shot snow aqua toss 1
drift trail flake sky skate 3
hail rain spear sky fire 3
permafrost push fist aqua slam 1
glaze bounce gem sky skate 2
whiteout mist snow sky breathe 4
hoarfang fang spear sky bite 2
meltwick shot lamp amber raise 1
wintermere fan flake sky sweep 4
war ward shield aqua signal 2
infection spread spore plum raise 2
breakthrough rally crown gold sweep 2
grasp bind flake sky conduct 2
handoff shot orb amber toss 1
thaw cleanse lamp amber mend 3
travel portal orb violet spin 2
repair mend wrench gold wrench 3
dismantle blast gear amber dig 3
turret shot bolt gold fire 1
deploy rise crown gold spring 3`;
export const moves=new Map(book.split('\n').map(line=>{
 const [id,style,prop,palette,gesture,n]=line.split(' ');
 return [id,{id,style,prop,palette,gesture,n:+n}]
}));
const icons='hook bolt kit shield gear arrow orb wrench bomb target fist crown spore thorn gem vine bud eye nut leaf log berry stick heart snow flake spear ice cup lamp'.split(' ');
const atlas=new Image();atlas.src='foliage/tricks.webp';
const colors={gold:'#ffce49',amber:'#ff9825',ruby:'#ff5541',mint:'#62f897',lime:'#bef63a',rose:'#ff73b0',violet:'#c38aff',plum:'#ed72fa',sky:'#7ccfff',aqua:'#41f6ed'};
const {sin,cos,min,max,PI,hypot}=Math,tau=2*PI;
const clamp=n=>min(1,max(0,n)),ease=v=>(v=clamp(v),v*v*(3-2*v));
const mix=(a,b,t)=>a+(b-a)*t;
const active=[];
let canvas,c,raf=0;
export function reset(){
 active.length=0;if(raf)cancelAnimationFrame(raf);raf=0;canvas?.remove()
}
export function play(m,from,targets,delay,duration,route=[]){
 if(!m||!from||!targets.length)return;
 const anchor=document.querySelector('.crew-plane');
 if(!anchor)return;
 if(!canvas){
  canvas=document.createElement('canvas');canvas.className='order-paint';
  canvas.width=1350;canvas.height=1215;
  c=canvas.getContext('2d');c.lineJoin=c.lineCap='round'
 }
 if(!canvas.isConnected)anchor.append(canvas);
 const at=performance.now()+delay;
 for(let i=0;i<Math.min(9,targets.length);i++){
  const t=targets[i];
  const a=i&&['chain','bounce'].includes(m.style)?targets[i-1]:from;
  const stagger=i?Math.min(130,i*45):0;
  active.push({m,a,b:t,at:at+stagger,duration:max(125,duration-stagger),route,i})
 }
 if(!raf)raf=requestAnimationFrame(frame)
}
function frame(now){
 raf=0;
 if(!canvas.isConnected||document.hidden||document.body.classList.contains('reduced-motion')){reset();return}
 const fx=document.querySelector('.crew-fx');
 canvas.style.transform=fx.style.transform+' translate(-80px,-95px)';
 c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,canvas.width,canvas.height);
 c.setTransform(1.5,0,0,1.5,120,142.5);
 for(let i=active.length-1;i>=0;i--){
  const e=active[i],ms=now-e.at;
  if(ms>e.duration+395){active.splice(i,1);continue}
  if(ms>=0)paint(e,ms)
 }
 if(active.length)raf=requestAnimationFrame(frame);else canvas.remove()
}
function prop(name,x,y,w,angle=0,alpha=1){
 if(w<.15||alpha<=0)return;
 let i=icons.indexOf(name);if(name==='cell')i=1;
 if(i<0||!atlas.naturalWidth){star(x,y,w*.35,'#ffdf63',alpha);return}
 c.save();c.translate(x,y);c.rotate(angle);c.globalAlpha*=clamp(alpha);
 c.drawImage(atlas,(i%6)*128,Math.floor(i/6)*128,128,128,-w/2,-w/2,w,w);c.restore()
}
function star(x,y,r,hue,alpha=1){
 c.save();c.translate(x,y);c.globalAlpha*=clamp(alpha);
 c.fillStyle=hue;c.beginPath();c.moveTo(0,-r);
 for(let j=0;j<8;j++){const a=j*PI/4,d=j%2?r*.32:r;c.lineTo(cos(a)*d,sin(a)*d)}
 c.fill();c.restore()
}
function arc(x,y,r,start,end,hue,width=2,alpha=1,ratio=1){
 if(r<.01||alpha<=0)return;
 c.save();c.globalAlpha*=clamp(alpha);c.strokeStyle=hue;c.lineWidth=width;
 c.beginPath();c.ellipse(x,y,r,r*ratio,0,start,end);c.stroke();c.restore()
}
function trace(points,hue,w,alpha=1){
 if(!points.length)return;
 c.save();c.globalAlpha*=clamp(alpha);c.strokeStyle=hue;c.lineWidth=w;
 c.beginPath();c.moveTo(...points[0]);for(let k=1;k<points.length;k++)c.lineTo(...points[k]);c.stroke();c.restore()
}
function paint(e,ms){
 const {m,a,b,duration,route,i}=e,{style:s,n,prop:p,gesture}=m;
 const hue=colors[m.palette],white='#fffadf';
 const u=clamp(ms/duration),q=ease((u-.22)/.78),out=clamp((ms-duration)/390),fade=1-ease(out),bright=sin(PI*q);
 const ax=a.x,ay=a.y-23,bx=b.x,by=b.y-21;
 const dx=bx-ax,dy=by-ay,dir=Math.atan2(dy,dx),dist=hypot(dx,dy),x=ax+dx*q,y=ay+dy*q;
 const lob=gesture==='lob'?55:gesture==='toss'?35:0;
 const span=ease(u*5)*fade,accent=ease((u-.62)/.38)*fade;
 const paths=(v,t)=>[ax+dx*v-sin(dir)*t,ay+dy*v+cos(dir)*t-lob*sin(PI*v)];
 c.save();c.globalAlpha=(i?.85:1)*span;
 if(s==='trail'||s==='back'){
  const track=route.length>1?route:[a,b];
  const pt=f=>{let z=clamp(f)*(track.length-1),j=min(track.length-2,Math.floor(z));return [mix(track[j].x,track[j+1].x,z-j),mix(track[j].y,track[j+1].y,z-j)-8]};
  for(let j=0;j<n;j++){
   let lane=6*(j-(n-1)/2),knots=[];
   for(let k=0;k<8;k++){
    let [X,Y]=pt(ease(u)-k*.048);knots.push([X-sin(dir)*lane,Y+cos(dir)*lane+2*sin(j+u*8+k)])
   }
   trace(knots,hue,4,.65);trace(knots,white,1.35);
   if(j%2===0)prop(p,...knots[6],15,sin(u*tau+j))
  }
 }else if(['pull','snatch','bind','web'].includes(s)){
  let v=s==='pull'||s==='snatch'?ease(u*2)*(1-ease((u-.53)*2)):q;
  const rope=Array.from({length:21},(_,k)=>paths(v*k/20,(p==='vine'?5*sin(k*.91-u*8):6)*sin(k*PI/20)));
  trace(rope,p==='vine'?'#51341e':'#553315',5);trace(rope,p==='vine'?'#a8de3c':hue,2.6);
  if(s==='pull'||s==='snatch')prop(p,...rope.at(-1),31,dir+.4);
  else for(let j=0;j<n;j++){
   const phi=tau*j/n+q*1.2;
   prop(p,bx+cos(phi)*27,by+sin(phi)*23,23*accent,phi)
  }
 }else if(['swap','portal'].includes(s)){
  for(const t of [a,b]){
   arc(t.x,t.y-5,36*span,u*5,u*5+5.45,hue,6,1,.58);
   arc(t.x,t.y-5,32*span,u*5+3,u*5+8,white,2,1,.58);
   for(let j=0;j<3;j++)star(t.x+cos(u*7+j*2.1)*26,t.y-20-44*((u+j/3)%1),6,white)
  }
  if(s==='swap')for(const v of [q,1-q])prop(p,...paths(v,(v===q?1:-1)*27*bright),22,PI*u)
 }else if(['slash','fang','cross'].includes(s)){
  for(let j=0;j<n;j++){
   const sign=j%2?1:-1,w=ease((u-.42-j*.06)*2.9);
   if(s==='cross'){
    const A=[bx+sign*78*(1-w),by-52*(1-w)];
    trace([[A[0]+sign*26,A[1]-17],A],hue,4,bright);prop(p,...A,33,sign===1?2.56:.59,1-out*2)
   }else{
    const angle=dir+sign*(s==='fang'?1.2:.43)+.2*j;
    c.save();c.translate(bx,by);c.rotate(angle);
    const edge=s==='fang'?18+34*(1-w):30+7*j;
    arc(-14,0,edge,-1.15,-1.15+2.25*w,hue,6,1-out);
    arc(-14,0,edge+2,-1.15,-1.15+2.25*w,white,2);
    if(j===0)prop(p,-14+cos(w*2.25-1.15)*edge,sin(w*2.25-1.15)*edge,20,w*2,1-out*2);c.restore()
   }
  }
 }else if(['beam','arc','chain','bounce'].includes(s)){
  const trail=Array.from({length:12},(_,k)=>paths(k*q/11,s==='beam'?0:s==='bounce'?sin(k*PI/11)*-27:sin(k*8+ms*.043)*8*sin(PI*k/11)));
  trace(trail,hue,9,.57*fade);trace(trail,white,2.8,fade);
  prop(p,...trail.at(-1),s==='beam'?38:24,p==='spear'?dir:q*2.8,1-out*2)
 }else if(s==='drain'){
  for(let j=0;j<n;j++){
   const w=clamp((u-j*.09)*1.24),v=1-ease(w);
   const z=paths(v,sin(w*PI)*(j%2?24:-19));
   trace([paths(min(1,v+.12),sin(w*PI)*(j%2?24:-19)),z],hue,4,.83);
   prop(p,...z,20,3*v,1-out*2)
  }
  arc(ax,ay,22+16*out,0,tau,hue,3,accent)
 }else if(['mend','feast','cleanse','ward','rally','mark','rise','wall','build','plant','trap'].includes(s)){
  const ward=['ward','wall'].includes(s),base=['build','plant','trap'].includes(s),heal=['mend','feast','cleanse'].includes(s);
  if(dist>20&&q<1){trace([paths(max(0,q-.2),-14*bright),paths(q,-14*bright)],hue,4);star(x,y-14*bright,9,white)}
  const v=ease((u-.37)/.63),cy=base?b.y-6:by;
  if(s==='mark')arc(bx,cy,22+22*(1-v),-PI,tau,'#ffd376',3,1-out);
  else arc(bx,cy+17,29*v+out*15,0,tau,hue,3,.9,.43);
  for(let j=0;j<n;j++){
   const phi=tau*j/n+u*3;
   if(ward||s==='wall')arc(bx,cy,33*v,phi,phi+5.65/n,white,2.6,.9);
   else if(heal){
    const Y=cy+20-66*((u*.7+out*.47+j/n)%1),X=bx+cos(phi)*24;
    trace([[X-4,Y],[X+4,Y]],hue,3.8);trace([[X,Y-4],[X,Y+4]],hue,3.8)
   }else if(base)prop(s==='build'&&p==='gear'?p:'stick',bx+cos(phi)*30,cy+sin(phi)*14,13*v,phi);
   else star(bx+cos(phi)*30*v,cy+sin(phi)*30*v,6,hue)
  }
  const tilt=gesture==='pour'?-.6*bright:gesture==='wrench'||p==='gear'?q*4:0;
  prop(p,bx,cy-(base?13:ward?6:22)*v-16*out,(ward?47:base?34:36)*v,tilt)
 }else if(s==='push'){
  const w=ease(u*1.65);prop(p,...paths(w*.85,0),36,dir,1-out*2);
  for(let j=0;j<n;j++)arc(bx,by,8+20*ease(u*2-j*.28)+out*20,dir-.93,dir+.93,j%2?white:hue,4,1-out)
 }else if(s==='wave'||s==='spread'||s==='mist'){
  for(let j=0;j<n;j++){
   const w=clamp((u-j*.045)*1.1),phi=tau*j/n+q*2;
   if(s==='wave')arc(ax,ay,(dist+31)*ease(w),0,tau,j%2?white:hue,3,1-w*.6,.74);
   prop(p,x+cos(phi)*q*33,y+sin(phi)*q*24-out*26,s==='mist'?17:21,phi*.35,.86)
  }
 }else{
  for(let j=0;j<(s==='shot'||s==='blast'?1:n);j++){
   const v=ease((u-.15-.045*j)/max(.45,.85-.045*j));
   const spread=s==='fan'?20*(j-(n-1)/2)*sin(v*PI):0;
   const pos=s==='rain'?[bx+sin(j*2.4)*30+26*(1-v),by-115*(1-v)]:paths(v,spread);
   trace([s==='rain'?[pos[0]+6,pos[1]-24]:paths(max(0,v-.14),spread),pos],hue,5,.72*bright);
   prop(p,...pos,s==='blast'?32:s==='shot'?30:22,p==='arrow'||p==='spear'?(s==='rain'?1.8:dir):v*3.2,1-out*2)
  }
  if(s==='blast')arc(bx,by,12+46*out,0,tau,hue,7,accent)
 }
 if(out>0){
  const count=min(12,n+4),r=8+(s==='blast'?57:31)*Math.sqrt(out);
  for(let j=0;j<count;j++){
   const t=tau*j/count+.37;
   star(bx+cos(t)*r,by+sin(t)*r+out*out*16,6*fade,j%2?white:hue)
  }
 }
 c.restore()
}
