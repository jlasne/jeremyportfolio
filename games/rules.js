/* /games: the rules of the three games, without a pixel. games.js draws them. Players are 0 and 1 */
(function (out) {
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function range(n) { var a = []; for (var i = 0; i < n; i++) a.push(i); return a; }

  /* ---- sudoku: one grid for two. A right digit gives 1 point, plus 3 for each row, column or box it closes. Right or wrong, the turn passes ---- */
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
  function sudoku(blanks, first) {
    for (;;) {
      var full = range(81).map(function () { return 0; }), g, left = blanks; solve(full, 1); g = full.slice();
      shuffle(range(81)).forEach(function (c) { if (!left) return; var v = g[c]; g[c] = 0; if (solve(g.slice(), 2) === 1) left--; else g[c] = v; });
      if (!left) return { grid: g, full: full, own: range(81).map(function () { return -1; }), pts: [0, 0], turn: first, last: null, over: false };
    }
  }
  function digit(s, c, v) {
    if (s.over || s.grid[c]) return false;
    var who = s.turn, ok = s.full[c] === v, won = 0;
    if (ok) {
      s.grid[c] = v; s.own[c] = who;
      won = 1 + 3 * OF[c].filter(function (u) { return u.every(function (d) { return s.grid[d]; }); }).length;
      s.pts[who] += won; s.over = s.grid.every(Boolean);
    }
    s.last = { who: who, c: c, v: v, ok: ok, won: won }; s.turn = 1 - who; return true;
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
    if (down.length === FLEET.length) s.over = true; else s.turn = sea;
    return true;
  }

  out.Rules = { OF: OF, solve: solve, sudoku: sudoku, digit: digit, four: four, drop: drop, FLEET: FLEET, cells: cells, fits: fits, fleet: fleet, turned: turned, naval: naval, sunk: sunk, fire: fire };
})(typeof window === "undefined" ? module.exports : window);
