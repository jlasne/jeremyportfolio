/* /games/#thin-ice: a floating piece of arctic sea with the ice on it, 7 by 9 squares of 2 by 2. It shows a state and plays what happens; duo.js holds the game.
   The stage, the character, the water and the clouds come from world.js */
import * as T from "/projects/city/three.js";
import { box, ball, cyl, ring, cut, Bag, bagged } from "/projects/city/kit.js";
import { Stage, Friend, pour, clouds, flat, glowing, noise, calm, ease } from "/games/world.js?v=4";

const PI = Math.PI, R = window.Rules, W = 7, H = 9, X = c => (c % W - 3) * 2, Z = c => (Math.floor(c / W) - 4) * 2, SEA = -.62, AW = 9, AH = 11, AX = c => (c % AW - 4) * 2, AZ = c => (Math.floor(c / AW) - 5) * 2;
/* the light and the sea of each shape */
const LOOK = {
  Floe: { water: "#4f9cc4", wave: "#8fcbe2", foam: "#eef8fb", cloud: "#ffffff", ice: ["#a9d5e8", "#9ccbe2"], snow: ["#e6f0f6", "#d6e6ef"], rock: ["#7fb6d2", "#659fc0"], sun: "#fff1dc" },
  Ring: { water: "#2f7f9f", wave: "#63b4c6", foam: "#e6f8f6", cloud: "#f1ecff", ice: ["#a8dcdc", "#93cdd2"], snow: ["#e3f1ef", "#d0e6e4"], rock: ["#6fa9b8", "#578fa3"], sun: "#fff1dc" },
  Strait: { water: "#7a7fb8", wave: "#b6abd4", foam: "#fff0ec", cloud: "#ffe3da", ice: ["#d9b9cf", "#c9a9c6"], snow: ["#f8e2db", "#f0cfc8"], rock: ["#a98bb4", "#8d74a0"], sun: "#ffc9a3" },
  Peaks: { water: "#3f7f96", wave: "#79b4bf", foam: "#eef8f7", cloud: "#eef6f6", ice: ["#9fcfd6", "#8cc0cb"], snow: ["#e2eff0", "#cde2e5"], rock: ["#6a9fae", "#528796"], sun: "#fff6e6" },
  Star: { water: "#3b5596", wave: "#6d8cc9", foam: "#e9efff", cloud: "#dfe5fb", ice: ["#a9bdec", "#98addf"], snow: ["#e4e9f9", "#d0d9f3"], rock: ["#6d83bd", "#566ba3"], sun: "#eef0ff" }
};
const HAT = ["#ee7a35", "#4f9a72"];
/* a wool hat and a scarf */
const wool = p => b => { const c = HAT[p], l = "#f3f2ee"; b.add(cyl(.5, .74, .42, 18), c, 0, 2, 0); b.add(cyl(.8, .8, .2, 20), l, 0, 1.82, 0); b.add(ball(.25, 2), l, 0, 2.34, 0); b.add(box(1.72, .26, 1.27, .12), c, 0, .62, 0); b.add(box(.34, .62, .14, .06), c, .42, .42, .66, 0, 0, .12); b.add(box(.34, .12, .15, .04), l, .46, .2, .67, 0, 0, .12); };
/* the 6 parts a square breaks into: points of a 2 by 2 square */
const M = [.12, -.08], PART = [[[-.93, -.93], [.1, -.93], M, [-.93, -.2]], [[.1, -.93], [.93, -.93], [.93, -.25], M], [[.93, -.25], [.93, .5], M], [[.93, .5], [.93, .93], [.05, .93], M], [[.05, .93], [-.93, .93], [-.5, .3], M], [[-.93, .93], [-.93, -.2], M, [-.5, .3]]];
/* a flat shape with a thickness, lying on the ground */
function slab(p, h) { const q = p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) > 0 ? p : p.slice().reverse(), g = cut(q, h).clone(); g.rotateX(PI / 2); return g; }

function penguin(i) {
  const g = new T.Group(), b = new Bag(), s = .8 + noise(i + 5) * .35; b.add(box(.86, 1.15, .74, .34), "#26314f", 0, .72, 0); b.add(box(.64, .86, .2, .1), "#f7f6f1", 0, .62, .32); b.add(box(.62, .3, .2, .1), "#f7f6f1", 0, 1.04, .33); b.add(cyl(.01, .12, .26, 6), "#e98f58", 0, .9, .52, PI / 2);
  for (const k of [-1, 1]) { b.add(ball(.065, 1), "#131312", k * .17, 1.06, .44); b.add(box(.3, .12, .42, .05), "#e98f58", k * .2, .07, .14); } if (i % 3 === 0) { b.add(ring(.15, .035), "#e98f58", -.17, 1.06, .45); b.add(ring(.15, .035), "#e98f58", .17, 1.06, .45); }
  const m = b.mesh(), w = [-1, 1].map(k => { const p = new T.Group(); p.position.set(k * .42, 1, 0); p.add(bagged([[box(.14, .62, .36, .07), "#26314f", k * .04, -.28, 0]])); return p; }); g.add(m, ...w); g.scale.setScalar(s); g.userData = { w, i, hop: 0 }; return g;
}
function whale() {
  const g = new T.Group(), b = new Bag(), c = "#5a70ad", l = "#e6ebf5"; b.add(box(2.6, 2, 4.6, .95), c, 0, 0, 0); b.add(box(2.2, 1, 4, .48), l, 0, -.62, .25); b.add(box(1.5, 1.2, 2.2, .55), c, 0, .1, -2.6); for (const k of [-1, 1]) { b.add(box(1.7, .22, .9, .1), c, k * 1.75, -.35, .5, 0, k * -.35, k * -.3); b.add(ball(.17, 2), "#131312", k * 1.27, .1, 1.35); b.add(ring(.36, .08), "#f3cd8c", k * 1.32, .1, 1.35, 0, PI / 2); }
  const m = b.mesh(), t = new T.Group(); t.position.set(0, .2, -3.5); t.add(bagged([[box(.7, .5, 1.2, .22), c, 0, 0, -.3], [box(1.6, .2, .9, .09), c, .75, .05, -1, 0, .45, 0], [box(1.6, .2, .9, .09), c, -.75, .05, -1, 0, -.45, 0]])); g.add(m, t);
  const jet = Array.from({ length: 5 }, (_, i) => { const d = new T.Mesh(ball(.2, 1), flat("#eef8fb", .8)); g.add(d); return d; }); return { g, t, jet };
}

class Ice {
  constructor(s) {
    const L = this.look = LOOK[s.floe], g = this.root = new T.Group(), b = new Bag(), map = R.FLOES[s.floe].join(""), home = (x, z) => x >= 0 && z >= 0 && x < W && z < H && map[z * W + x] !== " "; this.land = s.floe; this.moves = []; this.friends = []; this.tiles = []; this.birds = []; this.holes = new T.Group(); g.add(this.holes);
    /* the sea goes 1 square further than the ice */
    const near = (c, dx, dz) => { const x = c % AW + dx, z = Math.floor(c / AW) + dz; return x < 0 || z < 0 || x >= AW || z >= AH ? -1 : z * AW + x; }, all = c => { if (c < 0) return false; const x = c % AW - 1, z = Math.floor(c / AW) - 1; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (home(x + i, z + j)) return true; return false; }; this.all = all;
    pour(this, { size: AW * AH, X: AX, Z: AZ, near, all, solid: () => false, way: [.014, .009], y: SEA });
    for (let c = 0; c < AW * AH; c++) { if (!all(c)) continue; const x = AX(c), z = AZ(c), e = near(c, 1, 0), f = near(c, 0, 1), d = near(c, 1, 1), sheet = (y, h, q, r, k) => { b.add(box(q, h, q, r), k, x, y, z); if (e >= 0 && all(e)) b.add(box(q + 2, h, q, r), k, x + 1, y, z); if (f >= 0 && all(f)) b.add(box(q, h, q + 2, r), k, x, y, z + 1); if (e >= 0 && f >= 0 && d >= 0 && all(e) && all(f) && all(d)) b.add(box(q + 2, h, q + 2, r), k, x + 1, y, z + 1); };
      sheet(SEA - .75, 1.1, 2, .14, L.rock[0]); sheet(SEA - 1.55, .8, 1.75, .14, L.rock[1]); let k = 0; while (k < 3 && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([i, j]) => { const n = near(c, i * (k + 1), j * (k + 1)); return n >= 0 && all(n); })) k++; const h = .9 + k * 1.6 + noise(c) * 1.2; b.add(cyl(.98, .14, h, 6), L.rock[c % 2], x, SEA - 1.8 - h / 2, z, 0, c); }
    /* icebergs and penguins on the sea around, where nobody plays */
    const rim = []; for (let c = 0; c < AW * AH; c++) { const x = c % AW - 1, z = Math.floor(c / AW) - 1; if (all(c) && !home(x, z) && ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => home(x + i, z + j) && "AB".includes(map[(z + j) * W + x + i]))) rim.push(c); }
    rim.sort((p, q) => noise(p * 3.1 + s.floe.length) - noise(q * 3.1 + s.floe.length)).slice(0, 9).forEach((c, i) => {
      const o = new T.Group(), q = new Bag(), x = AX(c), z = AZ(c), far = Math.max(Math.abs(x) / 8, Math.abs(z) / 10) > .95 ? 1 : 0; o.position.set(x, SEA, z); g.add(o);
      if (i % 3 === 2) { const h = 1.3 + noise(c) * 1.3; q.add(cyl(.08, .72, h, 5), L.snow[1], 0, h / 2 - .1, 0, 0, c); q.add(cyl(.05, .42, h * .6, 5), L.ice[0], .42, h * .3 - .1, .25, 0, c * 2); o.add(q.mesh()); }
      else { q.add(box(1.5, .5, 1.5, .2), L.ice[0], 0, .05, 0, 0, c); q.add(box(1.4, .16, 1.4, .08), L.snow[0], 0, .33, 0, 0, c); o.add(q.mesh()); const p = penguin(i); p.position.y = .4; p.rotation.y = Math.atan2(-x, -z); o.add(p); this.birds.push(p); if (i % 3 === 1 && far) { const r = penguin(i + 7); p.position.x = -.36; r.scale.multiplyScalar(.62); r.position.set(.45, .4, .2); r.rotation.y = p.rotation.y; o.add(r); this.birds.push(r); } }
      this.moves.push(t => { o.position.y = SEA + Math.sin(t * 1.1 + c) * .07; o.rotation.set(Math.sin(t * .9 + c) * .035, 0, Math.cos(t * .8 + c) * .035); });
    });
    g.add(b.mesh());
    for (let c = 0; c < W * H; c++) { if (map[c] === " ") continue; if (map[c] === "^") { this.peak(c, L); continue; } this.tiles[c] = this.tile(c, L); if (!s.ice[c]) { this.tiles[c].g.visible = false; this.tiles[c].gone = true; } }
    [0, 1].forEach(p => { const f = new Friend(p ? 2 : 3, 1, wool(p)); f.size = .92; f.g.scale.setScalar(.92); f.g.position.set(X(s.at[p]), .12, Z(s.at[p])); g.add(f.g); this.friends.push(f); });
    /* the squares where the player can go, and the one that will break */
    this.goals = new T.Group(); g.add(this.goals); this.mark = new T.Group(); const mk = new Bag(); mk.add(ring(.72, .09), "#ff7a4a", 0, .2, 0, PI / 2); for (const a of [.4, 2, 3.3, 4.9]) { mk.add(box(.62, .05, .07, .02), "#ff7a4a", Math.cos(a) * .3, .2, Math.sin(a) * .3, 0, -a); } this.mark.add(mk.mesh(glowing, false)); this.mark.visible = false; g.add(this.mark);
    clouds(this); this.snow(); this.aurora(); const w = whale(); w.g.scale.setScalar(.95); g.add(w.g); this.moves.push(t => { const a = t * .13 + 2.2, r = 15; w.g.position.set(Math.cos(a) * r, -4.5 + Math.sin(t * .5) * 1.2, Math.sin(a) * r * 1.15); w.g.rotation.set(Math.cos(t * .5) * -.12, Math.atan2(-Math.sin(a), Math.cos(a) * 1.15), .1); w.t.rotation.x = Math.sin(t * 1.9) * .4; w.jet.forEach((d, i) => { const k = (t * .8 + i * .1) % 4; d.visible = k < 1; d.position.set(Math.sin(i * 2.4) * k * .6, 1 + k * 2.6 - k * k * 1.6, .7 + Math.cos(i * 2.4) * k * .5); d.scale.setScalar(Math.max(.01, 1 - k * .7)); }); });
    this.fish(s);
  }
  tile(c, L) { const g = new T.Group(), m = new T.Group(), b = new Bag(), a = noise(c * 2.3), o = a > .5 ? 1 : 0; b.add(box(1.88, .56, 1.88, .2), L.ice[o], 0, -.24, 0); b.add(box(1.8, .2, 1.8, .1), L.snow[o], 0, .03, 0); if (a < .22) b.add(box(.5, .18, .4, .09), L.snow[0], .5, .17, -.52, 0, a * 20); else if (a > .78) for (const [x, z, l, y] of [[-.34, .42, .62, .6], [-.05, .2, .4, -.5], [.12, .42, .3, .2]]) b.add(box(l, .03, .06, .01), L.ice[1], x, .135, z, 0, y); m.add(b.mesh()); g.add(m); g.position.set(X(c), 0, Z(c)); this.root.add(g); const k = noise(c + 3) * 6; this.moves.push(t => { m.position.y = Math.sin(t * 1.25 + k) * .035; m.rotation.set(Math.sin(t * .9 + k) * .013, 0, Math.cos(t * 1.05 + k) * .013); }); return { g, m }; }
  peak(c, L) { const b = new Bag(), x = X(c), z = Z(c), n = noise(c); b.add(box(1.9, .7, 1.9, .24), L.ice[1], x, -.2, z); for (const [dx, dz, h, r] of [[0, 0, 2.7 + n, .72], [.52, .4, 1.5, .44], [-.5, .36, 1.25 + n * .5, .42], [.2, -.55, 1.7, .4]]) { b.add(cyl(.02, r, h, 5), L.ice[0], x + dx, h / 2, z + dz, 0, c + dx); b.add(cyl(.02, r * .5, h * .5, 5), L.snow[0], x + dx, h * .76, z + dz, 0, c + dx); } this.root.add(b.mesh()); }
  snow() { const n = 90, m = new T.Mesh(T.mergeGeometries(Array.from({ length: n }, (_, i) => ball(.07 + noise(i) * .06, 1).clone().translate((noise(i + 9) - .5) * 26, noise(i + 300) * 16, (noise(i + 600) - .5) * 32))), flat("#ffffff", .85)), o = m.clone(); this.root.add(m, o); this.moves.push(t => { const k = t * 1.1 % 16; m.position.set(Math.sin(t * .4) * .8, 2 - k, 0); o.position.set(Math.sin(t * .4) * .8, 18 - k, 0); }); }
  /* ribbons of light behind the sea, at night */
  aurora() { this.lights = [["#7fe3b8", 0], ["#8f9bf0", 2.4], ["#e08fd0", 4.6]].map(([c, p], j) => { const geo = new T.PlaneGeometry(46, 9, 46, 1), a = [], q = new T.Color(c), v = geo.attributes.position; for (let i = 0; i < v.count; i++) a.push(q.r, q.g, q.b, v.getY(i) > 0 ? 0 : .75); geo.setAttribute("color", new T.Float32BufferAttribute(a, 4)); const m = new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, opacity: 0 })); m.position.set(0, -13 + j * 2, -15 - j * 3.4); this.root.add(m); this.moves.push(t => { for (let i = 0; i < v.count; i++) { const x = v.getX(i); v.setZ(i, Math.sin(x * .22 + t * .5 + p) * 1.8 + Math.sin(x * .5 - t * .3 + p) * .7); } v.needsUpdate = true; }); return m; }); }
  /* now and then a fish jumps out of a hole */
  fish(s) { const g = new T.Group(), b = new Bag(); b.add(box(.3, .42, .86, .15), "#e98f58", 0, 0, 0); b.add(cut([[-.3, -.3], [.3, -.3], [0, .25]], .08), "#b95f2c", 0, 0, -.52, 0, PI / 2, PI / 2); for (const k of [-1, 1]) { b.add(ring(.11, .03), "#1f2c4a", k * .16, .07, .22, 0, PI / 2); b.add(ball(.05, 1), "#131312", k * .17, .07, .22); } g.add(b.mesh()); this.root.add(g); this.moves.push(t => { const n = Math.floor(t / 3.4), k = (t % 3.4) / 1.1, open = this.water; g.visible = k < 1 && open && open.length > 0; if (!g.visible) return; const c = open[Math.floor(noise(n) * open.length)], a = noise(n + 7) * 6.3; g.position.set(X(c) + Math.sin(a) * (k - .5) * 1.1, SEA - .5 + Math.sin(k * PI) * 2.4, Z(c) + Math.cos(a) * (k - .5) * 1.1); g.rotation.set(-Math.cos(k * PI) * 1.2, a, 0, "YXZ"); }); }
}

export class Floe extends Stage {
  load(s, intro) {
    const old = this.land; this.iced = null; this.still(); this.land = new Ice(s); this.scene.add(this.land.root); if (old) { const r = old.root; if (intro && !calm && old.land !== this.land.land) this.travel(420, k => { r.position.y = -26 * k * k; }, 0, () => this.drop(r)); else this.drop(r); }
    const L = this.land, other = !old || old.land !== s.floe; this.day = 1; this.sync(s); if (intro && !calm) { if (other) { this.travel(950, k => { L.root.position.y = (1 - ease(k)) * -24 + Math.sin(k * PI) * .9; }, old ? 200 : 0); this.now.yaw = this.aim.yaw - .9; } L.friends.forEach((f, i) => { const y = .12; this.act(620, k => { f.g.position.y = y + (1 - ease(k)) * 9; f.g.scale.setScalar(k ? f.size : .001); }, (other ? 750 : 60) + i * 160, () => this.rock(s.at[i], .5)); }); }
    if (s.over) this.cube(s, true); this.fit();
  }
  /* what can be done now: the squares to step on, or the ice to break */
  sync(s) { const L = this.land, can = s.on && !s.over && s.step === "move" ? R.steps(s, s.turn) : []; L.water = s.ice.map((v, c) => v === 0 && L.tiles[c] ? c : -1).filter(c => c >= 0); if (L.land === "Ring") L.water.push(30, 31, 32); this.who = s.on && !s.over ? s.turn : -1; L.goals.clear(); for (const c of can) { const b = new Bag(); b.add(ring(.46, .1), "#f0953a", 0, 0, 0, PI / 2); b.add(cyl(.2, .2, .07, 16), "#f0953a", 0, 0, 0); const m = b.mesh(glowing, false); m.position.set(X(c), .2, Z(c)); m.userData.c = c; L.goals.add(m); } L.friends.forEach((f, p) => { if (!f.path && !f.cube) f.g.position.set(X(s.at[p]), f.g.position.y, Z(s.at[p])); }); }
  /* the square under the pointer. kind: 1 a step, 2 a break, 0 nothing */
  point(c, kind) { const L = this.land; if (!L) return; L.mark.visible = kind === 2; if (kind === 2) L.mark.position.set(X(c), 0, Z(c)); L.over = kind ? c : -1; }
  /* friend p jumps to square c */
  hop(p, c, end) { const f = this.land.friends[p], g = f.g, x = g.position.x, z = g.position.z, to = [X(c), Z(c)]; f.path = true; f.face = Math.atan2(to[0] - x, to[1] - z); this.act(430, k => { const e = k < .15 ? 0 : (k - .15) / .85; g.position.set(x + (to[0] - x) * e, .12 + Math.sin(e * PI) * 1.25, z + (to[1] - z) * e); g.scale.set(f.size, f.size * (k < .15 ? 1 - k * 1.6 : e > .92 ? .88 : 1.06), f.size); }, 0, () => { g.scale.setScalar(f.size); f.path = false; this.rock(c, .7); if (end) end(); }); }
  /* the ice around square c goes down and up */
  rock(c, size) { const L = this.land, x = X(c), z = Z(c); L.tiles.forEach((t, i) => { if (!t || t.gone) return; const dx = X(i) - x, dz = Z(i) - z, d = Math.hypot(dx, dz); if (d > 6.5) return; const a = size * (1 - d / 7); this.act(620, k => { const w = Math.sin(k * PI * 2.5) * (1 - k) * a; t.g.position.y = -w * .3; t.g.rotation.set(dz / 6 * w * -.28, 0, dx / 6 * w * .28); }, d * 42); }); }
  /* friend p throws a snowball at square c */
  toss(p, c, end) { const L = this.land, f = L.friends[p], m = new T.Mesh(ball(.3, 2), new T.MeshLambertMaterial({ color: "#ffffff", emissive: "#ffffff", emissiveIntensity: .25 })), a = f.g.position.clone(), x = X(c), z = Z(c), d = Math.hypot(x - a.x, z - a.z); m.castShadow = true; L.root.add(m); f.path = true; f.face = Math.atan2(x - a.x, z - a.z); this.act(260, k => { f.up.rotation.x = -Math.sin(k * PI) * .35; m.position.set(a.x, 1.7 + k * .5, a.z); m.scale.setScalar(.3 + k * .7); }, 0, () => { f.up.rotation.x = 0; f.path = false; this.act(300 + d * 14, k => { m.position.set(a.x + (x - a.x) * k, 2.2 * (1 - k) + Math.sin(k * PI) * (1.6 + d * .16), a.z + (z - a.z) * k); m.rotation.x = k * 9; }, 0, () => { m.removeFromParent(); end(); }); }); }
  /* the ice of square c breaks in 6, tips over and sinks */
  crack(c) {
    const L = this.land, t = L.tiles[c]; if (!t || t.gone) return; t.gone = true; t.g.visible = false; if (calm) return;
    PART.forEach((p, i) => { const q = p.reduce((a, v) => [a[0] + v[0] / p.length, a[1] + v[1] / p.length], [0, 0]), o = p.map(v => [v[0] - q[0], v[1] - q[1]]), g = new T.Group(), up = noise(c + i) * .5 + .35; g.add(bagged([[slab(o, .5), L.look.ice[i % 2], 0, -.02, 0], [slab(o, .16), L.look.snow[0], 0, .12, 0]])); g.position.set(X(c) + q[0], 0, Z(c) + q[1]); L.root.add(g); this.act(1150, k => { const e = ease(Math.min(1, k * 1.5)); g.position.set(X(c) + q[0] * (1 + e * .75), k < .22 ? Math.sin(k / .22 * PI) * up : -Math.pow((k - .22) / .78, 2) * 1.5, Z(c) + q[1] * (1 + e * .75)); g.rotation.set(q[1] * e * 1.1, e * (i % 2 ? .5 : -.5), -q[0] * e * 1.1); }, i * 18, () => g.removeFromParent()); });
    /* rings on the water, and drops */
    for (const w of [0, 170]) { const m = new T.Mesh(ring(1, .07), flat("#ffffff", .9)); m.rotation.x = PI / 2; m.position.set(X(c), SEA + .08, Z(c)); L.root.add(m); this.act(900, k => { m.scale.setScalar(.25 + ease(k) * .8); m.material.opacity = (1 - k) * .9; }, 130 + w, () => m.removeFromParent()); }
    for (let i = 0; i < 12; i++) { const m = new T.Mesh(ball(.09 + noise(i) * .1, 1), flat(i % 2 ? "#ffffff" : L.look.wave, 1)), a = i * 2.4, v = .8 + noise(i + c) * 1.3; L.root.add(m); this.act(720, k => { m.position.set(X(c) + Math.cos(a) * v * k, SEA + (2.6 + v) * k - 4.6 * k * k, Z(c) + Math.sin(a) * v * k); }, 90, () => m.removeFromParent()); }
    this.rock(c, 1.25); L.birds.forEach((p, i) => { this.act(460, k => { p.userData.hop = Math.sin(k * PI) * .55; }, 120 + i * 45); });
  }
  /* the one who is stuck falls in, and comes back up in a block of ice */
  cube(s, now) {
    const L = this.land, p = 1 - s.turn, f = L.friends[p], g = f.g, c = s.at[p], block = new T.Mesh(box(1.9, 2.3, 1.7, .22), new T.MeshLambertMaterial({ color: "#bfe6f4", transparent: true, opacity: .42, emissive: "#bfe6f4", emissiveIntensity: .25, depthWrite: false })); f.cube = true; block.position.y = 1.15; block.renderOrder = 3; const sink = () => { f.g.add(block); }, rest = () => { this.iced = f; L.friends[1 - p].glad = 1; };
    if (now || calm) { const t = L.tiles[c]; if (t) { t.gone = true; t.g.visible = false; } sink(); g.position.y = -.7; return rest(); }
    this.act(330, k => { f.up.rotation.z = Math.sin(k * 22) * .12; }, 380, () => { f.up.rotation.z = 0; this.crack(c); this.act(520, k => { g.position.y = .12 + Math.sin(k * 2.2) * .9 - k * k * 4.2; }, 60, () => { sink(); this.act(900, k => { g.position.y = -3.4 + ease(k) * 2.7 + Math.sin(k * PI) * .55; g.rotation.y += .05; }, 250, rest); }); });
  }
  points() { const out = []; for (let c = 0; c < AW * AH; c++) { if (!this.land || this.land.all(c)) out.push([AX(c) - 1, .2, AZ(c) - 1], [AX(c) + 1, .2, AZ(c) + 1], [AX(c) + 1, -1.6, AZ(c) + 1], [AX(c) - 1, 1.2, AZ(c) - 1]); } return out; }
  cell(px, py) { const v = this.ground(px, py, .1), x = Math.round(v[0] / 2 + 3), z = Math.round(v[1] / 2 + 4); return x < 0 || z < 0 || x >= W || z >= H ? -1 : z * W + x; }
  px(c) { return this.screen(X(c), .1, Z(c)); }
  play(dt, t, w) {
    const L = this.land, a = this.who >= 0 ? L.friends[this.who].g.position : null; L.friends.forEach((f, p) => { f.step(f.cube ? dt * .4 : dt, w.yaw); if (this.iced === f) { f.g.position.y = -.62 + Math.sin(t * 1.5) * .12; f.g.rotation.z = Math.sin(t * 1.1) * .09; f.g.rotation.x = Math.cos(t * .9) * .07; } else if (this.who === p && !f.path && !this.acts.length) f.g.position.y = .12 + Math.max(0, Math.sin(t * 5.2)) * .2; else if (!this.acts.length) f.g.position.y = .12; });
    for (const m of L.goals.children) { const on = L.over === m.userData.c; m.scale.setScalar(on ? 1.5 : 1 + Math.sin(t * 4.5 + m.userData.c) * .09); m.position.y = .2 + (on ? .16 : 0); } L.mark.children[0].scale.setScalar(1 + Math.sin(t * 8) * .05);
    for (const p of L.birds) { const d = p.userData, flap = Math.max(0, Math.sin(t * .8 + d.i * 1.9) - .7) * 3.3 + d.hop * 2; p.position.y = .4 + d.hop; d.w.forEach((v, k) => { v.rotation.z = (k ? 1 : -1) * (.12 + flap * Math.abs(Math.sin(t * 13)) * .7); }); if (a) { p.getWorldPosition(V); const r = Math.atan2(a.x - V.x, a.z - V.z) - p.rotation.y; p.rotation.y += Math.atan2(Math.sin(r), Math.cos(r)) * Math.min(1, dt * 3); } }
    for (const m of L.lights) { m.material.opacity = this.dark * .85; m.visible = this.dark > .02; } this.sun.color.lerp(C.set(L.look.sun), (1 - this.dark) * .8);
  }
}
const V = new T.Vector3(), C = new T.Color();
