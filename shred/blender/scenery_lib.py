"""Scenery kit on top of props_lib: more surface classes (see CLS in src/scenery-mat.ts) and a warm-light bake.
Alpha byte = class * 8 + light (0..7), light = sqrt of warm light received from the model's lamps and glowing faces."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import props_lib as PL
from props_lib import *
MATTE, PLASTIC, ENAMEL, STEEL, CHROME, PAINT, GLASS, GLOW, LAMP, WOODX, WOODY, WOODZ, STONE, BRICK, ROCK, SNOW, SHINGLE, TIN, PLASTER, CLOTH, NEON, FLICK, TILE, CONCRETE, CRYSTAL, TURF, SCREEN, FUR, EMBER, STEP, FOIL, FLAG = range(32)
PL.SNOW = SNOW
EMIT = (GLOW, LAMP, NEON, FLICK, SCREEN, EMBER)
sin, cos, pi, rad = math.sin, math.cos, math.pi, math.radians
SN = '#f4f7fb'
ASSETS = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets')

def snowcap(*a, **k):
    p = PL.snowcap(*a, **k); p.cls = SNOW; return p
def bx(x0, x1, y0, y1, z0, z1, col, cls=MATTE, bevel=0.):
    """Box from bounds."""
    return box(x1 - x0, y1 - y0, z1 - z0, col, cls, ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), bevel)
def bar(a, b, w, t, col, cls=STEEL, up=(0, 1, 0)):
    """Beam from a to b: width w sideways, thickness t along `up`."""
    a, b, u = np.array(a, float), np.array(b, float), np.array(up, float); d = b - a; d /= np.linalg.norm(d); s = np.cross(u, d)
    if np.linalg.norm(s) < 1e-3: s = np.cross((0, 0, 1.), d)
    s /= np.linalg.norm(s); u = np.cross(d, s); v = []
    for p in (a, b): v += [p - s*w/2 - u*t/2, p + s*w/2 - u*t/2, p + s*w/2 + u*t/2, p - s*w/2 + u*t/2]
    return Part(v, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (3, 2, 1, 0), (4, 5, 6, 7)], col, cls, 20)
def poly(pts, col, cls=MATTE, two=False):
    p = Part(pts, [tuple(range(len(pts)))], col, cls, 20)
    if two: p.f.append(tuple(range(len(pts)))[::-1])
    return p
def rect(c, u, v, col, cls=MATTE, nu=1, nv=1):
    """Flat grid patch centred at c, half axes u and v; faces along u x v."""
    c, u, v = (np.array(q, float) for q in (c, u, v)); P, F = [], []
    for i in range(nv + 1):
        for j in range(nu + 1): P.append(c + u * (2 * j / nu - 1) + v * (2 * i / nv - 1))
    for i in range(nv):
        for j in range(nu): a = i * (nu + 1) + j; F.append((a, a + 1, a + nu + 2, a + nu + 1))
    return Part(P, F, col, cls, 20)
def slab(P4, t, col, cls, nu=1, nv=1, edge=None, ecls=None):
    """Thick panel under a quad a,b,c,d (counter-clockwise seen from its face); the face is a grid."""
    a, b, c, d = (np.array(q, float) for q in P4); n = np.cross(b - a, d - a); n /= np.linalg.norm(n); P, F = [], []
    for i in range(nv + 1):
        for j in range(nu + 1): u, v = j / nu, i / nv; P.append((a * (1-u) + b * u) * (1-v) + (d * (1-u) + c * u) * v)
    for i in range(nv):
        for j in range(nu): k = i * (nu + 1) + j; F.append((k, k + 1, k + nu + 2, k + nu + 1))
    out = [Part(P, F, col, cls, 20)]; q = [a, b, c, d]; w = [p - n * t for p in q]
    out.append(Part(q + w, [(0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0), (7, 6, 5, 4)], edge or col, ecls if ecls is not None else cls, 20)); return out
def cut(part, size):
    """Split long edges so baked light has somewhere to live."""
    bm = bmesh.new(); vs = [bm.verts.new(p) for p in part.v]
    for q in part.f:
        try: bm.faces.new([vs[i] for i in q])
        except ValueError: pass
    for ax in range(3):
        lo, hi = part.v[:, ax].min(), part.v[:, ax].max(); n = int((hi - lo) / size)
        for i in range(1, n + 1):
            co = [0, 0, 0]; no = [0, 0, 0]; co[ax] = lo + (hi - lo) * i / (n + 1); no[ax] = 1
            bmesh.ops.bisect_plane(bm, geom=list(bm.verts) + list(bm.edges) + list(bm.faces), plane_co=co, plane_no=no, dist=1e-4)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces) if False else None
    p = from_bm(bm, '#000000', part.cls, part.angle); p.col = part.col; return p
def shade(part, f):
    """Per-vertex colour: f(p) -> multiplier or colour."""
    base = part.col if part.vcol is None else None; out = []
    for i, p in enumerate(part.v):
        r = f(p); out.append((part.vcol[i] if base is None else base) * r if np.isscalar(r) else lin(r))
    part.vcol = np.array(out); return part
def vary(parts, amt=.18, seed=1):
    """Each part gets its own tone, so boards and stones read as separate pieces."""
    r = random.Random(seed)
    for p in parts: p.col = np.clip(p.col * (1 + r.uniform(-amt, amt)) * np.array([1 + r.uniform(-.04, .04), 1, 1 + r.uniform(-.05, .05)]), 0, 1)
    return parts
def rock(rx, ry, rz, col, at=(0, 0, 0), seed=1, sub=2, cls=ROCK, rough=.28, flat=0., angle=32, freq=1.):
    """Broken boulder: an icosphere cut by random planes, then roughened."""
    from mathutils import noise
    r = random.Random(seed); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1)
    cuts = [(Vector((r.gauss(0, 1), r.gauss(0, 1), r.gauss(0, 1))).normalized(), r.uniform(.62, .92)) for _ in range(9)]; o = Vector((r.uniform(0, 99), r.uniform(0, 99), 0))
    for v in bm.verts:
        d = v.co.normalized(); k = 1.
        for n, h in cuts:
            q = d.dot(n)
            if q > 1e-3: k = min(k, h / q)
        k *= 1 + rough * noise.noise(d * 1.6 * freq + o) + rough * .4 * noise.noise(d * 4.2 * freq + o); y = d.y * k * ry
        if flat and y < -flat * ry: y = -flat * ry
        v.co = (d.x * k * rx, y, d.z * k * rz)
    return from_bm(bm, col, cls, angle).move(*at)
def icicles(x0, x1, y, z, n, seed=1, l=(.12, .5), axis='x'):
    r = random.Random(seed); out = []
    for i in range(n):
        t = x0 + (x1 - x0) * (i + r.uniform(.1, .9)) / n; h = r.uniform(*l) * r.uniform(.5, 1); a = (t, y, z) if axis == 'x' else (z, y, t)
        out.append(tube([a, (a[0], a[1] - h, a[2])], [.012 + h * .05, .002], 4, '#cfe4f2', GLASS, False))
    return out

class Glb2(PL.Glb):
    def model(s, m, rays=40, dist=1.4, floor=.30, ground=True, light=6., half=True, ao=True, lamps=None, gain=1., gy=0.):
        P, N, C, A, W = PL.corner_data(m); A = A.astype(int); L = np.zeros(len(P))
        if ao: occ, L = bake2(P, N, C, A, rays, dist, floor, ground, light, lamps or [], gain, gy)
        else: occ = np.ones(len(P))
        for i, p in enumerate(m.p): pass
        occ = np.where(np.isin(A, EMIT), 1, np.where(A == SNOW, .72 + .28 * occ, occ)); H = 0; sub = np.round(np.clip(np.sqrt(L), 0, 1) * 7).astype(int); hang = [getattr(p, 'hang', None) for p in m.p]
        if any(h is not None for h in hang):  # FLAG parts carry their own wave weight
            k = 0
            for p in m.p:
                q = Model('t'); q.p = [p]
                if not len(p.f): continue
                n = len(PL.corner_data(q)[0])
                if getattr(p, 'hang', None) is not None:
                    for i in range(k, k + n): sub[i] = round(7 * min(1, max(0, p.hang(P[i]))))
                k += n
        skin = any(w is not None for w in W)
        if half and not skin:
            T3 = P.reshape(-1, 3, 3); T = T3.mean(1); have = {}; key = lambda c, i: (round(c[0], 2), round(c[1], 2), round(c[2], 2), int(A[i*3]))
            twin = lambda i, j: abs(C[i*3] - C[j*3]).max() < 2e-3 and all(min(np.abs(a * (-1, 1, 1) - b).max() for b in T3[j]) < 2e-3 for a in T3[i])
            for i, c in enumerate(T): have.setdefault(key(c, i), []).append(i)
            sym, rest, done = [], [], set()
            for i, c in enumerate(T):
                if i in done: continue
                tw = None
                if abs(c[0]) > 2e-3:
                    for e in (0, .004, -.004):
                        tw = next((j for j in have.get(key((-c[0] + e, c[1], c[2]), i), []) if j not in done and j != i and twin(i, j)), None)
                        if tw is not None: break
                if tw is None: rest.append(i)
                else: done.add(tw); sym.append(i if c[0] > 0 else tw)
                done.add(i)
            if len(sym) > 40: o = np.concatenate([np.arange(i*3, i*3+3) for i in sym + rest]); P, N, C, A, occ, sub = P[o], N[o], C[o], A[o], occ[o], sub[o]; W = [None] * len(P); H = len(sym)
        C = np.sqrt(np.clip(C * occ[:, None], 0, 1)); q, c, k = s.quant(P); q[:, 3] = PL.octa(N); c8 = np.zeros((len(P), 4), 'u1'); c8[:, :3] = np.round(C * 63) * 255 / 63 if False else np.round(C * 255); c8[:, 3] = A * 8 + sub
        cols = [q.view('u1').reshape(len(P), -1), c8]
        if skin:
            J = np.zeros((len(P), 4), 'u1'); X = np.zeros((len(P), 4), 'u1')
            for i, w in enumerate(W):
                w = sorted((w or {0: 1.}).items(), key=lambda e: -e[1])[:4]; t = sum(e[1] for e in w); z = [round(255 * e[1] / t) for e in w]; z[0] += 255 - sum(z)
                for j, e in enumerate(w): J[i, j] = e[0]; X[i, j] = z[j]
            cols += [J, X]
        rows = np.ascontiguousarray(np.hstack(cols)); u, first, inv = np.unique(rows.view([('', 'u1', rows.shape[1])]).ravel(), return_index=True, return_inverse=True)
        order = np.argsort(first); rank = np.empty_like(order); rank[order] = np.arange(len(order)); idx = rank[inv.ravel()]; first = first[order]; T = idx.reshape(-1, 3); ok = (T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2]); m.extra['mirror'] = int(ok[:H].sum()); T = T[ok]; cnt = len(first)
        at = dict(_P=s.attr(q[first], 5122, 'VEC4', cnt, 8), _C=s.attr(c8[first], 5121, 'VEC4', cnt, 4))
        if skin: at['_J'] = s.attr(J[first], 5121, 'VEC4', cnt, 4); at['_W'] = s.attr(X[first], 5121, 'VEC4', cnt, 4)
        ix = T.astype('<u4' if cnt > 65535 else '<u2').ravel(); s.acc.append(dict(bufferView=s.view(ix.tobytes(), target=34963), componentType=5125 if cnt > 65535 else 5123, count=len(ix), type='SCALAR'))
        s.node(m, dict(attributes=at, indices=len(s.acc) - 1, material=0), c, k); s.report.append((m.name, len(T) + m.extra['mirror'], cnt, [round(float(x), 2) for x in P.min(0)], [round(float(x), 2) for x in P.max(0)]))

def bake2(P, N, C, A, rays, dist, floor, ground, light, lamps, gain, gy=0.):
    """Ambient occlusion plus warm light: rays that end on a glowing face, and shadowed point lamps [x, y, z, power]."""
    v = [tuple(p) for p in P]; t = [(i, i + 1, i + 2) for i in range(0, len(P), 3)]; E = np.isin(A[::3], (GLOW, LAMP, EMBER)); em = [(3. if A[i*3] == LAMP else 1.) if E[i] else 0. for i in range(len(t))]; nT = len(t)
    if ground: k = len(v); g = 60; v += [(-g, gy, -g), (-g, gy, g), (g, gy, g), (g, gy, -g)]; t += [(k, k + 1, k + 2), (k, k + 2, k + 3)]
    b = BVHTree.FromPolygons(v, t); D = []; far = light if E.any() else dist
    for i in range(rays): u, a = (i + .5) / rays, i * 2.39996; r = math.sqrt(u); D.append((r * cos(a), r * sin(a), math.sqrt(1 - u)))
    out = {}; res = np.ones(len(P)); lit = np.zeros(len(P)); L = [(Vector(q[:3]), q[3]) for q in lamps]
    for i in range(len(P)):
        k = (round(P[i][0], 3), round(P[i][1], 3), round(P[i][2], 3), round(N[i][0], 1), round(N[i][1], 1), round(N[i][2], 1))
        if k in out: res[i], lit[i] = out[k]; continue
        c = P[(i // 3) * 3:(i // 3) * 3 + 3].mean(0); n = Vector(N[i]); o = Vector(P[i] * .96 + c * .04) + n * .008; u = n.orthogonal().normalized(); w = n.cross(u); occ = 0.; e = 0.
        for x, y, z in D:
            h = b.ray_cast(o, u * x + w * y + n * z, far)
            if h[0] is not None:
                if h[3] < dist: occ += 1 - (h[3] / dist) ** .8
                if h[2] < nT and em[h[2]]: e += em[h[2]]
        e = e / rays * 1.6
        for q, pw in L:
            d = q - o; l = d.length; d /= l; f = d.dot(n)
            if f > 0 or l < .2:
                h = b.ray_cast(o, d, max(.01, l - .12))
                if h[0] is None: e += pw * max(.15, f) / (.35 + l * l)
        a = 1 - occ / rays; out[k] = res[i], lit[i] = floor + (1 - floor) * min(1, a * 1.12), min(1, e * gain)
    return res, lit

# ---------- building kit (everything faces -z; turn it afterwards) ----------
def turn(parts, deg, at=(0, 0, 0)):
    out = []
    for p in flat(parts): out.append(p.rot('Y', deg).move(*at))
    return out
def flat(ps):
    out = []
    for p in (ps if isinstance(ps, (list, tuple)) else [ps]): out += flat(p) if isinstance(p, (list, tuple)) else ([p] if p is not None else [])
    return out
def pillow(a, b, c, d, h, nu=8, nv=6, seed=1, rough=.22, power=6, lip=.10, col=SN):
    """Snow lying on the quad a b c d (counter-clockwise from above): fat, rounded, a little over the edge. a-b is the lower edge."""
    a, b, c, d = (np.array(q, float) for q in (a, b, c, d)); r = random.Random(seed); o = [(r.uniform(0, 6), r.uniform(0, 6), r.uniform(.5, 1.2)) for _ in range(3)]; P, F = [], []; e1 = b - a; L1 = np.linalg.norm(e1); e1 = e1 / L1; e2 = d - a; L2 = np.linalg.norm(e2); e2 = e2 / L2
    S = lambda n: [math.sin((i / n * 2 - 1) * pi / 2) for i in range(n + 1)]
    for v in S(nv):
        for u in S(nu):
            m = max(abs(u), abs(v)); e = max(0, 1 - m ** power) ** .5; s, t = u * .5 + .5, v * .5 + .5; p = (a * (1-s) + b * s) * (1-t) + (d * (1-s) + c * s) * t
            p = p + e1 * u * lip * (1 if abs(u) > .9 else .6) + e2 * v * lip * (1.5 if v < 0 else .3); n = sum(sin(p[0] * 1.3 * q[2] + q[0]) * cos((p[2] + p[1]) * 1.1 * q[2] + q[1]) for q in o) / 3
            P.append(p + V(0, h * e * (1 + rough * n) - (.05 if e < .02 else 0), 0))
    for i in range(nv):
        for j in range(nu): k = i * (nu + 1) + j; F.append((k, k + 1, k + nu + 2, k + nu + 1))
    p = Part(P, F, col, SNOW, 180); n = np.cross(P[1] - P[0], P[nu + 1] - P[0])
    if n[1] < 0: p.f = [q[::-1] for q in p.f]
    return p
def gable(x0, x1, z0, z1, eave, ridge, t, col, cls, nu=8, nv=4, over=.0, edge='#3b2a1e', snow=.35, seed=1, along='z', scol=SN, gap=0.):
    """Two roof planes with the ridge along z (or x). x0..x1, z0..z1 are the outer roof edges; eave and ridge are the heights of the top surface."""
    xm = (x0 + x1) / 2; out = []
    L = [(x0, eave, z0), (x0, eave, z1), (xm, ridge, z1), (xm, ridge, z0)]; R = [(x1, eave, z1), (x1, eave, z0), (xm, ridge, z0), (xm, ridge, z1)]
    for i, q in enumerate((L, R)):
        out += slab(q, t, col, cls, nu, nv, edge, WOODZ)
        if snow: out.append(pillow(*q, snow, nu + 3, nv + 4, seed + i * 3, col=scol))
    if along == 'x': out = [p.rot('Y', 90) for p in out]
    return out
def window(w, h, at=(0, 0, 0), frame='#e9e2d2', glow='#ffc27a', nx=2, ny=2, fw=.09, depth=.07, sill=True, cls=ENAMEL, snow=True):
    """Glowing window facing -z with its centre at `at`."""
    x, y, z = at; o = [rect((x, y, z - .015), (-w/2, 0, 0), (0, h/2, 0), glow, GLOW)]
    o += [bx(x - w/2 - fw, x + w/2 + fw, y + h/2, y + h/2 + fw, z - depth, z, frame, cls), bx(x - w/2 - fw, x + w/2 + fw, y - h/2 - fw, y - h/2, z - depth - (.05 if sill else 0), z, frame, cls), bx(x - w/2 - fw, x - w/2, y - h/2, y + h/2, z - depth, z, frame, cls), bx(x + w/2, x + w/2 + fw, y - h/2, y + h/2, z - depth, z, frame, cls)]
    for i in range(1, nx): o.append(bx(x - w/2 + w*i/nx - .02, x - w/2 + w*i/nx + .02, y - h/2, y + h/2, z - .045, z - .01, frame, cls))
    for i in range(1, ny): o.append(bx(x - w/2, x + w/2, y - h/2 + h*i/ny - .02, y - h/2 + h*i/ny + .02, z - .045, z - .01, frame, cls))
    if snow and sill: o.append(snowcap(lambda a, b: y - h/2 - .01, x - w/2 - fw, x + w/2 + fw, z - depth - .07, z, .07, 5, 3, 4, .02, int(abs(x * 7 + y * 3)) + 1))
    return o
def door(w, h, at, col='#5a2f1c', frame='#2e2119', glass=True):
    x, y, z = at; o = [bx(x - w/2, x + w/2, y, y + h, z - .05, z, col, WOODY), bx(x - w/2 - .1, x - w/2, y, y + h + .1, z - .09, z, frame, WOODY), bx(x + w/2, x + w/2 + .1, y, y + h + .1, z - .09, z, frame, WOODY), bx(x - w/2, x + w/2, y + h, y + h + .1, z - .09, z, frame, WOODX), ball(.035, '#c8a24a', CHROME, (x + w * .36, y + h * .48, z - .09), 6, 4)]
    if glass: o += [rect((x, y + h * .70, z - .062), (-w * .30, 0, 0), (0, h * .19, 0), '#ffbe72', GLOW), bx(x - .015, x + .015, y + h * .51, y + h * .89, z - .075, z - .05, col, WOODY), bx(x - w * .3, x + w * .3, y + h * .69, y + h * .71, z - .075, z - .05, col, WOODX)]
    return o
def boards(x0, x1, y0, y1, z, col, vertical=True, w=.2, t=.03, seed=1, cls=None, top=None, amt=.14):
    """Board cladding facing -z. top(x) gives the upper edge for gables."""
    r = random.Random(seed); out = []; n = max(1, round(((x1 - x0) if vertical else (y1 - y0)) / w))
    for i in range(n):
        if vertical:
            a, b = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n; g = .012; d = r.uniform(0, .012); ya, yb = (top(a), top(b)) if top else (y1, y1)
            if min(ya, yb) <= y0 + .02: continue
            q = [(a + g, y0, z - t - d), (b - g, y0, z - t - d), (b - g, yb, z - t - d), (a + g, ya, z - t - d)]; k = [(p[0], p[1], z) for p in q]
            out.append(Part(q + k, [(3, 2, 1, 0), (0, 1, 5, 4), (2, 3, 7, 6), (1, 2, 6, 5), (3, 0, 4, 7)], col, WOODY if cls is None else cls, 20))
        else:
            a, b = y0 + (y1 - y0) * i / n, y0 + (y1 - y0) * (i + 1) / n; q = [(x0, a, z - t - .02), (x1, a, z - t - .02), (x1, b, z - t + .012), (x0, b, z - t + .012)]; k = [(p[0], p[1], z) for p in q]
            out.append(Part(q + k, [(3, 2, 1, 0), (0, 1, 5, 4), (2, 3, 7, 6), (1, 2, 6, 5), (3, 0, 4, 7)], col, WOODX if cls is None else cls, 20))
    vary(out, amt, seed); xm = (x0 + x1) / 2; P = [(x0, y0), (x1, y0)] + ([(x1, max(y0 + .01, min(y1, top(x1)))), (xm, min(y1, top(xm))), (x0, max(y0 + .01, min(y1, top(x0))))] if top else [(x1, y1), (x0, y1)]); q = poly([(x, y, z - .004) for x, y in P][::-1], '#000000', MATTE); q.col = lin(col) * .3; out.append(q); return out
def log(a, b, r, col, sides=8, end='#c9a46c', cls=None):
    d = np.abs(np.array(b, float) - np.array(a, float)); k = int(np.argmax(d)); c = (WOODX, WOODY, WOODZ)[k] if cls is None else cls; o = [tube([a, b], r, sides, col, c, False, 80)]
    for p, q in ((a, b), (b, a)):
        p, q = np.array(p, float), np.array(q, float); t = (p - q) / np.linalg.norm(p - q); u = np.cross(t, (0, 1, 0) if abs(t[1]) < .9 else (0, 0, 1)); u /= np.linalg.norm(u); w = np.cross(t, u); o.append(Part([p + (u * cos(2*pi*i/sides) + w * sin(2*pi*i/sides)) * r for i in range(sides)], [tuple(range(sides))], end, MATTE, 20))
    return o
def rail_fence(x0, x1, y, z, col, h=.95, gap=1.5, axis='x', pickets=True, cls=None):
    """Balustrade along x (or z) at floor height y."""
    n = max(1, round(abs(x1 - x0) / gap)); P = (lambda t, h_: (t, h_, z)) if axis == 'x' else (lambda t, h_: (z, h_, t)); K = WOODX if axis == 'x' else WOODZ; o = []
    for i in range(n + 1): t = x0 + (x1 - x0) * i / n; o.append(bar(P(t, y - .1), P(t, y + h + .05), .1, .1, col, WOODY, (0, 0, 1)))
    o += [bar(P(x0, y + h), P(x1, y + h), .12, .06, col, K), bar(P(x0, y + .12), P(x1, y + .12), .05, .07, col, K)]
    if pickets: 
        m = round(abs(x1 - x0) / .24)
        for i in range(m): t = x0 + (x1 - x0) * (i + .5) / m; o.append(bar(P(t, y + .14), P(t, y + h - .02), .035, .035, col, WOODY, (0, 0, 1)))
    a, b = P(x0, y + h + .03), P(x1, y + h + .03); d = (0, 0, .07) if axis == 'x' else (.07, 0, 0); o.append(pillow(*( [V(*a) + V(*d), V(*b) + V(*d), V(*b) - V(*d), V(*a) - V(*d)] ), .09, max(4, round(abs(x1 - x0) / .8)), 3, 3, lip=.02)); return o
def lantern(at, s=1., col='#17191c'):
    x, y, z = at; return [lathe([(.05*s, .16*s), (.10*s, .13*s), (.02*s, .22*s)][::1], 6, col, ENAMEL, at, 30), lathe([(.045*s, -.12*s), (.075*s, .12*s)], 6, '#ffcf8c', LAMP, at, 30), cyl(.06*s, .03*s, 6, col, ENAMEL, (x, y - .15*s, z))]
def drift(x0, x1, z0, z1, h, seed=1, nx=10, nz=5):
    """Bank of snow leaning on the wall at whichever side is nearer the middle; runs out flat on the other."""
    r = random.Random(seed); o = [r.uniform(0, 6) for _ in range(3)]; ax = 0 if (x1 - x0) < (z1 - z0) else 1; lo, hi = ((x0, x1), (z0, z1))[ax]; a, b = ((z0, z1), (x0, x1))[ax]; near, far = (lo, hi) if abs(lo) < abs(hi) else (hi, lo); far += (far - near) * .5; n, k = max(6, round((b - a) / .9)), 6; P, F = [], []
    for i in range(n + 1):
        t = i / n; e = smooth((1 - abs(2 * t - 1)) * 2.4); q = a - .4 + (b - a + .8) * t
        for j in range(k + 1): u = j / k; y = h * e * (1 - u) ** 1.7 * (1 + .30 * sin(q * 1.3 + o[0]) + .15 * sin(q * 3.1 + o[1] + u * 3)) - .02 - .34 * u ** 3; d = near + (far - near) * u * (1 + .12 * sin(q * 1.7 + o[2])); P.append((d, y, q) if ax == 0 else (q, y, d))
    for i in range(n):
        for j in range(k): c = i * (k + 1) + j; F.append((c, c + 1, c + k + 2, c + k + 1))
    p = Part(P, F, SN, SNOW, 180); v = p.v; f = p.f[len(p.f) // 2]
    if np.cross(v[f[1]] - v[f[0]], v[f[2]] - v[f[0]])[1] < 0: p.f = [q[::-1] for q in p.f]
    return p
def person(h, at, col='#1c1009', turn_=0, seed=1):
    """Flat standing figure for behind glass."""
    r = random.Random(seed); x, y, z = at; w = r.uniform(.9, 1.1); o = [ball(.105, col, MATTE, (0, h - .11, 0), 8, 5, (.85, 1.1, 1)), tube([(0, h - .27, 0), (0, h - .36, 0), (0, h * .62, 0), (0, h * .48, 0)], [.05, .20 * w, .16 * w, .17 * w], 8, col, MATTE), tube([(.17, h - .36, 0), (.25, h * .62, 0), (.12, h * .58, 0)], [.05, .045, .04], 5, col, MATTE), tube([(-.17, h - .36, 0), (-.23, h * .62, 0), (-.20, h * .46, 0)], [.05, .045, .035], 5, col, MATTE)]
    for s in (-1, 1): o.append(tube([(s * .08, h * .5, 0), (s * (.09 + .04 * r.random()), 0, 0)], [.085, .06], 6, col, MATTE))
    return [p.scale(1, 1, .1).move(x, y, z) for p in o]
def save(name, fs):
    """fs: list of (function, bake options). Pass names on the command line to build a few only (then nothing is written unless all are)."""
    g = Glb2(); import time
    for f, kw in fs:
        t = time.time(); m = f(); kw = dict(kw); kw.setdefault('lamps', [[*l[:3], (l[3] if len(l) > 3 else .5) * 2.2] for l in m.extra.get('lamps', [])]); g.model(m, **kw); print('%5.1fs' % (time.time() - t), g.report[-1][0], g.report[-1][1], g.report[-1][2], flush=True)
    path = os.path.join(ASSETS, name)
    while len(g.bin) % 4: g.bin.append(0)
    PL.Glb.save(g, path); import gzip; raw = open(path, 'rb').read(); z = gzip.compress(raw, 9, mtime=0); open(path, 'wb').write(z); print('gzip', len(z) // 1024, 'kB')  # unpacked by the browser's own DecompressionStream
def _both(s, *ps):
    for p in flat(ps): s.add(p, p.mirror())
    return s
Model.both = _both
