// Board projection only. Retain the original legal command, including the
// engine's WeakMap label. Extra points must never go onto the wire or into saves.
import * as Ice from './ice.js'
import {orderLabel} from '../mantle/rules.js'
const key=p=>p.q+','+p.r
const lily=p=>'Lily '+p.q+', '+p.r
const landings=new WeakMap()
const def=(s,c)=>s.cardInstances[c.cardId]?.definitionId
export const shelf=(s,c)=>c.type==='play'&&def(s,c)==='family_tallow'
const travel=c=>c.kind==='bramblefolk:travel'
const release=c=>c.kind==='bloom:release'
const crew=(s,id,C)=>C.characters.find(x=>x.id===s.units[id]?.characterId)?.name||'crew'

// A shelf's first hex is just its canonical focus. A tunnel order can have
// no hex at all. Resolve their public destinations once per legal command.
export function sites(E,s,c){
 if(s.familyVersion!==1||!(shelf(s,c)||travel(c)||release(c)))return null
 if(release(c)&&c.hex)return [c.hex]
 const old=landings.get(c)
 if(old?.state===s)return old.points
 let points
 try{
  const next=E.apply(s,c,{record:false})
  if(shelf(s,c))points=Ice.view(next).shelves.find(f=>f.team===s.activeTeam)?.tiles
  else if(release(c))points=[next.events.find(e=>e.type==='release'&&e.hostId===c.actorId)?.position]
  else {
   // A lethal trap removes the traveler. In that case recover the chosen
   // exit from the engine's selection note, restricted to the two known ends.
   const tunnel=s.family.bramblefolk[s.activeTeam].tunnel
   points=[next.units[c.actorId]?.position||tunnel.find(p=>orderLabel(c)?.includes('Tunnel to ('+p.q+', '+p.r+')'))]
  }
 }catch{/* stale snapshot, leave selection to native validation */}
 const result=points?.length&&points.every(Boolean)?points:null
 landings.set(c,{state:s,points:result})
 return result
}

export function extraOrders(E,s,id){
 if(s.familyVersion!==1||!id||!(s.family?.bramblefolk?.[s.activeTeam]?.tunnel||s.family?.bloom?.pending?.host===id))return []
 return E.legalActions(s,{mode:'mantleOrder',actorId:id}).filter(c=>c.type==='mantleOrder'&&(travel(c)||release(c)))
}

export function title(s,c,C){
 if(s.familyVersion!==1)return
 if(c.kind==='Plan'){
  if(c.plan==='first')return 'Take the first available reaction'
  if(c.plan==='decline')return 'Decline optional reactions'
  const u=s.units[c.plan]
  return u?'Prefer '+(u.team===s.activeTeam?'your ':'rival ')+crew(s,u.id,C):'Set reaction preference'
 }
 if(travel(c))return 'Use tunnel · 1 energy'
 if(release(c))return 'Return '+crew(s,s.mantle.fields.find(f=>f.kind==='Shelter'&&f.owner===c.actorId)?.who,C)
 if(shelf(s,c))return 'Build an ice shelf'
 if(c.action==='jab'&&c.hex){
  const field=s.mantle.fields.find(f=>f.hp&&f.tiles.some(p=>key(p)===key(c.hex)))
  if(field)return 'Attack '+field.kind+' · '+field.hp+' HP'
 }
}

export function explain(E,s,c,rows,hexes){
 const points=sites(E,s,c)
 if(points){
  const label=shelf(s,c)?'Ice shelf':travel(c)?'Tunnel exit':'Return to'
  const i=rows.findIndex(r=>r.label==='Destination')
  if(i!==-1)rows.splice(i,1)
  rows.push({label,text:points.map(lily).join(' + ')})
  for(const pos of points)if(!hexes.some(h=>key(h.pos)===key(pos)))hexes.push({key:label,pos})
 }
 if(travel(c))rows.push({label:'Uses',text:'Basic Move and your team’s tunnel trip this turn'})
 if(shelf(s,c))rows.push({label:'Walk only',text:'Either team may cross. Crew return to their banks when the ice melts.'})
 if(c.kind==='Plan')rows.push({label:'Reactions',text:'Sets this crew member’s preference for automatic choices.'})
}

export function acorns(s,t){
 if(s.familyVersion!==1||s.players[t]?.faction!=='squirrels')return
 const n=s.family?.bramblefolk?.[t]?.acorns??0
 return {ico:'acorn',n,max:'/3',label:'Acorns',long:n+' / 3 Acorns'}
}

const expiry=f=>f.cracked?'Cracked · melts at turn end':'Melts at the end of turn '+f.expires
const traps={snare:['Snare','Stops the next enemy'],bait:['Bait','Deals 1 damage to the next enemy'],pack:['Pack','Gives the next ally 2 shield']}
const forecasts={strike:'damage',area:'area damage',heal:'healing',shield:'shield'}
const pieces=new Map([['Copy','copy'],['Node','node'],['Spore pod','pod'],['Shelter','shelter']])
export const fieldKind=f=>f.ice?'ridge':pieces.get(f.kind)
export function markers(s,C){
 const out=[]
 if(s.familyVersion!==1)return out
 const add=(team,position,kind,title,info,extra={})=>out.push({
  team,position,kind,title,detail:[position&&lily(position),info].filter(Boolean).join(' · '),scope:'public',faction:'Field',...extra
 })
 const ice=Ice.view(s)
 for(const f of s.mantle?.fields||[]){
  const kind=fieldKind(f)
  if(!kind||f.ice)continue
  const owner=crew(s,f.owner,C),passenger=kind==='shelter'?crew(s,f.who,C):''
  const label=kind==='shelter'?passenger+' sheltered by '+owner:kind==='pod'?'Until triggered':owner+' · '+f.hp+' HP · Through turn '+f.expires
  add(f.team,f.tiles[0],kind,f.kind,label)
 }
 for(const f of ice.ridges)add(f.team,f.tiles[0],'ridge','Ridge',f.hp+' HP · '+expiry(f),{hp:f.hp,cracked:f.cracked})
 for(const f of ice.shelves)for(const p of f.tiles){
  const u=Object.values(s.units).find(u=>u.position&&key(u.position)===key(p))
  add(f.team,p,'shelf','Ice shelf','Walk only · '+expiry(f)+(u?' · '+crew(s,u.id,C)+' on ice':''),{cracked:f.cracked,occupant:u?.id})
 }
 for(const f of ice.breaches)add(f.team,f.position,'breach','Breach','Open to both teams for the rest of the match')
 for(const f of ice.banks)add(s.units[f.unitId].team,f.position,'bank','Return bank','Reserved for '+crew(s,f.unitId,C))
 for(const t of ['S','N']){
  const b=s.family?.bramblefolk?.[t],a=acorns(s,t)
  if(a)add(t,null,'acorns','Acorns',a.long)
  const trap=b?.trap
  if(trap&&Object.hasOwn(traps,trap.kind))add(t,trap.at,trap.kind,...traps[trap.kind])
  b?.tunnel?.forEach((p,i)=>add(t,p,'tunnel','Tunnel','To '+lily(b.tunnel[1-i])+' · '+(b.tripTurn===s.globalTurn?'Trip used':'1 energy and a basic Move')))
  const f=s.family?.rimebound?.marks?.[t]
  if(f)add(t,f.at,'forecast','Forecast',f.n+' '+forecasts[f.kind]+' at the start of the owner’s turn')
 }
 return out
}

export function extend(cells,points){
 const all=new Map(cells.map(p=>[key(p),p]))
 for(const p of points)all.set(key(p),p)
 return [...all.values()]
}

// Keep the existing Orders button as a second route to the cells at the
// edge of the fixed camera. In particular a shelf can extend past the phone.
export function prompt(E,s,orders,focus){
 if(s.familyVersion!==1)return
 const pairs=orders.filter(c=>shelf(s,c))
 if(pairs.length)return {label:'Ice shelf · '+pairs.length,title:'Choose a shelf pair',orders:pairs}
 const exits=orders.filter(travel)
 if(exits.length)return {label:'Use tunnel',title:'Choose a tunnel exit',orders:exits}
 const pending=s.family?.bloom?.pending
 if(pending?.team===s.activeTeam){
  const options=extraOrders(E,s,pending.host).filter(release)
  if(options.length)return {label:'Return crew',title:'Choose a return hex',orders:options}
 }
 if(s.family?.ice?.shelves?.length){
  const onIce=orders.filter(c=>focus(c).some(p=>Ice.ice(s,p)))
  if(onIce.length)return {label:'Ice targets',title:'Choose a target on ice',orders:onIce}
 }
}

export function help(s,orders,context){
 if(orders.length&&orders.every(c=>shelf(s,c)))return 'Choose two connected edge hexes. Review both on the map before building.'
 if(orders.length&&orders.every(travel))return 'Choose an exit. Travel spends 1 energy, your basic Move and this turn’s tunnel trip.'
 if(orders.length&&orders.every(release))return 'Choose where your sheltered ally returns. Taking another action first lets the crew return automatically.'
 return context?'Choose a legal order to review it. Energy is spent only when you execute it.':'Choose a crew order or reaction. Open the field ledger to inspect terrain and effects.'
}

const hex='M0 -37 37 -18.5 37 18.5 0 37 -37 18.5 -37 -18.5Z'
const icePath='M-23 11 -4 0 -12 -7 13 -24 M-4 0 8 3 18 22'
const icons={
 copy:'M-8 -3H3V8H-8Z M-3 -8H8V3',
 node:'M0 -10 8 -5 8 5 0 10 -8 5 -8 -5Z M0 -4V4',
 pod:'M-8 4A8 8 0 1 1 8 4Z M0 5V10',
 shelter:'M-10 0 0 -9 10 0 M-6 0V8H6V0',
 bank:'M-10 2 0 -7 10 2 M-7 0V8H7V0',
 snare:'M-9 -8 9 8 M-9 8 9 -8',
 pack:'M-8 0H8 M0 -8V8',
 bait:'M0 -8V2 M0 7v1',
 tunnel:'M-9 8V1A9 9 0 0 1 9 1V8 M-4 8V1A4 4 0 0 1 4 1V8',
 forecast:'M-10 0H10 M0 -10V10 M-6 -6 6 6 M-6 6 6 -6',
 breach:'M-10 5 -4 -3 -1 2 4 -6 10 2'
}
function seal(m,color,i){
 if(m.kind==='ridge')return `<path d="M-29 10 -16 -21 -8 -12 5 -33 19 -13 23 -17 30 9 6 18Z" fill="#83cee1" stroke="#244459" stroke-width="3"/>
  <path d="M-26 8 -16 -18 -16 -5 -9 -10 5 -30 1 -10 14 -14 6 13Z" fill="#edfaff"/>
  ${m.cracked?'<path d="'+icePath+'" stroke="#a13923" stroke-width="4" fill="none"/>':''}
  <rect x="-21" y="4" width="42" height="22" rx="10" fill="${color}" stroke="#ffefc3" stroke-width="2"/>
  <text y="20" font-size="16" font-weight="800" fill="#fff" text-anchor="middle">${Number(m.hp)} HP</text>`
 if(m.kind==='shelf')return `<path d="${hex}" fill="#99e7ff" fill-opacity=".72" stroke="${color}" stroke-width="3"/>
  <path d="M-32 -14 0 -30 29 -15 M-28 6 -11 -3 M-15 11 19 -7" fill="none" stroke="#effffe" stroke-width="4" stroke-linecap="round"/>
  ${m.cracked?'<path d="'+icePath+'" stroke="#a13923" stroke-width="4" fill="none"/>':''}`
 const dx=i%2?-19:19,dy=i>1?-14:14
 return `<g transform="translate(${dx} ${dy})"><circle r="14" fill="${color}" stroke="#ffe4a2" stroke-width="2.5"/><path d="${icons[m.kind]}" fill="none" stroke="#fffbe4" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></g>`
}
const ns='http://www.w3.org/2000/svg'
function group(parent,id){
 const g=document.createElementNS(ns,'g')
 g.id=id
 parent.append(g)
 return g
}
function position(g,p,xy){
 const {x,y}=xy(p)
 g.setAttribute('transform','translate('+x+' '+y+')')
}

export function edgeTiles(s,tiles,points,xy){
 const old=tiles.querySelector('#family-edge')
 if(s.familyVersion!==1||!points.length){old?.remove();return}
 const extras=extend([],points).filter(p=>!Ice.ice(s,p))
 const layer=old||group(tiles,'family-edge')
 const needed=new Set(extras.map(key))
 for(const g of [...layer.children])if(!needed.has(g.dataset.wrap))g.remove()
 for(const p of extras){
  const k=key(p)
  let g=layer.querySelector('[data-wrap="'+k+'"]')
  if(!g){
   g=document.createElementNS(ns,'g')
   g.dataset.wrap=k
   g.classList.add('hex-wrap','available')
   g.innerHTML=`<path d="${hex}" fill="#92f2ff" fill-opacity=".6" stroke="#164459" stroke-width="5" pointer-events="none"/>
    <path d="${hex}" stroke="#fff9d3" stroke-width="3" stroke-dasharray="8 5" fill="none" pointer-events="none"/>
    <path d="M-10 0H10 M0 -10V10" stroke="#164459" stroke-width="5" stroke-linecap="round" pointer-events="none"/>
    <path class="hex" data-hex="${k}" d="${hex}" fill="transparent" role="button" tabindex="0" aria-label="Ice shelf site ${p.q}, ${p.r}"/>`
   layer.append(g)
  }
  position(g,p,xy)
 }
}

// Under the tokens, pointer transparent. Native tile hit areas, route focus,
// keyboard roving and commit handling remain authoritative.
export function paint(s,tiles,xy,view,targets,C){
 tiles.ownerDocument.getElementById('family-terrain')?.remove()
 const descriptions=new Map()
 if(s.familyVersion!==1)return descriptions
 const all=markers(s,C).filter(x=>x.position)
 if(!all.length)return descriptions
 const layer=document.createElementNS(ns,'g')
 layer.id='family-terrain'
 layer.setAttribute('pointer-events','none')
 layer.setAttribute('aria-hidden','true')
 tiles.after(layer)
 for(const m of all){
  const k=key(m.position),texts=descriptions.get(k)||[]
  const g=document.createElementNS(ns,'g')
  position(g,m.position,xy)
  g.dataset.terrain=m.kind
  g.dataset.site=k
  const own=m.team===view
  g.innerHTML=seal(m,own?'#116865':'#a33b2e',texts.length)
  if(targets.has(k)&&['ridge','shelf'].includes(m.kind))
   g.insertAdjacentHTML('beforeend','<path d="'+hex+'" fill="none" stroke="#fff4a1" stroke-width="5"/>')
  const hint=document.createElementNS(ns,'title')
  hint.textContent=(own?'Your ':'Rival ')+m.title+' · '+m.detail
  texts.push(hint.textContent)
  descriptions.set(k,texts)
  g.prepend(hint)
  layer.append(g)
 }
 return descriptions
}

export function button(el,s,offer,open,show){
 if(!el)return
 const family=s.familyVersion===1,acorn=acorns(s,s.activeTeam)
 el.toggleAttribute("data-family",family)
 el.toggleAttribute("data-offer",!!offer)
 const label=offer?.label||(acorn?'Orders · '+acorn.n+'/3':'Orders & fields')
 el.querySelector('span').textContent=label
 el.setAttribute('aria-label',offer?.label||(family?'Crew orders and field ledger'+(acorn?' · '+acorn.long:''):'Evolution orders and pending fields'))
 if(offer)el.title=offer.title
 else if(family)el.title='Crew orders and field ledger'
 el.onclick=offer?()=>show(offer.orders,offer.title):open
}

// Hang the orders tab from the viewport, like the cloth at the Cycle edge.
// Use the gutter on shorter screens and leave the outer hex centers clear.
export const style=`
@layer ferryLayout {
body.ferry-ui:not(.board-focus) #app #battle-evo-open:not([hidden]){
  --edge:clamp(21px,calc((100vw - min(100vw,var(--ferry-height)*.5))/2 + 6.25cqw),40px);
  --cloth:#a4412a;
  position:fixed!important;inset:50dvh auto auto 0!important;transform:translateY(-50%)!important;
  display:flex!important;flex-direction:column;align-items:center!important;justify-content:center!important;gap:7px;
  width:calc(var(--edge) + env(safe-area-inset-left,0px))!important;min-width:0!important;max-width:none!important;
  height:clamp(144px,40cqw,172px)!important;min-height:0!important;max-height:42dvh!important;
  margin:0!important;padding:8px 3px 8px env(safe-area-inset-left,0px)!important;box-sizing:border-box!important;
  border:0!important;border-radius:0!important;box-shadow:none!important;background:var(--cloth)!important;
  color:#fff0cd!important;font:bold clamp(13px,3.75cqw,16px)/1 Georgia,serif!important;
  filter:drop-shadow(1px 2px 0 #13222e);clip-path:polygon(0 0,100% 2%,calc(100% - 2px) 98%,0 100%);
  pointer-events:auto!important;z-index:25!important;white-space:nowrap!important;touch-action:manipulation;
}
body.ferry-ui:not(.board-focus) #app #battle-evo-open::before{
  content:"";position:absolute;inset:5px 4px 5px -4px;border:1px solid #f6b96399;
  transform:skewY(2deg);pointer-events:none;
}
body.ferry-ui:not(.board-focus) #app #battle-evo-open span{
  writing-mode:vertical-rl;transform:rotate(180deg);font:inherit!important;
  text-shadow:0 -1px #442634;letter-spacing:0!important;text-transform:none!important;
}
body.ferry-ui:not(.board-focus) #app #battle-evo-open svg{width:16px;height:16px;flex:none}
body.ferry-ui:not(.board-focus) #app #battle-evo-open[data-offer]{--cloth:#14575b;color:#ffe2a1!important}
body.ferry-ui:not(.board-focus) #app #battle-evo-open:active{--cloth:#702e26}
body.ferry-ui:not(.board-focus) #app #battle-evo-open:focus-visible::before{border:2px solid #fff0cd}
body.ferry-ui #app #battle-evo-open[hidden]{display:none!important}
}
`

export function eventText(e,name){
 switch(e.type){
 case 'iceRaise':return name(e.actorId)+' raised a ridge at '+lily(e.position)+'.'
 case 'iceBreach':return name(e.actorId)+' opened '+lily(e.position)+' for both teams.'
 case 'iceShelf':return name(e.actorId)+' built an ice shelf on '+e.tiles.map(lily).join(' and ')+'.'
 case 'iceShatter':return 'The ridge at '+lily(e.position)+' shattered.'
 case 'iceHit':return 'Ridge at '+lily(e.position)+' · '+e.hp+' HP left.'
 case 'iceCrack':return 'Cracked ice at '+e.tiles.map(lily).join(' and ')+' melts at turn end.'
 case 'iceExpire':return (e.terrain==='ridge'?'Ridge':'Ice shelf')+' melted at '+e.tiles.map(lily).join(' and ')+'.'
 case 'iceReturn':return name(e.unitId)+' returned to '+lily(e.position)+'.'
 case 'release':return name(e.hostId)+' released '+name(e.unitId)+' at '+lily(e.position)+'.'
 case 'shelter':return name(e.hostId)+' sheltered '+name(e.unitId)+'.'
 }
}
