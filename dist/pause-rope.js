const base='pause-rope/';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const img=(asset,cls='')=>'<img class="'+cls+'" src="'+base+asset+'.webp" alt="" aria-hidden="true" draggable="false" decoding="sync">';
const knots=()=>img('knot','rp-knot one')+img('knot','rp-knot two');
const rope=(cls='rp-join')=>'<div aria-hidden="true" class="rp-line '+cls+'">'+knots()+'</div>';
const plate=(id,klass,asset,label,paintedLabel,sub='')=>'<button type="button" id="'+id+'" class="rp-sign '+klass+'" aria-label="'+esc(label+(sub?' — '+sub:''))+'">'+img(asset+(label!==paintedLabel?'-blank':'') )+(label!==paintedLabel?'<span class="rp-dynamic-label">'+esc(label)+'</span>':'<span class="sr-only">'+esc(label)+'</span>')+'</button>';
// Exact authored signs are separate alpha layers, not a composited screenshot.
export function ropePauseHTML({kind='Campaign',status='Saved to your account',note='',resumeId='online-return',resumeLabel='Resume battle',menuId='online-home',menuLabel='Main menu',progressSaved=true,concedeId='online-concede',canConcede=true,prefs='',extra='',roomClosed=false }={}){
 if(globalThis.document?.body?.classList.contains('ferry-ui')){
  return signalBoard({kind,status,resumeId,resumeLabel,menuId,menuLabel,canConcede,concedeId,extra,roomClosed})+`
 <div class="rp-drawer port-drawer" hidden><section class="pause-paper" role="region" aria-label="Preferences">
 <h2>Preferences</h2><div class="rp-scroll">${note?'<p>'+esc(note)+'</p>':''}<div class="pause-settings">${prefs}</div>
 ${extra?'<h3>Match actions</h3><div class="pause-actions rp-more">'+extra+'</div>':'<div class="pause-actions rp-more"></div>'}
 </div><button type="button" class="rp-close" data-rp-close-preferences>Back to pause menu</button></section></div>`
 }
 const campaign=kind.toLowerCase()==='campaign',account=status==='Saved to your account',useMain=menuLabel==='Main menu'&&progressSaved;
 const title='<header class="rp-title">'+img(campaign?'title':'title-blank')+(campaign?'<span class="sr-only">Campaign</span>':'<span class="rp-kind '+(kind.length>16?'rp-kind-long':'')+'">'+esc(kind)+'</span>')+'<h2 class="sr-only">Battle paused</h2></header>';
 const save='<div class="rp-line rp-save-link">'+knots()+'<div class="rp-status '+(account?'':'rp-dynamic-status')+'">'+img(account?'saved':'saved-blank')+(account?'<span class="sr-only">'+esc(status)+'</span>':'<span class="rp-status-copy">'+esc(status)+'</span>')+'</div></div>';
 const resume=plate(resumeId,'rp-resume','resume',resumeLabel,'Resume battle');
 const main=useMain?plate(menuId,'rp-main','menu','Main menu','Main menu','Progress saved'):'<button type="button" class="rp-sign rp-main" id="'+menuId+'" aria-label="'+esc(menuLabel)+'">'+img('menu-blank')+'<span class="rp-dynamic-label">'+esc(menuLabel)+'</span></button>';
 const preference='<details class="pause-options rp-options"><summary class="rp-sign rp-preferences" aria-label="'+(extra?'Preferences and match options':'Preferences')+'" aria-expanded="false">'+img(extra?'prefs-blank':'prefs')+(extra?'<span class="rp-dynamic-label">Preferences &amp; tools</span>':'<span class="sr-only">Preferences</span>')+'</summary></details>';
 const concede=canConcede?'<div class="rp-hinge rp-hinge-d">'+rope()+'<button type="button" id="'+concedeId+'" class="rp-sign rp-concede" aria-label="Concede match…">'+img('concede')+'<span class="sr-only">Concede match…</span></button></div>':'';
 const drawer='<div class="rp-drawer" hidden><section class="rp-drawer-panel" role="region" aria-label="Preferences"><div class="rp-drawer-content"><h2>Preferences</h2>'+(note?'<p>'+esc(note)+'</p>':'')+'<div class="pause-settings">'+prefs+'</div>'+(extra?'<h3>Match actions</h3>':'')+'<div class="rp-more">'+extra+'</div></div><button type="button" class="rp-close" data-rp-close-preferences>Back to pause menu</button></section></div>';
 return '<div class="rp-swing"><div class="rp-drop">'+rope('rp-top-rope')+title+'<div class="rp-hinge rp-hinge-a">'+save+resume+'<div class="rp-hinge rp-hinge-b">'+rope()+main+'<div class="rp-hinge rp-hinge-c">'+rope()+preference+concede+'</div></div></div></div></div>'+drawer+(note?'<p class="sr-only rp-note">'+esc(note)+'</p>':'');
}
export function wireRopePause(dialog){
 const details=dialog.querySelector('.rp-options'),summary=details.querySelector('summary'),drawer=dialog.querySelector('.rp-drawer'),swing=dialog.querySelector('.rp-swing'),close=drawer.querySelector('[data-rp-close-preferences]');
 if(swing.classList.contains('signal-board'))rigSignals(dialog,swing);
 function sync(){const on=details.open;drawer.hidden=!on;swing.inert=on;summary.setAttribute('aria-expanded',String(on));if(on)close.focus({preventScroll:true});else summary.focus({preventScroll:true});}
 details.addEventListener('toggle',sync);
 close.addEventListener('click',()=>{details.open=false;sync();});
 drawer.addEventListener('keydown',event=>{if(event.key==='Escape'){event.stopPropagation();event.preventDefault();details.open=false;sync();}});
 dialog.querySelectorAll('img').forEach(im=>im.addEventListener('error',()=>{im.closest('.rp-sign,.rp-title,.rp-status')?.classList.add('rp-art-missing');}));
}
export function warmRopePause(){const files=['title','title-blank','saved','saved-blank','resume','resume-blank','menu','menu-blank','prefs','prefs-blank','concede','rope','knot'];return Promise.all(files.map(file=>{const im=new Image();im.decoding='async';im.src=base+file+'.webp';return im.decode().catch(()=>null);}));}

// Two stays carry a painted harbor sign, a brass crosspiece and a pair
// of shorter signal flags. Each joint has its own pivot during the hoist.
const emblem={
 play:'<path fill="#fff2ca" d="M10 5L31 18 10 31Z"/><path fill="#ebb366" d="M10 24L31 18 10 31Z"/>',
 view:'<path fill="#ffdb91" d="M1 18Q18 -5 35 18Q18 41 1 18Z"/><circle fill="#224556" cx="18" cy="18" r="8"/><circle fill="#ffe6ab" cx="21" cy="15" r="3"/>',
 port:'<path fill="#ffdb91" d="M17 2L29 10 26 11 26 18H10V11L7 10ZM13 19H23L26 31 21 32 18 25 16 32 10 30Z"/><path fill="#294358" d="M14 12H22V16H14Z"/><path stroke="#fff0bb" stroke-width="1.7" fill="none" d="M1 30Q8 34 17 31T35 32M2 15L8 13M28 13L34 15"/>',
 adjust:'<g stroke="#ffdc91" stroke-width="2.3" stroke-linecap="round"><path d="M5 9H31M5 18H31M5 27H31"/><g fill="#335454"><circle cx="12" cy="9" r="3.5"/><circle cx="24" cy="18" r="3.5"/><circle cx="16" cy="27" r="3.5"/></g></g>',
 flag:'<path fill="#f2c99e" d="M9 3H11L13 32H10ZM12 6Q16 2 22 6T34 5L30 12 34 18Q28 22 22 19T13 19Z"/>',
 restart:'<path fill="none" stroke="#ffdeaa" stroke-width="3" d="M8 12A12 12 0 1 1 7 23"/><path fill="#ffdeaa" d="M5 4L4 16 16 14Z"/>'
}
const signArt=(v,body,c='')=>'<svg class="signal-art '+c+'" aria-hidden="true" viewBox="0 0 '+v+'" preserveAspectRatio="none">'+body+'</svg>'
function pennant(type){
 const dark=type==='port'?'#244758':'#245553',mid=type==='port'?'#346175':'#367067'
 return signArt('160 102',`<path fill="#322836" d="M3 3L156 4 152 86 81 100 7 89Z"/>
 <path fill="${dark}" stroke="#e5b174" stroke-width="2" d="M3 2Q73 5 157 2L152 82 81 96 8 85Z"/>
 <path fill="${mid}" d="M6 5Q85 9 154 5L151 48Q64 36 9 65Z"/>
 <path fill="#203340" opacity=".34" d="M6 4H155V13L42 10 10 16ZM11 84L81 91 148 81 80 95Z"/>
 <path fill="none" stroke="#f6ca84" opacity=".67" d="M9 8L13 80 80 90 147 78 151 9M29 34H52M107 34H131"/>
 <path fill="#f6ca84" d="M44 34L50 31 55 34 50 37ZM104 34L110 31 116 34 110 37ZM75 81L80 78 85 81 80 85Z"/>`)
}
function signalBoard({kind,status,resumeId,resumeLabel,menuId,menuLabel,canConcede,concedeId,extra,roomClosed}){
 const icon=k=>signArt('36 36',emblem[k],'signal-icon')
 const ties='<i class="stays" aria-hidden="true"></i>'
 const top=signArt('340 144',`
 <path fill="#352636" stroke="#c28a5a" stroke-width="2" d="M7 18L117 10 170 2 226 11 333 18 320 118 171 142 20 118Z"/>
 <path fill="#243b4a" d="M11 22L170 6 329 22 316 115 172 137 24 115Z"/>
 <path fill="#35575f" d="M11 22L170 6 329 22 324 60 293 41 233 57 190 28 114 47 70 34 18 73Z"/>
 <path fill="#ffda87" transform="translate(-6 -2)" d="M49 42a14 14 0 1 0 19 17Q44 64 49 42Z M74 28L76 34 81 35 76 37 74 43 72 37 66 35 72 33ZM263 42L265 46 269 47 265 49 263 53 261 49 257 47 261 46Z"/>
 <path fill="#142c38" d="M20 78L31 72 36 57 41 71 38 70 45 85 40 82 68 108 117 119 64 113 21 107ZM320 67L305 84 295 78 298 63 306 63 298 53 290 63 294 63 289 82 269 96 208 117 317 110Z"/>
 <path fill="#ffd98e" d="M296 64H300V68H296Z"/>
 <path fill="#39626a" d="M21 92L63 102 121 118 76 113 99 120 156 118 212 120 256 111 222 113 278 101 320 94 317 114 168 137 24 115Z"/>
 <path fill="#8eae9d" d="M27 102L58 106 36 106ZM44 112L99 119 80 120ZM272 110L314 103 299 108ZM241 118L278 112 263 117Z"/>
 <path fill="none" stroke="#f5ce8e" stroke-width="1.45" d="M12 23L170 7 328 23 316 114 171 137 24 114Z M59 17Q138 7 169 3L241 13"/>
 <path fill="#f1b873" d="M150 127L164 126 170 121 177 126 191 127 177 129 170 134 164 129Z"/>`)
 const rod=signArt('340 24',`<path fill="#492e30" d="M5 8H336V21H5Z"/><path fill="#bf7947" d="M4 7Q199 9 336 6V14L5 16Z"/>
 <path fill="#ffda8c" d="M7 8H335V10L5 11ZM2 4H13V20H2ZM327 4H338V20H327Z"/>
 ${[34,306].map(x=>`<g transform="translate(${x} 12)"><circle r="11" fill="#714432" stroke="#ebaf63" stroke-width="2"/><circle r="6" fill="#243a43" stroke="#ffe1a4" stroke-width="2"/><path fill="#f7d595" d="M-3-13H3L2 0H-2Z"/></g>`).join('')}`,'signal-rod')
 const resume=signArt('340 78',`<path fill="#562a31" d="M2 10L338 7 326 70 170 77 13 71Z"/>
 <path fill="#a6432d" stroke="#ffc876" stroke-width="2.5" d="M3 7Q152 0 337 6L325 65 170 72 14 66Z"/>
 <path fill="#c35531" d="M6 9Q199 2 334 8L329 34 237 28 168 35 13 48Z"/>
 <path fill="#753133" d="M14 57Q112 70 324 54L323 63 170 70 16 64Z"/>
 <path fill="none" stroke="#fbd491" stroke-width="1.4" d="M10 12Q155 6 330 11L320 59 170 66 19 60Z"/>
 <path fill="#ffda88" d="M23 35L47 34 55 29 61 35 55 41 47 36ZM317 35L293 34 285 29 279 35 285 41 293 36Z"/>`)
 const foot=signArt('340 59',`<path fill="#382635" stroke="#d1996e" stroke-width="1.6" d="M49 5Q185 10 293 5L285 29 292 49 171 56 47 49 56 28Z"/>
 <path stroke="#946350" fill="none" d="M59 11L75 12M266 12L283 11M62 43L171 50 277 43"/>
 <path fill="#ffc77c" d="M60 28L67 24 72 28 67 33ZM279 28L272 24 267 28 272 33Z"/>`)
 const lesson=kind==='Lesson',lab=kind==='Test battle',restart=lesson||lab
 const lower=restart||canConcede?`<div class="signal-fold signal-bottom">${ties}<button type="button" class="rp-sign rp-concede" id="${restart?(lesson?'restart-tutorial':'reset-test'):esc(concedeId)}">${foot}${icon(restart?'restart':'flag')}${restart?(lesson?'Restart lesson':'Restart test'):'Concede match'}</button></div>`:''
 return `<div class="rp-swing port-pause signal-board">
 <div class="signal-hoist"><div class="signal-drift">${ties}
 <div class="signal-title">${top}${rod}<small>${esc(kind)}</small><h2>${roomClosed?'Room closed':lesson?'Lesson paused':'Battle paused'}</h2><span>${esc(status)}</span></div>
 <div class="signal-fold signal-continue">${ties}
 <button type="button" id="${esc(resumeId)}" class="rp-sign rp-resume primary">${resume}${icon(roomClosed?'port':'play')}${esc(resumeLabel)}</button>
 <div class="signal-fold signal-middle">${ties}<div class="signal-pair">
 <button type="button" class="rp-sign rp-main" id="${esc(menuId)}">${pennant('port')}${icon(roomClosed?'view':'port')}${menuLabel.length>13?'<span class="two-lines">'+esc(menuLabel)+'</span>':esc(menuLabel)}</button>
 <details class="pause-options rp-options"><summary class="rp-sign rp-preferences" aria-expanded="false">${pennant('adjust')}${icon('adjust')}${extra?'<span class="two-lines">Preferences<br>&amp; tools</span>':'Preferences'}</summary></details></div>
 ${lower}</div></div></div></div></div>`
}
function rigSignals(dialog,swing){
 const lift=swing.querySelector('.signal-hoist'),folds=[...swing.querySelectorAll('.signal-fold')]
 const still=()=>document.body.classList.contains('reduced-motion')||matchMedia('(prefers-reduced-motion: reduce)').matches||!lift.animate

 const lower=()=>{
  if(still())return
  lift.animate([{transform:'translateY(-108vh) rotate(-4deg)'},{offset:.68,transform:'translateY(12px) rotate(1.6deg)'},{offset:.85,transform:'translateY(-4px) rotate(-.6deg)'},{transform:'none'}],{duration:280,easing:'cubic-bezier(.32,.12,.23,1)'})
  folds.forEach((part,i)=>part.animate([
   {transform:'rotateX('+(i===1?86:-88)+'deg)',opacity:0},
   {offset:.17,opacity:1},
   {offset:.74,transform:'rotateX('+(i===1?-13:14)+'deg)'},
   {offset:.9,transform:'rotateX('+(i===1?5:-4)+'deg)'},
   {transform:'none',opacity:1}
  ],{duration:192,delay:62+i*46,easing:'cubic-bezier(.32,.02,.2,1)',fill:'backwards'}))
 }
 lower()
 const options=swing.querySelector('.rp-options')
 options.addEventListener('toggle',()=>{if(!options.open&&!still())lift.animate([{opacity:0,transform:'translateY(-5px)'},{opacity:1,transform:'none'}],{duration:120,easing:'ease-out'})})
 dialog.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&!options.open){
   event.preventDefault();event.stopPropagation();swing.querySelector('.rp-resume').click()
  }
 })
 // Leave the live game handler in charge of the tap. Only a decorative copy
 // folds away, so no input is deferred or dispatched twice.
 swing.addEventListener('click',event=>{
  if(!event.target.closest('.rp-sign')||still())return
  const sheet=document.createElement('div'),copy=swing.cloneNode(true)
  sheet.className='port-sheet signal-exit'
  sheet.setAttribute('aria-hidden','true')
  sheet.inert=true
  copy.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'))
  const box=swing.getBoundingClientRect()
  sheet.style.setProperty('--top',box.top+'px')
  sheet.style.setProperty('--left',box.left+'px')
  sheet.append(copy)
  document.body.append(sheet)
  const sections=copy.querySelectorAll('.signal-fold')
  const timing={fill:'forwards',easing:'cubic-bezier(.51,.07,.72,.6)'}
  sections.forEach((part,i)=>part.animate([
   {transform:getComputedStyle(folds[i]).transform,opacity:getComputedStyle(folds[i]).opacity},
   {transform:'rotateX('+(i===1?88:-88)+'deg)',opacity:0}
  ],{...timing,duration:82,delay:(sections.length-i-1)*23}))
  const up=copy.querySelector('.signal-hoist').animate([
   {transform:getComputedStyle(lift).transform},
   {offset:.34,transform:'translateY(-14px) rotate(-.8deg)'},
   {transform:'translateY(-105vh) rotate(2deg)'}
  ],{...timing,delay:30,duration:150})
  const release=()=>sheet.remove()
  up.finished.then(release,release)
 },true)
}
