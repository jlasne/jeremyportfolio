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


  /* ---- thin ice: 7 by 7. On each turn a player moves one step, in any of the 8 ways, then breaks one square of ice.
     The first who cannot move falls in ---- */
  function thin(first) { return { ice: range(49).map(function () { return 1; }), at: [45, 3], turn: first, step: "move", last: null, over: false }; }
  function steps(s, p) { var a = s.at[p]; return range(49).filter(function (c) { return s.ice[c] && c !== s.at[0] && c !== s.at[1] && Math.abs(c % 7 - a % 7) < 2 && Math.abs(Math.floor(c / 7) - Math.floor(a / 7)) < 2; }); }
  function step(s, c) { if (s.over || s.step !== "move" || steps(s, s.turn).indexOf(c) < 0) return false; s.last = { who: s.turn, from: s.at[s.turn], to: c, hole: -1 }; s.at[s.turn] = c; s.step = "break"; return true; }
  function smash(s, c) {
    if (s.over || s.step !== "break" || !s.ice[c] || c === s.at[0] || c === s.at[1]) return false;
    s.ice[c] = 0; s.last.hole = c; s.step = "move"; if (steps(s, 1 - s.turn).length) s.turn = 1 - s.turn; else s.over = true; /* the turn stays with the winner */
    return true;
  }

  /* ---- ghosts: 6 by 6. 8 ghosts each, 4 kind and 4 mean, and only their owner knows which. Orange starts at the bottom.
     A player wins when a kind ghost of theirs leaves by a far corner, when they have caught the 4 kind ones of the other, or when the other has caught their 4 mean ones.
     c: the square, or -1 once caught, -2 once out ---- */
  var DOORS = [[0, 5], [30, 35]], HOME = [[25, 26, 27, 28, 31, 32, 33, 34], [1, 2, 3, 4, 7, 8, 9, 10]];
  function hidden() { return shuffle([1, 1, 1, 1, 0, 0, 0, 0]); }
  function haunt(first) { var g = []; [0, 1].forEach(function (p) { var k = hidden(); HOME[p].forEach(function (c, i) { g.push({ p: p, k: k[i], c: c }); }); }); return { phase: "place", placing: first, cover: true, first: first, g: g, turn: first, last: null, over: false, why: "" }; }
  function on(s, c) { return s.g.findIndex(function (o) { return o.c === c; }); }
  function floats(s, i) { var o = s.g[i]; return range(36).filter(function (c) { var n = on(s, c); return Math.abs(c % 6 - o.c % 6) + Math.abs(Math.floor(c / 6) - Math.floor(o.c / 6)) === 1 && (n < 0 || s.g[n].p !== o.p); }); }
  function caught(s, p, k) { return s.g.filter(function (o) { return o.p === p && o.k === k && o.c === -1; }).length; }
  function drift(s, i, c) {
    var o = s.g[i]; if (s.over || s.phase !== "play" || !o || o.p !== s.turn || o.c < 0 || floats(s, i).indexOf(c) < 0) return false;
    var n = on(s, c), who = s.turn; if (n >= 0) s.g[n].c = -1; s.last = { who: who, i: i, from: o.c, to: c, prey: n }; o.c = c;
    if (caught(s, 1 - who, 1) === 4) { s.over = true; s.why = "kind"; } else if (caught(s, 1 - who, 0) === 4) { s.over = true; s.why = "mean"; s.turn = 1 - who; } else s.turn = 1 - who;
    return true;
  }
  function atDoor(s, i) { var o = s.g[i]; return !!o && DOORS[o.p].indexOf(o.c) >= 0; }
  function leave(s, i) { var o = s.g[i]; if (s.over || !atDoor(s, i) || o.p !== s.turn || !o.k) return false; s.last = { who: s.turn, i: i, from: o.c, to: -2, prey: -1 }; o.c = -2; s.over = true; s.why = "out"; return true; }

  /* ---- sprouts: on a sheet of 1000 by 1000. A line joins two dots, or a dot to itself, and touches nothing. A dot takes 3 lines, and each line
     gets a new dot. The last who can draw wins. DISC: around a dot its lines are straight, so there is always a way out between two of them ---- */
  var DISC = 36, GAP = 8, SIDE = 100;
  function far(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
  function place(d) { return [d.x, d.y]; }
  /* the same line with a point each 6 or less */
  function even(pts) {
    var out = [pts[0]];
    for (var i = 1; i < pts.length; i++) { var a = pts[i - 1], b = pts[i], d = far(a, b), n = Math.ceil(d / 6); for (var k = 1; k <= n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
    return out;
  }
  function soft(pts, times) { for (; times > 0; times--) pts = pts.map(function (p, i) { var a = pts[i - 1], b = pts[i + 1]; return a && b ? [(a[0] + p[0] * 2 + b[0]) / 4, (a[1] + p[1] * 2 + b[1]) / 4] : p; }); return pts; }
  /* a line that crosses itself loses the loop */
  function plain(pts) {
    function side(a, b, c) { return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); }
    for (var i = 0; i < pts.length - 3; i++) for (var j = pts.length - 2; j > i + 1; j--) { var a = pts[i], b = pts[i + 1], c = pts[j], d = pts[j + 1]; if (Math.abs(a[0] - c[0]) < 13 && Math.abs(a[1] - c[1]) < 13 && side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0) { pts = pts.slice(0, i + 1).concat(pts.slice(j + 1)); break; } }
    return pts;
  }
  function touches(s, p, gap) { return s.lines.some(function (l) { return l.pts.some(function (o) { return Math.abs(o[0] - p[0]) < gap && Math.abs(o[1] - p[1]) < gap && far(o, p) < gap; }); }); }
  function lives(s, a, b) { return a === b ? s.dots[a].n < 2 : s.dots[a].n < 3 && s.dots[b].n < 3; }
  /* room for a new dot at p, a point of the line own */
  function room(s, p, own, i, slack) {
    if (Math.min(p[0], p[1], 1000 - p[0], 1000 - p[1]) < DISC + 4) return false;
    return s.dots.every(function (d) { return far(place(d), p) > DISC * 2 + slack; }) && !touches(s, p, DISC + slack) && !(own && own.some(function (o, j) { return Math.abs(j - i) > 14 && far(o, p) < DISC; }));
  }
  /* what a hand has drawn from a to b becomes a clean line, or says what is wrong: "full", "short", "touch" or "room" */
  function trace(s, a, b, raw) {
    if (!lives(s, a, b)) return { why: "full" };
    var A = place(s.dots[a]), B = place(s.dots[b]), pts = plain(even(soft(even([A].concat(raw, [B]).map(function (p) { return [Math.max(14, Math.min(986, p[0])), Math.max(14, Math.min(986, p[1]))]; })), 4))), i = 0, j, k;
    if (a === b) { while (i < pts.length && far(pts[i], A) < DISC) i++; j = i; while (j < pts.length && far(pts[j], A) < DISC * 2.2) j++; while (j < pts.length && far(pts[j], A) >= DISC) j++; if (j >= pts.length) return { why: "short" }; }
    else { pts.forEach(function (p, n) { if (far(p, A) < DISC) i = n + 1; }); j = i; while (j < pts.length && far(pts[j], B) >= DISC) j++; }
    var mid = pts.slice(i, j); if (mid.length < 4) return { why: "short" };
    for (k = 0; k < mid.length; k++) { if (touches(s, mid[k], GAP) || s.dots.some(function (d, n) { return n !== a && n !== b && far(place(d), mid[k]) < DISC + 8; })) return { why: "touch", at: mid[k] }; }
    pts = even([A].concat(mid, [B])); var best = -1, half = pts.length / 2;
    pts.forEach(function (p, n) { if ((best < 0 || Math.abs(n - half) < Math.abs(best - half)) && far(p, A) > DISC * 2 && far(p, B) > DISC * 2 && room(s, p, pts, n, 1)) best = n; });
    if (best < 0) return { why: "room" };
    /* straight through the new dot too */
    var m = pts[best]; for (i = best; i && far(pts[i], m) < DISC; i--); for (j = best; j < pts.length - 1 && far(pts[j], m) < DISC; j++);
    var head = even(pts.slice(0, i + 1).concat([m])), tail = even([m].concat(pts.slice(j))); return { pts: head.concat(tail.slice(1)), at: head.length - 1 };
  }
  /* the free squares of the sheet, 10 by 10 each, for a line from a to b */
  function sheet(s, a, b, more) {
    var free = range(SIDE * SIDE).map(function (c) { var x = c % SIDE, y = Math.floor(c / SIDE); return x > 1 && y > 1 && x < SIDE - 2 && y < SIDE - 2 ? 1 : 0; });
    function block(p, r) { for (var y = Math.max(0, Math.floor((p[1] - r) / 10)); y <= Math.min(SIDE - 1, (p[1] + r) / 10); y++) for (var x = Math.max(0, Math.floor((p[0] - r) / 10)); x <= Math.min(SIDE - 1, (p[0] + r) / 10); x++) if (Math.hypot(x * 10 + 5 - p[0], y * 10 + 5 - p[1]) < r) free[y * SIDE + x] = 0; }
    s.lines.forEach(function (l) { l.pts.forEach(function (p) { block(p, GAP + 5); }); }); if (more) more.forEach(function (p) { block(p, GAP + 5); });
    s.dots.forEach(function (d, n) { block(place(d), n === a || n === b ? DISC + 1 : DISC + 13); });
    return free;
  }
  function spot(c) { return [c % SIDE * 10 + 5, Math.floor(c / SIDE) * 10 + 5]; }
  /* how far each free square is from a line, a dot or the edge, up to 9 */
  function width(free) {
    var w = free.map(function (f) { return f ? 9 : 0; }), c;
    for (c = 0; c < w.length; c++) if (w[c]) w[c] = Math.min(w[c], w[c - 1] + 1, w[c - SIDE] + 1, w[c - SIDE - 1] + 1, w[c - SIDE + 1] + 1);
    for (c = w.length - 1; c >= 0; c--) if (w[c]) w[c] = Math.min(w[c], w[c + 1] + 1, w[c + SIDE] + 1, w[c + SIDE + 1] + 1, w[c + SIDE - 1] + 1);
    return w;
  }
  /* the shortest way from a point to every free square it can reach. A narrow place costs more, so the line stays in the middle */
  function flood(free, from) {
    var dist = {}, back = {}, all = [], wide = width(free), queue = [], at = 0, done = {};
    function add(c, d) { d = Math.round(d); (queue[d] = queue[d] || []).push(c); }
    free.forEach(function (f, c) { if (f && far(spot(c), from) < DISC + 17) { dist[c] = 0; add(c, 0); } });
    for (; at < queue.length; at++) for (var i = 0, q = queue[at] || []; i < q.length; i++) {
      var c = q[i], x = c % SIDE; if (done[c]) continue; done[c] = 1; all.push(c);
      [-1, 1, -SIDE, SIDE, -SIDE - 1, -SIDE + 1, SIDE - 1, SIDE + 1].forEach(function (d, k) { var e = c + d, v; if (!free[e] || Math.abs(e % SIDE - x) > 1) return; v = dist[c] + Math.round((k > 3 ? 14 : 10) * (1 + 6 / wide[e] - 6 / 9)); if (dist[e] === undefined || v < dist[e]) { dist[e] = v; back[e] = c; add(e, v); } });
    }
    return { dist: dist, back: back, all: all, wide: wide };
  }
  function walk(f, c) { var out = []; while (c !== undefined) { out.push(spot(c)); c = f.back[c]; } return out; }
  /* finds a line from a to b by itself: first a place for the new dot, then a way to it from each side. null: there is none */
  function route(s, a, b) {
    if (!lives(s, a, b)) return null;
    var A = place(s.dots[a]), B = place(s.dots[b]), free = sheet(s, a, b), fa = flood(free, A), fb = a === b ? fa : flood(free, B), tries = 0, bad = [];
    function price(c) { return Math.max(fa.dist[c], fb.dist[c]) * 2 + 900 / fa.wide[c] + (a === b ? Math.abs(far(spot(c), A) - 170) * 9 : 0); } /* a loop is wide enough to be seen */
    var spots = fa.all.filter(function (c) { return fb.dist[c] !== undefined; }).sort(function (x, y) { return price(x) - price(y); });
    for (var i = 0; i < spots.length && tries < 14; i++) {
      var m = spot(spots[i]); if (bad.some(function (o) { return far(o, m) < 45; }) || !room(s, m, null, 0, 3)) continue; tries++; bad.push(m);
      var one = walk(fa, spots[i]).reverse(), g = flood(sheet(s, a, b, even([A].concat(one)).filter(function (p) { return far(p, m) > 22 && far(p, A) > DISC - 8; })), B), end = null;
      g.all.forEach(function (c) { var d = far(spot(c), m); if (d < 40 && d > 22 && (end === null || g.dist[c] < g.dist[end])) { var p = spot(c), q = one[Math.max(0, one.length - 4)]; if ((p[0] - m[0]) * (q[0] - m[0]) + (p[1] - m[1]) * (q[1] - m[1]) < d * far(q, m) * .4) end = c; } });
      if (end === null) continue;
      var raw = one.concat(walk(g, end)); for (var t = 0; t < 3; t++) { var r = trace(s, a, b, soft(even(raw), [30, 8, 0][t])); if (r.pts) return r; }
    }
    return null;
  }
  function anyLine(s) { for (var a = 0; a < s.dots.length; a++) for (var b = a; b < s.dots.length; b++) if (route(s, a, b)) return [a, b]; return null; }
  function sprouts(first, n) {
    var turn = Math.random() * 6.28; return { dots: range(n).map(function (i) { var a = turn + i * 6.283 / n, r = 270 + Math.random() * 60; return { x: Math.round(500 + Math.cos(a) * r), y: Math.round(500 + Math.sin(a) * r), n: 0, p: -1 }; }), lines: [], turn: first, last: null, over: false };
  }
  /* r: what trace or route found */
  function grow(s, a, b, r) {
    if (s.over || !r || !r.pts) return false; var m = r.pts[r.at], x = Math.round(m[0]), y = Math.round(m[1]);
    s.lines.push({ p: s.turn, a: a, b: b, at: r.at, pts: r.pts.map(function (p) { return [Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10]; }) });
    s.dots[a].n++; s.dots[b].n++; s.dots.push({ x: x, y: y, n: 2, p: s.turn }); s.last = s.dots.length - 1; if (anyLine(s)) s.turn = 1 - s.turn; else s.over = true; return true;
  }

  out.Rules = { thin: thin, steps: steps, step: step, smash: smash, DOORS: DOORS, HOME: HOME, hidden: hidden, haunt: haunt, on: on, floats: floats, caught: caught, drift: drift, atDoor: atDoor, leave: leave, DISC: DISC, sprouts: sprouts, lives: lives, trace: trace, route: route, grow: grow, touches: touches, anyLine: anyLine, twos: twos, slide: slide, stuck: stuck, more: more, OF: OF, solve: solve, sudoku: sudoku, simple: simple, digit: digit, mines: mines, near: near, logic: logic, dig: dig, mark: mark, AROUND: AROUND, four: four, drop: drop, FLEET: FLEET, cells: cells, fits: fits, fleet: fleet, turned: turned, naval: naval, sunk: sunk, fire: fire };
})(typeof window === "undefined" ? module.exports : window);
