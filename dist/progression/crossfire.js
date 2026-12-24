import {enumerationWork} from '../search-enumeration.js';
// Distinct tactical sidegrades only. A once-paid projectile is never allowed to recursively hop.
// The teammate providing a new attack origin gives up Crossfire's printed flanking damage.
const modes=['spot','strip','pin','guard','divert','reserve'];
export const crossBindings=Object.fromEntries(modes.map((m,i)=>['cmd_strike.'+(1+(i>>1))+'.'+('ab'[i%2]),{hook:'cross.'+m,...m==='spot'&&{summary:"Fire from an allied crew beside the caster at a target beside that helper, instead of dealing Crossfire's flank bonus."},...m==='divert'&&{summary:"Trade the flank damage for a Mark on a different enemy crew beside the actual flank helper."}}]));
const crew=u=>u?.position&&u.health>0&&!u.isGeneral&&!u.isBuilding;
const has=(card,k)=>modes.includes(k)&&!!card?.training?.hooks?.['cross.'+k];
export function plans(s,a,t,card,h){enumerationWork('generate');if(!card?.training||t.team===a.team||!t.position)return[];const list=[],near=(x,y)=>h.dist(x.position,y.position)===1;
 for(const helper of Object.values(s.units)){enumerationWork('scan');if(crew(helper)&&helper.team===a.team&&helper.id!==a.id&&near(helper,t)){
 for(const k of modes){enumerationWork('scan');if(!has(card,k))continue;
 if(k==='spot'?!near(a,helper)||!h.los(helper.position,t.position):!near(a,t)||!h.los(a.position,t.position))continue;
 if(k==='strip'&&t.shield<1||k==='guard'&&helper.shield+(helper.pressureDressing?1:0)>=3||k==='reserve'&&helper.crossfireReserve)continue;
 if(k==='divert'){for(const v of Object.values(s.units)){enumerationWork('scan');if(crew(v)&&v.id!==t.id&&v.team===t.team&&!v.mark&&near(v,helper))list.push({kind:k,helperId:helper.id,otherId:v.id});}}
 else list.push({kind:k,helperId:helper.id});
 }}}
 return list;
}
export function cast(s,a,t,card,e,o,h){const k=o.kind,v=s.units[o.helperId],w=s.units[o.otherId];h.need(has(card,k)&&t?.position&&t.team!==a.team&&crew(v)&&v.team===a.team&&v.id!==a.id&&h.dist(v.position,t.position)===1,'Select an actual flank partner beside the enemy');
 if(k==='spot')h.need(h.dist(v.position,a.position)===1&&h.los(v.position,t.position),'The firing helper must be adjacent and able to see the target');else h.need(h.dist(a.position,t.position)<=e.range&&h.los(a.position,t.position),'Crossfire is adjacent to its ordinary target');
 if(t.isGeneral)h.need(h.dist(a.position,t.position)<=2,'General is outside protected range');
 if(k==='strip'){h.need(t.shield>0,'Enemy has no ordinary shield');t.shield-=Math.min(e.flankBonus,t.shield);}
 if(k==='pin')h.need(crew(t)&&!t.mark,'Choose an unmarked enemy crew');if(k==='guard')h.need(v.shield+(v.pressureDressing?1:0)<3,'Helper has no shield capacity');
 if(k==='divert')h.need(crew(w)&&w.team===t.team&&w.id!==t.id&&!w.mark&&h.dist(w.position,v.position)===1,'Choose a different unmarked foe adjacent to the helper');
 if(k==='reserve')h.need(!v.crossfireReserve&&v.basicJabTurn!==s.globalTurn,'The helper needs its unspent paid basic attack');
 h.hit(t,e.damage);if(k==='pin'){h.need(crew(t),'Pin needs a surviving enemy crew');h.mark(t,a.team);}
 if(k==='guard'){h.need(crew(v),'The named helper must survive the cast');h.shield(v,1);}
 if(k==='divert'){h.need(crew(w),'The nominated enemy must survive the cast');h.mark(w,a.team);}
 if(k==='reserve'){h.need(crew(v),'The helper must survive');v.crossfireReserve={turn:s.globalTurn,original:t.id,bonus:e.flankBonus};}
 h.event('crossfireChoice',{unitId:a.id,choice:k,targetId:t.id,helperId:v.id,otherId:k==='divert'?w.id:null});}
export function onJab(s,a,t){const b=a.crossfireReserve;if(!b)return 0;delete a.crossfireReserve;return b.turn===s.globalTurn&&t.team!==a.team&&b.original!==t.id?b.bonus:0;}
export function end(s){for(const u of Object.values(s.units))if(u.crossfireReserve)delete u.crossfireReserve;}
