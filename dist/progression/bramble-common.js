import {enumerationWork} from '../search-enumeration.js';
// Bramblefolk shared spell evolutions. All entries are public alternatives to ONE ordinary
// paid cast. The namesake is not the caster requirement. IDs/levels stay with the card.
const supportTracks={
 sig_hazel_feast:[null,'sporeHeal','escrow','sporeShield','spareHeal','braceFull'],
 sig_willow_rally:[null,'resist','neighborHeal','fieldMedic','relayPower','unmarkWard'],
 sig_maple_pantry:[null,'keepDose','bandage','otherPatient','surplus','cleanGuard'],
 sig_kingnut_crown:['narrow','spare','newCenter','localRing','intercept','royalShare']
};
const tracks={...supportTracks,
 sig_flint_bomb:[null,'splitBlast','bounce','disarm','scatter','lastSpark'],
 sig_tuck_ransom:['mercy','toll','note','ultimatum','mercyGuard','mercySelf'],
 sig_scout_ambush:['trapShot','originShot','lookaround','exitMark','friendSafe','spotShield'],
 sig_burrow_trap:['letPass','stripMark','rootTrap','oneWay','recover','lookout'],
 sig_nib_volley:[null,'paint','overhead','cacheLaunch','landing','lastAcorn'],
 sig_pip_pocket:['dust','pass','farMark','brace','lateral','flankGift'],
 sig_bramble_stampede:['sidestep','circle','unblock','originate','oneWalker','follow'],
 sig_oak_ram:['angle','mercyPush','clear','protect','follow','relayPush'],
};
const crew=u=>!!u?.position&&u.health>0&&!u.isGeneral&&!u.isBuilding,live=u=>u?.position&&u.health>0,xy=p=>p&&Number.isSafeInteger(p.q)&&Number.isSafeInteger(p.r)&&Object.keys(p).length===2;
const eq=(p,q)=>p&&q&&p.q===q.q&&p.r===q.r,near=(h,u,v)=>!!(u?.position&&v?.position&&h.dist(u.position,v.position)===1);
const dir=(h,p,q)=>{let n=h.dist(p,q);if(!n)return null;const z={q:(q.q-p.q)/n,r:(q.r-p.r)/n};return h.dirs.some(d=>eq(d,z))?z:null;},plus=(p,d)=>({q:p.q+d.q,r:p.r+d.r});
const friendly=(s,a)=>Object.values(s.units).filter(v=>crew(v)&&v.team===a.team);
const hostile=(s,a)=>Object.values(s.units).concat(Object.values(s.buildings)).filter(v=>live(v)&&v.team!==a.team);
const ally=(a,v)=>crew(v)&&v.team===a.team,available=(v)=>Math.max(0,(v?.isGeneral?2:3)-(v?.shield||0)-(v?.pressureDressing?1:0));
const rng=(h,a,t,n)=>!!live(t)&&h.dist(a.position,t.position)<=Math.min(n,t.team!==a.team&&t.isGeneral?2:Infinity),visible=(h,a,t,n)=>rng(h,a,t,n)&&h.los(a.position,t.position);
const allIn=(h,s,a,center,n)=>Object.values(s.units).filter(v=>live(v)&&v.team===a.team&&h.dist(center,v.position)<=n);
const isPush=(id)=>['sig_pip_pocket','sig_bramble_stampede','sig_oak_ram'].includes(id);
export const bindings={};function rebuild(){for(const [id,ks]of Object.entries(tracks))ks.forEach((k,i)=>{if(k)bindings[id+'.'+(1+(i>>1))+'.'+'ab'[i%2]]={hook:'brambleCommon.'+id+'.'+k,...({
 royalShare:{summary:'After one paid cast, the wounded recipient may transfer one fresh shield to its neighboring nominated ally by immediately taking a legal paid Move. A delayed or lost grant cannot be transferred.'},
 recover:{summary:'At the start of the turn the untriggered trap reaches its natural expiry, the original caster can enter that cell once to recover one shield before ending its turn.'},
 relayPower:{summary:'Redirect one printed next-hit power parcel to an adjacent crew just outside the original ring; all other printed parcels are unchanged.'},
 toll:{summary:'Remove one existing shield before the hit, triggering a real shield break if it was the final shield, then deal one less printed damage.'},
 lastAcorn:{summary:'Withhold the last damage point for the surviving target’s actual next displacement during this turn, otherwise it expires.'}
 }[k]||{})};});}rebuild();
export const supports=id=>Object.hasOwn(tracks,id);
const has=(c,k)=>Array.isArray(tracks[c?.definitionId])&&tracks[c.definitionId].includes(k)&&!!c.training?.hooks?.['brambleCommon.'+c.definitionId+'.'+k];
function cell(s,h,a,p,kind,amount=1,extra={}){h.need(xy(p)&&!s.bcFields?.some(f=>eq(f.p,p))&&!(s.zones||[]).some(f=>eq(f.position,p))&&(!s.bcFields||s.bcFields.filter(f=>f.team===a.team).length<6),'Cell already licensed or field limit reached');const f={p:{...p},team:a.team,source:a.id,sourceLife:a.deployments,kind,amount,until:s.players[a.team].turnsStarted+1,...extra};(s.bcFields??=[]).push(f);h.event('brambleField',{actorId:a.id,hex:p,kind});return f;}
function transfer(s,h,a,v){h.need(ally(a,v)&&v!==a&&a.shield>=1&&available(v)>0,'Supply one existing shield to a different crew with room');a.shield--;h.gift(v,1);}
function hitThen(h,a,t,n,fn){if(n>0)h.hit(a,t,n,true);if(live(a))fn();}
function basicInto(s,h,v,p){h.need(crew(v)&&!h.carries(v)&&!h.frozen(v)&&!h.rooted(v)&&v.basicMoveTurn!==s.globalTurn&&s.players[v.team].energy>=h.cost+1&&h.canStep(v,p),'Pay for a legal unspent ordinary Move');s.players[v.team].energy--;h.paidStep(v,p);}
function flankStep(h,a,t,p){if(!h.canStep(a,p))return false;let d=dir(h,a.position,t.position);return d&&!eq(plus(a.position,d),p)&&!eq(plus(a.position,{q:-d.q,r:-d.r}),p);}
export function* options(s,a,c,e,h){enumerationWork('generate');
 if(!supports(c?.definitionId)||!crew(a))return;const id=c.definitionId,us=friendly(s,a),foes=hostile(s,a);
 for(const k of tracks[id]){enumerationWork('scan');if(!k||!has(c,k))continue;
 if(isPush(id))for(const t of foes.filter(u=>(enumerationWork('scan'),visible(h,a,u,e.range)))){enumerationWork('scan');const build=(obj={})=>({targetId:t.id,brambleSpell:{k,...obj}}),d=dir(h,a.position,t.position),b=d?h.at(plus(t.position,d)):null;
  if(['dust','farMark','mercyPush','follow'].includes(k))yield build();
  else if(['sidestep','lateral'].includes(k)){for(const p of h.neighbors(a.position).filter(p=>(enumerationWork('scan'),flankStep(h,a,t,p)))){enumerationWork('scan');yield build({p});}}
  else if(k==='oneWalker'){for(const u of [a,b].filter(u=>(enumerationWork('scan'),ally(a,u)))){enumerationWork('scan');for(const p of h.neighbors(u.position).filter(p=>(enumerationWork('scan'),h.canStep(u,p)))){enumerationWork('scan');yield build({u:u.id,p});}}}
  else if(k==='unblock'){if(ally(a,b))for(const p of h.neighbors(b.position).filter(p=>(enumerationWork('scan'),h.canStep(b,p)))){enumerationWork('scan');yield build({u:b.id,p});}}
  else {for(const u of us.filter(u=>(enumerationWork('scan'),u!==a&&(near(h,u,t)||near(h,u,a))))){enumerationWork('scan');yield build({u:u.id});}}
 }
 else yield* nonPushOptions(s,a,c,e,h,k,us,foes);
 }}
export function cast(s,a,c,e,cmd,h){const id=c.definitionId,o=cmd.brambleSpell,k=o?.k,t=s.units[cmd.targetId]||s.buildings[cmd.targetId],u=s.units[o?.u],v=s.units[o?.v],n=Math.min(e.ops[0].amount||0,e.ops[0].maxDamage??99);
 h.need(crew(a)&&has(c,k)&&o&&Object.getPrototypeOf(o)===Object.prototype&&Object.keys(o).every(key=>['k','u','v','p','how','direction'].includes(key))&&(!('p'in o)||xy(o.p)),'Invalid or unequipped Bramble spell order');
 const allowed={dust:'',pass:'u',farMark:'',brace:'u',lateral:'p',flankGift:'u',sidestep:'p',circle:'u',unblock:'up',originate:'u',oneWalker:'up',follow:'',angle:'u',mercyPush:'',clear:'u',protect:'u',relayPush:'u',sporeHeal:'uv',escrow:'up',sporeShield:'u',spareHeal:'uv',braceFull:'u',resist:'u',neighborHeal:'uv',fieldMedic:'u',relayPower:'uv',unmarkWard:'up',keepDose:'how',bandage:'',otherPatient:'u',surplus:'u',cleanGuard:'',narrow:'udirection',spare:'v',newCenter:'u',localRing:'u',intercept:'u',royalShare:'uv',splitBlast:'u',bounce:'p',disarm:'p',scatter:'up',lastSpark:'u',mercy:'',toll:'',note:'',ultimatum:'',mercyGuard:'u',mercySelf:'',trapShot:'p',originShot:'u',lookaround:'u',exitMark:'',friendSafe:'phow',spotShield:'u',letPass:'how',stripMark:'',rootTrap:'',oneWay:'direction',recover:'',lookout:'',paint:'',overhead:'u',cacheLaunch:'u',landing:'p',lastAcorn:''}[k]||'';
 h.need(Object.keys(o).every(key=>key==='k'||allowed.includes(key))&&(!cmd.hex||id==='sig_burrow_trap')&&!cmd.path,'Competing or irrelevant option fields');
 if(isPush(id)){
 h.need(!cmd.hex&&!cmd.path&&visible(h,a,t,e.range)&&t.team!==a.team,'Choose a normally reachable hostile target');const orig={...t.position},d=dir(h,a.position,orig),dest=d&&plus(orig,d),blocker=dest&&h.at(dest),plain=()=>{if(live(a)&&crew(t)&&d)return h.push(a,t);return 0;},ordinary=()=>{h.hit(a,t,n,true);return plain();};
 const allyCaster=ally(a,u)&&u!==a&&near(h,u,a),allyVictim=ally(a,u)&&u!==a&&near(h,u,t);
 if(k==='dust'){h.hit(a,t,n,true);h.need(live(t),'Only surviving targets can be Marked');h.mark(t,a.team);}
 else if(k==='pass'){h.need(allyVictim&&a.bcGiftTurn!==s.globalTurn,'Once per turn, use a crew by the soon-vacated hex');h.need(ordinary()===1&&live(a),'Target must actually be pushed');transfer(s,h,a,u);a.bcGiftTurn=s.globalTurn;}
 else if(k==='farMark'){h.need(plain()===1&&t.position,'Target must actually be pushed');const p=plus(t.position,d);h.need(h.free(p)&&h.los(a.position,p),'Free visible cell beyond push required');cell(s,h,a,p,'mark');}
 else if(k==='brace'){h.need(d&&crew(t)&&!h.wouldPush(a,t)&&allyVictim&&available(u)>0,'Need a blocked push and supporting crew');h.hit(a,t,n-1,true);if(crew(t))h.need(plain()!==1,'Push was not blocked');h.gift(u,1);}
 else if(k==='lateral'){h.need(flankStep(h,a,t,o.p),'Take one legal lateral step');h.need(ordinary()===1&&live(a),'Need a successful straight push');h.walk(a,[o.p],1);}
 else if(k==='flankGift'){h.need(t.shield>0&&allyVictim,'Choose a shielded target and supporting flanker');transfer(s,h,a,u);plain();}
 else if(k==='sidestep'){h.need(flankStep(h,a,t,o.p),'Lateral hex needed');hitThen(h,a,t,n-1,()=>h.walk(a,[o.p],1));}
 else if(k==='circle'){h.need(allyVictim,'A pack crew must flank the enemy');h.hit(a,t,n,true);h.need(live(t),'Victim must survive');h.mark(t,a.team);}
 else if(k==='unblock'||k==='oneWalker'){h.need(ally(a,u)&&(u===blocker||k==='oneWalker'&&u===a)&&h.canStep(u,o.p),'Only the caster or the friendly push blocker may use that step');if(k==='unblock')h.need(u!==a,'Move the blocking crew instead of moving victim');h.hit(a,t,n,true);if(live(a)&&live(u))h.walk(u,[o.p],1);}
 else if(['angle','originate','relayPush'].includes(k)){h.need(allyCaster&&crew(t)&&dir(h,u.position,t.position)&&h.los(u.position,t.position)&&h.wouldPush(u,t),'Use an adjacent caster-side origin aligned for a legal push');if(k==='angle')h.need(allyVictim,'Supporter must flank the victim');h.hit(a,t,n-(k==='angle'?1:0),true);if(live(a)&&live(u)&&live(t))h.push(u,t);}
 else if(k==='follow'){h.need(crew(t)&&near(h,a,t)&&ordinary()===1&&live(a),'Only a real adjacent vacated cell permits a paid follow-up');basicInto(s,h,a,orig);}
 else if(k==='mercyPush'){h.need(crew(t)&&h.lethal(a,t,n)&&h.wouldPush(a,t),'Require normally lethal hit and legal push');h.spare(a,t,n);h.need(t.health===1&&plain()===1,'Victim must survive a legal push at 1 HP');h.mark(t,a.team);}
 else if(k==='clear'){h.need(allyCaster&&u.health<h.max(u)&&u.mark,'Need a wounded, Marked adjacent friendly crew');h.hit(a,t,n-1,true);u.mark=null;plain();}
 else if(k==='protect'){h.need(u===blocker&&allyVictim&&available(u)>0,'Friendly crew must actually block push');h.hit(a,t,n-1,true);h.gift(u,1);plain();}
 }else nonPushCast(s,a,c,e,cmd,h,k,t,u,v,n);
 h.event('brambleSpell',{actorId:a.id,targetId:t?.id,kind:k});
}

function packet(s,h,a,t,k,n,extra={}){h.need(live(t)&&!t.bcReceipts?.[k],'One active packet of this kind per recipient');(t.bcReceipts??={})[k]={n,team:a.team,source:a.id,sourceLife:a.deployments,life:t.deployments,until:s.players[a.team].turnsStarted+1,...extra};}
function take(s,t,k){const f=t?.bcReceipts?.[k];if(!f)return null;delete t.bcReceipts[k];return f.life===t.deployments?f:null;}
function cleanAll(h,t){let changed=!!(t.mark||t.spores||t.root||t.chill||t.frozen);t.mark=null;t.spores=0;t.root=null;if(t.chill||t.frozen)h.thaw(t);return changed;}
const actual=(u,h,n)=>Math.max(0,Math.min(n,h.max(u)-u.health));
function* nonPushOptions(s,a,c,e,h,k,us,foes){
 const id=c.definitionId;const build=(t,o)=>({...t&&{targetId:t.id},brambleSpell:{k,...o}});
 if(!supportTracks[id]){yield* offenseOptions(s,a,c,e,h,k,us,foes);return;}
 if(id==='sig_maple_pantry'){for(const t of us.filter(t=>visible(h,a,t,e.range))){if(k==='keepDose'){for(const how of ['mark','spores','root','chill','frozen'].filter(n=>t[n]))yield build(t,{how});}else if(k==='otherPatient'||k==='surplus'){for(const u of us.filter(v=>v!==t&&near(h,v,k==='otherPatient'?a:t)))yield build(t,{u:u.id});}else yield build(t,{});}return;}
 if(id==='sig_kingnut_crown'){
 if(k==='narrow'){for(const u of us.filter(v=>v.mark&&h.dist(v.position,a.position)<=1))for(let direction=0;direction<6;direction++)yield build(null,{u:u.id,direction});}
 else if(k==='spare'){for(const v of foes)yield{brambleSpell:{k,v:v.id}};}
 else for(const u of us.filter(v=>near(h,a,v)||k==='intercept'&&v===a)){if(k==='royalShare'){for(const v of us.filter(v=>v!==u))yield build(null,{u:u.id,v:v.id});}else yield build(null,{u:u.id});}
 return;}
 for(const u of us.filter(v=>h.dist(a.position,v.position)<=e.ops[0].radius)){
 if(k==='sporeHeal'){yield build(null,{u:u.id});for(const v of us.filter(v=>v.id>u.id&&h.dist(v.position,a.position)<=e.ops[0].radius))yield build(null,{u:u.id,v:v.id});}
 else if(k==='escrow'||k==='unmarkWard'){for(const p of h.neighbors(u.position).filter(p=>h.free(p)&&h.dist(p,a.position)<=e.ops[0].radius))yield build(null,{u:u.id,p});}
 else if(['spareHeal','neighborHeal','relayPower'].includes(k)){for(const v of us.filter(v=>near(h,v,u)))yield build(null,{u:u.id,v:v.id});}
 else yield build(null,{u:u.id});
 }
}
function nonPushCast(s,a,c,e,cmd,h,k,t,u,v,n){
 const id=c.definitionId,o=cmd.brambleSpell;if(!supportTracks[id]){offenseCast(s,a,c,e,cmd,h,k,t,u,v,n);return;}
 if(id==='sig_maple_pantry'){h.need(ally(a,t)&&visible(h,a,t,e.range),'Select a normally reachable crew patient');const missing=h.max(t)-t.health,unused=Math.max(0,n-missing);
 if(k==='keepDose'){h.need(t[o.how]&&['mark','spores','root','chill','frozen'].includes(o.how)&&missing>=n,'Choose one actual harm and a usable existing heal');if(o.how==='spores')t.spores=0;else if(o.how==='chill'||o.how==='frozen')h.thaw(t);else t[o.how]=null;h.heal(t,n-1);packet(s,h,a,t,'release',1,{end:s.globalTurn});}
 else if(k==='bandage'){cleanAll(h,t);packet(s,h,a,t,'bandage',n);}
 else if(k==='otherPatient'){h.need(ally(a,u)&&u!==t&&near(h,a,u)&&actual(u,h,n)>0,'Choose another wounded crew beside the caster');cleanAll(h,t);h.heal(u,n);}
 else if(k==='surplus'){h.need(unused>0&&ally(a,u)&&near(h,t,u)&&actual(u,h,1)>0,'Requires real overheal and an injured neighbor');h.heal(t,n);cleanAll(h,t);h.heal(u,1);}
 else if(k==='cleanGuard'){h.need(unused>0&&available(t)>0&&cleanAll(h,t),'Requires an actual cleanse plus overheal and shield space');h.heal(t,n);h.gift(t,1);}return;}
 h.need(!cmd.targetId&&!cmd.hex&&!cmd.path,'This is an area effect');const allies=allIn(h,s,a,a.position,e.ops[0].radius),guard=e.ops[1].amount;
 if(id==='sig_hazel_feast'){h.need(ally(a,u)&&allies.includes(u),'Choose a crew in the printed area');const missed=Math.max(0,n-(h.max(u)-u.health)),wounded=u.health<h.max(u),clean=k==='sporeHeal'?[u,...v?[v]:[]]:[];
 if(k==='sporeHeal')h.need(clean.every(q=>crew(q)&&q.team===a.team&&allies.includes(q)&&q.health<h.max(q)&&q.spores>0)&&new Set(clean).size===clean.length,'Choose up to two distinct wounded spored crew');
 if(k==='spareHeal')h.need(missed>0&&ally(a,v)&&near(h,u,v),'Must redirect a point not used on its original patient');
 for(const w of allies){if(clean.includes(w))w.spores--;else h.heal(w,n);}
 if(k==='spareHeal'){h.need(actual(v,h,1)>0,'Receiving neighbor must still be wounded');h.heal(v,1);}
 for(const w of allIn(h,s,a,a.position,e.ops[1].radius)){if(w!==u||!['escrow','sporeShield','braceFull'].includes(k)){h.printShield(w,guard);continue;}
 h.need(available(u)>0,'A real shield share must be surrendered');
 if(k==='escrow'){h.need(h.free(o.p)&&h.dist(u.position,o.p)===1&&h.dist(a.position,o.p)<=e.ops[1].radius,'Choose empty cell in the ring');cell(s,h,a,o.p,'supply',Math.min(available(u),guard),{end:true});}
 if(k==='sporeShield'){h.need(u.spores>0,'Need one Spore');u.spores--;}
 if(k==='braceFull'){h.need(wounded&&u.health===h.max(u),'Must heal selected original patient to full');packet(s,h,a,u,'brace',1);}
 }return;}
 if(id==='sig_willow_rally'){h.need(ally(a,u)&&allies.includes(u),'Choose crew in printed aura');if(k!=='fieldMedic')h.need((u.power||0)<n,'A real offensive buff must be available to give up');
 for(const w of allies)if(w!==u||k==='fieldMedic')w.power=Math.max(w.power||0,n);
 for(const w of allIn(h,s,a,a.position,e.ops[1].radius))if(w!==u||k!=='fieldMedic')h.heal(w,guard);
 if(k==='resist')packet(s,h,a,u,'brace',1);
 if(k==='neighborHeal'){h.need(ally(a,v)&&near(h,u,v)&&actual(v,h,1)>0,'Choose wounded neighbor');h.heal(v,1);}
 if(k==='fieldMedic'){h.need(actual(u,h,guard)>0,'Only the printed healing of a wounded recipient can be held');packet(s,h,a,u,'stepHeal',guard,{end:s.globalTurn});}
 if(k==='relayPower'){h.need(ally(a,v)&&near(h,u,v)&&!allies.includes(v)&&(v.power||0)<n,'Nominate neighbor outside the printed power ring');v.power=n;}
 if(k==='unmarkWard'){h.need(h.free(o.p)&&h.dist(u.position,o.p)===1&&h.dist(a.position,o.p)<=e.ops[0].radius,'Choose open neighboring cell in the ring');cell(s,h,a,o.p,'cleanMark');}
 return;}
 if(id==='sig_kingnut_crown'){const holder=s.units[o.v]||s.buildings[o.v],center=k==='localRing'?u:a,centerShield=k==='newCenter'?u:a;
 if(k==='localRing'||k==='newCenter')h.need(ally(a,u)&&near(h,a,u),'Choose adjacent living crew');const damaged=hostile(s,a).filter(w=>h.dist(center.position,w.position)<=e.ops[0].radius&&h.los(center.position,w.position)&&(!w.isGeneral||h.dist(a.position,w.position)<=2));
 if(k==='spare')h.need(damaged.includes(holder),'Selected hostile must be inside the visible damage ring');
 let chosen=damaged;
 if(k==='narrow'){h.need(Number.isInteger(o.direction)&&o.direction>=0&&o.direction<6&&ally(a,u)&&u.mark&&h.dist(a.position,u.position)<=1,'Choose a visible ray and Marked crew');const d=h.dirs[o.direction],edge=plus(a.position,d);chosen=damaged.filter(w=>h.dist(edge,w.position)<h.dist(a.position,w.position));h.need(damaged.length>chosen.length&&damaged.some(w=>!chosen.includes(w)&&h.wouldHurt(a,w,n)),'Need genuinely omitted damage to fund a cleanse');u.mark=null;}
 if(k==='spare')chosen=chosen.filter(w=>w!==holder);
 for(const w of chosen)if(live(a)&&live(w)&&s.phase==='actions')h.hit(a,w,n,true);
 if(k==='localRing'||s.phase!=='actions'||!a.position)return;
 const shielded=allIn(h,s,a,centerShield.position,e.ops[1].radius);
 if(k==='intercept'||k==='royalShare')h.need(ally(a,u)&&shielded.includes(u)&&available(u)>0,'Select a crew actually due part of this shield packet');
 for(const w of shielded){if(k==='intercept'&&w===u){packet(s,h,a,u,'ward',Math.min(guard,available(u)));continue;}const old=w.shield;h.printShield(w,guard);if(k==='royalShare'&&u===w){h.need(ally(a,v)&&v!==u&&u.health<h.max(u)&&u.shield>old,'Need wounded crew which really received shield and intended distinct crew');packet(s,h,a,u,'newShield',1,{other:v.id,otherLife:v.deployments,remaining:w.shield,created:s.nextCommandSequence,end:s.globalTurn});}}
 }
}

export function release(s,u,h){h.need(crew(u)&&u.team===s.activeTeam&&u.bcReceipts?.release?.end===s.globalTurn&&actual(u,h,1)>0,'Select a living wounded patient with one withheld dose');const f=take(s,u,'release');h.need(f,'Original patient required');h.heal(u,f.n);}
export function afterBasic(s,u,k,h){if(k!=='step'||!crew(u)||!s.events.some(e=>e.type==='move'&&e.unitId===u.id))return;const f=take(s,u,'stepHeal');if(f?.end===s.globalTurn)h.heal(u,f.n);const g=take(s,u,'newShield'),v=g&&s.units[g.other];if(g&&g.end===s.globalTurn&&s.nextCommandSequence===g.created+1&&v?.deployments===g.otherLife&&ally(u,v)&&near(h,u,v)&&available(v)>0&&u.shield>=g.remaining){u.shield--;h.gift(v,1);}}
export function consumeBrace(s,u,h){if(!u.bcReceipts?.brace)return false;return !!take(s,u,'brace');}
export function healthWard(s,t,n,h){if(n<=0)return 0;let mercy=0;const g=t.bcReceipts?.mercyGuard,x=g&&s.units[g.victim];if(g){take(s,t,'mercyGuard');if(crew(x)&&x.deployments===g.victimLife&&x.mark?.sourceTeam===g.team&&x.mark.expiresAfterSourceTurn===g.markExpiry&&x.mark.brambleReceipt===g.markToken&&near(h,t,x)){x.mark=null;mercy=1;}}
 if(mercy>=n)return mercy;const f=take(s,t,'ward');return mercy+Math.min(f?.n||0,n-mercy);}
export function afterHit(s,u,wound,shieldLost,h){if(shieldLost>0)take(s,u,'newShield');if(wound>0&&live(u)){const f=take(s,u,'bandage');if(f)h.heal(u,f.n);}if(!live(u))delete u.bcReceipts;}
function trapCells(s,a,e,h){return h.cells().filter(p=>h.free(p)&&!s.bcFields?.some(f=>eq(f.p,p))&&!s.zones?.some(f=>eq(f.position,p))&&h.dist(a.position,p)<=e.range&&h.los(a.position,p));}
function* offenseOptions(s,a,c,e,h,k,us,foes){
 const id=c.definitionId,build=(t,o={})=>({...t&&{targetId:t.id},brambleSpell:{k,...o}}),valid=foes.filter(t=>rng(h,a,t,e.range)),nearTrap=['trapShot','friendSafe','disarm'].includes(k);
 if(id==='sig_burrow_trap'){for(const p of trapCells(s,a,e,h))if(k==='oneWay'){for(let direction=0;direction<6;direction++)yield{hex:p,brambleSpell:{k,direction}};}else if(k==='letPass'){for(const how of ['keep','disarm'])yield{hex:p,brambleSpell:{k,how}};}else yield{hex:p,brambleSpell:{k}};return;}
 if(nearTrap){const spots=k==='disarm'?[...(s.zones||[]).filter(z=>z.team!==a.team).map(z=>z.position),...(s.bcFields||[]).filter(z=>z.team!==a.team&&isTrap(z)).map(z=>z.p)]:trapCells(s,a,e,h);for(const p of spots)if(k==='friendSafe'){for(const how of ['keep','disarm'])yield build(null,{p,how});}else yield build(null,{p});return;}
 for(const t of valid){
 if(k==='splitBlast'||k==='scatter'||k==='lastSpark'){for(const u of foes.filter(w=>crew(w)&&w!==t&&near(h,t,w)&&h.los(t.position,w.position))){
 if(k==='scatter'){for(const p of h.neighbors(t.position).filter(h.free))yield build(t,{u:u.id,p});}else yield build(t,{u:u.id});
 }}
 else if(k==='bounce'||k==='landing'){for(const p of h.neighbors(t.position).filter(h.free))yield build(t,{p});}
 else if(k==='mercyGuard'){for(const u of us.filter(v=>near(h,t,v)))yield build(t,{u:u.id});}
 else if(['originShot','lookaround','overhead','spotShield'].includes(k)){for(const u of us.filter(v=>v!==a&&near(h,v,k==='lookaround'?a:t)))yield build(t,{u:u.id});}
 else if(k==='cacheLaunch'){for(const b of Object.values(s.buildings).filter(v=>v.kind==='cache'&&v.team===a.team&&h.active(v)))yield build(t,{u:b.id});}
 else yield build(t);
 }
}
const mines=new Set(['mine','minePass','mineStrip','mineRoot','mineWay','mineRecover','mineSight','friendShot']);
const isTrap=f=>mines.has(f.kind)||f.kind==='impact'||f.kind==='mark';
function placeMine(s,h,a,p,k,n,extra={}){
 h.need(xy(p)&&h.free(p)&&!s.bcFields?.some(f=>eq(f.p,p))&&!s.zones?.some(f=>eq(f.position,p)),'Choose an empty unclaimed hex');
 h.need((s.bcFields||[]).filter(f=>f.team===a.team&&isTrap(f)).length+(s.zones||[]).filter(f=>f.team===a.team).length<3,'Three fields per side');
 return cell(s,h,a,p,k,n,extra);
}
function offenseCast(s,a,c,e,cmd,h,k,t,u,v,n){
 const id=c.definitionId,o=cmd.brambleSpell,hit=(w,amt,primary=true)=>{if(amt>0&&live(w)&&live(a)&&s.phase==='actions')h.hit(a,w,amt,primary);};
 const within=t=>visible(h,a,t,e.range),targetOK=t=>crew(t)&&t.team!==a.team,proof=h=>h.need(t&&t.team!==a.team&&within(t),'Choose a legal visible enemy');
 if(id==='sig_burrow_trap'){h.need(!cmd.targetId&&trapCells(s,a,e,h).some(p=>eq(p,cmd.hex)),'Choose normal visible free trap hex');const kind={letPass:o.how==='disarm'?'friendShot':'minePass',stripMark:'mineStrip',rootTrap:'mineRoot',oneWay:'mineWay',recover:'mineRecover',lookout:'mineSight'}[k];
 if(k==='letPass')h.need(['keep','disarm'].includes(o.how),'Choose harmless friendly handling');
 if(k==='oneWay')h.need(Number.isInteger(o.direction)&&o.direction>=0&&o.direction<6,'Choose one entry direction');
 placeMine(s,h,a,cmd.hex,kind,n,{until:s.players[a.team].turnsStarted+2,...k==='oneWay'&&{direction:{...h.dirs[o.direction]}}});return;}
 if(k==='disarm'){h.need(!cmd.targetId&&xy(o.p)&&h.dist(a.position,o.p)<=e.range&&h.los(a.position,o.p),'Select visible opponent trap');const ix=s.zones?.findIndex(z=>z.team!==a.team&&z.kind!=='spore'&&eq(z.position,o.p)),fx=s.bcFields?.findIndex(z=>z.team!==a.team&&isTrap(z)&&eq(z.p,o.p));h.need(ix>=0||fx>=0,'One actual hostile trap required');if(ix>=0)s.zones.splice(ix,1);else s.bcFields.splice(fx,1);return;}
 if(k==='trapShot'||k==='friendSafe'){h.need(!cmd.targetId&&trapCells(s,a,e,h).some(p=>eq(p,o.p)),'Choose visible empty approach hex');if(k==='friendSafe')h.need(['keep','disarm'].includes(o.how),'Choose harmless friendly handling');placeMine(s,h,a,o.p,k==='friendSafe'&&o.how==='disarm'?'friendShot':'minePass',n);return;}
 if(id==='sig_flint_bomb'){
 proof(h);const center={...t.position},ring=hostile(s,a).filter(w=>w!==t&&h.dist(center,w.position)===1&&h.los(center,w.position)&&(!w.isGeneral||h.dist(a.position,w.position)<=2)),secondary=e.ops[1].amount;
 if(k==='splitBlast'){h.need(ring.includes(u)&&crew(u)&&within(u)&&n>=2,'Split existing hit between two adjacent visible enemy crew');hit(t,n-1);hit(u,1,false);}
 if(k==='bounce'){h.need(h.free(o.p)&&h.dist(o.p,center)===1&&h.los(a.position,o.p),'Choose visible empty neighboring blast center');const targets=hostile(s,a).filter(w=>h.dist(w.position,o.p)===1&&h.los(o.p,w.position)&&(!w.isGeneral||h.dist(a.position,w.position)<=2));h.need(targets.length,'No target in bounced splash');for(const w of targets)hit(w,secondary,false);}
 if(k==='scatter'){h.need(ring.includes(u)&&h.free(o.p)&&h.dist(center,o.p)===1&&h.los(a.position,o.p),'Withhold part of a real ring victim packet');hit(t,n);for(const w of ring)hit(w,secondary-(w===u?1:0),false);if(live(a)&&s.phase==='actions')placeMine(s,h,a,o.p,'impact',1);}
 if(k==='lastSpark'){h.need(secondary>=2&&ring.includes(u)&&crew(u)&&h.lethal(a,u,secondary-1,false),'A real ring victim must die despite withholding its final point');const pos={...u.position};hit(t,n);for(const w of ring)hit(w,secondary-(w===u?1:0),false);h.need(!u.position&&h.free(pos)&&s.phase==='actions','Reserved blast must actually leave a vacated KO cell');placeMine(s,h,a,pos,'impact',1);}
 return;}
 if(id==='sig_tuck_ransom'){
 proof(h);h.need(targetOK(t),'Ransom alternatives target crew');
 if(['mercy','mercyGuard','mercySelf'].includes(k)){h.need(h.lethal(a,t,n),'Normally lethal hit required');const was=t.mark;if(k==='mercySelf')h.need(was&&available(a)>0,'Already Marked victim and room for shield required');h.spare(a,t,n);h.need(live(t)&&t.health===1&&live(a),'Merciful survivor required');
 if(k==='mercySelf'){t.mark=null;h.gift(a,1);}else{h.mark(t,a.team);if(k==='mercyGuard'){h.need(ally(a,u)&&near(h,t,u),'Choose eligible ally beside the merciful survivor');t.mark.brambleReceipt=s.nextCommandSequence;packet(s,h,a,u,'mercyGuard',1,{victim:t.id,victimLife:t.deployments,markExpiry:t.mark.expiresAfterSourceTurn,markToken:t.mark.brambleReceipt});}}}
 if(k==='toll'||k==='note'){h.need(t.shield>0,'Need real existing shield');h.breakShield(t);if(k==='toll')hit(t,n-1);else h.mark(t,a.team);}
 if(k==='ultimatum'){packet(s,h,a,t,'departHit',n,{from:{...t.position}});}
 return;}
 if(id==='sig_scout_ambush'||id==='sig_nib_volley'){
 h.need(live(t)&&t.team!==a.team,'Choose enemy');const spot=['originShot','lookaround','spotShield','overhead','cacheLaunch'].includes(k);
 if(spot){const origin=k==='cacheLaunch'?s.buildings[o.u]:u;h.need(origin?.position&&origin.team===a.team&&rng(h,a,t,e.range)&&h.los(origin.position,t.position),'Caster keeps range; spotter has sight');
 if(k==='cacheLaunch')h.need(origin.kind==='cache'&&h.active(origin)&&h.dist(a.position,origin.position)<=e.range&&h.los(a.position,origin.position),'Need visible active friendly cache');
 else h.need(ally(a,origin)&&origin!==a&&near(h,origin,k==='lookaround'?a:t),'Wrong spotter geometry');
 if(k==='originShot')h.need(h.dist(origin.position,t.position)<=e.range,'Alternate launch remains within printed range');
 hit(t,n-(k==='spotShield'||id==='sig_nib_volley'?1:0));if(k==='spotShield'){h.need(available(origin)>0,'Supporting crew must have shield capacity');h.gift(origin,1);}
 }else{proof(h);
 if(k==='exitMark'){h.need(targetOK(t),'Only crew can carry a departure warning');packet(s,h,a,t,'departMark',1,{from:{...t.position}});}
 if(k==='paint'){hit(t,n-1);h.need(live(t),'Mark only surviving target');h.mark(t,a.team);}
 if(k==='landing'){h.need(h.free(o.p)&&h.dist(t.position,o.p)===1&&h.los(a.position,o.p),'Adjacent escape cell required');hit(t,n-1);if(s.phase==='actions')placeMine(s,h,a,o.p,'impact',1);}
 if(k==='lastAcorn'){hit(t,n-1);h.need(crew(t),'Deferred impact requires survivor');packet(s,h,a,t,'departHit',1,{from:{...t.position},end:s.globalTurn});}
 }return;}
 throw Error('Unknown Bramble common card');
}
function source(s,f){const u=s.units[f.source];return live(u)&&u.deployments===f.sourceLife&&u.team===f.team?u:null;}
export function enter(s,u,h,prior){
 if(!live(u)||s.phase!=='actions')return;
 const tickets=u.bcReceipts||{};
 for(const k of ['departHit','departMark']){const f=tickets[k];if(!f||eq(f.from,u.position)||f.life!==u.deployments)continue;take(s,u,k);const a=source(s,f);if(a){if(k==='departHit')h.trap(a,u,f.n,u.position);else h.mark(u,f.team);}if(!live(u))return;}
 const fields=s.bcFields||[];for(const f of [...fields]){
 if(!eq(f.p,u.position)||!live(u)||!fields.includes(f))continue;
 const sameTeam=u.team===f.team,drop=()=>fields.splice(fields.indexOf(f),1);
 if(f.kind==='mark'&&!sameTeam){drop();h.mark(u,f.team);}
 if(f.kind==='supply'&&sameTeam&&crew(u)&&available(u)>0){drop();h.gift(u,f.amount);}
 if(f.kind==='cleanMark'&&sameTeam&&crew(u)&&u.mark){drop();u.mark=null;}
 if(f.kind==='recovery'&&sameTeam&&u.id===f.source&&u.deployments===f.sourceLife&&available(u)>0){drop();h.gift(u,1);}
 if(!isTrap(f)||f.kind==='mark')continue;
 if(sameTeam){if(f.kind==='friendShot')drop();continue;}
 if(f.kind==='mineWay'&&(!prior||!eq(plus(prior,f.direction),u.position)))continue;
 if(f.kind==='mineRoot'&&!crew(u))continue;
 drop();const a=source(s,f);if(!a)continue;
 if(f.kind==='mineStrip'){if(u.shield)h.breakShield(u);h.mark(u,f.team);}
 else if(f.kind==='mineRoot')h.root(u);
 else{const victimID=u.id,wasCrew=crew(u);h.trap(a,u,f.amount,f.p);if(f.kind==='mineSight'&&wasCrew&&!live(u)&&s.phase==='actions'&&h.free(f.p)){cell(s,h,a,f.p,'lookout',1,{until:s.players[a.team].turnsStarted+2});h.event('lookoutReady',{hex:f.p,victimId:victimID});}}
 }
}
export function sightOptions(s,a,t,h){enumerationWork('generate');if(!crew(a)||!live(t)||t.team===a.team||h.los(a.position,t.position))return[];return (s.bcFields||[]).filter(f=>(enumerationWork('scan'),f.kind==='lookout'&&f.team===a.team&&h.free(f.p)&&h.dist(a.position,f.p)<=2&&h.los(a.position,f.p)&&h.los(f.p,t.position))).map(f=>((enumerationWork('scan'),{...f.p})));}
export function sight(s,a,t,p,reach,h){h.need(xy(p)&&rng(h,a,t,reach)&&sightOptions(s,a,t,h).some(f=>eq(f,p)),'No valid unused sight anchor');const i=s.bcFields.findIndex(f=>f.kind==='lookout'&&f.team===a.team&&eq(f.p,p));s.bcFields.splice(i,1);h.event('lookoutUsed',{actorId:a.id,hex:p,targetId:t.id});}
export function start(s,t,h){
 const turn=s.players[t].turnsStarted;for(const f of s.bcFields||[])if(f.team===t&&f.kind==='mineRecover'&&f.until<=turn){f.kind='recovery';f.end=true;f.until=turn+1;}
 if(s.bcFields)s.bcFields=s.bcFields.filter(f=>f.team!==t||f.until>turn);
 for(const u of Object.values(s.units))for(const [k,f]of Object.entries(u.bcReceipts||{}))if(f.team===t&&f.until<=turn)delete u.bcReceipts[k];
}
export function end(s,t,h){if(s.bcFields)s.bcFields=s.bcFields.filter(f=>f.team!==t||!f.end);for(const u of Object.values(s.units))for(const [k,f]of Object.entries(u.bcReceipts||{}))if(f.team===t&&f.end!==undefined)delete u.bcReceipts[k];}
