// Offline analysis only. Pipe one local serverSnapshot object per JSONL line
// into node tools/ferry-results.mjs. Never log the input, player names, IDs,
// hands, account data or commands. This does not connect to a live journal.
import {createInterface} from 'node:readline';
import {pathToFileURL} from 'node:url';

const factions=['robots','aliens','squirrels','frost'];
const seats=['S','N'];
const result=()=>({games:0,wins:0,draws:0});
function add(total,winner,seat){
 total.games++;
 if(winner===seat)total.wins++;
 if(winner===null)total.draws++;
}
function requireValid(ok){
 if(!ok)throw new Error('Invalid ranked journal record');
}
function opening(board){
 const first=board.firstTeam;
 requireValid(seats.includes(first));
 if(!board.openingRule)return 'original';
 requireValid(board.openingRule==='ranked-reply-v1');
 const general=Object.values(board.units).find(u=>u.isGeneral&&u.team!==first);
 requireValid(general&&[0,1].includes(general.shield));
 return general.shield?'energyAndShield':'energyOnly';
}

// Only count completed battles once, even if a rejoin or retry exported the
// same result again. A surrender or idle expiry is not a combat win here.
export async function rankedResults(records){
 const seen=new Set();
 const out={skipped:{other:0,unfinished:0,repeated:0},ranked:{},'ranked-ai':{}};
 for await(const record of records){
  requireValid(typeof record?.kind==='string');
  const {kind,id,state,initial}=record;
  if(!['ranked','ranked-ai'].includes(kind)){out.skipped.other++;continue;}
  requireValid(typeof id==='string'&&id.length>0&&state&&initial);
  if(state.phase!=='ended'||record.abandonedAt!=null){out.skipped.unfinished++;continue;}
  if(seen.has(id)){out.skipped.repeated++;continue;}
  seen.add(id);
  const {winner,resultReason}=state;
  requireValid(winner===null||seats.includes(winner));
  const first=initial.firstTeam,rule=opening(initial);
  const bucket=out[kind][rule]??={opener:result(),turnCaps:0,timeouts:0,concessions:0,
   humanFirst:result(),humanSecond:result(),byFaction:{}};
  if(record.timedOutSeat){bucket.timeouts++;continue;}
  if(resultReason==='concession'){bucket.concessions++;continue;}
  requireValid(['generalDefeated','generalTurnCap'].includes(resultReason));
  if(resultReason==='generalTurnCap')bucket.turnCaps++;
  add(bucket.opener,winner,first);
  // Human vs human supplies two player appearances. AI rivals are always North.
  for(const seat of kind==='ranked'?seats:['S']){
   const key=initial.players?.[seat]?.faction;
   requireValid(factions.includes(key));
   add(seat===first?bucket.humanFirst:bucket.humanSecond,winner,seat);
   add(bucket.byFaction[key]??=result(),winner,seat);
  }
 }
 return out;
}

async function* input(){
 for await(const line of createInterface({input:process.stdin,crlfDelay:Infinity})){
  if(line.trim())yield JSON.parse(line);
 }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{console.log(JSON.stringify(await rankedResults(input()),null,2));}
 catch{
  console.error('Cannot summarize the local export. Check for invalid JSON or unsupported ranked records.');
  process.exitCode=1;
 }
}
