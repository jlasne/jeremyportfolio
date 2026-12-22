// The checks code can do on a draft. Taste stays with the AI and the owner.
const WORDS = ['unlock', 'elevate', 'supercharge', 'unleash', 'empower', 'revolutionize', 'skyrocket', 'game changer', 'game-changer', 'seamless', 'cutting-edge', 'groundbreaking', 'next-level', 'mind-blowing', 'dive in', 'delve', 'in today\'s fast-paced world', 'look no further', 'moreover', 'furthermore', 'act now', 'risk-free', '100% free', 'guaranteed'];
export const links = t => [...String(t).matchAll(/https?:\/\/[^\s)>"'\]]+/g)].map(m => m[0].replace(/[.,!?;:]+$/, ''));
const place = u => { try { const x = new URL(u); return x.host + x.pathname.replace(/\/$/, ''); } catch { return u; } };

export function check({ subject = '', preview = '', body = '' }, n) {
  const bad = [];
  const add = (rule, fix) => bad.push({ rule, fix });
  const all = `${subject}\n${preview}\n${body}`;
  if (!subject.trim()) add('subject', 'Write a subject.');
  if (subject.length > n.subject_max) add('subject', `${subject.length} characters. The limit is ${n.subject_max}.`);
  if (/!!|\b[A-Z]{4,}\b.*\b[A-Z]{4,}\b/.test(subject)) add('subject', 'Remove the capitals or the "!!". Spam filters read them too.');
  if (!preview.trim()) add('preview', 'Add a preview line with a new fact.');
  else if (preview.trim().toLowerCase() === subject.trim().toLowerCase()) add('preview', 'It repeats the subject. Add a new fact.');
  if (!body.trim()) add('body', 'The email is empty.');
  const text = body.replace(/\[([^\]]+)\]\(https?:[^)]+\)/g, '$1').replace(/https?:\/\/\S+/g, '').replace(/[*_#>`]/g, '');
  const long = text.split(/(?<=[.!?:])\s+|\n+/).map(s => s.trim()).filter(s => s.split(/\s+/).length > n.sentence_max_words);
  for (const s of long.slice(0, 5)) add('long sentence', `${s.split(/\s+/).length} words, the limit is ${n.sentence_max_words}: "${s.slice(0, 70)}..."`);
  const places = new Set(links(body).filter(u => !/unsubscribe|preferences/i.test(u)).map(place));
  if (places.size > 1) add('one action', `It links to ${places.size} places: ${[...places].slice(0, 4).join(', ')}. Keep 1.`);
  if (/[\u2014\u2013]/.test(all)) add('dashes', 'Replace the long dash with a period or a colon.');
  const low = all.toLowerCase();
  const hits = WORDS.filter(w => new RegExp(`(^|[^a-z])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z]|$)`).test(low));
  if (hits.length) add('empty words', `Say it with a fact: ${hits.join(', ')}.`);
  if (/\[ADD:[^\]]*\]|\bTODO\b|lorem ipsum/i.test(all)) add('missing fact', 'Ask the owner for the fact left in brackets.');
  return bad;
}
