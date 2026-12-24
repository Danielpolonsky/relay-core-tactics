import {enumerationWork} from '../search-enumeration.js';
// EMP Field redistributes one printed area. Delayed fields use the caster's position at cast time;
// an opponent can see the marked center, avoid it, or let the single charge expire.
const keys=['exclude','armor','ground','delay','spotter','cut'];
export const empBindings=Object.fromEntries(keys.map((k,i)=>['cmd_jam.'+(1+(i>>1))+'.'+('ab'[i%2]),{hook:'emp.'+k}]));
const has=(c,k)=>keys.includes(k)&&!!c?.training?.hooks?.['emp.'+k];
const coord=p=>p&&Number.isSafeInteger(p.q)&&Number.isSafeInteger(p.r);
const near=(h,p,q)=>h.dist(p,q)<=1;
const recipients=(s,team,origin,center,h)=>h.foes(team).filter(u=>near(h,u.position,center)&&(!u.isGeneral||h.dist(origin,u.position)<=2));
function pulse(list,center,team,n,h,o={}){
 for(const u of list){if(o.kind==='exclude'&&o.skip&&h.eq(o.skip,u.position))continue;
  if(o.kind==='cut'&&u.id!==o.unitId)continue;
  const traded=o.kind==='ground'&&u.id===o.unitId;
  if(traded)u.mark=null;
  u.shield=Math.max(0,u.shield-(o.kind==='cut'?u.shield:n+(traded||o.kind==='armor'?1:0)));
  if(o.kind==='cut'){u.power=0;}else if(o.kind!=='armor'&&!traded)h.mark(u,team);
 }
}
export function plans(s,a,c,center,e,h){enumerationWork('generate');if(!c?.training||!coord(center)||h.wall(center))return[];const out=[],list=recipients(s,a.team,a.position,center,h),valid=h.dist(a.position,center)<=e.range&&h.los(a.position,center);
 if(valid){
  if(has(c,'exclude')&&list.length>1)for(const u of list){enumerationWork('scan');out.push({kind:'exclude',skip:u.position});}
  if(has(c,'armor')&&list.some(u=>(enumerationWork('scan'),u.shield>0)))out.push({kind:'armor'});
  if(has(c,'ground'))for(const u of list){enumerationWork('scan');if(u.mark&&u.shield>0)out.push({kind:'ground',unitId:u.id});}
  if(has(c,'delay'))out.push({kind:'delay'});
  if(has(c,'cut'))for(const u of list){enumerationWork('scan');if(u.shield>0||u.power>0)out.push({kind:'cut',unitId:u.id});}
 }
 if(has(c,'spotter')&&s.players[a.team].empSpotterTurn!==s.globalTurn&&list.length)for(const v of Object.values(s.units)){enumerationWork('scan');if(v.position&&v.team===a.team&&!v.isGeneral&&v.id!==a.id&&v.shield>0&&h.dist(v.position,a.position)===1&&h.dist(v.position,center)<=e.range&&h.los(v.position,center))out.push({kind:'spotter',unitId:v.id});}
 return out;
}
export function cast(s,a,c,p,e,o,h){h.need(has(c,o.kind)&&coord(p)&&!h.wall(p),'Choose an equipped EMP option and a legal hex');let origin=a.position;
 if(o.kind==='spotter'){const v=s.units[o.unitId];h.need(v?.position&&v.team===a.team&&v.id!==a.id&&!v.isGeneral&&v.shield>0&&h.dist(v.position,a.position)===1&&s.players[a.team].empSpotterTurn!==s.globalTurn,'Need an adjacent shielded crew spotter once per turn');origin=v.position;s.players[a.team].empSpotterTurn=s.globalTurn;}
 h.need(h.dist(origin,p)<=e.range&&h.los(origin,p),'EMP needs visible ground in range of its origin');
 const list=recipients(s,a.team,a.position,p,h),t=list.find(u=>u.id===o.unitId);
 if(o.kind==='delay'){
   h.need(!(s.empFields||[]).some(f=>f.team===a.team&&h.eq(f.center,p)),'This hex already has an allied delayed EMP');
   (s.empFields??=[]).push({team:a.team,center:{...p},origin:{...a.position},strip:e.stripShield,expires:s.players[a.team].turnsStarted+1});h.event('empArmed',{team:a.team,position:{...p}});return;
 }
 h.need(list.length,'No enemies in the field');
 if(o.kind==='exclude')h.need(coord(o.skip)&&list.some(u=>h.eq(o.skip,u.position))&&list.some(u=>!h.eq(o.skip,u.position)),'Choose an occupied enemy sector and leave an affected enemy');
 if(o.kind==='armor')h.need(list.some(u=>u.shield>0),'No shield to drain');
 if(o.kind==='ground')h.need(t&&t.mark&&t.shield>0,'Trade a current Mark from an enemy with shield');
 if(o.kind==='cut')h.need(t&&(t.shield>0||t.power>0),'Choose an enemy with shield or a next-hit Power bonus');
 pulse(list,p,a.team,e.stripShield,h,o);h.event('empChoice',{kind:o.kind,position:{...p},targetId:t?.id??null});
}
export function entered(s,u,h){if(!u?.position||!s.empFields?.length)return;const mine=s.empFields.find(f=>f.team!==u.team&&h.eq(f.center,u.position));if(!mine)return;
 const list=recipients(s,mine.team,mine.origin,mine.center,h);if(!list.some(v=>v.id===u.id))return;
 s.empFields=s.empFields.filter(f=>f!==mine);pulse(list,mine.center,mine.team,mine.strip,h);h.event('empReleased',{unitId:u.id,position:{...mine.center}});
}
export function start(s,t){if(s.empFields)s.empFields=s.empFields.filter(f=>f.team!==t||f.expires>s.players[t].turnsStarted);}
