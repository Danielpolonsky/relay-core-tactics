import {enumerationWork} from '../search-enumeration.js';
// Paid Circuit support. Printed shield/attack/readiness are redirected rather than cloned.
// Every held effect records the exact budget and unspent action when the card was cast.
const cards={fac_overcharge:['transfer','shieldPeer','counter','moveOld','settle','pierce'],fac_grid:[null,'row','split','reserve','overflow','shunt'],fac_reboot:['step','passShield','relay','last','bank','matchCleanse']};
export const circuitSupportBindings={};for(const[id,ks]of Object.entries(cards))ks.forEach((k,i)=>{if(k)circuitSupportBindings[id+'.'+(1+(i>>1))+'.'+'ab'[i%2]]={hook:'circuitSupport.'+id+'.'+k,...k==='transfer'&&{summary:'Nominate an adjacent ally. Before the target’s next paid basic action this turn, it hands off its unspent printed Power if they are still side by side.'},...k==='last'&&{summary:'Cleanse normally and restore the target’s most recently paid Move or Jab this turn. A previously granted extra use cannot be renewed.'},...k==='counter'&&{summary:'Reserve the printed Power for this crew’s next real retaliation before its next friendly turn; no direct-hit Power or free attack.'},...k==='settle'&&{summary:'Grant ordinary next-hit Power. If the crew never spent that grant by turn end, trade it for one shield, not another attack.'}};});
const near=(a,b,h)=>a?.position&&b?.position&&h.dist(a.position,b.position)===1,crew=u=>u?.position&&u.health>0&&!u.isBuilding&&!u.isGeneral,ready=(c,k)=>cards[c?.definitionId]?.includes(k)&&!!c?.training?.hooks?.['circuitSupport.'+c.definitionId+'.'+k],room=u=>u?.position?(u.isGeneral?2:3)-u.shield-(u.pressureDressing?1:0):0;
const statuses=['mark','root','spores','cold'];
function bad(q,u,h){return q==='cold'?h.cold(u):!!u[q];}
function clear(s,u,q,h){if(!bad(q,u,h))return false;if(q==='cold')h.thaw(u);else u[q]=q==='spores'?0:null;return true;}
function cleanse(s,u,h,choose=null){let n=0;for(const q of choose?[choose]:statuses)n+=Number(clear(s,u,q,h));if(n)h.event('cleanse',{unitId:u.id,amount:n});return n;}
function poweredFriends(s,a,h){return h.circuit(a).filter(v=>crew(v)&&v.team===a.team);}
function last(s,u){return u?.lastPaidBasic?.turn===s.globalTurn?u.lastPaidBasic.action:null;}
const active=(k,u,s)=>k==='step'?u.basicMoveTurn===s.globalTurn:u.basicJabTurn===s.globalTurn;
export function plans(s,a,t,c,e,h){enumerationWork('generate');if(!c?.training||!cards[c.definitionId])return[];const us=Object.values(s.units).filter(crew),out=[],mk=(kind,x={})=>out.push({kind,...x});for(const k of cards[c.definitionId]){enumerationWork('scan');if(k&&ready(c,k)){
 if(c.definitionId==='fac_overcharge'){if(!crew(t)||t.team!==a.team)continue;const neighbors=us.filter(v=>(enumerationWork('scan'),v.team===a.team&&near(t,v,h)));
  if(['transfer','shieldPeer','moveOld'].includes(k)){for(const v of neighbors){enumerationWork('scan');mk(k,{peer:v.id});}}else mk(k);}
 if(c.definitionId==='fac_grid'){const close=us.filter(v=>(enumerationWork('scan'),v.team===a.team&&h.dist(a.position,v.position)<=e.ops[0].radius));if(k==='row')for(const dir of h.dirs.slice(0,3)){enumerationWork('scan');mk(k,{dir});}
  if(k==='split')for(const t of close){enumerationWork('scan');for(const v of close.filter(v=>(enumerationWork('scan'),v.id>t.id&&near(t,v,h)))){enumerationWork('scan');for(let n=1;n<e.ops[0].amount;n++){enumerationWork('scan');mk(k,{unit:t.id,peer:v.id,n});}}}
  if(k==='reserve')for(const v of close.filter(v=>(enumerationWork('scan'),room(v)>0&&!v.gridGuard))){enumerationWork('scan');mk(k,{unit:v.id});}
  if(k==='overflow'||k==='shunt')for(const u of close.filter(v=>(enumerationWork('scan'),room(v)<e.ops[0].amount))){enumerationWork('scan');for(const v of (k==='overflow'?poweredFriends(s,u,h):us.filter(v=>(enumerationWork('scan'),v.team===a.team&&near(v,u,h))))){enumerationWork('scan');if(k==='overflow'?h.dist(a.position,v.position)>e.ops[0].radius&&room(v)>0:v.mark&&v.health<h.max(v))mk(k,{unit:u.id,peer:v.id});}}
 }
 if(c.definitionId==='fac_reboot'&&crew(t)&&t.team===a.team){if(k==='relay')for(const v of us.filter(v=>(enumerationWork('scan'),v.team===t.team&&near(t,v,h)))){enumerationWork('scan');for(const action of ['step','jab']){enumerationWork('scan');if(h.canReady(v,action))mk(k,{peer:v.id,action});
  else{}}}if(k==='matchCleanse')for(const v of us.filter(v=>(enumerationWork('scan'),v.team===t.team&&near(t,v,h)))){enumerationWork('scan');for(const q of statuses){enumerationWork('scan');if(bad(q,t,h)&&bad(q,v,h))mk(k,{peer:v.id,status:q});}}
  if(['step','passShield','last'].includes(k))mk(k);if(k==='bank')for(const action of ['step','jab']){enumerationWork('scan');mk(k,{action});}}
 }}return out;}
export function cast(s,a,t,c,e,o,h){const k=o.kind,id=c.definitionId,v=s.units[o.peer],u=s.units[o.unit],same=v=>crew(v)&&v.team===a.team;h.need(ready(c,k),'Choose an equipped Circuit program');
 if(id==='fac_overcharge'){h.need(same(t),'Choose an allied crew for Overcharge');const n=e.ops[0].amount,old=t.power||0;
 if(k==='transfer'||k==='shieldPeer'||k==='moveOld')h.need(same(v)&&near(t,v,h),'Select a friendly crew adjacent to the primary');
 if(k==='transfer'){h.need(n>old&&!t.handoffPower&&(v.power||0)<n-old,'Only the unspent new Power can transfer');t.power=n;t.handoffPower={peer:v.id,amount:n-old,turn:s.globalTurn};}
 if(k==='shieldPeer'){h.need(room(v)>0,'No shield capacity');h.gift(v,n);}
 if(k==='moveOld'){h.need(old>0&&v.health<h.max(v)&&(v.power||0)<old,'Need existing Power and a wounded recipient');t.power=0;delete t.handoffPower;delete t.settlePower;v.power= Math.max(v.power||0,old);}
 if(k==='counter'){h.need(h.counters(t)&&!t.counterCharge,'Only a crew with an actual retaliation can reserve Power');t.counterCharge={n,expires:s.players[t.team].turnsStarted+1};}
 if(k==='settle'){h.need(!t.settlePower&&n>old,'Need newly granted Power, not a duplicate reserve');t.power=n;t.settlePower={grant:n-old,turn:s.globalTurn};}
 if(k==='pierce'){h.need(!t.pierceCharge,'This crew already has one reserved piercing hit');t.pierceCharge={n,turn:s.globalTurn};}
 }else if(id==='fac_grid'){const op=e.ops[0],n=op.amount,all=h.allies(a.team).filter(v=>h.dist(a.position,v.position)<=op.radius),member=u=>all.some(v=>v.id===u?.id);
 if(k==='row'){h.need(h.dirs.some(d=>h.eq(d,o.dir)),'Choose a hex row through caster');const aligned=v=>{const d={q:v.position.q-a.position.q,r:v.position.r-a.position.r};return d.q*o.dir.r===d.r*o.dir.q;};h.need(all.some(v=>aligned(v)&&room(v)>0),'Row has no recipient');for(const v of all.filter(aligned))h.shield(v,n);}
 if(k==='split'){h.need(same(u)&&same(v)&&member(u)&&member(v)&&near(u,v,h)&&room(u)>0&&room(v)>0&&Number.isInteger(o.n)&&o.n>=1&&o.n<n,'Divide a single budget between two adjacent affected crew');h.shield(u,n-o.n);h.shield(v,o.n);}
 if(k==='reserve'){h.need(same(u)&&member(u)&&room(u)>0&&!u.gridGuard,'Choose one normally served crew with room');for(const v of all)if(v.id!==u.id)h.shield(v,n);u.gridGuard={n,expires:s.players[a.team].turnsStarted+1};}
 if(k==='overflow'||k==='shunt'){h.need(same(u)&&member(u)&&room(u)<n&&same(v),'A real Grid recipient must overflow its shield cap');const chain=poweredFriends(s,u,h);h.need(chain.some(x=>x.id!==u.id),'Donor needs a real Circuit connection');
 if(k==='overflow')h.need(!member(v)&&chain.some(x=>x.id===v.id)&&room(v)>0,'Choose a connected crew outside the normal Grid');
 else h.need(room(u)===0&&near(u,v,h)&&v.mark&&v.health<h.max(v),'A full connected donor can cleanse one wounded adjacent ally’s Mark');
 for(const w of all)h.shield(w,n);if(k==='overflow')h.gift(v,1);else v.mark=null;}
 }else{h.need(same(t),'Choose an allied crew for Recalibrate');
 if(k==='relay'||k==='matchCleanse')h.need(same(v)&&near(t,v,h),'Choose an eligible adjacent ally');
 if(k==='step'){h.need(h.canReady(t,'step'),'Normal Move must already be spent');cleanse(s,t,h);h.ready(t,'step');}
 if(k==='passShield'){h.need(h.canReady(t,'jab')&&a.shield>0&&room(t)>0,'Need a transferable shield and one spent regular Jab');h.ready(t,'jab');a.shield--;h.gift(t,1);}
 if(k==='relay'){h.need(['step','jab'].includes(o.action)&&h.canReady(v,o.action)&&statuses.some(q=>bad(q,t,h)),'A real cleanse and a neighboring spent action are required');cleanse(s,t,h);h.ready(v,o.action);}
 if(k==='last'){const act=last(s,t);h.need(act&&h.canReady(t,act),'Restore the actual last Move/Jab paid by this crew this turn');cleanse(s,t,h);h.ready(t,act);}
 if(k==='bank'){h.need(['step','jab'].includes(o.action)&&!active(o.action,t,s)&&!t.resetBank&&t[o.action==='step'?'extraMoveReadiedTurn':'extraJabReadiedTurn']!==s.globalTurn,'Cannot bank a spent or already refreshed action');cleanse(s,t,h);t.resetBank={action:o.action,turn:s.globalTurn};}
 if(k==='matchCleanse'){h.need(statuses.includes(o.status)&&bad(o.status,t,h)&&bad(o.status,v,h),'Both patients must have the same actual harmful condition');cleanse(s,t,h);cleanse(s,v,h,o.status);}
 }h.event('circuitSupport',{unitId:a.id,targetId:t?.id??a.id,kind:k});}
export function beforeBasic(s,a,h){const x=a.handoffPower;if(!x)return;delete a.handoffPower;const v=s.units[x.peer];if(x.turn!==s.globalTurn||!crew(v)||!near(a,v,h)||a.power<x.amount||(v.power||0)>=x.amount)return;a.power-=x.amount;v.power=Math.max(v.power||0,x.amount);h.event('powerHandoff',{unitId:a.id,targetId:v.id,amount:x.amount});}
export function onPowerSpent(u){delete u.handoffPower;delete u.settlePower;}
export function retaliation(u,ctx){if(!ctx.retaliation||!u.counterCharge)return 0;const n=u.counterCharge.n;delete u.counterCharge;return n;}
export function pierce(u,primary){if(!primary||!u.pierceCharge)return 0;const n=u.pierceCharge.n;delete u.pierceCharge;return n;}
export function guard(u,h){if(!u.gridGuard)return;const n=u.gridGuard.n;delete u.gridGuard;h.shield(u,n);}
export function afterBasic(s,a,c,h){if(!a||!['step','jab'].includes(c.action))return;a.lastPaidBasic={turn:s.globalTurn,action:c.action};const b=a.resetBank;if(!b||b.turn!==s.globalTurn||b.action!==c.action||!h.canReady(a,c.action))return;delete a.resetBank;h.ready(a,c.action);}
export function end(s,h){for(const u of Object.values(s.units)){if(u.settlePower&&u.settlePower.turn===s.globalTurn&&u.power>=u.settlePower.grant&&crew(u))h.gift(u,1);delete u.settlePower;delete u.handoffPower;delete u.pierceCharge;delete u.resetBank;}}
export function start(s,t){for(const u of Object.values(s.units))if(u.team===t){if(u.counterCharge?.expires<=s.players[t].turnsStarted)delete u.counterCharge;if(u.gridGuard?.expires<=s.players[t].turnsStarted)delete u.gridGuard;}}
