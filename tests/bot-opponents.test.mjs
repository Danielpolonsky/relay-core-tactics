import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as E from '../dist/engine.js';
import {chooseAction,createBot,createSearchState,difficultyProfile} from '../dist/bot.js';
import {BOT_PROFILES,botProfile,opponentDeck,attachPracticeBot,practiceBot,botAlias,botMatchOptions,opponentStyleValue,opponentActionBonus} from '../dist/bot-opponents.js';
import {practiceOpponentStats,recordPracticeResult} from '../dist/bot-opponent-ui.js';
const C=JSON.parse(fs.readFileSync(new URL('../dist/content.json',import.meta.url)));E.configure(C);
const south=o=>(o==='assault'?C.assaultPresets:C.presets).find(p=>p.recommended&&p.faction==='robots');
function game(p,o='assault',seed=1201){const s=E.createMatch({...botMatchOptions(p,{south:south(o),objective:o,firstTeam:'N'}),seed,deploymentMode:'paid'});return attachPracticeBot(s,p.id);}
test('Twenty unique authored AI player profiles, portraits, style weights and forty legal decks',()=>{
 assert.equal(BOT_PROFILES.length,20);assert.equal(new Set(BOT_PROFILES.map(p=>p.id)).size,20);
 assert.equal(new Set(BOT_PROFILES.map(p=>p.username)).size,20);assert.equal(new Set(BOT_PROFILES.map(p=>p.portrait)).size,20);
 assert.equal(new Set(BOT_PROFILES.map(p=>JSON.stringify(p.weights))).size,20);
 const decks=new Set();for(const p of BOT_PROFILES){
  assert.ok(opponentDeck(p).characters.includes(p.portrait));
  assert.equal(E.CH[p.portrait].faction,E.CH[p.portrait].neutral?'neutral':p.faction);
  E.withLegacy(()=>assert.equal(E.CH[p.portrait].faction,p.faction));assert.ok(p.bio&&p.counter);assert.ok(Object.isFrozen(p.weights));
  assert.equal(difficultyProfile(p.difficulty).id,p.difficulty);
  for(const o of ['assault','heist']){const deck=opponentDeck(p,o);E.validateDeck(deck,{size:o==='assault'?4:3});assert.equal(E.personalCards(deck).length+deck.commonCards.length,14);assert.equal(E.factionOf(deck),p.faction);decks.add(JSON.stringify([deck.characters,deck.commonCards]));}
 }
 assert.equal(decks.size,40);
 for(const f of C.factions)assert.equal(BOT_PROFILES.filter(p=>p.faction===f.id).length,5);
});
test('Opponent IDs attach only to correct solo fixed-stat deck; public alias and action replay persist',()=>{
 for(const p of BOT_PROFILES){const s=game(p);assert.equal(practiceBot(s),p);assert.equal(botAlias(s),p.username+' · AI');const n=E.apply(s,{type:'end'});assert.equal(n.botOpponentId,p.id);assert.equal(JSON.parse(JSON.stringify(n)).botOpponentId,p.id);}
 const p=BOT_PROFILES[0],s=game(p);
 const wrong=E.createMatch({mode:'solo',objective:'assault'});attachPracticeBot(wrong,p.id);assert.equal(botAlias(wrong),'');
 for(const mode of ['local','online']){const clone={...s,mode};assert.equal(practiceBot(clone),null);}
 for(const flags of [{arenaRun:{}},{cabinetRun:{}},{localCollectionRun:{}},{boardTest:true}])assert.equal(practiceBot({...s,...flags}),null);
 assert.equal(botProfile('does-not-exist'),null);assert.equal(botMatchOptions(p,{}).practiceOnly,true);
});
test('Each opponent executes useful legal reproducible first orders in both objectives at its configured difficulty',()=>{
 const records=[];for(const o of ['assault','heist'])for(const p of BOT_PROFILES){
  const s=game(p,o),before=structuredClone(s),bot=createBot(),commands=[];let n=s;
  for(let i=0;i<12&&n.activeTeam==='N'&&n.phase==='actions';i++){
   const a=bot(n);n=E.apply(n,a);commands.push(a);E.invariants(n);
  }
  assert.deepEqual(before,s);assert.notEqual(n.activeTeam,'N',p.id+o+' completes its turn');
  assert.ok(commands.some(a=>!['end','cycle'].includes(a.type)),p.id+o+' makes a useful opening order');
  let replay=structuredClone(s);for(const a of commands)replay=E.apply(replay,a);assert.deepEqual(replay,n);
  records.push({id:p.id,objective:o,difficulty:p.difficulty,opening:commands});
 }
 assert.equal(records.length,40);
 console.log('Opening choice evidence:',JSON.stringify(records));
});
function fixture(){const p=botProfile('copper-rush'),s=game(p,'assault',884);
 // Actual engine deployments retained, then set a mid-board test position.
 for(const id of s.players.N.characterIds){const unit=s.units['N:'+id],avail=E.deploymentHexes(s,unit);if(avail.length)Object.assign(unit,{position:{...avail[0]},health:E.CH[id].maxHealth,deployments:1});}
 for(const id of s.players.S.characterIds){const unit=s.units['S:'+id],avail=E.deploymentHexes(s,unit);if(avail.length)Object.assign(unit,{position:{...avail[0]},health:E.CH[id].maxHealth,deployments:1});}
 // Force a clean, legal contested center. Keep all other crew out of the way.
 const coordsN=[{q:0,r:-1},{q:-1,r:0},{q:2,r:-2},{q:-1,r:-2}],coordsS=[{q:0,r:1},{q:1,r:0},{q:-2,r:2},{q:1,r:2}];
 for(let i=0;i<4;i++){s.units['N:'+s.players.N.characterIds[i]].position=coordsN[i];s.units['S:'+s.players.S.characterIds[i]].position=coordsS[i];}
 // Use an unblocked map; test invariants before comparison.
 s.mapId=C.maps.find(m=>[...coordsN,...coordsS].every(p=>!m.blocked.some(q=>E.eq(p,q))))?.id||s.mapId;
 s.players.N.energy=3;s.units['N:'+s.players.N.characterIds[0]].health=1;s.units['S:'+s.players.S.characterIds[0]].health=1;s.players.N.drawPile.push(...s.players.N.hand.splice(0));
 // Move actual existing cards into hand without mutating card definitions.
 const ns=s.players.N.drawPile;const front=['cmd_guard','cmd_repair','cmd_dash','cmd_strike','cmd_bolt'].flatMap(id=>ns.filter(k=>s.cardInstances[k].definitionId===id)).slice(0,5);
 s.players.N.hand=front;s.players.N.drawPile=s.players.N.drawPile.filter(k=>!front.includes(k));
 E.invariants(s);return s;
}
test('Actual same-board planning responds to persona weights rather than only deck or difficulty',()=>{
 const s=fixture(),actions={};for(const id of ['copper-rush','patch-pilot','relay-smith','mirror-coil','spark-line']){
  const v={...structuredClone(s),botOpponentId:id},a=chooseAction(v,{difficulty:'easy'});E.invariants(E.apply(v,a));actions[id]=a;
 }
 assert.ok(new Set(Object.values(actions).map(JSON.stringify)).size>=2,'Same exact deck and difficulty must produce multiple actual selected actions');
 console.log('Same-board equal-difficulty strategy evidence:',JSON.stringify(actions));
 // Synthesized visible features directly favor their documented styles.
 const before=structuredClone(s),after=structuredClone(s),u=after.units['N:zip'];u.shield=2;u.health=Math.min(E.CH.zip.maxHealth,u.health+1);after.events=[{type:'heal',unitId:'N:zip',amount:1},{type:'shield',unitId:'N:zip',amount:2}];
 const heal={type:'play'},medic=botProfile('patch-pilot'),rush=botProfile('copper-rush');
 assert.ok(opponentActionBonus(before,after,heal,'N',medic)>opponentActionBonus(before,after,heal,'N',rush));
 assert.ok(opponentStyleValue(after,'N',medic)-opponentStyleValue(before,'N',medic)>opponentStyleValue(after,'N',rush)-opponentStyleValue(before,'N',rush));
});
test('Named style still respects private information and cached worker decisions invalidate on profile change',()=>{
 const p=botProfile('copper-rush'),s=game(p,'assault',221),v=structuredClone(s);
 const hidden=[...v.players.S.hand,...v.players.S.drawPile];for(const id of hidden)v.cardInstances[id].definitionId='fac_rime_shatter';v.players.S.hand.reverse();v.players.S.drawPile.reverse();v.rngByTeam={N:1,S:2};v.history.push({type:'secret'});
 assert.deepEqual(createSearchState(s),createSearchState(v));assert.deepEqual(chooseAction(s),chooseAction(v));const bot=createBot();E.invariants(E.apply(s,bot(s)));const switched={...s,botOpponentId:'patch-pilot'};E.invariants(E.apply(switched,bot(switched)));
});
test('Practice history records only actually completed matches, once, and never creates AI account data',()=>{
 const raw={};const storage={getItem:k=>raw[k]||null,setItem:(k,v)=>raw[k]=v},p=BOT_PROFILES[0],s=game(p),complete={...s,phase:'ended',winner:'S'};
 assert.deepEqual(practiceOpponentStats(p.id,storage),{wins:0,draws:0,losses:0});assert.equal(recordPracticeResult(s,s,storage),false);assert.equal(recordPracticeResult(complete,s,storage),true);assert.equal(recordPracticeResult(complete,s,storage),false);
 assert.deepEqual(practiceOpponentStats(p.id,storage),{wins:1,draws:0,losses:0});assert.equal(recordPracticeResult({...complete,arenaRun:{}},s,storage),false);assert.equal(recordPracticeResult({...complete,canonicalRankedAI:true}, {...s,rngByTeam:{S:124,N:777}},storage),false);assert.equal(Object.keys(raw).length,1);
});

// Concrete behavioral comparisons: the board, both decks, RNG, legal move set
// and search difficulty are identical in each scenario. Only persona changes.
const fullDeck=(characters,commonCards)=>E.completeDeck({characters,commonCards});
const robotCards=['build_relay_pylon','build_charge_generator','build_arc_turret','fac_grid','cmd_dash','cmd_guard','cmd_repair','cmd_strike','cmd_shove','cmd_mark','cmd_bolt','cmd_swap'];
const frostCards=['fac_rime_flashfreeze','fac_rime_shatter','fac_rime_icebolt','cmd_dash','cmd_guard','cmd_repair','cmd_mark','cmd_strike','fac_rime_slide'];
function hand(s,ids){
 const p=s.players.N;p.drawPile.push(...p.hand.splice(0));const picked=[];
 for(const id of ids){const c=p.drawPile.find(x=>!picked.includes(x)&&s.cardInstances[x].definitionId===id);if(c)picked.push(c);}
 p.hand=picked;p.drawPile=p.drawPile.filter(x=>!picked.includes(x));
}
function unitPos(u,q,r,hp=E.CH[u.characterId].maxHealth){Object.assign(u,{position:{q,r},health:hp,respawnAtOwnerTurn:null});}
function noCrew(s){for(const u of E.alive(s).filter(x=>!x.isGeneral))Object.assign(u,{position:null,health:0,respawnAtOwnerTurn:99});}
function sharedScenario(objective,crew,cards){
 const otherCrew=objective==='assault'?['rook','spark','volt','coil']:['rook','spark','volt'];
 return E.createMatch({objective,north:fullDeck(crew,cards),south:fullDeck(otherCrew,[]),firstTeam:'N',deploymentMode:'classic',seed:552});
}
function chooseAs(s,id,difficulty='easy'){
 const v={...structuredClone(s),botOpponentId:id},a=chooseAction(v,{difficulty}),n=E.apply(v,a);E.invariants(n);return {a,n,name:E.CA[v.cardInstances[a.cardId]?.definitionId]?.name||a.action||a.type};
}
test('Equal-deck pressure, fortification and support rivals select different legal actions',()=>{
 const s=sharedScenario('assault',['architect','zip','sentinel','patch'],robotCards.slice(0,10)),ns=[[0,-2],[1,-2],[2,-2],[3,-2]],ss=[[0,2],[-1,2],[-2,2],[-3,2]];
 for(let i=0;i<4;i++){unitPos(s.units['N:'+s.players.N.characterIds[i]],...ns[i]);unitPos(s.units['S:'+s.players.S.characterIds[i]],...ss[i]);}
 s.players.N.energy=E.CA.build_relay_pylon.energy;hand(s,['build_relay_pylon','build_charge_generator','build_arc_turret','cmd_dash','cmd_guard']);E.invariants(s);
 const rush=chooseAs(s,'copper-rush'),smith=chooseAs(s,'relay-smith'),medic=chooseAs(s,'patch-pilot');
 assert.ok(rush.n.events.some(e=>e.type==='move'));const a=rush.a.actorId,target=E.general(s,'S').position;
 assert.ok(E.dist(rush.n.units[a].position,target)<E.dist(s.units[a].position,target));assert.ok(smith.n.events.some(e=>e.type==='build'));
 assert.ok(medic.n.events.some(e=>e.type==='shield'));assert.equal(new Set([rush.name,smith.name,medic.name]).size,3);
 console.log('Named archetype tradeoff, identical easy search and exact same decks/board:',{CopperRush:rush.name,RelaySmith:smith.name,PatchPilot:medic.name});
});
test('Flanking persona takes an outside lane while pack healer shields; same deck and difficulty',()=>{
 const s=sharedScenario('assault',['pip','scout','hazel','oak'],['cmd_dash','cmd_guard','cmd_repair','fac_picnic','fac_rally','fac_pincer','cmd_swap','cmd_strike','cmd_shove','cmd_mark']);
 const ns=[[0,-2],[1,-2],[2,-2],[3,-2]],ss=[[0,2],[-1,2],[-2,2],[-3,2]];
 for(let i=0;i<4;i++){unitPos(s.units['N:'+s.players.N.characterIds[i]],...ns[i]);unitPos(s.units['S:'+s.players.S.characterIds[i]],...ss[i]);}
 s.players.N.energy=1;hand(s,['cmd_dash','cmd_guard','cmd_repair','fac_picnic','fac_rally']);E.invariants(s);
 const pip=chooseAs(s,'pip-pace'),hazel=chooseAs(s,'hazel-hearth'),crown=chooseAs(s,'crown-volley'),lane=p=>Math.abs(p.q+p.r*.5);
 assert.ok(pip.n.events.some(e=>e.type==='move'));assert.ok(hazel.n.events.some(e=>e.type==='shield'));
 assert.ok(lane(pip.n.units[pip.a.actorId].position)>lane(crown.n.units[crown.a.actorId].position));
 console.log('Flank versus center/cover choices:',{PipPace:pip.a,HazelHearth:hazel.a,CrownVolley:crown.a});
});
test('Core Heist rivals distinguish safe escort from protection but all bank a safe second core',()=>{
 const s=sharedScenario('heist',['drift','sleet','icicle'],frostCards);noCrew(s);
 unitPos(s.units['N:drift'],1,-3,4);unitPos(s.units['N:sleet'],0,-2,2);unitPos(s.units['N:icicle'],1,-1);
 unitPos(s.units['S:rook'],-1,2);unitPos(s.units['S:spark'],0,2);unitPos(s.units['S:volt'],1,1);
 s.core={mode:'carried',carrierId:'N:drift'};s.players.N.score=1;s.players.N.energy=1;hand(s,['fac_rime_flashfreeze','cmd_dash','cmd_guard','cmd_repair','fac_rime_slide']);E.invariants(s);
 const variants=['drift-dash','frost-latch','icicle-edge','snow-keep','white-howl'].map(id=>[id,chooseAs(s,id)]);
 assert.ok(new Set(variants.map(([,v])=>JSON.stringify(v.a))).size>=2);
 for(const [id,{n,a}] of variants){assert.ok(E.onPad(n.units['N:drift']),id+' keeps the carrier safe');let ended=E.apply(n,{type:'end'});assert.equal(ended.extraction?.team,'N');ended=E.apply(ended,{type:'end'});assert.equal(ended.winner,'N');assert.equal(ended.players.N.score,2);E.invariants(ended);console.log('Safe extraction',id,a);}
});
test('Core Heist rivals choose distinct interception orders and disarm an imminent enemy second bank',()=>{
 const s=sharedScenario('heist',['drift','sleet','icicle'],frostCards);noCrew(s);
 unitPos(s.units['S:rook'],0,3,3);s.units['S:rook'].chill=1;unitPos(s.units['S:spark'],-2,1);unitPos(s.units['S:volt'],1,1);
 unitPos(s.units['N:drift'],-2,2);unitPos(s.units['N:sleet'],-1,1);unitPos(s.units['N:icicle'],1,0);
 s.core={mode:'carried',carrierId:'S:rook'};s.extraction={team:'S',carrierId:'S:rook',armedAtTurn:0};s.players.S.score=1;s.players.N.energy=1;hand(s,['fac_rime_flashfreeze','fac_rime_shatter','fac_rime_icebolt','cmd_dash','cmd_guard']);E.invariants(s);
 const variants=['drift-dash','frost-latch','icicle-edge','snow-keep','white-howl'].map(id=>[id,chooseAs(s,id)]);
 assert.ok(new Set(variants.map(([,v])=>JSON.stringify(v.a))).size>=2);
 for(const [id,{n,a}] of variants){assert.equal(n.extraction,null,id+' disarms extraction');const ended=E.apply(n,{type:'end'});assert.equal(ended.players.S.score,1);assert.notEqual(ended.winner,'S');E.invariants(ended);console.log('Interception',id,a);}
});
