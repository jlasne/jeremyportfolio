// Builds site/guide/index.html and site/guide/rules.md from rules.src.md.
// Line format: N. **Rule.** Detail. | Proof. [Source](url)
import { readFileSync, writeFileSync } from 'node:fs';
const at = p => new URL(p, import.meta.url);
const sections = [];
for (const line of readFileSync(at('rules.src.md'), 'utf8').split('\n')) {
  const h = line.match(/^## (.+?): (.+)$/), r = line.match(/^(\d+)\. \*\*(.+?)\*\*\s*(.*)$/);
  if (h) sections.push({ short: h[1], title: h[2], id: h[1].toLowerCase().replace(/\W+/g, '-'), rules: [] });
  else if (r) { const [detail, proof] = r[3].split(/\s*\|\s+/); sections.at(-1).rules.push({ n: +r[1], rule: r[2], detail: detail.trim(), proof: proof?.trim() }); }
  else if (line.trim()) throw new Error('Line not understood: ' + line);
}
const all = sections.flatMap(s => s.rules);
all.forEach((r, i) => { if (r.n !== i + 1) throw new Error(`Rule ${r.n} should be ${i + 1}`); });

const ASK = `You help me run my email list. Follow the ${all.length} rules below.
Start by asking me 3 things, one at a time: what I send, to how many people, and my last 4 results.
Then name the 3 rules I break that cost me the most. For each, give the fix and the first step.
Later, check each email I write against the rules and name the rule numbers it breaks.
Use only numbers I give you. When one is missing, ask me.`;
const md = `# ${all.length} rules to make the most of your email list\n\n${ASK}\n\n` + sections.map(s => `## ${s.title}\n\n` + s.rules.map(r => `${r.n}. **${r.rule}**${r.detail ? ' ' + r.detail : ''}${r.proof ? `\n   Proof: ${r.proof}` : ''}`).join('\n')).join('\n\n') + '\n\nBy Jeremy Lasne, openrate.email. Proofs with no link come from 2 newsletters Jeremy runs, November and December 2026.\n';

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const inl = s => esc(s).replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, '<a href="$2">$1</a>').replace(/`([^`]+)`/g, '<code>$1</code>');
const nav = sections.map(s => `<a href="#${s.id}"><span>${s.short}</span><i>${s.rules[0].n}-${s.rules.at(-1).n}</i></a>`).join('\n      ');
const body = sections.map(s => `<section id="${s.id}">
      <h2>${s.title}</h2>
      <ol start="${s.rules[0].n}">
${s.rules.map(r => `        <li id="r${r.n}"><a class="n" href="#r${r.n}" aria-label="Link to rule ${r.n}">${r.n}</a><div><h3>${inl(r.rule)}</h3>${r.detail ? `<p>${inl(r.detail)}</p>` : ''}${r.proof ? `<p class="proof">${inl(r.proof)}</p>` : ''}</div></li>`).join('\n')}
      </ol>
    </section>`).join('\n    ');
const html = readFileSync(at('page.html'), 'utf8').replaceAll('{{COUNT}}', all.length).replace('{{NAV}}', () => nav).replace('{{BODY}}', () => body).replace('{{MD}}', () => esc(md));
writeFileSync(at('../site/guide/index.html'), html);
writeFileSync(at('../site/guide/rules.md'), md);
console.log(`${sections.length} sections, ${all.length} rules`);
