import {enumerationWork} from '../search-enumeration.js';
// Circuit crew evolutions. Match data is plain JSON; only a pending command frame is transient.
const frames=new WeakMap(), CP=p=>({q:p.q,r:p.r}),D=(a,b)=>a&&b?Math.max(Math.abs(a.q-b.q),Math.abs(a.r-b.r),Math.abs(a.q+a.r-b.q-b.r)):Infinity;
const crew=u=>!!u?.position&&u.health>0&&!u.isGeneral&&!u.isBuilding, ally=(a,b)=>crew(b)&&a!==b&&a.team===b.team,near=(a,b)=>D(a?.position,b?.position)===1,foe=(a,b)=>crew(b)&&a.team!==b.team;
const order=(x,y)=>x.id<y.id?-1:x.id>y.id?1:0,ls=s=>Object.values(s.units).filter(crew).sort(order), adj=(s,u)=>ls(s).filter(v=>ally(u,v)&&near(u,v)),uid=(s,id)=>s.units[id]||s.buildings?.[id];
const room=u=>u?.position&&!u.isBuilding?Math.max(0,(u.isGeneral?2:3)-u.shield-Number(!!u.pressureDressing)):0;
const req=(x,m)=>{if(!x)throw new Error('Circuit: '+m)},tr=(u,id)=>u?.characterId===id.split('.')[0]&&!!u.training?.hooks?.['circuitCrew.'+id],has=(u,...ids)=>ids.some(x=>tr(u,x));
const get=(s,u,k)=>u?.cx?.[k]?.until>=s.globalTurn?u.cx[k]:null,put=(s,u,k,d={},ttl=0)=>((u.cx??={})[k]={...d,until:s.globalTurn+ttl}),del=(u,k)=>{if(u?.cx)delete u.cx[k];};
const spent=(s,u,id)=>!!s.circuitSpent?.[u.id+':'+id],burn=(s,u,id)=>(s.circuitSpent??={})[u.id+':'+id]=true,remember=(s,u,k,v,ttl)=>put(s,u,k,{ref:v.id,hex:CP(v.position)},ttl);
const now=(s,u)=>{const f=frames.get(s);return f?.owner===u&&!f.used?f.p:null},opt=(s,u)=>now(s,u)||get(s,u,'intent')?.p,done=(s,u,p)=>{const f=frames.get(s);if(now(s,u)===p)f.used=true;else if(get(s,u,'intent')?.p===p)del(u,'intent');f?.o.log('circuitEvolution',{choice:p.id,unitId:u.id});};
const target=(s,p)=>uid(s,p?.targetId),hel=(s,p)=>uid(s,p?.helperId),eligible=(s,u,p)=>p&&!spent(s,u,p.id)&&tr(u,p.id),frame=s=>frames.get(s),card=s=>s.cardInstances[frame(s)?.c?.cardId]?.definitionId;
const active=(s,u)=>s.activeTeam===u.team, ttlNext=(s,u)=>active(s,u)?2:1;
const standing=new Set(('loom.2.b spark.2.b spark.3.b fuse.2.a fuse.3.b glint.2.a glint.2.b hook.1.b hook.2.a hook.3.b volt.1.a volt.2.a volt.2.b volt.3.b bastion.1.a bastion.1.b bastion.2.a bastion.2.b bastion.3.b sentinel.1.a sentinel.1.b sentinel.2.a sentinel.2.b sentinel.3.a sentinel.3.b').split(' '));
function validate(s,u,p){req(crew(u)&&active(s,u)&&typeof p?.id==='string'&&Object.hasOwn(circuitBindings,p.id)&&eligible(s,u,p),'unknown, spent or unequipped choice');req(Object.getPrototypeOf(p)===Object.prototype&&Object.keys(p).every(k=>['id','ownerId','targetId','helperId','hex'].includes(k)),'invalid payload');
 for(const k of ['targetId','helperId'])if(k in p)req(typeof p[k]==='string'&&uid(s,p[k])?.position,'invalid recipient');if(p.hex)req(Number.isInteger(p.hex.q)&&Number.isInteger(p.hex.r)&&Object.keys(p.hex).length===2,'invalid hex');}
export function begin(s,c,o){const p=c.circuit||c.circuitOrder;if(!s.collectionRules){req(!p,'progression unavailable');return;}
 const a=uid(s,c.actorId),u=p&&uid(s,p.ownerId||c.actorId);if(p){req(!(c.circuit&&c.circuitOrder)&&!c.rime&&!c.rimeOrder&&!c.crewEvolution&&!c.passiveOrder&&!c.rubbleAdvance&&!c.evolutionOps?.length&&!c.formation&&!c.swapOrder&&!c.sightOrder,'conflicting allocations');validate(s,u,p);req(!o.frozen(u),'frozen owner');}
 if(c.circuitOrder){req(c.type==='end'&&standing.has(p.id),'not a standing response');put(s,u,'intent',{p:structuredClone(p)},2);}
 if(c.circuit){const kind=s.cardInstances[c.cardId]?.definitionId,isBuild=kind?.startsWith('build_')||kind==='sig_architect_siege',r=direct[p.id]?.split(':')[0];
  req(['basic','play','structure','travel','general'].includes(c.type),'needs a paid command');req(u===a||shared.has(p.id)||p.id==='fuse.3.b'&&c.type==='play'&&kind==='sig_scatterburst','wrong paid actor');
  req(r===c.type||r===c.action||r===kind||r==='build'&&isBuild||p.id==='fuse.3.b'&&kind==='sig_scatterburst','wrong paid command');}
 if(c.circuitOrder){const v=target(s,p),arg=stArgs[p.id];if(arg==='t'){
 req(v?.team===u.team&&v!==u,'choose a friendly recipient');if(['sentinel.2.a','sentinel.3.b'].includes(p.id))req(v.isBuilding&&cnode(u,v,o)&&(p.id!=='sentinel.2.a'||v.kind==='generator'),'need connected structure');
 else req(ally(u,v)&&(['volt.3.b','sentinel.1.b','sentinel.3.a'].includes(p.id)?cnode(u,v,o):near(u,v)),'need compatible friendly crew');}
 if(arg==='x')req(p.hex&&D(p.hex,u.position)===1&&o.free(p.hex),'need adjacent empty fuse site');}
 frames.set(s,{c,owner:c.circuit?u:null,p:c.circuit,used:false,o});if(c.type==='end')detonate(s,s.activeTeam,o);}
export function finish(s){const f=frame(s);if(!f)return;req(!f.p||f.used,'no qualifying effect');for(const u of Object.values(s.units))if(u.cx){for(const[k,v]of Object.entries(u.cx))if(v.until<s.globalTurn)del(u,k);if(!Object.keys(u.cx).length)delete u.cx;}
 frames.delete(s);}
export function lose(s,u){delete u.cx;for(const a of Object.values(s.units))if(a.cx)for(const[k,v]of Object.entries(a.cx))if(v.ref===u.id||v.p?.targetId===u.id||v.p?.helperId===u.id)del(a,k);}
const wound=(u,o)=>crew(u)&&u.health<o.max(u),cnode=(u,v,o)=>v?.position&&v.team===u.team&&o.circuit(u).includes(v),lowest=xs=>xs.sort((a,b)=>a.shield-b.shield||order(a,b))[0];
export function canOverflow(s,u){const id=opt(s,u)?.id;return ['coil.2.b','loom.2.a'].includes(id);}
export function overflow(s,u,n,o){const p=opt(s,u);if(n<=0||room(u)||!p||u.shieldSharedTurn===s.globalTurn)return false;const v=target(s,p);
 if(p.id==='coil.2.b'&&u.shield>0&&ally(u,v)&&near(u,v)&&room(v)){u.shield--;o.shield(v,1);}
 else if(p.id==='loom.2.a'){const r=lowest(adj(s,u).filter(room));if(!r)return false;o.shield(r,o.shared(u));remember(s,u,'recipient',r,0);}
 else return false;u.shieldSharedTurn=s.globalTurn;done(s,u,p);return true;}
export function share(s,u,v,n,o){const p=opt(s,u),id=p?.id,b=target(s,p),h=hel(s,p);let r=v;
 const rememberShare=()=>{if(r&&has(u,'relay.3.a','relay.2.a','relay.1.a','loom.3.a'))remember(s,u,'recipient',r);};
 if(id==='coil.2.a'&&u.shield&&r&&ally(u,b)&&b!==r&&near(r,b)&&room(b)){u.shield--;o.shield(b,1);o.shield(r,n);}
 else if(id==='coil.3.a'&&card(s)==='sig_brace'&&foe(u,h)&&near(u,h)&&ally(u,b)&&near(b,h)&&!near(b,u)&&room(b)){frame(s).spared=h.id;o.shield(b,n);}
 else if(id==='coil.3.b'&&get(s,u,'broken')&&ally(u,b)&&near(u,b)&&room(b)&&frame(s)?.c.type==='play'){del(u,'broken');u.shield--;o.shield(b,1);if(r)o.shield(r,n);}
 else if((id==='loom.1.a'||id==='relay.1.a')&&ally(u,b)&&near(u,b)&&v&&v!==b&&room(b)&&b.shield===v.shield){r=b;o.shield(r,n);rememberShare();}
 else if(id==='loom.1.b'&&ally(u,b)&&wound(b,o)&&b.spores>0&&v&&D(u.position,b.position)===Math.min(...ls(s).filter(t=>ally(u,t)&&wound(t,o)).map(t=>D(u.position,t.position)))){b.spores--;if(n>1)o.shield(v,n-1);}
 else if(id==='relay.1.b'&&ally(u,b)&&near(u,b)&&room(b)&&b.basicMoveTurn===s.globalTurn&&b!==v){r=b;o.shield(r,n);rememberShare();}
 else if(id==='relay.2.a'&&r&&b?.isBuilding&&b.team===u.team&&near(r,b)&&o.active(b)&&o.powered(b)){o.shield(r,n);put(s,r,'signalOrigin',{ref:b.id});rememberShare();}
 else if(id==='relay.3.b'&&r&&r.power>0&&ally(r,b)&&near(r,b)&&!b.power&&!spent(s,u,id)){o.shield(r,n);b.power=r.power;r.power=0;burn(s,u,id);}
 else{rememberShare();return false;}done(s,u,p);return true;}
export const spare=(s,id)=>frame(s)?.spared===id;
export function onBroken(s,u,o){if(has(u,'coil.3.b'))put(s,u,'broken',{},ttlNext(s,u));for(const a of ls(s))if(ally(a,u)&&near(a,u)&&tr(a,'loom.3.b')&&!spent(s,a,'loom.thread')){burn(s,a,'loom.thread');put(s,a,'thread',{hex:CP(u.position)},ttlNext(s,a));}}
export function turnShield(s,u,n,o){const p=opt(s,u),id=p?.id,v=target(s,p);
 const surge=get(s,u,'surge');if(surge){del(u,'surge');const h=uid(s,surge.ref);if(ally(u,h)&&near(u,h)&&room(h)){o.shield(h,n);return true;}}
 if(!eligible(s,u,p))return false;
 if(id==='volt.1.a'&&!room(u)){const h=lowest(adj(s,u).filter(room));if(!h)return false;o.shield(h,1);}
 else if(id==='volt.2.a'&&!get(s,u,'cell')&&room(u))put(s,u,'cell',{n});
 else if(id==='volt.2.b'&&room(u))put(s,u,'reserveHit',{n});
 else if(id==='volt.3.b'&&ally(u,v)&&cnode(u,v,o)&&v.shield!==u.shield&&v.shield<=room(u)+u.shield&&u.shield<=room(v)+v.shield){[u.shield,v.shield]=[v.shield,u.shield];burn(s,u,id);}
 else if(['sentinel.1.b','sentinel.3.a'].includes(id)&&ally(u,v)&&cnode(u,v,o)&&room(v)&&(id.endsWith('3.a')||wound(v,o))){o.shield(v,n);}
 else if(id==='sentinel.2.a'&&v?.isBuilding&&v.kind==='generator'&&cnode(u,v,o)&&!get(s,u,'buildingGuard'))put(s,u,'buildingGuard',{ref:v.id,n},1);
 else if(id==='sentinel.3.b'&&u.shield>0&&v?.isBuilding&&cnode(u,v,o)&&!get(s,u,'buildingGuard')){put(s,u,'buildingGuard',{ref:v.id,n:u.shield},1);u.shield=0;burn(s,u,id);o.shield(u,n);}
 else return false;done(s,u,p);return true;}
export function intercept(s,src,t,n,pierce,o){if(!n)return n;
 const reserve=get(s,t,'reserveHit');if(reserve&&src.team!==t.team){del(t,'reserveHit');o.shield(t,reserve.n);}
 for(const a of ls(s)){if(a.team!==t.team||o.frozen(a)||src.team===t.team)continue;const p=opt(s,a),id=p?.id,v=target(s,p),g=get(s,a,'buildingGuard');
 if(g&&g.ref===t.id&&cnode(a,t,o)){del(a,'buildingGuard');n=Math.max(0,n-g.n);}
 if(!eligible(s,a,p)||n<=0)continue;
 const losses=Math.max(0,n-Math.min(Math.max(0,n-pierce),t.shield+Number(!!t.pressureDressing))),lethal=losses>=t.health;
 if(id==='loom.2.b'&&ally(a,t)&&near(a,t)&&(!v||v===t)&&a.shield>0&&lethal){a.shield--;burn(s,a,id);done(s,a,p);return n-(losses-t.health+1);}
 if(id==='spark.3.b'&&ally(a,t)&&near(a,t)&&(!v||v===t)&&get(s,a,'storedSpark')){del(a,'storedSpark');burn(s,a,id);done(s,a,p);return 0;}
 if(id==='sentinel.1.a'&&t.isBuilding&&near(a,t)&&cnode(a,t,o)&&a.shield&&lethal&&!get(s,a,'powerWatch')){a.shield--;put(s,a,'powerWatch',{},active(s,a)?1:0);done(s,a,p);return Math.max(0,n-1);}
 if(id==='bastion.2.b'&&a!==t&&t.isBuilding&&near(a,t)&&a.armorUsedTurn!==s.globalTurn){a.armorUsedTurn=s.globalTurn;done(s,a,p);return Math.max(0,n-o.armor(a));}
 if(id==='bastion.3.b'&&a===t&&a.shield>0&&lethal){const kept=t.health-1;t.shield=0;burn(s,a,id);o.root(a);done(s,a,p);return Math.max(0,kept);}
 }return n;}
export function beforeShieldSpell(s,a,u,op,n,o){const p=now(s,a),v=target(s,p),id=p?.id;
 if(id==='volt.3.a'&&card(s)==='sig_volt_capacitor'&&op==='shield'&&room(u)===0&&ally(a,v)&&v!==u&&room(v)&&cnode(a,v,o)){o.shield(v,1);done(s,a,p);return true;}
 if(id==='bastion.3.a'&&card(s)==='sig_bastion_battery'&&op==='heal'&&get(s,a,'anchor')&&v?.team===a.team&&v.isBuilding&&near(a,v)&&v.health<o.max(v)){v.health=Math.min(o.max(v),v.health+n);done(s,a,p);return true;}return false;}
export function afterAnyPaid(s,actor,o){if(!actor?.position)return;const cell=get(s,actor,'cell');if(cell&&room(actor)&&frame(s)?.c.type!=='end'){del(actor,'cell');o.shield(actor,cell.n);}}


export function counterOrigin(s,a,src,shieldLoss,o){if(!crew(a)||!src?.position)return false;const p=opt(s,a),id=p?.id,h=target(s,p);if(!eligible(s,a,p))return false;
 const base=D(a.position,src.position)<=2&&o.los(a.position,src.position);
 if(id==='glint.2.a'&&shieldLoss&&ally(a,h)&&near(a,h)&&D(h.position,src.position)<=2&&o.los(h.position,src.position)&&!base){done(s,a,p);return true;}
 const k=get(s,a,'departure');if(id==='glint.2.b'&&k&&!base&&D(k.hex,src.position)<=2&&o.los(k.hex,src.position)){del(a,'departure');done(s,a,p);return true;}return false;}
export function counter(s,a,src,n,o){const p=opt(s,a),id=p?.id;
 if(id==='spark.2.b'&&foe(a,src)&&!get(s,a,'storedSpark')&&!get(s,a,'firstSpark')){put(s,a,'storedSpark',{n},ttlNext(s,a));put(s,a,'firstSpark',{},0);done(s,a,p);return true;}
 if(id==='fuse.2.a'&&src.shield>0&&p.hex&&D(a.position,p.hex)===1&&o.free(p.hex)){put(s,a,'fuse',{hex:CP(p.hex)},ttlNext(s,a));done(s,a,p);return true;}
 if((id==='hook.1.b'||id==='hook.2.a')&&foe(a,src)){put(s,a,id==='hook.1.b'?'braceOne':'braceSource',{ref:src.id},ttlNext(s,a));done(s,a,p);return true;}
 // A higher branch earns a constrained ticket from a real counter, not a gratuitous counter. First usable opportunity only.
 if(id==='spark.3.b'&&a.characterId==='spark'&&has(a,'spark.3.b')&&!tr(a,'spark.2.b')&&!spent(s,a,'spark.bootstrap')){put(s,a,'storedSpark',{n},ttlNext(s,a));burn(s,a,'spark.bootstrap');return true;}
 const pre=src.shield;o.counter(a,src,n);if(!crew(a))return true;
 if(foe(a,src)){
 if(has(a,'spark.1.a','spark.3.a')&&!get(s,a,'firstSpark')){put(s,a,'attacker',{ref:src.id,hex:CP(src.position),origin:CP(a.position)},ttlNext(s,a));put(s,a,'firstSpark',{});}
 if(has(a,'glint.1.a','glint.3.a'))remember(s,a,'reflector',src,ttlNext(s,a));
 if(has(a,'hook.1.a','hook.3.a')&&!get(s,a,'tether'))remember(s,a,'tether',src,ttlNext(s,a));
 if(has(a,'fuse.2.b')&&pre>0&&!src.shield)put(s,a,'splashPoint',{hex:CP(src.position)},ttlNext(s,a));}
 if(has(a,'fuse.1.a','fuse.3.a')&&!get(s,a,'fuse'))put(s,a,'fuse',{hex:CP(a.position)},ttlNext(s,a));
 return true;}
export function ownsCounter(a){return a?.training?.evolutions?.some(x=>circuitBindings[x]&&['spark','fuse','hook','glint'].includes(a.characterId));}
export function damageBudget(s,a,t,n,primary,ctx,o){if(!primary||!n||t.team===a.team)return n;
 const spark=get(s,a,'storedSpark');if(ctx.basic&&spark){del(a,'storedSpark');n+=spark.n;}
 const p=now(s,a),v=target(s,p);if(p?.id==='glint.3.b'&&t.shield>0&&n>=2&&foe(a,v)&&v!==t&&near(t,v)&&o.los(t.position,v.position)){burn(s,a,p.id);done(s,a,p);o.split(a,v,1);return n-1;}return n;}

export function brace(s,a,src){const k=get(s,a,'braceOne'),h=get(s,a,'braceSource');if(get(s,a,'anchor'))return true;
 if(k||h?.ref===src?.id){del(a,k?'braceOne':'braceSource');return true;}if(get(s,a,'standFast')){del(a,'standFast');return true;}return false;}
export const movable=(s,a)=>!get(s,a,'anchor');
export function armor(s,u,orig,n,o){const p=opt(s,u),id=p?.id,v=target(s,p);if(!orig)return n;
 if(id==='bastion.1.a'){put(s,u,'anchor',{},active(s,u)?1:0);done(s,u,p);}
 else if(id==='bastion.1.b'){put(s,u,'standFast',{},active(s,u)?1:0);done(s,u,p);return 0;}
 else if(id==='bastion.2.a'&&orig>n&&ally(u,v)&&near(u,v)&&room(v)&&wound(v,o)){o.shield(v,1);done(s,u,p);return Math.max(0,n-1);}
 else if(tr(u,'bastion.3.a')&&!tr(u,'bastion.1.a')&&!spent(s,u,'bastion.bootstrap')){put(s,u,'anchor',{},ttlNext(s,u));burn(s,u,'bastion.bootstrap');}
 return n;}
export function alternateSight(s,a,t,def,range,o){const p=now(s,a),id=p?.id,v=target(s,p),base=D(a.position,t.position)<=range&&o.los(a.position,t.position);
 const pos=(pt)=>pt&&D(pt,t.position)<=range&&o.los(pt,t.position);
 if(!base&&def==='basic_jab'&&t.isBuilding&&id==='ram.2.b'&&v?.isBuilding&&v.kind==='pylon'&&near(a,v)&&a.team===v.team&&o.active(v)&&D(a.position,t.position)<=range+1&&D(v.position,t.position)<=range&&o.los(v.position,t.position)){done(s,a,p);return true;}
 if(!base&&id==='loom.3.b'&&['sig_link_line','cmd_cleanse'].includes(def)&&pos(get(s,a,'thread')?.hex)){del(a,'thread');done(s,a,p);return true;}
 if(!base&&id==='relay.3.a'&&def==='sig_relay_orders'){const r=uid(s,get(s,a,'recipient')?.ref);if(ally(a,r)&&pos(r.position)){del(a,'recipient');done(s,a,p);return true;}}
 if(!base&&id==='loom.3.a'&&def==='sig_link_line'){const rec=get(s,a,'recipient'),r=uid(s,rec?.ref),ts=frame(s).c.targetIds||[];if(ally(a,r)&&near(a,r)&&!room(r)&&ts[0]===r.id&&ts[1]===t.id&&pos(r.position)){del(a,'recipient');done(s,a,p);return true;}}
 if(!base&&def==='sig_tag'&&get(s,a,'attacker')?.ref===t.id&&D(a.position,t.position)<=range&&p){

 const contact=get(s,a,'attacker');if(id==='spark.1.a'&&contact.origin&&D(t.position,contact.hex)===0&&pos(contact.origin)||id==='spark.3.a'&&ally(a,v)&&near(v,a)&&pos(v.position)){del(a,'attacker');done(s,a,p);return true;}}
 if(!base&&def==='basic_jab'&&D(a.position,t.position)<=range){const k=get(s,a,'signalOrigin'),b=uid(s,k?.ref);if(b?.position&&o.active(b)&&o.powered(b)&&near(b,a)&&o.los(b.position,t.position)){del(a,'signalOrigin');return true;}}
 return false;}
export function splash(s,a,pos,normal,o){const p=now(s,a),id=p?.id;if(id==='fuse.2.b'){const k=get(s,a,'splashPoint');if(k&&!normal&&D(pos,k.hex)===0&&D(a.position,pos)<=3){del(a,'splashPoint');done(s,a,p);return true;}}
 if(id==='fuse.1.a'||id==='fuse.3.a'){const k=get(s,a,'fuse');const h=target(s,p);if(k&&D(k.hex,pos)===0&&D(pos,a.position)>0&&(id==='fuse.3.a'&&(!normal||D(pos,a.position)>3)&&ally(a,h)&&near(a,h)&&D(h.position,pos)<=3&&o.los(h.position,pos)||D(a.position,pos)<=3&&id==='fuse.1.a'&&o.los(a.position,pos)&&!get(s,a,'pendingBlast')&&!a.power)){if(id==='fuse.1.a'){frame(s).delayFuse=true;const st=s.cardInstances[frame(s).c.cardId]?.training?.stats||{};put(s,a,'pendingBlast',{hex:CP(pos),center:st['effect.centerDamage']??2,rim:st['effect.neighborDamage']??1});}del(a,'fuse');done(s,a,p);return true;}}return normal;}
function detonate(s,team,o){for(const a of ls(s).filter(x=>x.team===team)){
 const k=get(s,a,'pendingBlast');if(!k)continue;del(a,'pendingBlast');const victims=[...Object.values(s.units),...Object.values(s.buildings||{})].filter(v=>v.position&&v.health>0&&D(v.position,k.hex)<=1).sort((x,y)=>D(x.position,k.hex)-D(y.position,k.hex)||order(x,y));o.log('circuitFuseBlast',{unitId:a.id,position:k.hex});
 for(const t of victims)if(t.position&&t.health>0){const n=absorbSplash(s,a,t,D(t.position,k.hex)===0?k.center:k.rim,o);if(n)o.hit(a,t,n,{origin:k.hex});}
 }}
export function absorbSplash(s,a,t,n,o){if(frame(s)?.delayFuse){const k=get(s,a,'pendingBlast');if(k)k[D(k.hex,t.position)===0?'center':'rim']=n;return 0;}const p=opt(s,t);if(p?.id==='fuse.3.b'&&t.team===a.team&&room(t)&&!spent(s,t,p.id)&&n>0){o.shield(t,1);burn(s,t,p.id);done(s,t,p);return n-1;}return n;}
export function bounce(s,a,t,pos,defaultTarget,o){const p=now(s,a),v=target(s,p);if(!p||!['glint.1.a','glint.3.a'].includes(p.id)||get(s,a,'reflector')?.ref!==t.id||!foe(a,v)||v.id===t.id)return defaultTarget;
 const h=hel(s,p);if(p.id==='glint.1.a'&&D(pos,v.position)===1&&o.los(pos,v.position)&&v!==defaultTarget||p.id==='glint.3.a'&&ally(a,h)&&D(pos,h.position)===1&&near(h,v)&&D(pos,v.position)===2&&o.los(pos,h.position)&&o.los(h.position,v.position)){del(a,'reflector');done(s,a,p);return v;}return defaultTarget;}
export function beforePull(s,a,t){const p=now(s,a);return ['hook.1.a','hook.3.a'].includes(p?.id)&&D(a.position,t.position)>=3&&get(s,a,'tether')?.ref===t.id?1:2;}
export function afterPull(s,a,t,moved,budget,o){const p=now(s,a),v=target(s,p);if(!p)return;if(p.id==='hook.2.b'&&moved&&ally(a,t)&&near(a,t)&&t.shield>0&&room(a)){t.shield--;o.shield(a,1);done(s,a,p);return;}
 if(budget===1&&moved===1&&get(s,a,'tether')?.ref===t.id){if(p.id==='hook.1.a'&&ally(a,v)&&near(a,v)&&wound(v,o)&&room(v))o.shield(v,1);else if(p.id==='hook.3.a'&&o.canStep(a,p.hex))o.walk(a,[p.hex],1);else return;del(a,'tether');done(s,a,p);}}
export function pushed(s,who,old,o){for(const a of ls(s)){const p=opt(s,a);if(p?.id==='hook.3.b'&&ally(a,who)&&D(a.position,old)===1&&!spent(s,a,p.id)){if(!o.canStep(a,old))continue;put(s,a,'lifeline',{hex:CP(old)},ttlNext(s,a));burn(s,a,p.id);done(s,a,p);}}}
export function preMove(s,a,path,cross,o){const p=now(s,a);if(has(a,'glint.2.b')&&path.length)put(s,a,'departure',{hex:CP(a.position)},ttlNext(s,a));if(!p)return;
 if((p.id==='zip.2.a'||p.id==='zip.3.a')&&cross&&frame(s).c.type==='play'&&(p.id==='zip.2.a'||card(s)==='sig_slipstream')){const t=target(s,p);if(ally(a,t)&&path.slice(0,-1).some(h=>D(h,t.position)===0)){remember(s,a,'baton',t,p.id==='zip.2.a'?ttlNext(s,a):0);done(s,a,p);}}
}
export function stepShield(s,a,start,path,steps,budget,n,o){const p=now(s,a),v=target(s,p),k=get(s,a,'baton'),b=uid(s,k?.ref);
 if(p?.id==='zip.1.a'&&ally(a,v)&&near(a,v)&&room(v)){o.shield(v,n);done(s,a,p);return true;}
 if(p?.id==='zip.3.b'&&ally(a,v)&&D(v.position,start)===1&&steps<budget&&o.canStep(v,p.hex)&&!o.carrier(a)&&!o.carrier(v)){burn(s,a,p.id);done(s,a,p);o.walk(v,[p.hex],1);}
 if(k&&ally(a,b)&&room(b)){del(a,'baton');o.shield(b,n);return true;}return false;}
export function postSwap(s,a,b,o){for(const [u,t] of [[a,b],[b,a]]){const p=now(s,u);if(p?.id==='zip.2.b'&&ally(u,t)&&u.shield>0&&room(t)){u.shield--;o.shield(t,1);done(s,u,p);}}}
export function runnerArrived(s,a,start,last,o){const p=frame(s)?.p,wx=frame(s)?.owner;

 for(const b of ls(s)){
 const k=get(s,b,'banner');if(k&&a.team===b.team&&D(a.position,k.hex)===0&&room(a)){del(b,'banner');o.shield(a,1);}
 const wire=get(s,b,'tether');if(frame(s)?.c.type==='basic'&&frame(s)?.c.action==='step'&&wire?.ref===a.id)del(b,'tether');}
}
export function followThrough(s,a,t,pos,o){if(a.characterId!=='rook'||t.position||t.isBuilding||t.isGeneral||!crew(a)||D(a.position,pos)!==1)return false;const p=now(s,a),id=p?.id,v=target(s,p),can=o.canStep(a,pos);if(!p){if(tr(a,'rook.3.a')&&!tr(a,'rook.1.a')&&can&&!spent(s,a,'rook.bootstrap')){put(s,a,'rally',{hex:CP(pos)});burn(s,a,'rook.bootstrap');return true;}return false;}
 if(id==='rook.2.a'&&o.rooted(a)&&o.free(pos))put(s,a,'banner',{hex:CP(pos)},1);
 else if(id==='rook.1.b'&&can)put(s,a,'banner',{hex:CP(pos)},1);
 else if(id==='rook.2.b'&&can)put(s,a,'delayed',{hex:CP(pos),seq:s.nextCommandSequence+1});
 else if(id==='rook.3.b'&&can&&ally(a,v)&&o.canStep(v,pos)){burn(s,a,id);o.walk(v,[pos],1);}
 else if(id!=='rook.1.a'||!can)return false;
 put(s,a,'rally',{hex:CP(pos)});done(s,a,p);return true;}
export function finishPaid(s,actor,o){afterAnyPaid(s,actor,o);if(!crew(actor))return;for(const a of ls(s)){const k=get(s,a,'delayed');if(k&&active(s,a)&&k.seq<=s.nextCommandSequence){del(a,'delayed');if(o.canStep(a,k.hex))o.walk(a,[k.hex],1);}}}
export function lunge(s,a,path,o){const p=now(s,a),k=get(s,a,'rally');if(p?.id==='rook.3.a'&&k&&path?.length===2&&!o.carrier(a)&&D(path[0],k.hex)===0&&o.canStep(a,k.hex)){del(a,'rally');done(s,a,p);return true;}return false;}


export function onDestroyed(s,b,why,o){for(const a of ls(s)){if(a.team===b.team&&why!=='dismantle'&&why!=='wither'){
 if(a.characterId==='sentinel'&&tr(a,'sentinel.2.b')&&cnode(a,b,o)){const p=opt(s,a),v=target(s,p);if(p?.id==='sentinel.2.b'&&ally(a,v)&&near(a,v)&&room(v)){remember(s,a,'surge',v,ttlNext(s,a));done(s,a,p);}}
 if(a.characterId==='architect'){if(near(a,b)&&has(a,'architect.1.a','architect.2.a','architect.3.a'))put(s,a,'plan',{hex:CP(b.position)},ttlNext(s,a));if(tr(a,'architect.3.b'))put(s,a,'emergency',{hex:CP(b.position),seq:s.nextCommandSequence+1},ttlNext(s,a));}
 }else if(a.characterId==='ram'&&a.team!==b.team&&frame(s)?.c.actorId===a.id&&frame(s).c.action==='jab'&&!frame(s).c.rubbleAdvance&&why==='enemy'&&has(a,'ram.3.a','ram.3.b'))put(s,a,'rubble',{hex:CP(b.position)},0);
 }}
export function buildRange(s,a,pos,e,base,o){const f=frame(s),u=f?.owner,p=f?.p;if(!p||!(p.id.startsWith('architect.')||p.id==='ram.3.b'))return base;
 const v=target(s,p),k=get(s,u,'plan'),rd=get(s,u,'rubble'),em=get(s,u,'emergency');let ok=false;
 if(a===u&&p.id==='architect.1.a')ok=k&&D(k.hex,pos)===0&&ally(a,v)&&near(a,v)&&D(a.position,pos)<=e.range&&!base&&o.los(v.position,pos);
 if(a===u&&p.id==='architect.2.a')ok=k&&D(a.position,k.hex)===1&&o.free(k.hex)&&D(k.hex,pos)<=e.range&&o.los(k.hex,pos)&&!base;
 if(a===u&&p.id==='architect.3.b')ok=em&&ally(a,v)&&near(a,v)&&D(v.position,pos)<=e.range&&o.los(v.position,pos)&&!base;
 if(p.id==='ram.3.b')ok=rd&&a.team===u.team&&o.free(rd.hex)&&D(rd.hex,pos)<=e.range&&o.los(rd.hex,pos)&&!base;
 if(ok){f.ext=true;return true;}return base;}
export const buildCost=(s,a,cost,full)=>now(s,a)?.id==='architect.2.b'?full:cost;
export function built(s,a,positions,e,o){const f=frame(s),u=f?.owner,p=f?.p;
 for(const x of ls(s).filter(v=>v.team===a.team)){if(!(x===u&&p?.id==='architect.3.b'))del(x,'emergency');if(!(x===u&&p?.id==='ram.3.b'))del(x,'rubble');}
 if(!p)return;const v=target(s,p),k=get(s,a,'plan'),b=Object.values(s.buildings||{}).find(b=>b.cardId===f.c.cardId);
 if(p.id==='architect.1.a'||p.id==='architect.2.a'||p.id==='architect.3.b'||p.id==='ram.3.b'){if(!f.ext)return;if(p.id==='architect.3.b'||p.id==='ram.3.b')burn(s,u,p.id);del(u,p.id==='ram.3.b'?'rubble':p.id==='architect.3.b'?'emergency':'plan');}
 else if(p.id==='architect.1.b'&&a===u&&!get(s,a,'toolkit')){const h=adj(s,a).filter(x=>wound(x,o)&&room(x)).sort((a,b)=>order(a,b))[0];if(!h)return;o.shield(h,1);put(s,a,'toolkit');}
 else if(p.id==='architect.2.b'&&a===u&&v?.isBuilding&&v.team===a.team&&near(a,v)&&v!==b&&v.health<o.max(v)){v.health++;}
 else if(p.id==='architect.3.a'&&a===u&&b?.kind==='cannon'&&k&&D(positions[0],k.hex)===0){put(s,b,'survey',{ref:a.id},8);del(a,'plan');}
 else return;done(s,u,p);}
export function survey(s,b,t,o){const k=get(s,b,'survey'),u=uid(s,k?.ref);if(!k||!crew(u)||!near(b,u)||D(u.position,t.position)>3||!o.los(u.position,t.position)||o.los(b.position,t.position))return false;del(b,'survey');return true;}
export function moveReceipt(s,u,path,o){const f=frame(s),a=f?.owner,p=f?.p;if(!p||p.id!=='ram.3.a'||!ally(a,u))return false;
 const k=get(s,a,'rubble');if(!k||!near(a,u)||path.length!==2||D(path[0],a.position)!==0||D(path[1],k.hex)!==0||o.carrier(u))return false;del(a,'rubble');done(s,a,p);return true;}
export function hookRoute(s,a,path,o){const k=get(s,a,'lifeline');if(!k)return false;if(path?.length!==2||D(path[0],k.hex)!==0||o.carrier(a)||!o.canStep(a,k.hex))return false;del(a,'lifeline');return true;}
export function shotStrip(s,a,t,n,o){const p=now(s,a),v=target(s,p);if(p?.id==='ram.2.a'&&t.isBuilding&&foe(a,v)&&near(t,v)&&v.shield>0){v.shield--;done(s,a,p);return 0;}return n;}

export const longRange=(s,a,def)=>!!(['sig_relay_orders','sig_link_line','cmd_cleanse'].includes(def)&&a.training?.evolutions?.some(id=>circuitBindings[id]));


const direct={
 'coil.2.a':'play:t','coil.2.b':'play:t','coil.3.a':'sig_brace:th','coil.3.b':'play:t',
 'loom.1.a':'play:t','loom.1.b':'play:t','loom.2.a':'play','loom.3.a':'sig_link_line','loom.3.b':'play',
 'spark.1.a':'sig_tag','spark.3.a':'sig_tag:t','fuse.1.a':'sig_scatterburst','fuse.2.b':'sig_scatterburst','fuse.3.b':'sig_scatterburst','fuse.3.a':'sig_scatterburst:t',
 'glint.1.a':'sig_ricochet:t','glint.3.a':'sig_ricochet:th','glint.3.b':'jab:t',
 'zip.1.a':'step:t','zip.2.a':'play:t','zip.2.b':'play','zip.3.a':'sig_slipstream:t','zip.3.b':'step:tx',
 'hook.1.a':'sig_grapple:t','hook.2.b':'play','hook.3.a':'sig_grapple:x',
 'rook.1.a':'jab','rook.1.b':'jab','rook.2.a':'jab','rook.2.b':'jab','rook.3.a':'sig_lunge','rook.3.b':'jab:t',
 'volt.3.a':'sig_volt_capacitor:t','relay.1.a':'play:t','relay.1.b':'play:t','relay.2.a':'play:t','relay.3.a':'sig_relay_orders','relay.3.b':'play:t',
 'bastion.3.a':'sig_bastion_battery:t','ram.2.a':'jab:t','ram.2.b':'jab:t','ram.3.a':'step','ram.3.b':'build',
 'architect.1.a':'build:t','architect.1.b':'build','architect.2.a':'build','architect.2.b':'build:t','architect.3.a':'sig_architect_siege','architect.3.b':'build:t'
};
const stArgs={'loom.2.b':'t','spark.3.b':'t','fuse.2.a':'x','glint.2.a':'t','volt.3.b':'t','bastion.2.a':'t','sentinel.1.b':'t','sentinel.2.a':'t','sentinel.2.b':'t','sentinel.3.a':'t','sentinel.3.b':'t'};
const shared=new Set(['zip.2.b','ram.3.a','ram.3.b','coil.2.a','coil.2.b','loom.1.a','loom.1.b','loom.2.a','relay.1.a','relay.1.b','relay.2.a','relay.3.b']);
export function* candidates(s,c,cells){enumerationWork('generate');if(!s.collectionRules||c.circuit||c.circuitOrder)return;
 const actors=ls(s).filter(u=>(enumerationWork('scan'),active(s,u)&&u.training?.evolutions?.length&&!(u.frozen&&u.frozen.untilOwnerTurn>=s.players[u.team].turnsStarted))),bodies=[...ls(s),...Object.values(s.buildings||{})];
 for(const u of actors){enumerationWork('scan');for(const id of u.training.evolutions){enumerationWork('scan');if(!tr(u,id)||!circuitBindings[id]||spent(s,u,id))continue;
 const end=c.type==='end',key=c.cardId&&s.cardInstances[c.cardId]?.definitionId,build=key?.startsWith('build_')||key==='sig_architect_siege',rule=direct[id]?.split(':');
 if(end?!standing.has(id):!rule||u.id!==c.actorId&&!shared.has(id)||!(rule[0]===c.action||rule[0]===c.type||rule[0]===key||rule[0]==='build'&&build))continue;
 // Standing order recipients have a static side/crew constraint in begin(). Skip
 // definitely rejected enemies, self and wrong entity types without changing order.
 const args=end?stArgs[id]||'':rule[1]||'',standingTargets=end&&args.includes('t')?bodies.filter(v=>(enumerationWork('scan'),v?.position&&v!==u&&v.team===u.team&&(['sentinel.2.a','sentinel.3.b'].includes(id)?v.isBuilding&&(id!=='sentinel.2.a'||v.kind==='generator'):ally(u,v)&&(['volt.3.b','sentinel.1.b','sentinel.3.a'].includes(id)||near(u,v))))):bodies,
   to=args.includes('t')?standingTargets:[null],hs=args.includes('h')?bodies:[null],hexes=args.includes('x')?cells.filter(pos=>(enumerationWork('scan'),D(u.position,pos)<=2)):[null];
 for(const t of to){enumerationWork('scan');for(const h of hs){enumerationWork('scan');for(const hex of hexes){enumerationWork('scan');const choice={id,ownerId:u.id,...t&&{targetId:t.id},...h&&{helperId:h.id},...hex&&{hex:CP(hex)}};yield {...c,[end?'circuitOrder':'circuit']:choice};}}}
 }}}


const alternates={
 'loom.3.a':'A full-shield share recipient beside Loom can anchor the second Link Line target. The second recipient must be within the normal printed range and sight of the first; no excess shield.',
 'spark.1.a':'If the first retaliated enemy is still on its recorded cell, Tag may reuse Spark’s actual return-fire sightline at normal range when direct sight is blocked. Spend the contact; moved enemies cannot use this path.',
 'fuse.1.a':'Counterfire leaves an unarmed fuse. After moving, pay for an ordinary visible, in-range Scatterburst there now, but detonate at the end of this turn. Friendly fire and the printed blast budget remain. Cannot bank an empowered shot.',
 'fuse.3.a':'Remote primer spends the earned fuse after moving. Its single blast may bypass direct sight only through a living crew beside Fuse who can see the fuse within normal range; friendly fire is preserved.',
 'glint.3.a':'Use an adjacent allied bank beside the real reflector to reach a secondary foe exactly two hexes from it. Both legs require sight; total secondary damage is unchanged.',
 'hook.2.b':'Use paid Grapple on an aligned friendly crew instead. After it actually pulls adjacent, transfer one of its existing shields to Hook. No damage to the friendly.',
 'hook.3.b':'Once per match, when an adjacent ally is pushed, the next paid basic Move may first follow into its vacated cell, then take its normal step. No immediate, free or doubled carrier move.',
 'rook.3.a':'Start a paid Lunge through the cleared rally hex. Rook may then take the usual single Lunge step; all core restrictions still apply.',
 'bastion.2.a':'If the hit would still damage Bastion after armor, spend one point of its armor reduction shielding an adjacent wounded crew instead. Do not apply the same reduction twice.',
 'ram.2.b':'Ram has a one-cell Jab and adjacent sight cannot be obstructed. Against a building only, spend the normal Jab to spot through an active adjacent pylon; the building must neighbor the pylon and be at most two cells from Ram.',
 'ram.2.a':'Trade the normal demolition damage bonus for stripping one existing shield from a neighboring defending crew before damage to the structure (structures do not carry ordinary shield).',
 'ram.3.a':'After Ram leaves an enemy structure’s rubble empty, one adjacent crew can cross Ram en route to that hex with its next paid Move. Printed speed and core limits still apply.',
 'architect.3.a':'Build Siege Cannon on the recovered blueprint. On one later paid shot after activation, borrow sight from the adjacent Architect instead of choosing a permanent lane at placement.'
};


export const circuitBindings=Object.freeze(Object.fromEntries(["coil.2.a", "coil.2.b", "coil.3.a", "coil.3.b", "loom.1.a", "loom.1.b", "loom.2.a", "loom.2.b", "loom.3.a", "loom.3.b", "spark.1.a", "spark.2.b", "spark.3.a", "spark.3.b", "fuse.1.a", "fuse.2.a", "fuse.2.b", "fuse.3.a", "fuse.3.b", "glint.1.a", "glint.2.a", "glint.2.b", "glint.3.a", "glint.3.b", "zip.1.a", "zip.2.a", "zip.2.b", "zip.3.a", "zip.3.b", "hook.1.a", "hook.1.b", "hook.2.a", "hook.2.b", "hook.3.a", "hook.3.b", "rook.1.a", "rook.1.b", "rook.2.a", "rook.2.b", "rook.3.a", "rook.3.b", "volt.1.a", "volt.2.a", "volt.2.b", "volt.3.a", "volt.3.b", "relay.1.a", "relay.1.b", "relay.2.a", "relay.3.a", "relay.3.b", "bastion.1.a", "bastion.1.b", "bastion.2.a", "bastion.2.b", "bastion.3.a", "bastion.3.b", "ram.2.a", "ram.2.b", "ram.3.a", "ram.3.b", "sentinel.1.a", "sentinel.1.b", "sentinel.2.a", "sentinel.2.b", "sentinel.3.a", "sentinel.3.b", "architect.1.a", "architect.1.b", "architect.2.a", "architect.2.b", "architect.3.a", "architect.3.b"].map(id=>[id,{hook:'circuitCrew.'+id,...(alternates[id]?{summary:alternates[id]}:{})}])));
