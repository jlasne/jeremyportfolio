/* The town of the city, made from a list. The town is the island in the middle, with its giant. Each project is an island around it,
   as wide as what stands on it, and joined by a bridge. Put something in the list, and the sea makes room for it */
import * as T from "./three.js";
import { box, cyl, ball, disc, ring, Bag, bagged, canvas, light, COL } from "./kit.js";
import { KINDS } from "./places.js";
import { Citizen } from "./people.js";

const PI = Math.PI, P = 10, LINE = 10.4, EDGE = 1.6, LAWN = 2.2, CELL = .5, SOIL = ["#a9c5b1", "#f0d9a8", "#eebfa2", "#b9c4dd", "#dcd6c6", "#c5d3a8"], HUB = 19;
/* landmarks side by side, the high ones behind */
function plan(rooms) { const n = Math.max(1, rooms.length), rows = n <= 3 ? 1 : n <= 8 ? 2 : Math.ceil(n / 4), back = Math.ceil(n / rows), list = [...rooms].sort((a, b) => (KINDS[b.kind] || KINDS.other).tall - (KINDS[a.kind] || KINDS.other).tall), lines = []; while (list.length) lines.push(list.splice(0, lines.length ? Math.ceil(list.length / Math.max(1, rows - lines.length)) : back)); if (!lines.length) lines.push([]); return { lines, w: Math.max(1, ...lines.map(l => l.length)) * P + 2 * EDGE, d: lines.length * LINE + 2 * EDGE + LAWN }; }

export class Town {
  constructor(data, seen, tall) {
    this.data = data; this.root = new T.Group(); this.spots = []; this.ticks = []; this.homes = []; this.people = []; this.glows = []; this.signs = []; this.flags = []; this.time = 0;
    const lands = this.lands = [{ hub: true, w: HUB, d: HUB, x: 0, z: 0 }], list = data.buildings.map((b, i) => ({ b, i, ...plan(b.rooms) })).sort((a, b) => b.w * b.d - a.w * a.d); list.push({ lot: true, w: 9, d: 9 });
    this.tall = tall; for (const l of list) this.land(l);
    const xs = lands.flatMap(l => [l.x - l.w / 2, l.x + l.w / 2]), zs = lands.flatMap(l => [l.z - l.d / 2, l.z + l.d / 2]); this.ends = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]; this.mid = { x: (this.ends[0] + this.ends[1]) / 2, z: (this.ends[2] + this.ends[3]) / 2 };
    this.W = 2 * Math.max(-this.ends[0], this.ends[1]) + 4; this.D = 2 * Math.max(-this.ends[2], this.ends[3]) + 4; this.nx = Math.ceil(this.W / CELL); this.nz = Math.ceil(this.D / CELL); this.shut = new Uint8Array(this.nx * this.nz).fill(1); this.cost = new Uint8Array(this.nx * this.nz).fill(4); this.solid = [];
    this.pools = new Bag(); this.glow = new Bag();
    for (const l of lands) this.block(l.x - l.w / 2 + 1, l.z - l.d / 2 + 1, l.x + l.w / 2 - 1, l.z + l.d / 2 - 1, 0, true);
    /* where each bridge touches the grass: nothing grows there */
    this.doors = lands.filter(l => l.to).flatMap(({ to: { up, x, z, len } }) => [-1, 1].map(s => [x + (up ? 0 : s * (len / 2 + .8)), z + (up ? s * (len / 2 + .8) : 0)])); this.clearOf = (x, z, r) => this.doors.every(p => Math.hypot(p[0] - x, p[1] - z) > r);
    const g = this.ground = new Bag(); for (const l of lands) if (l.to) this.bridge(l);
    this.hub(lands[0]); for (const l of lands) { if (l.lot) this.lot(l); else if (l.b) this.build(l, seen && !seen.has(l.b.name)); }
    this.root.add(g.mesh()); this.root.add(this.glow.mesh(light, false));
    this.poolMat = new T.MeshBasicMaterial({ color: "#ffd38f", transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending }); this.root.add(this.pools.mesh(this.poolMat, false));
    /* whoever stands on the ground stands clear of the walls */
    for (const s of this.spots) if (!s.move) [s.x, s.z] = this.spot(s.x, s.z);
    this.sky(); for (const p of data.people) { const work = (p.work || []).filter(w => w === "*" || data.buildings.some(b => b.name === w)), c = new Citizen({ ...p, work: work.length ? work : ["*"] }, this); this.people.push(c); this.root.add(c.g); }
    /* who works in one place chooses first */
    for (const c of [...this.people].sort((a, b) => a.d.work.includes("*") - b.d.work.includes("*"))) c.next(true);
    /* two of them talk from the start */
    this.people.some(p => p.meet(true));
  }
  /* the closest free place of the sea from which a straight bridge reaches an island that is there. The town grows with the screen: wide on a computer, long on a phone */
  land(l) {
    const near = 6, far = 10.5, hit = (x0, z0, x1, z1, not) => this.lands.some(o => o !== not && x0 < o.x + o.w / 2 + near && x1 > o.x - o.w / 2 - near && z0 < o.z + o.d / 2 + near && z1 > o.z - o.d / 2 - near); let best = null; const yaw = this.tall ? .5 : .62, sin = Math.sin(yaw), cos = Math.cos(yaw);
    const reach = Math.max(...this.lands.map(o => Math.max(Math.abs(o.x) + o.w / 2, Math.abs(o.z) + o.d / 2))) + Math.max(l.w, l.d) / 2 + far;
    for (let x = -Math.ceil(reach); x <= reach; x++) for (let z = -Math.ceil(reach); z <= reach; z++) {
      let cost0 = 0; for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const a = x + i * l.w / 2, b = z + j * l.d / 2, u = a * cos - b * sin, v = a * sin + b * cos; cost0 = Math.max(cost0, this.tall ? Math.hypot(u, v * .5) : Math.hypot(u * .6, v)); } if (l.lot && x * sin + z * cos < 0) cost0 += 14; if (best && cost0 >= best.cost) continue; if (hit(x - l.w / 2, z - l.d / 2, x + l.w / 2, z + l.d / 2)) continue;
      for (const o of this.lands) { if (o.lot) continue; const ox = Math.min(x + l.w / 2, o.x + o.w / 2) - Math.max(x - l.w / 2, o.x - o.w / 2), oz = Math.min(z + l.d / 2, o.z + o.d / 2) - Math.max(z - l.d / 2, o.z - o.d / 2), gx = Math.abs(x - o.x) - (l.w + o.w) / 2, gz = Math.abs(z - o.z) - (l.d + o.d) / 2; let to = null;
        if (ox > 6 && gz > 0 && gz < far) { const c = (Math.min(x + l.w / 2, o.x + o.w / 2) + Math.max(x - l.w / 2, o.x - o.w / 2)) / 2, a = z > o.z ? o.z + o.d / 2 : z + l.d / 2; to = { up: true, x: c, z: a + gz / 2, len: gz }; } else if (oz > 6 && gx > 0 && gx < far) { const c = (Math.min(z + l.d / 2, o.z + o.d / 2) + Math.max(z - l.d / 2, o.z - o.d / 2)) / 2, a = x > o.x ? o.x + o.w / 2 : x + l.w / 2; to = { up: false, x: a + gx / 2, z: c, len: gx }; }
        if (!to) continue; const cost = cost0 + (o.hub ? 0 : 7); if (!best || cost < best.cost) best = { cost, x, z, to }; }
    }
    this.lands.push(Object.assign(l, best || { x: reach + 9, z: 0 }));
  }
  /* earth in layers, thinner and thinner under the grass */
  slab(b, w, d, x, z, soil, rim) { b.add(box(w, 1, d, .45), soil, x, -.5, z); b.add(box(w - .3, 1.1, d - .3, .5), rim, x, -1.35, z); b.add(box(w - 2, 1.4, d - 2, .6), COL.orange, x, -2.3, z); b.add(box(Math.max(2, w - 5), 1.7, Math.max(2, d - 5), .7), "#c9713f", x, -3.5, z); b.add(box(Math.max(1.2, w * .4), 1.8, Math.max(1.2, d * .4), .6), "#b9643a", x, -4.9, z); }
  bridge(l) { const { up, x, z, len } = l.to, g = this.ground, L = len + 1.6, n = Math.round(L / .52); for (let i = 0; i < n; i++) { const q = -L / 2 + (i + .5) * L / n, y = .02 + Math.cos(q / L * PI) * .1; g.add(up ? box(3.3, .16, .44, .05) : box(.44, .16, 3.3, .05), i % 2 ? COL.cream : COL.white, x + (up ? 0 : q), y, z + (up ? q : 0)); } for (const s of [-1.6, 1.6]) { g.add(up ? box(.12, .12, L, .04) : box(L, .12, .12, .04), COL.orange, x + (up ? s : 0), .8, z + (up ? 0 : s)); for (const q of [-.5, 0, .5]) g.add(box(.16, .85, .16, .05), COL.navy, x + (up ? s : q * L * .94), .42, z + (up ? q * L * .94 : s)); }
    for (const f of ["block", "pave"]) this[f](x - (up ? .55 : L / 2 + 1), z - (up ? L / 2 + 1 : .55), x + (up ? .55 : L / 2 + 1), z + (up ? L / 2 + 1 : .55), 0, true); for (const s of [-1, 1]) this.lamp(x + (up ? 1.6 : s * (len / 2 - .3)), z + (up ? s * (len / 2 - .3) : 1.6)); }
  tree(b, x, z, s, gx = 0, gz = 0) { if (!this.clearOf(gx + x, gz + z, 3.7)) return; b.add(cyl(.13 * s, .18 * s, .9 * s, 10), "#8a5a34", x, .45 * s, z); b.add(box(1.5 * s, 1.4 * s, 1.5 * s, .42 * s), COL.leaf, x, 1.5 * s, z, 0, x); b.add(box(1 * s, .9 * s, 1 * s, .3 * s), COL.moss, x + .1 * s, 2.45 * s, z, 0, x + .6); this.block(gx + x - .55 * s, gz + z - .55 * s, gx + x + .55 * s, gz + z + .55 * s); }
  lamp(x, z) { const g = this.ground; g.add(cyl(.06, .08, 2.2, 10), COL.navy, x, 1.1, z); this.glow.add(ball(.27), "#ffe2ae", x, 2.35, z); this.pools.add(disc(1), "#fff", x, .1, z, -PI / 2); this.pools.add(disc(1.9), "#fff", x, .09, z, -PI / 2); }
  picture(src, size, to, x, y, z, ry = 0) { const im = new Image(), m = new T.Mesh(new T.PlaneGeometry(size, size), new T.MeshBasicMaterial({ transparent: true, visible: false })); im.onload = () => { const e = document.createElement("canvas"); e.width = e.height = 256; const c = e.getContext("2d"); c.beginPath(); c.roundRect(0, 0, 256, 256, 58); c.clip(); c.drawImage(im, 0, 0, 256, 256); const t = new T.CanvasTexture(e); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; m.material.map = t; m.material.visible = true; m.material.needsUpdate = true; }; im.src = src; m.position.set(x, y, z); m.rotation.y = ry; to.add(m); return m; }

  /* the middle: a giant with the glasses of the home page and the mark of the town. It turns to you, and looks at what you look at */
  hub(l) {
    const g = this.ground, img = this.data.town.img; this.slab(g, l.w, l.d, 0, 0, COL.sage, COL.moss); g.add(cyl(5, 5, .1, 48), COL.cream, 0, .02, 0); g.add(cyl(4.1, 4.1, .12, 48), COL.white, 0, .04, 0); this.block(-3.3, -2.6, 3.3, 2.8); this.pave(-9.5, -9.5, 9.5, 9.5); for (const [x, z] of this.doors) if (Math.max(Math.abs(x), Math.abs(z)) < l.w / 2) { const a = Math.atan2(x, z), r = Math.hypot(x, z) + .4; g.add(box(1.7, .1, r, .04), "#fffaf0", Math.sin(a) * r / 2, .01, Math.cos(a) * r / 2, 0, a); }
    const G = this.giant = new T.Group(), up = this.torso = new T.Group(); this.root.add(G); G.add(up); const skin = COL.navy; G.add(bagged([-1, 1].map(s => [cyl(.72, .78, 1.7, 24), skin, s * 1.6, .85, 0]))); up.position.y = 1.2;
    up.add(bagged([[box(6.6, 6.6, 5, 1.8), skin, 0, 3.4, 0], [box(.5, .28, .3, .1), COL.orange, 0, 4.75, 2.6], ...[-1, 1].flatMap(s => [[ring(1.24, .27), COL.orange, s * 1.52, 4.35, 2.62], [disc(1.24), COL.cream, s * 1.52, 4.35, 2.56], [box(.28, .34, 3, .1), COL.orange, s * 3.36, 4.6, 1.1], [box(.75, .34, .3, .1), COL.orange, s * 3, 4.6, 2.5]])]));
    this.look = [-1, 1].map(s => { const m = bagged([[cyl(.46, .46, .08, 28), COL.ink, 0, 0, 0, PI / 2], [disc(.13), COL.white, .15, .17, .05]]); m.position.set(s * 1.52, 4.35, 2.62); m.castShadow = false; up.add(m); return m; });
    this.lids = [-1, 1].map(s => { const m = bagged([[cyl(1.22, 1.22, .06, 28), skin, 0, 0, 0, PI / 2]]); m.position.set(s * 1.52, 4.35, 2.68); m.castShadow = false; m.visible = false; up.add(m); return m; });
    if (img) { up.add(bagged([[box(2.1, 2.1, .2, .4), COL.white, 0, 1.75, 2.5]])); this.picture(img, 1.8, up, 0, 1.75, 2.63); }
    this.wave = [-1, 1].map(s => { const p = new T.Group(); p.position.set(s * 3.3, 3.1, .2); p.add(bagged([[box(.95, 2.7, .95, .46), skin, 0, -1.05, 0]])); up.add(p); return p; });
    const e = 7.4; for (const [x, z] of [[-e, -e], [e, -e], [-e, e]]) this.tree(g, x, z, 1.05);
    [[e - .4, e - .5], [-e + .5, -.6], [e - .4, 0], [0, e - .4], [-e + .5, 2.6], [-.4, -e + .5]].filter(p => this.clearOf(p[0], p[1], 3.4)).slice(0, 2).forEach(([x, z], i) => { const col = i ? COL.cream : COL.orange; g.add(cyl(.62, .62, .1), COL.white, x, .85, z); g.add(cyl(.07, .07, 2.6), COL.navy, x, 1.3, z); g.add(cyl(.05, 1.35, .55, 8), col, x, 2.75, z); this.block(x - .4, z - .4, x + .4, z + .4); const o = Math.atan2(-x, -z); [-.95, .95].forEach((q, i) => this.spots.push({ x: x + Math.sin(o + q) * 1.75, z: z + Math.cos(o + q) * 1.75, face: o + q + PI, act: i ? "chat" : "coffee", words: i ? "On a break" : "Having a coffee" })); });
    const p = new T.PointLight("#ffcf8a", 0, 22, 1.1); p.position.set(0, 5, 7); this.root.add(p); this.glows.push(p); G.traverse(o => o.userData.hub = true);
  }

  /* the flag of a project: its mark on a cloth that moves in the wind */
  flag(b, accent) {
    const s = new T.Group(), W = 4.2, H = 3, geo = new T.PlaneGeometry(W, H, 18, 1), n = geo.attributes.position.count, c = canvas(420, 300), x = c.g; s.add(bagged([[cyl(.11, .15, 7.2, 12), COL.navy, 0, 3.6, 0], [ball(.27), COL.orange, 0, 7.3, 0], [cyl(.45, .5, .2, 20), COL.white, 0, .1, 0]]));
    geo.translate(W / 2 + .1, 5.6, 0); geo.setAttribute("color", new T.Float32BufferAttribute(new Float32Array(n * 3).fill(1), 3)); const m = new T.Mesh(geo, new T.MeshBasicMaterial({ map: c.tex, vertexColors: true, side: T.DoubleSide, alphaTest: .5 })); m.castShadow = true; s.add(m);
    const cloth = col => { x.clearRect(0, 0, 420, 300); x.beginPath(); x.roundRect(0, 0, 420, 300, 26); x.clip(); x.fillStyle = col; x.fillRect(0, 0, 420, 300); c.tex.needsUpdate = true; }; cloth(accent);
    if (b.img) { const im = new Image(); im.onload = () => { /* the cloth takes the colour of the edge of the logo */ const t = canvas(8, 8).g; t.drawImage(im, 0, 0, 8, 8); const p = t.getImageData(0, 0, 8, 8).data, q = [0, 0, 0]; let k = 0; for (let i = 0; i < 64; i++) if (i % 8 % 7 === 0 && p[i * 4 + 3] > 200) { for (let v = 0; v < 3; v++) q[v] += p[i * 4 + v]; k++; } cloth(k > 5 ? `rgb(${q.map(v => Math.round(v / k))})` : "#f3f2ee"); x.drawImage(im, 60, 0, 300, 300); }; im.src = b.img; }
    else { x.fillStyle = "#f3f2ee"; x.textAlign = "center"; x.textBaseline = "middle"; let f = 130; do x.font = `${f -= 4}px 'Caveat Brush', sans-serif`; while (x.measureText(b.name).width > 370 && f > 24); x.fillText(b.name, 210, 156); }
    this.flags.push({ m, s, at: Math.random() * 9 }); return s;
  }
  /* a place that the cloth of a flag hides from the camera */
  behind(x, z) { const s = Math.sin(this.yaw || 0), c = Math.cos(this.yaw || 0), k = Math.max(1, Math.min(1.5, 15 * (this.far || .06))); return this.homes.some(h => { const dx = x - h.at[0], dz = z - h.at[2], u = dx * c - dz * s, up = -(dx * s + dz * c) * .68; return u > -1.6 && u < 4.4 * k + 1.6 && up > 4.1 * k * .7 - 3.4 && up < 7.1 * k * .77 + .3; }); }
  /* somebody opens an island: there is always work to see there, and a talk */
  visit(h) {
    const on = this.people.filter(p => p.spot && p.spot.home === h), here = on.filter(p => !p.path), far = p => Math.hypot(p.g.position.x - h.x, p.g.position.z - h.z), free = this.people.filter(p => !p.leap && p.may(h) && (!p.mate || (p.lead && !p.path && p.spot.home !== h))).sort((a, b) => !!a.mate - !!b.mate || far(a) - far(b)); if (on.some(p => p.mate) || this.time - (h.met ?? -99) < 6) return;
    /* the closest one comes, even out of a talk somewhere else, and walks fast */
    const come = a => { if (a.mate) { const m = a.mate; a.mate = m.mate = null; m.there(m.left); m.face = m.spot.face; } a.hurry = true; return a; };
    const p = here.find(p => !p.mate && p.g.position.y < 1.9), guest = free.find(a => a !== p && (on.length < 2 || on.includes(a))); if (p && guest) return void come(guest).meet(true, p); if (on.length < 2) { const a = free.find(a => !on.includes(a)); if (a) come(a).next(false, h); }
  }

  build(l, fresh) {
    const b = l.b, { x: cx, z: cz, w, d } = l, accent = b.color || COL.navy, g = new T.Group(), bag = new Bag(), glow = new Bag(), home = { name: b.name, b, x: cx, z: cz, w, d, rooms: [], g, born: fresh ? 0 : 1 }; g.position.set(cx, 0, cz); this.root.add(g); this.homes.push(home); this.slab(bag, w, d, 0, 0, SOIL[l.i % SOIL.length], accent);
    /* the streets: one along each line of buildings, one between two buildings. People walk there */
    const row = j => -d / 2 + EDGE + LINE / 2 + j * LINE, wide = w - 2 * EDGE, street = (x, z, a, b) => { bag.add(box(a + 1.7, .14, b + 1.7, .06), "#fffaf0", x, .02, z); this.pave(cx + x - a / 2 - .5, cz + z - b / 2 - .5, cx + x + a / 2 + .5, cz + z + b / 2 + .5); };
    for (let j = 0; j <= l.lines.length; j++) street(0, row(j) - LINE / 2, wide, 0); l.lines.forEach((line, j) => { for (let i = 0; i <= line.length; i++) if (line.length) street((i - line.length / 2) * P, row(j), 0, LINE); }); const lot = "#" + new T.Color(SOIL[l.i % SOIL.length]).lerp(new T.Color("#ffffff"), .42).getHexString();
    l.lines.forEach((line, j) => line.forEach((r, i) => {
      const kind = KINDS[r.kind] || KINDS.other, x = (i - (line.length - 1) / 2) * P, z = row(j), room = { name: r.name || kind.label, x: cx + x, z: cz + z, high: kind.tall, kind: r.kind, home }, here = []; home.rooms.push(room); bag.add(box(7.6, .1, 7.4, .03), lot, x, 0, z); const y = .05;
      kind.set({
        add: (s, col, px = 0, py = 0, pz = 0, ...a) => bag.add(s, col, x + px, y + py, z + pz, ...a), glow: (s, col, px, py, pz, ...a) => glow.add(s, col, x + px, y + py, z + pz, ...a),
        live: (parts, px = 0, py = 0, pz = 0, shine) => { const m = bagged(parts, shine ? light : undefined), o = new T.Group(); if (shine) m.castShadow = false; o.position.set(x, y, z); m.position.set(px, py, pz); o.add(m); g.add(o); m.userData.room = room; return m; },
        screen: (s, sw, sh, px, py, pz, rx = 0) => { const m = new T.Mesh(new T.PlaneGeometry(sw, sh), new T.MeshBasicMaterial({ map: s.tex })); m.position.set(x + px, y + py, z + pz); m.rotation.x = rx; g.add(m); m.userData.room = room; },
        block: (a, q, e, f) => this.block(cx + x + a, cz + z + q, cx + x + e, cz + z + f),
        spot: (px, pz, face, act, words, more) => { const s = { x: cx + x + px, z: cz + z + pz, face, act, words: words.replace(/\bit$/, m => r.kind in KINDS && r.kind !== "other" ? m : room.name), home, room, carry: kind.carry, ...more }; if (more && more.move) s.move = t => { const q = more.move.call(s, t); return [cx + x + q[0], y + q[1], cz + z + q[2], q[3]]; }; here.push(s); this.spots.push(s); },
        tick: f => this.ticks.push((t, dt) => f(t, dt, here.filter(s => s.who && !s.who.path).length)),
        /* what flies: from this house, over the giant, to another island */
        fly: parts => { const m = bagged(parts); m.visible = false; this.root.add(m); return m; },
        away: () => { const o = this.homes.filter(h => h !== home), h = o[Math.floor(Math.random() * o.length)] || { x: 0, z: 0, w: 9, d: 9 }; return { x: h.x + (Math.random() - .5) * h.w * .6, z: h.z + (Math.random() - .5) * h.d * .6 }; },
        glide: (m, to, k) => { const a = [cx + x, 3.6, cz + z - 1.6], c = [to.x, 1, to.z], q = [(a[0] + c[0]) / 2 * .6, 17, (a[2] + c[2]) / 2 * .6], at = u => a.map((v, i) => (1 - u) ** 2 * v + 2 * u * (1 - u) * q[i] + u * u * c[i]); m.position.set(...at(k)); m.up.set(0, 1, 0); m.lookAt(...at(k + .01)); m.rotateX(PI / 2); m.rotateY(Math.sin(k * 14) * .35); m.scale.setScalar(Math.max(.01, Math.min(1, k * 9, (1 - k) * 9)) * 1.15); },
      });
    }));
    /* what is left of the island is a garden */
    l.lines.forEach((line, j) => { const free = (w - 2 * EDGE - line.length * P) / 2; if (free > 2) for (const s of [-1, 1]) { this.tree(bag, s * (w / 2 - free / 2 - .7), -d / 2 + 4.4 + j * LINE, 1.3, cx, cz); } });
    this.tree(bag, w / 2 - 1.4, d / 2 - 1.4, .95, cx, cz); if (w > 24) this.tree(bag, -w / 2 + 7.5, d / 2 - 1.3, .8, cx, cz);
    const sg = this.flag(b, accent); sg.position.set(-w / 2 + 1.3, 0, d / 2 - 1.2); home.at = [cx - w / 2 + 1.3, -.1, cz + d / 2 - 1.2]; this.spots.push({ x: cx + w / 2 - 4.6, z: cz + d / 2 - 1.8, face: 0, act: "coffee", words: "Having a coffee", home }); g.add(sg); this.signs.push(sg); this.block(cx + sg.position.x - .1, cz + sg.position.z - .1, cx + sg.position.x + .1, cz + sg.position.z + .1);
    g.add(bag.mesh()); g.add(glow.mesh(light, false)); const p = new T.PointLight("#ffcf8a", 0, 12 + w * .6, 1.1); p.position.set(0, 6, d / 2 - 1); g.add(p); this.glows.push(p); g.traverse(o => { o.userData.home = home; });
  }

  /* the next island: bare ground, a crane, a plus */
  lot(l) {
    const { x: cx, z: cz } = l, g = this.ground; this.slab(g, l.w, l.d, cx, cz, "#e3cda2", COL.cream); this.block(cx - 4.5, cz - 4.5, cx + 4.5, cz + 4.5); for (const [x, z, r] of [[2.9, -2.6, .3], [-2.7, 2.9, 1], [3.1, 2.6, .1]]) g.add(box(.9, .5, .5, .1), COL.orange, cx + x, .25, cz + z, 0, r);
    g.add(box(1.3, .4, 1.3, .1), COL.navy, cx - 2.6, .2, cz - 2.6); for (let i = 0; i < 11; i++) g.add(box(.46, .56, .46, .06), i % 2 ? COL.white : COL.orange, cx - 2.6, .6 + i * .56, cz - 2.6);
    const arm = this.arm = new T.Group(); arm.position.set(cx - 2.6, 6.7, cz - 2.6); arm.add(bagged([[box(6.4, .32, .32, .08), COL.orange, 2, 0, 0], [box(.9, .8, .7, .1), COL.navy, -1.1, -.1, 0], [box(.7, .7, .7, .15), COL.cream, 0, -.35, .1]])); const load = this.load = new T.Group(); load.add(bagged([[cyl(.03, .03, 2.8, 6), COL.ink, 0, -1.4, 0], [box(1.2, .9, .9, .1), COL.sage, 0, -3.1, 0], [box(1.22, .22, .92, .08), COL.white, 0, -2.75, 0]])); arm.add(load); this.root.add(arm);
    const plus = this.plus = new T.Group(); plus.position.set(cx + .4, 1.9, cz + .7); plus.add(bagged([[box(2.4, .75, .75, .24), COL.orange], [box(.75, 2.4, .75, .24), COL.orange]])); this.root.add(plus); const hit = new T.Mesh(new T.PlaneGeometry(l.w, l.d), new T.MeshBasicMaterial({ visible: false })); hit.rotation.x = -PI / 2; hit.position.set(cx, .3, cz); this.root.add(hit); for (const o of [hit, plus, arm]) o.traverse(q => q.userData.lot = true);
  }
  /* clouds drift under the islands */
  sky() { const N = 15, h = i => Math.abs(Math.sin(i * 127.1 + 3.7) * 43758.5453) % 1; this.clouds = Array.from({ length: N }, (_, i) => { const s = 1.1 + h(i) * 1.5, m = bagged([[box(6 * s, 1.5 * s, 3 * s, .72 * s), "#ffffff"], [box(3 * s, 1.8 * s, 2.5 * s, .85 * s), "#ffffff", -.6 * s, .9 * s, 0], [box(2.1 * s, 1.2 * s, 2.1 * s, .58 * s), "#ffffff", 1.5 * s, .6 * s, .2 * s], [box(2.4 * s, .9 * s, 1.9 * s, .44 * s), "#ffffff", -2.6 * s, -.1 * s, .5 * s]]); m.castShadow = m.receiveShadow = false; m.userData = { at: h(i + 40), v: .7 + h(i + 80) * .6, z: this.ends[2] + 14 + (this.ends[3] - this.ends[2] + 4) * ((i + .5) / N), y: -8 - h(i + 60) * 6 }; this.root.add(m); return m; }); }

  /* ---- the ground under the feet: half a step a square ---- */
  block(x0, z0, x1, z1, grow = 1.05, open) { if (!open) this.solid.push([x0, z0, x1, z1]); const i0 = Math.floor((x0 - grow + this.W / 2) / CELL), i1 = Math.ceil((x1 + grow + this.W / 2) / CELL), j0 = Math.floor((z0 - grow + this.D / 2) / CELL), j1 = Math.ceil((z1 + grow + this.D / 2) / CELL);
    for (let j = Math.max(0, j0); j < Math.min(this.nz, j1); j++) for (let i = Math.max(0, i0); i < Math.min(this.nx, i1); i++) { const x = (i + .5) * CELL - this.W / 2, z = (j + .5) * CELL - this.D / 2; if (x > x0 - grow && x < x1 + grow && z > z0 - grow && z < z1 + grow) { this.shut[j * this.nx + i] = open ? 0 : 1; } } }
  cell(x, z) { return [Math.max(0, Math.min(this.nx - 1, Math.floor((x + this.W / 2) / CELL))), Math.max(0, Math.min(this.nz - 1, Math.floor((z + this.D / 2) / CELL)))]; }
  open(i, j) { return i >= 0 && j >= 0 && i < this.nx && j < this.nz && !this.shut[j * this.nx + i]; }
  near(x, z) { const [a, b] = this.cell(x, z); for (let r = 0; r < 12; r++) { let best = null, d = 1e9; for (let i = a - r; i <= a + r; i++) for (let j = b - r; j <= b + r; j++) if (this.open(i, j)) { const e = Math.hypot((i + .5) * CELL - this.W / 2 - x, (j + .5) * CELL - this.D / 2 - z); if (e < d) { d = e; best = [i, j]; } } if (best) return best; } return [a, b]; }
  clear(a, b) { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 3); for (let k = 0; k <= n; k++) { const i = Math.round(a[0] + (b[0] - a[0]) * k / n), j = Math.round(a[1] + (b[1] - a[1]) * k / n); if (!this.open(i, j)) return false; } return true; }
  /* the shortest way (A*), then the corners that are of no use go */
  pave(x0, z0, x1, z1) { for (let j = Math.max(0, Math.floor((z0 + this.D / 2) / CELL)); j < Math.min(this.nz, (z1 + this.D / 2) / CELL); j++) for (let i = Math.max(0, Math.floor((x0 + this.W / 2) / CELL)); i < Math.min(this.nx, (x1 + this.W / 2) / CELL); i++) this.cost[j * this.nx + i] = 1; }
  /* the middle of the free cell closest to a point */
  spot(x, z) { const [i, j] = this.near(x, z); return [(i + .5) * CELL - this.W / 2, (j + .5) * CELL - this.D / 2]; }
  /* a walk is made straight on the streets, or off them, and never from one to the other: no short cut over a lawn */
  even(pts, k, m) { const paid = (i, j) => this.cost[j * this.nx + i], a = paid(...pts[k]); for (let q = k; q <= m; q++) if (paid(...pts[q]) !== a) return false; if (a > 1) return true; const [x0, y0] = pts[k], [x1, y1] = pts[m], n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2; for (let q = 0; q <= n; q++) if (paid(Math.round(x0 + (x1 - x0) * q / n), Math.round(y0 + (y1 - y0) * q / n)) !== 1) return false; return true; }
  way(x0, z0, x1, z1, home) {
    const s = this.near(x0, z0), e = this.near(x1, z1), nx = this.nx, N = nx * this.nz, G = new Float64Array(N).fill(1e9), from = new Int32Array(N).fill(-1), id = (i, j) => j * nx + i, far = (i, j) => { const a = Math.abs(i - e[0]), b = Math.abs(j - e[1]); return Math.max(a, b) + .414 * Math.min(a, b); }, heap = [], put = (f, n) => { let k = heap.push([f, n]) - 1; while (k) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } }, take = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let k = 0; for (;;) { let m = k; for (const c of [2 * k + 1, 2 * k + 2]) if (c < heap.length && heap[c][0] < heap[m][0]) m = c; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return t; };
    const [ia, ja] = home ? this.cell(home.x - home.w / 2, home.z - home.d / 2) : [0, 0], [ib, jb] = home ? this.cell(home.x + home.w / 2, home.z + home.d / 2) : [nx, this.nz]; const goal = id(...e); G[id(...s)] = 0; put(0, id(...s)); let ok = false;
    while (heap.length) { const n = take()[1]; if (n === goal) { ok = true; break; } const i = n % nx, j = (n / nx) | 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { if ((!a && !b) || i + a < ia || i + a > ib || j + b < ja || j + b > jb || !this.open(i + a, j + b) || (a && b && (!this.open(i + a, j) || !this.open(i, j + b)))) continue; const m = id(i + a, j + b), g = G[n] + (a && b ? 1.414 : 1) * this.cost[m]; if (g < G[m] - 1e-4) { G[m] = g; from[m] = n; put(g + far(i + a, j + b), m); } } }
    const pts = []; if (ok) for (let n = goal; n >= 0; n = from[n]) pts.push([n % nx, (n / nx) | 0]); pts.reverse(); if (!ok && home) return this.way(x0, z0, x1, z1); this.lost = this.lost || !ok; const out = []; let k = 0; while (k < pts.length - 1) { let m = pts.length - 1; while (m > k + 1 && !(this.clear(pts[k], pts[m]) && this.even(pts, k, m))) m--; out.push(pts[m]); k = m; }
    return [...out.map(([i, j]) => [(i + .5) * CELL - this.W / 2, (j + .5) * CELL - this.D / 2]).slice(0, -1), [x1, z1]];
  }

  /* yaw: where the camera is. eye: what the giant looks at. dark: 0 the day, 1 the night */
  step(dt, yaw, eye, dark) {
    this.yaw = yaw; const t = this.time += dt; for (const f of this.ticks) f(t, dt); for (const p of this.people) p.step(dt);
    /* two people never stand in each other: the one who walks steps aside */
    for (const a of this.people) if (a.path && !a.leap) for (const b of this.people) if (a !== b) { const dx = a.g.position.x - b.g.position.x, dz = a.g.position.z - b.g.position.z, d = Math.hypot(dx, dz); const wide = 1.5 * a.g.scale.x; if (d < wide && d > .01) { const k = Math.min(2.2, (wide - d) * 3) * dt, nx = a.g.position.x - dz / d * k, nz = a.g.position.z + dx / d * k; if (this.open(...this.cell(nx, nz))) { a.g.position.x = nx; a.g.position.z = nz; } } }
    for (const h of this.homes) if (h.born < 1) { h.born = Math.min(1, h.born + dt * .9); const k = h.born, e = 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2); h.g.scale.setScalar(Math.max(.01, k < 1 ? e : 1)); h.g.position.y = (1 - Math.min(1, e)) * -9; }
    const wide = Math.max(1, Math.min(1.5, 15 * (this.far || .06))); for (const s of this.signs) { s.rotation.y = yaw; s.scale.setScalar(wide); }
    for (const f of this.flags) { const p = f.m.geometry.attributes.position, c = f.m.geometry.attributes.color; for (let i = 0; i < p.count; i++) { const x = p.getX(i) - .1, k = x / 4.2, a = x * 1.7 - t * 4.2 + f.at; p.setZ(i, Math.sin(a) * .42 * k); const l = (.93 + Math.cos(a) * .16 * k) * (1 - dark * .22); c.setXYZ(i, l, l, l); } p.needsUpdate = c.needsUpdate = true; }
    const G = this.giant, asleep = dark > .5; let turn = yaw * .85 - G.rotation.y; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); G.rotation.y += turn * Math.min(1, dt * 2); const e = Math.sin(t * (asleep ? .9 : 1.6)), u = this.torso; u.scale.set(1 - e * .008, 1 + e * .014, 1 - e * .008); u.rotation.z = Math.sin(t * .8) * .018;
    const blink = !asleep && t % 4.6 < .14, a = Math.atan2(eye.x, eye.z) - G.rotation.y, far = Math.min(1, Math.hypot(eye.x, eye.z) / 14), ex = Math.sin(a) * .58 * far, ey = -(.12 + .42 * far * Math.max(-.3, Math.cos(a))); this.look.forEach((m, i) => { const k = Math.min(1, dt * 5); m.position.x += ((i * 2 - 1) * 1.52 + ex - m.position.x) * k; m.position.y += (4.35 + ey - m.position.y) * k; }); for (const m of this.lids) { m.visible = asleep || blink; m.scale.set(1, 1, 1); m.position.y = 4.35; }
    if (!this.shutEyes) { this.shutEyes = bagged([-1, 1].map(s => [ring(.62, .1, 2.3), COL.orange, s * 1.52, 4.6, 2.76, 0, 0, PI + .42]), light); this.torso.add(this.shutEyes); } this.shutEyes.visible = asleep || blink;
    const hi = !asleep && t % 11 < 3.2 ? Math.sin(Math.min(1, t % 11 / .5, (3.2 - t % 11) / .5) * PI / 2) : 0; this.wave[1].rotation.z = .16 + hi * (2.45 + Math.sin(t * 8) * .3) + Math.sin(t * 1.6) * .03; this.wave[0].rotation.z = -.16 - Math.sin(t * 1.6) * .03;
    if (this.arm) { this.arm.rotation.y = -PI / 4 + Math.sin(t * .4) * .7; this.load.position.x = 3.4 + Math.sin(t * .63) * 1.1; this.load.rotation.z = Math.cos(t * .4) * .1; this.plus.rotation.y = t * .9; this.plus.position.y = 2 + Math.sin(t * 2) * .16; }
    const span = this.ends[1] - this.ends[0] + 44; for (const c of this.clouds) { const u = c.userData, k = (u.at + t * .0045 * u.v) % 1; c.position.set(this.ends[0] - 22 + k * span, u.y + Math.sin(t * .3 + u.at * 9) * .5, u.z); c.scale.setScalar(Math.max(.01, Math.min(1, k * 9, (1 - k) * 9))); }
  }
  night(n) { for (const p of this.glows) p.intensity = 42 * n; this.poolMat.opacity = .13 * n; }
  free() { this.root.traverse(o => { if (o.isMesh && o.geometry) o.geometry.dispose(); if (o.material && o.material.map && o.type !== "Sprite") o.material.map.dispose(); }); this.root.removeFromParent(); }
}
