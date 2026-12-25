"""Shared modelling kit for the props. All coordinates are written in the GAME frame (metres, +y up, forward -z);
the exporter writes them unchanged. A Model is a bag of Parts; each Part has polygons, one colour and one surface class.
Vertex colour rgb = sqrt(linear albedo * baked AO), alpha = surface class * 10 / 255 (decoded in src/props.ts)."""
import bpy, bmesh, json, math, struct, random
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

# surface classes, keep in step with CLS in src/props.ts
MATTE, PLASTIC, ENAMEL, STEEL, CHROME, PAINT, GLASS, GLOW, LAMP, HEAD, SIGR, SIGA, SIGG, BEACON, SNOW, BRASS, WINDOW, WRAP, BARK, WETROAD = range(20)

def lin(c):
    if isinstance(c, str):
        c = c.lstrip('#'); c = [int(c[i:i+2], 16) / 255 for i in (0, 2, 4)]
        return np.array([v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in c])
    return np.array(c, float)
V = lambda *a: np.array(a, float)
def smooth(t): t = min(1, max(0, t)); return t * t * (3 - 2 * t)
def curve(pts, x):
    """Monotone-ish cubic (Catmull) interpolation through (x, y) points."""
    if x <= pts[0][0]: return pts[0][1]
    if x >= pts[-1][0]: return pts[-1][1]
    for i in range(len(pts) - 1):
        if pts[i][0] <= x <= pts[i+1][0]:
            x0, y0 = pts[i]; x1, y1 = pts[i+1]; h = x1 - x0; t = (x - x0) / h; d = (y1 - y0) / h
            def slope(k):
                if k == 0 or k == len(pts) - 1: return d
                a = (pts[k][1] - pts[k-1][1]) / (pts[k][0] - pts[k-1][0]); b = (pts[k+1][1] - pts[k][1]) / (pts[k+1][0] - pts[k][0])
                return 0 if a * b <= 0 else 2 * a * b / (a + b)
            m0, m1 = slope(i), slope(i + 1)
            return y0 * (2*t**3 - 3*t*t + 1) + h * m0 * (t**3 - 2*t*t + t) + y1 * (3*t*t - 2*t**3) + h * m1 * (t**3 - t*t)

class Part:
    def __init__(s, v, f, col, cls=MATTE, angle=40, src=None, uvec=None, two=False):
        s.v = np.array(v, float).reshape(-1, 3); s.f = [tuple(q) for q in f]; s.col = lin(col); s.cls = cls; s.angle = angle; s.src = src; s.vcol = uvec; s.w = None; s.nrm = None
    def xf(s, m):
        m = np.array(m); s.v = s.v @ m[:3, :3].T + m[:3, 3]
        if np.linalg.det(m[:3, :3]) < 0: s.f = [q[::-1] for q in s.f]
        s.src = None if s.src is None else s.src.xf(m); return s
    def move(s, x=0, y=0, z=0): return s.xf(Matrix.Translation((x, y, z)))
    def rot(s, axis, deg): return s.xf(Matrix.Rotation(math.radians(deg), 4, axis))
    def scale(s, x, y=None, z=None):
        y = x if y is None else y; z = x if z is None else z; return s.xf(np.diag([x, y, z, 1.]))
    def copy(s):
        p = Part(s.v.copy(), list(s.f), s.col, s.cls, s.angle, s.src, s.vcol); p.w = s.w; p.nrm = s.nrm; return p
    def mirror(s): return s.copy().scale(-1, 1, 1)
    def colour(s, c, cls=None): s.col = lin(c); s.cls = s.cls if cls is None else cls; return s

class NSrc:
    """Smooth-normal source: the clean surface before it was knifed."""
    def __init__(s, v, tris, n): s.v, s.t, s.n = np.array(v), tris, np.array(n); s.b = None
    def xf(s, m):
        m = np.array(m); r = np.linalg.inv(m[:3, :3]).T; n = s.n @ r.T; n /= np.linalg.norm(n, axis=1)[:, None]
        return NSrc(s.v @ m[:3, :3].T + m[:3, 3], s.t, n)
    def at(s, p):
        if s.b is None: s.b = BVHTree.FromPolygons([tuple(q) for q in s.v], s.t)
        loc, _, i, _ = s.b.find_nearest(Vector(p)); a, b, c = s.t[i]; A, B, C = s.v[a], s.v[b], s.v[c]; q = np.array(loc)
        v0, v1, v2 = B - A, C - A, q - A; d00, d01, d11, d20, d21 = v0@v0, v0@v1, v1@v1, v2@v0, v2@v1; den = d00 * d11 - d01 * d01 or 1e-12
        v = (d11 * d20 - d01 * d21) / den; w = (d00 * d21 - d01 * d20) / den; n = s.n[a] * (1 - v - w) + s.n[b] * v + s.n[c] * w
        return n / (np.linalg.norm(n) or 1)

# ---------- primitives ----------
def from_bm(bm, col, cls=MATTE, angle=40):
    bm.verts.index_update(); p = Part([v.co[:] for v in bm.verts], [[v.index for v in f.verts] for f in bm.faces], col, cls, angle); bm.free(); return p
def box(sx, sy, sz, col, cls=MATTE, at=(0, 0, 0), bevel=0.02, seg=1, angle=40, taper=None):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co.x *= sx; v.co.y *= sy; v.co.z *= sz
        if taper and v.co.y > 0: v.co.x *= taper[0]; v.co.z *= taper[1]
    if bevel: bmesh.ops.bevel(bm, geom=list(bm.edges), offset=min(bevel, .49 * min(sx, sy, sz)), segments=seg, affect='EDGES', profile=.6)
    p = from_bm(bm, col, cls, angle); return p.move(*at)
def lathe(prof, seg, col, cls=MATTE, at=(0, 0, 0), angle=40, phase=0):
    """prof: [(radius, y)] bottom to top; closes at r=0."""
    v, f, rings = [], [], []
    for r, y in prof:
        if r <= 1e-6: rings.append([len(v)]); v.append((0, y, 0)); continue
        rings.append(list(range(len(v), len(v) + seg)))
        for i in range(seg): a = 2 * math.pi * (i + phase) / seg; v.append((r * math.cos(a), y, r * math.sin(a)))
    for a, b in zip(rings, rings[1:]):
        for i in range(seg):
            j = (i + 1) % seg
            if len(a) == 1 and len(b) == 1: continue
            if len(a) == 1: f.append((a[0], b[i], b[j]))
            elif len(b) == 1: f.append((a[i], b[0], a[j]))
            else: f.append((a[i], b[i], b[j], a[j]))
    return Part(v, f, col, cls, angle).move(*at)
def cyl(r, h, seg, col, cls=MATTE, at=(0, 0, 0), bevel=0.0, r2=None, angle=40):
    r2 = r if r2 is None else r2; b = bevel
    return lathe([(0, 0), (r - b, 0), (r, b), (r2, h - b), (r2 - b, h), (0, h)] if b else [(0, 0), (r, 0), (r2, h), (0, h)], seg, col, cls, at, angle)
def frames(P):
    P = [np.array(p, float) for p in P]; T = []
    for i in range(len(P)):
        t = P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]; T.append(t / (np.linalg.norm(t) or 1))
    up = V(0, 1, 0) if abs(T[0][1]) < .9 else V(0, 0, 1); n = np.cross(T[0], up); n /= np.linalg.norm(n); N = [n]
    for i in range(1, len(P)): n = N[-1] - T[i] * (N[-1] @ T[i]); N.append(n / (np.linalg.norm(n) or 1))
    return P, T, N
def tube(P, r, sides, col, cls=MATTE, caps=True, angle=70, phase=0., flat=1.):
    P, T, N = frames(P); R = [r] * len(P) if np.isscalar(r) else r; v, f = [], []
    for p, t, n, q in zip(P, T, N, R):
        b = np.cross(t, n)
        for i in range(sides): a = 2 * math.pi * (i / sides) + phase; v.append(p + (n * math.cos(a) + b * math.sin(a) * flat) * q)
    for k in range(len(P) - 1):
        for i in range(sides): j = (i + 1) % sides; f.append((k * sides + i, k * sides + j, (k + 1) * sides + j, (k + 1) * sides + i))
    if caps:
        f.append(tuple(range(sides))[::-1]); f.append(tuple(range((len(P) - 1) * sides, len(P) * sides)))
    return Part(v, f, col, cls, angle)
def ball(r, col, cls=MATTE, at=(0, 0, 0), seg=10, rings=6, sc=(1, 1, 1), lo=-90, hi=90):
    pr = [(max(0, r * math.cos(math.radians(lo + (hi - lo) * i / rings))) if 0 < i < rings or abs((lo, hi)[i > 0]) < 89.9 else 0, r * math.sin(math.radians(lo + (hi - lo) * i / rings))) for i in range(rings + 1)]
    return lathe(pr, seg, col, cls, angle=180).scale(*sc).move(*at)
def loft(rings, col, cls=MATTE, closed=True, caps=False, angle=60):
    n = len(rings[0]); v = [p for r in rings for p in r]; f = []
    for k in range(len(rings) - 1):
        for i in range(n if closed else n - 1): j = (i + 1) % n; f.append((k*n+i, k*n+j, (k+1)*n+j, (k+1)*n+i))
    if caps: f.append(tuple(range(n))[::-1]); f.append(tuple(range((len(rings)-1)*n, len(rings)*n)))
    return Part(v, f, col, cls, angle)
def prism(poly, x0, x1, col, cls=MATTE, bevel=0., seg=1, angle=40):
    """Polygon in (z, y) extruded along x."""
    bm = bmesh.new(); a = [bm.verts.new((x0, y, z)) for z, y in poly]; b = [bm.verts.new((x1, y, z)) for z, y in poly]; n = len(poly)
    bm.faces.new(a); bm.faces.new(b[::-1])
    for i in range(n): j = (i + 1) % n; bm.faces.new((a[j], a[i], b[i], b[j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bevel: bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=seg, affect='EDGES', profile=.6, clamp_overlap=True)
    return from_bm(bm, col, cls, angle)
def subsurf(v, f, levels, creases=None):
    me = bpy.data.meshes.new('t'); me.from_pydata([tuple(p) for p in v], [], [tuple(q) for q in f]); me.update()
    if creases:
        at = me.attributes.new('crease_edge', 'FLOAT', 'EDGE'); look = {tuple(sorted(e.vertices)): e.index for e in me.edges}
        for (a, b), w in creases.items():
            i = look.get(tuple(sorted((a, b))))
            if i is not None: at.data[i].value = w
    ob = bpy.data.objects.new('t', me); bpy.context.scene.collection.objects.link(ob)
    if levels: m = ob.modifiers.new('s', 'SUBSURF'); m.levels = m.render_levels = levels
    e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); m2 = e.to_mesh(); V2 = np.array([p.co[:] for p in m2.vertices]); F2 = [tuple(p.vertices) for p in m2.polygons]
    e.to_mesh_clear(); bpy.data.objects.remove(ob); bpy.data.meshes.remove(me); return V2, F2
def blob(v, f, col, cls=MATTE, levels=1, creases=None):
    a, b = subsurf(v, f, levels, creases); return Part(a, b, col, cls, 180)
def text(s, size, col, cls=MATTE, res=1, bold=0.):
    """Flat text facing +z, centred at the origin."""
    c = bpy.data.curves.new('t', 'FONT'); c.body = s; c.size = size; c.resolution_u = res; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.offset = bold; c.fill_mode = 'FRONT'
    ob = bpy.data.objects.new('t', c); bpy.context.scene.collection.objects.link(ob); e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); m = e.to_mesh()
    p = Part([q.co[:] for q in m.vertices], [tuple(q.vertices) for q in m.polygons], col, cls); e.to_mesh_clear(); bpy.data.objects.remove(ob); return p

# ---------- shells: a half surface that can be knifed ----------
class Shell:
    """Half body (x >= 0) as a bmesh, with named regions."""
    def __init__(s, v, f, col, cls=PAINT):
        s.bm = bmesh.new(); vs = [s.bm.verts.new(p) for p in v]
        for q in f: s.bm.faces.new([vs[i] for i in q])
        s.bm.normal_update(); s.bm.verts.index_update(); s.mats = [(lin(col), cls)]
        tri = []
        for q in f:
            for i in range(1, len(q) - 1): tri.append((q[0], q[i], q[i+1]))
        n = np.array([x.normal[:] for x in s.bm.verts]); c = np.abs(np.array(v)[:, 0]) < 1e-4; n[c, 0] = 0; n /= np.maximum(1e-9, np.linalg.norm(n, axis=1))[:, None]
        s.src = NSrc(v, tri, n); s.bvh = BVHTree.FromPolygons([tuple(p) for p in v], tri)
    def region(s, poly, d, thr=.1, only=None, near=None):
        """Cut a convex outline (3D points) projected along d; returns the faces inside. d points from the surface to the viewer."""
        d = Vector(d).normalized(); P = [Vector(p) for p in poly]; c = sum(P, Vector()) / len(P); u = d.orthogonal().normalized(); w = d.cross(u)
        pb = [(p.dot(u), p.dot(w)) for p in P]; lo = [min(q[k] for q in pb) for k in (0, 1)]; hi = [max(q[k] for q in pb) for k in (0, 1)]
        R = []
        for f in s.bm.faces:
            if f.normal.dot(d) < thr or (only is not None and f.material_index not in only): continue
            q = [(v.co.dot(u), v.co.dot(w)) for v in f.verts]
            if max(a[0] for a in q) < lo[0] or min(a[0] for a in q) > hi[0] or max(a[1] for a in q) < lo[1] or min(a[1] for a in q) > hi[1]: continue
            if near is not None and abs((f.calc_center_median() - c).dot(d)) > near: continue
            R.append(f)
        for i in range(len(P)):
            a, b = P[i], P[(i + 1) % len(P)]; n = (b - a).cross(d)
            if n.length < 1e-9: continue
            n.normalize()
            if (c - a).dot(n) < 0: n = -n
            geom = list({e for f in R for e in f.edges} | {v for f in R for v in f.verts}) + R
            r = bmesh.ops.bisect_plane(s.bm, geom=geom, dist=1e-4, plane_co=a, plane_no=n)
            R = [g for g in r['geom'] if isinstance(g, bmesh.types.BMFace) and (g.calc_center_median() - a).dot(n) > 0]
        s.bm.normal_update(); return R
    def paint(s, faces, col, cls):
        s.mats.append((lin(col), cls))
        for f in faces:
            if f.is_valid: f.material_index = len(s.mats) - 1
        return len(s.mats) - 1
    def sink(s, faces, depth, col='#08090a', cls=PLASTIC, keep=True):
        """Push a region in along its normals, leaving a wall."""
        if not faces: return []
        nr = {}
        for f in faces:
            for v in f.verts: nr[v] = Vector(s.src.at(v.co))
        bnd = [e for e in {e for f in faces for e in f.edges} if sum(1 for g in e.link_faces if g in set(faces)) == 1 and len(e.link_faces) > 1]
        mi = [f.material_index for f in faces]; cen = [f.calc_center_median() for f in faces]
        r = bmesh.ops.split(s.bm, geom=faces); fs = [g for g in r['geom'] if isinstance(g, bmesh.types.BMFace)]
        vs = {v for f in fs for v in f.verts}; m = s.paint([], col, cls)
        old = {(round(e.verts[0].co.x, 5), round(e.verts[0].co.y, 5), round(e.verts[0].co.z, 5), round(e.verts[1].co.x, 5), round(e.verts[1].co.y, 5), round(e.verts[1].co.z, 5)): e for e in bnd if e.is_valid}
        key = lambda c: (round(c.x, 5), round(c.y, 5), round(c.z, 5)); look = {}
        for e in old.values():
            for v in e.verts: look[key(v.co)] = v
        edge = [e for f in fs for e in f.edges if len(e.link_faces) == 1 and all(key(v.co) in look for v in e.verts)]
        pairs = [(e.verts[0], e.verts[1], look[key(e.verts[0].co)], look[key(e.verts[1].co)]) for e in edge]
        off = {v: Vector(s.src.at(v.co)) * -depth for v in vs}
        for v in vs:
            if abs(v.co.x) < 1e-4: off[v].x = 0
            v.co += off[v]
        for a, b, c, d2 in pairs:
            try: g = s.bm.faces.new((a, b, d2, c)); g.material_index = m; g.smooth = False
            except ValueError: pass
        s.bm.normal_update(); return fs
    def delete(s, faces): bmesh.ops.delete(s.bm, geom=faces, context='FACES')
    def cast(s, o, d):
        h = s.bvh.ray_cast(Vector(o), Vector(d).normalized()); return (np.array(h[0]), s.src.at(h[0])) if h[0] else (None, None)
    def strip(s, pts, d, width, col, cls=PLASTIC, lift=.003, step=.12):
        """Ribbon that hugs the surface along a polyline seen from direction d (3D points, any depth)."""
        Q = [np.array(pts[0], float)]
        for a, b in zip(pts, pts[1:]):
            a, b = np.array(a, float), np.array(b, float); k = max(1, int(np.linalg.norm(b - a) / step))
            Q += [a + (b - a) * (i + 1) / k for i in range(k)]
        d = np.array(d, float); d /= np.linalg.norm(d); hit = []
        for q in Q:
            p, n = s.cast(q + d * 3, -d)
            if p is not None: hit.append((p, n))
        v, f = [], []
        for i, (p, n) in enumerate(hit):
            t = hit[min(i + 1, len(hit) - 1)][0] - hit[max(0, i - 1)][0]; t /= np.linalg.norm(t) or 1; e = np.cross(n, t); e /= np.linalg.norm(e) or 1
            v += [p + n * lift + e * width / 2, p + n * lift - e * width / 2]
        for i in range(len(hit) - 1): f.append((2*i, 2*i+1, 2*i+3, 2*i+2))
        return Part(v, f, col, cls, 60)
    def parts(s, mirror=True):
        out = []; s.bm.verts.index_update(); vv = np.array([v.co[:] for v in s.bm.verts]); wall = set()
        for m, (c, k) in enumerate(s.mats):
            fs = [f for f in s.bm.faces if f.material_index == m]
            if not fs: continue
            soft = [f for f in fs if f.smooth or True]
            ids = sorted({v.index for f in soft for v in f.verts}); mp = {a: i for i, a in enumerate(ids)}
            p = Part(vv[ids], [[mp[v.index] for v in f.verts] for f in soft], c, k, 30, None if getattr(s, 'walls', None) and m in s.walls else s.src); out.append(p)
        return out + [p.mirror() for p in out] if mirror else out

def drape(part, cast, d, lift=.012):
    """Lay a flat part (lettering) onto a surface along direction d."""
    d = np.array(d, float)
    for i, q in enumerate(part.v):
        h, _ = cast((abs(q[0]) + 1e-4, q[1], q[2]) - d * 4, d)
        if h is not None: part.v[i] = (q[0], h[1], h[2]) - d * lift
    return part

def snowcap(cast, x0, x1, z0, z1, h, nx=7, nz=8, power=3.2, sag=.02, seed=1, rough=.25, col='#ffffff'):
    """Rounded pillow of snow lying on whatever is below. cast(x, z) -> y or None."""
    rnd = random.Random(seed); v, f = [], []; cx, cz, rx, rz = (x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2
    lump = [(rnd.uniform(0, 6), rnd.uniform(0, 6), rnd.uniform(.6, 1.3)) for _ in range(3)]
    for i in range(nz + 1):
        for j in range(nx + 1):
            a, b = math.sin((j / nx * 2 - 1) * math.pi / 2), math.sin((i / nz * 2 - 1) * math.pi / 2)
            m = max(abs(a), abs(b)); l = (abs(a) ** power + abs(b) ** power) ** (1 / power); k = m / l if l > 0 else 1
            x, z = cx + a * k * rx, cz + b * k * rz; e = max(0, 1 - min(1, m) ** 4) ** .5
            y = cast(x, z); n = sum(math.sin(x * 3 * q[2] + q[0]) * math.cos(z * 2.4 * q[2] + q[1]) for q in lump) / 3
            y = 0 if y is None else y; v.append((x, y - sag * (1 - e) + h * e * (1 + rough * n), z))
    for i in range(nz):
        for j in range(nx): a = i * (nx + 1) + j; f.append((a, a + nx + 1, a + nx + 2, a + 1))
    return Part(v, f, col, SNOW, 180)

# ---------- models ----------
class Model:
    def __init__(s, name): s.name = name; s.p = []; s.extra = {}
    def add(s, *ps):
        for p in ps:
            if isinstance(p, (list, tuple)): s.add(*p)
            elif p is not None: s.p.append(p)
        return s
    def both(s, *ps):
        for p in ps: s.add(p, p.mirror())
        return s

def corner_data(model):
    """Triangles with per-corner position, normal, colour, class, part index."""
    P, N, C, A, W = [], [], [], [], []
    for pi, p in enumerate(model.p):
        if not len(p.f): continue
        fn, tris = [], []
        for q in p.f:
            a = p.v[list(q)]; n = np.zeros(3)
            for i in range(len(q)): n += np.cross(a[i] - a[0], a[(i + 1) % len(q)] - a[0])
            l = np.linalg.norm(n); fn.append(n / l if l > 1e-12 else V(0, 1, 0)); tris.append(l)
        key = {}; ids = []
        for q in p.v: ids.append(key.setdefault((round(q[0], 5), round(q[1], 5), round(q[2], 5)), len(key)))
        at = {}
        for i, q in enumerate(p.f):
            for v in q: at.setdefault(ids[v], []).append(i)
        ca = math.cos(math.radians(p.angle)); srcn = {}
        for i, q in enumerate(p.f):
            if tris[i] < 1e-10: continue
            cn = []
            for v in q:
                if p.nrm is not None: n = p.nrm[v]
                elif p.src is not None:
                    if v not in srcn:
                        n = p.src.at(p.v[v]); srcn[v] = n
                    n = srcn[v]
                    if n @ fn[i] < .3: n = fn[i]
                else:
                    n = sum(fn[g] * tris[g] for g in at[ids[v]] if fn[g] @ fn[i] >= ca); l = np.linalg.norm(n); n = n / l if l > 1e-9 else fn[i]
                cn.append(n)
            # ear-free fan from the best corner is fine for the near-convex polygons made here
            k = len(q); T = [(0, 1, 2)] if k == 3 else None
            if k == 4:
                d1 = np.linalg.norm(p.v[q[0]] - p.v[q[2]]); d2 = np.linalg.norm(p.v[q[1]] - p.v[q[3]]); X = [[(0, 1, 2), (0, 2, 3)], [(0, 1, 3), (1, 2, 3)]]; X = X if d1 <= d2 else X[::-1]
                sg = lambda O: min(np.cross(p.v[q[b]] - p.v[q[a]], p.v[q[c]] - p.v[q[a]]) @ fn[i] for a, b, c in O); T = X[0] if sg(X[0]) > -1e-9 or sg(X[0]) >= sg(X[1]) else X[1]  # never fold a dented quad
            elif k > 4:
                from mathutils.geometry import tessellate_polygon
                T = []
                for t in tessellate_polygon([[Vector(p.v[v]) for v in q]]):
                    a, b, c = (p.v[q[j]] for j in t); g = np.cross(b - a, c - a)
                    if np.linalg.norm(g) < 1e-10: continue
                    T.append(tuple(t) if g @ fn[i] > 0 else tuple(t)[::-1])
            for t in T:
                for j in t:
                    P.append(p.v[q[j]]); N.append(cn[j]); C.append(p.col if p.vcol is None else p.vcol[q[j]]); A.append(p.cls); W.append(None if p.w is None else p.w[q[j]])
    return np.array(P), np.array(N), np.array(C), np.array(A), W

def bake(P, N, rays=40, dist=1.2, ground=True, floor=.32, bias=.004, seed=3, gy=0.):
    """Ambient occlusion per unique vertex, cosine-weighted."""
    v = [tuple(p) for p in P]; t = [(i, i + 1, i + 2) for i in range(0, len(P), 3)]
    if ground: k = len(v); s = 60; v += [(-s, gy, -s), (-s, gy, s), (s, gy, s), (s, gy, -s)]; t += [(k, k + 1, k + 2), (k, k + 2, k + 3)]
    b = BVHTree.FromPolygons(v, t); rnd = random.Random(seed); D = []
    for i in range(rays):
        u, a = (i + .5) / rays, i * 2.39996; r = math.sqrt(u); D.append((r * math.cos(a), r * math.sin(a), math.sqrt(1 - u)))
    out = {}; res = np.ones(len(P))
    for i in range(len(P)):
        c = P[(i // 3) * 3:(i // 3) * 3 + 3].mean(0)
        k = (round(P[i][0], 4), round(P[i][1], 4), round(P[i][2], 4), round(N[i][0], 1), round(N[i][1], 1), round(N[i][2], 1))
        if k in out: res[i] = out[k]; continue
        n = Vector(N[i]); o = Vector(P[i] * .97 + c * .03) + n * (bias + .004); u = n.orthogonal().normalized(); w = n.cross(u); occ = 0.
        for x, y, z in D:
            h = b.ray_cast(o, u * x + w * y + n * z, dist)
            if h[0] is not None: occ += 1 - (h[3] / dist) ** .8
        a = 1 - occ / rays; out[k] = res[i] = floor + (1 - floor) * min(1, a * 1.12)
    return res

def octa(N):
    """Unit normals as two bytes in one int16 (octahedral)."""
    a = N / np.maximum(1e-9, np.abs(N).sum(1))[:, None]; x, y = a[:, 0].copy(), a[:, 1].copy(); b = a[:, 2] < 0; sx, sy = np.where(x >= 0, 1, -1), np.where(y >= 0, 1, -1)
    x[b], y[b] = ((1 - np.abs(a[:, 1])) * sx)[b], ((1 - np.abs(a[:, 0])) * sy)[b]; e = lambda v: np.round((v * .5 + .5) * 255).astype('<u2'); return (e(x) << 8 | e(y)).astype('<u2').view('<i2')

class Glb:
    """Compact GLB: _P = int16 xyz + octahedral normal, _C = colour + class, optional _J/_W bone index and weight (unpacked in src/props.ts)."""
    def __init__(s): s.bin = bytearray(); s.views = []; s.acc = []; s.meshes = []; s.nodes = []; s.report = []
    def view(s, data, stride=None, target=34962):
        while len(s.bin) % 4: s.bin.append(0)
        v = dict(buffer=0, byteOffset=len(s.bin), byteLength=len(data), target=target)
        if stride: v['byteStride'] = stride
        s.bin += data; s.views.append(v); return len(s.views) - 1
    def attr(s, a, ct, typ, n, stride, norm=False, mm=False):
        d = dict(bufferView=s.view(a.tobytes(), stride), componentType=ct, count=n, type=typ)
        if norm: d['normalized'] = True
        if mm: d['min'] = [int(x) for x in a[:, :3].min(0)]; d['max'] = [int(x) for x in a[:, :3].max(0)]
        s.acc.append(d); return len(s.acc) - 1
    def quant(s, P):
        lo, hi = P.min(0), P.max(0); c = (lo + hi) / 2; k = max((hi - lo).max() / 2, 1e-6) / 32767; q = np.zeros((len(P), 4), '<i2'); q[:, :3] = np.round((P - c) / k); return q, c, k
    def model(s, m, ao=True, **kw):
        P, N, C, A, W = corner_data(m); occ = bake(P, N, **kw) if ao else np.ones(len(P)); occ = np.where((A == PAINT) & (P[:, 1] > .1), .45 + .55 * occ, occ); half = 0
        if not any(w is not None for w in W):  # keep one side of everything that has a mirror twin; the game mirrors it back
            T3 = P.reshape(-1, 3, 3); T = T3.mean(1); twin = lambda i, j: all(min(np.abs(a * (-1, 1, 1) - b).max() for b in T3[j]) < 2e-3 for a in T3[i]); key = lambda c, i: (round(c[0], 3), round(c[1], 3), round(c[2], 3), int(A[i * 3])); have = {}
            for i, c in enumerate(T): have.setdefault(key(c, i), []).append(i)
            sym, rest, done = [], [], set()
            for i, c in enumerate(T):
                if i in done: continue
                tw = None
                if abs(c[0]) > 2e-3:
                    for e in (0, .001, -.001):
                        tw = next((j for j in have.get(key((-c[0] + e, c[1], c[2]), i), []) if j not in done and j != i and twin(i, j)), None)
                        if tw is not None: break
                if tw is None: rest.append(i)
                else: done.add(tw); sym.append(i if c[0] > 0 else tw)
                done.add(i)
            if len(sym) > 40:
                o = np.concatenate([np.arange(i * 3, i * 3 + 3) for i in sym + rest]); P, N, C, A, occ = P[o], N[o], C[o], A[o], occ[o]; W = [None] * len(P); half = len(sym)
        C = np.sqrt(np.clip(C * np.where(np.isin(A, (GLOW, LAMP, HEAD, SIGR, SIGA, SIGG, BEACON, WINDOW)), 1, occ)[:, None], 0, 1))
        q, c, k = s.quant(P); q[:, 3] = octa(N); c8 = np.zeros((len(P), 4), 'u1'); c8[:, :3] = np.round(C * 255); c8[:, 3] = A * 10
        cols = [q.view('u1').reshape(len(P), -1), c8]; skin = any(w is not None for w in W)
        if skin:
            J = np.zeros((len(P), 4), 'u1'); X = np.zeros((len(P), 4), 'u1')
            for i, w in enumerate(W):
                w = sorted((w or {0: 1.}).items(), key=lambda e: -e[1])[:4]; t = sum(e[1] for e in w); z = [round(255 * e[1] / t) for e in w]; z[0] += 255 - sum(z)
                for j, e in enumerate(w): J[i, j] = e[0]; X[i, j] = z[j]
            cols += [J, X]
        rows = np.ascontiguousarray(np.hstack(cols)); u, first, inv = np.unique(rows.view([('', 'u1', rows.shape[1])]).ravel(), return_index=True, return_inverse=True)
        # keep first-use order so the index stream stays coherent
        order = np.argsort(first); rank = np.empty_like(order); rank[order] = np.arange(len(order)); idx = rank[inv.ravel()]; first = first[order]
        T = idx.reshape(-1, 3); ok = (T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2]); m.extra['mirror'] = int(ok[:half].sum()); T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]; cnt = len(first)
        at = dict(_P=s.attr(q[first], 5122, 'VEC4', cnt, 8), _C=s.attr(c8[first], 5121, 'VEC4', cnt, 4))
        if skin: at['_J'] = s.attr(J[first], 5121, 'VEC4', cnt, 4); at['_W'] = s.attr(X[first], 5121, 'VEC4', cnt, 4)
        big = cnt > 65535; ix = T.astype('<u4' if big else '<u2').ravel(); s.acc.append(dict(bufferView=s.view(ix.tobytes(), target=34963), componentType=5125 if big else 5123, count=len(ix), type='SCALAR'))
        s.node(m, dict(attributes=at, indices=len(s.acc) - 1, material=0), c, k); s.report.append((m.name, len(T) + m.extra['mirror'], cnt, [round(float(x), 2) for x in P.min(0)], [round(float(x), 2) for x in P.max(0)]))
    def points(s, name, pts):
        q, c, k = s.quant(np.array(pts)); s.node(Model(name), dict(attributes=dict(_P=s.attr(q, 5122, 'VEC4', len(q), 8)), mode=0), c, k); s.report.append((name, 0, len(q), '', ''))
    def node(s, m, prim, c, k):
        s.meshes.append(dict(name=m.name, primitives=[prim])); n = dict(name=m.name, mesh=len(s.meshes) - 1, translation=[float(x) for x in c], scale=[float(k)] * 3)
        if m.extra: n['extras'] = m.extra
        s.nodes.append(n)
    def save(s, path):
        while len(s.bin) % 4: s.bin.append(0)
        j = dict(asset=dict(version='2.0', generator='assembly-row props'), scene=0, scenes=[dict(nodes=list(range(len(s.nodes))))], nodes=s.nodes, meshes=s.meshes,
                 materials=[dict(name='props')], accessors=s.acc, bufferViews=s.views, buffers=[dict(byteLength=len(s.bin))])
        t = json.dumps(j, separators=(',', ':')).encode(); t += b' ' * (-len(t) % 4)
        open(path, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(t) + len(s.bin)) + struct.pack('<II', len(t), 0x4E4F534A) + t + struct.pack('<II', len(s.bin), 0x004E4942) + bytes(s.bin))
        for r in s.report: print('%-16s tris %5d verts %5d  %s %s' % r)
        print(path, round((28 + len(t) + len(s.bin)) / 1024), 'kB', sum(r[1] for r in s.report), 'tris')
