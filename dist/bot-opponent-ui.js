import {crewPortrait} from './ferry/field.js';
// One roster/profile view shared by the custom match and Battle practice entry.
// Opponents are fictional authored AI personas; no pretend online status/rank.
import {BOT_PROFILES,botProfile,opponentDeck,practiceBot} from './bot-opponents.js';
const escape=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const FACTIONS=[['all','All'],['robots','Circuit'],['aliens','Bloom'],['squirrels','Bramblefolk'],['frost','Rimebound']];
const difficultyName={'very-easy':'Very easy',easy:'Easy',standard:'Normal',hard:'Hard',nightmare:'Nightmare'};
const styleNames={advance:'Forward pressure',offense:'Damage',guard:'Defense',support:'Healing & shields',control:'Status control',build:'Infrastructure',mobility:'Movement',flank:'Flanking positions',formation:'Team formation',resource:'Resource setup',focus:'Focused strikes',objective:'Objective play'};
const storageKey='relay.practice-bot-record.v1';
function readRecord(storage){try{storage??=globalThis.localStorage;const data=JSON.parse(storage.getItem(storageKey)||'{}');return {results:Array.isArray(data.results)?data.results:[],seen:Array.isArray(data.seen)?data.seen:[]};}catch{return {results:[],seen:[]};}}
export function practiceOpponentStats(id,storage){const rows=readRecord(storage).results.filter(x=>x?.id===id);return {wins:rows.filter(x=>x.result==='won').length,draws:rows.filter(x=>x.result==='draw').length,losses:rows.filter(x=>x.result==='lost').length};}
// Distinguish an existing receipt from a failed write so a rematch cannot
// replace the last recoverable copy of a named rival's result.
export function savePracticeResult(s,initial,storage){
 const p=practiceBot(s);if(!p||!initial||s.phase!=='ended')return 'skipped';
 const id=[p.id,initial.rngByTeam?.S,initial.rngByTeam?.N,initial.mapId,initial.objective,initial.firstTeam].join('|');
 try{
  // A failed read must never be interpreted as an empty history.
  storage??=globalThis.localStorage;
  const r=JSON.parse(storage.getItem(storageKey)??'{"results":[],"seen":[]}');
  if(!Array.isArray(r?.results)||!Array.isArray(r?.seen))return 'failed';
  if(r.seen.includes(id))return 'duplicate';
  r.seen.push(id);r.results.push({id:p.id,result:s.winner==='S'?'won':s.winner==='N'?'lost':'draw'});
  storage.setItem(storageKey,JSON.stringify(r));return 'saved';
 }catch{return 'failed';}
}
export function recordPracticeResult(s,initial,storage){
 return savePracticeResult(s,initial,storage)==='saved';
}
const crest={robots:'<path d="M25 3l-12 17h11l-4 16 14-21H23z"/>',aliens:'<path d="M5 22C5 3 35 3 35 22H5Z"/><path d="M16 21v10q4 9 8 0V21" fill="#cda4f0"/><circle cx="12" cy="16" r="2" fill="#cda4f0"/><circle cx="27" cy="11" r="2" fill="#cda4f0"/>',squirrels:'<path d="M4 17q1-12 16-12t16 12H4z"/><path d="M8 20h24q-1 15-12 17Q9 34 8 20Z" fill="#e2a855"/><path d="M20 6q-3-6 4-6" fill="none"/>',frost:'<path d="M20 3v34M5 12l30 16M5 28l30-16M15 9l5 5 5-5M15 31l5-5 5 5" fill="none" stroke-linecap="round" stroke-width="3"/>'};
const seal=f=>'<svg viewBox="0 0 40 40" aria-hidden="true" class="ai-rival-seal"><g stroke="#593a1d" stroke-width="1.8" stroke-linejoin="round" fill="#ffe3a4">'+(crest[f]||'<path d="M4 20l16-16 16 16-16 16Z"/>')+'</g></svg>';
const paint=(p,robot,size,klass='')=>'<div aria-hidden="true" class="ai-rival-avatar '+klass+'" data-faction="'+p.faction+'">'+crewPortrait(p.portrait)+'</div>';
export const botRosterEntryHTML=()=>'<button type="button" id="setup-ai-opponents" class="ai-roster-entry"><span class="ai-roster-entry-icon" aria-hidden="true">'+seal('robots')+'</span><span><b>AI opponents</b><small>20 unique rivals · practice</small></span><i aria-hidden="true"></i></button>';
export function openBotOpponents({modal,onBack,onLaunch,robot,content,objective='assault',mapId='atrium',firstTeam='S'}){
 const factionName=id=>content.factions.find(f=>f.id===id)?.name||id,byUnit=Object.fromEntries(content.characters.map(c=>[c.id,c])),byCard=Object.fromEntries(content.cards.map(c=>[c.id,c]));
 let filter='all',savedY=0,lastId=null;
 const root=()=>document.querySelector('#modal-root .ai-opponents-shell');
 const frame=(title,subtitle,body,footer,detail=false)=>'<div class="ai-opponents-shell'+(detail?' ai-opponent-detail':'')+'"><header class="ai-rival-header"><button id="ai-rival-back" data-close aria-label="'+(detail?'Back to AI opponents':'Back to match setup')+'" type="button"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M20 7 11 16l9 9M11 16h16" fill="none" stroke="currentColor" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button><div><p>'+subtitle+'</p><h2>'+title+'</h2></div><span class="ai-header-emblem" aria-hidden="true">'+seal(detail?'all':'robots')+'</span></header>'+body+footer+'</div>';
 const card=p=>'<button class="ai-rival-card" type="button" data-ai-profile="'+p.id+'" aria-label="View '+p.username+' (AI), '+p.style+', '+difficultyName[p.difficulty]+'">'+paint(p,robot,92)+'<span class="ai-rival-plaque"><b>'+p.username+'</b><span>'+p.style+'</span></span><span class="ai-rival-chip"><strong>AI</strong> <span>'+difficultyName[p.difficulty]+'</span></span></button>';
 function renderRoster(){
  modal(frame('AI Opponents','Practice Hall','<div class="ai-roster-intro"><b>Choose your challenger</b><span>Fixed stats. No trophies or collection rewards.</span></div><nav class="ai-rival-filters" aria-label="Filter rival factions">'+FACTIONS.map(([id,label])=>'<button type="button" data-ai-faction="'+id+'" aria-pressed="'+(filter===id)+'">'+(id==='all'?'':seal(id))+'<span>'+label+'</span></button>').join('')+'</nav><div class="ai-opponents-scroll" role="region" aria-label="AI opponent profiles"><div class="ai-rival-grid"></div></div>','<footer class="ai-roster-foot"><span data-ai-count aria-live="polite"></span><button type="button" id="ai-random">Surprise me</button></footer>'),'match-setup ai-opponents-page');
  const h=root(),scroll=h.querySelector('.ai-opponents-scroll');
  function update(restore=false){
   const list=BOT_PROFILES.filter(p=>filter==='all'||p.faction===filter);h.querySelector('.ai-rival-grid').innerHTML=list.map(card).join('');h.querySelector('[data-ai-count]').textContent=list.length+' AI rivals';
   h.querySelectorAll('[data-ai-faction]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.aiFaction===filter)));
   h.querySelectorAll('[data-ai-profile]').forEach(b=>b.onclick=()=>{savedY=scroll.scrollTop;lastId=b.dataset.aiProfile;renderProfile(botProfile(lastId));});
   scroll.scrollTop=restore?savedY:0;if(restore&&lastId)h.querySelector('[data-ai-profile="'+lastId+'"]')?.focus({preventScroll:true});
  }
  h.querySelector('#ai-rival-back').onclick=onBack;
  h.querySelectorAll('[data-ai-faction]').forEach(b=>b.onclick=()=>{filter=b.dataset.aiFaction;savedY=0;lastId=null;update();});
  h.querySelector('#ai-random').onclick=()=>{const list=BOT_PROFILES.filter(p=>filter==='all'||p.faction===filter);savedY=scroll.scrollTop;const rand=crypto.getRandomValues(new Uint32Array(1))[0]%list.length;lastId=list[rand].id;renderProfile(list[rand]);};
  update(true);
 }
 function renderProfile(p){
  const deck=opponentDeck(p,objective),general=content.generals.find(g=>g.faction===p.faction),record=practiceOpponentStats(p.id),n=record.wins+record.draws+record.losses;
  const tendencies=Object.entries(p.weights).filter(([k,v])=>v>0).sort((a,b)=>b[1]-a[1]).slice(0,4);
  const allCards=[...deck.characters.flatMap(id=>byUnit[id].signatureCardIds),...deck.commonCards],counts=new Map();for(const id of allCards)counts.set(id,(counts.get(id)||0)+1);
  const hero='<div class="ai-profile-hero" data-faction="'+p.faction+'">'+paint(p,robot,140,'ai-profile-portrait')+'<div class="ai-profile-title"><span class="ai-profile-ai">AI PRACTICE RIVAL</span><h3>'+p.username+'</h3><span>'+factionName(p.faction)+' · '+difficultyName[p.difficulty]+'</span></div></div>';
  const units=deck.characters.map(id=>'<li><span>'+crewPortrait(id)+'</span><b>'+escape(byUnit[id].name)+'</b></li>').join('')+(objective==='assault'?'<li><span>'+crewPortrait(general.id)+'</span><b>'+escape(general.name)+'</b><small>General</small></li>':'');
  const body='<div class="ai-opponents-scroll ai-profile-scroll">'+hero+'<div class="ai-profile-paper"><h3>'+escape(p.style)+'</h3><p>'+escape(p.bio)+'</p><div class="ai-tendencies" aria-label="Primary AI search preferences">'+tendencies.map(([k,v])=>'<div><span>'+escape(styleNames[k])+'</span><span class="ai-tendency-bits" aria-label="'+v+' of 3 priority">'+[1,2,3].map(i=>'<i'+(v>=i?' class="on"':'')+'></i>').join('')+'</span></div>').join('')+'</div><div class="ai-profile-tip"><b>How to counter</b><p>'+escape(p.counter)+'</p></div><section class="ai-profile-deck"><h4>Practice deck</h4><p>'+escape(objective==='assault'?'General Assault':'Core Heist')+' · 14 action cards</p><ul>'+units+'</ul><details><summary>View all 14 action cards</summary><ul class="ai-profile-spells">'+[...counts].map(([id,count])=>'<li><span>'+escape(byCard[id]?.name||id)+'</span><b>×'+count+'</b><small>'+byCard[id]?.energy+' energy</small></li>').join('')+'</ul></details></section><section class="ai-profile-record"><h4>Your practice history</h4><p>'+(!n?'No battles against '+p.username+' yet.':record.wins+(record.wins===1?' win':' wins')+' · '+record.draws+(record.draws===1?' draw':' draws')+' · '+record.losses+(record.losses===1?' loss':' losses'))+'</p><small>Records on this device; not an online player account.</small></section></div></div>';
  modal(frame('Rival Profile','Practice Hall',body,'<footer class="ai-profile-foot"><button id="ai-challenge" type="button"><strong>Challenge '+p.username+'</strong><small>Practice only · '+difficultyName[p.difficulty]+'</small></button></footer>',true),'match-setup ai-opponents-page');
  const h=root();h.querySelector('#ai-rival-back').onclick=renderRoster;
  h.querySelector('#ai-challenge').onclick=async e=>{const button=e.currentTarget;button.disabled=true;try{await onLaunch(p,{objective,mapId,firstTeam});}finally{if(button.isConnected)button.disabled=false;}};
 }
 renderRoster();
}
