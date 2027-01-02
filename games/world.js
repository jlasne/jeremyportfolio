/* /games: the 3D stage and the character (Stage, Friend, pour), shared with floe.js, then the worlds of The bridge.
   /games/#the-bridge: the 3D worlds. Each one is a floating piece of land cut from the map in rules.js (1 square = 2 by 2).
   It shows a state and plays what happens; bridge.js holds the game. The shapes and the 3D library are those of the city (/projects/city) */
import * as T from "/projects/city/three.js";
import { box, ball, cyl, ring, disc, pill, cut, Bag, bagged, paint, canvas } from "/projects/city/kit.js";

const PI = Math.PI, R = window.Rules, W = R.WIDE, H = R.TALL, calm = window.FX.still, SEA = -.5, ease = k => 1 - Math.pow(1 - k, 3), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const noise = n => Math.abs(Math.sin(n * 127.1 + 3.7) * 43758.5453) % 1, X = c => (c % W - (W - 1) / 2) * 2, Z = c => (Math.floor(c / W) - (H - 1) / 2) * 2;
const LOOK = {
  River: { top: "#a9d08e", rim: "#86b56f", soil: ["#c48a5c", "#a46d45"], rock: "#8d705c", water: "#62b3d4", wave: "#a5dbea", foam: "#f1fafa", cloud: "#ffffff", day: 1 },
  Canyon: { top: "#f2bd85", rim: "#e59c63", soil: ["#cf7344", "#b65a38"], rock: "#94472f", water: "#43aeb6", wave: "#8ddad6", foam: "#eefaf6", cloud: "#fff3e2", day: 1 },
  Swamp: { top: "#93a85c", rim: "#74894a", soil: ["#66533b", "#4f402f"], rock: "#40362b", water: "#5d8268", wave: "#87a982", foam: "#b9cd9a", cloud: "#dfe8cf", day: .9 },
  Volcano: { top: "#6d5965", rim: "#54434f", soil: ["#3f313b", "#31262f"], rock: "#282028", water: "#f2642a", wave: "#ffc05a", foam: "#ffdf8a", cloud: "#8a6a72", day: .8 },
  Storm: { top: "#93a5a6", rim: "#74898f", soil: ["#5b6480", "#4a526d"], rock: "#3c435c", water: null, cloud: "#8e99bd", day: .75 }
};
const WOOD = [["#e98f58", "#f2ab7c", "#b95f2c"], ["#b4d0bd", "#d0e2d5", "#6f9480"]];
const SKIN = [["#f3f2ee", "#e98f58"], ["#f3cd8c", "#1f2c4a"], ["#a9c4b1", "#c04a1c"], ["#e98f58", "#1f2c4a"], ["#5d7f6b", "#f3cd8c"], ["#c9562a", "#f3f2ee"], ["#f2b8a2", "#c04a1c"], ["#5a70ad", "#e98f58"]];

/* ---- a friend: the character of the home page, a rounded square with two legs and round glasses ---- */
export class Friend {
  /* wear: a function that adds clothes to the bag */
  constructor(i, load, wear) {
    const [skin, rim] = SKIN[i % SKIN.length], g = this.g = new T.Group(), up = this.up = new T.Group(), b = new Bag(); g.add(up); this.t = noise(i) * 9; this.big = load > 1;
    b.add(box(1.6, 1.6, 1.15, .44), skin, 0, 1.08, 0); for (const s of [-1, 1]) { b.add(ring(.33, .07), rim, s * .455, 1.2, .61); b.add(disc(.33), "#fdf6e6", s * .455, 1.2, .6); b.add(box(.06, .08, .8, .02), rim, s * .81, 1.24, .22); } b.add(box(.2, .08, .08, .03), rim, 0, 1.26, .62);
    /* a big friend wears a helmet and a heavy bag */
    if (this.big) { b.add(box(1.2, 1.25, .55, .2), "#1f2c4a", 0, 1.05, -.78); b.add(box(1.24, .18, .6, .06), "#f3cd8c", 0, 1.2, -.79); b.add(cyl(.62, .78, .34, 20), "#f3cd8c", 0, 1.98, 0); b.add(cyl(1, 1, .1, 22), "#e0b268", 0, 1.84, .06); }
    if (wear) wear(b); up.add(b.mesh()); this.eyes = bagged([-1, 1].map(s => [disc(.13), "#131312", s * .455, 0, 0])); this.eyes.position.set(0, 1.2, .63); this.eyes.castShadow = false; up.add(this.eyes);
    this.legs = [-1, 1].map(s => { const p = new T.Group(); p.position.set(s * .34, .4, 0); p.add(bagged([[pill(.125, .22), skin, 0, -.11, 0]])); return p; }); g.add(...this.legs); this.size = this.big ? .9 : .58; g.scale.setScalar(this.size); this.walk = 0; this.glad = 0; this.face = 0;
  }
  step(dt, yaw) {
    this.t += dt; const t = this.t, u = this.up, w = this.walk, s = Math.sin(t * 13); let turn = (this.path ? this.face : yaw + Math.sin(t * .31) * .5) - this.g.rotation.y; this.g.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 11);
    this.legs[0].rotation.x = s * .85 * w; this.legs[1].rotation.x = -s * .85 * w; const hop = this.glad ? Math.abs(Math.sin(t * 6)) * .7 : 0; u.position.y = Math.abs(Math.cos(t * 13)) * .14 * w + hop; u.rotation.z = s * .07 * w + (this.glad ? Math.sin(t * 6) * .12 : 0); u.scale.y = 1 + (1 - w) * Math.sin(t * 2.2) * .018; this.eyes.scale.y = t % 3.7 < .13 ? .12 : 1; this.eyes.position.x = w ? 0 : [0, .1, -.1, .04][Math.floor(t / 1.9) % 4];
  }
}

/* ---- what stands in the worlds. b: a bag that melts still things into one mesh ---- */
const pine = (b, x, z, s, c = ["#5f8f62", "#74a673"]) => { b.add(cyl(.12 * s, .17 * s, .7 * s, 8), "#8a5a34", x, .35 * s, z); for (let i = 0; i < 3; i++) b.add(cyl(.02, (.95 - i * .22) * s, 1.05 * s, 9), c[i % 2], x, (1.05 + i * .62) * s, z, 0, i); };
const tree = (b, x, z, s, c = ["#6d9f5f", "#8abb74"]) => { b.add(cyl(.12 * s, .18 * s, .9 * s, 8), "#8a5a34", x, .45 * s, z); b.add(box(1.4 * s, 1.25 * s, 1.4 * s, .42 * s), c[0], x, 1.4 * s, z, 0, x); b.add(box(.95 * s, .85 * s, .95 * s, .3 * s), c[1], x + .1 * s, 2.25 * s, z, 0, x + .6); };
const stone = (b, x, y, z, s, c) => b.add(box(1.2 * s, .9 * s, 1 * s, .3 * s), c, x, y + .3 * s, z, 0, x * 3);
const PROPS = {
  River(b, x, z, n, m, w) { if (m && !w.mill) { w.mill = [x, z]; b.add(cyl(.62, .95, 2.9, 10), "#f7efe0", x, 1.45, z); b.add(cyl(.05, .85, .95, 10), "#e98f58", x, 3.3, z); b.add(box(.5, .8, .12, .05), "#1f2c4a", x, .42, z + .9); b.add(box(.34, .34, .1, .05), "#f3cd8c", x, 1.9, z + .72); } else if (m) { tree(b, x, z, 1.25); tree(b, x + .7, z + .65, .7); } else if (n < .34) tree(b, x, z, .72 + n); else if (n < .6) { for (let i = 0; i < 3; i++) { const a = n * 9 + i * 2; b.add(cyl(.025, .025, .3, 5), "#6d9f5f", x + Math.cos(a) * .3, .15, z + Math.sin(a) * .3); b.add(ball(.1, 1), ["#f3cd8c", "#f2b8a2", "#ffffff"][i], x + Math.cos(a) * .3, .33, z + Math.sin(a) * .3); } } else stone(b, x, 0, z, .42, "#c9c6bb"); },
  Canyon(b, x, z, n, m) { if (m) { const h = 2 + n * 2.6, r = .95; for (let i = 0; i < 5; i++) b.add(cyl(r - i * .07, r - i * .05, h / 5 + .02, 9), i % 2 ? "#cf7344" : "#e59c63", x, h / 5 * (i + .5), z, 0, n * 3); b.add(cyl(r * .78, r * .76, .16, 9), "#f2bd85", x, h + .05, z, 0, n * 3); } else if (n < .45) { const c = "#5d8a5e", s = .7 + n * .5; b.add(pill(.17 * s, 1.1 * s), c, x, .7 * s, z); for (const k of [-1, 1]) { b.add(pill(.11 * s, .22 * s), c, x + k * .3 * s, (.66 + k * .12) * s, z, 0, 0, PI / 2); b.add(pill(.11 * s, .35 * s), c, x + k * .5 * s, (.9 + k * .12) * s, z); } b.add(ball(.1, 1), "#f2788a", x, 1.36 * s, z); } else stone(b, x, 0, z, .5, "#cf7344"); },
  Swamp(b, x, z, n, m, w) { if (m) { b.add(cyl(.28, .5, 2.1, 10), "#f3ead6", x, 1, z); b.add(cyl(.3, 1.5, .9, 16), "#c9562a", x, 2.3, z); b.add(cyl(1.5, 1.2, .16, 16), "#f3ead6", x, 1.8, z); for (let i = 0; i < 5; i++) b.add(ball(.16, 1), "#f7efe0", x + Math.cos(i * 1.3) * .85, 2.32, z + Math.sin(i * 1.3) * .85); w.glow.push([x, 1.6, z]); } else if (n < .4) { const k = .8 + n; b.add(cyl(.1, .2, 1.6 * k, 7), "#5f4c39", x, .8 * k, z, 0, 0, .12); b.add(cyl(.04, .09, .9 * k, 6), "#5f4c39", x + .28 * k, 1.5 * k, z, 0, 0, -.9); b.add(cyl(.04, .09, .8 * k, 6), "#5f4c39", x - .36 * k, 1.45 * k, z, 0, 0, .8); b.add(box(.95 * k, .5 * k, .95 * k, .2 * k), "#6f8747", x - .15, 1.9 * k, z, 0, n * 9); } else for (let i = 0; i < 4; i++) { const a = n * 20 + i * 1.7, h = .7 + noise(n * 9 + i) * .6; b.add(cyl(.025, .035, h, 5), "#7f9a52", x + Math.cos(a) * .25, h / 2, z + Math.sin(a) * .25); b.add(pill(.06, .16), "#7a4b2c", x + Math.cos(a) * .25, h, z + Math.sin(a) * .25); } },
  Volcano(b, x, z, n, m, w) { if (m && Math.abs(x) < 1) { if (w.peak) return; w.peak = [0, 0]; const q = [[2.05, 1.62, .9, "#54434f"], [1.62, 1.2, 1, "#63505c"], [1.2, .78, 1.1, "#4a3b46"]]; let y = 0; for (const [a, c, h, k] of q) { b.add(cyl(c, a, h, 11), k, 0, y + h / 2, 0); y += h; } for (let i = 0; i < 4; i++) { const a = i * 1.7 + .5; w.hot.add(box(.24, 2.7, .1, .04), "#ff8a3a", Math.cos(a) * 1.42, 1.55, Math.sin(a) * 1.42, Math.sin(a) * -.42, -a + PI / 2, Math.cos(a) * .42); } w.hot.add(cyl(.72, .72, .12, 14), "#ffb347", 0, 3.02, 0); } else if (m) for (let i = 0; i < 4; i++) { const h = 1.3 + noise(n * 7 + i) * 2; b.add(cyl(.26, .42, h, 6), i % 2 ? "#3f313b" : "#54434f", x + [-.4, .4, .3, -.4][i], h / 2, z + [-.3, -.35, .4, .45][i], 0, i); } else if (n < .4) { b.add(cyl(.05, .13, 1.3, 6), "#2b2128", x, .65, z, .1); b.add(cyl(.03, .06, .7, 5), "#2b2128", x + .22, 1, z, 0, 0, -.8); } else { stone(b, x, 0, z, .5, "#54434f"); w.hot.add(ball(.1, 1), "#ff8a3a", x + .25, .1, z + .25); } },
  Storm(b, x, z, n, m, w) { if (m && !w.lamp) { w.lamp = [x, z]; for (let i = 0; i < 5; i++) b.add(cyl(.66 - i * .06, .72 - i * .06, .72, 14), i % 2 ? "#e98f58" : "#f7efe0", x, .36 + i * .72, z); b.add(cyl(.72, .72, .14, 14), "#1f2c4a", x, 3.68, z); b.add(cyl(.05, .6, .6, 14), "#1f2c4a", x, 4.72, z); w.hot.add(cyl(.34, .34, .7, 12), "#ffe2a0", x, 4.08, z); } else if (m) { for (let i = 0; i < 3; i++) b.add(cyl(.1, .55 - i * .1, 2.4 - i * .6, 6), i % 2 ? "#5b6480" : "#74898f", x + i * .5 - .4, 1.2 - i * .3, z + (i % 2) * .5 - .2, 0, i, (i - 1) * .1); } else if (n < .42) pine(b, x, z, .62 + n * .6, ["#4c6f72", "#5f8684"]); else stone(b, x, 0, z, .55, "#5b6480"); }
};
const LILY = (b, y) => { b.add(cyl(.82, .82, .08, 18), "#7fae5b", 0, y, 0); b.add(box(.9, .1, .1, .02), "#5d8a48", 0, y + .02, 0, 0, .7); b.add(box(.9, .1, .1, .02), "#5d8a48", 0, y + .02, 0, 0, -.7); for (let i = 0; i < 6; i++) b.add(ball(.17, 1), i % 2 ? "#f2b8a2" : "#fbe3da", .3 + Math.cos(i * 1.05) * .17, y + .16, .2 + Math.sin(i * 1.05) * .17); b.add(ball(.12, 1), "#f3cd8c", .3, y + .27, .2); };
/* a place where no wood can lie */
const STOP = {
  River(g) { const b = new Bag(); [.86, .58, .3].forEach((r, i) => b.add(ring(r, .07, 4.6), i % 2 ? "#ffffff" : "#d4f0f6", 0, SEA + .1 - i * .05, 0, PI / 2, 0, i * 2)); const m = b.mesh(paint, false); g.add(m); return t => { m.rotation.y = -t * 2.6; }; },
  Canyon(g) { const b = new Bag(); [[0, 0, 1.5], [.5, .35, 1], [-.5, .3, .85], [.15, -.55, .9]].forEach(([x, z, h], i) => b.add(cyl(.03, .36, h, 5), i % 2 ? "#b65a38" : "#94472f", x, SEA + h / 2 - .1, z, 0, i)); b.add(ring(.85, .06), "#eefaf6", 0, SEA + .04, 0, PI / 2); g.add(b.mesh()); },
  Swamp(g) { const b = new Bag(); LILY(b, SEA + .1); const m = b.mesh(); m.rotation.y = g.position.x * 7; g.add(m); return t => { m.rotation.z = Math.sin(t * 1.3 + g.position.x) * .04; }; },
  Volcano(g) { const b = new Bag(); b.add(ring(.72, .2), "#3f313b", 0, SEA + .12, 0, PI / 2); g.add(b.mesh()); const u = [0, 1, 2].map(i => { const m = bagged([[ball(.3, 1), i ? "#ffc05a" : "#ff8a3a"]], glowing); g.add(m); return m; }); return t => u.forEach((m, i) => { const k = (t * .55 + i / 3 + noise(g.position.x + i)) % 1; m.position.set(Math.cos(i * 2.1) * .3, SEA + k * 1.5 - k * k * 1.1, Math.sin(i * 2.1) * .3); m.scale.setScalar(.25 + Math.sin(k * PI) * .9); }); },
  Storm(g) { const m = bagged([[box(1.5, .7, 1, .33), "#4b5474"], [box(.9, .8, .8, .38), "#5d678b", -.2, .35, 0], [box(.7, .55, .7, .26), "#566083", .45, .2, .15]]); m.castShadow = false; g.add(m); return t => { m.position.y = -.25 + Math.sin(t * 1.1 + g.position.x) * .12; m.rotation.y = Math.sin(t * .3 + g.position.z) * .4; }; }
};
const glowing = new T.MeshBasicMaterial({ vertexColors: true }), ghostOk = new T.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: .86, emissive: "#f3cd8c", emissiveIntensity: .16 }), ghostNo = new T.MeshLambertMaterial({ color: "#e2574f", transparent: true, opacity: .74 }), flat = (c, o) => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false });
const BOLT = [[.12, .9], [-.42, -.08], [-.06, -.08], [-.2, -.9], [.44, .16], [.06, .16]];

/* the deck of one square of wood. along: the planks lie across the way the piece goes */
function deck(p, worn, along, mat) {
  const [a, l, e] = WOOD[p], b = new Bag(); for (const s of [-.62, .62]) b.add(box(2, .16, .2, .05), e, 0, -.2, s);
  for (let i = 0; i < 5; i++) { if (worn && i === 2) { b.add(box(.32, .12, .62, .03), a, -.02, -.2, -.66, .3, .2, .15); b.add(box(.32, .12, .5, .03), a, .03, -.22, .7, -.3, -.25, -.1); continue; } b.add(box(.36, .17, 1.84, .05), i % 2 ? l : a, -.8 + i * .4, -.085, 0, worn ? (i % 2 ? .05 : -.06) : 0, worn ? (i - 2) * .07 : 0, 0); }
  for (const s of [-.8, .8]) for (const q of [-.78, .78]) b.add(cyl(.05, .05, .05, 8), "#1f2c4a", s, .01, q); const m = b.mesh(mat); if (!along) m.rotation.y = PI / 2; return m;
}
const digits = {}; function digit(n) { if (!digits[n]) { const c = canvas(128, 128), g = c.g; g.fillStyle = n < 2 ? "#ff7a2f" : "#1f2c4a"; g.beginPath(); g.arc(64, 64, 54, 0, 7); g.fill(); g.lineWidth = 8; g.strokeStyle = "#ffe2a0"; g.stroke(); g.fillStyle = "#fff"; g.font = "800 76px Figtree, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(n, 64, 69); digits[n] = new T.SpriteMaterial({ map: c.tex, depthTest: false }); } return digits[n]; }
function waves(look, falls) {
  const c = canvas(256, 256), g = c.g; if (!falls) { g.fillStyle = look.water; g.fillRect(0, 0, 256, 256); } g.strokeStyle = falls ? look.foam : look.wave; g.lineCap = "round";
  for (let i = 0; i < (falls ? 34 : 15); i++) { const x = noise(i) * 256, y = noise(i + 50) * 256, w = 16 + noise(i + 90) * 26; g.globalAlpha = .25 + noise(i + 7) * .6; g.lineWidth = falls ? 3 + noise(i) * 8 : 5; for (const d of [-256, 0, 256]) for (const q of falls ? [-256, 0, 256] : [0]) { g.beginPath(); if (falls) { g.moveTo(x + d, y + q); g.lineTo(x + d, y + q + 60 + w * 2); } else { g.moveTo(x + d - w, y); g.quadraticCurveTo(x + d - w / 2, y - 9, x + d, y); g.quadraticCurveTo(x + d + w / 2, y + 9, x + d + w, y); } g.stroke(); } }
  c.tex.wrapS = c.tex.wrapT = 1000; return c.tex;
}

/* water that fills the squares c of a grid and falls off its edges. me: who owns root, moves and look. way: where it flows */
export function pour(me, { size, X, Z, near, all, solid, hot, way, y = SEA }) {
  const L = me.look, geo = [], falls = [], foam = new Bag(), tex = waves(L), down = waves(L, true);
  for (let c = 0; c < size; c++) { if (!all(c) || solid(c)) continue; const x = X(c), z = Z(c), p = new T.PlaneGeometry(2, 2), u = p.attributes.uv, v = p.attributes.position; for (let i = 0; i < 4; i++) u.setXY(i, (x + v.getX(i)) / 8, (z - v.getY(i)) / -8); p.rotateX(-PI / 2); p.translate(x, y, z); geo.push(p);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = near(c, dx, dz); if (n >= 0 && solid(n)) foam.add(box(dx ? .2 : 2.1, .07, dz ? .2 : 2.1, .03), L.foam, x + dx * .9, y + .02, z + dz * .9); if (n >= 0 && all(n)) continue;
      /* the water leaves the world here */
      const h = 7.5, q = new T.PlaneGeometry(2.02, h, 1, 4), w = q.attributes.uv, a = []; for (let i = 0; i < q.attributes.position.count; i++) { const k = (q.attributes.position.getY(i) + h / 2) / h; w.setXY(i, w.getX(i) * .5 + c * .37, k * 1.4); a.push(1, 1, 1, Math.pow(k, 1.3)); } q.setAttribute("color", new T.Float32BufferAttribute(a, 4)); q.rotateY(dx ? dx * PI / 2 : dz > 0 ? 0 : PI); q.translate(x + dx * 1.03, y - h / 2 + .02, z + dz * 1.03); falls.push(q); foam.add(box(dx ? .24 : 2, .12, dz ? .24 : 2, .05), L.foam, x + dx * 1, y + .01, z + dz * 1); } }
  const m = new T.Mesh(T.mergeGeometries(geo), hot ? new T.MeshBasicMaterial({ map: tex }) : new T.MeshLambertMaterial({ map: tex })); m.receiveShadow = true; me.root.add(m); const f = foam.mesh(hot ? glowing : paint, false); me.root.add(f); me.moves.push(t => { f.position.y = Math.sin(t * 1.7) * .03; });
  if (falls.length) { const all1 = T.mergeGeometries(falls), back = new T.Mesh(all1, new T.MeshBasicMaterial({ color: L.water, vertexColors: true, transparent: true, side: T.DoubleSide, depthWrite: false, opacity: .8 })), fr = new T.Mesh(all1, new T.MeshBasicMaterial({ map: down, vertexColors: true, transparent: true, side: T.DoubleSide, depthWrite: false })); fr.renderOrder = 1; me.root.add(back, fr); }
  me.moves.push(t => { tex.offset.set(t * way[0], t * way[1]); down.offset.y = t * (hot ? .22 : .75); });
}

/* clouds that cross the sky under a world */
export function clouds(me) { const L = me.look, N = 11, a = W + 14, air = me.air = new T.Group(); me.root.add(air); me.moves.push(...Array.from({ length: N }, (_, i) => { const s = .8 + noise(i) * 1.1, m = bagged([[box(6 * s, 1.5 * s, 3 * s, .72 * s), L.cloud], [box(3 * s, 1.8 * s, 2.5 * s, .85 * s), L.cloud, -.6 * s, .9 * s, 0], [box(2.1 * s, 1.2 * s, 2.1 * s, .58 * s), L.cloud, 1.5 * s, .6 * s, .2 * s], [box(2.4 * s, .9 * s, 1.9 * s, .44 * s), L.cloud, -2.6 * s, -.1 * s, .5 * s]]); m.castShadow = m.receiveShadow = false; air.add(m); const z = -H - 6 + (H * 2 + 12) * ((i + .5) / N), y = -9 - noise(i + 60) * 5, v = .6 + noise(i + 80) * .7, p = noise(i + 40); return t => { const k = (p + t * .009 * v) % 1; m.position.set(-a - 6 + k * (a * 2 + 12), y + Math.sin(t * .3 + p * 9) * .5, z); m.scale.setScalar(Math.max(.01, Math.min(1, k * 8, (1 - k) * 8))); }; })); }

/* ---- one world ---- */
class Land {
  constructor(s) {
    const L = this.look = LOOK[s.land], g = this.root = new T.Group(), b = new Bag(), G = s.ground, self = this; this.land = s.land; this.moves = []; this.glow = []; this.hot = new Bag(); this.wood = {}; this.crocs = []; this.signs = [];
    const solid = c => c >= 0 && G[c] > 2 && G[c] !== 5, near = (c, dx, dz) => { const x = c % W + dx, z = Math.floor(c / W) + dz; return x < 0 || z < 0 || x >= W || z >= H ? -1 : z * W + x; }, void1 = c => c < 0 || G[c] === 5, wet = !!L.water;
    /* squares side by side melt into one piece of land, with round corners outside */
    const sheet = (is, y, h, r, color, grow) => { for (let c = 0; c < W * H; c++) { if (!is(c)) continue; const e = near(c, 1, 0), f = near(c, 0, 1), d = near(c, 1, 1), q = 2 + grow; b.add(box(q, h, q, r), color, X(c), y, Z(c)); if (e >= 0 && is(e)) b.add(box(q + 2, h, q, r), color, X(c) + 1, y, Z(c)); if (f >= 0 && is(f)) b.add(box(q, h, q + 2, r), color, X(c), y, Z(c) + 1); if (e >= 0 && f >= 0 && d >= 0 && is(e) && is(f) && is(d)) b.add(box(q + 2, h, q + 2, r), color, X(c) + 1, y, Z(c) + 1); } };
    const all = c => c >= 0 && G[c] !== 5, whole = wet ? all : solid;
    sheet(solid, -.13, .26, .12, L.top, .1); sheet(solid, -.34, .3, .1, L.rim, .16); sheet(solid, -.75, .7, .12, L.soil[0], -.04); sheet(whole, -1.45, .8, .14, L.soil[1], .02); sheet(whole, -2.1, .7, .14, L.rock, -.3);
    /* the underside hangs in points, longer in the middle */
    for (let c = 0; c < W * H; c++) if (whole(c)) { let k = 0; while (k < 3 && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([x, z]) => { const n = near(c, x * (k + 1), z * (k + 1)); return n >= 0 && whole(n); })) k++; const h = .9 + k * 1.5 + noise(c) * 1.1; b.add(cyl(1, .22, h, 7), c % 2 ? L.rock : L.soil[1], X(c) + noise(c + 9) * .3, -2.2 - h / 2, Z(c), 0, c); }
    for (let c = 0; c < W * H; c++) {
      const n = noise(c * 1.7 + s.land.length), x = X(c), z = Z(c);
      if (G[c] === 4) PROPS[s.land](b, x, z, n, true, this);
      /* a small thing in a corner of some squares, away from the middle where the friends pass */
      else if (G[c] === 3 && n < .62) { const o = [[-1, -1], [1, -1], [-1, 1], [1, 1]].sort((p, q) => void1(near(c, q[0], q[1])) - void1(near(c, p[0], p[1])))[0]; PROPS[s.land](b, x + o[0] * .62, z + o[1] * .62, noise(c + 31), false, this); }
      if (G[c] === 1) { b.add(cyl(.86, 1, 1.5, 9), s.land === "Volcano" ? "#54434f" : "#a9b0bd", x, -.8, z, 0, c); b.add(cyl(.78, .86, .16, 9), s.land === "Volcano" ? "#6d5965" : s.land === "Canyon" ? "#f2bd85" : "#c6ccd6", x, -.07, z, 0, c); if (!wet) b.add(cyl(.9, .1, 1.9, 8), L.rock, x, -2.3, z); if (s.land !== "Volcano") b.add(box(.5, .08, .4, .04), "#8fb774", x + .3, .03, z - .35, 0, c); }
      if (G[c] === 2) { const q = new T.Group(); q.position.set(x, 0, z); g.add(q); const f = STOP[s.land](q); if (f) this.moves.push(f); }
    }
    if (wet) pour(this, { size: W * H, X, Z, near, all, solid, hot: this.land === "Volcano", way: { River: [-.045, .012], Canyon: [0, .11], Swamp: [.01, .006], Volcano: [.016, .012] }[this.land] });
    /* the camp and the flag */
    const S = [], F = []; G.forEach((t, c) => { if (t === 6) S.push(c); if (t === 7) F.push(c); }); const far = a => a.slice().sort((p, q) => Math.hypot(X(q), Z(q)) - Math.hypot(X(p), Z(p)));
    this.camp = this.spots(S, s.kin); this.goal = this.spots(F, s.kin); const t = far(S)[0], f = far(F)[0], ty = X(t) > 0 ? -.5 : .5; b.add(cyl(.05, .95, 1.3, 4), "#e98f58", X(t), .65, Z(t) + .1, 0, PI / 4 + ty); b.add(cut([[-.34, 0], [.34, 0], [0, .86]], .08), "#1f2c4a", X(t), 0, Z(t) + .76, -.3); b.add(ball(.09, 1), "#f3cd8c", X(t), 1.34, Z(t) + .1);
    b.add(cyl(.07, .09, 3.6, 8), "#1f2c4a", X(f), 1.8, Z(f)); b.add(ball(.15, 1), "#f3cd8c", X(f), 3.65, Z(f)); b.add(cyl(.42, .5, .2, 12), "#f7efe0", X(f), .1, Z(f));
    const cloth = new T.PlaneGeometry(1.7, 1, 10, 1), fl = new T.Mesh(cloth, new T.MeshLambertMaterial({ color: "#e2574f", side: T.DoubleSide, emissive: "#e2574f", emissiveIntensity: .2 })), at0 = cloth.attributes.position.array.slice(); fl.castShadow = true; fl.position.set(X(f) + .9, 3.05, Z(f)); g.add(fl); this.moves.push(u => { const p = cloth.attributes.position; for (let i = 0; i < p.count; i++) { const k = (at0[i * 3] + .85) / 1.7; p.setZ(i, Math.sin(u * 5 - k * 5) * .22 * k); } p.needsUpdate = true; }); this.flag = [X(f), 3.4, Z(f)];
    g.add(b.mesh()); const hot = this.hot.parts.length ? this.hot.mesh(glowing, false) : null; if (hot) g.add(hot);
    if (this.mill) { const v = new Bag(); for (let i = 0; i < 4; i++) { const a = i * PI / 2; v.add(box(.12, 1.9, .08, .03), "#8a5a34", Math.sin(a) * -.95, Math.cos(a) * .95, 0, 0, 0, a); v.add(box(.5, 1.45, .05, .03), "#fffaf0", Math.sin(a) * -1.12 + Math.cos(a) * .25, Math.cos(a) * 1.12 + Math.sin(a) * .25, .02, 0, 0, a); } const m = v.mesh(); m.position.set(this.mill[0], 2.9, this.mill[1] + .98); g.add(m); this.moves.push(u => { m.rotation.z = u * .9; }); }
    if (this.peak) { const u = Array.from({ length: 6 }, () => { const m = new T.Mesh(box(1, 1, 1, .45), flat("#b79aa0", .75)); g.add(m); return m; }); this.moves.push(t => u.forEach((m, i) => { const k = (t * .16 + i / 6) % 1; m.position.set(Math.sin(k * 5 + i) * .5 + k * 1.2, 3.2 + k * 5.5, Math.cos(i * 2) * .3); m.scale.setScalar(.5 + k * 1.5); m.material.opacity = .7 * (1 - k) * Math.min(1, k * 8); m.rotation.y = i + t * .3; })); const p = new T.PointLight("#ff8a3a", 60, 16); p.position.set(0, 4.3, 0); g.add(p); this.moves.push(t => { p.intensity = 55 + Math.sin(t * 7) * 12 + Math.sin(t * 3.1) * 12; }); }
    if (this.lamp) { const p = new T.Group(), m = new T.Mesh(cyl(1.7, .16, 11, 16), flat("#ffe9b8", .16)); m.rotation.z = PI / 2; m.position.x = 5.6; p.add(m); p.position.set(this.lamp[0], 4.08, this.lamp[1]); g.add(p); this.moves.push(t => { p.rotation.y = t * .7; }); }
    if (s.land === "Storm") this.rain();
    this.friends = s.kin.map((load, i) => { const f = new Friend(i, load); this.put(f, i < s.saved ? this.goal[i] : this.camp[i]); g.add(f.g); return f; });
    /* the free squares, shown while a piece is in hand */
    this.net = new T.Mesh(new T.BufferGeometry(), flat("#ffffff", 0)); this.net.renderOrder = 2; g.add(this.net); clouds(this); this.ghosts = new T.Group(); g.add(this.ghosts);
  }
  /* a free place for each friend: the big ones take a square alone */
  spots(cells, kin) { const a = cells.slice().sort((p, q) => Math.hypot(X(p), Z(p)) - Math.hypot(X(q), Z(q))), out = []; let at = 0, half = -1; kin.forEach((load, i) => { if (load > 1) { const c = a[at++ % a.length]; out[i] = [X(c), Z(c)]; } }); kin.forEach((load, i) => { if (load > 1) return; if (half < 0) { half = a[at++ % a.length]; out[i] = [X(half) - .48, Z(half) + .1]; } else { out[i] = [X(half) + .48, Z(half) - .1]; half = -1; } }); return out; }
  put(f, [x, z]) { f.g.position.set(x, 0, z); }
  rain() { const n = 150, m = new T.Mesh(T.mergeGeometries(Array.from({ length: n }, (_, i) => box(.035, 1.1, .035, .01).clone().translate((noise(i) - .5) * 24, noise(i + 300) * 20, (noise(i + 600) - .5) * 28))), flat("#dbe3ff", .3)), o = m.clone(); this.root.add(m, o); this.moves.push(t => { const k = t * 14 % 20; m.position.set(-k * .1, -k, 0); o.position.set(-k * .1 + 2, 20 - k, 0); }); }
}

/* ---- the stage: the camera, the light, and what plays over time ---- */
export class Stage {
  constructor(cv) {
    this.cv = cv; this.gl = new T.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, powerPreference: "high-performance" }); this.gl.shadowMap.enabled = true; this.gl.shadowMap.type = T.PCFShadowMap; this.gl.setClearColor(0, 0); this.scene = new T.Scene(); this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 1, 300);
    this.hemi = new T.HemisphereLight("#fff", "#ead9c0", 2); const s = this.sun = new T.DirectionalLight("#fff0d6", 2); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); s.shadow.normalBias = .05; s.shadow.bias = -.0004; s.shadow.radius = 3; const q = s.shadow.camera; q.left = q.bottom = -19; q.right = q.top = 19; q.near = 1; q.far = 120; q.updateProjectionMatrix(); this.scene.add(this.hemi, s, s.target);
    this.acts = []; this.time = 0; this.last = 0; this.on = false; this.view = null; this.now = { yaw: 0, tilt: .9, size: .1, x: 0, z: 0 }; this.aim = { ...this.now }; this.turn = 0; this.dark = document.documentElement.dataset.theme === "dark" ? 1 : 0; this.thrift = 1; this.slow = 16; this.tick = this.tick.bind(this);
  }
  /* something that plays: f gets 0 to 1, then end */
  act(ms, f, wait = 0, end, move) { if (calm) { f(1); if (end) end(); return; } this.acts.push({ t: -wait / 1000, d: ms / 1000, f, end, move }); if (wait) f(0); }
  /* a whole world that travels: cut short, it arrives at once */
  travel(ms, f, wait = 0, end) { this.act(ms, f, wait, end, true); }
  /* stops every movement. A world on its way goes to its place, so a tap on Restart never leaves it halfway */
  still() { const a = this.acts; this.acts = []; for (const q of a) if (q.move) { q.f(1); if (q.end) q.end(); } }
  show(v) { if (v === this.on) return; this.on = v; if (v) { this.last = 0; requestAnimationFrame(this.tick); } }
  drop(r) { this.scene.remove(r); r.traverse(o => { if (o.geometry && !o.isSprite && o.geometry.attributes.color) o.geometry.dispose(); }); }
  /* the way the camera looks: around, and down */
  pose(tall) { return tall ? [.3, .98] : [PI / 2 - .34, .86]; }
  /* ---- what the screen shows ---- */
  fit(top, bottom, left = 0, right = 0) { if (top !== undefined) this.view = { top, bottom, left, right }; if (!this.view) return; const v = this.view, w = innerWidth, h = innerHeight, px = Math.min(devicePixelRatio || 1, 2) * this.thrift, was = w + "|" + h + "|" + px; if (was !== this.was) { this.was = was; this.gl.setPixelRatio(px); this.gl.setSize(w, h, false); } const free = w - v.left - v.right, tall = (v.bottom - v.top) > free * .95, a = this.aim, g = this.pose(tall); a.yaw = g[0]; a.tilt = g[1];
    let l = 1e9, r = -1e9, t = -1e9, b = 1e9; const cy = Math.cos(a.yaw), sy = Math.sin(a.yaw); for (const [x, y, z] of this.points()) { const u = x * cy - z * sy, e = y * Math.cos(a.tilt) - (x * sy + z * cy) * Math.sin(a.tilt); l = Math.min(l, u); r = Math.max(r, u); t = Math.max(t, e); b = Math.min(b, e); }
    a.size = Math.max((r - l) / (free - 20), (t - b) / (v.bottom - v.top)); a.u = (l + r) / 2; a.v = (t + b) / 2; if (!this.seen) { this.seen = true; Object.assign(this.now, a); if (!calm) { this.now.size *= 1.5; this.now.yaw -= .9; } } if (calm) Object.assign(this.now, a); }
  lens(now) { const { yaw, tilt, size, u, v } = now, c = this.cam, d = 120, w = innerWidth, h = innerHeight, q = this.view, ox = ((q.left + w - q.right) / 2 - w / 2) * size, oy = ((q.top + q.bottom) / 2 - h / 2) * size; c.position.set(Math.sin(yaw) * Math.cos(tilt) * d, Math.sin(tilt) * d, Math.cos(yaw) * Math.cos(tilt) * d); c.lookAt(0, 0, 0); c.left = u - ox - w / 2 * size; c.right = u - ox + w / 2 * size; c.top = v + oy + h / 2 * size; c.bottom = v + oy - h / 2 * size; c.updateProjectionMatrix(); c.updateMatrixWorld(); }
  /* the place on the ground (height y) under a point of the screen, and the point of the screen of a place */
  ground(px, py, y = 0) { const v = new T.Vector3(px / innerWidth * 2 - 1, 1 - py / innerHeight * 2, -1).unproject(this.cam), d = this.cam.getWorldDirection(new T.Vector3()); v.addScaledVector(d, (y - v.y) / d.y); return [v.x, v.z]; }
  screen(x, y, z) { const v = new T.Vector3(x, y, z).project(this.cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight, 2 / this.now.size]; }
  tick(ms) { if (!this.on) return; requestAnimationFrame(this.tick); const real = this.last ? ms - this.last : 16; this.last = ms; this.draw(Math.min(.05, real / 1000)); if (real < 200) { this.slow = this.slow * .96 + real * .04; /* a slow device draws fewer points */ if (this.slow > 27 && this.thrift > .5 && this.time > 3) { this.thrift = Math.max(.5, this.thrift - .2); this.slow = 16; this.fit(); } } }
  draw(dt) {
    const L = this.land; if (!L) return; this.time += calm ? 0 : dt; const t = this.time; for (const a of this.acts.slice()) { a.t += dt; if (a.t < 0) continue; const k = Math.min(1, a.t / a.d); a.f(k); if (k === 1) { const i = this.acts.indexOf(a); if (i >= 0) this.acts.splice(i, 1); if (a.end) a.end(); } }
    const want = document.documentElement.dataset.theme === "dark" ? 1 : 0; this.dark += (want - this.dark) * Math.min(1, dt * 3.2); const n = this.dark, d = this.day, f = this.flash = Math.max(0, (this.flash || 0) - dt * 4); this.hemi.intensity = (2.1 - n * .45) * d + f * 2.5; this.hemi.color.set("#ffffff").lerp(C1.set("#a9b4e8"), n * .8); this.hemi.groundColor.set("#ead9c0").lerp(C1.set("#2b3358"), n); this.sun.intensity = (2 - n * .95) * d; this.sun.color.set("#fff0d6").lerp(C1.set("#cdd6ff"), n); this.sun.position.set(-16, 34, 15);
    const k = 1 - Math.exp(-dt * 3.6), w = this.now, a = this.aim; w.yaw += (a.yaw + this.turn - w.yaw) * k; for (const q of ["tilt", "size", "u", "v"]) w[q] += ((a[q] || 0) - (w[q] || 0)) * k; if (!this.held) this.turn *= 1 - Math.min(1, dt * 2.5); const sway = calm ? 0 : Math.sin(t * .35) * .035; this.lens({ ...w, yaw: w.yaw + sway, v: w.v - (calm ? 0 : Math.sin(t * .8) * .16) });
    for (const m of L.moves) m(t); /* the clouds always cross the screen from left to right */ L.air.rotation.y = a.yaw - .2; this.play(calm ? 0 : dt, t, w); this.gl.render(this.scene, this.cam);
  }
}

/* ---- The bridge ---- */
export class World extends Stage {
  /* the world of this state. intro: it comes up from the clouds */
  load(s, intro) {
    const old = this.land; this.still(); this.land = new Land(s); this.scene.add(this.land.root); if (old) { const r = old.root; if (intro && !calm && old.land !== this.land.land) this.travel(420, k => { r.position.y = -26 * k * k; }, 0, () => this.drop(r)); else this.drop(r); }
    this.sync(s, true); const g = this.land.root; if (intro && !calm) { const other = !old || old.land !== s.land; if (other) { this.travel(950, k => { const e = ease(k); g.position.y = (1 - e) * -24 + Math.sin(k * PI) * .9; }, old ? 200 : 0); this.now.yaw = this.aim.yaw - .9; } this.land.friends.forEach((f, i) => { const z = f.size; this.act(380, k => { f.g.scale.setScalar(Math.max(.001, z * (1 + Math.sin(k * PI) * .25) * Math.min(1, k * 1.6))); }, (other ? 600 : 80) + i * 70); }); }
    const d = this.land.look.day; this.day = d; this.fit();
  }
  /* wood, creatures and signs follow the state */
  sync(s, quiet) {
    const L = this.land, n = W * H; for (let c = 0; c < n; c++) {
      const w = s.wood[c], o = L.wood[c]; if (!w) { if (o) { L.root.remove(o.g); delete L.wood[c]; } continue; }
      const sig = w.p + "|" + w.h + "|" + w.i; if (!o || o.sig !== sig) { const along = o && o.i === w.i ? o.along : [c - 1, c + 1].some(d => Math.floor(d / W) === Math.floor(c / W) && s.wood[d] && s.wood[d].i === w.i), g = new T.Group(); g.add(deck(w.p, w.h < 2, along, paint)); g.position.set(X(c), 0, Z(c)); L.root.add(g); if (o) L.root.remove(o.g); L.wood[c] = { g, sig, along, i: w.i }; if (!o && !quiet) this.act(430, k => { const b = k < .55 ? 1 - Math.pow(k / .55, 2) : 0; g.position.y = b * 3 + (k >= .55 ? -Math.sin((k - .55) / .45 * PI) * .28 : 0); g.rotation.z = b * .12; }); }
      const q = L.wood[c]; if (w.t) { if (!q.n) { q.n = new T.Sprite(digit(w.t)); q.n.position.y = .75; q.n.scale.setScalar(1.05); q.n.renderOrder = 8; q.g.add(q.n); } q.n.material = digit(w.t); }
    }
    s.crocs.forEach((o, i) => { let k = L.crocs[i]; if (!k) { const g = new T.Group(), b = new Bag(), c = "#7fa04f"; b.add(box(.9, .5, 1.25, .2), c, 0, 0, -.1); b.add(box(.62, .26, .85, .11), c, 0, -.02, .8); b.add(box(.56, .12, .8, .05), "#dfe8b8", 0, -.18, .8); b.add(box(.42, .28, .8, .12), c, 0, -.05, -.95); for (const e of [-1, 1]) { b.add(ball(.17, 1), "#f7efe0", e * .25, .32, .36); b.add(ball(.09, 1), "#131312", e * .25, .36, .47); } for (let j = 0; j < 4; j++) b.add(cyl(.01, .11, .22, 4), "#5f7f38", 0, .3, .05 - j * .32); for (let j = 0; j < 3; j++) for (const e of [-1, 1]) b.add(cyl(.045, .005, .1, 4), "#ffffff", e * .27, -.14, .65 + j * .2); const m = b.mesh(); g.add(m); g.position.set(X(o.c), SEA + .12, Z(o.c)); L.root.add(g); k = L.crocs[i] = { g, m, c: o.c }; L.moves.push(t => { m.rotation.y = Math.sin(t * 2.4 + i) * .09; m.position.y = Math.sin(t * 1.9 + i * 2) * .04; }); }
      const to = Math.atan2(Math.sign(o.d % W) * (Math.abs(o.d) < W ? 1 : 0), Math.abs(o.d) < W ? 0 : Math.sign(o.d)), g = k.g, a = g.rotation.y, d = Math.atan2(Math.sin(to - a), Math.cos(to - a)); if (quiet) g.rotation.y = to; else if (Math.abs(d) > .01) this.act(260, e => { g.rotation.y = a + d * ease(e); }, 260); if (k.c !== o.c) { const x = X(k.c), z = Z(k.c); k.c = o.c; if (quiet) g.position.set(X(o.c), g.position.y, Z(o.c)); else this.act(340, e => { g.position.x = x + (X(o.c) - x) * ease(e); g.position.z = z + (Z(o.c) - z) * ease(e); }); } });
    for (const g of L.signs) L.root.remove(g); L.signs = []; (s.land === "Storm" && !s.over && s.sky[0] || []).forEach(c => { const g = new T.Group(), b = new Bag(); b.add(ring(.8, .1), "#ffd772", 0, .06, 0, PI / 2); const r = b.mesh(glowing, false), m = bagged([[cut(BOLT, .2), "#ffd772"]], glowing); m.castShadow = false; m.scale.setScalar(1.05); m.position.y = 1.15; g.add(r, m); g.position.set(X(c), 0, Z(c)); g.userData = { m, r, c }; L.root.add(g); L.signs.push(g); });
    /* the free squares */
    const a = []; for (let c = 0; c < n; c++) if (!s.ground[c] && !s.wood[c]) a.push(box(1.8, .03, 1.8, .01).clone().translate(X(c), s.land === "Storm" ? -.1 : SEA + .07, Z(c))); L.net.geometry.dispose(); L.net.geometry = a.length ? T.mergeGeometries(a) : new T.BufferGeometry();
  }
  /* the piece in hand, over the squares at */
  ghost(at, p, ok) {
    const L = this.land, g = L.ghosts; g.clear(); L.net.userData.to = at === undefined ? 0 : L.land === "Storm" ? .2 : .26; if (!at) return; at.forEach(c => { const along = at.some(d => Math.abs(d - c) === 1 && Math.floor(d / W) === Math.floor(c / W)), m = deck(p, false, along, ok ? ghostOk : ghostNo); m.position.set(X(c), .12, Z(c)); m.castShadow = ok; g.add(m); });
  }
  /* friend i goes along the path, T ms a square. Returns how long it takes */
  walk(i, path, ms) {
    const L = this.land, f = L.friends[i], p = [L.camp[i], ...path.map(c => [X(c), Z(c)]), L.goal[i]], len = [0]; for (let k = 1; k < p.length; k++) len.push(len[k - 1] + Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1])); const all = len[len.length - 1], time = all / 2 * ms; f.path = true;
    this.act(time, k => { const d = k * all; let j = 1; while (j < p.length - 1 && len[j] < d) j++; const u = (d - len[j - 1]) / (len[j] - len[j - 1] || 1), a = p[j - 1], b = p[j]; f.g.position.x = a[0] + (b[0] - a[0]) * u; f.g.position.z = a[1] + (b[1] - a[1]) * u; f.face = Math.atan2(b[0] - a[0], b[1] - a[1]); f.walk = 1; }, 0, () => { f.path = false; f.walk = 0; f.glad = 1; setTimeout(() => { f.glad = this.party ? 1 : 0; }, 900); });
    return { time, at: path.map((c, k) => len[k + 1] / all * time) };
  }
  worn(c, w) { const o = this.land.wood[c]; if (!o) return; o.g.children[0].removeFromParent(); o.g.add(deck(w.p, true, o.along, paint)); o.sig = w.p + "|1|" + w.i; }
  press(c, big) { const o = this.land.wood[c]; if (o) this.act(300, k => { o.g.position.y = -Math.sin(k * PI) * (big ? .3 : .14); }); }
  /* the wood leaves: it sinks, burns, is bitten or falls off the edge */
  lose(c, how, wait) { const L = this.land, o = L.wood[c]; if (!o) return; if (calm) return; delete L.wood[c]; const g = o.g, r = noise(c) - .5; this.act(620, k => { if (how === "burn") { g.scale.setScalar(1 - k * .9); g.position.y = k * 1.2; g.rotation.y = k * 2; } else if (how === "edge") { g.position.z = Z(c) + Math.min(1, k * 2.2) * 2; g.position.y = -Math.pow(Math.max(0, k - .3) / .7, 2) * 9; g.rotation.x = k * 1.6; } else { g.position.y = -k * k * 3.4; g.rotation.set(k * r * 2.4, 0, k * (r > 0 ? .8 : -.8)); } }, wait, () => L.root.remove(g)); }
  drift(list) { const L = this.land; list.slice().sort((a, b) => b - a).forEach(c => { const o = L.wood[c - W]; if (!o) return; delete L.wood[c - W]; L.wood[c] = o; const z = Z(c); this.act(420, k => { o.g.position.z = z - 2 * (1 - ease(k)); o.g.position.y = Math.sin(k * PI * 2) * .1; }); }); }
  bite(c, at) { const k = this.land.crocs.find(o => o.c === at); if (!k) return; const x = (X(c) - X(at)) * .5, z = (Z(c) - Z(at)) * .5; k.g.rotation.y = Math.atan2(x, z); this.act(460, e => { const u = Math.sin(e * PI); k.g.position.set(X(at) + x * u, SEA + .12 + u * .5, Z(at) + z * u); k.m.rotation.x = -u * .5; }); }
  strike(c) { const g = new T.Group(), b = new Bag(); let x = 0, z = 0; for (let y = 0; y < 14; y += 1.4) { const nx = (Math.random() - .5) * 1.1, nz = (Math.random() - .5) * .6, l = Math.hypot(nx - x, 1.4); b.add(box(.17, l, .17, .03), "#fff6d6", (x + nx) / 2, y + .7, z, 0, 0, Math.atan2(x - nx, 1.4)); x = nx; } g.add(b.mesh(glowing, false)); g.position.set(X(c), 0, Z(c)); this.land.root.add(g); this.flash = 1; this.act(260, k => { g.visible = k < .35 || (k > .5 && k < .75); }, 0, () => g.removeFromParent()); }
  cheer(v) { this.party = v; for (const f of this.land.friends) f.glad = v ? 1 : 0; }
  /* the corners the camera must show */
  points() { const out = []; R.MAPS[this.land ? this.land.land : "River"].forEach((row, j) => row.split("").forEach((q, i) => { if (q !== " ") for (const dx of [-1, 1]) for (const dz of [-1, 1]) for (const y of [q === "M" || q === "G" ? 2.4 : .4, -1.4]) out.push([X(i) + dx, y, (j - (H - 1) / 2) * 2 + dz]); })); return out; }
  /* the square under a point of the screen, or -1, and where a square is on the screen, and how wide */
  cell(px, py) { const v = this.ground(px, py), x = Math.round(v[0] / 2 + (W - 1) / 2), z = Math.round(v[1] / 2 + (H - 1) / 2); return x < 0 || z < 0 || x >= W || z >= H ? -1 : z * W + x; }
  px(c, y = 0) { return this.screen(X(c), y, Z(c)); }
  play(dt, t, w) { const L = this.land; for (const o of L.friends) o.step(dt, w.yaw); const net = L.net.material, to = L.net.userData.to || 0; net.opacity += (to - net.opacity) * Math.min(1, dt * 9); L.net.visible = net.opacity > .01; L.ghosts.position.y = Math.sin(t * 4) * .08; for (const g of L.signs) { g.userData.m.rotation.y = w.yaw; g.userData.m.position.y = 1.15 + Math.sin(t * 4) * .14; g.userData.r.scale.setScalar(1 + Math.sin(t * 5) * .07); } }
}
const C1 = new T.Color();
export { clamp, ease, calm, flat, glowing, noise, pine, tree, stone };
