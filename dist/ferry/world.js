import {themeProgress} from './progression.js'
import {mark, crossing, wordmark, emblem, dockFace, printMode, rally, territory} from './harbor.js'
import {crewPortrait} from './field.js'
const factions={
  robots:['The Circuit','Mechanarch','mechanarch','Machine & current'],
  aliens:['The Bloom','Matriarch','matriarch','Spores & swarms'],
  squirrels:['The Bramblefolk','King Briar','kingbriar','Roots & ambush'],
  frost:['The Rimebound','Wintermere','wintermere','Frost & control']
}
const modes={
 'home-ranked':['ranked','Ranked'], 'home-arenas':['arenas','Arenas'], 'campaign-trail':['campaign','Campaign'],
 'home-chests':['chests','Chests'], 'play-friend':['friend','Friend'], 'quick-play':['custom','Custom']
}
const tether=`<svg class="quay-tether" viewBox="0 0 400 44" preserveAspectRatio="none" aria-hidden="true">
 ${[0,1].map(i=>`<g transform="${i?'translate(400 0) scale(-1 1)':''}">
 <path d="M0 5Q35 27 86 19M0 10Q33 34 86 22" stroke="#cc975d" stroke-width="1.6" fill="none"/>
 <path d="M78 15H89V28H78Z" fill="#edbe73"/><path d="M81 16H86V27H81Z" fill="#934635"/>
 <g transform="translate(51 21)"><g class="quay-knot" style="animation-delay:-${i*2.1}s">
 <path d="M-8 -4L-6 16 0 11 6 16 8 -4Z" fill="#b7492d"/><path d="M0 -8L8 0 0 7 -8 0Z" fill="#ffda88"/><path d="M0 -5L4 0 0 4 -4 0Z" fill="#317375"/>
 </g></g></g>`).join('')}</svg>`
const ticket=`<svg aria-hidden="true" class="quay-ticket" viewBox="0 0 118 48" preserveAspectRatio="none">
 <path d="M1 4L8 1H110L117 4 114 38 106 44 58 47 10 44 4 38Z" fill="#14242e"/>
 <path d="M1 3L8 1H110L117 3 114 35 106 41 58 44 10 41 4 35Z" fill="var(--ticket)" stroke="#c49661" stroke-width="1.25"/>
 <path d="M5 5L110 3 113 7 90 6 8 7 7 16ZM7 32L15 38 47 40 16 40ZM70 40L104 37 111 30 109 36 104 40Z" fill="#eab276" opacity=".45"/>
 <path d="M1 3L12 1 2 10ZM117 3L106 1 116 10ZM52 43L59 40 66 43 59 46Z" fill="#ecc084"/>
 </svg>`
const welcomeHelp='Learn to move, attack and win in four training battles.'
export const welcomePortalHTML=()=>`<div class="port-landing">
 ${crossing('mechanarch',2)}${wordmark}
 <div class="port-choices"><h2 id="welcome-portal-title">Your first battle</h2>
 <p id="welcome-portal-description"><span class="quay-reading">${welcomeHelp}</span></p>
 <span class="sr-only" hidden id="welcome-portal-summary">${welcomeHelp}</span>
 <button id="first-tutorial-start" class="port-command port-primary" type="button">${rally('Start training')}</button>
 <button id="first-tutorial-skip" class="port-command" type="button">Skip training</button>
 <small>Replay any battle in Settings → Help &amp; Tutorials.</small></div></div>`
export function bindWelcomePortal(dialog,{choose,reduced}){
 // The visible sentence includes interactive glossary buttons. Keep the spoken summary plain.
 dialog.setAttribute('aria-describedby','welcome-portal-summary')
 dialog.tabIndex=-1
 dialog.focus({preventScroll:true})
 for(const button of dialog.querySelectorAll('#first-tutorial-start, #first-tutorial-skip')){
  button.onclick=async()=>{
   if(dialog.hasAttribute('aria-busy'))return
   dialog.setAttribute('aria-busy','true')
   const choice=button.id==='first-tutorial-start'?'tutorial':'skip'
   try{
    if(!reduced()&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&dialog.animate)
     await dialog.animate([{opacity:1},{opacity:.3}],{duration:170,easing:'ease-in',fill:'forwards'}).finished.catch(()=>{})
    await choose(choice)
   }finally{
    if(dialog.isConnected){
     dialog.getAnimations().forEach(a=>a.cancel())
     dialog.removeAttribute('aria-busy')
    }
   }
  }
 }
}
export function dock(tab,tabs){
 return '<nav class="garden-dock port-dock" aria-label="Main menu" data-current="'+tab+'">'+tabs.map(([id,title])=>`<button type="button" data-home-tab="${id}" aria-label="${title}" ${id===tab?'aria-current="page"':''}>
  ${dockFace(id,title)}</button>`).join('')+'</nav>'
}
export function learnLanding({settingsHTML}){
 return `<div class="home-art-plane port-learn" data-approved-secondary="learn">
 <details class="secondary-settings"><summary aria-label="Settings">${mark('settings')}</summary><div class="home-ill-menu-panel secondary-settings-panel">${settingsHTML}</div></details>
 ${crossing('patch',1)}<h1 class="harbor-title">Learn</h1>
 <section class="port-study"><h2><span class="quay-heading">Field guide</span></h2>
 ${[['tutorial','Guided first match'],['rules','How to play'],['factions','Factions'],['keywords','Glossary'],['puzzles','Tactical puzzles']].map(([id,label])=>`<button type="button" data-learn="${id}" class="port-command ${id==='tutorial'?'port-primary':''}">${id==='tutorial'?rally(label):ticket+emblem(id)+label}</button>`).join('')}</section>
 </div>`
}
export function factionLanding(){
 return `<div class="home-art-plane port-factions" data-approved-secondary="factions">
 <h1>Factions</h1>
 ${Object.entries(factions).map(([id,[faction,name,leader,ability]],index)=>`
 <section class="port-house" data-clan="${id}">
 ${territory(id)}
 <button data-open-faction="${id}" aria-label="${faction}"><small>0${index+1} &nbsp; ◆ &nbsp; ${ability}</small><strong>${faction}</strong><span>View crew &nbsp;›</span></button>
 <button data-unit-info="${leader}" aria-label="${name}, general. Open details">${crewPortrait(leader,true)}<b>${name}</b></button>
 </section>`).join('')}
 </div>`
}
// A continuous strip of painted coast anchors utility pages to the same
// harbor. The actual title and close button stay live at every zoom level.
const headland=`<svg class="log-headland" viewBox="0 0 360 76" preserveAspectRatio="none" aria-hidden="true">
 <path fill="#233747" d="M0 0H360V76H0Z"/>
 <path fill="#2e5861" d="M0 13L72 39 119 47 204 48 270 39 330 18 360 25V76H0Z"/>
 <circle fill="#f4b969" cx="53" cy="39" r="23"/><circle fill="#ffe7a6" cx="53" cy="39" r="17"/>
 <path fill="#477d79" d="M0 52L30 40 48 44 67 39 92 52 123 54 146 49 202 51 235 54 277 41 299 45 358 30 360 76H0Z"/>
 <path fill="#254954" d="M0 62L66 55 92 59 174 56 239 57 295 54 360 48V76H0Z"/>
 <path fill="#162d39" d="M0 29L17 41 30 46 43 58 76 62 37 63 30 69H0ZM254 61L280 57 301 47 323 50 360 39V76H338L329 69 301 67 311 63Z"/>
 <path fill="#b94b32" d="M49 57L60 30Q62 49 80 56Z"/><path fill="#ffe7ac" d="M58 31L43 54 53 53Z"/>
 <path fill="#222536" d="M43 56Q59 60 86 56L78 62H51ZM287 55L292 28H301L304 55Z"/>
 <path fill="#d46740" d="M289 28L296 19 304 28ZM293 37H301L302 43 292 46Z"/>
 <path fill="#ffde90" d="M293 29H300V35H293Z"/><path class="log-ray" fill="#ffde90" d="M296 32L237 39 292 34Z"/>
 <path class="log-tide" stroke="#edbe78" fill="none" d="M50 65L82 64M63 68L72 67M270 65L305 65"/><path stroke="#edbe78" fill="none" d="M92 64H157L167 67M193 67L203 64H268"/>
 <path fill="#f9cc83" d="M180 60L186 65 180 70 174 65ZM26 8L27 12 30 13 27 14 26 18 25 14 22 13 25 12ZM257 10L258 12 261 13 258 14 257 17 256 14 253 13 256 12Z"/>
</svg>`
const nightWatch=`<svg class="log-headland" viewBox="0 0 360 76" preserveAspectRatio="none" aria-hidden="true">
 <path fill="#213546" d="M0 0H360V76H0Z"/>
 <path fill="#27505c" d="M0 52Q48 34 88 57T193 61T360 38V76H0Z"/>
 <path fill="#36686d" d="M0 67Q59 45 107 65T244 59T360 60V76H0Z"/>
 <g transform="translate(53 36)" stroke="#e6b878">
  <circle r="18" fill="#1b3646"/><circle r="15" fill="none" opacity=".5"/>
  <path d="M0-25L4-5L21 0L4 4L0 22L-4 4L-20 0L-4-5Z" fill="#b86944"/>
  <path d="M0-25V0L-4-5ZM21 0H0L4-5ZM0 22V0L4 4ZM-20 0H0L-4 4Z" fill="#ffe1a3" stroke="none"/>
 </g>
 <path fill="#ffdd9b" d="M82 13L83 16L86 17L83 18L82 21L81 18L78 17L81 16ZM267 7L269 12L274 14L269 16L267 21L265 16L260 14L265 12ZM182 60L188 65L182 70L176 65Z"/>
 <path fill="none" stroke="#e6b878" d="M66 65H170M194 65H292"/>
</svg>`
function harborSettings(panel){
 const menu=panel.closest('details')
 const title=panel.querySelector('.guide-sign,h2')
 if(!menu||!title)return
 panel.classList.add('log-settings')
 const head=document.createElement('header')
 head.className='log-cap'
 head.innerHTML=headland+'<button type="button" class="log-dismiss" aria-label="Close settings">×</button>'
 title.replaceWith(head)
 head.prepend(title)
 head.querySelector('button').onclick=()=>{
   menu.open=false
   menu.querySelector('summary').focus({preventScroll:true})
 }
 const modes=panel.querySelector('.mode-switch')
 if(modes)modes.insertAdjacentHTML('beforebegin','<div class="log-rule" aria-hidden="true">Battle mode</div>')
 const guide=panel.querySelector('#learn')
 if(guide){guide.classList.remove('icon-btn');guide.style.setProperty('width','100%','important');guide.style.setProperty('max-width','none','important');guide.textContent='Help & Tutorials';guide.setAttribute('aria-label','Help & Tutorials');head.after(guide)}
 const rows={'#learn':'learn','#home-difficulty':'custom','#home-ai-opponents':'friend','.arena-row':'battle','#customize':'decks','#resume':'battle','#resume-online':'battle','#secondary-settings-trigger':'settings'}
 for(const [key,id] of Object.entries(rows)){
   const el=panel.querySelector(key)
   if(!el)continue
   const caption=document.createElement('span')
   caption.className='log-caption'
   caption.append(...el.childNodes)
   el.classList.add('log-option')
   el.append(caption)
   el.insertAdjacentHTML('afterbegin',id==='settings'?mark(id):emblem(id))
   el.insertAdjacentHTML('beforeend',mark())
 }
 const privacy=panel.querySelector('.home-privacy-link')
 if(privacy)panel.append(privacy)
}
export function themeDialog(dialog,active){
 for(const panel of dialog.querySelectorAll('.home-ill-menu-panel'))harborSettings(panel)
 const plane=dialog.querySelector('[data-cohesive-home]')
 for (const el of dialog.querySelectorAll('#home-sound'))el.innerHTML=mark(el.id==='learn'?'help':(el.getAttribute('aria-label')||'').includes('off')?'sound':'mute')
 for (const el of dialog.querySelectorAll('.chapter-choice'))el.insertAdjacentHTML('afterbegin',mark(el.id==='play-create'?'campaign':el.id==='play-signin'?'friend':'battle'))
 if(plane){
   const commander=factions[active]?.[2]||'mechanarch'
   plane.insertAdjacentHTML('afterbegin',crossing(commander)+wordmark)
   const panel=plane.querySelector('section.home-command-menu')
   panel.classList.add('port-panel')
   const play=panel.querySelector('#battle')
   const resume=play.classList.contains('menu-resume')
   play.classList.add('port-command','port-primary')
   play.innerHTML=rally(resume?'Resume':'Battle')
   const account=plane.querySelector('#home-account-entry')
   account.insertAdjacentHTML('afterbegin',emblem('account'))
   for(const [id,[icon,label]] of Object.entries(modes)){
     const el=panel.querySelector('#'+id)
     const utility=['friend','custom','tutorial'].includes(icon)
     el.classList.add('port-command',utility?'quay-tool':'quay-mode')
     el.innerHTML=utility?ticket+emblem(icon)+'<span>'+label+'</span>':printMode(icon,label)
   }
   const deck=panel.querySelector('#change-deck')
   deck.classList.add('port-command')
   deck.insertAdjacentHTML('afterbegin',tether+emblem('decks'))
   deck.insertAdjacentHTML('beforeend',mark())
   plane.querySelector('.art-settings summary').innerHTML=mark('settings')
 }
 const house=dialog.querySelector('.home-shell')
 if(house)house.dataset.harborTab=house.querySelector('.garden-dock')?.dataset.current||'account'
 if(!house&&!dialog.querySelector('.port-landing,.fc-detail'))dialog.classList.add('port-sheet')
 themeProgress(dialog)
 prepareLog(dialog)
}
function prepareLog(dialog){
 // Only simple paper pages use the cap. Battle inspectors, the rope menu,
 // and the crew, deck and league murals have their own illustrated frames.
 const target=dialog.querySelector('.home-account')||dialog
 const sign=target.querySelector('h2')
 if(dialog.matches('.result-sheet')){
   dialog.classList.add('voyage-result')
   // Outcomes, medal names and the winner's quote are summary text. Turning
   // words in them into rules buttons fragments both lines and focus order.
   for(const summary of dialog.querySelectorAll('.eyebrow,h2,p,.podium,.rs-table,.rs-mvp,.rs-record'))summary.dataset.userText=''
   const heading=dialog.querySelector('.eyebrow')
   const rounds=dialog.querySelector('.result-rounds')
   if(heading&&rounds){
     const line=document.createElement('div')
     line.className='voyage-tally'
     heading.before(line)
     line.append(heading,rounds)
   }
   const symbol=paths=>'<svg class="quay-emblem" aria-hidden="true" viewBox="0 0 48 48">'+paths+'</svg>'
   const eye=symbol('<path fill="#ffe5a7" d="M1 24Q23-8 47 24Q24 56 1 24Z"/><circle fill="#893c2a" cx="24" cy="24" r="10"/><circle fill="#24343c" cx="24" cy="24" r="6"/><circle fill="#ffeccc" cx="27" cy="20" r="3"/>')
   const home=symbol('<path fill="#ffe8b2" d="M3 21L23 3 45 21 40 26V42H27V29H20V42H7V25Z"/><path fill="#cf743d" d="M1 21L23 2 47 21 43 26 23 11 5 26Z"/>')
   for(const [id,icon] of Object.entries({
     'online-retry':emblem('battle'),'online-home':home,'online-campaign':emblem('rules'),'online-view-final':eye,
     'trial-back':emblem('factions'),'trial-again':emblem('battle'),'result-home':home
   }))dialog.querySelector('#'+id)?.insertAdjacentHTML('afterbegin',icon)
 }
 const plain=dialog.classList.contains('standard-sheet')&&!dialog.querySelector('.fp-mural,.painted-popup,.fc-detail,.crew-hero,.setup-shell,.rk-head,.rp-menu,.rv-mast,.battle-info,.fp-panel')&&!dialog.matches('.battle-evo-sheet,.reward-page:not(.result-sheet),.reserve-journal,.rope-pause,.battle-info,.fp-sheet')
 if(sign&&(target!==dialog||plain||dialog.matches('.guide-board,.first-chapter-sheet,.journal-sheet,.saved-match-sheet'))){
   target.classList.add('log-paper')
   if(sign.matches('.guide-sign')){sign.textContent=sign.textContent.trim();sign.classList.remove('guide-sign')}
   sign.classList.add('log-title')
   sign.insertAdjacentHTML('afterbegin',dialog.matches('.home-preferences-sheet,.guide-board')?nightWatch:headland)
 }
 for(const [selector,glyph] of Object.entries({'#rematch':'battle','#watch':'rules','#again':'custom','#keep-match':'battle'})){
   const el=target.querySelector(selector)
   if(el)el.insertAdjacentHTML('afterbegin',emblem(glyph))
 }
 if(target.matches('.fp-battle')){
   const choices={'battle-ranked':'battle','battle-practice':'tutorial','battle-campaign':'rules','battle-collection':'decks','battle-resume':'battle'}
   for(const [id,icon] of Object.entries(choices)){
     const item=target.querySelector('#'+id)
     if(!item)continue
     const [label,hint]=item.textContent.split(' · ')
     const copy=document.createElement('span')
     copy.textContent=label
     if(hint){
       const small=document.createElement('small')
       small.textContent=hint
       copy.append(small)
     }
     item.replaceChildren(copy)
     item.insertAdjacentHTML('afterbegin',emblem(icon))
     item.insertAdjacentHTML('beforeend',mark())
     item.classList.add('log-path')
   }
 }
 for(const pane of dialog.querySelectorAll('.help-body,.crew-page')){
   const sync=()=>pane.classList.toggle('log-has-more',pane.scrollHeight>pane.scrollTop+pane.clientHeight+6)
   const watch=new ResizeObserver(sync)
   watch.observe(pane)
   for(const child of pane.children)watch.observe(child)
   pane.addEventListener('scroll',sync,{passive:true})
   sync()
 }
 if(target.matches('.match-setup')){
   const view=target.querySelector('.setup-view'),footer=target.querySelector('.setup-foot')
   if(view&&footer){
     const cue=document.createElement('button')
     cue.className='log-scroll'
     cue.type='button'
     cue.textContent='More settings ↓'
     cue.onclick=()=>view.scrollBy({top:view.clientHeight*.78,behavior:'instant'})
     footer.before(cue)
     const sync=()=>{cue.hidden=view.scrollHeight-view.clientHeight-view.scrollTop<8}
     view.addEventListener('scroll',sync,{passive:true})
     const observer=new ResizeObserver(sync)
     observer.observe(view)
     for(const child of view.children)observer.observe(child)
     sync()
   }
 }
}
