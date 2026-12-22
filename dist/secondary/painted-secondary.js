// Exact, approved Relay art with accessible controls aligned to the image plane.
// This module never owns navigation, gameplay calls, settings, rosters or dialogs.
const WIDTH=853, HEIGHT=1844;
const plates={
 factions:'secondary/factions-approved.webp',
 learn:'secondary/learn-approved.webp',
};
const nav=[
 ['battle','Battle',28,1601,201,164],['decks','Decks',229,1601,198,164],
 ['factions','Factions',427,1601,206,164],['learn','Learn',633,1601,194,164],
];
const label=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function zone(x,y,w,h){const pct=(n,m)=>(100*n/m).toFixed(5)+'%';return `--sx:${pct(x,WIDTH)};--sy:${pct(y,HEIGHT)};--sw:${pct(w,WIDTH)};--sh:${pct(h,HEIGHT)}`;}
const sr=s=>`<span class="secondary-sr-only">${label(s)}</span>`;
const hit=(name,coords,attr)=>`<button type="button" class="secondary-hit" style="${zone(...coords)}" ${attr} aria-label="${label(name)}">${sr(name)}</button>`;
function dock(current){return `<nav class="secondary-nav" aria-label="Main menu">${nav.map(([v,name,...coords])=>hit(name,coords,`data-home-tab="${v}"${current===v?' aria-current="page"':''}`)).join('')}</nav>`;}
function edges(src){return [['top',0],['bottom',1830]].map(([side,y])=>`<svg class="secondary-edge secondary-edge-${side}" viewBox="0 ${y} 853 14" preserveAspectRatio="none" aria-hidden="true" focusable="false"><image href="${src}" width="853" height="1844"></image></svg>`).join('');}
function plane(tab,display,contents,src){return `<div class="home-art-plane secondary-portrait" data-approved-secondary="${tab}">
 <h1 class="secondary-sr-only">${display}</h1>
 <img class="secondary-approved-bitmap" alt="" aria-hidden="true" draggable="false" src="${label(src)}" width="853" height="1844">${edges(label(src))}
 ${contents}${dock(tab)}</div>`;}
export function paintedFactionLanding({src=plates.factions}={}){
 const houses=[
  ['robots','The Circuit',12,256,824,190],['aliens','The Bloom',13,960,827,182],
  ['squirrels','The Bramblefolk',13,1155,827,188],['frost','The Rimebound',13,1355,827,192],
 ];
 return plane('factions','Factions',`${houses.slice(0,1).map(([id,name,...xy])=>hit(name,xy,`data-open-faction="${id}"`)).join('')}
 ${hit('Mechanarch: general. Open details',[198,450,448,474],'data-unit-info="mechanarch"')}
 ${houses.slice(1).map(([id,name,...xy])=>hit(name,xy,`data-open-faction="${id}"`)).join('')}`,src);
}
export function paintedLearnLanding({settingsHTML='',src=plates.learn}={}){
 // settingsHTML is trusted app-generated markup only. Do not interpolate user text.
 const gear=`<details class="secondary-settings"><summary class="secondary-hit" style="${zone(734,13,110,101)}" aria-label="Settings">${sr('Settings')}</summary><div class="home-ill-menu-panel secondary-settings-panel">${settingsHTML||'<h2>Settings</h2><button type="button" id="secondary-settings-trigger">Open game settings</button>'}</div></details>`;
 return plane('learn','Learn',gear+[
  ['tutorial','Guided first match',58,1096,741,181],
  ['rules','How to play',27,1291,399,122],
  ['factions','Factions',427,1291,399,122],
  ['keywords','Glossary',18,1418,408,122],
  ['puzzles','Tactical puzzles',427,1418,409,122],
 ].map(([id,name,...xy])=>hit(name,xy,`data-learn="${id}"`)).join(''),src);
}
export function wirePaintedSecondary(root=document){
 const surface=root.matches?.('[data-approved-secondary]')?root:root.querySelector('[data-approved-secondary]');
 const details=surface?.querySelector('.secondary-settings');
 if(!surface||!details||details.dataset.secondaryWired)return;
 details.dataset.secondaryWired='true';
 const summary=details.querySelector('summary');
 details.addEventListener('keydown',e=>{if(e.key==='Escape'&&details.open){e.preventDefault();e.stopPropagation();details.open=false;summary.focus();}});
 surface.addEventListener('pointerdown',e=>{if(details.open&&!details.contains(e.target))details.open=false;});
}
