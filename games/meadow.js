/* /games/#minesweeper: 100 squares on a floating piece of land, each under a bush, a heap of sand or a moon rock. Some hide a friend who sleeps.
   It shows a state and plays what happens; boards.js holds the game */
import { box, ball, cyl, ring, pill, cut } from "/projects/city/kit.js";
import { Friend, clouds, calm, noise, pine, tree, stone, glowing } from "/games/world.js?v=4";
import { Board, Place, Tiles, Signs, Many, Bag, T, say } from "/games/grid.js?v=2";

const PI = Math.PI, N = 10, X = c => (c % N - 4.5) * 2, Z = c => (Math.floor(c / N) - 4.5) * 2, BACK = -12;
const LOOK = {
  Hard: { name: "Meadow", cloud: "#ffffff", floor: ["#cfe5a8", "#c3dc99"], rim: "#8fbd70", soil: "#b98657", rock: ["#a5744c", "#8d6140"], lid: ["#6da85f", "#5f9a54"], lift: "#8cc47b", dot: ["#ffffff", "#f3cd8c", "#f2a9b8"] },
  Expert: { name: "Beach", cloud: "#fff4e4", floor: ["#fbe8c2", "#f5deb0"], rim: "#e7c586", soil: "#d9a566", rock: ["#c48a55", "#aa7546"], lid: ["#e5a05e", "#d99150"], lift: "#f3bb80", dot: ["#fff4e0", "#f2a08a", "#8fd0d6"] },
  Master: { name: "Moon", cloud: "#7f86ad", floor: ["#c9cbe0", "#bbbed6"], rim: "#9a9ec0", soil: "#7c80a6", rock: ["#666a90", "#565a7e"], lid: ["#70759f", "#646993"], lift: "#8f95c2", dot: ["#9aa0c9", "#555a82", "#f3cd8c"] }
};
const INK = ["", "#2f5fb3", "#2f7d47", "#c0392b", "#5b3a9e", "#9a4a12", "#12707a", "#131312", "#62615c"];
/* a nightcap */
const cap = i => b => { const c = ["#5a70ad", "#c9562a", "#5d7f6b"][i % 3]; b.add(cyl(.5, .78, .5, 16), c, 0, 2.02, 0); b.add(cyl(.82, .82, .18, 18), "#f3f2ee", 0, 1.84, 0); b.add(cyl(.12, .46, .62, 12), c, .26, 2.42, 0, 0, 0, -.75); b.add(ball(.2, 1), "#f3f2ee", .62, 2.52, 0); };

class Meadow extends Place {
  constructor(s) {
    super(LOOK[s.level] || LOOK.Hard); const L = this.look, g = this.root, b = new Bag(), hot = new Bag(), moon = s.level === "Master", sand = s.level === "Expert"; this.level = s.level; this.sleepers = {}; this.flags = {};
    const land = this.net(11, 13, (i, j) => j > 1 || (i > 0 && i < 10 && j > 0) || (i > 1 && i < 9), 0, -2); this.ground(land, b, [[-.32, .5, 2, .2, L.rim], [-.95, 1, 1.96, .16, L.soil], [-1.8, .9, 1.74, .16, L.rock[0]]], -2.1, L.rock);
    for (let c = 0; c < 100; c++) b.add(box(1.94, .16, 1.94, .05), L.floor[(c % N + Math.floor(c / N)) % 2], X(c), -.06, Z(c));
    /* what stands behind */
    if (moon) {
      b.add(cyl(.72, .86, 2.3, 14), "#f3f2ee", 4.4, 1.75, BACK); b.add(cyl(.04, .72, 1.2, 14), "#e98f58", 4.4, 3.5, BACK); b.add(ring(.34, .09), "#1f2c4a", 4.4, 2.2, BACK + .78); b.add(ball(.3, 1), "#8fd0d6", 4.4, 2.2, BACK + .6); for (const a of [.5, 2.6, 4.7]) b.add(box(.14, 1, .8, .06), "#c9562a", 4.4 + Math.sin(a) * .95, .75, BACK + Math.cos(a) * .95, .1, a); for (const [x, z, r] of [[-6, -.4, .8], [-2.2, .8, .5], [7.6, .7, .55]]) { b.add(ring(r, .16), "#9a9ec0", x, -.06, BACK + z, PI / 2); b.add(cyl(r, r, .06, 18), "#7c80a6", x, -.06, BACK + z); } stone(b, -4, 0, BACK - .9, 1, "#9a9ec0"); stone(b, 1, 0, BACK - .6, .7, "#8a8fb3");
      const star = new Many(ball(.09, 1), new T.MeshBasicMaterial(), 60, false); g.add(star.m); for (let i = 0; i < 60; i++) { star.tint(i, i % 4 ? "#ffffff" : "#f3cd8c"); star.put(i, (noise(i) - .5) * 60, -14 + noise(i + 9) * 8, -20 - noise(i + 70) * 26, .6 + noise(i + 3)); }
    } else if (sand) {
      b.add(cyl(.05, .05, 2.8, 6), "#f3f2ee", 2.6, 1.4, BACK, 0, 0, .1); b.add(cyl(.05, 1.6, .7, 12), "#e2574f", 2.5, 2.8, BACK, 0, 0, .1); b.add(cyl(.05, .9, .42, 12), "#f7f2e4", 2.48, 3.02, BACK, 0, 0, .1); b.add(box(1.1, .1, 2, .05), "#8fd0d6", 3.8, 0, BACK + .3, 0, .2);
      for (const [x, z, k] of [[-6.4, 0, 1], [-4.8, -.9, .8], [7.2, -.3, 1.1]]) { for (let i = 0; i < 5; i++) b.add(cyl(.16 * k, .2 * k, .68 * k, 8), i % 2 ? "#a5744c" : "#b98657", x + i * i * .05, (.3 + i * .6) * k, BACK + z, 0, 0, -.1 * i * .5); for (let i = 0; i < 7; i++) { const a = i * .9; b.add(box(1.7 * k, .1, .42 * k, .05), i % 2 ? "#5f9a54" : "#74b265", x + .9 * k + Math.cos(a) * .72 * k, 3.15 * k, BACK + z + Math.sin(a) * .72 * k, 0, -a, -.35); } }
      b.add(cyl(.5, .62, .6, 10), "#f0cf95", -1.4, .25, BACK + .2); b.add(cyl(.3, .42, .5, 10), "#f0cf95", -1.4, .75, BACK + .2); b.add(cyl(.02, .3, .4, 10), "#e2574f", -1.4, 1.2, BACK + .2);
    } else {
      for (const [x, z, k] of [[-7.2, .2, 1.3], [-5.1, -.8, .95], [6.9, -.1, 1.25]]) tree(b, x, BACK + z, k); pine(b, 4.9, BACK - .7, 1.1); b.add(cut([[-1.5, 0], [0, 2.1], [1.5, 0]], 2), "#e98f58", 0, 0, BACK); b.add(cut([[-.62, 0], [0, 1.35], [.62, 0]], .1), "#1f2c4a", 0, .02, BACK + 1); b.add(cyl(.04, .04, .7, 6), "#f3f2ee", 0, 2.3, BACK); b.add(cut([[0, 0], [.6, .2], [0, .42]], .05), "#f3cd8c", .02, 2.22, BACK); for (const a of [0, 1, 2]) b.add(cyl(.07, .07, .8, 6), "#8a5a34", 2.5, .05, BACK + .6, PI / 2, a * 1.05); hot.add(cyl(.02, .2, .55, 7), "#ffb347", 2.5, .4, BACK + .6);
    }
    for (let c = 0; c < 26; c++) { const e = c % 2 ? 10.5 : -10.5, z = -9 + Math.floor(c / 2) * 1.6, n = noise(c + 4); if (n < .4) stone(b, e, -.06, z, .2 + n * .3, moon ? "#8a8fb3" : sand ? "#fff4e0" : "#c9c6bb"); else if (!moon && !sand) { b.add(cyl(.02, .02, .3, 5), "#5f8f4e", e, .05, z); b.add(ball(.1, 1), L.dot[c % 3], e, .24, z); } } g.add(b.mesh()); if (hot.parts.length) g.add(hot.mesh(glowing, false));
    /* the lids */
    const lid = new Bag(); if (moon) { lid.add(box(1.72, .95, 1.72, .34), "#ffffff", 0, .44, 0); lid.add(cyl(.3, .36, .1, 12), "#c9cbe0", .28, .9, .2); lid.add(cyl(.18, .2, .1, 12), "#c9cbe0", -.42, .9, -.3); } else if (sand) { lid.add(box(1.72, .8, 1.72, .36), "#ffffff", 0, .36, 0); lid.add(box(1.1, .5, 1.1, .24), "#fff3e2", 0, .76, 0); } else { lid.add(box(1.74, 1, 1.74, .4), "#ffffff", 0, .46, 0); lid.add(box(.95, .7, .95, .32), "#eefbe2", -.22, .86, -.16); lid.add(box(.7, .5, .7, .24), "#e2f4d4", .42, .8, .34); }
    const one = lid.mesh().geometry; this.lids = new Tiles(one, 100, c => [X(c), Z(c)], new T.MeshLambertMaterial({ vertexColors: true })); this.base = new Tiles(box(.1, .1, .1), 100, c => [X(c), Z(c)]); this.base.mesh.visible = false; this.signs = new Signs(100, this.base, .07); g.add(this.lids.mesh, this.base.mesh, this.signs.mesh);
    this.cursor = new Bag().add(ring(.98, .08), "#ff7a4a", 0, 0, 0, PI / 2).mesh(glowing, false); this.cursor.visible = false; g.add(this.cursor);
    [[3, .6, [-2.8, -.06, BACK + .7]], [2, .56, [6, -.06, BACK + .9]]].forEach(([i, z, at]) => { const f = new Friend(i, 1, moon ? k => { k.add(ring(1.02, .09), "#f3f2ee", 0, 1.05, 0); k.add(box(1.1, 1.1, .5, .2), "#f3f2ee", 0, 1, -.75); } : null); f.size = z; f.g.scale.setScalar(z); f.g.position.set(...at); g.add(f.g); this.friends.push(f); }); clouds(this);
  }
  flag(c) { const g = new T.Group(), b = new Bag(); b.add(cyl(.06, .06, 1.5, 7), "#f3f2ee", 0, .75, 0); b.add(ball(.11, 1), "#f3cd8c", 0, 1.52, 0); b.add(cut([[.04, .8], [1.05, 1.12], [.04, 1.44]], .09), "#e2574f", 0, 0, 0); g.add(b.mesh()); g.position.set(X(c) - .2, .9, Z(c)); this.root.add(g); return g; }
  sleeper(c) { const f = new Friend([3, 2, 1, 0, 6, 7][c % 6], 1, cap(c)), z = say("z", "#ffffff"); f.size = .62; f.g.scale.setScalar(.62); f.g.position.set(X(c), -.28, Z(c)); f.z = z; this.root.add(f.g, z); z.renderOrder = 5; f.c = c; f.nap = true; return f; }
  step(dt, t, w) { this.lids.tick(dt); this.base.tick(dt); this.signs.tick(dt); for (const c in this.flags) this.flags[c].rotation.set(Math.sin(t * 2 + +c) * .04, Math.sin(t * 1.4 + +c) * .2, 0); for (const c in this.sleepers) { const f = this.sleepers[c]; f.step(calm ? 0 : dt, w.yaw); if (f.nap) { f.eyes.scale.y = .12; f.up.scale.y = 1 + Math.sin(t * 1.8 + +c) * .05; const k = (t * .45 + noise(+c)) % 1; f.z.position.set(X(+c) + .5 + Math.sin(k * 5) * .2, 1.1 + k * 1.6, Z(+c)); f.z.scale.setScalar(.25 + k * .5); f.z.visible = k < .93; } } }
}

export class World extends Board {
  load(s, intro) { const same = this.land && this.land.level === s.level; this.swap(new Meadow(s), intro, same); this.sync(s, -1, true); if (intro && !calm) for (let c = 0; c < 100; c++) if (!s.open[c]) { const o = this.land.lids.o[c]; o.k = ""; this.land.lids.to(c, 0, 1, "#" + o.tc.getHexString(), (same ? .05 : .5) + (c % N + Math.floor(c / N)) * .03); o.s = o.ts = 0; } this.fit(); }
  /* sel: the square under the pointer. out: the squares that just opened, from square c outwards */
  sync(s, sel = -1, now, out, from) {
    const L = this.land, lost = s.over && !s.won, at = (c, d) => Math.hypot(c % N - d % N, Math.floor(c / N) - Math.floor(d / N)), R = window.Rules, when = c => out && out.indexOf(c) >= 0 ? at(c, from) * .05 : 0;
    for (let c = 0; c < 100; c++) { const here = s.mine && s.mine[c], show = s.over && here, open = s.open[c] || show; L.lids.to(c, open ? .5 : c === sel ? .14 : 0, open ? 0 : 1, c === sel && !open ? L.look.lift : L.look.lid[(c % N + Math.floor(c / N)) % 2], show && !now ? .15 + at(c, s.last) * .07 : when(c), now); L.signs.set(c, s.open[c] && !here ? R.near(s.mine, c) : 0, INK[s.open[c] && !here ? R.near(s.mine, c) : 0], 1.75, now);
      if (out && s.open[c] && out.indexOf(c) >= 0 && !calm) L.signs.o[c].s = -at(c, from) * .25;
      if (s.flag[c] && !show && !L.flags[c]) { const g = L.flags[c] = L.flag(c); if (!now) this.act(420, k => { g.position.y = .9 + (1 - k) * (1 - k) * 3.5; g.scale.setScalar(Math.min(1, k * 2)); }, 0, () => L.lids.kick(c, -5)); } else if ((!s.flag[c] || show) && L.flags[c]) { const g = L.flags[c]; delete L.flags[c]; this.act(260, k => { g.position.y = .9 + k * 2.5; g.scale.setScalar(Math.max(.001, 1 - k)); }, 0, () => L.root.remove(g)); }
      if (show && !L.sleepers[c]) { const f = L.sleepers[c] = L.sleeper(c), woke = lost && s.open[c]; if (woke) { f.nap = false; f.glad = 1; f.g.position.y = -.05; f.size = .8; f.g.scale.setScalar(.8); L.root.remove(f.z); f.z = say("!", "#ffffff", "#e2574f"); f.z.position.set(X(c), 3.2, Z(c)); f.z.scale.setScalar(1.3); f.z.renderOrder = 6; L.root.add(f.z); } } }
    for (const f of L.friends) f.glad = s.won ? 1 : 0;
  }
  point(c) { const L = this.land; if (!L) return; L.cursor.visible = c >= 0; if (c >= 0) L.cursor.position.set(X(c), .16, Z(c)); }
  /* the leaves fly where a lid goes */
  puff(list, from) { const L = this.land; list.slice(0, 26).forEach(c => L.sparks.burst(X(c), .6, Z(c), { n: list.length > 8 ? 4 : 9, c: [...L.look.lid, L.look.lift], v: 6, wait: Math.hypot(c % N - from % N, Math.floor(c / N) - Math.floor(from / N)) * .05 })); }
  wake(c) { this.land.sparks.burst(X(c), .8, Z(c), { n: 30, c: ["#e2574f", "#f3cd8c", "#ffffff"], v: 11 }); for (let d = 0; d < 100; d++) { const k = Math.hypot(d % N - c % N, Math.floor(d / N) - Math.floor(c / N)); if (k) this.land.lids.kick(d, 9 / (1 + k * .5), k * .045); } }
  no(c) { this.land.lids.shake(c); }
  points() { return [...this.corners(-10.6, 10.6, -.6, .5, -10.2, 10.6), ...this.corners(-8, 8, 0, 3.2, BACK - 1, BACK)]; }
  pick(px, py) { const at = y => { const [x, z] = this.ground(px, py, y), i = Math.round(x / 2 + 4.5), j = Math.round(z / 2 + 4.5); return i < 0 || j < 0 || i > 9 || j > 9 ? -1 : j * N + i; }, s = this.state, hi = at(.8); return hi >= 0 && s && !s.open[hi] ? hi : at(.05); }
  px(c) { return this.screen(X(c), .5, Z(c)); }
}
