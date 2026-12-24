import {enumerationWork} from '../search-enumeration.js';
// These sight options never alter the attacker's printed range or pay twice. Actual units, hexes,
// turn, team and LOS are rechecked on every use. Delayed markers are public match state.
const markKinds=['redirect','side','sticky','scope','flag','scrap'],shoveKinds=['friendly','scrape','follow','lineGuard','counterweight','anchor'];
const bind=(id,pre,ks)=>Object.fromEntries(ks.map((k,i)=>[id+'.'+(1+(i>>1))+'.'+('ab'[i%2]),{hook:pre+'.'+k}]));
export const markBindings=bind('cmd_mark','scramble',markKinds),shoveBindings=bind('cmd_shove','shove',shoveKinds);
const usable=(c,pre,k,ks)=>ks.includes(k)&&!!c?.training?.hooks?.[pre+'.'+k],crew=u=>u?.position&&u.health>0&&!u.isGeneral&&!u.isBuilding;
const room=v=>v.shield+(v.pressureDressing?1:0)<(v.isGeneral?2:3);
const delta=(p,q)=>({q:q.q-p.q,r:q.r-p.r}),sum=(p,q)=>({q:p.q+q.q,r:p.r+q.r});
const around=(s,x,h)=>Object.values(s.units).filter(v=>crew(v)&&v.id!==x.id&&h.dist(v.position,x.position)===1);
export function marks(s,a,t,c,h){enumerationWork('generate');if(!c?.training||!t?.position||t.team===a.team)return[];const out=[];for(const k of markKinds){enumerationWork('scan');if(!usable(c,'scramble',k,markKinds))continue;if(k==='redirect'&&t.shield>0||k==='side'&&t.shield===0){for(const v of around(s,t,h).filter(v=>(enumerationWork('scan'),v.team===t.team&&(k==='redirect'?!v.mark:v.shield>0)))){enumerationWork('scan');out.push({kind:k,unitId:v.id});}}
 else if(k==='scope'){for(const v of Object.values(s.units)){enumerationWork('scan');if(crew(v)&&v.id!==a.id&&v.team===a.team&&!v.scopeSight)out.push({kind:k,unitId:v.id});}}
 else if(k==='sticky'||k==='flag'||k==='scrap'&&t.shield>0&&room(a))out.push({kind:k});}return out;}
export function castMark(s,a,t,c,e,o,h){const k=o.kind,v=s.units[o.unitId];h.need(usable(c,'scramble',k,markKinds)&&t?.position&&t.team!==a.team,'Scramble requires its equipped choice and an enemy');const strip=()=>{const n=Math.min(t.shield,e.stripShield);t.shield-=n;return n;};
 if(k==='redirect'||k==='side'){h.need(crew(v)&&v.team===t.team&&h.dist(t.position,v.position)===1,'Choose a different enemy crew beside this target');
 if(k==='redirect'){h.need(t.shield>0&&!v.mark,'Choose armored original and unmarked adjacent recipient');h.mark(v,a.team);}
 else{h.need(t.shield===0&&v.shield>0,'Side Channel needs one shieldless primary and an armored adjacent foe');v.shield-=Math.min(e.stripShield,v.shield);}}
 if(k==='scope'){h.need(crew(v)&&v.team===a.team&&v.id!==a.id&&!v.scopeSight,'Choose a different allied spotter without a pending check');strip();v.scopeSight={target:t.id,hex:{...t.position},turn:s.globalTurn};}
 if(k==='scrap'){h.need(t.shield>0&&room(a),'Need a real shield to strip and space on the caster');strip();h.grant(a,1);}
 if(k==='sticky'||k==='flag'){h.need(!(s.stickyPosts||[]).some(p=>p.team===a.team&&h.eq(p.hex,t.position)),'This hex already has a friendly sticky Mark');strip();(s.stickyPosts??=[]).push({team:a.team,hex:{...t.position},flag:k==='flag',expires:s.players[a.team].turnsStarted+1});}
 h.event('scrambleChoice',{unitId:a.id,targetId:t.id,kind:k});}
export function entered(s,u,h){if(!s.stickyPosts?.length||!crew(u))return;const stay=[];for(const p of s.stickyPosts){if(!h.eq(p.hex,u.position)){stay.push(p);continue;}
 if(u.team===p.team){if(p.flag)p.observer=u.id;stay.push(p);continue;}
 h.mark(u,p.team);if(p.flag&&crew(s.units[p.observer]))u.flagSight={observer:p.observer,team:p.team,expires:s.players[p.team].turnsStarted+(s.activeTeam===p.team?1:2)};h.event('stickyClaimed',{unitId:u.id,team:p.team});}s.stickyPosts=stay;}
export function begin(s,team){if(s.stickyPosts)s.stickyPosts=s.stickyPosts.filter(p=>p.team!==team||p.expires>s.players[team].turnsStarted);for(const u of Object.values(s.units))if(u.flagSight?.team===team&&u.flagSight.expires<=s.players[team].turnsStarted)delete u.flagSight;}
export function end(s){for(const u of Object.values(s.units))if(u.scopeSight)delete u.scopeSight;for(const p of Object.values(s.players))if(p.shoveAnchor)delete p.shoveAnchor;}
export function canSight(s,a,t,type,k,range,h){if(!crew(a)||!t?.position||t.team===a.team||h.dist(a.position,t.position)>Math.min(range,t.isGeneral?2:Infinity))return false;
 if(k==='scope'){const q=a.scopeSight;return type==='play'&&q?.target===t.id&&q.turn===s.globalTurn&&h.eq(t.position,q.hex);}
 if(k==='flag'){const q=t.flagSight,v=s.units[q?.observer];return type==='play'&&q?.team===a.team&&t.mark?.sourceTeam===a.team&&crew(v)&&h.los(v.position,t.position);}
 if(k==='shove'){const q=s.players[a.team].shoveAnchor;return type==='basic'&&q?.turn===s.globalTurn&&h.dist(a.position,q.hex)<=1&&h.los(q.hex,t.position);}
 return false;}
export function useSight(s,a,t,type,k,range,h){h.need(canSight(s,a,t,type,k,range,h),'Sight anchor does not cover this target');if(k==='scope')delete a.scopeSight;else if(k==='flag')delete t.flagSight;else delete s.players[a.team].shoveAnchor;h.event('sightAnchorUsed',{unitId:a.id,targetId:t.id,kind:k});}
export function shoves(s,a,t,c,h){enumerationWork('generate');if(!c?.training||!t?.position||t.id===a.id||h.dist(a.position,t.position)!==1)return [];const out=[],f=t.team===a.team,d=delta(a.position,t.position);
 for(const k of shoveKinds){enumerationWork('scan');if(usable(c,'shove',k,shoveKinds)){if(f!==(k==='friendly'||k==='counterweight'))continue;if(k==='lineGuard'){const pos=sum(a.position,{q:-d.q,r:-d.r});const v=h.at(pos);if(crew(v)&&v.team===a.team)out.push({kind:k,unitId:v.id});}
 else if(k==='anchor'){for(const p of h.adj(t.position)){enumerationWork('scan');if(h.free(p)&&h.dist(a.position,p)<=h.moves(a)&&h.los(a.position,p))out.push({kind:k,hex:p});}}
 else out.push({kind:k});}}return out;}
export function castShove(s,a,t,c,e,o,h){const k=o.kind;h.need(usable(c,'shove',k,shoveKinds)&&t?.position&&a.id!==t.id&&h.dist(a.position,t.position)===1,'Choose an adjacent Shove target and equipped branch');
 const was={...t.position},d=delta(a.position,was),dest=sum(was,d),f=t.team===a.team;h.need(f===(k==='friendly'||k==='counterweight'),'Wrong target team for this Shove');
 if(k==='scrape'){h.need(t.shield>0&&(t.isGeneral||t.isBuilding||!h.free(dest)||h.fixed(a,t)),'An immovable enemy must have shield');t.shield--;h.event('shoveScrape',{unitId:t.id});return;}
 h.need(crew(t),'Shove displaces crew only');const v=s.units[o.unitId];
 if(k==='counterweight')h.need(room(t)&&s.players[a.team].counterweightTurn!==s.globalTurn,'Willing ally needs shield capacity; once per team turn');
 if(k==='lineGuard')h.need(crew(v)&&v.team===a.team&&room(v)&&h.eq(v.position,sum(a.position,{q:-d.q,r:-d.r})),'Choose the allied crew directly behind the caster with capacity');
 if(k==='anchor')h.need(o.hex&&h.adj(was).some(p=>h.eq(o.hex,p))&&h.free(o.hex)&&!h.eq(o.hex,dest)&&h.dist(a.position,o.hex)<=h.moves(a)&&h.los(a.position,o.hex)&&!s.players[a.team].shoveAnchor,'Need one reachable empty flank beside the original target');
 const moved=h.push(a,t,e.push);if(moved<=0){h.need(moved<0||h.fixed(a,t)||h.resisted(t),'Displacement is blocked');return;}
 if(k==='follow'){h.need(h.free(was),'Vacated hex is not available');h.walk(a,[was],1);}
 if(k==='counterweight'){h.need(crew(t),'The recipient did not survive its entry');s.players[a.team].counterweightTurn=s.globalTurn;h.grant(t,1);}
 if(k==='lineGuard')h.grant(v,1);if(k==='anchor')s.players[a.team].shoveAnchor={hex:{...o.hex},turn:s.globalTurn};
 h.event('shoveChoice',{unitId:a.id,targetId:t.id,kind:k});}
