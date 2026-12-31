/* /games: three more games for two on one screen: thin ice and sprouts, one against the other, and the bridge, together. rules.js holds the rules, games.js the page around them.
   window.Duo gets the tools of games.js (K) and gives back one object for each game:
   fresh starts it, draw writes it, press takes a tap, go an arrow key, enter goes on after a reload, stop puts away what was under way */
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

  /* ================ the bridge: one team ================ */
  var hold = -1, spin = 0, plan = -1, tug = null, SPARE = { Calm: 4, Swift: 2, Wild: 0 }, W = R.WIDE, FULL = [2, 4, 8, 16, 32, 64], WOOD = ["#e98f58", "#a9c4b1"], EDGE = ["#b95f2c", "#6f9480"];
  function many() { return (K.mem.crews || 0) ? K.count(K.mem.crews, "crossing") + " together" : "One team"; }
  /* a piece as a small drawing, in a square */
  function shape(k, r, p) {
    var a = R.spun(k, r), w = Math.max.apply(0, a.map(function (c) { return c[0]; })) + 1, h = Math.max.apply(0, a.map(function (c) { return c[1]; })) + 1;
    var z = Math.max(74, Math.max(w, h) * 24 + 2); return '<svg class="bit" viewBox="' + (w * 24 - z) / 2 + " " + (h * 24 - z) / 2 + " " + z + " " + z + '" aria-hidden="true">' + a.map(function (c) { return plank(c[0] * 24, c[1] * 24, 24, p); }).join("") + "</svg>";
  }
  function plank(x, y, w, p) { return '<g transform="translate(' + x + " " + y + ") scale(" + w / 100 + ')"><rect x="3" y="6" width="94" height="91" rx="16" fill="' + EDGE[p] + '"/><rect x="3" y="3" width="94" height="84" rx="16" fill="' + WOOD[p] + '"/><path d="M16 31H84M16 59H84" stroke="' + EDGE[p] + '" stroke-width="5" stroke-linecap="round" opacity=".6"/><g fill="#1f2c4a" opacity=".55"><circle cx="17" cy="17" r="4"/><circle cx="83" cy="17" r="4"/><circle cx="17" cy="73" r="4"/><circle cx="83" cy="73" r="4"/></g></g>'; }
  var SPLIT = '<path d="M52 2L42 26L60 40L36 62L50 90M60 40L82 34M36 62L14 56" fill="none" stroke="#1f2c4a" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>';
  var STONE = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M10 60C6 30 26 10 52 10S96 32 92 62S72 94 48 94S14 88 10 60Z" fill="#7d8aa8"/><path d="M12 52C10 28 28 10 52 10S94 30 91 54S70 80 48 80S15 76 12 52Z" fill="#b4bdd0"/><path d="M30 34Q40 22 54 24" fill="none" stroke="#dfe4ee" stroke-width="7" stroke-linecap="round"/></svg>';
  var EDDY = '<svg viewBox="-50 -50 100 100" aria-hidden="true"><path d="M0 0C6-8 18-2 14 10S-12 24-20 8S-10-28 10-28S42-6 34 18S-6 46-28 32" fill="none" stroke="#8794b5" stroke-width="7" stroke-linecap="round"/></svg>';
  function pal(i) { return K.bud(FULL[i], true); }
  /* where friend i stands: on the left while waiting, on the right once over */
  function stand(s, i) { return i < s.saved ? [W + 1, i] : [0, i]; }
  function plans(s) { return hold < 0 || plan < 0 ? null : R.under(s.hand[s.turn][hold], spin, plan); }
  var bridge = {
    fresh: function (f) { hold = plan = -1; spin = 0; return R.bridge(f, SPARE[K.mem.river] === undefined ? 4 : SPARE[K.mem.river]); },
    draw: function (s) {
      var me = s.turn, h, c, at = s.over ? null : plans(s), ok = at && R.lies(s, at), walks = K.blocked() && !!R.way(s) && s.saved < R.CREW, left = [0, 1].map(function (p) { return s.hand[p].length + s.bag[p].length; });
      K.players(s, me, function (p) { return K.count(left[p], "piece") + " left"; });
      if (s.over) K.say(s.won ? "All 6 are over!" : "Out of pieces", s.won ? "You did it together, with " + K.count(s.left, "piece") + " to spare. " + many() + "." : s.saved + " of 6 got over. Try another river together.");
      else if (walks) K.say("Here they go!", "Wood holds 2 friends, then it sinks. A rock holds them all.");
      else K.say(NAMES[me] + (hold < 0 ? ", pick a piece" : at ? ok ? ", place it here?" : ", not here" : ", where to?"), hold < 0 ? s.saved + " of 6 are over. " + (s.count ? "Plan the next piece together." : "Link the two banks, so the friends can walk.") : at ? ok ? "Tap the piece on the river to place it." : "It has to lie on free water." : "Tap the river, or drag the piece there. Tap the piece to turn it.");
      h = '<div class="river' + (s.over ? s.won ? " won" : " over" : "") + '"><b class="swell"></b><i class="bank"></i><i class="bank east"></i><div class="in">';
      for (c = 0; c < W * R.TALL; c++) {
        var d = s.wood[c], rock = s.rock.indexOf(c) >= 0, eddy = s.whirl.indexOf(c) >= 0, on = at && at.indexOf(c) >= 0;
        h += '<button type="button" class="wet1' + (rock ? " rock" : eddy ? " eddy" : d ? " wood" : "") + (on ? ok ? " plan" : " plan no" : "") + '" data-k="c' + c + '" style="grid-column:' + (c % W + 2) + ";grid-row:" + (Math.floor(c / W) + 1) + '" aria-label="Row ' + (Math.floor(c / W) + 1) + ", column " + (c % W + 1) + ", " + (rock ? "rock" : eddy ? "whirlpool" : d ? "wood, holds " + d.h : "water") + (on ? ", your piece" : "") + '">' + (rock ? STONE : eddy ? EDDY : d ? '<svg viewBox="0 0 100 100" aria-hidden="true">' + plank(0, 0, 100, d.p) + (d.h < 2 ? SPLIT : "") + "</svg>" : "") + (on ? '<span><svg viewBox="0 0 100 100" aria-hidden="true">' + plank(0, 0, 100, me) + "</svg></span>" : "") + "</button>";
      }
      for (c = 0; c < R.CREW; c++) { var o = stand(s, c); h += '<div class="pal' + (c < s.saved ? " safe1" : "") + '" data-i="f' + c + '" style="' + at2(o) + ";--d:" + -(c * .47).toFixed(2) + 's">' + pal(c) + "</div>"; }
      K.put("board", h + "</div></div>");
      var mate = 1 - me, tools = "";
      if (!s.over) tools = '<div class="hand" role="group" aria-label="Pieces of ' + NAMES[me] + '">' + s.hand[me].map(function (k, n) { return '<button type="button" data-k="h' + n + '" aria-pressed="' + (n === hold) + '" aria-label="Piece ' + (n + 1) + ", " + R.spun(k, 0).length + ' squares">' + shape(k, n === hold ? spin : 0, me) + "</button>"; }).join("") + '</div><div class="mate"><span>' + NAMES[mate] + " has</span>" + s.hand[mate].map(function (k) { return shape(k, 0, mate); }).join("") + "</div>";
      if (hold >= 0 && !s.over) K.put("tools", tools + '<div class="keys">' + K.button("turn", "Turn it") + (ok ? K.button("lay", "Place it", "go") : "") + "</div>");
      else K.again(s, !!s.last, tools + (!s.last || s.over ? K.choose(SPARE, K.mem.river || "Calm") : ""));
    },
    press: function (k, s, n) {
      if (Date.now() < swallow) return;
      if (k[0] === "l" && k !== "lay") { K.mem.river = k.slice(1); if (!s.over) K.fresh(); K.save(); K.render(); return; }
      if (s.over || K.blocked()) return;
      if (k === "turn" || (k[0] === "h" && n === hold)) { spin = (spin + 1) % 4; K.render(); var b = K.q('[data-k="h' + hold + '"] .bit'); return FX.move(b, [{ transform: "rotate(-90deg)" }, { transform: "rotate(8deg)", offset: .7 }, { transform: "none" }], 280); }
      if (k[0] === "h") { hold = n; spin = 0; plan = -1; K.render(); return FX.move(K.q('[data-k="' + k + '"] .bit'), [{ transform: "none" }, { transform: "translateY(-12%) scale(1.15)" }, { transform: "none" }], 280); }
      if (k === "lay") return lay(s);
      if (k[0] !== "c") return; if (hold < 0) return el.tools.querySelectorAll(".hand .bit").forEach(function (b) { FX.shake(b, 4); });
      var at = plans(s); if (at && at.indexOf(n) >= 0) { if (R.lies(s, at)) return lay(s); return FX.shake(el.board.querySelector(".in"), 3); }
      plan = n; K.render(); el.board.querySelectorAll(".plan span").forEach(function (b) { FX.move(b, [{ transform: "scale(.6)" }, { transform: "scale(1.06)" }, { transform: "none" }], 240); });
    },
    go: function (d, k, n) { if (k[0] === "c") focus("c" + ((n % W + d[0] + W) % W + W * ((Math.floor(n / W) + d[1] + R.TALL) % R.TALL))); },
    /* friends who were on their way when the page closed go on */
    enter: function (s) { if (!s.over && R.way(s)) parade(s); },
    stop: function () { hold = plan = -1; spin = 0; if (tug && tug.n) tug.n.remove(); tug = null; }
  };
  function at2(o) { return "--x:" + o[0] + ";--y:" + (o[1] + .5); }
  function lay(s) {
    var at = R.lay1(s, hold, spin, plan); if (!at) return; hold = plan = -1; spin = 0; K.save(); buzz(15);
    if (!R.way(s)) { R.settle(s); done(s); } else parade(s);
    /* it drops on the water, and the water jumps */
    at.forEach(function (c, i) { var b = K.box("c" + c), p = K.mid(b); FX.move(b.firstChild, [{ transform: "translateY(-45%) scale(1.2)", opacity: .6 }, { transform: "translateY(6%) scale(.96)", opacity: 1, offset: .6 }, { transform: "none" }], 380, { delay: i * 40, fill: "backwards" }); FX.ring(p[0], p[1], p[2] * .75, "#8794b5", .2 + i * .04); FX.burst(p[0], p[1], { n: 5, v: 130, up: true, c: ["#8fa3d1", "#f3f2ee"], s: p[2] * .07, wait: .2 + i * .04 }); });
  }
  function done(s) {
    if (s.won) K.mem.crews = (K.mem.crews || 0) + 1; K.moved(); if (!s.over) return;
    if (s.won) { buzz([30, 40, 60]); FX.confetti(); } else FX.shake(el.board.firstChild, 5);
  }
  /* one friend after the other, square by square, until the way is cut */
  function parade(s) {
    if (FX.still) { while (R.walkOver(s)); R.settle(s); return done(s); }
    var w = s.saved < R.CREW && R.way(s); if (!w) { R.settle(s); return done(s); }
    var i = s.saved, n, T = 190, a, z = [W + 1, i + .5], stops = [[0, i + .5]].concat([[0, Math.floor(w.path[0] / W)]], w.path.map(function (c) { return [c % W + 1, Math.floor(c / W)]; })), u, total; stops.push([W + 1, stops[stops.length - 1][1]], z); total = (stops.length - 1) * T;
    K.wait(function () { a.cancel(); R.walkOver(s); K.save(); K.wait(function () { parade(s); }, 260); K.render(); FX.move(piece("f" + i).firstChild, [{ transform: "none" }, { transform: "translateY(-30%) rotate(8deg)" }, { transform: "none" }], 380); }, total + 30); K.render();
    n = piece("f" + i); u = K.mid(K.box("c0"))[2]; var g = el.board.querySelector(".in").getBoundingClientRect(), X = g.width / (W + 2), Y = g.height / R.TALL, frames = [];
    stops.forEach(function (p, k) { var x = p[0] * X, y = (p[1] - i - .5) * Y, t = k / (stops.length - 1); frames.push({ transform: "translate(" + x + "px, " + y + "px) scale(1.06, .92)", offset: t }); if (k < stops.length - 1) { var q = stops[k + 1]; frames.push({ transform: "translate(" + (x + q[0] * X) / 2 + "px, " + ((y + (q[1] - i - .5) * Y) / 2 - u * .32) + "px) scale(.95, 1.08) rotate(" + (k % 2 ? 6 : -6) + "deg)", offset: t + .5 / (stops.length - 1) }); } });
    a = n.animate(frames, { duration: total, easing: "linear", fill: "forwards" }); n.style.zIndex = 3;
    w.path.forEach(function (c, k) {
      var d = s.wood[c], b = K.box("c" + c), t = (k + 2) * T; if (!d) return FX.move(b.firstChild, [{ transform: "none" }, { transform: "scale(1.05, .94)" }, { transform: "none" }], 200, { delay: t });
      if (d.h > 1) { FX.move(b.firstChild, [{ transform: "none" }, { transform: "translateY(7%) rotate(3deg)" }, { transform: "none" }], 260, { delay: t }); setTimeout(function () { var v = b.isConnected && b.querySelector("svg"); if (v) v.insertAdjacentHTML("beforeend", SPLIT); }, t + 60); return; }
      /* the second one is over: the wood breaks behind them */
      crack(b.firstChild, t + T); FX.move(b.firstChild, [{ opacity: 0 }, { opacity: 0 }], total - t - T + 400, { delay: t + T }); var p = K.mid(b); splash(p, u * .8, (t + T) / 1000 + .1);
    });
  }
  /* a piece is dragged from the hand. Under a finger it shows a little higher, so it stays in sight */
  el.tools.addEventListener("pointerdown", function (e) { var b = e.target.closest(".hand button"); if (!b || e.button || K.id() !== "the-bridge" || K.blocked()) return; tug = { p: e.pointerId, k: +b.getAttribute("data-k").slice(1), x: e.clientX, y: e.clientY, up: e.pointerType === "touch" ? 46 : 0, n: null }; });
  addEventListener("pointermove", function (e) {
    if (!tug || e.pointerId !== tug.p || K.id() !== "the-bridge") return; if (!tug.n && Math.hypot(e.clientX - tug.x, e.clientY - tug.y) < 9) return; var s = K.state();
    if (!tug.n) { if (hold !== tug.k) { hold = tug.k; spin = 0; } plan = -1; K.render(); tug.n = document.createElement("div"); tug.n.className = "carry"; tug.n.innerHTML = shape(s.hand[s.turn][hold], spin, s.turn); K.game.appendChild(tug.n); }
    var x = e.clientX, y = e.clientY - tug.up, g = el.board.querySelector(".in").getBoundingClientRect(), cx = Math.floor((x - g.left) / (g.width / (W + 2))) - 1, cy = Math.floor((y - g.top) / (g.height / R.TALL)), c = cx >= -1 && cx <= W && cy >= 0 && cy < R.TALL ? cy * W + Math.max(0, Math.min(W - 1, cx)) : -1;
    tug.n.style.transform = "translate(" + x + "px, " + y + "px)"; tug.n.style.opacity = c < 0 ? 1 : 0; if (c !== plan) { plan = c; K.render(); }
  });
  function drop(e) { if (!tug || e.pointerId !== tug.p) return; if (tug.n) { tug.n.remove(); swallow = Date.now() + 350; } tug = null; }
  addEventListener("pointerup", drop); addEventListener("pointercancel", drop);

  /* the rules in help.js draw with these */
  K.plank = plank; K.STONE = STONE; K.EDDY = EDDY; K.SPLIT = SPLIT; K.germ = function (d) { return sprout({ n: d.n, p: d.p, x: 0, y: 0 }, -2).replace(/^<div[^>]*>|<\/div>$/g, ""); };
  return { "thin-ice": ice, sprouts: germs, "the-bridge": bridge };
};
