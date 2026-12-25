"""Pedestrians: three winter coats over the CC0 base body, one mesh each with swappable extras, palette zones in vertex colour. -> assets/rider-peds.glb"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rider_lib import *
reset(); NB = len(BONES); st = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); gau = lambda x, w: np.exp(-(x / w) ** 2); F3 = lambda *a: np.array(a, float)
v0, JJ = human(.5, .45, .55, (.4, .3, .3), 1.72); ob, of, og = base_obj(); body = np.array([f for f, g in zip(of, og) if g == 'body']); n0 = len(v0); W0 = np.zeros((n0, NB))
for k, (i, w) in mh_weights(n0).items(): W0[i, B[bone_of(k)]] += w
W0 /= np.maximum(W0.sum(1, keepdims=True), 1e-9); hw = W0[:, B['head']] + W0[:, B['neck']] * .0; hd = JJ['head']; v0 = v0 + (v0 - hd) * .06 * hw[:, None]
# bind pose: standing, arms hanging 14 degrees out
q = {'hips': (JJ['upperleg01.L'] + JJ['upperleg01.R']) / 2 + F3(0, .03, 0), 'spine': JJ['spine04'], 'chest': JJ['spine02'], 'neck': JJ['neck01'], 'head': JJ['head']}; SOLE = .02
for s, sg in (('L', -1), ('R', 1)):
    q['clav' + s] = JJ['clavicle.' + s]; q['uarm' + s] = JJ['upperarm01.' + s]; a1 = np.linalg.norm(JJ['lowerarm01.' + s] - JJ['upperarm01.' + s]); a2 = np.linalg.norm(JJ['wrist.' + s] - JJ['lowerarm01.' + s]); d1 = F3(-.05, -.80, sg * .60); d2 = F3(.16, -.88, sg * .44); q['larm' + s] = q['uarm' + s] + d1 / np.linalg.norm(d1) * a1; q['hand' + s] = q['larm' + s] + d2 / np.linalg.norm(d2) * a2
    q['uleg' + s] = JJ['upperleg01.' + s]; q['foot' + s] = JJ['foot.' + s] * F3(1, 1, 0) + F3(0, 0, sg * .10); q['lleg' + s] = (q['uleg' + s] + q['foot' + s]) / 2 + F3(.012, .005, 0)
for b in q: q[b] = q[b] + F3(0, SOLE, 0)
J = {b: q.get(b, q['chest']) for b in BONES}; v0 = v0 + F3(0, SOLE, 0); C = J['head'] + F3(.004, .054, 0); print({k: np.round(p, 3).tolist() for k, p in q.items()})
def zone(n, z, shade=1.): c = np.zeros((n, 3)); c[:, 0] = shade; c[:, 1] = z / 16; c[:, 2] = 1; return c
SKIN, LIPS, EYE, COAT, COAT2, PANTS, SHOES, GLOVE, HAT, HAIR, SCARF, BAG, BAG2, CUP, BTN = range(15)
def seg(P, a, b): t = np.clip(((P - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1); return np.linalg.norm(P - a - t[:, None] * (b - a), axis=1)
def weights(p, kind):
    segs = {'hips': (J['hips'] - F3(0, .05, 0), J['spine']), 'spine': (J['spine'], J['chest']), 'chest': (J['chest'], J['neck'] - F3(0, .04, 0))}; r = {'hips': .13, 'spine': .13, 'chest': .15}
    for s in 'LR': segs['uarm' + s] = (J['uarm' + s], J['larm' + s]); segs['larm' + s] = (J['larm' + s], J['hand' + s]); segs['uleg' + s] = (J['uleg' + s], J['lleg' + s]); segs['lleg' + s] = (J['lleg' + s], J['foot' + s]); r['uarm' + s] = r['larm' + s] = .055; r['uleg' + s] = r['lleg' + s] = .08
    use = [b for b in segs if (kind == 'coat' and not b.startswith('lleg')) or (kind == 'pants' and b[:4] in ('hips', 'uleg', 'lleg'))]; D = np.stack([seg(p, *segs[b]) - r[b] for b in use], 1); w = np.exp(-(D - D.min(1, keepdims=True)) / .022); W = np.zeros((len(p), NB))
    for i, b in enumerate(use):
        x = w[:, i]; 
        if b[-1] in 'LR' and kind == 'pants': x = x * (p[:, 2] * (-1 if b[-1] == 'L' else 1) > -.02)
        W[:, B[b]] = x
    if kind == 'coat':                       # skirt of a long coat follows both thighs softly
        k = 1.28 * st(J['ulegL'][1] + .02, J['ulegL'][1] - .20, p[:, 1]) * (np.abs(p[:, 2]) < .28) * (seg(p, J['larmL'], J['handL']) > .075) * (seg(p, J['larmR'], J['handR']) > .075); lr = st(-.085, .085, p[:, 2]); S = np.zeros_like(W); S[:, B['hips']] = 1 - .72 * k; S[:, B['ulegL']] = .72 * k * (1 - lr); S[:, B['ulegR']] = .72 * k * lr; low = (p[:, 1] < J['ulegL'][1] + .03) & (np.abs(p[:, 2]) < .28) & (seg(p, J['larmL'], J['handL']) > .075) & (seg(p, J['larmR'], J['handR']) > .075); W[low] = S[low]
    return W / W.sum(1, keepdims=True)
def one(b, n): W = np.zeros((n, NB)); W[:, B[b]] = 1; return W
def occl(v, n, t, k=.6, dist=.16): return 1 - k + k * ao_of(v, n, t, (), dist, 28)
def mk(fn, lo, hi, h, tgt, disp, z, W, zf=None, k=.6, mixn=.75):
    v, f = nets(fn, lo, hi, h); lv, n, t, i = finish(v, f, tgt, disp, 2, mixn); c = zone(len(lv), z, occl(lv, n, t, k)); 
    if zf: zf(lv, c)
    w = W(lv) if callable(W) else one(W, len(lv)); return lv, n, t, w, c
# ---------------------------------------------------------------- shared pieces
def head(fem):
    fc = body; w = W0[:, B['head']] + W0[:, B['neck']]; c = v0[fc].mean(1); keep = (w[fc].min(1) > .3) & (c[:, 1] > J['neck'][1] - .01); used = np.unique(fc[keep]); mp = np.zeros(n0, int); mp[used] = np.arange(len(used)); v = v0[used]; f = mp[fc[keep]]; lv, n, t, i = finish(v, f, 760, None, 0, .7); W = np.zeros((len(lv), NB)); k = st(J['neck'][1], J['head'][1], lv[:, 1]); W[:, B['head']] = k; W[:, B['neck']] = 1 - k; z = np.abs(lv[:, 2]); e = lv - J['head']; col = zone(len(lv), SKIN, .55 + .45 * ao_of(lv, n, t, (), .05)); lips = (np.abs(e[:, 1] + .036) < .009) & (z < .022) & (e[:, 0] > .085); col[lips, 1] = LIPS / 16
    ey = [i for i, g in enumerate(og) if g in ('helper-l-eye', 'helper-r-eye')]; P = [(lv, n, t, W, col)]
    for sg in (-1, 1):
        ev = v0[np.unique(np.concatenate([of[i] for i in ey]))]; ev = ev[ev[:, 2] * sg > 0]; ec = (ev.min(0) + ev.max(0)) / 2; r = (ev.max(0) - ev.min(0))[1] / 2; a = np.linspace(0, 2 * math.pi, 7)[:-1]; ring = np.stack([np.zeros(6), np.sin(a) * r * .62, np.cos(a) * r * 1.05], 1); vv = np.vstack([ec + F3(r * 1.02, 0, 0), ec + F3(r * .80, 0, 0) + ring]); P.append((vv, np.tile(F3(1, 0, 0), (7, 1)), np.array([[0, 1 + (k + 1) % 6, 1 + k] for k in range(6)]), one('head', 7), zone(7, EYE, 1)))
        b0 = ec + F3(r * 1.02, r * 1.55, -sg * r * .9); b1 = ec + F3(r * .80, r * 1.75, sg * r * 1.0); m = (b0 + b1) / 2 + F3(.002, .003, 0); hh = F3(0, .0032, 0); vv = np.array([b0 - hh, b0 + hh, m - hh, m + hh, b1 - hh * .4, b1 + hh * .4]) + F3(.0045, 0, 0); tt = [[0, 1, 3], [0, 3, 2], [2, 3, 5], [2, 5, 4]]; tt = tt if sg > 0 else [x[::-1] for x in tt]; tt = [x[::-1] for x in tt]; P.append((vv, np.tile(F3(1, 0, 0), (6, 1)), np.array(tt), one('head', 6), zone(6, HAIR, 1)))
    return P
def legs(boot):
    def fn(P):
        f = np.full(P.shape[:-1], 1., F)
        for s in 'LR': h, k, a = J['uleg' + s], J['lleg' + s], J['foot' + s]; f = np.minimum(f, smin(cone(P, h + F3(-.01, .0, 0), k, .092, .066), cone(P, k, a + F3(-.008, .03, 0), .066, .058), .03))
        return smin(f, ellipsoid(P, J['hips'] + F3(-.01, -.03, 0), (.12, .11, .16)), .04)
    def dsp(p): return (np.abs(np.sin(p[:, 1] * 60 + fbm(p * 12, 2) * 2)) ** .8 - .6) * .005 * (gau(p[:, 1] - .50, .09) + gau(p[:, 1] - .16, .07) + .2)
    P = [mk(fn, (-.2, .10, -.3), (.2, 1.05, .3), .012, 430, dsp, PANTS, lambda v: weights(v, 'pants'))]
    for s in 'LR':
        a = J['foot' + s]
        def sh(P): y = P[..., 1]; f = smin(cone(P, a * F3(1, 0, 1) + F3(-.02, .062, 0), a * F3(1, 0, 1) + F3(.125, .050, 0), .046, .042), cone(P, a * F3(1, 0, 1) + F3(-.012, .08, 0), a + F3(-.01, .14 if boot else .03, 0), .050, .056), .02); f = np.maximum(f, .022 - y); return np.minimum(f, np.maximum(np.maximum(smin(cone(P, a * F3(1, 0, 1) + F3(-.02, .02, 0), a * F3(1, 0, 1) + F3(.125, .02, 0), .052, .050), np.full_like(y, 1), .01), y - .030), .002 - y))
        def zf(v, c): c[v[:, 1] < .031, 0] *= .45
        P.append(mk(sh, a - F3(.12, .12, .08), a + F3(.22, .2, .08), .0085, 190, None, SHOES, 'foot' + s, zf))
    return P
def hands():
    P = []
    for s, sg in (('L', -1), ('R', 1)):
        h = J['hand' + s]; ax = h - J['larm' + s]; ax /= np.linalg.norm(ax); fw = F3(1, 0, 0)
        def fn(P): return smin(smin(cone(P, h - ax * .05, h + ax * .01, .042, .034), ellipsoid(P, h + ax * .072 + fw * .006, (.046, .070, .026)), .015), cone(P, h + ax * .035 + fw * .030, h + ax * .080 + fw * .052, .017, .013), .010)
        P.append(mk(fn, h - .13, h + F3(.13, .10, .13), .008, 150, None, GLOVE, 'hand' + s))
    return P
def skullr(P, k): return ellipsoid(P, C + F3(-.002, .012, 0), (.105 + k, .118 + k, .080 + k))
hl = lambda P, f, b: (P[..., 1] - C[1]) - np.interp(P[..., 0] - C[0], [-.11, .11], [b, f])
def hat(kind):
    if kind == 'beanie': fn = lambda P: smin(smax(np.maximum(skullr(P, .021), ellipsoid(P, C + F3(-.02, .05, 0), (.15, .135, .108))), -hl(P, .045, -.02) - .0, .006), smax(np.abs(skullr(P, .022)) - .009, np.abs(hl(P, .052, -.010)) - .022, .006), .004); return [mk(fn, C - F3(.18, .10, .14), C + F3(.18, .22, .14), .0085, 320, lambda p: .0025 * np.sin(np.arctan2(p[:, 2], p[:, 0] - C[0]) * 26) * (hl(p, .052, -.01) < .024), HAT, 'head', k=.4)]
    pom = C + F3(-.022, .160, 0); return [mk(lambda P: ball(P, pom, .036) + np.sin(P[..., 0] * 190) * np.sin(P[..., 1] * 180) * np.sin(P[..., 2] * 200) * .007, pom - .06, pom + .06, .007, 110, None, HAIR, 'head', lambda v, c: c.__setitem__((slice(None), 1), COAT2 / 16), k=.5)]
def hairs(kind):
    if kind == 'short': fn = lambda P: smax(smax(skullr(P, .010), -hl(P, .058, -.075), .006), -ellipsoid(P, C + F3(.13, -.03, 0), (.075, .085, .075)), .006)
    else:
        def fn(P): dr = smin(cone(P, C + F3(-.055, .02, 0), C + F3(-.090, -.20, 0), .075, .055), np.minimum(cone(P, C + F3(-.02, .02, .055), C + F3(-.03, -.19, .085), .045, .030), cone(P, C + F3(-.02, .02, -.055), C + F3(-.03, -.19, -.085), .045, .030)), .03); return smax(smin(smax(skullr(P, .011), -hl(P, .058, -.10), .01), dr, .02), -np.minimum(ellipsoid(P, C + F3(.10, -.05, 0), (.075, .115, .072)), cone(P, C + F3(.02, -.04, 0), J['neck'], .066, .060)), .006)
    lo = C - F3(.18, .30 if kind != 'short' else .14, .15); return [mk(fn, lo, C + F3(.18, .17, .15), .0085, 300 if kind == 'short' else 380, lambda p: (np.abs(np.sin(np.arctan2(p[:, 2], p[:, 0] - C[0]) * 11 + p[:, 1] * 8 + fbm(p * 18, 2) * 1.5)) - .5) * .006, HAIR, 'head', k=.5)]
def scarf():
    N = J['neck'] + F3(.022, .040, 0); fn = lambda P: np.minimum(np.abs(np.hypot(np.hypot((P[..., 0] - N[0]) / 1.05, P[..., 2]) - .088, (P[..., 1] - N[1] + .25 * (P[..., 0] - N[0])) / 1.35)) - .031, np.minimum(rbox(P, N + F3(.112, -.13, .030), (.016, .125, .036), .012, rotm(F3(0, 0, 1), .10)), rbox(P, N + F3(.108, -.09, -.028), (.015, .09, .034), .012, rotm(F3(0, 0, 1), .10)))); return [mk(fn, N - F3(.16, .30, .16), N + F3(.18, .09, .16), .0095, 300, lambda p: (np.abs(np.sin(p[:, 1] * 70 + np.arctan2(p[:, 2], p[:, 0] - N[0]) * 2)) - .5) * .008 * (p[:, 1] > N[1] - .05), SCARF, lambda v: (lambda k: k[:, None] * one('neck', len(v)) + (1 - k)[:, None] * one('chest', len(v)))(st(N[1] - .05, N[1] + .03, v[:, 1])))]
def bags():
    P = []
    for s, sg, h2, z in (('R', 1, .17, BAG), ('L', -1, .13, BAG2)):
        g = J['hand' + s] + (J['hand' + s] - J['larm' + s]) * .34; ctr = g - F3(0, .10 + h2, 0); hx, hy, hz = .15 if s == 'R' else .11, h2, .055; x = np.array([-1, 1]) ; vs, ns, fs = [], [], []
        def face(a, b, c, d, n): i = len(vs); vs.extend([a, b, c, d]); ns.extend([n] * 4); fs.extend([[i, i + 1, i + 2], [i, i + 2, i + 3]])
        cs = lambda i, j, k: ctr + F3(i * hx * (1 if j < 0 else 1.04), j * hy, k * hz * (1 if j < 0 else .8))
        face(cs(1, -1, 1), cs(1, -1, -1), cs(1, 1, -1), cs(1, 1, 1), F3(1, 0, 0)); face(cs(-1, -1, -1), cs(-1, -1, 1), cs(-1, 1, 1), cs(-1, 1, -1), F3(-1, 0, 0)); face(cs(-1, -1, 1), cs(1, -1, 1), cs(1, 1, 1), cs(-1, 1, 1), F3(0, 0, 1)); face(cs(1, -1, -1), cs(-1, -1, -1), cs(-1, 1, -1), cs(1, 1, -1), F3(0, 0, -1)); face(cs(-1, -1, -1), cs(1, -1, -1), cs(1, -1, 1), cs(-1, -1, 1), F3(0, -1, 0)); top = len(vs); face(cs(-1, .9, 1), cs(1, .9, 1), cs(1, .9, -1), cs(-1, .9, -1), F3(0, 1, 0))
        for k in (-.7, .7):
            pts = [ctr + F3(-hx * .5, hy, k * hz), g + F3(-.02, -.01, k * .012), g + F3(.02, -.01, k * .012), ctr + F3(hx * .5, hy, k * hz)]
            for a, b in zip(pts[:-1], pts[1:]): d = b - a; o = np.cross(d, F3(0, 0, 1)); o = o / np.linalg.norm(o) * .0045; i = len(vs); vs.extend([a - o, b - o, b + o, a + o] * 2); ns.extend([F3(0, 0, 1)] * 4 + [F3(0, 0, -1)] * 4); fs.extend([[i, i + 1, i + 2], [i, i + 2, i + 3], [i + 6, i + 5, i + 4], [i + 7, i + 6, i + 4]])
        c = zone(len(vs), z, 1.); c[:, 0] = .75 + .25 * (np.array(vs)[:, 1] - ctr[1] + hy) / (2 * hy); c[top:top + 4, 0] = .3; P.append((np.array(vs), np.array(ns), np.array(fs), one('hand' + s, len(vs)), c))
    return P
def lathe(ctr, prof, zf, bone, n=10, ax=None):
    R = np.eye(3) if ax is None else frame(y=ax, x=F3(1, 0, .2)); a = np.linspace(0, 2 * math.pi, n + 1); vs = np.array([ctr + R @ F3(r * math.cos(t), y, r * math.sin(t)) for y, r in prof for t in a]); fs = [q for i in range(len(prof) - 1) for k in range(n) for q in ([i * (n + 1) + k, (i + 1) * (n + 1) + k, (i + 1) * (n + 1) + k + 1], [i * (n + 1) + k, (i + 1) * (n + 1) + k + 1, i * (n + 1) + k + 1])]; ns = np.zeros_like(vs)
    for q in fs: g = np.cross(vs[q[1]] - vs[q[0]], vs[q[2]] - vs[q[0]]); ns[q] += g
    ns /= np.maximum(np.linalg.norm(ns, axis=1), 1e-9)[:, None]; c = zone(len(vs), CUP); c[:, 1] = np.repeat([zf(y) for y, _ in prof], n + 1) / 16; return vs, ns, np.array(fs), one(bone, len(vs)), c
def cup():
    h = J['handR']; ax = h - J['larmR']; ax /= np.linalg.norm(ax); up = np.cross(F3(0, 0, 1), ax); up /= np.linalg.norm(up); up = up if up[0] > 0 else -up          # stands upright once the forearm is level
    return [lathe(h + ax * .072 + F3(.030, 0, 0) * 1 - up * .03 + np.cross(ax, up) * -.028, [(-.055, .001), (-.055, .027), (-.01, .031), (.02, .033), (.022, .0335), (.045, .036), (.047, .039), (.056, .038), (.058, .034), (.058, .001)], lambda y: BTN if y > .046 or -.02 < y < .021 else CUP, 'handR', 10, up)]
def phone():
    h = J['handL']; ax = h - J['larmL']; ax /= np.linalg.norm(ax); up = F3(1, 0, 0) - ax * ax[0]; up /= np.linalg.norm(up); sd = np.cross(ax, up); R = np.stack([ax, up, sd], 1); c = h + ax * .085 + up * .045; vs, ns, fs = [], [], []
    for a in range(3):
        for sg in (-1, 1):
            n = np.zeros(3); n[a] = sg; u = np.roll(n, 1) * sg; w = np.cross(n, u); hf = F3(.006, .072, .036); i = len(vs); vs += [c + R @ ((n + u * x + w * y) * hf) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; ns += [R @ n] * 4; fs += [[i, i + 1, i + 2], [i, i + 2, i + 3]]
    z = zone(24, EYE, 1.); return [(np.array(vs), np.array(ns), np.array(fs), one('handL', 24), z)]
# ---------------------------------------------------------------- the coats
def coat(kind):
    hem = {'puffer': .50, 'parka': .74, 'peacoat': .68}[kind]; fat = {'puffer': .022, 'parka': .018, 'peacoat': 0.}[kind]; hy, wy, cy, sy, ny = J['hips'][1], J['spine'][1] + .05, J['chest'][1] + .08, J['uarmL'][1], J['neck'][1]
    rows = [(hem - .1, -.005, .160 + fat * .8, .200 + fat), (hy - .10, -.010, .152 + fat, .195 + fat), (hy, -.012, .145 + fat, .188 + fat), (wy, -.004, .122 + fat, .160 + fat * (1.1 if kind != 'peacoat' else 0)), (cy, -.002, .128 + fat, .178 + fat), (sy - .02, -.012, .108 + fat, .170), (sy + .035, -.014, .085, .115), (ny + .01, .0, .070, .074), (ny + .075, .022, .078, .080), (ny + .2, .05, .09, .09)]; p = np.array(rows)
    def torso(P): y = P[..., 1]; c, a, b = (np.interp(y, p[:, 0], p[:, i]) for i in (1, 2, 3)); q_ = (np.abs((P[..., 0] - c) / a) ** 2.3 + np.abs(P[..., 2] / b) ** 2.3) ** (1 / 2.3); return ((q_ - 1) * np.minimum(a, b)).astype(F)
    ct = ny + {'puffer': .075, 'parka': .030, 'peacoat': .035}[kind]
    def fn(P):
        f = torso(P); f = np.maximum(f, (P[..., 1] - ct + .35 * (P[..., 0] - .02)) * .94); f = np.maximum(f, hem - P[..., 1])
        for s in 'LR': a = J['uarm' + s] * F3(1, 1, .86) + F3(-.012, .002, 0); e = J['larm' + s]; w = J['hand' + s]; w1 = w - (w - e) * .02; f = smin(f, smin(cone(P, a, e, .070 + fat * .9, .056 + fat * .9), smax(cone(P, e, w, .056 + fat * .9, .046 + fat * .7), plane(P, w1, w - e), .008), .02), .03)
        f = smax(f, -np.maximum(ellipsoid(P, (.02, ct + .04, 0), (.068, .10, .068)), -1), .006); return f
    sleeves = lambda p: np.minimum(seg(p, J['uarmL'], J['handL']), seg(p, J['uarmR'], J['handR'])) < .098
    def dsp(p):
        y = p[:, 1]; w = fbm(p * 9, 3); f = p[:, 0] > 0; z = p[:, 2]; m = seg(p, J['larmL'], J['handL']); m = np.minimum(m, seg(p, J['larmR'], J['handR'])); arm = sleeves(p) & (np.abs(z) > .17); h = np.zeros(len(p))
        if kind == 'puffer': h += (np.abs(np.sin(np.pi * (y + .012 * w) / .078)) ** .55 - .66) * .021 * st(hem, hem + .02, y); h *= 1 - .8 * gau(z, .016) * f; h -= .010 * gau(z, .004) * f
        else:
            h += (np.abs(np.sin(np.pi * (y * 11 + w * .8 + np.abs(z) * 2))) ** .8 - .6) * (.006 * gau(y - J['spine'][1] - .05, .06) + .009 * arm * gau(y - J['larmL'][1], .10) + .002)
            h += .005 * f * (st(.0, .003, z + .045) if kind == 'peacoat' else st(.003, 0, np.abs(z) - .022)) * (y < ny - .02)
            for sg in (-1, 1): d = np.maximum(np.abs(z * sg - .105) - .052, np.abs(y - hy - .06) - (.013 if kind == 'peacoat' else .02)); h += .007 * f * st(.003, -.003, d)
            if kind == 'parka': h += .005 * st(.004, 0, np.abs(y - J['spine'][1] - .03) - .009) * ~arm
        return h
    def zf(v, c):
        y, z = v[:, 1], v[:, 2]
        if kind == 'puffer': c[:, 0] *= .72 + .28 * np.abs(np.sin(np.pi * y / .078)) ** .5
        c[(v[:, 0] > 0) & (np.abs(z) < .006) & (y < ny) & (kind != 'peacoat'), 0] *= .5
    P = [mk(fn, (-.24, hem - .03, -.58), (.24, ny + .16, .58), .0105, 1150 if kind == 'puffer' else 900, dsp, COAT, lambda v: collarw(weights(v, 'coat'), v), zf, .65)]
    if kind == 'parka':                      # fur-trimmed hood lying back
        N = J['neck'] + F3(-.02, .02, 0); P.append(mk(lambda P: smax(ellipsoid(P, N + F3(-.075, -.035, 0), (.062, .095, .125)), -ellipsoid(P, N + F3(-.05, .055, 0), (.055, .085, .095)), .01), N - .24, N + .2, .0105, 200, None, COAT, 'chest')); a = np.linspace(-2.45, 2.45, 13); pt = np.stack([N[0] - .015 - np.cos(a) * .10, N[1] + .025 - .045 * np.cos(a) * 0 - .02 * (np.abs(a) / 2.45) ** 2 * 1.5, np.sin(a) * .112], 1)
        def fur(P):
            f = np.full(P.shape[:-1], 1., F)
            for x, y in zip(pt[:-1], pt[1:]): f = np.minimum(f, cone(P, x, y, .026, .026))
            return f + np.sin(P[..., 0] * 210) * np.sin(P[..., 1] * 190) * np.sin(P[..., 2] * 200) * .008
        P.append(mk(fur, N - F3(.2, .1, .2), N + F3(.2, .1, .2), .009, 210, None, COAT2, 'chest'))
    if kind == 'peacoat':                    # broad collar and two rows of buttons
        N = J['neck'] + F3(.0, .012, 0)
        def col(P):
            e = P - N.astype(F); r = np.hypot(e[..., 0] / 1.05, e[..., 2]); y = e[..., 1] + .55 * np.maximum(0, e[..., 0]); f = np.abs(r - .094 + .55 * np.clip(y, -.1, .06)) - .009; return smax(f, np.abs(y - .000) - .042 - .05 * np.clip(e[..., 0] / .1, 0, 1), .008)
        P.append(mk(col, N - F3(.18, .16, .18), N + F3(.2, .08, .18), .009, 260, None, COAT, 'chest', k=.5))
        for y in (hy + .10, hy + .20, hy + .30):
            for z in (-.050, .062): x = max(r for r in np.arange(0, .24, .002) if torso(np.array([[r, y, z]], F))[0] < 0) + .004; c = F3(x, y, z); a = np.linspace(0, 2 * math.pi, 7)[:-1]; vv = np.vstack([c + F3(.006, 0, 0), c + np.stack([a * 0, np.sin(a) * .012, np.cos(a) * .012], 1)]); P.append((vv, np.tile(F3(1, 0, 0), (7, 1)), np.array([[0, 1 + (k + 1) % 6, 1 + k] for k in range(6)]), weights(vv, 'coat'), zone(7, BTN, 1.)))
    return P
def collarw(W, v): k = st(J['neck'][1] - .01, J['neck'][1] + .05, v[:, 1]) * .5 * (np.abs(v[:, 2]) < .12); W = W * (1 - k[:, None]); W[:, B['neck']] += k; return W
G = Glb(); shared = dict(head=head(0), legs=legs(0), hands=hands(), beanie=hat('beanie'), pom=hat('pom'), short=hairs('short'), long=hairs('long'), scarf=scarf(), bags=bags(), cup=cup(), phone=phone())
for kind in ('puffer', 'parka', 'peacoat'):
    parts = dict(core=shared['head'] + shared['legs'] + shared['hands'] + coat(kind), **{k: shared[k] for k in ('beanie', 'pom', 'short', 'long', 'scarf', 'bags', 'cup', 'phone')}); V_, N_, T_, W_, C_, R, o, cnt = [], [], [], [], [], {}, 0, 0
    for k, ps in parts.items():
        s0 = cnt
        for v, n, t, w, c in ps: V_.append(v); N_.append(n); T_.append(np.asarray(t) + o); W_.append(w); C_.append(c); o += len(v); cnt += len(t)
        R[k] = [s0 * 3, (cnt - s0) * 3]
    j, w = quant_weights(np.vstack(W_)); G.mesh(kind, np.vstack(V_), np.vstack(N_), np.vstack(T_), None, None, np.vstack(C_), j, w, None, 2.0, ranges=R); print(kind, {k: r[1] // 3 for k, r in R.items()})
    if 'PV' in os.environ:
        T0 = np.vstack(T_)[:]; keep = np.ones(len(T0), bool)
        for k in ({'puffer': ('long', 'cup', 'phone', 'pom'), 'parka': ('beanie', 'pom', 'short', 'bags', 'scarf'), 'peacoat': ('bags', 'long', 'beanie', 'pom', 'phone')}[kind]): a, b = R[k]; keep[a // 3:(a + b) // 3] = False
        ob_ = obj(kind, np.vstack(V_), T0[keep]); preview([ob_], f'{WORK}/ped_{kind}.jpg', [((1, .15, -.45), (0, .88, 0), .95), ((-1, .2, .5), (0, .88, 0), .95)], (400, 760), 10, colors=[(.55, .5, .45)])
G.extras['bones'] = BONES; G.extras['joints'] = [np.round(J[b], 5).tolist() for b in BONES]; G.write(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'rider-peds.glb'))
if 'PV' in os.environ: os.system(f'cd {WORK}; convert ped_puffer.jpg ped_parka.jpg ped_peacoat.jpg +append peds.jpg')
