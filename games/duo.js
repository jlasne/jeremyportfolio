/* /games: two more games: thin ice, for two, one against the other, and the bridge, alone or together. rules.js holds the rules, games.js the page around them.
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

  /* ================ the bridge: alone or in one team ================ */
  var hold = -1, spin = 0, plan = -1, tug = null, swallow = 0, W = R.WIDE, FULL = [2, 4, 8, 16, 32, 64, 128, 256], WOOD = ["#e98f58", "#a9c4b1"], EDGE = ["#b95f2c", "#6f9480"];
  /* what each landscape does, in one sentence */
  var DANGER = { River: "Wood holds 2 friends, then it sinks.", Rapids: "Wood that touches no bank and no rock drifts down 1 square each turn.", Swamp: "Crocodiles swim 1 square each turn, and bite the wood in their way.", Volcano: "The number on the wood counts down each turn. At 0 it burns.", Storm: "After each piece, lightning takes the wood on the marked squares." };
  /* side: who plays, level, land, n: how many rivers of each kind are behind, done: the landscapes that were crossed */
  function trip() { var t = K.mem.trip; if (!t || !R.STEEP[t.level] || R.LANDS.indexOf(t.land) < 0) t = K.mem.trip = { side: "Together", level: "Hard", land: "River", n: {}, done: {} }; return t; }
  function kind(t, land) { return t.side + " " + (land || t.land) + " " + t.level; }
  function river() { var t = trip(), all = window.Rivers[kind(t)], r = all[(t.n[kind(t)] || 0) % all.length]; hold = plan = -1; spin = 0; return R.bridge(t.land, t.level, r[0], r[1], t.side === "Alone"); }
  /* a piece as a small drawing, in a square */
  function shape(k, r, p) {
    var a = R.spun(k, r), w = Math.max.apply(0, a.map(function (c) { return c[0]; })) + 1, h = Math.max.apply(0, a.map(function (c) { return c[1]; })) + 1;
    var z = Math.max(74, Math.max(w, h) * 24 + 2); return '<svg class="bit" viewBox="' + (w * 24 - z) / 2 + " " + (h * 24 - z) / 2 + " " + z + " " + z + '" aria-hidden="true">' + a.map(function (c) { return plank(c[0] * 24, c[1] * 24, 24, p); }).join("") + "</svg>";
  }
  function hue(s, k, p) { return s.alone ? k[0] === "i" ? 0 : 1 : p; }
  function plank(x, y, w, p) { return '<g transform="translate(' + x + " " + y + ") scale(" + w / 100 + ')"><rect x="3" y="6" width="94" height="91" rx="16" fill="' + EDGE[p] + '"/><rect x="3" y="3" width="94" height="84" rx="16" fill="' + WOOD[p] + '"/><path d="M16 31H84M16 59H84" stroke="' + EDGE[p] + '" stroke-width="5" stroke-linecap="round" opacity=".6"/><g fill="#1f2c4a" opacity=".55"><circle cx="17" cy="17" r="4"/><circle cx="83" cy="17" r="4"/><circle cx="17" cy="73" r="4"/><circle cx="83" cy="73" r="4"/></g></g>'; }
  var SPLIT = '<path d="M52 2L42 26L60 40L36 62L50 90M60 40L82 34M36 62L14 56" fill="none" stroke="#1f2c4a" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>';
  var STONE = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M10 60C6 30 26 10 52 10S96 32 92 62S72 94 48 94S14 88 10 60Z" fill="#7d8aa8"/><path d="M12 52C10 28 28 10 52 10S94 30 91 54S70 80 48 80S15 76 12 52Z" fill="#b4bdd0"/><path d="M30 34Q40 22 54 24" fill="none" stroke="#dfe4ee" stroke-width="7" stroke-linecap="round"/></svg>';
  var EDDY = '<svg viewBox="-50 -50 100 100" aria-hidden="true"><path d="M0 0C6-8 18-2 14 10S-12 24-20 8S-10-28 10-28S42-6 34 18S-6 46-28 32" fill="none" stroke="#8794b5" stroke-width="7" stroke-linecap="round"/></svg>';
  var PAD = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 50L88 30A43 43 0 1 1 66 10Z" fill="#6f9a5c"/><path d="M50 50L20 40M50 50L30 78M50 50L66 82" stroke="#4d7540" stroke-width="5" stroke-linecap="round"/><circle cx="36" cy="28" r="9" fill="#f2b8a2"/></svg>';
  var LAVA = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M8 54C8 26 28 12 52 12S94 30 92 56S72 90 48 90S8 82 8 54Z" fill="#b93f26"/><path d="M20 54C20 34 34 24 52 24S82 36 80 56S64 78 48 78S20 74 20 54Z" fill="#ef8a3c"/><circle class="pop" cx="42" cy="46" r="9" fill="#f3cd8c"/><circle class="pop p2" cx="62" cy="58" r="6" fill="#f3cd8c"/></svg>';
  var BOLT = '<svg class="bolt" viewBox="0 0 100 100" aria-hidden="true"><path d="M58 12L28 56H48L40 90L74 42H53Z" fill="#f3cd8c" stroke="#1f2c4a" stroke-width="5" stroke-linejoin="round"/></svg>';
  /* from above, the head to the top */
  var CROC = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 4C62 4 64 22 66 34C78 40 78 66 66 78C60 88 54 92 50 98C46 92 40 88 34 78C22 66 22 40 34 34C36 22 38 4 50 4Z" fill="#8fb35a"/><path d="M50 46V84M40 54V72M60 54V72" stroke="#5f8236" stroke-width="6" stroke-linecap="round"/><path d="M41 22L44 27L47 22M53 22L56 27L59 22" fill="none" stroke="#f3f2ee" stroke-width="3" stroke-linecap="round"/><g fill="#f3f2ee"><circle cx="37" cy="36" r="9"/><circle cx="63" cy="36" r="9"/></g><g fill="#131312"><circle cx="37" cy="34" r="4.5"/><circle cx="63" cy="34" r="4.5"/></g><circle cx="45" cy="10" r="2" fill="#5f8236"/><circle cx="55" cy="10" r="2" fill="#5f8236"/></svg>';
  function block(land) { return land === "Swamp" ? PAD : land === "Volcano" ? LAVA : EDDY; }
  /* where friend i stands: on the left while waiting, on the right once over */
  function slot(s, i) { return (i + .5) * R.TALL / s.kin.length - .5; }
  function place(x, y) { return "--x:" + x + ";--y:" + y; }
  function plans(s) { return hold < 0 || plan < 0 ? null : R.under(s.hand[s.turn][hold], spin, plan); }
  function pick(name, key, all, on) { return '<div class="levels" role="group" aria-label="' + name + '">' + all.map(function (n, i) { return '<button type="button" data-k="' + key + i + '" aria-pressed="' + (n === on) + '">' + n + "</button>"; }).join("") + "</div>"; }
  var SIDES = ["Alone", "Together"], LEVELS = Object.keys(R.STEEP);
  var bridge = {
    fresh: river,
    /* a river from before the landscapes */
    old: function (s) { return !s.kin; },
    draw: function (s) {
      var t = trip(), me = s.turn, h, c, at = s.over ? null : plans(s), ok = at && R.lies(s, at), next = s.land === "Storm" && !s.over && s.sky[0] || [], name = s.over || s.alone ? "" : NAMES[me] + ", ";
      K.put("players", "");
      if (s.over) K.say(s.won ? "Everyone made it!" : "Out of pieces", s.won ? "" : s.saved + " of " + s.kin.length + " got over.");
      else if (!s.on) K.say(s.land, DANGER[s.land]);
      else K.say(name + K.count(s.left, "piece") + " left", s.count > 1 ? "" : hold < 0 ? "Pick a piece. Tap it again to turn it." : at && ok ? "Tap it on the water to place it." : "Tap the water, or drag the piece there.");
      h = '<div class="river r-' + s.land.toLowerCase() + (s.over ? s.won ? " won" : " over" : "") + '"><b class="swell"></b>' + (s.land === "Storm" ? '<b class="rain"></b>' : "") + '<i class="bank"></i><i class="bank east"></i><div class="in">';
      for (c = 0; c < W * R.TALL; c++) {
        var d = s.wood[c], rock = s.ground[c] === 1, no = s.ground[c] === 2, on = at && at.indexOf(c) >= 0, hit = next.indexOf(c) >= 0, what = rock ? "rock" : no ? "no wood here" : d ? "wood, holds " + d.h + (d.t ? ", burns in " + d.t : "") : "water";
        h += '<button type="button" class="wet1' + (rock ? " rock" : no ? " eddy" : d ? " wood" : "") + (d && d.t === 1 ? " hot1" : "") + (on ? ok ? " plan" : " plan no" : "") + '" data-k="c' + c + '" style="grid-column:' + (c % W + 2) + ";grid-row:" + (Math.floor(c / W) + 1) + '" aria-label="Row ' + (Math.floor(c / W) + 1) + ", column " + (c % W + 1) + ", " + what + (hit ? ", lightning next" : "") + (on ? ", your piece" : "") + '">' + (rock ? STONE : no ? block(s.land) : d ? '<svg viewBox="0 0 100 100" aria-hidden="true">' + plank(0, 0, 100, d.p) + (d.h < 2 ? SPLIT : "") + (d.t ? '<circle cx="50" cy="45" r="25" fill="#1f2c4a"/><text x="50" y="58" text-anchor="middle" font-size="37" font-weight="800" fill="' + (d.t < 2 ? "#ef8a3c" : "#f3f2ee") + '">' + d.t + "</text>" : "") + "</svg>" : "") + (on ? '<span><svg viewBox="0 0 100 100" aria-hidden="true">' + plank(0, 0, 100, hue(s, s.hand[me][hold], me)) + "</svg></span>" : "") + (hit ? BOLT : "") + "</button>";
      }
      s.crocs.forEach(function (o, i) { h += '<div class="croc" data-i="k' + i + '" style="' + place(o.c % W + 1, Math.floor(o.c / W)) + '"><i style="rotate:' + (o.d < 0 ? 0 : 180) + 'deg">' + CROC + "</i></div>"; });
      s.kin.forEach(function (load, i) { h += '<div class="pal' + (load > 1 ? " big" : "") + '" data-i="f' + i + '" style="' + place(i < s.saved ? W + 1 : 0, slot(s, i)) + ";--d:" + -(i * .47).toFixed(2) + 's">' + K.bud(FULL[i], true) + "</div>"; });
      K.put("board", h + "</div></div>");
      if (s.over) return K.put("tools", '<div class="keys">' + (s.won ? K.button("next", "Next river", "go") : K.button("retry", "Try again", "go")) + K.button("menu", "Change", "mute") + "</div>");
      if (!s.on) return K.put("tools", '<div class="lands" role="group" aria-label="Landscape">' + R.LANDS.map(function (l, i) { return '<button type="button" class="r-' + l.toLowerCase() + '" data-k="d' + i + '" aria-pressed="' + (l === t.land) + '" aria-label="' + l + (t.done[kind(t, l)] ? ", crossed" : "") + '">' + (t.done[kind(t, l)] ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l5 5 9-11" fill="none" stroke="#f3f2ee" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>' : "") + "</button>"; }).join("") + "</div>" + pick("Players", "w", SIDES, t.side) + pick("Level", "l", LEVELS, t.level) + '<div class="keys">' + K.button("play", s.count ? "Continue" : "Play", "go") + (s.count ? K.button("retry", "Restart", "mute") : "") + "</div>");
      var mate = s.alone ? [] : s.hand[1 - me];
      K.put("tools", '<div class="hand" role="group" aria-label="Your pieces">' + s.hand[me].map(function (k, n) { return '<button type="button" data-k="h' + n + '" aria-pressed="' + (n === hold) + '" aria-label="Piece ' + (n + 1) + ", " + R.spun(k, 0).length + ' squares">' + shape(k, n === hold ? spin : 0, hue(s, k, me)) + "</button>"; }).join("") + '</div><div class="mate"><span role="img" aria-label="' + (s.alone ? "" : "The next pieces of " + NAMES[1 - me]) + '">' + mate.map(function (k) { return shape(k, 0, 1 - me); }).join("") + "</span>" + K.button("menu", "Menu", "quit") + "</div>");
    },
    press: function (k, s, n) {
      if (Date.now() < swallow) return; var t = trip();
      if (k === "play") { s.on = true; K.save(); K.render(); return el.tools.querySelectorAll(".hand button").forEach(function (b, i) { FX.move(b, [{ transform: "translateY(40%) scale(.7)", opacity: 0 }, { transform: "none", opacity: 1 }], 300, { delay: i * 60, fill: "backwards" }); }); }
      if (k === "next") { t.land = R.LANDS[(R.LANDS.indexOf(t.land) + 1) % R.LANDS.length]; return again(false); }
      if (k === "retry") return again(true);
      if (k === "menu") { if (s.over) return again(false); if (K.blocked()) return; s.on = false; hold = plan = -1; K.save(); return K.render(); }
      if (!s.on) { if (k[0] === "d") t.land = R.LANDS[n]; else if (k[0] === "w") t.side = SIDES[n]; else if (k[0] === "l") t.level = LEVELS[n]; else return; return again(false); }
      if (s.over || K.blocked()) return;
      if (k[0] === "h" && n === hold) { spin = (spin + 1) % 4; K.render(); return FX.move(K.q('[data-k="' + k + '"] .bit'), [{ transform: "rotate(-90deg)" }, { transform: "rotate(8deg)", offset: .7 }, { transform: "none" }], 280); }
      if (k[0] === "h") { hold = n; spin = 0; plan = -1; K.render(); return FX.move(K.q('[data-k="' + k + '"] .bit'), [{ transform: "none" }, { transform: "translateY(-12%) scale(1.15)" }, { transform: "none" }], 280); }
      if (k[0] !== "c") return; if (hold < 0) return el.tools.querySelectorAll(".hand .bit").forEach(function (b) { FX.shake(b, 4); });
      var at = plans(s); if (at && at.indexOf(n) >= 0) { if (R.lies(s, at)) return lay(s); return FX.shake(el.board.querySelector(".in"), 3); }
      plan = n; K.render(); el.board.querySelectorAll(".plan span").forEach(function (b) { FX.move(b, [{ transform: "scale(.6)" }, { transform: "scale(1.06)" }, { transform: "none" }], 240); });
    },
    go: function (d, k, n) { if (k[0] === "c") focus("c" + ((n % W + d[0] + W) % W + W * ((Math.floor(n / W) + d[1] + R.TALL) % R.TALL))); },
    /* what was under way when the page closed goes on */
    enter: function (s) { if (s.on && !s.over && s.count) parade(s); },
    stop: function () { hold = plan = -1; spin = 0; if (tug && tug.n) tug.n.remove(); tug = null; }
  };
  /* on: the same river from the start, without the choices */
  function again(on) { K.hush(); K.fresh(); var s = K.state(); s.on = on; K.save(); K.render(); FX.move(el.board.firstChild, [{ opacity: .3, transform: "scale(.97)" }, { opacity: 1, transform: "none" }], 260); }
  function lay(s) {
    var at = R.lay1(s, hold, spin, plan); if (!at) return; hold = plan = -1; spin = 0; K.save(); buzz(15); parade(s, 300);
    /* it drops on the water, and the water jumps */
    at.forEach(function (c, i) { var b = K.box("c" + c); if (!b.firstChild) return; var p = K.mid(b); FX.move(b.firstChild, [{ transform: "translateY(-45%) scale(1.2)", opacity: .6 }, { transform: "translateY(6%) scale(.96)", opacity: 1, offset: .6 }, { transform: "none" }], 320, { delay: i * 30, fill: "backwards" }); FX.ring(p[0], p[1], p[2] * .75, "#8794b5", .2 + i * .04); FX.burst(p[0], p[1], { n: 5, v: 130, up: true, c: ["#8fa3d1", "#f3f2ee"], s: p[2] * .07, wait: .2 + i * .04 }); });
  }
  function done(s) {
    R.settle(s); if (!s.over) { K.save(); return K.render(); }
    var t = trip(), k = kind(t); if (s.won) { t.n[k] = (t.n[k] || 0) + 1; t.done[k] = 1; } K.moved();
    if (s.won) { buzz([30, 40, 60]); FX.confetti(); } else FX.shake(el.board.firstChild, 5);
  }
  /* one friend after the other, square by square, until the way is cut. Then the landscape moves, and maybe opens a new way */
  function parade(s, rest) {
    if (FX.still) { while (R.walkOver(s)); if (s.due) { R.nature(s); while (R.walkOver(s)); } return done(s); }
    var w = s.saved < s.kin.length && R.way(s); if (!w) { if (!s.due) return done(s); if (rest) { K.wait(function () { gale(s); }, rest); return K.render(); } return gale(s); }
    var i = s.saved, load = s.kin[i], T = load > 1 ? 190 : 135, y0 = slot(s, i), stops = [[0, y0], [0, Math.floor(w.path[0] / W)]].concat(w.path.map(function (c) { return [c % W + 1, Math.floor(c / W)]; })), total, a; stops.push([W + 1, stops[stops.length - 1][1]], [W + 1, y0]); total = (stops.length - 1) * T;
    K.wait(function () { a.cancel(); R.walkOver(s); K.save(); K.wait(function () { parade(s); }, 90); K.render(); FX.move(piece("f" + i).firstChild, [{ transform: "none" }, { transform: "translateY(-30%) rotate(8deg)" }, { transform: "none" }], 320); }, total + 20); K.render();
    var n = piece("f" + i), u = K.mid(K.box("c0"))[2], g = el.board.querySelector(".in").getBoundingClientRect(), X = g.width / (W + 2), Y = g.height / R.TALL, frames = [];
    stops.forEach(function (p, k) { var x = p[0] * X, y = (p[1] - y0) * Y, m = stops.length - 1; frames.push({ transform: "translate(" + x + "px, " + y + "px) scale(1.06, .92)", offset: k / m }); if (k < m) { var q = stops[k + 1]; frames.push({ transform: "translate(" + (x + q[0] * X) / 2 + "px, " + ((y + (q[1] - y0) * Y) / 2 - u * (load > 1 ? .18 : .32)) + "px) scale(.95, 1.08) rotate(" + (k % 2 ? 6 : -6) + "deg)", offset: (k + .5) / m }); } });
    a = n.animate(frames, { duration: total, easing: "linear", fill: "forwards" }); n.style.zIndex = 3;
    w.path.forEach(function (c, k) {
      var d = s.wood[c], b = K.box("c" + c), t = (k + 2) * T; if (!d) return FX.move(b.firstChild, [{ transform: "none" }, { transform: "scale(1.05, .94)" }, { transform: "none" }], 200, { delay: t });
      if (d.h > load) { FX.move(b.firstChild, [{ transform: "none" }, { transform: "translateY(7%) rotate(3deg)" }, { transform: "none" }], 260, { delay: t }); setTimeout(function () { var v = b.isConnected && b.querySelector("svg"); if (v) v.insertAdjacentHTML("beforeend", SPLIT); }, t + 60); return; }
      /* the wood has no more to give: it breaks behind them */
      crack(b.firstChild, t + T); FX.move(b.firstChild, [{ opacity: 0 }, { opacity: 0 }], total - t - T + 400, { delay: t + T }); splash(K.mid(b), u * .8, (t + T) / 1000 + .1);
    });
  }
  /* the landscape moves once */
  function gale(s) {
    var was = s.crocs.map(function (o) { return o.c; }), o = R.nature(s), lost = o.lost.concat(o.burnt, o.bolt.filter(function (b) { return b.p >= 0; }), o.bite.filter(function (b) { return b.gone; })), busy = lost.length + o.drift.length + o.bite.length + o.bolt.length + s.crocs.length;
    K.save(); if (!busy) { if (R.way(s)) return parade(s); return done(s); }
    /* the wood that goes is still on the page: a copy of it sinks */
    lost.forEach(function (l) { var b = K.box("c" + l.c).firstChild; if (b && b.tagName === "svg") copy(b, [{ transform: "none", opacity: 1 }, { transform: o.lost.indexOf(l) >= 0 ? "translateY(60%) scale(.8)" : "translateY(10%) rotate(14deg) scale(.5)", opacity: 0 }], 420); });
    K.wait(function () { parade(s); }, lost.length || o.bite.length ? 460 : 300); K.render();
    var u = K.mid(K.box("c0"))[2], Y = el.board.querySelector(".in").getBoundingClientRect().height / R.TALL;
    function burst(c, cols, up) { var p = K.mid(K.box("c" + c)); FX.ring(p[0], p[1], u * .8, cols[0], .05); FX.burst(p[0], p[1], { n: 12, v: 210, up: up, c: cols, s: u * .1, wait: .05 }); }
    o.drift.forEach(function (c) { var b = K.box("c" + c).firstChild; if (b) FX.move(b, [{ transform: "translateY(" + -Y + "px)" }, { transform: "translateY(4%)", offset: .8 }, { transform: "none" }], 300); });
    s.crocs.forEach(function (k, i) { var d = Math.floor(was[i] / W) - Math.floor(k.c / W); if (d) FX.move(piece("k" + i), [{ transform: "translateY(" + d * Y + "px)" }, { transform: "none" }], 300); });
    o.bite.forEach(function (b) { buzz(25); burst(b.c, [WOOD[b.p], "#f3f2ee"], true); s.crocs.forEach(function (k, i) { if (Math.abs(k.c - b.c) === W) { var y = (b.c - k.c) / W * Y * .55; FX.move(piece("k" + i), [{ transform: "none" }, { transform: "translateY(" + y + "px) scale(1.15)", offset: .35 }, { transform: "none" }], 420); } }); });
    o.burnt.forEach(function (b) { burst(b.c, ["#ef8a3c", "#f3cd8c", "#b93f26"], true); });
    o.bolt.forEach(function (b) { var p = K.mid(K.box("c" + b.c)); FX.ring(p[0], p[1], u * .9, "#f3cd8c", 0); if (b.p >= 0) burst(b.c, ["#f3cd8c", WOOD[b.p], "#f3f2ee"], true); });
    if (o.bolt.length) { FX.move(el.board.querySelector(".swell"), [{ background: "#f3f2ee", opacity: .5 }, { background: "#f3f2ee", opacity: 0, offset: .5 }, { background: "#f3f2ee", opacity: .3, offset: .6 }, { background: "#f3f2ee", opacity: 0 }], 260); buzz(20); }
  }
  /* a piece is dragged from the hand. Under a finger it shows a little higher, so it stays in sight */
  el.tools.addEventListener("pointerdown", function (e) { var b = e.target.closest(".hand button"); if (!b || e.button || K.id() !== "the-bridge" || K.blocked()) return; tug = { p: e.pointerId, k: +b.getAttribute("data-k").slice(1), x: e.clientX, y: e.clientY, up: e.pointerType === "touch" ? 46 : 0, n: null }; });
  addEventListener("pointermove", function (e) {
    if (!tug || e.pointerId !== tug.p || K.id() !== "the-bridge") return; if (!tug.n && Math.hypot(e.clientX - tug.x, e.clientY - tug.y) < 9) return; var s = K.state();
    if (!tug.n) { if (hold !== tug.k) { hold = tug.k; spin = 0; } plan = -1; K.render(); tug.n = document.createElement("div"); tug.n.className = "carry"; tug.n.innerHTML = shape(s.hand[s.turn][hold], spin, hue(s, s.hand[s.turn][hold], s.turn)); K.game.appendChild(tug.n); }
    var x = e.clientX, y = e.clientY - tug.up, g = el.board.querySelector(".in").getBoundingClientRect(), cx = Math.floor((x - g.left) / (g.width / (W + 2))) - 1, cy = Math.floor((y - g.top) / (g.height / R.TALL)), c = cx >= -1 && cx <= W && cy >= 0 && cy < R.TALL ? cy * W + Math.max(0, Math.min(W - 1, cx)) : -1;
    tug.n.style.transform = "translate(" + x + "px, " + y + "px)"; tug.n.style.opacity = c < 0 ? 1 : 0; if (c !== plan) { plan = c; K.render(); }
  });
  function drop(e) { if (!tug || e.pointerId !== tug.p) return; if (tug.n) { tug.n.remove(); swallow = Date.now() + 350; } tug = null; }
  addEventListener("pointerup", drop); addEventListener("pointercancel", drop);

  /* the rules in help.js draw with these */
  K.plank = plank; K.STONE = STONE; K.EDDY = EDDY; K.SPLIT = SPLIT; K.CROC = CROC; K.BOLT = BOLT; K.LAVA = LAVA;
  return { "thin-ice": ice, "the-bridge": bridge };
};
