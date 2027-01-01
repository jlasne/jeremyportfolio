/* /games: the rules of each game, behind the "?" button. A short sentence and a small drawing for each point.
   K: the drawings of games.js and bridge.js, so the pieces look like the ones on the board */
window.Help = function (K) {
  var O = "#e98f58", S = "#a9c4b1", G = "#f3cd8c", P = "#f3f2ee", I = "#131312", LID = "#46567c", BUSH = "#5f9f58", LIT = "#5d6f9a", ICE = "#dbe6ec";
  /* a drawing is 120 by 90 */
  function pic(s) { return '<svg viewBox="0 0 120 90" aria-hidden="true">' + s + "</svg>"; }
  /* an svg of the game, as a piece of the drawing */
  function set(svg, x, y, w, h) { return svg.replace(/^<svg[^>]*viewBox="([^"]*)"[^>]*>/, '<svg x="' + x + '" y="' + y + '" width="' + w + '" height="' + (h || w) + '" viewBox="$1" overflow="visible">'); }
  function sq(x, y, w, f, t, c) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + w + '" rx="' + w * .2 + '" fill="' + f + '"/>' + (t ? '<text x="' + (x + w / 2) + '" y="' + (y + w * .73) + '" text-anchor="middle" font-size="' + w * .66 + '" font-weight="800" fill="' + (c || I) + '">' + t + "</text>" : ""); }
  function grid(x, y, w, cols, rows, f) { var s = "", i, j; for (j = 0; j < rows; j++) for (i = 0; i < cols; i++) s += f(i, j, x + i * (w + 2), y + j * (w + 2)); return s; }
  function line(d, c, w, more) { return '<path d="' + d + '" fill="none" stroke="' + (c || G) + '" stroke-width="' + (w || 4) + '" stroke-linecap="round" stroke-linejoin="round" ' + (more || "") + "/>"; }
  /* an arrow from a to b */
  function arrow(x, y, X, Y, c) { var a = Math.atan2(Y - y, X - x), p = function (t) { return " L" + (X - Math.cos(a + t) * 8).toFixed(1) + " " + (Y - Math.sin(a + t) * 8).toFixed(1); }; return line("M" + x + " " + y + "L" + X + " " + Y + "M" + X + " " + Y + p(.7) + "M" + X + " " + Y + p(-.7), c); }
  function ring(x, y, r) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="none" stroke="' + G + '" stroke-width="3"/>'; }
  function guy(p, x, y, w, mood) { return set(K.guy(p, mood), x, y, w, w * 1.1); }
  function disc(p, x, y, w, won) { return set(K.disc(p, won ? "line" : "", "", ""), x, y, w); }
  function wood(x, y, w, p) { return set('<svg viewBox="0 0 100 100">' + K.plank(0, 0, 100, p) + "</svg>", x, y, w); }
  function isle(x, y, w) { return '<rect x="' + x + '" y="' + (y + 5) + '" width="' + w + '" height="24" rx="7" fill="#a46d45"/><rect x="' + x + '" y="' + y + '" width="' + w + '" height="16" rx="6" fill="#a9d08e"/>'; }
  function ship(i, n, p, x, y, w, v, down) { return set(K.hull({ n: n, v: v }, p, down, i), x, y, v ? w / n : w, v ? w : w / n); }
  function floes(f) { return grid(21, 6, 24, 3, 3, function (i, j, x, y) { return f(i, j) ? sq(x, y, 24, ICE) : ""; }); }
  var ANY = function () { return true; };

  return {
    sudoku: [
      [pic(grid(24, 9, 22, 3, 3, function (i, j, x, y) { var v = [5, 0, 9, 0, 4, 2, 7, 0, 1][j * 3 + i]; return i === 1 && !j ? sq(x, y, 22, G, 3) : sq(x, y, 22, v ? P : "#c9c6bb", v || ""); })), "Fill every empty square with a digit from 1 to 9."],
      [pic(grid(10, 8, 9, 9, 7, function (i, j, x, y) { return i === 4 && j === 3 ? sq(x, y, 9, O, 6) : sq(x, y, 9, i === 4 || j === 3 || (i > 2 && i < 6 && j > 2 && j < 6) ? G : P); })), "Each digit appears once in a row, once in a column and once on an island of 9."],
      [pic(sq(14, 25, 38, G) + arrow(80, 45, 60, 45) + sq(86, 33, 24, O, 8)), "Tap a square, then a digit. A wrong digit counts as a mistake."]
    ],
    minesweeper: [
      [pic(grid(21, 6, 24, 3, 3, function (i, j, x, y) { return i === 1 && j === 1 ? sq(x, y, 24, P, 1, "#3f5da8") : sq(x, y, 24, BUSH); }) + ring(59, 44, 17)), "Tap a square to open it. Sleepers hide under some of them."],
      [pic(grid(21, 6, 24, 3, 3, function (i, j, x, y) { return i === 1 && j === 1 ? sq(x, y, 24, P, 2, "#3d7452") : (i === 2 && !j) || (!i && j === 2) ? sq(x, y, 24, G) + set(K.guy(0, "lost"), x + 4, y + 4, 16) : sq(x, y, 24, BUSH); })), "A number counts the sleepers in the 8 squares around it."],
      [pic(sq(36, 21, 48, BUSH) + set(K.FLAG, 40, 24, 40)), "Sure of a sleeper? Hold your finger on it, or right click, to set a flag."],
      [pic(guy(0, 8, 24, 40, "won") + guy(1, 56, 24, 40, "lost") + line("M101 14h10l-10 12h10", P, 3)), "Open all the other squares to win. If you wake a sleeper, you lose."]
    ],
    "2048": [
      [pic(set(K.bud(2), 8, 27, 36) + arrow(52, 45, 74, 45) + '<rect x="78" y="25" width="38" height="40" rx="9" fill="none" stroke="' + G + '" stroke-width="3" stroke-dasharray="5 6"/>'), "Swipe left, right, up or down. All the friends slide to that side."],
      [pic(set(K.bud(4), 2, 28, 32) + set(K.bud(4), 34, 28, 32) + arrow(70, 45, 80, 45) + set(K.bud(8), 82, 26, 36)), "Two alike that meet become one, worth double."],
      [pic(set(K.bud(2048), 30, 14, 60)), "Reach 2048 to win. When the board is full and nothing can slide, the game is over."]
    ],
    "power-of-4": [
      [pic(disc(0, 47, 2, 26) + arrow(60, 32, 60, 50) + grid(6, 60, 26, 4, 1, function (i, j, x, y) { return i === 2 ? "" : disc(i % 2, x, y, 26); })), "One turn each. Tap a column, and your disc falls to the bottom."],
      [pic([0, 1, 2, 3].map(function (i) { return disc(0, 6 + i * 27, 63 - i * 20, 26, true); }).join("")), "Line up 4 of your discs to win: across, down or diagonal."],
      [pic([0, 1, 2].map(function (i) { return disc(0, 6 + i * 27, 32, 26); }).join("") + disc(1, 87, 32, 26) + ring(100, 45, 17)), "Watch the other player, and block a line of 3."]
    ],
    "naval-battle": [
      [pic(ship(0, 5, 0, 6, 12, 90) + ship(4, 2, 0, 14, 42, 44, true) + ship(2, 3, 0, 48, 50, 62)), "Hide your 5 ships while the other looks away. Drag to move, tap to turn."],
      [pic(grid(21, 6, 24, 3, 3, function (i, j, x, y) { return sq(x, y, 24, "#2a385b"); }) + ring(59, 44, 13) + '<circle cx="59" cy="44" r="4" fill="' + G + '"/>'), "On your turn, tap a square of the other sea to fire."],
      [pic('<circle cx="34" cy="38" r="18" fill="' + G + '"/><circle cx="34" cy="38" r="8" fill="' + I + '"/>' + line("M24 72l8 8 14-16", S, 5) + '<circle cx="86" cy="38" r="8" fill="#8794b5"/>' + ring(86, 38, 17).replace(G, LID) + line("M78 66l14 14M92 66l-14 14", O, 5)), "A hit gives you another shot. In the water, the turn passes."],
      [pic(ship(1, 4, 1, 8, 32, 104, false, true)), "Sink all 5 ships first to win."]
    ],
    "thin-ice": [
      [pic(floes(ANY) + guy(0, 48, 32, 23) + [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]].map(function (d) { return '<circle cx="' + (59 + d[0] * 26) + '" cy="' + (44 + d[1] * 26) + '" r="4.5" fill="' + O + '"/>'; }).join("")), "Move one step, in any direction."],
      [pic(floes(function (i, j) { return !(i === 2 && !j); }) + guy(0, 22, 58, 23) + line("M42 56Q52 22 78 18", P, 4, 'stroke-dasharray="1 8"') + line("M76 10l8 8M92 8l-3 8M94 26l-8-3", ICE, 4)), "Then break one square, wherever nobody stands. Peaks of ice stay: nobody crosses or breaks them."],
      [pic(guy(1, 40, 14, 40, "lost") + '<path d="M0 54Q15 44 30 54T60 54T90 54T120 54V90H0Z" fill="' + LID + '"/>' + line("M0 54Q15 44 30 54T60 54T90 54T120 54", "#8794b5")), "No square left around you? You fall in, and the other wins."]
    ],
    "the-bridge": [
      [pic(isle(2, 50, 34) + isle(84, 26, 34) + wood(36, 48, 16, 0) + wood(52, 48, 16, 0) + wood(52, 32, 16, 1) + wood(68, 32, 16, 1) + '<path d="M8 50L18 32L28 50Z" fill="' + O + '"/>' + line("M102 26V6", P, 3) + '<path d="M102 5H118L113 11L118 17H102Z" fill="#e2574f"/>'), "Link the tent to the flag, and the friends walk over by themselves."],
      [pic(wood(12, 18, 22, 0) + wood(34, 18, 22, 0) + wood(56, 18, 22, 0) + wood(64, 48, 22, 1) + wood(86, 48, 22, 1) + wood(86, 26, 22, 1)), "Each turn, place one piece: drag it to the map. Tap it to turn it. Together, it is one turn each."],
      [pic(wood(14, 26, 38, 0) + arrow(58, 45, 68, 45) + set('<svg viewBox="0 0 100 100">' + K.plank(0, 0, 100, 0) + K.SPLIT + "</svg>", 74, 26, 38)), "Wood holds 2 friends, then it sinks. Islands and rocks hold all of them, so use them."],
      [pic(set(K.bud(4, true), 14, 40, 26) + set(K.bud(16, true), 62, 22, 46) + '<path d="M56 26H114L104 20Q102 4 85 4Q68 4 66 20Z" fill="' + G + '"/>'), "A friend with a hat is heavy and weighs 2. They need wood that nobody walked on."],
      [pic(set(K.CROC, 6, 10, 34) + set(K.BOLT, 78, 6, 36) + '<circle cx="59" cy="28" r="14" fill="#ff7a2f"/><text x="59" y="35" text-anchor="middle" font-size="20" font-weight="800" fill="#fff">1</text>' + line("M38 54v24M28 69l10 10 10-10", "#62b3d4", 5) + line("M74 66a10 10 0 1 1 10 10", "#62b3d4", 5)), "Each of the 5 worlds has its own danger. It is written under its name before you play."],
      [pic(guy(0, 14, 24, 40, "won") + guy(1, 66, 24, 40, "won")), "Everyone at the flag before the pieces run out, and you win. Each game can be won."]
    ]
  };
};
