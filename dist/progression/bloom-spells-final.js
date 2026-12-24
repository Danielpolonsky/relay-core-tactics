import {enumerationWork} from '../search-enumeration.js';
// Private: all alternate packets replace the printed operation(s). No client-supplied amounts.
const repr=x=>JSON.stringify(x), eq=(x,y)=>!!(x&&y&&x.q===y.q&&x.r===y.r), dst=(x,y)=>Math.max(Math.abs(x.q-y.q),Math.abs(x.r-y.r),Math.abs(x.q-y.q+x.r-y.r));
const dirs=[[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]], adj=p=>dirs.map(([q,r])=>({q:p.q+q,r:p.r+r})), near=(x,y)=>!!(x?.position&&y?.position&&dst(x.position,y.position)===1);
const alive=x=>!!(x?.position&&x.health>0),crew=x=>alive(x)&&!x.isGeneral&&!x.isBuilding,cap=x=>Math.max(0,(x.isGeneral?2:3)-x.shield-(x.pressureDressing?1:0)),need=(x,m)=>{if(!x)throw Error('Bloom: '+(m||'unavailable choice'));}, stack=x=>x?.spores||0, hitKey=u=>u.deployments||0;
const suffix=['1.a','1.b','2.a','2.b','3.a','3.b'];
// A zero denotes a different already-tested baseline implementation. Never bind it here.
const families={
vesper_seed:'101111',mycel_web:'011111',leech_drain:'111111',oracle_vision:'111111',wisp_rift:'011111',brood_pool:'111111',thorn_snare:'111111',maw_bite:'111111',prism_ray:'111111',molt_shed:'011111',nexus_fold:'111111',eclipse_nova:'011111',vesper_bloom:'011111',mycel_grow:'111111',leech_harvest:'011111',oracle_doom:'011111',wisp_veil:'011111',brood_chorus:'011111',thorn_barb:'111111',maw_tug:'111111',prism_shell:'111111',molt_adapt:'111111',nexus_awakening:'011111',eclipse_dark:'111111'
};
export const bloomSpellBindings=Object.fromEntries(Object.entries(families).flatMap(([k,mask])=>suffix.flatMap((end,i)=>mask[i]==='1'?[[`sig_${k}.${end}`,{hook:`bloomSpell.${k}.${end}`}]]:[])));
const clear=(u,st,h)=>{if(st==='spores')u.spores=0;else if(st==='cold')h.thaw(u);else u[st]=null;};
const statuses=(u,h)=>['mark','root','spores','cold'].filter(st=>st==='cold'?h.cold(u):!!u[st]);
const ordered=(a)=>a.slice().sort((x,y)=>x.id.localeCompare(y.id,'en'));
const held=(s)=>s.bloomEscrows||[], remove=(s,k)=>{s.bloomEscrows=(s.bloomEscrows||[]).filter(x=>x!==k);};
function room(s,hex){return !held(s).some(x=>x.field&&eq(x.hex,hex))&&!(s.zones||[]).some(z=>eq(z.position,hex))&&!(s.bloomFields||[]).some(x=>eq(x.hex,hex));}
function reserve(s,a,kind,n,{target=null,center=null,hex=null,life=1,...more}={}){need(n>0&&Number.isSafeInteger(n));if(hex&&more.field){need(room(s,hex),'occupied reservation');need(held(s).filter(x=>x.field&&x.team===a.team).length+(s.zones||[]).filter(z=>z.team===a.team).length<3,'three fields maximum');}
 const e={kind,n,team:a.team,source:a.id,sourceLife:hitKey(a),expires:s.players[a.team].turnsStarted+life,...life===2&&more.field&&{atOwnerEnd:true},...target&&{target:target.id,targetLife:hitKey(target)},...center&&{center:center.id,centerLife:hitKey(center)},...hex&&{hex:{...hex}},...more};
 need(!held(s).some(x=>x.team===e.team&&x.kind===kind&&(x.target||x.center||repr(x.hex))===(e.target||e.center||repr(e.hex))),'already reserved');(s.bloomEscrows??=[]).push(e);return e;}
function active(s,e){const a=s.units[e.source];return alive(a)&&hitKey(a)===e.sourceLife;}
function person(s,e,u){return (!e.target||e.target===u.id&&hitKey(u)===e.targetLife);}
function structure(s,e){const b=s.buildings?.[e.center];return alive(b)&&b.team===e.team?b:null;}
function fire(s,e,u,h){const a=s.units[e.source];switch(e.kind){
case 'dose':case 'transferTrail':case 'watchDose':case 'wildHatch':h.spore(u,e.n);break;case 'fieldHit':case 'foretold':if(active(s,e))h.hit(a,u,e.n,false);break;
case 'healArea':case 'afterWound':case 'fieldHeal':h.heal(u,e.n);break;case 'shieldArea':case 'fieldShield':h.shield(u,e.n);break;
case 'fieldCleanse':for(const st of statuses(u,h))clear(u,st,h);break;case 'fieldCleanOrMark':if(u.team===e.team)h.shield(u,e.n);else h.mark(u,e.team);break;
case 'nightThorn':u.shield=Math.max(0,u.shield-1);h.spore(u,e.n-1);break;
case 'drawMoved':h.draw(e.team);break;
case 'splitDose':{const v=h.unit(e.recipient);if(crew(v)&&v.id!==u.id&&v.team===u.team&&near(v,u)&&stack(v)<3){h.spore(v,1);h.spore(u,e.n-1);}else h.spore(u,e.n);break;}
case 'shieldBesideHost':h.shield(u,e.n);break;
case 'rootEntry':u.root={untilOwnerTurn:Math.max(s.players[u.team].turnsStarted,e.rootEnd)};break;
case 'restoredShield':h.shield(u,e.n);break;case 'singleCleanse':{const st=statuses(u,h)[0];if(st)clear(u,st,h);break;}
}}
export function entered(s,u,h,{voluntary=false}={}){if(!crew(u))return;for(const e of [...held(s)]){if(!alive(u)||!person(s,e,u))continue;
 let go=false;if(e.field&&e.kind!=='armFirstExit'){go=eq(e.hex,u.position)&&(e.any||((u.team===e.team)===!!e.friendly))&&(!e.wounded||u.health<h.max(u))&&(e.kind!=='singleCleanse'||statuses(u,h).length>0);}
 else if(e.kind==='foretold'||e.kind==='drawMoved')go=!eq(e.hex,u.position);
 else if(e.kind==='shieldBesideHost')go=h.foes(e.team).some(v=>stack(v)>0&&near(v,u));
 if(e.kind==='armFirstExit'&&e.source===u.id&&!eq(e.hex,u.position)){e.kind='dose';e.target=null;e.field=true;continue;}
 else if(e.kind==='shieldArea'||e.kind==='healArea'){const b=e.center&&structure(s,e);if(e.center&&!b)continue;const inside=dst(b?b.position:e.hex,u.position)<=e.radius,was=e.inside.includes(u.id);e.inside=e.inside.filter(id=>id!==u.id);if(inside)e.inside.push(u.id);go=u.team===e.team&&inside&&!was&&u.health<h.max(u);}
 if(!voluntary&&(e.kind==='tether'||e.kind==='escapeTether')&&e.target===u.id&&dst(e.hex,u.position)>1){remove(s,e);if(e.kind==='escapeTether'&&room(s,e.hex)){e.kind='rootEntry';delete e.target;delete e.targetLife;e.field=true;held(s).push(e);}continue;}
 if(e.kind==='novaWarning'&&e.targets.includes(u.id)&&dst(e.hex,u.position)>e.radius)e.targets=e.targets.filter(id=>id!==u.id);
 if(go){remove(s,e);fire(s,e,u,h);}
}}
export function beforeLoss(s,src,u,n,h){if(n<=0||!crew(u)||src.team===u.team)return n;for(const e of [...held(s)]){if(e.team!==u.team)continue;if(e.kind==='guardSelf'&&person(s,e,u)||['guardNear','glass'].includes(e.kind)&&dst(e.hex,u.position)<=1){if(e.kind==='glass'&&!crew(src))continue;remove(s,e);if(e.kind==='glass')h.spore(src,1);else n=Math.max(0,n-e.n);if(!n)break;}}return n;}
export function afterLoss(s,u,n,h){if(!crew(u)||n<=0)return;for(const e of [...held(s)])if(e.kind==='afterWound'&&person(s,e,u)){remove(s,e);fire(s,e,u,h);}}
export function resist(s,u,status,h){if(!crew(u))return false;const e=held(s).find(x=>x.kind==='ward'&&x.team===u.team&&person(s,x,u));if(!e)return false;remove(s,e);const v=s.units[e.heir];if(e.heir&&crew(v)&&v.team===u.team&&near(v,u))h.shield(v,e.n);return true;}
export function start(s,t,h){for(const a of Object.values(s.units)){if(a.team===t&&a.bloomSpellTrace)for(const [k,v] of Object.entries(a.bloomSpellTrace))if(v.turn<s.globalTurn-2&&!['expiredPool','orbital'].includes(k))delete a.bloomSpellTrace[k];const x=a.bloomSpellTrace?.orbital;if(a.team===t&&crew(a)&&x?.nextOwner===s.players[t].turnsStarted&&crew(s.units[x.target])){(a.bloomMemory??={}).nucleus={target:x.target,hex:{...s.units[x.target].position},until:s.globalTurn};trace(s,a,'readyOrbital',{target:x.target,hex:{...s.units[x.target].position}});delete a.bloomSpellTrace.orbital;}}for(const e of [...held(s)])if(e.team===t&&!e.atOwnerEnd&&e.expires<=s.players[t].turnsStarted&&!['structureDose','menderAnchor'].includes(e.kind)){remove(s,e);if(e.kind==='novaWarning'&&active(s,e)){for(const id of e.targets){const v=h.unit(id);if(crew(v)&&stack(v)>0&&dst(e.hex,v.position)<=e.radius&&h.los(e.hex,v.position)){const n=stack(v);v.spores=0;h.hit(s.units[e.source],v,n*e.n,false);}}}
 expireField(s,e,h);}}
function expireField(s,e,h){if(e.kind==='dose'&&e.field&&active(s,e)&&s.units[e.source].characterId==='brood')trace(s,s.units[e.source],'expiredPool',{hex:e.hex});if(e.kind==='wildHatch'){const v=h.unit(e.friend),w=h.unit(e.host);if(crew(v)&&crew(w)&&v.team===e.team&&w.team!==e.team&&near(v,{position:e.hex})&&stack(v)>0&&stack(w)<3&&dst(e.hex,w.position)<=e.range&&h.los(e.hex,w.position)){v.spores--;h.spore(w,1);}}if(e.expiryShield){const v=ordered(Object.values(s.units)).find(u=>crew(u)&&u.team===e.team&&dst(u.position,e.hex)===1&&cap(u)>0);if(v)h.shield(v,e.expiryShield);}}
export function lose(s,u){for(const a of Object.values(s.units)){if(a.bloomSpellTrace?.infected?.target===u.id&&u.position&&a.characterId==='brood')trace(s,a,'husk',{hex:{...u.position}});if(a.bloomSpellTrace?.witness?.target===u.id&&u.position)a.bloomSpellTrace.witness={hex:{...u.position},turn:s.globalTurn,dead:true};if(a.bloomSpellTrace?.orbital?.target===u.id)delete a.bloomSpellTrace.orbital;}delete u.bloomSpellTrace;for(const e of held(s))if(e.kind==='novaWarning')e.targets=e.targets.filter(id=>id!==u.id);
if(s.bloomEscrows)s.bloomEscrows=s.bloomEscrows.filter(e=>e.target!==u.id&&e.center!==u.id);}
export function trace(s,u,k,x){if(!s.collectionRules||!crew(u)||!Object.values(s.cardInstances).some(ci=>ci.owner===u.team&&ci.training?.evolutions?.some(id=>bloomSpellBindings[id])&&ci.definitionId.includes(u.characterId+'_')))return;(u.bloomSpellTrace??={})[k]={...x,turn:s.globalTurn};}
const recent=(s,a,k)=>a.bloomSpellTrace?.[k]?.turn===s.globalTurn?a.bloomSpellTrace[k]:null;
const gates=(s,a,ci,id)=>ci?.training?.hooks?.[bloomSpellBindings[id]?.hook]&&ci.training.evolutions?.includes(id);
export function preflight(s,c){need(s.collectionRules&&c.type==='play'&&c.bloomSpell&&typeof c.bloomSpell==='object'&&Object.keys(c).every(k=>['type','actorId','cardId','mode','targetId','hex','bloomSpell'].includes(k)),'one printed cast program only');}
export function plans(s,a,ci,cmd,e,h){enumerationWork('generate');return programs(s,a,ci,cmd,e,h).map(x=>(enumerationWork('scan'),x[0]));}
export function cast(s,a,ci,cmd,e,h){const use=cmd.bloomSpell;const o=programs(s,a,ci,cmd,e,h).find(([args])=>Object.keys(args).length===Object.keys(use).length&&Object.keys(args).every(k=>typeof args[k]==='object'?eq(args[k],use[k])&&Object.keys(use[k]).length===2:args[k]===use[k]));need(o,'illegal selection, target, or effective level');if(e.ops.some(x=>x.type==='blink')&&h.voluntary(a,cmd.hex)){h.event('bloomSpellInterrupted',{choice:use.id,unitId:a.id});return;}o[1]();h.event('bloomSpellChoice',{choice:use.id,unitId:a.id});}
function programs(s,a,ci,cmd,e,h){enumerationWork('generate');if(!a||!ci?.training)return [];const rows=[];const op=e.ops,def=ci.definitionId.slice(4),t=e.target==='self'?a:h.unit(cmd.targetId),hex=cmd.hex;
 const side=ordered(Object.values(s.units).filter(alive)), friends=side.filter(u=>(enumerationWork('scan'),u.team===a.team)),allies=friends.filter(crew),foes=h.foes(a.team).filter(u=>(enumerationWork('scan'),!u.isGeneral||dst(a.position,u.position)<=2)),enemy=foes.filter(crew),fresh=foes.filter(u=>(enumerationWork('scan'),stack(u)>0&&stack(u)<3)),hosts=foes.filter(u=>(enumerationWork('scan'),stack(u)>0)),living=h.living(a.team), ring=(os,p,r=1)=>os.filter(u=>(enumerationWork('scan'),dst(p,u.position)<=r)),nearby=(os,x)=>os.filter(v=>(enumerationWork('scan'),near(x,v))),wounded=u=>u.health<h.max(u);
 const grow=(skip,n)=>{for(const v of hosts){enumerationWork('scan');h.spore(v,v===skip?Math.max(0,op[0].amount-(n??op[0].amount)):op[0].amount);}};
 const power=(vs)=>{for(const v of vs){enumerationWork('scan');v.power=Math.max(v.power||0,op[0].amount);}},shieldRing=(p,skip=null,n=1)=>{for(const v of ring(friends,p,op[1].radius??2)){enumerationWork('scan');h.shield(v,Math.max(0,op[1].amount-(v===skip?n:0)));}};
 const entry=(k,n,p,opt={})=>reserve(s,a,k,n,{hex:p,field:true,...opt}), rr=(k,n,opt)=>reserve(s,a,k,n,opt),cl=(u)=>statuses(u,h),pkt=(v,n,primary=true,opts={})=>h.hit(a,v,n,primary,opts),free=p=>h.free(p)&&room(s,p),sub=(u,n)=>{need(stack(u)>=n);u.spores-=n;},transfer=(u,v,n=1)=>{need(crew(u)&&crew(v)&&stack(u)>=n&&stack(v)+n<=3&&u!==v);sub(u,n);h.spore(v,n);},info=(v,st)=>({v:v.id,st}),foot=(kind,n,p,r,extra={})=>rr(kind,n,{hex:p,radius:r,inside:ring(allies,p,r).map(u=>(enumerationWork('scan'),u.id)),...extra});
 const below=(u)=>!u.isGeneral&&!u.isBuilding&&stack(u)<3,hexok=p=>p&&Number.isSafeInteger(p.q)&&Number.isSafeInteger(p.r)&&dst(a.position,p)<=e.range&&h.los(a.position,p);
 for(const id of ci.training.evolutions||[]){enumerationWork('scan');if(!gates(s,a,ci,id)||!id.startsWith(ci.definitionId+'.'))continue;const ix=suffix.indexOf(id.split('.').slice(-2).join('.')),make=(args,apply)=>rows.push([{id,...args},apply]),loop=(vs,fn)=>{for(const v of vs){enumerationWork('scan');fn(v);}};
 if(e.target==='enemy'&&(!alive(t)||(id==='sig_maw_tug.3.a'?t.team!==a.team:t.team===a.team)))continue;
 if((e.target==='ally'||e.target==='allyOther')&&!(alive(t)&&t.team===a.team&&!t.isBuilding))continue;
 switch(def){
 case 'vesper_seed':{if(!crew(t))break;const n=op[0].amount,sp=op[1].amount,p={...t.position},direct=()=>{pkt(t,n);if(alive(t))h.spore(t,sp);};
 if(ix===0)loop(adj(p).filter(free),hex=>make({hex},()=>entry('dose',sp,hex)));
 if(ix===2&&recent(s,a,'infected')?.target===t.id&&t.shield>0&&stack(t)+sp>3)make({},()=>{t.shield--;pkt(t,n);need(alive(t),'overflow strip needs surviving crew');h.spore(t,sp);});
 if(ix===3)loop(nearby(allies,a).filter(v=>(enumerationWork('scan'),stack(v)>0)),v=>make({v:v.id},()=>{v.spores--;h.spore(t,sp);}));
 if(ix===4&&(a.bloomMemory?.trail?.hex||a.bloomSpellTrace?.trail?.hex)&&free(a.bloomMemory?.trail?.hex||a.bloomSpellTrace.trail.hex)){const hex=a.bloomMemory?.trail?.hex||a.bloomSpellTrace.trail.hex;loop(enemy.filter(v=>(enumerationWork('scan'),near(v,{position:hex})&&below(v))),v=>make({v:v.id},()=>{delete a.bloomMemory?.trail;delete a.bloomSpellTrace?.trail;entry('splitDose',sp,hex,{recipient:v.id});}));}
 if(ix===5&&h.lethal(a,t,n)&&room(s,p))make({},()=>{pkt(t,n);need(!alive(t));entry('dose',1,p);});
 break;}
 case 'mycel_web':{const n=op[0].amount,p=op[1].amount,patients=ring(allies,a.position,op[0].radius),sym=v=>hosts.some(w=>(enumerationWork('scan'),near(v,w))),heal=(skip,n0=n,vs=patients)=>{for(const v of vs){enumerationWork('scan');if(v!==skip)h.heal(v,n0);}},sh=(skip)=>patients.filter(v=>(enumerationWork('scan'),sym(v)&&v!==skip)).forEach(v=>(enumerationWork('scan'),h.shield(v,p))),patient=h.unit(recent(s,a,'mender')?.target);
 if(ix===1)loop(patients.filter(v=>(enumerationWork('scan'),wounded(v)&&stack(v))),v=>make({v:v.id},()=>{heal(v);v.spores--;sh();}));
 if(ix===2&&patients.includes(patient)&&sym(patient)&&cap(patient)>0)loop(patients.filter(v=>(enumerationWork('scan'),v!==patient&&sym(v)&&cap(v)>p)),v=>make({v:v.id},()=>{const donation=Math.min(p,cap(patient));heal();sh(patient);h.shield(v,donation);}));
 if(ix===3)loop(patients.filter(v=>(enumerationWork('scan'),sym(v)&&crew(v))),v=>make({v:v.id},()=>{heal();sh(v);rr('shieldBesideHost',p,{target:v,hex:v.position});}));
 if(ix===4&&patient&&crew(patient)&&patient.team===a.team&&dst(a.position,patient.position)<=2){const vs=ring(allies,patient.position,op[0].radius);if(vs.some(wounded))make({},()=>{const hp=vs.reduce((n,v)=>n+v.health,0);heal(null,n,vs);need(vs.reduce((n,v)=>n+v.health,0)>hp);for(const v of vs.filter(sym)){enumerationWork('scan');h.shield(v,p);}rr('menderAnchor',1,{target:a,hex:patient.position});});}
 if(ix===5)loop(patients.filter(v=>(enumerationWork('scan'),h.max(v)-v.health<n)),v=>make({v:v.id},()=>{heal();sh();rr('nutrient',1,{target:a});}));
 break;}
 case 'leech_drain':{if(!crew(t))break;const n=op[0].amount+stack(t)*(op[0].perSpore||0),m=op[0].maxHeal||99,p={...t.position},drain=(d=n,spare=false)=>{const before=t.health;pkt(t,d,true,spare?{spareId:t.id}:{});return Math.min(m,Math.max(0,before-t.health));};
 if(ix===0)loop(nearby(allies,a).filter(v=>(enumerationWork('scan'),v!==a&&wounded(v))),v=>make({v:v.id},()=>{const q=drain();need(q>0);h.heal(v,q);}));
 if(ix===1&&t.shield)make({},()=>{t.shield--;h.heal(a,Math.max(0,drain()-1));});
 if(ix===2&&recent(s,a,'lifesteal')?.amount>0&&t.shield&&h.previewLoss(a,t,n)>0)make({},()=>{const q=Math.min(m,h.previewLoss(a,t,n),t.shield);need(q>0);t.shield-=q;drain();});
 if(ix===3&&stack(t))loop(nearby(allies,a).filter(v=>(enumerationWork('scan'),v!==a&&wounded(v))),v=>make({v:v.id},()=>{t.spores--;h.heal(a,drain(n-(op[0].perSpore||1)));h.heal(v,1);}));
 if(ix===4&&(a.bloomLeechBank||a.bloomMemory?.drainBank||a.bloomSpellTrace?.transfusion))loop(nearby(allies,a).filter(v=>(enumerationWork('scan'),v!==a&&wounded(v))),v=>make({v:v.id},()=>{const q=drain();h.heal(a,q);if(q>0){delete a.bloomLeechBank;delete a.bloomMemory?.drainBank;delete a.bloomSpellTrace?.transfusion;h.heal(v,1);}}));
 if(ix===5&&room(s,p)&&h.lethal(a,t,n))make({},()=>{const q=drain(),excess=q-Math.max(0,h.max(a)-a.health);need(!alive(t)&&excess>0);h.heal(a,q);entry('restoredShield',1,p,{friendly:true});});
 break;}
 case 'oracle_vision':{if(!crew(t))break;const n=op[0].amount,sp=()=>h.spore(t,n),witness=recent(s,a,'witness'),p=s.players[a.team];
 if(ix===0&&p.drawPile.length>=2)for(const index of [0,1]){enumerationWork('scan');make({index},()=>{sp();const [x,y]=p.drawPile.splice(0,2);p.drawPile.unshift(index?y:x);p.drawPile.push(index?x:y);h.draw(a.team);});}
 if(ix===1&&!t.mark)make({},()=>{sp();h.mark(t,a.team);});
 if(ix===2&&witness?.target&&crew(h.unit(witness.target)))loop(nearby(allies,h.unit(witness.target)).filter(v=>(enumerationWork('scan'),cap(v)>0)),v=>make({v:v.id},()=>{sp();h.shield(v,1);}));
 if(ix===3)loop(nearby(allies,t).filter(v=>(enumerationWork('scan'),cap(v)>0)),v=>make({v:v.id},()=>{sp();h.shield(v,1);}));
 if(ix===4&&witness?.dead&&witness.hex)loop(enemy.filter(v=>(enumerationWork('scan'),dst(v.position,witness.hex)===1&&!v.mark)),v=>make({v:v.id},()=>{sp();h.mark(v,a.team);delete a.bloomSpellTrace.witness;}));
 if(ix===5)make({},()=>{sp();need(stack(t)>0);rr('drawMoved',1,{target:t,hex:t.position});});
 break;}
 case 'wisp_rift':{if(!hexok(hex)||!h.mobile(a))break;const n=op[1].amount,start={...a.position},arrive=()=>{need(h.blink(a,hex,e.range));},spread=()=>{for(const v of foes){enumerationWork('scan');if(alive(v)&&near(a,v))h.spore(v,n);}};
 if(ix===1&&a.shield&&free(hex))loop(nearby(allies,a).filter(v=>(enumerationWork('scan'),v!==a&&cap(v)>0)),v=>make({v:v.id},()=>{a.shield--;h.shield(v,1);arrive();}));
 if(ix===2&&recent(s,a,'runner')?.amount>0&&a.shield)loop(nearby(allies,a).filter(v=>(enumerationWork('scan'),h.mobile(v)&&!h.carrier(v)&&!h.carrier(a)&&eq(v.position,hex))),v=>make({v:v.id},()=>{a.shield--;need(h.swap(a,v));spread();}));
 if(ix===3&&free(hex))for(const v of nearby(allies,a).filter(v=>(enumerationWork('scan'),v!==a&&stack(v)))){enumerationWork('scan');for(const w of enemy.filter(w=>(enumerationWork('scan'),dst(w.position,hex)===1&&below(w)))){enumerationWork('scan');make({v:v.id,w:w.id},()=>{arrive();need(near(a,w),'recipient must remain by arrival');transfer(v,w);});}}
 if(ix===4&&(a.bloomMemory?.shadow?.hex||a.bloomSpellTrace?.runner?.hex)&&eq(a.bloomMemory?.shadow?.hex||a.bloomSpellTrace.runner.hex,hex)&&free(hex))for(const mode of ['shield','spore']){enumerationWork('scan');make({mode},()=>{delete a.bloomMemory?.shadow;delete a.bloomSpellTrace?.runner;arrive();if(mode==='shield')h.shield(a,1);else spread();});}
 if(ix===5&&free(hex))for(const v of allies.filter(v=>(enumerationWork('scan'),v!==a&&stack(v)>0&&dst(v.position,hex)===1))){enumerationWork('scan');for(const w of nearby(enemy,v).filter(below)){enumerationWork('scan');make({v:v.id,w:w.id},()=>{arrive();need(near(a,v)&&near(v,w),'recipient must remain adjacent');transfer(v,w);});}}
 break;}
 case 'brood_pool':{if(!hexok(hex)&&!(ix===3&&hex&&Number.isSafeInteger(hex.q)&&Number.isSafeInteger(hex.r)&&dst(a.position,hex)<=e.range+1&&h.los(a.position,hex)))break;const n=op[0].amount;
 if(ix===0&&free(hex))make({},()=>entry('fieldShield',n,hex,{friendly:true,life:2}));
 if(ix===1&&n>=2&&free(hex))loop(allies.filter(v=>(enumerationWork('scan'),dst(v.position,hex)===1&&h.los(a.position,v.position))),v=>make({v:v.id},()=>entry('watchDose',n-1,hex,{life:2,anchor:v.id,anchorLife:hitKey(v)})));
 if(ix===2&&eq(a.position,hex)&&room(s,hex)&&recent(s,a,'infected'))make({},()=>rr('armFirstExit',n,{hex,life:2,field:true}));
 if(ix===3&&n>=2&&free(hex))loop(hosts.filter(v=>(enumerationWork('scan'),crew(v)&&dst(a.position,v.position)<=e.range&&h.los(a.position,v.position)&&dst(v.position,hex)===1&&h.los(v.position,hex))),v=>make({v:v.id},()=>entry('dose',n-1,hex,{life:2,target:v})));
 if(ix===4&&(a.bloomMemory?.husk?.hex||a.bloomSpellTrace?.husk?.hex)&&eq(hex,a.bloomMemory?.husk?.hex||a.bloomSpellTrace.husk.hex)&&free(hex)){const q=a.bloomSpellTrace?.expiredPool;if(q?.hex)make({},()=>{delete a.bloomSpellTrace.expiredPool;delete a.bloomMemory?.husk;delete a.bloomSpellTrace?.husk;entry('restoredShield',1,hex,{friendly:true,life:2});});}
 if(ix===5&&free(hex))for(const v of allies.filter(v=>(enumerationWork('scan'),dst(v.position,hex)===1&&stack(v)>0))){enumerationWork('scan');for(const w of enemy.filter(w=>(enumerationWork('scan'),below(w)&&dst(w.position,hex)<=e.range&&h.los(hex,w.position)))){enumerationWork('scan');make({v:v.id,w:w.id},()=>entry('wildHatch',n,hex,{life:2,friend:v.id,host:w.id,range:e.range}));}}
 break;}
 case 'thorn_snare':{if(!crew(t))break;const n=op[0].amount,p={...t.position};
 if(ix===0||ix===4)loop(adj(p).filter(free),hex=>make({hex},()=>{pkt(t,n);need(alive(t));rr(ix===0?'tether':'escapeTether',1,{target:t,hex,rootEnd:s.players[t.team].turnsStarted+1});}));
 if(ix===1)loop(foes.filter(v=>(enumerationWork('scan'),v!==t&&v.mark&&!t.mark&&near(v,t))),v=>make({v:v.id},()=>{t.mark={...v.mark};v.mark=null;h.root(t);}));
 if(ix===2&&(recent(s,a,'counter')?.target===t.id||a.bloomSpellTrace?.counter?.target===t.id&&a.bloomSpellTrace.counter.turn===s.globalTurn-1)&&t.root&&t.shield)make({},()=>{t.shield--;pkt(t,n);});
 if(ix===3&&!t.root)make({},()=>{pkt(t,n);need(alive(t));rr('delayedRoot',1,{target:t,hex:p});});
 if(ix===5&&t.root&&near(a,t)&&h.mobile(a))loop(adj(a.position).filter(x=>(enumerationWork('scan'),free(x)&&dst(x,p)>1)),hex=>make({hex},()=>need(h.walk(a,hex)>0)));
 break;}
 case 'maw_bite':{if(!crew(t))break;const n=op[0].amount,m=op[0].maxHeal||99,drain=(damage=n,spare=false)=>{const hp=t.health;pkt(t,damage,true,spare?{spareId:t.id}:{});return Math.min(m,Math.max(0,hp-t.health));};
 if(ix===0&&free({q:2*t.position.q-a.position.q,r:2*t.position.r-a.position.r}))make({},()=>{const q=drain();need(q>0&&alive(t)&&h.force(a,t,1,false)>0);});
 if(ix===1)loop(nearby(allies,a).filter(v=>(enumerationWork('scan'),v!==a&&cap(v)>0)),v=>make({v:v.id},()=>{const q=drain();need(q>0);h.shield(v,q);}));
 if(ix===2&&recent(s,a,'lifesteal')?.amount>0)loop(nearby(allies,a).filter(v=>(enumerationWork('scan'),v!==a&&v.root&&wounded(v))),v=>make({v:v.id},()=>{const q=drain();need(q>0);h.heal(v,q);}));
 if(ix===3&&t.shield&&n>=2&&!t.mark)make({},()=>{const q=drain(n-1);need(alive(t));h.heal(a,q);h.mark(t,a.team);});
 if(ix===4&&h.lethal(a,t,n))loop(nearby(allies,a).filter(v=>(enumerationWork('scan'),v!==a&&wounded(v))),v=>make({v:v.id},()=>{const q=drain(n,true);need(q>0&&alive(t)&&t.health===1);h.heal(v,q);}));
 if(ix===5)make({},()=>{const q=drain(),miss=h.max(a)-a.health;need(alive(t)&&q>miss);h.heal(a,q);rr('afterWound',1,{target:a});});
 break;}
 case 'prism_ray':{if(!crew(t))break;const n=op[0].amount,b=op[1].amount,spot={...t.position},secondaries=(p)=>enemy.filter(v=>(enumerationWork('scan'),v!==t&&stack(v)>0&&dst(p,v.position)<=2&&h.los(p,v.position))),group=secondaries(spot),first=()=>pkt(t,n),bounce=(v)=>pkt(v,b,false);
 if(ix===0&&group.length>1)loop(group,v=>make({v:v.id},()=>{first();bounce(v);}));
 if(ix===1)loop(group.filter(v=>(enumerationWork('scan'),v.shield)),v=>make({v:v.id},()=>{first();for(const w of group){enumerationWork('scan');if(w===v)w.shield=Math.max(0,w.shield-b);else bounce(w);}}));
 if(ix===2&&recent(s,a,'witness'))for(const v of allies.filter(v=>(enumerationWork('scan'),v!==a&&stack(v)>0&&dst(a.position,v.position)<=e.range&&h.los(a.position,v.position)))){enumerationWork('scan');if(secondaries(v.position).some(w=>(enumerationWork('scan'),!group.includes(w))))make({v:v.id},()=>{first();secondaries(v.position).forEach(bounce);});}
 if(ix===3&&group.length)make({},()=>{first();need(alive(t),'sight anchor needs a surviving target');rr('sightAnchor',1,{target:t,hex:t.position});});
 const lens=h.unit(a.bloomMemory?.prism?.target||recent(s,a,'witness')?.target);
 if(ix===4&&crew(lens)&&lens!==t&&stack(lens)>0&&dst(spot,lens.position)<=2&&h.los(spot,lens.position))loop(secondaries(lens.position).filter(v=>(enumerationWork('scan'),v!==lens&&!group.includes(v))),v=>make({v:v.id},()=>{first();lens.spores--;delete a.bloomMemory?.prism;bounce(v);}));
 if(ix===5)for(const w of group){enumerationWork('scan');for(const v of group.filter(v=>(enumerationWork('scan'),v!==w&&near(w,v)))){enumerationWork('scan');make({v:v.id,w:w.id},()=>{first();pkt(v,b*group.length,false);});}}
 break;}
 case 'molt_shed':{const n=op[0].amount,patients=ring(allies,a.position,op[0].radius).filter(x=>(enumerationWork('scan'),x!==a)),heal=(skip,less=null)=>{for(const v of patients){enumerationWork('scan');if(v!==skip)h.heal(v,n-(v===less?1:0));}};
 if(ix===1||ix===2&&recent(s,a,'armor'))for(const v of patients.filter(wounded)){enumerationWork('scan');for(const st of cl(v)){enumerationWork('scan');make(info(v,st),()=>{heal(v);clear(v,st,h);});}}
 if(ix===3)for(const v of patients.filter(wounded)){enumerationWork('scan');for(const w of nearby(allies,v).filter(w=>(enumerationWork('scan'),w!==a&&w!==v&&wounded(w)&&!patients.includes(w)))){enumerationWork('scan');make({v:v.id,w:w.id},()=>{heal(v);h.heal(w,1);});}}
 if(ix===4&&(a.bloomMemory?.shell?.hex||a.bloomSpellTrace?.shell?.hex)&&free(a.bloomMemory?.shell?.hex||a.bloomSpellTrace.shell.hex)){const hex=a.bloomMemory?.shell?.hex||a.bloomSpellTrace.shell.hex;loop(patients.filter(wounded),v=>make({v:v.id},()=>{delete a.bloomMemory?.shell;delete a.bloomSpellTrace?.shell;heal(v);entry('singleCleanse',1,hex,{friendly:true});}));}
 if(ix===5&&room(s,a.position))loop(patients.filter(v=>(enumerationWork('scan'),h.max(v)-v.health>=n)),v=>make({v:v.id},()=>{heal(null,v);entry('fieldHeal',1,a.position,{friendly:true,wounded:true});}));
 break;}
 case 'nexus_fold':{if(!crew(t)||t===a)break;const good=v=>crew(v)&&v.team===a.team&&h.mobile(v)&&!h.carrier(v)&&dst(a.position,v.position)<=e.range&&h.los(a.position,v.position),patient=h.unit(recent(s,a,'mender')?.target||a.bloomMemory?.patient?.target);
 if(!good(t))break;
 if(ix===0&&near(a,t)||ix===2&&t===patient&&near(a,t))loop(allies.filter(v=>(enumerationWork('scan'),v!==a&&v!==t&&good(v))),v=>make({v:v.id},()=>need(h.swap(t,v),'swap refused')));
 if(ix===1&&good(a)&&t.shield!==a.shield&&t.shield+(a.pressureDressing?1:0)<=3&&a.shield+(t.pressureDressing?1:0)<=3)make({},()=>{[a.shield,t.shield]=[t.shield,a.shield];});
 if(ix===3&&good(a))for(const give of ['actor','target']){enumerationWork('scan');const v=give==='actor'?a:t,w=v===a?t:a;if(stack(v)>0&&below(w))make({give},()=>{need(h.swap(a,t));transfer(v,w);});}
 if((ix===4&&t===patient||ix===5)&&good(a))make({},()=>rr('delayedFold',1,{target:t,hex:t.position,range:e.range}));
 break;}
 case 'eclipse_nova':{const n=op[0].amount,per=op[0].perSpore,r=op[0].radius,center=a.position,group=p=>enemy.filter(v=>(enumerationWork('scan'),stack(v)>0&&dst(v.position,p)<=r&&h.los(p,v.position))),base=group(center),burst=(vs,hold=null,minus=null)=>{need(vs.length);for(const v of vs){enumerationWork('scan');const q=stack(v)-(v===hold||v===minus?1:0);v.spores=v===hold?1:0;pkt(v,n+q*per);}};
 if(ix===1)for(const v of base.filter(v=>(enumerationWork('scan'),!h.lethal(a,v,n+Math.max(0,stack(v)-1)*per)))){enumerationWork('scan');for(const hex of adj(v.position).filter(free)){enumerationWork('scan');make({v:v.id,hex},()=>{burst(base,null,v);need(alive(v));entry('dose',1,hex);});}}
 const tag=h.unit(a.bloomMemory?.nucleus?.target||recent(s,a,'witness')?.target);
 if(ix===2&&base.includes(tag))make({},()=>burst(base,tag));
 if(ix===3&&tag&&crew(tag)&&base.includes(tag))for(const d of dirs.slice(0,3)){enumerationWork('scan');const vs=base.filter(v=>(enumerationWork('scan'),v===tag||dst(tag.position,v.position)===1&&((v.position.q-tag.position.q)*d[1]===(v.position.r-tag.position.r)*d[0])));if(vs.length>0&&vs.length<base.length)make({axis:{q:d[0],r:d[1]}},()=>burst(vs));}
 if(ix===4&&recent(s,a,'readyOrbital')){const v=h.unit(recent(s,a,'readyOrbital').target);if(crew(v)&&group(v.position).length)make({anchor:true},()=>{delete a.bloomSpellTrace.readyOrbital;delete a.bloomMemory?.nucleus;burst(group(v.position));});}
 if(ix===4&&(a.bloomMemory?.nucleus?.kind==='emptyNucleus'||a.bloomSpellTrace?.witness?.dead)){const hex=a.bloomMemory?.nucleus?.hex||a.bloomSpellTrace.witness.hex,vs=group(hex);if(vs.length)make({},()=>{const v=vs[0];delete a.bloomMemory?.nucleus;delete a.bloomSpellTrace?.witness;burst(vs);need(alive(v)&&alive(a),'orbital anchor must survive');trace(s,a,'orbital',{target:v.id,hex:{...v.position},nextOwner:s.players[a.team].turnsStarted+1});});}
 if(ix===5&&base.length&&!held(s).some(x=>(enumerationWork('scan'),x.kind==='novaWarning'&&x.source===a.id)))make({},()=>rr('novaWarning',per,{hex:center,radius:r,targets:base.map(v=>(enumerationWork('scan'),v.id))}));
 break;}
 case 'vesper_bloom':{if(!stack(t))break;const neighbors=nearby(foes,t),pulse=(p,except)=>{for(const v of nearby(foes,p)){enumerationWork('scan');if(v!==t&&v!==except)h.spore(v,op[1].amount);}};
 if(ix===1)loop(neighbors.filter(below),v=>make({v:v.id},()=>h.spore(v,op[1].amount)));
 if(ix===2)for(const v of neighbors.filter(crew)){enumerationWork('scan');for(const w of neighbors.filter(crew)){enumerationWork('scan');if(near(v,w)&&stack(v)&&stack(w)>0&&stack(w)<3)make({v:v.id,w:w.id},()=>transfer(v,w));}}
 if(ix===3)for(const v of neighbors.filter(below)){enumerationWork('scan');for(const w of nearby(allies,t).filter(u=>(enumerationWork('scan'),stack(u)))){enumerationWork('scan');make({v:v.id,w:w.id},()=>{sub(w,1);pulse(t,v);});}}
 if(ix===4&&crew(t)&&room(s,t.position))make({},()=>{sub(t,1);entry('dose',1,t.position);});
 if(ix===5)loop(nearby(living,t),b=>make({b:b.id},()=>pulse(b)));
 break;}
 case 'mycel_grow':{const sp=op[0].amount,n=op[1].amount;
 if(ix===0)loop(nearby(living,a),b=>make({b:b.id},()=>{grow();shieldRing(b.position);}));
 if(ix===1)for(const v of fresh){enumerationWork('scan');for(const w of nearby(hosts,v)){enumerationWork('scan');make({v:v.id,w:w.id},()=>{grow(v);h.mark(w,a.team);shieldRing(a.position);});}}
 if(ix===2)for(const v of fresh){enumerationWork('scan');const w=ordered(allies.filter(x=>(enumerationWork('scan'),cap(x)>0))).sort((x,y)=>dst(x.position,v.position)-dst(y.position,v.position))[0];if(w)make({v:v.id},()=>{grow(v);h.shield(w,1);shieldRing(a.position);});}
 if(ix===3)loop(nearby(allies,a).filter(x=>(enumerationWork('scan'),cap(x))),v=>make({v:v.id},()=>{grow();h.shield(v,n);}));
 if(ix===4)for(const b of nearby(living,a).filter(b=>(enumerationWork('scan'),b.kind==='organ'))){enumerationWork('scan');for(const v of fresh){enumerationWork('scan');make({b:b.id,v:v.id},()=>{grow(v,1);shieldRing(a.position);rr('structureDose',1,{center:b});});}}
 if(ix===5)for(const b of nearby(living,a)){enumerationWork('scan');for(const v of ring(allies,a.position,2).filter(x=>(enumerationWork('scan'),cap(x)>=n))){enumerationWork('scan');make({b:b.id,v:v.id},()=>{grow();shieldRing(a.position,v,1);foot('shieldArea',1,b.position,1,{center:b});});}}
 break;}
 case 'leech_harvest':{if(!stack(t))break;const q=stack(t),n=Math.min(op[1].maxAmount,q*op[1].perConsumed),patients=ring(allies,a.position,2),cns=()=>sub(t,q),heal=(vs,n,skip=null)=>{for(const u of vs){enumerationWork('scan');h.heal(u,n-(skip===u?1:0));}};
 if(ix===1)for(const v of patients.filter(x=>(enumerationWork('scan'),!wounded(x)))){enumerationWork('scan');for(const st of cl(v)){enumerationWork('scan');make(info(v,st),()=>{cns();clear(v,st,h);heal(patients,Math.min(op[1].maxAmount,(q-1)*op[1].perConsumed));});}}
 if(ix===2)loop(nearby(allies,t),v=>make({v:v.id},()=>{cns();heal(ring(allies,v.position,2),n);}));
 if(ix===3&&q>=2){const budget=Math.min(op[1].maxAmount,(q-1)*op[1].perConsumed);for(const v of patients.filter(wounded)){enumerationWork('scan');for(const w of patients.filter(x=>(enumerationWork('scan'),wounded(x)&&x!==v))){enumerationWork('scan');for(let cut=1;cut<budget;cut++){enumerationWork('scan');make({v:v.id,w:w.id,cut},()=>{sub(t,q-1);h.heal(v,cut);h.heal(w,budget-cut);});}}}}
 if(ix===4)loop(patients.filter(v=>(enumerationWork('scan'),h.max(v)-v.health>=n)),v=>make({v:v.id},()=>{cns();heal(patients,n,v);foot('healArea',1,a.position,2);}));
 if(ix===5)loop(patients.filter(v=>(enumerationWork('scan'),h.max(v)-v.health<n)),v=>make({v:v.id},()=>{const spare=n-(h.max(v)-v.health);cns();heal(patients,n);rr('afterWound',spare,{target:v});}));
 break;}
 case 'oracle_doom':{if(!stack(t))break;const q=stack(t),n=op[1].amount,bonus=q*op[1].perConsumed,p={...t.position},take=()=>sub(t,q);
 if(ix===1&&t.shield>0)make({},()=>{take();t.shield--;pkt(t,n+bonus-1);});
 if(ix===2&&crew(t)&&room(s,p))make({},()=>{take();pkt(t,n+bonus-op[1].perConsumed);need(!alive(t),'reduced packet must actually KO the host');entry('dose',1,p);});
 if(ix===3&&crew(t)&&cap(a)>0)make({},()=>{need(h.lethal(a,t,n+bonus),'ordinary strike must be lethal');take();pkt(t,n+bonus,true,{spareId:t.id});h.shield(a,1);});
 if(ix===4&&crew(t))make({},()=>{take();pkt(t,n);if(alive(t))rr('foretold',bonus,{target:t,hex:p});});
 if(ix===5)loop(nearby(allies,t).filter(v=>(enumerationWork('scan'),h.los(v.position,t.position)&&dst(a.position,t.position)<=e.range)),v=>make({v:v.id},()=>{take();pkt(t,n+bonus);}));
 break;}
 case 'wisp_veil':{const n=op[0].amount;
 if(ix===1)for(const st of cl(t)){enumerationWork('scan');for(const v of nearby(allies,t).filter(u=>(enumerationWork('scan'),cap(u)))){enumerationWork('scan');make(info(v,st),()=>{clear(t,st,h);h.shield(v,n);});}}
 if(ix===2&&crew(t))make({},()=>{h.shield(t,n);rr('ward',1,{target:t});});
 if((ix===3||ix===5)&&crew(t)&&room(s,t.position))make({},()=>{h.shield(t,n);entry('fieldCleanse',1,t.position,{friendly:true,wounded:ix===5});});
 if(ix===4&&crew(t))loop(nearby(allies,t).filter(u=>(enumerationWork('scan'),cap(u))),v=>make({v:v.id},()=>rr('ward',n,{target:t,heir:v.id})));
 break;}
 case 'brood_chorus':{const n=op[0].amount,sp=op[1].amount,p={...t.position};
 if(ix===1&&stack(t)&&t.shield)make({},()=>{pkt(t,n);need(alive(t)&&t.shield>0,'surviving shield');t.shield--;});
 if(ix===2&&crew(t)&&stack(t)===3)loop(nearby(allies,t).filter(wounded),v=>make({v:v.id},()=>{pkt(t,n);need(alive(t));sub(t,1);h.heal(v,1);}));
 if(ix===3&&crew(t))loop(adj(p).filter(free),hex=>make({hex},()=>{h.spore(t,sp);entry('fieldHit',n,hex,{target:t});}));
 if(ix===4)for(const hex of adj(p).filter(free)){enumerationWork('scan');for(const hold of ['hit','spore']){enumerationWork('scan');make({hex,hold},()=>{if(hold==='hit')h.spore(t,sp);else pkt(t,n);entry(hold==='hit'?'fieldHit':'dose',hold==='hit'?n:sp,hex);});}}
 if(ix===5&&crew(t)&&below(t))loop(nearby(allies,t).filter(v=>(enumerationWork('scan'),stack(v))),v=>make({v:v.id},()=>{pkt(t,n);transfer(v,t);}));
 break;}
 case 'thorn_barb':{const n=op[0].amount,bonus=op[0].ifSpored;
 if(ix===0&&crew(t)&&stack(t))make({},()=>{pkt(t,n);if(alive(t))h.root(t);});
 if(ix===1&&stack(t)&&t.shield)make({},()=>{t.shield=Math.max(0,t.shield-bonus);pkt(t,n);});
 if(ix===2&&crew(t)&&t.root)make({},()=>{const b=n+(stack(t)?bonus:0);need(h.lethal(a,t,b),'lethal on a rooted crew');pkt(t,b,true,{spareId:t.id});h.mark(t,a.team);});
 if(ix===3&&stack(t))loop(adj(t.position).filter(free),hex=>make({hex},()=>{pkt(t,n);entry('fieldHit',bonus,hex);}));
 if(ix===4&&stack(t))loop(nearby(foes,t),v=>make({v:v.id},()=>{sub(t,1);pkt(t,n);if(alive(a))pkt(v,bonus,false);}));
 if(ix===5&&stack(t))loop(nearby(living,a).filter(b=>(enumerationWork('scan'),h.los(b.position,t.position)&&dst(a.position,t.position)<=e.range)),b=>make({b:b.id},()=>pkt(t,n+bonus-1)));
 break;}

 case 'maw_tug':{if(!crew(t))break;const n=op[0].amount,sp=op[1].amount,p={...t.position},len=dst(a.position,p),dx=(p.q-a.position.q)/len,dy=(p.r-a.position.r)/len;if(!dirs.some(([x,y])=>(enumerationWork('scan'),x===dx&&y===dy)))break;
 let reach=0;for(let i=1;i<=n;i++){enumerationWork('scan');const end={q:p.q-i*dx,r:p.r-i*dy};if(!h.free(end)||!h.home(t,end))break;reach++;}
 if(ix===0)for(let steps=1;steps<=reach;steps++){enumerationWork('scan');make({steps},()=>{h.force(a,t,steps,true);if(alive(t))h.spore(t,sp);});}
 if(ix===1&&reach)for(const b of living){enumerationWork('scan');for(const hex of adj(b.position).filter(v=>(enumerationWork('scan'),hexok(v)&&free(v)))){enumerationWork('scan');make({b:b.id,hex},()=>{need(h.force(a,t,n,true)>0);need(free(hex));entry('dose',sp,hex);});}}
 if(ix===2&&reach)for(let i=0;i<reach;i++){enumerationWork('scan');const hex={q:p.q-i*dx,r:p.r-i*dy};if(room(s,hex))make({hex},()=>{const moved=h.force(a,t,n,true);need(moved>i&&free(hex));entry('dose',sp,hex);});}
 if(ix===3&&reach>0){const end={q:p.q-(reach-1)*dx,r:p.r-(reach-1)*dy};loop(allies.filter(v=>(enumerationWork('scan'),wounded(v)&&cap(v)&&dst(v.position,end)===1)),v=>make({v:v.id},()=>{if(reach>1)need(h.force(a,t,reach-1,true)===reach-1);h.shield(v,1);}));}
 if(ix===4&&t.team===a.team&&t!==a&&reach)make({},()=>need(h.force(a,t,n,true)>0));
 if(ix===5&&reach)make({},()=>rr('laterPull',n,{target:t,hex:p,axis:[dx,dy]}));
 break;}
 case 'prism_shell':{if(!alive(t))break;const n=op[0].amount;
 if(ix===0)loop(nearby(allies,t).filter(x=>(enumerationWork('scan'),cap(x)>0)),v=>make({v:v.id},()=>h.shield(v,n)));
 if(ix===1&&t.mark)make({},()=>{clear(t,'mark',h);h.shield(t,n-1);});
 if(ix===2||ix===4)make({},()=>rr(ix===2?'guardNear':'glass',ix===2?n:1,{hex:t.position}));
 if(ix===3)for(const v of nearby(allies,t).filter(x=>(enumerationWork('scan'),stack(x)))){enumerationWork('scan');for(const w of nearby(enemy,t).filter(below)){enumerationWork('scan');make({v:v.id,w:w.id},()=>transfer(v,w));}}
 if(ix===5&&a.shield)loop(nearby(allies,t).filter(x=>(enumerationWork('scan'),wounded(x)&&cap(x)>0)),v=>make({v:v.id},()=>{a.shield--;h.shield(v,n);}));
 break;}
 case 'molt_adapt':{const n=op[0].amount;
 if(ix===0&&stack(a)>0)make({},()=>{sub(a,1);h.shield(a,n-1);});
 if(ix===1&&a.root)make({},()=>clear(a,'root',h));
 if((ix===2||ix===4)&&room(s,a.position))make({},()=>entry(ix===2?'fieldShield':'fieldCleanOrMark',n,a.position,ix===2?{friendly:true}:{any:true}));
 if(ix===3&&n>=2)make({},()=>{h.shield(a,n-2);rr('guardSelf',2,{target:a});});
 if(ix===5)loop(nearby(allies,a),v=>make({v:v.id},()=>{h.shield(a,n-1);rr('guardSelf',1,{target:v});}));
 break;}
 case 'nexus_awakening':{const n=op[0].amount,sp=op[1].amount,group=ring(allies,a.position,op[0].radius),prop=(skip)=>hosts.filter(u=>(enumerationWork('scan'),u!==skip)).forEach(u=>(enumerationWork('scan'),h.spore(u,sp)));
 if(ix===1)for(const v of allies.filter(v=>(enumerationWork('scan'),hosts.some(t=>(enumerationWork('scan'),near(t,v)))))){enumerationWork('scan');for(const st of cl(v)){enumerationWork('scan');make(info(v,st),()=>{clear(v,st,h);power(group);});}}
 if(ix===2)for(const v of fresh){enumerationWork('scan');for(const w of nearby(allies,v).filter(u=>(enumerationWork('scan'),wounded(u)&&stack(u)))){enumerationWork('scan');make({v:v.id,w:w.id},()=>{prop(v);sub(w,1);power(group);});}}
 if(ix===3)for(const v of group.filter(x=>(enumerationWork('scan'),x.mark))){enumerationWork('scan');for(const w of group.filter(x=>(enumerationWork('scan'),x!==v))){enumerationWork('scan');make({v:v.id,w:w.id},()=>{clear(v,'mark',h);power([w]);prop();});}}
 if(ix===4)for(const v of group){enumerationWork('scan');for(const w of nearby(allies,v).filter(x=>(enumerationWork('scan'),!group.includes(x)&&!(x.power>=n)))){enumerationWork('scan');make({v:v.id,w:w.id},()=>{power(group);w.power=v.power;v.power=0;prop();});}}
 if(ix===5)for(const v of group){enumerationWork('scan');for(const w of nearby(enemy,v).filter(x=>(enumerationWork('scan'),x.shield))){enumerationWork('scan');make({v:v.id,w:w.id},()=>{power(group);need(v.power>0);v.power=0;w.shield--;prop();});}}
 break;}
 case 'eclipse_dark':{if(!(ix===3?hex&&Number.isSafeInteger(hex.q)&&Number.isSafeInteger(hex.r)&&dst(hex,a.position)<=e.range:hexok(hex)))break;const sp=op[0].amount,n=op[1].amount;
 if(ix===0&&eq(hex,a.position)&&room(s,hex))make({},()=>{entry('dose',sp,hex,{life:2});h.shield(a,n);});
 if(ix===1)loop(allies.filter(v=>(enumerationWork('scan'),v!==a&&eq(hex,v.position)&&cap(v))),v=>make({},()=>h.shield(v,n)));
 if(!free(hex))break;
 if(ix===2)make({},()=>entry('fieldShield',n,hex,{friendly:true,life:2}));
 if(ix===3)loop(hosts.filter(v=>(enumerationWork('scan'),crew(v)&&dst(a.position,v.position)<=e.range&&h.los(a.position,v.position)&&dst(v.position,hex)===1&&h.los(v.position,hex))),v=>make({v:v.id},()=>entry('dose',sp,hex,{life:2})));
 if(ix===4)make({},()=>entry('dose',sp,hex,{life:2,expiryShield:n}));
 if(ix===5)make({},()=>{entry('nightThorn',sp,hex,{life:2});h.shield(a,n);});
 break;}
 }
 }return rows;}
export function altAim(s,cmd,t,a,r,h){const id=cmd.bloomSpell?.id;if(!id||!t?.position||dst(a.position,t.position)>r)return false;
 if(id==='sig_oracle_doom.3.b'){const v=s.units[cmd.bloomSpell.v];return crew(v)&&v.team===a.team&&near(v,t)&&h.los(v.position,t.position);}
 if(id==='sig_thorn_barb.3.b'){const b=h.unit(cmd.bloomSpell.b);return h.living(a.team).includes(b)&&near(a,b)&&h.los(b.position,t.position);}
 return false;}
export function paidMove(s,u,from,h){if(!crew(u)||eq(from,u.position))return;
 for(const e of [...held(s)])if(e.kind==='delayedFold'&&person(s,e,u)){const a=s.units[e.source];remove(s,e);if(active(s,e)&&crew(a)&&h.mobile(a)&&h.mobile(u)&&!h.carrier(a)&&!h.carrier(u)&&dst(a.position,u.position)<=e.range&&h.los(a.position,u.position))h.swap(a,u);}
 for(const e of [...held(s)])if(e.kind==='laterPull'&&person(s,e,u)&&active(s,e)){
 const [dx,dy]=e.axis,dq=u.position.q-from.q,dr=u.position.r-from.r;if(dq*dy!==dr*dx)continue;remove(s,e);const a=s.units[e.source];if(!h.los(a.position,u.position))continue;const l=dst(a.position,u.position);if(l>0&&(u.position.q-a.position.q)*dy===(u.position.r-a.position.r)*dx)h.force(a,u,e.n,true);
}}
export function structureDose(s,b,u,n,h){const e=held(s).find(v=>v.kind==='structureDose'&&v.center===b.id);if(e&&crew(u)&&u.team!==b.team&&stack(u)+n<3){remove(s,e);return n+e.n;}return n;}


export function afterStart(s,t){if(s.bloomEscrows)s.bloomEscrows=s.bloomEscrows.filter(e=>!(e.kind==='structureDose'&&e.team===t&&e.expires<=s.players[t].turnsStarted));}

export function expiringZones(s,t,h){for(const e of [...held(s)])if(e.team===t&&e.atOwnerEnd&&e.expires<=s.players[t].turnsStarted){remove(s,e);expireField(s,e,h);}if(s.bloomEscrows)s.bloomEscrows=s.bloomEscrows.filter(e=>e.team!==t||!['sightAnchor','delayedFold','shieldBesideHost'].includes(e.kind));for(const z of s.zones||[])if(z.team===t&&z.expiresAfterOwnerTurn<=s.players[t].turnsStarted&&z.kind==='spore'){const a=s.units[z.sourceId];if(crew(a)&&a.characterId==='brood')trace(s,a,'expiredPool',{hex:{...z.position}});}}
export function mendFromAnchor(s,u,n,h){const e=held(s).find(x=>x.kind==='menderAnchor'&&person(s,x,u)&&x.expires<=s.players[u.team].turnsStarted);if(!e)return false;remove(s,e);const v=ordered(Object.values(s.units)).filter(v=>crew(v)&&v.team===u.team&&v!==u&&dst(e.hex,v.position)===1&&v.health<h.max(v)).sort((x,y)=>(h.max(y)-y.health)-(h.max(x)-x.health))[0];if(!v)return false;const hp=v.health;h.heal(v,n);if(v.health>hp)trace(s,u,'mender',{target:v.id});return v.health>hp;}
export function watchAim(s,c,t,a,r,h){if(c.bloomWatch!==true||!crew(a)||!t?.position||t.team===a.team||h.los(a.position,t.position))return false;const one=held(s).find(e=>e.kind==='sightAnchor'&&e.team===a.team&&crew(s.units[e.target])&&dst(a.position,t.position)<=r&&dst(s.units[e.target].position,t.position)<=r&&h.los(s.units[e.target].position,t.position));if(one){remove(s,one);return true;}return held(s).some(e=>{const v=s.units[e.anchor];return e.kind==='watchDose'&&e.team===a.team&&crew(v)&&hitKey(v)===e.anchorLife&&near(v,{position:e.hex})&&dst(a.position,t.position)<=r&&dst(v.position,t.position)<=r&&h.los(v.position,t.position);});}

// A delayed root turns a single legal voluntary movement command into a paid non-move.
// Check destination BEFORE spending: tether does not block forced movement.
export function voluntary(s,u,dest,h){if(!held(s).length||!dest)return false;const link=held(s).find(e=>['tether','escapeTether'].includes(e.kind)&&person(s,e,u)&&e.target===u.id);need(!link||dst(dest,link.hex)<=1,'tether end must remain adjacent');const trap=held(s).find(e=>e.kind==='delayedRoot'&&person(s,e,u)&&e.target===u.id);if(!trap)return false;remove(s,trap);h.root(u);if(!u.root)return false;h.event('bloomDelayedRoot',{unitId:u.id});return true;}

export function recordMove(s,u,from){if(!crew(u)||eq(from,u.position))return;const shell=u.bloomSpellTrace?.armor;if(u.characterId==='molt'&&shell?.turn>=s.globalTurn-1)trace(s,u,'shell',{hex:{...from}});for(const a of Object.values(s.units)){const m=a.bloomSpellTrace;if(a.characterId!=='vesper'||!crew(a)||m?.infected?.target!==u.id||m.infected.turn<s.globalTurn-2)continue;if(m.trailCandidate&&eq(m.trailCandidate.hex,from)){trace(s,a,'trail',{hex:{...from}});delete m.trailCandidate;}else if(!m.trail&&!m.trailCandidate&&dst(from,u.position)===1)trace(s,a,'trailCandidate',{hex:{...u.position}});}}

export function incoming(s,src,u,n,h){if(n<=0||!crew(u)||!crew(src)||src.team===u.team||!near(src,u)||!stack(src)||!src.shield)return;const e=held(s).find(e=>e.kind==='nutrient'&&person(s,e,u)&&e.target===u.id);if(e){remove(s,e);src.shield--;h.event('bloomNutrient',{unitId:src.id,amount:1});}}

export function extraHex(s,a,ci,hex,e,h){return ci?.training?.evolutions?.includes('sig_brood_pool.2.b')&&dst(a.position,hex)<=e.range+1&&h.los(a.position,hex);}
