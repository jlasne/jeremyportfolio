/* /games: the list, sudoku, minesweeper and 2048 for one, and two games for two players who share one screen. The rules are in rules.js, thin ice in duo.js, the bridge in bridge.js.
   Each game is a plain object kept in this browser, so a reload goes on where it stopped */
(function () {
  var R = window.Rules, FX = window.FX, root = document.documentElement, q = function (s) { return document.querySelector(s); };
  var NAMES = ["Orange", "Green"], COL = ["#e98f58", "#a9c4b1"], RIM = ["#1f2c4a", "#e98f58"], I = "#131312", G = "#f3cd8c", P = "#f3f2ee", A = "#e98f58", N = "#1f2c4a";
  var TITLE = { sudoku: "Sudoku", minesweeper: "Minesweeper", "2048": "2048", "power-of-4": "Power of 4", "naval-battle": "Naval battle", "thin-ice": "Thin ice", "the-bridge": "The bridge" }, BLANKS = { Hard: 50, Expert: 53, Master: 56 }, SLEEPERS = { Hard: 16, Expert: 20, Master: 24 };
  var list = q(".list"), game = q(".game"), el = { players: q(".players"), say: q(".say"), board: q(".board"), tools: q(".tools"), cover: q(".cover") };
  var id = null, sel = -1, col = 3, busy = 0, air = 0, sure = 0, drag = null, flags = false, press1 = null, ghosts = [], swipe = null;

  /* ---- what is kept ---- */
  var mem = {}; try { mem = JSON.parse(localStorage.getItem("games")) || {}; } catch (e) {}
  mem.on = mem.on || {}; mem.wins = mem.wins || {}; mem.first = mem.first || {}; if (!BLANKS[mem.level]) mem.level = "Hard"; if (!SLEEPERS[mem.depth]) mem.depth = "Hard";
  function save() { try { localStorage.setItem("games", JSON.stringify(mem)); } catch (e) {} }
  function wins() { return mem.wins[id] || (mem.wins[id] = [0, 0]); }

  /* ---- the two players, both in glasses. The frame of Orange is navy, so it shows on an orange body ---- */
  function eyes(p, mood, crown) {
    var x = 40.5, r = 8.1, s = '<path d="M-66.5-11L-75.5-14M66.5-11L75.5-14M-14.5-8Q0-14 14.5-8" fill="none" stroke="' + RIM[p] + '" stroke-width="6.75" stroke-linecap="round"/><g fill="' + G + '" stroke="' + RIM[p] + '" stroke-width="5.4"><circle cx="-40.5" r="27"/><circle cx="40.5" r="27"/></g>';
    if (mood === "won") return s + (crown ? '<path class="crown" d="M-38-62L-46-102L-20-84L0-112L20-84L46-102L38-62Q0-54-38-62Z" fill="' + G + '" stroke="#e2a94e" stroke-width="5" stroke-linejoin="round"/>' : "") + '<path d="M' + (-x - 11) + ' 4q11-15 22 0M' + (x - 11) + ' 4q11-15 22 0" fill="none" stroke="' + I + '" stroke-width="7" stroke-linecap="round"/>';
    if (mood === "lost") return s + '<path d="M' + (-x - 10) + ' 1h20M' + (x - 10) + ' 1h20" fill="none" stroke="' + I + '" stroke-width="7" stroke-linecap="round"/>';
    return s + '<g class="eye" fill="' + I + '"><circle cx="' + -x + '" r="' + r + '"/><circle cx="' + x + '" r="' + r + '"/></g>';
  }
  function guy(p, mood) { return '<svg class="guy ' + (mood || "") + '" viewBox="-82 -76 164 182" aria-hidden="true"><path d="M-34 55V92M34 55V92" stroke="' + COL[p] + '" stroke-width="22" stroke-linecap="round"/><rect x="-68" y="-68" width="136" height="136" rx="38" fill="' + COL[p] + '"/><g transform="translate(0 -8)">' + eyes(p, mood, true) + "</g></svg>"; }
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
      [].slice.call(m.attributes).forEach(function (t) { if (!n.hasAttribute(t.name) && !m.classList.contains("eye")) m.removeAttribute(t.name); });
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
  function bar(v) { return '<em class="bar"><i style="--v:' + v.toFixed(3) + '"></i></em>'; }
  function winner(s) {
    if (!s.over || s.team) return -1;
    return id === "power-of-4" && !s.line ? -1 : s.turn;
  }
  function players(s, now, line) {
    var w = winner(s);
    el.players.setAttribute("data-now", s.over ? "" : now);
    put("players", [0, 1].map(function (p) { return '<div class="player' + (!s.over && now === p ? " now" : "") + '">' + guy(p, s.over && s.team ? (s.won ? "won" : "lost") : w < 0 ? "" : w === p ? "won" : "lost") + "<div><b>" + NAMES[p] + "</b><span>" + line(p) + "</span></div></div>"; }).join(""));
  }
  function again(s, started, more) { put("tools", (more || "") + '<div class="keys">' + (s.over ? button("new", "Play again", "go") : started ? button("new", sure ? "Tap again to restart" : "New game") : "") + "</div>"); }
  function verdict(s, small) { var w = winner(s); say(w < 0 ? "A draw" : NAMES[w] + " wins!", small); }

  /* ---- 2048: twelve characters, each with a colour and glasses of its own. Body, its shade, number, frame, lens, name of the glasses ---- */
  var LOOK = [
    ["#f3f2ee", "#c9c6bb", I, A, G, "Round glasses"], ["#f3cd8c", "#d3a85c", I, N, P, "Square glasses"], ["#a9c4b1", "#7fa08a", I, "#c04a1c", P, "Cat eyes"], ["#e98f58", "#b95f2c", I, N, "#a9c4b1", "Aviators"],
    ["#5d7f6b", "#41604e", P, G, P, "Browlines"], ["#c9562a", "#93391a", P, P, G, "Hexagons"], ["#f2b8a2", "#cf8b72", I, "#c04a1c", P, "Heart glasses"], ["#8fa3d1", "#6379ad", I, P, P, "3D glasses"],
    ["#5a70ad", "#3d5088", P, A, G, "Ski goggles"], [I, "#000", G, G, G, "Pixel shades"], ["#f6b73c", "#c4861a", I, "#c04a1c", P, "Star glasses"], ["#f3f2ee", "#e98f58", I, I, G, "Star glasses in black"]
  ];
  function rank(v) { return Math.min(LOOK.length, Math.round(Math.log(v) / Math.LN2)) - 1; }
  /* the right lens is the left one in a mirror */
  function lens(d, f, c, w) { var o = '<path d="' + d + '" fill="' + f + '" stroke="' + c + '" stroke-width="' + (w || 3.4) + '" stroke-linejoin="round"/>'; return o + '<g transform="scale(-1 1)">' + o + "</g>"; }
  var RING = "M-30 0A13 13 0 1 0 -4 0A13 13 0 1 0 -30 0Z", STAR = "M-17-17L-12-6.5L-1-5.5L-9.5 2L-7 13.5L-17 7.5L-27 13.5L-24.5 2L-33-5.5L-22-6.5Z";
  var GLASS = [
    function (c, l) { return lens(RING, l, c); },
    function (c, l) { return lens("M-26-11H-8Q-4-11-4-7V7Q-4 11-8 11H-26Q-30 11-30 7V-7Q-30-11-26-11Z", l, c, 4); },
    function (c, l) { return lens("M-4-7Q-18-10-37-18Q-35 11-18 12Q-5 11-4-7Z", l, c, 4); },
    function (c, l) { return lens("M-5-11H-27Q-34-10-32 0Q-28 14-17 14Q-6 12-5-11Z", l, c, 3) + lines("M-6-12H6", c, 3); },
    function (c, l) { return lens(RING, l, c, 2.4) + lines("M-31-5Q-30-13-17-13T-4-6M31-5Q30-13 17-13T4-6", c, 6.5); },
    function (c, l) { return lens("M-31 0L-24-12.5H-10L-3 0L-10 12.5H-24Z", l, c, 3.8); },
    function (c, l) { return lens("M-17 14C-36 2-34-14-24-14C-19-14-17-10-17-8C-17-10-15-14-10-14C0-14 2 2-17 14Z", l, c, 3.6); },
    function () { return slab(-37, -14, 74, 28, 4, P) + slab(-32, -9, 27, 18, 3, A) + slab(5, -9, 27, 18, 3, "#7ea6e0"); },
    function (c, l) { return lines("M-42 0H42", c, 9) + '<rect x="-36" y="-15" width="72" height="30" rx="15" fill="' + l + '" stroke="' + c + '" stroke-width="5"/>' + lines("M-24-7H-12", P, 4); },
    function (c) { return shape("M-38-10H38V-3H33V3H28V9H9V3H5V-3H-5V3H-9V9H-28V3H-33V-3H-38Z", c) + shape("M-28-5h5v5h5v5h-5v-5h-5ZM10-5h5v5h5v5h-5v-5h-5Z", I); },
    function (c, l) { return lens(STAR, l, c, 3.6); }, function (c, l) { return lens(STAR, l, c, 3.6); }
  ];
  function bud(v, bare) {
    var i = rank(v), L = LOOK[i], king = i > 9, y = king ? 18 : 5, t = "" + v;
    return '<svg class="bud" viewBox="0 0 100 100" aria-hidden="true">' + lines("M33 82V93M67 82V93", L[1], 12) + slab(7, y + 5, 86, 83 - y, 23, L[1]) + slab(7, y, 86, 82 - y, 23, L[0]) + (i === 9 ? '<rect x="9" y="7" width="82" height="73" rx="21" fill="none" stroke="' + G + '" stroke-width="2.5"/>' : "") +
      (king ? '<path d="M33 20L28 3L41 10L50-2L59 10L72 3L67 20Z" fill="' + G + '" stroke="#c4861a" stroke-width="2.5" stroke-linejoin="round"/>' : "") +
      '<g transform="translate(50 ' + (bare ? king ? 50 : 42 : king ? 40 : 30) + ")" + (bare ? " scale(1.12)" : "") + '">' + (i === 7 || i === 8 || i === 9 ? "" : lines("M-31-4L-42-7M31-4L42-7M-5-3Q0-6 5-3", L[3], 3.2)) + GLASS[i](L[3], L[4]) + (i === 9 ? "" : '<g class="eye e2" fill="' + I + '"><circle cx="-17" r="4.2"/><circle cx="17" r="4.2"/></g>') + "</g>" +
      (bare ? "" : '<text x="50" y="74" text-anchor="middle" font-weight="800" font-size="' + [0, 29, 28, 26, 23, 20][Math.min(5, t.length)] + '" fill="' + L[2] + '">' + t + "</text>") + "</svg>";
  }
  function points(n) { return n.toLocaleString("en-US"); }

  function choose(all, on) { return '<div class="levels" role="group" aria-label="Level">' + Object.keys(all).map(function (n) { return '<button type="button" data-k="l' + n + '" aria-pressed="' + (n === on) + '">' + n + "</button>"; }).join("") + "</div>"; }

  var draw = {
    sudoku: function (s) {
      var l = s.last, left = s.grid.filter(function (v) { return !v; }).length, v = sel >= 0 ? s.grid[sel] : 0, near = {}, solved = mem.solved || 0;
      if (sel >= 0) R.OF[sel].forEach(function (u) { u.forEach(function (c) { near[c] = 1; }); });
      el.players.setAttribute("data-now", s.over ? "" : "solo");
      put("players", '<div class="player solo' + (s.over ? "" : " now") + '">' + guy(0, s.over ? "won" : "") + "<div><b>" + count(left, "empty square") + "</b><span>" + count(s.miss, "mistake") + ", " + count(solved, "grid") + " solved</span>" + bar(1 - left / (BLANKS[s.level] || 50)) + "</div></div>");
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
      put("players", '<div class="player solo' + (s.over ? "" : " now") + '">' + guy(0, s.won ? "won" : lost ? "lost" : "") + "<div><b>" + count(s.n, "sleeper") + ", " + count(marked, "flag") + "</b><span>" + count(mem.nights || 0, "grid") + " cleared</span>" + bar(s.open.filter(Boolean).length / (100 - s.n)) + "</div></div>");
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

    "2048": function (s) {
      var i = rank(s.top), found = rank(mem.peak || 2), next = LOOK[i + 1], all = [];
      el.players.setAttribute("data-now", s.over ? "" : "solo");
      put("players", '<div class="player solo' + (s.over ? "" : " now") + '"><div class="guy' + (s.hold ? " won" : "") + '" data-i="top' + i + '">' + bud(s.top, true) + '</div><div><b class="score">' + points(s.score) + "</b><span>Best " + points(mem.best || 0) + (mem.made ? ", 2048 reached " + count(mem.made, "time") : "") + "</span>" + bar(Math.min(1, (i + 1) / 11)) + "</div></div>");
      if (s.hold) say("2048! You did it", "Star glasses and a crown, with " + points(s.score) + " points.");
      else if (s.over) say(s.record ? "New best score!" : "No move left", "You got to " + s.top + " with " + points(s.score) + " points.");
      else if (s.top < 8) say("Join the twins", "Swipe or use the arrows. Two alike become one.");
      else say(LOOK[i][5] + "!", "You reached " + s.top + "." + (next ? " At " + s.top * 2 + ": " + next[5].toLowerCase() + "." : ""));
      /* the tiles stay in the order of their names, so the page never moves one of them and every slide glides */
      s.cells.forEach(function (t, c) { if (t) all.push({ i: t.i, v: t.v, c: c, k: t.m ? "made" : "born" }); }); ghosts.forEach(function (g) { all.push({ i: g.i, v: g.v, c: g.c, k: "gone" }); });
      all.sort(function (a, b) { return a.i - b.i; });
      put("board", '<div class="twos' + (s.over ? " over" : "") + '" role="img" aria-label="' + [0, 1, 2, 3].map(function (y) { return "Row " + (y + 1) + ": " + s.cells.slice(y * 4, y * 4 + 4).map(function (t) { return t ? t.v : "empty"; }).join(", "); }).join(". ") + '"><div class="holes">' + new Array(17).join("<i></i>") + '</div><div class="den">' + all.map(function (t) {
        return '<div class="two ' + t.k + (t.v >= 1024 ? " star" : "") + '" data-i="t' + t.i + '" style="--x:' + t.c % 4 + ";--y:" + Math.floor(t.c / 4) + ";--d:" + -(t.i * .83 % 3.6).toFixed(2) + 's">' + bud(t.v) + "</div>";
      }).join("") + "</div></div>");
      var shelf = '<div class="shelf" role="img" aria-label="' + Math.min(11, found + 1) + ' of 11 glasses found">' + LOOK.slice(0, 11).map(function (l, n) { return n <= found ? '<span class="' + (n === Math.min(i, 10) ? "here" : "") + '" data-i="g' + n + '" title="' + Math.pow(2, n + 1) + ": " + l[5] + '">' + bud(Math.pow(2, n + 1), true) + "</span>" : '<i data-i="q' + n + '">?</i>'; }).join("") + "</div>";
      if (s.hold) put("tools", shelf + '<div class="keys">' + button("more", "Keep going", "go") + button("new", sure ? "Tap again to restart" : "New game") + "</div>"); else again(s, s.last !== null, shelf);
    },

    "power-of-4": function (s) {
      players(s, s.turn, function (p) { return count(wins()[p], "win"); });
      if (s.over) verdict(s, s.line ? "4 in a row" : "The board is full"); else say(NAMES[s.turn] + ", your turn", s.last < 0 ? "Line up 4: across, down or diagonal." : NAMES[1 - s.turn] + " played column " + (s.last % 7 + 1));
      var h = '<div class="four' + (s.line ? " done" : "") + '">' + (s.over ? "" : disc(s.turn, "next", "", "n" + s.turn)) + '<div class="well">';
      s.cells.forEach(function (p, c) { if (p >= 0) h += disc(p, (c === s.last ? "fall " : "") + (s.line && s.line.indexOf(c) >= 0 ? "line" : ""), "--x:" + c % 7 + ";--y:" + Math.floor(c / 7), "c" + c); });
      h += '<i class="land"></i><div class="front"></div>' + (s.line || []).filter(function (c, i, a) { return a.indexOf(c) === i; }).sort(function (a, b) { return a - b; }).map(function (c, i) { return '<i class="halo" style="--x:' + c % 7 + ";--y:" + Math.floor(c / 7) + ";--k:" + i + '"></i>'; }).join("") + '</div><div class="cols">';
      for (var i = 0; i < 7; i++) h += '<button type="button" data-k="d' + i + '" aria-label="Column ' + (i + 1) + '"' + (s.over || s.cells[i] >= 0 ? " disabled" : "") + "></button>";
      put("board", h + "</div></div>"); land(s); again(s, s.last >= 0);
    },

    "naval-battle": function (s) {
      var place = s.phase === "place"; if (cover(place && s.cover, s.placing, NAMES[s.placing] + " hides 5 ships", NAMES[1 - s.placing] + ", look away.")) return;
      if (place) {
        players(s, s.placing, function (p) { return p === s.placing ? "Hides the ships" : p === s.first ? "Ready" : "Looks away"; });
        say(NAMES[s.placing] + ", hide your ships", "Drag a ship to move it. Tap it to turn it.");
        put("board", sea(s, s.placing, "edit")); put("tools", '<div class="keys">' + button("ready", "Ready", "go") + button("mix", "Shuffle") + "</div>"); return;
      }
      /* after a miss, the sea stays a moment before the turn passes */
      var l = s.last, who = busy ? l.who : s.turn, target = s.over ? 1 - s.turn : 1 - who;
      players(s, who, function (p) { return '<i class="fleet" role="img" aria-label="' + (5 - R.sunk(s, p).length) + ' ships left">' + pips(s, p) + "</i>" + count(wins()[p], "win"); });
      var news = l ? (l.sunk ? "sank the " + KIND[which(s, 1 - l.who, l.c)] : l.hit ? "hit a ship" : "hit the water") : "";
      if (s.over) verdict(s, "5 ships sunk in " + s.shots[target].length + " shots");
      else if (busy) say("Splash!", NAMES[l.who] + " " + news);
      else if (l && l.who === who) say(l.sunk ? "Sunk! Fire again" : "Hit! Fire again", NAMES[who] + " " + news);
      else say(NAMES[who] + ", fire!", l ? NAMES[l.who] + " " + news : "Tap a square of the sea of " + NAMES[target] + ".");
      put("board", sea(s, target, s.over ? "" : busy ? "fire wait" : "fire"));
      again(s, !!l, '<div class="mine"><p>' + (s.over ? "The sea of " : "Shots at ") + NAMES[1 - target] + "</p>" + sea(s, 1 - target, "small") + "</div>");
    }
  };
  /* the screen that hides a secret from the other player */
  function cover(on, p, big, small) {
    root.classList.toggle("covered", on); el.cover.hidden = !on; if (!on) return false;
    put("cover", guy(p) + "<p>" + big + "</p><p>" + small + "</p>" + button("open", "I am " + NAMES[p], "go")); ["board", "tools", "players", "say"].forEach(function (n) { put(n, ""); }); return true;
  }
  var KIT = { bud: bud, el: el, q: q, game: game, mem: mem, NAMES: NAMES, COL: COL, guy: guy, eyes: eyes, players: players, say: say, again: again, verdict: verdict, put: put, button: button, count: count, choose: choose, cover: cover, wins: wins, save: save, hush: function () { clearTimeout(air); air = 0; },
    id: function () { return id; }, state: function () { return mem.on[id]; }, fresh: function () { fresh(); }, render: function () { render(); }, moved: function () { moved(); }, mid: function (n) { return mid(n); }, box: function (k) { return box(k); },
    blocked: function () { return !!air; }, wait: function (f, ms) { air = setTimeout(function () { air = 0; f(); }, ms); } }, DUO = Object.assign(window.Duo(KIT), window.Bridge(KIT));
  Object.keys(DUO).forEach(function (n) { draw[n] = DUO[n].draw; });
  function pips(s, p) { var down = R.sunk(s, p); return s.ships[p].map(function (o) { return '<u class="' + (down.indexOf(o) >= 0 ? "down" : "") + '" style="--n:' + o.n + ";--c:" + COL[p] + '"></u>'; }).join(""); }
  function spot(o) { return "--x:" + o.x + ";--y:" + o.y + ";--w:" + (o.v ? 1 : o.n) + ";--h:" + (o.v ? o.n : 1); }
  /* the five ships, seen from above, bow to the right, 100 for each square. Each has its own hull and deck; all wear the glasses of their player */
  var KIND = ["carrier", "battleship", "cargo ship", "submarine", "speedboat"], DARK = ["#b95f2c", "#6f9480"];
  function shape(d, f, more) { return '<path d="' + d + '" fill="' + f + '"' + (more || "") + "/>"; }
  function dot(x, y, r, f, more) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + f + '"' + (more || "") + "/>"; }
  function slab(x, y, w, h, r, f, more) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + r + '" fill="' + f + '"' + (more || "") + "/>"; }
  function lines(d, c, w, more) { return '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"' + (more || "") + "/>"; }
  var SHIP = [
    /* carrier: a wide slanted deck, a runway, two planes and a tower */
    function (c, d) {
      function plane(x, y) { return '<g transform="translate(' + x + " " + y + ')">' + lines("M-17 0H15", P, 8) + lines("M2 0L-8-17M2 0L-8 17", P, 7) + lines("M-16 0L-20-7M-16 0L-20 7", P, 5) + dot(8, 0, 3, N) + "</g>"; }
      return shape("M20 16H300L330 6H440Q492 10 492 50Q492 90 440 92H60L36 84H20Q8 84 8 72V28Q8 16 20 16Z", c, ' stroke="' + d + '" stroke-width="5" stroke-linejoin="round"') + shape("M24 27H304L334 17H424V83H62L40 73H24Z", N, ' opacity=".88"') +
        lines("M40 62H402", G, 5, ' stroke-dasharray="20 17"') + lines("M40 36V46M52 36V46M64 36V46", P, 5) + plane(128, 40) + plane(206, 40) + slab(290, 26, 62, 24, 8, c) + slab(302, 31, 26, 14, 5, G) + dot(341, 38, 5, P);
    },
    /* battleship: a long sharp hull, three turrets with two guns, a bridge */
    function (c, d) {
      function gun(x, k) { return lines("M" + x + " 43h" + 34 * k + "M" + x + " 57h" + 34 * k, N, 7) + dot(x, 50, 19, d) + dot(x, 50, 12, G); }
      return shape("M36 12H268Q344 14 393 50Q344 86 268 88H36Q8 86 8 50Q8 14 36 12Z", c, ' stroke="' + d + '" stroke-width="5"') + shape("M40 24H262Q318 26 354 50Q318 74 262 76H40Q22 74 22 50Q22 26 40 24Z", "#fff", ' opacity=".24"') +
        gun(62, -1) + slab(100, 28, 70, 44, 12, P) + slab(112, 37, 30, 26, 8, d) + dot(156, 50, 8, N) + gun(202, 1);
    },
    /* cargo ship: square and full, with boxes of four colours and the cabin at the back */
    function (c, d) {
      var s = shape("M22 10H226Q274 12 292 50Q274 88 226 90H22Q8 90 8 76V24Q8 10 22 10Z", c, ' stroke="' + d + '" stroke-width="5"') + slab(18, 22, 38, 56, 9, P) + slab(26, 30, 12, 40, 5, N) + dot(47, 50, 5, A);
      [[N, G, P], [G, P, N], [P, N, G]].forEach(function (row, y) { row.forEach(function (f, x) { s += slab(66 + x * 42, 19 + y * 21, 38, 18, 4, f) + lines("M" + (76 + x * 42) + " " + (24 + y * 21) + "v8M" + (85 + x * 42) + " " + (24 + y * 21) + "v8M" + (94 + x * 42) + " " + (24 + y * 21) + "v8", I, 2.5, ' opacity=".25"'); }); });
      return s;
    },
    /* submarine: a smooth body with fins, a propeller, a round hatch and a periscope */
    function (c, d) {
      return lines("M18 28V72", G, 9) + shape("M42 50L30 14H62L84 50L62 86H30Z", d) + shape("M196 50L176 8H200L226 50L200 92H176Z", d) + shape("M92 20H220Q292 22 292 50Q292 78 220 80H92Q50 78 18 50Q50 22 92 20Z", c, ' stroke="' + d + '" stroke-width="5"') +
        lines("M88 31H204", "#fff", 7, ' opacity=".35"') + slab(98, 34, 76, 32, 16, d) + dot(118, 50, 10, G) + dot(118, 50, 5, N) + lines("M146 50h18", P, 7) + dot(66, 50, 5, N, ' opacity=".5"') + dot(196, 50, 5, N, ' opacity=".5"');
    },
    /* speedboat: a dart with two motors, stripes, a seat and a windscreen */
    function (c, d) {
      return slab(4, 26, 22, 17, 5, G) + slab(4, 57, 22, 17, 5, G) + shape("M30 14H96Q160 18 194 50Q160 82 96 86H30Q18 86 18 74V26Q18 14 30 14Z", c, ' stroke="' + d + '" stroke-width="5"') + lines("M34 24H98M34 76H98", P, 6) +
        slab(32, 34, 58, 32, 10, N) + slab(40, 39, 14, 22, 5, G) + lines("M88 31Q104 50 88 69", P, 7);
    }
  ];
  /* where the glasses sit on each, and how large */
  var FACE = [[455, 1.12], [292, 1.04], [226, 1.12], [240, .9], [132, 1]];
  function hull(o, p, down, i) {
    var w = o.n * 100, f = FACE[i], c = RIM[p];
    return '<svg viewBox="0 0 ' + (o.v ? "100 " + w : w + " 100") + '" aria-hidden="true"><g' + (o.v ? ' transform="rotate(90) translate(0 -100)"' : "") + ">" + SHIP[i](COL[p], DARK[p]) +
      '<g transform="translate(' + f[0] + " 50) scale(" + f[1] + ')"><path d="M0-5V5" stroke="' + c + '" stroke-width="6"/><g fill="' + G + '" stroke="' + c + '" stroke-width="6"><circle cy="-19" r="15"/><circle cy="19" r="15"/></g>' +
      (down ? '<path d="M0-26v14M0 12v14" stroke="' + I + '" stroke-width="6" stroke-linecap="round"/>' : dot(3, -19, 6.5, I) + dot(3, 19, 6.5, I)) + "</g></g></svg>";
  }
  function which(s, p, c) { return s.ships[p].findIndex(function (o) { return R.cells(o).indexOf(c) >= 0; }); }
  /* the sea of p. edit: its owner moves the ships. Else only what the shots have found, and the whole fleet once it is over */
  function sea(s, p, mode) {
    var h = '<div data-i="sea' + p + '" class="sea ' + mode + '"><b class="swell"></b>' + (mode.indexOf("fire") === 0 ? '<b class="radar"></b><b class="cross"></b>' : ""), down = R.sunk(s, p), i, hits = {}, sank = {};
    s.ships[p].forEach(function (o, n) {
      if (mode === "edit") h += '<button type="button" class="ship" data-k="s' + n + '" style="' + spot(o) + '" aria-label="' + KIND[n] + ", " + o.n + " squares, row " + (o.y + 1) + ", column " + (o.x + 1) + (o.v ? ", upright" : ", flat") + '. Arrows move it, Enter turns it">' + hull(o, p, false, n) + "</button>";
      else if (down.indexOf(o) >= 0 || s.over) h += '<div data-i="s' + n + '" class="ship' + (down.indexOf(o) >= 0 ? " down" : "") + '" style="' + spot(o) + '">' + hull(o, p, down.indexOf(o) >= 0, n) + "</div>";
      R.cells(o).forEach(function (c, n) { hits[c] = 1; if (down.indexOf(o) >= 0) sank[c] = n === o.n - 1 ? " sank bow" : " sank"; });
    });
    if (mode !== "edit") {
      var l = s.last, now = l && 1 - l.who === p ? l.c : -1;
      s.shots[p].forEach(function (c) { h += '<i data-i="m' + c + '" class="' + (hits[c] ? "hit" : "miss") + (sank[c] || "") + (c === now ? " last" : "") + '" style="--x:' + c % 10 + ";--y:" + Math.floor(c / 10) + '">' + (hits[c] && !sank[c] ? "<b></b><b></b>" : "") + "</i>"; });
    }
    if (mode.indexOf("fire") === 0) for (i = 0; i < 100; i++) h += '<button type="button" class="aim" data-k="f' + i + '"' + (s.shots[p].indexOf(i) >= 0 ? ' aria-disabled="true"' : "") + ' aria-label="Row ' + (Math.floor(i / 10) + 1) + ", column " + (i % 10 + 1) + '"></button>';
    return h + "</div>";
  }

  /* ---- a game starts, goes on, ends ---- */
  function fresh() {
    var f = mem.first[id] || 0; sel = -1; col = 3; ghosts = []; clearTimeout(busy); clearTimeout(air); clearTimeout(sure); busy = air = sure = 0;
    mem.on[id] = DUO[id] ? DUO[id].fresh(f) : id === "sudoku" ? R.sudoku(BLANKS[mem.level], true) : id === "minesweeper" ? R.mines(SLEEPERS[mem.depth]) : id === "2048" ? R.twos(mem.on[id] && mem.on[id].n) : id === "power-of-4" ? R.four(f) : R.naval(f);
    if (id === "sudoku") mem.on[id].level = mem.level; if (id === "minesweeper") { mem.on[id].level = mem.depth; flags = false; } save();
  }
  function render() { if (id) draw[id](mem.on[id]); }
  /* after each move. In a game for two, the other player opens the next one */
  function moved() { var s = mem.on[id], solo = id === "sudoku" || id === "minesweeper" || id === "2048", w = solo ? -1 : winner(s);
    if (s.over && solo) { if (id === "sudoku") mem.solved = (mem.solved || 0) + 1; else if (id === "minesweeper" && s.won) mem.nights = (mem.nights || 0) + 1; } else if (s.over) { if (w >= 0) wins()[w]++; mem.first[id] = 1 - (mem.first[id] || 0); } save(); render(); }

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
  /* a digit flies from its key to the square. A wrong one bounces off and falls */
  function fly(n, a, b, ok) {
    if (FX.still) return; var d = document.createElement("div"), x = b[0] - a[0], y = b[1] - a[1], k = b[2] / 46; d.className = "fly"; d.textContent = n; d.style.left = a[0] + "px"; d.style.top = a[1] + "px"; document.body.appendChild(d);
    var at = function (X, Y, s, o, r) { return { transform: "translate(-50%, -50%) translate(" + X + "px, " + Y + "px) scale(" + s + ") rotate(" + (r || 0) + "deg)", opacity: o }; };
    var go = [Object.assign(at(0, 0, .8, 1), { offset: 0 }), Object.assign(at(x * .5, y * .5 - 34, 1.35, 1), { offset: ok ? .5 : .16 }), Object.assign(at(x, y, k, 1), { offset: ok ? 1 : .34 })]; if (!ok) go.push(at(x + 26, y - 30, k, 1, 40), at(x + 60, y + 170, k * .8, 0, 160));
    var m = d.animate(go, { duration: ok ? 220 : 640, easing: "ease-out" }), end = function () { d.remove(); }; m.onfinish = end; m.oncancel = end;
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

  /* ---- 2048: one slide. The tiles glide in the style sheet; here come the sparks, the points and the nudge of the board ---- */
  var WAY = [[-1, 0], [0, -1], [1, 0], [0, 1]];
  function push(d) {
    var s = mem.on[id], w = WAY[d], was = s.top, first = !(mem.best > 0) || s.record, o; if (air || s.over || s.hold) return;
    var b = el.board.firstChild; b.style.setProperty("--lx", w[0]); b.style.setProperty("--ly", w[1]);
    if (!(o = R.slide(s, d))) { FX.move(b, [{ transform: "none" }, { transform: "translate(" + w[0] * 5 + "px, " + w[1] * 5 + "px)" }, { transform: "translate(" + w[0] * -2 + "px, " + w[1] * -2 + "px)" }, { transform: "none" }], 240); return; }
    clearTimeout(busy); busy = 0; ghosts = FX.still ? [] : o.gone;
    if (s.score > (mem.best || 0)) { if (!first) s.record = true; mem.best = s.score; }
    mem.peak = Math.max(mem.peak || 2, s.top); if (s.hold) mem.made = (mem.made || 0) + 1;
    moved();
    if (ghosts.length) busy = setTimeout(function () { busy = 0; ghosts = []; if (id === "2048") render(); }, 150);
    if (FX.still) return;
    var u = mid(el.board)[2] / 4, r = b.getBoundingClientRect(), at = function (c) { return [r.left + (c % 4 + .5) * r.width / 4, r.top + (Math.floor(c / 4) + .5) * r.height / 4]; };
    o.went.forEach(function (i) { FX.move(q('[data-i="t' + i + '"] .bud'), [{ transform: "none" }, { transform: w[0] ? "scale(1.1, .92)" : "scale(.92, 1.1)", offset: .45 }, { transform: w[0] ? "scale(.95, 1.04)" : "scale(1.04, .95)", offset: .8 }, { transform: "none" }], 230, { easing: "ease-out" }); });
    o.made.forEach(function (c) {
      var v = s.cells[c].v, n = rank(v), p = at(c); FX.burst(p[0], p[1], { n: 6 + n * 2, v: 130 + n * 26, c: [LOOK[n][0], LOOK[n][3], "#f3cd8c"], s: u * .055, wait: .1 });
      if (v >= 64) FX.ring(p[0], p[1], u * (.6 + n * .05), LOOK[n][0], .1);
    });
    var big = o.made.reduce(function (m, c) { return Math.max(m, s.cells[c].v); }, 0);
    if (big >= 32) FX.move(b, [{ transform: "none" }, { transform: "translate(" + w[0] * 6 + "px, " + w[1] * 6 + "px)" }, { transform: "none" }], 260, { delay: 90, easing: "ease-out" });
    if (big >= 128 && navigator.vibrate) try { navigator.vibrate(12); } catch (e) {}
    if (o.gain) plus(o.gain);
    /* someone new: all the others jump, one ring after the other */
    if (s.top > was && s.top >= 8) { var c = o.made.filter(function (c) { return s.cells[c].v === s.top; })[0]; cheer(c, 120); if (s.top >= 128 && !s.hold) FX.burst(at(c)[0], at(c)[1], { n: 26, v: 420, c: FX.MIX, s: u * .07, wait: .12 }); }
    if (s.hold) { FX.confetti(["#f3cd8c", "#e98f58", "#f3f2ee"]); el.board.querySelectorAll(".star").forEach(function (n) { var m = mid(n); FX.ring(m[0], m[1], m[2] * .95, "#f3cd8c", .15); FX.ring(m[0], m[1], m[2] * 1.35, "#e98f58", .3); }); }
    else if (s.over) { FX.shake(b, 7); if (s.record) FX.confetti(); }
  }
  function cheer(c, wait) {
    mem.on[id].cells.forEach(function (t, d) { if (!t || d === c) return; FX.move(q('[data-i="t' + t.i + '"] .bud'), [{ transform: "none" }, { transform: "scale(1.08, .88)", offset: .2 }, { transform: "translateY(-13%) rotate(" + (d % 2 ? 5 : -5) + "deg)", offset: .5 }, { transform: "scale(1.05, .93)", offset: .8 }, { transform: "none" }], 420, { easing: "ease-out", delay: wait + 60 * Math.hypot(d % 4 - c % 4, Math.floor(d / 4) - Math.floor(c / 4)) }); });
  }
  /* the points rise from the score */
  function plus(n) {
    var p = q(".score"), a = p.getBoundingClientRect(), d = q(".plus"); if (d) d.remove(); d = document.createElement("div"); d.className = "plus"; d.textContent = "+" + points(n); d.style.left = a.left + 8 + p.textContent.length * 10 + "px"; d.style.top = a.top + "px"; document.body.appendChild(d);
    var m = d.animate([{ transform: "translateY(6px) scale(.7)", opacity: 0 }, { transform: "translateY(-4px) scale(1.1)", opacity: 1, offset: .25 }, { transform: "translateY(-26px)", opacity: 0 }], { duration: 760, easing: "ease-out" }), end = function () { d.remove(); }; m.onfinish = end; m.oncancel = end;
    FX.move(p, [{ transform: "none" }, { transform: "scale(1.14)" }, { transform: "none" }], 260);
  }
  el.board.addEventListener("pointerdown", function (e) { swipe = id === "2048" && !e.button && e.isPrimary ? { x: e.clientX, y: e.clientY, p: e.pointerId } : null; if (swipe) try { el.board.setPointerCapture(e.pointerId); } catch (x) {} });
  /* the slide starts under the finger, before it lifts. One swipe, one slide */
  el.board.addEventListener("pointermove", function (e) { if (!swipe || e.pointerId !== swipe.p) return; var x = e.clientX - swipe.x, y = e.clientY - swipe.y; if (Math.max(Math.abs(x), Math.abs(y)) < 22) return; swipe = null; push(Math.abs(x) > Math.abs(y) ? x < 0 ? 0 : 2 : y < 0 ? 1 : 3); });
  ["pointerup", "pointercancel"].forEach(function (n) { el.board.addEventListener(n, function () { swipe = null; }); });

  function press(k) {
    var s = mem.on[id], n = +k.slice(1);
    if (k === "new") {
      if (air) return;
      var open = !s.over && (s.last !== null && s.last !== -1);
      if (open && !sure) { sure = setTimeout(function () { sure = 0; render(); }, 2500); return render(); }
      var go = function () { fresh(); render(); if (id === "sudoku" || id === "minesweeper") deal(); if (scrollY) scrollTo({ top: 0, behavior: "smooth" }); };
      /* power of 4: the floor opens, and the discs fall out */
      if (id === "power-of-4" && s.last >= 0 && !FX.still) { clearTimeout(sure); el.board.querySelectorAll(".well .disc").forEach(function (d) { FX.move(d, [{ transform: "none" }, { transform: "translateY(650%)" }], 460, { easing: "cubic-bezier(.5, 0, .9, .5)", delay: Math.random() * 90, fill: "forwards" }); }); air = setTimeout(go, 520); return; }
      if (id === "2048" && s.last !== null && !FX.still) { clearTimeout(sure); el.board.querySelectorAll(".bud").forEach(function (d) { FX.move(d, [{ transform: "none" }, { transform: "translateY(-12%) rotate(" + (Math.random() * 16 - 8) + "deg)", offset: .25 }, { transform: "translateY(460%) rotate(" + (Math.random() * 120 - 60) + "deg)" }], 520, { easing: "cubic-bezier(.5, 0, .9, .6)", delay: Math.random() * 110, fill: "forwards" }); }); air = setTimeout(go, 600); return; }
      return go();
    }
    if (DUO[id]) DUO[id].press(k, s, n);
    else if (id === "2048") {
      if (k === "more" && R.more(s)) { if (s.over) moved(); else { save(); render(); } }
    } else if (id === "sudoku") {
      if (k[0] === "l") { mem.level = k.slice(1); if (!s.over) fresh(); save(); render(); if (!s.over) deal(); return; }
      if (k[0] === "c") { sel = n; return render(); }
      if (k[0] === "n" && sel >= 0) {
        var c = sel, key = q('[data-k="n' + n + '"]'), from = key && mid(key); if (!R.digit(s, c, n)) return; if (s.over) sel = -1; moved(); var b = box("c" + c), p = mid(b), T = FX.still ? 0 : 210;
        if (from) fly(n, from, p, s.last.ok);
        if (!s.last.ok) { FX.move(b, [0, -1, 1, -.7, .5, 0].map(function (v) { return { transform: "translateX(" + v * 7 + "px)", background: "#e2864f" }; }), 420, { easing: "ease-out", delay: T }); return; }
        FX.move(b, [{ color: "transparent", background: "#f3cd8c" }, { color: "transparent", background: "#f3cd8c" }], T);
        FX.move(b, [{ transform: "scale(.8)" }, { transform: "scale(1.22)", offset: .5 }, { transform: "none" }], 340, { delay: T }); FX.burst(p[0], p[1], { n: 9, v: 190, c: ["#e98f58", "#f3cd8c"], s: p[2] * .1, wait: T / 1000 });
        if (s.over) { wave(s.grid.map(function (d, i) { return i; }), c); FX.confetti(); }
        else R.OF[c].forEach(function (u) { if (u.every(function (d) { return s.grid[d]; })) wave(u, c); });
      }
    } else if (id === "minesweeper") {
      if (k[0] === "l") { mem.depth = k.slice(1); if (!s.over) fresh(); save(); render(); if (!s.over) deal(); return; }
      if (k === "o" || k === "p") { flags = k === "p"; return render(); }
      if (k[0] === "c") { sel = n; if (flags && !s.open[n]) mark(s, n); else dig(s, n); }
    } else if (id === "power-of-4") {
      if (k[0] !== "d" || air) return; col = n; if (!R.drop(s, n)) return; moved();
      var y = Math.floor(s.last / 7); FX.move(el.board.firstChild, [{ transform: "none" }, { transform: "translateY(5px)" }, { transform: "translateY(-1px)" }, { transform: "none" }], 260, { delay: (420 + y * 60) * .56, easing: "ease-out" });
      if (s.over) { setTimeout(function () { if (!s.line || id !== "power-of-4") return; FX.confetti([COL[s.turn], "#f3cd8c", "#f3f2ee"]); el.board.querySelectorAll(".line").forEach(function (d) { var m = mid(d); FX.ring(m[0], m[1], m[2] * .9, "#f3cd8c"); }); }, 280 + y * 60); }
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
      var g = q(".player.now .guy"), from = mid(g), at = mid(box(k)); FX.shell(from[0], from[1], at[0], at[1], "#f3cd8c"); FX.burst(from[0], from[1] - from[2] * .4, { n: 9, v: 130, up: true, g: -40, c: ["#f3f2ee", "#c9c6bb"], s: 6 }); FX.move(g, [{ transform: "none" }, { transform: "scale(1.15, .8)" }, { transform: "none" }], 260);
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
  function land(s) { var y = 5; while (y >= 0 && s.cells[y * 7 + col] >= 0) y--; el.board.style.setProperty("--col", col); el.board.style.setProperty("--who", COL[s.turn]); el.board.style.setProperty("--row", s.over ? -2 : y); }
  function over(e) { var b = e.target.closest && e.target.closest(".cols button"); if (b) { col = +b.getAttribute("data-k").slice(1); land(mem.on[id]); } }
  el.board.addEventListener("pointerover", over);
  /* naval battle: the row and the column of the square under the pointer light up */
  el.board.addEventListener("pointerover", function (e) { var b = e.target.closest(".aim"); if (!b) return; var c = +b.getAttribute("data-k").slice(1); el.board.style.setProperty("--ax", c % 10); el.board.style.setProperty("--ay", Math.floor(c / 10)); });
  el.board.addEventListener("focusin", over);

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

  /* ---- the rules, behind the "?". It hops until the rules of this game have been read once ---- */
  var help = q(".help"), ask = q(".ask"), RULES = null;
  ask.addEventListener("click", function () {
    if (!RULES) { KIT.disc = disc; KIT.hull = hull; KIT.FLAG = FLAG; RULES = window.Help(KIT); }
    help.innerHTML = '<div><h2>' + TITLE[id] + "</h2><ul>" + RULES[id].map(function (r) { return "<li>" + r[0] + "<p>" + r[1] + "</p></li>"; }).join("") + '</ul><div class="keys">' + button("ok", "Got it", "go") + "</div></div>";
    help.showModal(); help.scrollTop = 0; mem.read = mem.read || {}; mem.read[id] = 1; save(); ask.classList.remove("new");
  });
  help.addEventListener("click", function (e) { if (e.target === help || e.target.closest("button")) help.close(); });

  /* ---- the keyboard ---- */
  addEventListener("keydown", function (e) {
    if (!id || help.open || e.metaKey || e.ctrlKey || e.altKey) return;
    var go = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], s = mem.on[id], f = document.activeElement, k = (f && f.getAttribute("data-k")) || "", n = +k.slice(1);
    if (DUO[id]) { if (go && k) { e.preventDefault(); DUO[id].go(go, k, n); } }
    else if (id === "2048") {
      var way = { ArrowLeft: 0, ArrowUp: 1, ArrowRight: 2, ArrowDown: 3, a: 0, w: 1, d: 2, s: 3 }[e.key]; if (way === undefined) return; e.preventDefault(); push(way);
    } else if (id === "sudoku" && !s.over) {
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
    clearTimeout(busy); clearTimeout(air); clearTimeout(sure); busy = air = sure = 0; sel = -1; drag = null; lift(); press1 = null; flags = false; ghosts = []; swipe = null; Object.keys(DUO).forEach(function (n) { if (DUO[n].stop) DUO[n].stop(); });
    id = next; list.hidden = !!id; game.hidden = !id; q(".all").hidden = ask.hidden = !id; if (help.open) help.close(); ask.classList.toggle("new", !(mem.read && mem.read[id])); el.cover.hidden = true; root.classList.remove("covered");
    document.title = (id ? TITLE[id] + " · " : "") + "Games · Jeremy Lasne"; scrollTo(0, 0); if (!id) return;
    q(".game h1").textContent = TITLE[id]; game.setAttribute("data-g", id);
    var s = mem.on[id]; if (!s || (id === "sudoku" && !BLANKS[s.level]) || (DUO[id] && DUO[id].old && DUO[id].old(s))) fresh(); /* no level: a grid from before the hard ones */ else if (s.phase === "place") s.cover = true; /* a reload never shows the ships */
    render(); if (DUO[id] && DUO[id].enter) DUO[id].enter(mem.on[id]);
  }
  q(".theme").addEventListener("click", function () { var t = root.getAttribute("data-theme") === "dark" ? "light" : "dark"; root.setAttribute("data-theme", t); try { localStorage.setItem("theme", t); } catch (e) {} });
  /* the eyes follow the pointer, or the last tap */
  var look = null, watch = 0;
  function gaze() {
    watch = 0; if (!look) return;
    document.querySelectorAll(id ? ".player .eye, .cover .eye" : ".pair .eye, .tile .eye").forEach(function (n) { var b = n.getBoundingClientRect(); if (!b.width) return; var x = look[0] - b.left - b.width / 2, y = look[1] - b.top - b.height / 2, d = Math.hypot(x, y) || 1, k = Math.min(1, d / 90) * (n.classList.contains("e2") ? 4 : 11) / d; n.style.translate = (x * k).toFixed(1) + "px " + (y * k).toFixed(1) + "px"; });
  }
  if (!FX.still) ["pointermove", "pointerdown"].forEach(function (t) { addEventListener(t, function (e) { look = [e.clientX, e.clientY]; if (!watch) watch = requestAnimationFrame(gaze); }, { passive: true }); });
  q(".pair").innerHTML = guy(0) + guy(1);
  addEventListener("hashchange", route); route();
})();
