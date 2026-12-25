// Workshop for nature.ts: random numbers, noise, the mesh builder, the painted atlas (own mip chain that keeps leaf coverage) and the
// software baker that photographs a finished near model from several sides for its far impostor. No renderer is needed for any of it.
import * as THREE from 'three';

export class Rng { private s: number; constructor(seed: number) { this.s = (seed * 2654435761) >>> 0 || 1; }
  n() { let t = (this.s = (this.s + 0x6d2b79f5) >>> 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  r(a: number, b: number) { return a + (b - a) * this.n(); } pick<T>(a: readonly T[]): T { return a[(this.n() * a.length) | 0]; } }
export const clamp = (v: number, a = 0, b = 1) => v < a ? a : v > b ? b : v, mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const h3 = (x: number, y: number, z: number) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const PT = new Uint8Array(768), PV = new Float32Array(256); { for (let i = 0; i < 256; i++) { PT[i] = i; PV[i] = i / 255; } let q = 77; for (let i = 255; i > 0; i--) { q = (Math.imul(q, 1103515245) + 12345) >>> 0; const j = (q >>> 8) % (i + 1), t = PT[i]; PT[i] = PT[j]; PT[j] = t; } PT.copyWithin(256, 0, 256); PT.copyWithin(512, 0, 256); }
/** Value noise 0..1 */
export function noise3(x: number, y: number, z: number): number {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let a = x - X, b = y - Y, c = z - Z; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); c = c * c * (3 - 2 * c);
  const x0 = X & 255, x1 = (X + 1) & 255, y0 = Y & 255, y1 = (Y + 1) & 255, z0 = Z & 255, z1 = (Z + 1) & 255, A = PT[x0], B = PT[x1], AA = PT[A + y0], AB = PT[A + y1], BA = PT[B + y0], BB = PT[B + y1];
  const n00 = PV[PT[AA + z0]], n10 = PV[PT[BA + z0]], n01 = PV[PT[AB + z0]], n11 = PV[PT[BB + z0]], m00 = PV[PT[AA + z1]], m10 = PV[PT[BA + z1]], m01 = PV[PT[AB + z1]], m11 = PV[PT[BB + z1]];
  const p0 = n00 + (n10 - n00) * a, p1 = n01 + (n11 - n01) * a, q0 = m00 + (m10 - m00) * a, q1 = m01 + (m11 - m01) * a, p = p0 + (p1 - p0) * b, q = q0 + (q1 - q0) * b; return p + (q - p) * c;
}
export const fbm3 = (x: number, y: number, z: number, o = 4) => { let s = 0, a = 0.5, t = 0; for (let i = 0; i < o; i++) { s += a * noise3(x, y, z); t += a; a *= 0.5; x = x * 2.03 + 1.7; y = y * 2.03 + 9.2; z = z * 2.03 + 4.1; } return s / t; };

/** Shared by every plant: seconds and wind strength (0 calm, 1 breeze, 3 storm). The engine sets uTime each frame. */
export const natureUniforms = { uTime: { value: 0 }, uWind: { value: 1 } };

// ---------------------------------------------------------------- mesh builder
export type V3 = [number, number, number];
export const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k], sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
/** Rectangle in an atlas, in 0..1 */
export interface Reg { u0: number; v0: number; u1: number; v1: number }
/** Vertex extras aV: occlusion 0..1, sway 0..1, how much snow lies here 0..1, light let through (cards) or glow (alien) 0..1 */
export class Geo {
  P: number[] = []; N: number[] = []; U: number[] = []; A: number[] = []; I: number[] = [];
  get tris() { return this.I.length / 3; }
  v(p: V3, n: V3, u: number, v: number, ao = 1, sway = 0, snow = 0, thru = 0): number { this.P.push(p[0], p[1], p[2]); this.N.push(n[0], n[1], n[2]); this.U.push(u, v); this.A.push(clamp(ao), clamp(sway), clamp(snow), clamp(thru)); return this.P.length / 3 - 1; }
  t(a: number, b: number, c: number) { this.I.push(a, b, c); }
  q(a: number, b: number, c: number, d: number) { this.I.push(a, b, c, a, c, d); }
  build(): THREE.BufferGeometry {
    const n = this.P.length / 3, g = new THREE.BufferGeometry(), N = new Int8Array(n * 4), U = new Uint16Array(n * 2), A = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) { const l = 127 / (Math.hypot(this.N[i * 3], this.N[i * 3 + 1], this.N[i * 3 + 2]) || 1); for (let c = 0; c < 3; c++) N[i * 4 + c] = this.N[i * 3 + c] * l; U[i * 2] = clamp(this.U[i * 2]) * 65535; U[i * 2 + 1] = clamp(this.U[i * 2 + 1]) * 65535; for (let c = 0; c < 4; c++) A[i * 4 + c] = this.A[i * 4 + c] * 255; }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2, true)); g.setAttribute('aV', new THREE.BufferAttribute(A, 4, true));
    g.setIndex(n > 65535 ? new THREE.BufferAttribute(new Uint32Array(this.I), 1) : new THREE.BufferAttribute(new Uint16Array(this.I), 1)); g.computeBoundingBox(); g.computeBoundingSphere(); g.boundingSphere!.radius *= 1.06; return g;
  }
}
export interface TubeOpt { reg: Reg; rep: number /* metres of trunk per bark tile */; around?: number /* tiles round the trunk (whole number that divides sides) */; ao?: (t: number, a: number, p: V3) => number; sway?: (p: V3) => number; snow?: (n: V3, p: V3) => number; flute?: (a: number, t: number) => number; thru?: number; cap?: boolean }
/** A bent pipe with bark. The bark tile is mirrored end to end so it repeats without a seam. */
export function tube(g: Geo, path: V3[], rad: number[], sides: number, o: TubeOpt): void {
  let ref: V3 = Math.abs(norm(sub(path[path.length - 1], path[0]))[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0]; const rings: number[][] = []; let L = 0; const ar = o.around ?? 1;
  path.forEach((p, i) => {
    const d = norm(sub(path[Math.min(path.length - 1, i + 1)], path[Math.max(0, i - 1)])), b = norm(cross(d, ref)), c = norm(cross(b, d)); ref = c; if (i) L += Math.hypot(...sub(p, path[i - 1]));
    const vv = Math.abs(((L / o.rep) % 2) - 1), ring: number[] = [], t = i / (path.length - 1);
    for (let k = 0; k <= sides; k++) for (let e = k && k < sides && k % (sides / ar) === 0 ? 0 : 1; e < 2; e++) { const a = k / sides * Math.PI * 2, r = rad[i] * (o.flute?.(a, t) ?? 1), n = norm(add(mul(c, Math.cos(a)), b, Math.sin(a))), q = add(p, n, r), pu = k / sides * ar, uu = e === 0 || k === sides ? 1 : pu - Math.floor(pu + 1e-6);
      ring.push(g.v(q, n, mix(o.reg.u0, o.reg.u1, 0.006 + 0.988 * uu), mix(o.reg.v0, o.reg.v1, 0.01 + 0.98 * vv), o.ao?.(t, a, q) ?? 1, o.sway?.(q) ?? 0, o.snow?.(n, q) ?? 0, o.thru ?? 0)); }
    rings.push(ring);
  });
  const R = (k: number) => k + Math.floor(k / (sides / ar)), Lf = (k: number) => k + Math.floor((k - 1) / (sides / ar)); // where the bark tile starts again the ring holds two vertices
  for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < sides; k++) { const k0 = R(k), k1 = Lf(k + 1), a = rings[i][k0], b = rings[i][k1], c = rings[i + 1][k1], d = rings[i + 1][k0]; if (rad[i + 1] < 1e-4) g.t(a, b, d); else { g.t(a, b, d); g.t(b, c, d); } }
  if (o.cap) { const l = rings.length - 1, n = norm(sub(path[l], path[l - 1])), c = g.v(add(path[l], n, rad[l] * 0.25), n, mix(o.reg.u0, o.reg.u1, 0.5), mix(o.reg.v0, o.reg.v1, 0.5), 1, o.sway?.(path[l]) ?? 0, o.snow?.(n, path[l]) ?? 0, o.thru ?? 0); for (let k = 0; k < sides; k++) g.t(rings[l][R(k)], rings[l][Lf(k + 1)], c); }
}
export interface BoughOpt {
  o: V3; yaw: number; pitch: number; len: number; wid: number; bend: number /* change of pitch from root to tip */; fold: number /* roof angle of the two halves, radians */; roll?: number;
  reg: Reg; segs: number; ao0: number; ao1: number; sway: number; snow: number; thru: number; flip?: boolean; puff?: number /* outward bend of the shading normals */; prof?: (t: number) => number; up?: number; single?: boolean /* flat card without a ridge line */;
}
/** One bough: a strip bent along its length with a roof-shaped cross section, so it reads from the side as well as from above. */
export function bough(g: Geo, b: BoughOpt): V3[] {
  const s = Math.sin(b.yaw), c = Math.cos(b.yaw), side0: V3 = [c, 0, -s], pts: V3[] = []; let p = b.o; const ids: number[][] = [], puff = b.puff ?? 0.6, up = b.up ?? 0.3;
  for (let i = 0; i <= b.segs; i++) {
    const t = i / b.segs, a = b.pitch + b.bend * t * (0.45 + 0.55 * t), d: V3 = [s * Math.cos(a), Math.sin(a), c * Math.cos(a)]; if (i) p = add(p, d, b.len / b.segs); pts.push(p);
    let nrm: V3 = [-s * Math.sin(a), Math.cos(a), -c * Math.sin(a)], side = side0; if (b.roll) { const cr = Math.cos(b.roll), sr = Math.sin(b.roll); side = add(mul(side0, cr), nrm, sr); nrm = add(mul(nrm, cr), side0, -sr); }
    const w = (b.prof?.(t) ?? 1), hw = b.wid * 0.5 * w, out: V3 = [s, 0, c], ao = mix(b.ao0, b.ao1, Math.pow(t, 0.8)), sw = b.sway * (0.3 + 0.7 * t), row: number[] = [];
    for (const e of b.single ? [-1, 1] : [-1, 0, 1]) { const q = e ? add(add(p, side, e * hw * Math.cos(b.fold)), nrm, -hw * Math.sin(b.fold)) : p, n = norm(add(add(add(mul(nrm, 1 - puff * 0.55), out, puff * (0.35 + 0.5 * t)), side, e * 0.4), [0, 1, 0], up));
      const vv = 0.5 + 0.5 * e * w * (b.flip ? -1 : 1); row.push(g.v(q, n, mix(b.reg.u0, b.reg.u1, 0.004 + 0.992 * t), mix(b.reg.v0, b.reg.v1, clamp(vv, 0.004, 0.996)), ao * (e ? 1 : 0.94), sw, b.snow, b.thru)); }
    ids.push(row);
  }
  for (let i = 0; i < b.segs; i++) for (let k = 0; k < ids[0].length - 1; k++) { const a = ids[i][k], d = ids[i][k + 1], e = ids[i + 1][k + 1], f = ids[i + 1][k]; g.t(a, f, d); g.t(d, f, e); }
  return pts;
}
/** Leaf-cloud card: centre, facing direction, size; normals point away from `from`. */
export function card(g: Geo, p: V3, face: V3, w: number, h: number, spin: number, reg: Reg, from: V3, o: { ao: number; sway: number; snow: number; thru: number; flip?: boolean; cup?: number }): void {
  const f = norm(face), u0 = norm(cross(Math.abs(f[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], f)), v0 = cross(f, u0), cs = Math.cos(spin), sn = Math.sin(spin), u = add(mul(u0, cs), v0, sn), v = add(mul(v0, cs), u0, -sn), id: number[] = [];
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const q = add(add(add(p, u, a * w / 2), v, b * h / 2), f, -(o.cup ?? 0) * w), n = norm(add(norm(sub(q, from)), f, 0.15)); id.push(g.v(q, n, a * (o.flip ? -1 : 1) < 0 ? reg.u0 : reg.u1, b < 0 ? reg.v1 : reg.v0, o.ao, o.sway, o.snow, o.thru)); }
  g.q(id[0], id[1], id[2], id[3]);
}

// ---------------------------------------------------------------- painted atlas
export interface Tex { map: THREE.DataTexture; data: THREE.DataTexture; atlas?: Atlas }
interface Level { w: number; h: number; c: Uint8ClampedArray; d: Uint8ClampedArray }
export const ALPHA = 0.42;
const S2L = new Float32Array(256).map((_, i) => { const v = i / 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
export const toLinear = (b: number) => S2L[b & 255], toSrgb = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055) * 255;
/** The alpha that a given share of a rectangle reaches or exceeds. */
function topShare(s: Float32Array, lw: number, x0: number, y0: number, w: number, h: number, share: number): number { const H = new Uint32Array(256); for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) H[Math.min(255, (s[(y * lw + x) * 4 + 3] * 255) | 0)]++; let n = share * w * h; for (let i = 255; i > 0; i--) { n -= H[i]; if (n <= 0) return i / 255; } return 0; }
export class Atlas {
  readonly cv: HTMLCanvasElement; readonly g: CanvasRenderingContext2D; /** snow thickness in pixels */ readonly snow: Float32Array; readonly bump: Float32Array; /** extra bump that is not snow */ readonly glow: Float32Array; readonly regs: { x: number; y: number; w: number; h: number; solid: boolean }[] = []; levels: Level[] = []; /** most that a mip may thicken thin things */ boost = 2.2;
  constructor(readonly w: number, readonly h: number) { const c = this.cv = document.createElement('canvas'); c.width = w; c.height = h; this.g = c.getContext('2d', { willReadFrequently: true })!; this.snow = new Float32Array(w * h); this.bump = new Float32Array(w * h); this.glow = new Float32Array(w * h); }
  reg(x: number, y: number, w: number, h: number, solid = false): Reg { this.regs.push({ x, y, w, h, solid }); return { u0: x / this.w, v0: y / this.h, u1: (x + w) / this.w, v1: (y + h) / this.h }; }
  /** Lump of snow, kept inside its own region */
  lump(x: number, y: number, rx: number, ry: number, ang: number, hgt: number, box: { x: number; y: number; w: number; h: number }): void {
    const R = Math.max(rx, ry), c = Math.cos(ang), s = Math.sin(ang), x0 = Math.max(box.x + 1, Math.floor(x - R)), x1 = Math.min(box.x + box.w - 2, Math.ceil(x + R)), y0 = Math.max(box.y + 1, Math.floor(y - R)), y1 = Math.min(box.y + box.h - 2, Math.ceil(y + R));
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const dx = i - x, dy = j - y, a = (dx * c + dy * s) / rx, b = (dy * c - dx * s) / ry, d = 1 - a * a - b * b; if (d <= 0) continue; const v = hgt * Math.sqrt(d), k = j * this.w + i; const u = this.snow[k], hi = v > u ? v : u, h = Math.max(0, 6 - Math.abs(v - u)); this.snow[k] = u > 0 ? Math.min(hi + h * h / 26, hi * 1.35) : v; } // lumps melt into each other
  }
  /** snowFull: thickness that counts as 1 in the data map; dataAlpha is a glow mask. */
  finish(snowFull = 9, bumpK = 1): Tex {
    const { w, h } = this, img = this.g.getImageData(0, 0, w, h).data, N = w * h; let c = new Float32Array(N * 4), d = new Float32Array(N * 4), W = w, H = h;
    // soften the snow a little so pads melt together
    const sn = this.snow, tmp = new Float32Array(N); for (let p = 0; p < 2; p++) { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = y * w + x; tmp[k] = (sn[k] * 2 + sn[x ? k - 1 : k] + sn[x < w - 1 ? k + 1 : k]) / 4; } for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = y * w + x; sn[k] = (tmp[k] * 2 + tmp[y ? k - w : k] + tmp[y < h - 1 ? k + w : k]) / 4; } }
    for (const q of this.regs) if (!q.solid) for (let y = q.y; y < q.y + q.h; y++) for (let x = q.x; x < q.x + q.w; x++) { const k = y * w + x, v = sn[k]; if (v > 0) sn[k] = Math.max(0, v - h3(x, y, 5) * 1.6 * Math.max(0, 1 - v / 9) - (h3(x >> 2, y >> 2, 9) - 0.5) * 0.8); } // ragged, crumbly rims
    for (let k = 0; k < N; k++) { const x = k % w, y = (k / w) | 0, a = Math.max(img[k * 4 + 3] / 255, clamp((sn[k] - 1.2) / 1.6)), ia = img[k * 4 + 3] > 24 ? a : 0; c[k * 4] = S2L[img[k * 4]] * ia; c[k * 4 + 1] = S2L[img[k * 4 + 1]] * ia; c[k * 4 + 2] = S2L[img[k * 4 + 2]] * ia; c[k * 4 + 3] = a;
      const H0 = (i: number) => sn[i] + this.bump[i], gx = (H0(x < w - 1 ? k + 1 : k) - H0(x ? k - 1 : k)) * 0.5 * bumpK, gy = (H0(y < h - 1 ? k + w : k) - H0(y ? k - w : k)) * 0.5 * bumpK, l = Math.hypot(gx, gy, 1); d[k * 4] = clamp(sn[k] / snowFull); d[k * 4 + 1] = -gx / l; d[k * 4 + 2] = -gy / l; d[k * 4 + 3] = this.glow[k]; }
    const cs: Float32Array[] = [c], ds: Float32Array[] = [d], sz: [number, number][] = [[w, h]];
    while (W > 16 && H > 16) { const w2 = W >> 1, h2 = H >> 1, c2 = new Float32Array(w2 * h2 * 4), d2 = new Float32Array(w2 * h2 * 4); for (let y = 0; y < h2; y++) for (let x = 0; x < w2; x++) { const a = (y * 2 * W + x * 2) * 4, b = a + 4, e = a + W * 4, f = e + 4, o = (y * w2 + x) * 4; for (let q = 0; q < 4; q++) { c2[o + q] = (c[a + q] + c[b + q] + c[e + q] + c[f + q]) / 4; d2[o + q] = (d[a + q] + d[b + q] + d[e + q] + d[f + q]) / 4; } } c = c2; d = d2; W = w2; H = h2; cs.push(c); ds.push(d); sz.push([W, H]); }
    // colour under the holes comes from the next coarser level; then alpha is scaled so each region keeps its coverage
    const cov = this.regs.map(r => { if (r.solid) return 1; let n = 0; for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) if (cs[0][(y * w + x) * 4 + 3] > ALPHA) n++; return n / (r.w * r.h); });
    const un: Float32Array[] = []; for (let L = cs.length - 1; L >= 0; L--) { const s = cs[L], [lw, lh] = sz[L], o = new Float32Array(lw * lh * 3), par = un[L + 1], pw = lw >> 1; for (let y = 0; y < lh; y++) for (let x = 0; x < lw; x++) { const k = y * lw + x, a = s[k * 4 + 3], cw = s[k * 4] + s[k * 4 + 1] + s[k * 4 + 2] > 1e-6 ? Math.min(1, a * 1.6) : 0; for (let q = 0; q < 3; q++) { const own = a > 1e-4 ? s[k * 4 + q] / a : 0; o[k * 3 + q] = par ? mix(par[((y >> 1) * pw + (x >> 1)) * 3 + q], own, cw) : own; } } un[L] = o; }
    this.levels = cs.map((s, L) => { const [lw, lh] = sz[L], C = new Uint8ClampedArray(lw * lh * 4), D = new Uint8ClampedArray(lw * lh * 4), u = un[L], dd = ds[L]; for (let k = 0; k < lw * lh; k++) { C[k * 4] = toSrgb(u[k * 3]); C[k * 4 + 1] = toSrgb(u[k * 3 + 1]); C[k * 4 + 2] = toSrgb(u[k * 3 + 2]); C[k * 4 + 3] = s[k * 4 + 3] * 255; D[k * 4] = dd[k * 4] * 255; D[k * 4 + 1] = dd[k * 4 + 1] * 127 + 128; D[k * 4 + 2] = dd[k * 4 + 2] * 127 + 128; D[k * 4 + 3] = dd[k * 4 + 3] * 255; }
      if (L) this.regs.forEach((r, i) => { const x0 = r.x >> L, y0 = r.y >> L, rw = Math.max(1, r.w >> L), rh = Math.max(1, r.h >> L); if (r.solid || cov[i] <= 0) return; const at = topShare(s, lw, x0, y0, rw, rh, cov[i]), k = clamp(ALPHA / Math.max(0.02, at), 0.7, this.boost); for (let y = y0; y < y0 + rh; y++) for (let x = x0; x < x0 + rw; x++) { const q = (y * lw + x) * 4 + 3; C[q] = s[q] * k * 255; } });
      return { w: lw, h: lh, c: C, d: D }; });
    this.cv.width = this.cv.height = 1; return { ...makeTex(this.levels), atlas: this };
  }
}
export function makeTex(l: Level[], aniso = 4): Tex {
  const one = (key: 'c' | 'd', srgb: boolean) => { const t = new THREE.DataTexture(l[0][key], l[0].w, l[0].h, THREE.RGBAFormat, THREE.UnsignedByteType); t.mipmaps = l.map(v => ({ data: v[key], width: v.w, height: v.h })) as unknown as THREE.DataTexture['mipmaps']; t.generateMipmaps = false; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = aniso; t.needsUpdate = true; return t; };
  return { map: one('c', true), data: one('d', false) };
}

// ---------------------------------------------------------------- impostor baker
/** What the baker needs to know about a surface point: linear colour, alpha, snow amount, bump in the card's own frame, glow. */
export interface Sample { r: number; g: number; b: number; a: number; snow: number; nx: number; ny: number; glow: number }
export type Shader = (o: Sample, u: number, v: number, lod: number, A: number[], vi: number, p: V3, n: V3, front: boolean) => void;
export const atlasShader = (at: Atlas): Shader => (o, u, v, lod, A, vi) => {
  const L = at.levels[Math.min(at.levels.length - 1, lod)], x = Math.min(L.w - 1, (u * L.w) | 0), y = Math.min(L.h - 1, (v * L.h) | 0), k = (y * L.w + x) * 4;
  o.r = S2L[L.c[k]]; o.g = S2L[L.c[k + 1]]; o.b = S2L[L.c[k + 2]]; o.a = L.c[k + 3] / 255; const th = 1.04 - A[vi * 4 + 2]; o.snow = A[vi * 4 + 2] > 0.01 ? smooth(th, th + 0.14, L.d[k] / 255) : 0; o.nx = (L.d[k + 1] - 128) / 127; o.ny = (L.d[k + 2] - 128) / 127; o.glow = L.d[k + 3] / 255;
};
export interface Baked { tex: Tex; geo: THREE.BufferGeometry; frames: number }
/** Photograph g from `frames` sides (orthographic) into one texture: colour + alpha, and normal.xy + occlusion + light-through. */
export function bake(g: Geo, H: number, R: number, shade: Shader, o: { frames?: number; px?: number; y0?: number; snowC?: V3; glow?: V3; texel?: number } = {}): Baked {
  const F = o.frames ?? 8, y0 = o.y0 ?? -0.15, tall = H - y0, ph = o.px ?? 256; let pw = 16; while (pw < ph * (2 * R) / tall * 0.8 && pw < 256) pw *= 2;
  const cols = F > 4 ? F / 2 : F, rows = F > 4 ? 2 : 1, SS = 2, bw = pw * SS, bh = ph * SS, TW = pw * cols, TH = ph * rows, C = new Float32Array(TW * TH * 4), D = new Float32Array(TW * TH * 4), Z = new Float32Array(bw * bh), B = new Float32Array(bw * bh * 8), n = g.P.length / 3, X = new Float32Array(n * 3), s: Sample = { r: 0, g: 0, b: 0, a: 1, snow: 0, nx: 0, ny: 0, glow: 0 }, sc = o.snowC ?? [0.86, 0.9, 0.96];
  const pxm = bh / tall, texel = o.texel ?? 0.004, lod = Math.max(0, Math.floor(Math.log2(1 / pxm / texel))), hull = new Float32Array(ph), gn: V3 = [0, 0, 0], pp: V3 = [0, 0, 0], m = new Float64Array(7);
  for (let f = 0; f < F; f++) {
    const th = f / F * Math.PI * 2, c = Math.cos(th), sn = Math.sin(th); Z.fill(-1e9); B.fill(0);
    for (let i = 0; i < n; i++) { const x = g.P[i * 3], z = g.P[i * 3 + 2]; X[i * 3] = ((x * c - z * sn) / (2 * R) + 0.5) * bw; X[i * 3 + 1] = (g.P[i * 3 + 1] - y0) / tall * bh; X[i * 3 + 2] = x * sn + z * c; }
    for (let t = 0; t < g.I.length; t += 3) {
      const a = g.I[t], b = g.I[t + 1], e = g.I[t + 2], ax = X[a * 3], ay = X[a * 3 + 1], bx = X[b * 3], by = X[b * 3 + 1], cx = X[e * 3], cy = X[e * 3 + 1], ar = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (Math.abs(ar) < 1e-5) continue;
      const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)), x1 = Math.min(bw - 1, Math.floor(Math.max(ax, bx, cx) - 0.5)), yy0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)), yy1 = Math.min(bh - 1, Math.floor(Math.max(ay, by, cy) - 0.5)), front = ar > 0;
      // card tangent frame in view space, for the painted bumps
      const du1 = g.U[b * 2] - g.U[a * 2], dv1 = g.U[b * 2 + 1] - g.U[a * 2 + 1], du2 = g.U[e * 2] - g.U[a * 2], dv2 = g.U[e * 2 + 1] - g.U[a * 2 + 1], det = du1 * dv2 - du2 * dv1; let T: V3 = [0, 0, 0], Bt: V3 = [0, 0, 0];
      if (Math.abs(det) > 1e-12) { const k = 1 / pxm, m = 2 * R / bw, e1: V3 = [(bx - ax) * m, (by - ay) * k, X[b * 3 + 2] - X[a * 3 + 2]], e2: V3 = [(cx - ax) * m, (cy - ay) * k, X[e * 3 + 2] - X[a * 3 + 2]]; T = norm(add(mul(e1, dv2 / det), e2, -dv1 / det)); Bt = norm(add(mul(e2, du1 / det), e1, -du2 / det)); }
      for (let y = yy0; y <= yy1; y++) for (let x = x0; x <= x1; x++) {
        const px = x + 0.5, py = y + 0.5, w1 = ((px - ax) * (cy - ay) - (cx - ax) * (py - ay)) / ar, w2 = ((bx - ax) * (py - ay) - (px - ax) * (by - ay)) / ar, w0 = 1 - w1 - w2; if (w0 < 0 || w1 < 0 || w2 < 0) continue;
        const k = y * bw + x, z = w0 * X[a * 3 + 2] + w1 * X[b * 3 + 2] + w2 * X[e * 3 + 2]; if (z <= Z[k]) continue;
        const vi = w0 > w1 && w0 > w2 ? a : w1 > w2 ? b : e, A3 = a * 3, B3 = b * 3, E3 = e * 3, N = g.N, P = g.P;
        const gx = gn[0] = w0 * N[A3] + w1 * N[B3] + w2 * N[E3], gy = gn[1] = w0 * N[A3 + 1] + w1 * N[B3 + 1] + w2 * N[E3 + 1], gz = gn[2] = w0 * N[A3 + 2] + w1 * N[B3 + 2] + w2 * N[E3 + 2]; pp[0] = w0 * P[A3] + w1 * P[B3] + w2 * P[E3]; pp[1] = w0 * P[A3 + 1] + w1 * P[B3 + 1] + w2 * P[E3 + 1]; pp[2] = w0 * P[A3 + 2] + w1 * P[B3 + 2] + w2 * P[E3 + 2];
        shade(s, w0 * g.U[a * 2] + w1 * g.U[b * 2] + w2 * g.U[e * 2], w0 * g.U[a * 2 + 1] + w1 * g.U[b * 2 + 1] + w2 * g.U[e * 2 + 1], lod, g.A, vi, pp, gn, front);
        if (s.a < ALPHA) continue; Z[k] = z; const ss = front ? s.snow : s.snow * 0.55, ao = w0 * g.A[a * 4] + w1 * g.A[b * 4] + w2 * g.A[e * 4], q = k * 8, l1 = 1 / (Math.hypot(gx, gy, gz) || 1), nx = (gx * c - gz * sn) * l1 + (T[0] * s.nx + Bt[0] * s.ny) * 0.8, ny = gy * l1 + (T[1] * s.nx + Bt[1] * s.ny) * 0.8, nz = (gx * sn + gz * c) * l1 + (T[2] * s.nx + Bt[2] * s.ny) * 0.8, l2 = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
        B[q] = mix(s.r, sc[0], ss); B[q + 1] = mix(s.g, sc[1], ss); B[q + 2] = mix(s.b, sc[2], ss); B[q + 3] = 1; B[q + 4] = nx * l2; B[q + 5] = ny * l2; B[q + 6] = ao; B[q + 7] = o.glow ? s.glow : g.A[vi * 4 + 3];
      }
    }
    const ox = (f % cols) * pw, oy = ((f / cols) | 0) * ph;
    for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) { let a = 0; m.fill(0); for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) { const q = ((y * SS + j) * bw + x * SS + i) * 8; if (B[q + 3]) { a++; for (let e = 0; e < 3; e++) { m[e] += B[q + e]; } for (let e = 0; e < 4; e++) m[3 + e] += B[q + 4 + e]; } }
      const k = ((oy + y) * TW + ox + x) * 4, al = a / (SS * SS); for (let e = 0; e < 3; e++) C[k + e] = m[e] / (SS * SS); C[k + 3] = al; for (let e = 0; e < 4; e++) D[k + e] = m[3 + e] / (SS * SS); if (al > 0.2) hull[y] = Math.max(hull[y], Math.abs((x + 0.5) / pw - 0.5) + 0.75 / pw); }
  }
  // mips: alpha weighted, coverage kept
  let c = C, d = D, W = TW, Hh = TH; const cs = [c], ds = [d], sz: [number, number][] = [[W, Hh]]; while (W / cols > 4 && Hh / rows > 4) { const w2 = W >> 1, h2 = Hh >> 1, c2 = new Float32Array(w2 * h2 * 4), d2 = new Float32Array(w2 * h2 * 4); for (let y = 0; y < h2; y++) for (let x = 0; x < w2; x++) for (let q = 0; q < 4; q++) { const a = (y * 2 * W + x * 2) * 4 + q, z = (y * w2 + x) * 4 + q; c2[z] = (c[a] + c[a + 4] + c[a + W * 4] + c[a + W * 4 + 4]) / 4; d2[z] = (d[a] + d[a + 4] + d[a + W * 4] + d[a + W * 4 + 4]) / 4; } c = c2; d = d2; W = w2; Hh = h2; cs.push(c); ds.push(d); sz.push([W, Hh]); }
  let on = 0; for (let k = 3; k < C.length; k += 4) if (C[k] > ALPHA) on++; const cov = on / (C.length / 4), un: Float32Array[] = [], un2: Float32Array[] = [];
  const levels: Level[] = new Array(cs.length); for (let L = cs.length - 1; L >= 0; L--) { const [lw, lh] = sz[L], s2 = cs[L], dd = ds[L], u = new Float32Array(lw * lh * 3), v = new Float32Array(lw * lh * 4), pu = un[L + 1], pv = un2[L + 1], pw2 = lw >> 1; for (let y = 0; y < lh; y++) for (let x = 0; x < lw; x++) { const k = y * lw + x, a = s2[k * 4 + 3], pk = (y >> 1) * pw2 + (x >> 1); for (let q = 0; q < 3; q++) u[k * 3 + q] = a > 0.01 ? s2[k * 4 + q] / a : pu ? pu[pk * 3 + q] : 0; for (let q = 0; q < 4; q++) v[k * 4 + q] = a > 0.01 ? dd[k * 4 + q] / a : pv ? pv[pk * 4 + q] : 0; } un[L] = u; un2[L] = v;
    let kA = 1; if (L) { kA = clamp(ALPHA / Math.max(0.03, topShare(s2, lw, 0, 0, lw, lh, cov)), 0.8, 4); }
    const c8 = new Uint8ClampedArray(lw * lh * 4), d8 = new Uint8ClampedArray(lw * lh * 4); for (let k = 0; k < lw * lh; k++) { for (let q = 0; q < 3; q++) c8[k * 4 + q] = toSrgb(u[k * 3 + q]); c8[k * 4 + 3] = s2[k * 4 + 3] * kA * 255; d8[k * 4] = v[k * 4] * 127 + 128; d8[k * 4 + 1] = v[k * 4 + 1] * 127 + 128; d8[k * 4 + 2] = v[k * 4 + 2] * 255; d8[k * 4 + 3] = v[k * 4 + 3] * 255; } levels[L] = { w: lw, h: lh, c: c8, d: d8 }; }
  // a tight six-triangle hull keeps the overdraw down; position = (across, height, 0), uv within one frame
  const G = new THREE.BufferGeometry(), ys = [0, 0.33, 0.68, 1], P: number[] = [], UV: number[] = [], idx: number[] = []; const wid = (a: number, b: number) => { let m = 0.02; for (let y = Math.max(0, Math.floor(a * ph) - 1); y <= Math.min(ph - 1, Math.ceil(b * ph)); y++) m = Math.max(m, hull[y]); return m; };
  const w3 = [wid(0, 0.33), wid(0.33, 0.68), wid(0.68, 1)]; const slope = (i: number) => { // widest line through both neighbours that still covers every row
    return i === 0 ? w3[0] : i === 3 ? wid(0.965, 1) : Math.max(wid(ys[i] - 0.02, ys[i] + 0.02)); }; const ws = [0, 1, 2, 3].map(slope); for (let s1 = 0; s1 < 3; s1++) for (let y = Math.floor(ys[s1] * ph); y < Math.min(ph, ys[s1 + 1] * ph); y++) { const t = (y / ph - ys[s1]) / (ys[s1 + 1] - ys[s1]), over = hull[y] - mix(ws[s1], ws[s1 + 1], t); if (over > 0) { ws[s1] += over; ws[s1 + 1] += over; } }
  ys.forEach((y, i) => { const hw = Math.min(0.5, ws[i]); for (const e of [-1, 1]) { P.push(e * hw * 2 * R, y0 + y * tall, 0); UV.push(0.5 + e * hw, y); } if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
  G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(P.length).fill(0).map((_, i) => i % 3 === 2 ? 1 : 0), 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); G.setIndex(idx); G.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, H / 2, 0), Math.hypot(H / 2 + 0.5, R) * 1.05); G.boundingBox = new THREE.Box3(new THREE.Vector3(-R, y0, -R), new THREE.Vector3(R, H, R));
  G.userData.grid = [cols, rows, F]; return { tex: makeTex(levels, 2), geo: G, frames: F };
}
