# Paints each Thornwood map as one illustrated board: dense forest everywhere, with the clearings, trails and river cut
# out of it, so the clearings are part of the land rather than separate discs. Uses each map's real layout (maps.json,
# exported from the engine) and the Recraft forest textures in src/. Writes <season>.webp (and a preview sheet).
# Run with Pillow + numpy: python paint_maps.py [season ...]
import json, math, os, random, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
MAPS = json.load(open(os.path.join(HERE, 'maps.json')))
X0, Y0, W, H = -10, -14, 1020, 790        # the map viewBox (board.ts MAP_X, MAP_Y, MAP_W, MAP_H)
S = 3                                      # supersampling: paint at 3 px per map unit, save at 2
OUT_S = 2
CLR_R = 64                                 # clearing radius; pieces may spill onto the treeline, as on a real board
INK = (34, 24, 18)

PAL = {
    'autumn': dict(ground=(198, 166, 112), path=(214, 186, 136), river=(126, 172, 164), riverHi=(214, 236, 226),
                   accents=[(222, 118, 48), (236, 178, 58), (196, 78, 38), (240, 204, 90)], flowers=[(250, 240, 220), (226, 96, 70)],
                   pond=(104, 150, 146), reed=(110, 104, 52), grade=(1.0, 0.98, 0.92)),
    'spring': dict(ground=(206, 198, 138), path=(220, 214, 168), river=(116, 172, 182), riverHi=(220, 240, 240),
                   accents=[(238, 160, 186), (246, 206, 218), (150, 196, 92), (232, 132, 168)], flowers=[(255, 255, 255), (240, 150, 182)],
                   pond=(96, 156, 166), reed=(92, 120, 54), grade=(0.98, 1.02, 0.96)),
    'summer': dict(ground=(212, 182, 108), path=(226, 204, 146), river=(104, 166, 170), riverHi=(216, 238, 230),
                   accents=[(196, 204, 82), (232, 200, 70), (150, 170, 60), (240, 220, 120)], flowers=[(255, 246, 208), (226, 82, 44)],
                   pond=(92, 150, 152), reed=(122, 116, 48), grade=(1.02, 1.0, 0.9)),
    'winter': dict(ground=(228, 234, 238), path=(206, 216, 226), river=(152, 184, 200), riverHi=(236, 246, 250),
                   accents=[(240, 244, 248), (214, 226, 234), (182, 52, 62), (226, 236, 242)], flowers=[(255, 255, 255), (182, 52, 62)],
                   pond=(168, 196, 210), reed=(120, 132, 138), grade=(0.97, 1.0, 1.04)),
}

def P(x, y): return ((x - X0) * S, (y - Y0) * S)  # map units -> paint pixels

def bez(a, b, bend, n=40):  # same gentle curve as board.ts curve()
    mx, my, dx, dy = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dy) or 1
    c = (mx - dy / L * bend, my + dx / L * bend)
    return [((1 - t) ** 2 * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1]) for t in [i / n for i in range(n + 1)]]

def wobble(rng, amp):  # a smooth random function of angle, for organic outlines
    ph = [rng.uniform(0, 6.3) for _ in range(4)]
    return lambda a: amp * (math.sin(2 * a + ph[0]) * .5 + math.sin(3 * a + ph[1]) * .35 + math.sin(5 * a + ph[2]) * .25 + math.sin(7 * a + ph[3]) * .15)

def ring(cx, cy, rad):  # polygon from a radius function
    return [P(cx + math.cos(a) * rad(a), cy + math.sin(a) * rad(a)) for a in [i / 90 * 2 * math.pi for i in range(90)]]

def mask(size, draw_fn):
    m = Image.new('L', size, 0); draw_fn(ImageDraw.Draw(m)); return m

def thick(d, pts, w):  # a round-capped thick polyline
    pp = [P(*p) for p in pts]; d.line(pp, fill=255, width=int(w * S), joint='curve')
    for x, y in (pp[0], pp[-1]): d.ellipse([x - w * S / 2, y - w * S / 2, x + w * S / 2, y + w * S / 2], fill=255)

def smooth(m):  # blur and re-threshold a mask so its edge is clean and round (no stair steps or slivers)
    return m.filter(ImageFilter.GaussianBlur(2 * S)).point(lambda v: 255 if v > 127 else 0)

def noise(size, blur, rng):
    n = Image.fromarray((rng.random((size[1] // 8, size[0] // 8)) * 255).astype(np.uint8)).resize(size, Image.BICUBIC)
    return np.asarray(n.filter(ImageFilter.GaussianBlur(blur)), float) / 255 - .5

def paint(season):
    global X0, Y0, W, H
    m, rng = MAPS[season], random.Random(season)
    base = season[3:] if season.startswith('big') else season  # bigautumn paints like autumn
    pal = PAL.get(base) or PAL[m['corners'][0]]
    fr = m.get('frame') or dict(x=-10, y=-14, w=1020, h=790)  # the big map has a bigger frame around the same centre
    X0, Y0, W, H = fr['x'], fr['y'], fr['w'], fr['h']
    size = (W * S, H * S); R = m['regions']
    nrng = np.random.default_rng(len(season))
    # where things are: each clearing gets an organic edge
    edges_ = []
    for c in R:
        e = wobble(rng, .12); edges_.append(lambda a, e=e: CLR_R * (1 + e(a)))
    clear = smooth(mask(size, lambda d: [d.polygon(ring(c['x'], c['y'], f), fill=255) for c, f in zip(R, edges_)]))
    is_riv = lambda a, b: any({a, b} == set(e) for e in m['river'])
    paths = [bez((R[a]['x'], R[a]['y']), (R[b]['x'], R[b]['y']), (14 if i % 2 else -14)) for i, (a, b) in enumerate(m['edges']) if not is_riv(a, b)]
    def away(p, c, k=80):
        dx, dy = p['x'] - c['x'], p['y'] - c['y']; L = math.hypot(dx, dy); return (p['x'] + dx / L * k, p['y'] + dy / L * k)
    rin, rout = m['riverIn'], m['riverOut']; ci, co = R[rin['to']], R[rout['from']]
    rivs = [bez(away(rin, ci), (ci['x'], ci['y']), 22)] + [bez((R[a]['x'], R[a]['y']), (R[b]['x'], R[b]['y']), (22 if i % 2 else -22)) for i, (a, b) in enumerate(m['river'])] \
        + [bez((co['x'], co['y']), away(rout, co), -22)]
    trail = smooth(mask(size, lambda d: [thick(d, p, 20) for p in paths]))
    river = smooth(mask(size, lambda d: [thick(d, p, 40) for p in rivs]))
    open_ = np.maximum(np.maximum(np.asarray(clear), np.asarray(trail)), np.asarray(river)) > 127
    # corners (the Great Wood): one season per corner (top-left, top-right, bottom-right, bottom-left), blended across a
    # wavy seam through the middle. wts[s] is each season's per-pixel weight; plain maps have one season at weight 1.
    corners = m.get('corners')
    if corners:
        ys, xs = np.mgrid[0:size[1], 0:size[0]].astype(np.float32) / S
        xs += X0 + 70 * noise(size, 40 * S, nrng).astype(np.float32); ys += Y0 + 70 * noise(size, 40 * S, nrng).astype(np.float32)
        wx = 1 / (1 + np.exp(-(xs - 500) / 35)); wy = 1 / (1 + np.exp(-(ys - 388) / 35)); del xs, ys
        wts = dict(zip(corners, [(1 - wx) * (1 - wy), wx * (1 - wy), wx * wy, (1 - wx) * wy])); del wx, wy
        palAt = lambda x, y: PAL[corners[(0, 1, 3, 2)[(x >= 500) + 2 * (y >= 388)]]]
    else:
        wts = {base: None}; palAt = lambda x, y: pal
    def col(key):  # a palette colour, per pixel when seasons blend
        out = 0
        for sn, w in wts.items():
            c = np.array(PAL[sn][key], np.float32)
            out = out + (c if w is None else w[..., None] * c)
        return out
    # forest: the Recraft canopy texture tiled across the board (one tile is ~250 map units wide)
    tw = int(250 * S); f = 0
    for sn, w in wts.items():
        tex = Image.open(os.path.join(HERE, 'src', f"forest-{PAL[sn].get('tex', sn)}.webp")).convert('RGB').resize((tw, tw), Image.LANCZOS)
        forest = Image.new('RGB', size)
        for ty in range(0, size[1], tw):
            for tx in range(0, size[0], tw): forest.paste(tex, (tx, ty))
        fs = np.asarray(forest, np.float32) * np.array(PAL[sn]['grade'], np.float32); del forest
        f = f + (fs if w is None else fs * w[..., None]); del fs
    # ground: mottled earth for clearings and trails
    mot = noise(size, 18 * S, nrng)[..., None]; grain = noise(size, 1.2 * S, nrng)[..., None]
    ground = col('ground') * (1 + .16 * mot + .05 * grain)
    trailc = col('path') * (1 + .1 * mot + .05 * grain)
    img = np.where(open_[..., None], ground, f)
    tr = (np.asarray(trail) > 127) & ~(np.asarray(clear) > 127)
    img = np.where(tr[..., None], trailc, img)
    rv = (np.asarray(river) > 127) & ~(np.asarray(clear) > 127)
    img = np.where(rv[..., None], col('river') * (1 + .08 * mot), img)
    # the forest casts a soft shadow onto open ground, then an ink line where the trees meet it
    trees = ~open_
    fm = Image.fromarray((trees * 255).astype(np.uint8))
    sh = np.asarray(fm.transform(size, Image.AFFINE, (1, 0, -5 * S, 0, 1, -7 * S)).filter(ImageFilter.GaussianBlur(5 * S)), float) / 255
    img = np.where(~trees[..., None], img * (1 - .38 * sh[..., None]), img)
    edge = np.asarray(fm.filter(ImageFilter.MaxFilter(2 * S + 1)), int) - np.asarray(fm, int) > 0
    rim = Image.fromarray((rv * 255).astype(np.uint8)); redge = (np.asarray(rim.filter(ImageFilter.MaxFilter(2 * S + 1)), int) - np.asarray(rim, int) > 0) & ~trees
    img[edge | redge] = INK
    out = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8))
    d = ImageDraw.Draw(out)
    cl = np.asarray(clear)
    inside = lambda x, y: 0 <= P(x, y)[0] < size[0] and 0 <= P(x, y)[1] < size[1] and cl[int(P(x, y)[1]), int(P(x, y)[0])] > 127
    # river: white flow lines
    for p in rivs:
        for i in range(2, len(p) - 2, 5):
            (x1, y1), (x2, y2) = p[i], p[i + 2]
            if inside(x1, y1): continue
            o = rng.uniform(-8, 8); d.line([P(x1, y1 + o), P(x2, y2 + o)], fill=palAt(x1, y1)['riverHi'], width=int(1.6 * S))
    # trails: footprint dots
    for p in paths:
        L = 0; prev = p[0]
        for q in p[1:]:
            seg = math.hypot(q[0] - prev[0], q[1] - prev[1]); L += seg
            if L >= 12:
                L = 0; nx, ny = -(q[1] - prev[1]) / (seg or 1), (q[0] - prev[0]) / (seg or 1); side = 3 if rng.random() < .5 else -3
                x, y = q[0] + nx * side, q[1] + ny * side
                if not inside(x, y): d.ellipse([*P(x - 2, y - 1.6), *P(x + 2, y + 1.6)], fill=(250, 246, 236))
            prev = q
    # clearing details by terrain
    for c in R:
        cx, cy, t = c['x'], c['y'], c['terrain']; pal = palAt(cx, cy)
        for _ in range(140):  # dirt specks
            a, r = rng.uniform(0, 6.3), CLR_R * math.sqrt(rng.random()) * .85; x, y = cx + math.cos(a) * r, cy + math.sin(a) * r
            k = rng.uniform(.5, 1.2); d.ellipse([*P(x - k, y - k * .7), *P(x + k, y + k * .7)], fill=tuple(int(v * .72) for v in pal['ground']))
        for _ in range(14):  # grass tufts
            a, r = rng.uniform(0, 6.3), CLR_R * math.sqrt(rng.random()) * .8; x, y = cx + math.cos(a) * r, cy + math.sin(a) * r
            for k in (-2.5, 0, 2.5): d.line([P(x + k * .4, y), P(x + k, y - 5)], fill=pal['reed'], width=int(1.1 * S))
        if t == 'meadow':
            for _ in range(46):
                a, r = rng.uniform(0, 6.3), rng.uniform(30, 64); x, y = cx + math.cos(a) * r, cy + math.sin(a) * r
                if rng.random() < .5: d.ellipse([*P(x - 2.2, y - 2.2), *P(x + 2.2, y + 2.2)], fill=rng.choice(pal['flowers']), outline=INK, width=1)
                else: d.line([P(x, y), P(x - 1.5, y - 4)], fill=INK, width=2); d.line([P(x + 2, y), P(x + 2.5, y - 4)], fill=INK, width=2)
        if t == 'marsh':
            for _ in range(2):
                a = rng.uniform(0, 6.3); x, y = cx + math.cos(a) * 46, cy + math.sin(a) * 40; rx, ry = rng.uniform(12, 17), rng.uniform(7, 10)
                d.ellipse([*P(x - rx - 1.5, y - ry - 1.5), *P(x + rx + 1.5, y + ry + 1.5)], fill=INK)
                d.ellipse([*P(x - rx, y - ry), *P(x + rx, y + ry)], fill=pal['pond'])
                d.line([P(x - rx * .4, y - ry * .2), P(x + rx * .2, y - ry * .2)], fill=pal['riverHi'], width=int(1.4 * S))
            for _ in range(10):
                a, r = rng.uniform(0, 6.3), rng.uniform(36, 64); x, y = cx + math.cos(a) * r, cy + math.sin(a) * r
                for k in (-3, 0, 3): d.line([P(x + k * .6, y), P(x + k, y - 7)], fill=pal['reed'], width=int(1.3 * S))
    out = out.resize((W * OUT_S, H * OUT_S), Image.LANCZOS)
    out.save(os.path.join(HERE, f'{season}.webp'), quality=86)
    return out

if __name__ == '__main__':
    seasons = sys.argv[1:] or list(MAPS)
    ims = [paint(s) for s in seasons]
    if len(ims) > 1:
        tw = 1020; th = int(tw * H / W); sheet = Image.new('RGB', (tw * 2 + 10, th * 2 + 10), (30, 26, 22))
        for i, im in enumerate(ims): sheet.paste(im.resize((tw, th), Image.LANCZOS), ((i % 2) * (tw + 10), (i // 2) * (th + 10)))
        sheet.save(os.path.join(HERE, 'sheet.jpg'), quality=88)
    print('ok')
