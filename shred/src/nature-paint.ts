// Everything botanical that is painted: needle fronds, tufts, leaf clusters, fine bare twigs, bark. Drawn once per plant into its atlas.
import { Atlas, clamp, fbm3, mix, noise3, Rng, smooth } from './nature-kit';

export interface Box { x: number; y: number; w: number; h: number }
type Line = [number, number, number, number]; // x0 y0 x1 y1
const hex = (c: string) => { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
export const shadeCol = (c: string, k: number) => { const v = hex(c); return `rgb(${v.map(q => Math.round(clamp(q * k, 0, 255))).join(',')})`; };
export const mixCol = (a: string, b: string, t: number) => { const p = hex(a), q = hex(b); return `rgb(${p.map((v, i) => Math.round(mix(v, q[i], t))).join(',')})`; };
function strokes(g: CanvasRenderingContext2D, b: Box, sets: Map<string, Line[]>, w: number) {
  g.save(); g.beginPath(); g.rect(b.x + 1, b.y + 1, b.w - 2, b.h - 2); g.clip(); g.lineCap = 'round'; g.lineWidth = w;
  for (const [c, l] of sets) { g.strokeStyle = c; g.beginPath(); for (const s of l) { g.moveTo(s[0], s[1]); g.lineTo(s[2], s[3]); } g.stroke(); } g.restore();
}
const push = (m: Map<string, Line[]>, k: string, l: Line) => { const a = m.get(k); if (a) a.push(l); else m.set(k, [l]); };

export interface Frond {
  twigs: number; angle: number; needle: number /* px */; needleW?: number; density?: number; cols: string[]; stem: string; prof: (t: number) => number;
  snow: number /* 0..1 share of the frond under snow */; lump: number /* px radius of a snow pad */; sub?: number; hang?: number; needleAng?: number; under?: string /* dark base stroke */; stemW?: number; droopy?: number;
}
/** A flat spray seen from above: stem along +x, side twigs, needles, and snow lying along the twigs. */
export function frond(A: Atlas, b: Box, r: Rng, o: Frond): void {
  const g = A.g, mid = b.y + b.h / 2, segs: { x: number; y: number; a: number; len: number; w: number; k: number }[] = [], L = b.w - o.needle - 4, X0 = b.x + 1, bend = r.r(-0.04, 0.04) * b.h;
  const at = (t: number) => ({ x: X0 + t * L, y: mid + bend * Math.sin(t * 3.1) + (noise3(t * 6, b.y * 0.13, b.x * 0.1) - 0.5) * 4 });
  const walk = (x: number, y: number, a: number, len: number, w: number, k: number, curl: number) => { const n = Math.max(2, Math.round(len / 5)); for (let i = 0; i < n; i++) { segs.push({ x, y, a, len: len / n, w: w * (1 - 0.75 * i / n), k }); x += Math.cos(a) * len / n; y += Math.sin(a) * len / n; a += curl / n; } };
  const twig = (t: number, sd: number) => { const p = at(t), hw = o.prof(t) * b.h * 0.5 - o.needle * 0.6; if (hw < 4) return; const ang = o.angle * r.r(0.74, 1.24), len = Math.min(hw / Math.sin(ang) * (r.n() < 0.16 ? r.r(0.35, 0.65) : r.r(0.72, 1.08)), (X0 + L - p.x) / Math.max(0.3, Math.cos(ang) * 0.85)); if (len < 5) return; const curl = -sd * ang * r.r(0.15, 0.7); walk(p.x, p.y, sd * ang, len, 2.2, 1, curl);
    const ns = Math.round(len / 100 * (o.sub ?? 6)); for (let i = 0; i < ns; i++) { const q = (i + r.r(0.4, 0.9)) / (ns + 0.4), a = sd * ang + curl * q, s2 = i % 2 ? 1 : -1; walk(p.x + Math.cos(sd * ang + curl * q * 0.5) * len * q, p.y + Math.sin(sd * ang + curl * q * 0.5) * len * q, a + s2 * 0.75, len * 0.34 * (1 - q * 0.7) * r.r(0.7, 1.2), 1.2, 2, -s2 * 0.3); } };
  { let p = at(0); const n = 24; for (let i = 1; i <= n; i++) { const q = at(i / n); segs.push({ x: p.x, y: p.y, a: Math.atan2(q.y - p.y, q.x - p.x), len: Math.hypot(q.x - p.x, q.y - p.y), w: (o.stemW ?? 5) * (1 - 0.8 * i / n), k: 0 }); p = q; } }
  for (let i = 0; i < o.twigs; i++) for (const sd of [-1, 1]) twig(clamp(0.02 + (i + r.r(0, 0.8) + (sd > 0 ? 0.4 : 0)) / o.twigs * 0.95), sd);
  // stems, then needles from dark to light so the lit tips lie on top
  g.save(); g.beginPath(); g.rect(b.x + 1, b.y + 1, b.w - 2, b.h - 2); g.clip(); g.lineCap = 'round'; for (const s of segs) { g.strokeStyle = shadeCol(o.stem, r.r(0.75, 1.15)); g.lineWidth = Math.max(0.8, s.w); g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(s.x + Math.cos(s.a) * s.len, s.y + Math.sin(s.a) * s.len); g.stroke(); } g.restore();
  const nA = o.needleAng ?? 0.95; for (let pass = 0; pass < 3; pass++) { const m = new Map<string, Line[]>(); for (const s of segs) { const n = Math.max(1, Math.round(s.len * 0.5 * (o.density ?? 1))); for (let i = 0; i < n; i++) for (const sd of [-1, 1]) { const q = r.n(), a = s.a + sd * nA * r.r(0.45, 1.15), l = o.needle * r.r(0.6, 1.1) * (s.k === 2 ? 0.8 : 1) * (pass === 2 ? 0.75 : 1), x = s.x + Math.cos(s.a) * s.len * q, y = s.y + Math.sin(s.a) * s.len * q; const c = pass === 0 ? shadeCol(o.under ?? o.cols[0], r.pick([0.45, 0.6, 0.72])) : shadeCol(r.pick(o.cols), pass === 1 ? r.pick([0.75, 0.9, 1]) : r.pick([1, 1.15, 1.35])); push(m, c, [x, y, x + Math.cos(a) * l, y + Math.sin(a) * l]); } } strokes(g, b, m, o.needleW ?? 1.5); }
  // snow: pads that thicken where twigs cross, broken up by noise so needles show between them
  if (o.snow > 0) for (const s of segs) { const x = s.x + Math.cos(s.a) * s.len / 2, y = s.y + Math.sin(s.a) * s.len / 2, big = fbm3(x * 0.016 / o.lump * 11, y * 0.021 / o.lump * 11, b.y * 0.77 + b.x * 0.31, 2), n = fbm3(x * 0.06 / o.lump * 11, y * 0.06 / o.lump * 11, 7 + b.y, 2), ex = (big - 0.5) * 1.5 + (n - 0.5) * 1.1 + o.snow - 0.5 + (s.k === 0 ? 0.12 : s.k === 2 ? -0.04 : 0); // big drifts across several twigs, thin lines elsewhere, bare needles between
    if (ex < 0) continue; const e = clamp(ex * 1.6), R = o.lump * (0.42 + 1.15 * e) * r.r(0.7, 1.25) * (s.k === 2 ? 0.8 : 1), j = R * 0.55; A.lump(x + r.r(-j, j), y + r.r(-j, j), R * r.r(1, 1.45), R * r.r(0.75, 1.05), s.a + r.r(-0.5, 0.5), R * 0.95, b); }
}
/** Long needles bursting from a shoot end (pines) with a cushion of snow. */
export function tuft(A: Atlas, b: Box, r: Rng, o: { cols: string[]; needle: number; shoots: number; snow: number; stem: string; per?: number; pad?: number }): void {
  const cx = b.x + b.w * 0.5, cy = b.y + b.h * 0.56, sh: { x: number; y: number; a: number }[] = []; for (let i = 0; i < o.shoots; i++) { const a = r.r(0, 6.28), d = Math.sqrt(r.r(0.1, 1)) * b.w * 0.29; sh.push({ x: cx + Math.cos(a) * d, y: cy + Math.sin(a) * d * 0.85, a: a + r.r(-0.6, 0.6) }); }
  A.g.lineCap = 'round'; for (const s of sh) { A.g.strokeStyle = shadeCol(o.stem, r.r(0.6, 1)); A.g.lineWidth = 3; A.g.beginPath(); A.g.moveTo(cx, cy + b.h * 0.1); A.g.quadraticCurveTo((cx + s.x) / 2, (cy + s.y) / 2 + 6, s.x, s.y); A.g.stroke(); }
  for (let p = 0; p < 3; p++) { const m = new Map<string, Line[]>(); for (const s of sh) for (let i = 0; i < (o.per ?? 34); i++) { const a = s.a + (r.n() + r.n() - 1) * 2.2, l = o.needle * r.r(0.6, 1.05) * (p === 2 ? 0.85 : 1), q = r.r(-7, 7); push(m, shadeCol(r.pick(o.cols), [0.5, 0.85, 1.2][p] * r.pick([0.85, 1, 1.15])), [s.x + Math.cos(s.a) * q, s.y + Math.sin(s.a) * q, s.x + Math.cos(a) * l, s.y + Math.sin(a) * l + l * 0.12]); } strokes(A.g, b, m, 1.5); }
  for (const s of sh) if (r.n() < o.snow) for (let i = 0; i < 7; i++) { const R = r.r(0.045, 0.085) * b.w * (o.pad ?? 1); A.lump(s.x + r.r(-1, 1) * R * 1.3, s.y - R * 0.5 + r.r(-0.4, 0.4) * R, R * 1.25, R * 0.8, r.r(-0.3, 0.3), R * 0.55, b); }
}
/** Round trembling leaves in a loose cluster on fine twigs. */
export function leaves(A: Atlas, b: Box, r: Rng, o: { cols: string[]; n: number; size: number; twig: string; fill?: number }): void {
  const g = A.g, cx = b.x + b.w / 2, cy = b.y + b.h / 2; g.save(); g.beginPath(); g.rect(b.x + 1, b.y + 1, b.w - 2, b.h - 2); g.clip(); const tips: [number, number][] = [];
  const grow = (x: number, y: number, a: number, l: number, w: number, d: number) => { for (let i = 0; i < 6; i++) { const nx = x + Math.cos(a) * l / 6, ny = y + Math.sin(a) * l / 6; g.strokeStyle = shadeCol(o.twig, r.r(0.8, 1.1)); g.lineWidth = w * (1 - i * 0.1); g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke(); x = nx; y = ny; a += r.r(-0.18, 0.18); tips.push([x, y]); if (d < 3 && r.n() < 0.6) grow(x, y, a + r.pick([-1, 1]) * r.r(0.5, 0.95), l * 0.5, w * 0.6, d + 1); } };
  for (let i = 0; i < 5; i++) grow(cx, cy, i / 5 * 6.28 + r.r(-0.4, 0.4), b.w * 0.42, 2.4, 1);
  for (let p = 0; p < 3; p++) for (let i = 0; i < o.n / 3; i++) { const t = r.pick(tips), x = t[0] + r.r(-1, 1) * o.size * 1.6, y = t[1] + r.r(-1, 1) * o.size * 1.6; if (Math.hypot(x - cx, y - cy) > b.w * 0.485 - o.size) continue; const s = o.size * r.r(0.65, 1.1), a = r.r(0, 6.28), sq = r.r(0.45, 1), c = r.pick(o.cols); g.save(); g.translate(x, y); g.rotate(a); g.scale(1, sq); g.fillStyle = shadeCol(c, [0.6, 0.85, 1.08][p] * r.r(0.88, 1.12)); g.beginPath(); g.moveTo(-s * 0.55, 0); g.quadraticCurveTo(-s * 0.5, -s * 0.62, 0, -s * 0.5); g.quadraticCurveTo(s * 0.45, -s * 0.35, s * 0.68, 0); g.quadraticCurveTo(s * 0.45, s * 0.35, 0, s * 0.5); g.quadraticCurveTo(-s * 0.5, s * 0.62, -s * 0.55, 0); g.fill(); g.strokeStyle = shadeCol(c, 0.7); g.lineWidth = 0.6; g.beginPath(); g.moveTo(-s * 0.5, 0); g.lineTo(s * 0.6, 0); g.stroke(); g.restore(); }
  g.restore();
}
/** Bare branch with ever finer twigs, stem along +x; a line of snow lies on the upper side (toward -y). */
export function twigs(A: Atlas, b: Box, r: Rng, o: { col: string; tip: string; w: number; depth: number; spread: number; snow: number; fan?: number; lump?: number; dense?: number }): void {
  const g = A.g, mid = b.y + b.h / 2; g.save(); g.beginPath(); g.rect(b.x + 1, b.y + 1, b.w - 2, b.h - 2); g.clip(); g.lineCap = 'round';
  const grow = (x: number, y: number, a: number, l: number, w: number, d: number) => { const n = Math.max(3, Math.round(l / 9)); for (let i = 0; i < n; i++) { const t = i / n, nx = x + Math.cos(a) * l / n, ny = y + Math.sin(a) * l / n, ww = Math.max(1.7, w * (1 - 0.72 * t)); g.strokeStyle = mixCol(o.col, o.tip, clamp(d / o.depth * 0.7 + t * 0.3)); g.lineWidth = ww; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke();
      if (o.snow > 0 && d < o.depth && Math.abs(Math.cos(a)) > 0.25 && noise3(nx * 0.045, ny * 0.045, b.y) < o.snow) { const q = (o.lump ?? 2) * (1.15 - 0.3 * d); A.lump(nx, ny - ww * 0.5 - q * 0.3, l / n * 0.8, q + ww * 0.3, a, Math.max(2.8, q + ww * 0.5), b); }
      x = nx; y = ny; a += r.r(-0.09, 0.09) + (mid - y) / b.h * 0.05; if (d < o.depth && t > 0.08 && r.n() < (o.dense ?? 0.5)) grow(x, y, a + (i % 2 ? 1 : -1) * r.r(0.55, 1) * o.spread, l * (1 - t * 0.7) * r.r(0.38, 0.6), ww * 0.62, d + 1); } };
  const f = o.fan ?? 1; for (let i = 0; i < f; i++) grow(b.x + 1, mid, f > 1 ? (i / (f - 1) - 0.5) * 1.1 : r.r(-0.05, 0.05), b.w * r.r(0.9, 0.97), o.w, 0); g.restore();
}
export type BarkKind = 'fir' | 'plates' | 'aspen' | 'birch' | 'cedar' | 'redwood' | 'silver';
/** Bark fills its whole box; noise is evaluated per pixel. Snow plaster goes into the thickness map (the mesh decides where it shows). */
export function bark(A: Atlas, b: Box, r: Rng, kind: BarkKind, a: string, c: string, dark: string): void {
  const { w, h } = b, img = A.g.createImageData(w, h), P = hex(a), Q = hex(c), D = hex(dark), z = r.r(0, 90), bump = new Float32Array(w * h), plates: number[] = [];
  if (kind === 'plates') { const nx = Math.max(3, Math.round(w / 52)), ny = Math.max(3, Math.round(h / 108)); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) plates.push((i + (j % 2) * 0.5 + r.r(0.15, 0.85)) / nx * w, (j + r.r(0.1, 0.9)) / ny * h, r.n()); }
  const M = Math.round(w * 0.14);
  for (let y = 0; y < h; y++) for (let xx = 0; xx < w + M; xx++) {
    const x = xx, k = y * w + xx % w; let t = 0.5, dk = 0, hh = 0; const n = noise3(x * 0.4, y * 0.4, z);
    if (kind === 'fir') { const f = fbm3(x * 0.07, y * 0.028, z, 4); t = f + (n - 0.5) * 0.3; dk = smooth(0.42, 0.3, f) * 0.7; hh = f * 5; const bl = noise3(x * 0.16, y * 0.2, z + 5); if (bl > 0.8) { t += 0.2; hh += 1; } }
    else if (kind === 'plates') { let d1 = 1e9, d2 = 1e9, id = 0; const wx = x + (fbm3(x * 0.05, y * 0.05, z, 2) - 0.5) * 34, wy = y + (fbm3(x * 0.05, y * 0.05, z + 9, 2) - 0.5) * 40; for (let i = 0; i < plates.length; i += 3) { let dx = Math.abs(wx - plates[i]); const dy = (wy - plates[i + 1]) * 0.42, d = dx * dx + dy * dy; if (d < d1) { d2 = d1; d1 = d; id = plates[i + 2]; } else if (d < d2) d2 = d; }
      const e = Math.sqrt(d2) - Math.sqrt(d1), fl = fbm3(x * 0.09, y * 0.03, id * 30, 3); dk = smooth(7, 1.5, e); t = 0.25 + id * 0.5 + (fl - 0.5) * 0.9; hh = smooth(0, 9, e) * 7 + Math.floor(fl * 5) * 0.9; }
    else if (kind === 'aspen') { const f = fbm3(x * 0.03, y * 0.05, z, 3); t = 0.65 + (f - 0.5) * 0.7 + (n - 0.5) * 0.12; const lines = noise3(x * 0.03, y * 0.55, z + 7); dk = lines > 0.8 ? (lines - 0.8) * 2.4 : 0; hh = f; }
    else if (kind === 'birch') { const f = fbm3(x * 0.025, y * 0.03, z, 3); t = 0.55 + (f - 0.5) * 0.9; const ln = noise3(x * 0.045, y * 0.8, z + 3), gate = noise3(x * 0.09 + 5, y * 0.11, z + 8); dk = smooth(0.72, 0.86, ln) * smooth(0.42, 0.62, gate) * 0.85; const pe = noise3(x * 0.02, y * 0.05, z + 13); if (pe > 0.72) { t -= 0.35; hh += 1; } hh += f; }
    else if (kind === 'cedar' || kind === 'redwood') { const s = kind === 'redwood' ? 1 : 1.5, wv = (fbm3(x * 0.02, y * 0.006, z, 2) - 0.5) * 60, f = fbm3((x + wv) * 0.085 * s, y * 0.009, z, 4), f2 = fbm3((x + wv) * 0.3, y * 0.02, z + 4, 2); t = f * 0.8 + f2 * 0.35; dk = smooth(0.46, 0.33, f) * 0.85; hh = f * 11 + f2 * 1.6; }
    else { const wv = (fbm3(x * 0.015, y * 0.01, z, 2) - 0.5) * 40, f = fbm3((x + wv) * 0.12, y * 0.008, z, 4); t = f; dk = smooth(0.36, 0.28, f) * 0.8; hh = f * 5; }
    t = clamp(t); const L = 0.88 + n * 0.24, f = xx < w ? 1 : 1 - (xx - w) / M; for (let q = 0; q < 3; q++) { const v = mix(mix(P[q], Q[q], t), D[q], clamp(dk)) * L; img.data[k * 4 + q] = f < 1 ? mix(img.data[k * 4 + q], v, f) : v; } img.data[k * 4 + 3] = 255; bump[k] = f < 1 ? mix(bump[k], hh, f) : hh; // the first columns fade into what lies past the right edge, so the bark closes round the trunk
  }
  A.g.putImageData(img, b.x, b.y);
  if (kind === 'aspen') { const g = A.g; g.save(); g.beginPath(); g.rect(b.x, b.y, w, h); g.clip(); const n = Math.round(w * h / 5200); for (let i = 0; i < n; i++) { const x = b.x + r.r(0.08, 0.92) * w, y = b.y + r.r(0.05, 0.95) * h, s = r.r(0.05, 0.13) * w; g.fillStyle = shadeCol(dark, r.r(0.8, 1.2)); g.beginPath(); g.ellipse(x, y, s, s * r.r(0.35, 0.6), 0, 0, 6.3); g.fill(); g.lineWidth = Math.max(1, s * 0.16); g.strokeStyle = shadeCol(dark, 1.1); for (const e of [-1, 1]) { g.beginPath(); g.moveTo(x + e * s * 0.7, y - s * 0.2); g.quadraticCurveTo(x + e * s * 1.5, y + s * 0.1, x + e * s * 2.1, y + s * r.r(0.5, 1)); g.stroke(); } g.fillStyle = shadeCol(c, 0.62); g.beginPath(); g.ellipse(x, y, s * 0.4, s * 0.16, 0, 0, 6.3); g.fill(); } g.restore(); }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = (b.y + y) * A.w + b.x + x; A.bump[k] = bump[y * w + x]; A.snow[k] = clamp(fbm3(x * 0.035, y * 0.03, z + 40, 3) * 1.7 - 0.3) * 9; }
}
