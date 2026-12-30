/* The rounds of a session, in minutes. Lengths are drawn on a bell curve, inside the rules below,
   and always add up to the time ahead: the session stops at the hour that was set. */
(function (out) {
  var RULE = { focus: [20, 45], rest: [5, 25], share: .2, spread: .16, long: [10, 50], most: 13, work: 42, three: 140 };
  function cl(v, a, b) { return Math.min(b, Math.max(a, v)); }
  /* a draw around m, never outside a..b */
  function bell(m, a, b, rnd) {
    for (var i = 0; i < 40; i++) { var v = m * (1 + RULE.spread * Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd())); if (v >= a && v <= b) return v; }
    return cl(m, a, b);
  }
  /* the length of a round when n of them fill t minutes, breaks included */
  function each(t, n) { return t / (n + (n - 1 + (n >= 5)) * RULE.share); }
  /* how many rounds fit in t minutes, each one as close as possible to the wanted length: 1 at least, 13 at most */
  function rounds(t, want) {
    var best = t <= RULE.focus[1] ? 1 : RULE.most, gap = best === 1 ? Math.abs(t - want) : 1e9;
    for (var n = 2; n <= RULE.most; n++) { var w = each(t, n); if (w < RULE.focus[0]) break; if (w <= RULE.focus[1] && Math.abs(w - want) < gap) { gap = Math.abs(w - want); best = n; } }
    /* from 2 h 20, 3 breaks at least */
    return t >= RULE.three ? Math.max(best, 4) : best;
  }
  /* t minutes that start with work */
  function plan(t, want, rnd) {
    rnd = rnd || Math.random; if (t <= 0) return [];
    var n = rounds(t, want), f = [], r = [], i, left, big = n >= 5 ? Math.floor(n / 2) - 1 : -1, list = [];
    if (n === 1) return [{ k: "focus", d: t }];
    /* past 42 minutes of work a round, the time left over goes to the breaks */
    var w = Math.min(each(t, n), RULE.work), share = (t - n * w) / (w * (n - 1 + (n >= 5)));
    /* 25 minutes of work at least, a little less only when a short session needs it */
    var fit = [cl(w * .8, RULE.focus[0], 25), RULE.focus[1]];
    for (i = 0; i < n; i++) f.push(bell(w, fit[0], fit[1], rnd));
    /* a break follows the work before it; in a long session the one in the middle is twice as long */
    for (i = 0; i < n - 1; i++) r.push(i === big ? bell(f[i] * share * 2, RULE.long[0], RULE.long[1], rnd) : bell(f[i] * share, RULE.rest[0], RULE.rest[1], rnd));
    /* the difference goes to the work first, then to the breaks, always inside the rules */
    [[f, function () { return fit; }], [r, function (i) { return i === big ? RULE.long : RULE.rest; }]].forEach(function (c) {
      for (var g = 0; g < 200; g++) {
        left = t - f.concat(r).reduce(function (a, b) { return a + b; }, 0); if (Math.abs(left) < 1e-6) return;
        var free = c[0].map(function (v, i) { return left > 0 ? v < c[1](i)[1] - 1e-9 : v > c[1](i)[0] + 1e-9; }), k = free.filter(Boolean).length; if (!k) return;
        free.forEach(function (y, i) { if (y) c[0][i] = cl(c[0][i] + left / k, c[1](i)[0], c[1](i)[1]); });
      }
    });
    for (i = 0; i < n; i++) { list.push({ k: "focus", d: f[i] }); if (i < n - 1) list.push({ k: "rest", d: r[i] }); }
    return list;
  }
  out.plan = plan; out.rounds = rounds; out.RULE = RULE;
})(typeof module === "object" ? module.exports : (window.rhythm = {}));
