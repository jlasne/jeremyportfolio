/* jeremylasne.com/workout/v2: the app after the 11 weeks.

   A plan that suggests, not a fixed week. Lifting turns full body 1
   (pull-up, dips, barbell row), full body 2 (bench, deadlift, overhead
   press), legs (squat, the iso holds, hip thrust), with a rest day between
   two lifting days and 3 of them at most in 7 days. Mobility and core A
   (home) and B (gym) take turns on the days between, 2 at most in 7 days.
   Stretching every day, 15 minutes, in 3 routines that rotate. The days
   done show what I logged; the days to come, what fits next. A block counts
   the sessions done, not the calendar: a missed day moves the plan.

   Every test comes after a taper: a light week, so the max is tried fresh.

   One method for the 5 lifts, on the estimated 1-rep max curve (Epley).
   Each lift starts from its actual max, the one the 11 weeks leave. The plan
   reads that curve week after week, harder each week. Every lift: 3 warm-up
   sets (5, 3 and 2 reps, climbing to the working weight), then 3 working
   sets at the same weight, about 45 minutes a session. Pull-up, dips and
   bench 3 × 6, 5, 4, 3 at the weight of 9, 8, 6, 5 reps; squat and deadlift
   3 × 3 at the weight of 7, 6, 5, 4 reps (long sets are out for them), so
   the 3rd set stays doable. Week 5 is the taper (2 × 2 at 80 %), week 6 the
   test. The answer after the working sets moves the curve
   for that lift: easy raises the max the curve is read from by 2 %, right
   keeps it, hard lowers it by 2 % (on a pull-up or a dip, the max with my body). The test sets the new max, and the next block reads from it.
   The iso holds, the barbell row, the overhead press and the hip thrust ask
   the same easy, right or hard: easy adds 2 % to the weight, right keeps it,
   hard takes 2 % off (with no weight, the seconds or reps move instead).
   Mobility and core adapt the same way: each move asks how it felt, and the
   next session moves one step (reps, seconds or kettlebell): easy up, right
   the same, hard down. */

import { LIFTS, LIFT, EXTRA, DAILY, M, WRIST, CORE, BW, est, repMax, kgText, repsText, vid, esc } from '/workout/program.js';
import { RECORD, WEEK } from '/workout/record.js';
import { START, LOG } from '/workout/v2/plan.js';

/* weeks 1 to 4: the reps of each working set, and the reps the weight is read at on the curve */
const UP = { reps: [6, 5, 4, 3], at: [9, 8, 6, 5] }, LOW = { reps: [3, 3, 3, 3], at: [7, 6, 5, 4] };
const HEAVY = { 'pull-up': UP, dip: UP, bench: UP, squat: LOW, deadlift: LOW };
const WORK = 3;   /* working sets */
const TRACK = {
  'Pull-up, iso hold': { id: 'pull-up-iso', unit: 's', kg: 0, n: 30, body: true }, 'Dips, iso hold': { id: 'dip-iso', unit: 's', kg: 0, n: 30, body: true },
  'Bench, iso hold': { id: 'bench-iso', unit: 's', n: 30 }, 'Barbell row': { id: 'row', unit: 'reps', kg: 60, n: 8 },
  'Hip thrust': { id: 'hip-thrust', unit: 'reps', n: 8 }, 'Overhead press': { id: 'ohp', unit: 'reps', kg: 40, n: 8 },
  [WRIST]: { id: 'wrist', label: 'Wrist warm-up', unit: 'reps', kg: 6, n: 15, sets: 4, how: '1 set per arm and per way: up right, up left, down right, down left' }, [CORE]: { id: 'core', label: 'Core (gainage)', unit: 's', kg: 0, n: 60 },
};
/* the three lifting sessions of v2: T a complement I log, W a warm-up or finisher */
const T = 't', W = 'w';
const SESSION = {
  fb1: { name: 'Full body 1', list: [[WRIST, T], ['Pull-up', M], ['Dips', M], ['Barbell row', T], [CORE, T]] },
  fb2: { name: 'Full body 2', list: [[WRIST, T], ['Bench', M], ['Deadlift', M], ['Overhead press', T], [CORE, T]] },
  legs: { name: 'Legs', list: [[WRIST, T], ['Squat', M], ['Pull-up, iso hold', T], ['Dips, iso hold', T], ['Bench, iso hold', T], ['Hip thrust', T], [CORE, T]] },
};
const LIFT_SES = { 'pull-up': 'fb1', dip: 'fb1', bench: 'fb2', deadlift: 'fb2', squat: 'legs' };
/* the moves of mobility and core A and B: where they start and how they step */
const KB = [8, 10, 12, 14, 16, 20, 24, 28, 32];   /* kettlebells */
const MOVES = {
  'World\'s greatest stretch':         { id: 'wgs', label: 'World\'s greatest stretch', base: 5, step: 1, min: 3, max: 10, txt: v => `3 × ${v} per side, slow` },
  '90/90 hip switches':                { id: '9090', label: '90/90 hip switches', base: 10, step: 2, min: 6, max: 20, txt: v => `3 × ${v}` },
  'Dead bug':                          { id: 'dead-bug', label: 'Dead bug', base: 10, step: 2, min: 6, max: 20, txt: v => `4 × ${v} per side, slow` },
  'Side plank':                        { id: 'side-plank', label: 'Side plank', base: 45, step: 5, min: 20, max: 90, txt: v => `4 × ${v} s per side` },
  'Kettlebell windmill, 12 kg':        { id: 'windmill', label: 'Kettlebell windmill', base: 12, kb: true, txt: v => `${v} kg, 3 × 5 per side, slow` },
  'Cossack squat, 16 kg kettlebell':   { id: 'cossack', label: 'Cossack squat, kettlebell', base: 16, kb: true, txt: v => `${v} kg, 3 × 6 per side` },
  'Landmine rotation, 20 kg':          { id: 'landmine', label: 'Landmine rotation', base: 20, step: 2.5, min: 10, max: 60, txt: v => `${v} kg, 4 × 8 per side` },
  'Turkish get-up, 12 kg kettlebell':  { id: 'tgu', label: 'Turkish get-up, kettlebell', base: 12, kb: true, txt: v => `${v} kg, 3 × 3 per side` },
};
const MOVE = Object.fromEntries(Object.values(MOVES).map(m => [m.id, m]));
const stepOf = (m, v, dir) => {
  if (m.kb) { const i = KB.indexOf(v), j = Math.max(0, Math.min(KB.length - 1, (i < 0 ? KB.indexOf(m.base) : i) + dir)); return KB[j]; }
  return Math.max(m.min, Math.min(m.max, v + dir * m.step));
};
/* where a move stands on day k: its start, moved by every feeling before */
function levelOf(m, k) {
  let v = m.base;
  for (const e of entries()) if (e.move === m.id && e.day < k) v = stepOf(m, e.v ?? v, e.feel === 'easy' ? 1 : e.feel === 'hard' ? -1 : 0);
  return v;
}

const NAME = { ...Object.fromEntries(LIFTS.map(l => [l.id, l.name])), ...Object.fromEntries(Object.entries(TRACK).map(([n, t]) => [t.id, t.label || n])) };
const FEEL = { easy: .02, right: 0, hard: -.02 };   /* how far one answer moves the curve */
const FEELS = [['easy', 'Easy'], ['right', 'Right'], ['hard', 'Hard']];
const STEP = 1.25;
const KEY = 'workout.v2.log';
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DOW = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const $ = id => document.getElementById(id);
const pad = n => String(n).padStart(2, '0');
const keyOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dateOf = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const add = (k, n) => { const d = dateOf(k); d.setDate(d.getDate() + n); return keyOf(d); };
const diff = (a, b) => Math.round((dateOf(b) - dateOf(a)) / 86400000);
const dow = k => (dateOf(k).getDay() + 6) % 7;            /* Monday 0 */
const round = v => Math.round(v / STEP) * STEP;
const TODAY = keyOf(new Date());

/* ── the plan: what fits next ─────────────────────────────────────── */
const ROT = ['fb1', 'fb2', 'legs'], MOBS = ['mob-a', 'mob-b'];
const MOB = { 'mob-a': EXTRA[0], 'mob-b': EXTRA[1] };
const started = k => k >= START;
const stretchOf = k => DAILY[((diff(START, k) % 3) + 3) % 3];
const LABEL = { fb1: 'Full 1', fb2: 'Full 2', legs: 'Legs', 'mob-a': 'Core A', 'mob-b': 'Core B', stretch: 'Stretch', run: 'Run' };
const pick = {};   /* a day to come I set myself: a session, or 'rest' */
/* from START to `to`: the days done as logged, the days to come as suggested.
   Lifting needs a rest day since the last one and fewer than 3 in the last 7
   days; mobility and core fill a day between, fewer than 2 in 7 days. */
function schedule(to) {
  const out = {}, all = entries(), lifts = [], mobs = [];
  let nextLift = 'fb1', nextMob = 'mob-a';
  for (let d = START; d <= to; d = add(d, 1)) {
    const done = [...new Set(all.filter(e => e.day === d).map(e => e.session))].filter(x => x !== 'stretch');
    let p;
    const run = done.filter(x => x === 'run'), ses = done.filter(x => x !== 'run');   /* a run takes no slot */
    if (ses.length || d < TODAY) p = done;
    else if (pick[d]) p = [...run, ...(pick[d] === 'rest' ? [] : [pick[d]])];
    else {
      const gapL = lifts.length ? diff(lifts[lifts.length - 1], d) : 9, inL = lifts.filter(x => diff(x, d) < 7).length;
      const gapM = mobs.length ? diff(mobs[mobs.length - 1], d) : 9, inM = mobs.filter(x => diff(x, d) < 7).length;
      p = [...run, ...(gapL >= 2 && inL < 3 ? [nextLift] : gapM >= 2 && inM < 2 ? [nextMob] : [])];
    }
    for (const x of p) {
      if (ROT.includes(x)) { lifts.push(d); nextLift = ROT[(ROT.indexOf(x) + 1) % 3]; }
      if (MOBS.includes(x)) { mobs.push(d); nextMob = MOBS[(MOBS.indexOf(x) + 1) % 2]; }
    }
    out[d] = { s: p, done: done.length > 0 };
  }
  return out;
}
let SCHED = {};
const planOf = k => [...(started(k) ? SCHED[k]?.s || [] : []), 'stretch'];

/* ── the log: the chat's lines, then the phone's on top ─────────────── */
const local = (() => { try { return JSON.parse(localStorage.getItem(KEY) || '[]') || []; } catch { return []; } })();
const keepLocal = () => { try { localStorage.setItem(KEY, JSON.stringify(local)); } catch {} };
function entries() {
  const mine = new Set(local.map(e => `${e.day}|${e.session}`));
  return [...LOG.filter(e => !mine.has(`${e.day}|${e.session}`)), ...local].sort((a, b) => a.day < b.day ? -1 : a.day > b.day ? 1 : 0);
}
const of = (k, s) => entries().filter(e => e.day === k && e.session === s);
const doneOn = (k, s) => of(k, s).length > 0;

/* ── maxes and training maxes ───────────────────────────────────────── */
function bestV1(l) {
  let b = 0;
  for (const w of Object.values(RECORD)) for (const [kg, reps] of w[l.id] || []) b = Math.max(b, est(l, kg, reps));
  return b;
}
/* one session of a lift moves its state: the best estimate, the max the
   curve is read from (by the feeling; the taper leaves it, the test resets
   it) and n, the sessions done: n % 6 is the week of the block */
function apply(l, s, kg, reps, feel) {
  const w = s.n % 6;
  if (reps <= 12) s.best = Math.max(s.best, est(l, kg, reps));   /* Epley holds up to about 12 reps */
  if (w === 5) s.base = s.best;
  else if (w !== 4) { const f = 1 + (FEEL[feel] || 0); s.base = l.body ? (BW + s.base) * f - BW : s.base * f; }
  s.n++;
}
/* the state of every lift just before day k */
function stateBefore(k) {
  const st = Object.fromEntries(LIFTS.map(l => { const b = bestV1(l); return [l.id, { best: b, base: b, n: 0 }]; }));
  for (const e of entries()) if (e.lift && e.day < k && st[e.lift]) apply(LIFT.get(e.lift), st[e.lift], e.kg, e.reps || 1, e.feel);
  return st;
}
/* the next target of a lift, from its state */
function targetFrom(l, s) {
  const w = s.n % 6;
  if (w === 5) return { kg: Math.ceil(s.base / STEP) * STEP, reps: 1, sets: 1, test: true };
  if (w === 4) return { kg: round(repMax(l, s.base, 2) * .8), reps: 2, sets: 2, taper: true };
  const h = HEAVY[l.id];
  return { kg: round(repMax(l, s.base, h.at[w])), reps: h.reps[w], sets: WORK };
}
const targetOf = (l, k) => targetFrom(l, stateBefore(k)[l.id]);
/* where the plan stands: the block and week of the lift furthest behind */
function where(k) { const n = Math.min(...Object.values(stateBefore(k)).map(x => x.n)); return { block: Math.floor(n / 6) + 1, week: n % 6 + 1 }; }
/* the next day a session is planned after k */
const nextOf = (s, k) => Object.keys(SCHED).find(d => d > k && SCHED[d].s.includes(s)) || add(k, 7);
const lastOf = (id, k) => [...entries()].reverse().find(e => e.lift === id && e.day < k);
/* a complement (row, press, hip thrust, iso holds) works like the main lifts:
   the last weight, moved by how it felt (easy +2 %, right the same, hard -2 %) */
const ckg = (tr, kg) => `${tr.body && kg > 0 ? '+' : ''}${kg} kg`;
const cMove = (v, feel, st) => Math.max(0, Math.round(v * (1 + (FEEL[feel] || 0)) / st) * st);
function cTarget(tr, k) {
  const last = lastOf(tr.id, k);
  if (!last) return { kg: tr.kg, n: tr.n };
  if (last.kg > 0) {
    const kg = cMove(last.kg, last.feel, 0.25), d = FEEL[last.feel] > 0 ? 1 : FEEL[last.feel] < 0 ? -1 : 0;
    /* a light weight (2 % of 6 kg rounds to nothing): one rep more or less instead */
    return kg !== last.kg || !d ? { kg, n: last.reps } : { kg, n: Math.max(1, last.reps + d) };
  }
  return { kg: 0, n: Math.max(1, cMove(last.reps, last.feel, 1)) };
}

/* ── drawing ────────────────────────────────────────────────────────── */
const ANCHOR = TODAY < START ? START : TODAY;   /* the strip shows 3 days before it and 6 after */
let sel = ANCHOR;
const form = {};                                  /* what is being typed, per day and lift or move */
const short = k => `${DOW[dow(k)].slice(0, 3)} ${dateOf(k).getDate()} ${MON[dateOf(k).getMonth()]}`;
/* what the answers of a logged session changed in the next one, one line each:
   next week's target, and how far it sits from the plan ("right") */
const TRACK_ID = Object.fromEntries(Object.values(TRACK).map(t => [t.id, t]));
const sign = (v, u) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(Math.round(v * 100) / 100)} ${u}`;
function impactOf(k) {
  const out = [];
  for (const e of entries().filter(x => x.day === k && x.feel).sort((a, b) => (LIFT.get(b.lift) ? 1 : 0) - (LIFT.get(a.lift) ? 1 : 0))) {
    const fl = `<span class="fe f-${e.feel}">${e.feel}</span>`;
    if (e.move) {
      const n = nextOf(e.session, k), m = MOVE[e.move], v = levelOf(m, n);
      out.push(`<li><b>${esc(m.label)}</b> ${fl} → next: ${esc(m.txt(v))} <small>${v === e.v ? '(the same)' : v > e.v ? '(one step up)' : '(one step down)'}</small></li>`);
    } else if (LIFT.get(e.lift)) {
      const l = LIFT.get(e.lift), n = nextOf(e.session, k), w = stateBefore(k)[l.id].n % 6;
      if (w === 4) { out.push(`<li><b>${l.name}</b> ${fl} → next: the test, ${kgText(l, targetOf(l, n).kg)} <small>(the taper moves nothing)</small></li>`); continue; }
      if (w === 5) { out.push(`<li><b>${l.name}</b> ${fl} → next: a new block from the new max</li>`); continue; }
      const t = targetOf(l, n), s0 = { ...stateBefore(k)[l.id] };
      apply(l, s0, e.kg, e.reps || 1, 'right');
      const p0 = targetFrom(l, s0), d = t.kg - p0.kg;
      out.push(`<li><b>${l.name}</b> ${fl} → next ${short(n)}: ${t.sets} &times; ${t.reps} at ${kgText(l, t.kg)} <small>(${d ? `${sign(d, 'kg')} on the plan` : 'as planned'})</small></li>`);
    } else if (TRACK_ID[e.lift]) {
      const n = nextOf(e.session, k), tr = TRACK_ID[e.lift], t = cTarget(tr, n), u = tr.unit === 's' ? 's' : 'reps';
      const dk = t.kg - e.kg, dn = t.n - e.reps;
      out.push(`<li><b>${esc(NAME[e.lift])}</b> ${fl} → next: ${t.n}${u === 's' ? ' s' : ' reps'} at ${ckg(tr, t.kg)} <small>(${dk ? sign(dk, 'kg') : dn ? sign(dn, u === 's' ? 's' : dn === 1 || dn === -1 ? 'rep' : 'reps') : 'the same'})</small></li>`);
    }
  }
  return out.length ? `<div class="impact"><b>What your answers changed</b><ul>${out.join('')}</ul></div>` : '';
}

const feelBtns = (f, label) => `<div class="feel" role="radiogroup" aria-label="How did ${esc(label)} feel?">${FEELS.map(([v, tx]) => `<button type="button" role="radio" aria-checked="${f.feel === v}" data-feel="${v}" class="f-${v}">${tx}</button>`).join('')}</div>`;

function drawHead() {
  const w = where(add(TODAY, 1));
  $('status').textContent = started(TODAY)
    ? `Block ${w.block}, week ${w.week} of 6`
    : `Starts ${short(START)}`;
  $('down').firstChild.data = started(TODAY) ? 'Today' : 'First session';
  drawAsk();
}
/* the first screen: my next squat, and what each answer makes of the one after. The taper and the test move
   nothing: in those weeks it asks about the next block, and says so. It joins once its files are there, and the
   log works without them */
let ask = () => {};
export const join = f => { ask = f; drawAsk(); };
function drawAsk() {
  const l = LIFT.get('squat'), s = { ...stateBefore('9').squat }, later = s.n % 6 > 3;   // every day of the log counts, also one saved ahead
  while (s.n % 6 > 3) { const t = targetFrom(l, s); apply(l, s, t.kg, t.reps, 'right'); }
  const t = targetFrom(l, s), after = f => { const n = { ...s }; apply(l, n, t.kg, t.reps, f); return targetFrom(l, n).kg; };
  ask({ lift: l.name, kg: t.kg, when: later ? ', next block' : '', taper: s.n % 6 === 3, next: { easy: after('easy'), right: after('right'), hard: after('hard') } });
}

/* the road plan: when the taper and the test should come with the plan as
   suggested, then the block of each lift, session by session. A session done
   shows what I lifted; a session to come, its target if every answer is right. */
function drawTrip() {
  const test11 = add(START, -7), from = ANCHOR, st0 = stateBefore(from), cnt = Object.fromEntries(LIFTS.map(l => [l.id, st0[l.id].n]));
  /* each lift's taper and test of its current block, along the plan */
  const goal = Object.fromEntries(LIFTS.map(l => [l.id, Math.floor(cnt[l.id] / 6) * 6])), tp = {}, ts = {};
  for (const d of Object.keys(SCHED).filter(d => d >= from)) for (const l of LIFTS) if (SCHED[d].s.includes(LIFT_SES[l.id]) && !(d < TODAY)) {
    const i = cnt[l.id]++;
    if (i === goal[l.id] + 4) tp[l.id] = d;
    if (i === goal[l.id] + 5) ts[l.id] = d;
  }
  const taper = Object.values(tp).sort()[0] || null, test = Object.values(ts).sort().pop() || null;
  const rows = [];
  if (TODAY < test11) rows.push([TODAY, `Now: the 11 weeks, week ${WEEK}`]);
  if (TODAY < START) rows.push([test11, 'Max test of the 11 weeks'], [START, 'v2 starts']);
  if (taper) rows.push([taper, 'Taper starts: 2 × 2 at 80 %']);
  if (test) rows.push([test, 'Max test done for the 5 lifts (about)']);
  $('trip').innerHTML = rows.map(([k, t]) => `<li class="${k === TODAY ? 'now' : ''}"><time datetime="${k}">${short(k)}</time><span>${t}</span></li>`).join('');

  const order = ['pull-up', 'dip', 'bench', 'deadlift', 'squat'].map(id => LIFT.get(id)), all = entries();
  const cols = order.map(l => {
    const ls = all.filter(e => e.lift === l.id), b = Math.floor(st0[l.id].n / 6) * 6, out = [];
    const s = { ...stateBefore(START)[l.id] };
    for (let i = 0; i < b + 6; i++) {
      const t = targetFrom(l, s), e = ls[i];
      if (e) { if (i >= b) out.push(`<td class="done f-${e.feel || ''}">${kgText(l, e.kg)} <small>&times; ${e.reps}</small></td>`); apply(l, s, e.kg, e.reps || 1, e.feel); }
      else { if (i >= b) out.push(`<td>${t.sets} &times; ${t.reps} <small>at ${kgText(l, t.kg)}</small></td>`); apply(l, s, t.kg, t.reps, 'right'); }
    }
    return out;
  });
  const cur = where(add(TODAY, 1));
  const body = Array.from({ length: 6 }, (_, w) => `<tr class="${started(TODAY) && w === cur.week - 1 ? 'cur' : ''}"><th scope="row">${w === 4 ? 'Taper' : w === 5 ? 'Test' : `Week ${w + 1}`}</th>${cols.map(c => c[w]).join('')}</tr>`).join('');
  $('road').innerHTML = `<caption class="sr-only">Block ${cur.block}, session by session</caption><thead><tr><th scope="col">Block ${cur.block}</th>${order.map(l => `<th scope="col">${l.name}</th>`).join('')}</tr></thead><tbody>${body}</tbody>`;
}

/* the estimated max, week by week: the 11 weeks (record.js), then v2.
   Each lift keeps its best so far; the total adds them up. */
let prog = 'total';
function drawProg() {
  const v1 = Object.keys(RECORD).map(Number).sort((a, b) => a - b);
  /* best: the estimated max so far; lift: the heaviest set of the week (a lift
     not reported keeps its last set: not reported means done the same) */
  const best = {}, lift = {}, pts = [];
  let wk = {};
  const take = (l, kg, reps) => {
    if (reps <= 12) best[l.id] = Math.max(best[l.id] ?? 0, est(l, kg, reps));
    const h = wk[l.id];
    if (reps === 1 && (!h || kg > h.kg)) wk[l.id] = { kg, reps };   /* the weight lifted: singles only */
  };
  const close = (t, w) => { Object.assign(lift, wk); pts.push({ t, w, v: { ...best }, r: { ...lift }, fresh: { ...wk } }); wk = {}; };
  for (const w of v1) {
    for (const l of LIFTS) for (const [kg, reps] of RECORD[w][l.id] || []) take(l, kg, reps);
    close(w - 1, `W${w}`);
  }
  const now = started(TODAY) ? Math.floor(diff(START, TODAY) / 7) : -1;
  for (let i = 0; i <= now; i++) {
    const a = add(START, i * 7), b = add(a, 7);
    for (const e of entries()) if (e.lift && LIFT.get(e.lift) && e.day >= a && e.day < b) take(LIFT.get(e.lift), e.kg, e.reps || 1);
    close(11 + i, `v2 w${i + 1}`);
  }
  const val = p => prog === 'total' ? LIFTS.reduce((s, l) => s + (p.v[l.id] || 0), 0) : p.v[prog] || 0;
  const l = prog === 'total' ? null : LIFT.get(prog);
  /* the weight lifted: one lift's heaviest set, or the 5 of them added up */
  const real = p => l ? (p.fresh[l.id] ? p.fresh[l.id].kg : null) : (Object.keys(p.fresh).length && LIFTS.every(x => p.r[x.id]) ? LIFTS.reduce((s, x) => s + p.r[x.id].kg, 0) : null);
  const realTip = p => l ? `${p.w}: lifted ${kgText(l, p.fresh[l.id].kg)} × ${p.fresh[l.id].reps}` : `${p.w}: lifted ${LIFTS.map(x => `${x.name} ${kgText(x, p.r[x.id].kg)} × ${p.r[x.id].reps}${p.fresh[x.id] ? '' : ' (same)'}`).join(', ')}`;
  const rp = pts.filter(p => real(p) != null);
  const T1 = Math.max(11 + 11, 11 + now + 3), box = $('prog');
  const Wd = Math.max(300, Math.round(box.clientWidth) || 700), H = Wd < 520 ? 200 : 240, L = 44, R = 12, Tp = 22, B = 30;
  const ys = [...pts.map(val), ...rp.map(real)], step = prog === 'total' ? 20 : 5;
  const lo = Math.floor(Math.min(...ys) / step) * step - step, hi = Math.ceil(Math.max(...ys) / step) * step + step;
  const x = t => L + t / T1 * (Wd - L - R), y = v => Tp + (hi - v) / (hi - lo) * (H - Tp - B);
  const gap = (hi - lo) / step > 5 ? step * 2 : step, ticks = [];
  for (let v = Math.ceil(lo / gap) * gap; v <= hi; v += gap) ticks.push(v);
  const tests = [[10, 'Test']];
  const fmt = v => l ? kgText(l, Math.round(v * 2) / 2) : `${Math.round(v * 2) / 2} kg`;
  const last = pts[pts.length - 1];
  box.innerHTML = `<svg viewBox="0 0 ${Wd} ${H}" role="img" aria-label="Estimated max, week by week">
    ${ticks.map(v => `<line class="grid-l" x1="${L}" x2="${Wd - R}" y1="${y(v)}" y2="${y(v)}"></line><text class="ax" x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${l?.body && v > 0 ? '+' : ''}${v}</text>`).join('')}
    ${tests.map(([t, n]) => `<line class="test-l" x1="${x(t)}" x2="${x(t)}" y1="${Tp}" y2="${H - B}"></line><text class="ax ax-t" x="${x(t)}" y="${Tp - 8}" text-anchor="middle">${n}</text>`).join('')}
    <line class="test-l" x1="${x(11)}" x2="${x(11)}" y1="${H - B}" y2="${H - B + 6}"></line>
    <text class="ax" x="${x(0)}" y="${H - 8}">11 weeks</text><text class="ax" x="${x(11)}" y="${H - 8}">v2</text>
    <path class="ac" d="${pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)},${y(val(p)).toFixed(1)}`).join('')}"></path>
    ${pts.map(p => `<circle class="ac-d" cx="${x(p.t)}" cy="${y(val(p))}" r="4" data-tip="${p.w}: estimated max ${fmt(val(p))}"></circle>`).join('')}
    ${rp.map(p => `<circle class="real-d" cx="${x(p.t)}" cy="${y(real(p))}" r="6" data-tip="${esc(realTip(p))}"></circle>`).join('')}
    ${rp.length ? `<text class="gl-t" x="${x(rp[rp.length - 1].t) + 10}" y="${y(real(rp[rp.length - 1])) + 4}">${fmt(real(rp[rp.length - 1]))}</text>` : ''}
    <text class="gl-t" x="${x(last.t) + 8}" y="${y(val(last)) - 8}">${fmt(val(last))}</text>
  </svg>`;
  $('progChips').innerHTML = [['total', 'Total'], ...LIFTS.map(x => [x.id, x.name])].map(([id, n]) => `<button type="button" class="chip" data-prog="${id}" aria-pressed="${prog === id}">${n}</button>`).join('');
}

function drawMaxes() {
  const st = stateBefore(add(TODAY, 1));
  let total = 0;
  $('maxes').innerHTML = LIFTS.map(l => { const b = st[l.id].best; total += b; return `<li><span>${l.name}</span><b>${kgText(l, Math.round(b * 2) / 2)}</b></li>`; }).join('');
  $('totalV').textContent = `${Math.round(total * 2) / 2} kg`;
}

/* the strip: the last 3 days, today and the next 6; done days solid, the
   days to come as suggestions */
function drawWeek() {
  $('wkT').textContent = TODAY < START ? `v2 starts ${short(START)}` : 'Last 3 days, the next 6';
  $('wkDays').innerHTML = Array.from({ length: 10 }, (_, i) => {
    const k = add(ANCHOR, i - 3), p = planOf(k).filter(x => x !== 'stretch'), done = SCHED[k]?.done || (doneOn(k, 'stretch') && k < START);
    return `<button type="button" class="wd${k === sel ? ' sel' : ''}${k === TODAY ? ' today' : ''}${k > TODAY || (k === TODAY && !done) ? ' sug' : ''}" data-k="${k}">
      <span class="wd-d">${DOW[dow(k)].slice(0, 1)}</span><b>${dateOf(k).getDate()}</b><span class="wd-s">${p.length ? p.map(x => LABEL[x]).join(' + ') : k < TODAY || k < START ? '·' : 'Rest'}</span>${SCHED[k]?.done ? '<i class="cal-ok"></i>' : ''}</button>`;
  }).join('');
  const on = document.querySelector('.wd.sel'), box = $('wkDays'); if (on) box.scrollLeft += on.getBoundingClientRect().left + on.offsetWidth / 2 - box.getBoundingClientRect().left - box.clientWidth / 2;
}

function liftCard(k, s) {
  const d = SESSION[s], logged = of(k, s);
  const rows = d.list.filter(([, kind]) => kind !== W), rest = d.list.filter(([, kind]) => kind === W);
  return `<div class="card sess" data-s="${s}">
    <div class="sess-h"><b>${d.name}</b><span>${logged.length ? 'Saved' : 'about 45 min'}</span></div>
    ${rows.map(([n, kind]) => {
      if (kind === M) {
        const l = LIFTS.find(x => x.name === n), t = targetOf(l, k), e = logged.find(x => x.lift === l.id);
        const f = form[`${k}|${l.id}`] ||= { kg: e?.kg ?? t.kg, reps: e?.reps ?? t.reps, feel: e?.feel || '' };
        return `<div class="mv log-row" data-l="${l.id}">
          <div class="mv-h"><b>${esc(n)}</b><span class="goal">${t.sets} &times; ${t.reps} at ${kgText(l, t.kg)}</span>${t.test ? '<span class="tag">Test</span>' : t.taper ? '<span class="tag">Taper</span>' : ''}</div>
          <div class="mv-in">
            <label class="mini"><input type="number" inputmode="decimal" step="0.25" min="0" max="500" name="kg" value="${f.kg}" aria-label="${esc(n)} kg"><span>kg</span></label>
            <label class="mini"><input type="number" inputmode="numeric" step="1" min="1" max="30" name="reps" value="${f.reps}" placeholder="${t.reps}" aria-label="${esc(n)} reps"><span>reps</span></label>
            ${feelBtns(f, n)}
          </div></div>`;
      }
      const tr = TRACK[n], e = logged.find(x => x.lift === tr.id), t = cTarget(tr, k), u = tr.unit === 's' ? 's' : 'reps';
      const f = form[`${k}|${tr.id}`] ||= { kg: e?.kg ?? t.kg ?? '', reps: e?.reps ?? t.n, feel: e?.feel || '' };
      return `<div class="mv log-row log-c" data-c="${tr.id}">
        <div class="mv-h"><b>${esc(tr.label || n)}</b><span class="goal">${tr.sets || 3} &times; ${t.n}${u === 's' ? ' s' : ''}${t.kg != null ? ` at ${ckg(tr, t.kg)}` : ''}</span></div>${tr.how ? `<p class="sets">${esc(tr.how)}</p>` : ''}
        <div class="mv-in">
          <label class="mini"><input type="number" inputmode="decimal" step="0.25" min="0" max="500" name="kg" value="${f.kg}" placeholder="kg" aria-label="${esc(n)} kg"><span>kg</span></label>
          <label class="mini"><input type="number" inputmode="numeric" step="1" min="1" max="300" name="reps" value="${f.reps}" placeholder="${t.n}" aria-label="${esc(n)} ${u === 's' ? 'seconds' : 'reps'}"><span>${u}</span></label>
          ${feelBtns(f, n)}
        </div></div>`;
    }).join('')}
    ${rest.length ? `<p class="also">Also: ${rest.map(([n]) => esc(n.charAt(0).toLowerCase() + n.slice(1))).join(', ')}</p>` : ''}
    ${logged.length ? impactOf(k) : ''}
    <div class="sess-f"><button type="button" class="btn" data-save="${s}">${logged.length ? 'Update' : 'Save'}</button><span class="msg" data-msg="${s}"></span></div>
  </div>`;
}

function listCard(k, s) {
  const d = s === 'stretch' ? stretchOf(k) : MOB[s], done = doneOn(k, s), logged = of(k, s);
  if (s === 'stretch') return `<div class="card sess" data-s="${s}">
    <details class="more"><summary><b>Stretching</b> · ${esc(d.name.replace(/^Day \d: /, ''))}, ${d.time}</summary>
      ${d.list.map(([n, , note]) => `<div class="mv"><div class="mv-h"><span>${esc(n)}</span><span class="note">${esc(note)}</span>${vid(n)}</div></div>`).join('')}
    </details>
    <div class="sess-f"><button type="button" class="btn${done ? ' is-done' : ''}" data-done="${s}" aria-pressed="${done}">${done ? 'Done' : 'Mark done'}</button></div>
  </div>`;
  return `<div class="card sess" data-s="${s}">
    <div class="sess-h"><b>Mobility and core ${esc(d.name.replace(/^[AB], /, ''))}</b><span>${logged.length ? 'Saved' : d.time}</span></div>
    ${d.list.map(([n]) => {
      const m = MOVES[n], e = logged.find(x => x.move === m.id), v = e?.v ?? levelOf(m, k);
      const f = form[`${k}|${m.id}`] ||= { feel: e?.feel || '' };
      return `<div class="mv log-row log-m" data-m="${m.id}" data-v="${v}">
        <div class="mv-h"><b>${esc(m.label)}</b><span class="goal">${esc(m.txt(v))}</span>${vid(n)}</div>
        <div class="mv-in">${feelBtns(f, m.label)}</div></div>`;
    }).join('')}
    ${logged.length ? impactOf(k) : ''}
    <div class="sess-f"><button type="button" class="btn" data-savem="${s}">${logged.length ? 'Update' : 'Save'}</button><span class="msg" data-msg="${s}"></span></div>
  </div>`;
}

function drawDay() {
  const k = sel;
  $('dayT').textContent = `${DOW[dow(k)]} ${dateOf(k).getDate()} ${MONTH[dateOf(k).getMonth()]}${k === TODAY ? ', today' : ''}`;
  const open = started(k) && k >= TODAY && !SCHED[k]?.done;
  const now = planOf(k).filter(x => x !== 'stretch' && x !== 'run');
  const chooser = open ? `<div class="chips pick" aria-label="Do another session">${[...ROT, ...MOBS, 'rest'].map(x => `<button type="button" class="chip" data-pick="${x}" aria-pressed="${x === 'rest' ? !now.length : now.includes(x)}">${x === 'rest' ? 'Rest' : LABEL[x]}</button>`).join('')}</div>` : '';
  const runs = of(k, 'run').map(r => `<div class="card sess"><div class="sess-h"><b>Run</b><span>${r.km} km · ${mmss(r.pace)} /km · ${r.dplus || 0} m D+</span></div></div>`).join('');
  $('dayBody').innerHTML = chooser + runs + planOf(k).filter(s => s !== 'run').map(s => SESSION[s] ? liftCard(k, s) : listCard(k, s)).join('');
}

function drawSync() {
  const n = local.length;
  $('copy').textContent = n ? `Copy for Claude (${n})` : 'Copy for Claude';
  $('copy').disabled = !n;
}

/* ── runs: when I want, just tracked: distance, pace, elevation ───── */
const mmss = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
const toSec = t => { const m = String(t).trim().match(/^(\d{1,2})[:'.,](\d{1,2})$/) || String(t).trim().match(/^(\d{1,2})$/); return m ? +m[1] * 60 + (+m[2] || 0) : NaN; };
function drawRuns() {
  const runs = entries().filter(e => e.session === 'run').reverse();
  const month = TODAY.slice(0, 7), km = runs.filter(r => r.day.startsWith(month)).reduce((a, r) => a + r.km, 0);
  const best = runs.filter(r => r.km >= 5).sort((a, b) => a.pace - b.pace)[0];
  $('runSum').textContent = `${Math.round(km * 10) / 10} km this month${best ? ` · best pace on 5 km or more: ${mmss(best.pace)} /km` : ''}`;
  $('runList').innerHTML = runs.length ? runs.slice(0, 12).map(r => `<tr><th scope="row">${short(r.day)}</th><td>${r.km} km</td><td>${mmss(r.pace)} /km</td><td>${r.dplus || 0} m</td><td>${Math.floor(r.km * r.pace / 3600) ? Math.floor(r.km * r.pace / 3600) + 'h' : ''}${mmss(r.km * r.pace % 3600)}</td></tr>`).join('') : '<tr><td colspan="5" class="dim">No run yet</td></tr>';
  if (!$('runDay').value) $('runDay').value = TODAY;
}

function drawAll() { SCHED = schedule(add(ANCHOR, 120)); drawRuns(); drawHead(); drawTrip(); drawWeek(); drawDay(); drawMaxes(); drawProg(); drawSync(); }

/* ── actions ────────────────────────────────────────────────────────── */
function save(k, s, items) {
  /* later days were drawn from the old targets: let them read the new ones */
  for (const f of Object.keys(form)) if (f.slice(0, 10) > k) delete form[f];
  for (let i = local.length - 1; i >= 0; i--) if (local[i].day === k && local[i].session === s) local.splice(i, 1);
  local.push(...items.map(x => ({ day: k, session: s, ...x })));
  keepLocal();
}

document.addEventListener('click', e => {
  const t = e.target;
  const pc = t.closest('[data-prog]');
  if (pc) { prog = pc.dataset.prog; drawProg(); return; }
  const d = t.closest('.wd');
  if (d) { sel = d.dataset.k; drawWeek(); drawDay(); return; }
  if (t.closest('#runSave')) {
    const day = $('runDay').value, km = Number($('runKm').value), pace = toSec($('runPace').value), dplus = Math.round(Number($('runD').value) || 0);
    if (!day || day > TODAY) { $('runMsg').textContent = 'Pick a day up to today.'; return; }
    if (!(km > 0 && km < 100) || !(pace >= 120 && pace <= 1200)) { $('runMsg').textContent = 'Distance in km, pace as min:s per km, like 5:30.'; return; }
    save(day, 'run', [{ km, pace, dplus }]); drawAll(); $('runMsg').textContent = 'Saved.'; return;
  }
  const pk = t.closest('[data-pick]');
  if (pk) { pick[sel] = pk.dataset.pick; drawAll(); return; }
  if (t.closest('#toToday') || (t.closest('#down') && sel !== ANCHOR)) { sel = ANCHOR; drawWeek(); drawDay(); return; }
  const f = t.closest('[data-feel]');
  if (f) {
    const row = f.closest('.log-row'), fk = `${sel}|${row.dataset.l || row.dataset.c || row.dataset.m}`;
    form[fk].feel = f.dataset.feel;
    row.querySelectorAll('[data-feel]').forEach(b => b.setAttribute('aria-checked', b === f));
    return;
  }
  const sv = t.closest('[data-save]');
  if (sv) {
    const s = sv.dataset.save, card = sv.closest('.sess'), msg = card.querySelector('[data-msg]');
    const items = [];
    for (const row of card.querySelectorAll('.log-row.log-c')) {
      const kgv = row.querySelector('[name=kg]').value, rv = row.querySelector('[name=reps]').value;
      if (kgv === '' || rv === '') continue;
      const kg = Number(kgv), reps = Math.round(Number(rv));
      if (!(kg >= 0 && kg <= 500) || !(reps >= 1 && reps <= 300)) { msg.textContent = 'kg from 0 to 500, reps or seconds from 1 to 300'; return; }
      const fc = form[`${sel}|${row.dataset.c}`];
      if (!fc.feel) { msg.textContent = `How did ${NAME[row.dataset.c].toLowerCase()} feel? Tap easy, right or hard.`; return; }
      Object.assign(fc, { kg, reps });
      items.push({ lift: row.dataset.c, kg, reps, feel: fc.feel });
    }
    for (const row of card.querySelectorAll('.log-row:not(.log-c)')) {
      const fk = `${sel}|${row.dataset.l}`, kg = Number(row.querySelector('[name=kg]').value), reps = Math.round(Number(row.querySelector('[name=reps]').value));
      if (!(kg >= 0 && kg <= 500) || !(reps >= 1 && reps <= 60)) { msg.textContent = `${LIFT.get(row.dataset.l).name}: kg from 0 to 500, reps from 1 to 60`; return; }
      if (!form[fk].feel) { msg.textContent = `How did ${LIFT.get(row.dataset.l).name.toLowerCase()} feel? Tap easy, right or hard.`; return; }
      Object.assign(form[fk], { kg, reps });
      items.push({ lift: row.dataset.l, kg, reps, feel: form[fk].feel });
    }
    save(sel, s, items);
    drawAll();
    const m2 = document.querySelector(`[data-msg="${s}"]`); if (m2) m2.textContent = 'Saved.';
    return;
  }
  const sm = t.closest('[data-savem]');
  if (sm) {
    const s = sm.dataset.savem, card = sm.closest('.sess'), msg = card.querySelector('[data-msg]'), items = [];
    for (const row of card.querySelectorAll('.log-row.log-m')) {
      const m = MOVE[row.dataset.m], feel = form[`${sel}|${m.id}`].feel;
      if (!feel) { msg.textContent = `How did ${m.label.toLowerCase()} feel? Tap easy, right or hard.`; return; }
      items.push({ move: m.id, v: Number(row.dataset.v), feel });
    }
    save(sel, s, items);
    drawAll();
    const m2 = document.querySelector(`[data-msg="${s}"]`); if (m2) m2.textContent = 'Saved.';
    return;
  }
  const dn = t.closest('[data-done]');
  if (dn) { const s = dn.dataset.done; save(sel, s, doneOn(sel, s) ? [] : [{ done: true }]); drawAll(); return; }
  if (t.closest('#copy')) {
    const txt = local.map(e => e.session === 'run' ? `${e.day} run: ${e.km} km at ${mmss(e.pace)} /km, ${e.dplus || 0} m up` : e.move ? `${e.day} ${LABEL[e.session]}: ${MOVE[e.move].label} ${MOVE[e.move].txt(e.v)}, ${e.feel}` : e.lift ? `${e.day} ${e.session}: ${NAME[e.lift]} ${e.kg} kg × ${e.reps}${/-iso$/.test(e.lift) ? ' s' : ''}${e.feel ? ', ' + e.feel : ''}` : `${e.day} ${LABEL[e.session]} done`).join('\n');
    const ok = () => { $('syncMsg').textContent = 'Copied. Paste it in the Claude chat.'; };
    navigator.clipboard?.writeText(txt).then(ok, () => { $('syncMsg').textContent = txt; }) ?? ($('syncMsg').textContent = txt);
  }
});

drawAll();

/* the tooltip of the chart: hover or tap a dot */
const tip = document.createElement('div'); tip.className = 'tip'; tip.hidden = true; document.body.append(tip);
document.addEventListener('pointerover', e => {
  const el = e.target.closest('[data-tip]'); if (!el) return;
  tip.textContent = el.dataset.tip; tip.hidden = false;
  const r = el.getBoundingClientRect(), w = tip.getBoundingClientRect();
  tip.style.left = `${Math.min(innerWidth - w.width - 8, Math.max(8, r.left + r.width / 2 - w.width / 2))}px`; tip.style.top = `${Math.max(8, r.top - w.height - 8)}px`;
});
document.addEventListener('pointerout', e => { if (e.target.closest('[data-tip]')) tip.hidden = true; });
let rz = 0; addEventListener('resize', () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(drawProg); });
