// Where contacts come from: MailCheap, a CSV export from any tool, or the demo.
import fs from 'node:fs';
import path from 'node:path';
import { Say } from './store.js';

const API = process.env.OPENRATE_MAILCHEAP_URL || 'https://mailcheap.ai/api/v1';
const key = () => { const k = (process.env.MAILCHEAP_API_KEY || '').trim(); return k && !k.startsWith('${') ? k : ''; };
export const connected = () => !!key();
const wait = t => new Promise(r => setTimeout(r, t));

async function call(p, body) {
  if (!key()) throw new Say('MailCheap is not plugged in yet. Ask the owner to paste a MailCheap API key in the OpenRate settings of this app (MAILCHEAP_API_KEY), never in the chat. No account: https://mailcheap.ai/?via=jeremy (affiliate link). A CSV export works too.');
  for (let i = 0; ; i++) {
    let r;
    try {
      r = await fetch(API + p, { method: body ? 'POST' : 'GET', headers: { Authorization: `Bearer ${key()}`, 'Content-Type': 'application/json' }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(30000) });
    } catch (e) {
      // a write that timed out may have worked: never repeat it blindly
      if (body) throw new Say('MailCheap did not answer. Look in MailCheap, Campaigns, before you try again: the draft may exist.');
      if (i < 2) { await wait(1000); continue; }
      throw new Say('MailCheap did not answer. Try again in a minute.');
    }
    if (r.status === 429 && i < 5) { await wait(Math.min(20000, (Number(r.headers.get('retry-after')) || 5) * 1000)); continue; }
    const j = await r.json().catch(() => ({}));
    if (r.ok) return j;
    if (r.status === 401 || r.status === 403) throw new Say('MailCheap refused the key. It needs a full access key, pasted in the OpenRate settings.');
    const e = new Say(`MailCheap answered ${r.status} on ${p.split('?')[0]}: ${JSON.stringify(j).slice(0, 200)}`);
    e.status = r.status;
    throw e;
  }
}
const q = encodeURIComponent;

export async function newsletter(want) {
  const all = (await call('/newsletters')).newsletters || [];
  const w = want || process.env.MAILCHEAP_NEWSLETTER || '';
  const names = all.map(x => x.slug).join(', ');
  if (w && !w.startsWith('${')) {
    const hit = all.find(x => [x.slug, x.id, x.name].some(v => v && String(v).toLowerCase() === w.toLowerCase()));
    if (!hit) throw new Say(`MailCheap has no newsletter called "${w}". It has: ${names}.`);
    return hit;
  }
  if (all.length === 1) return all[0];
  throw new Say(all.length ? `MailCheap has ${all.length} newsletters: ${names}. Ask the owner which one, then pass it as "newsletter".` : 'MailCheap has no newsletter yet.');
}

export async function pull(nl) {
  const people = [];
  let cursor;
  do {
    const p = await call(`/contacts?newsletter=${q(nl.slug)}&status=active&limit=100${cursor ? `&cursor=${q(cursor)}` : ''}`);
    for (const c of p.contacts || []) people.push({
      email: c.email, name: c.name || [c.firstName, c.lastName].filter(Boolean).join(' '), mailcheap: c.id, status: 'active', source: c.source || '',
      joined: c.subscribedAt, lastOpen: c.lastOpenAt, lastClick: c.lastClickAt, tags: c.tags || [],
    });
    if (p.nextCursor && p.nextCursor === cursor) throw new Say('MailCheap repeated a page. Nothing was saved. Try again.');
    cursor = p.nextCursor;
  } while (cursor);

  const sent = ((await call(`/campaigns?newsletter=${q(nl.slug)}&status=sent&limit=20`)).campaigns || []).filter(c => !c.newsletterId || c.newsletterId === nl.id);
  const emails = [];
  let reports = true;
  for (const c of sent) {
    let s = c.stats || c;
    if (reports && numbersOf(s).open_rate == null) {
      try { const r = await call(`/campaigns/${q(c.id)}/report`); s = r.report || r.stats || r; } catch (e) { if (!e.status) throw e; reports = false; }
    }
    emails.push({ id: c.id, subject: c.subject, at: c.sentAt, ...numbersOf(s) });
  }
  return { people, emails };
}

// Rates in percent. Anything not clearly there stays empty: never a guess.
export function numbersOf(s) {
  const num = (...k) => { for (const x of k) if (typeof s?.[x] === 'number') return s[x]; return null; };
  const delivered = num('delivered', 'deliveredCount');
  const opens = num('uniqueOpens', 'opened', 'openedCount'), clicks = num('uniqueClicks', 'clicked', 'clickedCount');
  const rate = x => (delivered && x != null && x <= delivered ? Math.round((x / delivered) * 10000) / 100 : null);
  return { delivered, open_rate: rate(opens), click_rate: rate(clicks) };
}

export const segments = async nl => ((await call(`/segments?newsletter=${q(nl.slug)}`)).segments || []).map(s => ({ id: s.id, name: s.name }));
export const draft = (nl, d, segment) => call('/campaigns', { newsletter: nl.slug, format: 'markdown', subject: d.subject, previewText: d.preview, content: d.body, ...(segment ? { segment } : {}) });

// ---------- CSV ----------
export function csv(text) {
  text = text.replace(/^\uFEFF/, '');
  const head = text.split(/\r?\n/, 1)[0];
  const sep = [',', ';', '\t'].sort((a, b) => head.split(b).length - head.split(a).length)[0];
  const rows = [];
  let row = [], cell = '', inside = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inside) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else inside = false; } else cell += ch; }
    else if (ch === '"' && !cell) inside = true;
    else if (ch === sep) { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter(r => r.some(x => x.trim()));
}
const COLUMNS = {
  email: ['email', 'email address', 'e-mail', 'mail'], name: ['name', 'full name'], first: ['first name', 'firstname', 'first'], lastn: ['last name', 'lastname', 'surname'],
  status: ['status', 'state'], source: ['source', 'signup source', 'utm source', 'form', 'acquisition source'], country: ['country', 'location'],
  joined: ['joined', 'subscribed at', 'subscribed', 'signup date', 'created at', 'created', 'date added', 'confirm time', 'optin time', 'subscribe date'],
  lastOpen: ['last open', 'last opened', 'last open at', 'last opened at'], lastClick: ['last click', 'last clicked', 'last click at', 'last clicked at'],
  tags: ['tags', 'tag'], owns: ['owns', 'products', 'product', 'purchases', 'bought'], reply: ['reply', 'last reply', 'replies'], note: ['note', 'notes'], clicked: ['clicked', 'clicked topics', 'topics'],
};
const date = s => { const t = Date.parse(String(s).trim()); return t ? new Date(t).toISOString() : null; };
const split = s => String(s || '').split(/[,;|]/).map(x => x.trim()).filter(Boolean);
const GONE = /unsub|bounce|clean|complain|spam|inactive|deleted|suppress/i;

export function fromCsv(text) {
  const [head, ...rows] = csv(text);
  if (!head) throw new Say('The file is empty.');
  const norm = head.map(h => h.trim().toLowerCase().replace(/[_-]+/g, ' '));
  const at = {};
  for (const [k, names] of Object.entries(COLUMNS)) { const i = norm.findIndex(h => names.includes(h) || (k === 'email' && names.includes(h.replace('-', ' ')))); if (i >= 0) at[k] = i; }
  if (at.email == null) throw new Say(`No email column. The columns are: ${head.join(', ')}.`);
  const used = new Set(Object.values(at)), people = [], skipped = [];
  let badDates = 0;
  rows.forEach((r, i) => {
    const v = k => (at[k] == null ? '' : (r[at[k]] || '').trim());
    const d = k => { const s = v(k); if (!s) return null; const x = date(s); if (!x) badDates++; return x; };
    const email = v('email').toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { skipped.push(i + 2); return; }
    const events = [];
    if (v('reply')) events.push({ type: 'reply', text: v('reply').slice(0, 2000), at: null });
    if (v('note')) events.push({ type: 'note', text: v('note').slice(0, 2000), at: null });
    for (const t of split(v('clicked'))) events.push({ type: 'click', what: t, at: null });
    people.push({ email, name: v('name') || [v('first'), v('lastn')].filter(Boolean).join(' '), status: GONE.test(v('status')) ? v('status').toLowerCase() : 'active', source: v('source'), country: v('country'), joined: d('joined'), lastOpen: d('lastOpen'), lastClick: d('lastClick'), tags: split(v('tags')), owns: split(v('owns')), events });
  });
  return { people, skipped, badDates, ignored: head.filter((_, i) => !used.has(i)) };
}
export function readFile(p) {
  if (!/\.(csv|tsv|txt)$/i.test(p)) throw new Say('Give a .csv, .tsv or .txt file.');
  const full = path.resolve(p.replace(/^~(?=\/)/, process.env.HOME || '~'));
  if (!fs.existsSync(full)) throw new Say(`No file at ${full}.`);
  if (fs.statSync(full).size > 30e6) throw new Say('The file is over 30 MB. Split it in 2.');
  return fs.readFileSync(full, 'utf8');
}

// ---------- Demo: 12 invented people of a running newsletter ----------
export function demo(now = Date.now()) {
  const d = n => new Date(now - n * 86400000).toISOString();
  const P = (name, joined, open, click, owns, source, events = [], extra = {}) => ({ name, email: `${name.split(' ')[0].toLowerCase()}@example.com`, status: 'active', joined: d(joined), lastOpen: open == null ? null : d(open), lastClick: click == null ? null : d(click), owns, source, tags: [], events, ...extra });
  const r = (n, text, answered = true) => ({ type: 'reply', at: d(n), text, answered }), k = (n, what) => ({ type: 'click', at: d(n), what });
  return {
    me: { about: 'A running newsletter for people who train 2 or 3 times a week.', voice: 'Short, warm, a bit funny.', products: [{ name: 'Race day guide', price: '$19', next: '12-week plan', pairs_with: 'Strength course' }, { name: '12-week plan', price: '$49', next: 'Coaching', pairs_with: 'Strength course' }, { name: 'Strength course', price: '$39', next: '', pairs_with: 'Race day guide' }, { name: 'Coaching', price: '$99 a month', next: '', pairs_with: '' }] },
    people: [
      P('Hana Kovac', 210, 1, 2, ['12-week plan'], 'site', [k(2, 'strength'), k(9, 'coaching'), r(6, 'The plan got me under 50 minutes! Do you coach people one on one? What does it cost?')]),
      P('Tomasz Nowak', 95, 2, 5, [], 'podcast', [k(5, 'race day'), r(8, 'My first half marathon is in March and I have no idea what to eat that morning.')]),
      P('Lena Fischer', 300, 3, 12, ['Race day guide', 'Strength course'], 'friend', [k(12, 'pacing'), r(20, 'Loved the strength course, my knees thank you.')]),
      P('Daniel Reyes', 180, 4, 15, ['Race day guide'], 'site', [r(3, 'I paid and the download link is dead. Second time I write. Not great.', false)]),
      P('Aisha Bello', 60, 2, 4, [], 'instagram', [k(4, 'strength'), k(11, 'strength'), r(10, 'Looks good but $39 is a lot for me right now.')]),
      P('Mark Olsen', 400, 6, 130, [], 'site', []), P('Ines Costa', 45, 5, 40, [], 'podcast', [k(40, 'recovery')]),
      P('Greg Hall', 260, 140, 150, [], 'giveaway', []), P('Yuki Tanaka', 5, 1, null, [], 'site', []),
      P('Priya Shah', 120, 3, 75, [], 'friend', [k(75, 'injury')]),
      P('Paul Meyer', 150, 8, 22, [], 'site', [r(7, 'Please take me off this, too many emails.')]),
      P('Sofia Lind', 33, 2, 6, [], 'instagram', [k(6, 'pacing'), r(5, 'Thanks, nice one today!')]),
    ],
    emails: [['The 10 minutes before the start', 5, 52.1, 7.9], ['Two lifts that fix a weak stride', 12, 47.3, 9.4], ['Find your easy pace', 19, 55.0, 6.1], ['Our story so far', 26, 41.2, 1.8]].map(([subject, n, open_rate, click_rate], i) => ({ id: `demo-${i}`, subject, at: d(n), delivered: 1040, open_rate, click_rate })),
  };
}
