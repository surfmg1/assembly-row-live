// The facade kit: stepped shop bays that follow the hill, level upper floors with recessed windows, cornices, balconies, holiday trim.
import { Builder, frame, gAt, paint, SNOW, SignAtlas, type Frame, type Paint, type SignStyle } from './facade-build';
import { K, L, THEME, rng } from './facade-mat';
import { groundAt, plainAt } from './terrain';
import type { Collider } from './city';

export interface Style {
  wall: Paint; span: Paint; sd: number;          // wall and the panel between stacked windows, set back sd metres
  trim: Paint; frame: Paint; base: Paint;
  pat: number[];                                   // pier, window, pier, window... metres; repeated and scaled to fit
  fh: number; sill: number; wh: number; panes: [number, number]; rev: number;
  sills?: boolean; belt?: number; cornice: 'led' | 'metal' | 'corbel' | 'cap'; kind: number; juliet?: boolean; fins?: number;
  balc?: (c: number, f: number, n: number, nf: number) => boolean; end?: number;
}
const st = (o: Partial<Style> & Pick<Style, 'wall' | 'pat'>): Style => ({ span: o.wall, sd: 0, trim: paint(0x24262a, L.panel), frame: paint(0x1b1d20, L.plain), base: paint(0x8d877c, L.stone), fh: 3.3, sill: 0.75, wh: 1.9, panes: [2, 1], rev: 0.22, cornice: 'metal', kind: K.apt, ...o });
const dk = paint(0x2a2c30, L.panel);
export const S = {
  brickRed: st({ wall: paint(0x9a4433, L.brick), pat: [1.15, 1.75, 0.55, 1.75], sills: true, panes: [2, 2], trim: paint(0xc8bda6, L.stone), cornice: 'corbel', belt: 3, base: paint(0x55504a, L.stone) }),
  brickWarm: st({ wall: paint(0xb05a3a, L.brick), pat: [1.3, 2.3], span: paint(0x7c3f2c, L.brick), sd: 0.1, sills: true, panes: [3, 1], trim: paint(0xb7ab95, L.stone), cornice: 'led', belt: 4 }),
  brickOrange: st({ wall: paint(0xc27a45, L.brick), pat: [1.5, 2.1], span: paint(0x4d5056, L.panel), sd: 0.14, wh: 2.05, sill: 0.55, panes: [2, 1], juliet: true, trim: paint(0x4a2f25, L.panel), cornice: 'cap', belt: 2, base: paint(0x26282c, L.panel), rev: 0.3 }),
  greyTop: st({ wall: paint(0x74797f, L.brick), pat: [1.5, 2.1], span: paint(0x5d6167, L.panel), sd: 0.08, wh: 1.9, sill: 0.6, juliet: true, cornice: 'led', trim: paint(0x2b2d31, L.panel), rev: 0.3 }),
  brickDark: st({ wall: paint(0x5f3428, L.brick), pat: [0.9, 1.5, 0.45, 1.5], span: paint(0x4c2a21, L.brick), sd: 0.08, sills: true, panes: [2, 2], cornice: 'corbel', belt: 4, trim: paint(0x9b9384, L.stone), base: paint(0x3d3a37, L.stone) }),
  roman: st({ wall: paint(0xb3a58c, L.roman), pat: [1.6, 0.95, 0.9, 0.95, 1.2, 2.0], wh: 2.1, sill: 0.5, panes: [1, 1], cornice: 'cap', rev: 0.28, trim: paint(0x6f6656, L.panel), belt: 0 }),
  cream: st({ wall: paint(0xd9cfb9, L.stone), pat: [0.9, 5.2], span: paint(0xcfc4ac, L.panel), sd: 0.05, fh: 4.1, sill: 0.95, wh: 2.5, panes: [4, 1], kind: K.office, cornice: 'cap', trim: paint(0xc6bba2, L.stone), sills: true, base: paint(0x9d9482, L.stone), rev: 0.3 }),
  white: st({ wall: paint(0xe2e0da, L.panel), pat: [2.2, 3.4], fh: 4.4, sill: 0.9, wh: 2.5, panes: [3, 1], kind: K.office, cornice: 'cap', trim: paint(0xc9ccce, L.panel), base: paint(0x9a9a96, L.stone) }),
  hq: st({ wall: paint(0xb89b6d, L.panel), pat: [0.62, 2.5], span: paint(0xa98d62, L.panel), sd: 0.32, fh: 4.0, sill: 0.62, wh: 2.95, panes: [2, 1], kind: K.office, cornice: 'cap', rev: 0.55, trim: paint(0x94794f, L.panel), base: paint(0x6d675c, L.stone) }),
  hotelBrick: st({ wall: paint(0x6d6a66, L.roman), pat: [0.8, 3.3], span: paint(0x3a3d42, L.panel), sd: 0.12, fh: 4.3, sill: 0.4, wh: 3.2, panes: [3, 2], kind: K.shop + THEME.bar, cornice: 'metal', trim: paint(0x33363a, L.panel), base: paint(0x4a4a49, L.stone) }),
  hotel: st({ wall: paint(0xb5b6b4, L.panel), pat: [1.5, 1.3, 0.8, 2.3], fh: 3.1, sill: 0.7, wh: 1.75, panes: [2, 1], cornice: 'metal', trim: paint(0x3a3d42, L.panel), balc: (c, f, n) => f % 8 > 0 && (c === n - 2 || c === 1) }),
  tan: st({ wall: paint(0xc2ab86, L.panel), pat: [1.15, 1.25, 0.32, 1.25], span: paint(0x8d7b60, L.panel), sd: 0.12, fh: 3.05, sill: 0.6, wh: 2.05, panes: [1, 1], rev: 0.32, cornice: 'cap', trim: paint(0xa38d69, L.panel) }),
  charcoal: st({ wall: paint(0x3b3f45, L.panel), pat: [0.75, 2.5], span: paint(0x2b2e33, L.panel), sd: 0.06, fh: 3.05, sill: 0.35, wh: 2.35, panes: [3, 1], cornice: 'cap', trim: dk, balc: (c, f) => (c + (f >> 1)) % 4 === 1 && f % 9 !== 0 }),
  montaje: st({ wall: paint(0xdcdcd8, L.panel), pat: [0.85, 1.7], span: paint(0x9ba1a6, L.panel), sd: 0.1, fh: 3.05, sill: 0.45, wh: 2.25, panes: [2, 1], cornice: 'cap', trim: paint(0xbfc3c5, L.panel), rev: 0.35, belt: 5 }),
  curtain: st({ wall: paint(0x3d454d, L.panel), pat: [0.28, 2.9], span: paint(0x46525c, L.panel), sd: 0.05, fh: 3.05, sill: 0.3, wh: 2.55, panes: [2, 1], rev: 0.1, cornice: 'cap', trim: dk, balc: (c, f, n) => c === (n >> 1) && f % 7 !== 6 }),
  mgb: st({ wall: paint(0xe4e6e8, L.panel), pat: [0.5, 1.75, 0.16, 1.75, 0.16, 1.75], span: paint(0xd5d9dc, L.panel), sd: 0.1, fh: 4.0, sill: 0.9, wh: 2.75, panes: [1, 2], kind: K.office, cornice: 'cap', trim: dk, rev: 0.4, base: paint(0x55585c, L.stone) }),
  mgbDark: st({ wall: paint(0x33373d, L.panel), pat: [0.4, 3.3], span: paint(0x24272c, L.panel), sd: 0.06, fh: 4.0, sill: 0.6, wh: 3.0, panes: [3, 2], kind: K.office, cornice: 'cap', trim: dk, rev: 0.16, base: paint(0x3c3f43, L.stone) }),
  lucky: st({ wall: paint(0x1c1d20, L.rib), pat: [0.55, 4.6], span: paint(0x17181b, L.lap), sd: 0.08, fh: 4.6, sill: 0.55, wh: 3.5, panes: [4, 3], kind: K.shop + THEME.bar, cornice: 'metal', trim: paint(0x151619, L.panel), base: paint(0x202226, L.panel), rev: 0.3 }),
  loft: st({ wall: paint(0x8b4a35, L.brick), pat: [1.0, 3.0], span: paint(0x74402f, L.brick), sd: 0.06, fh: 4.0, sill: 0.8, wh: 2.6, panes: [4, 3], sills: true, cornice: 'corbel', belt: 2, trim: paint(0xc2b69d, L.stone), base: paint(0x6a655d, L.stone) }),
  slate: st({ wall: paint(0x59616a, L.lap), pat: [1.3, 1.9, 0.5, 1.2], sills: true, panes: [2, 1], cornice: 'led', trim: paint(0xd8d8d2, L.panel), balc: (c, f) => c % 5 === 2 && f > 0 }),
  whiteApt: st({ wall: paint(0xd7d6cf, L.panel), pat: [1.4, 2.0, 0.5, 1.1], span: paint(0x8b8f94, L.panel), sd: 0.1, panes: [2, 1], cornice: 'cap', trim: paint(0x3a3d42, L.panel), balc: (c, f) => c % 6 === 2 && f > 0 }),
  deck: st({ wall: paint(0xa9a8a2, L.plain), pat: [0.7, 7.2], fh: 3.3, sill: 1.1, wh: 1.75, panes: [1, 1], kind: K.garage, cornice: 'cap', trim: paint(0x8f8e88, L.plain), rev: 0.25, base: paint(0x8a8983, L.plain) }),
};

export interface Shop { n: string; t?: number; kind?: number; bays?: number; sign?: SignStyle; awn?: number; canopy?: boolean; blade?: string; bladeS?: SignStyle; trim?: number }
export interface Side { shops?: Shop[]; st?: Style; near?: boolean; blank?: boolean; bay?: number; garland?: boolean }
export interface Mass { x0: number; x1: number; z0: number; z1: number; nf: number; st: Style; top?: [number, Style]; E?: Side; W?: Side; N?: Side; S?: Side; gh?: number; on?: number; mech?: number; hide?: string; noCol?: boolean }

export interface Kit { b: Builder; signs: SignAtlas; colliders: Collider[]; seed: number }
const GH = 5;

function columns(s: Style, len: number): [number, number][] {
  const unit = s.pat.reduce((a, b) => a + b, 0), end = s.end ?? 0.35, n = Math.max(1, Math.round((len - end * 2 - s.pat[0]) / unit)), k = (len - end * 2) / (n * unit + s.pat[0]), out: [number, number][] = [];
  let u = end; for (let r = 0; r < n; r++) for (let i = 0; i < s.pat.length; i += 2) { u += s.pat[i] * k; out.push([u, u + s.pat[i + 1] * k]); u += s.pat[i + 1] * k; } return out;
}

/** Level floors with recessed windows over [ua, ub]. */
export function upper(kit: Kit, F: Frame, cols: [number, number][], ua: number, ub: number, v0: number, nf: number, s: Style, near: boolean, fbase = 0) {
  if (nf < 1) return; const b = kit.b, vt = v0 + nf * s.fh, n = cols.length, ov = s.sd ? 0 : 0.004, hi = b.detail > 1, med = b.detail > 0;
  let p = ua; const cs = cols.map((c, i) => [c[0], c[1], i]).filter(c => c[0] >= ua - 0.01 && c[1] <= ub + 0.01);
  const pier = (a: number, z: number) => { b.rect(F, a, z, v0 - 0.01, v0 + Math.min(s.fh, vt - v0), 0, s.wall); if (nf > 1) b.rect(F, a, z, v0 + s.fh, vt + 0.01, 0, s.wall); if (s.fins && z - a > 0.2) b.box(F, (a + z) / 2 - 0.08, (a + z) / 2 + 0.08, v0, vt, 0, s.fins, s.trim, 25); };
  for (const [u0, u1, ci] of cs) {
    pier(p, u0); p = u1; b.side(F, u0, v0, vt, -s.rev, 0, 1, s.wall, 0.5); b.side(F, u1, v0, vt, -s.rev, 0, -1, s.wall, 0.5);
    let prev = v0;
    for (let f = 0; f < nf; f++) {
      const f0 = v0 + f * s.fh, bal = !!s.balc && near && med && s.balc(ci, f + fbase, n, nf), a = bal ? f0 + 0.08 : f0 + s.sill, z = f0 + s.sill + s.wh, h = a - plainAt(F.ox + F.ux * u0, F.oz + F.uz * u0), seed = (kit.seed = (kit.seed * 73 + 41 + ci * 7 + f) & 1023);
      b.rect(F, u0 - ov, u1 + ov, prev, a, -s.sd, s.span, 0.92, 0, 0.8); b.flat(F, u0, u1, a, -s.rev, -s.sd, 1, s.trim, 0.7); if (f) b.flat(F, u0, u1, prev, -s.rev, -s.sd, -1, s.span, 0.5);
      b.glass(F, u0, u1, a, z, -s.rev, s.kind, seed, s.panes[0], s.panes[1], s.frame, a - f0);
      if (near && med && h < 34) {
        if (hi && h < 24 && s.kind !== K.garage) b.bars(F, u0, u1, a, z, -s.rev, s.panes[0], s.panes[1], s.frame, 0.05, 0.05);
        if (s.sills) { b.box(F, u0 - 0.08, u1 + 0.08, a - 0.12, a, -s.sd - 0.01, 0.09, s.trim, hi ? 31 : 7); if (s.wall.l === L.brick && hi) b.rect(F, u0 - 0.1, u1 + 0.1, z, z + 0.22, 0.02, s.trim, 0.9); }
        if (hi || s.sills) b.snow(F, u0 - (s.sills ? 0.06 : 0), u1 + (s.sills ? 0.06 : 0), a, -s.rev, s.sills ? 0.08 : -s.sd - 0.02, 0.05 + (seed & 7) * 0.009, hi);
        if (s.juliet && !bal && h < 24) b.rail(F, u0, 0.03, u1, 0.03, a + 0.02, 0.95);
      }
      if (bal) balcony(b, F, u0 - 0.25, u1 + 0.25, f0, seed); prev = z;
    }
    b.rect(F, u0 - ov, u1 + ov, prev, vt + 0.01, -s.sd, s.span, 0.92, 0, 0.8); b.flat(F, u0, u1, prev, -s.rev, -s.sd, -1, s.span, 0.5);
    if (s.sd) b.flat(F, u0, u1, vt, -s.sd, 0, -1, s.wall, 0.5);
  }
  pier(p, ub);
  if (s.belt && med) for (let f = 0; f < nf; f += s.belt) { const v = v0 + f * s.fh; b.box(F, ua - 0.08, ub + 0.08, v - 0.14, v + 0.14, 0, 0.12, s.trim, 31); if (near && v - plainAt(F.ox, F.oz) < 30) b.snow(F, ua - 0.08, ub + 0.08, v + 0.14, 0, 0.12, 0.07); }
}
function balcony(b: Builder, F: Frame, u0: number, u1: number, v: number, seed: number) {
  const d = 1.35, P = paint(0x2a2c30, L.panel); b.box(F, u0, u1, v - 0.12, v + 0.06, 0, d, P, 31, 0.05); b.snow(F, u0, u1, v + 0.06, 0.25, d, 0.1, true);
  b.rail(F, u0, d - 0.04, u1, d - 0.04, v + 0.06, 1.05); b.rail(F, u0 + 0.02, 0, u0 + 0.02, d, v + 0.06, 1.05); b.rail(F, u1 - 0.02, 0, u1 - 0.02, d, v + 0.06, 1.05); b.box(F, u0, u1, v + 1.08, v + 1.13, d - 0.07, d, P, 3);
  if (seed % 5 === 0) for (let i = 0; i < 9; i++) b.fbulb(F, u0 + (u1 - u0) * i / 8, v + 1.05 - 0.12 * Math.sin(i / 8 * 9.42) ** 2, d + 0.02, seed % 2 ? 1 : 0.9, seed % 2 ? 0.62 : 0.2, seed % 2 ? 0.28 : 0.12, 0.13, i * 0.13, 1);
}
export function cornice(b: Builder, F: Frame, u0: number, u1: number, v: number, s: Style) {
  const c = s.cornice, T = s.trim;
  if (c === 'corbel') { b.box(F, u0 - 0.1, u1 + 0.1, v - 0.75, v - 0.5, 0, 0.1, s.wall); b.box(F, u0 - 0.2, u1 + 0.2, v - 0.5, v - 0.22, 0, 0.2, s.wall); b.box(F, u0 - 0.34, u1 + 0.34, v - 0.22, v, 0, 0.34, T); if (b.detail > 1) for (let u = u0 + 0.3; u < u1 - 0.2; u += 0.62) b.box(F, u, u + 0.2, v - 0.98, v - 0.75, 0, 0.09, s.wall, 29); b.snow(F, u0 - 0.34, u1 + 0.34, v, -0.4, 0.34, 0.24); }
  else if (c === 'cap') { b.box(F, u0 - 0.06, u1 + 0.06, v - 0.35, v, -0.3, 0.06, T); b.snow(F, u0 - 0.06, u1 + 0.06, v, -0.4, 0.06, 0.2); }
  else { const o = c === 'led' ? 0.75 : 0.5; b.box(F, u0 - o, u1 + o, v - 0.28, v, 0, o, T, 31, c === 'led' ? 0.25 : 0); b.box(F, u0 - 0.05, u1 + 0.05, v - 0.7, v - 0.28, 0, 0.05, T, 1, c === 'led' ? 0.55 : 0); if (c === 'led') b.box(F, u0, u1, v - 0.33, v - 0.28, 0.08, 0.16, LED, 5); b.snow(F, u0 - o, u1 + o, v, -0.4, o, 0.26); }
}
const LED = paint(0xffd9a8, L.plain, 0.62), GREEN = paint(0x24472c, L.plain), RED = paint(0xb3161a, L.plain), GOLD = paint(0xcaa05a, L.plain), BRASS = paint(0x9a7a44, L.panel);
/** Lumpy evergreen rope with warm lights. */
export function garland(b: Builder, F: Frame, u0: number, u1: number, v: number, w: number, sag: number, swags = 1, r0 = 0.11) {
  const n = Math.max(6, Math.round((u1 - u0) / (b.detail > 1 ? 0.24 : 0.5))), sides = b.detail > 1 ? 5 : 4, R = rng((u0 * 91 + v * 37 + F.ox * 13 + F.oz * 7) | 0), pt = (i: number): [number, number] => { const t = i / n; return [u0 + (u1 - u0) * t, v - sag * Math.sin(((t * swags) % 1) * Math.PI)]; };
  let pr = r0;
  for (let i = 0; i < n; i++) { const [ua, va] = pt(i), [ub, vb] = pt(i + 1), nr = r0 * (0.65 + R() * 0.95);
    for (let k = 0; k < sides; k++) { const a0 = k / sides * 6.283, a1 = (k + 1) / sides * 6.283, m = (a0 + a1) / 2, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1); b.quad(F, [ua, va + c0 * pr, w + s0 * pr], [ua, va + c1 * pr, w + s1 * pr], [ub, vb + c1 * nr, w + s1 * nr], [ub, vb + c0 * nr, w + s0 * nr], [(R() - 0.5) * 0.7, Math.cos(m), Math.sin(m)], GREEN, 0.75 + R() * 0.25, 0.3); }
    pr = nr; b.fbulb(F, ua, va + (R() - 0.6) * 0.16, w + r0 * 1.05, 1, 0.58, 0.24, 0.12, R(), 1); }
}
export function wreath(b: Builder, F: Frame, u: number, v: number, w: number, r: number) {
  const n = b.detail > 1 ? 14 : 9, t = r * 0.3, R = rng((u * 57 + v * 31) | 0);
  for (let i = 0; i < n; i++) { const a0 = i / n * 6.283, a1 = (i + 1) / n * 6.283, ro = t * (0.85 + R() * 0.4), c = (a: number, k: number, h: number): [number, number, number] => [u + Math.sin(a) * (r + k), v + Math.cos(a) * (r + k), w + h];
    b.quad(F, c(a0, -ro, 0), c(a1, -ro, 0), c(a1, 0, ro), c(a0, 0, ro), [-Math.sin(a0) * 0.6, -Math.cos(a0) * 0.6, 0.55], GREEN, 0.75, 0.3); b.quad(F, c(a0, 0, ro), c(a1, 0, ro), c(a1, ro, 0), c(a0, ro, 0), [Math.sin(a0) * 0.6, Math.cos(a0) * 0.6, 0.55], GREEN, 1, 0.3);
    if (i % 2 === 0) b.fbulb(F, u + Math.sin(a0) * r, v + Math.cos(a0) * r, w + t, 1, 0.6, 0.26, 0.1, R(), 1); }
  b.box(F, u - 0.05, u + 0.05, v - r - 0.06, v - r + 0.06, w + t, w + t + 0.07, RED, 31, 0.3); for (const d of [-1, 1]) { b.quad(F, [u, v - r, w + t + 0.05], [u + d * 0.2, v - r - 0.1 * d, w + t + 0.05], [u + d * 0.2, v - r + 0.1 * d, w + t + 0.05], [u, v - r, w + t + 0.05], [0, 0, 1], RED, 1, 0.3); b.box(F, u + d * 0.06 - 0.035, u + d * 0.06 + 0.035, v - r - 0.32, v - r, w + t, w + t + 0.02, RED, 1, 0.3); }
}

/** Warm light lying on the snow in front of a glowing opening. */
export function pool(b: Builder, F: Frame, u0: number, u1: number, r: number, g: number, bl: number, reach = 8, on: (x: number, z: number) => number = groundAt) {
  const P = b.pools, us = [u0 - 1.1, u0 - 0.2, u0 + 0.5, (u0 + u1) / 2, u1 - 0.5, u1 + 0.2, u1 + 1.1], ui = [0, 0.32, 0.92, 1, 0.92, 0.32, 0], ws = b.detail > 1 ? [0.04, 0.8, 1.7, 2.6, 3.5, 4.4, 4.9, 5.4, 5.9, 6.5, 7.1].filter(w => w < reach - 0.3).concat(reach) : [0.04, 0.7, 1.7, 3, 4.8, reach], nw = ws.length, wi = ws.map(w => Math.max(0, 1 - w / reach) ** 1.7 * Math.min(1, 0.92 + w * 0.2)), base = P.p.length / 3;
  us.forEach((u, i) => ws.forEach((w, j) => { const sp = 1 + w * 0.09, uu = (u - (u0 + u1) / 2) * sp + (u0 + u1) / 2, x = F.ox + uu * F.ux + w * F.nx, z = F.oz + uu * F.uz + w * F.nz, k = ui[i] * wi[j]; P.p.push(x, on(x, z) + 0.045, z); P.c.push(r * k, g * k, bl * k);
    if (i && j) { const a = base + (i - 1) * nw + j - 1, c = base + i * nw + j - 1; P.i.push(a, a + 1, c + 1, a, c + 1, c); } }));
}
const TINT: Record<number, [number, number, number]> = { 1: [0.85, 0.6, 0.36], 5: [0.9, 0.62, 0.36], 7: [0.85, 0.6, 0.38] };

const WOODS = [0x1f3a30, 0x1c2f45, 0x1b1c1f, 0x5a1d1c, 0x3a2b20, 0x2f4a52, 0x4a4438, 0x23252a];
/** One storefront bay. f is the finished floor (uphill end of the bay). */
function shopBay(kit: Kit, F: Frame, u0: number, u1: number, f: number, gmin: number, sh: Shop, first: boolean, mid: boolean, s: Style, near: boolean, idx: number, festive: boolean) {
  const { b, signs } = kit, T = paint(sh.trim ?? (sh.n ? undefined : 0x2b2d31) ?? WOODS[((sh.n.length * 7 + (sh.n.charCodeAt(0) || 3)) % WOODS.length)], L.panel), PL = s.base, kind = sh.kind ?? K.shop + (sh.t ?? 0), hi = b.detail > 1, med = b.detail > 0, seed = (kit.seed = (kit.seed * 73 + 19) & 1023);
  const a = u0 + 0.32, z = u1 - 0.32, top = f + 3.55, up = gAt(F, u0) >= gAt(F, u1), g = 0.28, fr = paint(0x141518, L.plain);
  b.rect(F, u0, u1, gmin - 6, f + 0.02, 0.02, s.base, 0.8, 0, 1); b.flat(F, u0, u1, f + 0.02, -0.4, 0.02, 1, s.base);
  for (const [p0, p1] of [[u0, a], [z, u1]]) { b.box(F, p0, p1, gmin - 6, f + 3.72, 0, 0.16, PL, 25, 0.06); if (hi) { b.box(F, p0 - 0.03, p1 + 0.03, f - 0.1, f + 0.32, 0.16, 0.2, PL, 27, 0.05); } b.side(F, p0 === u0 ? p1 : p0, f, top, -0.3, 0, p0 === u0 ? 1 : -1, PL, 0.6, g); }
  // door
  let ga = a, gz = z; const W = 1.7;
  if (first && z - a > 3.4) {
    const d0 = up ? a : z - W, d1 = d0 + W, dw = -1.05; if (up) ga = d1 + 0.12; else gz = d0 - 0.12;
    b.box(F, up ? d1 : d0 - 0.12, up ? d1 + 0.12 : d0, f, top, dw, 0.02, T, 25, g); b.side(F, up ? d0 : d1, f, top, dw, -0.3, up ? 1 : -1, T, 0.5, g); b.flat(F, d0, d1, f + 0.03, dw, 0.02, 1, SNOW, 0.8, 0.2); b.flat(F, d0, d1, top, dw, 0, -1, T, 0.7, 0.5);
    b.glass(F, d0, d1, f + 0.03, f + 2.55, dw, kind, seed, 2, 1, fr, 0.03); b.glass(F, d0, d1, f + 2.55, top, dw, kind, seed, 1, 1, fr, 2.55); b.bars(F, d0, d1, f + 0.03, f + 2.55, dw, 2, 1, fr, 0.06, 0.09, 0.05);
    if (hi) for (const o of [-0.12, 0.12]) b.box(F, d0 + W / 2 + o - 0.015, d0 + W / 2 + o + 0.015, f + 0.8, f + 1.4, dw + 0.08, dw + 0.12, BRASS, 25, 0);
    b.fbulb(F, d0 + W / 2, top - 0.05, -0.5, 1, 0.75, 0.45, 0.22);
  }
  // display window: bulkhead, glass, transom
  b.box(F, ga, gz, f, f + 0.46, -0.3, -0.06, T, 3, 0.12); b.snow(F, ga, gz, f + 0.46, -0.3, -0.08, 0.06, false, 0.3); b.flat(F, ga, gz, top, -0.3, 0, -1, T, 0.6, 0.45);
  const pw = Math.max(1, Math.round((gz - ga) / 1.55)); b.glass(F, ga, gz, f + 0.46, top, -0.3, kind, seed, near && med ? 1 : pw, 1, fr, 0.46);
  if (near && med) { b.bars(F, ga, gz, f + 0.46, top, -0.3, pw, 1, fr, 0.09, 0.055, 0.06); b.box(F, ga, gz, f + 2.72, f + 2.78, -0.3, -0.22, fr, 7, 0.06); }
  // fascia and small cornice
  b.box(F, u0, u1, top, f + 4.58, 0, 0.1, T, 5, 0.18); b.box(F, u0, u1, f + 4.58, f + 4.84, 0, 0.26, T, 31, 0.03); b.snow(F, u0, u1, f + 4.84, 0, 0.26, 0.12);
  const tint = TINT[sh.t ?? 0] ?? [0.95, 0.52, 0.22], nk = kind === K.dark ? 0 : 1; if (nk) pool(b, F, ga, gz, tint[0], tint[1], tint[2]);
  if (mid && sh.n) { const e = signs.text(sh.n, { px: 58, ...sh.sign }), H = Math.min(sh.canopy ? 0.9 : 0.7, (u1 - u0 - 0.9) / e.aspect); b.sign(F, (u0 + u1) / 2, sh.canopy ? f + 3.82 + H * 0.5 : f + 4.14, sh.canopy ? 1.3 : 0.14, H * e.aspect, H, e.uv, sh.sign?.bg ? 0.8 : 1.15); if (hi && !sh.canopy) for (const k of [0.25, 0.75]) gooseneck(b, F, u0 + (u1 - u0) * k, f + 4.7); }
  if (sh.awn !== undefined) awning(b, F, ga - 0.1, gz + 0.1, f, paint(sh.awn, L.plain));
  else if (sh.canopy) { const P = paint(0x17181b, L.panel); b.box(F, u0 + 0.05, u1 - 0.05, f + 3.5, f + 3.68, 0.1, 1.33, P, 31, 0.08); b.snow(F, u0 + 0.05, u1 - 0.05, f + 3.68, 0.1, 1.33, 0.16); for (let u = u0 + 0.8; u < u1 - 0.4; u += 1.5) b.fbulb(F, u, f + 3.47, 0.8, 1, 0.72, 0.42, 0.2); if (hi) for (const u of [u0 + 0.5, u1 - 0.5]) b.quad(F, [u - 0.02, f + 3.7, 1.3], [u + 0.02, f + 3.7, 1.3], [u + 0.02, f + 4.7, 0.1], [u - 0.02, f + 4.7, 0.1], [0, 0.7, 0.7], P); }
  if (sh.blade && first) { const e = signs.text(sh.blade, { px: 44, bg: '#1a1c20', edge: '#d9c79c', ...sh.bladeS }), H = Math.min(0.72, 0.92 / e.aspect), u = up ? u1 - 0.16 : u0 + 0.16, v = f + 3.1; for (const t of [1, -1]) b.sign(F, u + 0.03 * t, v, 0.24 + H * e.aspect / 2, H * e.aspect, H, e.uv, 1, t); b.box(F, u - 0.02, u + 0.02, v + H / 2, v + H / 2 + 0.05, 0, 0.3 + H * e.aspect, fr, 31); }
  if (near && med && idx % 2 === 0) { const u = u0 + 0.16; b.box(F, u - 0.07, u + 0.07, f + 2.35, f + 2.75, 0.16, 0.3, paint(0xffdfae, L.plain, 0.5), 31); b.box(F, u - 0.09, u + 0.09, f + 2.75, f + 2.8, 0.14, 0.33, fr, 31); b.fbulb(F, u, f + 2.55, 0.34, 1, 0.68, 0.36, 0.34); }
  if (festive && med) { if (sh.awn === undefined && !sh.canopy) garland(b, F, u0 + 0.1, u1 - 0.1, f + 3.62, 0.2, 0.3, 2); if (idx % 2 === 1) wreath(b, F, u0, f + 2.7, 0.2, 0.34); }
}
function gooseneck(b: Builder, F: Frame, u: number, v: number) { const P = paint(0x17181b, L.plain); b.box(F, u - 0.02, u + 0.02, v, v + 0.05, 0.1, 0.7, P, 23); b.box(F, u - 0.1, u + 0.1, v - 0.12, v, 0.6, 0.8, P, 31, 0.1); b.fbulb(F, u, v - 0.14, 0.7, 1, 0.75, 0.45, 0.14); }
function awning(b: Builder, F: Frame, u0: number, u1: number, f: number, P: Paint) {
  const v0 = f + 3.62, v1 = f + 2.98, w1 = 1.3, n = Math.max(2, Math.round((u1 - u0) / 0.45)), W = paint(0xe9e2d2, L.plain);
  for (let i = 0; i < n; i++) { const a = u0 + (u1 - u0) * i / n, z = u0 + (u1 - u0) * (i + 1) / n, p = i % 2 ? W : P; b.quad(F, [a, v1, w1], [z, v1, w1], [z, v0, 0.1], [a, v0, 0.1], [0, 0.88, 0.47], p, 1, 0.05); b.quad(F, [a, v0 - 0.03, 0.1], [z, v0 - 0.03, 0.1], [z, v1 - 0.03, w1], [a, v1 - 0.03, w1], [0, -0.88, -0.47], p, 0.8, 0.5); b.rect(F, a, z, v1 - 0.24, v1, w1, p, 0.95, 0.12); }
  for (const [u, d] of [[u0, -1], [u1, 1]] as const) b.quad(F, d < 0 ? [u, v1, 0.1] : [u, v1, w1], d < 0 ? [u, v1, w1] : [u, v1, 0.1], [u, v0, 0.1], [u, v0, 0.1], [d, 0, 0], P, 0.9, 0.1);
  b.quad(F, [u0 + 0.05, v1 + 0.02, w1 - 0.03], [u1 - 0.05, v1 + 0.02, w1 - 0.03], [u1 - 0.05, v0 - 0.18, 0.5], [u0 + 0.05, v0 - 0.18, 0.5], [0, 0.88, 0.47], SNOW, 1); b.quad(F, [u0 + 0.05, v1 + 0.02, w1 + 0.01], [u1 - 0.05, v1 + 0.02, w1 + 0.01], [u1 - 0.05, v1 + 0.12, w1 - 0.06], [u0 + 0.05, v1 + 0.12, w1 - 0.06], [0, 0.5, 0.85], SNOW); b.quad(F, [u0 + 0.05, v1 + 0.12, w1 - 0.06], [u1 - 0.05, v1 + 0.12, w1 - 0.06], [u1 - 0.05, v0 + 0.02, 0.32], [u0 + 0.05, v0 + 0.02, 0.32], [0, 0.88, 0.47], SNOW);
}
/** Ground floor with no shops: stone base, small windows or louvres. */
function plainBay(kit: Kit, F: Frame, u0: number, u1: number, f: number, gmin: number, s: Style, near: boolean, i: number) {
  const b = kit.b, m = (u0 + u1) / 2, w = Math.min(1.5, (u1 - u0) * 0.3); b.rect(F, u0, u1, gmin - 6, f + 1.3, 0.02, s.base, 0.85, 0, 1); b.rect(F, u0, u1, f + 3.4, f + GH, 0.02, s.base); b.rect(F, u0, m - w, f + 1.3, f + 3.4, 0.02, s.base); b.rect(F, m + w, u1, f + 1.3, f + 3.4, 0.02, s.base);
  if (i % 3 === 1) b.rect(F, m - w, m + w, f + 1.3, f + 3.4, -0.1, paint(0x3a3d41, L.lap), 0.8); else b.glass(F, m - w, m + w, f + 1.3, f + 3.4, -0.2, i % 3 ? K.apt : K.lobby, kit.seed = (kit.seed * 73 + 5) & 1023, 2, 2, s.frame, 1.2);
  b.side(F, m - w, f + 1.3, f + 3.4, -0.2, 0.02, 1, s.base); b.side(F, m + w, f + 1.3, f + 3.4, -0.2, 0.02, -1, s.base); b.flat(F, m - w, m + w, f + 1.3, -0.2, 0.02, 1, s.base); b.flat(F, m - w, m + w, f + 3.4, -0.2, 0.02, -1, s.base);
  if (near) { b.snow(F, m - w, m + w, f + 1.3, -0.2, 0.02, 0.1); b.box(F, u0, u1, f + GH - 0.3, f + GH, 0, 0.12, s.trim); b.snow(F, u0, u1, f + GH, 0, 0.12, 0.08); }
}

export function side(kit: Kit, F: Frame, m: Mass, sd: Side, vBase: number) {
  const b = kit.b, s = sd.st ?? m.st, near = sd.near ?? true, Ln = F.len, cols = columns(s, Ln), mx = F.ox + F.ux * Ln / 2, vTop = vBase + m.nf * m.st.fh, v2 = vTop + (m.top ? m.top[0] * m.top[1].fh : 0);
  const chunk = (u: number) => b.at(mx, F.oz + F.uz * u); chunk(Ln / 2);
  if (sd.blank) { const g = Math.min(gAt(F, 0), gAt(F, Ln)); b.rect(F, 0, Ln, m.on ?? g - 6, v2 + 0.6, 0, s.wall); cornice(b, F, 0, Ln, v2 + 0.6, m.top ? m.top[1] : s); return; }
  if (m.on === undefined) {
    const nb = Math.max(1, Math.round(Ln / (sd.bay ?? 5.4))), bw = Ln / nb, bays = Array.from({ length: nb }, (_, i) => { const a = gAt(F, i * bw), z = gAt(F, (i + 1) * bw), f = Math.max(a, z) + 0.06; return { u0: i * bw, u1: (i + 1) * bw, f, g: Math.min(a, z), ex: Math.max(0, Math.floor((vBase - f - GH + 0.02) / s.fh)) }; });
    let si = 0, left = 0, start = 0, sh: Shop | undefined;
    bays.forEach((q, i) => { chunk(q.u0); if (left === 0 && sd.shops?.length) { sh = sd.shops[si++ % sd.shops.length]; left = Math.min(sh.bays ?? 1, nb - i); start = i; }
      const top = vBase - q.ex * s.fh;
      if (sh) { const n = Math.min(sh.bays ?? 1, nb - start); shopBay(kit, F, q.u0, q.u1, q.f, q.g, sh, i === start, i === start + (n >> 1), s, near, i, sd.garland ?? false); left--; } else plainBay(kit, F, q.u0, q.u1, q.f, q.g, s, near, i);
      const gap = top - q.f - 4.84; b.rect(F, q.u0, q.u1, q.f + 4.8, top + 0.01, 0, s.wall, 0.85, 0, 1);
      if (near && gap > 1.75) { const a = q.f + 5.25, z = top - 0.4, x0 = q.u0 + 0.55, x1 = q.u1 - 0.55, P = s.trim; b.box(F, x0 - 0.12, x1 + 0.12, a - 0.14, a, 0, 0.12, P, 31); b.box(F, x0 - 0.12, x1 + 0.12, z, z + 0.12, 0, 0.08, P, 31); b.box(F, x0 - 0.12, x0, a, z, 0, 0.08, P, 25); b.box(F, x1, x1 + 0.12, a, z, 0, 0.08, P, 25); b.glass(F, x0, x1, a, z, 0.015, s.kind === K.apt ? K.lobby : s.kind, kit.seed = (kit.seed * 73 + 5) & 1023, 4, gap > 3 ? 2 : 1, s.frame, 0.8); if (b.detail > 0) b.snow(F, x0 - 0.1, x1 + 0.1, a, 0.02, 0.1, 0.07); }
      else if (near && b.detail > 0 && gap > 1.1) { const P = s.trim; b.box(F, q.u0 + 0.5, q.u1 - 0.5, q.f + 5.2, top - 0.3, 0, 0.05, P, 31, 0.02); b.rect(F, q.u0 + 0.62, q.u1 - 0.62, q.f + 5.32, top - 0.42, 0.07, s.span, 0.8); } });
    for (let i = 0; i < nb;) { let j = i; while (j < nb && bays[j].ex === bays[i].ex) j++; if (bays[i].ex) { chunk(bays[i].u0); upper(kit, F, i === 0 && j === nb ? cols : columns(s, bays[j - 1].u1 - bays[i].u0).map(c => [c[0] + bays[i].u0, c[1] + bays[i].u0] as [number, number]), bays[i].u0, bays[j - 1].u1, vBase - bays[i].ex * s.fh, bays[i].ex, s, near); } i = j; }
  }
  chunk(Ln / 2); upper(kit, F, cols, 0, Ln, vBase, m.nf, s, near);
  if (m.top) { const [n, T] = m.top; b.box(F, -0.1, Ln + 0.1, vTop - 0.12, vTop + 0.18, 0, 0.14, T.trim); if (near) b.snow(F, -0.1, Ln + 0.1, vTop + 0.18, 0, 0.14, 0.1); upper(kit, F, columns(T, Ln), 0, Ln, vTop, n, T, near, m.nf); }
  b.rect(F, 0, Ln, v2, v2 + 0.6, 0, (m.top ? m.top[1] : s).wall); cornice(b, F, 0, Ln, v2 + 0.6, m.top ? m.top[1] : s);
}

export function mass(kit: Kit, m: Mass): number {
  const b = kit.b, dat = m.on ?? Math.max(plainAt((m.x0 + m.x1) / 2, m.z1), plainAt(m.x0, m.z1)), vBase = m.on ?? dat + 0.06 + (m.gh ?? GH), top = vBase + m.nf * m.st.fh + (m.top ? m.top[0] * m.top[1].fh : 0) + 0.6;
  for (const k of ['E', 'W', 'N', 'S'] as const) { if (m.hide?.includes(k)) continue; const F = frame(k, m.x0, m.x1, m.z0, m.z1); side(kit, F, m, m[k] ?? { blank: true }, vBase); }
  roof(kit, m.x0, m.x1, m.z0, m.z1, top, (m.top ? m.top[1] : m.st).wall, m.mech ?? 1);
  if (!m.noCol) kit.colliders.push({ x0: m.x0, x1: m.x1, z0: m.z0, z1: m.z1, y0: (m.on ?? plainAt(m.x0, m.z0) - 6), y1: top });
  return top;
}
export function roof(kit: Kit, x0: number, x1: number, z0: number, z1: number, top: number, P: Paint, mech: number) {
  const b = kit.b, y = top - 0.42, R = rng((x0 * 31 + z0 * 17 + 9999) | 0), t = 0.35; b.at((x0 + x1) / 2, (z0 + z1) / 2);
  const F = frame('S', x0, x1, z0, z1, 0); b.flat(F, t, x1 - x0 - t, y, z0 - z1 + t, -t, 1, SNOW, 1);
  for (const k of ['E', 'W', 'N', 'S'] as const) { const f = frame(k, x0, x1, z0, z1, 0), i = { ...f, ox: f.ox - f.nx * t + f.ux * f.len, oz: f.oz - f.nz * t + f.uz * f.len, ux: -f.ux, uz: -f.uz, nx: -f.nx, nz: -f.nz }; b.rect(i, t, f.len - t, y, top + 0.1, 0, P, 0.8); }
  if (!mech || x1 - x0 < 9 || z1 - z0 < 9) return; const grey = paint(0x7d8186, L.rib), w = x1 - x0, d = z1 - z0;
  if (mech > 1) { const a = x0 + w * 0.24, c = x1 - w * 0.24, e = z0 + d * 0.24, g = z1 - d * 0.24; b.wbox(a, c, y, y + 4.4, e, g, paint(0x585c62, L.rib), 27 + 32); b.wbox(a - 0.05, c + 0.05, y + 4.4, y + 4.75, e - 0.05, g + 0.05, SNOW, 27 + 32); for (const [px, pz] of [[a, e], [c, g]]) b.bulb(px, y + 5.4, pz, 1, 0.08, 0.05, 1.1, R(), 4); }
  for (let i = 0; i < (mech > 1 ? 2 : 3) + w * d / 500; i++) { const cx = x0 + 3 + R() * (w - 6), cz = z0 + 3 + R() * (d - 6), sx = 0.9 + R() * 1.5, sz = 0.9 + R() * 1.6, h = 0.9 + R() * 1.1; b.wbox(cx - sx, cx + sx, y, y + h, cz - sz, cz + sz, grey, 27 + 32); b.wbox(cx - sx - 0.04, cx + sx + 0.04, y + h, y + h + 0.24, cz - sz - 0.04, cz + sz + 0.04, SNOW, 27 + 32); }
}
