// The deck in use is a travelling case. Browsing every card is a shop of shelves.
// Presentation only: ownership, storage and the deck editor stay in app.js.
import { collectionFace, collectionPortrait } from './collection.js'
import { painting } from './cards.js'
import { crewPortrait } from './field.js'

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const arrow=(id,label,d)=>'<button type="button" class="dl-turn" data-turn-deck="'+esc(id)+'" data-turn="'+d+'" aria-label="'+esc(label)+'"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="'+(d==='next'?'M7 3l8 7-8 7':'M13 3l-8 7 8 7')+'"/></svg></button>'
const shelves=new Map(), opened=new Set()
// Family browsing is presentation only. It switches on when the catalog gives crew a
// `family`; reserve crew carry `reserve` and appear only for players who earned them.
let chosenFamily='all', chosenOwned='all'
const earned=s=>s==='owned'||s==='faction-locked'
const isReserve=(c,ids)=>c.legacy===true||c.active===false||c.reserve===true||!!ids?.includes(c.id)
const familyKey=name=>String(name).toLowerCase().replace(/[^a-z0-9]+/g,'-')

function crewButton(c,state,label,rarity){
  return '<button type="button" class="dl-crew" data-lineup-info="'+esc(c.id)+'" data-collection-state="'+esc(state||'')+'" aria-label="'+esc([state==='locked'?'Locked crew':c.name,rarity&&rarity+' rarity','deploy '+c.deploymentCost+' energy',label].filter(Boolean).join(', '))+'. Open details">'+collectionFace(c,c.deploymentCost,state==='locked')+'</button>'
}
function familyBar(named,filter){
  const chip=(attr,value,text,extra='')=>'<button type="button" '+attr+'="'+esc(value)+'" aria-pressed="false"'+extra+'>'+esc(text)+'</button>'
  return '<div class="dl-browse" data-user-text><div class="dl-families" role="group" aria-label="Crew families">'+chip('data-family','all','All families')+
    named.map(f=>chip('data-family',f.name,f.name,' data-of="'+f.faction+'" data-species="'+esc(f.species)+'" data-play="'+esc(f.play)+'"'+(filter!=='all'&&filter!==f.faction?' hidden':''))).join('')+'</div>'+
    '<div class="dl-owned" role="group" aria-label="Collection">'+chip('data-owned','all','Every card')+chip('data-owned','yes','Collected')+chip('data-owned','no','Locked')+'</div>'+
    '<p class="dl-about" hidden></p></div>'
}
function shelf({key,faction,title,count,action,cards,hidden,family,reserve}){
  const open=opened.has(key)
  return '<section class="dl-shelf" data-shelf="'+key+'" data-section-faction="'+faction+'"'+(family?' data-family-shelf="'+esc(family)+'"':'')+(reserve?' data-reserve':'')+' aria-label="'+esc(title)+'"'+(open?' data-open':'')+(hidden?' hidden':'')+'>'+
    (reserve?'<p class="dl-note" data-user-text>You earned these. They stay yours for saved battles and replays, but new decks cannot use them.</p>':'')+
    '<div class="dl-row">'+cards+'</div><header class="dl-board" data-user-text><h2>'+esc(title)+' <small>'+count+'</small></h2>'+action(open)+'</header></section>'
}
const chevron='<svg viewBox="0 0 10 14" aria-hidden="true"><path d="M2 2l5.5 5L2 12"/></svg>'
const seeAll=open=>'<button type="button" class="dl-all" data-shelf-all aria-expanded="'+open+'"><span>'+(open?'Show less':'See all')+'</span>'+chevron+'</button>'

const crests={
  robots:'<path fill-rule="evenodd" d="M12 1l9.5 5.5v11L12 23l-9.5-5.5v-11zM12 7l-4.5 2.5v5L12 17l4.5-2.5v-5z"/>',
  frost:'<path d="M11 1h2v7l5-5 2 2-5 5h7v3h-7l5 5-2 2-5-5v8h-2v-8l-5 5-2-2 5-5H2v-3h7L4 5l2-2 5 5z"/>',
  squirrels:'<path d="M12 1l2 4h6l1 5H3l1-5h6zM4 12h16l-2 6-6 5-6-5z"/>',
  aliens:'<path d="M12 1l4 6-4 4-4-4zM12 23l4-6-4-4-4 4zM1 12l6-4 4 4-4 4zM23 12l-6-4-4 4 4 4z"/>'
}
// The strongest portrait in a crew fronts its deck. Otherwise its first member does.
const faces=['architect','rimeguard','bramble','eclipse','hoarfang','bastion','vesper','kingnut']
export const deckCaseSlot='<!--deck-case-->'
// decks: [{id,name,characters,faction,allowed,active,confirming}] in saved order.
// winsOf(id) is the real win count. Anything else is treated as unknown and left blank.
export function savedPennants({decks,winsOf=()=>null}){
  const rows=decks.map(d=>{const n=winsOf(d.id);return {...d,wins:Number.isFinite(n)&&n>=0?Math.floor(n):null}})
    .sort((a,b)=>(b.wins??-1)-(a.wins??-1))
  const ranked=rows.some(d=>d.wins>0)
  const cards=rows.map(d=>{
    const rank=d.wins>0?1+rows.filter(x=>x.wins>d.wins).length:0
    const wins=d.wins==null?'':d.wins+(d.wins===1?' win':' wins')
    const lead=faces.find(id=>d.characters.includes(id))||d.characters[0], name=esc(d.name), id=esc(d.id)
    return '<article class="d1-deck" data-deck-faction="'+esc(d.faction)+'"'+(d.active?' data-active':'')+(d.confirming?' data-confirming':'')+'><div class="d1-face">'+
      '<button type="button" class="d1-use" data-use-deck="'+id+'" aria-pressed="'+!!d.active+'" aria-label="'+(d.allowed?'Use ':'Practice only: ')+name+(wins?', '+wins:'')+(rank?', rank '+rank:'')+'">'+
        '<span class="d1-body" aria-hidden="true"><span class="d1-art">'+(painting(lead)||collectionPortrait(lead))+'</span>'+
        '<b class="d1-name"'+(String(d.name).length>17?' data-long':'')+' data-user-text>'+name+'</b>'+
        '<span class="d1-foot"><svg viewBox="0 0 24 24">'+(crests[d.faction]||crests.robots)+'</svg>'+(d.allowed?wins:'Practice only')+'</span>'+
        (rank?'<i class="d1-rank">'+rank+'</i>':'')+(d.active?'<i class="d1-active">Active</i>':'')+'</span></button>'+
      '<details class="d1-more" name="deck-tools"><summary aria-label="Edit, copy or delete '+name+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9.5h5v5H3zM9.5 9.5h5v5h-5zM16 9.5h5v5h-5z"/></svg></summary>'+
        '<div class="d1-tools"><button type="button" data-edit-deck="'+id+'">Edit</button><button type="button" data-copy-deck="'+id+'">Copy</button><button type="button" class="d1-danger" data-delete-deck="'+id+'" aria-expanded="'+!!d.confirming+'">Delete</button></div></details></div>'+
      (d.confirming?'<div class="gd-confirm d1-confirm" role="group" aria-label="Delete '+name+'"><p data-user-text>Delete “'+name+'” from your decks?</p><button type="button" data-cancel-delete>Keep deck</button><button type="button" class="d1-danger" data-confirm-delete="'+id+'">Delete deck</button></div>':'')+
      '</article>'
  }).join('')
  return '<div class="d1-bar"><h2 id="my-decks" data-user-text>'+(ranked?'Ranked by wins':'Saved decks')+'</h2><button type="button" class="d1-new" id="new-deck">New deck</button></div>'+
    (cards?'<div class="d1-grid">'+cards+'</div>':'<p class="d1-empty">No saved decks yet. Build one, or copy a starter below.</p>')
}

export function renderDeckHouse({defs,F,tile,counts,factions,filter,tab,activeName,activeId,activeFaction,activeIcon,mystery,stateLabel,myDecksHTML,house}){
  const {crew=[],team=[],general=null,ring=[],canEdit=true,crewState=()=>'',crewRarity=()=>'',families=[],reserveIds=[]}=house||{}
  const label=id=>factions.find(([key])=>key===id)?.[1]||''
  const short=id=>id==='neutral'?'Shared':label(id).replace(/^The /,'')
  const order=[activeFaction,'neutral',...factions.slice(1).map(([id])=>id)].filter((id,i,all)=>all.indexOf(id)===i)
  const byFamily=crew.some(c=>c.family)
  const factionOfCrew=c=>c.faction||'neutral'
  const reserves=byFamily?crew.filter(c=>isReserve(c,reserveIds)):[]
  const active=reserves.length?crew.filter(c=>!reserves.includes(c)):crew
  const kept=reserves.filter(c=>earned(crewState(c.id)))
  // A signature order belongs to its crew member's family. Retired signatures (`legacy`) and
  // unearned reserve signatures stay out of sight; earned reserves keep their old ones.
  const owner=new Map(crew.flatMap(c=>(c.signatureCardIds||[]).map(card=>[card,c])))
  const ownerOf=d=>owner.get(d.id)||(d.actor&&crew.find(c=>c.id===d.actor))
  const shown=byFamily?defs.filter(d=>!d.legacy||kept.includes(ownerOf(d))&&earned(crewState(d.id))):defs
  const familyOf=d=>{const c=ownerOf(d);return c&&!reserves.includes(c)?c.family||'':''}
  const person=c=>{const s=crewState(c.id);return crewButton(c,s,stateLabel(s),crewRarity(c.id))}
  const factionLink=id=>()=>'<button type="button" class="dl-all" data-catalog-crew="'+id+'" aria-label="See all '+esc(label(id))+' crew in Factions"><span>See all</span>'+chevron+'</button>'
  const familyLink=()=>'<button type="button" class="dl-all" data-view-family><span>View family</span>'+chevron+'</button>'
  const named=[]
  const markup=order.map(id=>{
    const hidden=filter!=='all'&&filter!==id
    const people=active.filter(c=>factionOfCrew(c)===id), cards=shown.filter(d=>F(d)===id&&(!byFamily||!d.legacy))
    // The family catalog has five shared plans per faction. Builder actions
    // belong to crew details and never occupy a collectible or deck slot.
    const plans=byFamily?cards.filter(d=>d.kind==='common'&&d.effect?.handler==='build'):[]
    const orders=cards.filter(d=>!plans.includes(d))
    const names=byFamily?[...new Set(people.map(c=>c.family||''))]:people.length?['']:[]
    const crewShelves=names.map(name=>{
      const members=byFamily?people.filter(c=>(c.family||'')===name):people
      if(!name)return shelf({key:id+'-crew',faction:id,title:short(id)+' crew',count:members.length,hidden,action:factionLink(id),cards:members.map(person).join('')})
      const about=families.find(f=>(f.name||f.family)===name)
      named.push({name,faction:id,species:about?.species||'',play:about?.play||''})
      return shelf({key:id+'-family-'+familyKey(name),faction:id,family:name,title:name,count:members.length,hidden,action:familyLink,cards:members.map(person).join('')})
    }).join('')
    return crewShelves+
     (plans.length?shelf({key:id+'-plans',faction:id,title:short(id)+' building plans',count:plans.length,hidden,action:()=>'',cards:plans.map(d=>tile(d)).join('')}):'')+
     (orders.length?shelf({key:id+'-orders',faction:id,title:short(id)+' orders',count:orders.length,hidden,action:seeAll,cards:orders.map(d=>{
       const html=tile(d), family=familyOf(d)
       return family?html.replace('data-def-info=','data-card-family="'+esc(family)+'" data-def-info='):html
     }).join('')}):'')
  }).join('')+
  // Reserves are grouped by faction so the faction filter keeps working on them.
  order.map(id=>{
    const mine=kept.filter(c=>factionOfCrew(c)===id)
    const oldOrders=shown.filter(d=>d.legacy&&mine.includes(ownerOf(d)))
    return mine.length?shelf({key:id+'-reserve',faction:id,reserve:true,title:short(id)+' reserves',count:mine.length,hidden:filter!=='all'&&filter!==id,action:()=>'',cards:mine.map(person).join('')+oldOrders.map(d=>tile(d)).join('')}):''
  }).join('')
  const browse=byFamily?familyBar(named,filter):''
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
  const lid='<div class="dl-lid" role="group" aria-label="Crew in this deck">'+(king||'')+'<div class="dl-team" style="--n:'+Math.max(3,team.length)+'">'+
      team.map(c=>crewButton(c,'','',crewRarity(c.id))).join('')+'</div></div>'
  const inUse=!total&&!team.length?'':'<section class="d1-case" aria-label="Deck in use"><h2 class="d1-title" data-user-text>'+esc(activeName)+'</h2>'+(team.length?lid:'')+ledger+'</section>'
  const saved=myDecksHTML('',true)
  const mine=saved.includes(deckCaseSlot)?saved.replace(deckCaseSlot,()=>inUse):inUse+saved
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
    '<div class="dc-tabs" role="tablist" aria-label="Deck views"><button type="button" role="tab" id="relay-dc-mytab" aria-controls="relay-dc-my" data-catalog-tab="my"><span class="dl-when-my">My decks</span><span class="dl-when-all">My decks</span></button>'+
      '<i class="dl-hinge" aria-hidden="true"></i><button type="button" role="tab" id="relay-dc-catalogtab" aria-controls="relay-dc-cards" data-catalog-tab="catalog"><span>'+(byFamily?'All cards':'All '+shown.length+' cards')+'</span></button></div>'+
    '<section class="dc-pane dc-catalog-pane" id="relay-dc-cards" aria-labelledby="relay-dc-catalogtab" role="tabpanel"'+(tab==='catalog'?'':' hidden')+'>'+
      '<output class="dc-count dc-sr-only" aria-live="polite" data-live-count></output><div class="dc-scroll" tabindex="0" role="region" aria-label="Browse cards">'+browse+markup+'<p class="dc-empty" hidden>No cards match this faction.</p>'+
      (byFamily?'<div class="dl-none" data-user-text hidden><p></p><button type="button" data-browse-reset>Show every card</button></div>':'')+'</div></section>'+
    '<section class="dc-pane dc-legacy" id="relay-dc-my" aria-labelledby="relay-dc-mytab" role="tabpanel"'+(tab==='my'?'':' hidden')+'><div class="dl-decks">'+mine+'</div></section></section>'
}

function bindFamilies(host){
  const bar=host.querySelector('.dl-browse')
  if(!bar)return
  const select=host.querySelector('select'),region=host.querySelector('.dc-scroll'),none=region.querySelector('.dl-none')
  const chips=[...bar.querySelectorAll('[data-family]')],owned=[...bar.querySelectorAll('[data-owned]')],about=bar.querySelector('.dl-about')
  const sections=[...region.querySelectorAll('.dl-shelf')]
  // Without any collection states (fixed-stat practice) an ownership filter means nothing.
  const tracked=!!region.querySelector('.dl-shelf [data-collection-state=owned],.dl-shelf [data-collection-state=faction-locked],.dl-shelf [data-collection-state=locked]')
  bar.querySelector('.dl-owned').hidden=!tracked
  if(!tracked)chosenOwned='all'
  const apply=()=>{
    const faction=select.value
    chips.forEach(b=>{b.hidden=!!b.dataset.of&&faction!=='all'&&b.dataset.of!==faction})
    if(!chips.some(b=>b.dataset.family===chosenFamily&&!b.hidden))chosenFamily='all'
    chips.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.family===chosenFamily)))
    owned.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.owned===chosenOwned)))
    const picked=chips.find(b=>b.dataset.family===chosenFamily)
    const line=chosenFamily==='all'?'':[picked.dataset.species,picked.dataset.play].filter(Boolean).join('. ')
    if(picked.offsetWidth){
      const strip=picked.parentElement
      if(picked.offsetLeft<strip.scrollLeft||picked.offsetLeft+picked.offsetWidth>strip.scrollLeft+strip.clientWidth)
        strip.scrollLeft=picked.offsetLeft-(strip.clientWidth-picked.offsetWidth)/2
    }
    about.textContent=line
    about.hidden=!line
    let total=0
    sections.forEach(section=>{
      const view=section.querySelector('[data-view-family] span')
      if(view)view.textContent=chosenFamily==='all'?'View family':'All families'
      let count=0,have=0,known=0
      const cards=[...section.querySelectorAll('.dl-row>*')]
      cards.forEach(card=>{
        const state=card.dataset.collectionState
        const inFamily=chosenFamily==='all'||section.dataset.familyShelf===chosenFamily||card.dataset.cardFamily===chosenFamily
        const inOwned=chosenOwned==='all'||(chosenOwned==='yes'?earned(state):state==='locked')
        card.toggleAttribute('data-off',!(inFamily&&inOwned))
        if(inFamily){known++;if(earned(state))have++}
        if(inFamily&&inOwned)count++
      })
      section.hidden=!count||(faction!=='all'&&section.dataset.sectionFaction!==faction)
      const small=section.querySelector('.dl-board small')
      small.textContent=tracked&&chosenOwned==='all'&&!('reserve' in section.dataset)?have+'/'+known:String(count)
      small.setAttribute('aria-label',tracked&&chosenOwned==='all'&&!('reserve' in section.dataset)?have+' of '+known+' collected':count+' shown')
      if(!section.hidden)total+=count
    })
    region.querySelector('.dc-empty').hidden=true
    host.querySelector('.dc-count').textContent=total+(total===1?' card':' cards')
    none.hidden=total>0
    none.querySelector('p').textContent=chosenOwned==='yes'?'Nothing collected here yet. Campaign unlocks more cards.':
      chosenOwned==='no'?'No locked cards here.':'No cards here yet.'
  }
  const change=()=>{apply();region.scrollTop=0;region.dispatchEvent(new Event('scroll'))}
  region.addEventListener('click',e=>{
    const link=e.target.closest('[data-view-family]')
    if(!link)return
    chosenFamily=chosenFamily==='all'?link.closest('[data-family-shelf]').dataset.familyShelf:'all'
    change()
    chips.find(b=>b.dataset.family===chosenFamily).focus({preventScroll:true})
  })
  bar.addEventListener('click',e=>{
    const family=e.target.closest('[data-family]'),own=e.target.closest('[data-owned]')
    if(!family&&!own)return
    if(family)chosenFamily=family.dataset.family
    else chosenOwned=own.dataset.owned
    change()
  })
  none.querySelector('button').addEventListener('click',()=>{
    chosenFamily=chosenOwned='all'
    if(select.value!=='all'){select.value='all';select.dispatchEvent(new Event('change',{bubbles:true}))}
    change()
  })
  // The catalog updates faction visibility on the select before this event bubbles.
  host.addEventListener('change',e=>{if(e.target===select)apply()})
  apply()
}

export function bindDeckHouse(host){
  bindFamilies(host)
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
