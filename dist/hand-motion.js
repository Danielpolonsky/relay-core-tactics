import { CA, CH, frozen } from './engine.js'

// Only a visible seat's opaque instance ids are compared. A remote revision,
// reconnect, replay seek, board change or undo is never a queue of old effects.
export function handChange(before, now) {
  if (!before || before.board !== now.board || before.seat !== now.seat ||
      now.sequence < before.sequence || (now.sequence > before.sequence + 1 && !(now.training && before.training)) ||
      before.replay || now.replay) return null
  const advanced = now.sequence !== before.sequence
  const added = now.ids.filter(id => !before.ids.includes(id))
  const removed = before.ids.filter(id => !now.ids.includes(id))
  if (!advanced && (added.length || removed.length)) return null
  return {
    switched: before.crew !== now.crew,
    added, removed, advanced,
    cycle: advanced && now.cycles > before.cycles && removed.length === 1 && added.length === 1,
    shuffled: advanced && now.discard < before.discard && added.length > 0
  }
}

const $ = selector => document.querySelector(selector)
const reduced = () => document.body.classList.contains('reduced-motion') ||
  matchMedia('(prefers-reduced-motion: reduce)').matches || !Element.prototype.animate
const ease = 'cubic-bezier(.2,.69,.23,1)'
const slide = (x,y,scale=1,angle=0) => 'translate('+x+'px,'+y+'px) rotate('+angle+'deg) scale('+scale+')'
const center = (a,b) => [b.left-a.left+(b.width-a.width)/2,b.top-a.top+(b.height-a.height)/2]
const box = el => el?.getBoundingClientRect()
const visible = r => r?.width>0 && r.height>0 && r.bottom>0 && r.top<innerHeight
const history = new Set()
let previous, observer, lastDetail, builder
function cancel() {
  for (const a of history) a.cancel()
  history.clear()
  document.querySelectorAll('.hm-flight').forEach(el=>el.remove())
  $('#app')?.removeAttribute('data-hand-moving')
}
function animate(el, frames, duration, delay=0, finished, easing=ease) {
  if (!el) return
  const animation = el.animate(frames,{duration,delay,easing,fill:'backwards'})
  history.add(animation)
  animation.onfinish = animation.oncancel = () => {
    history.delete(animation)
    finished?.()
  }
  return animation
}

// Ghosts contain no controls or ids. Use the painted face until it turns
// edge-on, then a silk back for all travel into and out of a pile.
function flight(rect, face, frames, duration, delay=0, kind='back') {
  const layer=document.createElement('div')
  layer.className='hm-flight hm-'+kind
  layer.inert=true
  layer.setAttribute('aria-hidden','true')
  Object.assign(layer.style,{left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:rect.height+'px'})
  if (face) {
    const art=face.cloneNode(true)
    art.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'))
    layer.append(art)
  }
  document.body.append(layer)
  animate(layer,frames,duration,delay,()=>layer.remove(),'ease-in-out')
}
function glint(face, delay=0, unavailable=false) {
  if (!face) return
  const shine=document.createElement('i')
  shine.className='hm-glint'
  shine.setAttribute('aria-hidden','true')
  if (unavailable) shine.classList.add('hm-dim')
  face.append(shine)
  animate(shine,[{opacity:0,backgroundPosition:'100% 0'},{opacity:.94,offset:.37},{opacity:0,backgroundPosition:'0 0'}],340,delay,()=>shine.remove())
}
const tilt = (x,y,k,angle,turn) => slide(x,y,k,angle)+' perspective(400px) rotateY('+turn+'deg)'
function depart(item, destination, cycle) {
  const {rect,face}=item
  if (!visible(rect)) return
  const [x,y]=center(rect,destination)
  flight(rect,face,[
    {transform:tilt(0,0,1,0,0)},
    {transform:tilt(0,-14,1.06,-3,0),offset:.58},
    {transform:tilt(x*.28,y*.25-19,.88,-5,90)}
  ],170,0,cycle?'cycle':'discard')
  flight(rect,null,[
    {transform:tilt(x*.28,y*.25-19,.88,-5,-90)},
    {transform:tilt(x*.68,y*.65-14,.58,-9,0),opacity:1,offset:.47},
    {transform:tilt(x,y,.22,0,0),opacity:0}
  ],160,170)
}
function deal(item, deck, start) {
  const {face,rect,button}=item
  const [x,y]=center(rect,deck)
  flight(rect,null,[
    {transform:tilt(x,y,.22,4,0),opacity:0},
    {transform:tilt(x*.57,y*.54-12,.63,8,0),opacity:1,offset:.52},
    {transform:tilt(x*.16,-12,.92,3,90)}
  ],175,start)
  // The actual new face stays in its own hit region, invisible until the
  // reverse reaches it. The seal, name and rarity travel as one surface.
  animate(face,[
    {opacity:0,transform:tilt(x*.16,-12,.92,3,-90)},
    {opacity:1,transform:tilt(0,-3,1.03,0,0),offset:.72},
    {opacity:1,transform:'none'}
  ],195,start+175)
  animate(button.querySelector('.battle-card-level'),[{opacity:0},{opacity:1}],100,start+290)
  glint(face,start+330)
}
function shuffle(rect, left, right) {
  const [x,y]=center(rect,left),[dx,dy]=center(rect,right)
  for(let i=0;i<3;i++)flight(rect,null,[
    {opacity:0,transform:slide(x,y,.22)},
    {opacity:1,transform:slide((x+dx)/2,(y+dy)/2-26-i*6,.42,16-i*16),offset:.46},
    {opacity:0,transform:slide(dx,dy,.22)}
  ],320,45*i)
}
function slideInto(item,prior,delay) {
  if (!visible(prior?.rect)) return
  const [x,y]=center(item.rect,prior.rect)
  if (Math.abs(x)+Math.abs(y)<1) return
  const path=[{transform:slide(x,y)},{transform:'none'}]
  animate(item.face,path,190,delay)
  animate(item.button.querySelector('.battle-card-level'),path,190,delay)
}
function ownerBadge(button, face, state, seat) {
  const def=CA[button.dataset.design]
  if (def?.kind!=='signature') return ''
  const unit=state.units[seat+':'+def.actor],name=CH[def.actor].name
  const unavailable=!unit?.position ?
    (state.deploymentMode==='paid'&&unit?.deployments>=2?'Out':unit?.deployments?'Knocked out':'In reserve') :
    frozen(state,unit)?'Frozen':''
  const badge=face.querySelector('.hm-owner') || document.createElement('span')
  badge.className='hm-owner'
  badge.setAttribute('aria-hidden','true')
  badge.textContent=name+' only'
  if (unavailable) {
    const status=document.createElement('small')
    status.textContent=unavailable
    badge.append(status)
  }
  if(name.length>6) badge.classList.add('hm-long')
  if (!badge.isConnected) face.append(badge)
  return unavailable || 'present'
}

function snapshot(state, seat, replay, training) {
  const hand=state.players[seat], crew=$('#hand').hidden
  const snap={board:$('.ff-cell'),seat,crew,replay,training,sequence:state.nextCommandSequence,
    ids:[...hand.hand],cycles:hand.cyclesUsed,discard:hand.discardPile.length,slots:new Map(),owners:new Map()}
  const selectors=crew?'#return-status [data-deploy-pick]':'#hand [data-card]'
  for(const button of document.querySelectorAll('#hand [data-card]')){
    button.classList.remove('dealt')
    const id=button.dataset.card,face=button.querySelector('.ferry-card')
    if (!face || !snap.ids.includes(id)) continue
    const status=ownerBadge(button,face,state,seat)
    if(status)snap.owners.set(id,status)
  }
  for(const button of document.querySelectorAll(selectors)){
    const id=crew?button.dataset.deployPick:button.dataset.card
    if (!crew&&!snap.ids.includes(id)) continue
    const face=button.querySelector('.ferry-card')
    if(face)snap.slots.set(id,{button,face,rect:box(button)})
  }
  return snap
}
function ready(state,seat) {
  for(const event of state.events || []) {
    if(event.type!=='ready'||state.units[event.unitId]?.team!==seat)continue
    const icon=$('#ferry-dock .f-command.'+(event.action==='step'?'step':'jab'))
    animate(icon,[{filter:'none'},{filter:'drop-shadow(0 0 5px #ffd778) brightness(1.33)'},{filter:'none'}],580)
  }
}
// renderHand replaces its buttons even on a no-op refresh (the bot scheduling
// the next action is one example). Keep the same animation time and point
// each effect at the replacement of that exact instance.
function retainFrames(before,now) {
  if(!history.size)return
  for(const [id,item] of now.slots){
    const prior=before.slots.get(id)
    if(!prior || prior.face===item.face)continue
    for(const animation of history){
      const target=animation.effect?.target
      if(!target||!prior.button.contains(target))continue
      if(target.classList.contains('hm-glint'))item.face.append(target)
      else if(target===prior.face)animation.effect.target=item.face
      else if(target.classList.contains('hm-owner'))animation.effect.target=item.face.querySelector('.hm-owner')
      else if(target.classList.contains('battle-card-level'))animation.effect.target=item.button.querySelector('.battle-card-level')
    }
  }
}
function run(before,now,state,delta) {
  if (!delta || reduced() || document.hidden || $('#app').inert || state.phase!=='actions') {
    cancel()
    return
  }
  if(delta.advanced)ready(state,now.seat)
  if(!delta.switched&&!delta.added.length&&!delta.removed.length)retainFrames(before,now)
  if(!delta.advanced && !delta.switched)return
  const items=[...now.slots.values()].filter(item=>visible(item.rect))
  if(!items.length)return
  if(delta.switched){
    for(const [i,{face}] of items.entries())animate(face,[
      {opacity:0,transform:slide(0,13,.94,-4)},{opacity:1,transform:'none'}
    ],200,i*21)
  }
  if(now.crew) return
  const hand=box($('#hand')),left={left:hand.left+5,top:hand.bottom-6,width:0,height:0},pool=box($('#ferry-cycle .cy-cloth')),right=pool?.width?{left:Math.min(pool.left+14,innerWidth),top:pool.top+pool.height/2,width:0,height:0}:{...left,left:hand.right-5}
  const changed=delta.added.length+delta.removed.length
  if(changed && !delta.switched){
    const start=delta.shuffled?425:delta.cycle?300:delta.removed.length?185:0
    if(delta.shuffled)shuffle(items[0].rect,left,right)
    for(const id of delta.removed) {
      const old=before.slots.get(id)
      if(old&&id!==dropped)depart(old,delta.cycle?right:left,delta.cycle)
    }
    // Guard the hit surface only while a face is in the wrong slot.
    // An undo, room change or modal cancels the old choreography.
    const app=$('#app'), end=delta.added.length?start+300+(delta.added.length-1)*62:325
    const mark=String(performance.now())
    app.dataset.handMoving=mark
    animate($('#hand'),[{opacity:1},{opacity:1}],end,0,()=>{
      if(app.dataset.handMoving===mark)app.removeAttribute('data-hand-moving')
    })
    for(const [id,item] of now.slots){
      const index=delta.added.indexOf(id)
      if(index>=0)deal(item,right,start+index*62)
      else slideInto(item,before.slots.get(id),delta.cycle?190:90)
    }
  }
  for(const [id,status] of now.owners){
    if(now.pending.has(id) && now.slots.has(id)){
      const {face}=now.slots.get(id), lost=status!=='present'
      glint(face,delta.switched?185:0,lost)
      animate(face.querySelector('.hm-owner'),[
        {transform:'scale(.92)'},{transform:'scale(1.06)',filter:'brightness(1.75)'},{transform:'none'}
      ],520,delta.switched?170:0)
      now.pending.delete(id)
    }
  }
}

// A card dropped into Cycle is already there. Only its replacement still travels.
let dropped=null
export const carried=id=>{dropped=id}

export function updateHand(state,seat,replay,training) {
  const before=previous, now=snapshot(state,seat,!!replay,!!training)
  previous=now
  now.pending=new Set()
  const delta=handChange(before,now)
  if(delta){
    for(const [id,status] of now.owners){
      if(before.pending.has(id)||before.owners.has(id)&&before.owners.get(id)!==status)now.pending.add(id)
    }
  }
  run(before,now,state,delta)
  if(delta?.advanced)dropped=null
}

// A folded or scrolled deck still needs feedback next to the crew picker.
function deckFlight(root, id, item, arriving) {
  const owner=CA[id]?.actor
  if(!owner)return
  const anchor=[...root.querySelectorAll('[data-robot],[data-crew-slot]')].find(el=>
    (el.dataset.robot||el.dataset.crewSlot)===owner&&visible(box(el)))
  if(!anchor)return
  const r=box(anchor),width=Math.min(r.width*.77,80),height=width*1.88
  const rect={width,height,left:r.left+(r.width-width)/2,top:Math.max(14,r.top+(r.height-height)/2)}
  const frames=[{opacity:0,transform:slide(0,15,.68,-6)},{opacity:1,transform:'none',offset:.32},
    {opacity:1,transform:slide(0,-10,1),offset:.57},{opacity:0,transform:slide(0,arriving?-68:68,.45,6)}]

  flight(rect,item.face,frames,560,0,'builder')
}
function deckChange() {
  const root=$('.wb-shell')
  const old=builder
  builder=null
  if(!root)return
  const slots=new Map()
  for(const slot of root.querySelectorAll('.wb-slot.personal[data-card-info]')){
    const face=slot.querySelector('.ferry-card')
    if(face)slots.set(slot.dataset.cardInfo,{face,rect:box(face)})
  }
  builder={realm:root.dataset.realm,slots}
  if(old?.realm!==builder.realm||!old||reduced())return
  for(const [id,item] of slots){
    if(old.slots.has(id))continue
    if(!visible(item.rect)){deckFlight(root,id,item,true);continue}
    animate(item.face,[{opacity:0,transform:slide(0,24,.69,-8)},{opacity:1,transform:'none'}],315)
    glint(item.face,240)
  }
  for(const [id,item] of old.slots){
    if(slots.has(id))continue
    if(!visible(item.rect)){deckFlight(root,id,item,false);continue}
    flight(item.rect,item.face,[{transform:'none',opacity:1},{transform:slide(0,34,.6,6),opacity:0}],235,0,'builder')
  }
}
function dialogChange() {
  const current=$('.painted-inspector .fc-detail-portrait .ferry-card')
  if(!reduced()){
    if(current&&current!==lastDetail?.face)animate(current,[
      {transform:slide(0,15,.87,-3),opacity:.2},{transform:'none',opacity:1}
    ],220)
    if(!current&&lastDetail&&!$('.overlay')&&visible(lastDetail.rect)){
      // A concealed back is safe even when pass-and-play changes hands.
      flight(lastDetail.rect,null,[{opacity:.65,transform:tilt(0,0,.9,0,70)},
        {opacity:0,transform:tilt(0,25,.58,-6,0)}],165)
    }
  }
  lastDetail=current?{face:current,rect:box(current)}:null
  deckChange()
}

if (typeof document!=='undefined' && document.getElementById('modal-root') && globalThis.MutationObserver) {
  observer=new MutationObserver(()=>{
    if($('.overlay'))cancel()
    dialogChange()
  })
  observer.observe($('#modal-root'),{childList:true})
  const guard=event=>{
    if(!event.target.closest?.('#app[data-hand-moving] :is(#hand,#cycle-selected,#cycle-side)'))return
    event.preventDefault()
    event.stopImmediatePropagation()
  }
  for(const type of ['pointerdown','click','dragstart','contextmenu'])document.addEventListener(type,guard,true)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel()})
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change',cancel)
  window.addEventListener('resize',cancel)
}
