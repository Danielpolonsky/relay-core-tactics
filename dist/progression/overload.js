import {enumerationWork} from '../search-enumeration.js';
// Overload alters only the printed bonus against a Marked enemy, never its range, energy or ordinary hit.
export const overloadBindings=Object.fromEntries(['redirect','peel','stripOther','bank','guard','inherit'].map((k,i)=>['cmd_bolt.'+(1+(i>>1))+'.'+('ab'[i%2]),{hook:'overload.'+k}]));
const has=(ci,k)=>!!ci?.training?.hooks?.['overload.'+k],near=(p,q)=>p&&q&&Math.max(Math.abs(p.q-q.q),Math.abs(p.r-q.r),Math.abs(p.q+p.r-q.q-q.r))===1;
const crew=x=>x?.position&&!x.isGeneral&&!x.isBuilding&&x.health>0,secondary=['redirect','stripOther','inherit'];
export function plans(s,a,t,ci){enumerationWork('generate');if(!ci?.training||!crew(t)||!t.mark||t.team===a.team)return [];const list=[];
 for(const k of ['redirect','peel','stripOther','bank','guard','inherit']){enumerationWork('scan');if(has(ci,k)){if(!secondary.includes(k))list.push({kind:k});else for(const x of Object.values(s.units)){enumerationWork('scan');if(crew(x)&&x.team===t.team&&near(x.position,t.position))list.push({kind:k,targetId:x.id});}}}return list;
}
export function cast(s,a,t,ci,e,o,h){const k=o.kind,x=s.units[o.targetId],bonus=e.markedDamage,need=h.assert;
 need(has(ci,k)&&crew(t)&&t.team!==a.team&&t.mark&&bonus>0,'Choose an equipped Overload payoff and a marked enemy crew');const mark={...t.mark},shieldBefore=t.shield;
 if(secondary.includes(k))need(crew(x)&&x.team===t.team&&x.id!==t.id&&near(x.position,t.position)&&h.visible(t.position,x.position),'Choose a visible enemy beside the original');
 if(k==='peel')need(shieldBefore>0,'Shield strip needs an armored enemy');if(k==='stripOther')need(x.shield>0,'The secondary crew needs a shield');
 if(k==='guard')need(shieldBefore===0&&a.shield+(a.pressureDressing?1:0)<3,'Only an exposed marked enemy can power the guard');
 if(k==='inherit')need(!x.mark,'Choose a crew without another Mark');if(k==='bank')need(!t.overloadBank,'This enemy already has stored Overload');
 if(k==='redirect')t.mark=null;
 // Peel the point before the ordinary shot, so the strip is real even if the shot would have removed all shields.
 if(k==='peel')t.shield-=Math.min(bonus,t.shield);
 h.hit(t,e.damage+(k==='inherit'?bonus:0),true);
 if(k==='redirect')h.hit(x,bonus,false);else if(k==='stripOther')x.shield-=Math.min(x.shield,bonus);
 else if(k==='guard')h.shield(a,1);else if(k==='inherit'){need(!t.position,'Only a standard lethal Overload transfers the Mark');x.mark=mark;}
 else if(k==='bank'){need(crew(t),'Need a surviving enemy to bank the withheld damage');t.overloadBank={actor:a.id,team:a.team,turn:s.globalTurn,bonus};}
 h.event('overloadPayoff',{unitId:a.id,choice:k,targetId:t.id,secondary:x?.id||null});
}
export function spend(s,src,t,primary){const b=t.overloadBank;if(!b||!primary||b.turn!==s.globalTurn||!t.mark||b.team!==src.team||b.actor===src.id||!crew(src))return 0;delete t.overloadBank;return b.bonus;}
export function end(s){for(const v of Object.values(s.units))if(v.overloadBank)delete v.overloadBank;}
