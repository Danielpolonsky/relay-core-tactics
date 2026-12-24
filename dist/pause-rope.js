const base='pause-rope/';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const img=(asset,cls='')=>'<img class="'+cls+'" src="'+base+asset+'.webp" alt="" aria-hidden="true" draggable="false" decoding="sync">';
const knots=()=>img('knot','rp-knot one')+img('knot','rp-knot two');
const rope=(cls='rp-join')=>'<div aria-hidden="true" class="rp-line '+cls+'">'+knots()+'</div>';
const plate=(id,klass,asset,label,paintedLabel,sub='')=>'<button type="button" id="'+id+'" class="rp-sign '+klass+'" aria-label="'+esc(label+(sub?' — '+sub:''))+'">'+img(asset+(label!==paintedLabel?'-blank':'') )+(label!==paintedLabel?'<span class="rp-dynamic-label">'+esc(label)+'</span>':'<span class="sr-only">'+esc(label)+'</span>')+'</button>';
// Exact authored signs are separate alpha layers, not a composited screenshot.
export function ropePauseHTML({kind='Campaign',status='Saved to your account',note='',resumeId='online-return',resumeLabel='Resume battle',menuId='online-home',menuLabel='Main menu',progressSaved=true,concedeId='online-concede',canConcede=true,prefs='',extra='' }={}){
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
 function sync(){const on=details.open;drawer.hidden=!on;swing.inert=on;summary.setAttribute('aria-expanded',String(on));if(on)close.focus({preventScroll:true});else summary.focus({preventScroll:true});}
 details.addEventListener('toggle',sync);
 close.addEventListener('click',()=>{details.open=false;sync();});
 drawer.addEventListener('keydown',event=>{if(event.key==='Escape'){event.stopPropagation();event.preventDefault();details.open=false;sync();}});
 dialog.querySelectorAll('img').forEach(im=>im.addEventListener('error',()=>{im.closest('.rp-sign,.rp-title,.rp-status')?.classList.add('rp-art-missing');}));
}
export function warmRopePause(){const files=['title','title-blank','saved','saved-blank','resume','resume-blank','menu','menu-blank','prefs','prefs-blank','concede','rope','knot'];return Promise.all(files.map(file=>{const im=new Image();im.decoding='async';im.src=base+file+'.webp';return im.decode().catch(()=>null);}));}
