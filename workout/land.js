/* land.js: the first screen of /workout and /workout/v2. One elastic line, and type that has real weight.

   The line is a string. Its shape is the sum of 32 sine waves, each one a damped spring. A landing sends a wave
   to both ends, it comes back, and the line rings the way a loaded bar does.
   A letter is a rigid body on 3 feet. A foot pushes, and holds on until the line pulls away hard: then the letter
   leaves the line, and lands on it again.
   One rule for the type: its weight is the force it puts on the line. Thin in the air, black on impact, and at
   rest it shows its kilos. On a hit the ink falls to the feet of the letter, then swings back up.
   The loop runs in fixed steps of 1/960 s, whatever the screen, and stops when nothing moves. */

import { GLYPHS } from '/workout/glyphs.js';

const N = 32, DT = 1 / 960, K = 6500, D = 26, CAP = .7, { sin, cos, exp, abs, min, max, sqrt, PI } = Math;
export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = t => (t = clamp(t), t * t * (3 - 2 * t));
const near = (dt, tau) => 1 - exp(-dt / tau);
/* the step of a small spring: a slow frame counts for 1/30 s at most, past 44 ms the spring would blow up */
export const short = dt => min(dt, 1 / 30);
export const calm = matchMedia('(prefers-reduced-motion: reduce)');

/* ── the type ───────────────────────────────────────────────────────── */

const A64 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_', ROWS = 12, RISE = .0625, seen = {};
const two = (s, i) => A64.indexOf(s[i]) * 64 + A64.indexOf(s[i + 1]);
/* a character, in em, around the middle of its foot. `c`: its contours, 5 numbers a point (on the curve, x and y at
   300, x and y at 900). `w`: its widths. `low`: how far it dips under the line. `l`, `r`: how far its ink goes left
   and right at 12 heights. Everything comes twice: at 300 and at 900 */
export function glyph(ch) {
  if (seen[ch]) return seen[ch];
  const [head, ...rest] = GLYPHS[ch].split(' '), w = [two(head, 0) / 1000, two(head, 2) / 1000], g = { w, low: [0, 0], l: [[], []], r: [[], []] };
  g.c = rest.map(s => {
    const p = new Float32Array(s.length / 8 * 5);
    for (let i = 0, o = 0; i < s.length; i += 8, o += 5) {
      const x = two(s, i); p[o] = x > 2047 ? 1 : 0;
      p[o + 1] = (x % 2048 - 1024) / 1000 - w[0] / 2; p[o + 2] = (two(s, i + 2) - 1024) / 1000;
      p[o + 3] = (two(s, i + 4) - 1024) / 1000 - w[1] / 2; p[o + 4] = (two(s, i + 6) - 1024) / 1000;
    }
    return p;
  });
  for (const e of [0, 1]) {
    const l = g.l[e], r = g.r[e]; for (let k = 0; k < ROWS; k++) { l[k] = 9; r[k] = -9; }
    let low = 9;
    const dot = (x, y) => { low = min(low, y); for (let k = max(0, Math.ceil((y - .04) / RISE)); k < ROWS && k * RISE <= y + .04; k++) { l[k] = min(l[k], x); r[k] = max(r[k], x); } };
    for (const p of g.c) for (let i = 0, n = p.length; i < n;) {
      const at = j => [p[(j + 1 + 2 * e) % n], p[(j + 2 + 2 * e) % n]], a = at(i), curve = !p[(i + 5) % n], m = at(i + 5), b = curve ? at(i + 10) : m;
      for (let q = 0; q <= 1; q += .04) { const u = 1 - q; curve ? dot(u * u * a[0] + 2 * u * q * m[0] + q * q * b[0], u * u * a[1] + 2 * u * q * m[1] + q * q * b[1]) : dot(mix(a[0], b[0], q), mix(a[1], b[1], q)); }
      i += curve ? 10 : 5;
    }
    g.low[e] = low < -.1 ? 0 : low;   // y and g hang under the line, they stand on their middle
  }
  return seen[ch] = g;
}
const side = (g, s, k, t) => mix(g[s][0][k], g[s][1][k], t);
/* sets a text: the middle of each character in em, tight, and never touching at any height. `bowl`: the angle of the line
   under its two ends. There the heads lean on each other and the feet spread, so the row is wider */
export function set(text, ink, gap = .03, track = -.025, bowl = 0) {
  const x = []; let l = 9, r = -9, was, wt = 0;
  for (const ch of text) {
    const g = glyph(ch), last = x[x.length - 1] ?? 0, tip = bowl && sin(bowl * (1 - 2 * x.length / (text.length - 1))) * RISE; let at = 0;
    if (was) { at = last + (mix(...was.w, ink) + mix(...g.w, ink)) / 2 + track; for (let k = 0; k < ROWS; k++) at = max(at, last + side(was, 'r', k, ink) - side(g, 'l', k, ink) + gap + (wt - tip) * k); }
    for (let k = 0; k < ROWS; k++) { l = min(l, at + side(g, 'l', k, ink) + tip * k); r = max(r, at + side(g, 'r', k, ink) + tip * k); }
    x.push(at); was = g; wt = tip;
  }
  return { x, l, r };
}

/* ── the line ───────────────────────────────────────────────────────── */

export class Line {
  constructor() {
    this.open = 1; this.thick = 5; this.firm = .16;
    for (const k of ['q', 'v', 'f', 'w', 'c', 's']) this[k] = new Float64Array(N + 1);
    for (let n = 1; n <= N; n++) this.s[n] = exp(-1.9 * (n / N) ** 2);   // a foot has a width: no ripple ahead of the wave
  }
  /* x0, len: its two supports. y: its level with nothing on it. sag: how deep `loads` ([x, mass]) bend it, in px.
     k0: an elastic bed under it, it keeps a dent local. The tension follows from the sag */
  tune(o) {
    Object.assign(this, o); if (this.ly == null) this.ly = this.y;
    const { w, c, f } = this, s = new Float64Array(N + 1); this.inv = 2 / this.mass; f.fill(0);
    for (const [x, m] of this.loads) this.pull(x, m * this.g);
    let at = 0, all = 0, e = 0;
    for (let n = 1; n <= N; n++) { w[n] = n * n * (1 + this.bend * n * n) + this.k0; s[n] = f[n] * this.inv / w[n]; c[n] = this.c0 + this.c1 * n * n; }
    for (const [x, m] of this.loads) { at += x * m; all += m; }
    const T = this.sum(s, at / all) / this.sag;
    for (let n = 1; n <= N; n++) { w[n] *= T; e += (n * s[n] / T) ** 2; }
    this.e0 = e; f.fill(0);
  }
  sum(a, x) { const t = PI * (x - this.x0) / this.len, c = 2 * cos(t); let s = sin(t), p = 0, r = 0, k; for (let n = 1; n <= N; n++) { r += a[n] * s; k = c * s - p; p = s; s = k; } return r; }
  at(x) { return this.ly + this.sum(this.q, x); }
  vel(x) { return this.sum(this.v, x); }
  /* its level and its speed in one pass */
  feel(x) { const t = PI * (x - this.x0) / this.len, c = 2 * cos(t), { q, v } = this; let s = sin(t), p = 0, a = 0, b = 0, k; for (let n = 1; n <= N; n++) { a += q[n] * s; b += v[n] * s; k = c * s - p; p = s; s = k; } this.fv = b; return this.fy = this.ly + a; }
  pull(x, F) { const t = PI * (x - this.x0) / this.len, c = 2 * cos(t), f = this.f; let s = sin(t), p = 0, k; for (let n = 1; n <= N; n++) { f[n] += F * s * this.s[n]; k = c * s - p; p = s; s = k; } }
  /* a soft knock at x: a speed in px/s, over a width in px */
  kick(x, speed, wide) { for (let n = 1; n <= N; n++) { const k = n * PI / this.len; this.v[n] += speed * 2.5 * wide / this.len * sin(k * (x - this.x0)) * exp(-((k * wide) ** 2) / 2); } }
  step(dt, brake = 0) {
    const { q, v, f, w, c, inv, grab } = this;
    if (grab) this.pull(grab.x, clamp(this.mass * (9000 * (grab.y - this.at(grab.x)) - 60 * this.vel(grab.x)), -grab.max, grab.max));
    this.ly += (this.y - this.ly) * near(dt, .09);
    let e = 0; for (let n = 1; n <= N; n++) e += (n * q[n]) ** 2;
    const T = 1 + this.firm * max(0, e / this.e0 - 1.6);   // the more it stretches, the harder it pulls back
    for (let n = 1; n <= N; n++) { v[n] = (v[n] + dt * (f[n] * inv - T * w[n] * q[n])) / (1 + dt * (c[n] + brake)); q[n] += dt * v[n]; f[n] = 0; }
  }
  get busy() { let e = abs(this.y - this.ly); for (let n = 1; n <= N; n++) e += abs(this.v[n]); return e > 6 || !!this.grab || this.open < 1; }
  /* edge to edge, thinner where it is pulled longer */
  draw(c, W) {
    if (this.open <= 0) return;
    const half = (W / 2 + 8) * this.open, m = Math.ceil(half / 3), a = W / 2 - half, s = half * 2 / m, up = [], h = this.thick / 2;
    for (let i = 0; i <= m; i++) up.push(this.at(a + s * i));
    const down = [];
    c.beginPath();
    for (let i = 0; i <= m; i++) {
      const d = (up[min(m, i + 1)] - up[max(0, i - 1)]) / (s * (i && i < m ? 2 : 1)), len = sqrt(1 + d * d), t = h / (1 + 3.2 * (len - 1)), x = a + s * i, nx = d / len * t, ny = t / len;
      c[i ? 'lineTo' : 'moveTo'](x + nx, up[i] - ny); down.push(x - nx, up[i] + ny);
    }
    for (let i = m; i >= 0; i--) c.lineTo(down[2 * i], down[2 * i + 1]);
    c.fill();
  }
}

/* ── a letter ───────────────────────────────────────────────────────── */

const PX = new Float64Array(80), PY = new Float64Array(80);
export class Body {
  constructor(line, ch, o) {
    Object.assign(this, { line, ch, x: 0, hx: 0, px: 0, y: 0, vy: 0, a: 0, va: 0, m: 1, hw: 40, fs: 100, g: 1, load: 0, lift: 0, drag: 0, hang: .6, lean: 0, still: 0, stick: 3, bed: 0, vmax: 1e9,
      air: -.22, rest: 1, peak: 1.15, ink: -.22, sl: 0, slv: 0, wet: 1, sq: 0, crush: 0, cv: 0, strain: 0, here: 0, off: 1, sum: 0, free: false, up: null, spin: null, sway: 0, shake: 0, on: [0, 0, 0] }, o);
  }
  get h() { return CAP * this.fs; }
  /* its ink has reached the line: a 4 comes down on its stem, not on the tip of its arm */
  get down() { const g = glyph(this.ch), l = g.l[1][0], r = g.r[1][0], c = cos(this.a) * this.fs, s = sin(this.a) * this.fs; return [l, (l + r) / 2, r].some(x => this.y + x * s > this.line.at(this.x + x * c)); }
  step(G, dt) {
    const L = this.line, m = this.m, on = this.on, ca = this.hw * cos(this.a), sa = this.hw * sin(this.a);
    let ay = G * this.g * (1 + this.load), aa = -14 * this.va, f = 0, by = 0, ba = 0, up = this.up;
    if (up && !up.go) { if (this.off === 0) up.go = 1; else up = null; }   // a throw waits until it stands on the line
    if (up) { if (up.top != null) up.v = sqrt(2 * G * this.g * max(0, this.y - up.top)); ay = up.f ? (-up.f(1 - up.t / up.of) - this.vy) / .012 : (-up.v - this.vy) / max(up.t, dt); up.t -= dt; on[0] = on[1] = on[2] = 1; }
    else if (this.off > .03) { ay *= 1 - this.hang * exp(-((this.vy / (G * .055)) ** 2)); ay -= this.drag * this.vy;
      /* it straightens up in the air, or tips the way the line does (`lean`, in radians at most) and lands on its whole foot */
      aa -= this.lean ? 600 * (this.a - (this.out ? 0 : clamp((L.at(this.x + this.hw) - L.at(this.x - this.hw)) / this.hw / 2, -this.lean, this.lean))) + 20 * this.va : 90 * this.a; }
    if (this.free && this.vy > 0) this.free = false;
    if (this.free) for (let s = -1; s < 2; s++) { const x = this.x + s * ca, p = this.y + s * sa - L.at(x); if (p > 0) L.pull(x, m * K * p); }   // it leaves: the line stays under its feet
    if (!this.free && (this.off < .05 || this.down)) {
      const was = on[0] + on[1] + on[2];
      for (let i = 0; i < 3; i++) {
        const s = i - 1, x = this.x + s * ca, p = this.y + s * sa - L.feel(x), flat = s && this.bed && !this.off ? -this.bed * (L.fy - L.ly) : 0;   // bed: it holds the line flat where it stands
        if (!on[i] && p < 0) { if (flat) L.pull(x, flat); continue; }
        const F = m * (K * p + D * (this.vy + s * this.va * ca - L.fv)) * .667; on[i] = 1;
        L.pull(x, F + flat); f += F; by += F / m; ba += s * F * ca / (m * this.hw * this.hw * .8);
      }
      if (on[0] + on[1] + on[2] && !up) {
        if (!was && this.off > .05 && this.hit) this.hit(this, this.vy - L.vel(this.x));
        /* it is heavy: the line has to pull away hard before it lets go */
        if (f < -this.stick * m * G * this.g) { on[0] = on[1] = on[2] = 0; f = 0; }
        else { ay -= by + this.still * this.vy * (1 + 3 / (1 + abs(this.vy) / (G * .011))); aa -= ba; this.off = 0; }   // big swings live, the last ones die at once
      } else aa -= ba;
    }
    if (!(on[0] + on[1] + on[2])) this.off += dt;
    if (this.lift) { this.here += ((this.off ? 0 : 1) - this.here) * near(dt, .16); if (this.here > .004) { const k = this.lift * m * G * this.here / 2; L.pull(this.x - ca, -k); L.pull(this.x + ca, -k); } }
    this.sum += max(f, 0); this.vy = min(this.vy + ay * dt, this.vmax); this.va = clamp(this.va + aa * dt, -14, 14);
    this.y += this.vy * dt; if (up ? !up.f : this.free) { const p = this.y - L.at(this.x); if (p > 0) this.y -= p * near(dt, .008); }
    this.a += this.va * dt; if (abs(this.a) > .5) { this.a = clamp(this.a, -.5, .5); this.va = 0; }
    if (up && up.t <= 0) { if (!up.f) this.vy = -up.v; this.up = null; this.free = !up.f; this.off = .06; on[0] = on[1] = on[2] = 0; }
  }
  /* the line throws it: up at v px/s after a push of t seconds, or up along f, a speed that changes */
  toss(v, t, f = null) { this.up = { v, t, f, of: t }; this.load = 0; }
  /* or up to a height: the speed follows from where the line lets go */
  hop(top, t) { this.load = 0; if (this.off) { this.vy = -sqrt(2 * this.line.g * this.g * max(0, this.y - top)); this.free = true; } else this.up = { v: 0, top, t, of: t }; }
  /* or out through the top, for good, from the line or from the air */
  leave(v, t) { Object.assign(this, { out: true, vmax: 1e9, g: 1, drag: 0, lift: 0, load: 0, strain: 0, up: null }); if (this.off) { this.vy = -v; this.free = true; } else this.toss(v, t); }
  /* it turns while it flies: `roll` in its own plane (a 9 becomes a 6), or over, like a coin */
  turn(next, time, roll = 0) { this.spin = { next, time, roll, p: 0 }; }
  frame(dt, n, G) {
    const r = this.sum / (n * this.m * G * this.g || 1), free = r < 1 ? mix(this.air, this.rest, r) : mix(this.rest, this.peak, clamp((r - 1) / 2)), to = mix(free, this.peak, this.strain); this.sum = 0;
    this.ink += (to - this.ink) * near(dt, to > this.ink ? .03 : .055);
    /* the ink swings from the feet to the head: a spring at 5 Hz, pushed by the change of force */
    for (let i = 0; i < 4; i++) { this.slv += (clamp(r - 1, -1, 5) * 95 * this.wet - 980 * this.sl - 13 * this.slv) * dt / 4; this.sl += this.slv * dt / 4; }
    this.sq += (clamp((r - 1.15) / 5) - this.sq) * near(dt, .035);
    if (this.crush || this.cv) { this.cv += (-190 * this.crush - 17 * this.cv) * dt; this.crush += this.cv * dt; if (abs(this.crush) + abs(this.cv) < .01) this.crush = this.cv = 0; }
    const s = this.spin; if (s && !this.up) { s.p += dt / s.time; if (s.p >= .5 && s.next) { this.ch = s.next; s.next = null; } if (s.p >= 1) this.spin = null; }
  }
  get busy() { return abs(this.vy) + abs(this.va) * 60 + abs(this.slv) * 20 > 4 || !!this.crush || !!this.up || !!this.spin || this.off > 0; }
  draw(c) {
    const g = glyph(this.ch), f = this.fs, k = this.ink, wet = clamp(this.sl, -.5, .6), low = mix(g.low[0], g.low[1], clamp(k)), ca = cos(this.a + this.shake), sa = sin(this.a + this.shake), s = this.spin, X = this.x + this.sway, Y = this.y - this.line.thick / 2;
    const fast = this.off > 0 ? min(abs(this.vy) / (this.fs * 10), 1) * .055 : 0, wide = 1 - fast * .4, flat = max(-.3, this.crush), tall = (1 - this.sq * .085 + fast) * (1 - flat * .62), fat = this.sq * .06 + flat * .1;
    let cr = 1, sr = 0, cf = 1, sf = 0;
    if (s && s.p > 0) { const e = smooth(s.p) * PI - (s.next ? 0 : PI); if (s.roll) { cr = cos(e * s.roll); sr = sin(e * s.roll); } else { cf = cos(e); sf = sin(e); } }
    c.beginPath();
    for (const p of g.c) {
      const n = p.length / 5;
      for (let i = 0, o = 0; i < n; i++, o += 5) {
        /* the weight of a point: the letter's, plus what the ink does at this height. Under -.3 a stroke has no width left */
        const t = max(-.3, k + wet * (1 - 2 * mix(p[o + 2], p[o + 4], clamp(k)) / CAP));
        let x = mix(p[o + 1], p[o + 3], t), y = mix(p[o + 2], p[o + 4], t) - low - CAP / 2;
        if (sf) { const z = 1 / (1 - y * sf * .5); x *= z; y *= cf * z; }
        if (sr) { const v = x * cr + y * sr; y = y * cr - x * sr; x = v; }
        y = (y + CAP / 2) * tall; x *= wide + fat * (1 - y / CAP);
        PX[i] = X + (x * ca + y * sa) * f; PY[i] = Y + (x * sa - y * ca) * f;
      }
      c.moveTo(PX[0], PY[0]);
      for (let i = 1; i <= n; i++) { const j = i % n; if (p[j * 5]) c.lineTo(PX[j], PY[j]); else { const e = (j + 1) % n; c.quadraticCurveTo(PX[j], PY[j], PX[e], PY[e]); i++; } }
    }
    c.fill();
  }
}

/* letters side by side never overlap: when the line makes them lean on each other, they push each other apart */
export function pack(row, dt, gap = .03, W = 0, edge = 0) {
  for (const b of row) b.px = b.hx;
  for (let turn = 0; turn < 4; turn++) for (let i = 1; i < row.length; i++) {
    const A = row[i - 1], B = row[i], fa = A.fs, fb = B.fs, ga = glyph(A.ch), gb = glyph(B.ch), ca = cos(A.a), sa = sin(A.a), cb = cos(B.a), sb = sin(B.a), ka = clamp(max(A.rest, A.ink)), kb = clamp(max(B.rest, B.ink)); let hit = 0;
    for (let k = 0; k < ROWS; k++) {
      const r = side(ga, 'r', k, ka), t = k * RISE; if (r < -2) continue;
      const dx = A.px + (ca * r + sa * t) * fa - B.px, dy = A.y + (sa * r - ca * t) * fa - B.y, v = (sb * dx - cb * dy) / fb / RISE; if (v < -.5 || v > ROWS - .5) continue;
      const j = clamp(v, 0, ROWS - 1), n = min(ROWS - 2, j | 0), l = min(9, mix(side(gb, 'l', n, kb), side(gb, 'l', n + 1, kb), j - n)); hit = max(hit, (cb * dx + sb * dy) / fb - l + gap);
    }
    A.px -= hit * fb / 2; B.px += hit * fb / 2;
  }
  if (W && row.length) { /* edge to edge, and never cut: the row slides back in */
    let l = 1e9, r = -1e9; for (const b of row) for (let k = 0; k < ROWS; k++) { const g = glyph(b.ch), c = cos(b.a) * b.fs, s = b.px + sin(b.a) * k * RISE * b.fs, e = clamp(b.rest); l = min(l, s + c * side(g, 'l', k, e)); r = max(r, s + c * side(g, 'r', k, e)); }
    const over = max(0, r - W + edge) + min(0, l - edge); for (const b of row) b.px -= over;
  }
  /* the feet slide along the line, never through it */
  for (const b of row) { const x = b.x + (b.px - b.x) * (dt ? near(dt, .02) : 1); if (dt && !b.off) b.y += b.line.at(x) - b.line.at(b.x); b.x = x; }
}

/* ── the stage: the canvas, the clock, the hand, sleep ──────────────── */

const doc = document.documentElement;
export class Stage {
  constructor(root) {
    const cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); root.prepend(cv);
    Object.assign(this, { root, cv, c: cv.getContext('2d'), lines: [], bodies: [], score: [], small: [], shut: [], t: 0, acc: 0, G: 6000, on: 0, seen: true, ready: false, quiet: 0, rate: 1, slow: 0, j: 0, jv: 0 });
    this.tick = this.tick.bind(this); this.paper();
    new IntersectionObserver(e => { this.seen = e[e.length - 1].isIntersecting; if (this.seen) this.wake(); }).observe(root);
    new ResizeObserver(() => this.held ? this.place() : this.mark()).observe(document.querySelector('main')); addEventListener('afterprint', () => this.spot && this.place());
    document.addEventListener('visibilitychange', () => { this.last = 0; });
    new MutationObserver(() => { this.paper(); if (!calm.matches) { const v = this.H * (doc.dataset.theme === 'dark' ? .3 : -.3); for (const b of this.bodies) if (!b.off) b.vy += v; this.wake(); } this.draw(); }).observe(doc, { attributes: true, attributeFilter: ['data-theme'] });
    for (const q of ['(forced-colors: active)', '(prefers-color-scheme: dark)']) matchMedia(q).addEventListener('change', () => { this.paper(); this.draw(); });
  }
  /* the ink takes the colours of the words, so a contrast theme gives it its own */
  paper() { const ink = q => getComputedStyle(this.root.querySelector(q)).color; this.fg = ink('h1'); this.blue = ink('.land-c'); }
  /* the size of the screen, in css px. True when it changed */
  fit() {
    const W = this.root.clientWidth, H = this.root.clientHeight, d = min(devicePixelRatio || 1, 3); if (W === this.W && H === this.H && d === this.d) return false;
    Object.assign(this, { W, H, d, port: W < H * .8, G: 7.3 * H }); this.cv.width = Math.round(W * d); this.cv.height = Math.round(H * d);
    if (this.spot) { clearTimeout(this.held); this.held = setTimeout(() => { this.held = 0; this.mark(); }, 400); this.place(); } else this.mark();
    this.vh = innerHeight; return true;
  }
  /* the place to keep when the phone turns. In the tool: the block 100 px from the top, and how far down it that is. Over
     the first screen: the same share of it. The charts are drawn again one frame later, so the place holds for 400 ms */
  mark() {
    if (this.held || this.root.clientWidth !== this.W || this.root.clientHeight !== this.H) return;
    const el = scrollY >= this.H && [...document.querySelector('main').children].find(e => e.getBoundingClientRect().bottom > 100), r = el && el.getBoundingClientRect();
    this.y = scrollY; this.spot = el ? { el, part: (100 - r.top) / r.height } : { part: scrollY / this.H };
  }
  place() {
    const { el, part } = this.spot, r = el && el.getBoundingClientRect(), f = document.activeElement;
    scrollTo({ top: el ? scrollY + r.top + part * r.height - 100 : part * this.H, behavior: 'instant' });
    if (el && f?.matches('input')) { const { top, bottom } = f.getBoundingClientRect(); if (bottom > 0 && top < this.vh) f.scrollIntoView({ block: 'nearest', behavior: 'instant' }); }   // a keyboard never covers the field
    this.y = scrollY;
  }
  /* another size of screen: everything keeps its place and its speed, in proportion */
  scale(x, y) {
    for (const b of this.bodies) { b.x *= x; b.hx *= x; b.y *= y; b.vy *= y; b.vmax *= y; if (b.up) { b.up.v *= y; if (b.up.top != null) b.up.top *= y; } }
    for (const l of this.lines) { for (let n = 1; n <= N; n++) { l.q[n] *= y; l.v[n] *= y; } l.ly *= y; }
  }
  after(ms, f) { this.score.push({ at: this.t + ms / 1000, f }); this.score.sort((a, b) => a.at - b.at); this.wake(); }
  wake() { this.quiet = 0; if (this.ready && !this.on && this.seen) { this.last = 0; this.on = requestAnimationFrame(this.tick); } }
  /* a heavy landing holds the time for a moment, and shakes the small words */
  hold(ms, rate = .3) { this.slow = ms / 1000; this.rate = rate; }
  jolt(v) { this.jv = min(this.jv + v, 340); }
  run(dt) {
    let n = 0; this.acc += dt;
    while (this.acc >= DT) {
      this.acc -= DT; this.t += DT; n++;
      while (this.score.length && this.score[0].at <= this.t) this.score.shift().f();
      for (const b of this.bodies) b.step(this.G, DT);
      for (const l of this.lines) l.step(DT);
    }
    if (n) for (const b of this.bodies) b.frame(n * DT, n, this.G);
    const h = short(dt); this.jv += (-900 * this.j - 26 * this.jv) * h; this.j += this.jv * h;
    for (const l of this.shut) l.open = max(0, l.open - dt / .17);
    this.each?.(dt);
  }
  /* straight to the rest shape: no motion wanted. In the steps of the loop: twice as long, small type on a wide line blows up */
  settle() {
    for (let i = 0; i < 2000; i++) { for (const b of this.bodies) { b.step(this.G, DT); b.vy *= .9925; } for (const l of this.lines) l.step(DT, 14); }
    for (const l of this.lines) l.v.fill(0); for (const b of this.bodies) { b.vy = b.va = b.sum = b.sl = b.slv = b.sq = 0; b.ink = b.rest; }
  }
  draw() {
    const { c, d, W, H } = this; if (!W) return;
    c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, W, H);
    c.fillStyle = this.fg; for (const b of this.bodies) if (b.y > 0 || b.y + .3 * b.fs > 0) b.draw(c);
    c.fillStyle = this.blue; for (const l of this.lines) l.draw(c, W);
    const t = abs(this.j) > .05 ? `translateY(${this.j.toFixed(2)}px)` : ''; if (t !== this.jt) { this.jt = t; for (const e of this.small) e.style.transform = e.classList.contains('on') ? '' : t; }   // a bar that has its ground back stays put
    this.paint?.();
  }
  tick(now) {
    let dt = min(this.last ? (now - this.last) / 1000 : 1 / 60, .05); this.last = now;
    if (this.slow > 0) { this.slow -= dt; dt *= this.rate; }
    this.run(dt); this.draw();
    const busy = this.score.length || this.live || abs(this.j) + abs(this.jv) > .3 || this.lines.some(l => l.busy) || this.bodies.some(b => b.busy);
    this.quiet = busy ? 0 : this.quiet + 1;
    this.on = this.seen && this.quiet < 12 ? requestAnimationFrame(this.tick) : 0;
    if (!this.on) this.rest?.();
  }
}

/* a pointer that crosses a line plucks it: slow, the line sticks to it, then lets go; fast, it is only a knock. A tap
   beside the type knocks it too */
export function plucks(st, can) {
  let was = null, idle = 0; const at = e => { const r = st.root.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }, drop = () => { for (const l of st.lines) l.grab = null; was = null; };
  st.root.addEventListener('pointermove', e => {
    if (!st.ready) return; if (!can()) return drop(); const p = at(e);
    for (const l of st.lines) { const g = l.grab;
      if (g) { g.x = p.x; g.y = p.y; if (abs(p.y - g.y0) > st.H * .09 || abs(p.x - g.x0) > st.W * .12) l.grab = null; }
      else if (was && (was.y - l.at(was.x)) * (p.y - l.at(p.x)) < 0) { const y0 = l.at(p.x), d = p.y - y0; if (abs(d) < st.H * .03) l.grab = { x: p.x, y: p.y, x0: p.x, y0, max: st.G * 1.4 }; else { l.kick(p.x, Math.sign(d) * st.H * .7, st.W * .03); st.wake(); } } }
    was = p; clearTimeout(idle); if (st.lines.some(l => l.grab)) { idle = setTimeout(drop, 300); st.wake(); }
  });
  for (const k of ['pointerleave', 'pointercancel', 'pointerup']) st.root.addEventListener(k, drop);
  st.root.addEventListener('pointerdown', e => { drop(); if (e.target.closest('a, button') || !st.ready || !can()) return; const p = at(e); for (const l of st.lines) { const d = p.y - l.at(p.x); l.kick(p.x, (d < 0 ? 1 : -1) * st.H * 1.6 * exp(-abs(d) / (st.H * .12)), st.W * .05); } st.wake(); });
  return at;
}

/* a press on a button of the stage: down at once, and the answer on release. A finger that starts to scroll cancels it, a
   release beside the button too. A mouse that moves over it, or leaves it (null), is told to `over` */
export function press(el, down, up, over) {
  for (const k of ['pointermove', 'pointerleave']) el.addEventListener(k, e => { if (e.pointerType === 'mouse') over(k === 'pointermove' ? e : null); });
  let held = false, last = -1e9; const end = go => { if (held) { held = false; up(go); } };
  el.addEventListener('pointerdown', e => { if (e.button) return; held = true; el.setPointerCapture(e.pointerId); down(e); });
  el.addEventListener('pointerup', e => { const r = el.getBoundingClientRect(); last = performance.now(); end(e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom); });
  for (const k of ['pointercancel', 'lostpointercapture', 'blur']) el.addEventListener(k, () => end(false));
  el.addEventListener('contextmenu', e => e.preventDefault());
  el.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); if (!held) { held = true; down(); } } });
  el.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); end(true); } });
  el.addEventListener('click', () => { if (!held && performance.now() - last > 600) { down(); up(true); } });   // a screen reader sends a click and nothing else
}

/* nobody touched it yet: it moves once by itself, to say that it can. A box that scrolls inside the page is no touch */
export const hint = (ms, f) => { const t = setTimeout(() => calm.matches || f(), ms); for (const k of ['pointerdown', 'keydown', 'scroll', 'pagehide']) addEventListener(k, () => clearTimeout(t), { once: true, passive: true, capture: k !== 'scroll' }); };

/* the page scrolls, the type feels it; the bar gets its ground back once the page has moved. The way down glides, so the
   type is seen leaving */
export function scrolls(st) {
  let was = 0; const top = st.small[0], ground = () => top.classList.toggle('on', scrollY > 8); ground();
  addEventListener('scroll', () => { ground(); if (st.root.clientHeight !== st.H) return; const v = scrollY - st.y; st.y = scrollY; st.mark(); if (calm.matches || !st.seen || v === was) return; for (const b of st.bodies) if (!b.off) b.vy += clamp((v - was) * 5, -st.H * .45, st.H * .45); was = v; st.wake(); }, { passive: true });
  st.root.querySelector('.land-f a').addEventListener('click', () => { if (calm.matches) return; doc.style.scrollBehavior = 'smooth'; setTimeout(() => { doc.style.scrollBehavior = ''; }, 900); });
}

/* to the other page: the line throws the type out and stays. The next page picks it up in the shape it had */
export function leaves(st, line, back) {
  addEventListener('pagehide', () => { const l = line(), H = st.H; if (H && scrollY < H / 2) try { sessionStorage.setItem('line', JSON.stringify({ t: Date.now(), y: l.ly / H, q: [...l.q].map(v => +(v / H).toFixed(5)) })); } catch {} });
  addEventListener('pageshow', e => { if (e.persisted) { st.shut = []; back(); } });
  document.querySelector('.top nav').addEventListener('click', e => {
    const a = e.target.closest('a:not([aria-current])'); if (!a || calm.matches || !st.ready || scrollY > 8 || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault(); st.score.length = 0; const v = max(3.6 * st.H, ...st.bodies.map(b => b.y / .13)); for (const b of st.bodies) b.leave(v, .04); st.shut = st.lines.filter(l => l !== line()); for (const p of st.root.querySelectorAll('.land-c')) p.classList.remove('on');
    st.wake(); setTimeout(() => { location.href = a.href; }, 230);
  });
}
export const arrive = () => { try { const k = JSON.parse(sessionStorage.getItem('line')); sessionStorage.removeItem('line'); return k && Date.now() - k.t < 6000 ? k : null; } catch { return null; } };
export const give = (line, k, H) => { line.ly = k.y * H; k.q.forEach((v, n) => { line.q[n] = v * H; }); };
