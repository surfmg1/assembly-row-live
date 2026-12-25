"""Stage 2: jacket and pants as real cloth. Oversized shells are meshed from implicit surfaces, given a rest shape that is longer than the
body, and run through Blender's cloth solver over the posed figure so sleeves, waist and shins buckle into true folds."""
import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rider_lib import *
d = load('body'); J = {b: d['joints'][i] for b, i in B.items()}
DUCK = math.radians(14)
def loft(P, prof, e=2.35):
    """superellipse tube along y; prof rows: y, cx, half depth (x), half width (z)"""
    p = np.array(prof); y = P[..., 1]; c, a, b = (np.interp(y, p[:, 0], p[:, i]) for i in (1, 2, 3)); 
    q = (np.abs((P[..., 0] - c) / a) ** e + np.abs(P[..., 2] / b) ** e) ** (1 / e); return ((q - 1) * np.minimum(a, b)).astype(F)
def smooth_prof(prof, n=60):
    p = np.array(prof); y = np.linspace(p[0, 0], p[-1, 0], n); r = np.stack([y] + [np.interp(y, p[:, 0], p[:, i]) for i in (1, 2, 3)], 1)
    for _ in range(14): r[1:-1, 1:] = (r[:-2, 1:] + 2 * r[1:-1, 1:] + r[2:, 1:]) / 4
    return r
JP = smooth_prof([(.70, -.046, .182, .250), (.80, -.052, .180, .248), (.95, -.078, .160, .232), (1.10, -.060, .150, .226), (1.22, -.028, .148, .224), (1.31, -.008, .128, .195), (1.37, .004, .102, .150), (1.42, .018, .090, .100), (1.47, .034, .086, .086), (1.60, .07, .098, .096)])
def sleeve(s):
    a = J['uarm' + s] + V(-.01, .004, 0); a[2] *= .82; e = J['larm' + s] + V(-.012, -.005, 0); w = J['hand' + s]; return a, e, w
def jacket(P):
    f = loft(P, JP)
    for s in 'LR':
        a, e, w = sleeve(s); arm = smin(cone(P, a, e, .094, .082), cone(P, e, w + (w - e) * .15, .082, .070), .03); f = smin(f, arm, .04)
    return f
def boot_axes(s):
    sg = -1 if s == 'L' else 1; A = J['foot' + s]; R = rotm(V(0, 1, 0), -sg * DUCK); sh = J['lleg' + s] - A; sh /= np.linalg.norm(sh); return A, R, sh
def boot_block(P, s):
    A, R, sh = boot_axes(s); c = V(A[0] + .045, 0, A[2]); g = lambda x, y, z=0: c + R @ V(x, y, z)
    foot = smin(cone(P, g(-.085, .108), g(.075, .098), .056, .050), cone(P, g(-.04, .15), g(.03, .115), .055, .045), .03); top = A + sh * .21
    return smin(foot, cone(P, g(-.062, .13), top, .060, .073), .035)
LEG = {}
def pants(P):
    f = loft(P, smooth_prof([(.70, -.10, .10, .17), (.80, -.100, .130, .185), (.87, -.090, .125, .180), (1.05, -.085, .105, .150)]))
    f = smax(f, .80 - P[..., 1], .03)
    for s in 'LR':
        h = J['uleg' + s] + V(-.012, -.02, 0); k = J['lleg' + s] + V(-.012, 0, 0); A, R, sh = boot_axes(s); a = A + sh * .045 + V(-.004, 0, 0); a = a + (a - k) * .12
        LEG[s] = (h, k, a); f = smin(f, smin(cone(P, h, k, .118, .094), cone(P, k, a, .094, .104), .04), .05)
    return f
def seg_t(P, a, b): ab = b - a; return ((P - a) @ ab) / (ab @ ab)
def stretch_chain(P, pts, scales, w):
    """arc-length stretch along a polyline: returns displacement; w = membership 0..1"""
    out = np.zeros_like(P); acc = np.zeros(3)
    for (a, b), k in zip(zip(pts[:-1], pts[1:]), scales):
        t = np.clip(seg_t(P, a, b), 0, 1.6 if b is pts[-1] else 1); out += (t * (k - 1))[:, None] * (b - a)
    return out * w[:, None]

def snap(o, cuts):
    """pull ragged cut edges onto their cutting plane: cuts = [(point, normal, selector(v))]"""
    v = verts(o); e = edges(o); cnt = {}
    for q in faces(o):
        for a, b in zip(q, q[1:] + q[:1]): cnt[(min(a, b), max(a, b))] = cnt.get((min(a, b), max(a, b)), 0) + 1
    be = np.array([k for k, c in cnt.items() if c == 1]); rim = np.zeros(len(v), bool); rim[be.ravel()] = True; ring = -np.ones(len(v), int)
    for i, (p, n, sel) in enumerate(cuts):
        n = np.asarray(n, float) / np.linalg.norm(n); m = rim & sel(v); v[m] -= ((v[m] - p) @ n)[:, None] * n; ring[m] = i
    b2 = be; vv = laplace(v, b2, 6, .5); v[ring >= 0] = vv[ring >= 0]
    for i, (p, n, sel) in enumerate(cuts): n = np.asarray(n, float) / np.linalg.norm(n); m = ring == i; v[m] -= ((v[m] - p) @ n)[:, None] * n
    inner = ring < 0; v = laplace(v, e, 4, .4, inner.astype(float)); setverts(o, v); return v, ring
def simulate(name, o, rest, pin, colliders, frames=46, bend=float(os.environ.get('BEND', 8)), tension=float(os.environ.get('TENS', 18)), press=0., grav=1., q=7):
    sc = bpy.context.scene; sc.frame_start = 1; sc.frame_end = frames; sc.gravity = (0, -9.81 * grav, 0); active(o)
    o.shape_key_add(name='Basis'); k = o.shape_key_add(name='rest'); k.data.foreach_set('co', np.asarray(rest, F).ravel()); k.value = 0
    g = o.vertex_groups.new(name='pin')
    for wv in np.unique(np.round(pin[pin > 0], 2)): g.add(np.nonzero(np.round(pin, 2) == wv)[0].tolist(), float(wv), 'REPLACE')
    for c in colliders: cm = mod(c, 'COLLISION'); c.collision.thickness_outer = .006; c.collision.cloth_friction = 6
    m = o.modifiers.new('cloth', 'CLOTH'); s = m.settings; s.rest_shape_key = k; s.quality = q; s.mass = .25; s.air_damping = 2; s.vertex_group_mass = 'pin'; s.pin_stiffness = 8
    s.tension_stiffness = tension; s.compression_stiffness = tension; s.shear_stiffness = tension * .4; s.bending_stiffness = bend; s.tension_damping = 8; s.compression_damping = 8; s.shear_damping = 8; s.bending_damping = 1
    if press: s.use_pressure = True; s.uniform_pressure_force = press
    c = m.collision_settings; c.use_collision = True; c.distance_min = .006; c.collision_quality = 3; c.use_self_collision = True; c.self_distance_min = .004; c.self_friction = 3
    m.point_cache.frame_start = 1; m.point_cache.frame_end = frames; t = time.time()
    for fr in range(1, frames + 1): sc.frame_set(fr)
    dg = bpy.context.evaluated_depsgraph_get(); me = o.evaluated_get(dg).data; r = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', r); print(name, 'sim', len(me.vertices), 'v', round(time.time() - t), 's'); return r.reshape(-1, 3)
def collider(name, v, f, target=5000):
    c = obj(name, v, f); return decimate(c, target)

if __name__ == '__main__':
    what = sys.argv[1]; H = float(os.environ.get('H', '.016')); reset()
    body = collider('body', d['v'], d['faces'], 9000)
    if what == 'jacket':
        v, f = nets(jacket, (-.40, .74, -.62), (.32, 1.62, .62), H); o = obj('jacket', v, f); v = verts(o); fc = np.array(faces(o)); c = v[fc].mean(1)
        hemP, hemN = V(-.05, .795, 0), V(-.10, 1, 0); colP, colN = V(.04, 1.505, 0), V(.34, 1, 0); hd = lambda x: (x - hemP) @ hemN; cd_ = lambda x: (x - colP) @ colN
        keep = (hd(c) > 0) & (cd_(c) < 0)
        for s in 'LR': a, e, w = sleeve(s); keep &= seg_t(c, e, w) < .98 + 9 * (np.abs(c[:, 2]) < .3)
        o, _ = delete_faces(o, keep); cuts = [(hemP, hemN, lambda x: (np.abs(x[:, 2]) < .3) & (x[:, 1] < 1.1)), (colP, colN, lambda x: x[:, 1] > 1.35)]
        for s in 'LR': a, e, w = sleeve(s); sg = -1 if s == 'L' else 1; cuts.append((w - (w - e) * .02, w - e, (lambda sg: lambda x: x[:, 2] * sg > .3)(sg)))
        v, ring = snap(o, cuts); rest = v.copy(); sl = np.zeros((len(v), 2)); pin = np.zeros(len(v)); S1, S2, S3 = [float(x) for x in os.environ.get('ST', '1.2,1.45,1.16').split(',')]
        for i, s in enumerate('LR'):
            a, e, w = sleeve(s); sg = -1 if s == 'L' else 1; ax = (e - a) / np.linalg.norm(e - a); t = (v - a) @ ax
            m = np.clip((t - .0) / .10, 0, 1) * (v[:, 2] * sg > .12); sl[:, i] = m; rest += stretch_chain(v, [a, e, w], [S1, S2], m); tt = seg_t(v, e, w); pin = np.maximum(pin, (tt > .93) & (m > .5))
        tor = 1 - sl.max(1); y0 = 1.30; below = np.minimum(v[:, 1] - y0, 0); rest[:, 1] += below * (S3 - 1) * tor; rest[:, 2] += v[:, 2] * .06 * tor; rest[:, 0] += (v[:, 0] + .05) * .06 * tor
        pin = np.maximum(pin, v[:, 1] > 1.43); pin = np.maximum(pin, hd(v) < .012)
        r = simulate('jacket', o, rest, pin.astype(float), [body], frames=int(os.environ.get('FR', 40)))
        save('jacket_sim', v0=v, v=r, f=np.array(faces(o)), sl=sl); o2 = obj('r', r, faces(o)); o.hide_render = True
    else:
        bv = []; 
        for s in 'LR': bv.append(collider('boot' + s, *nets(lambda P: boot_block(P, s), J['foot' + s] - V(.2, .13, .2), J['foot' + s] + V(.28, .28, .2), .012), 1200))
        v, f = nets(pants, (-.36, .08, -.48), (.34, 1.06, .48), H); o = obj('pants', v, f); v = verts(o); c = v[np.array(faces(o))].mean(1); keep = c[:, 1] < .94
        for s in 'LR': h, k, a = LEG[s]; sg = -1 if s == 'L' else 1; keep &= ~((c[:, 2] * sg > 0) & (seg_t(c, k, a) > 1.) & (c[:, 1] < .4))
        o, _ = delete_faces(o, keep); cuts = [(V(0, .94, 0), V(0, 1, 0), lambda x: x[:, 1] > .88)]
        for s in 'LR':
            h, k, a = LEG[s]; sg = -1 if s == 'L' else 1; cuts.append((a, a - k, (lambda sg: lambda x: (x[:, 2] * sg > 0) & (x[:, 1] < .4))(sg)))
        v, ring = snap(o, cuts); rest = v.copy(); pin = (v[:, 1] > .90).astype(float); S1, S2 = [float(x) for x in os.environ.get('ST', '1.2,1.45').split(',')]
        for s in 'LR':
            h, k, a = LEG[s]; sg = -1 if s == 'L' else 1; m = np.clip((v[:, 2] * sg - .03) / .06, 0, 1) * np.clip((h[1] + .03 - v[:, 1]) / .12, 0, 1); rest += stretch_chain(v, [h, k, a], [S1, S2], m); tt = seg_t(v, k, a); pin = np.maximum(pin, ((tt > .95) & (v[:, 2] * sg > 0) & (v[:, 1] < .4)) * 1.)
        r = simulate('pants', o, rest, pin, [body] + bv, frames=int(os.environ.get('FR', 40))); save('pants_sim', v0=v, v=r, f=np.array(faces(o))); o2 = obj('r', r, faces(o)); o.hide_render = True
    preview([o2, body] + ([] if what == 'jacket' else bv), f'{WORK}/{what}.jpg', BODYVIEWS, colors=[(.55, .25, .2), (.5, .45, .4)] + [(.2, .2, .2)] * 2)
