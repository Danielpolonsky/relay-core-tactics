import {enumerationWork} from '../search-enumeration.js';
// Expiring board/crew tickets are ordinary match data. Only the in-flight action is transient.
const frames=new WeakMap(),crew=v=>!!v?.position&&v.health>0&&!v.isGeneral&&!v.isBuilding;
const ds=(p,q)=>p&&q?Math.max(Math.abs(p.q-q.q),Math.abs(p.r-q.r),Math.abs(p.q+p.r-q.q-q.r)):Infinity,copy=p=>({q:p.q,r:p.r}),near=(a,b)=>ds(a?.position,b?.position)===1;
const list=s=>Object.values(s.units).filter(crew).sort((a,b)=>a.id.localeCompare(b.id,'en')),ally=(a,b)=>crew(a)&&crew(b)&&a!==b&&a.team===b.team,foe=(a,b)=>crew(a)&&crew(b)&&a.team!==b.team;
const room=v=>crew(v)&&v.shield+Number(!!v.pressureDressing)<3,healable=(v,o)=>crew(v)&&v.health<o.max(v);
const req=(v,m)=>{if(!v)throw Error('Rime: '+m);},has=(u,id)=>u?.characterId===id.split('.')[0]&&!!u.training?.hooks?.['rimeCrew.'+id],any=(u,...ids)=>ids.some(i=>has(u,i));
const get=(s,u,k)=>{const x=u?.rime?.[k];return x&&x.until>=s.globalTurn?x:null;},put=(s,u,k,data,n=0)=>{(u.rime??={})[k]={...data,until:s.globalTurn+n};},del=(u,k)=>{if(u?.rime)delete u.rime[k];},bank=(s,u,k,data,n)=>{req(!get(s,u,k),'ticket already reserved');put(s,u,k,data,n);};
const burn=(s,u,k)=>{req(!spent(s,u,k),'spent this match');(s.rimeSpent??={})[u.id+':'+k]=true;},spent=(s,u,k)=>!!s.rimeSpent?.[u.id+':'+k];
const arg=(s,u)=>{const f=frames.get(s);return f?.a===u?.id&&!f.used?f.p:null;},order=(s,u)=>get(s,u,'order')?.p,opt=(s,u)=>arg(s,u)||order(s,u),by=(s,id)=>s.units[id],vOf=(s,p)=>by(s,p?.targetId);
const requireNear=(a,v)=>req(ally(a,v)&&near(a,v),'need adjacent friendly crew'),remember=(s,a,k,t,n=1)=>put(s,a,k,{id:t.id,hex:copy(t.position)},n),approach=(s,a)=>s.activeTeam===a.team?1:0;
const log=(s,a,p)=>{const f=frames.get(s);if(f?.p===p)f.used=true;else if(order(s,a)===p)del(a,'order');f?.o.log('rimeEffect',{unitId:a.id,choice:p.id});};
const defensive=new Set('rimeguard.1.a rimeguard.1.b rimeguard.2.a rimeguard.2.b rimeguard.3.a rimeguard.3.b permafrost.1.a permafrost.1.b permafrost.2.a permafrost.3.a glaze.1.a glaze.2.a glaze.2.b whiteout.2.a whiteout.2.b'.split(' '));
function validate(a,p){req(p&&Object.getPrototypeOf(p)===Object.prototype&&typeof p.id==='string'&&Object.hasOwn(rimeBindings,p.id)&&has(a,p.id),'not equipped');req(Object.keys(p).every(k=>['id','targetId','helperId','hex'].includes(k)),'bad option');for(const k of ['helperId','targetId'])if(k in p)req(typeof p[k]==='string'&&p[k].length<100,'bad unit');if('hex'in p)req(p.hex&&Object.keys(p.hex).length===2&&Number.isInteger(p.hex.q)&&Number.isInteger(p.hex.r),'bad hex');}
export function begin(s,c,o){if(!s.collectionRules){req(!c.rime&&!c.rimeOrder&&!c.rimeSight&&!c.rimeLane,'unavailable');return;}
 const p=c.rime,a=s.units[c.actorId||c.targetId];req([p,c.rimeOrder,c.rimeSight,c.rimeLane].filter(x=>x!=null).length<=1,'conflicting options');
 if(p){req(crew(a)&&a.team===s.activeTeam&&['thaw','basic','play'].includes(c.type),'invalid owner');validate(a,p);req(!c.crewEvolution&&(!c.evolutionOps?.length||c.evolutionOps.length===1&&((p.id==='snowcap.3.a'&&c.evolutionOps[0].id==='sig_snowcap_cocoa.1.a')||(p.id==='drift.3.a'&&c.evolutionOps[0].id==='sig_drift_skate.1.a'))),'competing options');}
 if(c.rimeOrder){const k=c.rimeOrder,b=by(s,k.actorId);req(c.type==='end'&&crew(b)&&b.team===s.activeTeam&&!o.frozen(b)&&Object.keys(k).every(x=>['actorId','choice'].includes(x)),'invalid order');validate(b,k.choice);req(!spent(s,b,k.choice.id)&&defensive.has(k.choice.id)&&guardTargets.has(k.choice.id)===!!k.choice.targetId,'invalid defensive recipient');if(k.choice.targetId){const t=by(s,k.choice.targetId)||s.buildings?.[k.choice.targetId];req(t?.position&&t!==b&&t.team===b.team&&near(b,t)&&(k.choice.id==='rimeguard.3.b'?t.isGeneral:crew(t)),'need adjacent friendly recipient');}put(s,b,'order',{p:structuredClone(k.choice),origin:copy(b.position)},k.choice.id==='rimeguard.3.b'?1:2);}
 if(c.rimeSight)req(c.type==='basic'&&c.action==='jab'&&crew(a)&&typeof c.rimeSight==='string','invalid sight');if(c.rimeLane)req(c.type==='basic'&&c.action==='step'&&crew(a)&&typeof c.rimeLane==='string','invalid lane');
 const cross=Array.isArray(c.path)&&c.path.slice(0,-1).map(h=>o.at(h)).find(v=>ally(a,v));frames.set(s,{a:a?.id,p,used:false,c,o,crossId:cross?.id});}
export function finish(s){const f=frames.get(s);if(!f)return;req((!f.p||f.used)&&(!f.c.rimeSight||f.sight)&&(!f.c.rimeLane||f.lane),'effect cannot resolve');frames.delete(s);}
export function lose(s,u){delete u.rime;for(const a of Object.values(s.units))if(a.rime)for(const [k,v] of Object.entries(a.rime))if(v.source===u.id||v.recipient===u.id||v.id===u.id||v.target===u.id||v.p?.targetId===u.id)del(a,k);}
export function expire(s){for(const a of Object.values(s.units))if(a.rime){for(const [k,x] of Object.entries(a.rime))if(x.until<s.globalTurn)del(a,k);if(!Object.keys(a.rime).length)delete a.rime;}}
export function frostTouch(s,a,t,n,o){if(!foe(a,t))return false;const p=arg(s,a),id=p?.id,v=vOf(s,p),valid=!o.warm(t)&&!o.frozen(t);let dose=n;
 const earn=()=>{if(!valid)return;if(any(a,'sleet.1.a','sleet.3.a','sleet.3.b'))remember(s,a,'feather',t);if(any(a,'flurry.1.a','flurry.3.a'))put(s,a,'print',{hex:copy(a.position)},1);if(any(a,'hail.1.a','hail.2.a','hail.3.a','hail.3.b')&&!get(s,a,'forecast'))remember(s,a,'forecast',t);};
 const pending=get(s,a,'soft');if(pending&&!p&&valid){del(a,'soft');put(s,a,'chillTile',{hex:pending.hex,n},1);return true;}
 switch(id){case 'flurry.2.a':req(valid,'no cold');dose--;remember(s,a,'route',t);break;case 'flurry.3.b':req((o.cold(t)||t.mark)&&ally(a,v)&&near(t,v)&&o.cold(v),'need marked/cold victim and cold ally beside it');burn(s,a,id);o.thaw(v);dose=0;break;
 case 'sleet.1.b':case 'sleet.2.a':req(o.warm(t),'need Warm enemy');if(id==='sleet.2.a'){req(!t.mark,'already marked');o.mark(t,a.team);}remember(s,a,'sight',t);dose=0;break;
 case 'sleet.2.b':requireNear(a,v);req(valid&&room(v)&&a.shield>0,'no transferable shield');a.shield--;o.shield(v,1);dose=1;break;
 case 'hail.1.b':req(valid,'no earned cold');remember(s,a,'gauge',t,0);dose=0;break;
 case 'hail.2.a':req(valid&&(!get(s,a,'forecast')||get(s,a,'forecast')?.id===t.id)&&ds(p.hex,t.position)===1&&ds(a.position,p.hex)<=2&&o.valid(p.hex)&&o.los(a.position,p.hex),'invalid forecast');put(s,a,'forecast',{id:t.id,hex:copy(p.hex),fixed:true},1);dose=0;break;
 default:if(valid)earn();return false;}if(dose>0){earn();o.chill(t,dose);}log(s,a,p);return true;}
export function coldBonus(s,a,t,n,ctx,o){const p=arg(s,a),id=p?.id,v=vOf(s,p);if(!foe(a,t)||!o.cold(t))return n;
 if(any(a,'icicle.1.a','icicle.3.a'))remember(s,a,'track',t);if(any(a,'hoarfang.1.a','hoarfang.2.a','hoarfang.3.a','hoarfang.3.b'))remember(s,a,'quarry',t);
 switch(id){case 'icicle.2.a':req(o.frozen(t)&&o.pushable(a,t),'need clear push on Frozen crew');ctx.rimePush=true;ctx.keepCold=true;break;case 'icicle.2.b':requireNear(a,v);req(o.frozen(t)&&v.chill>0,'need Frozen victim and chilled friendly');v.chill--;break;
 case 'icicle.3.b':req(foe(a,v)&&near(t,v)&&o.cold(v),'need second adjacent cold enemy');burn(s,a,id);ctx.rimeSplit=v.id;break;
 case 'hoarfang.2.b':req(o.frozen(t)&&t.shield>0,'need shielded Frozen crew');t.shield-=Math.min(n,t.shield);log(s,a,p);return 0;
 case 'hoarfang.3.b':req(ally(a,v)&&!get(s,v,'fang'),'need an ally');burn(s,a,id);put(s,v,'fang',{source:a.id,target:t.id,n},2);log(s,a,p);return 0;default:return n;}
 log(s,a,p);return n-1;}
export function adjustHit(s,a,t,n,ctx){const k=get(s,a,'fang');if(ctx.basic&&k&&k.target===t.id&&foe(a,t)){del(a,'fang');return n+k.n;}return n;}
export function afterHit(s,a,t,pos,ctx,o){if(ctx.rimeSplit){const v=by(s,ctx.rimeSplit);delete ctx.rimeSplit;o.hit(a,v,1);}if(ctx.rimePush){delete ctx.rimePush;req(crew(t)&&o.push(a,t)>0,'cannot push eliminated or blocked');}if(ctx.basic&&t.health===0&&has(a,'hoarfang.2.a')&&get(s,a,'quarry')?.id===t.id)put(s,a,'pounce',{hex:copy(pos)},1);}
export function healBudget(s,a,t,n,o){if(!crew(t)||t.team!==a.team)return false;const f=frames.get(s),p=arg(s,a),id=p?.id,v=vOf(s,p);if(has(a,'meltwick.1.a')&&ally(a,t)){if(id==='meltwick.1.a')req(!get(s,a,'firstThaw'),'only first allied Thaw this turn');put(s,a,'firstThaw',{});}
 if(has(a,'meltwick.3.a')&&ally(a,t)&&healable(t,o)&&!get(s,a,'bearer'))put(s,a,'bearer',{id:t.id,hex:copy(t.position),seq:s.nextCommandSequence},2);
 const cup=get(s,a,'cup');if(cup&&healable(t,o)){del(a,'cup');o.heal(t,cup.n);}
 switch(id){case 'snowcap.1.a':case 'snowcap.2.a':case 'snowcap.3.b':req(healable(v,o)&&v!==t&&ally(a,v),'need wounded other friendly');if(id==='snowcap.1.a')req(near(a,v)&&healable(t,o),'must redirect an effective heal');else if(id==='snowcap.2.a')req(!healable(t,o)&&near(t,v),'overflow from full patient only');else{req(near(t,v)&&!near(a,v),'patient neighbor outside caster reach');burn(s,a,id);}o.heal(v,n);break;
 case 'snowcap.2.b':req(n>o.max(t)-t.health,'no wasted heal');bank(s,a,'cup',{n:1},2);o.heal(t,n-1);break;
 case 'snowcap.3.a':{const op=f.c.evolutionOps?.[0],h=by(s,op?.targetId||p.helperId);req(s.cardInstances[f.c.cardId]?.definitionId==='sig_snowcap_cocoa'&&h!==t&&h!==v&&ally(t,h)&&near(t,h)&&healable(h,o)&&!get(s,a,'refill')&&v!==t&&ally(a,v)&&near(a,v)&&healable(v,o),'need real split Cocoa and third wounded crew');if(!op)f.cocoa=h.id;put(s,a,'refill',{});o.heal(v,n);break;}
 case 'meltwick.1.a':req(v!==t&&t!==a&&ally(a,v)&&near(t,v)&&healable(v,o),'need wounded receiver beside bearer');bank(s,t,'lantern',{source:a.id,id:v.id,n},0);break;
 case 'meltwick.2.a':req(!healable(t,o)&&ally(a,v)&&near(t,v)&&healable(v,o),'need full thawed patient and adjacent wounded crew');bank(s,v,'selfLantern',{source:a.id,n:1},1);break;case 'meltwick.2.b':bank(s,a,'beacon',{hex:copy(t.position),n},2);break;
 case 'meltwick.3.b':req(f.shieldSplit===t.id&&healable(t,o),'requires real Thaw shield and wounded patient');o.heal(t,n);burn(s,a,id);break;
 default:return false;}log(s,a,p);return true;}
export function onThaw(s,t,o){for(const a of list(s)){const p=arg(s,a);if(p?.id==='glaze.3.b'&&ally(a,t)&&ds(a.position,t.position)<=2&&o.los(a.position,t.position)&&(!p.targetId||p.targetId===t.id)){req(a.shield!==t.shield&&a.shield+Number(!!t.pressureDressing)<=3&&t.shield+Number(!!a.pressureDressing)<=3,'illegal shield exchange');burn(s,a,p.id);[t.shield,a.shield]=[a.shield,t.shield];log(s,a,p);}}}
export function thawShield(s,u,n,o){const f=frames.get(s),a=by(s,f?.a);if(f?.p?.id==='meltwick.3.b'&&f.c.type==='play'&&ally(a,u)&&!f.used){const v=vOf(s,f.p);requireNear(u,v);req(room(u)&&room(v)&&healable(u,o),'need real shield + wounded ally');o.shield(v,n);f.shieldSplit=u.id;return true;}
 const p=opt(s,u),id=p?.id,v=vOf(s,p);if(any(u,'glaze.1.a','glaze.3.a')&&room(u)){const xs=list(s).filter(v=>ally(u,v)&&near(u,v)),h=id==='glaze.1.a'?v:xs[0];if(xs.includes(h))remember(s,u,'mirror',h);}
 if(any(u,'whiteout.1.a','whiteout.3.a','whiteout.3.b'))put(s,u,'veil',{hex:copy(u.position)},2);
 switch(id){case 'glaze.1.a':requireNear(u,v);req(room(u),'no real shield gained');break;case 'glaze.2.a':requireNear(u,v);req(room(u)&&!o.cold(v)&&!o.warm(v),'no earned warmth');o.warmOnly(v);log(s,u,p);return true;
 case 'glaze.2.b':requireNear(u,v);req(room(u)&&v.spores>0,'need spored neighbor');v.spores--;n--;break;
 case 'whiteout.2.a':{const k=get(s,u,'depart');req(k&&o.free(k.hex)&&room(u),'needs free departure');put(s,u,'shieldTile',{hex:k.hex,n},1);log(s,u,p);return true;}
 case 'whiteout.2.b':requireNear(u,v);req(room(u)&&room(v),'no shield capacity');bank(s,v,'shieldCover',{source:u.id,n},1);log(s,u,p);return true;default:return false;}
 if(n>0)o.shield(u,n);log(s,u,p);return true;}
export function defense(s,src,t,n,o){if(!(n>0)||src?.team===t.team)return n;const cover=get(s,t,'shieldCover');if(cover&&room(t)){del(t,'shieldCover');o.shield(t,cover.n);}
 for(const a of list(s)){if(!near(a,t)||a.team!==t.team||a.armorUsedTurn===s.globalTurn||o.frozen(a))continue;const p=order(s,a),id=p?.id;if(!p||p.targetId!==t.id)continue;
 if(id==='rimeguard.3.b'){if(!t.isGeneral||spent(s,a,id))continue;burn(s,a,id);}
 else if(['rimeguard.1.a','rimeguard.2.b','rimeguard.2.a','rimeguard.3.a','permafrost.1.b','permafrost.2.a'].includes(id)){if(!crew(t)||id==='rimeguard.2.a'&&get(s,a,'left')?.id===t.id)continue;
 if(id==='rimeguard.2.b'){if(!healable(t,o)||!t.chill||o.warm(a)||o.frozen(a))continue;t.chill--;o.chill(a,1);}if(id==='permafrost.1.b')o.root(a);if(id==='permafrost.2.a'){if(!get(s,a,'brace'))continue;del(a,'brace');}}
 else continue;remember(s,a,'protected',t,2);a.armorUsedTurn=s.globalTurn;log(s,a,p);return Math.max(0,n-o.armor(a));}return n;}
export function selfArmor(s,u,n,o){const p=order(s,u);if(!p)return true;if(p.id==='rimeguard.1.b'||p.id==='rimeguard.1.a'||p.id==='rimeguard.3.a'||p.id==='rimeguard.2.a'&&!get(s,u,'left'))return false;
 if(['permafrost.1.a','permafrost.3.a','permafrost.2.a'].includes(p.id)&&n>0){put(s,u,'brace',{hex:copy(u.position)},1);if(p.id==='permafrost.1.a')log(s,u,p);}return true;}
export function forceBlocked(s,t){if(get(s,t,'brace'))return true;const p=order(s,t);if(p?.id==='rimeguard.1.b'&&t.armorUsedTurn!==s.globalTurn){t.armorUsedTurn=s.globalTurn;log(s,t,p);return true;}return false;}
export const mayMove=(s,u)=>!get(s,u,'brace');


export function entered(s,u,o){
 if(!crew(u))return;for(const a of list(s)){
 for(const [key,enemy,effect] of [['chillTile',true,()=>!o.warm(u)&&!o.frozen(u)],['shieldTile',false,()=>room(u)],['thawTile',false,()=>o.cold(u)],['beacon',false,()=>healable(u,o)]]){const k=get(s,a,key);if(k&&ds(u.position,k.hex)===0&&(a.team!==u.team)===enemy&&effect()){del(a,key);if(key==='chillTile')o.chill(u,k.n);else if(key==='shieldTile')o.shield(u,k.n);else if(key==='thawTile')o.thaw(u);else o.heal(u,k.n);}}
 const route=get(s,a,'route');if(foe(a,u)&&route?.id===u.id&&ds(u.position,route.hex)>0){del(a,'route');o.mark(u,a.team);put(s,a,'routeMark',{id:u.id,hex:copy(u.position)},1);}
 const marked=get(s,a,'feather');if(marked?.id===u.id&&ds(marked.hex,u.position)>0){put(s,a,'oldFeather',{id:u.id,hex:marked.hex},1);}
 const quarry=get(s,a,'quarry');if(quarry?.id===u.id&&ds(quarry.hex,u.position)>0){put(s,a,'preyStep',{id:u.id,hex:quarry.hex},1);quarry.hex=copy(u.position);}
 const r=order(s,a);if(r?.id==='rimeguard.2.a'&&r.targetId===u.id&&!near(a,u))put(s,a,'left',{id:u.id},1);
 }
 const lantern=get(s,u,'selfLantern');if(lantern&&healable(u,o)){del(u,'selfLantern');o.heal(u,lantern.n);}
}
export function beforeStep(s,a,path,o){const f=frames.get(s),p=arg(s,a);
 if(!Array.isArray(path)||path.length===0)return false;
 const mids=path.slice(0,-1).filter(h=>o.at(h)),last=path.at(-1);
 if(f?.c.rimeLane){const b=s.units[f.c.rimeLane],lane=get(s,b,'lane');req(ally(a,b)&&lane&&mids.length===1&&ally(a,o.at(mids[0]))&&path.length===2&&((ds(lane.hex,mids[0])===0&&ds(lane.start,last)===0)||(ds(lane.start,mids[0])===0&&ds(lane.hex,last)===0))&&(!lane.recipient||lane.recipient===a.id),'only one allied midcell along exact lane');del(b,'lane');f.lane=true;return true;}
 if(p?.id==='hoarfang.1.a'||p?.id==='hoarfang.2.a'){const k=get(s,a,p.id.endsWith('1.a')?'preyStep':'pounce');req(k&&mids.length===1&&ally(a,o.at(mids[0]))&&ds(k.hex,last)===0,'no earned free waypoint through an ally');del(a,p.id.endsWith('1.a')?'preyStep':'pounce');log(s,a,p);return true;}
 return false;}
export function afterStep(s,a,from,path,steps,budget,o){
 if(!crew(a))return;
 const p=arg(s,a),id=p?.id,v=vOf(s,p),prev=steps>1?path[steps-2]:from;
 if(any(a,'whiteout.2.a','whiteout.3.b'))put(s,a,'depart',{hex:copy(from)},2);
 if(any(a,'drift.1.a','drift.3.a')&&steps>=2){put(s,a,'lastLane',{start:copy(prev),hex:copy(a.position)},1);if(has(a,'drift.1.a'))put(s,a,'lane',{start:copy(prev),hex:copy(a.position)},1);}
 const heal=get(s,a,'lantern'),h=s.units[heal?.id];if(heal&&ally(a,h)&&near(a,h)&&healable(h,o)){del(a,'lantern');o.heal(h,heal.n);}
 if(id==='flurry.2.b'){req(list(s).some(x=>foe(a,x)&&near(a,x)&&o.frozen(x))&&o.free(prev),'need movement next to Frozen and a vacant approach');put(s,a,'soft',{hex:copy(prev)});log(s,a,p);return;}
 if(id==='drift.2.a'&&steps===1){const k=get(s,a,'retreat');if(k&&s.globalTurn===k.from&&ds(k.hex,a.position)===0){del(a,'retreat');put(s,a,'refreshRetreat',{turn:s.globalTurn});log(s,a,p);return;}}
 if(id==='drift.3.b'){requireNear(a,v);req(steps<budget&&o.canStep(v,p.hex)&&!o.carrier(a)&&!o.carrier(v),'remaining legal step required');burn(s,a,id);o.walk(v,[p.hex],1);log(s,a,p);return;}
 if(a.characterId!=='drift'||steps<2||!p)return;
 switch(id){case 'drift.1.b':req(o.canStep(a,p.hex),'need adjacent free sidestep');put(s,a,'sidestep',{hex:copy(p.hex)});break;
 case 'drift.2.a':req(o.free(prev),'occupied retreat');put(s,a,'retreat',{hex:copy(prev),from:s.globalTurn+2},2);break;
 case 'drift.2.b':req(o.free(from),'departure must be free');bank(s,a,'thawTile',{hex:copy(from)},1);break;
 default:return;}a.runningShotTurn=null;log(s,a,p);
}
export function afterJab(s,a,t,o){if(!crew(a))return;const x=get(s,a,'sidestep');if(x&&s.events.some(e=>e.type==='damage'&&e.sourceId===a.id&&e.unitId===t.id&&e.amount>0)){del(a,'sidestep');if(o.canStep(a,x.hex))o.walk(a,[x.hex],1);}}
export function sight(s,a,t,def,range,o){
 if(!crew(a)||!t?.position)return false;const f=frames.get(s),p=arg(s,a),id=p?.id,v=vOf(s,p),normal=ds(a.position,t.position)<=range,hidden=!o.los(a.position,t.position);
 if(f?.c.rimeSight){const b=s.units[f.c.rimeSight],k=get(s,b,'feather'),short=get(s,b,'sight');if(ally(a,b)&&near(a,b)&&has(b,'sleet.1.b')&&short?.id===t.id&&ds(short.hex,t.position)===0&&normal&&hidden&&!o.frozen(b)){del(b,'sight');f.sight=true;o.log('rimeEffect',{unitId:b.id,choice:'sleet.1.b'});return true;}req(ally(a,b)&&has(b,'sleet.3.b')&&k?.id===t.id&&normal&&hidden&&o.los(b.position,t.position),'no legal ally feather sight');burn(s,b,'sleet.3.b');del(b,'feather');f.sight=true;return true;}
 if((def==='basic_jab'||def==='sig_sleet_feather')&&normal&&hidden){const k=get(s,a,'sight');if(k?.id===t.id&&o.los(k.hex,t.position)){del(a,'sight');return true;}}
 if(id==='sleet.3.a'&&def==='sig_sleet_feather'){const k=get(s,a,'oldFeather');req(k?.id===t.id&&normal&&hidden&&o.los(k.hex,t.position),'marked target must have moved out of sight');del(a,'feather');del(a,'oldFeather');log(s,a,p);return true;}
 if(id==='whiteout.1.a'||id==='whiteout.3.a'){if(def!=='sig_whiteout_deepfreeze')return false;const k=get(s,a,'veil');req(k&&normal&&hidden,'need veil, normal range and blocked direct sight');let at=k.hex;
 if(id==='whiteout.3.a'){req(ds(at,p.hex)===1&&o.free(p.hex),'pivot print one free cell');at=p.hex;}req(o.los(at,t.position),'no clear sight from print');del(a,'veil');log(s,a,p);return true;}
 if(id==='permafrost.3.a'&&def==='sig_permafrost_fist'){const k=get(s,a,'brace');requireNear(a,v);req(k&&ds(v.position,t.position)<=range&&o.los(v.position,t.position)&&(hidden||!normal),'needs braced actor and useful legal spotter');log(s,a,p);return true;}
 if(id==='glaze.3.a'&&def==='sig_glaze_polish'){const k=get(s,a,'mirror'),h=by(s,k?.id);req(ally(a,h)&&ds(h.position,t.position)<=range&&o.los(h.position,t.position)&&(hidden||!normal),'no useful living mirror');del(a,'mirror');log(s,a,p);return true;}
 return false;
}
export function area(s,a,def,kind,origin,o){
 const f=frames.get(s),p=arg(s,a)||f?.area?.p,id=p?.id,v=vOf(s,p);if(!p&&!f?.protected)return null;
 let pos=null,omit=null,sight=null;
 // The gauge grants sight to just the recorded survivor in the normal Hailstorm
 // radius, not a new center or second pulse. It is consumed once for the cast.
 if(def==='sig_hail_storm'&&['areaHit','areaChill'].includes(kind)&&id==='hail.1.b'){
  if(!f.area){const k=get(s,a,'gauge'),h=by(s,k?.id);req(k&&foe(a,h)&&ds(k.hex,h.position)===0&&ds(a.position,h.position)<=2&&!o.los(a.position,h.position),'needs recorded hidden survivor within ordinary storm range');f.area={p,pos:copy(a.position),omit:null,sight:h.id};del(a,'gauge');}
  pos=f.area.pos;sight=f.area.sight;
 }
 if(def==='sig_flurry_pounce'&&kind==='areaChill'&&['flurry.1.a','flurry.3.a'].includes(id)){const k=get(s,a,'print');req(k,'no frost touch print');if(id==='flurry.1.a'){req(ds(k.hex,a.position)>0,'arrival already on print');pos=k.hex;}else{req(ds(k.hex,a.position)===0&&foe(a,v)&&near(a,v)&&!o.frozen(v)&&!o.warm(v),'must return onto print and spare eligible neighbor');pos=k.hex;omit=v.id;}del(a,'print');}
 if(def==='sig_rimeguard_shell'&&kind==='areaChill'&&f?.protected){pos=by(s,f.protected)?.position;}
 if(def==='sig_hail_storm'&&['areaHit','areaChill'].includes(kind)&&['hail.1.a','hail.2.a','hail.3.a','hail.3.b'].includes(id)){if(!f.area){const k=get(s,a,'forecast'),h=by(s,k?.id);req(k&&foe(a,h)&&ds(a.position,k.fixed?k.hex:h.position)<=2&&o.los(a.position,k.fixed?k.hex:h.position),'needs living visible forecast');pos=k.fixed?k.hex:h.position;if(id==='hail.3.a')omit=h.id;if(id==='hail.3.b'){req(ds(pos,p.hex)===1&&ds(a.position,p.hex)<=2&&o.valid(p.hex)&&o.los(a.position,p.hex)&&o.los(pos,p.hex),'must rotate center by one');pos=p.hex;burn(s,a,id);}f.area={p,pos:copy(pos),omit};del(a,'forecast');}pos=f.area.pos;omit=f.area.omit;}
 if(!pos)return null;if(p&&!f.used)log(s,a,p);return {pos,omit,sight};
}
export function spellOp(s,a,t,def,op,n,origin,command,o){const f=frames.get(s),p=arg(s,a),id=p?.id,v=vOf(s,p),kind=op.type;if(kind==='heal'&&f?.cocoa){o.heal(by(s,f.cocoa),n);delete f.cocoa;return true;}if(!p)return false;
 switch(id){
 case 'drift.3.a':{if(def!=='sig_drift_skate'||kind!=='shield')return false;const h=by(s,f.crossId),k=get(s,a,'lastLane');req(ally(a,h)&&room(h)&&k&&v===h,'need prior long Move and genuinely crossed drafting recipient');o.shield(h,n);put(s,a,'lane',{...k,recipient:h.id},0);break;}
 case 'sleet.1.a':{if(def!=='sig_sleet_feather'||kind!=='chill')return false;const k=get(s,a,'feather'),g=get(s,a,'oldFeather');req(k?.id===t.id&&g?.id===t.id&&o.free(g.hex)&&!o.frozen(t)&&!o.warm(t),'feather target must have vacated a free cell');put(s,a,'chillTile',{hex:g.hex,n},1);del(a,'feather');del(a,'oldFeather');break;}
 case 'rimeguard.3.a':{if(def!=='sig_rimeguard_shell'||kind!=='shield')return false;const k=get(s,a,'protected'),h=by(s,k?.id);req(ally(a,h)&&near(a,h)&&room(h)&&o.los(a.position,h.position),'previously protected adjacent crew needed');o.shield(h,n);f.protected=h.id;del(a,'protected');break;}
 case 'icicle.1.a':case 'icicle.3.a':case 'hoarfang.3.a':{
 if(kind!=='shatter'||(a.characterId==='icicle'?def!=='sig_icicle_pierce':def!=='sig_hoarfang_fang'))return false;
 const icy=o.frozen(t),boost=icy?op.frozenBonus:op.chilledBonus;req(o.cold(t)&&boost>0,'no cold bonus');const track=get(s,a,'track');
 if(id==='icicle.1.a'){req(track?.id===t.id&&(icy||o.rooted(t))&&t.shield>0&&o.los(a.position,track.hex),'need tracked immobilized shielded crew');t.shield--;o.coldHit(a,t,n);}
 if(id==='icicle.3.a'){req(track?.id===t.id&&ds(track.hex,t.position)>0&&foe(a,v)&&v!==t&&near(t,v)&&o.cold(v),'need moved quarry and distinct adjacent cold target');o.thaw(v);o.coldHit(a,t,n+boost);}
 if(id==='hoarfang.3.a'){const k=get(s,a,'preyStep');req(k?.id===t.id&&o.canStep(a,k.hex),'need a legal adjacent vacated prey hex');o.thaw(t);o.hit(a,t,n);req(crew(t)&&o.canStep(a,k.hex),'prey must survive');o.walk(a,[k.hex],1);del(a,'preyStep');}
 del(a,'track');break;}
 case 'permafrost.3.b':if(def!=='sig_permafrost_fist'||kind!=='chill')return false;req(foe(a,t)&&o.cold(t)&&o.pushable(a,t)&&n>0,'need surviving cold foe with push destination');burn(s,a,id);req(o.push(a,t)>0,'push blocked');if(n>1)o.chill(t,n-1);break;
 case 'glaze.1.a':{if(def!=='sig_glaze_polish'||kind!=='shield')return false;const k=get(s,a,'mirror'),h=by(s,k?.id);req(ally(a,h)&&ally(a,v)&&v!==t&&near(h,v)&&room(v),'mirror needs another eligible neighbor');o.shield(v,n);del(a,'mirror');break;}
 case 'whiteout.3.b':if(kind!=='blink')return false;{const k=get(s,a,'veil');req(k&&ds(k.hex,a.position)===0&&ds(origin,a.position)===0,'must blink from marked departure');burn(s,a,id);f.blink=true;log(s,a,p);return false;}
 case 'meltwick.3.a':{if(def!=='sig_meltwick_trail'||kind!=='readyMove')return false;const k=get(s,a,'bearer'),h=by(s,k?.id);req(k&&k.seq<s.nextCommandSequence&&ally(a,h)&&ally(a,v)&&near(h,v)&&v!==t&&o.canReady(v),'needs actual bearer beside receiver with spent Move');o.ready(v);del(a,'bearer');break;}
 default:return false;}
 log(s,a,p);return true;}
export function blinked(s,a,from){const f=frames.get(s);if(f?.blink&&crew(a)&&ds(a.position,from)>0)put(s,a,'veil',{hex:copy(a.position)},2);}


export function afterBasicMarker(s,u,o){if(get(s,u,'refreshRetreat')){del(u,'refreshRetreat');req(o.canReady(u),'Move already refreshed');o.ready(u);}}


// By trigger and parameter signature, to avoid multiplying UI previews by every hex × unit.
const plans={};
function plan(trigger,shape,ids){for(const id of ids.split(' '))(plans[id]??={})[trigger]=shape;}
plan('jab','-', 'flurry.2.a sleet.1.b sleet.2.a hail.1.b icicle.2.a hoarfang.2.b');
plan('jab','unit','flurry.3.b sleet.2.b icicle.2.b icicle.3.b hoarfang.3.b');
plan('jab','hex','hail.2.a');plan('step','-', 'flurry.2.b drift.2.a drift.2.b hoarfang.1.a hoarfang.2.a');
plan('step','hex','drift.1.b');plan('step','both','drift.3.b');
plan('thaw','unit','glaze.1.a glaze.2.a glaze.2.b whiteout.2.b');plan('thaw','-','whiteout.2.a');
plan('sig_flurry_pounce','-','flurry.1.a');plan('sig_flurry_pounce','unit','flurry.3.a');
plan('sig_sleet_feather','-','sleet.1.a sleet.3.a');plan('sig_icicle_pierce','-','icicle.1.a');plan('sig_icicle_pierce','unit','icicle.3.a');
plan('sig_snowcap_cocoa','duo','snowcap.3.a');plan('sig_snowcap_cocoa','unit','snowcap.1.a snowcap.2.a snowcap.3.b');plan('sig_snowcap_cocoa','-','snowcap.2.b');
plan('sig_meltwick_trail','unit','meltwick.1.a meltwick.2.a meltwick.3.a meltwick.3.b');plan('sig_meltwick_trail','-','meltwick.2.b');
plan('sig_glaze_polish','unit','glaze.1.a');plan('sig_glaze_polish','-','glaze.3.a glaze.3.b');plan('sig_hail_storm','-','hail.1.a hail.1.b hail.2.a hail.3.a');plan('sig_hail_storm','hex','hail.3.b');
plan('sig_drift_skate','unit','drift.3.a');plan('sig_rimeguard_shell','-','rimeguard.3.a');plan('sig_permafrost_fist','unit','permafrost.3.a');plan('sig_permafrost_fist','-','permafrost.3.b');
plan('sig_whiteout_deepfreeze','-','whiteout.1.a');plan('sig_whiteout_deepfreeze','hex','whiteout.3.a');plan('sig_hoarfang_fang','-','hoarfang.3.a');
plan('blink','-','whiteout.3.b');
const guardTargets=new Set('rimeguard.1.a rimeguard.2.a rimeguard.2.b rimeguard.3.a rimeguard.3.b permafrost.1.b permafrost.2.a glaze.1.a glaze.2.a glaze.2.b whiteout.2.b'.split(' '));
export function canCross(s,a){return !!(get(s,a,'preyStep')||get(s,a,'pounce')||list(s).some(u=>ally(a,u)&&get(s,u,'lane')));}
export function longRange(s,a,id){return id==='sig_glaze_polish'&&has(a,'glaze.3.a')&&!!get(s,a,'mirror')||id==='sig_permafrost_fist'&&has(a,'permafrost.3.a')&&!!get(s,a,'brace');}
export function candidates(s,c,cells=[]){enumerationWork('generate');
 if(!s.collectionRules)return [];const out=[],own=list(s).filter(v=>(enumerationWork('scan'),v.team===s.activeTeam)),u=s.units[c.actorId||c.targetId];
 if(c.type==='end'){for(const a of own){enumerationWork('scan');for(const id of idsOf(a).filter(k=>(enumerationWork('scan'),defensive.has(k)))){enumerationWork('scan');
 const targets=id==='rimeguard.3.b'?Object.values(s.units).filter(x=>(enumerationWork('scan'),x.team===a.team&&x.isGeneral&&near(a,x))):guardTargets.has(id)?own.filter(x=>(enumerationWork('scan'),x!==a&&near(a,x))):[null];for(const v of targets){enumerationWork('scan');out.push({...c,rimeOrder:{actorId:a.id,choice:{id,...v&&{targetId:v.id}}}});}}}
 return out;}if(!crew(u))return [];
 const def=s.cardInstances[c.cardId]?.definitionId,trigger=c.type==='basic'?c.action:c.type==='play'?def:c.type;
 if(c.type==='basic'&&c.action==='step')for(const a of own.filter(x=>(enumerationWork('scan'),x!==u&&get(s,x,'lane')))){enumerationWork('scan');out.push({...c,rimeLane:a.id});}
 if(c.type==='basic'&&c.action==='jab')for(const a of own.filter(x=>(enumerationWork('scan'),x!==u&&(has(x,'sleet.3.b')&&get(s,x,'feather')||has(x,'sleet.1.b')&&get(s,x,'sight')&&near(x,u))))){enumerationWork('scan');out.push({...c,rimeSight:a.id});}
 for(const id of idsOf(u)){enumerationWork('scan');const shape=plans[id]?.[trigger]||(['sig_drift_froststep','sig_whiteout_veil'].includes(def)?plans[id]?.blink:null);
 if(!shape)continue;const add=p=>out.push({...c,rime:{id,...p}});
 if(shape==='-')add({});else if(shape==='unit')for(const v of list(s)){enumerationWork('scan');add({targetId:v.id});}
 else if(shape==='hex')for(const h of cells){enumerationWork('scan');add({hex:h});}else if(shape==='duo')for(const v of own){enumerationWork('scan');for(const w of own){enumerationWork('scan');if(w!==v)add({targetId:v.id,helperId:w.id});}}

 if(shape==='both')for(const v of own){enumerationWork('scan');for(const h of cells.filter(q=>(enumerationWork('scan'),ds(q,v.position)===1))){enumerationWork('scan');add({targetId:v.id,hex:h});}}
 }return out;}
function idsOf(a){return Object.keys(a.training?.hooks||{}).filter(k=>k.startsWith('rimeCrew.')).map(k=>k.slice(9)).filter(k=>rimeBindings[k]);}

const copyById={"sleet.1.b":"When Sleet hits a surviving Warm foe, reserve its cell as a sight feather. Before turn end an adjacent ally may make one normally paid, in-range basic Jab against that hidden foe using the feather. No extra Chill or damage.","hail.1.b":"Trade the normal frost-touch Chill for sight of that survivor until turn end. A paid Hailstorm can include that one hidden foe in its normal range and single footprint.","hail.2.a":"On Hail’s first qualifying frost-touch Jab, forgo its normal Chill and forecast a visible adjacent cell within Hailstorm’s printed range. A paid Hailstorm can then spend that forecast on its one ordinary footprint.","flurry.2.b":"After moving beside a Frozen foe, reserve the next genuine basic Chill for the first eligible enemy entering the vacated cell before Flurry’s next turn. No extra dose.","sleet.2.b":"On a real frost-touch Jab, keep one Chill and transfer one existing shield from Sleet to an adjacent crew instead of applying any additional Chill.","meltwick.3.a":"Use a lantern bearer earned on a prior successful allied Thaw as the origin for one legal move refresh instead of refreshing the ordinary Lantern Trail target.","rimeguard.3.b":"Once per match, reserve your unused armor for the next enemy hit on your adjacent General before your next own turn. Do not also reduce another hit that turn.","snowcap.1.a": "Redirect an actual heal on a wounded thawed patient to a wounded crew beside Snowcap.", "snowcap.2.a": "If the thawed patient is at full HP, send the normal passive heal to a wounded crew beside that patient.", "snowcap.3.b": "Once per match send the normal passive heal to a wounded crew beside the thawed patient but beyond Snowcap’s reach.", "whiteout.3.a": "Pivot a real Veil print onto an adjacent empty cell to see a hidden Deep Freeze target. Range still measures from Whiteout; never draw twice.", "hail.3.b": "Once per match shift a forecast storm one cell within Hail’s ordinary range and sight before resolving its single footprint.", "permafrost.3.b": "Once per match trade one printed Fist Chill for pushing a surviving cold crew one unblocked hex.", "hoarfang.3.a": "Trade Fang’s shatter bonus for one legal follow step into the tracked survivor’s adjacent vacated hex.", "drift.2.a": "Trade long-Move bypass for a retreat marker. A paid one-hex Move back on the next own turn can refresh Move once.", "meltwick.3.b": "Once per match, when Meltwick thaws a wounded ally with a real Thaw-shield, heal that patient and redirect the earned shield to a different neighbor.", "rimeguard.2.a": "Reserve armor for an adjacent friend while they stay beside you. If they leave, release the reserve to self instead.", "sleet.2.a": "Mark an unmarked Warm survivor and use its position for sight; never add Chill.", "hoarfang.2.a": "A cold-bonus KO leaves a one-use waypoint: Hoarfang can take a paid Move through one friendly midcell into the KO hex.", "meltwick.2.a": "An adjacent wounded crewmate carries one unused point from a full patient’s Thaw heal; recover it next time the carrier enters a cell.", "sleet.2.b": "After a genuine cold touch, give an adjacent ally one of Sleet’s existing shields.", "drift.3.a": "A paid Ice Skate through an ally can give it the arrival shield and exclusive use of the earlier long-Move lane.", "flurry.2.a": "Give up one printed Chill on a basic hit. If that enemy moves before next own turn, Mark it on entry."};
export const rimeBindings=Object.freeze(Object.fromEntries(["flurry.1.a", "flurry.2.a", "flurry.2.b", "flurry.3.a", "flurry.3.b", "sleet.1.a", "sleet.1.b", "sleet.2.a", "sleet.2.b", "sleet.3.a", "sleet.3.b", "rimeguard.1.a", "rimeguard.1.b", "rimeguard.2.a", "rimeguard.2.b", "rimeguard.3.a", "rimeguard.3.b", "icicle.1.a", "icicle.2.a", "icicle.2.b", "icicle.3.a", "icicle.3.b", "snowcap.1.a", "snowcap.2.a", "snowcap.2.b", "snowcap.3.a", "snowcap.3.b", "drift.1.a", "drift.1.b", "drift.2.a", "drift.2.b", "drift.3.a", "drift.3.b", "hail.1.a", "hail.1.b", "hail.2.a", "hail.3.a", "hail.3.b", "permafrost.1.a", "permafrost.1.b", "permafrost.2.a", "permafrost.3.a", "permafrost.3.b", "glaze.1.a", "glaze.2.a", "glaze.2.b", "glaze.3.a", "glaze.3.b", "whiteout.1.a", "whiteout.2.a", "whiteout.2.b", "whiteout.3.a", "whiteout.3.b", "hoarfang.1.a", "hoarfang.2.a", "hoarfang.2.b", "hoarfang.3.a", "hoarfang.3.b", "meltwick.1.a", "meltwick.2.a", "meltwick.2.b", "meltwick.3.a", "meltwick.3.b"].map(id=>[id,{hook:'rimeCrew.'+id,...copyById[id]&&{summary:copyById[id]}}])));
