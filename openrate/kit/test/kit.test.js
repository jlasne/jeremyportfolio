import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';

process.env.OPENRATE_HOME = fs.mkdtempSync(path.join(os.tmpdir(), 'openrate-'));
const posts = [];
const D = n => new Date(Date.now() - n * 86400000).toISOString();
const mail = http.createServer((q, r) => {
  const u = new URL(q.url, 'http://x'), j = (b, s = 200) => { r.writeHead(s, { 'content-type': 'application/json' }); r.end(JSON.stringify(b)); };
  if (q.headers.authorization !== 'Bearer k') return j({ error: 'no' }, 401);
  if (q.method === 'POST') { let b = ''; q.on('data', d => { b += d; }); q.on('end', () => { posts.push([u.pathname, JSON.parse(b)]); j({ id: 'c9' }); }); return; }
  if (u.pathname === '/newsletters') return j({ newsletters: [{ id: 'n1', slug: 'letters' }, { id: 'n2', slug: 'other' }] });
  if (u.pathname === '/segments') return j({ segments: [{ id: 's1', name: 'Readers' }] });
  if (u.pathname === '/campaigns') return j({ campaigns: [{ id: 'a', newsletterId: 'n1', subject: 'One', sentAt: D(9) }, { id: 'b', newsletterId: 'n2', subject: 'Not ours', sentAt: D(9) }] });
  if (u.pathname === '/campaigns/a/report') return j({ report: { delivered: 200, uniqueOpens: 100, uniqueClicks: 10 } });
  if (u.pathname === '/contacts') return u.searchParams.get('cursor') ? j({ contacts: mail.second }) : j({ contacts: [{ id: 'm1', email: 'A@x.com', status: 'active', tags: ['vip'], subscribedAt: D(200), lastOpenAt: D(1), lastClickAt: D(3) }], nextCursor: '2' });
  j({ error: 'nope' }, 404);
});
mail.second = [{ id: 'm2', email: 'b@x.com', status: 'active', tags: [], subscribedAt: D(200), lastOpenAt: D(1), lastClickAt: null }];
await new Promise(r => mail.listen(0, r));
process.env.OPENRATE_MAILCHEAP_URL = `http://localhost:${mail.address().port}`;
const { use } = await import('../lib/tools.js');
const { facts } = await import('../lib/facts.js');
const { check } = await import('../lib/check.js');
const { numbers } = await import('../lib/store.js');
test.after(() => { mail.close(); fs.rmSync(process.env.OPENRATE_HOME, { recursive: true }); });

const A = (id, x = {}) => ({ id, intent: 'reading', interests: [], objection: 'none', mood: 'unknown', wants_out: false, why: 'clicked once', sure: true, ...x });
const tags = async who => (await use('person', { who, list: 'demo' })).tags.map(t => t.tag);

test('activity limits', () => {
  const n = numbers(), a = c => facts({ status: 'active', events: [], ...c }, { products: [] }, n).activity;
  assert.equal(a({ joined: D(400), lastClick: D(30) }), 'hot');
  assert.equal(a({ joined: D(400), lastClick: D(31) }), 'warm');
  assert.equal(a({ joined: D(400), lastClick: D(60) }), 'warm');
  assert.equal(a({ joined: D(400), lastClick: D(61), lastOpen: D(1) }), 'cooling');
  assert.equal(a({ joined: D(400), lastClick: D(90) }), 'cooling');
  assert.equal(a({ joined: D(400), lastClick: D(91), lastOpen: D(0) }), 'cold');
  assert.equal(a({ joined: D(3) }), 'new');
  assert.equal(a({ joined: D(40), lastOpen: D(2) }), 'warm');
  assert.equal(a({}), 'no data');
});

test('demo: qualify, offers, undo', async () => {
  assert.match((await use('openrate')).next, /demo/);
  const b = await use('bring_contacts', { from: 'demo' });
  assert.equal(b.people, 12);
  const q = await use('next_to_qualify', {});
  assert.ok(!JSON.stringify(q).includes('@example.com'), 'no email address goes to the judge');
  const id = Object.fromEntries(q.people.map(p => [p.first_name, p.id]));
  assert.ok(!id.Mark && !id.Greg && !id.Yuki, 'people without words need no AI');
  const bad = await use('save_answers', { answers: [A(id.Priya, { intent: 'ready' }), A('p999')] });
  assert.equal(bad.saved, 0); assert.equal(bad.refused.length, 2);
  await use('save_answers', { answers: [A(id.Hana, { intent: 'ready', mood: 'happy', interests: ['Coaching'], why: 'asked the price of coaching' }), A(id.Tomasz, { intent: 'curious' }), A(id.Daniel, { mood: 'unhappy' }), A(id.Paul, { wants_out: true })] });
  const rest = q.people.filter(p => !['Hana', 'Tomasz', 'Daniel', 'Paul'].includes(p.first_name)).map(p => A(p.id));
  assert.equal((await use('save_answers', { answers: rest })).left, 0);
  let t = await tags('Hana');
  for (const x of ['hot', 'ready', 'customer', 'upsell ok', 'cross-sell ok', 'testimonial ok', 'coaching']) assert.ok(t.includes(x), x);
  assert.ok((await tags('Tomasz')).includes('sale ok'));
  t = await tags('Daniel'); assert.ok(t.includes('answer first') && !t.some(x => /^(upsell|cross-sell|sale) ok$/.test(x)));
  t = await tags('Paul'); assert.ok(t.includes('leave alone') && !t.includes('sponsor ok'));
  assert.equal((await use('find_people', { text: 'paul' })).left_alone, 1);
  await use('remember', { who: 'Hana', what: 'offer', value: 'Coaching' });
  assert.ok(!(await tags('Hana')).includes('upsell ok'), '14 days of rest');
  await use('undo', {}); assert.ok((await tags('Hana')).includes('upsell ok'));
  await use('remember', { who: 'Hana', what: 'reply', value: 'I changed my mind' });
  assert.equal((await use('next_to_qualify', {})).left, 1, 'new words are judged again');
  await use('undo', {});
  await use('undo', {}); assert.ok((await use('next_to_qualify', {})).left > 5, 'all batches go back in 1 step');
});

test('csv: messy file', async () => {
  const csv = '\uFEFFEmail;First Name;Status;Subscribed At;Tags;Favourite colour\r\n"JO@x.com";"Jo ""J""";subscribed;2026-01-05;"a;b";red\r\nnot-an-email;X;;;;\r\nold@x.com;Old;Unsubscribed;hello;;\r\n';
  const r = await use('bring_contacts', { from: 'csv', content: csv, list: 'Shop' });
  assert.equal(r.added, 2); assert.equal(r.people, 1); assert.equal(r.rows_without_valid_email, 1); assert.equal(r.dates_not_understood, 1);
  assert.deepEqual(r.columns_not_used, ['Favourite colour']);
  assert.equal((await use('person', { who: 'jo@x.com', list: 'shop' })).name, 'Jo "J"');
  await use('bring_contacts', { from: 'csv', content: 'email,status\nold@x.com,active', list: 'shop' });
  assert.equal((await use('person', { who: 'old@x.com', list: 'shop' })).status, 'unsubscribed');
  await assert.rejects(use('find_people', {}), /2 lists/);
  await assert.rejects(use('bring_contacts', { from: 'csv', path: '/etc/passwd', list: 'shop' }), /\.csv/);
});

test('mailcheap: read, leave, draft, never send', async () => {
  await assert.rejects(use('bring_contacts', { from: 'mailcheap' }), /never in the chat/);
  process.env.MAILCHEAP_API_KEY = 'k';
  await assert.rejects(use('bring_contacts', { from: 'mailcheap' }), /letters, other/);
  const r = await use('bring_contacts', { from: 'mailcheap', newsletter: 'letters' });
  assert.equal(r.people, 2); assert.equal(r.past_emails, 1); assert.equal(posts.length, 0);
  mail.second = [];
  assert.equal((await use('bring_contacts', { from: 'mailcheap', newsletter: 'letters' })).left_the_list, 1);
  const e = (await use('lessons', { list: 'letters' })).emails[0];
  assert.equal(e.open_rate, 50); assert.equal(e.click_rate, 5);
  const c = await use('check_email', { list: 'letters', subject: 'Your first 10 minutes', preview: 'It takes 1 pair of shoes.', body: 'Run slow. [See how](https://x.com/a)' });
  assert.equal(c.verdict, 'ready');
  await assert.rejects(use('make_draft', { list: 'letters', draft: c.draft, to: 'Readers', owner_said_yes: false }), /yes/);
  await assert.rejects(use('make_draft', { list: 'letters', draft: c.draft, to: 'Nope', owner_said_yes: true }), /Readers/);
  await use('make_draft', { list: 'letters', draft: c.draft, to: 'readers', owner_said_yes: true });
  assert.deepEqual(posts.map(p => p[0]), ['/campaigns']); assert.equal(posts[0][1].segment, 's1');
  await assert.rejects(use('make_draft', { list: 'letters', draft: c.draft, to: 'Readers', owner_said_yes: true }), /already/);
});

test('email checks', () => {
  const n = numbers(), k = (body, subject = 'Hello there') => check({ subject, preview: 'New fact', body }, n).map(x => x.rule);
  assert.deepEqual(k('Short. [Go](https://x.com/a) or https://x.com/a/'), []);
  assert.ok(k('https://a.com https://b.com').includes('one action'));
  assert.ok(k(Array(26).fill('word').join(' ') + '.').includes('long sentence'));
  assert.ok(k('ok', 'x'.repeat(51)).includes('subject'));
  assert.ok(k('Fast \u2014 and seamless.').join().includes('dashes,empty words'));
  assert.ok(k('Costs [ADD: price].').includes('missing fact'));
});

test('rules and inputs', async () => {
  await use('rules', { topic: 'numbers', number: 'cold_days', value: 120 });
  assert.equal(numbers().cold_days, 120);
  await assert.rejects(use('rules', { topic: 'numbers', number: 'hot_days', value: 100 }), /under/);
  await use('rules', { topic: 'write', add: 'Never use emojis' });
  assert.match((await use('write_email', { goal: 'a click', list: 'letters' })).rules, /Never use emojis/);
  await use('rules', { topic: 'numbers', reset: true }); assert.equal(numbers().cold_days, 90);
  await assert.rejects(use('person', {}), /missing/);
  await assert.rejects(use('person', { who: 1 }), /string/);
  await assert.rejects(use('constructor', {}), /No tool/);
  await Promise.all([...Array(12)].map((_, i) => use('remember', { who: `n${i}@x.com`, what: 'note', value: 'x', list: 'busy' })));
  assert.equal((await use('find_people', { list: 'busy' })).people, 12, '12 at once, 0 lost');
});
