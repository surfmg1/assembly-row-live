"""Stage 1: pose the CC0 base body into the riding bind pose, solve the joints, save body + weights."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rider_lib import *
reset(); ob, of, og = base_obj(); n = len(ob)
SOLE = .068                                           # foot sole above the snow (board + baseplate + boot sole)
STANCE = .275; DUCK = math.radians(14)
def build(male, race=(.6, .2, .2)):
    v, J = human(male, .62, .47, race, 1.76); sh = V(0, 0, 0)
    # slight stylisation: bigger head and hands read better from 5 m
    W = mh_weights(n); dense = np.zeros((n, len(BONES)))
    for k, (i, w) in W.items(): dense[i, B[bone_of(k)]] += w
    dense /= np.maximum(dense.sum(1, keepdims=True), 1e-9)
    j = {'hips': (J['upperleg01.L'] + J['upperleg01.R']) / 2 + V(0, .03, 0), 'spine': J['spine04'], 'chest': J['spine02'], 'neck': J['neck01'], 'head': J['head']}
    for s in 'LR':
        j['clav' + s] = J['clavicle.' + s]; j['uarm' + s] = J['upperarm01.' + s]; j['larm' + s] = J['lowerarm01.' + s]; j['hand' + s] = J['wrist.' + s]
        j['uleg' + s] = J['upperleg01.' + s]; j['lleg' + s] = J['lowerleg01.' + s]; j['foot' + s] = J['foot.' + s]
    hw = dense[:, B['head']]; v += ((v - j['head']) * .05) * hw[:, None]
    for s in 'LR': w = dense[:, B['hand' + s]]; v += ((v - j['hand' + s]) * .08) * w[:, None]
    # finger curl (relaxed grip) while the hand is still in the source pose
    for s in 'LR':
        palm = J['finger3-1.' + s] - j['hand' + s]; across = J['finger2-1.' + s] - J['finger5-1.' + s]; ax = np.cross(np.cross(palm, across), palm); ax /= np.linalg.norm(ax)
        nrm = np.cross(palm, across); nrm /= np.linalg.norm(nrm)
        if s == 'R': nrm = -nrm
        T = {}
        for fi in range(1, 6):
            R = np.eye(3); t = np.zeros(3); chain = []
            for k in range(1, 4):
                b = f'finger{fi}-{k}.{s}'; p = J[b]; d = J[b + '>'] - J[b]; d /= np.linalg.norm(d)
                a = (28, 34, 22)[k - 1] if fi > 1 else (8, 14, 14)[k - 1]; axis = np.cross(d, nrm)
                if fi == 1: axis = np.cross(d, nrm * .6 + across / np.linalg.norm(across) * -.6)
                r = rotm(axis / np.linalg.norm(axis), math.radians(a)); q = R @ p + t; Rn = (R @ r @ R.T) @ R; t = q - Rn @ p; R = Rn; T[b] = (R, t)
        nv = np.zeros_like(v); tot = np.zeros(n)
        for b, (R, t) in T.items():
            i, w = W[b]; nv[i] += (v[i] @ R.T + t) * w[:, None]; tot[i] += w
        v = v * (1 - tot)[:, None] + nv
    # ---- target joints
    q = {}; q['footL'] = V(-.045, SOLE + j['footL'][1], -STANCE); q['footR'] = V(-.045, SOLE + j['footR'][1], STANCE)
    hip = V(-.10, .885, .0); q['hips'] = hip; lean = rotm(V(0, 0, 1), math.radians(-13)); Rb = {'hips': rotm(V(0, 0, 1), math.radians(-6)), 'spine': rotm(V(0, 0, 1), math.radians(-11)), 'chest': lean, 'neck': rotm(V(0, 0, 1), math.radians(-8)), 'head': np.eye(3)}
    par = {'spine': 'hips', 'chest': 'spine', 'neck': 'chest', 'head': 'neck', 'clavL': 'chest', 'clavR': 'chest', 'uarmL': 'clavL', 'uarmR': 'clavR', 'ulegL': 'hips', 'ulegR': 'hips'}
    Rb['clavL'] = Rb['clavR'] = Rb['chest']
    for b in ('spine', 'chest', 'neck', 'head', 'clavL', 'clavR', 'uarmL', 'uarmR', 'ulegL', 'ulegR'): q[b] = q[par[b]] + Rb[par[b]] @ (j[b] - j[par[b]])
    for s, sg in (('L', -1), ('R', 1)):
        l1 = np.linalg.norm(j['lleg' + s] - j['uleg' + s]); l2 = np.linalg.norm(j['foot' + s] - j['lleg' + s]); a, c = q['uleg' + s], q['foot' + s]; d = c - a; L = np.linalg.norm(d); print(s, 'leg', l1, l2, 'reach', L)
        x = (l1 * l1 - l2 * l2 + L * L) / (2 * L); h = math.sqrt(max(0, l1 * l1 - x * x)); pole = V(math.cos(DUCK), 0, sg * math.sin(DUCK) * 1.6); dn = d / L; pole -= dn * (pole @ dn); pole /= np.linalg.norm(pole)
        q['lleg' + s] = a + dn * x + pole * h; Rf = rotm(V(0, 1, 0), -sg * DUCK); fwd0 = V(1, 0, 0)
        def seg(p0, p1, q0, q1, hint0, hint1):
            A = frame(y=p1 - p0, x=hint0); C = frame(y=q1 - q0, x=hint1); return C @ A.T
        Rb['uleg' + s] = seg(j['uleg' + s], j['lleg' + s], q['uleg' + s], q['lleg' + s], fwd0, pole); Rb['lleg' + s] = seg(j['lleg' + s], j['foot' + s], q['lleg' + s], q['foot' + s], fwd0, pole); Rb['foot' + s] = Rf
        # arms: A-pose, elbows a little bent
        a1 = np.linalg.norm(j['larm' + s] - j['uarm' + s]); a2 = np.linalg.norm(j['hand' + s] - j['larm' + s]); d1 = V(-.06, -.74, sg * .67); d1 /= np.linalg.norm(d1); d2 = V(.36, -.76, sg * .52); d2 /= np.linalg.norm(d2)
        q['larm' + s] = q['uarm' + s] + d1 * a1; q['hand' + s] = q['larm' + s] + d2 * a2
        o1 = j['larm' + s] - j['uarm' + s]; o2 = j['hand' + s] - j['larm' + s]
        Rb['uarm' + s] = aim(o1, d1); Rb['larm' + s] = aim(Rb['uarm' + s] @ o2, d2) @ Rb['uarm' + s]; Rb['hand' + s] = Rb['larm' + s]
    out = np.zeros_like(v)
    for b, i in B.items():
        if b in q: out += dense[:, i:i + 1] * ((v - j[b]) @ Rb[b].T + q[b])
    return out, dense, q, Rb, J, j
vM, dense, q, Rb, J, j = build(.86); vF, _, qF, *_ = build(.06)
# feminine head aligned to the masculine neck
vF += q['head'] - qF['head']
body = [f for f, g in zip(of, og) if g == 'body']; eyes = [f for f, g in zip(of, og) if g in ('helper-l-eye', 'helper-r-eye')]
o = obj('body', out := vM, body); print({k: np.round(p, 3).tolist() for k, p in q.items()})
save('body', v=vM, vF=vF, w=dense, faces=np.array(body), eyes=np.array(eyes), joints=np.array([q.get(b, q['chest']) for b in BONES]), hand=np.array([Rb['handL'], Rb['handR']]), headtail=J['head>'])
