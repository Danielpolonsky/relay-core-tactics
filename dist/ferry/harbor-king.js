// Relay: Harbor King for the Home screen. Bundled from src/ by build.cjs. No external loads, no timers.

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
var field = (seed, cells, oct) => {
  const out = new Float32Array(N * N);
  let amp = 1, sum = 0;
  for (let o = 0; o < oct; o++) {
    const c = cells << o, r = rand(seed + o * 97), g = new Float32Array(c * c).map(() => r()), k = c / N;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let fx = x * k, fy = y * k, ix = fx | 0, iy = fy | 0;
      fx -= ix;
      fy -= iy;
      fx = fx * fx * (3 - 2 * fx);
      fy = fy * fy * (3 - 2 * fy);
      const a = g[iy * c + ix], b = g[iy * c + (ix + 1) % c], d = g[(iy + 1) % c * c + ix], e = g[(iy + 1) % c * c + (ix + 1) % c];
      out[y * N + x] += amp * (a + (b - a) * fx + (d - a) * fy + (a - b - d + e) * fx * fy);
    }
    sum += amp;
    amp *= 0.55;
  }
  for (let i = 0; i < out.length; i++) out[i] /= sum;
  return out;
};
var F;
var fields = () => F || (F = { edge: field(3, 24, 2), edge2: field(11, 24, 2), wash: field(5, 8, 3), grain: field(7, 128, 1), speck: field(19, 64, 2) });
var at = (f, x, y) => {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, a = f[(iy & mask) * N + (ix & mask)], b = f[(iy & mask) * N + (ix + 1 & mask)], c = f[(iy + 1 & mask) * N + (ix & mask)], d = f[(iy + 1 & mask) * N + (ix + 1 & mask)];
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
};
var rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
var sm = (x) => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
var canvas = (doc, w, h) => {
  const c = doc.createElement("canvas");
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  return c;
};
var ctxOf = (c) => c.getContext("2d", { willReadFrequently: true });
function bake(doc, scale, [x0, y0, x1, y1], draw) {
  const { edge, edge2, wash, grain, speck } = fields(), w = Math.ceil((x1 - x0) * scale), h = Math.ceil((y1 - y0) * scale);
  const out = canvas(doc, w, h), o = out.getContext("2d"), tmp = canvas(doc, w, h), t = ctxOf(tmp), lay = canvas(doc, w, h), l = lay.getContext("2d");
  let n = 0;
  const shape2 = (d, color, opt = {}) => {
    n++;
    t.setTransform(1, 0, 0, 1, 0, 0);
    t.clearRect(0, 0, w, h);
    t.setTransform(scale, 0, 0, scale, -x0 * scale, -y0 * scale);
    t.fillStyle = t.strokeStyle = "#fff";
    const path = typeof d === "string" ? new Path2D(d) : d;
    if (opt.line) {
      t.lineWidth = opt.line;
      t.lineCap = opt.cap || "round";
      t.lineJoin = "round";
      t.stroke(path);
    } else t.fill(path, opt.rule || "nonzero");
    const src = t.getImageData(0, 0, w, h).data, img = l.createImageData(w, h), px = img.data, rough = (opt.rough ?? 1) * 0.42 * scale, sp = (opt.grain ?? 1) * 0.62;
    const A = (x, y) => {
      if (x < 0 || y < 0 || x >= w - 1 || y >= h - 1) return 0;
      const ix = x | 0, iy = y | 0, fx = x - ix, fy = y - iy, i = (iy * w + ix) * 4 + 3;
      return ((src[i] * (1 - fx) + src[i + 4] * fx) * (1 - fy) + (src[i + w * 4] * (1 - fx) + src[i + w * 4 + 4] * fx) * fy) / 255;
    };
    const base = rgb(color), sh = (opt.sh || []).map((s) => [s[0], s[1], s[2] - s[0], s[3] - s[1], 1 / ((s[2] - s[0]) ** 2 + (s[3] - s[1]) ** 2), rgb(s[4]), s[5] ?? 1]), ro = (opt.ro || []).map((s) => [s[0], s[1], s[2], s[3], rgb(s[4]), s[5] ?? 1]), rim = (opt.rim || []).map((s) => [s[0] * scale, s[1] * scale, rgb(s[2]), s[3] ?? 1]);
    const sx = n * 37, sy = n * 61, soft = opt.soft ?? 0.6;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const ux = x / scale + x0, uy = y / scale + y0, ex = (at(edge, ux * 1.35 + sx, uy * 1.35 + sy) - 0.5) * 3.4 * rough, ey = (at(edge2, ux * 1.35 + sx, uy * 1.35 + sy) - 0.5) * 3.4 * rough;
      const a = A(x + ex, y + ey);
      if (a < 4e-3) continue;
      const g = at(grain, ux * 1.5 + sx, uy * 1.5 + sy) - 0.5, ws = at(wash, ux * 1.1 + sy, uy * 1.6 + sx) - 0.5, s = at(speck, ux * 1.3 + sy, uy * 1.3 + sx);
      let r = base[0], G = base[1], b = base[2];
      const mix = (c, k2) => {
        r += (c[0] - r) * k2;
        G += (c[1] - G) * k2;
        b += (c[2] - b) * k2;
      };
      for (const q of sh) mix(q[5], sm(((ux - q[0]) * q[2] + (uy - q[1]) * q[3]) * q[4] + (g * 0.8 + ws * 0.35) * soft * 0.75) * q[6]);
      for (const q of ro) {
        const D = Math.hypot(ux - q[0], uy - q[1]);
        mix(q[4], sm(1 - (D - q[2]) / (q[3] - q[2]) + (g * 0.8 + ws * 0.3) * soft * 0.75) * q[5]);
      }
      for (const q of rim) {
        const m = 1 - A(x + ex + q[0], y + ey + q[1]);
        if (m > 0) mix(q[2], sm(m + g * 0.7 * soft) * q[3]);
      }
      const k = 1 + (ws * 0.16 + g * 0.15) * sp + (s > 0.7 ? -0.09 * sp : s < 0.3 ? 0.05 * sp : 0), i = (y * w + x) * 4;
      px[i] = r * k;
      px[i + 1] = G * k;
      px[i + 2] = b * k;
      px[i + 3] = a * 255;
    }
    l.putImageData(img, 0, 0);
    o.globalCompositeOperation = opt.atop ? "source-atop" : "source-over";
    o.globalAlpha = opt.alpha ?? 1;
    o.drawImage(lay, 0, 0);
    o.globalAlpha = 1;
  };
  draw(shape2);
  tmp.width = lay.width = 0;
  return { img: out, x: x0, y: y0, w: w / scale, h: h / scale };
}
var put = (c, p) => c.drawImage(p.img, p.x, p.y, p.w, p.h);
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

// src/motion.js
var PI = Math.PI;
var tau = PI * 2;
var { sin, cos, hypot, abs, min, max, sqrt, atan2, acos } = Math;
var clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
var lerp = (a, b, k) => a + (b - a) * k;
var ease = (x) => {
  x = clamp(x);
  return x * x * x * (x * (x * 6 - 15) + 10);
};
var wake = (t) => ease(t / 3.2);
var hash = (k) => {
  const s = sin(k * 127.1 + 31.7) * 43758.5453;
  return s - Math.floor(s);
};
var turn = (t, k, every) => {
  if (t <= 0) return 0;
  const n = Math.floor(t / every), v = (i) => i <= 0 ? 0 : hash(i * 3.7 + k) * 2 - 1, u = t / every - n;
  return lerp(v(n), v(n + 1), ease((u - 0.45) / 0.55));
};
var blink = (t, k) => {
  let s = 0;
  for (const [every, at2] of [[5.3, 2.1 + k], [8.9, 6.2 - k]]) {
    const u = ((t - at2) % every + every) % every;
    if (t > at2) s = max(s, ease(u / 0.13) * (1 - ease((u - 0.17) / 0.24)));
  }
  return s;
};
var M = {
  id: [1, 0, 0, 1, 0, 0],
  mul: (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]],
  about: (x, y, r, dx = 0, dy = 0) => {
    const c = cos(r), s = sin(r);
    return [c, s, -s, c, x + dx - c * x + s * y, y + dy - s * x - c * y];
  },
  pt: (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]
};
function reach(a, b, l1, l2, side) {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = clamp(hypot(dx, dy), abs(l1 - l2) + 0.01, l1 + l2 - 0.01), k = acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), q = atan2(dy, dx) + side * k;
  return [a[0] + cos(q) * l1, a[1] + sin(q) * l1];
}
var cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
var along = (p, t) => {
  const n = p.length - 1, x = clamp(t) * n, i = min(n - 1, Math.floor(x)), f = x - i, P = (j) => p[j] ?? (j < 0 ? [2 * p[0][0] - p[1][0], 2 * p[0][1] - p[1][1]] : [2 * p[n][0] - p[n - 1][0], 2 * p[n][1] - p[n - 1][1]]);
  return [0, 1].map((k) => cr(P(i - 1)[k], P(i)[k], P(i + 1)[k], P(i + 2)[k], f));
};
var sheet = (ribs) => (u, v) => along(ribs.map((r) => along(r, v)), u);

// src/rig.js
var C = { ink: "#17323c", deep: "#0f232c", teal: "#3d7268", sea: "#578f80", pine: "#28534f", cream: "#ecd5ae", sand: "#c9ac7c", dusk: "#8d9a89", gold: "#c98232", lit: "#f0b459", umber: "#7d4a22", brass: "#a37f45", amber: "#ffc070", glow: "#ffe2ad", eye: "#a4eadb", warm: "#f2b765" };
var css = (h, a) => {
  const [r, g, b] = rgb(h);
  return `rgba(${r},${g},${b},${a})`;
};
function skeleton(o) {
  const rock = (t) => wake(t) * (0.62 * sin(0.56 * t) + 0.38 * sin(0.363 * t)), breath = (t) => wake(t) * (0.5 - 0.5 * cos(tau * t / 4.7 + 0.3 * sin(0.31 * t)));
  const deed = o.deed, also = o.also, look = (t) => also.look(turn(t, o.seed ?? 1, 6.1), t);
  const chest = (t) => {
    const r = rock(t), b = breath(t), hip2 = M.about(0, o.hip, r * 0.011, r * (o.sway ?? 7) + also.shift(t), r * r * 1.4 + (1 - b) * wake(t) * 0.8);
    return M.mul(hip2, M.about(0, o.hip, -r * (o.lean ?? 0.026) + also.lean(t), 0, -b * (o.breath ?? 3.2)));
  };
  const hip = (t) => {
    const r = rock(t);
    return M.about(0, o.hip, r * 0.011, r * (o.sway ?? 7) + also.shift(t), r * r * 1.4 + (1 - breath(t)) * wake(t) * 0.8);
  };
  const head = (t) => M.mul(chest(t), M.about(0, o.neck, rock(t - 0.45) * 0.034 + look(t - 0.12) * (o.tilt ?? 0.035) + deed(t - 0.2) * (o.nod ?? 0) + also.head(t), look(t) * (o.turn ?? 2.5), -breath(t - 0.25) * 1.1));
  const k = o.size ?? 1, big = [k, 0, 0, k, 0, o.neck * (1 - k) + (o.sink ?? 0)], crownd = (t) => M.mul(head(t), big);
  return { rock, breath, deed, look, chest, hip, head: crownd };
}
function cloth(ribs, o = {}) {
  const f = sheet(ribs), K = 12;
  const place = (u, v) => {
    const [x, y] = f(u, v);
    return [x, y, u, v];
  };
  const poly = (list) => {
    const out = new Float32Array(list.length * 4);
    list.forEach((p, i) => out.set(place(p[0], p[1]), i * 4));
    return out;
  };
  const line = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => [lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)]);
  const run = (fu, v0, v1, n = 22) => Array.from({ length: n + 1 }, (_, i) => {
    const v = lerp(v0, v1, i / n);
    return [clamp(fu(v)), v];
  });
  const hem = o.hem || (() => 1);
  const outline = () => poly([...run(() => 0, 0, hem(0)), ...line([0, 1], [1, 1], o.n ?? 64).map(([u]) => [u, hem(u)]), ...run(() => 1, hem(1), 0)]);
  const strip = (a, b, v0 = 0, v1 = null, n = 26) => {
    const A = clamp(a(1)), B = clamp(b(1)), down = run(a, v0, v1 ?? hem(A), n), up = run(b, v1 ?? hem(B), v0, n), foot = v1 == null ? line([A, 1], [B, 1], 12).map(([u]) => [u, hem(u)]) : [];
    return poly([...down, ...foot, ...up]);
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
    const k = clamp(v) * K, i = min(K - 1, k | 0), q = k - i, a = ms[i], b = ms[i + 1], X = a[0] * x + a[2] * y + a[4], Y = a[1] * x + a[3] * y + a[5], X2 = b[0] * x + b[2] * y + b[4], Y2 = b[1] * x + b[3] * y + b[5];
    const w = wake(t0) * amp * v ** 1.7, s = t0 * sp, z = 0.6 * sin(1.12 * s - 2.5 * v + 4.2 * u + ph) + 0.4 * sin(0.67 * s - 1.6 * v - 2.6 * u + ph * 1.7) + 0.16 * sin(1.9 * s - 4 * v + 9 * u), zy = 0.7 * sin(0.93 * s - 2.1 * v + 5 * u + ph + 1) - 0.7 * sin(1 + ph + 5 * u - 2.1 * v) * 0;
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
  return { begin, poly, outline, strip, trace, spot, hem, run };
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
    for (const [k, h, al] of stops) g.addColorStop(k, css(h, al ?? 1));
    return g;
  };
  const fill = (style, gx = 0, gy = 0, k = 1) => {
    c.fillStyle = style;
    c.fill();
    if (k) grain(gx, gy, k);
  };
  const limb = (a, b, d, w, stops, o = {}) => {
    const n = 18, pts = [], q0 = [2 * b[0] - (a[0] + d[0]) / 2, 2 * b[1] - (a[1] + d[1]) / 2], soft = o.soft ?? 0.55, bx = lerp((a[0] + d[0]) / 2, b[0], 1 + soft * 0.5), by = lerp((a[1] + d[1]) / 2, b[1], 1 + soft * 0.5), v0 = o.from ?? 0, v1 = o.to ?? 1;
    const L = [], R = [];
    for (let i = 0; i <= n; i++) {
      const v = lerp(v0, v1, i / n), m = 1 - v, x = m * m * a[0] + 2 * m * v * bx + v * v * d[0], y = m * m * a[1] + 2 * m * v * by + v * v * d[1], tx = 2 * m * (bx - a[0]) + 2 * v * (d[0] - bx), ty = 2 * m * (by - a[1]) + 2 * v * (d[1] - by), l = hypot(tx, ty) || 1, h = along(w.map((z) => [z, 0]), v)[0], r = wander(i * 1.3 + (o.seed ?? 0)) * 0.9;
      L.push([x - ty / l * (h + r), y + tx / l * (h + r)]);
      R.unshift([x + ty / l * (h - r), y - tx / l * (h - r)]);
    }
    c.beginPath();
    [...L, ...R].forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]));
    c.closePath();
    fill(typeof stops === "string" ? stops : ramp(o.g0 || a, o.g1 || d, stops), a[0], a[1], o.grain ?? 1);
    return { dir: atan2(d[1] - by, d[0] - bx) };
  };
  const with_ = (m, f) => {
    c.save();
    c.transform(...m);
    f();
    c.restore();
  };
  const orb = (x, y, r, k, h = C.amber, rim = C.glow) => {
    const g = c.createRadialGradient(x - r * 0.25, y - r * 0.3, 0, x, y, r);
    g.addColorStop(0, css(rim, 1));
    g.addColorStop(0.55, css(h, 1));
    g.addColorStop(1, css(C.gold, 1));
    c.fillStyle = g;
    c.beginPath();
    c.arc(x, y, r, 0, tau);
    c.fill();
    c.fillStyle = css("#fff3d6", 0.25 + 0.5 * k);
    c.beginPath();
    c.arc(x, y, r * 0.55, 0, tau);
    c.fill();
  };
  const pool = (x, y, rx, ry, h, a) => {
    c.save();
    c.globalCompositeOperation = "source-atop";
    c.translate(x, y);
    c.scale(1, ry / rx);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, css(h, a));
    g.addColorStop(0.5, css(h, a * 0.5));
    g.addColorStop(1, css(h, 0));
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, rx, 0, tau);
    c.fill();
    c.restore();
  };
  return { c, pool, grain, ramp, fill, limb, with: with_, orb, put: (p) => put(c, p) };
}
function eyes(p, list, shut, k, o = {}) {
  const { c } = p;
  for (const [x, y, w, h, slant = 0, side = 1] of list) {
    const o1 = max(0.06, 1 - shut), H2 = h * o1;
    const g = c.createRadialGradient(x, y, 0, x, y, w * 2.3);
    g.addColorStop(0, css(C.eye, 0.34 * (1 - shut * 0.7) * (0.85 + 0.3 * k)));
    g.addColorStop(1, css(C.eye, 0));
    c.fillStyle = g;
    c.beginPath();
    c.arc(x, y, w * 2.3, 0, tau);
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
    } else c.ellipse(0, 0, w, H2, 0, 0, tau);
    const e = c.createLinearGradient(0, -h, 0, h);
    e.addColorStop(0, "#d6fbf1");
    e.addColorStop(0.6, C.eye);
    e.addColorStop(1, "#5fb6a8");
    c.fillStyle = e;
    c.fill();
    c.restore();
  }
}

// src/parts.js
var RIM = [-2.6, 1.4, C.warm, 0.75];
var RIML = [2.2, 1.2, C.warm, 0.4];
var shift = (d, x, y = 0) => d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_, a, b) => `${+a + x} ${+b + y}`);
var ball = (s, x, y, r, col = C.gold, hi = C.lit, lo = C.umber) => s(`M${x} ${y - r} a${r} ${r} 0 1 0 .1 0Z`, col, { ro: [[x - r * 0.3, y - r * 0.35, r * 0.1, r * 1.1, hi, 0.95]], sh: [[x, y, x + r * 0.35, y + r, lo, 0.65]] });
var boot = (s, x, cuff = C.cream, k = 1) => {
  const q = (d) => shift(d, x);
  s(q("M-19 -50 L19 -50 C20 -32 27 -22 29 -9 C30 -1 22 0 0 0 C-22 0 -30 -1 -29 -9 C-27 -22 -20 -32 -19 -50Z"), C.ink, { ro: [[x - 6, -18, 2, 26, "#2b515a", 0.6]], sh: [[0, -20, 0, -1, C.deep, 0.7]] });
  s(q("M-21 -51 C-8 -46 8 -46 21 -51 L23 -35 C8 -29 -8 -29 -23 -35Z"), cuff, { sh: [[x - 22, 0, x + 22, 0, C.sand, 0.55]] });
};
var hand = (S, k = 1) => ({
  palm: S.bake([-20 * k, -20 * k, 20 * k, 20 * k], (s) => s(new Path2D(`M${-14 * k} ${-12 * k} C${-6 * k} ${-18 * k} ${9 * k} ${-17 * k} ${14 * k} ${-10 * k} L${15 * k} ${10 * k} C${9 * k} ${18 * k} ${-7 * k} ${18 * k} ${-14 * k} ${12 * k}Z`), C.deep)),
  grip: S.bake([-20 * k, -20 * k, 20 * k, 20 * k], (s) => {
    for (let i = 0; i < 4; i++) {
      const y = (-12 + i * 7.6) * k;
      s(`M${-13 * k} ${y - 3 * k} C${-3 * k} ${y - 6 * k} ${10 * k} ${y - 5 * k} ${13 * k} ${y} C${12 * k} ${y + 5 * k} ${-2 * k} ${y + 5 * k} ${-13 * k} ${y + 4 * k}Z`, C.ink, { rough: 0.5, sh: [[0, y, 0, y + 6 * k, C.deep, 0.8]], ro: [[3 * k, y - 3 * k, 1, 9 * k, "#35606a", 0.7]] });
    }
  })
});
var ballCrown = (s, y = 0) => {
  const q = (d) => shift(d, 0, y);
  s(q("M-47 -396 L-60 -450 C-48 -444 -37 -434 -29 -421 C-20 -438 -9 -454 0 -472 C9 -454 20 -438 29 -421 C37 -434 48 -444 60 -450 L47 -396 C20 -386 -20 -386 -47 -396Z"), C.gold, { sh: [[0, -430 + y, 0, -388 + y, C.umber, 0.65], [-10, -440 + y, -50, -400 + y, C.lit, 0.5]], rim: [[-2.4, 1.4, C.lit, 0.9]] });
  for (const [x, b, r] of [[-62, -455, 10], [0, -478, 11.5], [62, -455, 10]]) ball(s, x, b + y, r);
  s(q("M-49 -402 C-20 -390 20 -390 49 -402 L48 -387 C20 -375 -20 -375 -48 -387Z"), C.cream, { sh: [[-10, 0, 48, 0, C.sand, 0.7]] });
  s(q("M0 -440 L11 -420 L0 -400 L-11 -420Z"), C.teal, { sh: [[-6, -430 + y, 8, -406 + y, C.pine, 0.9]] });
  s(q("M0 -440 L-11 -420 L0 -416Z"), C.eye, { alpha: 0.9 });
};

// src/actions.js
var bump = (u, rise, hold, fall) => ease(u / rise) * (1 - ease((u - rise - hold) / fall));
var ACTIONS = { bow: 5.7, light: 6.3, cloak: 6.7 };
var shape = { bow: (u) => bump(u, 1.9, 1.5, 2.3), light: (u) => bump(u, 1.8, 2, 2.5), cloak: (u) => bump(u - 0.45, 2, 1, 3.25), gather: (u) => bump(u, 0.7, 0.1, 1.1) };
var rand2 = (seed) => () => {
  seed = seed + 1831565813 | 0;
  let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};
function programme({ seed = Math.random() * 2 ** 32, first } = {}) {
  const r = rand2(seed | 0), names = Object.keys(ACTIONS), list = [];
  const add = () => {
    const n = list.length, a = list[n - 1], b = list[n - 2], c = list[n - 3];
    let from = names.filter((k) => k !== a?.name);
    if (b && c && c.name === a.name) from = from.filter((k) => k !== b.name);
    const name = !n && first ? first : from[Math.floor(r() * from.length)], start = n ? a.end + 2.6 + 4.6 * r() ** 1.3 : first ? 3.4 : 2.4 + 1.6 * r();
    list.push({ name, start, end: start + ACTIONS[name] });
  };
  let near = 0;
  const at2 = (t) => {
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
  const value = (name, form = name) => (t) => {
    if (t <= 0) return 0;
    const e = at2(t);
    return e.name === name && t > e.start ? shape[form](t - e.start) : 0;
  };
  return { bow: value("bow"), light: value("light"), cloak: value("cloak"), gather: value("cloak", "gather"), at: at2, list };
}

// src/harbor-king.js
function harborKing(S, play = programme()) {
  const sk = skeleton({ hip: -128, neck: -296, size: 1.17, sink: 16, sway: 11, lean: 0.034, breath: 4.6, seed: 1, deed: play.bow, also: {
    lean: (t) => play.cloak(t) * 0.045 - play.light(t) * 0.022,
    shift: (t) => play.cloak(t) * 5,
    head: (t) => play.cloak(t - 0.2) * -0.05 - play.light(t - 0.2) * 0.045,
    look: (y, t) => {
      const c = play.cloak(t - 0.05), l = play.light(t);
      return y * (1 - c - l) - 0.95 * c + 0.95 * l;
    }
  }, nod: 0.05, turn: 5, tilt: 0.055 });
  const feet = S.bake([-80, -60, 82, 4], (s) => {
    boot(s, -42);
    boot(s, 44);
  });
  const fur = S.bake([-130, -312, 130, -186], (s) => {
    s("M-58 -302 C-94 -296 -116 -268 -124 -228 L-110 -238 L-109 -216 L-94 -232 C-88 -224 -80 -216 -72 -206 L-66 -221 C-50 -208 -30 -200 -11 -194 L-2 -206 L10 -194 C32 -200 50 -208 67 -222 L74 -206 C82 -216 90 -224 96 -233 L110 -215 L111 -238 L125 -227 C117 -268 94 -296 58 -302 C30 -286 -30 -286 -58 -302Z", C.cream, { rough: 1.3, sh: [[0, -262, 0, -196, C.sand, 0.55], [30, -250, 128, -226, C.sand, 0.25], [-60, -250, -124, -222, C.dusk, 0.4]], ro: [[0, -296, 40, 84, "#8f8a72", 0.8]], rim: [RIM, RIML] });
    s("M-100 -262 C-92 -250 -88 -244 -86 -234 M-66 -262 C-62 -248 -56 -240 -50 -230 M62 -262 C60 -248 56 -240 48 -230 M98 -262 C92 -250 88 -244 88 -234 M-26 -240 C-24 -230 -18 -222 -12 -216 M28 -240 C26 -230 20 -222 14 -216", C.sand, { line: 3, alpha: 0.7 });
  });
  const clasp = S.bake([-26, -238, 26, -184], (s) => {
    s("M0 -234 a23 23 0 1 0 .1 0Z", C.gold, { ro: [[-7, -219, 2, 20, C.lit, 0.9]], sh: [[0, -214, 14, -188, C.umber, 0.7]] });
    s("M0 -227 a16 16 0 1 0 .1 0Z", C.ink);
    s("M0 -225 L9 -211 L0 -197 L-9 -211Z", C.sea, { sh: [[-6, -220, 8, -200, C.pine, 0.9]] });
    s("M0 -225 L-9 -211 L0 -209Z", C.eye, { alpha: 0.8 });
  });
  const helm = S.bake([-92, -412, 92, -284], (s) => {
    for (const k of [-1, 1]) s(`M${66 * k} -372 C${88 * k} -372 ${90 * k} -318 ${66 * k} -316 C${52 * k} -318 ${52 * k} -370 ${66 * k} -372Z`, C.brass, { ro: [[70 * k - 5, -356, 2, 20, C.lit, 0.85]], sh: [[66 * k, -346, 70 * k, -316, C.umber, 0.8]] });
    s("M-63 -346 C-64 -386 -38 -404 0 -404 C38 -404 64 -386 63 -346 C62 -310 40 -290 0 -288 C-40 -290 -62 -310 -63 -346Z", C.ink, { sh: [[0, -340, 0, -292, C.deep, 0.8]], rim: [[-2.4, 1.5, C.sea, 0.7], [2, 1.2, C.teal, 0.6]] });
  });
  const face = S.bake([-62, -402, 62, -286], (s) => {
    s("M-55 -350 C-52 -384 -30 -396 0 -396 C30 -396 52 -384 55 -350 C54 -326 46 -310 33 -300 L0 -291 L-33 -300 C-46 -310 -54 -326 -55 -350Z", C.cream, { sh: [[0, -372, 0, -296, C.sand, 0.7], [14, -350, 58, -338, C.sand, 0.4]], rim: [RIML, RIM] });
    s("M0 -371 C16 -382 40 -376 45 -350 C46 -328 36 -310 22 -302 L0 -294 L-22 -302 C-36 -310 -46 -328 -45 -350 C-40 -376 -16 -382 0 -371Z", C.deep, { ro: [[0, -340, 8, 50, "#1b3a43", 0.7]] });
    s("M0 -334 L9 -322 L0 -303 L-9 -322Z", C.gold, { sh: [[-4, -326, 8, -312, C.umber, 0.8]] });
    s("M0 -334 L-9 -322 L0 -318Z", C.lit);
  });
  const crown = S.bake([-78, -494, 78, -372], (s) => ballCrown(s));
  const staff = S.bake([-34, -414, 34, 2], (s) => {
    s("M-4.5 -350 L4.5 -350 L5.5 -4 Q0 3 -5.5 -4Z", C.ink, { sh: [[0, -200, 0, 0, C.deep, 0.7]], rim: [[-1.8, 0, C.warm, 0.55]] });
    s("M-8 -346 L8 -346 L6 -326 L-6 -326Z M-7 -14 L7 -14 L6 -1 L-6 -1Z", C.gold, { sh: [[-6, 0, 8, 0, C.umber, 0.7]] });
    s("M0 -408 a31 31 0 1 0 .1 0Z", C.gold, { ro: [[-9, -388, 4, 28, C.lit, 0.8]], sh: [[0, -376, 16, -346, C.umber, 0.8]] });
    s("M0 -398 a21 21 0 1 0 .1 0Z", C.umber);
  });
  const { palm, grip } = hand(S);
  let shoulder = [-60, -272];
  const unfurl = (out, u, v, t, k) => {
    const across = 1 - clamp(u);
    if (!across) return;
    const late = t - 0.42 * v - 0.2 * across, open = play.cloak(late) - 0.16 * play.gather(late), a = open * 0.52 * k * across ** 0.9 * (0.45 + 0.55 * v);
    if (!open) return;
    const x = out[0] - shoulder[0], y = out[1] - shoulder[1], n = cos(a), m = sin(a), roll = open * v * v * across * 9 * k;
    out[0] = shoulder[0] + n * x - m * y;
    out[1] = shoulder[1] + m * x + n * y + roll * sin(3.1 * t - 5 * u - 2.2 * v);
  };
  const back = cloth([[[-62, -270], [-124, -206], [-184, -126], [-226, -52]], [[-40, -274], [-88, -200], [-128, -110], [-150, -16]], [[-10, -274], [-16, -190], [-34, -100], [-50, -34]], [[30, -274], [48, -190], [60, -100], [70, -22]], [[46, -272], [80, -200], [104, -116], [128, -26]], [[56, -268], [98, -206], [126, -132], [168, -58]]], { lag: 0.85, wave: 14, hem: (u) => 1 - 0.05 * sin(u * 19), pull: (out, u, v, t) => unfurl(out, u / 0.42, v, t, 0.93) });
  const bO = back.outline(), bF = [[0.12, 0.2], [0.3, 0.42], [0.62, 0.7], [0.8, 0.9]].map(([a, b]) => back.strip((v) => lerp(0.5, a, v), (v) => lerp(0.5, b, v), 0.1));
  const robe = cloth([[[-58, -268], [-62, -190], [-62, -120], [-78, -30]], [[-24, -268], [-26, -190], [-26, -120], [-34, -20]], [[24, -268], [26, -190], [26, -120], [34, -20]], [[58, -268], [62, -190], [62, -120], [78, -30]]], { lag: 0.35, wave: 3, settle: 0.8 });
  const rO = robe.outline(), rT = robe.strip((v) => 0.34 - 0.05 * v, (v) => 0.66 + 0.05 * v, 0.05, 0.93), rE = robe.strip((v) => 0.31 - 0.06 * v, (v) => 0.69 + 0.06 * v, 0.05, 0.97), rL = robe.strip((v) => 0.02, (v) => 0.16 * v, 0.3), rR = robe.strip((v) => 1 - 0.14 * v, (v) => 0.99, 0.3);
  const left = cloth([[[-70, -280], [-142, -226], [-172, -142], [-262, -86]], [[-58, -284], [-116, -214], [-136, -118], [-218, -20]], [[-42, -284], [-80, -206], [-86, -112], [-146, -4]], [[-18, -274], [-46, -206], [-44, -130], [-88, -28]]], { lag: 0.75, wave: 17, phase: 0.6, hem: (u) => 1 - 0.06 * sin(u * 10.5 + 0.4), pull: (out, u, v, t) => unfurl(out, u, v, t, 1) });
  const lO = left.outline(), lD = left.strip((v) => 0.93 - 0.5 * v * v, (v) => 1, 0), lS = left.strip((v) => 0.9 - 0.62 * v ** 1.5, (v) => 0.94 - 0.44 * v ** 1.6, 0.1), lF = left.strip((v) => 0.35 - 0.33 * v, (v) => 0.42 - 0.2 * v, 0.12), lG = left.strip((v) => 1 - 0.17 * v, (v) => 1, 0.35);
  const right = cloth([[[22, -272], [56, -226], [70, -150], [96, -60]], [[42, -284], [88, -222], [104, -136], [142, -18]], [[60, -284], [122, -224], [140, -136], [192, -34]], [[72, -280], [138, -226], [162, -146], [220, -88]]], { lag: 0.8, wave: 13, phase: 2.2, hem: (u) => 1 - 0.06 * sin(u * 9 + 1) });
  const eO = right.outline(), eS = right.strip((v) => 0.22 + 0.3 * v * v, (v) => 0.24 + 0.52 * v ** 1.4, 0.12), eD = right.strip((v) => 0, (v) => 0.12 + 0.12 * v, 0);
  const FX = 152, FR = 0.045;
  const lift = (t) => 46 * play.light(t), shine = (t) => sk.deed(t) + play.light(t) * (1.15 + 0.22 * sin(2.6 * t));
  const staffAt = (t) => {
    const d = sk.deed(t);
    return M.about(FX, -2, FR + sk.rock(t - 0.2) * 0.012 - d * 0.088 - play.light(t) * 0.02, 0, -lift(t));
  };
  return {
    glow: (t) => {
      const p = M.pt(staffAt(t), FX, -379);
      return [p[0], p[1], 0.55 + 0.45 * shine(t)];
    },
    shadow: (t) => [[-42, 30, 1], [44, 30, 1], [FX, 12 + lift(t) * 0.12, 1 - 0.6 * play.light(t)]],
    spread: 200,
    draw(t, p) {
      const { c, ramp, fill } = p, chest = sk.chest(t), hip = sk.hip(t), head = sk.head(t), stf = staffAt(t), yaw = sk.look(t), d = Math.min(1.2, shine(t)), B = sk.chest;
      shoulder = M.pt(chest, -60, -272);
      back.begin(t, B);
      const o = [chest[4] + chest[2] * -250, chest[5] + chest[3] * -250];
      back.trace(c, bO, 0.8, 1);
      fill(ramp([0, -270], [0, -10], [[0, C.deep], [0.6, C.ink], [1, C.pine]]), ...o);
      for (const q of bF) {
        back.trace(c, q, 0.8, 2);
        fill(css(C.deep, 0.55), ...o, 0);
      }
      for (const k of [-1, 1]) {
        const a = M.pt(hip, 26 * k, -128), f = [43 * k, -40];
        p.limb(a, reach(a, f, 49, 49, -k), f, [30, 24, 18], C.deep);
      }
      p.put(feet);
      robe.begin(t, B, M.id);
      robe.trace(c, rO, 0.8, 3);
      fill(ramp([-70, 0], [80, 0], [[0, C.deep], [0.5, C.ink], [1, C.deep]]), ...o);
      robe.trace(c, rL, 0.6, 5);
      fill(css(C.teal, 0.7), ...o);
      robe.trace(c, rR, 0.6, 6);
      fill(css(C.teal, 0.8), ...o);
      robe.trace(c, rE, 0.8, 7);
      fill(ramp([0, -230], [0, -30], [[0, C.sand], [0.5, C.cream], [1, C.sand]]), ...o);
      robe.trace(c, rT, 0.8, 8);
      fill(ramp([-20, -220], [26, -30], [[0, C.pine], [0.45, C.teal], [1, C.pine]]), ...o);
      right.begin(t, B);
      right.trace(c, eO, 0.8, 11);
      fill(ramp([40, -270], [200, -40], [[0, C.pine], [0.4, C.teal], [1, C.sea]]), ...o);
      right.trace(c, eD, 0.7, 12);
      fill(css(C.ink, 0.85), ...o, 0.6);
      right.trace(c, eS, 0.8, 13);
      fill(ramp([60, -240], [160, -40], [[0, C.sand], [0.5, C.cream], [1, C.cream]]), ...o);
      left.begin(t, B);
      left.trace(c, lO, 0.8, 14);
      fill(ramp([-40, -270], [-220, -40], [[0, C.pine], [0.4, C.teal], [1, C.sea]]), ...o);
      left.trace(c, lD, 0.8, 15);
      fill(ramp([-40, -250], [-150, -20], [[0, C.deep], [1, C.ink]]), ...o);
      left.trace(c, lF, 0.7, 17);
      fill(css(C.ink, 0.7), ...o, 0.5);
      left.trace(c, lS, 0.8, 16);
      fill(ramp([-50, -250], [-200, -20], [[0, C.sand], [0.4, C.cream], [1, C.cream]]), ...o);
      const sh = M.pt(chest, 72, -238), hand2 = M.pt(stf, FX - 9, -194), el = reach(sh, hand2, 66, 62, 1);
      p.with(M.mul(stf, [1, 0, 0, 1, FX, -196]), () => p.put(palm));
      p.with(M.mul(stf, [1, 0, 0, 1, FX, 0]), () => {
        p.put(staff);
        p.orb(0, -377, 17, d);
      });
      const L = p.limb(sh, el, hand2, [32, 27, 19, 13], [[0, C.deep], [0.5, C.ink], [1, "#21464f"]]);
      p.limb(sh, el, hand2, [32, 27, 19, 15], [[0, C.sand], [1, C.cream]], { from: 0.76, to: 0.94, seed: 3 });
      p.with(M.mul(stf, [1, 0, 0, 1, FX, -196]), () => p.put(grip));
      {
        const [x, y] = M.pt(chest, 0, -232);
        p.pool(x, y, 150, 74, C.deep, 0.8);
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
        c.translate(yaw * 7, 0);
        p.put(face);
        eyes(p, [[-21 + yaw, -342, 12, 8, 0.18, 1], [21 + yaw, -342, 12, 8, 0.18, -1]], blink(t, 0), d, { almond: 1 });
        c.translate(-yaw * 4, 0);
        p.put(crown);
      });
    }
  };
}

// src/index.js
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
  let king, p, scale = 0, last = 0, dead = false;
  const fit = () => {
    const w = host.clientWidth || W2, s = Math.min(2.6, Math.max(0.5, w / W2 * Math.min(3, view.devicePixelRatio || 1)));
    if (king && Math.abs(s - scale) < 4e-3) return false;
    scale = s;
    el.width = Math.round((BOX[2] - BOX[0]) * s);
    el.height = Math.round((BOX[3] - BOX[1]) * s);
    const q = Math.min(3.2, Math.max(1.4, s * 1.45));
    king = harborKing({ bake: (box, f) => bake(doc, q, box, f) }, play);
    p = painter(c, tile);
    return true;
  };
  const light = (x, y, r, h, a) => {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, css(h, a));
    g.addColorStop(0.45, css(h, a * 0.42));
    g.addColorStop(1, css(h, 0));
    return g;
  };
  const draw = (t) => {
    if (dead) return;
    t = Math.max(0, +t || 0);
    last = t;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = "source-over";
    c.globalAlpha = 1;
    c.clearRect(0, 0, el.width, el.height);
    c.setTransform(scale, 0, 0, scale, (FOOT[0] - BOX[0]) * scale, (FOOT[1] - BOX[1]) * scale);
    c.imageSmoothingQuality = "high";
    king.draw(t, p);
    const X0 = BOX[0] - FOOT[0], Y0 = BOX[1] - FOOT[1], w = BOX[2] - BOX[0], h = BOX[3] - BOX[1], wash = (s) => {
      c.fillStyle = s;
      c.fillRect(X0, Y0, w, h);
    }, flick = 1 + 0.05 * sin(t * 2.3) * wake(t) + 0.035 * sin(t * 3.7 + 1) * wake(t);
    const [gx, gy, gk] = king.glow(t), pulse = gk * (1 + 0.04 * sin(t * 1.7) * wake(t));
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
      c.arc(0, 0, r * 1.5, 0, tau);
      c.fill();
      c.restore();
    }
    c.save();
    c.translate(0, -3);
    c.scale(1, 0.15);
    c.fillStyle = light(0, 0, king.spread, "#1a1009", 0.85);
    c.beginPath();
    c.arc(0, 0, king.spread, 0, tau);
    c.fill();
    c.restore();
    c.globalCompositeOperation = "source-over";
    c.fillStyle = light(gx, gy, 105, "#ffbf6b", 0.34 * pulse);
    c.beginPath();
    c.arc(gx, gy, 105, 0, tau);
    c.fill();
  };
  fit();
  draw(0);
  const watch = view.ResizeObserver ? new view.ResizeObserver(() => {
    if (!dead && fit()) draw(last);
  }) : null;
  watch?.observe(host);
  return { draw, still: () => draw(0), destroy() {
    if (dead) return;
    dead = true;
    watch?.disconnect();
    el.remove();
    el.width = el.height = 0;
    king = p = null;
  } };
}
export {
  mount
};
