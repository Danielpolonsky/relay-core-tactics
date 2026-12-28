import * as E from './engine.js';
import {HISTORY_LIMIT,labels,readHistory,statistics} from './match-history.js';
import {REPLAY_BYTES,decodeReplay,downloadFile} from './portable-replay.js';

const faction=id=>E.C.factions.find(f=>f.id===id).name.replace(/^The /,'');
const crew=id=>E.CH[id].name;
const divider='border-top:1px solid #9a6a3f88;padding:10px 0';
const pair='display:flex;justify-content:space-between;align-items:center;gap:6px';
const note='font-size:14px;line-height:1.35';
const button=(id,label,primary=false)=>`<button type="button" class="${primary?'primary':'secondary'}" id="${id}">${label}</button>`;
const date=new Intl.DateTimeFormat(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
const pageSize=6;

function summary(r,i){
 const result=r.result==='draw'?'Draw':r.mode==='local'?(r.result==='win'?'South wins':'North wins'):r.result==='win'?'Victory':'Defeat';
 return `<article style="${divider};text-align:left">
  <div style="${pair}"><strong style="color:${r.result==='loss'?'#943724':'#1c4a51'}">${result}</strong><span style="${note}">${date.format(r.at)}</span></div>
  <b>${faction(r.faction)} vs ${faction(r.rival)}</b>
  <div style="${note}">${labels[r.mode]} · ${r.objective==='assault'?'Assault':'Heist'} · ${r.rounds} round${r.rounds===1?'':'s'}</div>
  <div style="${note};margin:4px 0 9px">${r.crew.map(crew).join(' · ')}</div>
  ${r.replay?`<div class="replay-controls">${button('watch-'+i,'Watch')}${button('share-'+i,'Share')}</div>`:'<small>Summary only</small>'}
 </article>`;
}
function stats(list){
 const s=statistics(list);
 if(!s.games)return '<p>Finish a match against a rival to see your stats. Pass &amp; play is excluded.</p>';
 return `<div class="log-count">${s.rate}% wins · ${s.games} matches</div>
  <p>${s.wins} wins · ${s.losses} losses · ${s.draws} draws</p>
  <div class="eyebrow">Faction performance</div>
  ${s.factions.map(f=>`<div style="${pair};${divider}"><b>${faction(f.id)}</b><span>${f.wins}/${f.games} wins · ${f.rate}%</span></div>`).join('')}
  <div style="margin:12px 0"><div class="eyebrow">Favorite crew</div>
  ${s.favorites.map(u=>`<div style="${pair};${divider}"><b>${crew(u.id)}</b><span>Picked ${u.games} time${u.games===1?'':'s'}</span></div>`).join('')}</div>
  <p>Based on your recent lineups here. Pass &amp; play and imported replays are excluded.</p>`;
}

export async function openMatchHistory({scope,current,modal,closeButton,home,watch}){
 let list=[],failed=false,page=0,scroll=0;
 try{list=await readHistory(scope);}catch{failed=true;}
 if(!current())return;
 const $=selector=>document.querySelector('#modal-root '+selector);
 function show(title,html,back){
  modal(closeButton()+'<h2>'+title+'</h2><div data-user-text id="history-body">'+html+
   '<div role="status" id="history-status" style="margin:10px 0;color:#803223"></div>'+
   button('history-back',back?'Back to history':'Back to Home')+'</div>','match-sheet standard-sheet history-sheet');
  $('[data-close]').onclick=$('#history-back').onclick=back||home;
  return $('#history-body');
 }
 function message(text){
  const status=$('#history-status');
  if(status){status.textContent=text;status.scrollIntoView({block:'nearest'});}
 }
 function recent(){
  const start=page*pageSize,rows=list.slice(start,start+pageSize),pages=Math.ceil(list.length/pageSize);
  show('Match history',`
   <div class="replay-controls">${button('history-stats','Stats')}${button('history-import','Import')}</div>
   <p>${failed?'Local history is unavailable. You can still watch a replay file.':list.length?'Last '+HISTORY_LIMIT+' matches on this device.':'Finish a match to start your history on this device.'}</p>
   ${rows.map(summary).join('')}
   ${pages>1?`<div class="log-count">Page ${page+1} of ${pages}</div><div class="replay-controls">${button('newer','Newer')}${button('older','Older')}</div>`:''}`);
  $('#history-stats').onclick=()=>show('Player stats',stats(list),recent);
  $('#history-import').onclick=importSheet;
  rows.forEach((r,i)=>{
   if(!r.replay)return;
   $('#watch-'+i).onclick=()=>{
    scroll=$('.history-sheet').scrollTop;
    play(r.replay);
   };
   $('#share-'+i).onclick=()=>{
    scroll=$('.history-sheet').scrollTop;
    try{
     // Never forward raw localStorage bytes, even after decoding.
     const {initial,commands}=decodeReplay(r.replay);
     share(JSON.stringify({game:'RELAY',version:1,initial,commands}));
    }catch{message('This replay is incompatible with this version of Relay.');}
   };
  });
  if(pages>1){
   $('#newer').disabled=page===0;$('#older').disabled=page+1===pages;
   $('#newer').onclick=()=>{page--;scroll=0;recent();};
   $('#older').onclick=()=>{page++;scroll=0;recent();};
  }
  $('.history-sheet').scrollTop=scroll;
 }
 function share(text){
  const host=show('Share replay',`<p>Includes both decks, their draw order and all moves. No account or room details. Send the file or text yourself.</p>
   <div class="modal-actions">${button('save-replay','Save replay file',true)}${button('copy-replay','Copy replay text')}</div>`,recent);
  $('#save-replay').onclick=()=>downloadFile(text);
  $('#copy-replay').onclick=async()=>{
   try{await navigator.clipboard.writeText(text);if(host.isConnected)message('Replay copied.');}
   catch{if(host.isConnected)message('Clipboard unavailable. Save the file instead.');}
  };
 }
 function play(text){
  try{watch(decodeReplay(text),recent);}
  catch{message('Invalid or incompatible replay. Choose a Relay JSON file or paste the complete replay text.');}
 }
 function importSheet(){
  const host=show('Import replay',`<p>Watch a Relay JSON file up to 128 KB. Watching never changes your save, stats or rewards.</p>
   <input id="replay-file" type="file" accept=".json,application/json" hidden>
   ${button('choose-replay','Choose replay file',true)}
   <label for="replay-text" style="display:block;margin:16px 0 6px">Or paste replay text</label>
   <textarea id="replay-text" rows="3" spellcheck="false" autocapitalize="off" autocomplete="off" style="width:100%;box-sizing:border-box;font-size:16px;color:#211c2a;background:#fff3d3;border:1px solid #9a6a3f"></textarea>
   ${button('watch-text','Watch pasted replay')}`,recent);
  const file=$('#replay-file'),input=$('#replay-text');
  $('#choose-replay').onclick=()=>file.click();
  const tooLarge=()=>message('Replay too large. The limit is 128 KB.');
  file.onchange=async()=>{
   const selected=file.files[0];file.value='';
   if(!selected)return;
   if(selected.size>REPLAY_BYTES)return tooLarge();
   try{
    const text=new TextDecoder('utf-8',{fatal:true}).decode(await selected.arrayBuffer());
    if(host.isConnected)play(text);
   }catch{if(host.isConnected)message('Could not read this replay file.');}
  };
  $('#watch-text').onclick=()=>input.value.length>REPLAY_BYTES?tooLarge():play(input.value);
 }
 recent();
}
