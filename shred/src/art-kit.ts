// Drawing kit shared by the painters: colour maths, seeded random, paths, a built-in geometric stroke font, print textures.
export type C = CanvasRenderingContext2D;
export const TAU = Math.PI * 2;
export const rng = (seed: number) => { let a = seed >>> 0; return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
export const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };

const channels = (h: string): [number, number, number] => { const n = parseInt(h.length === 4 ? h[1] + h[1] + h[2] + h[2] + h[3] + h[3] : h.slice(1, 7), 16) || 0; return [n >> 16, n >> 8 & 255, n & 255]; };
export const mix = (a: string, b: string, t: number) => { const p = channels(a), q = channels(b); return '#' + p.map((v, i) => Math.round(Math.min(255, Math.max(0, v + (q[i] - v) * t))).toString(16).padStart(2, '0')).join(''); };
export const dark = (a: string, t: number) => mix(a, '#0a0c18', t);
export const light = (a: string, t: number) => mix(a, '#ffffff', t);
export const alpha = (a: string, t: number) => { const p = channels(a); return `rgba(${p[0]},${p[1]},${p[2]},${t})`; };
export const luma = (a: string) => { const p = channels(a); return (p[0] * .3 + p[1] * .59 + p[2] * .11) / 255; };

const cache = new Map<string, Path2D>();
/** SVG path string to Path2D, cached. */
export const P = (d: string) => { let p = cache.get(d); if (!p) cache.set(d, p = new Path2D(d)); return p; };
/** Fill and/or stroke a path. */
export function ink(c: C, path: Path2D | string, fill?: string | CanvasGradient | CanvasPattern | null, stroke?: string | null, lw = 8) {
  const p = typeof path === 'string' ? P(path) : path;
  if (fill) { c.fillStyle = fill; c.fill(p); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(p); }
}
export const line = (c: C, d: string, col: string, lw: number, cap: CanvasLineCap = 'round') => { c.strokeStyle = col; c.lineWidth = lw; c.lineCap = cap; c.lineJoin = 'round'; c.stroke(P(d)); };
export const disc = (c: C, x: number, y: number, r: number, fill?: string | CanvasGradient | null, stroke?: string | null, lw = 8, ry = r, rot = 0) => {
  c.beginPath(); c.ellipse(x, y, Math.max(0, r), Math.max(0, ry), rot, 0, TAU); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
};
export const rect = (c: C, x: number, y: number, w: number, h: number, fill: string | CanvasGradient) => { c.fillStyle = fill; c.fillRect(x, y, w, h); };
export const grad = (c: C, x0: number, y0: number, x1: number, y1: number, ...stops: string[]) => { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(stops.length < 2 ? 0 : i / (stops.length - 1), s)); return g; };
export const radial = (c: C, x: number, y: number, r0: number, r1: number, ...stops: string[]) => { const g = c.createRadialGradient(x, y, r0, x, y, r1); stops.forEach((s, i) => g.addColorStop(stops.length < 2 ? 0 : i / (stops.length - 1), s)); return g; };
/** Run fn in a moved, rotated, scaled frame. */
export const at = (c: C, x: number, y: number, rot: number, s: number | [number, number], fn: () => void) => { c.save(); c.translate(x, y); if (rot) c.rotate(rot); if (typeof s === 'number') { if (s !== 1) c.scale(s, s); } else c.scale(s[0], s[1]); fn(); c.restore(); };
export const clip = (c: C, path: Path2D | string, fn: () => void) => { c.save(); c.clip(typeof path === 'string' ? P(path) : path); fn(); c.restore(); };
/** Smooth curve through points (Catmull-Rom). */
export function curve(pts: number[][], closed = false, k = 1 / 6): Path2D {
  const p = new Path2D(), n = pts.length, g = (i: number) => closed ? pts[(i + n) % n] : pts[Math.min(n - 1, Math.max(0, i))];
  p.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < (closed ? n : n - 1); i++) { const a = g(i - 1), b = g(i), d = g(i + 1), e = g(i + 2); p.bezierCurveTo(b[0] + (d[0] - a[0]) * k, b[1] + (d[1] - a[1]) * k, d[0] - (e[0] - b[0]) * k, d[1] - (e[1] - b[1]) * k, d[0], d[1]); }
  if (closed) p.closePath();
  return p;
}
export const polygon = (pts: number[][]) => { const p = new Path2D(); pts.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); p.closePath(); return p; };
/** Points evenly spaced along a smooth curve, with the direction of travel: [x, y, angle, t]. */
export function walk(pts: number[][], n: number): [number, number, number, number][] {
  const dense: number[][] = [], m = pts.length - 1, S = 24;
  for (let i = 0; i < m; i++) for (let j = 0; j < S; j++) {
    const t = j / S, a = pts[Math.max(0, i - 1)], b = pts[i], d = pts[i + 1], e = pts[Math.min(m, i + 2)], f = (k: number) => .5 * (2 * b[k] + (d[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * d[k] - e[k]) * t * t + (3 * b[k] - a[k] - 3 * d[k] + e[k]) * t * t * t);
    dense.push([f(0), f(1)]);
  }
  dense.push(pts[m]);
  const len = [0]; for (let i = 1; i < dense.length; i++) len.push(len[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]));
  const out: [number, number, number, number][] = []; let k = 1;
  for (let i = 0; i < n; i++) {
    const s = len[len.length - 1] * i / (n - 1); while (k < len.length - 1 && len[k] < s) k++;
    const u = (s - len[k - 1]) / Math.max(1e-6, len[k] - len[k - 1]), a = dense[k - 1], b = dense[k];
    out.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, Math.atan2(b[1] - a[1], b[0] - a[0]), i / (n - 1)]);
  }
  return out;
}

export function layer(w: number, h: number): { cv: HTMLCanvasElement; c: C } { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w)); cv.height = Math.max(1, Math.round(h)); return { cv, c: cv.getContext('2d')! }; }

/** Smooth value noise, optionally periodic. */
export function noise(seed: number, period = 256) {
  const r = rng(seed), t = new Float32Array(4096); for (let i = 0; i < 4096; i++) t[i] = r();
  const v = (x: number, y: number) => t[(((x % period) + period) % period) * 57 + (((y % period) + period) % period) * 131 & 4095];
  return (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, w = y - j, a = u * u * (3 - 2 * u), b = w * w * (3 - 2 * w); return (v(i, j) * (1 - a) + v(i + 1, j) * a) * (1 - b) + (v(i, j + 1) * (1 - a) + v(i + 1, j + 1) * a) * b; };
}
/** Contour lines of a scalar field on a grid (marching squares). One path per level. */
export function contours(f: (x: number, y: number) => number, w: number, h: number, cell: number, levels: number[]): Path2D[] {
  const nx = Math.ceil(w / cell), ny = Math.ceil(h / cell), g = new Float32Array((nx + 1) * (ny + 1));
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) g[j * (nx + 1) + i] = f(i * cell, j * cell);
  return levels.map(L => {
    const p = new Path2D();
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const k = j * (nx + 1) + i, a = g[k] - L, b = g[k + 1] - L, d = g[k + nx + 1] - L, e = g[k + nx + 2] - L, m = (a > 0 ? 1 : 0) | (b > 0 ? 2 : 0) | (e > 0 ? 4 : 0) | (d > 0 ? 8 : 0);
      if (!m || m === 15) continue;
      const x = i * cell, y = j * cell, T = [x + cell * a / (a - b), y], R = [x + cell, y + cell * b / (b - e)], B = [x + cell * d / (d - e), y + cell], Q = [x, y + cell * a / (a - d)];
      const s = (u: number[], v: number[]) => { p.moveTo(u[0], u[1]); p.lineTo(v[0], v[1]); };
      if (m === 1 || m === 14) s(Q, T); else if (m === 2 || m === 13) s(T, R); else if (m === 4 || m === 11) s(R, B); else if (m === 8 || m === 7) s(B, Q); else if (m === 3 || m === 12) s(Q, R); else if (m === 6 || m === 9) s(T, B);
      else if (m === 5) { s(Q, T); s(R, B); } else { s(T, R); s(B, Q); }
    }
    return p;
  });
}
/** Halftone dots over a box; size(u,v) is 0..1 with u,v 0..1 across the box. */
export function halftone(c: C, x: number, y: number, w: number, h: number, step: number, col: string, size: (u: number, v: number) => number, ang = Math.PI / 4) {
  const cs = Math.cos(ang), sn = Math.sin(ang), R = Math.hypot(w, h) / 2, cx = x + w / 2, cy = y + h / 2; c.fillStyle = col; c.beginPath();
  for (let a = -R; a < R; a += step) for (let b = -R; b < R; b += step) {
    const px = cx + a * cs - b * sn, py = cy + a * sn + b * cs; if (px < x - step || px > x + w + step || py < y - step || py > y + h + step) continue;
    const r = Math.min(1, Math.max(0, size((px - x) / w, (py - y) / h))) * step * .72; if (r > .5) { c.moveTo(px + r, py); c.arc(px, py, r, 0, TAU); }
  }
  c.fill();
}
/** Dry-ink speckle: tiny flecks in a colour, for screen print and woodblock looks. */
export function specks(c: C, x: number, y: number, w: number, h: number, n: number, col: string, max: number, seed: number) {
  const r = rng(seed); c.fillStyle = col; c.beginPath();
  for (let i = 0; i < n; i++) { const s = .6 + r() * r() * max, px = x + r() * w, py = y + r() * h; c.moveTo(px + s, py); c.lineTo(px + s * r(), py + s); c.lineTo(px - s * .8, py + s * .4 * r()); c.lineTo(px - s * .2, py - s * .9); }
  c.fill();
}
export const star = (n: number, R: number, r: number, rot = -Math.PI / 2) => { const p = new Path2D(); for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, q = i % 2 ? r : R; if (i) p.lineTo(Math.cos(a) * q, Math.sin(a) * q); else p.moveTo(Math.cos(a) * q, Math.sin(a) * q); } p.closePath(); return p; };
/** Six-armed snowflake, radius 100, to be stroked. kind 0..3 */
export const FLAKES = ['M0 0V-96M0 -40L-26 -62M0 -40L26 -62M0 -64L-20 -82M0 -64L20 -82', 'M0 0V-92M0 -30L-30 -48M0 -30L30 -48M0 -56L-18 -74M0 -56L18 -74M-10 -96H10', 'M0 0V-70M0 -44L-34 -62M0 -44L34 -62M0 -70L-14 -84L0 -98L14 -84Z', 'M0 0V-96M0 -26L-22 -38V-60M0 -26L22 -38V-60M0 -70L-14 -84M0 -70L14 -84'];
export function flake(c: C, x: number, y: number, r: number, col: string, lw = 10, kind = 0, rot = 0) { c.save(); c.translate(x, y); c.rotate(rot); c.scale(r / 100, r / 100); for (let i = 0; i < 6; i++) { line(c, FLAKES[kind % 4], col, lw); c.rotate(TAU / 6); } c.restore(); }

// A small monoline typeface on a 4 x 6 grid, so lettering looks the same on every device.
const GLYPH: Record<string, string> = {
  A: 'M0 6V2Q0 0 2 0Q4 0 4 2V6M0 3.8H4', B: 'M0 0V6H2.3Q4 6 4 4.5Q4 3 2.3 3H0M0 0H2.1Q3.7 0 3.7 1.5Q3.7 3 2.1 3', C: 'M4 1.7Q4 0 2 0Q0 0 0 2V4Q0 6 2 6Q4 6 4 4.3', D: 'M0 0V6H1.8Q4 6 4 4V2Q4 0 1.8 0Z', E: 'M4 0H0V6H4M0 3H3.2',
  F: 'M4 0H0V6M0 3H3.2', G: 'M4 1.6Q4 0 2 0Q0 0 0 2V4Q0 6 2 6Q4 6 4 4V3.2H2.3', H: 'M0 0V6M4 0V6M0 3H4', I: 'M2 0V6', J: 'M4 0V4Q4 6 2 6Q0 6 0 4.4', K: 'M0 0V6M4 0L0 3.6M1.4 2.4L4 6', L: 'M0 0V6H4', M: 'M0 6V0L2.5 3.6L5 0V6', N: 'M0 6V0L4 6V0',
  O: 'M2 0Q4 0 4 2V4Q4 6 2 6Q0 6 0 4V2Q0 0 2 0Z', P: 'M0 6V0H2.2Q4 0 4 1.7Q4 3.4 2.2 3.4H0', Q: 'M2 0Q4 0 4 2V4Q4 6 2 6Q0 6 0 4V2Q0 0 2 0ZM2.4 4.4L4 6.3', R: 'M0 6V0H2.2Q4 0 4 1.7Q4 3.4 2.2 3.4H0M2 3.4L4 6', S: 'M4 1.4Q4 0 2 0Q0 0 0 1.5Q0 3 2 3Q4 3 4 4.5Q4 6 2 6Q0 6 0 4.6',
  T: 'M0 0H4M2 0V6', U: 'M0 0V4Q0 6 2 6Q4 6 4 4V0', V: 'M0 0L2 6L4 0', W: 'M0 0L1.5 6L3 1.2L4.5 6L6 0', X: 'M0 0L4 6M4 0L0 6', Y: 'M0 0L2 3L4 0M2 3V6', Z: 'M0 0H4L0 6H4', '0': 'M2 0Q4 0 4 2V4Q4 6 2 6Q0 6 0 4V2Q0 0 2 0Z', '1': 'M.6 1.2L2 0V6', '2': 'M0 1.6Q0 0 2 0Q4 0 4 1.7Q4 3 2.5 4L0 6H4',
  '3': 'M0 0H4L2 2.4Q4 2.4 4 4.2Q4 6 2 6Q0 6 0 4.6', '4': 'M3 6V0L0 4.2H4', '5': 'M4 0H.4V2.5H2Q4 2.5 4 4.3Q4 6 2 6Q0 6 0 4.8', '6': 'M3.6 0Q0 .6 0 4Q0 6 2 6Q4 6 4 4.2Q4 2.5 2 2.5Q0 2.5 0 4', '7': 'M0 0H4L1.4 6', '8': 'M2 3Q.2 3 .2 1.5Q.2 0 2 0Q3.8 0 3.8 1.5Q3.8 3 2 3Q0 3 0 4.5Q0 6 2 6Q4 6 4 4.5Q4 3 2 3Z',
  '9': 'M.4 6Q4 5.4 4 2Q4 0 2 0Q0 0 0 1.8Q0 3.5 2 3.5Q4 3.5 4 2', '-': 'M.6 3H3.4', '.': 'M2 5.9V6', '!': 'M2 0V4M2 5.9V6', '/': 'M0 6L4 0',
};
/** Width of a line of lettering at cap height 6 with stroke lu, for fitting. */
export const textUnits = (s: string, lu: number, gap: number) => { const g = Math.max(gap, lu + .45); let w = lu - g; for (const ch of s) w += ch === ' ' ? (4 + g) * .6 : 4 + g + (ch === 'M' ? 1 : ch === 'W' ? 2 : 0); return w; };
/** Draw lettering. (x, y) is the top left (or top centre with centre = true) of a line `h` tall; lw is the stroke in the same units. Returns the width. */
export function text(c: C, s: string, x: number, y: number, h: number, lw: number, col: string, centre = false, gap = 1.7, cap: CanvasLineCap = 'butt'): number {
  const k = (h - lw) / 6, g0 = Math.max(gap, lw / k + .45), adv = (4 + g0) * k, wd = (ch: string) => ch === ' ' ? adv * .6 : ch === 'M' ? adv + k : ch === 'W' ? adv + k * 2 : adv; let W = lw - g0 * k; for (const ch of s) W += wd(ch); let px = (centre ? x - W / 2 : x) + lw / 2;
  c.save(); c.lineCap = cap; c.lineJoin = cap === 'round' ? 'round' : 'miter'; c.miterLimit = 3; c.strokeStyle = col;
  for (const ch of s.toUpperCase()) { const g = GLYPH[ch]; if (g) { c.save(); c.translate(px, y + lw / 2); c.scale(k, k); c.lineWidth = lw / k; c.stroke(P(g)); c.restore(); } px += wd(ch); }
  c.restore(); return W;
}
