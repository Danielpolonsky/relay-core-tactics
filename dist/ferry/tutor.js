// Wick, the ferry glove and the sailcloth over the card tray.
// This file only draws. It is given the position and a pause button, and nothing
// that could give an order: it never taps, selects, drags or advances anything.
// Listeners below only watch, so the glove can step aside for a real hand.
import {key,CA,CH,activeUltimate} from '../engine.js'
import {plan,opened} from '../onboarding.js'
import {lamp} from './crew/live.js'

const $=s=>document.querySelector(s),TAU=Math.PI*2
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),span=(t,a,b)=>clamp((t-a)/(b-a))
const ease=x=>.5-.5*Math.cos(Math.PI*x),out=x=>1-(1-x)**3,back=(x,k)=>1+(k+1)*(x-1)**3+k*(x-1)**2,mix=(a,b,u)=>a+(b-a)*u

// ---- Artwork -----------------------------------------------------------------
// Each piece of Wick on his 600 by 720 sheet: picture, left, top, width, height.
const WICK=[
 ['tubBack','ferry/tutor/wick-tubback.webp',116,479.2,368,81.6],
 ['body','ferry/tutor/wick-body.webp',138.4,349.6,324.8,212.8],
 ['head','ferry/tutor/wick-head.webp',136,13.6,328,342.4],
 ['eyes','ferry/tutor/wick-eyes.webp',212,202.4,176,94.4],
 ['happy','ferry/tutor/wick-eyeshappy.webp',209.6,208,180.8,92.8],
 ['tub','ferry/tutor/wick-tub.webp',102.4,509.6,394.4,172],
 ['grip','ferry/tutor/wick-grip.webp',132,396,74.4,174.4],
 ['arm','ferry/tutor/wick-arm.webp',376,190.4,160,276.8]
]
const GLOVE='ferry/tutor/glove.webp'
const CLOTH={cloth:'ferry/tutor/cloth.webp',roll:'ferry/tutor/roll.webp',rod:'ferry/tutor/rod.webp',sign:'ferry/tutor/sign.webp',open:'ferry/tutor/sign-open.webp'}
const PAPER={small:'ferry/tutor/bubble.webp',wide:'ferry/tutor/bubble-wide.webp',tag:'ferry/tutor/tag.webp'}
const place=([name,src,x,y,w,h])=>`<img data-part="${name}" alt="" draggable="false" src="${src}" style="left:${x/6}%;top:${y/7.2}%;width:${w/6}%;height:${h/7.2}%">`

// ---- What Wick says ------------------------------------------------------------
// Every gesture has its own instruction. The words come first and stay until the
// order has been given; the glove only joins in once they are up. Lines with a
// hold are short thoughts of their own, said once before anything is asked.
const strong=t=>'<b>'+t+'</b>'
const cardName=(s,id)=>CA[s.cardInstances[id]?.definitionId]?.name||'this card'
const named=(s,t)=>strong(t.card?cardName(s,t.card):CH[s.units[t.unit||t.reserve].characterId].name)
const from=(s,p)=>named(s,p.gesture.from),to=(s,p)=>named(s,p.gesture.to)
const LINES={
 welcome:{hold:2300,small:true,wave:true,html:()=>'Welcome to<strong>Relay!</strong>'},
 hold:{hold:3800,html:()=>`Hold any card or crew to read it. Now ${strong('win this battle!')}`},
 deploy:{html:(s,p)=>`Deploy ${from(s,p)} to a highlighted tile to start your attack.`},
 join:{html:(s,p)=>`Add ${from(s,p)} to the fight. Deploy on any highlighted tile.`},
 back:{html:(s,p)=>`Deploy ${from(s,p)} again. Another knockout is permanent.`},
 energy:{html:()=>`You’re out of ${strong('energy!')}<p>Press <i class="tutor-tag">End Turn</i> to get more.</p>`},
 moved:{html:()=>`Done for now? Press <i class="tutor-tag">End Turn</i> so your crew can act again.`},
 end:{html:()=>`Ready? Press <i class="tutor-tag">End Turn</i> to refill your energy.`},
 move:{html:(s,p)=>`Defeat ${strong(foe(s))} to win! Move ${from(s,p)} closer, to the bright tile.`},
 closer:{html:(s,p)=>`Attacks only reach nearby tiles. Move ${from(s,p)} closer.`},
 attack:{html:(s,p)=>`${to(s,p)} is in range. Drag ${from(s,p)} onto ${to(s,p)} to attack.`},
 strike:{html:(s,p)=>`Hit the general! Attack ${to(s,p)} with ${from(s,p)}.`},
 finish:{html:(s,p)=>`${to(s,p)} is almost beaten. Attack with ${from(s,p)} to win!`},
 shared:{html:(s,p)=>`Action cards cost energy too. Play ${from(s,p)} on ${to(s,p)} for big damage.`},
 personal:{html:(s,p)=>`Only ${strong(CH[s.units[p.actor].characterId].name)} can use ${from(s,p)}. Play it on ${to(s,p)} for a shield.`},
 card:{html:(s,p)=>`${from(s,p)} can reach ${to(s,p)}. Play it for damage.`},
 user:{html:(s,p)=>`Who will use this card? Tap ${named(s,{unit:p.actor})}.`},
 target:{html:(s,p)=>p.gesture.to.unit?`Now tap ${to(s,p)} as the target.`:'Now tap the bright tile.'},
 general:{html:s=>`Use ${strong(CH[own(s).characterId].ability.name)}. Your general powers up one of your crew.`},
 friend:{html:(s,p)=>`Choose ${named(s,p.then[0])}: 1 shield, and +1 damage on the next hit.`},
 boosted:{html:(s,p)=>`${from(s,p)} is powered up! Attack ${to(s,p)} before your turn ends.`},
 cycle:{html:(s,p)=>`${strong(CH[CA[s.cardInstances[p.gesture.from.card].definitionId].actor].name)} isn’t in play. Drag ${from(s,p)} to ${strong('Cycle')} for a new card.`},
 swap:{html:()=>`Tap ${strong('Cycle')}. You get one free swap each turn.`},
 build:{html:(s,p)=>`Build a ${from(s,p)} beside ${named(s,{unit:p.actor})}. It gives crew shields from next turn.`},
 ultimate:{html:()=>`Your ${strong('ultimate')} is ready! Tap the bright meter to open it.`},
 mark:{html:(s,p)=>`Choose ${named(s,p.then[0])} for two free moves and attacks next turn.`},
 announce:{html:()=>`Tap ${strong('Announce')} to lock in your choice.`},
 overdrive:{hold:3800,html:s=>`${strong('Overdrive')} is on! ${named(s,{unit:charged(s).id})} can move twice and attack twice.`}
}
const generalOf=(s,t)=>Object.values(s.units).find(u=>u.isGeneral&&u.team===t)
const own=s=>generalOf(s,'S'),foe=s=>CH[generalOf(s,'N').characterId].name,charged=s=>Object.values(s.units).find(u=>activeUltimate(s,u))

// ---- Real things on screen --------------------------------------------------------
const BUTTONS={end:'#end-turn',general:'#general-command',ultimate:'#ult-own',announce:'#ult-announce',cycle:'#cycle-side'}
function element(t){
 if(t.unit)return $('[id="unit-'+t.unit+'"] .unit-hit')
 if(t.reserve)return $('[data-deploy-pick="'+t.reserve+'"] .crew-face')
 if(t.card)return $('#hand [data-card="'+t.card+'"]')
 if(t.hex)return $('#tiles [data-hex="'+key(t.hex)+'"]')
 return $(BUTTONS[t.button])
}
function spot(t){
 const el=t&&element(t),r=el?.getBoundingClientRect()
 if(!r?.width||!r.height)return null
 // The Cycle bag is painted wider than its button.
 return {x:r.left+r.width/2,y:r.top+r.height*(t.card?.42:.5),r}
}

// ---- Pulses on the thing itself ------------------------------------------------------
// Fill, brightness and colour only. Never an outline around it.
const NS='http://www.w3.org/2000/svg'
const marks=new Set()
function wash(shape,name){
 const next=shape.nextElementSibling
 if(next?.classList.contains('tutor-wash')){marks.add(next);return next}
 const copy=document.createElementNS(NS,'path')
 copy.setAttribute('d',shape.getAttribute('d'));copy.setAttribute('class','tutor-wash '+name);copy.setAttribute('aria-hidden','true')
 shape.after(copy);marks.add(copy);return copy
}
// The largest painted panel in a sign is its face.
const faces=new WeakMap()
function face(sign){
 let best=sign&&faces.get(sign),area=0
 if(best&&sign.contains(best))return best
 best=null
 for(const p of sign?.querySelectorAll('path[fill]:not([fill=none]):not(.tutor-wash)')||[]){const b=p.getBBox(),a=b.width*b.height;if(a>=area*.94){best=p;area=Math.max(area,a)}}
 if(best)faces.set(sign,best)
 return best
}
function light(t,want){
 if(t.unit){want.units.add(t.unit);const el=document.getElementById('unit-'+t.unit);if(el)want.els.add(el);return}
 if(t.hex){const cell=$('#tiles [data-wrap="'+key(t.hex)+'"] .ff-cell');if(cell)want.els.add(wash(cell,'tutor-tile'));return}
 if(t.reserve||t.card){const el=element(t);if(el)want.els.add(el);return}
 if(t.button==='ultimate'||t.button==='announce'){const el=element(t);if(el)want.els.add(el);return}
 const sign={end:'#ferry-dock .endTurn',general:'#ferry-dock .general',cycle:'#ferry-cycle .cmd'}[t.button]
 const panel=face($(sign));if(panel)want.els.add(wash(panel,'tutor-sign'))
}

// The glove's way. A wide throw arcs over the board. A steep one only bows, so it
// never doubles back.
function curve(from,to,k,w){
 const reach=Math.hypot(to.x-from.x,to.y-from.y),side=Math.abs(to.x-from.x),lift=Math.min(side*.55,150*k),bow=side<70*k?(to.x<w*.3?1:-1)*Math.min(reach*.16,46*k):0
 const bend={x:(from.x+to.x)/2+bow,y:bow?(from.y+to.y)/2:Math.max(40,Math.min(from.y,to.y)-lift)}
 return v=>({x:(1-v)**2*from.x+2*v*(1-v)*bend.x+v*v*to.x,y:(1-v)**2*from.y+2*v*(1-v)*bend.y+v*v*to.y})
}
// How long an instruction has been on screen before the glove sets off. A slow
// phone counts only what it really drew.
const LEAD=800

export class Tutor{
 constructor({pause}){
  this.pause=pause
  this.held=false;this.still=0;this.said=new Set();this.talk=null;this.view=null
 }
 // Built for the first lesson, so other matches never fetch the artwork.
 build(){
  const root=this.root=document.createElement('aside')
  root.id='tutor';root.hidden=true
  root.innerHTML=`<svg class="tutor-trail" aria-hidden="true"></svg>
  <div class="tutor-wick" aria-hidden="true"><svg class="tutor-ripple"></svg><div class="tutor-rig">${WICK.map(place).join('')}</div></div>
  <div class="tutor-bubble" role="status" data-user-text><img alt="" src="${PAPER.wide}"><img alt="" src="${PAPER.small}"><div></div></div>
  <img class="tutor-hand" alt="" draggable="false" src="${GLOVE}">
  <button type="button" id="tutor-pause" aria-label="Pause training"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 4v12M14 4v12"/></svg></button>`
  document.body.append(root)
  this.wick=root.querySelector('.tutor-wick');this.bubble=root.querySelector('.tutor-bubble');this.hand=root.querySelector('.tutor-hand')
  this.trail=root.querySelector('.tutor-trail');this.ripple=root.querySelector('.tutor-ripple')
  this.parts=Object.fromEntries([...root.querySelectorAll('[data-part]')].map(i=>[i.dataset.part,i]))
  this.art=[...root.querySelectorAll('img')]
  root.querySelector('#tutor-pause').onclick=this.pause
  // Watching only. No listener here stops, changes or creates an event.
  const watch={capture:true,passive:true}
  // After a drag the board keeps pointerup to itself, so the release of the
  // pointer is watched too. Without it the glove would never come back.
  const down=()=>{this.held=true;this.touched()},up=()=>{if(this.held){this.held=false;this.touched()}}
  addEventListener('pointerdown',down,watch)
  for(const end of ['pointerup','pointercancel','lostpointercapture','touchend','touchcancel','mouseup'])addEventListener(end,up,watch)
  addEventListener('blur',()=>{this.held=false},watch);addEventListener('keydown',()=>this.touched(),watch)
  addEventListener('resize',()=>{this.size=null},watch)
 }
 get active(){return !!this.root&&!this.root.hidden}
 get now(){return performance.now()}
 get calm(){return document.body.classList.contains('reduced-motion')||matchMedia('(prefers-reduced-motion: reduce)').matches}
 // A real finger always comes first. The glove leaves and waits for a pause.
 // The instruction stays: it is still what there is to do.
 touched(){
  if(!this.active)return
  this.still=this.now
  if(this.talk?.line.hold&&this.now-this.talk.at>350)this.talk.leave??=this.now
 }
 reset(){this.said.clear();this.talk=null;this.opening=null;this.lifted=false;this.mark=null;this.nudging=false}
 // Called after every repaint with the live position and the current selection.
 show(view){
  const {state,n,events}=view
  if(!this.root)this.build()
  const first=this.root.hidden
  this.root.hidden=false;this.view=view
  document.body.classList.toggle('tutor-first',!opened(n).cards);document.body.classList.toggle('tutor-basic',!opened(n).more)
  this.tray()
  const mark=n+':'+events.length+':'+state.activeTeam+':'+state.phase
  if(mark!==this.mark){
   this.mark=mark;this.plan=view.free?plan(state,n,events):null;this.still=this.now;this.nudging=false;this.settle=this.now+(first?900:650)
   // The order is given, so its words have done their work.
   if(this.talk)this.talk.leave??=this.now
  }
  if(!this.frame)this.loop()
  this.glow()
 }
 hide(){
  if(this.active){this.root.hidden=true;this.paint([])}
  cancelAnimationFrame(this.frame);this.frame=0;this.view=null;this.mark=null;this.talk=null
  lamp.tone=null
 }
 leave(){
  this.hide();this.reset()
  document.body.classList.remove('tutor-first','tutor-basic')
  this.cover?.remove();this.cover=null
  const hand=$('#hand');if(hand)hand.inert=false
 }

 // ---- The sailcloth over the action cards -------------------------------------
 tray(){
  const {n,events}=this.view,hand=$('#hand'),shut=!opened(n).cards
  hand.inert=shut
  const reveal=n===2&&!events.length&&!this.lifted
  if(!shut&&!reveal&&!this.opening){this.cover?.remove();this.cover=null;return}
  if(!this.cover){
   const c=this.cover=document.createElement('div')
   c.id='tutor-cover'
   c.innerHTML=`<div class="tc-back"></div><div class="tc-cloth"><img alt="" src="${CLOTH.cloth}"></div><img class="tc-roll" alt="" src="${CLOTH.roll}"><img class="tc-rod" alt="" src="${CLOTH.rod}">
   <div class="tc-sign"><img alt="" src="${CLOTH.sign}"><span data-user-text><b>Action cards</b><small>unlock next battle</small></span></div>`
   // The cloth is a shut door, not a guide: tapping it only makes the sign swing.
   c.addEventListener('pointerdown',()=>{if(!this.calm&&!this.opening)c.querySelector('.tc-sign').animate([{transform:'rotate(0)'},{transform:'rotate(-1.6deg)'},{transform:'rotate(1.2deg)'},{transform:'rotate(0)'}],{duration:380,easing:'ease-out'})})
   $('#app').append(c)
  }
  if(this.cover.parentNode!==$('#app'))$('#app').append(this.cover)
  if(reveal&&!this.opening){this.opening={at:0,last:this.now};this.lifted=true;new Image().src=CLOTH.open}
 }
 drawCover(t){
  // A shut cloth only has to follow the tray. Look for that now and then.
  const c=this.cover;if(!c||!this.opening&&c.style.width&&this.size&&this.tick&7)return
  const hand=$('#hand').getBoundingClientRect(),app=$('#app').getBoundingClientRect()
  if(!hand.width){c.style.visibility='hidden';return}
  // On a wide screen the tray sits beside the board, so the cloth hangs from the dock.
  const dock=$('#ferry-dock')?.getBoundingClientRect(),{left,width}=dock?.width?dock:app,k=Math.min(width/390,1.5)
  const top=hand.top-3*k,height=Math.max(app.bottom-top,hand.height+10)
  c.style.cssText=`left:${left-app.left}px;top:${top-app.top}px;width:${width}px;height:${height}px;--k:${k}`
  if(!this.opening)return
  const u=this.calm?span(t,1200,1201):span(t,900,2500),q=s=>c.querySelector(s)
  const lift=ease(span(u,.14,.9)),drop=span(u,.3,.95)
  c.classList.toggle('opening',u>0)
  if(u>0){
   q('.tc-sign img').src=CLOTH.open;q('.tc-sign small').textContent='unlocked!'
   q('.tc-back').style.height=q('.tc-cloth').style.height=(1-lift)*100+'%'
   q('.tc-roll').style.top=`calc(${(1-lift)*100}% - ${20*k}px)`;q('.tc-roll').style.opacity=lift>.01?1:0
   q('.tc-rod').style.transform=`translateY(${-span(u,.9,1)*18}px)`;q('.tc-rod').style.opacity=1-span(u,.9,1)
   q('.tc-sign').style.transform=`translateY(${drop*drop*190*k}px) rotate(${drop*7}deg)`
  }else if(t>600&&!this.calm)c.style.transform=`translateX(${Math.sin(t*.07)*1.6}px)`
  if(u>=1){this.opening=null;c.remove();this.cover=null;this.still=this.now;this.settle=this.now+350}
 }

 // ---- Every frame ---------------------------------------------------------------
 loop(){this.frame=requestAnimationFrame(()=>{this.frame=0;if(!this.view)return;this.draw();this.loop()})}
 draw(){
  const t=this.now,{state,ui}=this.view
  this.root.style.visibility=this.view.turned()?'hidden':''
  if(this.cover){
   // A slow first frame after loading must not swallow the reveal.
   const o=this.opening;if(o){o.at+=Math.min(60,t-o.last);o.last=t}
   this.drawCover(o?.at||0)
  }
  const ready=this.plan&&!this.opening&&!this.view.paused()&&t>this.settle&&this.art.every(i=>i.complete)
  const u=ui(),idle=t-Math.max(this.still,this.settle),p=this.plan
  if(ready&&!p.guided&&!this.nudging&&!this.held&&idle>(state.players.S.energy?7000:2400))this.nudging=true
  // Words first, then the glove. A gesture is never shown without its instruction.
  const intro=ready&&!this.talk&&!this.said.has(p.intro)&&p.intro
  if(intro){this.said.add(intro);this.speak(intro,t)}
  if(!this.talk?.line.hold){
   const want=ready&&(p.guided||this.nudging)?this.cue(u):null
   if(want&&!this.talk)this.speak(want,t)
   else if(this.talk&&!want)this.talk.leave??=t
   else if(want&&want!==this.talk.say&&!this.talk.leave)this.speak(want,t,this.talk.at)
  }
  this.drawWick(t)
  const talk=this.talk,told=talk&&!talk.line.hold&&!talk.leave&&talk.read>LEAD
  this.drawHand(ready&&told&&!this.held&&idle>600?this.step(u):null,t)
  // Re-light after the board or the hand has been redrawn underneath.
  if(!(this.tick=(this.tick||0)+1&7))this.glow()
 }
 // The instruction for what comes next, given what is already selected.
 cue(ui){
  const p=this.plan,next=this.step(ui)
  if(!next&&!p.guided)return null
  if(next&&next!==p.gesture){
   if(p.id==='general')return 'friend'
   if(p.id==='ultimate')return ui.aimed?'announce':'mark'
   if(p.id==='cycle')return 'swap'
   if(p.gesture.from?.card)return ui.actor?'target':'user'
  }
  return p.say==='deploy'&&Object.values(this.view.state.units).some(u=>u.team==='S'&&!u.isGeneral&&u.position)?'join':p.say
 }
 speak(say,t,since){
  const line=LINES[say],box=this.bubble,words=box.lastElementChild
  this.talk={say,line,at:since??t,since:t,read:0,last:t,spot:this.talk?.spot}
  // Both papers are in the initial artwork check. Changing src here can
  // make that check fail on the next frame and restart the same cue forever.
  box.classList.toggle('small',!!line.small)
  words.innerHTML='<div>'+line.html(this.view.state,this.plan)+'</div>'
  this.fit=null;this.glow()
 }
 // Which part of the order comes next, given what is already selected.
 step(ui){
  const p=this.plan,g=p.gesture,tap=to=>({type:'tap',to})
  // Something else is picked up. Leave the player to it, then offer the start again.
  const later=this.now-Math.max(this.still,this.settle)>4200?g:null
  if(p.id==='end')return g
  if(p.id==='ultimate'){if(!ui.aiming)return g;return tap(p.then[ui.aimed?1:0])}
  if(p.id==='general'&&ui.mode==='general')return tap(p.then[0])
  if(!ui.busy)return g
  if(g.from?.reserve)return ui.mode==='deploy'&&ui.actor===g.from.reserve?tap(g.to):later
  if(g.from?.unit)return ui.mode==='step'&&ui.actor===g.from.unit?tap(g.to):later
  if(g.from?.card&&ui.card===g.from.card)return p.id==='cycle'||ui.actor?tap(g.to):tap({unit:p.actor})
  return later
 }
 glow(){
  const p=this.plan
  if(!p||!this.view||this.opening||this.view.paused()||this.now<this.settle)return this.paint([])
  // The thing lights up together with the words about it.
  const ui=this.view.ui(),next=this.talk&&!this.talk.line.hold&&!this.talk.leave&&this.step(ui)
  // Once the player has picked the piece up, only the destination still calls.
  this.paint(!next?[]:next===p.gesture?p.glow:p.id==='deploy'?p.glow.slice(1):[next.to])
 }
 paint(list){
  const want={units:new Set(),els:new Set()}
  for(const t of list)if(t)light(t,want)
  for(const el of this.lit||[])if(!want.els.has(el)){el.classList.contains('tutor-wash')?el.remove():el.classList.remove('tutor-lit')}
  for(const el of want.els)if(!el.classList.contains('tutor-wash'))el.classList.add('tutor-lit')
  // Everything that calls for a tap breathes together, however often it is redrawn.
  for(const el of want.els)for(const a of el.getAnimations?.()||[])if(a.animationName?.startsWith('tutor-'))a.startTime=0
  this.lit=want.els
  const calm=this.calm
  lamp.tone=want.units.size?id=>want.units.has(id)?calm?.24:.2-.18*Math.cos(performance.now()/1400*TAU):0:null
 }

 // ---- Wick -------------------------------------------------------------------------
 layout(){
  const w=innerWidth,h=innerHeight,b=$('#board').getBoundingClientRect(),d=$('#ferry-dock')?.getBoundingClientRect(),id=[w,h,b.left,b.width,d?.top].map(Math.round).join()
  if(this.size?.id===id)return this.size
  const k=clamp(Math.min(w/390,h/780),.78,1.3),phone=w<700
  this.fit=null
  return this.size={id,k,w,h,left:phone?0:Math.max(0,b.left),top:phone?Math.max(b.top,84*k):b.top+8,bottom:(phone&&d?.height?d.top:Math.min(b.bottom,h))-4}
 }
 // Where Wick and his words cover the least of what matters right now: never the
 // piece, its target or the glove's way there, and as few others as possible.
 berth(){
  const {k,w,left,top,bottom}=this.layout(),line=this.talk.line,box=this.bubble,words=box.lastElementChild,small=line.small
  const size=small?1:.62,W=162*k*size,H=194.4*k*size,bw=small?196*k:Math.min(262*k,w-left-W*.86-8)
  box.style.display='block';box.style.width=bw+'px';box.style.fontSize=(small?18.5:17.5)*k+'px'
  const bh=small?98*k:Math.max(76*k,words.firstElementChild.offsetHeight/.72),tall=Math.max(H*.94,bh)
  const x=left-(small?20:9)*k,bx=Math.min(x+(small?160*k:W*.9),w-bw-4)
  const at=y=>[{x:x+W*.16,y:y+tall-H*.92,w:W*.7,h:H*.86},{x:bx,y:y+tall-bh-(small?30*k:0),w:bw,h:bh}]
  const over=(a,b)=>Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y))/(b.w*b.h)
  const rival=generalOf(this.view.state,'N').id,busy=[],// A figure stands taller than the tile it can be tapped on.
  height=t=>t.unit?34*k:0,add=(r,cost,pad=0,up=0)=>{if(r?.width)busy.push([{x:r.left-pad,y:r.top-pad-up,w:r.width+2*pad,h:r.height+2*pad+up},cost])}
  for(const u of document.querySelectorAll('#tokens .unit,#building-tokens .building'))add(u.querySelector('.unit-hit,.building-hit')?.getBoundingClientRect()||u.getBoundingClientRect(),u.id==='unit-'+rival?300:30,0,34*k)
  for(const c of document.querySelectorAll('#ult-own,#ult-rival,#threat-toggle,#ferry-reserves,#undo,#ult-aim,#ult-announce,#turn-pill,#turn-recap'))add(c.getBoundingClientRect(),60)
  const p=!line.hold&&this.plan,g=p&&this.step(this.view.ui())
  if(p){
   for(const t of [...p.glow,...p.then||[]])add(spot(t)?.r,t.hex?14:400,2,height(t))
   for(const t of g?[g.from,g.to]:[])if(t)add(spot(t)?.r,4000,8*k,height(t))
   // The instruction to build names whoever the building goes beside.
   if(p.id==='build')add(spot({unit:p.actor})?.r,900,2,34*k)
   const a=g?.from&&spot(g.from),z=g&&spot(g.to)
   if(a&&z){const way=curve(a,z,k,w);for(let i=0;i<=12;i++){const q=way(i/12);busy.push([{x:q.x-9,y:q.y-9,w:18,h:18},90],[{x:q.x-4*k,y:q.y,w:62*k,h:(i%12?74:98)*k},i%12?45:400])}}
   else if(z)busy.push([{x:z.x-4*k,y:z.y,w:62*k,h:98*k},400])
  }
  const cost=y=>{const mine=at(y);return busy.reduce((n,[r,c])=>n+c*Math.min(1,over(mine[0],r)+over(mine[1],r)),0)+Math.abs(y-(this.talk.spot?.y??mix(top,bottom,.32)))*.03}
  let best=null
  for(let y=top;y<=bottom-tall;y+=6){const c=cost(y);if(!best||c<best.c)best={y,c}}
  const y=best?.y??top,[,b]=at(y)
  return {y,x,W,H,bw,bh,bx,wy:y+tall-H*.955,by:b.y,scale:size}
 }
 drawWick(t){
  const talk=this.talk,{wick,bubble}=this
  if(!talk){if(wick.style.display!=='none'){wick.style.display=bubble.style.display='none'}return}
  const {k}=this.layout(),{line}=talk,u=(t-talk.at)/1000,calm=this.calm
  if(line.hold&&t-talk.at>line.hold)talk.leave??=t
  const gone=talk.leave?(t-talk.leave)/1000:-1
  if(gone>.34||calm&&gone>=0){this.talk=null;this.settle=Math.max(this.settle,t-400);wick.style.display=bubble.style.display='none';return}
  // Measured when the words, the screen or what is picked up changes.
  if(!this.fit&&gone<0){const old=talk.spot;talk.spot=this.fit=this.berth();talk.was=old&&Math.abs(old.y-this.fit.y)>1?{y:old.y-this.fit.y,at:t}:null}
  const s=talk.spot;if(!s)return
  const slide=talk.was&&!calm?talk.was.y*(1-ease(span(t-talk.was.at,0,320))):0
  const leave=gone<0?0:ease(span(gone,0,.34)),K=k*s.scale,cheer=line.small
  wick.style.cssText=`display:block;left:${s.x}px;top:${s.wy+slide}px;width:${s.W}px;height:${s.H}px`
  const arrive=calm?1:back(span(u,0,cheer?.62:.42),1.1),settle=calm?0:Math.exp(-u*3.2)*Math.sin(u*11),bob=calm?0:Math.sin(u*2.1)*1.6
  const px=mix(-185*K,0,arrive)-leave*190*K,tilt=calm?0:(1-arrive)*-7+settle*4+Math.sin(u*2.1+.7)*1.1-leave*5
  wick.style.transform=`translate(${px}px,${bob}px) rotate(${tilt}deg)`
  const wave=line.wave&&!calm?span(u,.45,.7)*(1-span(u,1.9,2.2)):0,swing=Math.sin((u-.45)*TAU*2.1)*wave,part=this.parts
  part.arm.style.transform=`rotate(${swing*15+(1-wave)*(8+(calm?0:Math.sin(u*2)*2))}deg)`
  const nod=calm?0:Math.sin(u*2.1+1)*1.3+swing*2.2,head=`translateY(${calm?0:Math.sin(u*2.1+.5)*2*K*.27}px) rotate(${nod}deg)`
  const happy=line.wave&&u>.5&&u<2,blink=!calm&&!happy&&u%2.7>2.55
  part.head.style.transform=part.happy.style.transform=head
  part.eyes.style.transform=head+(blink?` translateY(${-112.6*K*.27}px) scaleY(.12)`:'');part.eyes.style.opacity=happy?0:1;part.happy.style.opacity=happy?1:0
  // Ripples on the river where his tub sits.
  const cx=300*.27*K,R=205*.27*K,amount=(1-leave)*span(u,.05,.4)
  let rings=`<ellipse cx="${cx}" cy="14" rx="${R*1.02}" ry="${8*K}" fill="#0d3136" opacity=".3"/>`
  if(!calm)for(let i=0;i<3;i++){const v=(u*.38+i/3)%1;rings+=`<ellipse cx="${cx}" cy="15" rx="${R*(.95+v*.42)}" ry="${(6+v*7)*s.scale}" fill="none" stroke="#eafff2" stroke-width="${1.7-v}" opacity="${.62*(1-v)*Math.min(1,v*6)}" stroke-dasharray="34 9 60 14 22 11"/>`}
  this.ripple.style.cssText=`top:${(655-14)*.27*K-12}px;opacity:${amount}`;this.ripple.innerHTML=rings
  const pop=u-(cheer?.55:.24),fresh=(t-talk.since)/1000,swap=talk.since>talk.at&&!calm?.05*Math.sin(Math.PI*span(fresh,0,.26)):0
  const grow=calm?1:(back(span(pop,0,.3),cheer?1.7:.7)+swap)*(1-span(gone,0,.2)),el=bubble.style
  el.display='block';el.left=s.bx+'px';el.top=s.by+slide+'px';el.width=s.bw+'px';el.height=s.bh+'px'
  const clear=calm?1:span(pop,0,.1)*(1-span(gone,.06,.2));el.opacity=clear
  if(clear>.9&&talk.seen)talk.read+=Math.min(120,t-talk.last);talk.seen=clear>.9;talk.last=t;el.transform=`rotate(${calm?0:(1-grow)*-8+Math.sin(u*1.7)*.4}deg) scale(${Math.max(.01,grow)})`
 }

 // ---- The glove -------------------------------------------------------------------
 // A picture of a hand showing the order. The pieces themselves stay where they are.
 drawHand(g,t){
  const {hand,trail}=this,off=()=>{if(this.on){this.on=null;hand.style.opacity=0;trail.innerHTML=''}}
  const to=g&&spot(g.to),from=g?.from&&spot(g.from)
  if(!to||g.from&&!from)return off()
  const id=JSON.stringify(g)
  if(this.on?.id!==id)this.on={id,at:t}
  const {k,w,h}=this.layout(),u=(t-this.on.at)/1000,calm=this.calm
  if(this.size.trail!==w+','+h){this.size.trail=w+','+h;trail.setAttribute('viewBox',`0 0 ${w} ${h}`)}
  const near=p=>p.x>w*.72?14:-31
  // Come from the far side when the one acting stands where the palm would be.
  const beside=from&&from.x>to.x&&Math.hypot(from.x-to.x,from.y-to.y)<110*k,last=beside?34:near(to)
  const draw=(x,y,angle,opacity,press=0)=>{hand.style.opacity=opacity;hand.style.transform=`translate(${x}px,${y}px) rotate(${angle}deg) scale(${k*(1-press*.09)})`}
  const burst=(p,v)=>v<=0||v>=1?'':`<ellipse cx="${p.x}" cy="${p.y}" rx="${(8+30*out(v))*k}" ry="${(6+22*out(v))*k}" fill="#fff0b8" opacity="${(1-v)*.55}"/>`
  if(!from){
   if(calm){trail.innerHTML='';return draw(to.x,to.y,last,1)}
   const c=u%3.1,inn=out(span(c,0,.5)),gone=ease(span(c,2.3,2.75)),press=span(c,1.02,1.15)*(1-span(c,1.25,1.42)),bob=(1-span(c,.88,1))*span(c,.45,.55)*Math.abs(Math.sin((c-.45)*6.5))*7
   trail.innerHTML=burst(to,span(c,1.13,1.6))
   // It comes and goes beside the target: a long way in would cross the words.
   return draw(to.x+(1-inn)*10*k,to.y+((1-inn)+gone)*22*k+bob,last,span(c,0,.2)*(1-span(c,2.35,2.7)),press)
  }
  const reach=Math.hypot(to.x-from.x,to.y-from.y),at=curve(from,to,k,w)
  const path=(a,b,o)=>{
   let d='';for(let i=0;i<=26;i++){const q=at(mix(a,b,i/26));d+=(i?'L':'M')+q.x.toFixed(1)+' '+q.y.toFixed(1)}
   const e=at(b),f=at(b-.03),n=Math.atan2(e.y-f.y,e.x-f.x),tip=`M${e.x-14*k*Math.cos(n-.55)} ${e.y-14*k*Math.sin(n-.55)}L${e.x} ${e.y}L${e.x-14*k*Math.cos(n+.55)} ${e.y-14*k*Math.sin(n+.55)}`
   return `<g fill="none" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"><path d="${d}" stroke="#0f2a32" stroke-width="${7*k}" opacity=".45" stroke-dasharray="9 10" stroke-dashoffset="${-t*.03}"/><path d="${d}" stroke="#fff3cf" stroke-width="${3.6*k}" stroke-dasharray="9 10" stroke-dashoffset="${-t*.03}"/><path d="${tip}" stroke="#0f2a32" stroke-width="${7.5*k}" opacity=".45"/><path d="${tip}" stroke="#fff3cf" stroke-width="${4*k}"/></g>`
  }
  if(calm){trail.innerHTML=path(.06,.93,1);return draw(to.x,to.y,last,1)}
  const time=clamp(reach/330,.75,1.35),go=1.3,land=go+time,c=u%(land+1.7)
  const inn=out(span(c,0,.55)),gone=ease(span(c,land+.45,land+.95)),press=span(c,1,1.18)*(1-span(c,land+.02,land+.18)),v=ease(span(c,go,land)),p=at(v)
  const bob=(1-span(c,.9,1))*span(c,.5,.6)*Math.abs(Math.sin((c-.5)*6))*7
  trail.innerHTML=(c>.35&&c<land?path(clamp(v*.95),.04+ease(span(c,.35,.95))*.9,1-span(c,land-.15,land)):'')+burst(from,span(c,1.12,1.6))+burst(to,span(c,land,land+.5))
  draw(p.x+((1-inn)+gone)*10*k,p.y+((1-inn)+gone)*22*k+bob,mix(near(from)===14?-8:-30,last,v),span(c,.02,.25)*(1-span(c,land+.5,land+.9)),press)
 }
}
