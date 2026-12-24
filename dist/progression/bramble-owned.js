import {enumerationWork} from '../search-enumeration.js';
// Signature choices trade the printed packet or movement, not an additional attack.
// Orders carry IDs and destinations only. Amounts, effects, provenance and expiry are engine-owned.
const cards={
 sig_pip_scamper:['spring','lead','relay','trail','catch','exchange'],
 sig_willow_trail:['pass',null,'reserveMove','shed','splitMove','boots'],
 sig_burrow_tunnel:['pocket','entrance','pocketPaid','tunnelPair','seal','return'],
 sig_oak_shelter:[null,'canopy','buildingWard','leaf','rotate','oakSwap'],
 sig_maple_trade:['fair','armorExchange','hostage','switchback','roundTrip','deferSwap'],
 sig_kingnut_decree:['errand','royalGuard','reserveJab','flank','crown','ambush'],
 sig_hazel_harvest:[null,'wash','delayHeal','basket','reclaim','ration'],
 sig_bramble_wall:['fence','brace','ward','rewoven','hedge','thorn'],
 sig_flint_slingshot:['bank','spotMark','stripMark','armorStone','pinStep','parting'],
 sig_tuck_rob:['share','slate','shieldless','purse','getaway','wanted'],
 sig_scout_signal:['drawPick','stack','approach','beacon','lookout','insight'],
 sig_nib_cache:['stash','acorn','bait','cacheDrop','delivery','cleanClaim'],
};
const shape={spring:'vp',lead:'vlp',relay:'vlp',trail:'l',catch:'vl',exchange:'vl',pass:'t',reserveMove:'t',shed:'t',splitMove:'tv',boots:'tv',pocket:'v',entrance:'p',pocketPaid:'v',tunnelPair:'v',seal:'vp',return:'p',canopy:'',buildingWard:'tb',leaf:'t',rotate:'tv',oakSwap:'t',fair:'t',armorExchange:'t',hostage:'tv',switchback:'t',roundTrip:'t',deferSwap:'t',errand:'t',royalGuard:'t',reserveJab:'t',flank:'tv',crown:'tv',ambush:'tw',wash:'t',delayHeal:'t',basket:'bt',reclaim:'tv',ration:'t',fence:'tv',brace:'t',ward:'tv',rewoven:'tv',hedge:'tp',thorn:'t',bank:'tv',spotMark:'tv',stripMark:'tv',armorStone:'t',pinStep:'tvp',parting:'t',share:'tv',slate:'t',shieldless:'t',purse:'tp',getaway:'tx',wanted:'t',drawPick:'ti',stack:'t',approach:'vp',beacon:'tv',lookout:'vp',insight:'t',stash:'',acorn:'v',bait:'vp',cacheDrop:'bp',delivery:'vp',cleanClaim:'v'};
export const bindings={};for(const [d,ks]of Object.entries(cards))ks.forEach((k,i)=>{if(k)bindings[d+'.'+(1+(i>>1))+'.'+'ab'[i%2]]={hook:'brambleOwned.'+d+'.'+k};});
const playText={
 'sig_pip_scamper.1.a':'Spend two Scamper steps to spring off an adjacent ally over an adjacent crate onto the first empty hex directly beyond it. Not while carrying.',
 'sig_pip_scamper.3.a':'After a paid Move gained Pip a shield, move up to the printed allowance minus one. Give that actual shield to an adjacent crew; it can spend the prepaid final step before leaving its current cell or ending the turn.',
 'sig_hazel_harvest.3.a':'Reserve the printed heal for a friendly patient’s next health hit. Use Hazel’s actual nearby reserve, or her most-wounded eligible neighbor if none was recorded. If unused at next own turn and still beside Hazel, the reserve receives exactly one point instead.',
 'sig_bramble_wall.3.a':'Nominate one open hex between Bramble and the patient: the first enemy crew walking through must end that path there. No shield, one use, expires at next own turn.',
 'sig_flint_slingshot.3.a':'When a real flanker can spot an otherwise hidden enemy within normal range, give up the shot so that spotter takes one legal adjacent step instead.',
 'sig_tuck_rob.3.a':'After a real basic knockout opens follow-through, retire that opportunity for a Mark against a shieldless crew, or retreat one legal step away instead. No theft or free strike.',
 'sig_tuck_rob.3.b':'Instead of attempting to steal from adjacent shieldless crew, set one sight anchor on its hex for Tuck’s next otherwise blocked basic Jab or paid single-target damage card within normal range. Expires next own turn.',
 'sig_scout_signal.3.a':'After a real pack hit, set a visible single-use Trail Sign next to its lookout instead of marking or drawing. If left untriggered when your next turn starts, its surviving lookout gains one shield if still beside it.',
 'sig_scout_signal.2.b':'Mark an already marked foe, reveal the current top card without moving it, and grant one shield to a friendly crew next to that foe. No draw.',
 'sig_burrow_tunnel.3.a':'After a real Runner Move left an entrance, blink normally and seal that entrance into a one-use shield for a named ally within two hexes of it. No personal shield, no repeat claim.',
 'sig_burrow_tunnel.3.b':'Blink without gaining shield. From the landing you may pay for one legal one-step retreat using your own unspent Move this turn.',
 'sig_maple_trade.3.b':'Mark a neighboring enemy and reserve this swap instead of swapping now. Its next legal paid Move before your next turn is replaced by the swap only if both remain adjacent and mobile; otherwise the Move proceeds normally.',
 'sig_kingnut_decree.3.b':'Prepay one extra energy for a newly refreshed Jab, naming an enemy next to its attacker. If it starts a legal Move before your next turn, the stationary attacker spends the stored empowered hit. Otherwise the prepaid Jab expires.',
};for(const [id,summary] of Object.entries(playText))bindings[id].summary=summary;
export const supports=d=>Object.hasOwn(cards,d);
const alive=u=>!!u?.position&&u.health>0,crew=u=>alive(u)&&!u.isGeneral&&!u.isBuilding;
const dist=(p,q)=>p&&q?Math.max(Math.abs(p.q-q.q),Math.abs(p.r-q.r),Math.abs(p.q+p.r-q.q-q.r)):Infinity;
const eq=(p,q)=>dist(p,q)===0,adj=(a,b)=>dist(a?.position,b?.position)===1,point=p=>!!p&&Object.keys(p).length===2&&Number.isSafeInteger(p.q)&&Number.isSafeInteger(p.r);
const fail=(v,m)=>{if(!v)throw Error('Bramble signature: '+m);};const cap=u=>3-(u.pressureDressing?1:0);
const fresh=(s,u,k)=>{const z=u?.bown?.[k];return z&&z.until>=s.globalTurn&&z.life===u.deployments?z:null;};
const put=(s,u,k,data={},extra=0)=>(u.bown??={})[k]={...data,...(u.deployments===undefined?{}:{life:u.deployments}),until:s.globalTurn+extra};
const spend=(u,k)=>{if(u?.bown)delete u.bown[k];};const opp=(s,a)=>s.activeTeam===a.team?1:0;
const own=(s,a)=>Object.values(s.units).filter(v=>crew(v)&&v.team===a.team);
const visible=(a,t,r,h)=>alive(t)&&dist(a.position,t.position)<=r&&h.los(a.position,t.position);
const eligible=(c,k)=>cards[c?.definitionId]?.includes(k)&&!!c.training?.hooks?.['brambleOwned.'+c.definitionId+'.'+k];
const amt=(e,kind)=>e.ops.find(v=>v.type===kind)?.amount||0;
function marker(s,a,k,p,n,who,side=a.team,more={}){fail(!s.bownFields?.some(m=>eq(m.p,p)),'cell already has a signature marker');(s.bownFields??=[]).push({kind:k,p:{...p},n,who,side,owner:a.id,life:a.deployments,until:s.globalTurn+opp(s,a),...more});}
function swapShields(u,v){fail(u!==v&&u.shield!==v.shield&&u.shield<=cap(v)&&v.shield<=cap(u),'need different transferable shield totals');[u.shield,v.shield]=[v.shield,u.shield];}
const rawPair=(s,a,t,v)=>crew(v)&&v.team===a.team&&v!==t;
function* records(s,a,c,e,h){enumerationWork('generate');
 const friends=own(s,a),all=h.entities(),foes=all.filter(v=>(enumerationWork('scan'),v.team!==a.team&&alive(v)));
 for(const k of cards[c?.definitionId]||[]){enumerationWork('scan');if(k&&eligible(c,k)){
  const ys=shape[k];const primary=e.target==='enemy'?foes:friends;
  function* each(i,o){if(i===ys.length){yield o;return;}const ch=ys[i];let vs;
   if(ch==='t')vs=primary.map(v=>(enumerationWork('scan'),v.id));
   if(ch==='v')vs=friends.map(v=>(enumerationWork('scan'),v.id));
   if(ch==='b')vs=h.buildings(a.team).filter(b=>(enumerationWork('scan'),h.active(b))).map(v=>(enumerationWork('scan'),v.id));
   if(ch==='w')vs=foes.filter(crew).map(v=>(enumerationWork('scan'),v.id));if(ch==='l')vs=[[],...h.pathList(a,Math.max(0,amt(e,'move')-1),true)];if(ch==='i')vs=[0,1];if(ch==='x')vs=[null,...h.neighbors(a.position).filter(p=>(enumerationWork('scan'),h.canStep(a,p)))];
   if(ch==='p'){const center=k==='purse'?h.byId(o.t)?.position:k==='hedge'?a.position:o.v?h.byId(o.v)?.position:o.b?h.byId(o.b)?.position:a.position;vs=center?h.neighbors(center).filter(p=>(enumerationWork('scan'),h.free(p))):[];if(k==='spring'){const v=s.units[o.v];vs=h.neighbors(v.position).filter(p=>(enumerationWork('scan'),!h.off(p)&&h.blocked(p))).map(p=>((enumerationWork('scan'),{q:2*p.q-v.position.q,r:2*p.r-v.position.r}))).filter(p=>(enumerationWork('scan'),h.free(p)));}if(['entrance','seal','return'].includes(k))vs=h.cells().filter(p=>(enumerationWork('scan'),h.free(p)&&dist(a.position,p)>0&&dist(a.position,p)<=e.range));if(k==='hedge')vs=h.cells().filter(p=>(enumerationWork('scan'),h.free(p)&&dist(a.position,p)<e.range));}
   for(const x of vs||[]){enumerationWork('scan');yield*each(i+1,{...o,[ch]:x});}
  }yield*each(0,{k});
 }}}
export function* options(s,a,c,e,h){enumerationWork('generate');for(const order of records(s,a,c,e,h)){enumerationWork('scan');yield {bown:order};}}
function packet(s,u,k,d,n,h){fail(!fresh(s,u,k),'already reserved');put(s,u,k,d,n);}
function accompanied(s,a,v){return crew(v)&&v.team===a.team&&v!==a&&fresh(s,a,'lastPack')?.ids.includes(v.id);}
export function receipt(s,u,k,x,extra=0){if(!crew(u)||!u.bownTracked)return;put(s,u,k,x,extra);}
export function pack(s,a,t,n){if(n>0&&crew(a)){const ids=own(s,a).filter(v=>v!==a&&adj(v,t)).map(v=>v.id);if(ids.length)receipt(s,a,'lastPack',{ids,target:t.id},1);}}
export function start(s){if(s.bownFields)s.bownFields=s.bownFields.filter(z=>z.until>=s.globalTurn);for(const u of Object.values(s.units))if(u.bown)for(const k of Object.keys(u.bown))if(!fresh(s,u,k))spend(u,k);}
export function cast(s,a,c,e,q,h){const k=q?.k;fail(crew(a)&&supports(c?.definitionId)&&eligible(c,k),'unequipped choice');const keys=shape[k];for(const ch of ['b','t','v','w'])if(q[ch]!==undefined)fail(typeof q[ch]==='string','invalid unit/structure id');fail(typeof keys==='string'&&q&&Object.keys(q).length===1+keys.length&&[...keys].every(ch=>Object.hasOwn(q,ch)),'invalid parameters');for(const ch of ['p','x'])if(q[ch]!=null)fail(point(q[ch]),'invalid coordinate');const t=h.byId(q.t),v=s.units[q.v],b=s.buildings[q.b],p=q.p,n=e.ops[0].amount||1,range=e.range,side=(z)=>crew(z)&&z.team===a.team,other=z=>alive(z)&&z.team!==a.team,seen=(z,origin=a)=>visible(origin,z,range,h)&&(!z.isGeneral||z.team===a.team||dist(a.position,z.position)<=2),same=z=>side(z)&&seen(z),en=z=>other(z)&&seen(z),hurt=z=>side(z)&&z.health<h.max(z),cache=()=>b?.team===a.team&&b.kind==='cache'&&h.active(b)&&seen(b),free=p=>point(p)&&h.free(p),pick=(z,slot,dat)=>packet(s,z,slot,dat,opp(s,a),h);
 const movable=u=>crew(u)&&h.mobile(u)&&h.unbound(u),swappable=(a,b)=>movable(a)&&movable(b)&&!h.carrier(a)&&!h.carrier(b);
 const power=(u,n)=>{fail(crew(u)&&(!u.power||u.power<n),'existing power cannot be duplicated');u.power=n;};
 const around=()=>h.entities().filter(u=>alive(u)&&!u.isBuilding&&u.team===a.team&&dist(a.position,u.position)<=(e.ops[0].radius||1));
 const area=(omit)=>{for(const who of around())if(who!==omit)h.gift(who,n);};
 const claim=(key)=>{const f=fresh(s,a,key);fail(f,'missing earned '+key);spend(a,key);return f;};
 const route=(l)=>{fail(Array.isArray(l)&&l.length<n&&l.every(point)&&movable(a),'reserve a real Scamper step');if(l.length){const used=h.walk(a,l,n-1,true);fail(used===l.length&&crew(a),'route interrupted');}return l.length;};
 const separated=(z,slot)=>z[slot==='jab'?'extraJabReadiedTurn':'extraMoveReadiedTurn']!==s.globalTurn;
 switch(k){
 case 'spring':{fail(side(v)&&adj(a,v)&&movable(a)&&!h.carrier(a)&&free(p)&&n>=2,'open spring landing and adjacent teammate required');const mid={q:(v.position.q+p.q)/2,r:(v.position.r+p.r)/2};fail(point(mid)&&dist(mid,v.position)===1&&h.blocked(mid)&&!h.off(mid)&&dist(a.position,p)>1,'hop must clear an actual impassable hex');h.land(a,p);break;}
 case 'lead':case 'relay':case 'catch':case 'trail':case 'exchange':{const from={...a.position};if(k==='lead')fail(side(v)&&adj(a,v),'adjacent ally at departure required');if(k==='catch'||k==='relay'){fail(fresh(s,a,'runner')&&a.shield>0&&side(v)&&v!==a,'must fund relay with earned movement shield');}
 const count=route(q.l);if(k==='trail'){fail(count>0,'must travel to establish sight post');marker(s,a,'sightPost',a.position,1,null);break;}if(k==='exchange'){fail(side(v)&&adj(v,a)&&swappable(a,v)&&h.swap(a,v),'legal final exchange failed');break;}
 if(k!=='lead')fail(adj(a,v),'relay ally must be adjacent to stop');if(k==='catch'||k==='relay'){claim('runner');a.shield--;}
 if(k==='catch'){fail(v.shield<cap(v),'collector needs shield space');h.gift(v,1);packet(s,v,'allocatedStep',{origin:{...v.position}},0,h);}else{fail(h.canStep(v,p),'ally needs one legal step');h.walk(v,[p],1);}break;}
 case 'pass':case 'reserveMove':case 'shed':case 'splitMove':case 'boots':{fail(same(t)&&movable(t),'eligible mobile crew required');if(k==='reserveMove'){fail(fresh(s,a,'patient')?.id===t.id&&t.basicMoveTurn!==s.globalTurn&&separated(t,'step'),'requires actual treated crew with ordinary unspent Move');claim('patient');packet(s,t,'reserveMove',{},0,h);}
 else {fail(h.canReady(t,'step'),'needs spent, refreshable basic Move');if(k==='pass')put(s,t,'cross',{});if(k==='shed'){fail(t.mark&&!a.mark&&a!==t,'needs marked recipient and unmarked Willow');put(s,t,'shed',{who:a.id});}
 if(k==='splitMove'){fail(side(v)&&adj(t,v)&&movable(v)&&!h.carrier(v),'eligible adjacent training partner');put(s,t,'split',{id:v.id,origin:{...t.position}});}
 if(k==='boots'){fail(side(v)&&adj(t,v)&&movable(v)&&v.basicMoveTurn!==s.globalTurn,'adjacent donor needs unused normal Move');v.basicMoveTurn=s.globalTurn;}h.ready(t,'step');}if(k!=='shed')h.gift(t,n);break;}
 case 'pocket':case 'pocketPaid':case 'tunnelPair':{fail(side(v)&&v!==a&&swappable(a,v),'two willing mobile noncarriers required');if(k==='tunnelPair'){const tubes=h.buildings(a.team).filter(b=>b.kind==='tunnel'&&h.active(b));fail(tubes.some(b=>adj(a,b)&&tubes.some(exit=>exit.id!==b.id&&adj(v,exit))),'two active allied tunnel ends required');}
 else{fail(adj(a,v),'pocket swap requires adjacency');if(k==='pocketPaid'){claim('runner');fail(a.shield>0,'no earned shield left');a.shield--;}}fail(h.swap(a,v),'swap resisted');if(k==='pocket'&&crew(a))h.gift(a,amt(e,'shield'));break;}
 case 'entrance':case 'seal':case 'return':{const origin={...a.position},sn=amt(e,'shield');let landing=origin;
 if(k==='seal'){const old=fresh(s,a,'runner')?.p||(a.bramble?.burrowEntrance?.until>=s.globalTurn?a.bramble.burrowEntrance.hex:null);fail(point(old)&&side(v)&&v!==a&&dist(v.position,old)<=2,'need earned entrance and named nearby crew');landing=old;spend(a,'runner');if(a.bramble)delete a.bramble.burrowEntrance;}fail(free(p)&&dist(origin,p)<=range&&dist(origin,p)>0&&movable(a),'legal blink destination required');h.blink(a,p,range);fail(crew(a),'caster must survive the landing');
 if(k==='return'){packet(s,a,'retreat',{p:{...p}},0,h);}else marker(s,a,'shield',landing,sn,k==='seal'?v.id:null);break;}
 case 'canopy':pick(a,'canopy',{n,inside:own(s,a).filter(v=>adj(a,v)).map(v=>v.id)});break;
 case 'buildingWard':case 'leaf':case 'rotate':case 'oakSwap':{fail(side(t)&&around().includes(t),'choose an eligible crew in shelter ring');if(k==='buildingWard'){claim('armor');fail(b?.team===a.team&&alive(b)&&adj(a,b),'one adjacent friendly structure');pick(b,'ward',{n});area(t);}
 if(k==='leaf'){fail(hurt(t),'recipient needs wound');area(t);h.heal(t,1);}
 if(k==='rotate'){fail(t!==a&&v!==a&&side(v)&&v!==t&&adj(a,v)&&a.shield>0&&t.shield<cap(t)&&v.shield<cap(v),'must fund a prepaid movable ward and pick two different adjacent crew');area(t);h.gift(t,Math.max(0,n-1));pick(t,'rotate',{owner:a.id,peer:v.id,n:1});}
 if(k==='oakSwap'){fail(t!==a,'select different ally');swapShields(a,t);area(null);}break;}
 case 'fair':case 'armorExchange':case 'hostage':case 'switchback':case 'roundTrip':case 'deferSwap':{fail(en(t)&&crew(t)&&adj(a,t)&&movable(a)&&!h.frozen(t),'legal adjacent enemy crew required');const from={...a.position};
 if(k==='armorExchange'){swapShields(a,t);break;}if(k==='deferSwap'){pick(t,'deferSwap',{id:a.id});h.mark(t,a.team);break;}
 if(k==='hostage')fail(fresh(s,a,'runner')&&side(v)&&v!==a&&v.mark&&dist(from,v.position)===1,'runner receipt and adjacent marked ally required');
 if(k==='switchback')fail(a.mark&&a.shield>0&&!t.mark,'caster needs a transferable mark and shield');
 if(k==='fair')fail(a.shield||t.shield,'at least one preexisting shield required');fail(h.swap(a,t)&&crew(a)&&crew(t),'swap unsuccessful');
 if(k==='fair'&&Boolean(a.shield)!==Boolean(t.shield)){const give=a.shield?a:t,recv=give===a?t:a;give.shield--;h.gift(recv,1);}if(k==='hostage'){claim('runner');v.mark=null;}
 if(k==='switchback'){a.shield--;t.mark={...a.mark};a.mark=null;}if(k==='roundTrip')put(s,a,'cross',{p:from});break;}
 case 'errand':case 'royalGuard':case 'reserveJab':case 'flank':case 'crown':case 'ambush':{fail(same(t)&&t!==undefined,'legal allied crew required');if(k==='errand'){fail(h.canReady(t,'step'),'Move must be spent and refreshable');h.ready(t,'step');power(t,n);break;}
 if(k==='reserveJab'){fail(accompanied(s,a,t)&&t.basicJabTurn!==s.globalTurn&&separated(t,'jab'),'must be actual pack helper with unspent Jab');claim('lastPack');power(t,n);put(s,t,'reserveJab',{});break;}
 fail(h.canReady(t,'jab'),'Jab must be spent and refreshable');h.ready(t,'jab');
 if(k==='royalGuard'){fail(t.shield<cap(t),'no room for replacement shield');h.gift(t,1);}if(k==='flank'||k==='crown'){fail(side(v)&&v!==t&&adj(t,v),'escort beside recipient required');if(k==='crown'){fail(accompanied(s,a,v),'real pack escort required');claim('lastPack');}else fail(h.entities().some(w=>other(w)&&adj(w,v)),'needs an active enemy flank');power(v,n);}
 if(k==='ambush'){const w=s.units[q.w];fail(crew(w)&&other(w)&&adj(t,w)&&!h.frozen(t)&&s.players[a.team].energy>=h.cost+1,'prepay one legal adjacent Jab');s.players[a.team].energy--;t.basicJabTurn=s.globalTurn;pick(w,'ambush',{actor:t.id,origin:{...t.position},bonus:n});}break;}
 case 'wash':fail(same(t)&&t.mark&&hurt(t),'wounded marked patient required');t.mark=null;h.heal(t,n-1);break;
 case 'delayHeal':fail(same(t)&&fresh(s,a,'patient')?.id===t.id,'must be actual Mender patient');pick(t,'delayedHeal',{n,source:a.id});break;
 case 'basket':fail(cache()&&hurt(t)&&adj(t,b)&&h.los(b.position,t.position),'patient must neighbor visible active cache');h.heal(t,n);break;
 case 'reclaim':{const saved=a.bramble?.reserve;const choices=own(s,a).filter(x=>x!==t&&hurt(x)&&adj(a,x));const reserve=saved?.until>=s.globalTurn&&choices.some(x=>x.id===saved.id)?choices.find(x=>x.id===saved.id):choices.sort((i,j)=>(h.max(j)-j.health)-(h.max(i)-i.health)||i.id.localeCompare(j.id,'en'))[0];fail(same(t)&&v&&v===reserve,'choose the actual reserve patient or most-wounded eligible neighbor');pick(t,'delayedHeal',{n,source:a.id,fallback:v.id});break;}
 case 'ration':fail(same(t),'legal friendly patient needed');marker(s,a,'heal',t.position,n,null);break;
 case 'fence':fail(same(t)&&rawPair(s,a,t,v)&&adj(t,v)&&v.shield<cap(v),'choose adjacent recipient with room');h.gift(v,n);break;
 case 'brace':fail(same(t),'legal friendly crew needed');pick(t,'brace',{});break;
 case 'ward':fail(same(t)&&fresh(s,a,'armor')&&rawPair(s,a,t,v)&&adj(t,v),'actual absorbed armor and adjacent crew required');spend(a,'armor');pick(v,'ward',{n});break;
 case 'rewoven':fail(same(t)&&rawPair(s,a,t,v)&&adj(t,v),'adjacent consenting ally required');swapShields(t,v);h.gift(t,n);break;
 case 'hedge':fail(same(t)&&free(p)&&dist(a.position,p)+dist(t.position,p)===dist(a.position,t.position),'one open cell between caster and recipient');marker(s,a,'stop',p,0,null,h.other(a.team));break;
 case 'thorn':fail(same(t)&&t!==a&&a.shield>0,'defender needs real shield');pick(t,'thorn',{id:a.id});break;
 case 'bank':case 'spotMark':case 'stripMark':case 'pinStep':{fail(other(t)&&side(v)&&a!==v&&adj(t,v)&&seen(t,v)&&dist(a.position,t.position)<=Math.min(range,t.isGeneral?2:range),'spotter must reach the eligible foe');if(k==='bank')h.hit(a,t,n,true);
 else if(k==='spotMark'){fail(!t.mark,'target already marked');h.mark(t,a.team);}
 else if(k==='stripMark'){fail(accompanied(s,a,v)&&t.shield>0,'actual supporter and shield required');spend(a,'lastPack');t.shield--;h.mark(t,a.team);}
 else {fail(h.canStep(v,p)&&!h.los(a.position,t.position),'use a successful blocked-sight pin instead of firing');h.walk(v,[p],1);}break;}
 case 'armorStone':fail(en(t)&&t.mark&&t.shield>0,'marked shielded enemy required');t.mark=null;t.shield--;h.hit(a,t,n,true);break;
 case 'parting':fail(en(t)&&crew(t),'mobile enemy required');pick(t,'retainedStone',{id:a.id,n});break;
 case 'share':case 'slate':case 'purse':{fail(en(t)&&t.shield>0,'must steal real shield');const take=Math.min(t.shield,n);t.shield-=take;if(k==='share'){fail(side(v)&&adj(a,v)&&v.shield<cap(v),'recipient needs room');h.gift(v,take);}else if(k==='slate'){fail(a.mark,'caster must be marked');a.mark=null;h.gift(a,take-1);}else{fail(free(p)&&dist(t.position,p)===1,'purse next to victim');marker(s,a,'shield',p,take,null);}break;}
 case 'shieldless':case 'getaway':case 'wanted':{fail(en(t)&&crew(t)&&!t.shield,'need a shieldless crew');if(k!=='wanted'){fail(fresh(s,a,'follow'),'must earn real follow-through');spend(a,'follow');}if(k==='getaway'&&q.x){fail(h.canStep(a,q.x)&&dist(q.x,t.position)>dist(a.position,t.position),'one retreat away');h.walk(a,[q.x],1);}else if(k==='wanted'){pick(a,'sight',{p:{...t.position},only:a.id});}else{fail(!t.mark,'already marked');h.mark(t,a.team);}break;}
 case 'drawPick':case 'stack':{fail(en(t)&&s.players[a.team].drawPile.length>=2,'need two cards in draw pile');const d=s.players[a.team].drawPile;h.mark(t,a.team);if(k==='stack'){[d[0],d[1]]=[d[1],d[0]];}else{fail(q.i===0||q.i===1,'choose one of two');d.push(d.splice(1-q.i,1)[0]);h.draw(a.team);}break;}
 case 'approach':case 'lookout':case 'bait':case 'delivery':{fail(accompanied(s,a,v)&&free(p)&&dist(v.position,p)===1&&dist(a.position,p)<=range&&h.los(a.position,p),'real pack supporter and a visible neighboring cell required');spend(a,'lastPack');if(k==='delivery')marker(s,a,'cleanse',p,n,v.id);else{marker(s,a,'mark',p,1,null,h.other(a.team),k==='lookout'?{refund:v.id}:{});if(k==='approach')h.draw(a.team);}break;}
 case 'beacon':fail(en(t)&&t.mark&&side(v)&&adj(t,v)&&v.shield<cap(v)&&s.players[a.team].drawPile.length,'marked foe, ally and deck card required');h.mark(t,a.team);put(s,a,'shownTop',{definitionIdAtReveal:s.cardInstances[s.players[a.team].drawPile[0]]?.definitionId??null});h.gift(v,1);break;
 case 'insight':fail(en(t),'eligible foe required');h.mark(t,a.team);pick(t,'insight',{side:a.team});break;
 case 'stash':marker(s,a,'shield',a.position,n,null);break;
 case 'acorn':fail(hurt(v)&&adj(a,v)&&v.shield<cap(v),'wounded adjacent ally with room');h.gift(v,n);break;
 case 'cacheDrop':fail(cache()&&free(p)&&dist(b.position,p)===1,'active visible cache and free neighboring cell');marker(s,a,'shield',p,n,null);break;
 case 'cleanClaim':fail(a.shield===cap(a)&&side(v)&&adj(a,v)&&v.shield>0&&v.mark,'capped caster and marked shielded adjacent ally');v.shield--;v.mark=null;break;
 default:throw Error('Unknown signature');
 }
 h.log('brambleSignatureCast',{actorId:a.id,kind:k});
}
export function enter(s,u,h){if(!crew(u))return;for(const a of own(s,u)){const f=fresh(s,a,'canopy');if(!f)continue;if(a===u){f.inside=own(s,a).filter(v=>adj(a,v)).map(v=>v.id);continue;}const ix=f.inside.indexOf(u.id),now=adj(u,a);if(now&&ix<0){if(u.shield<cap(u)){spend(a,'canopy');h.gift(u,f.n);}else f.inside.push(u.id);}else if(!now&&ix>=0)f.inside.splice(ix,1);}for(const f of [...s.bownFields||[]]){if(f.kind==='sightPost'||f.until<s.globalTurn||f.side!==u.team||f.who&&f.who!==u.id||!eq(f.p,u.position))continue;
 if(f.kind==='heal'&&u.health>=h.max(u)||f.kind==='shield'&&u.shield>=cap(u)||f.kind==='cleanse'&&!u.mark)continue;s.bownFields=s.bownFields.filter(x=>x!==f);
 if(f.kind==='heal')h.heal(u,f.n);if(f.kind==='shield')h.gift(u,f.n);if(f.kind==='cleanse')u.mark=null;if(f.kind==='mark')h.mark(u,h.other(u.team));if(f.kind==='stop')put(s,u,'stop',{});h.log('brambleSignaturePickup',{kind:f.kind,unitId:u.id});}}
export function expire(s,team,h){for(const u of Object.values(s.units)){const z=u.bown?.delayedHeal;if(z?.until<s.globalTurn&&z.fallback){const v=s.units[z.fallback],a=s.units[z.source];if(crew(v)&&crew(a)&&v.team===a.team&&v.health<h.max(v)&&adj(v,a))h.heal(v,1);spend(u,'delayedHeal');}}
 for(const f of s.bownFields||[])if(f.until<s.globalTurn&&f.refund){const v=s.units[f.refund],a=s.units[f.owner];if(crew(v)&&crew(a)&&a.deployments===f.life&&v.team===team&&adj(v,{position:f.p}))h.gift(v,1);}start(s);}
export function guard(s,u,n){if(!alive(u)||n<=0)return n;const w=fresh(s,u,'ward'),thorn=fresh(s,u,'thorn');if(w){spend(u,'ward');return Math.max(0,n-w.n);}if(thorn){const a=s.units[thorn.id];if(crew(a)&&a.shield>0){a.shield--;spend(u,'thorn');return n-1;}}return n;}
export function brace(s,u){if(!fresh(s,u,'brace'))return false;spend(u,'brace');return true;}
export function afterHit(s,a,t,loss,h){if(!crew(t)||a.team===t.team)return;const w=fresh(s,t,'delayedHeal'),i=fresh(s,t,'insight');const rt=fresh(s,t,'rotate');if(rt){const oak=s.units[rt.owner],peer=s.units[rt.peer];if(crew(oak)&&crew(peer)&&adj(oak,t)&&adj(oak,peer)&&oak.shield>0&&peer.shield<cap(peer)){oak.shield--;spend(t,'rotate');h.gift(peer,1);}}if(w&&loss>0){spend(t,'delayedHeal');h.heal(t,w.n);}if(i&&a.team===i.side){spend(t,'insight');h.draw(a.team);}}
export function moved(s,u,h){const f=fresh(s,u,'retainedStone'),a=s.units[f?.id];if(f&&crew(a)&&crew(u)){spend(u,'retainedStone');h.hit(a,u,f.n,false);}}
export function sight(s,a,t,range,h){if(!crew(a)||!alive(t)||dist(a.position,t.position)>range||h.los(a.position,t.position))return false;const post=s.bownFields?.find(f=>f.kind==='sightPost'&&f.side===a.team&&f.until>=s.globalTurn&&dist(a.position,f.p)<=1&&h.los(f.p,t.position));if(post){s.bownFields=s.bownFields.filter(z=>z!==post);return true;}const f=fresh(s,a,'sight');if(f&&h.los(f.p,t.position)){spend(a,'sight');return true;}return false;}
export function stop(s,u){if(!fresh(s,u,'stop'))return false;spend(u,'stop');return true;}

export function crossing(s,u,path,h){const f=fresh(s,u,'cross');if(!f||!Array.isArray(path)||path.length<2)return false;const mid=path.slice(0,-1).map(h.at).filter(Boolean);if(mid.length!==1||!crew(mid[0])||mid[0].team!==u.team||f.p&&dist(path.at(-1),f.p)>=dist(u.position,f.p))return false;spend(u,'cross');return true;}
export const canCross=(s,u)=>!!fresh(s,u,'cross');
export function afterBasic(s,u,slot,h){if(!crew(u))return;const f=slot==='step'?'reserveMove':'reserveJab';if(fresh(s,u,f)&&h.canReady(u,slot)){spend(u,f);h.ready(u,slot);}if(slot==='step'){const shed=fresh(s,u,'shed'),v=s.units[shed?.who];if(shed&&crew(v)&&u.mark&&!v.mark){v.mark={...u.mark};u.mark=null;spend(u,'shed');}}}
export function beforeMove(s,u,path,h){const d=fresh(s,u,'deferSwap'),amb=fresh(s,u,'ambush');if(!d&&!amb)return false;
 fail(Array.isArray(path)&&path.length&&h.pathList(u,h.amtMove(u),false).some(l=>l.length===path.length&&l.every((p,i)=>eq(p,path[i]))),'attempt a legal voluntary Move');if(amb){spend(u,'ambush');const x=s.units[amb.actor];if(crew(x)&&!h.frozen(x)&&eq(x.position,amb.origin)&&adj(x,u)&&!u.isGeneral){h.jab(x,u,amb.bonus);if(!crew(u))return true;}}
 if(d){spend(u,'deferSwap');const a=s.units[d.id];if(crew(a)&&adj(a,u)&&h.unbound(a)&&h.unbound(u)&&!h.rooted(a)&&!h.rooted(u)&&!h.frozen(a)&&!h.frozen(u)&&!h.carrier(a)&&!h.carrier(u)&&h.swap(a,u))return true;}return false;}
export function* followOptions(s,u,h){enumerationWork('generate');if(!crew(u)||u.team!==s.activeTeam||h.frozen(u))return;
 for(const k of ['allocatedStep','retreat','split']){enumerationWork('scan');const f=fresh(s,u,k);if(!f)continue;const v=s.units[f.id];if(k==='split'){
 if(crew(v)&&adj(u,v))for(const p of h.neighbors(v.position)){enumerationWork('scan');if(h.canStep(v,p)){yield {type:'ownedBrambleMove',actorId:u.id,k,p,l:[]};for(const l of h.pathList(u,h.amtMove(u)-1,false)){enumerationWork('scan');yield{type:'ownedBrambleMove',actorId:u.id,k,p,l};}}}
 }else for(const p of h.neighbors(u.position)){enumerationWork('scan');if(h.canStep(u,p))yield{type:'ownedBrambleMove',actorId:u.id,k,p};}}}
export function follow(s,c,h){const u=s.units[c.actorId],k=c.k,f=fresh(s,u,k);fail(crew(u)&&u.team===s.activeTeam&&!h.frozen(u)&&f&&['allocatedStep','retreat','split'].includes(k)&&point(c.p)&&Object.keys(c).every(x=>['type','actorId','k','p',...(k==='split'?['l']:[])].includes(x)),'no matching movement reservation');spend(u,k);
 if(k==='allocatedStep'){fail(eq(u.position,f.origin)&&h.canStep(u,c.p),'collector moved from relay point');h.walk(u,[c.p],1);}
 else {fail(u.basicMoveTurn!==s.globalTurn&&s.players[u.team].energy>=1&&h.unbound(u)&&!h.rooted(u),'paid movement requires normal energy and slot');const v=s.units[f.id];if(k==='retreat'){fail(eq(f.p,u.position)&&h.canStep(u,c.p),'must retreat from reserved landing');h.paid(u,[c.p],1);}
 else {const max=h.amtMove(u);fail(eq(u.position,f.origin)&&crew(v)&&adj(u,v)&&h.canStep(v,c.p)&&Array.isArray(c.l)&&c.l.every(point)&&c.l.length+1<=max&&!h.carrier(u)&&!h.carrier(v),'split one normal paid move budget');if(c.l.length)h.paid(u,c.l,max-1);else u.basicMoveTurn=s.globalTurn;h.walk(v,[c.p],1);}afterBasic(s,u,'step',h);s.players[u.team].energy--;}h.log('brambleSignatureMovement',{unitId:u.id,kind:k});}
