import {crewPortrait} from './ferry/field.js';
// The flying plaques are clones of the actual HUD, including its printed lettering.
export const ENTRY_MS=3000;
export const newRoomEntry=(prev,next)=>!!(prev&&prev.id===next?.id&&!prev.state&&next.state&&next.phase==='playing');
const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
const lerp=(a,b,t)=>a+(b-a)*t;
let current;
export const entryActive=()=>!!current;
export function cancelEntry(){current?.(false)}
// The coast is visible through the ink. Only text and portraits travel.
const crest=`<svg viewBox="0 0 236 84" aria-hidden="true">
 <path fill="#c78a4f" d="M0 43L95 40 110 44 92 44ZM236 42L144 44 126 40 150 40Z"/>
 <path fill="#ffe8a0" d="M19 42l7-3 8 3-8 3ZM217 42l-7-3-8 3 8 3Z"/>
 <path fill="#b77141" d="M119 1Q144 19 159 19L151 60Q135 72 118 83Q105 73 84 59L78 19Q99 16 119 1Z"/>
 <path fill="#2d2331" stroke="#ffdc8c" stroke-width="2" d="M118 6Q137 20 154 22L147 57Q136 66 118 77Q101 65 88 57L83 22Q98 20 118 6Z"/>
 <path fill="#ffb865" d="M118 12l4 6-4 6-4-6ZM118 59l3 4-3 4-3-4Z"/>
 <text x="118" y="52" fill="#ffedc3" text-anchor="middle" style="font:bold 28px Georgia,serif">VS</text>
</svg>`;
// Texture-atlas <use> bounds include invisible parts of the sheet. Measure an explicit
// unpainted SVG rect inside the same transformed group for pixel-accurate desktop geometry.
function target(team){
 // Legacy scoreplates may still have layout even when unpainted.
 const scope=document.querySelector('#ferry-head')||document;
 for(const el of scope.querySelectorAll('[data-entry-team="'+team+'"]')){
  const a=el.getBoundingClientRect();
  if(a.width>5&&a.height>3&&a.right>0&&a.bottom>0&&a.top<innerHeight&&a.left<innerWidth)return {el,a,host:el.tagName.toLowerCase()==='rect'?el.parentElement:el};
 }return null;
}
// Detach actual pixels, not just opacity on one responsive representation. iOS can
// render the HTML buttons and board SVG on different composited layers during a swap.
function parkHUD(root){
 const kept=new Map();
 function sweep(){
  for(const h of kept.keys())if(!h.isConnected)kept.delete(h);
  for(const anchor of root.querySelectorAll('[data-entry-team]')){
   const rect=anchor.tagName.toLowerCase()==='rect',h=rect?anchor.parentElement:anchor;
   const ink=[...h.childNodes].filter(n=>n!==anchor);
   if(ink.length){const fragment=document.createDocumentFragment();for(const n of ink)fragment.append(n);kept.set(h,fragment);}
   if(!h.hasAttribute('data-entry-parked'))h.setAttribute('data-entry-parked','');
  }
 }
 sweep();const observer=new MutationObserver(sweep);observer.observe(root,{childList:true,subtree:true});
 return ()=>{observer.disconnect();sweep();for(const [h,f] of kept){if(h.isConnected)h.append(f);}for(const h of root.querySelectorAll('[data-entry-parked]'))h.removeAttribute('data-entry-parked');kept.clear();};
}
function copyPlate(t,wrap){
 if(!t)return;let svg;
 if(t.host instanceof SVGElement){
  const r=t.el;svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox',['x','y','width','height'].map(a=>r.getAttribute(a)||0).join(' '));
  const copy=t.host.cloneNode(true);copy.removeAttribute('transform');copy.querySelector('[data-entry-team]')?.remove();
  const old=t.host.querySelectorAll('text');[...copy.querySelectorAll('text')].forEach((n,i)=>{const css=getComputedStyle(old[i]);for(const p of ['font-family','font-weight','font-size','letter-spacing','paint-order','text-anchor','stroke','stroke-width','stroke-opacity','color','fill'])n.style.setProperty(p,css.getPropertyValue(p),'important')});
  copy.removeAttribute('class');copy.style.removeProperty('opacity');svg.append(copy);
 }else svg=t.host.querySelector('svg')?.cloneNode(true);
 if(svg){svg.removeAttribute('class');svg.setAttribute('preserveAspectRatio','none');wrap.replaceChildren(svg);}
}
export function playEntry({sides,title,place,reduce,onDone}){
 cancelEntry();const stage=document.createElement('div');stage.id='battle-entry';stage.dataset.reduced=String(!!reduce);stage.setAttribute('role','status');stage.setAttribute('aria-live','polite');stage.setAttribute('aria-label',sides.map(x=>x.name).join(' versus ')+'. '+title+'. '+place+'.');
 stage.innerHTML='<div class="ve-scene"></div><div class="ve-trim" aria-hidden="true"><header class="ve-head"><span></span><strong></strong></header><div class="ve-vs">'+crest+'</div><footer class="ve-dots"><i></i><i></i><i></i></footer></div>';
 // Reuse the arena actually in play, including its landmarks and weather.
 const scene=document.querySelector('#island .ff-land');
 if(scene){
  const coast=document.createElementNS('http://www.w3.org/2000/svg','svg');
  coast.setAttribute('viewBox','0 10 100 145');coast.setAttribute('preserveAspectRatio','xMidYMid slice');
  const copy=scene.cloneNode(true);copy.removeAttribute('transform');
  // The field already provides the gradients. Duplicating IDs here can
  // redirect the live board's paint servers during the flight.
  copy.querySelectorAll('defs').forEach(n=>n.remove());
  coast.append(copy);stage.querySelector('.ve-scene').append(coast);
 }
 const trim=stage.querySelector('.ve-trim'),back=stage.querySelector('.ve-scene');stage.querySelector('header span').textContent=title;stage.querySelector('header strong').textContent=place;
 const pieces=sides.map(s=>{const node=document.createElement('div');node.className='ve-fly';node.dataset.flightTeam=s.team;node.setAttribute('aria-hidden','true');node.textContent=s.name;copyPlate(target(s.team),node);
  const detail=document.createElement('div');detail.className='ve-side';const portrait=document.createElement('div');portrait.innerHTML=crewPortrait(s.characterId)||s.portrait;const caption=document.createElement('span');caption.textContent=title==='Core Heist'?[s.name,s.caption].filter(Boolean).join(' · '):s.caption;
  caption.setAttribute('dir','auto');detail.dataset.side=s.team===sides[0].team?'rival':'own';detail.append(portrait,caption);trim.append(detail);stage.append(node);return {...s,node,detail};});
 const app=document.getElementById('app'),priorInert=app?.inert,restoreHUD=parkHUD(app);document.body.append(stage);if(app)app.inert=true;let raf=0,timer=0,closed=false,since=null;
 const events=['pointerdown','pointerup','mousedown','mouseup','click','dblclick','touchstart','touchend','keydown','keyup','beforeinput','wheel','contextmenu'];
 const trap=e=>{if(e.cancelable)e.preventDefault();e.stopImmediatePropagation()};
 for(const t of events)window.addEventListener(t,trap,{capture:true,passive:false});
 // A page kept for the back button returns to this match, so it still has to start.
 const hide=()=>{if(document.hidden)finish(true)},leave=e=>finish(!!e.persisted);
 function finish(completed){if(closed)return;closed=true;cancelAnimationFrame(raf);clearTimeout(timer);for(const t of events)window.removeEventListener(t,trap,true);document.removeEventListener('visibilitychange',hide);window.removeEventListener('pagehide',leave);stage.remove();restoreHUD();if(app&&!priorInert){const rotate=document.getElementById('rotate-hint');app.inert=!!(rotate&&getComputedStyle(rotate).display!=='none');}current=null;if(completed)onDone?.();}
 document.addEventListener('visibilitychange',hide);window.addEventListener('pagehide',leave);current=finish;
 function draw(time,firstLayout=false){
  if(!firstLayout&&since===null){since=performance.now();stage.dataset.paintStarted=since;timer=setTimeout(()=>finish(true),ENTRY_MS);}
  const ms=since===null?0:Math.max(0,time-since);if(ms>=ENTRY_MS){finish(true);return;}
  const w=stage.clientWidth,h=stage.clientHeight,wide=Math.min(w*.78,h*.42,388),gap=Math.min(h*.122,127),p=reduce?0:ease((ms-1810)/1080),fade=reduce?ease((ms-2720)/275):ease((ms-1800)/845);
  back.style.opacity=1-fade;trim.style.opacity=1-(reduce?fade:ease((ms-1650)/600));
  pieces.forEach((s,i)=>{const t=target(s.team),a=t?.a;
   const sign=i?1:-1,hh=wide*(a?a.height/a.width:.203),x=w*.5-wide*.5+sign*(reduce?0:1-ease(ms/310))*wide*.21,y=h*.5+sign*gap-hh*.5;
   const X=lerp(x,a?.left??x,p),Y=lerp(y,a?.top??y,p),W=lerp(wide,a?.width??wide,p),H=lerp(hh,a?.height??hh,p);
   s.node.style.cssText='width:'+W+'px;height:'+H+'px;transform:translate3d('+X+'px,'+Y+'px,0)';
   const ps=Math.min(h*.14,w*.30,135);s.detail.style.setProperty('--vs-portrait',ps+'px');s.detail.style.top=(i?y+hh+Math.max(12,wide*.066):y-9)+'px';
  });raf=requestAnimationFrame(draw);
 }
 draw(0,true);
}
