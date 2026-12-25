"""Stage 4b: yeti, robot and snowman on the rider's skeleton. Writes WORK/alt.npy, picked up by rider_export.py."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rider_lib import *
import rider_cloth as rc
J = rc.J; d = rc.d; NB = len(BONES); OUT = []; rc.pants(np.zeros((1, 3))); F3 = lambda *a: np.array(a, float)
st = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); gau = lambda x, w: np.exp(-(x / w) ** 2)
def hexc(h): c = np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]); return np.where(c < .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def soft(p, segs, k):
    """weights from distance to bone segments: segs = [(bone, a, b, radius)]"""
    D = np.stack([np.linalg.norm(p - a - np.clip(((p - a) @ (b - a)) / max(1e-9, (b - a) @ (b - a)), 0, 1)[:, None] * (b - a), axis=1) - r for _, a, b, r in segs], 1); w = np.exp(-(D - D.min(1, keepdims=True)) / k); W = np.zeros((len(p), NB))
    for i, (b, *_) in enumerate(segs): W[:, B[b]] += w[:, i]
    return W / W.sum(1, keepdims=True)
LIMBS = lambda s: [('uarm' + s, J['uarm' + s], J['larm' + s], .07), ('larm' + s, J['larm' + s], J['hand' + s], .06), ('hand' + s, J['hand' + s], J['hand' + s] + (J['hand' + s] - J['larm' + s]) * .5, .06), ('uleg' + s, J['uleg' + s], J['lleg' + s], .10), ('lleg' + s, J['lleg' + s], J['foot' + s], .08), ('foot' + s, J['foot' + s], J['foot' + s] + F3(.12, -.05, 0), .06)]
CORE = [('hips', J['hips'], J['spine'], .12), ('spine', J['spine'], J['chest'], .12), ('chest', J['chest'], J['neck'] - F3(.02, .05, 0), .14), ('head', J['head'] + F3(0, .03, 0), J['head'] + F3(0, .16, 0), .09), ('neck', J['neck'], J['head'], .07)]
def emit(name, v, n, t, W, col, uv=None, ao=True, others=(), k=.75, **kw):
    A = ao_of(v, n, t, others) if ao else np.ones(len(v)); c = np.broadcast_to(np.asarray(col, float), (len(v), 3)) * (1 - k + k * A[:, None]); OUT.append(dict(name=name, v=v, n=n, t=t, W=W, col=np.clip(c, 0, 1) ** 1.0, uv=uv, kw=kw)); print(name, len(v), len(t))
def merge(parts):
    """parts: (v, n, t, W, col[, uv])"""
    o = 0; T = []
    for p in parts: T.append(np.asarray(p[2]) + o); o += len(p[0])
    c = lambda i: np.concatenate([p[i] for p in parts]); return c(0), c(1), np.concatenate(T), c(3), c(4), (c(5) if len(parts[0]) > 5 else None)
def one(b, n): W = np.zeros((n, NB)); W[:, B[b]] = 1; return W
def tubem(path, rad, nseg=8, ell=None):
    path = np.asarray(path, float); T = np.gradient(path, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; N = np.cross(T[0], F3(.3, .2, .9)); vs, uv = [], []; rad = np.broadcast_to(rad, len(path)); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]
    for i in range(len(path)):
        N = N - T[i] * (N @ T[i]); N /= np.linalg.norm(N); C = np.cross(T[i], N)
        for k in range(nseg + 1): a = 2 * math.pi * k / nseg; vs.append(path[i] + (N * math.cos(a) + C * math.sin(a)) * rad[i]); uv.append((k / nseg * .3, L[i] / .6))
    m = nseg + 1; f = [t for i in range(len(path) - 1) for k in range(nseg) for t in ([i * m + k, i * m + k + 1, (i + 1) * m + k + 1], [i * m + k, (i + 1) * m + k + 1, (i + 1) * m + k])]; v = np.array(vs); n = np.zeros_like(v)
    for q in f: g = np.cross(v[q[1]] - v[q[0]], v[q[2]] - v[q[0]]); n[q] += g
    n[:: m] += n[nseg::m]; n[nseg::m] = n[:: m]; n /= np.maximum(np.linalg.norm(n, axis=1), 1e-12)[:, None]; return v, n, np.array(f), np.array(uv)
def scarf(rx, rz, y, c, r, back=-1):
    """a wound scarf with two tails blowing behind; fabric uv"""
    a = np.linspace(0, 4 * math.pi, 45); path = np.stack([c + np.cos(a) * (rx + .012 * np.sin(a * .5)), y + .022 * np.sin(a * .5 + .6) + .016 * np.cos(a), np.sin(a) * (rz + .010 * np.sin(a * .5))], 1); P0 = []; v, n, t, uv = tubem(path, r * (1 + .10 * np.sin(np.linspace(0, 40, 45))), 9); W = np.zeros((len(v), NB)); W[:, B['chest']] = .55; W[:, B['neck']] = .45; P0.append((v, n, t, W, np.ones((len(v), 3)), uv))
    for z0, L, w, sw in ((.045, .52, .062, .05), (-.02, .40, .058, -.05)):
        m = 12; s = np.linspace(0, 1, m); ctr = np.stack([c - rx * .85 - .75 * L * s - .025 * np.sin(s * 5), y + .02 - L * (.25 * s + .42 * s * s) + .018 * np.sin(s * 7 + z0 * 30), z0 + sw * s + .02 * np.sin(s * 6 + z0 * 40)], 1); vs, uv, ns, W = [], [], [], []
        for sd in (1, -1):
            for i in range(m):
                for k, z in enumerate((-1, -.35, .35, 1)): vs.append(ctr[i] + F3(-.002 * sd, (.003 + .007 * (abs(z) < .5)) * sd, z * w)); uv.append((z * w / .6, s[i] * L / .6)); ns.append(F3(-.5 * sd, .85 * sd, .35 * z)); q = np.zeros(NB); q[B['hood']] = .25 + .75 * min(1, s[i] * 2); q[B['chest']] = 1 - q[B['hood']]; W.append(q)
        f = []
        for sd in (0, 1):
            for i in range(m - 1):
                for k in range(3): a0 = sd * m * 4 + i * 4 + k; q = [a0, a0 + 1, a0 + 5, a0 + 4]; q = q if sd else q[::-1]; f += [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]
        fr = []                                                                       # fringe
        for k in range(7): z = -w + 2 * w * k / 6; b = len(vs); p = ctr[-1]; vs += [p + F3(0, 0, z - .005), p + F3(0, 0, z + .005), p + F3(-.036, -.030, z)]; uv += [(z / .6, L / .6)] * 3; ns += [F3(-.5, .85, 0)] * 3; q = np.zeros(NB); q[B['hood']] = 1; W += [q] * 3; f += [[b, b + 1, b + 2], [b, b + 2, b + 1]]
        ns = np.array(ns); ns /= np.linalg.norm(ns, axis=1)[:, None]; P0.append((np.array(vs), ns, np.array(f), np.array(W), np.ones((len(vs), 3)), np.array(uv)))
    return merge(P0)
reset(); hb = J['head']
# ================================================================ yeti: shaggy undercoat; the runtime plants the fur locks on it
def yeti():
    def fn(P):
        f = rc.loft(P, rc.smooth_prof([(.70, -.08, .145, .19), (.80, -.075, .138, .185), (.90, -.082, .126, .178), (1.0, -.075, .108, .160), (1.2, -.03, .108, .165), (1.30, .0, .085, .150), (1.42, .02, .10, .12), (1.55, .05, .10, .10)])); f = np.maximum(f, .74 - P[..., 1]); f = np.maximum(f, P[..., 1] - 1.50)
        for s in 'LR':
            a, e, w = rc.sleeve(s); f = smin(f, smin(cone(P, a, e, .090, .084), cone(P, e, w, .086, .078), .03), .05); h, k, an = rc.LEG[s]; A, R, sh = rc.boot_axes(s); f = smin(f, smin(cone(P, h, h + (k - h) * .72, .088, .078), cone(P, k + (h - k) * .06, A + sh * .02, .098, .100), .035), .05)
        sk = ellipsoid(P, (.070, 1.545, 0), (.122, .140, .100)); jaw = ellipsoid(P, (.115, 1.455, 0), (.085, .062, .082)); hd = smin(sk, jaw, .03); face = ellipsoid(P, (.215, 1.505, 0), (.088, .105, .076)); hd = smax(hd, -face, .02)
        for sg in (-1, 1): hd = smin(hd, ellipsoid(P, (.045, 1.560, .112 * sg), (.022, .034, .020)), .015)
        return smin(f, hd, .03)
    v, f = nets(fn, (-.40, .05, -.68), (.36, 1.80, .68), .0095)
    lv, n, t, i = finish(v, f, 2500, lambda P: fbm(P * F3(26, 9, 26), 3) * .012, 3); W = soft(lv, CORE + LIMBS('L') + LIMBS('R'), .022); sg = lv[:, 2]
    for s, q in (('L', sg > .02), ('R', sg < -.02)):
        for b in ('uleg', 'lleg', 'foot', 'uarm', 'larm', 'hand'): W[q, B[b + s]] = 0
    W /= W.sum(1, keepdims=True); emit('yeti_fur', lv, n, t, W, (.80, .86, .92), k=.8)
    P = np.load(WORK + '/parts.npy', allow_pickle=True).item()['gloves']; v = P['v'].astype(float); Wg = np.zeros((len(v), NB))
    for s, q in (('L', v[:, 2] < 0), ('R', v[:, 2] > 0)): h = J['hand' + s]; ax = h - J['larm' + s]; ax /= np.linalg.norm(ax); r = v[q] - h; k = st(-.05, .01, r @ ax); v[q] = h + r * (1 + .30 * k[:, None])
    keep = np.ones(len(P['f']), bool); fc = P['f']; c = v[fc].mean(1)
    for s in 'LR': h = J['hand' + s]; ax = h - J['larm' + s]; ax /= np.linalg.norm(ax); keep &= ~(((c - h) @ ax < -.045) & (np.linalg.norm(c - h, axis=1) < .2))
    lv, n, t, i = finish(v, fc[keep], 900, None, 1); 
    for s, q in (('L', lv[:, 2] < 0), ('R', lv[:, 2] > 0)): Wg = Wg if len(Wg) == len(lv) else np.zeros((len(lv), NB)); Wg[q, B['hand' + s]] = 1
    emit('yeti_skin2', lv, n, t, Wg, hexc('#6f94ad'))
# ================================================================ Model 78: a municipal machine, orange and enamel grey
def robot():
    EN, OR, DK, ST = hexc('#c3ccce'), hexc('#e2703a'), hexc('#22262b'), hexc('#8b9399'); parts = []; cl, cl2, glow = [], [], []; h = .0062
    def add(fn, lo, hi, tgt, W, col, disp=None, to=None, hh=None, uv=None):
        v, f = nets(fn, lo, hi, hh or h); lv, n, t, i = finish(v, f, max(48, int(tgt * .74)), disp, 2, .75); c = col(lv) if callable(col) else np.broadcast_to(col, (len(lv), 3)); A = ao_of(lv, n, t, (), .10, 24); c = c * (.35 + .65 * A[:, None]); w = W(lv) if callable(W) else one(W, len(lv)); (parts if to is None else to).append((lv, n, t, w, c) + ((uv(lv),) if uv else ()))
    lean = rotm(V(0, 0, 1), math.radians(-12)); cc = F3(-.035, 1.205, 0); L = lambda P: (P - cc.astype(F)) @ lean.astype(F)
    def chest(P):
        q = L(P); y = q[..., 1]; w = .185 - .05 * np.clip(-y, 0, .2) / .2 * 1.0; f = rbox(np.stack([q[..., 0], y, q[..., 2] * .185 / w], -1), (0, 0, 0), (.128, .160, .188), .045); f = smax(f, -rbox(q, (.128, .035, 0), (.012, .070, .105), .012), .003)            # gauge bay
        return np.minimum(f, cone(P, F3(.02, 1.36, 0), F3(.035, 1.425, 0), .075, .068))
    def chestc(v):
        q = (v - cc) @ lean; c = np.tile(EN, (len(v), 1)); bay = rbox(q.astype(F), (.13, .035, 0), (.02, .068, .103), .012) < 0; c[bay] = DK * 1.2; c[v[:, 1] > 1.385] = DK; return c
    add(chest, (-.25, 1.0, -.25), (.20, 1.45, .25), 620, 'chest', chestc)
    g = lambda y, z: cc + lean @ F3(.119, y, z)
    for z, y, r in ((-.050, .045, .034), (.038, .060, .022), (.038, .008, .022)): add(lambda P: smax(cone(P, g(y, z), g(y, z) + lean @ F3(.008, 0, 0), r, r), -cone(P, g(y, z) + lean @ F3(.008, 0, 0), g(y, z) + lean @ F3(.03, 0, 0), r * .82, r * .82), .001), g(y, z) - .06, g(y, z) + .06, 90, 'chest', ST, hh=.0035)
    for z, y in ((-.050, .045), (.038, .060), (.038, .008)): add(lambda P: ball(P, g(y, z) - lean @ F3(.006, 0, 0), .017 if y != .045 else .026), g(y, z) - .05, g(y, z) + .05, 60, 'chest', DK, to=glow, hh=.005)
    # boiler pack: tank and twin stacks
    tk = lambda x, y, z: cc + lean @ F3(x, y, z)
    add(lambda P: np.minimum(cone(P, tk(-.165, .02, -.10), tk(-.165, .02, .10), .062, .062), np.minimum(np.abs(length((P - tk(-.165, .02, 0).astype(F)) @ lean.astype(F) * np.array([1, 1, 0], F)) - .066) + np.minimum(np.abs(P[..., 2] - .055), np.abs(P[..., 2] + .055)) - .008, 1)), tk(-.165, .02, 0) - F3(.12, .12, .22), tk(-.165, .02, 0) + F3(.12, .12, .22), 240, 'chest', lambda v: np.where((np.abs(np.abs(v[:, 2]) - .055) < .011)[:, None], ST, OR))
    for z in (-.085, .085): add(lambda P: smax(np.minimum(cone(P, tk(-.155, .06, z), tk(-.150, .255, z), .021, .021), cone(P, tk(-.150, .235, z), tk(-.150, .275, z), .029, .029)), -cone(P, tk(-.150, .25, z), tk(-.150, .32, z), .020, .020), .002), tk(-.15, .15, z) - F3(.09, .16, .06), tk(-.15, .15, z) + F3(.09, .18, .06), 130, 'chest', lambda v: np.where((((v - cc) @ lean)[:, 1] > .232)[:, None], DK, ST), hh=.005)
    # waist bellows, pelvis
    def waist(v): W = np.zeros((len(v), NB)); k = st(.90, 1.08, v[:, 1]); W[:, B['chest']] = np.maximum(0, k * 2 - 1); W[:, B['hips']] = np.maximum(0, 1 - 2 * k); W[:, B['spine']] = 1 - W[:, B['chest']] - W[:, B['hips']]; return W
    a, b = F3(-.095, .90, 0), F3(-.07, 1.08, 0); add(lambda P: cone(P * np.array([1, 1, .82], F), a, b, .105, .110) + .010 * np.cos(P[..., 1] * 2 * math.pi / .034), (-.24, .84, -.17), (.08, 1.14, .17), 460, waist, DK)
    add(lambda P: smax(rbox(P, (-.10, .865, 0), (.105, .065, .150), .035), -np.minimum(ball(P, J['ulegL'], .072), ball(P, J['ulegR'], .072)), .004), (-.24, .76, -.2), (.05, .96, .2), 230, 'hips', EN)
    pod = F3(-.215, .86, 0); add(lambda P: rbox(P, pod, (.022, .035, .07), .01), pod - .1, pod + .1, 60, 'hips', DK)
    for s in 'LR':
        sg = -1 if s == 'L' else 1; ua, la, ha = J['uarm' + s], J['larm' + s], J['hand' + s]; ul, ll, ft = J['uleg' + s], J['lleg' + s], J['foot' + s]
        add(lambda P: ball(P, ua, .074), ua - .1, ua + .1, 130, 'uarm' + s, OR); add(lambda P: cone(P, ua, la, .036, .034), np.minimum(ua, la) - .06, np.maximum(ua, la) + .06, 120, 'uarm' + s, DK)
        m0, m1 = ua + (la - ua) * .36, ua + (la - ua) * .80; add(lambda P: smax(smax(cone(P, m0, m1, .057, .052), plane(P, m1, la - ua), .008), plane(P, m0, ua - la), .008), np.minimum(m0, m1) - .08, np.maximum(m0, m1) + .08, 160, 'uarm' + s, EN)
        add(lambda P: ball(P, la, .050), la - .07, la + .07, 130, 'larm' + s, ST); ax = (ha - la) / np.linalg.norm(ha - la); p0, p1 = la + ax * .055, ha - ax * .02
        add(lambda P: smax(smax(cone(P, p0, p1, .054, .070), plane(P, p1, ax), .010), plane(P, p0, -ax), .010), np.minimum(p0, p1) - .1, np.maximum(p0, p1) + .1, 180, 'larm' + s, EN); add(lambda P: smax(smax(cone(P, p1 - ax * .05, p1 - ax * .02, .0705, .0735), plane(P, p1 - ax * .022, ax), .004), plane(P, p1 - ax * .046, -ax), .004), p1 - .13, p1 + .13, 110, 'larm' + s, OR)
        sd = np.cross(ax, F3(0, 1, 0)); sd /= np.linalg.norm(sd); up = np.cross(sd, ax)
        def grip(P):
            f = np.minimum(ball(P, ha + ax * .012, .043), cone(P, ha + ax * .02, ha + ax * .045, .040, .034))
            for u, w in ((up * .030 + sd * .018, 1), (-up * .030 + sd * .018, 1), (-sd * .036, 1.05)): b0 = ha + ax * .035 + u; b1 = ha + ax * .085 + u * 1.45; b2 = ha + ax * .125 + u * .55; f = np.minimum(f, np.minimum(cone(P, b0, b1, .0165, .015), cone(P, b1, b2, .015, .010)))
            return f
        add(grip, ha - .12, ha + ax * .06 + .13, 300, 'hand' + s, lambda v: np.where(((v - ha) @ ax > .055)[:, None], ST, DK), hh=.005)
        add(lambda P: ball(P, ul, .066), ul - .09, ul + .09, 110, 'uleg' + s, ST); lx = (ll - ul) / np.linalg.norm(ll - ul); q0, q1 = ul + lx * .06, ll - lx * .045
        fwd = F3(1, 0, 0) - lx * lx[0]; fwd /= np.linalg.norm(fwd); Rl = np.stack([fwd, lx, np.cross(fwd, lx)], 1); mid = (q0 + q1) / 2; Lh = np.linalg.norm(q1 - q0) / 2
        add(lambda P: rbox(P, mid, (.070, Lh, .066), .030, Rl), mid - .24, mid + .24, 150, 'uleg' + s, EN); add(lambda P: ball(P, ll, .060), ll - .08, ll + .08, 130, 'lleg' + s, OR)
        sx = (ft - ll) / np.linalg.norm(ft - ll); fw = F3(1, 0, 0) - sx * sx[0]; fw /= np.linalg.norm(fw); Rs = np.stack([fw, sx, np.cross(fw, sx)], 1); s0, s1 = ll + sx * .05, ft - sx * .02; md = (s0 + s1) / 2; Lh2 = np.linalg.norm(s1 - s0) / 2
        add(lambda P: rbox(P, md, (.058, Lh2, .055), .026, Rs), md - .24, md + .24, 140, 'lleg' + s, EN)
        A, R, sh = rc.boot_axes(s); c0 = V(A[0] + .045, 0, A[2]); add(lambda P: smin(np.maximum(smin(rbox(P, c0 + R @ F3(0, .085, 0), (.142, .040, .052), .022, R), ball(P, A + F3(0, -.005, 0), .058), .02), .048 - P[..., 1]), 9, .001), c0 + F3(-.2, .03, -.14), c0 + F3(.2, .24, .14), 220, 'foot' + s, lambda v: np.where((v[:, 1] < .068)[:, None], DK, np.where(((v - c0) @ R)[:, [0]] > .07, OR, ST)))
        for ctr, half, RR, bn, fr in ((mid + fwd * .060 + (Rl[:, 2] * 0), (.022, Lh * .80, .058), Rl, 'uleg' + s, fwd), (md + fw * .050, (.022, Lh2 * .78, .050), Rs, 'lleg' + s, fw)):
            add(lambda P: rbox(P, ctr, half, .018, RR), ctr - .2, ctr + .2, 130, bn, (1, 1, 1), to=cl2, uv=lambda v: np.stack([(v - ctr) @ RR[:, 2] / .6, (v - ctr) @ -RR[:, 1] / .6], 1))
    # head: enamel drum with a grille and dial ears
    hc = F3(.078, 1.565, 0)
    def head(P):
        f = rbox(P, (.076, 1.548, 0), (.098, .105, .082), .042); f = np.minimum(f, cone(P, F3(.045, 1.40, 0), F3(.055, 1.47, 0), .045, .045) + .004 * np.cos(P[..., 1] * 420)); jaw = rbox(P, (.120, 1.462, 0), (.066, .026, .060), .014); f = np.minimum(f, jaw)
        for k in range(5): f = smax(f, -rbox(P, (.186, 1.462, -.036 + k * .018), (.012, .015, .0045), .002), .002)
        return f
    add(head, (-.05, 1.36, -.12), (.21, 1.68, .12), 640, lambda v: np.where((v[:, 1] < 1.442)[:, None], one('neck', len(v)), one('head', len(v))), lambda v: np.where((v[:, 1] < 1.442)[:, None], DK, np.where(((v[:, 1] < 1.487) & (v[:, 0] > .1))[:, None], ST, EN)), hh=.0045)
    for sg in (-1, 1): e = F3(.074, 1.552, .080 * sg); add(lambda P: np.minimum(cone(P, e, e + F3(0, 0, .018 * sg), .034, .032), cone(P, e, e + F3(0, 0, .034 * sg), .016, .012)), e - .06, e + .06, 150, 'head', lambda v: np.where((np.abs(v[:, 2]) > .108)[:, None], OR, ST), hh=.005)
    an = F3(.02, 1.64, .062); v, n, t, uv = tubem([an, an + F3(-.01, .10, .005), an + F3(-.028, .19, .01)], [.005, .0035, .003], 5); parts.append((v, n, t, one('head', len(v)), np.tile(ST, (len(v), 1)))); add(lambda P: ball(P, an + F3(-.028, .195, .01), .013), an + F3(-.08, .15, -.05), an + F3(.03, .24, .06), 60, 'head', DK, to=glow, hh=.005)
    v, n, t, W, c, _ = merge(parts); OUT.append(dict(name='robot_metal', v=v, n=n, t=t, W=W, col=c, kw={})); print('robot_metal', len(v), len(t))
    v, n, t, W, c, _ = merge(glow); OUT.append(dict(name='robot_glow', v=v, n=n, t=t, W=W, col=c * 0 + 1, kw={}))
    v, n, t, W, c, uv = merge([scarf(.112, .108, 1.395, .030, .032)]); emit('scarf_cloth', v, n, t, W, c, uv, k=.6); v, n, t, W, c, uv = merge(cl2); OUT.append(dict(name='robot_cloth2', v=v, n=n, t=t, W=W, col=c, uv=uv, kw={}))
# ================================================================ snowman
def snowman():
    b0, b1, hd = F3(-.045, .500, 0), F3(-.055, 1.075, 0), F3(.078, 1.545, 0)
    def fn(P):
        w = np.sin(P[..., 0] * 23 + 1) * np.sin(P[..., 1] * 19) * np.sin(P[..., 2] * 21 + 2) * .006; a = ellipsoid(P, b0, (.300, .345, .365)); a = smax(a, .085 - P[..., 1], .05); m = ellipsoid(P, b1, (.228, .262, .262)); h = ellipsoid(P, hd, (.134, .152, .122)); f = smin(smin(a, m, .035), h, .028)
        for s in 'LR':
            A, R, sh = rc.boot_axes(s); f = smax(f, -ellipsoid(P, A + F3(.06, -.05, 0), (.13, .085, .085)), .03)
        return f + w
    v, f = nets(fn, (-.42, .05, -.44), (.36, 1.78, .44), .011); lv, n, t, i = finish(v, f, 2200, lambda P: fbm(P * 22, 3) * .0055, 3); y = lv[:, 1]; W = np.zeros((len(lv), NB)); low = st(.62, .14, y); up = st(.74, .92, y); hi = st(1.33, 1.42, y); r = st(-.20, .20, lv[:, 2]); W[:, B['footL']] = low * (1 - r); W[:, B['footR']] = low * r; W[:, B['hips']] = (1 - low) * (1 - up); W[:, B['spine']] = up * (1 - hi) * .35; W[:, B['chest']] = up * (1 - hi) * .65; W[:, B['head']] = hi; emit('snowman_snow', lv, n, t, W, (.93, .96, 1.), k=.7)
    parts = []; CO, CA, WO, WD = hexc('#17181b'), hexc('#e8761f'), hexc('#5a4030'), hexc('#3d2b20')
    def lump(p, r, b, col, sq=(1, 1, 1)): v, f = nets(lambda P: ellipsoid(P, p, np.array(sq) * r) + np.sin(P[..., 0] * 160) * np.sin(P[..., 1] * 170) * np.sin(P[..., 2] * 150) * .003, p - r * 1.6, p + r * 1.6, r / 4); lv, n, t, i = finish(v, f, 44, None, 1, .3); parts.append((lv, n, t, one(b, len(lv)), np.tile(col, (len(lv), 1))))
    for dy, x in ((.115, .148), (.015, .178), (-.085, .163)): lump(b1 + F3(x + .055, dy, .004), .021, 'chest', CO)
    for a in np.linspace(-.62, .62, 6): q = hd + F3(0, -.066 - .020 * math.cos(a * 2.2), 0); n_ = F3(math.cos(a * .95), 0, math.sin(a * .95)); lump(F3(q[0] + n_[0] * .124, q[1] + .010, n_[2] * .110), .0095, 'head', CO)
    s = np.linspace(0, 1, 9); v, n, t, uv = tubem(np.stack([.203 + s * .165, 1.512 - .012 * s + .010 * np.sin(s * 5), .008 * np.sin(s * 4)], 1), .019 * (1 - s) ** .75 * (1 + .07 * np.sin(s * 40)) + .0015, 9); parts.append((v, n, t, one('head', len(v)), np.tile(CA, (len(v), 1)) * (.75 + .25 * np.sin(np.repeat(s, 10) * 42)[:, None] ** 2)))
    for s in 'LR':
        sg = -1 if s == 'L' else 1; a, e, h = J['uarm' + s] * F3(1, 1, .75), J['larm' + s], J['hand' + s]; ax = (h - e) / np.linalg.norm(h - e); m = 14; u = np.linspace(0, 1, m); pt = np.where((u < .5)[:, None], a + (e - a) * (u * 2)[:, None], e + (h - e) * (u * 2 - 1)[:, None]) + np.stack([np.sin(u * 19) * .006, np.cos(u * 23) * .006, u * 0], 1); v, n, t, uv = tubem(pt, np.linspace(.021, .014, m) * (1 + .12 * np.sin(u * 31)), 7); k = np.repeat(st(.42, .58, u), 8); W = np.zeros((len(v), NB)); W[:, B['larm' + s]] = k; W[:, B['uarm' + s]] = 1 - k; parts.append((v, n, t, W, np.tile(WO, (len(v), 1)) * (.8 + .3 * rng.random(len(v)))[:, None])); sd = np.cross(ax, F3(0, 1, 0)); sd /= np.linalg.norm(sd); up_ = np.cross(sd, ax)
        for d0, L in ((sd * .7 + up_ * .2, .10), (-sd * .6 + up_ * .3, .095), (up_ * .1, .12), (-up_ * .8 + sd * .1, .075)): dr = ax + d0; dr /= np.linalg.norm(dr); v, n, t, uv = tubem([h, h + dr * L * .55, h + dr * L + up_ * .012], [.0105, .0075, .004], 5); parts.append((v, n, t, one('hand' + s, len(v)), np.tile(WD, (len(v), 1))))
        tw = e + (h - e) * .35; v, n, t, uv = tubem([tw, tw + sd * .05 * sg + ax * .04, tw + sd * .075 * sg + ax * .10], [.009, .0065, .003], 5); parts.append((v, n, t, one('larm' + s, len(v)), np.tile(WD, (len(v), 1))))
    v, n, t, W, c, _ = merge(parts); emit('snowman_bits', v, n, t, W, c, None, k=.4)
    # a cloth patch waistcoat hem keeps the trousers item visible: braces and a belt round the middle
    a = np.linspace(-math.pi, math.pi, 49); vs, uv, ns = [], [], []
    for dy, o in ((-.040, .0), (-.036, .012), (.0, .016), (.036, .012), (.040, .0)): y = .800 + dy; R0 = np.array([max(.05, min(.4, next((r for r in np.arange(.12, .42, .003) if fn(np.array([[b0[0] + r * math.cos(x), y, r * math.sin(x)]], F))[0] > 0), .3))) for x in a]); vs.append(np.stack([b0[0] + (R0 + o) * np.cos(a), np.full(49, y), (R0 + o) * np.sin(a)], 1)); uv.append(np.stack([a / math.pi * 1.5, np.full(49, dy / .6)], 1)); ns.append(np.stack([np.cos(a), np.full(49, dy * 12), np.sin(a)], 1))
    v = np.vstack(vs); n = np.vstack(ns); n /= np.linalg.norm(n, axis=1)[:, None]; t = np.array([q for i in range(4) for k in range(48) for q in ([i * 49 + k, (i + 1) * 49 + k, (i + 1) * 49 + k + 1], [i * 49 + k, (i + 1) * 49 + k + 1, i * 49 + k + 1])]); y = v[:, 1]; W = np.zeros((len(v), NB)); up = st(.74, .92, y); low = st(.62, .14, y); W[:, B['hips']] = 1 - up; W[:, B['spine']] = up * .35; W[:, B['chest']] = up * .65; emit('snowman_cloth2', v, n, t, W, np.ones((len(v), 3)), np.vstack(uv), k=.4)
yeti(); robot(); snowman(); np.save(WORK + '/alt.npy', np.array(OUT, dtype=object), allow_pickle=True)
objs, cols = [], []
if 'PV' in os.environ:
    for w in ('yeti', 'robot', 'snowman'):
        o = [obj(a['name'], a['v'], a['t']) for a in OUT if a['name'].startswith(w)]; preview(o, f'{WORK}/alt_{w}.jpg', BODYVIEWS[:2], (420, 620), 10, colors=[(.75, .8, .85), (.4, .5, .6), (.7, .3, .2), (.2, .3, .5)][:len(o)])
    os.system(f'cd {WORK}; convert alt_yeti.jpg alt_robot.jpg alt_snowman.jpg +append alt.jpg')
