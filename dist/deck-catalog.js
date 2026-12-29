import { collectionFace, ferryCollection } from './ferry/collection.js'
import { renderDeckHouse, bindDeckHouse } from './ferry/deck-house.js'
const priority=['cmd_dash','sig_patch_up','sig_willow_trail','sig_rimeguard_shell','cmd_strike','cmd_shove','cmd_swap','cmd_guard','cmd_mark','cmd_bolt','cmd_repair','cmd_jam'];
const paint=new Set(['cmd_dash','cmd_repair','cmd_bolt','cmd_cleanse','cmd_guard','cmd_mark','cmd_shove','cmd_strike','cmd_swap','cmd_jam','sig_patch_up','sig_rimeguard_shell','sig_willow_trail','sig_eclipse_nova']);
const factions=[['all','All Factions'],['neutral','Neutral'],['robots','The Circuit'],['aliens','The Bloom'],['squirrels','The Bramblefolk'],['frost','The Rimebound']];
const marks={common:'<circle cx="8" cy="8" r="5"/>',uncommon:'<path d="M8 2 13 4v4c0 3-3 5-5 6-2-1-5-3-5-6V4Z"/>',rare:'<path d="M8 2 14 8 8 14 2 8Z"/>',epic:'<path d="M5 2h6l3 6-3 6H5L2 8Z"/>',legendary:'<path d="M2 4l4 3 2-5 2 5 4-3-1 9H3Z"/>'};
const crest={neutral:'<path d="M5 7h14v13l-7-3-7 3Z"/>',robots:'<path d="M9 2h6l1 3 3 1 3 3v6l-3 3-3 1-1 3H9l-1-3-3-1-3-3V9l3-3 3-1Z"/><circle cx="12" cy="12" r="4" fill="#1c6354"/>',aliens:'<path d="M4 13c0-11 16-11 16 0H4Z"/><path d="M9 13v6c0 3 6 3 6 0v-6"/><circle cx="10" cy="8" r="1" fill="#513556"/>',squirrels:'<path d="M4 10h16c0-4-3-7-8-7s-8 3-8 7Z"/><path d="M6 11h12c0 5-3 8-6 10-3-2-6-5-6-10Z"/>',frost:'<path fill="none" stroke-width="2.7" d="M12 2v20M3 7l18 10M3 17 21 7"/>'};
const asset=file=>new URL('./deck-catalog-assets/'+file,import.meta.url).href;
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let rememberedTab='catalog', rememberedFaction='all', rememberedMyY=0, rememberedY=0, rememberedFocus=null;

// Presentation only: a missing signed-in projection is not ownership. Fixed-stat
// practice deliberately permits inspection and play independently of collection.
export function collectionPresentation(view,{practice=false,canUseFaction=null}={}){
  if(practice)return 'practice';
  if(!view)return 'unavailable';
  if(view.status==='reference')return 'reference';
  if(view.status==='locked'||view.level===0||view.itemKind==='general'&&canUseFaction===false)return 'locked';
  if(view.level>0&&view.faction!=='neutral'&&canUseFaction===false)return 'faction-locked';
  return view.level>0?'owned':'unavailable';
}
export const mysteryCardURL=id=>'foliage/locked/'+encodeURIComponent(id)+'.webp';
export const collectionStateLabel=state=>({locked:'Locked – not collected','faction-locked':'Collected – faction locked',owned:'Collected',unavailable:'Collection status unavailable',practice:'Fixed-stat practice reference',reference:'Reference only'})[state]||'';
// Progress belongs to the actual catalog card. Deck quantity and collectible copies are independent.
export function renderCatalogProgress(v){
  const unlocked=v.level>0, ready=v.status==='ready', evolved=v.milestones?.some(m=>m.ready);
  const marker=ready||evolved?'<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8.5" fill="#3ba330" stroke="#226a22" stroke-width="1.5"/><path d="M10 4l5.5 6H12v5H8v-5H4.5Z" fill="#fff8c9"/></svg>':'';
  const found=!unlocked&&v.discoveryRequired&&v.discoveryCopies?v.discoveryCopies+'/'+v.discoveryRequired:'';
  const state=!unlocked?found:v.status==='max'?'Max':v.copiesRequired!=null?v.copiesOwned+'/'+v.copiesRequired:'';
  return {label:(!unlocked?'Not collected'+(found?', '+found+' copies found':''):'Level '+v.level+', '+state)+(ready?', upgrade ready':evolved?', evolution ready':''),
    html:'<span class="dc-progression" data-progress-status="'+escape(v.status)+'"'+(unlocked&&('Lv '+v.level+state).length>9?' data-dense-label':'')+' aria-hidden="true"><b>'+(!unlocked?'Locked':'Lv '+escape(v.level))+'</b>'+(state?'<span>'+escape(state)+'</span>':'')+marker+'</span>'};
}

export function renderDecksCatalog({cards,counts=new Map(),activeName,activeId,activeFaction='robots',factionOfDef=()=>null,cardArt=()=>'',paintedCard=()=>null,firstPaint=x=>x,rarityMeta=()=>null,myDecksHTML=()=>'',progressionView=null,collectionState=null,house=null}) {
  const cardsArr=Array.isArray(cards)?cards:Object.values(cards||{});
  const F=d=>{const id=factionOfDef(d)||d.faction||'neutral';return factions.some(([k])=>k===id)?id:'neutral'};
  const placed=priority.map(id=>cardsArr.find(d=>d.id===id)).filter(Boolean);
  const defs=[...placed,...cardsArr.filter(d=>!priority.includes(d.id)).sort((a,b)=>a.name.localeCompare(b.name)||a.id.localeCompare(b.id))];
  const activeIcon=crest[activeFaction]||crest.neutral;
  const tile=(d,copies=0)=>{
    const duplicate=defs.filter(x=>x.name===d.name&&!x.legacy).length>1,kind=d.effect?.handler==='build'?'Building':d.kind==='signature'?'Personal spell':'Spell';
    const faction=F(d), r=rarityMeta(d.id), tier=r?.id||'common', label=r?.label||'Common';
    const pv=progressionView?.(d.id)||null;
    const progress=pv?.status!=='reference'&&pv?renderCatalogProgress(pv):null;
    const state=collectionState?.(d.id,pv)||collectionPresentation(pv,{practice:!progressionView});
    const mystery=state==='locked', ferry=ferryCollection();
    const painted=ferry?null:mystery?mysteryCardURL(d.id):paintedCard(d);
    const aperture=ferry||painted?'':paint.has(d.id)?'<img loading="lazy" decoding="async" alt="" width="240" height="240" src="'+escape(asset(d.id+'.webp'))+'">':cardArt(d,'S',80);
    const aria=escape([mystery?'Locked card':d.name,d.energy==null?'Energy unavailable':d.energy+' energy',label+' rarity',factions.find(([id])=>id===faction)[1],duplicate&&!mystery?kind:null,progress?.label,collectionStateLabel(state)].filter(Boolean).join(', '));
    const base=painted&&firstPaint(painted);
    // Keep the SVG's real portrait aspect and the level plate separate.
    const full=painted;
    const content=ferry?collectionFace(d,d.energy,mystery):painted?'<img class="dc-painted-card" loading="lazy" decoding="async" alt="" width="330" height="490" src="'+escape(base&&base!==painted?base:full)+'"'+(base&&base!==painted?' data-full-face="'+escape(full)+'"':'')+'>':null;
    return '<button type="button" class="dc-card'+(painted?' dc-entire-paint':'')+(progress?' dc-progressed':'')+'" data-collection-state="'+escape(state)+'" data-def-info="'+escape(d.id)+'" data-catalog-faction="'+faction+'" data-relay-rarity="'+escape(tier)+'" '+(!copies&&rememberedFaction!=='all'&&rememberedFaction!==faction?'hidden ':'')+'aria-label="'+aria+(copies>1?', '+copies+' copies':'')+'">'+(content||('<span class="dc-art" aria-hidden="true">'+aperture+'</span><span class="dc-energy" aria-hidden="true"><svg viewBox="0 0 16 22"><path d="M9 0 1 12h6l-2 10 10-13H9l3-9Z"/></svg>'+escape(d.energy)+'</span><span class="dc-seal" aria-hidden="true"><svg viewBox="0 0 16 16">'+(marks[tier]||marks.common)+'</svg></span><span class="dc-name" aria-hidden="true">'+escape(d.name)+'</span>'))+(copies>1?'<span class="dc-copies">×'+copies+'</span>':'')+(duplicate&&!mystery?'<span class="dc-type-label" aria-hidden="true" data-card-type="'+(d.effect?.handler==='build'?'building':'spell')+'">'+(d.effect?.handler==='build'?'Building':'Spell')+'</span>':'')+(progress?.html||'')+'</button>';
  };
  if(ferryCollection())return renderDeckHouse({defs,F,tile,counts,factions,filter:rememberedFaction,tab:rememberedTab,activeName,activeId,activeFaction,activeIcon,
    mystery:id=>(collectionState?.(id)||collectionPresentation(progressionView?.(id)||null,{practice:!progressionView}))==='locked',
    stateLabel:collectionStateLabel,myDecksHTML,house});
  const markup=defs.map(d=>tile(d)).join('');
  const myCards=Array.from(counts,([id,n])=>tile(defs.find(d=>d.id===id),n)).join('');
  const count=rememberedFaction==='all'?defs.length:defs.filter(d=>F(d)===rememberedFaction).length, factionLabel=factions.find(([key])=>key===rememberedFaction)[1].replace(/^The /,'');
  return '<section class="relay-deck-catalog" aria-label="Decks" data-tab="'+rememberedTab+'"><header class="dc-hero"><h1 class="dc-sr-only">Decks</h1><button type="button" class="dc-back" aria-label="Back to Battle"></button></header><div class="dc-deck-strip"><div class="dc-active-name" data-user-text '+(activeName==='First Steps'&&activeFaction==='robots'?'data-first':'')+'><svg class="dc-faction-crest" viewBox="0 0 24 24" aria-hidden="true">'+activeIcon+'</svg><span>'+escape(activeName)+'</span></div><button type="button" class="dc-edit" data-sb-edit="'+escape(activeId)+'" aria-label="Edit '+escape(activeName)+'"><span class="dc-sr-only">Edit Deck</span></button></div><div class="dc-tabs" role="tablist" aria-label="Deck views"><button type="button" role="tab" id="relay-dc-mytab" aria-controls="relay-dc-my" data-catalog-tab="my">My Decks</button><button type="button" role="tab" id="relay-dc-catalogtab" aria-controls="relay-dc-cards" data-catalog-tab="catalog">Card Catalog</button></div><section class="dc-pane dc-catalog-pane" id="relay-dc-cards" aria-labelledby="relay-dc-catalogtab" role="tabpanel" '+(rememberedTab==='catalog'?'':'hidden')+'><div class="dc-filter"><label class="dc-select" data-user-text><b aria-hidden="true">'+escape(factionLabel)+'</b><span class="dc-sr-only">Filter cards by faction</span><select aria-label="Filter cards by faction">'+factions.map(([id,label])=>'<option value="'+id+'" '+(id===rememberedFaction?'selected':'')+'>'+label+'</option>').join('')+'</select><i aria-hidden="true"></i></label><output class="dc-count" aria-live="polite" '+'data-live-count'+'>'+count+' Cards'+'</output></div><div class="dc-scroll" tabindex="0" role="region" aria-label="Browse cards"><div class="dc-grid">'+markup+'</div><p class="dc-empty" hidden>No cards match this faction.</p></div></section><section class="dc-pane dc-legacy" id="relay-dc-my" aria-labelledby="relay-dc-mytab" role="tabpanel" '+(rememberedTab==='my'?'':'hidden')+'>'+myDecksHTML(myCards)+'</section></section>';
}

export function bindDecksCatalog(host,{initialTab,onHome=()=>{},onCrew=()=>{}}={}) {
  if(!host||host.dataset.catalogBound)return;
  host.dataset.catalogBound='1';
  const tabs=[...host.querySelectorAll('[data-catalog-tab]')], cat=host.querySelector('#relay-dc-cards'), my=host.querySelector('#relay-dc-my');
  const region=host.querySelector('.dc-scroll'), select=host.querySelector('select'), entries=[...region.querySelectorAll('[data-catalog-faction]')];
  // Use the available shelf width, not the viewport height, to size faces.
  // A partially visible next row is a natural scroll cue; no cramped cards
  // or artificial empty shelf are needed on shorter phones.
  const sizeShelf=()=>{
    if(cat.hidden||!region.clientHeight||!region.clientWidth)return;
    const w=region.clientWidth,h=region.parentElement.getBoundingClientRect().bottom-region.getBoundingClientRect().top;
    const pad=Math.max(5,Math.round(w*.025));
    const columnGap=Math.max(6,Math.min(13,Math.round(w*.024)));
    const gap=Math.max(7,Math.min(13,Math.round(w*.023)));
    const plate=entries.some(el=>el.classList.contains('dc-progressed'))?Math.max(12,Math.round(w*.037)):0;
    const cardWidth=Math.max(30,(w-2*pad-3*columnGap)/4),face=cardWidth*1.5;
    const join=plate?Math.max(6,Math.min(11,Math.round(w*.026))):0;
    const rows=Math.max(1,Math.floor((h-2*pad+gap)/(face+plate-join+gap)));
    region.style.setProperty('--dc-shelf-width',cardWidth+'px');
    region.style.setProperty('--dc-shelf-face',face+'px');
    region.style.setProperty('--dc-shelf-plate',plate+'px');
    region.style.setProperty('--dc-shelf-join',join+'px');
    region.style.setProperty('--dc-shelf-gap',gap+'px');
    region.style.setProperty('--dc-shelf-column-gap',columnGap+'px');
    region.style.setProperty('--dc-shelf-pad',pad+'px');
    region.dataset.visibleRows=rows;
    // Reserve complete rows on compact initial shelves; the remaining strip is an explicit scroll hint.
    region.style.setProperty('--dc-shelf-window',Math.max(face+plate-join+2*pad,2*pad+rows*(face+plate-join)+(rows-1)*gap)+'px');
  };
  bindDeckHouse(host);
  const observer=new ResizeObserver(()=>sizeShelf());
  observer.observe(region);
  const choose=(tab,focus=false)=>{
    rememberedTab=tab;
    host.dataset.tab=tab;
    cat.hidden=tab!=='catalog';
    my.hidden=tab!=='my';
    tabs.forEach(b=>{const active=b.dataset.catalogTab===tab;b.setAttribute('aria-selected',String(active));b.tabIndex=active?0:-1;if(active&&focus)b.focus()});
    if(tab==='catalog'){sizeShelf();if(rememberedY)region.scrollTop=rememberedY;}
    else my.scrollTop=rememberedMyY;
  };
  host.querySelectorAll('[data-turn-deck]').forEach(b=>b.addEventListener('click',()=>{rememberedMyY=0},true));
  my.addEventListener('scroll',()=>{if(!my.hidden&&my.isConnected)rememberedMyY=my.scrollTop},{passive:true});
  my.addEventListener('click',e=>{
    rememberedMyY=e.target.closest('[data-objective],[data-use-deck]')?0:my.scrollTop;
  },true);
  choose(initialTab||rememberedTab);
  host.querySelector('.dc-back').addEventListener('click',onHome);
  region.querySelectorAll('[data-catalog-crew]').forEach(button=>{
    button.addEventListener('click',()=>onCrew(button.dataset.catalogCrew));
  });
  tabs.forEach(b=>{
    b.addEventListener('click',()=>choose(b.dataset.catalogTab));
    b.addEventListener('keydown',e=>{
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
      e.preventDefault();
      e.stopPropagation();
      choose(e.key==='Home'?'my':e.key==='End'?'catalog':b.dataset.catalogTab==='my'?'catalog':'my',true);
    });
  });
  select.addEventListener('change',()=>{
    rememberedFaction=select.value;
    const output=host.querySelector('.dc-count'),factionLabel=select.selectedOptions[0].text.replace(/^The /,'');
    host.querySelector('.dc-select b').textContent=factionLabel;
    host.querySelector('.dc-select').toggleAttribute('data-on',rememberedFaction!=='all');
    let count=0;
    entries.forEach(b=>{b.hidden=rememberedFaction!=='all'&&b.dataset.catalogFaction!==rememberedFaction;if(!b.hidden)count++});
    region.querySelectorAll('[data-section-faction]').forEach(group=>{
      group.hidden=rememberedFaction!=='all'&&group.dataset.sectionFaction!==rememberedFaction;
    });
    output.textContent=count+(count===1?' Card':' Cards');
    host.querySelector('.dc-empty').hidden=count>0;
    region.scrollTop=rememberedY=0;
  });
  // Faction chips drive the existing select, so filtering keeps one code path.
  if(host.classList.contains('deck-house')){
    const tint={all:'#f0cb82',neutral:'#e6d3b0',robots:'#8fd9ae',aliens:'#efb3d0',squirrels:'#ffcf97',frost:'#b5d2ff'};
    const bar=document.createElement('div');
    bar.className='c1-filters';
    bar.setAttribute('role','group');
    bar.setAttribute('aria-label','Card factions');
    bar.innerHTML=factions.map(([id,name])=>'<button type="button" data-c1-filter="'+id+'" aria-label="'+name+'" style="--k:'+tint[id]+'"><span><svg viewBox="0 0 24 24" aria-hidden="true">'+(crest[id]||'<path d="M3 3h8v8H3zM13 3h8v8h-8zM3 13h8v8H3zM13 13h8v8h-8z"/>')+'</svg></span></button>').join('');
    const chips=[...bar.children],mark=()=>chips.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.c1Filter===select.value)));
    bar.addEventListener('click',e=>{
      const id=e.target.closest('[data-c1-filter]')?.dataset.c1Filter;
      if(!id)return;
      // Tapping the active faction again returns to every card.
      select.value=id===select.value?'all':id;
      select.dispatchEvent(new Event('change',{bubbles:true}));
    });
    select.addEventListener('change',mark);
    select.tabIndex=-1;
    select.closest('.dc-select').setAttribute('aria-hidden','true');
    host.querySelector('.dc-tabs').after(bar);
    host.dataset.c1='';
    mark();
  }
  region.addEventListener('scroll',()=>{if(!cat.hidden)rememberedY=region.scrollTop},{passive:true});
  region.addEventListener('click',e=>{
    const button=e.target.closest('[data-def-info]');
    if(button){rememberedFocus=button.dataset.defInfo;rememberedY=region.scrollTop;}
  },true);
  if(rememberedFocus&&rememberedTab==='catalog'){
    const id=rememberedFocus;
    rememberedFocus=null;
    requestAnimationFrame(()=>{if(host.isConnected){region.scrollTop=rememberedY;const b=entries.find(el=>el.dataset.defInfo===id);if(b&&!b.hidden)b.focus({preventScroll:true});}});
  }
}
