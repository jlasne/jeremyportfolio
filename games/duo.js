/* /games: one more game: thin ice, for two. rules.js holds the rules, games.js the page around them.
   window.Duo gets the tools of games.js (K) and gives back one object for each game:
   fresh starts it, draw writes it, press takes a tap, go an arrow key, old tells that a saved game no longer fits, enter goes on after a reload, stop puts away what was under way */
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

  return { "thin-ice": ice };
};
