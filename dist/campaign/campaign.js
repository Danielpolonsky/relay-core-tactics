import {canTrain} from '../progression/family-economy.js';
import {royalStarter,bindRoyalStarter} from './starter-codex.js';
import {openAccountCollectionUI} from '../progression/account-ui-session.js';
import {firstChallengeFaction,factionKit} from '../progression/campaign.js';
import {RankedRoom} from '../ranked-online.js';
import {Account} from '../account.js';
import {graduated,battlesPlayed} from '../training-save.js';
import {crewPortrait,fieldVignette} from '../ferry/field.js';
import {crewCard,orderCard} from '../ferry/cards.js';
import {getRarityMeta} from '../rarity.js';
import {mark,dockFace,moreButton,wireMore} from '../ferry/harbor.js';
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
 if(account.signedIn && localStorage.getItem('relay.first-route.v1:'+account.name.toLowerCase())==='on'
    && !graduated()){
  location.replace('../?entry=campaign')
 }else if(!account.signedIn){
  const visit=localStorage.getItem('relay.first-visit-tutorial.v1');
  if((!visit||visit==='pending'||visit==='tutorial')&&!graduated()){
   location.replace('../?entry=campaign');
  }else{
   const {openCampaignSession}=await import('./session.js');
   const local=await openCampaignSession();
   if(local.accountScope!=='guest')throw Error('Account changed. Reload Campaign.');
   ({content,catalog}=local);
   const c=local.cabinet;
   cabinet={...c,track:id=>c.dispatch({type:'track',id}),
    claim:(grantId,choiceId)=>c.dispatch({type:'claim',grantId,choiceId}),
    researchSnapshot:()=>{const s=c.snapshot();return {tracked:s.tracked,points:s.stamps,goal:catalog.rules.stampCost}}};
  }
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
let trailFaction=null,trailStop=null;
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
 aliens:['wisp','Hit with Vesper, then use Host Rupture on the infected target. Watch for Wisp in chests for another opening option.'],
 squirrels:['pip','Open with Pip and Dart for 1 energy each. Pip gains a shield after a basic Move. Use it to cover Dart.'],
 frost:['sleet','Start with Flurry or Icicle. Hailstorm chills nearby enemy crew. Icicle hits Chilled targets for 1 extra damage.']
};
function guestResearchRows(s){
 return Object.keys(s.items).map(id=>catalog.byId[id])
  .filter(r=>r?.collectible&&r.kind!=='general'&&canTrain(r))
  .sort((a,b)=>a.name.localeCompare(b.name,'en')||a.id.localeCompare(b.id,'en'));
}
function researchChoice(s){
 if(account.signedIn)return '<a class="research-link" href="../?tab=factions">'+(s.tracked?'View crew':'Choose another card')+'</a>';
 const rows=guestResearchRows(s).filter(r=>r.id!==s.tracked);
 if(!rows.length)return '';
 const options=rows.map(r=>'<option value="'+escape(r.id)+'">'+escape(r.name)+' · '+escape(r.kind)+'</option>').join('');
 return '<details class="research-picker"><summary>Choose another card</summary>'+
  '<label>Owned cards<select data-research-card>'+options+'</select></label>'+
  bt('Pin selected card','data-pin-guest="1"')+'</details>';
}
function researchSuggestion(s){
 // Research trains owned cards only, so suggest a crew member already here.
 const f=s.campaign?.starterFaction||s.campaign?.owned?.[0],own=id=>s.items[id]&&catalog.byId[id]?.kind==='crew'&&catalog.byId[id].faction===f;
 const id=[ideas[f]?.[0],...Object.keys(s.items)].find(own);
 return id?catalog.byId[id]:null;
}
const stamp=(s)=>'<span class="nodeseal"><svg viewBox="0 0 22 22" aria-hidden="true"><circle cx="11" cy="11" r="9" fill="'+(s==='lock'?'#725f46':s==='clear'?'#a9762c':'#237960')+'" stroke="#efd48d" stroke-width="2"/>'+(s==='lock'?'<path d="M8 10V8a3 3 0 0 1 6 0v2" fill="none" stroke="#fff3c7" stroke-width="1.8"/><rect x="6.5" y="10" width="9" height="6.5" rx="1.4" fill="#fff0b7"/>':s==='clear'?'<path d="m6.8 11.3 2.6 2.7 5.8-6.1" fill="none" stroke="#fff2bc" stroke-width="2.4" stroke-linecap="round"/>':'<path d="m8.3 6.6 7.6 4.4-7.6 4.4z" fill="#fff2bc"/>')+'</svg></span>';
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uiNames=['Battle','Decks','Factions'],deckTab=i=>'../?tab='+uiNames[i].toLowerCase();
const tails=()=>`<footer class="dock campaign-dock"><nav class="port-dock camNav lr-dock" aria-label="Relay screens">
 ${uiNames.map((n,i)=>`<a class="lr-place" href="${deckTab(i)}" aria-label="${n}" data-home-tab="${n.toLowerCase()}">${dockFace(n.toLowerCase(),n)}</a>`).join('')}
 ${moreButton(true)}</nav></footer>`;
function starterPanel(){
 const f=candidate===null?null:content.factions.find(x=>x.id===fids[candidate]),kit=f&&factionKit(content,f.id),crew=kit?.crew.map(id=>content.characters.find(c=>c.id===id)?.name).filter(Boolean)||[];
 const animate=!starterEntered;starterEntered=true;
 return royalStarter({candidate,factions,generals,styles:starterStyles,faction:f,crew,orders:kit?.orders.map(id=>content.cards.find(c=>c.id===id).name),animate,hint:ideas[f?.id]?.[1]});
}
const currentBattle=v=>v.active?'<div class="council-active" aria-label="Active Campaign battle">'+bt('Resume battle','data-resume="1"',true)+bt('Abandon battle','data-abandon="1"',false)+'</div>':'';
const short=s=>s.replace(/^The /,'');
const levels={'very-easy':'Very easy',easy:'Easy',standard:'Normal'};
const stops=t=>[...t.opponents,t.mastery].filter(Boolean);
// Open the map at the current battle, then an unfinished trail, then the
// suggested opening. Once every deck is earned, look for a Mastery rival.
function openingRegion(v){
 const holds=t=>stops(t).some(o=>o.id===v.active?.opponentId);
 const eligible=v.tracks.filter(t=>!t.owned);
 return v.tracks.find(holds)||eligible.find(t=>t.cleared>0)||
  eligible.find(t=>t.faction===firstChallengeFaction(v.starterFaction))||eligible[0]||
  v.tracks.find(t=>t.mastery?.status==='ready')||v.tracks[0];
}
function selection(v){
 const track=v.tracks.find(t=>t.faction===trailFaction)||openingRegion(v),all=stops(track);
 const stop=all.find(o=>o.id===trailStop)||all.find(o=>o.id===v.active?.opponentId)||
  all.find(o=>o.status==='ready')||all.at(-1);
 return {track,stop};
}
// The hash names the region and the Mastery stop. It survives a reload and the
// return from a battle, without adding a Back step for every tap on the map.
function choose(track,stop=null){
 trailFaction=track.faction;trailStop=stop?.id||null;message='';
 history.replaceState(history.state,'',(stop?.mastery?'#mastery:':'#campaign:')+track.faction);
}
const places={4:[[14,100],[38,0],[62,100],[86,0]],3:[[18,100],[50,0],[82,100]],2:[[29,100],[71,0]]};
function regionButton(v,t,selected){
 const i=fids.indexOf(t.faction),done=t.mastery?.status==='cleared';
 const state=done?'Mastered':t.faction===v.starterFaction?'Starter':t.owned?'Owned':t.cleared+' / '+t.total;
 const spoken=t.owned?state+(done||t.faction===v.starterFaction?'':', deck earned'):t.cleared+' of '+t.total+' rivals defeated';
 return `<button type="button" class="region scene-${i}" data-trail-faction="${t.faction}" aria-pressed="${selected}" aria-label="${escape(factions[i]+', '+spoken)}">
  <span class="region-window">${robot(generalIds[i])}</span>
  <span class="region-plate"><b>${escape(short(factions[i]))}</b><small>${state}</small></span>
 </button>`;
}
// Rivals skipped by owning the deck never appear as unfinished stops.
function routeMap(v,track,selected){
 const name=factions[fids.indexOf(track.faction)],starter=track.faction===v.starterFaction;
 const nodes=track.opponents.filter(o=>o.status!=='owned').map(o=>({o,done:o.status==='cleared'}));
 nodes.push({deck:true,done:track.owned});
 if(track.mastery)nodes.push({o:track.mastery,done:track.mastery.status==='cleared'});
 const at=places[nodes.length],faces=[...new Set(content.assaultPresets.find(x=>x.id===track.deckId)?.commonCards||[])].slice(0,3);
 const items=cabinet.snapshot().items;
 const leg=(i)=>{const [x,y]=at[i],[u,w]=at[i+1],m=(x+u)/2;return `M${x} ${y}C${m} ${y} ${m} ${w} ${u} ${w}`;};
 const path=nodes.slice(1).map((n,i)=>`<path class="bed" d="${leg(i)}"/><path class="${nodes[i].done?'walked':''}" d="${leg(i)}"/>`).join('');
 const list=nodes.map((n,i)=>{
  const style=`style="left:${at[i][0]}%;top:${at[i][1]}%"`;
  if(n.deck)return `<li ${style}><button type="button" class="stop stop-deck council-preview ${n.done?'cleared':''}" data-preview-faction="${track.faction}" aria-label="${escape((track.owned?'Review ':'Preview ')+name+' starter deck'+(track.owned?', earned':''))}">
    <span class="stop-face" aria-hidden="true"><span class="deck-fan">${faces.map(id=>`<span>${rewardCard(id,items)}</span>`).join('')}</span></span>
    <span class="stop-seal">${stamp(n.done?'clear':'lock')}</span><span class="stop-name">${starter?'Your deck':n.done?'Deck earned':'Deck reward'}</span></button></li>`;
  const {o}=n,active=v.active?.opponentId===o.id;
  const label=active?'In battle':o.status==='cleared'?'Cleared':o.status==='ready'?'Ready':'Locked';
  return `<li ${style}><button type="button" class="stop ${o.status} ${o.mastery?'stop-mastery':''}" data-stop="${o.id}" ${o.mastery?'data-go="mastery"':''} data-rival-status="${o.status}" aria-pressed="${o===selected}" aria-label="${escape((o.mastery?'Mastery':'Rival '+(track.opponents.indexOf(o)+1))+', '+o.name+', '+label)}">
    <span class="stop-face" data-portrait-id="${escape(o.portrait)}">${robot(o.portrait)}</span>
    <span class="stop-seal">${stamp(o.status==='cleared'?'clear':o.status==='ready'?'open':'lock')}</span>
    <span class="stop-name">${active?'In battle':o.mastery?'Mastery':escape(short(o.name))}</span></button></li>`;
 }).join('');
 const note=track.owned?(starter?'Your starter faction':'Deck earned'):track.cleared+' of '+track.total+' rivals defeated';
 return `<section class="region-map scene-${fids.indexOf(track.faction)}" aria-labelledby="region-name">
  <header class="region-head"><h2 id="region-name">${escape(name)}</h2><span>${note}</span></header>
  <div class="region-ground"><div class="region-track"><svg class="region-road" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${path}</svg>
  <ol>${list}</ol></div></div>
 </section>`;
}
function briefing(v,track,o){
 const n=track.opponents.indexOf(o),ready=stops(track).find(x=>x.status==='ready');
 const map=content.maps.find(m=>m.id===o.mapId)?.name||o.mapId;
 const crew=(content.assaultPresets.find(x=>x.id===o.deckId)?.characters||[]).map(id=>content.characters.find(c=>c.id===id)).filter(Boolean);
 const locked=o.status==='locked',won=o.status==='cleared',active=everyStop(v).find(x=>x.id===v.active?.opponentId);
 const goal=v.active?'Current battle: '+(active?.name||'Campaign')+'.':
  locked?(o.mastery?'Earn this faction’s deck to open its Mastery challenge.':'Defeat '+track.opponents[n-1].name.replace(/^The/,'the')+' first.'):
  o.status==='owned'?'You already own this deck.':
  won?(o.researchPaid===true||!account.signedIn?'Research already earned.':'First qualifying win earns Research.'):
  o.mastery?'Optional · First qualifying win earns Research.':
  n===track.opponents.length-1?'Win for the deck and qualify for Research.':'Win for Research. Beat both rivals for the deck.';
 const action=v.active?currentBattle(v):locked&&ready?bt('Go to '+short(ready.name),'data-stop="'+ready.id+'"',false,'action'):
  o.status==='ready'||won?bt(won?'Replay battle':o.mastery?'Start challenge':'Start battle','data-rival="'+o.id+'"',true,'action'):'';
 return `<article class="rival-brief ${o.status}" aria-labelledby="rival-name">
  <div class="rival-window">${localArt(fieldVignette(o.mapId))}<span class="rival-portrait">${robot(o.portrait)}</span></div>
  <div class="rival-copy">
   <p class="rival-kicker">${o.mastery?'Mastery challenge':'Rival '+(n+1)+' of '+track.total}</p>
   <h2 id="rival-name">${escape(o.name)}</h2>
   <p class="rival-meta">${escape(map)} · ${levels[o.difficulty]||escape(o.difficulty)}</p>
  </div>
  <p class="rival-tip">${escape(o.tip)}</p>
  <ul class="rival-crew" aria-label="Rival crew">${crew.map(c=>`<li>${robot(c.id)}<span>${escape(c.name)}</span></li>`).join('')}</ul>
  <div class="rival-actions">${action}<p class="nextbrief" aria-live="polite">${escape(message)}</p><p class="rival-goal">${escape(goal)}</p></div>
 </article>`;
}
const everyStop=v=>v.tracks.flatMap(stops);
// Browsing the map never changes ownership, rewards, or the selected deck.
function campaignMap(v){
 const {track,stop}=selection(v);trailFaction=track.faction;
 const reward=cabinet.rewardChoices().length,pin=cabinet.researchSnapshot(),pinned=catalog.byId[pin.tracked];
 const research=reward?'Claim copies':pinned?escape(pinned.name)+' · '+pin.points+'/'+pin.goal:'Pin a card to earn points';
 return `<section class="campaign-map" aria-label="Campaign map">
  <nav class="regions campaign-paths" aria-label="Factions">${v.tracks.map(t=>regionButton(v,t,t===track)).join('')}</nav>
  ${routeMap(v,track,stop)}
  ${briefing(v,track,stop)}
  <button type="button" class="research-shortcut ${reward?'reward':''}" data-go="rewards">
   <span>${reward?'Reward ready':'Research'}</span><strong>${research} <span aria-hidden="true">›</span></strong>
  </button>
 </section>`;
}
function unlock(v){
 const id=location.hash.split(':')[1];
 const t=v.tracks.find(t=>t.faction===id)||v.tracks.find(t=>t.faction!==v.starterFaction);
 if(!t)return title('All faction decks unlocked')+go('Return to Campaign','campaign',true,'action');
 const idx=fids.indexOf(t.faction),won=t.owned||t.cleared===2,items=cabinet.snapshot().items;
 const kit=factionKit(content,t.faction),roster=kit.crew.filter(id=>!won||items[id]);
 const orders=kit.orders.filter(id=>!won||items[id]).map(id=>content.cards.find(c=>c.id===id).name);
 const deckName=t.deckName.split(' · ').at(-1);
 return `<div class="celebrate scene-${idx} ${won?'reward-won':'reward-preview'}">
   <div class="celebrationhero">${robot(generalIds[idx])}</div>
   <div class="celebrationplate">${escape(factions[idx])}</div>
  </div>
  ${ey(won?'Faction unlocked':'Faction reward')}
  ${title(deckName+(won?' is yours':' awaits'))}
  ${copy(won?(t.faction===v.starterFaction?'You began your Campaign with this faction. ':t.cleared===2?'You defeated both rivals. ':'This faction is already unlocked. ')+generals[idx]+' and this faction’s starting deck are ready in your collection.':'Defeat both rivals to unlock '+generals[idx]+' and this faction’s starting deck.')}
  ${orders.length?copy('Faction orders · '+orders.join(' and ')):''}
  ${copy('Open chests to find new cards. Pin a card you own in Research for more copies. Spend copies and Gold in Decks to upgrade.')}
  ${sub('Meet your crew','Deploy energy')}
  <div class="squad${roster.length>4?' expanded':''}">${roster.map(id=>{
    const c=content.characters.find(x=>x.id===id);
    return `<div class="squad-member" aria-label="${escape(c.name)}, ${Number(c.deploymentCost)} energy to deploy">${rewardCard(id,items)}</div>`;
  }).join('')}</div>
  <div class="wonrivals">${t.opponents.filter(o=>t.faction!==v.starterFaction).map(o=>`<div class="wonrival ${o.status==='cleared'||o.status==='owned'?'cleared':'pending'}">${stamp(o.status==='cleared'||o.status==='owned'?'clear':'lock')}<b>${escape(o.name.replace(/^The /,''))}</b><small>${o.status==='cleared'?'Cleared':o.status==='owned'?'Owned':'Win required'}</small></div>`).join('')}</div>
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
function rewards(){const g=cabinet.rewardChoices()[0],s=cabinet.snapshot(),r=g?.choices.find(x=>x.id===chosenReward)||g?.choices[0],target=s.tracked&&s.items[s.tracked]?s.tracked:null;
 const suggested=!g&&!target&&researchSuggestion(s);
 if(suggested){
  const {stampCost:goal,stampWin:win,stampLoss:loss,researchCopies}=catalog.rules;
  const id=suggested.id,count=researchCopies[suggested.rarity];
  const detail='Earn copies to level up '+suggested.name+'.';
  const prompt=ey('Before your next battle')+title('Pin one card you own')+
   copy('Qualifying win +'+win+' points, loss or draw +'+loss+'. Only your first qualifying win per Campaign rival counts.')+
   '<section class="research-delivery research-first" aria-label="Suggested research">'+
   sub('Suggested crew','OWNED')+
   '<div class="research-target">'+rewardCard(id,s.items)+'<div><strong>'+escape(suggested.name)+'</strong><span>'+escape(detail)+'</span></div></div>'+
   row('Research Points',s.stamps+' / '+goal)+meter(s.stamps,goal)+
   copy('At '+goal+' points, earn '+count+' '+suggested.name+' copies.')+
   bt('Pin '+suggested.name,'data-research-pin="'+escape(id)+'"')+
   researchChoice(s)+'</section>'+
   go('Back to Campaign','campaign',false,'research-back');
  return header()+band('Research')+body(prompt)+tails();
 }

 const lead=g?ey('A RESEARCH REWARD IS READY')+title('Choose your copies')+copy('One choice goes into your collection. Choose the card you want to build next.'):'';
 const offers=g?'<div class=rewardset>'+g.choices.map(x=>'<button data-reward="'+x.id+'" class="'+(x.id===r.id?'on':'')+'" aria-pressed="'+(x.id===r.id)+'">'+rewardCard(x.id,s.items)+'<span class=rewardplate>'+x.count+' copies</span></button>').join('')+'</div>'+sub('Selected reward',catalog.byId[r.id].rarity.toUpperCase())+'<div class=tilebox>'+row(catalog.byId[r.id].name,r.count+' copies')+'</div>'+bt('Claim '+catalog.byId[r.id].name,'data-claim="'+g.grantId+'"',true,'action'):ey('RESEARCH PROGRESS')+title(message==='Reward claimed'?'Reward claimed':'The next delivery')+copy('Earn Research Points in qualifying battles.');
 const pin='<section class="research-delivery" aria-label="Research delivery">'+sub('Pinned research','NEXT DELIVERY')+(target?'<div class="research-target">'+rewardCard(target,s.items)+'<div><strong>'+escape(catalog.byId[target].name)+'</strong><span>'+s.stamps+' / '+catalog.rules.stampCost+' Research Points</span>'+meter(s.stamps,catalog.rules.stampCost)+'</div></div>':'<div class="research-empty">'+mark('learn')+'<h3>Nothing pinned</h3><p>Choose an owned card below to start earning copies.</p><strong>'+s.stamps+' / '+catalog.rules.stampCost+' Research Points</strong>'+meter(s.stamps,catalog.rules.stampCost)+'</div>')+researchChoice(s)+'</section>';
 return header()+band('Research delivery')+body(lead+offers+pin+go('Back to Campaign','campaign',false,'research-back'))+tails();}
let painted=null;
function paint(){
 // Re-reading the same page keeps the reading position. A new page starts at its top.
 const top=location.hash===painted?root.querySelector('.body')?.scrollTop||0:0;
 const v=cabinet.campaign(),[wanted,place]=location.hash.slice(1).split(':');
 if(battlesPlayed()===0&&!v.needsStarter&&!v.active&&wanted!=='rewards'){
  location.replace(deckTab(1));return
 }
 view=wanted==='rewards'?'rewards':v.needsStarter?'starter':wanted==='unlock'?'unlock':'campaign';
 if(['campaign','mastery','unlock'].includes(wanted)&&fids.includes(place)&&place!==trailFaction){trailFaction=place;trailStop=null;}
 if(view==='campaign'&&wanted==='mastery'){
  const track=v.tracks.find(t=>t.faction===trailFaction)||v.tracks.find(t=>t.mastery?.status==='ready')||v.tracks[0];
  trailFaction=track.faction;trailStop=track.mastery?.id||null;
 }
 root.dataset.view=view;
 if(view==='starter'){
  const old=root.querySelector('.codex-stage.opening,.codex-stage.waiting');
  if(old&&candidate===null)return;
  root.innerHTML=header()+starterPanel()+tails();bindRoyalStarter(root);
 }else{
  starterEntered=false;
  const route=view==='unlock'?body(unlock(v),'camppaper'):view==='rewards'?null:
   '<div class="body map-body">'+campaignMap(v)+'</div>';
  root.innerHTML=route===null?rewards():header()+route+tails();
 }
 painted=location.hash;
 if(top)root.querySelector('.body').scrollTop=top;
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
wireMore(root,id=>{
 if(pending)return;
 if(id==='campaign-trail'){if(view!=='starter'&&view!=='campaign')void goTo('campaign');return;}
 location.href=deckTab(0)+'&place='+encodeURIComponent(id);
});
root.addEventListener('click',async e=>{const el=e.target.closest('button');if(!el||el.disabled||pending||el.id==='home-more')return;const a=el.dataset;if(view==='campaign'&&(a.trailFaction||a.stop)){
 const v=cabinet.campaign(),track=v.tracks.find(t=>a.stop?stops(t).some(o=>o.id===a.stop):t.faction===a.trailFaction);
 if(!track)return;
 const stop=a.stop&&stops(track).find(o=>o.id===a.stop),top=root.querySelector('.body')?.scrollTop||0;
 choose(track,stop);paint();root.querySelector('.body').scrollTop=top;
 if(e.detail===0)root.querySelector(stop?'.stop[data-stop="'+stop.id+'"]':'[data-trail-faction="'+track.faction+'"]')?.focus({preventScroll:true});
 return;
}if(a.pick!==undefined&&view==='starter'){const n=Number(a.pick);if(!Number.isInteger(n)||n<0||n>=fids.length)return;const top=root.querySelector('.body')?.scrollTop||0;candidate=n;paint();const body=root.querySelector('.body');if(body)body.scrollTop=top;if(e.detail===0)root.querySelector('[data-pick="'+n+'"]')?.focus({preventScroll:true});return;}
 if(a.go==='starter'){
  if(view==='starter'||view==='campaign')location.href=deckTab(0);
  else await goTo('campaign');
  return;
 }
 if(a.go==='campaign'){await goTo('campaign');return;}
 pending=true;try{await cabinet.refresh();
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
 else if(a.go==='catalog')location.href=deckTab(1);else if(a.go)await goTo(a.go);
 else if(a.confirm){if(view!=='starter'||candidate===null||!fids[candidate])throw Error('Choose your starter faction first.');await cabinet.chooseCampaignStarter(fids[candidate]);candidate=null;if(battlesPlayed()===0)location.replace(deckTab(1));else if(new URLSearchParams(location.search).get('play')==='ranked')location.href='../?play=ranked';else await goTo('campaign');}
 else if(a.rival){
  if(cabinet.campaign().active){message='Resume or abandon your current battle first.';paint();}
  else if(!room){await cabinet.startCampaign(a.rival);location.href='../?campaign=battle';}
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
 else if(a.abandon){if(globalThis.confirm('Abandon this Campaign battle? You will keep previous wins.')){if(!room){await cabinet.abandonCampaign(cabinet.campaign().active.runId);paint();return}const status=await room.resume();if(status.status==='matched'&&status.room.kind==='campaign'){if(status.room.phase!=='ended')await room.command({type:'concede'});await room.leave();}room.stop();await cabinet.refresh();message='Battle abandoned.';paint();}}
 else if(a.previewFaction){const track=cabinet.campaign().tracks.find(t=>t.faction===a.previewFaction);if(!track)throw Error('That faction is not on your map.');await goTo('unlock:'+track.faction);}
 else if(a.reward){chosenReward=a.reward;paint();}
 else if(a.pinGuest&&view==='rewards'&&!account.signedIn){
  const id=root.querySelector('[data-research-card]')?.value;
  const row=guestResearchRows(cabinet.snapshot()).find(r=>r.id===id);
  if(!row)throw Error('Choose an owned card.');
  await cabinet.track(id);
  message=row.name+' pinned for research.';
  paint();
  root.querySelector('.research-back')?.focus({preventScroll:true});
 }
 else if(a.researchPin&&view==='rewards'){
  const s=cabinet.snapshot();
  if(s.tracked||researchSuggestion(s)?.id!==a.researchPin)throw Error('Your research changed. Review the current target.');
  await cabinet.track(a.researchPin);
  message=catalog.byId[a.researchPin].name+' pinned for research.';
  paint();
  root.querySelector('.research-back')?.focus({preventScroll:true});
 }
 else if(a.claim){const g=cabinet.rewardChoices().find(x=>x.grantId===a.claim);if(!g)throw Error('This reward was already claimed.');await cabinet.claim(g.grantId,chosenReward||g.choices[0].id);chosenReward=null;message='Reward claimed';paint();}
 }catch(err){showError(err);}finally{pending=false;}});
function showError(err){
 message=err instanceof TypeError&&/fetch|network|load failed/i.test(err.message)?'No connection. Your progress is safe. Try again when you are online.':err.message;paint();if(!root.querySelector('.nextbrief')){const n=document.createElement('p');n.id='campaign-error';n.setAttribute('role','alert');n.textContent=message;root.prepend(n);}
}
const sync=async()=>{
 try{await cabinet.refresh();message='';paint();}
 catch(e){
  if(account.read()?.token!==account.session?.token){location.reload();return;}
  showError(e);
 }
};
addEventListener('storage',e=>{if(e.key==='relay.account.v1'&&account.read()?.token!==account.session?.token)location.reload();});addEventListener('hashchange',sync);addEventListener('pageshow',sync);addEventListener('focus',sync);paint();

}
