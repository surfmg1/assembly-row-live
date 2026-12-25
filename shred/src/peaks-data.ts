// Unpacks assets/peaks.glb (written by tools/peaks/sculpt.c) and turns a sculpted patch into a light adaptive mesh plus texel-sharp normal and mask maps.
import * as THREE from 'three';
// @ts-ignore binary import, see tools/build.mjs
import glb from '../assets/peaks.glb';
type Chan = [number, number, number, number, number, number]; // offset, 5 predictor weights
export interface PatchInfo { k: 'h' | 'w' | 's' | 'c'; n: number; W: number; D: number; a: number; b: number; o: [number, number, number]; q: number; p: number[]; ax: number[]; d: Chan; s: Chan; x?: Chan; c: Chan }
const bytes = glb as unknown as Uint8Array; let table: Record<string, PatchInfo[]> | null = null, bin: Uint8Array = bytes;
function open() { if (!table) { const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), jl = v.getUint32(12, true); table = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + jl))).extras.peaks; bin = bytes.subarray(28 + jl); } return table!; }
export const patchesOf = (id: string): PatchInfo[] => open()[id] || [];

/** Adaptive binary range decoder, mirror of encode() in tools/peaks/pack.h. */
function decode(ch: Chan, n: number): Int32Array {
  const [off, c0, c1, c2, c3, c4] = ch, b = bin; let pos = off + 1, rng = 0xffffffff, code = 0; for (let i = 0; i < 4; i++) code = ((code << 8) | b[pos++]) >>> 0;
  const P1 = new Uint16Array(16 * 24).fill(2048), P2 = new Uint16Array(24).fill(2048), out = new Int32Array(n * n), er = new Int32Array(n * n);
  const raw = (k: number) => { let v = 0; while (k--) { rng >>>= 1; if (code >= rng) { code = (code - rng) >>> 0; v = v * 2 + 1; } else v *= 2; while (rng < 16777216) { rng = (rng << 8) >>> 0; code = ((code << 8) | b[pos++]) >>> 0; } } return v; };
  const bit = (P: Uint16Array, i: number) => { const p = P[i], bd = (rng >>> 12) * p; let r = 0; if (code < bd) { rng = bd; P[i] = p + ((4096 - p) >> 4); } else { code = (code - bd) >>> 0; rng = (rng - bd) >>> 0; P[i] = p - (p >> 4); r = 1; } while (rng < 16777216) { rng = (rng << 8) >>> 0; code = ((code << 8) | b[pos++]) >>> 0; } return r; };
  for (let y = 0, id = 0; y < n; y++) for (let x = 0; x < n; x++, id++) {
    const q0 = x ? out[id - 1] : y ? out[id - n] : 0, q1 = y ? out[id - n] : q0, q2 = x && y ? out[id - n - 1] : q0, q3 = y && x < n - 1 ? out[id - n + 1] : q1, q4 = x > 1 ? out[id - 2] : q0, q5 = y > 1 ? out[id - 2 * n] : q1;
    const pr = q0 + ((512 + c0 * (q1 - q0) + c1 * (q2 - q0) + c2 * (q3 - q0) + c3 * (q4 - q0) + c4 * (q5 - q0)) >> 10);
    let s = (x ? er[id - 1] : 0) * 2 + (y ? er[id - n] * 2 : 0) + (x && y ? er[id - n - 1] : 0) + (y && x < n - 1 ? er[id - n + 1] : 0), c = 0; while (s) { c++; s = (s * 2 / 3) | 0; } if (c > 15) c = 15;
    let k = 0; while (k < 23 && bit(P1, c * 24 + k)) k++; let m = 0; if (k) { m = bit(P2, k) << (k - 1); if (k > 1) m += raw(k - 1); m += (1 << k) - 1; } er[id] = m; out[id] = pr + (m && raw(1) ? -m : m); }
  return out;
}
const crm = (a: number, b: number, c: number, d: number, t: number) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
const cub = (s: number, a: number) => a * s + (1 - a) * s * s * s;
function axisAt(p: PatchInfo, v: number, o: THREE.Vector3) { const k = p.ax.length / 3, t0 = Math.min(1, Math.max(0, v)) * (k - 1), i = Math.min(t0 | 0, k - 2), t = t0 - i, g = (q: number, e: number) => p.ax[Math.min(k - 1, Math.max(0, i + q)) * 3 + e]; return o.set(crm(g(-1, 0), g(0, 0), g(1, 0), g(2, 0), t), crm(g(-1, 1), g(0, 1), g(1, 1), g(2, 1), t), crm(g(-1, 2), g(0, 2), g(1, 2), g(2, 2), t)); }
/** Positions of all texels, mirror of frame() in kit.h. */
function positions(p: PatchInfo, d: Int32Array): Float32Array {
  const n = p.n, P = new Float32Array(n * n * 3), [ox, oy, oz] = p.o, q = p.q, m = n - 1; const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), T = new THREE.Vector3(), R = new THREE.Vector3(), G = new THREE.Vector3();
  for (let j = 0, k = 0, id = 0; j < n; j++) { const v = j / m, t = v * 2 - 1; if (p.k === 'c') { axisAt(p, 1 - v, A); axisAt(p, 1.02 - v, B); axisAt(p, 0.98 - v, C); T.copy(B).sub(C).normalize(); R.set(p.p[0], p.p[1], p.p[2]).cross(T).normalize(); G.copy(T).cross(R); }
    for (let i = 0; i < n; i++, id++) { const u = i / m, s = u * 2 - 1, r = d[id] * q;
      if (p.k === 'h') { P[k++] = ox + cub(s, p.a) * p.W / 2; P[k++] = oy + r; P[k++] = oz + cub(t, p.b) * p.D / 2; }
      else if (p.k === 'w') { P[k++] = ox + cub(s, p.a) * p.W / 2; P[k++] = oy + (1 - v) * p.D; P[k++] = oz + r; }
      else if (p.k === 's') { const th = p.p[0] + (p.p[1] - p.p[0]) * u, ph = p.p[2] + (p.p[3] - p.p[2]) * (1 - v), x = Math.sin(th) * Math.cos(ph) * p.p[4], y = Math.sin(ph) * p.p[5], z = Math.cos(th) * Math.cos(ph) * p.p[6], l = r / Math.hypot(x, y, z); P[k++] = ox + x * l; P[k++] = oy + y * l; P[k++] = oz + z * l; }
      else { const th = s * Math.PI, c = Math.cos(th) * r, e = Math.sin(th) * r; P[k++] = A.x + R.x * c + G.x * e; P[k++] = A.y + R.y * c + G.y * e; P[k++] = A.z + R.z * c + G.z * e; } } }
  return P;
}
function boxBlur(h: Float32Array, n: number, r: number) { const t = new Float32Array(n), w = 1 / (2 * r + 1), cl = (k: number) => k < 0 ? 0 : k > n - 1 ? n - 1 : k; for (let ax = 0; ax < 2; ax++) for (let q = 0; q < n; q++) { const st = ax ? n : 1, b = ax ? q : q * n; let s = 0; for (let k = -r; k <= r; k++) s += h[b + st * cl(k)]; for (let k = 0; k < n; k++) { t[k] = s * w; s += h[b + st * cl(k + r + 1)] - h[b + st * cl(k - r)]; } for (let k = 0; k < n; k++) h[b + st * k] = t[k]; } }
function tex(data: Uint8Array, n: number, wrap: boolean) { const t = new THREE.DataTexture(data, n, n, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; if (wrap) t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true; return t; }

/** Right-triangulated irregular mesh over the texel grid: big triangles on smooth snow, tiny ones along crests. */
function triangulate(P: Float32Array, N: Uint8Array, n: number, flat: boolean, budget: number): { keep: Int32Array; index: Uint32Array; count: number } {
  const m = n - 1, E = new Float32Array(n * n), total = m * m * 2 - 2, parents = total - m * m, co = new Uint16Array(total * 4);
  for (let i = 0; i < total; i++) { let id = i + 2, ax = 0, ay = 0, bx = 0, by = 0, cx = 0, cy = 0; if (id & 1) bx = by = cx = m; else ax = ay = cy = m; while ((id >>= 1) > 1) { const mx = (ax + bx) >> 1, my = (ay + by) >> 1; if (id & 1) { bx = ax; by = ay; ax = cx; ay = cy; } else { ax = bx; ay = by; bx = cx; by = cy; } cx = mx; cy = my; } co[i * 4] = ax; co[i * 4 + 1] = ay; co[i * 4 + 2] = bx; co[i * 4 + 3] = by; }
  for (let i = total - 1; i >= 0; i--) { const k = i * 4, ax = co[k], ay = co[k + 1], bx = co[k + 2], by = co[k + 3], mx = (ax + bx) >> 1, my = (ay + by) >> 1, cx = mx + my - ay, cy = my + ax - mx, M = my * n + mx, a = (ay * n + ax) * 3, b = (by * n + bx) * 3, c = M * 3;
    const dy = P[c + 1] - (P[a + 1] + P[b + 1]) / 2; let e = Math.abs(dy); if (!flat) { const dx = P[c] - (P[a] + P[b]) / 2, dz = P[c + 2] - (P[a + 2] + P[b + 2]) / 2; e = Math.hypot(dx, dy, dz); } if (N[M * 4 + 2] < 100) e *= N[M * 4 + 2] < 60 ? 0.3 : 0.55; if (e > E[M]) E[M] = e;
    if (i < parents) { const l = ((ay + cy) >> 1) * n + ((ax + cx) >> 1), r = ((by + cy) >> 1) * n + ((bx + cx) >> 1); E[M] = Math.max(E[M], E[l], E[r]); } }
  let lim = 1, cnt = 0; const walk = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number, leaf: ((a: number, b: number, c: number) => void) | null) => { const mx = (ax + bx) >> 1, my = (ay + by) >> 1; if (Math.abs(ax - cx) + Math.abs(ay - cy) > 1 && E[my * n + mx] > lim) { walk(cx, cy, ax, ay, mx, my, leaf); walk(bx, by, cx, cy, mx, my, leaf); } else { cnt++; if (leaf) leaf(ay * n + ax, by * n + bx, cy * n + cx); } };
  const run = (leaf: ((a: number, b: number, c: number) => void) | null) => { cnt = 0; walk(0, 0, m, m, m, 0, leaf); walk(m, m, 0, 0, 0, m, leaf); };
  let lo = 0.01, hi = 200; for (let k = 0; k < 11; k++) { lim = Math.sqrt(lo * hi); run(null); if (cnt > budget) lo = lim; else hi = lim; } lim = hi; run(null);
  const index = new Uint32Array(cnt * 3), map = new Int32Array(n * n).fill(-1), keep = new Int32Array(n * n); let nk = 0, ni = 0; const id = (v: number) => map[v] < 0 ? (keep[nk] = v, map[v] = nk++) : map[v]; run((a, b, c) => { index[ni++] = id(a); index[ni++] = id(b); index[ni++] = id(c); });
  return { keep: keep.subarray(0, nk), index, count: cnt };
}
export interface Baked { geometry: THREE.BufferGeometry; nrm: THREE.DataTexture; mask: THREE.DataTexture; tris: number }
export function bakePatch(p: PatchInfo, budget: number): Baked {
  const n = p.n, d = decode(p.d, n), P = positions(p, d), wrap = p.k === 'c' || (p.k === 's' && p.p[1] - p.p[0] > 6.2);
  const cav = new Float32Array(n * n); for (let i = 0; i < n * n; i++) cav[i] = d[i] * p.q; const cb = cav.slice(); boxBlur(cb, n, 5); boxBlur(cb, n, 5);
  const N = new Uint8Array(n * n * 4), size = p.k === 'h' ? p.W / n : 6;
  for (let j = 0, id = 0; j < n; j++) for (let i = 0; i < n; i++, id++) { const l = i ? id - 1 : wrap ? id + n - 2 : id, r = i < n - 1 ? id + 1 : wrap ? id - n + 2 : id, u = j ? id - n : id, w = j < n - 1 ? id + n : id, ax = P[r * 3] - P[l * 3], ay = P[r * 3 + 1] - P[l * 3 + 1], az = P[r * 3 + 2] - P[l * 3 + 2], bx = P[w * 3] - P[u * 3], by = P[w * 3 + 1] - P[u * 3 + 1], bz = P[w * 3 + 2] - P[u * 3 + 2];
    const x = by * az - bz * ay, y = bz * ax - bx * az, z = bx * ay - by * ax, k = 127.5 / (Math.sqrt(x * x + y * y + z * z) || 1); N[id * 4] = x * k + 127.5; N[id * 4 + 1] = y * k + 127.5; N[id * 4 + 2] = z * k + 127.5; N[id * 4 + 3] = Math.max(0, Math.min(255, 127.5 + (cav[id] - cb[id]) / size * 60)); }
  const s = decode(p.s, (n - 1) / 2 + 1), x = p.x ? decode(p.x, (n - 1) / 2 + 1) : null, c = decode(p.c, 129), h = (n - 1) / 2 + 1, M = new Uint8Array(h * h * 4), f = 128 / (h - 1);
  for (let j = 0, id = 0; j < h; j++) for (let i = 0; i < h; i++, id++) { const u = i * f, v = j * f, I = Math.min(127, u | 0), J = Math.min(127, v | 0), a = u - I, b = v - J, q = J * 129 + I; M[id * 4] = s[id] * 8.2; M[id * 4 + 1] = x ? x[id] * 4.04 : 0; M[id * 4 + 2] = 6.3 * ((c[q] * (1 - a) + c[q + 1] * a) * (1 - b) + (c[q + 129] * (1 - a) + c[q + 130] * a) * b); M[id * 4 + 3] = 255; }
  const { keep, index, count } = triangulate(P, N, n, p.k === 'h', budget), pos = new Float32Array(keep.length * 3), uv = new Float32Array(keep.length * 2);
  for (let k = 0; k < keep.length; k++) { const v = keep[k]; pos[k * 3] = P[v * 3]; pos[k * 3 + 1] = P[v * 3 + 1]; pos[k * 3 + 2] = P[v * 3 + 2]; uv[k * 2] = (v % n + 0.5) / n; uv[k * 2 + 1] = (((v / n) | 0) + 0.5) / n; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(keep.length < 65536 ? new Uint16Array(index) : index, 1)); g.computeBoundingSphere(); g.computeBoundingBox();
  const nrm = tex(N, n, wrap), mask = tex(M, h, wrap); g.addEventListener('dispose', () => { nrm.dispose(); mask.dispose(); }); return { geometry: g, nrm, mask, tris: count };
}
