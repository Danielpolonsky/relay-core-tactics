// The three opening battles. They are ordinary matches from the first order to
// the last: this file only arranges the start, keeps unopened tools shut, plays
// a gentle rival and works out what the guide could point at next. Nothing here
// gives an order for the player. onboarding-view.js draws the plan, and the plan
// is worked out again from the real position every time it changes.
import * as E from './engine.js';
import {starterDeck} from './tutorial.js';

export const VERSION=4;
export const BATTLES=[1,2,3];
const K='S:zip',V='S:volt',R='S:ram',M='S:mechanarch';
const strike='cmd_strike',pylon='build_relay_pylon',capacitor='family_volt';
const hex=(q,r)=>({q,r});
const same=(a,b)=>!!a&&!!b&&a.q===b.q&&a.r===b.r;

// ---- The opening position -------------------------------------------------
const rivals={
 1:{preset:'assault_aliens_easy',crew:['mycel','scrapper','carapace','vesper']},
 2:{preset:'assault_aliens_easy',crew:['mycel','scrapper','carapace','vesper']},
 3:{preset:'assault_squirrels_easy',crew:['scrapper','pip','sentinel','hazel']}
};
const health={1:1,2:6,3:9};
const cardOf=(s,id)=>s.cardInstances[id]&&E.CA[s.cardInstances[id].definitionId];
function place(s,id,q,r,hp=E.unitMaxHealth(s.units[id])){
 if(!E.free(s,hex(q,r)))throw Error('Occupied opening position');
 Object.assign(s.units[id],{position:hex(q,r),health:hp,deployments:1});
}
function arrange(s,team,defs){
 const p=s.players[team],pool=[...p.hand,...p.drawPile];
 const first=defs.map(def=>{
  const i=pool.findIndex(id=>s.cardInstances[id].definitionId===def);
  if(i<0)throw Error('Missing card '+def);
  return pool.splice(i,1)[0];
 });
 p.hand=first.slice(0,5);p.drawPile=[...first.slice(5),...pool];
}
function startAt(s,turn){
 s.globalTurn=turn*2-1;s.completedPlayerTurns=turn*2-2;
 s.players.S.turnsStarted=turn;s.players.N.turnsStarted=turn-1;
 s.players.S.energy=E.energyAllowance(s,'S');
}
export function createBattle(n,seed){
 if(!BATTLES.includes(n))throw Error('Choose a training battle.');
 const {preset,crew}=rivals[n],north={...E.C.assaultPresets.find(d=>d.id===preset),characters:crew};
 // Buildings arrive in the third battle, so the second never draws one.
 const south=n===2?{...starterDeck,commonCards:starterDeck.commonCards.map(id=>id===pylon?'cmd_jam':id)}:starterDeck;
 const s=E.createMatch({seed,mode:'solo',difficulty:'easy',objective:'assault',deploymentMode:'paid',firstTeam:'S',
  familyVersion:1,ultimates:n===3,south:E.completeDeck(south),north:E.completeDeck(north)});
 E.general(s,'N').health=health[n];
 if(n===2){
  startAt(s,3);
  place(s,K,0,1);place(s,V,-1,2);
  place(s,'N:mycel',0,0,2);
  arrange(s,'S',[capacitor,strike,'cmd_dash','cmd_bolt','cmd_guard',strike,'family_zip','cmd_repair','cmd_dash']);
 }
 if(n===3){
  startAt(s,4);
  place(s,R,1,0);place(s,V,0,1);place(s,K,-2,1);
  place(s,'N:scrapper',1,-1);place(s,'N:pip',-1,-1);
  s.ultimates.S.charge=2;
  arrange(s,'S',['family_sentinel',strike,pylon,'cmd_guard','family_ram','cmd_bolt',strike,'cmd_repair','cmd_dash']);
 }
 s.events=[];
 E.invariants(s);
 return {s,step:null,seed};
}

// ---- What each battle has opened ------------------------------------------
const tools={
 1:{cards:false,more:false,crew:[K]},
 2:{cards:true,more:false},
 3:{cards:true,more:true}
};
export const opened=n=>tools[n]||tools[3];
const builds=def=>def?.effect.handler==='build';
// The same test hides a control, refuses a tap on it and refuses the order.
export function permits(s,n,order){
 const open=opened(n);
 if(order.type==='concede')return true;
 // Kiro alone to begin with. If he is out for good, a friend may step in.
 if(order.type==='deploy')return !open.crew||!order.unitId.startsWith('S:')||open.crew.includes(order.unitId)||open.crew.every(id=>!s.units[id].position&&s.units[id].deployments>1);
 if(order.type==='basic'||order.type==='end')return true;
 if(order.type==='play'||order.type==='mantleOrder'&&order.cardId)return open.more||open.cards&&!builds(cardOf(s,order.cardId));
 if(order.type==='mantleOrder'&&!order.cardId)return true;
 return open.more;
}

// ---- The rival ------------------------------------------------------------
// It moves, attacks and deploys by the normal rules, but with few crew and no
// cards. Same position, same order: a saved battle always replays exactly.
const calm={
 1:{crew:1,from:2,attacks:1},
 2:{crew:2,from:3,attacks:1},
 3:{crew:3,from:4,attacks:2}
};
// Orders given since the turn began.
const thisTurn=s=>s.history.slice(s.history.findLastIndex(a=>a.type==='end')+1);
const byKey=(a,b)=>a.q-b.q||a.r-b.r;
export function rivalOrder(s,n){
 const rule=calm[n],now=thisTurn(s),mine=E.alive(s,'N'),foes=E.combatants(s,'S'),all=E.legalActions(s);
 const near=(p,list)=>Math.min(...list.map(u=>E.dist(p,u.position)));
 const crew=mine.filter(u=>!u.isGeneral);
 const basics=all.filter(a=>a.type==='basic');
 // Hit whoever is already in reach. Crew before the general, weakest first.
 const hits=basics.filter(a=>a.action==='jab').sort((a,b)=>{
  const x=E.entity(s,a.targetId),y=E.entity(s,b.targetId);
  return !!s.units[a.actorId]?.isGeneral-!!s.units[b.actorId]?.isGeneral||!!x.isGeneral-!!y.isGeneral||x.health-y.health||(a.actorId+a.targetId<b.actorId+b.targetId?-1:1);
 });
 if(hits.length&&now.filter(a=>a.type==='basic'&&a.action==='jab').length<rule.attacks)return hits[0];
 // Then close in by the shortest walk that leaves someone within reach.
 for(const u of crew){
  const reach=E.jabRange(u),away=near(u.position,foes);
  if(away<=reach)continue;
  const walks=basics.filter(a=>a.action==='step'&&a.actorId===u.id)
   .map(a=>({a,end:a.path.at(-1),left:near(a.path.at(-1),foes)}))
   .filter(w=>w.left<away)
   .sort((x,y)=>Math.max(x.left,reach)-Math.max(y.left,reach)||x.a.path.length-y.a.path.length||byKey(x.end,y.end));
  if(walks.length)return walks[0].a;
 }
 // Reinforce slowly, away from the general so the way in stays open.
 if(s.players.N.turnsStarted>=rule.from&&crew.length<rule.crew&&!now.some(a=>a.type==='deploy')){
  const home=E.general(s,'N').position;
  const arrivals=all.filter(a=>a.type==='deploy'&&s.units[a.unitId].deployments===0)
   .filter(a=>E.dist(a.hex,home)>1)
   .sort((a,b)=>rank(s,n,a.unitId)-rank(s,n,b.unitId)||E.dist(b.hex,home)-E.dist(a.hex,home)||byKey(a.hex,b.hex));
  if(arrivals.length)return arrivals[0];
 }
 return {type:'end'};
}
const rank=(s,n,id)=>rivals[n].crew.indexOf(s.units[id].characterId);

// ---- What the player has done for themselves ------------------------------
export function practised(s,events){
 const done={deploy:0,move:0,attack:0,end:0,shared:0,personal:0,cycle:0,general:0,build:0,ultimate:0,all:events.length};
 let team='S';
 for(const e of events){
  if(team==='S'){
   if(e.type==='deploy')done.deploy++;
   if(e.type==='basic')done[e.action==='jab'?'attack':'move']++;
   if(e.type==='cycle')done.cycle++;
   if(e.type==='general')done.general++;
   if(e.type==='construct')done.build++;
   if(e.type==='ultimateSignal')done.ultimate++;
   if(e.cardId&&e.type!=='cycle'){
    const def=cardOf(s,e.cardId);
    done[builds(def)?'build':def?.actor==='anyFriendly'?'shared':'personal']++;
   }
   if(e.type==='end')done.end++;
  }
  if(e.type==='end')team=E.other(team);
 }
 return done;
}

// ---- What the guide could show now ----------------------------------------
// gesture: from and to name real things on screen. say names the instruction that
// goes with it: the guide never shows a gesture without one. guided means show it
// soon, otherwise it waits until the player has been still for a while. intro is
// a short thought that comes first, once.
const unit=id=>({unit:id}),reserve=id=>({reserve:id}),card=id=>({card:id}),tile=p=>({hex:hex(p.q,p.r)}),button=name=>({button:name});
const drag=(id,from,to,more={})=>({id,say:id,gesture:{type:'drag',from,to},glow:[from,to],...more});
const tap=(id,at,more={})=>({id,say:id,gesture:{type:'tap',to:at},glow:[at],...more});
const endOf=a=>a.path.at(-1);

function bestStep(s,all,id){
 const u=s.units[id],goal=E.general(s,'N').position;if(!u?.position)return null;
 const reach=E.jabRange(u),from=E.dist(u.position,goal);
 const list=all.filter(a=>a.type==='basic'&&a.action==='step'&&a.actorId===id)
  .map(a=>({a,left:Math.max(reach,E.dist(endOf(a),goal))})).filter(w=>w.left<from)
  .sort((x,y)=>x.left-y.left||x.a.path.length-y.a.path.length||byKey(endOf(x.a),endOf(y.a)));
 return list[0]?.a||null;
}
function bestHit(s,all){
 const general=E.general(s,'N').id;
 return all.filter(a=>a.type==='basic'&&a.action==='jab')
  .sort((a,b)=>(b.targetId===general)-(a.targetId===general)||E.entity(s,a.targetId).health-E.entity(s,b.targetId).health||(a.actorId<b.actorId?-1:1))[0]||null;
}
// The blow that ends the battle is worth its own words.
const showHit=(s,a,more)=>drag('attack',unit(a.actorId),unit(a.targetId),{say:!E.entity(s,a.targetId).isGeneral?'attack':E.entity(s,a.targetId).health+E.entity(s,a.targetId).shield<=E.jabPower(s.units[a.actorId])+(s.units[a.actorId].power||0)?'finish':'strike',...more});
const showStep=(a,more)=>drag('move',unit(a.actorId),tile(endOf(a)),more);
function bestDeploy(s,all,ids){
 const goal=E.general(s,'N').position;
 return all.filter(a=>a.type==='deploy'&&(!ids||ids.includes(a.unitId)))
  .sort((a,b)=>E.dist(a.hex,goal)-E.dist(b.hex,goal)||E.dist(a.hex,hex(0,3))-E.dist(b.hex,hex(0,3))||byKey(a.hex,b.hex))[0]||null;
}
// Every tile that would do is lit, so any of them is the right answer.
const showDeploy=(s,all,a,more)=>drag('deploy',reserve(a.unitId),tile(a.hex),{say:s.units[a.unitId].deployments?'back':'deploy',
 glow:[reserve(a.unitId),...all.filter(b=>b.type==='deploy'&&b.unitId===a.unitId).map(b=>tile(b.hex))],...more});
const endTurn=(s,more)=>tap('end',button('end'),{say:!s.players.S.energy?'energy':thisTurn(s).some(a=>a.action)?'moved':'end',...more});

function targetOf(s,a){
 const spot=a.hex||a.path&&endOf(a)||E.entity(s,a.targetId||a.actorId)?.position,there=spot&&E.at(s,spot);
 return there?unit(there.id):tile(spot);
}
const showCard=(s,a,more)=>drag('card',card(a.cardId),targetOf(s,a),{...more,actor:a.actorId,handler:cardOf(s,a.cardId).effect.handler});
// A sensible next order for someone who has stopped. Never a whole solution.
function nudge(s,all){
 const goal=E.general(s,'N').id,hit=bestHit(s,all);
 const shot=all.filter(a=>a.type==='play'&&a.targetId===goal&&cardOf(s,a.cardId).effect.handler==='damage')[0];
 if(hit?.targetId===goal)return showHit(s,hit);
 if(shot)return showCard(s,shot);
 const home=E.general(s,'N').position;
 const steps=E.alive(s,'S').filter(u=>!u.isGeneral).sort((a,b)=>E.dist(a.position,home)-E.dist(b.position,home))
  .map(u=>bestStep(s,all,u.id)).filter(Boolean);
 // A walk that ends beside the general, with energy left to hit, beats a side fight.
 const opening=s.players.S.energy>1&&steps.find(a=>E.dist(endOf(a),home)<=E.jabRange(s.units[a.actorId]));
 if(opening)return showStep(opening);
 if(hit)return showHit(s,hit);
 if(steps[0])return showStep(steps[0]);
 const arrival=bestDeploy(s,all);if(arrival)return showDeploy(s,all,arrival);
 return endTurn(s);
}
export function plan(s,n,events){
 if(s.phase!=='actions'||s.activeTeam!=='S'||!BATTLES.includes(n))return null;
 const did=practised(s,events),all=E.legalActions(s).filter(a=>permits(s,n,a)),energy=s.players.S.energy;
 const wait={guided:false};
 if(n===1){
  if(!did.deploy){const a=bestDeploy(s,all,[K]);return a?showDeploy(s,all,a,{guided:true,intro:events.length?null:'welcome'}):endTurn(s,{guided:true})}
  if(!did.end)return endTurn(s,{guided:true});
  const hit=bestHit(s,all);
  if(hit)return showHit(s,hit,{guided:!did.attack||E.entity(s,hit.targetId).isGeneral});
  const step=E.alive(s,'S').filter(u=>!u.isGeneral).map(u=>bestStep(s,all,u.id)).find(Boolean);
  if(step)return showStep(step,{guided:did.move<2,say:did.move?'closer':'move'});
  const back=bestDeploy(s,all);
  if(back)return showDeploy(s,all,back,{guided:true});
  return endTurn(s,{guided:did.end<3});
 }
 const plays=all.filter(a=>a.cardId&&(a.type==='play'||a.type==='mantleOrder'));
 const showPlay=(a,more)=>showCard(s,a,more);
 if(n===2){
  if(!did.shared){
   const hits=plays.filter(a=>cardOf(s,a.cardId).effect.handler==='damage'&&a.targetId?.startsWith('N:'))
    .sort((a,b)=>cardOf(s,a.cardId).energy-cardOf(s,b.cardId).energy||(a.actorId<b.actorId?-1:1));
   if(hits[0])return showPlay(hits[0],{id:'shared',say:'shared',guided:true});
  }
  if(!did.personal){
   const own=plays.filter(a=>cardOf(s,a.cardId).id===capacitor&&same(a.hex,s.units[K].position))[0];
   if(own)return {...showPlay(own,{id:'personal',say:'personal',guided:true}),glow:[card(own.cardId),unit(K)]};
  }
  const next=nudge(s,all);
  return {...next,...wait,intro:did.shared&&did.personal?'hold':null};
 }
 // Battle three: a tool is introduced when it is useful, and only one at a time.
 const marks=E.ultimateTargets(s);
 if(!did.ultimate&&marks.length){
  const best=marks.sort((a,b)=>E.jabPower(b)*E.speed(b)-E.jabPower(a)*E.speed(a)||(a.id<b.id?-1:1))[0];
  return tap('ultimate',button('ultimate'),{guided:true,then:[unit(best.id),button('announce')],pick:best.id});
 }
 if(!did.general){
  const ready=all.filter(a=>a.type==='general'&&s.units[a.targetId]&&!s.units[a.targetId].isGeneral);
  const reach=u=>E.alive(s,'N').some(v=>E.dist(u.position,v.position)<=E.jabRange(u));
  const a=ready.sort((a,b)=>reach(s.units[b.targetId])-reach(s.units[a.targetId])||E.jabPower(s.units[b.targetId])-E.jabPower(s.units[a.targetId]))[0];
  if(a)return tap('general',button('general'),{guided:true,then:[unit(a.targetId)],pick:a.targetId});
 }
 // The boost is gone when the turn ends, so the hit comes before anything new.
 const boosted=all.filter(a=>a.type==='basic'&&a.action==='jab'&&s.units[a.actorId]?.power&&!s.units[a.actorId].isGeneral);
 if(did.general===1&&boosted.length)return showHit(s,bestHit(s,boosted),{guided:true,say:'boosted'});
 if(!did.cycle&&did.general){
  const swap=!s.players.S.cyclesUsed&&s.players.S.hand.find(id=>{const d=cardOf(s,id);return d.actor!=='anyFriendly'&&!s.units['S:'+d.actor]?.position});
  if(swap)return drag('cycle',card(swap),button('cycle'),{guided:true});
 }
 if(!did.build&&did.cycle&&s.players.S.turnsStarted>4&&s.units[V].position){
  const spot=plays.filter(a=>builds(cardOf(s,a.cardId))&&a.hex)
   .sort((a,b)=>(a.actorId===V?0:1)-(b.actorId===V?0:1)||E.dist(a.hex,s.units[a.actorId].position)-E.dist(b.hex,s.units[b.actorId].position)||b.hex.r-a.hex.r||byKey(a.hex,b.hex))[0];
  if(spot&&energy>=2)return showPlay(spot,{id:'build',say:'build',guided:true});
 }
 return {...nudge(s,all),...wait,intro:E.alive(s,'S').some(u=>E.activeUltimate(s,u))?'overdrive':null};
}
