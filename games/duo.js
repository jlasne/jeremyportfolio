/* /games/#thin-ice: the game around the 3D ice of floe.js, for two. rules.js holds the rules, games.js the page around them.
   window.Duo gets the tools of games.js (K) and gives back the game:
   fresh starts it, draw writes it, press takes a tap on a button, old tells that a saved game no longer fits, enter goes on after a reload, stop puts away what was under way */
window.Duo = function (K) {
  var R = window.Rules, FX = window.FX, el = K.el, NAMES = K.NAMES, root = document.documentElement, W = 7, H = 9, FLOES = Object.keys(R.FLOES);
  var world = null, loading = null, busy = false, turnOf = 0, pan = null, spot = -1;
  function buzz(t) { if (navigator.vibrate) try { navigator.vibrate(t); } catch (e) {} }
  function floe() { return FLOES.indexOf(K.mem.floe) < 0 ? "Floe" : K.mem.floe; }
  /* the shape as a small map */
  function map(n) { return '<svg viewBox="0 0 7 9" aria-hidden="true">' + R.FLOES[n].map(function (r, y) { return r.split("").map(function (t, x) { return t === " " ? "" : '<rect x="' + (x + .06) + '" y="' + (y + .06) + '" width=".88" height=".88" rx=".24" class="' + (t === "^" ? "pk" : "ic") + '"/>'; }).join(""); }).join("") + "</svg>"; }
  /* 2: a square to break, 1: a square to step on, 0: nothing */
  function kind(s, c) { return c < 0 || !s.on || s.over || busy ? 0 : s.step === "move" ? +(R.steps(s, s.turn).indexOf(c) >= 0) : s.ice[c] === 1 && s.at.indexOf(c) < 0 ? 2 : 0; }
  function show(s) { if (world) world.point(spot, kind(s, spot)); }

  function hud(s) {
    var w = K.wins(), score = '<span class="score" role="img" aria-label="' + NAMES[0] + " " + K.count(w[0], "win") + ", " + NAMES[1] + " " + K.count(w[1], "win") + '">' + [0, 1].map(function (p) { return '<b class="p' + p + (s.on && !s.over && s.turn === p ? " now" : "") + '">' + w[p] + "</b>"; }).join("") + "</span>";
    root.setAttribute("data-world", "ice"); root.setAttribute("data-floe", s.floe); K.put("players", "");
    if (world === false) { K.say("This game needs 3D", "Open it in another browser, or on another device."); return K.put("tools", ""); }
    if (s.over) K.say(NAMES[s.turn] + " wins!", NAMES[1 - s.turn] + " fell in.");
    else if (!s.on) K.say(s.floe, "Leave the other no ice to step on.");
    else K.say(NAMES[s.turn] + (s.step === "move" ? ", move" : ", break the ice"), s.last && s.last.hole >= 0 && s.step === "move" ? "" : s.step === "move" ? "One step, in any direction." : "Tap any square with nobody on it.");
    if (s.over) return K.put("tools", '<div class="keys">' + K.button("again", "Play again", "go") + K.button("menu", "Menu", "mute") + '</div><div class="mate">' + "<i></i>" + score + "<i></i></div>");
    if (!s.on) return K.put("tools", '<div class="lands floes" role="group" aria-label="Ice">' + FLOES.map(function (f, i) { return '<button type="button" data-k="f' + i + '" aria-pressed="' + (f === s.floe) + '" aria-label="' + f + '">' + map(f) + "</button>"; }).join("") + '</div><div class="keys">' + K.button("play", s.last ? "Continue" : "Play", "go") + (s.last ? K.button("again", "Restart", "mute") : "") + "</div>");
    K.put("tools", '<div class="mate">' + K.button("menu", "Menu", "quit") + score + "<i></i></div>");
  }
  function fit() { if (!world || K.id() !== "thin-ice") return; var a = el.say.getBoundingClientRect(), b = el.tools.getBoundingClientRect(), w = el.board.getBoundingClientRect(); if (w.left > 60) world.fit(w.top, w.bottom - 30, w.left, 20); else world.fit(a.bottom + 4, b.top - 8); }
  function wake() {
    if (world || loading) return; loading = import("/games/floe.js?v=3").then(function (m) {
      var cv = document.createElement("canvas"); cv.className = "world"; cv.setAttribute("aria-hidden", "true"); document.body.insertBefore(cv, document.body.firstChild); world = new m.Floe(cv); window.ice = { world: world, busy: function () { return busy; } };
    }).catch(function (e) { world = false; if (window.console) console.warn(e); }).then(function () { loading = null; if (K.id() !== "thin-ice") return; K.render(); if (world) game.enter(K.state()); });
  }
  function again(on) { turnOf++; busy = false; spot = -1; K.fresh(); K.state().on = on; K.save(); K.render(); }

  var game = {
    fresh: function (f) { return R.thin(f || 0, floe()); }, old: function (s) { return !s.floe || !s.ice || s.ice.length !== W * H || s.floe !== floe(); },
    draw: function (s) { hud(s); if (!world) return; if (world.state !== s) { world.state = s; busy = false; world.load(s, true); } else if (!busy) world.sync(s); show(s); fit(); },
    press: function (k, s, n) {
      if (k === "play") { s.on = true; K.save(); return K.render(); }
      if (k === "again") return again(true);
      if (k === "menu") { if (s.over) return again(false); if (busy) return; s.on = false; spot = -1; K.save(); return K.render(); }
      if (k[0] === "f" && !s.on && s.floe !== FLOES[n]) { K.mem.floe = FLOES[n]; again(false); }
    },
    go: function () { el.board.focus({ preventScroll: true }); },
    enter: function () { el.board.tabIndex = 0; el.board.setAttribute("role", "application"); el.board.setAttribute("aria-label", "The ice. Arrows choose a square, Enter steps on it or breaks it."); if (!world) return wake(); world.cv.hidden = false; world.show(true); },
    stop: function () { busy = false; turnOf++; pan = null; spot = -1; if (root.getAttribute("data-world") === "ice") root.removeAttribute("data-world"); root.removeAttribute("data-floe"); ["role", "aria-label", "tabindex"].forEach(function (a) { el.board.removeAttribute(a); }); if (world) { world.still(); world.state = null; world.show(false); world.cv.hidden = true; } }
  };

  /* ---- a turn: a step, then the ice breaks ---- */
  function play(s, c) {
    var what = kind(s, c), p = s.turn, me = turnOf; if (!what) { if (s.on && !s.over && !busy) FX.shake(world.cv, 3); return; }
    spot = -1; buzz(what === 1 ? 10 : 20);
    if (what === 1) { R.step(s, c); K.save(); busy = true; world.sync(s); hud(s); show(s); return world.hop(p, c, function () { if (me !== turnOf) return; busy = false; K.render(); }); }
    busy = true; show(s); world.toss(p, c, function () {
      if (me !== turnOf) return; R.smash(s, c); world.crack(c); buzz(20); busy = false; if (!s.over) { K.save(); return K.render(); }
      /* stuck: they fall, and the words wait for it */
      busy = true; if (FX.still) { world.cube(s); return end(s); } world.sync(s); world.cube(s); world.act(1750, function () {}, 0, function () { if (me === turnOf) end(s); });
    });
  }
  function end(s) { busy = false; K.moved(); buzz([30, 40, 60]); FX.confetti(["#f3cd8c", "#f3f2ee", s.turn ? "#a9c4b1" : "#e98f58"]); }

  function here() { return K.id() === "thin-ice" && world && K.state(); }
  el.board.addEventListener("pointerdown", function (e) { var s = here(); if (!s || e.button) return; e.preventDefault(); el.board.focus({ preventScroll: true }); pan = { p: e.pointerId, x: e.clientX, y: e.clientY, t: world.turn, far: 0 }; world.held = true; spot = world.cell(e.clientX, e.clientY); show(s); });
  addEventListener("pointermove", function (e) {
    var s = here(); if (!s) return; if (pan && e.pointerId === pan.p) { pan.far = Math.max(pan.far, Math.hypot(e.clientX - pan.x, e.clientY - pan.y)); if (pan.far < 10) return; spot = -1; show(s); world.turn = Math.max(-1.1, Math.min(1.1, pan.t - (e.clientX - pan.x) * .006)); return; }
    if (e.pointerType === "mouse") { var c = e.target === el.board ? world.cell(e.clientX, e.clientY) : -1; if (c !== spot) { spot = c; show(s); el.board.style.cursor = kind(s, c) ? "pointer" : ""; } }
  });
  function up(e) { if (!pan || e.pointerId !== pan.p) return; var s = here(), a = pan; pan = null; if (!world) return; world.held = false; if (!s || e.type === "pointercancel" || a.far >= 10 || !s.on || s.over) { spot = -1; if (s) show(s); return; } var c = world.cell(a.x, a.y); if (e.pointerType !== "mouse") spot = -1; play(s, c); show(s); }
  addEventListener("pointerup", up); addEventListener("pointercancel", up); ["resize", "room"].forEach(function (n) { addEventListener(n, function () { if (here()) fit(); }); });
  el.board.addEventListener("keydown", function (e) {
    var s = here(), side = world && world.aim.yaw > .8, d = (side ? { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, 1], ArrowRight: [0, -1] } : { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] })[e.key]; if (!s || !s.on || s.over || busy || (!d && e.key !== "Enter")) return; e.preventDefault(); e.stopPropagation();
    if (!d) { var c = spot; return c < 0 ? null : play(s, c); } var at = spot < 0 ? s.at[s.turn] : spot; spot = (at % W + d[0] + W) % W + W * ((Math.floor(at / W) + d[1] + H) % H); show(s);
  });
  return { "thin-ice": game };
};
