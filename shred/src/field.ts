// The land of one level as numbers: baked heights, features on top, everything that can be hit or collected. No three.js.
import type { LevelDef, Surface } from './level-types'; import { smooth, n2, hash2 } from './noise';
import { G, type Land, type Scene } from './ride';
export interface FKicker { x: number; z: number; w: number; len: number; h: number; yaw: number; c: number; s: number }
export interface FPatch { id: number; x: number; z: number; w: number; len: number; c: number; s: number; y: number; h(u: number, v: number): number; slick: number; name?: string; r: number; seen: number }
const ROW = 32;
export class Field {
  x0: number; z0: number; nx: number; nz: number; zTop: number; H: Float32Array; /** rock, ice, groom, powder */ A: Uint8Array; /** alt, light, shade, spare */ B: Uint8Array; sx: number; sz: number;
  kickers: FKicker[] = []; patches: FPatch[] = []; private kr = new Map<number, FKicker[]>(); private pr = new Map<number, FPatch[]>(); private hc: Float32Array; private cc: Float32Array; private hw: Float32Array;
  scene: Scene = { boxes: [], posts: [], rails: [], movers: [], coins: [], holes: [], cracks: [], geysers: [], gaps: [] }; start: { x: number; z: number; yaw: number };
  constructor(public def: LevelDef) {
    this.x0 = Math.floor(def.x0 / 2) * 2; this.zTop = 90; this.z0 = -Math.ceil((def.length + 190) / 2) * 2; const wx = Math.ceil((def.x1 - this.x0) / 2), wz = (this.zTop - this.z0) / 2, mx = wx + 1, mz = wz + 1, m = new Float32Array(mx * mz);
    for (let j = 0; j < mz; j++) for (let i = 0; i < mx; i++) m[j * mx + i] = def.height(this.x0 + i * 2, this.z0 + j * 2);
    this.nx = wx * 2 + 1; this.nz = wz * 2 + 1; const { nx, nz } = this, H = this.H = new Float32Array(nx * nz); // cubic upsample to 1 m
    const at = (i: number, j: number) => m[Math.min(mz - 1, Math.max(0, j)) * mx + Math.min(mx - 1, Math.max(0, i))], mid = (a: number, b: number, c: number, d: number) => (-a + 9 * b + 9 * c - d) / 16;
    for (let j = 0; j < mz; j++) { const o = j * 2 * nx; for (let i = 0; i < mx; i++) { H[o + i * 2] = m[j * mx + i]; if (i < wx) H[o + i * 2 + 1] = mid(at(i - 1, j), at(i, j), at(i + 1, j), at(i + 2, j)); } }
    for (let j = 0; j < wz; j++) { const a = Math.max(0, j - 1) * 2 * nx, b = j * 2 * nx, c = (j + 1) * 2 * nx, d = Math.min(wz, j + 2) * 2 * nx, o = (j * 2 + 1) * nx; for (let i = 0; i < nx; i++) H[o + i] = mid(H[a + i], H[b + i], H[c + i], H[d + i]); }
    this.sx = mx; this.sz = mz; this.A = new Uint8Array(mx * mz * 4); this.B = new Uint8Array(mx * mz * 4); const S: Surface = { rock: 0, ice: 0, groom: 0, powder: 0.5, alt: 0 };
    for (let j = 0; j < mz; j++) for (let i = 0; i < mx; i++) { const x = this.x0 + i * 2, z = this.z0 + j * 2, gx = (at(i + 1, j) - at(i - 1, j)) / 4, gz = (at(i, j + 1) - at(i, j - 1)) / 4, sl = Math.hypot(gx, gz), c = def.center(z), hw = def.half(z), inside = smooth(1.15, 0.75, Math.abs(x - c) / hw); S.ice = 0; S.alt = 0; S.groom = 0; S.powder = 0.35 + 0.5 * (1 - inside); S.rock = smooth(0.95, 1.35, sl + (n2(x * 0.13, z * 0.13) - 0.5) * 0.5); def.surface?.(x, z, at(i, j), sl, S); const k = (j * mx + i) * 4, q = (v: number) => Math.max(0, Math.min(255, v * 255)); this.A[k] = q(S.rock); this.A[k + 1] = q(S.ice); this.A[k + 2] = q(S.groom); this.A[k + 3] = q(S.powder); this.B[k] = q(S.alt); this.B[k + 3] = 255; }
    const n = nz; this.cc = new Float32Array(n); this.hc = new Float32Array(n); this.hw = new Float32Array(n); for (let j = 0; j < n; j++) { this.cc[j] = def.center(this.z0 + j); this.hw[j] = def.half(this.z0 + j); } for (let j = 0; j < n; j++) { const a = Math.max(0, j - 6), b = Math.min(n - 1, j + 6); this.hc[j] = Math.atan((this.cc[a] - this.cc[b]) / (b - a)); }
    this.start = { x: def.center(-4), z: 0, yaw: this.heading(0, -4) };
  }
  private zi(z: number) { return Math.min(this.nz - 1, Math.max(0, Math.round(z - this.z0))); }
  heading = (_x: number, z: number) => this.hc[this.zi(z)]; centre = (z: number) => this.cc[this.zi(z)]; half = (z: number) => this.hw[this.zi(z)];
  /** Snow surface without kickers and patches. */
  base(x: number, z: number): number {
    const u = x - this.x0, v = z - this.z0, nx = this.nx; if (u < 0 || v < 0 || u > nx - 1.001 || v > this.nz - 1.001) return this.def.height(x, z); const i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * nx + i, H = this.H;
    // same triangles as the mesh: diagonal from (i,j+1) to (i+1,j)
    return f + g <= 1 ? H[k] + (H[k + 1] - H[k]) * f + (H[k + nx] - H[k]) * g : H[k + nx + 1] + (H[k + nx] - H[k + nx + 1]) * (1 - f) + (H[k + 1] - H[k + nx + 1]) * (1 - g);
  }
  kick(k: FKicker, x: number, z: number): number { const dx = x - k.x, dz = z - k.z, back = -(dx * k.s - dz * k.c), side = dx * k.c + dz * k.s; if (back < 0 || back > k.len) return 0; const a = Math.abs(side); if (a > k.w / 2 + 0.8) return 0; const t = 1 - back / k.len; return k.h * t * t * (1 - smooth(k.w / 2 - 0.3, k.w / 2 + 0.8, a)); }
  snow(x: number, z: number): number { let y = this.base(x, z); const l = this.kr.get(Math.floor(z / ROW)); if (l) for (const k of l) y += this.kick(k, x, z); return y; }
  under(x: number, z: number, y: number): FPatch | null { const l = this.pr.get(Math.floor(z / ROW)); if (!l) return null; let best: FPatch | null = null, by = -1e9; for (const p of l) { const dx = x - p.x, dz = z - p.z; if (dx * dx + dz * dz > p.r * p.r) continue; const v = dx * p.s - dz * p.c, u = dx * p.c + dz * p.s; if (v < 0 || v > p.len || Math.abs(u) > p.w / 2) continue; const h = p.y + p.h(u, v); if (y >= h - 0.75 && h > by) { by = h; best = p; } } this.ph = by; return best; }
  private ph = 0;
  ground = (x: number, z: number, y?: number): number => { const g = this.snow(x, z); if (y === undefined || !this.patches.length) return g; return this.under(x, z, y) && this.ph > g ? this.ph : g; };
  private sample(t: Uint8Array, c: number, x: number, z: number) { const i = Math.round((x - this.x0) / 2), j = Math.round((z - this.z0) / 2); return i < 0 || j < 0 || i >= this.sx || j >= this.sz ? 0 : t[(j * this.sx + i) * 4 + c] / 255; }
  ice = (x: number, z: number) => this.sample(this.A, 1, x, z); powder = (x: number, z: number) => this.sample(this.A, 3, x, z) * (1 - this.sample(this.A, 2, x, z)); alt = (x: number, z: number) => this.sample(this.B, 0, x, z); rock = (x: number, z: number) => this.sample(this.A, 0, x, z);
  /** Change heights inside a rectangle. */
  sculpt(x0: number, x1: number, z0: number, z1: number, f: (x: number, z: number) => number) { const a = Math.max(0, Math.ceil(x0 - this.x0)), b = Math.min(this.nx - 1, Math.floor(x1 - this.x0)), c = Math.max(0, Math.ceil(z0 - this.z0)), d = Math.min(this.nz - 1, Math.floor(z1 - this.z0)); for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) this.H[j * this.nx + i] += f(this.x0 + i, this.z0 + j); }
  mound(x: number, z: number, rx: number, rz: number, h: number) { this.sculpt(x - rx, x + rx, z - rz, z + rz, (a, b) => { const u = (a - x) / rx, v = (b - z) / rz, d = u * u + v * v; if (d >= 1) return 0; const k = 1 - d; return h * k * k * (3 - 2 * k); }); }
  bank(x0: number, x1: number, z0: number, z1: number, h: number) { const alongZ = z1 - z0 > x1 - x0; this.sculpt(x0, x1, z0, z1, (x, z) => { const u = alongZ ? (x - x0) / (x1 - x0) : (z - z0) / (z1 - z0), e = alongZ ? Math.min(z - z0, z1 - z) : Math.min(x - x0, x1 - x); return h * Math.sin(Math.PI * u) ** 2 * smooth(0, 6, e); }); }
  private put<T>(m: Map<number, T[]>, z: number, r: number, o: T) { for (let q = Math.floor((z - r) / ROW); q <= Math.floor((z + r) / ROW); q++) { let l = m.get(q); if (!l) m.set(q, l = []); l.push(o); } }
  addKicker(x: number, z: number, w: number, len: number, h: number, yaw: number) { const k: FKicker = { x, z, w, len, h, yaw, c: Math.cos(yaw), s: Math.sin(yaw) }; this.kickers.push(k); this.put(this.kr, z, len + w, k); return k; }
  addPatch(x: number, z: number, w: number, len: number, yaw: number, h: (u: number, v: number) => number, slick: number, name?: string) { const p: FPatch = { id: this.patches.length + 1, x, z, w, len, c: Math.cos(yaw), s: Math.sin(yaw), y: this.snow(x, z), h, slick, name, r: Math.hypot(w / 2, len) + 0.5, seen: 0 }; this.patches.push(p); this.put(this.pr, z, p.r, p); return p; }
  /** The start line is levelled a little so you never roll off before the countdown. */
  land(): Land {
    const d = this.def, lim: [number, number] = [0, 0], lo = this.x0 + 4, hi = this.x0 + this.nx - 5; return { ground: this.ground, heading: this.heading, g: G * (d.gravity ?? 1), start: this.start, finishZ: -d.length, par: d.par, limits: () => { lim[0] = lo; lim[1] = hi; return lim; }, zMin: this.z0 + 6, rules: d.rules, ice: this.ice, powder: this.powder, alt: this.alt, centre: this.centre, half: this.half, patch: (x, z, y) => { const p = this.patches.length ? this.under(x, z, y) : null; return p && this.ph > this.snow(x, z) - 0.02 ? p : null; } };
  }
  /** Seeded generator for this level. */
  rng() { let s = 1; for (const c of this.def.id) s = (s * 31 + c.charCodeAt(0)) % 2147483646 + 1; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
  /** Forest cells: jittered 5 m grid. */
  forest(cb: (x: number, z: number, y: number, r: number, r2: number) => void, reach = 0) { const f = this.def.forest; if (!f) return; const C = 5, i0 = Math.floor((this.x0 - reach) / C), i1 = Math.ceil((this.x0 + this.nx + reach) / C), j0 = Math.floor(this.z0 / C), j1 = Math.ceil(this.zTop / C); for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { const r = hash2(i, j), x = (i + 0.15 + 0.7 * hash2(i + 7919, j)) * C, z = (j + 0.15 + 0.7 * hash2(i, j + 6151)) * C, inside = x > this.x0 + 2 && x < this.x0 + this.nx - 3 && z > this.z0 + 2 && z < this.zTop - 2; const y = inside ? this.base(x, z) : this.def.height(x, z), e = 2, s = inside ? Math.hypot(this.base(x + e, z) - this.base(x - e, z), this.base(x, z + e) - this.base(x, z - e)) / (2 * e) : 0.3; const p = f(x, z, y, s); if (r < p) cb(x, z, y, r / p, hash2(i + 31, j + 57)); } }
}
