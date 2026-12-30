/* The four tiles of the home page, drawn on one canvas. A small character in glasses goes from tile to tile,
   and each tile grows as it jumps in. Everything is a function of time, so the loop has no seam.
   Four tiles in a row where the space is wide, two by two where it is tall. */
(function () {
  var box = document.querySelector(".stage"), cv = document.createElement("canvas"), x = cv.getContext("2d");
  if (!box || !x) return;
  var A = "#e98f58", G = "#f3cd8c", I = "#131312", P = "#f3f2ee", N = "#1f2c4a", S = "#5d7f6b", M = "#a9c4b1", L = "#46567c", F = "#6d6b63", PI = Math.PI;
  var Z = ["app", "game", "com", "blog"], BG = { app: A, game: N, com: M, blog: G }, NAME = { app: ["Mobile app"], game: ["Game"], com: ["Communities", "Live, events, sponsors"], blog: ["Blog", "SEO, AEO, GEO"] };
  /* each tile: HOLD seconds on it, then the flight to the next. The way back along the row is longer */
  var HOLD = 1.98, FLY, AT, T, W = 0, H = 0, K = 1, PAD = 0, TXT = 16, row = false, g;

  /* ---- numbers ---- */
  function cl(v, a, b) { a = a || 0; b = b === undefined ? 1 : b; return v < a ? a : v > b ? b : v; }
  function mix(a, b, k) { return a + (b - a) * k; }
  function sm(v) { v = cl(v); return v * v * (3 - 2 * v); }
  function back(v) { v = cl(v) - 1; return 1 + 2.25 * v * v * v + 1.25 * v * v; }
  function bump(t, a, b) { var v = (t - a) / (b - a); return v <= 0 || v >= 1 ? 0 : 4 * v * (1 - v); }
  function damp(t, f, d) { return t < 0 ? 0 : Math.exp(-(d || 5) * t) * Math.cos(2 * PI * (f || 3.2) * t); }
  /* a throw from height a to height b that rises above both */
  function hop(a, b, rise, p) { var top = Math.min(a, b) - rise, u = Math.sqrt(a - top), v = Math.sqrt(b - top), q = (p - u / (u + v)) * (u + v); return top + q * q; }
  function at(t) { return ((t % T) + T) % T; }

  /* ---- shapes ---- */
  function disc(a, b, r, f) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fillStyle = f; x.fill(); }
  function ring(a, b, r, s, w) { x.beginPath(); x.arc(a, b, r, 0, 7); x.strokeStyle = s; x.lineWidth = w; x.stroke(); }
  function path(a, b, w, h, r) { r = Math.min(r, w / 2, h / 2); x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
  function rect(a, b, w, h, r, f) { path(a, b, w, h, r); x.fillStyle = f; x.fill(); }
  function line(s, w, p) { x.beginPath(); for (var i = 0; i < p.length; i += 4) { x.moveTo(p[i], p[i + 1]); x.lineTo(p[i + 2], p[i + 3]); } x.strokeStyle = s; x.lineWidth = w; x.lineCap = "round"; x.stroke(); }

  /* one of them, its feet on 0,0. q: how flat, air: legs up, lx ly: where it looks */
  function guy(a, b, s, o) {
    var q = o.q || 0, air = o.air || 0, leg = mix(92, 80, air), body = o.body || P, eye = body === N || body === S ? P : I, lx = o.lx === undefined ? 5 : o.lx, ly = o.ly === undefined ? 2 : o.ly, shut = 1 - .9 * (o.blink || 0);
    function pupil(X, Y, r) { x.beginPath(); x.ellipse(X, Y, r, r * shut, 0, 0, 7); x.fillStyle = eye; x.fill(); }
    x.save(); x.translate(a, b); x.scale(s * (1 + q * .55), s * (1 - q)); x.translate(0, -103); x.rotate((o.rot || 0) * PI / 180);
    line(body, 22, [-34, 55, -34, leg, 34, 55, 34, leg - air * 10]); rect(-68, -68, 136, 136, 38, body);
    if (o.bare) { pupil(-25, -8, 8.5); pupil(25, -8, 8.5); }
    else {
      x.translate(4, -8); line(A, 6.75, [-66.5, -11, -75.5, -14, 66.5, -11, 75.5, -14]); x.beginPath(); x.moveTo(-14.5, -8); x.quadraticCurveTo(0, -14, 14.5, -8); x.stroke();
      disc(-40.5, 0, 27, G); ring(-40.5, 0, 27, A, 5.4); disc(40.5, 0, 27, G); ring(40.5, 0, 27, A, 5.4); pupil(-40.5 + lx, ly, 8.1); pupil(40.5 + lx, ly, 8.1);
    }
    x.restore();
  }

  /* ---- the grid: s, ox, oy take a scene (800 by 900, standing on the floor of its tile) to the page ---- */
  function grid(t) {
    var i = 3, u, a, b, k = 1, o = {}; while (AT[i] > t) i--; u = t - AT[i]; a = b = i;
    if (u > HOLD - .04) { b = (i + 1) % 4; k = back((u - HOLD + .04) / (FLY[i] + .22)); }
    else if (u < .18) { a = (i + 3) % 4; k = back((u + FLY[a] + .04) / (FLY[a] + .22)); }
    var gap = row ? cl(W * .013, 12, 24) : cl(W * .028, 8, 18);
    if (row) { var w = W - 3 * gap, l = 0; Z.forEach(function (z, n) { var v = w * (.2 + .2 * ((n === a ? 1 - k : 0) + (n === b ? k : 0))); o[z] = { x: l, y: 0, w: v, h: H }; l += v + gap; }); }
    else {
      var C = [[0, 0], [1, 0], [1, 1], [0, 1]], wl = (W - gap) * mix(.6, .4, mix(C[a][0], C[b][0], k)), ht = (H - gap) * mix(.6, .4, mix(C[a][1], C[b][1], k));
      Z.forEach(function (z, n) { var X = C[n][0], Y = C[n][1]; o[z] = { x: X ? wl + gap : 0, y: Y ? ht + gap : 0, w: X ? W - gap - wl : wl, h: Y ? H - gap - ht : ht }; });
    }
    Z.forEach(function (z) {
      var c = o[z], m = c.w / 800, n = c.h / 900, e = row || m > n ? .72 : .5; c.s = Math.pow(Math.min(m, n), e) * Math.pow(Math.max(m, n), 1 - e);
      /* nobody stands on a label */
      if (z === "com") c.s = Math.min(c.s, (c.h - TXT * (1.05 + 1.24 * NAME.com.length)) / mix(560, 690, cl((a === 2 ? 1 - k : 0) + (b === 2 ? k : 0)))); if (z === "blog") c.s = Math.min(c.s, (c.h - TXT * 3) / 534);
      c.ox = c.x + c.w / 2 - 400 * c.s; c.oy = c.y + c.h - 900 * c.s;
      /* the phone stays under its label */
      if (z === "app") c.oy += Math.max(0, c.y + TXT * 2.55 - c.oy - 230 * c.s);
    });
    return o;
  }

  /* ---- the scenes. u: seconds since it landed there ---- */
  var STARS = [[130, 330, 7], [420, 190, 7], [700, 130, 7], [610, 240, 5], [300, 470, 5], [60, 520, 5], [-90, 260, 6], [900, 300, 6], [210, 60, 6], [540, -60, 6], [330, -180, 5], [-170, 480, 5], [980, 470, 5]];
  var CROWD = [[-60, 440, S, 1.25], [130, 410, S, 1.25], [310, 350, N, 1.25], [490, 350, G, 1.25], [670, 410, S, 1.25], [860, 440, N, 1.25], [-90, 640, N, 1.45], [70, 610, G, 1.45], [215, 590, A, 1.45], [585, 590, N, 1.45], [730, 610, A, 1.45], [890, 640, G, 1.45]];
  var scene = {
    app: function (u) {
      var y = (u < 1 ? damp(u) * 16 : damp(u - 1.02) * 18) + (u < HOLD + 2 ? 18 * bump(u, HOLD - .22, HOLD + .2) : 0);
      function key(k, a, f) { var v = u - k, j = v > 0 && v < .9 ? 1 + damp(v, 2.6) * .16 : 1; x.save(); x.translate(a, 878); x.scale(j, j); rect(-77, -77, 154, 154, 34, v > 0 && u < HOLD + 5 ? f : L); x.restore(); }
      rect(170, 230, 460, 1000, 80, I); rect(194, 254, 412, 960, 58, N); rect(336, 278, 128, 34, 17, I); key(.03, 311, G); key(1.03, 489, M);
      rect(234, 671 + y, 332, 96, 48, A); line(I, 16, [345, 719 + y, 455, 719 + y]);
    },
    game: function (u, t) {
      var k = u < .93 ? 1 : u > T - 3.6 ? back((u - T + 3.6) / .5) : 0, v = (u - .93) / .5, i, q;
      STARS.forEach(function (p, n) { x.globalAlpha = .65 + .35 * Math.sin(t / T * 8 * PI + n * 2); disc(p[0], p[1], p[2], L); }); x.globalAlpha = 1;
      rect(-700, 730, 1000, 900, 0, A); rect(-700, 730, 1000, 36, 0, G); rect(530, 610, 1000, 900, 0, A); rect(530, 610, 1000, 36, 0, G);
      if (k) { x.save(); x.translate(415, 330 + Math.sin(t / T * 14 * PI) * 8); x.scale(k * Math.max(.14, Math.abs(Math.cos(t / T * 7 * PI))), k); disc(0, 0, 58, G); ring(0, 0, 38, A, 12); x.restore(); }
      if (v > 0 && v < 1) for (i = 0; i < 8; i++) { q = 60 + 95 * (1 - Math.pow(1 - v, 3)); disc(415 + Math.cos(i * PI / 4 + .4) * q, 330 + Math.sin(i * PI / 4 + .4) * q, 11 * (1 - v), G); }
    },
    /* they sit low, and come up when it lands */
    com: function (u) {
      var on = u < HOLD, up = on ? back((u + .1) / .5) : u > T - .3 ? back((u - T + .1) / .5) : 1 - sm((u - HOLD - .25) / .5);
      CROWD.forEach(function (p, i) {
        var d = .1 + Math.abs(p[0] - 400) / 1400, j = on ? (bump(u, .45 + d, .85 + d) + bump(u, 1.05 + d, 1.45 + d)) * 40 : 0;
        guy(p[0], p[1] + 103 * p[3] + (1 - up) * 175 - j, p[3], { body: p[2], bare: true, air: j > 3 ? 1 : 0, q: on ? .16 * (bump(u, .85 + d, 1 + d) + bump(u, 1.45 + d, 1.6 + d)) : 0, blink: bump(at(u + i * 1.7) % 3.1, .2, .34) });
      });
    },
    blog: function (u) {
      var k = u < HOLD + 5 ? sm((u - .75) / .95) : 1 - sm((u - HOLD - 5) / .6);
      function row(y, w, a, b) { var p = cl((k - a) / (b - a)); line(F, 20, [160, y, 160 + w, y]); if (p > 0) line(A, 20, [160, y, 160 + w * p, y]); }
      rect(90, 640, 620, 900, 56, I); line(P, 28, [160, 722, 410, 722]); row(796, 460, 0, .55); row(858, 360, .55, 1);
    }
  };
  /* the magnifier leans on the page, is picked up, reads two lines and goes back. x, y, angle */
  var REST = [618, 505, 8], READ = [[0, REST], [.3, REST], [.62, [574, 400, 28]], [.8, [270, 792, 197]], [1.25, [612, 792, 140]], [1.38, [270, 852, 197]], [1.72, [512, 852, 152]], [1.97, REST]];
  function lens(u) { for (var i = 1; i < READ.length; i++) if (u < READ[i][0]) { var a = READ[i - 1], b = READ[i], k = sm((u - a[0]) / (b[0] - a[0])); return a[1].map(function (v, n) { return mix(v, b[1][n], k); }); } return REST; }
  function glass(m) { x.save(); x.translate(m[0], m[1]); x.rotate(m[2] * PI / 180); line(A, 32, [0, 96, 0, 205]); x.globalAlpha = .38; disc(0, 0, 84, "#fbe6bd"); x.globalAlpha = 1; ring(0, 0, 84, A, 26); x.beginPath(); x.arc(0, 0, 54, 3.7, 4.5); x.strokeStyle = P; x.lineWidth = 12; x.stroke(); x.restore(); }

  /* where it stands in a scene, and how */
  function stand(z, u) {
    var a = 400, b, j, o = { q: (u < .5 ? damp(u, 2.7, 8) * .26 : 0), blink: bump(u, 1.5, 1.64) }, low = .2 * sm((u - HOLD + .2) / .16);
    if (z === "app") { b = 671; j = (u - .45) / .57; if (u < .45) b += damp(u) * 16; else if (j < 1) { b = hop(671, 671, 120, j); o.air = 1; o.q = -.05; } else { o.q = damp(u - 1.02, 2.7, 8) * .26; b += damp(u - 1.02) * 18; } b += 18 * bump(u, HOLD - .22, HOLD + .2); o.lx = u > 1.5 ? 9 : 3; o.ly = u < 1.4 ? 7 : 0; }
    if (z === "game") { j = (u - .58) / .72; a = 140; b = 730; if (j <= 0) o.q += .2 * sm((u - .4) / .14); else if (j < 1) { a = mix(140, 662, j); b = hop(730, 610, 165, j); o.air = 1; o.rot = mix(-12, 14, j); o.q = -.06; } else { a = 662; b = 610; o.q = damp(u - 1.3, 2.7, 8) * .24; } o.lx = u < 1.7 || row ? 9 : -2; o.ly = u < 1 ? -5 : u > 1.7 && !row ? 9 : 2; }
    if (z === "com") { j = bump(u, .78, 1.2) * 80; b = 872 - j; if (j > 2) { o.air = 1; o.q = -.04; } else if (u >= 1.2) o.q = damp(u - 1.2, 2.7, 8) * .2; o.lx = u < .8 ? 0 : u < 1.6 ? 6 * Math.sin((u - .8) * 8) : row ? 9 : -9; }
    if (z === "blog") { a = 250; b = 640; j = lens(u); var k = sm((u - 1.8) / .15); o.lx = mix(cl((j[0] - 250) / 40, -9, 9), row ? -9 : 0, k); o.ly = mix(cl((j[1] - 500) / 30, -7, 9), row ? -3 : -9, k); }
    o.q += low; o.x = a; o.y = b; return o;
  }
  function size(z) { return g[z].s * (z === "com" ? 1.8 : 1.6); }
  function into(z) { var c = g[z]; x.translate(c.ox, c.oy); x.scale(c.s, c.s); }

  /* a browser that translates the page cannot reach a drawing: the titles are read in the hidden list. Other words
     than mine are cut in lines, and written smaller if one is wider than its tile at its narrowest */
  var LIST = document.querySelectorAll("ul.sr li"), told = "", mine = said(), SMALL = {};
  function said() { return [].map.call(LIST, function (e) { return e.textContent; }).join("|"); }
  function narrow() { return (row ? (W - 3 * cl(W * .013, 12, 24)) * .2 : (W - cl(W * .028, 8, 18)) * .4) - TXT * 2; }
  function translated() {
    var now = said(); if (now === mine) { SMALL = {}; return false; } if (told === now + W + TXT) return true; told = now + W + TXT; var w = narrow(); if ("letterSpacing" in x) x.letterSpacing = "-.012em";
    Z.forEach(function (k, i) {
      var b = LIST[i].querySelector("b"), s = LIST[i].querySelector("span"), f = 1, out;
      for (; f > .5; f -= .04) {
        out = []; [[b, 700], [s, 500]].forEach(function (p) { if (!p[0]) return; x.font = p[1] + " " + TXT * f + "px Figtree, sans-serif"; var l = ""; p[0].textContent.trim().split(/\s+/).forEach(function (o) { if (l && x.measureText(l + " " + o).width > w) { out.push([l, p[1]]); l = o; } else l = l ? l + " " + o : o; }); out.push([l, p[1]]); });
        if (out.length <= 4 && out.every(function (l) { x.font = l[1] + " " + TXT * f + "px Figtree, sans-serif"; return x.measureText(l[0]).width <= w; })) break;
      }
      NAME[k] = out.map(function (l) { return l[0]; }); SMALL[k] = [f, out.filter(function (l) { return l[1] === 700; }).length];
    });
    return true;
  }

  /* the line under Communities breaks in two when its tile, at its narrowest, cannot hold it */
  function subs() {
    if (translated()) return; NAME.app = ["Mobile app"]; NAME.game = ["Game"]; NAME.blog = ["Blog", "SEO, AEO, GEO"];
    var a = "Live, events, sponsors", w = row ? (W - 3 * cl(W * .013, 12, 24)) * .2 : (W - cl(W * .028, 8, 18)) * .4; x.font = "500 " + TXT + "px Figtree, sans-serif"; if ("letterSpacing" in x) x.letterSpacing = "-.012em";
    NAME.com = x.measureText(a).width > w - TXT * 1.7 ? ["Communities", "Live, events,", "sponsors"] : ["Communities", a];
  }
  function draw(t) {
    t = at(t); subs(); g = grid(t); var i = 3; while (AT[i] > t) i--; var u = t - AT[i], z = Z[i], n = Z[(i + 1) % 4], on = u < HOLD, o, f = TXT, pad = f * 1.02;
    x.setTransform(K, 0, 0, K, 0, 0); x.clearRect(0, 0, W, H + PAD); x.translate(0, PAD);
    Z.forEach(function (k, q) {
      var c = g[k], v = at(t - AT[q]); x.save(); path(c.x, c.y, c.w, c.h, RAD); x.clip(); x.fillStyle = BG[k]; x.fillRect(c.x, c.y, c.w, c.h);
      x.save(); into(k); scene[k](v, t); if (k === "blog" && !(on && k === z)) glass(lens(v)); x.restore();
      x.fillStyle = k === "game" ? P : I; x.textBaseline = "alphabetic"; var sm1 = SMALL[k] || [1, 1], f1 = f * sm1[0]; NAME[k].forEach(function (w, j) { x.font = (j < sm1[1] ? 700 : 500) + " " + f1 + "px Figtree, sans-serif"; if ("letterSpacing" in x) x.letterSpacing = "-.012em"; x.fillText(w, c.x + pad, c.y + pad + f1 * (.86 + 1.24 * j)); });
      if (on && k === z) {
        into(k); o = stand(k, u);
        if (k === "blog") { var m = lens(u), r = m[2] * PI / 180, h = u < .3 ? sm((u - .12) / .18) : 1 - sm((u - 1.86) / .1), a = o.x + 88, b = o.y - 128; glass(m); if (h > .02) line(P, 34, [a, b, mix(a, m[0] - Math.sin(r) * 165, h), mix(b, m[1] + Math.cos(r) * 165, h)]); }
        guy(o.x, o.y, k === "com" ? 1.8 : 1.6, o);
      }
      x.restore();
    });
    if (!on) {
      var p = (u - HOLD) / FLY[i], e = stand(z, HOLD - 1e-4), d = stand(n, 0), ax = g[z].ox + e.x * g[z].s, ay = g[z].oy + e.y * g[z].s, bx = g[n].ox + d.x * g[n].s, by = g[n].oy + d.y * g[n].s, dir = Math.abs(bx - ax) < W * .06 ? 0 : bx > ax ? 1 : -1, s = mix(size(z), size(n), sm(p)), sin = Math.sin(p * PI);
      guy(mix(ax, bx, p), hop(ay, by, H * (row ? [.2, .1, .24, .3][i] : [.1, .03, .12, .1][i]), p), s * (1 + .12 * sin), { air: p < .93 ? 1 : 0, q: .2 * (1 - cl(p / .12)) - .09 * sin, rot: z === "blog" ? (row ? -360 : 360) * sm(p) : Math.sin(p * PI * 2) * -14 * (dir || 1), lx: 9 * dir, ly: p < .4 && (z !== "game" || row) ? -6 : 8 });
    }
  }

  /* ---- size, time ---- */
  var RAD = 22, still = matchMedia("(prefers-reduced-motion: reduce)").matches, clock = 0, last = 0, raf = 0, seen = true, hush = 0;
  function fit() {
    var b = box.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 2.5); if (!b.width || (b.width === W && b.height === H && k === K)) return;
    var phase = T ? clock / T : 0; W = b.width; H = b.height; K = k; row = W > H * 2; PAD = Math.round(H * .3); TXT = row ? Math.min(26, W * .0158) : Math.min(W < 800 ? 20 : 24, W * .0414, H * .042); RAD = parseFloat(getComputedStyle(box).borderTopLeftRadius);
    FLY = [.72, .72, .72, row ? 1.05 : .72]; AT = [0]; for (var i = 1; i < 4; i++) AT[i] = AT[i - 1] + HOLD + FLY[i - 1]; T = AT[3] + HOLD + FLY[3]; clock = phase * T;
    cv.width = Math.round(W * K); cv.height = Math.round((H + PAD) * K); cv.style.cssText = "position:absolute;left:0;top:" + -PAD + "px;width:" + W + "px;height:" + (H + PAD) + "px;pointer-events:none"; draw(still ? 1.3 : clock);
  }
  function tick(now) { raf = 0; var dt = last ? Math.min((now - last) / 1000, .05) : 0; last = now; if (now > hush) { clock = at(clock + dt); draw(clock); } go(); }
  function go() { if (!raf && seen && !still && !buddy.wait) raf = requestAnimationFrame(tick); else if (!raf) last = 0; }
  /* the glasses need a picture that stands still while they cross it: rest(ms), or wait until told */
  window.buddy = { canvas: cv, box: box, pad: function () { return PAD; }, wait: false, rest: function (ms) { hush = performance.now() + ms; }, go: go, draw: function (t) { clock = t; draw(t); }, time: function () { return clock; } };
  box.appendChild(cv); fit();
  if (window.ResizeObserver) new ResizeObserver(fit).observe(box); else addEventListener("resize", fit);
  if (window.IntersectionObserver) new IntersectionObserver(function (e) { seen = e[e.length - 1].isIntersecting; go(); }).observe(box);
  if (document.fonts) Promise.all([document.fonts.load("700 20px Figtree"), document.fonts.load("500 20px Figtree")]).then(function () { draw(still ? 1.3 : clock); }, function () {});
  go();
})();
