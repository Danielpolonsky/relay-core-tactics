import {enumerationWork} from '../search-enumeration.js';
// Royal orders: choice is opt-in, ordinary printed commands stay available. No inventory,
// randomness, wall clock, browser state or data reads. The caller owns energy/turns/replay.
const names={
 mechanarch:['Split Protocol','Guard Order','Switchboard Orders','Standby Protocol','Grand Circuit','Foundry Guard'],
 matriarch:['Branching Infection','Dormant Infection','Colony Sight','First Host','Royal Graft','Royal Reserve'],
 kingbriar:['Separate Orders','Field Orders','Rally Standard','Wait for It','Royal Road','Hearth Guard'],
 wintermere:['Forked Grasp','Snow Rune','Seen Through Snow','Brittle Pact','Crown of Winter','Lantern Crown']};
const summaries={
 "mechanarch.1.a": "War Protocol may split its shield and next-hit power between two allied crew adjacent to one another.",
 "mechanarch.1.b": "Forfeit next-hit power to guard the recipient against its next forced move.",
 "mechanarch.2.a": "Choose a powered friendly structure as the single casting origin for an otherwise ordinary War Protocol.",
 "mechanarch.2.b": "Reserve the normal next-hit power for a permitted retaliation instead of spent immediately; same turn expiry.",
 "mechanarch.3.a": "Two connected crew can relay the single next-hit power from first to second after a paid basic Move; only one active power packet.",
 "mechanarch.3.b": "Trade the entire Protocol for a one-hit guard on one connected friendly structure; never give a building shield.",
 "matriarch.1.a": "Share Royal Infection's printed Spore budget between two adjacent eligible foes instead of applying it all to one.",
 "matriarch.1.b": "Put its Spore dose on a visible empty neighboring hex as a one-use entry trap rather than instant infection.",
 "matriarch.2.a": "Royal Infection may use one connected living allied structure as its sole LOS origin; obey susceptibility and range.",
 "matriarch.2.b": "Designate an already infected in-range crew to receive its normal dose if it moves before next own turn, not immediately.",
 "matriarch.3.a": "Instead of adding both ordinary Spores, transfer one existing Spore from a friendly crew to the enemy, respecting cap, then optionally apply rest.",
 "matriarch.3.b": "Trade a cap-blocked Spore from the normal royal cast for a single one-hit guard on a neighboring living building; never multiply by number of infected.",
 "kingbriar.1.a": "Give Breakthrough's normal shield to an ally neighboring the crew whose Move is refreshed.",
 "kingbriar.1.b": "Trade the refresh for cleansing Mark on the original shielded crew.",
 "kingbriar.2.a": "Breakthrough may originate from one crew already adjacent to the named general, instead of from King Briar.",
 "kingbriar.2.b": "Issue the existing move refresh in advance: only trigger after that crew actually uses its basic Move this turn.",
 "kingbriar.3.a": "One ordered crew may split its printed paid movement budget with a neighboring ally, maintaining obstacles, carrier rules and energy.",
 "kingbriar.3.b": "Trade the single refresh for one guard on the crew protecting the general; sacrifice the general's next ordinary shield order, never heal general.",
 "wintermere.1.a": "Split Winter's Grasp's printed Chill between two adjacent eligible enemy crew, checking Warm for each.",
 "wintermere.1.b": "Place one ordinary Chill dose as a visible entry rune in exchange for reducing immediate dose by that amount.",
 "wintermere.2.a": "Use a visible cold enemy as sight origin for a different eligible enemy in normal range, one cast per turn.",
 "wintermere.2.b": "Give up one Chill if the legal target is Warm and instead Mark it; never freeze through immunity.",
 "wintermere.3.a": "Delay one printed Chill from the cast until the selected enemy's next paid Move; a still-Warm enemy ignores it, no extra dose.",
 "wintermere.3.b": "Send one of the printed Chill doses to clearing one Chill from an adjacent allied crew, not to enemy; no double freeze."
};
export const generalChoices=Object.freeze(Object.fromEntries(Object.entries(names).flatMap(([g,ns])=>ns.map((name,i)=>{
 const id=g+'.'+(1+(i>>1))+'.'+(i%2?'b':'a');return [id,{id,name,summary:summaries[id],hook:'royal.'+id}];}))));
const check=(x,msg)=>{if(!x)throw Error(msg);},crew=u=>u?.position&&!u.isBuilding&&!u.isGeneral;
const all=(s)=>[...Object.values(s.units),...Object.values(s.buildings||{})].filter(u=>u.position);
const get=(s,id)=>s.units[id]||s.buildings?.[id],has=(u,id)=>Object.hasOwn(u.training?.hooks||{},'royal.'+id);
const visit=(u,k,v)=>{(u.royalOrders||={})[k]=v;};
const near=(o,a,b)=>a?.position&&b?.position&&o.dist(a.position,b.position)===1;
const point=p=>p&&Number.isSafeInteger(p.q)&&Number.isSafeInteger(p.r)&&Object.keys(p).length===2;
const recipient=(s,o,g,t,origin,range,enemy)=>{
 check(t?.position&&origin?.position&&t.id!==g.id&&(enemy?t.team!==g.team:t.team===g.team),'Illegal royal recipient');
 const r=enemy&&t.isGeneral?Math.min(2,range):range;
 check(o.dist(origin.position,t.position)<=r&&o.los(origin.position,t.position),'Royal recipient out of range or sight');
 if(enemy&&t.isGeneral)check(o.dist(g.position,t.position)<=2,'The actual general cannot affect an opposing general from beyond two hexes');
};
function colony(s,o,g,b){
 if(!b?.isBuilding||b.team!==g.team||o.faction(b)!=='aliens'||!o.active(b))return false;
 const nodes=all(s).filter(u=>u.team===g.team&&o.faction(u)==='aliens'&&(!u.isBuilding||o.active(u))),seen=new Set([g.id]),stack=[g];
 while(stack.length){const u=stack.pop();if(u.id===b.id)return true;for(const x of nodes)if(!seen.has(x.id)&&near(o,u,x)){seen.add(x.id);stack.push(x);}}return false;
}
const secondary=new Set(['mechanarch.1.a','mechanarch.2.a','mechanarch.3.a','matriarch.1.a','matriarch.2.a','matriarch.3.a','matriarch.3.b','kingbriar.1.a','kingbriar.2.a','kingbriar.3.a','wintermere.1.a','wintermere.2.a','wintermere.3.b']);
const ground=new Set(['matriarch.1.b','wintermere.1.b']);
function plan(s,g,e,c,o){
 const p=c.generalEvolution,id=p?.id,desc=generalChoices[id],t=get(s,c.targetId),v=get(s,p?.secondId);
 check(s.collectionRules&&g.isGeneral&&desc&&id.startsWith(g.characterId+'.')&&has(g,id),'Locked or unknown general evolution');
 check(p&&typeof p==='object'&&!Array.isArray(p)&&Object.keys(p).every(k=>k==='id'||k==='secondId'&&secondary.has(id)||k==='hex'&&ground.has(id)||k==='giveRest'&&id==='matriarch.3.a'),'Unsupported royal order parameters');
 if(secondary.has(id))check(v?.position&&v.id!==t?.id,'Choose a distinct second participant');
 if(ground.has(id)){check((s.zones||[]).filter(z=>z.team===g.team).length<3,'At most three fields per crew');check(point(p.hex)&&o.free(p.hex)&&o.los(g.position,p.hex)&&o.dist(g.position,p.hex)<=e.range&&!s.zones?.some(z=>o.eq(z.position,p.hex)),'Choose a vacant visible rune space in range');}
 const same=u=>crew(u)&&u.team===g.team, foe=u=>crew(u)&&u.team!==g.team,chillable=u=>foe(u)&&!o.warmed(u)&&!o.frozen(u);
 const n=k=>e.ops.find(x=>x.type===k)?.amount||0;
 const losAlly=(t,from=g)=>{recipient(s,o,g,t,from,e.range,false);check(same(t),'Choose an allied crew');};
 const losEnemy=(t,from=g)=>recipient(s,o,g,t,from,e.range,true);
 const pairRange=(v,foe)=>recipient(s,o,g,v,g,e.range,foe);
 const sh=t=>{if(!consumeShieldDebt(g,o))o.shield(t,n('shield'));};
 const pw=t=>{t.power=Math.max(t.power||0,n('power'));o.event('power',{unitId:t.id,amount:n('power')});};
 const token=(t,k,v={})=>visit(t,k,{owner:g.team,turn:s.globalTurn,...v});
 const guard=t=>token(t,'guard');
 const markTrap=(kind,amount)=>{const z={team:g.team,kind,amount,sourceId:g.id,position:{...p.hex},expiresAfterOwnerTurn:s.players[g.team].turnsStarted+1,royalRune:true};(s.zones||=[]).push(z);o.event('royalRunePlaced',{kind,position:z.position,sourceId:g.id});};

 switch(id){
 case 'mechanarch.1.a':losAlly(t);pairRange(v,false);check(same(v)&&near(o,t,v),'Split Protocol needs neighboring friendly crew');return ()=>{sh(t);pw(v);};
 case 'mechanarch.1.b':losAlly(t);return ()=>{sh(t);token(t,'steadfast');};
 case 'mechanarch.2.a':check(v.isBuilding&&v.team===g.team&&o.active(v)&&o.powered(v),'Choose a powered friendly structure');losAlly(t,v);return ()=>{sh(t);pw(t);};
 case 'mechanarch.2.b':losAlly(t);check(o.counter(t),'Standby needs a crew with printed counterfire');return ()=>{sh(t);token(t,'standby',{amount:n('power')});};
 case 'mechanarch.3.a':losAlly(t);check(same(v)&&o.circuit(t).some(x=>x.id===v.id),'Choose connected Circuit crew');return ()=>{sh(t);token(t,'packet',{other:v.id,amount:n('power')});};
 case 'mechanarch.3.b':recipient(s,o,g,t,g,e.range,false);check(t.isBuilding&&o.active(t)&&o.circuit(g).some(x=>x.id===t.id),'Choose a connected friendly structure');return ()=>guard(t);
 case 'matriarch.1.a':losEnemy(t);losEnemy(v);check(near(o,t,v),'Split Infection needs adjacent foes');return ()=>{o.infect(t,n('spore')-1);o.infect(v,1);};
 case 'matriarch.1.b':check(!c.targetId&&o.dist(g.position,p.hex)===1,'Dormant Infection uses only a neighboring empty hex');return ()=>markTrap('spore',n('spore'));
 case 'matriarch.2.a':check(colony(s,o,g,v),'Choose a connected living Colony structure');losEnemy(t,v);return ()=>o.infect(t,n('spore'));
 case 'matriarch.2.b':losEnemy(t);check(foe(t)&&t.spores>0,'First Host needs an infected enemy crew');return ()=>token(t,'host',{amount:n('spore')});
 case 'matriarch.3.a':losEnemy(t);check(same(v)&&v.spores>0&&(t.spores||0)<3,'Royal Graft needs a donor and available capacity');pairRange(v,false);check(p.giveRest===undefined||typeof p.giveRest==='boolean','Invalid remaining dose');return ()=>{v.spores--;o.event('sporeTransferred',{sourceId:v.id,unitId:t.id});o.infect(t,1);if(p.giveRest!==false)o.infect(t,n('spore')-1);};
 case 'matriarch.3.b':losEnemy(t);check(v.team===g.team&&v.isBuilding&&o.active(v)&&o.faction(v)==='aliens'&&near(o,t,v)&&(t.spores||0)+n('spore')>3,'Royal Reserve needs overflow and a neighboring living building');return ()=>{o.infect(t,n('spore'));guard(v);};
 case 'kingbriar.1.a':losAlly(t);check(o.canReady(t)&&same(v)&&near(o,t,v),'Separate Orders needs spent Move and an adjacent ally');return ()=>{o.ready(t);sh(v);};
 case 'kingbriar.1.b':losAlly(t);check(t.mark,'Field Orders needs a marked crew');return ()=>{t.mark=null;sh(t);};
 case 'kingbriar.2.a':check(same(v)&&near(o,g,v),'Rally Standard needs a crew beside King Briar');losAlly(t,v);return ()=>{o.ready(t);sh(t);};
 case 'kingbriar.2.b':losAlly(t);check(t.basicMoveTurn!==s.globalTurn&&t.extraMoveReadiedTurn!==s.globalTurn,'Wait for It needs an unspent, unrefreshed Move');return ()=>{sh(t);token(t,'wait');};
 case 'kingbriar.3.a':losAlly(t);check(same(v)&&near(o,t,v)&&v.basicMoveTurn!==s.globalTurn&&o.moveRange(t)>=2&&!o.carrier(t)&&(!t.basicMoveTurn||t.basicMoveTurn!==s.globalTurn||o.canReady(t)),'Royal Road needs two mobile neighboring crew and at least two steps');return ()=>{o.ready(t);sh(t);token(t,'road',{other:v.id});};
 case 'kingbriar.3.b':losAlly(t);check(near(o,g,t)&&!g.royalShieldDebt,'Hearth Guard needs a protector beside King Briar and no outstanding debt');return ()=>{sh(t);guard(t);g.royalShieldDebt=true;};
 case 'wintermere.1.a':losEnemy(t);losEnemy(v);check(chillable(t)&&chillable(v)&&near(o,t,v),'Forked Grasp needs two neighboring susceptible crew');return ()=>{o.chill(t,n('chill')-1);o.chill(v,1);};
 case 'wintermere.1.b':losEnemy(t);check(chillable(t)&&o.dist(t.position,p.hex)===1,'Choose a susceptible crew and a nearby rune hex');return ()=>{o.chill(t,n('chill')-1);markTrap('chill',1);};
 case 'wintermere.2.a':losEnemy(v);check(foe(v)&&o.cold(v)&&chillable(t),'Seen Through Snow needs a visible cold sight origin and a susceptible crew');losEnemy(t,v);return ()=>o.chill(t,n('chill'));
 case 'wintermere.2.b':losEnemy(t);check(foe(t)&&o.warmed(t)&&!o.frozen(t),'Brittle Pact needs a Warm crew');return ()=>o.mark(t,g.team);
 case 'wintermere.3.a':losEnemy(t);check(chillable(t)&&!t.royalOrders?.crown,'Choose a susceptible enemy crew without an already deferred dose');return ()=>{o.chill(t,n('chill')-1);token(t,'crown');};
 case 'wintermere.3.b':losEnemy(t);check(chillable(t)&&same(v)&&v.chill>0&&near(o,t,v),'Lantern Crown needs an adjacent chilled allied crew');return ()=>{o.chill(t,n('chill')-1);v.chill--;o.event('royalChillCleared',{unitId:v.id});};
 default:throw Error('Unhandled royal order');}
}
export function cast(s,g,e,c,o){const fn=plan(s,g,e,c,o);fn();o.event('royalEvolution',{unitId:g.id,choice:c.generalEvolution.id,targetId:c.targetId||null});}
export function consumeShieldDebt(g,o){if(!g.royalShieldDebt)return false;delete g.royalShieldDebt;o.event('royalShieldDebtPaid',{unitId:g.id});return true;}
export function variants(s,g,e,o){enumerationWork('generate');const out=[],units=all(s);
 const emit=(id,t,params)=>{const c={type:'general',actorId:g.id,...(t?{targetId:t.id}:{}),generalEvolution:{id,...params}};try{plan(s,g,e,c,o);out.push(c);}catch{}};
 for(const id of Object.keys(generalChoices).filter(id=>(enumerationWork('scan'),has(g,id)))){enumerationWork('scan');
 if(id==='matriarch.1.b'){for(const p of o.neighbors(g.position)){enumerationWork('scan');emit(id,null,{hex:p});}continue;}
 for(const t of units){enumerationWork('scan');
 if(secondary.has(id)){for(const v of units){enumerationWork('scan');if(t===v)continue;emit(id,t,{secondId:v.id});if(id==='matriarch.3.a')emit(id,t,{secondId:v.id,giveRest:false});}}
 else if(ground.has(id)){for(const p of o.neighbors(t.position)){enumerationWork('scan');emit(id,t,{hex:p});}}else emit(id,t,{});}}
 return out;
}
export function damageBonus(s,a,t,primary,ctx,o){
 const m=a.royalOrders;if(!m||a.team===t.team)return 0;
 if(m.standby&&ctx.retaliation){const n=m.standby.amount;delete m.standby;o.event('royalStandbyHit',{unitId:a.id});return n;}
 if(m.packet&&primary){const n=m.packet.amount;delete m.packet;o.event('royalCircuitHit',{unitId:a.id});return Math.max(0,n-(a.power||0));}return 0;
}
export function guardDamage(s,a,t,n,o){if(n<=0||a.team===t.team||!t.royalOrders?.guard)return n;delete t.royalOrders.guard;o.event('royalGuard',{unitId:t.id});return Math.max(0,n-1);}
export function blockForce(s,a,t,o){if(a.team===t.team||!t.royalOrders?.steadfast)return false;delete t.royalOrders.steadfast;o.event('royalSteadfast',{unitId:t.id});return true;}
export function entered(s,u,o){const m=u.royalOrders;if(m?.host){const n=m.host.amount;delete m.host;o.infect(u,n);o.event('royalHostTriggered',{unitId:u.id});}}
export function rune(s,u,z,o){if(!z.royalRune)return false;if(z.kind==='chill')o.chill(u,z.amount);else o.infect(u,z.amount);return true;}
export function paidStep(s,u,c,steps,budget,o){const m=u.royalOrders||{};
 if(m.crown&&steps){delete m.crown;o.chill(u,1);o.event('royalDelayedChill',{unitId:u.id});}
 if(m.wait&&steps){delete m.wait;o.ready(u);}
 if(m.packet&&steps){const rec=m.packet,other=get(s,rec.other);if(crew(other)&&o.circuit(u).some(v=>v.id===other.id)){delete m.packet;visit(other,'packet',{owner:rec.owner,turn:rec.turn,amount:rec.amount});o.event('royalPowerRelayed',{unitId:u.id,targetId:other.id});}}
 if(c.royalRoadPath!==undefined){const v=get(s,m.road?.other);check(steps>0&&steps===c.path.length&&u.position&&crew(v)&&v.team===u.team&&v.basicMoveTurn!==s.globalTurn&&Array.isArray(c.royalRoadPath)&&c.royalRoadPath.length>0&&c.royalRoadPath.length<=Math.min(budget-steps,o.moveRange(v)),'Invalid shared paid movement budget');
  delete m.road;o.companionStep(v,c.royalRoadPath,Math.min(budget-steps,o.moveRange(v)));o.event('royalRoad',{unitId:u.id,targetId:v.id});}
 else if(m.road&&steps)delete m.road;
}
export function roadPaths(s,u,c,o){enumerationWork('generate');const v=get(s,u?.royalOrders?.road?.other);if(!crew(v)||!u.position||!near(o,u,v)||v.basicMoveTurn===s.globalTurn)return [];const budget=Math.min(o.moveRange(u)-c.path.length,o.moveRange(v));return budget<1?[]:o.followPaths(c,v,budget);}
export function beforeRoad(s,u,c,o){if(c.royalRoadPath!==undefined){const v=get(s,u.royalOrders?.road?.other);check(crew(v)&&near(o,u,v)&&!o.carrier(u),'Royal Road requires its named ally beside the moving crew');}}
export function expire(s,upcomingTeam,o){for(const u of all(s)){if(!u.royalOrders)continue;for(const [key,x] of Object.entries(u.royalOrders)){if(['wait','packet','road','standby'].includes(key)?s.globalTurn!==x.turn:key==='host'&&x.owner===upcomingTeam)delete u.royalOrders[key];}if(!Object.keys(u.royalOrders).length)delete u.royalOrders;}}
