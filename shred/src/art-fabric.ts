// Cloth. Every tile is seamless and stands for 0.6 m of fabric; drawn in a 512-unit space.
import type { FabricVisual } from './types';
import { type C, TAU, alpha, at, contours, curve, dark, disc, grad, hash, ink, layer, light, luma, mix, noise, polygon, rect, rng, star } from './art-kit';

const S = 512;
let twill: HTMLCanvasElement | null = null;
/** Fine diagonal weave plus a faint slub, laid over everything. */
function weave(c: C, k = 1) {
  if (!twill) { const l = layer(64, 64), t = l.c; for (let y = 0; y < 64; y += 2) for (let x = 0; x < 64; x += 2) { const d = ((x + y) / 2) % 4; t.fillStyle = d === 0 ? 'rgba(0,0,0,.16)' : d === 2 ? 'rgba(255,255,255,.13)' : 'rgba(0,0,0,.03)'; t.fillRect(x, y, 2, 2); } const r = rng(1); for (let i = 0; i < 40; i++) { t.fillStyle = r() < .5 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.07)'; t.fillRect(Math.floor(r() * 26) * 2, Math.floor(r() * 32) * 2, 4 + Math.floor(r() * 4) * 2, 2); } twill = l.cv; }
  const p = c.createPattern(twill, 'repeat'); if (!p) return; c.save(); c.globalAlpha = k; c.fillStyle = p; c.fillRect(0, 0, S, S); c.restore();
}
/** Draw fn at a position and again wherever it would cross the tile edge. */
const wrap = (c: C, x: number, y: number, r: number, fn: () => void) => { for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) if (x + dx + r > 0 && x + dx - r < S && y + dy + r > 0 && y + dy - r < S) { c.save(); c.translate(x + dx, y + dy); fn(); c.restore(); } };
/** A flat-felled seam with a double row of thread. */
function seam(c: C, y: number, col: string) {
  rect(c, 0, y - 1, S, 3, 'rgba(0,0,0,.32)'); rect(c, 0, y + 2, S, 2, 'rgba(255,255,255,.14)');
  c.save(); c.strokeStyle = col; c.lineWidth = 2.2; c.setLineDash([9, 5.222]); for (const d of [-9, 9]) { c.beginPath(); c.moveTo(0, y + d); c.lineTo(S, y + d); c.stroke(); } c.restore();
}
const blob = (r: () => number, R: number, sx: number, sy: number) => { const p: number[][] = [], n = 9; for (let i = 0; i < n; i++) { const a = i / n * TAU, q = R * (.55 + r() * .6); p.push([Math.cos(a) * q * sx, Math.sin(a) * q * sy]); } return curve(p, true); };

const PAINT: Record<FabricVisual['pattern'], (c: C, v: FabricVisual, r: () => number) => void> = {
  solid(c, v) { rect(c, 0, 0, S, S, v.a); c.fillStyle = alpha(v.b, .5); for (let i = 0; i < S; i += 32) { c.fillRect(i, 0, 2, S); c.fillRect(0, i, S, 2); } weave(c); seam(c, 256, alpha(v.c, .85)); },
  colorblock(c, v) {
    rect(c, 0, 0, S, S, v.a); const z = (y: number) => [[-4, y], [128, y - 46], [256, y], [384, y - 46], [516, y]];
    ink(c, polygon([...z(300), [516, 516], [-4, 516]]), v.c); ink(c, polygon([...z(338), [516, 516], [-4, 516]]), v.b); weave(c);
    for (const y of [292, 346]) { c.save(); c.strokeStyle = alpha(y < 300 ? dark(v.a, .45) : light(v.b, .45), .8); c.lineWidth = 2.4; c.setLineDash([9, 6]); c.beginPath(); z(y).forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); c.restore(); } seam(c, 1, alpha(v.c, .7));
  },
  stripes(c, v) { rect(c, 0, 0, S, S, v.a); for (let i = 0; i < 4; i++) { rect(c, 0, i * 128 + 30, S, 50, v.b); rect(c, 0, i * 128 + 90, S, 9, i % 2 ? v.b : v.c); } weave(c, 1.2); c.fillStyle = 'rgba(0,0,0,.05)'; for (let x = 0; x < S; x += 8) c.fillRect(x, 0, 3, S); },
  plaid(c, v) {
    rect(c, 0, 0, S, S, v.a); const set: [number, number, string, number][] = [[20, 74, v.b, .62], [108, 22, v.b, .62], [158, 8, v.c, .85], [198, 8, v.b, .7], [62 - 8, 6, v.c, .8]];
    for (let q = 0; q < 2; q++) for (const [o, w, col, a] of set) { c.fillStyle = alpha(col, a * .72); c.fillRect(q * 256 + o, 0, w, S); c.fillRect(0, q * 256 + o, S, w); }
    c.save(); c.strokeStyle = alpha(v.a, .28); c.lineWidth = 3; c.beginPath(); for (let i = -S; i < S; i += 8) { c.moveTo(i, 0); c.lineTo(i + S, S); } c.stroke(); c.restore(); weave(c, 1.3);
  },
  camo(c, v, r) { rect(c, 0, 0, S, S, v.a); for (const [col, n, R] of [[v.b, 13, 74], [v.c, 11, 58], [dark(v.b, .45), 10, 42], [v.a, 7, 30]] as [string, number, number][]) for (let i = 0; i < n; i++) { const x = r() * S, y = r() * S, p = blob(r, R * (.7 + r() * .6), 1.5, .72); wrap(c, x, y, R * 2.4, () => ink(c, p, col)); } weave(c); },
  snowcamo(c, v, r) {
    rect(c, 0, 0, S, S, v.a); for (const [col, n, R] of [[mix(v.a, v.b, .45), 12, 80], [v.b, 11, 54], [v.c, 9, 34], [light(v.a, .7), 9, 40]] as [string, number, number][]) for (let i = 0; i < n; i++) { const x = r() * S, y = r() * S, a = (r() - .5) * .8, k = R * (.6 + r() * .7), p = polygon([[-k * 1.5, 0], [-k * .7, -k * .42], [k * .2, -k * .5], [k * 1.4, -k * .1], [k * .8, k * .3], [k * .1, k * .22], [-k * .5, k * .46]]); wrap(c, x, y, k * 1.8, () => at(c, 0, 0, a, 1, () => ink(c, p, col))); } weave(c);
  },
  puffer(c, v, r) {
    // four baffles; each is a row of soft pillows lit from above, pinched at the stitch lines
    const up2 = luma(v.b) > luma(v.a), n = 4, h = S / n, a = up2 ? v.b : v.a, lowc = up2 ? v.a : v.b, dk = luma(a) < .2, hi = light(a, dk ? .34 : .4), lo = mix(lowc, '#05060c', .45); rect(c, 0, 0, S, S, a);
    const glow = (x: number, y: number, rx: number, ry: number, col: string, k: number) => wrap(c, x, y, rx, () => { c.scale(1, ry / rx); const q = c.createRadialGradient(0, 0, 0, 0, 0, rx); q.addColorStop(0, alpha(col, k)); q.addColorStop(.5, alpha(col, k * .55)); q.addColorStop(1, alpha(col, 0)); c.fillStyle = q; c.fillRect(-rx, -rx, rx * 2, rx * 2); });
    for (let i = 0; i < n; i++) {
      const y = i * h, g = c.createLinearGradient(0, y, 0, y + h); ([[0, lo, .85], [.05, lowc, .7], [.16, a, 0], [.56, a, 0], [.84, lowc, .75], [.97, lo, .8], [1, lo, .95]] as [number, string, number][]).forEach(([p, q, k]) => g.addColorStop(p, alpha(q, k))); c.fillStyle = g; c.fillRect(0, y, S, h + .5);
      const m = 5; for (let k = 0; k < m; k++) { const x = (k + (i % 2) * .5 + (r() - .5) * .34) * S / m, w = 44 + r() * 26; glow(x, y + h * .36, w, h * .26, hi, .72); glow(x - w * .2, y + h * .27, w * .5, h * .1, '#ffffff', dk ? .22 : .4); glow(x + S / m / 2, y + h * .5, 24, h * .46, lo, .3); }
      for (let k = 0; k < 22; k++) { const x = (k + r() * .8) * S / 22, L = 16 + r() * 34, up = k % 2 > 0, y0 = up ? y + h - 1 : y + 1, d = up ? -1 : 1, q = (r() - .5) * 16; wrap(c, x, y0, 34, () => { for (const [dx, col, al] of [[0, lo, .5], [3.4, hi, .5]] as [number, string, number][]) { c.strokeStyle = alpha(col, al); c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(dx, 0); c.quadraticCurveTo(dx, d * L * .5, dx + q, d * L); c.stroke(); } }); }
    }
    c.save(); c.lineWidth = 2.6; c.setLineDash([10, 6]); c.strokeStyle = alpha(v.c, .7); for (let i = 0; i < n; i++) { c.beginPath(); c.moveTo(0, i * h + 1.4); c.lineTo(S, i * h + 1.4); c.stroke(); } c.restore(); weave(c, .35);
  },
  splatter(c, v, r) {
    rect(c, 0, 0, S, S, v.a); const cols = [v.b, v.c, v.b, v.c, light(v.a, .32)];
    for (let i = 0; i < 17; i++) {
      const x = r() * S, y = r() * S, R = 9 + r() * r() * 34, col = cols[i % 5], ray = Array.from({ length: 8 + Math.floor(R / 5) }, () => [r() * TAU, R * (1.15 + r() * r() * 2.3), R * (.08 + r() * .17)]), drip = R > 22 && i % 2 ? 50 + r() * 80 : 0;
      wrap(c, x, y, R * 3.5 + drip, () => { disc(c, 0, 0, R, col, null, 0, R * .93); for (const [a, d, q] of ray) at(c, 0, 0, a, 1, () => { ink(c, polygon([[R * .6, -R * .24], [R * 1.05, -q * .5], [d, -q * .35], [d, q * .35], [R * 1.05, q * .5], [R * .6, R * .24]]), col); disc(c, d, 0, q, col, null, 0, q * .85); if (q > R * .12) disc(c, d * 1.22, q, q * .5, col); }); if (drip) { ink(c, polygon([[-R * .3, 0], [R * .3, 0], [3, drip], [-3, drip]]), col); disc(c, 0, drip, 6, col, null, 0, 9); } disc(c, -R * .3, -R * .35, R * .2, light(col, .4)); });
    }
    c.beginPath(); for (let i = 0; i < 170; i++) { const x = r() * S, y = r() * S, q = .8 + r() * 2.2; c.moveTo(x + q, y); c.arc(x, y, q, 0, TAU); } c.fillStyle = alpha(v.b, .8); c.fill(); weave(c);
  },
  gradient(c, v) { const g = c.createLinearGradient(0, 0, 0, S); [[0, v.a], [.16, mix(v.a, v.c, .8)], [.3, v.a], [.52, v.b], [.68, dark(v.b, .22)], [.82, v.b], [1, v.a]].forEach(([p, q]) => g.addColorStop(p as number, q as string)); c.fillStyle = g; c.fillRect(0, 0, S, S); weave(c); },
  checker(c, v) { rect(c, 0, 0, S, S, v.b); const q = 64; c.fillStyle = v.a; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) c.fillRect(i * q, j * q, q, q); rect(c, 0, 250, S, 12, v.c); weave(c); },
  topo(c, v) {
    rect(c, 0, 0, S, S, v.a); const n = noise(hash(v.a), 4), n2 = noise(hash(v.b), 8), f = (x: number, y: number) => n(x / 128, y / 128) * .72 + n2(x / 64, y / 64) * .28, lv = Array.from({ length: 13 }, (_, i) => .16 + i * .055);
    contours(f, S, S, 10.6667, lv).forEach((p, i) => { c.strokeStyle = i % 4 === 1 ? v.c : v.b; c.lineWidth = i % 4 === 1 ? 5 : 2.8; c.lineCap = 'round'; c.stroke(p); }); weave(c);
  },
  flames(c, v) {
    rect(c, 0, 0, S, S, v.a); const row = (y: number, k: number, col: string | CanvasGradient, ph: number) => { const p = new Path2D(); p.moveTo(-S, S + 4); const n = 4, w = S / n, hs = [1, .62, .86, .5]; for (let i = -n; i < n * 2; i++) { const x = i * w + ph, h = 330 * k * hs[((i % n) + n) % n]; p.lineTo(x, y); p.bezierCurveTo(x + w * .02, y - h * .45, x + w * .5, y - h * .42, x + w * .3, y - h); p.bezierCurveTo(x + w * .78, y - h * .72, x + w * .98, y - h * .4, x + w * .72, y - h * .1); p.quadraticCurveTo(x + w * .74, y + 26, x + w, y); } p.lineTo(S * 2, S + 4); p.closePath(); ink(c, p, col); };
    row(420, 1, v.b, 0); row(440, .7, mix(v.b, v.c, .55), 6); row(462, .42, v.c, 10); rect(c, 0, 497, S, 15, v.c); weave(c); seam(c, 0, alpha(v.b, .8)); seam(c, S, alpha(v.a, .8));
  },
  stars(c, v, r) {
    rect(c, 0, 0, S, S, v.a); for (let i = 0; i < 6; i++) { const x = r() * S, y = r() * S, R = 110; wrap(c, x, y, R, () => { const g = c.createRadialGradient(0, 0, 0, 0, 0, R); g.addColorStop(0, alpha(mix(v.a, v.b, .3), .6)); g.addColorStop(1, alpha(v.a, 0)); c.fillStyle = g; c.fillRect(-R, -R, R * 2, R * 2); }); }
    for (let i = 0; i < 130; i++) disc(c, r() * S, r() * S, .8 + r() * 2.2, i % 5 ? v.b : v.c); const spot: number[][] = []; for (let i = 0, t = 0; i < 26 && t < 400; t++) { const x = r() * S, y = r() * S; if (spot.some(p => { const dx = Math.abs(p[0] - x), dy = Math.abs(p[1] - y); return Math.hypot(Math.min(dx, S - dx), Math.min(dy, S - dy)) < 72; })) continue; spot.push([x, y]); const R = 9 + r() * 15, col = i % 3 ? v.b : v.c, four = i % 2; wrap(c, x, y, R * 3, () => { const g = c.createRadialGradient(0, 0, 0, 0, 0, R * 2.4); g.addColorStop(0, alpha(col, .5)); g.addColorStop(1, alpha(col, 0)); c.fillStyle = g; c.fillRect(-R * 2.4, -R * 2.4, R * 4.8, R * 4.8); ink(c, star(four ? 4 : 5, R * 1.25, R * (four ? .34 : .54)), col); }); i++; } weave(c, .8);
  },
  holo(c, v, r) {
    const n = 7, q = S / n, jit = Array.from({ length: n * n }, () => [(r() - .5) * .62, (r() - .5) * .62]), pt = (i: number, j: number) => { const k = jit[((j + n) % n) * n + (i + n) % n]; return [(i + k[0]) * q, (j + k[1]) * q]; }, cols = [v.a, v.b, v.c, light(v.a, .5)], hue = (t: number) => { const u = (((t % 1) + 1) % 1) * 4, i = Math.floor(u); return mix(cols[i], cols[(i + 1) % 4], u - i); };
    rect(c, 0, 0, S, S, v.a); for (let j = -1; j <= n; j++) for (let i = -1; i <= n; i++) { const k = ((j + n) % n) * n + (i + n) % n, a = pt(i, j), b = pt(i + 1, j), d = pt(i, j + 1), e = pt(i + 1, j + 1), h1 = (i + j) / n + jit[k][0] * .5, h2 = h1 + .18 + jit[k][1] * .4; ink(c, polygon([a, b, d]), grad(c, a[0], a[1], d[0], d[1], hue(h1), light(hue(h1 + .2), .35)), hue(h1), 1.5); ink(c, polygon([b, e, d]), grad(c, b[0], b[1], d[0], d[1], light(hue(h2), .25), hue(h2 + .22)), hue(h2), 1.5); } weave(c, .35);
  },
  brick(c, v, r) {
    rect(c, 0, 0, S, S, v.b); const w = 128, h = 42.667; for (let j = 0; j < 12; j++) for (let i = 0; i < 4; i++) { const col = r() < .5 ? mix(v.a, v.c, r() * .7) : light(v.a, r() * .14), x = i * w + (j % 2) * 64; for (const dx of [0, -S]) { rect(c, x + dx + 3, j * h + 3, w - 6, h - 6, col); rect(c, x + dx + 3, j * h + 3, w - 6, 5, light(col, .16)); rect(c, x + dx + 3, j * h + h - 9, w - 6, 6, dark(col, .2)); } } weave(c, 1.2);
  },
  argyle(c, v) {
    rect(c, 0, 0, S, S, v.a); const w = 128, h = 170.667; for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { if (i <= 4) { const x = i * w, y = j * h; ink(c, polygon([[x, y - h / 2], [x + w / 2, y], [x, y + h / 2], [x - w / 2, y]]), v.b); } }
    c.save(); c.strokeStyle = v.c; c.lineWidth = 3.4; c.setLineDash([12, 6.4]); c.beginPath(); for (let i = -1; i < 5; i++) for (let j = -1; j < 4; j++) { const x = i * w + w / 2, y = j * h + h / 2; c.moveTo(x - w / 2, y - h / 2 + h / 2 - h / 2); c.lineTo(x + w / 2, y + h / 2); c.moveTo(x + w / 2, y - h / 2); c.lineTo(x - w / 2, y + h / 2); } c.stroke(); c.restore();
    weave(c, 1.4); c.fillStyle = 'rgba(0,0,0,.05)'; for (let x = 0; x < S; x += 8) c.fillRect(x, 0, 3, S);
  },
};
export function fabric(c: C, size: number, v: FabricVisual): void {
  c.save(); c.beginPath(); c.rect(0, 0, size, size); c.clip(); c.scale(size / S, size / S); c.lineJoin = 'round'; (PAINT[v.pattern] ?? PAINT.solid)(c, v, rng(hash(v.pattern + v.a + v.b + v.c))); c.restore();
}
