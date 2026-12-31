/* /games: the rules of each game, behind the "?" button. A short sentence and a small drawing for each point.
   K: the drawings of games.js and duo.js, so the pieces look like the ones on the board */
window.Help = function (K) {
  var O = "#e98f58", S = "#a9c4b1", G = "#f3cd8c", P = "#f3f2ee", I = "#131312", LID = "#46567c", LIT = "#5d6f9a", ICE = "#dbe6ec";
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
  function slabs() { return '<path d="M0 0H20V90H0ZM100 0H120V90H100Z" fill="#4f705d"/>'; }
  function dot(n, p, x, y, w) { return set(K.germ({ n: n, p: p }), x, y, w, w * 1.25); }
  function ship(i, n, p, x, y, w, v, down) { return set(K.hull({ n: n, v: v }, p, down, i), x, y, v ? w / n : w, v ? w : w / n); }
  function floes(f) { return grid(21, 6, 24, 3, 3, function (i, j, x, y) { return f(i, j) ? sq(x, y, 24, ICE) : ""; }); }
  var ANY = function () { return true; };

  return {
    sudoku: [
      [pic(grid(24, 9, 22, 3, 3, function (i, j, x, y) { var v = [5, 0, 9, 0, 4, 2, 7, 0, 1][j * 3 + i]; return i === 1 && !j ? sq(x, y, 22, G, 3) : sq(x, y, 22, v ? P : "#c9c6bb", v || ""); })), "Fill every empty square with a digit from 1 to 9."],
      [pic(grid(10, 8, 9, 9, 7, function (i, j, x, y) { return i === 4 && j === 3 ? sq(x, y, 9, O, 6) : sq(x, y, 9, i === 4 || j === 3 || (i > 2 && i < 6 && j > 2 && j < 6) ? G : P); })), "Each digit appears once in a row, once in a column and once in a block of 9."],
      [pic(sq(14, 25, 38, G) + arrow(80, 45, 60, 45) + sq(86, 33, 24, O, 8)), "Tap a square, then a digit. A wrong digit counts as a mistake."]
    ],
    minesweeper: [
      [pic(grid(21, 6, 24, 3, 3, function (i, j, x, y) { return i === 1 && j === 1 ? sq(x, y, 24, P, 1, "#3f5da8") : sq(x, y, 24, LID); }) + ring(59, 44, 17)), "Tap a square to open it. Sleepers hide under some of them."],
      [pic(grid(21, 6, 24, 3, 3, function (i, j, x, y) { return i === 1 && j === 1 ? sq(x, y, 24, P, 2, "#3d7452") : (i === 2 && !j) || (!i && j === 2) ? sq(x, y, 24, G) + set(K.guy(0, "lost"), x + 4, y + 4, 16) : sq(x, y, 24, LID); })), "A number counts the sleepers in the 8 squares around it."],
      [pic(sq(36, 21, 48, LID) + set(K.FLAG, 40, 24, 40)), "Sure of a sleeper? Hold your finger on the square to set a flag."],
      [pic(guy(0, 8, 24, 40, "won") + guy(1, 56, 24, 40, "lost") + line("M101 14h10l-10 12h10", P, 3)), "Open all the other squares to win. If you wake a sleeper, you lose."]
    ],
    "2048": [
      [pic(set(K.bud(2), 8, 27, 36) + arrow(52, 45, 74, 45) + '<rect x="78" y="25" width="38" height="40" rx="9" fill="none" stroke="' + G + '" stroke-width="3" stroke-dasharray="5 6"/>'), "Swipe left, right, up or down. All the tiles slide to that side."],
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
      [pic(floes(function (i, j) { return !(i === 2 && !j); }) + guy(0, 22, 58, 23) + line("M42 56Q52 22 78 18", P, 4, 'stroke-dasharray="1 8"') + line("M76 10l8 8M92 8l-3 8M94 26l-8-3", ICE, 4)), "Then break one square, wherever nobody stands."],
      [pic(guy(1, 40, 14, 40, "lost") + '<path d="M0 54Q15 44 30 54T60 54T90 54T120 54V90H0Z" fill="' + LID + '"/>' + line("M0 54Q15 44 30 54T60 54T90 54T120 54", "#8794b5")), "No square left around you? You fall in, and the other wins."]
    ],
    sprouts: [
      [pic(line("M24 60Q60 10 96 52", O, 5) + dot(1, -1, 10, 42, 28) + dot(1, -1, 82, 34, 28) + dot(2, 0, 47, 14, 26)), "Draw a line from one dot to another, or back to the same dot. A new dot grows on it."],
      [pic(line("M18 24L102 66", S, 5) + line("M24 70L52 52", O, 5) + line("M62 34l14 14M76 34l-14 14", "#ef7d6b", 5)), "A line has to stay clear of all the others."],
      [pic(dot(0, 1, 2, 26, 34) + dot(1, 1, 31, 26, 34) + dot(2, 1, 60, 26, 34) + dot(3, 1, 88, 26, 34)), "A dot takes 3 lines. Each leaf is one it can still take, then it sleeps."],
      [pic(guy(0, 14, 26, 38, "won") + guy(1, 68, 26, 38, "lost")), "The last player who can draw a line wins."]
    ],
    "the-bridge": [
      [pic(slabs() + [0, 1, 2, 3].map(function (i) { return wood(20 + i * 20, 34, 20, i % 2); }).join("") + set(K.bud(2), 24, 12, 24)), "One team. Link the two banks, and the 6 friends walk over by themselves."],
      [pic(wood(12, 18, 22, 0) + wood(34, 18, 22, 0) + wood(56, 18, 22, 0) + wood(64, 48, 22, 1) + wood(86, 48, 22, 1) + wood(86, 26, 22, 1)), "One turn each, place one of your own pieces. Tap it to turn it."],
      [pic(wood(14, 26, 38, 0) + arrow(58, 45, 68, 45) + set('<svg viewBox="0 0 100 100">' + K.plank(0, 0, 100, 0) + K.SPLIT + "</svg>", 74, 26, 38)), "Wood holds 2 friends, then it sinks. You can fill the hole again."],
      [pic(set(K.STONE, 14, 25, 40) + set(K.EDDY, 68, 27, 36)), "A rock holds all of them, so use it. A whirlpool holds no wood."],
      [pic(guy(0, 14, 24, 40, "won") + guy(1, 66, 24, 40, "won")), "Bring all 6 over before your pieces run out. You win or lose together."]
    ]
  };
};
