import {royalStarter,bindRoyalStarter} from './starter-codex.js';
import {openAccountCollectionUI} from '../progression/account-ui-session.js';
import {firstChallengeFaction} from '../progression/campaign.js';
import {RankedRoom} from '../ranked-online.js';
import {Account} from '../account.js';
import {crewPortrait,fieldVignette} from '../ferry/field.js';
import {crewCard,orderCard} from '../ferry/cards.js';
import {getRarityMeta} from '../rarity.js';
import {mark,dockFace} from '../ferry/harbor.js';
import {lantern} from '../ferry/trimmings.js';

try {
 const settings=JSON.parse(localStorage.getItem('relay.settings.v1')||'{}');
 document.body.classList.toggle('reduced-motion',settings.motion===false);
} catch {}
const localArt=art=>art.replaceAll('href="ferry/','href="../ferry/');
const robot=id=>localArt(crewPortrait(id));
const generals=['Mechanarch','Matriarch','King Briar','Wintermere'];
const generalIds=['mechanarch','matriarch','kingbriar','wintermere'];
const factions=['The Circuit','The Bloom','The Bramblefolk','The Rimebound'];
const fids=['robots','aliens','squirrels','frost'];
const account=new Account();
let cabinet,content,catalog,room;
const root=document.querySelector('#app');
try{
 if(!account.signedIn){
  let fresh=false;
  try{const visit=localStorage.getItem('relay.first-visit-tutorial.v1')
   fresh=visit==='pending'||visit==='tutorial'||!visit&&!localStorage.getItem('relay.settings.v1');}catch{}
  if(fresh)location.replace('../?entry=campaign'+(new URLSearchParams(location.search).get('play')==='ranked'?'&play=ranked':''));
  root.innerHTML=`<div class="body campaign-signin">
   <section class="paper">
    <div class="celebrate scene-0">
     <div class="celebrationhero">${robot('mechanarch')}</div>
     <h1 class="celebrationplate">Campaign</h1>
    </div>
    <p>Choose your starter, earn faction decks, and keep your progress on any device with a Relay account.</p>
    <a href="../?tab=account" class="woodbtn jade">Sign in or create an account</a>
    <a href="../" class="woodbtn">Back to Battle</a>
   </section>
  </div>`;
 }else{
  cabinet=await openAccountCollectionUI({account});
  ({content,catalog}=cabinet);
  room=new RankedRoom({account});
 }
}catch(e){
 const alert=document.createElement('p'),home=document.createElement('a');
 alert.setAttribute('role','alert');alert.id='campaign-error';alert.textContent='Campaign could not open. '+e.message;
 home.href='../';home.textContent='Back to Relay';
 root.replaceChildren(alert,home);
}

if(cabinet){
const [entry,requestedFaction]=location.hash.slice(1).split(':');
const returning=entry==='starter'&&fids.includes(requestedFaction);
let view='starter',candidate=returning?fids.indexOf(requestedFaction):null,chosenReward=null,message='',pending=false,starterEntered=returning;
let trailFaction=entry==='campaign'&&fids.includes(requestedFaction)?requestedFaction:null;
const bt=(text,act,on=true,cl='')=>`<button type="button" class="woodbtn ${on?'jade ':''}${cl}" ${act}>${escape(text)}</button>`;
const go=(s,n,on=true,cl='')=>bt(s,`data-go="${n}"`,on,cl);
const body=(s,c='')=>`<div class="body"><section class="paper ${c}">${s}</section></div>`;
const title=s=>`<h2 class="gtitle">${escape(s)}</h2>`;
const sub=(a,b='')=>`<div class="sub"><h3>${escape(a)}</h3><span>${escape(b)}</span></div>`;
const copy=s=>`<p class="bodycopy">${escape(s)}</p>`;
const ey=s=>`<div class="eyebrow">${escape(s)}</div>`;
const row=(s,t)=>`<div class="row"><span>${escape(s)}</span><strong>${escape(t)}</strong></div>`;
const meter=(a,b)=>`<div class="meter" role="meter" aria-label="Progress" aria-valuemin="0" aria-valuemax="${b}" aria-valuenow="${a}"><i style="width:${Math.min(100,100*a/b)}%"></i></div>`;
const header=()=>`<header class="camphead">
 <button type="button" class="campback" aria-label="Back to ${view==='starter'||view==='campaign'?'Battle':'Campaign'}" data-go="starter">
  <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M19 7L10 16L19 25M11 16H26" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/></svg>
 </button>
 <h1>Campaign</h1>
 <svg aria-hidden="true" class="camp-lamp" viewBox="-21 -22 42 45"><path stroke="#dfaa71" stroke-width="2" d="M0-30V-10"/>${lantern(0,0,1)}</svg>
</header>`;
const band=s=>`<div class="titlebar">${escape(s)}</div>`;
const starterStyles=['Shield & heal','Spread Spores','Rush & flank','Chill & freeze'];
// Suggestions only. A target is saved through the collection service only
// after the player explicitly confirms it. A suggestion never edits a deck.
const ideas={
 robots:['patch','Deploy Patch for 1 energy. End your turn beside a wounded ally to heal them when your next turn starts.'],
 aliens:['wisp','Hit with Vesper, then use Host Rupture on the infected target. Research Wisp for another opening option.'],
 squirrels:['pip','Open with Pip and Dart for 1 energy each. Pip gains a shield after a basic Move. Use it to cover Dart.'],
 frost:['sleet','Start with Flurry or Icicle. Hailstorm chills nearby enemy crew. Icicle hits Chilled targets for 1 extra damage.']
};
function researchSuggestion(s){
 const f=s.campaign?.starterFaction||s.campaign?.owned?.[0],id=ideas[f]?.[0],r=catalog.byId[id];
 return r?.kind==='crew'&&r.collectible&&r.faction===f?r:null;
}
const stamp=(s)=>'<span class="nodeseal"><svg viewBox="0 0 22 22" aria-hidden="true"><circle cx="11" cy="11" r="9" fill="'+(s==='lock'?'#725f46':s==='clear'?'#a9762c':'#237960')+'" stroke="#efd48d" stroke-width="2"/>'+(s==='lock'?'<path d="M8 10V8a3 3 0 0 1 6 0v2" fill="none" stroke="#fff3c7" stroke-width="1.8"/><rect x="6.5" y="10" width="9" height="6.5" rx="1.4" fill="#fff0b7"/>':s==='clear'?'<path d="m6.8 11.3 2.6 2.7 5.8-6.1" fill="none" stroke="#fff2bc" stroke-width="2.4" stroke-linecap="round"/>':'<path d="m8.3 6.6 7.6 4.4-7.6 4.4z" fill="#fff2bc"/>')+'</svg></span>';
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uiNames=['Battle','Decks','Factions'],deckTab=i=>'../?tab='+uiNames[i].toLowerCase();
const tails=()=>`<footer class="dock campaign-dock"><nav class="port-dock camNav" aria-label="Relay screens">
 ${uiNames.map((n,i)=>`<a href="${deckTab(i)}" aria-label="${n}" data-home-tab="${n.toLowerCase()}" ${i===0?'aria-current="page"':''}>${dockFace(n.toLowerCase(),n)}</a>`).join('')}
 </nav></footer>`;
function starterPanel(){
 const f=candidate===null?null:content.factions.find(x=>x.id===fids[candidate]),d=f&&content.assaultPresets.find(x=>x.id===cabinet.campaign().tracks.find(t=>t.faction===f.id)?.deckId),crew=d?.characters.map(id=>content.characters.find(c=>c.id===id)?.name).filter(Boolean)||[];
 const animate=!starterEntered;starterEntered=true;
 return royalStarter({candidate,factions,generals,styles:starterStyles,faction:f,crew,animate,hint:ideas[f?.id]?.[1]});
}
// The original unlock trail still counts two rivals per deck. Mastery is
// optional and includes the starter, which never needs to be earned again.
function routeChooser(v){
 const available=v.tracks.filter(t=>t.mastery);
 if(!available.length)return ey('Choose a rival faction');
 const clears=available.filter(t=>t.mastery.status==='cleared').length;
 return `<nav class="campaign-paths" aria-label="Campaign paths">
  <button type="button" data-go="campaign" ${view==='campaign'?'aria-current="page"':''}>Faction trail</button>
  <button type="button" data-go="mastery" ${view==='mastery'?'aria-current="page"':''}>Mastery <span>${clears} / ${available.length}</span></button>
 </nav>`;
}
const currentBattle=v=>v.active?'<div class="council-active" aria-label="Active Campaign battle">'+bt('Resume battle','data-resume="1"',true)+bt('Abandon battle','data-abandon="1"',false)+'</div>':'';
function mastery(v){
 const rivals=v.tracks.filter(t=>t.mastery);
 if(!rivals.length)return trail(v);
 const id=location.hash.split(':')[1];
 const selected=rivals.find(t=>t.faction===id)||rivals.find(t=>t.mastery.id===v.active?.opponentId)||
  rivals.find(t=>t.mastery.status==='ready')||rivals.find(t=>t.owned)||rivals[0];
 const o=selected.mastery,j=fids.indexOf(selected.faction),locked=o.status==='locked',won=o.status==='cleared';
 const map=content.maps.find(m=>m.id===o.mapId)?.name||o.mapId;
 const choices=rivals.map(t=>{
  const i=fids.indexOf(t.faction),state=t.mastery.status,label=state==='cleared'?'Cleared':state==='ready'?'Ready':'Locked';
  return `<button type="button" class="master-seal scene-${i}" data-go="mastery:${t.faction}" aria-pressed="${selected===t}" aria-label="${escape(factions[i]+', '+label)}">
   <span class="council-figurine">${robot(generalIds[i])}</span>
   <b>${escape(factions[i].replace(/^The /,''))}</b>
   <span class="master-condition">${stamp(state==='cleared'?'clear':state==='ready'?'open':'lock')}${label}</span>
  </button>`;
 }).join('');
 return `<section class="council-trail mastery-trail scene-${j}" aria-label="Faction mastery">
   ${routeChooser(v)}
   <div class="master-rivals" role="group" aria-label="Mastery rivals">${choices}</div>
   <article class="master-brief" aria-labelledby="master-name">
    <div class="master-place">${localArt(fieldVignette(o.mapId))}
      <span class="master-portrait">${robot(o.portrait)}</span>
      <span class="master-meta">${escape(map)} · Normal</span>
    </div>
    <h2 id="master-name">${escape(o.name)}</h2>
    <p>${escape(o.tip)}</p>
   </article>
   <div class="master-challenge">
    ${v.active?currentBattle(v):locked?go('View faction unlock','unlock:'+selected.faction,true,'action'):bt(won?'Replay challenge':'Start challenge','data-rival="'+o.id+'"',true,'action')}
    <p class="council-rule">${v.active?'Finish your current battle first.':locked?'Earn this faction’s deck to open its challenge.':(won?'Mastered':'Optional')+' · Rewards on first qualifying win'}</p>
    <p class="nextbrief" aria-live="polite">${escape(message)}</p>
   </div>
  </section>`;
}
// Campaign progress takes priority over the optional introductory matchup.
// Keep the next-unlock preview and its destination in sync after a refresh.
function trailOptions(v){
 const tracks=v.tracks.filter(t=>t.faction!==v.starterFaction);
 const eligible=tracks.filter(t=>!t.owned);
 const current=tracks.find(t=>t.opponents.some(o=>o.id===v.active?.opponentId));
 const started=eligible.find(t=>t.cleared>0);
 const suggestion=!v.active&&!started&&eligible.length===tracks.length?
  eligible.find(t=>t.faction===firstChallengeFaction(v.starterFaction)&&t.opponents[0]?.status==='ready'):null;
 const next=(current&&!current.owned?current:null)||started||suggestion||eligible[0];
 const selected=tracks.find(t=>t.faction===trailFaction)||current||next||tracks[0];
 return {tracks,selected,suggestion,next};
}
// Browsing the council never changes ownership, rewards, or the selected deck.
function trail(v){
 const {tracks,selected,suggestion,next}=trailOptions(v);
 if(!tracks.length)return '<section class="council-trail council-empty">'+title('The faction trail')+copy('All faction decks are unlocked.')+'</section>';
 trailFaction=selected.faction;
 const j=fids.indexOf(selected.faction),factionName=factions[j],starterName=factions[fids.indexOf(v.starterFaction)],reward=cabinet.rewardChoices().length;
 const choices=tracks.map(t=>{
  const i=fids.indexOf(t.faction),active=t.faction===trailFaction;
  return '<button type="button" class="council-general scene-'+i+' '+(active?'selected':'')+'" data-trail-faction="'+t.faction+'" aria-pressed="'+active+'" aria-label="'+escape(factions[i]+', '+generals[i]+', '+t.cleared+' of '+t.total+' wins'+(t.owned?', deck earned':''))+'"><span class="council-figurine" data-general-id="'+generalIds[i]+'">'+robot(generalIds[i])+'</span><span class="council-platform" aria-hidden="true"></span><span class="council-general-name"><span>The</span><b>'+escape(factions[i].replace(/^The /,''))+'</b></span><span class="council-score">'+(t.owned&&t.cleared<t.total?'Owned':t.cleared+' / '+t.total)+'</span></button>';
 }).join('');
 const pair=selected.opponents.map((o,i)=>{
  const ready=o.status==='ready',clear=o.status==='cleared',owned=o.status==='owned',locked=!ready&&!clear&&!owned,label=ready?(selected===suggestion&&i===0?'Start here':'Play'):clear?'Replay':owned?'Deck earned':'Locked',className=ready?'ready':clear?'cleared':owned?'owned':'locked';
  const glyph=locked?'lock':clear?'clear':owned?'clear':'open';
  return '<button type="button" class="council-rival '+className+'" data-rival-status="'+o.status+'" data-rival-id="'+o.id+'" '+(ready||clear?'data-rival="'+o.id+'"':'disabled')+' aria-label="'+escape(o.name+', '+(clear?'Cleared; replay':label))+'"><span class="council-rival-seal">'+(i+1)+'</span><span class="council-rival-figure" data-portrait-id="'+escape(o.portrait)+'">'+robot(o.portrait)+'</span><span class="council-rival-name">'+escape(o.name.replace(/^The /,''))+'</span><span class="council-rival-action">'+stamp(glyph)+'<span>'+label+'</span></span>'+(clear?'<span class="council-cleared-mark">Cleared</span>':'')+'</button>';
 }).join('');
 const deck=content.assaultPresets.find(x=>x.id===selected.deckId),items=cabinet.snapshot().items;
 const faces=[...new Set(deck?.commonCards||[])].slice(0,3).map((id,i)=>`<span class="council-preview-face card-${i}">${rewardCard(id,items)}</span>`).join('');
 const preview=`<button type="button" class="council-preview" data-preview-faction="${selected.faction}" aria-label="${escape((selected.owned?'Review ':'Preview ')+factionName+' starter deck')}">
   <span class="council-card-stack" aria-hidden="true">${faces}</span><span class="council-preview-label">${selected.owned?'Review deck':'Preview deck'}</span></button>`;
 const unlockButton=reward?'<button type="button" class="council-unlock reward" data-go="rewards"><span>Research reward</span><strong>Claim copies</strong></button>':'<button type="button" class="council-unlock" data-preview="1" aria-label="'+escape(next?'Preview next faction unlock: '+factions[fids.indexOf(next.faction)]:'Review unlocked faction decks')+'"><span>'+(next?'Next faction unlock':'All faction decks earned')+'</span><strong>'+escape(next?factions[fids.indexOf(next.faction)]:'Review faction decks')+'</strong></button>';
 const active=currentBattle(v);
 const pin=cabinet.researchSnapshot(),pinned=catalog.byId[pin.tracked];
 const research=pinned?escape(pinned.name)+' · '+pin.points+'/'+pin.goal:'Pin crew to earn points';
 return `<section class="council-trail scene-${j}" aria-label="Faction trail">
   <div class="council-generals" role="group" aria-label="Choose an opposing faction">
    ${routeChooser(v)}<div class="council-choices">${choices}</div>
   </div>
   <div class="council-route">
    <h2 class="council-title">${escape(factionName)}</h2>
    <p class="council-rule">${selected.owned?'Deck earned. Try its Mastery challenge.':'Defeat both rivals to earn this deck.'}</p>
    <div class="council-rivals" role="group" aria-label="${escape(factionName)} rivals">${pair}</div>
   </div>
   ${active}
   <div class="nextbrief" aria-live="polite">${escape(message)}</div>
   <div class="council-bottom">${preview}${unlockButton}</div>
   <button type="button" class="council-owned research-shortcut" data-go="rewards">
    <span>${starterName?'Your starter · '+escape(starterName):'Crew research'}</span>
    <strong>${research} <span aria-hidden="true">›</span></strong>
   </button>
  </section>`;
}
function unlock(v){
 const id=location.hash.split(':')[1];
 const t=v.tracks.find(t=>t.faction===id&&t.faction!==v.starterFaction)||v.tracks.find(t=>t.faction!==v.starterFaction);
 if(!t)return title('All faction decks unlocked')+go('Return to Campaign','campaign',true,'action');
 const idx=fids.indexOf(t.faction),won=t.owned||t.cleared===2,roster=content.assaultPresets.find(x=>x.id===t.deckId).characters,items=cabinet.snapshot().items;
 const deckName=t.deckName.split(' · ').at(-1);
 return `<div class="celebrate scene-${idx} ${won?'reward-won':'reward-preview'}">
   <div class="celebrationhero">${robot(generalIds[idx])}</div>
   <div class="celebrationplate">${escape(factions[idx])}</div>
  </div>
  ${ey(won?'Faction unlocked':'Faction reward')}
  ${title(deckName+(won?' is yours':' awaits'))}
  ${copy(won?(t.cleared===2?'You defeated both rivals. ':'This faction is already unlocked. ')+generals[idx]+' and this faction’s starting deck are ready in your collection.':'Defeat both rivals to unlock '+generals[idx]+' and this faction’s starting deck.')}
  ${sub('Meet your crew','Deploy energy')}
  <div class="squad">${roster.map(id=>{
    const c=content.characters.find(x=>x.id===id);
    return `<div class="squad-member" aria-label="${escape(c.name)}, ${Number(c.deploymentCost)} energy to deploy">${rewardCard(id,items)}</div>`;
  }).join('')}</div>
  <div class="wonrivals">${t.opponents.map(o=>`<div class="wonrival ${o.status==='cleared'||o.status==='owned'?'cleared':'pending'}">${stamp(o.status==='cleared'||o.status==='owned'?'clear':'lock')}<b>${escape(o.name.replace(/^The /,''))}</b><small>${o.status==='cleared'?'Cleared':o.status==='owned'?'Owned':'Win required'}</small></div>`).join('')}</div>
  <div class="reward-actions">
   ${won&&t.mastery?go('View Mastery challenge','mastery:'+t.faction,true,'action'):''}
   ${go('Return to Campaign','campaign',!won,'action')}
  </div>`;
}
function rewardCard(id,items){
 const c=content.characters.find(x=>x.id===id),order=content.cards.find(x=>x.id===id),entry=c||order;
 if(!entry)return `<span>${escape(catalog.byId[id]?.name||'Card')}</span>`;
 const rarity=getRarityMeta(c?'unit':'card',id)?.label||catalog.byId[id]?.rarity;
 const level=items[id]?.level||0;
 const art=c?crewCard(c,c.deploymentCost,rarity,null,level):orderCard(order,order.energy,rarity,level);
 return `<span class="cardimage ${c?'crewreward':'orderreward'}">${localArt(art)}</span>`;
}
function rewards(){const g=cabinet.rewardChoices()[0],s=cabinet.snapshot(),r=g?.choices.find(x=>x.id===chosenReward)||g?.choices[0],target=s.tracked&&catalog.byId[s.tracked]?.kind==='crew'?s.tracked:null;
 const suggested=!g&&!target&&researchSuggestion(s);
 if(suggested){
  const {stampCost:goal,stampWin:win,stampLoss:loss,researchCopies}=catalog.rules;
  const id=suggested.id,count=researchCopies[suggested.rarity],owned=!!s.items[id];
  const detail=owned?'Earn copies to level up '+suggested.name+'.':
   id==='sleet'?'Sleet can Chill a rival from two hexes away. Add Sleet to a deck after recruitment.':
   'Wisp gives the Bloom another 2-energy opening. Add Wisp to a deck after recruitment.';
  const prompt=ey('Before your next battle')+title('Pin one crew member')+
   copy('Qualifying win +'+win+' points, loss or draw +'+loss+'. Only your first qualifying win per Campaign rival counts.')+
   '<section class="research-delivery research-first" aria-label="Suggested research">'+
   sub('Suggested crew',owned?'OWNED':'RECRUIT')+
   '<div class="research-target">'+rewardCard(id,s.items)+'<div><strong>'+escape(suggested.name)+'</strong><span>'+escape(detail)+'</span></div></div>'+
   row('Research Points',s.stamps+' / '+goal)+meter(s.stamps,goal)+
   copy('At '+goal+' points, earn '+count+' '+suggested.name+' copies.'+(owned?'':' The first recruits '+suggested.name+'.'))+
   bt('Pin '+suggested.name,'data-research-pin="'+escape(id)+'"')+
   '<a class="research-link" href="../?tab=factions">Choose another crew member</a></section>'+
   go('Back to Campaign','campaign',false,'research-back');
  return header()+band('Crew research')+body(prompt)+tails();
 }

 const lead=g?ey('A RESEARCH REWARD IS READY')+title('Choose your copies')+copy('One choice goes into your collection. Choose the card you want to build next.'):'';
 const offers=g?'<div class=rewardset>'+g.choices.map(x=>'<button data-reward="'+x.id+'" class="'+(x.id===r.id?'on':'')+'" aria-pressed="'+(x.id===r.id)+'">'+rewardCard(x.id,s.items)+'<span class=rewardplate>'+x.count+' copies</span></button>').join('')+'</div>'+sub('Selected reward',catalog.byId[r.id].rarity.toUpperCase())+'<div class=tilebox>'+row(catalog.byId[r.id].name,r.count+' copies')+'</div>'+bt('Claim '+catalog.byId[r.id].name,'data-claim="'+g.grantId+'"',true,'action'):ey('RESEARCH PROGRESS')+title(message==='Reward claimed'?'Reward claimed':'The next delivery')+copy('Earn Research Points in qualifying battles.');
 const pin='<section class="research-delivery" aria-label="Research delivery">'+sub('Pinned research','NEXT DELIVERY')+(target?'<div class="research-target">'+rewardCard(target,s.items)+'<div><strong>'+escape(catalog.byId[target].name)+'</strong><span>'+s.stamps+' / '+catalog.rules.stampCost+' Research Points</span>'+meter(s.stamps,catalog.rules.stampCost)+'</div></div>':'<div class="research-empty">'+mark('learn')+'<h3>No crew pinned</h3><p>Open a crew member’s Research tab in Factions.</p><strong>'+s.stamps+' / '+catalog.rules.stampCost+' Research Points</strong>'+meter(s.stamps,catalog.rules.stampCost)+'</div>')+'<a class="research-link" href="../?tab=factions">'+(target?'View crew research':'Choose a crew member')+'</a></section>';
 return header()+band('Research delivery')+body(lead+offers+pin+go('Back to Campaign','campaign',false,'research-back'))+tails();}
function paint(){
 const v=cabinet.campaign(),wanted=location.hash.slice(1).split(':')[0];
 view=wanted==='rewards'?'rewards':v.needsStarter?'starter':wanted==='unlock'?'unlock':
  wanted==='mastery'&&v.tracks.some(t=>t.mastery)?'mastery':'campaign';
 root.dataset.view=view;
 if(view==='starter'){
  const old=root.querySelector('.codex-stage.opening,.codex-stage.waiting');
  if(old&&candidate===null)return;
  root.innerHTML=header()+starterPanel()+tails();bindRoyalStarter(root);
 }else{
  starterEntered=false;
  const route=view==='unlock'?body(unlock(v),'camppaper'):view==='rewards'?null:
   '<div class="body council-body">'+(view==='mastery'?mastery(v):trail(v))+'</div>';
  root.innerHTML=route===null?rewards():header()+route+tails();
 }
 if(message&&!root.querySelector('.nextbrief')){
  const e=document.createElement('span');e.className='sr-only';e.setAttribute('role','status');e.textContent=message;root.append(e);
 }
}
async function goTo(view){
 const restore=root.contains(document.activeElement)&&document.activeElement.dataset.go===view;
 // The caller has already refreshed the account. Use one render so the
 // hash-change listener cannot erase keyboard focus or replay the animation.
 if(location.hash!=='#'+view)history.pushState(null,'','#'+view);
 message='';paint();
 if(restore)Array.from(root.querySelectorAll('[data-go]')).find(b=>b.dataset.go===view)?.focus({preventScroll:true});
}
root.addEventListener('click',async e=>{const el=e.target.closest('button');if(!el||el.disabled||pending)return;const a=el.dataset;if(a.trailFaction&&view==='campaign'){const v=cabinet.campaign(),t=v.tracks.find(t=>t.faction===a.trailFaction&&t.faction!==v.starterFaction);if(!t)return;trailFaction=t.faction;message='';paint();if(e.detail===0)root.querySelector('[data-trail-faction="'+t.faction+'"]')?.focus({preventScroll:true});return;}if(a.pick!==undefined&&view==='starter'){const n=Number(a.pick);if(!Number.isInteger(n)||n<0||n>=fids.length)return;const top=root.querySelector('.body')?.scrollTop||0;candidate=n;paint();const body=root.querySelector('.body');if(body)body.scrollTop=top;if(e.detail===0)root.querySelector('[data-pick="'+n+'"]')?.focus({preventScroll:true});return;}pending=true;try{await cabinet.refresh();
 if(a.trial){
  const v=cabinet.campaign();
  if(view!=='starter'||!v.needsStarter||candidate===null||a.trial!==fids[candidate]||!v.tracks.some(t=>t.faction===a.trial)){
   paint();return;
  }
  // The Back gesture and both in-match exits restore the same unconfirmed pick.
  // The only mutation in this screen is still the separate Confirm action.
  history.replaceState(null,'','#starter:'+a.trial);
  const trial=new URL('../',location.href);
  trial.searchParams.set('starter-trial',a.trial);
  if(new URLSearchParams(location.search).get('play')==='ranked')trial.searchParams.set('play','ranked');
  el.setAttribute('aria-busy','true');location.assign(trial);
 }
 else if(a.go==='starter'){if(view==='starter'||view==='campaign')location.href=deckTab(0);else await goTo('campaign');}
 else if(a.go==='catalog')location.href=deckTab(1);else if(a.go)await goTo(a.go);
 else if(a.confirm){if(view!=='starter'||candidate===null||!fids[candidate])throw Error('Choose your starter faction first.');await cabinet.chooseCampaignStarter(fids[candidate]);candidate=null;if(new URLSearchParams(location.search).get('play')==='ranked')location.href='../?play=ranked';else await goTo('campaign');}
 else if(a.rival){
  if(cabinet.campaign().active){message='Resume or abandon your current battle first.';paint();}
  else{
   el.setAttribute('aria-busy','true');message='Opening your Campaign battle…';
   const brief=root.querySelector('.nextbrief');if(brief)brief.textContent=message;
   let status=await room.status();
   if(status.status!=='matched'&&status.status!=='queued'){
    try{status=await room.start({mode:'campaign',stageId:a.rival});}
    catch(err){status=await room.status();if(status.status!=='matched'&&status.status!=='queued')throw err;}
    // The battle page also handles resumes. Carry one fresh match ID across
    // this tab's navigation so a reload never plays the introduction again.
    if(status.room?.kind==='campaign'&&status.room.stageId===a.rival&&status.room.revision===0){
     try{sessionStorage.setItem('relay.campaign.intro',status.room.id);}catch{}
    }
   }
   room.stop();location.href='../?campaign=battle';
  }
 }
 else if(a.resume)location.href='../?campaign=battle';
 else if(a.abandon){if(globalThis.confirm('Abandon this Campaign battle? You will keep previous wins.')){const status=await room.resume();if(status.status==='matched'&&status.room.kind==='campaign'){if(status.room.phase!=='ended')await room.command({type:'concede'});await room.leave();}room.stop();await cabinet.refresh();message='Battle abandoned.';paint();}}
 else if(a.previewFaction){const v=cabinet.campaign(),track=v.tracks.find(t=>t.faction===a.previewFaction&&t.faction!==v.starterFaction);if(!track)throw Error('That faction is not on your trail.');await goTo('unlock:'+track.faction);}
 else if(a.preview){const {next,tracks}=trailOptions(cabinet.campaign()),track=next||tracks[0];if(!track)throw Error('No campaign faction is available.');await goTo('unlock:'+track.faction);}
 else if(a.reward){chosenReward=a.reward;paint();}
 else if(a.researchPin&&view==='rewards'){
  const s=cabinet.snapshot();
  if(s.tracked||researchSuggestion(s)?.id!==a.researchPin)throw Error('Your research changed. Review the current target.');
  await cabinet.track(a.researchPin);
  message=catalog.byId[a.researchPin].name+' pinned for research.';
  paint();
  root.querySelector('.research-back')?.focus({preventScroll:true});
 }
 else if(a.claim){const g=cabinet.rewardChoices().find(x=>x.grantId===a.claim);if(!g)throw Error('This reward was already claimed.');await cabinet.claim(g.grantId,chosenReward||g.choices[0].id);chosenReward=null;message='Reward claimed';paint();}
 }catch(err){message=err.message;paint();if(!root.querySelector('.nextbrief')){const n=document.createElement('p');n.id='campaign-error';n.setAttribute('role','alert');n.textContent=message;root.prepend(n);}}finally{pending=false;}});
const sync=async()=>{try{await cabinet.refresh();paint();}catch(e){const n=document.createElement('p');n.setAttribute('role','alert');n.textContent=e.message;root.replaceChildren(n);}};
addEventListener('storage',e=>{if(e.key==='relay.account.v1'&&account.read()?.token!==account.session?.token)location.reload();});addEventListener('hashchange',sync);addEventListener('pageshow',sync);addEventListener('focus',sync);paint();

}
