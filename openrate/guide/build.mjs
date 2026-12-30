// Builds web/index.html (the home page of openrate.email) and web/guide.md (the same text, for an AI).
// course.src.md holds the chapters, rules.src.md the numbered rules, scenes.mjs the drawings, page.html the frame.
import { readFileSync, writeFileSync } from 'node:fs';
import { scene } from './scenes.mjs';
const read = p => readFileSync(new URL(p, import.meta.url), 'utf8');
const KEYS = { Start: 'start', List: 'list', Tags: 'tags', Segments: 'segments', Welcome: 'welcome', Opens: 'opens', Writing: 'writing', Rhythm: 'rhythm', Automations: 'automations', 'Quiet readers': 'quiet', Replies: 'replies', Inbox: 'inbox', Numbers: 'numbers', Money: 'money', AI: 'ai', Questions: 'questions', Plan: 'plan' };

// the rules: N. **Rule.** Detail. | Proof. [Source](url)
const rules = {}; let count = 0, cur;
for (const line of read('rules.src.md').split('\n')) {
  const h = line.match(/^## (.+?): /), r = line.match(/^(\d+)\. \*\*(.+?)\*\*\s*(.*)$/);
  if (h) cur = rules[h[1]] = [];
  else if (r) { if (+r[1] !== ++count) throw new Error(`Rule ${r[1]} should be ${count}`); const [d, p] = r[3].split(/\s*\|\s+/); cur.push({ n: count, rule: r[2], detail: d.trim(), proof: p?.trim() }); }
  else if (line.trim()) throw new Error('Rule not understood: ' + line);
}

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const inl = s => esc(s).replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, '<a href="$2">$1</a>').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<em>$1</em>').replace(/`([^`]+)`/g, '<code>$1</code>');
const cells = l => l.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
const table = rows => { const [h, ...b] = rows.map(cells);
  b.forEach(r => { if (r.length !== h.length) throw new Error('Table row: ' + r.join(' | ')); });
  return [`<table${h[0] === 'Day' && h[2] === 'Time' ? ' class="keep"' : ''}><thead><tr>${h.map(c => `<th scope="col">${inl(c)}</th>`).join('')}</tr></thead><tbody>${b.map(r => `<tr>${r.map((c, i) => i ? `<td data-l="${esc(h[i])}">${inl(c)}</td>` : `<th scope="row">${inl(c)}</th>`).join('')}</tr>`).join('')}</tbody></table>`,
    [`| ${h.join(' | ')} |`, `|${h.map(() => '---').join('|')}|`, ...b.map(r => `| ${r.join(' | ')} |`)].join('\n')]; };
const ruleList = k => [`<div class="rules"><h3>The rules, ${rules[k][0].n} to ${rules[k].at(-1).n}</h3><ol>${rules[k].map(r => `<li id="r${r.n}"><a class="n" href="#r${r.n}" aria-label="Link to rule ${r.n}">${r.n}</a><div><b>${inl(r.rule)}</b>${r.detail ? ` <span>${inl(r.detail)}</span>` : ''}${r.proof ? `<p>${inl(r.proof)}</p>` : ''}</div></li>`).join('')}</ol></div>`,
  `### Rules ${rules[k][0].n} to ${rules[k].at(-1).n}\n\n` + rules[k].map(r => `${r.n}. **${r.rule}**${r.detail ? ' ' + r.detail : ''}${r.proof ? `\n   Proof: ${r.proof}` : ''}`).join('\n')];

const ROAD = [['It arrives', '#a9c4b1'], ['They open', '#f3cd8c'], ['They click', '#e98f58'], ['They reply or buy', '#1f2c4a'], ['They stay', '#131312']];
const WIDGET = {
  '@road': [`<div class="road" aria-hidden="true">${ROAD.map(([t, c], i) => `<span style="--c:${c};--h:${100 - i * 17}%;--t:${i > 2 ? '#f7f5ef' : '#131312'}">${t}</span>`).join('')}</div>`, ''],
  '@funnel': [`<form class="fun" id="fun"><div class="fun-in">${[['people', 'People on your list', 50, 10000, 50, 1000], ['arrive', 'Out of 100, how many arrive', 50, 100, 1, 98], ['open', 'Out of 100 that arrive, how many open', 5, 90, 1, 45], ['click', 'Out of 100 who open, how many click', 1, 40, 1, 7], ['buy', 'Out of 100 who click, how many buy', 0, 30, 1, 5], ['price', 'Your price, in $', 5, 300, 1, 49]].map(([k, l, a, b, s, v]) => `<label>${l}<output>${v}</output><input type="range" name="${k}" min="${a}" max="${b}" step="${s}" value="${v}"></label>`).join('')}</div><div class="fun-out"></div><p class="fun-say" aria-live="polite"></p></form>`,
    'The maths: people x arrive % x open % x click % x buy % x price = money per email. Example: 1,000 x 98% x 45% x 7% x 5% x $49 = about $76.'],
  '@card': [`<div class="who"><b>Sam</b><span class="stat">Reader</span><ul class="tags"><li>source: crust-video</li><li>interest: pizza</li><li>interest: quick-recipes</li><li>intent: curious</li><li>owns: bread-kit</li><li>result: yes</li><li>mood: happy</li></ul><p>"I want to make pizza on Friday nights with the kids, but I get home at 7." Reply, Dec 3.</p><p><b>What stops them:</b> time.</p><p><b>Next email:</b> the pizza class, with "ready in 40 minutes" in the subject.</p></div>`,
    '> **Sam (made up)**. Status: Reader\n> Tags: source: crust-video, interest: pizza, interest: quick-recipes, intent: curious, owns: bread-kit, result: yes, mood: happy\n> Note: "I want to make pizza on Friday nights with the kids, but I get home at 7." Reply, Dec 3.\n> What stops them: time.\n> Next email: the pizza class, with "ready in 40 minutes" in the subject.'],
  '@pick': [`<form class="pick" id="pick"><fieldset><legend>Their status</legend>${['New', 'Reader', 'Last chance', 'Slow lane'].map(t => `<label><input type="radio" name="status" value="${t}"${t === 'Reader' ? ' checked' : ''}><span>${t}</span></label>`).join('')}</fieldset><fieldset><legend>Their tags</legend>${[['wants', 'Asked the price or clicked the product'], ['owns', 'Owns the product'], ['win', 'It worked for them'], ['upset', 'Upset, or waiting for an answer'], ['rest', 'Got an offer in the last 14 days'], ['stop', 'Said stop']].map(([k, l]) => `<label><input type="checkbox" name="${k}"><span>${l}</span></label>`).join('')}</fieldset><div class="pick-out" aria-live="polite"></div></form>`,
    'How to choose for 1 person, first match wins:\n1. Said stop: nothing.\n2. Upset or waiting: answer first, no offer.\n3. Status New: the welcome emails only.\n4. Status Last chance: the last chance email only.\n5. Status Slow lane: big news only.\n6. Reader, offer in the last 14 days: newsletter only.\n7. Reader who owns the product, first win not reached: help emails and the newsletter.\n8. Reader who owns the product and won: upsell or cross-sell, and the newsletter.\n9. Reader who asked the price or clicked the product, owns nothing: promotion and the newsletter.\n10. Any other Reader: the newsletter.'],
  '@hook': [`<form class="hook" id="hook"><div class="hook-in">${[['from', 'Sender name', 'Lou from the bakery'], ['subject', 'Subject line', 'Your crust burns at minute 12'], ['preview', 'Preview', 'The inside is already done at minute 9.'], ['first', 'First sentence', 'You open the oven. Smoke. Again.']].map(([k, l, v]) => `<label>${l}<input type="text" name="${k}" value="${v}" maxlength="160" autocomplete="off"></label>`).join('')}</div><div class="mail" aria-label="How it looks in the inbox"><i aria-hidden="true"></i><div><b data-k="from"></b><b data-k="subject"></b><span></span></div></div><p class="hook-say" aria-live="polite"></p></form>`,
    'In the inbox, a person sees the sender name, the subject line and the preview. With no preview, many inboxes show the first words of the email. Check: subject line under 50 characters, and a preview that adds a new fact.'],
  '@life': [`<ol class="life"><li><b>Day 0</b>They sign up. The welcome email leaves within 5 minutes. Status: New.</li><li><b>Day 1</b>They open the welcome email. Status: Reader.</li><li><b>Weeks 1 to 8</b>They get each newsletter. They open, click and reply.</li><li><b>4 emails missed</b>Silence. 1 email asks: "Still want this?" Status: Last chance.</li><li><b>2 days later</b>Still nothing. Status: Slow lane.</li><li><b>1 click, any day</b>Welcome home. Status: Reader.</li></ol>`,
    '1. Day 0: they sign up, the welcome email leaves within 5 minutes. Status: New.\n2. Day 1: they open it. Status: Reader.\n3. Weeks 1 to 8: they get each newsletter.\n4. 4 emails missed: 1 last chance email. Status: Last chance.\n5. 2 silent days later: Status: Slow lane.\n6. 1 click, any day: Status: Reader.'],
};

const chapters = []; const lines = read('course.src.md').split('\n'); let cards = 0;
for (let i = 0; i < lines.length; i++) {
  const l = lines[i], c = chapters.at(-1), put = (h, m) => { c.html.push(h); c.md.push(m); };
  const take = re => { const o = []; while (i < lines.length && re.test(lines[i])) o.push(lines[i++]); i--; return o; };
  let m;
  if (!l.trim()) continue;
  if ((m = l.match(/^# (.+?) \| (.+?) \| (\w+)$/))) chapters.push({ short: m[1], title: m[2], color: m[3], key: KEYS[m[1]], id: KEYS[m[1]], html: [], md: [] });
  else if ((m = l.match(/^## (.+)/))) put(`<h3>${inl(m[1])}</h3>`, `### ${m[1]}`);
  else if ((m = l.match(/^! (.+)/))) put(`<p class="big">${inl(m[1])}</p>`, `**${m[1]}**`);
  else if (/^\|/.test(l)) put(...table(take(/^\|/)));
  else if (/^- /.test(l)) { const x = take(/^- /); put(`<ul>${x.map(s => `<li>${inl(s.slice(2))}</li>`).join('')}</ul>`, x.join('\n')); }
  else if (/^\d+\. /.test(l)) { const x = take(/^\d+\. /); put(`<ol class="steps">${x.map(s => `<li>${inl(s.replace(/^\d+\. /, ''))}</li>`).join('')}</ol>`, x.join('\n')); }
  else if (/^\+ /.test(l)) { const x = take(/^\+ /); put(`<div class="todo"><h3>Your turn</h3>${x.map(s => `<label><input type="checkbox"><span>${inl(s.slice(2))}</span></label>`).join('')}</div>`, '### Your turn\n\n' + x.map(s => '- [ ] ' + s.slice(2)).join('\n')); }
  else if ((m = l.match(/^=== (real|letter) \| (.+)/))) { i++; const x = []; while (lines[i] !== '===') x.push(lines[i++]);
    put(m[1] === 'real' ? `<aside class="real"><h4>${inl(m[2])}</h4>${x.map(s => `<p>${inl(s)}</p>`).join('')}</aside>` : `<figure class="letter"><figcaption>${inl(m[2])}<button type="button" data-copy>Copy</button></figcaption><div>${x.map(s => `<p>${esc(s)}</p>`).join('')}</div></figure>`,
      m[1] === 'real' ? `> **For real: ${m[2]}**\n` + x.map(s => '> ' + s).join('\n') : `**${m[2]}**\n\n\`\`\`\n${x.join('\n')}\n\`\`\``); }
  else if (/^Q: /.test(l)) { const x = take(/^[QA]: /), q = []; for (let k = 0; k < x.length; k += 2) q.push([x[k].slice(3), x[k + 1].slice(3)]);
    put(`<div class="quiz"><h3>Did you get it?</h3>${q.map(([a, b]) => `<details><summary>${inl(a)}</summary><p>${inl(b)}</p></details>`).join('')}</div>`, '### Did you get it?\n\n' + q.map(([a, b]) => `- ${a}\n  Answer: ${b}`).join('\n')); }
  else if ((m = l.match(/^@rules (.+)/))) put(...ruleList(m[1]));
  else if (WIDGET[l]) put(...WIDGET[l]);
  else if (l === '@cards') { i++; const h = [], md = []; let open = false;
    for (; lines[i] !== '@end'; i++) { const s = lines[i]; if (!s.trim()) continue;
      if (s.startsWith('## ')) { h.push(`${open ? '</div>' : ''}<h3>${inl(s.slice(3))}</h3><div class="cards">`); md.push(`\n#### ${s.slice(3)}\n`); open = true; }
      else { const p = s.replace(/^C: /, '').split(' | '); if (p.length !== 5) throw new Error('Card: ' + s); cards++;
        h.push(`<details><summary><i>${cards}</i>${inl(p[0])}</summary><dl>${['Look at', 'Do', 'Good sign', 'Then'].map((t, k) => `<dt>${t}</dt><dd>${inl(p[k + 1])}.</dd>`).join('')}</dl></details>`);
        md.push(`Q${cards}. **${p[0]}** Look at: ${p[1]}. Do: ${p[2]}. Good sign: ${p[3]}. Then: ${p[4]}.`); } }
    put(`<p class="all"><button type="button" id="cards-all">Open all ${cards}</button></p>${h.join('')}</div>`, md.join('\n')); }
  else if (/^[@=+]/.test(l)) throw new Error('Line not understood: ' + l);
  else put(`<p>${inl(l)}</p>`, l);
}
if (cards !== 56) throw new Error('Cards: ' + cards);
if (Object.keys(rules).some(k => !lines.includes('@rules ' + k))) throw new Error('A family of rules is not on the page');

const ASK = `You help me run my email list. This is the guide I follow: ${chapters.length} chapters, ${count} numbered rules and ${cards} questions.
Start by asking me 3 things, one at a time: what I send, to how many people, and my last 4 results.
Then name the 3 rules I break that cost me the most. For each, give the rule number, the fix and the first step.
Later, check each email I write against the rules and name the rule numbers it breaks.
Use only numbers I give you. When one is missing, ask me. Talk to me in small, simple words.
Lou, the baker, is made up. The boxes marked "For real" are true.`;
const md = (`# How to make the most of your email list\n\n${ASK}\n\n` + chapters.map((c, i) => `## ${i + 1}. ${c.title}\n\n${c.md.filter(Boolean).join('\n\n')}`).join('\n\n') + '\n\nBy Jeremy Lasne, jeremylasne.com. Proofs with no link come from 2 newsletters Jeremy runs, November and December 2026.\n').replaceAll('{{COUNT}}', count);

const tiles = chapters.map((c, i) => `<a class="tile ${c.color}" href="#${c.id}"><b>${i + 1}. ${c.short}</b><span>${c.title}</span>${scene(c.key)}</a>`).join('\n      ');
const nav = chapters.map(c => `<a href="#${c.id}">${c.short}</a>`).join('');
const body = chapters.map((c, i) => `<section id="${c.id}">
<header class="head ${c.color}"><div><p>Chapter ${i + 1}</p><h2>${c.title}</h2></div>${scene(c.key)}</header>
<div class="txt">
${c.html.join('\n')}
</div>
</section>`).join('\n');
body.includes('{{COUNT}}') || (() => { throw new Error('COUNT is gone'); })();
const fill = { LOU: scene('automations'), COUNT: count, CARDS: cards, CHAPTERS: chapters.length, TILES: tiles, NAV: nav, BODY: body.replaceAll('{{COUNT}}', count), MD: esc(md) };
writeFileSync(new URL('../web/index.html', import.meta.url), read('page.html').replace(/\{\{(\w+)\}\}/g, (_, k) => { if (!(k in fill)) throw new Error('Hole: ' + k); return fill[k]; }));
writeFileSync(new URL('../web/guide.md', import.meta.url), md);
console.log(`${chapters.length} chapters, ${count} rules, ${cards} questions, ${md.split(/\s+/).length} words`);
