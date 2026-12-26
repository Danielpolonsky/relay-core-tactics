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
 else if(outcome==='loss')r.streak=0;
 if(typeof faction==='string'&&faction.length<40){const f=r.byFaction[faction]||{games:0,wins:0};f.games++;if(outcome==='win')f.wins++;r.byFaction[faction]=f;}
 let dailyWin=false;if(outcome==='win'&&isDayKey(daily)&&r.daily.last!==daily&&(!r.daily.last||r.daily.last<daily)){const d=r.daily;d.streak=d.last===previousDay(daily)?d.streak+1:1;d.best=Math.max(d.best,d.streak);d.wins++;d.last=daily;dailyWin=true;}
 r.settled.push(id);r.settled=r.settled.slice(-60);
 const after=rank(r);return {record:r,changed:true,outcome,dailyWin,rankUp:after.index>before.index?after.name:null,bestStreak:outcome==='win'&&r.streak>1&&r.streak===r.bestStreak};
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
