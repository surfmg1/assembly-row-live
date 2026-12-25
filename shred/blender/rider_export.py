"""Stage 5: low poly, weights, UVs, normal + AO bake, GLB."""
import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rider_lib import *
import rider_cloth as rc, rider_sculpt as rs
J = rc.J; d = rc.d; NB = len(BONES); T0 = time.time(); RES = int(os.environ.get('RES', 2048)); QUICK = 'QUICK' in os.environ
st = rs.st; P = np.load(WORK + '/parts.npy', allow_pickle=True).item(); G = Glb(); rc.pants(np.zeros((1, 3)))
quads = lambda f: [[int(i) for i in q] if q[3] != q[2] else [int(i) for i in q[:3]] for q in f] if np.asarray(f).shape[1] == 4 else np.asarray(f).tolist()
def kd(v):
    t = KDTree(len(v))
    for i, p in enumerate(v): t.insert(Vector(p), i)
    t.balance(); return t
def near(t, q): return np.array([t.find(Vector(p))[1] for p in q])
bodyv = np.unique(d['faces']); BT = kd(d['v'][bodyv])
def body_weights(p, ban=(), k=20, soft=.02, move=()):
    W = d['w'][bodyv].copy()
    for b in ban: W[:, B[b]] = 0
    out = np.zeros((len(p), NB))
    for i, q in enumerate(p):
        r = BT.find_n(Vector(q), k * 3 if ban else k); r = [(j, x) for _, j, x in r if W[j].sum() > .3][:k] or [(r[0][1], 0)]; j = np.array([a for a, _ in r]); x = np.array([b for _, b in r]); w = np.exp(-(x - x.min()) / soft); out[i] = w @ W[j]
    for a, b, k_ in move: out[:, B[b]] += out[:, B[a]] * k_; out[:, B[a]] *= 1 - k_
    s = out.sum(1, keepdims=True); return out / np.where(s > 1e-6, s, 1)
def low_of(name, v, f, target, smooth=1):
    o = obj(name + '_low', v, f); 
    if smooth: setverts(o, laplace(verts(o), edges(o), smooth, .4))
    return decimate(o, target)
def rim_lip(o, thick, depth, sel=None):
    """turn free edges inward so cloth reads as thick: returns object with extra rows, marks lip vertices"""
    v = verts(o); f = faces(o); N = normals(o); c = {}
    for q in f:
        for a, b in zip(q, q[1:] + q[:1]): c[(a, b)] = 1
    be = [(a, b) for (a, b) in c if (b, a) not in c]; rim = sorted({i for e in be for i in e}); m1 = {r: len(v) + i for i, r in enumerate(rim)}; m2 = {r: len(v) + len(rim) + i for i, r in enumerate(rim)}; out = {r: np.zeros(3) for r in rim}
    for a, b in be:
        for q_ in (a, b): t = v[b] - v[a]; x = np.cross(t, N[q_]); out[q_] += x / (np.linalg.norm(x) + 1e-9)       # points off the cloth, in its plane
    ext = np.array([out[r] / (np.linalg.norm(out[r]) + 1e-9) for r in rim]); R = v[rim]; Nn = N[rim]; v1 = R - Nn * thick + ext * thick * .25; v2 = R - Nn * thick * 1.15 - ext * depth; f += [[b, a, m1[a], m1[b]] for a, b in be] + [[m1[b], m1[a], m2[a], m2[b]] for a, b in be]
    n = obj(o.name, np.vstack([v, v1, v2]), f); src = np.r_[np.arange(len(v)), rim, rim]; nr = len(rim); flag = np.r_[np.zeros(len(v)), np.ones(nr) * .55, np.ones(nr) * .12]; bpy.data.objects.remove(o); mod(n, 'TRIANGULATE'); apply(n); return n, src, flag
def set_uv(o, name, uv):       # uv: per loop
    l = o.data.uv_layers.new(name=name); l.data.foreach_set('uv', np.asarray(uv, F).ravel()); return l
def loops(o): a = np.empty(len(o.data.loops), np.int32); o.data.loops.foreach_get('vertex_index', a); return a
def chart_uv(o, uvs, part_f):
    """per-loop uv from per-vertex-per-part uv, unwrapping the periodic u inside each face; uvs (n, parts, 2), all-triangle mesh"""
    t = loops(o).reshape(-1, 3); u = uvs[t, part_f[:, None]].copy(); per = np.where(part_f == 0, 2., 1.)[:, None]; r = u[:, :1, 0]; u[:, :, 0] -= np.round((u[:, :, 0] - r) / per) * per; return u.reshape(-1, 2)

LOW = {}
def add(name, o, hi, uv0=None, W=None, col=None, part=None, charts=False, ext=.012): LOW[name] = dict(o=o, hi=hi, uv0=uv0, W=W, col=col, part=part, charts=charts, ext=ext)
def slim(v):
    v = v.copy()
    for s, sg in (('L', -1), ('R', 1)):
        A, R, sh = rc.boot_axes(s); q = v - (A + R @ np.array([-.010, -.012, 0])); t = q @ sh; e = q - t[:, None] * sh; m = v[:, 2] * sg > 0; v[m] -= (e * (.24 * st(.025, .075, t))[:, None])[m]
    return v
def fit(name, v):
    """tuck the trouser waist under the jacket and flatten the calves where the highbacks press"""
    if name != 'pants': return v
    v = v.copy(); k = st(.765, .86, v[:, 1]) * .056; c = np.array([-.085, 0, 0]); r = v - c; r[:, 1] = 0; v -= r / np.linalg.norm(r, axis=1)[:, None] * k[:, None]
    for s, sg in (('L', -1), ('R', 1)):
        A, R, sh = rc.boot_axes(s); q = v - (A + R @ np.array([-.013, -.012, 0])); t = q @ sh; e = q - t[:, None] * sh; fw = R @ np.array([1., 0, 0]); fw = fw - sh * (fw @ sh); fw /= np.linalg.norm(fw); sd = np.cross(sh, fw); x, y = e @ fw, e @ sd; rad = np.hypot(x, y); an = np.arctan2(np.abs(y), -x); m = (v[:, 2] * sg > 0) * st(1.45, 1.0, an) * st(.29, .22, t); lim = np.interp(t, [0, .10, .22, .30], [.071, .082, .090, .10]); new = np.minimum(rad, lim + np.maximum(0, rad - lim) * .12); v += e / np.maximum(rad, 1e-6)[:, None] * ((new - rad) * m)[:, None]
    return v
def bisect(o, P0, planes):
    """cut the low mesh along planes given in the undeformed garment, so panels meet on a clean seam"""
    import bmesh; bm = bmesh.new(); bm.from_mesh(o.data); L = bm.verts.layers.float_vector.new('q'); bm.verts.ensure_lookup_table()
    for v, p in zip(bm.verts, P0): v[L] = v.co.copy(); v.co = Vector(p)
    for c, n, sel in planes:
        fs = [f for f in bm.faces if sel(f.calc_center_median())]; g = fs + list({e for f in fs for e in f.edges}) + list({v for f in fs for v in f.verts}); bmesh.ops.bisect_plane(bm, geom=g, dist=.0025, plane_co=Vector(c), plane_no=Vector(n))
    bmesh.ops.triangulate(bm, faces=bm.faces); p = np.array([v.co[:] for v in bm.verts]); q = np.array([v[L][:] for v in bm.verts]); bm.to_mesh(o.data); bm.free(); o.data.update(); setverts(o, q); return p
def cloth(name, target, uvfn, wfn, lip, depth):
    h = dict(load(name + '_hi')); h['v'] = fit(name, h['v']); h['base'] = fit(name, h['base']); hi = obj(name + '_hi', h['v'], h['f']); o = low_of(name, h['base'], h['f'], target)
    t = kd(h['base'][::2]); Pl = h['v0'][::2][near(t, verts(o))]; planes = []
    for s in 'LR':
        sg = -1 if s == 'L' else 1
        if name == 'jacket': a, e, w = rc.sleeve(s); ax = (e - a) / np.linalg.norm(e - a); planes.append((a + ax * .035, ax, (lambda sg: lambda c: c.z * sg > .12)(sg)))
        else: planes.append((V(0, .80, 0), V(0, 1, 0), (lambda sg: lambda c: c.z * sg > 0)(sg)))
    Pl = bisect(o, Pl, planes); o, src, flag = rim_lip(o, lip, depth); P0 = Pl[src]
    uvs, part = uvfn(P0); tri = tris(o); c = P0[tri].mean(1); pf = uvfn(c)[1]; u0 = chart_uv(o, uvs, pf); W = wfn(P0, o); return o, hi, u0, W, pf, flag, P0
def jw(p, o):
    W = body_weights(p, ('handL', 'handR', 'head', 'ulegL', 'ulegR'), move=(('neck', 'chest', .55),)); L = body_weights(p, ('handL', 'handR', 'head'), soft=.05); hem = st(.92, .80, p[:, 1])[:, None] * (np.abs(p[:, 2]) < .32)[:, None]
    leg = L * 0; 
    for b in ('ulegL', 'ulegR'): leg[:, B[b]] = L[:, B[b]]
    k = np.minimum(leg.sum(1, keepdims=True), .45) * hem; W = W * (1 - k) + leg / np.maximum(leg.sum(1, keepdims=True), 1e-6) * k; tail = st(1.02, .82, p[:, 1]) * st(-.04, -.16, p[:, 0]) * (np.abs(p[:, 2]) < .32) * .55; W = W * (1 - tail[:, None]); W[:, B['tail']] += tail
    return norm_smooth(W, o, 5)
def norm_smooth(W, o, it): W = laplace(W, edges(o), it, .5); return W / W.sum(1, keepdims=True)
def pw(p, o):
    W = body_weights(p, ('footL', 'footR', 'chest', 'handL', 'handR', 'larmL', 'larmR'), move=(('spine', 'hips', .6),)); return norm_smooth(W, o, 5)
def lowjacket():
    o, hi, u0, W, pf, flag, _ = cloth('jacket', 4150, rs.jacket_uv, jw, .007, .035); add('jacket', o, hi, u0, W, 1 - flag[:, None] * np.ones(3) * .8, pf, True)
    h = P['hood']; hi = obj('hood_hi', h['v'], h['f']); o = low_of('hood', h['v'], h['f'], 850, 2); mod(o, 'TRIANGULATE'); apply(o); v = verts(o); uv = np.stack([np.arctan2(v[:, 2], -(v[:, 0] - .06)) * .16 / .6, (v[:, 1] + .35 * np.abs(v[:, 0] + .09)) / .6], 1)[:, None]; u0 = chart_uv(o, uv, np.zeros(len(tris(o)), int))
    W = np.zeros((len(v), NB)); s = st(-.02, -.10, v[:, 0]) * .8; W[:, B['hood']] = s; W[:, B['chest']] = 1 - s; add('hood', o, hi, u0, W, np.ones((len(v), 3)), np.full(len(tris(o)), 3))
def lowpants(): o, hi, u0, W, pf, flag, _ = cloth('pants', 2900, rs.pants_uv, pw, .006, .04); add('pants', o, hi, u0, W, 1 - flag[:, None] * np.ones(3) * .85, pf, True)
def generic(name, target, W, ext=.008, smooth=1):
    h = P[name]; hi = obj(name + '_hi', h['v'], quads(h['f'])); o = low_of(name, h['v'], quads(h['f']), target, smooth); mod(o, 'TRIANGULATE'); apply(o); v = verts(o); col = h['col'][near(kd(h['v']), v)] if 'col' in h else np.ones((len(v), 3)); add(name, o, hi, None, W(v), col, None, False, ext)
def bootw(v):
    W = np.zeros((len(v), NB))
    for s, sg in (('L', -1), ('R', 1)):
        A, R, sh = rc.boot_axes(s); m = v[:, 2] * sg > 0; k = st(.0, .075, (v - A) @ sh); W[m, B['foot' + s]] = 1 - k[m]; W[m, B['lleg' + s]] = k[m]
    return W
def glovew(v):
    W = np.zeros((len(v), NB))
    for s, sg in (('L', -1), ('R', 1)):
        h = J['hand' + s]; e = J['larm' + s]; ax = (h - e) / np.linalg.norm(h - e); m = v[:, 2] * sg > 0; k = st(-.035, .02, (v - h) @ ax); W[m, B['hand' + s]] = k[m]; W[m, B['larm' + s]] = 1 - k[m]
    return W
def lowhead():
    h = P['head']; hi0 = obj('head_hi', h['v'], quads(h['f'])); mod(hi0, 'SUBSURF', levels=1, render_levels=1); apply(hi0); o = low_of('head', h['v'], quads(h['f']), 2500, 0); mod(o, 'TRIANGULATE'); apply(o); v = verts(o); t = kd(h['v']); i = near(t, v)
    # feminine morph through barycentric transfer
    hm = obj('hm', h['v'], quads(h['f'])); tr = tris(hm); bt = BVHTree.FromPolygons([tuple(p) for p in h['v']], tr.tolist()); mo = np.zeros_like(v)
    for k, p in enumerate(v):
        q, _, fi, _ = bt.find_nearest(Vector(p)); a, b, c = h['v'][tr[fi]]; M = np.stack([b - a, c - a], 1); x = np.linalg.lstsq(M, p - a, rcond=None)[0]; fa, fb, fc = h['vF'][tr[fi]]; mo[k] = fa + (fb - fa) * x[0] + (fc - fa) * x[1]
    bpy.data.objects.remove(hm); W = h['w'][i]; W = W.copy(); extra = [b for b in range(NB) if b not in (B['head'], B['neck'], B['chest'])]; W[:, B['chest']] += W[:, extra].sum(1); W[:, extra] = 0; W = norm_smooth(W, o, 1)
    # skin tint: lips, nose, cheeks, ears flushed by the cold
    z = np.abs(v[:, 2]); g = lambda c, r: np.exp(-(((np.stack([v[:, 0], v[:, 1], z], 1) - np.array(c)) / np.array(r)) ** 2).sum(1)); lips = np.exp(-((v[:, 1] - 1.4705) / .0085) ** 2 - (z / .021) ** 4) * (v[:, 0] > .165); flush = .8 * g((.20, 1.505, 0), (.03, .014, .016)) + .55 * g((.150, 1.505, .045), (.04, .022, .022)) + .6 * g((.075, 1.535, .09), (.03, .04, .015))
    c = np.ones((len(v), 3)) * (1 - lips[:, None]) + lips[:, None] * np.array([.80, .50, .50]); c *= 1 - flush[:, None] * np.array([.02, .20, .20]); add('head', o, hi0, None, W, c, None, False, .004); LOW['head']['morph'] = mo

def boards(): pass
reset(); lowhead(); lowjacket(); lowpants(); P['boots']['v'] = slim(P['boots']['v'].astype(float)); generic('boots', 1500, bootw, .006); generic('gloves', 1500, glovew, .006, 2)
print({k: len(tris(x['o'])) for k, x in LOW.items()}, round(time.time() - T0))
# ---------------------------------------------------------------- atlas
for k, x in LOW.items():
    o = x['o']; active(o)
    if x['charts']:
        s = {'jacket': (1.2, .6, .6), 'pants': (1.1, .6, .6)}[k]; u = x['uv0'].reshape(-1, 3, 2).copy(); pt = x['part']; u[:, :, 0] *= np.where(pt == 0, .5 * s[0], .52)[:, None]; u[:, :, 1] *= .6; u[:, :, 0] += pt[:, None] * 3; set_uv(o, 'bake', u.reshape(-1, 2) * .15)
    else:
        o.data.uv_layers.new(name='bake'); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(72), island_margin=.004); bpy.ops.object.mode_set(mode='OBJECT')
bpy.ops.object.select_all(action='DESELECT')
for x in LOW.values(): x['o'].select_set(True); bpy.context.view_layer.objects.active = x['o']
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin=.004, rotate=True, shape_method='CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT')
# ---------------------------------------------------------------- bake
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; hidden = [obj('occ', d['v'], d['faces'])]; imgs = {}
def bake(kind, samples):
    im = bpy.data.images.new(kind, RES, RES, float_buffer=False, is_data=True); im.generated_color = (.5, .5, 1, 1) if kind == 'NORMAL' else (1, 1, 1, 1); sc.cycles.samples = samples; imgs[kind] = im
    for k, x in LOW.items():
        o = x['o']; m = bpy.data.materials.new('b'); m.use_nodes = True; n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = im; m.node_tree.nodes.active = n; o.data.materials.clear(); o.data.materials.append(m); o.data.uv_layers.active = o.data.uv_layers['bake']
        for y in LOW.values(): y['o'].hide_render = y is not x; y['hi'].hide_render = False
        for h in hidden: h.hide_render = kind == 'NORMAL' or k == 'head'
        bpy.ops.object.select_all(action='DESELECT'); x['hi'].select_set(True); o.select_set(True); bpy.context.view_layer.objects.active = o
        bpy.ops.object.bake(type=kind, use_selected_to_active=True, cage_extrusion=x['ext'], max_ray_distance=x['ext'] * 2.2, use_clear=False, margin=6, margin_type='EXTEND')
    a = np.empty(RES * RES * 4, F); im.pixels.foreach_get(a); return a.reshape(RES, RES, 4)
if QUICK: ao = np.ones((RES, RES, 4), F)
else:
    w = bpy.data.worlds.new('w'); sc.world = w; w.light_settings.distance = .28
    if 'REUSE' in os.environ: nm, ao = np.load(WORK + '/bake.npy')
    else: nm = bake('NORMAL', 1); ao = bake('AO', 40); np.save(WORK + '/bake.npy', np.stack([nm, ao])); print('baked', round(time.time() - T0))
    a = ao[..., 0].copy()
    for _ in range(1): a[1:-1, 1:-1] = (a[1:-1, 1:-1] * 4 + a[:-2, 1:-1] + a[2:, 1:-1] + a[1:-1, :-2] + a[1:-1, 2:]) / 8
    ao[..., 0] = a
    for nme, arr, q in (('normal', nm, 62), ('ao', np.repeat(ao[..., :1], 4, 2), 50)):
        im = bpy.data.images.new('o_' + nme, RES, RES, is_data=True); arr = arr.copy(); arr[..., 3] = 1; im.pixels.foreach_set(arr.ravel()); im.filepath_raw = f'{WORK}/{nme}.png'; im.file_format = 'PNG'; im.save(); os.system(f"ffmpeg -v error -y -i {WORK}/{nme}.png {'-vf scale=1024:1024:flags=area' if nme == 'ao' else ''} -c:v libwebp -quality {q} -compression_level 6 -pix_fmt yuv420p {WORK}/{nme}.webp"); print(nme, os.path.getsize(f'{WORK}/{nme}.webp') // 1024, 'kB'); G.image(nme, open(f'{WORK}/{nme}.webp', 'rb').read())
np.save(WORK + '/ao.npy', ao[..., 0])
# ---------------------------------------------------------------- write skinned meshes
def corner_split(tri, keys):
    """unique vertices over (vertex, corner attributes)"""
    k = np.concatenate([tri.reshape(-1, 1), np.round(keys * 4096)], 1).astype(np.int64); u, first, inv = np.unique(k, axis=0, return_index=True, return_inverse=True); return u[:, 0].astype(int), first, inv.reshape(-1, 3)
def hi_normals(o, hi, base=None):
    """low-poly normals: area-weighted own normals (the map was baked against these)"""
    return normals(o)
def order(tri, pos):
    """cache-friendlier order is not worth it here; keep parts contiguous"""
    return tri
def emit(name, items):
    pos, nrm, uv0, uv1, col, jj, ww, idx, mo, rng_, off, cnt = [], [], [], [], [], [], [], [], [], {}, 0, 0
    for key, x in items:
        o = x['o']; tri = loops(o).reshape(-1, 3); u1 = np.empty(len(o.data.loops) * 2, F); o.data.uv_layers['bake'].data.foreach_get('uv', u1); u1 = u1.reshape(-1, 2); u0 = x['uv0'] if x['uv0'] is not None else u1 * 4; vi, first, t = corner_split(tri, np.concatenate([u0, u1], 1)); v = verts(o); n = normals(o)
        px = np.clip((u1[first] * RES).astype(int), 0, RES - 1); blur = ao[..., 0]; A = np.mean([blur[np.clip(px[:, 1] + dy, 0, RES - 1), np.clip(px[:, 0] + dx, 0, RES - 1)] for dx in (-6, 0, 6) for dy in (-6, 0, 6)], 0); va = np.zeros(len(v)); vc = np.zeros(len(v)); np.add.at(va, vi, A); np.add.at(vc, vi, 1); A = (va / np.maximum(vc, 1))[vi]
        pos.append(v[vi]); nrm.append(n[vi]); uv0.append(u0[first]); uv1.append(u1[first]); col.append(np.concatenate([x['col'][vi] * (.42 + .58 * A[:, None] ** .8), A[:, None]], 1)); a, b = quant_weights(x['W'][vi]); jj.append(a); ww.append(b)
        if 'morph' in x: mo.append(x['morph'][vi])
        pt = x['part'] if x['part'] is not None else np.zeros(len(t), int)
        for p in np.unique(pt): s = t[pt == p]; rng_[f'{key}{p}'] = [cnt * 3, len(s) * 3]; idx.append(s + off); cnt += len(s)
        off += len(vi)
    c = lambda a: np.concatenate(a); G.mesh(name, c(pos), c(nrm), c(idx), c(uv0) if name in ('jacket', 'pants') else None, c(uv1), c(col), c(jj), c(ww), c(mo) if mo else None, 2.0, ranges=rng_)
emit('jacket', [('jacket', LOW['jacket']), ('hood', LOW['hood'])]); emit('pants', [('pants', LOW['pants'])]); emit('boots', [('boots', LOW['boots'])]); emit('gloves', [('gloves', LOW['gloves'])]); emit('head', [('head', LOW['head'])])
# ---------------------------------------------------------------- rigid parts
def weld_normals(v, f):
    k = np.round(v * 20000).astype(np.int64); _, inv = np.unique(k, axis=0, return_inverse=True); inv = inv.ravel(); n = np.zeros((inv.max() + 1, 3))
    for q in f:
        a = np.cross(v[q[1]] - v[q[0]], v[q[-1]] - v[q[0]]);
        for i in q: n[inv[i]] += a
    n /= np.maximum(np.linalg.norm(n, axis=1), 1e-12)[:, None]; return n[inv]
def tri_of(f): return np.array([t for q in f for t in ([q[:3]] if len(q) == 3 else [[q[0], q[1], q[2]], [q[0], q[2], q[3]]])])
hb = J['head']; HO = obj('ho', P['head']['v'], quads(P['head']['f'])); HB = bvh(HO); STAT = {}
def rigid(name, scale=.5, origin=hb, tint=None, occ=True, aok=.75):
    p = P[name]; f = quads(p['f']); uv = p['uv'] if 'uv' in p else np.zeros((len(p['v']), 2)); 
    if name.startswith('d_') or 'target' in p or p.get('dec'):
        hi = obj('hi', p['v'], f); o = low_of(name, p['v'], f, int(p.get('target', 400)), 1); mod(o, 'TRIANGULATE'); apply(o); v = verts(o); t = tris(o); i = near(kd(p['v']), v); n = laplace(normals(hi), edges(hi), 3, .5)[i]; n = n * .5 + normals(o) * .5; n /= np.linalg.norm(n, axis=1)[:, None]; u = uv[i]; col = p['col'][i] if 'col' in p else np.ones((len(v), 3))
        if name.startswith('d_hair') or name == 'd_beard' or name in ('d_hood_a', 'd_lobster_a', 'd_helmet_a'):   # periodic u
            per = u.max(0)[0]; per = {'d_hood_a': 2, 'd_lobster_a': 1, 'd_helmet_a': 2}.get(name, 6)
            if name != 'd_beard': c = u[t]; c[:, :, 0] -= np.round((c[:, :, 0] - c[:, :1, 0]) / per) * per; vi, first, t = corner_split(t, c.reshape(-1, 2)); v = v[vi]; n = n[vi]; col = col[vi]; u = c.reshape(-1, 2)[first]
        bpy.data.objects.remove(hi); bpy.data.objects.remove(o)
    else: v = np.asarray(p['v'], float); t = tri_of(f); n = weld_normals(v, f); u = uv; col = p['col'] if 'col' in p else np.ones((len(v), 3))
    if occ:
        me = BVHTree.FromPolygons([tuple(x) for x in v], t.tolist()); A = static_ao(v, n, [HB, me] if origin is hb else [me]); col = np.asarray(col) * (1 - aok + aok * A[:, None])
    if name.startswith('d_hair'):          # draw order: from the ends up to the crown, so a hat can cut the cap off with a draw range
        e = above(v[t].mean(1)); t = t[np.argsort(e, kind='stable')]; e.sort(); kw = {'cut': [int(np.searchsorted(e, x)) * 3 for x in (-.10, .0, .08, .16)]}
    else: kw = {}
    G.mesh(name[2:] if name[1] == '_' else name, v - origin, n, t, u, None, col, scale=scale, **kw)
def above(p):
    """how far a point lies above the hat line (radians); long ends count as far below"""
    q = p - np.array([.078, 1.565, 0]); a = np.arctan2(q[:, 2], q[:, 0]); e = np.arcsin(np.clip(q[:, 1] / np.linalg.norm(q, axis=1), -1, 1)); c = np.cos(a); return e - (-.02 + (np.where(c > 0, .40, -.12) + .02) * np.abs(c) ** 1.5) + np.maximum(0, np.linalg.norm(q, axis=1) - .16) * -20
for n in P:
    if n[:2] in ('s_', 'd_'): rigid(n)
bv, bt, bc, bn, off = [], [], [], [], 0
for s in 'LR':
    for i, tg in ((0, 250), (1, 265), (2, 330)):
        p = P[f'b{i}{s}']; hi = obj('hi', p['v'], quads(p['f'])); o = low_of('b', p['v'], quads(p['f']), tg if i < 2 else 9999, 0); mod(o, 'TRIANGULATE'); apply(o); v = verts(o); t = tris(o); k = near(kd(p['v']), v); mod(o, 'WEIGHTED_NORMAL'); n = normals(o); me = BVHTree.FromPolygons([tuple(x) for x in v], t.tolist()); A = static_ao(v, n, [me, bvh(LOW['boots']['o'])], .08); bv.append(v); bn.append(n); bt.append(t + off); bc.append(np.stack([p['col'][k][:, 0], np.full(len(v), (1, .0, .5)[i]), A], 1)); off += len(v); bpy.data.objects.remove(hi); bpy.data.objects.remove(o)
G.mesh('bindings', np.vstack(bv), np.vstack(bn), np.vstack(bt), None, None, np.vstack(bc), scale=1.)
G.extras['bones'] = BONES; G.extras['joints'] = [np.round(j, 5).tolist() for j in d['joints']]
if os.path.exists(WORK + '/alt.npy'):
    for a in np.load(WORK + '/alt.npy', allow_pickle=True): jq, wq = quant_weights(a['W']); G.mesh(a['name'], a['v'], a['n'], a['t'], a.get('uv'), None, a['col'], jq, wq, None, 2.0, **a.get('kw', {}))
G.write(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'rider.glb')); bpy.ops.wm.save_as_mainfile(filepath=WORK + '/rider.blend'); print('done', round(time.time() - T0))
