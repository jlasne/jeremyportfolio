// What code can count, it counts: activity, eligibility, tags. The AI only judges words.
const DAY = 86400000;
export const ms = s => (s ? Date.parse(s) || 0 : 0);
const ago = (t, now) => Math.floor((now - t) / DAY);
const max = (...a) => Math.max(0, ...a);
export const of = (c, type) => (c.events || []).filter(e => e.type === type);
const latest = (c, type) => max(...of(c, type).map(e => ms(e.at)));

export function facts(c, me, n, now = Date.now()) {
  const click = max(ms(c.lastClick), latest(c, 'click'));
  const open = max(ms(c.lastOpen), latest(c, 'open'));
  const reply = latest(c, 'reply'), buy = latest(c, 'buy'), offer = latest(c, 'offer');
  const proof = max(click, reply, buy);
  const joined = ms(c.joined);
  const since = proof || joined;
  const j = c.judged || {};

  // Activity: hot, warm, cooling, cold, new
  let activity, why;
  const say = (label, t) => `${label} ${ago(t, now)} days ago`;
  const last = proof === buy && buy ? say('bought', buy) : proof === reply && reply ? say('replied', reply) : proof ? say('clicked', click) : '';
  if (proof && ago(proof, now) <= n.hot_days) [activity, why] = ['hot', last];
  else if (!proof && joined && ago(joined, now) <= n.new_days) [activity, why] = ['new', say('joined', joined)];
  else if (since && ago(since, now) > n.cold_days) [activity, why] = ['cold', proof ? last : `0 clicks since joining ${ago(joined, now)} days ago`];
  else if (since && ago(since, now) > n.warm_days) [activity, why] = ['cooling', proof ? last : `0 clicks since joining ${ago(joined, now)} days ago`];
  else if (open && ago(open, now) <= n.hot_days) [activity, why] = ['warm', say('opened', open)];
  else if (proof) [activity, why] = ['warm', last];
  else if (since || open) [activity, why] = ['cooling', open ? say('opened', open) : `0 opens since joining ${ago(joined, now)} days ago`];
  else [activity, why] = ['no data', 'no dates yet'];

  const gone = c.status && c.status !== 'active';
  const out = gone || j.wants_out;
  const products = me.products || [];
  const has = name => (c.owns || []).some(o => o.toLowerCase() === String(name).toLowerCase());
  const owned = products.filter(p => has(p.name));
  const customer = (c.owns || []).length > 0 || buy > 0;
  const awake = activity === 'hot' || activity === 'warm';
  const waiting = of(c, 'reply').filter(r => r.answered === false).length;
  const replied = of(c, 'reply').length > 0;
  const held = j.mood === 'unhappy' || waiting > 0;
  const rested = !offer || ago(offer, now) >= n.rest_between_offers_days;
  const can = awake && !out && !held && rested;

  const tags = [];
  const add = (kind, tag, reason) => { if (tag && !tags.some(t => t.tag === tag)) tags.push({ kind, tag, why: reason }); };
  if (out) add('offer', 'leave alone', gone ? c.status : 'asked to stop');
  else {
    if (held) add('offer', 'answer first', waiting ? 'a reply waits for an answer' : 'unhappy');
    if (can) {
      const first = products.find(p => !has(p.name));
      if (!customer && ['ready', 'curious'].includes(j.intent) && first) add('offer', 'sale ok', j.why || j.intent);
      const up = owned.find(p => p.next && !has(p.next));
      if (up) add('offer', 'upsell ok', `has ${up.name}, next is ${up.next}`);
      const cross = owned.find(p => p.pairs_with && !has(p.pairs_with));
      if (cross) add('offer', 'cross-sell ok', `has ${cross.name}, pairs with ${cross.pairs_with}`);
      if (customer && j.mood === 'happy' && replied) add('offer', 'testimonial ok', 'bought, replied, happy');
    }
    if (awake) add('offer', 'sponsor ok', why);
    if (activity === 'cooling' || activity === 'cold') add('offer', 'second chance', why);
  }
  add('activity', activity, why);
  if (j.intent) add('intent', j.intent === 'none' ? 'no intent' : j.intent, j.why);
  if (replied) add('activity', 'replied', reply ? say('replied', reply) : 'no date');
  if (open && !proof && !replied) add('activity', 'opens only', '0 clicks, 0 replies');
  add('customer', customer ? 'customer' : 'free', customer ? (c.owns || []).join(', ') || 'bought' : 'owns nothing');
  for (const o of c.owns || []) add('customer', `has ${o.toLowerCase()}`, 'bought');
  for (const i of j.interests || []) add('interest', i.toLowerCase(), 'from clicks and replies');
  if (j.objection && j.objection !== 'none') add('reply', `objection: ${j.objection}`, j.why);
  if (j.mood && j.mood !== 'unknown') add('reply', `mood: ${j.mood}`, j.why);
  if (j.sure === false) add('reply', 'check with owner', j.why);
  if (c.source) add('profile', `from ${String(c.source).toLowerCase()}`, 'signup source');
  if (c.country) add('profile', String(c.country).toLowerCase(), 'country');
  for (const t of c.tags || []) add('yours', String(t).toLowerCase(), 'your own tag');

  // Order of attention: 0 to 100, with every point explained by a tag above
  const score = out ? 0 : Math.min(100,
    ({ hot: 40, warm: 25, new: 20, cooling: 8, cold: 0 }[activity] || 0) +
    ({ ready: 40, curious: 20, reading: 5 }[j.intent] || 0) +
    (replied ? 10 : 0) + (customer ? 10 : 0));
  return { activity, why, tags, score, customer, waiting, out: !!out };
}

// What there is to judge. It changes when a word, a click topic or a purchase changes.
export function print(c) {
  return JSON.stringify([
    (c.events || []).filter(e => ['reply', 'note'].includes(e.type) || (e.type === 'click' && e.what)).map(e => [e.type, e.what || '', e.text || '']),
    c.owns || [],
  ]);
}
export const hasWords = c => (c.events || []).some(e => e.type === 'reply' || e.type === 'note' || (e.type === 'click' && e.what));
export const toJudge = c => (!c.status || c.status === 'active') && hasWords(c) && (!c.judged || c.judged.print !== print(c));

export function rank(emails, now = Date.now()) {
  const done = emails.filter(e => e.open_rate != null && e.click_rate != null && now - ms(e.at) >= 2 * DAY).sort((a, b) => ms(b.at) - ms(a.at)).slice(0, 4);
  if (done.length < 2) return null;
  const pos = key => new Map([...done].sort((a, b) => b[key] - a[key]).map((e, i) => [e, i]));
  const o = pos('open_rate'), k = pos('click_rate');
  const s = [...done].sort((a, b) => o.get(a) + k.get(a) - o.get(b) - k.get(b) || b.click_rate - a.click_rate);
  return { best: s[0], worst: s.at(-1), compared: done.length };
}
