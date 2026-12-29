/* The citizens of the city: a buddy each, who chooses a place to work, walks there, works, and leaves for the next one */
import * as T from "./three.js";
import { box, ball, cyl, ring, disc, pill, Bag, bagged, paint, balloon, COL, TALK } from "./kit.js";

const PI = Math.PI, pick = a => a[Math.floor(Math.random() * a.length)];
/* the colours of the crowd on the home page */
export const LOOKS = ["#1f2c4a", "#f3f2ee", "#f3cd8c", "#e98f58", "#5f8370", "#a9c5b1", "#5b6ea8", "#d98b73"];
export function look(name) { let h = 7; for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0; return { color: LOOKS[h % LOOKS.length], glasses: "round" }; }
const LINES = { "": ["Hi!", "Ready?", "Nice!", "Haha", "Let's go!", "Yes!", "Coffee?", "Ship it!", "Good idea", "It works!"], game: ["Level up!", "One more try", "New level?"], blog: ["New article!", "Page 1!", "Good title"], newsletter: ["Sent!", "Good subject", "Tuesday 8 am?"], email: ["Welcome!", "New readers!"], app: ["New build!", "Bug fixed", "Tap here"], social: ["Action!", "One more take", "Nice hook"] };

const HOLD = {
  letter: () => [[box(.8, .55, .12, .05), COL.white], [box(.42, .05, .14, .01), COL.orange, -.16, .1, 0, 0, 0, -.6], [box(.42, .05, .14, .01), COL.orange, .16, .1, 0, 0, 0, .6]],
  block: () => [[box(.7, .55, .55, .08), COL.orange], [box(.72, .14, .57, .05), COL.cream, 0, .24, 0]],
  book: () => [[box(.7, .2, .5, .04), COL.navy], [box(.66, .16, .46, .03), COL.orange, .04, .17, 0, 0, .2], [box(.6, .14, .44, .03), COL.sage, 0, .32, 0, 0, -.15]],
  tile: () => [[box(.75, .75, .14, .1), COL.navy], [ball(.16, 1), COL.cream, 0, .08, .05], [box(.4, .07, .16, .02), COL.orange, 0, -.2, 0]],
  camera: () => [[box(.7, .5, .4, .1), COL.ink], [ring(.15, .05), COL.orange, 0, 0, .22], [disc(.14), COL.cream, 0, 0, .22], [box(.2, .14, .2, .04), COL.orange, .2, .3, 0]],
};

export class Citizen {
  constructor(d, town) {
    /* the same drawing as on the home page and the timer: a rounded square, two legs, round glasses */
    this.d = d; this.town = town; const l = this.l = { ...look(d.name), ...d.look }, skin = l.color, dark = new T.Color(skin).getHSL({}).l < .42, g = this.g = new T.Group(), up = this.up = new T.Group(), b = new Bag(), ey = 1.2; g.add(up);
    b.add(box(1.6, 1.6, 1.15, .44), skin, 0, 1.08, 0);
    if (l.glasses) { const c = new T.Color(skin), h = c.getHSL({}), rim = h.h < .09 && h.s > .5 && h.l < .72 ? COL.navy : COL.orange; for (const s of [-1, 1]) { b.add(ring(.33, .06), rim, s * .455, ey, .61); b.add(disc(.33), COL.cream, s * .455, ey, .6); b.add(box(.06, .08, .8, .02), rim, s * .81, ey + .04, .22); } b.add(box(.2, .08, .08, .03), rim, 0, ey + .06, .62); }
    up.add(b.mesh()); const ink = dark && !l.glasses ? COL.white : COL.ink; this.eyes = bagged([-1, 1].map(s => [disc(.125), ink, s * .455, 0, 0])); this.eyes.position.set(0, ey, .625); this.eyes.castShadow = false; up.add(this.eyes);
    const limb = (r, h, x, y, z) => { const p = new T.Group(); p.position.set(x, y, z); p.add(bagged([[pill(r, h), skin, 0, -h / 2, 0]])); return p; };
    this.legs = [-1, 1].map(s => limb(.115, .22, s * .34, .4, 0)); this.arms = [-1, 1].map(s => { const p = new T.Group(); p.position.set(s * 1.12, 1.1, -.1); return p; }); g.add(...this.legs); up.add(...this.arms);
    this.tool = bagged([[box(.09, .75, .09, .03), COL.cream, 0, -.6, .2], [box(.24, .24, .5, .06), COL.navy, 0, -.95, .24]]); this.tool.visible = false; this.arms[1].add(this.tool);
    this.hold = new T.Group(); this.hold.position.set(0, .72, .98); up.add(this.hold);
    this.say = new T.Sprite(balloon("smile")); this.say.position.y = 3; this.say.scale.setScalar(.001); this.say.renderOrder = 9; g.add(this.say);
    this.gem = bagged([[cyl(.36, .02, .5, 18), COL.orange]]); this.gem.castShadow = false; this.gem.position.y = 2.75; this.gem.visible = false; g.add(this.gem);
    for (const o of [g]) o.userData.who = this; this.t = Math.random() * 9; this.talk = 2 + Math.random() * 6; this.act = "stand"; this.words = ""; this.left = 0; this.path = null; this.face = 0; this.k = { walk: 0 };
  }
  /* a job: a free place in one of the islands this person works for. One time in six, a break */
  /* people stay on the islands they belong to. "*" belongs everywhere, and has the tables of the middle too */
  may(h) { return this.d.work.includes("*") || (!!h && this.d.work.includes(h.name)); }
  next(first, to) {
    if (this.mate) { const m = this.mate, h = m.spot.home; this.mate = m.mate = null; m.there(m.left); m.face = m.spot.face; this.met = this.t; if (h) h.met = this.town.time; } if (!first && !to && this.meet()) return;
    const all = this.town.spots.filter(s => (!s.who || s.who === this) && s !== this.spot && this.may(s.home) && (!to || s.home === to) && !this.town.people.some(o => o !== this && o.spot && !o.spot.move && Math.hypot(o.spot.x - s.x, o.spot.z - s.z) < 2.2)), work = all.filter(s => s.home && s.act !== "coffee"), rest = all.filter(s => !work.includes(s)); let from = work;
    if (!first && this.spot && this.spot.act !== "coffee" && Math.random() < .17 && rest.length) from = rest; if (!from.length) from = rest;
    /* every place is taken: a short break here */
    if (!from.length) {
      const p = this.g.position, h = this.town.homes.find(h => this.may(h)); if (!this.spot) for (let i = 0; i < 24; i++) { [p.x, p.z] = h ? this.town.spot(h.x + (Math.random() - .5) * (h.w - 4), h.z + h.d / 2 - 1.5 - Math.random() * 5) : this.town.spot((Math.random() - .5) * 15, 5 + Math.random() * 3); if (this.town.people.every(o => o === this || o.g.position.distanceTo(p) > 2.6)) break; }
      if (!this.spot || this.spot.talk) this.spot = { x: p.x, z: p.z, face: this.face, act: "chat", words: "On a break", home: this.spot ? this.spot.home : h }; this.there(3); return;
    }
    if (this.spot) this.spot.who = null;
    /* whoever works everywhere goes first where nobody is */
    if (!to && this.d.work.includes("*")) { const busy = new Set(this.town.people.filter(p => p !== this && p.spot).map(p => p.spot.home)), calm = from.filter(s => !busy.has(s.home)); if (calm.length && Math.random() < .75) from = calm; }
    const rooms = [...new Set(from.map(s => s.room))], room = pick(rooms), s = pick(from.filter(s => s.room === room)); s.who = this; this.spot = s; this.path = null;
    if (first) { const q = s.move ? s.move(this.t) : [s.x, s.y || 0, s.z]; this.g.position.set(q[0], q[1], q[2]); this.face = this.g.rotation.y = s.face; this.there(); this.left = 5 + Math.random() * 14; return; }
    this.go(s.x, s.z); this.act = "walk"; this.words = s.home ? "Off to " + s.home.name : "Off for a break";
    this.hold.clear(); if (s.carry && Math.random() < .6) this.hold.add(bagged(HOLD[s.carry]()));
  }
  /* sometimes the next stop is a friend who is not up high: they turn to each other and talk */
  /* down from where this one stands, if it is high, then the streets */
  go(x, z) { const p = this.g.position, a = this.town.spot(p.x, p.z), b = this.town.spot(x, z), off = p.y > .1 || Math.hypot(a[0] - p.x, a[1] - p.z) > .45; this.leap = off ? { from: [p.x, p.y, p.z], to: () => [a[0], 0, a[1]], k: 0 } : null; this.path = this.town.way(...(off ? a : [p.x, p.z]), ...b, this.d.work.length === 1 && this.d.work[0] !== "*" && this.spot ? this.spot.home : null); }
  meet(now, who) {
    if (!now && (this.t - (this.met ?? -99) < 14 || Math.random() > .62)) return false; const near = this.town.people.filter(p => p !== this && (!who || p === who) && !p.path && !p.leap && !p.mate && p.spot && p.g.position.y < 1.9 && this.may(p.spot.home) && (who || !this.town.behind(p.g.position.x, p.g.position.z))).sort((a, b) => a.g.position.distanceTo(this.g.position) - b.g.position.distanceTo(this.g.position)), p = near[Math.random() < .7 ? 0 : near.length - 1]; if (!p) return false;
    const q = p.g.position; let best = null; for (let i = 0; i < 10; i++) { const a = (this.town.yaw || 0) + PI / 2 * (i % 2 ? 1 : -1) + [0, 1, -1, 2, -2][i >> 1] * PI / 9, away = 2.45 * this.g.scale.x, x = q.x + Math.sin(a) * away, z = q.z + Math.cos(a) * away, c = this.town.cell(x, z); if (this.town.open(...c) && !this.town.behind(x, z) && Math.hypot(x, z) > 5.5 && this.town.people.every(o => o === this || o === p || Math.hypot(o.g.position.x - x, o.g.position.z - z) > 2.4 && !(o.spot && Math.hypot(o.spot.x - x, o.spot.z - z) < 2.4))) { best = { x, z, face: a + PI }; break; } } if (!best) return false;
    if (this.spot) this.spot.who = null; this.spot = { ...best, act: "talk", words: "Talking with " + p.d.name.split(" ")[0], home: p.spot.home, room: p.spot.room, talk: true }; this.mate = p; p.mate = this; this.go(best.x, best.z); this.act = "walk"; this.words = "Off to see " + p.d.name.split(" ")[0]; this.hold.clear(); return true;
  }
  there(keep) { this.hurry = false; /* the other one left before the talk */ if (this.spot.talk && !this.mate) this.spot = { ...this.spot, talk: false, act: "chat", words: "On a break" }; if (this.spot.talk) { const m = this.mate; this.act = m.act = "talk"; this.words = this.spot.words; m.words = "Talking with " + this.d.name.split(" ")[0]; m.face = Math.atan2(this.g.position.x - m.g.position.x, this.g.position.z - m.g.position.z); this.left = 11 + Math.random() * 6; this.turn = m.turn = 0; this.lead = true; m.lead = false; m.hold.clear(); this.hold.clear(); return; } this.act = this.spot.act; this.words = this.spot.words; this.left = keep > 0 ? keep + 2 : 9 + Math.random() * 13; this.talk = 1 + Math.random() * 2; this.hold.clear(); if (this.act === "film") this.hold.add(bagged(HOLD.camera())); if (this.act === "coffee") { const c = bagged([[box(.26, .3, .26, .08), COL.orange], [box(.2, .02, .2, .01), "#4a3426", 0, .15, 0]]); c.position.set(.3, .1, -.1); this.hold.add(c); } }
  step(dt) {
    this.t += dt; const p = this.g.position, t = this.t, a = this.arms, l = this.legs; let speed = 0;
    if (this.leap) {
      const j = this.leap, k = j.k = Math.min(1, j.k + dt / .62), q = j.to(); p.set(j.from[0] + (q[0] - j.from[0]) * k, j.from[1] + (q[1] - j.from[1]) * k + Math.sin(k * PI) * 1.5, j.from[2] + (q[2] - j.from[2]) * k); this.face = Math.atan2(q[0] - j.from[0], q[2] - j.from[2]); if (k === 1) { this.leap = null; if (j.up) { this.path = null; this.face = this.spot.face; this.there(); } }
    } else if (this.path) {
      let go = (this.hurry ? 6.4 : 3.4) * dt; const w0 = this.path[0]; if (w0) { let dx = w0[0] - p.x, dz = w0[1] - p.z, d = Math.hypot(dx, dz); this.face = Math.atan2(dx, dz); while (this.path.length && go >= d) { p.x = this.path[0][0]; p.z = this.path[0][1]; go -= d; this.path.shift(); if (!this.path.length) break; dx = this.path[0][0] - p.x; dz = this.path[0][1] - p.z; d = Math.hypot(dx, dz) || 1e-6; } if (this.path.length) { p.x += dx / d * go; p.z += dz / d * go; } speed = 1; }
      if (!this.path.length) { if (this.spot.move) this.leap = { from: [p.x, p.y, p.z], to: () => this.spot.move(this.t), k: 0, up: true }; else { this.path = null; this.face = this.spot.face; this.there(); } }
    } else if (this.mate && !this.spot.talk) this.left = Math.max(this.left, 1); /* a friend is coming, or is here */ else if ((this.left -= dt) < 0) this.next();
    this.k.walk += (speed - this.k.walk) * Math.min(1, dt * 9); const w = this.k.walk, rest = 1 - w, s = Math.sin(t * 11), full = this.hold.children.length > 0;
    /* at work the face stays on the side of the one who looks */ let to = this.face; if (!this.path) { const y = this.town.yaw || 0, o = Math.atan2(Math.sin(to - y), Math.cos(to - y)); to = y + Math.max(-.95, Math.min(.95, o)); } let turn = to - this.g.rotation.y; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); this.g.rotation.y += turn * Math.min(1, dt * 9); /* some places are high up, or move: a key, a lift, a block of the level */
    if (!this.path && this.spot && this.spot.move) { const talk = this.act === "talk", q = talk && this.q ? [this.q[0], this.spot.floor || this.spot.y || 0, this.q[2]] : (this.q = this.spot.move(t)), e = Math.min(1, dt * 14, 8 * dt / (Math.hypot(q[0] - p.x, q[1] - p.y, q[2] - p.z) || 1)); p.x += (q[0] - p.x) * e; p.y += (q[1] - p.y) * e; p.z += (q[2] - p.z) * e; if (!talk && q[3] !== undefined) this.face = q[3]; } else if (!this.leap) p.y += ((this.path ? 0 : this.spot && this.spot.y || 0) - p.y) * Math.min(1, dt * 9);
    l[0].rotation.x = s * .75 * w; l[1].rotation.x = -s * .75 * w; const u = this.up; u.position.set(0, Math.abs(Math.cos(t * 11)) * .1 * w, 0); u.rotation.set(0, 0, s * .055 * w); u.scale.set(1, 1, 1);
    let L = [-s * .7 * w, 0, -.28], R = [s * .7 * w, 0, .28]; if (full && (w > .4 || this.act === "film")) { L = [-1.25, 0, .22]; R = [-1.25, 0, -.22]; }
    if (rest > .5) { const e = Math.sin(t * 2.2), act = this.act;
      if (act === "type") { L = [-1.12 + Math.sin(t * 17) * .16, 0, .16]; R = [-1.12 + Math.sin(t * 17 + 2.4) * .16, 0, -.16]; u.rotation.z = Math.sin(t * 1.1) * .03; u.rotation.x = .06; u.position.y = Math.sin(t * 8.5) * .012; }
      else if (act === "build") { const h = t * 1.25 % 1, k = h < .6 ? h / .6 : 1 - (h - .6) / .14, up1 = Math.max(0, Math.min(1, k)); R = [-1 - up1 * 1.5, 0, 0]; L = [-.5, 0, -.1]; u.rotation.x = .16 - up1 * .2; if (h > .72 && h < .8) u.scale.set(1.03, .97, 1.03); }
      else if (act === "pack") { L = [-1.1 + Math.sin(t * 5) * .4, 0, .3]; R = [-1.1 - Math.sin(t * 5) * .4, 0, -.3]; u.rotation.y = Math.sin(t * 2.5) * .22; u.rotation.x = .1; }
      else if (act === "sort") { const h = t * .9 % 1, k = Math.sin(Math.min(1, h * 1.6) * PI); R = [-.9 - k * 1.9, 0, -.1]; L = [-1 + Math.sin(t * 4) * .15, 0, .25]; u.rotation.x = .1 - k * .2; u.position.y = k * .07; }
      else if (act === "dance") { const b = Math.sin(t * 6), c = Math.sin(t * 3); L = [-.4, 0, -1.5 - b * .7]; R = [-.4, 0, 1.5 - b * .7]; u.rotation.z = c * .16; u.rotation.y = Math.sin(t * 1.5) * .5; u.position.y = Math.abs(b) * .24; u.position.x = c * .14; l[0].rotation.x = Math.max(0, b) * -.6; l[1].rotation.x = Math.max(0, -b) * -.6; u.scale.set(1 + (1 - Math.abs(b)) * .05, 1 - (1 - Math.abs(b)) * .07, 1); }
      else if (act === "hop" || act === "play") { const air = p.y - (this.spot.floor || 0), k = Math.max(0, Math.min(1, air * 1.6)); L = [-.2 - k * .5, 0, -.35 - k * 1.7]; R = [-.2 - k * .5, 0, .35 + k * 1.7]; u.scale.set(1 + (1 - k) * .05, .93 + k * .1, 1 + (1 - k) * .05); l[0].rotation.x = -k * .5; l[1].rotation.x = k * .5; }
      else if (act === "talk") { const me = this.speaks(), b = Math.abs(Math.sin(t * 7)); u.position.y = me ? b * .13 : 0; u.rotation.z = me ? Math.sin(t * 7) * .06 : Math.sin(t * 2) * .02; u.scale.set(1, 1 + (me ? (b - .5) * .05 : e * .012), 1); }
      else if (act === "film") u.rotation.y = e * .1;
      else if (act === "coffee") { const h = t % 5, k = h < 1.4 ? Math.sin(h / 1.4 * PI) : 0; R = [-1.2 - k * .5, 0, -.12]; this.hold.position.y = .72 + k * .34; u.rotation.x = -k * .1; u.scale.y = 1 + e * .012; }
      else u.scale.y = 1 + e * .012; }
    if (this.act !== "coffee") this.hold.position.y = .72;
    [L, R].forEach((r, i) => { const o = a[i].rotation, k = Math.min(1, dt * 16); o.x += (r[0] - o.x) * k; o.z += (r[2] - o.z) * k; });
    this.tool.visible = this.act === "build" && rest > .5; this.eyes.scale.y = t % 3.7 < .13 ? .12 : 1;
    /* the pupils: ahead on a walk, here and there at work */
    const ex = w > .5 ? 0 : this.act === "talk" ? Math.sin(t * .9) * .04 : [0, .11, -.1, .04][Math.floor(t / 2.3) % 4], ez = w > .5 || this.act === "talk" ? 0 : [-.07, 0, -.05, .06][Math.floor(t / 2.3) % 4], ek = Math.min(1, dt * 9); this.eyes.position.x += (ex - this.eyes.position.x) * ek; this.eyes.position.y += (1.2 + ez - this.eyes.position.y) * ek;
    /* two friends talk one after the other. Alone, a balloon says now and then what it is about */
    if (this.act === "talk" && rest > .5) { const k = this.speaks(); if (k && !this.talking) this.say.material = balloon(this.line()); this.talking = k; this.talk = 5; }
    else { this.talk -= dt; if (this.talk < 0) { if (this.talking) { this.talking = false; this.talk = 9 + Math.random() * 14; } else if (rest > .5 && TALK[this.act]) { this.talking = true; this.talk = 2.4; this.say.material = balloon(pick(TALK[this.act])); } else this.talk = 1; } if (w > .5) this.talking = false; }
    /* a balloon keeps a size that can be read from far */
    /* from far the people are a little bigger too */
    const far = this.town.far || .06, S = Math.max(1.25, Math.min(1.6, 24 * far)); this.g.scale.setScalar(S); const big = Math.max(1.35, Math.min(4, 36 * far / S)), z = this.say.scale.y + ((this.talking ? big : .001) - this.say.scale.y) * Math.min(1, dt * 12); this.say.scale.set(z * (this.say.material.wide || 1), z, 1); this.say.position.y = 1.95 + z / 2 + (this.gem.visible ? .95 : 0) + Math.sin(t * 3) * .05; this.say.visible = z > .05;
    this.gem.position.y = 2.4 + Math.abs(Math.sin(t * 3)) * .3;
  }
  /* whose turn it is, and what to say */
  speaks() { return this.mate && (Math.floor(this.t0() / 2.1) % 2 === 0) === !!this.lead; }
  t0() { return (this.lead ? this : this.mate).left; }
  line() { const kind = this.spot && this.spot.room && this.spot.room.kind, l = kind && LINES[kind] && Math.random() < .5 ? LINES[kind] : LINES[""]; let x; do x = pick(l); while (x === this.said && l.length > 1); this.said = x; return "say " + x; }
}
