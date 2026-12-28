import test from 'node:test';
import {createBoardTest} from '../dist/board-test.js';
import {createTraining} from '../dist/training.js';
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import content from '../dist/content.json' with {type:'json'};
const E = await import('../dist/engine.js');
const {createBot, chooseAction} = await import('../dist/bot.js');
const {edgeBotOrder} = await import('../server/edge-bot.mjs');
E.configure(content);
const KINDS = ['robots','frost','squirrels','aliens'], CAP = E.CHARGE_PER_TURN;
const deck = f => content.assaultPresets.find(d => d.recommended && d.faction===f);
const end = {type:'end'};
const match = (south, north='robots', more={}) => E.createMatch({south:deck(south), north:deck(north), seed:314159, mapId:'atrium',
  objective:'assault', deploymentMode:'paid', ...more});
const crew = (s,t) => E.units(s).filter(u => u.team===t && !u.isGeneral);
const put = (s,u,q,r,more={}) => (Object.assign(u,{position:{q,r}, health:E.unitMaxHealth(u), deployments:1, ...more}), u);
const event = (s,type) => s.events.find(e => e.type===type);
const jab = (a,b) => ({type:'basic', action:'jab', actorId:a.id, targetId:b.id});
const earn = (s,t) => Object.assign(s.ultimates[t],{charge:s.ultimates[t].need, earned:true});
const mark = u => ({type:'ultimateSignal', targetId:u.id});
const run = (s,...orders) => orders.reduce((x,o) => {
  const next = E.apply(x,o); E.invariants(next); return next;
}, s);
/** Seat-neutral fixture. The mirror of hex p is -p, so both sides play the same position. */
function fixture(kind, foe='robots', team='S') {
  const other = E.other(team), s = match(team==='S'?kind:foe, team==='S'?foe:kind, {firstTeam:team}), m = team==='S'?1:-1;
  earn(s,team);
  s.players.S.energy = s.players.N.energy = 6;
  const place = (u,q,r,more) => put(s,u,m*q,m*r,more);
  return {s, team, other, place, mine:crew(s,team), foes:crew(s,other)};
}

test('new General Assault battles opt in, old games, training and Core Heist keep original rules',()=>{
 for(const mode of ['solo','local','online']){
  assert.ok(match('robots','aliens',{mode}).ultimates)
  assert.equal(E.createMatch({mode,objective:'heist',deploymentMode:'paid'}).ultimates,undefined)
 }
 assert.equal(match('robots','aliens',{mode:'lesson'}).ultimates,undefined)
 assert.equal(createBoardTest().ultimates,undefined)
 for(let i=1;i<=4;i++)assert.equal(createTraining(i,120).s.ultimates,undefined)
 const plain=match('robots','aliens');delete plain.ultimates
 assert.equal(E.apply(plain,end).ultimates,undefined)
 assert.throws(()=>E.apply(plain,mark(crew(plain,'S')[0])))
  // Every general starts with an empty meter and the same threshold.
  for (const kind of KINDS) assert.deepEqual(match(kind).ultimates.S,{charge:0,need:6,earned:false,signalled:false,turn:0,turnCharge:0});
});

test('charge is HP removed: shields, overkill, buildings and friendly fire are excluded', () => {
  const s = match('robots'), [a] = crew(s,'S'), [v] = crew(s,'N');
  put(s,a,0,0); put(s,v,1,0,{shield:3});
  a.power = 1;                                   // a blow of two or more
  const blow = E.jabPower(a)+1;
  assert.equal(run(s,jab(a,v)).ultimates.S.charge,0);  // absorbed in full
  v.shield = blow-1;
  assert.equal(run(s,jab(a,v)).ultimates.S.charge,1);  // one point gets through
  v.shield = 0; v.health = 1;
  const ko = run(s,jab(a,v)), hit = event(ko,'damage');
  assert.equal(hit.amount,blow); assert.equal(hit.healthLost,1);
  assert.equal(ko.ultimates.S.charge,1);
  assert.deepEqual(event(ko,'ultimateCharge').hits,[{unitId:v.id,sourceId:a.id,amount:1,position:{q:1,r:0}}]);
  assert.equal(ko.ultimates.N.charge,0);
  // An own-team source never charges either side, whatever it hits.
  const g = E.general(s,'S'); s.buildings = {};
  assert.equal(run(s,end).ultimates.N.charge,0); assert.ok(g.health>0);
});

test('one order charges once per victim and never passes the turn limit or the threshold', () => {
  const s = match('robots'), [a] = crew(s,'S'), foes = crew(s,'N');
  put(s,a,0,0,{power:9}); put(s,foes[2],1,0);
  const big = run(s,jab(a,foes[2]));
  assert.ok(event(big,'damage').healthLost>CAP);
  assert.equal(big.ultimates.S.charge,CAP);
  assert.equal(event(big,'ultimateCharge').amount,CAP);
  s.ultimates.S.charge = s.ultimates.S.need-1;
  const full = run(s,jab(a,foes[2]));
  assert.equal(full.ultimates.S.charge,full.ultimates.S.need);
  assert.equal(event(full,'ultimateCharge').amount,1);
  assert.equal(event(full,'ultimateCharged').team,'S');
  assert.deepEqual(event(full,'ultimateCharged').origin,E.general(s,'S').position);
});

test('a counter blow on the other side\'s turn charges the side that dealt it', () => {
  // The lead's recorded match. Leech hits Thorn for 1, heals 1, then takes 1 back. Net change for Leech is zero.
  const file = new URL('./fixtures/leech-counterfire.json',import.meta.url);
  const {start,orders,order} = JSON.parse(readFileSync(file,'utf8'));
  let s = E.createMatch({...start, south:content.assaultPresets.find(d => d.id===start.south), north:content.assaultPresets.find(d => d.id===start.north), ultimates:{ultimate:true}});
  const before = orders.slice(0,order-1).reduce((x,o) => E.apply(x,o),s);
  for (const t of ['S','N']) Object.assign(before.ultimates[t],{charge:0,earned:false,turn:0,turnCharge:0});
  const after = run(before,orders[order-1]);
  assert.equal(after.units['S:leech'].health,before.units['S:leech'].health);
  assert.deepEqual(after.events.filter(e => e.type==='damage').map(e => [e.unitId,e.sourceTeam,e.healthLost]),[['N:thorn','S',1],['S:leech','N',1]]);
  assert.deepEqual([after.ultimates.S.charge,after.ultimates.N.charge],[1,1]);
  assert.equal(after.events.filter(e => e.type==='ultimateCharge').length,2);
});

for (const team of ['S','N']) for (const kind of KINDS)
  test(`${E.ULTIMATES[kind].name}, ${team}: earned, announced once, one full rival turn, explicit event, replay`, () => {
    const {s,other,place,mine,foes} = fixture(kind,'robots',team);
    place(mine[0],0,0); place(foes[0],1,0);
    const target = kind==='frost' ? foes[0] : mine[0];
    assert.ok(E.ultimateTargets(s).every(u => !u.isGeneral && u.team===(kind==='frost'?other:team)));
    assert.throws(() => E.apply(s,mark(E.general(s,team))));
    assert.throws(() => E.apply(s,mark(mine[3])));                // still in reserve
    assert.throws(() => E.apply({...s,ultimates:{...s.ultimates,[team]:{...s.ultimates[team],charge:5,earned:false}}},mark(target)));
    const told = run(s,mark(target)), sign = event(told,'ultimateSignal');
    assert.deepEqual(told.units,s.units);
    assert.equal(told.players[team].energy,s.players[team].energy);
    assert.deepEqual([sign.team,sign.kind,sign.unitId],[team,kind,target.id]);
    assert.deepEqual(sign.origin,E.general(s,team).position);
    assert.ok(sign.hexes.length>=1 && sign.hexes.every(p => E.cells(s).some(c => E.eq(c,p))));
    assert.throws(() => E.apply(told,mark(target)));
    const waiting = run(told,end);
    assert.equal(waiting.activeTeam,other);
    assert.deepEqual(E.ultimateWarning(waiting,team).hexes,sign.hexes);
    assert.throws(() => E.apply(waiting,mark(target)));            // not on the rival's turn
    const done = run(waiting,end), type = {robots:'ultimateOverdrive',frost:'ultimateBlizzard',squirrels:'ultimateStampede',aliens:'ultimateMetamorphosis'}[kind];
    const fx = event(done,type);
    assert.ok(fx, JSON.stringify(done.events.filter(e => e.type.startsWith('ultimate'))));
    assert.ok(done.events.indexOf(fx)>done.events.findIndex(e => e.type==='turn'));
    assert.deepEqual(fx.origin,kind==='frost'?foes[0].position:mine[0].position);
    assert.equal(done.ultimates[team].pending,undefined);
    assert.deepEqual(E.ultimateTargets(done),[]);
    // No second use, however much damage follows.
    const later = run(done,end,end);
    assert.deepEqual(E.ultimateTargets(later),[]);
    assert.equal(later.ultimates[team].charge,later.ultimates[team].need);
    assert.deepEqual(later.history.reduce((x,o) => E.apply(x,o),s),later);
  });

test('Overdrive refunds two Moves and two Attacks, and never pays out energy', () => {
  const {s,place,mine,foes} = fixture('robots');
  place(mine[0],0,0); place(foes[2],1,0);
  let n = run(s,mark(mine[0]),end,end);
  const energy = n.players.S.energy;
  for (let i=0;i<2;i++) n = run(n,jab(mine[0],foes[2]));
  assert.equal(n.players.S.energy,energy);
  assert.throws(() => E.apply(n,jab(mine[0],foes[2])));
  for (let i=0;i<2;i++) n = run(n,E.legalActions(n,{mode:'step',actorId:mine[0].id}).find(a => a.actorId===mine[0].id));
  assert.equal(n.players.S.energy,energy);
  assert.equal(E.legalActions(n,{mode:'step',actorId:mine[0].id}).filter(a => a.actorId===mine[0].id).length,0);
  assert.deepEqual([n.ultimates.S.active.jab,n.ultimates.S.active.step],[2,2]);
  // Other crew pay as usual, and the bonus is gone next turn.
  assert.equal(E.activeUltimate(run(n,end,end),n.units[mine[0].id]),null);
});

test('Blizzard freezes only the marked hex, stays put, and Warm or walking out beats it', () => {
  const {s,place,mine,foes} = fixture('frost'), [a,b,c] = foes;
  place(mine[0],-3,1); place(a,0,0); place(b,1,0); place(c,0,1,{health:1});
  const told = run(s,mark(a),end);
  assert.equal(told.units[a.id].chill||0,0);
  const hit = run(told,end), out = Object.fromEntries(event(hit,'ultimateBlizzard').outcomes.map(o => [o.unitId,o]));
  assert.ok(out[a.id].frozen && E.frozen(hit,hit.units[a.id]));
  assert.deepEqual([out[b.id].chill,out[c.id].chill],[2,2]);
  assert.equal(E.general(hit,'N').chill||0,0);
  const moved = structuredClone(told);
  moved.units[a.id].position = {q:2,r:-2}; moved.units[b.id].position = {q:3,r:-2}; moved.units[c.id].position = {q:-2,r:3};
  const missed = event(run(moved,end),'ultimateCountered');
  assert.deepEqual([missed.reason,missed.origin,missed.outcomes],['avoided',{q:0,r:0},[]]);
  // Thaw on the answering turn: Warm lasts through the end of the next own turn, so it still covers the blast.
  const cold = structuredClone(told); cold.units[b.id].chill = 1;
  const thawed = event(run(cold,{type:'thaw',targetId:b.id},end),'ultimateBlizzard').outcomes.find(o => o.unitId===b.id);
  assert.equal(thawed.resisted,true);
});

test('Stampede pushes, hits whoever has no room, ignores generals and reports each unit', () => {
  const {s,place,mine,foes} = fixture('squirrels'), [a,b,c] = foes;
  place(mine[0],0,0); place(a,1,-1); place(b,1,0); place(c,-3,1,{shield:1});   // rocks at 2,0 stop b
  const next = run(s,mark(mine[0]),end,end), out = Object.fromEntries(event(next,'ultimateStampede').outcomes.map(o => [o.unitId,o]));
  assert.deepEqual(next.units[a.id].position,{q:2,r:-2});
  assert.deepEqual([out[a.id].moved,out[a.id].damage],[1,0]);
  assert.deepEqual([out[b.id].moved,out[b.id].damage,out[b.id].to],[0,2,{q:1,r:0}]);
  assert.equal(out[c.id],undefined);
  assert.equal(next.units[c.id].shield,1);
  // A knockout by the crush leaves the board through the engine's normal path.
  const fatal = structuredClone(s); fatal.units[b.id].health = 1;
  const down = run(fatal,mark(mine[0]),end,end), o = event(down,'ultimateStampede').outcomes.find(o => o.unitId===b.id);
  assert.deepEqual([o.ko,o.to,o.damage],[true,null,down.events.find(e => e.type==='damage'&&e.unitId===b.id).healthLost]);
  assert.ok(event(down,'ko'));
});

test('Metamorphosis respects the Shield cap and empowers only the first Attack on a unit', () => {
  const {s,place,mine,foes} = fixture('aliens');
  place(mine[0],0,0,{shield:2}); place(foes[2],1,0);
  const next = run(s,mark(mine[0]),end,end);
  assert.equal(next.units[mine[0].id].shield,3);
  assert.equal(event(next,'ultimateMetamorphosis').outcomes[0].shield,1);
  const plain = structuredClone(next); delete plain.ultimates.S.active;
  const size = x => event(run(x,jab(mine[0],foes[2])),'damage').amount;
  assert.equal(size(next)-size(plain),2);
  const hit = run(next,jab(mine[0],foes[2]));
  assert.deepEqual([event(hit,'ultimateUse').action,event(hit,'ultimateUse').amount,hit.ultimates.S.active.jab],['jab',2,1]);
});

test('defeat, redeployment and Freeze cancel the crew ultimates with a reason', () => {
  for (const kind of ['robots','squirrels','aliens']) {
    const {s,place,mine,foes} = fixture(kind,'frost');
    place(mine[0],0,0); place(foes[0],1,0);
    const waiting = run(s,mark(mine[0]),end);
    const after = change => { const x = structuredClone(waiting); change(x.units[mine[0].id],x); return event(E.apply(x,end),'ultimateCountered'); };
    assert.equal(after(u => { u.position = null; u.health = 0; }).reason,'defeated');
    assert.equal(after(u => { u.deployments = 2; }).reason,'redeployed');
    assert.equal(after((u,x) => { u.frozen = {untilOwnerTurn:x.players.S.turnsStarted+1}; }).reason,'frozen');
    // Lost mark, no threatened hexes shown.
    const gone = structuredClone(waiting); Object.assign(gone.units[mine[0].id],{position:null,health:0});
    assert.deepEqual([E.ultimateWarning(gone,'S').lost,E.ultimateWarning(gone,'S').hexes],[true,[]]);
  }
});

test('both sides can wait at once, and a finished match resolves nothing', () => {
  const s = match('robots','aliens'); earn(s,'S'); earn(s,'N');
  const [a] = crew(s,'S'), [b] = crew(s,'N'); put(s,a,0,0); put(s,b,2,-1);
  const both = run(s,mark(a),end,mark(b),end);
  assert.ok(event(both,'ultimateOverdrive') && both.ultimates.N.pending);
  assert.ok(event(run(both,end),'ultimateMetamorphosis'));
  const pending = run(s,mark(a),end);
  assert.throws(() => E.apply(run(pending,{type:'concede'}),end));
  E.general(pending,'N').position && Object.assign(E.general(pending,'S'),{health:1});
  pending.units[b.id].position = {q:E.general(pending,'S').position.q, r:E.general(pending,'S').position.r-1};
  const over = run(pending,jab(b,E.general(pending,'S')));
  assert.equal(over.phase,'ended');
  assert.ok(!over.events.some(e => ['ultimateOverdrive','ultimateCountered'].includes(e.type)));
  // A turn-limit finish inside End also leaves the announcement unresolved.
  const late = run(s,mark(a),end); late.completedPlayerTurns = 63;
  const cap = E.apply(late,end);
  assert.equal(cap.resultReason,'generalTurnCap');
  assert.ok(!cap.events.some(e => e.type==='ultimateOverdrive'));
});

test('bots announce, dodge a Blizzard, and never put an announcement ahead of a win', () => {
  const {s,place,mine,foes} = fixture('frost','robots');
  place(mine[0],0,2); place(foes[0],0,0); place(foes[1],1,0);
  const told = run(s,mark(foes[0]),end);
  told.players.N.energy = 6;
  let n = told; const bot = createBot();
  while (n.activeTeam==='N' && n.phase==='actions') n = run(n,bot(n));
  assert.ok(!E.frozen(n,n.units[foes[0].id]),'the planner should leave the freezing hex');
  s.players.S.energy = 0; s.players.S.cyclesUsed = 1;
  assert.equal(chooseAction(s).type,'ultimateSignal');
  assert.equal(edgeBotOrder(s).type,'ultimateSignal');
  const g = E.general(s,'N'); g.health = 1; s.players.S.energy = 2; put(s,mine[0],g.position.q,g.position.r+1);
  assert.equal(E.apply(s,createBot()(s)).winner,'S');
});

test('complete bot matches stay legal, use each ultimate at most once and replay exactly', () => {
  for (const [i,[south,north]] of [['robots','frost'],['squirrels','aliens'],['aliens','robots'],['frost','squirrels']].entries()) {
    const start = match(south,north,{firstTeam:i%2?'N':'S', mapId:content.maps[i].id, seed:5000+i}), order = edgeBotOrder;
    let s = start;
    const seen = {S:0,N:0}, dealt = {S:0,N:0};
    while (s.phase==='actions') {
      assert.ok(s.history.length<900);
      const cmd = order(s), before = s;
      if (cmd.type==='ultimateSignal') seen[s.activeTeam]++;
      s = run(s,cmd);
      for (const t of ['S','N']) {
        assert.ok(s.ultimates[t].charge>=before.ultimates[t].charge && s.ultimates[t].charge-before.ultimates[t].charge<=CAP);
        dealt[t] += s.events.filter(e => e.type==='damage'&&e.sourceTeam===t&&s.units[e.unitId]&&s.units[e.unitId].team!==t).reduce((n,e) => n+e.healthLost,0);
        assert.ok(s.ultimates[t].charge<=dealt[t]);
      }
    }
    assert.ok(seen.S<=1 && seen.N<=1);
    assert.deepEqual(s.history.reduce((x,o) => E.apply(x,o),start),s);
    assert.deepEqual(JSON.parse(JSON.stringify(s)),s);
  }
});

for (const team of ['S','N']) {
  const m = team==='S' ? 1 : -1;
  test(`${team}: a charge earned as the own general falls starts from the hex where it fell`, () => {
    const {s,other,place,foes} = fixture('robots','aliens',team), g = E.general(s,team);
    Object.assign(s.ultimates[team],{charge:0, earned:false});
    g.position = {q:-m,r:4*m}; g.health = 1;                          // away from its starting hex
    foes[0].characterId = 'thorn'; place(foes[0],-1,3);
    const own = x => x.events.find(e => e.type==='ultimateCharge' && e.team===team), next = run(s,jab(g,foes[0]));
    assert.equal(next.winner,other); assert.equal(E.general(next,team).position,null);
    assert.deepEqual(own(next).origin,{q:-m,r:4*m});
    // Alive, the origin is still simply where the general stands.
    const well = structuredClone(s); E.general(well,team).health = 5;
    assert.deepEqual(own(run(well,jab(g,foes[0]))).origin,{q:-m,r:4*m});
  });

  test(`${team}: the winning blow keeps its charge but does not call the ultimate ready`, () => {
    const {s,other,mine} = fixture('robots','aliens',team), h = E.general(s,other);
    Object.assign(s.ultimates[team],{charge:5, earned:false});
    put(s,mine[0],h.position.q,h.position.r+m); h.health = 1;
    const won = run(s,jab(mine[0],h));
    assert.equal(won.phase,'ended'); assert.equal(event(won,'ultimateCharged'),undefined);
    assert.deepEqual([event(won,'ultimateCharge').charge,won.ultimates[team].charge,won.ultimates[team].earned],[6,6,true]);
    const on = structuredClone(s); E.general(on,other).health = 5;
    assert.equal(event(run(on,jab(mine[0],h)),'ultimateCharged').team,team);
  });

  test(`${team}: a Stampede knockout reports the Shield it broke`, () => {
    const {s,place,mine,foes} = fixture('squirrels','robots',team), v = foes[1];
    place(mine[0],0,0); place(v,1,0,{health:1,shield:1});               // a rock behind it leaves no room
    const next = run(s,mark(mine[0]),end,end), o = event(next,'ultimateStampede').outcomes[0];
    const blow = next.events.find(e => e.type==='damage' && e.unitId===v.id);
    assert.deepEqual([o.ko,o.damage,o.absorbed],[true,1,1]);
    assert.deepEqual([o.damage,o.absorbed],[blow.healthLost,blow.absorbed]);
    const tough = structuredClone(s); tough.units[v.id].health = 3;
    const o2 = event(run(tough,mark(mine[0]),end,end),'ultimateStampede').outcomes[0];
    assert.deepEqual([o2.ko,o2.damage,o2.absorbed],[false,1,1]);
  });

  test(`${team}: the Blizzard preview names exactly the crew who resist if the rival passes`, () => {
    const {s,other,place,mine,foes} = fixture('frost','robots',team), [a,b,c] = foes;
    place(mine[0],-3,1); place(a,0,0); place(b,0,1); place(c,-1,0);
    const cold = u => { u.frozen = {untilOwnerTurn:s.players[other].turnsStarted+1}; };
    const warned = x => E.ultimateResisting(x,team,a.position).map(u => u.id).sort();
    const missed = x => (n => (event(n,'ultimateBlizzard')||event(n,'ultimateCountered')).outcomes.filter(o => o.resisted).map(o => o.unitId).sort())(run(x,mark(a),end,end));
    assert.deepEqual(warned(s),[]); assert.deepEqual(missed(s),[]);
    // Warm now is not a reason to warn: it wears off on the rival's own turn.
    const warm = structuredClone(s); warm.units[b.id].warm = {untilOwnerTurn:s.players[other].turnsStarted+1};
    assert.deepEqual([warned(warm),missed(warm)],[[],[]]);
    cold(a);
    assert.deepEqual(warned(s),[a.id]); assert.deepEqual(missed(s),[a.id]);
    // Still a legal and useful mark while others stand in the area.
    assert.ok(E.ultimateTargets(s).some(u => u.id===a.id));
    assert.ok(event(run(s,mark(a),end,end),'ultimateBlizzard'));
    cold(b); cold(c);
    assert.deepEqual(warned(s),[a.id,b.id,c.id].sort()); assert.deepEqual(missed(s),[a.id,b.id,c.id].sort());
    assert.equal(event(run(s,mark(a),end,end),'ultimateCountered').reason,'avoided');
    // Only Blizzard needs it.
    const other2 = fixture('squirrels','robots',team); other2.place(other2.foes[0],0,0,{frozen:{untilOwnerTurn:9}});
    assert.deepEqual(E.ultimateResisting(other2.s,team,{q:0,r:0}),[]);
  });
}

// All-mode ultimate checks
test('Stand Fast resists Stampede without taking collision damage',()=>{
const progression = {version:1,rulesId:'probe',kind:'solo',cap:15,teams:{S:{},N:{cmd_guard:{level:15,stats:{},hooks:{'formation.rootward':{}},evolutions:['cmd_guard.3.b']}}}};
  const s = E.createMatch({south:deck('squirrels'),north:deck('robots'),objective:'assault',deploymentMode:'paid',progression}), crew = t => E.units(s).filter(u => u.team===t && !u.isGeneral);
  Object.assign(s.ultimates.S,{charge:6,earned:true}); s.players.N.energy = 6;
  const [a] = crew('S'), [v,w] = crew('N'), put = (u,q,r) => Object.assign(u,{position:{q,r},health:E.unitMaxHealth(u),deployments:1});
  put(a,0,0); put(v,1,-1); put(w,2,-2); w.position = {q:1,r:-2};
  let n = E.apply(E.apply(s,{type:'ultimateSignal',targetId:a.id}),{type:'end'});
  // Give the rival its own printed Formation card.
  const card = Object.keys(n.cardInstances).find(id => n.cardInstances[id].owner==='N' && n.cardInstances[id].definitionId==='cmd_guard');
  assert.ok(card);
  if (!n.players.N.hand.includes(card)) { const h = n.players.N.hand, d = n.players.N.drawPile, i = d.indexOf(card); [h[0],d[i]] = [d[i],h[0]]; }
  const orders = E.legalActions(n).filter(o => o.type==='play' && o.cardId===card && o.formation?.kind==='rootward');

 const o = orders.find(o => o.formation.targetId===v.id);assert.ok(o)
 const braced=E.apply(n,o),resolved=E.apply(braced,end)
 E.invariants(resolved)
 assert.ok(event(resolved,'formationBraced'))
 assert.deepEqual(resolved.units[v.id].position,braced.units[v.id].position)
 assert.equal(resolved.units[v.id].health,braced.units[v.id].health)
 assert.ok(!resolved.events.some(e=>e.type==='damage'&&e.unitId===v.id))
})
