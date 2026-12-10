/* jeremylasne.com/workout/v2: the app after the 11 weeks.

   A calendar that plans itself: pull on Monday, push on Wednesday, legs on
   Friday, mobility and core A (home) on Tuesday and B (gym) on Saturday,
   15 minutes of stretching every day in 3 routines that rotate.

   The weight follows the feeling. Each lift has a training max, 95 % of its
   best estimated 1-rep max at the start. Every top set I log moves it: easy
   +2.5 kg, right +1.25 kg, hard -2.5 kg. A block is 6 weeks: 6, 5, 4, 3, 2
   reps, then a test of the 1-rep max, and the next block starts again at
   95 % of the new max. A day's target is the training max read at its reps
   (Epley), rounded to 1.25 kg. */

import { LIFTS, LIFT, DAYS, EXTRA, DAILY, C, M, est, repMax, kgText, repsText, vid, esc } from '/workout/program.js';
import { RECORD } from '/workout/record.js';
import { START, LOG } from '/workout/v2/plan.js';

const REPS = [6, 5, 4, 3, 2, 1];
const FEEL = { easy: 2.5, right: 1.25, hard: -2.5 };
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

/* ── the plan of a day ──────────────────────────────────────────────── */
const LIFT_DAY = { 0: 'pull', 2: 'push', 4: 'legs' };
const MOB_DAY = { 1: 'mob-a', 5: 'mob-b' };
const SESSION = { pull: DAYS.find(d => d.id === 'pull'), push: DAYS.find(d => d.id === 'push'), legs: DAYS.find(d => d.id === 'leg') };
const MOB = { 'mob-a': EXTRA[0], 'mob-b': EXTRA[1] };

const weekIdx = k => Math.floor(diff(START, k) / 7);       /* 0: block 1, week 1 */
const blockOf = k => Math.floor(weekIdx(k) / 6) + 1;
const repsOf = k => REPS[((weekIdx(k) % 6) + 6) % 6];
const isTest = k => repsOf(k) === 1;
const started = k => k >= START;
function planOf(k) {
  const out = [];
  if (started(k) && LIFT_DAY[dow(k)]) out.push(LIFT_DAY[dow(k)]);
  if (started(k) && MOB_DAY[dow(k)]) out.push(MOB_DAY[dow(k)]);
  out.push('stretch');
  return out;
}
const stretchOf = k => DAILY[((diff(START, k) % 3) + 3) % 3];
const LABEL = { pull: 'Pull', push: 'Push', legs: 'Legs', 'mob-a': 'Core A', 'mob-b': 'Core B', stretch: 'Stretch' };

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
/* the state of every lift just before day k: best estimated max, training max */
function stateBefore(k) {
  const st = Object.fromEntries(LIFTS.map(l => { const b = bestV1(l); return [l.id, { best: b, tm: round(b * .95), from: 'v1' }]; }));
  for (const e of entries()) {
    if (!e.lift || e.day >= k || !st[e.lift]) continue;
    const l = LIFT.get(e.lift), s = st[e.lift], ex = est(l, e.kg, e.reps || 1);
    s.best = Math.max(s.best, ex);
    if (isTest(e.day)) s.tm = round(s.best * .95);
    else s.tm = round(s.tm + (FEEL[e.feel] || 0));
  }
  return st;
}
function targetOf(l, k) {
  const s = stateBefore(k)[l.id], r = repsOf(k);
  return { reps: r, kg: isTest(k) ? Math.ceil(s.best / STEP) * STEP : round(repMax(l, s.tm, r)), tm: s.tm, best: s.best };
}

/* ── drawing ────────────────────────────────────────────────────────── */
let sel = TODAY < START ? START : TODAY;
let view = sel.slice(0, 7);                       /* YYYY-MM shown in the calendar */
const form = {};                                  /* per lift: kg, reps, feel being typed */

function drawHead() {
  $('status').textContent = started(TODAY)
    ? `Block ${blockOf(TODAY)}, week ${(weekIdx(TODAY) % 6) + 1} · ${isTest(TODAY) ? 'test the 1-rep max' : repsText(repsOf(TODAY)) + ' per top set'}`
    : `Starts ${DOW[dow(START)]} ${dateOf(START).getDate()} ${MON[dateOf(START).getMonth()]}, in ${diff(TODAY, START)} days`;
}

function drawMaxes() {
  const next = k => { let d = k; for (let i = 0; i < 8; i++, d = add(d, 1)) if (started(d) && LIFT_DAY[dow(d)]) return d; return null; };
  const nd = next(TODAY < START ? START : TODAY);
  const st = stateBefore(add(TODAY, 1));
  let total = 0;
  $('maxes').innerHTML = LIFTS.map(l => {
    const s = st[l.id]; total += s.best;
    const day = (() => { let d = nd; for (let i = 0; i < 15 && d; i++, d = add(d, 1)) if (LIFT_DAY[dow(d)] && SESSION[LIFT_DAY[dow(d)]].lifts.includes(l.id) && !of(d, LIFT_DAY[dow(d)]).some(e => e.lift === l.id)) return d; return null; })();
    const t = day && targetOf(l, day);
    return `<li><div class="lift"><span class="lift-n">${l.name}</span><b class="lift-v">${kgText(l, Math.round(s.best * 2) / 2)}</b>
      ${t ? `<span class="lift-g">Next, ${DOW[dow(day)].slice(0, 3)} ${dateOf(day).getDate()}: ${kgText(l, t.kg)} &times; ${t.reps}</span>` : ''}</div></li>`;
  }).join('');
  $('totalV').textContent = `${Math.round(total * 2) / 2} kg`;
}

function drawCalendar() {
  const [y, m] = view.split('-').map(Number);
  const first = `${y}-${pad(m)}-01`, start = add(first, -dow(first));
  $('calT').textContent = `${MONTH[m - 1]} ${y}`;
  const cells = [];
  for (let i = 0; i < 42; i++) {
    const k = add(start, i);
    if (i >= 35 && k.slice(0, 7) !== view) break;
    const p = planOf(k).filter(s => s !== 'stretch');
    const done = planOf(k).filter(s => doneOn(k, s)).length;
    cells.push(`<button type="button" class="cal-d${k.slice(0, 7) !== view ? ' out' : ''}${k === TODAY ? ' today' : ''}${k === sel ? ' sel' : ''}" data-k="${k}" aria-label="${DOW[dow(k)]} ${dateOf(k).getDate()} ${MONTH[dateOf(k).getMonth()]}${p.length ? ': ' + p.map(s => LABEL[s]).join(', ') : ''}">
      <span class="cal-n">${dateOf(k).getDate()}${done ? '<i class="cal-ok" aria-hidden="true"></i>' : ''}</span>
      ${p.map(s => `<span class="cal-s s-${s}">${LABEL[s]}</span>`).join('')}
    </button>`);
  }
  $('calGrid').innerHTML = cells.join('');
}

function liftCard(k, s) {
  const d = SESSION[s], logged = of(k, s), test = isTest(k);
  return `<div class="day sess" data-s="${s}">
    <span class="day-h"><b>${d.name}</b><span class="day-t">${test ? 'Test day' : repsText(repsOf(k)) + ' per top set'}</span></span>
    <ol class="ex">${d.list.map(([n, kind, note]) => {
      if (kind !== M) return `<li class="${kind === C ? 'ex-c' : ''}"><span class="ex-n">${esc(n)}</span>${note ? `<ul class="ex-sets"><li>${esc(note)}</li></ul>` : ''}</li>`;
      const l = LIFTS.find(x => x.name === n), t = targetOf(l, k), e = logged.find(x => x.lift === l.id);
      const f = form[`${k}|${l.id}`] ||= { kg: e?.kg ?? t.kg, reps: e?.reps ?? t.reps, feel: e?.feel || '' };
      return `<li class="ex-max"><span class="ex-n">${esc(n)}<span class="tag tag-max">${kgText(l, t.kg)} &times; ${t.reps}</span></span>
        <ul class="ex-sets"><li>${test ? 'Warm up, then one heavy single: the new max' : `Light load, then the top set of ${t.reps}, then 2 sets of ${t.reps} at 90 %`}</li></ul>
        <div class="log-row" data-l="${l.id}">
          <label class="fld"><span>kg</span><input type="number" inputmode="decimal" step="0.25" min="0" max="500" name="kg" value="${f.kg}"></label>
          <label class="fld"><span>Reps</span><input type="number" inputmode="numeric" step="1" min="1" max="30" name="reps" value="${f.reps}"></label>
          <div class="fld"><span>How did it feel?</span><div class="feel" role="radiogroup" aria-label="How did ${esc(n)} feel?">${FEELS.map(([v, t]) => `<button type="button" role="radio" aria-checked="${f.feel === v}" data-feel="${v}" class="f-${v}">${t}</button>`).join('')}</div></div>
        </div></li>`;
    }).join('')}</ol>
    <div class="sess-foot"><button type="button" class="btn" data-save="${s}">${logged.length ? 'Update' : 'Save'}</button><span class="msg" data-msg="${s}">${logged.length ? 'Saved' : ''}</span></div>
  </div>`;
}

function listCard(k, s) {
  const d = s === 'stretch' ? stretchOf(k) : MOB[s], done = doneOn(k, s);
  const title = s === 'stretch' ? `Stretching, ${d.name.toLowerCase()}` : `Mobility and core ${d.name}`;
  return `<div class="day sess" data-s="${s}">
    <span class="day-h"><b>${esc(title)}</b><span class="day-t">${d.time}</span></span>
    <ol class="ex">${d.list.map(([n, kind, note]) => `<li><span class="ex-n">${esc(n)}</span><span class="ex-meta">${kind !== 'Stretch' ? `<span class="tag">${kind}</span>` : ''}<span class="note">${esc(note)}</span>${vid(n)}</span></li>`).join('')}</ol>
    <div class="sess-foot"><button type="button" class="btn${done ? ' is-done' : ''}" data-done="${s}" aria-pressed="${done}">${done ? 'Done' : 'Mark done'}</button></div>
  </div>`;
}

function drawDay() {
  const k = sel;
  $('dayT').textContent = `${DOW[dow(k)]} ${dateOf(k).getDate()} ${MONTH[dateOf(k).getMonth()]}${k === TODAY ? ', today' : ''}`;
  $('dayS').textContent = started(k) ? `Block ${blockOf(k)}, week ${(weekIdx(k) % 6) + 1}` : 'Before block 1';
  $('dayBody').innerHTML = planOf(k).map(s => SESSION[s] ? liftCard(k, s) : listCard(k, s)).join('');
}

function drawSync() {
  const n = local.length;
  $('syncN').textContent = n ? `${n} line${n > 1 ? 's' : ''} saved on this device` : 'Nothing saved on this device yet';
  $('copy').disabled = !n;
}

function drawAll() { drawHead(); drawMaxes(); drawCalendar(); drawDay(); drawSync(); }

/* ── actions ────────────────────────────────────────────────────────── */
function save(k, s, items) {
  for (let i = local.length - 1; i >= 0; i--) if (local[i].day === k && local[i].session === s) local.splice(i, 1);
  local.push(...items.map(x => ({ day: k, session: s, ...x })));
  keepLocal();
}

document.addEventListener('click', e => {
  const t = e.target;
  const d = t.closest('.cal-d');
  if (d) { sel = d.dataset.k; if (sel.slice(0, 7) !== view) view = sel.slice(0, 7); drawCalendar(); drawDay(); return; }
  const nav = t.closest('[data-nav]');
  if (nav) { const [y, m] = view.split('-').map(Number), dd = new Date(y, m - 1 + +nav.dataset.nav, 1); view = `${dd.getFullYear()}-${pad(dd.getMonth() + 1)}`; drawCalendar(); return; }
  if (t.closest('#toToday')) { sel = TODAY; view = TODAY.slice(0, 7); drawCalendar(); drawDay(); return; }
  const f = t.closest('[data-feel]');
  if (f) {
    const row = f.closest('.log-row'), fk = `${sel}|${row.dataset.l}`;
    form[fk].feel = f.dataset.feel;
    row.querySelectorAll('[data-feel]').forEach(b => b.setAttribute('aria-checked', b === f));
    return;
  }
  const sv = t.closest('[data-save]');
  if (sv) {
    const s = sv.dataset.save, card = sv.closest('.sess'), msg = card.querySelector('[data-msg]');
    const items = [];
    for (const row of card.querySelectorAll('.log-row')) {
      const fk = `${sel}|${row.dataset.l}`, kg = Number(row.querySelector('[name=kg]').value), reps = Math.round(Number(row.querySelector('[name=reps]').value));
      if (!(kg >= 0 && kg <= 500) || !(reps >= 1 && reps <= 30)) { msg.textContent = 'kg from 0 to 500, reps from 1 to 30'; return; }
      if (!form[fk].feel) { msg.textContent = `How did ${LIFT.get(row.dataset.l).name.toLowerCase()} feel? Tap easy, right or hard.`; return; }
      Object.assign(form[fk], { kg, reps });
      items.push({ lift: row.dataset.l, kg, reps, feel: form[fk].feel });
    }
    save(sel, s, items);
    drawAll();
    const m2 = document.querySelector(`[data-msg="${s}"]`); if (m2) m2.textContent = 'Saved. The next targets moved.';
    return;
  }
  const dn = t.closest('[data-done]');
  if (dn) { const s = dn.dataset.done; save(sel, s, doneOn(sel, s) ? [] : [{ done: true }]); drawAll(); return; }
  if (t.closest('#copy')) {
    const txt = local.map(e => e.lift ? `${e.day} ${e.session}: ${LIFT.get(e.lift).name} ${e.kg} kg × ${e.reps}, ${e.feel}` : `${e.day} ${LABEL[e.session]} done`).join('\n');
    const ok = () => { $('syncMsg').textContent = 'Copied. Paste it in the Claude chat.'; };
    navigator.clipboard?.writeText(txt).then(ok, () => { $('syncMsg').textContent = txt; }) ?? ($('syncMsg').textContent = txt);
  }
});

drawAll();
