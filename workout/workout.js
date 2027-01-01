/* jeremylasne.com/workout: the program, the 12-week wave, the maxes and the log.

   Read only. The sets come from two places: workout/record.js, the top sets
   of each week I give by hand, and the Gym sessions of the wellness log (the
   same server as /wellness), each exercise a name, reps and kg.

   Program weeks are calendar weeks, Monday to Sunday, from START. */

import { load, today, allSessions, esc, short } from '/wellness/data.js';
import { exercises, daysBetween, shift } from '/wellness/spec.js';
import { SCENE } from '/workout/scenes.js';
import { RECORD, FINAL, WEEK } from '/workout/record.js';
import { LIFTS, LIFT, liftOf, C, M, WRIST, CORE, DAYS, DAY, EXTRA, STR, DAILY, repsText, kgText, BW, factor, half, est, repMax, exact, VIDEO, vid } from '/workout/program.js';

/* the Monday of week 1 */
const START = '2026-10-19';
const WEEKS = [1, 3, 5, 7, 9, 0, 9, 7, 5, 3, 0, 1]; /* 0: a light week (6) or the deload (11); 12 is the test */
const DELOAD = 11;

const $ = id => document.getElementById(id);

/* ── the program, read off the log ──────────────────────────────────── */

const weekOf = day => Math.floor(daysBetween(START, day) / 7) + 1;

/* every Gym session since START, in order, with its week and every set of
   each goal lift; then the weeks of record.js, one row each */
function program() {
  return [...sessions(), ...Object.entries(RECORD).map(([w, lifts]) => ({
    rec: true, week: +w, day: shift(START, w * 7 - 1),
    sets: Object.fromEntries(Object.entries(lifts).map(([id, list]) => [id, list.map(([kg, reps]) => ({ kg, reps }))])),
  }))];
}
function sessions() {
  const list = allSessions().filter(s => s.s === 'lift' && s.day >= START);
  return list.map(s => {
    const sets = {};
    for (const x of exercises(s)) {
      const l = liftOf(x.n);
      if (!l || !(x.kg >= 0)) continue;
      (sets[l.id] ||= []).push({ kg: x.kg, reps: x.reps || 1 });
    }
    return { day: s.day, week: weekOf(s.day), sets };
  });
}

/* the best set of a lift over some sessions: the highest estimated max
   (only sets of `reps` reps, when given) */
function best(rows, id, reps) {
  const l = LIFT.get(id);
  let b = null;
  for (const r of rows) for (const t of r.sets[id] || []) {
    if (reps && t.reps !== reps) continue;
    const e = est(l, t.kg, t.reps);
    if (!b || e > b.est) b = { ...t, day: r.day, week: r.week, rec: r.rec, est: e };
  }
  return b;
}
const when = b => b.rec ? `week ${b.week}` : short(b.day);
/* a week's goal: the exact theory weight for its reps from my max today.
   Lifting more than it raises the max. */
function goalFor(l, reps) {
  const m = ctx.maxes[l.id];
  return m ? exact(repMax(l, m.est, reps)) : undefined;
}

/* ── drawing ────────────────────────────────────────────────────────── */

let ctx = { rows: [], week: 1, maxes: {}, theory: [] };

function drawWave() {
  const top = Math.max(...WEEKS), cur = ctx.week, r0 = WEEKS[cur - 1], left = WEEKS.length - cur;
  $('sayWeek').textContent = `Week ${cur}: ${left === 0 ? 'the test' : r0 ? `sets of ${r0}` : cur === DELOAD ? 'deload' : 'light'}`;
  $('sayTest').textContent = left ? `Max test in ${left} week${left > 1 ? 's' : ''}` : 'Max test this week';
  $('foldWeek').textContent = `Week ${cur}`;
  $('waveChart').innerHTML = WEEKS.map((r, i) => {
    const w = i + 1, h = r === 0 ? 22 : Math.round(22 + r / top * 78);
    return `<li class="${w < cur ? 'past' : w === cur ? 'cur' : ''}" data-tip="Week ${w}: ${r ? repsText(r) + ' per set' : w === DELOAD ? 'deload week: easier, about 60 % of my max' : 'light week'}">
      <span class="bar" style="--h:${h}%">${r || (w === DELOAD ? 'D' : 'L')}</span>${w}</li>`;
  }).join('');
}

/* the sets of a goal lift this week: a light load, then n, the reps of the
   week before, n and n reps (n: this week's reps) */
function setsText() {
  const n = WEEKS[ctx.week - 1];
  if (!n) return 'About 60 % of my max';
  let before = n;
  for (let w = ctx.week - 1; w >= 1; w--) if (WEEKS[w - 1]) { before = WEEKS[w - 1]; break; }
  return `Light load, then ${n}, ${before}, ${n}, ${n} reps`;
}
/* the three tiles; a tap opens one session under them */
let openDay = null;
function drawDays() {
  for (const el of document.querySelectorAll('.ses')) {
    const d = DAY.get(el.dataset.day);
    if (!el.firstChild) el.innerHTML = `<b>${d.name}</b><small>${d.lifts.map(id => LIFT.get(id).name).join(', ')}</small>${SCENE[d.id]}`;
    el.setAttribute('aria-expanded', d.id === openDay);
  }
  const box = $('session'), d = DAY.get(openDay), n = WEEKS[ctx.week - 1];
  box.hidden = !d;
  if (!d) return;
  const sets = setsText();
  box.className = `panel ${document.querySelector(`.ses[data-day="${d.id}"]`).className.match(/t-\w+/)[0]}`;
  box.innerHTML = `<ol class="ex">${d.list.map(([name, k, note]) => {
    const l = k === M && liftOf(name), g = l && n && goalFor(l, n);
    if (l) return `<li class="ex-max"><span>${esc(name)}<small>${sets}</small></span>${g ? `<span class="ex-r">${kgText(l, g)} &times; ${n}</span>` : ''}</li>`;
    const [a, b] = note ? [name, note] : name.split(/, (?=\d)/);
    return `<li><span>${esc(a)}</span>${b ? `<small class="ex-r">${esc(b)}</small>` : ''}</li>`;
  }).join('')}</ol>`;
}
function drawExtras() {
  const col = d => `<section><h3>${d.name}${d.day ? `, ${d.day}` : ''}</h3><ol class="ex">${d.list.map(([n, kind, note]) => `<li><span class="ex-n">${esc(n)}<small>${kind === STR ? '' : `${kind}, `}${esc(note)}</small></span><span class="vids">${vid(n)}</span></li>`).join('')}</ol></section>`;
  $('extraGrid').innerHTML = EXTRA.map(col).join('');
  $('dailyGrid').innerHTML = DAILY.map(col).join('');
}

/* the total: the five estimated maxes added up (pull-up and dips count the weight added) */
function drawTotal() {
  const got = LIFTS.filter(l => ctx.maxes[l.id]);
  $('totalV').textContent = got.length ? `${half(got.reduce((s, l) => s + ctx.maxes[l.id].est, 0))} kg` : '–';
  drawTotalChart();
}

/* the 1-rep max total week by week, up to this week: the theory (each lift's
   best estimated max so far, Epley) against the actual max (each lift's
   heaviest single so far) */
let upWeek = null;
function drawTotalChart() {
  const box = $('totalChart');
  const th = {}, ac = {}, theory = [], actual = [];
  const sum = o => Object.values(o).reduce((s, v) => s + v, 0);
  for (let w = 1; w <= Math.min(ctx.week, WEEKS.length); w++) {
    const wr = ctx.rows.filter(r => r.week === w);
    const up = [];
    for (const l of LIFTS) {
      const b = best(wr, l.id), one = best(wr, l.id, 1);
      if (b && th[l.id] !== undefined && b.est > th[l.id] + .25) up.push({ l, by: b.est - th[l.id], b });
      if (b) th[l.id] = Math.max(th[l.id] ?? 0, b.est);
      if (one) ac[l.id] = Math.max(ac[l.id] ?? 0, one.kg);
    }
    if (Object.keys(th).length) theory.push({ w, kg: sum(th), n: Object.keys(th).length, up });
    if (Object.keys(ac).length) actual.push({ w, kg: sum(ac), n: Object.keys(ac).length });
  }
  if (!theory.length) { box.innerHTML = '<p class="chart-empty">No set yet</p>'; return; }
  const W = Math.max(260, Math.round(box.clientWidth) || 480), H = W < 420 ? 168 : 200, L = 8, Rt = 14, T = 20, B = 26;
  /* the goal of the test day: the five final goals added up */
  const final = Object.values(FINAL).reduce((s, v) => s + v, 0);
  const ys = [...theory, ...actual].map(p => p.kg).concat(final), lo = Math.min(...ys) - 14, hi = Math.max(...ys) + 4;
  const x = w => L + (w - 1) / (WEEKS.length - 1) * (W - L - Rt);
  const y = v => T + (hi - v) / (hi - lo) * (H - T - B);
  const line = pts => pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.w).toFixed(1)},${y(p.kg).toFixed(1)}`).join('');
  ctx.theory = theory;
  const lastA = actual[actual.length - 1], n = WEEKS.length, cur = ctx.week;
  box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Estimated total week by week, against the total lifted for 1 rep and the goal of ${final} kg">
    <line class="aim" x1="${L}" x2="${W - Rt}" y1="${y(final)}" y2="${y(final)}"></line>
    <text class="gl-t" x="${L}" y="${y(final) - 9}">Goal ${final} kg</text>
    ${lastA ? `<path class="lifted" fill="none" d="${line(actual)}"></path><text class="gl-t" x="${x(lastA.w)}" y="${y(lastA.kg) + 18}" text-anchor="end">Lifted ${half(lastA.kg)} kg</text>` : ''}
    ${theory.length > 1 ? `<path class="ac" d="${line(theory)}"></path>` : ''}
    ${theory.map(p => `<circle class="ac-d${p.w === upWeek ? ' is-on' : ''}" cx="${x(p.w)}" cy="${y(p.kg)}" r="${p.up.length || p.w === upWeek ? 6 : 3.5}"></circle><circle class="hit" data-w="${p.w}" data-tip="Week ${p.w}: ${half(p.kg)} kg" cx="${x(p.w)}" cy="${y(p.kg)}" r="15"></circle>`).join('')}
    ${[[1, 'Week 1', 'start'], [cur, `${cur}`, 'middle'], [n, 'Test', 'end']].filter(([w], i) => i !== 1 || (w > 3 && w < n - 1)).map(([w, t, a]) => `<text class="${w === cur ? 'gl-t' : ''}" x="${w === n ? W - 2 : x(w)}" y="${H - 6}" text-anchor="${a}">${t}</text>`).join('')}
  </svg>`;
}

let pick = LIFTS[0].id;   /* one lift's curves always show */
function drawMaxes() {
  const { rows, week } = ctx, reps = WEEKS[week - 1];
  $('liftCards').innerHTML = LIFTS.map(l => {
    const b = ctx.maxes[l.id];
    return `<li><button type="button" class="lift${l.id === pick ? ' is-on' : ''}" data-id="${l.id}" aria-pressed="${l.id === pick}">
      <span class="lift-n">${l.name}</span>
      ${b ? `<b class="lift-v">${kgText(l, half(b.est))}</b>
      ${reps ? `<span class="lift-g">This week ${kgText(l, goalFor(l, reps))} &times; ${reps}</span>` : ''}`
      : `<b class="lift-v lift-none">&ndash;</b>${reps ? `<span class="lift-g">This week: test ${reps} reps</span>` : ''}`}
    </button></li>`;
  }).join('');
  drawChart();

  /* the table: what I lifted, then the goal of every week still to come */
  const head = `<thead><tr><th scope="col">Week</th>${LIFTS.map(l => `<th scope="col">${l.name}</th>`).join('')}</tr></thead>`;
  const body = WEEKS.map((r, i) => {
    const w = i + 1, wr = rows.filter(x => x.week === w);
    const cells = LIFTS.map(l => {
      const b = (r && best(wr, l.id, r)) || best(wr, l.id), m = ctx.maxes[l.id];
      if (b) return `<td>${kgText(l, b.kg)} <small>&times; ${b.reps}</small></td>`;
      if (w === WEEKS.length && FINAL[l.id]) return `<td class="goal goal-final" data-tip="My goal for the test day">${kgText(l, FINAL[l.id])} <small>goal</small></td>`;
      if (w === WEEKS.length && !m) return '<td class="goal">discovery</td>';
      if (w >= week && m && r) return `<td class="goal" data-tip="Theory for ${repsText(r)} from my max today">${kgText(l, goalFor(l, r))} <small>goal</small></td>`;
      /* a past week with nothing reported: I did the same as my last set */
      if (w < week && r) for (let v = w - 1; v >= 1; v--) {
        const p = best(rows.filter(x => x.week === v), l.id);
        if (p) return `<td class="same" data-tip="Not reported: the same as week ${v}">${kgText(l, p.kg)} <small>&times; ${p.reps}, same</small></td>`;
      }
      return '<td><span class="dim">&middot;</span></td>';
    }).join('');
    return `<tr class="${w === week ? 'cur' : ''}"><th scope="row">W${w}<small>${r ? repsText(r) : w === DELOAD ? 'Deload' : 'Light'}</small></th>${cells}</tr>`;
  }).join('');
  $('maxTable').innerHTML = `<caption class="sr-only">Top set of each lift per week, and the goal of each week to come</caption>${head}<tbody>${body}</tbody>`;
}

/* the chart of one lift: kg against reps. The theory line is what my best
   set says I can lift for 1 to 10 reps; the actual line, the most I lifted
   at each rep count; the rings, the goals of this week and the next. */
function drawChart() {
  $('one').hidden = !pick;
  if (!pick) return;
  const l = LIFT.get(pick), m = ctx.maxes[pick], box = $('chart');
  if (!m) { box.innerHTML = `<p class="chart-empty">No set yet</p>`; return; }
  const R = 10, W = Math.max(300, Math.round(box.clientWidth) || 720), H = W < 520 ? 250 : 300, L = 48, Rt = 14, T = 26, B = 40;
  const theory = Array.from({ length: R }, (_, i) => ({ r: i + 1, kg: repMax(l, m.est, i + 1) }));
  const byRep = new Map();
  for (const row of ctx.rows) for (const t of row.sets[pick] || []) if (t.reps <= R && !(byRep.get(t.reps)?.kg >= t.kg)) byRep.set(t.reps, { ...t, day: row.day, week: row.week, rec: row.rec });
  const actual = [...byRep.values()].sort((a, b) => a.reps - b.reps);
  const goals = [ctx.week, ctx.week + 1].filter(w => w < WEEKS.length && WEEKS[w - 1]).map(w => ({ w, r: WEEKS[w - 1], kg: goalFor(l, WEEKS[w - 1]) }));
  const fin = FINAL[pick], aim = fin ? Array.from({ length: R }, (_, i) => ({ r: i + 1, kg: repMax(l, fin, i + 1) })) : [];   /* the goal of the test, and the weight it means for 1 to 10 reps */
  const ys = [...theory.map(p => p.kg), ...actual.map(p => p.kg), ...goals.map(g => g.kg), ...aim.map(p => p.kg)];
  const step = 10;
  let lo = Math.floor(Math.min(...ys) / step) * step, hi = Math.ceil(Math.max(...ys) / step) * step;
  if (hi - lo < 20) hi = lo + 20;
  if (hi - Math.max(...ys) < (hi - lo) / 8) hi += step;
  const x = r => L + (r - 1) / (R - 1) * (W - L - Rt);
  const y = v => T + (hi - v) / (hi - lo) * (H - T - B);
  const ticks = []; const gap = (hi - lo) / step > 6 ? step * 2 : step;
  for (let v = lo; v <= hi + 1e-9; v += gap) ticks.push(v);
  const line = pts => pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.r ?? p.reps).toFixed(1)},${y(p.kg).toFixed(1)}`).join('');
  const unit = l.body ? 'kg added' : 'kg';
  box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${l.name}: theory and actual weight for 1 to 10 reps">
    ${ticks.map(v => `<line class="grid-l" x1="${L}" x2="${W - Rt}" y1="${y(v)}" y2="${y(v)}"></line><text class="ax" x="${L - 10}" y="${y(v) + 4}" text-anchor="end">${l.body && v > 0 ? '+' : ''}${v}</text>`).join('')}
    ${Array.from({ length: R }, (_, i) => `<text class="ax" x="${x(i + 1)}" y="${H - B + 22}" text-anchor="middle">${i + 1}</text>`).join('')}
    <text class="ax ax-t" x="${W - Rt}" y="${H - 4}" text-anchor="end">reps</text>
    <text class="ax ax-t" x="0" y="${T - 12}">${unit}</text>
    ${fin ? `<path class="tg" d="${line(aim)}"></path>${aim.map(p => `<circle class="hit" cx="${x(p.r)}" cy="${y(p.kg)}" r="10" data-tip="Test goal, ${repsText(p.r)}: ${kgText(l, exact(p.kg))}"></circle>`).join('')}<circle class="gl" cx="${x(1)}" cy="${y(fin)}" r="8" data-tip="Goal of the test, week ${WEEKS.length}: ${kgText(l, fin)}"></circle>
      <text class="gl-t" x="${x(1) - 8}" y="${y(Math.max(fin, m.est)) - 14}">Test: ${kgText(l, fin)}</text>` : ''}
    <path class="th" d="${line(theory)}"></path>
    ${theory.map(p => `<circle class="hit" cx="${x(p.r)}" cy="${y(p.kg)}" r="12" data-tip="Theory, ${repsText(p.r)}: ${kgText(l, exact(p.kg))}"></circle>`).join('')}
    ${actual.length > 1 ? `<path class="ac" d="${line(actual)}"></path>` : ''}
    ${goals.map((g, i) => `<circle class="gl${i ? ' gl-next' : ''}" cx="${x(g.r)}" cy="${y(g.kg)}" r="7" data-tip="Week ${g.w} goal: ${kgText(l, g.kg)} &times; ${g.r}"></circle>
      <text class="gl-t" x="${x(g.r) - (g.r <= 3 ? 6 : 0)}" y="${y(g.kg) + (i ? 24 : -16)}" text-anchor="${g.r <= 3 ? 'start' : 'middle'}">Week ${g.w}: ${kgText(l, g.kg)}</text>`).join('')}
    ${actual.map(p => `<circle class="ac-d" cx="${x(p.reps)}" cy="${y(p.kg)}" r="5" data-tip="Actual, ${repsText(p.reps)}: ${kgText(l, p.kg)}, ${when(p)}"></circle>`).join('')}
  </svg>`;
}
let rs = 0, lastW = 0;
addEventListener('resize', () => { cancelAnimationFrame(rs); rs = requestAnimationFrame(() => { const w = innerWidth; if (w !== lastW) { lastW = w; drawChart(); drawTotalChart(); } }); });
/* a tap on a point of the total: what raised it that week, in one line */
function drawUp() {
  const box = $('totalInfo'), p = ctx.theory.find(t => t.w === upWeek), i = ctx.theory.indexOf(p);
  box.hidden = !p;
  if (!p) return;
  const by = i > 0 ? p.kg - ctx.theory[i - 1].kg : 0;
  box.innerHTML = `<b>Week ${p.w}: ${by > .25 ? `+${half(by)} kg` : `${half(p.kg)} kg`}</b> ${p.up.map(u => `<span>${u.l.name} +${half(u.by)}</span>`).join(' &middot; ')}`;
}
document.addEventListener('click', e => {
  const d = e.target.closest('#totalChart [data-w]');
  if (d) { upWeek = +d.dataset.w === upWeek ? null : +d.dataset.w; tip.hidden = true; drawTotalChart(); drawUp(); return; }
  const s = e.target.closest('.ses');
  if (s) { openDay = s.dataset.day === openDay ? null : s.dataset.day; drawDays(); if (openDay) $('session').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); return; }
  const b = e.target.closest('.lift[data-id]');
  if (!b) return;
  pick = b.dataset.id; drawMaxes();
  $('one').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
});

/* ── the tooltip: hover or tap on a bar or a dot ────────────────────── */
const tip = $('tip');
const show = (el, ev) => {
  tip.innerHTML = el.dataset.tip; tip.hidden = false;
  const r = el.getBoundingClientRect(), t = tip.getBoundingClientRect();
  const x = Math.min(innerWidth - t.width - 8, Math.max(8, r.left + r.width / 2 - t.width / 2));
  tip.style.left = `${x}px`; tip.style.top = `${Math.max(8, r.top - t.height - 8)}px`;
};
document.addEventListener('pointerover', e => { const el = e.target.closest('[data-tip]'); if (el) show(el, e); });
document.addEventListener('pointerout', e => { if (e.target.closest('[data-tip]')) tip.hidden = true; });
addEventListener('scroll', () => { tip.hidden = true; }, { passive: true });

/* ── start ──────────────────────────────────────────────────────────── */
function drawAll() {
  ctx.rows = program();
  ctx.maxes = Object.fromEntries(LIFTS.map(l => [l.id, best(ctx.rows, l.id)]).filter(([, b]) => b));
  ctx.week = Math.max(1, Math.min(WEEKS.length, WEEK));
  drawWave();
  drawDays();
  drawExtras();
  drawTotal();
  drawMaxes();
}
drawAll();
load('').then(drawAll, () => {});
