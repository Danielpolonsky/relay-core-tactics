// Match story, player record and rival-turn recap. Pure data helpers: no DOM, no rules.
// Nothing here changes a match; it only reads commands and events the engine already produced.

export const RECORD_KEY='relay.record.v1';
// Cosmetic titles only. Stats stay fixed and every card stays unlocked.
export const RANKS=Object.freeze([[0,'Seedling'],[1,'Sprout'],[4,'Scout'],[10,'Tactician'],[20,'Captain'],[40,'Marshal'],[75,'Garden Legend']]);
const count=n=>Number.isSafeInteger(n)&&n>=0?n:0;
export function emptyRecord(){return {version:1,games:0,wins:0,losses:0,draws:0,streak:0,bestStreak:0,fastestWin:null,byFaction:{},settled:[],daily:{last:null,streak:0,best:0,wins:0}};}
export function normalizeRecord(value){
 const r=emptyRecord();if(value?.version!==1)return r;
 for(const k of ['games','wins','losses','draws','streak','bestStreak'])r[k]=count(value[k]);
 r.fastestWin=Number.isSafeInteger(value.fastestWin)&&value.fastestWin>0?value.fastestWin:null;
 if(value.byFaction&&typeof value.byFaction==='object')for(const [id,f] of Object.entries(value.byFaction).slice(0,12))if(typeof id==='string'&&id.length<40&&f&&typeof f==='object')r.byFaction[id]={games:count(f.games),wins:count(f.wins)};
 const d=value.daily;if(d&&typeof d==='object'){r.daily={last:isDayKey(d.last)?d.last:null,streak:count(d.streak),best:count(d.best),wins:count(d.wins)};}
 // Keep the latest Arena receipt while its saved board can still be reopened,
 // even if many ordinary games have pushed it out of the bounded recent list.
 if(typeof value.lastArenaRun==='string'&&value.lastArenaRun.length<100)r.lastArenaRun=value.lastArenaRun;
 if(typeof value.lastPracticeId==='string'&&value.lastPracticeId.length<120)r.lastPracticeId=value.lastPracticeId;
 // Guest, account and recovery boards can each outlive the recent history.
 if(value.practiceReceipts&&typeof value.practiceReceipts==='object'){
  r.practiceReceipts=Object.fromEntries(Object.entries(value.practiceReceipts).filter(([slot,id])=>
   /^(?:relay\.recovery\.)?relay\.match\.v7(?::.{1,180})?$/.test(slot)&&typeof id==='string'&&id.length<120));
 }
 if(Array.isArray(value.settled))r.settled=[...new Set(value.settled.filter(id=>typeof id==='string'&&id.length<120))].slice(-60);
 return r;
}
export function rank(record){
 const wins=count(record?.wins);let i=0;while(i+1<RANKS.length&&wins>=RANKS[i+1][0])i++;
 const next=RANKS[i+1]||null;return {index:i,name:RANKS[i][1],next:next?next[1]:null,toNext:next?next[0]-wins:0};
}
// One finished solo match settles once, even if its result screen is opened again after a reload.
export function settleRecord(record,match){
 const r=normalizeRecord(record),{id,outcome,faction,rounds,objective,daily}=match||{};
 if(typeof id!=='string'||!id||!['win','loss','draw'].includes(outcome)||r.settled.includes(id))return {record:r,changed:false};
 const before=rank(r);r.games++;r[outcome==='win'?'wins':outcome==='loss'?'losses':'draws']++;
 if(outcome==='win'){r.streak++;r.bestStreak=Math.max(r.bestStreak,r.streak);if(objective==='assault'&&Number.isSafeInteger(rounds)&&rounds>0)r.fastestWin=r.fastestWin===null?rounds:Math.min(r.fastestWin,rounds);}
 else r.streak=0;
 if(typeof faction==='string'&&faction.length<40){const f=r.byFaction[faction]||{games:0,wins:0};f.games++;if(outcome==='win')f.wins++;r.byFaction[faction]=f;}
 let dailyWin=false;if(outcome==='win'&&isDayKey(daily)&&r.daily.last!==daily&&(!r.daily.last||r.daily.last<daily)){const d=r.daily;d.streak=d.last===previousDay(daily)?d.streak+1:1;d.best=Math.max(d.best,d.streak);d.wins++;d.last=daily;dailyWin=true;}
 r.settled.push(id);r.settled=r.settled.slice(-60);
 const after=rank(r);return {record:r,changed:true,outcome,dailyWin,rankUp:after.index>before.index?after.name:null,bestStreak:outcome==='win'&&r.streak>1&&r.streak===r.bestStreak};
}

// In browsers without Web Locks, a read-write transaction serializes this
// callback across tabs. No profile or match data is stored in this database.
function withRecordTransaction(factory,write){
 return new Promise((resolve,reject)=>{
  const open=factory.open('relay.solo-record-lock',1);
  open.onupgradeneeded=()=>open.result.createObjectStore('mutex');
  open.onerror=()=>reject(open.error);
  open.onsuccess=()=>{
   const db=open.result;
   try{
    const tx=db.transaction('mutex','readwrite');
    const request=tx.objectStore('mutex').get('writer');
    request.onsuccess=()=>{try{resolve(write());}catch(error){reject(error);}};
    tx.onabort=()=>reject(tx.error);
   }catch(error){reject(error);}finally{db.close();}
  };
 });
}

// A privacy setting can leave localStorage writable while both lock APIs
// are missing or denied. Queue this page's calls and let competing renderers
// observe a short-lived claim before touching the shared totals. Storage has
// no atomic compare-and-swap, so also confirm the receipt on a later turn.
// An interrupted page must not block recovery indefinitely.
const localWriters=new WeakMap();
const claimMs=3000,waitMs=5000;
const waitForStorage=()=>new Promise(done=>setTimeout(done,16+Math.floor(Math.random()*12)));
function withStorageWriter(storage,key,write,confirmed){
 const writerKey=key+'.writer';
 async function claim(){
  const deadline=Date.now()+waitMs;
  while(Date.now()<deadline){
   const now=Date.now(),expires=Number(storage.getItem(writerKey)?.split(':')[0]);
   if(expires>now&&expires<=now+claimMs){await waitForStorage();continue;}
   const token=(now+claimMs)+':'+Math.random();
   storage.setItem(writerKey,token);
   try{
    await waitForStorage();
    if(Date.now()>=now+claimMs||storage.getItem(writerKey)!==token)continue;
    const result=write();
    if(!result)return null;
    await waitForStorage();
    if(confirmed())return result;
   }finally{
    if(storage.getItem(writerKey)===token)storage.removeItem(writerKey);
   }
  }
  return null;
 }
 const pending=(localWriters.get(storage)||Promise.resolve()).then(claim);
 localWriters.set(storage,pending.catch(()=>null));
 return pending;
}

async function coordinatedStorageWrite(storage,key,write,confirmed){
 // Only fall through if coordination itself was unavailable. Never retry
 // an actual failed write outside its lock.
 let started=false;
 const commit=()=>{started=true;return write();};
 try{
  const locks=window.navigator.locks;
  if(locks)return await locks.request(key,commit);
 }catch(error){if(started)throw error;}
 try{
  const factory=window.indexedDB;
  if(factory)return await withRecordTransaction(factory,commit);
 }catch(error){if(started)throw error;}
 return withStorageWriter(storage,key,write,confirmed);
}

// Claim the pending slot before sending. Keep network waits outside the
// lock, and never replay a failed write if a fallback loses ownership.
export function claimOrder(key,write,confirmed){
 if(!globalThis.window?.navigator){write();return;}
 let attempted=false;
 return coordinatedStorageWrite(localStorage,key,()=>{
  if(attempted)return null;
  attempted=true;return write();
 },confirmed).then(saved=>{
  if(!saved)throw Error('The saved move changed. Reconnect to check the match.');
 });
}

export function soloRecordId(state,initial){
 // Each new daily attempt reuses the day's seed. Recoveries reuse the saved
 // attempt ID instead. Older boards must still resolve to their original key.
 const attempt=initial.dailyAttemptId;
 if(!state.arenaRun&&isDayKey(state.daily)&&state.daily===initial.daily&&typeof attempt==='string'&&attempt.length>0&&attempt.length<=64)return 'daily-'+state.daily+'-'+attempt;
 // Equal seeds can occur under both catalogs. Keep historical receipt
 // keys and explicit Arena/daily run IDs intact.
 return state.arenaRun?.runId||(initial.familyVersion===1?'family1:':'')+[initial.rngByTeam?.S,initial.rngByTeam?.N,initial.mapId,initial.objective,initial.difficulty,state.daily||''].join('-');
}

// Write the same result from the live board or a verified saved Arena board.
// A failed write is retryable and never credits the in-memory profile alone.
export function saveSoloRecord(storage,state,id,slot){
 const arena=state.arenaRun?.runId;
 const receipt={id:String(id),outcome:state.winner==='S'?'win':state.winner==='N'?'loss':'draw',
  faction:state.players.S.faction,rounds:Math.ceil(state.globalTurn/2),objective:state.objective,daily:state.daily};
 function settle(bytes){
  const record=normalizeRecord(JSON.parse(bytes));
  if(arena?record.lastArenaRun===arena:record.lastPracticeId===receipt.id||record.practiceReceipts?.[slot]===receipt.id)return {record,changed:false};
  const result=settleRecord(record,receipt);
  if(result.changed){
   if(arena)result.record.lastArenaRun=arena;
   else {
    result.record.lastPracticeId=receipt.id;
    if(slot) (result.record.practiceReceipts??={})[slot]=receipt.id;
   }
  }
  return result;
 }
 function write(){
  for(let i=0;i<3;i++){
   const bytes=storage.getItem(RECORD_KEY),result=settle(bytes);
   if(!result.changed)return result;
   if(storage.getItem(RECORD_KEY)!==bytes)continue;
   storage.setItem(RECORD_KEY,JSON.stringify(result.record));
   return result;
  }
  return null;
 }
 // A synchronous reread alone cannot serialize two different renderer processes.
 // Keep the story available immediately but only publish totals after the lock.
 if(!globalThis.window?.navigator)return write();
 const preview=settle(storage.getItem(RECORD_KEY));
 if(!preview.changed)return preview;
 const pending=coordinatedStorageWrite(storage,RECORD_KEY,write,()=>!settle(storage.getItem(RECORD_KEY)).changed);
 return {...preview,pending:pending.catch(()=>null)};
}

// Daily battle: one General Assault matchup per calendar day, identical on every device.
// Built only from existing preset decks, maps and bot levels; no rule changes.
export const isDayKey=k=>typeof k==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(k);
export const dayKey=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
export function previousDay(key){const [y,m,d]=key.split('-').map(Number);return dayKey(new Date(y,m-1,d-1));}
const hash=s=>{let h=2166136261;for(const ch of s){h^=ch.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;};
export function daily(content,key){
 const h=hash('relay-daily:'+key),decks=content.assaultPresets.filter(d=>d.faction&&!/_easy$|^assault_(first_crew|frost_hail)$/.test(d.id)),you=decks[h%decks.length],rivals=decks.filter(d=>d.faction!==you.faction),rival=rivals[Math.floor(h/7)%rivals.length];
 return {key,south:you.id,north:rival.id,mapId:['atrium','depot','crosscut'][Math.floor(h/131)%3],difficulty:Math.floor(h/977)%3?'hard':'standard',seed:hash('relay-daily-seed:'+key)};
}
// Today's daily is "won" once; the streak counts consecutive days won and lapses after a missed day.
export function dailyStatus(record,key){const d=normalizeRecord(record).daily;return {won:d.last===key,streak:d.last===key||d.last===previousDay(key)?d.streak:0,best:d.best,wins:d.wins};}
// A cursor belongs to one local replay. The reducer leaves its input intact,
// so adjacent steps can reuse the displayed board. Keep the last step for
// direction changes and at most seven intermediate boards for longer seeks.
// Keep snapshots private even if the render path annotates a displayed board.
export function replayCursor(E,initial,orders){
 const commands=structuredClone(orders);
 const stride=Math.ceil(commands.length/8)||1;
 const checkpoints=[structuredClone(initial)];
 let index=0,current=checkpoints[0],lastIndex=-1,last;
 return target=>{
  if(!Number.isInteger(target)||target<0||target>commands.length)throw new RangeError('Invalid replay position');
  if(target===index)return structuredClone(current);
  let slot=Math.min(Math.floor(target/stride),checkpoints.length-1);
  let from=slot*stride,next=checkpoints[slot];
  if(index>from&&index<=target){from=index;next=current;}
  if(lastIndex>from&&lastIndex<=target){from=lastIndex;next=last;}
  while(from<target){
   next=E.apply(next,commands[from++]);
   if(from%stride===0&&from<commands.length)checkpoints[from/stride]=next;
  }
  last=current;lastIndex=index;
  current=next;index=target;
  return structuredClone(current);
 };
}
const teamOf=id=>String(id||'').slice(0,1);
const blankUnit=()=>({damage:0,kos:0,taken:0,healed:0});
const blankTeam=()=>({damage:0,kos:0,healing:0,cards:0,deploys:0,lost:0,generalDamage:0});
// Replays the recorded commands and adds up who did what. Returns null if the history cannot be replayed.
export function matchStory(E,initial,history){
 const teams={S:blankTeam(),N:blankTeam()},units={},U=id=>units[id]??=blankUnit();let s=initial;
 try{for(const command of history||[]){
  const next=E.apply(s,command,{record:false}),lastHit={};
  for(const e of next.events){
   if(e.type==='damage'){const t=teamOf(e.unitId),src=e.sourceId,target=next.units[e.unitId]||s.units[e.unitId];if(target)U(e.unitId).taken+=e.amount;
    if(src&&src!==e.unitId&&teamOf(src)!==t&&teams[teamOf(src)]){teams[teamOf(src)].damage+=e.amount;if(next.units[src]||s.units[src])U(src).damage+=e.amount;if(target?.isGeneral)teams[teamOf(src)].generalDamage+=e.amount;lastHit[e.unitId]=src;}}
   else if(e.type==='ko'){const t=teamOf(e.unitId),src=lastHit[e.unitId];if(teams[t])teams[t].lost++;if(src&&teams[teamOf(src)]){teams[teamOf(src)].kos++;if(next.units[src]||s.units[src])U(src).kos++;}}
   else if(e.type==='heal'){const t=teamOf(e.unitId);if(teams[t])teams[t].healing+=e.amount;const actor=command.actorId;if(actor&&teamOf(actor)===t&&(next.units[actor]||s.units[actor]))U(actor).healed+=e.amount;}
   else if(e.type==='play'&&teams[e.team])teams[e.team].cards++;
   else if(e.type==='deploy'&&teams[e.team])teams[e.team].deploys++;
  }
  s=next;
 }}catch{return null;}
 const score=u=>u.damage+u.kos*3+u.healed*.5,mvp={};
 for(const t of ['S','N']){const best=Object.entries(units).filter(([id])=>teamOf(id)===t&&s.units[id]).sort((a,b)=>score(b[1])-score(a[1])||a[0].localeCompare(b[0],'en'))[0];mvp[t]=best&&score(best[1])>0?best[0]:null;}
 return {teams,units,mvp,rounds:Math.ceil(s.globalTurn/2)};
}

// Rival-turn recap: what the other side did while you waited, from your side's point of view.
export function newRecap(){return {deployed:[],hits:{},kos:[],cards:[],built:[],frozen:[],commands:0};}
export function addRecap(recap,command,prev,next,team){
 if(!recap||command.type==='end')return recap;recap.commands++;
 for(const e of next.events){
  if(e.type==='deploy'&&e.team===team)recap.deployed.push(e.unitId);
  else if(e.type==='damage'&&teamOf(e.unitId)!==team&&e.sourceId!==e.unitId&&(prev.units[e.unitId]||next.units[e.unitId]))recap.hits[e.unitId]=(recap.hits[e.unitId]||0)+e.amount;
  else if(e.type==='ko'&&teamOf(e.unitId)!==team)recap.kos.push(e.unitId);
  else if(e.type==='play'&&e.team===team){const id=prev.cardInstances?.[command.cardId]?.definitionId||e.cardId;if(id)recap.cards.push(id);}
  else if(e.type==='build'&&teamOf(e.unitId)===team)recap.built.push(e.name);
  else if(e.type==='freeze'&&teamOf(e.unitId)!==team)recap.frozen.push(e.unitId);
 }
 return recap;
}
// A summary totals the entire turn. A single card name can only describe
// it when that card was the sole order. Keep per-order detail in the journal.
export function recapTitle(recap,cards){
 if(!recap)return '';
 if(recap.commands>1)return recap.commands+' orders';
 return recap.commands===1&&recap.cards.length===1?cards[recap.cards[0]]?.name||'':'';
}
// Short ordered list for display: knockouts and damage first, then what arrived.
export function recapItems(recap){
 if(!recap)return [];const out=[],ko=new Set(recap.kos);
 for(const id of ko)out.push({kind:'ko',unitId:id,amount:recap.hits[id]||0});
 for(const [id,amount] of Object.entries(recap.hits).sort((a,b)=>b[1]-a[1]))if(!ko.has(id))out.push({kind:'hit',unitId:id,amount});
 for(const id of [...new Set(recap.frozen)])if(!ko.has(id))out.push({kind:'frozen',unitId:id});
 for(const id of recap.deployed)out.push({kind:'deploy',unitId:id});
 for(const name of recap.built)out.push({kind:'build',name});
 return out;
}
