// The light is purely visual. Native buttons, board hit areas, drag and hold all
// stay in control of the actual battle. Never synthesize a tap on a target.
import {key,CA,CH} from './engine.js'
import * as Focus from './focus.js'
export const battles=['First Battle','Reinforcements','Battle Tactics','Proving Ground']
const $=s=>document.querySelector(s)
const unit=id=>$('[id="unit-'+id+'"] .unit-hit')||$('[id="building-'+id+'"] .building-hit')||$('[data-deploy-pick="'+id+'"]')
const card=id=>$('#hand [data-card="'+id+'"]')
const tile=p=>$('[data-hex="'+key(p)+'"]')
const selectors={crew:'#return-status',end:'#end-turn',eye:'#threat-toggle',general:'#general-command',menu:'#menu',thaw:'#thaw-command',cycle:'#cycle-side',hand:'#hand',board:'#board'}
// Every instruction lights exactly the facts it names on the inspected card.
const row=(...names)=>names.map(n=>'.fd-sign [data-part="'+n+'"]')
const parts={
 health:row('health','move'),stats:row('attack','range'),
 basics:row('health','move','attack','range'),recruit:[...row('health','move','attack','range'),'.fd-ability'],
 passive:['.fd-ability'],status:['.fc-detail .fd-live .fc-notes'],lives:['.fc-detail .fd-status'],
 cost:['.fc-detail-portrait .ferry-face',...row('cost')],shared:row('cost','owner'),owner:row('owner'),
 effect:['.fc-detail .fc-rule',...row('target')],timing:[...row('owner'),'.fc-detail .fd-more']
}
// Live lessons show one line per tap. Which tap comes next is read from the order.
export function moment({expect,id,actorId,targetId,cues},ui){
 const {actor,card,mode}=ui
 if(!cues)return ''
 if(expect==='play'&&card===id)return cues.actor&&actor!==actorId?'actor':'aim'
 if(expect==='cycle')return card===id?'done':ui.cycling?'aim':'pick'
 if(expect==='ultimateSignal')return !ui.aiming?'pick':ui.aimed===targetId?'done':'aim'
 if(expect==='deploy')return mode==='deploy'&&actor===id?'aim':'pick'
 if(expect==='basic')return mode==='step'&&actor===actorId?'aim':'pick'
 return (expect==='general'||expect==='thaw')&&mode===expect?'aim':'pick'
}
function liveInstruction(spec,ui){
 if(ui.hint)return spec.hints[ui.hint-1]
 return spec.cues?.[moment(spec,ui)]||spec.text
}
export function instruction(spec,ui){
 const {step,actor,mode,hint}=ui
 if(ui.feedback)return ui.feedback
 if(ui.version===3)return liveInstruction(spec,ui)
 const text=spec.hints?.[hint-1]||spec.text
 if(spec.expect==='cycle'){
  if(ui.cycling)return (hint===spec.hints.length?'Tap Slipstream to trade it.':hint?text:'Choose the knocked-out crew member’s personal card to trade.')+' Tap Cancel to keep your hand.'
  if(ui.card){
   const name=CA[ui.cards[ui.card].definitionId].name
   if(hint===spec.hints.length)return ui.card===spec.id?'Tap Cycle to trade Slipstream now.':'Select Slipstream instead, then tap Cycle.'
   return (hint?text:'Find the knocked-out crew member’s personal card.')+' Cycle trades '+name+' immediately.'
  }
 }
 if(hint){
  if(step==='finish'&&hint===spec.hints.length&&mode==='step'&&actor==='S:sentinel')return 'Tap the enemy general to attack with Sentinel.'
  return text
 }
 if(step==='approach'&&mode==='step'&&actor===spec.actorId)return 'Move Kiro to an empty hex beside the enemy general for 1 energy. Tap Kiro to cancel.'
 if(step==='strike'&&mode==='step'&&actor===spec.actorId)return 'Tap the enemy general to attack with Kiro for 1 energy.'
 if(step==='deploy'&&mode==='deploy'&&actor===spec.id)return 'Choose an empty home hex to deploy Kiro for 2 energy.'
 if(spec.expect==='play'&&ui.card===spec.id){
  if(step==='cast')return 'Tap Kiro to shield him with Formation.'
  if(step==='charge')return 'Tap Kiro to receive Volt’s shield.'
  if(step==='build')return actor===spec.actorId?'Tap the empty hex between Ram and Mechanarch.':'Choose Ram to build the Pylon.'
 }
 return text
}
function targets(spec,ui){
 const {expect,id,actorId:a,focus:f,action}=spec
 if(spec.inspectId){const found=(parts[spec.part]||[]).map($).filter(Boolean);return found.length?found:[$('.fc-detail-body')]}
 if(spec.independent&&(!ui.hint||ui.hint<spec.hints.length))return []
 // Before anyone is selected, show both who acts and who or what it concerns.
 if(spec.lights&&!(ui.actor===a&&ui.mode==='step'))return spec.lights.map(x=>x.q===undefined?unit(x):tile(x))
 if(expect==='ultimateSignal')return {pick:[$('#ult-own')],aim:[unit(spec.targetId),$('[data-ult-pick="'+spec.targetId+'"]')],done:[$('#ult-announce')]}[moment(spec,ui)]
 if(spec.show&&ui.card===id)return [unit(spec.show)]
 if(ui.version===3&&expect==='general')return [ui.mode==='general'?unit(spec.targetId):$('#general-command')]
 if(expect==='deploy'){
  if(!id)return ui.mode==='deploy'?[...document.querySelectorAll('[data-hex].available')]:[...document.querySelectorAll('[data-deploy-pick].ready')]
  return ui.mode==='deploy'&&ui.actor===id?(spec.hexes||[]).map(tile):[unit(id)]
 }
 if(ui.step==='finish')return [unit(ui.mode==='step'&&ui.actor==='S:sentinel'?'N:matriarch':'S:sentinel')]
 if(expect==='basic'){
  if(a&&(a!==ui.actor||ui.mode!=='step'))return [unit(a)]
 }
 if(expect==='general')return ui.mode==='general'?Object.values(ui.units).filter(u=>u.position&&u.team==='S'&&!u.isGeneral).map(u=>unit(u.id)):[$('#general-command')]
 if(expect==='thaw'&&ui.mode!=='thaw')return ui.version===3?[$('#thaw-command'),unit(spec.targetId)]:[$('#thaw-command')]
 if(expect==='play'){
  if(ui.card!==id)return [card(id)]
  if(!ui.actor||ui.version===3&&a&&ui.actor!==a)return [unit(a)]
 }
 if(expect==='cycle')return ui.cycling||ui.card&&ui.card!==id?[card(id)]:[card(id),$('#cycle-side')]
 if((spec.hexes?.length&&expect!=='next')||f==='obstacle')return spec.hexes.map(tile)
 if(spec.targetId&&expect!=='next')return [unit(spec.targetId)]
 if(expect==='end'&&f!=='end')return [unit(f),$('#end-turn')]
 if(f==='energy')return [$('.f-energy-count')?.parentElement||$('#energy')]
 // The estimate is drawn on the board. Light it with the eye that shows it.
 if(ui.step==='threats')return [$('#board'),$('#threat-toggle')]
 // Both things the sentence says can be dragged.
 if(ui.step==='gestures')return [$('#board'),$('#hand')]
 if(selectors[f])return [$(selectors[f])]
 return [unit(f)||card(f)]
}
// A native button is a roomy tap area over a smaller painted sign. Light the
// sign's own outline, so its neighbours and the rail stay grey.
function painted(el){
 if(!el)return null
 let art=(el.querySelector('.f-energy-count')&&el)||el.querySelector(':scope>svg.lit-shape:not(.ult-hp)')
 // Cycle spreads well past its tap area while a card is over it.
 if(el.id==='cycle-side')art=$('#ferry-cycle .cmd')
 if(!art&&el.matches('.ferry-hit')){
  const b=box(el)
  art=[...document.querySelectorAll('.ferry-paint .cmd')].find(sign=>{
   const r=box(sign),x=r.left+r.width/2,y=r.top+r.height/2
   return r.width&&x>b.left&&x<b.right&&y>b.top&&y<b.bottom
  })
 }
 if(!art)return null
 const paths=Focus.inks(art),over=[]
 // A roof or badge painted after the sign hangs in front of it and stays grey.
 for(let g=art.closest('.f-command')?.nextElementSibling;g;g=g.nextElementSibling)over.push(...(g.matches('path,circle,rect')?Focus.inks({querySelectorAll:()=>[g]}):Focus.inks(g)))
 return paths.length?{...plate(art),paths,over}:null
}
// Everything else is lit to its own edge and corner. A card is its frame, a crew
// member their round portrait.
function trimmed(el){
 const face=el.querySelector('.crew-face')||el.querySelector('.ferry-card')||el,b=box(face),corner=getComputedStyle(face).borderTopLeftRadius
 return {x:b.left,y:b.top,w:b.width,h:b.height,r:(parseFloat(corner)||0)*(corner.includes('%')?b.width/100:1)}
}
// The board's canvas continues beneath the controls. Frame only the hexes.
function waters(){
 const r={left:Infinity,top:Infinity,right:-Infinity,bottom:-Infinity}
 for(const el of document.querySelectorAll('#tiles .ff-cell')){const b=el.getBoundingClientRect();r.left=Math.min(r.left,b.left);r.top=Math.min(r.top,b.top);r.right=Math.max(r.right,b.right);r.bottom=Math.max(r.bottom,b.bottom)}
 if(r.left>r.right)return $('#board').getBoundingClientRect()
 r.top-=(r.bottom-r.top)*.07
 return {...r,width:r.right-r.left,height:r.bottom-r.top}
}
// Neighbouring rows share one frame. Clip rows scrolled under the rail.
function facts(rects){
 const view=$('.fc-detail-body')?.getBoundingClientRect(),out=[]
 for(const r of rects.sort((a,b)=>a.top-b.top)){
  if(view){r.top=Math.max(r.top,view.top);r.bottom=Math.min(r.bottom,view.bottom)}
  if(r.bottom-r.top<4)continue
  const last=out.at(-1)
  if(last&&Math.abs(last.left-r.left)<2&&r.top-last.bottom<6)last.bottom=r.bottom
  else out.push({left:r.left,right:r.right,top:r.top,bottom:r.bottom})
 }
 return out.map(r=>({...r,width:r.right-r.left,height:r.bottom-r.top}))
}
export class Lantern{
 constructor({next,pause,hint}){
  this.root=document.createElement('aside')
  this.root.id='ferry-lesson'
  this.root.hidden=true
  this.root.innerHTML='<section><div class="lesson-kicker"><b data-user-text></b></div><div role="status" aria-atomic="true" id="lesson-task"></div><button type="button" id="lesson-next" aria-describedby="lesson-task"></button><button type="button" id="lesson-pause" aria-label="Pause training"></button></section>'
  document.body.append(this.root)
  this.chalk=document.createElementNS('http://www.w3.org/2000/svg','svg')
  this.chalk.setAttribute('class','chalk-drawing')
  this.chalk.setAttribute('aria-hidden','true')
  this.root.append(this.chalk)
  this.panel=this.root.querySelector('section')
  this.button=$('#lesson-next')
  this.button.onclick=()=>{
   if(this.spec?.expect==='next')next()
   else if(this.inspectTarget){
    const id=this.inspectTarget
    // Give the dialog a durable return target even if Inspect disappears.
    const source=card(id)||unit(id)?.closest('[role="button"],button')
    source?.focus({preventScroll:true})
    this.inspect(id)
   }
   else hint()
  }
  $('#lesson-pause').onclick=pause
  this.reflow=()=>{cancelAnimationFrame(this.frame);this.frame=requestAnimationFrame(()=>this.layout())}
  window.addEventListener('resize',this.reflow)
  window.addEventListener('scroll',this.reflow,true)
  document.fonts.ready.then(this.reflow)
 }
 // A required page and its instruction are one stack. Give the instruction its
 // own room, whatever its length, so it can never cover the card beneath it.
 room(){
  const host=document.documentElement.style
  if(this.spec?.inspectId&&!this.root.hidden)host.setProperty('--lesson-room',this.panel.offsetHeight+'px')
  else host.removeProperty('--lesson-room')
 }
 hide(){this.root.hidden=true;document.body.classList.remove('lesson-lit');Focus.dark('lesson');mark([]);document.documentElement.style.removeProperty('--lesson-room');clearTimeout(this.timer);this.spec=null;this.current=null}
 show(spec,ui){
  const changed=this.ui?.step!==ui.step||this.root.hidden
  const host=spec.inspectId&&$('#modal-root .painted-inspector[role="dialog"]')||document.body
  // Closing the sheet replaces its DOM. Reattach the same controls and handlers.
  if(this.root.parentElement!==host)host.append(this.root)
  this.spec=spec;this.ui=ui
  this.root.hidden=false
  const next=spec.expect==='next',hint=ui.hint
  this.root.toggleAttribute("data-detail",!!spec.inspectId)
  this.root.dataset.expect=spec.expect
  this.root.dataset.step=ui.step
  const inspect=spec.expect==='inspect'?spec.id:
   !next&&!spec.hints?.length&&(
    ['play','deploy'].includes(spec.expect)&&spec.id||
    spec.expect==='basic'&&spec.actorId)
  this.inspectTarget=inspect
  this.panel.querySelector('.lesson-kicker b').textContent=hint?'Hint '+hint+' of '+spec.hints.length:spec.title||battles[ui.n-1]
  const task=this.panel.children[1],cue=instruction(spec,ui)
  // Older lessons add a reason while nothing is selected. Live lessons say each thing once.
  const copy=spec.tip&&!hint&&!ui.feedback&&!ui.cycling&&!ui.card&&ui.mode!=='deploy'&&ui.mode!=='step'?cue+' '+spec.tip:cue
  const move=ui.step==='move'&&moment(spec,ui)==='aim'&&!ui.feedback&&!hint
  if(ui.version===3&&!spec.inspectId){
   if(task.getAttribute('aria-label')!==copy)chalkText(task,copy,move)
  }else{
   task.removeAttribute?.('aria-label')
   task.removeAttribute?.('data-move')
   if(task.textContent!==copy)task.textContent=copy
  }
  this.button.hidden=!next&&!inspect&&!spec.hints?.length
  this.button.toggleAttribute('data-begin',next&&ui.n===4)
  this.button.textContent=inspect?'Inspect':next?(ui.n===4?'Begin':'Next'):hint>=spec.hints?.length?'Show goal':'Hint'
  if(inspect){
   const name=ui.cards[inspect]?CA[ui.cards[inspect].definitionId].name:CH[ui.units[inspect]?.characterId]?.name
   this.button.setAttribute('aria-label',name?'Inspect '+name:'Inspect')
  }else this.button.removeAttribute('aria-label')
  if(changed&&spec.inspectId)this.button.focus({preventScroll:true})
  const group=targets(spec,ui).filter(Boolean)
  this.current={target:group[0]}
  this.room()
  if(spec.inspectId)for(const el of group.reverse())el.scrollIntoView({block:'nearest',behavior:'instant'})
  this.layout();this.reflow()
  clearTimeout(this.timer)
  this.timer=setTimeout(()=>{
   this.reflow()
   // A walk can outlast the panel transition. Re-measure after the actual
   // token lands, even when the browser throttles the animation in a tab.
   const current=this.current
   const token=current?.target?.closest('[id^="unit-"]')
   const motion=token?.getAnimations?.().filter(a=>Number.isFinite(a.effect?.getComputedTiming().endTime))
   if(motion?.length)Promise.allSettled(motion.map(a=>a.finished)).then(()=>{
    if(this.current===current)this.reflow()
   })
  },420)
 }
 layout(){
  if(!this.spec||this.root.hidden)return
  this.room()
  if(this.spec.inspectId){
   const margin=parseFloat(getComputedStyle(this.root).paddingTop)||0
   const sheet=$('.fc-detail')?.getBoundingClientRect()
   this.panel.style.top=Math.round(Math.max(margin,sheet?sheet.top-this.panel.offsetHeight-14:margin))+'px'
  }else {
   this.panel.style.removeProperty('top')
   const group=targets(this.spec,this.ui).filter(Boolean)
   placeNote(this.panel,group)
   drawChalk(this.chalk,this.panel,group,this.spec.action==='step'&&this.ui.actor?unit(this.ui.actor):null)
  }
  Focus.light('lesson',()=>{
   const scene=this.scene()
   document.body.classList.toggle('lesson-lit',!!scene&&this.spec.action!=='step')
   return scene
  })
 }
 // What stays in colour. A challenge greys nothing until its last hint.
 scene(){
  const {spec,ui}=this
  if(!spec||this.root.hidden)return null
  const list=targets(spec,ui).filter(Boolean),scene={rects:[],hexes:[],shapes:[],figures:[],others:[]}
  if(!list.length)return null
  if(spec.inspectId){
   const rows=list.map(el=>el.closest('.fd-sign dl>div')).filter(Boolean)
   mark(rows)
   // The scrolled part of a page never shows through its rail.
   // A lit row stays clear of the lines around it. training.css insets the
   // row's colour to match. Inset before facts() clips a half-scrolled row.
   scene.rects=list.flatMap(el=>{
    const inset=rows.includes(el)?3:0,r=edges(el)
    return facts([{left:r.left+inset,right:r.right-inset,top:r.top+inset,bottom:r.bottom-inset}])
   }).map(r=>({x:r.left,y:r.top,w:r.width,h:r.height,r:3}))
   // Inside the modal stacking context the lesson also sits under the veil.
   scene.rects.push(plate(this.panel))
   for(const el of list)if(el.matches('.ferry-face'))scene.rects.push(...Focus.seals(el,$('.fc-detail-body')))
   return scene
  }
  const stand=u=>{
   const token=document.getElementById('unit-'+u.id)||document.getElementById('building-'+u.id)
   if(!token||scene.figures.some(f=>f.token===token))return
   scene.figures.push({token})
  }
  for(const el of list){
   const token=el.closest('#tokens .unit,#building-tokens .building')
   if(token){const id=token.id.replace(/^(unit|building)-/,'');stand(ui.units[id]||{id})}
   else if(el.closest('[data-hex]'))scene.hexes.push(plate(el.closest('[data-hex]')))
   else if(el.id==='board'){const w=waters(),b=box(el),x=Math.max(0,b.left),right=Math.min(innerWidth,b.right);scene.rects.push({x,y:w.top,w:right-x,h:w.height+10,r:0})}
   else if(painted(el))scene.shapes.push(painted(el))
   else{
    scene.rects.push(trimmed(el),...Focus.seals(el))
    for(const badge of el.querySelectorAll('.lit-shape'))scene.shapes.push({...plate(badge),paths:Focus.inks(badge)})
   }
  }
  // Choosing where to go keeps whoever is going in colour too.
  if(!scene.figures.length&&scene.hexes.length&&ui.units[ui.actor]?.position)stand(ui.units[ui.actor])
  // During a movement lesson, leave the full planned and crossed route visible.
  // A trail left over from a walk must not light unrelated steps.
  if(scene.hexes.length&&spec.action==='step'&&ui.mode==='step')for(const cell of document.querySelectorAll('#tiles [data-walk] [data-hex]')){
   scene.hexes.push(plate(cell))
  }
  // Whoever stands close enough to overlap is drawn grey, in front or behind.
  const spots=[...scene.figures.map(f=>plate(f.token.querySelector('.unit-hit,.building-hit')||f.token)),...scene.hexes]
  if(spots.length)for(const token of document.querySelectorAll('#tokens>.unit')){
   if(scene.figures.some(f=>f.token===token))continue
   const b=plate(token.querySelector('.unit-hit')||token)
   if(spots.some(s=>Math.hypot(s.x+s.w/2-b.x-b.w/2,s.y+s.h/2-b.y-b.h/2)<s.w*2.6))scene.others.push({token})
  }
  scene.rects=scene.rects.filter(r=>r.w>8&&r.h>8)
  return scene
 }
}
// Keep the full instruction available to screen readers. On the field,
// separate the action from its explanation, using the lesson's live numbers.
export function chalkText(task,copy,move){
 const text=move?'Tap any lit hex':copy
 task.setAttribute('aria-label',copy)
 task.toggleAttribute('data-move',move)
 const [first,...rest]=text.split('. ')
 const headline=first.replace(/\.$/,'')
 const split=move?7:headline.length>22?headline.lastIndexOf(' ',headline.length-5):headline.indexOf(' ')
 if(headline.length>33){
  // Preserve longer cues and fallback hints as a single readable paragraph.
  task.textContent=text
  return
 }
 const words=document.createElement('strong')
 words.textContent=headline.slice(split+1)
 task.replaceChildren(headline.slice(0,Math.max(0,split))+(split>0?' ':''),words)
 if(rest.length){
  const detail=document.createElement('small')
  detail.textContent=' '+rest.join('. ')
  task.append(detail)
 }
}

function center(el){
 const r=box(el)
 return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height}
}
function edge(p,toward,pad){
 const x=toward.x-p.x,y=toward.y-p.y
 const k=Math.min((p.w/2+pad)/(Math.abs(x)||.01),(p.h/2+pad)/(Math.abs(y)||.01))
 return {x:p.x+k*x,y:p.y+k*y}
}
// A painted unit stands above its hex. Keep the arrow in the upper half
// of its tap area, even with a second unit standing on the adjacent hex.
export function chalkAnchor({x,y,w,h}){
 return {x,y:y-h*.22,w:w*.28,h:h*.18}
}
function footprint(el){
 const hit=box(el)
 const art=el.matches('.unit-hit')&&el.closest('.unit')?.querySelector('.unit-art .board-skin')
 if(!art)return hit
 const top=Math.min(hit.top,box(art).top)
 return {...edges(el),top,width:hit.width,height:hit.bottom-top}
}
// A curved leader points at the target. The dashed route is an
// example only. Outline every legal tile and leave native taps untouched.
function drawChalk(svg,panel,group,actor){
 // A lit obstacle explains line of sight. It is never a movement option.
 const note=center(panel),tiles=group[0]?.matches('.unit-hit')?[]:group.filter(el=>el.matches('[data-hex]')).map(center)
 const nearest=tiles.length?tiles.reduce((a,b)=>Math.abs(a.x-note.x)<Math.abs(b.x-note.x)?a:b):null
 const target=nearest||group.find(el=>el.id!=='board'&&box(el).width)
 let ink=''
 if(target){
  const piece=!nearest&&target.matches('.unit-hit')
  const to=nearest||(piece?chalkAnchor(center(target)):center(target))
  const gap=piece?0:5
  let a=edge(note,to,6),b=edge(to,note,gap)
  // When two corners almost meet, lead from the middle of the open edge.
  if(Math.hypot(a.x-b.x,a.y-b.y)<28){
   if(Math.abs(to.y-note.y)>note.h/2)a.x=note.x
   else a.y=note.y
   b=edge(to,a,gap)
  }
  const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)
  if(d>14&&dx*(to.x-note.x)+dy*(to.y-note.y)>0){
   const bend=Math.min(28,d*.34)*(dy<0?-1:1)
   const x=(a.x+b.x)/2+(dx<0?-1:1)*dy*bend/d,y=(a.y+b.y)/2-Math.abs(dx)*bend/d
   const angle=Math.atan2(b.y-y,b.x-x)*180/Math.PI
   ink+=`<path d="M${a.x} ${a.y}Q${x} ${y} ${b.x} ${b.y}"/><path transform="translate(${b.x} ${b.y}) rotate(${angle})" d="M-10 -6L0 0 -9 6"/>`
  }
  if(nearest&&actor){
   const from=center(actor),body=footprint(actor)
   const start=edge({...from,y:body.top+body.height/2,h:body.height},to,2)
   const side=to.x<from.x?-1:1
   if(Math.abs(to.y-from.y)>from.h*1.35){
    // Round the outside of the other choices so the sample path
    // never seems to stop in the neighbouring destination.
    const endX=to.x+side*to.w*.17,endY=to.y+Math.sign(from.y-to.y)*to.h*.43
    ink+=`<path class="route" d="M${start.x} ${start.y}C${endX} ${start.y} ${endX+side*to.w*.3} ${(start.y+endY)/2} ${endX} ${endY}"/>`
   }
  }
 }
 for(const {x,y,w} of tiles){
  const points=Array.from({length:6},(_,i)=>[x+Math.sin(i*Math.PI/3)*w*.495,y+Math.cos(i*Math.PI/3)*w*.495])
  ink+='<path class="landings" d="M'+points.map(p=>p.join(' ')).join('L')+'Z"/>'
 }
 if(svg.innerHTML!==ink)svg.innerHTML=ink
}

// Look for a clear pocket along either edge. Test the boundaries of the
// things on screen so a small gap is usable even between two occupied rows.
export function placeNote(panel,targets){
 const {width:w,height:h}=box(panel),style=getComputedStyle(panel.parentElement)
 const inset=side=>6+(parseFloat(style['padding'+side])||0)
 const app=box($('#app'))
 const left=Math.max(10,inset('Left'),app.left-w-20),right=Math.min(innerWidth-inset('Right')-w,innerWidth-10-w,app.right+20)
 const top=Math.max(inset('Top'),box($('#lesson-pause')).bottom+14),bottom=innerHeight-inset('Bottom')-h
 const tiles=targets[0]?.matches('.unit-hit')?[]:targets.filter(el=>el.matches('[data-hex]'))
 const focus=tiles.length?tiles.reduce((a,b)=>box(a).left<box(b).left?a:b):targets.find(el=>el.id!=='board'&&box(el).width)
 const goal=focus?center(focus):{x:app.left+app.width/2,y:app.top+app.height*.46}
 const prefer=goal.y-h-35
 const piece=focus?.matches('.unit-hit')
 const obstacles=[],rows=new Set([prefer,goal.y+35,top,bottom])
 function avoid(el,weight,gap){
  if(!el||el.id==='board'||el.matches('#ferry-lesson[data-expect=next] #lesson-next'))return
  const r=footprint(el)
  if(!r.width||!r.height)return
  const a=r.top-gap,b=r.bottom+gap
  obstacles.push({left:r.left-gap,right:r.right+gap,top:a,bottom:b,weight,
   neighbor:piece&&el!==focus&&el.matches('.unit-hit')&&Math.abs(r.bottom-goal.y)<r.height})
  rows.add(Math.floor(a-h));rows.add(Math.ceil(b))
 }
 for(const el of targets)avoid(el,10000,14)
 for(const el of document.querySelectorAll('#lesson-pause,#lesson-next,#bug-report,#art-north,#art-south,[data-hex].available,[data-ult-pick],#ult-announce,#end-turn,#hand,#cycle-side,#return-status,#general-command,#thaw-command,#cancel,#confirm,#menu'))avoid(el,1000,4)
 for(const el of document.querySelectorAll('#tokens .unit-hit,#building-tokens .building-hit'))avoid(el,100,9)
 for(const el of document.querySelectorAll('#ferry-reserves,#ult-own,#ult-rival,#threat-toggle,.f-energy-count'))avoid(el,10,4)
 avoid($('#app'),.001,0)
 let best=Infinity,bestX=left,bestY=top
 for(const x of [left,right])for(const y of rows){
  if(y<top||y>bottom)continue
  let score=(Math.abs(y-prefer)+Math.abs(x+w/2-goal.x)*.55)/innerHeight
  for(const r of obstacles){
   const dx=Math.min(x+w,r.right)-Math.max(x,r.left)
   const dy=Math.min(y+h,r.bottom)-Math.max(y,r.top)
   // Prefer a leader approaching from the unoccupied side of a melee.
   if(r.neighbor&&(x+w/2-goal.x)*((r.left+r.right)/2-goal.x)>0&&
    Math.abs((r.left+r.right)/2-goal.x)<goal.w*1.4)score+=1
   if(dx>0&&dy>0)score+=r.weight*(1+dx*dy/(w*h))
  }
  if(score<best){best=score;bestX=x;bestY=y}
 }
 panel.style.setProperty('--note-x',bestX+'px')
 panel.style.setProperty('--note-y',bestY+'px')
 panel.style.setProperty('--lean',bestX===left?'-5deg':'4deg')
}
const box=el=>el.getBoundingClientRect()
const edges=el=>{const {left,top,right,bottom}=box(el);return {left,top,right,bottom}}
const plate=el=>{const b=box(el);return {x:b.left,y:b.top,w:b.width,h:b.height}}
function mark(rows){
 for(const el of document.querySelectorAll('.fd-sign .teach-on'))if(!rows.includes(el))el.classList.remove('teach-on')
 for(const el of rows)el.classList.add('teach-on')
}
