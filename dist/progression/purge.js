import {enumerationWork} from '../search-enumeration.js';
// One printed cleanse and its earned shield budget. Conditional shield is exchanged, never duplicated.
const kinds=['send','neighbor','single','bank','duplicateFilter','freed'],types=['mark','root','spores','cold'];
export const purgeBindings=Object.fromEntries(kinds.map((k,i)=>['cmd_cleanse.'+(1+(i>>1))+'.'+('ab'[i%2]),{hook:'purge.'+k,...k==='bank'&&{summary:'Bank this cast’s shield on the patient. It pays once when a later paid action removes an affliction before the next friendly turn.'}}]));
const has=(c,k)=>kinds.includes(k)&&!!c?.training?.hooks?.['purge.'+k];
function afflicted(s,u,k,h){return k==='cold'?h.cold(s,u):!!u[k];}
function clear(s,u,k,h){if(!afflicted(s,u,k,h))return false;if(k==='cold')h.thaw(u);else u[k]=k==='spores'?0:null;return true;}
const capacity=u=>(u.isGeneral?2:3)-u.shield-(u.pressureDressing?1:0);
export function plans(s,t,c,h){enumerationWork('generate');if(!c?.training||!t?.position||t.isBuilding)return[];const out=[],adj=Object.values(s.units).filter(v=>(enumerationWork('scan'),v.position&&!v.isGeneral&&v.team===t.team&&v.id!==t.id&&h.dist(t.position,v.position)===1));for(const k of kinds){enumerationWork('scan');if(has(c,k)){
 if(k==='bank'&&!t.purgeReceipt||k==='freed'&&t.root&&!t.isGeneral)out.push({kind:k});else if(k==='single'){for(const status of types.filter(x=>(enumerationWork('scan'),afflicted(s,t,x,h)))){enumerationWork('scan');out.push({kind:k,status});}}
 else if(k==='duplicateFilter'){for(const status of types.filter(x=>(enumerationWork('scan'),afflicted(s,t,x,h)))){enumerationWork('scan');for(const u of adj.filter(v=>(enumerationWork('scan'),afflicted(s,v,status,h)))){enumerationWork('scan');out.push({kind:k,status,unitId:u.id});}}}
 else if(k==='send'||k==='neighbor')for(const u of adj){enumerationWork('scan');out.push({kind:k,unitId:u.id});}}}return out;}
export function cast(s,a,t,c,e,o,h){const k=o.kind,v=s.units[o.unitId],neighbors=['send','neighbor','duplicateFilter'].includes(k);
 h.need(has(c,k)&&t?.position&&t.team===a.team&&!t.isBuilding,'Choose an equipped Purge option');if(neighbors)h.need(v?.position&&v.team===t.team&&!v.isGeneral&&v.id!==t.id&&h.dist(t.position,v.position)===1,'Choose an adjacent allied crew');
 const main=k==='neighbor'?v:t,hadRoot=!!t.root,picked=k==='single'||k==='duplicateFilter'?[o.status]:types;
 h.need(picked.every(x=>types.includes(x)),'Name one harmful status');const removed=picked.some(x=>afflicted(s,main,x,h));
 if(k!=='bank')h.need(removed,'Purge variant needs an actual harmful status');if(k==='freed')h.need(hadRoot&&!t.isGeneral&&!t.freedPath&&t.basicMoveTurn!==s.globalTurn,'The rooted crew must have an unspent basic Move');
 if(k==='bank')h.need(!t.purgeReceipt&&capacity(t)>0,'No space for a second shield receipt');
 if(k==='send')h.need(capacity(v)>0,'No room for transferred shield');
 if(k==='duplicateFilter')h.need(afflicted(s,v,o.status,h),'Second ally must have the same selected condition');
 for(const x of picked)clear(s,main,x,h);
 if(k==='duplicateFilter')clear(s,v,o.status,h);
 const conditional=removed?e.markedBonus||0:0;
 if(k==='freed')t.freedPath={turn:s.globalTurn};
 if(k==='bank')t.purgeReceipt={amount:e.shield+conditional,expires:s.players[t.team].turnsStarted+1};else{h.grant(t,e.shield+(k==='single'||k==='neighbor'?conditional:0));if(k==='send')h.grant(v,conditional);}
 h.event('purgeChoice',{unitId:a.id,targetId:t.id,choice:k,neighbor:neighbors?v.id:null});
}
export function start(s,t){for(const u of Object.values(s.units))if(u.team===t&&u.purgeReceipt?.expires<=s.players[t].turnsStarted)delete u.purgeReceipt;}
export function end(s){for(const u of Object.values(s.units))if(u.freedPath)delete u.freedPath;}
export function afterPaid(before,s,cmd,h){if(!['thaw','play','general','basic'].includes(cmd.type))return;for(const old of Object.values(before.units)){
 if(!old.purgeReceipt)continue;const u=s.units[old.id];if(!u?.position||u.health<=0){if(u)delete u.purgeReceipt;continue;}
 if(!u.purgeReceipt||!types.some(k=>afflicted(before,old,k,h)&&!afflicted(s,u,k,h)))continue;
 const amount=u.purgeReceipt.amount;delete u.purgeReceipt;h.grant(u,amount);h.event('purgeReceiptPaid',{unitId:u.id,amount});}}
export function crossing(s,u,path,h){if(!u.freedPath)return false;const turn=u.freedPath.turn;delete u.freedPath;if(turn!==s.globalTurn||!Array.isArray(path))return false;
 const inside=path.slice(0,-1).map(h.at).filter(Boolean);return inside.length===1&&inside[0].team===u.team&&!inside[0].isGeneral&&!inside[0].isBuilding;}
