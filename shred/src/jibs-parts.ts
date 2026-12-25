// Shared pieces: grind tubes on posts, boxes with coping, deck boards, warm windows, stickers.
import { J, curve, smooth, type JibInfo, type Build } from './jibs-base';
import { STICKERS, type Art } from './jibs-atlas';
import type { Grade } from './level-types';
import type { Look } from './jibs-mesh';
export type V3 = [number, number, number];
/** Along the feature: right, metres over the hill line, metres downhill. */
export type A3 = [number, number, number];
export interface Def extends JibInfo { build: Build }
export const def = (name: string, len: number, w: number, clear: number, run: number, grades: string, build: Build): Def => ({ name, len, w, clear, run, grades: grades.split(' ').map(g => ({ g: 'green', b: 'blue', k: 'black', d: 'double', t: 'triple' } as Record<string, Grade>)[g]), build });
/** Rail ramps: gentle enough that the board stays level with the steel at any speed. */
export const RL = 8, RH = 0.8;
/** Slope that rolls in, holds, then eases onto something flat. */
export const roll = (t: number) => { t = t < 0 ? 0 : t > 1 ? 1 : t; const a = 0.22, b = 0.42, m = 1 / (1 - a / 2 - b / 2); return t < a ? m * t * t / (2 * a) : t < 1 - b ? m * (t - a / 2) : 1 - m * (1 - t) * (1 - t) / (2 * b); };
export const fine = (pts: A3[], step = 0.5): A3[] => { const o: A3[] = [pts[0]]; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], n = Math.max(1, Math.round((b[2] - a[2]) / step)); for (let k = 1; k <= n; k++) o.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, a[2] + (b[2] - a[2]) * k / n]); } return o; };
/** Round the corners of a line for drawing. */
const soften = (P: A3[]): A3[] => P.map((p, i) => i && i < P.length - 1 ? [(P[i - 1][0] + 2 * p[0] + P[i + 1][0]) / 4, (P[i - 1][1] + 2 * p[1] + P[i + 1][1]) / 4, p[2]] : p);
export const at = (pts: A3[], v: number): A3 => { for (let i = 1; i < pts.length; i++) if (v <= pts[i][2] || i === pts.length - 1) { const a = pts[i - 1], b = pts[i], t = (v - a[2]) / (b[2] - a[2]); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, v]; } return pts[0]; };
export const lineRail = (j: J, pts: A3[], name: string, coins = false) => j.rail(pts.map(p => [p[0], j.L(p[2]) + p[1], p[2]]), name, coins);
/** Post with a welded foot plate and packed snow. y is the top, over the origin. */
export function post(j: J, u: number, v: number, y: number, r = 0.045, l: Look = { c: '#33383f', wear: 0.8 }, square = false): void {
  const g = j.g(u, v), h = y - g + 0.25; if (h < 0.1) return; if (square) j.hard.box([u, y - h / 2, -v], [r * 2, h, r * 2], l, 0.008); else j.hard.cyl([u, y - h, -v], r, h, l, 9);
  j.hard.box([u, g + 0.04, -v], [r * 5, 0.025, r * 5], { ...l, snow: 0.6 }, 0.006); j.foot(u, v, 0.2 + r * 2);
}
/** Steel grind tube whose top is the line; posts at the given v. Also lays the Kit rail. */
export function steelRail(j: J, pts: A3[], o: { r?: number; look?: Look; posts?: number[]; name: string; coins?: boolean; twin?: number; sides?: number; stripe?: (t: number) => string; postLook?: Look; soft?: boolean }): void {
  const r = o.r ?? 0.07, look = o.look ?? { c: '#d9512c', wear: 0.75 }, tw = o.twin ? [-o.twin / 2, o.twin / 2] : [0], P = o.soft === false ? fine(pts, 0.4) : soften(soften(fine(pts, 0.35)));
  for (const d of tw) j.hard.tube(P.map(p => [p[0] + d, j.L(p[2]) + p[1] - r, -p[2]] as V3), r, look, { sides: o.sides ?? 10, stripe: o.stripe });
  for (const v of o.posts ?? []) { const p = at(pts, v), y = j.L(v) + p[1] - r; for (const d of tw) post(j, p[0] + d, v, y - r * 0.5, Math.min(0.05, r * 0.8), o.postLook); if (o.twin) j.hard.box([p[0], y - 0.1, -v], [o.twin, 0.05, 0.05], o.postLook ?? { c: '#33383f', wear: 0.8 }, 0.008); }
  // turned-down ends, so nobody catches a raw edge
  for (const [i, s] of [[0, -1], [P.length - 1, 1]] as const) for (const d of tw) { const p = P[i], y = j.L(p[2]) + p[1] - r, g = j.g(p[0], p[2] + s * 0.3); j.hard.tube(curve(6, t => [p[0] + d, y - (y - g + 0.1) * t * t, -(p[2] + s * 0.32 * Math.sin(t * 1.57))]), r, look, { sides: o.sides ?? 10, stripe: o.stripe && (() => o.stripe!(i ? 1 : 0)), cap: false }); }
  lineRail(j, pts, o.name, o.coins);
}
/** Grind box: slick top sheet with steel coping on a painted plywood body with a slanted entry. */
export function slideBox(j: J, pts: A3[], w: number, o: { top: string | ((t: number) => string); side: string; name: string; sticker?: Art[]; deep?: number; coins?: boolean; solid?: boolean }): void {
  const P = fine(pts, 0.5), n = P.length - 1, m = j.hard, Y = (t: number): A3 => { const k = Math.min(n - 1e-6, t * n), i = Math.floor(k), f = k - i, a = P[i], b = P[i + 1]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; }, len = P[n][2] - P[0][2], top = typeof o.top === 'string' ? () => o.top as string : o.top;
  m.sheet((s, t) => { const p = Y(t); return [p[0] + (s - 0.5) * (w - 0.1), j.L(p[2]) + p[1] - 0.004, -p[2]]; }, 2, n, (_s, t) => ({ c: top(t), m: 'plastic', wear: 0.8 }), { size: [w, len] });
  for (const s of [-1, 1]) { m.tube(P.map(p => [p[0] + s * (w / 2 - 0.035), j.L(p[2]) + p[1] - 0.034, -p[2]] as V3), 0.036, { c: '#c9ced4', m: 'steel', wear: 0.5 }, { sides: 8 });
    const deep = o.deep ?? 9; m.sheet((a, t) => { const p = Y(t), hi = j.L(p[2]) + p[1] - 0.05, lo = Math.max(hi - deep, j.g(p[0], p[2]) - 0.25); return [p[0] + s * (w / 2 - 0.05), s > 0 ? lo + (hi - lo) * a : hi + (lo - hi) * a, -p[2]]; }, 1, n, { c: o.side, m: 'wood', wear: 0.6, snow: 0 }, { size: [0.9, len] });
    for (let v = P[0][2] + 0.25; v < P[n][2]; v += 1.55) { const p = at(pts, v), hi = j.L(v) + p[1] - 0.06, lo = Math.max(j.g(0, v) - 0.1, hi - deep); m.box([p[0] + s * (w / 2 - 0.035), (hi + lo) / 2, -v], [0.045, hi - lo, 0.09], { c: '#2a2d33', wear: 0.6 }, 0.006); }
    (o.sticker ?? []).forEach((id, i, A) => { const v = P[0][2] + len * (i + 0.6) / A.length, p = at(pts, v), y = j.L(v) + p[1] - 0.42; if (p[1] > 0.55) m.decal(id, [p[0] + s * (w / 2 - 0.005), y, -v], [0, -j.slope * s, s], [0, 1, 0], 0.7); }); }
  for (const e of [0, n]) { const p = P[e], y = j.L(p[2]) + p[1] - 0.05, g = Math.max(y - (o.deep ?? 9), j.g(p[0], p[2]) - 0.2); if (y - g > 0.05) m.box([p[0], (y + g) / 2, -p[2]], [w - 0.1, y - g, 0.05], { c: o.side, m: 'wood' }, 0.006); }
  lineRail(j, pts, o.name, o.coins); if (o.solid !== false) j.box(-w / 2 + 0.08 + P[0][0], w / 2 - 0.08 + P[0][0], P[0][2] + 0.4, P[n][2] - 0.1, v => j.g(0, v) - 1, v => j.L(v) + at(pts, v)[1] - 0.12);
}
/** Window with frame, mullions and warm light behind. Drawn facing +z of the current frame, centre at p. */
export function warmWindow(j: J, p: V3, w: number, h: number, o: { frame?: string; lit?: string; ry?: number; m?: J['hard'] } = {}): void {
  const m = o.m ?? j.hard, f = o.frame ?? '#e9e2d2'; m.at(p, [0, o.ry ?? 0, 0], () => { m.box([0, 0, 0], [w, h, 0.04], { c: o.lit ?? '#ffb45e', m: 'glow' }, 0); for (const s of [-1, 1]) { m.box([s * w / 2, 0, 0.03], [0.07, h + 0.12, 0.08], { c: f, m: 'wood' }, 0.01); m.box([0, s * h / 2, 0.03], [w + 0.1, 0.07, 0.09], { c: f, m: 'wood', snow: 0.9 }, 0.01); } m.box([0, 0, 0.03], [0.03, h, 0.04], { c: f, m: 'wood' }, 0); m.box([0, h * 0.1, 0.03], [w, 0.03, 0.04], { c: f, m: 'wood' }, 0);
    m.box([0, -h / 2 - 0.08, 0.07], [w + 0.22, 0.05, 0.16], { c: f, m: 'wood', snow: 1 }, 0.01); });
}
/** Scatter a few stickers on a flat upright spot. right and up span it. */
export function stickers(j: J, p: V3, right: V3, up: V3, w: number, h: number, n: number, size = 0.34, m = j.hard): void { const nn: V3 = [right[1] * up[2] - right[2] * up[1], right[2] * up[0] - right[0] * up[2], right[0] * up[1] - right[1] * up[0]]; const off = Math.floor(j.r() * 7);
  for (let i = 0; i < n; i++) { const a = (j.r() - 0.5) * w, b = (j.r() - 0.5) * h, q = (j.r() - 0.5) * 0.7, c = Math.cos(q), s = Math.sin(q), e = 0.004 + i * 0.0015; m.decal(STICKERS[(i + off) % STICKERS.length], [p[0] + right[0] * a + up[0] * b + nn[0] * e, p[1] + right[1] * a + up[1] * b + nn[1] * e, p[2] + right[2] * a + up[2] * b + nn[2] * e], [right[0] * c + up[0] * s, right[1] * c + up[1] * s, right[2] * c + up[2] * s], [up[0] * c - right[0] * s, up[1] * c - right[1] * s, up[2] * c - right[2] * s], size * (0.75 + 0.5 * j.r())); } }
/** Torus of tubes: rings, tyres. axis: which way the hole points. */
export const ring = (p: V3, R: number, axis: 'x' | 'y' | 'z', n = 28, a0 = 0, a1 = Math.PI * 2): V3[] => { const full = a1 - a0 > 6.28; return Array.from({ length: full ? n : n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n, c = Math.cos(a) * R, s = Math.sin(a) * R; return axis === 'x' ? [p[0], p[1] + s, p[2] + c] : axis === 'y' ? [p[0] + c, p[1], p[2] + s] : [p[0] + c, p[1] + s, p[2]]; }); };
/** Coins on the way a rider flies who leaves (v0, height y0 over the origin) at `speed` with rise `up` m/s. */
export function flightCoins(j: J, v0: number, y0: number, speed: number, up: number, n: number, u = 0, from = 0.18, to = 0.85): void { const T = flight(j, v0, y0, speed, up).t; j.coins(Array.from({ length: n }, (_, i) => { const t = T * (from + (to - from) * i / Math.max(1, n - 1)); return [u, y0 + up * t - 7 * t * t + 0.9, v0 + speed * t] as [number, number, number]; })); }
export function flight(j: J, v0: number, y0: number, speed: number, up: number): { t: number; v: number } { let t = 0.05; while (t < 4 && y0 + up * t - 7 * t * t > j.g(0, v0 + speed * t)) t += 0.02; return { t, v: v0 + speed * t }; }
/** World rise rate off a kick-shaped lip of height h over len at a speed. */
export const lipRise = (j: J, h: number, len: number, sp: number) => (1.4 * h / len + j.slope) * sp;
export const RAINBOW = ['#e8262f', '#ff7a1c', '#ffd01f', '#2fb84c', '#1f7fe8', '#7a35d6'];
export { smooth };
