import {enumerationWork} from '../search-enumeration.js';
// Bramblefolk hooks. The caller owns validation, payment and HP/movement primitives.
// Command context is transient: only actual earned, bounded tickets survive in match state.
const transient=new WeakMap();
const d=(a,b)=>a&&b?Math.max(Math.abs(a.q-b.q),Math.abs(a.r-b.r),Math.abs(a.q+a.r-b.q-b.r)):Infinity;
const adj=(a,b)=>d(a,b)===1, same=(a,b)=>d(a,b)===0, cp=p=>p&&({q:p.q,r:p.r});
const crew=u=>!!(u?.position&&!u.isGeneral&&!u.isBuilding&&u.health>0);
const allies=(s,a)=>Object.values(s.units).filter(v=>crew(v)&&v.id!==a.id&&v.team===a.team).sort((a,b)=>a.id.localeCompare(b.id,'en'));
const nearby=(s,a,pos)=>allies(s,a).filter(v=>adj(v.position,pos));
const room=v=>crew(v)&&v.shield+(v.pressureDressing?1:0)<3;
const wounded=(v,o)=>crew(v)&&v.health<o.max(v);
const req=(ok,m)=>{if(!ok)throw Error('Bramble: '+m);};
const hooks=(u,id)=>!!(u?.characterId===id.split('.')[0]&&u.training?.hooks?.['brambleCrew.'+id]);
const visited=(s,u,k)=>!!s.brambleSpent?.[u.id+':'+k];
const spend=(s,u,k)=>{req(!visited(s,u,k),'already used this match');(s.brambleSpent??={})[u.id+':'+k]=true;};
const mem=(u)=>(u.bramble??={});
const box=(s,u,k,p={},limit=s.globalTurn)=>{mem(u)[k]={...p,until:limit};};
const get=(s,u,k)=>{const x=u?.bramble?.[k];return x&&x.until>=s.globalTurn?x:null;};
const drop=(u,k)=>{if(u?.bramble)delete u.bramble[k];};
const oppDur=(s,a)=>s.globalTurn+(a.team===s.activeTeam?1:0);
const fx=(s,u,id,p)=>{const tmp=transient.get(s);if(p===tmp?.arg)tmp.used=true;tmp?.ops.log('brambleEffect',{unitId:u.id,choice:id});};
const choice=(s,u)=>{const t=transient.get(s);return t?.owner===u.id&&!t.used?t.arg:null;};
const field=(p,s,k)=>s.units[p?.[k]];
const src=(p,s)=>field(p,s,'sourceId'),rec=(p,s)=>field(p,s,'targetId'),sup=(p,s)=>field(p,s,'helperId');
const orderIds=new Set('hazel.1.a hazel.1.b hazel.2.a hazel.2.b hazel.3.b willow.1.b willow.2.a willow.2.b willow.3.b bramble.1.a bramble.1.b bramble.2.a bramble.3.b oak.1.a oak.1.b oak.2.a oak.2.b oak.3.b'.split(' '));
function check(p,u){req(p&&Object.getPrototypeOf(p)===Object.prototype&&typeof p.id==='string'&&hooks(u,p.id),'option not equipped');req(Object.keys(p).every(k=>['id','targetId','sourceId','helperId','hex'].includes(k)),'unknown choice field');for(const k of ['targetId','sourceId','helperId'])if(k in p)req(typeof p[k]==='string'&&p[k].length<=100,'invalid unit');if('hex'in p)req(p.hex&&Number.isInteger(p.hex.q)&&Number.isInteger(p.hex.r)&&Object.keys(p.hex).length===2,'invalid hex');}
export function begin(s,c,o){if(!s.collectionRules){req(!c.crewEvolution&&!c.brambleOrders&&!c.brambleSight&&!c.bramblePass,'training unavailable');return;}
 const arg=c.crewEvolution,u=s.units[c.actorId];if(c.brambleSight){req(c.type==='basic'&&c.action==='jab'&&crew(u)&&typeof c.brambleSight==='string'&&!arg,'invalid or competing sight origin');}
 if(arg){req(crew(u)&&u.team===s.activeTeam&&['basic','play','travel'].includes(c.type),'not an active crew order');check(arg,u);}
 if(c.bramblePass){const b=c.bramblePass,k=s.units[s.activeTeam+':kingnut'];req(c.type==='basic'&&c.action==='step'&&crew(k)&&hooks(k,'kingnut.3.b')&&!visited(s,k,'kingnut.3.b')&&b&&typeof b.from==='string'&&typeof b.to==='string'&&Object.keys(b).length===2&&[b.from,b.to].includes(c.actorId)&&b.from!==b.to&&!arg,'invalid adjacent pass order');}
 if(c.brambleOrders){req(c.type==='end'&&Array.isArray(c.brambleOrders)&&c.brambleOrders.length<=4,'invalid end-turn orders');const ids=new Set();for(const {actorId,choice:p} of c.brambleOrders){const a=s.units[actorId];req(crew(a)&&a.team===s.activeTeam&&!o.frozen(a)&&!ids.has(actorId),'invalid or repeated crew');check(p,a);req(orderIds.has(p.id),'not a passive order');for(const k of ['targetId','helperId'])if(p[k]){const v=s.units[p[k]]||s.buildings?.[p[k]];req(v?.position&&v.team===a.team&&v.id!==a.id&&!v.isGeneral,'must nominate a real friendly');}
 if(p.id==='oak.2.a')req(p.targetId&&p.helperId&&p.targetId!==p.helperId&&[p.targetId,p.helperId].every(k=>nearby(s,a,a.position).includes(s.units[k])),'select two distinct adjacent candidates');
 ids.add(actorId);box(s,a,'order',{p,anchor:cp(a.position)},s.globalTurn+2);}}
 transient.set(s,{arg,owner:u?.id,used:false,c,ops:o});}
export function finish(s){const t=transient.get(s);if(!t)return;req((!t.arg||t.used)&&(!t.c.brambleSight||t.sightUsed)&&(!t.c.bramblePass||t.passUsed),'selected evolution has no legal trigger/target');if(t.c.actorId&&['basic','play','travel','general'].includes(t.c.type)&&s.units[t.c.actorId])drop(s.units[t.c.actorId],'lentSight');transient.delete(s);}
function order(s,u){return get(s,u,'order')?.p;}
function useOrder(s,u,p){drop(u,'order');fx(s,u,p.id,p);}
function transfer(s,a,b,n,o){req(crew(a)&&room(b)&&a.id!==b.id&&a.team===b.team&&a.shield>=n,'no transferable shield');a.shield-=n;o.shield(b,n);}
export function stepShield(s,u,from,path,n,o){const p=choice(s,u),id=p?.id,v=rec(p,s),old=cp(path.length>1?path[path.length-2]:from);let spent=false;
 if(!crew(u)||!(n>0))return false;switch(id){
 case 'pip.1.a':req(nearby(s,u,u.position).includes(v)&&room(v),'need adjacent recipient with space');o.shield(v,n);spent=true;break;
 case 'pip.1.b':req(!!u.mark,'no Mark');u.mark=null;spent=true;break;
 case 'pip.2.a':req(o.free(from),'departure blocked');box(s,u,'pipCoin',{hex:cp(from),n},oppDur(s,u));spent=true;break;
 case 'pip.2.b':{const a=src(p,s);req(nearby(s,u,u.position).includes(a)&&nearby(s,u,u.position).includes(v),'both pack members must be adjacent');transfer(s,a,v,1,o);break;}
 case 'pip.3.b':req(!visited(s,u,id)&&o.mobile(u)&&adj(u.position,old)&&o.free(old),'no legal retreat');spend(s,u,id);box(s,u,'pipRetreat',{hex:old},oppDur(s,u));spent=true;break;
 case 'maple.1.a':req(nearby(s,u,from).includes(v)&&room(v),'need recipient at departure');o.shield(v,n);spent=true;break;
 case 'maple.1.b':{const ns=nearby(s,u,u.position);req(ns.includes(v)&&v.shield===Math.min(...ns.map(x=>x.shield)),'choose least shielded neighbor');transfer(s,u,v,1,o);spent=true;break;}
 case 'maple.2.a':req(u.spores>0&&nearby(s,u,u.position).some(x=>x.shield===3),'need spore and fully shielded ally');u.spores--;spent=true;break;
 case 'maple.2.b':req(v?.mark&&nearby(s,u,u.position).includes(v),'need marked ally at destination');v.mark=null;spent=true;break;
 case 'burrow.1.a':req(room(u)&&o.free(from),'must actually gain shield and vacate cell');box(s,u,'burrowEntrance',{hex:cp(from)},oppDur(s,u));break;
 case 'burrow.1.b':box(s,u,'burrowGuard',{n},oppDur(s,u));spent=true;break;
 case 'burrow.2.a':req(allies(s,u).includes(v)&&room(v)&&o.free(from),'need nominated crew and vacant entrance');box(s,u,'burrowEntrance',{hex:cp(from)},oppDur(s,u));box(s,u,'burrowCoin',{hex:cp(from),id:v.id,n},oppDur(s,u));spent=true;break;
 default:return false;}
 fx(s,u,id,p);return spent;}
export function beforePaidStep(s,u,path,o){const frame=transient.get(s);if(frame&&Object.values(s.units).some(f=>f.team===u.team&&hooks(f,'flint.3.b')))frame.watched=Object.values(s.units).filter(v=>crew(v)&&v.team!==u.team&&adj(u.position,v.position)).map(v=>v.id);
 const p=choice(s,u),id=p?.id;if(id==='tuck.3.b'){const v=rec(p,s);req(!visited(s,u,id)&&path?.length===1&&o.free(path[0])&&adj(u.position,path[0])&&o.canStep(u,path[0])&&nearby(s,u,u.position).includes(v)&&o.mobile(u)&&o.mobile(v)&&!o.carrier(u)&&!o.carrier(v)&&o.home(u,v.position)&&o.home(v,u.position),'need legal empty retreat and willing mobile neighbor');spend(s,u,id);o.swap(u,v);fx(s,u,id,p);return 'swapped';}
 if(!Array.isArray(path))return false;const end=path.at(-1);
 const returnTrip=get(s,u,'returnTrip');if(returnTrip&&path.length===1&&o.canStep(u,end)&&same(end,returnTrip.hex)) {drop(u,'returnTrip');if(returnTrip.kind==='dart.2.b')box(s,u,'shotOrigin',{hex:cp(u.position)});else if(returnTrip.kind==='dart.3.a') {const v=s.units[returnTrip.id];req(crew(v)&&v.team===u.team&&adj(v.position,end)&&!get(s,v,'heldPierce'),'training partner must remain beside retreat');box(s,v,'heldPierce',{n:returnTrip.n});}}
 const waypoint=get(s,u,'waypoint'),returnPath=get(s,u,'returnPath'),retrace=get(s,u,'mapleHome');
 let mids=path.slice(0,-1).map(q=>o.at(q)).filter(Boolean);
 if(mids.length===1&&crew(mids[0])&&mids[0].team===u.team){if(waypoint&&same(end,waypoint.hex)&&mids[0].id===waypoint.id){drop(u,'waypoint');return 'cross';}if(returnPath&&same(end,returnPath.hex)&&mids[0].id===returnPath.id){drop(u,'returnPath');return 'cross';}if(retrace&&adj(u.position,mids[0].position)&&d(end,retrace.hex)===d(u.position,retrace.hex)-1){drop(u,'mapleHome');return 'cross';}for(const a of allies(s,u)){const entry=get(s,a,'burrowEntrance');if(entry&&adj(u.position,entry.hex)&&hooks(a,'burrow.1.a')){drop(a,'burrowEntrance');return 'cross';}}}
 return false;}
export function entered(s,u,o){if(!crew(u))return;for(const a of allies(s,u)){for(const k of ['pipCoin','burrowCoin','tuckCoin','nibCache','willowCoin']){const f=get(s,a,k);if(f&&same(f.hex,u.position)&&(!f.id||f.id===u.id)&&room(u)){drop(a,k);o.shield(u,f.n||1);}}}
 const w=get(s,u,'trailGuardPending');if(w&&same(w.hex,u.position)){drop(u,'trailGuardPending');box(s,u,'trailGuard',{},oppDur(s,u));}}
export function afterPaidStep(s,u,from,path,steps,o){if(!crew(u)||!steps)return;
 const tc=transient.get(s);if(tc?.c.bramblePass){const b=tc.c.bramblePass,k=s.units[u.team+':kingnut'],giver=s.units[b.from],recv=s.units[b.to],other=giver===u?recv:giver;
 const bonus=get(s,giver,'royalBonus');req(crew(giver)&&crew(recv)&&giver.team===u.team&&recv.team===u.team&&bonus?.king===k.id&&giver.power>=bonus.n&&!recv.power&&!adj(from,other.position)&&adj(u.position,other.position),'must pass a real, unspent allocated royal bonus on becoming adjacent');giver.power-=bonus.n;recv.power=bonus.n;drop(giver,'royalBonus');box(s,recv,'royalBonus',{n:bonus.n,king:k.id});spend(s,k,'kingnut.3.b');tc.passUsed=true;o.log('brambleEffect',{unitId:k.id,choice:'kingnut.3.b'});}
 if(Object.values(s.units).some(f=>f.team===u.team&&hooks(f,'flint.3.b')))box(s,u,'paidDeparture',{hex:cp(from),watched:tc?.watched||[]});
 const f=get(s,u,'lateHeal');if(f){drop(u,'lateHeal');if(wounded(u,o)&&crew(s.units[f.source]))o.heal(u,f.n);}
 const p=choice(s,u),id=p?.id,v=rec(p,s),last=cp(path.length>1?path[path.length-2]:from);
 if(u.characterId==='burrow'&&hooks(u,'burrow.3.a')&&!get(s,u,'burrowEntrance')&&o.free(from)&&s.events.some(e=>e.type==='shield'&&e.unitId===u.id&&e.amount>0))box(s,u,'burrowEntrance',{hex:cp(from)},oppDur(s,u));
 if(u.characterId!=='dart'||steps<2||!p||u.runningShotTurn!==s.globalTurn)return;
 if(id==='dart.1.a'){req(adj(u.position,last)&&o.free(last),'no retreat');box(s,u,'dartJabStep',{hex:last});}
 else if(id==='dart.1.b')box(s,u,'dartMark',{});
 else if(id==='dart.2.b'||id==='dart.3.a'){req(o.free(last),'retreat must still be possible');if(id==='dart.3.a')req(allies(s,u).includes(v)&&adj(v.position,last)&&!get(s,v,'heldPierce'),'choose partner near retreat');box(s,u,'returnTrip',{kind:id,id:v?.id??null,n:o.pierce(u),hex:last});}
 else if(id==='dart.2.a'){req(nearby(s,u,u.position).includes(v)&&!get(s,v,'heldPierce'),'no adjacent beneficiary or already banked');box(s,v,'heldPierce',{n:o.pierce(u)});}
 else if(id==='dart.3.b'){req(!visited(s,u,id)&&adj(u.position,last)&&o.free(last),'no retreat');spend(s,u,id);box(s,u,'dartRetreat',{hex:last},oppDur(s,u));}
 else return;u.runningShotTurn=null;fx(s,u,id,p);}
const packers=new Set(['flint','scout','nib','kingnut','scrapper']);
export function flank(s,u,t,n,ctx,o){if(!crew(u)||!u.position||!t?.position||t.team===u.team)return n;
 const p=choice(s,u),id=p?.id,helpers=nearby(s,u,t.position),h=sup(p,s),v=rec(p,s);
 if(!p||!packers.has(u.characterId)||!helpers.length||!id.startsWith(u.characterId+'.'))return n;
 const helper=()=>{req(helpers.includes(h),'choose the actual assisting crew');return h;};let keep=false;
 switch(id){
 case 'nib.1.b':req(room(u),'Nib already fully shielded');o.shield(u,1);break;
 case 'kingnut.1.b':case 'scrapper.1.b':case 'flint.2.b':helper();req(room(h)&&(id!=='flint.2.b'||h.bramble?.brokenAt===s.globalTurn),'helper needs shield space or actual broken shield');o.shield(h,1);break;
 case 'scout.1.b':case 'nib.2.b':if(id==='nib.2.b')req(helper().shield===3,'needs fully shielded helper');req(crew(t)&&!t.mark,'requires unmarked enemy crew');ctx.brambleMark=id;break;
 case 'scout.2.b':req(t.mark&&crew(t)&&crew(v)&&v.team===t.team&&v.id!==t.id&&adj(v.position,u.position)&&!v.mark,'need marked target and adjacent unmarked foe');v.mark={...t.mark};t.mark=null;break;
 case 'flint.1.b':case 'scout.2.a':case 'nib.3.b':{helper();let recv=h;if(id==='scout.2.a'&&!get(s,u,'lookout')){ctx.brambleSupport={id:h.id,kind:'lookout',until:s.globalTurn+2};keep=true;break;}if(id==='scout.2.a')req(get(s,u,'lookout')?.id===h.id,'helper not current lookout');if(id==='nib.3.b'){req(nearby(s,u,u.position).includes(v),'recipient must be near Nib');spend(s,u,id);recv=v;}req(!get(s,recv,'packBonus'),'recipient already banking damage');box(s,recv,'packBonus',{n},s.globalTurn);break;}
 case 'kingnut.2.a':{helper();const escort=get(s,u,'escort');if(!escort){ctx.brambleSupport={id:h.id,kind:'escort',until:s.globalTurn+2};keep=true;break;}req(escort?.id===h.id&&allies(s,u).includes(v)&&room(v)&&v.bramble?.lastEnemyHit?.by===t.id&&v.bramble.lastEnemyHit.until===s.globalTurn,'escort needs an ally actually injured by the defender this turn');o.shield(v,1);break;}
 case 'scout.1.a':case 'nib.1.a':case 'kingnut.1.a':helper();ctx.brambleSupport={id:h.id,kind:{'scout.1.a':'lookout','nib.1.a':'cacheSupport','kingnut.1.a':'escort'}[id],until:s.globalTurn+(id==='scout.1.a'?2:id==='kingnut.1.a'?1:0)};keep=true;break;
 case 'scout.3.a':case 'scout.3.b':case 'nib.2.a':case 'nib.3.a':case 'kingnut.3.a':helper();ctx.brambleSupport={id:h.id,kind:u.characterId==='scout'?'lookout':u.characterId==='nib'?'cacheSupport':'escort',until:s.globalTurn+(u.characterId==='scout'?2:1)};keep=true;break;
 case 'scrapper.1.a':case 'scrapper.2.a':helper();req(crew(t),'target must be enemy crew');ctx.brambleAngle={id:h.id,target:t.id,kind:id,n};keep=true;break;
 case 'kingnut.2.b':req(crew(t)&&allies(s,u).includes(v),'needs enemy crew and an allied sight user');ctx.clearSight={id:v.id,pos:cp(t.position)};keep=true;break;
 case 'scrapper.2.b':helper();req(o.canStep(h,p.hex),'helper cannot take that step');ctx.supportStep={id:h.id,hex:cp(p.hex)};break;
 case 'scrapper.3.a':helper();req(u.bramble?.swapTurn!==s.globalTurn&&adj(u.position,h.position)&&o.mobile(u)&&o.mobile(h)&&!o.carrier(u)&&!o.carrier(h)&&o.home(u,h.position)&&o.home(h,u.position),'cannot exchange crew');ctx.supportSwap=h.id;break;
 case 'scrapper.3.b':helper();req(nearby(s,u,u.position).includes(v)&&v.shield>0&&room(u)&&!visited(s,u,id)&&crew(t),'needs shield lender and crew victim');ctx.scrapKO={id:v.id};keep=true;break;
 default:return n;}
 fx(s,u,id,p);return keep?n:0;}
export function attackBudget(s,u,t,n,ctx,o){if(!ctx.basic||u?.team===t?.team)return n;const b=get(s,u,'packBonus');if(b){drop(u,'packBonus');n+=b.n;}const angle=get(s,u,'angle');if(angle&&angle.target===t.id){if(angle.kind==='scrapper.2.a'){if(t.shield>0){t.shield--;n-=ctx.brambleAppliedFlank??ctx.bramblePrintedFlank??0;}drop(u,'angle');}else if(!ctx.bramblePrintedFlank){n+=angle.n;drop(u,'angle');}else drop(u,'angle');}
 if(get(s,u,'dartMark')){drop(u,'dartMark');ctx.dartMark=true;}return n;}
export function piercing(s,u,ctx,n){const x=ctx.basic&&get(s,u,'heldPierce');if(!x)return 0;drop(u,'heldPierce');return Math.min(n,x.n);}
export function onDamage(s,u,t,snapshot,ctx,o){const {beforeShield,beforeHealth,pos}=snapshot;if(u?.bramble?.royalBonus&&!u.power)drop(u,'royalBonus');if(t&&beforeShield>0&&t.shield===0&&crew(t)&&Object.values(s.units).some(x=>x.team===t.team&&hooks(x,'flint.2.b')))mem(t).brokenAt=s.globalTurn;
 if(crew(t)&&beforeHealth>t.health&&u?.team!==t.team){if(Object.values(s.units).some(x=>x.team===t.team&&hooks(x,'kingnut.2.a')))box(s,t,'lastEnemyHit',{by:u.id});for(const a of allies(s,t)){const f=get(s,a,'firstWound');if(f&&adj(a.position,t.position)){drop(a,'firstWound');o.heal(t,f.n);}}}
 if(ctx.oakGift&&crew(t)&&t.shield>0){const v=s.units[ctx.oakGift],p=order(s,t);if(p?.id==='oak.2.b'&&room(v)&&adj(v.position,t.position)){transfer(s,t,v,1,o);useOrder(s,t,p);}}
 if(ctx.brambleMark){req(crew(t)&&!t.mark,'marked target must survive without bonus');o.mark(t,u.team);}
 if(ctx.dartMark&&crew(t)&&!t.mark)o.mark(t,u.team);
 if(ctx.brambleSupport)box(s,u,ctx.brambleSupport.kind,{id:ctx.brambleSupport.id},ctx.brambleSupport.until);
 if(ctx.brambleAngle){const x=ctx.brambleAngle;req(crew(t),'angle needs a surviving target');box(s,s.units[x.id],'angle',{target:x.target,n:x.n,kind:x.kind,hex:cp(u.position)});}
 if(ctx.clearSight){req(t.health===0,'not a crew knockout');box(s,s.units[ctx.clearSight.id],'shotOrigin',{hex:pos});}
 if(ctx.scrapKO){req(t.health===0,'not a crew knockout');spend(s,u,'scrapper.3.b');box(s,u,'borrowShield',{id:ctx.scrapKO.id},oppDur(s,u));}
 if(ctx.supportStep){const x=ctx.supportStep;req(o.canStep(s.units[x.id],x.hex),'helper path blocked');o.walk(s.units[x.id],[x.hex],1);}
 if(ctx.supportSwap){const h=s.units[ctx.supportSwap];req(crew(h)&&crew(u)&&adj(u.position,h.position),'helper unavailable');o.swap(u,h);mem(u).swapTurn=s.globalTurn;}
 if(crew(t)&&u.team!==t.team){for(const k of ['pipRetreat','dartRetreat']){const f=get(s,t,k);if(f){drop(t,k);if((k==='pipRetreat'||beforeHealth>t.health||beforeShield>t.shield)&&o.canStep(t,f.hex))o.walk(t,[f.hex],1);}}}
}
export function afterJab(s,u,t,pos,preShield,ctx,o){if(!crew(u))return;drop(u,'shotOrigin');const d=get(s,u,'dartJabStep');if(d){drop(u,'dartJabStep');if(o.canStep(u,d.hex))o.walk(u,[d.hex],1);}
 const p=choice(s,u);if(u.characterId==='tuck'&&hooks(u,'tuck.3.a')&&!get(s,u,'callingCard')&&!t.position&&!t.isBuilding&&!t.isGeneral&&o.canStep(u,pos))box(s,u,'callingCard',{hex:cp(u.position)},s.globalTurn+2);
 if(!p||u.characterId!=='tuck'||t.position||t.isBuilding||t.isGeneral||!o.canStep(u,pos))return false;
 const id=p.id;if(id==='tuck.1.a'){box(s,u,'callingCard',{hex:cp(pos)},s.globalTurn+2);fx(s,u,id,p);return true;}
 if(id==='tuck.1.b'){const q={q:2*u.position.q-pos.q,r:2*u.position.r-pos.r};req(o.canStep(u,q),'no backward destination');o.walk(u,[q],1);fx(s,u,id,p);return true;}
 if(id==='tuck.2.a'||id==='tuck.2.b'){req(preShield>0,'victim did not start with shield');if(id==='tuck.2.a')box(s,u,'tuckCoin',{hex:cp(pos),n:1},s.globalTurn+2);
 else{const vs=allies(s,u).filter(x=>wounded(x,o)&&room(x)).sort((a,b)=>d(a.position,pos)-d(b.position,pos)||a.id.localeCompare(b.id,'en'));req(vs.length>0,'no wounded eligible recipient');o.shield(vs[0],1);}fx(s,u,id,p);}return false;}
export function mender(s,u,patients,n,o){if(!['willow','hazel'].includes(u.characterId)||!crew(u))return false;
 const p=order(s,u),id=p?.id,sorted=[...patients].sort((a,b)=>(o.max(b)-b.health)-(o.max(a)-a.health)||a.id.localeCompare(b.id,'en'));
 const normal=sorted[0],v=rec(p,s),due=get(s,u,'nextPatient'),saved=due&&s.units[due.id];if(due)drop(u,'nextPatient');let patient=sorted.includes(saved)?saved:normal;
 if(!patient){if(id==='hazel.2.b'){box(s,u,'firstWound',{n},s.globalTurn);useOrder(s,u,p);return true;}return false;}
 if(id==='hazel.1.a'&&sorted.includes(v)&&normal&&o.max(v)-v.health===o.max(normal)-normal.health){const h=sup(p,s);if(sorted.includes(h)&&h!==v&&o.max(h)-h.health===o.max(v)-v.health){patient=v;box(s,u,'reserve',{id:h.id},s.globalTurn+2);useOrder(s,u,p);}}
 if(id==='hazel.2.a'){const h=s.units[get(s,u,'reserve')?.id];if(sorted.includes(h)){patient=h;drop(u,'reserve');useOrder(s,u,p);}else if(sorted.includes(v)&&v.id!==patient.id){box(s,u,'reserve',{id:v.id},s.globalTurn+2);box(s,u,'nextPatient',{id:v.id},s.globalTurn+2);useOrder(s,u,p);}}
 if(id==='hazel.1.b'&&room(patient)){const effective=Math.min(n,o.max(patient)-patient.health);if(effective>0){if(effective>1)o.heal(patient,effective-1);o.shield(patient,1);useOrder(s,u,p);return true;}}
 if(id==='willow.1.b'&&patient.mark){patient.mark=null;useOrder(s,u,p);return true;}
 if(id==='willow.2.b'&&patient.spores>0&&Object.values(s.buildings||{}).some(b=>b.team===u.team&&b.kind==='cache'&&b.position&&o.active(b)&&adj(b.position,patient.position))){patient.spores--;useOrder(s,u,p);return true;}
 if(id==='willow.2.a'){box(s,patient,'lateHeal',{source:u.id,n});useOrder(s,u,p);return true;}
 if(id==='willow.3.b'&&!visited(s,u,id)){spend(s,u,id);box(s,u,'willowCoin',{hex:cp(patient.position),n:1},oppDur(s,u));useOrder(s,u,p);return true;}
 if(id==='hazel.3.b'&&!visited(s,u,id)&&n>=2&&sorted.includes(v)&&v!==patient){spend(s,u,id);o.heal(patient,n-1);o.heal(v,1);useOrder(s,u,p);return true;}
 if(patient!==normal||id==='hazel.1.a'||id==='hazel.2.a'||hooks(u,'willow.1.a')||hooks(u,'willow.3.a')||hooks(u,'hazel.3.a')){o.heal(patient,n);if((hooks(u,'willow.1.a')||hooks(u,'willow.3.a'))&&woundedPrev(patient,n,o))box(s,u,'trailhead',{id:patient.id,hex:cp(patient.position)});if(hooks(u,'hazel.3.a')&&!get(s,u,'reserve')&&sorted[1])box(s,u,'reserve',{id:sorted[1].id},s.globalTurn+2);return true;}return false;}
function woundedPrev(v,n,o){return !!v&&n>0;}
export function ownArmor(s,u,amount,n,o,ctx){const p=order(s,u),id=p?.id;if(u.characterId==='oak'&&id==='oak.1.b'&&get(s,u,'order')&&same(get(s,u,'order').anchor,u.position))return false;
 if(!n||!amount)return true;
 if(id==='bramble.1.a'){const v=rec(p,s);if(nearby(s,u,u.position).includes(v)){box(s,u,'guardOffer',{ids:[v.id],from:s.globalTurn+1},s.globalTurn+1);useOrder(s,u,p);}}
 if(hooks(u,'bramble.2.b'))box(s,u,'sightPeg',{hex:cp(u.position)},s.globalTurn+(s.activeTeam===u.team?2:1));
 if(id==='oak.2.b'){const v=rec(p,s);if(nearby(s,u,u.position).includes(v)&&u.shield>0&&room(v))ctx.oakGift=v.id;}
 return true;}
export function mitigate(s,src,t,n,pierce,o){if(!t?.position||src?.team===t.team||n<=0)return n;
 if(crew(t)){const nib=allies(s,t).filter(a=>a.characterId==='nib'&&hooks(a,'nib.2.a')).find(a=>{const c=get(s,a,'nibCache');return c&&c.id===t.id;});if(nib&&room(t)){const f=get(s,nib,'nibCache');drop(nib,'nibCache');o.shield(t,f.n);}
 const g=get(s,t,'burrowGuard');if(g){drop(t,'burrowGuard');n=Math.max(0,n-g.n);}
 const loan=get(s,t,'borrowShield'),l=s.units[loan?.id];if(loan&&nearby(s,t,t.position).includes(l)&&room(t)&&l.shield>0){drop(t,'borrowShield');transfer(s,l,t,1,o);}
 }if(!n)return 0;
 if(t.isBuilding){const f=get(s,t,'tunnelGuard');if(f&&n>=t.health+t.shield){drop(t,'tunnelGuard');return n-1;}}
 for(const a of Object.values(s.units).filter(a=>crew(a)&&a.team===t.team&&adj(a.position,t.position)&&['bramble','oak'].includes(a.characterId))){
 const q=get(s,a,'order'),p=q?.p,id=p?.id,v=rec(p,s),h=sup(p,s),guard=get(s,a,'guardOffer');
 const loss=n>Math.min(Math.max(n-pierce,0),t.shield||0)+(t.pressureDressing?1:0);
 if(id==='oak.3.b'&&crew(t)&&loss&&!visited(s,a,id)&&t===v&&a.shield>t.shield&&a.shield+(t.pressureDressing?1:0)<=3&&t.shield+(a.pressureDressing?1:0)<=3){spend(s,a,id);[a.shield,t.shield]=[t.shield,a.shield];useOrder(s,a,p);}
 if(a.armorUsedTurn===s.globalTurn)continue;
 const protect=(id==='bramble.1.b'&&crew(t)&&t===v&&loss)||(id==='bramble.2.a'&&t.isBuilding&&t.id===p.targetId)||(['oak.1.a','oak.2.a'].includes(id)&&same(a.position,q.anchor)&&crew(t)&&(t===v||id==='oak.2.a'&&h!==v&&h===t))||(guard&&s.globalTurn>=(guard.from??0)&&guard.ids.includes(t.id));
 if(protect){a.armorUsedTurn=s.globalTurn;if(guard&&guard.ids.includes(t.id))drop(a,'guardOffer');else if(q)useOrder(s,a,p);return Math.max(0,n-(id==='bramble.1.b'?1:o.armor(a)));}
 }return n;}
export function beforeForcedStep(s,t,step,isLast,o){if(!crew(t))return false;
 const f=get(s,t,'trailGuard');if(f){drop(t,'trailGuard');return true;}const q=order(s,t);
 if(q?.id==='oak.1.b'&&t.armorUsedTurn!==s.globalTurn&&same(t.position,get(s,t,'order').anchor)){t.armorUsedTurn=s.globalTurn;useOrder(s,t,q);return true;}
 if(isLast)for(const a of nearby(s,t,t.position)){const p=order(s,a);if(p?.id==='bramble.3.b'&&p.targetId===t.id&&a.armorUsedTurn!==s.globalTurn&&!visited(s,a,p.id)){a.armorUsedTurn=s.globalTurn;spend(s,a,p.id);useOrder(s,a,p);return true;}}return false;}
export function canSwap(s,a,b,o){if(a.team===b.team){req(mayWalk(s,a)&&mayWalk(s,b),'a standing guard cannot volunteer to swap');return true;}req(mayWalk(s,a),'a standing guard cannot volunteer to swap');const p=order(s,b);if(p?.id==='oak.1.b'&&b.armorUsedTurn!==s.globalTurn&&!mayWalk(s,b)){b.armorUsedTurn=s.globalTurn;useOrder(s,b,p);o.log('brambleForcedGuard',{unitId:b.id});return false;}const f=get(s,b,'trailGuard');if(f){drop(b,'trailGuard');o.log('brambleForcedGuard',{unitId:b.id});return false;}return true;}
function declined(s){const c=transient.get(s);if(c)c.used=true;return true;}
export function mayWalk(s,u){const q=get(s,u,'order');return q?.p?.id!=='oak.1.b'||!same(u.position,q.anchor);}
export function onTravel(s,a,b,exit,from,n,o){if(!crew(a)||b.kind!=='tunnel')return false;const keeper=s.units[a.team+':waykeeper'],f=get(s,keeper,'tunnelParcel');
 if(crew(keeper)&&keeper!==a&&f?.id===a.id&&f.exit===exit.id&&!get(s,a,'burrowGuard')){drop(keeper,'tunnelParcel');box(s,a,'burrowGuard',{n:f.n},oppDur(s,a));}
 const p=choice(s,a),id=p?.id,v=rec(p,s),h=src(p,s);
 if(a.characterId==='waykeeper'&&hooks(a,'waykeeper.3.a'))box(s,a,'dreyExit',{hex:cp(exit.position)});
 if(!p)return false;let spent=false;
 if(id==='waykeeper.1.a'||id==='waykeeper.1.b'){req(n>0&&allies(s,a).includes(v)&&room(v)&&adj(v.position,id==='waykeeper.1.a'?a.position:b.position),'eligible crew needed near correct side');o.shield(v,n);spent=true;}
 else if(id==='waykeeper.2.a'){const protect=s.buildings?.[p.targetId]||exit;req(n>0&&protect?.team===a.team&&protect.kind==='tunnel'&&o.active(protect)&&adj(a.position,protect.position)&&!get(s,protect,'tunnelGuard'),'needs active adjacent entrance without a guard');box(s,protect,'tunnelGuard',{n:1},oppDur(s,a));spent=true;}
 else if(id==='waykeeper.2.b'){req(n>0&&allies(s,a).includes(v)&&!get(s,a,'tunnelParcel'),'nominate a future traveler for the paid shield');box(s,a,'tunnelParcel',{id:v.id,exit:exit.id,n},s.globalTurn+2);spent=true;}
 else if(id==='waykeeper.3.b'){req(allies(s,a).includes(v)&&allies(s,a).includes(h)&&adj(v.position,b.position)&&adj(h.position,exit.position)&&wounded(v,o),'need wounded entrance recipient and existing exit shield');transfer(s,h,v,1,o);spend(s,a,id);}
 else if(id==='burrow.2.b'){req(nearby(s,a,b.position).includes(v),'need entrance guard');transfer(s,a,v,1,o);}
 else return false;fx(s,a,id,p);return spent;}
export function buildOrigin(s,a,definition,p,o){const x=choice(s,a),f=get(s,a,'dreyExit');if(x?.id!=='waykeeper.3.a'||definition!=='decoy_drey')return a.position;req(f&&o.los(f.hex,p),'no visible exit origin');fx(s,a,x.id,x);return f.hex;}
export function altSight(s,a,t,def,range,o){if(!crew(a)||!t?.position)return false;const p=choice(s,a),id=p?.id,normal=d(a.position,t.position)<=range,hidden=!o.los(a.position,t.position),h=sup(p,s);
 const from=(v)=>crew(v)&&v.team===a.team&&o.los(v.position,t.position);
 const tmp=transient.get(s);if(tmp?.c?.brambleSight&&def==='basic_jab'&&normal&&hidden){const b=s.units[tmp.c.brambleSight],q=get(s,b,'sightPeg');req(crew(b)&&b.team===a.team&&q&&o.los(q.hex,t.position),'no usable sight peg');drop(b,'sightPeg');tmp.sightUsed=true;return true;}
 if(id==='flint.3.b'&&def==='basic_jab'&&normal&&hidden){const prev=s.units[p.sourceId],m=get(s,prev,'paidDeparture');req(allies(s,a).includes(prev)&&h!==prev&&nearby(s,a,t.position).includes(h)&&m?.watched?.includes(t.id)&&adj(m.hex,t.position)&&!adj(prev.position,t.position)&&o.los(prev.position,t.position),'needs a genuine moved spotter plus real replacement');spend(s,a,id);fx(s,a,id,p);return true;}
 if(id==='kingnut.3.a'&&def==='sig_kingnut_decree'){const v=s.units[get(s,a,'escort')?.id];req(from(v)&&adj(v.position,t.position)&&crew(t),'escort must see adjacent recipient');drop(a,'escort');fx(s,a,id,p);return true;}
 if(!normal||!hidden)return false;
 if(id==='flint.1.a'||id==='flint.2.a'||id==='flint.3.a'&&def==='sig_flint_slingshot'){if(!['basic_jab','sig_flint_slingshot'].includes(def))return false;req(from(h)&&(id==='flint.2.a'?nearby(s,a,a.position).includes(h)&&o.rooted(a)&&a.bramble?.rootShot!==s.globalTurn:nearby(s,a,t.position).includes(h)),'illegal spotter');if(id==='flint.2.a')mem(a).rootShot=s.globalTurn;const tr=transient.get(s);if(tr&&def==='sig_flint_slingshot')tr.spotted=t.id;fx(s,a,id,p);return true;}
 if(def==='sig_scout_signal'&&['scout.1.a','scout.3.a'].includes(id)){const z=get(s,a,'lookout'),v=s.units[z?.id];if(id==='scout.3.a'){req(crew(v)&&allies(s,a).includes(h)&&h.id!==v.id&&adj(h.position,v.position)&&from(h),'need second spotter next to surviving lookout');}else req(from(v),'no surviving lookout');drop(a,'lookout');fx(s,a,id,p);return true;}
 const borrowed=get(s,a,'lentSight');if(borrowed&&from(s.units[borrowed.id])){drop(a,'lentSight');return true;}
 if(def==='basic_jab'){const z=get(s,a,'shotOrigin')||get(s,a,'angle');if(z?.hex&&(!z.target||z.target===t.id)&&o.los(z.hex,t.position)){if(get(s,a,'shotOrigin'))drop(a,'shotOrigin');return true;}
 }
 return false;}
export function op(s,a,t,def,name,n,origin,command,o){const p=choice(s,a),id=p?.id,v=rec(p,s),h=sup(p,s);
 if(!mayWalk(s,a)&&['swap','blink','move'].includes(name))throw Error('Bramble: Oak has committed to standing guard');
 if(def==='sig_flint_slingshot'&&name==='hit'&&hooks(a,'flint.3.a')&&transient.get(s)?.spotted===t?.id){box(s,a,'flintSignal',{id:t.id});}
 if(hooks(a,'kingnut.3.b')&&def==='sig_kingnut_decree'&&name==='power'&&crew(t)&&n>0&&(t.power||0)<n&&!p){box(s,t,'royalBonus',{king:a.id,n:n-(t.power||0)});}
 if(!p)return false;
 if(def==='sig_pip_scamper'&&name==='move'&&id==='pip.3.a'){const helper=command.path?.slice(0,-1).map(q=>o.at(q)).find(x=>crew(x)&&x.team===a.team&&x.id!==a.id);req(helper&&adj(helper.position,p.hex)&&o.free(p.hex),'need actual crossed helper and free neighboring waypoint');o.walk(a,command.path,n,true);req(crew(a)&&!same(a.position,p.hex),'no future return route');box(s,a,'waypoint',{id:helper.id,hex:cp(p.hex)});}
 else if(def==='sig_willow_trail'&&name==='readyMove'&&id==='willow.3.a'){const f=get(s,a,'trailhead');req(f&&f.id===t.id&&o.canReady(t),'need real spent Move and recorded patient trailhead');o.ready(t);box(s,t,'returnPath',{id:a.id,hex:cp(f.hex)});}
 else if(def==='sig_maple_trade'&&name==='swap'&&id==='maple.3.a'){req(crew(t)&&t.team!==a.team&&(!o.carrier(a)&&!o.carrier(t)||adj(a.position,t.position)),'need legal enemy swap');const old=cp(a.position);if(!o.swap(a,t))return declined(s);if(crew(a))box(s,a,'mapleHome',{hex:old});}
 else if(def==='sig_hazel_harvest'&&name==='heal'&&id==='hazel.3.a'){const v=s.units[get(s,a,'reserve')?.id];req(crew(t)&&v?.id!==t.id&&wounded(v,o)&&n>o.max(t)-t.health,'no Harvest overflow or eligible reserve');o.heal(t,n);o.heal(v,1);drop(a,'reserve');}
 else if(def==='sig_bramble_wall'&&name==='shield'&&id==='bramble.3.a'){req(room(t)&&t.id!==a.id&&t.team===a.team,'needs eligible shield recipient');o.shield(t,n);box(s,a,'guardOffer',{ids:[t.id]},s.globalTurn+1);}
 else if(def==='sig_tuck_rob'&&name==='stealShield'&&id==='tuck.3.a'){const f=get(s,a,'callingCard');req(f&&t.shield>0&&o.canStep(a,p.hex)&&d(p.hex,f.hex)<d(a.position,f.hex),'robbery and legal retreat toward card required');t.shield-=Math.min(n,t.shield);drop(a,'callingCard');o.walk(a,[p.hex],1);}
 else if(def==='sig_willow_trail'&&name==='shield'&&id==='willow.1.a'){const f=get(s,a,'trailhead');req(f&&f.id===t.id&&crew(t),'need Willow’s healed patient');box(s,t,'trailGuardPending',{hex:f.hex});}
 else if(def==='sig_burrow_tunnel'&&name==='shield'&&id==='burrow.3.a'){const f=get(s,a,'burrowEntrance');req(f&&same(a.position,f.hex)&&nearby(s,a,origin).includes(v)&&room(v),'Hop must land on marked entrance');o.shield(v,n);}
 else if(def==='sig_oak_shelter'&&name==='teamShield'&&id==='oak.3.a'){req(nearby(s,a,a.position).includes(v)&&room(v),'choose sheltered crew with shield capacity');for(const x of Object.values(s.units).filter(x=>x.team===a.team&&x.position&&d(x.position,a.position)<=1))o.printShield(x,n);box(s,a,'guardOffer',{ids:[v.id]},s.globalTurn+1);}
 else if(def==='sig_scout_signal'&&name==='mark'&&id==='scout.3.b'){const z=get(s,a,'lookout'),look=s.units[z?.id];req(crew(look)&&crew(t)&&allies(s,a).includes(v)&&look.id!==v.id&&adj(v.position,t.position)&&adj(look.position,t.position)&&v.position.q+look.position.q===2*t.position.q&&v.position.r+look.position.r===2*t.position.r,'opposite flanks required');spend(s,a,id);drop(a,'lookout');box(s,v,'lentSight',{id:look.id},oppDur(s,a));o.mark(t,a.team);}
 else if(def==='sig_nib_cache'&&name==='shield'&&['nib.1.a','nib.2.a','nib.3.a'].includes(id)){const x=s.units[get(s,a,'cacheSupport')?.id];req(crew(x)&&x.team===a.team,'missing real pack supporter');if(id==='nib.1.a'){req(room(x),'recipient full');o.shield(x,n);}else if(id==='nib.2.a'){req(room(x)&&!get(s,a,'nibCache')&&o.free(p.hex)&&adj(x.position,p.hex),'choose a free cache cell beside supporter');box(s,a,'nibCache',{id:x.id,hex:cp(p.hex),n},oppDur(s,a));}else{req(!get(s,a,'nibCache')&&adj(x.position,p.hex)&&o.free(p.hex),'needs empty neighboring cache cell');box(s,a,'nibCache',{hex:cp(p.hex),n},oppDur(s,a));}drop(a,'cacheSupport');}
 else if(def==='sig_maple_trade'&&name==='swap'&&id==='maple.3.b'){req(crew(t)&&t.team!==a.team&&!!t.mark!==!!a.mark,'exactly one swap participant must have a Mark');req(!visited(s,a,id),'already used this match');const x=a.mark&&{...a.mark},y=t.mark&&{...t.mark};if(!o.swap(a,t))return declined(s);spend(s,a,id);if(crew(a))a.mark=y;if(crew(t))t.mark=x;}
 else if(def==='sig_kingnut_decree'&&name==='power'&&id==='kingnut.1.a'){const x=s.units[get(s,a,'escort')?.id];req(crew(x)&&x.id!==t.id&&x.team===a.team&&(x.power||0)<n,'must give normal bonus to a distinct escort with room');const gain=n-(x.power||0);x.power=Math.max(x.power||0,n);if(hooks(a,'kingnut.3.b'))box(s,x,'royalBonus',{king:a.id,n:gain});drop(a,'escort');}
 else return false;fx(s,a,id,p);return true;}
export function incomingFlank(s,u,t){for(const a of allies(s,u)){const f=get(s,a,'flintSignal');if(f?.id===t.id&&packers.has(u.characterId)){drop(a,'flintSignal');return true;}}return false;}
export function onKnockout(s,u){if(u?.bramble)delete u.bramble;for(const v of Object.values(s.units)){if(!v.bramble)continue;for(const [k,x] of Object.entries(v.bramble))if(x&&typeof x==='object'&&[x.id,x.source,x.target].includes(u.id))delete v.bramble[k];}}
// Record only a completed ordinary paired trip, independently of the two
// construction cards' own travel perks. A spent mastery never creates a new receipt.
export function recordTunnelTrip(s,u,b,exit,hex,o){if(crew(u)&&hooks(u,'burrow.3.b')&&!visited(s,u,'burrow.3.b')&&b.kind==='tunnel'&&exit.kind==='tunnel'&&s.buildings?.[b.id]&&s.buildings?.[exit.id]&&o.active(b)&&o.active(exit)&&same(u.position,hex))box(s,u,'tunnelEnds',{entry:b.id,exit:exit.id,earnedAt:s.globalTurn},s.globalTurn+2);}
export function altTravel(s,u,b,exit,hex,o,stockGuide=false){const p=choice(s,u),f=get(s,u,'tunnelEnds');if(p?.id!=='burrow.3.b'||visited(s,u,p.id)||!f||s.globalTurn!==f.earnedAt+2||f.exit!==b.id||f.entry!==exit.id||b.kind!=='tunnel'||exit.kind!=='tunnel'||!adj(hex,b.position)||adj(hex,exit.position)||same(hex,u.position)||stockGuide)return false;return o.free(hex);}
export function consumeAltTravel(s,u){const p=choice(s,u);spend(s,u,p.id);drop(u,'tunnelEnds');fx(s,u,p.id,p);}
export function sweep(s){for(const u of [...Object.values(s.units),...Object.values(s.buildings||{})])if(u.bramble)for(const [k,v] of Object.entries(u.bramble))if(v&&typeof v==='object'&&v.until<s.globalTurn)delete u.bramble[k];}
// Candidate generation is opt-in: regular bot search keeps its historical branching factor.
// Every candidate is passed through apply(), so the server, bots, UI, and replay share legality.
const moveOpts={
 'pip.1.a':'t','pip.1.b':'','pip.2.a':'','pip.2.b':'st','pip.3.b':'','maple.1.a':'t','maple.1.b':'t','maple.2.a':'','maple.2.b':'t','burrow.1.a':'','burrow.1.b':'','burrow.2.a':'t','dart.1.a':'','dart.1.b':'','dart.2.a':'t','dart.2.b':'','dart.3.a':'t','dart.3.b':'','tuck.3.b':'t'
};
const jabOpts={
 'flint.1.a':'h','flint.1.b':'h','flint.2.a':'h','flint.2.b':'h','flint.3.b':'sh','scout.1.a':'h','scout.1.b':'','scout.2.a':'h','scout.2.b':'e','scout.3.a':'h','scout.3.b':'h','nib.1.a':'h','nib.1.b':'','nib.2.a':'h','nib.2.b':'h','nib.3.a':'h','nib.3.b':'ht','kingnut.1.a':'h','kingnut.1.b':'h','kingnut.2.a':'ht','kingnut.2.b':'t','kingnut.3.a':'h','scrapper.1.a':'h','scrapper.1.b':'h','scrapper.2.a':'h','scrapper.2.b':'hx','scrapper.3.a':'h','scrapper.3.b':'ht','tuck.1.a':'','tuck.1.b':'','tuck.2.a':'','tuck.2.b':''
};
const spellOpts={
 'pip.3.a':'x','hazel.3.a':'','bramble.3.a':'','flint.1.a':'h','flint.2.a':'h','flint.3.a':'h','tuck.3.a':'x','willow.1.a':'','willow.3.a':'','scout.1.a':'','scout.3.a':'h','scout.3.b':'t','burrow.3.a':'t','oak.3.a':'t','nib.1.a':'','nib.2.a':'x','nib.3.a':'x','maple.3.a':'','maple.3.b':'','kingnut.1.a':'','kingnut.3.a':'','waykeeper.3.a':''
};
const travelOpts={'waykeeper.1.a':'t','waykeeper.1.b':'t','waykeeper.2.a':'','waykeeper.2.b':'t','waykeeper.3.b':'st','burrow.2.b':'t','burrow.3.b':''};
const endOpts={'hazel.1.a':'th','hazel.1.b':'','hazel.2.a':'t','hazel.2.b':'','hazel.3.b':'t','willow.1.b':'','willow.2.a':'','willow.2.b':'','willow.3.b':'','bramble.1.a':'t','bramble.1.b':'t','bramble.2.a':'b','bramble.3.b':'t','oak.1.a':'t','oak.1.b':'','oak.2.a':'th','oak.2.b':'t','oak.3.b':'t'};
export const brambleIds=Object.freeze([...new Set([...Object.keys(moveOpts),...Object.keys(jabOpts),...Object.keys(spellOpts),...Object.keys(travelOpts),...Object.keys(endOpts),'bramble.2.b','kingnut.3.b'])].sort());
export const brambleCopy=Object.freeze({
 'willow.1.a':"When Mender heals a crew ally, remember that patient’s hex through the end of this turn. Safe Trail can forgo its printed shield on that patient. Returning to the trailhead this turn grants one guard against forced movement, lasting only until the end of the immediately following opposing turn or until consumed. No additional Move refresh.",
 'pip.3.a':"During Scamper, place a return waypoint next to the first crew actually crossed. On Pip’s next paid Move this turn, that crew can be crossed once on the way to this exact free waypoint. Normal range and cost.",
 'scout.3.a':"After a pack hit, name the supporting crew as lookout. On the next Trail Signs, another crew adjacent to that surviving lookout can provide sight to a hidden target still in Scout’s normal range. One draw, one signal.",
 'flint.2.a':"While rooted, Flint’s first otherwise hidden shot this turn may use the sight of a crew beside Flint. The root stays, and only a real flank adds damage.",
 'flint.3.b':"Once per match, a crew that actually moved away from a foe’s flank this turn may still provide sight for Flint’s paid Jab if a new crew is now flanking that foe. Retain Flint’s range.",
 'willow.3.a':"Record the healed patient’s trailhead. After Safe Trail refreshes a spent Move, that patient may cross Willow once on its paid return path to that exact cell. Normal range; no free steps.",
 'kingnut.2.a':"Appoint a real flank supporter as escort. If that escort flanks a foe that injured a crew ally this turn, Kingnut may divert the pack bonus into one shield for that injured ally.",
 'kingnut.3.b':"Once per match, a crew with unspent Royal Decree power may pass that power to another unboosted crew when their paid Move brings them adjacent. The original crew loses that power.",
 'dart.2.b':"Trade long-Move piercing for a retreat plan. After a real Move refresh, pay for a one-hex retreat to the last vacated cell. Dart’s next paid Jab may use its pre-retreat sight, within normal range.",
 'dart.3.a':"After a long Move, name a partner beside your retreat cell. A real Move refresh and paid retreat transfer the unused shield bypass to that partner’s next paid basic Jab, never to both.",
 'maple.3.a':"After Switcheroo your next paid Move may cross one adjacent friendly midcell to finish one hex closer to Maple’s previous cell. Normal move budget; never end on crew.",
 'waykeeper.2.b':"At a tunnel exit, reserve Waykeeper’s earned exit shield for a named friendly crew. If they use that same exit by your next turn, their first incoming hit uses the reserved shield. No extra shield is created.",
 'burrow.3.b':"Once per match, on Burrow’s next turn after a completed tunnel trip, return using the same two active entrances. Land on a free hex beside the current (near-side) entrance that an ordinary return trip cannot reach. Costs one energy and one Move.",
 'nib.2.a':"After a pack hit, mark the actual supporter. Secret Cache may set one cache on a free hex beside that crew. They may collect it by entering, or just before they take a hit. One stored shield budget.",
 'flint.1.b':"Instead of Flint’s pack damage, bank it for the assisting crew’s next paid basic Jab this turn."
});
export const brambleBindings=Object.freeze(Object.fromEntries(brambleIds.map(id=>[id,{hook:'brambleCrew.'+id,...(brambleCopy[id]?{summary:brambleCopy[id]}:{})}])));
function params(s,a,shape,allCells){
 let ps=[{}],vs=allies(s,a);for(const l of shape){let vals,key;
 if(l==='x'){vals=allCells;key='hex';}else if(l==='b'){vals=Object.values(s.buildings||{}).filter(v=>v.position&&v.team===a.team).map(v=>v.id);key='targetId';}
 else if(l==='e'){vals=Object.values(s.units).filter(v=>crew(v)&&v.team!==a.team&&adj(a.position,v.position)).map(v=>v.id);key='targetId';}
 else {vals=vs.map(v=>v.id);key=l==='h'?'helperId':l==='s'?'sourceId':'targetId';}
 ps=ps.flatMap(p=>vals.filter(v=>typeof v!=='string'||!Object.values(p).includes(v)).map(v=>({...p,[key]:v})));}return ps;}
export function candidates(s,cmd,allCells){enumerationWork('generate');if(!s.collectionRules||cmd.crewEvolution||cmd.bramblePass||cmd.brambleSight||cmd.brambleOrders)return [];const a=s.units[cmd.actorId],out=[];
 if(cmd.type==='end'){for(const u of Object.values(s.units).filter(u=>(enumerationWork('scan'),crew(u)&&u.team===s.activeTeam))){enumerationWork('scan');for(const [id,sh] of Object.entries(endOpts)){enumerationWork('scan');if(!hooks(u,id))continue;for(const p of params(s,u,sh,[])){enumerationWork('scan');out.push({...cmd,brambleOrders:[{actorId:u.id,choice:{id,...p}}]});}}}return out;}
 if(!crew(a)||a.team!==s.activeTeam)return out;
 const kind=cmd.type==='basic'?cmd.action:cmd.type;
 if(kind==='step'){const k=s.units[a.team+':kingnut'];if(hooks(k,'kingnut.3.b')&&!visited(s,k,'kingnut.3.b'))for(const other of allies(s,a)){enumerationWork('scan');for(const [from,to] of [[a,other],[other,a]]){enumerationWork('scan');if(get(s,from,'royalBonus')&&from.power>0&&!to.power)out.push({...cmd,bramblePass:{from:from.id,to:to.id}});}}}
 if(kind==='jab')for(const u of Object.values(s.units).filter(v=>(enumerationWork('scan'),crew(v)&&v.team===a.team&&get(s,v,'sightPeg')))){enumerationWork('scan');out.push({...cmd,brambleSight:u.id});}
 const spec={step:moveOpts,jab:jabOpts,travel:travelOpts,play:spellOpts}[kind];if(!spec)return out;
 if(kind==='play'&&!(s.cardInstances[cmd.cardId]?.definitionId||'').startsWith('sig_'+a.characterId+'_'))return out;
 for(const [id,sh] of Object.entries(spec)){enumerationWork('scan');if(!hooks(a,id))continue;for(const p of params(s,a,sh,allCells)){enumerationWork('scan');out.push({...cmd,crewEvolution:{id,...p}});}}return out;
}
export function canCrossPath(s,u){return !!(get(s,u,'waypoint')||get(s,u,'returnPath')||get(s,u,'mapleHome')||allies(s,u).some(v=>hooks(v,'burrow.1.a')&&get(s,v,'burrowEntrance')));}
export function hasDreyOrigin(s,u){return !!(hooks(u,'waykeeper.3.a')&&get(s,u,'dreyExit'));}
export function escortReach(s,u,t){const escort=s.units[get(s,u,'escort')?.id];return !!(hooks(u,'kingnut.3.a')&&crew(escort)&&crew(t)&&t.team===u.team&&adj(t.position,escort.position));}
