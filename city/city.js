/* /city: the camera, the day and the night, what you tap, and the list you can edit.
   No name in this repo: the list comes from the private bucket, with the code (cloudflare/projects.js) */
import * as T from "./three.js";
import { Town } from "./town.js";
import { KINDS } from "./places.js";

const doc = document, root = doc.documentElement, body = doc.body, q = s => doc.querySelector(s), HOME = "/city/data", PI = Math.PI, calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
function el(tag, cls, text) { const e = doc.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; if (tag === "button") e.type = "button"; return e; }
const first = n => n.split(" ")[0], isPic = s => typeof s === "string" && /^data:image\/(png|jpeg|webp|gif);base64,/.test(s);
q(".theme").addEventListener("click", () => { const t = root.getAttribute("data-theme") === "dark" ? "light" : "dark"; root.setAttribute("data-theme", t); try { localStorage.setItem("theme", t); } catch (e) {} });

/* ---- the door ---- */
const door = q(".door"), code = q(".door input"), msg = q(".door p");
door.addEventListener("submit", e => { e.preventDefault(); msg.textContent = "Opening"; ask({ method: "POST", body: JSON.stringify({ code: code.value }) }).then(d => { code.value = ""; msg.textContent = ""; open(d); }, s => { msg.textContent = s === 403 ? "Wrong code. Try again." : s === 429 ? "Too many tries. Try again in an hour." : "It does not open now. Try again later."; door.classList.remove("no"); void door.offsetWidth; door.classList.add("no"); code.select(); }); });
function ask(o) { return fetch(HOME, o).then(r => { if (!r.ok) throw r.status; return r.json(); }); }
ask().then(open, () => { door.hidden = false; if (matchMedia("(hover: hover)").matches) code.focus(); });

/* ---- the scene ---- */
let data, town, gl, cam, scene, sun, sky, dark = root.getAttribute("data-theme") === "dark" ? 1 : 0, sight = { k: "town" }, box = { w: 1, h: 1, top: 0, bottom: 0 };
const now = { x: 0, y: 0, z: 0, yaw: .62, tilt: .7, size: .1 }, goal = { ...now }, ray = new T.Raycaster(), V = new T.Vector3(), hemiD = [new T.Color("#ffffff"), new T.Color("#7f92d6")], groundD = [new T.Color("#ead9c0"), new T.Color("#2b3358")], sunD = [new T.Color("#fff0d6"), new T.Color("#a9bcff")];
const stage = q(".stage"), tags = q(".tags"), big = q("h1"), dock = q(".dock"), line = q(".line"), back = q(".back"), panel = q(".edit");

function clean(d) { d.buildings = (d.buildings || []).map(b => ({ ...b, name: String(b.name || "?").slice(0, 40), rooms: (b.rooms || []).slice(0, 16), img: isPic(b.img) ? b.img : undefined })); d.people = (d.people || []).map(p => ({ ...p, name: String(p.name || "?").slice(0, 40), work: p.work || ["*"], img: isPic(p.img) ? p.img : undefined })); d.town = d.town || {}; if (!isPic(d.town.img)) delete d.town.img; return d; }
function open(d) {
  data = clean(d); door.hidden = true; body.classList.add("in"); doc.title = (data.town.name || "City") + " · Jeremy Lasne";
  try { gl = new T.WebGLRenderer({ canvas: stage, alpha: true, antialias: true, powerPreference: "high-performance" }); } catch (e) { return plain(); }
  gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap; gl.setClearColor(0, 0); scene = new T.Scene(); cam = new T.OrthographicCamera(-1, 1, 1, -1, 1, 400);
  sky = new T.HemisphereLight("#fff", "#ead9c0", 2); sun = new T.DirectionalLight("#fff0d6", 2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = .06; sun.shadow.bias = -.0004; sun.shadow.radius = 3; scene.add(sky, sun, sun.target);
  build(); size(); frame(true); now.size = goal.size * 1.5; now.yaw = goal.yaw - .7; if (calm) Object.assign(now, goal); addEventListener("resize", () => { fresh(); size(); frame(); }); if (doc.fonts) doc.fonts.ready.then(() => { fresh(); size(); frame(); });
  requestAnimationFrame(tick);
}
/* no 3D on this device: the same list, in words */
function plain() { body.classList.add("plain"); write(data.town.name || "City"); const u = el("ul", "words"); for (const b of data.buildings) u.append(el("li", "", b.name + ": " + b.rooms.map(r => r.name).join(", "))); q("main").append(u); }

let seen = null;
function build() {
  if (town) town.free(); town = new Town(data, seen, innerHeight > innerWidth); seen = new Set(data.buildings.map(b => b.name)); scene.add(town.root); const [a, b, c, d] = town.ends, r = Math.hypot(b - a, d - c) / 2 + 4, s = sun.shadow.camera; s.left = s.bottom = -r; s.right = s.top = r; s.near = 1; s.far = 260; s.updateProjectionMatrix(); sun.position.set(town.mid.x + 52, 88, town.mid.z + 62); sun.target.position.set(town.mid.x, 0, town.mid.z);
  tags.textContent = ""; town.tags = []; for (const h of town.homes) { const t = el("button", "tag", h.name); t.addEventListener("click", () => go({ k: "home", home: h })); tags.append(t); town.tags.push({ t, of: h, at: h.at }); for (const m of h.rooms) { const e = el("button", "tag small", m.name); e.addEventListener("click", () => go({ k: "room", home: h, room: m })); tags.append(e); town.tags.push({ t: e, of: h, room: m, at: [m.x, m.high + .4, m.z - 1.2] }); } }
  const add = el("button", "tag add", "Add"); add.addEventListener("click", () => edit(true)); tags.append(add); town.tags.push({ t: add, lot: true, at: [town.lands.find(l => l.lot).x, -.2, town.lands.find(l => l.lot).z + 4.5] });
  q(".faces").textContent = ""; town.people.forEach(p => { const b = el("button", "face"); b.setAttribute("aria-label", p.d.name); b.title = p.d.name; if (p.d.img) { const i = new Image(); i.src = p.d.img; i.alt = ""; b.append(i); } else b.append(el("span", "", p.d.name[0])); b.addEventListener("click", () => go(sight.who === p ? { k: "town" } : { k: "who", who: p })); q(".faces").append(b); p.btn = b; const n = el("span", "name", first(p.d.name)); tags.append(n); p.tag = n; });
}

const fresh = () => { for (const g of town.tags) g.w = 0; for (const p of town.people) p.wide = 0; };

/* ---- what you look at ---- */
function write(t) { if (big.textContent !== t) { big.textContent = t; big.classList.remove("on"); void big.offsetWidth; big.classList.add("on"); } big.style.fontSize = "100px"; const room = innerWidth - 2 * parseFloat(getComputedStyle(q(".top")).paddingLeft), w = big.offsetWidth; big.style.fontSize = Math.min(100 * room / w, innerHeight * .25, 460) + "px"; }
function go(s) { sight = s; frame(); if (s.home) town.visit(s.home); }
setInterval(() => { if (town && sight.home && !hook.hand && !doc.hidden) town.visit(sight.home); }, 2500);
function size() { box.w = innerWidth; box.h = innerHeight; gl.setPixelRatio(Math.min(devicePixelRatio || 1, 2) * thrift); gl.setSize(box.w, box.h, false); }
function frame(start) {
  fresh(); const s = sight, tall = box.h > box.w; for (const p of town.people) { p.gem.visible = s.who === p; p.btn.setAttribute("aria-pressed", s.who === p); } back.hidden = s.k === "town"; body.dataset.k = s.k;
  write(s.k === "town" ? data.town.name || "City" : s.k === "home" ? s.home.name : s.k === "room" ? s.room.name : first(s.who.d.name));
  const bar = q(".top").offsetHeight, letters = big.offsetHeight, top = bar + letters * (s.k === "who" ? 0 : s.k === "town" ? tall ? .9 : .7 : tall ? .8 : .22), low = box.h - (dock.offsetHeight + 14), bottom = tall && s.home ? Math.min(low, top + box.w * 1.35) : low; box.top = top; box.bottom = bottom;
  if (start) goal.yaw = tall ? .5 : .62; goal.tilt = tall ? .84 : .7;
  if (s.k === "town") fit(town.lands.flatMap(l => [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => [l.x + x * l.w / 2, l.z + z * l.d / 2])), 2.5, -1.5, .98);
  else if (s.k === "home") { const h = s.home; fit([[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => [h.x + x * h.w / 2, h.z + z * h.d / 2]), 4, -1, tall ? 1.28 : 1.16); }
  else if (s.k === "room") { const m = s.room; fit([[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => [m.x + x * 3.4, m.z + z * 3.4]), m.high + .8, -.6, .95); }
  else { goal.size = 13 / Math.min(bottom - top, box.w * 1.15); goal.y = 1.2; }
}
/* the zoom and the middle that put these points in the free part of the screen */
function fit(pts, up, down, k) {
  const { yaw, tilt } = goal, sx = Math.sin(yaw), cx = Math.cos(yaw); let l = 1e9, r = -1e9, t = -1e9, b = 1e9; for (const [x, z] of pts) for (const y of [up, down]) { const u = x * cx - z * sx, v = y * Math.cos(tilt) - (x * sx + z * cx) * Math.sin(tilt); l = Math.min(l, u); r = Math.max(r, u); t = Math.max(t, v); b = Math.min(b, v); }
  goal.size = Math.max((r - l) / (box.w - 24), (t - b) / (box.bottom - box.top)) / k; const u = (l + r) / 2, v = (t + b) / 2, d = -v / Math.sin(tilt); goal.y = 0; goal.x = u * cx + d * sx; goal.z = -u * sx + d * cx;
}

/* ---- the fingers: drag moves, two fingers or the wheel zoom, two fingers or the right button turn, a tap opens ---- */
const touch = new Map(); let moved = 0, pinch = null;
function slide(dx, dy) { const s = goal.size, a = -dx * s, b = -dy * s / Math.sin(goal.tilt), sx = Math.sin(goal.yaw), cx = Math.cos(goal.yaw); goal.x += a * cx + b * sx; goal.z += -a * sx + b * cx; const [x0, x1, z0, z1] = town.ends; goal.x = Math.max(x0, Math.min(x1, goal.x)); goal.z = Math.max(z0, Math.min(z1, goal.z)); }
function zoom(k, x, y) { const was = goal.size; goal.size = Math.max(.007, Math.min(.35, was * k)); if (sight.k === "who") return; const m = 1 - goal.size / was, ox = x - box.w / 2, oy = y - (box.top + box.bottom) / 2, s = goal.size; goal.size = was; slide(-ox * m, -oy * m); goal.size = s; }
stage.addEventListener("pointerdown", e => { stage.setPointerCapture(e.pointerId); touch.set(e.pointerId, [e.clientX, e.clientY]); if (touch.size === 1) moved = 0; pinch = null; });
stage.addEventListener("pointermove", e => {
  if (!town) return; const p = touch.get(e.pointerId); if (!p) { if (e.pointerType === "mouse") over(e); return; } const dx = e.clientX - p[0], dy = e.clientY - p[1]; touch.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy); if (moved < 7) return;
  if (touch.size === 1) { if (e.buttons & 2) return void (goal.yaw -= dx * .006); if (sight.k === "who") { sight = { k: "free" }; frameFree(); } slide(dx, dy); }
  else { const [a, b] = [...touch.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), r = Math.atan2(b[1] - a[1], b[0] - a[0]), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; if (pinch) { zoom(pinch.d / d, mx, my); let t = r - pinch.r; goal.yaw += Math.atan2(Math.sin(t), Math.cos(t)); slide(mx - pinch.mx, my - pinch.my); } pinch = { d, r, mx, my }; }
});
function frameFree() { for (const p of town.people) { p.gem.visible = false; p.btn.setAttribute("aria-pressed", false); } write(data.town.name || "City"); body.dataset.k = "free"; }
for (const n of ["pointerup", "pointercancel"]) stage.addEventListener(n, e => { const tap = n === "pointerup" && touch.size === 1 && moved < 7 && e.button === 0; touch.delete(e.pointerId); pinch = null; if (tap) press(e); });
stage.addEventListener("contextmenu", e => e.preventDefault());
stage.addEventListener("wheel", e => { e.preventDefault(); if (town) zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * (e.ctrlKey ? .012 : .0035)), e.clientX, e.clientY); }, { passive: false });
function at(e) {
  ray.setFromCamera(new T.Vector2(e.clientX / box.w * 2 - 1, 1 - e.clientY / box.h * 2), cam); for (const h of ray.intersectObject(town.root, true)) { if (h.object.isSprite) continue; let o = h.object, u = {}; while (o) { u = { ...o.userData, ...u }; o = o.parent; } if (u.who) return { who: u.who }; if (u.lot) return { lot: true }; if (u.hub) return { hub: true }; if (u.home) return { home: u.home, room: u.room || u.home.rooms.find(m => Math.abs(m.x - h.point.x) < 3.5 && Math.abs(m.z - h.point.z) < 3.8) }; if (h.object.castShadow) return {}; } return {};
}
function press(e) { const h = at(e); if (h.who) return go(sight.who === h.who ? { k: "town" } : { k: "who", who: h.who }); if (h.lot) return edit(true); if (h.home) { if (sight.home === h.home && h.room && sight.room !== h.room) return go({ k: "room", home: h.home, room: h.room }); if (sight.home !== h.home) return go({ k: "home", home: h.home }); return go({ k: "home", home: h.home }); } if (sight.k !== "town") go({ k: "town" }); }
let hov = 0; function over(e) { eye = [e.clientX, e.clientY]; if (performance.now() - hov < 90) return; hov = performance.now(); const h = at(e); stage.style.cursor = h.who || h.home || h.lot ? "pointer" : "grab"; }
back.addEventListener("click", () => go(sight.k === "room" ? { k: "home", home: sight.home } : { k: "town" })); q(".turn").addEventListener("click", () => { goal.yaw += PI / 4; const s = sight; if (s.k !== "who" && s.k !== "free") frame(); });
addEventListener("keydown", e => { if (!town || e.target.closest("input, select, dialog")) return; const k = e.key; if (k === "Escape" && sight.k !== "town") back.click(); else if (k === "ArrowLeft" || k === "ArrowRight") goal.yaw += k === "ArrowLeft" ? -.25 : .25; else if (k === "+" || k === "=") zoom(.85, box.w / 2, box.h / 2); else if (k === "-") zoom(1.18, box.w / 2, box.h / 2); });

/* ---- each frame ---- */
let last = 0, thrift = 1, slow = 0, eye = null, wait = 0; const E = new T.Vector3();
function draw(dt) {
  const want = root.getAttribute("data-theme") === "dark" ? 1 : 0; dark += (want - dark) * Math.min(1, dt * 3.2); if (Math.abs(want - dark) < .002) dark = want; sky.intensity = 2.15 - dark * .95; sky.color.copy(hemiD[0]).lerp(hemiD[1], dark); sky.groundColor.copy(groundD[0]).lerp(groundD[1], dark); sun.intensity = 1.95 - dark * 1.2; sun.color.copy(sunD[0]).lerp(sunD[1], dark); town.night(dark);
  if (sight.k === "who") { const p = sight.who.g.position; goal.x = p.x; goal.z = p.z; goal.y = p.y + 1.2; } const k = 1 - Math.exp(-dt * 4.2); for (const n in now) now[n] += (goal[n] - now[n]) * k;
  const { yaw, tilt } = now, dist = 150, float = calm ? 0 : Math.sin(town.time * .75) * .28; /* the town floats */ cam.position.set(now.x + Math.sin(yaw) * Math.cos(tilt) * dist, now.y + float + Math.sin(tilt) * dist, now.z + Math.cos(yaw) * Math.cos(tilt) * dist); cam.lookAt(now.x, now.y + float, now.z); const s = now.size, off = (box.top + box.bottom) / 2 - box.h / 2; cam.left = -box.w / 2 * s; cam.right = box.w / 2 * s; cam.top = (box.h / 2 + off) * s; cam.bottom = (-box.h / 2 + off) * s; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  /* the giant looks at the pointer, at what is open, or at somebody who works */
  if (sight.who) E.copy(sight.who.g.position); else if (sight.home) E.set(sight.home.x, 0, sight.home.z); else if (eye) { V.set(eye[0] / box.w * 2 - 1, 1 - eye[1] / box.h * 2, 0).unproject(cam); const d = cam.getWorldDirection(new T.Vector3()); V.addScaledVector(d, -V.y / d.y); E.copy(V); } else if (town.people.length) E.copy(town.people[Math.floor(town.time / 7) % town.people.length].g.position);
  town.far = now.size; town.step(dt, yaw, E, dark); gl.render(scene, cam); label();
}
function label() {
  const px = (x, y, z) => { V.set(x, y, z).project(cam); return [(V.x + 1) / 2 * box.w, (1 - V.y) / 2 * box.h]; }, k = sight.k;
  for (const g of town.tags) { const on = !wait && (g.lot ? k === "town" || k === "free" : g.room ? (k === "home" || k === "room") && sight.home === g.of : k === "town" || k === "free"); g.t.hidden = !on; if (!on) continue; let [x, y] = px(...g.at); const half = (g.w ||= g.t.offsetWidth) / 2 + 6; if (x > -60 && x < box.w + 60) x = Math.max(half, Math.min(box.w - half, x)); g.t.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, ${g.room ? -100 : 0}%)`; }
  /* a name under each person. Two names side by side leave each other room */
  const names = town.people.map(p => { const g = p.g.position, [x, y] = px(g.x, g.y - .25, g.z); return { p, x, y, w: (p.wide ||= p.tag.offsetWidth) + 4 }; }); for (let n = 0; n < 3; n++) for (const a of names) for (const b of names) if (a !== b && Math.abs(a.y - b.y) < 20 && b.x >= a.x) { const over = (a.w + b.w) / 2 - (b.x - a.x); if (over > 0) { a.x -= over / 2; b.x += over / 2; } }
  for (const { p, x, y } of names) { const u = p.off || 0; p.off = u + (x - px(p.g.position.x, p.g.position.y, p.g.position.z)[0] - u) * .2; p.tag.style.transform = `translate(${(px(p.g.position.x, p.g.position.y, p.g.position.z)[0] + p.off).toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, 0)`; }
  /* the name of a building leaves its place to somebody who stands or talks there. The name of an island, only to a talk */
  for (const g of town.tags) if (!g.lot && !g.t.hidden) { const [x, y0] = px(...g.at), y = g.room ? y0 : y0 + 40; g.t.classList.toggle("off", names.some(n => { if (g.room && Math.abs(n.x - x) < (n.w + g.w) / 2 && n.y - y > -52 && n.y - y < 6) return true; if (!n.p.talking) return false; const q = n.p.g.position, [a, b] = px(q.x, q.y + 3.6, q.z); return Math.abs(a - x) < 110 && Math.abs(b - y) < 46; })); }
  const w = sight.who, t = w ? first(w.d.name) + ": " + (w.words[0].toLowerCase() + w.words.slice(1)).replace(/^off to .*/, () => "off to " + (w.spot.home || {}).name).replace(/^working on .*/, () => "working on " + w.spot.room.name) : k === "home" || k === "room" ? who(sight) : ""; if (line.textContent !== t) line.textContent = t;
}
function who(s) { const a = town.people.filter(p => p.spot && !p.path && (s.room ? p.spot.room === s.room : p.spot.home === s.home)).map(p => first(p.d.name)); return a.length ? (s.room ? s.room.name : s.home.name) + ": " + a.join(", ").replace(/, ([^,]*)$/, " and $1") + (a.length > 1 ? " are" : " is") + " here" : s.room ? s.room.name : ""; }
function tick(t) { requestAnimationFrame(tick); if (hook.hand) return; const dt = Math.min(.05, (t - last) / 1000 || .016), real = t - last; last = t; draw(calm ? (town.time < 1 ? dt : 0) || 1e-6 : dt); /* a slow device draws fewer points */ if (real < 200) { slow = slow * .96 + real * .04; if (slow > 27 && thrift > .5 && town.time > 3) { thrift = Math.max(.5, thrift - .2); slow = 16; size(); } } }
const hook = window.city = { hand: false, draw, go, get town() { return town; }, get sight() { return sight; }, now, goal, frame, data: () => data };

/* ---- the list: islands, what stands on them, people. Each change is saved in the private storage and the town follows ---- */
q(".plus").addEventListener("click", () => edit(true)); q(".shut").addEventListener("click", () => panel.close()); panel.addEventListener("click", e => { if (e.target === panel) panel.close(); });
const said = q(".edit .said");
function edit(show) {
  const L = q(".list"); L.textContent = "";
  data.buildings.forEach(b => {
    const li = el("li"), top = el("div", "row"), chips = el("div", "chips"); top.append(pic(b), el("b", "", b.name), cross(b.name, () => { data.buildings.splice(data.buildings.indexOf(b), 1); data.people.forEach(p => { p.work = p.work.filter(w => w !== b.name); if (!p.work.length) p.work = ["*"]; }); }));
    b.rooms.forEach(r => { const c = el("span", "chip", r.name); c.append(cross(r.name + " from " + b.name, () => b.rooms.splice(b.rooms.indexOf(r), 1))); chips.append(c); });
    const s = el("select"); s.setAttribute("aria-label", "Add to " + b.name); s.append(new Option("+ Add", "")); for (const k in KINDS) s.append(new Option(KINDS[k].label, k)); s.addEventListener("change", () => { let n = KINDS[s.value].label; if (s.value === "other") n = (prompt("What is it?") || "").trim().slice(0, 40); if (!n) return void (s.value = ""); b.rooms.push({ kind: s.value, name: n }); seen.delete(b.name); save(); }); chips.append(s); li.append(top, chips); L.append(li);
  });
  const P = q(".folk"); P.textContent = ""; data.people.forEach(p => { const c = el("li", "row"); c.append(pic(p, true), el("b", "", p.name)); const s = el("select"); s.setAttribute("aria-label", "Where " + p.name + " works"); s.append(new Option("Everywhere", "*")); data.buildings.forEach(b => s.append(new Option(b.name, b.name))); s.value = p.work[0]; s.addEventListener("change", () => { p.work = [s.value]; save(); }); c.append(s, cross(p.name, () => data.people.splice(data.people.indexOf(p), 1))); P.append(c); });
  if (show && !panel.open) { said.textContent = ""; panel.showModal(); }
}
function cross(n, f) { const x = el("button", "x", "\u00d7"); x.setAttribute("aria-label", "Remove " + n); x.addEventListener("click", () => { if (!confirm("Remove " + n + "?")) return; f(); save(); }); return x; }
/* a picture from the device, cut square and small */
function pic(o, round) { const l = el("label", "pic" + (round ? " round" : "")), i = el("input"); i.type = "file"; i.accept = "image/*"; i.setAttribute("aria-label", "Picture of " + o.name); if (o.img) { const m = new Image(); m.src = o.img; m.alt = ""; l.append(m); } else l.append(el("span", "", o.name[0])); i.addEventListener("change", () => { const f = i.files[0]; if (!f) return; const u = URL.createObjectURL(f), m = new Image(); m.onload = () => { const c = doc.createElement("canvas"), s = Math.min(m.width, m.height); c.width = c.height = 192; c.getContext("2d").drawImage(m, (m.width - s) / 2, (m.height - s) / 2, s, s, 0, 0, 192, 192); o.img = c.toDataURL("image/webp", .86); if (!isPic(o.img)) o.img = c.toDataURL("image/png"); URL.revokeObjectURL(u); save(); }; m.onerror = () => { said.textContent = "This file is not a picture"; }; m.src = u; }); l.append(i); return l; }
const HUES = ["#dc5a76", "#5b6ea8", "#e2703a", "#5f8370", "#1f2c4a", "#c9912e", "#8a5a9a"];
q(".new-b").addEventListener("submit", e => { e.preventDefault(); const i = e.target.querySelector("input"), n = i.value.trim(); if (!n) return; if (data.buildings.some(b => b.name.toLowerCase() === n.toLowerCase())) return void (said.textContent = n + " is already in the town"); data.buildings.push({ name: n, color: HUES[data.buildings.length % HUES.length], rooms: [] }); i.value = ""; save(); });
q(".new-p").addEventListener("submit", e => { e.preventDefault(); const i = e.target.querySelector("input"), n = i.value.trim(); if (!n) return; if (data.people.some(p => p.name.toLowerCase() === n.toLowerCase())) return void (said.textContent = n + " already lives here"); data.people.push({ name: n, work: ["*"] }); i.value = ""; save(); });
let turn = Promise.resolve(); function save() { sight = { k: "town" }; build(); frame(); edit(); said.textContent = "Saving"; const text = JSON.stringify(data); turn = turn.then(() => ask({ method: "PUT", body: text })).then(() => { said.textContent = "Saved"; }, s => { said.textContent = s === 401 ? "Your code is needed again: reload the page" : "Not saved. Change something to try again"; }); }
