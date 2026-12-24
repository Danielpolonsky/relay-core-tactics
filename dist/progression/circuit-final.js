import {enumerationWork} from '../search-enumeration.js';
import * as O from './circuit-owned.js';
// Private Circuit card variants. A variant always replaces its printed cast; costs/discard/turn rules remain engine-owned.
export const cards={...O.owned,
 ...Object.fromEntries(['sig_reel_in','sig_backstep','sig_snatch','sig_bastion_siege'].map(k=>[k,['1a','1b','2a','2b','3a','3b']])),sig_repulsor:['1a','1b','2a','2b','3a','3b'],sig_volt_arc:['1b','2a','2b','3a','3b'],sig_relay_gate:['1b','2a','2b','3a','3b'],
 sig_siphon:['1a','1b','2a','2b','3a','3b'],sig_intercept:['1a','1b','2a','2b','3a','3b'],
 sig_pulse:['1a','1b','2a','2b','3a','3b'],sig_primer:['1a','1b','2a','2b','3a','3b'],sig_consume_signal:['1a','1b','2a','2b','3a','3b']
};
const alternatives={
 'sig_slipstream.1a':'Cross exactly one friendly crew that actually moved this turn. Add one final step beyond the printed route only if it ends on that ally’s recorded neighboring vacant departure hex. Spend the record; no second action or extra card.',
 'sig_relay_gate.3a':'Blink within normal range to a visible connected ally’s recorded departure this turn. Redirect the caster’s own arrival shield to that ally even outside the arrival radius; other normal recipients keep their parcels. No extra shield budget.',
 'sig_repulsor.3b':'If an adjacent enemy is blocked by a friendly crew directly behind it, swap the caster with that blocker (two hexes away). Both must be mobile noncarriers; no damage or enemy displacement.',
 'sig_relay_gate.3b':'Blink normally, but forgo all arrival shielding. Leave one shield packet at departure. The first friendly crew with shield capacity ending an ordinary paid Move there before your next turn collects it once.',
 'sig_reel_in.2b':'Trade one available pull step for Mark on a surviving foe. It must actually move at least one hex.',
 'sig_volt_arc.3a':'Choose an active connected powered friendly gun or structure and one ordinary splash recipient. Forgo that recipient’s splash packet for a single point of protection on the selected structure.',
 'sig_bastion_siege.1a':'Choose ordinary damage only, or Root only using an adjacent friendly crew as the sight origin. The target remains at normal caster range.',
 'sig_bastion_siege.1b':'On a legal Warm enemy crew, deal ordinary damage and Mark the survivor instead of Root.',
 'sig_bastion_siege.2a':'Jam an active powered enemy gun through its next owner turn; no direct damage or passive suppression.',
 'sig_bastion_siege.3a':'Deal ordinary damage and Root. A selected active powered friendly gun in normal range may borrow the caster’s recorded sight for its next paid shot at that surviving crew this turn.',
 'sig_slipstream.3a':'Cross a friendly crew, surrender a legal last movement step so that crew may take one legal step instead; leave one of Zip’s existing shields at Zip’s empty departure as a one-use ally pickup.',
 'sig_lunge.2a':'After an actual basic knockout, use its now-empty rally hex as the end of Rook’s next paid Move through one friendly crew; at most one extra route step, no refreshed action.',
 'sig_lunge.3a':'After a lethal Lunge, an adjacent ally can receive that cleared-hex rally route for its next paid Move instead. One crossed ally and at most one extra route step, no refreshed action.',
 'sig_relay_orders.3a':'Reserve the single move refresh for the recipient’s next paid Move or paid friendly gate travel this turn. No second refresh.',
 'sig_volt_capacitor.3a':'Spend a real stored start-shield cell, or a once-per-match actual full-cap start fallback, to turn one unused point of a full recipient’s shield allocation into one shield on a different connected crew.',
 'sig_bastion_battery.3a':'Repair a wounded adjacent crew while anchored; once per match, prior actual armor prevention may establish the anchor for this turn when no existing anchor is available.'
};
export const circuitFinalBindings=Object.fromEntries(Object.entries(cards).flatMap(([c,ks])=>ks.map(k=>[c+'.'+k[0]+'.'+k[1],{hook:'circuitFinal.'+c+'.'+k,...alternatives[c+'.'+k]&&{summary:alternatives[c+'.'+k]}}])));
const err=m=>{throw Error('Circuit: '+m)},need=(ok,m)=>{if(!ok)err(m)},crew=u=>!!u?.position&&u.health>0&&!u.isBuilding&&!u.isGeneral,
 living=u=>!!u?.position&&u.health>0, room=u=>u?.position&&!u.isBuilding?Math.max(0,(u.isGeneral?2:3)-u.shield-(u.pressureDressing?1:0)):0,
 owns=(ci,k)=>cards[ci?.definitionId]?.includes(k)&&!!ci?.training?.hooks?.['circuitFinal.'+ci.definitionId+'.'+k],
 stamp=u=>u.id+'@'+(u.deployments||0), entities=s=>[...Object.values(s.units),...Object.values(s.buildings||{})].filter(living),
 eq=(p,q)=>!!p&&!!q&&p.q===q.q&&p.r===q.r,
 rel=(h,p,n)=>h.dirs.map(d=>({q:p.q+n*d.q,r:p.r+n*d.r})),marked=u=>!!u?.mark;
function put(s,slot,obj){(s.circuitParcels??=[]).push({...obj,slot});}
function anchor(s,actor,origin,expiry='turn'){need(crew(actor)&&!(s.circuitParcels||[]).some(b=>b.slot==='sight'&&b.on===stamp(actor)),'one outstanding sight source per crew');put(s,'sight',{on:stamp(actor),team:actor.team,hex:{...origin},expiry});}
function ground(s,slot,a,hex,h,extra={}){need(h.free(hex)&&h.los(a.position,hex)&&!(s.circuitParcels||[]).some(b=>b.hex&&eq(b.hex,hex)&&b.slot!=='sight'),'choose an empty visible unreserved cell');put(s,slot,{team:a.team,expiry:'next',hex:{...hex},...extra});}
function detach(s,b){s.circuitParcels=s.circuitParcels.filter(v=>v!==b);if(!s.circuitParcels.length)delete s.circuitParcels;}
export function expire(s,t,phase){for(const b of [...(s.circuitParcels||[])])if(b.team===t&&(phase==='end'&&b.expiry==='turn'||phase==='start'&&b.expiry==='next'))detach(s,b);}
export function onKO(s,u,h){if(h)O.loss(s,u,h);for(const b of [...(s.circuitParcels||[])])if(b.on===stamp(u)||b.pair?.includes(stamp(u)))detach(s,b);}
export function onEntry(s,u,h){if(!crew(u))return;O.entry(s,u,h);if(!crew(u))return;for(const b of [...(s.circuitParcels||[])]) {
 if(b.slot==='rootCell'&&b.team!==u.team&&eq(b.hex,u.position)){detach(s,b);h.root(u);}
 else if(b.slot==='moveMark'&&b.on===stamp(u)&&!eq(b.hex,u.position)){detach(s,b);h.mark(u,b.team);}
 else if(eq(b.hex,u.position)&&((b.slot==='shieldCell'&&u.team===b.team)||(b.slot==='markCell'&&u.team!==b.team))){detach(s,b);if(b.slot==='shieldCell')h.gift(u,b.n);else u.mark={...b.mark};}
}}
export function guard(s,source,t,n,h,piercing=0){if(!n||source.team===t.team)return n;n=O.guard(s,source,t,n,h,piercing);for(const b of [...(s.circuitParcels||[])])if(n>0&&(b.slot==='preShield'||b.slot==='prevent')&&(b.on===stamp(t)||b.pair?.includes(stamp(t)))){detach(s,b);if(b.slot==='preShield')h.gift(t,b.n);else n=Math.max(0,n-b.n);}return n;}
export function useSight(s,a,target,range,h){const b=(s.circuitParcels||[]).find(v=>v.slot==='sight'&&v.on===stamp(a));need(b&&living(target)&&a.team!==target.team&&h.dist(b.hex,target.position)<=range&&h.los(b.hex,target.position)&&(!target.isGeneral||h.dist(a.position,target.position)<=2),'no valid sight token');detach(s,b);return true;}
const near=(h,x,y)=>!!x?.position&&!!y?.position&&h.dist(x.position,y.position)===1;
const hasRoom=u=>room(u)>0;
const plus=(p,d,n=1)=>({q:p.q+n*d.q,r:p.r+n*d.r}),line=(h,p,q)=>{const n=h.dist(p,q);return h.dirs.find(d=>eq(plus(p,d,n),q));},lateral=(h,d,p,q)=>{const i=h.dirs.findIndex(v=>eq(v,d));return [1,5].some(j=>eq(plus(p,h.dirs[(i+j)%6]),q));};
function heldTurn(s,a,u,slot,data={}){need(!(s.circuitParcels||[]).some(v=>v.slot===slot&&v.on===stamp(u)),'one outstanding use');put(s,slot,{on:stamp(u),team:a.team,expiry:'turn',...data});}
export function paidCapacity(s,u){return (s.circuitParcels||[]).some(v=>v.slot==='longMove'&&v.on===stamp(u))?1:0;}
export function moveDone(s,u,origin,h,wasShielded,paidDestination=null){for(const b of [...(s.circuitParcels||[])]){if(b.slot==='longMove'&&b.on===stamp(u))detach(s,b);if(crew(u)&&b.slot==='returnCell'&&b.team===u.team&&room(u)>0&&!eq(origin,u.position)&&eq(paidDestination,u.position)&&eq(b.hex,u.position)){detach(s,b);h.gift(u,b.n);h.event('returnCellCollected',{unitId:u.id,hex:{...b.hex}});}}if(wasShielded&&crew(u)&&!eq(origin,u.position))u.cfVacated={turn:s.globalTurn,hex:{...origin}};}
export function denyForce(s,u){const b=(s.circuitParcels||[]).find(v=>v.slot==='antiForce'&&v.on===stamp(u));if(b){detach(s,b);return true;}return false;}
export function dropped(s,v,h){for(const b of [...(s.circuitParcels||[])])if(b.slot==='drop'&&b.carrier===stamp(v)){detach(s,b);const a=Object.values(s.units).find(x=>crew(x)&&stamp(x)===b.on);if(s.core.mode==='ground'&&a&&!h.frozen(a)&&h.dist(a.position,s.core.position)===1&&!h.at(s.core.position))h.claim(a);}}
export function gunSight(s,b,t,h){const p=(s.circuitParcels||[]).find(x=>x.slot==='gunSight'&&x.on===stamp(b)&&(!x.target||x.target===t.id));if(!p||!h.los(p.hex,t.position))return false;detach(s,p);return true;}
function seize(u,n){const g=Math.min(u.shield,n);u.shield-=g;return g;}
export function resolve(s,a,ci,e,c,h){
 const o=c.circuitVariant,k=o?.k,id=ci?.definitionId;
 need(owns(ci,k)&&ci.owner===a.team&&crew(a),'variant not equipped on this card');if(O.owned[id]){O.resolve(s,a,ci,e,c,h);h.event('circuitVariant',{unitId:a.id,kind:id+'.'+k});return;}const r=s.units[c.recipientId],t=h.byId(c.targetId),v=h.byId(o.peer),b=h.byId(o.via);
 const all=entities(s),friendly=u=>crew(u)&&u.team===a.team,enemy=u=>living(u)&&u.team!==a.team&&(!u.isGeneral||h.dist(a.position,u.position)<=2),los=(x,y,n)=>living(x)&&living(y)&&h.dist(x.position,y.position)<=n&&h.los(x.position,y.position);
 const target=()=>need(enemy(t)&&los(a,t,e.range),'enemy outside range or sight'),selected=(u,n)=>need(living(u)&&u.team===a.team&&!u.isBuilding&&los(a,u,n),'invalid friendly target');
 const wound=u=>crew(u)&&u.health<h.max(u),hit=(u,n,primary=true)=>{if(n>0&&living(u))h.attack(a,u,n,primary)},addShield=(u,n)=>{if(living(u)&&n)h.shield(u,n)};
 const held=(slot,x)=>put(s,slot,{team:a.team,expiry:'next',...x});
 const second=(u,p,reach,reqMark=true)=>enemy(u)&&u.id!==t.id&&h.dist(p,u.position)<=reach&&h.los(p,u.position)&&(!reqMark||u.mark);
 const ownGunNode=b=>b?.isBuilding&&b.team===a.team&&h.active(b)&&h.powered(b)&&h.circuit(a).includes(b);
 switch(id){
 case 'sig_siphon':{
  target();selected(r,e.recipientRange);const n=Math.min(e.shieldSteal,t.shield),overflow=Math.max(0,n-room(r));let chip=e.damage;
  if(k!=='1b')need(n>0,'no stolen shield to redirect');
  if(k==='1a'){need(r!==a&&Number.isInteger(o.n)&&o.n>=1&&o.n<n&&room(a)&&room(r),'positive split required');seize(t,n);addShield(a,o.n);addShield(r,n-o.n);}
  if(k==='1b'){need(r.mark,'no mark to cleanse');seize(t,n);r.mark=null;addShield(r,n);chip=0;}
  if(k==='2a'||k==='3b'){need(overflow&&friendly(v)&&near(h,r,v)&&(k==='2a'?hasRoom(v):wound(v)),'no real overflow or neighbor');seize(t,n);addShield(r,n);if(k==='2a')h.gift(v,overflow);else h.heal(v,1);}
  if(k==='2b'){need(o.hex&&h.dist(r.position,o.hex)===1,'parcel must be next to recipient');ground(s,'shieldCell',a,o.hex,h,{n});seize(t,n);}
  if(k==='3a'){need(friendly(v)&&near(h,v,t)&&wound(v)&&room(v),'select a wounded neighbor of victim with capacity');seize(t,n);addShield(v,n);chip=0;}
  hit(t,chip);if(chip)h.echo(a);break;}
 case 'sig_intercept':{
  selected(t,e.range);need(crew(t)&&t!==a&&(!h.carrier(a)&&!h.carrier(t)||near(h,a,t)),'cannot swap these endpoints');const n=e.shield??1,wa=wound(a),wt=wound(t);
  if(k==='1a')need(v&&(v===t||v===a)&&room(v),'shield endpoint has no room');
  if(k==='1b')need(t.mark&&!a.mark,'cannot transfer Mark');if(k==='2a')need(t.shield&&room(a),'no shield to transfer');if(k==='2b')need(wa!==wt,'exactly one wounded endpoint');if(k==='3b')need(a.shield&&t.shield&&a.shield!==t.shield,'non-identical existing shields required');
  const was={...t.position};h.swap(a,t);need(eq(a.position,was)&&living(a)&&living(t),'swap blocked or endpoint lost');
  if(k==='1a')addShield(v,n);if(k==='1b'){a.mark=t.mark;t.mark=null;}if(k==='2a')h.gift(a,seize(t,n));
  if(k==='2b')held('preShield',{on:stamp(wa?a:t),n});if(k==='3a')held('preShield',{pair:[stamp(a),stamp(t)],n});
  if(k==='3b'){const x=t.shield,y=a.shield;t.shield=Math.min(y,room(t)+x);a.shield=Math.min(x,room(a)+y);}break;}
 case 'sig_pulse':{
  target();need(marked(t),'primary must already be marked');const p={...t.position},n=e.secondaryDamage??1,rg=e.secondaryRange;
  const eligible=all.filter(u=>second(u,p,rg)),prior=!!t.mark;
  if(k==='1a'||k==='2b')need(second(v,p,rg),'no eligible bounce target');
  if(k==='1b')need(second(v,p,rg,false)&&!v.mark,'choose unmarked second target');
  if(k==='2a')need(eligible.length,'no bounce opportunity to sacrifice');
  if(k==='3a')need(friendly(b)&&b.shield&&near(h,t,b)&&second(v,b.position,rg),'illegal shielded origin or second');
  if(k==='3b')need(eligible.length&&o.hex&&h.dist(p,o.hex)===1&&h.free(o.hex)&&h.los(p,o.hex),'no funded vacant ground flare');
  if(k==='2b'){need(t.shield||v.shield,'no shield to strip');seize(t,e.damage);seize(v,n);}
  else{hit(t,e.damage);if(k==='1a'||k==='3a')hit(v,n,false);if(k==='1b')h.mark(v,a.team);
    if(k==='2a'){need(living(t)&&t.shield,'no surviving shield to strip');seize(t,1);}
    if(k==='3b'){need(prior&&!living(t),'flare requires lethal primary');anchor(s,a,o.hex,'next');}
    h.echo(a);}break;}
 case 'sig_primer':{
  target();const pos={...t.position},n=e.damage??1;
  if(k==='1b'){need(friendly(v)&&v.mark&&!t.mark&&los(a,v,e.range),'require existing allied Mark and unmarked target');t.mark=v.mark;v.mark=null;break;}
  if(k==='2a'){need(crew(t)&&!t.mark,'moving mark needs unmarked crew');hit(t,n);if(living(t))held('moveMark',{on:stamp(t),hex:pos});h.echo(a);break;}
  h.mark(t,a.team);const memory={...t.mark};
  if(k==='1a')anchor(s,a,pos);
  if(k==='3a'){need(friendly(v)&&near(h,a,v),'choose adjacent spotter');anchor(s,v,pos);}
  if(k==='2b'){need(enemy(v)&&near(h,t,v)&&marked(v),'choose adjacent already marked enemy');hit(t,n-1);hit(v,1,false);h.echo(a);}
  if(k==='3b'){hit(t,n);if(!living(t))ground(s,'markCell',a,pos,h,{mark:memory});h.echo(a);}break;}
 case 'sig_consume_signal':{
  target();need(t.mark,'select a marked target');const p={...t.position},n=e.damage??3;t.mark=null;
  if(k==='1a'){need(enemy(v)&&near(h,t,v)&&!v.mark,'select unmarked neighboring foe');hit(t,1);h.mark(v,a.team);h.echo(a);}
  if(k==='1b'){need(o.hex&&h.dist(a.position,o.hex)===1&&h.dist(o.hex,p)<h.dist(a.position,p),'step must close distance');h.move(a,[o.hex],1);}
  if(k==='2a'){const ts=all.filter(u=>enemy(u)&&near(h,t,u)&&u.shield>0).sort((x,y)=>x.id.localeCompare(y.id,'en')).slice(0,n);need(ts.length,'no shields to strip');for(const u of ts)seize(u,1);}
  if(k==='2b'){need(enemy(v)&&near(h,t,v)&&v.shield&&h.los(a.position,v.position)&&friendly(b)&&near(h,b,v),'illegal flank');seize(v,n);}
  if(k==='3a'){need(friendly(v)&&h.los(v.position,p),'spotter lacks pre-cast sight');hit(t,n-1);if(!living(t))anchor(s,v,p);h.echo(a);}
  if(k==='3b'){const before=t.shield+t.health;hit(t,n-1);if(t.shield+t.health<before)put(s,'prevent',{team:a.team,expiry:'turn',on:stamp(a),n:1});h.echo(a);}break;}
 case 'sig_reel_in':{
  need(crew(t)&&t!==a&&los(a,t,e.range),'legal crew target required');const ally=t.team===a.team,delta=line(h,a.position,t.position);need(delta,'crew must be aligned');const m=e.pull,n=e.friendlyShield,orig={...t.position};
  if(k==='1b'){need(ally&&(!h.carrier(a)&&!h.carrier(t)||near(h,a,t)),'legal allied swap');h.swap(a,t);need(eq(a.position,orig),'swap denied');addShield(t,n);}
  else if(k==='2a'){need(!ally,'choose enemy anchor');const path=[];let tip=a.position;for(let i=0;i<m;i++){tip=plus(tip,delta);if(!h.free(tip))break;path.push(tip);if(h.carrier(a))break;}need(path.length,'no room to haul');h.move(a,path,m);}
  else{if(k==='1a')need(ally&&Number.isInteger(o.n)&&o.n>=1&&o.n<=m,'invalid rescue distance');if(k==='2b')need(!ally&&m>1&&Array.from({length:m},(_,i)=>plus(t.position,delta,-(i+1))).every(x=>h.open(x)),'cannot trade an unavailable pull step');if(k==='3a'||k==='3b')need(ally,'must rescue an allied crew');
   const len=k==='1a'?o.n:k==='2b'?m-1:m;const moved=h.force(a,t,len,true);need(moved>0&&(k!=='1a'||moved===len),'did not actually pull');if(k==='2b'){need(crew(t),'target did not survive');h.mark(t,a.team);}
   if(k==='3a'){need(near(h,a,t),'rescued ally must end adjacent');addShield(a,n);}else if(ally)addShield(t,n);
   if(k==='3b'){need(crew(t)&&moved<m&&!h.carrier(t),'no unused rescue step');heldTurn(s,a,t,'longMove',{n:1});}
  }break;}
 case 'sig_repulsor':{
  if(k==='2b'){selected(t,1);need(friendly(t)&&near(h,a,t),'boost adjacent ordinary crew');need(h.force(a,t,1,false)>0,'boost obstructed');break;}
  target();const delta=line(h,a.position,t.position);need(near(h,a,t)&&delta,'adjacent target required');const ahead=plus(t.position,delta);
  if(k==='1a'){need(['push','hit'].includes(o.mode),'choose one packet');if(o.mode==='push')need(crew(t)&&h.force(a,t,1,false)>0,'no displacement');else hit(t,e.damage);}
  if(k==='1b'){need(crew(t)&&t.shield,'pre-hit shield needed');hit(t,e.damage);if(living(t))seize(t,1);}
  if(k==='2a'){need(crew(t)&&!h.open(ahead)&&lateral(h,delta,t.position,o.hex)&&h.open(o.hex),'choose a legal lateral destination at geometric block');need(h.forceDir(a,t,o.hex)>0,'displacement blocked');hit(t,e.damage);}
  if(k==='3a'){need(crew(t)&&!h.open(ahead),'straight push must be geometrically blocked');const dest=plus(a.position,delta,-1);need(h.free(dest),'no recoil');h.move(a,[dest],1);}
  if(k==='3b'){
   const blocker=h.at(ahead),from={...a.position};
   // The actual straight push destination is two hexes from the caster,
   // never the adjacent target itself. Replace the entire hit + push.
   need(crew(t)&&friendly(blocker)&&blocker!==a&&!h.open(ahead)&&(!o.peer||o.peer===blocker.id),'straight push must be blocked by your crew');
   need(!h.carrier(a)&&!h.carrier(blocker)&&!h.rooted(a)&&!h.rooted(blocker)&&!h.frozen(a)&&!h.frozen(blocker),'both endpoints must be mobile noncarriers');
   h.swap(a,blocker);need(crew(a)&&crew(blocker)&&eq(a.position,ahead)&&eq(blocker.position,from),'friendly blocker swap was prevented');
  }
  if(k==='1b'||k==='2a'||k==='1a'&&o.mode==='hit')h.echo(a);break;}
 case 'sig_backstep':{
  const origin={...a.position},path=c.path||[],max=e.maxStepsAfter||2,firstBudget=max-1,occ=path.map(p=>h.at(p)),cross=occ.filter(Boolean);
  if(k!=='3a'||o.phase!=='after')target();else need(enemy(t),'select a live enemy');
  if(['1a','2b','3b'].includes(k))need(path.length<=firstBudget&&h.routes(a,max,false).some(q=>q.length>path.length&&path.every((v,i)=>eq(q[i],v))),'cannot fund final retreat step');
  if(k==='1a'){need(friendly(v)&&near(h,v,a)&&room(v),'choose departing neighbor');h.gift(v,1);}
  if(k==='1b')need(path.length&&a.mark,'must actually disengage while marked');
  if(k==='2a'||k==='3a')need(path.length>=2&&cross.length===1&&friendly(cross[0])&&!occ.at(-1),'cross exactly one friend');
  if(k==='2b')need(path.length,'must vacate a cell');if(k==='3b')need(friendly(v)&&near(h,v,a)&&o.hex&&h.dist(v.position,o.hex)===1,'select departing ally and legal step');
  const before=k!=='3a'||o.phase==='before';if(k==='3a')need(['before','after'].includes(o.phase),'select damage phase');if(before)hit(t,e.damage-(k==='1b'?1:0));if(path.length&&living(a))h.move(a,path,max,k==='2a'||k==='3a');
  if(k==='3a'&&!before){target();hit(t,e.damage);}if(k==='1b'&&living(a)&&!eq(a.position,origin))a.mark=null;if(k==='2b'&&living(a))ground(s,'shieldCell',a,path.length===1?origin:path.at(-2),h,{n:1});if(k==='3b'&&living(a))h.move(v,[o.hex],1);h.echo(a);break;}
 case 'sig_snatch':{
  need(s.objective==='heist'&&!h.carrier(a),'Core Heist only; caster cannot already carry');const n=e.pickupShield,path=c.path||[];
  if(k==='3b'){const carrier=h.byId(s.core.carrierId);need(!path.length&&s.core.mode==='carried'&&enemy(carrier)&&near(h,a,carrier),'nearby opposing carrier required');held('drop',{on:stamp(a),carrier:stamp(carrier),n});break;}
  need(s.core.mode==='ground','need a ground core');
  if(k==='2b'){need(!path.length&&h.dist(a.position,s.core.position)===1&&friendly(v)&&near(h,a,v)&&room(v),'must already be beside ground core and escort');addShield(v,n);break;}
  if(path.length)h.move(a,path,e.maxSteps);need(crew(a),'carrier lost during movement');
  if(!h.carrier(a)){need(s.core.mode==='ground'&&h.dist(a.position,s.core.position)===1&&!h.at(s.core.position),'no eligible ground core');h.claim(a);}
  need(h.carrier(a),'must actually pick it up');s.extraction=null;
  if(k==='1a'){need(friendly(v)&&near(h,a,v)&&room(v),'need adjacent escort with shield room');addShield(v,n);}
  if(k==='1b'){held('antiForce',{on:stamp(a)});}
  if(k==='2a'||k==='3a'){need(friendly(v)&&near(h,a,v)&&!h.frozen(v),'legal handoff receiver required');h.claim(v);if(k==='2a')addShield(a,n);else{need(o.to==='carrier'||o.to==='receiver','choose shield endpoint');addShield(o.to==='carrier'?a:v,n);}}
  break;}
 case 'sig_volt_arc':{
  target();const pos={...t.position},n=e.ops[0].amount,chip=e.ops[1].amount,allSplash=all.filter(x=>enemy(x)&&near(h,t,x)),old=t.shield;
  if(k==='1b')need(allSplash.includes(v)&&v.mark,'need marked splash recipient');if(k==='2a')need(allSplash.length&&ownGunNode(b)&&enemy(v)&&v!==t&&near(h,b,v)&&h.los(b.position,v.position),'invalid powered Circuit relay or funded target');
  if(k==='2b'){need(allSplash.length,'no splash recipients');for(const u of allSplash)h.mark(u,a.team);break;}
  if(k==='3a')need(ownGunNode(b)&&allSplash.includes(v)&&crew(v),'one ordinary splash packet must be surrendered');
  if(k==='3b')need(old>0&&friendly(v)&&near(h,a,v),'need shielded primary and adjacent friendly crew');
  hit(t,n);if(k==='2a')hit(v,chip,false);else for(const u of allSplash){if(k==='1b'&&u===v)u.mark=null;else if(k==='3a'&&u===v)held('prevent',{on:stamp(b),n:1});else hit(u,chip,false);}
  if(k==='3b'&&old>t.shield&&crew(v))held('prevent',{on:stamp(v),n:1});h.echo(a);break;}
 case 'sig_relay_gate':{
  const origin={...a.position},dest=c.hex,n=e.ops[1].amount;need(dest&&h.free(dest)&&!eq(origin,dest)&&h.dist(origin,dest)<=e.range,'ordinary blink range');
  if(k==='1b'){need(a.mark&&o.hex&&h.free(o.hex)&&h.dist(dest,o.hex)===1&&h.dist(origin,o.hex)<=e.range&&!eq(origin,o.hex),'eligible adjacent alternate and existing mark required');h.blink(a,o.hex,e.range);if(crew(a))a.mark=null;}
  else{if(k==='3a')need(friendly(v)&&v.cfVacated?.turn===s.globalTurn&&eq(v.cfVacated.hex,dest),'must recall recorded shielded Circuit departure');
   h.blink(a,dest,e.range);if(!crew(a))break;
   if(k==='2a'){need(ownGunNode(b)&&near(h,a,b)&&friendly(v)&&h.circuit(b).includes(v)&&room(v),'eligible circuit recipient');addShield(v,n);}
   if(k==='2b'){need(friendly(v)&&v!==a&&(h.dist(origin,v.position)===1||near(h,a,v))&&room(v),'choose one endpoint neighbor');addShield(v,n);}
   if(k==='3a'){need(v!==a&&h.circuit(a).includes(v)&&h.los(origin,dest),'runner not on caster circuit or no recorded visible hex');const within=h.dist(v.position,dest)<=1,redirect=Math.min(n,room(a),Math.max(0,room(v)-(within?n:0)));need(redirect>0,'recall needs an actual caster shield parcel and room on its recipient');delete v.cfVacated;for(const u of all)if(u!==a&&friendly(u)&&h.dist(u.position,dest)<=1)addShield(u,n);h.gift(v,redirect);}
   if(k==='3b'){
    // No normal team shield at arrival: one printed (level-resolved)
    // shield packet is stored at the actual vacated origin instead.
    need(eq(a.position,dest)&&h.free(origin)&&!(s.circuitParcels||[]).some(x=>x.hex&&eq(x.hex,origin)&&x.slot!=='sight'),'need actual completed blink and clear departure');
    held('returnCell',{hex:origin,n});h.event('returnCellLeft',{unitId:a.id,hex:{...origin}});
   }}
  break;}
 case 'sig_bastion_siege':{
  if(k==='1a'&&o.mode==='root'){need(enemy(t)&&crew(t)&&h.dist(a.position,t.position)<=e.range&&friendly(b)&&near(h,a,b)&&h.los(b.position,t.position),'need adjacent consenting sight origin');h.root(t);break;}
  target();const n=e.ops[0].amount;
  if(k==='1a'){need(o.mode==='hit','select one packet');hit(t,n);}
  if(k==='1b'){need(crew(t)&&h.warm(t),'requires Warm crew');hit(t,n);if(crew(t))h.mark(t,a.team);}
  if(k==='2a'){need(t.isBuilding&&['cannon','turret'].includes(t.kind)&&h.active(t)&&h.powered(t)&&!t.cfJam,'select active paid gun');t.cfJam=s.players[t.team].turnsStarted+1;}
  if(k==='2b'){need(crew(t)&&o.hex&&h.dist(t.position,o.hex)===1,'need neighboring location');ground(s,'rootCell',a,o.hex,h);}
  if(k==='3a'){need(crew(t)&&b?.isBuilding&&b.team===a.team&&['turret','cannon'].includes(b.kind)&&h.active(b)&&h.powered(b)&&h.dist(b.position,t.position)<=3,'choose an active friendly gun');hit(t,n);if(crew(t)){h.root(t);heldTurn(s,a,b,'gunSight',{target:t.id,hex:{...a.position}});}}
  if(k==='3b'){need(crew(t)&&h.rooted(t)&&crew(v)&&enemy(v)&&!h.rooted(v)&&near(h,t,v),'already rooted enemy and adjacent crew required');t.root=null;hit(t,n);if(crew(v))h.root(v);}break;}

 default:err('wrong spell');
 }
 h.event('circuitVariant',{unitId:a.id,kind:id+'.'+k});
}
// Enumerate from the normal card controls: the engine's dry-run filters failed board conditions without mutating the game.
export function options(s,a,ci,e,c,h){enumerationWork('generate');
 if(!cards[ci?.definitionId]||!crew(a))return[];if(O.owned[ci.definitionId])return O.options(s,a,ci,e,c,h);const out=[],id=ci.definitionId,us=entities(s),fr=us.filter(u=>(enumerationWork('scan'),crew(u)&&u.team===a.team)),fo=us.filter(u=>(enumerationWork('scan'),u.team!==a.team)),t=h.byId(c.targetId),r=s.units[c.recipientId];
 for(const k of cards[id]){enumerationWork('scan');if(owns(ci,k)){
  const simple=()=>out.push({k}),peers=xs=>{for(const v of xs){enumerationWork('scan');out.push({k,peer:v.id})}},hexes=x=>{if(x?.position)for(const p of rel(h,x.position,1)){enumerationWork('scan');if(h.free(p))out.push({k,hex:p})}};
  if(id==='sig_reel_in'&&t){if(k==='1a')for(let n=1;n<=e.pull;n++){enumerationWork('scan');out.push({k,n});}else simple();}
  if(id==='sig_repulsor'&&t){if(k==='1a')for(const mode of ['push','hit']){enumerationWork('scan');out.push({k,mode});}else if(k==='2a')hexes(t);else simple();}
  if(id==='sig_backstep'&&t){if(k==='1a')peers(fr.filter(u=>(enumerationWork('scan'),near(h,u,a))));else if(k==='3a')for(const phase of ['before','after']){enumerationWork('scan');out.push({k,phase});}else if(k==='3b'){for(const v of fr.filter(u=>(enumerationWork('scan'),near(h,a,u)))){enumerationWork('scan');for(const hex of rel(h,v.position,1)){enumerationWork('scan');if(h.free(hex))out.push({k,peer:v.id,hex});}}}else simple();}
  if(id==='sig_snatch'&&s.objective==='heist'){if(k==='1a'||k==='2a'||k==='2b')peers(fr.filter(u=>(enumerationWork('scan'),u!==a)));else if(k==='3a'){for(const u of fr.filter(v=>(enumerationWork('scan'),v!==a))){enumerationWork('scan');for(const to of ['carrier','receiver']){enumerationWork('scan');out.push({k,peer:u.id,to});}}}else simple();}
  if(id==='sig_volt_arc'&&t){if(k==='1b')peers(fo.filter(u=>(enumerationWork('scan'),near(h,t,u)&&u.mark)));if(k==='2b')simple();if(k==='3b')peers(fr.filter(v=>(enumerationWork('scan'),near(h,a,v))));if(k==='2a'||k==='3a')for(const b of us.filter(v=>(enumerationWork('scan'),v.team===a.team&&v.isBuilding))){enumerationWork('scan');for(const v of fo.filter(v=>(enumerationWork('scan'),v!==t&&near(h,k==='2a'?b:t,v)))){enumerationWork('scan');out.push({k,peer:v.id,via:b.id});}}}
  if(id==='sig_relay_gate'&&c.hex){if(k==='1b'){for(const hex of rel(h,c.hex,1)){enumerationWork('scan');if(h.free(hex))out.push({k,hex});}}if(k==='2a'){for(const b of us.filter(u=>(enumerationWork('scan'),u.isBuilding&&u.team===a.team&&h.dist(u.position,c.hex)===1))){enumerationWork('scan');for(const v of fr){enumerationWork('scan');out.push({k,via:b.id,peer:v.id});}}}if(k==='2b'||k==='3a')peers(fr);if(k==='3b')simple();}
  if(id==='sig_bastion_siege'&&t){if(k==='1a'){out.push({k,mode:'hit'});for(const b of fr.filter(u=>(enumerationWork('scan'),near(h,a,u)))){enumerationWork('scan');out.push({k,mode:'root',via:b.id});}}else if(k==='2b')hexes(t);else if(k==='3a'){for(const b of us.filter(v=>(enumerationWork('scan'),v.team===a.team&&v.isBuilding))){enumerationWork('scan');out.push({k,via:b.id});}}else if(k==='3b')peers(fo.filter(v=>(enumerationWork('scan'),near(h,t,v))));else simple();}
  if(id==='sig_siphon'&&r&&t){if(k==='1a')for(let n=1;n<Math.min(t.shield,e.shieldSteal);n++){enumerationWork('scan');out.push({k,n});}else if(k==='1b')simple();else if(k==='2b')hexes(r);else peers(fr.filter(v=>(enumerationWork('scan'),near(h,v,k==='3a'?t:r))));}
  if(id==='sig_intercept'&&t){if(k==='1a')peers([a,t]);else simple();}
  if(id==='sig_pulse'&&t?.mark){if(k==='2a')simple();else if(k==='3b')hexes(t);else if(k==='3a'){for(const b of fr.filter(u=>(enumerationWork('scan'),u.shield&&near(h,t,u)))){enumerationWork('scan');for(const v of fo.filter(x=>(enumerationWork('scan'),x.mark&&x!==t&&h.dist(x.position,b.position)<=e.secondaryRange))){enumerationWork('scan');out.push({k,via:b.id,peer:v.id});}}}else peers(fo.filter(u=>(enumerationWork('scan'),u!==t&&h.dist(u.position,t.position)<=e.secondaryRange)));}
  if(id==='sig_primer'&&t){if(k==='1b')peers(fr.filter(u=>(enumerationWork('scan'),u.mark)));else if(k==='3a')peers(fr.filter(u=>(enumerationWork('scan'),near(h,a,u))));else if(k==='2b')peers(fo.filter(u=>(enumerationWork('scan'),u.mark&&near(h,u,t))));else simple();}
  if(id==='sig_consume_signal'&&t?.mark){if(k==='1a')peers(fo.filter(u=>(enumerationWork('scan'),near(h,t,u))));else if(k==='1b')hexes(a);else if(k==='2b'){for(const v of fo.filter(u=>(enumerationWork('scan'),u.shield&&near(h,u,t)))){enumerationWork('scan');for(const b of fr.filter(u=>(enumerationWork('scan'),near(h,u,v)))){enumerationWork('scan');out.push({k,peer:v.id,via:b.id});}}}else if(k==='3a')peers(fr);else simple();}
 }}return out;
}
