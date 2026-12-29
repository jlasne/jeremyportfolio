/* /games: the small effects, on one canvas above the page that lets every touch through. The loop stops when nothing is left to draw.
   With reduced motion, every effect is skipped and the game goes on at once */
(function () {
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches, cv = document.createElement("canvas"), x = cv.getContext("2d"), all = [], raf = 0, last = 0, W = 0, H = 0, K = 1;
  var MIX = ["#e98f58", "#f3cd8c", "#a9c4b1", "#46567c", "#f3f2ee"];
  cv.className = "fx"; cv.setAttribute("aria-hidden", "true");
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function tick(now) {
    var dt = last ? Math.min((now - last) / 1000, .04) : .016; last = now; x.setTransform(K, 0, 0, K, 0, 0); x.clearRect(0, 0, W, H);
    all = all.filter(function (p) {
      p.t += dt; if (p.t < 0) return true; var k = p.t / p.life; if (k >= 1) return false;
      if (p.ring) { x.globalAlpha = 1 - k; x.beginPath(); x.arc(p.x, p.y, p.ring * (1 - Math.pow(1 - k, 3)), 0, 7); x.strokeStyle = p.c; x.lineWidth = p.w * (1 - k) + .5; x.stroke(); }
      /* the shell flies from its player to the square, on a curve */
      else if (p.to) { var u = 1 - k; x.globalAlpha = 1; x.fillStyle = p.c; for (var i = 0; i < 5; i++) { var q = Math.max(0, k - i * .045), v = 1 - q; x.globalAlpha = 1 - i * .2; x.beginPath(); x.arc(v * p.x + q * p.to[0], v * p.y + q * p.to[1] - Math.sin(q * Math.PI) * p.up, p.s * (1 + Math.sin(q * Math.PI) * .7) * (1 - i * .15), 0, 7); x.fill(); } }
      else {
        p.vy += p.g * dt; p.vx *= 1 - p.drag * dt; p.vy *= 1 - p.drag * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.spin * dt;
        x.globalAlpha = Math.min(1, (1 - k) * 2.5); x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = p.c;
        if (p.flat) { x.scale(1, Math.cos(p.a * 2.3)); x.fillRect(-p.s, -p.s * .6, p.s * 2, p.s * 1.2); } else { x.beginPath(); x.arc(0, 0, p.s * (1 - k * .6), 0, 7); x.fill(); } x.restore();
      }
      return true;
    });
    x.globalAlpha = 1; if (all.length) raf = requestAnimationFrame(tick); else { raf = last = 0; cv.remove(); }
  }
  function add(p) {
    if (still) return; all.push(p); if (raf) return;
    W = innerWidth; H = innerHeight; K = Math.min(devicePixelRatio || 1, 2); cv.width = W * K; cv.height = H * K; document.body.appendChild(cv); raf = requestAnimationFrame(tick);
  }
  window.FX = {
    still: still, MIX: MIX,
    burst: function (X, Y, o) { for (var i = 0; i < o.n; i++) { var a = o.up ? rnd(-2.5, -.65) : rnd(0, 6.3), v = rnd(.25, 1) * o.v; add({ t: -(o.wait || 0), life: rnd(.4, .85), x: X, y: Y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: o.g === undefined ? 500 : o.g, drag: 1.6, a: 0, spin: 0, s: rnd(.5, 1) * (o.s || 5), c: o.c[i % o.c.length] }); } },
    ring: function (X, Y, r, c, wait) { add({ t: -(wait || 0), life: .75, x: X, y: Y, ring: r, w: Math.max(3, r * .12), c: c }); },
    shell: function (X, Y, tx, ty, c) { add({ t: 0, life: .38, x: X, y: Y, to: [tx, ty], up: 90 + Math.abs(tx - X) * .12, s: 7, c: c }); },
    confetti: function (c) { for (var i = 0; i < 110; i++) { var l = i % 2; add({ t: -rnd(0, .25), life: rnd(1.6, 2.8), x: l ? -10 : innerWidth + 10, y: innerHeight * .62, vx: (l ? 1 : -1) * rnd(.15, 1) * Math.min(1300, innerWidth * 1.5), vy: -rnd(500, 1250), g: 1150, drag: .9, a: rnd(0, 6), spin: rnd(-7, 7), s: rnd(4, 8), c: (c || MIX)[i % (c || MIX).length], flat: true }); } },
    /* a native animation on one element. Runs off the main thread, and starts again each time */
    move: function (n, frames, ms, more) { if (still || !n || !n.animate) return; n.animate(frames, Object.assign({ duration: ms, easing: "cubic-bezier(.22, 1, .36, 1)" }, more)); },
    shake: function (n, d) { this.move(n, [0, -1, .8, -.55, .3, 0].map(function (v) { return { transform: "translate(" + v * d + "px, " + v * d * .35 + "px)" }; }), 380, { easing: "ease-out" }); }
  };
})();
