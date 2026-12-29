// Presentation for arena, chest and match dialogs. Keep the authority's
// buttons and data attributes so all actions still follow their original paths.
import {mark,dockFace,moreButton,printMode} from './harbor.js'
import {crewPortrait,fieldVignette} from './field.js'
import {lantern} from './trimmings.js'
import {collectionFace} from './collection.js'
import {CA, CH} from '../engine.js'

const text=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const active=el=>!!el?.closest?.('.ferry-ui')
const number=n=>Number.isSafeInteger(n)?n.toLocaleString('en-US'):'—'
const repeat=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('')
const pennant=kind=>`<span class="fp-pennant" aria-hidden="true">${mark(kind)}</span>`
const tree=(x,y,size)=>`<path transform="translate(${x} ${y}) scale(${size})" d="M-13 0L-5-15L-10-13L-4-27L-7-25L0-48L7-24L4-27L11-11L6-15L14 0L2-3L2 8H-2V-3Z"/>`
const seals={
 robots:'M5-16L-11 1H-2L-6 15L11-4H3Z',
 aliens:'M-14 2C-13-18 13-18 14 2ZM-4 4H4L7 12Q0 17-7 12Z',
 squirrels:'M-10 0Q-11 8 0 15Q11 8 10 0ZM-12-2Q-13-10 0-10Q13-10 12-2ZM-1-9V-15H3L1-9Z',
 frost:'M0-15L3-5L13-8L6 0L13 8L3 5L0 15L-3 5L-13 8L-6 0L-13-8L-3-5Z'
}
function coffer(faction,opened){
 const symbol=seals[faction]||seals.robots
 return `<g transform="translate(210 130)"><ellipse rx="85" ry="12" fill="#211f2c" opacity=".65"/>
 <g class="fp-coffer">
 <g class="fp-lid" transform="translate(0 ${opened?-22:0})">
 <path fill="#292431" d="M-66-35L-62-65L-49-78L42-80L62-67L68-36Z"/>
 <path fill="var(--fp-box)" d="M-61-40L-56-64L-45-73L41-75L56-64L61-41Z"/>
 <path fill="#c47641" d="M-54-65L-45-73L41-75L53-66Z"/>
 <path d="M-47-42L-42-65L-34-74H-25L-32-63L-34-42ZM31-41L28-64L21-75L31-75L40-63L44-40Z" fill="#edb760"/>
 <path d="M-60-45L59-46" stroke="#57353a" stroke-width="4"/></g>
 ${opened?'<path fill="#ffcf6c" opacity=".73" d="M-46-42L-86-106L-34-70L-23-119L5-81L46-104L50-69L82-91L49-41Z"/>':''}
 <path fill="#302532" d="M-67-43L68-45L60 1L-60 4Z"/>
 <path fill="#834733" d="M-58-33L60-35L54-5L-52-3Z"/>
 <path fill="var(--fp-box)" d="M-37-34H38L33-5L-32-4Z"/>
 <path d="M-66-42H66L65-34L-64-31ZM-48-33H-37L-33-3H-43ZM37-35H48L43-5H33Z" fill="#edb760"/>
 <path d="M-60-40L60-42" stroke="#ffebad" stroke-width="2"/>
 <g transform="translate(0 -33)"><path d="M-20-13L-1-20L20-14L17 10L1 23L-16 13Z" fill="#332831" stroke="#f3bb64" stroke-width="3"/>
 <path fill="#ffda82" d="${symbol}"/></g></g></g>`
}

// The closed chest alone, for a result that has just earned it.
export const chestPicture=faction=>`<svg viewBox="136 46 148 97" data-faction="${Object.hasOwn(seals,faction)?faction:'robots'}" class="fp-chest-art" aria-hidden="true">${coffer(faction,false)}</svg>`

const mushroom=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})">
 <path d="M-6-44Q0-17-16 0L-10 4L1-2L8 0L18 2Q4-12 7-45Z" fill="#efb47f"/>
 <path d="M0-44Q2-17 9-3L19 2Q6-16 7-45Z" fill="#c47b61"/>
 <path d="M-35-32Q-1-17 31-37Q-2-72-35-32" fill="#482e49"/>
 <path d="M-36-32C-30-61 11-86 33-36Q4-42-36-32" fill="#a83a3b"/>
 <path d="M-33-36Q-14-70 11-56L-13-52Z" fill="#d56c46"/>
 <path d="M-27-35L-15-43L-19-35M6-51L13-54L18-49L11-46ZM-5-56H0L-2-52Z" fill="#ffe2a0"/>
 </g>`
function landmark(world){
 if(world==='mushroom-grotto')return mushroom(106,101,1.06)+mushroom(149,110,.6)+mushroom(310,94,.68)+mushroom(346,93,1.15)
 if(world==='tool-shed')return `<path fill="#583134" d="M84 106V72H65L105 42L151 55L170 78H149V108ZM91 61V28H99V50Z"/>
  <path fill="#b75137" d="M76 69L105 46L149 58L164 73L115 67Z"/>
  <path fill="#e6ab62" d="M85 75L114 71V102L85 105Z"/>
  <path fill="#fde19a" d="M119 79H130V92H119ZM133 79H143V92H133Z"/>
  <path fill="#492e31" d="M92 104V85H106V104ZM282 105V66L291 74L296 102ZM299 105V76L309 71V106ZM315 106V73L325 70V106ZM269 84L352 79V88L269 91Z"/>
  <g class="fp-cloud" fill="#f2d7ad" opacity=".65"><ellipse cx="106" cy="20" rx="14" ry="6"/><ellipse cx="129" cy="14" rx="20" ry="8"/></g>`
 if(world==='old-oak')return `<path fill="#402e37" d="M59 106L100 90L103 66L74 38L39 22L78 32L105 48L99 9H114L121 42L165 8L139 46L178 36L124 60L133 89L172 109L121 103L102 112L97 104Z"/>
  <path fill="#864530" d="M92 101L109 79L106 52L112 66L116 87L127 102L112 93Z"/>
  <path fill="#253c44" d="M12 30L21 8L56 0H173L196 12L178 27L144 23L137 36L110 30L89 16L76 35L57 32L47 46L32 36Z"/>
  <path fill="#d88951" d="M22 22L46 4L102 2L77 19L44 14ZM129 8L173 4L192 12L161 17L136 15Z"/>
  <g fill="#ffbd71" class="fp-motes"><path d="M151 57L160 52L155 63ZM168 75L172 82L163 80ZM74 84L77 78L68 80Z"/></g>`
 return `<path fill="#432f35" d="M297 89V58H288L305 44L320 57L312 58V89ZM293 44L304 35L316 44Z"/>
 <path fill="#ffd686" d="M300 60H309V69H300ZM303 46H307V53H303Z"/>`
}
function lilies(){
 return `<g class="fp-bob">
 <path d="M59 112C57 103 104 103 111 110L92 111L108 115Q66 120 59 112ZM298 114Q328 105 350 111L337 113L351 116Q337 121 298 114Z" fill="#173d43"/>
 <path d="M78 112L68 102L78 106L82 93L89 105L95 102L89 112ZM314 114L306 108L314 109L317 102L322 108L330 105L322 114Z" fill="#f18a74"/>
 <path d="M74 108L82 111L88 105L88 111L81 114ZM312 111L315 112L319 109L324 111L321 115Z" fill="#ffdb93"/>
 </g>`
}
// Reuse the Causeway lighthouse with separate SVG IDs so the practice
// backdrop and an active match can coexist without sharing gradients.
export function beaconMural(){
 return fieldVignette('causeway')
  .replace('class="trail-picture"','xmlns="http://www.w3.org/2000/svg" class="fp-beacon"')
  .replace('viewBox="0 0 100 25"','viewBox="0 0 100 36"')
  .replace('<defs>','<defs><radialGradient id="trail-glow"><stop stop-color="#fff6bf"/><stop offset="1" stop-color="#ffbf68" stop-opacity="0"/></radialGradient>')
  .replaceAll('trail-','fp-beacon-')
}
// Small woodcut scene using the same silhouettes, inks and lanterns as the battle.
function mural({kind='arenas',pair=false,chest=false,opened=false,faction='robots',world}={}){
 if(world==='beacon-sound')return '<div class="fp-mural" aria-hidden="true">'+beaconMural()+'</div>'
 return `<div class="fp-mural" aria-hidden="true"><svg viewBox="0 0 420 152" preserveAspectRatio="xMidYMid slice">
 <path fill="var(--fp-sky)" d="M0 0H420V152H0Z"/>
 <circle cx="261" cy="69" r="55" fill="#ffddaa" opacity=".32"/><circle cx="261" cy="69" r="41" fill="#ffebbc"/>
 <path class="fp-cloud" d="M134 46L184 35L232 40L209 42L252 49L145 51ZM266 28L355 18L412 24L331 25L366 28Z" fill="#fff1cf" opacity=".65"/>
 <path fill="var(--fp-distance)" d="M0 59L71 18L154 76L188 59L236 91L341 30L420 70V128H0Z"/>
 <path fill="var(--fp-close)" d="M0 25L17 58L46 51L104 69L121 67L196 102L311 69L368 38L385 46L420 19V133H0Z"/>
 <path fill="#173d43" d="M0 46L45 67L73 89L125 95L174 112L285 102L364 73L420 41V130H0Z"/>
 <g fill="#183d41">${repeat(16,i=>tree(i<8?15+i*18:406-(i-8)*16,76+i%8*5,.44+.26*Math.cos(i*4)))}</g>
 ${landmark(world)}
 <path fill="var(--fp-water)" d="M0 103Q110 111 230 105T420 104V152H0Z"/>
 <g class="fp-ripples" stroke="#ffd991" stroke-width="2" opacity=".8"><path d="M222 108H284M250 115H313M206 123H277M83 117H134M324 128H352M8 109H90"/></g>
 ${world==='lily-pool'?lilies():''}
 <path fill="#182e38" d="M0 0H136L109 9L70 13L34 30L16 79L0 110ZM420 0H335L371 15L404 57L420 103Z"/>
 <path fill="none" stroke="#302733" stroke-width="2.5" d="M38 14Q232 72 402 14M63 20V46M369 23V57"/>
 <g class="port-lantern">${lantern(63,46,0)}${lantern(369,57,1)}</g>
 <path fill="#312832" d="M0 128L41 112L114 121L157 130L266 127L317 117L359 122L420 100V154H0Z"/>
 <path fill="#ad6641" d="M80 152L117 127L294 125L348 152Z"/><path fill="#e9a960" d="M115 132L127 126L284 125L302 131ZM96 145L105 138L313 137L330 144Z"/>
 ${chest?coffer(faction,opened):''}
 <g fill="#fff7bb" class="fp-motes">${repeat(11,i=>`<circle cx="${78+i*26}" cy="${58+(i*43)%69}" r="${1+i%3*.43}"/>`)}</g>
 </svg>${pair?`<i class="fp-duel-left">${crewPortrait('patch')}</i><i class="fp-duel-right">${crewPortrait('vesper')}</i>`:''}${chest?'':pennant(kind)}</div>`
}

export function themeProgress(dialog){
 if(!active(dialog)||dialog.querySelector('.fp-mural'))return
 const ranked=dialog.querySelector('.rk-head'),lobby=dialog.querySelector('#online-back')
 const intro=dialog.querySelector('#online-create'),choices=dialog.querySelector('#battle-ranked,#resume-existing')
 if(!ranked&&!lobby&&!intro&&!choices)return
 dialog.classList.add('fp-sheet',ranked?'fp-ranked':choices?'fp-battle':'fp-friend')
 if(lobby)back(lobby)
 if(intro){
  const map=dialog.querySelector('#online-map')?.closest('label')
  if(map)dialog.querySelector('#online-name')?.closest('label')?.after(map)
 }
 // A deck title or player name can contain a rules keyword. Keep this
 // presentation text intact instead of turning it into a nested button.
 for(const el of dialog.querySelectorAll('.rk-deck,.room-code-card,.room-players,.eyebrow,h2'))el.dataset.userText=''
 const header=ranked||dialog.querySelector('.sheet-heading,.eyebrow')
 header?.insertAdjacentHTML('beforebegin',mural({kind:ranked?'ranked':choices?'battle':'friend',pair:!!ranked}))
 const orbit=dialog.querySelector('.rk-orbit')
 if(orbit)orbit.innerHTML=mark('ranked')
}

function prepareDock(dock,attribute){
 if(!dock)return
 dock.classList.add('fp-dock','port-dock','garden-dock','lr-dock')
 dock.dataset.current='more'
 for(const button of dock.querySelectorAll('button')){
  const id=(button.dataset[attribute]||button.dataset.homeTab)?.replace(/^nav-/,'')
  if(!id)continue
  button.dataset.homeTab=id
  button.classList.add('lr-place')
  button.removeAttribute('aria-current')
  button.innerHTML=dockFace(id,text(button.getAttribute('aria-label')||id))
 }
 if(!dock.querySelector('#home-more'))dock.insertAdjacentHTML('beforeend',moreButton(true))
}
function back(button){
 if(!button)return
 button.classList.add('fp-back')
 button.innerHTML=mark('next')
}
const statusName={locked:'Locked',claimed:'Claimed',claimable:'Ready to claim'}
const rewardMark={pouch:'decks',chest:'chests',crystals:'factions'}
function mastery(award){
 const branch=`<path d="M-20 32Q-57 12-45-21" fill="none" stroke="#ffc874" stroke-width="2.5"/>
 <path d="M-45-19Q-53-31-41-43Q-35-28-45-19M-47-7Q-64-9-65-27Q-51-25-47-7M-47 7Q-62 9-69-8Q-52-7-47 7M-38 19Q-52 27-65 12Q-48 8-38 19M-27 30Q-33 42-55 32Q-44 22-27 30M-47-6Q-45-21-33-23Q-33-12-47-6M-43 11Q-46-2-32-10Q-32 4-43 11M-32 23Q-36 10-27 4Q-24 14-32 23" fill="#eab974"/>`
 return `<div class="fp-mastery" aria-hidden="true"><svg viewBox="-80 -54 160 108">
 ${branch}<g transform="scale(-1 1)">${branch}</g>
 <path fill="#af492d" stroke="#ffc779" stroke-width="2" d="M-26-32L0-41L26-32V10L0 35L-26 10Z"/>
 <path fill="#ffd47e" d="M-14-26L-8-20L0-30L8-20L14-26L9-14H-9ZM-6 15L0 10L6 15L0 22Z"/>
 </svg><b>${number(award)}</b></div>`
}

export function themeArena(host,v,unlocking,page){
 if(!active(host))return
 const shell=host.querySelector('.ar-shell'),plate=host.querySelector('.ar-plate')
 if(!shell||!plate)return
 const dock=shell.querySelector('nav')
 prepareDock(dock,'arenaNav')
 shell.classList.add('fp-page','fp-arena')
 shell.dataset.userText=''
 const arena=unlocking?v.pendingUnlock.arena:v.current
 shell.dataset.world=arena?.id||''
 const total=v.next?.threshold
 const ratio=Number.isSafeInteger(v.trophies)&&total>0?Math.min(v.trophies/total,1):0
 const intro=`<header class="fp-header"><button type="button" data-arena-back aria-label="Back to Battle" class="ar-back fp-back">${mark('next')}</button><h1>${unlocking?'Arena unlocked':'Arenas'}</h1></header>`
 const hero=mural({world:arena?.id})+`<div class="fp-caption"><h2>${text(arena?.name||'Arena progress')}</h2>${arena?.cap?`<span>Level cap ${number(arena.cap)}</span>`:''}</div>`
 const status='<div data-arena-status class="fp-status" role="status"></div>'
 if(unlocking){
  const pending=v.pendingUnlock
  const pages=Math.max(1,Math.ceil(pending.cards.length/3)),index=Math.max(0,Math.min(page,pages-1))
  const cards=pending.cards.slice(index*3,index*3+3).map(id=>{
   const def=Object.hasOwn(CA,id)?CA[id]:Object.hasOwn(CH,id)?CH[id]:null
   return `<div class="fp-card ar-unlock-card" aria-label="${text(def?.name||id)}, available to earn">${def?collectionFace(def):'<span>Preview unavailable</span>'}</div>`
  }).join('')
  const beacon=arena.id==='beacon-sound'
  plate.innerHTML=intro+hero+`<section class="fp-unlock"><h3>${cards?'New cards available to earn':beacon?'Three new milestones':'A new chapter of mastery'}</h3>
   ${cards?'<div class="fp-trio">'+cards+'</div>':(arena.cap?mastery(arena.cap):'')+(beacon?'<p>Enter to secure a floor of '+number(arena.threshold)+' trophies. Earn wildcards and a faction chest along the coast.</p>':'<p>Keep earning cards and training your crew.</p>')}
   ${pages>1?`<div class="fp-pager"><button data-arena-card-page="${index-1}" ${index===0?'disabled':''} aria-label="Previous available cards">${mark()}</button><span>${index+1} / ${pages}</span><button data-arena-card-page="${index+1}" ${index===pages-1?'disabled':''} aria-label="Next available cards">${mark()}</button></div>`:''}
   </section><button class="fp-primary" type="button" data-arena-enter="${text(pending.id)}">Enter arena</button>`+status
  return
 }
 const milestones=v.milestones.slice().sort((a,b)=>a.slot-b.slot).map(m=>`<button type="button" data-arena-milestone="${text(m.id)}" class="fp-stop fp-${m.status}">
   ${mark(rewardMark[m.kind])}<span><b>${text(m.name)}</b><small>${number(m.threshold)} trophies</small></span><em>${statusName[m.status]}</em>${mark()}</button>`).join('')
 const next=v.next?`<strong>${text(v.next.name)}</strong><small>Next arena</small>`:'<strong>Highest arena</strong>'
 const tally=v.available?`<div class="fp-tally"><div>${mark('ranked')}<b>${number(v.trophies)}${total?' / '+number(total):''}</b></div><div>${next}</div>
  ${total?`<div class="fp-track" role="progressbar" aria-label="Trophies toward next arena" aria-valuemin="0" aria-valuemax="${total}" ${Number.isSafeInteger(v.trophies)?'aria-valuenow="'+Math.min(v.trophies,total)+'"':''}><i style="width:${ratio*100}%"></i></div>`:''}</div>`:''
 plate.innerHTML=intro+hero+tally+`<h3 class="fp-road-title">Milestone rewards</h3><section class="fp-road" aria-label="Arena milestone rewards">${milestones||'<p>'+text(v.reason||'No milestone rewards listed.')+'</p>'}</section>
  ${v.pendingUnlock?'<p>Claim your milestone rewards to enter the next arena.</p>':''}
  ${!v.available&&v.canPractice?'<button type="button" data-arena-practice>Arena practice</button>':''}`+status
}

export function themeChest(root,{chest,faction,title,xp,source='',hub=''}){
 if(!active(root))return
 const find=selector=>root.querySelector(selector)
 const view=root.dataset.chestView
 const gallery=find('.ch-ready-region'),history=root.dataset.galleryState?.startsWith('history')
 const action=name=>find('[data-ch-action="'+name+'"]')
 const doc=root.ownerDocument
 const panel=doc.createElement('div')
 panel.className='fp-chest-body'
 root.classList.add('fp-page','fp-cache')
 root.dataset.userText=''
 root.dataset.faction=faction||''
 const dock=find('nav')
 prepareDock(dock,'chAction')
 const backButton=action('back')
 back(backButton)
 for(const b of root.querySelectorAll('.ch-button')){
  const name=b.dataset.chAction
  if(name==='back'||name.startsWith('nav-'))continue
  if(['prev','next','card-prev','card-next'].includes(name))b.innerHTML=mark()
  else b.textContent=b.getAttribute('aria-label')
  if(['open','view','continue','done','retry'].includes(name))b.classList.add('fp-primary')
 }
 const header=doc.createElement('header')
 header.className='fp-header'
 if(backButton)header.append(backButton)
 const heading=find('h1')
 if(heading){heading.classList.remove('ch-sr');header.append(heading)}
 panel.append(header)
 if(hub)panel.insertAdjacentHTML('beforeend',hub)
 const add=(...els)=>{for(const el of els)if(el)panel.append(el)}
 const pages=(prev,index,next)=>{
  if(!prev||!next)return
  const nav=doc.createElement('div')
  nav.className='fp-pager'
  nav.append(prev,index,next)
  add(nav)
 }
 const status=find('.ch-status')
 if(gallery){
  panel.insertAdjacentHTML('beforeend',mural({kind:'chests',chest:!!chest,pair:!chest,faction,opened:history})+
   `<div class="fp-cache-label"><small>${text(gallery.getAttribute('aria-label'))}</small>${chest?'<h2>'+text(title)+'</h2>':''}</div>`)
  add(find('.ch-empty-message'),find('.ch-history-meta'))
  if(chest&&!history){
   const when=chest.earnedAt?new Date(chest.earnedAt):null
   const date=when&&Number.isFinite(+when)?when.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}):''
   if(source||date){
    const info=doc.createElement('div')
    info.className='ch-history-meta'
    info.textContent=[source,date].filter(Boolean).join(' · ')
    add(info)
   }
  }
  if(chest?.odds&&!history){
   // The odds sealed with this chest, not the current ones.
   const odds=doc.createElement('details')
   odds.className='fp-chest-odds'
   odds.innerHTML='<summary>'+chest.rolls+(chest.rolls===1?' roll':' rolls')+' · Odds</summary><p>'+chest.odds.map(o=>'<span>'+text(o.rarity)+' '+Number(o.percent)+'%</span>').join('')+'</p>'
   add(odds)
  }
  if(!chest&&!history){
   panel.insertAdjacentHTML('beforeend',`<div class="fp-earn" role="group" aria-label="Battle for chests">
    <button type="button" data-ch-action="nav-campaign">${printMode('campaign','Campaign')}</button>
    <button type="button" data-ch-action="nav-ranked">${printMode('ranked','Ranked')}</button>
   </div>`)
  }
  pages(action('prev'),find('.ch-queue-index'),action('next'))
  add(action('open'),action('view'),action('history'),action('ready'))
  if(chest){
   const ticket=doc.createElement('div')
   ticket.className='fp-ticket'
   const label=panel.querySelector('.fp-cache-label')
   while(label.nextElementSibling)ticket.append(label.nextElementSibling)
   ticket.prepend(label)
   panel.append(ticket)
  }
 }else if(view==='victory'){
  panel.insertAdjacentHTML('beforeend',mural({chest:true,faction})+'<h2>'+text(title)+'</h2>')
  add(find('.ch-battle-tribute'),action('open'),action('later'))
 }else if(view==='reveal'){
  panel.insertAdjacentHTML('beforeend',mural({chest:true,faction,opened:true}))
  add(find('.ch-reveal-bank'),find('.ch-error-page'))
  pages(action('card-prev'),find('.ch-card-page'),action('card-next'))
  add(action('continue'))
 }else if(view==='recap'){
  const region=find('.ch-xp-region')
  const medal=region?.querySelector('.ch-xp-medal,.ch-xp-medal-other')
  if(medal&&xp?.generalId&&CH?.[xp.generalId]){
   medal.insertAdjacentHTML('beforebegin','<span class="fp-medal">'+crewPortrait(xp.generalId)+'</span>')
   medal.remove()
  }
  add(find('.ch-reward-scroll'),region,action('done'))
 }else{
  // Only the full-page chest route has space for the painted header.
  if(root.closest('.progression-chest-page')&&find('[data-ch-action="retry"]'))panel.insertAdjacentHTML('beforeend',mural({chest:true,faction}))
  add(find('.ch-load-panel'))
 }
 add(status)
 root.replaceChildren(panel)
 if(dock)root.append(dock)
}
