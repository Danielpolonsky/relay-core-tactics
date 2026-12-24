/* Illustrated Arena progression interface. Pure view adapter: no trophy calculation, inventory grants,
   local storage, match-result settlement or ranked authority. Actual production caller supplies the view
   and revalidates actions against its owned persistent account/collection service. */
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const integer=n=>Number.isSafeInteger(n)&&n>=0?n:null;
const label=(s,max=100)=>typeof s==='string'&&s.trim()&&s.length<=max?s.trim():null;
const id=s=>typeof s==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,159}$/.test(s)?s:null;
const kinds=new Set(['pouch','crystals','chest']),statuses=new Set(['locked','claimable','claimed']);
const tabs=['battle','decks','factions','learn'];
const homeMounts=new WeakMap();
export const GROTTO_THEME='mushroom-grotto';
export const POOL_THEME='lily-pool';
export const ARENA_THEME_ASSETS=Object.freeze({[POOL_THEME]:Object.freeze({id:POOL_THEME}),[GROTTO_THEME]:Object.freeze({id:GROTTO_THEME,homeStatic:'home-grotto-static.webp',homeLive:'home-grotto-live.webp',canopy:'grotto-canopy.webp',unlock:'unlock-art.webp'})});
const asset=n=>new URL('../progression-arena-assets/'+n,import.meta.url).href;
const paintedCache=new Map();
const routePaints=['route-art.webp','label-mushroom-grotto-next.webp','label-lily-pool-current.webp','route-progress-fill.webp','reward-pouch.webp','reward-crystals.webp','reward-chest.webp','arena-entry-plaque.webp','arena-trophy-cut.webp'];
const unlockPaints=['unlock-art.webp','label-mushroom-grotto-unlock.webp','label-new-cards.webp'];
const grottoPaints=['home-grotto-static.webp','home-grotto-live.webp','grotto-canopy.webp','label-first-steps-home.webp'];
export const ARENA_ASSET_FILES=Object.freeze([...routePaints,...unlockPaints,...grottoPaints].map(n=>'progression-arena-assets/'+n).sort());
function warmImage(name){if(paintedCache.has(name))return paintedCache.get(name);if(typeof Image==='undefined')return Promise.resolve(false);const im=new Image();im.decoding='async';const load=new Promise(resolve=>{im.onload=()=>{if(im.decode)im.decode().then(()=>resolve(true),()=>resolve(false));else resolve(true);};im.onerror=()=>resolve(false);});im.src=asset(name);paintedCache.set(name,load);load.then(ok=>{if(!ok)paintedCache.delete(name);});return load;}
// Call from hosted game's idle art preloader. Await before replacing the current visible modal, so a new illustrated screen
// is never a blank asset while the exact artwork downloads. Theme change itself also waits for decoded home assets.
export async function preloadArenaUI({route=true,unlock=true,theme=null}={}){const list=[...(route?routePaints:[]),...(unlock?unlockPaints:[]),...(theme===GROTTO_THEME?grottoPaints:[])];return (await Promise.all(list.map(warmImage))).every(Boolean);}

function arena(a){const k=id(a?.id),n=label(a?.name);if(!k||!n)return null;return {id:k,name:n,threshold:integer(a.threshold),cap:integer(a.cap),theme:ARENA_THEME_ASSETS[a.theme??k]?.id??null};}
export function readArenaView(raw){
 const unavailable={available:false,current:null,next:null,trophies:null,milestones:[],pendingUnlock:null,theme:POOL_THEME,reason:label(raw?.reason,180)||'Arena trophy progression is not available yet.',canPractice:raw?.canPractice===true};
 if(raw?.available!==true)return unavailable;
 const current=arena(raw.current);if(!current)return unavailable;
 const next=arena(raw.next),trophies=integer(raw.trophies),milestones=[],seen=new Set(),slots=new Set();
 for(const m of Array.isArray(raw.milestones)?raw.milestones:[]){const k=id(m?.id),slot=integer(m?.slot),title=label(m?.name);if(!k||!title||slot===null||slot>2||!kinds.has(m.kind)||!statuses.has(m.status)||seen.has(k)||slots.has(slot))continue;seen.add(k);slots.add(slot);milestones.push({id:k,slot,name:title,kind:m.kind,status:m.status,threshold:integer(m.threshold)});}
 // A receipt must be explicitly marked enterable; an arbitrary trophy count never unlocks anything.
 const unlock=raw.pendingUnlock;const token=id(unlock?.id),unlockedArena=arena(unlock?.arena);let pendingUnlock=null;
 if(token&&unlockedArena&&unlock.eligible===true&&[GROTTO_THEME,'tool-shed','old-oak'].includes(unlockedArena.id)){const cards=[];for(const k of Array.isArray(unlock.cards)?unlock.cards:[]){const i=id(k);if(i&&!cards.includes(i))cards.push(i);}pendingUnlock={id:token,arena:unlockedArena,cards};}
 // Only the persistent authority's current arena chooses the visual theme. Future arena visual assets can be added to registry.
 const theme=ARENA_THEME_ASSETS[current.theme]?.id??(['tool-shed','old-oak'].includes(current.id)?GROTTO_THEME:POOL_THEME);
 return {available:true,current,next,trophies,milestones,pendingUnlock,theme,reason:null,canPractice:raw.canPractice===true};
}
export function arenaThemeFor(raw){return readArenaView(raw).theme;}
function paintedLabel(name,cls,exactName,filename){const exact=name===exactName;return `<span class="ar-label ${cls}${exact?' ar-exact-label':''}" ${exact?`style="--ar-label-art:url('${asset(filename)}')"`:''}><span${exact?' class="ar-sr"':''}>${escape(name??'—')}</span></span>`;}
const box=(x,y,w,h)=>`--ar-x:${x/454*100}%;--ar-y:${(y-27)/887*100}%;--ar-w:${w/454*100}%;--ar-h:${h/887*100}%`;
const slotBoxes=[{outer:[133,507,88,91],inner:[151,519,57,62]},{outer:[205,410,88,91],inner:[220,423,60,61]},{outer:[255,311,94,93],inner:[272,326,60,56]}];
const icon=(m)=>asset('reward-'+m.kind+'.webp');
function dock(){return `<nav class="ar-dock" aria-label="Main navigation">${tabs.map(t=>`<button type="button" data-arena-nav="${t}" ${t==='battle'?'aria-current="page"':''} aria-label="${t[0].toUpperCase()+t.slice(1)}"><span class="ar-sr">${t}</span></button>`).join('')}</nav>`;}
const threshold=m=>m.threshold===null?'':`, ${m.threshold} trophies`;
function renderMilestone(m,slot){const {outer,inner}=slotBoxes[slot];if(!m)return `<div class="ar-abs ar-empty-milestone" style="${box(...inner)}" aria-label="No reward configured">—</div>`;
 const text=`${m.name}, ${m.status}${threshold(m)}`;
 return `<button class="ar-abs ar-node ar-node-${m.status}" style="${box(...outer)}" type="button" data-arena-milestone="${escape(m.id)}" aria-label="${escape(text)}"><span class="ar-sr">${escape(text)}</span></button><img class="ar-abs ar-node-icon" alt="" aria-hidden="true" style="${box(...inner)}" src="${icon(m)}">${m.status==='claimed'?`<span class="ar-abs ar-node-tick" style="${box(outer[0]+outer[2]-24,outer[1]+outer[3]-25,20,20)}" aria-hidden="true">✓</span>`:''}`;
}
export function renderArenaRoute(raw,{dockHTML=null}={}){
 const v=readArenaView(raw),current=v.current?.name??'Arena progress',next=v.next?.name??'Not configured',n=v.next?.threshold??null,p=v.trophies,progress=p!==null&&n!==null&&n>0?Math.min(1,Math.max(0,p/n)):0;
 const count=p===null?'—':n===null?String(p):`${p} / ${n}`;
 return `<section class="ar-shell ar-route-shell" aria-label="Arenas"><div class="ar-plate ar-route-art"><h1 class="ar-sr">Arenas</h1><button type="button" class="ar-abs ar-back" style="${box(12,30,71,71)}" data-arena-back aria-label="Back to Battle"><span class="ar-sr">Back to Battle</span></button>
 <div class="ar-abs ar-next-label" style="${box(132,204,132,53)}">${paintedLabel(next,'ar-next-name','Mushroom Grotto','label-mushroom-grotto-next.webp')}</div><span class="ar-abs ar-next-goal" style="${box(180,264,62,30)}" aria-label="${n===null?'Next arena threshold unavailable':n+' trophies'}">${n===null?'—':n}</span>
 ${[0,1,2].map(slot=>renderMilestone(v.milestones.find(m=>m.slot===slot),slot)).join('')}
 <div class="ar-abs ar-current-title" style="${box(119,701,201,45)}">${paintedLabel(current,'ar-current-name','Lily Pool','label-lily-pool-current.webp')}</div>
 <span class="ar-abs ar-trophy-total" style="${box(166,771,158,30)}">${escape(count)}</span><div class="ar-abs ar-progress-track" style="${box(107,808,224,16)}" role="progressbar" aria-label="Trophies toward next arena" ${p!==null&&n!==null&&n>0?`aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${Math.min(p,n)}"`:'aria-valuetext="No verified trophy progress"'}><span class="ar-progress-fill" style="width:${progress*100}%"></span></div>
 ${v.available?'':`<aside class="ar-abs ar-unavailable-note" style="${box(24,625,406,56)}" role="status">${escape(v.reason)}</aside>`}
 ${!v.available&&v.canPractice?`<button class="ar-abs ar-practice" type="button" data-arena-practice style="${box(96,847,262,45)}">Arena practice</button>`:''}
 <div data-arena-status class="ar-status" role="status"></div></div>${dockHTML??dock()}</section>`;
}
function safeFace(url){if(typeof url!=='string'||!url)return null;try{const u=new URL(url,document.baseURI);if(!['http:','https:','file:'].includes(u.protocol)||u.origin!==new URL(document.baseURI).origin||!/(?:\/foliage-atmosphere\/[^/]+\.svg|\/foliage\/[^/]+\.webp|\/lagoon\/[^/]+\.webp|\/progression-arena-assets\/[^/]+\.webp)$/.test(u.pathname))return null;return u.href;}catch{return null;}}
const unlockSlots=[[55,667,94,83],[178,667,94,83],[304,667,94,83]];
export function renderArenaUnlock(raw,{dockHTML=null,resolveCard=()=>null,page=0}={}){
 const v=readArenaView(raw),u=v.pendingUnlock;if(!u)return renderArenaRoute(raw,{dockHTML});
 const cards=u.cards.map(k=>{const item=resolveCard(k);return item&&id(item.id)===k&&label(item.name)?{id:k,name:label(item.name),face:safeFace(item.face),kind:item.kind==='crew'?'crew':'card'}:null;}).filter(Boolean);
 const numPages=Math.max(1,Math.ceil(cards.length/3));const index=Math.max(0,Math.min(numPages-1,integer(page)??0));const visible=cards.slice(index*3,index*3+3),cap=u.arena.cap;
 return `<section class="ar-shell ar-unlock-shell" aria-label="Arena unlocked"><div class="ar-plate ar-unlock-art"><h1 class="ar-sr">Arena unlocked</h1><div class="ar-abs ar-unlock-title" style="${box(62,539,334,46)}">${paintedLabel(u.arena.name,'ar-unlock-name','Mushroom Grotto','label-mushroom-grotto-unlock.webp')}</div>
 <div class="ar-abs ar-new-heading" style="${box(105,616,249,35)}">${cards.length?paintedLabel('New cards unlocked','ar-availability-title','New cards unlocked','label-new-cards.webp'):'No new cards listed'}</div>
 ${unlockSlots.map((b,i)=>{const card=visible[i];return `<div class="ar-abs ar-unlock-card${card?.kind==='crew'?' ar-unlock-crew':''}" style="${box(...b)}" ${card?`aria-label="${escape(card.name)}, available to collect"`:''}>${card?card.face?`<img src="${escape(card.face)}" alt="${escape(card.name)}">`:`<span>${escape(card.name)}</span>`:'<span aria-hidden="true">—</span>'}</div>`}).join('')}
 ${numPages>1?`<button type="button" class="ar-abs ar-card-prev" style="${box(8,684,45,45)}" data-arena-card-page="${index-1}" ${index===0?'disabled':''} aria-label="Previous unlocked cards">‹</button><button type="button" class="ar-abs ar-card-next" style="${box(401,684,45,45)}" data-arena-card-page="${index+1}" ${index===numPages-1?'disabled':''} aria-label="Next unlocked cards">›</button><span class="ar-sr">Page ${index+1} of ${numPages}</span>`:''}
 <div class="ar-abs ar-cap" style="${box(169,775,164,34)}">Level cap ${cap===null?'—':cap}</div><button type="button" class="ar-abs ar-enter" style="${box(50,827,356,78)}" data-arena-enter="${escape(u.id)}"><span class="ar-sr">Enter arena: ${escape(u.arena.name)}</span></button><div class="ar-status" data-arena-status role="status"></div></div>${dockHTML??dock()}</section>`;
}
export function mountArenaRoute(host,{getArenaView,onBack=()=>{},onNavigate=()=>{},onMilestone=()=>{},onEnterArena=()=>false,onPractice=()=>{},resolveCard=()=>null,dockHTML=null}={}){
 if(!host||typeof getArenaView!=='function')throw new TypeError('Arena view requires an authority reader and a host');let cardPage=0,busy=false,destroyed=false;
 const raw=()=>getArenaView()||null;
 const refresh=()=>{if(destroyed)return;const view=raw(),v=readArenaView(view);host.innerHTML=v.pendingUnlock?renderArenaUnlock(view,{dockHTML,resolveCard,page:cardPage}):renderArenaRoute(view,{dockHTML});};
 const status=text=>{const el=host.querySelector('[data-arena-status]');if(el)el.textContent=label(text,180)||'';};
 const handle=async e=>{if(destroyed||busy)return;const b=e.target.closest('button');if(!b||!host.contains(b)||b.disabled)return;const v=readArenaView(raw());
 if(b.hasAttribute('data-arena-back')){e.preventDefault();onBack();return;}
 const nav=b.dataset.arenaNav??b.dataset.homeTab;if(tabs.includes(nav)){e.preventDefault();onNavigate(nav);return;}
 if(b.hasAttribute('data-arena-practice')&&v.canPractice){e.preventDefault();onPractice();return;}
 if(b.dataset.arenaCardPage!==undefined){cardPage=Number(b.dataset.arenaCardPage)||0;refresh();return;}
 if(b.dataset.arenaMilestone){const m=v.milestones.find(x=>x.id===b.dataset.arenaMilestone);if(!m)return;e.preventDefault();busy=true;try{await onMilestone(m.id);refresh();}catch(err){status(err?.message||'Unable to open milestone.');}finally{busy=false;}return;}
 if(b.dataset.arenaEnter&&v.pendingUnlock?.id===b.dataset.arenaEnter){e.preventDefault();busy=true;b.disabled=true;try{const done=await onEnterArena(v.pendingUnlock.id);const latest=readArenaView(raw());if(done!==false&&!latest.pendingUnlock&&latest.current?.id===v.pendingUnlock.arena.id){onBack();}else{refresh();if(done===false)status('Arena entry could not be confirmed.');}}catch(err){refresh();status(err?.message||'Arena entry could not be confirmed.');}finally{busy=false;}return;}
 };
 host.addEventListener('click',handle);refresh();return Object.freeze({refresh,destroy(){destroyed=true;host.removeEventListener('click',handle);host.replaceChildren();}});
}
// Decoration of the existing Home/Battle plane only. No replacement of existing buttons, handlers, deck state,
// or real living-garden canvases. Explicit authority selects theme. The original garden remains intact for Lily Pool.
export function applyArenaHomeTheme(plane,{getArenaView,onOpenArena=()=>{},deckName=()=>null}={}){
 if(!plane||typeof getArenaView!=='function')return null;
 const prior=homeMounts.get(plane);if(prior){prior.update({getArenaView,onOpenArena,deckName});prior.controller.refresh();return prior.controller;}
 let options={getArenaView,onOpenArena,deckName};
 let frame=0,destroyed=false,observer,legacyWait=0,themeRevision=0;const doc=plane.ownerDocument;
 const painted=plane.hasAttribute('data-cohesive-home');
 let button=plane.querySelector('[data-arena-route-entry]'),deck=plane.querySelector('.home-menu-deck-name');
 if(painted){if(!button||!deck)throw Error('Missing painted Arena target or deck name');}
 else{
  if(button)throw Error('Arena home decoration already installed');
  button=doc.createElement('button');button.type='button';button.className='ar-home-entry';button.dataset.arenaRouteEntry='';button.innerHTML=`<img alt="" aria-hidden="true" src="${asset('arena-trophy-cut.webp')}"><span>Arenas</span>`;button.setAttribute('aria-label','Open Arenas');plane.append(button);
  deck=doc.createElement('span');deck.className='ar-theme-deck-name';deck.setAttribute('aria-hidden','true');plane.append(deck);
 }
 const onClick=e=>{e.preventDefault();e.stopPropagation();options.onOpenArena();};button.addEventListener('click',onClick);
 // WebCodecs actor explicitly reports visibility. Legacy 2D canvas is sampled just once (with alpha) until the first actual
 // animated frame is painted. If reduced motion or canvas not ready, keep the approved static painting, never two Generals.
 const syncActor=()=>{if(destroyed)return;const active=plane.dataset.arenaTheme===GROTTO_THEME;let live=false,legacyWaiting=false;
  if(active){const actor=[...plane.querySelectorAll(':scope > canvas:not(.living-garden)')].find(c=>c.width===360&&c.height===328);
   if(actor&&actor.style.visibility==='visible'){live=true;legacyWait=0;}
   else if(actor&&actor.style.visibility!=='hidden'&&!plane.dataset.arenaHeroReady){legacyWaiting=legacyWait++<120;if(legacyWait%4===1)try{const ctx=actor.getContext('2d');if(ctx){const p=ctx.getImageData(0,0,actor.width,actor.height).data;for(let i=3;i<p.length;i+=64)if(p[i]>64){live=true;break;}}}catch{}}
   else if(actor&&actor.style.visibility!=='hidden'&&plane.dataset.arenaHeroReady==='true')live=true;
  }
  if(live)plane.dataset.arenaHeroReady='true';else delete plane.dataset.arenaHeroReady;
  if(active&&!live&&legacyWaiting&&plane.isConnected){frame=doc.defaultView.requestAnimationFrame(syncActor);}else frame=0;
 };
 const queueActor=()=>{if(!frame&&!destroyed)frame=doc.defaultView.requestAnimationFrame(syncActor);};
 const refresh=()=>{if(destroyed)return Promise.resolve(false);const v=readArenaView(options.getArenaView()),revision=++themeRevision;button.setAttribute('aria-label',v.available&&v.current?`Open Arenas, ${v.current.name}${v.trophies===null?'':`, ${v.trophies} trophies`}`:'Open Arenas');const target=plane.querySelector('#change-deck'),aria=target?.getAttribute('aria-label')||'';const name=label(options.deckName(),70)||label(target?.querySelector('.art-dynamic-deck')?.textContent,70)||label(aria.match(/Current deck: (.*), /)?.[1],70)||'Choose a starter';deck.textContent=name;deck.classList.toggle('ar-home-first-steps',name==='First Steps');
 const setTheme=t=>{if(destroyed||revision!==themeRevision)return false;if(plane.dataset.arenaTheme!==t){legacyWait=0;delete plane.dataset.arenaHeroReady;}plane.dataset.arenaTheme=t;delete plane.dataset.arenaThemePending;queueActor();return true;};
 if(v.theme!==GROTTO_THEME||plane.dataset.arenaTheme===GROTTO_THEME)return Promise.resolve(setTheme(v.theme));
 if(!plane.dataset.arenaTheme)plane.dataset.arenaTheme=POOL_THEME;plane.dataset.arenaThemePending=v.theme;
 return preloadArenaUI({route:false,unlock:false,theme:v.theme}).then(ok=>{if(ok)return setTheme(v.theme);if(revision===themeRevision&&!destroyed){delete plane.dataset.arenaThemePending;button.setAttribute('aria-label','Open Arenas; new theme artwork could not be loaded');}return false;});};
 observer=new MutationObserver(queueActor);observer.observe(plane,{attributes:true,attributeFilter:['style','class'],childList:true,subtree:true});const controller=Object.freeze({refresh,destroy(){destroyed=true;homeMounts.delete(plane);if(frame)doc.defaultView.cancelAnimationFrame(frame);observer.disconnect();button.removeEventListener('click',onClick);if(!painted){button.remove();deck.remove();}delete plane.dataset.arenaTheme;delete plane.dataset.arenaThemePending;delete plane.dataset.arenaHeroReady;}});homeMounts.set(plane,{controller,update:next=>{options=next;}});refresh();return controller;
}
