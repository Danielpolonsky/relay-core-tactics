// Relay illustrated chest interface. Presentation only: all entitlement, copies,
// XP, and idempotent mutations are supplied by the trusted collection adapter.
// The approved painting is sliced into scenery/buttons, never baked reward data.
import {robot,inkIcon} from './art.js';
import {RARITY_META} from './rarity.js';
import {themeChest} from './ferry/progression.js';
import {REWARD_SOURCES} from './progression/economy.js';
const rootURL=new URL('./',import.meta.url),artURL=new URL('./garden/chests/',import.meta.url);
const F=Object.freeze({
 robots:{type:'circuit',label:'Circuit',icon:'charge',color:'#147d7d'},
 aliens:{type:'bloom',label:'Bloom',icon:'spore',color:'#8650af'},
 squirrels:{type:'bramblefolk',label:'Bramblefolk',icon:'acorn',color:'#a56224'},
 frost:{type:'rimebound',label:'Rimebound',icon:'chill',color:'#317da8'}
});
const types=Object.fromEntries(Object.entries(F).map(([id,v])=>[v.type,id]));
const html=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nat=n=>Number.isSafeInteger(n)&&n>=0;
// The illustrated display font has unusually narrow space metrics. Keep actual
// word boundaries, including assistive text, and lay words out separately.
const words=value=>'<span class="ch-wordline">'+String(value??'').trim().split(/\s+/).filter(Boolean).map(w=>'<span>'+html(w)+'</span>').join(' ')+'</span>';
const dated=value=>nat(value)&&value<=8640000000000000?new Intl.DateTimeFormat(undefined,{month:'short',day:'numeric',year:'numeric'}).format(new Date(value)):null;
export const chestSource=c=>c?.sourceKind==='arena-milestone'?'Arena milestone':REWARD_SOURCES[c?.sourceKind]?REWARD_SOURCES[c.sourceKind]:c?.sourceMatchId?'Battle reward':null;
const chestDate=c=>dated(c?.status==='opened'?c.openedAt:c?.earnedAt);
// Raised gold symbols echo the existing faction crests (lightning, mushroom,
// acorn, snowflake). Opaque seal hides the inaccurate conceptual art underneath.
const sealShapes={
 robots:'<path d="M18 3 4 19h11l-3 14 17-20H17Z" fill="#ffdd71" stroke="#74401e" stroke-width="1.7"/><path d="m16 7-8 10h7" fill="none" stroke="#fff8d5" stroke-width="2" stroke-linecap="round"/>',
 aliens:'<path d="M5 18C5 7 11 4 18 4s13 3 13 14c-2 3-24 3-26 0Z" fill="#ffe08a" stroke="#693d31" stroke-width="1.7"/><path d="M14 20v8c-2 5 10 5 8 0v-8" fill="#f4c778" stroke="#693d31" stroke-width="1.7"/><ellipse cx="13" cy="10" rx="3.4" ry="2.4" fill="#fff9dc"/><ellipse cx="23" cy="13" rx="2.6" ry="2" fill="#fff9dc"/>',
 squirrels:'<path d="M8 15h20v3c0 8-5 12-10 15-6-3-10-7-10-15Z" fill="#e9af55" stroke="#633719" stroke-width="1.7"/><path d="M5 15C5 7 12 5 18 5s13 2 13 10c-5 3-21 3-26 0Z" fill="#ffdc83" stroke="#633719" stroke-width="1.7"/><path d="M18 6V2m-7 9 3 4m4-6 3 5m4-3 3 3M12 20c1 4 2 6 5 8" fill="none" stroke="#fff3bf" stroke-width="1.8" stroke-linecap="round"/>',
 frost:'<g fill="none" stroke="#183d6c" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M18 3v30M5 10l26 16M5 26l26-16M12 7l6 5 6-5M12 29l6-5 6 5M5 16l7-1-1-7M31 20l-7 1 1 7M5 20l7 1-1 7M31 16l-7-1 1-7"/></g><path d="M18 3v30M5 10l26 16M5 26l26-16M12 7l6 5 6-5M12 29l6-5 6 5M5 16l7-1-1-7M31 20l-7 1 1 7M5 20l7 1-1 7M31 16l-7-1 1-7" fill="none" stroke="#dbf8ff" stroke-width="3.1" stroke-linecap="round" stroke-linejoin="round"/>'
};
const plain=o=>!!o&&typeof o==='object'&&!Array.isArray(o);
const knownId=id=>typeof id==='string'&&/^[a-z0-9][a-z0-9_:.\-]{0,119}$/i.test(id)&&!['constructor','prototype','__proto__','toString','valueOf','hasOwnProperty','isPrototypeOf','propertyIsEnumerable','toLocaleString'].includes(id);
const src=(file)=>new URL(file+'.webp',artURL).href;
const image=(file,cls='',alt='')=>'<img class="'+cls+'" src="'+html(src(file))+'" alt="'+html(alt)+'" draggable="false">';
const screenNames={gallery:'Chests',victory:'Victory',reveal:'Card copies',recap:'Rewards',loading:'Chests'};
const TABS=[['battle','Battle'],['decks','Decks'],['factions','Factions']];
export const CHEST_ART_FILES=Object.freeze([
 'closed-bloom','closed-bramblefolk','closed-circuit','closed-circuit-hero','closed-rimebound',
 'open-bloom','open-bramblefolk','open-circuit','open-rimebound','open-button',
 'ready-wood','gallery-circuit','gallery-empty','victory-circuit','victory-alternate',
 'reveal-circuit','reveal-alternate','recap','copy-pill','recap-pill','row-divider','medal-mechanarch','medal-blank'
].map(x=>'garden/chests/'+x+'.webp'));
export function chestType(chest){const type=chest?.type;if(Object.hasOwn(types,type))return type;const fac=chest?.faction;return Object.hasOwn(F,fac)?F[fac].type:null;}
const chestFaction=c=>Object.hasOwn(F,c?.faction)?c.faction:types[chestType(c)]||null;
export function normalizeChestInventory(result){
 if(!plain(result)||!Array.isArray(result.chests))throw Error('Could not load the chest inventory.');
 const seen=new Set(),chests=[];
 for(const c of result.chests){
  if(!plain(c)||!knownId(c.id)||seen.has(c.id)||!['unopened','opened'].includes(c.status)||!chestType(c)||!chestFaction(c))throw Error('The chest inventory contains an invalid entry. Please refresh.');
  seen.add(c.id);chests.push(c);
 }
 return {revision:nat(result.revision)?result.revision:null,chests};
}
export function receiptFor(chest,result){
 const receipt=result?.receipt??result?.chest?.reveal??chest?.reveal??null;
 if(!plain(receipt)||(receipt.chestId!=null&&chest?.id!==receipt.chestId)||!Array.isArray(receipt.cards)||!receipt.cards.every(c=>plain(c)&&knownId(c.id)&&Number.isSafeInteger(c.count)&&c.count>0))return null;
 const xp=receipt.generalXP;
 // Do not invent XP, nor credit it here. The optional settlement receipt is a
 // description of XP actually granted; alreadyAwarded is supplied by engine.
 if(xp!=null&&(!plain(xp)||!nat(xp.xpGranted)||(xp.generalId!=null&&!knownId(xp.generalId))))return null;
 return receipt;
}
export function rewardDetails(c){
 const parts=[];
 if(c.recruited===true||c.newCard===true)parts.push('New card unlocked');
 const bar=c.discovery;if(bar&&c.recruited!==true&&nat(bar.after)&&nat(bar.required))parts.push(bar.after+' / '+bar.required+' to unlock');
 if(Array.isArray(c.actions)&&c.actions.length)parts.push(c.actions.length===1?'Its action card joined too':'Its '+c.actions.length+' action cards joined too');
 if(nat(c.copiesAdded)&&c.copiesAdded!==c.count&&(c.copiesAdded||!bar))parts.push(c.copiesAdded+(c.recruited===true||c.newCard===true?' extra upgrade ':' upgrade ')+(c.copiesAdded===1?'copy':'copies'));
 if(nat(c.wildcardsAdded)&&c.wildcardsAdded>0)parts.push('+'+c.wildcardsAdded+' faction wildcards');
 return parts.join(' · ');
}
// An undiscovered card shows how close it now is. A finished bar says so.
export function discoveryBar(c){
 const d=c?.discovery;if(!d||!nat(d.after)||!nat(d.required)||!d.required)return '';
 return '<span class="ch-found" data-new="'+(c.recruited===true)+'">'+(c.recruited===true?'<b>Unlocked!</b>':'<i style="--found:'+Math.min(100,100*d.after/d.required)+'%"></i><b>'+d.after+' / '+d.required+'</b>')+'</span>';
}
export const rewardCopyText=c=>'+'+c.count+' '+(c.count===1?'copy':'copies');
function installCSS(doc){
 if(doc.querySelector('link[data-relay-chest-css]'))return;
 const link=doc.createElement('link');link.rel='stylesheet';link.href=new URL('chest-ui.css',rootURL).href;link.dataset.relayChestCss='1';doc.head.append(link);
}
function titleFor(c){return typeof c?.name==='string'&&c.name.trim()?c.name:F[chestFaction(c)]?.label?F[chestFaction(c)].label+' Chest':'Chest';}
function officialSeal(fac,cls=''){
 const d=F[fac];if(!d)return '';
 return '<span class="ch-faction-seal '+cls+'" data-faction="'+html(fac)+'" style="--seal-color:'+d.color+'" role="img" aria-label="'+html(d.label)+'"><svg class="ch-seal-symbol" viewBox="0 0 36 36" aria-hidden="true">'+sealShapes[fac]+'</svg></span>';
}
function action(name,label,cls='',disabled=false,extra=''){
 return '<button type="button" data-ch-action="'+name+'" aria-label="'+html(label)+'" class="ch-button '+cls+'" '+(disabled?'disabled aria-disabled="true" ':'')+extra+'><span class="'+(cls.includes('ch-visible-label')?'':'ch-sr')+'">'+html(label)+'</span></button>';
}
function currentCard(api,c){
 const r=api.catalog?.byId?.[c.id],d=api.content?.cards?.find(v=>v.id===c.id),crew=api.content?.characters?.find(v=>v.id===c.id);
 return {r,d,crew,name:r?.name||d?.name||crew?.name||(typeof c.name==='string'&&c.name)||c.id,faction:r?.faction||d?.faction||crew?.faction||c.faction,rarity:r?.rarity||c.rarity,kind:r?.kind||c.kind};
}
function defaultFace(api,c,mini=false){
 const {r,d,crew,name,faction,rarity,kind}=currentCard(api,c),safe=knownId(c.id);
 if(d&&safe){
  // Every published card uses its actual painted face, including its real
  // faction tint, energy, title and rarity. The mini view crops the art only
  // because the real name/count are separate in the recap row.
  return '<img class="ch-actual-face" src="'+html(new URL('foliage-atmosphere/'+encodeURIComponent(c.id)+'.svg',rootURL).href)+'" alt="'+html(name)+'" draggable="false">';
 }
 if(safe&&(crew||kind==='crew')){
  const tier=RARITY_META[rarity]||RARITY_META.common,fac=F[faction];
  const marks={common:'<circle cx="8" cy="8" r="5"/>',uncommon:'<path d="M8 2 13 4v4c0 3-3 5-5 6-2-1-5-3-5-6V4Z"/>',rare:'<path d="M8 2 14 8 8 14 2 8Z"/>',epic:'<path d="M5 2h6l3 6-3 6H5L2 8Z"/>',legendary:'<path d="M2 4l4 3 2-5 2 5 4-3-1 9H3Z"/>'};
  const deploy=crew?.deploymentCost;
  return '<div class="ch-crew-face" data-realm="'+html(fac?faction:'robots')+'" style="--crew-rarity:'+html(tier.color)+';--crew-faction:'+html(fac?.color||'#8e9860')+';--crew-ink:'+html(tier.ink)+'" aria-label="'+html(name)+'">'+(nat(deploy)?'<span class="ch-crew-price" aria-label="'+deploy+' energy">'+inkIcon('energy',14)+deploy+'</span>':'')+'<div class="ch-unit-figure">'+robot(c.id,'S',120)+'</div><span class="ch-crew-seal" aria-label="'+html(tier.label)+'"><svg viewBox="0 0 16 16" aria-hidden="true">'+(marks[tier.id]||marks.common)+'</svg></span><strong>'+html(name)+'</strong></div>';
 }
 // No invented or arbitrary artwork for a receipt not in the actual catalog.
 return '<div class="ch-missing-face" role="img" aria-label="'+html(name)+'">'+inkIcon('card',42)+'<span>'+html(name)+'</span></div>';
}
function actualFace(api,c,faceHTML,mini){if(typeof faceHTML==='function'){const actual=faceHTML(c.id,c,{mini});if(typeof actual==='string'&&actual.trim())return actual;}return defaultFace(api,c,mini);}
function general(api,id,generalHTML){
 if(!knownId(id))return {name:'',content:''};
 const g=api.content?.generals?.find(x=>x.id===id),r=api.catalog?.byId?.[id];
 if(!g&&!r)return {name:'',content:''};
 const value=typeof generalHTML==='function'?generalHTML(id):'';
 return {name:g?.name||r?.name||'',content:typeof value==='string'&&value?value:robot(id,'S',156)};
}
export function mountChestUI(host,api,{initialView='gallery',chestId=null,onBack=()=>{},onLater,onDone=()=>{},onNavigate=()=>{},onChanged=()=>{},faceHTML,generalHTML,battleContext=null,openNow=false,hub=null,onHub=()=>{},motion=true,sound=()=>{}}={}){
 if(!host||!api||typeof api.getChests!=='function'||typeof api.openChest!=='function')throw Error('Chest inventory adapter unavailable.');
 const doc=host.ownerDocument;installCSS(doc);const root=doc.createElement('section');
 root.className='relay-chest-ui';root.tabIndex=-1;root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.dataset.motion=motion===false?'reduced':'full';host.classList.add('relay-chest-host');host.replaceChildren(root);
 let disposed=false,busy=false,view='loading',history=false,inventory=[],selected=chestId,current=null,receipt=null,pageIndex=0,error='',shouldAnimate=false;
 const previousFocus=doc.activeElement;
 const validView=['gallery','victory','reveal','recap'].includes(initialView)?initialView:'gallery';
 const prepared=()=>inventory.filter(c=>c.status==='unopened'),opened=()=>inventory.filter(c=>c.status==='opened'&&receiptFor(c)).sort((a,b)=>(b.openedAt??0)-(a.openedAt??0));
 function pick(mode=history){const list=mode?opened():prepared();const current=list.find(c=>c.id===selected)||list[0]||null;if(current)selected=current.id;return {list,chest:current,index:current?list.indexOf(current):-1};}
 function setView(next){view=next;pageIndex=0;render();}
 function report(msg){error=String(msg||'Could not load chest rewards. Please retry.');render();}
 function setScale(){if(disposed)return;const r=root.getBoundingClientRect();root.style.setProperty('--ch-u',String(Math.max(.42,Math.min(r.width/440,r.height/887))));}
 const observer=typeof ResizeObserver==='function'?new ResizeObserver(setScale):null;observer?.observe(root);
 function syncInventory(result){inventory=normalizeChestInventory(result).chests;if(selected&&!inventory.some(c=>c.id===selected))selected=null;}
 function selectOpened(c){const r=receiptFor(c);if(!r)return false;current=c;receipt=r;selected=c.id;shouldAnimate=false;setView('reveal');return true;}
 function readyCurrent(){const c=inventory.find(x=>x.id===selected);return c&&c.status==='unopened'?c:null;}
 function statusText(){return error?'<p role="status" class="ch-status">'+html(error)+'</p>':'';}
 function paintedHeading(text,cls=''){return '<div class="ch-live-heading '+cls+'" aria-label="'+html(text)+'">'+words(text)+'</div>';}
 function galleryContent(){
  const p=pick(),c=p.chest,fac=chestFaction(c),type=chestType(c);
  const normalCircuit=c&&c.status==='unopened'&&type==='circuit'&&!history;
  root.dataset.art=normalCircuit?'gallery-circuit':'gallery-empty';
  const label=history?'Recent rewards':c?'Ready to open':'Your chest cache';
  root.dataset.galleryState=history?(c?'history':'history-empty'):(c?'ready':'empty');
  const heading=history||!c?paintedHeading(label,'ch-gallery-heading'):'';
  let ready='';
  if(c){
   const opening=busy&&c.status==='unopened';
   ready+=(normalCircuit?'':image('closed-'+type,'ch-gallery-chest',titleFor(c)));
   if(!normalCircuit||opening){
    if(opening)ready+=action('open','Opening…','ch-gallery-open ch-live-button ch-visible-label',true);
    else if(history)ready+=action('view','View','ch-gallery-open ch-live-button ch-visible-label',false);
    else ready+=action('open','Open','ch-gallery-open ch-open-art',false);
   }else ready+=action('open','Open','ch-gallery-open',false);
   const showName=!normalCircuit||p.list.length>1||titleFor(c)!=='Circuit Chest';
   if(showName)ready+='<span class="ch-ready-name" aria-label="'+html(titleFor(c))+'">'+words(titleFor(c))+'</span>';
   if(p.list.length>1){
    ready+=action('prev','Previous chest','ch-queue-prev ch-arrow ch-visible-label',busy)+'<span class="ch-queue-index" aria-live="polite">'+(p.index+1)+' / '+p.list.length+'</span>'+action('next','Next chest','ch-queue-next ch-arrow ch-visible-label',busy);
   }
   if(history){const date=chestDate(c),source=chestSource(c);ready+='<span class="ch-already-opened" aria-label="Opened">Opened</span>'+(date||source?'<div class="ch-history-meta">'+(date?'<time datetime="'+new Date(c.openedAt).toISOString()+'">'+html(date)+'</time>':'')+(source?'<span>'+html(source)+'</span>':'')+'</div>':'');}
  }else{
   ready+='<div class="ch-empty-message"><div class="ch-empty-emblem" aria-hidden="true">'+image('closed-circuit')+'</div><div><strong>'+html(history?'No rewards yet':'No chests to open')+'</strong><span>'+html(history?'Opened chests appear here.':'Claim your daily gift in Rewards, or win a qualifying battle.')+'</span></div></div>';
  }
  if(history)ready+=action('ready','Ready chests','ch-history-link ch-visible-label');
  else if(!history&&opened().length)ready+=action('history','Recent rewards','ch-history-link ch-visible-label');
  // The four exact source chest illustrations are visible only as designs.
  // The small official faction emblems cover the conceptual wrong glyphs;
  // there are no shop prices/locked rewards or fictitious counts here.
  const badges=Object.entries(F).map(([k],i)=>officialSeal(k,'ch-design-seal ch-design-'+i)).join('');
  return '<h1 class="ch-sr">Chests</h1>'+action('back','Back','ch-back')+heading+'<section class="ch-ready-region" aria-label="'+html(label)+'">'+ready+'</section><section aria-label="Chest designs">'+badges+'</section><nav class="ch-gallery-dock" aria-label="Main menu">'+TABS.map(([id,n])=>action('nav-'+id,n,'ch-dock-'+id)).join('')+'</nav>'+statusText();
 }
 function victoryContent(){
  const c=current||readyCurrent();if(!c||c.status!=='unopened'){history=false;return galleryContent();}
  const t=chestType(c),fac=chestFaction(c),gid=c.generalId??c.experience?.generalId??null;
  const robotHero=t==='circuit'&&gid==='mechanarch';root.dataset.art=robotHero?'victory-circuit':'victory-alternate';
  const g=general(api,gid,generalHTML);
  const rival=general(api,battleContext?.rivalGeneralId,generalHTML),own=general(api,battleContext?.ownGeneralId,generalHTML);
  const tribute=rival.name?'<div class="ch-battle-tribute" aria-label="'+html('Defeated '+rival.name)+'"><span>Defeated '+html(rival.name)+'</span></div>':'';
  const scenicLilyPads=robotHero?'':'<div class="ch-victory-lilies" aria-hidden="true">'+Array.from({length:11},(_,i)=>'<i style="--lily-index:'+i+'"></i>').join('')+'</div>';
  return '<h1 class="ch-sr">Victory</h1>'+scenicLilyPads+tribute+
   (robotHero?'':(g.content?'<div class="ch-victory-general" aria-label="'+html(g.name)+'">'+g.content+'</div>':'')+image('closed-'+(t==='circuit'?'circuit-hero':t),'ch-victory-chest',titleFor(c))+officialSeal(fac,'ch-victory-seal'))+
   '<div class="ch-victory-label"'+(titleFor(c).length>14?' data-long-title="true"':'')+' aria-label="'+html(titleFor(c))+'">'+words(titleFor(c))+'</div>'+
   (busy?action('open','Opening…','ch-victory-open ch-live-button ch-visible-label',true):action('open','Open now','ch-victory-open'))+action('later','Later','ch-victory-later',busy)+statusText();
 }
 function revealContent(){
  const c=current,r=receipt;if(!c||!r){root.dataset.art='gallery-empty';return '<h1 class="ch-sr">Rewards</h1><div class="ch-error-page">No saved reward receipt.</div>'+action('back','Back','ch-back');}
  const type=chestType(c),fac=chestFaction(c),isExact=type==='circuit'&&titleFor(c)==='Circuit Chest';
  root.dataset.art=isExact?'reveal-circuit':'reveal-alternate';
  root.dataset.revealing=shouldAnimate&&motion!==false?'true':'false';
  const cards=r.cards||[],pages=Math.max(1,Math.ceil(cards.length/3));pageIndex=Math.min(pageIndex,pages-1);
  const subset=cards.slice(pageIndex*3,pageIndex*3+3);
  return '<h1 class="ch-sr">'+html(titleFor(c))+'</h1>'+
  (!isExact?'<div class="ch-reveal-title"'+(titleFor(c).length>14?' data-long-title="true"':'')+' aria-label="'+html(titleFor(c))+'">'+words(titleFor(c))+'</div>'+officialSeal(fac,'ch-reveal-seal'):'')+
  '<div class="ch-reveal-bank" data-count="'+subset.length+'" aria-label="Revealed card copies">'+(subset.length?subset.map((card,i)=>'<div class="ch-reveal-item" style="--card-order:'+i+'" aria-label="'+html(currentCard(api,card).name+', '+card.count+' '+(card.count===1?'copy':'copies'))+'"><div class="ch-reveal-face">'+actualFace(api,card,faceHTML,false)+'</div><span class="ch-reveal-count">×'+card.count+'</span>'+discoveryBar(card)+'</div>').join(''):'<span class="ch-reveal-none">No card copies in this receipt.</span>')+'</div>'+
  (pages>1?action('card-prev','Previous reward cards','ch-card-prev ch-arrow ch-visible-label',pageIndex===0)+'<span class="ch-card-page">'+(pageIndex+1)+' / '+pages+'</span>'+action('card-next','Next reward cards','ch-card-next ch-arrow ch-visible-label',pageIndex===pages-1):'')+
  (!isExact?image('open-'+type,'ch-alternate-open',titleFor(c)+' opened'):'')+
  (shouldAnimate&&motion!==false?image('closed-'+(type==='circuit'?'circuit-hero':type),'ch-opening-flash'):'')+
  action('continue','Continue','ch-reveal-continue')+statusText();
 }
 function recapContent(){
  root.dataset.art='recap';const r=receipt||{},cards=r.cards||[],xp=r.generalXP||null,g=xp?.generalId?general(api,xp.generalId,generalHTML):{name:'',content:''};
  const rows=cards.map(card=>{
   const meta=currentCard(api,card),details=rewardDetails(card),tier=RARITY_META[meta.rarity]||RARITY_META.common;
   return '<div class="ch-reward-row"'+(card.recruited===true||card.newCard===true?' data-new-card':'')+' aria-label="'+html(meta.name+' '+rewardCopyText(card)+(details?', '+details:''))+'"><div class="ch-reward-thumb" style="--thumb-tier:'+html(tier.color)+'">'+actualFace(api,card,faceHTML,true)+'</div><div class="ch-reward-copy"><strong>'+html(meta.name)+'</strong><span class="ch-reward-pill">'+html(rewardCopyText(card))+'</span>'+(details?'<small>'+html(details)+'</small>':'')+'</div></div>';
  }).join('');
  const actualXP=xp&&g.name&&nat(xp.xpGranted),earnedXP=!Object.hasOwn(REWARD_SOURCES,current?.sourceKind??'');
  const med=actualXP?(xp.generalId==='mechanarch'?image('medal-mechanarch','ch-xp-medal',g.name):'<div class="ch-xp-medal-other">'+image('medal-blank','')+'<div>'+g.content+'</div></div>'):'';
  return '<h1 class="ch-sr">Rewards</h1><section class="ch-reward-scroll" aria-label="Actual chest reward copies" tabindex="0">'+(rows||'<p class="ch-no-copies">No card copies awarded.</p>')+'</section>'+
   (!earnedXP?'':'<section class="ch-xp-region" aria-label="General experience from the battle">'+med+(actualXP?'<div class="ch-xp-data"><strong>'+html(g.name)+'</strong><span class="ch-reward-pill ch-xp-pill" aria-label="+'+xp.xpGranted+' General XP">'+words('+'+xp.xpGranted+' General XP')+'</span>'+(battleContext?.gold>0?'<span class="ch-reward-pill ch-xp-pill ch-gold-pill">'+words('+'+html(battleContext.gold)+' Gold')+'</span>':'')+'</div>':'<p class="ch-no-xp">No General XP awarded for this receipt.</p>')+'</section>')+
   action('done','Done','ch-recap-done')+statusText();
 }
 function render(){
  if(disposed)return;
  const focus=doc.activeElement?.dataset?.chAction,inside=root.contains(doc.activeElement);
  root.dataset.chestView=view;root.dataset.revealing='false';root.dataset.art='gallery-empty';
  root.setAttribute('aria-label',screenNames[view]||'Chests');
  let markup;
  if(view==='loading'){
   const message=!error||/^Chest inventory unavailable(?:\. Please retry\.)?$/i.test(error)
    ?'Couldn’t load your chests. Check your connection and try again.':error;
   markup='<h1 class="ch-sr">Chests</h1><div class="ch-load-panel"><strong role="status">'+html(busy?'Loading chests…':message)+'</strong>'+
    (busy?'':action('retry','Retry','ch-live-button ch-visible-label'))+'</div>'+action('back','Back','ch-back');
  }
  else if(view==='victory')markup=victoryContent();
  else if(view==='reveal')markup=revealContent();
  else if(view==='recap')markup=recapContent();
  else markup=galleryContent();
  root.innerHTML=markup;
  if(root.closest?.('.ferry-ui')){
   const chest=root.querySelector('.ch-ready-region')?pick().chest:current;
   themeChest(root,{chest,faction:chestFaction(chest),title:titleFor(chest),xp:receipt?.generalXP,source:chestSource(chest),hub:view==='gallery'&&hub?hub(prepared().length):''});
  }
  setScale();
  if(inside&&focus){const el=[...root.querySelectorAll('button[data-ch-action]')].find(e=>e.dataset.chAction===focus&&!e.disabled);(el||root).focus({preventScroll:true});}
  if(view==='reveal'&&shouldAnimate){
   sound('chest');
   const proof=receipt;
   (receipt.cards||[]).slice(0,3).forEach((card,i)=>{
    const rarity=currentCard(api,card).rarity;
    setTimeout(()=>{if(!disposed&&view==='reveal'&&receipt===proof&&pageIndex===0)
     sound(['legendary','epic'].includes(rarity)?'epic':rarity==='rare'?'rare':'common');},420+i*280);
   });
   const flash=root.querySelector('.ch-opening-flash');flash?.addEventListener('animationend',()=>flash.remove(),{once:true});shouldAnimate=false;}
 }
 async function load(preferred=validView){
  busy=true;error='';render();
  try{
   const result=await api.getChests();if(disposed)return;syncInventory(result);
   const found=chestId&&inventory.find(c=>c.id===chestId);
   if(preferred==='victory'&&found?.status==='unopened'){current=found;selected=found.id;view='victory';}
   else if((preferred==='victory'||preferred==='recap'||preferred==='reveal')&&found?.status==='opened'&&receiptFor(found)){current=found;receipt=receiptFor(found);selected=found.id;view=preferred==='reveal'?'reveal':'recap';}
   else{view='gallery';history=false;if(preferred!=='gallery'&&!found)error='No earned chest is available for that battle.';}
  }catch(e){if(!disposed){error=e?.message||'Chest inventory unavailable. Please retry.';view='loading';}}
  finally{busy=false;if(!disposed)render();}
  // The result already offered this chest. Do not ask a second time.
  if(openNow&&!disposed&&view==='victory'){openNow=false;void openSelected();}
 }
 async function openSelected(){
  if(busy||disposed)return;
  const c=view==='victory'?current:pick(false).chest;
  if(!c||c.status!=='unopened')return;
  busy=true;error='';render();sound('latch');
  let openedChest=null,reward=null;
  try{
   const result=await api.openChest(c.id);
   // Caller cannot mint a receipt; only the authoritative result or refreshed
   // inventory may certify the already-opened chest and its actual rewards.
   const reported=result?.chest;
   if(reported?.id===c.id&&reported.status==='opened'){reward=receiptFor(reported,result);if(reward)openedChest=reported;}
   if(!openedChest){const refreshed=await api.getChests();const inv=normalizeChestInventory(refreshed);if(!disposed)inventory=inv.chests;const found=inv.chests.find(x=>x.id===c.id&&x.status==='opened');if(found&&receiptFor(found)){openedChest=found;reward=receiptFor(found);}}
   if(!openedChest||!reward)throw Error('The chest has no saved reward receipt yet. Please retry.');
  }catch(e){
   // If the request succeeded but the response/animation was interrupted, a
   // persisted opened receipt can be recovered without issuing another grant.
   try{const result=await api.getChests(),inv=normalizeChestInventory(result);if(!disposed)inventory=inv.chests;const found=inv.chests.find(x=>x.id===c.id&&x.status==='opened');if(found&&receiptFor(found)){openedChest=found;reward=receiptFor(found);}}catch{}
   if(!openedChest)error=e?.message||'Could not open chest. Please retry.';
  }finally{
   if(!disposed){
    busy=false;
    if(openedChest&&reward){inventory=inventory.map(x=>x.id===c.id?openedChest:x);if(!inventory.some(x=>x.id===c.id))inventory.push(openedChest);
     current=openedChest;selected=openedChest.id;receipt=reward;shouldAnimate=true;pageIndex=0;view='reveal';error='';try{onChanged({chest:openedChest,receipt:reward});}catch{}}
    render();
   }
  }
 }
 root.addEventListener('click',e=>{
  const b=e.target.closest('button[data-ch-action]');if(!b||!root.contains(b)||b.disabled)return;
  const a=b.dataset.chAction;
  if(a==='back'){onBack();return;}
  if(a.startsWith('nav-')){onNavigate(a.slice(4));return;}
  if(a.startsWith('hub-')){if(a!=='hub-chests')onHub(a.slice(4));return;}
  if(a==='retry'){load();return;}
  if(busy)return;
  if(a==='later'){(typeof onLater==='function'?onLater:onDone)({chestId:current?.id||selected,deferred:true});return;}
  if(a==='done'){if(history){setView('gallery');return;}onDone({chestId:current?.id||selected,receipt});return;}
  if(a==='open'){openSelected();return;}
  if(a==='view'){const c=pick(true).chest;if(c)selectOpened(c);return;}
  if(a==='history'||a==='ready'){history=a==='history';selected=null;setView('gallery');return;}
  if(a==='continue'){setView('recap');return;}
  if(a==='card-prev'||a==='card-next'){pageIndex=Math.max(0,pageIndex+(a==='card-next'?1:-1));render();return;}
  if(a==='prev'||a==='next'){const p=pick();if(p.list.length>1){selected=p.list[(p.index+(a==='next'?1:-1)+p.list.length)%p.list.length].id;render();}return;}
 });
 root.addEventListener('keydown',e=>{if(e.key==='Tab'){const items=[...root.querySelectorAll('button:not(:disabled),[tabindex="0"]')];if(items.length&&(e.shiftKey&&doc.activeElement===items[0]||!e.shiftKey&&doc.activeElement===items.at(-1))){e.preventDefault();(e.shiftKey?items.at(-1):items[0]).focus();return;}}if(e.key==='Escape'&&!busy){e.preventDefault();if(view==='victory'){(typeof onLater==='function'?onLater:onDone)({chestId:current?.id||selected,deferred:true});}else if(view==='reveal'||view==='recap'){if(history)setView('gallery');else onDone({chestId:current?.id||selected,receipt});}else onBack();}});
 root.focus({preventScroll:true});load();
 return ()=>{disposed=true;observer?.disconnect();host.classList.remove('relay-chest-host');root.remove();if(previousFocus?.isConnected)previousFocus.focus?.({preventScroll:true});};
}
