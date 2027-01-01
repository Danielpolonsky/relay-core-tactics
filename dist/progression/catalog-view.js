import {copyRoom} from './collection.js';
import {referenceLevel,referenceStat,referenceHeal,referenceCopies} from './reference-ink.js';
import {evolutionArtHTML,evolutionArtKinds} from './evolution-art.js';
import {ferrySheet,insignia,levelFrameHint,inspectionHarbor,evolutionPrint} from '../ferry/insignia.js';
// A full-page illustrated detail sheet on the ordinary Cards Catalog route.
// All balances, caps and alternatives come from viewItem and real profile transactions.
const cssURL=new URL('../progression-spell-cards.css',import.meta.url).href;
const asset=name=>new URL('../progression-card-assets/'+name,import.meta.url).href;
const esc=x=>String(x??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const factions={neutral:'Neutral',robots:'Circuit',aliens:'Bloom',squirrels:'Bramblefolk',frost:'Rimebound'};
const cap=x=>String(x||'').replace(/^./,c=>c.toUpperCase());
const arrow='<svg class="sp-arrow" aria-hidden="true" viewBox="0 0 30 22"><path d="M1 7h15V1l13 10-13 10v-6H1z" fill="#27882e" stroke="#1b5920"/></svg>';
const linkIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round" d="M9 15l6-6M9 10l-3 3a4 4 0 005.7 5.7l3-3M14 8l3-3a4 4 0 015.7 5.7l-3 3" transform="translate(-2 1)"/></svg>';
const tierMark={common:'<circle cx="8" cy="8" r="5"/>',uncommon:'<path d="M8 2l5 2v4c0 3-3 5-5 6-2-1-5-3-5-6V4z"/>',rare:'<path d="M8 2l6 6-6 6-6-6z"/>',epic:'<path d="M5 2h6l3 6-3 6H5L2 8z"/>',legendary:'<path d="M2 4l4 3 2-5 2 5 4-3-1 9H3Z"/>'};
const branchBrief={
 'sig_patch_up.1.a':"Next Mender heal favors this wounded, adjacent ally.",
 'sig_patch_up.1.b':"After healing a wounded ally, cleanse 1 eligible debuff from them."
};
export const spellUpgradePlan=(v,useWildcards=false)=>{
 const cost=v.copiesRequired,missing=cost==null?0:Math.max(0,cost-v.copiesOwned);
 const offered=cost!=null&&missing>0&&v.wildcardsAvailable>=missing&&!v.requirements?.length;
 const gold=v.goldRequired??0,goldShort=Math.max(0,gold-(v.goldOwned??0));
 return {missing,offered,gold,goldShort,wildcards:offered&&useWildcards?missing:0,ready:v.level>0&&cost!=null&&!v.requirements?.length&&(!missing||offered&&useWildcards)&&!goldShort};
};
const displayRule=t=>String(t||'').replace(/\bBuild a Arc Turret\b/g,'Build an Arc Turret');
const previewRule=t=>{t=String(t||'');if(t.length<=82)return t;const m=t.match(/^.{18,82}?[.!?](?=\s|$)/);if(m)return m[0];return t.slice(0,75).replace(/\s+\S*$/,'')+'…';};
const ruleText=(def,v)=>{
 // Where a rule's numeric semantics are explicit, show the actual level.
 // Other printed descriptions are clearly identified as the base, and verified current
 // stats remain available below, avoiding blind replacement of unrelated numbers.
 if(def?.id==='sig_patch_up'){
   const heal=v.currentStats.find(g=>g.path==='effect.amount')?.value??def.effect.amount;
   return 'Heal a wounded crew ally '+heal+'; at full health, give '+def.effect.fullHealthShield+' more shield.';
 }
 if(v.level>1&&v.growth.some(g=>g.current!=null))return 'Base rule: '+displayRule(def?.text||def?.shortText||'');
 return displayRule(def?.text||def?.shortText||'');
};
const ruleHTML=(def,v,content)=>{
 const text=ruleText(def,v);
 if(def?.effect?.handler==='build'){
  const building=content.buildings?.find(b=>b.id===def.effect.buildingId);
  if(building){
   const hp=v.growth.find(g=>g.path==='building.maxHealth')?.current??building.maxHealth;
   const facts=['Building plan',hp+' HP'+(def.effect.count>1?' each':''),building.fort&&'Provisional art'].filter(Boolean);
   return '<strong>'+esc(facts.join(' · '))+'</strong><br>'+esc(text)+(text.includes(building.text)?'':' '+esc(building.text));
  }
 }
 if(def?.id==='sig_patch_up'&&text.includes('; ')){const [first,...rest]=text.split('; ');return esc(first)+';<br>'+esc(rest.join('; '));}
 return esc(text);
};
const labelFor=(def,g)=>def?.effect?.handler==='heal'&&g.path==='effect.amount'?'Heal':
 ferrySheet()&&g.path==='progression.shieldOnAllySwap'?'Shield for the ally with less shield':g.label;
function installCSS(host){const doc=host.ownerDocument;if(![...doc.querySelectorAll('link[rel=stylesheet]')].some(l=>l.href===cssURL)){const l=doc.createElement('link');l.rel='stylesheet';l.href=cssURL;l.dataset.relaySpellProgress='';doc.head.appendChild(l);}}
function requirementHTML(reqs,catalog){
 return reqs?.length?'<p class="sp-gate">'+reqs.map(g=>linkIcon+' '+esc(catalog.byId[g.id]?.name||g.id)+' Lv '+esc(g.level)).join(' · ')+'</p>':'';
}
function upgradePane(v,def,api,useWild,busy){
 const plan=spellUpgradePlan(v,useWild),locked=v.status==='locked',max=v.status==='max',cost=v.copiesRequired;
 const spec=api.catalog.byId[v.itemId],changed=v.growth.filter(g=>g.next!=null&&g.next!==g.current);
 const rows=(max?v.growth:changed).map(g=>'<div class="sp-stat-row">'+(labelFor(def,g)==='Heal'?'<img src="'+esc(asset('exact-sp-heal.webp'))+'" alt="">':'<span class="sp-stat-dot" aria-hidden="true" data-stat="'+esc(String(labelFor(def,g)).toLowerCase().replace(/[^a-z]+/g,'-'))+'"></span>')+'<strong'+(String(labelFor(def,g)).length>12?' data-long-label':'')+'>'+(labelFor(def,g)==='Heal'?referenceHeal():esc(String(labelFor(def,g)).replace(/^./,x=>x.toUpperCase())))+'</strong><b>'+referenceStat(g.current)+'</b>'+(g.next!=null&&g.next!==g.current?arrow+'<b>'+referenceStat(g.next)+'</b>':'')+'</div>').join('');
 const future=v.growth.flatMap(g=>{const path=spec?.grows?.find(x=>x.path===g.path),i=path?.values?.findIndex((n,i)=>i>=v.level&&n!==g.current);return i>=v.level?[{label:labelFor(def,g),level:i+1,value:path.values[i]}]:[];}).sort((a,b)=>a.level-b.level);
 const pending=v.milestones.find(m=>!m.selectedId&&m.level>v.level);
 const frameNote=levelFrameHint(v.level);
 const next = pending && (!future.length||pending.level<=future[0].level)
   ? 'Next evolution at Lv '+pending.level
   : future.length ? 'Next stat increase at Lv '+future[0].level : 'Stats unchanged at the next level';
 const plateau=ferrySheet()?'<div class="sp-plateau" data-user-text>'+esc(next)+'</div>':'<div class="sp-plateau"><b>No stat increase at this level</b>'+(frameNote?'':'<p>Leveling still advances progress toward future training.</p>')+
  (future.length?'<p>'+esc(future[0].label)+' increases to '+future[0].value+' at Lv '+future[0].level+'.'+'</p>':'')+(pending?'<p>Next evolution at Lv '+pending.level+'.</p>':'')+'</div>';

 let state;
 if(locked)state='<div class="sp-locked-note">This card is not collected.<p>Find its copies in chests, or unlock its faction in Campaign.</p><button data-sp-go-campaign class="sp-jade">Campaign</button></div>';
 else if(v.status==='reference')state='<p class="sp-empty-stat">This card is a reference and does not have its own collection level.</p>';
 else if(max)state='<div class="sp-levels"><b>'+referenceLevel(v.level)+'</b><span>Mastered</span></div>'+rows+'<p class="sp-empty-stat">Maximum level reached.</p>'+researchRow(v,api,busy);
 else state='<div class="sp-levels"><b>'+referenceLevel(v.level)+'</b>'+arrow+'<b>'+referenceLevel(v.level+1)+'</b></div>'+
   frameNote+(rows||plateau)+

   (plan.offered?'<label class="sp-wildcards"><input data-sp-wildcards type="checkbox" '+(useWild?'checked':'')+' '+(busy?'disabled':'')+'> Use '+plan.missing+' wildcard '+(plan.missing===1?'copy':'copies')+' ('+(plan.missing*v.wildcardUnitsPerCopy)+' '+esc(factions[v.wildcardFaction??v.faction])+' units)</label>':'')+
   requirementHTML(v.requirements,api.catalog)+researchRow(v,api,busy);
 return state;
}
// Any owned action card can be the one research target. The server applies the
// same rule and pays the same Research Points as it does for crew.
function researchRow(v,api,busy){
 if(!(v.level>0)||(v.status==='max'&&!v.tracked)||!api.catalog.rules.researchCopies||typeof api.track!=='function')return '';
 const goal=api.catalog.rules.stampCost,n=api.catalog.rules.researchCopies[v.rarity],p=api.snapshot(),points=p.stamps||0;
 const kept=Math.min(n,copyRoom(api.catalog,p,v.itemId)),units=(n-kept)*v.wildcardUnitsPerCopy;
 const payout=[kept&&kept+' '+(kept===1?'copy':'copies'),units&&units+' wildcard units'].filter(Boolean).join(' + ');
 return '<div class="sp-research"><div><b>'+(v.tracked?'Researching this card':'Research')+'</b><small>'+(v.tracked?points+' / '+goal+' points. ':'')+'Every '+goal+' points pays '+payout+'.</small></div><button type="button" data-sp-track class="sp-rule-close" aria-pressed="'+v.tracked+'"'+(busy?' disabled':'')+'>'+(v.tracked?'Unpin':'Pin')+'</button></div>';
}
function copyMeter(v){const cost=v.copiesRequired;return v.level>0&&cost!=null?'<div class="sp-copy-row"><img src="'+esc(asset('exact-sp-copies.webp'))+'" alt=""><div><b>'+referenceCopies(v.copiesOwned,cost)+'</b><div class="sp-meter" role="progressbar" aria-label="Copies toward upgrade" aria-valuemin="0" aria-valuemax="'+cost+'" aria-valuenow="'+Math.min(cost,v.copiesOwned)+'"><i style="width:'+Math.max(0,Math.min(100,100*v.copiesOwned/cost))+'%"></i></div></div></div>':'';}
function upgradeAction(v,api,useWild,busy,message){
 const plan=spellUpgradePlan(v,useWild),label=busy?'Upgrading…':v.requirements.length?'Upgrade gated':plan.ready?'Upgrade':plan.missing&&!plan.wildcards?'Need copies':'Need Gold';
 return '<div class="sp-action-footer sp-upgrade-footer">'+copyMeter(v)+(v.goldRequired!=null?'<div class="sp-gold-row" data-short="'+(plan.goldShort>0)+'">'+insignia('gold')+'<b>'+plan.gold+' Gold</b><small>You have '+(v.goldOwned??0)+'</small></div>':'')+(v.level>0&&v.copiesRequired!=null?'<button type="button" class="sp-jade sp-upgrade" data-sp-upgrade data-art-cta="'+(label==='Upgrade'?'upgrade':'dynamic')+'" '+(!plan.ready||busy?'disabled':'')+'>'+label+'</button>':'')+
 (v.crewId?'<p class="sp-owner">Owner: <button type="button" data-sp-owner>'+linkIcon+esc(api.catalog.byId[v.crewId]?.name||v.crewId)+'</button></p>':'')+
 (message?'<p role="status" class="sp-message">'+esc(message)+'</p>':'')+'</div>';
}
function branchArt(v,c,def,face,peer){
 if(ferrySheet())return evolutionPrint(c,evolutionArtKinds(c),c.id.endsWith('.b')?1:0);
 if(v.itemId==='sig_patch_up'&&c.id==='sig_patch_up.1.a')return '<img src="'+esc(asset('triage.webp'))+'" alt="">';
 if(v.itemId==='sig_patch_up'&&c.id==='sig_patch_up.1.b')return '<img src="'+esc(asset('clean-stitch.webp'))+'" alt="">';
 // Explanatory semantic art is keyed to the actual authored effect.
 return evolutionArtHTML(c,v.faction,c.id.endsWith('.b')?1:0,peer);
}
function evolutionPane(v,def,api,m,choiceId,face,busy,inspect){
 if(!m)return '<p class="sp-empty-stat">This card has no evolution choices.</p>';
 if(inspect){const chosen=m.choices.find(c=>c.id===choiceId);return '<section class="sp-rule-detail" aria-label="Full evolution rule"><h3>'+esc(chosen?.name||'Evolution')+'</h3><p>'+esc(chosen?.summary||'')+'</p><button type="button" data-sp-close-rule class="sp-rule-close">Back to choices</button></section>';}
 const branches=m.choices.map(c=>{
 const linked=c.linkedRequirements?.length?'<p class="sp-pair" data-met="'+c.linkedRequirements.every(g=>g.met)+'">'+c.linkedRequirements.map(g=>linkIcon+' '+esc(g.itemName||g.id)+' Lv '+g.level+(g.met?'':' (Lv '+g.currentLevel+')')).join('<br>')+'</p>':'';
 const pressed=c.id===choiceId,canChoose=c.ready&&!c.disabled;
 const hint=pressed?(c.active?'Chosen':canChoose?'Selected':'Previewing'):(canChoose?'Tap to select':'Tap to preview');
 const note=c.active?(pressed?'':'Chosen'):c.disabled?'Unavailable':v.level<m.level?'':!c.ready&&m.selectedId?'Another branch chosen':c.requirements?.length&&!c.linkedRequirements?.length?'Paired card gate':'';
 return '<button type="button" class="sp-choice" aria-pressed="'+pressed+'" data-sp-choice="'+esc(c.id)+'" '+(busy?'disabled':'')+'><div class="sp-branch-art" data-side="'+(m.choices.indexOf(c)+1)+'">'+branchArt(v,c,def,face,m.choices[0])+'</div><strong>'+esc(c.name)+'</strong>'+linked+'<span class="sp-summary"'+((branchBrief[c.id]||c.summary).length>47?' data-long-text':'')+' title="'+esc(c.summary)+'">'+esc(branchBrief[c.id]||previewRule(c.summary))+'</span><span class="sp-read-hint">'+hint+'</span>'+(note?'<span class="sp-branch-note">'+esc(note)+'</span>':'')+'</button>';
 }).join('');
 return '<div class="sp-milestones" role="group" aria-label="Evolution milestones">'+v.milestones.map(x=>'<button type="button" class="sp-level-pill" data-sp-milestone="'+esc(x.id)+'" aria-pressed="'+(x.id===m.id)+'" aria-label="'+esc(x.name+', level '+x.level+(x.selectedId?', chosen':x.ready?', ready':''))+'">'+referenceLevel(x.level)+(x.selectedId?'<span class="sp-mini-check" aria-hidden="true">✓</span>':'')+'</button>').join('')+'</div>'+
 '<p class="sp-choose-caption">'+(m.needsReselection?'Level saved. Choose a new family evolution.':m.selectedId?'Evolution at Lv '+m.level:v.level<m.level?'Unlock at Lv '+m.level:'Choose an evolution at Lv '+m.level+':')+'</p><div class="sp-branches" role="group" aria-label="Evolution alternatives">'+branches+'</div>';
}
function evolveAction(v,m,choiceId,busy,message){
 if(!m)return '';
 const selected=m.choices.find(c=>c.id===choiceId),ready=selected?.ready&&!selected.disabled&&!busy;
 const label=busy?'Choosing…':selected?.active?'Chosen':selected?.disabled?'Unavailable':'Choose';
 const why=selected?.active?'Already chosen':selected?.disabled?'Unavailable':v.level<m.level?'Unlock at level '+m.level:selected?.requirements?.length?'Paired level gate not met':!selected?.ready?'Select an available branch':'Confirm selected evolution';
 return '<div class="sp-action-footer">'+
 '<button type="button" class="sp-jade sp-choose" data-sp-evolve data-art-cta="'+(label==='Choose'?'choose':'dynamic')+'" aria-label="'+esc(why)+'" title="'+esc(why)+'" '+(!ready?'disabled':'')+'>'+label+'</button>'+(choiceId?'<button type="button" data-sp-read-rule class="sp-read-rule">Read full rule</button>':'')+(message?'<p role="status" class="sp-message">'+esc(message)+'</p>':'')+'</div>';
}
function finishSpellSheet(root,v,target){
 if(!ferrySheet())return;
 // One scroll surface for the whole entry. The card, rule and upgrade
 // controls move together, leaving the return button and dock reachable.
 root.dataset.fdLand=v.faction||'neutral';
 const hero=root.querySelector('.sp-hero');
 hero.insertAdjacentHTML('afterbegin',inspectionHarbor());
 root.querySelector('.sp-paper').prepend(hero);
 root.querySelector('.sp-rarity').after(root.querySelector('.sp-info h2'));
 if(v.status!=='locked'){
  const cardInfo=root.querySelector('.sp-info'),footer=root.querySelector('.sp-upgrade-footer');
  const info=[!v.crewId&&'Any crew',target].filter(Boolean);
  if(info.length)cardInfo.insertAdjacentHTML('beforeend','<div class="fd-reach" data-user-text>'+esc(info.join(' · '))+'</div>');
  if(footer?.querySelector('.sp-copy-row')){
   const owner=footer.querySelector('.sp-owner');
   if(owner)root.querySelector('.sp-scroll').append(owner);
   root.querySelector('.sp-dock').before(footer);
  }
 }
 // Titles and branch selectors must not contain another focusable control.
 // The full text of each rule still supports the game's glossary.
 root.querySelectorAll('h1,h2,.sp-rarity,button,.sp-stat-row,.sp-copy-row').forEach(el=>el.setAttribute('data-user-text',''));
 for(const key of ['heal','copies']){
  for(const img of root.querySelectorAll('img[src$="exact-sp-'+key+'.webp"]'))img.outerHTML=insignia(key);
 }
}
export function mountSpellDetail(host,api,{id,target='',onBack=()=>{},onCrew=()=>{},onNavigate=()=>{},faceHTML='',dockHTML='',initialTab='upgrade',onChanged=()=>{}}={}){
 if(!host||!api||!id||!api.catalog.byId[id])return ()=>{};
 installCSS(host);
 const def=api.content.cards?.find(c=>c.id===id),root=host.ownerDocument.createElement('section');root.className='spell-progression-page';root.setAttribute('aria-label','Card progression');host.replaceChildren(root);
 let tab=initialTab==='evolution'?'evolution':'upgrade',milestone=null,choice=null,wild=false,busy=false,disposed=false,message='',inspect=false;
 const face=()=>typeof faceHTML==='function'?faceHTML(def):faceHTML;
 function render(revealPanel=false){
  if(disposed)return;
  const v=api.view(id);if(!v){root.textContent='Card unavailable';return;}
  // Uncollected catalog entries are mystery silhouettes. Never render their
  // actual card name, rules, evolution names or named owner as a spoiler.
  if(v.status==='locked'){
   root.dataset.mystery='true';
   root.innerHTML='<header class="sp-decks-header"><img class="sp-header-art" src="'+esc(asset('decks-header.webp'))+'" alt="" fetchpriority="high"><h1 class="sp-sr">Decks</h1><button class="sp-back" type="button" data-sp-back aria-label="Back to Card Catalog"></button></header><div class="sp-hero"><div class="sp-face">'+face()+'</div></div><div class="sp-paper"><div class="sp-info"><h2 data-short-title>'+esc(v.discoveryCopies?v.name:'Locked card')+'</h2><span class="sp-rarity" data-tier="'+esc(v.rarity)+'">'+esc(cap(v.rarity)+' · '+(factions[v.faction]||v.faction))+'</span><p class="sp-rule">'+esc(def?.energy??'')+' energy · Not collected</p></div><div class="sp-panel-body" data-pane="mystery"><div class="sp-scroll" role="region" aria-label="How to collect this card"><div class="sp-locked-note"><h3>Discover this card</h3><p>'+(v.crewId?'Unlock its crew member. This card joins your collection at the same time.':'Find '+v.discoveryRequired+' copies in chests to unlock it. Daily gifts, challenges and battle wins all pay chest rolls.')+'</p>'+(v.discoveryRequired?'<div class="sp-found"><b>'+v.discoveryCopies+' / '+v.discoveryRequired+' found</b><div class="sp-meter" role="progressbar" aria-label="Copies toward unlock" aria-valuemin="0" aria-valuemax="'+v.discoveryRequired+'" aria-valuenow="'+v.discoveryCopies+'"><i style="width:'+100*v.discoveryCopies/v.discoveryRequired+'%"></i></div></div>':'')+'</div></div><div class="sp-action-footer sp-upgrade-footer"><button type="button" data-sp-go-campaign class="sp-jade">Campaign</button>'+(v.crewId?'<button type="button" data-sp-owner class="sp-rule-close">Find related crew</button>':'')+'</div></div></div><div class="sp-dock">'+dockHTML+'</div>';
   finishSpellSheet(root,v,target);
   return;
  }
  delete root.dataset.mystery;
  const m=v.milestones.find(x=>x.id===milestone)||v.milestones.find(x=>!x.selectedId)||v.milestones.at(-1);
  milestone=m?.id||null;
  const c=m?.choices.find(x=>x.id===choice)||m?.choices.find(x=>x.active)||m?.choices.find(x=>x.ready)||m?.choices[0];choice=c?.id||null;
  const focus=root.ownerDocument.activeElement,focusKey=focus?.dataset?.spTab||focus?.dataset?.spMilestone||focus?.dataset?.spChoice;
  const scrollSurface=ferrySheet()?'.sp-paper':'.sp-scroll';
  const scroll=root.querySelector(scrollSurface)?.scrollTop||0;
  root.innerHTML='<header class="sp-decks-header"><img class="sp-header-art" src="'+esc(asset('decks-header.webp'))+'" alt="" fetchpriority="high"><h1 class="sp-sr">Decks</h1><button class="sp-back" type="button" data-sp-back aria-label="Back to Card Catalog"></button></header><div class="sp-hero"><div class="sp-face">'+face()+'</div></div><div class="sp-paper"><div class="sp-info"><h2'+(String(v.name).length<=10?' data-short-title':'')+'>'+esc(v.name)+'</h2><span class="sp-rarity" data-tier="'+esc(v.rarity)+'"><i aria-hidden="true"><svg viewBox="0 0 16 16">'+(tierMark[v.rarity]||tierMark.common)+'</svg></i>'+esc(cap(v.rarity)+' · '+(factions[v.faction]||v.faction))+'</span><p class="sp-rule">'+ruleHTML(def,v,api.content)+'</p></div><div class="sp-tabs" data-active-tab="'+tab+'" role="tablist" aria-label="Card progression"><button type="button" role="tab" data-sp-tab="upgrade" aria-selected="'+(tab==='upgrade')+'" id="sp-tab-upgrade" aria-controls="sp-panel">Upgrade</button><button type="button" role="tab" data-sp-tab="evolution" aria-selected="'+(tab==='evolution')+'" id="sp-tab-evolution" aria-controls="sp-panel">Evolution</button></div><div class="sp-panel-body" data-pane="'+tab+'"><div class="sp-scroll" id="sp-panel" role="tabpanel" aria-labelledby="sp-tab-'+tab+'">'+(tab==='upgrade'?upgradePane(v,def,api,wild,busy):evolutionPane(v,def,api,m,choice,face(),busy,inspect))+'</div>'+(tab==='evolution'?(inspect?'':evolveAction(v,m,choice,busy,message)):upgradeAction(v,api,wild,busy,message))+'</div></div><div class="sp-dock">'+dockHTML+'</div>';
  finishSpellSheet(root,v,target);
  root.querySelector(scrollSurface).scrollTop=inspect&&!ferrySheet()?0:scroll;
  if(ferrySheet()&&(revealPanel||focusKey))root.querySelector('.sp-panel-body').scrollIntoView({block:'nearest'});
  if(focusKey){const target=[...root.querySelectorAll('[data-sp-tab],[data-sp-milestone],[data-sp-choice]')].find(x=>[x.dataset.spTab,x.dataset.spMilestone,x.dataset.spChoice].includes(focusKey));target?.focus({preventScroll:true});}
 }
 async function mutate(fn,success){if(busy||disposed)return;busy=true;message='';render();try{await fn();wild=false;message=success;try{onChanged(id);}catch{}}catch(err){message=err?.message||'Change was not saved. Try again.';}finally{busy=false;render();}}
 root.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||!root.contains(b))return;
 const v=api.view(id);
 if(b.hasAttribute('data-sp-back')){onBack();return;}
 if(b.dataset.homeTab){onNavigate(b.dataset.homeTab);return;}
 if(b.hasAttribute('data-sp-owner')){if(v.crewId)onCrew(v.crewId);return;}
 if(b.hasAttribute('data-sp-go-campaign')){api.toCampaign?.();return;}
 if(b.dataset.spTab){tab=b.dataset.spTab;message='';inspect=false;render(true);return;}
 if(b.dataset.spMilestone){milestone=b.dataset.spMilestone;choice=null;message='';inspect=false;render();return;}
 if(b.dataset.spChoice){choice=b.dataset.spChoice;inspect=false;render();return;}
 if(b.hasAttribute('data-sp-read-rule')){inspect=true;render();root.querySelector('[data-sp-close-rule]')?.focus({preventScroll:true});return;}
 if(b.hasAttribute('data-sp-close-rule')){inspect=false;render();root.querySelector('[data-sp-read-rule]')?.focus({preventScroll:true});return;}
 if(busy)return;
  if(b.hasAttribute('data-sp-track')){mutate(()=>api.track(v.tracked?null:id),v.tracked?'Unpinned.':'Pinned for research.');return;}
  if(b.hasAttribute('data-sp-upgrade')){const p=spellUpgradePlan(v,wild);if(p.ready)mutate(()=>api.upgrade(id,p.wildcards),'Upgraded to Lv '+(v.level+1)+'.');}
 if(b.hasAttribute('data-sp-evolve')){const c=v.evolutions.find(x=>x.id===choice);if(c?.ready&&!c.disabled)mutate(()=>api.evolve(id,c.id),c.name+' chosen.');}
 });
 root.addEventListener('change',e=>{if(e.target.hasAttribute('data-sp-wildcards')){wild=e.target.checked;render();}});
 render();
 return ()=>{disposed=true;root.remove();};
}
