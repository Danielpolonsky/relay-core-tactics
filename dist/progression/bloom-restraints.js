import {enumerationWork} from '../search-enumeration.js';
// Movement controls and projected fields for the two remaining Bloom-faction spells.
// Numeric amounts always come from the resolved card; no additional action, damage or reach.
const ids={fac_tendrils:['leash','slow','shift','flare','link','tax'],fac_miasma:['spare','cone','root','strip','trap','empty']};
export const restraintBindings={};for(const [cd,ks] of Object.entries(ids))ks.forEach((k,i)=>restraintBindings[cd+'.'+(1+(i>>1))+'.'+'ab'[i%2]]={hook:'bloomField.'+cd+'.'+k,...k==='slow'&&{summary:'Instead of Root, shorten the host’s next paid basic Move by one hex. A one-hex mover can spend that action staying put.'},...k==='link'&&{summary:'Root the infected primary and link an adjacent infected enemy. If both lose health before the Root ends, release it and spend one surviving host’s Spore to Mark that host.'},...k==='tax'&&{summary:'Spend one Spore instead of rooting. The host may stay put or spend one shield on its next paid basic Move before the restraint expires.'}});
const has=(c,k)=>ids[c?.definitionId]?.includes(k)&&!!c?.training?.hooks?.['bloomField.'+c.definitionId+'.'+k],alive=u=>u?.position&&u.health>0,crew=u=>alive(u)&&!u.isGeneral&&!u.isBuilding;
function near(a,t,h){return alive(t)&&alive(a)&&h.dist(a.position,t.position)===1;}
const choices=(k)=>({kind:k});
function fieldTargets(s,a,center,n,h){return h.foes(a.team).filter(u=>h.dist(center,u.position)<=n&&(!u.isGeneral||h.dist(a.position,u.position)<=2));}
export function plans(s,a,t,c,e,h){enumerationWork('generate');if(!c?.training||!ids[c.definitionId])return[];const out=[],emit=(kind,x={})=>out.push({kind,...x});
 for(const k of ids[c.definitionId]){enumerationWork('scan');if(has(c,k)){if(c.definitionId==='fac_tendrils'){if(!crew(t)||t.team===a.team||!t.spores)continue;
 if(['leash','slow','tax'].includes(k))emit(k);else for(const v of Object.values(s.units)){enumerationWork('scan');if(crew(v)&&v.team===t.team&&near(t,v,h)&&(k==='flare'||v.spores>0))emit(k,{peer:v.id});}
 }else{let n=e.ops[0].radius,ts=fieldTargets(s,a,a.position,n,h);
 if(k==='spare'||k==='strip')for(const v of ts){enumerationWork('scan');if(k==='spare'?h.dist(a.position,v.position)===n:v.shield>0)emit(k,{target:v.id});else{}}
 else if(k==='cone')for(const dir of h.dirs){enumerationWork('scan');emit(k,{dir});}else if(k==='root'){for(const b of h.living(a.team)){enumerationWork('scan');if(h.dist(a.position,b.position)<=e.range&&h.los(a.position,b.position))emit(k,{building:b.id});}}
 if(k==='trap'||k==='empty')for(const p of h.cells){enumerationWork('scan');if(h.dist(p,a.position)<=n&&h.free(p)&&h.los(a.position,p))emit(k,{hex:p});}}
 }}return out;}
export function cast(s,a,t,c,e,o,h){const k=o.kind,id=c.definitionId;h.need(has(c,k),'Choose an equipped Bloom field option');
 if(id==='fac_tendrils'){h.need(crew(t)&&t.team!==a.team&&t.spores>0,'Choose an infected enemy crew');const v=s.units[o.peer],end=s.players[t.team].turnsStarted+1,link=()=>crew(v)&&v.team===t.team&&near(t,v,h),restrain=key=>{h.need(!t[key]&&!h.rooted(t),'An existing restraint already governs this crew');return {until:end};};
 if(k==='leash')t.leashBloom={...restrain('leashBloom'),hex:{...t.position}};
 if(k==='slow')t.slowBloom=restrain('slowBloom');if(k==='tax'){h.need(t.shield>0,'The host needs a shield it could spend');t.taxBloom=restrain('taxBloom');t.spores--;}
 if(k==='shift'){h.need(link()&&v.spores&&!h.rooted(v),'Choose an adjacent infected secondary host that is not already rooted');t.root=null;h.root(v);}
 if(k==='flare'){h.need(h.rooted(t)&&link()&&!v.mark,'Only a currently rooted host can signal an unmarked neighbor');h.mark(v,a.team);}
 if(k==='link'){h.need(link()&&v.spores&&!t.linkBloom&&!v.linkBloom&&!h.rooted(t),'Choose two adjacent infected enemies not already linked');h.root(t);t.linkBloom={other:v.id,source:a.team,until:end,rootedAt:t.root.untilOwnerTurn,hit:false,otherHit:false};}
 }else{const n=e.ops[0].radius,sporeN=e.ops[0].amount,dmg=e.ops[1].amount,b=h.entity(o.building);let p=a.position;
 if(k==='root'){h.need(h.living(a.team).some(x=>x.id===b?.id)&&h.dist(a.position,b.position)<=e.range&&h.los(a.position,b.position),'Choose an active friendly living structure within sight and range');p=b.position;}
 let ts=fieldTargets(s,a,p,n,h);const visible=()=>ts.filter(v=>h.los(p,v.position));
 if(k==='spare'){h.need(ts.some(v=>v.id===o.target&&h.dist(p,v.position)===n)&&ts.some(v=>v.id!==o.target),'Need an actual edge target and another affected enemy');ts=ts.filter(v=>v.id!==o.target);}
 if(k==='cone'){h.need(h.dirs.some(d=>h.eq(d,o.dir)),'Choose one of six hex directions');const front=h.add(p,o.dir);ts=ts.filter(v=>h.dist(front,v.position)<h.dist(p,v.position));h.need(ts.length,'No enemy in the selected cone');}
 if(k==='strip')h.need(visible().some(v=>v.id===o.target&&v.shield>0),'Choose one visible armored foe');
 if(k==='empty'||k==='trap'){h.need(o.hex&&h.cells.some(v=>h.eq(v,o.hex))&&h.free(o.hex)&&h.dist(p,o.hex)<=n&&h.los(p,o.hex)&&!(s.bloomFields||[]).some(f=>f.team===a.team&&h.eq(o.hex,f.hex)),'Choose an empty visible in-range warning hex');
 h.need(k==='empty'?!ts.length:visible().length>0,k==='empty'?'Area must be empty':'Must withhold a real visible hit');(s.bloomFields??=[]).push({kind:k==='empty'?'spore':'rupture',team:a.team,hex:{...o.hex},n:k==='empty'?Math.min(1,sporeN):dmg,expires:s.players[a.team].turnsStarted+1,actor:a.id});}
 for(const v of ts)h.spore(v,sporeN);if(k!=='trap'&&k!=='empty')for(const v of visible()){if(k==='strip'&&v.id===o.target)v.shield--;else h.hit(a,v,dmg,true);}
 }h.event('bloomFieldChoice',{choice:k,unitId:a.id,targetId:t?.id??null});}
export function beforeStep(s,u,path,budget,h){if(u.taxBloom){h.need(u.shield>0,'Remain or pay one shield to take the next Move');u.shield--;delete u.taxBloom;}if(u.slowBloom){delete u.slowBloom;const n=Math.max(0,budget-1);h.need(Array.isArray(path)&&path.length<=n&&(n>0||!path.length),'Paid Move is shortened by one');if(!n)return true;}return false;}
export function validatePath(u,path,h){if(!u.leashBloom)return;h.need(path?.every(p=>h.dist(u.leashBloom.hex,p)<=1),'A voluntary path cannot leave the one-hex leash');}
export function after(s,prev,c,h){const u=s.units[c.actorId];if(u?.leashBloom&&u.team===prev.activeTeam&&u.position&&['travel','play','basic'].includes(c.type))h.need(h.dist(u.position,u.leashBloom.hex)<=1,'Voluntary travel cannot escape the leash');
 for(const p of Object.values(s.units)){const tr=p.linkBloom;if(!tr)continue;let other=s.units[tr.other];if(!other){delete p.linkBloom;continue;}const hurt=id=>s.events.some(e=>e.type==='damage'&&e.unitId===id&&e.amount>e.absorbed);
 tr.hit=tr.hit||hurt(p.id);tr.otherHit=tr.otherHit||hurt(other.id);
 if(tr.hit&&tr.otherHit){const v=crew(p)&&p.spores?p:crew(other)&&other.spores?other:null;if(v){if(p.root?.untilOwnerTurn===tr.rootedAt)p.root=null;v.spores--;h.mark(v,tr.source);}delete p.linkBloom;}
 else if(!crew(p)||!p.root||p.root.untilOwnerTurn!==tr.rootedAt)delete p.linkBloom;}}
export function finish(s,team){const turn=s.players[team].turnsStarted;for(const u of Object.values(s.units))if(u.team===team)for(const key of ['leashBloom','slowBloom','taxBloom','linkBloom'])if(u[key]?.until<=turn)delete u[key];}
