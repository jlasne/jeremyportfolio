/* /games: sudoku, minesweeper, 2048, power of 4 and naval battle around their 3D boards. rules.js holds the rules, games.js the page,
   garden.js, meadow.js, roof.js, fair.js and fleet.js draw. window.Boards gets the tools of games.js (K) and gives back the 5 games, as Duo does in duo.js.
   Each game says what to write (hud), what a tap does (tap) and what a key does (key); board() does the rest: loading, pointer, camera */
window.Boards = function (K) {
  var R = window.Rules, FX = window.FX, el = K.el, NAMES = K.NAMES, mem = K.mem, count = K.count, root = document.documentElement, V = "?v=2";
  var BLANKS = { Hard: 50, Expert: 53, Master: 56 }, SLEEPERS = { Hard: 16, Expert: 20, Master: 24 }, KIND = ["carrier", "battleship", "cargo ship", "submarine", "speedboat"];
  if (!BLANKS[mem.level]) mem.level = "Hard"; if (!SLEEPERS[mem.depth]) mem.depth = "Hard";
  function buzz(t) { if (navigator.vibrate) try { navigator.vibrate(t); } catch (e) {} }
  function points(n) { return n.toLocaleString("en-US"); }
  function score(now, w) { w = w || K.wins(); return '<span class="score" role="img" aria-label="' + NAMES[0] + " " + count(w[0], "win") + ", " + NAMES[1] + " " + count(w[1], "win") + '">' + [0, 1].map(function (p) { return '<b class="p' + p + (now === p ? " now" : "") + '">' + w[p] + "</b>"; }).join("") + "</span>"; }
  function row(mid, end) { return '<div class="mate hud">' + K.button("menu", "Menu", "quit") + (mid || "<i></i>") + (end || "<i></i>") + "</div>"; }
  function stat(t, cls) { return '<span class="stat ' + (cls || "") + '">' + t + "</span>"; }
  function done(mid) { return '<div class="keys">' + K.button("again", "Play again", "go") + K.button("menu", "Menu", "mute") + "</div>" + (mid ? '<div class="mate"><i></i>' + mid + "<i></i></div>" : ""); }
  function first(s, started, more) { return (more || "") + '<div class="keys">' + K.button("play", started ? "Continue" : "Play", "go") + (started ? K.button("again", "Restart", "mute") : "") + "</div>"; }

  /* one game on its board. o: fresh, old, hud, sync, tap, and if it needs them key, hover, press, grab */
  function board(id, file, o) {
    var world = null, loading = null, pan = null, B = o.B = { busy: false, turn: 0, spot: -1 };
    function here() { return K.id() === id && world && K.state(); }
    function fit() { if (!world || K.id() !== id) return; var a = el.say.getBoundingClientRect(), b = el.tools.getBoundingClientRect(), w = el.board.getBoundingClientRect(); if (w.left > 60) world.fit(w.top, w.bottom - 26, w.left, 20); else world.fit(a.bottom + 4, b.top - 8); }
    function wake() {
      if (world || loading) return; loading = import("/games/" + file + ".js" + V).then(function (m) { var cv = document.createElement("canvas"); cv.className = "world"; cv.setAttribute("aria-hidden", "true"); document.body.insertBefore(cv, document.body.firstChild); world = B.world = new m.World(cv); window.board = { id: id, world: world, B: B }; })
        .catch(function (e) { world = B.world = false; if (window.console) console.warn(e); }).then(function () { loading = null; if (K.id() !== id) { if (world) world.cv.hidden = true; return; } K.render(); if (world) game.enter(); });
    }
    B.draw = function () { K.save(); K.render(); }; B.fit = fit;
    /* a new game, in play (on) or behind the menu */
    B.again = function (on) { B.turn++; B.busy = false; B.spot = -1; K.fresh(); K.state().on = on; B.draw(); };
    var game = {
      fresh: function (f) { var s = o.fresh(f, K.state()); s.on = false; return s; }, old: o.old,
      draw: function (s) {
        root.setAttribute("data-world", id); K.put("players", ""); if (o.look) root.setAttribute("data-look", o.look(s)); else root.removeAttribute("data-look");
        if (world === false) { K.say("This game needs 3D", "Open it in another browser, or on another device."); return K.put("tools", ""); }
        o.hud(s); if (!world) return; if (world.state !== s) { world.state = s; B.busy = false; if (o.reset) o.reset(s); world.load(s, true, o.extra && o.extra(s)); } o.sync(s, world); fit();
      },
      press: function (k, s, n) {
        if (o.press && o.press(k, s, n)) return;
        if (k === "play") { s.on = true; B.draw(); }
        else if (k === "again") B.again(true);
        else if (k === "menu") { if (s.over) return B.again(false); if (B.busy) return; s.on = false; B.spot = -1; B.draw(); }
      },
      go: function () {},
      key: function (e) {
        var s = here(), f = document.activeElement, on = f && f.tagName === "BUTTON"; if (!s || !s.on || (on && (e.key === "Enter" || e.key === " "))) return false;
        var d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!o.key(s, e.key, d, world)) return false; e.preventDefault(); return true;
      },
      enter: function () { el.board.tabIndex = 0; el.board.setAttribute("role", "application"); el.board.setAttribute("aria-label", o.label); if (!world) return wake(); window.board = { id: id, world: world, B: B }; world.cv.hidden = false; world.show(true); },
      stop: function () { B.busy = false; B.turn++; pan = null; B.spot = -1; if (root.getAttribute("data-world") === id) { root.removeAttribute("data-world"); root.removeAttribute("data-look"); } el.board.style.cursor = ""; if (K.id() === id) ["role", "aria-label", "tabindex"].forEach(function (a) { el.board.removeAttribute(a); }); if (world) { world.still(); world.end = null; world.state = null; world.show(false); world.cv.hidden = true; } }
    };
    /* the pointer: a tap plays, a drag turns the board around, or does what the game wants (grab) */
    el.board.addEventListener("pointerdown", function (e) {
      var s = here(); if (!s || pan) return; if (e.button && !(e.button === 2 && o.long)) return; e.preventDefault(); el.board.focus({ preventScroll: true });
      var c = world.pick(e.clientX, e.clientY); if (e.button === 2) { if (s.on && !s.over && c >= 0) o.long(s, c, world); return; }
      pan = { p: e.pointerId, x: e.clientX, y: e.clientY, t: world.turn, far: 0, c: c, type: e.pointerType }; if (s.on && !s.over && o.grab && o.grab(s, pan, world)) pan.mine = true; else world.held = true;
      if (o.long && s.on && !s.over) pan.timer = setTimeout(function () { if (pan && pan.far < 10 && pan.c >= 0 && here()) { pan.done = true; o.long(K.state(), pan.c, world); } }, 380);
    });
    addEventListener("pointermove", function (e) {
      var s = here(); if (!s) return;
      if (pan && e.pointerId === pan.p) { var dx = e.clientX - pan.x, dy = e.clientY - pan.y; pan.far = Math.max(pan.far, Math.hypot(dx, dy)); if (pan.far >= 10) clearTimeout(pan.timer); if (pan.mine) return o.move(s, pan, e, world); if (pan.far >= 10) world.turn = Math.max(-.6, Math.min(.6, pan.t - dx * .004)); return; }
      if (e.pointerType === "mouse" && o.hover) { var c = e.target === el.board && s.on && !s.over ? world.pick(e.clientX, e.clientY) : -1; if (c !== B.over) { B.over = c; el.board.style.cursor = o.hover(s, c, world) ? "pointer" : ""; } }
    });
    function up(e) { if (!pan || e.pointerId !== pan.p) return; var s = here(), a = pan; pan = null; clearTimeout(a.timer); if (!world) return; world.held = false; if (!s) return; if (a.mine) return o.drop(s, a, e.type === "pointercancel", world); if (e.type === "pointercancel" || a.far >= 10 || a.done || !s.on || s.over || a.c < 0) return; o.tap(s, a.c, world); }
    addEventListener("pointerup", up); addEventListener("pointercancel", up); ["resize", "room"].forEach(function (n) { addEventListener(n, function () { if (here()) fit(); }); });
    el.board.addEventListener("contextmenu", function (e) { if (here()) e.preventDefault(); });
    return game;
  }
  /* the next square for an arrow */
  function step(c, d, w, h, from) { return c < 0 ? from : (c % w + d[0] + w) % w + w * ((Math.floor(c / w) + d[1] + h) % h); }

  /* ---- sudoku ---- */
  var sudoku = {
    label: "Sudoku grid. Arrows choose a square, 1 to 9 write a digit.",
    fresh: function () { var s = R.sudoku(BLANKS[mem.level], true); s.level = mem.level; return s; }, old: function (s) { return !BLANKS[s.level]; },
    look: function (s) { return s.level; },
    hud: function (s) {
      var l = s.last, left = s.grid.filter(function (v) { return !v; }).length, c = this.B.spot;
      if (s.over) { K.say("In full bloom!", count(s.miss, "mistake")); return K.put("tools", done()); }
      if (!s.on) { K.say("Sudoku", count(left, "empty square") + (mem.solved ? ". " + count(mem.solved, "grid") + " solved" : "")); return K.put("tools", first(s, !!l, K.choose(BLANKS, l ? s.level : mem.level))); }
      K.say(!l ? "Tap an empty stone" : l.ok ? l.v + " is right" : l.v + " is wrong here", !l ? "Each row, column and island holds 1 to 9." : "");
      K.put("tools", '<div class="pad" role="group" aria-label="Digits">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (n) { return '<button type="button" data-k="n' + n + '"' + (c < 0 || s.grid[c] ? " disabled" : "") + ">" + n + "</button>"; }).join("") + "</div>" + row(stat(left + " left"), stat(count(s.miss, "mistake"))));
    },
    sync: function (s, w) { w.sync(s, this.B.spot); },
    tap: function (s, c) { this.B.spot = c; buzz(6); K.render(); },
    hover: function (s, c) { return c >= 0; },
    press: function (k, s, n) {
      if (k[0] === "l" && !s.on) { if (mem.level === k.slice(1) && s.level === mem.level) return true; mem.level = k.slice(1); this.B.again(false); return true; }
      if (k[0] === "n") { this.write(s, n); return true; }
    },
    write: function (s, v) {
      var c = this.B.spot, w = this.B.world; if (c < 0 || !s.on || !R.digit(s, c, v)) return; if (s.over) this.B.spot = -1; K.moved(); if (!w) return;
      if (!s.last.ok) { buzz([20, 40, 20]); return w.wrong(c, v); } buzz(12); w.right(c, s.over ? [s.grid.map(function (d, i) { return i; })] : R.OF[c].filter(function (u) { return u.every(function (d) { return s.grid[d]; }); })); if (s.over) FX.confetti();
    },
    key: function (s, k, d) { if (s.over) return false; if (/^[1-9]$/.test(k)) { this.write(s, +k); return true; } if (!d) return false; this.B.spot = step(this.B.spot, d, 9, 9, 40); K.render(); return true; }
  };

  /* ---- minesweeper ---- */
  var PLACE = { Hard: "Meadow", Expert: "Beach", Master: "Moon" }, mines = {
    label: "Minesweeper grid. Arrows choose a square, Enter opens it, F sets a flag.", flags: false,
    fresh: function () { var s = R.mines(SLEEPERS[mem.depth]); s.level = mem.depth; return s; }, old: function (s) { return !SLEEPERS[s.level]; },
    look: function (s) { return PLACE[s.level]; }, reset: function () { this.flags = false; },
    hud: function (s) {
      var marked = s.flag.filter(Boolean).length, me = this;
      if (s.over) { K.say(s.won ? "All still asleep!" : "You woke one up!", s.won ? "You found all " + s.n + " sleepers." : s.n + " sleepers were hidden here."); return K.put("tools", done()); }
      if (!s.on) { K.say(PLACE[s.level], s.n + " friends sleep here" + (mem.nights ? ". " + count(mem.nights, "grid") + " cleared" : "")); return K.put("tools", first(s, s.last !== null, K.choose(SLEEPERS, s.last !== null ? s.level : mem.depth))); }
      K.say("Let them sleep", s.last === null ? "Tap a square. A number counts the sleepers around it." : "");
      K.put("tools", '<div class="pad mode" role="group" aria-label="A tap will">' + [["o", "Open"], ["p", K.FLAG + "Flag"]].map(function (m) { return '<button type="button" data-k="' + m[0] + '" aria-pressed="' + (me.flags === (m[0] === "p")) + '">' + m[1] + "</button>"; }).join("") + "</div>" + row(stat(count(s.n, "sleeper")), stat(count(marked, "flag"))));
    },
    sync: function (s, w) { w.sync(s, this.key1 || !this.B.spot ? -1 : this.B.spot); w.point(s.on && !s.over && this.key1 ? this.B.spot : -1); },
    tap: function (s, c, w) { this.key1 = false; this.B.spot = -1; if (this.flags && !s.open[c]) this.long(s, c, w); else this.dig(s, c, w); },
    dig: function (s, c, w) { var out = R.dig(s, c); if (!out.length) { if (!s.over) w.no(c); return; } w.sync(s, -1, false, out, c); K.moved(); w.puff(out, c); if (s.won) { FX.confetti(); buzz([20, 30, 20]); } else if (s.over) { buzz([30, 40, 60]); w.wake(s.last); FX.shake(w.cv, 8); } else buzz(8); },
    long: function (s, c, w) { if (!R.mark(s, c)) return w.no(c); buzz(12); this.B.draw(); },
    hover: function (s, c, w) { var ok = c >= 0 && !s.open[c]; this.key1 = false; this.B.spot = -1; w.point(-1); w.sync(s, ok ? c : -1); return ok; },
    press: function (k, s) { if (k[0] === "l" && !s.on) { if (mem.depth === k.slice(1) && s.level === mem.depth) return true; mem.depth = k.slice(1); this.B.again(false); return true; } if (k === "o" || k === "p") { this.flags = k === "p"; K.render(); return true; } },
    key: function (s, k, d, w) { if (s.over) return false; var c = this.B.spot; if (d) { this.key1 = true; this.B.spot = step(c, d, 10, 10, 44); w.point(this.B.spot); return true; } if (c < 0) return false; if (k === "Enter" || k === " ") { this.dig(s, c, w); return true; } if (k === "f" || k === "F") { this.long(s, c, w); return true; } return false; }
  };

  /* ---- 2048 ---- */
  function rank(v) { return Math.min(12, Math.round(Math.log(v) / Math.LN2)) - 1; }
  var WAY = [[-1, 0], [0, -1], [1, 0], [0, 1]], twos = {
    label: "2048. Arrows slide the friends.",
    fresh: function (f, was) { return R.twos(was && was.n); }, old: function () { return false; },
    /* the day goes by with the best friend on the roof */
    look: function (s) { return s.top < 64 ? "Morning" : s.top < 256 ? "Noon" : s.top < 512 ? "Evening" : "Night"; }, extra: function () { return rank(mem.peak || 2); },
    hud: function (s) {
      var names = K.LOOK, i = rank(s.top), next = names[i + 1], best = stat("Best " + points(mem.best || 0)), now = '<b class="total">' + points(s.score) + "</b>";
      if (s.hold) { K.say("2048! You did it", points(s.score) + " points."); return K.put("tools", '<div class="keys">' + K.button("more", "Keep going", "go") + K.button("again", "New game", "mute") + "</div>"); }
      if (s.over) { K.say(s.record ? "New best score!" : "No move left", "You got to " + s.top + " with " + points(s.score) + " points."); return K.put("tools", done()); }
      if (!s.on) { K.say("2048", (mem.best ? "Best score: " + points(mem.best) : "Two alike become one.") + (mem.made ? ". 2048 reached " + count(mem.made, "time") : "")); return K.put("tools", first(s, s.last !== null)); }
      K.say(s.top < 8 ? "Join the twins" : names[i][5] + "!", s.top < 8 ? "Swipe or use the arrows. Two alike become one." : next ? "At " + s.top * 2 + ": " + next[5].toLowerCase() : "");
      K.put("tools", row(now, best));
    },
    sync: function (s, w) { if (!w.end) w.sync(s, rank(mem.peak || 2)); },
    push: function (s, d, w) {
      var was = s.top, first = !(mem.best > 0) || s.record, o; if (!s.on || s.over || s.hold) return; if (w.end) w.end(); o = R.slide(s, d); if (!o) return w.lean(WAY[d], .035);
      if (s.score > (mem.best || 0)) { if (!first) s.record = true; mem.best = s.score; } mem.peak = Math.max(mem.peak || 2, s.top); if (s.hold) mem.made = (mem.made || 0) + 1;
      w.slide(s, o, WAY[d], rank(mem.peak)); K.moved(); if (o.made.some(function (c) { return s.cells[c].v >= 128; })) buzz(12); if (s.top > was && s.top >= 8) w.cheer(); if (s.hold || (s.over && s.record)) FX.confetti();
    },
    tap: function () {}, grab: function (s) { return !s.hold; },
    /* the slide starts under the finger, before it lifts. One swipe, one slide */
    move: function (s, a, e, w) { var x = e.clientX - a.x, y = e.clientY - a.y; if (a.gone || Math.max(Math.abs(x), Math.abs(y)) < 22) return; a.gone = true; this.push(s, Math.abs(x) > Math.abs(y) ? x < 0 ? 0 : 2 : y < 0 ? 1 : 3, w); }, drop: function () {},
    press: function (k, s) { if (k === "more" && R.more(s)) { if (s.over) K.moved(); else this.B.draw(); return true; } },
    key: function (s, k, d, w) { var way = { ArrowLeft: 0, ArrowUp: 1, ArrowRight: 2, ArrowDown: 3, a: 0, w: 1, d: 2, s: 3 }[k]; if (way === undefined) return false; this.push(s, way, w); return true; }
  };

  /* ---- power of 4 ---- */
  var four = {
    label: "Power of 4. Left and right choose a column, Enter drops the disc.",
    fresh: function (f) { return R.four(f || 0); }, old: function () { return false; }, reset: function () { this.col = 3; }, col: 3,
    hud: function (s) {
      var draw = s.over && !s.line, B = this.B;
      if (s.over && !B.busy) { K.say(draw ? "A draw" : NAMES[s.turn] + " wins!", draw ? "The board is full" : "4 in a row"); return K.put("tools", done(score())); }
      if (!s.on) { K.say("Power of 4", "Line up 4: across, down or diagonal."); return K.put("tools", first(s, s.last >= 0) + '<div class="mate"><i></i>' + score() + "<i></i></div>"); }
      K.say(NAMES[s.turn] + ", your turn", s.last < 0 ? "Tap a column to drop your disc." : ""); K.put("tools", row(score(s.turn)));
    },
    sync: function (s, w) { if (!this.B.busy) w.sync(s, this.col); },
    tap: function (s, c, w) {
      var B = this.B, me = B.turn, p = s.turn; if (B.busy) return; this.col = c; if (!R.drop(s, c)) return FX.shake(w.cv, 4); K.save(); buzz(10); B.busy = true;
      w.point({ cells: s.cells }, c); w.drop(s.last, p, function () { if (me !== B.turn) return; B.busy = false; if (!s.over) return K.render(); K.moved(); buzz([30, 40, 60]); if (s.line) { w.party(s); FX.confetti([K.COL[s.turn], "#f3cd8c", "#f3f2ee"]); } });
    },
    hover: function (s, c, w) { if (c < 0 || this.B.busy) return c >= 0; this.col = c; w.point(s, c); return s.cells[c] < 0; },
    key: function (s, k, d, w) { if (s.over) return false; if (d && d[0]) { if (!this.B.busy) { this.col = (this.col + d[0] + 7) % 7; w.point(s, this.col); } return true; } if (k === "Enter" || k === " " || k === "ArrowDown") { this.tap(s, this.col, w); return true; } return false; }
  };

  /* ---- naval battle ---- */
  function which(s, p, c) { return s.ships[p].findIndex(function (o) { return R.cells(o).indexOf(c) >= 0; }); }
  function pips(s, p) { var down = R.sunk(s, p); return '<i class="fleet" role="img" aria-label="' + NAMES[p] + ", " + (5 - down.length) + ' ships left">' + s.ships[p].map(function (o) { return '<u class="' + (down.indexOf(o) >= 0 ? "down" : "") + '" style="--n:' + o.n + ";--c:" + K.COL[p] + '"></u>'; }).join("") + "</i>"; }
  /* the shots at the sea of p, small */
  function small(s, p) { var hit = {}; s.ships[p].forEach(function (o) { R.cells(o).forEach(function (c) { hit[c] = 1; }); }); return '<svg class="chart" viewBox="0 0 10 10" role="img" aria-label="Shots at ' + NAMES[p] + ": " + s.shots[p].length + '"><rect width="10" height="10" rx="1.2"/>' + s.shots[p].map(function (c) { return '<circle cx="' + (c % 10 + .5) + '" cy="' + (Math.floor(c / 10) + .5) + '" r="' + (hit[c] ? .42 : .2) + '" class="' + (hit[c] ? "h" : "") + '"/>'; }).join("") + "</svg>"; }
  var naval = {
    label: "The sea. Arrows choose a square, Enter fires. While you hide the ships: Space picks the next ship, arrows move it, Enter turns it.",
    fresh: function (f) { return R.naval(f || 0); }, old: function () { return false; }, pick: 0,
    hud: function (s) {
      var place = s.phase === "place", B = this.B, l = s.last;
      if (K.cover(s.on && place && s.cover, s.placing, NAMES[s.placing] + " hides 5 ships", NAMES[1 - s.placing] + ", look away.")) return;
      if (!s.on) { K.say("Naval battle", "Sink the 5 ships of the other."); return K.put("tools", first(s, !place || s.placing !== s.first) + '<div class="mate"><i></i>' + score() + "<i></i></div>"); }
      if (place) { K.say(NAMES[s.placing] + ", hide your ships", "Drag a ship to move it. Tap it to turn it."); return K.put("tools", '<div class="keys">' + K.button("ready", "Ready", "go") + K.button("mix", "Shuffle", "mute") + K.button("menu", "Menu", "mute") + "</div>"); }
      var who = B.busy && l ? l.who : s.turn, news = l ? (l.sunk ? "sank the " + KIND[which(s, 1 - l.who, l.c)] : l.hit ? "hit a ship" : "hit the water") : "";
      if (s.over) { K.say(NAMES[s.turn] + " wins!", "5 ships sunk in " + s.shots[1 - s.turn].length + " shots"); return K.put("tools", done(score())); }
      if (B.busy) K.say(B.air ? NAMES[who] + ", fire!" : "Splash!", B.air ? "" : NAMES[who] + " " + news); else if (l && l.who === who) K.say(l.sunk ? "Sunk! Fire again" : "Hit! Fire again", NAMES[who] + " " + news); else K.say(NAMES[who] + ", fire!", l ? NAMES[l.who] + " " + news : "Tap a square of the sea.");
      K.put("tools", '<div class="mate war hud">' + K.button("menu", "Menu", "quit") + "<span>" + pips(s, 0) + pips(s, 1) + "</span>" + (s.shots[who].length ? small(s, who) : "<i></i>") + "</div>");
    },
    sync: function (s, w) { var place = s.phase === "place", who = this.B.busy && s.last ? s.last.who : s.turn; w.sync(s, place ? s.placing : 1 - who, place && s.on && !s.cover ? "edit" : "fire"); if (place || !s.on || s.over) w.point(-1); },
    extra: function () { return 0; }, reset: function () { this.pick = 0; },
    tap: function (s, c, w) {
      if (s.phase === "place") return; var B = this.B, me = B.turn; if (B.busy || s.shots[1 - s.turn].indexOf(c) >= 0) return; B.busy = B.air = true; w.point(c); this.hud(s);
      w.shoot(c, function () {
        if (me !== B.turn) return; B.air = false; w.point(-1); R.fire(s, c); var l = s.last; B.busy = !l.hit; K.moved(); w.hit(s, l); if (l.hit) { buzz(l.sunk ? [30, 40, 60] : 25); FX.shake(w.cv, l.sunk ? 9 : 5); }
        if (s.over) FX.confetti(); if (!l.hit) setTimeout(function () { if (me !== B.turn) return; B.busy = false; K.render(); }, 1000);
      });
    },
    hover: function (s, c, w) { if (s.phase === "place") return c >= 0 && which(s, s.placing, c) >= 0; if (this.B.busy) return false; var ok = c >= 0 && s.shots[1 - s.turn].indexOf(c) < 0; w.point(ok ? c : -1); return ok; },
    /* a ship follows the finger, and its shadow shows the squares it will take */
    grab: function (s, a, w) { if (s.phase !== "place" || s.cover) return false; a.n = a.c < 0 ? -1 : which(s, s.placing, a.c); if (a.n < 0) return false; this.pick = a.n; a.o = a.to = s.ships[s.placing][a.n]; a.g = w.ground(a.x, a.y); return true; },
    move: function (s, a, e, w) { if (a.far < 7) return; var g = w.ground(e.clientX, e.clientY), dx = g[0] - a.g[0], dz = g[1] - a.g[1], o = a.o; a.to = { x: Math.max(0, Math.min(10 - (o.v ? 1 : o.n), o.x + Math.round(dx / 2))), y: Math.max(0, Math.min(10 - (o.v ? o.n : 1), o.y + Math.round(dz / 2))), n: o.n, v: o.v }; a.held = true; w.hold(a.n, dx, dz, a.to, R.fits(s.ships[s.placing], a.n, a.to)); },
    drop: function (s, a, off, w) { var mine = s.ships[s.placing]; if (!a.held) return off ? null : this.turn(s, a.n, w); if (!off && R.fits(mine, a.n, a.to)) mine[a.n] = a.to; K.save(); w.sync(s, s.placing, "edit"); w.glide(a.n); buzz(8); },
    turn: function (s, n, w) { var mine = s.ships[s.placing], t = R.turned(mine, n); if (t === mine[n]) return w.no(n); this.set(s, n, t, w); },
    /* ship n goes to t and glides there */
    set: function (s, n, t, w) { var m = w.land.seas[s.placing].ships[n]; s.ships[s.placing][n] = t; if (m) m.userData.held = true; w.sync(s, s.placing, "edit"); w.glide(n); K.save(); buzz(8); },
    press: function (k, s) {
      var B = this.B, w = B.world, self = this; if (k === "open") { s.cover = false; B.draw(); el.board.focus({ preventScroll: true }); return true; }
      if (k === "mix") { R.fleet().forEach(function (o, i) { self.set(s, i, o, w); }); return true; }
      if (k === "ready") { if (s.placing === s.first) { s.placing = 1 - s.first; s.cover = true; } else s.phase = "battle"; B.draw(); return true; }
      if (k === "menu" && s.phase === "place") s.cover = true;
    },
    key: function (s, k, d, w) {
      if (s.over || s.cover && s.phase === "place") return false;
      if (s.phase === "place") { var mine = s.ships[s.placing], n = this.pick, o = mine[n]; if (d) { var t = { x: o.x + d[0], y: o.y + d[1], n: o.n, v: o.v }; if (R.fits(mine, n, t)) this.set(s, n, t, w); else w.no(n); return true; } if (k === " ") { this.pick = (n + 1) % 5; w.no(this.pick); return true; } if (k === "Enter") { this.turn(s, n, w); return true; } return false; }
      if (d) { if (!this.B.busy) { this.B.spot = step(this.B.spot, d, 10, 10, 44); w.point(this.B.spot); } return true; } if ((k === "Enter" || k === " ") && this.B.spot >= 0) { this.tap(s, this.B.spot, w); return true; } return false;
    }
  };

  return { sudoku: board("sudoku", "garden", sudoku), minesweeper: board("minesweeper", "meadow", mines), "2048": board("2048", "roof", twos), "power-of-4": board("power-of-4", "fair", four), "naval-battle": board("naval-battle", "fleet", naval) };
};
