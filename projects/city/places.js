/* The landmarks of the city. A project is an island, and each thing it runs stands on it as a building in the shape of what it makes.
   One entry a kind. A landmark stands on a square of 7 by 7 with its centre at 0, 0, and looks at +z. Streets go around it. Leave 2.2 between two solid things where people stand or pass.
   c.add(shape, colour, x, y, z, turn): a still piece. c.glow: a piece that shines. c.live(pieces, x, y, z): a piece that moves.
   c.block(x0, z0, x1, z1): nobody walks there. c.spot(x, z, facing, act, words, more): a place to work.
   c.tick(f): f(time, step, people at work here), at every frame. "tall" ones stand at the back of the island */
import { box, cyl, ball, ring, disc, cut, canvas, COL } from "./kit.js";

const PI = Math.PI, ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2, cl = x => Math.max(0, Math.min(1, x));

/* a desk seen from the front: whoever works there shows their face */
function desk(c, x, z, words, top = COL.white) {
  c.add(box(2, .14, .8, .07), top, x, .82, z); for (const s of [-1, 1]) c.add(box(.14, .78, .66, .06), COL.navy, x + s * .84, .39, z);
  c.add(box(.8, .05, .5, .02), COL.ink, x, .91, z - .08); c.add(box(.8, .46, .05, .02), COL.ink, x, 1.12, z + .2, .22); c.add(disc(.07), COL.orange, x, 1.13, z + .24, .22); c.add(cyl(.09, .08, .2), COL.orange, x + .76, .99, z + .05);
  c.block(x - 1, z - .4, x + 1, z + .4); c.spot(x, z - 1.5, 0, "type", words);
}
/* a letter with glasses and two legs, like the one of "Contact me" */
function subscriber(c) {
  const up = c.live([[box(.95, .68, .26, .1), COL.white], [box(.56, .05, .28, .01), COL.orange, -.2, .13, 0, 0, 0, -.62], [box(.56, .05, .28, .01), COL.orange, .2, .13, 0, 0, 0, .62],
    ...[-1, 1].flatMap(s => [[ring(.14, .035), COL.orange, s * .17, -.02, .15], [disc(.14), COL.cream, s * .17, -.02, .148], [disc(.055), COL.ink, s * .17, -.02, .156], [box(.09, .26, .09, .04), COL.white, s * .2, -.42, 0]])]); return up;
}

export const KINDS = {
  /* an arcade machine as high as a house. It runs a real little game, and its next level stands beside it in blocks */
  game: { label: "Game", tall: 6, carry: "block", set(c) {
    c.add(box(4, 5.3, 2.3, .4), COL.navy, -.8, 2.65, -1.95); for (const x of [-2.85, 1.25]) { c.add(box(.34, 5.7, 2.9, .16), COL.orange, x, 2.85, -1.8); c.add(box(.38, .34, 2.92, .14), COL.cream, x, 5.55, -1.8); }
    c.add(box(3.8, .4, 1.3, .16), COL.cream, -.8, 1.55, -.55, .16); c.add(box(3.8, 1.4, .9, .2), "#16203a", -.8, .7, -.75); c.add(box(3.8, .85, .5, .12), COL.cream, -.8, 5.12, -.75); for (let i = 0; i < 5; i++) c.glow(ball(.13, 1), i % 2 ? COL.orange : "#fff6e2", -2.2 + i * .7, 5.12, -.48);
    const s = canvas(320, 200), g = s.g; c.add(box(3.5, 2.5, .12, .14), COL.ink, -.8, 3.25, -.8, -.08); c.screen(s, 3.3, 2.06, -.8, 3.27, -.72, -.08); c.block(-3.1, -3.2, 1.5, .15);
    const stick = c.live([[cyl(.07, .07, .7), COL.ink, 0, .35, 0], [ball(.24), COL.orange, 0, .78, 0]], -1.9, 1.7, -.5), keys = [0, 1, 2].map(i => c.live([[cyl(.22, .24, .18), [COL.orange, COL.moss, COL.navy][i]]], -.6 + i * .62, 1.82 - (i % 2) * .05, -.6 + (i % 2) * .22));
    const coin = c.live([[cyl(.62, .62, .16, 32), COL.cream, 0, 0, 0, PI / 2], [cyl(.4, .4, .2, 32), COL.orange, 0, 0, 0, PI / 2]], -.8, 6.35, -1.9);
    /* the level: 3 steps, a coin, and somebody who tries it again and again */
    const st = [[2.45, 1.6, .8], [2.45, .25, 1.6], [2.45, -1.15, 2.4]]; for (const [x, z, h] of st) { c.add(box(1.25, h, 1.25, .1), COL.orange, x, h / 2, z); c.add(box(1.29, .22, 1.29, .08), COL.cream, x, h - .08, z); } c.block(1.8, -1.8, 3.1, 2.25);
    const prize = c.live([[cyl(.34, .34, .1, 24), COL.cream, 0, 0, 0, PI / 2], [cyl(.2, .2, .13, 24), COL.orange, 0, 0, 0, PI / 2]], 2.45, 5.1, -1.15); let got = 0;
    c.spot(2.45, 2.9, PI, "play", "Testing the next level", { move(t) { const k = t * .85 % 5, i = Math.floor(k), f = cl((k - i) * 1.5), from = [st[0], st[1], st[2], st[2], st[1]][i], to = [st[1], st[2], st[2], st[1], st[0]][i], y = Math.sin(f * PI) * (i === 2 ? 1.6 : 1); this.floor = from[2] + (to[2] - from[2]) * f; if (i === 2 && f > .45) got = t; return [from[0], this.floor + y, from[1] + (to[1] - from[1]) * f, 0]; } });
    desk(c, -.9, 2.8, "Coding the game");
    let run = 0, y = 0, v = 0, wait = 0; const step = i => [0, 0, 22, 22, 44, 44, 22, 0, 0, 30, 30, 0][((i % 12) + 12) % 12];
    c.tick((t, dt, busy) => {
      run += dt * (busy ? 95 : 60); wait += dt; const under = step(Math.floor((run + 92) / 46)), next = step(Math.floor((run + 126) / 46)); if (y <= under && v <= 0) { y = under; v = next > under ? 215 : 0; } v -= 560 * dt; y = Math.max(under, y + v * dt); if (y === under && v < 0) v = 0;
      stick.rotation.z = Math.sin(t * 2.6) * .35; stick.rotation.x = Math.cos(t * 1.9) * .2; keys.forEach((k, i) => k.position.y = 1.82 - (i % 2) * .05 - (Math.sin(t * 5 + i * 2.1) > .7 ? .09 : 0)); coin.rotation.y = t * 1.8; coin.position.y = 6.35 + Math.sin(t * 2) * .12; prize.rotation.y = t * 3; prize.scale.setScalar(Math.max(.001, cl((t - got - .7) * 2)));
      if (wait < .06) return; wait = 0; g.fillStyle = "#1f2c4a"; g.fillRect(0, 0, 320, 200); g.fillStyle = "#6f7da3"; for (let i = 0; i < 16; i++) g.fillRect((i * 61 - run * .2 % 976 + 976) % 340, 10 + i * 37 % 90, 3, 3);
      for (let i = Math.floor(run / 46); i < run / 46 + 8; i++) { const h = 44 + step(i), x = i * 46 - run; g.fillStyle = "#e98f58"; g.fillRect(x, 200 - h, 47, h); g.fillStyle = "#f3cd8c"; g.fillRect(x, 200 - h, 47, 9); if (i % 3 === 0 && x > 70) { g.beginPath(); g.ellipse(x + 23, 154 - h, 9 * Math.abs(Math.cos(t * 4)), 13, 0, 0, 7); g.fill(); } }
      g.save(); g.translate(92, 156 - y); g.scale(1.25, 1.25); g.rotate(v ? .12 : 0); g.fillStyle = "#f3f2ee"; g.beginPath(); g.roundRect(-17, -40, 34, 34, 10); g.fill(); const l = v ? 0 : Math.sin(run * .16) * 4; g.fillRect(-11, -8, 6, 8 + l); g.fillRect(5, -8, 6, 8 - l); g.fillStyle = "#f3cd8c"; g.strokeStyle = "#e98f58"; g.lineWidth = 3; for (const x of [-5, 12]) { g.beginPath(); g.arc(x, -25, 7.5, 0, 7); g.fill(); g.stroke(); } g.fillStyle = "#131312"; g.beginPath(); g.arc(-4, -25, 2.8, 0, 7); g.arc(13, -25, 2.8, 0, 7); g.fill(); g.restore(); s.tex.needsUpdate = true;
    });
  } },

  /* a typewriter: people write by jumping on the keys */
  blog: { label: "Blog", tall: 5, carry: "book", set(c) {
    c.add(box(5.4, .95, 4, .4), COL.orange, 0, .5, -1.1); c.add(box(5.4, 1.5, 1.7, .45), COL.orange, 0, 1.5, -2.2); c.add(box(4.5, .1, 2, .05), "#c9713f", 0, .98, -.25); c.add(box(2.2, .3, .1, .05), COL.cream, 0, 1.55, -1.33); c.block(-2.7, -3.1, 2.7, .9);
    const keys = [], cols = [COL.white, COL.cream, COL.white]; for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) { const x = -1.95 + i * .74 + j * .1, z = -.95 + j * .7; keys.push({ m: c.live([[cyl(.29, .31, .2), cols[j]], [cyl(.1, .1, .22, 10), COL.navy]], x, 1.12, z), x, z, p: 0 }); }
    const roll = c.live([[cyl(.42, .42, 5.2), COL.ink, 0, 0, 0, 0, 0, PI / 2], [cyl(.5, .5, .3), COL.cream, -2.75, 0, 0, 0, 0, PI / 2], [cyl(.5, .5, .3), COL.cream, 2.75, 0, 0, 0, 0, PI / 2], [box(3.9, 3.6, .1, .04), COL.white, 0, 1.95, -.05]], 0, 2.5, -2.2);
    const wide = [2.1, 3.2, 2.9, 3.1, 2.4], ink = [COL.ink, COL.orange, COL.orange, COL.orange, COL.moss], lines = wide.map((w, i) => { const m = c.live([[box(w, i ? .17 : .3, .06, .03), ink[i], w / 2, 0, 0]]); m.scale.x = .001; return m; }); let p = 0;
    const hop = (side, seed) => ({ floor: 1.22, move(t) { const n = Math.floor(t * 1.7 + seed), f = t * 1.7 + seed - n, k = q => { const h = Math.abs(Math.sin(q * 12.9898 + seed) * 43758.5453) % 1; return keys[6 + Math.floor(h * 2) * 6 + side * 4 + Math.floor(h * 97 % 2)]; }, a = k(n), b = k(n + 1), e = cl(f * 1.35); if (f > .74) b.p = 1; if (f < .1) a.p = 1; return [a.x + (b.x - a.x) * e, 1.22 + Math.sin(e * PI) * .95, a.z + (b.z - a.z) * e, Math.sin(n) * .5]; } });
    c.spot(-1.2, 1.7, 0, "hop", "Writing an article", hop(0, .3)); c.spot(1.2, 1.7, 0, "hop", "Writing an article", hop(1, .8));
    c.tick((t, dt, busy) => {
      const was = p; p = (p + dt * (busy ? .55 : .28)) % 6.4; if (!busy && Math.floor(was * 7) !== Math.floor(p * 7)) keys[Math.floor(Math.random() * 18)].p = 1;
      for (const k of keys) { k.p = Math.max(0, k.p - dt * 4.5); k.m.position.y = 1.12 - k.p * .13; }
      const line = Math.min(4, Math.floor(p)), f = p < 5 ? p - line : 1, x = p < 5 ? .55 - f * 1.1 : -.55 + ease(cl((p - 5) * 2)) * 1.1; roll.position.x += (x - roll.position.x) * Math.min(1, dt * 10); const out = ease(cl((p - 5.7) / .6));
      lines.forEach((m, i) => { m.scale.x = Math.max(.001, cl(p - i) * (1 - out)); m.position.set(roll.position.x - 1.6, 5.65 - i * .5, -2.17); });
    });
  } },

  /* a house that is a letter: its roof opens, and the news leaves in paper planes for the other islands */
  newsletter: { label: "Newsletter", tall: 3, carry: "letter", set(c) {
    c.add(box(5, 3, 2.1, .16), COL.white, 0, 1.55, -2.1); c.add(cut([[-2.42, .15], [2.42, .15], [0, 1.9]], .1), "#e4dfd2", 0, 0, -1.03); for (const s of [-1, 1]) c.add(box(2.95, .1, .14, .03), COL.orange, s * 1.22, .98, -.98, 0, 0, -s * .625); c.add(box(4.5, .1, 1.6, .03), COL.navy, 0, 3.02, -2.1); c.block(-2.5, -3.2, 2.5, -1);
    c.add(box(.95, 1.25, .1, .1), COL.navy, 0, .65, -.96); c.glow(ball(.06, 1), COL.cream, .3, .65, -.88);
    const flap = c.live([[cut([[-2.5, 0], [2.5, 0], [0, 2.1]], .16), COL.orange], [cyl(.34, .34, .2, 24), COL.cream, 0, 1.25, 0, PI / 2]], 0, 3.05, -1.02);
    c.add(box(2.6, .14, .85, .07), COL.cream, -1.2, .82, 1.9); for (const s of [-1, 1]) c.add(box(.14, .78, .7, .06), COL.navy, -1.2 + s * 1.1, .39, 1.9); for (let i = 0; i < 5; i++) c.add(box(.6, .07, .42, .02), i % 2 ? COL.sage : COL.white, -2 + (i % 2) * .05, .93 + i * .075, 1.9, 0, i * .25); c.add(box(.6, .06, .42, .02), COL.white, -1.05, .92, 1.9, 0, .2); c.block(-2.5, 1.45, .1, 2.35);
    c.spot(-1.2, .2, 0, "pack", "Packing the newsletter"); c.spot(1.7, .3, .35, "sort", "Sending the newsletter");
    const planes = [0, 1, 2].map(i => ({ m: c.fly([[cut([[0, .95], [-.62, -.6], [0, -.28]], .05), COL.white], [cut([[0, .95], [.62, -.6], [0, -.28]], .05), "#e9e4d6"], [box(.05, 1.15, .22, .02), COL.orange, 0, .15, -.1]]), k: -.15 - i * .36 }));
    c.tick((t, dt, busy) => {
      let open = 0; for (const o of planes) { o.k += dt * (busy ? .17 : .11); if (o.k > -.1 && o.k < .2) open = 1; if (o.k >= 1) { o.k = -.08; o.to = null; } if (o.k < 0) { o.m.visible = false; continue; } if (!o.to) o.to = c.away(); o.m.visible = true; c.glide(o.m, o.to, o.k); }
      const to = open ? .1 : PI - .06; flap.rotation.x += (to - flap.rotation.x) * Math.min(1, dt * 5);
    });
  } },

  /* a letter box you walk into: the subscribers queue, climb the ramp and jump in */
  email: { label: "Email list", tall: 2, carry: "letter", set(c) {
    c.add(box(1.3, 1.5, 1.6, .2), COL.orange, 0, .75, -2.1); c.add(box(2.9, 1.5, 3, .12), COL.navy, 0, 2.15, -1.9); c.add(cyl(1.45, 1.45, 3, 36), COL.navy, 0, 2.88, -1.9, PI / 2); c.add(cyl(1.22, 1.22, .1, 36), "#0b1122", 0, 2.88, -.4, PI / 2); c.add(box(2.44, 1.2, .1, .04), "#0b1122", 0, 2.3, -.4); c.add(cyl(1.52, 1.52, .3, 36), COL.moss, 0, 2.88, -3.2, PI / 2); c.block(-1.45, -3.4, 1.45, -.3);
    c.add(box(1.9, .16, 3.3, .06), COL.cream, 0, .82, 1, .52); for (const s of [-1, 1]) c.add(box(.14, .14, 3.3, .05), COL.orange, s * .92, .98, 1, .52); c.block(-3.4, -.6, .95, 3.1);
    const flag = c.live([[box(.16, 1.5, .16, .05), COL.orange, 0, .65, 0], [box(.16, .6, .95, .08), COL.orange, 0, 1.2, .42]], 1.6, 2.3, -1.5); let up = 0;
    const path = [[-3.1, .36, -.6], [-3, .36, 1.4], [-1.9, .36, 2.75], [-.4, .36, 2.75], [0, .55, 2.2], [0, 1.9, -.05], [0, 2.3, -1.1]], len = path.slice(1).map((b, i) => Math.hypot(...b.map((v, k) => v - path[i][k]))), all = len.reduce((a, b) => a + b);
    const line = Array.from({ length: 7 }, (_, i) => ({ m: subscriber(c), s: i * all / 7 })); c.spot(2.4, 1.1, -.55, "sort", "Welcoming subscribers"); c.spot(2.8, -1.4, -PI / 2, "build", "Fixing the flag");
    c.tick((t, dt, busy) => {
      up = Math.max(0, up - dt); flag.rotation.x += ((up > 0 ? 0 : 1.45) - flag.rotation.x) * Math.min(1, dt * 7);
      for (const o of line) { o.s += dt * (busy ? 1.15 : .6); if (o.s >= all) { o.s -= all; up = .9; } let s = o.s, i = 0; while (s > len[i]) s -= len[i++]; const a = path[i], b = path[i + 1], f = s / len[i], h = Math.abs(Math.sin(o.s * 3.4)); o.m.position.set(...a.map((v, k) => v + (b[k] - v) * f)); o.m.position.y += .1 + h * .28; const r = Math.atan2(b[0] - a[0], b[2] - a[2]); let d = r - o.m.rotation.y; o.m.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 6); o.m.rotation.z = Math.sin(o.s * 3.4) * .12; o.m.scale.set(1, .9 + h * .14, 1); const e = Math.min(1, o.s * 2.5, (all - o.s) * 2.2); o.m.scale.multiplyScalar(Math.max(.01, e)); }
    });
  } },

  /* a phone as high as a tower. A lift goes up and down its screen, which comes together piece by piece */
  app: { label: "Mobile app", tall: 7, carry: "tile", set(c) {
    c.add(box(3.4, .4, 1.6, .14), COL.navy, -.7, .2, -2.2); c.add(box(3.1, 6, .5, .45), COL.ink, -.7, 3.3, -2.2); c.add(box(2.74, 5.6, .06, .3), COL.navy, -.7, 3.3, -1.95); c.add(box(.8, .17, .05, .08), COL.ink, -.7, 5.85, -1.9); c.block(-2.4, -3, 1, -1.5);
    for (const z of [-2.75, -1.15]) c.add(box(.16, 6.2, .16, .05), COL.cream, 2.85, 3.1, z); for (let i = 0; i < 6; i++) c.add(box(.1, .1, 1.6, .03), COL.cream, 2.85, .6 + i * 1.08, -1.95, i % 2 ? .3 : -.3); c.block(1, -2.9, 3, -1);
    const lift = c.live([[box(1.7, .16, 1.7, .05), COL.orange], [box(1.7, .08, .08, .03), COL.cream, 0, .75, -.8], [box(.08, .8, .08, .03), COL.cream, -.8, .4, -.8], [box(.08, .8, .08, .03), COL.cream, .8, .4, -.8]], 1.95, .3, -1.95), high = t => .25 + (Math.sin(t * .55) * .5 + .5) * 3.6; let now = 0;
    const at = [[2.3, .75, COL.orange, 0, 5.05], [1.08, 1.1, COL.cream, -.6, 3.95], [1.08, 1.1, COL.sage, .6, 3.95], [2.3, .95, COL.white, 0, 2.75], [2.3, .6, "#5b6ea8", 0, 1.85], [1.3, .46, COL.orange, 0, 1.12]];
    const tiles = at.map(([w, h, col, x, y], i) => ({ m: c.live([[box(w, h, .16, .14), col], ...(i === 0 || i === 5 ? [[box(w * .42, .1, .18, .03), COL.ink]] : i === 3 ? [[box(1.5, .11, .18, .03), COL.orange, -.22, .18, 0], [box(1.1, .11, .18, .03), COL.ink, -.42, -.14, 0]] : i === 4 ? [[ball(.17, 1), COL.cream, -.8, 0, .04], [box(1.1, .1, .18, .03), COL.white, .15, 0, 0]] : [[ball(.22, 1), COL.navy, 0, 0, .04]])]), x: -.7 + x, y })); let p = 0;
    c.spot(1.95, -.3, -PI / 2 - .3, "build", "Building a screen", { move() { return [1.95, now + .08, -1.95]; } }); desk(c, -.9, 2.2, "Coding the app");
    c.tick((t, dt, busy) => {
      now = high(t); lift.position.y = now; p = (p + dt * (busy ? .75 : .4)) % 9; tiles.forEach((o, i) => { const e = ease(cl(p - i)), out = ease(cl((p - 8 - i * .06) / .6)), k = e * (1 - out); o.m.visible = k > .01; o.m.position.set(o.x + (1 - e) * 3, o.y + (1 - e) * (now + 1 - o.y) + Math.sin(e * PI) * .5 - out * 1.5, -1.86 + (1 - e) * 1.1); o.m.rotation.set(0, (1 - e) * 2.6, 0); o.m.scale.setScalar(Math.max(.01, .3 + .7 * k)); });
    });
  } },

  /* the ring of light of a studio, as a big wheel: its cabins are phones, and hearts go up */
  social: { label: "Social media", tall: 6.5, carry: "camera", set(c) {
    for (const s of [-1, 1]) for (const z of [-2.9, -1.5]) c.add(box(.24, 4.4, .24, .07), COL.navy, s * 1.05, 2, z, 0, 0, s * .5); c.add(cyl(.24, .24, 1.9), COL.orange, 0, 3.75, -2.2, PI / 2); c.add(box(4.6, .3, 2, .1), COL.navy, 0, .15, -2.2); c.block(-2.3, -3.2, 2.3, -1.2);
    const R = 2.5, wheel = c.live([[ring(R + .12, .11), COL.ink, 0, 0, -.12], ...Array.from({ length: 4 }, (_, i) => [box(.09, R * 2, .09, .02), COL.ink, 0, 0, -.06, 0, 0, i * PI / 4]), [cyl(.45, .45, .5), COL.orange, 0, 0, 0, PI / 2]], 0, 3.75, -2.2), shine = c.live([[ring(R, .15), "#fff3dd"]], 0, 3.75, -2.1, true);
    const cabins = Array.from({ length: 8 }, (_, i) => c.live([[box(.72, 1.12, .2, .12), COL.ink], [box(.6, .96, .04, .08), [COL.orange, COL.cream, COL.sage, COL.white][i % 4], 0, 0, .1], ...(i % 2 ? [[cyl(.17, .17, .05, 3), COL.navy, 0, 0, .13, PI / 2, PI / 2]] : [[ball(.12, 1), COL.navy, -.08, .06, .09], [ball(.12, 1), COL.navy, .08, .06, .09], [box(.17, .17, .1, .02), COL.navy, 0, -.03, .11, 0, 0, PI / 4]])]));
    c.add(cyl(1.25, 1.35, .3, 32), COL.white, -.9, .15, .9); c.add(cyl(1.1, 1.1, .06, 32), COL.orange, -.9, .32, .9); c.block(-2.2, -.4, .4, 2.2); c.spot(-.9, 3.4, .35, "dance", "Recording a reel", { y: .34, move() { return [-.9, .34, .9]; } }); c.spot(2.3, 2, -PI / 2 - .3, "film", "Filming a reel");
    const hearts = Array.from({ length: 6 }, (_, i) => ({ m: c.live([[ball(.19, 1), COL.orange, -.13, .08, 0], [ball(.19, 1), COL.orange, .13, .08, 0], [box(.29, .29, .24, .05), COL.orange, 0, -.05, 0, 0, 0, PI / 4]]), p: i / 6, x: Math.sin(i * 2.4) }));
    c.tick((t, dt, busy) => {
      const a = t * .32; wheel.rotation.z = shine.rotation.z = a; cabins.forEach((m, i) => { const q = a + i * PI / 4; m.position.set(Math.cos(q) * R, 3.75 + Math.sin(q) * R - .35, -1.92); m.rotation.z = Math.sin(t * 1.6 + i) * .08; });
      for (const o of hearts) { o.p = (o.p + dt * (busy ? .26 : .09)) % 1; const e = o.p; o.m.position.set(-.9 + o.x * 1.2 * e + Math.sin(t * 2 + o.x * 9) * .15, 2.4 + e * 4.6, .9 - e * .4); o.m.rotation.y = Math.sin(t * 1.5 + o.x * 5) * .7 + .4; o.m.scale.setScalar(Math.max(.001, Math.min(1, e * 7) * Math.min(1, (1 - e) * 4) * 1.15)); }
    });
  } },

  /* any other name: an idea, as a lamp you can work under */
  other: { label: "Something else", tall: 4, carry: "block", set(c) {
    c.add(cyl(1.5, 1.7, .4, 32), COL.navy, 0, .2, -1.9); for (let i = 0; i < 3; i++) c.add(cyl(.95 - i * .02, .95, .3, 28), i % 2 ? COL.cream : COL.orange, 0, .6 + i * .32, -1.9); c.block(-1.6, -3.4, 1.6, -.4);
    const bulb = c.live([[ball(1.75, 3), COL.cream, 0, 1.9, 0], [cyl(1.2, .8, 1.1, 28), COL.cream, 0, .5, 0]], 0, 1.35, -1.9, true), rays = c.live(Array.from({ length: 9 }, (_, i) => { const a = i * PI / 4.5; return [box(.2, .75, .2, .09), COL.orange, Math.sin(a) * 2.6, Math.cos(a) * 2.6, 0, 0, 0, -a]; }), 0, 3.3, -1.9); desk(c, -1.1, 2.4, "Working on it"); c.spot(1.9, 1.2, -.5, "chat", "Having an idea about it");
    c.tick((t, dt, busy) => { const k = 1 + Math.sin(t * (busy ? 4 : 1.6)) * .025; bulb.scale.set(k, 2 - k, k); rays.rotation.z = t * .25; rays.scale.setScalar(1 + Math.sin(t * 3) * .05); });
  } },
};
