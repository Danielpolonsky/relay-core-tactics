import * as A from './arena.js';
import {localSaveId} from './local-save-id.js';
import {crewPortrait,fieldVignette} from './ferry/field.js';

export function createArena({engine:E,content,modal,closeModal,home,launch,resume,snapshot,decks,watchReplay,toast,activeDeck,resultExtra,topExtra}){
 const $=s=>document.querySelector(s),esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 let progress=A.emptyProgress(),match=null,storageError=false,staleMatch=false;
 function read(key){try{return JSON.parse(localStorage.getItem(key)||'null');}catch{return null;}}
 function write(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true;}catch{storageError=true;return false;}}
 function readProgress(){if(storageError)return progress;const value=read(A.PROGRESS_KEY);if(value)progress=A.normalizeProgress(value);return progress;}
 readProgress();
 function validMatch(value){try{return value?.version===1&&A.validRun(value.state?.arenaRun)&&value.state.arenaRun.runId===value.initial?.arenaRun?.runId&&E.compatibleContent(value.state)&&value.state.contentHash===value.initial.contentHash&&value.state.mapId===value.initial.mapId&&value.state.objective==='assault'&&value.state.mode==='solo'&&(E.invariants(value.state),E.invariants(value.initial),true);}catch{return false;}}
 const storedMatch=read(A.MATCH_KEY);if(validMatch(storedMatch))match=storedMatch;else staleMatch=!!storedMatch;
 function getSummary(){return {...A.summary(readProgress()),hasSavedMatch:!!match&&match.state.phase!=='ended'};}
 function notify(){window.dispatchEvent(new CustomEvent('relay:arena-progress',{detail:getSummary()}));}
 const note=()=>storageError?'<p class="arena-storage" role="status">Arena progress not saved. Keep playing in this tab.</p>':'';
 const close=()=>'<button class="icon-btn close-modal" data-arena-close aria-label="Close arena">×</button>';
 function show(html){
  // Protect proper names from the rules glossary. For example, the pass in
  // "Winter Pass" is a place, not the action to end a turn.
  modal(close()+'<div class="trail-page">'+html+note()+'</div>','arena-page');
  $('[data-arena-close]').onclick=closeModal;
 }
 const mapFor=zone=>zone.opponents[0].mapId;
 const face=id=>`<div class="arena-portrait" aria-hidden="true">${crewPortrait(id)}</div>`;
 const glyph=name=>`<svg class="trail-glyph" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">${name==='lock'?'<path d="M5 11H19V21L12 23L5 21ZM8 11V8C8 1 16 1 16 8V11M12 15V18"/>':name==='won'?'<path d="M3 12L9 18L21 5"/>':'<path d="M3 12L12 3L21 12L12 21Z M9 12L12 9L15 12L12 15Z"/>'}</svg>`;
 const header=(mapId,tag,title,hero='')=>`<header class="trail-head${hero?' has-hero':''}">${fieldVignette(mapId)}
   ${hero?face(hero):''}<div class="trail-title"><div class="eyebrow">${tag}</div><h2 data-user-text>${title}</h2></div></header>`;
 function route(status){
  const markers=A.ARENAS.map((zone,i)=>{
   const state=A.arenaStatus(progress,zone.id),active=i===status.arenaIndex;
   return `<li class="${state.complete?'done':active?'current':'future'}" ${active?'aria-current="step"':''} aria-label="${zone.name}, ${state.complete?'cleared':state.open?'in progress':'locked'}"><span>${state.complete?glyph('won'):i+1}</span></li>`;
  });
  return `<ol class="trail-route" aria-label="Practice path">${markers.join('')}</ol>`;
 }
 function encounters(zone){
  const rivals=zone.opponents.map((o,i)=>{
   const state=A.stageStatus(progress,o.id),r=progress.records[o.id],locked=state==='locked',cleared=state==='cleared';
   return `<li class="arena-stop ${state} ${o.faction}">
     <div class="trail-holder">${face(o.portrait)}<span class="arena-node" aria-label="Rival ${i+1}">${locked?glyph('lock'):cleared?glyph('won'):i+1}</span></div>
     <div class="trail-rival"><div class="arena-status">${cleared?'Cleared':locked?'Rival '+(i+1):'Next rival'} · ${o.difficultyName}</div>
      <h3 data-user-text>${o.name}</h3><small>${o.title}</small>
      ${locked?`<p>Beat ${zone.opponents[i-1].name} to unlock.</p>`:`<p>${o.strategy}</p>`}
      ${r?.wins?`<small>${r.wins} win${r.wins===1?'':'s'}${r.bestRounds?' · Best '+r.bestRounds+' rounds':''}</small>`:''}
     </div>
     ${locked?'':`<button class="${cleared?'secondary':'primary'} arena-action" data-arena-stage="${o.id}" aria-label="${cleared?'Play again against':'Meet'} ${o.name}">${cleared?'Play again':'Meet your rival'} →</button>`}
    </li>`;
  });
  return `<ol class="arena-path">${rivals.join('')}</ol>`;
 }
 function otherZones(current){
  return A.ARENAS.map((zone,z)=>{
   if(z===current)return '';
   const done=A.arenaStatus(progress,zone.id).complete;
   const line=`<div data-user-text class="arena-zone ${done?'done':'shut'}"><span class="arena-zone-n">${glyph(done?'won':'lock')}</span><div><b>${z+1} · ${zone.name}</b><small>${done?zone.badge+' · Show rivals':'Clear '+A.ARENAS[z-1].name+' to open'}</small></div></div>`;
   return done?`<details class="arena-fold"><summary>${line}</summary>${encounters(zone)}</details>`:line;
  }).join('');
 }
 function lineup(deck){
  const g=content.generals.find(g=>g.faction===E.factionOf(deck));
  const ids=[g.id,...deck.characters];
  return `<div class="arena-team">${ids.map(id=>`<div class="trail-unit">${face(id)}</div>`).join('')}
   <div class="trail-names" data-user-text>${ids.map(id=>`<span>${esc(id===g.id?g.name:E.CH[id].name)}</span>`).join(' · ')}</div></div>`;
 }
 function options(){const list=[...content.assaultPresets,...decks()].filter(d=>{try{E.validateDeck(E.completeDeck(d),{size:4});return true;}catch{return false;}});return [...new Map(list.map(d=>[d.id,d])).values()];}
 function chooseDeck(){
  const list=options(),saved=storageError||read(A.PROGRESS_KEY)?.selectedDeckId;
  return (saved&&list.find(d=>d.id===progress.selectedDeckId))||list.find(d=>d.id===activeDeck?.()?.id)||list[0];
 }
 function attachMatch(state,run){if(!run)return;if(!A.validRun(run)||A.stageStatus(readProgress(),run.stageId)==='locked')throw Error('Clear the previous opponent first.');state.arenaRun=structuredClone(run);}
 function isArena(state){return A.validRun(state?.arenaRun);}
 function saveMatch(value){if(!isArena(value.state))return false;match=structuredClone({version:1,state:value.state,initial:value.initial,log:value.log});write(A.MATCH_KEY,match);$('#save-status').textContent=storageError?'SAVE UNAVAILABLE':'● ARENA SAVED';return true;}
 function resumeFight(){if(!match)return;resume(structuredClone(match));if(match.state.phase==='ended')showResult();}
 function recordOutcome(state){const result=A.settle(readProgress(),state.arenaRun,{winner:state.winner,rounds:Math.ceil(state.globalTurn/2)});progress=result.progress;if(result.changed){write(A.PROGRESS_KEY,progress);notify();}return result;}
 function settleCurrent(){const s=snapshot();if(!isArena(s.state)||s.state.phase!=='ended'||s.tutorial||s.scene||s.replay)return null;const run=s.state.arenaRun,result=recordOutcome(s.state);saveMatch(s);return {s,run,result,o:A.opponent(run.stageId)};}
 function open(){
  // Opening progress after a match has finished must also settle a dismissed result.
  settleCurrent();if(match?.state.phase==='ended')recordOutcome(match.state);readProgress();const status=A.summary(progress),cur=A.ARENAS[status.arenaIndex],pending=match?.state.phase==='actions'?match:null;
  show(`${header(mapFor(cur),'Practice · Arena '+(status.arenaIndex+1)+' of '+status.arenaCount,cur.name)}
   ${route(status)}
   <div class="trail-caption"><b>${status.cleared} / ${status.total} rivals beaten</b><span>${status.totalCleared} / ${status.totalRivals} overall</span></div>
   ${status.complete?`<div class="arena-reward" data-user-text>${glyph('won')}<div><b>${cur.badge}</b><p>Every rival defeated. Replay any encounter.</p></div></div>`:''}
   ${pending?`<div class="arena-resume"><div><b>Battle in progress</b><small>${A.opponent(pending.state.arenaRun.stageId).name} · Round ${Math.ceil(pending.state.globalTurn/2)}</small></div><button id="arena-resume" class="primary">Resume battle →</button></div>`:match?`<div class="arena-resume"><div><b>Last battle</b><small>${A.opponent(match.state.arenaRun.stageId).name} · ${match.state.winner==='S'?'Victory':match.state.winner==='N'?'Defeat':'Draw'}</small></div><button id="arena-last-result" class="secondary">View result</button></div>`:''}
   ${staleMatch?'<p class="arena-note">This battle used older rules. Start it again below. Your clears are safe.</p>':''}
   ${encounters(cur)}
   <div class="trail-divider"><span>Practice path</span></div>
   ${otherZones(status.arenaIndex)}
   ${topExtra?.()||''}
   <div class="arena-footer"><button id="arena-home" class="secondary">Back to home</button><button id="arena-free-play" class="secondary">Free play</button></div>
   <p class="arena-note">All crews available with fixed stats. No entry fee or loss penalty. Progress saved on this device.</p>`);
  if($('#arena-resume'))$('#arena-resume').onclick=resumeFight;if($('#arena-last-result'))$('#arena-last-result').onclick=resumeFight;
  document.querySelectorAll('[data-arena-stage]').forEach(el=>el.onclick=()=>brief(el.dataset.arenaStage));
  $('#arena-home').onclick=home;$('#arena-free-play').onclick=()=>window.dispatchEvent(new Event('relay:arena-free-play'));
 }
 function brief(id){readProgress();const o=A.opponent(id);if(!o||A.stageStatus(progress,id)==='locked'){open();return;}const selected=chooseDeck(),list=options(),zone=A.arenaOf(id),index=zone.opponents.indexOf(o);if(!selected){toast('Create a 4-unit deck first.');open();return;}
  show(`${header(o.mapId,'Arena '+(A.ARENAS.indexOf(zone)+1)+' · Rival '+(index+1)+' of '+zone.opponents.length,o.name,o.portrait)}
   <div class="arena-versus ${o.faction}"><h3 data-user-text>${o.title}</h3><small>${o.difficultyName} · ${content.maps.find(m=>m.id===o.mapId).name}</small>
    <p>${o.strategy}</p>${lineup(A.opponentDeck(content,id))}</div>
   <div class="arena-tip"><b>${o.lesson}</b>${o.tip}</div>
   <label for="arena-deck" class="arena-deck-label">Your deck</label>
   <select id="arena-deck">${list.map(d=>`<option value="${esc(d.id)}" ${d.id===selected.id?'selected':''}>${esc(d.name)}</option>`).join('')}</select>
   <div id="arena-team"></div>
   <button id="arena-battle" class="primary arena-battle">${A.stageStatus(progress,id)==='cleared'?'Play again':'Start battle'} →</button>
   <p class="arena-note">Defeat the enemy general. You act first. Your regular match stays saved separately.</p>
   <div class="arena-footer"><button id="arena-back" class="secondary">Arena progress</button></div>`);
  const update=()=>{
   const d=list.find(d=>d.id===$('#arena-deck').value)||selected;
   progress.selectedDeckId=d.id;write(A.PROGRESS_KEY,progress);
   $('#arena-team').innerHTML=lineup(d)+'<div class="arena-deck-detail">14 cards · 5-card hand · Fixed stats</div>';
  };
  $('#arena-deck').onchange=update;update();
  $('#arena-back').onclick=open;$('#arena-battle').onclick=()=>{const d=list.find(d=>d.id===$('#arena-deck').value)||selected;if(match?.state.phase==='actions'){show(`${header(o.mapId,'Practice','Start a fresh battle?',o.portrait)}<p>This will replace your unfinished battle against ${A.opponent(match.state.arenaRun.stageId).name}. Your clears and regular match stay saved.</p><div class="arena-footer"><button id="arena-replace" class="primary">Replace battle</button><button id="arena-keep" class="secondary">Keep current battle</button></div>`);$('#arena-replace').onclick=()=>begin(o,d);$('#arena-keep').onclick=resumeFight;}else begin(o,d);};
 }
 function begin(o,deck){try{E.validateDeck(E.completeDeck(deck),{size:4});const run={arenaId:A.ARENA_ID,stageId:o.id,runId:localSaveId(),deckId:deck.id};launch({objective:'assault',mode:'solo',firstTeam:'S',difficulty:o.difficulty,mapId:o.mapId,south:deck,north:A.opponentDeck(content,o.id),arenaRun:run});staleMatch=false;notify();}catch(error){toast(error.message);}}
 function showResult(){const settled=settleCurrent();if(!settled)return false;const {s,o,run}=settled,won=s.state.winner==='S',draw=s.state.winner===null,p=A.summary(progress),zone=A.arenaOf(o.id),zs=A.arenaStatus(progress,zone.id),zn=A.ARENAS.indexOf(zone)+1,next=A.ALL_OPPONENTS[A.ALL_OPPONENTS.indexOf(o)+1],nextZone=next?A.arenaOf(next.id):null,cleared=progress.completed.includes(o.id),reason=s.state.resultReason==='concession'?'You conceded this battle.':s.state.resultReason==='generalTurnCap'?'Turn limit: remaining general health decided.':s.state.resultReason==='crewExhausted'?'Crews permanently out: remaining general health decided.':won?'The rival general has fallen.':draw?'Both generals held their ground.':'Your general has fallen.';
  const caption=won?(zs.complete?zone.badge:o.name+' cleared'):draw?'An even battle':'Regroup and try again';
  show(`<div class="arena-result-title">${header(o.mapId,'Arena '+zn+' · '+(won?'Victory':draw?'Draw':'Defeat'),caption,won?E.general(s.state,'S').characterId:o.portrait)}<p>${reason}</p></div>
   <div class="arena-result-stat"><div><b>${E.general(s.state,'S').health} – ${E.general(s.state,'N').health}</b><small>General health</small></div><div><b>${Math.ceil(s.state.globalTurn/2)}</b><small>Rounds</small></div><div><b>${zs.cleared} / ${zs.total}</b><small>Encounters cleared</small></div></div>
   ${won?`<div class="arena-reward" data-user-text><span aria-hidden="true">${glyph('won')}</span><div><b>${zs.complete?(nextZone&&nextZone!==zone?'Arena '+(zn+1)+' · '+nextZone.name:zone.badge):next?'Next up · '+next.name:'Encounter cleared'}</b><p>${zs.complete?'All '+zs.total+' rivals defeated. '+zone.badge+' badge saved here.':o.winTip}</p></div></div>`:`<div class="arena-tip"><b>Try this next time</b>${o.tip}</div><p class="arena-note">${p.totalCleared?'Your '+p.totalCleared+' cleared encounter'+(p.totalCleared===1?' is':'s are')+' kept.':'Unlimited retries.'} No cards/progress lost.</p>`}
   ${resultExtra?.()||''}<button id="arena-next" class="primary arena-battle">${won&&zs.complete&&nextZone&&nextZone!==zone?'Open '+nextZone.name+' →':won&&next&&cleared?'Meet '+next.name+' →':won&&p.complete?'View champion path →':'Choose deck &amp; retry'}</button><div class="arena-footer"><button id="arena-progress" class="secondary">Arena progress</button><button id="arena-replay" class="secondary">Watch replay</button></div>`);
  $('#arena-next').onclick=()=>won&&zs.complete&&nextZone&&nextZone!==zone?open():won&&next&&cleared?brief(next.id):won&&p.complete?open():brief(run.stageId);$('#arena-progress').onclick=open;$('#arena-replay').onclick=watchReplay;return true;
 }
 // A delegated hook works with the current welcome and future independently built home pages.
 function entries(){const pause=$('#return-game');if(pause&&!$('#arena-pause-entry')){const button=document.createElement('button');button.id='arena-pause-entry';button.className='secondary';button.dataset.openArena='';button.textContent=isArena(snapshot().state)?'Arena progress':'Play Arena';const tray=pause.closest('.rope-pause')?.querySelector('.rp-more');if(tray)tray.append(button);else pause.after(button);}if(document.querySelector('[data-open-arena]'))return;const anchor=$('#quick-play');if(!anchor)return;const button=document.createElement('button');button.id='arena-entry';button.className='primary';button.dataset.openArena='';button.textContent='Play Arena →';anchor.before(button);}
 document.addEventListener('click',e=>{if(e.target.closest?.('[data-open-arena]')){e.preventDefault();open();}});
 window.addEventListener('relay:open-arena',open);
 new MutationObserver(entries).observe(document.querySelector('#modal-root')||document.body,{childList:true,subtree:true});
 if(match?.state.phase==='ended')recordOutcome(match.state);
 window.RELAY_ARENA=Object.freeze({open,resume:resumeFight,summary:getSummary});
 return {open,attachMatch,isArena,saveMatch,showResult,summary:getSummary};
}
