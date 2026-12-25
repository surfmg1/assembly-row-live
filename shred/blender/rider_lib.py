"""Shared tools for the rider models: implicit surfaces, surface nets, the CC0 MakeHuman base body, Blender helpers, GLB writer.
Frame (same as the game's rig): metres, +y up, the figure faces +x, its LEFT side is -z (regular stance on a board pointing -z)."""
import bpy, numpy as np, json, struct, os, math
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
MH = os.environ.get('MH_DIR', '/root/dl/mh')          # makehuman base.obj, *.target, default.mhskel, default_weights.mhw (all CC0)
WORK = os.environ.get('RW_DIR', '/root/rw')
F = np.float32
V = lambda *a: np.array(a, dtype=np.float64)
rng = np.random.default_rng(7)

# ---------------------------------------------------------------- implicit surfaces (P: (...,3) arrays)
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def length(v): return np.sqrt((v * v).sum(-1))
def ball(P, c, r): return length(P - np.asarray(c, F)) - r
def ellipsoid(P, c, r, R=None):
    q = P - np.asarray(c, F)
    if R is not None: q = q @ np.asarray(R, F)
    r = np.asarray(r, F); k0 = length(q / r); k1 = length(q / (r * r)); return k0 * (k0 - 1) / np.maximum(k1, 1e-6)
def cone(P, a, b, ra, rb):
    a = np.asarray(a, F); b = np.asarray(b, F); ab = b - a; t = np.clip(((P - a) @ ab) / (ab @ ab), 0, 1)
    return length(P - a - t[..., None] * ab) - (ra + (rb - ra) * t)
def rbox(P, c, half, r, R=None):
    q = P - np.asarray(c, F)
    if R is not None: q = q @ np.asarray(R, F)
    q = np.abs(q) - (np.asarray(half, F) - r); return length(np.maximum(q, 0)) + np.minimum(q.max(-1), 0) - r
def plane(P, c, n): n = np.asarray(n, F); n = n / np.linalg.norm(n); return (P - np.asarray(c, F)) @ n
def frame(x=None, y=None, z=None):
    """rotation matrix (columns = axes) from one or two given axes"""
    n = lambda v: np.asarray(v, float) / np.linalg.norm(v)
    if y is not None and x is not None: y = n(y); x = n(np.asarray(x) - y * np.dot(x, y)); z = np.cross(x, y)
    elif y is not None and z is not None: y = n(y); z = n(np.asarray(z) - y * np.dot(z, y)); x = np.cross(y, z)
    elif x is not None and z is not None: x = n(x); z = n(np.asarray(z) - x * np.dot(z, x)); y = np.cross(z, x)
    return np.stack([x, y, z], 1)

def nets(fn, lo, hi, h, slab=48):
    """surface nets: quads of the zero set of fn over a box; evaluated in x slabs to bound memory"""
    lo = np.asarray(lo, float); n = np.ceil((np.asarray(hi, float) - lo) / h).astype(int) + 1
    ys = (lo[1] + h * np.arange(n[1])).astype(F); zs = (lo[2] + h * np.arange(n[2])).astype(F); D = np.empty(tuple(n), F)
    for i in range(0, n[0], slab):
        xs = (lo[0] + h * np.arange(i, min(n[0], i + slab))).astype(F)
        D[i:i + slab] = fn(np.stack(np.meshgrid(xs, ys, zs, indexing='ij'), -1))
    s = D < 0; c = np.zeros(tuple(n - 1), np.int8)
    for a in (0, 1):
        for b in (0, 1):
            for d in (0, 1): c += s[a:n[0] - 1 + a, b:n[1] - 1 + b, d:n[2] - 1 + d]
    cells = np.argwhere((c > 0) & (c < 8)); idx = -np.ones(tuple(n - 1), np.int32); idx[tuple(cells.T)] = np.arange(len(cells))
    acc = np.zeros((len(cells), 3)); cnt = np.zeros(len(cells)); C = np.array([(a, b, d) for a in (0, 1) for b in (0, 1) for d in (0, 1)])
    for p in C:
        for ax in range(3):
            if p[ax]: continue
            q = p.copy(); q[ax] = 1; A = tuple((cells + p).T); B = tuple((cells + q).T); da, db = D[A], D[B]; m = (da < 0) != (db < 0)
            t = np.where(m, da / np.where(m, da - db, 1), 0); pt = p + t[:, None] * (q - p); acc[m] += pt[m]; cnt[m] += 1
    vert = lo + h * (cells + acc / cnt[:, None]); quads = []
    for ax in range(3):
        o = [i for i in range(3) if i != ax]; sl0 = [slice(None)] * 3; sl1 = [slice(None)] * 3; sl0[ax] = slice(0, n[ax] - 1); sl1[ax] = slice(1, n[ax])
        a, b = s[tuple(sl0)], s[tuple(sl1)]; e = np.argwhere(a != b)
        e = e[(e[:, o[0]] > 0) & (e[:, o[1]] > 0) & (e[:, o[0]] < n[o[0]] - 1) & (e[:, o[1]] < n[o[1]] - 1)]
        u = np.zeros(3, int); u[o[0]] = 1; w = np.zeros(3, int); w[o[1]] = 1
        g = lambda d: idx[tuple((e + d).T)]
        q = np.stack([g(-u - w), g(-w), g(0 * u), g(-u)], 1); flip = a[tuple(e.T)] == (ax == 1); q[flip] = q[flip][:, ::-1]; quads.append(q)
    return vert, np.concatenate(quads)

# ---------------------------------------------------------------- Blender helpers
def reset(): bpy.ops.wm.read_factory_settings(use_empty=True)
def obj(name, v, f, smooth=True):
    m = bpy.data.meshes.new(name); m.from_pydata(np.asarray(v, float).tolist(), [], [list(map(int, q)) for q in f] if not isinstance(f, np.ndarray) else f.tolist()); m.update()
    if smooth: m.polygons.foreach_set('use_smooth', np.ones(len(m.polygons), bool))
    o = bpy.data.objects.new(name, m); bpy.context.collection.objects.link(o); return o
def active(o):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
def mod(o, typ, **kw):
    m = o.modifiers.new(typ, typ)
    for k, v in kw.items(): setattr(m, k, v)
    return m
def apply(o):
    dg = bpy.context.evaluated_depsgraph_get(); dg.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); old = o.data; o.data = me; bpy.data.meshes.remove(old); return o
def verts(o): a = np.empty(len(o.data.vertices) * 3); o.data.vertices.foreach_get('co', a); return a.reshape(-1, 3)
def setverts(o, v): o.data.vertices.foreach_set('co', np.asarray(v, F).ravel()); o.data.update()
def normals(o): a = np.empty(len(o.data.vertices) * 3); o.data.vertices.foreach_get('normal', a); return a.reshape(-1, 3)
def faces(o): return [list(p.vertices) for p in o.data.polygons]
def tris(o):
    o.data.calc_loop_triangles(); a = np.empty(len(o.data.loop_triangles) * 3, np.int32); o.data.loop_triangles.foreach_get('vertices', a); return a.reshape(-1, 3)
def edges(o): a = np.empty(len(o.data.edges) * 2, np.int32); o.data.edges.foreach_get('vertices', a); return a.reshape(-1, 2)
def bvh(o):
    return BVHTree.FromPolygons([tuple(p) for p in verts(o)], tris(o).tolist())
def laplace(v, e, it=1, lam=.5, mask=None):
    v = np.array(v, float); deg = np.bincount(e.ravel(), minlength=len(v)).astype(float); deg[deg == 0] = 1; sh = (slice(None),) + (None,) * (v.ndim - 1)
    for _ in range(it):
        s = np.zeros_like(v)
        for c in range(v.shape[1] if v.ndim > 1 else 1):
            col = (slice(None), c) if v.ndim > 1 else slice(None)
            s[col] = np.bincount(e[:, 0], v[col][e[:, 1]], len(v)) + np.bincount(e[:, 1], v[col][e[:, 0]], len(v))
        d = lam * (s / deg[sh] - v); v += d if mask is None else d * mask[sh]
    return v
def decimate(o, target):
    n = len(tris(o))
    if n > target: mod(o, 'TRIANGULATE'); mod(o, 'DECIMATE', ratio=target / n); apply(o)
    return o
def delete_faces(o, keep):
    v = verts(o); f = [q for q, k in zip(faces(o), keep) if k]; used = np.unique(np.concatenate([np.array(q) for q in f])); mp = -np.ones(len(v), int); mp[used] = np.arange(len(used))
    n = obj(o.name, v[used], [[int(mp[i]) for i in q] for q in f]); bpy.data.objects.remove(o); return n, used
def save(name, **kw): np.savez(f'{WORK}/{name}.npz', **kw)
def load(name): return np.load(f'{WORK}/{name}.npz', allow_pickle=True)

# ---------------------------------------------------------------- noise
def _h(i): x = np.sin(i @ np.array([127.1, 311.7, 74.7])) * 43758.5453; return x - np.floor(x)
def noise(p):
    i = np.floor(p); f = p - i; f = f * f * (3 - 2 * f); r = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): r = r + _h(i + np.array([a, b, c])) * np.where(a, f[:, 0], 1 - f[:, 0]) * np.where(b, f[:, 1], 1 - f[:, 1]) * np.where(c, f[:, 2], 1 - f[:, 2])
    return r * 2 - 1
def fbm(p, o=4): return sum(noise(p * 2 ** i + 17.3 * i) * .5 ** i for i in range(o))

# ---------------------------------------------------------------- base body
BONES = ['hips', 'spine', 'chest', 'neck', 'head', 'clavL', 'uarmL', 'larmL', 'handL', 'clavR', 'uarmR', 'larmR', 'handR', 'ulegL', 'llegL', 'footL', 'ulegR', 'llegR', 'footR', 'hood', 'tail']
B = {n: i for i, n in enumerate(BONES)}
def bone_of(n):
    s = n[-1] if n[-2:] in ('.L', '.R') else ''; b = n.split('.')[0]
    if b.startswith(('finger', 'metacarpal', 'wrist')): return 'hand' + s
    if b.startswith(('upperarm', 'shoulder')): return 'uarm' + s
    if b.startswith('lowerarm'): return 'larm' + s
    if b.startswith('upperleg'): return 'uleg' + s
    if b.startswith('lowerleg'): return 'lleg' + s
    if b.startswith(('foot', 'toe')): return 'foot' + s
    if b.startswith('clavicle'): return 'clav' + s
    if b.startswith('neck'): return 'neck'
    if b in ('root', 'pelvis', 'spine05'): return 'hips'
    if b in ('spine04', 'spine03'): return 'spine'
    if b in ('spine02', 'spine01', 'breast'): return 'chest'
    return 'head'
def target(name, n):
    d = np.zeros((n, 3))
    for l in open(f'{MH}/{name}.target'):
        if l[0] not in '#\n': a = l.split(); d[int(a[0])] = [float(x) for x in a[1:4]]
    return d
_obj = None
def base_obj():
    global _obj
    if _obj: return _obj
    v, f, g, cur = [], [], [], ''
    for l in open(f'{MH}/base.obj'):
        if l.startswith('v '): v.append([float(x) for x in l.split()[1:4]])
        elif l.startswith('g '): cur = l.split()[1]
        elif l.startswith('f '): f.append([int(x.split('/')[0]) - 1 for x in l.split()[1:]]); g.append(cur)
    _obj = (np.array(v), f, g); return _obj
def human(male=.5, muscle=.5, weight=.5, race=(.5, .25, .25), height=1.78):
    """vertices in the rig frame, feet on y=0, plus joints: dict of positions"""
    v, f, g = base_obj(); v = v.copy(); n = len(v)
    for gn, gw in (('male', male), ('female', 1 - male)):
        if gw <= 0: continue
        for r, rw in zip(('caucasian', 'asian', 'african'), race): v += target(f'{r}-{gn}-young', n) * rw * gw
        mw = {'minmuscle': max(0, 1 - 2 * muscle), 'maxmuscle': max(0, 2 * muscle - 1)}; mw['averagemuscle'] = 1 - sum(mw.values())
        ww = {'minweight': max(0, 1 - 2 * weight), 'maxweight': max(0, 2 * weight - 1)}; ww['averageweight'] = 1 - sum(ww.values())
        for a, x in mw.items():
            for b, y in ww.items():
                if x * y > 0: v += target(f'universal-{gn}-young-{a}-{b}', n) * x * y * gw
    body = np.unique(np.concatenate([q for q, k in zip(f, g) if k == 'body'])); lo, hi = v[body, 1].min(), v[body, 1].max()
    v[:, 1] -= lo; v *= height / (hi - lo); v = np.stack([v[:, 2], v[:, 1], -v[:, 0]], 1)
    sk = json.load(open(f'{MH}/default.mhskel')); J = {}
    for b, d in sk['bones'].items():
        J[b] = v[sk['joints'][d['head']]].mean(0); J[b + '>'] = v[sk['joints'][d['tail']]].mean(0)
    return v, J
def mh_weights(n):
    w = json.load(open(f'{MH}/default_weights.mhw'))['weights']; return {k: (np.array([a for a, _ in x], int), np.array([b for _, b in x])) for k, x in w.items()}
def rotm(axis, ang):
    a = np.asarray(axis, float); a = a / np.linalg.norm(a); K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]]); return np.eye(3) + math.sin(ang) * K + (1 - math.cos(ang)) * K @ K
def aim(a, b):
    a = np.asarray(a, float) / np.linalg.norm(a); b = np.asarray(b, float) / np.linalg.norm(b); c = np.cross(a, b); s = np.linalg.norm(c)
    return np.eye(3) if s < 1e-9 else rotm(c, math.atan2(s, a @ b))

# ---------------------------------------------------------------- GLB (own writer: joints are plain translations, quantised attributes)
class Glb:
    def __init__(s): s.bin = bytearray(); s.views = []; s.acc = []; s.meshes = []; s.extras = {'images': {}}
    def view(s, b, stride=None, tgt=None):
        while len(s.bin) % 4: s.bin.append(0)
        d = {'buffer': 0, 'byteOffset': len(s.bin), 'byteLength': len(b)}
        if stride: d['byteStride'] = stride
        if tgt: d['target'] = tgt
        s.bin += b; s.views.append(d); return len(s.views) - 1
    def accessor(s, a, ctype, typ, norm=False, idx=False):
        a = np.ascontiguousarray(a); st = a.strides[0] if a.ndim > 1 else a.itemsize
        d = {'bufferView': s.view(a.tobytes(), None if idx else st, 34963 if idx else 34962), 'componentType': ctype, 'count': len(a), 'type': typ}
        if norm: d['normalized'] = True
        s.acc.append(d); return len(s.acc) - 1
    def pos(s, p, scale, n=None):
        q = np.zeros((len(p), 4), np.int16)
        if n is not None:                                                     # octahedral normal in the two padding bytes
            n = np.asarray(n, float); n = n / np.maximum(np.abs(n).sum(1, keepdims=True), 1e-9); o = n[:, :2].copy(); w = n[:, 2] < 0; o[w] = (1 - np.abs(n[w][:, 1::-1])) * np.where(n[w][:, :2] >= 0, 1, -1); q[:, 3] = np.round(o * 127).astype(np.int8).view(np.int16).ravel()
        q[:, :3] = np.round(np.clip(p / scale, -1, 1) * 32767); a = s.accessor(q, 5122, 'VEC3', True); s.acc[a]['min'] = q[:, :3].min(0).tolist(); s.acc[a]['max'] = q[:, :3].max(0).tolist(); return a
    def mesh(s, name, pos, nrm, tri, uv0=None, uv1=None, col=None, joints=None, weights=None, morph=None, scale=2.0, **extras):
        at = {'POSITION': s.pos(np.asarray(pos), scale, nrm)}
        if uv0 is not None: at['TEXCOORD_0'] = s.accessor(np.round(np.asarray(uv0) * 2048).astype(np.int16), 5122, 'VEC2')   # fabric tiles * 2048
        if uv1 is not None: at['TEXCOORD_1'] = s.accessor(np.round(np.clip(uv1, 0, 1) * 65535).astype(np.uint16), 5123, 'VEC2', True)
        if col is not None:
            c = np.asarray(col); c = np.concatenate([c, np.ones((len(c), 1))], 1) if c.shape[1] == 3 else c; at['COLOR_0'] = s.accessor(np.round(np.clip(c, 0, 1) * 255).astype(np.uint8), 5121, 'VEC4', True)
        if joints is not None: at['JOINTS_0'] = s.accessor(np.asarray(joints).astype(np.uint8), 5121, 'VEC4'); at['WEIGHTS_0'] = s.accessor(np.asarray(weights).astype(np.uint8), 5121, 'VEC4', True)
        if morph is not None: at['_MORPH'] = s.pos(np.asarray(morph), scale)
        idx = s.accessor(np.asarray(tri).ravel().astype(np.uint16), 5123, 'SCALAR', idx=True)
        s.meshes.append({'name': name, 'extras': {'scale': scale, **extras}, 'primitives': [{'attributes': at, 'indices': idx, 'mode': 4}]}); print(f'  glb {name}: {len(pos)} v {len(tri)} t')
    def image(s, name, data): s.extras['images'][name] = s.view(data)
    def write(s, path):
        j = {'asset': {'version': '2.0', 'generator': 'assembly-row rider pipeline'}, 'extensionsUsed': ['KHR_mesh_quantization'], 'extensionsRequired': ['KHR_mesh_quantization'], 'scene': 0,
             'scenes': [{'nodes': list(range(len(s.meshes)))}], 'nodes': [{'name': m['name'], 'mesh': i, 'scale': [m['extras']['scale']] * 3} for i, m in enumerate(s.meshes)], 'meshes': s.meshes, 'accessors': s.acc, 'bufferViews': s.views, 'extras': s.extras}
        while len(s.bin) % 4: s.bin.append(0)
        j['buffers'] = [{'byteLength': len(s.bin)}]; t = json.dumps(j, separators=(',', ':')).encode(); t += b' ' * (-len(t) % 4)
        open(path, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(t) + len(s.bin)) + struct.pack('<II', len(t), 0x4E4F534A) + t + struct.pack('<II', len(s.bin), 0x004E4942) + bytes(s.bin)); print(path, os.path.getsize(path) // 1024, 'kB')
def quant_weights(W):
    """dense (n, bones) -> 4 joints + uint8 weights summing to 255"""
    j = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, j, 1); w = w / w.sum(1, keepdims=True); q = np.floor(w * 255).astype(int); q[:, 0] += 255 - q.sum(1); j = np.where(q > 0, j, 0); return j, q

def static_ao(v, n, occ, dist=.12, rays=40):
    i = np.arange(rays) + .5; ph = np.arccos(1 - 2 * i / rays); th = math.pi * (1 + 5 ** .5) * i; D = np.stack([np.sin(ph) * np.cos(th), np.cos(ph), np.sin(ph) * np.sin(th)], 1); out = np.ones(len(v))
    for k in range(len(v)):
        dd = D[D @ n[k] > .1]; w = dd @ n[k]; h = np.array([any(t.ray_cast(Vector(v[k] + n[k] * .002), Vector(q), dist)[0] is not None for t in occ) for q in dd]); out[k] = 1 - (h * w).sum() / w.sum()
    return out
def finish(v, f, target, disp=None, relaxn=3, mixn=.6, crisp=False):
    """implicit mesh -> decimated mesh with normals taken from the high mesh: returns v, n, tris, nearest high index"""
    f = np.asarray(f); u = np.unique(f); mp = np.zeros(len(v), int); mp[u] = np.arange(len(u)); v = np.asarray(v, float)[u]; f = mp[f]; o = obj('hi', v, f); setverts(o, laplace(v, edges(o), relaxn, .45))
    if disp is not None: N = laplace(normals(o), edges(o), 2, .5); N /= np.linalg.norm(N, axis=1)[:, None]; setverts(o, verts(o) + N * disp(verts(o))[:, None])
    hv = verts(o); hn = normals(o); lo = obj('lo', hv, f); decimate(lo, target); mod(lo, 'TRIANGULATE'); apply(lo); lv = verts(lo); lt = tris(lo); t = KDTree(len(hv))
    for i, p in enumerate(hv): t.insert(Vector(p), i)
    t.balance(); i = np.array([t.find(Vector(p))[1] for p in lv]); n = hn[i] * mixn + normals(lo) * (1 - mixn); n /= np.linalg.norm(n, axis=1)[:, None]; bpy.data.objects.remove(o); bpy.data.objects.remove(lo); return lv, n, lt, i
def ao_of(v, n, t, others=(), dist=.18, rays=32): return static_ao(v, n, [BVHTree.FromPolygons([tuple(p) for p in v], np.asarray(t).tolist()), *others], dist, rays)

# ---------------------------------------------------------------- clay preview (Cycles, CPU)
def preview(objs, path, views, size=(420, 620), samples=12, colors=None):
    """views: list of (camera direction, target, width in metres); images are tiled left to right"""
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = samples; sc.cycles.use_denoising = False; sc.view_settings.view_transform = 'Standard'
    sc.render.resolution_x, sc.render.resolution_y = size; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.compression = 15
    keep = {o: o.hide_render for o in bpy.data.objects}; tmp = []
    for o in bpy.data.objects: o.hide_render = o not in objs
    for k, o in enumerate(objs):
        if colors or not o.data.materials:
            m = bpy.data.materials.new('clay'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*(colors[k] if colors else (.55, .55, .55)), 1); b.inputs['Roughness'].default_value = .7
            o.data.materials.clear(); o.data.materials.append(m); tmp.append((o, m))
    w = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.6, .7, .85, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .55; sc.world = w
    ld = bpy.data.lights.new('s', 'SUN'); ld.energy = 3; ld.angle = .1; lo = bpy.data.objects.new('s', ld); sc.collection.objects.link(lo)
    cd = bpy.data.cameras.new('c'); cd.type = 'ORTHO'; co = bpy.data.objects.new('c', cd); sc.collection.objects.link(co); sc.camera = co; files = []
    for i, (d, t, wid) in enumerate(views):
        d = Vector(d).normalized(); z = d; x = Vector((0, 1, 0)).cross(z).normalized(); y = z.cross(x); from mathutils import Matrix
        R = Matrix((x, y, z)).transposed(); co.matrix_world = Matrix.Translation(Vector(t) + d * 6) @ R.to_4x4(); cd.ortho_scale = wid * max(1, size[1] / size[0])
        L = (d * .6 + y * .9 - x * .8).normalized(); lx = Vector((0, 1, .01)).cross(L).normalized(); lo.matrix_world = Matrix((lx, L.cross(lx), L)).transposed().to_4x4()
        sc.render.filepath = f'{WORK}/_v{i}.png'; bpy.ops.render.render(write_still=True); files.append(sc.render.filepath)
    os.system('convert ' + ' '.join(files) + f' +append -quality 90 {path}')
    for o, m in tmp: o.data.materials.clear(); bpy.data.materials.remove(m)
    for o, h in keep.items(): o.hide_render = h
    bpy.data.objects.remove(lo); bpy.data.objects.remove(co)
BODYVIEWS = [((1, .15, -.35), (0, .85, 0), 1.25), ((-1, .3, .5), (0, .85, 0), 1.25), ((0, .1, 1), (0, .85, 0), 1.25)]
