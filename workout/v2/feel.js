/* feel.js: the first screen of /workout/v2. One question, three answers, and each one bends the line its own way.

   STORYBOARD, in ms, on a phone. Focal point in brackets. There each word has its own line; on a laptop they share one,
   and land in the same order: 250, 400, 1050.
      0  [line]   It draws itself from the middle out, or it is the line of the other page, coming to rest.
     20  [Hard]   The words fall. Hard lands first, black, from 300 to 420. The line sinks and stays down.
    250  [Right]  It lands from 510 to 610 and stops dead. The line is flat under it at once.
    430  [Easy]   Thin, it brakes past the question and comes down like a feather until 960. The line rises to carry it.
   3200  Still. The loop stops.
   The hand: a press loads the line, the release answers with the weight of the next session.
   Easy    flies out through the top; its number floats down.
   Right   one clean rep: up, over, flat.
   Hard    fights its way up until the line is flat, shakes, gives way, and the number comes out of the crash. */

import { Stage, Line, Body, set, pack, glyph, clamp, mix, calm, short, plucks, press, hint, scrolls, leaves, arrive, give } from '/workout/land.js';

const $ = id => document.getElementById(id), land = $('land'), say = $('say'), { exp, max, min, sin, cos } = Math;
const st = new Stage(land); st.small = [document.querySelector('.top'), land.querySelector('.land-f'), land.querySelector('.land-q')];
const WORDS = [
  { id: 'easy',  k: -.02, peak: .3,   m: .02, stick: 16, still: 6,   lift: 9, press: 5,   dip: .5,  back: 5 },
  { id: 'right', k: .4,   peak: .75,  m: .05, stick: 99, still: 30,  lift: 1, press: 2.4, dip: .3,  back: 3.8 },
  { id: 'hard',  k: 1,    peak: 1.18, m: .21, stick: 7,  still: 13, lift: 0, press: .9,  dip: .22, back: 4.6 },
].map((o, n) => Object.assign(o, { n, btn: $(o.id), tag: $(o.id).nextElementSibling, word: $(o.id).textContent, text: '', row: [], on: false, until: 0, ty: 0, tv: 0, turn: 0 }));
const [easy, right, hard] = WORDS, lines = WORDS.map(() => new Line());
let q = null, intro = true, held = null, opening = false, buzz = 0, last = -1, idle = 0;

/* how a text stands on its line: one size for the three words, edge to edge on a phone; a longer number shrinks to fit */
let fs = 0, roof = 0;
function size(o, text) {
  const s = set(text, clamp(o.k)), { W, port } = st, room = port ? (W - 20) * .95 : W * (o.n ? .32 : .28), f = min(fs, room / (s.r - s.l)), mid = (s.l + s.r) / 2, w = [...text].map(ch => mix(...glyph(ch).w, clamp(o.k)));
  return { fs: f, x: s.x.map(x => o.x + (x - mid) * f), w, left: o.x + (s.l - mid) * f };
}
const dress = (o, b, j, s) => { b.to = s.fs; b.tx = s.x[j]; b.hw = max(.1, s.w[j] * .34) * s.fs; b.m = o.m * o.word.length / s.w.length; };
function make(o, ch, j, s) {
  const b = new Body(o.line, ch, { o, j, rest: o.k, peak: o.peak, stick: o.stick, still: o.still, lift: o.lift, bed: o.n === 1 ? 900 : 0, vmax: 3 * st.H, hit });
  dress(o, b, j, s); b.fs = b.to; b.x = b.hx = b.tx; return b;
}
const enter = (b, y, vy) => { b.y = y; b.vy = vy; b.off = 1; b.here = true; st.bodies.push(b); };
const drop = b => { const i = st.bodies.indexOf(b); if (i >= 0) st.bodies.splice(i, 1); };
/* a feather: the air takes it once it is past the question */
const feather = (b, y = -1e9) => { b.soft = y; };

/* the free height, from under the question to above the foot, goes to the words first; the rest is air, in equal parts */
function layout() {
  const { W, H, port } = st, top = $('ask').offsetTop + $('ask').offsetHeight, foot = land.querySelector('.land-f').offsetTop, tag = parseFloat(getComputedStyle(easy.tag).fontSize) * 1.2 + (port ? 14 : 24);
  let free = foot - top - (port ? .1 * H + 3 * tag : .25 * H + tag - 36); roof = top; fs = max(36, port ? min((W - 20) * .95 / 2.33, (free - 40) / 2.1, .19 * H) : min(.126 * W, (free - 20) / .7, .4 * H));
  const c = .7 * fs, air = max(0, (free - 3 * c) / 4), y = port ? [0, 1, 2].map(i => top + .056 * H + (i + 1) * (air + c) + i * tag) : [max(top + 10 + .1 * H + c, min(.55 * H, foot - .15 * H - tag - 10))];
  st.lines = port ? lines : lines.slice(0, 1); const thick = port ? 4 : clamp(H / 180, 3, 7);
  const wide = WORDS.map(o => { const s = set(o.word, clamp(o.k)); return (s.r - s.l) * fs; }), gap = W - wide[0] - wide[1] - wide[2]; let x = gap * .22;
  WORDS.forEach((o, i) => { o.x = port ? W / 2 : x + wide[i] / 2; x += wide[i] + gap * [.33, .25][i]; o.line = st.lines[port ? i : 0]; });
  st.lines.forEach((l, i) => {
    const len = (port ? 1.3 : 1.12) * W, cx = port ? W / 2 : hard.x, sag = (port ? .085 : .15) * H, hw = wide[2] / 2;
    l.thick = thick; l.tune({ x0: (W - len) / 2, len, y: y[i] - (i === 2 ? .041 * H : 0), sag, g: st.G, mass: port ? .4 : .6, k0: port ? 0 : 7, bend: .0003, c0: port ? [12, 9, 3][i] : 3, c1: .07, loads: [-.75, -.25, .25, .75].map(v => [cx + v * hw, .25]) });
  });
  WORDS.forEach((o, i) => {
    const s = size(o, o.text || o.word); o.row.forEach((b, j) => { b.line = o.line; dress(o, b, j, s); }); o.left = s.left;
    o.btn.style.cssText = port ? `left:0;width:${W}px;top:${y[i] - c - (i ? 0 : .056 * H)}px;height:${c + tag}px` : `left:${i / 3 * W}px;width:${W / 3}px;top:${y[0] - c - .1 * H}px;height:${c + .25 * H + tag}px`;
  });
  st.ready = true;
}

const target = o => String(q.next[o.id]);
const then = () => q.taper ? 'taper' : `next ${q.lift.toLowerCase()}`, name = o => o.btn.setAttribute('aria-label', `${o.word}: ${target(o)} kg, ${then()}`);
/* what an answer adds. The taper is lighter whatever the answer: then it is the weight itself */
const by = o => { if (q.taper) return `${target(o)} kg`; const d = Math.round((q.next[o.id] - q.kg) * 100) / 100; return d ? `${d > 0 ? '+' : '\u2212'}${Math.abs(d)} kg` : 'same weight'; };
function words(o) {
  o.tag.textContent = o.on ? `kg, ${then()}` : by(o); o.tag.classList.add('on'); o.tw = o.tag.offsetWidth; o.left = size(o, o.text).left;
  o.btn.setAttribute('aria-pressed', o.on); name(o);
}

/* the row takes another text: the old letters go, the new ones come. How is up to each word */
function retext(o, text, each) { const s = size(o, text), old = o.row; o.text = text; o.row = [...text].map((ch, j) => { const b = make(o, ch, j, s); each(b, j); return b; }); return old; }

function answer(o, on) {
  if (o.on === on) return; o.on = on; o.until = on ? st.t + o.back : 0;
  /* one thing at a time: the last answer turns back into its word once this one is on its way */
  for (const p of WORDS) if (on && p !== o && p.on) { if (calm.matches) p.on = false; else { const n = p.turn; st.after(420, () => p.turn === n && answer(p, false)); } }
  const text = on ? target(o) : o.word; if (on) say.textContent = `${then().replace(/^./, c => c.toUpperCase())}: ${text} kg`;
  if (calm.matches) return pose();
  const n = ++o.turn, later = (ms, f) => st.after(ms, () => o.turn === n && f()), { H, port } = st;
  o.tag.classList.remove('on'); o.due = o === easy; o.row.forEach(b => { b.load = 0; });
  if (o === easy) { /* out through the top, and the new one floats down */
    o.row.forEach((b, j) => st.after(j * 18, () => b.leave((port ? 3 : 3.8) * H, .045)));
    retext(o, text, (b, j) => later(210 + j * 42, () => { enter(b, -.02 * H, 1.7 * H); feather(b, .1 * H + .55 * fs); }));
  }
  if (o === right) { /* one clean rep, and over like a board: the letters on one side, the number on the other */
    const T = port ? .25 : .3, top = o.line.y - (port ? .07 : .17) * H; o.row.forEach(b => { b.load = 2.4; });
    later(110, () => o.row.forEach(b => { b.hop(top, .07); b.turn(b.ch, T, 0); }));
    later(110 + 70 + T * 500, () => { const a = o.row[0], old = retext(o, text, b => { enter(b, a.y, a.vy); b.air = a.air; b.ink = a.ink; b.sl = a.sl; b.spin = { next: null, time: T, roll: 0, p: .5 }; }); old.forEach(drop); o.due = true; });
  }
  if (o === hard) { /* a failed rep: up, slower and slower, a shake at the top, and it gives way */
    const fall = () => o.row.forEach(b => { b.off = 0; b.free = false; b.load = 3; b.vy = .42 * H; b.cv = 26; });
    if (on) { o.row.forEach(b => { b.load = .8; b.strain = 1; });
      later(120, () => o.row.forEach((b, j) => { const up = b.y - o.line.y; b.toss(0, .66, t => up * 5.6 * (t < .6 ? (1 - t / .6) ** 1.3 : 0) + H * .12 * sin(t * 60 + j * 1.9) * (.3 + t)); }));
      later(790, fall); later(860, () => crash(o, text));
    } else { o.row.forEach(b => { b.load = 1.2; }); later(120, () => o.row.forEach(b => b.hop(b.y - .05 * H, .07))); later(330, fall); later(400, () => crash(o, text)); }
  }
}
/* flat under its own weight, then the number stands up */
function crash(o, text) {
  const y = o.row.reduce((s, b) => s + b.y - o.line.at(b.x), 0) / o.row.length, vy = o.row[0].vy, old = retext(o, text, b => { enter(b, o.line.at(b.x) + y, vy); b.off = 0; b.on = [1, 1, 1]; b.ink = 1.15; b.crush = 1; b.load = 0; }); old.forEach(drop);
  st.hold(110, .22); boom(1.6); o.due = false; words(o);
}

/* Hard is felt everywhere: the small words jump, the other lines shiver, and Easy is light enough to fly off */
function boom(p) {
  st.jolt(p * 130); if (st.t < last + .5) return; last = st.t;
  if (st.port) for (const l of lines.slice(0, 2)) l.kick(st.W * .5, st.H * .22 * p, st.W * .12);
  st.after(st.port ? 40 : 110, () => { if (!easy.row.some(b => b.off || b.up || b.out)) easy.row.forEach((b, i, a) => st.after((st.port ? i : a.length - 1 - i) * 30, () => { if (!b.off && !b.out) { b.toss(st.H * .2 * p, .04); feather(b); } })); });   // the whole word, or none of it
}
function hit(b, v) {
  const p = v / st.H, o = b.o; b.g = 1; b.drag = 0; if (o === hard && p > .6) boom(p * .8);
  if (buzz) { navigator.vibrate?.([10, 16, 25][o.n]); buzz = 0; }
}

/* no motion: the same states, at once */
function pose() {
  st.score.length = 0; st.bodies.length = 0; opening = st.live = false; held = null;
  for (const l of st.lines) l.open = 1;
  for (const o of WORDS) { o.turn++; retext(o, o.on ? target(o) : o.word, b => { b.here = true; b.off = 0; b.y = o.line.at(b.x); st.bodies.push(b); }); }
  for (let k = 0; k < 2; k++) { st.settle(); for (const o of WORDS) { pack(o.row, 0); o.row.forEach(b => { b.y = o.line.at(b.x); }); } }
  for (const o of WORDS) { words(o); o.ty = under(o); o.tv = 0; } st.draw();
}

/* the hand. In the intro a word takes a press once it stands: a finger that scrolls over the fall changes nothing */
plucks(st, () => !held && !calm.matches);
for (const o of WORDS) press(o.btn, () => {
  if (calm.matches || !st.ready || held || intro && o.row.some(b => !b.here || b.off)) return; intro = false; held = { o, t: 0 }; st.live = true; o.row.forEach(b => { b.load = o.press; if (!b.off) b.vy += st.H * o.dip; }); st.wake();
}, ok => {
  if (calm.matches) { if (ok) answer(o, !o.on); return; }
  if (held?.o !== o || held.out) return; const h = held; h.out = true;
  st.after(max(0, .09 - h.t) * 1000, () => { held = null; st.live = false; o.row.forEach(b => { b.load = 0; }); if (ok) { buzz = 1; answer(o, !o.on); } });
}, e => { const was = o.over; o.over = !!e; if (e && !was && !held && !calm.matches) { o.row.forEach(b => { if (!b.off) b.vy += st.H * [.5, 1.8, .4][o.n]; }); st.wake(); } });
scrolls(st); leaves(st, () => st.lines[st.port ? 1 : 0], () => pose());

/* the words under a line stay clear of it on their whole width */
const under = o => max(...[0, .25, .5, .75, 1].map(k => o.line.at((o.left ?? o.x) + k * (o.tw || 60))));
st.each = dt => {
  if (opening) { opening = false; for (const l of st.lines) if (l.open < 1) { l.open = 1 - (1 - clamp((st.t - l.from) / .34)) ** 4; opening = true; } }
  if (held && !held.out) held.t += dt;
  for (const o of WORDS) {
    if (o.on && !held && st.t > o.until) answer(o, false);
    for (const b of o.row) if (b.here) {
      if (b.soft != null && b.y > b.soft) { b.soft = null; b.g = .2; b.drag = 3.2; b.vy = min(b.vy, .62 * st.H); }
      b.fs += (b.to - b.fs) * (1 - exp(-dt / .07)); b.hx += (b.tx - b.hx) * (1 - exp(-dt / .07));
      const up = b.off ? clamp((o.line.at(b.x) - b.y) / (st.H * .12)) : 0, grind = b.up?.f && b.up.go;
      b.sway = b.drag ? cos(st.t * 3.6 + b.j * .35) * up * .09 * b.fs : 0;
      b.shake = grind ? sin(st.t * 170 + b.j * 2.2) * .022 * (1.25 - b.up.t / b.up.of) : b.drag ? sin(st.t * 3.6 + b.j * .35) * up * .2 : 0;
    }
    pack(o.row.filter(b => b.here), dt, o === hard ? .04 : .03, st.port ? st.W : 0, 6);
    if (o.due && o.row.every(b => b.here && !b.off && !b.up)) { o.due = false; words(o); }   // the words under the line change with the last landing, never before
    const y = under(o), h = short(dt); if (!o.ty) o.ty = y; o.tv += (-700 * (o.ty - y) - 24 * o.tv) * h; o.ty += o.tv * h;
  }
  for (const b of [...st.bodies]) if (b.out && b.y < 0) drop(b);
};
st.paint = () => { for (const o of WORDS) o.tag.style.transform = `translate(${(o.left ?? o.x).toFixed(1)}px, ${(max(o.ty, under(o) - 4) + (st.port ? 14 : 24)).toFixed(1)}px)`; };
/* an answer goes back to its word after a while, even when the loop sleeps */
st.rest = () => { clearTimeout(idle); const o = WORDS.find(o => o.on); if (o) idle = setTimeout(() => { if (!st.on) answer(o, false); }, max(60, (o.until - st.t) * 1000)); };

function play() {
  st.fit(); const from = arrive(); layout();
  if (calm.matches) { intro = false; return pose(); }
  const { H, port } = st, mine = port ? 1 : 0; opening = true;
  st.lines.forEach((l, i) => { if (from && i === mine) return give(l, from, H); l.open = 0; l.from = port ? [.62, .36, 0][i] : 0; });
  const fall = (o, wait, gap, y, vy, soft) => (o.due = true) && retext(o, o.word, (b, j) => st.after(wait + j * gap, () => { enter(b, y * H, vy * H); if (soft) feather(b, .1 * H + .6 * fs); }));
  fall(hard, 20, 30, -.02, port ? 1.9 : 1.7); fall(right, port ? 250 : 150, 24, -.02, 1.3); fall(easy, port ? 430 : 330, 62, -.02, 1.5, true);
  st.after(3000, () => { intro = false; });
  /* the hop, one word after the other. On a small phone Easy hops lower: its E stays under the question */
  hint(5600, () => { const { H, port } = st, E = easy.row[0], v = port ? [.26, .3, .36] : [.5, .5, .45]; v[0] = min(v[0], 1.35 * Math.sqrt(max(3, E.line.at(E.x) - .74 * E.fs - roof - 6) / H));
    WORDS.forEach((o, k) => o.row.forEach((b, i) => st.after(k * 170 + i * 40, () => { b.toss(H * v[k], .07); if (!k) feather(b); }))); });
}

/* the question: a lift, its weight in the next session, and the weight after it for each answer. `when` says it is not this
   week's, `taper` that the session after is the light one. Called again when the log changes */
export function ask(next) {
  if (JSON.stringify(next) === JSON.stringify(q)) return; const first = !q, box = $('ask'), h = box.offsetHeight; q = next;
  box.innerHTML = `<b>${q.lift} ${q.kg} kg${q.when || ''}.</b> <span>How will it feel?</span>`; WORDS.forEach(name);
  if (first) { land.classList.add('on'); play(); new ResizeObserver(resize).observe(land); return; }
  /* the three words stand there already: only what hangs under them changes */
  if (box.offsetHeight === h && WORDS.every(o => !o.on && o.row.every(b => b.here && !b.off && !b.up))) { for (const o of WORDS) { words(o); o.ty = under(o); } st.draw(); return; }
  intro = false; for (const o of WORDS) o.on = false; layout(); pose();
}
/* another size: the lines and the type take it with them, and swing into place */
function resize() {
  const { W, H, port } = st; if (!st.fit()) return;
  if (port !== st.port) { for (const o of WORDS) o.on = false; for (const l of lines) l.q.fill(0), l.v.fill(0), l.ly = null; layout(); intro = false; return pose(); }
  st.scale(st.W / W, st.H / H); layout(); WORDS.forEach(o => o.row.forEach(b => { b.fs = b.to; if (!b.here) b.x = b.hx = b.tx; })); if (calm.matches || !intro && WORDS.some(o => !o.tag.classList.contains('on'))) pose(); else { st.draw(); st.wake(); }
}
