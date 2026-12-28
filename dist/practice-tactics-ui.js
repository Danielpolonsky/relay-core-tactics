import * as E from './engine.js';
import {customRival,dailyTactic,tacticResult} from './practice-tactics.js';
import {difficultyProfile} from './bot.js';

const $=selector=>document.querySelector('#modal-root '+selector);
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const button=(id,label,primary=false)=>'<button id="'+id+'" class="'+(primary?'primary':'secondary')+'">'+label+'</button>';
const note='<p>Fixed stats. No rewards or records. Your saved battle stays separate.</p>';

export function openDaily({modal,back,launch}){
 const state=dailyTactic();
 const {day,title,goal}=state.practiceSession;
 modal(`<div class="eyebrow">Daily puzzle · ${day}</div><h2>${title}</h2>
  <p><b>${goal}</b></p><p>${state.players.S.energy} energy left. Pause for a hint or restart. A new puzzle opens at local midnight.</p>${note}
  <div class="modal-actions">${button('solve-tactic','Play puzzle',true)}${button('practice-back','Back')}</div>`);
 $('#solve-tactic').onclick=()=>launch(state,back);
 $('#practice-back').onclick=back;
}

export function tacticMenu({modal,state,resume,retry,back}){
 const {day,title,goal,hint}=state.practiceSession,result=tacticResult(state);
 modal(`<div class="eyebrow">Daily puzzle · ${day}</div>
  <h2>${result==='solved'?'Puzzle solved':result?'Turn over':title}</h2>
  <p>${result?title+' · ':''}${goal}</p>
  ${result==='solved'?'<p>Play again to try another solution.</p>':'<details><summary style="padding:12px">Show hint</summary><p>'+hint+'</p></details>'}
  <div class="modal-actions">${!result?button('resume-tactic','Resume puzzle',true):''}
  ${button('retry-tactic',result==='solved'?'Play again':'Restart puzzle',!!result)}${button('practice-back','Back to setup')}</div>`);
 if(!result)$('#resume-tactic').onclick=resume;
 $('#retry-tactic').onclick=retry;
 $('#practice-back').onclick=back;
}

// Keep edits local to the setup flow. Returning from a battle reopens this
// draft, and switching faction starts from a valid deck for that faction.
export function openRivalEditor({modal,back,launch,objective,south,north,mapId,difficulty,firstTeam}){
 let draft=E.completeDeck(north);
 const assault=objective==='assault',presets=assault?E.C.assaultPresets:E.C.presets;
 const option=(id,label,value,disabled=false)=>`<option value="${esc(id)}"${value===id?' selected':''}${disabled?' disabled':''}>${esc(label)}</option>`;
 function editor(){
  modal(`<div class="eyebrow">Advanced practice</div><h2>Custom rival</h2>
   <p>${esc(south.name)} vs ${esc(difficultyProfile(difficulty).name)} bot · ${esc(E.C.maps.find(m=>m.id===mapId).name)} · ${firstTeam==='N'?'Rival starts':'You start'}</p>
   <label>Rival faction<select style="display:block;width:100%" id="rival-faction">${E.C.factions.map(f=>option(f.id,f.name,E.factionOf(draft))).join('')}</select></label>
   <section id="rival-orders" style="padding-top:16px"></section>${note}
   <div class="modal-actions">${button('practice-rival','Play against rival',true)}${button('practice-back','Back to setup')}</div>`);
  $('#practice-back').onclick=back;
  $('#rival-faction').onchange=e=>{
   draft=E.completeDeck(presets.find(d=>E.factionOf(d)===e.target.value));
   refresh();
  };
  $('#practice-rival').onclick=()=>launch(customRival({objective,south,north:draft,mapId,firstTeam,difficulty,
   seed:crypto.getRandomValues(new Uint32Array(1))[0]}),editor);
  refresh();
 }
 function refresh(){
  const faction=E.factionOf(draft),general=E.C.generals.find(g=>g.faction===faction);
  const units=E.C.characters.filter(c=>c.faction===faction);
  const common=E.C.cards.filter(c=>c.kind==='common'&&(!c.faction||c.faction===faction));
  const signature=E.personalCards(draft);
  const slots=(key,choices,label)=>draft[key].map((id,i)=>{
   const options=choices.map(c=>{
    const taken=draft[key].filter(x=>x===c.id).length;
    const cost=c.deploymentCost??c.energy;
    return option(c.id,c.name+' · '+cost,id,c.id!==id&&taken>=(key==='characters'?1:2));
   });
   return `<label>${label} ${i+1}<select id="rival-${key}-${i}" data-slot="${key}" data-index="${i}">${options.join('')}</select></label>`;
  }).join('');
  const host=$('#rival-orders');
  host.innerHTML=`<h3>Crew${assault?' · '+esc(general.name):''}</h3>
   <div class="setup-grid">${slots('characters',units,'Crew')}</div>
   <p aria-live="polite"><b>${signature.length} signature cards</b><br>${signature.map(id=>esc(E.CA[id].name)).join(' · ')||'None'}</p>
   <h3>${draft.commonCards.length} shared cards</h3><p>Up to two copies each. Numbers show energy costs.</p>
   <div class="setup-grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr))">${slots('commonCards',common,'Card')}</div>`;
  host.onchange=e=>{
   const {slot,index}=e.target.dataset;
   if(!slot)return;
   const next=structuredClone(draft);
   next[slot][index]=e.target.value;
   // Adding or removing a signature changes the shared slot count.
   draft=slot==='characters'?E.completeDeck(next):next;
   E.validateDeck(draft,{size:assault?4:3});
   refresh();
   $('#'+e.target.id).focus({preventScroll:true});
  };
 }
 editor();
}
