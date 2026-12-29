// Printed scenery for the screens between battles. No icons or lettering are baked into a bitmap.
import {lantern} from './trimmings.js'
import {harborActor} from './harbor-pastimes.js'
import {crewPortrait} from './field.js'
const glyphs={
 mute:'M3 9H7L13 4V20L7 15H3ZM17 9L23 15M17 15L23 9',
 sound:'M3 9H7L13 4V20L7 15H3ZM16 8Q20 12 16 16M19 5Q25 12 19 19',
 help:'M3 12A9 9 0 1 1 21 12A9 9 0 1 1 3 12ZM9 9Q10 5 14 7Q18 10 12 13V14M12 17V17.1',
 battle:'M4 3L8 4L21 18L18 21L4 7ZM4 20L6 17M15 9L20 3M15 3L20 3L20 8M3 14L10 21M14 21L21 14',
 decks:'M7 3L20 5L18 21L5 19ZM3 5L1 17L5 18M13 8L16 12L12 15L9 11Z',
 factions:'M2 6L8 11L12 4L16 11L22 6L19 18L5 18ZM6 21H18',
 learn:'M12 7Q8 4 2 5V18Q7 17 12 20Q17 17 22 18V5Q15 4 12 7V20',
 ranked:'M6 4H18Q19 13 12 16Q5 13 6 4ZM6 6H2Q2 12 8 12M18 6H22Q22 12 16 12M12 16V20M8 21H16',
 campaign:'M2 6L8 3L16 6L22 3V18L16 21L8 18L2 21ZM8 3V18M16 6V21M10 10L14 14M10 14L14 10',
 arenas:'M2 18L10 4L14 10L17 7L23 18ZM6 12L10 11L13 14L15 11M4 21H20',
 chests:'M2 10V8Q2 4 6 4H18Q22 4 22 8V19H2ZM2 10H22M7 4V19M17 4V19M11 10L12 14L13 10',
 friend:'M2 20Q2 13 8 13Q14 13 14 20M5 7A3 3 0 1 1 11 7A3 3 0 1 1 5 7M15 13Q21 13 22 20M15 4A3 3 0 1 1 15 10',
 custom:'M3 6H8M13 6H21M11 3L14 6L11 9L8 6ZM3 17H12M18 17H21M15 14L18 17L15 20L12 17Z',
 tutorial:'M2 10L12 4L22 10L12 15ZM6 12V17Q12 21 18 17V12M22 10V18',
 rules:'M4 3H20L19 21H5ZM8 8H16M8 12H16M8 16H12',
 keywords:'M3 4H12L21 13L13 21L3 12ZM7 8H8',
 puzzles:'M4 7H9C5 0 19 0 15 7H21V13C13 9 13 22 21 18V21H4V16C11 20 11 8 4 12Z',
 settings:'M12 3V6M12 18V21M3 12H6M18 12H21M5 5L8 8M16 16L19 19M5 19L8 16M16 8L19 5M18 12A6 6 0 1 1 6 12A6 6 0 1 1 18 12M13 12A1 1 0 1 1 11 12A1 1 0 1 1 13 12',
 next:'M9 6L15 12L9 18'
}
export const mark=id=>'<svg class="harbor-mark" aria-hidden="true" viewBox="0 0 24 24"><path d="'+(glyphs[id]||glyphs.next)+'" stroke="currentColor" stroke-width="1.9" fill="none" stroke-linejoin="round" stroke-linecap="round"/></svg>'
const row=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
// Little woodcuts are separate from their cloth, so pressing a sign can
// move the insignia without nudging the words or the button hit area.
const cut=(fill,d)=>'<path fill="'+fill+'" d="'+d+'"/>'
const gilt='#ffdc8e',paper='#fff3d0',ochre='#e29b4b',rust='#b95032',dark='#192d39',jade='#468981',water='#9cd5bd'
const blade=cut(dark,'M7 2L14 5 32 27 38 24 39 27 34 32 41 39 37 43 30 35 25 39 22 36 26 31 6 11Z')+
 cut(paper,'M7 3L14 6 32 28 27 31 8 11Z')+cut(gilt,'M7 3L30 29 27 31 8 11Z')+
 cut(ochre,'M29 31L32 29 40 39 37 41Z')+cut(gilt,'M22 36L37 23 39 27 25 39ZM35 40L39 36 43 40 39 44Z')
const etching={
 rules:cut(ochre,'M3 9Q1 4 9 4H40Q48 4 45 14H34V42H4Q-2 37 3 31H8V15H3Z')+cut(paper,'M8 6H39Q33 6 34 14V37Q31 32 25 32H9V11Z')+cut(rust,'M14 13H29V16H14ZM14 19H27V22H14ZM14 25H30V28H14Z'),
 keywords:cut(gilt,'M1 6L22 2 47 23 27 45 4 26Z')+cut('#9c493a','M6 9L21 6 41 24 27 39 8 24Z')+cut(paper,'M10 13L14 10 18 14 14 17ZM19 25L28 16 30 19 21 28ZM24 30L33 21 35 24 26 33Z'),
 puzzles:cut(gilt,'M4 10H17Q14 1 23 1Q32 1 29 10H37V20Q47 16 47 25Q47 33 37 30V41H25Q30 32 21 32Q12 32 16 41H4V29Q14 33 14 24Q14 15 4 20Z')+cut(rust,'M17 22L23 14 30 22 23 30Z')+cut(paper,'M6 12H15V15H6Z'),
 battle:'<g transform="translate(48 0) scale(-1 1)">'+blade+'</g>'+blade+cut(dark,'M24 22L31 30 24 38 17 30Z')+cut(gilt,'M24 24L29 30 24 36 19 30Z')+cut(rust,'M24 27L26 30 24 33 22 30Z'),
 decks:cut(ochre,'M1 12L19 5 30 35 12 43Z')+cut(rust,'M4 14L17 8 27 34 13 40Z')+cut(dark,'M10 4L33 3 35 40 11 40Z')+cut(paper,'M12 5L32 4 33 39 13 39Z')+cut(dark,'M24 2L48 9 37 45 13 38Z')+cut(gilt,'M25 4L46 10 36 43 15 37Z')+cut(jade,'M26 7L43 12 35 40 18 35Z')+cut(dark,'M34 11L37 25 27 34 23 21Z')+cut(paper,'M33 15L34 24 28 30 26 22Z'),
 factions:cut(rust,'M4 15L24 26 44 13 38 36 24 44 9 36Z')+cut(gilt,'M1 11L15 19 16 11 20 14 24 4 30 14 34 11 34 19 47 10 40 32 24 39 8 32Z')+cut(ochre,'M5 17L14 25 35 25 44 16 39 30 24 37 9 30Z')+cut(paper,'M9 22L22 26 21 30 13 27ZM25 27L40 21 36 26 27 30Z')+cut(dark,'M24 11L33 23 24 34 16 23Z')+cut(jade,'M24 14L30 23 24 31 18 23Z')+cut(water,'M24 15L25 24 18 23Z'),
 learn:cut(ochre,'M1 11Q14 8 24 16Q31 10 47 10L46 39Q33 36 25 42Q15 36 2 39Z')+cut(rust,'M3 12Q16 10 24 17Q31 11 45 12V37Q35 34 24 40Q15 34 3 36Z')+cut(paper,'M4 7Q15 6 23 13V37Q13 31 5 32ZM25 13Q34 5 44 6L43 32Q34 31 25 37Z')+cut('#be8c53','M24 13L28 11 26 36 23 37ZM8 13L18 15 19 17 8 15ZM8 18L19 20V22L8 20ZM9 24L16 25V27L9 26Z')+cut(rust,'M35 8L40 7 39 27 36 23 32 28Z'),
 account:cut(gilt,'M10 42Q4 34 9 29L19 26Q13 23 14 15Q14 5 24 5Q34 5 34 15Q34 23 29 26L40 29Q44 36 38 42L24 45Z')+cut(jade,'M13 30L24 36 34 30 25 43Z'),
 friend:cut(gilt,'M2 38Q4 29 14 27Q6 24 8 15Q13 6 22 12L26 18Q25 24 19 27Q27 28 30 38Z')+cut(water,'M29 26Q24 22 27 14Q33 6 41 13Q46 21 36 26Q45 28 47 37H34Q34 30 29 26Z'),
 custom:cut(gilt,'M2 12H11L16 5 22 12H46V17H22L16 23 11 17H2ZM2 30H26L32 24 38 30H46V35H37L32 42 26 35H2Z')+cut(rust,'M16 10L20 14 16 18 12 14ZM32 29L35 32 32 36 28 32Z'),
 tutorial:cut(gilt,'M0 18L25 6 48 17 24 29ZM10 26L24 33 38 26 37 34 24 41 11 34ZM43 23L46 21V36H42Z')
}
export const emblem=id=>'<svg class="quay-emblem" aria-hidden="true" viewBox="0 0 48 48">'+etching[id]+'</svg>'
const sparkle=(x,y,r)=>`<g transform="translate(${x} ${y}) scale(${r})"><path class="quay-star" fill="${paper}" d="M0-8L1-1 6 0 1 1 0 7 -1 1 -6 0 -1-1Z"/></g>`
const boards={
 ranked:cut('#44526a','M0 0H100V72H0Z')+cut('#72858d','M0 0Q44 18 100 6V38H0Z')+
  cut('#d9ac7f','M0 3L39 14 24 14 40 17 4 15ZM70 21L100 13 99 19Z')+
  cut('#2b384b','M0 10L21 24 19 16 34 35 36 24 50 42 72 26 73 33 100 14V72H0Z')+
  cut('#a55a45','M2 31Q19 50 44 53L6 48ZM98 32Q81 48 54 53L93 50Z')+
  cut(ochre,'M27 12H73Q74 30 57 32L52 33V42L61 46V49H39V46L48 42V33L42 32Q25 29 27 12Z')+
  cut('#44526a','M31 15H39L43 29Q33 27 31 15ZM69 15H61L57 29Q67 27 69 15Z')+
  cut('#c5753b','M35 8H65Q64 32 50 38Q35 32 35 8Z')+cut(gilt,'M37 9H56Q55 27 51 35Q37 29 37 9Z')+
  cut(paper,'M34 8H66V12H34ZM39 14L42 14 43 24 40 21ZM38 46H62L64 49H36Z')+
  cut(rust,'M50 14L56 22 50 30 44 22Z')+sparkle(63,9,1)+sparkle(28,31,.6),
 arenas:cut('#62a297','M0 0H100V70H0Z')+'<circle fill="#ffdc9c" cx="64" cy="21" r="15"/>'+
  cut(paper,'M6 19L21 15 35 18 25 20ZM52 15L86 9 92 13 76 15Z')+
  cut('#386568','M0 24L22 35 49 5 65 33 93 18 100 27V70H0Z')+
  cut('#bccdb2','M20 35L49 5 62 28 48 16 43 23 41 18ZM77 28L93 18 103 28 91 22 89 26 88 23Z')+
  cut('#20464c','M0 17L36 36 72 35 100 24V70H0Z')+
  cut(water,'M22 37L81 36Q60 38 72 41L35 46 69 50 42 55 22 50 46 43Z')+
  cut(gilt,'M37 43L65 38 56 42 73 43 40 46Z')+
  cut(dark,'M0 42L26 39 34 45 12 53 40 59 100 47V72H0ZM69 44L75 27 82 38 88 19 95 40 100 39V55L49 53ZM11 39L17 19 19 30 23 24 28 39Z')+
  cut(rust,'M53 44L51 25Q58 29 62 43Z')+cut(paper,'M49 28L44 43 50 43Z')+cut(dark,'M43 45H64L60 48H47Z'),
 campaign:cut('#d48156','M0 0H100V70H0Z')+'<circle fill="#ffdc91" cx="40" cy="26" r="24"/>'+
  cut(paper,'M5 16L49 12 42 16ZM60 22L90 14 88 19Z')+
  cut('#a25840','M0 11L32 32 45 23 67 35 100 19V70H0Z')+
  cut('#683e3e','M0 30L31 38 46 29 67 27 75 35 100 28V70H0Z')+
  cut('#3a3340','M40 33V20L45 10 49 21 49 25 54 24 54 14 59 4 65 14 65 20 71 16 76 22V39ZM1 27L17 41 33 44 21 53 29 58 83 47 99 42V74H1Z')+
  cut('#cc7551','M41 31V21L44 20V30ZM55 25V14H59V25ZM68 29V22H71V31Z')+
  cut(gilt,'M51 35Q50 24 56 27V33Q87 36 50 41Q22 46 68 48L41 58H29Q47 51 40 51Q6 43 49 39Q74 36 51 35Z')+sparkle(58,29,.6),
 chests:cut('#563a43','M0 0H100V70H0Z')+
  cut('#97513d','M0 10L34 27 27 0 44 24 60 0 56 24 93 4 69 34 100 29V55H0Z')+
  cut('#cd7443','M3 43L36 29 23 10 42 23 48 1 60 24 82 12 65 38 96 39V56H0Z')+
  cut('#362b37','M0 31L21 40 36 42 70 45 100 37V72H0Z')+
  cut(dark,'M21 29L26 15 36 10 68 9 76 14 80 25 78 51 29 53Z')+
  cut(ochre,'M24 28L28 17 35 12 66 11 74 15 78 24 75 49 31 50Z')+
  cut(rust,'M30 24L35 15 57 14 62 24ZM33 34L61 31 59 46H35Z')+cut('#803634','M63 45L66 31 74 29 72 45ZM66 23L63 14 70 16 74 23Z')+
  cut(paper,'M24 27L78 24V27L24 31ZM31 30L39 13 43 13 37 30 38 48 34 49ZM54 12L58 11 64 25 62 48H58L60 26Z')+
  cut(dark,'M40 25L52 23 54 36 42 38Z')+cut(gilt,'M43 26L50 25 52 35 44 36Z')+cut(dark,'M45 29L47 27 50 29 49 34 47 34Z')+sparkle(68,11,1.1)+sparkle(19,27,.8)
}
// The same four places on the harbor, collection, progression and campaign screens.
const spot=i=>`<i class="lr-spot" style="--n:${i}" aria-hidden="true"></i>`
export const dockFace=(id,title)=>(id==='battle'?emblem(id):spot({decks:1,factions:2,more:3}[id]))+`<span>${title}</span>`
export const moreButton=current=>`<button type="button" class="lr-place" id="home-more" aria-label="More" aria-expanded="false" ${current?'aria-current="page"':''}>${dockFace('more','More')}</button>`
const pennants={
 'campaign-trail':['Campaign',spot(0)],
 'home-ranked':['Ranked',cut('#1b3a40','M11 5H37Q38 24 27 27V34L34 38V42H14V38L21 34V27Q10 24 11 5Z')+cut('#eaa544','M13 7H35Q35 23 25 25V35L32 39V40H16V39L23 35V25Q13 23 13 7Z')+cut('#f7dfae','M15 7H22Q20 17 24 24 14 21 15 7Z')+cut('#eaa544','M12 9H5Q5 20 15 21L14 18Q9 17 9 12H12ZM36 9H43Q43 20 33 21L34 18Q39 17 39 12H36Z')],
 'home-arenas':['Arenas',cut('#1b3a40','M3 41L17 13 24 22 31 7 46 41Z')+cut('#5f9d8c','M6 40L17 17 23 26 14 40Z')+cut('#eaa544','M17 40L31 12 43 40Z')+cut('#f7dfae','M31 12L37 26 32 23 29 28 25 25Z')+cut('#b5492f','M30 1V10H32V6L40 3.500Z')],
 'home-chests':['Chests',cut('#1b3a40','M5 19Q6 7 16 7H34Q43 8 43 19V41H5Z')+cut('#a8653a','M8 21H40V38H8Z')+cut('#c98146','M8 19Q8 10 16 10H33Q40 11 40 19Z')+cut('#eaa544','M8 18.500H40V22H8ZM13 10H17V38H13ZM31 10H35V38H31Z')+cut('#f7dfae','M20 17H28V27L24 30 20 27Z')+cut('#1b3a40','M23 20H25V25H23Z')],
 'play-friend':['Friend',emblem('friend')],'quick-play':['Custom',emblem('custom')],'home-help':['Help',emblem('learn')]
}
export function morePlaces(menu){
 const more=document.createElement('div');more.id='home-more-places';more.className='lr-more';more.hidden=true;more.setAttribute('role','group');more.setAttribute('aria-label','More places')
 more.innerHTML='<i class="lr-rope" aria-hidden="true"></i><i class="lr-rope" aria-hidden="true"></i>'
 for(const [id,[label,art]] of Object.entries(pennants)){
  const el=menu?.querySelector('#'+id)||Object.assign(document.createElement('button'),{type:'button',id})
  const icon=art.startsWith('<path')?`<svg viewBox="0 0 48 48" aria-hidden="true">${art}</svg>`:art
  el.className='lr-pennant';el.innerHTML=icon+`<span>${label}</span>`;more.append(el)
 }
 return more
}
// Outside Home the menu floats above the current view. Dismissal preserves
// its current scroll, selection and keyboard focus, including in Campaign.
export function wireMore(root,choose){
 root.addEventListener('click',e=>{
  const button=e.target.closest('#home-more')
  if(!button||button.closest('[data-lantern-home]'))return
  const panel=document.createElement('dialog'),places=morePlaces()
  panel.className='lr-popup'
  panel.setAttribute('aria-label','More places')
  places.hidden=false
  panel.append(places)
  document.body.append(panel)
  document.dispatchEvent(new CustomEvent('relay:places',{detail:panel}))
  const box=button.parentElement.getBoundingClientRect()
  panel.style.setProperty('--rail',Math.max(0,innerHeight-box.top)+'px')
  panel.style.setProperty('--center',box.x+box.width/2+'px')
  button.setAttribute('aria-expanded','true')
  const dismiss=()=>{
   button.setAttribute('aria-expanded','false')
   panel.remove()
  }
  panel.onkeydown=event=>{if(event.key==='Escape'||event.key==='Tab')event.stopPropagation()}
  panel.onclose=dismiss
  panel.onclick=event=>{
   const item=event.target.closest('.lr-pennant')
   if(!item&&event.target!==panel)return
   panel.onclose=null
   panel.close()
   dismiss()
   if(item)choose(item.id)
  }
  panel.showModal()
 })
}
export function printMode(id,label){
 return `<svg class="quay-print" aria-hidden="true" viewBox="0 0 100 90" preserveAspectRatio="none">
 ${boards[id]}
 <path d="M0 47Q58 58 100 47V91H0Z" fill="var(--hem)"/>
 <path d="M0 48Q50 56 100 48M2 78Q50 95 98 78" fill="none" stroke="#f8cc81" opacity=".6"/>
 <path d="M2 1L98 1 96 82Q52 95 4 82Z" fill="none" stroke="#edc788" stroke-width="1.4"/>
 <path d="M6 1L8 46 10 48ZM94 1L93 44 91 48Z" fill="#f7d19b" opacity=".6"/>
 <path d="M45 85L50 82 55 85 50 88Z" fill="#ebbd78"/></svg><span>${label}</span>`
}
export function rally(label){
 return `<svg class="quay-rally" aria-hidden="true" viewBox="0 0 360 78" preserveAspectRatio="none">
 ${cut('#692936','M0 12L50 17 48 67 1 64 16 40ZM360 9L304 16 308 65 360 61 342 37Z')}
 ${cut('#b25334','M4 14L48 19 28 26 24 56 22 41ZM356 12L314 18 333 26 335 50 339 36Z')}
 ${cut('#853327','M18 8Q173 0 342 8L331 65Q182 82 29 65Z')}
 ${cut('#ad4028','M18 8Q203 0 342 8L332 59Q180 72 28 59Z')}
 ${cut('#c95930','M20 10Q168 2 340 10L337 26Q234 10 37 25L29 49ZM46 61L64 40 67 59 85 43 74 61ZM296 61L280 50 318 54Z')}
 <path stroke="#ffdb8d" stroke-width="2.3" d="M18 8Q190 0 342 8L331 65Q182 82 29 65Z" fill="none"/>
 <path stroke="#ffcb76" d="M28 12Q179 6 332 12L324 61Q164 77 36 61Z" fill="none"/>
 ${[0,1].map(i=>`<g transform="${i?'translate(360 0) scale(-1 1)':''}">${cut('#ed9855','M40 21L91 35 49 30 65 36 46 35ZM49 39L91 40 51 45 63 42 50 42Z')}${cut('#fbd68b','M56 49L89 43 75 51 58 55Z')}${sparkle(45,32,.8)}</g>`).join('')}
 ${cut('#6f302c','M168 5L180 0 192 5 180 12ZM166 70L180 62 194 70 180 78Z')}
 ${cut(gilt,'M168 5L180 0 192 5 180 12ZM166 70L180 62 194 70 180 78Z')}
 ${cut(rust,'M174 5L180 2 186 5 180 9ZM173 70L180 65 187 70 180 75Z')}
 </svg>${emblem('battle')}<span>${label}</span><svg class="quay-go" aria-hidden="true" viewBox="0 0 24 28">${cut(gilt,'M5 4L19 14 5 24 9 14Z')}</svg>`
}
const pine=(x,y,s,c)=>'<path fill="'+c+'" transform="translate('+x+' '+y+') scale('+s+')" d="M0 0L1-64L-7-35L-3-37L-12-19L-6-22L-16-2L-1-7L-4 4H3L2-8L15-5L6-18L11-16L4-35L7-34L1-64Z"/>'
const pines=(x,y,n,k,c)=>row(n,i=>pine(x+i*k,y+i*Math.sign(k)*2+5*Math.cos(.8*i),.37+.28*Math.sin(i*2)+.55*i/n,c))
const bough=`<path fill="#182e38" d="M0 0H177Q142 7 115 8Q113 19 84 19L45 30L23 70L0 107ZM383 0H400V117L386 68L360 38L319 23L349 26L296 0Z"/>
<path d="M8 66Q21 35 39 32T115 13M398 94Q388 43 342 33T271 0" fill="none" stroke="#334948" stroke-width="3"/>
${row(20,i=>`<path fill="${i%3?'#253a3c':'#435954'}" transform="translate(${i<11?10+i*9:392-(i-11)*10} ${i<11?40-i*2.8:46-(i-11)*4}) rotate(${(i%3)*43-30})" d="M0 0Q-8 6-3 22Q6 8 0 0"/>`)}`
// Wind travels across the bay in layers. Distances get shorter toward the horizon.
const gull=(x,y,s,d)=>`<g transform="translate(${x} ${y}) scale(${s})"><g class="quay-gull" style="animation-delay:-${d}s"><path d="M0 0Q-3 -5 -10 -4"/><g transform="scale(-1 1)"><path d="M0 0Q-3 -6 -11 -6"/></g></g></g>`
const rushes=x=>`<g transform="${x?'translate(400 0) scale(-1 1)':''}">${row(10,i=>`<g transform="translate(${2+i*2} 433) rotate(${i*6-18})"><g class="quay-rush" style="animation-delay:-${.5*i+x}s">
  ${cut(['#264545','#1d343c','#142d36'][i%3],`M-4 0Q-9 -62 ${i*4-14} -${75+i*31%53}Q1 -60 4 1Z`)}
  ${i===4||i===8?'<path d="M0 -20Q-4 -85 8 -129" fill="none" stroke="#1f3940" stroke-width="2"/><path d="M7 -123L13 -145" stroke="#7d4534" stroke-width="7" stroke-linecap="round"/><path d="M11 -142L12 -146" stroke="#fdc16f" stroke-width="3" stroke-linecap="round"/>':''}</g></g>`)}</g>`
export function crossing(id='mechanarch',setting=0){
 // Each instance can coexist with another scene during a tab transition.
 const token='port-'+id+'-'+setting
 return `<div class="harbor-scene" aria-hidden="true" data-wind="${setting}">
 <svg class="harbor-view" viewBox="0 0 400 480" preserveAspectRatio="xMidYMid slice">
 <defs><linearGradient id="${token}" x2="0" y2="1"><stop stop-color="#133847"/><stop offset=".29" stop-color="#518584"/><stop offset=".48" stop-color="#f0cd8d"/><stop offset="1" stop-color="#eb9961"/></linearGradient><linearGradient id="${token}-surf" x2="0" y2="1"><stop stop-color="#a1bca2"/><stop offset=".64" stop-color="#487c77"/><stop offset="1" stop-color="#243a47"/></linearGradient></defs>
 <path fill="url(#${token})" d="M0 0H400V386H0Z"/>
 <circle class="quay-halo" cx="256" cy="200" r="68" fill="#ffdda9" opacity=".26"/><circle cx="256" cy="200" r="49" fill="#ffe9ad"/>
 <g class="port-fog"><path fill="#fee4b4" opacity=".46" d="M-40 158Q4 154 26 146L134 156L82 159L109 162L-40 165ZM216 176L354 162L431 169L426 175L295 174L317 176Z"/></g>
 <path fill="#809c8e" d="M0 145L46 169L79 156L168 196L205 184L278 229L365 162L400 150V300H0Z"/>
 <path fill="#537876" d="M0 131L48 173L82 179L83 188L97 189L151 223L232 247L341 180L382 181L400 151V282H0Z"/>
 <path fill="#31545a" d="M0 156Q48 187 61 216L135 239L135 261H0ZM400 121L359 184L333 217L275 240L276 266H400Z"/>
 ${pines(-10,187,12,7,'#294951')}${pines(350,216,10,7,'#284d50')}
 <path fill="#273e44" d="M303 220L309 173H318L322 220ZM300 174L315 162L326 174ZM304 161L314 151L323 161ZM309 159V168H320V159Z"/>
 <g class="quay-beam"><path fill="#fff4bc" opacity=".39" d="M314 164L430 137V187Z"/><path fill="#fff8c1" opacity=".44" d="M314 164L420 157V167Z"/></g>
 <path fill="#ffd38e" d="M310 161H318V168H310Z"/>${sparkle(314,164,1.1)}<path class="quay-pennon" d="M314 151V139L336 140L329 144L335 146L314 147Z" fill="#b54b35"/>
 <path fill="#2f494d" d="M294 216L342 208L333 246L260 245L304 231Z"/>
 <path fill="url(#${token}-surf)" d="M0 242Q120 239 237 242L400 239V480H0Z"/>
 <g class="port-tide">${row(24,i=>`<path fill="${i%3?'#ffdf9d':'#fff3d9'}" opacity="${.25+.4*Math.abs(Math.sin(i))}" d="M${245+Math.cos(i*7)*15} ${244+i*4}l${12+Math.sin(i*.6)*9} 1 -${25+i*.6} 2 -10 -1Z"/>`)}
 ${row(38,i=>`<path stroke="#e3eac8" opacity=".32" stroke-linecap="round" d="M${i*107%395} ${251+i*37%162}l${4+i%7*3} ${i%3-1}"/>`)}
 </g>
 <g class="port-birds" fill="none" stroke="#213940" stroke-width="2" stroke-linecap="round">${gull(246,177,.8,0)}${gull(265,171,.66,.45)}${gull(225,172,.48,1.1)}</g>
 <g class="quay-ferry"><path class="quay-wake" d="M-31 272L95 273 24 276ZM-10 277L72 277 61 279ZM15 282L40 282 34 284Z" fill="#f6e5b2"/>
 <g transform="translate(60 262)"><g class="port-skiff"><path d="M-31 4Q-8 7 39 2L23 11L-18 11Z" fill="#233a3c"/><path d="M-1 4L-4-67" stroke="#55373a" stroke-width="2"/><path fill="#a84831" d="M-6-64Q31-35 28-4Q20-13-1-6Z"/><path fill="#d56b45" d="M-5-63Q25-34 20-12L12-14Q11-39-5-63"/><path d="M-3-61Q-22-34-23 0L-9-4Z" fill="#ffe1a2"/><path d="M-22 13Q2 16 35 11" fill="none" stroke="#fcd89d"/></g></g>
 </g>
 ${row(6,i=>`<g transform="translate(${i*79%379+7} ${284+i*31%60})"><g class="quay-ripple" style="animation-delay:-${i*.75}s"><path d="M-20 0Q-14 -5 16 -1Q32 3 6 4L0 5M-4 5Q-18 4 -19 2" stroke="#ffeabd" stroke-width="1.8" fill="none"/></g></g>`)}
 <path d="M45 480L157 359L247 358L365 480Z" fill="#492d30"/><path d="M112 419L138 384L277 385L307 422ZM67 466L106 427L306 424L342 461Z" fill="#9d5b41"/>
 <path d="M377 349L295 364L271 391H79L42 365L16 354Q172 370 377 349Z" fill="#202f39"/>
 <path d="M67 361L327 351L288 376L90 382Z" fill="#bc774c"/><path d="M61 363L132 333L266 332L340 355Q277 371 61 363Z" fill="#efbd76"/><path d="M81 357L315 351M102 345L294 342M124 338L274 336" stroke="#865134" stroke-width="2"/>
 <ellipse cx="201" cy="347" rx="74" ry="11" opacity=".37" fill="#392b30"/>
 ${bough}
 ${[43,358].map((x,i)=>`<g class="quay-pendant" style="animation-delay:-${i*1.4}s"><path d="M${x} 0V${i?124:132}" stroke="#402a33" stroke-width="2"/><g class="port-lantern">${lantern(x,i?124:132,i)}</g></g>`).join('')}
 <path d="M-40 429Q80 463 217 454T451 412L400 480H0Z" fill="#252635"/>
 <path d="M0 404L63 419 123 484H0ZM400 391L350 421 315 428 290 480H400Z" fill="#1d313b"/>
 <path d="M366 418L383 391 382 414 400 389V461L325 471 361 451 335 449 378 433ZM0 409L13 422 11 402 39 431 102 461 38 456 75 479 0 460Z" fill="#172b36"/>
 ${rushes(0)}${rushes(1)}
 ${row(8,i=>`<g transform="translate(${i*149%395} ${260+i*83%146})"><g class="quay-drift" style="animation-delay:-${i*1.13}s"><path d="M-6 0Q0 -5 7 0Q0 4 -6 0" fill="${i%3?'#edb861':'#eb8b4a'}"/></g></g>`)}
 </svg>
 ${setting===0?harborActor(crewPortrait(id,true)):`<div class="port-figure">${crewPortrait(id,true)}</div>`}</div>`
}
export const wordmark='<div class="harbor-title" aria-hidden="true"><b>RELAY</b><span>Core Tactics</span></div>'

// Keep the clan landscapes behind the general so the name and the
// two separate touch targets stay clear at even the narrowest size.
const lands={
 robots:`${cut('#3d847a','M112 95V49L138 35V55L153 45V31L176 18V53L195 37V18H203V69H285V27H302V45L321 35V16H334V52L361 30V105Z')}
  ${cut('#163e44','M121 110V78L154 65V76L169 68V41H178V65L192 55V25H198V50L215 39V97H286V66L302 58V67L317 58V29L323 30V55L337 46V81L360 66V112Z')}
  ${cut(gilt,'M196 34V40H193V34ZM199 62H202V69H199ZM173 52H175V55H173ZM325 64V69H321V64ZM335 54V58H331V54Z')}`,
 aliens:`${cut('#c86b46','M129 86Q182 69 170 38Q123 88 154 47Q179 6 201 43Q173 32 178 49Q182 74 216 77V100H128ZM280 85Q325 76 324 24Q287 38 310 20Q345 -8 362 44Q333 24 330 31Q320 65 343 78L353 84V107H300Z')}
  ${cut('#562b37','M124 106Q168 98 186 66Q137 82 169 59Q199 41 223 76Q191 61 193 73Q189 94 219 98V121H132ZM297 105Q322 95 340 52Q295 69 323 44Q349 24 361 50V103Z')}
  ${sparkle(167,45,.9)}${sparkle(193,37,.44)}${sparkle(320,38,.7)}`,
 squirrels:`${pines(137,83,10,8,'#b4693b')}${pines(299,92,9,7,'#ae6336')}
  ${cut('#412f39','M145 110Q187 93 187 63L168 49Q168 34 190 55L178 6L192 27L198 58L214 31L222 33L202 71Q197 87 224 105ZM296 104Q335 81 331 56L304 28L328 38L319 0L341 0L340 47L358 25V110Z')}
  ${cut('#8b4630','M156 34L171 15 165 19 176 0H227L233 27 194 23 180 43ZM289 0H360V21L342 12 336 33 315 24 302 31Z')}
  ${cut(ochre,'M156 54L168 56 161 60ZM186 36L179 35 183 28ZM315 56L323 50 322 58Z')}`,
 frost:`${cut('#54869a','M122 91L174 30 182 45 210 15 232 74 295 49 323 11 349 52 360 47V108H120Z')}
  ${cut('#beded1','M140 70L174 30 182 45 210 15 222 47 209 28 194 50 194 44 181 59 170 42 162 60 161 54ZM289 65L323 11 348 49 324 27 320 39 315 34 304 53 305 44Z')}
  ${pines(175,103,6,7,'#1e404e')}${pines(328,96,5,6,'#18374a')}${sparkle(311,15,.65)}`
}
export function territory(id){
 return `<svg aria-hidden="true" class="quay-land" viewBox="0 0 360 140" preserveAspectRatio="none">
  <path fill="var(--flare)" d="M140 0H360V140H140Z"/>
  <circle fill="#ffda90" cx="287" cy="57" r="49"/>
  <path fill="#ffe8ac" d="M176 38L279 28 235 40ZM306 31L355 21 367 26Z"/>
  ${lands[id]}
  <path d="M0 0H170L143 34 162 29 133 68Q182 82 208 105Q255 120 360 87V141H0Z" fill="var(--house)"/>
  <path d="M0 99Q143 84 212 115T360 100V140H0Z" fill="#241e31" opacity=".27"/>
  <path d="M0 2H360M6 125Q146 149 354 125M7 3L11 102M351 4L349 74" fill="none" stroke="#e4aa64" stroke-width="1.5"/>
  <path fill="#ffd588" d="M0 0H20L0 16ZM360 0H340L360 16ZM169 134L180 130 191 134 180 139Z"/>
 </svg>`
}
