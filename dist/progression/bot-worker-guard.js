import {emergencyChoice} from '../family/bot-evaluation.js';
// A planner's voluntary deadline cannot interrupt an unusually costly call already
// on the JS stack. The active game page owns this independent clock. Never apply a
// late result to a newer turn, or pile up old searches. All family matches use bounded planning.
export const EVOLVED_NORMAL_WATCHDOG_MS=2400;
export const hasDecisionDeadline=state=>state?.phase==='actions'&&
 (state.familyVersion===1||!!state.collectionRules&&['standard','normal'].includes(state.difficulty||'standard'));
export function guardedBotWorker(factory,{fallback,arm=setTimeout,disarm=clearTimeout,timeoutMs=EVOLVED_NORMAL_WATCHDOG_MS}={}){
 let worker=null,job=null,loose=null,closed=false;const wrapper={onmessage:null,onerror:null,postMessage,terminate,warm(){if(!closed)init();}};
 function stopClock(){if(job?.timer!=null)disarm(job.timer);}
 function kill(){const w=worker;worker=null;if(w){w.onmessage=null;w.onerror=null;w.terminate();}}
 function emit(x,extra){wrapper.onmessage?.({data:{ticket:x.ticket,...extra}});}
 function best(x){if(x.partial)return x.partial;try{return fallback?.(x.state)||{type:'end'};}catch{return{type:'end'};}}
 function finishFallback(kind){if(!job)return;const x=job;stopClock();job=null;kill();emit(x,{action:best(x),boundedFallback:kind});}
 function init(){if(worker)return;const w=factory();worker=w;
  w.onmessage=event=>{if(w!==worker||closed)return;const d=event.data;if(d.provisional){if(job&&d.ticket===job.ticket&&d.action)job.partial=d.action;return;}
   if(d.ticket!==(job?.ticket??loose))return;
   if(job&&d.ticket===job.ticket){stopClock();const x=job;job=null;if(d.error||!d.action){kill();emit(x,{action:best(x),boundedFallback:'error'});return;}}
   if(loose!==null&&d.ticket===loose)loose=null;wrapper.onmessage?.(event);};
  w.onerror=e=>{if(w!==worker||closed)return;if(job){finishFallback('error');return;}wrapper.onerror?.(e);};
 }
 function postMessage(data){if(closed)throw Error('Bot worker closed');if(job){const prev=job;stopClock();job=null;kill();emit(prev,{error:'Superseded bot turn',action:{type:'end'}});}/* An untimed search still unanswered when the page asks again (pause/resume, new match) is replaced, not queued behind it. */else if(loose!==null){loose=null;kill();}
  const guarded=hasDecisionDeadline(data.state);if(guarded){const current={ticket:data.ticket,state:data.state,partial:null,timer:null};job=current;current.timer=arm(()=>{if(job===current)finishFallback('deadline');},timeoutMs);}else loose=data.ticket;
  try{init();worker.postMessage(data);}catch(err){if(guarded&&job){finishFallback('error');return;}throw err;}
 }
 function terminate(){closed=true;stopClock();job=null;loose=null;kill();}
 return wrapper;
}
// Emergency move only: at most a small fixed set of ordinary reducer probes, never
// full legalActions nor the full search on the UI thread. An ordinary end is always
// safe if the state has no affordable legal attack/deployment/one-step approach.
export function emergencyBotOrder(s,E){
 if(E.C?.familyVersion===1&&s?.familyVersion===undefined)return E.withLegacy(()=>emergencyBotOrder(s,E));
 if(s?.phase!=='actions'||!s.players?.[s.activeTeam]?.energy&&s.familyVersion!==1)return{type:'end'};
 const us=Object.values(s.units||{}).filter(u=>u.team===s.activeTeam),them=Object.values(s.units||{}).filter(u=>u.team!==s.activeTeam&&u.position&&u.health>0);
 const live=us.filter(u=>u.position&&u.health>0);const distance=(p,q)=>Math.max(Math.abs(p.q-q.q),Math.abs(p.r-q.r),Math.abs(p.q+p.r-q.q-q.r));let left=32;
 const ok=a=>{if(left--<=0)return false;try{E.apply(s,a,{record:false});return true;}catch{return false;}};
 const enemies=them.slice().sort((a,b)=>Number(b.isGeneral)-Number(a.isGeneral)||(a.health+a.shield)-(b.health+b.shield));
 let tries=0;if(s.players[s.activeTeam].energy)for(const t of enemies)for(const u of live){if(tries>=12)break;if(distance(u.position,t.position)>2)continue;tries++;const a={type:'basic',action:'jab',actorId:u.id,targetId:t.id};if(ok(a))return a;}
 if(s.familyVersion===1){
  const choice=emergencyChoice(s,E,()=>left-- > 0);
  if(choice)return choice;
  if(!s.players[s.activeTeam].energy)return {type:'end'};
 }
 for(const u of us){if(!E.canDeploy(s,u))continue;const hex=E.deploymentHexes(s,u)[0];if(hex){const a={type:'deploy',unitId:u.id,hex};if(ok(a))return a;}}
 const goal=enemies.find(v=>v.isGeneral)?.position||(s.core?.position||{q:0,r:0});
 const moves=live.filter(u=>!u.isGeneral).flatMap(u=>[[1,0],[-1,0],[0,1],[0,-1],[1,-1],[-1,1]].map(([q,r])=>{const p={q:u.position.q+q,r:u.position.r+r};return{p,u,improve:distance(u.position,goal)-distance(p,goal)};})).filter(x=>x.improve>0).sort((a,b)=>distance(a.p,goal)-distance(b.p,goal));
 for(const {p,u} of moves){if(left<=0)break;const a={type:'basic',action:'step',actorId:u.id,path:[p]};if(ok(a))return a;}return{type:'end'};}
