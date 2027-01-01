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
 <div class="rp-drawer port-drawer" hidden><section class="pause-paper guidebook option-sheet" role="region" aria-label="Preferences">
 <header class="guide-head"><h2>Preferences</h2></header><div class="rp-scroll help-body">${note?'<p>'+esc(note)+'</p>':''}<div class="pause-settings">${prefs}</div>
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

const emblem={
 play:'<path fill="#fff2ca" d="M10 5L31 18 10 31Z"/><path fill="#ebb366" d="M10 24L31 18 10 31Z"/>',
 view:'<path fill="#ffdb91" d="M1 18Q18 -5 35 18Q18 41 1 18Z"/><circle fill="#224556" cx="18" cy="18" r="8"/><circle fill="#ffe6ab" cx="21" cy="15" r="3"/>',
 port:'<path fill="#ffdb91" d="M17 2L29 10 26 11 26 18H10V11L7 10ZM13 19H23L26 31 21 32 18 25 16 32 10 30Z"/><path fill="#294358" d="M14 12H22V16H14Z"/><path stroke="#fff0bb" stroke-width="1.7" fill="none" d="M1 30Q8 34 17 31T35 32M2 15L8 13M28 13L34 15"/>',
 adjust:'<g stroke="#ffdc91" stroke-width="2.3" stroke-linecap="round"><path d="M5 9H31M5 18H31M5 27H31"/><g fill="#335454"><circle cx="12" cy="9" r="3.5"/><circle cx="24" cy="18" r="3.5"/><circle cx="16" cy="27" r="3.5"/></g></g>',
 flag:'<path fill="#f2c99e" d="M9 3H11L13 32H10ZM12 6Q16 2 22 6T34 5L30 12 34 18Q28 22 22 19T13 19Z"/>',
 restart:'<path fill="none" stroke="#ffdeaa" stroke-width="3" d="M8 12A12 12 0 1 1 7 23"/><path fill="#ffdeaa" d="M5 4L4 16 16 14Z"/>'
}
const signArt=(v,body,c='')=>'<svg class="signal-art '+c+'" aria-hidden="true" viewBox="0 0 '+v+'" preserveAspectRatio="none">'+body+'</svg>'
function signalBoard({kind,status,resumeId,resumeLabel,menuId,menuLabel,canConcede,concedeId,extra,roomClosed}){
 const icon=k=>signArt('36 36',emblem[k],'signal-icon')
 const lesson=kind==='Lesson',lab=kind==='Test battle',restart=lesson||lab
 const title=roomClosed?'Room closed':lesson?'Lesson paused':'Battle paused'
 const lower=restart||canConcede?`<div class="signal-fold signal-bottom">
 <button type="button" class="rp-sign rp-concede" id="${restart?(lesson?'restart-tutorial':'reset-test'):esc(concedeId)}">${icon(restart?'restart':'flag')}${restart?(lesson?'Restart this battle':'Restart test'):'Concede match'}</button></div>`:''
 return `<div class="rp-swing port-pause signal-board">
 <div class="signal-hoist">
 <div class="signal-title">
 <div class="pause-harbor" aria-hidden="true"></div>
 ${!lesson?`<small>${esc(kind)}</small>`:''}
 <h2>${title}</h2><span>${esc(status)}</span></div>
 <div class="signal-fold signal-continue">
 <button type="button" id="${esc(resumeId)}" class="rp-sign rp-resume primary"${roomClosed?'':' data-escape'}>${icon(roomClosed?'port':'play')}${esc(resumeLabel)}</button>
 <div class="signal-fold signal-middle"><div class="signal-pair">
 <button type="button" class="rp-sign rp-main" id="${esc(menuId)}"${roomClosed?' data-escape':''}>${icon(roomClosed?'view':'port')}<span>${esc(menuLabel)}</span></button>
 <details class="pause-options rp-options"><summary class="rp-sign rp-preferences" aria-expanded="false">${icon('adjust')}<span>${extra?'Preferences &amp; tools':'Preferences'}</span></summary></details></div>
 ${lower}</div></div></div></div>`
}
function rigSignals(dialog,swing){
 const lift=swing.querySelector('.signal-hoist')
 const still=()=>document.body.classList.contains('reduced-motion')||matchMedia('(prefers-reduced-motion: reduce)').matches||!lift.animate
 if(!still()){
  lift.animate([{transform:'translateY(-16px) scale(.97)',opacity:0},{transform:'none',opacity:1}],{duration:225,easing:'cubic-bezier(.2,.75,.25,1)'})
  swing.querySelector('.signal-continue').animate([{transform:'translateY(7px)'},{transform:'none'}],{duration:260,easing:'ease-out'})
 }
 const options=swing.querySelector('.rp-options')
 options.addEventListener('toggle',()=>{if(!options.open&&!still())lift.animate([{opacity:0,transform:'translateY(-5px)'},{opacity:1,transform:'none'}],{duration:120,easing:'ease-out'})})
 dialog.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&!options.open){
   event.preventDefault();event.stopPropagation();swing.querySelector('[data-escape]').click()
  }
 })
}
