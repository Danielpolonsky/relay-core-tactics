// The light is purely visual. Native buttons, board hit areas, drag and hold all
// stay in control of the actual battle. Never synthesize a tap on a target.
import {key,CA,CH} from './engine.js'
import * as Focus from './focus.js'
export const battles=['First Battle','Reinforcements','Battle Tactics','Proving Ground']
const $=s=>document.querySelector(s)
const unit=id=>$('[id="unit-'+id+'"] .unit-hit')||$('[id="building-'+id+'"] .building-hit')||$('[data-deploy-pick="'+id+'"]')
const card=id=>$('#hand [data-card="'+id+'"]')
const tile=p=>$('[data-hex="'+key(p)+'"]')
const selectors={actions:'#hand-view-toggle',crew:'#hand-view-toggle',end:'#end-turn',eye:'#threat-toggle',general:'#general-command',menu:'#menu',thaw:'#thaw-command',cycle:'#cycle-side',hand:'#hand',board:'#board'}
// Every instruction lights exactly the facts it names on the inspected card.
const row=(...names)=>names.map(n=>'.fd-sign [data-part="'+n+'"]')
const parts={
 health:row('health','move'),stats:row('attack','range'),
 basics:row('health','move','attack','range'),recruit:[...row('health','move','attack','range'),'.fd-ability'],
 passive:['.fd-ability'],status:['.fc-detail .fd-live .fc-notes'],lives:['.fc-detail .fd-status'],
 cost:['.fc-detail-portrait .ferry-face',...row('cost')],shared:row('cost','owner'),owner:row('owner'),
 effect:['.fc-detail .fc-rule',...row('target')],timing:[...row('owner'),'.fc-detail .fd-more']
}
export function instruction(spec,ui){
 const {step,actor,mode,hand,hint}=ui
 if(ui.feedback)return ui.feedback
 const text=spec.hints?.[hint-1]||spec.text
 if(spec.expect==='cycle'){
  if(hand==='crew')return 'Open Actions to find the card to trade.'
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
 if(step==='volt'&&hand==='crew')return text.replace(/^Open Crew\. /,'')
 if(spec.expect==='play'&&hand!=='crew'){
  if(ui.card===spec.id){
   if(step==='cast')return 'Tap Kiro to shield him with Formation.'
   if(step==='charge')return 'Tap Kiro to receive Volt’s shield.'
   if(step==='build')return actor===spec.actorId?'Tap the empty hex between Ram and Mechanarch.':'Choose Ram to build the Pylon.'
  }
  return text.replace(/^Open Actions\. /,'')
 }
 return text
}
function targets(spec,ui){
 const {expect,id,actorId:a,focus:f,action}=spec
 if(spec.inspectId){const found=(parts[spec.part]||[]).map($).filter(Boolean);return found.length?found:[$('.fc-detail-body')]}
 if(spec.independent&&(!ui.hint||ui.hint<spec.hints.length))return []
 if((expect==='play'||expect==='cycle'||expect==='inspect'&&ui.cards[id])&&ui.hand==='crew')return [$('#hand-view-toggle')]
 if((expect==='deploy'||expect==='inspect'&&id&&ui.units[id]&&!ui.units[id].position)&&ui.hand!=='crew')return [$('#hand-view-toggle')]
 if(expect==='deploy'){
  if(!id)return ui.mode==='deploy'?[...document.querySelectorAll('[data-hex].available')]:[...document.querySelectorAll('[data-deploy-pick].ready')]
  return ui.mode==='deploy'&&ui.actor===id?(spec.hexes||[]).map(tile):[unit(id)]
 }
 if(ui.step==='finish')return [unit(ui.mode==='step'&&ui.actor==='S:sentinel'?'N:matriarch':'S:sentinel')]
 if(expect==='basic'){
  if(a&&(a!==ui.actor||ui.mode!=='step'))return [unit(a)]
 }
 if(expect==='general')return ui.mode==='general'?Object.values(ui.units).filter(u=>u.position&&u.team==='S'&&!u.isGeneral).map(u=>unit(u.id)):[$('#general-command')]
 if(expect==='thaw'&&ui.mode!=='thaw')return [$('#thaw-command')]
 if(expect==='play'){
  if(ui.card!==id)return [card(id)]
  if(!ui.actor)return [unit(a)]
 }
 if(expect==='cycle')return ui.cycling||ui.card&&ui.card!==id?[card(id)]:[ui.card?$('#cycle-selected'):$('#cycle-side')]
 if((spec.hexes?.length&&expect!=='next')||f==='obstacle')return spec.hexes.map(tile)
 if(spec.targetId&&expect!=='next')return [unit(spec.targetId)]
 if(expect==='end'&&f!=='end')return [unit(f),$('#end-turn')]
 if(f==='energy'){
  // The lanterns and the small box say the same thing. Teach them together.
  const lights=Array.from(document.querySelectorAll('.f-lamp.burning,.f-lamp.marked'))
  return [...lights,$('.f-energy-count')?.parentElement||$('#energy')]
 }
 // The estimate is drawn on the board. Light it with the eye that shows it.
 if(ui.step==='threats')return [$('#board'),$('#threat-toggle')]
 // Both things the sentence says can be dragged.
 if(ui.step==='gestures')return [$('#board'),$(ui.hand==='crew'?'#return-status':'#hand')]
 if(selectors[f])return [$(selectors[f])]
 return [unit(f)||card(f)]
}
// A native button is a roomy tap area over a smaller painted sign. Light the
// sign's own outline, so its neighbours and the rail stay grey.
function painted(el){
 if(!el)return null
 let art=el.closest('.f-lamp')||(el.querySelector('.f-energy-count')&&el)
 if(!art&&el.matches('.ferry-hit')){
  const b=box(el)
  art=[...document.querySelectorAll('.ferry-paint .cmd')].find(sign=>{
   const r=box(sign),x=r.left+r.width/2,y=r.top+r.height/2
   return r.width&&x>b.left&&x<b.right&&y>b.top&&y<b.bottom
  })
 }
 if(!art)return null
 const paths=[...art.querySelectorAll('path')].map(path=>{
  const {a,b,c,d,e,f}=path.getScreenCTM(),line=path.getAttribute('stroke')
  return {d:path.getAttribute('d'),m:[a,b,c,d,e,f],line:line&&line!=='none'?Number(path.getAttribute('stroke-width')):0,solid:path.getAttribute('fill')!=='none'}
 })
 return paths.length?{...plate(art),paths}:null
}
// The whole figure and everything that belongs to it. A unit's tap area is
// only its hex: heads, crowns and health hang outside. A card's seal does too.
function extent(el){
 let {left,top,right,bottom}=el.getBoundingClientRect()
 const add=(r,pad=0)=>{if(r?.width){left=Math.min(left,r.left-pad);top=Math.min(top,r.top-pad);right=Math.max(right,r.right+pad);bottom=Math.max(bottom,r.bottom+pad)}}
 const token=el.closest('.unit,.building')
 if(token){
  const h=bottom-top
  top-=h*(/mechanarch|matriarch|wintermere|briar/.test(token.id)?.5:.44)
  bottom-=h*.12
  for(const mark of document.querySelectorAll('#ff-readings>[data-actor="'+CSS.escape(token.id)+'"] .ff-stamps>*'))add(mark.getBoundingClientRect(),1)
 }
 if(el.id==='board')return waters()
 add(el.querySelector?.('.ferry-card-cost')?.getBoundingClientRect(),3)
 // Sentences and pictures need air inside the frame. Sign rows already have it.
 if(el.closest('.fc-detail')&&!el.closest('.fd-sign')){left-=9;right+=9;top-=3;bottom+=4}
 return {left,top,right,bottom,width:right-left,height:bottom-top}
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
 hide(){this.root.hidden=true;Focus.dark('lesson');mark([]);document.documentElement.style.removeProperty('--lesson-room');clearTimeout(this.timer);this.spec=null;this.current=null}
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
    spec.expect==='play'&&ui.hand!=='crew'&&spec.id||
    spec.expect==='deploy'&&ui.hand==='crew'&&spec.id||
    spec.expect==='basic'&&spec.actorId)
  this.inspectTarget=inspect
  this.panel.querySelector('.lesson-kicker b').textContent=hint?'Hint '+hint+' of '+spec.hints.length:spec.title||battles[ui.n-1]
  const task=this.panel.children[1],cue=instruction(spec,ui)
  const copy=spec.tip&&!hint&&!ui.feedback&&!ui.cycling&&!ui.card&&ui.mode!=='deploy'&&ui.mode!=='step'?cue+' '+spec.tip:cue
  if(task.textContent!==copy)task.textContent=copy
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
  const {spec,ui,panel}=this,W=innerWidth,H=innerHeight
  let hits=targets(spec,ui).filter(Boolean).map(extent).filter(r=>r.width&&r.height&&r.bottom>0&&r.top<H)
  if(spec.inspectId)hits=facts(hits)
  const margin=Math.max(8,parseFloat(getComputedStyle(this.root).paddingTop)||0)
  const h=panel.offsetHeight,limit=H-h-Math.max(10,parseFloat(getComputedStyle(this.root).paddingBottom)||0)
  const top=Math.min(...hits.map(r=>r.top)),bottom=Math.max(...hits.map(r=>r.bottom))
  const field=waters()
  // One resting place: the water above the board, clear of the first row.
  const upper=Math.max(margin,Math.min(margin+Math.min(H*.094,78),field.top-h-8))
  let y=upper
  if(spec.inspectId){
   const sheet=$('.fc-detail')?.getBoundingClientRect()
   y=sheet?sheet.top-h-14:margin
  }
  else if(hits.length&&top<h+upper+16)y=['next','inspect'].includes(spec.expect)&&field.bottom+15<=limit?field.bottom+15:bottom+15<=limit?Math.max(bottom+15,H*.49):margin
  else if(hits.length&&top>H*.55)y=Math.min(top-h-22,upper)
  if(!spec.inspectId&&hits.length&&top<h+upper+16&&bottom>limit-15)y=margin
  // These controls hang above the board. Explain them from the dock, so the
  // board stays in full view.
  if(['thaw','eye','general','menu'].includes(spec.focus)&&top<H*.2)y=field.bottom+15<=limit?field.bottom+15:W>700&&margin+h+4<field.top?margin:H*.245
  if(spec.independent&&!hits.length)y=margin
  // The board spans the whole play area. Keep the controls used to
  // demonstrate dragging clear even when there is room below the board.
  if(ui.step==='gestures')y=margin
  if(!spec.inspectId&&(y===upper||spec.focus==='eye')){
   const opponent=Object.values(ui.units).find(u=>u.team==='N'&&u.isGeneral&&u.position)
   const bounds=opponent&&unit(opponent.id)?.getBoundingClientRect()
   // Keep the enemy general visible on short screens without displacing
   // the primary target. Allow room for the crest above the hit area.
   if(bounds&&y+h>bounds.top-bounds.height*.5&&y<bounds.bottom+8){
    if(margin+h+8<Math.min(bounds.top,top))y=margin
    else if(spec.focus==='eye'&&y<bounds.bottom&&bounds.bottom+12<=limit)y=Math.max(bottom,bounds.bottom)+12
   }
  }
  if(ui.step==='cycle')y=H*.25
  panel.style.top=Math.round(Math.min(limit,Math.max(margin,y)))+'px'
  Focus.light('lesson',()=>this.scene())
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
   scene.figures.push({token,big:!!u.isGeneral})
   const cell=u.position&&tile(u.position)
   scene.hexes.push({...plate(cell||token.querySelector('.unit-hit,.building-hit')),tint:!cell?.closest('[data-walk]')})
  }
  for(const el of list){
   const token=el.closest('#tokens .unit,#building-tokens .building')
   if(token){const id=token.id.replace(/^(unit|building)-/,'');stand(ui.units[id]||{id})}
   else if(el.closest('[data-hex]'))scene.hexes.push(plate(el.closest('[data-hex]')))
   else if(el.id==='board'){const w=waters(),b=box(el),x=Math.max(0,b.left),right=Math.min(innerWidth,b.right);scene.rects.push({x,y:w.top,w:right-x,h:w.height+10,r:0})}
   else if(painted(el))scene.shapes.push(painted(el))
   else{
    const b=box(el);scene.rects.push({x:b.left-4,y:b.top-4,w:b.width+8,h:b.height+8})
    scene.rects.push(...Focus.seals(el))
   }
  }
  // Choosing where to go keeps whoever is going in colour too.
  if(!scene.figures.length&&scene.hexes.length&&ui.units[ui.actor]?.position)stand(ui.units[ui.actor])
  // During a movement lesson, leave the full planned and crossed route visible.
  // A trail left over from a walk must not light unrelated steps.
  if(scene.hexes.length&&spec.action==='step'&&ui.mode==='step')for(const cell of document.querySelectorAll('#tiles [data-walk] [data-hex]')){
   scene.hexes.push(plate(cell))
  }
  if(scene.hexes.length)for(const token of document.querySelectorAll('#tokens>.unit')){
   if(!scene.figures.some(f=>f.token===token))scene.others.push({token,big:!!ui.units[token.id.slice(5)]?.isGeneral})
  }
  scene.rects=scene.rects.filter(r=>r.w>8&&r.h>8)
  return scene
 }
}
const box=el=>el.getBoundingClientRect()
const edges=el=>{const {left,top,right,bottom}=box(el);return {left,top,right,bottom}}
const plate=el=>{const b=box(el);return {x:b.left,y:b.top,w:b.width,h:b.height}}
function mark(rows){
 for(const el of document.querySelectorAll('.fd-sign .teach-on'))if(!rows.includes(el))el.classList.remove('teach-on')
 for(const el of rows)el.classList.add('teach-on')
}
