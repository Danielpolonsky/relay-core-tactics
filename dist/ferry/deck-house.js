// The deck in use is a travelling case. Browsing every card is a shop of shelves.
// Presentation only: ownership, storage and the deck editor stay in app.js.
import { collectionFace } from './collection.js'
import { crewPortrait } from './field.js'

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const arrow=(id,label,d)=>'<button type="button" class="dl-turn" data-turn-deck="'+esc(id)+'" data-turn="'+d+'" aria-label="'+esc(label)+'"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="'+(d==='next'?'M7 3l8 7-8 7':'M13 3l-8 7 8 7')+'"/></svg></button>'
const shelves=new Map(), opened=new Set()

function crewButton(c,state,label,rarity){
  return '<button type="button" class="dl-crew" data-lineup-info="'+esc(c.id)+'" data-collection-state="'+esc(state||'')+'" aria-label="'+esc([c.name,rarity&&rarity+' rarity','deploy '+c.deploymentCost+' energy',label].filter(Boolean).join(', '))+'. Open details">'+collectionFace(c,c.deploymentCost)+'</button>'
}
function shelf({key,faction,title,count,action,cards,hidden}){
  const open=opened.has(key)
  return '<section class="dl-shelf" data-shelf="'+key+'" data-section-faction="'+faction+'" aria-label="'+esc(title)+'"'+(open?' data-open':'')+(hidden?' hidden':'')+'>'+
    '<div class="dl-row">'+cards+'</div><header class="dl-board" data-user-text><h2>'+esc(title)+' <small>'+count+'</small></h2>'+action(open)+'</header></section>'
}
const chevron='<svg viewBox="0 0 10 14" aria-hidden="true"><path d="M2 2l5.5 5L2 12"/></svg>'
const seeAll=open=>'<button type="button" class="dl-all" data-shelf-all aria-expanded="'+open+'"><span>'+(open?'Show less':'See all')+'</span>'+chevron+'</button>'

export function renderDeckHouse({defs,F,tile,counts,factions,filter,tab,activeName,activeId,activeFaction,activeIcon,mystery,stateLabel,myDecksHTML,house}){
  const {crew=[],team=[],general=null,ring=[],canEdit=true,crewState=()=>'',crewRarity=()=>''}=house||{}
  const label=id=>factions.find(([key])=>key===id)?.[1]||''
  const short=id=>id==='neutral'?'Shared':label(id).replace(/^The /,'')
  const order=[activeFaction,'neutral',...factions.slice(1).map(([id])=>id)].filter((id,i,all)=>all.indexOf(id)===i)
  const markup=order.map(id=>{
    const hidden=filter!=='all'&&filter!==id
    const people=crew.filter(c=>c.faction===id), cards=defs.filter(d=>F(d)===id)
    return (people.length?shelf({key:id+'-crew',faction:id,title:short(id)+' crew',count:people.length,hidden,
      action:()=>'<button type="button" class="dl-all" data-catalog-crew="'+id+'" aria-label="See all '+esc(label(id))+' crew in Factions"><span>See all</span>'+chevron+'</button>',
      cards:people.map(c=>{const s=crewState(c.id);return crewButton(c,s,stateLabel(s),crewRarity(c.id))}).join('')}):'')+
     (cards.length?shelf({key:id+'-orders',faction:id,title:short(id)+' orders',count:cards.length,hidden,action:seeAll,cards:cards.map(d=>tile(d)).join('')}):'')
  }).join('')
  const total=[...counts.values()].reduce((a,b)=>a+b,0)
  const rows=Array.from(counts,([id,n])=>{
    const d=defs.find(x=>x.id===id)
    if(!d)return ''
    return '<button type="button" class="dl-order" data-def-info="'+esc(id)+'" aria-label="'+esc(d.name+(n>1?', '+n+' copies':'')+', '+d.energy+' energy')+'">'+
      '<span class="dl-thumb" aria-hidden="true">'+collectionFace(d,d.energy,mystery(d.id))+'</span><b>'+esc(d.name)+'</b><i aria-hidden="true"></i>'+
      '<span class="dl-times" aria-hidden="true">'+(n>1?'×'+n:'')+'</span><span class="dl-cost" aria-hidden="true">'+esc(d.energy)+'</span></button>'
  }).join('')
  const at=ring.findIndex(d=>d.id===activeId), near=step=>ring[(at+step+ring.length)%ring.length]
  const turns=at>=0&&ring.length>1
  const king=general&&'<button type="button" class="dl-general" data-general="'+esc(general.id)+'" data-lineup-info="'+esc(general.id)+'" aria-label="'+esc(general.name)+', general. Open details">'+
    (general.id==='mechanarch'?'<img alt="" width="721" height="800" decoding="async" src="ferry/deck-king.webp">':crewPortrait(general.id))+'</button>'
  const edit=(cls,text)=>canEdit?'<button type="button" class="dc-edit '+cls+'" data-sb-edit="'+esc(activeId)+'" aria-label="Edit '+esc(activeName)+'">'+text+'</button>':''
  const ledger=total?'<section class="dl-ledger" aria-label="Orders in this deck"><header data-user-text><h2>Orders</h2><small>'+total+' of 14</small>'+edit('dl-edit-ledger','Edit deck')+'</header>'+rows+'</section>':''
  return '<section class="relay-deck-catalog deck-house" aria-label="Decks" data-tab="'+tab+'" data-deck-faction-active="'+esc(activeFaction)+'">'+
    '<header class="dc-hero"><button type="button" class="dc-back" aria-label="Back to Battle"></button><h1 data-user-text>Decks</h1>'+
      '<label class="dc-select"'+(filter==='all'?'':' data-on')+'><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 6h20M2 18h20"/><circle cx="16" cy="6" r="3.6"/><circle cx="8" cy="18" r="3.6"/></svg><b class="dc-sr-only"></b>'+
      '<select aria-label="Filter cards by faction">'+factions.map(([id,name])=>'<option value="'+id+'"'+(id===filter?' selected':'')+'>'+name+'</option>').join('')+'</select></label></header>'+
    '<div class="dl-awning" aria-hidden="true"></div>'+
    '<div class="dc-deck-strip">'+(turns?arrow(near(-1).id,'Previous deck: '+near(-1).name,'prev'):'')+
      '<div class="dl-plate"><svg class="dc-faction-crest" viewBox="0 0 24 24" aria-hidden="true">'+activeIcon+'</svg>'+
      '<div class="dc-active-name" data-user-text><span'+(String(activeName).length>16?' data-long':'')+'>'+esc(activeName)+'</span></div>'+
      '<small data-user-text>'+esc(label(activeFaction))+(total?'<em>'+total+' cards</em>':'')+'</small>'+edit('dl-edit-strip','Edit')+'</div>'+
      (turns?arrow(near(1).id,'Next deck: '+near(1).name,'next'):'')+'</div>'+
    '<div class="dl-lid" role="group" aria-label="Crew in this deck">'+(king||'')+'<div class="dl-team" style="--n:'+Math.max(3,team.length)+'">'+
      team.map(c=>crewButton(c,'','',crewRarity(c.id))).join('')+'</div></div>'+
    '<div class="dc-tabs" role="tablist" aria-label="Deck views"><button type="button" role="tab" id="relay-dc-mytab" aria-controls="relay-dc-my" data-catalog-tab="my"><span class="dl-when-my">This deck</span><span class="dl-when-all">My decks</span></button>'+
      '<i class="dl-hinge" aria-hidden="true"></i><button type="button" role="tab" id="relay-dc-catalogtab" aria-controls="relay-dc-cards" data-catalog-tab="catalog">All '+defs.length+' cards</button></div>'+
    '<section class="dc-pane dc-catalog-pane" id="relay-dc-cards" aria-labelledby="relay-dc-catalogtab" role="tabpanel"'+(tab==='catalog'?'':' hidden')+'>'+
      '<output class="dc-count dc-sr-only" aria-live="polite" data-live-count></output><div class="dc-scroll" tabindex="0" role="region" aria-label="Browse cards">'+markup+'<p class="dc-empty" hidden>No cards match this faction.</p></div></section>'+
    '<section class="dc-pane dc-legacy" id="relay-dc-my" aria-labelledby="relay-dc-mytab" role="tabpanel"'+(tab==='my'?'':' hidden')+'>'+ledger+'<div class="dl-decks">'+myDecksHTML('',true)+'</div></section></section>'
}

export function bindDeckHouse(host){
  host.querySelectorAll('.dl-shelf').forEach(section=>{
    const key=section.dataset.shelf,row=section.querySelector('.dl-row'),all=section.querySelector('[data-shelf-all]')
    if(shelves.get(key))row.scrollLeft=shelves.get(key)
    row.addEventListener('scroll',()=>{if(row.isConnected&&!section.hidden)shelves.set(key,row.scrollLeft)},{passive:true})
    all?.addEventListener('click',()=>{
      const open=!opened.has(key)
      open?opened.add(key):opened.delete(key)
      section.toggleAttribute('data-open',open)
      all.setAttribute('aria-expanded',String(open))
      all.querySelector('span').textContent=open?'Show less':'See all'
      if(!open)row.scrollLeft=0
      section.scrollIntoView({block:open?'start':'nearest',behavior:'instant'})
    })
  })
}
