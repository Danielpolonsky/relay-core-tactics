"""Builds dist/fonts/relay-display.ttf — RELAY's own chunky rounded display face.

Every glyph is a centre-line skeleton (polylines and arcs) stroked with a thick
round pen. Overlapping contours are allowed (non-zero fill), so joins come out
round without any boolean geometry. Lower-case letters map to the capitals.

Run:  python3 tools/make-display-font.py
"""
import math, os
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

UPM = 1000
SW = 176            # stroke width (heavy)
H = SW / 2
Y0, Y1 = H, 700 - H  # baseline / cap-height centre lines
YM = (Y0 + Y1) / 2
SB = 46             # side bearing


def arc(cx, cy, rx, ry, a0, a1, step=6):
    n = max(2, int(abs(a1 - a0) / step) + 1)
    return [(cx + rx * math.cos(math.radians(a0 + (a1 - a0) * i / (n - 1))),
             cy + ry * math.sin(math.radians(a0 + (a1 - a0) * i / (n - 1)))) for i in range(n)]


def ell(cx, cy, rx, ry):
    p = arc(cx, cy, rx, ry, 90, 450)
    return p


def seq(*parts):
    out = []
    for part in parts:
        pts = part if isinstance(part, list) else [part]
        for p in pts:
            if not out or math.dist(out[-1], p) > 0.5:
                out.append(p)
    return out


# ---------------------------------------------------------------- glyph skeletons
def G(w, *strokes):
    return (w, [s if isinstance(s, list) else [s] for s in strokes])


def bowl_right(x0, ytop, ybot, xr):
    """horizontal from x0 at ytop, round right side down to ybot, back to x0."""
    r = (ytop - ybot) / 2
    xa = xr - r
    return seq((x0, ytop), (xa, ytop), arc(xa, ytop - r, r, r, 90, -90), (x0, ybot))


def glyphs():
    g = {}
    W = 460
    g['A'] = G(500, [(0, Y0), (250, Y1), (500, Y0)], [(110, 240), (390, 240)])
    g['B'] = G(440, [(0, Y0), (0, Y1)], bowl_right(0, Y1, YM, 400), bowl_right(0, YM, Y0, 440))
    g['C'] = G(470, arc(250, YM, 250, Y1 - YM, 40, 320))
    g['D'] = G(470, [(0, Y0), (0, Y1)], seq((0, Y1), (200, Y1), arc(200, YM, 270, Y1 - YM, 90, -90), (0, Y0)))
    g['E'] = G(400, [(400, Y1), (0, Y1), (0, Y0), (400, Y0)], [(0, YM), (330, YM)])
    g['F'] = G(390, [(390, Y1), (0, Y1), (0, Y0)], [(0, YM), (320, YM)])
    g['G'] = G(480, seq(arc(250, YM, 250, Y1 - YM, 42, 360)), [(500, YM), (290, YM)])
    g['H'] = G(450, [(0, Y0), (0, Y1)], [(450, Y0), (450, Y1)], [(0, YM), (450, YM)])
    g['I'] = G(0, [(0, Y0), (0, Y1)])
    g['J'] = G(380, seq((380, Y1), (380, 230), arc(190, 230, 190, 145, 0, -180)))
    g['K'] = G(440, [(0, Y0), (0, Y1)], [(440, Y1), (0, 300)], [(150, 395), (450, Y0)])
    g['L'] = G(380, [(0, Y1), (0, Y0), (380, Y0)])
    g['M'] = G(560, [(0, Y0), (0, Y1), (280, 250), (560, Y1), (560, Y0)])
    g['N'] = G(460, [(0, Y0), (0, Y1), (460, Y0), (460, Y1)])
    g['O'] = G(520, ell(260, YM, 260, Y1 - YM))
    g['P'] = G(430, [(0, Y0), (0, Y1)], bowl_right(0, Y1, 300, 430))
    g['Q'] = G(520, ell(260, YM, 260, Y1 - YM), [(330, 200), (540, -10)])
    g['R'] = G(440, [(0, Y0), (0, Y1)], bowl_right(0, Y1, 310, 430), [(220, 310), (450, Y0)])
    r1, r2 = (Y1 - YM) / 2 + 6, (YM - Y0) / 2 + 6
    g['S'] = G(430, seq(arc(215, Y1 - r1, 215, r1, 25, 270), arc(215, Y0 + r2, 225, r2, 90, -160)))
    g['T'] = G(460, [(0, Y1), (460, Y1)], [(230, Y1), (230, Y0)])
    g['U'] = G(460, seq((0, Y1), (0, 260), arc(230, 260, 230, 175, 180, 360), (460, Y1)))
    g['V'] = G(500, [(0, Y1), (250, Y0), (500, Y1)])
    g['W'] = G(700, [(0, Y1), (170, Y0), (350, 470), (530, Y0), (700, Y1)])
    g['X'] = G(470, [(0, Y1), (470, Y0)], [(470, Y1), (0, Y0)])
    g['Y'] = G(480, [(0, Y1), (240, 330)], [(480, Y1), (240, 330), (240, Y0)])
    g['Z'] = G(430, [(0, Y1), (430, Y1), (0, Y0), (430, Y0)])
    # digits — slightly narrower, tabular-ish
    g['0'] = G(430, ell(215, YM, 215, Y1 - YM))
    g['1'] = G(260, [(0, Y1 - 120), (230, Y1), (230, Y0)])
    rt = 150
    g['2'] = G(420, seq(arc(205, Y1 - rt, 205, rt, 160, -20), (0, Y0), (420, Y0)))
    g['3'] = G(420, seq(arc(200, Y1 - r1 + 4, 200, r1 - 4, 150, -90)), seq(arc(200, Y0 + r2 + 4, 220, r2 + 4, 90, -150)))
    g['4'] = G(440, [(330, Y0), (330, Y1), (0, 230), (440, 230)])
    rb = 160
    g['5'] = G(420, seq((410, Y1), (20, Y1), (0, Y0 + 2 * rb - 10), arc(210, Y0 + rb, 210, rb, 125, -150)))
    rb6 = 165
    g['6'] = G(430, ell(215, Y0 + rb6, 215, rb6), seq(arc(215, Y0 + rb6, 215, rb6, 180, 180), arc(330, Y0 + rb6, 330, Y1 - Y0 - rb6, 180, 82)))
    g['7'] = G(420, [(0, Y1), (420, Y1), (150, Y0)])
    g['8'] = G(440, ell(220, Y1 - 135, 180, 135), ell(220, Y0 + 155, 220, 155))
    g['9'] = G(430, ell(215, Y1 - rb6, 215, rb6), seq(arc(100, Y1 - rb6, 330, Y1 - Y0 - rb6, 0, -98)))
    # punctuation
    g['.'] = G(0, [(0, Y0)])
    g[','] = G(40, [(40, Y0 + 10), (0, -90)])
    g[':'] = G(0, [(0, Y0)], [(0, 420)])
    g[';'] = G(40, [(40, 420)], [(40, Y0 + 10), (0, -90)])
    g['!'] = G(0, [(0, Y1), (0, 290)], [(0, Y0)])
    g['?'] = G(380, seq(arc(190, Y1 - 140, 190, 140, 165, -60), (190, 300)), [(190, Y0)])
    g["'"] = G(0, [(0, Y1 + 20), (0, 520)])
    g['’'] = G(40, [(40, Y1 + 20), (0, 500)])
    g['‘'] = G(40, [(0, Y1 + 20), (40, 500)])
    g['"'] = G(150, [(0, Y1 + 20), (0, 520)], [(150, Y1 + 20), (150, 520)])
    g['-'] = G(240, [(0, 330), (240, 330)])
    g['/'] = G(330, [(0, -40), (330, Y1 + 40)])
    g['+'] = G(330, [(0, 330), (330, 330)], [(165, 165), (165, 495)])
    g['×'] = G(280, [(0, 190), (280, 470)], [(280, 190), (0, 470)])
    g['·'] = G(0, [(0, 340)])
    g['('] = G(150, arc(330, YM, 330, 420, 128, 232))
    g[')'] = G(150, arc(-180, YM, 330, 420, 52, -52))
    g['→'] = G(500, [(0, 330), (500, 330)], [(300, 530), (500, 330), (300, 130)])
    g['←'] = G(500, [(500, 330), (0, 330)], [(200, 530), (0, 330), (200, 130)])
    g['&'] = G(520, seq((520, Y0), arc(230, 520, 135, 120, -40, 220), (330, YM - 40), arc(200, Y0 + 130, 200, 130, 70, 210), arc(200, Y0 + 130, 200, 130, 210, 360), (500, 330)))
    g['%'] = G(560, ell(110, Y1 - 110, 110, 110), ell(450, Y0 + 110, 110, 110), [(470, Y1), (90, Y0)])
    g['#'] = G(480, [(150, Y1 + 10), (110, Y0 - 10)], [(370, Y1 + 10), (330, Y0 - 10)], [(20, 470), (480, 470)], [(0, 240), (460, 240)])
    g['∷'] = G(240, [(0, 520)], [(240, 520)], [(0, 180)], [(240, 180)])
    g['◆'] = G(420, [(210, 620), (420, 330), (210, 40), (0, 330), (210, 620)], [(210, 470), (290, 330), (210, 190), (130, 330), (210, 470)])
    return g


# ---------------------------------------------------------------- stroke → outline
def split_corners(pts, limit=32):
    pieces, cur = [], [pts[0]]
    for i in range(1, len(pts)):
        cur.append(pts[i])
        if 0 < i < len(pts) - 1:
            a, b, c = pts[i - 1], pts[i], pts[i + 1]
            h1 = math.atan2(b[1] - a[1], b[0] - a[0])
            h2 = math.atan2(c[1] - b[1], c[0] - b[0])
            d = abs((math.degrees(h2 - h1) + 180) % 360 - 180)
            if d > limit:
                pieces.append(cur)
                cur = [pts[i]]
    pieces.append(cur)
    return pieces


def outline(pts, r=H, capstep=12):
    if len(pts) == 1:
        (x, y) = pts[0]
        return [(x + r * math.cos(math.radians(a)), y + r * math.sin(math.radians(a))) for a in range(0, 360, 10)]
    normals = []
    for i in range(len(pts)):
        a = pts[max(0, i - 1)]
        b = pts[min(len(pts) - 1, i + 1)]
        dx, dy = b[0] - a[0], b[1] - a[1]
        L = math.hypot(dx, dy) or 1
        normals.append((-dy / L, dx / L))
    left = [(p[0] + n[0] * r, p[1] + n[1] * r) for p, n in zip(pts, normals)]
    right = [(p[0] - n[0] * r, p[1] - n[1] * r) for p, n in zip(pts, normals)]

    def cap(p, n, flip):
        base = math.degrees(math.atan2(n[1], n[0]))
        rng = range(0, 181, capstep)
        return [(p[0] + r * math.cos(math.radians(base + (-a if flip else a))),
                 p[1] + r * math.sin(math.radians(base + (-a if flip else a)))) for a in rng]

    end = cap(pts[-1], normals[-1], True)
    start = cap(pts[0], (-normals[0][0], -normals[0][1]), True)
    poly = left + end[1:-1] + right[::-1] + start[1:-1]
    return poly


def area(poly):
    return sum(poly[i][0] * poly[i - 1][1] - poly[i - 1][0] * poly[i][1] for i in range(len(poly))) / 2


def build(path):
    gs = glyphs()
    order = ['.notdef', 'space', 'nbsp'] + [f'g{ord(c):04X}' for c in gs]
    cmap, glyf, hmtx = {32: 'space', 0xA0: 'nbsp'}, {}, {}
    pen = TTGlyphPen(None)
    glyf['.notdef'] = pen.glyph(); hmtx['.notdef'] = (500, 0)
    for nm in ('space', 'nbsp'):
        glyf[nm] = TTGlyphPen(None).glyph(); hmtx[nm] = (250, 0)
    for ch, (w, strokes) in gs.items():
        name = f'g{ord(ch):04X}'
        pen = TTGlyphPen(None)
        for s in strokes:
            for piece in split_corners(s):
                poly = outline(piece)
                if area(poly) > 0:     # TrueType outer contours run clockwise
                    poly = poly[::-1]
                poly = [(round(x + H + SB), round(y)) for x, y in poly]
                pen.moveTo(poly[0])
                for p in poly[1:]:
                    pen.lineTo(p)
                pen.closePath()
        glyph = pen.glyph()
        glyf[name] = glyph
        hmtx[name] = (int(w + SW + 2 * SB), SB)
        cmap[ord(ch)] = name
        if ch.isalpha() and ch.isupper():
            cmap[ord(ch.lower())] = name
    fb = FontBuilder(UPM, isTTF=True)
    fb.setupGlyphOrder(order)
    fb.setupCharacterMap(cmap)
    fb.setupGlyf(glyf)
    for name, g in glyf.items():
        if hasattr(g, 'flags') and g.numberOfContours > 0:
            g.flags[0] |= 0x40  # OVERLAP_SIMPLE
    metrics = {}
    for name in order:
        g = glyf[name]
        g.recalcBounds(fb.font['glyf']) if hasattr(g, 'recalcBounds') else None
        lsb = getattr(g, 'xMin', 0) if g.numberOfContours else 0
        metrics[name] = (hmtx[name][0], lsb)
    fb.setupHorizontalMetrics(metrics)
    fb.setupHorizontalHeader(ascent=860, descent=-200)
    fb.setupNameTable({'familyName': 'Relay Display', 'styleName': 'Regular', 'uniqueFontIdentifier': 'RelayDisplay-1.0',
                       'fullName': 'Relay Display', 'psName': 'RelayDisplay-Regular', 'version': 'Version 1.000',
                       'copyright': 'Original typeface drawn for RELAY Core Tactics (2026).'})
    fb.setupOS2(sTypoAscender=860, sTypoDescender=-200, usWinAscent=900, usWinDescent=240, sCapHeight=700, sxHeight=700,
                usWeightClass=800, achVendID='RLAY')
    fb.setupPost()
    fb.save(path)
    return path


if __name__ == '__main__':
    out = os.path.join(os.path.dirname(__file__), '..', 'dist', 'fonts', 'relay-display.ttf')
    print('Built', build(os.path.abspath(out)))
