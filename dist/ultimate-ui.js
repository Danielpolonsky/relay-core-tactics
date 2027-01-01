/** Meter, explanation and target choice for the damage-charged ultimates. Uses the battle's existing
 * materials. All rules come from the engine, and board choreography belongs to ultimate-fx.js. */
import {updateUltimateFX, resetUltimateFX} from './ultimate-fx.js';
import {sign, cloth} from './ferry/print.js';

const icons = {robots:'energy', frost:'snowflake', squirrels:'move', aliens:'power'};
const say = {
  defeated:'the marked crew was defeated', redeployed:'the marked crew left the board', frozen:'the marked crew is Frozen', avoided:'nobody was caught'
};

export function createUltimateUI(app) {
  const {E, state, view, human, xy, esc, name, icon} = app;
  const $ = q => document.querySelector(q);
  const rules = t => E.ULTIMATES[state().players[t].faction];
  const possessive = t => state().mode==='local' ? (t==='S'?'South':'North') : t===view() ? 'Your' : 'Rival';
  const reduced = () => document.body.classList.contains('reduced-motion') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  let shown = null, aim = null;

  // ---- animation hook. The game never depends on it. ----
  const guard = run => { try { run(); } catch (err) { console.warn('Ultimate effect skipped',err); } };
  function effect(prev, next, events) {
    guard(() => updateUltimateFX({prev,next,events,xy,board:$('#board'),reduced:reduced(),crew:app.crew}));
  }
  function reset() { shown = null; guard(resetUltimateFX); }

  // ---- words ----
  function text(e) {
    if (!e.type?.startsWith('ultimate') || !e.kind) return null;
    const who = possessive(e.team), title = E.ULTIMATES[e.kind].name;
    if (e.type==='ultimateCharged') return `${who} ${title} is ready.`;
    if (e.type==='ultimateSignal') return `${who} ${title} announced: ${name(e.unitId)}. It lands after one full turn.`;
    if (e.type==='ultimateCountered') return `${who} ${title} failed: ${say[e.reason]}.`;
    if (['ultimateOverdrive','ultimateMetamorphosis'].includes(e.type)) return `${who} ${title} is active: ${name(e.unitId)}.`;
    if (['ultimateBlizzard','ultimateStampede'].includes(e.type)) {
      const hit = e.outcomes.filter(o => !o.resisted);
      const part = o => name(o.unitId)+(o.ko?' knocked out':o.frozen?' Frozen':o.chill?` +${o.chill} Chill`:o.damage||o.absorbed?` hit for ${o.damage+o.absorbed}`:' pushed');
      return `${who} ${title}: ${hit.map(part).join(', ')}.`;
    }
    return null;
  }
  const describe = a => {
    const u = state().units[a.targetId];
    return `Announce an ultimate on ${u ? name(u.id) : 'the marked hex'}`;
  };

  function status(t) {
    const s = state(), me = s.ultimates[t], mark = E.ultimateWarning(s,t);
    if (me.active?.turn===s.globalTurn && s.units[me.active.id]?.position) return {key:'active', tag:'Active', line:`Active now on ${name(me.active.id)}.`};
    if (mark) return {key:'coming', tag:'Next turn', line:mark.lost ? `Announced on ${name(mark.unitId)}, who has left the board. It will fail.` :
      `Announced on ${name(mark.unitId)}. It lands at the start of ${t===view()&&s.mode!=='local'?'your':'their'} next turn.`};
    if (me.signalled) return {key:'spent', tag:'Used', line:'Already used this match.'};
    if (me.earned) return {key:'ready', tag:'Ready', line:'Ready. Announce it on your own turn.'};
    return {key:'charging', tag:`${me.charge}/${me.need}`, line:`${me.charge} of ${me.need} damage dealt.`};
  }

  // ---- meters ----
  function meter(id) {
    let b = $('#'+id);
    if (!b) {
      b = document.createElement('button');
      b.type = 'button'; b.id = id; b.className = 'ult-meter';
      b.onclick = () => id==='ult-own' && !aim && canAnnounce() ? startAim() : explain();
      $('#app').append(b);
    }
    return b;
  }
  // Six studs round a lacquered disc, one for each point of charge, over the same
  // six-sided plate that counts energy.
  const stud = (i,on) => `<path class="ult-stud${on?' on':''}" transform="rotate(${i*60} 24 24)" d="M16.8 5.9A19.5 19.5 0 0 1 31.2 5.9L29.9 9.2A16 16 0 0 0 18.1 9.2Z"/>`;
  function plaque(tag) {
    const w = tag.length<4 ? 15 : Math.max(18,tag.length*3.35+5);
    return {w, art:`<path class="ult-plate" d="M${-w} 0L${-w+5} -7.5H${w-5}L${w} 0L${w-5} 7.5H${-w+5}Z" stroke-width="1.4"/><text y="4.1" text-anchor="middle">${tag}</text>`};
  }
  function paintMeter(id, t, own) {
    const b = meter(id), s = state(), kind = s.players[t].faction, me = s.ultimates[t], now = status(t);
    const lit = now.key==='charging' ? me.charge : now.key==='spent' ? 0 : me.need;
    const key = [kind,lit,now.key,now.tag].join();
    if (b.dataset.key!==key) {
      const p = plaque(now.tag), side = own ? 45.5-p.w : p.w+2.5;
      b.dataset.key = key; b.dataset.kind = kind;
      b.innerHTML = `<svg class="lit-shape" viewBox="0 0 48 48" aria-hidden="true"><circle class="ult-disc" cx="24" cy="24" r="23" stroke-width="1.6"/><circle class="ult-well" cx="24" cy="24" r="14.2" stroke-width="1"/>` +
        Array.from({length:me.need},(_,i)=>stud(i,i<lit)).join('') + `<g transform="translate(${side} 45)">${p.art}</g></svg><i aria-hidden="true">${icon(icons[kind],22)}</i>`;
    }
    b.dataset.state = now.key;
    b.dataset.side = own ? 'own' : 'rival';
    b.setAttribute('aria-label',`${possessive(t)} ${rules(t).name}. ${now.line} ${own && canAnnounce() ? 'Choose a target' : 'Open details'}`);
    b.hidden = false;
  }
  const canAnnounce = () => { const me = state().ultimates?.[view()]; return !!me?.earned && !me.signalled && human() && state().activeTeam===view() && E.ultimateTargets(state()).length>0; };

  // ---- plain board outlines. They show the area to leave, with or without an animation module. ----
  const hexagon = p => {
    const c = xy(p), rx = Math.abs(xy({q:1,r:0}).x-xy({q:0,r:0}).x)/2, ry = Math.abs(xy({q:0,r:1}).y-xy({q:0,r:0}).y)*2/3;
    return [[0,-1],[1,-.5],[1,.5],[0,1],[-1,.5],[-1,-.5]].map(([x,y]) => `${(c.x+x*rx*.95).toFixed(1)},${(c.y+y*ry*.95).toFixed(1)}`).join(' ');
  };
  function layer(id, before) {
    let g = document.getElementById(id);
    if (!g?.isConnected) {
      g = document.createElementNS('http://www.w3.org/2000/svg','g');
      g.id = id;
      const board = $('#board'), next = before && board.querySelector(before);
      if (next) next.parentNode.insertBefore(g,next); else board.append(g);
    }
    return g;
  }
  function paintMarks() {
    const g = layer('ult-marks','#tokens'), s = state();
    g.setAttribute('pointer-events','none');
    g.setAttribute('aria-hidden','true');
    g.innerHTML = s.ultimates ? [E.other(view()),view()].map(t => E.ultimateWarning(s,t)).filter(Boolean).map(w => w.hexes.map(p =>
      `<polygon class="ult-mark ${w.team===view()?'own':'rival'}${E.eq(p,w.position)?' centre':''}" points="${hexagon(p)}"/>`).join('')).join('') : '';
  }

  // ---- explanation ----
  function explain() {
    if (!state().ultimates) return;
    stopAim();
    const mine = view(), foe = E.other(mine), can = human() && state().activeTeam===mine && state().ultimates[mine].earned && !state().ultimates[mine].signalled;
    const card = t => {
      const r = rules(t), me = state().ultimates[t], now = status(t);
      return `<section class="ult-card" data-state="${now.key}"><h3>${esc(possessive(t))} ${esc(r.name)}</h3>
        <div class="ult-pips" role="img" aria-label="${me.charge} of ${me.need} damage">${Array.from({length:me.need},(_,i)=>`<i${i<me.charge?' class="on"':''}></i>`).join('')}</div>
        <p class="ult-now">${esc(now.line)}</p><p>${esc(r.rule)}</p><p><b>${t===mine?'They can answer':'Your answer'}</b><br>${esc(r.counter)}</p></section>`;
    };
    const targets = can ? E.ultimateTargets(state()) : [];
    app.modal(`<h2>Ultimates</h2><div class="ult-scroll" tabindex="0" role="region" aria-label="Ultimate rules">${card(mine)}${card(foe)}
      <section class="ult-card"><h3>How ultimates work</h3><p>Each general has one per match. Taking health from enemy crew or their general charges it, up to ${E.CHARGE_PER_TURN} per turn. Damage soaked by Shield does not count. Once announced, the other side gets a full turn to answer.</p></section></div>
      <div class="ult-more" hidden>Scroll for more ↓</div>
      <div class="modal-actions">${can ? `<button class="primary" id="ult-choose" ${targets.length?'':'disabled'}>${targets.length?'Choose target':'No crew to mark yet'}</button>` : ''}<button class="secondary" id="ult-close">Back to battle</button></div>`,'match-sheet standard-sheet ult-sheet');
    const scroll = $('.ult-sheet .ult-scroll'), hint = $('.ult-sheet .ult-more');
    const refresh = () => {
      const overflow = scroll.scrollHeight > scroll.clientHeight + 1;
      hint.hidden = !overflow;
      scroll.toggleAttribute('data-more',scroll.scrollTop + scroll.clientHeight < scroll.scrollHeight - 2);
      hint.textContent = scroll.scrollTop + scroll.clientHeight >= scroll.scrollHeight - 2 ? '↑ Scroll up for earlier rules' : 'Scroll for more ↓';
    };
    scroll.addEventListener('scroll',refresh,{passive:true});
    const observer = new ResizeObserver(() => {
      if (!scroll.isConnected) observer.disconnect();
      else refresh();
    });
    observer.observe(scroll);
    refresh();
    $('#ult-close').onclick = app.closeModal;
    if ($('#ult-choose')) $('#ult-choose').onclick = () => { app.closeModal(); startAim(); };
  }

  // ---- choosing a target on the board ----
  function startAim() {
    const targets = E.ultimateTargets(state());
    if (!human() || !targets.length) return;
    app.clearSelection();
    app.render();
    aim = {state:state(), targets, id:targets.length===1 ? targets[0].id : null};
    document.body.classList.add('ult-aiming');
    paintAim(true);
    app.onAim?.();
  }
  function stopAim() {
    if (!aim) return;
    aim = null;
    document.body.classList.remove('ult-aiming');
    $('#ult-aim')?.remove();
    document.getElementById('ult-targets')?.remove();
    app.onAim?.();
  }
  /** The consequence as it stands now, as HTML. The rival still has a turn, so never promise it. */
  function forecast(u) {
    const s = state(), t = s.activeTeam, kind = s.players[t].faction, area = E.ultimateHexes(s,t,u.position);
    const caught = E.alive(s,E.other(t)).filter(v => !v.isGeneral && area.some(p => E.eq(p,v.position)));
    const names = all => all.map(v => esc(name(v.id))).join(', '), list = names(caught), who = esc(name(u.id));
    if (kind==='frost') {
      const cold = E.ultimateResisting(s,t,u.position), rest = names(caught.filter(v => !cold.includes(v)));
      if (cold.includes(u)) return `<b class="ult-warn">${who} will resist.</b> Frozen crew are Warm when Blizzard lands. ${rest ? `It can still catch: ${rest}.` : 'Nobody else is in the area.'}`;
      return `Freezes this hex and chills the ring. In the area now: ${list}.${cold.length ? ` <b class="ult-warn">Frozen, will resist: ${names(cold)}.</b>` : ''}`;
    }
    if (kind==='squirrels') return caught.length ? `Beside ${who} now: ${list}.` : `Nobody is beside ${who} yet.`;
    if (kind==='robots') return `Next turn ${who} can Move twice and Attack twice for free.`;
    return `Next turn ${who} gains 2 Shield and +2 on its first Attack.`;
  }
  // The board's own health badge, so a card and its figure read alike.
  const badge = v => v.team===view() ?
    `<svg class="ult-hp lit-shape" viewBox="-18 -15 36 30" aria-hidden="true"><rect x="-16" y="-13.5" width="32" height="27" rx="13.5" fill="#133d49" stroke="#ffebba" stroke-width="1.6"/><text y="6" text-anchor="middle">${v.health}</text></svg>` :
    `<svg class="ult-hp lit-shape" viewBox="-18 -18 36 36" aria-hidden="true"><path d="M-4-14Q0-17 4-14L14-4Q17 0 14 4L4 14Q0 17-4 14L-14 4Q-17 0-14-4Z" fill="#983726" stroke="#ffe1a2" stroke-width="1.6"/><text y="6" text-anchor="middle">${v.health}</text></svg>`;
  function paintAim(focus=false) {
    const s = state(), t = s.activeTeam, r = rules(t), u = aim.id && s.units[aim.id], area = u ? E.ultimateHexes(s,t,u.position) : [];
    const resists = v => E.ultimateResisting(s,t,v.position).includes(v);
    let bar = $('#ult-aim');
    if (!bar) {
      bar = document.createElement('section');
      bar.id = 'ult-aim'; bar.setAttribute('aria-label','Announce '+r.name); bar.dataset.kind = s.players[t].faction;
      $('#app').append(bar);
    }
    const chosen = u && resists(u), kind = s.players[t].faction;
    bar.innerHTML = `${cloth()}<header><i class="ult-crest" aria-hidden="true">${icon(icons[kind],22)}</i><div><h2>${esc(r.name)}</h2><p aria-live="polite">${u ? forecast(u) : kind==='frost' ? 'Mark the hex under an enemy.' : 'Choose one of your crew.'}</p></div><button type="button" id="ult-rules" aria-label="Ultimate rules">?</button></header>
      <div class="ult-picks" role="group" aria-label="Targets">${aim.targets.map(v => `<button type="button" data-ult-pick="${v.id}" aria-pressed="${v.id===aim.id}" aria-label="${esc(name(v.id))}, ${v.health} health${resists(v)?', Frozen, resists':''}">${app.card(v)}${badge(v)}${resists(v)?'<em>Resists</em>':''}</button>`).join('')}</div>
      <div class="ult-actions"><button type="button" id="ult-cancel" aria-label="Cancel">${sign(130,38,'Cancel')}</button><button type="button" id="ult-announce" aria-label="${chosen?'Announce anyway':'Announce'}" ${u?'':'disabled'}>${sign(200,38,chosen?'Announce anyway':'Announce',true)}</button></div>`;
    const pick = id => { aim.id = id; paintAim(); app.onAim?.(); bar.querySelector(`[data-ult-pick="${id}"]`)?.focus({preventScroll:true}); };
    for (const b of bar.querySelectorAll('[data-ult-pick]')) b.onclick = () => pick(b.dataset.ultPick);
    $('#ult-rules').onclick = explain;
    $('#ult-cancel').onclick = () => { stopAim(); meter('ult-own').focus({preventScroll:true}); };
    $('#ult-announce').onclick = () => { const id = aim.id; stopAim(); app.commit({type:'ultimateSignal',targetId:id}); };
    const g = layer('ult-targets');
    g.innerHTML = '<rect class="ult-veil" x="-2000" y="-2000" width="5000" height="5000"/>' +
      area.map(p => `<polygon class="ult-mark own" pointer-events="none" points="${hexagon(p)}"/>`).join('') +
      aim.targets.map(v => `<polygon class="ult-target${v.id===aim.id?' picked':''}" data-ult-target="${v.id}" points="${hexagon(v.position)}"/>`).join('');
    g.onclick = e => { const id = e.target.dataset?.ultTarget; e.stopPropagation(); if (id) pick(id); };
    g.onpointerdown = e => e.stopPropagation();
    if (focus) (bar.querySelector('[data-ult-pick]') || bar).focus({preventScroll:true});
  }
  // A sheet opened over the board owns Escape. The choice waits underneath it.
  addEventListener('keydown', e => { if (aim && e.key==='Escape' && !$('#modal-root .overlay')) { e.stopPropagation(); $('#ult-cancel')?.click(); } }, true);

  /** After every render. A state nobody announced through played() is a resync, not a new order. */
  function sync() {
    const s = state();
    if (aim && (aim.state!==s || !human())) stopAim();
    document.body.classList.toggle('has-ultimates',!!s.ultimates);
    if (!s.ultimates) {
      for (const id of ['ult-own','ult-rival']) if ($('#'+id)) $('#'+id).hidden = true;
      if (document.getElementById('ult-marks')) paintMarks();
      if (shown) reset();
      return;
    }
    paintMeter('ult-own',view(),true);
    paintMeter('ult-rival',E.other(view()),false);
    paintMarks();
    if (shown!==s) { reset(); shown = s; effect(null,s,[]); }
  }
  /** One order has just been played or stepped forward in a replay. */
  function played(prev, next) {
    if (!next.ultimates) return;
    shown = next;
    effect(prev,next,next.events);
    const news = next.events.filter(e => ['ultimateCharged','ultimateSignal','ultimateOverdrive','ultimateBlizzard','ultimateStampede','ultimateMetamorphosis','ultimateCountered'].includes(e.type));
    const line = news.map(text).filter(Boolean).at(-1);
    if (line && next.phase==='actions') app.ultimateNotice(line);
  }
  return {sync, played, reset, text, describe, explain, stopAim, aimed:() => aim?.id};
}
