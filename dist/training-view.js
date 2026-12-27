// The light is purely visual. Native buttons, board hit areas, drag and hold all
// stay in control of the actual battle. Never synthesize a tap on a target.
import {key} from './engine.js'
export const battles=['First Strike','Reinforcements','Full Arsenal','Proving Ground']
const $=s=>document.querySelector(s)
const unit=id=>$('[id="unit-'+id+'"] .unit-hit')||$('[id="building-'+id+'"] .building-hit')||$('[data-deploy-pick="'+id+'"]')
const card=id=>$('#hand [data-card="'+id+'"]')
const tile=p=>$('[data-hex="'+key(p)+'"]')
const selectors={move:'[data-basic="step"]',attack:'[data-basic="jab"]',actions:'#hand-view-toggle',crew:'#hand-view-toggle',end:'#end-turn',eye:'#threat-toggle',general:'#general-command',menu:'#menu',thaw:'#thaw-command',cycle:'#cycle-side',hand:'#hand',board:'#board'}
const parts={lives:'.fd-copy > .fc-notes',status:'.fd-live .fc-notes',health:'.fd-live .fc-stats',stats:'.fd-copy > .fc-stats',passive:'.fc-rule',effect:'.fc-rule',name:'.fd-copy h2',cost:'.fd-facts, .fc-detail-portrait',owner:'.fd-facts'}
function targets(spec,ui){
 const {expect,id,actorId:a,focus:f,action}=spec
 if(spec.inspectId)return [$('.fc-detail '+(parts[spec.part]||'.fd-copy'))||$('.fc-detail-body')]
 if(spec.independent&&ui.hint<3)return []
 if((expect==='play'||expect==='cycle'||expect==='inspect'&&ui.cards[id])&&ui.hand==='crew')return [$('#hand-view-toggle')]
 if((expect==='deploy'||expect==='inspect'&&id&&ui.units[id]&&!ui.units[id].position)&&ui.hand!=='crew')return [$('#hand-view-toggle')]
 if(expect==='deploy')return ui.mode==='deploy'&&ui.actor===id?(spec.hexes||[]).map(tile):[unit(id)]
 if(expect==='basic'){
  if(a&&a!==ui.actor)return [unit(a)]
  if(action&&ui.mode!==action)return [$(selectors[action==='step'?'move':'attack'])]
 }
 if(expect==='general')return ui.mode==='general'?Object.values(ui.units).filter(u=>u.position&&u.team==='S'&&!u.isGeneral).map(u=>unit(u.id)):[$('#general-command')]
 if(expect==='thaw'&&ui.mode!=='thaw')return [$('#thaw-command')]
 if(expect==='play'){
  if(ui.card!==id)return [card(id)]
  if(!ui.actor)return [unit(a)]
 }
 if(expect==='cycle')return ui.cycling?[card(id)]:[ui.card?$('#cycle-selected'):$('#cycle-side')]
 if((spec.hexes?.length&&expect!=='next')||f==='obstacle')return spec.hexes.map(tile)
 if(spec.targetId&&expect!=='next')return [unit(spec.targetId)]
 if(expect==='end'&&f!=='end')return [unit(f),$('#end-turn')]
 if(f==='energy'){
  const lights=Array.from(document.querySelectorAll('.f-lamp.burning,.f-lamp.marked'))
  return lights.length?lights:[$('.f-energy-count')?.parentElement||$('#energy')]
 }
 if(selectors[f])return [$(selectors[f])]
 return [unit(f)||card(f)]
}
export class Lantern{
 constructor({next,pause,hint}){
  this.root=document.createElement('aside')
  this.root.id='ferry-lesson'
  this.root.hidden=true
  this.root.innerHTML='<svg aria-hidden="true"><path fill-rule="evenodd"/><g/></svg><section><div class="lesson-kicker"></div><div role="status"></div><button type="button" id="lesson-next"></button><button type="button" id="lesson-pause" aria-label="Pause training">Ⅱ</button></section>'
  document.body.append(this.root)
  this.panel=this.root.querySelector('section')
  this.button=$('#lesson-next')
  this.button.onclick=()=>this.spec?.expect==='next'?next():hint()
  $('#lesson-pause').onclick=pause
  this.reflow=()=>{cancelAnimationFrame(this.frame);this.frame=requestAnimationFrame(()=>this.layout())}
  window.addEventListener('resize',this.reflow)
  window.addEventListener('scroll',this.reflow,true)
  document.fonts.ready.then(this.reflow)
 }
 hide(){this.root.hidden=true;clearTimeout(this.timer);this.spec=null;this.current=null}
 show(spec,ui){
  this.spec=spec;this.ui=ui
  this.root.hidden=false
  const next=spec.expect==='next',hint=ui.hint
  this.root.toggleAttribute("data-detail",!!spec.inspectId)
  this.root.dataset.expect=spec.expect
  this.root.dataset.step=ui.step
  this.panel.firstElementChild.textContent=ui.n+' / 4   ·   '+(hint?'Hint '+hint:spec.title||battles[ui.n-1])
  this.panel.children[1].textContent=ui.feedback||spec.hints?.[hint-1]||spec.text
  this.button.hidden=!next&&!spec.hints?.length
  this.button.textContent=next?(ui.n===4?'Begin':'Next'):hint>=spec.hints?.length?'Back':'Hint'
  const group=targets(spec,ui).filter(Boolean)
  this.current={target:group[0]}
  if(spec.inspectId&&group[0])group[0].scrollIntoView({block:'nearest',behavior:'instant'})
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
  const {spec,ui,panel}=this,W=innerWidth,H=innerHeight
  const hits=targets(spec,ui).filter(Boolean).map(e=>e.getBoundingClientRect()).filter(r=>r.width&&r.height&&r.bottom>0&&r.top<H)
  const svg=this.root.firstElementChild
  const mask=hits.map(r=>{
   if(hits.length>1&&r.width<100){const cx=r.left+r.width/2,cy=r.top+r.height/2;return Array.from({length:6},(_,i)=>{const a=(i+.5)*Math.PI/3;return (i?'L':'M')+(cx+Math.cos(a)*r.width*.51)+' '+(cy+Math.sin(a)*r.height*.5)}).join('')+'Z'}
   const x=r.left-5,y=r.top-5,w=r.width+10,h=r.height+10,l=Math.min(14,w/2,h/2)
   return 'M'+(x+l)+' '+y+'h'+(w-2*l)+'q'+l+' 0 '+l+' '+l+'v'+(h-2*l)+'q0 '+l+' -'+l+' '+l+'h-'+(w-2*l)+'q-'+l+' 0 -'+l+' -'+l+'v-'+(h-2*l)+'q0 -'+l+' '+l+' -'+l+'Z'
  }).join(' ')
  svg.firstChild.setAttribute('d',mask&&!spec.independent&&!spec.inspectId&&hits.length===1?'M0 0H'+W+'V'+H+'H0Z '+mask:'')
  svg.lastChild.innerHTML=mask?'<path d="'+mask+'"/>':''
  const margin=Math.max(8,parseFloat(getComputedStyle(this.root).paddingTop)||0)
  const h=panel.offsetHeight,limit=H-h-Math.max(10,parseFloat(getComputedStyle(this.root).paddingBottom)||0)
  const top=Math.min(...hits.map(r=>r.top)),bottom=Math.max(...hits.map(r=>r.bottom))
  const upper=margin+Math.min(H*.094,78)
  let y=upper
  if(spec.inspectId){
   // Prefer the space above the sheet. If the portrait extends under the
   // message, use the bottom only when the highlighted text also fits.
   const portrait=$('.fc-detail-portrait')?.getBoundingClientRect()
   const fitsAbove=top>h+margin+12
   y=fitsAbove?margin:limit
   if(fitsAbove&&portrait&&portrait.top<h+margin+4&&Math.max(portrait.bottom,bottom)+8<=limit)y=limit
  }
  else if(hits.length&&top<h+upper+16)y=bottom+15<=limit?Math.max(bottom+15,H*.49):margin
  else if(hits.length&&top>H*.55)y=Math.min(top-h-22,H*.19)
  if(!spec.inspectId&&hits.length&&top<h+upper+16&&bottom>limit-15&&ui.n!==4)y=margin
  if(['thaw','eye','general','menu'].includes(spec.focus)&&top<H*.2)y=H*.245
  if(spec.independent&&!hits.length)y=margin
  if(['spent','strike','finish','refill'].includes(ui.step))y=H*.425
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
    else if(spec.focus==='eye'&&bounds.bottom+12<=limit)y=Math.max(bottom,bounds.bottom)+12
   }
  }
  if(ui.step==='cycle')y=H*.25
  if(ui.n===4)y=(H-h)/2
  panel.style.top=Math.round(Math.min(limit,Math.max(margin,y)))+'px'
 }
}
