/* The bridge (/games/#the-bridge): finds the rivers, and writes games/rivers.js.
     node scripts/rivers.cjs find Swamp Master Alone 12 > part.json    12 rivers of one kind (run several at once)
     node scripts/rivers.cjs join part*.json                     writes games/rivers.js
     node scripts/rivers.cjs check                               plays every river to the end again
   A careful player keeps the best positions at each turn and looks for the fewest pieces. The river then gives that number, plus SPARE.
   A hasty player only looks at the piece in hand: how often they fail tells how hard a river is. */
const fs = require("fs"), path = require("path"), R = require("../games/rules.js").Rules, OUT = path.join(__dirname, "../games/rivers.js");
const SPARE = { Hard: 1, Expert: 0, Master: 0 }, /* the fewest and the most pieces */ LONG = { Hard: [8, 13], Expert: [10, 15], Master: [12, 18] }, CELLS = R.WIDE * R.TALL;
const copy = s => ({ ...s, wood: s.wood.map(w => w && { ...w }), crocs: s.crocs.map(o => ({ ...o })), sky: s.sky.slice(), hand: s.hand.map(h => h.slice()), bag: s.bag.map(h => h.slice()) });
function flow(s) { while (R.walkOver(s)); R.nature(s); while (R.walkOver(s)); R.settle(s); return s; }
function worth(s, n) { if (s.won) return 1e6; const w = R.way(s, true); let hold = 0; for (const d of s.wood) if (d) hold += d.h * (d.t ? Math.min(1, d.t / 4) : 1); return s.saved * 30 - (w ? w.cost : 12) * 10 + hold * 1.1; }
function moves(s) { const out = [], me = s.hand[s.turn]; me.forEach((k, h) => { if (me.indexOf(k) !== h) return; const seen = new Set(); for (let r = 0; r < 4; r++) for (let c = 0; c < CELLS; c++) { const at = R.under(k, r, c), id = at.slice().sort((a, b) => a - b).join(); if (seen.has(id) || !R.lies(s, at)) continue; seen.add(id); out.push([h, r, c]); } }); return out; }
/* returns the list of moves that wins, or null */
function solve(s, width) {
  let now = [{ s: copy(s), m: [] }];
  while (now.length) {
    const next = new Map();
    for (const o of now) for (const m of moves(o.s)) { const t = copy(o.s); R.lay1(t, ...m); flow(t); if (t.won) return o.m.concat([m]); if (t.over) continue; const key = t.saved + "|" + t.turn + t.wood.map(w => w ? w.h + (w.t || "") : "-").join("") + t.hand.join("/"); if (!next.has(key)) next.set(key, { s: t, m: o.m.concat([m]), v: worth(t) }); }
    now = [...next.values()].sort((a, b) => b.v - a.v).slice(0, width);
  }
  return null;
}
function find(land, level, side, want, from) {
  const alone = side === "Alone", out = [], W = +process.env.WIDTH || 14, until = Date.now() + (+process.env.SECONDS || 50) * 1000;
  for (let seed = from || 1; out.length < want && Date.now() < until; seed++) {
    const a = R.bridge(land, level, seed, 30, alone), w = R.way(a, true); if (!w || w.cost < 4) continue;
    const best = solve(a, W); if (!best || best.length < LONG[level][0] || best.length > LONG[level][1]) continue;
    /* the count changes what each one holds, so look again with these pieces only */
    for (let n = best.length + SPARE[level]; n < best.length + 4; n++) { const b = R.bridge(land, level, seed, n, alone); const m = solve(b, W); if (!m) continue; /* at most 1 piece more than needed */ if (n - m.length < 2 && !solve(b, 1)) out.push([seed, n]); break; }
  }
  return out;
}
const [what, ...a] = process.argv.slice(2);
if (what === "find") console.log(JSON.stringify({ land: a[0], level: a[1], side: a[2], list: find(a[0], a[1], a[2], +a[3], +a[4]) }));
else if (what === "join") {
  const all = {}; ["Alone", "Together"].forEach(w => R.LANDS.forEach(l => Object.keys(R.STEEP).forEach(v => { all[w + " " + l + " " + v] = []; })));
  a.forEach(f => { const p = JSON.parse(fs.readFileSync(f)); all[p.side + " " + p.land + " " + p.level].push(...p.list); });
  /* the shorter ones first */
  for (const k in all) all[k].sort((x, y) => x[1] - y[1]);
  fs.writeFileSync(OUT, "/* /games: the rivers of The bridge, [seed, pieces]. Written by scripts/rivers.cjs, which wins each of them first */\n(function (out) { out.Rivers = {\n" + Object.keys(all).map(k => "  " + JSON.stringify(k) + ": " + JSON.stringify(all[k])).join(",\n") + "\n}; })(typeof window === \"undefined\" ? module.exports : window);\n");
} else if (what === "check") {
  const all = require(OUT).Rivers; let bad = 0;
  for (const k in all) if (!a[0] || k.includes(a[0])) { const [w, l, v] = k.split(" "); let won = 0; for (const [seed, n] of all[k]) if (solve(R.bridge(l, v, seed, n, w === "Alone"), +process.env.WIDTH || 14)) won++; bad += all[k].length - won; console.log(k + ": " + won + " of " + all[k].length + " won, pieces " + all[k].map(r => r[1]).join(" ")); }
  process.exit(bad ? 1 : 0);
}
if (require.main !== module) module.exports = { solve, flow, moves, copy };
