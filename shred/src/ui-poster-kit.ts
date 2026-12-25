// Screen-print tools for the travel posters: flat inks, speckled "spray" shading, mountains, trees, the little orange rider, lettering.
// Posters are drawn on a sheet 900 units tall. A 2:3 poster shows x 0..600; wider sheets simply show more country on both sides (L..R).
export type G = CanvasRenderingContext2D;
export type Pts = number[]; // x, y, x, y ...
export interface Sheet { g: G; L: number; R: number; S: number /* device pixels per unit */; wide: boolean; r(): number }
export const H = 900;
export const rng = (seed: number) => { let s = (seed * 7919 + 17) >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const hash = (n: number, s: number) => { let t = Math.imul(n | 0, 374761393) + Math.imul(s | 0, 668265263); t = Math.imul(t ^ t >>> 13, 1274126177); return ((t ^ t >>> 16) >>> 0) / 4294967296; };
/** Smooth 1D noise, -1..1, the same for every sheet width. */
export const noise = (x: number, s: number) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return (hash(i, s) * (1 - u) + hash(i + 1, s) * u) * 2 - 1; };
export const fbm = (x: number, s: number, o = 4) => { let a = 0, k = .5; for (let i = 0; i < o; i++) { a += noise(x, s + i * 31) * k; x *= 2.07; k *= .5; } return a; };

export const path = (g: G, p: Pts, close = true) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); if (close) g.closePath(); };
export const poly = (g: G, c: string, p: Pts) => { g.fillStyle = c; path(g, p); g.fill(); };
export const disc = (g: G, c: string, x: number, y: number, r: number, ry = r) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, 7); g.fill(); };
export const box = (g: G, c: string, x: number, y: number, w: number, h: number) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
export const line = (g: G, c: string, w: number, p: Pts, cap: CanvasLineCap = 'round') => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = cap; g.lineJoin = 'round'; path(g, p, false); g.stroke(); };
/** Draw something inside a shape only. */
export const inside = (g: G, p: Pts | (() => void), f: () => void) => { g.save(); if (typeof p === 'function') { g.beginPath(); p(); } else path(g, p); g.clip(); f(); g.restore(); };
export const mix = (a: string, b: string, t: number) => { const f = (s: string, i: number) => parseInt(s.slice(i, i + 2), 16), c = (i: number) => Math.round(f(a, i) + (f(b, i) - f(a, i)) * t).toString(16).padStart(2, '0'); return '#' + c(1) + c(3) + c(5); };

/** Split-fountain sky: inks that run into each other on the roller. */
export function roll(s: Sheet, stops: [number, string][], y0 = 0, y1 = H) { const q = s.g.createLinearGradient(0, y0, 0, y1); for (const [o, c] of stops) q.addColorStop(o, c); s.g.fillStyle = q; s.g.fillRect(s.L - 2, y0 - 1, s.R - s.L + 4, y1 - y0 + 2); }

// ---- speckle. Twelve tiles from sparse to solid; a gradient is a stack of strips, so shading stays grainy like a real screen.
const LV = 12, TILE = 192, tiles = new Map<string, HTMLCanvasElement[]>(); let field: Float32Array | null = null;
function speck(c: string, big: boolean): HTMLCanvasElement[] {
  const k = c + big; let t = tiles.get(k); if (t) return t;
  if (tiles.size > 60) tiles.clear();
  if (!field) { const r = rng(99); field = new Float32Array(TILE * TILE); for (let i = 0; i < field.length; i++) field[i] = r(); }
  const q = parseInt(c.slice(1), 16);
  t = Array.from({ length: LV }, (_, n) => { const cv = document.createElement('canvas'); cv.width = cv.height = TILE; const g = cv.getContext('2d')!, im = g.createImageData(TILE, TILE), th = (n + .6) / LV, d = big ? 1 : 0;
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) if (field![(y >> d) * TILE + (x >> d)] < th) { const i = (y * TILE + x) * 4; im.data[i] = q >> 16; im.data[i + 1] = q >> 8 & 255; im.data[i + 2] = q & 255; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); return cv; });
  tiles.set(k, t); return t;
}
/** Speckled shade from (x0,y0), where it is `amt` dense, to nothing at (x1,y1). Fills the current clip. */
export function spray(s: Sheet, c: string, x0: number, y0: number, x1: number, y1: number, amt = 1) {
  const g = s.g, ts = speck(c, s.S > 1.5), dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1, n = LV, far = 2600; g.save(); g.translate(x0, y0); g.rotate(Math.atan2(dy, dx)); const q = g.createLinearGradient(0, 0, len, 0), al = Math.round(Math.min(1, amt) * 118).toString(16).padStart(2, '0'); q.addColorStop(0, c + al); q.addColorStop(1, c + '00'); g.fillStyle = q; g.fillRect(-far, -far, far + len, far * 2); amt *= .66;
  const inv = new DOMMatrix().rotate(-Math.atan2(dy, dx) * 180 / Math.PI).scale(1 / s.S);
  for (let i = 0; i < n; i++) { const d = amt * (1 - (i + .5) / n), k = Math.min(LV - 1, Math.floor(d * LV)); if (d <= .02) continue; const p = g.createPattern(ts[k], 'repeat')!; p.setTransform(inv); g.fillStyle = p; g.fillRect(i ? i / n * len : -far, -far, (i ? len / n : far + len / n) + .3, far * 2); }
  g.restore();
}
/** Speckled glow around a point. */
export function glow(s: Sheet, c: string, x: number, y: number, r0: number, r1: number, amt = .8) {
  const g = s.g, ts = speck(c, s.S > 1.5), n = 11, inv = new DOMMatrix().scale(1 / s.S), q = g.createRadialGradient(x, y, r0 * .9, x, y, r1), al = Math.round(Math.min(1, amt) * 150).toString(16).padStart(2, '0'); q.addColorStop(0, c + al); q.addColorStop(.45, c + Math.round(Math.min(1, amt) * 50).toString(16).padStart(2, '0')); q.addColorStop(1, c + '00'); g.fillStyle = q; g.fillRect(x - r1, y - r1, r1 * 2, r1 * 2); amt *= .6;
  for (let i = 0; i < n; i++) { const d = amt * (1 - i / n) ** 1.4, a = r0 + (r1 - r0) * i / n, b = r0 + (r1 - r0) * (i + 1) / n, k = Math.min(LV - 1, Math.floor(d * LV)); if (d < .04) break; const p = g.createPattern(ts[k], 'repeat')!; p.setTransform(inv); g.fillStyle = p; g.beginPath(); g.arc(x, y, b, 0, 7); if (i) g.arc(x, y, a, 7, 0, true); g.fill(); }
}
export const washes = () => tiles.clear();

// ---- land
/** Rolling or broken ground: every x of the sheet, from height f(x) down to `to`. Returns the outline. */
export function land(s: Sheet, c: string, f: (x: number) => number, to = H + 4, step = 6): Pts { const p: Pts = [s.L - 4, to]; for (let x = s.L - 4; x < s.R + step; x += step) p.push(x, f(x)); p.push(s.R + 6, to); poly(s.g, c, p); return p; }
/** Rough up a hand-drawn skyline. */
export function crag(p: Pts, r: () => number, amp = .16, depth = 3): Pts { let a = p; for (let d = 0; d < depth; d++) { const b: Pts = [a[0], a[1]]; for (let i = 2; i < a.length; i += 2) { const x0 = a[i - 2], y0 = a[i - 1], x1 = a[i], y1 = a[i + 1], l = Math.hypot(x1 - x0, y1 - y0); if (l > 9) { const k = (r() - .5) * 2 * amp * l, m = .35 + r() * .3; b.push(x0 + (x1 - x0) * m - (y1 - y0) / l * k, y0 + (y1 - y0) * m + (x1 - x0) / l * k); } b.push(x1, y1); } a = b; } return a; }
export interface Rock { lit: string; shade: string; rock?: string; rockShade?: string; sun?: -1 | 1; streak?: number; base: number; ribs?: number; haze?: string; hazeAmt?: number }
/** A mountain from its skyline: every summit throws a broken facet of shadow down its far side, bare rock shows in slanting slivers. */
export function massif(s: Sheet, sky: Pts, o: Rock) {
  const { g, r } = s, sun = o.sun ?? -1, n = sky.length / 2, X = (i: number) => sky[i * 2], Y = (i: number) => sky[i * 2 + 1], outline = [X(0), o.base, ...sky, X(n - 1), o.base];
  poly(g, o.lit, outline);
  inside(g, outline, () => {
    for (let i = 1; i < n - 1; i++) {
      if (!(Y(i) <= Y(i - 1) && Y(i) < Y(i + 1))) continue;
      const st = -sun; let j = i; while (j + st > 0 && j + st < n - 1 && (Y(j + st) >= Y(j) - 1.5)) j += st;                    // down the shaded side to the next notch
      let e = i; while (e - st > 0 && e - st < n - 1 && Y(e - st) >= Y(e) - 1.5) e -= st;
      const prom = Math.min(Y(j), Y(e)) - Y(i); if (prom < 7) continue;
      const deep = Math.min(o.base - Y(i), prom * (1.7 + r() * .9) + 24), rib: Pts = [X(i), Y(i)], back: Pts = []; let x = X(i), y = Y(i), w = 0; const lean = (X(j) - X(i)) / Math.max(20, Y(j) - Y(i));
      while (y < Y(i) + deep) { const d = 7 + r() * 17; y += d; w = 1 - w; x += lean * d * .2 + (w ? 1 : -.8) * (3 + r() * d * .62) * (r() < .85 ? 1 : -1); rib.push(x, y); }
      const m = 9, tx = x, ty = y; for (let q = 1; q < m; q++) { const k = q / m, bx = X(j) + (tx - X(j)) * k, by = Y(j) + (ty - Y(j)) * k; back.unshift(bx + (q % 2 ? 1 : -1) * (3 + r() * 11), by); }
      const edge: Pts = []; for (let q = j; q !== i; q -= st) edge.push(X(q), Y(q)); poly(g, o.shade, [...rib, ...back, ...edge]);
    }
    if (o.rock) { const cnt = (o.streak ?? 1) * (X(n - 1) - X(0)) / 5; for (let i = 0; i < cnt; i++) {
      const q = 1 + Math.floor(r() * (n - 2)), up = Y(q - 1) - Y(q + 1), dir = Math.sign(Y(q + 1) - Y(q - 1)) || 1, top = Y(q), dep = (r() ** 1.7) * (o.base - top) * .72 + 1, l = 12 + r() * 46, a = 1.02 + r() * .42, x = X(q) + (r() - .5) * 24 + dir * dep * .24, y = top + dep, dx = Math.cos(a) * l * dir, dy = Math.sin(a) * l, t = 1.6 + r() * 5.4;
      poly(g, dir === -sun ? o.rockShade ?? o.rock : o.rock, [x, y, x + dx * .3 + t * dir, y + dy * .26, x + dx * .62 + t * .4 * dir, y + dy * .55, x + dx, y + dy, x + dx * .5 - t * .5 * dir, y + dy * .62, x + dx * .2 - t * .3 * dir, y + dy * .32]); void up; } }
    if (o.haze) spray(s, o.haze, 0, o.base, 0, o.base - (o.base - Math.min(...sky.filter((_, i) => i % 2))) * .62, o.hazeAmt ?? .8);
  });
  return outline;
}
/** A ribbon that widens toward the viewer: a carved track, a road, a river. */
export function ribbon(g: G, c: string, p: Pts, w0: number, w1: number) {
  const pts: Pts = []; for (let i = 0; i + 7 < p.length; i += 6) for (let k = 0; k < 14; k++) { const t = k / 14, u = 1 - t; pts.push(u * u * u * p[i] + 3 * u * u * t * p[i + 2] + 3 * u * t * t * p[i + 4] + t * t * t * p[i + 6], u * u * u * p[i + 1] + 3 * u * u * t * p[i + 3] + 3 * u * t * t * p[i + 5] + t * t * t * p[i + 7]); }
  pts.push(p[p.length - 2], p[p.length - 1]); const a: Pts = [], b: Pts = [], n = pts.length / 2;
  for (let i = 0; i < n; i++) { const q = Math.min(n - 1, i + 1), o = Math.max(0, i - 1), dx = pts[q * 2] - pts[o * 2], dy = pts[q * 2 + 1] - pts[o * 2 + 1], l = Math.hypot(dx, dy) || 1, w = (w0 + (w1 - w0) * (i / n) ** 1.3) / 2; a.push(pts[i * 2] - dy / l * w, pts[i * 2 + 1] + dx / l * w); b.unshift(pts[i * 2] + dy / l * w, pts[i * 2 + 1] - dx / l * w); }
  poly(g, c, [...a, ...b]);
}

// ---- trees
export interface Leaf { d: string; s: string; l?: string; t?: string }
/** Snow-loaded conifer: skirts of dark boughs, snow lying on the sunny side. */
export function fir(s: Sheet, x: number, y: number, h: number, c: Leaf, sun = -1, fat = 1, snow = 1) {
  const { g, r } = s, n = Math.max(5, Math.min(12, Math.round(h / 24 + 2))), st = h * .95 / n; box(g, c.t ?? c.d, x - h * .012, y - h * .1, h * .024, h * .13);
  for (let i = n - 1; i >= 0; i--) {
    const ty = y - h + i * st, by = ty + st * 1.75, w = h * .2 * fat * ((i + .75) / n) ** .82 * (.88 + r() * .24), tilt = (r() - .5) * st * .3, teeth = Math.max(3, Math.round(w / 7)), p: Pts = [x, ty, x + w * .5, ty + (by - ty) * .62, x + w, by + tilt];
    for (let k = 1; k < teeth * 2; k++) p.push(x + w - w * k / teeth, by + tilt * (1 - k / teeth) + (k % 2 ? -st * .34 : st * (.06 + r() * .16)) + st * .12 * Math.sin(k / teeth / 2 * Math.PI)); p.push(x - w, by - tilt, x - w * .5, ty + (by - ty) * .62); poly(g, c.d, p);
    if (c.l) poly(g, c.l, [x, ty + st * .3, x - sun * w * .3, by - st * .55, x - sun * w * .72, by - st * .1, x - sun * w * .35, by - st * .28, x, by - st * .5]);
    if (snow > 0 && r() < snow) { const q = sun; poly(g, c.s, [x - q * w * .06, ty, x + q * w * .5, ty + (by - ty) * .6, x + q * w * .99, by + (q > 0 ? tilt : -tilt) - 1, x + q * w * .74, by - st * .34, x + q * w * .56, by - st * .1, x + q * w * .4, by - st * .52, x + q * w * .2, by - st * .3, x + q * w * .04, by - st * .72, x - q * w * .16, by - st * .5]); if (r() < .7) poly(g, c.s, [x - q * w * .2, by - st * .62, x - q * w * .62, by - st * .24, x - q * w * .9, by - st * .06, x - q * w * .56, by - st * .42]); }
  }
}
/** Distant forest: one flat ink, a saw-toothed edge. */
export function woods(s: Sheet, c: string, f: (x: number) => number, hgt: number, to: number, gap = .42, seed = 5) { const p: Pts = [s.L - 6, to]; let i = Math.floor((s.L - 20) / (hgt * gap)); for (; i * hgt * gap < s.R + 20; i++) { const x = (i + hash(i, seed) * .6) * hgt * gap, y = f(x), h = hgt * (.55 + hash(i, seed + 1) * .6), w = hgt * .2; p.push(x - w, y, x - w * .45, y - h * .36, x - w * .62, y - h * .34, x - w * .22, y - h * .7, x - w * .34, y - h * .68, x, y - h, x + w * .34, y - h * .68, x + w * .22, y - h * .7, x + w * .62, y - h * .34, x + w * .45, y - h * .36, x + w, y); } p.push(s.R + 6, to); poly(s.g, c, p); }
/** A ragged clump of needles or leaves. */
export function clump(s: Sheet, c: string, x: number, y: number, rx: number, ry: number, teeth = 16, rag = .3) { const p: Pts = []; for (let i = 0; i < teeth * 2; i++) { const a = i / teeth * Math.PI, k = i % 2 ? 1 - rag * (.6 + s.r() * .7) : 1 + s.r() * .1; p.push(x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k); } poly(s.g, c, p); }
/** White-barked trunk with dark eyes: aspen or birch. */
export function bark(s: Sheet, x: number, y0: number, y1: number, w: number, o: { a: string; b: string; ink: string; lean?: number; peel?: boolean }) {
  const { g, r } = s, k = (o.lean ?? 0) * (y0 - y1), shape: Pts = [x - w / 2, y0, x - w * .4 + k * .5, (y0 + y1) / 2, x - w * .28 + k, y1, x + w * .28 + k, y1, x + w * .42 + k * .5, (y0 + y1) / 2, x + w / 2, y0]; poly(g, o.a, shape);
  inside(g, shape, () => { poly(g, o.b, [x + w * .12, y0, x + w * .1 + k * .5, (y0 + y1) / 2, x + w * .08 + k, y1, x + w + k, y1, x + w * 2, y0]);
    for (let y = y1 + r() * 16; y < y0; y += o.peel ? 7 + r() * 17 : 16 + r() * 34) { const t = (y0 - y) / (y0 - y1), cx = x + k * t, q = r(); if (o.peel) box(g, o.ink, cx + (q - .75) * w, y, w * (.25 + r() * .5), 1.1 + r() * 1.6); else if (q < .4) poly(g, o.ink, [cx - w * .3, y, cx, y - w * .16, cx + w * .3, y + w * .02, cx, y + w * .24]); else box(g, o.ink, cx + (q < .7 ? -w * .6 : w * .1), y, w * .5, 1.5); } });
}

// ---- the orange rider who turns up on every poster
export type Pose = 'carve' | 'grab' | 'fly';
/** Side-on, regular stance, about `h` tall, feet at x, y. */
export function rider(s: Sheet, x: number, y: number, h: number, rot = 0, flip = 1, pose: Pose = 'carve', ink = '#17191c', coat = '#f07a12', deck = '#fff6e2') {
  const { g } = s; g.save(); g.translate(x, y); g.rotate(rot); g.scale(h * flip, h); g.lineCap = 'round'; g.lineJoin = 'round';
  const dark = mix(coat, '#3a0d18', .42), lite = mix(coat, '#ffffff', .3), pant = mix(ink, '#ffffff', .1), pantD = mix(ink, '#000000', .35);
  const limb = (c: string, w: number, a: [number, number], b: [number, number], d: [number, number], w2 = w) => { const p: Pts = [], q: Pts = [], n = 10; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t, X = u * u * a[0] + 2 * u * t * b[0] + t * t * d[0], Y = u * u * a[1] + 2 * u * t * b[1] + t * t * d[1], dx = 2 * u * (b[0] - a[0]) + 2 * t * (d[0] - b[0]), dy = 2 * u * (b[1] - a[1]) + 2 * t * (d[1] - b[1]), l = Math.hypot(dx, dy) || 1, k = (w + (w2 - w) * t) / 2; p.push(X - dy / l * k, Y + dx / l * k); q.unshift(X + dy / l * k, Y - dx / l * k); } poly(g, c, [...p, ...q]); disc(g, c, a[0], a[1], w / 2); disc(g, c, d[0], d[1], w2 / 2); };
  const tuck = pose === 'grab', fly = pose === 'fly', hip: [number, number] = tuck ? [-.08, -.31] : fly ? [-.03, -.42] : [-.07, -.37], nk: [number, number] = tuck ? [.1, -.6] : fly ? [.06, -.8] : [.12, -.71];
  // board: a flat camber with lifted tips, dark edge, lighter sheet
  const B = (o: number, k: number) => { g.beginPath(); g.moveTo(-.6 * k, -.075); g.quadraticCurveTo(-.5, .012, -.38, .02 + o); g.lineTo(.38, .02 + o); g.quadraticCurveTo(.5, .012, .6 * k, -.075); }; g.strokeStyle = ink; g.lineWidth = .078; B(0, 1); g.stroke(); g.strokeStyle = deck; g.lineWidth = .036; B(-.004, .99); g.stroke();
  // legs, back one in shade; boots
  const bk: [number, number] = tuck ? [-.4, -.34] : fly ? [-.3, -.27] : [-.36, -.3], fk: [number, number] = tuck ? [.36, -.42] : fly ? [.28, -.3] : [.36, -.33];
  limb(pantD, .19, [hip[0] - .02, hip[1]], bk, [-.24, -.1], .12); limb(pant, .2, [hip[0] + .03, hip[1]], fk, [.25, -.1], .125);
  for (const q of [-.25, .25]) { g.fillStyle = q < 0 ? pantD : ink; g.beginPath(); g.roundRect(q - .075, -.115, .15, .11, .03); g.fill(); box(g, coat, q - .07, -.075, .14, .022); }
  // back arm, jacket, front arm
  const ba: [number, number][] = tuck ? [[nk[0] - .07, nk[1] + .1], [-.2, -.6], [-.4, -.84]] : fly ? [[nk[0] - .08, nk[1] + .1], [-.24, -.66], [-.44, -.86]] : [[nk[0] - .07, nk[1] + .1], [-.18, -.46], [-.42, -.58]];
  const fa: [number, number][] = tuck ? [[nk[0] + .05, nk[1] + .11], [.4, -.38], [.13, -.07]] : fly ? [[nk[0] + .05, nk[1] + .1], [.3, -.6], [.47, -.78]] : [[nk[0] + .05, nk[1] + .11], [.36, -.42], [.5, -.5]];
  limb(dark, .125, ba[0], ba[1], ba[2], .095); disc(g, ink, ba[2][0], ba[2][1], .062);
  const ax = nk[0] - hip[0], ay = nk[1] - hip[1], l = Math.hypot(ax, ay), ux = ax / l, uy = ay / l, at = (u: number, v: number): [number, number] => [hip[0] + ux * l * u - uy * v, hip[1] + uy * l * u + ux * v];
  const coatPath = () => { g.beginPath(); g.moveTo(...at(1.02, .06)); g.quadraticCurveTo(...at(.98, .15), ...at(.72, .165)); g.quadraticCurveTo(...at(.4, .15), ...at(-.16, .19)); g.quadraticCurveTo(...at(-.26, .02), ...at(-.14, -.16)); g.quadraticCurveTo(...at(.4, -.15), ...at(.76, -.14)); g.quadraticCurveTo(...at(1, -.12), ...at(1.03, -.05)); g.closePath(); }; coatPath(); g.fillStyle = coat; g.fill();
  g.save(); coatPath(); g.clip(); poly(g, dark, [...at(1.2, -.3), ...at(1.1, -.03), ...at(.5, -.075), ...at(-.3, -.02), ...at(-.3, -.4)]); poly(g, lite, [...at(.62, -.3), ...at(.62, .3), ...at(.53, .3), ...at(.53, -.3)]); g.restore();
  limb(coat, .13, fa[0], fa[1], fa[2], .1); disc(g, ink, fa[2][0], fa[2][1], .064);
  // helmet, goggles, neck warmer
  const hx = nk[0] + (fly ? .045 : .07), hy = nk[1] - .085; disc(g, dark, hx - .015, hy + .075, .08, .06); disc(g, '#f3d9c0', hx + .035, hy + .03, .078); g.fillStyle = '#147a80'; g.beginPath(); g.arc(hx, hy - .008, .122, 2.75, 6.6); g.quadraticCurveTo(hx + .02, hy + .012, hx - .112, hy + .04); g.fill(); g.fillStyle = '#35b3ae'; g.beginPath(); g.arc(hx + .014, hy - .034, .08, 3.5, 5.6); g.fill(); g.fillStyle = ink; g.beginPath(); g.roundRect(hx - .02, hy - .03, .155, .078, .034); g.fill(); g.fillStyle = '#ffc23a'; g.beginPath(); g.roundRect(hx + .02, hy - .018, .1, .046, .02); g.fill(); g.restore();
}
/** Powder thrown up behind a turn: a billow with a flat foot and flung crumbs. */
export function puff(s: Sheet, c: string, x: number, y: number, w: number, h: number, dir = -1) {
  const { g, r } = s; g.save(); g.beginPath(); g.rect(x - w * 2.4, y - h * 3, w * 4.8, h * 3 + h * .06); g.clip(); const n = 13;
  for (let i = 0; i < n; i++) { const k = i / (n - 1), q = h * (.1 + .34 * Math.sin(Math.PI * Math.min(1, k * 1.12)) ** .8) * (.8 + r() * .4), cx = x + dir * w * k * (.9 + r() * .1), cy = y - h * (.02 + .52 * k * (1.25 - k)) - r() * h * .12; disc(g, c, cx, cy, q); } poly(g, c, [x, y + h * .06, x + dir * w * .16, y - h * .2, x + dir * w * .6, y - h * .32, x + dir * w * 1.04, y + h * .06]); g.restore();
  for (let i = 0; i < 22; i++) { const k = .25 + r() * .95, a = r(); disc(g, c, x + dir * w * k, y - h * (.4 + a * 1.0) * Math.min(1, k * 1.5), .7 + (1 - a) * r() * h * .055); }
}
export function flakes(s: Sheet, c: string, n: number, a = 1, b = 3.6) { for (let i = 0; i < n * (s.R - s.L) / 600; i++) disc(s.g, c, s.L + s.r() * (s.R - s.L), s.r() * H, a + s.r() ** 3 * (b - a)); }
export function stars(s: Sheet, c: string, n: number, y1: number) { for (let i = 0; i < n * (s.R - s.L) / 600; i++) { const x = s.L + s.r() * (s.R - s.L), y = s.r() ** 1.4 * y1, q = .6 + s.r() ** 5 * 2; disc(s.g, c, x, y, q); if (q > 1.9) { box(s.g, c, x - q * 3, y - .4, q * 6, .8); box(s.g, c, x - .4, y - q * 3, .8, q * 6); } } }

// ---- lettering
export const FACE = '"Sofia Sans Extra Condensed","Shred Narrow","Shred Wide",sans-serif', TEXT = 'Overpass,"Helvetica Neue",Arial,sans-serif';
export type GradeId = 'green' | 'blue' | 'black' | 'double' | 'triple';
/** Trail mark for a grade, centred on x, y. Returns its width. */
export function mark(g: G, k: GradeId, x: number, y: number, r: number, rim = '#ffffff'): number {
  const n = k === 'double' ? 2 : k === 'triple' ? 3 : 1, w = r * 2 + (n - 1) * r * 1.55; g.save(); g.lineWidth = r * .2; g.strokeStyle = rim; g.lineJoin = 'miter';
  for (let i = 0; i < n; i++) { const cx = x - (n - 1) * r * .775 + i * r * 1.55; g.beginPath(); if (k === 'green') g.arc(cx, y, r * .86, 0, 7); else if (k === 'blue') g.rect(cx - r * .8, y - r * .8, r * 1.6, r * 1.6); else { g.moveTo(cx, y - r * 1.12); g.lineTo(cx + r * .92, y); g.lineTo(cx, y + r * 1.12); g.lineTo(cx - r * .92, y); g.closePath(); } g.fillStyle = k === 'green' ? '#2f9e58' : k === 'blue' ? '#2070d8' : k === 'triple' ? '#d42a2a' : '#101215'; g.fill(); g.stroke(); }
  g.restore(); return w;
}
