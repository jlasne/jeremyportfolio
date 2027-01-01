/* /games/#power-of-4: a tall frame on a floating funfair, 7 columns of 6. The player of the turn walks on top with the next disc.
   It shows a state and plays what happens; boards.js holds the game */
import { box, ball, cyl, ring, disc, cut } from "/projects/city/kit.js";
import { Friend, clouds, calm, noise, glowing, tree, flat } from "/games/world.js?v=3";
import { Board, Place, Many, Bag, T } from "/games/grid.js?v=1";

const PI = Math.PI, X = c => (c % 7 - 3) * 2, Y = c => (5 - Math.floor(c / 7)) * 2 + 1.35, TOP = 12.55, COL = ["#e98f58", "#a9c4b1"], DARK = ["#c9692f", "#7fa48b"], RIM = ["#1f2c4a", "#c04a1c"];
const LOOK = { cloud: "#ffe9d8", grass: "#a9d08e", rim: "#86b56f", soil: "#c48a5c", rock: ["#a46d45", "#8d5c3b"], path: "#f0d9ae" };

/* a square of 2 by 2 with a round hole of radius r, seen from the front */
function holed(r, z) { const n = 32, v = [], e = a => { const c = Math.cos(a), s = Math.sin(a), m = 1 / Math.max(Math.abs(c), Math.abs(s)); return [c * m, s * m]; }; for (let i = 0; i < n; i++) { const a = i / n * PI * 2 + PI / 4, b = (i + 1) / n * PI * 2 + PI / 4, p = e(a), q = e(b), u = [Math.cos(a) * r, Math.sin(a) * r], w = [Math.cos(b) * r, Math.sin(b) * r]; v.push(...u, z, ...p, z, ...q, z, ...u, z, ...q, z, ...w, z); /* the side of the hole */ const d = z - .34; v.push(...u, z, ...w, d, ...u, d, ...u, z, ...w, z, ...w, d); } const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g; }
const pieces = [];
/* a disc with a face */
function piece(p) { if (!pieces[p]) { const b = new Bag(), c = RIM[p]; b.add(cyl(.9, .9, .5, 30), COL[p], 0, 0, 0, PI / 2); b.add(ring(.76, .05), DARK[p], 0, 0, .25); for (const s of [-1, 1]) { b.add(disc(.25), "#fdf6e6", s * .34, .06, .262); b.add(ring(.26, .06), c, s * .34, .06, .27); b.add(disc(.1), "#131312", s * .34, .06, .275); } b.add(box(.14, .06, .06, .02), c, 0, .1, .28); pieces[p] = b.mesh().geometry; } const m = new T.Mesh(pieces[p], new T.MeshBasicMaterial({ vertexColors: true })); m.castShadow = true; return m; }

class Fair extends Place {
  constructor() {
    super(LOOK); const L = LOOK, g = this.root, b = new Bag(), hot = new Bag(); this.discs = {};
    const land = this.net(9, 6, (i, j) => !((i === 0 || i === 8) && (j === 0 || j === 5)), 0, -2); this.ground(land, b, [[-.28, .56, 2, .22, L.grass], [-.7, .5, 2.02, .2, L.rim], [-1.3, .9, 1.94, .18, L.soil], [-2, .8, 1.7, .16, L.rock[0]]], -2.3, L.rock); b.add(box(15.4, .1, 3.4, .04), L.path, 0, .03, .9);
    /* the frame */
    const f = new Bag(), navy = "#2b3c66", hole = holed(.82, .5); for (let c = 0; c < 42; c++) f.add(hole, navy, X(c), Y(c), 0); for (let i = 0; i < 42; i++) f.add(box(1.98, 1.98, .1, .02), "#1a2443", X(i), Y(i), -.42);
    for (let i = 0; i < 8; i++) f.add(box(.12, 12, .5, .03), navy, -7 + i * 2, 6.35, .1); for (const s of [-1, 1]) { f.add(box(.7, 13.1, 1.5, .24), "#1f2c4a", s * 7.3, 6.5, 0); f.add(ball(.5, 2), "#f3cd8c", s * 7.3, 13.3, 0); f.add(box(1.5, .5, 3.2, .2), "#1f2c4a", s * 7.3, .26, 0); } f.add(box(15, .4, 1.5, .14), "#1f2c4a", 0, .2, 0); f.add(box(14, .16, 1.3, .06), "#3a4d7c", 0, 12.42, 0); g.add(f.mesh());
    for (let i = 0; i < 13; i++) for (const s of [-1, 1]) hot.add(ball(.13, 1), i % 2 ? "#ffd88a" : "#ffffff", s * 7.3, 1 + i * .95, .8);
    /* stands, trees, flags */
    const stall = (x, z, c) => { b.add(box(2.4, 1.1, 1.3, .1), "#f3ead6", x, .55, z); for (const s of [-1, 1]) b.add(cyl(.06, .06, 2.2, 6), "#f3f2ee", x + s * 1.1, 1.3, z + .5); for (let i = 0; i < 6; i++) b.add(box(.44, .12, 1.7, .05), i % 2 ? "#f7f2e4" : c, x - 1.1 + i * .44, 2.4, z + .1, .28); }; stall(-6.4, -4.8, "#e2574f"); tree(b, 7.5, -5.2, 1.3); tree(b, -2.9, -6.2, 1.1); tree(b, -8, -3, .8); tree(b, 8.1, -3, .75);
    g.add(b.mesh()); g.add(hot.mesh(glowing, false));
    /* the big wheel behind */
    const w = this.wheel = new T.Group(), k = new Bag(), wr = 6.6; w.position.set(3, 8.6, -6.4); k.add(ring(1, .1), "#f3f2ee", 0, 0, 0); k.parts = []; const arc = new T.TorusGeometry(wr, .13, 8, 48).toNonIndexed(); arc.deleteAttribute("uv"); k.add(arc, "#f3f2ee", 0, 0, .5); k.add(arc, "#f3f2ee", 0, 0, -.5); k.add(cyl(.5, .5, 1.5, 14), "#f3cd8c", 0, 0, 0, PI / 2); for (let i = 0; i < 8; i++) k.add(box(.12, wr, .12, .04), "#e6ddcb", Math.sin(i * PI / 4) * wr / 2, Math.cos(i * PI / 4) * wr / 2, 0, 0, 0, -i * PI / 4); w.add(k.mesh()); const leg = new Bag(); for (const s of [-1, 1]) leg.add(box(.34, 9.6, .34, .1), "#e98f58", 3 + s * 2, 4.3, -7.2, 0, 0, s * .42); g.add(w, leg.mesh());
    const cabs = Array.from({ length: 8 }, (_, i) => { const q = new T.Group(), c = new Bag(), t = ["#e98f58", "#f3cd8c", "#a9c4b1", "#f2a9b8"][i % 4]; c.add(box(1.5, .8, 1.2, .24), t, 0, -1.25, 0); c.add(cyl(.1, .95, .4, 12), t, 0, .05, 0); for (const s of [-1, 1]) c.add(box(.07, 1.1, .07, .02), "#1f2c4a", s * .62, -.5, 0); c.add(box(.7, .7, .55, .22), ["#f3f2ee", "#a9c4b1", "#e98f58", "#5a70ad"][i % 4], 0, -.68, 0); for (const s of [-1, 1]) { c.add(ring(.14, .035), "#1f2c4a", s * .18, -.6, .29); c.add(disc(.05), "#131312", s * .18, -.6, .3); } q.add(c.mesh()); w.add(q); return q; });
    const lamps = new Many(ball(.16, 1), new T.MeshBasicMaterial(), 24, false); w.add(lamps.m); for (let i = 0; i < 24; i++) lamps.put(i, Math.sin(i * PI / 12) * wr, Math.cos(i * PI / 12) * wr, .68, 1); this.moves.push(t => { w.rotation.z = -t * .12; cabs.forEach((q, i) => { const a = i * PI / 4; q.position.set(Math.sin(a) * wr, Math.cos(a) * wr, 0); q.rotation.z = t * .12 + Math.sin(t * 1.3 + i) * .06; }); const n = Math.floor(t * 4); if (n !== this.beat) { this.beat = n; for (let i = 0; i < 24; i++) lamps.tint(i, (i + n) % 3 ? "#fff1cf" : "#ff9a5c"); } });
    /* balloons go up */
    [0, 1, 2, 3, 4].forEach(i => { const c = ["#e2574f", "#f3cd8c", "#7ea6e0", "#f2a9b8", "#a9c4b1"][i], q = new Bag(); q.add(ball(.62, 2), c, 0, 0, 0); q.add(cyl(.02, .14, .2, 6), c, 0, -.68, 0); q.add(cyl(.015, .015, 1.5, 4), "#f3f2ee", 0, -1.5, 0); const m = q.mesh(); g.add(m); this.moves.push(t => { const k = (t * .035 + i / 5) % 1; m.position.set([-9, 9.4, -7.6, 8.4, -10][i] + Math.sin(t * .7 + i) * .5, -6 + k * 30, -5 - i % 3); m.scale.setScalar(Math.min(1, k * 9, (1 - k) * 9) + .001); }); });
    [0, 1].forEach(p => { const q = new Friend(p ? 2 : 3, 1); q.size = .8; q.g.scale.setScalar(.8); q.home = [p ? 8.3 : -8.3, .02, 1.7]; q.g.position.set(...q.home); g.add(q.g); this.friends.push(q); });
    /* the disc in hand, and where it will land */
    this.hand = new T.Group(); g.add(this.hand); this.spot = new Bag().add(ring(.7, .1), "#ffffff", 0, 0, 0).mesh(new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .75 }), false); this.spot.visible = false; g.add(this.spot); this.halos = new T.Group(); g.add(this.halos); clouds(this);
  }
  step(dt, t) { const s = this.s; if (!s) return; this.halos.children.forEach((h, i) => { h.scale.setScalar(1 + Math.sin(t * 5 - i * .7) * .07); }); this.spot.material.opacity = .5 + Math.sin(t * 5) * .25; const f = this.friends[this.now]; if (f && this.now >= 0) this.hand.position.set(f.g.position.x, f.g.position.y + 2.75 + f.up.position.y * .8, f.g.position.z); if (s.line && !calm) s.line.forEach((c, i) => { const m = this.discs[c]; if (m && !m.userData.fly) m.rotation.z = Math.sin(t * 6 - i * .6) * .22; }); }
}

export class World extends Board {
  pose(tall) { return tall ? [.2, .2] : [.34, .2]; }
  load(s, intro) { const same = !!this.land; if (!same) this.swap(new Fair(), intro, false); const L = this.land; this.acts = same ? [] : this.acts; L.now = -1; for (const c in L.discs) this.fall(L.discs[c], intro); L.discs = {}; s.cells.forEach((p, c) => { if (p >= 0) this.set(c, p); }); this.sync(s, 3); this.fit(); }
  set(c, p) { const m = this.land.discs[c] = piece(p); m.position.set(X(c), Y(c), 0); this.land.root.add(m); return m; }
  /* the floor opens */
  fall(m, play) { const L = this.land, y = m.position.y, v = .2 + Math.random() * .3; if (!play || calm) return L.root.remove(m); this.act(700, k => { m.position.y = y - 26 * k * k; m.rotation.z = k * v * 9; }, Math.random() * 120, () => L.root.remove(m)); }
  sync(s, col) {
    const L = this.land, who = s.on && !s.over ? s.turn : -1; L.s = s; if (who !== L.now) { const was = L.now; L.now = who; L.friends.forEach((f, p) => { if (p === who) this.leap(f, [X(col), TOP, 0], 520, 2.5); else if (p === was) this.leap(f, f.home, 520, 2.5); else if (!f.path) f.g.position.set(...f.home); }); L.hand.clear(); if (who >= 0) L.hand.add(piece(who)); } this.col = -1; this.point(s, col);
    L.friends.forEach((f, p) => { f.glad = s.over && s.line && s.turn === p ? 1 : 0; }); L.halos.clear(); for (const k in L.discs) { const m = L.discs[k], out = s.over && s.line && s.line.indexOf(+k) < 0; m.material.color.set(out ? "#8f93a8" : "#ffffff"); m.rotation.z = 0; } if (s.over && s.line) for (const c of s.line.filter((c, i, a) => a.indexOf(c) === i)) { const m = new Bag().add(ring(.95, .11), "#ffd88a", 0, 0, .56).mesh(glowing, false); m.position.set(X(c), Y(c), 0); L.halos.add(m); }
  }
  /* the column that is chosen */
  point(s, col) { const L = this.land; if (!L || L.now < 0) { if (L) L.spot.visible = false; return; } let y = 5; while (y >= 0 && s.cells[y * 7 + col] >= 0) y--; L.spot.visible = y >= 0; if (y >= 0) L.spot.position.set(X(col), Y(y * 7), .1); if (this.col === col) return; if (this.col >= 0) this.leap(L.friends[L.now], [X(col), TOP, 0], 200, .5); this.col = col; }
  drop(c, p, end) { const L = this.land, m = this.set(c, p), a = TOP + 2.6, y = Y(c), h = a - y, ms = 190 + Math.sqrt(h) * 110; L.hand.clear(); L.spot.visible = false; this.act(ms, k => { const q = k < .68 ? (k / .68) ** 2 : 1 - .1 * Math.sin((k - .68) / .32 * PI) * (1 - (k - .68) * 1.2); m.position.y = a - h * q; }, 0, () => { m.position.y = y; L.sparks.burst(X(c), y - .9, .8, { n: 8, c: [COL[p], "#f3cd8c"], v: 4, s: .7 }); if (end) end(); }); }
  party(s) { for (const c of s.line || []) this.land.sparks.burst(X(c), Y(c), .9, { n: 14, c: [COL[s.turn], "#f3cd8c", "#ffffff"], v: 9 }); }
  points() { return [...this.corners(-8.7, 8.7, -.8, 15.2, -.5, 2.6)]; }
  /* the frame stands: a point of the screen on its front */
  pick(px, py) { const v = new T.Vector3(px / innerWidth * 2 - 1, 1 - py / innerHeight * 2, -1).unproject(this.cam), d = this.cam.getWorldDirection(new T.Vector3()); v.addScaledVector(d, (.5 - v.z) / d.z); const c = Math.round(v.x / 2 + 3); return c < 0 || c > 6 || v.y < -1 || v.y > 17 ? -1 : c; }
  px(c) { return this.screen(X(c), 6, .5); }
}
