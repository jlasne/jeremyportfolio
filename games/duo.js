/* /games: three more games for two on one screen: thin ice, sprouts and ghosts. rules.js holds the rules, games.js the page around them.
   window.Duo gets the tools of games.js (K) and gives back one object for each game:
   fresh starts it, draw writes it, press takes a tap, go an arrow key, stop puts away what was under way */
window.Duo = function (K) {
  var R = window.Rules, FX = window.FX, el = K.el, NAMES = K.NAMES, COL = K.COL, I = "#131312", G = "#f3cd8c", P = "#f3f2ee";
  function at(x, y) { return "--x:" + x + ";--y:" + y; }
  function piece(k) { return el.board.querySelector('[data-i="' + k + '"]'); }
  function buzz(t) { if (navigator.vibrate) try { navigator.vibrate(t); } catch (e) {} }
  /* a piece that has a new place jumps there from the old one: from is where its middle was */
  function jump(n, from, up, ms) {
    var m = K.mid(n), x = from[0] - m[0], y = from[1] - m[1];
    FX.move(n, [{ transform: "translate(" + x + "px, " + y + "px) scale(1.12, .82)", zIndex: 3 }, { transform: "translate(" + x * .5 + "px, " + (y * .5 - up) + "px) scale(.94, 1.1)", zIndex: 3, offset: .45 }, { transform: "scale(1.14, .84)", zIndex: 3, offset: .82 }, { transform: "none", zIndex: 3 }], ms, { easing: "ease-in-out" });
  }
  /* a copy of a piece, above the page, that plays once and goes */
  function copy(n, frames, ms, more) {
    if (FX.still) return; var r = n.getBoundingClientRect(), c = n.cloneNode(true); c.removeAttribute("data-k"); c.removeAttribute("data-i"); c.setAttribute("aria-hidden", "true"); c.tabIndex = -1; c.classList.add("copy");
    c.style.cssText += ";left:" + r.left + "px;top:" + r.top + "px;width:" + r.width + "px;height:" + r.height + "px"; K.game.appendChild(c);
    var a = c.animate(frames, Object.assign({ duration: ms, easing: "ease-in", fill: "both" }, more)), end = function () { c.remove(); }; a.onfinish = end; a.oncancel = end;
  }
  function focus(k) { var n = K.box(k); if (n) n.focus({ preventScroll: true }); }
  function wins(p) { return K.count(K.wins()[p], "win"); }

  /* ================ thin ice ================ */
  var ice = {
    fresh: function (f) { return R.thin(f); },
    draw: function (s) {
      var can = s.over || s.step === "break" ? [] : R.steps(s, s.turn), brk = !s.over && s.step === "break", l = s.last, h, c, lost = s.over ? 1 - s.turn : -1;
      K.players(s, s.turn, wins);
      if (s.over) K.verdict(s, NAMES[lost] + " has nowhere to go");
      else if (brk) K.say("Now break the ice", "Tap any square with nobody on it.");
      else K.say(NAMES[s.turn] + ", your turn", l ? "Move one step. Then you break a square." : "Move one step, then break a square. The first one stuck falls in.");
      h = '<div class="ice' + (brk ? " smash" : "") + (s.over ? " over" : "") + '" style="--n:7"><b class="swell"></b><div class="in">';
      for (c = 0; c < 49; c++) {
        var who = s.at.indexOf(c), up = s.ice[c] && !(who >= 0 && who === lost), ok = can.indexOf(c) >= 0 || (brk && s.ice[c] && who < 0), what = who >= 0 ? NAMES[who] : s.ice[c] ? "ice" : "water";
        h += '<button type="button" class="floe' + (up ? "" : " gone") + (can.indexOf(c) >= 0 ? " can" : "") + (!up && who < 0 && (c * 5 + 2) % 7 === 0 ? " fish" : "") + '" data-k="c' + c + '"' + (ok ? "" : ' aria-disabled="true"') + ' style="--d:' + -(c * .37 % 4).toFixed(2) + 's" aria-label="Row ' + (Math.floor(c / 7) + 1) + ", column " + (c % 7 + 1) + ", " + what + '">' + (!up && who < 0 && (c * 5 + 2) % 7 === 0 ? FISH : "") + "</button>";
      }
      [0, 1].forEach(function (p) { h += '<div class="pawn' + (!s.over && s.turn === p ? " on" : "") + (lost === p ? " wet" : "") + '" data-i="p' + p + '" style="' + at(s.at[p] % 7, Math.floor(s.at[p] / 7)) + '">' + K.guy(p, !s.over ? "" : lost === p ? "lost" : "won") + (lost === p ? RINGS : "") + "</div>"; });
      K.put("board", h + "</div></div>"); K.again(s, !!l);
    },
    press: function (k, s, n) {
      if (k[0] !== "c" || s.over || K.blocked()) return;
      if (s.step === "move") {
        var p = s.turn, m = K.mid(piece("p" + p)); if (!R.step(s, n)) return FX.shake(K.box(k), 3);
        K.moved(); jump(piece("p" + p), m, m[2] * .7, 380); FX.move(K.box(k), [{ transform: "none" }, { transform: "none", offset: .4 }, { transform: "translateY(6%) scale(.93)", offset: .6 }, { transform: "none" }], 620); return;
      }
      if (!s.ice[n] || s.at.indexOf(n) >= 0) return FX.shake(K.box(k), 3);
      if (FX.still) { R.smash(s, n); return K.moved(); }
      /* a snowball flies from the player, and the ice gives way under it */
      var g = piece("p" + s.turn), from = K.mid(g), to = K.mid(K.box(k)); FX.shell(from[0], from[1], to[0], to[1], P); FX.move(g.firstChild, [{ transform: "none" }, { transform: "rotate(-9deg) scale(1.1, .88)" }, { transform: "none" }], 280);
      K.wait(function () { hole(s, n); }, 370);
    },
    go: function (d, k, n) { if (k[0] === "c") focus("c" + ((n % 7 + d[0] + 7) % 7 + 7 * ((Math.floor(n / 7) + d[1] + 7) % 7))); }
  };
  var FISH = '<svg viewBox="0 0 60 40" aria-hidden="true"><path d="M8 20L-4 9V31Z" fill="#b95f2c"/><ellipse cx="28" cy="20" rx="23" ry="14" fill="#e98f58"/><circle cx="39" cy="17" r="6.5" fill="#f3cd8c" stroke="#1f2c4a" stroke-width="2.5"/><circle cx="40" cy="17" r="2.4" fill="#131312"/></svg>';
  var RINGS = '<svg class="rings" viewBox="0 0 100 40" aria-hidden="true"><path d="M4 16Q16 4 28 16T52 16T76 16T100 16V40H0V20Z" fill="#33436a"/><path d="M4 16Q16 4 28 16T52 16T76 16T98 16" fill="none" stroke="#8794b5" stroke-width="4" stroke-linecap="round"/></svg>';
  var PART = ["polygon(0 0, 58% 0, 46% 52%, 0 40%)", "polygon(58% 0, 100% 0, 100% 62%, 46% 52%)", "polygon(0 40%, 46% 52%, 38% 100%, 0 100%)", "polygon(46% 52%, 100% 62%, 100% 100%, 38% 100%)"], OFF = [[-1, -1], [1, -.8], [-.8, 1], [1, 1]];
  /* a square breaks in four, and each part tips over and sinks */
  function crack(n, wait) {
    var u = K.mid(n)[2]; PART.forEach(function (clip, i) {
      n.style.clipPath = clip; copy(n, [{ transform: "none", opacity: 1 }, { transform: "translate(" + OFF[i][0] * u * .1 + "px, " + OFF[i][1] * u * .1 + "px) rotate(" + OFF[i][0] * 9 + "deg)", opacity: 1, offset: .35 }, { transform: "translate(" + OFF[i][0] * u * .16 + "px, " + (OFF[i][1] * u * .1 + u * .12) + "px) rotate(" + OFF[i][0] * 24 + "deg) scale(.55)", opacity: 0 }], 780, { delay: wait || 0, fill: "forwards" });
    }); n.style.clipPath = "";
  }
  function splash(p, u, wait) { FX.ring(p[0], p[1], u * .8, "#8794b5", wait); FX.ring(p[0], p[1], u * 1.25, "#5d6f9a", wait + .13); FX.burst(p[0], p[1], { n: 16, v: 240, up: true, c: ["#dbe6ec", "#8fa3d1", "#f3f2ee"], s: u * .1, wait: wait }); }
  function hole(s, n) {
    var b = K.box("c" + n), p = K.mid(b), u = p[2]; crack(b); R.smash(s, n); buzz(20);
    if (s.over) crack(K.box("c" + s.at[1 - s.turn]), 420); K.moved(); splash(p, u, 0);
    /* the ice around it rocks */
    el.board.querySelectorAll(".floe:not(.gone)").forEach(function (f) { var m = K.mid(f), d = Math.hypot(m[0] - p[0], m[1] - p[1]) / u; if (d < 3) FX.move(f, [{ transform: "none" }, { transform: "translate(" + (m[0] - p[0]) / d * .07 + "px, " + (m[1] - p[1]) / d * .07 + "px) rotate(" + (m[0] > p[0] ? 4 : -4) / d + "deg)" }, { transform: "none" }], 420, { delay: d * 60, easing: "ease-out" }); });
    if (!s.over) return;
    var w = piece("p" + (1 - s.turn)), q = K.mid(w); FX.move(w, [{ transform: "translateY(-14%)" }, { transform: "translateY(-14%)", offset: .4 }, { transform: "translateY(-46%) scale(.94, 1.1)", offset: .6 }, { transform: "translateY(26%) scale(1.05, .9)", offset: .82 }, { transform: "none" }], 1050, { easing: "ease-in-out" });
    splash([q[0], q[1] + u * .2], u * 1.2, .82); setTimeout(function () { if (K.id() === "thin-ice" && s.over) { buzz([30, 40, 60]); FX.confetti([COL[s.turn], G, P]); } }, FX.still ? 0 : 900);
  }

  /* ================ sprouts ================ */
  var from = -1, pen = null, swallow = 0, AMOUNT = { "2 dots": 2, "3 dots": 3, "4 dots": 4 };
  /* smooth, through the middle of each pair of points */
  function curve(p) { var d = "M" + p[0][0] + " " + p[0][1], i, step = Math.max(1, Math.min(4, Math.floor(p.length / 6))), q = p.filter(function (o, i) { return i % step === 0 || i === p.length - 1; }); for (i = 1; i < q.length - 1; i++) d += "Q" + q[i][0] + " " + q[i][1] + " " + ((q[i][0] + q[i + 1][0]) / 2).toFixed(1) + " " + ((q[i][1] + q[i + 1][1]) / 2).toFixed(1); return d + "L" + q[q.length - 1][0] + " " + q[q.length - 1][1]; }
  var LEAF = "M0 0C-15-9-14-30 0-42C14-30 15-9 0 0Z", TILT = { 3: [-44, 0, 44], 2: [-26, 26], 1: [8] };
  /* a dot: a head with glasses. It has a leaf for each line it can still take, and sleeps when it has none */
  function sprout(d, i) {
    var left = 3 - d.n, c = d.p < 0 ? P : COL[d.p];
    return '<div class="germ' + (left ? "" : " full") + (i === from ? " sel" : "") + '" data-i="g' + i + '" style="' + at(d.x / 10, d.y / 10) + ";--d:" + -(i * .73 % 3.4).toFixed(2) + 's"><svg viewBox="-100 -150 200 250" aria-hidden="true">' + (TILT[left] || []).map(function (a) { return '<path data-i="l' + a + '" d="' + LEAF + '" transform="translate(' + a * .9 + " " + (-78 + Math.abs(a) * .3) + ") rotate(" + a + ') scale(1.5)" fill="#cfe0a4" stroke="#1f2c4a" stroke-width="3"/>'; }).join("") + '<circle r="86" fill="' + c + '"/><g transform="translate(0 -4)">' + K.eyes(d.p === 0 ? 0 : 1, left ? "" : "lost") + "</g></svg></div>";
  }
  var WHY = { full: "This dot has its 3 lines", touch: "The line touched something", short: "Draw a line to a dot", room: "Leave room for the new dot", none: "No way from there to here" };
  var germs = {
    fresh: function (f) { from = -1; pen = null; return R.sprouts(f, AMOUNT[K.mem.dots] || 3); },
    draw: function (s) {
      var h, big = NAMES[s.turn] + ", draw a line";
      K.players(s, s.turn, wins);
      if (s.over) K.verdict(s, "No line left to draw, after " + K.count(s.lines.length, "line"));
      else if (from >= 0) K.say("Now a second dot", "Or tap the same one again, for a loop.");
      else K.say(big, s.last === null ? "From a dot to a dot, and never across a line. 3 lines to a dot. The last to draw wins." : "Drag from dot to dot, or tap both. A leaf is a line a dot can still take.");
      h = '<div class="garden' + (s.over ? " over" : "") + '"><svg class="web" viewBox="0 0 1000 1000" aria-hidden="true">' + s.lines.map(function (l, i) { var d = curve(l.pts.slice(0, l.at + 1)) + curve(l.pts.slice(l.at)).replace(/^M[^QL]*/, ""); return '<g data-i="l' + i + '"><path d="' + d + '" stroke="#141d35" stroke-width="19"/><path d="' + d + '" stroke="' + COL[l.p] + '" stroke-width="11" pathLength="1"/></g>'; }).join("") + '<path data-i="pen" class="pen" stroke="' + COL[s.turn] + '" stroke-width="11"/></svg>' + s.dots.map(sprout).join("");
      if (!s.over) s.dots.forEach(function (d, i) { h += '<button type="button" class="tap" data-k="g' + i + '" style="' + at(d.x / 10, d.y / 10) + '"' + (d.n > 2 ? ' aria-disabled="true"' : "") + (i === from ? ' aria-pressed="true"' : "") + ' aria-label="Dot ' + (i + 1) + ", " + K.count(3 - d.n, "line") + ' left"></button>'; });
      K.put("board", h + "</div>"); K.again(s, s.last !== null, s.last === null || s.over ? K.choose(AMOUNT, K.mem.dots || "3 dots") : "");
    },
    press: function (k, s, n) {
      if (k[0] === "l") { K.mem.dots = k.slice(1); if (!s.over) K.fresh(); K.save(); K.render(); return hatch(); }
      if (k[0] !== "g" || s.over || Date.now() < swallow) return;
      if (s.dots[n].n > 2) return no("full", n);
      if (from < 0) { from = n; K.render(); return FX.move(piece("g" + n).firstChild, [{ transform: "none" }, { transform: "scale(1.25)" }, { transform: "none" }], 300); }
      var a = from, r = R.route(s, a, n); from = -1; if (!r) return no(a === n && !R.lives(s, a, a) ? "full" : "none", n); draw(s, a, n, r, true);
    },
    go: function (d, k, n) {
      if (k[0] !== "g") return; var s = K.state(), o = s.dots[n], best = -1, far = 1e9;
      s.dots.forEach(function (e, i) { var x = e.x - o.x, y = e.y - o.y, on = x * d[0] + y * d[1], off = Math.abs(x * d[1]) + Math.abs(y * d[0]); if (i !== n && on > 0 && on + off * 2 < far) { far = on + off * 2; best = i; } }); if (best >= 0) focus("g" + best);
    },
    stop: function () { from = -1; pen = null; }
  };
  function hatch() { el.board.querySelectorAll(".germ").forEach(function (n, i) { FX.move(n.firstChild, [{ transform: "translateY(60%) scale(0)" }, { transform: "translateY(-14%) scale(1.15)", offset: .6 }, { transform: "none" }], 480, { delay: i * 90, fill: "backwards" }); }); }
  function no(why, n, p) {
    from = -1; K.render(); K.say(WHY[why], NAMES[K.state().turn] + ", try another line."); buzz(25);
    if (n >= 0) FX.shake(piece("g" + n).firstChild, 5); else FX.shake(el.board.firstChild, 4);
    if (p) { var r = el.board.getBoundingClientRect(), X = r.left + p[0] * r.width / 1000, Y = r.top + p[1] * r.height / 1000; FX.ring(X, Y, 26, "#e2574f"); FX.burst(X, Y, { n: 9, v: 150, c: ["#e2574f", G], s: 4 }); }
  }
  /* the line is there: it grows, both dots nod, and the new one hatches on it */
  function draw(s, a, b, r, slow) {
    var who = s.turn, was = s.dots.map(function (d) { return d.n; }); if (!R.grow(s, a, b, r)) return; K.moved(); buzz(12);
    var g = piece("l" + (s.lines.length - 1)), born = piece("g" + s.last), T = FX.still ? 0 : slow ? 520 : 60, p = K.mid(born);
    if (slow && !FX.still) { g.lastChild.setAttribute("stroke-dasharray", "1"); var m = g.lastChild.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: T, easing: "ease-in-out" }); m.onfinish = m.oncancel = function () { g.lastChild.removeAttribute("stroke-dasharray"); }; FX.move(g.firstChild, [{ opacity: 0 }, { opacity: 1 }], T); }
    else FX.move(g.lastChild, [{ strokeWidth: 26 }, { strokeWidth: 11 }], 420);
    FX.move(born.firstChild, [{ transform: "scale(0) rotate(-40deg)" }, { transform: "scale(1.35) rotate(8deg)", offset: .55 }, { transform: "none" }], 520, { delay: T, fill: "backwards" });
    FX.burst(p[0], p[1], { n: 12, v: 170, c: [COL[who], "#cfe0a4", G], s: 4.5, wait: T / 1000 + .1 }); FX.ring(p[0], p[1], p[2] * 1.1, COL[who], T / 1000 + .1);
    [a, b].forEach(function (i) { FX.move(piece("g" + i).firstChild, s.dots[i].n > 2 && was[i] < 3 ? [{ transform: "none" }, { transform: "scale(1.2, .8)" }, { transform: "scale(.9, 1.1)" }, { transform: "none" }] : [{ transform: "none" }, { transform: "translateY(-16%)" }, { transform: "none" }], 460, { delay: T }); });
    if (s.over) setTimeout(function () { if (K.id() === "sprouts" && s.over) FX.confetti([COL[s.turn], "#cfe0a4", G]); }, T + 350);
  }
  /* the finger draws. It starts on a dot, and the line stops by itself when it meets another */
  function where(e) { var r = el.board.firstChild.getBoundingClientRect(); return [(e.clientX - r.left) * 1000 / r.width, (e.clientY - r.top) * 1000 / r.height, 1000 / r.width]; }
  function nearest(s, p, reach) { var best = -1, d = reach; s.dots.forEach(function (o, i) { var f = Math.hypot(o.x - p[0], o.y - p[1]); if (f < d) { d = f; best = i; } }); return best; }
  el.board.addEventListener("pointerdown", function (e) {
    if (K.id() !== "sprouts" || e.button || !e.isPrimary) return; var s = K.state(), p = where(e), n = s.over ? -1 : nearest(s, p, Math.max(60, 26 * p[2]));
    pen = n < 0 ? null : { a: n, p: e.pointerId, pts: [[s.dots[n].x, s.dots[n].y]], out: false, x: e.clientX, y: e.clientY };
  });
  function hot(i) { el.board.querySelectorAll(".germ.hot").forEach(function (n) { n.classList.remove("hot"); }); if (i >= 0) piece("g" + i).classList.add("hot"); }
  addEventListener("pointermove", function (e) {
    if (!pen || e.pointerId !== pen.p || K.id() !== "sprouts") return; if (!pen.out && Math.hypot(e.clientX - pen.x, e.clientY - pen.y) < 9) return;
    var s = K.state(), A = s.dots[pen.a], path = el.board.querySelector(".pen"), fail;
    if (!pen.out) { pen.out = true; if (from >= 0) { from = -1; K.render(); path = el.board.querySelector(".pen"); } if (A.n > 2) { var a = pen.a; pen = null; swallow = Date.now() + 400; return no("full", a); } piece("g" + pen.a).classList.add("hot"); }
    (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e]).forEach(function (v) {
      var p = where(v), q, n, i, m; if (fail) return; q = pen.pts[pen.pts.length - 1]; n = Math.max(1, Math.ceil(Math.hypot(p[0] - q[0], p[1] - q[1]) / 6));
      for (i = 1; i <= n && !fail; i++) { m = [q[0] + (p[0] - q[0]) * i / n, q[1] + (p[1] - q[1]) * i / n]; if (nearest(s, m, R.DISC + 14) < 0 && R.touches(s, m, 7)) fail = m; }
      if (!fail) pen.pts.push([p[0], p[1]]);
    });
    if (fail) { pen = null; hot(-1); swallow = Date.now() + 400; path.removeAttribute("d"); return no("touch", -1, fail); }
    var end = nearest(s, pen.pts[pen.pts.length - 1], 70); hot(end >= 0 && s.dots[end].n < 3 ? end : pen.a); path.setAttribute("d", "M" + pen.pts.map(function (p) { return p[0].toFixed(1) + " " + p[1].toFixed(1); }).join("L"));
  });
  function up(e) {
    if (!pen || e.pointerId !== pen.p) return; var d = pen, path = el.board.querySelector(".pen"); pen = null; if (!d.out || K.id() !== "sprouts") return;
    swallow = Date.now() + 400; hot(-1); if (path) path.removeAttribute("d"); if (e.type === "pointercancel") return;
    var s = K.state(), b = nearest(s, d.pts[d.pts.length - 1], 80); if (b < 0) return no("short", -1);
    var r = R.trace(s, d.a, b, d.pts); if (r.pts) draw(s, d.a, b, r, false); else no(r.why, r.at || r.why === "room" ? -1 : b, r.at);
  }
  addEventListener("pointerup", up); addEventListener("pointercancel", up);

  /* ================ ghosts ================ */
  var pick = -1, peek = false, WHYS = { out: "A kind ghost got out", kind: "4 kind ghosts caught" };
  var SHEET = "M-64 80V-4A64 64 0 0 1 64-4V80Q53 94 43 80Q32 62 21 80Q11 94 0 80Q-11 62-21 80Q-32 94-43 80Q-53 62-64 80Z";
  /* know: 1 kind, 0 mean, -1 hidden */
  function ghost(p, know, mood) {
    return '<svg class="boo" viewBox="-86 -112 172 200" aria-hidden="true"><path d="' + SHEET + '" fill="' + COL[p] + '"/>' +
      (know === 1 ? '<ellipse cy="-90" rx="36" ry="11" fill="none" stroke="' + G + '" stroke-width="9"/><path d="M0 60C-30 40-24 20-10 22Q-3 23 0 30Q3 23 10 22C24 20 30 40 0 60Z" fill="' + P + '"/>' : know === 0 ? '<path d="M-52-44Q-66-74-50-100Q-40-72-22-62ZM52-44Q66-74 50-100Q40-72 22-62Z" fill="' + I + '"/><path d="M-30 34H30L20 52L10 36L0 52L-10 36L-20 52Z" fill="' + I + '" stroke="' + I + '" stroke-width="5" stroke-linejoin="round"/>' : "") +
      '<g transform="translate(0 -10) scale(.94)">' + K.eyes(p, mood || "") + (know === 0 ? '<path d="M-66-36L-20-22M66-36L20-22" stroke="' + I + '" stroke-width="9" stroke-linecap="round"/>' : "") + "</g></svg>";
  }
  function bag(s, p) { return s.g.filter(function (o) { return o.p !== p && o.c === -1; }).sort(function (a, b) { return b.k - a.k; }).map(function (o) { return ghost(o.p, o.k); }).join(""); }
  function told(s) { var l = s.last; if (!l) return "Get one kind ghost out by a far corner. Or make " + NAMES[1 - s.turn] + " catch your 4 mean ones."; return l.prey < 0 ? NAMES[l.who] + " moved. Your doors are the 2 corners with your colour." : NAMES[l.who] + " caught a " + (s.g[l.prey].k ? "kind" : "mean") + " ghost."; }
  var ghosts = {
    fresh: function (f) { pick = -1; peek = false; return R.haunt(f); },
    draw: function (s) {
      var place = s.phase === "place", me = place ? s.placing : s.turn, h, c, can = pick >= 0 && !place ? R.floats(s, pick) : [];
      if (K.cover(place && s.cover, me, NAMES[me] + " hides 8 ghosts", NAMES[1 - me] + ", look away.")) return;
      if (place) { K.players(s, me, function (p) { return p === me ? "Hides the ghosts" : p === s.first ? "Ready" : "Looks away"; }); K.say(NAMES[me] + ", hide your ghosts", "4 are kind, with a halo. 4 are mean, with horns. Tap two to swap them."); }
      else {
        K.players(s, me, function (p) { return wins(p) + '<i class="bag" role="img" aria-label="Caught ' + R.caught(s, 1 - p, 1) + " kind, " + R.caught(s, 1 - p, 0) + ' mean">' + bag(s, p) + "</i>"; });
        if (s.over) K.verdict(s, s.why === "mean" ? NAMES[1 - s.turn] + " caught the 4 mean ghosts" : WHYS[s.why]); else K.say(NAMES[me] + (pick < 0 ? ", move a ghost" : ", where to?"), told(s));
      }
      h = '<div class="manor' + (s.over ? " over" : "") + '" style="--n:6"><div class="in">';
      for (c = 0; c < 36; c++) {
        var n = R.on(s, c), o = s.g[n], door = R.DOORS[0].indexOf(c) >= 0 ? 0 : R.DOORS[1].indexOf(c) >= 0 ? 1 : -1, seen = o && (s.over || (o.p === me && (place || peek))), name = !o || (place && o.p !== me) ? "empty" : NAMES[o.p] + (seen ? o.k ? ", kind" : ", mean" : "") + " ghost";
        h += '<button type="button" class="room' + ((c + Math.floor(c / 6)) % 2 ? " odd" : "") + (door >= 0 ? " door d" + door : "") + (can.indexOf(c) >= 0 ? o ? " can prey" : " can" : "") + (pick >= 0 && s.g[pick].c === c ? " sel" : "") + (s.last && !place && (s.last.from === c || s.last.to === c) ? " was" : "") + '" data-k="c' + c + '" aria-label="Row ' + (Math.floor(c / 6) + 1) + ", column " + (c % 6 + 1) + (door >= 0 ? ", door of " + NAMES[door] : "") + ", " + name + '">' + (door >= 0 ? '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 76V28M30 46L50 26L70 46" fill="none" stroke="' + COL[door] + '" stroke-width="11" stroke-linecap="round" stroke-linejoin="round" transform="rotate(' + [-45, 45, 225, 135][[0, 5, 30, 35].indexOf(c)] + ' 50 50)"/></svg>' : "") + "</button>";
      }
      s.g.forEach(function (o, i) {
        if (o.c < 0 || (place && o.p !== me)) return; var know = s.over || (o.p === me && (place || peek)) ? o.k : -1;
        h += '<div class="pawn' + (i === pick ? " sel" : "") + (know >= 0 && !s.over ? " open" : "") + '" data-i="b' + i + '" style="' + at(o.c % 6, Math.floor(o.c / 6)) + ";--d:" + -(i * .61 % 3).toFixed(2) + 's">' + ghost(o.p, know, s.over ? s.turn === o.p ? "won" : "lost" : "") + "</div>";
      });
      K.put("board", h + "</div></div>");
      if (place) return K.put("tools", '<div class="keys">' + K.button("ready", "Ready", "go") + K.button("mix", "Shuffle") + "</div>");
      K.again(s, !!s.last, s.over ? "" : '<div class="pad mode peek">' + (R.atDoor(s, pick) ? K.button("leave", "Leave the house") : "") + '<button type="button" data-k="peek" aria-pressed="' + peek + '">Hold to see your ghosts</button></div>');
    },
    press: function (k, s, n) {
      if (k === "open") { s.cover = false; K.save(); K.render(); return rise(s); }
      if (k === "mix") { var kin = R.hidden(); s.g.filter(function (o) { return o.p === s.placing; }).forEach(function (o, i) { o.k = kin[i]; }); pick = -1; K.save(); K.render(); return rise(s); }
      if (k === "ready") { pick = -1; if (s.placing === s.first) { s.placing = 1 - s.first; s.cover = true; } else s.phase = "play"; K.save(); K.render(); scrollTo(0, 0); return; }
      if (k === "leave") return leave(s);
      if (k[0] !== "c" || s.over) return;
      var i = R.on(s, n), o = s.g[i], me = s.phase === "place" ? s.placing : s.turn;
      if (s.phase === "place") {
        if (!o || o.p !== me) return; if (pick < 0 || pick === i) { pick = pick === i ? -1 : i; return K.render(); }
        var a = pick, A = K.mid(piece("b" + a)), B = K.mid(piece("b" + i)); pick = -1; var c = s.g[a].c; s.g[a].c = o.c; o.c = c; K.save(); K.render(); jump(piece("b" + a), A, 24, 380); jump(piece("b" + i), B, -10, 380); return;
      }
      if (o && o.p === me) { pick = pick === i ? -1 : i; K.render(); if (pick >= 0) FX.move(piece("b" + i).firstChild, [{ transform: "none" }, { transform: "translateY(-14%) scale(1.08)" }, { transform: "none" }], 320); return; }
      if (pick < 0) return FX.shake(K.box(k), 3); drift(s, n);
    },
    go: function (d, k, n) { if (k[0] === "c") focus("c" + ((n % 6 + d[0] + 6) % 6 + 6 * ((Math.floor(n / 6) + d[1] + 6) % 6))); },
    stop: function () { pick = -1; peek = false; }
  };
  function rise(s) { s.g.forEach(function (o, i) { var n = piece("b" + i); if (n) FX.move(n.firstChild, [{ transform: "translateY(40%) scale(.4)", opacity: 0 }, { transform: "translateY(-10%) scale(1.08)", opacity: 1, offset: .6 }, { transform: "none", opacity: 1 }], 460, { delay: (i % 8) * 35, fill: "backwards" }); }); }
  function drift(s, c) {
    var i = pick, n = piece("b" + i), from = K.mid(n), i2 = R.on(s, c), prey = i2 >= 0 ? piece("b" + i2) : null, spot = K.mid(K.box("c" + c)), u = spot[2], who = s.turn;
    if (R.floats(s, i).indexOf(c) < 0) return FX.shake(K.box("c" + c), 3); peek = false;
    /* caught: it shows its true face, and floats to the one who has it */
    if (prey && !FX.still) { prey.innerHTML = ghost(s.g[i2].p, s.g[i2].k, "lost"); var to = K.mid(K.q(".player:nth-child(" + (who + 1) + ")")); copy(prey, [{ transform: "none", opacity: 1 }, { transform: "translateY(" + -u * .7 + "px) scale(1.7)", opacity: 1, offset: .3, easing: "ease-out" }, { transform: "translateY(" + -u * .7 + "px) scale(1.7)", opacity: 1, offset: .62 }, { transform: "translate(" + (to[0] - spot[0]) + "px, " + (to[1] - spot[1]) + "px) scale(.4)", opacity: 0 }], 1500, { easing: "ease-in-out" }); }
    pick = -1; R.drift(s, i, c); K.moved(); n = piece("b" + i); var x = from[0] - K.mid(n)[0], y = from[1] - K.mid(n)[1];
    FX.move(n, [{ transform: "translate(" + x + "px, " + y + "px)", zIndex: 3 }, { transform: "translate(" + x * .4 + "px, " + (y * .4 - u * .18) + "px) rotate(" + (x > 0 ? 9 : x < 0 ? -9 : 0) + "deg)", zIndex: 3, offset: .5 }, { transform: "none", zIndex: 3 }], 420, { easing: "ease-in-out" });
    FX.burst(from[0], from[1], { n: 7, v: 70, g: -60, c: [COL[who], "#46567c"], s: u * .07 });
    if (prey) { buzz([20, 30, 20]); FX.ring(spot[0], spot[1], u, G, .2); FX.burst(spot[0], spot[1], { n: 20, v: 260, g: -40, c: [COL[1 - who], G, P], s: u * .1, wait: .2 }); }
    if (s.over) party(s);
  }
  function party(s) { setTimeout(function () { if (K.id() === "ghosts" && s.over) FX.confetti([COL[s.turn], G, P]); }, FX.still ? 0 : 700); }
  function leave(s) {
    var i = pick, o = s.g[i], n = piece("b" + i); if (!R.atDoor(s, i)) return; if (!o.k) { K.say("The door stays shut", "Only a kind ghost can leave the house."); return FX.shake(n, 6); }
    var c = o.c, u = K.mid(n)[2], dx = c % 6 ? 1 : -1, dy = c < 6 ? -1 : 1; n.innerHTML = ghost(o.p, 1, "won"); peek = false;
    copy(n, [{ transform: "none", opacity: 1 }, { transform: "translate(" + -dx * u * .2 + "px, " + -dy * u * .2 + "px) scale(1.1, .9)", opacity: 1, offset: .2 }, { transform: "translate(" + dx * u * 1.1 + "px, " + dy * u * 1.1 + "px) scale(1.5) rotate(" + dx * 14 + "deg)", opacity: 1, offset: .7 }, { transform: "translate(" + dx * u * 2 + "px, " + dy * u * 2.2 + "px) scale(1.7)", opacity: 0 }], 1300, { easing: "ease-in-out" });
    pick = -1; if (R.leave(s, i)) { K.moved(); buzz([30, 40, 60]); party(s); }
  }
  /* the faces show only while the button is held */
  function see(v) { if (peek === v || K.id() !== "ghosts") return; peek = v; K.render(); if (v) el.board.querySelectorAll(".pawn.open .boo").forEach(function (n) { FX.move(n, [{ transform: "scaleX(.1)" }, { transform: "none" }], 240); }); }
  function held(e) { var b = e.target.closest && e.target.closest('[data-k="peek"]'); return !!b; }
  el.tools.addEventListener("pointerdown", function (e) { if (held(e) && !e.button) see(true); });
  el.tools.addEventListener("contextmenu", function (e) { if (held(e)) e.preventDefault(); });
  el.tools.addEventListener("keydown", function (e) { if (held(e) && (e.key === " " || e.key === "Enter")) { e.preventDefault(); if (!e.repeat) see(true); } });
  ["pointerup", "pointercancel", "blur", "keyup"].forEach(function (t) { addEventListener(t, function () { if (peek) see(false); }); });
  document.addEventListener("visibilitychange", function () { if (peek) see(false); });

  /* the rules in help.js draw with these two */
  K.ghost = ghost; K.germ = function (d) { return sprout({ n: d.n, p: d.p, x: 0, y: 0 }, -2).replace(/^<div[^>]*>|<\/div>$/g, ""); };
  return { "thin-ice": ice, sprouts: germs, ghosts: ghosts };
};
