// Fast deterministic value noise for terrain.
const P = new Uint8Array(65536); { let s = 1337; for (let i = 0; i < 65536; i++) { s = (s * 16807) % 2147483647; P[i] = s >>> 11 & 255; } }
export function n2(x: number, y: number): number { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = i & 255, b = (i + 1) & 255, c = (j & 255) << 8, d = ((j + 1) & 255) << 8; const p = P[a + c], q = P[b + c], r = P[a + d], s = P[b + d]; return ((p + (q - p) * u) * (1 - v) + (r + (s - r) * u) * v) / 255; }
/** 0..1, o octaves */
export function fbm(x: number, y: number, o = 4): number { let a = 0.5, s = 0, t = 0; for (let i = 0; i < o; i++) { s += a * n2(x, y); t += a; const q = x * 1.62 - y * 1.17 + 13.7; y = x * 1.17 + y * 1.62 + 7.3; x = q; a *= 0.5; } return s / t; }
/** Sharp-crested ridges, 0..1 */
export function ridged(x: number, y: number, o = 4): number { let a = 0.5, s = 0, t = 0, w = 1; for (let i = 0; i < o; i++) { let r = 1 - Math.abs(2 * n2(x, y) - 1); r *= r; s += a * r * w; t += a; w = Math.min(1, r * 1.6); const q = x * 1.62 - y * 1.17 + 3.1; y = x * 1.17 + y * 1.62 + 5.9; x = q; a *= 0.5; } return s / t; }
export const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const hash2 = (i: number, j: number) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
/** Height profile down the hill from [z, slope] knots (slope = drop per metre going downhill). Returns height at z with y(zEnd) = 0. Knots sorted from high z to low z. */
export function profile(knots: [number, number][], end: number): (z: number) => number {
  const top = knots[0][0] + 400, n = Math.ceil((top - end) / 2) + 400, t = new Float64Array(n + 1); let y = 0; const z0 = end - 400;
  const sl = (z: number) => { if (z >= knots[0][0]) return knots[0][1]; for (let i = 0; i < knots.length - 1; i++) { const a = knots[i], b = knots[i + 1]; if (z <= a[0] && z >= b[0]) { const u = (a[0] - z) / (a[0] - b[0] || 1); return a[1] + (b[1] - a[1]) * u; } } return knots[knots.length - 1][1]; };
  for (let i = 0; i <= n; i++) { t[i] = y; y += sl(z0 + i * 2 + 1) * 2; } const off = t[200]; for (let i = 0; i <= n; i++) t[i] -= off;
  return z => { const u = Math.min(n - 1e-6, Math.max(0, (z - z0) / 2)), i = Math.floor(u), f = u - i; return t[i] * (1 - f) + t[i + 1] * f; };
}
/** Smooth curve through [z, x] knots (any order of z descending), for the course line. */
export function curve(knots: [number, number][]): (z: number) => number {
  const k = knots.slice().sort((a, b) => b[0] - a[0]); return z => { if (z >= k[0][0]) return k[0][1]; const m = k.length; if (z <= k[m - 1][0]) return k[m - 1][1]; let i = 0; while (z < k[i + 1][0]) i++; const p1 = k[i], p2 = k[i + 1], p0 = k[i - 1] || p1, p3 = k[i + 2] || p2, u = (p1[0] - z) / (p1[0] - p2[0]); const m1 = i ? (p2[1] - p0[1]) / (p0[0] - p2[0]) : 0, m2 = i + 2 < m ? (p3[1] - p1[1]) / (p1[0] - p3[0]) : 0, L = p1[0] - p2[0], u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * p1[1] + (u3 - 2 * u2 + u) * m1 * L + (-2 * u3 + 3 * u2) * p2[1] + (u3 - u2) * m2 * L; };
}
