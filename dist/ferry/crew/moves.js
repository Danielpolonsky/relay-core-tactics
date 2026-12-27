// How the drawn crew stand, travel and strike. One entry is one performance,
// written for a list of body parts rather than for a person; roster.js casts
// them and gives each crew member a weight, tempo and stance of their own.
// Times are seconds, angles degrees, distances painting pixels, facing +x.
// The near arm rests 54 degrees below forward, so -54 points it ahead and -140
// lifts it overhead. A held shaft rests upright: on the page it stands at
// arm.r + gear.r - 90.
import {clip,track,neutral,clamp,sin,cos,abs,PI,smooth} from './puppet.js'
import {glance,step,vesper,pip} from './clips.js'
const tau=PI*2

// Same performance, another body: slower and wider, or quick and small.
const whole=/^(spin|rot|pivot|grip|aim|torso\.aim|arrow\.|bow\.)|\.v$/
export function vary(c,{time=1,amp=1,add,drop=[],idle}={}){
 const span=v=>v&&v.map(t=>typeof t==='number'?t*time:t),extra=add?clip(c.length,add).tracks:[],names=new Set([...drop,...extra.map(t=>t[0])])
 const turn=([k,f])=>{const n=neutral(k),a=whole.test(k)||k.endsWith('.r')&&abs(f(c.length))>=360?1:amp;return [k,t=>n+(f(t/time)-n)*a]}
 return {...c,beat:undefined,length:c.length*time,idle:idle??c.idle,events:c.events.map(([t,k])=>[t*time,k]),melt:span(c.melt),form:span(c.form),ice:span(c.ice),sink:span(c.sink),water:c.water&&c.water*time,trail:span(c.trail),
  tracks:[...c.tracks.filter(([k])=>!names.has(k)),...extra].map(turn),...c.front&&{front:Object.fromEntries(Object.entries(c.front).map(turn))}}
}
// The same performance with other values where the front is what shows. Keys run on
// the clock of the drawn-out original, so they fit however long this copy lasts.
export const facing=(c,front)=>({...c,front:Object.fromEntries(Object.entries(front).map(([k,v])=>{if(typeof v==='function')return [k,v];const f=track(v),s=v.at(-2)/c.length;return [k,t=>f(t*s)]}))})
// The instant a blow lands or a shot leaves, which the battle clock counts on.
export const beatOf=c=>c.events.find(e=>e[1]==='hit'||e[1]==='cast')?.[0]??c.length*.4

// ---- Standing --------------------------------------------------------------
const stand=o=>(add,t,w)=>{
 const s=o.tempo,b=sin(t*2.05*s),q=glance(t,.55*s),A=o.life
 add('torso.sy',.021*b*A*w);add('torso.sx',-.008*b*w);add('torso.y',(1.5-1.8*b)*A*w);add('torso.r',(o.lean+1.2*sin(t*.74*s))*w);add('bend',2.3*sin(t*.74*s+.6)*w)
 add('head.y',-1.6*sin(t*2.05*s-.5)*w);add('head.r',(3*q-o.lean*.6+sin(t*1.1*s))*w);add('head.yaw',.7*q*w);add('head.pitch',.14*b*w)
 add('arm.r',(o.arm+3.4*sin(t*2.05*s-.9))*w);add('gear.r',(-o.arm*.7+2.6*sin(t*1.3*s-1.3))*w);add('off.r',-3.4*sin(t*2.05*s-.7)*w)
 add('tail.curl',(8*sin(t*1.35*s)+3*sin(t*3*s))*w);add('tail.r',2.5*sin(t*1.35*s-.5)*w)
 if(o.float){add('gear.y',(-7-5*sin(t*1.7*s))*w);add('gear.x',3*cos(t*1.1*s)*w)}
}
// Wings beat in a snap down and a slow lift; the body answers half a beat late.
const flap=u=>{u=((u%1)+1)%1;return u<.36?1-2*smooth(u/.36):-1+2*smooth((u-.36)/.64)}
const hover=o=>{const base=stand(o);return (add,t,w)=>{
 base(add,t,w*.7);const s=1.25*o.tempo,f=flap(t*s),g=flap((t-.16)*s)
 add('y',(o.height+7*g+3*sin(t*.9))*w);add('x',4*sin(t*.63)*w);add('wingL.r',24*f*w);add('wingR.r',-24*f*w);add('wingL.s',.07*g*w);add('wingR.s',.07*g*w)
 add('fn.x',(-3+4*sin(t*1.5))*w);add('ff.x',(5+4*sin(t*1.5+1))*w);add('fn.y',-7*w);add('ff.y',-2*w);add('torso.sy',.02*g*w)
}}
// Jellyfish pulse, with whatever they carry orbiting a moment late.
const drift=o=>(add,t,w)=>{
 const s=o.tempo,p=t*1.55*s,b=sin(p),q=glance(t,.4*s)
 add('y',(o.height+9*o.life*sin(p-.85))*w);add('bell',(.15+.2*o.life*b)*w);add('torso.sy',.03*sin(p-.3)*w);add('torso.sx',-.028*b*w)
 add('torso.r',(o.lean+3.4*sin(t*.8*s)+2*q)*w);add('cap.r',2.4*sin(p-1.1)*w);add('crest.r',3*sin(p-1.7)*w);add('head.yaw',.3*q*w);add('x',5*sin(t*.61*s)*w)
 add('gear.y',-6*sin(p-1.5)*w);add('gear.r',(o.arm*.4+6*sin(p-1.9))*w);add('gear.x',3*cos(p*.5)*w)
}
const reign=o=>{const base=stand(o);return (add,t,w)=>{base(add,t,w);add('y',o.height*w);add('hem.curl',3*sin(t*1.1)*w);add('wingL.r',(5+7*sin(t*1.25))*w);add('wingR.r',-(5+7*sin(t*1.25))*w);add('bell',.06*sin(t*1.3)*w)}}
export const idles={stand,hover,drift,reign}

// ---- Getting about ---------------------------------------------------------
// A planted foot travels back exactly as fast as the ground does, so it never
// skates; any spring in the step lifts the body off the feet, not the feet too.
const tread=(add,d,w,[dx,dy],{stride,lift,bob,sway,lean,roll,arms=0,hop=0,hold=1})=>{
 const u=d/stride,reach=stride/2*hold,a=step(u,reach,lift),b=step(u+.5,reach,lift),c=cos(u*tau*2-.5)
 add('fn.x',a[0]*dx*w);add('fn.y',(a[1]-a[0]*dy*.72)*w);add('ff.x',b[0]*dx*w);add('ff.y',(b[1]-b[0]*dy*.72)*w)
 add('torso.y',(bob*c-bob*.35-hop*abs(sin(u*tau)))*w);add('torso.x',sway*sin(u*tau)*w);add('torso.r',(lean*dx+roll*sin(u*tau))*w)
 add('torso.sy',-.022*c*w);add('head.r',(-lean*.45*dx-roll*.7*sin(u*tau-.5))*w);add('head.y',bob*.55*cos(u*tau*2-1.4)*w)
 add('arm.r',-arms*sin(u*tau+.2)*w);add('off.r',-arms*sin(u*tau+.2)*w);return u
}
// Seen from behind, a brush lifts clear of the running feet; from the front it
// streams out behind the runner, still curled, so it never stands up like a hat.
const brush=(add,w,dx,beat,p,curl=40)=>{
 if(p?.view==='back')return add('tail.curl',(-84+12*beat)*w)
 const back=clamp(dx*1.7,-1,1);add('tail.r',(4*beat-58*back)*w);add('tail.curl',(curl*back+11*beat)*w)
}
const tramp=o=>(add,d,w,c,p)=>{const u=tread(add,d,w,c,o);add('gear.r',(o.arms*.55*sin(u*tau+.2)+4*cos(u*tau*2-1.2))*w);add('wind',.7*w);brush(add,w,c[0],sin(u*tau*2),p)}
// Pip's bounding run with something in hand; from the front the brush trails like the others.
const bound=(add,d,w,c,p)=>{const front=p?.view!=='back';pip.gait((k,v)=>front&&k==='tail.curl'||add(k,v),d,w,c,p);add('gear.r',30*sin(PI*(((d/146)%1+1)%1))*w);if(front)brush(add,w,c[0]*1.3,-cos(d/146*tau),p)}
// Long pushes on alternate edges; the free leg trails and the body banks.
const skate=o=>(add,d,w,[dx,dy])=>{
 const u=((d/o.stride)%1+1)%1,push=v=>{v=((v%1)+1)%1;return v<.5?[.6-2.2*v,0]:[-.5+1.1*smooth((v-.5)*2),sin(PI*(v-.5)*2)*17]},a=push(u),b=push(u+.5),bank=sin(u*tau)
 add('fn.x',a[0]*46*dx*w);add('fn.y',(a[1]-a[0]*dy*20)*w);add('ff.x',b[0]*46*dx*w);add('ff.y',(b[1]-b[0]*dy*20)*w)
 add('torso.x',9*bank*w);add('torso.r',(13*dx+6*bank)*w);add('torso.y',(7+3*cos(u*tau*2))*w);add('head.r',(-7*dx-4*bank)*w);add('bend',8*dx*w)
 add('arm.r',(26-30*bank)*w);add('off.r',(24+30*bank)*w);add('gear.r',(12+14*bank)*w);add('wind',1.4*w)
}
const fly=o=>(add,d,w,[dx])=>{const u=d/o.stride,f=flap(u*2),g=flap(u*2-.12);add('y',(20+9*g)*w);add('torso.r',(17*dx+3*sin(u*tau))*w);add('wingL.r',(34*f-8)*w);add('wingR.r',-(34*f-8)*w);add('wingL.s',.12*w);add('wingR.s',.12*w);add('fn.x',-16*dx*w);add('ff.x',-24*dx*w);add('fn.y',-4*w);add('ff.y',8*w);add('arm.r',22*dx*w);add('head.r',-9*dx*w);add('bend',10*dx*w);add('wind',1.5*w)}
const swim=o=>(add,d,w,c,p)=>{vesper.gait(add,d*292/o.stride,w,c,p);add('gear.x',-13*c[0]*w);add('gear.r',-16*c[0]*w);add('cap.r',-5*c[0]*w)}
// Someone important, on foot: small arms, a heavy hem, nothing hurried.
const pace=o=>(add,d,w,c,p)=>{const u=tread(add,d,w,c,o),[dx]=c;add('hem.curl',(-14*dx+7*sin(u*tau*2))*w);add('cape.curl',(-13*dx+5*sin(u*tau*2-.6))*w);add('gear.r',(6*sin(u*tau*2+.4)-3*dx)*w);add('wingL.r',(10+5*sin(u*tau*2))*w);add('wingR.r',-(10+5*sin(u*tau*2))*w);add('wind',.9*w);brush(add,w*.5,dx,sin(u*tau*2),p,4)}
const glide=o=>(add,d,w,[dx])=>{const u=d/o.stride,b=sin(u*tau),a=step(u,o.reach||0,o.lift||0),q=step(u+.5,o.reach||0,o.lift||0)
 add('y',(o.height+5*cos(u*tau*2))*w);add('torso.r',(13*dx+4*b)*w);add('torso.x',8*b*w);add('bend',6*dx*w);add('head.r',(-9*dx-3*b)*w);add('hem.curl',(-26*dx+9*b)*w);add('finL.curl',(-16*dx+12*b)*w);add('finR.curl',(-16*dx-12*b)*w);add('cape.curl',-22*dx*w);add('arm.r',9*b*w);add('off.r',-10*b*w);add('gear.r',(5*cos(u*tau)-4*dx)*w);add('wingL.r',(16+12*b)*w);add('wingR.r',-(16+12*b)*w);add('wind',1.1*w)
 add('fn.x',a[0]*dx*w);add('fn.y',a[1]*w);add('ff.x',q[0]*dx*w);add('ff.y',q[1]*w)}
export const gaits={
 stride:tramp({stride:196,lift:22,bob:7,sway:4,lean:8,roll:3,arms:24}),
 brisk:tramp({stride:180,lift:27,bob:8,sway:3,lean:12,roll:3,arms:32,hop:7}),
 lope:tramp({stride:196,lift:26,bob:8,sway:3,lean:11,roll:3,arms:18,hop:7}),
 stomp:tramp({stride:204,lift:26,bob:10,sway:9,lean:6,roll:6,arms:14}),
 waddle:tramp({stride:146,lift:19,bob:6,sway:12,lean:4,roll:9,arms:18}),
 prowl:tramp({stride:214,lift:17,bob:4,sway:3,lean:19,roll:2,arms:30}),
 bound,skate:skate({stride:300}),glide:glide({stride:250,height:6}),
 fly:fly({stride:260}),swim:swim({stride:292}),pulse:swim({stride:230}),
 strut:pace({stride:180,hold:.86,lift:17,bob:6,sway:6,lean:7,roll:3.4,arms:9}),
 // Long robes, unhurried feet.
 tread:pace({stride:204,lift:15,bob:5,sway:5,lean:9,roll:2.6,arms:10})
}

// A low run with the bow held clear of the knees.
const prowl=gaits.prowl;gaits.archer=(add,d,w,c,p)=>{prowl((k,v)=>k==='gear.r'||add(k,v),d,w,c,p);add('bow.r',(9*sin(d/214*tau*2-.6)-14)*w)}

// ---- Striking ----------------------------------------------------------------
const feet={'fn.x':[0,0,.2,-5,.31,20,.38,17,.68,14,.78,-8,1,0],'fn.y':[0,0,.2,0,.29,15,.37,0,.68,0,.76,10,.84,0,1,0],'ff.x':[0,0,.24,-7,.39,-32,.6,-22,.82,0,1,0],'ff.y':[0,0,.25,0,.33,13,.41,0,.58,0,.68,13,.78,0,1,0]}
const lunge={along:[0,0,.12,-.05,.25,-.11,.36,.84,.42,.98,.52,.94,.82,.06,1,0],y:[0,0,.22,0,.3,15,.385,0,.53,0,.67,13,.82,0,1,0]}
export const strikes={
 // Overhead, off the back foot: the shaft leads, the shoulders finish.
 swing:clip(1.04,{...lunge,...feet,'torso.r':[0,0,.22,-15,.29,-14,.39,20,.5,16,.8,-3,1.04,0],bend:[0,0,.24,-15,.39,20,.52,14,.82,-3,1.04,0],'torso.y':[0,0,.2,-4,.3,-7,.39,11,.55,7,.8,1,1.04,0],'torso.sy':[0,1,.12,.95,.28,1.07,.39,.94,.6,1,1.04,1],
  'arm.r':[0,0,.09,16,.25,-138,.31,-142,.385,-30,.5,-22,.74,-8,1.04,0],'arm.s':[0,1,.28,1.12,.38,1.36,.52,1.3,.78,1,1.04,1],'gear.r':[0,0,.09,-10,.24,78,.31,92,.385,136,.5,146,.74,60,1.04,0],aim:[0,0,.3,0,.38,.8,.52,.7,.8,0,1.04,0],
  'off.r':[0,0,.24,-34,.39,40,.6,24,1.04,0],'head.r':[0,0,.24,8,.39,-13,.55,-8,1.04,0],'head.yaw':[0,0,.2,.7,.5,.8,1.04,0],'tail.curl':[0,0,.26,-26,.42,34,.7,10,1.04,0],wind:[0,0,.3,1.7,.7,.8,1.04,0]},{idle:.15,events:[[.04,'wind'],[.29,'swing'],[.38,'hit']],trail:['gear',.29,.47]}),
 // From down behind to up ahead, letting the weight of it turn the body.
 upper:clip(1.06,{...lunge,...feet,'torso.r':[0,0,.24,13,.3,12,.4,-15,.55,-11,.82,2,1.06,0],bend:[0,0,.25,14,.4,-17,.6,-9,.85,2,1.06,0],'torso.y':[0,0,.24,14,.3,13,.4,-6,.6,-2,1.06,0],'torso.sy':[0,1,.24,.9,.4,1.08,.6,1.02,1.06,1],
  'arm.r':[0,0,.24,64,.3,66,.4,-100,.52,-112,.78,-20,1.06,0],'arm.s':[0,1,.3,1.05,.4,1.4,.56,1.24,.8,1,1.06,1],'gear.r':[0,0,.24,52,.3,58,.4,96,.52,74,.78,26,1.06,0],aim:[0,0,.3,0,.4,.6,.55,.5,.8,0,1.06,0],
  'off.r':[0,0,.26,30,.4,-24,.6,-10,1.06,0],'head.r':[0,0,.26,-9,.4,9,.6,5,1.06,0],'head.yaw':[0,0,.24,.8,.6,.7,1.06,0],'tail.curl':[0,0,.28,32,.44,-36,1.06,0],wind:[0,0,.36,1.8,1.06,0]},{idle:.15,events:[[.05,'wind'],[.3,'swing'],[.39,'hit']],trail:['gear',.3,.5]}),
 thrust:clip(1,{...lunge,...feet,'torso.r':[0,0,.22,-9,.3,-10,.38,17,.52,13,.8,-2,1,0],bend:[0,0,.24,-10,.38,16,.55,10,1,0],'torso.y':[0,0,.22,10,.3,9,.38,6,.6,3,1,0],'torso.sy':[0,1,.22,.94,.34,1.03,.4,.97,1,1],
  'arm.r':[0,0,.2,42,.29,46,.37,-52,.5,-50,.74,-14,1,0],'arm.s':[0,1,.27,.86,.37,1.62,.5,1.52,.74,1,1,1],'gear.r':[0,0,.2,42,.29,40,.37,138,.5,136,.74,52,1,0],aim:[0,0,.2,0,.33,1,.54,1,.8,0,1,0],
  'off.r':[0,0,.24,-20,.38,48,.6,26,1,0],'head.r':[0,0,.24,6,.38,-11,.6,-5,1,0],'head.yaw':[0,0,.2,.8,.6,.8,1,0],'tail.curl':[0,0,.26,-20,.42,30,1,0],wind:[0,0,.34,1.8,1,0]},{idle:.15,events:[[.04,'wind'],[.28,'swing'],[.37,'hit']],trail:['gear',.29,.4]}),
 // Two rakes, the second on the backswing.
 rake:clip(1.08,{...feet,along:[0,0,.14,-.08,.22,-.1,.31,.86,.4,.95,.5,.86,.56,.97,.66,.9,.88,.04,1.08,0],y:[0,0,.2,0,.27,18,.34,0,.62,0,.76,9,.88,0,1.08,0],
  'torso.r':[0,0,.2,-13,.32,19,.42,14,.52,8,.6,-9,.7,-4,1.08,0],bend:[0,0,.2,-14,.32,20,.46,10,.6,-10,.8,0,1.08,0],'torso.y':[0,0,.2,8,.32,9,.5,7,.6,-2,1.08,0],'arm.r':[0,0,.2,-124,.24,-128,.33,10,.43,26,.5,30,.59,-96,.68,-92,.9,-6,1.08,0],'arm.s':[0,1,.24,1.1,.33,1.42,.45,1.2,.58,1.46,.72,1.1,1.08,1],
  'gear.r':[0,0,.22,60,.33,-16,.45,-24,.59,70,.7,58,1.08,0],'off.r':[0,0,.22,40,.34,-20,.58,46,1.08,0],'head.r':[0,0,.24,8,.34,-13,.6,6,1.08,0],'head.yaw':[0,0,.2,.9,.7,.8,1.08,0],'tail.curl':[0,0,.22,-34,.36,30,.6,-26,1.08,0],wind:[0,0,.3,2,1.08,0]},{idle:.1,events:[[.04,'wind'],[.24,'swing'],[.32,'hit'],[.58,'graze']],trail:['gear',.24,.64]}),
 punch:clip(1.02,{...lunge,...feet,'torso.r':[0,0,.22,-14,.28,-13,.38,20,.5,15,.8,-3,1.02,0],bend:[0,0,.24,-14,.39,20,.52,13,.82,-3,1.02,0],'torso.y':[0,0,.2,9,.32,-3,.4,8,.55,5,1.02,0],'torso.sy':[0,1,.2,.94,.33,1.05,.4,.95,.6,1,1.02,1],
  'arm.r':[0,0,.14,26,.26,56,.37,-54,.5,-50,.74,-12,1.02,0],'arm.s':[0,1,.26,.82,.37,1.72,.49,1.6,.74,1,1.02,1],'gear.r':[0,0,.26,-24,.37,46,.5,44,.76,8,1.02,0],'gear.s':[0,1,.26,.95,.37,1.22,.5,1.16,.76,1,1.02,1],aim:[0,0,.22,0,.36,1,.5,.9,.8,0,1.02,0],
  'off.r':[0,0,.24,-38,.38,38,.55,24,1.02,0],'head.r':[0,0,.24,9,.38,-13,.55,-8,1.02,0],'head.yaw':[0,0,.2,.7,.5,.8,1.02,0],'tail.curl':[0,0,.26,-24,.42,30,1.02,0],wind:[0,0,.3,1.6,1.02,0]},{idle:.15,events:[[.04,'wind'],[.27,'swing'],[.372,'hit']],trail:['gear',.29,.46]}),
 // Sinks behind it, then puts everything through it.
 bash:clip(1.24,{along:[0,0,.18,-.09,.38,-.14,.51,.74,.56,.86,.72,.82,1,.05,1.24,0],y:[0,0,.36,0,.45,14,.53,0,.72,0,.86,9,1,0,1.24,0],'ff.y':[0,0,.4,0,.49,12,.56,0,.74,0,.84,12,.94,0,1.24,0],'torso.y':[0,0,.22,15,.38,17,.48,-2,.55,14,.74,8,1.24,0],'torso.r':[0,0,.22,-11,.38,-13,.51,18,.6,14,.78,10,1.05,-3,1.24,0],bend:[0,0,.22,-9,.38,-12,.53,18,.72,10,1.05,-3,1.24,0],'torso.sy':[0,1,.38,.93,.49,1.05,.55,.93,.74,1,1.24,1],
  'arm.r':[0,0,.22,14,.38,20,.51,-48,.72,-42,1,-4,1.24,0],'arm.s':[0,1,.38,.82,.51,1.5,.72,1.4,1,1,1.24,1],'gear.r':[0,0,.22,-4,.38,-6,.51,34,.72,32,1,2,1.24,0],'gear.s':[0,1,.38,.96,.52,1.26,.72,1.2,1,1,1.24,1],aim:[0,0,.38,0,.52,.35,.74,.3,1.05,0,1.24,0],'off.r':[0,0,.3,-26,.52,40,.76,24,1.24,0],
  'head.r':[0,0,.28,8,.52,-12,.76,-6,1.24,0],'head.y':[0,0,.28,7,.55,2,1.24,0],'head.yaw':[0,0,.28,.6,.76,.8,1.24,0],'fn.x':[0,0,.38,-4,.47,26,.53,24,.84,20,.98,-4,1.24,0],'fn.y':[0,0,.38,0,.45,17,.525,0,.84,0,.92,11,1,0,1.24,0],'ff.x':[0,0,.38,-7,.55,-32,.84,-22,1.05,0,1.24,0],'tail.curl':[0,0,.4,-22,.58,30,1.24,0],wind:[0,0,.5,1.6,1.24,0]},{idle:.15,events:[[.06,'wind'],[.4,'swing'],[.525,'hit']]}),
 // Braces, levels it, and rides the kick back.
 shoot:clip(1.12,{along:[0,0,.3,.04,.405,.05,.46,-.16,.7,-.08,1.12,0],'torso.r':[0,0,.16,6,.34,5,.4,5,.47,-17,.66,-5,1.12,0],bend:[0,0,.3,5,.4,5,.48,-20,.7,-3,1.12,0],'torso.y':[0,0,.16,11,.36,10,.48,14,.7,5,1.12,0],'torso.sy':[0,1,.18,.93,.4,.95,.48,.9,.66,1.03,1.12,1],
  'arm.r':[0,0,.12,14,.3,-42,.4,-42,.47,-74,.7,-40,1.12,0],'arm.s':[0,1,.3,1.16,.4,1.16,.47,.9,.72,1.1,1.12,1],'gear.r':[0,0,.12,-10,.3,132,.4,130,.47,92,.7,90,1.12,0],'gear.s':[0,1,.3,1.1,.36,1.06,.405,1.2,.47,1,1.12,1],aim:[0,0,.12,0,.3,1,.7,.9,1,0,1.12,0],
  'off.r':[0,0,.3,-46,.4,-48,.5,20,1.12,0],'head.r':[0,0,.3,4,.47,-12,.7,2,1.12,0],'head.yaw':[0,0,.25,.9,.8,.9,1.12,0],'fn.x':[0,0,.2,15,.8,15,1,0,1.12,0],'fn.y':[0,0,.1,9,.2,0,.8,0,.9,7,1,0,1.12,0],'ff.x':[0,0,.24,-17,.46,-22,.8,-18,1.12,0],'hat.curl':[0,0,.48,36,1.12,0],'tail.curl':[0,0,.3,-16,.5,36,1.12,0],wind:[0,0,.45,1.8,1.12,0]},{idle:.12,events:[[.08,'gather'],[.405,'cast']]}),
 // Lifts the light, winds it once, and throws the shine down the line.
 cast:clip(1.2,{y:[0,0,.16,0,.38,16,.46,13,.62,0,1.2,0],along:[0,0,.3,-.06,.44,.07,.64,.05,1.2,0],'torso.r':[0,0,.14,5,.36,-13,.46,15,.62,10,.9,-2,1.2,0],bend:[0,0,.16,6,.36,-16,.47,16,.66,8,1.2,0],'torso.y':[0,0,.15,11,.36,-7,.48,5,.66,6,1.2,0],'torso.sy':[0,1,.15,.92,.36,1.08,.47,.97,1.2,1],
  'arm.r':[0,0,.14,12,.36,-118,.45,-52,.62,-50,.88,-12,1.2,0],'arm.s':[0,1,.36,1.2,.45,1.34,.62,1.26,.9,1,1.2,1],'gear.r':[0,0,.14,-14,.28,30,.36,88,.45,112,.62,104,.88,24,1.2,0],aim:[0,0,.3,0,.45,.9,.66,.8,.9,0,1.2,0],
  'off.r':[0,0,.14,-10,.36,82,.5,26,.8,12,1.2,0],'head.r':[0,0,.36,9,.48,-8,1.2,0],'head.pitch':[0,0,.3,-.7,.5,0,1.2,0],'head.yaw':[0,0,.3,.7,.8,.8,1.2,0],'fn.x':[0,0,.3,0,.46,17,.8,14,1,0,1.2,0],'fn.y':[0,0,.26,0,.38,14,.47,0,.8,0,.9,7,1,0,1.2,0],'ff.x':[0,0,.46,-16,.8,-12,1.2,0],'ff.y':[0,0,.2,0,.36,8,.47,0,1.2,0],
  'wingL.r':[0,0,.36,40,.47,-34,.8,0,1.2,0],'wingR.r':[0,0,.36,-40,.47,34,.8,0,1.2,0],'tail.curl':[0,0,.34,-26,.5,15,.85,-7,1.2,0],wind:[0,0,.4,2,1.2,0]},{idle:.2,events:[[.06,'gather'],[.44,'cast']]}),
 // Everything behind the head, one hop, gone. A new one turns up afterwards.
 hurl:clip(1.24,{y:[0,0,.2,0,.32,20,.43,0,1.24,0],along:[0,0,.28,-.1,.42,.12,.6,.08,1.24,0],'torso.r':[0,0,.16,8,.3,-19,.43,22,.58,15,.86,-2,1.24,0],bend:[0,0,.16,8,.3,-20,.43,22,.6,12,1.24,0],'torso.y':[0,0,.16,13,.3,-6,.44,10,.62,6,1.24,0],'torso.sy':[0,1,.16,.9,.3,1.09,.44,.95,1.24,1],
  'arm.r':[0,0,.14,34,.3,-176,.34,-176,.42,-58,.52,-8,.8,-4,1.24,0],'arm.s':[0,1,.3,1.16,.42,1.5,.56,1.15,1.24,1],'gear.r':[0,0,.3,120,.42,70,.5,20,.8,0,1.24,0],'gear.v':[0,1,.418,1,.419,0,.84,0,.841,1,1.24,1],'gear.s':[0,1,.8,.15,.96,1.18,1.08,.96,1.24,1],
  'off.r':[0,0,.3,-52,.44,46,.64,20,1.24,0],'head.r':[0,0,.3,10,.44,-13,1.24,0],'head.yaw':[0,0,.3,.8,.8,.8,1.24,0],'fn.x':[0,0,.2,0,.34,24,.43,20,.8,15,.96,0,1.24,0],'fn.y':[0,0,.2,0,.31,20,.42,0,.8,0,.88,8,.97,0,1.24,0],'ff.x':[0,0,.3,-10,.46,-26,.8,-16,1.24,0],'tail.curl':[0,0,.3,-30,.46,17,.8,-8,1.24,0],wind:[0,0,.36,1.8,1.24,0]},{idle:.15,events:[[.05,'gather'],[.32,'swing'],[.419,'cast']],trail:['gear',.3,.41]}),
 // Quick circles overhead, then an open hand.
 whip:clip(1.24,{'arm.r':[0,0,.12,-60,.2,-124,.42,-124,.5,-62,.66,-44,1,-6,1.24,0],'arm.s':[0,1,.2,1.12,.5,1.4,.7,1.1,1.24,1],'gear.r':[0,0,.14,120,.42,830,.5,866,.7,880,1.05,728,1.24,720],'torso.r':[0,0,.2,-7,.42,-12,.52,18,.7,9,1.24,0],bend:[0,0,.3,-9,.42,-13,.53,18,1.24,0],'torso.y':[0,0,.16,8,.42,5,.54,9,1.24,0],along:[0,0,.42,-.06,.52,.08,1.24,0],
  'off.r':[0,0,.3,36,.42,50,.53,-30,1.24,0],'head.r':[0,0,.42,7,.54,-9,1.24,0],'head.yaw':[0,0,.3,.9,.9,.8,1.24,0],'fn.x':[0,0,.3,8,.5,18,.8,14,1.02,0,1.24,0],'fn.y':[0,0,.4,0,.46,9,.52,0,1.24,0],'ff.x':[0,0,.4,-9,.54,-20,1.02,0,1.24,0],'tail.curl':[0,0,.4,-24,.55,16,.9,-7,1.24,0],wind:[0,0,.4,1.6,1.24,0]},{idle:.15,events:[[.05,'wind'],[.48,'cast']],trail:['gear',.16,.5]}),

 // Bloom crew have no arms: the whole body is the gesture.
 lash:clip(1.12,{along:[0,0,.2,-.16,.28,-.18,.4,.76,.46,.9,.56,.84,.86,.05,1.12,0],y:[0,0,.26,26,.4,2,.54,6,.8,8,1.12,0],spin:[0,0,.12,-.05,.37,1,1.12,1],bell:[0,0,.24,.95,.4,-.75,.6,.3,.84,-.1,1.12,0],'torso.r':[0,0,.24,-20,.4,18,.6,8,.9,-3,1.12,0],bend:[0,0,.25,-14,.41,18,.7,-3,1.12,0],'torso.sy':[0,1,.24,1.1,.41,.92,.6,1.04,1.12,1],
  'gear.r':[0,0,.24,-46,.4,58,.58,40,.9,0,1.12,0],'gear.x':[0,0,.24,-20,.4,38,.58,28,.9,0,1.12,0],'gear.y':[0,0,.24,-24,.41,10,.9,0,1.12,0],'gear.s':[0,1,.4,1.24,.6,1.14,.9,1,1.12,1],'crest.r':[0,0,.26,-14,.44,18,1.12,0],'tendrils.curl':[0,0,.25,60,.42,-62,.7,14,1.12,0],'finL.curl':[0,0,.25,50,.42,-50,1.12,0],'finR.curl':[0,0,.25,-50,.42,50,1.12,0],wind:[0,0,.4,3,1.12,0]},{idle:.8,events:[[.05,'gather'],[.3,'swing'],[.41,'hit']],trail:['gear',.28,.5]}),
 // Rears, opens wide, and drops the whole cap on them.
 bite:clip(1.16,{along:[0,0,.24,-.1,.32,-.08,.42,.8,.48,.92,.62,.88,.9,.06,1.16,0],y:[0,0,.3,58,.35,60,.43,2,.55,-4,.66,6,.9,8,1.16,0],bell:[0,0,.16,.8,.34,-1.15,.43,1.25,.58,1.05,.7,-.4,.9,.15,1.16,0],'torso.r':[0,0,.3,-26,.43,27,.6,20,.9,-3,1.16,0],bend:[0,0,.3,-16,.43,20,.7,2,1.16,0],'torso.sy':[0,1,.3,1.14,.43,.84,.6,.94,.74,1.07,1.16,1],'torso.sx':[0,1,.3,.94,.43,1.14,.6,1.06,1.16,1],
  'gear.r':[0,0,.3,-40,.43,46,.7,10,1.16,0],'gear.x':[0,0,.3,-10,.43,30,.7,14,1.16,0],'gear.y':[0,0,.3,-20,.44,14,1.16,0],'cap.r':[0,0,.32,-14,.43,12,.6,8,1.16,0],'crest.r':[0,0,.32,-12,.46,16,1.16,0],'tendrils.curl':[0,0,.3,46,.46,-46,1.16,0],'finL.curl':[0,0,.3,-46,.44,30,1.16,0],'finR.curl':[0,0,.3,46,.44,-30,1.16,0],wind:[0,0,.4,2,1.16,0]},{idle:.7,events:[[.05,'gather'],[.42,'hit']]}),
 spit:vary(vesper.clips.attack,{add:{'gear.r':[0,0,.3,-32,.45,30,.8,0,1,0],'gear.x':[0,0,.3,-10,.45,16,1,0],'gear.y':[0,0,.3,-16,.45,8,1,0],'cap.r':[0,0,.32,-10,.45,10,1,0],'crest.r':[0,0,.32,-10,.47,14,1,0]}}),
 gleam:clip(1.16,{y:[0,0,.32,34,.44,44,.6,14,1.16,0],bell:[0,0,.2,.9,.36,1.1,.45,-.7,.66,.3,1.16,0],spin:[0,0,.06,-.02,.44,1,1.16,1],'torso.r':[0,0,.3,-8,.46,12,.7,3,1.16,0],'torso.sy':[0,1,.34,1.12,.46,.9,.7,1.03,1.16,1],along:[0,0,.34,-.1,.46,.08,1.16,0],
  'gear.y':[0,0,.32,-44,.45,-34,.8,-4,1.16,0],'gear.x':[0,0,.32,-24,.45,22,.8,4,1.16,0],'gear.r':[0,0,.32,-40,.45,44,.8,4,1.16,0],'gear.s':[0,1,.32,1.16,.45,1.36,.8,1,1.16,1],'crest.r':[0,0,.46,12,1.16,0],'tendrils.curl':[0,0,.36,50,.48,-44,1.16,0],'finL.curl':[0,0,.36,-50,.48,40,1.16,0],'finR.curl':[0,0,.36,50,.48,-40,1.16,0],wind:[0,0,.4,2.6,1.16,0]},{idle:.8,events:[[.05,'gather'],[.44,'cast']]}),

 // Leaders spend longer on it.
 gust:clip(1.3,{along:[0,0,.26,-.16,.36,-.18,.49,.72,.56,.86,.7,.78,1,.04,1.3,0],y:[0,0,.34,46,.49,10,.7,8,1.3,0],'wingL.r':[0,0,.32,58,.38,60,.49,-52,.64,-40,1,6,1.3,0],'wingR.r':[0,0,.32,-58,.38,-60,.49,52,.64,40,1,-6,1.3,0],'wingL.s':[0,1,.36,1.22,.5,1.34,.7,1.1,1.3,1],'wingR.s':[0,1,.36,1.22,.5,1.34,.7,1.1,1.3,1],'torso.r':[0,0,.34,-19,.5,20,.7,10,1.3,0],bend:[0,0,.34,-14,.5,16,1.3,0],'torso.sy':[0,1,.34,1.08,.5,.93,.8,1,1.3,1],'head.r':[0,0,.34,9,.5,-12,1.3,0],'hem.curl':[0,0,.36,36,.54,-40,.9,8,1.3,0],wind:[0,0,.45,3,1.3,0]},{idle:.4,events:[[.05,'gather'],[.38,'swing'],[.49,'hit']]}),
 envelop:clip(1.3,{along:[0,0,.28,-.12,.46,.74,.54,.88,.7,.8,1,.04,1.3,0],y:[0,0,.32,30,.47,6,1.3,0],spin:[0,0,.14,-.04,.44,1,1.3,1],'finL.curl':[0,0,.3,-46,.48,54,.8,-10,1.3,0],'finR.curl':[0,0,.3,46,.48,-54,.8,10,1.3,0],'arm.r':[0,0,.3,-44,.48,40,1.3,0],'off.r':[0,0,.3,44,.48,-40,1.3,0],'torso.r':[0,0,.3,-15,.48,17,.8,3,1.3,0],bend:[0,0,.3,-12,.48,14,1.3,0],'torso.sy':[0,1,.3,1.07,.48,.93,1.3,1],'hem.curl':[0,0,.32,30,.5,-40,1.3,0],wind:[0,0,.4,3,1.3,0]},{idle:.5,events:[[.05,'gather'],[.34,'swing'],[.47,'hit']]})
}
// The heaviest shields go up over the head and come down edge first.
strikes.pound=vary(strikes.bash,{add:{y:[0,0,.2,0,.4,26,.46,28,.53,0,.72,0,.86,9,1,0,1.24,0],'torso.r':[0,0,.2,6,.4,-17,.45,-16,.53,22,.62,17,.8,10,1.05,-3,1.24,0],bend:[0,0,.2,7,.4,-19,.53,21,.72,11,1.05,-3,1.24,0],'torso.y':[0,0,.18,15,.4,-7,.54,20,.74,10,1,-2,1.24,0],'torso.sy':[0,1,.18,.9,.42,1.09,.54,.88,.74,1.01,1.24,1],
 'arm.r':[0,0,.18,18,.38,-150,.45,-152,.53,-16,.72,-12,1,-3,1.24,0],'arm.s':[0,1,.38,1.24,.53,1.46,.72,1.36,1,1,1.24,1],'gear.r':[0,0,.18,-8,.38,64,.45,70,.53,20,.72,18,1,2,1.24,0],'off.r':[0,0,.38,104,.53,-24,.76,-12,1.24,0],'head.r':[0,0,.4,9,.54,-13,.76,-6,1.24,0],'head.pitch':[0,0,.38,-.8,.55,.7,.8,.3,1.24,0],'tail.curl':[0,0,.4,-30,.58,18,1.24,0]}})
strikes.decree=vary(strikes.cast,{time:1.16,amp:.92,idle:.3})
strikes.rout=vary(strikes.upper,{time:1.12})
// The same two cuts with an edge in the hand instead of claws on it.
strikes.slash=vary(strikes.rake,{add:{'gear.r':[0,0,.12,-8,.23,46,.33,76,.44,92,.52,84,.6,62,.72,46,.94,8,1.08,0]}})
