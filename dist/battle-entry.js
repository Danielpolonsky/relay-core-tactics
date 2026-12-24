// The flying plaques are clones of the actual HUD, including its printed lettering.
export const ENTRY_MS=3000;
export const newRoomEntry=(prev,next)=>!!(prev&&prev.id===next?.id&&!prev.state&&next.state&&next.phase==='playing');
const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
const lerp=(a,b,t)=>a+(b-a)*t;
let current;
export const entryActive=()=>!!current;
export function cancelEntry(){current?.(false)}
const crest='<svg viewBox="0 0 204 136" aria-hidden="true"><defs><linearGradient id="vs-gold" x2=".25" y2="1"><stop stop-color="#fff0ac"/><stop offset=".45" stop-color="#efbc60"/><stop offset="1" stop-color="#925623"/></linearGradient><linearGradient id="vs-jade" x2=".15" y2="1"><stop stop-color="#349277"/><stop offset="1" stop-color="#164f47"/></linearGradient><g id="vs-branch"><path d="M61 114Q13 96 4 59" stroke="#bc944d" stroke-width="5" fill="none"/><g fill="#8aba60" stroke="#31502f" stroke-width="2.4"><path d="M13 77Q-2 70 2 52Q17 58 13 77ZM22 92Q4 91 2 78Q18 76 22 92ZM35 102Q18 108 11 95Q25 88 35 102ZM24 88Q18 73 29 66Q39 80 24 88ZM41 101Q36 84 46 78Q56 90 41 101Z"/></g></g></defs><use href="#vs-branch"/><use href="#vs-branch" transform="translate(204 0) scale(-1 1)"/><path d="M102 10Q130 24 153 24L148 72Q142 103 102 122Q62 103 56 72L51 24Q75 24 102 10Z" fill="url(#vs-gold)" stroke="#57381f" stroke-width="5"/><path d="M102 21Q128 32 142 33L138 70Q132 95 102 110Q71 95 66 70L62 33Q78 32 102 21Z" fill="url(#vs-jade)" stroke="#ffe8a1" stroke-width="3"/><g fill="#ffe4a2" stroke="#50351e" stroke-width="3" stroke-linejoin="round" paint-order="stroke"><path d="M69 46L81 45L87 72L99 44L110 44L91 86L80 86Z"/><path d="M130 47Q122 40 113 45Q102 50 106 60Q108 65 117 69Q123 72 119 76Q115 80 105 73L100 83Q114 92 124 84Q136 75 130 65Q126 60 117 56Q112 55 115 52Q119 50 126 55Z"/></g><path d="M96 99L102 94L109 99L102 103Z" fill="#e9bf68"/></svg>';
// Texture-atlas <use> bounds include invisible parts of the sheet. Measure an explicit
// unpainted SVG rect inside the same transformed group for pixel-accurate desktop geometry.
function target(team){
 for(const el of document.querySelectorAll('[data-entry-team="'+team+'"]')){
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
  const old=t.host.querySelectorAll('text');[...copy.querySelectorAll('text')].forEach((n,i)=>{const css=getComputedStyle(old[i]);for(const p of ['font-family','font-weight','font-size','letter-spacing','paint-order','text-anchor','stroke','stroke-width','stroke-opacity','color','fill'])n.style.setProperty(p,css.getPropertyValue(p))});
  copy.removeAttribute('class');copy.style.removeProperty('opacity');svg.append(copy);
 }else svg=t.host.querySelector('svg')?.cloneNode(true);
 if(svg){svg.removeAttribute('class');svg.setAttribute('preserveAspectRatio','none');wrap.replaceChildren(svg);}
}
export function playEntry({sides,title,place,reduce,onDone}){
 cancelEntry();const stage=document.createElement('div');stage.id='battle-entry';stage.dataset.reduced=String(!!reduce);stage.setAttribute('role','status');stage.setAttribute('aria-live','polite');stage.setAttribute('aria-label',sides.map(x=>x.name).join(' versus ')+'. '+title+'. '+place+'.');
 stage.innerHTML='<div class="ve-scene"></div><div class="ve-trim" aria-hidden="true"><header class="ve-head"><span></span><strong></strong></header><div class="ve-vs">'+crest+'</div><footer class="ve-dots"><i></i><i></i><i></i></footer></div>';
 const trim=stage.querySelector('.ve-trim'),back=stage.querySelector('.ve-scene');stage.querySelector('header span').textContent=title;stage.querySelector('header strong').textContent=place;
 const pieces=sides.map(s=>{const node=document.createElement('div');node.className='ve-fly';node.dataset.flightTeam=s.team;node.setAttribute('aria-hidden','true');node.textContent=s.name;copyPlate(target(s.team),node);
  const detail=document.createElement('div');detail.className='ve-side';const portrait=document.createElement('div');portrait.innerHTML=s.portrait;const caption=document.createElement('span');caption.textContent=s.caption;detail.append(portrait,caption);trim.append(detail);stage.append(node);return {...s,node,detail};});
 const app=document.getElementById('app'),priorInert=app?.inert,restoreHUD=parkHUD(app);document.body.append(stage);if(app)app.inert=true;let raf=0,timer=0,closed=false,since=null;
 const events=['pointerdown','pointerup','mousedown','mouseup','click','dblclick','touchstart','touchend','keydown','keyup','beforeinput','wheel','contextmenu'];
 const trap=e=>{if(e.cancelable)e.preventDefault();e.stopImmediatePropagation()};
 for(const t of events)window.addEventListener(t,trap,{capture:true,passive:false});
 const hide=()=>{if(document.hidden)finish(true)},leave=()=>finish(false);
 function finish(completed){if(closed)return;closed=true;cancelAnimationFrame(raf);clearTimeout(timer);for(const t of events)window.removeEventListener(t,trap,true);document.removeEventListener('visibilitychange',hide);window.removeEventListener('pagehide',leave);stage.remove();restoreHUD();if(app&&!priorInert){const rotate=document.getElementById('rotate-hint');app.inert=!!(rotate&&getComputedStyle(rotate).display!=='none');}current=null;if(completed)onDone?.();}
 document.addEventListener('visibilitychange',hide);window.addEventListener('pagehide',leave);current=finish;
 function draw(time,firstLayout=false){
  if(!firstLayout&&since===null){since=performance.now();stage.dataset.paintStarted=since;timer=setTimeout(()=>finish(true),ENTRY_MS);}
  const ms=since===null?0:Math.max(0,time-since);if(ms>=ENTRY_MS){finish(true);return;}
  const w=stage.clientWidth,h=stage.clientHeight,wide=Math.min(w*.82,h*.55,495),gap=Math.min(h*.129,116),p=reduce?0:ease((ms-1810)/1080),fade=reduce?ease((ms-2720)/275):ease((ms-1800)/845);
  back.style.opacity=1-fade;trim.style.opacity=1-(reduce?fade:ease((ms-1650)/600));
  pieces.forEach((s,i)=>{const t=target(s.team),a=t?.a;
   const sign=i?1:-1,hh=wide*(a?a.height/a.width:.203),x=w*.5-wide*.5+sign*(reduce?0:1-ease(ms/310))*w*.12,y=h*.5+sign*gap-hh*.5;
   const X=lerp(x,a?.left??x,p),Y=lerp(y,a?.top??y,p),W=lerp(wide,a?.width??wide,p),H=lerp(hh,a?.height??hh,p);
   s.node.style.cssText='width:'+W+'px;height:'+H+'px;transform:translate3d('+X+'px,'+Y+'px,0)';
   const ps=Math.min(h*.145,w*.24,114);s.detail.style.setProperty('--vs-portrait',ps+'px');s.detail.style.top=(i?y+hh+8:y-ps-24)+'px';
  });raf=requestAnimationFrame(draw);
 }
 draw(0,true);
}
