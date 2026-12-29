/* The shapes and the colours of the city. Still pieces of an island are melted into one mesh, so a phone draws the town in a few strokes */
import * as T from "./three.js";
export const COL = { white: "#f3f2ee", ink: "#131312", navy: "#1f2c4a", orange: "#e98f58", cream: "#f3cd8c", sage: "#a9c5b1", moss: "#7fa08c", leaf: "#5f8370" };

const kept = new Map();
function keep(k, f) { if (!kept.has(k)) { let g = f(); if (g.index) g = g.toNonIndexed(); g.deleteAttribute("uv"); g.clearGroups(); kept.set(k, g); } return kept.get(k); }
export const box = (w, h, d, r = .05) => keep(`b${w},${h},${d},${r}`, () => new T.RoundedBoxGeometry(w, h, d, r > .1 ? 3 : 1, Math.min(r, w / 2.01, h / 2.01, d / 2.01)));
export const cyl = (a, b, h, n = 20) => keep(`c${a},${b},${h},${n}`, () => new T.CylinderGeometry(a, b, h, n));
export const ball = (r, n = 2) => keep(`s${r},${n}`, () => new T.SphereGeometry(r, n * 9, n * 7));
export const ring = (r, t, arc = 7) => keep(`r${r},${t},${arc}`, () => new T.TorusGeometry(r, t, 10, 28, Math.min(arc, Math.PI * 2)));
export const disc = r => keep(`d${r}`, () => new T.CircleGeometry(r, 28));
export const pill = (r, h) => keep(`p${r},${h}`, () => new T.CapsuleGeometry(r, h, 5, 12));

/* a flat piece cut along points, d thick */
export const cut = (pts, d) => keep(`k${pts}|${d}`, () => { const v = [], n = pts.length, a = d / 2, add = (...q) => q.forEach(([p, z]) => v.push(p[0], p[1], z)); for (let i = 1; i < n - 1; i++) { add([pts[0], a], [pts[i], a], [pts[i + 1], a]); add([pts[0], -a], [pts[i + 1], -a], [pts[i], -a]); } for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; add([p, a], [p, -a], [q, -a], [p, a], [q, -a], [q, a]); } const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g; });

const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = new T.Vector3(), S = new T.Vector3(1, 1, 1), C = new T.Color();
/* many shapes, one mesh: the colour is written on the points */
export class Bag {
  constructor() { this.parts = []; }
  add(g, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const o = g.clone().applyMatrix4(M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S)), n = o.attributes.position.count, a = new Float32Array(n * 3); C.set(color);
    for (let i = 0; i < n; i++) { a[i * 3] = C.r; a[i * 3 + 1] = C.g; a[i * 3 + 2] = C.b; } o.setAttribute("color", new T.Float32BufferAttribute(a, 3)); this.parts.push(o); return this;
  }
  mesh(mat = paint, shade = true) { const m = new T.Mesh(this.parts.length ? T.mergeGeometries(this.parts) : new T.BufferGeometry(), mat); m.castShadow = m.receiveShadow = shade; this.parts = []; return m; }
}
export const paint = new T.MeshLambertMaterial({ vertexColors: true }), light = new T.MeshBasicMaterial({ vertexColors: true });
export function bagged(list, mat) { const b = new Bag(); for (const p of list) b.add(...p); return b.mesh(mat); }

export function canvas(w, h) { const e = document.createElement("canvas"); e.width = w; e.height = h; const g = e.getContext("2d"), tex = new T.CanvasTexture(e); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4; return { e, g, tex }; }

/* the small picture in a balloon over a head */
const DRAW = {
  letter(g) { g.fillStyle = "#e98f58"; g.beginPath(); g.roundRect(-26, -18, 52, 36, 6); g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 5; g.beginPath(); g.moveTo(-22, -13); g.lineTo(0, 5); g.lineTo(22, -13); g.stroke(); },
  heart(g) { g.fillStyle = "#e98f58"; g.beginPath(); g.moveTo(0, 22); g.bezierCurveTo(-46, -8, -20, -34, 0, -12); g.bezierCurveTo(20, -34, 46, -8, 0, 22); g.fill(); },
  cup(g) { g.fillStyle = "#1f2c4a"; g.beginPath(); g.roundRect(-20, -12, 32, 30, [2, 2, 10, 10]); g.fill(); g.strokeStyle = "#1f2c4a"; g.lineWidth = 5; g.beginPath(); g.arc(13, 1, 8, -1.5, 1.5); g.stroke(); g.lineWidth = 4; g.strokeStyle = "#e98f58"; for (const x of [-11, 2]) { g.beginPath(); g.moveTo(x, -17); g.quadraticCurveTo(x + 5, -22, x, -28); g.stroke(); } },
  pen(g) { g.rotate(.78); g.fillStyle = "#e98f58"; g.fillRect(-7, -28, 14, 42); g.fillStyle = "#131312"; g.beginPath(); g.moveTo(-7, 14); g.lineTo(7, 14); g.lineTo(0, 28); g.fill(); g.fillStyle = "#a9c5b1"; g.fillRect(-7, -28, 14, 9); },
  tool(g) { g.rotate(.6); g.fillStyle = "#f3cd8c"; g.fillRect(-5, -10, 10, 40); g.fillStyle = "#1f2c4a"; g.beginPath(); g.roundRect(-22, -26, 44, 18, 5); g.fill(); },
  play(g) { g.fillStyle = "#e98f58"; g.beginPath(); g.roundRect(-28, -21, 56, 42, 13); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.moveTo(-8, -11); g.lineTo(13, 0); g.lineTo(-8, 11); g.fill(); },
  code(g) { g.strokeStyle = "#1f2c4a"; g.lineWidth = 7; g.lineCap = g.lineJoin = "round"; g.beginPath(); g.moveTo(-14, -14); g.lineTo(-28, 0); g.lineTo(-14, 14); g.moveTo(14, -14); g.lineTo(28, 0); g.lineTo(14, 14); g.stroke(); g.strokeStyle = "#e98f58"; g.beginPath(); g.moveTo(5, -18); g.lineTo(-5, 18); g.stroke(); },
  smile(g) { g.fillStyle = "#f3cd8c"; g.beginPath(); g.arc(0, 0, 26, 0, 7); g.fill(); g.fillStyle = "#131312"; g.beginPath(); g.arc(-9, -6, 4, 0, 7); g.arc(9, -6, 4, 0, 7); g.fill(); g.strokeStyle = "#131312"; g.lineWidth = 4; g.beginPath(); g.arc(0, 2, 12, .3, 2.84); g.stroke(); },
};
const balloons = {};
export function balloon(k) {
  if (!balloons[k] && k.startsWith("say ")) { const t = k.slice(4), m = canvas(8, 8).g, font = "54px 'Caveat Brush', sans-serif"; m.font = font; const w = Math.ceil(m.measureText(t).width) + 64, c = canvas(w, 128), g = c.g; g.fillStyle = "#fff"; g.beginPath(); g.roundRect(4, 6, w - 8, 94, 40); g.fill(); g.beginPath(); g.moveTo(w / 2 - 16, 96); g.lineTo(w / 2, 122); g.lineTo(w / 2 + 16, 96); g.fill(); g.fillStyle = "#131312"; g.font = font; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(t, w / 2, 56); balloons[k] = new T.SpriteMaterial({ map: c.tex, depthTest: false }); balloons[k].wide = w / 128; }
  if (!balloons[k]) { const c = canvas(128, 128), g = c.g; g.fillStyle = "#fff"; g.beginPath(); g.roundRect(8, 6, 112, 94, 34); g.fill(); g.beginPath(); g.moveTo(48, 96); g.lineTo(64, 122); g.lineTo(80, 96); g.fill(); g.translate(64, 53); DRAW[k](g); balloons[k] = new T.SpriteMaterial({ map: c.tex, depthTest: false }); }
  return balloons[k];
}
export const TALK = { type: ["code", "pen"], build: ["tool"], pack: ["letter"], sort: ["letter", "smile"], dance: ["play", "heart"], film: ["play", "heart"], coffee: ["cup", "smile"], chat: ["smile", "heart", "letter", "play"], hop: ["pen", "smile"], play: ["smile", "code"] };
