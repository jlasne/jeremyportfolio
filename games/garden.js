/* /games/#sudoku: nine small islands in a pond, one for each block of 9. A block that is full blooms. Each level has its season.
   It shows a state and plays what happens; boards.js holds the game */
import { box, ball, cyl, ring, disc, pill, bagged } from "/projects/city/kit.js";
import { Friend, clouds, calm, noise, pine, tree, stone, glowing } from "/games/world.js?v=4";
import { Board, Place, Tiles, Signs, Many, Bag, T } from "/games/grid.js?v=2";

const PI = Math.PI, X = c => (c % 9 - 4) * 2 + (Math.floor(c % 9 / 3) - 1) * .5, Z = c => (Math.floor(c / 9) - 4) * 2 + (Math.floor(c / 27) - 1) * .5, BACK = -12.1;
const LOOK = {
  Hard: { water: "#5fb0cc", wave: "#a5dbea", foam: "#f1fafa", cloud: "#ffffff", grass: "#9ccb86", rim: "#7fb06c", soil: "#b98657", rock: ["#9c6c48", "#8a5f42"], leaf: ["#f2a9b8", "#f8c9d0"], bloom: ["#f2788a", "#ffffff", "#f3cd8c"], lit: "#cfeab9" },
  Expert: { water: "#4a95a3", wave: "#94cdcc", foam: "#fbf4e4", cloud: "#fff0dc", grass: "#d9b25f", rim: "#bd9146", soil: "#a5693f", rock: ["#8b5334", "#77452c"], leaf: ["#d9622b", "#ee9346"], bloom: ["#c9562a", "#f3cd8c", "#ffffff"], lit: "#ffdf9b" },
  Master: { water: "#5f86bd", wave: "#a9c4e8", foam: "#f4f8ff", cloud: "#eaf0ff", grass: "#e6edf6", rim: "#c3d1e6", soil: "#8390b0", rock: ["#6b789c", "#5b678a"], leaf: ["#3f6f78", "#578c91"], bloom: ["#7ea6e0", "#ffffff", "#c9b4ef"], lit: "#cfe0fb" }
};
const TILE = "#f6f1e4", HOLE = "#dcd3bf", NEAR = "#fbe6bd", PICK = "#f5b04a", SAME = "#f0a574", INK = "#1f2c4a", MINE = "#c04a1c";

class Garden extends Place {
  constructor(s) {
    super(LOOK[s.level] || LOOK.Hard); const L = this.look, g = this.root, b = new Bag(), cold = s.level === "Master", fall = s.level === "Expert"; this.level = s.level;
    /* the pond, and the bank behind it */
    const pond = this.net(11, 13, (i, j) => !((i === 0 || i === 10) && (j === 0 || j === 12)), 0, -1.6), bank = this.net(9, 2, (i, j) => j || (i > 0 && i < 8), 0, BACK); this.sea(pond, -.55); this.ground(pond, b, [[-1.3, 1.2, 2, .14, L.rock[0]], [-2.1, .8, 1.76, .14, L.rock[1]]], -2.3, L.rock);
    for (let c = 0; c < bank.size; c++) if (bank.all(c)) for (const [y, h, q, k] of [[-.3, .5, 2.05, L.grass], [-.62, .5, 2.16, L.rim]]) { b.add(box(q, h, q, .1), k, bank.X(c), y, bank.Z(c)); if (bank.all(bank.near(c, 1, 0))) b.add(box(2, h, q, .2), k, bank.X(c) + 1, y, bank.Z(c)); if (bank.all(bank.near(c, 0, 1))) b.add(box(q, h, 2, .2), k, bank.X(c), y, bank.Z(c) + 1); }
    for (let i = 0; i < 9; i++) { const x = (i % 3 - 1) * 6.5, z = (Math.floor(i / 3) - 1) * 6.5; b.add(box(6.3, .5, 6.3, .26), L.grass, x, -.36, z); b.add(box(6.44, .5, 6.44, .24), L.rim, x, -.66, z); }
    /* a round gate, trees and lanterns on the bank */
    b.add(ring(1.5, .2), "#c9562a", 0, 1.15, BACK - .5, -.75); b.add(box(.4, .5, .5, .1), "#93391a", -1, .1, BACK); b.add(box(.4, .5, .5, .1), "#93391a", 1, .1, BACK);
    for (const [x, z, k] of [[-7.4, .2, 1.35], [-5.2, -.9, .95], [5.4, -.8, 1.05], [7.5, .2, 1.3]]) cold ? pine(b, x, BACK + z, k * 1.1, L.leaf) : tree(b, x, BACK + z, k, L.leaf);
    if (cold) for (const [x, z, k] of [[-7.4, .2, 1.35], [-5.2, -.9, .95], [5.4, -.8, 1.05], [7.5, .2, 1.3]]) b.add(cyl(.02, .34 * k, .5 * k, 9), "#ffffff", x, 3.1 * k, BACK + z); stone(b, -2.6, -.1, BACK + .7, .7, "#c9c6bb"); stone(b, 6.3, -.1, BACK + .9, .5, "#c9c6bb");
    for (const x of [-3.4, 3.3]) { b.add(cyl(.12, .2, .8, 8), "#8d93a3", x, .3, BACK - .5); b.add(cyl(.05, .6, .36, 4), "#8d93a3", x, 1.26, BACK - .5, 0, PI / 4); } const hot = new Bag(); for (const x of [-3.4, 3.3]) hot.add(box(.46, .42, .46, .1), "#ffd88a", x, .88, BACK - .5); g.add(hot.mesh(glowing, false));
    /* small bridges between the islands */
    for (const k of [-3.25, 3.25]) for (const q of [-6.5, 0, 6.5]) for (const t of [0, 1]) b.add(box(t ? .9 : 1.1, .1, t ? 1.1 : .9, .04), "#c48a5c", t ? q : k, -.06, t ? k : q); g.add(b.mesh());
    /* lilies and two fish */
    const lily = new Bag(); for (const [x, z] of [[-10.2, 3], [10.2, -4], [-10.1, -6.4], [10.2, 7.2], [3.25, 10.2], [-5, 10.3]]) { lily.add(cyl(.42, .42, .06, 14), cold ? "#8fb2c4" : "#7fae5b", x, -.5, z); lily.add(ball(.16, 1), L.bloom[0], x + .1, -.4, z); } g.add(lily.mesh());
    [0, 1].forEach(i => { const k = new Bag(), c = i ? "#f3f2ee" : "#e98f58"; k.add(box(.3, .16, .9, .08), c, 0, 0, 0); k.add(box(.36, .06, .3, .03), i ? "#e98f58" : "#f3cd8c", 0, .02, -.55); const m = k.mesh(); m.castShadow = false; g.add(m); this.moves.push(t => { const a = t * (i ? -.16 : .2) + i * 2, q = 10.15, u = ((a / PI * 2) % 4 + 4) % 4, e = u % 1, w = [[-1 + 2 * e, -1], [1, -1 + 2 * e], [1 - 2 * e, 1], [-1, 1 - 2 * e]][Math.floor(u)]; m.position.set(w[0] * q, -.52, w[1] * q); m.rotation.y = [PI / 2, 0, -PI / 2, PI][Math.floor(u)] + (i ? PI : 0) + Math.sin(t * 7) * .16; }); });
    /* the 81 stones, their digits, and 3 flowers for each that wait for the block to be full */
    this.tiles = new Tiles(box(1.84, .42, 1.84, .14), 81, c => [X(c), Z(c)]); this.signs = new Signs(81, this.tiles, .225); g.add(this.tiles.mesh, this.signs.mesh);
    this.petals = new Many(ball(.15, 1), new T.MeshLambertMaterial(), 243, false); this.grown = new Float32Array(81); this.full = new Uint8Array(81); g.add(this.petals.m); for (let i = 0; i < 243; i++) { this.petals.tint(i, L.bloom[i % 3]); this.petals.put(i, 0, -50, 0, .0001); }
    /* a leaf or a snowflake in the air */
    const air = new Many(box(.2, .05, .14, .02), new T.MeshLambertMaterial(), 36, false); for (let i = 0; i < 36; i++) air.tint(i, cold ? "#ffffff" : L.leaf[i % 2]); g.add(air.m); this.moves.push(t => { for (let i = 0; i < 36; i++) { const k = (t * .05 * (1 + noise(i)) + noise(i + 30)) % 1; air.put(i, (noise(i + 60) - .5) * 26 + Math.sin(t + i) * .8, 9 - k * 13, (noise(i + 90) - .5) * 28, 1, 1, t * 1.3 + i, i, t + i); } });
    /* the gardener, and two who watch */
    const hat = k => { k.add(cyl(.06, 1.25, .5, 16), "#e0b268", 0, 2.02, 0); k.add(cyl(1.27, 1.27, .08, 16), "#c9964c", 0, 1.78, 0); }, scarf = k => { k.add(box(1.72, .26, 1.27, .12), "#c9562a", 0, .6, 0); };
    [[1, .62, hat, [.0, -.05, BACK + .6]], [0, .58, cold ? scarf : null, [-5.4, -.05, BACK + 1]], [4, .5, cold || fall ? scarf : null, [3.9, -.05, BACK + .8]]].forEach(([i, z, w, at]) => { const f = new Friend(i, 1, w); f.size = z; f.g.scale.setScalar(z); f.g.position.set(...at); f.home = at; g.add(f.g); this.friends.push(f); }); clouds(this);
  }
  step(dt) { this.tiles.tick(dt); this.signs.tick(dt); for (let c = 0; c < 81; c++) { const to = this.full[c]; if (Math.abs(this.grown[c] - to) < .002) { if (this.grown[c] === to) continue; this.grown[c] = to; } else this.grown[c] += (to - this.grown[c]) * Math.min(1, dt * (2 + noise(c) * 3)); const k = this.grown[c], o = this.tiles.o[c]; for (let i = 0; i < 3; i++) { const a = noise(c * 3 + i), e = [[-.72, -.72], [.72, -.66], [a > .5 ? -.7 : .7, .74]][i]; this.petals.put(c * 3 + i, o.x + e[0], .26, o.z + e[1], Math.max(.0001, k * (.7 + a * .6))); } } }
}

export class World extends Board {
  load(s, intro) { const same = this.land && this.land.level === s.level; this.stand = -1; this.swap(new Garden(s), intro, same); this.sync(s, -1, true); if (intro && !calm) for (let c = 0; c < 81; c++) { const o = this.land.tiles.o[c]; o.s = 0; o.k = ""; this.land.tiles.to(c, o.ty, 1, "#" + o.tc.getHexString(), (same ? .05 : .55) + (c % 9 + Math.floor(c / 9)) * .035); o.ts = 0; } this.fit(); }
  /* sel: the chosen square */
  sync(s, sel = -1, now) {
    const L = this.land, v = sel >= 0 ? s.grid[sel] : 0, block = c => Math.floor(c / 27) * 3 + Math.floor(c % 9 / 3), full = Array.from({ length: 9 }, (_, b) => s.grid.every((d, c) => block(c) !== b || d)); this.s = s;
    for (let c = 0; c < 81; c++) { const d = s.grid[c], near = sel >= 0 && !s.over && (c % 9 === sel % 9 || Math.floor(c / 9) === Math.floor(sel / 9) || block(c) === block(sel)), f = full[block(c)]; L.full[c] = f ? 1 : 0; const col = c === sel && !s.over ? PICK : v && d === v ? SAME : near ? NEAR : f ? L.look.lit : d ? TILE : HOLE; L.tiles.to(c, (d ? .06 : -.02) + (c === sel && !s.over ? .12 : 0), 1, col, 0, now); L.signs.set(c, d, s.mine[c] ? MINE : INK, 1.72, now); }
    /* the gardener stands on the empty square that is chosen */
    const at = sel >= 0 && !s.grid[sel] && !s.over && s.on ? sel : -1, f = L.friends[0]; if (at !== this.stand) { this.stand = at; const to = at < 0 ? f.home : [X(at), .28, Z(at)]; this.leap(f, to, 380, at < 0 ? 3 : 1.8, () => { if (at >= 0) L.tiles.kick(at, -3); }); } for (const q of L.friends) q.glad = s.over ? 1 : 0;
  }
  /* a right digit: the stones of a row, a column or a block that is full go up one after the other */
  right(c, rows) { const L = this.land; L.tiles.glow(c, "#f3cd8c"); L.tiles.kick(c, 5); L.sparks.burst(X(c), .5, Z(c), { n: 10, c: ["#e98f58", "#f3cd8c", "#ffffff"], v: 6 }); for (const u of rows) for (const d of u) L.tiles.kick(d, 6.5, .1 + Math.hypot(d % 9 - c % 9, Math.floor(d / 9) - Math.floor(c / 9)) * .055); }
  /* a wrong one: it shows, then falls in the pond */
  wrong(c, v) { const L = this.land; L.tiles.glow(c, "#e2574f"); L.tiles.shake(c); if (calm) return; const q = new Signs(1, { o: [{ x: X(c), y: 0, z: Z(c), s: 1, jolt: 0 }] }, .3), o = q.t.o[0]; q.set(0, v, "#d8372e", 1.9, true); L.root.add(q.mesh); q.tick(1); const d = c % 2 ? 1 : -1; this.act(620, k => { o.x = X(c) + d * k * 3.4; o.y = Math.sin(Math.min(1, k * 1.15) * PI) * 3.2 - k * k * 2; o.s = 1 - k * .5; q.tick(1); }, 90, () => L.root.remove(q.mesh)); }
  points() { return [...this.corners(-9.9, 9.9, -.8, .3, -9.9, 9.9), ...this.corners(-8.4, 8.4, 0, 3, BACK - 1, BACK)]; }
  pick(px, py) { const [x, z] = this.ground(px, py, .25), f = v => { let b = -1, m = 1.12; for (let i = 0; i < 9; i++) { const d = Math.abs(X(i) - v); if (d < m) { m = d; b = i; } } return b; }, i = f(x), j = f(z); return i < 0 || j < 0 ? -1 : j * 9 + i; }
  px(c) { return this.screen(X(c), .25, Z(c)); }
}
