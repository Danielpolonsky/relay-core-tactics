// Last Ferry battle choreography.
// The engine has already resolved an order, and the board already shows the
// result, before anything here runs. This module decides when the eye is told:
// it keeps the previous health, shield and status marks up until contact.
// Nothing here is read by the engine, the AI, saves or replays. Every effect is
// time-boxed, and reset() returns the board to its true, resolved state.
const NS='http://www.w3.org/2000/svg'
const STRIKE='cubic-bezier(.2,0,0,1)',SETTLE='cubic-bezier(.2,.8,.2,1)',EXIT='cubic-bezier(.4,0,1,1)',FLIGHT='cubic-bezier(.4,.1,.8,.8)'
const INK='#17313a',CREAM='#fff2ce',JADE='#2f9c8f',BRICK='#a7432b',AMBER='#ffc970',ICE='#dcf8fb',PLUM='#8a4e86',MOSS='#5f7d3d',SHIELD='#235675'
// Motion direction, in milliseconds at the player's pace.
export const TIME=Object.freeze({card:220,lean:60,step:180,settle:140,wind:100,strike:60,holdPose:70,recover:200,deploy:380,ko:520,shieldBreak:180,freeze:240,royal:560,royalEnd:900,intent:200,answer:320,spread:90})
// One flat pour of the palette's ink, whatever the figure's own colours are.
const INKED='contrast(0) sepia(1) saturate(2.6) hue-rotate(155deg) brightness(.36)'
const MELEE_REACH=25
const RANGED=new Set(['shot','fan','blast','rain','beam','arc','chain','bounce'])
const ROPE=new Set(['pull','snatch'])
const TOGETHER=new Set(['swap','portal'])

const board=()=>document.getElementById('board')
export const enabled=()=>document.body.classList.contains('ferry-ui')
export const still=()=>document.body.classList.contains('reduced-motion')||matchMedia('(prefers-reduced-motion: reduce)').matches
const make=(tag,attrs={},html='')=>{const e=document.createElementNS(NS,tag);for(const k in attrs)e.setAttribute(k,attrs[k]);if(html)e.innerHTML=html;return e}

const css=`@layer ferryField{
body.ferry-ui #app :is(#board,#board-top) :is(#cx-water,#cx-ink),body.ferry-ui #app :is(#board,#board-top) :is(#cx-water,#cx-ink) *{pointer-events:none!important}
body.ferry-ui #app :is(#board,#board-top) .cx-held{opacity:0}
body.ferry-ui #app :is(#board,#board-top) .cx-gone .ff-number{fill:#fff7e6;stroke:none;font:700 18px/1 FerryField,sans-serif;letter-spacing:-.4px}
body.ferry-ui #app :is(#board,#board-top) .cx-gone .ff-number.ff-shield{font-size:14px}
body.ferry-ui #app :is(#board,#board-top) .cx-gone .ff-number.ff-wide{font-size:16px}
body.ferry-ui #app :is(#board,#board-top) .cx-num{font:700 25px/1 FerryField,sans-serif!important;letter-spacing:-.5px;fill:#fff2ce;stroke:#7d2a1e;stroke-width:6px;stroke-linejoin:round;paint-order:stroke;pointer-events:none}
body.ferry-ui #app :is(#board,#board-top) .cx-num.heal{stroke:#1d5a4b}
body.ferry-ui #app :is(#board,#board-top) .cx-num.shield{stroke:#1d4964}
body.ferry-ui #app :is(#board,#board-top) .cx-num.blocked{font-size:18px!important;letter-spacing:0;stroke:#1d4964;stroke-width:5.5px}
body.ferry-ui #app :is(#board,#board-top) #ff-readings>.cx-quiet>.ff-stamps:not(.cx-held){opacity:.2}
@media (prefers-reduced-motion:no-preference){body.ferry-ui:not(.reduced-motion) #app :is(#board,#board-top) #ff-readings>[data-actor]>.ff-stamps:not(.cx-held){transition:opacity .12s ease-out}}
body.ferry-ui #app #board #tokens .unit.frozen[data-cx-cold=soon] .ff-token .unit-art{filter:none!important}
body.ferry-ui #app #board #tokens .unit.frozen[data-cx-cold=soon]:not(.selected,.targetable,.ff-chosen) .ff-ring{stroke:none}
body.ferry-ui #app #board #tokens .unit[data-cx-cold=still] .ff-token .unit-art{filter:saturate(.45) hue-rotate(180deg) brightness(1.34)!important}
body.ferry-ui #app #board #tiles .hex-wrap.ff-ice[data-cx-cold=soon] .ff-cell{fill:revert-layer;fill-opacity:revert-layer}
body.ferry-ui #app #board #tiles .hex-wrap[data-cx-cold=still] .ff-cell{fill:#bdf6ff;fill-opacity:.8}
}`
if(globalThis.document?.head&&!document.getElementById('ferry-combat-css')){
 const style=document.createElement('style');style.id='ferry-combat-css';style.textContent=css;document.head.append(style)
}

// ---- What the board looked like a moment ago -------------------------------
// render() replaces marks before the choreography starts, in the same task. The
// observer hands back those exact removed nodes, so no mark is drawn twice.
const watcher=globalThis.MutationObserver&&globalThis.document?new MutationObserver(()=>{}):null
let watched=null
export function watch(){
 if(!watcher)return
 // With the living crew on, health marks and numbers sit on a sheet of their own.
 const sheets=[board(),document.getElementById('board-top')].filter(Boolean)
 if(!sheets.length||watched&&sheets.length===watched.length&&sheets.every((b,i)=>b===watched[i]))return
 watcher.disconnect();for(const b of sheets)watcher.observe(b,{childList:true,subtree:true});watched=sheets
}
function lastLook(){
 const marks=new Map(),bodies=new Map()
 for(const {target,removedNodes} of watcher?.takeRecords()||[]){
  if(!removedNodes.length)continue
  if(target.classList?.contains('ff-stamps')&&!target.classList.contains('cx-held')){
   const id=target.parentNode?.dataset?.actor
   if(id&&!marks.has(id))marks.set(id,[...removedNodes])
  }else if(target.id==='ff-readings'){
   for(const n of removedNodes){const ink=n.querySelector?.('.ff-stamps:not(.cx-held)');if(n.dataset?.actor&&!n.isConnected&&ink&&!marks.has(n.dataset.actor))marks.set(n.dataset.actor,[...ink.childNodes])}
  }else if(target.id==='tokens'||target.id==='building-tokens'){
   for(const n of removedNodes)if(n.id&&!n.isConnected&&!bodies.has(n.id))bodies.set(n.id,n)
  }
 }
 return {marks,bodies}
}
watch()

// ---- One cancellable run at a time -----------------------------------------
let run=null,crew=null,plate=null,pens=null
// The living crew (ferry/crew/live.js) perform for themselves when they are on.
// Anyone they cannot play keeps the drawn figure and the poses in this file.
const live=id=>!!crew?.has(id)
const told=new WeakSet()
// While a blow lands, crew with no part in it lower their marks, so a floating
// "−3" beside a neighbour's 6 never reads as −36. Both generals keep theirs.
const NUMBER_LIFE=900
let epoch=0,hushTimer=0
const hitNumbers=new Set()
// Everyone an order touches: who struck, who was struck, whose marks it changes.
// Null when nobody loses anything, because then there is no hit to make room for.
export function involved(events,...also){
 if(!events.some(e=>e.type==='damage'&&e.amount))return null
 const ids=new Set(also.filter(Boolean))
 for(const e of events)if(['damage','heal','ko','buildingDestroyed','shieldBroken','shieldRemoved','shatter'].includes(e.type)||MARKS[e.type])for(const id of [e.unitId,e.sourceId])if(id)ids.add(id)
 return ids
}
function hush(ids){
 for(const h of document.querySelectorAll('#ff-readings>[data-actor]'))
  h.classList.toggle('cx-quiet',!h.classList.contains('ff-general')&&!ids.has(h.dataset.actor.replace(/^(unit|building)-/,'')))
}
// Restoring the labels and removing the numbers must share a frame. The
// animation clock and a wall timer can finish in either order on a slow phone.
function unhush(keepNumbers=false){
 if(!keepNumbers)for(const n of hitNumbers)n.remove()
 hitNumbers.clear()
 clearTimeout(hushTimer);hushTimer=0
 if(globalThis.document)for(const h of document.querySelectorAll('#ff-readings>.cx-quiet'))h.classList.remove('cx-quiet')
}
export const tells=events=>told.has(events)
export function reset(keepNumbers=false){
 const r=run;run=null;epoch++;unhush(keepNumbers)
 if(!keepNumbers)unpin()
 if(r){
  for(const cue of r.cues)cue.cancel()
  for(const a of r.anims)a.cancel()
  for(const n of r.nodes)n.remove()
  for(const fn of r.undo)fn(keepNumbers)
 }
 crew?.calm(!keepNumbers)
 if(!keepNumbers)document.querySelectorAll('#effects .cx-num').forEach(n=>n.remove())
}
// Every part of an order waits, held on its opening pose, until that frame has
// been painted. Then all of it starts on one timestamp. Left alone, a browser
// may start transforms a few frames after opacity and pull a blow off its beat.
function gate(r){
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
  if(run!==r)return
  const now=document.timeline.currentTime
  for(const a of r.waiting)a.startTime=now
  r.waiting=null
 }))
}
const enlist=a=>{if(run.waiting){a.pause();run.waiting.push(a)}return a}
// Cues run on the animation clock. A slow first frame then delays the number,
// the badge and the blow together instead of pulling them apart.
function at(ms,fn){
 const r=run,cue=enlist(plane('cx-water').animate([{visibility:'visible'},{visibility:'visible'}],{duration:Math.max(0,ms)}))
 r.cues.add(cue);cue.finished.then(()=>{r.cues.delete(cue);if(run===r)fn()},()=>{})
}
function animate(el,frames,options){
 if(!el)return
 const r=run,a=enlist(el.animate(frames,{...options,delay:Math.max(0,options.delay||0)}))
 r.anims.add(a);const drop=()=>r.anims.delete(a);a.finished.then(drop,drop)
 return a
}
function plane(id){
 const b=board(),g=document.getElementById(id)||make('g',{id,'aria-hidden':'true','pointer-events':'none'})
 if(id==='cx-water'){if(!g.isConnected)b.querySelector('#route').after(g);return g}
 // Numbers and status marks stay legible: ink goes over the crew, under them.
 const labels=document.getElementById('ff-readings')
 if(labels){if(labels.previousSibling!==g)labels.before(g)}else if(!g.isConnected)b.querySelector('#tokens').after(g)
 return g
}
// A drawn mark: placed once, animated inside its place, removed on time.
function mark(where,p,html,frames,delay,duration,{turn=0,easing=SETTLE}={}){
 const outer=make('g',{transform:`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${turn})`}),inner=make('g',{},html)
 inner.style.opacity='0';outer.append(inner);plane(where).append(outer);run.nodes.add(outer)
 const r=run;animate(inner,frames,{delay,duration,easing});at(delay+duration+30,()=>{outer.remove();r.nodes.delete(outer)})
 return inner
}
const ring=(rx,stroke,w)=>`<ellipse rx="${rx}" ry="${rx*.3}" fill="none" stroke="${stroke}" stroke-width="${w}"/>`
const foot=p=>({x:p.x,y:p.y+8})
const chest=p=>({x:p.x,y:p.y-20})
function ripple(p,delay,size=1,tone='#f7f3d2'){
 mark('cx-water',foot(p),ring(30*size,tone,2.8),[{opacity:0,transform:'scale(.35)'},{opacity:.95,transform:'scale(.95)',offset:.28},{opacity:0,transform:'scale(1.62)'}],delay,480)
 mark('cx-water',foot(p),ring(30*size,INK,1.4),[{opacity:0,transform:'scale(.3)'},{opacity:.4,transform:'scale(.92)',offset:.35},{opacity:0,transform:'scale(1.42)'}],delay+80,430)
}
// A brush line that crosses the water: drawn from the caster, lifted behind the tip.
// The line sways to one side and back, so it reads as cord, never as a beam.
function curve(a,b,sway=.12){
 const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1,side=dx<0?1:-1
 const off=(t,k)=>({x:a.x+dx*t-dy*k*side,y:a.y+dy*t+dx*k*side}),c=off(.3,-sway*1.5),d=off(.72,sway)
 const mix=(t,k)=>(1-t)**3*a[k]+3*t*(1-t)**2*c[k]+3*t*t*(1-t)*d[k]+t**3*b[k],n=v=>v.toFixed(1)
 const point=t=>({x:mix(t,'x'),y:mix(t,'y')})
 return {d:`M${n(a.x)} ${n(a.y)}C${n(c.x)} ${n(c.y)} ${n(d.x)} ${n(d.y)} ${n(b.x)} ${n(b.y)}`,point,
  angle:t=>{const p=point(Math.max(0,t-.02)),q=point(Math.min(1,t+.02));return Math.atan2(q.y-p.y,q.x-p.x)*180/Math.PI}}
}
function thread(a,b,delay,duration,color,{where='cx-ink',lift=.12,linger=200,width=4.2,easing=STRIKE}={}){
 const {d}=curve(a,b,lift),g=make('g',{fill:'none','stroke-linecap':'round'},[[INK,width+2.4,.55],[color,width,1],[CREAM,width*.28,.9]].map(([c,w,o])=>`<path pathLength="1" d="${d}" stroke="${c}" stroke-width="${w}" stroke-opacity="${o}" stroke-dasharray="1 1.2"/>`).join(''))
 g.style.opacity='0';plane(where).append(g);run.nodes.add(g)
 const total=duration+linger,cut=duration/total
 animate(g,[{opacity:1},{opacity:1,offset:cut},{opacity:.9}],{delay,duration:total})
 for(const p of g.children){p.style.strokeDashoffset='1';animate(p,[{strokeDashoffset:1,easing},{strokeDashoffset:0,offset:cut,easing:EXIT},{strokeDashoffset:-1}],{delay,duration:total})}
 at(delay+total,()=>g.remove())
}
// Who acts, and on whom. A brush stroke underlines the one who starts it; two
// paper crescents close on each target while a pennant points down at it, and
// all three let go on contact, just where the number then appears. They lie
// over the crew, so a neighbour in a crush cannot hide them, and clear of faces.
const AID='#79b58b'
function origin(p,start,tone,K=1){
 const arc='M-34 1Q0 21 34 1'
 const stroke=mark('cx-ink',{x:p.x,y:p.y+9},[[INK,8.4],[tone,5.4],[CREAM,1.5]].map(([c,w])=>`<path d="${arc}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`).join(''),
  [{opacity:0,transform:'scaleX(.12)',easing:STRIKE},{opacity:1,transform:'scaleX(1)',offset:.3},{opacity:1,transform:'scaleX(1)',offset:.72,easing:EXIT},{opacity:0,transform:'scaleX(1.12)'}],start,520*K,{easing:'linear'})
 stroke.parentNode.classList.add('cx-origin')
}
function aim(p,start,until,tone){
 const span=Math.max(150,until-start+70),land=(span-70)/span,close=Math.min(.45,170/span)
 const crescent=side=>`<path transform="scale(${side} 1)" d="M31-19Q53-1 29 17Q39 0 31-19Z" fill="${tone}" stroke="${CREAM}" stroke-width="1.8" stroke-linejoin="round"/>`
 const edge=side=>`<path transform="scale(${side} 1)" d="M31-19Q53-1 29 17Q39 0 31-19Z" fill="none" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`
 const pennant='M-11-10H11L0 8Z'
 const hug=mark('cx-ink',foot(p),edge(-1)+edge(1)+crescent(-1)+crescent(1),
  [{opacity:0,transform:'scale(1.55)',easing:STRIKE},{opacity:1,transform:'scale(1.04)',offset:close},{opacity:1,transform:'scale(1)',offset:land,easing:EXIT},{opacity:0,transform:'scale(.84)'}],start,span,{easing:'linear'})
 mark('cx-ink',{x:p.x,y:p.y-66},`<path d="${pennant}" fill="none" stroke="${INK}" stroke-width="5.4" stroke-linejoin="round"/><path d="${pennant}" fill="${tone}" stroke="${CREAM}" stroke-width="1.8" stroke-linejoin="round"/>`,
  [{opacity:0,transform:'translateY(-18px)',easing:STRIKE},{opacity:1,transform:'translateY(-3px)',offset:close},{opacity:1,transform:'none',offset:land,easing:EXIT},{opacity:0,transform:'translateY(12px)'}],start,span,{easing:'linear'})
 hug.parentNode.classList.add('cx-aim')
}
const SHOTS={
 robots:`<path d="M-9 0L0-6 12 0 0 6Z" fill="${AMBER}" stroke="${INK}" stroke-width="1.6"/><path d="M-4 0H7" stroke="${CREAM}" stroke-width="1.8"/>`,
 aliens:`<path d="M-9 0Q-3-8 8-3Q12 0 8 3Q-3 8-9 0Z" fill="${PLUM}" stroke="${INK}" stroke-width="1.6"/><path d="M-3-1Q2-4 7-1" stroke="#f0c3d9" stroke-width="1.6" fill="none"/>`,
 squirrels:`<path d="M-14 0H8" stroke="${INK}" stroke-width="4.2"/><path d="M-14 0H8" stroke="#d79a55" stroke-width="2"/><path d="M6-5L17 0 6 5Z" fill="${CREAM}" stroke="${INK}" stroke-width="1.4"/><path d="M-18-5L-10 0-18 5-14 0Z" fill="${BRICK}" stroke="${INK}" stroke-width="1"/>`,
 frost:`<path d="M-11 0L0-6 14 0 0 6Z" fill="${ICE}" stroke="#2a6b86" stroke-width="1.6"/><path d="M-6 0L10 0" stroke="#7cc4d8" stroke-width="1.5"/>`
}
const SHOT_INK={robots:JADE,aliens:PLUM,squirrels:'#d79a55',frost:'#8ed3e2'}
function shot(a,b,delay,duration,faction){
 const line=curve(a,b,.05),g=make('g',{},SHOTS[faction]||SHOTS.robots)
 g.style.opacity='0'
 thread(a,b,delay,duration,SHOT_INK[faction]||JADE,{linger:90,width:2.6,lift:.05,easing:FLIGHT})
 plane('cx-ink').append(g);run.nodes.add(g)
 animate(g,Array.from({length:9},(_,i)=>{const p=line.point(i/8);return {opacity:1,transform:`translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) rotate(${line.angle(i/8).toFixed(1)}deg)`}}),{delay,duration,easing:FLIGHT})
 at(delay+duration,()=>g.remove())
}

// ---- Acting. Only the inner pose moves; rings, labels and tap targets hold --
const poseOf=root=>root?.querySelector('.ff-pose,.building-art')
function act(root,frames,delay,duration,fill='none'){
 const pose=poseOf(root);if(!pose)return
 // A building's art carries its own placement, so it acts around its hex.
 const [x,y]=pose.classList.contains('building-art')?(pose.getAttribute('transform')||'').match(/-?[\d.]+/g)||[]:[]
 const base=x==null?'':`translate(${x}px,${y||0}px)`
 animate(pose,base?frames.map(f=>f.transform?{...f,transform:(f.transform==='none'?'':f.transform+' ')+base}:f):frames,{delay,duration,fill})
}
const toward=(a,b)=>{const x=b.x-a.x,y=b.y-a.y,n=Math.hypot(x,y)||1;return {x:x/n,y:y/n}}
const gait=root=>root?.querySelector('.ff-idle')?.dataset.gait
// Body mechanics on the same clock as damage and footsteps. Each score gives
// normalized time and effort. A negative effort draws back or follows through.
const scores={
 step:[[0,0],[.4,1],[.77,-.44],[1,0]],
 lunge:[[0,0],[.23,-.7],[.375,1],[.53,.92],[.8,-.13],[1,0]],
 shoot:[[0,0],[.22,.84],[.38,-.88],[.58,-.41],[1,0]],
 raise:[[0,0],[.13,-.45],[.35,1],[.61,.9],[1,0]],
 card:[[0,0],[.35,.82],[.68,1],[1,0]],
 guard:[[0,0],[.24,1],[.6,.86],[1,0]],
 hurt:[[0,0],[.15,-1],[.32,-.92],[.58,.28],[1,0]],
 fall:[[0,0],[.43,-.55],[1,-1]],
 rise:[[0,-1],[.22,-.9],[.58,1],[.82,-.16],[1,0]],
 dive:[[0,0],[.46,-1],[.74,.84],[1,0]]
}
function gesture(root,cue,delay,duration,side=1){
 const actor=root?.querySelector('.ff-idle')
 if(!actor)return
 const cut=actor.querySelector('[data-slot]')?.dataset.slot
 const atlas=/^\d+$/.test(cut),heavy=actor.dataset.gait==='armour'
 const step=cue==='step',lift=cue==='raise'||cue==='card'||cue==='rise',chop=cue==='lunge'
 // Only joints inside the actor move. The stamp, footprint, reflection and
 // hit target all have their own coordinate systems and must remain stable.
 for(const limb of actor.querySelectorAll('.ff-joint')){
  const part=limb.classList[1].slice(3)
  const transform=n=>{
   const turn=side*n
   switch(part){
    case 'wing':return `rotate(${(step?-28:34)*n}deg) scaleX(${1+.1*n})`
    case 'leg':return `rotate(${turn*(atlas?14:22)}deg) scaleY(${1-Math.abs(n)*(step?.24:.11)})`
    case 'head':return `rotate(${turn*(atlas?6:10)}deg) translateY(${n*(lift?-1.6:1.3)}px)`
    case 'gear':{
     const reach=lift?22:chop?47:cue==='shoot'?26:15
     return `translate(${n*(atlas?1:chop?5:-2)}px,${n*(atlas?-2:lift?-8:chop?4:-3)}px) rotate(${n*(atlas?10:reach)*(step?side:1)}deg)`
    }
    case 'staff':return `rotate(${n*(lift?-24:16)}deg) translateY(${n*(lift?-6:1)}px)`
    case 'tail':return `rotate(${-turn*(atlas?12:19)}deg) scaleY(${1+.08*n})`
    case 'ribbon':return `skewX(${-turn*19}deg) scaleY(${1+n*(lift?.18:-.13)})`
    case 'fin':return `rotate(${11*n}deg) scaleY(${1+.12*n})`
    default:return `skewX(${-turn*(atlas?12:heavy?10:18)}deg) scaleX(${1+.08*n})`
   }
  }
  animate(limb,scores[cue].map(([offset,n])=>({offset,transform:transform(n),easing:offset<.2?'ease-in-out':SETTLE})),
   {delay,duration,composite:'add',fill:cue==='fall'?'forwards':'none'})
 }
}
function strike(root,d,delay,K,reach){
 const total=TIME.wind+TIME.strike+TIME.holdPose+TIME.recover,o=n=>n/total,lean=Math.sign(d.x)||1
 const role=gait(root),heavy=role==='armour',quick=role==='scout',air=role==='wings'||role==='tide'
 const back=`translate(${-d.x*8}px,${-d.y*6+(air?-6:2)}px) rotate(${-lean*(heavy?5:9)}deg) scale(1.03,${heavy?.88:.94})`
 const out=`translate(${d.x*reach}px,${d.y*reach+(quick?-5:0)}px) rotate(${lean*(reach>0?heavy?7:quick?15:11:-5)}deg)`
 gesture(root,reach>0?'lunge':'shoot',delay,total*K,lean)
 act(root,[{transform:'none',easing:SETTLE},{transform:back,offset:o(TIME.wind),easing:STRIKE},{transform:out,offset:o(TIME.wind+TIME.strike),easing:'linear'},{transform:out,offset:o(TIME.wind+TIME.strike+TIME.holdPose),easing:SETTLE},{transform:'none'}],delay,total*K)
}
function raise(root,delay,hold,K){
 const total=hold+TIME.recover*K
 const peak={
  armour:'translateY(-2px) rotate(-6deg) scale(1.04,1.07)',
  tide:'translateY(-12px) scale(1.11,.98)',
  wings:'translateY(-15px) rotate(5deg)',
  scout:'translateY(-7px) rotate(9deg) scale(.98,1.07)',
  ice:'translateY(-7px) rotate(-7deg) scale(.98,1.07)',
  regent:'translateY(-5px) rotate(-4deg) scale(1.03,1.08)'
 }[gait(root)]||'translateY(-8px) rotate(5deg) scale(.98,1.06)'
 gesture(root,'raise',delay,total)
 act(root,[{transform:'none',easing:SETTLE},{transform:'translateY(3px) scale(1.03,.91)',offset:.16,easing:STRIKE},{transform:peak,offset:.34},{transform:peak,offset:hold/total,easing:SETTLE},{transform:'none'}],delay,total)
}
function brace(root,delay,K){
 gesture(root,'guard',delay,360*K)
 act(root,[{transform:'none',easing:STRIKE},{transform:'translateY(3px) scale(1.05,.92)',offset:.35},{transform:'translateY(3px) scale(1.05,.92)',offset:.6,easing:SETTLE},{transform:'none'}],delay,360*K)
}
// Two held frames of ink, then a 4px recoil. Nothing shakes but the figure.
function wound(root,d,delay){
 gesture(root,'hurt',delay,240,Math.sign(d.x)||1)
 const push=`translate(${(d.x*4).toFixed(1)}px,${(d.y*4).toFixed(1)}px) rotate(${(Math.sign(d.x)||1)*4}deg)`
 const dark=INKED,light='brightness(2.5) saturate(.15)'
 act(root,[{transform:push,filter:dark},{transform:push,filter:dark,offset:.17},{transform:push,filter:light,offset:.171},{transform:push,filter:light,offset:.34},{transform:push,filter:'none',offset:.341,easing:SETTLE},{transform:'none',filter:'none'}],delay,260)
}
function travel(root,holder,pts,start,K,forced){
 const steps=pts.length-1,lean=forced?0:TIME.lean*K,each=(forced?150:Math.min(TIME.step,1080/steps))*K,duration=each*steps
 const role=gait(root),air=role==='tide'||role==='wings'
 const plant=air?'translateY(1px) scale(1.06,.94)':role==='ice'?'translateY(1px)':'translateY(2px) scale(1.04,.92)'
 const frames=pts.map((p,i)=>({transform:`translate(${p.x}px,${p.y}px)`,offset:i/steps,easing:forced?SETTLE:'cubic-bezier(.45,.05,.45,.95)'}))
 root.style.transition='none';run.undo.push(()=>{root.style.transition=''});at(start+lean+duration,()=>{root.style.transition=''})
 for(const el of [root,holder])animate(el,frames,{delay:start+lean,duration,fill:'backwards'})
 if(!forced)act(root,[{transform:'none'},{transform:plant}],start,lean)
 else{
  const d=toward(pts[0],pts.at(-1))
  act(root,[{transform:'none'},{transform:`rotate(${-16*(Math.sign(d.x)||1)}deg) translateY(-4px)`,offset:.42,easing:SETTLE},{transform:'none'}],start,duration)
  gesture(root,'hurt',start,duration,Math.sign(d.x)||1)
 }
 for(let i=0;i<steps;i++){
  const side=Math.sign(pts[i+1].x-pts[i].x)||(i%2?1:-1),t=start+lean+each*i
  if(!forced){
   const foot=i%2?1:-1
   // Scouts spring, the shield leads a heavy step, snow crews skate on an
   // edge and the airborne figures bank before a downstroke.
   const apex={
    armour:`translateY(-3px) rotate(${side*8}deg) scaleY(1.04)`,
    scout:`translateY(-6px) rotate(${side*6}deg) scale(.99,1.03)`,
    ice:`translate(${foot*3}px,-3px) skewX(${-side*11}deg)`,
    wings:`translateY(-8px) rotate(${side*7}deg)`,
    tide:`translateY(-8px) skewX(${-side*12}deg) scale(1.05,.96)`,
    regent:`translateY(-5px) rotate(${side*4}deg) scaleY(1.05)`
   }[role]||`translateY(-5px) rotate(${side*6}deg)`
   act(root,[{transform:plant,easing:STRIKE},{transform:apex,offset:role==='armour'?.63:.43,easing:EXIT},{transform:plant}],t,each)
   gesture(root,'step',t,each,side*foot)
   animate(root.querySelector('.ff-contact'),[{transform:'none'},{transform:`scaleX(${air||role==='scout'?.55:.79})`,offset:.43},{transform:'none'}],{delay:t,duration:each})
  }
  ripple(pts[i+1],t+each*.86,i===steps-1?1:.72)
 }
 if(!forced)act(root,[{transform:plant,easing:SETTLE},{transform:'none'}],start+lean+duration,TIME.settle*K)
 return {end:start+lean+duration,lean,each}
}

// ---- Marks of contact --------------------------------------------------------
const halfShield=side=>`<path transform="scale(${side} 1)" d="M0-19Q9-21 17-15Q17 9 0 20Z" fill="${SHIELD}" stroke="#cdf1f6" stroke-width="1.6" stroke-linejoin="round"/>`
function plates(p,delay,split){
 for(const side of [-1,1]){
  if(split)mark('cx-ink',chest(p),halfShield(side),[{opacity:1,transform:'none'},{opacity:1,transform:`translate(${side*5}px,0) rotate(${side*5}deg)`,offset:.35},{opacity:0,transform:`translate(${side*17}px,11px) rotate(${side*24}deg)`}],delay,TIME.shieldBreak+60,{easing:EXIT})
  else mark('cx-ink',chest(p),halfShield(side),[{opacity:0,transform:`translate(${side*20}px,0)`,easing:STRIKE},{opacity:1,transform:'none',offset:.42},{opacity:1,transform:'none',offset:.72,easing:EXIT},{opacity:0,transform:'scale(.8)'}],delay,430)
 }
}
function cut(p,d,delay){
 const turn=Math.atan2(d.y,d.x)*180/Math.PI+68,c=chest(p)
 mark('cx-ink',c,`<path d="M-34 1Q0-8 34 0Q0 6-34 1Z" fill="${CREAM}" stroke="${INK}" stroke-width="1.5"/>`,[{opacity:1,transform:'scaleX(.1)',easing:STRIKE},{opacity:1,transform:'scaleX(1)',offset:.3},{opacity:0,transform:'scale(1.04,.2)'}],delay,230,{turn})
 mark('cx-ink',c,`<path d="M-24 0Q0-4 24 0Q0 3-24 0Z" fill="${BRICK}"/>`,[{opacity:1,transform:'scaleX(.1)',easing:STRIKE},{opacity:1,transform:'scaleX(1)',offset:.35},{opacity:0,transform:'scale(1.05,.3)'}],delay+35,220,{turn:turn+31})
}
function splash(p,delay,color){
 const spikes=Array.from({length:6},(_,i)=>`<path transform="rotate(${i*60+12})" d="M12-1.6Q21-3 29 0Q21 3 12 1.6Z"/>`).join('')
 mark('cx-ink',chest(p),`<g fill="${CREAM}" stroke="${INK}" stroke-width="1.2">${spikes}</g><circle r="7" fill="${color}" stroke="${INK}" stroke-width="1.4"/>`,[{opacity:1,transform:'scale(.35)',easing:STRIKE},{opacity:1,transform:'scale(1)',offset:.3},{opacity:0,transform:'scale(1.12)'}],delay,250)
}
const MARKS={
 shield:(p,t)=>plates(p,t-180),
 power:(p,t)=>mark('cx-ink',{x:p.x-7,y:p.y-24},`<path d="M0-20Q6-12 5 4L0 9-5 4Q-6-12 0-20Z" fill="${AMBER}" stroke="${INK}" stroke-width="1.6"/><path d="M0-14V3" stroke="${CREAM}" stroke-width="1.6"/><path d="M-8 6Q0 11 8 6" stroke="${INK}" stroke-width="3" fill="none"/>`,[{opacity:0,transform:'translateY(16px)',easing:SETTLE},{opacity:1,transform:'none',offset:.38},{opacity:1,transform:'none',offset:.75,easing:EXIT},{opacity:0,transform:'translateY(-7px)'}],t,340),
 heal:(p,t)=>[-14,2,15].forEach((x,i)=>mark('cx-ink',{x:p.x+x,y:p.y-8},`<path d="M0 8Q-7 0 0-10Q7 0 0 8Z" fill="#79b58b" stroke="#1d5a4b" stroke-width="1.4"/><path d="M0 6V-6" stroke="${CREAM}" stroke-width="1.1"/>`,[{opacity:0,transform:'translateY(9px) scale(.5)'},{opacity:1,transform:'translateY(-8px)',offset:.4},{opacity:0,transform:'translateY(-30px) rotate(14deg)'}],t+i*55,520)),
 chill:(p,t,n)=>Array.from({length:Math.min(3,n||1)},(_,i)=>mark('cx-ink',{x:p.x-14+i*14,y:p.y+1},`<path d="M-2 9Q-4-4 3-14Q4 0-2 9Z" fill="${ICE}" stroke="#2a6b86" stroke-width="1.4"/>`,[{opacity:0,transform:'scaleY(.1)',easing:STRIKE},{opacity:1,transform:'none',offset:.3},{opacity:1,transform:'none',offset:.65},{opacity:0,transform:'translateY(3px)'}],t+i*60,420)),
 freeze:(p,t)=>{mark('cx-ink',foot(p),ring(33,'#2a6b86',5.5)+ring(33,ICE,3),[{opacity:0,transform:'scale(1.9)',easing:STRIKE},{opacity:1,transform:'scale(1)',offset:.55},{opacity:1,transform:'scale(1)',offset:.8},{opacity:0,transform:'scale(1)'}],t-TIME.freeze,TIME.freeze/.55)},
 thaw:(p,t)=>{
  mark('cx-ink',foot(p),`<ellipse rx="33" ry="10" fill="none" stroke="${ICE}" stroke-width="3" stroke-dasharray="17 9"/>`,[{opacity:1,transform:'none'},{opacity:0,transform:'scale(1.35) translateY(3px)'}],t,260,{easing:EXIT})
  mark('cx-ink',{x:p.x+4,y:p.y-34},`<path d="M0 12C-9 4 9 0 0-8C-5-13 2-18 5-19" fill="none" stroke="${CREAM}" stroke-width="3" stroke-linecap="round"/>`,[{opacity:0,transform:'translateY(9px)'},{opacity:.9,transform:'none',offset:.35},{opacity:0,transform:'translateY(-14px)'}],t+60,560)
  mark('cx-ink',foot(p),`<path d="M-31 2Q0 17 31 2" fill="none" stroke="${AMBER}" stroke-width="3.4" stroke-linecap="round"/>`,[{opacity:0},{opacity:1,offset:.3},{opacity:0}],t+90,560)
 },
 cleanse:(p,t)=>mark('cx-ink',foot(p),ring(31,CREAM,2.6),[{opacity:0,transform:'none'},{opacity:1,transform:'translateY(-14px)',offset:.3},{opacity:0,transform:'translateY(-52px) scale(.7)'}],t,440),
 root:(p,t)=>[-20,-3,17].forEach((x,i)=>mark('cx-ink',{x:p.x+x,y:p.y+15},`<path d="M0 0Q${i%2?-11:11}-12 ${i%2?4:-4}-25" fill="none" stroke="${INK}" stroke-width="5.5" stroke-linecap="round"/><path d="M0 0Q${i%2?-11:11}-12 ${i%2?4:-4}-25" fill="none" stroke="${MOSS}" stroke-width="3.2" stroke-linecap="round"/>`,[{opacity:1,transform:'scaleY(0)',easing:STRIKE},{opacity:1,transform:'none',offset:.36},{opacity:1,transform:'none',offset:.75},{opacity:0,transform:'none'}],t+i*40,500)),
 spore:(p,t,n)=>Array.from({length:Math.min(3,n||1)},(_,i)=>mark('cx-ink',{x:p.x-15+i*15,y:p.y+2-(i%2)*7},`<circle r="5.4" fill="${PLUM}" stroke="${INK}" stroke-width="1.5"/><circle cx="-1.4" cy="-1.6" r="1.7" fill="#f0c3d9"/>`,[{opacity:0,transform:'translateY(-34px) scale(.6)',easing:EXIT},{opacity:1,transform:'none',offset:.42},{opacity:1,transform:'none',offset:.7},{opacity:0,transform:'scale(.7)'}],t-110+i*50,470)),
 mark:(p,t)=>mark('cx-ink',foot(p),ring(34,BRICK,3)+`<path d="M-42 0H-28M28 0H42M0-13V-6M0 6V13" stroke="${BRICK}" stroke-width="3.4" stroke-linecap="round"/>`,[{opacity:0,transform:'scale(1.5)',easing:STRIKE},{opacity:1,transform:'scale(1)',offset:.4},{opacity:1,transform:'scale(1)',offset:.7},{opacity:0,transform:'scale(1)'}],t,430),
 ready:(p,t)=>[0,1].forEach(i=>mark('cx-water',{x:p.x,y:p.y+14},`<path d="M-15 7L0-3 15 7" fill="none" stroke="${AMBER}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`,[{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none',offset:.45},{opacity:0,transform:'translateY(-12px)'}],t+i*80,360)),
 evolve:(p,t)=>{ripple(p,t,1.35,AMBER);mark('cx-ink',chest(p),`<path d="M0-30L6-8 26 0 6 8 0 30-6 8-26 0-6-8Z" fill="${AMBER}" stroke="${INK}" stroke-width="1.5"/>`,[{opacity:0,transform:'scale(.2)',easing:STRIKE},{opacity:1,transform:'scale(1)',offset:.35},{opacity:0,transform:'scale(.7,1.15)'}],t,480)}
}
const SOUNDS={shield:'shield',chill:'chill',freeze:'freeze',thaw:'thaw',shatter:'shatter',heal:'heal',evolve:'evolve',build:'build',buildingDestroyed:'ko',ko:'ko'}

// A floating number keeps clear of every mark that stays lit during the blow (the
// attacker's, the target's and both generals') and of numbers already in the air.
// Nearest clear spot wins; marks never move.
const NUMBER_SPOTS=[[0,0],[0,-10],[0,-19],[-11,0],[11,0],[-12,-11],[12,-11],[0,-28],[-20,-6],[20,-6],[-20,-20],[20,-20],[0,-38],[-28,-12],[28,-12],[0,11]]
// Sideways air between a number and a lit mark, in board units: about 7 px on a 390 px phone.
const NUMBER_AIR=12
export function clearNumber(spot,marks=[],chars=2,bounds=null){
 const rx=7*chars+4
 let best=null
 for(const [dx,dy] of NUMBER_SPOTS){
  const x=spot.x+dx,y=spot.y+dy,box=[x-rx,y-21,x+rx,y+4]
  if(bounds&&(dx||dy)&&(box[0]<bounds[0]||box[1]<bounds[1]||box[2]>bounds[2]||box[3]>bounds[3]))continue
  let over=0
  for(const m of marks){
   const ax=m.number?2:NUMBER_AIR,ay=m.number?0:2
   const w=Math.min(box[2],m.cx+m.rx+ax)-Math.max(box[0],m.cx-m.rx-ax),h=Math.min(box[3],m.cy+m.ry+ay)-Math.max(box[1],m.cy-m.ry-ay)
   if(w>0&&h>0)over+=w*h
  }
  if(!best||over<best.over)best={x,y,over}
  if(!over)break
 }
 return best
}
// Ask who takes part, not which marks look faded: the number and the hush share
// one beat, and either may run first.
export function litMarks(placed,party,generals){
 return party?placed.filter(m=>generals.has(m.id)||party.has(m.id.replace(/^(unit|building)-/,''))):placed
}
function inTheWay(host,party){
 const layer=document.getElementById('ff-readings')
 const generals=new Set([...layer?.querySelectorAll(':scope>.ff-general')||[]].map(h=>h.dataset.actor))
 return [...litMarks(layer?.placed||[],party,generals),...[...host.querySelectorAll('.cx-num')].map(n=>n.ink).filter(Boolean)]
}
// The ink of a placed number, a hair under one 24-unit row, so stacked blows keep their rows.
export const numberInk=(q,chars)=>({cx:q.x,cy:q.y-8.5,rx:7*chars+4,ry:11,number:true})
// What a hit cost, told apart the way the aim plate and the marks tell it: red
// left the heart, blue left the shield. A hit that cost nothing says so.
export function costs(e){
 if(e.type!=='damage')return e.amount?[[`+${e.amount}`,e.type]]:[]
 if(!e.amount)return [['Blocked','blocked']]
 const soaked=Math.min(e.amount,e.absorbed||0),hurt=e.amount-soaked
 return [hurt&&[`−${hurt}`,'damage'],soaked&&[`−${soaked}`,'shield']].filter(Boolean)
}
// Numbers live with the existing text effects. Without motion they simply appear.
export function tally(events,place,delay=0){
 const host=document.getElementById('effects'),stack=new Map()
 // Without choreography the numbers keep their own time. An order in play hushes once, for all its blows.
 const party=run?null:involved(events),mine=epoch
 const show=()=>{if(party&&mine===epoch){clearTimeout(hushTimer);hush(party);hushTimer=setTimeout(unhush,NUMBER_LIFE)}const lit=inTheWay(host,run?run.party:party);for(const e of events){
  if(!['damage','heal','shield'].includes(e.type))continue
  // One blow of several may be stopped; then the others speak for it.
  if(e.type==='damage'&&!e.amount&&events.some(o=>o!==e&&o.type==='damage'&&o.unitId===e.unitId&&(o.amount||events.indexOf(o)<events.indexOf(e))))continue
  const p=place(e);if(!p)continue
  for(const [label,kind] of costs(e)){
  const id=`${Math.round(p.x)},${Math.round(p.y)}`,row=stack.get(id)||0;stack.set(id,row+1)
  // A word is set smaller than a figure: about as wide as four of them.
  const chars=kind==='blocked'?4.3:label.length,v=host.ownerSVGElement?.viewBox?.baseVal
  const q=clearNumber({x:p.x,y:p.y-47-row*24},lit,chars,v&&v.width?[v.x+2,v.y+2,v.x+v.width-2,v.y+v.height-2]:null)
  const text=make('text',{x:q.x,y:q.y,'text-anchor':'middle',class:`cx-num ${kind}`,'aria-hidden':'true'})
  text.textContent=label
  text.ink=numberInk(q,chars);lit.push(text.ink)
  host.append(text)
  if(mine===epoch&&(party||run?.party))hitNumbers.add(text)
  setTimeout(()=>{hitNumbers.delete(text);text.remove()},NUMBER_LIFE)
  if(!still())text.animate([{opacity:0,transform:'translateY(7px)',easing:SETTLE},{opacity:1,transform:'none',offset:.14},{opacity:1,transform:'none',offset:.72,easing:EXIT},{opacity:0,transform:'translateY(-7px)'}],{duration:860,fill:'both'})
 }}}
 if(delay>0){if(run)at(delay,show);else setTimeout(show,delay)}else show()
}

// ---- Holding the previous marks until contact --------------------------------
const essence=nodes=>nodes.filter(n=>n.classList?.contains('ff-hp')||n.classList?.contains('ff-status')).map(n=>n.getAttribute('class')+n.innerHTML).join('|')
const copyMarks=nodes=>{const g=make('g',{class:'ff-stamps ff-token cx-held'});g.append(...nodes.map(n=>n.cloneNode(true)));return g}
const holderOf=id=>[...document.querySelectorAll('#ff-readings>[data-actor]')].find(h=>h.dataset.actor===id)
function hold(domId,old,until){
 const holder=holderOf(domId),ink=holder?.querySelector('.ff-stamps:not(.cx-held)')
 if(!ink||!old||essence(old)===essence([...ink.childNodes]))return
 if(until>0){
  const past=copyMarks(old);holder.append(past);run.nodes.add(past)
  animate(ink,[{opacity:0},{opacity:0}],{duration:until});animate(past,[{opacity:1},{opacity:1}],{duration:until})
  at(until+20,()=>past.remove())
 }
 const was=new Set(old.map(n=>n.innerHTML))
 at(until,()=>{for(const slot of ink.children)if(slot.matches('.ff-hp,.ff-status')&&!was.has(slot.innerHTML)){
  const [x,y,size=1]=(slot.getAttribute('transform')||'').match(/-?[\d.]+/g)?.map(Number)||[0,0]
  animate(slot,[1.24,1].map(k=>({transform:`translate(${x}px,${y}px) scale(${size*k})`})),{duration:170,easing:SETTLE})
 }})
}
function chillLook(root,wasCold,isCold,cell,until){
 if(!root||wasCold===isCold||until<=0)return
 const tile=board().querySelector(`#tiles [data-wrap="${cell}"]`),clear=()=>{for(const el of [root,tile])if(el)delete el.dataset.cxCold}
 for(const el of [root,tile])if(el)el.dataset.cxCold=isCold?'soon':'still'
 run.undo.push(clear);at(until,clear)
}
// A few flakes of cut paper, from the palette of the crew's own faction.
// These scatter only at the end of a life.
function fragments(root,p,start,span){
 const role=gait(root)
 if(!role)return
 const leaf=role==='scout'||role==='tide'
 const chips=leaf?'M-6 3Q-5-5 6-4Q5 3-6 3':'M-6 1L0-4 6-1 1 4Z'
 const tone=({scout:'#bb542a',tide:'#cb5943',ice:'#6fb3d1',wings:ICE,armour:'#236274'})[role]||JADE
 for(let i=0;i<3;i++){
  const side=i%2?1:-1,x=(13+i*7)*side,y=-(16+i*6)
  const frames=[
   {opacity:0,transform:`translate(${side*7}px,-5px) scale(.4)`},
   {opacity:1,transform:`translate(${x*.72}px,${y}px) rotate(${side*69}deg)`},
   {opacity:0,transform:`translate(${x}px,8px) rotate(${side*145}deg) scale(.55)`}
  ]
  mark('cx-ink',p,`<path d="${chips}" fill="${i%2?tone:CREAM}" stroke="${INK}" stroke-width=".8"/>`,frames,start+12*i,span,{easing:'ease-in-out'})
 }
}
// A fallen figure stays standing until the blow that felled it.
// The living crew fall in their own way; then only the old marks are kept here.
function fall(body,marks,from,to,contacts,K,cold,walk){
 const g=make('g',{class:'cx-gone','aria-hidden':'true'}),place=make('g'),last=contacts.at(-1)
 if(body){
  const copy=body.cloneNode(true)
  copy.querySelectorAll('.unit-hit,.building-hit,.ff-reflection,.ff-ring,rect[fill="none"]').forEach(n=>n.remove())
  if(cold)copy.querySelector('.unit-art')?.style.setProperty('filter','saturate(.45) hue-rotate(180deg) brightness(1.34)')
  place.setAttribute('style',body.getAttribute('style')||'');place.style.transform='';place.append(...copy.childNodes)
 }
 const move=make('g');move.append(place);let label=null
 if(marks){label=copyMarks(marks);label.classList.remove('cx-held');move.append(label);at(last,()=>{const n=label.querySelector('.ff-hp .ff-number:not(.ff-shield)');if(n)n.textContent='0'})}
 g.append(move);move.style.transform=`translate(${to.x}px,${to.y}px)`
 plane('cx-ink').append(g);run.nodes.add(g)
 if(walk)animate(move,walk.frames,{delay:walk.delay,duration:walk.duration,fill:'backwards'})
 else if(Math.hypot(to.x-from.x,to.y-from.y)>2)animate(move,[{transform:`translate(${from.x}px,${from.y}px)`},{transform:`translate(${to.x}px,${to.y}px)`}],{delay:Math.max(0,last-150*K),duration:Math.min(last,150*K),easing:SETTLE,fill:'backwards'})
 const start=last+95,length=TIME.ko*Math.max(.8,K)
 if(!body){
  if(label)animate(label,[{opacity:1},{opacity:0}],{delay:start+120,duration:200,fill:'both'})
  at(start+length-10,()=>g.remove());return
 }
 const side=place.querySelector('.ff-idle [data-facing="front"]')?-1:1
 const fold={
  tide:'translateY(-8px) scale(.78,1.16)',
  wings:`translateY(-4px) rotate(${side*26}deg) scale(.83,1)`,
  armour:`translateY(8px) rotate(${side*18}deg) scale(1.06,.64)`,
  scout:`translateY(3px) rotate(${side*33}deg) scale(.9,.9)`,
  ice:`translateX(${side*-8}px) skewX(${side*27}deg) scaleY(.84)`
 }[gait(place)]||`translateY(5px) rotate(${side*13}deg) scale(1.02,.71)`
 gesture(place,'fall',start,length,side)
 act(place,[{transform:'none',opacity:1,easing:EXIT},{transform:fold,opacity:1,offset:.36,easing:STRIKE},
  {transform:`translateY(12px) skewX(${side*24}deg) scale(1.08,.26)`,opacity:.63,offset:.77},
  {transform:'translateY(14px) scale(.6,.04)',opacity:0}],start,length,'forwards')
 fragments(place,to,start+length*.28,length*.81)
 for(const n of place.querySelectorAll('ellipse,.ff-side,.ff-rim'))animate(n,[{opacity:1},{opacity:0}],{delay:start,duration:length*.7,fill:'both'})
 if(label)animate(label,[{opacity:1},{opacity:0}],{delay:start,duration:120,fill:'both'})
 mark('cx-water',foot(to),ring(42,CREAM,2.8),[{opacity:0,transform:'scale(1.4)'},{opacity:.95,transform:'scale(1)',offset:.4},{opacity:0,transform:'scale(.08)'}],start,length,{easing:EXIT})
 at(start+length-10,()=>g.remove())
 return place
}
function rise(root,holder,p,delay,again){
 ripple(p,delay,1.15);ripple(p,delay+110,again?1.4:.9,again?BRICK:undefined)
 const token=root.querySelector('.ff-token')
 const role=gait(root),side=token?.querySelector('.ff-idle [data-facing="front"]')?-1:1
 const approach={
  wings:['translateY(9px) scale(.6,.43)','translateY(1px) scale(.91,.96)'],
  tide:['translateY(12px) scale(.45,.3)','translateY(1px) scale(.94,.95)'],
  armour:['translateY(12px) scale(.98,.19)','translateY(6px) scale(1.04,.71)'],
  ice:[`translate(${-side*9}px,9px) skewX(${side*-14}deg) scale(.66,.42)`,`rotate(${side*4}deg) scaleY(.91)`],
  scout:[`translate(${side*7}px,10px) rotate(${side*8}deg) scale(.63,.42)`,`translateY(2px) rotate(${side*4}deg) scale(.98,.92)`]
 }[role]||['translateY(11px) scale(.82,.3)','translateY(3px) scale(1.02,.9)']
 animate(token,[{opacity:0},{opacity:1}],{delay:delay+27,duration:90,fill:'backwards'})
 gesture(root,'rise',delay,TIME.deploy,side)
 act(root,[{transform:approach[0],filter:INKED,easing:role==='armour'?EXIT:STRIKE},
  {transform:approach[1],filter:INKED,offset:.51,easing:SETTLE},
  {transform:'translateY(1px) scaleY(.98)',filter:'none',offset:.8},
  {transform:'none',filter:'none'}],delay,TIME.deploy,'backwards')
 animate(holder,[{opacity:0},{opacity:1}],{delay:delay+TIME.deploy-60,duration:100,fill:'backwards'})
}

// ---- Card effects --------------------------------------------------------------
// Some cards bring a painted effect (ferry/spells). It is a pure function of
// time, read here from the same animation clock as the blow, number and badge.
// `cast` is its zero in the order; a set trap also shows itself before that.
const fieldArt=key=>document.querySelector(`#fields [data-trap="${key}"]`)
function perform(effect,cast,K){
 const r=run,clock=animate(plane('cx-water'),[{visibility:'visible'},{visibility:'visible'}],{duration:cast+effect.length*K+20})
 let ended=0,stop=()=>{}
 const now=()=>((clock.currentTime||0)-cast)/K,hide=()=>effect.field&&fieldArt(effect.field)?.setAttribute('visibility','hidden')
 // Cut short by the next order, it lets go quickly instead of vanishing.
 const close=soft=>{if(ended)return;ended=soft?performance.now():1;fieldArt(effect.field)?.removeAttribute('visibility');if(!soft)stop()}
 const last={t:-1e9},step=()=>{
  if(ended){const left=1-(performance.now()-ended)/150;if(left<=0){stop();return 0}return left}
  hide();last.t=now();if(clock.playState==='finished'||last.t>=effect.length){close(false);return 0}return 1
 }
 if(crew){
  const W=new pens.Brush(),A=new pens.Brush(),drop=crew.paint((water,air)=>{const fade=step();if(!fade)return;W.begin(water,fade);A.begin(air,fade);effect.paint(last.t,W,A);W.end();A.end()});stop=drop
 }else{
  const water=make('g'),air=make('g'),W=new pens.Paths(water),A=new pens.Paths(air);plane('cx-water').append(water);plane('cx-ink').append(air)
  stop=()=>{water.remove();air.remove()}
  const tick=()=>{const fade=step();if(!fade)return;if(fade<1)for(const g of [water,air])g.style.opacity=fade;W.begin();A.begin();effect.paint(last.t,W,A);W.end();A.end();requestAnimationFrame(tick)}
  requestAnimationFrame(tick)
 }
 hide();r.undo.push(close);(r.shows??=[]).push({clock,until:cast+(Math.max(0,effect.first||0,...Object.values(effect.contacts))+260)*K});return cast+effect.length*K
}
// How long until the painted effects on the board have landed and been seen, on
// their own clock. A stall holds that clock back, so the rival asks before going on.
export const unseen=()=>Math.max(0,...(run?.shows||[]).map(s=>['running','paused'].includes(s.clock.playState)?s.until-(s.clock.currentTime||0):0))
// Without motion, one drawing of the moment that explains the order. It holds
// still, then goes. The board, badges and numbers are already the final ones.
const unpin=()=>{plate?.();plate=null}
export function picture(spells){
 reset(true);unpin();const b=board(),list=[spells?.main,...spells?.traps||[]].filter(e=>e&&!e.field)
 if(!b||!list.length)return
 pens=spells.pens
 const nodes=list.flatMap(e=>{const water=make('g'),air=make('g'),W=new pens.Paths(water),A=new pens.Paths(air);plane('cx-water').append(water);plane('cx-ink').append(air);e.paint(e.still,W,A);return [water,air]})
 const timer=setTimeout(unpin,1100);plate=()=>{clearTimeout(timer);for(const n of nodes)n.remove()}
}

// ---- Generals ------------------------------------------------------------------
// 0-140 the lamps go out and the staff lifts; 140-380 the order crosses the
// water; 380-560 it takes hold; 560-900 the lasting mark settles.
const ROYAL={
 war:{ink:JADE,lift:.17},infection:{ink:PLUM,lift:.24},breakthrough:{ink:'#e0a34c',where:'cx-water',lift:.1},grasp:{ink:'#9fdcea',where:'cx-water',lift:.13}
}
function royal(id,root,from,targets,delay,K,cost){
 const r=ROYAL[id],tip=id==='war'?{x:from.x+20,y:from.y-51}:{x:from.x,y:from.y-50}
 for(let i=0;i<Math.min(3,cost);i++){
  const x=from.x+(i-(cost-1)/2)*17
  mark('cx-ink',{x,y:from.y-78},`<path d="M-5-6H5L7 0 5 7H-5L-7 0Z" fill="${AMBER}" stroke="${INK}" stroke-width="1.5"/><path d="M0 4Q-4 0 0-5Q4 0 0 4Z" fill="#fff8df"/>`,[{opacity:1,transform:'none'},{opacity:1,transform:'none',offset:.4},{opacity:.7,transform:'scale(.72)',filter:'brightness(.35)',offset:.62},{opacity:0,transform:'translateY(-9px) scale(.6)',filter:'brightness(.35)'}],delay+i*70*K,230*K,{easing:'linear'})
 }
 const actor=root?.id.slice(5);live(actor)?crew.royal(actor,delay,TIME.royal*K):raise(root,delay,TIME.royal*K,K)
 mark('cx-ink',tip,`<path d="M0-15L3-3 15 0 3 3 0 15-3 3-15 0-3-3Z" fill="${CREAM}" stroke="${r.ink}" stroke-width="2"/>`,[{opacity:0,transform:'scale(.2)',easing:STRIKE},{opacity:1,transform:'scale(1) rotate(20deg)',offset:.4},{opacity:0,transform:'scale(.3) rotate(45deg)'}],delay+90*K,300*K)
 for(const to of targets){
  const ground=r.where==='cx-water',a=ground?foot(from):tip,b=ground?foot(to):chest(to),go=delay+140*K,span=240*K,line=curve(a,b,r.lift)
  thread(a,b,go,span,r.ink,{where:r.where,lift:r.lift,linger:260*K,width:id==='grasp'?6:4.4})
  const beads={infection:SHOTS.aliens,breakthrough:`<path d="M-9-7L4 0-9 7-4 0Z" fill="${AMBER}" stroke="${INK}" stroke-width="1.5"/>`,grasp:`<path d="M-3 0L2-15 5 0 1 5Z" fill="${ICE}" stroke="#2a6b86" stroke-width="1.3"/>`}[id]
  if(beads)for(let i=1;i<=3;i++){
   const t=i/4,p=line.point(t);mark('cx-ink',p,beads,[{opacity:0,transform:'scale(.2)',easing:STRIKE},{opacity:1,transform:'none',offset:.35},{opacity:0,transform:id==='grasp'?'translateY(3px)':'translateX(9px)'}],go+span*t*.7,300*K,{turn:id==='grasp'?0:line.angle(t)})
  }
  ripple(to,delay+380*K,1.1,r.ink)
 }
}

// ---- Who walked where ------------------------------------------------------
// The hexes a unit truly crossed on foot, starting hex first, or null. A rule can
// stop a walk early, so only the part up to the landing hex counts. Gates, swaps,
// blinks and shoves never report a route, nor does a remote seat's bare snapshot.
// The hexes an order walks, as given. A reserved Bramble step names one hex.
export const pathOf=order=>['basic','play'].includes(order?.type)&&Array.isArray(order.path)?order.path:order?.type==='ownedBrambleMove'&&order.p?[order.p]:[]
export function walked({E,command,prev,next}){
 if(!['basic','play','ownedBrambleMove'].includes(command.type))return null
 const from=prev.units[command.actorId]?.position,to=next.units[command.actorId]?.position
 if(!from||!to||E.eq(from,to))return null
 const steps=pathOf(command),stop=steps.findIndex(p=>E.eq(p,to))
 const before=E.at(prev,to),fallen=!!before&&!E.entity(next,before.id)?.position
 // Trading places with whoever stood there is a swap.
 if(before&&!fallen)return null
 let path=stop>=0?[from,...steps.slice(0,stop+1)]:fallen?[from,...steps,to]:null
 if(!path||path.some((p,i)=>i&&E.dist(p,path[i-1])!==1))return null
 return path
}
// When a walk passes from one hex into the next, as a share of its duration.
export function crossings(frames,pts){
 const spots=frames.map(f=>[f.offset,...f.transform.match(/-?[\d.]+/g).map(Number)]);let k=0
 return pts.slice(1).map((p,i)=>{
  const q=pts[i];while(k<spots.length-1&&Math.hypot(spots[k][1]-p.x,spots[k][2]-p.y)>Math.hypot(spots[k][1]-q.x,spots[k][2]-q.y))k++
  return spots[k][0]
 })
}

// ---- The whole order -------------------------------------------------------------
// Returns when the last blow lands, so the caller can pace what follows.
const OWN_GESTURE={"family_patch":"conduct","family_coil":"block","family_solder":"conduct","family_flint":"draw","family_scrapper":"bash"}
export function play({drawActor,command,prev,next,plan,pace:K=1,intent=false,card=false,E,xy,faction,sound=()=>{},hurt=()=>{},crew:players=null,route=null,spells=null}){
 watch()
 const past=lastLook();reset(true);unpin()
 run={cues:new Set(),anims:new Set(),nodes:new Set(),undo:[],waiting:[]};gate(run)
 // An interrupted walk keeps only the hexes already crossed.
 if(route)run.undo.push(()=>route.halt())
 crew=players?.on()?players:null;crew?.begin(at);pens=spells?.pens
 const ev=next.events||[],was=id=>E.entity(prev,id),now=id=>E.entity(next,id)
 const dom=id=>(was(id)||now(id))?.isBuilding?'building-'+id:'unit-'+id
 const root=id=>document.getElementById(dom(id)),style=plan?.move.style,type=command.type,main=plan?.uid||command.actorId
 run.party=involved(ev,main)
 const performs=live(main),motive=type==='play'||type==='basic'&&command.action!=='jab'?{gesture:OWN_GESTURE[type==='play'&&E.matchCardDefinition(prev,command.cardId)?.id]||plan?.move.gesture,prop:plan?.move.prop}:{}
 let t=type==='play'?(performs?card?100:0:card?TIME.card:60)*K:0
 if(type==='play'){
  sound('card')
  // Prime the actor even for a movement card, swap, or a zero-damage turn.
  // The brushstroke follows the hand the card came from, clear of HP marks.
  const caster=root(main),u=was(main)
  if(caster&&u?.position&&!performs){
   const a=xy(u.position),side=caster.classList.contains('rival')?1:-1
   const ink=SHOT_INK[faction(u.characterId)]||JADE
   gesture(caster,'card',0,Math.max(t,145*K),side)
   mark('cx-ink',{x:a.x+side*23,y:a.y-28},
    `<path d="M0-15Q2-3 11 0Q2 2 0 14Q-2 2-10 0Q-2-2 0-15" fill="${CREAM}" stroke="${ink}" stroke-width="2"/>`,
    [{transform:'scale(.2)',opacity:0},{transform:'translateY(-9px) rotate(24deg)',opacity:1,offset:.5},{transform:'translateY(-15px) rotate(45deg) scale(.28)',opacity:0}],0,300*K)
  }
 }
 // Entry hazards may do damage in the very same command. Let the new figure
 // arrive before the first hit, including AI, online and free respawns.
 const entries=new Set(ev.filter(e=>e.type==='deploy'||e.type==='respawn').map(e=>e.unitId))
 if(type==='deploy')entries.add(command.unitId)
 const faces=o=>o.team===(xy({q:0,r:1}).y>xy({q:0,r:0}).y?'N':'S')
 let landed=TIME.deploy
 for(const id of entries){
  const u=now(id),el=root(id),o=was(id)||u
  if(el&&u?.position){
   if(!live(id)){rise(el,holderOf(dom(id)),xy(u.position),0,u.deployments>1||type!=='deploy');continue}
   const down=crew.enter(id,0,K);landed=Math.max(landed,down)
   animate(holderOf(dom(id)),[{opacity:0},{opacity:1}],{delay:Math.max(0,down-40),duration:160,fill:'backwards'})
  }else if(o&&command.hex&&crew?.summon(id,{id:o.characterId,front:faces(o),rival:faces(o),general:!!o.isGeneral},xy(command.hex)))landed=Math.max(landed,crew.enter(id,0,K))
 }
 if(entries.size){at(40,()=>sound('deploy'));t=Math.max(t,landed)}

 // 1. Who moved, and whether the walk comes before or after the blow.
 const walks=[],shoves=[],arrivals=new Map(),traps=spells?.traps||[],trapped=new Set(traps.map(v=>v.hit).filter(Boolean))
 // Some spells are the walk itself: they start with it and learn its real pace.
 let spell=spells?.main,rode=null
 // When someone's feet reach each hex on their way: a trap waits for exactly that.
 const reach=(id,p,when)=>arrivals.set(id,[...(arrivals.get(id)||[]),{...p,when}])
 for(const u of E.units(next)){
  const a=prev.units[u.id];if(!a?.position||!u.position||E.eq(a.position,u.position)||!root(u.id))continue
  let path=[a.position];const own=type==='remote'||command.actorId===u.id
  if(route?.id===u.id)path=[...route.path]
  else if(command.actorId===u.id&&command.path?.length&&type!=='travel')path=[a.position,...command.path]
  if(!E.eq(path.at(-1),u.position))path.push(u.position)
  ;(own?walks:shoves).push({id:u.id,pts:path.map(xy)})
 }
 const onFoot=(id,w,pts,start)=>{
  const at=w.frames.map(f=>f.transform.match(/-?[\d.]+/g).map(Number))
  for(const p of pts.slice(1)){let best=0;at.forEach((q,i)=>{if(Math.hypot(q[0]-p.x,q[1]-p.y)<Math.hypot(at[best][0]-p.x,at[best][1]-p.y))best=i});reach(id,p,start+w.lead+w.frames[best].offset*w.time)}
 }
 const go=(m,start,forced)=>{
  const el=root(m.id),holder=holderOf(dom(m.id))
  if(live(m.id)){
   const last=m.pts.at(-1),spot=(p,offset)=>({transform:`translate(${p.x}px,${p.y}px)`,offset})
   const carry=(frames,delay,duration)=>{
    el.style.transition='none';run.undo.push(()=>{el.style.transition=''});at(delay+duration,()=>{el.style.transition=''})
    for(const node of [el,holder])animate(node,frames,{delay,duration,fill:'backwards'})
   }
   if(type==='travel'||TOGETHER.has(style)&&m.pts.length===2){
    if(type==='travel')for(const [n,id] of [command.buildingId,command.exitId].entries())if(id&&live(id))crew.work(id,start+n*150,K)
    const w=crew.dive(m.id,m.pts[0],last,start,K),half=w.down/w.total
    carry([spot(m.pts[0],0),spot(m.pts[0],half-.001),spot(last,half),spot(last,1)],start,w.total);reach(m.id,last,start+w.total);return start+w.total
   }
   if(forced){
    const n=m.pts.length-1,duration=150*K*n+60*K
    crew.shove(m.id,m.pts,start,duration);carry(m.pts.map((p,i)=>({...spot(p,i/n),easing:SETTLE})),start,duration);m.pts.forEach((p,i)=>i&&reach(m.id,p,start+duration*i/n));return start+duration
   }
   const w=crew.walk(m.id,m.pts,start,K,{rush:type==='play'&&m.id===main&&style!=='back',back:style==='back'})
   carry(w.frames,start+w.lead,w.time);onFoot(m.id,w,m.pts,start)
   if(route?.id===m.id)crossings(w.frames,m.pts).forEach((o,i)=>at(start+w.lead+o*w.time,()=>route.reach(i+1)))
   for(let i=1;i<m.pts.length;i++)at(start+w.lead+w.each*(i-.12),()=>sound('step'))
   return w.end
  }
  if(type==='travel'||TOGETHER.has(style)&&m.pts.length===2){
   // Gates and swaps dip under one hex and surface in the other.
   const [a,b]=m.pts,duration=360*K,frames=[{transform:`translate(${a.x}px,${a.y}px)`},{transform:`translate(${a.x}px,${a.y}px)`,offset:.499},{transform:`translate(${b.x}px,${b.y}px)`,offset:.5},{transform:`translate(${b.x}px,${b.y}px)`}]
   for(const node of [el,holder])animate(node,frames,{delay:start,duration,fill:'backwards'})
   gesture(el,'dive',start,duration,Math.sign(b.x-a.x)||1)
   act(el,[{transform:'none',filter:'none',easing:EXIT},{transform:'translateY(16px) scale(.84,.12)',filter:INKED,offset:.499},{transform:'translateY(16px) scale(.84,.12)',filter:INKED,offset:.501,easing:SETTLE},{transform:'none',filter:'none'}],start,duration)
   ripple(a,start+60);ripple(b,start+duration*.5);reach(m.id,b,start+duration);return start+duration
  }
  const w=travel(el,holder,m.pts,start,K,forced);m.pts.forEach((p,i)=>i&&reach(m.id,p,start+w.lean+w.each*i))
  if(!forced)for(let i=1;i<m.pts.length;i++)at(start+w.lean+w.each*(i-.12),()=>sound('step'))
  if(route?.id===m.id&&!forced)for(let i=1;i<m.pts.length;i++)at(start+w.lean+w.each*(i-.5),()=>route.reach(i))
  return w.end
 }
 const retreat=style==='back'
 // Taking ground from the fallen: the engine moves them after the blow, so they walk after it.
 const follows=id=>{const hit=ev.findIndex(e=>e.type==='damage'&&e.sourceId===id),step=ev.findIndex(e=>e.type==='move'&&e.unitId===id);return hit>=0&&step>hit}
 const after=walks.filter(m=>retreat||follows(m.id)),late=new Set(after.map(m=>m.id)),ahead=walks.filter(m=>!late.has(m.id))
 if(ahead.length){const start=t;for(const m of ahead)t=Math.max(t,go(m,start,false))
  if(spell?.ride&&ahead.some(m=>m.id===main)){
   const whens=(arrivals.get(main)||[]).map(p=>(p.when-start)/K),lead=whens.length>1?Math.max(0,2*whens[0]-whens[1]):whens[0]*.4
   rode=start;spell=spell.ride((t-start)/K,[lead,...whens])}}
 // Felled by a trap on the way: they still walk into it on their own feet.
 const doomed=new Map()
 for(const v of traps)if(v.unitId===command.actorId&&was(v.unitId)?.position&&!now(v.unitId)?.position&&command.path?.length&&type!=='travel'){
  const pts=[was(v.unitId).position,...command.path].map(xy),stop=pts.findIndex((p,i)=>i&&Math.hypot(p.x-v.at.x,p.y-v.at.y)<2);if(stop<1)continue
  pts.length=stop+1;const each=TIME.step*K,w=live(v.unitId)?crew.walk(v.unitId,pts,t,K):{lead:0,time:each*stop,end:t+each*stop,frames:pts.map((p,i)=>({offset:i/stop,transform:`translate(${p.x}px,${p.y}px)`}))}
  onFoot(v.unitId,w,pts,t);doomed.set(v.unitId,{frames:w.frames,delay:t+w.lead,duration:w.time});t=Math.max(t,w.end)
 }
 const walked=t

 // 2. Blows, in the order the engine resolved them.
 const cast=id=>!!spell&&spell.contacts[id]!=null,spelled=e=>cast(e.unitId)&&e.sourceId===main
 const blows=ev.filter(e=>e.type==='damage'&&e.unitId!==e.sourceId&&!trapped.has(e)&&!spelled(e)),beats=[]
 for(const e of blows){const b=beats.at(-1);if(b?.source===e.sourceId)b.hits.push(e);else beats.push({source:e.sourceId,hits:[e]})}
 const contact=new Map(),all=new Map()
 const seat=(id,e)=>e?.position||was(id)?.position||now(id)?.position
 const standing=id=>{const q=!late.has(id)&&now(id)?.position||was(id)?.position||now(id)?.position;return q&&xy(q)}
 const targets=(plan?.targets||[]).map(xy)
 let first=null,shoved=false
 const shove=start=>{shoved=true;let end=start;for(const m of shoves)end=Math.max(end,go(m,start,!TOGETHER.has(style)));return end}
 // Seen from this seat. A building carries no such class, so ask its side's crew.
 const rivalry=id=>{const team=(was(id)||now(id))?.team;return E.units(next).some(u=>u.team===team&&root(u.id)?.classList.contains('rival'))}
 const felled=id=>ev.some(o=>['ko','buildingDestroyed'].includes(o.type)&&o.unitId===id)
 const ending=(id,loss)=>{
  if(!felled(id)||!loss.includes(ev.filter(o=>o.type==='damage'&&o.unitId===id).at(-1)))return ''
  if(prev.phase==='ended'||next.phase!=='ended'||was(id)?.isBuilding)return 'ko'
  return was(id)?.isGeneral||!E.units(prev).some(u=>u.isGeneral&&felled(u.id))?'final':'ko'
 }
 const land=(hits,start,d,ranged,kind,by,spread=0,painted=false)=>{
  first??=start
  // One swing through several crew reaches them in turn, so each loss is read.
  const seen=new Set(),turns=[...new Set(hits.map(e=>e.unitId))],due=id=>start+Math.min(3,turns.indexOf(id))*spread
  for(const e of hits){
   const p=seat(e.unitId,e);if(!p)continue;const v=xy(p),when=due(e.unitId)
   if(!contact.has(e.unitId))contact.set(e.unitId,when)
   all.set(e.unitId,[...(all.get(e.unitId)||[]),when])
   if(seen.has(e.unitId))continue;seen.add(e.unitId)
   const away=d||{x:0,y:-1}
   if(crew){
    const loss=hits.filter(h=>h.unitId===e.unitId),here=live(e.unitId),gone=!now(e.unitId)?.shield
    const held=!!now(e.unitId)?.position&&loss.every(h=>(h.absorbed||0)>=h.amount)&&!(e.absorbed&&gone)
    // What reached the heart sizes the blow. The one that fells is told apart,
    // and so is the one that settles the match.
    const cost=loss.reduce((n,h)=>n+h.amount-Math.min(h.amount,h.absorbed||0),0),fells=cost?ending(e.unitId,loss):''
    crew.hit(here?e.unitId:'',v,when,away,{held,painted,by:by?.characterId,striker:!painted&&by&&live(by.id)?by.id:'',power:[1,1,1.2][cost]||1.4,broken:e.absorbed&&gone,caught:loss.some(h=>h.absorbed),spent:e.absorbed&&gone&&!cost,fells})
    if(!here&&root(e.unitId)&&now(e.unitId)?.position)held?brace(root(e.unitId),Math.max(0,when-120),1):wound(root(e.unitId),away,when)
    continue
   }
   if(!e.amount){plates(v,when-180);if(root(e.unitId)&&now(e.unitId)?.position)brace(root(e.unitId),Math.max(0,when-120),1);continue}
   if(e.absorbed)plates(v,when,true)
   if(!painted){ranged?splash(v,when,SHOT_INK[kind]||BRICK):cut(v,away,when);ripple(v,when+40,1.1)}
   if(root(e.unitId)&&now(e.unitId)?.position)wound(root(e.unitId),away,when)
  }
  const totals=[...seen].map(id=>({type:'damage',unitId:id,position:hits.find(e=>e.unitId===id).position,...hits.filter(e=>e.unitId===id).reduce((n,e)=>({amount:n.amount+e.amount,absorbed:n.absorbed+(e.absorbed||0)}),{amount:0,absorbed:0})}))
  const place=e=>{const p=seat(e.unitId,e);return p&&xy(p)}
  if(spread)for(const e of totals)tally([e],place,due(e.unitId));else tally(totals,place,start)
  if(ranged&&!painted)at(Math.max(0,start-190*K),()=>sound('shot'))
  const loss=Math.max(0,...totals.map(e=>e.amount-e.absorbed))
  at(start,()=>sound(!loss?'block':loss>=3?'heavy':'hit'))
  hurt(hits,start)
  return Math.max(start,...[...seen].map(due))
 }
 let tail=0
 if(spell&&rode!=null){
  // The walk, dive or swap is the gesture. Whoever trades places goes with it.
  tail=perform(spell,rode,K);for(const id in spell.contacts)contact.set(id,rode+spell.contacts[id]*K)
  first=rode+spell.first*K;t=Math.max(t,first)
  if(shoves.length&&TOGETHER.has(style))shove(Math.max(rode,walked-360*K))
  for(const e of ev)if(e.type==='damage'&&spelled(e))land([e],contact.get(e.unitId),toward(standing(main),xy(seat(e.unitId,e))),true,faction(was(main).characterId),was(main),0,true)
  if(beats.length)t+=190*K
 }else if(spell){
  // The caster's own gesture lets the effect go. It decides when each unit is
  // reached, and the blow, number, badge and flinch all wait for that moment.
  const el=root(main),from=standing(main),goal=spell.goal
  if(intent&&goal){thread(foot(from),foot(goal),t,TIME.intent*K,BRICK,{where:'cx-water',lift:0,linger:240*K,width:3});MARKS.mark(goal,t+90*K);t+=TIME.intent*K}
  // A rival's help or hex names its targets first, as every other card does.
  const named=spell.wide&&!intent&&rivalry(main)&&goal?targets.filter(p=>Math.hypot(p.x-from.x,p.y-from.y)>8).slice(0,5):[],opened=t
  if(named.length){origin(from,t,BRICK,K);t+=TIME.intent*K}
  let free=t+TIME.wind*K
  if(performs)free=crew.act(main,t,{from,to:goal?[goal]:[],K,...motive,prop:false})
  else raise(el,t,Math.max(240,spell.first)*K,K)
  const zero=Math.max(t,free-spell.release*K),groups=new Map();tail=perform(spell,zero,K)
  for(const id in spell.contacts)contact.set(id,zero+spell.contacts[id]*K)
  first=zero+spell.first*K;t=first
  for(const p of named){const there=E.combatants(prev).find(u=>u.position&&Math.hypot(xy(u.position).x-p.x,xy(u.position).y-p.y)<1);aim(p,opened+60*K,contact.get(there?.id)??first,there&&there.team===was(main)?.team?AID:BRICK)}
  // A rope pulls when it has caught, which is before the blow at the end of it.
  if(spell.drag!=null&&shoves.length)shove(zero+spell.drag*K)
  for(const e of ev)if(e.type==='damage'&&spelled(e)){const w=contact.get(e.unitId);groups.set(w,[...(groups.get(w)||[]),e])}
  for(const [w,hits] of [...groups].sort((a,b)=>a[0]-b[0])){
   for(const id of new Set(hits.map(e=>e.unitId))){const p=xy(seat(id,hits.find(e=>e.unitId===id)));land(hits.filter(e=>e.unitId===id),w,toward(from,p),true,faction(was(main).characterId),was(main),0,true)}
   t=Math.max(t,w)
  }
  if(beats.length)t+=190*K
 }
 const strideK=beats.length>3?.55:1
 beats.forEach((beat,i)=>{
  const lead=beat.hits[0],src=now(beat.source)||was(beat.source),from=src&&standing(beat.source),aimAt=seat(lead.unitId,lead)
  if(!from||!aimAt){land(beat.hits,t+90*K,null,true,null,src);t+=140*K;return}
  const to=xy(aimAt),mine=beat.source===main,d=toward(from,to),el=root(beat.source),kind=faction(src.characterId)
  const near=E.dist(src.position||was(beat.source).position,aimAt)<=1&&!src.isBuilding&&!(mine&&RANGED.has(style))
  const opened=t,declared=intent&&i===0&&type!=='end',answers=i>0&&!mine&&beat.source!==beats[i-1].source
  const tone=rivalry(beat.source)?BRICK:JADE
  if(declared||answers){
   // Rival orders declare their line before they land. So does whoever hits
   // back: the blow that woke them has to be over before theirs begins.
   origin(from,t,tone,K);thread(foot(from),foot(to),t,TIME.intent*K,tone,{where:'cx-water',lift:0,linger:240*K,width:answers?4.2:3})
   if(declared)t+=TIME.intent*K
  }
  let when
  const plays=!src.isBuilding&&live(beat.source),told=mine?motive:{},seats=[...new Map(beat.hits.map(e=>seat(e.unitId,e)).filter(Boolean).map(p=>[E.key(p),xy(p)])).values()]
  if(plays&&mine&&ROPE.has(style)&&shoves.length){
   const old=was(lead.unitId)?.position,mark=old?xy(old):to,caught=crew.act(beat.source,t,{from,to:[mark],K,gesture:'reel',prop:null})
   thread(chest(from),chest(mark),Math.max(t,caught-150*K),130*K,'#c79a5b',{lift:.05,linger:180*K});when=shove(caught)
  }else if(src.isBuilding&&live(beat.source)){
   when=crew.fire(beat.source,t,{from,to:seats,K:K*strideK})
   if(['turret','cannon'].includes(src.kind))for(const g of E.circuit(prev,was(beat.source)||src).filter(b=>b.kind==='generator'&&live(b.id)))crew.work(g.id,t,K*strideK)
  }else if(plays)when=crew.attack(beat.source,t,{from,to:near?[to]:seats,near,K:K*strideK,...told})
  else if(mine&&ROPE.has(style)&&shoves.length){
   const old=was(lead.unitId)?.position;const out=170*K
   raise(el,t,out,K);thread(chest(from),chest(old?xy(old):to),t+60*K,out-60*K,'#c79a5b',{lift:.05,linger:180*K});when=shove(t+out)
  }else if(near){strike(el,d,t,K*strideK,MELEE_REACH);when=t+(TIME.wind+TIME.strike)*K*strideK}
  else{
   const wind=src.isBuilding?50*K:TIME.wind*K*strideK,flight=Math.max(130,Math.min(250,90+Math.hypot(to.x-from.x,to.y-from.y)*.55))*K
   if(!src.isBuilding)strike(el,d,t,K*strideK,-5)
   const seen=new Set()
   for(const e of beat.hits){const q=seat(e.unitId,e),key=q&&E.key(q);if(!q||seen.has(key)||seen.size>5)continue;seen.add(key);shot(chest(from),chest(xy(q)),t+wind,flight,kind)}
   when=t+wind+flight
  }
  const last=land(beat.hits,when,d,!near,kind,src,near&&seats.length>1?TIME.spread*K*strideK:0)
  if(declared||answers||seats.length>1)seats.slice(0,5).forEach((q,n)=>aim(q,opened+60*K,last>when?when+Math.min(3,n)*TIME.spread*K*strideK:when,tone))
  if(!shoved&&shoves.length&&mine)shove(when)
  const next=beats[i+1]
  t=last+(!next?0:next.source!==beat.source&&next.source!==main?TIME.answer*K:190*K*strideK)
 })

 let ruled=0
 if(crew&&type==='end')for(const b of E.structures(next,next.activeTeam)){
  if(!live(b.id)||!E.buildingActive(next,b))continue
  const got=(kind,n)=>ev.some(e=>{const p=e.type===kind&&seat(e.unitId,e);return p&&E.dist(p,b.position)<=n}),ready=ev.some(e=>e.type==='buildingReady'&&e.unitId===b.id)
  const near=(n,own=true)=>Object.values(next.units).some(u=>u.position&&!u.isGeneral&&(u.team===b.team)===own&&E.dist(u.position,b.position)<=n&&(own||n<3||u.spores>=2)),drew=()=>ev.some(e=>e.type==='draw'&&e.team===b.team),banked=()=>ev.some(e=>e.type==='acorn'&&e.unitId===b.id)
  const linked=()=>{const ids=new Set(E.circuit(next,b).map(u=>u.id));return ev.some(e=>e.type==='shield'&&ids.has(e.unitId))}
  if({pylon:()=>E.powered(next,b)&&linked(),organ:()=>got('spore',2),root:()=>got('heal',2),cache:()=>got('heal',1),husk:()=>true,generator:()=>ready,
   press:()=>E.powered(next,b)&&drew(),welder:()=>got('repairBuilding',1),tendril:()=>got('root',1),nursery:()=>got('shield',1),lantern:()=>drew()&&near(3,false),granary:banked,
   kitchen:()=>banked()||got('heal',1),spire:()=>got('chill',2)||got('freeze',2),hearth:()=>got('thaw',1),bastion:()=>got('shield',1),weather:()=>drew()&&near(1),iceCairn:()=>got('shield',1),hailBell:()=>got('chill',1)||got('freeze',1)}[b.kind]?.())ruled=Math.max(ruled,crew.work(b.id,0,K))
 }
 // A longer first step out of a cache.
 if(crew&&type==='basic'&&command.action==='step'&&was(main)?.position&&command.path?.length>1)for(const b of E.structures(prev,prev.activeTeam))if(b.kind==='cache'&&E.buildingActive(prev,b)&&E.dist(b.position,was(main).position)===1&&live(b.id))crew.work(b.id,0,K)

 // 3. Orders that land without a blow.
 if(first==null){
  const el=root(main),from=main&&standing(main),far=from?targets.filter(p=>Math.hypot(p.x-from.x,p.y-from.y)>8):[]
  // A rival's help or hex crosses the board as quietly as a card is played.
  // It gets the same opening line as a blow: green for help, brick for harm.
  const opened=t,declared=['play','basic'].includes(type)&&from&&rivalry(main)&&!walks.length&&!TOGETHER.has(style)?far.slice(0,5):[]
  if(declared.length){origin(from,t,BRICK,K);t+=TIME.intent*K}
  if(type==='general'&&from&&ROYAL[plan?.move.id]){
   royal(plan.move.id,el,from,far.length?far:targets,t,K,Math.max(1,(prev.players[prev.activeTeam]?.energy||0)-(next.players[prev.activeTeam]?.energy||0)))
   first=t+TIME.royal*K
   for(const id of new Set(ev.map(e=>e.unitId)))if(id&&id!==main&&root(id)&&['shield','power','spore','chill','freeze','ready'].some(k=>ev.some(e=>e.unitId===id&&e.type===k)))live(id)?ev.some(e=>e.unitId===id&&['shield','power','ready'].includes(e.type))&&crew.cheer(id,first):brace(root(id),t+380*K,K)
  }else if(entries.size){
   first=t
  }else if(performs&&from&&shoves.length&&!TOGETHER.has(style)){
   first=crew.act(main,t,{from,to:far.slice(0,1),K,gesture:motive.gesture||'reel',prop:null})
   if(ROPE.has(style)&&far[0])thread(chest(from),chest(far[0]),Math.max(t,first-150*K),130*K,'#c79a5b',{lift:.05})
   const end=shove(first);if(ROPE.has(style))first=end
  }else if(shoves.length&&!TOGETHER.has(style)){
   raise(el,t,200*K,K);if(from&&ROPE.has(style)&&far[0])thread(chest(from),chest(far[0]),t+60*K,130*K,'#c79a5b',{lift:.05})
   first=t+180*K;const end=shove(first);if(ROPE.has(style))first=end
  }else if(TOGETHER.has(style)&&(walks.length||shoves.length)){
   if(shoves.length)shove(walks.length?walked-360*K:t);first=walks.length?walked:t+360*K
  }else if(walks.length)first=walked
  else if(performs&&['play','basic'].includes(type)&&from)first=crew.act(main,t,{from,to:far.slice(0,5),K,...motive})
  else if(['play','basic'].includes(type)&&from){
   raise(el,t,240*K,K)
   far.slice(0,5).forEach(p=>type==='basic'&&command.action==='handoff'?shot(chest(from),chest(p),t+100*K,190*K,'robots'):thread(chest(from),chest(p),t+90*K,190*K,SHOT_INK[faction(was(main)?.characterId||now(main)?.characterId)]||JADE,{width:3.6}))
   first=t+280*K
  }else if(type==='structure'||type==='end'||type==='thaw'||type==='remote')first=Math.max(ruled,ev.some(e=>MARKS[e.type]||e.type==='chillDecay')?160*K:0)
  else first=0
  for(const p of declared){
   const there=E.units(prev).concat(E.units(next)).find(u=>u.position&&Math.hypot(xy(u.position).x-p.x,xy(u.position).y-p.y)<1)
   aim(p,opened+60*K,first,there&&there.team===was(main)?.team?AID:BRICK)
  }
 }
 if(shoves.length&&!shoved)shove(first)
 if(after.length){const start=Math.max(first,t)+(retreat?60:230)*K;for(const m of after)go(m,start,false)}
 // A set trap closes on the foot that comes down in it, whoever sent it there.
 for(const v of traps){
  const step=arrivals.get(v.unitId)?.find(p=>Math.hypot(p.x-v.at.x,p.y-v.at.y)<3),when=step?.when??(entries.has(v.unitId)?landed:Math.max(first,t))
  tail=Math.max(tail,perform(v,when-v.lead*K,K))
  if(v.hit)land([v.hit],when,{x:0,y:-1},true,'squirrels',null,0,true)
 }

 // 4. Everything the order left behind arrives with its blow, never before it.
 const when=id=>contact.get(id)??first
 const sounds=new Set();let raised=0
 for(const e of ev){
  const p=now(e.unitId)?.position||e.position,time=when(e.unitId)
  if(cast(e.unitId)&&spell.tells.has(e.type)){if(SOUNDS[e.type]&&!sounds.has(e.type)){sounds.add(e.type);at(time,()=>sound(SOUNDS[e.type]))}if(['heal','power','ready'].includes(e.type)&&e.unitId!==main&&live(e.unitId))crew.cheer(e.unitId,time+60);continue}
  const drawn=(type,n)=>crew?.mark(type,xy(p),time,n)||MARKS[type]?.(xy(p),time,n)
  if(MARKS[e.type]&&p)drawn(e.type,e.amount)
  if(e.type==='shatter'&&p)drawn('thaw')
  if(['heal','power','ready','evolve'].includes(e.type)&&e.unitId!==main&&p&&live(e.unitId))crew.cheer(e.unitId,time+60)
  if(['shieldBroken','shieldRemoved'].includes(e.type)&&p&&!blows.some(b=>b.unitId===e.unitId&&b.absorbed))crew?.mark('break',xy(p),time)||plates(xy(p),time,true)
  if(e.type==='build'&&p&&live(e.unitId)){const begin=Math.max(0,time-200*K)+140*raised++,up=crew.build(e.unitId,begin,K);ripple(xy(p),begin,1.3);animate(holderOf(dom(e.unitId)),[{opacity:0},{opacity:0,offset:.8},{opacity:1}],{duration:up,fill:'backwards'})}
  else if(e.type==='build'&&p&&root(e.unitId)){const b=root(e.unitId),v=xy(p);ripple(v,Math.max(0,time-200*K),1.3);animate(b.querySelector('.ff-token'),[{opacity:0},{opacity:1}],{delay:Math.max(0,time-200*K),duration:90,fill:'backwards'});act(b,[{transform:'translate(0,18px)',filter:INKED,opacity:0,easing:STRIKE},{transform:'translate(0,0)',filter:INKED,opacity:1,offset:.6,easing:SETTLE},{transform:'translate(0,0)',filter:'none',opacity:1}],Math.max(0,time-200*K),TIME.deploy,'backwards');animate(holderOf(dom(e.unitId)),[{opacity:0},{opacity:0}],{duration:time+100*K})}
  if(SOUNDS[e.type]&&!sounds.has(e.type)){sounds.add(e.type);at(time+(e.type==='ko'?120:0),()=>sound(SOUNDS[e.type]))}
 }
 const healed=e=>{const p=now(e.unitId)?.position;return p&&xy(p)},mended=ev.filter(e=>e.type==='heal')
 tally(mended.filter(e=>!cast(e.unitId)),healed,first+60)
 for(const e of mended)if(cast(e.unitId))tally([e],healed,spell.wide?contact.get(e.unitId):first+60)
 // An order can hurt its own caster; that number arrives with the order.
 const own=ev.filter(e=>e.type==='damage'&&e.unitId===e.sourceId)
 for(const e of own){const p=seat(e.unitId,e);if(p&&now(e.unitId)?.position)live(e.unitId)?crew.hit(e.unitId,xy(p),when(e.unitId),{x:0,y:0},{by:now(e.unitId).characterId}):wound(root(e.unitId),{x:0,y:-1},when(e.unitId))}
 tally(own,e=>{const p=seat(e.unitId,e);return p&&xy(p)},first)
 let end=Math.max(first,...contact.values(),...[...all.values()].flat())
 // One hush from the first blow until the last number is gone, never one per blow.
 const party=run.party
 if(party){
  at(Math.min(...ev.filter(e=>e.type==='damage'&&e.amount).map(e=>when(e.unitId))),()=>hush(party))
  at(end+NUMBER_LIFE,unhush)
 }

 // 5. Hold the old marks, looks and figures until those moments.
 for(const [id,old] of past.marks)hold(id,old,when(id.replace(/^(unit|building)-/,'')))
 for(const u of E.units(next)){const o=prev.units[u.id];if(o?.position&&u.position)chillLook(root(u.id),E.frozen(prev,o),E.frozen(next,u),E.key(u.position),when(u.id))}
 for(const e of ev.filter(e=>e.type==='ko'||e.type==='buildingDestroyed')){
  const id=dom(e.unitId),o=was(e.unitId),hits=ev.filter(b=>b.type==='damage'&&b.unitId===e.unitId)
  const p=hits.at(-1)?.position||e.position||o?.position||(entries.has(e.unitId)&&command.hex)
  if(!p||!o)continue
  const spot=xy(p),times=all.get(e.unitId)||[when(e.unitId)]
  if(o.isBuilding&&live(e.unitId)){
   // Taken down by its owner it packs itself away; a spent decoy falls after its bite.
   const down=type==='structure'&&command.action==='dismantle',last=times.at(-1)+(beats.some(b=>b.source===e.unitId)?430*K:0)
   fall(null,past.marks.get(id),spot,spot,times,K,false);down?crew.fold(e.unitId,last,K):crew.fall(e.unitId,last,K);continue
  }
  if(!o.isBuilding&&live(e.unitId)){
   const last=times.at(-1),start=o.position?xy(o.position):spot
   if(!doomed.has(e.unitId)&&Math.hypot(spot.x-start.x,spot.y-start.y)>2)crew.shove(e.unitId,[start,spot],Math.max(0,last-150*K),Math.max(60,Math.min(last,150*K)))
   fall(null,past.marks.get(id),start,spot,times,K,false,doomed.get(e.unitId));crew.fall(e.unitId,last,K);continue
  }
  let body=past.bodies.get(id)
  // A lethal entry has no DOM figure either before or after this order.
  // Draw the same rig solely in the transient effects plane.
  if(!body&&entries.has(e.unitId)){
   const front=faces(o)
   body=make('g',{class:front?'unit rival':'unit'})
   drawActor(body,{u:o,front,left:[],right:[]})
  }
  if(!body)continue
  const figure=fall(body,past.marks.get(id),o.position?xy(o.position):spot,spot,times,K,!o.isBuilding&&E.frozen(prev,o),doomed.get(e.unitId))
  if(entries.has(e.unitId))rise(figure,null,spot,0,now(e.unitId)?.deployments>1)
  for(const time of times)wound(figure,{x:0,y:-1},time)
 }
 told.add(next.events)
 // Cues keep the animation clock, this timer keeps the wall clock. After a stall
 // or a spell in the background, let the order finish before tidying up.
 const r=run;let patience=6
 const tidy=()=>{if(run!==r)return;r.cues.size&&patience--?setTimeout(tidy,500):(route?.reach(Infinity),reset(true))}
 setTimeout(tidy,Math.max(Math.max(end,t)+1600,tail+60))
 return Math.round(end)
}
