import {enumerationWork} from '../search-enumeration.js';
// Coalition-neutral Formation (cmd_guard): optional mutually exclusive rewrites of its real shield budget.
// No new command, hidden cost, random rolls, or damage reduction for its movement brace.
export const formationBindings=Object.fromEntries(['split','clear','reserve','pass','reclaim','rootward'].map((v,i)=>['cmd_guard.'+(1+(i>>1))+'.'+('ab'[i%2]),{hook:'formation.'+v}]));
const has=(card,k)=>!!card?.training?.hooks?.['formation.'+k];
const near=(u,v)=>!!(u?.position&&v?.position&&Math.max(Math.abs(u.position.q-v.position.q),Math.abs(u.position.r-v.position.r),Math.abs(u.position.q+u.position.r-v.position.q-v.position.r))===1);
const crew=u=>u?.position&&u.health>0&&!u.isGeneral&&!u.isBuilding;
const cap=u=>Math.max(0,3-u.shield-(u.pressureDressing?1:0));
export function plans(s,a,card){enumerationWork('generate');if(!card?.training)return [];const out=[];const mates=Object.values(s.units).filter(v=>(enumerationWork('scan'),crew(v)&&a.team===v.team&&near(v,a)));
 for(const k of ['clear','split','reserve','pass','reclaim','rootward']){enumerationWork('scan');if(has(card,k)){
  if(k==='clear'){if(a.mark)out.push({kind:k});continue;}
  for(const v of k==='rootward'?[a,...mates]:mates){enumerationWork('scan');out.push({kind:k,targetId:v.id});}}}return out;
}
export function perform(s,a,card,e,plan,h){
 const {assert,shield,event}=h;const k=plan?.kind,ally=s.units[plan?.targetId];assert(has(card,k)&&['clear','split','reserve','pass','reclaim','rootward'].includes(k),'Formation alternative not equipped');
 const mates=Object.values(s.units).filter(v=>v.id!==a.id&&v.team===a.team&&near(v,a)),adj=crew(ally)&&ally.team===a.team&&near(a,ally),base=e.amount,bonus=mates.length?(e.formationBonus||0):0;
 if(k==='clear'){assert(a.mark&&base+bonus>=1,'Formation needs a Mark to convert');a.mark=null;shield(s,a,base+bonus-1);event(s,'formationCleared',{unitId:a.id});return;}
 assert(adj||(k==='rootward'&&ally?.id===a.id),'Select a neighboring friendly crew');
 if(k==='split'){assert(bonus&&cap(ally)>0,'No transferable formation bonus');shield(s,a,base);shield(s,ally,bonus,false);}
 if(k==='pass'){assert(cap(ally)>0,'Ally has no shield capacity');shield(s,ally,base,false);}
 if(k==='reserve'||k==='reclaim'){assert(!a.formationReserve,'A shield is already reserved');a.formationReserve={recipient:ally.id,amount:base,expiry:s.players[a.team].turnsStarted+1,reclaim:k==='reclaim'};
  // The formation bonus is not also paid to the reserved ally. No duplicate pool.
  if(bonus)shield(s,a,bonus,false);}
 if(k==='rootward'){assert(!ally.formationBrace,'Already protected against forced movement');ally.formationBrace={expires:s.players[ally.team].turnsStarted+1};}
 event(s,'formationPlan',{unitId:a.id,targetId:ally.id,kind:k});
}
export function onHit(s,source,v,amount,h){if(amount<=0||source.team===v.team||!crew(v))return;
 for(const a of Object.values(s.units).sort((x,y)=>x.id.localeCompare(y.id,'en'))){const r=a.formationReserve;if(!r||r.recipient!==v.id||!crew(a)||!near(a,v)||cap(v)<=0)continue;delete a.formationReserve;h.shield(s,v,r.amount,false);h.event(s,'formationInterception',{unitId:a.id,targetId:v.id});}}
export function maintain(s,h,turnTeam=null){
 for(const a of Object.values(s.units)){const r=a.formationReserve,t=!!turnTeam&&turnTeam===a.team,count=s.players[a.team].turnsStarted;
  if(a.formationBrace&&(!crew(a)||t&&a.formationBrace.expires<=count))delete a.formationBrace;
  if(r&&(!crew(a)||!near(a,s.units[r.recipient])||t&&r.expiry<=count)){delete a.formationReserve;if(r.reclaim&&crew(a))h.shield(s,a,r.amount,false);}}
}
export function resists(s,actor,other){return !!(crew(other)&&other.formationBrace&&actor.team!==other.team);}
