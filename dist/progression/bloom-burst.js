import {enumerationWork} from '../search-enumeration.js';
// Bloom / Rupture: conserve printed spores and healing; never treat an inactive or enemy
// building as a living conduit, or credit either of two competing payload choices twice.
const defs={fac_bloom:['rehome','deferHeal','rootConduit','drop','wake','repair'],fac_rupture:[null,'retain','relay','trace','spare','telegraph']};
export const burstBindings={};for(const[id,ks]of Object.entries(defs))ks.forEach((k,i)=>{if(k)burstBindings[id+'.'+(1+(i>>1))+'.'+'ab'[i%2]]={hook:'bloomBurst.'+id+'.'+k,...k==='wake'&&{summary:'Withhold a host’s Spore growth. When it vacates its hex, leave one conserved Spore there for a different enemy entering before your next turn.'},...k==='trace'&&{summary:'Withhold one consumed Spore from the damage. If the remaining Rupture defeats the host, place that one Spore on an adjacent empty hex.'},...k==='telegraph'&&{summary:'Consume the Spores now and warn the target. If it remains on that hex through its turn and the caster can still aim, resolve the single printed attack; moving away disarms it.'}};});
const alive=u=>u?.position&&u.health>0,crew=u=>alive(u)&&!u.isGeneral&&!u.isBuilding,available=(c,k)=>defs[c?.definitionId]?.includes(k)&&!!c?.training?.hooks?.['bloomBurst.'+c.definitionId+'.'+k];
const near=(x,y,h)=>alive(x)&&alive(y)&&h.dist(x.position,y.position)===1;
function sources(s,a,h){return h.foes(a.team).filter(u=>u.spores>0&&(!u.isGeneral||h.dist(u.position,a.position)<=2));}
export function plans(s,a,t,c,e,h){enumerationWork('generate');if(!c?.training||!defs[c.definitionId])return[];const out=[],u=Object.values(s.units),b=h.living(a.team).filter(x=>(enumerationWork('scan'),h.dist(a.position,x.position)<=e.range&&h.los(a.position,x.position))),hosts=sources(s,a,h),mk=(kind,x={})=>out.push({kind,...x});
 for(const k of defs[c.definitionId]){enumerationWork('scan');if(k&&available(c,k)){switch(k){case 'rehome':for(const host of hosts){enumerationWork('scan');for(const v of u.filter(v=>(enumerationWork('scan'),crew(v)&&v.team===a.team&&near(a,v,h)&&v.health<h.max(v)))){enumerationWork('scan');mk(k,{host:host.id,peer:v.id});}}break;
 case 'deferHeal':if(!a.deferredBloom)mk(k);break;case 'rootConduit':for(const x of b){enumerationWork('scan');for(const v of u.filter(v=>(enumerationWork('scan'),crew(v)&&v.team===a.team&&v.health<h.max(v)&&near(x,v,h)&&v.id!==a.id))){enumerationWork('scan');mk(k,{building:x.id,peer:v.id});}}break;
 case 'drop':for(const host of hosts){enumerationWork('scan');for(const p of h.adj(host.position).filter(h.free)){enumerationWork('scan');mk(k,{host:host.id,hex:p});}}break;
 case 'wake':for(const host of hosts.filter(crew)){enumerationWork('scan');mk(k,{host:host.id});}break;case 'repair':for(const x of b){enumerationWork('scan');if(near(a,x,h)&&x.health<h.max(x))mk(k,{building:x.id});}break;
 case 'retain':if(crew(t)&&t.spores>0&&t.shield>0)mk(k);break;case 'relay':if(t?.spores)for(const v of u.filter(v=>(enumerationWork('scan'),crew(v)&&v.team===t.team&&near(t,v,h)))){enumerationWork('scan');mk(k,{peer:v.id});}break;
 case 'trace':case 'spare':if(crew(t)&&t.spores)for(const p of h.adj(t.position).filter(h.free)){enumerationWork('scan');mk(k,{hex:p});}break;
 case 'telegraph':if(crew(t)&&t.spores&&!t.ruptureWarning)mk(k);break;}}}
 return out;}
export function cast(s,a,t,c,e,o,h){const id=c.definitionId,k=o.kind,v=s.units[o.peer],b=h.entity(o.building),expiry=s.players[a.team].turnsStarted+1;
 h.need(available(c,k),'Choose an equipped Bloom burst alternative');
 const open=(hex,pos)=>hex&&h.adj(pos).some(p=>h.eq(hex,p))&&h.free(hex),field=(hex,n,kind='spore')=>{h.need(!(s.bloomFields||[]).some(f=>f.team===a.team&&h.eq(f.hex,hex)),'This hex already holds a friendly burst');(s.bloomFields??=[]).push({kind,team:a.team,hex:{...hex},n,expires:expiry,actor:a.id});};
 if(id==='fac_bloom'){const hosts=sources(s,a,h),host=hosts.find(x=>x.id===o.host),n=e.ops[0].amount,heal=e.ops[1].amount;
 const chosen=['rehome','drop','wake'].includes(k);
 if(chosen)h.need(host&&(host.spores||0)<3,'Select an infected host with a real withheld growth point');if(k==='rehome'||k==='rootConduit')h.need(crew(v)&&v.id!==a.id&&v.team===a.team&&v.health<h.max(v),'Choose a different wounded allied crew');
 if(k==='rehome')h.need(near(a,v,h),'The redirected patient must be beside the caster');
 if(k==='drop'){h.need(open(o.hex,host.position),'Choose an empty hex touching the host');field(o.hex,Math.min(n,3-host.spores));}
 if(k==='wake'){h.need(crew(host)&&!host.buriedSeed,'Only one reserved Spore wake per living movable host');host.buriedSeed={team:a.team,expires:expiry,n:1,except:host.id,hex:{...host.position}};}
 if(k==='rootConduit'||k==='repair')h.need(h.living(a.team).some(x=>x.id===b?.id)&&h.dist(a.position,b.position)<=e.range&&h.los(a.position,b.position),'Choose an active living Bloom structure in sight');
 if(k==='rootConduit')h.need(near(b,v,h),'Need a patient adjacent to the conduit');
 if(k==='repair'){h.need(near(a,b,h)&&b.health<h.max(b),'Need a wounded adjacent living building');b.health=Math.min(h.max(b),b.health+heal);h.event('repair',{unitId:b.id,amount:heal});}
 if(k==='deferHeal'){h.need(!a.deferredBloom,'One held self-heal only');a.deferredBloom={amount:heal,turn:s.globalTurn};}
 for(const u of hosts)if(!chosen||u.id!==host.id)h.spore(u,n);
 if(k==='rootConduit'||k==='rehome')h.heal(v,heal);else if(k!=='deferHeal'&&k!=='repair')h.heal(a,heal);
 }else{h.need(t?.position&&t.team!==a.team&&t.spores>0,'Rupture needs an infected enemy');const q=t.spores,base=e.ops[1].amount,per=e.ops[1].perConsumed,orig={...t.position};t.spores=0;
 if(k==='retain'){h.need(t.shield>0,'Withhold one part of the original dose only against an armored host');t.spores=1;t.shield--;h.hit(a,t,base+(q-1)*per,true);}
 if(k==='relay'){h.need(crew(v)&&v.team===t.team&&near(t,v,h),'Choose a neighboring second enemy without beam chaining');h.hit(a,t,base,true);h.hit(a,v,q*per,false);}
 if(k==='trace'||k==='spare'){h.need(crew(t)&&open(o.hex,orig),'Choose a free hex adjacent to the susceptible enemy crew');if(k==='trace'){h.hit(a,t,base+(q-1)*per,true);h.need(!alive(t),'The reduced pressure must still defeat the crew');field(o.hex,1);}
 else{h.hit(a,t,base,true,{spareId:t.id});h.need(alive(t),'The primary must survive to be spared');field(o.hex,q*per,'rupture');}}
 if(k==='telegraph'){h.need(crew(t)&&!t.ruptureWarning,'A mobile surviving crew can receive only one warning');t.ruptureWarning={team:a.team,actor:a.id,hex:orig,n:base+q*per,range:e.range};}
 }h.event('bloomBurstChoice',{unitId:a.id,targetId:t?.id??a.id,choice:k});}
export function entered(s,u,h){if(!alive(u))return;if(u.ruptureWarning&&!h.eq(u.position,u.ruptureWarning.hex))delete u.ruptureWarning;const f=s.bloomFields?.find(f=>f.team!==u.team&&h.eq(f.hex,u.position));if(!f||!crew(u))return;s.bloomFields=s.bloomFields.filter(x=>x!==f);if(f.kind==='spore')h.spore(u,f.n);else{const a=s.units[f.actor];if(alive(a))h.hit(a,u,f.n,false,{trap:true});}h.event('bloomFieldReleased',{unitId:u.id,kind:f.kind});}
export function wounded(s,u,n,h){const b=u.deferredBloom;if(!b||!alive(u)||n<=0)return;delete u.deferredBloom;if(b.turn===s.globalTurn)h.heal(u,b.amount);}
export function finish(s,t,h){for(const u of Object.values(s.units)){if(u.deferredBloom)delete u.deferredBloom;const w=u.ruptureWarning;if(!w||u.team!==t)continue;delete u.ruptureWarning;const a=s.units[w.actor];if(alive(u)&&alive(a)&&h.eq(w.hex,u.position)&&h.dist(a.position,u.position)<=w.range&&h.los(a.position,u.position))h.hit(a,u,w.n,false,{origin:{...a.position}});}}
export function start(s,t){if(s.bloomFields)s.bloomFields=s.bloomFields.filter(f=>f.team!==t||f.expires>s.players[t].turnsStarted);}
