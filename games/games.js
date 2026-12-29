/* /games: the list, sudoku and minesweeper for one, and two games for two players who share one screen. The rules are in rules.js.
   Each game is a plain object kept in this browser, so a reload goes on where it stopped */
(function () {
  var R = window.Rules, FX = window.FX, root = document.documentElement, q = function (s) { return document.querySelector(s); };
  var NAMES = ["Orange", "Green"], COL = ["#e98f58", "#a9c4b1"], RIM = ["#1f2c4a", "#e98f58"], I = "#131312", G = "#f3cd8c", P = "#f3f2ee";
  var TITLE = { sudoku: "Sudoku", minesweeper: "Minesweeper", "power-of-4": "Power of 4", "naval-battle": "Naval battle" }, BLANKS = { Hard: 50, Expert: 53, Master: 56 }, SLEEPERS = { Hard: 16, Expert: 20, Master: 24 };
  var list = q(".list"), game = q(".game"), el = { players: q(".players"), say: q(".say"), board: q(".board"), tools: q(".tools"), cover: q(".cover") };
  var id = null, sel = -1, col = 3, busy = 0, air = 0, sure = 0, drag = null, flags = false, press1 = null;

  /* ---- what is kept ---- */
  var mem = {}; try { mem = JSON.parse(localStorage.getItem("games")) || {}; } catch (e) {}
  mem.on = mem.on || {}; mem.wins = mem.wins || {}; mem.first = mem.first || {}; if (!BLANKS[mem.level]) mem.level = "Hard"; if (!SLEEPERS[mem.depth]) mem.depth = "Hard";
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
  function disc(p, cls, style, i) { return '<svg data-i="' + i + '" class="disc ' + cls + '" style="' + style + '" viewBox="-100 -100 200 200" aria-hidden="true"><circle r="86" fill="' + COL[p] + '"/><circle r="75" fill="none" stroke="' + I + '" stroke-opacity=".13" stroke-width="6"/><g transform="translate(0 -6)">' + eyes(p, cls.indexOf("line") >= 0 ? "won" : "") + "</g></svg>"; }

  /* ---- drawing: each part is written whole, then only what differs is changed on the page.
     So nothing blinks, and a colour or a place glides from the old value to the new one. data-i or data-k names a piece ---- */
  function name(n) { return n.nodeType === 1 ? n.getAttribute("data-i") || n.getAttribute("data-k") : null; }
  function morph(a, b) {
    var to = [].slice.call(b.childNodes), named = {}, wanted = {}, cur;
    to.forEach(function (n) { var k = name(n); if (k) wanted[k] = 1; });
    [].slice.call(a.childNodes).forEach(function (n) { var k = name(n); if (!k) return; if (wanted[k]) named[k] = n; else a.removeChild(n); });
    cur = a.firstChild;
    to.forEach(function (n) {
      var k = name(n), m = k ? named[k] : cur && !name(cur) ? cur : null;
      if (!m || m.nodeName !== n.nodeName) { a.insertBefore(n, cur); return; }
      if (m === cur) cur = cur.nextSibling; else a.insertBefore(m, cur);
      if (n.nodeType !== 1) { if (m.nodeValue !== n.nodeValue) m.nodeValue = n.nodeValue; return; }
      [].slice.call(m.attributes).forEach(function (t) { if (!n.hasAttribute(t.name)) m.removeAttribute(t.name); });
      [].slice.call(n.attributes).forEach(function (t) { if (m.getAttribute(t.name) !== t.value) m.setAttribute(t.name, t.value); });
      morph(m, n);
    });
    while (cur) { var next = cur.nextSibling; a.removeChild(cur); cur = next; }
  }
  function put(part, html) {
    var n = el[part]; if (n.was === html) return; n.was = html;
    var f = document.activeElement, k = f && n.contains(f) ? f.getAttribute("data-k") : null, t = document.createElement("div"); t.innerHTML = html; morph(n, t);
    if (k && !n.contains(document.activeElement)) { f = n.querySelector('[data-k="' + k + '"]'); if (f) f.focus({ preventScroll: true }); }
  }
  function button(k, text, cls) { return '<button type="button" class="' + (cls || "") + '" data-k="' + k + '">' + text + "</button>"; }
  var FLAG = '<svg class="flag" viewBox="0 0 100 100" aria-hidden="true"><path d="M34 88V16" stroke="#f3f2ee" stroke-width="10" stroke-linecap="round"/><path d="M39 16L84 35L39 54Z" fill="#f3cd8c" stroke="#f3cd8c" stroke-width="6" stroke-linejoin="round"/></svg>';
  function count(n, w) { return n + " " + w + (n === 1 ? "" : "s"); }
  function say(big, small) { put("say", '<p data-i="' + big + '">' + big + "</p><p>" + (small || "&nbsp;") + "</p>"); }
  function winner(s) {
    if (!s.over) return -1;
    return id === "power-of-4" && !s.line ? -1 : s.turn;
  }
  function players(s, now, line) {
    var w = winner(s);
    el.players.setAttribute("data-now", s.over ? "" : now);
    put("players", [0, 1].map(function (p) { return '<div class="player' + (!s.over && now === p ? " now" : "") + '">' + guy(p, w < 0 ? "" : w === p ? "won" : "lost") + "<div><b>" + NAMES[p] + "</b><span>" + line(p) + "</span></div></div>"; }).join(""));
  }
  function again(s, started, more) { put("tools", (more || "") + '<div class="keys">' + (s.over ? button("new", "Play again", "go") : started ? button("new", sure ? "Tap again to restart" : "New game") : "") + "</div>"); }
  function verdict(s, small) { var w = winner(s); say(w < 0 ? "A draw" : NAMES[w] + " wins!", small); }

  function choose(all, on) { return '<div class="levels" role="group" aria-label="Level">' + Object.keys(all).map(function (n) { return '<button type="button" data-k="l' + n + '" aria-pressed="' + (n === on) + '">' + n + "</button>"; }).join("") + "</div>"; }

  var draw = {
    sudoku: function (s) {
      var l = s.last, left = s.grid.filter(function (v) { return !v; }).length, v = sel >= 0 ? s.grid[sel] : 0, near = {}, solved = mem.solved || 0;
      if (sel >= 0) R.OF[sel].forEach(function (u) { u.forEach(function (c) { near[c] = 1; }); });
      el.players.setAttribute("data-now", s.over ? "" : "solo");
      put("players", '<div class="player solo' + (s.over ? "" : " now") + '">' + guy(0, s.over ? "won" : "") + "<div><b>" + count(left, "empty square") + "</b><span>" + count(s.miss, "mistake") + ", " + count(solved, "grid") + " solved</span></div></div>");
      if (s.over) say("Solved!", count(s.miss, "mistake")); else say(!l ? "Fill the grid" : l.ok ? l.v + " is right" : l.v + " is wrong here", s.level + ". Each row, column and block holds 1 to 9.");
      put("board", '<div class="sudoku" role="group" aria-label="Sudoku grid">' + s.grid.map(function (d, c) {
        var cls = ["c"]; if (s.mine[c]) cls.push("p0"); if (c === sel) cls.push("sel"); else if (near[c]) cls.push("near"); if (v && d === v) cls.push("same");
        return '<button type="button" tabindex="' + (c === (sel < 0 ? 0 : sel) ? 0 : -1) + '" class="' + cls.join(" ") + '" data-k="c' + c + '" aria-label="Row ' + (Math.floor(c / 9) + 1) + ", column " + (c % 9 + 1) + ", " + (d || "empty") + '">' + (d || "") + "</button>";
      }).join("") + "</div>");
      /* the 9 digits, always: which one fits is for the player to find */
      var pad = '<div class="pad" role="group" aria-label="Digits">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (n) { return '<button type="button" data-k="n' + n + '"' + (sel < 0 || s.grid[sel] ? " disabled" : "") + ">" + n + "</button>"; }).join("") + "</div>";
      var levels = choose(BLANKS, mem.level);
      again(s, !!l, (s.over ? "" : pad) + (!l || s.over ? levels : ""));
    },

    minesweeper: function (s) {
      var l = s.last, marked = s.flag.filter(Boolean).length, lost = s.over && !s.won;
      el.players.setAttribute("data-now", s.over ? "" : "solo");
      put("players", '<div class="player solo' + (s.over ? "" : " now") + '">' + guy(0, s.won ? "won" : lost ? "lost" : "") + "<div><b>" + count(s.n, "sleeper") + ", " + count(marked, "flag") + "</b><span>" + count(mem.nights || 0, "grid") + " cleared</span></div></div>");
      if (s.over) say(s.won ? "All still asleep!" : "You woke one up!", s.won ? "You found all " + s.n + " sleepers." : s.level + ". " + s.n + " sleepers were hidden here.");
      else say("Let them sleep", s.level + ". A number counts the sleepers around it.");
      put("board", '<div class="mines' + (s.over ? " over" : "") + '" role="group" aria-label="Minesweeper grid">' + s.open.map(function (o, c) {
        var here = s.mine && s.mine[c], n = o && !here ? R.near(s.mine, c) : 0, cls = "m" + (o ? " open n" + n : ""), in_ = n || "", what = o ? n || "clear" : s.flag[c] ? "flag" : "closed";
        if (s.over && here) { cls += s.won ? " safe" : c === l ? " woke" : " seen"; in_ = guy(c % 2, c === l && lost ? "" : "lost"); what = "sleeper"; }
        else if (s.flag[c]) { in_ = FLAG; if (s.over) cls += " wrong"; }
        return '<button type="button" tabindex="' + (c === (sel < 0 ? 0 : sel) ? 0 : -1) + '" class="' + cls + '" data-k="c' + c + '" aria-label="Row ' + (Math.floor(c / 10) + 1) + ", column " + (c % 10 + 1) + ", " + what + '">' + in_ + "</button>";
      }).join("") + "</div>");
      var mode = '<div class="pad mode" role="group" aria-label="A tap will">' + [["o", "Open"], ["p", FLAG + "Flag"]].map(function (m) { return '<button type="button" data-k="' + m[0] + '" aria-pressed="' + (flags === (m[0] === "p")) + '">' + m[1] + "</button>"; }).join("") + "</div>";
      again(s, l !== null, (s.over ? "" : mode) + (l === null || s.over ? choose(SLEEPERS, mem.depth) : ""));
    },

    "power-of-4": function (s) {
      players(s, s.turn, function (p) { return count(wins()[p], "win"); });
      if (s.over) verdict(s, s.line ? "4 in a row" : "The board is full"); else say(NAMES[s.turn] + ", your turn", s.last < 0 ? "Line up 4: across, down or diagonal." : NAMES[1 - s.turn] + " played column " + (s.last % 7 + 1));
      var h = '<div class="four' + (s.line ? " done" : "") + '">' + (s.over ? "" : disc(s.turn, "next", "", "n" + s.turn)) + '<div class="well">';
      s.cells.forEach(function (p, c) { if (p >= 0) h += disc(p, (c === s.last ? "fall " : "") + (s.line && s.line.indexOf(c) >= 0 ? "line" : ""), "--x:" + c % 7 + ";--y:" + Math.floor(c / 7), "c" + c); });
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
      /* after a miss, the sea stays a moment before the turn passes */
      var l = s.last, who = busy ? l.who : s.turn, target = s.over ? 1 - s.turn : 1 - who;
      players(s, who, function (p) { return '<i class="fleet" role="img" aria-label="' + (5 - R.sunk(s, p).length) + ' ships left">' + pips(s, p) + "</i>" + count(wins()[p], "win"); });
      var news = l ? (l.sunk ? "sank a ship of " + l.sunk : l.hit ? "hit a ship" : "hit the water") : "";
      if (s.over) verdict(s, "5 ships sunk in " + s.shots[target].length + " shots");
      else if (busy) say("Splash!", NAMES[l.who] + " " + news);
      else if (l && l.who === who) say(l.sunk ? "Sunk! Fire again" : "Hit! Fire again", NAMES[who] + " " + news);
      else say(NAMES[who] + ", fire!", l ? NAMES[l.who] + " " + news : "Tap a square of the sea of " + NAMES[target] + ".");
      put("board", sea(s, target, s.over ? "" : busy ? "fire wait" : "fire"));
      again(s, !!l, '<div class="mine"><p>' + (s.over ? "The sea of " : "Shots at ") + NAMES[1 - target] + "</p>" + sea(s, 1 - target, "small") + "</div>");
    }
  };
  function pips(s, p) { var down = R.sunk(s, p); return s.ships[p].map(function (o) { return '<u class="' + (down.indexOf(o) >= 0 ? "down" : "") + '" style="--n:' + o.n + ";--c:" + COL[p] + '"></u>'; }).join(""); }
  function spot(o) { return "--x:" + o.x + ";--y:" + o.y + ";--w:" + (o.v ? 1 : o.n) + ";--h:" + (o.v ? o.n : 1); }
  /* a ship is one of them, stretched: glasses at the bow, portholes behind */
  function hull(o, p, down) {
    var w = o.n * 100, s = '<svg viewBox="0 0 ' + (o.v ? "100 " + w : w + " 100") + '" aria-hidden="true"><g' + (o.v ? ' transform="rotate(90) translate(0 -100)"' : "") + '><rect x="9" y="9" width="' + (w - 18) + '" height="82" rx="36" fill="' + COL[p] + '"/><rect x="24" y="24" width="' + (w - 48) + '" height="52" rx="24" fill="#fff" opacity=".2"/>';
    for (var i = 1; i < o.n; i++) s += '<circle cx="' + (i * 100 - 50) + '" cy="50" r="12" fill="' + G + '" stroke="' + RIM[p] + '" stroke-width="6"/>';
    s += '<g transform="translate(' + (w - 52) + ' 50)"><path d="M0-4V4" stroke="' + RIM[p] + '" stroke-width="6"/><g fill="' + G + '" stroke="' + RIM[p] + '" stroke-width="6"><circle cy="-20" r="16"/><circle cy="20" r="16"/></g>' + (down ? '<path d="M0-27v14M0 13v14" stroke="' + I + '" stroke-width="6" stroke-linecap="round"/>' : '<circle cx="2" cy="-20" r="6.5" fill="' + I + '"/><circle cx="2" cy="20" r="6.5" fill="' + I + '"/>') + "</g>";
    return s + "</g></svg>";
  }
  /* the sea of p. edit: its owner moves the ships. Else only what the shots have found, and the whole fleet once it is over */
  function sea(s, p, mode) {
    var h = '<div data-i="sea' + p + '" class="sea ' + mode + '"><b class="swell"></b>', down = R.sunk(s, p), i, hits = {}, bow = {};
    s.ships[p].forEach(function (o, n) {
      if (mode === "edit") h += '<button type="button" class="ship" data-k="s' + n + '" style="' + spot(o) + '" aria-label="Ship of ' + o.n + ", row " + (o.y + 1) + ", column " + (o.x + 1) + (o.v ? ", upright" : ", flat") + '. Arrows move it, Enter turns it">' + hull(o, p) + "</button>";
      else if (down.indexOf(o) >= 0 || s.over) h += '<div data-i="s' + n + '" class="ship' + (down.indexOf(o) >= 0 ? " down" : "") + '" style="' + spot(o) + '">' + hull(o, p, down.indexOf(o) >= 0) + "</div>";
      R.cells(o).forEach(function (c, n) { hits[c] = 1; if (n === o.n - 1 && down.indexOf(o) >= 0) bow[c] = 1; });
    });
    if (mode !== "edit") {
      var l = s.last, now = l && 1 - l.who === p ? l.c : -1;
      s.shots[p].forEach(function (c) { h += '<i data-i="m' + c + '" class="' + (hits[c] ? "hit" : "miss") + (bow[c] ? " bow" : "") + (c === now ? " last" : "") + '" style="--x:' + c % 10 + ";--y:" + Math.floor(c / 10) + '"></i>'; });
    }
    if (mode.indexOf("fire") === 0) for (i = 0; i < 100; i++) h += '<button type="button" class="aim" data-k="f' + i + '"' + (s.shots[p].indexOf(i) >= 0 ? ' aria-disabled="true"' : "") + ' aria-label="Row ' + (Math.floor(i / 10) + 1) + ", column " + (i % 10 + 1) + '"></button>';
    return h + "</div>";
  }

  /* ---- a game starts, goes on, ends ---- */
  function fresh() {
    var f = mem.first[id] || 0; sel = -1; col = 3; clearTimeout(busy); clearTimeout(air); clearTimeout(sure); busy = air = sure = 0;
    mem.on[id] = id === "sudoku" ? R.sudoku(BLANKS[mem.level], true) : id === "minesweeper" ? R.mines(SLEEPERS[mem.depth]) : id === "power-of-4" ? R.four(f) : R.naval(f);
    if (id === "sudoku") mem.on[id].level = mem.level; if (id === "minesweeper") { mem.on[id].level = mem.depth; flags = false; } save();
  }
  function render() { if (id) draw[id](mem.on[id]); }
  /* after each move. In a game for two, the other player opens the next one */
  function moved() { var s = mem.on[id], solo = id === "sudoku" || id === "minesweeper", w = solo ? -1 : winner(s);
    if (s.over && solo) { if (id === "sudoku") mem.solved = (mem.solved || 0) + 1; else if (s.won) mem.nights = (mem.nights || 0) + 1; } else if (s.over) { if (w >= 0) wins()[w]++; mem.first[id] = 1 - (mem.first[id] || 0); } save(); render(); }

  /* ---- the effects of a move ---- */
  function mid(n) { var r = n.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width]; }
  function box(k) { return el.board.querySelector('[data-k="' + k + '"]'); }
  /* the squares light up one after the other, from c outwards */
  function wave(cells, c, frames, more) { var w = id === "sudoku" ? 9 : 10; cells.forEach(function (d) { FX.move(box("c" + d), frames || [{ transform: "none" }, { transform: "scale(1.16)", background: "#f3cd8c" }, { transform: "none" }], 420, Object.assign({ delay: 38 * Math.hypot(d % w - c % w, Math.floor(d / w) - Math.floor(c / w)), easing: "ease-out", fill: "backwards" }, more)); }); }
  function deal() { var n = []; for (var i = 0; i < (id === "sudoku" ? 81 : 100); i++) n.push(i); wave(n, 0, [{ transform: "scale(0)" }, { transform: "scale(1.08)" }, { transform: "none" }]); }
  function mark(s, c) {
    if (!R.mark(s, c)) return; save(); render(); var n = box("c" + c); if (navigator.vibrate) try { navigator.vibrate(12); } catch (e) {}
    if (s.flag[c]) FX.move(n.firstChild, [{ transform: "translateY(-70%) scale(1.5)", opacity: 0 }, { transform: "translateY(8%) scale(.95)", opacity: 1, offset: .6 }, { transform: "none" }], 320);
  }
  function dig(s, c) {
    var out = R.dig(s, c); if (!out.length) { if (!s.over) FX.shake(box("c" + c), 3); return; } moved();
    /* the lids lift one ring after the other, from the square that was tapped */
    wave(out, c, [{ background: "#46567c", color: "transparent", transform: "none" }, { background: "#8794b5", color: "transparent", transform: "scale(.72)", offset: .45 }, {}], { duration: 300 });
    var p = mid(box("c" + s.last)), u = p[2], kin = s.mine.map(function (m, d) { return m ? d : -1; }).filter(function (d) { return d >= 0; });
    if (s.won) { wave(kin, c, [{ transform: "scale(0)" }, { transform: "scale(1.15)" }, { transform: "none" }], { delay: 120 }); FX.confetti(); }
    else if (s.over) {
      if (navigator.vibrate) try { navigator.vibrate([30, 40, 60]); } catch (e) {}
      FX.shake(el.board.firstChild, 9); FX.ring(p[0], p[1], u * 1.6, "#e98f58"); FX.burst(p[0], p[1], { n: 24, v: 330, c: ["#e98f58", "#f3cd8c", "#f3f2ee"], s: u * .13 });
      wave(kin.filter(function (d) { return d !== s.last; }), s.last, [{ transform: "scale(.3)", opacity: 0 }, { transform: "scale(1.12)", opacity: 1 }, { transform: "none" }]);
    }
  }
  /* change moves the ships: each one glides, or turns, from where it was seen to its new place */
  function glide(change) {
    var was = {}; el.board.querySelectorAll(".ship").forEach(function (n) { was[n.getAttribute("data-k")] = [mid(n), n.offsetHeight > n.offsetWidth]; });
    if (drag) { drag.b.style.transform = ""; drag.b.classList.remove("held", "bad"); if (drag.ghost) drag.ghost.remove(); }
    change(); save(); render();
    el.board.querySelectorAll(".ship").forEach(function (n) {
      var o = was[n.getAttribute("data-k")], m = mid(n), v = n.offsetHeight > n.offsetWidth; if (!o) return; var x = o[0][0] - m[0], y = o[0][1] - m[1], a = o[1] === v ? 0 : v ? -90 : 90;
      if (Math.abs(x) + Math.abs(y) > 1 || a) FX.move(n, [{ transform: "translate(" + x + "px, " + y + "px) rotate(" + a + "deg)", zIndex: 2 }, { transform: "none", zIndex: 2 }], 380);
    });
  }
  function impact(s, n) {
    var p = mid(box("f" + n)), u = p[2]; if (!R.fire(s, n)) return; var l = s.last;
    if (!l.hit) busy = setTimeout(function () { busy = 0; render(); }, 1000);
    moved();
    if (!l.hit) { FX.ring(p[0], p[1], u * .9, "#8794b5"); FX.ring(p[0], p[1], u * 1.5, "#5d6f9a", .12); FX.burst(p[0], p[1], { n: 14, v: 230, up: true, c: ["#8794b5", "#a9c4b1", "#f3f2ee"], s: u * .1 }); return; }
    if (navigator.vibrate) try { navigator.vibrate(l.sunk ? [30, 40, 60] : 25); } catch (e) {}
    FX.shake(el.board.firstChild, l.sunk ? 11 : 6); FX.ring(p[0], p[1], u * 1.4, "#f3cd8c"); FX.burst(p[0], p[1], { n: 24, v: 330, c: ["#e98f58", "#f3cd8c", "#f3f2ee"], s: u * .14 });
    if (l.sunk) { var r = el.board.getBoundingClientRect(), ship = s.ships[1 - l.who].filter(function (o) { return R.cells(o).indexOf(n) >= 0; })[0]; R.cells(ship).forEach(function (c, i) { var X = r.left + (c % 10 + .5) * r.width / 10, Y = r.top + (Math.floor(c / 10) + .5) * r.width / 10; FX.ring(X, Y, u, "#e98f58", i * .08); FX.burst(X, Y, { n: 12, v: 260, c: ["#e98f58", "#f3cd8c", COL[1 - l.who]], s: u * .12, wait: i * .08 }); }); }
    if (s.over) FX.confetti();
  }

  function press(k) {
    var s = mem.on[id], n = +k.slice(1);
    if (k === "new") {
      if (air) return;
      var open = !s.over && (s.last !== null && s.last !== -1);
      if (open && !sure) { sure = setTimeout(function () { sure = 0; render(); }, 2500); return render(); }
      var go = function () { fresh(); render(); if (id === "sudoku" || id === "minesweeper") deal(); if (scrollY) scrollTo({ top: 0, behavior: "smooth" }); };
      /* power of 4: the floor opens, and the discs fall out */
      if (id === "power-of-4" && s.last >= 0 && !FX.still) { clearTimeout(sure); el.board.querySelectorAll(".well .disc").forEach(function (d) { FX.move(d, [{ transform: "none" }, { transform: "translateY(650%)" }], 460, { easing: "cubic-bezier(.5, 0, .9, .5)", delay: Math.random() * 90, fill: "forwards" }); }); air = setTimeout(go, 520); return; }
      return go();
    }
    if (id === "sudoku") {
      if (k[0] === "l") { mem.level = k.slice(1); if (!s.over) fresh(); save(); render(); if (!s.over) deal(); return; }
      if (k[0] === "c") { sel = n; return render(); }
      if (k[0] === "n" && sel >= 0) {
        var c = sel; if (!R.digit(s, c, n)) return; if (s.over) sel = -1; moved(); var b = box("c" + c), p = mid(b);
        if (!s.last.ok) { FX.move(b, [0, -1, 1, -.7, .5, 0].map(function (v) { return { transform: "translateX(" + v * 7 + "px)", background: "#e2864f" }; }), 420, { easing: "ease-out" }); return; }
        FX.move(b, [{ transform: "scale(.4)" }, { transform: "scale(1.22)", offset: .55 }, { transform: "none" }], 380); FX.burst(p[0], p[1], { n: 9, v: 190, c: ["#e98f58", "#f3cd8c"], s: p[2] * .1 });
        if (s.over) { wave(s.grid.map(function (d, i) { return i; }), c); FX.confetti(); }
        else R.OF[c].forEach(function (u) { if (u.every(function (d) { return s.grid[d]; })) wave(u, c); });
      }
    } else if (id === "minesweeper") {
      if (k[0] === "l") { mem.depth = k.slice(1); if (!s.over) fresh(); save(); render(); if (!s.over) deal(); return; }
      if (k === "o" || k === "p") { flags = k === "p"; return render(); }
      if (k[0] === "c") { sel = n; if (flags && !s.open[n]) mark(s, n); else dig(s, n); }
    } else if (id === "power-of-4") {
      if (k[0] !== "d" || air) return; col = n; if (!R.drop(s, n)) return; moved();
      if (s.over) { var y = Math.floor(s.last / 7); setTimeout(function () { if (!s.line || id !== "power-of-4") return; FX.confetti([COL[s.turn], "#f3cd8c", "#f3f2ee"]); el.board.querySelectorAll(".line").forEach(function (d) { var m = mid(d); FX.ring(m[0], m[1], m[2] * .9, "#f3cd8c"); }); }, 280 + y * 60); }
    }
    else if (k === "open") { s.cover = false; save(); render(); var f = el.board.querySelector(".ship"); if (f) f.focus({ preventScroll: true }); }
    else if (k === "mix") glide(function () { s.ships[s.placing] = R.fleet(); });
    else if (k === "ready") {
      if (s.placing === s.first) { s.placing = 1 - s.first; s.cover = true; } else s.phase = "battle";
      save(); render(); scrollTo(0, 0);
    } else if (k[0] === "s") {
      var o = s.ships[s.placing][n], t = R.turned(s.ships[s.placing], n); if (t === o) return FX.shake(box(k), 5);
      glide(function () { s.ships[s.placing][n] = t; });
    } else if (k[0] === "f" && !busy && !air && !s.over && s.shots[1 - s.turn].indexOf(n) < 0) {
      if (FX.still) return impact(s, n);
      var g = q(".player.now .guy"), from = mid(g), at = mid(box(k)); FX.shell(from[0], from[1], at[0], at[1], "#f3cd8c"); FX.move(g, [{ transform: "none" }, { transform: "scale(1.15, .8)" }, { transform: "none" }], 260);
      FX.move(box(k), [{ boxShadow: "inset 0 0 0 3px #f3cd8c", borderRadius: "50%" }, { boxShadow: "inset 0 0 0 3px #f3cd8c", borderRadius: "50%", transform: "scale(.7)" }], 380);
      air = setTimeout(function () { air = 0; impact(s, n); }, 370);
    }
  }
  game.addEventListener("click", function (e) {
    var b = e.target.closest("[data-k]"); if (!b || b.disabled) return;
    if (drag && drag.done) { drag = null; return; }
    if (press1 && press1.done) { press1 = null; return; }
    press(b.getAttribute("data-k"));
  });

  /* ---- minesweeper: a long press or a right click sets a flag. The click that follows a long press opens nothing ---- */
  function lift() { if (press1) clearTimeout(press1.t); }
  el.board.addEventListener("pointerdown", function (e) {
    lift(); press1 = null; var b = e.target.closest(".mines .m"); if (!b || e.button) return;
    var p = press1 = { x: e.clientX, y: e.clientY, done: false }, c = +b.getAttribute("data-k").slice(1);
    p.t = setTimeout(function () { if (id !== "minesweeper") return; p.done = true; sel = c; mark(mem.on[id], c); }, 380);
  });
  el.board.addEventListener("pointermove", function (e) { if (press1 && Math.hypot(e.clientX - press1.x, e.clientY - press1.y) > 12) lift(); });
  ["pointerup", "pointercancel", "pointerleave"].forEach(function (n) { el.board.addEventListener(n, lift); });
  el.board.addEventListener("contextmenu", function (e) {
    var b = e.target.closest(".mines .m"); if (!b) return; e.preventDefault();
    if (e.pointerType !== "touch" && !press1) { sel = +b.getAttribute("data-k").slice(1); mark(mem.on[id], sel); }
  });

  /* ---- power of 4: the next disc follows the pointer ---- */
  function over(e) { var b = e.target.closest && e.target.closest(".cols button"); if (b) { col = +b.getAttribute("data-k").slice(1); el.board.firstChild.style.setProperty("--col", col); } }
  el.board.addEventListener("pointerover", over); el.board.addEventListener("focusin", over);

  /* ---- naval battle: a ship follows the finger, and an outline shows the squares it will take ---- */
  el.board.addEventListener("pointerdown", function (e) {
    var b = e.target.closest(".edit .ship"); drag = null; if (!b || e.button) return;
    var s = mem.on[id], n = +b.getAttribute("data-k").slice(1), o = s.ships[s.placing][n];
    drag = { b: b, n: n, o: o, to: o, x: e.clientX, y: e.clientY, u: b.parentNode.clientWidth / 10, done: false }; b.setPointerCapture(e.pointerId);
  });
  el.board.addEventListener("pointermove", function (e) {
    if (!drag || drag.up) return;
    var o = drag.o, dx = e.clientX - drag.x, dy = e.clientY - drag.y, s = mem.on[id]; if (!drag.done && Math.hypot(dx, dy) < 6) return;
    if (!drag.done) { drag.done = true; drag.b.classList.add("held"); drag.ghost = document.createElement("u"); drag.ghost.className = "ghost"; drag.b.parentNode.appendChild(drag.ghost); }
    var x = Math.max(0, Math.min(10 - (o.v ? 1 : o.n), o.x + Math.round(dx / drag.u))), y = Math.max(0, Math.min(10 - (o.v ? o.n : 1), o.y + Math.round(dy / drag.u)));
    drag.to = { x: x, y: y, n: o.n, v: o.v }; var bad = !R.fits(s.ships[s.placing], drag.n, drag.to);
    drag.b.style.transform = "translate(" + dx + "px, " + dy + "px) scale(1.06)"; drag.ghost.style.cssText = spot(drag.to); drag.ghost.classList.toggle("bad", bad);
  });
  function letGo(e) {
    if (!drag || drag.up) return; drag.up = true; if (!drag.done) return;
    var s = mem.on[id], mine = s.ships[s.placing], d = drag;
    glide(function () { if (e.type === "pointerup" && R.fits(mine, d.n, d.to)) mine[d.n] = d.to; });
    /* the click that follows a drag is not a tap: it finds "done", and turns nothing */
    setTimeout(function () { if (drag === d) drag = null; }, 30);
  }
  el.board.addEventListener("pointerup", letGo); el.board.addEventListener("pointercancel", letGo);

  /* ---- the keyboard ---- */
  addEventListener("keydown", function (e) {
    if (!id || e.metaKey || e.ctrlKey || e.altKey) return;
    var go = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], s = mem.on[id], f = document.activeElement, k = (f && f.getAttribute("data-k")) || "", n = +k.slice(1);
    if (id === "sudoku" && !s.over) {
      if (/^[1-9]$/.test(e.key)) return press("n" + e.key);
      if (go && (sel >= 0 || k[0] === "c")) { var c = sel < 0 ? 0 : sel; sel = (c % 9 + go[0] + 9) % 9 + 9 * ((Math.floor(c / 9) + go[1] + 9) % 9); e.preventDefault(); render(); f = q('[data-k="c' + sel + '"]'); f.focus({ preventScroll: true }); }
    } else if (id === "minesweeper" && k[0] === "c") {
      if (e.key === "f" || e.key === "F") { sel = n; mark(s, n); }
      if (go) { e.preventDefault(); sel = (n % 10 + go[0] + 10) % 10 + 10 * ((Math.floor(n / 10) + go[1] + 10) % 10); render(); box("c" + sel).focus({ preventScroll: true }); }
    } else if (id === "power-of-4" && k[0] === "d" && go && go[0]) { f = q('[data-k="d' + (n + go[0] + 7) % 7 + '"]'); if (f) f.focus(); }
    else if (id === "naval-battle" && go && el.board.contains(f)) {
      e.preventDefault();
      if (k[0] === "s") { var mine = s.ships[s.placing], o = mine[n], t = { x: o.x + go[0], y: o.y + go[1], n: o.n, v: o.v }; if (R.fits(mine, n, t)) glide(function () { mine[n] = t; }); else FX.shake(f, 4); }
      if (k[0] === "f") { n = (n % 10 + go[0] + 10) % 10 + 10 * ((Math.floor(n / 10) + go[1] + 10) % 10); box("f" + n).focus({ preventScroll: true }); }
    }
  });

  /* ---- the address picks the game: /games/#sudoku. Its tile grows into the board, where the browser can ---- */
  var up = false;
  function route() {
    var h = location.hash.slice(1), next = TITLE.hasOwnProperty(h) ? h : null, key = next || id;
    document.querySelectorAll(".tile").forEach(function (t) { t.style.viewTransitionName = t.getAttribute("href") === "#" + key ? "stage" : ""; });
    if (up && document.startViewTransition && !FX.still) { var t = document.startViewTransition(function () { show(next); }); t.ready.catch(function () {}); t.finished.catch(function () {}); } else show(next);
    up = true;
  }
  function show(next) {
    clearTimeout(busy); clearTimeout(air); clearTimeout(sure); busy = air = sure = 0; sel = -1; drag = null; lift(); press1 = null; flags = false;
    id = next; list.hidden = !!id; game.hidden = !id; q(".all").hidden = !id; el.cover.hidden = true; root.classList.remove("covered");
    document.title = (id ? TITLE[id] + " · " : "") + "Games · Jeremy Lasne"; scrollTo(0, 0); if (!id) return;
    q(".game h1").textContent = TITLE[id]; game.setAttribute("data-g", id);
    var s = mem.on[id]; if (!s || (id === "sudoku" && !BLANKS[s.level])) fresh(); /* no level: a grid from before the hard ones */ else if (id === "naval-battle" && s.phase === "place") s.cover = true; /* a reload never shows the ships */
    render();
  }
  q(".theme").addEventListener("click", function () { var t = root.getAttribute("data-theme") === "dark" ? "light" : "dark"; root.setAttribute("data-theme", t); try { localStorage.setItem("theme", t); } catch (e) {} });
  q(".pair").innerHTML = guy(0) + guy(1);
  addEventListener("hashchange", route); route();
})();
