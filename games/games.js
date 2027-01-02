/* /games: the page around the games: the list, the words, the rules behind "?", what is kept. The rules are in rules.js. Thin ice is in duo.js, the bridge in bridge.js, the 5 others in boards.js.
   Each game is a plain object kept in this browser, so a reload goes on where it stopped */
(function () {
  var R = window.Rules, FX = window.FX, root = document.documentElement, q = function (s) { return document.querySelector(s); };
  var NAMES = ["Orange", "Green"], COL = ["#e98f58", "#a9c4b1"], RIM = ["#1f2c4a", "#e98f58"], I = "#131312", G = "#f3cd8c", P = "#f3f2ee", A = "#e98f58", N = "#1f2c4a";
  var TITLE = { sudoku: "Sudoku", minesweeper: "Minesweeper", "2048": "2048", "power-of-4": "Power of 4", "naval-battle": "Naval battle", "thin-ice": "Thin ice", "the-bridge": "The bridge" };
  var list = q(".list"), game = q(".game"), el = { players: q(".players"), say: q(".say"), board: q(".board"), tools: q(".tools"), cover: q(".cover") };
  var id = null;

  /* ---- what is kept ---- */
  var mem = {}; try { mem = JSON.parse(localStorage.getItem("games")) || {}; } catch (e) {}
  mem.on = mem.on || {}; mem.wins = mem.wins || {}; mem.first = mem.first || {};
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
  function winner(s) {
    if (!s.over || s.team) return -1;
    return id === "power-of-4" && !s.line ? -1 : s.turn;
  }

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
  function choose(all, on) { return '<div class="levels" role="group" aria-label="Level">' + Object.keys(all).map(function (n) { return '<button type="button" data-k="l' + n + '" aria-pressed="' + (n === on) + '">' + n + "</button>"; }).join("") + "</div>"; }

  /* the screen that hides a secret from the other player */
  function cover(on, p, big, small) {
    root.classList.toggle("covered", on); el.cover.hidden = !on; if (!on) return false;
    put("cover", guy(p) + "<p>" + big + "</p><p>" + small + "</p>" + button("open", "I am " + NAMES[p], "go")); ["board", "tools", "players", "say"].forEach(function (n) { put(n, ""); }); return true;
  }
  var KIT = { bud: bud, LOOK: LOOK, FLAG: FLAG, el: el, q: q, game: game, mem: mem, NAMES: NAMES, COL: COL, guy: guy, eyes: eyes, say: say, put: put, button: button, count: count, choose: choose, cover: cover, wins: wins, save: save,
    id: function () { return id; }, state: function () { return mem.on[id]; }, fresh: function () { fresh(); }, render: function () { render(); }, moved: function () { moved(); } }, DUO = Object.assign(window.Duo(KIT), window.Bridge(KIT), window.Boards(KIT));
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

  /* ---- a game starts, goes on, ends ---- */
  function fresh() {
    var f = mem.first[id] || 0;
    mem.on[id] = DUO[id].fresh(f); save();
  }
  function render() { if (id) DUO[id].draw(mem.on[id]); }
  /* after each move. In a game for two, the other player opens the next one */
  function moved() { var s = mem.on[id], solo = id === "sudoku" || id === "minesweeper" || id === "2048", w = solo ? -1 : winner(s);
    if (s.over && solo) { if (id === "sudoku") mem.solved = (mem.solved || 0) + 1; else if (id === "minesweeper" && s.won) mem.nights = (mem.nights || 0) + 1; } else if (s.over) { if (w >= 0) wins()[w]++; mem.first[id] = 1 - (mem.first[id] || 0); } save(); render(); }

  game.addEventListener("click", function (e) { var b = e.target.closest("[data-k]"), k = b && b.getAttribute("data-k"); if (b && !b.disabled) DUO[id].press(k, mem.on[id], +k.slice(1)); });

  /* ---- the rules, behind the "?". It hops until the rules of this game have been read once ---- */
  var help = q(".help"), ask = q(".ask"), RULES = null;
  ask.addEventListener("click", function () {
    if (!RULES) { KIT.disc = disc; KIT.hull = hull; RULES = window.Help(KIT); }
    help.innerHTML = '<div><h2>' + TITLE[id] + "</h2><ul>" + RULES[id].map(function (r) { return "<li>" + r[0] + "<p>" + r[1] + "</p></li>"; }).join("") + '</ul><div class="keys">' + button("ok", "Got it", "go") + "</div></div>";
    help.showModal(); help.scrollTop = 0; mem.read = mem.read || {}; mem.read[id] = 1; save(); ask.classList.remove("new");
  });
  help.addEventListener("click", function (e) { if (e.target === help || e.target.closest("button")) help.close(); });

  /* ---- the keyboard ---- */
  addEventListener("keydown", function (e) {
    if (!id || help.open || e.metaKey || e.ctrlKey || e.altKey) return;
    if (DUO[id].key && DUO[id].key(e)) return;
    var go = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], f = document.activeElement, k = (f && f.getAttribute("data-k")) || ""; if (go && k) { e.preventDefault(); DUO[id].go(go, k, +k.slice(1)); }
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
    Object.keys(DUO).forEach(function (n) { if (DUO[n].stop) DUO[n].stop(); });
    id = next; list.hidden = !!id; game.hidden = !id; q(".all").hidden = ask.hidden = !id; if (help.open) help.close(); ask.classList.toggle("new", !(mem.read && mem.read[id])); el.cover.hidden = true; root.classList.remove("covered");
    document.title = (id ? TITLE[id] + " · " : "") + "Games · Jeremy Lasne"; scrollTo(0, 0); if (!id) return;
    q(".game h1").textContent = TITLE[id]; game.setAttribute("data-g", id);
    var s = mem.on[id]; if (!s || (DUO[id].old && DUO[id].old(s))) fresh(); else if (s.phase === "place") s.cover = true; /* a reload never shows the ships */
    render(); if (DUO[id] && DUO[id].enter) DUO[id].enter(mem.on[id]);
  }
  /* the words or the buttons take more or less room (a translation, a longer name): the world goes back between them */
  if (window.ResizeObserver) { var room = new ResizeObserver(function () { dispatchEvent(new Event("room")); }); room.observe(el.say); room.observe(el.tools); room.observe(game); }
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
