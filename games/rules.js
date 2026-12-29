/* /games: the rules of the games, without a pixel. games.js draws them. In the games for two, players are 0 and 1 */
(function (out) {
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function range(n) { var a = []; for (var i = 0; i < n; i++) a.push(i); return a; }

  /* ---- sudoku: for one player. A right digit stays, a wrong one counts as a mistake ---- */
  var UNITS = [], OF = range(81).map(function () { return []; });
  range(9).forEach(function (n) {
    UNITS.push(range(9).map(function (i) { return n * 9 + i; }), range(9).map(function (i) { return i * 9 + n; }),
      range(9).map(function (i) { return Math.floor(n / 3) * 27 + (n % 3) * 3 + Math.floor(i / 3) * 9 + i % 3; }));
  });
  UNITS.forEach(function (u) { u.forEach(function (c) { OF[c].push(u); }); });
  function free(g, c) { var used = 0; OF[c].forEach(function (u) { u.forEach(function (d) { used |= 1 << g[d]; }); }); return range(10).filter(function (v) { return v && !(used & 1 << v); }); }
  /* fills g, and stops at the max-th solution. Returns how many it met */
  function solve(g, max) {
    var best = null, at = -1, i, f, n = 0;
    for (i = 0; i < 81; i++) if (!g[i]) { f = free(g, i); if (!best || f.length < best.length) { best = f; at = i; if (f.length < 2) break; } }
    if (!best) return 1;
    shuffle(best);
    for (i = 0; i < best.length; i++) { g[at] = best[i]; n += solve(g, max - n); if (n >= max) return n; }
    g[at] = 0; return n;
  }
  /* true when the simple way is enough: a square with one digit left, or a digit with one square left in a row, column or block */
  function simple(g) {
    for (var go = true; go;) {
      go = false; var f = g.map(function (v, c) { return v ? [] : free(g, c); });
      f.forEach(function (d, c) {
        if (g[c]) return; var v = d.length === 1 ? d[0] : d.filter(function (v) { return OF[c].some(function (u) { return u.every(function (e) { return e === c || f[e].indexOf(v) < 0; }); }); })[0];
        if (v && free(g, c).indexOf(v) >= 0) { g[c] = v; go = true; }
      });
    }
    return g.every(Boolean);
  }
  /* tricky: the simple way must not be enough */
  function sudoku(blanks, tricky) {
    for (;;) {
      var full = range(81).map(function () { return 0; }), g, left = blanks; solve(full, 1); g = full.slice();
      shuffle(range(81)).forEach(function (c) { if (!left) return; var v = g[c]; g[c] = 0; if (solve(g.slice(), 2) === 1) left--; else g[c] = v; });
      if (!left && !(tricky && simple(g.slice()))) return { grid: g, full: full, mine: {}, miss: 0, last: null, over: false };
    }
  }
  function digit(s, c, v) {
    if (s.over || s.grid[c]) return false;
    var ok = s.full[c] === v;
    if (ok) { s.grid[c] = v; s.mine[c] = 1; s.over = s.grid.every(Boolean); } else s.miss++;
    s.last = { c: c, v: v, ok: ok }; return true;
  }

  /* ---- power of 4: 7 columns of 6, cell = row * 7 + column, row 0 on top ---- */
  function four(first) { return { cells: range(42).map(function () { return -1; }), turn: first, last: -1, line: null, over: false }; }
  function drop(s, col) {
    if (s.over) return false;
    var r = 5; while (r >= 0 && s.cells[r * 7 + col] >= 0) r--;
    if (r < 0) return false;
    var who = s.turn, c = r * 7 + col, line = [];
    s.cells[c] = who; s.last = c;
    [[0, 1], [1, 0], [1, 1], [1, -1]].forEach(function (d) {
      var run = [c];
      [1, -1].forEach(function (k) { for (var y = r + d[0] * k, x = col + d[1] * k; y >= 0 && y < 6 && x >= 0 && x < 7 && s.cells[y * 7 + x] === who; y += d[0] * k, x += d[1] * k) run.push(y * 7 + x); });
      if (run.length > 3) line = line.concat(run);
    });
    if (line.length) { s.line = line; s.over = true; } else { s.turn = 1 - who; s.over = s.cells.every(function (v) { return v >= 0; }); }
    return true;
  }

  /* ---- naval battle: 10 by 10. A ship is { x, y, n, v }, v when it stands upright ---- */
  var FLEET = [5, 4, 3, 3, 2];
  function cells(s) { return range(s.n).map(function (i) { return s.v ? (s.y + i) * 10 + s.x : s.y * 10 + s.x + i; }); }
  function fits(ships, i, s) {
    if (s.x < 0 || s.y < 0 || s.x + (s.v ? 1 : s.n) > 10 || s.y + (s.v ? s.n : 1) > 10) return false;
    var mine = cells(s); return ships.every(function (o, j) { return j === i || !cells(o).some(function (c) { return mine.indexOf(c) >= 0; }); });
  }
  function fleet() {
    var ships = [];
    FLEET.forEach(function (n) { var s; do { s = { x: Math.floor(Math.random() * 10), y: Math.floor(Math.random() * 10), n: n, v: Math.random() < .5 }; } while (!fits(ships, -1, s)); ships.push(s); });
    return ships;
  }
  /* turned around its middle, on the nearest place that is free */
  function turned(ships, i) {
    var s = ships[i], h = Math.floor(s.n / 2), X = s.x + (s.v ? -h : h), Y = s.y + (s.v ? h : -h), best = null, far = 1e3;
    range(100).forEach(function (c) { var o = { x: c % 10, y: Math.floor(c / 10), n: s.n, v: !s.v }, d = Math.abs(o.x - X) + Math.abs(o.y - Y); if (d < far && fits(ships, i, o)) { far = d; best = o; } });
    return best || s;
  }
  /* shots[p]: the cells fired at the sea of p */
  function naval(first) { return { phase: "place", placing: first, cover: true, ships: [fleet(), fleet()], shots: [[], []], first: first, turn: first, last: null, over: false }; }
  function sunk(s, p) { return s.ships[p].filter(function (o) { return cells(o).every(function (c) { return s.shots[p].indexOf(c) >= 0; }); }); }
  function fire(s, c) {
    var who = s.turn, sea = 1 - who;
    if (s.over || s.phase !== "battle" || s.shots[sea].indexOf(c) >= 0) return false;
    s.shots[sea].push(c);
    var ship = s.ships[sea].filter(function (o) { return cells(o).indexOf(c) >= 0; })[0], down = sunk(s, sea);
    s.last = { who: who, c: c, hit: !!ship, sunk: ship && down.indexOf(ship) >= 0 ? ship.n : 0 };
    /* a hit gives another shot, water passes the turn */
    if (down.length === FLEET.length) s.over = true; else if (!ship) s.turn = sea;
    return true;
  }

  /* ---- minesweeper: 10 by 10, the mines are sleepers. The first square is always free with all its neighbours, and
     the grid can be cleared by logic alone, without a guess ---- */
  var AROUND = range(100).map(function (c) { return range(100).filter(function (d) { return d !== c && Math.abs(d % 10 - c % 10) < 2 && Math.abs(Math.floor(d / 10) - Math.floor(c / 10)) < 2; }); });
  function mines(n) { return { n: n, mine: null, open: range(100).map(function () { return 0; }), flag: range(100).map(function () { return 0; }), last: null, over: false, won: false }; }
  function near(mine, c) { return AROUND[c].filter(function (d) { return mine[d]; }).length; }
  /* opens c, and spreads from every square with no sleeper around. Returns the squares that opened */
  function spread(mine, open, flag, c) {
    var todo = [c], out = [];
    while (todo.length) { var d = todo.pop(); if (open[d] || flag[d]) continue; open[d] = 1; out.push(d); if (!mine[d] && !near(mine, d)) todo = todo.concat(AROUND[d]); }
    return out;
  }
  /* plays the grid with logic only: true when it gets to the end */
  function logic(mine, n, c) {
    var open = range(100).map(function () { return 0; }), known = open.slice(), none = open.slice(); spread(mine, open, none, c);
    for (;;) {
      var facts = [], seen = {}, safe = {}, bad = {}, found = known.filter(Boolean).length, shut = range(100).filter(function (d) { return !open[d] && !known[d]; });
      if (shut.length + found === n) return true;
      var fact = function (at, k) { var id = at.join(); if (at.length && !seen[id]) { seen[id] = 1; facts.push({ at: at, k: k }); } };
      range(100).forEach(function (d) { if (open[d]) fact(AROUND[d].filter(function (e) { return !open[e] && !known[e]; }), near(mine, d) - AROUND[d].filter(function (e) { return known[e]; }).length); });
      if (shut.length < 16) fact(shut, n - found);
      /* a group inside another tells what the rest of the larger one holds */
      for (var i = 0; i < facts.length && facts.length < 400; i++) for (var j = 0; j < facts.length; j++) {
        var a = facts[i], b = facts[j]; if (a.at.length < b.at.length && a.at.every(function (e) { return b.at.indexOf(e) >= 0; })) fact(b.at.filter(function (e) { return a.at.indexOf(e) < 0; }), b.k - a.k);
      }
      facts.forEach(function (f) { if (!f.k) f.at.forEach(function (e) { safe[e] = 1; }); else if (f.k === f.at.length) f.at.forEach(function (e) { bad[e] = 1; }); });
      safe = Object.keys(safe); bad = Object.keys(bad); if (!safe.length && !bad.length) return false;
      bad.forEach(function (e) { known[e] = 1; }); safe.forEach(function (e) { spread(mine, open, none, +e); });
    }
  }
  function lay(n, c) {
    var spots = range(100).filter(function (d) { return d !== c && AROUND[c].indexOf(d) < 0; }), mine;
    do { mine = range(100).map(function () { return 0; }); shuffle(spots).slice(0, n).forEach(function (d) { mine[d] = 1; }); } while (!logic(mine, n, c));
    return mine;
  }
  /* a tap on a closed square opens it. On a number with all its flags set, it opens the other squares around */
  function dig(s, c) {
    if (s.over || s.flag[c]) return [];
    if (!s.mine) s.mine = lay(s.n, c);
    var go = [c], out = [];
    if (s.open[c]) { if (AROUND[c].filter(function (d) { return s.flag[d]; }).length !== near(s.mine, c)) return []; go = AROUND[c]; }
    go.forEach(function (d) { out = out.concat(spread(s.mine, s.open, s.flag, d)); });
    if (!out.length) return out;
    var woke = out.filter(function (d) { return s.mine[d]; }); s.last = woke.length ? woke[0] : c;
    if (woke.length) s.over = true; else if (s.open.filter(Boolean).length === 100 - s.n) s.over = s.won = true;
    return out;
  }
  function mark(s, c) { if (s.over || s.open[c]) return false; s.flag[c] = s.flag[c] ? 0 : 1; if (s.last === null) s.last = c; return true; }

  /* ---- 2048: 4 by 4. A tile is { i: its name, v: its value }. A slide sends all of them to one side: 0 left, 1 up, 2 right, 3 down.
     Two alike that meet become one, once in a slide ---- */
  function sow(s) { var f = range(16).filter(function (c) { return !s.cells[c]; }), c = f[Math.floor(Math.random() * f.length)]; s.cells[c] = { i: s.n++, v: Math.random() < .9 ? 2 : 4 }; return c; }
  /* n: the first free name, so a tile never takes the name of one from the game before */
  function twos(n) { var s = { cells: range(16).map(function () { return null; }), n: n || 1, score: 0, top: 2, last: null, over: false, won: false, hold: false }; sow(s); sow(s); s.top = Math.max.apply(0, s.cells.map(function (t) { return t ? t.v : 0; })); return s; }
  function stuck(s) { return s.cells.every(function (t, c) { return t && !(c % 4 < 3 && s.cells[c + 1] && s.cells[c + 1].v === t.v) && !(c < 12 && s.cells[c + 4] && s.cells[c + 4].v === t.v); }); }
  /* returns null when nothing can go that way, or what happened: the tiles that went, the pairs that joined, the new tile */
  function slide(s, d) {
    if (s.over || s.hold) return null;
    var to = range(16).map(function () { return null; }), went = [], gone = [], made = [], gain = 0;
    range(4).forEach(function (l) {
      var line = range(4).map(function (i) { var k = d > 1 ? 3 - i : i; return d % 2 ? k * 4 + l : l * 4 + k; }), w = 0, open = false;
      line.forEach(function (c) {
        var t = s.cells[c], p; if (!t) return;
        if (open && (p = to[line[w - 1]]).v === t.v) {
          var at = line[w - 1], n = { i: s.n++, v: t.v * 2, m: 1 }; gone.push({ i: p.i, v: p.v, c: at }, { i: t.i, v: t.v, c: at }); to[at] = n; made.push(at); gain += n.v; open = false;
        } else { to[line[w]] = t; if (line[w] !== c) went.push(t.i); w++; open = true; }
      });
    });
    if (!went.length && !made.length) return null;
    s.cells = to; s.score += gain; s.last = d; made.forEach(function (c) { s.top = Math.max(s.top, to[c].v); });
    var out = { went: went, gone: gone, made: made, gain: gain, born: sow(s) };
    if (s.top >= 2048 && !s.won) s.won = s.hold = true; else s.over = stuck(s);
    return out;
  }
  /* after 2048 the game can go on */
  function more(s) { if (!s.hold) return false; s.hold = false; s.over = stuck(s); return true; }

  out.Rules = { twos: twos, slide: slide, stuck: stuck, more: more, OF: OF, solve: solve, sudoku: sudoku, simple: simple, digit: digit, mines: mines, near: near, logic: logic, dig: dig, mark: mark, AROUND: AROUND, four: four, drop: drop, FLEET: FLEET, cells: cells, fits: fits, fleet: fleet, turned: turned, naval: naval, sunk: sunk, fire: fire };
})(typeof window === "undefined" ? module.exports : window);
