import {updateHand} from '../hand-motion.js'
import {gatehouse} from './print.js'
import * as E from '../engine.js'

const $=q=>document.querySelector(q)
const escape=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const clean=s=>String(s??'').replace(/\s+/g,' ').trim()
// A small, painted reverse enters the field over the played hand slot. The
// flight is clipped to the field even when controls sit beside it on desktop.
export function castCardBack(rect,target,faction){
 if(!rect.width||!rect.height||matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const field=$('#app').getBoundingClientRect(),dock=$('#ferry-dock')?.getBoundingClientRect()
 const beside=dock&&dock.left>=field.right-1
 const width=Math.min(44,field.width*.091,rect.width*.64),height=width*1.5
 const bottom=beside||!dock?field.bottom:dock.top
 if(bottom-field.top<height)return
 const layer=document.createElement('div')
 layer.className='f-cast'
 layer.setAttribute('aria-hidden','true')
 Object.assign(layer.style,{position:'fixed',left:field.left+'px',top:field.top+'px',width:field.width+'px',
   height:(bottom-field.top)+'px',pointerEvents:'none',overflow:'hidden',zIndex:24})
 const ink=({aliens:'#743e4e',robots:'#214952',frost:'#304471',squirrels:'#803e2d'})[faction]||'#1c5152'
 layer.innerHTML=`<svg width="${width}" height="${height}" viewBox="0 0 40 60" style="position:absolute;pointer-events:none">
   <rect x="1" y="1" width="38" height="58" rx="4" fill="${ink}" stroke="#332534" stroke-width="2"/>
   <rect x="2" y="2" width="36" height="56" rx="3" fill="none" stroke="#ffda8c" stroke-width="2"/>
   <path d="M6 12Q12 11 12 6H28Q29 11 34 12V48Q28 49 28 54H12Q11 49 6 48Z" fill="none" stroke="#df9b55"/>
   <circle cx="20" cy="30" r="11" fill="#272633" stroke="#ffcb77" stroke-width="1.5"/>
   <path d="M20 11L24 26L33 30L24 34L20 49L16 34L7 30L16 26Z" fill="#ffdd94"/>
   <path d="M20 23L25 30L20 37L15 30Z" fill="#a5442e"/><circle cx="20" cy="30" r="2.5" fill="#fff0cd"/>
 </svg>`
 const x=beside?field.right-width:rect.left+rect.width/2,y=beside?Math.min(bottom-height,rect.top):bottom-height/2-3
 const card=layer.firstElementChild,dx=target.x-x,dy=target.y-y
 Object.assign(card.style,{left:(x-field.left-width/2)+'px',top:(y-field.top-height/2)+'px'})
 document.body.append(layer)
 const flight=card.animate([
   {transform:'translateY(3px) rotate(-6deg) scale(.86)',opacity:.9},
   {transform:`translate(${dx*.42}px,${dy*.42-22}px) rotate(6deg) scale(.8)`,opacity:1,offset:.48},
   {transform:`translate(${dx}px,${dy}px) scale(.22)`,opacity:0}
 ],{duration:340,easing:'cubic-bezier(.3,.55,.4,1)'})
 flight.onfinish=flight.oncancel=()=>layer.remove()
}
const display=(title,effect,extra='')=>({title:escape(title),effect:escape(effect),extra:escape(extra)})
function decision(s,a,ability,describe,name){
 if(a.type==='construct'){
  const plan=constructionFor(s,s.units[a.actorId])
  if(plan)return display('Build',plan.name,plan.maxHealth+' HP · Ready next turn')
 }
 const target=name(a.targetId||a.targetIds?.[0])
 if(a.type==='general'&&ability?.name==='War Protocol'){
   const changes=$('#preview')?.textContent||''
   const delta=changes.match(/\+(\d+) shield/i)?.[1]||0
   const power=changes.match(/gains Power \+(\d+)/i)?.[1]
   return display(ability.name,target+(Number(delta)?' · +'+delta+' Shield':''),power?'+'+power+' to next hit this turn':'See full preview')
 }
 const title=a.type==='deploy'?(s.units[a.unitId]?.deployments?'Redeploy':'Deploy'):
   a.type==='thaw'?'Thaw':a.type==='general'?ability?.name:
   a.type==='basic'?({step:'Move',jab:'Attack',handoff:'Pass'})[a.action]:
   a.cardId?E.CA[s.cardInstances[a.cardId]?.definitionId]?.name:a.action||'Order'
 const who=a.type==='deploy'?name(a.unitId):target||name(a.actorId)||title
 const impact=clean($('#preview .preview-change')?.textContent).replace(who+': ','').replaceAll(' · ',' ')
 const effect=clean(describe(a)).split(' · ')[0]
 return display(title||'Order',who||effect.slice(0,28),impact.length<=30?impact:'See full preview')
}

// The command already explains both bonuses. On request, use its own row
// for the actual resulting totals, preserving the hand, board and energy.
function showProtocolTotals(state,order,ability,name){
 const preview=$('#preview'), id=order.targetId||order.targetIds?.[0], before=state.units[id]
 if(!before||!preview||preview.querySelector('.f-projection'))return
 const target=name(id)
 // Keep the ordinary, exhaustive preview if another effect also triggered.
 for(const item of preview.querySelectorAll('.preview-change')){
   const msg=clean(item.textContent)
   if(!msg.startsWith(target)||!/^(: \+\d+ shield| gains Power \+\d+)$/i.test(msg.slice(target.length)))return
 }
 let after
 try{after=E.apply(state,order,{record:false}).units[id]}catch{return}
 if(!after)return
 const stat=(key,label)=>{
   const from=before[key]||0,to=after[key]||0
   return '<button type="button" class="f-projection-stat kw" data-kw="'+key+'" aria-haspopup="dialog" aria-label="'+label+', '+from+' to '+to+'. Explain '+label+'">'+label+'<b>'+from+' → '+to+'</b></button>'
 }
 preview.insertAdjacentHTML('beforeend','<div class="f-projection" data-user-text><div class="f-projection-title">'+
   escape(ability.name)+' <i>'+escape(ability.energy)+'</i><b>'+escape(target)+' · Next hit this turn</b></div>'+
   stat('shield','Shield')+stat('power','Power')+'</div>')
}

let previous
function draw(host,html){
 if(host._ink===html)return
 host._ink=html
 host.innerHTML=html
}
function mount(showReturns){
 const app=$('#app')
 if($('#ferry-head'))return
 // Keep gameplay messages outside the transform and clipping used by zoom.
 for(const el of [$('#turn-recap'),$('#action-caption')])if(el)app.append(el)
 app.insertAdjacentHTML('beforeend',`
 <svg aria-hidden="true" class="ferry-paint" id="ferry-head" viewBox="0 0 400 160"></svg>
 <svg aria-hidden="true" class="ferry-paint" id="ferry-dock" viewBox="0 0 400 264"></svg>
 <svg aria-hidden="true" class="ferry-paint" id="ferry-cycle" viewBox="0 0 400 264"></svg>
 <button id="ferry-construct" type="button" class="ferry-hit" hidden>Build</button>
 <button id="ferry-reserves" class="ferry-hit" type="button">Rival reserves</button>
 <div id="ferry-notice" role="status" hidden></div>
 <button type="button" id="ferry-rules" class="ferry-hit" hidden>Rules</button>
 <button type="button" id="ferry-outcome" class="ferry-hit" aria-controls="preview" aria-expanded="false" hidden>Full order preview</button>
 <div id="ferry-owner" hidden></div><aside id="ferry-ledger" aria-label="Battle information"></aside>`)
 app.insertAdjacentHTML('afterend','<svg aria-hidden="true" id="ferry-cycle-edge" viewBox="0 0 400 264"></svg>')
 $('#ferry-reserves').onclick=()=>showReturns(document.body.classList.contains('f-no-crew')?'yours':'rival')
 $('#ferry-rules').onclick=()=>$('#help').click()
 const disclosure=$('#ferry-outcome')
 disclosure.onclick=()=>{
   const on=document.body.classList.toggle('f-expanded')
   disclosure.setAttribute('aria-expanded',String(on))
   if(on)disclosure.project?.()
   else $('#preview .f-projection')?.remove()
 }
 app.addEventListener('keydown',event=>{
   if(event.key==='Escape'&&document.body.classList.contains('f-expanded')){
     event.stopPropagation()
     disclosure.click()
     disclosure.focus()
   }
 })
}
const keys=['#art-north','#art-south','#menu','#threat-toggle','#general-command','[data-basic="handoff"]','[data-basic="jab"]','[data-basic="step"]','#end-turn','#cancel','#confirm','#cycle-side','#thaw-command','#cycle-selected']
// Preserve keyword buttons and the live spell rules produced by renderCommand.
// The short form only replaces verbose, familiar instructions.
function orderSlip(on,mode,cost,actor,linkify,state){
 const panel=$('#selected-details')
 const card=panel.querySelector('.sel-card'), content=card?.querySelector('.selected-card-text')
 panel.querySelector('.f-slip-title')?.remove()
 if(!on||!content)return false
 const frozen=actor&&['step','jab','handoff'].includes(mode)&&E.frozen(state,actor)
 const heading=frozen?'Frozen':clean(card.querySelector('.sel-name, .sel-head strong')?.textContent).split(' · ')[0].replace(/^Basic /,'')
 if(!heading)return false
 const title=document.createElement('div')
 title.className='f-slip-title'
 title.setAttribute('data-user-text','')
 title.innerHTML='<b>'+escape(heading)+'</b><strong>'+escape(cost)+'</strong><small>'+escape(actor&&mode!=='deploy'?E.CH[actor.characterId].name:'')+'</small>'
 card.prepend(title)
 let short=''
 if(mode==='step')short=actor?'Move up to '+E.moveRange(state,actor)+(E.moveRange(state,actor)===1?' hex.':' hexes.')+' Once per turn.':'Move up to the unit’s speed. Once per turn.'
 if(mode==='jab')short=actor?E.jabPower(actor)+' damage · Range '+E.jabRange(actor)+' · Needs line of sight.':'Hit an enemy in range and line of sight.'
 if(mode==='handoff')short='Pass the core to an adjacent ally.'
 if(mode==='deploy')short=actor?.deployments?'Final life. Return at full health.':'Choose a home hex. Can act immediately.'
 if(mode==='thaw')short='Clear Chill or Frozen. Warm through your next turn.'
 if(frozen)short='Use Thaw to act this turn.'
 if(short)content.innerHTML=linkify(short)
 // Use the actual values, including any changes granted by progression.
 if(mode==='general'&&heading==='War Protocol'){
  const numbers=clean(content.textContent).match(/Give the target (\d+) shield\. Give the target \+(\d+) damage on its next hit this turn/i)
  if(numbers)content.innerHTML=linkify('+'+numbers[1]+' shield. +'+numbers[2]+' damage on next hit this turn.')
 }
 return true
}
// Keep the art and hit regions together. With room for a second column the
// entire command deck slides beside the board. The visible seats and journal
// come from the same public state that the board already displays.
const wideBattle=globalThis.matchMedia?.('(min-width:980px) and (min-height:600px) and (min-aspect-ratio:4/3)')
let lastWide
wideBattle?.addEventListener?.('change',()=>{if(lastWide)showLedger(lastWide)})
function showLedger(options){
 lastWide=options
 if(!wideBattle?.matches)return
 const {s,view,journal,log,inspect,portrait,actorId}=options
 const panel=$('#ferry-ledger')
 if(!panel)return
 const rows=(team,title)=>{
  const enemy=team!==view
  return '<section class="fl-row '+(enemy?'fl-rival':'fl-allies')+'"><h3>'+title+'</h3><div>'+s.players[team].characterIds.map(id=>{
    const u=s.units[team+':'+id]
    if(!u)return ''
    const status=u.position?u.health+' HP'+(u.shield?' +'+u.shield:''):
     s.deploymentMode==='paid'?(u.deployments>=2?'Out':'Reserve'):'Away'
    return '<button type="button" data-ledger-id="'+escape(u.id)+'"'+(actorId===u.id?' class="fl-focused"':'')+'><i>'+portrait(id)+'</i><b>'+escape(E.CH[id].name)+'</b><span>'+status+'</span></button>'
   }).join('')+'</div></section>'
 }
 const lines=log.slice(-6).filter(s=>!s.startsWith('——')).slice(-2).map(s=>'<p>'+escape(s.replace(/^(South|North) · /,''))+'</p>').join('')
 const map=$('#board').getAttribute('aria-label')?.split(' · ')[0]||'Relay'
 draw(panel,'<header><span>'+escape(map)+'</span><small>'+(E.isAssault(s)?'General Assault':'Core Heist')+'</small></header>'+
   rows(E.other(view),'Rival crew')+rows(view,'Your crew')+
   '<button type="button" class="fl-journal"><b>Match journal <span aria-hidden="true">›</span></b>'+ (lines||'<p>Choose a portrait to inspect a unit.</p>')+'</button>')
 panel.onclick=e=>{
   const id=e.target.closest('[data-ledger-id]')?.dataset.ledgerId
   if(id)inspect(id)
   else if(e.target.closest('.fl-journal'))journal()
 }
}
// This is an order belonging to a deployed crew member, independent of the
// hand and of their signature. Only the engine chooses legal building sites.
function constructionFor(s,actor){
 if(s.familyVersion!==1||!E.isAssault(s)||s.phase!=='actions'||!actor?.position||actor.team!==s.activeTeam)return
 return E.C.buildings?.find(b=>b.builderId===actor.characterId&&b.faction===s.players[actor.team].faction)
}
const constructed=actor=>actor.builtDeployment===(actor.deployments??1)
export function renderConstruction(s,actor,available,linkify){
 const plan=constructionFor(s,actor),instruction=$('#instruction')
 if(!plan)return
 const player=s.players[actor.team],standing=E.structures(s,actor.team)
 const reason=constructed(actor)?'Already built this deployment.':
  E.frozen(s,actor)?'Thaw this builder first.':
  player.energy<plan.energy?'Need '+plan.energy+' energy.':
  standing.some(b=>b.characterId===plan.id)?plan.name+' is already in play.':
  standing.length>=E.C.rules.buildingLimits[player.faction]?'Building limit reached. Dismantle one first.':
  'No legal building site in sight.'
 instruction.textContent=available.length?'Tap a highlighted hex to build.':reason
 instruction.classList.toggle('warn',!available.length)
 $('#selected-details').innerHTML='<div class="sel-card"><div class="sel-head"><strong>'+escape(plan.name)+'</strong></div>'+
  '<p class="selected-card-text open">'+escape(plan.maxHealth)+' HP · Range 2 · Once per deployment. Ready next turn. '+linkify(plan.text)+'</p></div>'
}

export function paintHUD({onConstruct,state:s,team,human,budget,mode,actorId,order,selected,cardCost,ability,describe,name,showReturns,cycleMode,scene,replay,tutorial,basic,view,selectedBuilding,linkify,log,journal,inspect,portrait}){
 mount(showReturns)
 showLedger({s,view,log,journal,inspect,portrait,actorId})
 const b=document.body, heist=!E.isAssault(s), paid=s.deploymentMode==='paid'
 const me=E.general(s,team), own=s.players[team], energy=own.energy, used=me?.generalAbilityTurn===s.globalTurn
 const side=t=>{
   const general=E.general(s,t)
   return general?{team:t,name:escape(E.CH[general.characterId].name),max:E.unitMaxHealth(general),hp:Math.max(0,general.health),shield:general.shield}:
    {team:t,name:t===view?'Your cores':'Rival cores',max:2,hp:s.players[t].score}
 }

 const r=E.units(s).filter(u=>!u.isGeneral&&!u.position&&(!paid||u.team!==view&&u.deployments<2)).length
 const rival=$('#ferry-reserves')
 rival.hidden=!paid&&!r
 rival.setAttribute('aria-label',paid?'Rival reserves, '+r+'. View all reserves':'Returning crew, '+r+'. View recovery and blocked returns')
 const option=order&&!$('#confirm').hidden?decision(s,order,ability,describe,name):null
 const disclosure=$('#ferry-outcome')
 disclosure.hidden=!option||!!tutorial
 if(disclosure.hidden||disclosure.order!==order){
   disclosure.order=order
   b.classList.remove('f-expanded')
   disclosure.setAttribute('aria-expanded','false')
   $('#preview .f-projection')?.remove()
 }
 disclosure.project=option&&order.type==='general'&&ability?.name==='War Protocol'?()=>showProtocolTotals(s,order,ability,name):null
 if(b.classList.contains('f-expanded'))disclosure.project?.()
 const owner=$('#ferry-owner')
 owner.hidden=human||!!replay||!!tutorial||s.phase!=='actions'||$('#battle-network-note')?.hidden===false
 if(!owner.hidden)owner.textContent=$('#turn-who')?.textContent||'Rival turn'
 $('#ferry-rules').hidden=paid||!!option||!!replay||!!tutorial
 const actor=s.units[actorId]
 const plan=constructionFor(s,actor)
 const build=$('#ferry-construct')
 const offer=plan&&mode==='step'&&human&&selected&&!option&&!scene&&!tutorial&&!basic&&!replay&&!cycleMode&&onConstruct
 build.hidden=!offer
 build.onclick=null
 if(offer){
  const spent=constructed(actor)
  build.disabled=spent
  build.title='Build '+plan.name+' · '+plan.energy+' energy · '+(spent?'Already built this deployment':'Once per deployment')
  build.setAttribute('aria-label',build.title)
  if(!spent)build.onclick=()=>onConstruct(actor.id)
 }
 const cost=!selected?0:mode==='construct'&&plan?plan.energy:mode==='deploy'&&actor?E.deployCost(s,actor):mode==='general'?ability?.energy:cardCost??(mode?1:0)
 const cycle=!$('#cycle-side').hidden&&!option?(cycleMode?'Cancel':'Cycle'):null
 const canThaw=actor&&['step','jab','handoff'].includes(mode)&&E.cold(s,actor)&&actor.team===view
 const thaw=!$('#thaw-command').hidden&&(!selected||canThaw)&&!option
 const round=Math.max(1,Math.ceil(s.globalTurn/2))
 const slip=orderSlip(mode!=='step'&&selected&&human&&!selectedBuilding&&!tutorial&&!option&&!replay,mode,cost,actor,linkify,s)
 b.classList.toggle('f-slip',slip)
 const {header,dock,cycle:pool}=gatehouse({north:side(E.other(view)),south:side(view),reserves:r,round,ability,paid,energy,budget,cost,mode,thaw,build:offer&&{energy:plan.energy,spent:build.disabled},cycle,cycled:own.cyclesUsed>0,selected,slip,confirm:option,human,used,heist,locked:!me&&!heist,basic})
 draw($('#ferry-head'),header)
 draw($('#ferry-dock'),dock)
 draw($('#ferry-cycle'),pool)
 draw($('#ferry-cycle-edge'),pool)
 const motion=!b.classList.contains('reduced-motion')&&!matchMedia('(prefers-reduced-motion: reduce)').matches
 if(motion&&previous?.team===team&&previous.energy!==energy){
   // Keep the number immediately legible throughout the change.
   $('#ferry-dock .f-energy-glint')?.animate?.([{opacity:.88},{opacity:0}],{duration:250,easing:'ease-out'})
 }
 previous={energy,team}
 for(const sel of keys){
   const target=$(sel)
   if(target)target.classList.add('ferry-hit')
 }
 b.classList.toggle('f-confirm',!!option)
 b.classList.toggle('f-choose',!!selected&&!option)
 b.classList.toggle('f-thaw',thaw)
 b.classList.toggle('f-no-crew',!paid)
 b.classList.toggle('f-building',!!selectedBuilding)
 b.classList.toggle('f-tutorial',!!tutorial)
 b.classList.toggle('f-puzzle',!!scene)
 b.classList.toggle('f-replay',!!replay)
 const note=$('#ferry-notice'), ins=$('#instruction')
 const custom=!tutorial&&!replay&&!option&&(selected&&ins.classList.contains('warn')||scene||cycleMode||(selected&&['printed','construct'].includes(mode))||
    (selected&&(!actorId||!actor?.position&&mode!=='deploy')))
 note.hidden=!custom||!ins.textContent||!!(canThaw&&slip&&E.frozen(s,actor))
 note.textContent=note.hidden?'':slip&&ins.textContent==='Choose the unit that acts.'?
   (mode==='printed'?'Choose who plays '+$('#selected-details .f-slip-title b').textContent+'.':'Choose a unit.'):ins.textContent
 $('#hand').style.setProperty('--orders',$('#hand').querySelectorAll('[data-card]').length||1)
 updateHand(s,view,replay,tutorial)
}
