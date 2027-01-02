/* /games: what the 3D boards share (garden.js, meadow.js, roof.js, fair.js, fleet.js): many copies of one shape drawn at once, the numbers, the sparks, the floating rock.
   The stage and the character come from world.js */
import * as T from "/projects/city/three.js";
import { box, ball, cyl, ring, Bag, canvas } from "/projects/city/kit.js";
import { Stage, calm, noise, pour } from "/games/world.js?v=4";

const PI = Math.PI, M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = new T.Vector3(), S = new T.Vector3(), C = new T.Color();

/* n copies of one shape, each with its place, its size and its colour, in one stroke of the graphics card */
export class Many {
  constructor(geo, mat, n, shade = true) {
    const at = k => { const a = new T.Float32BufferAttribute(new Float32Array(n * k), k); a.isInstancedBufferAttribute = true; a.meshPerAttribute = 1; return a; }, m = this.m = new T.Mesh(geo.clone(), mat);
    this.at = at; m.isInstancedMesh = true; m.instanceMatrix = at(16); m.instanceColor = at(3); m.instanceColor.array.fill(1); m.morphTexture = null; m.count = n; m.frustumCulled = false; m.castShadow = m.receiveShadow = shade;
  }
  put(i, x, y, z, s = 1, sy = s, rx = 0, ry = 0, rz = 0) { M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(s, sy, s)).toArray(this.m.instanceMatrix.array, i * 16); this.m.instanceMatrix.needsUpdate = true; }
  tint(i, c) { const a = this.m.instanceColor; C.set(c); a.array[i * 3] = C.r; a.array[i * 3 + 1] = C.g; a.array[i * 3 + 2] = C.b; a.needsUpdate = true; }
}

/* the tiles of a board. Each one goes to its height, its size and its colour like on a spring */
export class Tiles {
  constructor(geo, n, place, mat = new T.MeshLambertMaterial()) { this.many = new Many(geo, mat, n); this.mesh = this.many.m; this.o = Array.from({ length: n }, (_, i) => { const [x, z] = place(i); return { x, z, y: 0, v: 0, s: 1, w: 0, c: new T.Color("#fff"), ty: 0, ts: 1, tc: new T.Color("#fff"), jolt: 0, kicks: [], k: "", on: 1 }; }); }
  /* where tile i goes: height, size, colour, after wait seconds. now: at once */
  to(i, y, s, c, wait = 0, now) { const o = this.o[i], k = y + "|" + s + "|" + c; if (o.k === k && !now) return; o.k = k; const go = () => { o.ty = y; o.ts = s; o.tc.set(c); if (now || calm) { o.y = y; o.s = s; o.v = o.w = 0; o.c.set(c); } }; o.on = 1; if (wait && !calm && !now) o.kicks.push([wait, go]); else go(); }
  /* a push up or down, and one from side to side */
  kick(i, v, wait = 0) { if (calm) return; const o = this.o[i]; o.on = 1; o.kicks.push([wait, () => { o.v += v; }]); }
  shake(i) { if (!calm) { this.o[i].jolt = 1; this.o[i].on = 1; } }
  glow(i, c) { if (!calm) { this.o[i].c.set(c); this.o[i].on = 1; } }
  tick(dt) {
    dt = Math.min(dt, .034); this.o.forEach((o, i) => {
      if (!o.on) return; for (const k of o.kicks.slice()) { k[0] -= dt; if (k[0] <= 0) { k[1](); o.kicks.splice(o.kicks.indexOf(k), 1); } }
      o.v += ((o.ty - o.y) * 190 - o.v * 15) * dt; o.y += o.v * dt; o.w += ((o.ts - o.s) * 260 - o.w * 20) * dt; o.s = Math.max(0, o.s + o.w * dt); o.c.lerp(o.tc, Math.min(1, dt * 9)); o.jolt = Math.max(0, o.jolt - dt * 2.2);
      if (!o.kicks.length && !o.jolt && Math.abs(o.v) + Math.abs(o.w) < .004 && Math.abs(o.ty - o.y) + Math.abs(o.ts - o.s) < .002 && Math.abs(o.c.r - o.tc.r) + Math.abs(o.c.g - o.tc.g) + Math.abs(o.c.b - o.tc.b) < .004) { o.on = 0; o.y = o.ty; o.s = o.ts; o.c.copy(o.tc); }
      this.many.put(i, o.x + Math.sin(o.jolt * 26) * .16 * o.jolt, o.y, o.z, Math.max(.0001, o.s)); this.many.tint(i, o.c);
    });
  }
}

/* the numbers, drawn once in one picture of 4 by 4 */
const SIGNS = "0123456789!?z"; let sheet = null;
function signs() { if (sheet) return sheet; const c = canvas(512, 512), g = c.g, draw = () => { g.clearRect(0, 0, 512, 512); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "800 112px Figtree, sans-serif"; SIGNS.split("").forEach((t, i) => g.fillText(t, i % 4 * 128 + 64, Math.floor(i / 4) * 128 + 70)); c.tex.needsUpdate = true; }; draw(); if (document.fonts) document.fonts.load("800 112px Figtree").then(draw, () => {}); return sheet = c.tex; }
export class Signs {
  /* the numbers lie on the tiles t, h above their middle */
  constructor(n, t, h) {
    const mat = new T.MeshBasicMaterial({ map: signs(), transparent: true, depthWrite: false }), geo = new T.PlaneGeometry(1, 1); mat.onBeforeCompile = s => { s.vertexShader = "attribute vec2 spot;\n" + s.vertexShader.replace("#include <uv_vertex>", "#include <uv_vertex>\nvMapUv = (uv + spot) / 4.;"); };
    this.many = new Many(geo, mat, n, false); this.mesh = this.many.m; this.mesh.renderOrder = 2; this.spot = this.many.at(2); this.mesh.geometry.setAttribute("spot", this.spot); this.o = Array.from({ length: n }, () => ({ t: "", s: 0, to: 0 })); this.t = t; this.h = h;
  }
  set(i, t, c, size = 1.5, now) { const o = this.o[i]; t = "" + (t || ""); if (t) { const k = SIGNS.indexOf(t); this.spot.array[i * 2] = k % 4; this.spot.array[i * 2 + 1] = 3 - Math.floor(k / 4); this.spot.needsUpdate = true; this.many.tint(i, c); } if (o.t !== t && t && !now && !calm) o.s = .01; o.t = t; o.to = t ? size : 0; if (now || calm) o.s = o.to; }
  tick(dt) { this.o.forEach((o, i) => { const q = this.t.o[i]; if (!q) return; o.s += (o.to - o.s) * Math.min(1, dt * 14); this.many.put(i, q.x + Math.sin(q.jolt * 26) * .16 * q.jolt, q.y + this.h, q.z, Math.max(.0001, o.s * q.s), undefined, -PI / 2); }); }
}

/* sparks that fly and fall */
export class Sparks {
  constructor(n = 170) { this.many = new Many(box(.24, .24, .24, .06), new T.MeshLambertMaterial({ emissive: "#ffffff", emissiveIntensity: .12 }), n, false); this.mesh = this.many.m; this.o = Array.from({ length: n }, () => ({ t: 9, d: 1 })); this.i = 0; for (let i = 0; i < n; i++) this.many.put(i, 0, -99, 0, .0001); }
  burst(x, y, z, { n = 14, c = ["#f3cd8c"], v = 7, up = 1, g = 17, s = 1, wait = 0 } = {}) { if (calm) return; for (let k = 0; k < n; k++) { const a = Math.random() * 6.3, h = v * (.3 + Math.random() * .7), o = this.o[this.i]; Object.assign(o, { t: -wait, d: .5 + Math.random() * .55, x, y, z, vx: Math.cos(a) * h * .55, vz: Math.sin(a) * h * .55, vy: h * up * (.5 + Math.random() * .7), g, s: s * (.6 + Math.random() * .9), a }); this.many.tint(this.i, c[k % c.length]); this.i = (this.i + 1) % this.o.length; } }
  tick(dt) { this.o.forEach((o, i) => { if (o.t > o.d) return; o.t += dt; if (o.t < 0) return; o.vy -= o.g * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; const k = Math.max(0, 1 - o.t / o.d); this.many.put(i, o.x, o.y, o.z, Math.max(.0001, o.s * Math.min(1, k * 2.2)), undefined, o.a + o.t * 6, o.t * 5); }); }
}

/* a place: what the stage shows. look: its colours */
export class Place {
  constructor(look) { this.look = look; this.root = new T.Group(); this.moves = []; this.friends = []; this.sparks = new Sparks(); this.root.add(this.sparks.mesh); }
  /* squares of 2 by 2 around the middle (x, z). has(i, j) tells which ones exist */
  net(cols, rows, has = () => true, x = 0, z = 0) { const near = (c, dx, dz) => { const i = c % cols + dx, j = Math.floor(c / cols) + dz; return i < 0 || j < 0 || i >= cols || j >= rows ? -1 : j * cols + i; }; return { cols, rows, size: cols * rows, X: c => (c % cols - (cols - 1) / 2) * 2 + x, Z: c => (Math.floor(c / cols) - (rows - 1) / 2) * 2 + z, near, all: c => c >= 0 && has(c % cols, Math.floor(c / cols)) }; }
  /* the sea of a net, with its waterfalls */
  sea(n, y, way = [.014, .009]) { pour(this, { ...n, solid: () => false, way, y }); }
  /* a layer of ground without a seam, then the rock that hangs under it */
  ground(n, b, layers, hang, [d1, d2]) {
    const L = this.look; for (let c = 0; c < n.size; c++) { if (!n.all(c)) continue; const x = n.X(c), z = n.Z(c), e = n.all(n.near(c, 1, 0)), f = n.all(n.near(c, 0, 1)), d = n.all(n.near(c, 1, 1));
      for (const [y, h, q, R, k] of layers) { const r = Math.min(R, .1); /* a small edge keeps the boxes light: 108 triangles, not 588 */ b.add(box(q, h, q, r), k, x, y, z); if (e) b.add(box(q + 2, h, q, r), k, x + 1, y, z); if (f) b.add(box(q, h, q + 2, r), k, x, y, z + 1); if (e && f && d) b.add(box(q + 2, h, q + 2, r), k, x + 1, y, z + 1); }
      let k = 0; while (k < 3 && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([i, j]) => n.all(n.near(c, i * (k + 1), j * (k + 1))))) k++; const h = .8 + k * 1.5 + noise(c) * 1.2; b.add(cyl(.98, .14, h, 6), c % 2 ? d1 : d2, x, hang - h / 2, z, 0, c); }
  }
}

/* ---- a stage with a board on it ---- */
export class Board extends Stage {
  constructor(cv) { super(cv); this.day = 1; }
  /* numbers have to be read: the camera stays in front */
  pose(tall) { return tall ? [.07, 1.08] : [.2, .98]; }
  /* one place leaves, the next one comes */
  swap(place, intro, same) { const old = this.land; this.still(); this.land = place; this.scene.add(place.root); if (old) { const r = old.root; if (intro && !calm && !same) this.travel(420, k => { r.position.y = -26 * k * k; }, 0, () => this.drop(r)); else this.drop(r); } if (intro && !calm && !same) { place.root.position.y = -24; this.travel(900, k => { place.root.position.y = -24 * Math.pow(1 - k, 3) + Math.sin(k * PI) * .8; }, old ? 200 : 0); this.now.yaw = this.aim.yaw - .7; } }
  corners(x0, x1, y0, y1, z0, z1) { const out = []; for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) out.push([x, y, z]); return out; }
  /* a friend jumps to a place */
  leap(f, to, ms = 430, high = 1.4, end) { const g = f.g, a = g.position.clone(), n = f.trip = (f.trip || 0) + 1; f.path = true; f.face = Math.atan2(to[0] - a.x, to[2] - a.z); this.act(ms, k => { if (f.trip !== n) return; const e = k < .14 ? 0 : (k - .14) / .86; g.position.set(a.x + (to[0] - a.x) * e, a.y + (to[1] - a.y) * e + Math.sin(e * PI) * high, a.z + (to[2] - a.z) * e); g.scale.set(f.size, f.size * (k < .14 ? 1 - k * 1.7 : e > .93 ? .88 : 1.05), f.size); }, 0, () => { if (f.trip !== n) return; g.scale.setScalar(f.size); f.path = false; if (end) end(); }); }
  play(dt, t, w) { const L = this.land; for (const f of L.friends) f.step(dt, w.yaw); L.sparks.tick(dt); if (L.step) L.step(dt || .016, t, w); }
}
export const say = (() => { const kept = {}; return (t, c = "#fff", back) => { const k = t + c + back; if (!kept[k]) { const q = canvas(128, 128), g = q.g; if (back) { g.fillStyle = back; g.beginPath(); g.arc(64, 64, 56, 0, 7); g.fill(); } g.fillStyle = c; g.font = "800 92px Figtree, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(t, 64, 70); kept[k] = new T.SpriteMaterial({ map: q.tex, depthTest: false }); } return new T.Sprite(kept[k]); }; })();
export { box, ball, cyl, ring, Bag, T };
