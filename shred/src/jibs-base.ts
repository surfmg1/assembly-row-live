// Where a feature meets the hill: a local frame (u right, v downhill, heights over the feature's own level), snow building and the Kit calls.
import * as THREE from 'three';
import type { Kit, Opt, Pt, Grade } from './level-types';
import { landMaterial } from './landmat';
import { Mesh, channels, jibMaterial, jibSnow, jibUniforms, type Look } from './jibs-mesh';

/** The engine may set these; every one is optional. note 0..9 runs up a major pentatonic scale over two octaves (NOTES gives Hz). */
export interface JibHooks { onNote?: (note: number, hz: number, x: number, y: number, z: number) => void; onBonk?: (what: string, x: number, y: number, z: number, speed: number) => void; onRing?: (index: number, of: number, x: number, y: number, z: number) => void }
export const jibHooks: JibHooks = {};
export const NOTES = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21].map(n => 261.63 * Math.pow(2, n / 12));

export const clamp = (v: number, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a: number, b: number, t: number) => a + (b - a) * t, smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Kicker shape 0..1: rolls in from flat, steepest at the lip (1.4 x the average). */
export const kick = (t: number) => { t = clamp(t); return t * t * (1.6 - 0.6 * t); };
/** Ramp that levels off at the top. */
export const ease = (t: number) => { t = clamp(t); return t * t * (3 - 2 * t); };
export type H2 = (u: number, v: number) => number;
type V3 = [number, number, number];
export const BURIED = -60; // patch height that says: nothing here
export interface JibInfo { name: string; len: number; w: number; clear: number; run: number; grades: Grade[] }
export type Build = (j: J) => void;

let snowFor: import('./level-types').GroundLook | null = null, snowMat: THREE.Material | null = null; // the engine's own snow, one material per level
export class J {
  readonly X: number; readonly Z: number; readonly yaw: number; readonly y0: number; readonly s: number; readonly slope: number; readonly ang: number; readonly cos: number;
  hard = new Mesh(); clear = new Mesh(); snowM = new Mesh(); group = new THREE.Group(); private ch: { value: Float32Array } | null = null; private updates: ((t: number, dt: number, u: number, v: number, y: number, sp: number) => void)[] = [];
  private grid: Float32Array; private nu: number; private nv: number; private uMax: number; private lift = 0; private c: number; private sn: number; private rn = 1; readonly hi: boolean;
  constructor(public k: Kit, public info: JibInfo, x: number, z: number, public o: Opt, public id: string) {
    this.X = x; this.Z = z; this.yaw = o.yaw ?? Math.atan((k.centre(z - 5) - k.centre(z + 5)) / 10); this.s = 1; this.c = Math.cos(this.yaw); this.sn = Math.sin(this.yaw); this.y0 = k.ground(x, z); this.hi = k.quality === 'high'; this.rn = Math.abs(Math.sin(x * 12.9 + z * 78.2) * 43758.5) % 1 + 0.001;
    this.uMax = info.w / 2 + 8; this.nu = Math.ceil(this.uMax * 2) + 1; this.nv = Math.ceil(info.len) + 14; this.grid = new Float32Array(this.nu * this.nv); for (let j = 0; j < this.nv; j++) for (let i = 0; i < this.nu; i++) { const [a, b] = this.W(i - this.uMax, j - 6); this.grid[j * this.nu + i] = k.ground(a, b) - this.y0; }
    const L = info.len; this.slope = clamp((this.g(0, L) - this.g(0, 0)) / L, -0.9, 0.3); for (let v = 0; v <= L; v += 1) this.lift = Math.max(this.lift, this.g(0, v) - this.slope * v); this.ang = Math.atan(this.slope); this.cos = Math.cos(this.ang);
    jibUniforms.uSnowJ.value.set(k.level.ground.snow); if (snowFor !== k.level.ground) { snowFor = k.level.ground; snowMat = landMaterial(snowFor, null, 'feature'); }
  }
  /** Repeatable random 0..1 of this feature. */
  r(): number { this.rn = (this.rn * 9301.7 + 0.49297) % 1; return this.rn; }
  rr(a: number, b: number) { return a + (b - a) * this.r(); }
  /** Local (right, downhill) to world x, z. */
  W(u: number, v: number): [number, number] { return [this.X + u * this.c + v * this.sn, this.Z + u * this.sn - v * this.c]; }
  /** Bare ground height over the origin. */
  g(u: number, v: number): number { const a = clamp(u + this.uMax, 0, this.nu - 1.001), b = clamp(v + 6, 0, this.nv - 1.001), i = Math.floor(a), j = Math.floor(b), f = a - i, h = b - j, G = this.grid, n = this.nu, k = j * n + i; return (G[k] * (1 - f) + G[k + 1] * f) * (1 - h) + (G[k + n] * (1 - f) + G[k + n + 1] * f) * h; }
  /** The feature's own straight hill line; features are measured from here. */
  L(v: number): number { return this.slope * v + this.lift; }
  /** Vertical height of a plane that lies a metres square off the hill line. */
  top(a: number, v: number): number { return this.L(v) + a / this.cos; }
  /** Draw in a frame that lies on the hill at v0, tilted with it. Inside: x right, y square off the hill, z = -metres downhill. */
  onHill(v0: number, fn: () => void, u = 0, m: Mesh = this.hard, yaw = 0): void { m.at([u, this.L(v0), -v0], new THREE.Matrix4().makeRotationX(this.ang).multiply(new THREE.Matrix4().makeRotationY(-yaw)), fn); }
  /** Draw upright (plumb) at u, v, a metres over the hill line. */
  plumb(u: number, v: number, a: number, fn: () => void, m: Mesh = this.hard, yaw = 0): void { m.at([u, this.L(v) + a, -v], [0, -yaw, 0], fn); }
  /** Local point, height over the origin. */
  p(u: number, y: number, v: number): V3 { return [u, y, -v]; }

  // --- Kit calls in local terms. Heights y are over the origin; converted with whatever the ground is right now.
  private up(u: number, y: number, v: number): Pt { const [x, z] = this.W(u, v); return [x, this.y0 + y - this.k.ground(x, z), z]; }
  rail(pts: [number, number, number][] /* u, y, v */, name: string, coins = false): void { this.k.rail(pts.map(p => this.up(p[0], p[1], p[2])), { style: 'none', name, coins }); }
  /** Rideable sheet over u0..u1, v0..v1 with H(u, v) over the origin. */
  patch(u0: number, u1: number, v0: number, v1: number, H: H2, name?: string, slick = 0): void {
    const um = (u0 + u1) / 2, [x, z] = this.W(um, v0), d = this.y0 - this.k.ground(x, z); this.k.patch(x, z, { w: u1 - u0, len: v1 - v0, yaw: this.yaw, h: (u, v) => H(u + um, v + v0) + d, mesh: new THREE.Object3D(), slick, name });
  }
  coins(pts: [number, number, number][]): void { this.k.coins(pts.map(p => this.up(p[0], p[1], p[2]))); }
  gap(name: string, u: number, v0: number, v1: number, half: number, pts: number): void { const [x, a] = this.W(u, v0), [x2, b] = this.W(u, v1); if (a - b > 0.5) this.k.gap(name, (x + x2) / 2, a, b, half + Math.abs(x2 - x) / 2, pts); }
  /** Solid box in local terms; turned features are cut into short pieces. ya and yb over the origin (yb may follow v). */
  box(u0: number, u1: number, v0: number, v1: number, ya: number | ((v: number) => number), yb: number | ((v: number) => number)): void {
    const steep = typeof yb === 'function' || typeof ya === 'function' || Math.abs(this.sn) > 0.05, n = steep ? Math.max(1, Math.ceil((v1 - v0) / 1.6)) : 1, m = Math.abs(this.sn) > 0.05 ? Math.max(1, Math.ceil((u1 - u0) / 1.6)) : 1, f = (q: number | ((v: number) => number), v: number) => typeof q === 'function' ? q(v) : q;
    for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { const a = lerp(v0, v1, j / n), b = lerp(v0, v1, (j + 1) / n), c = lerp(u0, u1, i / m), d = lerp(u0, u1, (i + 1) / m), P = [this.W(c, a), this.W(d, a), this.W(c, b), this.W(d, b)], xs = P.map(p => p[0]), zs = P.map(p => p[1]); this.k.box(Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs), this.y0 + Math.min(f(ya, a), f(ya, b)), this.y0 + Math.min(f(yb, a), f(yb, b))); }
  }
  /** Knock-over prop from the shared set. */
  prop(kind: 'cone' | 'barrel' | 'snowman' | 'present' | 'fence' | 'bench', u: number, v: number, o: { y?: number; yaw?: number; s?: number; soft?: boolean } = {}): void { const [x, z] = this.W(u, v); this.k.prop(kind, x, z, { y: o.y === undefined ? undefined : this.up(u, o.y, v)[1], yaw: this.yaw + (o.yaw ?? 0), s: o.s, soft: o.soft ?? true }); }
  light(u: number, v: number, r: number, i: number): void { const [x, z] = this.W(u, v); this.k.light(x, z, r, i); }
  /** Light channels 1..23 of the glow class; this feature then gets a material of its own. */
  lights(): Float32Array { return (this.ch ??= channels()).value; }
  /** Per frame, with the rider in local terms: u, v and height over the origin. */
  tick(fn: (t: number, dt: number, u: number, v: number, y: number, sp: number) => void): void { this.updates.push(fn); }
  world(u: number, y: number, v: number): V3 { const [x, z] = this.W(u, v); return [x, this.y0 + y, z]; }

  // --- snow
  /** A heightfield of snow: mesh and (unless ride is false) rideable patch. front closes the downhill edge with a cut face. */
  snow(u0: number, u1: number, v0: number, v1: number, H: H2, o: { nu?: number; nv?: number; us?: number[]; vs?: number[]; front?: boolean; ride?: boolean; name?: string; tint?: (u: number, v: number) => string } = {}): void {
    const q = this.hi ? 1 : 0.7, range = (a: number, b: number, n: number, extra: number[] = []) => [...Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n), ...extra.filter(e => e > a && e < b)].sort((p, r) => p - r).filter((e, i, A) => !i || e - A[i - 1] > 0.02);
    const us = range(u0, u1, Math.round((o.nu ?? 24) * q), o.us), vs = range(v0, v1, Math.round((o.nv ?? Math.ceil((v1 - v0) * 1.6)) * q), o.vs), m = this.snowM, S = us.length, b0 = m.P.length / 3, e = 0.12;
    const Y = (u: number, v: number) => { const h = H(u, v), g = this.g(u, v); return h < g - 0.02 ? g - Math.min(0.35, 0.06 + (g - h) * 0.5) : h; };
    for (const v of vs) for (const u of us) { const y = Y(u, v), du = (Y(u + e, v) - Y(u - e, v)) / (2 * e), va = Math.max(v0, v - e), vb = Math.min(v1, v + e), dv = (Y(u, vb) - Y(u, va)) / (vb - va); m.vert([u, y, -v], [-du, 1, dv], [u, v, 99, 99], { m: 'snow', c: o.tint?.(u, v) ?? '#ffffff' }); }
    for (let j = 0; j < vs.length - 1; j++) for (let i = 0; i < S - 1; i++) { const a = b0 + j * S + i, vm = (vs[j] + vs[j + 1]) / 2, um = (us[i] + us[i + 1]) / 2; if (H(um, vm) < this.g(um, vm) - 1.2 && H(us[i], vs[j]) < this.g(us[i], vs[j]) - 0.6 && H(us[i + 1], vs[j + 1]) < this.g(us[i + 1], vs[j + 1]) - 0.6) continue; m.tri(a, a + 1, a + S + 1); m.tri(a, a + S + 1, a + S); }
    if (o.front) for (let i = 0; i < S - 1; i++) { // shovelled front face: leans back under the lip and is chopped into steps
      const f = (u: number, t: number): V3 => { const y1 = H(u, v1), y2 = this.g(u, v1) - 0.25, h = Math.max(0, y1 - y2), ch = 0.09 * Math.sin(u * 5.1 + t * 7) * Math.sin(u * 2.3 + 1.7) * Math.sin(t * 3.1); return [u, Math.max(y1, y2) - h * t, -(v1 - 0.10 * h * Math.sin(t * 2.2) + ch * Math.min(1, h))]; };
      for (let j = 0; j < 4; j++) { const a = f(us[i + 1], (j + 1) / 4), b = f(us[i], (j + 1) / 4), c = f(us[i], j / 4), d = f(us[i + 1], j / 4); if (Math.abs(a[1] - d[1]) + Math.abs(b[1] - c[1]) < 0.01) continue; const N = (u: number, t: number): V3 => { const p = f(u - 0.1, t), r = f(u + 0.1, t), s = f(u, t + 0.03), w = f(u, t - 0.03), x: V3 = [r[0] - p[0], r[1] - p[1], r[2] - p[2]], y: V3 = [w[0] - s[0], w[1] - s[1], w[2] - s[2]]; const n: V3 = [-(x[1] * y[2] - x[2] * y[1]), -(x[2] * y[0] - x[0] * y[2]), -(x[0] * y[1] - x[1] * y[0])]; const g = n[2] < 0 ? 1 : -1; return [n[0] * g, n[1] * g, n[2] * g]; }; m.quad(a, b, c, d, { m: 'snow', c: '#e9eef6' }, { n: [N(us[i + 1], (j + 1) / 4), N(us[i], (j + 1) / 4), N(us[i], j / 4), N(us[i + 1], j / 4)] }); } }
    if (o.ride !== false) this.patch(u0, u1, v0, v1, H, o.name);
  }
  /** Height of a built ramp at u: full height inside w, then a shovelled bank down to the snow. */
  flank(u: number, w: number, h: number): number { const d = Math.abs(u) - w / 2; if (d <= 0) return h; const r = 0.35 + h * 0.85; return d >= r ? BURIED : h * (1 - ease(d / r)); }
  /** A snow ramp from the ground at v0 up to `h` over the hill line at v0+len. Returns its height function and lip half width with banks. */
  ramp(v0: number, len: number, w: number, h: number, o: { u?: number; shape?: (t: number) => number; front?: boolean; dye?: string | null; over?: number; end?: number; taper?: number; name?: string } = {}): H2 {
    const c = o.u ?? 0, sh = o.shape ?? kick, end = o.end ?? h, sw = 0.35 + h * 0.85, tail = o.over ?? 0, H: H2 = (u, v) => {
      const t = (v - v0) / len, a = t < 1 ? h * sh(t) : lerp(h, end, tail ? (v - v0 - len) / tail : 0), wv = w + (o.taper ?? 0) * (1 - clamp(t)), y = this.flank(u - c, wv, a); if (y === BURIED) return BURIED; const k = smooth(0, 0.35, t), g = this.g(u, v); return lerp(g, this.L(v), k) + y - 0.02 * (1 - clamp(t * 12)); };
    const sg = (o.taper ?? 0) / 2, hw = w / 2, us: number[] = []; for (const s of [-1, 1]) for (const d of [hw - 0.02, hw + sw * 0.25, hw + sw * 0.5, hw + sw * 0.75, hw + sw * 0.95]) us.push(c + s * d);
    this.snow(c - hw - sg - sw, c + hw + sg + sw, v0, v0 + len + tail, H, { nu: Math.max(10, Math.round((w + 2 * sw) * 1.5)), us, nv: Math.ceil(len * 1.4), front: o.front ?? true, name: o.name });
    if (o.dye !== null) { const L1 = v0 + len + tail, D = o.dye ?? BLUE; this.dye(H, [[c - hw, L1 - 0.16], [c + hw, L1 - 0.16]], 0.42, D); this.dye(H, [[c - hw + 0.1, v0 + len * 0.25], [c - hw + 0.1, L1 - 0.1]], 0.2, D); this.dye(H, [[c + hw - 0.1, v0 + len * 0.25], [c + hw - 0.1, L1 - 0.1]], 0.2, D); }
    return H;
  }
  /** Stripe of dyed snow laid on a surface along local points. */
  dye(H: H2, pts: [number, number][], w: number, c = BLUE): void {
    const P: [number, number][] = []; for (let i = 0; i < pts.length - 1; i++) { const [a, b] = pts[i], [d, e] = pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(d - a, e - b) / 0.45)); for (let k = i ? 1 : 0; k <= n; k++) P.push([a + (d - a) * k / n, b + (e - b) * k / n]); }
    const m = this.hard, base = m.P.length / 3, n = P.length; let len = 0, tot = 0; for (let i = 1; i < n; i++) tot += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
    for (let i = 0; i < n; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = (b[1] - a[1]) / l, y = -(b[0] - a[0]) / l; if (i) len += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
      for (let s = 0; s < 3; s++) { const o = (s - 1) * w / 2, u = P[i][0] - x * o, v = P[i][1] - y * o, e = 0.15, h = H(u, v), q = h < this.g(u, v) - 0.3 ? this.g(u, v) - 0.3 : h, d = (p: number, r: number) => { const z = H(p, r); return z < q - 1 || z > q + 1 ? q : z; }; m.vert([u, q + 0.014, -v], [-(d(u + e, v) - d(u - e, v)) / (2 * e), 1, (d(u, v + e) - d(u, v - e)) / (2 * e)], [s * w / 2, len + 0.02, w, tot + 0.04], { m: 'dye', c }); } }
    for (let i = 0; i < n - 1; i++) for (let s = 0; s < 2; s++) { const a = base + i * 3 + s, v0 = this.hard.P, up = (v0[(a + 1) * 3] - v0[a * 3]) * -(v0[(a + 3) * 3 + 2] - v0[a * 3 + 2]) + (v0[(a + 1) * 3 + 2] - v0[a * 3 + 2]) * (v0[(a + 3) * 3] - v0[a * 3]); if (up > 0) { m.tri(a, a + 1, a + 4); m.tri(a, a + 4, a + 3); } else { m.tri(a, a + 4, a + 1); m.tri(a, a + 3, a + 4); } }
  }
  /** Drift of snow heaped against something. Looks only. */
  drift(u: number, v: number, ru: number, rv: number, h: number, base?: number): void {
    const m = this.snowM, B = base; m.sheet((s, t) => { const a = s * Math.PI * 2, r = 1 - t, x = u + Math.cos(a) * ru * r, y = v + Math.sin(a) * rv * r, k = (1 - r * r) * (1 - r * 0.25) * (1 + 0.18 * Math.sin(a * 3 + u) * r); return [x, (B ?? this.g(x, y)) - (B === undefined ? 0.07 : 0.03) + h * k, -y]; }, 12, 4, { m: 'snow' }, { wrap: true, size: [6, 3] });
  }
  /** Bamboo pole with a coloured flag: marks lips and landings. */
  flag(u: number, v: number, c = '#ff6a1f', H?: H2): void { const y = H ? Math.max(H(u, v), this.g(u, v)) : this.g(u, v); this.hard.tube([[u, y - 0.2, -v], [u + 0.02, y + 1.5, -v + 0.03]], 0.014, { c: '#c9a35c', m: 'wood', wear: 0.4 }, { sides: 5 }); this.hard.sheet((s, t) => [u + 0.02 + s * 0.42, y + 1.46 - t * 0.28 - s * 0.05, -v + 0.03 + 0.05 * Math.sin(s * 7) * s], 4, 1, { c, m: 'matte' }, { thick: 0.006 }); }
  /** Snow-packed foot under a post. */
  foot(u: number, v: number, r = 0.3): void { this.drift(u, v, r, r * 1.25, r * 0.55); }
  /** Finished: hand meshes and updates to the engine. */
  done(): void {
    const g = this.group, put = (m: Mesh, mat: THREE.Material, cast: boolean) => { if (!m.I.length) return; const o = new THREE.Mesh(m.build(), mat); o.castShadow = cast; o.receiveShadow = true; o.name = 'jib:' + this.id; g.add(o); };
    put(this.hard, jibMaterial(false, this.ch ?? undefined), true); put(this.snowM, jibSnow(snowMat), true); put(this.clear, jibMaterial(true, this.ch ?? undefined), false);
    g.position.set(this.X, this.y0, this.Z); g.rotation.y = -this.yaw; g.name = 'jib:' + this.id; g.traverse(o => { o.updateMatrix(); });
    const U = this.updates; if (!U.length) { this.k.add(g); return; }
    this.k.add(g, (t, dt, r) => { jibUniforms.uTimeJ.value = t; const dx = r.x - this.X, dz = r.z - this.Z; if (dx * dx + dz * dz > 90000) return; const u = dx * this.c + dz * this.sn, v = dx * this.sn - dz * this.c; for (const f of U) f(t, dt, u, v, r.y - this.y0, r.speed); });
  }
}
export const BLUE = '#1d7fe0', TEAL = '#0fb3b0', PINK = '#ff5aa0', RED = '#d8202a';
export const curve = (n: number, f: (t: number) => V3): V3[] => Array.from({ length: n + 1 }, (_, i) => f(i / n));
export type { Look };
