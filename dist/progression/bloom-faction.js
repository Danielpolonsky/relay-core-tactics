import {enumerationWork} from '../search-enumeration.js';
// Whitelisted card-specific programs. All budgets come from actual leveled printed op data.
const catalog={fac_seed:{'1.b':'tag','2.a':'bury','2.b':'incubate','3.a':'graft','3.b':'tilt'},fac_exchange:{'1.a':'split','1.b':'host','2.a':'twoPatients','2.b':'cleanSpore','3.a':'toll','3.b':'bank'}};
export const bloomFactionBindings={};for(const [id,row] of Object.entries(catalog))for(const [slot,k] of Object.entries(row))bloomFactionBindings[id+'.'+slot]={hook:'colonySpell.'+id+'.'+k,...k==='incubate'&&{summary:'Give one printed Spore now. The remaining dose lands on the same surviving host only after a paid enemy basic attack hits it before your next turn.'}};
const alive=u=>u?.position&&u.health>0,crew=u=>alive(u)&&!u.isGeneral&&!u.isBuilding;
const ready=(card,k)=>Object.values(catalog[card?.definitionId]||{}).includes(k)&&!!card?.training?.hooks?.['colonySpell.'+card.definitionId+'.'+k];
const cap=v=>(v.isGeneral?2:3)-v.shield-(v.pressureDressing?1:0);
function neighbors(s,u,h,side){return Object.values(s.units).filter(v=>crew(v)&&v.team===side&&v.id!==u.id&&h.dist(v.position,u.position)===1);}
export function plans(s,a,t,c,e,h){enumerationWork('generate');const id=c?.definitionId;if(!c?.training||!catalog[id]||!alive(t))return[];const out=[],mk=(kind,x={})=>out.push({kind,...x}),en=id==='fac_seed';if((t.team!==a.team)!==en)return[];
 for(const k of Object.values(catalog[id])){enumerationWork('scan');if(ready(c,k)){if(en){
 if(k==='tag'&&t.spores>0||k==='bury'||k==='incubate')mk(k);
 if(k==='graft'||k==='tilt')for(const v of neighbors(s,t,h,t.team)){enumerationWork('scan');if((v.spores||0)<3)mk(k,{peer:v.id});}}
 else{const hosts=h.foes(a.team).filter(v=>(enumerationWork('scan'),v.spores>0)),adj=neighbors(s,t,h,t.team);if(k==='split'){for(const v of adj){enumerationWork('scan');for(let n=1;n<hosts.length;n++){enumerationWork('scan');if(cap(v)>0)mk(k,{peer:v.id,n});}}}
 if(k==='host'||k==='toll'){for(const u of hosts){enumerationWork('scan');for(const v of neighbors(s,u,h,a.team)){enumerationWork('scan');if(k==='toll'?v.spores>0:v.id!==t.id&&cap(v)>0)mk(k,{host:u.id,peer:v.id});}}}
 if(k==='twoPatients'||k==='cleanSpore'){for(const v of adj){enumerationWork('scan');if(k==='cleanSpore'?v.spores>0:v.health<h.max(v))mk(k,{peer:v.id});}}
 if(k==='bank'&&hosts.length&&!t.sporeGuard)mk(k);}
 }}return out;}
export function cast(s,a,t,card,e,o,h){const k=o.kind,id=card.definitionId,v=s.units[o.peer],host=h.entity(o.host);h.need(ready(card,k)&&alive(t),'This spore program is not equipped');const close=(x,y)=>alive(x)&&alive(y)&&h.dist(x.position,y.position)===1;
 if(id==='fac_seed'){h.need(t.team!==a.team,'Need an enemy host');const n=e.ops[0].amount,expires=s.players[a.team].turnsStarted+1;
  if(k==='tag'){h.need(t.spores>0&&!t.mark&&n>0,'Use a real dose on an already-infected unmarked host');h.spore(t,n-1);h.mark(t,a.team);}
  if(k==='incubate'){h.need(crew(t)&&!t.seedPatient&&(t.spores||0)<3&&n>=2,'Incubation needs a susceptible living host');h.spore(t,1);t.seedPatient={team:a.team,expires,n:n-1};}
  if(k==='bury'){h.need(crew(t)&&!t.buriedSeed,'A movable host cannot carry two buried seeds');t.buriedSeed={team:a.team,expires,n,hex:{...t.position}};}
  if(k==='graft'||k==='tilt'){h.need(crew(v)&&v.team===t.team&&close(v,t)&&(v.spores||0)<3,'A neighboring foe must have room for the existing or excess Spore');
   if(k==='graft'){h.need(t.spores===3,'Graft requires a fully saturated primary');t.spores--;h.spore(v,1);/* transferred existing dose, not a free additional printed re-seed */}else{h.need(t.mark&&(t.spores||0)+n>3,'Tilt requires a Mark and at least one wasted dose');t.mark=null;h.spore(t,n-1);h.spore(v,1);}}
 }else if(id==='fac_exchange'){h.need(t.team===a.team&&!t.isBuilding,'Choose the usual friendly patient');const hosts=h.foes(a.team).filter(v=>v.spores>0),n=hosts.length,heal=e.ops[1].amount;h.need(n,'An infected enemy must fund Communion');const buddy=crew(v)&&v.team===a.team;
  if(k==='split'){h.need(crew(t)&&buddy&&close(t,v)&&Number.isInteger(o.n)&&o.n>=1&&o.n<n&&cap(v)>0&&cap(t)>0,'Split needs two shield recipients and a conserved positive share');h.shield(t,n-o.n);h.shield(v,o.n);}
  if(k==='host'){h.need(hosts.some(u=>u.id===host?.id)&&h.dist(a.position,host.position)<=e.range&&h.los(a.position,host.position)&&buddy&&v.id!==t.id&&close(v,host)&&cap(v)>0,'Name a visible infected host and a different adjacent allied crew');h.shield(v,n);}
  if(k==='twoPatients'||k==='cleanSpore'){h.need(buddy&&close(t,v)&&(k==='twoPatients'?v.health<h.max(v):v.spores>0),'Choose an eligible adjacent allied crew');h.shield(t,n);if(k==='twoPatients')h.heal(v,heal);else v.spores--;}
  if(k==='toll'){h.need(hosts.some(u=>u.id===host?.id)&&buddy&&close(v,host)&&v.spores>0,'Withhold exactly one counted host to remove an adjacent ally’s Spore');h.shield(t,n-1);v.spores--;}
  if(k==='bank'){h.need(!t.sporeGuard&&cap(t)>0,'Cannot bank a second guard or on a capped patient');t.sporeGuard={team:a.team,expires:s.players[a.team].turnsStarted+1,n};}
  if(k!=='twoPatients'&&k!=='cleanSpore')h.heal(t,heal);
 }else throw Error('Unknown colony spell');h.event('colonySpell',{unitId:a.id,choice:k,targetId:t.id,peer:v?.id??null});}
export function entered(s,u,h){if(!alive(u))return;const seed=u.buriedSeed;if(seed&&!h.eq(seed.hex,u.position)){delete u.buriedSeed;if(h.free(seed.hex))(s.seedFields??=[]).push(seed);}
 if(!crew(u)||!s.seedFields?.length)return;const list=s.seedFields.filter(f=>f.team!==u.team&&f.except!==u.id&&h.eq(f.hex,u.position));if(!list.length)return;s.seedFields=s.seedFields.filter(f=>!list.includes(f));for(const f of list)h.spore(u,f.n);h.event('buriedSeedReleased',{unitId:u.id});}
export function beforeHit(s,src,t,h){const g=t.sporeGuard;if(!g||src.team===t.team)return;delete t.sporeGuard;h.shield(t,g.n);}
export function afterBasic(s,src,t,primary,ctx,h){const g=t.seedPatient;if(!g||!ctx.basic||!primary||src.team!==g.team||!crew(t))return;delete t.seedPatient;h.spore(t,g.n);}
export function start(s,t){const n=s.players[t].turnsStarted;for(const u of Object.values(s.units))for(const k of ['seedPatient','buriedSeed','sporeGuard'])if(u[k]?.team===t&&u[k].expires<=n||u[k]&&!alive(u))delete u[k];
 if(s.seedFields)s.seedFields=s.seedFields.filter(f=>f.team!==t||f.expires>n);}
