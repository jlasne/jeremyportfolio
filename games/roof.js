/* /games/#2048: 16 squares on a floating roof. Each friend carries its number on its head; two alike jump into one.
   The friends already met watch from the steps behind, and the day goes by as the numbers grow. boards.js holds the game */
import { box, ball, cyl, ring, disc, pill, canvas } from "/projects/city/kit.js";
import { clouds, calm, noise, ease, glowing, tree } from "/games/world.js?v=3";
import { Board, Place, Many, Bag, T } from "/games/grid.js?v=1";

const PI = Math.PI, X = c => (c % 4 - 1.5) * 2.3, Z = c => (Math.floor(c / 4) - 1.5) * 2.3, N = "#1f2c4a", G = "#f3cd8c", P = "#f3f2ee", A = "#e98f58", I = "#131312";
const LOOK = { cloud: "#ffffff", deck: ["#e9c79a", "#e2bc8b"], rim: "#c48a5c", wall: "#e98f58", brick: "#d27a45", rock: ["#8d93a3", "#767c90"] };
/* the body, its shade, the number, the frame, the lens, as on the page */
const SKIN = [["#f3f2ee", "#c9c6bb", I, A, G], ["#f3cd8c", "#d3a85c", I, N, P], ["#a9c4b1", "#7fa08a", I, "#c04a1c", P], ["#e98f58", "#b95f2c", I, N, "#a9c4b1"], ["#5d7f6b", "#41604e", P, G, P], ["#c9562a", "#93391a", P, P, G], ["#f2b8a2", "#cf8b72", I, "#c04a1c", P], ["#8fa3d1", "#6379ad", I, P, P], ["#5a70ad", "#3d5088", P, A, G], ["#26262b", "#000000", G, G, G], ["#f6b73c", "#c4861a", I, "#c04a1c", P], ["#f3f2ee", "#e98f58", I, I, G]];
const rank = v => Math.min(12, Math.round(Math.log2(v))) - 1, frame = (r, t, n) => { const k = "f" + r + t + n; if (!frame[k]) { const g = new T.TorusGeometry(r, t, 6, n).toNonIndexed(); g.deleteAttribute("uv"); frame[k] = g; } return frame[k]; };
/* the glasses of each friend, on the front of the head */
function glasses(b, i, c, l, y, z) {
  const two = f => { for (const s of [-1, 1]) f(s * .4, s); }, eye = (r = .1) => two(x => b.add(disc(r), I, x, y, z + .09)), lens = (r = .29) => two(x => b.add(disc(r), l, x, y, z + .03));
  if (i === 1) { two(x => { b.add(box(.66, .56, .1, .08), c, x, y, z); b.add(box(.48, .38, .12, .05), l, x, y, z + .02); }); eye(); }
  else if (i === 2) { lens(); two((x, s) => { b.add(ring(.3, .07), c, x, y, z); b.add(cyl(.01, .12, .36, 5), c, x + s * .3, y + .28, z, 0, 0, -s * .8); }); eye(); }
  else if (i === 3) { two(x => { b.add(ring(.33, .05), c, x, y - .03, z); b.add(disc(.31), "#3d5a52", x, y - .03, z + .03); b.add(box(.2, .05, .02, .01), "#a9c4b1", x - .06, y + .08, z + .06, 0, 0, .7); }); }
  else if (i === 4) { lens(); two(x => { b.add(ring(.3, .045), c, x, y, z); b.add(box(.72, .17, .14, .06), c, x, y + .24, z + .02); }); eye(); }
  else if (i === 5) { lens(.3); two(x => b.add(frame(.34, .075, 6), c, x, y, z)); eye(); }
  else if (i === 6) { two(x => { for (const q of [-1, 1]) b.add(ball(.19, 1), c, x + q * .15, y + .12, z); b.add(box(.36, .36, .2, .04), c, x, y - .03, z, 0, 0, PI / 4); b.add(disc(.2), l, x, y + .02, z + .21); b.add(disc(.1), I, x, y + .02, z + .23); }); }
  else if (i === 7) { b.add(box(1.5, .6, .1, .08), P, 0, y, z); b.add(box(.56, .38, .12, .05), "#e2574f", -.38, y, z + .02); b.add(box(.56, .38, .12, .05), "#3f7fd6", .38, y, z + .02); eye(); }
  else if (i === 8) { b.add(box(1.66, .2, .2, .06), "#c9562a", 0, y, z - .1); b.add(box(1.4, .66, .24, .22), c, 0, y, z); b.add(box(1.2, .46, .26, .18), l, 0, y, z + .03); b.add(box(.4, .08, .02, .01), P, -.3, y + .1, z + .18); }
  else if (i === 9) { b.add(box(1.6, .16, .1, .01), c, 0, y + .2, z); two(x => { b.add(box(.56, .32, .1, .01), c, x, y, z); b.add(box(.3, .16, .1, .01), c, x, y - .2, z); b.add(box(.12, .12, .02, .01), I, x - .1, y + .04, z + .06); }); }
  else if (i > 9) { two(x => { for (let k = 0; k < 5; k++) { const a = k * PI * .4; b.add(cyl(.01, .2, .32, 4), c, x - Math.sin(a) * .28, y + Math.cos(a) * .28, z, 0, 0, a); } b.add(cyl(.28, .28, .12, 16), c, x, y, z, PI / 2); b.add(disc(.2), i > 10 ? G : P, x, y, z + .07); b.add(disc(.1), I, x, y, z + .09); }); }
  else { lens(); two(x => b.add(ring(.31, .07), c, x, y, z)); eye(); }
  if (![7, 8, 9].includes(i)) b.add(box(.2, .08, .08, .03), c, 0, y + .05, z);
}
const made = {}, tops = {};
/* one friend: tall is its height */
function body(v) { const i = rank(v), L = SKIN[i], h = 1.35 + i * .05; if (!made[i]) { const b = new Bag(); b.add(box(1.72, h, 1.5, .4), L[0], 0, .34 + h / 2, 0); b.add(box(1.74, .42, 1.52, .2), L[1], 0, .5, 0); for (const s of [-1, 1]) b.add(pill(.17, .16), L[1], s * .42, .18, .1); glasses(b, i, L[3], L[4], .34 + h * .58, .77); if (i > 9) for (const a of [0, 1, 2, 3, 4, 5, 6, 7]) b.add(cyl(.01, .15, .34, 4), "#e9a92f", Math.cos(a * PI / 4) * .74, .34 + h + .12, Math.sin(a * PI / 4) * .62); made[i] = b.mesh().geometry; } return [made[i], .34 + h]; }
function label(v) { if (tops[v]) return tops[v]; const c = canvas(256, 256), g = c.g, draw = () => { g.clearRect(0, 0, 256, 256); g.fillStyle = SKIN[rank(v)][2]; g.textAlign = "center"; g.textBaseline = "middle"; const n = ("" + v).length; g.font = "800 " + [0, 190, 168, 128, 100, 82][Math.min(5, n)] + "px Figtree, sans-serif"; g.fillText(v, 128, 138); c.tex.needsUpdate = true; }; draw(); if (document.fonts) document.fonts.load("800 100px Figtree").then(draw, () => {}); return tops[v] = new T.MeshBasicMaterial({ map: c.tex, transparent: true, depthWrite: false }); }
const paint = new T.MeshLambertMaterial({ vertexColors: true }), flatTop = new T.PlaneGeometry(1.5, 1.5); flatTop.rotateX(-PI / 2);
function friend(v) { const g = new T.Group(), up = new T.Group(), [geo, h] = body(v), m = new T.Mesh(geo, paint), n = new T.Mesh(flatTop, label(v)); m.castShadow = m.receiveShadow = true; n.position.y = h + .012; n.renderOrder = 2; up.add(m, n); g.add(up); g.userData = { up, v }; return g; }

class Roof extends Place {
  constructor() {
    super(LOOK); const L = LOOK, g = this.root, b = new Bag(), hot = new Bag(); this.men = {}; this.seats = [];
    const d = this.deck = new T.Group(); g.add(d); b.add(box(10.3, .7, 10.3, .3), L.rim, 0, -.52, 0); b.add(box(9.9, .3, 9.9, .2), "#a9764b", 0, -.22, 0); for (let c = 0; c < 16; c++) b.add(box(2.14, .22, 2.14, .16), L.deck[(c + Math.floor(c / 4)) % 2], X(c), -.11, Z(c)); d.add(b.mesh());
    /* the steps behind, for those who watch */
    b.add(box(10.3, .9, 2, .24), L.wall, 0, .05, -6.5); b.add(box(10.3, 2, 2, .24), L.brick, 0, .6, -8.3); for (let i = 0; i < 6; i++) b.add(box(1.3, .08, 1.3, .03), "#f3cd8c", (i - 2.5) * 1.66, .5, -6.5); for (let i = 0; i < 6; i++) b.add(box(1.3, .08, 1.3, .03), "#f3cd8c", (i - 2.5) * 1.66, 1.62, -8.3);
    /* the house under the roof */
    for (let i = 0; i < 1; i++) b.add(box(9.4 - i * .1, 2.3, 13.4, .2), i % 2 ? "#f3ead6" : "#efe2c8", 0, -2 - i * 2.2, -1.9); b.add(box(9.9, .5, 14, .2), L.rim, 0, -1, -1.9); for (let j = 0; j < 1; j++) for (let i = 0; i < 4; i++) { hot.add(box(1.1, 1.2, .1, .06), noise(i + j * 4) > .35 ? "#ffd88a" : "#8fb2c4", (i - 1.5) * 2.1, -2 - j * 2.2, 4.84); b.add(box(1.4, .16, .4, .05), A, (i - 1.5) * 2.1, -2.72 - j * 2.2, 4.9); } for (const s of [-1, 1]) for (let j = 0; j < 1; j++) for (let i = 0; i < 5; i++) hot.add(box(.1, 1.2, 1.1, .06), noise(i * 3 + j + s) > .4 ? "#ffd88a" : "#8fb2c4", s * 4.72, -2 - j * 2.2, (i - 2) * 2.4 - 1.9);
    for (let i = 0; i < 12; i++) { const h = 1.4 + noise(i) * 2.4; b.add(cyl(1.3, .12, h, 7), L.rock[i % 2], (i % 4 - 1.5) * 2.3, -3 - h / 2, (Math.floor(i / 4) - 1) * 4 - 1.9, 0, i); }
    /* plants, and a line of lamps */
    for (const s of [-1, 1]) { b.add(cyl(.5, .38, .7, 10), "#c9562a", s * 5.3, 1.95, -8.3); b.add(box(.95, 1, .95, .36), "#6d9f5f", s * 5.3, 2.7, -8.3); b.add(cyl(.05, .05, 3.6, 6), N, s * 5, 3.2, -9.2); } for (let i = 0; i < 11; i++) { const k = i / 10, y = 4.9 - Math.sin(k * PI) * 1.1; hot.add(ball(.15, 1), i % 2 ? "#ffd88a" : "#ffb38a", -5 + k * 10, y, -9.2); if (i < 10) { const q = (i + 1) / 10, e = 4.9 - Math.sin(q * PI) * 1.1; b.add(box(1.04, .03, .03, .01), N, -4.5 + k * 10, (y + e) / 2 + .14, -9.2, 0, 0, Math.atan2(e - y, 1)); } }
    g.add(b.mesh()); g.add(hot.mesh(glowing, false));
    const star = this.star = new Many(ball(.1, 1), new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }), 70, false); g.add(star.m); for (let i = 0; i < 70; i++) { star.tint(i, i % 5 ? "#ffffff" : G); star.put(i, (noise(i) - .5) * 44, -16 + noise(i + 9) * 9, -14 - noise(i + 70) * 24, .5 + noise(i + 3)); } this.night = 0; this.moves.push(() => { star.m.material.opacity += (this.night - star.m.material.opacity) * .04; }); clouds(this);
  }
  /* the friends met so far take their seats; the others are a question mark */
  crowd(peak, top, lively) { for (let i = 0; i < 11; i++) { const seen = i <= peak, old = this.seats[i], x = (i % 6 - (i < 6 ? 2.5 : 2)) * 1.66, y = i < 6 ? 1.66 : .54, z = i < 6 ? -8.3 : -6.5; if (old && old.seen === seen) continue; if (old) this.root.remove(old.g); const g = seen ? friend(Math.pow(2, i + 1)) : new T.Group(); if (seen) { g.userData.up.children[1].visible = false; g.scale.setScalar(.62); } else { const b = new Bag(); b.add(box(.8, .8, .8, .22), "#d9c3a0", 0, .46, 0); b.add(box(.14, .3, .06, .03), "#a9764b", 0, .58, .42); b.add(box(.14, .12, .06, .03), "#a9764b", 0, .28, .42); g.add(b.mesh()); } g.position.set(x, y, z); this.root.add(g); this.seats[i] = { g, seen, y, hop: lively && seen ? 1 : 0 }; } this.top = top; }
  step(dt, t) { this.seats.forEach((q, i) => { q.hop = Math.max(0, q.hop - dt * .45); const k = q.hop > 0 ? Math.abs(Math.sin(t * 9 + i)) * .9 * Math.min(1, q.hop * 3) : i === Math.min(10, this.top) ? Math.abs(Math.sin(t * 3.2)) * .28 : 0; q.g.position.y = q.y + (calm ? 0 : k); q.g.rotation.y = Math.sin(t * .6 + i) * .14; }); for (const i in this.men) { const m = this.men[i], u = m.userData; if (calm) continue; u.up.scale.y = 1 + Math.sin(t * 2.3 + +i) * .016; u.up.rotation.z = Math.sin(t * 1.4 + +i * 2) * .012; } }
}

export class World extends Board {
  pose(tall) { return tall ? [.1, .86] : [.3, .8]; }
  load(s, intro, peak = 0) { const same = !!this.land; this.swap(new Roof(), intro, same); this.sync(s, peak); if (intro && !calm) s.cells.forEach((t, c) => { if (t) this.born(this.land.men[t.i], c, same ? .05 : .7); }); this.fit(); }
  born(m, c, wait = 0) { const y = 5; m.scale.setScalar(.001); this.act(300, k => { m.scale.setScalar(Math.max(.001, ease(k))); m.position.y = (1 - k) * (1 - k) * y; if (k > .9) m.scale.y = .9; }, wait * 1000, () => m.scale.setScalar(1)); }
  /* every friend goes to its square, without a move */
  sync(s, peak) { const L = this.land, seen = {}; s.cells.forEach((t, c) => { if (!t) return; seen[t.i] = 1; let m = L.men[t.i]; if (!m) { m = L.men[t.i] = friend(t.v); L.deck.add(m); } m.userData.c = c; m.position.set(X(c), 0, Z(c)); m.scale.setScalar(1); }); for (const i in L.men) if (!seen[i]) { L.deck.remove(L.men[i]); delete L.men[i]; } const r = rank(s.top); L.crowd(peak, r); L.night = r > 7 ? 1 : 0; }
  /* one slide: all go, then those alike become one. o: what the rules tell */
  slide(s, o, w, peak) {
    const L = this.land, gone = {}; for (const g of o.gone) gone[g.i] = g.c; if (this.end) this.end(); const was = s.top; L.crowd(peak, rank(s.top), false);
    const go = []; s.cells.forEach((t, c) => { if (t && L.men[t.i]) go.push([L.men[t.i], c]); }); for (const g of o.gone) if (L.men[g.i]) go.push([L.men[g.i], g.c]); for (const q of go) q.push(q[0].position.x, q[0].position.z);
    const fin = () => { if (!this.end) return; this.end = null; this.acts = this.acts.filter(a => !a.slide); for (const g of o.gone) { L.deck.remove(L.men[g.i]); delete L.men[g.i]; } this.sync(s, peak); const b = L.men[(s.cells[o.born] || {}).i]; if (b) this.born(b, o.born); for (const c of o.made) { const t = s.cells[c], m = L.men[t.i], i = rank(t.v); this.act(330, k => { m.position.y = Math.sin(k * PI) * (.7 + i * .09); const q = 1 + Math.sin(k * PI) * .16; m.scale.set(q, k > .85 ? .92 : q, q); m.rotation.y = i > 4 ? (1 - ease(k)) * PI * 2 : 0; }, 0, () => { m.scale.setScalar(1); m.position.y = 0; m.rotation.y = 0; }); L.sparks.burst(X(c), 1.3, Z(c), { n: 6 + i * 2, c: [SKIN[i][0], SKIN[i][3], G], v: 5 + i * .6, s: .8 }); } };
    this.end = fin; if (calm) return fin(); this.act(130, k => { const e = 1 - (1 - k) * (1 - k); for (const [m, c, x, z] of go) m.position.set(x + (X(c) - x) * e, 0, z + (Z(c) - z) * e); }, 0, fin); this.acts[this.acts.length - 1].slide = true; this.lean(w, .05);
  }
  /* the roof leans to the side of the slide */
  lean(w, a) { const d = this.land.deck; this.act(360, k => { const e = Math.sin(k * PI) * a * (1 - k * .3); d.rotation.set(w[1] * e, 0, -w[0] * e); }); }
  cheer() { this.land.seats.forEach(q => { if (q.seen) q.hop = 1; }); }
  points() { return [...this.corners(-5.15, 5.15, -.9, 1.6, -5, 5.15), ...this.corners(-5.3, 5.3, 1, 3.4, -9.2, -8.5)]; }
  pick() { return -1; }
}
