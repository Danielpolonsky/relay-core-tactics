/* Illustrated Arena progression interface. Pure view adapter: no trophy calculation, inventory grants,
   local storage, match-result settlement or ranked authority. Actual production caller supplies the view
   and revalidates actions against its owned persistent account/collection service. */
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const integer=n=>Number.isSafeInteger(n)&&n>=0?n:null;
const label=(s,max=100)=>typeof s==='string'&&s.trim()&&s.length<=max?s.trim():null;
const id=s=>typeof s==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,159}$/.test(s)?s:null;
import {themeArena,beaconMural} from '../ferry/progression.js';
const kinds=new Set(['pouch','crystals','chest']),statuses=new Set(['locked','claimable','claimed']);
const tabs=['battle','decks','factions','learn'];
const homeMounts=new WeakMap();
export const GROTTO_THEME='mushroom-grotto';
export const POOL_THEME='lily-pool';
export const SHED_THEME='tool-shed';
export const OAK_THEME='old-oak';
export const BEACON_THEME='beacon-sound';
// Only these older themes store separate WebP derivatives. Beacon is
// drawn from the same vector artwork as the practice and ranked board.
const THEME_IDS=[GROTTO_THEME,SHED_THEME,OAK_THEME];
export const ARENA_THEME_ASSETS=Object.freeze({
 [POOL_THEME]:Object.freeze({id:POOL_THEME}),
 [GROTTO_THEME]:Object.freeze({id:GROTTO_THEME,homeStatic:'home-grotto-static.webp',homeLive:'home-grotto-live.webp',canopy:'grotto-canopy.webp',unlock:'unlock-art.webp'}),
 [SHED_THEME]:Object.freeze({id:SHED_THEME}),
 [OAK_THEME]:Object.freeze({id:OAK_THEME}),
 [BEACON_THEME]:Object.freeze({id:BEACON_THEME})
});
let beaconArt;
function worldAsset(theme,kind=''){
 if(theme!==BEACON_THEME)return new URL('../arena-environments/'+theme+kind+'.webp',import.meta.url).href;
 // Static fallback for the older image-only route. Omit the off-frame
 // water texture so the image is self-contained, even in an offline save.
 return beaconArt??='data:image/svg+xml,'+encodeURIComponent(beaconMural().replace(/<image\b[^>]*\/>/g,'')).replaceAll("'",'%27');
}
const worldFiles=THEME_IDS.flatMap(t=>[t+'.webp',t+'-crest.webp',t+'-menu.webp',t+'-tiles.webp',t+'-board.webp',t+'-factions.webp',t+'-decks.webp']).concat('relay-wordmark.webp');
const knownTheme=(arenaId,fallback)=>ARENA_THEME_ASSETS[arenaId]?.id??ARENA_THEME_ASSETS[fallback]?.id??POOL_THEME;
const asset=n=>new URL('../progression-arena-assets/'+n,import.meta.url).href;
const paintedCache=new Map();
const routePaints=['route-art.webp','label-mushroom-grotto-next.webp','label-lily-pool-current.webp','route-progress-fill.webp','reward-pouch.webp','reward-crystals.webp','reward-chest.webp','arena-entry-plaque.webp','arena-trophy-cut.webp'];
const unlockPaints=['unlock-art.webp','label-mushroom-grotto-unlock.webp','label-new-cards.webp'];
const grottoPaints=['home-grotto-static.webp','home-grotto-live.webp','grotto-canopy.webp','label-first-steps-home.webp'];
export const ARENA_ASSET_FILES=Object.freeze([...routePaints,...unlockPaints,...grottoPaints].map(n=>'progression-arena-assets/'+n).concat(worldFiles.map(n=>'arena-environments/'+n)).sort());
function warmImage(name,folder='progression-arena-assets'){const key=folder+'/'+name;if(paintedCache.has(key))return paintedCache.get(key);if(typeof Image==='undefined')return Promise.resolve(false);const im=new Image();im.decoding='async';const load=new Promise(resolve=>{im.onload=()=>{if(im.decode)im.decode().then(()=>resolve(true),()=>resolve(false));else resolve(true);};im.onerror=()=>resolve(false);});im.src=new URL('../'+key,import.meta.url).href;paintedCache.set(key,load);load.then(ok=>{if(!ok)paintedCache.delete(key);});return load;}
// Call from hosted game's idle art preloader. Await before replacing the current visible modal, so a new illustrated screen
// is never a blank asset while the exact artwork downloads. Theme change itself also waits for decoded home assets.
export async function preloadArenaUI({route=true,unlock=true,theme=null}= {}){
 // All Ferry route and unlock art is rendered locally in the page.
 if(theme===BEACON_THEME||!theme&&globalThis.document?.body?.classList?.contains('ferry-ui'))return true;
 const list=[...(route?routePaints:[]),...(unlock?unlockPaints:[]),...(theme===GROTTO_THEME?grottoPaints:[])];const worlds=route||unlock?worldFiles.filter(n=>!n.endsWith('-tiles.webp')&&!n.endsWith('-menu.webp')&&!n.endsWith('-factions.webp')&&!n.endsWith('-decks.webp')):THEME_IDS.includes(theme)?[theme+'.webp',theme+'-menu.webp',theme+'-factions.webp',theme+'-decks.webp',theme+'-tiles.webp',theme+'-board.webp','relay-wordmark.webp']:[];return (await Promise.all([...list.map(n=>warmImage(n)),...worlds.map(n=>warmImage(n,'arena-environments'))])).every(Boolean);}

function arena(a){const k=id(a?.id),n=label(a?.name);if(!k||!n)return null;return {id:k,name:n,threshold:integer(a.threshold),cap:integer(a.cap),theme:knownTheme(k,a.theme)};}
export function readArenaView(raw){
 const unavailable={available:false,current:null,next:null,trophies:null,milestones:[],pendingUnlock:null,theme:POOL_THEME,reason:label(raw?.reason,180)||'Arena trophy progression is not available yet.',canPractice:raw?.canPractice===true};
 if(raw?.available!==true)return unavailable;
 const current=arena(raw.current);if(!current)return unavailable;
 const next=arena(raw.next),trophies=integer(raw.trophies),milestones=[],seen=new Set(),slots=new Set();
 for(const m of Array.isArray(raw.milestones)?raw.milestones:[]){const k=id(m?.id),slot=integer(m?.slot),title=label(m?.name);if(!k||!title||slot===null||slot>2||!kinds.has(m.kind)||!statuses.has(m.status)||seen.has(k)||slots.has(slot))continue;seen.add(k);slots.add(slot);milestones.push({id:k,slot,name:title,kind:m.kind,status:m.status,threshold:integer(m.threshold)});}
 // A receipt must be explicitly marked enterable; an arbitrary trophy count never unlocks anything.
 const unlock=raw.pendingUnlock;const token=id(unlock?.id),unlockedArena=arena(unlock?.arena);let pendingUnlock=null;
 if(token&&unlockedArena&&unlock.eligible===true&&[...THEME_IDS,BEACON_THEME].includes(unlockedArena.id)){const cards=[];for(const k of Array.isArray(unlock.cards)?unlock.cards:[]){const i=id(k);if(i&&!cards.includes(i))cards.push(i);}pendingUnlock={id:token,arena:unlockedArena,cards};}
 // Only the persistent authority's current arena chooses the visual theme. Future arena visual assets can be added to registry.
 const theme=knownTheme(current.id,current.theme);
 return {available:true,current,next,trophies,highTrophies:integer(raw.highTrophies),milestones,pendingUnlock,theme,reason:null,canPractice:raw.canPractice===true};
}
export function arenaThemeFor(raw){return readArenaView(raw).theme;}
// Visual-only view state; never changes ranked account, battle state, or authority.
export function applyArenaAmbientTheme(doc,raw){
 if(!doc?.documentElement||!doc.body)return POOL_THEME;const theme=arenaThemeFor(raw);
 doc.documentElement.dataset.relayArena=theme;doc.body.dataset.relayArena=theme;return theme;
}
function paintedLabel(name,cls,exactName,filename){const exact=name===exactName;return `<span class="ar-label ${cls}${exact?' ar-exact-label':''}" ${exact?`style="--ar-label-art:url('${asset(filename)}')"`:''}><span${exact?' class="ar-sr"':''}>${escape(name??'—')}</span></span>`;}
const box=(x,y,w,h)=>`--ar-x:${x/454*100}%;--ar-y:${(y-27)/887*100}%;--ar-w:${w/454*100}%;--ar-h:${h/887*100}%`;
const slotBoxes=[{outer:[133,507,88,91],inner:[151,519,57,62]},{outer:[205,410,88,91],inner:[220,423,60,61]},{outer:[255,311,94,93],inner:[272,326,60,56]}];
const icon=(m)=>asset('reward-'+m.kind+'.webp');
function dock(){return `<nav class="ar-dock" aria-label="Main navigation">${tabs.map(t=>`<button type="button" data-arena-nav="${t}" ${t==='battle'?'aria-current="page"':''} aria-label="${t[0].toUpperCase()+t.slice(1)}"><span class="ar-sr">${t}</span></button>`).join('')}</nav>`;}
const threshold=m=>m.threshold===null?'':`, ${m.threshold} trophies`;
function renderMilestone(m,slot){const {outer,inner}=slotBoxes[slot];if(!m)return `<div class="ar-abs ar-empty-milestone" style="${box(...inner)}" aria-label="No reward configured">—</div>`;
 const text=`${m.name}, ${m.status}${threshold(m)}`;
 return `<button class="ar-abs ar-node ar-node-${m.status}" style="${box(...outer)}" type="button" data-arena-milestone="${escape(m.id)}" aria-label="${escape(text)}"><span class="ar-sr">${escape(text)}</span></button><img class="ar-abs ar-node-icon" alt="" aria-hidden="true" style="${box(...inner)}" src="${icon(m)}">${m.threshold!==null?`<span class="ar-abs ar-node-threshold" style="${box(outer[0]-2,outer[1]+outer[3]-14,outer[2]+4,19)}" aria-hidden="true">${m.threshold.toLocaleString('en-US')}</span><span class="ar-abs ar-node-caption" style="${box(outer[0]-17,outer[1]+outer[3]+3,outer[2]+34,17)}" aria-hidden="true">${escape(m.name)}</span>`:''}${m.status==='claimed'?`<span class="ar-abs ar-node-tick" style="${box(outer[0]+outer[2]-24,outer[1]+outer[3]-25,20,20)}" aria-hidden="true">✓</span>`:''}`;
}
const fmt=n=>n===null?'Not available':n.toLocaleString('en-US');
const requiresPriorClaims=v=>!!v.pendingUnlock&&v.milestones.some(m=>m.status!=='claimed');
const earnedNotice=v=>requiresPriorClaims(v)?`<p class="ar-abs ar-earned-note" style="${box(36,835,382,56)}">Arena earned — claim your milestone rewards to enter.</p>`:'';
const statusText=m=>m.status==='claimable'?'Ready to claim':m.status==='claimed'?'Claimed':'Locked';
const worldName=(v)=>v.current?.name||'Arenas';
const worldMilestone=m=>`<button class="ar-world-node ar-world-node-${m.status}" type="button" data-arena-milestone="${escape(m.id)}" aria-label="${escape(m.name)}, ${escape(statusText(m))}${threshold(m)}"><img src="${icon(m)}" alt=""><span class="ar-world-node-copy"><strong>${escape(m.name)}</strong><small>${m.threshold===null?'Threshold not available':fmt(m.threshold)+' trophies'}</small></span><span class="ar-world-node-state">${escape(statusText(m))}</span></button>`;
function renderWorldRoute(v,dockHTML){
 const final=!!v.current&&!v.next,p=v.trophies,n=v.next?.threshold??null,progress=final?1:p!==null&&n!==null&&n>0?Math.min(1,Math.max(0,p/n)):0;
 const next=v.next??v.current,theme=v.theme,preview=knownTheme(next?.id,next?.theme);
 return `<section class="ar-shell ar-route-shell ar-world-shell" data-arena-world="${theme}" aria-label="Arenas"><div class="ar-plate ar-world-plate" style="--ar-world:url('${worldAsset(theme)}')">
 <header class="ar-abs ar-world-header" style="${box(22,36,410,80)}"><button type="button" class="ar-world-back" data-arena-back aria-label="Back to Battle">‹</button><h1>Arenas</h1></header>
 <section class="ar-abs ar-world-next" style="${box(30,128,394,163)}"><img src="${worldAsset(preview,'-crest')}" alt=""><div><small>${final?'Highest arena reached':'Next arena'}</small><h2>${escape(next?.name??'Arena progression')}</h2><strong>${final?'Level cap '+fmt(v.current?.cap??null):n===null?'Threshold unavailable':fmt(n)+' trophies'}</strong></div></section>
 <section class="ar-abs ar-world-path" aria-label="Arena milestone rewards" style="${box(38,312,378,337)}">${v.milestones.length?v.milestones.map(worldMilestone).join(''):'<p>No milestone rewards listed.</p>'}</section>
 <div class="ar-abs ar-world-current" style="${box(64,672,326,66)}"><span>${escape(worldName(v))}</span></div>
 <div class="ar-abs ar-world-progress" style="${box(42,748,370,83)}"><div><img src="${asset('arena-trophy-cut.webp')}" alt=""><strong>${p===null?'Trophies unavailable':final?fmt(p)+' trophies':fmt(p)+(n!==null?' / '+fmt(n):'')}</strong></div><div class="ar-world-progress-track" role="progressbar" aria-label="${final?'Highest arena reached':'Trophies toward next arena'}" ${final?'aria-valuetext="Highest arena reached"':p!==null&&n!==null&&n>0?`aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${Math.min(p,n)}"`:'aria-valuetext="No verified trophy progress"'}><span style="width:${progress*100}%"></span></div></div>
 ${earnedNotice(v)}<div data-arena-status class="ar-status" role="status"></div></div>${dockHTML??dock()}</section>`;
}
export function renderArenaRoute(raw,{dockHTML=null}={}){
 const v=readArenaView(raw);if(v.available&&v.theme!==POOL_THEME)return renderWorldRoute(v,dockHTML);const current=v.current?.name??'Arena progress',next=v.next?.name??'Not configured',n=v.next?.threshold??null,p=v.trophies,progress=p!==null&&n!==null&&n>0?Math.min(1,Math.max(0,p/n)):0;
 const count=p===null?'—':n===null?String(p):`${p} / ${n}`;
 return `<section class="ar-shell ar-route-shell" aria-label="Arenas"><div class="ar-plate ar-route-art"><h1 class="ar-sr">Arenas</h1><button type="button" class="ar-abs ar-back" style="${box(12,30,71,71)}" data-arena-back aria-label="Back to Battle"><span class="ar-sr">Back to Battle</span></button>
 <div class="ar-abs ar-next-label" style="${box(132,204,132,53)}">${paintedLabel(next,'ar-next-name','Mushroom Grotto','label-mushroom-grotto-next.webp')}</div><span class="ar-abs ar-next-goal" style="${box(180,264,62,30)}" aria-label="${n===null?'Next arena threshold unavailable':n+' trophies'}">${n===null?'—':n}</span>
 ${[0,1,2].map(slot=>renderMilestone(v.milestones.find(m=>m.slot===slot),slot)).join('')}
 <div class="ar-abs ar-current-title" style="${box(119,701,201,45)}">${paintedLabel(current,'ar-current-name','Lily Pool','label-lily-pool-current.webp')}</div>
 <span class="ar-abs ar-trophy-total" style="${box(166,771,158,30)}">${escape(count)}</span><div class="ar-abs ar-progress-track" style="${box(107,808,224,16)}" role="progressbar" aria-label="Trophies toward next arena" ${p!==null&&n!==null&&n>0?`aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${Math.min(p,n)}"`:'aria-valuetext="No verified trophy progress"'}><span class="ar-progress-fill" style="width:${progress*100}%"></span></div>
 ${v.available?'':`<aside class="ar-abs ar-unavailable-note" style="${box(24,625,406,56)}" role="status">${escape(v.reason)}</aside>`}
 ${!v.available&&v.canPractice?`<button class="ar-abs ar-practice" type="button" data-arena-practice style="${box(96,847,262,45)}">Arena practice</button>`:''}
 ${earnedNotice(v)}<div data-arena-status class="ar-status" role="status"></div></div>${dockHTML??dock()}</section>`;
}
function safeFace(url){if(typeof url!=='string'||!url)return null;try{const u=new URL(url,document.baseURI);if(!['http:','https:','file:'].includes(u.protocol)||u.origin!==new URL(document.baseURI).origin||!/(?:\/foliage-atmosphere\/[^/]+\.svg|\/foliage\/[^/]+\.webp|\/lagoon\/[^/]+\.webp|\/progression-arena-assets\/[^/]+\.webp)$/.test(u.pathname))return null;return u.href;}catch{return null;}}
const unlockSlots=[[55,667,94,83],[178,667,94,83],[304,667,94,83]];
function safePortrait(p){const src=safeFace(p?.src);return src&&/\/lagoon\/(?:circuit|bloom|bramble|frost)\.webp$/.test(new URL(src).pathname)&&[0,100,200,300].includes(p.x)&&[0,100,200,300].includes(p.y)?{src,x:p.x,y:p.y}:null}
function cardPreview(card){if(!card)return '';return `<span class="ar-preview-picture">${card.portrait?`<svg class="ar-crew-thumb" viewBox="${card.portrait.x} ${card.portrait.y} 100 100" aria-hidden="true" preserveAspectRatio="xMidYMid meet"><image width="400" height="400" href="${escape(card.portrait.src)}"/></svg>`:card.face?`<img src="${escape(card.face)}" alt="">`:'<span class="ar-preview-unavailable">Art unavailable</span>'}</span><span class="ar-card-name">${escape(card.name)}</span>`;}
function unlockCards(cards,index){return unlockSlots.map((b,i)=>{const card=cards[index*3+i];return card?`<div class="ar-abs ar-unlock-card${card.kind==='crew'?' ar-unlock-crew':''}" style="${box(...b)}" aria-label="${escape(card.name)}, available to earn">${cardPreview(card)}</div>`:'';}).join('')}
function pager(index,numPages){return numPages>1?`<button type="button" class="ar-abs ar-card-prev" style="${box(22,609,42,38)}" data-arena-card-page="${index-1}" ${index===0?'disabled':''} aria-label="Previous available cards">‹</button><button type="button" class="ar-abs ar-card-next" style="${box(390,609,42,38)}" data-arena-card-page="${index+1}" ${index===numPages-1?'disabled':''} aria-label="Next available cards">›</button><span class="ar-abs ar-card-pagecount" style="${box(175,649,104,16)}">Page ${index+1} of ${numPages}</span>`:''}
function renderWorldUnlock(u,cards,index,numPages,dockHTML){
 const theme=knownTheme(u.arena.id,u.arena.theme),cap=u.arena.cap;
 return `<section class="ar-shell ar-unlock-shell ar-world-shell" data-arena-world="${theme}" aria-label="Arena unlocked"><div class="ar-plate ar-world-plate ar-world-unlock" style="--ar-world:url('${worldAsset(theme)}')">
 <header class="ar-abs ar-world-unlock-header" style="${box(43,39,368,80)}"><h1>Arena unlocked</h1></header>
 <img class="ar-abs ar-world-unlock-crest" style="${box(90,320,274,210)}" src="${worldAsset(theme,'-crest')}" alt="">
 <div class="ar-abs ar-world-unlock-title" style="${box(48,534,358,60)}">${escape(u.arena.name)}</div>
 <div class="ar-abs ar-world-unlock-paper" style="${box(16,603,422,299)}"></div>
 <div class="ar-abs ar-new-heading" style="${box(77,609,300,39)}">${cards.length?'New cards available to earn':'A new chapter of mastery'}</div>
 ${cards.length?unlockCards(cards,index)+pager(index,numPages):`<div class="ar-abs ar-world-no-new-cards" style="${box(48,653,358,105)}"><img src="${worldAsset(theme,'-crest')}" alt=""><span>${theme===BEACON_THEME?'Three new milestones.<br>Earn wildcards and a faction chest.':'Level cap '+fmt(cap)+' unlocked.<br>Keep earning cards and milestone rewards.'}</span></div>`}
 <div class="ar-abs ar-world-cap" style="${box(111,773,232,41)}">Level cap ${fmt(cap)}</div><button type="button" class="ar-abs ar-world-enter" style="${box(59,828,336,64)}" data-arena-enter="${escape(u.id)}">Enter arena</button><div class="ar-status" data-arena-status role="status"></div></div>${dockHTML??dock()}</section>`;
}
export function renderArenaUnlock(raw,{dockHTML=null,resolveCard=()=>null,page=0}={}){
 const v=readArenaView(raw),u=v.pendingUnlock;if(!u)return renderArenaRoute(raw,{dockHTML});
 const cards=u.cards.map(k=>{const item=resolveCard(k);return item&&id(item.id)===k&&label(item.name)?{id:k,name:label(item.name),face:safeFace(item.face),portrait:item.kind==='crew'?safePortrait(item.portrait):null,kind:item.kind==='crew'?'crew':'card'}:null;}).filter(Boolean);
 const numPages=Math.max(1,Math.ceil(cards.length/3));const index=Math.max(0,Math.min(numPages-1,integer(page)??0)),cap=u.arena.cap;if(u.arena.id!==GROTTO_THEME)return renderWorldUnlock(u,cards,index,numPages,dockHTML);
 return `<section class="ar-shell ar-unlock-shell" aria-label="Arena unlocked"><div class="ar-plate ar-unlock-art"><h1 class="ar-sr">Arena unlocked</h1><div class="ar-abs ar-unlock-title" style="${box(62,539,334,46)}">${paintedLabel(u.arena.name,'ar-unlock-name','Mushroom Grotto','label-mushroom-grotto-unlock.webp')}</div>
 <div class="ar-abs ar-new-heading" style="${box(74,611,306,43)}">${cards.length?'New cards available to earn':'A new chapter of mastery'}</div>
 ${cards.length?unlockCards(cards,index)+pager(index,numPages):`<div class="ar-abs ar-world-no-new-cards" style="${box(48,653,358,105)}"><img src="${worldAsset(GROTTO_THEME,'-crest')}" alt=""><span>Level cap ${fmt(cap)} unlocked.<br>Keep earning cards and milestone rewards.</span></div>`}
 <div class="ar-abs ar-cap" style="${box(169,775,164,34)}">Level cap ${cap===null?'—':cap}</div><button type="button" class="ar-abs ar-enter" style="${box(50,827,356,78)}" data-arena-enter="${escape(u.id)}"><span class="ar-sr">Enter arena: ${escape(u.arena.name)}</span></button><div class="ar-status" data-arena-status role="status"></div></div>${dockHTML??dock()}</section>`;
}
export function mountArenaRoute(host,{getArenaView,onBack=()=>{},onNavigate=()=>{},onMilestone=()=>{},onEnterArena=()=>false,onPractice=()=>{},resolveCard=()=>null,dockHTML=null}={}){
 if(!host||typeof getArenaView!=='function')throw new TypeError('Arena view requires an authority reader and a host');let cardPage=0,busy=false,destroyed=false,openedMilestone=null;
 const raw=()=>getArenaView()||null;
 function isolateReward(open){
  const page=host.querySelector('.fp-page');
  if(!page)return;
  const sheet=page.querySelector('.ar-milestone-sheet');
  sheet?.setAttribute('aria-modal','true');
  for(const sibling of page.querySelectorAll('.ar-plate > :not(.ar-milestone-sheet),.fp-dock'))sibling.inert=open;
 }
 const showMilestone=(m)=>{openedMilestone=m.id;host.querySelector('.ar-milestone-sheet')?.remove();const plate=host.querySelector('.ar-plate');if(!plate)return;
 const descriptions={pouch:'Earn a pouch of card rewards.',crystals:'Earn faction wildcards for your collection.',chest:'Earn an arena faction chest.'};
 plate.insertAdjacentHTML('beforeend',`<section class="ar-milestone-sheet" role="dialog" aria-label="${escape(m.name)}"><button type="button" class="ar-milestone-close" data-arena-milestone-close aria-label="Close reward details">×</button>${plate.closest?.('.fp-page')?'':'<img src="'+icon(m)+'" alt="">'}<h2>${escape(m.name)}</h2><p>${escape(descriptions[m.kind])}</p><strong>${m.threshold===null?'Threshold unavailable':fmt(m.threshold)+' trophies'}</strong><p class="ar-milestone-detail-state">${escape(statusText(m))}</p>${m.status==='claimable'?`<button type="button" class="ar-milestone-claim" data-arena-milestone-claim="${escape(m.id)}">Claim reward</button>`:m.status==='claimed'?'<p>Reward already collected.</p>':'<p>Reach this trophy milestone to claim.</p>'}<div data-arena-detail-status role="status"></div></section>`);isolateReward(true);plate.querySelector('[data-arena-milestone-close]')?.focus({preventScroll:true});};
 const refresh=()=>{
  if(destroyed)return;
  const view=raw(),v=readArenaView(view),unlocking=!!v.pendingUnlock&&!requiresPriorClaims(v);
  if(host.closest?.('.ferry-ui')){
   host.innerHTML=`<section class="ar-shell${unlocking?' ar-unlock-shell':''}" aria-label="${unlocking?'Arena unlocked':'Arena progression'}"><div class="ar-plate"></div>${dockHTML??dock()}</section>`;
  }else host.innerHTML=unlocking?renderArenaUnlock(view,{dockHTML,resolveCard,page:cardPage}):renderArenaRoute(view,{dockHTML});
  themeArena(host,v,unlocking,cardPage);
  const m=v.milestones.find(x=>x.id===openedMilestone);
  if(m&&!unlocking)showMilestone(m);
 };
 const status=text=>{const el=host.querySelector('[data-arena-status]');if(el)el.textContent=label(text,180)||'';};
 const handle=async e=>{if(destroyed||busy)return;const b=e.target.closest('button');if(!b||!host.contains(b)||b.disabled)return;const v=readArenaView(raw());
 if(b.hasAttribute('data-arena-back')){e.preventDefault();onBack();return;}
 const nav=b.dataset.arenaNav??b.dataset.homeTab;if(tabs.includes(nav)){e.preventDefault();onNavigate(nav);return;}
 if(b.hasAttribute('data-arena-practice')&&v.canPractice){e.preventDefault();onPractice();return;}
 if(b.dataset.arenaCardPage!==undefined){cardPage=Number(b.dataset.arenaCardPage)||0;refresh();return;}
 if(b.hasAttribute('data-arena-milestone-close')){e.preventDefault();const prev=openedMilestone;openedMilestone=null;isolateReward(false);host.querySelector('.ar-milestone-sheet')?.remove();[...host.querySelectorAll('[data-arena-milestone]')].find(x=>x.dataset.arenaMilestone===prev)?.focus({preventScroll:true});return;}
 if(b.dataset.arenaMilestone){const m=v.milestones.find(x=>x.id===b.dataset.arenaMilestone);if(!m)return;e.preventDefault();showMilestone(m);return;}
 if(b.dataset.arenaMilestoneClaim){const m=v.milestones.find(x=>x.id===b.dataset.arenaMilestoneClaim);if(!m||m.status!=='claimable')return;e.preventDefault();busy=true;b.disabled=true;try{await onMilestone(m.id);refresh();}catch(err){const msg=host.querySelector('[data-arena-detail-status]');if(msg)msg.textContent=label(err?.message,180)||'Unable to claim reward.';b.disabled=false;}finally{busy=false;}return;}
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
 const setTheme=t=>{if(destroyed||revision!==themeRevision)return false;if(plane.dataset.arenaTheme!==t){legacyWait=0;delete plane.dataset.arenaHeroReady;}plane.dataset.arenaTheme=t;const image=plane.querySelector('.home-menu-paint');if(image){const src=t===POOL_THEME?'home-menu-assets/panel.webp':worldAsset(t,'-menu');if(image.getAttribute('src')!==src)image.setAttribute('src',src);}delete plane.dataset.arenaThemePending;queueActor();return true;};
 if(v.theme===POOL_THEME||plane.dataset.arenaTheme===v.theme)return Promise.resolve(setTheme(v.theme));
 if(!plane.dataset.arenaTheme)plane.dataset.arenaTheme=POOL_THEME;plane.dataset.arenaThemePending=v.theme;
 return preloadArenaUI({route:false,unlock:false,theme:v.theme}).then(ok=>{if(ok)return setTheme(v.theme);if(revision===themeRevision&&!destroyed){delete plane.dataset.arenaThemePending;button.setAttribute('aria-label','Open Arenas; new theme artwork could not be loaded');}return false;});};
 observer=new MutationObserver(queueActor);observer.observe(plane,{attributes:true,attributeFilter:['style','class'],childList:true,subtree:true});const controller=Object.freeze({refresh,destroy(){destroyed=true;homeMounts.delete(plane);if(frame)doc.defaultView.cancelAnimationFrame(frame);observer.disconnect();button.removeEventListener('click',onClick);if(!painted){button.remove();deck.remove();}delete plane.dataset.arenaTheme;delete plane.dataset.arenaThemePending;delete plane.dataset.arenaHeroReady;}});homeMounts.set(plane,{controller,update:next=>{options=next;}});refresh();return controller;
}
