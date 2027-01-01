/** Once per general. Only newly created General Assault matches enroll. */
export const CHARGE_PER_TURN = 3;
export const ULTIMATES = {
  robots: {name:'Overdrive', need:6, uses:2,
    rule:'Mark one of your crew. On your next turn its Move and Attack give back their energy and each can be used twice.',
    counter:'Freeze or defeat the marked crew. Shield or move whoever it can reach.'},
  frost: {name:'Blizzard', need:6, chill:2, centre:3,
    rule:'Mark the hex under an enemy crew member. At the start of your next turn that hex Freezes and enemy crew beside it gain 2 Chill.',
    counter:'Walk out of the marked hexes. Crew thawed on this turn are still Warm and resist.'},
  squirrels: {name:'Stampede', need:6, push:1, crush:2,
    rule:'Mark one of your crew. At the start of your next turn it pushes every adjacent enemy crew member back one hex. Anyone with no room takes 2 damage.',
    counter:'Step away from the marked crew, or Freeze or defeat it.'},
  aliens: {name:'Metamorphosis', need:6, shield:2, power:2,
    rule:'Mark one of your crew. On your next turn it gains 2 Shield and its first Attack on a unit deals 2 extra damage.',
    counter:'Freeze or defeat the marked crew, or stay out of its reach.'}
};
export const RULES_VERSION = 'charge-1';
const EVENTS = {robots:'ultimateOverdrive', frost:'ultimateBlizzard', squirrels:'ultimateStampede', aliens:'ultimateMetamorphosis'};
const check = (ok,why) => { if (!ok) throw new Error(why); };
const at = p => ({q:p.q, r:p.r});

export function install(E) {
  const seat = faction => ({charge:0, need:ULTIMATES[faction].need, earned:false, signalled:false, turn:0, turnCharge:0});
  const kindOf = (s,t) => s.players[t].faction;
  const on = s => !!s?.ultimates?.ultimate;
  const crewIn = (s,t) => E.alive(s,t).filter(u => !u.isGeneral);
  const near = (s,p) => E.cells(s).filter(c => E.dist(c,p) <= 1);
  const spec = (s,t) => ULTIMATES[kindOf(s,t)];

  function createMatch(options={}) {
    const s = E.createMatch(options);
    if (options.ultimates===false || !E.isAssault(s) || s.deploymentMode!=='paid' || !['solo','local','online'].includes(s.mode)) return s;
    if (!['S','N'].every(t => ULTIMATES[s.players[t].faction] && E.general(s,t))) return s;
    s.ultimates = {ultimate:true, version:RULES_VERSION, S:seat(kindOf(s,'S')), N:seat(kindOf(s,'N'))};
    return s;
  }

  /** Friendly crew, or for Blizzard the enemy crew whose hexes can be the centre. */
  function ultimateTargets(s) {
    const t = s.activeTeam, me = s.ultimates?.[t];
    if (!on(s) || s.phase!=='actions' || !me.earned || me.signalled) return [];
    return crewIn(s, kindOf(s,t)==='frost' ? E.other(t) : t);
  }
  /** Hexes shown to both players, computed once so the UI, the bot and the rules cannot disagree. */
  function ultimateHexes(s, t, position) {
    const kind = kindOf(s,t);
    if (kind==='frost') return near(s,position);
    if (kind==='squirrels') return near(s,position).filter(p => !E.eq(p,position));
    return [at(position)];
  }
  /** Enemy crew in a Blizzard marked now who would resist it if nothing else changes. Frozen crew thaw at the
   * end of the rival's turn and are Warm when it lands. Crew who are Warm now have lost that by then. */
  function ultimateResisting(s, t, position) {
    if (!on(s) || kindOf(s,t)!=='frost') return [];
    return crewIn(s,E.other(t)).filter(v => E.dist(v.position,position)<=1 && E.frozen(s,v));
  }
  /** What a side has announced. Crew marks follow the crew, a Blizzard does not. */
  function ultimateWarning(s, t) {
    const mark = on(s) && s.phase==='actions' && s.ultimates[t].pending;
    if (!mark) return null;
    const kind = kindOf(s,t), u = s.units[mark.id];
    const lost = kind!=='frost' && (!u.position || u.deployments!==mark.deployment);
    const position = kind==='frost' || lost ? mark.position : u.position;
    return {team:t, kind, unitId:mark.id, position:at(position), hexes:lost?[]:ultimateHexes(s,t,position), lost,
      frozen:kind!=='frost' && !lost && E.frozen(s,u)};
  }
  const shared = (s,t) => {
    const g = E.general(s,t);
    return {team:t, kind:kindOf(s,t), generalId:g.id};
  };
  /** The general's hex. One that fell during this order is off the board, so use the hex where it was struck. */
  const home = (s,t) => {
    const g = E.general(s,t);
    return at(g.position || s.events.findLast(e => e.type==='damage' && e.unitId===g.id)?.position || g.originalSlot);
  };

  function announce(state, cmd, {record=true}={}) {
    check(typeof cmd.targetId==='string' && Object.keys(cmd).every(k=>k==='type'||k==='targetId'), 'Choose one ultimate target');
    const s = structuredClone(state), t = s.activeTeam, me = s.ultimates?.[t];
    const u = ultimateTargets(s).find(u => u.id===cmd.targetId);
    check(u, 'No eligible crew for this ultimate');
    me.signalled = true;
    me.pending = {id:u.id, position:at(u.position), deployment:u.deployments, turn:s.globalTurn};
    s.events = [{type:'ultimateSignal', ...shared(s,t), origin:home(s,t), hexes:ultimateHexes(s,t,u.position),
      unitId:u.id, position:at(u.position)}];
    s.nextCommandSequence++;
    if (record) s.history.push(structuredClone(cmd));
    return s;
  }

  const snapshot = (s,u) => ({position:u.position&&at(u.position), health:u.health, shield:u.shield, chill:u.chill||0, frozen:E.frozen(s,u), events:s.events.length});
  function outcome(s, u, was, path=0) {
    const now = snapshot(s,u), ko = !u.position;
    // The engine clears Shield on a knockout, so ask the blows what they broke.
    const broken = () => s.events.slice(was.events).filter(e => e.type==='damage' && e.unitId===u.id).reduce((n,e) => n+e.absorbed,0);
    const o = {unitId:u.id, from:was.position, to:now.position, moved:path || (now.position ? E.dist(was.position,now.position) : 0),
      damage:Math.max(0,was.health-now.health), absorbed:ko?broken():Math.max(0,was.shield-now.shield),
      chill:Math.max(0,now.chill-was.chill), frozen:!was.frozen&&now.frozen, shield:Math.max(0,now.shield-was.shield), ko};
    o.resisted = !ko && !o.moved && !o.damage && !o.absorbed && !o.chill && !o.frozen && !o.shield;
    return o;
  }

  function resolve(s) {
    const t = s.activeTeam, me = s.ultimates[t], mark = me.pending;
    if (!mark) return;
    delete me.pending;
    const kind = kindOf(s,t), rule = spec(s,t), u = s.units[mark.id];
    const emit = (type,origin,outcomes,more={}) => s.events.push({type, ...shared(s,t), origin:at(origin),
      hexes:ultimateHexes(s,t,origin), unitId:mark.id, outcomes, ...more});
    const settle = (origin,outcomes) => outcomes.some(o => !o.resisted) ?
      emit(EVENTS[kind],origin,outcomes) : emit('ultimateCountered',origin,outcomes,{reason:'avoided'});
    if (kind==='frost') {
      const victims = crewIn(s,E.other(t)).filter(v => E.dist(v.position,mark.position)<=1);
      settle(mark.position, victims.map(v => {
        const was = snapshot(s,v);
        E.chillUnit(s, v, E.eq(v.position,mark.position) ? rule.centre : rule.chill);
        return outcome(s,v,was);
      }));
      return;
    }
    const lost = !u.position ? 'defeated' : u.deployments!==mark.deployment ? 'redeployed' : E.frozen(s,u) ? 'frozen' : null;
    if (lost) { emit('ultimateCountered', lost==='frozen'?u.position:mark.position, [], {reason:lost}); return; }
    const origin = at(u.position);
    if (kind==='squirrels') {
      const outcomes = [];
      for (const v of crewIn(s,E.other(t)).filter(v => E.dist(origin,v.position)===1)) {
        if (!v.position || !u.position) continue;
        const was = snapshot(s,v);
        // A guard can resist a push into an open hex. Only a real obstruction causes damage.
        const open = E.free(s,{q:2*v.position.q-origin.q,r:2*v.position.r-origin.r});
        const moved = E.force(s,u,v,rule.push,false);
        // Nowhere to go: the leader's charge lands instead. Ordinary shields and armour still apply.
        // Marked as a reply so Counterfire cannot answer a blow the owner did not order.
        if (!moved && !open && rule.crush) E.hit(s,u,v,rule.crush,false,{retaliation:true});
        outcomes.push(outcome(s,v,was,Math.max(0,moved)));
      }
      settle(origin,outcomes);
      return;
    }
    const was = snapshot(s,u);
    me.active = {turn:s.globalTurn, id:u.id, deployment:u.deployments};
    if (kind==='aliens') E.shield(s,u,rule.shield,false);
    emit(EVENTS[kind], origin, [{...outcome(s,u,was), resisted:false}]);
  }

  function active(s, u) {
    const mark = u && on(s) && s.phase==='actions' && s.ultimates[s.activeTeam].active;
    return mark && mark.turn===s.globalTurn && mark.id===u.id && mark.deployment===u.deployments ? mark : null;
  }

  // Engine `amount` includes overkill, so count the HP the adapter saw leave each unit.
  // Buildings, friendly fire, self damage and shields never charge.
  function collect(s, turn) {
    for (const t of ['S','N']) {
      const me = s.ultimates[t];
      if (me.earned) continue;
      const hits = s.events.filter(e => e.type==='damage' && (s.turnRulesVersion!==2||e.turn===turn) && e.sourceTeam===t && e.healthLost>0 &&
        s.units[e.unitId] && s.units[e.unitId].team!==t)
        .map(e => ({unitId:e.unitId, sourceId:e.sourceId, amount:e.healthLost, position:at(e.position)}));
      if (!hits.length) continue;
      if (me.turn!==turn) { me.turn = turn; me.turnCharge = 0; }
      const amount = Math.min(me.need-me.charge, CHARGE_PER_TURN-me.turnCharge, hits.reduce((n,h) => n+h.amount,0));
      if (amount<=0) continue;
      me.charge += amount;
      me.turnCharge += amount;
      const hexes = hits.map(h => h.position).filter((p,i,all) => all.findIndex(x => E.eq(x,p))===i);
      const base = {...shared(s,t), origin:home(s,t), charge:me.charge, need:me.need};
      s.events.push({type:'ultimateCharge', ...base, hexes, amount, hits});
      if (me.charge===me.need) {
        me.earned = true;
        // The charge still counts, but nothing is ready once the match is over.
        if (s.phase!=='ended') s.events.push({type:'ultimateCharged', ...base, hexes:[home(s,t)]});
      }
    }
  }

  function apply(state, cmd, options) {
    if (cmd?.type==='ultimateSignal') return announce(state,cmd,options);
    if (!on(state)) return E.apply(state,cmd,options);
    const t = state.activeTeam, kind = kindOf(state,t), rule = spec(state,t);
    const a = state.units[cmd.actorId], mark = cmd.type==='basic' ? active(state,a) : null;
    const burst = !!mark && kind==='aliens' && !mark.jab && cmd.action==='jab' && state.units[cmd.targetId]?.team===E.other(t);
    // Consumable attack power goes in before defences, so shields, armour and retaliation resolve in one blow.
    const draft = burst ? {...state, units:{...state.units, [a.id]:{...a, power:(a.power||0)+rule.power}}} : state;
    const s = E.apply(draft,cmd,options), me = s.ultimates[t];
    const used = (action,amount) => {
      me.active[action] = (me.active[action]||0)+1;
      const target = state.units[cmd.targetId] || state.buildings?.[cmd.targetId];
      s.events.push({type:'ultimateUse', ...shared(s,t), origin:at(s.units[a.id].position||a.position),
        hexes:target?.position?[at(target.position)]:[], unitId:a.id, action, targetId:cmd.targetId||null, amount});
    };
    if (burst) used('jab',rule.power);
    if (mark && kind==='robots' && ['step','jab'].includes(cmd.action) && (mark[cmd.action]||0)<rule.uses &&
        (s.phase==='actions'||s.turnRulesVersion===2)) {
      const p = s.players[t], refund = state.players[t].energy-p.energy, u = s.units[a.id];
      p.energy += refund;
      // The engine allows one refresh per action each turn. A card or command may already have spent it.
      if (s.phase==='actions' && !mark[cmd.action] && E.canReadyBasic(s,u,cmd.action)) E.readyBasic(s,u,cmd.action);
      used(cmd.action,refund);
    }
    if (s.phase==='actions' && s.globalTurn!==state.globalTurn) resolve(s);
    // End can include both outgoing turn effects and incoming forecasts. Cap each turn separately.
    collect(s,state.globalTurn);
    if (s.turnRulesVersion===2 && s.globalTurn!==state.globalTurn) collect(s,s.globalTurn);
    return s;
  }

  function invariants(s) {
    const valid=E.invariants(s);
    if (!on(s)) return valid;
    check(s.ultimates.version===RULES_VERSION, 'This match uses other ultimate rules');
    for (const t of ['S','N']) {
      const me = s.ultimates[t];
      check(Number.isInteger(me.charge) && me.charge>=0 && me.charge<=me.need && me.need>0 &&
        me.turnCharge>=0 && me.turnCharge<=CHARGE_PER_TURN, 'Invalid ultimate charge');
      check(me.earned===(me.charge===me.need) && (!me.signalled||me.earned), 'Invalid ultimate state');
      check(!(me.pending&&me.active) && (!(me.pending||me.active)||me.signalled), 'Invalid ultimate announcement');
    }
    return valid;
  }
  return {createMatch, apply, invariants, ultimateTargets, ultimateHexes, ultimateResisting, ultimateWarning, activeUltimate:active};
}
