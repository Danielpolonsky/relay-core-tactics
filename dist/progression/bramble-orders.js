import {enumerationWork} from '../search-enumeration.js';
// Optional command programs. Costs, readiness, life-cycle and immutable command validation
// remain in E.apply. Only use the branch from this particular card's frozen training.
const definitions={
 fac_barrage:[null,'snare','spot','split','waymark','shunt'],
 fac_pincer:['flank','signal','scoot','donate','cover','pursue'],
 fac_rally:['divide','redirect','wait','bank','handoff','protect']
};
export const bindings={};for(const [id,opts]of Object.entries(definitions))opts.forEach((k,i)=>{if(k)bindings[id+'.'+(1+(i>>1))+'.'+'ab'[i%2]]={hook:'brambleOrder.'+id+'.'+k};});
const crew=u=>!!u?.position&&u.health>0&&!u.isGeneral&&!u.isBuilding;
const living=u=>u?.position&&u.health>0;
const own=(s,a)=>Object.values(s.units).filter(u=>crew(u)&&u.team===a.team);
const same=(a,b)=>a?.q===b?.q&&a?.r===b?.r;
const near=(h,a,b)=>!!a?.position&&!!b?.position&&h.dist(a.position,b.position)===1;
const token=(c,k)=>'brambleOrder.'+c.definitionId+'.'+k;
const equipped=(c,k)=>!!definitions[c?.definitionId]?.includes(k)&&!!c.training?.hooks?.[token(c,k)];
const fresh=(s,u,slot)=>u[slot==='step'?'extraMoveReadiedTurn':'extraJabReadiedTurn']!==s.globalTurn;
export const supports=id=>Object.hasOwn(definitions,id);
function legalTarget(h,a,t,range,origin=a){return !!living(t)&&h.dist(a.position,t.position)<=Math.min(range,t.isGeneral&&a.team!==t.team?2:Infinity)&&h.los(origin.position,t.position);}
function store(s,a,k,p,n=1,u=null,end=false){let fields=s.brambleMarks??=[];if(!fields.some(z=>same(z.p,p)))fields.push({k,p:{...p},team:a.team,actor:a.id,n,only:u,end,expires:s.players[a.team].turnsStarted+1});else throw Error('One Bramble marker per hex');}
function bank(s,t,slot,mayPass){if(!fresh(s,t,slot)||t.packReserve)throw Error('This basic slot is already refreshed or reserved');t.packReserve={slot,mayPass,turn:s.globalTurn,life:t.deployments};}
export function end(s,t){if(s.brambleMarks)s.brambleMarks=s.brambleMarks.filter(f=>f.team!==t||!f.end);for(const u of Object.values(s.units))if(u.team===t)delete u.packReserve;}
export function start(s,t){if(s.brambleMarks)s.brambleMarks=s.brambleMarks.filter(f=>f.team!==t||f.expires>s.players[t].turnsStarted);}
export function enter(s,u,h){if(!living(u)||s.phase!=='actions')return;const i=s.brambleMarks?.findIndex(f=>same(f.p,u.position)&&f.team!==u.team);if(i>=0){const [f]=s.brambleMarks.splice(i,1);if(f.k==='snare'){const a=s.units[f.actor];if(a)h.trap(a,u,f.n,f.p);}else if(f.k==='waymark')h.mark(u,f.team);h.event('packFieldTriggered',{kind:f.k,unitId:u.id,hex:f.p});}}
export function afterBasic(s,u,slot,h){if(!crew(u))return;const r=u.packReserve;if(!r||r.life!==u.deployments||r.turn!==s.globalTurn||r.slot!==slot)return;delete u.packReserve;if(h.canReady(u,slot))h.ready(u,slot);}
export function transfers(s,a,h){enumerationWork('generate');const r=a.packReserve;if(!crew(a)||h.frozen(a)||a.team!==s.activeTeam||r?.turn!==s.globalTurn||r.life!==a.deployments||!r.mayPass)return [];return own(s,a).filter(v=>(enumerationWork('scan'),near(h,a,v)&&!v.packReserve&&fresh(s,v,r.slot))).map(v=>((enumerationWork('scan'),{type:'packTransfer',actorId:a.id,targetId:v.id})));}
export function transfer(s,cmd,h){const a=s.units[cmd.actorId],v=s.units[cmd.targetId];h.need(a&&transfers(s,a,h).some(o=>o.targetId===v?.id),'One adjacent unused reservation only');const r=a.packReserve;delete a.packReserve;if(h.canReady(v,r.slot))h.ready(v,r.slot);else bank(s,v,r.slot,false);h.event('packReserveTransferred',{unitId:v.id,actorId:a.id,slot:r.slot});}
export function* options(s,a,c,e,h){enumerationWork('generate');
 if(!supports(c?.definitionId)||!crew(a))return;const friends=own(s,a),foes=h.foes(a.team),pools=h.cells();
 for(const k of definitions[c.definitionId]){enumerationWork('scan');if(!k||!equipped(c,k))continue;
 if(k==='snare'){for(const p of pools){enumerationWork('scan');if(h.free(p)&&h.dist(a.position,p)<=e.range&&h.los(a.position,p))yield{packOrder:{k,p}};}continue;}
 if(c.definitionId==='fac_rally'){for(const t of friends.filter(u=>(enumerationWork('scan'),legalTarget(h,a,u,e.range)))){enumerationWork('scan');for(const slot of ['step','jab']){enumerationWork('scan');
  if(['wait','bank','handoff'].includes(k))yield{targetId:t.id,packOrder:{k,slot}};
  else for(const v of friends.filter(v=>(enumerationWork('scan'),near(h,t,v)))){enumerationWork('scan');yield{targetId:t.id,packOrder:{k,slot,v:v.id}};}
 }}continue;}
 for(const t of foes.filter(v=>(enumerationWork('scan'),living(v)&&h.dist(a.position,v.position)<=Math.min(e.range,v.isGeneral?2:Infinity)))){enumerationWork('scan');
  const add=(obj)=>({targetId:t.id,packOrder:{k,...obj}});
  if(k==='shunt')yield add({});else if(k==='waymark'){for(const p of h.neighbors(t.position).filter(h.free)){enumerationWork('scan');yield add({p});}}
  else if(k==='split'){for(const w of foes.filter(w=>(enumerationWork('scan'),crew(w)&&w!==t&&legalTarget(h,a,w,e.range)))){enumerationWork('scan');for(const v of friends.filter(v=>(enumerationWork('scan'),v.id!==a.id&&near(h,v,w)))){enumerationWork('scan');yield add({w:w.id,v:v.id});}}}
  else {for(const v of friends.filter(v=>(enumerationWork('scan'),v.id!==a.id&&near(h,v,k==='spot'||k==='signal'?a:t)))){enumerationWork('scan');if(k==='scoot'){for(const p of h.neighbors(v.position).filter(p=>(enumerationWork('scan'),h.canStep(v,p)))){enumerationWork('scan');yield add({v:v.id,p});}}else yield add({v:v.id});}}
 }}
}
export function cast(s,a,c,e,cmd,h){const o=cmd.packOrder,k=o?.k, id=c.definitionId,t=s.units[cmd.targetId]||s.buildings[cmd.targetId],v=s.units[o?.v],w=s.units[o?.w];
 h.need(equipped(c,k)&&crew(a),'Equip the selected card evolution');
 const fields={snare:'p',spot:'v',split:'vw',waymark:'p',shunt:'',flank:'v',signal:'v',scoot:'vp',donate:'v',cover:'v',pursue:'v',divide:'v',redirect:'v',wait:'',bank:'',handoff:'',protect:'v'}[k]||'';
 h.need(Object.keys(o).every(key=>key==='k'||(key==='slot'&&id==='fac_rally')||key.length===1&&fields.includes(key))&&(!o.p||Number.isSafeInteger(o.p.q)&&Number.isSafeInteger(o.p.r)&&Object.keys(o.p).length===2)&&!cmd.hex&&!cmd.path,'Malformed or competing Bramble order');const n=e.ops[0].amount||0;const side=(u)=>crew(u)&&u.team===a.team,other=slot=>slot==='step'?'jab':'step';
 if(id==='fac_rally'){h.need(side(t)&&legalTarget(h,a,t,e.range)&&['step','jab'].includes(o.slot),'Choose legal ally and refresh slot');const slot=o.slot,alt=other(slot);
  if(['divide','redirect','protect'].includes(k))h.need(side(v)&&near(h,t,v),'Choose adjacent other crew');
  if(k==='divide'){h.need(h.canReady(t,slot)&&h.canReady(v,alt),'Both slots must be spent');h.ready(t,slot);h.ready(v,alt);}
  if(k==='redirect'){h.need(t===a&&h.canReady(v,slot),'Redirect a self-targeted refresh');h.ready(v,slot);h.ready(t,alt);}
  if(k==='wait'){h.need(!h.canReady(t,slot)&&fresh(s,t,slot),'Reserve a not-yet-spent basic');bank(s,t,slot,false);}
  if(k==='bank'||k==='handoff'){bank(s,t,slot,k==='handoff');h.ready(t,alt);}
  if(k==='protect'){h.need(h.canReady(t,slot)&&v.shield<3,'Surrender a real spent slot');h.ready(t,alt);h.gift(v,1);}
 }else if(k==='snare'){h.need(!cmd.targetId&&h.free(o.p)&&h.dist(a.position,o.p)<=e.range&&h.los(a.position,o.p),'Empty visible cell within normal range');store(s,a,k,o.p,n);}
 else {h.need(living(t)&&t.team!==a.team,'Choose an enemy');const spot=['spot','signal','flank'].includes(k);
 if(spot)h.need(side(v)&&v!==a&&near(h,v,k==='flank'?t:a)&&legalTarget(h,a,t,e.range,v),'Need a legal spotter and preserve caster reach');else h.need(legalTarget(h,a,t,e.range),'Normal range and sight required');
 if(id==='fac_pincer'&&!spot)h.need(side(v)&&v!==a&&near(h,v,t),'Flanking crew beside the target required');
 const original={...t.position},before=t.health+t.shield,wasMarked=!!t.mark;const fire=(x,m,primary=true)=>{if(m>0)h.hit(a,x,m,primary);};
 if(k==='shunt'){h.need(crew(t)&&wasMarked&&h.wouldPush(a,t),'Need Mark and a free aligned landing');t.mark=null;fire(t,n-1);if(t.position)h.force(a,t);}
 else if(k==='split'){h.need(side(v)&&v!==a&&crew(w)&&w.team!==a.team&&w!==t&&near(h,w,v)&&legalTarget(h,a,w,e.range),'Second flanked visible victim required');fire(t,n-1);if(s.phase==='actions')fire(w,1,false);}
 else if(k==='waymark'){h.need(h.free(o.p)&&h.dist(original,o.p)===1&&h.los(a.position,o.p),'Visible escape cell required');fire(t,n-1);h.need(t.health+t.shield<before,'Must actually land a hit to fund marker');store(s,a,k,o.p);}
 else if(k==='scoot'){h.need(h.canStep(v,o.p),'Free legal one-hex flank step required');fire(t,n-1);if(s.phase==='actions'&&crew(v))h.walk(v,[o.p],1);}
 else if(k==='donate'){h.need(v.shield>0&&a.shield<3,'One transferable shield required');fire(t,n);if(crew(v)&&crew(a)){v.shield--;h.gift(a,1);}}
 else if(k==='cover'){h.need(v.shield<3,'Flanker must have shield space');fire(t,n-1);if(living(t)&&near(h,t,v))h.gift(v,1);}
 else if(k==='pursue'){h.need(crew(t)&&s.players[a.team].energy>=h.cost+1&&v.basicMoveTurn!==s.globalTurn,'A live target and an unspent paid Move are required');fire(t,n);h.need(!t.position&&s.phase==='actions'&&h.canStep(v,original),'Only a KO opens this paid Move');s.players[a.team].energy--;h.paidStep(v,original);}
 else fire(t,spot&&k!=='flank'?n-1:n);
 }h.event('brambleOrder',{actorId:a.id,kind:k,targetId:t?.id});}
