"""Writes workout/glyphs.js: the outlines of the big type on the first screen of /workout and /workout/v2.
Run it when that type needs a new character: add it to CHARS.

    pip install fonttools brotli
    python3 scripts/glyphs.py figtree.woff2     # the variable font (latin) that Google Fonts serves
"""
import sys
from pathlib import Path

from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

CHARS = '0123456789.EasyRightHdr'
A64 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_'
HEAD = '''/* glyphs.js: the outlines of the big type on the first screen of /workout and /workout/v2. Written by scripts/glyphs.py.
   Figtree (SIL Open Font License) at its two ends, weight 300 and 900, 1000 units per em. land.js mixes the two,
   point by point, so a letter can be any weight, past both ends, and heavier at its feet than at its top.
   Each string: the two widths, then one word per contour. A number is 2 characters in base 64, plus 1024;
   a point is x and y at 300, x and y at 900; 2048 more on the first one says it is on the curve. */
export const GLYPHS = {
'''


def end(path, weight):
    font = instantiateVariableFont(TTFont(path), {'wght': weight})
    return font.getBestCmap(), font['hmtx'], font['glyf']


def two(n):
    return A64[n >> 6] + A64[n & 63]


def outline(ch, light, heavy):
    name = light[0][ord(ch)]
    a, stops, flags = light[2][name].getCoordinates(light[2])
    b, stops_b, flags_b = heavy[2][name].getCoordinates(heavy[2])
    assert len(a) == len(b) and list(stops) == list(stops_b) and list(flags) == list(flags_b), f'{ch}: the two ends do not match'
    words, start = [], 0
    for stop in stops:
        points = [(flags[i] & 1, *a[i], *b[i]) for i in range(start, stop + 1)]
        start = stop + 1
        # TrueType leaves out the point between two handles: write it in, so a point is either on the curve or a handle
        full = []
        for i, p in enumerate(points):
            q = points[(i + 1) % len(points)]
            full.append(p)
            if not p[0] and not q[0]:
                full.append((1, *((p[k] + q[k]) / 2 for k in range(1, 5))))
        first = next(i for i, p in enumerate(full) if p[0])  # a contour starts on the curve
        full = full[first:] + full[:first]
        words.append(''.join(two(round(x) + 1024 + (2048 if on else 0)) + ''.join(two(round(v) + 1024) for v in rest) for on, x, *rest in full))
    return two(light[1][name][0]) + two(heavy[1][name][0]) + ' ' + ' '.join(words)


if __name__ == '__main__':
    light, heavy = end(sys.argv[1], 300), end(sys.argv[1], 900)
    out = Path(__file__).resolve().parent.parent / 'workout' / 'glyphs.js'
    out.write_text(HEAD + ''.join(f"  '{ch}': '{outline(ch, light, heavy)}',\n" for ch in CHARS) + '};\n')
    print(out, out.stat().st_size, 'bytes')
