/** Rival use of ultimates. The stock planner stays in charge of every ordinary order. Because
 * apply() resolves announcements, its search already sees a Blizzard or Stampede coming. */
export function installBot(E, core) {
  const crewIn = (s,t) => E.alive(s,t).filter(u => !u.isGeneral);
  const reach = u => E.speed(u) + E.jabRange(u);

  // Shield, Chill and pushes are on the board after the turn ends. A repeated or empowered
  // attack is not, so give the live bonus a value while its crew member can still use it.
  function bonus(s, t) {
    const mark = s.ultimates[t].active, u = mark && s.units[mark.id];
    if (!u?.position || mark.turn!==s.globalTurn || mark.deployment!==u.deployments || E.frozen(s,u)) return 0;
    const enemies = E.alive(s,E.other(t)), extra = s.players[t].faction==='robots' ? E.speed(u) : 0;
    const inReach = enemies.some(v => E.dist(u.position,v.position) <= reach(u)+extra);
    return inReach ? 18 : 5;
  }
  function evaluate(s, team, style=null) {
    const value = core.evaluate(s,team,style);
    return !s.ultimates?.ultimate || s.phase==='ended' ? value : value + bonus(s,team) - bonus(s,E.other(team));
  }

  function rate(s, u) {
    const t = s.activeTeam, foe = E.other(t), kind = s.players[t].faction;
    const enemies = E.alive(s,foe), general = E.general(s,foe);
    if (kind==='frost') {
      // Caught crew are worth more when they are already cold or stand by our general.
      const own = E.general(s,t);
      return crewIn(s,foe).filter(v => E.dist(u.position,v.position)<=1).reduce((n,v) => {
        const lasting = v.warm?.untilOwnerTurn > s.players[foe].turnsStarted;
        return n + (lasting || E.frozen(s,v) ? 0 : 10 + (v.chill||0)*4 + (E.dist(v.position,own.position)<=2 ? 5 : 0) + E.jabPower(v));
      },0);
    }
    // The rival acts first. Prefer crew likely to survive it.
    const threat = enemies.filter(v => !E.frozen(s,v) && E.dist(v.position,u.position) <= reach(v))
      .map(E.jabPower).sort((a,b) => b-a).slice(0,3).reduce((n,v) => n+v, 0);
    const safety = Math.min(4, u.health+u.shield-threat);
    if (E.frozen(s,u)) return -Infinity;
    if (kind==='squirrels') {
      const pressed = crewIn(s,foe).filter(v => E.dist(u.position,v.position)===1).length;
      return pressed ? pressed*11 + safety*2 : -Infinity;
    }
    const extra = kind==='robots' ? E.speed(u) : 0;
    const targets = enemies.filter(v => E.dist(u.position,v.position) <= reach(u)+extra);
    if (!targets.length) return -Infinity;
    return 8 + safety*3 + E.jabPower(u)*4 + Math.min(3,targets.length)*2 + (targets.includes(general) ? 7 : 0);
  }
  /** Announce after the ordinary orders, when this side's positions are final. Never delays a win. */
  function announcement(s) {
    const targets = E.ultimateTargets?.(s) || [];
    if (!targets.length) return null;
    const best = targets.map(u => ({u, value:rate(s,u)})).sort((a,b) => b.value-a.value || a.u.id.localeCompare(b.u.id,'en'))[0];
    const eager = ['frost','squirrels'].includes(s.players[s.activeTeam].faction) ? 11 : 12;
    return best.value >= eager ? {type:'ultimateSignal', targetId:best.u.id} : null;
  }
  const finish = (s, action) => action?.type==='end' ? announcement(s) || action : action;
  return {
    evaluate,
    finish,
    chooseAction: (s, options) => finish(s, core.chooseAction(s,options)),
    createBot(options) {
      const choose = core.createBot(options);
      return s => finish(s, choose(s));
    }
  };
}
