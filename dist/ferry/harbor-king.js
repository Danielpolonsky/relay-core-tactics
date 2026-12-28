// Relay: Harbor King. The app owns the clock. No per-device pixel sampling.

// src/encounters.js
var encounters = { firefly: 8, gust: 6, bird: 9.5 };
var { sin, cos, PI, abs, min, max, atan2, hypot, floor } = Math;
var tau = PI * 2;
var clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
var lerp = (a, b, k) => a + (b - a) * k;
var ease = (x) => {
  x = clamp(x);
  return x * x * x * (x * (x * 6 - 15) + 10);
};
var bump = (u, rise, hold, fall2) => ease(u / rise) * (1 - ease((u - rise - hold) / fall2));
var hop = (v, at, d) => {
  const s = (v - at) / d;
  return s > 0 && s < 1 ? sin(PI * s) : 0;
};
var hash = (k) => {
  const s = sin(k * 127.1 + 31.7) * 43758.5453;
  return s - floor(s);
};
var noise = (x) => {
  const i = floor(x), f = x - i;
  return lerp(hash(i), hash(i + 1), f * f * (3 - 2 * f)) - 0.5;
};
var cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
var along = (p, t) => {
  const n = p.length - 1, x = clamp(t) * n, i = min(n - 1, floor(x)), f = x - i, P = (j) => p[j] ?? (j < 0 ? [2 * p[0][0] - p[1][0], 2 * p[0][1] - p[1][1]] : [2 * p[n][0] - p[n - 1][0], 2 * p[n][1] - p[n - 1][1]]);
  return [0, 1].map((k) => cr(P(i - 1)[k], P(i)[k], P(i + 1)[k], P(i + 2)[k], f));
};
var pt = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
var C = { ink: "#17323c", deep: "#0f232c", teal: "#3d7268", sea: "#578f80", pine: "#28534f", cream: "#ecd5ae", sand: "#c9ac7c", dusk: "#8d9a89", gold: "#c98232", lit: "#f0b459", umber: "#7d4a22", glow: "#ffe2ad", eye: "#a4eadb" };
var css = (h, a = 1) => `rgba(${parseInt(h.slice(1, 3), 16)},${parseInt(h.slice(3, 5), 16)},${parseInt(h.slice(5, 7), 16)},${clamp(a)})`;
var ID = [1, 0, 0, 1, 0, 0];
var PERCH = [152, -379];
var EDGE = 396;
var edge = (x) => ease((EDGE + 4 - abs(x)) / 46);
var live = (play, t) => {
  if (!(t > 0) || typeof play?.at !== "function") return null;
  const e = play.at(t);
  if (!e || !(encounters[e.name] > 0) || !(t > e.start) || !(t < e.end)) return null;
  const len = (e.originalEnd ?? e.end) - e.start;
  return { name: e.name, len, u: t - e.start, v: (t - e.start) / len };
};
var FF = { land: 0.6, lift: 0.83 };
var sitting = (v) => ease((v - FF.land + 0.01) / 0.05) * (1 - ease((v - FF.lift + 0.01) / 0.05));
function fireflyAt(v) {
  v = clamp(v);
  let x = 0, y = 0, behind = false, a = ease(v / 0.07);
  if (v < FF.land) {
    const s = v / FF.land, k = lerp(s ** 1.6, 1 - (1 - s) ** 1.7, s), ang = PI + tau * 1.25 * k, q = (1 - k) ** 0.75;
    x = cos(ang) * (140 * q + 90 * (1 - ease(s / 0.28))) + 6 * sin(s * 23) * (1 - s);
    y = 75 * (1 - ease((s - 0.6) / 0.4)) + 150 * (1 - ease(s / 0.3)) + sin(ang) * 100 * q + 5 * sin(s * 31 + 1) * (1 - s) - 14 * bump(s - 0.82, 0.1, 0, 0.08);
  } else if (v > FF.lift) {
    const s = (v - FF.lift) / (1 - FF.lift);
    x = 225 * s ** 1.5 + 18 * sin(s * 8) * s;
    y = -92 * ease(s) + 10 * sin(s * 11) * s;
    a = 1 - ease((s - 0.5) / 0.42);
  }
  return { x, y, behind, a };
}
var LEAVES = Array.from({ length: 13 }, (_, i) => ({ v0: 0.06 + 0.4 * (i * 8 % 13 + 0.6 * hash(i * 3.1 + 1)) / 13, d: 0.3 + 0.15 * hash(i * 5.3 + 2), y: lerp(-560, -64, (i * 5 % 13 + 0.5 * hash(i * 7.7 + 3)) / 13), w: hash(i * 11.9 + 4), ph: hash(i * 2.3 + 5) * tau, size: 14 + 9 * hash(i * 4.1 + 6), col: i % 5, behind: i % 3 === 1, dir: i % 2 ? 1 : -1 }));
var stragglerAt = (v) => {
  const s = clamp((v - 0.5) / 0.43);
  return { s, x: 412 - 830 * s + 34 * sin(s * tau * 2), y: -398 + 50 * sin(s * tau * 1.5 + 0.8) + 26 * s };
};
var BT = { A: 0.25, B: 0.292, D: 0.735, E: 0.9 };
function birdAt(v, lx, ly) {
  v = clamp(v);
  const px = lx + 1, py = ly - 31, { A, B, D: D2, E } = BT;
  let x = px, y = py, fly = 0, face = 1, squash = 0, flare = 0, gone = false;
  if (v < A) {
    const s = 1 - (1 - v / A) ** 1.5;
    [x, y] = along([[-405, -572], [-235, -500], [-60, -566], [84, -492], [px - 8, py - 34]], s);
    y += 11 * sin(s * PI * 3.2) * (1 - s);
    fly = 1;
  } else if (v < B) {
    const r = (v - A) / (B - A), s = ease(r);
    x = lerp(px - 8, px, s);
    y = lerp(py - 34, py, s);
    fly = 1 - ease((r - 0.45) / 0.55);
    flare = sin(PI * r);
  } else if (v < D2) {
    y = py - 9 * hop(v, 0.385, 0.035) - 7 * hop(v, 0.585, 0.03) - 8 * hop(v, 0.625, 0.03);
    face = 1 - 2 * ease((v - 0.385) / 0.035);
    squash = 0.26 * bump(v - B, 6e-3, 0, 0.03) + 0.16 * bump(v - 0.42, 5e-3, 0, 0.02) + 0.14 * bump(v - 0.615, 4e-3, 0, 0.012) + 0.16 * bump(v - 0.655, 5e-3, 0, 0.02) + 0.3 * ease((v - 0.69) / 0.035);
  } else if (v < E) {
    const s = (v - D2) / (E - D2);
    [x, y] = along([[px, py], [px - 64, py - 74], [20, -356], [-178, -462], [-440, -548]], s * (0.55 + 0.45 * s));
    fly = ease(s / 0.07);
    face = -1;
    squash = 0.3 * (1 - ease(s / 0.05)) - 0.16 * bump(s - 0.03, 0.05, 0, 0.12);
  } else {
    x = -440;
    y = -548;
    fly = 1;
    face = -1;
    gone = true;
  }
  return { x, y, fly, face, squash, flare, gone };
}
var chirp = (v) => max(bump(v - 0.45, 8e-3, 0.012, 0.012), bump(v - 0.5, 8e-3, 0.012, 0.012), 0.8 * bump(v - 0.672, 6e-3, 8e-3, 0.01));
var perched = (v) => ease((v - BT.B) / 0.02) * (1 - ease((v - 0.69) / 0.03));
function reaction(play, t) {
  const o = { lean: 0, shift: 0, head: 0, look: 0, wind: 0, up: 0 }, e = live(play, t);
  if (!e) return o;
  const { v, u } = e;
  if (e.name === "firefly") {
    const f = fireflyAt(max(0, v - 0.018)), env2 = ease(v / 0.1) * (1 - ease((v - 0.88) / 0.12)), sit = sitting(v);
    o.look = env2 * clamp(f.x / 120, -1, 1) * 0.85;
    o.head = -0.05 * o.look + sit * 0.026 * sin((v - FF.land) / (FF.lift - FF.land) * tau);
    o.lean = -0.014 * sit;
    o.up = env2 * (0.35 + 0.65 * sit);
  } else if (e.name === "gust") {
    const g = ease((v - 0.1) / 0.13) * (1 - ease((v - 0.48) / 0.3)), pre = 0.2 * bump(v - 0.02, 0.03, 0.01, 0.05), back = 0.15 * bump(v - 0.8, 0.06, 0.01, 0.13);
    const blown = bump(v - 0.1, 0.05, 0.01, 0.09), into = ease((v - 0.17) / 0.13) * (1 - ease((v - 0.55) / 0.17)), tip = bump(v - 0.6, 0.06, 0.01, 0.12), settle = bump(v - 0.78, 0.06, 0, 0.14);
    const follow = ease((v - 0.56) / 0.08) * (1 - ease((v - 0.87) / 0.1)), track = follow * clamp(stragglerAt(v - 0.012).x / 170, -1, 1);
    o.wind = -(g * (1 + 0.16 * sin(u * 11) + 0.09 * sin(u * 17.3 + 1)) + pre) + back;
    o.lean = -0.028 * blown + 0.078 * into + 0.03 * tip - 0.012 * settle;
    o.shift = -4 * blown + 7 * into + 3 * tip;
    o.look = 0.5 * bump(v - 0.1, 0.09, 0.3, 0.14) + 0.85 * track;
    o.head = 0.065 * into + 6e-3 * sin(u * 12) * g - 0.035 * track;
  } else {
    const b = birdAt(max(0, v - 0.012), PERCH[0], PERCH[1]), env2 = ease(v / 0.07) * (1 - ease((v - 0.9) / 0.1));
    const curious = ease((v - 0.3) / 0.3) * (1 - ease((v - BT.D + 0.012) / 0.05)), recoil = bump(v - BT.D, 0.042, 0.016, 0.11), reply = bump(v - 0.53, 0.02, 6e-3, 0.04);
    o.look = env2 * clamp(b.x / 165, -1, 1) * 0.95;
    o.head = -0.05 * o.look + 0.034 * reply;
    o.lean = 0.04 * curious - 0.046 * recoil;
    o.shift = 5 * curious - 3 * recoil;
    o.wind = -0.24 * bump(v - 0.76, 0.03, 0, 0.12);
    o.up = env2 * clamp((-b.y - 430) / 130) * 0.7;
  }
  const W3 = ease(v / 0.03) * (1 - ease((v - 0.97) / 0.03));
  o.lean *= W3;
  o.shift *= W3;
  o.head *= W3;
  o.look = clamp(o.look, -1, 1) * W3;
  o.wind *= W3;
  o.up = clamp(o.up) * W3;
  return o;
}
var lay = (p, style, k = 0.75) => {
  const c = p.c;
  c.fillStyle = style;
  c.fill();
  if (k > 0 && p.grain) {
    const a = c.globalAlpha;
    p.grain(0, 0, k * a);
    c.globalAlpha = a;
  }
};
var blob = (c, pts, seed = 0, r = 0.6) => {
  const n = pts.length, q = pts.map(([x, y], i) => [x + noise(i * 1.7 + seed) * 2 * r, y + noise(i * 1.7 + seed + 50) * 2 * r]), m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], s = m(q[n - 1], q[0]);
  c.beginPath();
  c.moveTo(s[0], s[1]);
  for (let i = 0; i < n; i++) {
    const e = m(q[i], q[(i + 1) % n]);
    c.quadraticCurveTo(q[i][0], q[i][1], e[0], e[1]);
  }
  c.closePath();
};
var oval = (c, x, y, rx, ry, seed, n = 10) => blob(c, Array.from({ length: n }, (_, i) => {
  const a = i / n * tau;
  return [x + cos(a) * rx * 1.05, y + sin(a) * ry * 1.05];
}), seed);
var poly = (c, pts) => {
  c.beginPath();
  pts.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]));
  c.closePath();
};
var glow = (c, x, y, r, h, a, behind) => {
  if (a <= 4e-3) return;
  c.save();
  c.globalCompositeOperation = behind ? "destination-over" : "lighter";
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, css(h, a));
  g.addColorStop(0.4, css(h, a * 0.4));
  g.addColorStop(1, css(h, 0));
  c.fillStyle = g;
  c.beginPath();
  c.arc(x, y, r, 0, tau);
  c.fill();
  c.restore();
};
var star = (c, x, y, r, rot, a) => {
  if (a <= 4e-3 || r <= 0.2) return;
  c.save();
  c.globalCompositeOperation = "lighter";
  c.translate(x, y);
  c.rotate(rot);
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const q = i / 8 * tau, d = i % 2 ? r * 0.17 : r;
    i ? c.lineTo(cos(q) * d, sin(q) * d) : c.moveTo(d, 0);
  }
  c.closePath();
  c.fillStyle = css("#fffbd8", a);
  c.fill();
  c.restore();
};
function fireflyDraw(p, e, head) {
  const c = p.c, { v, u } = e, [ax, ay] = pt(head, 0, -491), f = fireflyAt(v), sit = sitting(v);
  const k = min(1.4, lerp(0.6 + 0.4 * (0.5 + 0.5 * sin(u * 3.1)), 0.82 + 0.18 * sin(u * 4.4), sit) + 0.5 * bump(v - FF.land + 0.012, 0.012, 4e-3, 0.05)), x = ax + f.x, y = ay + f.y;
  for (let i = 6; i >= 1; i--) {
    const g2 = fireflyAt(v - i * 6e-3), far = min(1, hypot(g2.x - f.x, g2.y - f.y) / (9 * i));
    glow(c, ax + g2.x, ay + g2.y, 8.5 - i * 0.9, "#e9fb9a", g2.a * k * far * (0.4 - i * 0.055), g2.behind);
  }
  if (f.behind) {
    glow(c, x, y, 9, "#fffbd8", f.a * k, 1);
    glow(c, x, y, 21, "#f2ff9c", 0.8 * f.a * k, 1);
    glow(c, x, y, 46 * (0.8 + 0.3 * k), "#d9f07a", 0.6 * f.a * k, 1);
    return;
  }
  glow(c, x, y, 46 * (0.8 + 0.3 * k), "#d9f07a", 0.6 * f.a * k);
  glow(c, x, y, 21, "#f2ff9c", 0.8 * f.a * k);
  const g = fireflyAt(v + 4e-3), dir = g.x - f.x < 0 ? -1 : 1, beat2 = sin(u * 31);
  c.save();
  c.translate(x, y);
  c.scale(dir, 1);
  c.globalAlpha = f.a;
  for (const s of [-1, 1]) {
    c.save();
    c.translate(1.5, -2);
    c.rotate(s * (0.5 + 0.55 * beat2) * (1 - 0.75 * sit) - 0.35);
    c.beginPath();
    c.ellipse(-4.5, -1.5, 6, 2.4, 0.25, 0, tau);
    c.fillStyle = css(C.glow, 0.5);
    c.fill();
    c.restore();
  }
  c.beginPath();
  c.ellipse(3.2, -1.6, 3.6, 2.5, 0, 0, tau);
  c.fillStyle = C.deep;
  c.fill();
  c.restore();
  glow(c, x - 1.5 * dir, y, 9, "#fffbd8", f.a * k);
  if (sit > 0) {
    p.pool?.(ax, ay + 30, 74, 54, "#eef79a", 0.3 * sit * k);
    star(c, ax, ay - 2, 30 * bump(v - FF.land + 0.012, 0.014, 6e-3, 0.07), u * 0.9, 0.9);
    [[-40, 16], [36, 6], [-9, -31]].forEach(([dx, dy], i) => {
      const a = sit * max(0, sin(u * 2.3 + i * 2.1)) ** 3;
      star(c, ax + dx, ay + dy, 9 * a + 2, u * 0.6 + i, 0.8 * a);
    });
  }
}
var LEAF = [[C.gold, C.lit, C.umber], [C.umber, C.gold, C.deep], [C.lit, C.glow, C.gold], [C.sea, C.eye, C.pine], [C.sand, C.cream, C.umber]];
function leaf(p, x, y, L, rot, flip, col, a, behind) {
  const c = p.c, [base, hi, rib] = LEAF[col], W3 = L * 0.42, f = abs(flip) < 0.16 ? flip < 0 ? -0.16 : 0.16 : flip;
  if (a <= 4e-3) return;
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(1, f);
  c.globalAlpha = a;
  c.beginPath();
  c.moveTo(-L, 0);
  c.quadraticCurveTo(-L * 0.25, -W3 * 1.4, L, 0);
  c.quadraticCurveTo(-L * 0.25, W3 * 1.4, -L, 0);
  c.closePath();
  if (behind) {
    c.globalCompositeOperation = "destination-over";
    c.fillStyle = css(C.dusk, 0.8);
    c.fill();
    c.restore();
    return;
  }
  lay(p, f > 0 ? base : hi, 0.8);
  c.beginPath();
  c.moveTo(-L, 0);
  c.quadraticCurveTo(-L * 0.25, -W3 * 1.4, L, 0);
  c.closePath();
  c.fillStyle = css(f > 0 ? hi : C.cream, 0.5);
  c.fill();
  c.beginPath();
  c.moveTo(-L * 1.3, 0);
  c.lineTo(L * 0.78, 0);
  c.lineWidth = 1.5;
  c.lineCap = "round";
  c.strokeStyle = css(rib, 0.85);
  c.stroke();
  c.restore();
}
function gustDraw(p, e) {
  const c = p.c, { v, u } = e;
  for (let i = 0; i < 5; i++) {
    const s = (v - 0.07 - 0.085 * i) / 0.2;
    if (s <= 0 || s >= 1) continue;
    const a = sin(PI * s) ** 1.5 * 0.24, cx = lerp(262, -262, s), y0 = [-520, -330, -150, -430, -240][i], top = [], bot = [];
    for (let j = 0; j <= 12; j++) {
      const q = j / 12, x = cx + 125 * (2 * q - 1), y = y0 + 15 * sin(q * 4.2 + i * 1.9 + s * 3) - 10 * q, w = 4.4 * sin(PI * q);
      top.push([x, y - w]);
      bot.unshift([x, y + w]);
    }
    c.save();
    if (i % 2) c.globalCompositeOperation = "destination-over";
    poly(c, [...top, ...bot]);
    c.fillStyle = css(C.cream, a);
    c.fill();
    c.restore();
  }
  LEAVES.forEach((L) => {
    const s = (v - L.v0) / L.d;
    if (s <= 0 || s >= 1) return;
    const x = 420 - 840 * s * (1.25 - 0.25 * s), y = L.y + 38 * sin(s * tau * (0.8 + L.w) + L.ph) + 36 * s * s - 22 * s;
    leaf(p, x, y, L.size, L.ph + u * (2.5 + 3 * L.w) * L.dir, cos(u * (3.3 + 4 * L.w) + L.ph), L.col, edge(x), L.behind);
  });
  const st = stragglerAt(v);
  if (st.s > 0 && st.s < 1) leaf(p, st.x, st.y, 24, 0.5 + 2.4 * sin(st.s * tau * 1.5) + st.s * 5, cos(u * 2.6), 0, edge(st.x), false);
}
var BS = 1.25;
function wing(p, th, len, col, tip, seed) {
  const c = p.c;
  c.save();
  c.translate(2, -4);
  c.rotate(th);
  c.scale(len, 1);
  blob(c, [[5, -2], [-5, -6.5], [-17, -4], [-25, 1.5], [-14, 4.6], [0, 4.6], [5, 2]], seed);
  lay(p, col);
  blob(c, [[-12, -2.6], [-25, 1.5], [-14, 4.3], [-8, 1.2]], seed + 9, 0.3);
  lay(p, tip, 0.5);
  c.beginPath();
  c.moveTo(-3, -1);
  c.lineTo(-15, 0.8);
  c.moveTo(-2, 1.8);
  c.lineTo(-11, 3);
  c.lineWidth = 1;
  c.lineCap = "round";
  c.strokeStyle = css(tip, 0.7);
  c.stroke();
  c.restore();
}
function drawBird(p, o) {
  const c = p.c, { fly, flap, squash, open, tail } = o, fs = abs(o.face) < 0.16 ? o.face < 0 ? -0.16 : 0.16 : o.face, rot = o.tilt + lerp(-0.36, -0.04, fly);
  c.save();
  c.translate(o.x, o.y);
  c.scale(fs * BS, BS);
  c.scale(1 + squash * 0.45, 1 - squash);
  c.globalAlpha = o.a;
  if (fly < 0.95) {
    c.beginPath();
    for (const lx of [-3, 3.5]) {
      c.moveTo(lx, -6);
      c.lineTo(lx, -0.6);
      c.moveTo(lx - 2.2, 0);
      c.lineTo(lx + 3, 0);
    }
    c.lineWidth = 1.5;
    c.lineCap = "round";
    c.strokeStyle = css(C.umber, 1 - fly);
    c.stroke();
  }
  c.translate(0, -13 - 4 * fly);
  c.rotate(rot);
  const th = fly * (0.35 + 1.05 * flap) + o.flutter * 0.5 * (1 + 0.6 * flap), len = 1 + 0.4 * fly;
  if (fly > 0.05 || o.flutter > 0.05) wing(p, th * 0.9 + 0.12 * fly, len, C.pine, "#1f433f", 31);
  blob(c, [[-10, -3.5], [-22, -4 - tail * 9], [-33, -1.5 - tail * 13], [-32, 4.5 - tail * 12], [-20, 4 - tail * 6], [-9, 4]], 40);
  lay(p, C.pine);
  oval(c, 0, 0, 15.5, 11.2, 7);
  lay(p, C.cream);
  oval(c, 6, 3.2, 8, 5.6, 12, 8);
  c.fillStyle = css(C.lit, 0.78);
  c.fill();
  oval(c, -3, 7.2, 9.5, 2.8, 17, 8);
  c.fillStyle = css(C.sand, 0.8);
  c.fill();
  wing(p, th, len, C.teal, C.pine, 32);
  c.translate(11.5, -9.5);
  c.rotate(-rot * 0.7 + o.cock);
  oval(c, 0, 0, 8.4, 8.2, 21);
  lay(p, C.cream);
  blob(c, [[-8.3, -1], [-6, -6.6], [0, -8.7], [5.6, -6.6], [7.7, -2.5], [2, -3.7], [-3, -2.2]], 23, 0.3);
  lay(p, C.teal, 0.5);
  oval(c, 1.6, 2.8, 3, 2, 25, 8);
  c.fillStyle = css(C.gold, 0.55);
  c.fill();
  poly(c, [[7.2, -2.7], [15.6, -0.4 - open * 3.4], [7.6, 0.7]]);
  c.fillStyle = C.gold;
  c.fill();
  poly(c, [[7.4, 0.2], [14, 1 + open * 3.6], [7, 3.1]]);
  c.fillStyle = C.umber;
  c.fill();
  c.beginPath();
  c.arc(3, -2.2, 2.4, 0, tau);
  c.fillStyle = C.deep;
  c.fill();
  c.beginPath();
  c.arc(3.8, -3, 0.85, 0, tau);
  c.fillStyle = C.cream;
  c.fill();
  if (open > 0.05) {
    c.beginPath();
    for (const a of [-0.6, 0, 0.6]) {
      c.moveTo(19 + cos(a) * 2, sin(a) * 4);
      c.lineTo(19 + cos(a) * (5 + 5 * open), sin(a) * (8 + 6 * open));
    }
    c.lineWidth = 1.7;
    c.lineCap = "round";
    c.strokeStyle = css(C.glow, open);
    c.stroke();
  }
  c.restore();
}
function birdDraw(p, e, head, lan) {
  const c = p.c, { v, u } = e, lx = lan[0], ly = lan[1], b = birdAt(v, lx, ly), { D: D2 } = BT;
  {
    const s = (v - D2 - 0.012) / (0.985 - D2 - 0.012);
    if (s > 0 && s < 1) {
      const a2 = ease(s / 0.06) * (1 - ease((s - 0.8) / 0.2)), x = lx - 8 + 17 * sin(s * 9) - 12 * s, y = lerp(ly - 52, -16, s ** 0.9);
      c.save();
      c.translate(x, y);
      c.rotate(0.2 + 0.95 * sin(s * 9 + 1.3));
      c.globalAlpha = a2;
      c.beginPath();
      c.moveTo(-11, 0);
      c.quadraticCurveTo(-2, -5.4, 11, 0);
      c.quadraticCurveTo(-2, 4.4, -11, 0);
      c.closePath();
      lay(p, C.cream, 0.6);
      c.beginPath();
      c.moveTo(-13, 0);
      c.lineTo(9, 0);
      c.lineWidth = 1.1;
      c.strokeStyle = css(C.sand, 0.9);
      c.stroke();
      c.restore();
    }
  }
  if (b.gone) return;
  const n = birdAt(v + 3e-3, lx, ly), dx = n.x - b.x, dy = n.y - b.y, a = edge(b.x), pw = perched(v), ch = chirp(v);
  if (v > D2 && b.fly > 0.2) {
    const q = birdAt(v - 0.016, lx, ly), l = hypot(b.x - q.x, b.y - q.y) || 1, nx = -(b.y - q.y) / l * 6, ny = (b.x - q.x) / l * 6, my = -20;
    poly(c, [[b.x + nx, b.y + my + ny], [q.x, q.y + my], [b.x - nx, b.y + my - ny]]);
    c.fillStyle = css(C.cream, 0.3 * b.fly * a * min(1, l / 40));
    c.fill();
  }
  const hops = hop(v, 0.385, 0.035) + hop(v, 0.585, 0.03) + hop(v, 0.625, 0.03);
  drawBird(p, {
    x: b.x,
    y: b.y - 3 * ch * pw,
    a,
    face: b.fly > 0.5 && abs(dx) > 0.05 ? dx < 0 ? -1 : 1 : b.face,
    fly: b.fly,
    squash: b.squash,
    tilt: b.fly * clamp(atan2(dy, abs(dx) + 1e-3) * 0.6, -0.7, 0.7) - 0.5 * b.flare,
    flap: sin(u * (26 + 8 * b.flare)),
    flutter: 0.8 * hops,
    cock: pw * (0.3 * clamp(3 * sin(u * 2.4 + 0.6), -1, 1) * (1 - ch) - 0.22 * ch),
    open: ch * pw,
    tail: clamp(pw * max(0, sin(u * 3.7 + 1)) ** 6 + 0.6 * ch)
  });
}
function accents(p, play, t, head, lantern) {
  const e = live(play, t), c = p?.c;
  if (!e || !c) return;
  c.save();
  c.globalCompositeOperation = "source-over";
  c.globalAlpha = 1;
  try {
    (e.name === "firefly" ? fireflyDraw : e.name === "gust" ? gustDraw : birdDraw)(p, e, head || ID, lantern || PERCH);
  } finally {
    c.restore();
  }
}

// src/motion.js
var PI2 = Math.PI;
var tau2 = PI2 * 2;
var { sin: sin2, cos: cos2, hypot: hypot2, abs: abs2, min: min2, max: max2, sqrt, atan2: atan22, acos } = Math;
var clamp2 = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
var lerp2 = (a, b, k) => a + (b - a) * k;
var ease2 = (x) => {
  x = clamp2(x);
  return x * x * x * (x * (x * 6 - 15) + 10);
};
var wake = (t) => ease2(t / 3.2);
var hash2 = (k) => {
  const s = sin2(k * 127.1 + 31.7) * 43758.5453;
  return s - Math.floor(s);
};
var turn = (t, k, every) => {
  if (t <= 0) return 0;
  const n = Math.floor(t / every), v = (i) => i <= 0 ? 0 : hash2(i * 3.7 + k) * 2 - 1, u = t / every - n;
  return lerp2(v(n), v(n + 1), ease2((u - 0.45) / 0.55));
};
var blink = (t, k) => {
  let s = 0;
  for (const [every, at] of [[5.3, 2.1 + k], [8.9, 6.2 - k]]) {
    const u = ((t - at) % every + every) % every;
    if (t > at) s = max2(s, ease2(u / 0.13) * (1 - ease2((u - 0.17) / 0.24)));
  }
  return s;
};
var M = {
  id: [1, 0, 0, 1, 0, 0],
  mul: (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]],
  about: (x, y, r, dx = 0, dy = 0) => {
    const c = cos2(r), s = sin2(r);
    return [c, s, -s, c, x + dx - c * x + s * y, y + dy - s * x - c * y];
  },
  pt: (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]
};
function reach(a, b, l1, l2, side) {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = clamp2(hypot2(dx, dy), abs2(l1 - l2) + 0.01, l1 + l2 - 0.01), k = acos(clamp2((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), q = atan22(dy, dx) + side * k;
  return [a[0] + cos2(q) * l1, a[1] + sin2(q) * l1];
}
var cr2 = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
var along2 = (p, t) => {
  const n = p.length - 1, x = clamp2(t) * n, i = min2(n - 1, Math.floor(x)), f = x - i, P = (j) => p[j] ?? (j < 0 ? [2 * p[0][0] - p[1][0], 2 * p[0][1] - p[1][1]] : [2 * p[n][0] - p[n - 1][0], 2 * p[n][1] - p[n - 1][1]]);
  return [0, 1].map((k) => cr2(P(i - 1)[k], P(i)[k], P(i + 1)[k], P(i + 2)[k], f));
};
var sheet = (ribs) => (u, v) => along2(ribs.map((r) => along2(r, v)), u);

// src/touch.js
function controls(host, act2) {
  const targets = [
    ["crown", "Straighten his crown", 170, 108],
    ["face", "Make him laugh", 172, 126],
    ["lantern", "Light the lantern", 110, 130],
    ["cloak", "Open his cloak", 334, 235]
  ];
  const buttons = targets.map(([id, label, w, h]) => {
    const b = host.ownerDocument.createElement("button");
    b.type = "button";
    b.className = "lr-reaction";
    b.dataset.spot = id;
    b.setAttribute("aria-label", label);
    b.style.setProperty("--w", w / 852 * 100 + "%");
    b.style.setProperty("--h", h / 1846 * 100 + "%");
    b.onclick = (e) => {
      e.stopPropagation();
      act2(id);
    };
    host.append(b);
    return b;
  });
  const move = (b, x, y) => {
    const left = Math.round(x + 426), top = Math.round(y + 1090);
    if (left === b.px && top === b.py) return;
    b.px = left;
    b.py = top;
    b.style.setProperty("--x", left / 852 * 100 + "%");
    b.style.setProperty("--y", top / 1846 * 100 + "%");
  };
  move(buttons[3], -23, -148);
  return { update(head, light) {
    move(buttons[0], ...M.pt(head, 0, -446));
    move(buttons[1], ...M.pt(head, 0, -341));
    move(buttons[2], light[0], light[1] + 18);
  }, destroy() {
    for (const b of buttons) b.remove();
  } };
}

// src/sheet.js
var sheetScale = 2.5;
var cells = [[6, 6, 405, 160, -80, -60, 82, 4], [423, 6, 650, 315, -130, -312, 130, -186], [6, 333, 130, 135, -26, -238, 26, -184], [148, 333, 460, 320, -92, -412, 92, -284], [620, 333, 310, 290, -62, -402, 62, -286], [6, 665, 390, 305, -78, -494, 78, -372], [408, 665, 170, 1040, -34, -414, 34, 2], [590, 665, 100, 100, -20, -20, 20, 20], [702, 665, 100, 100, -20, -20, 20, 20]];

// src/artwork.js
function artwork(doc, refresh) {
  const sheet2 = doc.createElement("img");
  let ready = false, settle;
  // Resolves once the painted parts can be drawn, or false if they never can.
  const painted = new Promise((ok) => settle = ok);
  sheet2.onerror = () => settle(false);
  sheet2.onload = () => {
    ready = cells.every(([x, y, w, h]) => x + w <= sheet2.naturalWidth && y + h <= sheet2.naturalHeight);
    if (ready) refresh();
    Promise.resolve(ready && sheet2.decode?.()).then(() => settle(ready), () => settle(false));
  };
  sheet2.src = "ferry/lantern-king.webp";
  let index = 0;
  function bake2(box, define) {
    const cell = cells[index++], paths = [];
    define((d, color, style = {}) => paths.push([typeof d === "string" ? new Path2D(d) : d, color, style]));
    const matched = cell && box.every((n, i) => n === cell[i + 4]);
    return (c) => {
      if (ready && matched) {
        const [sx, sy, w, h, x, y] = cell;
        c.drawImage(sheet2, sx, sy, w, h, x, y, w / sheetScale, h / sheetScale);
        return;
      }
      c.save();
      for (const [path, color, opt] of paths) {
        c.globalAlpha = opt.alpha ?? 1;
        if (opt.line) {
          c.lineWidth = opt.line;
          c.lineCap = "round";
          c.lineJoin = "round";
          c.strokeStyle = color;
          c.stroke(path);
        } else {
          c.fillStyle = color;
          c.fill(path, opt.rule || "nonzero");
        }
      }
      c.restore();
    };
  }
  return { bake: bake2, painted, destroy() {
    sheet2.onload = sheet2.onerror = null;
  } };
}

// src/paint.js
var N = 256;
var mask = N - 1;
var rand = (seed) => () => {
  seed |= 0;
  seed = seed + 1831565813 | 0;
  let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};
var field = (seed, cells2, oct) => {
  const out = new Float32Array(N * N);
  let amp = 1, sum2 = 0;
  for (let o = 0; o < oct; o++) {
    const c = cells2 << o, r = rand(seed + o * 97), g = new Float32Array(c * c).map(() => r()), k = c / N;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let fx = x * k, fy = y * k, ix = fx | 0, iy = fy | 0;
      fx -= ix;
      fy -= iy;
      fx = fx * fx * (3 - 2 * fx);
      fy = fy * fy * (3 - 2 * fy);
      const a = g[iy * c + ix], b = g[iy * c + (ix + 1) % c], d = g[(iy + 1) % c * c + ix], e = g[(iy + 1) % c * c + (ix + 1) % c];
      out[y * N + x] += amp * (a + (b - a) * fx + (d - a) * fy + (a - b - d + e) * fx * fy);
    }
    sum2 += amp;
    amp *= 0.55;
  }
  for (let i = 0; i < out.length; i++) out[i] /= sum2;
  return out;
};
var F;
var fields = () => F || (F = { wash: field(5, 8, 3), grain: field(7, 128, 1), speck: field(19, 64, 2) });
var rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
var canvas = (doc, w, h) => {
  const c = doc.createElement("canvas");
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  return c;
};
var put = (c, p) => p(c);
function grainTile(doc) {
  const { grain, speck, wash } = fields(), c = canvas(doc, N, N), x = c.getContext("2d"), im = x.createImageData(N, N);
  for (let i = 0; i < N * N; i++) {
    const g = (grain[i] - 0.5) * 0.9 + (speck[i * 1 % (N * N)] - 0.5) * 0.5 + (wash[i] - 0.5) * 0.5, d = g < 0;
    im.data[i * 4] = d ? 6 : 255;
    im.data[i * 4 + 1] = d ? 24 : 236;
    im.data[i * 4 + 2] = d ? 32 : 205;
    im.data[i * 4 + 3] = Math.min(255, Math.abs(g) * (d ? 84 : 44));
  }
  x.putImageData(im, 0, 0);
  return c;
}
var W;
var wander = (i) => {
  if (!W) {
    const r = rand(77);
    W = new Float32Array(1024).map(() => r() - 0.5);
  }
  const k = Math.floor(i), f = i - k;
  return W[k & 1023] * (1 - f) + W[k + 1 & 1023] * f;
};

// src/rig.js
var C2 = { ink: "#17323c", deep: "#0f232c", teal: "#3d7268", sea: "#578f80", pine: "#28534f", cream: "#ecd5ae", sand: "#c9ac7c", dusk: "#8d9a89", gold: "#c98232", lit: "#f0b459", umber: "#7d4a22", brass: "#a37f45", amber: "#ffc070", glow: "#ffe2ad", eye: "#a4eadb", warm: "#f2b765" };
var css2 = (h, a) => {
  const [r, g, b] = rgb(h);
  return `rgba(${r},${g},${b},${a})`;
};
function skeleton(o) {
  const rock = (t) => wake(t) * (0.62 * sin2(0.56 * t) + 0.38 * sin2(0.363 * t)), breath = (t) => wake(t) * (0.5 - 0.5 * cos2(tau2 * t / 4.7 + 0.3 * sin2(0.31 * t)));
  const deed = o.deed, also = o.also, look = (t) => also.look(turn(t, o.seed ?? 1, 6.1), t);
  const chest = (t) => {
    const r = rock(t), b = breath(t), hip2 = M.about(0, o.hip, r * 0.011, r * (o.sway ?? 7) + also.shift(t), r * r * 1.4 + (1 - b) * wake(t) * 0.8 + also.drop(t));
    return M.mul(hip2, M.about(0, o.hip, -r * (o.lean ?? 0.026) + also.lean(t), 0, -b * (o.breath ?? 3.2) - also.rise(t)));
  };
  const hip = (t) => {
    const r = rock(t);
    return M.about(0, o.hip, r * 0.011, r * (o.sway ?? 7) + also.shift(t), r * r * 1.4 + (1 - breath(t)) * wake(t) * 0.8 + also.drop(t));
  };
  const head = (t) => M.mul(chest(t), M.about(0, o.neck, rock(t - 0.45) * 0.034 + look(t - 0.12) * (o.tilt ?? 0.035) + deed(t - 0.2) * (o.nod ?? 0) + also.head(t), look(t) * (o.turn ?? 2.5), -breath(t - 0.25) * 1.1 + also.dip(t)));
  const k = o.size ?? 1, big = [k, 0, 0, k, 0, o.neck * (1 - k) + (o.sink ?? 0)], crownd = (t) => M.mul(head(t), big);
  return { rock, breath, deed, look, chest, hip, head: crownd };
}
function cloth(ribs, o = {}) {
  const f = sheet(ribs), K = 12;
  const place = (u, v) => {
    const [x, y] = f(u, v);
    return [x, y, u, v];
  };
  const poly2 = (list) => {
    const out = new Float32Array(list.length * 4);
    list.forEach((p, i) => out.set(place(p[0], p[1]), i * 4));
    return out;
  };
  const line = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => [lerp2(a[0], b[0], i / n), lerp2(a[1], b[1], i / n)]);
  const run = (fu, v0, v1, n = 22) => Array.from({ length: n + 1 }, (_, i) => {
    const v = lerp2(v0, v1, i / n);
    return [clamp2(fu(v)), v];
  });
  const hem = o.hem || (() => 1);
  const outline = () => poly2([...run(() => 0, 0, hem(0)), ...line([0, 1], [1, 1], o.n ?? 64).map(([u]) => [u, hem(u)]), ...run(() => 1, hem(1), 0)]);
  const strip = (a, b, v0 = 0, v1 = null, n = 26) => {
    const A = clamp2(a(1)), B = clamp2(b(1)), down = run(a, v0, v1 ?? hem(A), n), up = run(b, v1 ?? hem(B), v0, n), foot = v1 == null ? line([A, 1], [B, 1], 12).map(([u]) => [u, hem(u)]) : [];
    return poly2([...down, ...foot, ...up]);
  };
  let ms, t0;
  const begin = (t, body, foot) => {
    t0 = t;
    ms = [];
    for (let i = 0; i <= K; i++) {
      const v = i / K, m = body(t - (o.lag ?? 0.7) * v), k = (o.settle ?? 0) * v * v, g = foot || M.id;
      ms.push(m.map((a, j) => a + (g[j] - a) * k));
    }
  };
  const amp = o.wave ?? 7, [wx, wy] = o.dir || [1, 0.32], ph = o.phase ?? 0, sp = o.speed ?? 1, gather = o.pull;
  const point = (x, y, u, v, out) => {
    const k = clamp2(v) * K, i = min2(K - 1, k | 0), q = k - i, a = ms[i], b = ms[i + 1], X = a[0] * x + a[2] * y + a[4], Y = a[1] * x + a[3] * y + a[5], X2 = b[0] * x + b[2] * y + b[4], Y2 = b[1] * x + b[3] * y + b[5];
    const w = wake(t0) * amp * v ** 1.7, s = t0 * sp, z = 0.6 * sin2(1.12 * s - 2.5 * v + 4.2 * u + ph) + 0.4 * sin2(0.67 * s - 1.6 * v - 2.6 * u + ph * 1.7) + 0.16 * sin2(1.9 * s - 4 * v + 9 * u), zy = 0.7 * sin2(0.93 * s - 2.1 * v + 5 * u + ph + 1) - 0.7 * sin2(1 + ph + 5 * u - 2.1 * v) * 0;
    out[0] = X + (X2 - X) * q + w * wx * z;
    out[1] = Y + (Y2 - Y) * q + w * wy * zy;
    if (gather) gather(out, u, v, t0);
  };
  const P = [0, 0];
  const trace = (c, p, rough = 0.8, seed = 0) => {
    rough *= 0.6;
    c.beginPath();
    for (let i = 0, j = 0; i < p.length; i += 4, j++) {
      point(p[i], p[i + 1], p[i + 2], p[i + 3], P);
      const x = P[0] + wander(j * 0.9 + seed) * rough * 2, y = P[1] + wander(j * 0.9 + seed + 400) * rough * 2;
      i ? c.lineTo(x, y) : c.moveTo(x, y);
    }
    c.closePath();
  };
  const spot = (u, v) => {
    const [x, y] = f(u, v), q = [0, 0];
    point(x, y, u, v, q);
    return q;
  };
  return { begin, poly: poly2, outline, strip, trace, spot, hem, run };
}
function painter(c, tile) {
  const pat = c.createPattern(tile, "repeat");
  const grain = (x, y, k = 1) => {
    pat.setTransform?.(new DOMMatrix([0.62, 0, 0, 0.62, x, y]));
    c.fillStyle = pat;
    c.globalAlpha = k;
    c.fill();
    c.globalAlpha = 1;
  };
  const ramp = (a, b, stops) => {
    const g = c.createLinearGradient(a[0], a[1], b[0], b[1]);
    for (const [k, h, al] of stops) g.addColorStop(k, css2(h, al ?? 1));
    return g;
  };
  const fill = (style, gx = 0, gy = 0, k = 1) => {
    c.fillStyle = style;
    c.fill();
    if (k) grain(gx, gy, k);
  };
  const limb = (a, b, d, w, stops, o = {}) => {
    const n = 18, pts = [], q0 = [2 * b[0] - (a[0] + d[0]) / 2, 2 * b[1] - (a[1] + d[1]) / 2], soft = o.soft ?? 0.55, bx = lerp2((a[0] + d[0]) / 2, b[0], 1 + soft * 0.5), by = lerp2((a[1] + d[1]) / 2, b[1], 1 + soft * 0.5), v0 = o.from ?? 0, v1 = o.to ?? 1;
    const L = [], R = [];
    for (let i = 0; i <= n; i++) {
      const v = lerp2(v0, v1, i / n), m = 1 - v, x = m * m * a[0] + 2 * m * v * bx + v * v * d[0], y = m * m * a[1] + 2 * m * v * by + v * v * d[1], tx = 2 * m * (bx - a[0]) + 2 * v * (d[0] - bx), ty = 2 * m * (by - a[1]) + 2 * v * (d[1] - by), l = hypot2(tx, ty) || 1, h = along2(w.map((z) => [z, 0]), v)[0], r = wander(i * 1.3 + (o.seed ?? 0)) * 0.9;
      L.push([x - ty / l * (h + r), y + tx / l * (h + r)]);
      R.unshift([x + ty / l * (h - r), y - tx / l * (h - r)]);
    }
    c.beginPath();
    [...L, ...R].forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]));
    c.closePath();
    fill(typeof stops === "string" ? stops : ramp(o.g0 || a, o.g1 || d, stops), a[0], a[1], o.grain ?? 1);
    return { dir: atan22(d[1] - by, d[0] - bx) };
  };
  const with_ = (m, f) => {
    c.save();
    c.transform(...m);
    f();
    c.restore();
  };
  const orb = (x, y, r, k, h = C2.amber, rim = C2.glow) => {
    const g = c.createRadialGradient(x - r * 0.25, y - r * 0.3, 0, x, y, r);
    g.addColorStop(0, css2(rim, 1));
    g.addColorStop(0.55, css2(h, 1));
    g.addColorStop(1, css2(C2.gold, 1));
    c.fillStyle = g;
    c.beginPath();
    c.arc(x, y, r, 0, tau2);
    c.fill();
    c.fillStyle = css2("#fff3d6", 0.25 + 0.5 * k);
    c.beginPath();
    c.arc(x, y, r * 0.55, 0, tau2);
    c.fill();
  };
  const pool = (x, y, rx, ry, h, a) => {
    c.save();
    c.globalCompositeOperation = "source-atop";
    c.translate(x, y);
    c.scale(1, ry / rx);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, css2(h, a));
    g.addColorStop(0.5, css2(h, a * 0.5));
    g.addColorStop(1, css2(h, 0));
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, rx, 0, tau2);
    c.fill();
    c.restore();
  };
  return { c, pool, grain, ramp, fill, limb, with: with_, orb, put: (p) => put(c, p) };
}
function eyes(p, list, shut, k, o = {}) {
  const { c } = p;
  for (const [x, y, w, h, slant = 0, side = 1] of list) {
    const o1 = max2(0.06, 1 - shut), H2 = h * o1;
    const g = c.createRadialGradient(x, y, 0, x, y, w * 2.3);
    g.addColorStop(0, css2(C2.eye, 0.34 * (1 - shut * 0.7) * (0.85 + 0.3 * k)));
    g.addColorStop(1, css2(C2.eye, 0));
    c.fillStyle = g;
    c.beginPath();
    c.arc(x, y, w * 2.3, 0, tau2);
    c.fill();
    c.save();
    c.translate(x, y);
    c.rotate(slant * side);
    c.beginPath();
    if (o.almond) {
      c.moveTo(-w * side, -H2 * 0.55);
      c.quadraticCurveTo(w * 0.1 * side, -H2 * 0.75, w * side, H2 * 0.05);
      c.quadraticCurveTo(w * 0.35 * side, H2 * 1.1, -w * 0.35 * side, H2 * 0.72);
      c.quadraticCurveTo(-w * 0.95 * side, H2 * 0.4, -w * side, -H2 * 0.55);
    } else c.ellipse(0, 0, w, H2, 0, 0, tau2);
    const e = c.createLinearGradient(0, -h, 0, h);
    e.addColorStop(0, "#d6fbf1");
    e.addColorStop(0.6, C2.eye);
    e.addColorStop(1, "#5fb6a8");
    c.fillStyle = e;
    c.fill();
    c.restore();
  }
}

// src/parts.js
var RIM = [-2.6, 1.4, C2.warm, 0.75];
var RIML = [2.2, 1.2, C2.warm, 0.4];
var shift = (d, x, y = 0) => d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_, a, b) => `${+a + x} ${+b + y}`);
var ball = (s, x, y, r, col = C2.gold, hi = C2.lit, lo = C2.umber) => s(`M${x} ${y - r} a${r} ${r} 0 1 0 .1 0Z`, col, { ro: [[x - r * 0.3, y - r * 0.35, r * 0.1, r * 1.1, hi, 0.95]], sh: [[x, y, x + r * 0.35, y + r, lo, 0.65]] });
var boot = (s, x, cuff = C2.cream, k = 1) => {
  const q = (d) => shift(d, x);
  s(q("M-19 -50 L19 -50 C20 -32 27 -22 29 -9 C30 -1 22 0 0 0 C-22 0 -30 -1 -29 -9 C-27 -22 -20 -32 -19 -50Z"), C2.ink, { ro: [[x - 6, -18, 2, 26, "#2b515a", 0.6]], sh: [[0, -20, 0, -1, C2.deep, 0.7]] });
  s(q("M-21 -51 C-8 -46 8 -46 21 -51 L23 -35 C8 -29 -8 -29 -23 -35Z"), cuff, { sh: [[x - 22, 0, x + 22, 0, C2.sand, 0.55]] });
};
var hand = (S, k = 1) => ({
  palm: S.bake([-20 * k, -20 * k, 20 * k, 20 * k], (s) => s(new Path2D(`M${-14 * k} ${-12 * k} C${-6 * k} ${-18 * k} ${9 * k} ${-17 * k} ${14 * k} ${-10 * k} L${15 * k} ${10 * k} C${9 * k} ${18 * k} ${-7 * k} ${18 * k} ${-14 * k} ${12 * k}Z`), C2.deep)),
  grip: S.bake([-20 * k, -20 * k, 20 * k, 20 * k], (s) => {
    for (let i = 0; i < 4; i++) {
      const y = (-12 + i * 7.6) * k;
      s(`M${-13 * k} ${y - 3 * k} C${-3 * k} ${y - 6 * k} ${10 * k} ${y - 5 * k} ${13 * k} ${y} C${12 * k} ${y + 5 * k} ${-2 * k} ${y + 5 * k} ${-13 * k} ${y + 4 * k}Z`, C2.ink, { rough: 0.5, sh: [[0, y, 0, y + 6 * k, C2.deep, 0.8]], ro: [[3 * k, y - 3 * k, 1, 9 * k, "#35606a", 0.7]] });
    }
  })
});
var ballCrown = (s, y = 0) => {
  const q = (d) => shift(d, 0, y);
  s(q("M-47 -396 L-60 -450 C-48 -444 -37 -434 -29 -421 C-20 -438 -9 -454 0 -472 C9 -454 20 -438 29 -421 C37 -434 48 -444 60 -450 L47 -396 C20 -386 -20 -386 -47 -396Z"), C2.gold, { sh: [[0, -430 + y, 0, -388 + y, C2.umber, 0.65], [-10, -440 + y, -50, -400 + y, C2.lit, 0.5]], rim: [[-2.4, 1.4, C2.lit, 0.9]] });
  for (const [x, b, r] of [[-62, -455, 10], [0, -478, 11.5], [62, -455, 10]]) ball(s, x, b + y, r);
  s(q("M-49 -402 C-20 -390 20 -390 49 -402 L48 -387 C20 -375 -20 -375 -48 -387Z"), C2.cream, { sh: [[-10, 0, 48, 0, C2.sand, 0.7]] });
  s(q("M0 -440 L11 -420 L0 -400 L-11 -420Z"), C2.teal, { sh: [[-6, -430 + y, 8, -406 + y, C2.pine, 0.9]] });
  s(q("M0 -440 L-11 -420 L0 -416Z"), C2.eye, { alpha: 0.9 });
};

// src/actions.js
var bump2 = (u, rise, hold, fall2) => ease2(u / rise) * (1 - ease2((u - rise - hold) / fall2));
var ACTIONS = { bow: 5.7, light: 6.3, cloak: 6.7, wave: 6.8, salute: 5.9, lookout: 7.6, knock: 5.6, flourish: 7.2, tap: 6.4, stride: 6.8, chuckle: 5.6 };
var shape = { bow: (u) => bump2(u, 1.9, 1.5, 2.3), light: (u) => bump2(u, 1.8, 2, 2.5), cloak: (u) => bump2(u - 0.45, 2, 1, 3.25), gather: (u) => bump2(u, 0.7, 0.1, 1.1) };
var env = (a, b, c, d) => (u) => ease2((u - a) / (b - a)) * (1 - ease2((u - c) / (d - c)));
var keys = (...k) => (u) => {
  let v = k[0][1];
  for (let i = 1; i < k.length && u > k[i - 1][0]; i++) v = lerp2(k[i - 1][1], k[i][1], ease2((u - k[i - 1][0]) / (k[i][0] - k[i - 1][0])));
  return v;
};
var beat = (from, every, n, fade = 0) => (u) => {
  const x = (u - from) / every;
  return x <= 0 || x >= n ? 0 : (0.5 - 0.5 * cos2(2 * PI2 * x)) * (1 - fade * x / n);
};
var sum = (...f) => (u) => f.reduce((s, g) => s + g(u), 0);
var mul = (k, f) => (u) => k * f(u);
var fall = (a, b, h) => (u) => {
  const x = (u - a) / (b - a);
  return x <= 0 ? h : x >= 1 ? 0 : h * (1 - ease2(x ** 1.5));
};
var D = PI2 / 180;
var hit1 = 1.72;
var hit2 = 3.02;
var jolt = (t, k = 1) => env(t - 0.06, t + 0.2, t + 0.24, t + 1.05);
var raps = (k) => sum(mul(k, jolt(hit1)), mul(k * 0.6, jolt(hit2)));
var waving = (u) => env(1.6, 2.3, 4.5, 5.2)(u) * sin2(2 * PI2 * (u - 1.7) / 1.3);
Object.assign(ACTIONS, encounters, { adjust: 3.7 });
var MOVES = {
  adjust: {
    tilt: keys([0, 0], [0.38, -0.22], [0.86, -0.16], [1.32, 0.09], [1.74, -0.036], [2.2, 0]),
    hop: mul(7, env(0.64, 1.04, 1.1, 1.52)),
    head: keys([0, 0], [0.5, 0.12], [1.23, -0.085], [2.56, 0]),
    gaze: env(0, 0.45, 1.7, 2.55),
    look: mul(-0.84, env(0.12, 0.65, 1.25, 2.17)),
    squint: mul(0.8, env(0.82, 1, 1.15, 1.5)),
    rise: mul(6, env(0.7, 1.22, 1.4, 2.2)),
    shine: mul(0.6, env(1, 1.46, 1.57, 2.35))
  },
  wave: {
    raise: env(0.3, 1.95, 4.85, 6.5),
    sway: (u) => 21 * D * waving(u),
    wrist: (u) => 15 * D * waving(u - 0.16),
    spread: env(1.2, 2, 4.7, 5.6),
    shift: keys([0, 0], [0.6, -3], [1.8, 7], [4.8, 7], [6.5, 0]),
    lean: (u) => 0.022 * env(0.5, 1.8, 4.8, 6.4)(u) + 7e-3 * waving(u - 0.1),
    head: (u) => -0.05 * env(0.8, 2, 4.7, 6.2)(u) - 0.014 * waving(u - 0.22),
    gaze: env(0.4, 1.5, 4.9, 6.3),
    look: mul(-0.55, env(0.4, 1.5, 4.9, 6.3)),
    squint: mul(0.34, env(1.4, 2, 4.3, 5.1)),
    rise: mul(3, env(0.6, 1.8, 4.8, 6.2))
  },
  salute: {
    raise: env(0.3, 1.95, 3.95, 5.6),
    flick: env(3.4, 3.9, 4, 4.9),
    drop: keys([0, 0], [0.55, 3], [1.6, -3], [3.6, -3], [4.2, 2], [5.5, 0]),
    rise: mul(5, env(0.6, 1.7, 3.6, 5)),
    lean: keys([0, 0], [0.6, 0.012], [1.7, -0.018], [3.5, -0.018], [4.1, 0.02], [5.6, 0]),
    head: keys([0, 0], [1.7, 0.03], [3.4, 0.03], [3.95, -0.045], [5.5, 0]),
    dip: keys([0, 0], [1.8, -2], [3.4, -2], [3.9, 4], [5.2, 0]),
    gaze: env(0.4, 1.4, 4.2, 5.6),
    look: () => 0,
    shine: mul(0.45, env(1.4, 2.2, 3.7, 5.2))
  },
  lookout: {
    raise: env(0.5, 2.2, 5.5, 7.2),
    shift: keys([0, 0], [0.7, 4], [2.1, -10], [5.4, -10], [7.2, 0]),
    lean: keys([0, 0], [0.7, 0.012], [2.2, -0.062], [3.4, -0.062], [4.7, -0.04], [5.5, -0.04], [7.3, 0]),
    drop: mul(3, env(1, 2.2, 5.4, 7)),
    head: keys([0, 0], [2.3, -0.05], [3.3, -0.05], [4.7, 0.02], [5.4, 0.02], [7, 0]),
    gaze: env(0.5, 1.8, 5.6, 7.1),
    look: keys([0, 0], [0.5, 0], [1.9, -1.25], [3.3, -1.25], [4.7, 0.55], [5.5, 0.55], [7.1, 0]),
    squint: mul(0.42, env(1.9, 2.6, 5.1, 6)),
    shine: mul(0.35, env(1.8, 2.8, 5.2, 6.8))
  },
  knock: {
    lift: (u) => u < 2 ? 31 * ease2((u - 0.35) / 0.85) * fall(1.28, hit1, 1)(u) : 16 * ease2((u - 2.2) / 0.45) * fall(2.66, hit2, 1)(u),
    shine: raps(1.25),
    drop: sum(mul(-4, env(0.4, 1.25, 1.34, hit1)), raps(6), mul(-2.5, env(2.2, 2.62, 2.68, hit2))),
    lean: sum(mul(-0.022, env(0.4, 1.2, 1.32, hit1 + 0.1)), raps(0.02)),
    dip: raps(5),
    head: sum(mul(-0.028, env(0.4, 1.2, 1.32, 1.8)), raps(0.022)),
    hop: sum(mul(3.5, env(hit1, hit1 + 0.24, hit1 + 0.26, hit1 + 0.6)), mul(2, env(hit2, hit2 + 0.24, hit2 + 0.26, hit2 + 0.6))),
    shift: mul(4, env(0.4, 1.3, 3.6, 5.2)),
    gaze: env(0.2, 1.1, 4, 5.4),
    look: mul(0.12, env(0.2, 1.1, 4, 5.4)),
    squint: raps(0.4)
  },
  flourish: {
    lift: mul(42, env(0.35, 1.6, 5.2, 6.7)),
    swing: keys([0.5, 0], [1.5, -0.07], [2.8, 0.3], [4, -0.08], [5, 0.15], [6.2, 0]),
    carry: keys([0.5, 0], [1.6, -6], [2.9, 12], [4.1, -5], [5.1, 6], [6.3, 0]),
    shine: sum(mul(0.8, env(0.6, 1.8, 5, 6.6)), mul(0.35, beat(2.1, 1.4, 2))),
    shift: keys([0, 0], [0.5, 3], [1.5, -5], [2.9, 7], [4.1, -4], [5.1, 3], [6.7, 0]),
    lean: keys([0.2, 0], [1.5, -0.028], [3, 0.03], [4.2, -0.02], [5.2, 0.012], [6.9, 0]),
    head: keys([0.3, 0], [1.6, -0.025], [3.1, 0.05], [4.3, -0.02], [5.3, 0.02], [7, 0]),
    gaze: env(0.4, 1.5, 5.2, 6.8),
    look: keys([0.4, 0], [1.6, 0.55], [3, 1.2], [4.2, 0.45], [5.2, 0.85], [6.8, 0]),
    rise: mul(3, env(0.5, 1.7, 5, 6.6))
  },
  tap: {
    bootL: /* @__PURE__ */ ((b) => (u) => [0, 0, b(u)])(mul(-0.2, beat(1.6, 0.8, 4))),
    shift: keys([0, 0], [0.4, -3], [1.4, 11], [4.9, 11], [6.2, 0]),
    drop: mul(2.5, env(0.5, 1.4, 4.9, 6.2)),
    lean: mul(-0.026, env(0.6, 1.6, 4.8, 6.2)),
    head: (u) => 0.06 * env(0.8, 1.7, 4.7, 6)(u) - 0.014 * beat(1.7, 0.8, 4)(u),
    dip: mul(1.8, beat(1.7, 0.8, 4)),
    gaze: env(0.4, 1.4, 4.9, 6.1),
    look: keys([0.4, 0], [1.5, 0.85], [3.1, 0.85], [3.9, -0.5], [4.8, -0.5], [6, 0]),
    squint: mul(0.46, env(1.2, 1.8, 4.4, 5.4))
  },
  stride: {
    bootR: (u) => [17 * (ease2((u - 0.75) / 0.75) - ease2((u - 4.75) / 0.75)), 10 * (env(0.6, 1.08, 1.12, 1.62)(u) + env(4.6, 5.08, 5.12, 5.62)(u)), 0.09 * (env(0.6, 1, 1.1, 1.62)(u) - env(4.6, 5, 5.1, 5.62)(u))],
    shift: keys([0, 0], [0.7, -6], [1, -6], [2.1, 11], [4, 11], [4.7, -5], [5.1, -5], [6.6, 0]),
    drop: keys([0, 0], [0.65, 6], [1.3, 6], [1.95, 9], [2.8, 6], [4, 6], [4.6, 8], [5.2, 7], [6.7, 0]),
    lean: keys([0, 0], [0.8, -0.02], [2.1, 0.03], [4, 0.022], [4.8, -0.018], [6.7, 0]),
    rise: mul(4, env(2, 3, 3.9, 5)),
    head: keys([0, 0], [0.9, 0.02], [2.3, -0.04], [3.9, -0.03], [4.9, 0.02], [6.6, 0]),
    gaze: env(0.3, 1.4, 5, 6.5),
    look: keys([0.3, 0], [1.4, 0.8], [2.2, 0.8], [3.1, -0.7], [4, -0.7], [5, 0.5], [6.5, 0])
  },
  chuckle: {
    rise: sum(mul(5, beat(1.25, 0.6, 5, 0.55)), mul(-1.5, env(0.4, 1.1, 3.6, 4.8))),
    lean: keys([0, 0], [0.5, 0.014], [1.3, -0.03], [3.8, -0.026], [5.3, 0]),
    shift: mul(-4, env(0.4, 1.4, 3.9, 5.2)),
    dip: sum(mul(2.4, beat(1.37, 0.6, 5, 0.55)), mul(-2, env(0.7, 1.4, 3.7, 5))),
    head: sum(keys([0, 0], [0.6, -0.015], [1.5, 0.055], [3.8, 0.045], [5.3, 0]), mul(0.012, beat(1.4, 1.2, 2))),
    hop: mul(3.8, beat(1.42, 0.6, 5, 0.5)),
    squint: mul(0.74, env(0.8, 1.35, 3.9, 4.7)),
    gaze: env(0.3, 1.2, 4, 5.3),
    look: mul(-0.35, env(0.3, 1.2, 4, 5.3)),
    shine: mul(0.4, beat(1.3, 1.2, 3)),
    swing: () => 0
  }
};
var rand2 = (seed) => () => {
  seed = seed + 1831565813 | 0;
  let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};
var REST = [1.5, 3.3];
var APART = 5;
function programme({ seed = Math.random() * 2 ** 32, first, cast = Object.keys(ACTIONS) } = {}) {
  const r = rand2(seed | 0), names = cast.length > APART + 1 ? cast : Object.keys(ACTIONS), list = [];
  if (!(first in ACTIONS)) first = void 0;
  const add = () => {
    const n = list.length, last = list.slice(-APART).map((e) => e.name), from = names.filter((k) => !last.includes(k) && (k !== first || n !== 0));
    const name = !n && first ? first : from[Math.floor(r() * from.length)], start = n ? list[n - 1].end + REST[0] + (REST[1] - REST[0]) * r() ** 1.3 : first ? 3.4 : 1.5 + 0.9 * r();
    list.push({ name, start, end: start + ACTIONS[name] });
  };
  let near = 0;
  const at = (t) => {
    while (!list.length || list[list.length - 1].end < t) add();
    if (!(list[near]?.end >= t) || near && list[near - 1].end >= t) {
      let lo = 0, hi = list.length - 1;
      while (lo < hi) {
        const m = lo + hi >> 1;
        list[m].end < t ? lo = m + 1 : hi = m;
      }
      near = lo;
    }
    return list[near];
  };
  const weight = (e, t) => e.fade == null ? 1 : 1 - ease2((t - e.fade) / 0.24);
  const request = (name, t) => {
    const e = at(t), i = list.indexOf(e);
    let start = t;
    if (e.start < t) {
      e.originalEnd ??= e.end;
      e.fade ??= t;
      e.end = Math.min(e.end, e.fade + 0.24);
      start = e.end;
      list.length = i + 1;
    } else list.length = i;
    list.push({ name, start, end: start + ACTIONS[name] });
    near = 0;
  };
  const value = (name, form = name) => (t) => {
    if (t <= 0) return 0;
    const e = at(t);
    return e.name === name && t > e.start ? shape[form](t - e.start) * weight(e, t) : 0;
  };
  const move = (ch, t, none = 0) => {
    if (t <= 0) return none;
    const e = at(t), f = MOVES[e.name]?.[ch];
    if (!f || t <= e.start) return none;
    const v = f(t - e.start), w = weight(e, t);
    return w === 1 ? v : Array.isArray(v) ? v.map((x) => x * w) : v * w;
  };
  return { bow: value("bow"), light: value("light"), cloak: value("cloak"), gather: value("cloak", "gather"), move, at, list, request, weight };
}

// src/harbor-king.js
function harborKing(S, play = programme()) {
  const mv = play.move;
  const R = (t) => {
    const v = reaction(play, t), w = play.weight(play.at(t), t);
    if (w !== 1) for (const key in v) v[key] *= w;
    return v;
  };
  let breeze = 0;
  const gust = (out, v, k) => {
    out[0] += breeze * k * v * v;
    out[1] -= Math.abs(breeze) * k * 0.25 * v * v;
  };
  const sk = skeleton({ hip: -128, neck: -296, size: 1.17, sink: 16, sway: 11, lean: 0.034, breath: 4.6, seed: 1, deed: play.bow, also: {
    lean: (t) => play.cloak(t) * 0.045 - play.light(t) * 0.022 + mv("lean", t) + R(t).lean,
    shift: (t) => play.cloak(t) * 5 + mv("shift", t) + R(t).shift,
    drop: (t) => mv("drop", t),
    rise: (t) => mv("rise", t),
    dip: (t) => mv("dip", t - 0.05),
    head: (t) => play.cloak(t - 0.2) * -0.05 - play.light(t - 0.2) * 0.045 + mv("head", t - 0.06) + R(t).head,
    look: (y, t) => {
      const c = play.cloak(t - 0.05), l = play.light(t);
      return y * (1 - c - l) * (1 - mv("gaze", t)) - 0.95 * c + 0.95 * l + mv("look", t) + R(t).look;
    }
  }, nod: 0.05, turn: 5, tilt: 0.055 });
  const feet = S.bake([-80, -60, 82, 4], (s) => {
    boot(s, -42);
    boot(s, 44);
  });
  const fur = S.bake([-130, -312, 130, -186], (s) => {
    s("M-58 -302 C-94 -296 -116 -268 -124 -228 L-110 -238 L-109 -216 L-94 -232 C-88 -224 -80 -216 -72 -206 L-66 -221 C-50 -208 -30 -200 -11 -194 L-2 -206 L10 -194 C32 -200 50 -208 67 -222 L74 -206 C82 -216 90 -224 96 -233 L110 -215 L111 -238 L125 -227 C117 -268 94 -296 58 -302 C30 -286 -30 -286 -58 -302Z", C2.cream, { rough: 1.3, sh: [[0, -262, 0, -196, C2.sand, 0.55], [30, -250, 128, -226, C2.sand, 0.25], [-60, -250, -124, -222, C2.dusk, 0.4]], ro: [[0, -296, 40, 84, "#8f8a72", 0.8]], rim: [RIM, RIML] });
    s("M-100 -262 C-92 -250 -88 -244 -86 -234 M-66 -262 C-62 -248 -56 -240 -50 -230 M62 -262 C60 -248 56 -240 48 -230 M98 -262 C92 -250 88 -244 88 -234 M-26 -240 C-24 -230 -18 -222 -12 -216 M28 -240 C26 -230 20 -222 14 -216", C2.sand, { line: 3, alpha: 0.7 });
  });
  const clasp = S.bake([-26, -238, 26, -184], (s) => {
    s("M0 -234 a23 23 0 1 0 .1 0Z", C2.gold, { ro: [[-7, -219, 2, 20, C2.lit, 0.9]], sh: [[0, -214, 14, -188, C2.umber, 0.7]] });
    s("M0 -227 a16 16 0 1 0 .1 0Z", C2.ink);
    s("M0 -225 L9 -211 L0 -197 L-9 -211Z", C2.sea, { sh: [[-6, -220, 8, -200, C2.pine, 0.9]] });
    s("M0 -225 L-9 -211 L0 -209Z", C2.eye, { alpha: 0.8 });
  });
  const helm = S.bake([-92, -412, 92, -284], (s) => {
    for (const k of [-1, 1]) s(`M${66 * k} -372 C${88 * k} -372 ${90 * k} -318 ${66 * k} -316 C${52 * k} -318 ${52 * k} -370 ${66 * k} -372Z`, C2.brass, { ro: [[70 * k - 5, -356, 2, 20, C2.lit, 0.85]], sh: [[66 * k, -346, 70 * k, -316, C2.umber, 0.8]] });
    s("M-63 -346 C-64 -386 -38 -404 0 -404 C38 -404 64 -386 63 -346 C62 -310 40 -290 0 -288 C-40 -290 -62 -310 -63 -346Z", C2.ink, { sh: [[0, -340, 0, -292, C2.deep, 0.8]], rim: [[-2.4, 1.5, C2.sea, 0.7], [2, 1.2, C2.teal, 0.6]] });
  });
  const face = S.bake([-62, -402, 62, -286], (s) => {
    s("M-55 -350 C-52 -384 -30 -396 0 -396 C30 -396 52 -384 55 -350 C54 -326 46 -310 33 -300 L0 -291 L-33 -300 C-46 -310 -54 -326 -55 -350Z", C2.cream, { sh: [[0, -372, 0, -296, C2.sand, 0.7], [14, -350, 58, -338, C2.sand, 0.4]], rim: [RIML, RIM] });
    s("M0 -371 C16 -382 40 -376 45 -350 C46 -328 36 -310 22 -302 L0 -294 L-22 -302 C-36 -310 -46 -328 -45 -350 C-40 -376 -16 -382 0 -371Z", C2.deep, { ro: [[0, -340, 8, 50, "#1b3a43", 0.7]] });
    s("M0 -334 L9 -322 L0 -303 L-9 -322Z", C2.gold, { sh: [[-4, -326, 8, -312, C2.umber, 0.8]] });
    s("M0 -334 L-9 -322 L0 -318Z", C2.lit);
  });
  const crown = S.bake([-78, -494, 78, -372], (s) => ballCrown(s));
  const staff = S.bake([-34, -414, 34, 2], (s) => {
    s("M-4.5 -350 L4.5 -350 L5.5 -4 Q0 3 -5.5 -4Z", C2.ink, { sh: [[0, -200, 0, 0, C2.deep, 0.7]], rim: [[-1.8, 0, C2.warm, 0.55]] });
    s("M-8 -346 L8 -346 L6 -326 L-6 -326Z M-7 -14 L7 -14 L6 -1 L-6 -1Z", C2.gold, { sh: [[-6, 0, 8, 0, C2.umber, 0.7]] });
    s("M0 -408 a31 31 0 1 0 .1 0Z", C2.gold, { ro: [[-9, -388, 4, 28, C2.lit, 0.8]], sh: [[0, -376, 16, -346, C2.umber, 0.8]] });
    s("M0 -398 a21 21 0 1 0 .1 0Z", C2.umber);
  });
  const { palm, grip } = hand(S);
  let shoulder = [-60, -272];
  const unfurl = (out, u, v, t, k) => {
    gust(out, v, 34);
    const across = 1 - clamp2(u);
    if (!across) return;
    const late = t - 0.42 * v - 0.2 * across, open = play.cloak(late) - 0.16 * play.gather(late) + 0.3 * mv("raise", late), a = open * 0.52 * k * across ** 0.9 * (0.45 + 0.55 * v);
    if (!open) return;
    const x = out[0] - shoulder[0], y = out[1] - shoulder[1], n = cos2(a), m = sin2(a), roll = open * v * v * across * 9 * k;
    out[0] = shoulder[0] + n * x - m * y;
    out[1] = shoulder[1] + m * x + n * y + roll * sin2(3.1 * t - 5 * u - 2.2 * v);
  };
  const back = cloth([[[-62, -270], [-124, -206], [-184, -126], [-226, -52]], [[-40, -274], [-88, -200], [-128, -110], [-150, -16]], [[-10, -274], [-16, -190], [-34, -100], [-50, -34]], [[30, -274], [48, -190], [60, -100], [70, -22]], [[46, -272], [80, -200], [104, -116], [128, -26]], [[56, -268], [98, -206], [126, -132], [168, -58]]], { lag: 0.85, wave: 14, hem: (u) => 1 - 0.05 * sin2(u * 19), pull: (out, u, v, t) => unfurl(out, u / 0.42, v, t, 0.93) });
  const bO = back.outline(), bF = [[0.12, 0.2], [0.3, 0.42], [0.62, 0.7], [0.8, 0.9]].map(([a, b]) => back.strip((v) => lerp2(0.5, a, v), (v) => lerp2(0.5, b, v), 0.1));
  const robe = cloth([[[-58, -268], [-62, -190], [-62, -120], [-78, -30]], [[-24, -268], [-26, -190], [-26, -120], [-34, -20]], [[24, -268], [26, -190], [26, -120], [34, -20]], [[58, -268], [62, -190], [62, -120], [78, -30]]], { lag: 0.35, wave: 3, settle: 0.8, pull: (o, u, v) => gust(o, v, 6) });
  const rO = robe.outline(), rT = robe.strip((v) => 0.34 - 0.05 * v, (v) => 0.66 + 0.05 * v, 0.05, 0.93), rE = robe.strip((v) => 0.31 - 0.06 * v, (v) => 0.69 + 0.06 * v, 0.05, 0.97), rL = robe.strip((v) => 0.02, (v) => 0.16 * v, 0.3), rR = robe.strip((v) => 1 - 0.14 * v, (v) => 0.99, 0.3);
  const left = cloth([[[-70, -280], [-142, -226], [-172, -142], [-262, -86]], [[-58, -284], [-116, -214], [-136, -118], [-218, -20]], [[-42, -284], [-80, -206], [-86, -112], [-146, -4]], [[-18, -274], [-46, -206], [-44, -130], [-88, -28]]], { lag: 0.75, wave: 17, phase: 0.6, hem: (u) => 1 - 0.06 * sin2(u * 10.5 + 0.4), pull: (out, u, v, t) => unfurl(out, u, v, t, 1) });
  const lO = left.outline(), lD = left.strip((v) => 0.93 - 0.5 * v * v, (v) => 1, 0), lS = left.strip((v) => 0.9 - 0.62 * v ** 1.5, (v) => 0.94 - 0.44 * v ** 1.6, 0.1), lF = left.strip((v) => 0.35 - 0.33 * v, (v) => 0.42 - 0.2 * v, 0.12), lG = left.strip((v) => 1 - 0.17 * v, (v) => 1, 0.35);
  const right = cloth([[[22, -272], [56, -226], [70, -150], [96, -60]], [[42, -284], [88, -222], [104, -136], [142, -18]], [[60, -284], [122, -224], [140, -136], [192, -34]], [[72, -280], [138, -226], [162, -146], [220, -88]]], { lag: 0.8, wave: 13, phase: 2.2, pull: (o, u, v) => gust(o, v, 20), hem: (u) => 1 - 0.06 * sin2(u * 9 + 1) });
  const eO = right.outline(), eS = right.strip((v) => 0.22 + 0.3 * v * v, (v) => 0.24 + 0.52 * v ** 1.4, 0.12), eD = right.strip((v) => 0, (v) => 0.12 + 0.12 * v, 0);
  const FX = 152, FR = 0.045;
  const lift = (t) => 46 * play.light(t) + mv("lift", t), shine = (t) => sk.deed(t) + play.light(t) * (1.15 + 0.22 * sin2(2.6 * t)) + mv("shine", t);
  const staffAt = (t) => {
    const d = sk.deed(t);
    return M.mul(M.about(FX, -2, FR + sk.rock(t - 0.2) * 0.012 - d * 0.088 - play.light(t) * 0.02, 0, -lift(t)), M.about(FX, -196, mv("swing", t), mv("carry", t)));
  };
  const UP = 72, FORE = 66, HANG = [112 * PI2 / 180, 98 * PI2 / 180], WAVE = [202 * PI2 / 180, 243 * PI2 / 180], BROW = { salute: [-64, -364, -0.5, 0.86], lookout: [-49, -376, -0.1, 0.6] };
  const round = (a) => ((a - PI2 / 2) % tau2 + tau2) % tau2 + PI2 / 2;
  const armAt = (t) => {
    const r = mv("raise", t);
    if (!(r > 1e-4)) return null;
    const m = sk.chest(t), sh = M.pt(m, -72 + 4 * r, -238 - 16 * r), spot = BROW[play.at(t).name], late = mv("raise", t - 0.12), flick = mv("flick", t);
    let [a, b] = WAVE, turn2 = null, flat = 1;
    if (spot) {
      const h = sk.head(t), q = M.pt(h, spot[0], spot[1]), e = reach(sh, q, UP, FORE, -1);
      a = round(atan22(e[1] - sh[1], e[0] - sh[0]));
      b = round(atan22(q[1] - e[1], q[0] - e[0]));
      turn2 = spot[2] + atan22(h[1], h[0]) + tau2;
      flat = lerp2(1, spot[3], r);
    }
    a = lerp2(HANG[0], a, r) - 0.12 * flick;
    b = lerp2(HANG[1], b, lerp2(late, r, r)) + mv("sway", t) - 0.62 * flick;
    const el = [sh[0] + cos2(a) * UP, sh[1] + sin2(a) * UP], hand2 = [el[0] + cos2(b) * FORE, el[1] + sin2(b) * FORE], g = turn2 == null ? b + mv("wrist", t) : lerp2(b, turn2, r * (1 - 0.55 * flick));
    return { sh, el, hand: hand2, g, flat, r, open: clamp2(r * 1.6 - 0.3), spread: mv("spread", t) };
  };
  const glove = (p, { hand: [x, y], g, flat, open, spread }) => p.with([cos2(g), sin2(g), -sin2(g) * flat, cos2(g) * flat, x, y], () => {
    p.limb([-2, 8], [6, 15 + 2 * spread], [8 + 8 * open, 12 + 9 * spread], [6.5, 6, 5.4, 2.6], C2.ink, { seed: 9 });
    p.with([0.95, 0, 0, 0.84, 2, 0], () => p.put(palm));
    for (let i = 0; i < 4; i++) {
      const q = i - 1.5, n = 9 + (i === 0 ? 11 : i === 3 ? 13 : 16) * open, y0 = q * 6.9, y1 = q * (6.9 + 3.4 * spread);
      p.limb([3, y0], [3 + n * 0.55, lerp2(y0, y1, 0.5)], [3 + n, y1], [4.3, 4.5, 4.1, 2], [[0, C2.ink], [1, "#35606a"]], { seed: 20 + i * 7 });
    }
  });
  const freeArm = (p, A) => {
    p.limb(A.sh, A.el, A.hand, [32, 27, 19, 13], [[0, C2.deep], [0.5, C2.ink], [1, "#21464f"]], { seed: 5 });
    p.limb(A.sh, A.el, A.hand, [32, 27, 19, 15], [[0, C2.sand], [1, C2.cream]], { from: 0.76, to: 0.94, seed: 3 });
    glove(p, A);
  };
  const REST2 = [0, 0, 0], bootM = (k, q) => M.about(k < 0 ? -71 : 73, 0, q[2], q[0], -q[1]);
  return {
    arm: armAt,
    staff: staffAt,
    head: sk.head,
    chest: sk.chest,
    glow: (t) => {
      const p = M.pt(staffAt(t), FX, -379);
      return [p[0], p[1], 0.55 + 0.45 * shine(t)];
    },
    shadow: (t) => {
      const up = (q) => max2(0, q[1] + 27 * Math.abs(q[2])), L = mv("bootL", t, REST2), R2 = mv("bootR", t, REST2), h = lift(t);
      return [[-42 + L[0], 30, 1 - 0.03 * up(L)], [44 + R2[0], 30, 1 - 0.03 * up(R2)], [FX + M.pt(staffAt(t), FX, 0)[0] - M.pt(M.about(FX, -2, FR), FX, 0)[0], 12 + h * 0.12, 1 - 0.6 * h / 46]];
    },
    spread: 200,
    draw(t, p) {
      breeze = R(t).wind;
      const { c, ramp, fill } = p, chest = sk.chest(t), hip = sk.hip(t), head = sk.head(t), stf = staffAt(t), yaw = sk.look(t), d = Math.min(1.2, shine(t)), B = sk.chest;
      shoulder = M.pt(chest, -60, -272);
      const arm = armAt(t), bl = mv("bootL", t, null), br = mv("bootR", t, null);
      back.begin(t, B);
      const o = [chest[4] + chest[2] * -250, chest[5] + chest[3] * -250];
      back.trace(c, bO, 0.8, 1);
      fill(ramp([0, -270], [0, -10], [[0, C2.deep], [0.6, C2.ink], [1, C2.pine]]), ...o);
      for (const q of bF) {
        back.trace(c, q, 0.8, 2);
        fill(css2(C2.deep, 0.55), ...o, 0);
      }
      for (const k of [-1, 1]) {
        const a = M.pt(hip, 26 * k, -128), boot2 = k < 0 ? bl : br, f = boot2 ? M.pt(bootM(k, boot2), 43 * k, -40) : [43 * k, -40];
        p.limb(a, reach(a, f, 49, 49, -k), f, [30, 24, 18], C2.deep);
      }
      if (bl || br) for (const k of [-1, 1]) p.with(bootM(k, (k < 0 ? bl : br) || REST2), () => {
        c.beginPath();
        c.rect(k < 0 ? -90 : 1, -70, 91, 90);
        c.clip();
        p.put(feet);
      });
      else p.put(feet);
      robe.begin(t, B, M.id);
      robe.trace(c, rO, 0.8, 3);
      fill(ramp([-70, 0], [80, 0], [[0, C2.deep], [0.5, C2.ink], [1, C2.deep]]), ...o);
      robe.trace(c, rL, 0.6, 5);
      fill(css2(C2.teal, 0.7), ...o);
      robe.trace(c, rR, 0.6, 6);
      fill(css2(C2.teal, 0.8), ...o);
      robe.trace(c, rE, 0.8, 7);
      fill(ramp([0, -230], [0, -30], [[0, C2.sand], [0.5, C2.cream], [1, C2.sand]]), ...o);
      robe.trace(c, rT, 0.8, 8);
      fill(ramp([-20, -220], [26, -30], [[0, C2.pine], [0.45, C2.teal], [1, C2.pine]]), ...o);
      right.begin(t, B);
      right.trace(c, eO, 0.8, 11);
      fill(ramp([40, -270], [200, -40], [[0, C2.pine], [0.4, C2.teal], [1, C2.sea]]), ...o);
      right.trace(c, eD, 0.7, 12);
      fill(css2(C2.ink, 0.85), ...o, 0.6);
      right.trace(c, eS, 0.8, 13);
      fill(ramp([60, -240], [160, -40], [[0, C2.sand], [0.5, C2.cream], [1, C2.cream]]), ...o);
      if (arm) freeArm(p, arm);
      left.begin(t, B);
      left.trace(c, lO, 0.8, 14);
      fill(ramp([-40, -270], [-220, -40], [[0, C2.pine], [0.4, C2.teal], [1, C2.sea]]), ...o);
      left.trace(c, lD, 0.8, 15);
      fill(ramp([-40, -250], [-150, -20], [[0, C2.deep], [1, C2.ink]]), ...o);
      left.trace(c, lF, 0.7, 17);
      fill(css2(C2.ink, 0.7), ...o, 0.5);
      left.trace(c, lS, 0.8, 16);
      fill(ramp([-50, -250], [-200, -20], [[0, C2.sand], [0.4, C2.cream], [1, C2.cream]]), ...o);
      const sh = M.pt(chest, 72, -238), hand2 = M.pt(stf, FX - 9, -194), el = reach(sh, hand2, 66, 62, 1);
      p.with(M.mul(stf, [1, 0, 0, 1, FX, -196]), () => p.put(palm));
      p.with(M.mul(stf, [1, 0, 0, 1, FX, 0]), () => {
        p.put(staff);
        p.orb(0, -377, 17, d);
      });
      const L = p.limb(sh, el, hand2, [32, 27, 19, 13], [[0, C2.deep], [0.5, C2.ink], [1, "#21464f"]]);
      p.limb(sh, el, hand2, [32, 27, 19, 15], [[0, C2.sand], [1, C2.cream]], { from: 0.76, to: 0.94, seed: 3 });
      p.with(M.mul(stf, [1, 0, 0, 1, FX, -196]), () => p.put(grip));
      {
        const [x, y] = M.pt(chest, 0, -232);
        p.pool(x, y, 150, 74, C2.deep, 0.8);
      }
      p.with(chest, () => {
        p.put(fur);
        p.put(clasp);
      });
      {
        const [x, y] = M.pt(chest, 0, -282);
        p.pool(x, y, 84, 40, "#3a3a34", 0.75);
      }
      p.with(head, () => {
        p.put(helm);
        const up = R(t).up;
        c.translate(yaw * 7, -2 * up);
        p.put(face);
        c.translate(0, -3 * up);
        eyes(p, [[-21 + yaw, -342, 12, 8, 0.18, 1], [21 + yaw, -342, 12, 8, 0.18, -1]], max2(blink(t, 0), mv("squint", t)), d, { almond: 1 });
        c.translate(-yaw * 4, 5 * up - mv("hop", t));
        p.with(M.about(0, -398, mv("tilt", t)), () => p.put(crown));
      });
      if (arm) {
        c.save();
        left.trace(c, lO, 0.8, 14);
        c.rect(-900, -900, 1800, 1800);
        c.clip("evenodd");
        c.beginPath();
        p.with(chest, () => {
          c.moveTo(-58, -302);
          c.bezierCurveTo(-94, -296, -116, -268, -124, -228);
          c.lineTo(-100, -190);
          c.lineTo(100, -190);
          c.lineTo(125, -227);
          c.bezierCurveTo(117, -268, 94, -296, 58, -302);
          c.bezierCurveTo(30, -286, -30, -286, -58, -302);
          c.closePath();
          c.rect(-900, -900, 1800, 1800);
        });
        c.clip("evenodd");
        freeArm(p, arm);
        c.restore();
      }
    }
  };
}

// src/index.js
var PACE = 1.5;
var W2 = 852;
var H = 1846;
var BOX = [30, 430, 822, 1180];
var FOOT = [426, 1090];
function mount(host, index = 0, options = {}) {
  const doc = host.ownerDocument, view = doc.defaultView, el = canvas(doc, 1, 1), c = el.getContext("2d"), play = programme(options);
  el.setAttribute("aria-hidden", "true");
  el.style.cssText = `position:absolute;pointer-events:none;left:${BOX[0] / W2 * 100}%;top:${BOX[1] / H * 100}%;width:${(BOX[2] - BOX[0]) / W2 * 100}%;height:${(BOX[3] - BOX[1]) / H * 100}%`;
  host.append(el);
  const tile = grainTile(doc);
  const art = artwork(doc, () => {
    if (!dead && king) draw(last);
  });
  let king, p, scale = 0, last = 0, dead = false;
  const targets = options.interactive ? controls(host, (spot) => {
    if (dead) return;
    const name = { crown: "adjust", face: "chuckle", lantern: "light", cloak: "cloak" }[spot];
    if (options.calm?.()) {
      play.request(name, 0);
      draw({ adjust: 0.55, chuckle: 1.58, light: 2.5, cloak: 2.65 }[name] / PACE);
      return;
    }
    play.request(name, last * PACE);
  }) : null;
  const fit = () => {
    const w = host.clientWidth || W2, s = Math.min(2.6, Math.max(0.5, w / W2 * Math.min(3, view.devicePixelRatio || 1)));
    if (king && Math.abs(s - scale) < 4e-3) return false;
    scale = s;
    el.width = Math.round((BOX[2] - BOX[0]) * s);
    el.height = Math.round((BOX[3] - BOX[1]) * s);
    king ??= harborKing(art, play);
    p = painter(c, tile);
    return true;
  };
  const light = (x, y, r, h, a) => {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, css2(h, a));
    g.addColorStop(0.45, css2(h, a * 0.42));
    g.addColorStop(1, css2(h, 0));
    return g;
  };
  const draw = (t) => {
    if (dead) return;
    t = Math.max(0, +t || 0);
    last = t;
    t *= PACE;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = "source-over";
    c.globalAlpha = 1;
    c.clearRect(0, 0, el.width, el.height);
    c.setTransform(scale, 0, 0, scale, (FOOT[0] - BOX[0]) * scale, (FOOT[1] - BOX[1]) * scale);
    c.imageSmoothingQuality = "high";
    king.draw(t, p);
    const head = king.head(t), lamp = king.glow(t);
    accents(p, play, t, head, lamp);
    targets?.update(head, lamp);
    const X0 = BOX[0] - FOOT[0], Y0 = BOX[1] - FOOT[1], w = BOX[2] - BOX[0], h = BOX[3] - BOX[1], wash = (s) => {
      c.fillStyle = s;
      c.fillRect(X0, Y0, w, h);
    }, flick = 1 + 0.05 * sin2(t * 2.3) * wake(t) + 0.035 * sin2(t * 3.7 + 1) * wake(t);
    const [gx, gy, gk] = king.glow(t), pulse = gk * (1 + 0.04 * sin2(t * 1.7) * wake(t));
    c.globalCompositeOperation = "source-atop";
    wash(p.ramp([0, -500], [0, 0], [[0, "#1c3f57", 0.2], [0.5, "#1c4a50", 0.08], [0.82, "#5a3c1c", 0.05], [1, "#5f401f", 0.2]]));
    wash(p.ramp([-250, 0], [250, 0], [[0, "#ffb65a", 0.15 * flick], [0.3, "#ffb65a", 0], [0.72, "#ffb65a", 0], [1, "#ffb65a", 0.2 * flick]]));
    wash(light(gx, gy, 250, "#ffb45e", 0.42 * pulse));
    c.globalCompositeOperation = "destination-over";
    for (const [x, r, k] of king.shadow(t)) {
      c.save();
      c.translate(x, -1);
      c.scale(1, 0.24);
      c.fillStyle = light(0, 0, r * 1.5, "#120b06", 0.95 * k);
      c.beginPath();
      c.arc(0, 0, r * 1.5, 0, tau2);
      c.fill();
      c.restore();
    }
    c.save();
    c.translate(0, -3);
    c.scale(1, 0.15);
    c.fillStyle = light(0, 0, king.spread, "#1a1009", 0.85);
    c.beginPath();
    c.arc(0, 0, king.spread, 0, tau2);
    c.fill();
    c.restore();
    c.globalCompositeOperation = "source-over";
    c.fillStyle = light(gx, gy, 105, "#ffbf6b", 0.34 * pulse);
    c.beginPath();
    c.arc(gx, gy, 105, 0, tau2);
    c.fill();
  };
  const restore = () => {
    if (dead) return;
    p = painter(c, tile);
    draw(last);
  };
  el.addEventListener("contextrestored", restore);
  fit();
  draw(0);
  const watch = view.ResizeObserver ? new view.ResizeObserver(() => {
    if (!dead && fit()) draw(last);
  }) : null;
  watch?.observe(host);
  return { draw, ready: art.painted, still: () => draw(0), destroy() {
    if (dead) return;
    dead = true;
    targets?.destroy();
    art.destroy();
    el.removeEventListener("contextrestored", restore);
    watch?.disconnect();
    el.remove();
    el.width = el.height = 0;
    king = p = null;
  } };
}
export {
  mount
};
