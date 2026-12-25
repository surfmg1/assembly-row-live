"""Stage 3: subdivide the simulated cloth, sculpt compression folds, seams, zip placket, pockets, cuffs and hems (high poly for baking)."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rider_lib import *
import rider_cloth as rc
J = rc.J
def subdiv(v, f, n):
    o = obj('t', v, f); mod(o, 'SUBSURF', levels=n, render_levels=n); apply(o); r = verts(o), np.array(faces(o)); bpy.data.objects.remove(o); return r
def around(P, a, b, ref):
    """cylindrical coordinates about segment a-b: t (0..1), angle from ref direction, radius"""
    ab = b - a; L = np.linalg.norm(ab); ax = ab / L; r = ref - ax * (ref @ ax); r /= np.linalg.norm(r); s = np.cross(ax, r); q = P - a; return (q @ ax) / L, np.arctan2(q @ s, q @ r), np.linalg.norm(q - np.outer(q @ ax, ax), axis=1)
st = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
bump = lambda x, c, w: np.exp(-((x - c) / w) ** 2)
def folds(x): return np.abs(np.sin(np.pi * x)) ** .8 - .62
def groove(d, w=.0022): return -np.exp(-(d / w) ** 2)
def stitch(d, off=.006): return groove(d) * 1.0 + groove(np.abs(d) - off, .0011) * .45          # seam with a double stitch line
def rrect(u, v, cu, cv, hu, hv, r=.012):
    qx = np.abs(u - cu) - hu + r; qy = np.abs(v - cv) - hv + r; return np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - r
plateau = lambda d, e=.0035: 1 - st(-e, e * .3, d)

def limb(P, a, e, w, inner):
    """s: 0..1 along a-e, 1..2 along e-w; ang from the inside of the joint"""
    t1, p1, r1 = around(P, a, e, inner); t2, p2, r2 = around(P, e, w, inner); k = st(.9, 1.1, np.where(t2 > 0, 1 + t2, t1)); s = np.where(t2 > 0, 1 + t2, np.minimum(t1, 1)); ang = np.where(k > .5, p2, p1); return s, ang
def jacket_uv(P):
    """fabric coordinates (1 unit = 0.6 m tile) and part id (0 torso, 1 left sleeve, 2 right)"""
    ang = np.arctan2(P[:, 2] / 1.35, P[:, 0] - np.interp(P[:, 1], rc.JP[:, 0], rc.JP[:, 1])); r = np.hypot(P[:, 2] / 1.35, P[:, 0] - np.interp(P[:, 1], rc.JP[:, 0], rc.JP[:, 1]))
    uv = np.stack([ang / math.pi, P[:, 1] / .6 + np.maximum(0, .17 - r) * .9 / .6 * (P[:, 1] > 1.2)], 1); all_ = [uv]; part = np.zeros(len(P), int)
    for i, s in enumerate('LR'):
        a, e, w = rc.sleeve(s); sg = -1 if s == 'L' else 1; ax = (e - a) / np.linalg.norm(e - a); t = (P - a) @ ax; m = (t > .035) & (P[:, 2] * sg > .12); part[m] = i + 1
        inner = (a + w) / 2 - e; sa, an = limb(P, a, e, w, inner); L1, L2 = np.linalg.norm(e - a), np.linalg.norm(w - e); y = np.where(sa < 1, sa * L1, L1 + (sa - 1) * L2); all_.append(np.stack([an / (2 * math.pi), -y / .6], 1))
    return np.stack(all_, 1), part
def jacket_detail(P, Q):
    """P: undeformed coordinates, Q: simulated; returns displacement along the normal and a cavity mask"""
    n = len(P); h = np.zeros(n); warp = fbm(P * 7, 3); w2 = fbm(P * 16 + 5, 3); tor = np.ones(n); z = P[:, 2]; y = P[:, 1]; front = P[:, 0] > np.interp(y, rc.JP[:, 0], rc.JP[:, 1]); det = np.zeros(n)
    for i, s in enumerate('LR'):
        a, e, w = rc.sleeve(s); sg = -1 if s == 'L' else 1; ax = (e - a) / np.linalg.norm(e - a); t = (P - a) @ ax; m = st(0, .09, t) * (z * sg > .12); tor -= m
        sa, an = limb(P, a, e, w, (a + w) / 2 - e); c = np.cos(an); inn = .5 + .5 * c
        x = sa * 3.4 + .22 * np.sin(an * 1 + 1.3 * sg) + warp * .42 + .10 * np.abs(an); amp = .0035 + .0085 * bump(sa, 1.0, .30) * (.25 + .75 * inn) + .0075 * bump(sa, 1.72, .22); gate = st(-.35, .35, w2 + .25); h += m * folds(x) * amp * (.45 + .55 * gate)
        x2 = sa * 7 + warp * .9 + an * .35; h += m * folds(x2) * .0022 * bump(sa, 1.7, .3)
        cuff = np.linalg.norm(w - e); d = (2 - sa) * cuff; det += m * (stitch(d - .058) * .0022 + .0022 * plateau(d - .056, .003)); det += m * .003 * plateau(np.maximum(np.abs(d - .032) - .015, np.abs(np.abs(an) - 1.5) * .07 - .045 * (an * sg > 0)))
        arm = t - .03; det += stitch(arm) * .0024 * (z * sg > .1) * (y > 1.12)
        det += m * groove(np.where(np.abs(an) < 1.0, an, 9) * .08) * .0018
    # torso: soft diagonal drags from the shoulders, bunching above the hem
    th = np.arctan2(z, P[:, 0] + .05); x = (y - .8) * 8.5 + .35 * np.sin(th * 3 + 1) + warp * .75; h += tor * folds(x) * (.0065 * bump(y, .90, .085) + .0026 * bump(y, 1.05, .12)); 
    xs = (y * 6.5 - np.abs(z) * 9 + warp * .7); h += tor * folds(xs) * .0045 * bump(np.abs(z), .19, .05) * bump(y, 1.17, .09)
    h *= 1 - .75 * bump(z, 0, .03) * front; h *= 1 - st(1.36, 1.42, y)
    hem = (P - V(-.05, .795, 0)) @ (V(-.10, 1, 0) / np.linalg.norm(V(-.10, 1, 0))); h *= st(.02, .06, hem) * .9 + .1
    det += tor * (stitch(hem - .034) * .0022 + .0025 * plateau(hem - .032, .003))
    f = front * tor
    det += f * (.0042 * plateau(np.abs(z) - .021, .003) - .0035 * np.exp(-(z / .0035) ** 2)); det += f * groove(np.abs(np.abs(z) - .016), .0011) * .0009
    for sg, (cz, cy, hz, hy) in ((-1, (-.100, 1.205, .050, .020)),):
        r = rrect(z, y, cz, cy, hz, hy, .008); det += f * (.0048 * plateau(r) + groove(np.abs(r + .006), .0011) * .0010); r = rrect(z, y, cz, cy - .05, hz * .93, .055, .012); det += f * .0022 * plateau(r) * (1 - plateau(rrect(z, y, cz, cy, hz, hy, .008)))
    for sg in (-1, 1):
        zz = z * sg + (y - .95) * .25; r = rrect(zz, y, .135, .995, .062, .024, .009); r2 = rrect(zz, y, .135, .925, .058, .075, .016); h *= 1 - f * .6 * plateau(r2, .02); det += f * (.0055 * plateau(r) + groove(np.abs(r + .006), .0011) * .0010); det += f * .0032 * plateau(r2) * (1 - plateau(r))
    bk = (~front) * tor; det += bk * stitch(y - 1.245 - .18 * z * z * 4) * .0024 * (np.abs(z) < .26)
    det += tor * stitch(np.where(np.abs(np.abs(th) - 1.75) < .4, (np.abs(th) - 1.75) * .22, 9)) * .0022 * (y < 1.2)
    col = y - 1.415 - .12 * (P[:, 0] - .02) * 0; det += stitch(col) * .0022 + tor * .001 * plateau(-col); 
    # collar: two soft quilted baffles
    q = (y - 1.42) / .042; det += tor * st(1.42, 1.43, y) * (np.abs(np.sin(np.pi * q)) ** .5 - .5) * .003
    return h, det
def pants_uv(P):
    ang = np.arctan2(P[:, 2] / 1.3, P[:, 0] + .1); uv = np.stack([ang / math.pi, P[:, 1] / .6], 1); all_ = [uv]; part = np.zeros(len(P), int)
    for i, s in enumerate('LR'):
        h, k, a = rc.LEG[s]; sg = -1 if s == 'L' else 1; sa, an = limb(P, h, k, a, (h + a) / 2 - k); L1, L2 = np.linalg.norm(k - h), np.linalg.norm(a - k); m = (P[:, 2] * sg > 0) & (P[:, 1] < .80 - .0 * np.abs(P[:, 2])); part[m] = i + 1
        y = np.where(sa < 1, sa * L1, L1 + (sa - 1) * L2); all_.append(np.stack([an / (2 * math.pi), -y / .6], 1))
    return np.stack(all_, 1), part
def pants_detail(P, Q):
    n = len(P); h = np.zeros(n); det = np.zeros(n); warp = fbm(P * 6 + 3, 3); w2 = fbm(P * 14 + 9, 3); y = P[:, 1]; z = P[:, 2]
    for i, s in enumerate('LR'):
        H, k, a = rc.LEG[s]; sg = -1 if s == 'L' else 1; m = st(-.01, .05, z * sg) * st(.86, .74, y); sa, an = limb(P, H, k, a, (H + a) / 2 - k); inn = .5 + .5 * np.cos(an); gate = st(-.35, .35, w2 + .2)
        x = sa * 4.3 + .28 * np.sin(an + sg) + warp * .5 + .12 * np.abs(an); amp = .003 + .010 * bump(sa, 1.02, .24) * (.12 + .88 * inn) + .0105 * bump(sa, 1.78, .20) + .006 * bump(sa, .12, .16) * (.3 + .7 * inn)
        h += m * folds(x) * amp * (.4 + .6 * gate); h += m * folds(sa * 9 + warp * 1.0 + an * .4) * .0028 * bump(sa, 1.78, .22)
        L2 = np.linalg.norm(a - k); d = (2 - sa) * L2; det += m * (stitch(d - .04) * .0022 + .002 * plateau(d - .038, .003))
        # outer thigh cargo pocket, side seam, knee panel
        out = (an * sg) ; side = np.where(np.abs(np.abs(an) - 1.57) < .9, 1, 0); outer = (P - (H + (k - H) * sa[:, None].clip(0, 1)))[:, 2] * sg > .02; u = (np.abs(an) - 1.65) * .10; vv = sa * .42
        r = rrect(u, vv, 0, .235, .06, .024, .009); r2 = rrect(u, vv, 0, .305, .056, .075, .015); fm = outer * (sa < 1.1); h *= 1 - fm * .7 * plateau(r2, .02); det += m * fm * (.006 * plateau(r) + groove(np.abs(r + .006), .0011) * .001 + .0036 * plateau(r2) * (1 - plateau(r)))
        det += m * stitch(np.where(np.abs(an) > .5, (np.abs(an) - 1.0) * .1, 9)) * .002
        det += m * (np.abs(an) > 1.6) * (stitch((sa - .78) * .42) + stitch((sa - 1.32) * .42)) * .002
    fly = (P[:, 0] > 0) & (y > .8); det += fly * stitch(z - .004) * .002; h *= st(.10, .20, y) * .5 + .5
    return h, det
def sculpt(name, sub=2):
    d = load(name + '_sim'); f = d['f']; e = None; o = obj('t', d['v'], f); e = edges(o); sm = laplace(d['v'], e, 2, .5); bpy.data.objects.remove(o)
    P, F_ = subdiv(d['v0'], f, sub); Q, _ = subdiv(sm, f, sub); o = obj(name, Q, F_); e = edges(o); N = laplace(normals(o), e, 6, .5); N /= np.linalg.norm(N, axis=1)[:, None]
    H, D = {'jacket': jacket_detail, 'pants': pants_detail}[name](P, Q) if name != 'pants' or rc.pants(np.zeros((1, 3))) is not None else 0
    cnt = {}
    for q in F_:
        for a, b in zip(q, np.roll(q, -1)): k = (min(a, b), max(a, b)); cnt[k] = cnt.get(k, 0) + 1
    rim = np.unique(np.array([k for k, c in cnt.items() if c == 1])); kd = KDTree(len(rim))
    for i, r in enumerate(rim): kd.insert(Vector(P[r]), i)
    kd.balance(); near = np.array([kd.find(Vector(p))[2] for p in P]); H = H * st(.004, .030, near); D = D * st(-.004, .008, near)
    base = laplace(Q + N * (H * 1.0)[:, None], e, 2, .5); setverts(o, base + N * D[:, None]); print(name, len(P)); save(name + '_hi', v=verts(o), base=base, v0=P, f=F_, det=D); return o
if __name__ == '__main__':
    reset(); a = sculpt('jacket'); b = sculpt('pants'); d = rc.d; body = obj('b', d['v'], d['faces'])
    preview([a, b, body], f'{WORK}/hi.jpg', BODYVIEWS, (640, 900), colors=[(.5, .23, .18), (.25, .3, .36), (.6, .45, .38)])
