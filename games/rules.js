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


  /* ---- thin ice: 7 wide, 9 tall, in 5 shapes that look the same from both ends. On each turn a player moves one step, in any of the 8 ways, then breaks one square of ice.
     The first who cannot move falls in. ice: 1 ice, 0 water, 2 a peak that nobody crosses or breaks ---- */
  var FLOES = {
    Floe: ["  #B#  ", " ##### ", "#######", "#######", "#######", "#######", "#######", " ##### ", "  #A#  "],
    Ring: ["  #B#  ", " ##### ", "### ###", "##   ##", "##   ##", "##   ##", "### ###", " ##### ", "  #A#  "],
    Strait: ["###B###", "#######", "#######", " ##### ", "  ###  ", " ##### ", "#######", "#######", "###A###"],
    Peaks: ["###B###", "#^###^#", "#######", "#^##^##", "#######", "##^##^#", "#######", "#^###^#", "###A###"],
    Star: ["#  #  #", "## # ##", "###B###", "  ###  ", "#######", "  ###  ", "###A###", "## # ##", "#  #  #"]
  };
  function thin(first, floe) { var m = FLOES[floe] ? floe : "Floe", a = FLOES[m].join(""); return { floe: m, ice: a.split("").map(function (t) { return t === " " ? 0 : t === "^" ? 2 : 1; }), at: [a.indexOf("A"), a.indexOf("B")], turn: first, step: "move", last: null, over: false }; }
  function steps(s, p) { var a = s.at[p]; return range(63).filter(function (c) { return s.ice[c] === 1 && c !== s.at[0] && c !== s.at[1] && Math.abs(c % 7 - a % 7) < 2 && Math.abs(Math.floor(c / 7) - Math.floor(a / 7)) < 2; }); }
  function step(s, c) { if (s.over || s.step !== "move" || steps(s, s.turn).indexOf(c) < 0) return false; s.last = { who: s.turn, from: s.at[s.turn], to: c, hole: -1 }; s.at[s.turn] = c; s.step = "break"; return true; }
  function smash(s, c) {
    if (s.over || s.step !== "break" || s.ice[c] !== 1 || c === s.at[0] || c === s.at[1]) return false;
    s.ice[c] = 0; s.last.hole = c; s.step = "move"; if (steps(s, 1 - s.turn).length) s.turn = 1 - s.turn; else s.over = true; /* the turn stays with the winner */
    return true;
  }

  /* ---- the bridge: alone, or two players in one team. 5 worlds of 9 by 12 squares, each with a shape of its own, and 3 to 6 friends to bring from the camp to the flag.
     Together it is one turn each, with pieces of their own. Alone, one player has all the pieces. As soon as land and wood link the camp to the flag, the friends walk.
     Wood holds 2 of them, or 1 big one; land and rocks hold all. Then the world moves (nature). wood[c]: { p: who laid it, i: the piece, h: how many it can still hold, t: the turns before it burns }.
     A game is made from its seed alone. rivers.js keeps the seeds and the number of pieces; scripts/rivers.cjs finds them, and plays each one to the end first ---- */
  /* S the camp, G the flag, # land, M land with something on it, . where wood goes, a space: nothing at all */
  var MAPS = {
    River: ["  GGG### ", " ##GG####", "M###.....", "M#.......", ".........", ".........", "...######", "....####.", "##.......", "###......", "M###SSS##", "  ##SSS# "],
    Canyon: [" M#...#M ", "M##....#M", "SS.....##", "SS.......", "S....#...", "S....#...", "##...#..G", "M#...#..G", "##.....GG", "#......GG", "M##...###", "  #...#  "],
    Swamp: ["  ...GGG ", " ....GGG.", "...#...#.", ".#.......", ".....#...", "..#....M.", "......#..", ".#.......", "....#....", ".......#.", ".SSS.....", " SSS...  "],
    Volcano: ["  #GGG#  ", " ##GGG## ", "##.....##", "#.......#", "M.......M", "..##M##..", "..##M##..", "M.......M", "#.......#", "##.....##", " ##SSS## ", "  #SSS#  "],
    Storm: ["GGM...   ", "GGG...#..", "GG...##..", ".........", "..##.....", "..##...#.", "......##.", ".........", ".##......", ".#...SSS ", ".....SSS ", "   ..SMS "]
  };
  var WIDE = 9, TALL = 12, LANDS = Object.keys(MAPS), SHAPES = { i2: [[0, 0], [1, 0]], i3: [[0, 0], [1, 0], [2, 0]], i4: [[0, 0], [1, 0], [2, 0], [3, 0]], v3: [[0, 0], [1, 0], [1, 1]], l4: [[0, 0], [1, 0], [2, 0], [2, 1]], j4: [[0, 0], [1, 0], [2, 0], [0, 1]], z4: [[0, 0], [1, 0], [1, 1], [2, 1]], t4: [[0, 0], [1, 0], [2, 0], [1, 1]] }, STEEP = {
    Easy: { crew: 3, big: 0, rock: 3, block: 1, crocs: 1, burn: 9, bolts: 1, bags: [["i2", "i3", "i3", "i4"], ["v3", "i2", "i3", "l4"]] },
    Medium: { crew: 4, big: 1, rock: 2, block: 3, crocs: 1, burn: 8, bolts: 2, bags: [["i2", "i3", "i3", "i4"], ["v3", "v3", "i2", "l4", "z4"]] },
    Hard: { crew: 5, big: 1, rock: 1, block: 4, crocs: 2, burn: 7, bolts: 3, bags: [["i2", "i3", "i3", "i4"], ["v3", "v3", "i2", "l4", "z4"]] }
  };
  /* a piece after r quarter turns, from its top left corner */
  var TURNED = {};
  function spun(k, r) {
    if (TURNED[k + r]) return TURNED[k + r]; var a = SHAPES[k].map(function (p) { return p.slice(); }), x, y, n; for (n = r; n > 0; n--) a = a.map(function (p) { return [-p[1], p[0]]; });
    x = Math.min.apply(0, a.map(function (p) { return p[0]; })); y = Math.min.apply(0, a.map(function (p) { return p[1]; })); return TURNED[k + r] = a.map(function (p) { return [p[0] - x, p[1] - y]; });
  }
  /* the squares it takes when its middle is on c, moved inside the river if it sticks out */
  function under(k, r, c) {
    var a = spun(k, r), w = Math.max.apply(0, a.map(function (p) { return p[0]; })), h = Math.max.apply(0, a.map(function (p) { return p[1]; })), x = Math.max(0, Math.min(WIDE - 1 - w, c % WIDE - Math.floor(w / 2))), y = Math.max(0, Math.min(TALL - 1 - h, Math.floor(c / WIDE) - Math.floor(h / 2)));
    return a.map(function (p) { return (y + p[1]) * WIDE + x + p[0]; });
  }
  /* ground: 0 wood can lie there, 1 a rock, 2 takes no wood, 3 land, 4 land that nobody crosses, 5 nothing, 6 the camp, 7 the flag */
  function firm(g) { return g === 1 || g === 3 || g === 6 || g === 7; }
  function dry(s, c) { return !s.wood[c] && !s.ground[c] && !s.crocs.some(function (o) { return o.c === c; }); }
  function lies(s, at) { return at.every(function (c) { return dry(s, c); }); }
  /* the square next to c, d away (1, -1, WIDE or -WIDE), or -1 */
  function beside(c, d) { var e = c + d; return e < 0 || e >= WIDE * TALL || (Math.abs(d) === 1 && Math.floor(e / WIDE) !== Math.floor(c / WIDE)) ? -1 : e; }
  var SIDES = [-WIDE, WIDE, -1, 1];
  /* the way over that uses the least wood. need: count the empty squares still to fill instead. Returns { cost, path } or null */
  function way(s, need) {
    var cost = [], back = [], open = [], done = [], best = -1, c, i, j, k, d, v, size = WIDE * TALL, load = s.kin[s.saved] || 1;
    function price(c) { var w = s.wood[c], g = s.ground[c]; return firm(g) ? 0 : w ? need ? .01 : w.h >= load ? 10 + w.h : Infinity : need && !g ? 1 : Infinity; }
    for (c = 0; c < size; c++) { cost[c] = Infinity; back[c] = -1; if (s.ground[c] === 6) { cost[c] = 0; open.push(c); } }
    while (open.length) {
      for (j = 0, k = 1; k < open.length; k++) if (cost[open[k]] < cost[open[j]]) j = k;
      i = open[j]; open[j] = open[open.length - 1]; open.pop(); if (done[i]) continue; done[i] = 1; if (s.ground[i] === 7) { best = i; break; }
      for (k = 0; k < 4; k++) { d = beside(i, SIDES[k]); if (d < 0 || done[d]) continue; v = cost[i] + price(d) + .001; if (v < cost[d]) { cost[d] = v; back[d] = i; open.push(d); } }
    }
    if (best < 0) return null; for (var path = [], n = best; n >= 0; n = back[n]) path.unshift(n);
    return { cost: cost[best], path: path };
  }
  /* one friend walks over. The wood under them wears, and sinks at the second one, or at once under a big one */
  function walkOver(s) { var w = s.saved < s.kin.length && way(s); if (!w) return null; var load = s.kin[s.saved]; w.path.forEach(function (c) { if (s.wood[c] && (s.wood[c].h -= load) < 1) s.wood[c] = null; }); s.saved++; return w.path; }
  function canLay(s, p) { return s.hand[p].some(function (k) { return range(4).some(function (r) { return range(WIDE * TALL).some(function (c) { return lies(s, under(k, r, c)); }); }); }); }
  function lay1(s, n, r, c) {
    var k = s.hand[s.turn][n], at; if (s.over || s.due || !k || !lies(s, at = under(k, r, c))) return null; var p = s.turn, hue = s.alone ? k[0] === "i" ? 0 : 1 : p;
    at.forEach(function (c) { s.wood[c] = { p: hue, i: s.count, h: 2 }; if (s.burn) s.wood[c].t = s.burn; }); s.count++; s.left--; s.hand[p].splice(n, 1); if (s.bag[p].length) s.hand[p].splice(n, 0, s.bag[p].shift()); s.last = at; s.turn = s.alone ? 0 : 1 - p; s.due = true; return at;
  }
  /* after each piece the world moves once. Returns what happened, for the drawing:
     Canyon: wood tied to no land and no rock drifts one square down the river. Swamp: each crocodile swims one square, and bites the wood in its way.
     Volcano: wood burns away after some turns. Storm: lightning takes the wood on the marked squares */
  function nature(s) {
    var out = { drift: [], lost: [], bite: [], burnt: [], bolt: [] }, c; s.due = false; if (s.saved >= s.kin.length) return out;
    if (s.land === "Canyon") {
      var seen = {}, loose = [];
      for (c = 0; c < s.wood.length; c++) if (s.wood[c] && !seen[c]) {
        var todo = [c], raft = [], tied = false; seen[c] = 1;
        while (todo.length) { var e = todo.pop(); raft.push(e); SIDES.forEach(function (q) { var d = beside(e, q); if (d < 0) return; if (s.ground[d] && s.ground[d] !== 2 && s.ground[d] !== 5) tied = true; if (s.wood[d] && !seen[d]) { seen[d] = 1; todo.push(d); } }); }
        if (!tied) loose.push(raft);
      }
      loose.sort(function (a, b) { return Math.max.apply(0, b) - Math.max.apply(0, a); }).forEach(function (raft) {
        /* a raft stops against what is below it. Past the edge it falls */
        if (raft.some(function (c) { var d = beside(c, WIDE); return d >= 0 && s.ground[d] !== 5 && (s.ground[d] || (s.wood[d] && raft.indexOf(d) < 0)); })) return;
        var was = raft.map(function (c) { var w = s.wood[c]; s.wood[c] = null; return w; }); raft.forEach(function (c, i) { var d = beside(c, WIDE); if (d >= 0 && !s.ground[d]) { s.wood[d] = was[i]; out.drift.push(d); } else out.lost.push({ c: c, p: was[i].p }); });
      });
    }
    s.crocs.forEach(function (o) {
      for (var k = 0; k < 2; k++) {
        var d = beside(o.c, o.d); if (d >= 0 && s.wood[d]) { out.bite.push({ c: d, p: s.wood[d].p, gone: s.wood[d].h < 2 }); if (--s.wood[d].h < 1) s.wood[d] = null; o.d = -o.d; return; }
        if (d < 0 || s.ground[d] || s.crocs.some(function (q) { return q.c === d; })) { o.d = -o.d; continue; } o.c = d; return;
      }
    });
    if (s.burn) s.wood.forEach(function (w, c) { if (w && --w.t < 1) { out.burnt.push({ c: c, p: w.p }); s.wood[c] = null; } });
    if (s.sky.length) { out.bolt = s.sky.shift().map(function (c) { var w = s.wood[c]; s.wood[c] = null; return { c: c, p: w ? w.p : -1 }; }); }
    return out;
  }
  /* once all is still: is it won, lost, or whose turn is it */
  function settle(s) { if (s.saved >= s.kin.length) s.over = s.won = true; else if (!s.left) s.over = true; else if (!canLay(s, s.turn)) { s.turn = 1 - s.turn; if (!canLay(s, s.turn)) s.over = true; } }
  /* the same numbers each time, from a seed */
  function dice(a) { return function () { a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function bridge(land, level, seed, left, alone) {
    var L = STEEP[level], crew = L.crew + (level === "Hard" && (land === "River" || land === "Canyon" || land === "Volcano") ? 1 : 0), roll = dice(seed * 31 + LANDS.indexOf(land) * 7 + L.crew), size = WIDE * TALL, all, s;
    function mix(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(roll() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    var ground = MAPS[land].join("").split("").map(function (t) { return { ".": 0, "#": 3, M: 4, " ": 5, S: 6, G: 7 }[t]; }), gaps = range(size).filter(function (c) { return !ground[c]; });
    s = { team: true, land: land, level: level, seed: seed, wood: range(size).map(function () { return null; }), ground: ground, crocs: [], sky: [], burn: land === "Volcano" ? L.burn : 0, kin: range(crew).map(function () { return 1; }), saved: 0, count: 0, alone: !!alone, turn: alone ? 0 : seed % 2, last: null, due: false, over: false, won: false, left: left, all: left, hand: [], bag: [] };
    all = mix(gaps.slice()); all.slice(0, L.rock).forEach(function (c) { ground[c] = 1; }); all.slice(L.rock, L.rock + L.block).forEach(function (c) { ground[c] = 2; });
    /* the big friends are never the first two */
    mix(range(crew - 2)).slice(0, L.big).forEach(function (i) { s.kin[i + 2] = 2; });
    gaps = gaps.filter(function (c) { return !ground[c]; });
    if (land === "Swamp") mix(gaps.slice()).slice(0, L.crocs).forEach(function (c) { s.crocs.push({ c: c, d: SIDES[Math.floor(roll() * 4)] }); });
    if (land === "Storm") s.sky = range(40).map(function () { return mix(gaps.slice()).slice(0, L.bolts); });
    [0, 1].forEach(function (p) { var b = [], mine = alone ? p ? 0 : left : Math.ceil((left - (p === s.turn ? 0 : 1)) / 2); while (b.length < mine) b = b.concat(mix(alone ? L.bags[0].concat(L.bags[1]) : L.bags[p].slice())); b = b.slice(0, mine); s.hand[p] = b.slice(0, 3); s.bag[p] = b.slice(3); });
    return s;
  }

  out.Rules = { thin: thin, FLOES: FLOES, steps: steps, step: step, smash: smash, WIDE: WIDE, TALL: TALL, LANDS: LANDS, MAPS: MAPS, STEEP: STEEP, spun: spun, under: under, lies: lies, way: way, walkOver: walkOver, lay1: lay1, nature: nature, settle: settle, bridge: bridge, twos: twos, slide: slide, stuck: stuck, more: more, OF: OF, solve: solve, sudoku: sudoku, simple: simple, digit: digit, mines: mines, near: near, logic: logic, dig: dig, mark: mark, AROUND: AROUND, four: four, drop: drop, FLEET: FLEET, cells: cells, fits: fits, fleet: fleet, turned: turned, naval: naval, sunk: sunk, fire: fire };
})(typeof window === "undefined" ? module.exports : window);
