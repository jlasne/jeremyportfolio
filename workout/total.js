/* total.js: the first screen of /workout. My estimated total stands on a line, and the line knows how heavy it is.

   STORYBOARD, in ms. Focal point in brackets.
      0  [line]   It draws itself from the middle to both edges, or comes from the other page in the shape it had.
     20  [392.5]  Week 1 falls in, one character every 40 ms, thin: nothing carries it yet. First hit at 250.
    450  Hold. "Week 1" under the line.
   1150  [dip]    The line winds up, 170 ms.
   1320  [throw]  It throws the number. What changes leaves through the top; the 9 rolls over into a 6, the 2 hops.
   2100  [462]    The 4 comes down last and hits hardest: the time holds for 100 ms, the small words jump, "+69.5 kg".
                  On a phone, 2200.
   4200  Still. The loop stops.
   The hand: a tap goes one step on, back to week 1, then up again, heavier every time. A longer press throws higher.
   A mouse plays the digits like a piano. In the first second, a tap throws this week's total at once. */

import { Stage, Line, Body, set, pack, glyph, clamp, mix, calm, short, plucks, press, hint, scrolls, leaves, arrive, give } from '/workout/land.js';

const $ = id => document.getElementById(id), land = $('land'), num = $('num'), cap = $('cap'), lab = $('lab'), say = $('say');
const st = new Stage(land), line = new Line(), { exp, max, min } = Math;
st.lines.push(line); st.small = [document.querySelector('.top'), land.querySelector('.land-f')];

let steps = [], now = 0, text = '', row = [], due = true, mine = false, busy = false, again = false, held = null, buzz = 0, capY = 0, capV = 0, capW = 60, opening = 0, last = 0, over = -1;   // due: this week's total has not come yet; mine: a hand has touched it
const heavy = i => { const a = steps[0].kg, b = steps[steps.length - 1].kg; return b > a ? clamp((steps[i].kg - a) / (b - a)) : 1; };   // 0 at week 1, 1 today
const ink = i => mix(.2, 1, heavy(i) ** .8);

/* how a total stands. On a phone: edge to edge, measured in the bowl of the line. On a laptop: the digits take half of
   the height */
function size(i) {
  const { W, H, port } = st, t = String(steps[i].kg), k = ink(i), s = set(t, 1), q = port ? set(t, 1, .03, -.025, .18 * H / W) : s, edge = port ? 10 : max(40, W * .05), fs = min((W - 2 * edge) / (q.r - q.l), (port ? .9 : .655) * H), mid = (q.l + q.r) / 2 + s.x.reduce((a, x, j) => a + x - q.x[j], 0) / t.length;
  const w = [...t].map(ch => mix(...glyph(ch).w, k)), all = w.reduce((a, b) => a + b);
  return { t, k, fs, edge, x: s.x.map(x => W / 2 + (x - mid) * fs), w, m: w.map(v => v / all * mix(.55, 1, heavy(i))) };
}
const dress = (b, j, s) => { b.rest = s.k; b.m = s.m[j]; b.to = s.fs; b.tx = s.x[j]; b.hw = max(.1, s.w[j] * .37) * s.fs; b.still = mix(6, 3.4, s.k); };
function make(ch, j, s) { const b = new Body(line, ch, { stick: 6, lean: .2, wait: 0, vmax: (st.port ? 2.6 : 3.3) * st.H, hit }); dress(b, j, s); b.fs = b.to; b.x = b.hx = b.tx; return b; }
const enter = (b, y, vy) => { b.y = y * st.H; b.vy = vy * st.H; b.off = 1; b.here = true; st.bodies.push(b); };
const drop = b => { const i = st.bodies.indexOf(b); if (i >= 0) st.bodies.splice(i, 1); };

/* the line is made for this week's total: the heaviest number bends it to its mark */
function tune() {
  const { W, H, port } = st, best = size(steps.length - 1), sag = (port ? .115 : .105) * H, len = (port ? 1.3 : 1.12) * W, base = (port ? .6 : .7) * H, top = base - .78 * best.fs - .5 * sag;
  line.thick = port ? 4 : clamp(H / 180, 3, 7);
  line.tune({ x0: (W - len) / 2, len, y: base - sag, sag, g: st.G, mass: .4, k0: 0, bend: .0002, c0: 3, c1: .07, loads: best.x.flatMap((x, j) => [-.22, .22].map(v => [x + v * best.fs, best.m[j] / 2])) });
  num.style.cssText = `top:${top}px;height:${min(base + (port ? 38 : 46) + 1.2 * parseFloat(getComputedStyle(cap).fontSize), st.small[1].offsetTop) - top}px`;   // the number and the words under it
}
function layout() { tune(); const s = size(now); row.forEach((b, j) => { dress(b, j, s); b.vmax = (st.port ? 2.6 : 3.3) * st.H; }); st.ready = true; }

/* which characters stay from one number to the next: the longest run in order, a 9 counts as a 6 turned over */
const same = (a, b) => a === b || a + b === '69' || a + b === '96';
function keepers(a, b) {
  const n = a.length, m = b.length, L = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0)), out = Array(m).fill(-1);
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = same(a[i], b[j]) ? L[i + 1][j + 1] + 1 : max(L[i + 1][j], L[i][j + 1]);
  for (let i = 0, j = 0; i < n && j < m;) if (same(a[i], b[j])) out[j++] = i++; else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++;
  return out;
}

/* the line throws the number, it lands as step i */
function go(i, near = null, more = 1) {
  if (busy) return; due = false; last = 0;
  const s = size(i), old = row, keep = keepers(text, s.t), air = st.port ? .3 * st.H : max(.12 * st.H, .66 * st.H - .7 * s.fs); now = i; text = s.t; busy = true;
  /* what leaves goes first, and out through the top; what stays hops; what is new comes down last, the heaviest hit */
  const base = (st.port ? .6 : .7) * st.H, fresh = keep.filter(o => o < 0).length; let came = 0;
  old.forEach((b, j) => { if (!keep.includes(j)) b.leave((b.ch === '.' ? 5.4 : 4.3) * st.H, .07); });
  if (keep.some(o => o < 0)) cap.classList.remove('on');
  row = [...s.t].map((ch, j) => {
    const o = keep[j];
    if (o >= 0) { const b = old[o], roll = b.ch !== ch; st.after(o * 14, () => { dress(b, j, s); b.wait = .11; b.hop(base - air * (roll ? 1.15 : .85) * more * (near ? .8 + .2 * near[o] : 1), .085); if (roll) { b.turn(ch, .5, 1); b.dodge = fresh > 1 ? 0 : .2 * s.fs; } }); return b; }
    const b = make(ch, j, s); st.after((fresh > 1 ? 300 : st.port ? 640 : 560) + 80 * came++, () => enter(b, -.02, st.port ? 1.9 : 2.5)); return b;
  });
}
const done = () => row.every(b => b.here && !b.off && !b.up);
const next = () => due ? steps.length - 1 : (now + 1) % steps.length;
function words(i, loud) {
  const s = steps[i], by = Math.round((s.kg - steps[0].kg) * 2) / 2;
  cap.textContent = by ? `+${by} kg since week ${steps[0].w}` : `Week ${s.w}`; lab.textContent = `Estimated 5-lift total, week ${s.w}`;
  num.setAttribute('aria-label', `${s.kg} kg, estimated 5-lift total, week ${s.w}. Show week ${steps[next()].w}`); if (loud) say.textContent = `Week ${s.w}: ${s.kg} kg`;
  cap.classList.add('on'); capW = cap.offsetWidth / 2;
}
/* a landing shakes the small words. The last one closes the move, as hard as its hardest hit: the words change with it,
   never before */
function hit(b, v) { const p = v / st.H; last = max(last, p); if (p > .5) st.jolt(clamp(p * 30, 0, 90)); }
function close() {
  if (busy && last > .8) { st.hold(80 * heavy(now) + 20, .35); st.jolt(260 * heavy(now)); capV += st.H * .5 * last; }
  if (busy && buzz) { navigator.vibrate?.(Math.round(clamp(last * 9, 10, 25))); buzz = 0; }
  words(now, busy && mine); busy = false; if (again) { again = false; st.after(90, () => go(next())); }
}

/* no motion: the same states, at once */
function pose(i = due ? steps.length - 1 : now) {
  now = i; due = false; const s = size(i); text = s.t; st.score.length = 0; st.bodies.length = 0; busy = again = st.live = false; held = null; line.open = 1; opening = 0;
  row = [...s.t].map((ch, j) => { const b = make(ch, j, s); b.here = true; b.off = 0; b.y = line.at(b.x); st.bodies.push(b); return b; });
  for (let k = 0; k < 3; k++) { st.settle(); pack(row, 0, .03, st.port ? st.W : 0, s.edge); row.forEach(b => { b.y = line.at(b.x); }); }
  words(i, mine); capY = under(); capV = 0; st.draw();
}

/* the hand. The first number falls in and the first throw flies on their own: a finger that scrolls there changes nothing */
const at = plucks(st, () => !held && !calm.matches);
press(num, e => {
  if (calm.matches || !st.ready || held || !mine && (busy || due && !done())) return;
  if (!mine) { mine = true; st.score.length = 0; } say.textContent = ''; if (busy) return;
  const x = e ? at(e).x : st.W / 2, d = row.map(b => exp(-(((b.x - x) / (b.fs * .75)) ** 2))), all = d.reduce((a, b) => a + b);
  held = { t: 0, near: d.map(v => v * d.length / all) }; row.forEach((b, j) => { if (!b.off) b.vy += st.H * .5 * held.near[j]; }); st.live = true; st.wake();
}, ok => {
  if (calm.matches) { if (ok) { mine = true; pose(next()); } return; }
  if (!held || held.out) { if (ok && mine && (held || busy)) again = true; return; }
  const h = held; h.out = true;
  st.after(max(0, .12 - h.t) * 1000, () => { held = null; st.live = false; row.forEach(b => { b.load = b.shake = 0; }); if (ok || due) { buzz = ok; go(next(), h.near, 1 + .5 * clamp((h.t - .16) / 1.1)); } });
}, e => {
  /* a mouse plays the digits like a piano: each one gives under it, in turn */
  if (!e) { over = -1; return; } if (held || busy || calm.matches || !row.length) return;
  const x = at(e).x, j = row.reduce((k, b, i) => Math.abs(b.x - x) < Math.abs(row[k].x - x) ? i : k, 0); if (j === over) return; over = j;
  if (!row[j].off) { row[j].vy += st.H * .6; st.wake(); }
});
scrolls(st); leaves(st, () => line, () => pose());

st.each = dt => {
  if (opening) { line.open = 1 - (1 - clamp((st.t - opening) / .34)) ** 4; if (line.open >= 1) opening = 0; }
  if (held && !held.out) { held.t += dt; const p = 1 - exp(-held.t / .42); row.forEach((b, j) => { b.load = (.4 + 1.6 * p) * held.near[j]; b.shake = held.t > .75 ? Math.sin(st.t * 95 + j * 2) * .0035 : 0; }); }
  for (const b of [...st.bodies]) { if (b.out && b.y < 0) { drop(b); continue; } if (!b.out) { b.fs += (b.to - b.fs) * (1 - exp(-dt / .07)); if ((b.wait -= dt) > 0) continue; b.hx += (b.tx - (b.spin?.roll ? b.dodge : 0) - b.hx) * (1 - exp(-dt / .08)); } }
  pack(row.filter(b => b.here), dt, .03, st.port ? st.W : 0, 10);
  if ((busy || !cap.classList.contains('on')) && row.length && done()) close();
  const y = under(), h = short(dt); capV += (-700 * (capY - y) - 24 * capV) * h; capY += capV * h;
};
/* the words hang under the line, clear of it on their whole width */
const under = () => max(...[-1, -.5, 0, .5, 1].map(k => line.at(st.W / 2 + k * capW)));
st.paint = () => { cap.style.transform = `translate(${st.W / 2}px, ${(max(capY, under() - 4) + (st.port ? 22 : 30)).toFixed(1)}px) translateX(-50%)`; };

function play() {
  st.fit(); const from = arrive(); layout();
  if (calm.matches) return pose();
  if (from) give(line, from, st.H); else { line.open = 0; opening = 1e-6; }
  capY = under(); now = 0; const s = size(0); text = s.t;
  row = [...s.t].map((ch, j) => { const b = make(ch, j, s); st.after(20 + j * 40, () => enter(b, -.02, 1.5)); return b; });
  st.after(1150, () => { if (steps.length > 1) row.forEach(b => { b.load = 1.6; }); }); st.after(1320, () => { if (steps.length > 1) go(steps.length - 1); });
  hint(5200, () => busy || row.forEach((b, j) => st.after(j * 90, () => b.toss(st.H * .6, .08))));
}

/* the totals, week by week; weeks that did not move are one step. Called again when the log answers */
export function total(list) {
  const seen = list.filter((s, i) => !i || s.kg !== list[i - 1].kg), end = seen.length - 1; if (end < 0 || JSON.stringify(seen) === JSON.stringify(steps)) return;
  if (!steps.length) { steps = seen; land.classList.add('on'); play(); new ResizeObserver(resize).observe(land); return; }
  /* the first throw has not left yet: it takes the new numbers. Later they wait for the stage to be still, and the line throws them */
  if (due && seen[0].kg === steps[0].kg) { steps = seen; return layout(); }
  if (calm.matches || !st.seen) { steps = seen; tune(); return pose(end); }
  if (st.score.length || busy || held) return void setTimeout(total, 400, list);
  const i = seen.findIndex(s => String(s.kg) === text); steps = seen;
  if (i === end || mine && i >= 0) { now = i; layout(); words(i); } else { tune(); go(end); }
}
/* another size: the line and the type take it with them, and swing into place */
function resize() {
  const { W, H } = st; if (!st.fit()) return;
  st.scale(st.W / W, st.H / H); layout(); row.forEach(b => { b.fs = b.to; if (!b.here) b.x = b.hx = b.tx; }); if (calm.matches || busy) pose(); else { st.draw(); st.wake(); }
}
