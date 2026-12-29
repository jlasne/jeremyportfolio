/* /games: the list, and three games for two players who share one screen. The rules are in rules.js.
   Each game is a plain object kept in this browser, so a reload goes on where it stopped */
(function () {
  var R = window.Rules, root = document.documentElement, q = function (s) { return document.querySelector(s); };
  var NAMES = ["Orange", "Green"], COL = ["#e98f58", "#a9c4b1"], RIM = ["#1f2c4a", "#e98f58"], I = "#131312", G = "#f3cd8c", P = "#f3f2ee";
  var TITLE = { sudoku: "Sudoku", "power-of-4": "Power of 4", "naval-battle": "Naval battle" }, BLANKS = { Easy: 30, Medium: 40, Hard: 50 };
  var list = q(".list"), game = q(".game"), el = { players: q(".players"), say: q(".say"), board: q(".board"), tools: q(".tools"), cover: q(".cover") };
  var id = null, sel = -1, col = 3, busy = 0, sure = 0, drag = null;

  /* ---- what is kept ---- */
  var mem = {}; try { mem = JSON.parse(localStorage.getItem("games")) || {}; } catch (e) {}
  mem.on = mem.on || {}; mem.wins = mem.wins || {}; mem.first = mem.first || {}; if (!BLANKS[mem.level]) mem.level = "Easy";
  function save() { try { localStorage.setItem("games", JSON.stringify(mem)); } catch (e) {} }
  function wins() { return mem.wins[id] || (mem.wins[id] = [0, 0]); }

  /* ---- the two players, both in glasses. The frame of Orange is navy, so it shows on an orange body ---- */
  function eyes(p, mood) {
    var x = 40.5, r = 8.1, s = '<path d="M-66.5-11L-75.5-14M66.5-11L75.5-14M-14.5-8Q0-14 14.5-8" fill="none" stroke="' + RIM[p] + '" stroke-width="6.75" stroke-linecap="round"/><g fill="' + G + '" stroke="' + RIM[p] + '" stroke-width="5.4"><circle cx="-40.5" r="27"/><circle cx="40.5" r="27"/></g>';
    if (mood === "won") return s + '<path d="M' + (-x - 11) + ' 4q11-15 22 0M' + (x - 11) + ' 4q11-15 22 0" fill="none" stroke="' + I + '" stroke-width="7" stroke-linecap="round"/>';
    if (mood === "lost") return s + '<path d="M' + (-x - 10) + ' 1h20M' + (x - 10) + ' 1h20" fill="none" stroke="' + I + '" stroke-width="7" stroke-linecap="round"/>';
    return s + '<g class="eye" fill="' + I + '"><circle cx="' + -x + '" r="' + r + '"/><circle cx="' + x + '" r="' + r + '"/></g>';
  }
  function guy(p, mood) { return '<svg class="guy ' + (mood || "") + '" viewBox="-82 -76 164 182" aria-hidden="true"><path d="M-34 55V92M34 55V92" stroke="' + COL[p] + '" stroke-width="22" stroke-linecap="round"/><rect x="-68" y="-68" width="136" height="136" rx="38" fill="' + COL[p] + '"/><g transform="translate(0 -8)">' + eyes(p, mood) + "</g></svg>"; }
  function disc(p, cls, style) { return '<svg class="disc ' + cls + '" style="' + style + '" viewBox="-100 -100 200 200" aria-hidden="true"><circle r="86" fill="' + COL[p] + '"/><g transform="translate(0 -6)">' + eyes(p, cls.indexOf("line") >= 0 ? "won" : "") + "</g></svg>"; }

  /* ---- drawing: a part changes only when its words do, and the focus stays where it was ---- */
  function put(part, html) {
    var n = el[part]; if (n.was === html) return; n.was = html;
    var f = document.activeElement, k = f && n.contains(f) ? f.getAttribute("data-k") : null; n.innerHTML = html;
    if (k) { f = n.querySelector('[data-k="' + k + '"]'); if (f) f.focus({ preventScroll: true }); }
  }
  function button(k, text, cls) { return '<button type="button" class="' + (cls || "") + '" data-k="' + k + '">' + text + "</button>"; }
  function count(n, w) { return n + " " + w + (n === 1 ? "" : "s"); }
  function say(big, small) { put("say", "<p>" + big + "</p><p>" + (small || "&nbsp;") + "</p>"); }
  function winner(s) {
    if (!s.over) return -1;
    if (id === "sudoku") return s.pts[0] === s.pts[1] ? -1 : s.pts[0] > s.pts[1] ? 0 : 1;
    return id === "power-of-4" && !s.line ? -1 : s.turn;
  }
  function players(s, now, line) {
    var w = winner(s);
    put("players", [0, 1].map(function (p) { return '<div class="player' + (!s.over && now === p ? " now" : "") + '">' + guy(p, w < 0 ? "" : w === p ? "won" : "lost") + "<div><b>" + NAMES[p] + "</b><span>" + line(p) + "</span></div></div>"; }).join(""));
  }
  function again(s, started, more) { put("tools", (more || "") + '<div class="keys">' + (s.over ? button("new", "Play again", "go") : button("new", sure ? "Tap again to restart" : "New game", started ? "" : "mute")) + "</div>"); }
  function verdict(s, small) { var w = winner(s); say(w < 0 ? "A draw" : NAMES[w] + " wins!", small); }

  var draw = {
    sudoku: function (s) {
      var l = s.last, left = s.grid.filter(function (v) { return !v; }).length, v = sel >= 0 ? s.grid[sel] : 0, near = {};
      if (sel >= 0) R.OF[sel].forEach(function (u) { u.forEach(function (c) { near[c] = 1; }); });
      players(s, s.turn, function (p) { return count(s.pts[p], "point") + "<br>" + count(wins()[p], "win"); });
      var small = !l ? "1 point per digit. 3 more to close a row, a column or a box." : NAMES[l.who] + (l.ok ? " placed " + l.v + ": +" + count(l.won, "point") : " tried " + l.v + ": wrong, 0 points");
      if (s.over) verdict(s, s.pts[0] + " to " + s.pts[1]); else say(NAMES[s.turn] + ", your turn", small);
      put("board", '<div class="sudoku" role="group" aria-label="Sudoku grid">' + s.grid.map(function (d, c) {
        var cls = ["c"]; if (s.own[c] >= 0) cls.push("p" + s.own[c]); if (c === sel) cls.push("sel"); else if (near[c]) cls.push("near"); if (v && d === v) cls.push("same");
        if (l && l.c === c) cls.push(l.ok ? "in" : "no");
        return '<button type="button" tabindex="' + (c === (sel < 0 ? 0 : sel) ? 0 : -1) + '" class="' + cls.join(" ") + '" data-k="c' + c + '" aria-label="Row ' + (Math.floor(c / 9) + 1) + ", column " + (c % 9 + 1) + ", " + (d || "empty") + '">' + (d || "") + "</button>";
      }).join("") + "</div>");
      var pad = '<div class="pad">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (n) { var out = s.grid.filter(function (d) { return d === n; }).length === 9; return '<button type="button" data-k="n' + n + '"' + (out || sel < 0 || s.grid[sel] ? " disabled" : "") + ">" + n + "</button>"; }).join("") + "</div>";
      var fresh = !l, levels = '<div class="levels" role="group" aria-label="Level">' + Object.keys(BLANKS).map(function (n) { return '<button type="button" data-k="l' + n + '" aria-pressed="' + (n === mem.level) + '">' + n + "</button>"; }).join("") + "</div>";
      again(s, !fresh, fresh || s.over ? (s.over ? "" : pad) + levels : pad + '<p class="hint">' + count(left, "empty cell") + "</p>");
    },

    "power-of-4": function (s) {
      players(s, s.turn, function (p) { return count(wins()[p], "win"); });
      if (s.over) verdict(s, s.line ? "4 in a row" : "The board is full"); else say(NAMES[s.turn] + ", your turn", s.last < 0 ? "Line up 4: across, down or diagonal." : NAMES[1 - s.turn] + " played column " + (s.last % 7 + 1));
      var h = '<div class="four' + (s.line ? " done" : "") + '">' + (s.over ? "" : disc(s.turn, "next", "")) + '<div class="well">';
      s.cells.forEach(function (p, c) { if (p >= 0) h += disc(p, (c === s.last ? "fall " : "") + (s.line && s.line.indexOf(c) >= 0 ? "line" : ""), "--x:" + c % 7 + ";--y:" + Math.floor(c / 7)); });
      h += '<div class="front"></div></div><div class="cols">';
      for (var i = 0; i < 7; i++) h += '<button type="button" data-k="d' + i + '" aria-label="Column ' + (i + 1) + '"' + (s.over || s.cells[i] >= 0 ? " disabled" : "") + "></button>";
      put("board", h + "</div></div>"); el.board.firstChild.style.setProperty("--col", col); again(s, s.last >= 0);
    },

    "naval-battle": function (s) {
      var place = s.phase === "place", cover = place && s.cover;
      root.classList.toggle("covered", cover); el.cover.hidden = !cover;
      if (cover) {
        put("cover", guy(s.placing) + "<p>" + NAMES[s.placing] + " hides 5 ships</p><p>" + NAMES[1 - s.placing] + ", look away.</p>" + button("open", "I am " + NAMES[s.placing], "go"));
        put("board", ""); put("tools", ""); put("players", ""); put("say", ""); return;
      }
      if (place) {
        players(s, s.placing, function (p) { return p === s.placing ? "Hides the ships" : p === s.first ? "Ready" : "Looks away"; });
        say(NAMES[s.placing] + ", hide your ships", "Drag a ship to move it. Tap it to turn it.");
        put("board", sea(s, s.placing, "edit")); put("tools", '<div class="keys">' + button("ready", "Ready", "go") + button("mix", "Shuffle") + "</div>"); return;
      }
      /* after a shot, the sea that was hit stays a moment before the turn passes */
      var l = s.last, who = busy ? l.who : s.turn, target = s.over ? 1 - s.turn : 1 - who;
      players(s, who, function (p) { return '<i class="fleet" role="img" aria-label="' + (5 - R.sunk(s, p).length) + ' ships left">' + pips(s, p) + "</i>" + count(wins()[p], "win"); });
      var news = l ? (l.sunk ? "sank a ship of " + l.sunk : l.hit ? "hit a ship" : "hit the water") : "";
      if (s.over) verdict(s, "5 ships sunk in " + s.shots[target].length + " shots");
      else if (busy) say(l.sunk ? "Sunk!" : l.hit ? "Hit!" : "Splash", NAMES[l.who] + " " + news);
      else say(NAMES[who] + ", fire!", l ? NAMES[l.who] + " " + news : "Tap a square of the sea of " + NAMES[target] + ".");
      put("board", sea(s, target, s.over || busy ? "" : "fire"));
      again(s, !!l, '<div class="mine"><p>' + (s.over ? "The sea of " : "Shots at ") + NAMES[1 - target] + "</p>" + sea(s, 1 - target, "small") + "</div>");
    }
  };
  function pips(s, p) { var down = R.sunk(s, p); return s.ships[p].map(function (o) { return '<u class="' + (down.indexOf(o) >= 0 ? "down" : "") + '" style="--n:' + o.n + ";--c:" + COL[p] + '"></u>'; }).join(""); }
  function spot(o) { return "--x:" + o.x + ";--y:" + o.y + ";--w:" + (o.v ? 1 : o.n) + ";--h:" + (o.v ? o.n : 1); }
  /* a ship is one of them, stretched: glasses at the bow, portholes behind */
  function hull(o, p, down) {
    var w = o.n * 100, s = '<svg viewBox="0 0 ' + (o.v ? "100 " + w : w + " 100") + '" aria-hidden="true"><g' + (o.v ? ' transform="rotate(90) translate(0 -100)"' : "") + '><rect x="9" y="9" width="' + (w - 18) + '" height="82" rx="36" fill="' + COL[p] + '"/>';
    for (var i = 1; i < o.n; i++) s += '<circle cx="' + (i * 100 - 50) + '" cy="50" r="12" fill="' + I + '" opacity=".22"/>';
    s += '<g transform="translate(' + (w - 52) + ' 50)"><path d="M0-4V4" stroke="' + RIM[p] + '" stroke-width="6"/><g fill="' + G + '" stroke="' + RIM[p] + '" stroke-width="6"><circle cy="-20" r="16"/><circle cy="20" r="16"/></g>' + (down ? '<path d="M0-27v14M0 13v14" stroke="' + I + '" stroke-width="6" stroke-linecap="round"/>' : '<circle cx="2" cy="-20" r="6.5" fill="' + I + '"/><circle cx="2" cy="20" r="6.5" fill="' + I + '"/>') + "</g>";
    return s + "</g></svg>";
  }
  /* the sea of p. edit: its owner moves the ships. Else only what the shots have found, and the whole fleet once it is over */
  function sea(s, p, mode) {
    var h = '<div class="sea ' + mode + '">', down = R.sunk(s, p), i, hits = {}, bow = {};
    s.ships[p].forEach(function (o, n) {
      if (mode === "edit") h += '<button type="button" class="ship" data-k="s' + n + '" style="' + spot(o) + '" aria-label="Ship of ' + o.n + ", row " + (o.y + 1) + ", column " + (o.x + 1) + (o.v ? ", upright" : ", flat") + '. Arrows move it, Enter turns it">' + hull(o, p) + "</button>";
      else if (down.indexOf(o) >= 0 || s.over) h += '<div class="ship' + (down.indexOf(o) >= 0 ? " down" : "") + '" style="' + spot(o) + '">' + hull(o, p, down.indexOf(o) >= 0) + "</div>";
      R.cells(o).forEach(function (c, n) { hits[c] = 1; if (n === o.n - 1 && down.indexOf(o) >= 0) bow[c] = 1; });
    });
    if (mode !== "edit") {
      var l = s.last, now = l && 1 - l.who === p ? l.c : -1;
      s.shots[p].forEach(function (c) { h += '<i class="' + (hits[c] ? "hit" : "miss") + (bow[c] ? " bow" : "") + (c === now ? " last" : "") + '" style="--x:' + c % 10 + ";--y:" + Math.floor(c / 10) + '"></i>'; });
    }
    if (mode === "fire") for (i = 0; i < 100; i++) h += '<button type="button" class="aim" data-k="f' + i + '"' + (s.shots[p].indexOf(i) >= 0 ? " disabled" : "") + ' aria-label="Row ' + (Math.floor(i / 10) + 1) + ", column " + (i % 10 + 1) + '"></button>';
    return h + "</div>";
  }

  /* ---- a game starts, goes on, ends ---- */
  function fresh() {
    var f = mem.first[id] || 0; sel = -1; col = 3; busy = sure = 0;
    mem.on[id] = id === "sudoku" ? R.sudoku(BLANKS[mem.level], f) : id === "power-of-4" ? R.four(f) : R.naval(f); save();
  }
  function render() { if (id) draw[id](mem.on[id]); }
  /* after each move. The other player opens the next game */
  function moved() { var s = mem.on[id], w = winner(s); if (s.over) { if (w >= 0) wins()[w]++; mem.first[id] = 1 - (mem.first[id] || 0); } save(); render(); }

  function press(k) {
    var s = mem.on[id], n = +k.slice(1);
    if (k === "new") {
      var open = !s.over && (s.last !== null && s.last !== -1);
      if (open && !sure) { sure = setTimeout(function () { sure = 0; render(); }, 2500); return render(); }
      clearTimeout(sure); clearTimeout(busy); fresh(); render(); if (el.board.scrollIntoView && scrollY) scrollTo(0, 0); return;
    }
    if (id === "sudoku") {
      if (k[0] === "l") { mem.level = k.slice(1); if (!s.over) fresh(); save(); return render(); }
      if (k[0] === "c") { sel = n; return render(); }
      if (k[0] === "n" && sel >= 0 && R.digit(s, sel, n)) { sel = s.over ? -1 : sel; moved(); }
    } else if (id === "power-of-4") { if (k[0] === "d") { col = n; if (R.drop(s, n)) moved(); } }
    else if (k === "open") { s.cover = false; save(); render(); var b = el.board.querySelector("button"); if (b) b.focus({ preventScroll: true }); }
    else if (k === "mix") { s.ships[s.placing] = R.fleet(); save(); render(); }
    else if (k === "ready") {
      if (s.placing === s.first) { s.placing = 1 - s.first; s.cover = true; } else s.phase = "battle";
      save(); render(); scrollTo(0, 0);
    } else if (k[0] === "s") { s.ships[s.placing][n] = R.turned(s.ships[s.placing], n); save(); render(); }
    else if (k[0] === "f" && !busy && R.fire(s, n)) {
      if (!s.over) busy = setTimeout(function () { busy = 0; render(); }, s.last.hit ? 1500 : 1100);
      moved();
    }
  }
  game.addEventListener("click", function (e) {
    var b = e.target.closest("[data-k]"); if (!b || b.disabled) return;
    if (drag && drag.done) { drag = null; return; }
    press(b.getAttribute("data-k"));
  });

  /* ---- power of 4: the next disc follows the pointer ---- */
  function over(e) { var b = e.target.closest && e.target.closest(".cols button"); if (b) { col = +b.getAttribute("data-k").slice(1); el.board.firstChild.style.setProperty("--col", col); } }
  el.board.addEventListener("pointerover", over); el.board.addEventListener("focusin", over);

  /* ---- naval battle: a ship is dragged square by square ---- */
  el.board.addEventListener("pointerdown", function (e) {
    var b = e.target.closest(".edit .ship"); drag = null; if (!b || e.button) return;
    var s = mem.on[id], n = +b.getAttribute("data-k").slice(1), o = s.ships[s.placing][n];
    drag = { b: b, n: n, o: o, to: o, x: e.clientX, y: e.clientY, u: b.parentNode.clientWidth / 10, done: false }; b.setPointerCapture(e.pointerId);
  });
  el.board.addEventListener("pointermove", function (e) {
    if (!drag || drag.up) return;
    var o = drag.o, x = Math.max(0, Math.min(10 - (o.v ? 1 : o.n), o.x + Math.round((e.clientX - drag.x) / drag.u))), y = Math.max(0, Math.min(10 - (o.v ? o.n : 1), o.y + Math.round((e.clientY - drag.y) / drag.u)));
    if (x === drag.to.x && y === drag.to.y) return;
    var s = mem.on[id]; drag.done = true; drag.to = { x: x, y: y, n: o.n, v: o.v }; drag.b.style.cssText = spot(drag.to); drag.b.classList.toggle("bad", !R.fits(s.ships[s.placing], drag.n, drag.to));
  });
  function letGo(e) {
    if (!drag || drag.up) return; drag.up = true; if (!drag.done) return;
    var s = mem.on[id], mine = s.ships[s.placing]; if (e.type === "pointerup" && R.fits(mine, drag.n, drag.to)) mine[drag.n] = drag.to;
    /* the click that follows a drag is not a tap: it finds "done", and turns nothing */
    var d = drag; setTimeout(function () { if (drag === d) drag = null; el.board.was = null; render(); }, 0); save();
  }
  el.board.addEventListener("pointerup", letGo); el.board.addEventListener("pointercancel", letGo);

  /* ---- the keyboard ---- */
  addEventListener("keydown", function (e) {
    if (!id || e.metaKey || e.ctrlKey || e.altKey) return;
    var go = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], s = mem.on[id], f = document.activeElement, k = (f && f.getAttribute("data-k")) || "", n = +k.slice(1);
    if (id === "sudoku" && !s.over) {
      if (/^[1-9]$/.test(e.key)) return press("n" + e.key);
      if (go && (sel >= 0 || k[0] === "c")) { var c = sel < 0 ? 0 : sel; sel = (c % 9 + go[0] + 9) % 9 + 9 * ((Math.floor(c / 9) + go[1] + 9) % 9); e.preventDefault(); render(); f = q('[data-k="c' + sel + '"]'); f.focus({ preventScroll: true }); }
    } else if (id === "power-of-4" && k[0] === "d" && go && go[0]) { f = q('[data-k="d' + (n + go[0] + 7) % 7 + '"]'); if (f) f.focus(); }
    else if (id === "naval-battle" && go && el.board.contains(f)) {
      e.preventDefault();
      if (k[0] === "s") { var mine = s.ships[s.placing], o = mine[n], t = { x: o.x + go[0], y: o.y + go[1], n: o.n, v: o.v }; if (R.fits(mine, n, t)) { mine[n] = t; save(); render(); } }
      if (k[0] === "f") { do { n = (n % 10 + go[0] + 10) % 10 + 10 * ((Math.floor(n / 10) + go[1] + 10) % 10); f = q('[data-k="f' + n + '"]'); } while (f.disabled); f.focus({ preventScroll: true }); }
    }
  });

  /* ---- the address picks the game: /games/#sudoku ---- */
  function route() {
    var h = location.hash.slice(1); clearTimeout(busy); clearTimeout(sure); busy = sure = 0; sel = -1; drag = null;
    id = TITLE.hasOwnProperty(h) ? h : null; list.hidden = !!id; game.hidden = !id; q(".all").hidden = !id; el.cover.hidden = true; root.classList.remove("covered");
    document.title = (id ? TITLE[id] + " · " : "") + "Games · Jeremy Lasne"; scrollTo(0, 0); if (!id) return;
    q(".game h1").textContent = TITLE[id]; game.setAttribute("data-g", id);
    var s = mem.on[id]; if (!s) fresh(); else if (id === "naval-battle" && s.phase === "place") s.cover = true; /* a reload never shows the ships */
    render();
  }
  q(".theme").addEventListener("click", function () { var t = root.getAttribute("data-theme") === "dark" ? "light" : "dark"; root.setAttribute("data-theme", t); try { localStorage.setItem("theme", t); } catch (e) {} });
  q(".pair").innerHTML = guy(0) + guy(1);
  addEventListener("hashchange", route); route();
})();
