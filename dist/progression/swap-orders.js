import {enumerationWork} from '../search-enumeration.js';
// Allied Swap has two participants; range, LOS, board entry, carrier limits and cost remain the normal command's.
export const swapBindings=Object.fromEntries(['chip','mark','leave','armorOnly','tagIn','defer'].map((k,i)=>['cmd_swap.'+(1+(i>>1))+'.'+('ab'[i%2]),{hook:'swap.'+k}]));
const has=(c,k)=>!!c?.training?.hooks?.['swap.'+k],crew=u=>u?.position&&u.health>0&&!u.isGeneral&&!u.isBuilding;
const capacity=u=>3-u.shield-(u.pressureDressing?1:0);
export function plans(s,a,t,card){enumerationWork('generate');if(!crew(t)||!crew(a)||a.team!==t.team||t.id===a.id||!card?.training)return[];const out=[];
 for(const k of ['chip','mark','leave','armorOnly','tagIn','defer']){enumerationWork('scan');if(has(card,k)){if(k==='defer'||k==='chip'||k==='mark'){out.push({kind:k,fromId:a.id},{kind:k,fromId:t.id});}else out.push({kind:k});}}return out;
}
export function cast(s,a,t,card,range,o,h){const k=o.kind,need=h.need;need(has(card,k)&&crew(a)&&crew(t)&&a.team===t.team&&a.id!==t.id,'Swap requires its two friendly crew');
 const giver=o.fromId===a.id?a:o.fromId===t.id?t:null,other=giver===a?t:a,limits=(x,y)=>x.shield+(y.pressureDressing?1:0)<=3;
 if(k==='defer'){need(giver&&!giver.deferredSwap,'Name one partner whose next paid basic action will trigger the exchange');
  giver.deferredSwap={a:a.id,b:t.id,range,turn:s.globalTurn};h.event('swapReserved',{unitId:a.id,targetId:t.id,watchId:giver.id});return;}
 if(k==='chip'){need(giver&&giver.shield>0&&capacity(other)>0,'Select a partner with a transferable shield');giver.shield--;other.shield++;}
 if(k==='mark'){need(giver&&giver.mark&&!other.mark,'Select one marked partner and an unmarked recipient');other.mark=giver.mark;giver.mark=null;}
 if(k==='leave'||k==='armorOnly'){need(a.shield!==t.shield&&limits(a,t)&&limits(t,a),'Need different amounts of movable existing shield');[a.shield,t.shield]=[t.shield,a.shield];}
 if(k!=='armorOnly')h.swap(a,t);
 if(k==='tagIn'){// the ally arriving at the caster's starting position can pass its mark only after both have survived real entry effects
  need(crew(a)&&crew(t)&&t.mark&&!a.mark,'The arriving marked ally and receiving caster must both survive');a.mark=t.mark;t.mark=null;}
 h.event('swapOrder',{unitId:a.id,targetId:t.id,kind:k});
}
export function after(s,u,h){const d=u?.deferredSwap;if(!d)return;delete u.deferredSwap;const a=s.units[d.a],b=s.units[d.b];if(d.turn!==s.globalTurn||!crew(a)||!crew(b)||!h.ok(a,b,d.range))return;
 h.swap(a,b);h.event('swapResolved',{unitId:a.id,targetId:b.id});}
export function expire(s){for(const v of Object.values(s.units))if(v.deferredSwap)delete v.deferredSwap;}
