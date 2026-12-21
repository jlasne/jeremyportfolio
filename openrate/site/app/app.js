const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const view = $('#view'), calm = matchMedia('(prefers-reduced-motion: reduce)');
const days = d => Math.round((Date.parse(TODAY) - Date.parse(d)) / 864e5);
const day = d => new Date(d + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const count = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
const pct = (a, b) => (a / b * 100).toFixed(1) + '%';
const first = c => c.name.split(' ')[0];

/* ---------- Rules: every label is computed from what the person did ---------- */
function read(c) {
  const got = [...c.strip].filter(x => x !== ' '), n = k => got.filter(x => x === k).length;
  const clicks = n('c'), replies = n('r'), opens = got.length - n('.'), topics = {};
  [...c.strip].forEach((x, i) => { if (x === 'c') topics[EMAILS[i].topic] = (topics[EMAILS[i].topic] || 0) + 1; });
  const top = Object.entries(topics).sort((a, b) => b[1] - a[1])[0];
  const points = [[count(opens, 'open'), opens * 2], [count(clicks, 'click'), clicks * 8], [count(replies, 'reply', 'replies'), replies * 15], ['2 clicks on one topic', top && top[1] > 1 ? 10 : 0]];
  const score = points.reduce((s, p) => s + p[1], 0), rate = opens / got.length;
  const silent = got.length >= 4 && got.slice(-4).every(x => x === '.');
  const group = days(c.joined) < 14 ? 'New' : opens === 0 ? 'Email list' : silent ? 'Second chance' : clicks >= 2 || replies ? 'Fan' : 'Reader';
  const activity = rate >= .75 ? 'Often' : rate >= .25 ? 'Sometimes' : opens ? 'Rarely' : 'Never';
  const intent = score >= 60 ? 'Hot' : score >= 30 ? 'Curious' : 'Cold';
  const pays = !!c.owns.length, since = c.lastOffer ? days(c.lastOffer) : null, happy = c.reply && c.reply.mood === 'Happy';
  const block = c.problem ? 'Open problem, answer first' : since !== null && since < 7 ? `Last offer ${since} days ago` : '';
  const cross = Object.keys(topics).find(t => topics[t] > 1 && !c.owns.includes(t));
  const rule = (ok, yes, no) => block ? [false, block] : [ok, ok ? yes : no];
  const offers = {
    Sale: rule(!pays && intent === 'Hot', `Hot, and owns nothing yet`, pays ? 'Already a customer' : `Intent is ${intent.toLowerCase()}`),
    Upsell: rule(pays && group === 'Fan' && days(c.since) >= 30, `Customer for ${days(c.since)} days, and active`, pays ? 'Too quiet for now' : 'Owns nothing yet'),
    'Cross-sell': rule(pays && !!cross, cross && `${topics[cross]} clicks on ${cross.toLowerCase()}`, pays ? 'No strong second topic' : 'Owns nothing yet'),
    Promo: rule(!pays && intent === 'Curious' && since > 60, `Curious, last offer ${since} days ago`, pays ? 'Already a customer' : intent !== 'Curious' ? `Intent is ${intent.toLowerCase()}` : 'An offer in the last 60 days'),
    Sponsor: rule(c.partner && group === 'Fan', 'Accepts partner emails, and clicks', c.partner ? 'Too quiet for now' : 'Said no to partner emails'),
    Testimonial: rule(pays && happy, 'Customer with a happy reply', pays ? 'No happy reply yet' : 'Owns nothing yet')
  };
  return { clicks, replies, opens, got: got.length, topics, top, points, score, group, activity, intent, pays, offers, since };
}
const total = e => e.groups.reduce((t, g) => ({ sent: t.sent + g[1], open: t.open + g[2], click: t.click + g[3], reply: t.reply + g[4] }), { sent: 0, open: 0, click: 0, reply: 0 });

/* The rest of the list: money, next step and summary come from the same rules */
const months = d => Math.floor(days(d) / 30.4) + 1;
MORE.forEach(c => {
  c.spent = c.own.reduce((s, [p, d]) => s + ({ Strength: 39, 'Race day': 19 }[p] || { Pacing: 12, Injury: 90 }[p] * months(d)), 0);
  const sub = c.own.find(o => o[0] === 'Pacing' || o[0] === 'Injury'); if (sub) { const n = +sub[1].slice(8); c.renews = `${n} ${n > 21 ? 'Dec' : 'Jan'}`; }
  const r = read(c), yes = k => r.offers[k][0], topic = r.top && r.top[0], cross = Object.keys(r.topics).find(t => r.topics[t] > 1 && !c.owns.includes(t));
  [c.next, c.why] = r.group === 'New' ? ['Ask what they train for', `Joined ${days(c.joined)} days ago.`]
    : r.group === 'Email list' ? ['Rare offers only', 'No sign of life in 8 emails.'] : r.group === 'Second chance' ? ['Send the last chance email', '4 emails in a row without an open.']
    : c.reply && c.reply.mood === 'Annoyed' ? ['Pause offers for 30 days', 'Did not like the offer at the top.']
    : yes('Cross-sell') ? [`Offer the ${PRODUCTS[cross].name}`, `${r.topics[cross]} clicks on ${cross.toLowerCase()}.`] : yes('Testimonial') ? ['Ask for a testimonial', 'Happy customer.']
    : yes('Sale') ? [`Offer the ${PRODUCTS[topic].name}`, `Score of ${r.score}, and owns nothing yet.`] : yes('Promo') ? [topic === 'Pacing' ? 'Give a free first month' : `Discount the ${PRODUCTS[topic].name}`, `Curious, last offer ${r.since} days ago.`]
    : r.opens > 5 && !r.clicks ? ['Ask 1 easy question', `${r.opens} opens, 0 clicks.`] : ['Keep sending', `${r.opens} of the last ${r.got} emails opened.`];
  const has = c.owns.map(o => PRODUCTS[o].name).join(' and ');
  c.summary = `${c.told === 'Unknown' ? '' : c.told + '. '}${has ? `Owns the ${has}. ` : ''}${r.clicks ? `${count(r.clicks, 'click')}, best on ${topic.toLowerCase()}.` : r.opens ? `Opened ${r.opens} of ${r.got}, clicked none.` : 'Silent for 8 emails.'}`;
  CONTACTS.push(c);
});

/* ---------- Smart tags: as many as the facts allow, each with its reason ---------- */
const cache = {};
function smart(c) {
  if (cache[c.id]) return cache[c.id];
  const r = read(c), t = [], add = (kind, ok, tag, why) => ok && t.push({ kind, tag, why }), on = p => [...p].filter(x => 'ocr'.includes(x)).length;
  const h = parseInt(c.hour), swing = on(c.strip.slice(4)) - on(c.strip.slice(0, 4)), rep = c.reply;
  add('Intent', 1, small(r.intent), `Score of ${r.score}`);
  Object.entries(r.offers).forEach(([k, [ok, why]]) => add('Ready for', ok, small(k) + ' ok', why));
  if (rep) { add('Replies', 1, 'replied', `Email ${rep.n}`); add('Replies', !rep.answered, 'waiting for an answer', 'Reply still open'); add('Replies', rep.objection !== 'None', 'objection: ' + small(rep.objection), rep.text); add('Replies', 1, 'mood: ' + small(rep.mood), rep.text); add('Replies', 1, 'needs: ' + small(rep.need), rep.text); }
  Object.entries(r.topics).sort((a, b) => b[1] - a[1]).forEach(([k, n]) => add('Interests', 1, small(k), count(n, 'click')));
  add('Interests', r.clicks && c.format !== 'Unknown', 'likes ' + small(c.format), 'From the links clicked');
  add('Activity', 1, small(r.group), 'From the last 8 emails'); add('Activity', 1, r.activity === 'Never' ? 'never opens' : `opens ${small(r.activity)}`, `${r.opens} of ${r.got} emails`);
  add('Activity', r.clicks > 1, 'clicker', count(r.clicks, 'click')); add('Activity', r.opens && !r.clicks && !r.replies, 'opens only', '0 clicks, 0 replies');
  add('Activity', r.got === 8 && swing > 1, 'rising', 'More opens in the last 4 emails'); add('Activity', r.got === 8 && swing < -1, 'fading', 'Fewer opens in the last 4 emails');
  add('Activity', !isNaN(h), h < 5 || h > 21 ? 'night reader' : h < 11 ? 'morning reader' : h < 17 ? 'day reader' : 'evening reader', `Usually around ${c.hour}`);
  add('Customer', 1, r.pays ? 'customer' : c.former ? 'former customer' : 'free', r.pays ? `Since ${day(c.since)}` : c.former ? `Had the ${c.former}` : 'Owns nothing yet');
  c.owns.forEach(o => add('Customer', 1, 'has ' + PRODUCTS[o].name, PRODUCTS[o].price)); add('Customer', c.owns.some(o => /month/.test(PRODUCTS[o].price)), 'pays monthly', `Renews ${c.renews}`); add('Customer', c.spent >= 100, 'spent $100+', `$${c.spent}`);
  add('Profile', 1, c.country, 'Country'); add('Profile', 1, 'from ' + (/^Page/.test(c.source) ? 'the site' : /^Friend/.test(c.source) ? 'a friend' : /Podcast/.test(c.source) ? 'the podcast' : small(c.source)), c.source); add('Profile', c.partner, 'partner emails', 'Said yes to partner emails');
  return cache[c.id] = t;
}
const small = s => s[0].toLowerCase() + s.slice(1);
const mine = c => c.tags.filter(t => !smart(c).some(x => x.tag === t));
const tagsOf = c => [...smart(c).map(x => x.tag), ...mine(c)];
const short = c => { const k = kind => smart(c).filter(x => x.kind === kind).map(x => x.tag); return [...new Set([...k('Intent'), ...k('Ready for').slice(0, 1), ...k('Interests').slice(0, 1), ...mine(c).slice(0, 1), ...k('Activity')])].slice(0, 3); };

/* ---------- State ---------- */
const state = { queue: ['daniel', 'ines', 'tomasz', 'priya', 'marit'], sent: {}, rules: RULES.map(r => r.id), pick: [], find: '', mode: 'once', run: -1, running: false, show: 'after', limit: 80, answers: {}, on: { reply: 1, send: 1, week: 0 }, loaded: new Set(), scroll: {} };
const byId = id => CONTACTS.find(c => c.id === id);

/* ---------- Optimistic actions: the screen changes now, the server hears after the undo window ---------- */
let pending = null;
function act({ label, run, undo, fail }) {
  settle(); run(); paint();
  pending = { undo, fail }; toast(label, 'Undo', takeBack);
}
function takeBack() { if (!pending) return; const p = pending; pending = null; closeToast(); p.undo(); paint(); }
function settle() {
  if (!pending) return; const p = pending; pending = null; closeToast();
  save().catch(() => { p.undo(); paint(); toast(p.fail || 'That did not save. Everything is back as it was.', 'OK', closeToast); });
}
const save = () => new Promise((ok, no) => setTimeout(() => navigator.onLine ? ok() : no(), 300));

let timer;
function toast(text, button, onButton) {
  const box = $('#toast'); box.innerHTML = `<div class="toast sq"><span>${esc(text)}</span><button>${button}</button></div>`;
  const el = box.firstChild, start = () => { clearTimeout(timer); timer = setTimeout(leave, 6000); }, leave = () => pending ? settle() : closeToast();
  $('button', el).onclick = onButton; start();
  el.onpointerenter = () => clearTimeout(timer); el.onpointerleave = start; el.onfocusin = () => clearTimeout(timer); el.onfocusout = start;
  swipe(el, { both: true, done: leave });
}
function closeToast() { clearTimeout(timer); $('#toast').innerHTML = ''; }
addEventListener('keydown', e => {
  const typing = /INPUT|TEXTAREA/.test(document.activeElement.tagName);
  if ((e.metaKey || e.ctrlKey) && e.key === 'z' && pending && !typing) { e.preventDefault(); takeBack(); }
  if (e.key === 'Escape' && $('.back')) $('.back').click();
  if (e.key === '/' && !typing && $('.find')) { e.preventDefault(); $('.find').focus(); }
});

/* ---------- Swipe to dismiss: follows the finger, leaves on distance or speed ---------- */
function swipe(el, { done, move, both, skip }) {
  let x0, y0, t0, dx = 0, on = false;
  el.addEventListener('pointerdown', e => { if (e.button || (skip && e.target.closest(skip))) return; x0 = e.clientX; y0 = e.clientY; t0 = e.timeStamp; dx = 0; on = false; });
  el.addEventListener('pointermove', e => {
    if (x0 === undefined) return; dx = e.clientX - x0;
    if (!on) { if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - y0)) return; on = true; try { el.setPointerCapture(e.pointerId); } catch (_) {} el.style.transition = 'none'; }
    if (!both) dx = Math.max(0, dx);
    el.style.transform = `translateX(${dx}px)`; move && move(dx);
  });
  const end = e => {
    if (x0 === undefined) return; const speed = Math.abs(dx) / Math.max(1, e.timeStamp - t0); x0 = undefined; if (!on) return;
    addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => removeEventListener('click', stop, true), 60);
    el.style.transition = calm.matches ? 'none' : 'transform .26s cubic-bezier(.22,.8,.26,1)';
    if (e.type === 'pointerup' && (Math.abs(dx) > Math.min(140, el.offsetWidth * .35) || (speed > .6 && Math.abs(dx) > 30))) { el.style.transform = `translateX(${dx < 0 ? -110 : 110}%)`; setTimeout(done, calm.matches ? 0 : 200); }
    else { el.style.transform = ''; move && move(0); }
  };
  const stop = e => { e.preventDefault(); e.stopPropagation(); };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end); el.addEventListener('dragstart', e => e.preventDefault());
}

/* ---------- Pieces ---------- */
const strip = c => { const w = { '.': 'was sent it', o: 'opened', c: 'clicked', r: 'replied' }, r = read(c);
  return `<span class="strip" role="img" aria-label="Last ${r.got} emails: ${r.opens} opened, ${r.clicks} clicked, ${r.replies} replied" title="${[...c.strip].map((x, i) => x === ' ' ? '' : `${day(EMAILS[i].date)}: ${w[x]}`).filter(Boolean).join('\n')}">${[...c.strip].map(x => `<i class="${x === ' ' ? 'x' : x === '.' ? '' : x}"></i>`).join('')}</span>`; };
const avatar = (c, big) => `<span class="av sq ${big ? 'big' : 's'}" data-vt="${c.id}:avatar" aria-hidden="true">${c.name.split(' ').map(w => w[0]).join('')}</span>`;
const cover = (e, eager) => `<div class="cover sq s" data-vt="${e.n}:cover"><img class="lq" src="${BLUR[e.n]}" alt=""><img class="hq" data-src="covers/${e.n}.jpg" alt="" ${eager ? '' : 'loading="lazy"'}></div>`;
const seen = new Set();
function images() {
  $$('.hq[data-src]').forEach(i => { const s = i.dataset.src; i.removeAttribute('data-src');
    if (seen.has(s)) { i.style.transition = 'none'; i.classList.add('in'); i.src = s; return; }
    setTimeout(() => { i.onload = () => { i.classList.add('in'); seen.add(s); }; i.src = s; }, 450); }); // 450 ms of fake network
}
const bone = (w, t) => `<span class="bone ${t ? 't' : ''}" style="width:${w}"></span>`;
const key = `<div class="key" aria-hidden="true"><span><i class="strip"><i></i></i>Sent</span><span><i class="strip"><i class="o"></i></i>Opened</span><span><i class="strip"><i class="c"></i></i>Clicked</span><span><i class="strip"><i class="r"></i></i>Replied</span></div>`;

/* ---------- Today ---------- */
function today() {
  const left = state.queue.map(byId);
  const n = ['No one', 'One person', 'Two people', 'Three people', 'Four people', 'Five people'][left.length];
  return `<h1 tabindex="-1">${n} to write to today</h1><p class="lead">${left.length ? 'Each draft is ready. Send it, change it, or swipe it away until tomorrow.' : 'The next list is ready tomorrow at 7:00.'}</p>
  <div class="queue">${left.map(c => `<div class="slot sq" data-id="${c.id}"><article class="person sq">
    <a class="top" href="#/contacts/${c.id}" draggable="false">${avatar(c)}<div class="who"><h2 data-vt="${c.id}:name">${c.name}</h2><p class="${c.problem ? 'bad' : 'soft'}">${c.why}</p></div>${strip(c)}</a>
    <p class="say">${esc(c.draft.split('\n\n').slice(1).join(' '))}</p>
    <div class="acts"><button class="btn main" data-send="${c.id}">Send to ${first(c)}</button><button class="btn" data-skip="${c.id}">Skip</button></div></article></div>`).join('')}</div>
  ${left.length ? key : `<div class="empty sq"><h2>You are done for today</h2><p>Your contacts keep updating as people open, click and reply.</p><a class="btn" style="display:inline-grid;place-items:center" href="#/contacts">See contacts</a></div>`}`;
}
const todaySk = () => `<div class="sk" aria-busy="true"><h1>Five people to write to today</h1><p class="lead">Each draft is ready. Send it, change it, or swipe it away until tomorrow.</p><div class="queue">${state.queue.map(() => `<div class="slot sq"><div class="person sq"><div class="top"><span class="av sq s"></span><div class="who" style="display:grid;gap:12px;padding:5px 0 7px">${bone('34%', 1)}${bone('58%')}</div></div><div class="say" style="display:grid;gap:11px;padding:5px 0">${bone('94%')}${bone('70%')}</div><div class="acts"><span class="bone" style="width:132px;height:40px"></span><span class="bone" style="width:66px;height:40px"></span></div></div></div>`).join('')}</div></div>`;
function leaveQueue(id, how) {
  const c = byId(id), at = state.queue.indexOf(id); if (at < 0) return;
  const slot = $(`.slot[data-id="${id}"]`), go = () => act({
    label: how === 'send' ? `Sent to ${first(c)}` : `${first(c)} is back tomorrow`,
    fail: `The email to ${first(c)} did not go out. It is back in your list.`,
    run() { state.queue.splice(at, 1); if (how === 'send') state.sent[id] = c.draft; },
    undo() { state.queue.splice(at, 0, id); delete state.sent[id]; state.enter = id; }
  });
  if (!slot || calm.matches) return go();
  const p = slot.firstElementChild; if (!p.style.transform) { p.animate([{ transform: 'none', opacity: 1 }, { transform: how === 'send' ? 'translateY(-14px)' : 'translateX(-60px)', opacity: 0 }], { duration: 180, easing: 'ease-in', fill: 'forwards' }); }
  slot.style.pointerEvents = 'none';
  slot.animate([{ height: slot.offsetHeight + 'px', marginBottom: '10px' }, { height: 0, marginBottom: 0 }], { duration: 240, delay: 90, easing: 'cubic-bezier(.22,.8,.26,1)', fill: 'forwards' }).onfinish = go;
}

/* ---------- Contacts ---------- */
const USUAL = ['hot', 'curious', 'customer', 'replied', 'sale ok', 'upsell ok', 'cross-sell ok', 'promo ok', 'sponsor ok', 'testimonial ok', 'second chance', 'fading', 'strength', 'race day', 'pacing', 'injury', 'marathon', 'half marathon', 'opens often', 'morning reader', 'evening reader'];
const matching = () => { const q = state.find.trim().toLowerCase(); return CONTACTS.filter(c => { const t = tagsOf(c); return state.pick.every(p => t.includes(p)) && (c.name + ' ' + c.summary + ' ' + c.source + ' ' + t.join(' ')).toLowerCase().includes(q); }).sort((a, b) => read(b).score - read(a).score); };
function chips() {
  const list = matching(), n = t => list.filter(c => tagsOf(c).includes(t)).length, all = [...state.pick, ...USUAL.filter(t => !state.pick.includes(t) && n(t))];
  return `<button data-pick="" aria-pressed="${!state.pick.length}">All<b>${CONTACTS.length}</b></button>` + all.map(t => `<button data-pick="${esc(t)}" aria-pressed="${state.pick.includes(t)}">${esc(t)}<b>${n(t)}</b></button>`).join('');
}
function rows() {
  const list = matching();
  if (!list.length) return `<p class="soft" style="padding:28px 0">No contact has all of this. Remove a tag or change the search.</p>`;
  return list.map(c => { const r = read(c), s = short(c), more = tagsOf(c).length - s.length; return `<a class="row" href="#/contacts/${c.id}"><div class="id">${avatar(c)}<div><h2 data-vt="${c.id}:name">${c.name}</h2><p>${c.summary}</p><p class="only-m soft">${esc(s.join(', '))} +${more}</p></div></div>${strip(c)}<span class="w mini">${s.map(t => `<span class="tag">${esc(t)}</span>`).join('')}<span class="dim num">+${more}</span></span><span class="num">${r.score}</span><span class="w soft">${c.next}</span></a>`; }).join('');
}
const said = () => { const n = matching().length; return state.pick.length || state.find ? `${count(n, 'contact')} with ${state.pick.length > 1 ? 'all these tags' : state.pick.length ? 'this tag' : 'this search'}` : 'Tap several tags to combine them'; };
const refresh = () => { $('.chips').innerHTML = chips(); $('#rows').innerHTML = rows(); $('#said').textContent = said(); };
const chead = `<div class="row head"><span>Contact</span><span>Last 8</span><span class="w">Tags</span><span class="num">Score</span><span class="w">Next step</span></div>`;
const contacts = () => `<h1 tabindex="-1">Contacts</h1><p class="lead">Who they are, what they did, and what to send them next.</p>
  <div class="tools"><input class="find" type="search" placeholder="Name, tag or page" aria-label="Search contacts" value="${esc(state.find)}"><span class="dim" id="said" role="status">${said()}</span></div><div class="chips">${chips()}</div>${chead}<div id="rows">${rows()}</div>${key}`;
const contactsSk = () => `<div class="sk" aria-busy="true"><h1>Contacts</h1><p class="lead">Who they are, what they did, and what to send them next.</p><div class="tools"><span class="find"></span></div><div class="chips">${chips()}</div>${chead}${CONTACTS.slice(0, 12).map((c, i) => `<div class="row"><div class="id"><span class="av sq s"></span><div style="flex:1;display:grid;gap:9px">${bone(26 + i * 7 % 18 + '%')}${bone(60 + i * 11 % 30 + '%')}</div></div>${bone('68px')}<span class="w">${bone(56 + i * 9 % 34 + '%')}</span>${bone('26px')}<span class="w">${bone('80%')}</span></div>`).join('')}</div>`;

function contact(id, ready) {
  const c = byId(id), r = read(c), rep = c.reply, dt = (a, b) => `<dt>${a}</dt><dd>${b}</dd>`;
  const head = `<a class="back" href="#/${state.from || 'contacts'}">Back</a><div class="idh">${avatar(c, 1)}<div><h1 tabindex="-1" data-vt="${id}:name" style="width:fit-content">${c.name}</h1><p class="soft">${c.summary}</p></div>${strip(c)}</div>`;
  if (!ready) return head + `<div class="cols sk" aria-busy="true"><div>${[0, 1].map(() => `<section style="display:grid;gap:14px">${bone('30%', 1)}${bone('92%')}${bone('84%')}${bone('60%')}</section>`).join('')}</div><div style="display:grid;gap:22px;align-content:start">${[0, 1, 2, 3, 4, 5].map(i => bone(88 - i * 7 + '%')).join('')}</div></div>`;
  const wait = state.queue.includes(id), sent = state.sent[id];
  const log = [...c.strip].map((x, i) => [EMAILS[i], x]).filter(p => 'ocr'.includes(p[1])).reverse();
  return head + `<div class="cols"><div>
    ${rep ? `<section><h2>In ${first(c)}'s words</h2><blockquote>${rep.text}</blockquote><p class="dim">Reply to "${EMAILS.find(e => e.n === rep.n).subject}", ${day(EMAILS.find(e => e.n === rep.n).date)}${rep.answered || sent ? ', answered' : ', waiting for an answer'}</p></section>` : ''}
    <section><h2>${c.next}</h2><p class="soft" style="margin:-8px 0 14px">${c.why}</p>
    ${sent ? `<div class="write sq"><p style="white-space:pre-line">${esc(sent)}</p><p class="dim" style="margin-top:14px">Sent today</p></div>` : wait ? `<div class="write sq"><textarea aria-label="Email to ${c.name}" data-draft="${id}">${esc(c.draft)}</textarea><div class="acts"><button class="btn main" data-send="${id}">Send to ${first(c)}</button><button class="btn" data-skip="${id}">Skip</button></div></div>` : ''}</section>
    <section><h2>History</h2><ul class="time">${log.map(([e, x]) => `<li><span class="dim">${day(e.date)}</span><span>${{ o: 'Opened', c: 'Clicked', r: 'Replied' }[x]}</span><a href="#/emails/${e.n}">${x === 'c' ? e.link : e.subject}</a></li>`).join('')}<li><span class="dim">${day(c.joined)}</span><span>Joined</span><span>${c.source}</span></li></ul></section>
    <section><h2>Activity</h2><dl>${dt('Group', r.group)}${dt('Opens', `${r.activity}, ${r.opens} of ${r.got}`)}${dt('Best topic', r.top ? `${r.top[0]}, ${r.top[1]} ${r.top[1] > 1 ? 'clicks' : 'click'}` : 'Unknown')}${dt('Usual hour', c.hour)}${dt('Likes', c.format)}</dl></section></div>
  <div><section><h2>${tagsOf(c).length} tags</h2>${['Intent', 'Ready for', 'Replies', 'Interests', 'Activity', 'Customer', 'Profile'].map(k => [k, smart(c).filter(x => x.kind === k)]).filter(g => g[1].length).map(([k, t]) => `<div class="tg"><span class="dim">${k}</span><div class="tags">${t.map(x => `<button class="tag" data-go="${esc(x.tag)}" title="${esc(x.why)}">${esc(x.tag)}</button>`).join('')}</div></div>`).join('')}
    <div class="tg"><span class="dim">Yours</span><div class="tags">${mine(c).map(t => `<span class="tag own">${esc(t)}<button aria-label="Remove ${esc(t)}" data-untag="${esc(t)}">×</button></span>`).join('')}<form data-tag><input placeholder="Add a tag" aria-label="Add a tag" maxlength="24"></form></div></div></section>
    <section><h2>What ${first(c)} can receive</h2><ul class="offers">${Object.entries(r.offers).map(([k, [ok, why]]) => `<li class="${ok ? '' : 'no'}"><span>${k}</span><span>${ok ? 'Yes' : 'No'}</span><span class="${ok ? 'soft' : ''}">${why}</span></li>`).join('')}</ul></section>
    <section><h2>Intent</h2><dl>${dt('Level', `<i class="dot ${r.intent.toLowerCase()}"></i>${r.intent}`)}${dt('Score', `${r.score}<br><span class="dim">${r.points.filter(p => p[1]).map(p => `${p[0]} +${p[1]}`).join('<br>') || 'No sign of life yet'}</span>`)}${rep ? dt('Need', rep.need) + dt('Objection', rep.objection) + dt('Mood', rep.mood) : ''}</dl></section>
    <section><h2>Customer</h2><dl>${dt('Owns', c.owns.map(o => PRODUCTS[o].name).join(', ') || (c.former ? `Nothing now, had the ${c.former}` : 'Nothing yet'))}${dt('Spent', '$' + c.spent)}${c.renews ? dt('Renews', c.renews) : ''}${dt('Last offer', c.lastOffer ? `${r.since} days ago` : 'None yet')}</dl></section>
    <section><h2>Profile</h2><dl>${dt('Email', c.email)}${dt('Country', c.country)}${dt('Came from', c.source)}${dt('Told us', c.told)}${dt('Partner emails', c.partner ? 'Accepts' : 'Refuses')}</dl></section></div></div>`;
}

/* ---------- Emails ---------- */
const mhead = `<div class="mail head"><span>Email</span><span></span><span class="num">Opened</span><span class="num">Clicked</span><span class="num w">Replies</span><span class="w">Lesson</span></div>`;
function emails() {
  const on = RULES.filter(r => state.rules.includes(r.id));
  return `<h1 tabindex="-1">Emails</h1><p class="lead">Each email tests one thing. What wins becomes a rule for the next one.</p>
  <section class="rules"><h2>Rules for Wednesday's email</h2><ul>${on.map(r => `<li><b style="font-weight:600">${r.verdict}</b><span>${r.text}</span><span class="dim pf">${r.proof}</span><button class="btn" data-rule="${r.id}" aria-label="Turn off: ${r.text}">Turn off</button></li>`).join('') || '<li style="display:block;padding:14px 0" class="soft">Every rule is off. Wednesday\'s email uses your brand voice only.</li>'}</ul></section>
  ${mhead}${[...EMAILS].reverse().map(e => { const t = total(e); return `<a class="mail" href="#/emails/${e.n}">${cover(e)}<div><h2 data-vt="${e.n}:name">${e.subject}</h2><p>${day(e.date)}, ${e.topic.toLowerCase()}</p><p class="only-m">${pct(t.open, t.sent)} opened, ${pct(t.click, t.sent)} clicked</p></div><span class="num m">${pct(t.open, t.sent)}</span><span class="num m">${pct(t.click, t.sent)}</span><span class="num w">${t.reply}</span><span class="w ${e.verdict === 'Settling' ? 'dim' : ''}">${e.verdict}${e.state === 'Proven' ? ', proven' : ''}</span></a>`; }).join('')}`;
}
const emailsSk = () => `<div class="sk" aria-busy="true"><h1>Emails</h1><p class="lead">Each email tests one thing. What wins becomes a rule for the next one.</p><section class="rules"><h2>Rules for Wednesday's email</h2><ul>${RULES.map((_, i) => `<li>${bone('36px')}${bone(40 + i * 8 + '%')}<span class="pf">${bone('190px')}</span><span></span></li>`).join('')}</ul></section>${mhead}${EMAILS.map((e, i) => `<div class="mail"><div class="cover sq s"></div><div style="display:grid;gap:10px">${bone(44 + i * 9 % 30 + '%')}${bone('24%')}</div><span class="m">${bone('100%')}</span><span class="m">${bone('100%')}</span><span class="w">${bone('100%')}</span><span class="w">${bone('70%')}</span></div>`).join('')}</div>`;
function email(n, ready) {
  const e = EMAILS.find(x => x.n == n), t = total(e), max = e.links[0][1];
  const head = `<a class="back" href="#/${state.from || 'emails'}">Back</a><div style="max-width:760px">${cover(e, 1)}<h1 tabindex="-1" data-vt="${n}:name" style="margin-top:24px;width:fit-content">${e.subject}</h1><p class="soft" style="margin-top:6px">${e.preview}</p></div>`;
  if (!ready) return head + `<div class="cols sk" aria-busy="true"><div style="display:grid;gap:16px;align-content:start">${[92, 96, 70, 94, 88, 52].map(w => bone(w + '%')).join('')}</div><div style="display:grid;gap:22px;align-content:start">${bone('90%', 1)}${bone('70%')}${bone('84%')}${bone('60%')}</div></div>`;
  const all = CONTACTS.filter(c => 'cr'.includes(c.strip[EMAILS.indexOf(e)])).sort((a, b) => read(b).score - read(a).score), who = all.slice(0, 6);
  return head + `<div class="cols"><div><section class="letter">${e.body.map(p => `<p>${p}</p>`).join('')}<p class="cta">${e.link}</p></section>
    <section><h2>Who acted</h2>${who.map(c => `<a class="id" style="padding:9px 0" href="#/contacts/${c.id}">${avatar(c)}<div><h2 data-vt="${c.id}:name">${c.name}</h2><p>${c.strip[EMAILS.indexOf(e)] === 'r' ? 'Replied' : 'Clicked'}</p></div></a>`).join('') || '<p class="soft">Nobody from the sample contacts.</p>'}${all.length > 6 ? `<p class="dim" style="padding-top:9px">And ${all.length - 6} more</p>` : ''}</section>
    <section><h2>By group</h2><table><thead><tr><th>Group</th><th class="num">Sent</th><th class="num">Opened</th><th class="num">Clicked</th><th class="num">Replies</th></tr></thead><tbody>${e.groups.map(g => `<tr><td>${g[0]}</td><td class="num">${g[1]}</td><td class="num">${pct(g[2], g[1])}</td><td class="num">${pct(g[3], g[1])}</td><td class="num">${g[4]}</td></tr>`).join('')}</tbody></table></section></div>
  <div><section><div class="trio"><div><b>${pct(t.open, t.sent)}</b><span class="dim">opened</span></div><div><b>${pct(t.click, t.sent)}</b><span class="dim">clicked</span></div><div><b>${t.reply}</b><span class="dim">replies</span></div></div></section>
    <section><h2>${e.verdict === 'Settling' ? 'Lesson on the way' : e.verdict + ': ' + e.test.toLowerCase()}</h2><p class="soft">${e.lesson}</p>${e.verdict === 'Settling' ? '' : `<p class="dim">${e.state}</p>`}</section>
    <section><h2>Clicks per link</h2>${e.links.map(l => `<div class="lk"><span>${l[0]}</span><span class="num">${l[1]}</span><i style="width:${l[1] / max * 100}%"></i></div>`).join('')}</section>
    <section><h2>The rest</h2><dl><dt>Sent</dt><dd>${day(e.date)}, 12:00 New York, ${t.sent.toLocaleString('en-US')} people</dd><dt>Tested</dt><dd>${e.test}</dd><dt>Offer</dt><dd>${e.offer}</dd><dt>Sales</dt><dd>${e.sales}, $${e.money}</dd><dt>Left the list</dt><dd>${e.unsub}</dd><dt>Spam reports</dt><dd>${e.spam}, ${(e.spam / t.sent * 100).toFixed(2)}%</dd></dl></section></div></div>`;
}

/* ---------- Enrich: once on the whole list, or automatic ---------- */
const CHECKS = [['1 action', e => e.links.length === 1, 'More than 1 link'], ['Short subject', e => e.subject.length <= 40, 'Subject over 40 characters'], ['Useful first', e => !/offer/i.test(e.test), 'The offer came first'], ['Few people left', e => e.unsub <= 5, e => `${e.unsub} people left`], ['Few spam reports', e => e.spam / total(e).sent < .0008, 'Spam reports over 0.08%']];
const raw = x => typeof x === 'string' ? byId(x) : x;
function rawRow(x, i) {
  const c = raw(x), at = state.run, before = at < i || state.show === 'before' || at < 0, busy = at === i && state.running && state.show === 'after';
  if (busy) return `<div class="er sk" data-i="${i}"><div class="id"><span class="av sq s"></span><div><h2>${c.email}</h2><p>Reading</p></div></div>${[60, 56, 74, 120].map(w => `<span class="w">${bone(w + 'px')}</span>`).join('')}</div>`;
  if (before) return `<div class="er raw" data-i="${i}"><div class="id"><span class="av sq s"></span><div><h2>${c.email}</h2><p>Joined ${day(c.joined)}</p></div></div><span class="w dim">Subscribed</span></div>`;
  if (c.issue) return `<div class="er ${state.running && i === at - 1 ? 'in' : ''}" data-i="${i}"><div class="id"><span class="av sq s"></span><div><h2 class="soft" style="text-decoration:line-through">${c.email}</h2><p>${c.issue}</p></div></div><span class="w bad">Clean up</span><span class="w"></span><span class="w"></span><span class="w soft">${c.fix}</span></div>`;
  const r = read(c), can = Object.keys(r.offers).filter(k => r.offers[k][0]);
  return `<a class="er ${state.running && i === at - 1 ? 'in' : ''}" data-i="${i}" href="#/contacts/${c.id}"><div class="id">${avatar(c)}<div><h2 data-vt="${c.id}:name">${c.name}</h2><p>${c.summary}</p></div></div><span class="w">${r.group}</span><span class="m"><i class="dot ${r.intent.toLowerCase()}"></i>${r.intent}</span><span class="w">${can[0] ? can[0] + (can.length > 1 ? ` +${can.length - 1}` : '') : '<span class="dim">None now</span>'}</span><span class="w soft">${c.next}</span></a>`;
}
const people = RAW.filter(x => typeof x === 'string'), dirty = RAW.length - people.length;
function found() {
  const done = state.run >= RAW.length, hot = people.filter(id => read(byId(id)).intent === 'Hot').length, back = people.filter(id => read(byId(id)).group === 'Second chance').length;
  if (state.running) return `<p><b class="num">${state.run}</b> of ${RAW.length} read</p>`;
  if (!done) return `<p>${RAW.length} addresses, and 1 thing known about each: they subscribed.</p><button class="btn main" data-run>Enrich the list</button>`;
  return `<p>${people.reduce((n, id) => n + tagsOf(byId(id)).length, 0).toLocaleString('en-US')} tags added. ${hot} look ready to buy. ${count(back, 'person', 'people')} to win back. ${count(dirty, 'address', 'addresses')} to clean.</p><div class="seg" role="group" aria-label="Compare">${['before', 'after'].map(s => `<button data-show="${s}" aria-pressed="${state.show === s}">${s === 'before' ? 'Before' : 'After'}</button>`).join('')}</div>`;
}
const ehead = `<div class="er head"><span>Contact</span><span class="w">Group</span><span>Intent</span><span class="w">Can receive</span><span class="w">Next step</span></div>`;
const modes = () => `<h1 tabindex="-1">Enrich your list</h1><p class="lead">Know who to email, and what to send them. Run it once, or let it run every day.</p>
  <div class="modes" role="group" aria-label="Mode">${[['once', 'Once', '$29', 'The full list, today'], ['auto', 'Automatic', '$99', 'Each reply and send, for 12 months']].map(m => `<button class="sq" data-mode="${m[0]}" aria-pressed="${state.mode === m[0]}"><span><b>${m[1]}</b><b>${m[2]}</b></span><small>${m[3]}</small></button>`).join('')}</div>`;
function once() {
  const done = state.run >= RAW.length && !state.running;
  return `<div class="found" id="found">${found()}</div>${ehead}<div id="raw">${RAW.map(rawRow).join('')}</div>
  <section class="checks"><h2>Past emails</h2><p class="soft">Each email goes through 5 checks. ${done ? 'What failed becomes a rule for the next one.' : 'The scores arrive with the run.'}</p>${done ? [...EMAILS].reverse().map(e => { const bad = CHECKS.filter(k => !k[1](e)); return `<a class="ck" href="#/emails/${e.n}"><span data-vt="${e.n}:name">${e.subject}</span><span class="soft">${bad.map(b => typeof b[2] === 'string' ? b[2] : b[2](e)).map((t, i) => i ? t[0].toLowerCase() + t.slice(1) : t).join(', ') || 'All good'}</span><span class="num">${5 - bad.length} of 5</span></a>`; }).join('') : ''}</section>`;
}
const RUNS = [['reply', 'When someone replies', 'Reads the reply and updates the tags'], ['send', 'Before each send', 'Checks the draft and the group'], ['week', 'Every Monday', 'Reviews everyone active in the last 30 days']];
function decisions() {
  const open = DECISIONS.filter(d => !(d.id in state.answers)), low = open.filter(d => d.p < state.limit), high = open.filter(d => d.p >= state.limit), own = DECISIONS.filter(d => d.id in state.answers);
  const line = (d, end) => { const c = byId(d.who); return `<div class="dec"><a class="id" href="#/contacts/${c.id}">${avatar(c)}<div><h2>${end ? d.tag : d.ask}</h2><p>${first(c)}: "${d.from}"</p></div></a><span class="num">${d.p}%</span>${end || `<span class="yn"><button class="btn" data-yes="${d.id}">Yes</button><button class="btn" data-no="${d.id}">No</button></span>`}</div>`; };
  return `<section><h2>For you to check</h2>${low.map(d => line(d)).join('') || '<p class="soft">Nothing to check.</p>'}</section>
    <section><h2>Tagged on its own</h2>${high.map(d => line(d, '<span class="yn dim ap">Applied</span>')).join('') || '<p class="soft">Nothing passes this limit.</p>'}</section>
    ${own.length ? `<section><h2>Your answers</h2>${own.map(d => line(d, `<span class="yn dim">${state.answers[d.id] ? 'Yes' : 'No'}</span>`)).join('')}</section>` : ''}`;
}
const auto = () => `<div class="cols" style="margin-top:36px"><div id="dec">${decisions()}</div><div>
  <section><h2>When it runs</h2>${RUNS.map(r => `<div class="run"><div><p>${r[1]}</p><p class="dim">${r[2]}</p></div><button class="sw" role="switch" aria-checked="${!!state.on[r[0]]}" aria-label="${r[1]}" data-on="${r[0]}"><i></i></button></div>`).join('')}</section>
  <section><h2>How sure before it tags alone</h2><div class="lim"><input type="range" min="50" max="99" value="${state.limit}" aria-label="Limit in percent"><output class="num">${state.limit}%</output></div><p class="dim">Lower means fewer questions for you. Higher means fewer wrong tags.</p></section></div></div>`;
const enrich = () => modes() + (state.mode === 'once' ? once() : auto());
const enrichSk = () => `<div class="sk" aria-busy="true">${modes()}<div class="found">${bone('46%')}<span class="bone" style="width:136px;height:40px"></span></div>${ehead}${RAW.map((_, i) => `<div class="er"><div class="id"><span class="av sq s"></span><div style="flex:1;display:grid;gap:9px">${bone(30 + i * 7 % 20 + '%')}${bone('22%')}</div></div><span class="w">${bone('70px')}</span></div>`).join('')}</div>`;
function step() {
  const here = () => route.key === 'enrich' && state.mode === 'once' && $('#raw');
  const draw = i => { if (here() && RAW[i]) $(`#raw [data-i="${i}"]`).outerHTML = rawRow(RAW[i], i); };
  if (state.run >= RAW.length) { state.running = false; return act({ label: `${people.length} contacts enriched, ${dirty} to clean`, run() {}, undo() { state.run = -1; } }); }
  draw(state.run); if (here()) $('#found').innerHTML = found();
  setTimeout(() => { state.run++; draw(state.run - 1); step(); }, calm.matches ? 10 : 45);
}

/* ---------- Routes, skeletons and shared elements ---------- */
let route = null;
const parse = () => { const [, tab = 'today', id] = location.hash.split('/'); const t = ['today', 'contacts', 'emails', 'enrich'].includes(tab) ? tab : 'today'; const ok = t === 'contacts' ? byId(id) : t === 'emails' ? EMAILS.find(e => e.n == id) : 0; return { tab: t, id: ok ? id : null, key: ok ? `${t}/${id}` : t }; };
function paint(ready = true) {
  const { tab, id } = route;
  view.innerHTML = id ? (tab === 'emails' ? email(id, ready) : contact(id, ready)) : { today: ready ? today : todaySk, contacts: ready ? contacts : contactsSk, emails: ready ? emails : emailsSk, enrich: ready ? enrich : enrichSk }[tab]();
  $('#left').textContent = state.queue.length || ''; const active = id && state.from && !state.from.includes('/') ? state.from : tab;
  $$('[data-tab]').forEach(a => a.dataset.tab === active ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  images();
  $$('.slot[data-id]').forEach(s => swipe(s.firstElementChild, { both: true, move: dx => { s.classList.toggle('drag', !!dx); s.classList.toggle('left', dx > 0); }, done: () => leaveQueue(s.dataset.id, 'skip') }));
  if (state.enter && !calm.matches) { const s = $(`.slot[data-id="${state.enter}"]`); if (s) s.animate([{ height: 0, opacity: 0 }, { height: s.offsetHeight + 'px', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.22,.8,.26,1)' }); } state.enter = null;
}
const name = (id, set) => $$(`[data-vt^="${id}:"]`).forEach(el => { const b = el.getBoundingClientRect(); if (!set || (b.bottom > 0 && b.top < innerHeight)) el.style.viewTransitionName = set ? 'vt-' + el.dataset.vt.split(':')[1] : ''; });
async function go() {
  const next = parse(), prev = route; if (prev && prev.key === next.key) return;
  if (prev) state.scroll[prev.key] = scrollY;
  if (next.id && prev && prev.key !== state.from) { if (!prev.id || next.tab !== prev.tab) state.from = prev.key; } if (!next.id) state.from = null;
  const shared = next.id || (prev && prev.id), fresh = !state.loaded.has(next.key), backTo = prev && prev.id && !next.id;
  const swap = () => { route = next; paint(!fresh); scrollTo(0, backTo ? state.scroll[next.key] || 0 : 0); if (shared) name(shared, 1); };
  if (prev && document.startViewTransition && !calm.matches) { if (shared) name(shared, 1); const v = document.startViewTransition(swap); await v.finished.catch(() => {}); if (shared) name(shared, 0); } else swap();
  if (fresh) setTimeout(() => { state.loaded.add(next.key); if (route.key === next.key) { paint(); focus(); } }, next.id ? 260 : 700); // fake network
  else focus();
  function focus() { if (prev && !$('#toast:focus-within')) { const h = $('h1', view); h && h.focus({ preventScroll: true }); } }
}
addEventListener('hashchange', go);

view.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.send || d.skip) { const id = d.send || d.skip; leaveQueue(id, d.send ? 'send' : 'skip'); }
  if ('pick' in d) { state.pick = !d.pick ? [] : state.pick.includes(d.pick) ? state.pick.filter(t => t !== d.pick) : [...state.pick, d.pick]; refresh(); const f = $(`[data-pick="${CSS.escape(d.pick)}"]`); f && f.focus({ preventScroll: true }); }
  if (d.go) { state.pick = [d.go]; state.find = ''; state.scroll.contacts = 0; location.hash = '#/contacts'; }
  if (d.untag) { const c = byId(route.id), at = c.tags.indexOf(d.untag); act({ label: `Removed "${d.untag}"`, run() { c.tags.splice(at, 1); }, undo() { c.tags.splice(at, 0, d.untag); } }); }
  if (d.mode && d.mode !== state.mode) { state.mode = d.mode; const sw = () => paint(); document.startViewTransition && !calm.matches ? document.startViewTransition(sw) : sw(); }
  if ('run' in d) { settle(); state.run = 0; state.running = true; state.show = 'after'; step(); }
  if (d.show) { state.show = d.show; $('#raw').innerHTML = RAW.map(rawRow).join(''); $$('[data-show]').forEach(x => x.setAttribute('aria-pressed', x === b)); }
  if (d.on) { const was = state.on[d.on], n = RUNS.find(r => r[0] === d.on)[1]; act({ label: `${n}: ${was ? 'off' : 'on'}`, run() { state.on[d.on] = !was; }, undo() { state.on[d.on] = was; } }); }
  if (d.yes || d.no) { const q = DECISIONS.find(x => x.id === (d.yes || d.no)), c = byId(q.who), add = d.yes && !c.tags.includes(q.tag); act({ label: d.yes ? `${first(c)} is tagged "${q.tag}"` : `No tag for ${first(c)}`, run() { state.answers[q.id] = !!d.yes; if (add) c.tags.push(q.tag); }, undo() { delete state.answers[q.id]; if (add) c.tags = c.tags.filter(t => t !== q.tag); } }); }
  if (d.rule) { const at = state.rules.indexOf(d.rule), r = RULES.find(x => x.id === d.rule); act({ label: `"${r.text}" is off`, run() { state.rules.splice(at, 1); }, undo() { state.rules.splice(at, 0, d.rule); } }); }
});
view.addEventListener('submit', e => { e.preventDefault(); const c = byId(route.id), t = $('input', e.target).value.trim().toLowerCase(); if (!t || tagsOf(c).includes(t)) return; act({ label: `Added "${t}"`, run() { c.tags.push(t); }, undo() { c.tags = c.tags.filter(x => x !== t); } }); $('[data-tag] input').focus({ preventScroll: true }); });
view.addEventListener('input', e => { if (e.target.matches('.find')) { state.find = e.target.value; refresh(); }  if (e.target.type === 'range') { state.limit = +e.target.value; $('.lim output').textContent = state.limit + '%'; $('#dec').innerHTML = decisions(); }
  if (e.target.dataset.draft) byId(e.target.dataset.draft).draft = e.target.value; });
go();
