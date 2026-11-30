# Warrior silhouettes for the 3D pieces. Every faction shares one body (a dome-topped column, same size) and
# differs only in a few head features, so the set reads as one family. Writes <faction>.svg and sheet.png.
# The shapes are drawn big, blurred and re-thresholded so every join and tip rounds off (an organic, hand-cut look),
# then the outline is traced back into one SVG path. Run with Pillow + numpy: python silhouettes.py
import math, os
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__))
COLORS = {'badger': '#4b4f58', 'rabbit': '#d9822b', 'owl': '#7b5ea7', 'otter': '#2f7fb5',
          'fox': '#c0392b', 'hedgehog': '#8d6e3f', 'frog': '#3f9a4a', 'mole': '#c2507f'}
VB_W, VB_H = 100, 100
BASE = 94  # bottom of the column

# Shared body: a short column with a round dome on top, bowing out a little and flaring at the base.
def body():
    side = [(22 - 2.5 * math.sin(t * math.pi) - 5 * t ** 3, 54 + t * (BASE - 54)) for t in [i / 16 for i in range(17)]]
    dome = [(50 - 28 * math.cos(a), 54 - 26 * math.sin(a)) for a in [i * math.pi / 32 for i in range(1, 32)]]
    left = side[::-1]; right = [(VB_W - x, y) for x, y in side]
    return [('poly', left + dome + right)]

def mirror(shape):
    k, *a = shape
    if k == 'poly': return ('poly', [(VB_W - x, y) for x, y in a[0]])
    if k == 'ell': cx, cy, rx, ry, rot = a; return ('ell', VB_W - cx, cy, rx, ry, -rot)

def pair(shape): return [shape, mirror(shape)]

FEATURES = {
    'badger':   pair(('ell', 28, 36, 9, 9, 0)),                                     # small round ears
    'rabbit':   pair(('ell', 39, 19, 7, 17, -8)),                                   # tall ears
    'owl':      pair(('poly', [(26, 44), (11, 20), (40, 33)])),                     # ear tufts
    'otter':    [('ell', 79, 48, 15, 10, 0), ('ell', 38, 31, 6, 6, 0)],             # side view: blunt muzzle, tiny ear
    'fox':      pair(('poly', [(24, 42), (25, 4), (46, 29)])) + pair(('poly', [(24, 58), (9, 68), (24, 76)])),  # big ears, cheek ruff
    'hedgehog': [('poly', [(50 + 24 * math.cos(a - .24), 54 - 22 * math.sin(a - .24)), (50 + 43 * math.cos(a), 54 - 41 * math.sin(a)),
                           (50 + 24 * math.cos(a + .24), 54 - 22 * math.sin(a + .24))]) for a in [math.radians(d) for d in (20, 55, 90, 125, 160)]],  # spikes
    'frog':     pair(('ell', 35, 30, 13, 13, 0)),                                   # big eye bumps
    'mole':     [('poly', [(42, 32), (50, 10), (58, 32)])] + pair(('poly', [(23, 62), (5, 56), (9, 68), (5, 80), (23, 78)])),  # nose, claws
}

def svg(shapes, fill):
    out = []
    for k, *a in shapes:
        if k == 'poly': out.append('<polygon points="%s"/>' % ' '.join('%.1f,%.1f' % p for p in a[0]))
        else: cx, cy, rx, ry, rot = a; out.append(f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" transform="rotate({rot} {cx} {cy})"/>')
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {VB_W} {VB_H}"><g fill="{fill}">{"".join(out)}</g></svg>'

def raster(shapes, s):  # draw at scale s; ellipses as polygons so rotation works
    im = Image.new('L', (VB_W * s, VB_H * s), 0); d = ImageDraw.Draw(im)
    for k, *a in shapes:
        if k == 'poly': pts = a[0]
        else:
            cx, cy, rx, ry, rot = a; r = math.radians(rot)
            pts = [(cx + rx * math.cos(t) * math.cos(r) - ry * math.sin(t) * math.sin(r), cy + rx * math.cos(t) * math.sin(r) + ry * math.sin(t) * math.cos(r))
                   for t in [i * math.pi / 40 for i in range(80)]]
        d.polygon([(x * s, y * s) for x, y in pts], fill=255)
    return im

# Faces: simple ink marks printed on the front, like the eyes on wooden meeples.
# ring = eye outline, dot = pupil or nose, line = brow or whisker, arc = closed eye or smile (degrees, 0 = right, clockwise).
INK = (26, 20, 16)
FACES = {
    'badger':   [('ring', 40, 57, 5), ('ring', 60, 57, 5), ('dot', 41, 58, 2.4), ('dot', 61, 58, 2.4), ('dot', 50, 66, 2.6)],
    'rabbit':   [('ring', 41, 60, 5.5), ('ring', 59, 60, 5.5), ('dot', 41, 58, 2.6), ('dot', 59, 58, 2.6), ('arc', 47, 68, 3, 0, 180), ('arc', 53, 68, 3, 0, 180)],
    'owl':      [('ring', 39, 55, 8), ('ring', 61, 55, 8), ('dot', 42, 56, 3.4), ('dot', 64, 56, 3.4), ('line', 46, 64, 50, 69), ('line', 54, 64, 50, 69)],
    'otter':    [('ring', 60, 49, 5), ('dot', 62, 49, 2.5), ('dot', 92, 45, 2.6), ('line', 80, 54, 90, 57), ('line', 79, 57, 87, 62)],
    'fox':      [('ring', 40, 60, 5.5), ('ring', 60, 60, 5.5), ('dot', 41, 61, 2.6), ('dot', 59, 61, 2.6), ('line', 32, 50, 46, 55), ('line', 68, 50, 54, 55), ('dot', 50, 69, 2.4)],
    'hedgehog': [('ring', 41, 58, 5), ('ring', 59, 58, 5), ('dot', 42, 57, 2.4), ('dot', 60, 57, 2.4), ('dot', 50, 66, 2.8)],
    'frog':     [('ring', 35, 31, 7.5), ('ring', 65, 31, 7.5), ('dot', 37, 32, 3.2), ('dot', 67, 32, 3.2), ('arc', 50, 52, 11, 25, 155)],
    'mole':     [('arc', 42, 50, 4, 200, 340), ('arc', 58, 50, 4, 200, 340), ('dot', 50, 25, 3.2), ('arc', 50, 60, 4, 20, 160)],
}
STROKE = 1.9

def face_svg(fac):
    out = []
    for k, *a in FACES[fac]:
        if k == 'ring': out.append(f'<circle cx="{a[0]}" cy="{a[1]}" r="{a[2]}" fill="none"/>')
        elif k == 'dot': out.append(f'<circle cx="{a[0]}" cy="{a[1]}" r="{a[2]}" stroke="none" fill="#1a1410"/>')
        elif k == 'line': out.append(f'<line x1="{a[0]}" y1="{a[1]}" x2="{a[2]}" y2="{a[3]}"/>')
        else:
            cx, cy, r, a0, a1 = a; p0 = (cx + r * math.cos(math.radians(a0)), cy + r * math.sin(math.radians(a0))); p1 = (cx + r * math.cos(math.radians(a1)), cy + r * math.sin(math.radians(a1)))
            out.append(f'<path d="M{p0[0]:.2f} {p0[1]:.2f} A{r} {r} 0 0 1 {p1[0]:.2f} {p1[1]:.2f}" fill="none"/>')
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {VB_W} {VB_H}"><g stroke="#1a1410" stroke-width="{STROKE}" stroke-linecap="round">{"".join(out)}</g></svg>'

def face_png(fac, px):  # transparent ink layer covering the whole viewBox
    s = px / VB_W; im = Image.new('RGBA', (px, px), (0, 0, 0, 0)); d = ImageDraw.Draw(im); w = max(1, round(STROKE * s)); c = INK + (255,)
    for k, *a in FACES[fac]:
        if k == 'ring': cx, cy, r = a; d.ellipse([(cx - r) * s, (cy - r) * s, (cx + r) * s, (cy + r) * s], outline=c, width=w)
        elif k == 'dot': cx, cy, r = a; d.ellipse([(cx - r) * s, (cy - r) * s, (cx + r) * s, (cy + r) * s], fill=c)
        elif k == 'line':
            d.line([a[0] * s, a[1] * s, a[2] * s, a[3] * s], fill=c, width=w)
            for x, y in ((a[0], a[1]), (a[2], a[3])): d.ellipse([x * s - w / 2, y * s - w / 2, x * s + w / 2, y * s + w / 2], fill=c)
        else: cx, cy, r, a0, a1 = a; d.arc([(cx - r) * s, (cy - r) * s, (cx + r) * s, (cy + r) * s], a0, a1, fill=c, width=w)
    return im

SMOOTH = 1.5  # blur radius in viewBox units: how soft the joins and tips get

def outline(shapes, s=8):
    m = raster(shapes, s).filter(ImageFilter.GaussianBlur(SMOOTH * s))
    a = np.asarray(m) > 127
    # Moore-neighbour trace of the outer boundary, then thin to every few pixels.
    ys, xs = np.nonzero(a); start = (ys.min(), xs[ys == ys.min()].min())
    nb = [(-1, 0), (-1, 1), (0, 1), (1, 1), (1, 0), (1, -1), (0, -1), (-1, -1)]
    pts, cur, d = [start], start, 0
    while True:
        for k in range(8):
            dd = (d + 6 + k) % 8; y, x = cur[0] + nb[dd][0], cur[1] + nb[dd][1]
            if 0 <= y < a.shape[0] and 0 <= x < a.shape[1] and a[y, x]: cur, d = (y, x), dd; break
        if cur == start: break
        pts.append(cur)
    pts = pts[::3]
    return [(x / s, y / s) for y, x in pts], a

def path_svg(pts, fill):
    d = 'M' + ' L'.join('%.2f %.2f' % p for p in pts) + ' Z'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {VB_W} {VB_H}"><path fill="{fill}" d="{d}"/></svg>'

if __name__ == '__main__':
    T, S = 260, 2
    sheet = Image.new('RGB', (T * 4 + 50, T * 2 + 100), (28, 26, 24)); f = ImageFont.truetype('/System/Library/Fonts/Helvetica.ttc', 20)
    dr = ImageDraw.Draw(sheet); outlines = {}
    for i, (fac, col) in enumerate(COLORS.items()):
        shapes = body() + FEATURES[fac]
        pts, mask = outline(shapes)
        open(os.path.join(HERE, fac + '.svg'), 'w').write(path_svg(pts, '#000'))
        open(os.path.join(HERE, fac + '-face.svg'), 'w').write(face_svg(fac))
        face_png(fac, 1024).save(os.path.join(HERE, fac + '-face.png'))
        front = Image.new('RGBA', (1024, 1024), col); front.alpha_composite(face_png(fac, 1024))  # painted front, for the 3D cap
        front.convert('RGB').resize((512, 512), Image.LANCZOS).save(os.path.join(HERE, fac + '-front.png'))
        outlines[fac] = pts
        x, y = 10 + (i % 4) * (T + 10), 10 + (i // 4) * (T + 45)
        dr.rectangle([x, y, x + T, y + T], fill=(236, 226, 204))
        m = Image.fromarray((mask * 255).astype(np.uint8)).resize((T, T), Image.LANCZOS)
        sheet.paste(col, (x, y), m)
        fp = face_png(fac, T); sheet.paste(fp, (x, y), fp)
        dr.text((x + T // 2, y + T + 8), fac.capitalize(), fill=(240, 230, 210), font=f, anchor='mt')
    sheet.save(os.path.join(HERE, 'sheet.png'))
    # 2D symbols for the Artistic look: colored silhouette with an ink outline and the face, plus a soft ground shadow.
    # App loads this sheet before sprites.svg, so these a-* symbols replace the old critter art on the map and in emblems.
    syms = []
    for fac, col in COLORS.items():
        d = 'M' + ' L'.join('%.1f %.1f' % p for p in outlines[fac][::2]) + ' Z'
        face = face_svg(fac).split('>', 1)[1].rsplit('</svg>', 1)[0].replace(f'stroke-width="{STROKE}"', 'stroke-width="2.6"')
        syms.append(f'<symbol id="a-{fac}" viewBox="16 6 68 92" preserveAspectRatio="xMidYMax meet" style="overflow:visible">'
                    f'<ellipse cx="50" cy="95" rx="30" ry="4" fill="rgba(42,26,18,.3)"/>'
                    f'<path d="{d}" fill="{col}" stroke="#2a1a12" stroke-width="3.2" stroke-linejoin="round"/>{face}</symbol>')
    app = os.path.join(HERE, '..', '..', '..', 'app', 'src', 'assets', 'pieces', 'silhouettes.svg')
    open(app, 'w').write('<svg xmlns="http://www.w3.org/2000/svg">' + ''.join(syms) + '</svg>')
    import json; json.dump({'viewbox': [VB_W, VB_H], 'colors': COLORS, 'outlines': outlines}, open(os.path.join(HERE, 'outlines.json'), 'w'))
    print('ok')
