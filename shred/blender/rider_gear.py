"""Stage 6: the riding pack, the light crew / far bodies cut from the finished rider (they keep its baked folds), uniform gear, skis, rescue sled.
Reads assets/rider.glb and WORK/parts.npy, writes assets/rider-gear.glb. Vertex colour = (shade, zone / 16, sway, 1)."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rider_lib import *
import rider_cloth as rc
J = rc.J; NB = len(BONES); HERE = os.path.dirname(os.path.abspath(__file__)); reset(); F3 = lambda *a: np.array(a, float)
st = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); nrmz = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
SKIN, JKT, PNT, BOOT, GLOVE, HAT, HAT2, LENS, STRAP, WEB, METAL, GLOW, GEAR, ACC, LOOSE, BUCK = range(16)
# ---------------------------------------------------------------- read the finished rider
raw = open(HERE + '/../assets/rider.glb', 'rb').read(); jl = struct.unpack('<I', raw[12:16])[0]; js = json.loads(raw[20:20 + jl]); off = 28 + jl
def acc(i, raw_ints=False):
    a = js['accessors'][i]; v = js['bufferViews'][a['bufferView']]; n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]; dt = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16}[a['componentType']]
    st_ = v.get('byteStride', dt().itemsize * n); b = np.frombuffer(raw, np.uint8, v['byteLength'], off + v['byteOffset']); return np.ascontiguousarray(b.reshape(a['count'], -1)[:, :dt().itemsize * n]).view(dt).reshape(a['count'], n)
M = {m['name']: m for m in js['meshes']}
def src(name):
    m = M[name]; p = m['primitives'][0]; at = p['attributes']; s = m['extras']['scale']; q = acc(at['POSITION']); r = dict(q=q, v=q / 32767 * s, t=acc(p['indices']).reshape(-1, 3).astype(int), rng=m['extras'].get('ranges'))
    if 'TEXCOORD_1' in at: r['uv'] = acc(at['TEXCOORD_1']) / 65535
    if 'COLOR_0' in at: r['c'] = acc(at['COLOR_0']) / 255
    if 'JOINTS_0' in at:
        W = np.zeros((len(q), NB)); jj = acc(at['JOINTS_0']); ww = acc(at['WEIGHTS_0']) / 255
        for k in range(4): np.add.at(W, (np.arange(len(q)), jj[:, k].astype(int)), ww[:, k])
        r['W'] = W
    return r
def kd(v):
    t = KDTree(len(v))
    for i, p in enumerate(v): t.insert(Vector(p), i)
    t.balance(); return t
near = lambda t, v: np.array([t.find(Vector(p))[1] for p in v])
def cut(name, target, part=None, zone=0, off_=None, atlas=True):
    """decimated copy of a rider mesh, atlas uv kept"""
    s = src(name); s.pop('uv', 0) if not atlas else 0; t = s['t'] if part is None else np.concatenate([s['t'][s['rng'][k][0] // 3:(s['rng'][k][0] + s['rng'][k][1]) // 3] for k in part])
    u, first, inv = np.unique(s['q'], axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); tw = inv[t]; ok = (tw[:, 0] != tw[:, 1]) & (tw[:, 1] != tw[:, 2]) & (tw[:, 0] != tw[:, 2]); tw, t = tw[ok], t[ok]
    if name == 'boots': low = s['v'][first][tw][:, :, 1].min(1) < .215; tw, t = tw[low], t[low]
    used = np.unique(tw); mp = -np.ones(len(u), int); mp[used] = np.arange(len(used)); V0 = s['v'][first][used]; o = obj('c', V0, mp[tw])
    n0 = normals(o)
    if name == 'pants': V0 = V0 + n0 * (.012 * st(.46, .34, V0[:, 1]))[:, None]; setverts(o, V0)
    if 'uv' in s:
        l = o.data.uv_layers.new(name='bake'); lv = np.empty(len(o.data.loops), np.int32); o.data.loops.foreach_get('vertex_index', lv); l.data.foreach_set('uv', s['uv'][t].astype(F).ravel())
    decimate(o, target); mod(o, 'TRIANGULATE'); apply(o); v = verts(o); tr = np.empty(len(o.data.loops), np.int32); o.data.loops.foreach_get('vertex_index', tr); tr = tr.reshape(-1, 3); i = near(kd(V0), v); src_i = first[used][i]; n = nrmz(n0[i] * .5 + normals(o) * .5)
    if 'uv' in s: uv = np.empty(len(o.data.loops) * 2, F); o.data.uv_layers['bake'].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2)
    else: uv = np.tile(FLAT, (len(tr) * 3, 1))
    sh = s['c'][src_i, 0] if 'c' in s else np.ones(len(v)); W = s['W'][src_i] if 'W' in s else None; bpy.data.objects.remove(o)
    k = np.concatenate([tr.reshape(-1, 1), np.round(uv * 8192)], 1).astype(np.int64); _, f, iv = np.unique(k, axis=0, return_index=True, return_inverse=True); vi = tr.ravel()[f]; P_ = v[vi] + (0 if off_ is None else off_)
    return dict(v=P_, n=n[vi], t=iv.reshape(-1, 3), uv=uv[f], sh=sh[vi], z=np.full(len(vi), zone), W=W[vi] if W is not None else None, sw=np.zeros(len(vi)))
# a texel where the atlas is empty: flat normal, no occlusion
im = np.load(WORK + '/bake.npy', mmap_mode='r'); a = np.asarray(im[0][::8, ::8]); b_ = np.asarray(im[1][::8, ::8, 0]); H_ = a.shape[0]; ok = (np.abs(a[..., 0] - .5) < .01) & (np.abs(a[..., 1] - .5) < .01) & (b_ > .99); d_ = ok.astype(int)
for _ in range(14): d_[1:-1, 1:-1] = np.where(ok[1:-1, 1:-1], np.minimum.reduce([d_[:-2, 1:-1], d_[2:, 1:-1], d_[1:-1, :-2], d_[1:-1, 2:]]) + 1, 0)
y, x = np.unravel_index(d_[20:-20, 20:-20].argmax(), d_[20:-20, 20:-20].shape); FLAT = np.array([(x + 20.5) / H_, (y + 20.5) / H_]); print('flat texel', FLAT, d_.max())
# ---------------------------------------------------------------- builders: every part is dict(v n t uv sh z W sw)
def part(v, n, t, zone, W, sh=None, sw=None, occ=True):
    v = np.asarray(v, float); t = np.asarray(t); n = np.asarray(n, float)
    if sh is None: sh = .38 + .62 * ao_of(v, n, t, (JB,) if occ else (), .10, 24)
    if isinstance(W, str): q = np.zeros((len(v), NB)); q[:, B[W]] = 1; W = q
    sh = np.nan_to_num(np.asarray(sh, float), nan=.8); sh = sh if len(sh) == len(v) else np.full(len(v), sh[0]); assert sw is None or len(sw) == len(v)
    return dict(v=v, n=n, t=t, uv=np.tile(FLAT, (len(v), 1)), sh=sh, z=np.broadcast_to(zone, len(v)).copy(), W=W, sw=np.zeros(len(v)) if sw is None else np.asarray(sw, float))
def blob(fn, lo, hi, target, zone, W, h=.006, disp=None, relaxn=2, **kw): v, f = nets(fn, lo, hi, h); lv, n, t, i = finish(v, f, target, disp, relaxn, .7); return part(lv, n, t, zone, W(lv) if callable(W) else W, **kw)
def join(ps):
    o = 0; T = []
    for p in ps: T.append(p['t'] + o); o += len(p['v'])
    r = {k: np.concatenate([p[k] for p in ps]) for k in ('v', 'n', 'uv', 'sh', 'z', 'sw') }; r['W'] = np.concatenate([p['W'] for p in ps]) if ps[0]['W'] is not None else None; r['t'] = np.concatenate(T); return r
js0 = src('jacket'); jr = js0['rng']; JT = js0['t'][:jr['jacket0'][1] // 3]; ju, jf, ji = np.unique(js0['q'], axis=0, return_index=True, return_inverse=True); JV = js0['v'][jf]; JTRI = ji.ravel()[JT]; JB = BVHTree.FromPolygons([tuple(p) for p in JV], JTRI.tolist()); JW = js0['W'][jf]; JKD = kd(JV)
def jweights(v, k=6, hem=False):
    W = np.zeros((len(v), NB))
    for i, p in enumerate(v):
        for _, j, d in JKD.find_n(Vector(p), k): W[i] += JW[j] / (d + .01)
    if hem: return W / W.sum(1, keepdims=True)
    drop = [B[b] for b in ('ulegL', 'ulegR', 'tail', 'larmL', 'larmR', 'neck')]; W[:, B['chest']] += W[:, B['neck']]; W[:, B['hips']] += W[:, B['tail']]; W[:, drop] = 0; return W / W.sum(1, keepdims=True)
def onjacket(p, lift):
    """nearest jacket point, pushed out"""
    q, n, i, d = JB.find_nearest(Vector(p)); q = np.array(q); n = np.array(n); ax = q - F3(np.interp(q[1], rc.JP[:, 0], rc.JP[:, 1]), q[1], 0); n = n if n @ ax > 0 else -n; return q + n * lift, n
def spline(pts, n):
    p = np.asarray(pts, float); p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); o = []
    for u in np.linspace(0, len(pts) - 1 - 1e-6, n): i = int(u); t = u - i; a, b, c, e = p[i:i + 4]; o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - e) * t * t + (3 * b - a - 3 * c + e) * t ** 3))
    return np.array(o)
def ribbon(path, out, w, th, zone, W, sw=None, sh=None, wfn=None):
    """flat webbing: three faces per step"""
    path = np.asarray(path, float); m = len(path); T = nrmz(np.gradient(path, axis=0)); out = np.broadcast_to(np.asarray(out, float), (m, 3)); S = nrmz(np.cross(T, out)); N = np.cross(S, T); v, n = [], []; ww = np.broadcast_to(w, m)
    for i in range(m):
        for a, b in ((-1, 0), (-.82, 1), (.82, 1), (1, 0)): v.append(path[i] + S[i] * a * ww[i] / 2 + N[i] * b * th); n.append(N[i] * (1 if b else .35) + S[i] * a * (.35 if b else 1))
    t = [q for i in range(m - 1) for k in range(3) for q in ([i * 4 + k, i * 4 + k + 1, i * 4 + k + 5], [i * 4 + k, i * 4 + k + 5, i * 4 + k + 4])]; v = np.array(v); t = np.array(t); n = nrmz(np.array(n)); g = np.cross(v[t[4, 1]] - v[t[4, 0]], v[t[4, 2]] - v[t[4, 0]])
    if g @ n[t[4, 0]] < 0: t = t[:, ::-1]
    return part(v, n, t, zone, W(v) if callable(W) else W, sh=sh, sw=None if sw is None else np.repeat(sw, 4))
def two_sided(p): q = {k: v.copy() for k, v in p.items()}; q['t'] = q['t'][:, ::-1]; q['n'] = -q['n']; return join([p, q])
def box(c, half, R, zone, W, r=.25, **kw):
    """chamfered block, 44 triangles or fewer"""
    half = np.asarray(half, float); vs = []; e = half * (1 - r); 
    for s in np.array(np.meshgrid([-1, 1], [-1, 1], [-1, 1], indexing='ij')).reshape(3, -1).T:
        for a in range(3): p = s * e; p[a] = s[a] * half[a]; vs.append(p)
    import bmesh; bm = bmesh.new(); [bm.verts.new(p) for p in vs]; bmesh.ops.convex_hull(bm, input=bm.verts); bmesh.ops.triangulate(bm, faces=bm.faces); bm.verts.ensure_lookup_table(); bm.verts.index_update(); v = np.array([x.co[:] for x in bm.verts]); t = np.array([[x.index for x in f.verts] for f in bm.faces]); bm.free()
    n = np.zeros_like(v); 
    for q in t:
        g = np.cross(v[q[1]] - v[q[0]], v[q[2]] - v[q[0]]); g = g if g @ v[q].mean(0) > 0 else -g; n[q] += g
    fl = np.array([np.cross(v[q[1]] - v[q[0]], v[q[2]] - v[q[0]]) @ v[q].mean(0) < 0 for q in t]); t[fl] = t[fl][:, ::-1]; R = np.eye(3) if R is None else R; return part(v @ R.T + c, nrmz(n) @ R.T, t, zone, W, **kw)
def tube(path, rad, nseg, zone, W, **kw):
    path = np.asarray(path, float); T = nrmz(np.gradient(path, axis=0)); N = np.cross(T[0], F3(.3, .2, .9)); v, n = [], []; rad = np.broadcast_to(rad, len(path)); 
    for i in range(len(path)):
        N = nrmz(N - T[i] * (N @ T[i])); C = np.cross(T[i], N)
        for k in range(nseg): a = 2 * math.pi * k / nseg; d = N * math.cos(a) + C * math.sin(a); v.append(path[i] + d * rad[i]); n.append(d)
    t = [q for i in range(len(path) - 1) for k in range(nseg) for q in ([i * nseg + k, i * nseg + (k + 1) % nseg, (i + 1) * nseg + (k + 1) % nseg], [i * nseg + k, (i + 1) * nseg + (k + 1) % nseg, (i + 1) * nseg + k])]
    for e, r in ((0, 1), (len(path) - 1, 0)): c = len(v); v.append(path[e]); n.append(T[e] * (-1 if r else 1)); t += [[c, e * nseg + (k + r) % nseg, e * nseg + (k + 1 - r) % nseg] for k in range(nseg)]
    return part(v, n, t, zone, W, **kw)
def lathe(prof, seg, c, zone, W, sq=(1, 1), **kw):
    """profile (r, y) turned about y at c"""
    v, n = [], []; pr = np.asarray(prof, float); d = np.gradient(pr, axis=0); m = len(pr)
    for i in range(m):
        for k in range(seg): a = 2 * math.pi * k / seg; v.append(c + F3(pr[i, 0] * math.cos(a) * sq[0], pr[i, 1], pr[i, 0] * math.sin(a) * sq[1])); n.append(F3(d[i, 1] * math.cos(a), -d[i, 0], d[i, 1] * math.sin(a)))
    t = [q for i in range(m - 1) for k in range(seg) for q in ([i * seg + k, (i + 1) * seg + (k + 1) % seg, i * seg + (k + 1) % seg], [i * seg + k, (i + 1) * seg + k, (i + 1) * seg + (k + 1) % seg])]; v = np.array(v); n = nrmz(np.array(n)); t = np.array(t); g = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); 
    if (g * n[t].mean(1)).sum() < 0: t = t[:, ::-1]
    return part(v, n, t, zone, W, **kw)
G = Glb()
def emit(name, items, rigid=False, scale=2.0):
    """items: {range name: part}"""
    pos, rg, c = [], {}, 0
    for k, p in items.items(): rg[k] = [c * 3, len(p['t']) * 3]; c += len(p['t'])
    a = join(list(items.values())); col = np.stack([a['sh'], a['z'] / 16, a['sw'], np.ones(len(a['v']))], 1); jq, wq = (None, None) if rigid else quant_weights(a['W']); G.mesh(name, a['v'], a['n'], a['t'], None, None if rigid else a['uv'], col, jq, wq, None, scale, ranges=rg); return a
# ================================================================ the riding pack
def pack():
    up = nrmz(F3(.150, .985, 0)); out = F3(-up[1], up[0], 0); R = np.stack([out, up, np.cross(out, up)], 1); c = F3(-.197, 1.090, 0) + out * .052; L = lambda P: (P - c.astype(F)) @ R.astype(F); ps = []
    def Wp(v): k = st(1.02, .92, v[:, 1]) * .35; W = np.zeros((len(v), NB)); W[:, B['chest']] = 1 - k; W[:, B['spine']] = k; return W
    def bag(P):
        q = L(P); y = q[..., 1]; k = 1 - .22 * st(.02, .24, y) - .06 * st(-.1, -.24, y); d = 1 - .30 * st(.0, .23, y); return rbox(np.stack([(q[..., 0] + .055) / d - .055, y, q[..., 2] / k], -1), (0, 0, 0), (.060, .215, .132), .052)
    def bagd(P):
        q = L(P); y, z = q[:, 1], np.abs(q[:, 2]); h = fbm(P * 30, 3) * .0022; h -= .0055 * np.exp(-((y - .118 - .012 * np.cos(z * 14)) / .0035) ** 2) * (q[:, 0] > -.03); h += .0030 * np.exp(-((z - .118) / .004) ** 2); return h - .005 * np.exp(-((y + .16) / .006) ** 2)
    ps.append(blob(bag, c - .30, c + .30, 430, ACC * 0 + GEAR, Wp, .0055, bagd))
    pk = lambda P: rbox(np.stack([L(P)[..., 0], L(P)[..., 1], L(P)[..., 2] / (1 - .18 * st(-.05, .1, L(P)[..., 1]))], -1), (.058, -.052, 0), (.030, .112, .098), .028)
    ps.append(blob(pk, c - .28, c + .28, 210, ACC, Wp, .005, lambda P: fbm(P * 34, 3) * .002 - .005 * np.exp(-((L(P)[:, 1] - .028) / .003) ** 2)))
    w = lambda o, u, z: c + R @ F3(o, u, z)
    # carry straps, compression straps, loop, buckles
    q = join(ps); HB_ = BVHTree.FromPolygons([tuple(p) for p in q['v']], q['t'].tolist())
    def on(u, z, lift, d=out):
        h = HB_.ray_cast(Vector(w(0, u, z) + d * .3), Vector(-d)); return np.array(h[0]) + d * lift if h[0] is not None else w(.03, u, z)
    for z in (-.070, .070): k_ = [.200, .175, .135, .09, .055, .025, -.05, -.12, -.155, -.180, -.204]; ps.append(ribbon([on(u, z * (.86 if u > .1 else .93 if u > .06 else 1), -.004 if abs(u) > .19 else .0025) for u in k_], [out + up * (.8 if u > .19 else .3 if u > .12 else -.8 if u < -.19 else 0) for u in k_], .017, .004, WEB, Wp)); ps.append(box(on(.075, z * .95, .006), (.007, .015, .013), R, BUCK, 'chest', sh=np.full(24, .9)))
    for u, s in ((.075, 1), (.075, -1), (-.125, 1), (-.125, -1)):
        ds = [(nrmz(F3(0, 0, s) * a + out * (1 - a)), o) for a, o in ((1., -.035), (1., .0), (.75, .02), (.5, .03), (.25, .04))]; pts = []
        for dd, o in ds: h = HB_.ray_cast(Vector(w(o, u, 0) + dd * .4), Vector(-dd)); pts.append(np.array(h[0]) + dd * .002)
        ps.append(ribbon(pts, [q_[0] for q_ in ds], .013, .003, WEB, Wp))
    ps.append(ribbon([w(-.035, .200, -.022), w(-.03, .236, -.016), w(-.03, .243, 0), w(-.03, .236, .016), w(-.035, .200, .022)], [F3(0, .3, -1), F3(0, 1, -.5), F3(0, 1, 0), F3(0, 1, .5), F3(0, .3, 1)], .018, .004, WEB, Wp))
    ps.append(ribbon([w(.030, .1225, -.06), w(.036, .122, 0), w(.030, .1225, .06)], up * .4 + out, .005, .003, STRAP, Wp))
    # shoulder straps, laid on the jacket
    for s in (-1, 1):
        wp = [(-.215, 1.255, .062), (-.150, 1.345, .078), (-.065, 1.39, .096), (.035, 1.36, .112), (.100, 1.28, .118), (.122, 1.19, .125), (.105, 1.09, .140), (.05, 1.02, .172), (-.05, .985, .205), (-.15, .97, .185), (-.225, .955, .125)]
        p = spline([F3(a, b, z * s) for a, b, z in wp], 25); q, n = zip(*[onjacket(a, .005) for a in p]); q, n = np.array(q), np.array(n); e = np.arange(25); 
        for _ in range(3): q[1:-1] = (q[:-2] + 2 * q[1:-1] + q[2:]) / 4; n[1:-1] = (n[:-2] + n[1:-1] * 2 + n[2:]) / 4
        q[0] = w(-.05, .165, .060 * s); q[-1] = w(-.03, -.17, .118 * s); n = nrmz(n); q += n * .004; m = 15
        ps.append(ribbon(q[:m + 1], n[:m + 1], np.interp(e[:m + 1], [0, 3, 12, 15], [.045, .056, .052, .036]), .013, GEAR, jweights)); ps.append(ribbon(q[m:], n[m:], .019, .004, WEB, jweights)); ps.append(box(q[m] + n[m] * .010, (.016, .010, .006), np.stack([nrmz(np.cross(q[m + 1] - q[m - 1], n[m])), nrmz(q[m + 1] - q[m - 1]), n[m]], 1), BUCK, jweights(q[m:m + 1]).repeat(24, 0), sh=np.full(24, .9)))
        a0 = q[m] + n[m] * .008; u = np.linspace(0, 1, 5); wt = jweights(a0[None]).repeat(20, 0); ps.append(two_sided(ribbon(a0 + F3(.012, -.125, .010 * s) * u[:, None], F3(1, 0, .4 * s), .015, .0015, WEB, wt, sw=u ** 1.3, sh=np.full(20, .9))))
        # adjuster tails at the bottom corners, the right one long and bright
        L_ = .20 if s > 0 else .13; a0 = w(.0, -.175, .120 * s); u = np.linspace(0, 1, 6); ps.append(two_sided(ribbon(a0 + (F3(-.02, -L_, .012 * s) * u[:, None]), F3(-.6, 0, 1. * s), .017, .0015, LOOSE if s > 0 else WEB, 'spine', sw=u ** 1.2, sh=np.full(24, .95))))
    # chest strap and hip belt
    p = np.array([F3(.12, 1.215, z) for z in np.linspace(-.118, .118, 9)]); q, n = map(np.array, zip(*[onjacket(a, .011) for a in p])); ps.append(ribbon(q, n, .016, .003, WEB, jweights)); i = 4; ps.append(box(q[i] + n[i] * .006, (.011, .007, .019), None, BUCK, 'chest', sh=np.full(24, .95)))
    a = np.linspace(math.radians(118), -math.radians(118), 23); p = [F3(-.07 + .2 * math.cos(x), .935 - .015 * math.cos(x), .26 * math.sin(x)) for x in a]; q, n = map(np.array, zip(*[onjacket(x, .007) for x in p])); q[1:-1] = (q[:-2] + 2 * q[1:-1] + q[2:]) / 4; pad = np.interp(np.abs(a), [0, 1.1, 1.35, 2.1], [.021, .021, .058, .062]); ps.append(ribbon(q, n, pad, .007, GEAR, lambda v: jweights(v, 6, True))); ps.append(box(q[11] + n[11] * .010, (.009, .014, .024), None, BUCK, 'hips', sh=np.full(24, .95)))
    u = np.linspace(0, 1, 6); a0 = q[12] + n[12] * .010; ps.append(two_sided(ribbon(a0 + F3(.02, -.17, .05) * u[:, None], F3(1, 0, .2), .019, .0015, LOOSE, 'hips', sw=u ** 1.2, sh=np.full(24, .95)))); return join(ps)
PK = pack(); emit('pack', {'pack': PK}); print('pack tris', len(PK['t']))
# ================================================================ crew bodies
hb = J['head']; HC = F3(.078, 1.565, 0)
def body(t, atlas=True):
    it = {}
    for k, n, pt, z, tg in (('jacket', 'jacket', ['jacket0', 'jacket1', 'jacket2'], JKT, t[0]), ('hood', 'jacket', ['hood3'], JKT, t[1]), ('pants', 'pants', None, PNT, t[2]), ('boots', 'boots', None, BOOT, t[3]), ('gloves', 'gloves', None, GLOVE, t[4]), ('head', 'head', None, SKIN, t[5])): it[k] = cut(n, tg, pt, z, None, atlas and k in ('jacket', 'hood', 'pants'))
    return it
def rig1(p, bone): W = np.zeros((len(p['v']), NB)); W[:, B[bone]] = 1; p['W'] = W; return p
def headgear(k):
    it = {}; h = lambda n, tg, z: rig1(cut(n, int(tg * k), None, z, hb), 'head')
    it['goggles'] = join([h('lens', 150, LENS), h('gogframe', 170, STRAP), h('strap', 110, STRAP)]); it['helmet'] = join([h('helmet_a', 430, HAT), h('helmet_b', 120, HAT2)]); it['beanie'] = join([h('beanie_a', 250, HAT), h('beanie_b', 180, HAT2)]); it['cap'] = join([h('cap_a', 260, HAT), h('cap_b', 260, HAT)]); return it
def crew():
    it = body((2100, 300, 1250, 480, 540, 700)); it.update(headgear(1)); c0 = F3(.062, 0, 0)
    # flat-brimmed hat over a knitted band
    hc_ = F3(.058, 1.735, 0); fl = [lathe(q, 20, hc_, z, 'head', (1.02, .96), occ=False) for q, z in (([(.0, .0), (.030, .004), (.062, .006), (.088, -.004), (.100, -.030), (.105, -.060)], HAT), ([(.1052, -.058), (.1085, -.061), (.111, -.090)], HAT2), ([(.106, -.088), (.150, -.094), (.196, -.090), (.202, -.094), (.196, -.098), (.150, -.101), (.100, -.100)], HAT))]
    for q in fl: r = np.hypot(q['v'][:, 0] - .058, q['v'][:, 2]); a = np.arctan2(q['v'][:, 2], q['v'][:, 0] - .058); q['v'][:, 1] -= .018 * (q['v'][:, 1] > 1.70) * np.abs(np.cos(1.5 * a)) * np.clip(r / .08, 0, 1); q['v'][:, 1] += .012 * (r > .13) * np.cos(a) ** 2
    fh = join(fl); it['flathat'] = fh; it['earband'] = rig1(cut('beanie_b', 180, None, HAT2, hb), 'head')
    # armoured helmet: visor shell and jaw
    def patch(a0, a1, e0, e1, R, na, ne, zone, c=HC): 
        v = []; 
        for i in range(ne + 1):
            for k in range(na + 1): a = a0 + (a1 - a0) * k / na; e = e0 + (e1 - e0) * i / ne; v.append(c + F3(math.cos(e) * math.cos(a), math.sin(e), math.cos(e) * math.sin(a)) * R)
        v = np.array(v); n = nrmz((v - c) / np.array(R) ** 2); t = np.array([q for i in range(ne) for k in range(na) for q in ([i * (na + 1) + k, (i + 1) * (na + 1) + k, (i + 1) * (na + 1) + k + 1], [i * (na + 1) + k, (i + 1) * (na + 1) + k + 1, i * (na + 1) + k + 1])]); g = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); t = t if (g * n[t[:, 0]]).sum() > 0 else t[:, ::-1]; return part(v, n, t, zone, 'head', sh=np.full(len(v), .95))
    it['visor'] = join([patch(-1.42, 1.42, -.66, .42, (.142, .172, .122), 14, 6, LENS), patch(-1.5, 1.5, -.80, -.60, (.146, .176, .127), 12, 1, HAT2), patch(-1.45, 1.45, -.625, -.585, (.1485, .1785, .1295), 12, 1, GLOW)])
    # armour: chest and back plate from the jacket's own surface, shoulders, forearms, knees
    def plate(y0, y1, zw, front, lift, tg=130):
        def fn(P):
            y = P[..., 1]; q = np.clip((y - y0) / (y1 - y0), 0, 1); f = rc.loft(P, rc.JP) - lift; f = np.maximum(f, -rc.loft(P, rc.JP) - .01); f = smax(f, np.abs(P[..., 2]) - zw * (1 - .16 * np.abs(q * 2 - 1.1)), .012); f = smax(f, np.maximum(y0 - y, y - y1), .012); return smax(f, (P[..., 0] - (-.04)) * (-1 if front else 1) + .03, .006)
        return blob(fn, F3(-.32, y0 - .03, -.27), F3(.22, y1 + .03, .27), tg, GEAR, jweights, .0085)
    ar = [plate(.99, 1.315, .150, True, .034), plate(.97, 1.31, .150, False, .022)]
    for s in 'LR':
        ua, la, ha = J['uarm' + s], J['larm' + s], J['hand' + s]; ax = nrmz(la - ua); e = ua + ax * .03 + F3(-.005, .028, 0); ar.append(blob(lambda P: smax(ellipsoid(P, e, (.110, .078, .108)), -ellipsoid(P, e - F3(0, .035, 0), (.102, .07, .100)), .006), e - .14, e + .14, 90, GEAR, 'uarm' + s, .008)); fx = nrmz(ha - la); m = la + fx * .14; o = nrmz(np.cross(fx, F3(0, 1, 0))) * (1 if s == 'L' else -1) * -1
        ar.append(blob(lambda P: smax(smax(smax(cone(P, la + fx * .03, ha - fx * .02, .094, .080), -cone(P, la, ha, .078, .066), .004), -plane(P, m, -o * 0 + F3(-.5, .5, (-1 if s == 'L' else 1) * .7)), .004), np.maximum(plane(P, la + fx * .04, -fx), plane(P, ha - fx * .04, fx)), .004), m - .17, m + .17, 70, GEAR, 'larm' + s, .008))
        k = J['lleg' + s]; ar.append(blob(lambda P: smax(ellipsoid(P, k + F3(.030, .0, 0), (.080, .115, .088)), -(P[..., 0] - k[0] - .030), .01), k - .16, k + .16, 80, GEAR, 'lleg' + s, .008))
    it['armor'] = join(ar)
    # waist pack with a first-aid pouch, radio on the chest, belt
    a = np.linspace(-math.pi, math.pi, 29); q, n = map(np.array, zip(*[onjacket(F3(-.07 + .3 * math.cos(x), .905 - .01 * math.cos(x), .34 * math.sin(x)), .006) for x in a])); q[1:-1] = (q[:-2] + 2 * q[1:-1] + q[2:]) / 4; q[0] = q[-1] = (q[1] + q[-2]) / 2; belt = ribbon(q, n, .040, .006, WEB, lambda v: jweights(v, 6, True)); wb = q[0]
    it['belt'] = join([belt, box(q[14] + n[14] * .008, (.007, .020, .026), None, METAL, 'hips', sh=np.full(24, .95)), blob(lambda P: rbox(P, wb + F3(-.045, .005, 0), (.050, .070, .118), .030), wb - .2, wb + .17, 120, GEAR, 'hips', .008)])
    r0, rn = onjacket(F3(.12, 1.255, -.085), .018); it['radio'] = join([box(r0, (.014, .038, .022), None, WEB, 'chest', sh=np.full(24, .9)), tube([r0 + F3(0, .03, .012), r0 + F3(.004, .115, .012)], .0045, 5, WEB, 'chest', sh=np.full(11, .9)), box(r0 + F3(.015, .012, 0), (.003, .009, .012), None, GLOW, 'chest', sh=np.full(24, 1.)), ribbon(spline([r0 + F3(0, .03, 0), r0 + F3(-.05, .10, .0), F3(-.05, 1.41, -.10)], 6), nrmz(F3(.6, .7, -.2)), .013, .003, WEB, 'chest')])
    # the medic's big pack: the riding pack's silhouette grown by a third
    up = nrmz(F3(.150, .985, 0)); out = F3(-up[1], up[0], 0); R = np.stack([out, up, np.cross(out, up)], 1); c = F3(-.197, 1.11, 0) + out * .078; L = lambda P: (P - c.astype(F)) @ R.astype(F)
    def Wp(v): W = np.zeros((len(v), NB)); W[:, B['chest']] = 1; return W
    mp = [blob(lambda P: rbox(L(P), (0, 0, 0), (.088, .255, .155), .050), c - .36, c + .36, 240, GEAR, Wp, .008, lambda P: -.006 * np.exp(-((L(P)[:, 1] - .13) / .005) ** 2) + fbm(P * 25, 2) * .002)]
    keep = np.isin(PK['z'], (GEAR, WEB, BUCK)) & (PK['v'][:, 0] > -.215) & (PK['sw'] == 0); fk = keep[PK['t']].all(1); ui, iv = np.unique(PK['t'][fk], return_inverse=True); harness = {k: v[ui] if len(v) == len(PK['v']) else v for k, v in PK.items() if k != 't'}; harness['t'] = iv.reshape(-1, 3); harness['z'] = np.where(harness['z'] == GEAR, WEB, harness['z']); it['medpack'] = join(mp + [harness])
    # skis and poles, in each foot's and hand's rest frame
    sk, po = [], []
    for s in 'LR':
        A, Rf, sh = rc.boot_axes(s); c = F3(A[0], 0, A[2]); xs = np.array([-.78, -.74, -.5, -.2, .1, .4, .66, .80, .88, .925]); w = np.array([.038, .044, .041, .036, .034, .038, .048, .044, .030, .006]); y = np.array([.012, .0, .0, .004, .005, .003, .0, .022, .060, .088]); v, n = [], []
        for x, ww, yy in zip(xs, w, y):
            for z, h, nz, ny in ((-ww, 0, -.3, -1), (-ww, .012, -.6, .8), (ww, .012, .6, .8), (ww, 0, .3, -1)): v.append(c + Rf @ F3(x, yy + h, z)); n.append(Rf @ F3(0, ny, nz))
        m = len(xs); t = [q for i in range(m - 1) for k in range(4) for q in ([i * 4 + k, i * 4 + (k + 1) % 4, (i + 1) * 4 + (k + 1) % 4], [i * 4 + k, (i + 1) * 4 + (k + 1) % 4, (i + 1) * 4 + k])]; v, n, t = np.array(v), nrmz(np.array(n)), np.array(t); g = (np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]) * n[t].mean(1)).sum(); t = t if g > 0 else t[:, ::-1]; sk += [part(v, n, t, ACC, 'foot' + s, sh=np.full(len(v), .95), occ=False), box(c + Rf @ F3(.155, .038, 0), (.036, .026, .030), Rf, BUCK, 'foot' + s, sh=np.full(24, .9)), box(c + Rf @ F3(-.165, .040, 0), (.046, .030, .030), Rf, BUCK, 'foot' + s, sh=np.full(24, .9))]
        h, e = J['hand' + s], J['larm' + s]; ax = nrmz(h - e); d = F3(-.80, -.60, 0); d = nrmz(d - ax * (d @ ax)); g0 = h + ax * .062 + np.cross(ax, d) * .008; po += [tube([g0 - d * .07, g0 + d * .06], .0125, 6, WEB, 'hand' + s, sh=np.full(14, .9)), tube([g0 + d * .06, g0 + d * 1.02], [.008, .005], 5, METAL, 'hand' + s, sh=np.full(12, .95)), lathe([(.0, .006), (.045, .0), (.0, -.006)], 7, F3(0, 0, 0), WEB, 'hand' + s, sh=np.full(21, .9))]; Rk = aim(F3(0, 1, 0), d); po[-1]['v'] = po[-1]['v'] @ Rk.T + g0 + d * .96; po[-1]['n'] = po[-1]['n'] @ Rk.T
    it['skis'] = join(sk); it['poles'] = join(po); G.extras['pole'] = [np.round(nrmz(F3(-.80, -.60, 0) - nrmz(J['hand' + s] - J['larm' + s]) * (F3(-.80, -.60, 0) @ nrmz(J['hand' + s] - J['larm' + s]))), 5).tolist() for s in 'LR']; return it
C = crew(); print({k: len(p['t']) for k, p in C.items()}); emit('crew', C)
far = body((560, 90, 340, 120, 150, 150), False); far.update({k: v for k, v in headgear(.33).items() if k != 'beanie' or True}); 
sk_ = C['skis']; kp = np.unique(sk_['t'][sk_['z'][sk_['t'][:, 0]] == ACC]); mp_ = -np.ones(len(sk_['v']), int); mp_[kp] = np.arange(len(kp)); far['skis'] = {k: (v[kp] if k != 't' else mp_[sk_['t'][sk_['z'][sk_['t'][:, 0]] == ACC]]) for k, v in sk_.items()}
print({k: len(p['t']) for k, p in far.items()}); emit('far', far)
# ================================================================ a light board with bindings (rigid, board frame)
def cboard():
    zs = np.array([-.78, -.765, -.73, -.66, -.60, -.35, 0, .35, .60, .66, .73, .765, .78]); a = np.abs(zs); hw = np.where(a <= .6, .1245 + .0215 * (a / .6) ** 2, .146 * np.sqrt(np.maximum(0, 1 - ((a - .6) / .18) ** 2.35))) + .001; y = np.where(a < .6, .004 * (1 - (a / .6) ** 2), .062 * (np.maximum(0, a - .6) / .18) ** 1.75); P_ = []
    for sg, z in ((1, ACC), (-1, HAT2)):
        v = np.array([F3(x * w, yy + (.0125 if sg > 0 else 0), zz) for zz, w, yy in zip(zs, hw, y) for x in (-1, -.5, .5, 1)]); n = np.tile(F3(0, sg, 0), (len(v), 1)) + np.stack([np.tile([-.3, 0, 0, .3], len(zs)), np.zeros(len(v)), np.zeros(len(v))], 1); t = np.array([q for i in range(len(zs) - 1) for k in range(3) for q in ([i * 4 + k, (i + 1) * 4 + k, (i + 1) * 4 + k + 1], [i * 4 + k, (i + 1) * 4 + k + 1, i * 4 + k + 1])]); P_.append(part(v, nrmz(n), t if sg > 0 else t[:, ::-1], z, None, sh=np.full(len(v), .95)))
    b = src('bindings'); o = obj('b', b['v'], b['t']); n0 = b['v']; decimate(o, 640); v = verts(o); t = tris(o); i = near(kd(n0), v); v = v.copy(); v[:, 0] -= .022 * st(.15, .24, v[:, 1]) * (v[:, 0] < -.05); P_.append(part(v, normals(o), t, np.where(b['c'][i, 1] < .1, WEB, np.where(b['c'][i, 1] > .9, WEB, GEAR)), None, sh=.35 + .65 * b['c'][i, 2])); bpy.data.objects.remove(o); return join(P_)
# ================================================================ rescue sled: origin on the snow under the hips, front to -z, handles for the skier in front
def sled():
    ps = []; zs = np.array([-1.12, -1.10, -1.06, -.96, -.80, -.55, -.2, .2, .55, .82, .98, 1.04, 1.055]); wd = np.array([.08, .10, .16, .22, .262, .285, .29, .29, .285, .27, .245, .22, .21]); bt = np.array([.32, .26, .17, .075, .028, .008, .0, .0, .004, .012, .03, .07, .27]); tp = np.array([.33, .33, .335, .335, .325, .30, .275, .27, .275, .29, .30, .30, .30])
    for inn in (0, 1):
        v = []; sec = np.linspace(-1, 1, 11)
        for z, w, b, t_ in zip(zs, wd, bt, tp):
            for s in sec: k = np.clip((abs(s) - .62) / .38, 0, 1); x = np.sign(s) * (min(1, abs(s) / .62) * .80 + .20 * k ** .7) * (w - .012 * inn); yy = b + (t_ - b) * k ** 1.25 + .014 * inn * (1 - k) + .010 * (1 - inn) * (abs(abs(s) - .4) < .05); v.append(F3(x, yy, z + .012 * inn * -np.sign(z) * (abs(z) > .9)))
        v = np.array(v); m = 11; t = np.array([q for i in range(len(zs) - 1) for k in range(m - 1) for q in ([i * m + k, i * m + k + 1, (i + 1) * m + k + 1], [i * m + k, (i + 1) * m + k + 1, (i + 1) * m + k])]); t = t if inn == 0 else t[:, ::-1]; n = np.zeros_like(v)
        for q in t: n[q] += np.cross(v[q[1]] - v[q[0]], v[q[2]] - v[q[0]])
        if (n[:, 1].sum() > 0) != (inn == 1): n = -n; t = t[:, ::-1]
        ps.append(part(v, nrmz(n), t, JKT if inn == 0 else GEAR, None, sh=np.full(len(v), .95 if inn == 0 else .55)))
    rim = np.array([F3(s * w, t_ + .004, z) for s in (1,) for w, t_, z in zip(wd, tp, zs)]); rim = np.vstack([rim, (rim * [-1, 1, 1])[::-1], rim[:1]]); ps.append(tube(rim, .014, 5, STRAP, None, sh=np.full(len(rim) * 5 + 2, .95)))
    for s in (-1, 1):
        ps.append(tube(spline([F3(s * .215, .30, -.92), F3(s * .25, .36, -1.10), F3(s * .29, .62, -1.62), F3(s * .30, .80, -2.02), F3(s * .30, .82, -2.16)], 9), .0145, 6, METAL, None, sh=np.full(56, .95))); ps.append(tube([F3(s * .30, .812, -2.05), F3(s * .30, .822, -2.19)], .021, 6, WEB, None, sh=np.full(14, .9)))
        ps.append(tube([F3(s * .16, .0, .30), F3(s * .16, -.022, .55), F3(s * .16, .0, .95)], [.012, .016, .012], 5, METAL, None, sh=np.full(17, .8)))
    ps.append(tube([F3(-.272, .50, -1.41), F3(.272, .50, -1.41)], .012, 6, METAL, None, sh=np.full(14, .95)))
    ps.append(box(F3(0, .10, .02), (.225, .055, .93), None, GEAR, None, .12, sh=np.full(24, .7))); ps.append(blob(lambda P: rbox(P, (0, .175, .80), (.20, .055, .14), .05), F3(-.25, .08, .6), F3(.25, .27, 1.), 90, HAT2, None, .012, occ=False))      # pad, pillow
    def bl(P):                                                                      # blanket over the legs and belly
        z = P[..., 2]; h = np.interp(z, [-.95, -.86, -.74, -.45, -.1, .12, .26, .34], [.20, .31, .33, .32, .325, .335, .345, .30]); w = np.interp(z, [-.95, -.7, 0, .34], [.17, .225, .25, .245]); f = ((np.abs(P[..., 0]) / w) ** 3 + (np.maximum(P[..., 1] - .12, 0) / (h - .12)) ** 2.4) ** (1 / 2.6) - 1; f = f * .12; return smax(smax(f, .12 - P[..., 1], .01), np.maximum(-.97 - z, z - .30), .03).astype(F)
    ps.append(blob(bl, F3(-.30, .08, -1.02), F3(.30, .42, .36), 300, PNT, None, .012, lambda P: fbm(P * F3(7, 7, 16), 3) * .013 - .008 * sum(np.exp(-((P[:, 2] - z) / .03) ** 2) for z in (-.62, -.18, .16)), occ=False))
    for z in (-.62, -.18, .16):
        a = np.linspace(-1.25, 1.25, 13); top = .418; ps.append(ribbon([F3(.268 * math.sin(x) / math.sin(1.25), .20 + (top - .20) * max(0, math.cos(x * 1.12)) ** .55, z) for x in a], [F3(math.sin(x), math.cos(x) + .1, 0) for x in a], .045, .005, WEB, None, sh=np.full(52, .95))); ps.append(box(F3(.10, top + .002, z), (.026, .010, .030), None, METAL, None, sh=np.full(24, .95)))
    return join(ps)
cb = cboard(); sl = sled(); print('board', len(cb['t']), 'sled', len(sl['t'])); emit('cboard', {'all': cb}, True, 1.0); emit('sled', {'all': sl}, True, 2.5)
G.extras['bones'] = BONES; G.extras['joints'] = [np.round(j, 5).tolist() for j in J.values()][:NB] if len(J) >= NB else js['extras']['joints']; G.extras['joints'] = js['extras']['joints']; G.extras['flat'] = FLAT.tolist()
G.write(HERE + '/../assets/rider-gear.glb')
np.save(WORK + '/gear.npy', np.array([dict(name=n, **p) for n, p in [('pack', PK), ('sled', sl), ('cboard', cb), *C.items()]], dtype=object), allow_pickle=True)
if 'PV' in os.environ:
    COL = {JKT: (.6, .1, .08), PNT: (.2, .22, .25), BOOT: (.1, .1, .1), GLOVE: (.05, .05, .05), SKIN: (.6, .4, .3), HAT: (.5, .4, .3), HAT2: (.8, .8, .8), LENS: (.1, .4, .6), STRAP: (.1, .1, .1), WEB: (.04, .04, .05), METAL: (.6, .6, .6), GLOW: (.1, 1, 1), GEAR: (.25, .28, .33), ACC: (.7, .35, .1), LOOSE: (.9, .1, .1), BUCK: (.02, .02, .02)}
    def show(ps, path, views, size): 
        os_, cs = [], []
        for p in ps:
            for z in np.unique(p['z']):
                f = p['t'][p['z'][p['t'][:, 0]] == z]
                if len(f): os_.append(obj('s', p['v'], f)); cs.append(COL[int(z)])
        preview(os_, path, views, size, 16, cs); [bpy.data.objects.remove(o) for o in os_]
    show([PK, *[C[k] for k in ('jacket', 'hood', 'pants', 'boots', 'gloves', 'head', 'goggles', 'beanie')]], '/tmp/r2/pv_pack.jpg', [((-1, .35, .5), (-.05, 1.0, 0), .95), ((1, .3, -.5), (-.05, 1.0, 0), .95), ((-.2, .2, 1), (-.05, 1.0, 0), .95)], (520, 700))
    base = ['jacket', 'pants', 'boots', 'gloves', 'head']
    show([C[k] for k in base + ['armor', 'helmet', 'visor', 'belt']], '/tmp/r2/pv_police.jpg', [((1, .2, -.5), (0, .85, 0), 1.2), ((-1, .3, .5), (0, .85, 0), 1.2)], (420, 620))
    show([C[k] for k in base + ['hood', 'flathat', 'earband', 'goggles', 'radio', 'belt', 'skis', 'poles']], '/tmp/r2/pv_ranger.jpg', [((1, .2, -.5), (0, .85, 0), 1.2), ((-1, .3, .5), (0, .85, 0), 1.6)], (420, 620))
    show([sl], '/tmp/r2/pv_sled.jpg', [((-1, .8, 1), (0, .3, -.4), 2.6), ((1, .5, -.6), (0, .3, -.4), 2.6)], (620, 420))
