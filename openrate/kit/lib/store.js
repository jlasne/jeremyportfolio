// One JSON file per email list, on the owner's computer. Every change can be undone.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

export const HOME = process.env.OPENRATE_HOME || path.join(os.homedir(), '.openrate');
const SHIPPED = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'rules');
const LISTS = path.join(HOME, 'lists');
const HISTORY = path.join(HOME, 'history');
const RULES = path.join(HOME, 'rules');
const KEEP = 15;

export class Say extends Error {} // a message meant for the AI, not a crash

const mk = d => fs.mkdirSync(d, { recursive: true, mode: 0o700 });
function write(file, text) {
  mk(path.dirname(file));
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, text, { mode: 0o600 });
  fs.renameSync(tmp, file);
}
export const slug = s => String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);

// Two apps can be open on the same list: one works at a time.
const wait = ms => new Promise(r => setTimeout(r, ms));
export async function locked(fn) {
  mk(HOME);
  const lock = path.join(HOME, 'lock');
  const until = Date.now() + 20000;
  for (;;) {
    try { fs.mkdirSync(lock); break; } catch (e) {
      if (e.code !== 'EEXIST') throw e;
      let age = 0;
      try { age = Date.now() - fs.statSync(lock).mtimeMs; } catch { continue; }
      if (age > 300000) { fs.rmSync(lock, { recursive: true, force: true }); continue; } // left by an app that stopped
      if (Date.now() > until) throw new Say('Another app is working on this list. Try again in a minute.');
      await wait(100);
    }
  }
  try { return await fn(); } finally { fs.rmSync(lock, { recursive: true, force: true }); }
}

export const listNames = () => (fs.existsSync(LISTS) ? fs.readdirSync(LISTS).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)).sort() : []);
const fresh = name => ({ name, me: { about: '', voice: '', products: [] }, contacts: {}, emails: [], drafts: [], lessons: [], n: 0 });

export function open(name, { create = false } = {}) {
  const names = listNames();
  let key = name ? slug(name) : null;
  if (!key) {
    if (names.length === 1) key = names[0];
    else if (names.length > 1) throw new Say(`There are ${names.length} lists: ${names.join(', ')}. Say which one with "list".`);
    else if (create) key = 'my-list';
    else throw new Say('The list is empty. Bring contacts first with `bring_contacts` (MailCheap, a CSV export, or the demo).');
  }
  const file = path.join(LISTS, `${key}.json`);
  if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!create) throw new Say(`No list called "${key}". ${names.length ? `Lists: ${names.join(', ')}.` : 'Bring contacts first with `bring_contacts`.'}`);
  return fresh(key);
}

// Saves the list, after keeping the version before it. Batches of the same job count as 1 step to undo.
export function save(db, what, { group = false } = {}) {
  const file = path.join(LISTS, `${db.name}.json`);
  const dir = path.join(HISTORY, db.name);
  mk(dir);
  const steps = fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort();
  const last = steps.length ? JSON.parse(fs.readFileSync(path.join(dir, steps.at(-1)), 'utf8')) : null;
  if (!(group && last && last.what === what && Date.now() - last.at < 3600000)) {
    const before = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
    const n = steps.length ? Number(steps.at(-1).slice(0, -5)) + 1 : 1;
    write(path.join(dir, `${String(n).padStart(8, '0')}.json`), JSON.stringify({ what, at: Date.now(), before }));
    for (const old of steps.slice(0, Math.max(0, steps.length + 1 - KEEP))) fs.rmSync(path.join(dir, old));
  }
  write(file, JSON.stringify(db));
}

export function undo(name) {
  const db = open(name);
  const dir = path.join(HISTORY, db.name);
  const steps = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort() : [];
  if (!steps.length) throw new Say('Nothing to undo.');
  const step = JSON.parse(fs.readFileSync(path.join(dir, steps.at(-1)), 'utf8'));
  const file = path.join(LISTS, `${db.name}.json`);
  if (step.before === null) fs.rmSync(file); else write(file, step.before);
  fs.rmSync(path.join(dir, steps.at(-1)));
  return { undone: step.what, left: steps.length - 1 };
}

// Rules: the owner's own version wins over the one shipped with OpenRate.
export const TOPICS = ['talk', 'qualify', 'offers', 'write', 'learn'];
const pick = f => { const own = path.join(RULES, f); return fs.readFileSync(fs.existsSync(own) ? own : path.join(SHIPPED, f), 'utf8'); };
export const rule = topic => pick(`${topic}.md`);
export const numbers = () => ({ ...JSON.parse(fs.readFileSync(path.join(SHIPPED, 'numbers.json'), 'utf8')), ...JSON.parse(pick('numbers.json')) });
export const setRule = (topic, text) => write(path.join(RULES, `${topic}.md`), text);
export const setNumbers = n => write(path.join(RULES, 'numbers.json'), JSON.stringify(n, null, 2));
export const resetRule = topic => fs.rmSync(path.join(RULES, topic === 'numbers' ? 'numbers.json' : `${topic}.md`), { force: true });
