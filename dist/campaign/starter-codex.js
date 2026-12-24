/* The illustrated volume is built from independent book, leaf and cover layers.
   Selection is UI-only until the existing authoritative confirm callback runs. */
const A='./codex-art/';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const image=(name,cl)=>'<img class="'+cl+'" src="'+A+name+'.webp" alt="" draggable="false">';
const positions=[[5.8,22.5,44.5,33],[52,23.4,43,31.8],[5.8,56.4,43.5,31],[52,55.9,43,31.4]];
const artShape='<svg viewBox="0 0 267 255" preserveAspectRatio="none" aria-hidden="true"><path d="M15 55Q8 10 83 14L133 3l35 15q80-9 84 40v120q0 22-15 28v24q-5 20-25 20H45q-28 0-28-23v-22Q4 197 9 176Z" fill="none" stroke="#a4fff0" stroke-width="5" stroke-linejoin="round"/></svg>';
export function royalStarter({candidate,factions,generals,styles,faction,crew,animate}){
 const open=animate?' waiting':' open';
 const selection=positions.map((p,i)=>'<button type="button" class="codex-choice '+(i===candidate?' chosen':'')+(i===0?' circuit':'')+'" data-pick="'+i+'" aria-pressed="'+(i===candidate)+'" aria-label="'+esc(factions[i]+', led by '+generals[i]+'; '+styles[i])+'" style="left:'+p[0]+'%;top:'+p[1]+'%;width:'+p[2]+'%;height:'+p[3]+'%">'+(candidate===i&&i!==0?artShape+'<span class="codex-bookmark" aria-hidden="true"><img src="./codex-art/bookmark.webp" alt=""></span>':'')+'</button>').join('');
 const details=faction?'<details class="starter-brief codex-preview"><summary>Preview '+esc(factions[candidate])+' crew</summary><div class="codex-preview-panel"><b>'+esc(generals[candidate])+'</b> · '+esc(faction.tagline)+'<small>Your crew: '+esc(crew.join(', '))+'</small></div></details>':'<div class="starter-brief codex-instruction sr-only">Tap a faction to preview its tactics and starting crew.</div>';
 return '<header class="codex-header">'+image('header','codex-header-art')+'<h1 class="sr-only">Campaign</h1><button type="button" data-go="starter" aria-label="Back to Battle"></button></header><div class="body codex-body"><section class="codex-stage'+open+'" aria-label="Choose a starter" data-animate="'+animate+'"><div class="codex-scenery"></div><div class="codex-book"><div class="codex-back">'+image('closed-cover','codex-back-art')+'</div>'+image('right','codex-right')+'<div class="codex-leaf">'+image('closed-cover','codex-front')+image(candidate===0?'left-selected':'left','codex-left')+'</div><div class="codex-interactions" '+(animate?'inert':'')+'><h2 class="sr-only">Choose a starter</h2><p class="sr-only">Your first faction joins now. Defeat two rivals in each other faction to earn their decks.</p>'+selection+'</div></div><div class="codex-actions" '+(animate?'inert':'')+'>'+image('warning','codex-warning')+'<p class="sr-only">Once you start, your first faction cannot be changed.</p>'+details+'<button type="button" class="codex-confirm" aria-label="'+(candidate===null?'Choose a faction before confirming':'Confirm Starter: '+esc(factions[candidate]))+'" '+(candidate===null?'disabled':'data-confirm="1"')+'>'+image('confirm','codex-cta')+'</button></div></section></div>';
}
export function bindRoyalStarter(root){
 const stage=root.querySelector('.codex-stage.waiting');if(!stage)return;
 const finish=()=>{if(!stage.isConnected)return;stage.classList.remove('opening','waiting');stage.classList.add('open','revealed');stage.querySelectorAll('[inert]').forEach(x=>x.inert=false);};
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){finish();return;}
 const start=()=>{if(!stage.isConnected||!stage.classList.contains('waiting'))return;stage.classList.replace('waiting','opening');const leaf=stage.querySelector('.codex-leaf');leaf.addEventListener('animationend',finish,{once:true});setTimeout(finish,2100);};
 Promise.allSettled([...stage.querySelectorAll('img')].map(img=>img.decode())).then(start);setTimeout(start,1400);
}
