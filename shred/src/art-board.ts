// Topsheets, part one: the graphic designs. All drawn in a 512 x 2048 space, y = 0 at the nose.
// Bindings sit near y 610-760 and 1290-1440: keep faces and lettering out of there.
import { type C, TAU, alpha, at, contours, curve, dark, disc, flake, grad, halftone, ink, layer, light, line, mix, noise, polygon, radial, rect, rng, specks, text, walk } from './art-kit';
import { sparkle } from './art-fig';

export const W = 512, H = 2048;
export type Painter = (c: C) => void;

export const GRAPHIC: Record<string, Painter> = {
  // A transit map blown up until it is only shape: one fat route, interchanges, a river.
  line(c) {
    rect(c, 0, 0, W, H, '#f2641e');
    c.save(); c.globalAlpha = .5; const r = rng(4); for (let i = 0; i < 46; i++) { const x = r() * 520 - 40, y = i * 46, w = 60 + r() * 150; at(c, x, y, Math.PI / 4 * (i % 3 === 0 ? 1 : 0), 1, () => rect(c, 0, 0, w, 30 + r() * 60, i % 2 ? '#e85812' : '#f77636')); } c.restore();
    const river = 'M-80 1600C60 1640 110 1830 250 1800S430 1650 620 1720'; line(c, river, '#0c4c56', 236, 'butt'); line(c, river, '#11707a', 212, 'butt');
    for (const [dx, dy] of [[0, -62], [30, -14], [-20, 34], [20, 76]]) { c.save(); c.translate(dx, dy); c.setLineDash([70, 46, 24, 60]); line(c, river, '#3fb0ae', 7); c.restore(); }
    const route = (d: string, w: number, col: string) => { line(c, d, '#1a1b26', w + 22, 'butt'); line(c, d, col, w, 'butt'); };
    const main = 'M256 210V420L380 544V640L128 892V1440L300 1612V2100';
    route('M-40 1180L70 1070H290L560 800', 32, '#ffd27a'); route('M560 1560H410L66 1216V500L-60 374', 32, '#7fd6cf'); route('M-40 1990H190L560 1620', 32, '#ffd27a');
    route(main, 96, '#fff4e2'); line(c, main, '#f2641e', 14, 'butt');
    const stop = (x: number, y: number, q = 30) => disc(c, x, y, q, '#fff4e2', '#1a1b26', 14);
    stop(380, 592); stop(254, 766); for (const y of [930, 1330]) stop(128, y); stop(214, 1526); stop(300, 1690); stop(66, 640, 21); stop(430, 930, 21); stop(470, 1560, 21);
    line(c, 'M300 1884H190', '#1a1b26', 74); line(c, 'M300 1884H190', '#fff4e2', 46); disc(c, 300, 1884, 12, '#f2641e'); disc(c, 190, 1884, 12, '#1f8f94');
    disc(c, 256, 246, 142, '#1a1b26'); disc(c, 256, 246, 120, '#fff4e2'); disc(c, 256, 246, 84, '#f2641e'); at(c, 256, 246, 0, 1, () => { ink(c, 'M0 -54L46 8H18V52H-18V8H-46Z', '#fff4e2'); });
    ink(c, 'M214 882H444V1446H214Z', '#f2641e', '#1a1b26', 13); at(c, 238, 1424, -Math.PI / 2, 1, () => { text(c, 'ASSEMBLY', 0, 4, 80, 18, '#1a1b26'); }); at(c, 350, 1424, -Math.PI / 2, 1, () => { rect(c, 0, 0, 520, 12, '#1a1b26'); text(c, 'YOU ARE HERE', 2, 28, 48, 10, '#fff4e2'); });
    line(c, 'M128 1130H214', '#1a1b26', 14); disc(c, 128, 1130, 46, '#1f8f94', '#1a1b26', 14); disc(c, 128, 1130, 17, '#fff4e2');
  },
  // Rec-room stripes that climb the deck and roll over into a sun.
  retro(c) {
    rect(c, 0, 0, W, H, '#2b1610'); halftone(c, 0, 0, W, H, 30, '#3a2017', (u, v) => .5 + .3 * Math.sin(v * 9 + u * 3));
    const cols = ['#146a70', '#8b2230', '#cf3f22', '#ee7b22', '#f3b52f', '#f8ebcf'], q = 'M256 330V620C256 900 398 860 398 1140V2100';
    c.save(); c.globalAlpha = .9; for (let i = 0; i < 24; i++) at(c, 256, 330, i * TAU / 24, 1, () => ink(c, 'M-13 -262H13L24 -420H-24Z', '#5a2416')); c.restore();
    for (let i = 0; i < 6; i++) { const w = 490 - i * 74; disc(c, 256, 330, w / 2, cols[i]); line(c, q, cols[i], w, 'butt'); }
    disc(c, 256, 330, 60, '#f8ebcf'); flake(c, 256, 330, 50, '#cf3f22', 14, 1);
    at(c, 34, 1990, -Math.PI / 2, 1, () => text(c, 'SEVENTY-EIGHT', 0, 0, 84, 19, '#f3b52f', false, 1.6, 'round'));
    specks(c, 0, 0, W, H, 500, alpha('#2b1610', .7), 2.6, 3);
  },
  // Masonry at the tail comes apart into weather at the nose.
  brick(c) {
    rect(c, 0, 0, W, H, grad(c, 0, 0, 0, 1500, '#0f1b3a', '#1d3562', '#5b5a7e')); const r = rng(21), bw = 128, bh = 54;
    for (let i = 0; i < 90; i++) disc(c, r() * W, r() * 1200, 1.5 + r() * 5, alpha('#ffffff', .25 + r() * .6));
    const kinds: [number, number, number, number, number][] = [[150, 210, 128, 0, .1], [392, 372, 88, 1, .3], [94, 500, 72, 3, .2], [300, 590, 104, 2, 0], [438, 700, 54, 0, .4], [130, 760, 80, 1, .1]];
    for (const [x, y, s, k, a] of kinds) { flake(c, x + 4, y + 7, s, '#0a142c', 13, k, a); flake(c, x, y, s, '#ffffff', 11, k, a); }
    const g: number[][] = [[0, H]]; for (let x = 0; x <= W; x += bw / 2) { const y = 1270 + ((x / 64 * 7919) % 5) * 56 - 80; g.push([x, y], [x + bw / 2, y]); } g.push([W, H]); ink(c, polygon(g), '#d8cbb8');
    for (let row = 0; row < 26; row++) for (let i = -1; i < 5; i++) {
      const y0 = H - 6 - row * bh, x0 = i * bw + (row % 2) * bw / 2 + bw / 2, t = Math.max(0, (row - 11 - r() * 3) / 14), gone = r();
      if (t > 0 && gone < t * .95) continue;
      const lift = t * t * 260, x = x0 + (r() - .5) * t * 130, y = y0 - bh / 2 - lift, rot = (r() - .5) * t * 2.4, s = 1 - t * .45, col = mix(['#b24a30', '#9c3c28', '#c25a3a', '#a84630', '#8a3324'][Math.floor(r() * 5)], '#dbe8f8', Math.min(.8, t * .8));
      at(c, x, y, rot, s, () => { rect(c, -60, -23, 120, 46, col); rect(c, -60, -23, 120, 8, light(col, .22)); rect(c, -60, 14, 120, 9, dark(col, .25)); for (let k = 0; k < 5; k++) rect(c, -54 + r() * 104, -16 + r() * 30, 4 + r() * 9, 3 + r() * 3, dark(col, .18)); if (t > .1) { rect(c, -60, -29, 120, 9, '#f4faff'); } });
    }
    for (let i = 0; i < 26; i++) { const y = 760 + r() * 640; flake(c, r() * W, y, 10 + r() * 22, '#ffffff', 15, i % 4, r()); }
    // one lit window left in the wall
    at(c, 256, 1700, 0, 1, () => { ink(c, 'M-104 130V-40A104 104 0 0 1 104 -40V130Z', '#e9dcc6', '#6e2a1e', 10); ink(c, 'M-78 118V-38A78 78 0 0 1 78 -38V118Z', grad(c, 0, -120, 0, 120, '#ffe9a8', '#ff9d3b'), '#3a1d18', 10); line(c, 'M0 -114V116M-76 -20H76M-76 50H76', '#3a1d18', 9); ink(c, 'M-122 122H122V150H-122Z', '#e9dcc6', '#6e2a1e', 8); ink(c, curve([[-126, 122], [-90, 98], [-30, 108], [40, 94], [100, 104], [128, 122]]), '#fafdff'); });
  },
  // Survey sheet: tinted bands, tight contours, one line down.
  topo(c) {
    const n = noise(77), f = (x: number, y: number) => { const u = x / 210, v = y / 300; return n(u, v) * .62 + n(u * 2.1 + 9, v * 2.1 + 5) * .27 + n(u * 4.3, v * 4.3 + 40) * .1; };
    const cols = ['#0b2f36', '#0f4448', '#16595a', '#23736c', '#3f9080', '#79b592', '#bdd6a4', '#f2e6b8', '#fbf6e4'], lo = .22, hi = .78, S = 8, lay = layer(Math.ceil(W / S) + 1, Math.ceil(H / S) + 1), lc = lay.c;
    const id = lc.createImageData(lay.cv.width, lay.cv.height), px = cols.map(k => parseInt(k.slice(1), 16));
    for (let j = 0; j < lay.cv.height; j++) for (let i = 0; i < lay.cv.width; i++) { const q = (f(i * S, j * S) - lo) / (hi - lo) * cols.length, p = px[Math.min(cols.length - 1, Math.max(0, Math.floor(q)))], o = (j * lay.cv.width + i) * 4; id.data[o] = p >> 16; id.data[o + 1] = p >> 8 & 255; id.data[o + 2] = p & 255; id.data[o + 3] = 255; }
    lc.putImageData(id, 0, 0); c.imageSmoothingEnabled = true; c.drawImage(lay.cv, -S / 2, -S / 2, lay.cv.width * S, lay.cv.height * S);
    const lv: number[] = []; for (let i = 1; i < 27; i++) lv.push(lo + (hi - lo) * i / 27);
    contours(f, W, H, 14, lv).forEach((p, i) => { const maj = (i + 1) % 3 === 0; c.strokeStyle = maj ? '#07242a' : alpha('#07242a', .42); c.lineWidth = maj ? 5 : 2.4; c.lineCap = 'butt'; c.stroke(p); });
    const path = walk([[330, 120], [250, 330], [360, 560], [210, 800], [120, 1010], [290, 1240], [380, 1460], [230, 1680], [260, 1930]], 200), pd = new Path2D(); path.forEach((q, i) => i ? pd.lineTo(q[0], q[1]) : pd.moveTo(q[0], q[1]));
    c.save(); c.lineCap = 'round'; c.setLineDash([34, 26]); c.strokeStyle = '#fbf6e4'; c.lineWidth = 24; c.stroke(pd); c.strokeStyle = '#f2541a'; c.lineWidth = 14; c.stroke(pd); c.restore();
    line(c, 'M290 80L370 160M370 80L290 160', '#fbf6e4', 34); line(c, 'M290 80L370 160M370 80L290 160', '#f2541a', 21); disc(c, 260, 1930, 40, '#f2541a', '#fbf6e4', 10); disc(c, 260, 1930, 12, '#fbf6e4');
    at(c, 396, 1016, 0, 1, () => { disc(c, 0, 0, 78, '#fbf6e4', '#07242a', 7); ink(c, 'M0 -62L16 0H-16Z', '#f2541a'); ink(c, 'M0 62L16 0H-16Z', '#07242a'); line(c, 'M-62 0H-34M62 0H34', '#07242a', 6); });
  },
  // Kitchen floor on a radiator.
  checker(c) {
    rect(c, 0, 0, W, H, '#ff5b3a'); rect(c, 0, 0, W, H, grad(c, 0, 900, 0, H, '#ff7a3a', '#ff3f6b')); const N = 6, q = W / N, X = (u: number, v: number) => u * q + Math.sin(v * .5 + u * .55) * Math.min(1, v / 12) * 40, Y = (u: number, v: number) => v * q * (1 + v * .012) + Math.sin(u * 1.15 + v * .22) * v * v * .5;
    const rows = 13, drip = [250, 90, 380, 170, 300, 60, 210, 130];
    for (let i = -1; i < N + 1; i++) for (let j = 0; j < rows; j++) {
      const p = new Path2D(), K = 5; for (let k = 0; k <= K; k++) { const v = j + k / K; k ? p.lineTo(X(i, v), Y(i, v)) : p.moveTo(X(i, v), Y(i, v)); } for (let k = 0; k <= K; k++) { const u = i + k / K; p.lineTo(X(u, j + 1), Y(u, j + 1)); } for (let k = K; k >= 0; k--) { const v = j + k / K; p.lineTo(X(i + 1, v), Y(i + 1, v)); } for (let k = K; k >= 0; k--) { const u = i + k / K; p.lineTo(X(u, j), Y(u, j)); } p.closePath(); const f = (i + j) % 2 ? '#17181d' : '#fff6e6'; ink(c, p, f, f, 1.5);
    }
    // drips run off the bottom row in the colour of the tile above
    for (let i = -1; i < N + 1; i++) { const a = X(i, rows), b = X(i + 1, rows), y = Math.min(Y(i, rows), Y(i + 1, rows)) - 30, L = drip[i + 1], f = (i + rows - 1) % 2 ? '#17181d' : '#fff6e6', m = (a + b) / 2, w = (b - a) * .5; const yb = Math.max(Y(i, rows), Y(i + 1, rows)) + L; ink(c, `M${a - 1} ${y}V${Y(i, rows)}C${a} ${yb - L * .5} ${m - w * .55} ${yb - L * .6} ${m - w * .55} ${yb}A${w * .55} ${w * .6} 0 0 0 ${m + w * .55} ${yb}C${m + w * .55} ${yb - L * .6} ${b} ${yb - L * .5} ${b + 1} ${Y(i + 1, rows)}V${y}Z`, f); line(c, `M${m - w * .28} ${yb - 46}V${yb - 6}`, f === '#17181d' ? '#565a6c' : '#ffffff', 9); if (L > 200) { ink(c, `M${m} ${yb + 60}C${m + 22} ${yb + 96} ${m + 26} ${yb + 104} ${m + 26} ${yb + 116}A26 26 0 0 1 ${m - 26} ${yb + 116}C${m - 26} ${yb + 104} ${m - 22} ${yb + 96} ${m} ${yb + 60}Z`, f); disc(c, m - 9, yb + 116, 6, f === '#17181d' ? '#565a6c' : '#ffc9a8'); } }
    // puddle at the tail
    ink(c, curve([[-30, 2080], [-30, 1900], [60, 1868], [150, 1904], [240, 1862], [330, 1890], [420, 1850], [540, 1886], [540, 2080]], true), '#17181d'); line(c, 'M46 1906Q90 1886 132 1908M210 1896Q246 1878 286 1894M392 1880Q430 1868 470 1884', '#565a6c', 10); line(c, 'M120 1990Q256 1950 400 1986', '#3a3d4c', 14);
  },
  // Eight-bit nor'easter over the row.
  pixel(c) {
    const Q = 16, n = 32, m = 128, px = (x: number, y: number, f: string, w = 1, h = 1) => { c.fillStyle = f; c.fillRect(x * Q, y * Q, w * Q, h * Q); }, r = rng(12);
    const sky = ['#120b2e', '#1f1450', '#34207a', '#5a2f9c', '#8f43ae', '#cf5a9a', '#ff8a72', '#ffc46b'], B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    for (let y = 0; y < m; y++) for (let x = 0; x < n; x++) { const v = Math.max(0, (y - 26) / 70) * 7.4, i = Math.floor(v), d = v - i > (B[(y % 4) * 4 + x % 4] + .5) / 16 ? 1 : 0; px(x, y, sky[Math.min(7, i + d)]); }
    // cloud with a flat, shaded belly
    const cloud = (cx: number, cy: number, s: number) => { for (let y = -12; y < 9; y++) for (let x = -18; x < 18; x++) { const inn = (a: number, b: number, q: number) => (x - a * s) ** 2 + (y - b * s) ** 2 < (q * s) ** 2; if ((inn(0, -3, 8) || inn(-8, 0, 6) || inn(8, 0, 6.4) || inn(-13, 3, 4) || inn(13, 3, 4)) && y < 6 * s) { const top = inn(-1, -4, 6.4) || inn(-9, -1, 4) || inn(7, -1.4, 4.4); px(cx + x, cy + y, y > 3 * s ? '#6a7ab8' : top ? '#ffffff' : '#c3cdf0'); } } };
    cloud(15, 17, 1); cloud(27, 37, .55); cloud(2, 40, .5);
    const z = ['..XXXX', '..XXX.', '.XXX..', '.XXXXX', '...XX.', '..XX..', '..X...', '.X....', '.X....']; const zap = (ox: number, oy: number, s: number) => z.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === 'X') { px(ox + i * s, oy + j * s, i > 2 ? '#ffd02e' : '#fff3b0', s, s); } }));
    zap(8, 25, 2); zap(22, 44, 1);
    for (let i = 0; i < 150; i++) { const x = Math.floor(r() * n), y = 26 + Math.floor(r() * 84); if (r() < .22) { px(x, y - 1, '#fff'); px(x - 1, y, '#fff', 3); px(x, y + 1, '#fff'); } else px(x, y, r() < .5 ? '#ffffff' : '#b7c6ff'); }
    // skyline, then snow
    let x = 0; while (x < n) { const w = 4 + Math.floor(r() * 4), h = 12 + Math.floor(r() * 18), y = 112 - h; px(x, y, '#1a1038', w, h + 6); px(x, y, '#ffffff', w, 1); for (let j = 2; j < h - 1; j += 3) for (let i = 1; i < w - 1; i += 2) px(x + i, y + j, r() < .55 ? '#ffd45a' : '#3a2a70'); x += w; }
    for (let i = 0; i < n; i++) { const h = Math.round(110 + Math.sin(i * .4) * 2 + Math.sin(i * .17 + 2)); px(i, h, '#ffffff', 1, 20); px(i, h + 5, '#cfdcff', 1, 13); if ((i + 1) % 3) px(i, h + 10, '#94aae8', 1, 8); }
    // tiny rider mid-air
    const guy = ['....OO...', '...OOOO..', '...SGG...', '..RRRR...', 'SRRRRRRS.', '...RRR...', '..BBBB...', '..B..BB..', 'YYYYYYYYY'], pal: Record<string, string> = { O: '#1f9aa0', S: '#f0c5a6', G: '#17181d', R: '#f2641e', B: '#26303f', Y: '#ffd02e' };
    guy.forEach((row, j) => [...row].forEach((ch, i) => { if (pal[ch]) px(7 + i * 2, 60 + j * 2, pal[ch], 2, 2); }));
  },
  // Star chart with constellations nobody else will confirm.
  constellation(c) {
    rect(c, 0, 0, W, H, grad(c, 0, 0, 0, H, '#0a1130', '#14245a', '#0a1130')); const r = rng(31), gold = '#e9c46a', pale = '#cfe0ff', n = noise(8);
    for (let i = 0; i < 42; i++) { const y = i * 50, x = 256 + Math.sin(i * .16) * 150 + (n(i * .5, 1) - .5) * 120; disc(c, x, y, 130, radial(c, x, y, 0, 130, alpha('#6a7ee0', .11), alpha('#6a7ee0', 0))); }
    c.beginPath(); c.fillStyle = '#ffffff'; for (let i = 0; i < 520; i++) { const q = .8 + r() ** 5 * 4, x = r() * W, y = r() * H; c.moveTo(x + q, y); c.arc(x, y, q, 0, TAU); } c.fill();
    c.save(); c.globalAlpha = .75; for (const R of [210, 330, 460, 610, 780, 960]) disc(c, 256, 1024, R, null, gold, R === 610 ? 5 : 2.2); for (let i = 0; i < 24; i++) at(c, 256, 1024, i * TAU / 24, 1, () => line(c, 'M0 -210V-1010', alpha(gold, .55), 2)); for (let i = 0; i < 180; i++) at(c, 256, 1024, i * TAU / 180, 1, () => line(c, `M0 -610V${i % 5 ? -624 : -640}`, gold, 3)); c.restore();
    const con = (pts: number[][], links: number[][], ox: number, oy: number, s: number) => { for (const [a, b] of links) { const p = pts[a], q = pts[b], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy), g = 15 / s / l; line(c, `M${ox + (p[0] + dx * g) * s} ${oy + (p[1] + dy * g) * s}L${ox + (q[0] - dx * g) * s} ${oy + (q[1] - dy * g) * s}`, pale, 4.5); } pts.forEach((p, i) => { const x = ox + p[0] * s, y = oy + p[1] * s, big = i % 3 === 0; disc(c, x, y, big ? 34 : 22, radial(c, x, y, 0, big ? 34 : 22, alpha('#9fc0ff', .7), alpha('#9fc0ff', 0))); sparkle(c, x, y, big ? 27 : 17, big ? '#fff6d8' : '#ffffff'); disc(c, x, y, big ? 6 : 4, '#fff'); }); };
    const ghost = (x: number, y: number, s: number, d: string, more: string) => at(c, x, y, 0, s, () => { ink(c, d, alpha(gold, .13), alpha(gold, .75), 4); line(c, more, alpha(gold, .5), 3); });
    ghost(256, 330, 1.05, 'M-34 -190Q0 -210 34 -190L104 158H140V196H-140V158H-104Z', 'M-52 -100H52M-66 -26H66M-82 60H82M-96 130H96M-20 -190L-60 150M20 -190L60 150');
    ghost(300, 974, 1.12, 'M-116 90C-130 20 -106 0 -112 -48C-120 -66 -140 -66 -196 -40C-204 -56 -182 -70 -168 -78C-150 -112 -100 -120 -78 -78C-60 -30 -70 0 -60 30C0 -10 90 0 190 14C180 60 140 70 130 90C110 140 40 156 -20 150C-70 146 -110 130 -116 90Z', 'M-40 50C20 20 100 30 170 24M-30 74C30 50 90 60 140 52M-10 98C30 84 70 90 100 84M-20 150V206M36 148V204');
    ghost(256, 1650, 1.12, 'M-110 120V-80C-100 -170 60 -180 86 -70C92 -40 90 -20 88 10C120 -30 160 -60 178 -20C190 20 140 70 108 100C96 112 88 116 86 124ZM-122 124H100V190H-122Z', 'M-90 136V178M-60 136V178M-30 136V178M0 136V178M30 136V178M60 136V178M-104 -40H86M-106 20H88');
    con([[0, -170], [-30, -60], [30, -60], [-62, 60], [62, 60], [-120, 170], [120, 170], [-95, 170], [95, 170]], [[0, 1], [0, 2], [1, 2], [1, 3], [2, 4], [3, 4], [3, 7], [4, 8], [5, 7], [7, 8], [8, 6]], 256, 330, 1.05);          // the Lesser Traffic Cone
    con([[-150, -40], [-96, -66], [-70, -10], [-66, 70], [10, 60], [130, 20], [90, 120], [-20, 140], [-20, 200], [40, 196]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 3], [7, 8], [6, 9]], 256, 960, 1.18);      // the Goose
    con([[-90, 150], [-96, 20], [-60, -110], [40, -120], [70, 0], [140, -50], [150, 20], [66, 90], [60, 150]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 0], [1, 4]], 244, 1660, 1.1);           // the Lost Mitten
    at(c, 256, 100, 0, 1, () => { disc(c, 0, 0, 44, '#fff3cf'); disc(c, 18, -8, 40, '#101b45'); }); text(c, 'WINTER SKY', 256, 1880, 42, 7, gold, true); text(c, '42 N', 256, 1944, 30, 5.5, gold, true);
  },
  // Broken picture on the arrivals board.
  glitch(c) {
    rect(c, 0, 0, W, H, '#0d0f18'); const r = rng(6), CY = '#15e6f0', MG = '#ff2a7a', YE = '#ffd02e';
    for (let i = 0; i < 30; i++) rect(c, 0, r() * H, W, 2 + r() * 20, alpha(['#1c2140', '#251a3c', '#132a38'][i % 3], .8));
    const art = (col: string) => { const l = layer(W / 2, H / 2), k = l.c; k.scale(.5, .5); disc(k, 256, 330, 190, null, col, 62); ink(k, 'M256 196L352 330H292V460H220V330H160Z', col); at(k, 392, 1580, -Math.PI / 2, 1, () => text(k, 'DELAYS', 0, -250, 228, 50, col)); at(k, 256, 1800, 0, 1, () => { ink(k, 'M0 -160L180 140H-180Z', null, col, 44); line(k, 'M0 -50V46M0 92V94', col, 44); }); return l.cv; };
    const A = [art(CY), art(MG), art('#f6f7ff')], off = [[-20, 5], [20, -5], [0, 0]];
    let y = 0; while (y < H) { const h = 10 + r() * 90, wild = r() < .36, dx = wild ? (r() - .5) * 180 : 0; A.forEach((cv, i) => { c.save(); c.globalCompositeOperation = i < 2 ? 'lighter' : 'source-over'; const s = wild ? 2.1 : 1; c.drawImage(cv, 0, y / 2, W / 2, h / 2, dx + off[i][0] * s, y + off[i][1], W, h + 1); c.restore(); }); if (wild && r() < .5) rect(c, r() * 300, y, 80 + r() * 260, 5 + r() * 18, [CY, MG, YE][Math.floor(r() * 3)]); y += h; }
    for (let i = 0; i < 26; i++) { const x = Math.floor(r() * 16) * 32, q = Math.floor(r() * 64) * 32; rect(c, x, q, 32 * (1 + Math.floor(r() * 3)), 14, [CY, MG, YE, '#f6f7ff'][i % 4]); }
    c.fillStyle = alpha('#000000', .3); for (let i = 0; i < H; i += 8) c.fillRect(0, i, W, 3);
  },
  // Leaded glass: a rose window, lancets above and below.
  glass(c) {
    const lead = '#14151f', J = ['#c81e3a', '#1f4fd0', '#f0a01c', '#0f8f7a', '#7a2ac0', '#e8562a', '#1aa0d8'], r = rng(14); rect(c, 0, 0, W, H, lead);
    const pane = (p: Path2D, col: string, lw = 11) => { const cx = 256 + (r() - .5) * 300, k = .15 + r() * .4; ink(c, p, col); c.save(); c.clip(p); c.globalCompositeOperation = 'soft-light'; c.fillStyle = grad(c, 0, 0, W, 160 + cx * .2, '#ffffff', '#606060', '#ffffff', '#303030'); c.fillRect(0, 0, W, H); c.restore(); c.save(); c.clip(p); c.fillStyle = alpha('#ffffff', k * .22); c.fillRect(cx - 40, 0, 46, H); c.restore(); ink(c, p, null, lead, lw); };
    const lit = (col: string) => mix(col, r() < .5 ? '#ffffff' : '#0a0c28', r() * .28);
    // lancets
    const band = (y0: number, y1: number, up: boolean) => { const N = 4, w = W / N, rows = 8; for (let i = 0; i < N; i++) for (let j = 0; j < rows; j++) { const a = y0 + (y1 - y0) * j / rows, b = y0 + (y1 - y0) * (j + 1) / rows, x = i * w, d = (j % 2 ? 1 : -1) * (up ? 1 : -1) * 38; pane(polygon([[x, a + (i % 2 ? d : -d) * .5], [x + w / 2, a - Math.abs(d)], [x + w, a + (i % 2 ? d : -d) * .5], [x + w, b + (i % 2 ? d : -d) * .5], [x + w / 2, b - Math.abs(d)], [x, b + (i % 2 ? d : -d) * .5]]), lit(J[(i * 3 + j * 2 + (up ? 0 : 3)) % 7])); } };
    band(-60, 740, true); band(1300, 2110, false);
    rect(c, 0, 716, W, 616, lead); const cx = 256, cy = 1024, ring = (n: number, r0: number, r1: number, cols: string[], ph: number, petal = 0) => { for (let i = 0; i < n; i++) { const a = (i + ph) / n * TAU, b = (i + 1 + ph) / n * TAU, m = (a + b) / 2, p = new Path2D(), q = (R: number, t: number): [number, number] => [cx + Math.cos(t) * R, cy + Math.sin(t) * R]; p.moveTo(...q(r0, a)); p.lineTo(...q(r1, a)); if (petal) p.quadraticCurveTo(...q(r1 + petal, m), ...q(r1, b)); else p.arc(cx, cy, r1, a, b); p.lineTo(...q(r0, b)); p.arc(cx, cy, r0, b, a, true); pane(p, lit(cols[i % cols.length]), 10); } };
    ring(24, 262, 330, ['#1f4fd0', '#7a2ac0'], 0); ring(12, 176, 226, ['#f0a01c', '#c81e3a'], 0, 62); ring(12, 104, 176, ['#1aa0d8', '#0f8f7a'], .5); ring(6, 40, 104, ['#c81e3a', '#e8562a'], 0, 22); disc(c, cx, cy, 44, radial(c, cx, cy, 4, 44, '#fff6c8', '#f0a01c'), lead, 11);
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; disc(c, cx + Math.cos(a) * 246, cy + Math.sin(a) * 246, 19, radial(c, cx + Math.cos(a) * 246, cy + Math.sin(a) * 246, 2, 19, '#fff2b8', '#f0a01c'), lead, 8); }
    for (const [x, y] of [[256, 330], [256, 1716]]) { const p = new Path2D(); for (let i = 0; i < 4; i++) { const a = i * TAU / 4; p.moveTo(x + Math.cos(a) * 62 + 62, y + Math.sin(a) * 62); p.arc(x + Math.cos(a) * 62, y + Math.sin(a) * 62, 62, 0, TAU); } ink(c, p, '#1b2a7a', lead, 24); ink(c, p, '#1b3aa0'); disc(c, x, y, 58, '#fff0c0', lead, 10); flake(c, x, y, 48, '#1f4fd0', 14, 0); }
    c.save(); c.globalCompositeOperation = 'screen'; c.fillStyle = grad(c, 0, 0, W, H, alpha('#ffe9b0', .22), alpha('#ffe9b0', 0), alpha('#8fc0ff', .16)); c.fillRect(0, 0, W, H); c.restore();
  },
  // Foil over black: one huge crystal, every facet catching a different color.
  holo(c) {
    const r = rng(90), hue = (t: number, l = 68) => { const p = ['#ff8ad0', '#c79bff', '#7fb4ff', '#6ff0ea', '#a6ffb4', '#fff09a', '#ffb07a']; const u = ((t % 1) + 1) % 1 * 7, i = Math.floor(u); return mix(mix(p[i], p[(i + 1) % 7], u - i), l < 50 ? '#0a0c18' : '#ffffff', Math.abs(l - 60) / 60); };
    rect(c, 0, 0, W, H, '#0c0e16');
    // low facets of the black ice
    const nx = 5, ny = 18, pt: number[][] = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) pt.push([(i + (i > 0 && i < nx ? (r() - .5) * .8 : 0)) * W / nx, (j + (j > 0 && j < ny ? (r() - .5) * .8 : 0)) * H / ny]);
    const tri = (a: number[], b: number[], d: number[], lift: number) => { const t = (a[0] + b[0] + d[0]) / 1500 + (a[1] + b[1] + d[1]) / 5200 + r() * .22, g = c.createLinearGradient(a[0], a[1], d[0], d[1]); g.addColorStop(0, mix('#0c0e16', hue(t), lift)); g.addColorStop(1, mix('#0c0e16', hue(t + .22), lift * .25)); ink(c, polygon([a, b, d]), g, alpha(hue(t + .1), .35), 1.5); };
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = pt[j * (nx + 1) + i], b = pt[j * (nx + 1) + i + 1], d = pt[(j + 1) * (nx + 1) + i], e = pt[(j + 1) * (nx + 1) + i + 1]; tri(a, b, d, .1 + r() * .34); tri(b, e, d, .1 + r() * .34); }
    // the crystal
    const gem = (cx: number, cy: number, rx: number, ry: number, n: number, seed: number) => { const q = rng(seed), rim: number[][] = [], tab: number[][] = []; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + i / n * TAU, k = i % 2 ? .82 : 1; rim.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * (i === 0 || i === n / 2 ? 1 : k * .86)]); tab.push([cx + Math.cos(a + .2) * rx * .46 - 14, cy + Math.sin(a + .2) * ry * .44 - 26]); }
      ink(c, polygon(rim), '#000', '#000', 34); const face = (p: number[][], t: number, l: number) => { const g = c.createLinearGradient(p[0][0], p[0][1], p[p.length - 1][0], p[p.length - 1][1]); g.addColorStop(0, hue(t, l)); g.addColorStop(.5, hue(t + .12, l + 14)); g.addColorStop(1, hue(t + .3, l)); ink(c, polygon(p), g, '#ffffff', 3); };
      for (let i = 0; i < n; i++) { const j = (i + 1) % n; face([rim[i], rim[j], tab[i]], i / n + q() * .15, 52 + q() * 26); face([rim[j], tab[j], tab[i]], i / n + .3 + q() * .15, 58 + q() * 30); } face(tab, .55, 84); for (let i = 0; i < n; i++) { const a = tab[i], b = tab[(i + 1) % n], m = [cx - 14, cy - 26 + (i % 2 ? -1 : 1) * ry * .12]; c.globalAlpha = .55; face([a, b, m], .1 + q() * .9, 62 + q() * 30); c.globalAlpha = 1; } for (let i = 0; i < n; i += 2) line(c, `M${tab[i][0]} ${tab[i][1]}L${tab[(i + 3) % n][0]} ${tab[(i + 3) % n][1]}`, alpha('#ffffff', .6), 2.5); };
    gem(256, 1024, 216, 560, 12, 4); gem(256, 226, 120, 170, 8, 7); gem(256, 1822, 120, 170, 8, 9);
    for (const [x, y, s] of [[120, 640, 60], [408, 1330, 74], [330, 150, 48], [170, 1890, 44], [410, 760, 30], [96, 1420, 34]]) sparkle(c, x, y, s, '#ffffff');
  },
};
