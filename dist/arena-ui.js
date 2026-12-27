import * as A from './arena.js';
import {RECORD_KEY,saveSoloRecord} from './extras.js';
import {localSaveId} from './local-save-id.js';
import {crewPortrait,fieldVignette} from './ferry/field.js';

export function createArena({engine:E,content,modal,closeModal,leaveAfterSave,home,launch,resume,snapshot,decks,watchReplay,toast,activeDeck,resultExtra,topExtra,onRecord}){
 const $=s=>document.querySelector(s),esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 let progress=A.emptyProgress(),match=null,progressError=false,matchError=false,staleMatch=false;
 // The shared record is a separate write. Its failure belongs to one run and
 // must neither hide nor clear a progress or checkpoint failure.
 let recordError=null,settlement=null;
 function read(key){try{return JSON.parse(localStorage.getItem(key)||'null');}catch{return null;}}
 let progressBytes,matchBytes,active=null;
 function readProgress(){
  try{
   const bytes=localStorage.getItem(A.PROGRESS_KEY);
   if(bytes!==progressBytes){progress=A.normalizeProgress(JSON.parse(bytes));progressBytes=bytes;}
  }catch{progressError=true;}
  return progress;
 }
 function saveProgress(value=progress){
  try{
   if(localStorage.getItem(A.PROGRESS_KEY)!==progressBytes){progressError=true;return false;}
   const bytes=JSON.stringify(value);
   localStorage.setItem(A.PROGRESS_KEY,bytes);
   progressBytes=bytes;progressError=false;return true;
  }catch{progressError=true;return false;}
 }
 readProgress();
 function validMatch(value){try{return value?.version===1&&A.validRun(value.state?.arenaRun)&&value.state.arenaRun.runId===value.initial?.arenaRun?.runId&&E.compatibleContent(value.state)&&value.state.contentHash===value.initial.contentHash&&value.state.mapId===value.initial.mapId&&value.state.objective==='assault'&&value.state.mode==='solo'&&(E.invariants(value.state),E.invariants(value.initial),true);}catch{return false;}}
 // The menu follows storage. Only starting or resuming a battle may bind
 // the active board to its saved bytes, even when two tabs share a run ID.
 function refreshMatch(){
  let bytes;
  try{bytes=localStorage.getItem(A.MATCH_KEY);}catch{matchError=true;return false;}
  if(bytes!==matchBytes){
   let value;
   try{value=JSON.parse(bytes);}catch{}
   match=validMatch(value)?value:null;staleMatch=!!bytes&&!match;matchBytes=bytes;
  }
  return true;
 }
 refreshMatch();
 function getSummary(){refreshMatch();return {...A.summary(readProgress()),hasSavedMatch:!!match&&match.state.phase!=='ended'};}
 function notify(){window.dispatchEvent(new CustomEvent('relay:arena-progress',{detail:getSummary()}));}
 const recordFailed=()=>!!recordError&&match?.state.arenaRun.runId===recordError;
 const note=()=>(progressError||matchError?'<p class="arena-storage">Arena progress not saved. Keep playing in this tab.</p>':'')
  +(recordFailed()?'<p class="arena-storage">Local record not saved. Open Arena progress to retry.</p>':'');
 // The record write can finish after its page is drawn.
 function refreshNote(){const host=$('[data-arena-notes]');if(host)host.innerHTML=note();}
 function recordSaved(runId,saved){
  if(saved){if(recordError===runId)recordError=null;onRecord?.(saved);}
  else{
   // Another attempt or tab may already have stored this receipt.
   const stored=read(RECORD_KEY);
   if(stored?.lastArenaRun!==runId&&!stored?.settled?.includes?.(runId))recordError=runId;
   else if(recordError===runId)recordError=null;
  }
  refreshNote();
 }
 const close=()=>'<button class="icon-btn close-modal" data-arena-close aria-label="Close arena">×</button>';
 function show(html){
  // Protect proper names from the rules glossary. For example, the pass in
  // "Winter Pass" is a place, not the action to end a turn.
  modal(close()+'<div class="trail-page">'+html+'<div data-arena-notes role="status">'+note()+'</div></div>','arena-page');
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
  const list=options(),saved=progressError||read(A.PROGRESS_KEY)?.selectedDeckId;
  return (saved&&list.find(d=>d.id===progress.selectedDeckId))||list.find(d=>d.id===activeDeck?.()?.id)||list[0];
 }
 function attachMatch(state,run){if(!run)return;if(!A.validRun(run)||A.stageStatus(readProgress(),run.stageId)==='locked')throw Error('Clear the previous opponent first.');state.arenaRun=structuredClone(run);active={runId:run.runId,bytes:matchBytes};}
 function isArena(state){return A.validRun(state?.arenaRun);}
 function ownsBoard(state){return active?.runId===state.arenaRun.runId&&active.bytes===matchBytes;}
 // Ownership only authorizes a write attempt. A quota error can leave an
 // older, playable checkpoint in that same slot while this tab shows a result.
 function persisted(state){
  try{return !!matchBytes&&JSON.stringify(JSON.parse(matchBytes).state)===JSON.stringify(state);}
  catch{return false;}
 }
 function current(state){return refreshMatch()&&ownsBoard(state)&&persisted(state);}
 function saveMatch(value,onFailure){
  if(!isArena(value.state))return false;
  // A rejected Arena save is still handled here. It must never fall through
  // to the separate, regular Practice slot in app.js.
  const status=$('#save-status'),readable=refreshMatch();
  if(!ownsBoard(value.state)){
   status.textContent='SAVE CHANGED · RELOAD';onFailure?.('changed');return true;
  }
  match=structuredClone({version:1,state:value.state,initial:value.initial,log:value.log,revision:match?.revision});
  staleMatch=false;
  if(readable)try{
   // Undo can restore identical state. Give changed snapshots a new identity
   // while leaving repeated visibility/pagehide saves byte-for-byte alone.
   if(JSON.stringify(match)!==matchBytes){
    match.revision=localSaveId();
    const bytes=JSON.stringify(match);
    if(localStorage.getItem(A.MATCH_KEY)!==matchBytes){
     refreshMatch();status.textContent='SAVE CHANGED · RELOAD';onFailure?.('changed');return true;
    }
    localStorage.setItem(A.MATCH_KEY,bytes);active.bytes=matchBytes=bytes;
   }
   matchError=false;
  }catch{matchError=true;}
  status.textContent=matchError?'SAVE UNAVAILABLE':'● ARENA SAVED';
  if(matchError)onFailure?.('unavailable');
  return true;
 }
 function resumeFight(){
  refreshMatch();
  if(!match){open();return;}
  active={runId:match.state.arenaRun.runId,bytes:matchBytes};
  resume(structuredClone(match));if(match.state.phase==='ended')showResult();
 }
 function recordOutcome(state){
  if(state.phase!=='ended'||!refreshMatch()||!persisted(state))return null;
  // A failed first write may only have reached disk during showResult.
  // Startup, reopening and replacement all retry both independent records.
  let recorded=true,pending=false;
  if(state.mode==='solo'&&!state.botOpponentId&&!state.boardTest&&!state.campaignRun){
   let settled;
   try{settled=saveSoloRecord(localStorage,state,state.arenaRun.runId);}catch{}
   pending=!!settled?.pending;
   recorded=!!settled&&!pending;
   settlement=settled||null;
   const {runId}=state.arenaRun;
   if(pending)settled.pending.then(saved=>recordSaved(runId,saved));
   else recordSaved(runId,settled);
  }
  const result=A.settle(readProgress(),state.arenaRun,{winner:state.winner,rounds:Math.ceil(state.globalTurn/2)});
  if(result.changed){
   // Keep the run eligible for retry if this smaller, second write failed.
   if(!saveProgress(result.progress))return null;
   progress=result.progress;notify();
  }
  // An unreadable or locked stage is not evidence of a prior clear. Confirm
  // the run ID in durable progress before retiring its only saved board.
  const ids=read(A.PROGRESS_KEY)?.settledRuns;
  if(!Array.isArray(ids)||!ids.includes(state.arenaRun.runId)){progressError=true;return null;}
  if(!recorded)return null;
  return result;
 }
 function settleCurrent(){
  settlement=null;
  const s=snapshot();
  if(!isArena(s.state)||s.state.phase!=='ended'||s.tutorial||s.scene||s.replay)return null;
  saveMatch(s);
  refreshMatch();
  if(!ownsBoard(s.state))return {stale:true};
  const run=s.state.arenaRun,result=recordOutcome(s.state);
  return {s,run,result,o:A.opponent(run.stageId)};
 }
 function open(){
  // Opening progress after a match has finished must also settle a dismissed result.
  settleCurrent();if(refreshMatch()&&match?.state.phase==='ended')recordOutcome(match.state);readProgress();const status=A.summary(progress),cur=A.ARENAS[status.arenaIndex],pending=match?.state.phase==='actions'?match:null;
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
   readProgress().selectedDeckId=d.id;saveProgress();
   $('#arena-team').innerHTML=lineup(d)+'<div class="arena-deck-detail">14 cards · 5-card hand · Fixed stats</div>';
  };
  $('#arena-deck').onchange=update;update();
  $('#arena-back').onclick=open;$('#arena-battle').onclick=()=>{const d=list.find(d=>d.id===$('#arena-deck').value)||selected;refreshMatch();const expected=matchBytes;if(match?.state.phase==='actions'){show(`${header(o.mapId,'Practice','Start a fresh battle?',o.portrait)}<p>This will replace your unfinished battle against ${A.opponent(match.state.arenaRun.stageId).name}. Your clears and regular match stay saved.</p><div class="arena-footer"><button id="arena-replace" class="primary">Replace battle</button><button id="arena-keep" class="secondary">Keep current battle</button></div>`);$('#arena-replace').onclick=()=>begin(o,d,expected);$('#arena-keep').onclick=resumeFight;}else begin(o,d,expected);};
 }
 function begin(o,deck,expected){
  const readable=refreshMatch();
  if(matchBytes!==expected){open();toast('Arena save changed. Check the latest battle.');return;}
  // Never bind a replacement to unreadable bytes. A fresh tab with no
  // known checkpoint can still play in memory while storage is disabled.
  if(!readable&&matchBytes){toast('Arena save unavailable. Retry when storage returns.');return;}
  if(readable&&match?.state.phase==='ended'){
   // A rematch must not replace the only recoverable result before settlement.
   const finished=match;
   if(!persisted(finished.state))saveMatch(finished);
   if(!recordOutcome(finished.state)){toast('Arena progress not saved. Retry before replacing this battle.');return;}
  }
  try{E.validateDeck(E.completeDeck(deck),{size:4});const run={arenaId:A.ARENA_ID,stageId:o.id,runId:localSaveId(),deckId:deck.id};launch({objective:'assault',mode:'solo',firstTeam:'S',difficulty:o.difficulty,mapId:o.mapId,south:deck,north:A.opponentDeck(content,o.id),arenaRun:run});staleMatch=false;notify();}catch(error){toast(error.message);}}
 function showResult(){const settled=settleCurrent();if(!settled)return false;if(settled.stale){open();toast('Arena save changed. Check the latest battle.');return true;}const {s,o,run}=settled,won=s.state.winner==='S',draw=s.state.winner===null,p=A.summary(progress),zone=A.arenaOf(o.id),zs=A.arenaStatus(progress,zone.id),zn=A.ARENAS.indexOf(zone)+1,next=A.ALL_OPPONENTS[A.ALL_OPPONENTS.indexOf(o)+1],nextZone=next?A.arenaOf(next.id):null,cleared=progress.completed.includes(o.id),reason=s.state.resultReason==='concession'?'You conceded this battle.':s.state.resultReason==='generalTurnCap'?'Turn limit: remaining general health decided.':s.state.resultReason==='crewExhausted'?'Crews permanently out: remaining general health decided.':won?'The rival general has fallen.':draw?'Both generals held their ground.':'Your general has fallen.';
  const caption=won?(zs.complete?zone.badge:o.name+' cleared'):draw?'An even battle':'Regroup and try again';
  show(`<div class="arena-result-title">${header(o.mapId,'Arena '+zn+' · '+(won?'Victory':draw?'Draw':'Defeat'),caption,won?E.general(s.state,'S').characterId:o.portrait)}<p>${reason}</p></div>
   <div class="arena-result-stat"><div><b>${E.general(s.state,'S').health} – ${E.general(s.state,'N').health}</b><small>General health</small></div><div><b>${Math.ceil(s.state.globalTurn/2)}</b><small>Rounds</small></div><div><b>${zs.cleared} / ${zs.total}</b><small>Encounters cleared</small></div></div>
   ${won?`<div class="arena-reward" data-user-text><span aria-hidden="true">${glyph('won')}</span><div><b>${zs.complete?(nextZone&&nextZone!==zone?'Arena '+(zn+1)+' · '+nextZone.name:zone.badge):next?'Next up · '+next.name:'Encounter cleared'}</b><p>${zs.complete?'All '+zs.total+' rivals defeated. '+zone.badge+' badge saved here.':o.winTip}</p></div></div>`:`<div class="arena-tip"><b>Try this next time</b>${o.tip}</div><p class="arena-note">${p.totalCleared?'Your '+p.totalCleared+' cleared encounter'+(p.totalCleared===1?' is':'s are')+' kept.':'Unlimited retries.'} No cards/progress lost.</p>`}
   ${resultExtra?.(settlement)||''}<button id="arena-next" class="primary arena-battle">${won&&zs.complete&&nextZone&&nextZone!==zone?'Open '+nextZone.name+' →':won&&next&&cleared?'Meet '+next.name+' →':won&&p.complete?'View champion path →':'Choose deck &amp; retry'}</button><div class="arena-footer"><button id="arena-progress" class="secondary">Arena progress</button><button id="arena-replay" class="secondary">Watch replay</button></div>`);
  $('#arena-next').onclick=()=>won&&zs.complete&&nextZone&&nextZone!==zone?open():won&&next&&cleared?brief(next.id):won&&p.complete?open():brief(run.stageId);$('#arena-progress').onclick=open;$('#arena-replay').onclick=watchReplay;return true;
 }
 // A delegated hook works with the current welcome and future independently built home pages.
 function entries(){const pause=$('#return-game');if(pause&&!$('#arena-pause-entry')){const button=document.createElement('button');button.id='arena-pause-entry';button.className='secondary';button.dataset.openArena='';button.textContent=isArena(snapshot().state)?'Arena progress':'Play Arena';const tray=pause.closest('.rope-pause')?.querySelector('.rp-more');if(tray)tray.append(button);else pause.after(button);}if(document.querySelector('[data-open-arena]'))return;const anchor=$('#quick-play');if(!anchor)return;const button=document.createElement('button');button.id='arena-entry';button.className='primary';button.dataset.openArena='';button.textContent='Play Arena →';anchor.before(button);}
 document.addEventListener('click',e=>{
  const entry=e.target.closest?.('[data-open-arena]');
  if(!entry)return;
  e.preventDefault();
  if(entry.id==='arena-pause-entry'&&leaveAfterSave)leaveAfterSave(open);
  else open();
 });
 window.addEventListener('relay:open-arena',open);
 new MutationObserver(entries).observe(document.querySelector('#modal-root')||document.body,{childList:true,subtree:true});
 if(match?.state.phase==='ended')recordOutcome(match.state);
 window.RELAY_ARENA=Object.freeze({open,resume:resumeFight,summary:getSummary});
 return {open,attachMatch,isArena,saveMatch,current,showResult,summary:getSummary};
}
