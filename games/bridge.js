/* /games/#the-bridge: the game around the 3D worlds of world.js. rules.js holds the rules, rivers.js the games, games.js the page.
   window.Bridge gets the tools of games.js (K) and gives back the game: see duo.js for what each part does */
window.Bridge = function (K) {
  var R = window.Rules, FX = window.FX, el = K.el, NAMES = K.NAMES, W = R.WIDE, root = document.documentElement;
  var world = null, loading = null, hold = -1, spin = 0, plan = -1, busy = false, turnOf = 0, tug = null, pan = null, swallow = 0;
  var WOOD = [["#e98f58", "#f2ab7c", "#b95f2c"], ["#b4d0bd", "#cfe1d4", "#6f9480"]], SIDES = ["Alone", "Together"], LEVELS = Object.keys(R.STEEP);
  /* what each world does, in one sentence */
  var DANGER = { River: "Wood holds 2 friends, then it sinks.", Canyon: "Loose wood drifts 1 square down the river each turn.", Swamp: "Crocodiles swim 1 square each turn, and bite the wood in their way.", Volcano: "The number on the wood counts down each turn. At 0 it burns.", Storm: "After each piece, lightning takes the wood on the marked squares." };
  function buzz(t) { if (navigator.vibrate) try { navigator.vibrate(t); } catch (e) {} }
  /* easy: a choice made since the level Easy exists. side: who plays, level, land, n: how many games of each kind are behind, done: the worlds that were crossed */
  function trip() { var t = K.mem.trip; if (!t || !t.easy || !R.STEEP[t.level] || SIDES.indexOf(t.side) < 0) t = K.mem.trip = { easy: 1, side: t && SIDES.indexOf(t.side) >= 0 ? t.side : "Together", level: "Easy", land: "River", n: {}, done: {} }; if (R.LANDS.indexOf(t.land) < 0) t.land = "River"; return t; }
  function kind(t, land) { return t.side + " " + (land || t.land) + " " + t.level; }
  function fresh() { var t = trip(), all = window.Rivers[kind(t)], r = all[(t.n[kind(t)] || 0) % all.length]; hold = plan = -1; spin = 0; return R.bridge(t.land, t.level, r[0], r[1], t.side === "Alone"); }
  function hue(s, k) { return s.alone ? k[0] === "i" ? 0 : 1 : s.turn; }

  /* a piece as a small drawing: planks on two beams */
  function plank(x, y, w, p) { for (var h = "", i = 0; i < 4; i++) h += '<rect x="' + (3 + i * 24) + '" y="6" width="21" height="86" rx="6" fill="' + WOOD[p][i % 2] + '"/>'; return '<g transform="translate(' + x + " " + y + ") scale(" + w / 100 + ')"><path d="M0 26H100V38H0ZM0 64H100V76H0Z" fill="' + WOOD[p][2] + '"/><rect x="3" y="12" width="93" height="86" rx="6" fill="' + WOOD[p][2] + '"/>' + h + "</g>"; }
  function shape(k, r, p) {
    var a = R.spun(k, r), w = Math.max.apply(0, a.map(function (c) { return c[0]; })) + 1, h = Math.max.apply(0, a.map(function (c) { return c[1]; })) + 1, z = Math.max(74, Math.max(w, h) * 24 + 2);
    return '<svg class="bit" viewBox="' + (w * 24 - z) / 2 + " " + (h * 24 - z) / 2 + " " + z + " " + z + '" aria-hidden="true">' + a.map(function (c) { return plank(c[0] * 24, c[1] * 24, 24, p); }).join("") + "</svg>";
  }
  function pick(name, key, all, on) { return '<div class="levels" role="group" aria-label="' + name + '">' + all.map(function (n, i) { return '<button type="button" data-k="' + key + i + '" aria-pressed="' + (n === on) + '">' + n + "</button>"; }).join("") + "</div>"; }

  /* the piece goes to the square under the finger, or to the closest place where it fits */
  function spot(s, c) {
    var k = s.hand[s.turn][hold], near = [c]; if (c < 0) return -1; [[0, -1], [0, 1], [-1, 0], [1, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (d) { var x = c % W + d[0], y = Math.floor(c / W) + d[1]; if (x >= 0 && y >= 0 && x < W && y < R.TALL) near.push(y * W + x); });
    for (var i = 0; i < near.length; i++) { var at = R.under(k, spin, near[i]); if (R.lies(s, at) && (i === 0 || at.indexOf(c) >= 0)) return near[i]; } return c;
  }
  function plans(s) { return hold < 0 || plan < 0 ? null : R.under(s.hand[s.turn][hold], spin, plan); }
  function show(s) { var at = plans(s); if (world) world.ghost(hold < 0 ? undefined : at, hold < 0 ? 0 : hue(s, s.hand[s.turn][hold]), !!at && R.lies(s, at)); }

  /* ---- the words and the buttons ---- */
  function hud(s) {
    var t = trip(), me = s.turn, at = s.over ? null : plans(s), ok = at && R.lies(s, at); root.setAttribute("data-world", s.land); K.put("players", "");
    if (world === false) K.say("This game needs 3D", "Open it in another browser, or on another device.");
    else if (s.over) K.say(s.won ? "Everyone made it!" : "Out of pieces", s.won ? "" : s.saved + " of " + s.kin.length + " got over.");
    else if (!s.on) K.say(s.land, DANGER[s.land]);
    else K.say((s.alone ? "" : NAMES[me] + ", ") + K.count(s.left, "piece") + " left", s.count > 1 ? "" : hold < 0 ? "Link the tent to the flag. Pick a piece." : at ? ok ? "Tap the piece in your hand to turn it." : "Wood goes on the free squares." : "Drag the piece to the map, or tap a square.");
    if (world === false) return K.put("tools", "");
    if (s.over) return K.put("tools", '<div class="keys">' + (s.won ? K.button("next", "Next world", "go") : K.button("retry", "Try again", "go")) + K.button("menu", "Menu", "mute") + "</div>");
    if (!s.on) return K.put("tools", '<div class="lands" role="group" aria-label="World">' + R.LANDS.map(function (l, i) { return '<button type="button" class="w-' + l + '" data-k="d' + i + '" aria-pressed="' + (l === t.land) + '" aria-label="' + l + (t.done[kind(t, l)] ? ", crossed" : "") + '">' + (t.done[kind(t, l)] ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l5 5 9-11" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>' : "") + "</button>"; }).join("") + "</div>" + pick("Players", "w", SIDES, t.side) + pick("Level", "l", LEVELS, t.level) + '<div class="keys">' + K.button("play", s.count ? "Continue" : "Play", "go") + (s.count ? K.button("retry", "Restart", "mute") : "") + "</div>");
    K.put("tools", '<div class="hand" role="group" aria-label="Your pieces">' + s.hand[me].map(function (k, n) { return '<button type="button" data-k="h' + n + '" aria-pressed="' + (n === hold) + '" aria-label="Piece ' + (n + 1) + ", " + R.spun(k, 0).length + ' squares">' + shape(k, n === hold ? spin : 0, hue(s, k)) + "</button>"; }).join("") + '</div><div class="mate">' + K.button("menu", "Menu", "quit") + '<span role="img" aria-label="' + (s.alone ? "" : "The next pieces of " + NAMES[1 - me]) + '">' + (s.alone ? [] : s.hand[1 - me]).map(function (k) { return shape(k, 0, 1 - me); }).join("") + "</span>" + (ok ? K.button("lay", "Place it", "lay") : "") + "</div>");
  }
  /* the world takes the room between the words and the buttons */
  function fit() { if (!world || K.id() !== "the-bridge") return; var a = el.say.getBoundingClientRect(), b = el.tools.getBoundingClientRect(), w = el.board.getBoundingClientRect(); if (w.left > 60) world.fit(w.top, w.bottom - 30, w.left, 20); else world.fit(a.bottom + 4, b.top - 8); }
  function wake() {
    if (world || loading) return; loading = import("/games/world.js?v=4").then(function (m) {
      var cv = document.createElement("canvas"); cv.className = "world"; cv.setAttribute("aria-hidden", "true"); document.body.insertBefore(cv, document.body.firstChild); world = new m.World(cv); window.bridge = { world: world, busy: function () { return busy; } };
    }).catch(function (e) { world = false; if (window.console) console.warn(e); }).then(function () { loading = null; if (K.id() !== "the-bridge") return; K.render(); var s = K.state(); if (world) game.enter(s); });
  }

  var game = {
    fresh: fresh, old: function (s) { return !s.ground || !s.kin || !R.MAPS[s.land] || s.level !== trip().level; },
    draw: function (s) { hud(s); if (!world) return; if (world.state !== s) { world.state = s; busy = false; world.load(s, true); world.cheer(s.won); } else if (!busy) world.sync(s); show(s); fit(); },
    press: function (k, s, n) {
      if (Date.now() < swallow) return; var t = trip();
      if (k === "play") { s.on = true; K.save(); K.render(); return el.tools.querySelectorAll(".hand button").forEach(function (b, i) { FX.move(b, [{ transform: "translateY(60%) scale(.7)", opacity: 0 }, { transform: "none", opacity: 1 }], 320, { delay: i * 60, fill: "backwards" }); }); }
      if (k === "next") { t.land = R.LANDS[(R.LANDS.indexOf(t.land) + 1) % R.LANDS.length]; return again(false); }
      if (k === "retry") return again(true);
      if (k === "menu") { if (s.over) return again(false); if (busy) return; s.on = false; hold = plan = -1; K.save(); return K.render(); }
      if (!s.on) { if (k[0] === "d") { if (t.land === R.LANDS[n]) return; t.land = R.LANDS[n]; } else if (k[0] === "w") t.side = SIDES[n]; else if (k[0] === "l") t.level = LEVELS[n]; else return; return again(false); }
      if (s.over || busy) return;
      if (k === "lay") return lay(s);
      if (k[0] === "h" && n === hold) { spin = (spin + 1) % 4; if (plan >= 0) plan = spot(s, plan); buzz(8); K.render(); return FX.move(K.q('[data-k="' + k + '"] .bit'), [{ transform: "rotate(-90deg)" }, { transform: "rotate(8deg)", offset: .7 }, { transform: "none" }], 280); }
      if (k[0] === "h") { hold = n; spin = 0; plan = -1; K.render(); FX.move(K.q('[data-k="' + k + '"] .bit'), [{ transform: "none" }, { transform: "translateY(-12%) scale(1.15)" }, { transform: "none" }], 280); }
    },
    /* what was under way when the page closed goes on */
    enter: function (s) { el.board.tabIndex = 0; el.board.setAttribute("role", "application"); el.board.setAttribute("aria-label", "The map. Arrows move the piece, R turns it, Enter places it."); if (!world) return wake(); world.cv.hidden = false; world.show(true); if (s.on && !s.over && s.count) parade(s); },
    go: function () { el.board.focus({ preventScroll: true }); },
    stop: function () { hold = plan = -1; spin = 0; busy = false; turnOf++; if (tug && tug.n) tug.n.remove(); tug = pan = null; root.removeAttribute("data-world"); el.board.removeAttribute("role"); el.board.removeAttribute("aria-label"); el.board.removeAttribute("tabindex"); if (world) { world.still(); world.state = null; world.show(false); world.cv.hidden = true; } }
  };
  /* on: the same game from the start, without the choices */
  function again(on) { turnOf++; busy = false; K.fresh(); var s = K.state(); s.on = on; K.save(); K.render(); }

  /* ---- a piece is placed: the friends walk, the world moves, and maybe they walk again ---- */
  function lay(s) {
    var at = R.lay1(s, hold, spin, plan); if (!at) return; hold = plan = -1; spin = 0; K.save(); buzz(15); world.sync(s); busy = true; hud(s); show(s);
    at.forEach(function (c, i) { var p = world.px(c, -.4); dust(p, .22 + i * .03, s.land); });
    after(FX.still ? 0 : 440, function () { parade(s); });
  }
  /* f, if the same game is still there */
  function after(ms, f) { var me = turnOf; world.act(ms || 1, function () {}, 0, function () { if (me === turnOf) f(); }); }
  function dust(p, wait, land) { var c = { River: ["#dff3f8", "#a5dbea"], Canyon: ["#eefaf6", "#8ddad6"], Swamp: ["#b9cd9a", "#87a982"], Volcano: ["#ffc05a", "#ff8a3a"], Storm: ["#dbe3ff", "#8e99bd"] }[land]; FX.ring(p[0], p[1], p[2] * .8, c[0], wait); FX.burst(p[0], p[1], { n: 7, v: 150, up: true, c: c, s: p[2] * .07, wait: wait }); }
  function done(s) {
    R.settle(s); busy = false; if (!s.over) { K.save(); return K.render(); }
    var t = trip(), k = kind(t); if (s.won) { t.n[k] = (t.n[k] || 0) + 1; t.done[k] = 1; } K.moved();
    if (s.won) { world.cheer(true); world.act(3800, function (u) { world.turn = Math.sin(u * Math.PI) * .8; }); buzz([30, 40, 60]); FX.confetti(); } else FX.shake(world.cv, 6);
  }
  function parade(s) {
    busy = true; if (FX.still) { while (R.walkOver(s)); if (s.due) { R.nature(s); while (R.walkOver(s)); } world.state = null; return done(s); }
    var w = s.saved < s.kin.length && R.way(s); if (!w) return s.due ? gale(s) : done(s);
    var i = s.saved, load = s.kin[i], go = world.walk(i, w.path, load > 1 ? 190 : 125), me = turnOf;
    w.path.forEach(function (c, k) {
      var d = s.wood[c]; if (!d) return; world.act(1, function () {}, go.at[k], function () { if (me !== turnOf) return; world.press(c, load > 1); if (d.h > load) world.worn(c, d); });
      /* the wood has no more to give: it breaks behind them */
      if (d.h <= load) world.act(1, function () {}, go.at[k] + (load > 1 ? 210 : 150), function () { if (me !== turnOf) return; world.lose(c, "sink"); dust(world.px(c, -.4), .12, s.land); });
    });
    after(go.time + 40, function () { R.walkOver(s); K.save(); parade(s); });
  }
  /* the world moves once */
  function gale(s) {
    var was = s.crocs.map(function (o) { return o.c; }), o = R.nature(s), any = o.lost.length + o.burnt.length + o.bolt.length + o.bite.length + o.drift.length + s.crocs.length; K.save(); if (!any) return parade(s);
    o.lost.forEach(function (l) { world.lose(l.c, "edge"); }); o.burnt.forEach(function (l) { world.lose(l.c, "burn"); dust(world.px(l.c, .3), .05, "Volcano"); });
    o.bolt.forEach(function (l) { world.strike(l.c); FX.ring.apply(FX, world.px(l.c).slice(0, 2).concat([30, "#ffd772", 0])); if (l.p >= 0) { world.lose(l.c, "sink", 90); FX.burst(world.px(l.c)[0], world.px(l.c)[1], { n: 14, v: 240, up: true, c: ["#ffd772", WOOD[l.p][0], "#fff"], s: 4 }); } });
    o.bite.forEach(function (b) { s.crocs.forEach(function (k, i) { if (was[i] === k.c && (Math.abs(k.c - b.c) === W || Math.abs(k.c - b.c) === 1)) world.bite(b.c, k.c); }); if (b.gone) world.lose(b.c, "sink", 200); var p = world.px(b.c); FX.burst(p[0], p[1], { n: 12, v: 200, up: true, c: [WOOD[b.p][0], "#f7efe0"], s: 4, wait: .2 }); buzz(25); });
    world.drift(o.drift); world.sync(s); if (o.bolt.length) buzz(20); after(o.bite.length || o.bolt.length || o.lost.length || o.burnt.length ? 620 : 430, function () { parade(s); });
  }

  /* ---- the fingers, and the mouse, whose piece follows it until the click: a piece is dragged from the hand, a tap on the map places it, a drag on the map turns the view ---- */
  function here() { return K.id() === "the-bridge" && world && K.state(); }
  function move(s, x, y) { var c = spot(s, world.cell(x, y)); if (c === plan) return; plan = c; hud(s); show(s); }
  el.tools.addEventListener("pointerdown", function (e) { var b = e.target.closest(".hand button"); if (!b || e.button || !here() || busy) return; tug = { p: e.pointerId, k: +b.getAttribute("data-k").slice(1), x: e.clientX, y: e.clientY, up: e.pointerType === "touch" ? 54 : 0, n: null }; });
  el.board.addEventListener("pointerdown", function (e) {
    var s = here(); if (!s || e.button) return; var at = s.on && !busy ? plans(s) : null, c = world.cell(e.clientX, e.clientY); e.preventDefault(); el.board.focus({ preventScroll: true });
    pan = { p: e.pointerId, x: e.clientX, y: e.clientY, t: world.turn, far: 0, on: at && (c === plan || at.indexOf(c) >= 0) ? plan : -1, c: c }; world.held = true;
  });
  addEventListener("pointermove", function (e) {
    var s = here(); if (!s) return;
    if (pan && e.pointerId === pan.p) { pan.far = Math.max(pan.far, Math.hypot(e.clientX - pan.x, e.clientY - pan.y)); if (pan.far < 8) return; if (pan.on >= 0) return move(s, e.clientX, e.clientY - (e.pointerType === "touch" ? 30 : 0)); world.turn = Math.max(-1.1, Math.min(1.1, pan.t - (e.clientX - pan.x) * .006)); return; }
    if (!tug || e.pointerId !== tug.p) { if (e.pointerType === "mouse" && s.on && !busy && hold >= 0 && e.target === el.board) move(s, e.clientX, e.clientY); return; }
    if (!tug.n && Math.hypot(e.clientX - tug.x, e.clientY - tug.y) < 9) return;
    if (!tug.n) { if (hold !== tug.k) { hold = tug.k; spin = 0; } plan = -1; K.render(); tug.n = document.createElement("div"); tug.n.className = "carry"; tug.n.innerHTML = shape(s.hand[s.turn][hold], spin, hue(s, s.hand[s.turn][hold])); K.game.appendChild(tug.n); }
    var x = e.clientX, y = e.clientY - tug.up, b = el.board.getBoundingClientRect(), over = x >= b.left && y < (b.left > 60 ? b.bottom : el.tools.getBoundingClientRect().top); move(s, over ? x : -9999, y); tug.n.style.transform = "translate(" + x + "px, " + y + "px)"; tug.n.style.opacity = plan < 0 ? 1 : 0;
  });
  function drop(e) {
    if (tug && e.pointerId === tug.p) { if (tug.n) { tug.n.remove(); swallow = Date.now() + 350; } tug = null; return; }
    if (!pan || e.pointerId !== pan.p) return; var s = here(), a = pan; pan = null; if (!world) return; world.held = false; if (!s || e.type === "pointercancel" || a.far >= 8 || !s.on || s.over || busy) return;
    if (hold < 0) return el.tools.querySelectorAll(".hand .bit").forEach(function (b) { FX.shake(b, 4); });
    if (a.on >= 0) { if (R.lies(s, plans(s))) return lay(s); return FX.shake(world.cv, 4); } if (a.c >= 0) { plan = -1; move(s, a.x, a.y); }
  }
  addEventListener("pointerup", drop); addEventListener("pointercancel", drop); ["resize", "room"].forEach(function (n) { addEventListener(n, function () { if (here()) fit(); }); });
  el.board.addEventListener("keydown", function (e) {
    var s = here(), side = world && world.aim.yaw > .8, d = (side ? { ArrowUp: -1, ArrowDown: 1, ArrowLeft: W, ArrowRight: -W } : { ArrowUp: -W, ArrowDown: W, ArrowLeft: -1, ArrowRight: 1 })[e.key]; if (!s || !s.on || s.over || busy || (!d && e.key !== "Enter" && e.key !== "r" && e.key !== "R")) return; e.preventDefault(); e.stopPropagation(); if (hold < 0) { hold = 0; spin = 0; }
    if (d) { var c = plan < 0 ? 58 : plan + d; if (c >= 0 && c < W * R.TALL) plan = c; } else if (e.key === "Enter") { var at = plans(s); if (at && R.lies(s, at)) return lay(s); } else spin = (spin + 1) % 4; hud(s); show(s);
  });

  /* the rules in help.js draw with these */
  K.plank = plank; K.SPLIT = '<path d="M52 2L42 26L60 40L36 62L50 96M60 40L82 34M36 62L14 56" fill="none" stroke="#1f2c4a" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>';
  K.CROC = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 4C62 4 64 22 66 34C78 40 78 66 66 78C60 88 54 92 50 98C46 92 40 88 34 78C22 66 22 40 34 34C36 22 38 4 50 4Z" fill="#8fb35a"/><path d="M50 46V84M40 54V72M60 54V72" stroke="#5f8236" stroke-width="6" stroke-linecap="round"/><g fill="#f3f2ee"><circle cx="37" cy="36" r="9"/><circle cx="63" cy="36" r="9"/></g><g fill="#131312"><circle cx="37" cy="34" r="4.5"/><circle cx="63" cy="34" r="4.5"/></g></svg>';
  K.BOLT = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M58 12L28 56H48L40 90L74 42H53Z" fill="#ffd772"/></svg>';
  return { "the-bridge": game };
};
