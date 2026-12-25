"""Resort: lift gear, lodge, cabins, fire pits, signs, gates, machines. Fronts face -z. Bake and pack: scenery_lib.py."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scenery_lib import *
BLK, STL, GALV, DK = '#17191c', '#a9aeb4', '#9aa1a6', '#2a2d31'
LOG, TRIM, DECK = '#a8733f', '#5a4030', '#9c7c5e'

def sheaves(x, y, n, L, up=True, r=.24):
    """A rocker assembly: n wheels under (or over) the rope, along z."""
    o = []; ym = y - r - .02 if up else y + r + .02
    for i in range(n):
        z = -L/2 + L * i / (n - 1); w = lathe([(0, -.035), (r * .82, -.035), (r, -.05), (r * .9, 0), (r, .05), (r * .82, .035), (0, .035)], 10, '#2b2d30', PLASTIC, angle=30).rot('Z', 90).move(x, ym, z); o += [w, cyl(.07, .12, 6, STL, STEEL).rot('Z', 90).move(x + .06, ym, z)]
    o += [bar((x + .1, ym - .02, -L/2 - .1), (x + .1, ym - .02, L/2 + .1), .05, .12, GALV, STEEL), bar((x - .1, ym - .02, -L/2 - .1), (x - .1, ym - .02, L/2 + .1), .05, .12, GALV, STEEL), bar((x, ym - .02, 0), (x, ym - .42, 0), .12, .16, GALV, STEEL, (0, 0, 1))]
    return o
def chair_tower():
    m = Model('chairTower'); H, g = 9.4, 2.6
    m.add(tube([(0, -7, 0), (0, 0, 0), (0, 8.75, 0)], [.42, .40, .27], 16, '#7f8b90', ENAMEL), cyl(.62, .10, 16, STL, STEEL, (0, .02, 0)), box(1.7, .5, 1.7, '#9c9a94', CONCRETE, (0, -.18, 0), .06))
    for i in range(8): a = i * pi / 4; m.add(cyl(.035, .13, 5, STL, STEEL, (.52 * cos(a), .1, .52 * sin(a))))
    m.add(box(2 * g + .5, .30, .34, '#7f8b90', ENAMEL, (0, 8.78, 0), .03), box(.62, .5, .62, '#7f8b90', ENAMEL, (0, 8.72, 0), .05), tube([(0, 9.0, 0), (0, 10.45, 0)], .07, 8, GALV, STEEL), bar((0, 10.4, -.35), (0, 10.4, .35), .1, .08, GALV, STEEL))
    m.both(sheaves(g, H, 4, 1.65), bar((.25, 8.05, 0), (g - .5, 8.66, 0), .10, .10, '#7f8b90', ENAMEL))
    # catwalks beside the wheels, ladder, number board, wrap pad
    for sx in (-1, 1):
        x = sx * (g + .62); m.add(bar((x, 8.62, -1.2), (x, 8.62, 1.2), .42, .05, GALV, STEEL))
        for z in (-1.15, 0, 1.15): m.add(bar((x + sx * .2, 8.6, z), (x + sx * .2, 9.6, z), .035, .035, GALV, STEEL, (0, 0, 1)))
        m.add(bar((x + sx * .2, 9.6, -1.15), (x + sx * .2, 9.6, 1.15), .035, .035, GALV, STEEL), bar((x + sx * .2, 9.12, -1.15), (x + sx * .2, 9.12, 1.15), .03, .03, GALV, STEEL), bar((sx * g, 8.62, 0), (x, 8.62, 0), .3, .05, GALV, STEEL))
    for x in (-.17, .17): m.add(tube([(x, 1.9, .52), (x, 8.7, .44)], .022, 5, GALV, STEEL))
    for i in range(22): y = 2 + i * .305; m.add(bar((-.17, y, .518 - (y - 1.9) * .0118), (.17, y, .518 - (y - 1.9) * .0118), .024, .024, GALV, STEEL))
    m.add(box(.62, .62, .03, '#e8b21c', ENAMEL, (0, 4.2, -.42), .01), lathe([(.52, .1), (.56, .2), (.56, 1.75), (.50, 1.85), (.42, 1.86)], 14, '#c8372a', PLASTIC, angle=40), lathe([(.565, 1.1), (.565, 1.3)], 14, '#eef1f3', PLASTIC)); m.add(lathe([(1.5, -.4), (.8, .10), (.62, .2), (.52, .24)], 14, SN, SNOW, angle=180)); m.add(snowcap(lambda x, z: 8.93, -2.8, 2.8, -.17, .17, .10, 9, 4, 4, .02, 4)); return m
def gondola_tower():
    m = Model('gondolaTower'); H, g = 14.2, 3.2
    m.add(tube([(0, -7, 0), (0, 0, 0), (0, 13.5, 0)], [.78, .72, .42], 18, '#c9ced1', ENAMEL), cyl(1.0, .14, 18, STL, STEEL, (0, .02, 0)), box(2.6, .6, 2.6, '#9c9a94', CONCRETE, (0, -.2, 0), .08))
    for y in (4.5, 9): m.add(lathe([(.60 - y * .008, y), (.64 - y * .008, y + .05), (.64 - y * .008, y + .15), (.60 - y * .008, y + .2)], 18, '#b3b9bd', ENAMEL))
    m.add(loft([[(sx * g + (.3 if sx > 0 else -.3) * 0, 13.42, -.18), (sx * g, 13.42, .18), (sx * g, 13.66, .18), (sx * g, 13.66, -.18)] for sx in (-1, 1)][:0] or [[(x, 13.6 - h, -w), (x, 13.6 - h, w), (x, 13.6 + h * .5, w), (x, 13.6 + h * .5, -w)] for x, h, w in ((-g, .14, .16), (-.5, .40, .30), (.5, .40, .30), (g, .14, .16))], '#c9ced1', ENAMEL, True, True, 30))
    m.both(sheaves(g, H, 6, 2.7, True, .27))
    for sx in (-1, 1):
        x = sx * (g + .72); m.add(bar((x, 13.35, -1.8), (x, 13.35, 1.8), .5, .05, GALV, STEEL), bar((sx * g, 13.35, 0), (x, 13.35, 0), .4, .05, GALV, STEEL))
        for z in (-1.75, -.6, .6, 1.75): m.add(bar((x + sx * .24, 13.35, z), (x + sx * .24, 14.4, z), .04, .04, GALV, STEEL, (0, 0, 1)))
        for y in (13.9, 14.4): m.add(bar((x + sx * .24, y, -1.75), (x + sx * .24, y, 1.75), .035, .035, GALV, STEEL))
    m.add(tube([(0, 13.8, 0), (0, 15.2, 0)], .08, 8, GALV, STEEL))
    for x in (-.2, .2): m.add(tube([(x, 2.2, .82), (x, 13.4, .56)], .025, 5, GALV, STEEL))
    for i in range(34): y = 2.3 + i * .32; m.add(bar((-.2, y, .82 - (y - 2.2) * .0232), (.2, y, .82 - (y - 2.2) * .0232), .026, .026, GALV, STEEL))
    m.add(box(.9, .9, .04, '#1d4f9c', ENAMEL, (0, 6, -.68), .01), lathe([(2.2, -.4), (1.3, .14), (1.0, .28), (.82, .34)], 14, SN, SNOW, angle=180)); return m
def tbar_tower():
    m = Model('tbarTower'); H, g = 5.6, 1.5
    m.add(tube([(0, -4, 0), (0, 5.2, 0)], [.2, .15], 10, '#7f8b90', ENAMEL), box(2 * g + .3, .16, .16, '#7f8b90', ENAMEL, (0, 5.2, 0), .02), lathe([(.24, .1), (.26, .2), (.26, 1.6), (.2, 1.7)], 10, '#c8372a', PLASTIC)); m.both(sheaves(g, H, 2, .5, True, .16)); m.add(lathe([(1, -.3), (.45, .1), (.25, .2)], 10, SN, SNOW, angle=180)); return m
def chair():
    """Quad chair; origin at the rope grip, travel along -z, riders face -z."""
    m = Model('chair'); F = '#3b4046'; W = 1.12
    m.add(box(.12, .16, .34, STL, STEEL, (0, -.02, 0), .03), tube([(0, -.05, 0), (0, -.5, .04), (0, -1.55, .42), (0, -1.75, .50)], .035, 7, GALV, STEEL), bar((-W, -1.75, .5), (W, -1.75, .5), .07, .07, GALV, STEEL))
    m.both(tube([(W, -1.72, .5), (W, -2.5, .42), (W, -3.02, .28), (W, -3.10, .10), (W, -3.10, -.32)], .026, 6, GALV, STEEL), tube([(W * .34, -1.75, .5), (W * .34, -2.5, .42), (W * .34, -3.05, .25)], .02, 5, GALV, STEEL))
    m.add(box(2.16, .10, .50, '#20242a', CLOTH, (0, -3.02, -.06), .035), box(2.16, .52, .09, '#20242a', CLOTH, (0, -2.62, .32), .035).copy())
    for x in (-.56, 0, .56): m.add(bar((x, -2.955, -.31), (x, -2.955, .19), .02, .012, '#0c0d0f', PLASTIC))
    # safety bar with foot rest
    m.both(tube([(W - .06, -2.05, .46), (W - .02, -2.5, -.18), (W - .06, -2.62, -.40)], .02, 5, '#d9a51e', ENAMEL)); m.add(tube([(-W + .06, -2.62, -.40), (W - .06, -2.62, -.40)], .02, 5, '#d9a51e', ENAMEL))
    m.both(tube([(.5, -2.62, -.40), (.5, -3.45, -.62)], .016, 5, '#d9a51e', ENAMEL)); m.add(tube([(-.95, -3.45, -.62), (.95, -3.45, -.62)], .02, 5, '#d9a51e', ENAMEL)); m.add(pillow((-1.05, -2.96, .16), (-.45, -2.96, .16), (-.45, -2.96, -.28), (-1.05, -2.96, -.28), .09, 4, 4)); return m
def sitter(x, coat, trou, board, seed, cls=MATTE):
    """Seated rider in chair space."""
    o = []; r = random.Random(seed); sk = '#c98f66'; y0 = -2.97
    o += [ball(.19, coat, cls, (x, y0 + .16, .06), 8, 5, (.95, .8, .85)), tube([(x, y0 + .12, .06), (x, y0 + .36, .10), (x, y0 + .56, .10), (x, y0 + .66, .07)], [.18, .185, .175, .09], 8, coat, cls), ball(.118, r.choice(['#1b1d20', '#e8e6e0', '#2f5a8a', '#b3261f']), PLASTIC, (x, y0 + .82, .04), 9, 6, (1, 1.05, 1.08)), box(.17, .075, .06, '#1a1210', GLASS, (x, y0 + .82, -.075), .02), ball(.075, sk, MATTE, (x, y0 + .755, -.045), 7, 4)]
    for s in (-1, 1): o += [tube([(x + s * .09, y0 + .09, .02), (x + s * .11, y0 + .12, -.38), (x + s * .11, y0 - .02, -.46), (x + s * .11, y0 - .36, -.42)], [.095, .085, .078, .068], 7, trou, MATTE), tube([(x + s * .17, y0 + .55, .09), (x + s * .24, y0 + .33, .02), (x + s * .13, y0 + .20, -.22)], [.07, .06, .05], 6, coat, cls), ball(.055, '#141517', MATTE, (x + s * .12, y0 + .2, -.25), 6, 4), box(.11, .13, .26, '#1a1c1f', PLASTIC, (x + s * .11, y0 - .42, -.46), .03)]
    if board == 'ski':
        for s in (-1, 1): o.append(tube([(x + s * .11, y0 - .50, .50), (x + s * .11, y0 - .52, -1.0), (x + s * .11, y0 - .44, -1.26)], [.042, .045, .03], 5, '#d8dde2', ENAMEL, flat=.25))
    else: o.append(loft([[(x + a, y0 - .50 + dy, -.42 + b) for a, b in ((-w, -.13), (w, -.13), (w, .13), (-w, .13))] for w, dy in ((.76, 0), (.76, -.02))], '#e07a1f', ENAMEL, True, True, 20).rot('Y', 0))
    return o
def chair_riders():
    m = Model('chairRiders'); m.add(sitter(-.58, '#ffffff', '#23272e', 'ski', 3, CLOTH), sitter(.02, '#20242b', '#4a4038', 'ski', 7), sitter(.66, '#c98a2b', '#23314a', 'board', 5)); return m
def tbar():
    m = Model('tbar'); m.add(box(.1, .14, .22, STL, STEEL, (0, -.02, 0), .02), cyl(.14, .16, 10, DK, PLASTIC, (0, -.3, 0)), tube([(0, -.2, 0), (0, -1.9, .5), (0, -3.6, 1.1)], .012, 4, DK, PLASTIC), tube([(0, -3.6, 1.1), (0, -4.6, 1.42)], .022, 5, '#2b2d30', PLASTIC), tube([(-.42, -4.6, 1.42), (.42, -4.6, 1.42)], .032, 6, '#d9a51e', PLASTIC)); return m
def tbar_rider():
    m = Model('tbarRider'); x, z, y = .2, 1.32, -5.35; q = []
    q += [tube([(x, y + .78, z), (x, y + 1.05, z + .02), (x, y + 1.32, z - .03), (x, y + 1.44, z - .05)], [.17, .18, .17, .08], 8, '#ffffff', CLOTH), ball(.12, '#1d2024', PLASTIC, (x, y + 1.6, z - .06), 8, 6), box(.17, .08, .06, '#1a1210', GLASS, (x, y + 1.6, z - .175), .02)]
    for s in (-1, 1): q += [tube([(x + s * .09, y + .85, z), (x + s * .13, y + .48, z - .12), (x + s * .13, y + .08, z)], [.10, .085, .07], 7, '#23272e', MATTE), box(.11, .16, .3, '#1a1c1f', PLASTIC, (x + s * .13, y + .07, z - .04), .03), tube([(x + s * .13, y - .02, z + .8), (x + s * .13, y - .02, z - .8), (x + s * .13, y + .06, z - 1.0)], [.042, .045, .03], 5, '#c8372a', ENAMEL, flat=.25), tube([(x + s * .18, y + 1.34, z), (x + s * .24, y + 1.05, z + .02), (x - .1, y + .98, z - .16)], [.07, .06, .05], 6, '#ffffff', CLOTH)]
    m.add(q); return m
def cabin_car():
    """Eight-seat gondola cabin; origin at the grip."""
    m = Model('gondolaCabin'); G = '#0d1216'
    def ring(y, w, l, r=.32): return [(sx * (w - r) + r * cos(a) , y, sz * (l - r) + r * sin(a)) for sx, sz, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for a in (rad(a0), rad(a0 + 45), rad(a0 + 90))]
    m.add(box(.14, .2, .7, STL, STEEL, (0, -.03, 0), .03), tube([(0, -.1, 0), (.0, -.9, .0), (0, -1.5, 0)], .06, 8, STL, STEEL), bar((0, -1.5, -.75), (0, -1.5, .75), .1, .1, STL, STEEL))
    for z in (-.7, .7): m.add(bar((0, -1.5, z), (0, -1.85, z), .06, .06, STL, STEEL, (0, 0, 1)))
    m.add(loft([ring(-3.95, .72, .92), ring(-3.75, .90, 1.12), ring(-3.20, .98, 1.22)], '#ffffff', PAINT, angle=50), loft([ring(-3.20, .97, 1.21), ring(-2.15, .90, 1.10)], G, GLASS, angle=50), loft([ring(-2.17, .92, 1.13), ring(-1.98, .84, 1.02), ring(-1.86, .5, .66, .2)], '#ffffff', PAINT, angle=50)); m.add(Part(ring(-1.86, .5, .66, .2), [tuple(range(12))[::-1]], '#ffffff', PAINT), Part(ring(-3.95, .72, .92), [tuple(range(12))], '#22262a', PLASTIC))
    m.both(bar((.955, -3.2, -.05), (.905, -2.16, -.05), .05, .03, DK, PLASTIC, (1, 0, 0)), bar((.96, -3.2, .8), (.90, -2.16, .74), .05, .03, DK, PLASTIC, (1, 0, 0)), bar((.96, -3.2, -.8), (.90, -2.16, -.74), .05, .03, DK, PLASTIC, (1, 0, 0)), box(.10, .5, .5, GALV, STEEL, (1.02, -3.55, .3), .02))
    m.add(pillow((-.6, -1.86, .75), (.6, -1.86, .75), (.6, -1.86, -.75), (-.6, -1.86, -.75), .22, 6, 6)); return m
def lift_station():
    """Detachable-style terminal: a long hood on two legs, bullwheel under the open end, control hut, loading gate. Rope enters at -z."""
    m = Model('liftStation'); C = '#e4e8ea'; prof = [(-1, 3.75), (-1.0, 4.4), (-.93, 5.35), (-.62, 6.05), (0, 6.32), (.62, 6.05), (.93, 5.35), (1.0, 4.4), (1, 3.75)]; W = 3.7
    zs = [(-5.6, .86, .35), (-5.2, .97, .12), (-4.2, 1, 0), (0, 1, 0), (4.2, 1, 0), (5.2, .97, .12), (5.6, .86, .35)]
    m.add(loft([[(x * W * k, y - (y - 3.75) * d * .5, z) for x, y in prof] for z, k, d in zs], C, ENAMEL, False, False, 42), rect((0, 3.78, 0), (W * .98, 0, 0), (0, 0, 5.4), '#3a3f45', PLASTIC, 6, 8).scale(1, 1, 1))
    for z, k, d in (zs[0], zs[-1]): m.add(Part([(x * W * k, y - (y - 3.75) * d * .5, z) for x, y in prof], [tuple(range(9))[::1 if z < 0 else -1]], '#2b3036', GLASS))
    m.both(bx(W - .02, W + .04, 4.36, 5.34, -4.1, 4.1, '#15324f', ENAMEL), bx(W - .1, W + .06, 3.68, 3.82, -5.2, 5.2, '#c8372a', ENAMEL))
    for z in (-2.6, 3.2): m.add(loft([[(x * a, y, z + q * b) for x, q in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for y, a, b in ((-1.5, .62, .7), (.1, .55, .6), (2.6, .42, .45), (3.8, .9, .8))], '#9c9a94', CONCRETE, angle=30))
    wh = lathe([(2.35, 3.3), (2.62, 3.28), (2.55, 3.38), (2.62, 3.48), (2.35, 3.46), (2.35, 3.3)], 28, '#d9a51e', ENAMEL, angle=30); m.add(wh.move(0, .38, -2.2)); m.add(cyl(.4, .5, 14, DK, PLASTIC, (0, 3.5, -2.2)))
    for i in range(6): a = i * pi / 3; m.add(bar((0, 3.76, -2.2), (2.4 * cos(a), 3.76, -2.2 + 2.4 * sin(a)), .12, .1, '#d9a51e', ENAMEL))
    # hut
    hx = 5.6; m.add(bx(hx - 1, hx + 1, -.6, .95, -1.4, 1.4, '#8a5a34', WOODZ), bx(hx - 1.0, hx + 1.0, 2.15, 2.5, -1.4, 1.4, '#8a5a34', WOODZ)); m.add(bx(hx - .93, hx + .93, .95, 2.15, -1.33, 1.33, '#ffcf90', GLOW))
    for x in (hx - 1, hx + 1):
        for z in (-1.38, -.45, .45, 1.38): m.add(bar((x, .9, z), (x, 2.2, z), .09, .09, '#e9e2d2', ENAMEL, (0, 0, 1)))
    m.add(slab([(hx - 1.5, 2.5, 1.9), (hx + 1.4, 2.72, 1.9), (hx + 1.4, 2.72, -1.9), (hx - 1.5, 2.5, -1.9)], .1, '#3a3f45', TIN, 2, 2), pillow((hx - 1.5, 2.5, 1.9), (hx + 1.4, 2.72, 1.9), (hx + 1.4, 2.72, -1.9), (hx - 1.5, 2.5, -1.9), .32, 8, 8, 4))
    for i in range(8): m.add(pillow(*[V(x * W * .97, y, z) for x, y, z in ((-.88, 5.55, -5 + i * 1.25 + 1.3), (.88, 5.55, -5 + i * 1.25 + 1.3), (.88, 5.55, -5 + i * 1.25), (-.88, 5.55, -5 + i * 1.25))], .1, 2, 2)) if False else None
    v, f = [], []
    for i in range(13):
        z = -5.2 + 10.4 * i / 12
        for j in range(9): t = -1 + 2 * j / 8; e = max(0, 1 - max(abs(t), abs(i / 6 - 1)) ** 7) ** .5; v.append((t * 2.75, 6.36 - .52 * abs(t) ** 2.0 + .30 * e * (1 + .25 * sin(z * 1.7 + t * 3)) - .06, z))
    for i in range(12):
        for j in range(8): a = i * 9 + j; f.append((a, a + 9, a + 10, a + 1))
    m.add(Part(v, f, SN, SNOW, 180)); m.add(rail_fence(-1.6, 1.6, 0, -8.6, '#c8372a', .9, 1.6, 'x', False)[:4], icicles(-4.9, 4.9, 3.70, W, 14, 3, axis='z'), icicles(-4.9, 4.9, 3.70, -W, 12, 5, axis='z'))
    m.both(bx(W * .4, W * .55, 3.70, 3.76, -4.5, -1.5, '#fff0d8', LAMP)); m.extra = dict(lamps=[[1.8, 3.6, -3.5, .5], [-1.8, 3.6, -3.5, .5]]); return m

def cabin():
    """Village cabin: log walls, porch, shingle roof under a deep load of snow, stone chimney."""
    m = Model('cabin'); W, Z0, Z1, H, R = 3.3, -2.9, 3.5, 2.75, 4.95; cs = '#ffffff'  # logs take the instance tint
    m.add(bx(-W - .1, W + .1, -1.8, .42, Z0 - .1, Z1 + .1, '#8f8a84', STONE)); n = 9; r = .155
    for i in range(n):
        y = .42 + r + i * .268; e = .24 if i % 2 else .20
        for sx in (-1, 1): m.add(log((sx * W, y, Z0 - e), (sx * W, y, Z1 + e), r, '#b07b4a', 7))
        for z in (Z0, Z1): m.add(log((-W - .22, y + .134, z), (W + .22, y + .134, z), r, '#b07b4a', 7) if i < n - 1 else None)
    top = lambda x: R - .18 - (R - 2.72) * abs(x) / (W + .55) - .05
    for z, s in ((Z0 + .02, 0), (Z1 - .02, 180)): m.add(turn(boards(-W, W, 2.72, 5, 0, '#8f6240', True, .24, .05, 4, top=top), s, (0, 0, z)))
    m.add(gable(-W - .75, W + .75, Z0 - 2.0, Z1 + .6, 2.42, R, .14, '#4a4a4c', SHINGLE, 10, 4, snow=.44, seed=3))
    for z in (Z0 - 1.96, Z1 + .56): m.both(bar((0, R - .12, z), (W + .74, 2.32, z), .06, .26, TRIM, WOODX, (0, 1, 0)))
    for i in range(6): z = Z0 - 1.7 + i * 1.55; m.both(bar((W + .1, 2.70, z), (W + .72, 2.36, z), .08, .12, TRIM, WOODX))
    m.add(log((0, R - .32, Z0 - 2.0), (0, R - .32, Z0 + .2), .11, TRIM), log((-W - .35, 2.52, Z0 - 1.8), (W + .35, 2.52, Z0 - 1.8), .12, TRIM))
    # porch
    for i in range(8): m.add(bx(-W - .1, W + .1, .40, .46, Z0 - 2.0 + i * .235, Z0 - 2.0 + i * .235 + .215, DECK, WOODX))
    m.add(bx(-W, W, .1, .4, Z0 - 1.95, Z0 - 1.85, TRIM, WOODX))
    for x in (-W + .05, -1.15, 1.15, W - .05): m.add(log((x, -.6, Z0 - 1.8), (x, 2.5, Z0 - 1.8), .10, '#94673f', 7), )
    m.both(rail_fence(1.15, W - .05, .46, Z0 - 1.8, '#94673f', .85, 2.2))
    for i in range(2): m.add(bx(-1.0, 1.0, -.3, .14 + i * .14 - .02, Z0 - 2.62 + i * .3, Z0 - 2.3 + i * .3, DECK, WOODX))
    m.add(door(.95, 2.0, (0, .46, Z0 - .15), '#a8392a'), window(1.0, .95, (-2.05, 1.62, Z0 - .15), '#e9e2d2'), window(1.0, .95, (2.05, 1.62, Z0 - .15), '#e9e2d2'), window(.8, .7, (0, 3.55, Z0 - .05), '#e9e2d2', nx=2, ny=1))
    for sx in (-1, 1): m.add(turn(window(1.2, .95, (0, 0, 0), '#e9e2d2', nx=3), -90 * sx, (sx * (W + .15), 1.62, .4)))
    m.add(turn(window(1.1, .9, (0, 0, 0), '#e9e2d2'), 180, (0, 1.62, Z1 + .15)))
    m.add(bx(1.4, 2.35, 2.6, 5.75, 1.2, 2.1, '#8f8a84', STONE), bx(1.3, 2.45, 5.7, 5.88, 1.1, 2.2, '#6d6964', CONCRETE), pillow((1.3, 5.88, 2.2), (2.45, 5.88, 2.2), (2.45, 5.88, 1.1), (1.3, 5.88, 1.1), .2, 5, 5))
    lp = [(-.85, 2.05, Z0 - .42), (.85, 2.05, Z0 - .42)]
    for q in lp: m.add(lantern(q, 1.1), bar((q[0], q[1] + .22, q[2]), (q[0], q[1] + .22, Z0), .03, .03, BLK, ENAMEL))
    m.add(icicles(Z0 - 1.9, Z1 + .4, 2.28, W + .74, 16, 2, (.1, .5), 'z'), icicles(Z0 - 1.9, Z1 + .4, 2.28, -W - .74, 14, 6, (.1, .45), 'z'), drift(-W - 1.0, -W + .1, Z0, Z1 + .4, .8, 3), drift(W - .1, W + 1.0, Z0 + .5, Z1 + .4, .65, 5), drift(-W, W, Z1 - .1, Z1 + 1.1, .7, 7))
    for i in range(5):  # firewood
        for j in range(6): m.add(log((-W + .35 + j * .22 + (i % 2) * .1, .57 + i * .19, Z0 - .95), (-W + .35 + j * .22 + (i % 2) * .1, .57 + i * .19, Z0 - .35), .1, '#6b4a34', 6)) if i < 3 else None
    m.extra = dict(lamps=[[*q, .5] for q in lp]); return m

def aframe():
    """The red roof you ride. Planes: y = 4.2 - 0.9375 |x|, |x| <= 3.2, |z| <= 4.5."""
    m = Model('aframe'); W, L, E, R = 3.2, 4.5, 1.2, 4.2
    for sx in (-1, 1):
        q = [(sx * W, E, -sx * L), (sx * W, E, sx * L), (0, R, sx * L), (0, R, -sx * L)]; q = q if sx < 0 else q
        a = [(-W, E, -L), (-W, E, L), (0, R, L), (0, R, -L)] if sx < 0 else [(W, E, L), (W, E, -L), (0, R, -L), (0, R, L)]
        m.add(slab(a, .09, '#ffffff', PAINT, 6, 4, '#8d1014', ENAMEL))
        for z in (-3.0, -1.5, 0, 1.5, 3.0): m.add(bar((0, R + .004, z), (sx * W, E + .004, z), .035, .008, '#7d0f12', ENAMEL, (sx * .68, .73, 0)))
        for z in (-L + .15, L - .15):
            for t in (.08, .36, .64, .92): m.add(cyl(.028, .02, 6, STL, STEEL).rot('Z', -sx * 43).move(sx * W * t + sx * .01, R - (R - E) * t, z))
    m.add(tube([(0, R + .03, -L - .06), (0, R + .03, L + .06)], .055, 8, '#d8dde2', STEEL))
    m.both(tube([(W + .02, E - .01, -L - .04), (W + .02, E - .01, L + .04)], .045, 7, '#d8dde2', STEEL))
    for z, s in ((-L + .5, 0), (L - .5, 180)):
        top = lambda x: R - .22 - .9375 * abs(x); m.add(turn(boards(-W + .25, W - .25, -.6, 5, 0, '#26221f', True, .26, .04, 5, top=top, amt=.35), s, (0, 0, z)))
        zz = z + (-.5 + .04 if s == 0 else .5 - .04)
        for o, c in ((0, '#4a3c30'), (.24, '#6b5a48')): m.both(bar((0, R - .20 - o * 1.36, zz + (o * .5 if s == 0 else -o * .5)), (W - o * 1.0, E - .20 - (o * .42), zz + (o * .5 if s == 0 else -o * .5)), .10, .20, c, WOODX))
    m.add(turn([bx(-.95, .95, 0, 1.75, -.10, -.04, '#1a1715', WOODY), bx(-1.05, -.95, 0, 1.85, -.13, 0, '#6b5a48', WOODY), bx(.95, 1.05, 0, 1.85, -.13, 0, '#6b5a48', WOODY), bx(-1.05, 1.05, 1.75, 1.88, -.14, 0, '#6b5a48', WOODX), bar((-.9, .1, -.12), (.9, 1.65, -.12), .02, .13, '#4a3c30', WOODX)], 0, (0, 0, -L + .46)))
    m.both(bx(W - .45, W - .28, -1.2, E + .1, -L + .3, L - .3, '#2b2622', WOODZ)); m.add(drift(-W - 1.3, -W + .3, -L - .4, L + .4, 1.05, 3, 6, 12), drift(W - .3, W + 1.3, -L - .4, L + .4, 1.0, 5, 6, 12)); return m

def fire_pit():
    """Round block pit, iron basket over the fire with a wide band at the crown, curved seat wall behind."""
    m = Model('firePit'); r = random.Random(4); R0, R1 = 1.42, .98; H = .62
    for c in range(3):
        n = 20
        for i in range(n):
            a0 = 2 * pi * (i + .5 * (c % 2)) / n + .008; a1 = a0 + 2 * pi / n - .016; y0, y1 = c * .185 - .02, (c + 1) * .185 - .032; d = r.uniform(-.012, .012); P = [(R * cos(a), y, R * sin(a)) for y in (y0, y1) for R, a in ((R0 + d, a0), (R0 + d, (a0 + a1) / 2), (R0 + d, a1), (R0 - .2, a1), (R0 - .2, a0))]
            m.add(vary([Part(P, [(0, 1, 6, 5)[::-1], (1, 2, 7, 6)[::-1], (2, 3, 8, 7)[::-1], (4, 0, 5, 9)[::-1], (5, 6, 7, 8, 9)[::-1]], '#a08c7a', CONCRETE, 20)], .22, c * 40 + i))
    m.add(lathe([(R0 - .1, -.8), (R0 - .1, .55)], 20, '#2a2420', MATTE)); m.add(lathe([(R1 - .02, .12), (R1, .50), (R1, H + .02), (R1 + .03, H + .045), (R0 + .05, H + .045), (R0 + .075, H + .02), (R0 + .075, H - .06), (R0 - .02, H - .075)][::-1], 32, '#a5735c', CONCRETE, angle=35))
    m.add(lathe([(R1, .30), (.6, .36), (0, .42)], 20, '#ff5a14', EMBER, angle=60))
    for i in range(7): a = i * 2.4; q = .25 + .4 * r.random(); m.add(tube([(q * cos(a) - .28 * sin(a), .42 + .05 * (i % 3), q * sin(a) + .28 * cos(a)), (q * cos(a) + .28 * sin(a), .50 + .09 * (i % 2), q * sin(a) - .28 * cos(a))], .06, 6, '#ff6a1c', EMBER, True))
    # cage
    IR = '#5a3626'; prof = [(.94, H + .04), (.955, H + .20), (.93, H + .42), (.85, H + .68), (.70, H + .95), (.52, H + 1.18), (.40, H + 1.32)]
    for i in range(28): a = 2 * pi * i / 28; m.add(tube([(q * cos(a), y, q * sin(a)) for q, y in prof], .0125, 4, IR, STEEL, False))
    for q, y, w in ((.95, H + .10, .03), (.94, H + .40, .022), (.72, H + .93, .022)): m.add(lathe([(q + .012, y - w/2), (q + .02, y), (q + .012, y + w/2), (q - .008, y + w/2), (q - .008, y - w/2), (q + .012, y - w/2)], 28, IR, STEEL, angle=50))
    m.add(lathe([(.405, H + 1.27), (.425, H + 1.29), (.445, H + 1.60), (.425, H + 1.63), (.40, H + 1.62), (.385, H + 1.30), (.405, H + 1.27)], 28, '#6b3a28', STEEL, angle=40))
    for i in range(18):  # cut-outs in the band: small mountains
        a = 2 * pi * i / 18; k = .07; b = lambda da, y: ((.449 + .001) * cos(a + da), H + y, (.449 + .001) * sin(a + da)); m.add(Part([b(k * 1.5, 1.38), b(0, 1.38 + (.13 if i % 2 else .09)), b(-k * 1.5, 1.38)], [(0, 1, 2)], '#ff9a48', LAMP if i % 2 else GLOW, 20))
    # seat wall behind and stump stools, trodden snow
    for i in range(15):
        a0, a1 = rad(20 + i * 9.4), rad(20 + i * 9.4 + 9.1)
        for c in range(3): y0, y1 = c * .17 - .05, c * .17 + .105; P = [(R * cos(a), y, R * sin(a)) for y in (y0, y1) for R, a in ((2.55, a0), (2.55, a1), (2.85, a1), (2.85, a0))]; m.add(vary([Part(P, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)], '#a08c7a', CONCRETE, 20)], .2, i * 7 + c))
    v, f = [], []
    for i in range(17):
        a = rad(18 + i * 9.0)
        for j in range(5): t = j / 4; q = 2.5 + .4 * t; v.append((q * cos(a), .44 + .10 * max(0, 1 - (2*t-1)**4) ** .5 * (0 if i in (0, 16) else 1), q * sin(a)))
    for i in range(16):
        for j in range(4): k = i * 5 + j; f.append((k, k + 5, k + 6, k + 1))
    m.add(Part(v, f, SN, SNOW, 180))
    for x, z, h in ((-1.95, .7, .46), (-1.9, -.75, .40), (1.0, -2.1, .44)): m.add(lathe([(.25, -.7), (.20, .1), (.19, h - .02)], 10, '#8a5a30', WOODY, (x, 0, z)), lathe([(.19, h - .02), (.18, h), (0, h)], 10, '#d9b27a', MATTE, (x, 0, z), 20))
    m.extra = dict(lamps=[[0, 1.0, 0, 2.6, '#ff8a3c']]); return m

def picnic_table():
    m = Model('picnicTable'); G = '#30343a'
    for i in range(5): m.add(vary([bx(-.95, .95, .73, .77, -.36 + i * .146, -.36 + i * .146 + .132, '#8a6a4c', WOODX)], .12, i))
    m.both()
    for s in (-1, 1):
        for i in range(2): m.add(bx(-.95, .95, .43, .47, s * .74 - .13 + i * .135, s * .74 - .13 + i * .135 + .122, '#8a6a4c', WOODX))
        m.add(pillow((-.95, .47, s * .74 + .13), (.95, .47, s * .74 + .13), (.95, .47, s * .74 - .13), (-.95, .47, s * .74 - .13), .12, 9, 4, 5 + s, lip=.015))
    for x in (-.62, .62): m.add(tube([(x, .72, -.3), (x, .40, -.34), (x, .03, -.62), (x, .03, -.86), (x, .42, -.86), (x, .42, -.62)], .024, 6, G, ENAMEL), tube([(x, .72, .3), (x, .40, .34), (x, .03, .62), (x, .03, .86), (x, .42, .86), (x, .42, .62)], .024, 6, G, ENAMEL), bar((x, .70, -.34), (x, .70, .34), .04, .04, G, ENAMEL), bar((x, .16, -.5), (x, .16, .5), .04, .04, G, ENAMEL))
    m.add(pillow((-.95, .77, .37), (.95, .77, .37), (.95, .77, -.37), (-.95, .77, -.37), .20, 11, 7, 2, lip=.02)); return m
def string_pole():
    m = Model('stringPole'); m.add(tube([(0, -1, 0), (0, 5.2, 0)], [.085, .07], 9, '#1f2226', ENAMEL), lathe([(.13, 4.98), (.13, 5.06), (.075, 5.08)], 9, '#1f2226', ENAMEL), ball(.09, '#1f2226', ENAMEL, (0, 5.24, 0), 8, 5), cyl(.17, .05, 10, '#1f2226', ENAMEL, (0, 0, 0)), box(.2, .3, .12, '#3d4247', ENAMEL, (0, 1.5, -.13), .02), lathe([(.8, -.3), (.3, .08), (.1, .16)], 10, SN, SNOW, angle=180))
    for a in range(4): m.add(cyl(.02, .06, 5, STL, STEEL).rot('X', 90).rot('Y', a * 90).move(.12 * sin(a * pi / 2), 5.02, .12 * cos(a * pi / 2)))
    return m

def lodge():
    """Day lodge: a great hall with a glass gable, two timber wings on stone, a sun deck, a big chimney."""
    m = Model('lodge'); W, E, R, Z0, Z1 = 6., 6., 11.4, -6., 8.; sl = (R - E) / W; T, T2, ST = '#a87546', '#7a5233', '#9a9288'; roof = lambda x: R - sl * abs(x)
    # stone base and piers
    m.add(bx(-13, 13, -2.2, .9, -4, 8, ST, STONE), bx(-6.1, 6.1, -2.2, .9, Z0 - .05, Z1, ST, STONE)); m.both(bx(5.35, 6.35, -2.2, 6.1, Z0 - .45, Z0 + .55, ST, STONE), bx(5.25, 6.45, 6.1, 6.25, Z0 - .55, Z0 + .65, '#77716a', CONCRETE))
    # glass gable: cells between timbers, clipped by the roof line
    xs = [-5.35, -3.6, -1.8, 0, 1.8, 3.6, 5.35]; ys = [.95, 3.3, 5.5, 7.6, 9.6, 12]; r = random.Random(2)
    for i in range(6):
        a, b = xs[i], xs[i + 1]
        for j in range(5):
            y0, y1 = ys[j], ys[j + 1]; ta, tb = roof(a) - .75, roof(b) - .75
            if max(ta, tb) <= y0: continue
            P = [(a, y0), (b, y0)]; 
            if tb >= y1: P.append((b, y1))
            else: 
                if tb > y0: P.append((b, tb))
                if ta >= y1: P.append((a + (b - a) * (ta - y1) / (ta - tb), y1))
            if ta >= y1: P.append((a, y1))
            else:
                if tb >= y1: P.append((b - (b - a) * (tb - y1) / (tb - ta), y1))
                if ta > y0: P.append((a, ta))
                elif ta <= y0: P[0] = (b - (b - a) * (tb - y0) / (tb - ta), y0)
            if tb <= y0: P = [(a, y0), (a + (b - a) * (ta - y0) / (ta - tb), y0)] + ([(a + (b - a) * (ta - y1) / (ta - tb), y1), (a, y1)] if ta >= y1 else [(a, ta)])
            c = lin('#ffbd74') * r.uniform(.72, 1.1) * (1.0 if j else .85); p = poly([(x, y, Z0) for x, y in P][::-1], '#ffffff', GLOW); p.col = np.clip(c, 0, 1); m.add(p)
    for x in xs: m.add(bx(x - .13, x + .13, .9, roof(x) - .7, Z0 - .28, Z0 + .02, T, WOODY)) if abs(x) < 5 else None
    for y in ys[1:4]: w = min(5.6, (R - .8 - y) / sl); m.add(bx(-w, w, y - .12, y + .12, Z0 - .22, Z0 + .02, T, WOODX))
    for x in [q + .9 for q in xs[:-1]]: 
        if roof(x) > 3: m.add(bx(x - .03, x + .03, .95, roof(x) - .72, Z0 - .08, Z0, T2, WOODY))
    # truss, king post, purlin ends, barge boards
    zf = Z0 - 1.25; m.both(bar((0, R - .45, zf), (7.25, R - .45 - 7.25 * sl, zf), .28, .42, T, WOODX)); m.add(bar((-3.9, 7.55, zf), (3.9, 7.55, zf), .26, .34, T, WOODX), bar((0, 7.6, zf), (0, 10.7, zf), .3, .3, T, WOODY, (0, 0, 1))); m.both(bar((0, 7.75, zf), (2.05, 9.15, zf), .2, .24, T, WOODX), bar((5.85, 6.2, Z0 - .3), (5.85, 6.2, zf - .1), .3, .3, T, WOODZ), bar((5.85, 3.6, Z0), (5.85, 5.9, zf + .1), .22, .22, T, WOODY), log((3.4, roof(3.4) - .52, Z0 - 1.3), (3.4, roof(3.4) - .52, Z0 + .1), .15, T)); m.add(log((0, R - .55, zf - .2), (0, R - .55, Z0 + .2), .2, T))
    RF = '#585d60'; m.add(gable(-7.4, 7.4, Z0 - 1.5, Z1 + .8, R - 7.4 * sl, R, .22, RF, TIN, 12, 6, edge=T2, snow=.55, seed=2))
    m.both(bx(5.9, 6.05, .9, 6, Z0, Z1, T, WOODZ)); top = lambda x: roof(x) - .25; m.add(turn(boards(-6, 6, .9, 12, 0, T, True, .4, .06, 6, top=top), 180, (0, 0, Z1)))
    # wings
    for sx in (-1, 1):
        g = [p.move(0, 0, 2) for p in gable(-7.0, 7.0, 3.0, 13.9, 4.25, 8.3, .2, RF, TIN, 6, 8, edge=T2, snow=.55, seed=5 + sx, along='x')]
        if sx < 0: g = [p.mirror() for p in g]
        m.add(g); X0, X1 = 6.0, 13.0
        w = boards(X0, X1, .9, 4.6, -4., T, True, .35, .05, 7); w += [bx(X0, X1, 2.62, 2.80, -4.10, -4, T2, WOODX)]
        e = turn(boards(-6, 6, .9, 9, 0, T, True, .4, .05, 8, top=lambda z: 8.0 - abs(z) * .583), -90, (13., 0, 2)); w += e
        for x in (7.4, 9.5, 11.6): w += window(1.35, 1.5, (x, 2.0, -4.06), '#3f2c20', '#ffbd74', 2, 3, .10, .10)
        for z in (-1.4, 2, 5.4): w += turn(window(1.3, 1.5, (0, 0, 0), '#3f2c20', '#ffbd74', 2, 3, .10, .10), -90, (13.07, 2.3, z))
        w += turn(window(1.6, 1.2, (0, 0, 0), '#3f2c20', '#ffbd74', 3, 2, .10, .10), -90, (13.07, 5.8, 2))
        for x in (6.8, 9.9, 13.0): w += [bar((x, 4.35, -4.1), (x, 4.35, -4.95), .2, .24, T2, WOODZ), bar((x, 3.4, -4.1), (x, 4.2, -4.85), .14, .14, T2, WOODY)]
        # dormer
        d = [bx(8.75, 10.65, 5.2, 6.7, -2.6, .5, T, WOODY)] + window(1.3, .95, (9.7, 6.05, -2.62), '#3f2c20', '#ffbd74', 2, 2, .09, .08) + [p.move(9.7, 0, 0) for p in gable(-1.35, 1.35, -3.1, 1.5, 6.5, 7.65, .12, RF, TIN, 3, 3, edge=T2, snow=.4, seed=9)]; w += d
        w += icicles(6.6, 13.6, 4.02, -5.02, 16, 11 + sx, (.15, .7)); m.add([p.mirror() for p in flat(w)] if sx < 0 else w)
    m.add(icicles(Z0 - 1.2, Z1 + .5, R - 7.4 * sl - .2, 7.38, 10, 4, (.1, .6), 'z')) if False else None
    # chimney
    m.add(bx(6.9, 8.9, 5, 12.6, 3.2, 5.0, ST, STONE), bx(6.75, 9.05, 12.6, 12.85, 3.05, 5.15, '#77716a', CONCRETE), pillow((6.75, 12.85, 5.15), (9.05, 12.85, 5.15), (9.05, 12.85, 3.05), (6.75, 12.85, 3.05), .3, 6, 6))
    # deck with rail, steps, people behind the glass
    m.add(bx(-13, 13, -1.6, .55, -10.3, -10.1, T2, WOODX)); m.both(bx(12.8, 13, -1.6, .55, -10.3, -4, T2, WOODZ))
    for i in range(14): z = -10.3 + i * .45; m.add(bx(-13.05, 13.05, .82, .90, z, z + .42, DECK, WOODX))
    for x in (-13, -8.7, -4.4, 4.4, 8.7, 13): m.add(bx(x - .16, x + .16, -1.6, 2.1 if abs(x) < 13 else 1.95, -10.35, -10.03, T, WOODY))
    m.both(rail_fence(2.4, 12.9, .9, -10.2, T2, 1.0, 2.1)); m.add(turn(rail_fence(-10.1, -4.2, .9, 0, T2, 1.0, 2, 'z'), 0, (12.95, 0, 0)), [p.mirror() for p in flat(turn(rail_fence(-10.1, -4.2, .9, 0, T2, 1.0, 2, 'z'), 0, (12.95, 0, 0)))])
    for i in range(5): m.add(bx(-2.3, 2.3, .72 - i * .17 - .4, .74 - i * .17, -10.62 - i * .34, -10.24 - i * .34, DECK, WOODX), pillow((-2.3, .73 - i * .17, -10.26 - i * .34), (2.3, .73 - i * .17, -10.26 - i * .34), (2.3, .73 - i * .17, -10.60 - i * .34), (-2.3, .73 - i * .17, -10.60 - i * .34), .05, 7, 3, i, lip=0))
    for i, (x, h) in enumerate(((-3.1, 1.74), (-2.6, 1.60), (1.0, 1.8), (2.6, 1.68), (4.3, 1.72))): m.add(person(h, (x, .95, Z0 - .05), '#2a160a', 0, i))
    lp = [(-4.4, 2.35, -10.2), (4.4, 2.35, -10.2), (-8.7, 2.35, -10.2), (8.7, 2.35, -10.2), (-5.85, 3.4, Z0 - .75), (5.85, 3.4, Z0 - .75)]
    for q in lp: m.add(lantern(q, 1.7))
    m.add(drift(-13.9, -12.9, -3.5, 8.6, 1.3, 3, 5, 12), drift(12.9, 13.9, -3.5, 8.6, 1.1, 5, 5, 12), drift(-13, 13, 7.9, 9.3, 1.2, 7, 24, 5)); m.extra = dict(lamps=[[*q, .8] for q in lp]); return m

def snowcat():
    """Groomer: wide tracks, front blade, tall glass cab, tiller behind. Forward is -z. PAINT takes the tint."""
    m = Model('snowcat'); P = '#ffffff'; r = random.Random(1)
    for s in (-1, 1):
        x0, x1 = s * 1.0, s * 2.3; a, b = min(x0, x1), max(x0, x1); path = []
        for i in range(9): t = rad(90 + 180 * i / 8); path.append((-2.15 + .52 * cos(t), .56 + .52 * sin(t)))
        for i in range(9): t = rad(-90 + 180 * i / 8); path.append((2.05 + .46 * cos(t), .50 + .46 * sin(t)))
        n = len(path); m.add(Part([(x, y, z) for z, y in path for x in (a, b)], [(2*i, 2*i+1, 2*((i+1) % n)+1, 2*((i+1) % n)) for i in range(n)], '#1b1c1e', PLASTIC, 30)); L = [np.hypot(path[(i+1) % n][0] - path[i][0], path[(i+1) % n][1] - path[i][1]) for i in range(n)]; tot = sum(L); k = 40
        for j in range(k):
            d = tot * j / k; i = 0
            while d > L[i]: d -= L[i]; i += 1
            p, q = np.array(path[i]), np.array(path[(i+1) % n]); t = (q - p) / L[i]; c = p + t * d; nn = V(t[1], -t[0]); nn = nn if nn @ (c - V(0, .53)) > 0 else -nn; m.add(bar((a - .03, c[1] + nn[1] * .035, c[0] + nn[0] * .035), (b + .03, c[1] + nn[1] * .035, c[0] + nn[0] * .035), .07, .07, '#c3c8cc', STEEL, (0, nn[1], nn[0])))
        for z, rr_ in ((-2.15, .40), (-1.2, .36), (-.35, .36), (.5, .36), (1.3, .36), (2.05, .36)): m.add(lathe([(0, 0), (rr_ * .5, .02), (rr_ * .55, .07), (rr_, .08), (rr_, 0)], 12, '#2c2f33', PLASTIC, angle=30).rot('Z', -90 * s).move(s * 2.24, .5, z))
        m.add(bx(a, b, 1.06, 1.14, -2.5, 2.3, P, PAINT), bx(min(s * 2.28, s * 2.34), max(s * 2.28, s * 2.34), .86, 1.14, -2.5, 2.3, P, PAINT))
    m.add(box(2.0, .8, 4.6, '#22262a', PLASTIC, (0, .82, 0), .08)); m.add(prism([(-2.55, 1.0), (-2.45, 1.62), (-1.9, 1.75), (-1.9, 1.0)], -1.35, 1.35, P, PAINT, .05), prism([(.55, 1.1), (.55, 1.95), (2.2, 1.85), (2.45, 1.55), (2.45, 1.1)], -1.4, 1.4, P, PAINT, .06))
    # cab: raked glass with pillars
    def ring(y, w, z0, z1, c=.12): return [(-w + c, y, z0), (w - c, y, z0), (w, y, z0 + c), (w, y, z1 - c), (w - c, y, z1), (-w + c, y, z1), (-w, y, z1 - c), (-w, y, z0 + c)][::-1]
    m.add(loft([ring(1.2, 1.34, -2.0, .5), ring(1.75, 1.36, -2.12, .5)], P, PAINT, angle=30), loft([ring(1.75, 1.34, -2.10, .48), ring(2.82, 1.16, -1.62, .42)], '#0c1218', GLASS, angle=30), loft([ring(2.82, 1.20, -1.70, .50), ring(2.98, 1.18, -1.66, .48), ring(3.04, 1.0, -1.4, .3)], P, PAINT, angle=30)); m.add(Part(ring(3.04, 1.0, -1.4, .3), [tuple(range(8))[::-1]], P, PAINT))
    m.both(bar((1.25, 1.75, -2.10), (1.06, 2.84, -1.64), .07, .07, '#17191c', PLASTIC), bar((1.36, 1.75, -.7), (1.18, 2.84, -.65), .08, .05, '#17191c', PLASTIC, (1, 0, 0)), bar((1.26, 1.75, .46), (1.08, 2.84, .42), .07, .07, '#17191c', PLASTIC)); m.add(bar((0, 1.75, -2.13), (0, 2.84, -1.65), .05, .05, '#17191c', PLASTIC))
    for x in (-.9, -.45, .45, .9): m.add(box(.26, .16, .12, '#17191c', PLASTIC, (x, 3.12, -1.55), .02), rect((x, 3.12, -1.615), (-.11, 0, 0), (0, .06, 0), '#fff3dc', LAMP))
    m.both(box(.34, .16, .05, '#fff3dc', LAMP, (.95, 1.42, -2.56), .01), tube([(1.36, 2.3, -1.9), (1.75, 2.5, -2.1)], .02, 4, BLK, PLASTIC), box(.05, .38, .22, BLK, PLASTIC, (1.78, 2.45, -2.12), .02)); m.add(lathe([(.07, 3.04), (.08, 3.2), (.05, 3.26), (0, 3.27)], 8, '#ff9a1f', LAMP, (.75, 0, .1)), tube([(1.25, 1.9, 1.0), (1.25, 2.9, 1.0), (1.25, 3.0, 1.12)], .06, 7, STL, CHROME))
    # blade
    bl = [[(x * w, y, z + dz) for y, z in ((.05, -3.62), (.12, -3.50), (.45, -3.40), (.85, -3.42), (1.15, -3.56), (1.17, -3.52), (.86, -3.34), (.45, -3.31), (.10, -3.40))] for x, w, dz in ((-1, 2.75, -.55), (-1, 1.95, 0), (1, 1.95, 0), (1, 2.75, -.55))]; m.add(loft(bl, P, PAINT, True, True, 35)); m.both(bar((.7, .5, -3.35), (.7, .62, -2.3), .16, .16, '#22262a', PLASTIC), bar((.35, .95, -3.36), (.5, 1.2, -2.4), .08, .08, STL, CHROME))
    # tiller and finishing comb
    m.add(tube([(-2.15, .42, 3.3), (2.15, .42, 3.3)], .30, 12, '#22262a', PLASTIC), box(4.5, .42, .5, P, PAINT, (0, .72, 3.3), .08), bx(-2.25, 2.25, .02, .06, 3.45, 4.15, '#2b2f34', PLASTIC)); m.both(bar((.8, .8, 3.1), (.8, .7, 2.2), .14, .14, '#22262a', PLASTIC))
    for i in range(23): x = -2.2 + i * .2; m.add(bar((x, .05, 3.7), (x, .02, 4.3), .1, .03, '#2b2f34', PLASTIC))
    m.add(rail_fence(-1.2, 1.2, 1.95, 2.3, STL, .55, .8, 'x', False, STEEL)[:-1]); m.extra = dict(lamps=[[-.45, 3.12, -1.75, .7, '#ffe9c4'], [.45, 3.12, -1.75, .7, '#ffe9c4'], [.95, 1.42, -2.7, .5, '#ffe9c4'], [-.95, 1.42, -2.7, .5, '#ffe9c4'], [.75, 3.2, .1, .45, '#ff8a1f']]); return m
def snowgun():
    m = Model('snowgun'); Y = '#e9b81c'
    m.add(tube([(0, -.8, 0), (0, 2.35, 0)], [.10, .085], 10, GALV, STEEL), cyl(.3, .08, 12, STL, STEEL, (0, .02, 0)), box(.34, .5, .24, '#2b2f34', PLASTIC, (0, 1.2, .18), .03)); g = []
    g += [lathe([(.40, -.52), (.46, -.55), (.48, -.45), (.42, .05), (.44, .40), (.50, .55), (.47, .56), (.40, .40), (.38, .05), (.41, -.45), (.40, -.52)][::-1], 20, Y, ENAMEL, angle=45), lathe([(0, -.42), (.12, -.38), (.14, .2), (0, .34)], 10, '#22262a', PLASTIC)]
    for i in range(7): a = i * 2 * pi / 7; g.append(bar((.1 * cos(a), .1, .1 * sin(a)), (.40 * cos(a), .1, .40 * sin(a)), .14, .02, '#3a3f45', PLASTIC, (.3 * -sin(a), 1, .3 * cos(a))))
    for i in range(24): a = i * pi / 12; g.append(cyl(.022, .05, 5, '#d8dde2', CHROME, (.485 * cos(a), .55, .485 * sin(a))))
    m.add([p.rot('X', -72).move(0, 2.95, -.05) for p in g]); m.both(bar((.09, 2.3, 0), (.52, 2.5, 0), .1, .06, GALV, STEEL), bar((.52, 2.48, 0), (.52, 3.0, 0), .06, .12, GALV, STEEL, (0, 0, 1))); m.add(tube([(0, 1.0, .3), (.1, .4, .6), (.4, .04, 1.1), (1.2, .02, 1.6), (2.2, -.05, 1.3)], .045, 7, '#1d3f7a', PLASTIC), lathe([(.9, -.3), (.5, .12), (.3, .24), (.1, .3)], 12, SN, SNOW, angle=180)); return m
def trail_sign():
    m = Model('trailSign'); P = '#8a6240'
    m.both(log((1.2, -1, 0), (1.2, 2.95, 0), .085, P, 9), pillow((1.1, 2.95, .1), (1.3, 2.95, .1), (1.3, 2.95, -.1), (1.1, 2.95, -.1), .13, 4, 4, 2, lip=.02)); m.add(bx(-1.12, 1.12, 1.53, 2.51, -.045, .045, '#d8dde0', ENAMEL, .012), log((-1.32, 2.68, 0), (1.32, 2.68, 0), .075, P, 8), pillow((-1.3, 2.74, .09), (1.3, 2.74, .09), (1.3, 2.74, -.09), (-1.3, 2.74, -.09), .16, 9, 4, 4, lip=.02)); m.both(bx(.86, .94, 2.5, 2.62, -.02, .02, BLK, STEEL)); m.both(lathe([(.8, -.3), (.34, .12), (.18, .22), (.08, .26)], 9, SN, SNOW, (1.2, 0, 0), 180)); return m
def slow_banner():
    m = Model('slowBanner')
    for x in (-3, -1, 1, 3): m.add(tube([(x, -.6, .03), (x, 1.95, .03)], .028, 6, '#d5281f' if abs(x) > 2 else '#e6e2da', PLASTIC), ball(.045, '#ff8a00', PLASTIC, (x, 1.97, .03), 6, 4))
    for x in (-2.95, 2.95):
        for y in (.62, 1.12, 1.62): m.add(bar((x, y, .0), (x * .97, y, .0), .02, .012, BLK, PLASTIC))
    m.add(rect((0, 1.12, .004), (2.87, 0, 0), (0, .535, 0), '#c96a00', CLOTH, 6, 1), rect((0, 1.12, -.004), (-2.87, 0, 0), (0, .535, 0), '#c96a00', CLOTH, 6, 1)); m.add(tube([(-3, 1.66, 0), (3, 1.66, 0)], .008, 4, BLK, PLASTIC), tube([(-3, .58, 0), (3, .58, 0)], .008, 4, BLK, PLASTIC)); return m
def truss(a, b, w, col=STL, n=None, sides=4):
    """Aluminium box truss from a to b."""
    a, b = np.array(a, float), np.array(b, float); d = b - a; L = np.linalg.norm(d); d /= L; u = np.cross(d, (0, 0, 1.)); u = u / np.linalg.norm(u) if np.linalg.norm(u) > .1 else V(1, 0, 0); v = np.cross(d, u); n = n or max(2, round(L / w)); o = []; C = [u * sx + v * sy for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    for c in C: o.append(tube([a + c * w/2, b + c * w/2], .026, 5, col, STEEL, False))
    for i in range(n):
        p, q = a + d * L * i / n, a + d * L * (i + 1) / n
        for k in range(4): c, e = C[k], C[(k + 1) % 4]; s, t = (c, e) if (i + k) % 2 else (e, c); o.append(tube([p + s * w/2, q + t * w/2], .013, 3, col, STEEL, False))
    return o
def start_gate():
    m = Model('startGate'); m.both(truss((6.3, 0, 0), (6.3, 5.55, 0), .42, n=10), box(1.3, .12, 1.3, '#3a3f45', STEEL, (6.3, .04, 0), .02), box(.9, .45, .9, '#4a4f55', CONCRETE, (6.3, .30, 0), .05), rect((6.3, 2.55, -.225), (-.21, 0, 0), (0, 1.5, 0), '#ffffff', PAINT, 1, 4), rect((6.3, 2.55, .225), (.21, 0, 0), (0, 1.5, 0), '#ffffff', PAINT, 1, 4))
    m.add(truss((-6.3, 5.55, 0), (6.3, 5.55, 0), .42, n=22), truss((-6.3, 4.32, 0), (6.3, 4.32, 0), .22, n=30)); m.add(rect((0, 4.95, -.31), (-4.75, 0, 0), (0, .60, 0), '#14171a', PLASTIC, 4, 1), rect((0, 4.95, .31), (4.75, 0, 0), (0, .60, 0), '#14171a', PLASTIC, 4, 1)); m.both(rect((5.42, 4.95, -.30), (-.62, 0, 0), (0, .58, 0), '#ffffff', PAINT), rect((5.42, 4.95, .30), (.62, 0, 0), (0, .58, 0), '#ffffff', PAINT))
    for x in (-4.2, -1.4, 1.4, 4.2): m.add(box(.28, .2, .3, BLK, PLASTIC, (x, 5.9, .0), .03), rect((x, 5.88, -.155), (-.10, 0, 0), (0, .06, 0), '#fff0d8', LAMP), rect((x, 5.88, .155), (.10, 0, 0), (0, .06, 0), '#fff0d8', LAMP))
    m.add(pillow((-6.4, 5.76, .2), (6.4, 5.76, .2), (6.4, 5.76, -.2), (-6.4, 5.76, -.2), .13, 16, 4, 3, lip=.02)); m.both(tube([(2.0, -.3, .25), (2.0, 1.05, .25)], .04, 7, '#d5281f', PLASTIC), tube([(2.0, .7, .25), (1.25, .7, .25)], .012, 4, '#ffcc33', PLASTIC)); m.extra = dict(lamps=[[x, 5.88, z, .45, '#ffe9c4'] for x in (-4.2, -1.4, 1.4, 4.2) for z in (-.2, .2)]); return m
def finish_arch():
    """Inflatable arch: fat fabric tube with seams, straps and a header panel each side."""
    m = Model('finishArch'); path = [(-7.8, -.2), (-7.8, 2.0), (-7.8, 4.2), (-7.45, 5.5), (-6.5, 6.25), (-5.2, 6.4), (0, 6.4), (5.2, 6.4), (6.5, 6.25), (7.45, 5.5), (7.8, 4.2), (7.8, 2.0), (7.8, -.2)]
    pts = []
    for i in range(len(path) - 1):
        k = 5 if abs(path[i + 1][0] - path[i][0]) > 4 else 2
        for j in range(k): pts.append((path[i][0] + (path[i+1][0] - path[i][0]) * j / k, path[i][1] + (path[i+1][1] - path[i][1]) * j / k, 0))
    pts.append((*path[-1], 0)); P2, R2 = [], []
    for i in range(len(pts) - 1):
        for t, q in ((0, .80), (.12, .845), (.88, .845)): P2.append(tuple(np.array(pts[i]) * (1 - t) + np.array(pts[i + 1]) * t)); R2.append(q)
    P2.append(pts[-1]); R2.append(.8); t = tube(P2, R2, 14, '#ffffff', PAINT, False, 60); t.vcol = np.array([lin('#ffffff') if (int((p[1] if abs(p[0]) > 6.6 else p[0] + 50) / 1.05) % 2 or abs(p[0]) < 5.4) else lin('#ffffff') * .32 for p in t.v]); m.add(t)
    m.add(rect((0, 6.35, -.852), (-4.55, 0, 0), (0, .70, 0), '#101317', PLASTIC), rect((0, 6.35, .852), (4.55, 0, 0), (0, .70, 0), '#101317', PLASTIC))
    m.both(box(1.9, .35, 1.9, '#2b2f34', CONCRETE, (7.8, .05, 0), .08), tube([(8.4, 4.6, .3), (10.2, 0, 1.6)], .012, 3, BLK, PLASTIC), tube([(8.4, 4.6, -.3), (10.2, 0, -1.6)], .012, 3, BLK, PLASTIC), lathe([(1.9, -.3), (1.3, .2), (.95, .32), (.5, .4)], 12, SN, SNOW, (7.8, 0, 0), 180)); m.add(pillow((-6, 7.14, .45), (6, 7.14, .45), (6, 7.14, -.45), (-6, 7.14, -.45), .14, 18, 5, 3, lip=0)); return m
def fence_net():
    m = Model('fenceNet'); O = '#ff5a10'; r = random.Random(3); n = 26; sag = lambda x: .06 * (1 - ((x % 2.5) / 1.25 - 1) ** 2)
    for x in (-5, -2.5, 0, 2.5, 5): m.add(tube([(x, -.6, .02), (x + r.uniform(-.04, .04), 1.4, .02)], .024, 6, '#d9b37a', PLASTIC))
    yy = [.12, .30, .48, .66, .84, 1.02, 1.2]
    for j, y in enumerate(yy): m.add(Part([(x, y - sag(x) * j / 6 + s * .016, .04 * sin(x * 2.5) * (j - 3) * .2) for x in np.linspace(-5, 5, 21) for s in (-1, 1)], [(2*i, 2*i+2, 2*i+3, 2*i+1) for i in range(20)], O, PLASTIC, 180))
    for i in range(51): x = -5 + i * .2; m.add(Part([(x - .011, .1, .03 * sin(x * 2.5)), (x + .011, .1, .03 * sin(x * 2.5)), (x + .011, 1.21 - sag(x), 0), (x - .011, 1.21 - sag(x), 0)], [(0, 1, 2, 3)], O, PLASTIC))
    m.add(snowcap(lambda x, z: -.12, -5.1, 5.1, -.45, .4, .26, 14, 4, 2.4, .1, 4, .35)); return m
def bamboo():
    m = Model('bamboo'); m.add(tube([(0, -.6, 0), (.01, .5, 0), (.02, 1.8, .01)], [.018, .017, .014], 6, '#d8b25a', PLASTIC, True, 70), tube([(.018, 1.48, .008), (.02, 1.62, .009)], .021, 6, '#ff5a10', PLASTIC), tube([(.02, 1.70, .01), (.02, 1.81, .01)], .021, 6, '#ff5a10', PLASTIC)); return m
def patrol_hut():
    m = Model('patrolHut'); W, D, H = 2.1, 1.7, 2.55; RD = '#a3231d'
    m.add(bx(-W - .1, W + .1, -1.5, .25, -D - .1, D + .2, '#8f8a84', STONE)); 
    for a, w, at in ((0, W, (0, 0, -D)), (180, W, (0, 0, D)), (90, D, (-W, 0, 0)), (-90, D, (W, 0, 0))): m.add(turn(boards(-w, w, .25, H + (0 if a in (90, -90) else 1.6), 0, RD, True, .22, .04, a + 7, top=(lambda x: 3.95 - .62 * abs(x)) if a in (0, 180) else None), a, at))
    for x in (-W, W):
        for z in (-D, D): m.add(bx(x - .09, x + .09, .2, H, z - .09, z + .09, '#efe9dc', ENAMEL))
    m.add(gable(-W - .55, W + .55, -D - .9, D + .45, 2.42, 4.05, .12, '#3f454a', TIN, 5, 4, edge='#efe9dc', snow=.40, seed=6)); m.add(door(.9, 1.95, (-.95, .25, -D - .05), '#efe9dc', '#efe9dc'), window(1.1, .9, (.85, 1.45, -D - .05), '#efe9dc', nx=2, ny=2), turn(window(1.0, .9, (0, 0, 0), '#efe9dc'), 90, (-W - .05, 1.45, 0)), turn(window(1.0, .9, (0, 0, 0), '#efe9dc'), -90, (W + .05, 1.45, 0)))
    m.add(cyl(.42, .05, 20, '#f4f4f0', ENAMEL).rot('X', 90).move(0, 3.05, -D - .05)); m.add(bx(-.26, .26, 2.96, 3.14, -D - .13, -D - .10, '#c4161c', ENAMEL), bx(-.09, .09, 2.79, 3.31, -D - .135, -D - .10, '#c4161c', ENAMEL))
    m.add(bx(-1.6, 1.6, .02, .2, -D - 1.0, -D - .1, DECK, WOODX), tube([(1.7, .2, 1.2), (1.7, 5.2, 1.2)], .03, 5, STL, STEEL), lantern((-.25, 2.2, -D - .25), 1.1)); m.add([p.rot('X', -14).move(1.75, .25, -D - .25) for p in (bx(-.22, .22, 0, 1.9, -.03, .02, '#d9a51e', PLASTIC, .02), bx(-.26, -.22, 0, 1.9, -.12, .02, '#d9a51e', PLASTIC), bx(.22, .26, 0, 1.9, -.12, .02, '#d9a51e', PLASTIC), bx(-.2, .2, .3, .5, -.05, .0, BLK, PLASTIC), bx(-.2, .2, 1.3, 1.5, -.05, .0, BLK, PLASTIC))])
    m.add(drift(-W - .8, -W + .05, -D, D + .2, .55, 3), drift(-W, W, D, D + 1.0, .7, 5)); m.extra = dict(lamps=[[-.25, 2.2, -D - .25, .5]]); return m
def yurt():
    m = Model('yurt'); R = 3.1; F = '#cfc4ae'
    m.add(cyl(R + .35, .45, 28, DECK, WOODX, (0, -.15, 0)), lathe([(R + .3, -1.2), (R + .3, -.1)], 20, TRIM, MATTE)); m.add(lathe([(R, .3), (R + .03, .6), (R + .02, 1.95), (R + .16, 2.02)], 36, F, CLOTH, angle=60)); m.p[-1].cls = PLASTER
    m.add(lathe([(R + .22, 1.93), (R + .20, 2.03), (R * .62, 2.95), (.62, 3.52), (.55, 3.56)], 36, '#e2dac8', PLASTER, angle=30), lathe([(.60, 3.50), (.62, 3.66), (.3, 3.86), (0, 3.92)], 18, '#ffd9a0', GLOW, angle=50), lathe([(.66, 3.48), (.68, 3.62), (.6, 3.64)], 18, TRIM, WOODX))
    for y in (.85, 1.6): m.add(lathe([(R + .035, y - .05), (R + .055, y), (R + .035, y + .05)], 36, '#a83a2a', MATTE))
    for i in range(18): a = i * pi / 9 + .1; m.add(tube([(.66 * cos(a), 3.53, .66 * sin(a)), ((R + .22) * cos(a), 2.045, (R + .22) * sin(a)), ((R + .06) * cos(a), 1.62, (R + .06) * sin(a))], .012, 3, '#8a6a48', MATTE, False))
    m.add(door(1.05, 1.75, (0, .3, -R - .05), '#a8392a', '#a8733f'), bx(-.75, .75, 2.12, 2.24, -R - .5, -R + .1, TRIM, WOODX), bx(-.8, .8, -.1, .2, -R - 1.0, -R - .2, DECK, WOODX)); 
    for a in (52, -52, 128, -128): m.add([p.rot('Y', a) for p in window(.8, .7, (0, 1.25, -R - .06), '#a8733f', nx=2, ny=1, snow=False)])
    m.add(tube([(1.4, 2.4, 1.2), (1.4, 4.1, 1.2)], .08, 8, '#2b2f34', STEEL), lathe([(.14, 4.05), (0, 4.25)], 8, '#2b2f34', STEEL, (1.4, 0, 1.2)), lantern((.95, 1.95, -R - .22), 1.1)); v, f = [], []; n = 30
    for i, (r_, y, h) in enumerate(((R + .20, 2.06, 0), (R + .05, 2.13, .16), (R * .78, 2.62, .24), (R * .45, 3.12, .24), (.85, 3.47, .16), (.68, 3.53, .02))):
        for j in range(n): a = 2 * pi * j / n; b = 1 - .55 * max(0, cos(a - 2.2)) * (1 if i > 0 else 0); v.append((r_ * cos(a), y + h * b, r_ * sin(a)))
    for i in range(5):
        for j in range(n): k = (j + 1) % n; f.append((i*n+j, (i+1)*n+j, (i+1)*n+k, i*n+k))
    m.add(Part(v, f, SN, SNOW, 180)); m.extra = dict(lamps=[[.95, 1.95, -R - .22, .5]]); return m
def tent():
    """Winter ridge tent with a small vestibule."""
    m = Model('tent'); xs = np.linspace(-1, 1, 11); P, F = [], []; Z = [(-1.25, .30, .10), (-1.05, .85, .92), (-.4, 1.0, 1.0), (.4, 1.0, .98), (1.0, .82, .80), (1.25, .2, .08)]
    for z, w, h in Z:
        for x in xs: P.append((x * 1.15 * w, 1.38 * h * (1 - abs(x) ** 2.3) ** .75 + .01, z))
    for i in range(len(Z) - 1):
        for j in range(10): a = i * 11 + j; F.append((a, a + 11, a + 12, a + 1))
    p = Part(P, F, '#ffffff', CLOTH, 60); m.add(p); 
    for z, w, h in Z[1:5]: m.add(tube([(x * 1.15 * w, 1.38 * h * (1 - abs(x) ** 2.3) ** .75 + .02, z) for x in xs], .012, 4, '#33373c', PLASTIC, False))
    m.add(Part([(0, 1.24, -1.07), (-.36, .1, -1.24), (.36, .1, -1.24)], [(0, 2, 1)], '#ffb870', GLOW)); m.both(tube([(1.05, .5, -.4), (1.9, 0, -.7)], .006, 3, '#e6e2da', PLASTIC), tube([(1.05, .5, .5), (1.9, 0, .8)], .006, 3, '#e6e2da', PLASTIC)); m.add(drift(-1.5, 1.5, .5, 1.7, .35, 4)); return m
def camp_fire():
    m = Model('campFire'); r = random.Random(5)
    for i in range(11): a = 2 * pi * i / 11; m.add(rock(.15, .12, .13, '#8d8780', (.52 * cos(a), .03, .52 * sin(a)), i, 1))
    m.add(lathe([(.46, .02), (.3, .07), (0, .11)], 14, '#ff5a14', EMBER, angle=60))
    for i in range(6): a = i * pi / 3 + .2; m.add(log((.42 * cos(a), .08, .42 * sin(a)), (.03 * cos(a + .5), .40, .03 * sin(a + .5)), .045, '#4a3426', 6, '#ff7a2a', WOODY))
    for x, z, a in ((-1.5, .3, 15), (.4, 1.6, 95)): m.add([p.rot('Y', a).move(x, 0, z) for p in log((0, .18, -.75), (0, .18, .75), .19, '#7a5638', 9)] + [pillow((-.16, .35, .72), (.16, .35, .72), (.16, .35, -.72), (-.16, .35, -.72), .1, 4, 7, 3, lip=.01).rot('Y', a).move(x, 0, z)])
    m.extra = dict(lamps=[[0, .55, 0, 1.4, '#ff8a3c']]); return m
FNS = [(chair_tower, {}), (gondola_tower, {}), (tbar_tower, {}), (chair, dict(ground=False)), (chair_riders, dict(ground=False)), (tbar, dict(ground=False)), (tbar_rider, dict(ground=False)), (cabin_car, dict(ground=False)), (lift_station, dict(dist=2.5)), (lodge, dict(dist=3, rays=40, light=9)), (cabin, dict(dist=1.8, rays=48)), (aframe, dict(dist=1.4, lamps=[])), (fire_pit, dict(dist=.9, light=4)), (picnic_table, dict(dist=.8)), (string_pole, {}), (snowcat, dict(dist=1)), (snowgun, dict(dist=.8)), (trail_sign, {}), (slow_banner, dict(half=False)), (start_gate, dict(rays=16)), (finish_arch, {}), (fence_net, dict(rays=12)), (bamboo, {}), (patrol_hut, {}), (yurt, dict(dist=1.8)), (tent, dict(dist=.8)), (camp_fire, dict(dist=.5, light=3))]
if __name__ == '__main__': save('scenery_resort.glb', FNS)
