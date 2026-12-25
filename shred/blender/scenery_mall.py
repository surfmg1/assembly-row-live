"""A dead luxury mall with the power still half on. Fronts face -z. Bake and pack: scenery_lib.py."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scenery_lib import *
BLK, GUN, STL, PNK, CYN, LIM = '#0d0f13', '#2a2f38', '#8f99a3', '#ff2fa0', '#19e3ff', '#b6ff3a'
def strip(a, b, col, r=.022, cls=NEON): return tube([a, b], r, 5, col, cls, True, 80)
def escalator(name, broken):
    """12 m run, 6 m rise: foot at z = -6, head at z = +6 (uphill). Steps move by themselves in the shader (class STEP)."""
    m = Model(name); W = .56; r = random.Random(4); gone = {9, 10, 17} if broken else set()
    for i in range(-1, 30):
        z, y = -6 + i * .4, i * .2
        if i in gone or y < -.3: continue
        k = STEEL if broken else STEP; t = r.uniform(-.05, .05) if broken and i % 5 == 0 else 0
        q = [bx(-W, W, y - .02, y, z, z + .4, '#6d757d', k), Part([(-W, y - .2, z), (W, y - .2, z), (W, y, z), (-W, y, z)], [(3, 2, 1, 0)], '#3d434b', k, 20), bx(-W, W, y - .004, y + .004, z, z + .035, '#d8b21c', k)]
        for j in range(5): x = -W + .12 + j * .22; q.append(rect((x, y + .003, z + .22), (0, 0, .17), (.03, 0, 0), '#30353b', k))
        m.add([p.rot('Z', math.degrees(t)) if t else p for p in q])
    sl = lambda z: (z + 6) * .5
    for s in (-1, 1):
        x = s * .62; prof = [(-7.3, 0), (-6.3, 0), (-5.6, .2), (5.6, 5.8), (6.3, 6), (7.5, 6)]
        # inner skirt, outer cladding, glass, handrail with a light under it
        for i in range(len(prof) - 1):
            (z0, y0), (z1, y1) = prof[i], prof[i + 1]; a = .34; mid = i == 2; n = 7 if mid else 1
            m.add(Part([(x + s * .10, y0 + a - .05, z0), (x + s * .10, y1 + a - .05, z1), (x + s * .10, y1 - .95 if mid or z0 > 0 else -.6, z1), (x + s * .10, y0 - .95 if z0 > -5.7 else -.6, z0)], [(0, 1, 2, 3)[::-s]], '#59626d', STEEL, 20), Part([(x - s * .03, y0 + a - .05, z0), (x - s * .03, y1 + a - .05, z1), (x - s * .03, y1 - .1, z1), (x - s * .03, y0 - .1, z0)], [(0, 1, 2, 3)[::s]], '#7b858f', STEEL, 20), Part([(x - s * .03, y0 + a - .05, z0), (x - s * .03, y1 + a - .05, z1), (x + s * .10, y1 + a - .05, z1), (x + s * .10, y0 + a - .05, z0)], [(0, 1, 2, 3)[::s] if s > 0 else (0, 1, 2, 3)[::-1]], '#7b858f', STEEL, 20))
            for j in range(n):
                if broken and s > 0 and mid and j in (2, 3): continue
                u0, u1 = (j + .015) / n, (j + 1 - .015) / n; A = lambda u, h: (x + s * .03, y0 + (y1 - y0) * u + h, z0 + (z1 - z0) * u); g = Part([A(u0, .30), A(u1, .30), A(u1, .98), A(u0, .98)], [(0, 1, 2, 3), (3, 2, 1, 0)], '#1c2b33', GLASS, 20); m.add(g)
        rail = [(x + s * .03, .60, -7.42), (x + s * .03, .98, -7.32), (x + s * .03, 1.02, -7.1)] + [(x + s * .03, y + 1.02, z) for z, y in prof[1:-1]] + [(x + s * .03, 7.02, 7.3), (x + s * .03, 6.98, 7.52), (x + s * .03, 6.60, 7.62)]; m.add(tube(rail, .045, 6, '#101114', PLASTIC, True, 60, 0, 1.0))
        if not (broken and s < 0): m.add(tube([(p[0] - s * .015, p[1] - .055, p[2]) for p in rail[1:-2]], .014, 4, PNK if s < 0 else CYN, FLICK if broken else NEON, True, 80))
        m.add(tube([(x + s * .115, y + .10, z) for z, y in prof], .018, 4, CYN if s > 0 else PNK, FLICK if broken else NEON, True, 80))
    m.add(bx(-.72, .72, -.6, .012, -7.3, -6.0, '#5b646d', STEEL), bx(-.72, .72, 5.2, 6.012, 5.98, 7.5, '#5b646d', STEEL), Part([(-.72, -.75, -5.6), (.72, -.75, -5.6), (.72, 4.85, 5.6), (-.72, 4.85, 5.6)], [(0, 1, 2, 3)], '#3a414a', STEEL, 20), bx(-.72, .72, 4.8, 5.3, 5.6, 7.5, '#3a414a', STEEL))
    for i in range(4): m.add(rect((-.45 + i * .3, .016, -6.6), (.1, 0, 0), (0, 0, -.5), '#30353b', STEEL))
    if broken:
        m.add([box(r.uniform(.2, .5), .03, r.uniform(.2, .4), '#1c2b33', GLASS, (r.uniform(.9, 1.8), .02, r.uniform(-6, -3)), 0).rot('Y', r.uniform(-9, 9)) for _ in range(8)])
        for s in (-1, 1): m.add(tube([(s * .6, .02, -7.7), (s * .6, 1.0, -7.7)], .03, 6, '#e8b21c', PLASTIC))
        m.add(bx(-.6, .6, .72, .84, -7.71, -7.69, '#e8b21c', PLASTIC), bx(-.6, .6, .40, .52, -7.71, -7.69, '#e8b21c', PLASTIC)); 
        for i in range(6): m.add(Part([(-.6 + i * .2, .72, -7.715), (-.5 + i * .2, .72, -7.715), (-.42 + i * .2, .84, -7.715), (-.52 + i * .2, .84, -7.715)], [(3, 2, 1, 0)], BLK, PLASTIC))
        m.add(tube([(-.2, 1.7, -2.4), (.1, 1.2, -2.2), (.3, 1.3, -1.8)], .02, 4, '#c8281e', PLASTIC))
    m.extra = dict(lamps=[[0, .6, -6.9, .9, CYN]] if not broken else []); return m
def neon_sign():
    m = Model('neonSign'); m.add(bx(-3.15, 3.15, .0, 1.8, -.08, .08, '#14171d', STEEL, .02))
    for s in (-1, 1): m.add(bx(-3.2, 3.2, *sorted((.9 + s * .84, .9 + s * .92)), -.12, .12, GUN, STEEL), bx(*sorted((s * 3.12, s * 3.22)), 0, 1.8, -.12, .12, GUN, STEEL), tube([(s * 2.4, 1.75, 0), (s * 2.4, 3.4, 0)], .012, 4, STL, STEEL, False), box(.14, .1, .14, GUN, STEEL, (s * 2.4, 1.85, 0), .01))
    m.add(tube([(1.2, 1.8, .05), (1.4, 2.2, .1), (1.2, 2.7, 0), (1.6, 3.4, 0)], .018, 4, BLK, PLASTIC, False), box(.5, .22, .14, GUN, PLASTIC, (0, 1.92, 0), .02)); return m
def holo_ad():
    m = Model('holoAd'); m.add(lathe([(.95, -.4), (.95, .10), (.88, .18), (.70, .22), (.66, .34), (.5, .38), (.48, .30), (0, .28)], 24, GUN, STEEL, angle=30), lathe([(.955, .02), (.975, .05), (.955, .08)], 24, CYN, NEON, angle=80), lathe([(.46, .305), (.2, .32), (0, .33)], 20, '#8ff2ff', NEON, angle=80))
    for i in range(6): a = i * pi / 3; m.add(bar((.82 * cos(a), .16, .82 * sin(a)), (.58 * cos(a), .52, .58 * sin(a)), .08, .05, STL, STEEL, (0, 1, 0)), ball(.035, CYN, NEON, (.58 * cos(a), .55, .58 * sin(a)), 6, 4))
    m.extra = dict(lamps=[[0, .45, 0, 1.6, '#6fe8ff']]); return m
def kiosk():
    """Round noodle bar with a lit canopy and screens."""
    m = Model('kiosk'); R = 1.55; O = '#ff8a1f'
    m.add(lathe([(R, -.4), (R, .98), (R + .16, 1.0), (R + .16, 1.07), (R - .38, 1.07), (R - .38, .2), (0, .2)], 24, GUN, STEEL, angle=30), lathe([(R + .012, .20), (R + .03, .24), (R + .012, .28)], 24, O, NEON, angle=80), lathe([(R + .165, 1.01), (R + .175, 1.035), (R + .165, 1.06)], 24, PNK, NEON, angle=80), cyl(.30, 2.4, 14, '#3a414b', STEEL, (0, .2, 0)))
    m.add(lathe([(.3, 2.25), (1.7, 2.42), (1.95, 2.50), (1.95, 2.86), (1.7, 2.94), (.4, 3.05), (0, 3.06)], 24, '#d8dfe6', ENAMEL, angle=30)); m.add(lathe([(.5, 2.275), (1.6, 2.405)], 24, '#fff0d8', GLOW, angle=60).copy()); m.p[-1].f = m.p[-1].f
    for i in range(24):  # letter-like marks around the canopy
        a = 2 * pi * i / 24; u = V(-sin(a), 0, cos(a)); n = V(cos(a), 0, sin(a)); r = random.Random(i)
        if i % 8 == 7: continue
        for k in range(3): c = n * 1.965 + u * r.uniform(-.13, .13) + V(0, 2.58 + k * .09, 0); m.add(rect(c, -u * r.uniform(.04, .15), (0, .018, 0), O if i % 8 < 4 else CYN, FLICK if i == 5 else NEON))
    for i in range(5): a = pi + .55 + i * .5; m.add([p.move((R + .75) * cos(a), 0, (R + .75) * sin(a)) for p in (cyl(.2, .05, 12, '#c8281e', PLASTIC, (0, .72, 0), .015), cyl(.035, .72, 7, STL, CHROME), cyl(.2, .03, 12, STL, STEEL))])
    for i in range(3): a = -pi / 2 + (i - 1) * .55; n = V(cos(a), 0, sin(a)); u = V(-sin(a), 0, cos(a)); c = n * 1.0 + V(0, 1.98, 0); m.add(rect(c + n * .03, -u * .24, (0, .15, 0), ['#19e3ff', '#ff8a1f', '#ff2fa0'][i], SCREEN), bar(c - u * .27, c + u * .27, .36, .05, BLK, PLASTIC, n))
    for i in range(7): a = i * .9; m.add(lathe([(.05, 0), (.085, .06), (.08, .065), (0, .02)], 8, ['#e8e2d2', '#c8281e'][i % 2], ENAMEL, ((R - .1) * cos(a), 1.07, (R - .1) * sin(a))))
    m.add(tube([(.6, 2.9, .3), (.6, 3.6, .3), (.3, 4.4, .3)], .12, 8, STL, STEEL)); m.extra = dict(lamps=[[0, 2.1, -1.2, 1.1, '#ffb765']]); return m
def vending():
    """Drinks machine, front to -z. Case takes the tint."""
    m = Model('vending'); m.add(bx(-.55, .55, .04, 1.98, -.38, .42, '#ffffff', PAINT, .03), bx(-.5, .5, -.3, .06, -.34, .4, BLK, PLASTIC), rect((-.12, 1.20, -.386), (-.38, 0, 0), (0, .62, 0), '#e9f6ff', GLOW)); m.p[-1].cls = NEON; m.p[-1].col = lin('#bfe9ff') * .32
    r = random.Random(2)
    for j in range(5):
        m.add(bx(-.5, .26, .60 + j * .245, .615 + j * .245, -.42, -.385, STL, STEEL))
        for i in range(7): x = -.44 + i * .108; c = r.choice([PNK, CYN, LIM, '#ff8a1f', '#f4f4f0', '#c8281e']); m.add(lathe([(.036, .0), (.036, .15), (.02, .185), (.02, .2)], 6, c, ENAMEL, (x, .617 + j * .245, -.408), 40)) if r.random() < .88 else None
    m.add(bx(-.53, .53, .24, .46, -.40, -.37, BLK, PLASTIC), bx(.30, .52, .60, 1.80, -.40, -.37, GUN, PLASTIC), rect((.41, 1.58, -.405), (-.09, 0, 0), (0, .11, 0), CYN, SCREEN))
    for j in range(4):
        for i in range(3): m.add(rect((.36 + i * .05, 1.32 - j * .055, -.404), (-.018, 0, 0), (0, .018, 0), '#dfe6ec', PLASTIC))
    m.add(rect((.41, .92, -.404), (-.05, 0, 0), (0, .012, 0), LIM, NEON)); m.both(strip((.545, .1, -.385), (.545, 1.92, -.385), '#ffffff', .012)); m.extra = dict(lamps=[[-.1, 1.2, -.75, 1.0, '#8fdcff']]); return m
def dummy(h, coat, trou, at, yaw, arm=0, seed=1, head=True, puffer=True):
    """Faceless shop figure in winter clothes."""
    S = '#d9dee4'; o = []; y = h - 1.78
    o += [lathe([(.10, .0), (.15, .02), (.17, .10), (.165, .18), (.19, .28), (.19, .38), (.205, .46), (.20, .52), (.13, .585), (.06, .62)] if not puffer else [(.17, -.05), (.215, .0), (.20, .09), (.225, .15), (.205, .23), (.235, .30), (.21, .38), (.23, .45), (.19, .53), (.09, .60)], 14, coat, CLOTH if coat == '#ffffff' else PLASTIC, (0, .98, 0), 60).scale(1.05, 1, .78), tube([(0, 1.55, 0), (0, 1.66, -.005)], .05, 8, S, ENAMEL)]
    if head: o.append(ball(.10, S, ENAMEL, (0, 1.755, -.01), 12, 8, (.82, 1.18, .98)))
    for s in (-1, 1):
        o.append(tube([(s * .095, 1.0, 0), (s * .11, .55, -.02 * s), (s * .115, .10, .02), (s * .115, .03, .0)], [.10, .075, .06, .055], 9, trou, PLASTIC)); o.append(box(.10, .10, .27, BLK, PLASTIC, (s * .115, .05, -.05), .03)); L = [(s * .22, 1.47, 0), (s * .29, 1.22, .03), (s * (.27 if arm != s else .33), 1.0 if arm != s else 1.32, -.06 if arm != s else -.26)]; o.append(tube(L, [.085, .075, .06], 9, coat, CLOTH if coat == '#ffffff' else PLASTIC)); o.append(ball(.05, S, ENAMEL, (L[2][0], L[2][1] - .04, L[2][2] - .02), 7, 5))
    return [p.rot('Y', yaw).move(*at) for p in o]
def mannequin():
    m = Model('mannequin'); m.add(box(2.5, .28, 1.2, '#cfd6dd', ENAMEL, (0, .08, 0), .02), box(2.52, .03, 1.22, PNK, NEON, (0, .02, 0), 0)); m.add(dummy(1.8, '#d8202c', '#15171b', (-.75, .22, .05), 12, 1), dummy(1.76, '#e8e6e0', '#3a4a66', (.05, .22, -.15), -8, 0, 2, True, False))
    m.add([p.rot('Z', 84).move(.95, .42, -.2) for p in dummy(1.76, '#2c8f8a', '#15171b', (0, 0, 0), 40, 0, 3, False)] if True else None); m.add(ball(.10, '#d9dee4', ENAMEL, (1.05, .33, -.45), 12, 8, (.98, .84, 1.15))); m.add(tube([(-1.15, .2, .45), (-1.15, 2.1, .45), (-1.05, 2.2, .3)], .02, 5, STL, STEEL), box(.18, .06, .12, BLK, PLASTIC, (-1.03, 2.2, .24), .01), rect((-1.03, 2.165, .24), (.07, 0, 0), (0, 0, .04), '#fff0d8', LAMP)); m.extra = dict(lamps=[[-1.03, 2.1, .2, .5, '#ffe2b0']]); return m
def skylight():
    """12 x 12 m roof light, frame at y = 0, seen from below: many panes gone, snow on the rest."""
    m = Model('skylight'); r = random.Random(6); n = 6; y = lambda x: 1.5 - abs(x) * .22
    for i in range(n + 1):
        t = -6 + 2 * i; m.both(bar((0, y(0), t), (6, y(6), t), .12, .22, GUN, STEEL)); a = abs(t)
        if i < n + 1: m.add(bar((t, y(t), -6), (t, y(t), 6), .10, .18, GUN, STEEL))
    for s in (-1, 1): m.add(bx(-6.2, 6.2, -.15, .35, *sorted((s * 6, s * 6.25)), GUN, STEEL), bx(*sorted((s * 6, s * 6.25)), -.15, .35, -6.2, 6.2, GUN, STEEL), strip((-6, -.16, s * 6.1), (6, -.16, s * 6.1), CYN, .02, FLICK if s > 0 else NEON))
    for i in range(n):
        for j in range(n):
            x0, z0 = -6 + 2 * i, -6 + 2 * j; k = r.random()
            if k < .38:
                if k < .22:  # shards left in the frame
                    c = [(x0 + .05, z0 + .05), (x0 + 1.95, z0 + .05), (x0 + 1.95, z0 + 1.95), (x0 + .05, z0 + 1.95)][int(k * 100) % 4]; dx, dz = (1 if c[0] < x0 + 1 else -1), (1 if c[1] < z0 + 1 else -1); P = [(c[0], c[1]), (c[0] + dx * r.uniform(.6, 1.6), c[1]), (c[0] + dx * .35, c[1] + dz * .45), (c[0], c[1] + dz * r.uniform(.6, 1.6))]; m.add(Part([(a, y(a) + .02, b) for a, b in P], [(0, 1, 2, 3), (3, 2, 1, 0)], '#24404c', GLASS, 20))
                continue
            q = [(x0 + .05, y(x0 + .05) + .02, z0 + 1.95), (x0 + 1.95, y(x0 + 1.95) + .02, z0 + 1.95), (x0 + 1.95, y(x0 + 1.95) + .02, z0 + .05), (x0 + .05, y(x0 + .05) + .02, z0 + .05)]; m.add(Part(q, [(3, 2, 1, 0)], '#24404c', GLASS, 20)); m.add(pillow(*q, .3, 4, 4, i * 7 + j, lip=0), Part([(a, b + .015, c) for a, b, c in q], [(3, 2, 1, 0)], '#9fb4c4', SNOW, 20))
    for x in (-2.0, 3.0): m.add(tube([(x, y(x), 1), (x + .2, -1.2, 1.3), (x - .1, -2.2, 1.1)], .02, 4, BLK, PLASTIC, False))
    return m
def catwalk():
    m = Model('catwalk'); m.add(bx(-6, 6, -.06, .0, -.8, .8, '#59626d', STEEL)); m.add(bx(-6, 6, -.28, -.04, -.86, -.80, GUN, STEEL), bx(-6, 6, -.28, -.04, .80, .86, GUN, STEEL))
    for i in range(41): x = -6 + i * .3; m.add(rect((x, .004, 0), (0, 0, .78), (.055, 0, 0), '#22272e', STEEL))
    for s in (-1, 1):
        z = s * .82
        for i in range(7): x = -6 + 2 * i; m.add(bar((x, -.1, z), (x, 1.08, z), .05, .05, STL, STEEL, (0, 0, 1)))
        m.add(tube([(-6, 1.08, z), (6, 1.08, z)], .032, 6, STL, STEEL), tube([(-6, .58, z), (1.8, .58, z), (2.6, .3, z + s * .2)] if s > 0 else [(-6, .58, z), (6, .58, z)], .02, 5, STL, STEEL), strip((-6, -.30, z), (6, -.30, z), LIM if s > 0 else CYN, .018, NEON))
    for x in (-5, 0, 5):
        for s in (-1, 1): m.add(tube([(x, 0, s * .84), (x, 5.5, s * .84)], .014, 4, STL, STEEL, False))
    for i in range(12): m.add(Part([(-6 + i * 1.0, -.05, -.862), (-5.6 + i * 1.0, -.05, -.862), (-5.75 + i, -.27, -.862), (-6.15 + i if i else -6, -.27, -.862)], [(0, 1, 2, 3)], '#e8b21c', PLASTIC, 20))
    return m
def pillar():
    """Mall column: tiled, cracked, with a ring of dying screens."""
    m = Model('pillar'); r = random.Random(3); R = .78; n = 16
    P = [(R + .16, -.5), (R + .16, .35), (R, .40), (R, 2.9), (R, 5.4), (R, 9), (R, 12.2), (R + .5, 13)]; m.add(lathe(P, n, '#b9b0a4', TILE, angle=26))
    m.add(lathe([(R + .165, .10), (R + .19, .14), (R + .165, .18)], n, PNK, NEON, angle=80), lathe([(R + .01, 6.6), (R + .05, 6.65), (R + .05, 6.8), (R + .01, 6.85)], n, CYN, FLICK, angle=80)); m.add(lathe([(R + .02, 2.95), (R + .15, 3.0), (R + .15, 3.12), (R + .11, 3.14), (R + .11, 5.06), (R + .15, 5.08), (R + .15, 5.2), (R + .02, 5.25)], n, GUN, STEEL, angle=26))
    for i in range(n // 2):
        a0, a1 = 2 * pi * (2 * i + .08) / n, 2 * pi * (2 * i + 1.92) / n; am = (a0 + a1) / 2; q = R + .125
        if i == 5: continue
        P = [(q * cos(a), y, q * sin(a)) for y in (3.22, 4.98) for a in (a0, am, a1)]; m.add(Part(P, [(0, 3, 4, 1), (1, 4, 5, 2)], [CYN, PNK, '#7a5cff', LIM][i % 4], SCREEN, 60))
    # a bite out of the cladding with bars showing
    a = -1.9; m.add([rock(.30, .42, .12, '#6f6a64', (0, 1.7, 0), 5, 2, CONCRETE).rot('Y', 0).move(0, 0, -R - .0).rot('Y', 24)] + [tube([(x, 1.2, -R - .06), (x + .02, 1.7, -R - .15), (x, 2.2, -R - .05)], .015, 5, '#7a4a30', STEEL).rot('Y', 24) for x in (-.12, .0, .13)]); m.add([rock(.16 * r.uniform(.5, 1.2), .1, .14, '#b9b0a4', (cos(q) * 1.25, .03, sin(q) * 1.25), 30 + i, 1, CONCRETE) for i, q in enumerate(np.linspace(-2.8, -.8, 8))]); return m
def monorail():
    """24 m of beam along z on a T pylon, with a three-car train stopped on it."""
    m = Model('monorail'); m.add(loft([[(sx * a, y, sz * b) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))][::-1] for y, a, b in ((-1, .72, .72), (0, .70, .70), (4.8, .55, .60), (6.0, 1.3, .7), (6.6, 1.35, .75))], '#8d8a86', CONCRETE, True, True, 30)); B = [(-.38, 6.6), (.38, 6.6), (.38, 6.85), (.27, 6.95), (.27, 7.7), (.38, 7.8), (.38, 7.95), (-.38, 7.95), (-.38, 7.8), (-.27, 7.7), (-.27, 6.95), (-.38, 6.85)]; m.add(loft([[(x, y, z) for x, y in B][::-1] for z in (-12, 12)], '#9c9994', CONCRETE, True, True, 25)); m.both(strip((.39, 7.87, -12), (.39, 7.87, 12), CYN, .02))
    def sec(z, w, h0, h1, k=.34): return [(-w, h0, z), (-w * 1.04, (h0 * .6 + h1 * .4), z), (-w * .93, h1 - k * .8, z), (-w * .60, h1 - .05, z), (0, h1, z), (w * .60, h1 - .05, z), (w * .93, h1 - k * .8, z), (w * 1.04, (h0 * .6 + h1 * .4), z), (w, h0, z), (w * .5, h0 - .12, z), (-w * .5, h0 - .12, z)][::-1]
    W = '#e6eaee'
    for c in (-1, 0, 1):
        z0, z1 = c * 6.1 - 2.95, c * 6.1 + 2.95; e = c; R = []
        L = [(z0, 1.0, 0), (z1, 1.0, 0)]
        if c == -1: L = [(z0 - 1.9, .30, -1.25), (z0 - 1.5, .62, -.75), (z0 - .7, .88, -.30), (z0 + .4, 1.0, 0), (z1, 1, 0)]
        if c == 1: L = [(z0, 1, 0), (z1 - .4, 1, 0), (z1 + .7, .88, -.30), (z1 + 1.5, .62, -.75), (z1 + 1.9, .30, -1.25)]
        m.add(loft([sec(z, 1.45 * k, 8.1, 11.2 + d) for z, k, d in L], W, ENAMEL, True, True, 40)); a, b = z0 + .35, z1 - .35
        for s in (-1, 1):
            f = lambda q, y: (s * (1.45 * (1.04 - .11 * max(0, (y - 9.34) / 1.59)) + .012), y, q); m.add(Part([f(a, 9.55), f(b, 9.55), f(b, 10.45), f(a, 10.45)], [(0, 1, 2, 3)[::-s]], '#ffd9a4' if c != 0 else '#0c1015', GLOW if c != 0 else GLASS, 20)); m.add(rect((s * 1.51, 9.18, (a + b) / 2), (0, 0, -s * (b - a) / 2), (0, .05, 0), PNK, NEON))
            for i in range(1, 5): q = a + (b - a) * i / 5; m.add(Part([f(q - .05, 9.5), f(q + .05, 9.5), f(q + .05, 10.5), f(q - .05, 10.5)], [(0, 1, 2, 3)[::-s]], W, ENAMEL, 20)); m.p[-1].v[:, 0] += s * .01
        m.add(bx(-.75, .75, 7.96, 8.02, z0 + .3, z1 - .3, BLK, PLASTIC)); m.both(bx(.42, .85, 7.05, 8.05, z0 + .6, z1 - .6, GUN, STEEL))
    for s in (-1, 1):
        m.add(Part([(-.86, 10.62, s * 10.02), (.86, 10.62, s * 10.02), (.74, 9.72, s * 10.72), (-.74, 9.72, s * 10.72)], [(0, 1, 2, 3)[::s]], '#0c1015', GLASS, 20)); m.p[-1].v += V(0, .10, s * .10); m.both(ball(.09, '#fff3dc' if s < 0 else '#ff2a1a', LAMP if s < 0 else NEON, (.55, 8.75, s * 10.72), 7, 5))
    m.extra = dict(lamps=[[.55, 8.75, -10.85, .8, '#fff0d0'], [-.55, 8.75, -10.85, .8, '#fff0d0']]); return m
def fountain():
    m = Model('fountainDry'); r = random.Random(8); m.add(lathe([(4.1, -.5), (4.1, .55), (4.02, .62), (3.55, .62), (3.5, .56), (3.5, .06), (0, .04)], 32, '#7fa6a8', TILE, angle=30), lathe([(4.11, .12), (4.14, .15), (4.11, .18)], 32, CYN, FLICK, angle=80)); m.add(lathe([(.85, .0), (.7, .5), (.42, .9), (.34, 1.35), (1.45, 1.55), (1.52, 1.66), (1.42, 1.68), (.4, 1.52), (.26, 1.75), (.22, 2.2), (.78, 2.34), (.82, 2.42), (.74, 2.43), (.18, 2.36), (.12, 2.7)], 20, '#c9ced1', PLASTER, angle=40))
    # a broken ribbon of steel, the old centrepiece
    P = [(.9 * cos(t * 2.2) * (1 - t * .55), 2.5 + t * 1.3 * sin(t * 2.6 + .3), .9 * sin(t * 2.2) * (1 - t * .55)) for t in np.linspace(0, 1.15, 16)]; m.add(tube(P, [.05 + .05 * sin(i / 15 * pi) for i in range(16)], 6, '#d8dde2', CHROME, True, 80, 0, .35))
    for i in range(14): a, q = r.uniform(0, 6.28), r.uniform(1.2, 3.2); m.add(rock(.15 * r.uniform(.4, 1.4), .09, .13, '#a9b8b8', (q * cos(a), .08, q * sin(a)), 40 + i, 1, CONCRETE))
    for i in range(40): a, q = r.uniform(0, 6.28), r.uniform(1.0, 3.3); m.add(cyl(.03, .008, 6, '#c8a24a', CHROME, (q * cos(a), .062, q * sin(a))))
    for i in range(8): a = i * pi / 4; m.add(cyl(.05, .16, 7, STL, STEEL, (2.6 * cos(a), .05, 2.6 * sin(a))))
    return m
def security_gate():
    """Two scanner pylons, a warning header and a curtain of red beams."""
    m = Model('securityGate')
    for s in (-1, 1):
        q = [prism([(-.5, -.3), (-.5, 3.1), (-.3, 3.4), (.3, 3.4), (.5, 3.1), (.5, -.3)], 3.72, 4.58, GUN, STEEL, .03), rect((3.715, 1.6, 0), (0, 0, .10), (0, 1.35, 0), '#ff1a1a', NEON), rect((4.15, 2.45, -.515), (-.30, 0, 0), (0, .42, 0), '#ff3a2a', SCREEN), bx(3.9, 4.4, .3, 1.5, -.53, -.49, BLK, PLASTIC), rect((4.15, 2.45, .515), (.30, 0, 0), (0, .42, 0), '#ff3a2a', SCREEN), ball(.11, '#ff2a1a', FLICK, (4.15, 3.46, 0), 9, 5, (1, .9, 1)), strip((3.74, .02, -.52), (4.56, .02, -.52), '#ff2a1a')]
        for j in range(4): q.append(rect((4.15, .45 + j * .25, -.535), (-.18, 0, 0), (0, .03, 0), '#e8b21c', PLASTIC))
        m.add(q if s > 0 else [p.mirror() for p in q])
    m.add(bx(-3.8, 3.8, 3.05, 3.35, -.16, .16, GUN, STEEL, .02))
    for f, dz in ((1, .165), (-1, -.165)):
        for i in range(18): x = -3.5 + i * .4; m.add(Part([(x, 3.08, dz), (x + .2, 3.08, dz), (x + .35, 3.32, dz), (x + .15, 3.32, dz)], [(0, 1, 2, 3)[::f]], '#e8b21c', PLASTIC, 20))
    for i in range(8): y = .35 + i * .34; m.add(tube([(-3.72, y, 0), (3.72, y, 0)], .011, 4, '#ff1414', FLICK if i in (2, 5) else NEON, False, 90))
    m.extra = dict(lamps=[[4.15, 3.46, 0, 1.2, '#ff3020'], [-4.15, 3.46, 0, 1.2, '#ff3020']]); return m
FNS = [(lambda: escalator('escalator', False), dict(rays=24)), (lambda: escalator('escalatorBroken', True), dict(rays=24, half=False)), (neon_sign, {}), (holo_ad, {}), (kiosk, {}), (vending, dict(dist=.5)), (mannequin, dict(dist=.7)), (skylight, dict(ground=False)), (catwalk, dict(ground=False)), (pillar, dict(dist=1)), (monorail, dict(dist=1.5)), (fountain, dict(dist=1)), (security_gate, {})]
if __name__ == '__main__': save('scenery_mall.glb', FNS)
