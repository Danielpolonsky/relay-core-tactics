import {enumerationWork} from '../search-enumeration.js';
// A paid Field Repair splits, converts or defers budgets only after proving actual recipients and unmet HP.
export const repairBindings=Object.fromEntries(['separate','spore','structure','bank','salvage','cover'].map((k,i)=>['cmd_repair.'+(1+(i>>1))+'.'+('ab'[i%2]),{hook:'repair.'+k}]));
const has=(c,k)=>!!c?.training?.hooks?.['repair.'+k],crew=v=>v?.position&&v.health>0&&!v.isBuilding&&!v.isGeneral;
const near=(p,q)=>p&&q&&Math.max(Math.abs(p.q-q.q),Math.abs(p.r-q.r),Math.abs(p.q+p.r-q.q-q.r))===1,capacity=v=>3-v.shield-(v.pressureDressing?1:0);
const among=(s,v)=>Object.values(s.units).filter(w=>crew(w)&&w.team===v.team&&near(w.position,v.position));
export function plans(s,a,card,t){enumerationWork('generate');if(!card?.training||!t?.position||a.team!==t.team||t.isGeneral)return[];if(t.isBuilding)return has(card,'structure')&&near(t.position,a.position)?[{kind:'structure'}]:[];
 const out=[];for(const k of ['separate','spore','bank','salvage','cover']){enumerationWork('scan');if(has(card,k)){if(['separate','salvage','cover'].includes(k))for(const w of among(s,t)){enumerationWork('scan');out.push({kind:k,targetId:w.id});if(k==='separate')out.push({kind:k,targetId:w.id,reverse:true});}else out.push({kind:k});}}return out;
}
export function cast(s,a,t,card,e,plan,h){const k=plan.kind,v=s.units[plan.targetId],need=h.assert;
 need(has(card,k)&&t?.position&&t.team===a.team&&!t.isGeneral&&t.health<h.max(t),'Select a wounded eligible friendly patient');
 const shield=e.shield||0,heal=e.amount,rest=heal-Math.min(heal,h.max(t)-t.health);
 if(k==='structure'){need(t.isBuilding&&near(t.position,a.position),'Only a wounded neighboring friendly building can receive field repairs');const n=Math.min(heal,h.max(t)-t.health);t.health+=n;h.event('fieldRepairBuilding',{unitId:t.id,amount:n});return;}
 need(crew(t)&&!t.isBuilding&&h.visible(a.position,t.position)&&h.distance(a.position,t.position)<=e.range,'Field Repair needs a visible crew in range');
 if(['separate','salvage','cover'].includes(k))need(crew(v)&&v.team===a.team&&near(t.position,v.position),'Second patient must be an adjacent friendly crew');
 if(k==='separate'){const primary=plan.reverse?v:t,ward=plan.reverse?t:v;need(primary.health<h.max(primary)&&capacity(ward)>0&&shield>0,'Need an actual heal and shield at separate patients');h.heal(primary,heal);h.shield(ward,shield);}
 else if(k==='spore'){need(shield>0&&t.spores>0,'Patient has no Spore');h.heal(t,heal);t.spores--;}
 else if(k==='bank'){need(rest>0&&!t.repairBank,'Need excess heal to bank');h.heal(t,heal-rest);h.shield(t,shield);t.repairBank={amount:rest,turn:s.globalTurn};}
 else if(k==='salvage'){need(rest>0&&capacity(v)>0,'Repair must leave an actual point to salvage');h.heal(t,heal-rest);h.shield(t,shield);h.shield(v,1);}
 else if(k==='cover'){need(heal>=2&&v.lastHealthLossTurn===s.globalTurn&&!v.pressureDressing&&capacity(v)>0,'Select an adjacent crew that actually lost HP this turn');h.heal(t,heal-1);h.shield(t,shield);v.pressureDressing={expires:s.players[a.team].turnsStarted+1};}
 else need(false,'Unknown repair mode');h.event('fieldRepairPlan',{unitId:a.id,targetId:t.id,kind:k});
}
export function moved(s,u,heal){const b=u.repairBank;if(!b)return;delete u.repairBank;if(b.turn===s.globalTurn&&crew(u))heal(s,u,b.amount);}
export function end(s){for(const u of Object.values(s.units))if(u.repairBank)delete u.repairBank;}
