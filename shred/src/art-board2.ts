// Topsheets, part two: the illustrated decks. Same 512 x 2048 space as art-board.ts.
import { type C, P, TAU, alpha, at, clip, curve, dark, disc, flake, grad, halftone, ink, light, line, mix, polygon, radial, rect, rng, specks, star, text, walk } from './art-kit';
import { INK, lawnChair, lobster, plow, sparkle, turkey } from './art-fig';
import { H, W, type Painter } from './art-board';

type Rib = { path: Path2D; l: number[][]; r: number[][]; s: [number, number, number, number][] };
/** A tapered ribbon along a curve: fish, dragons. */
function ribbon(pts: number[][], n: number, width: (t: number) => number): Rib {
  const s = walk(pts, n), l: number[][] = [], r: number[][] = []; for (const [x, y, a, t] of s) { const w = width(t); l.push([x + Math.sin(a) * w, y - Math.cos(a) * w]); r.push([x - Math.sin(a) * w, y + Math.cos(a) * w]); }
  return { path: polygon([...l, ...r.slice().reverse()]), l, r, s };
}
const dune = (c: C, y: number, pts: number[], f: string, o: string | null, lw = 9) => ink(c, polygon([[-30, H + 40], [-30, y + pts[0]], ...curvePts(pts, y), [W + 30, H + 40]]), f, o, lw);
const curvePts = (pts: number[], y: number) => walk(pts.map((p, i) => [-30 + i * (W + 60) / (pts.length - 1), y + p]), 40).map(q => [q[0], q[1]]);
/** Cloud of nested rings. */
function ringCloud(c: C, x: number, y: number, s: number, cols: string[], o: string) {
  const puffs = [[0, 0, 60], [-70, 22, 44], [72, 20, 48], [-122, 44, 30], [128, 42, 32], [-34, -34, 40], [40, -40, 44]];
  at(c, x, y, 0, s, () => { ink(c, 'M-150 74Q-170 50 -140 40H140Q176 50 150 74Z', cols[0], o, 9); for (const [a, b, r] of puffs) disc(c, a, b, r, cols[0], o, 9); rect(c, -140, 44, 280, 27, cols[0]); for (const [a, b, r] of puffs.slice(1).concat([puffs[0]])) { disc(c, a, b, r, cols[0], o, 6); disc(c, a, b, r * .72, cols[1]); disc(c, a, b, r * .47, cols[0]); disc(c, a, b, r * .24, cols[2]); } });
}

export const PICTURE: Record<string, Painter> = {
  // Woven webbing at both ends; the throne itself in the middle.
  chair(c) {
    const teal = '#14717a', cream = '#fbf0d9', or = '#f2641e', r = rng(2); rect(c, 0, 0, W, H, teal);
    const weave = (y0: number, rows: number) => { const q = 85.4; for (let j = 0; j < rows; j++) for (let i = -1; i < 7; i++) { const x = i * q, y = y0 + j * q, over = (i + j) % 2 === 0, f = over ? [cream, or, cream, teal][((j % 4) + 4) % 4] : [or, cream, '#0f5660', cream][((i % 4) + 4) % 4]; rect(c, x, y, q, q, '#0a3d45'); over ? rect(c, x - 4, y + 5, q + 8, q - 10, f) : rect(c, x + 5, y - 4, q - 10, q + 8, f); c.fillStyle = alpha('#000000', .13); for (let k = 0; k < 3; k++) over ? c.fillRect(x - 4, y + 19 + k * 21, q + 8, 4) : c.fillRect(x + 19 + k * 21, y - 4, 4, q + 8); c.fillStyle = alpha('#000000', .22); over ? (c.fillRect(x - 4, y + 5, 7, q - 10), c.fillRect(x + q - 3, y + 5, 7, q - 10)) : (c.fillRect(x + 5, y - 4, q - 10, 7), c.fillRect(x + 5, y + q - 3, q - 10, 7)); } };
    weave(-10, 7); weave(1530, 7);
    const tubeY = (y: number) => { rect(c, 0, y - 24, W, 48, INK); rect(c, 0, y - 16, W, 32, '#cfd8de'); rect(c, 0, y - 11, W, 9, '#ffffff'); }; 
    rect(c, 0, 600, W, 920, teal); c.save(); c.beginPath(); c.rect(0, 600, W, 920); c.clip(); for (let i = 1; i < 28; i += 2) at(c, 256, 1010, i * TAU / 28, 1, () => ink(c, 'M0 0L-70 -640H70Z', '#1d8f97')); c.restore();
    disc(c, 256, 1000, 232, or); disc(c, 256, 1000, 232, null, cream, 14); disc(c, 256, 1000, 206, null, '#ff9a4a', 7);
    c.save(); c.beginPath(); c.rect(0, 600, W, 906); c.clip(); dune(c, 1230, [30, -30, 14, -6, 12, -26, 24], '#dff0f8', INK, 10); for (let i = 0; i < 9; i++) line(c, `M${20 + r() * 380} ${1300 + r() * 190}h${40 + r() * 80}`, '#a9cde0', 8); c.restore();
    at(c, 256, 1012, 0, 1.06, () => { c.translate(-256, -262); lawnChair(c, INK, 9, [teal, cream]); });
    for (let i = 0; i < 16; i++) flake(c, 26 + (i % 2) * 400 + r() * 60, 640 + i * 20 + r() * 20, 12 + r() * 10, cream, 18, i % 4); tubeY(596); tubeY(1522);
    text(c, 'I DUG IT', 256, 1400, 74, 17, INK, true);
  },
  // Head-on at 4 a.m.
  plow(c) {
    const am = '#ffb02e'; rect(c, 0, 0, W, H, grad(c, 0, 0, 0, 1500, '#0c1128', '#1c2b5a', '#3a4a86')); const r = rng(17);
    for (let i = 0; i < 9; i++) at(c, 256, 960, -1.0 + i * .25, 1, () => ink(c, 'M0 0L-66 -1300H66Z', i % 2 ? alpha(am, .3) : alpha('#ff7a1c', .16)));
    for (const s of [-1, 1]) at(c, 256 + s * 160, 1100, s * .16, 1, () => ink(c, 'M-20 0L-120 -900H120L20 0Z', grad(c, 0, 0, 0, -900, alpha('#fff3c0', .8), alpha('#fff3c0', 0))));
    halftone(c, 0, 0, W, 780, 20, alpha('#0c1128', .75), (_u, v) => 1 - v * 1.25);
    for (let i = 0; i < 110; i++) { const x = r() * W, y = r() * 1300, q = 3 + r() * r() * 13; disc(c, x, y, q, '#ffffff'); } for (const [x, y, q, k] of [[110, 250, 62, 0], [330, 150, 84, 2], [430, 400, 58, 1], [200, 470, 70, 3], [60, 600, 44, 1], [370, 640, 50, 0]]) flake(c, x, y, q, '#fff', 11, k, k * .2);
    ink(c, 'M-10 1420L150 1130H362L522 1420V1500H-10Z', '#26304f'); 
    at(c, 256, 1080, 0, 1.13, () => { c.translate(-256, -262); plow(c, INK, 10, '#f5b01f', '#ffd23a'); });
    dune(c, 1396, [-60, 10, -26, 24, -20, 14, -56], '#ffffff', INK, 11); for (let i = 0; i < 14; i++) line(c, `M${r() * 430} ${1420 + r() * 90}h${30 + r() * 70}`, '#b7cde6', 9);
    const y0 = 1560; rect(c, 0, y0, W, H - y0, '#ffd23a'); for (let i = -4; i < 6; i++) ink(c, `M${i * 170} ${H + 20}L${i * 170 + 508} ${y0}H${i * 170 + 593}L${i * 170 + 85} ${H + 20}Z`, INK); rect(c, 0, y0 - 14, W, 22, INK); rect(c, 0, y0 + 210, W, 118, INK); rect(c, 0, y0 + 222, W, 94, '#ffd23a'); text(c, 'KEEP BACK', 256, y0 + 238, 62, 14, INK, true); specks(c, 0, y0, W, 500, 420, alpha('#8a5a0a', .5), 4, 8);
  },
  // Two-ink print. The overlaps do the shading.
  geese(c) {
    const red = '#ff5442', blue = '#0b6f86'; rect(c, 0, 0, W, H, '#f8f0de'); c.globalCompositeOperation = 'multiply';
    disc(c, 262, 300, 236, red); halftone(c, 0, 300, W, 260, 20, '#f8f0de', (_u, v) => v * .8);
    const body = P('M172 300C190 240 262 224 330 238C392 250 442 268 486 268C476 312 446 330 430 344C410 396 346 424 276 418C208 412 152 372 172 300Z'), wing = P('M250 270C320 246 400 262 482 268C452 318 390 352 330 356C276 358 232 320 250 270Z');
    const neck = 'M172 330C156 280 196 236 190 190C184 160 160 156 140 150L64 176C60 160 74 148 92 138L60 118C72 104 104 100 126 88C160 66 214 78 230 122C250 180 232 216 240 262C246 300 214 356 172 330Z', cheek = 'M150 156C158 136 172 122 196 116C206 134 204 158 186 172C172 170 166 158 150 156Z', eye = 'M150 111a9 9 0 1 0 18 0a9 9 0 1 0 -18 0Z';
    const bird = (x: number, y: number, s: number, flip: number, rot: number) => at(c, x, y, rot, [s * flip, s], () => { c.translate(-280, -260); ink(c, body, red); clip(c, body, () => halftone(c, 160, 220, 340, 220, 19, blue, (u, v) => v * .95 - .28 + u * .1, .3)); at(c, 7, -5, 0, 1, () => { clip(c, wing, () => { rect(c, 230, 240, 270, 130, alpha(blue, .82)); }); c.globalCompositeOperation = 'source-over'; line(c, 'M284 292C330 280 380 290 440 296M280 316C322 306 366 314 410 320M296 338C326 332 350 338 380 340', '#f8f0de', 7); c.globalCompositeOperation = 'multiply'; c.fillStyle = blue; c.fill(P(neck + cheek + eye), 'evenodd'); line(c, 'M252 416V470H214M306 412V466H268', blue, 13); }); });
    bird(250, 330, 1.16, 1, -.05); bird(262, 700, 1.2, -1, .06); bird(250, 1080, 1.22, 1, -.1); bird(268, 1460, 1.2, -1, .02);
    halftone(c, 0, 1640, W, 420, 22, red, (_u, v) => .25 + v * .9); text(c, 'HONK', 260, 1776, 132, 33, blue, true, 1.4); text(c, 'HONK', 250, 1784, 132, 33, red, true, 1.4); c.globalCompositeOperation = 'source-over'; specks(c, 0, 0, W, H, 600, alpha('#f8f0de', .8), 2.8, 12);
  },
  // All eyes.
  owl(c) {
    const cr = '#f6e7c4', mint = '#5fd3b8', pl = '#2a1f55', co = '#ff7a4a', r = rng(5); rect(c, 0, 0, W, H, pl);
    disc(c, 256, 150, 210, '#ffd27a'); disc(c, 256, 150, 210, null, co, 12); for (const [x, y, q] of [[150, 90, 30], [340, 60, 20], [390, 160, 28]]) disc(c, x, y, q, '#f0b75a');
    // body feathers: overlapping scallops, tail up
    const cols = ['#4a3591', '#36276d', mint, '#4a3591', co, '#36276d', cr, '#4a3591']; for (let j = 21; j >= 0; j--) for (let i = -1; i <= 5; i++) { const x = i * 102 + (j % 2) * 51, y = 700 + j * 56, f = cols[j % 8]; ink(c, `M${x - 53} ${y}V${y + 30}C${x - 53} ${y + 80} ${x - 18} ${y + 108} ${x} ${y + 118}C${x + 18} ${y + 108} ${x + 53} ${y + 80} ${x + 53} ${y + 30}V${y}Z`, f, pl, 8); ink(c, `M${x - 26} ${y + 34}C${x - 24} ${y + 64} ${x - 10} ${y + 80} ${x} ${y + 88}C${x + 10} ${y + 80} ${x + 24} ${y + 64} ${x + 26} ${y + 34}Z`, luminous(f) ? pl : mix(f, cr, .34)); }
    // head
    ink(c, 'M256 330C330 330 400 300 470 190C500 300 520 480 500 640C480 760 380 850 256 860C132 850 32 760 12 640C-8 480 12 300 42 190C112 300 182 330 256 330Z', '#4a3591', pl, 14);
    for (let k = 0; k < 4; k++) line(c, `M${70 + k * 8} ${262 + k * 34}Q${150 + k * 14} ${372 + k * 20} 256 ${392 + k * 26}Q${362 - k * 14} ${372 + k * 20} ${442 - k * 8} ${262 + k * 34}`, k % 2 ? mint : co, 13);
    for (const x of [140, 372]) { const L: [number, string][] = [[132, pl], [120, cr], [98, co], [80, pl], [68, '#ffd02e']]; for (const [q, f] of L) disc(c, x, 590, q, f); for (let i = 0; i < 24; i++) at(c, x, 590, i * TAU / 24, 1, () => line(c, 'M0 -104V-116', pl, 6)); disc(c, x + (x < 256 ? 8 : -8), 594, 41, '#14102a'); disc(c, x - 12, 574, 14, '#fff'); disc(c, x + 16, 610, 6, '#fff'); }
    ink(c, 'M256 596L300 668Q256 780 256 780Q256 780 212 668Z', '#ffb02e', pl, 12); line(c, 'M256 640V730', '#fff0b8', 9);
    // branch and claws
    ink(c, 'M-20 1826C120 1790 330 1846 540 1786V1880C330 1930 130 1866 -20 1904Z', '#8a4a34', pl, 13); line(c, 'M10 1862C140 1836 320 1884 500 1836', '#c07a52', 9);
    for (const x of [170, 342]) for (const d of [-40, 0, 40]) ink(c, `M${x + d - 19} 1790Q${x + d} 1762 ${x + d + 19} 1790V1850Q${x + d} 1902 ${x + d - 19} 1850Z`, '#ffb02e', pl, 10);
    ink(c, curve([[-20, 1826], [60, 1786], [150, 1800], [256, 1790], [340, 1806], [440, 1772], [540, 1786], [540, 1802], [400, 1820], [256, 1826], [120, 1816]], true), '#ffffff', pl, 8); for (let i = 0; i < 16; i++) flake(c, r() * W, 1920 + r() * 130, 12 + r() * 14, cr, 14, i % 4);
  },
  // The whole house, sills to sky.
  decker(c) {
    const o = '#22182a', r = rng(9); rect(c, 0, 0, W, H, grad(c, 0, 0, 0, 700, '#22306b', '#c0587a', '#ffb06a')); disc(c, 388, 120, 58, '#fff0c4'); for (let i = 0; i < 40; i++) disc(c, r() * W, r() * 300, 2 + r() * 4, '#fff');
    line(c, 'M-20 210Q250 330 540 190M-20 250Q250 370 540 226', o, 6);
    const cols = ['#e0a83c', '#2a8f8a', '#cf4f38'], T = 440, FH = 440;
    cols.forEach((f, k) => {
      const y = T + k * FH; rect(c, 30, y, 452, FH, f); c.fillStyle = dark(f, .22); for (let i = 26; i < FH; i += 26) c.fillRect(30, y + i, 452, 5);
      // bay window, left
      ink(c, `M50 ${y + 60}L84 ${y + 36}H214L248 ${y + 60}V${y + 372}H50Z`, light(f, .2), o, 10); const lit = k !== 1; const wnd = (d: string) => { ink(c, d, lit ? '#ffe08a' : '#2c3b66', o, 9); };
      wnd(`M92 ${y + 84}H206V${y + 300}H92Z`); wnd(`M58 ${y + 92}L80 ${y + 84}V${y + 300}H58Z`); wnd(`M218 ${y + 84}L240 ${y + 92}V${y + 300}H218Z`); line(c, `M92 ${y + 190}H206M149 ${y + 84}V${y + 190}M58 ${y + 190}H80M218 ${y + 190}H240`, o, 7); rect(c, 48, y + 330, 202, 12, dark(f, .3));
      if (k === 0) { ink(c, `M116 ${y + 296}C112 ${y + 236} 140 ${y + 232} 144 ${y + 252}C170 ${y + 236} 184 ${y + 262} 178 ${y + 296}Z`, o); line(c, `M178 ${y + 288}C198 ${y + 270} 190 ${y + 240} 180 ${y + 238}`, o, 8); disc(c, 126, y + 256, 3.5, '#ffe08a'); } if (k === 2) { ink(c, `M149 ${y + 204}L190 ${y + 298}H108Z`, '#1f7a50', o, 6); for (const [a, b] of [[140, 250], [160, 270], [130, 282], [172, 290]]) disc(c, a, y + b, 7, '#ff5a4a'); } if (k === 1) { line(c, `M100 ${y + 280}H198`, '#8fa3e0', 5); }
      // porch, right
      ink(c, `M268 ${y + 14}H482V${y + 388}H268Z`, '#33243c', o, 9); ink(c, `M330 ${y + 90}H424V${y + 388}H330Z`, ['#cf4f38', '#e0a83c', '#1f3f6b'][k], o, 9); ink(c, `M350 ${y + 116}H404V${y + 216}H350Z`, '#ffe9b0', o, 7); disc(c, 408, y + 262, 6, '#ffd45a'); const cc = [377, y + 168]; if (k) { disc(c, cc[0], cc[1], 26, null, '#1f7a50', 12); disc(c, cc[0], cc[1] + 26, 8, '#ff5a4a'); }
      for (let i = 0; i < 8; i++) { const lx = 280 + i * 27, ly = y + 34 + Math.sin(i / 7 * Math.PI) * 18; disc(c, lx, ly, 17, alpha(['#ffd45a', '#ff7a4a', '#7fe0d8'][i % 3], .28)); disc(c, lx, ly, 7, ['#ffd45a', '#ff7a4a', '#7fe0d8'][i % 3]); }
      for (let x = 288; x < 480; x += 22) line(c, `M${x} ${y + 292}V${y + 384}`, '#fbf3e2', 8, 'butt'); line(c, `M268 ${y + 288}H482`, '#fbf3e2', 15, 'butt'); for (const x of [276, 474]) { rect(c, x - 13, y + 14, 26, 374, o); rect(c, x - 8, y + 14, 16, 374, '#fbf3e2'); }
      ink(c, `M14 ${y + 388}H498V${y + 424}H14Z`, '#fbf3e2', o, 9); ink(c, curve([[262, y + 390], [300, y + 372], [350, y + 380], [410, y + 368], [470, y + 378], [496, y + 390]]), '#ffffff', o, 6);
    });
    ink(c, 'M-10 404H522L490 456H22Z', '#5a3a44', o, 11); for (let i = 0; i < 10; i++) rect(c, 38 + i * 46, 420, 18, 26, '#fbf3e2'); ink(c, 'M376 330V262H450V350Z', '#a4452f', o, 10); ink(c, 'M368 244H458V268H368Z', '#fff', o, 8);
    ink(c, curve([[-20, 412], [10, 340], [90, 356], [170, 318], [250, 344], [330, 316], [420, 344], [500, 326], [532, 412], [430, 400], [380, 440], [320, 402], [220, 410], [150, 456], [100, 406]], true), '#ffffff', o, 11); line(c, 'M50 376H150M230 370H300M380 372H450', '#bcd2ee', 9);
    dune(c, 1790, [0, -34, -10, -30, 10, -20, 0], '#ffffff', o, 11); for (let i = 0; i < 16; i++) line(c, `M${r() * 420} ${1830 + r() * 190}h${30 + r() * 80}`, '#bcd2ee', 10);
    ink(c, 'M330 1950L366 1880M430 1950L394 1880', null, o, 15); ink(c, 'M318 1886Q318 1870 334 1870H426Q442 1870 442 1886V1900H318Z', '#f2641e', o, 9); ink(c, 'M330 1872V1800Q330 1786 344 1786H416Q430 1786 430 1800V1872Z', '#14717a', o, 9); line(c, 'M350 1800V1862M380 1800V1862M410 1800V1862', '#fbf0d9', 9);
  },
  // Four flat inks: navy, plum, coral, cream.
  skyline(c) {
    const nv = '#14204a', pm = '#6a2f6b', co = '#f4694c', cr = '#fbe9c6', r = rng(40); rect(c, 0, 0, W, H, nv); rect(c, 0, 520, W, 820, pm); halftone(c, 0, 330, W, 420, 21, pm, (_u, v) => v * 1.25); rect(c, 0, 1010, W, 330, co); halftone(c, 0, 740, W, 320, 21, co, (_u, v) => v * 1.25);
    disc(c, 372, 250, 88, cr); disc(c, 404, 232, 78, nv); for (let i = 0; i < 46; i++) { const x = r() * W, y = r() * 560; i % 9 ? disc(c, x, y, 2 + r() * 3.4, cr) : sparkle(c, x, y, 20, cr); }
    // far towers in plum, near in navy
    const tower = (x: number, w: number, y: number, f: string, lit: string, top: number) => { rect(c, x, y, w, 1340 - y, f); if (top === 1) ink(c, `M${x} ${y}L${x + w / 2} ${y - 60}L${x + w} ${y}Z`, f); if (top === 2) { rect(c, x + w * .3, y - 34, w * .4, 40, f); line(c, `M${x + w / 2} ${y - 100}V${y}`, f, 7); } if (top === 3) ink(c, `M${x} ${y}L${x + w} ${y - 46}V${y + 4}H${x}Z`, f); for (let j = y + 18; j < 1310; j += 28) for (let i = x + 11; i < x + w - 14; i += 22) if (r() < .46) rect(c, i, j, 11, 15, lit); };
    tower(-10, 90, 980, pm, co, 0); tower(400, 72, 930, pm, co, 2); tower(120, 64, 1000, pm, co, 1); tower(330, 60, 1010, pm, co, 3);
    tower(20, 78, 1096, nv, cr, 3); tower(96, 92, 1150, nv, cr, 0); tower(440, 90, 1060, nv, cr, 1); tower(350, 88, 1130, nv, cr, 2); tower(-30, 60, 1180, nv, cr, 0);
    // the bridge
    for (let i = 0; i < 15; i++) { const y = 640 + i * 26; line(c, `M256 ${y}L${256 - (330 - i * 16)} 1340M256 ${y}L${256 + (330 - i * 16)} 1340`, cr, 4.5); }
    ink(c, 'M232 610L250 500H262L280 610V880L402 1420H336L256 1050L176 1420H110L232 880Z', cr, nv, 9); ink(c, 'M256 610L262 500H262L280 610V880L402 1420H368L256 940Z', '#e0b98e'); line(c, 'M162 1290H350', nv, 38, 'butt'); line(c, 'M152 1290H360', cr, 22, 'butt');
    rect(c, 0, 1330, W, 26, cr); rect(c, 0, 1356, W, 12, nv);
    // river carrying it all upside down
    rect(c, 0, 1368, W, H, nv); for (let i = 0; i < 64; i++) { const y = 1384 + i * 10.4, k = i / 64, w = (90 + 160 * Math.abs(Math.sin(i * 1.7))) * (1 - k * .5), x = 256 + Math.sin(i * 2.3) * 60; rect(c, x - w / 2, y, w, 6, i % 3 ? cr : co); if (i % 2) { const q = r() * W; rect(c, q - 40, y + 3, 50 + r() * 90, 6, i % 4 === 1 ? pm : co); } }
    halftone(c, 0, 1720, W, 340, 21, pm, (_u, v) => v * 1.2); text(c, 'NO SLEEP', 256, 1826, 62, 14, cr, true); text(c, 'NO SALT', 256, 1912, 62, 14, co, true);
    specks(c, 0, 0, W, H, 1300, alpha(cr, .35), 1.8, 4); specks(c, 0, 0, W, H, 700, alpha(nv, .55), 2.4, 5);
  },
  // Carved in cherry, printed in indigo.
  wave(c) {
    const ind = '#17325e', deep = '#24508a', mid = '#5f97bd', pale = '#bcd9dc', paper = '#f3e6c8', foam = '#fffaf0'; rect(c, 0, 0, W, H, grad(c, 0, 0, 0, 1000, '#d9a47a', '#eccfa0', paper)); c.fillStyle = alpha('#a06a3a', .1); for (let y = 0; y < 1500; y += 13) c.fillRect(0, y + Math.sin(y) * 3, W, 3);
    disc(c, 330, 238, 128, '#c8402a'); for (const [x, y, w] of [[60, 330, 260], [230, 276, 320], [-30, 180, 200]]) { ink(c, `M${x} ${y}q${w / 2} -26 ${w} 0q-20 20 ${-w / 3} 14q-40 18 ${-w * .66} -14Z`, paper); }
    const big = (seed: number) => {
      const O = walk([[-90, 1900], [-90, 1300], [-40, 930], [60, 690], [190, 520], [320, 480], [430, 550], [478, 680]], 46), I = walk([[640, 1500], [450, 1300], [300, 1170], [214, 990], [206, 830], [270, 710], [366, 672], [446, 712]], 46), at2 = (k: number) => O.map((p, i) => [p[0] + (I[i][0] - p[0]) * k, p[1] + (I[i][1] - p[1]) * k]);
      const sect = [0, .16, .24, .36, .42, .56, .64, .76, .82, .92, 1], fill = [ind, mid, deep, pale, ind, mid, deep, foam, deep, pale]; for (let i = 0; i < fill.length; i++) ink(c, polygon([...at2(sect[i]), ...at2(sect[i + 1]).reverse()]), fill[i], ind, 4); ink(c, polygon([...at2(0), ...at2(1).reverse()]), null, ind, 9);
      // foam with fingers
      const r = rng(seed), lip = walk([[20, 760], [120, 590], [220, 500], [330, 462], [440, 536], [492, 690], [452, 772], [400, 716], [330, 706], [262, 752], [222, 850]], 30), hook = P('M-20 6C-18 -34 24 -62 62 -34C80 -20 78 6 64 20C62 2 48 -8 34 0C36 10 30 20 22 24C18 12 8 8 -4 14Z');
      const parts = lip.map(([x, y, a], i) => ({ x, y, a, q: 17 + r() * 22, s: .7 + r() * .75, j: (r() - .5) * .8, i }));
      for (const pass of [0, 1, 2]) for (const p of parts) { if (pass < 2) { disc(c, p.x, p.y, p.q + (pass ? 0 : 6), pass ? foam : ind); at(c, p.x, p.y, p.a - 1.15 + p.j, p.s, () => { if (pass) ink(c, hook, foam); else ink(c, hook, ind, ind, 13); }); } else if (p.i % 2) { disc(c, p.x + 5, p.y + 7, p.q * .42, pale); at(c, p.x, p.y, p.a - 1.15 + p.j, p.s, () => line(c, 'M4 -8C16 -30 40 -34 54 -18', mid, 5)); } }
      for (let i = 0; i < 46; i++) { const p = parts[Math.floor(r() * 24)], d = 40 + r() * 90, a = p.a - 1.6 + r() * 1.2; disc(c, p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, 3 + r() * 6, foam, ind, 3.5); }
    };
    // far swell, hero wave, trough with floes, front wave
    ink(c, polygon([[-10, H], ...walk([[-10, 1040], [140, 1010], [260, 1070], [400, 960], [540, 1000]], 40).map(p => [p[0], p[1]]), [530, H]]), mid, ind, 8); big(3);
    ink(c, polygon([[-10, H], ...walk([[-10, 1560], [120, 1490], [260, 1500], [400, 1420], [540, 1440]], 40).map(p => [p[0], p[1]]), [530, H]]), deep, ind, 9); for (let i = 0; i < 7; i++) { const y = 1540 + i * 34; c.save(); c.translate(0, y); line(c, `M${-20 + i * 13} 20C120 -40 260 -20 380 -80S500 -70 540 -80`, i % 2 ? pale : mid, 8); c.restore(); }
    const floe = (x: number, y: number, s: number, k: number) => at(c, x, y, k * .05, s, () => { const top = [[-110, -8], [-70, -40], [-10, -34], [40, -52], [104, -22], [92, 14], [30, 26], [-50, 22]]; ink(c, polygon([[-110, -8], [104, -22], [98, 34], [34, 56], [-46, 54], [-104, 24]]), mid, ind, 8); ink(c, polygon(top), foam, ind, 8); line(c, 'M-52 -14L-14 -8L10 -26M34 -4L62 -14', pale, 7); });
    floe(150, 1560, .95, -1); floe(392, 1500, .7, 1); floe(330, 1650, 1.1, 1);
    c.save(); c.translate(512, 1100); c.scale(-1, .98); c.translate(0, 0); c.beginPath(); c.rect(0, 440, W, 700); c.clip(); at(c, 0, 0, 0, 1, () => { c.translate(30, 190); big(12); }); c.restore();
    ink(c, 'M40 72H98V214H40Z', '#c8402a', null); flake(c, 69, 112, 22, paper, 17, 0); line(c, 'M52 160q9 -10 17 0t17 0M52 182q9 -10 17 0t17 0', paper, 6); specks(c, 0, 0, W, H, 1200, alpha(paper, .5), 2.2, 7);
  },
  // Dinner, looking back at you.
  lobster(c) {
    const b = '#2f5f9a'; rect(c, 0, 0, W, H, '#fbf5e8'); c.fillStyle = alpha(b, .5); const q = 64; for (let x = 0; x < W; x += q * 2) c.fillRect(x + q / 2, 0, q, H); for (let y = 0; y < H; y += q * 2) c.fillRect(0, y + q / 2, W, q); c.fillStyle = alpha('#ffffff', .16); for (let y = 0; y < H; y += 6) c.fillRect(0, y, W, 2);
    c.save(); c.globalAlpha = .22; at(c, 270, 446, 0, 1.33, () => { c.translate(-256, 0); lobster(c, '#0f1c3a', 8, ['#0f1c3a', '#0f1c3a', '#0f1c3a', '#0f1c3a'], 244, 14); }); c.restore();
    at(c, 256, 424, 0, 1.33, () => { c.translate(-256, 0); lobster(c, '#2a0f14', 8, ['#d8341e', '#ff7f4c', '#971a18', '#ffd9a8'], 244, 14); });
    for (const [x, y, a] of [[66, 1290, .4], [446, 1200, -.5], [70, 1800, 1], [450, 1720, .1]]) at(c, x, y, a, 1, () => { disc(c, 0, 0, 52, '#ffe06a', '#2a0f14', 8); disc(c, 0, 0, 40, '#fff6c4'); for (let i = 0; i < 8; i++) { ink(c, 'M0 -6L10 -34H-10Z', '#ffd02e'); c.rotate(TAU / 8); } disc(c, 0, 0, 52, null, '#f0b41c', 3); });
  },
  // Shop wall, reproduced without permission from anybody.
  flash(c) {
    const o = '#1a1618', red = '#c92a2a', gr = '#2f7d4f', ye = '#f0b429', bl = '#2f6fa8', pa = '#f1e2c2'; rect(c, 0, 0, W, H, pa); for (const [x, y, q] of [[90, 500, 200], [440, 1200, 240], [120, 1820, 220]]) disc(c, x, y, q, radial(c, x, y, 0, q, alpha('#b98a4a', .3), alpha('#b98a4a', 0)));
    const shade = (d: Path2D | string, x: number, y: number, w: number, h: number, ang: number) => clip(c, d, () => { const g = rng(Math.round(x + y)); c.fillStyle = alpha(o, .75); c.beginPath(); for (let i = 0; i < 320; i++) { const u = g(), v = g() ** 2.2, px = x + (ang ? v : u) * w, py = y + h - (ang ? u : v) * h; c.moveTo(px + 2.4, py); c.arc(px, py, 2.4, 0, TAU); } c.fill(); });
    // rose at the nose
    at(c, 256, 230, 0, 1.12, () => { for (const [a, s] of [[-2.5, 1], [-.6, 1], [1.57, .95]]) at(c, 0, 0, a, s, () => { ink(c, 'M70 0C110 -52 170 -50 206 0C170 50 110 52 70 0Z', gr, o, 9); line(c, 'M90 0H190M120 0L140 -22M120 0L140 22M150 0L168 -16M150 0L168 16', o, 5); });
      const pet: [string, number][] = [['M-120 10C-130 -80 -40 -130 0 -116C60 -140 132 -70 118 14C120 90 50 130 0 118C-60 130 -124 80 -120 10Z', 0], ['M-90 -6C-80 -80 10 -104 56 -70C106 -40 96 50 40 78C-20 104 -96 66 -90 -6Z', 1], ['M-54 0C-50 -50 14 -66 42 -34C66 0 46 46 6 50C-34 52 -56 30 -54 0Z', 0], ['M-24 2C-22 -22 14 -28 22 -4C28 18 4 30 -10 22', 1]]; pet.forEach(([d, k], i) => { ink(c, d, i === 3 ? '#8f1a1f' : k ? '#e0483c' : red, o, 9); if (i < 3) shade(d, -130 + i * 34, -130 + i * 34, 260 - i * 68, 260 - i * 68, 0); }); line(c, 'M-104 -40C-70 -84 -30 -100 6 -96M-72 40C-40 74 20 78 58 50M-34 -26C-10 -46 22 -40 32 -18', '#ffb3a0', 7); });
    // swallow
    const swallow = (x: number, y: number, s: number, f: number) => at(c, x, y, .12 * f, [s * f, s], () => { const w = 'M-10 -20C-60 -90 -120 -140 -210 -150C-190 -120 -180 -110 -176 -96C-160 -96 -156 -90 -150 -74C-130 -76 -120 -66 -116 -50C-96 -50 -84 -34 -78 -14C-60 -10 -40 10 -10 24Z', w2 = 'M20 -20C40 -100 100 -170 200 -200C190 -164 180 -150 184 -130C168 -128 160 -116 160 -100C140 -98 132 -86 130 -68C110 -66 100 -50 96 -30C80 -26 60 0 40 20Z'; for (const d of [w, w2]) { ink(c, d, bl, o, 9); shade(d, -200, -190, 400, 220, 0); } line(c, 'M-160 -124C-110 -100 -70 -60 -40 -20M150 -160C100 -120 70 -70 50 -20', '#bfe0f4', 7); ink(c, 'M-26 60C-70 110 -90 160 -84 216C-60 180 -40 160 -20 150C-16 180 -20 200 -28 226C20 196 40 130 34 70Z', bl, o, 9); const b = 'M-40 60C-50 10 -30 -40 20 -58C60 -72 96 -50 90 -16C84 30 40 90 0 96C-24 98 -36 84 -40 60Z'; ink(c, b, '#fbf4e0', o, 9); ink(c, 'M-20 -20C0 -64 80 -84 92 -24C60 -30 30 -10 0 20Z', bl, o, 8); ink(c, 'M46 -10C70 -22 86 -14 86 4C70 24 44 20 46 -10Z', red); ink(c, 'M90 -36L124 -24L90 -14Z', ye, o, 7); disc(c, 66, -34, 7, '#fff', o, 5); });
    swallow(268, 600, .92, 1);
    // heart, dagger, banner
    at(c, 256, 1010, 0, 1, () => { ink(c, 'M-20 -250H20V-140H-20Z', '#7a4a2a', o, 9); line(c, 'M-20 -226H20M-20 -200H20M-20 -174H20', o, 6); ink(c, 'M-76 -148Q0 -176 76 -148V-124Q0 -148 -76 -124Z', ye, o, 9); disc(c, 0, -262, 22, ye, o, 9); const h = 'M0 130C-90 60 -150 10 -146 -56C-142 -112 -78 -132 -36 -108C-14 -96 -4 -80 0 -64C4 -80 14 -96 36 -108C78 -132 142 -112 146 -56C150 10 90 60 0 130Z'; ink(c, 'M-20 60H20V170L0 232L-20 170Z', '#d5dde3', o, 9); line(c, 'M0 80V210', o, 5); ink(c, h, red, o, 10); shade(h, -150, -130, 300, 270, 0); line(c, 'M-112 -52C-110 -80 -84 -94 -60 -86', '#ffb3a0', 12); ink(c, 'M-18 -126H18V-70L0 -52L-18 -70Z', '#d5dde3', o, 8);
      ink(c, 'M-222 -14L-170 -34V54L-222 66L-196 26Z', '#d9c08c', o, 9); ink(c, 'M222 -14L170 -34V54L222 66L196 26Z', '#d9c08c', o, 9); ink(c, 'M-186 -36Q0 14 186 -36V42Q0 92 -186 42Z', '#fffaf0', o, 10); const L = 'WICKED'; [...L].forEach((ch, i) => { const u = (i - 2.5) / 2.5; text(c, ch, u * 132, 6 - u * u * 26, 48, 11, o, true); }); disc(c, 0, 250, 8, red); disc(c, 0, 276, 5, red); });
    swallow(238, 1470, .74, -1);
    // tail pieces
    at(c, 150, 1730, -.12, 1, () => { disc(c, 0, 0, 96, '#201c22', o, 9); shade('M-96 0A96 96 0 1 0 96 0A96 96 0 1 0 -96 0', 0, 0, 1, 1, 0); disc(c, 8, -8, 48, '#fffaf0', o, 6); text(c, '8', 8, -42, 70, 15, o, true); ink(c, 'M-70 -30Q-56 -72 -14 -80L-22 -64Q-48 -56 -58 -26Z', '#fff'); });
    at(c, 372, 1700, .16, 1, () => { line(c, 'M0 -70V96', o, 40); line(c, 'M0 -70V96', '#8fa3b0', 22); disc(c, 0, -96, 28, null, o, 26); disc(c, 0, -96, 28, null, '#8fa3b0', 10); line(c, 'M-60 -44H60', o, 36); line(c, 'M-60 -44H60', '#7a4a2a', 18); line(c, 'M-96 30C-90 90 -40 118 0 118C40 118 90 90 96 30', o, 40); line(c, 'M-96 30C-90 90 -40 118 0 118C40 118 90 90 96 30', '#8fa3b0', 22); ink(c, 'M-124 40L-96 -14L-66 40ZM124 40L96 -14L66 40Z', '#8fa3b0', o, 9); });
    at(c, 256, 1912, 0, 1, () => { flake(c, 0, 0, 92, o, 24, 1); flake(c, 0, 0, 92, bl, 10, 1); disc(c, 0, 0, 20, ye, o, 8); });
    for (const [x, y, s, f] of [[60, 420, 26, red], [456, 420, 20, ye], [58, 760, 20, ye], [458, 800, 28, red], [64, 1240, 28, bl], [450, 1250, 22, ye], [420, 1560, 20, red], [70, 1580, 24, ye], [80, 1900, 24, red], [440, 1900, 24, ye]] as [number, number, number, string][]) at(c, x, y, .2, 1, () => ink(c, star(5, s, s * .45), f, o, 7)); for (const [x, y] of [[100, 460], [420, 470], [100, 800], [410, 840], [110, 1290], [404, 1300], [470, 1610], [30, 1640], [256, 1580]]) { disc(c, x, y, 6, o); disc(c, x + 16, y + 10, 4, o); disc(c, x + 4, y + 20, 3, o); }
  },
  // The fan is the board.
  turkey(c) {
    rect(c, 0, 0, W, H, '#7a1f14'); const plume = (len: number, w: number, k: string[], barbs: boolean) => { const p = new Path2D(`M0 0C${-w * .2} ${-len * .5} ${-w * .5} ${-len * .7} ${-w * .5} ${-len + w * .5}A${w * .5} ${w * .5} 0 0 1 ${w * .5} ${-len + w * .5}C${w * .5} ${-len * .7} ${w * .2} ${-len * .5} 0 0Z`); ink(c, p, k[0]); clip(c, p, () => { const T = -len; for (const [a, f] of [[0, k[1]], [w * .3, k[2]], [w * .52, k[3]], [w * .95, k[1]], [w * 1.08, k[0]], [w * 1.7, k[2]], [w * 1.82, k[0]], [w * 2.6, k[0]]] as [number, string][]) { c.fillStyle = f; c.beginPath(); c.arc(0, T + a + w * .5, w * .62, Math.PI, 0); c.lineTo(w * .62, 0); c.lineTo(-w * .62, 0); c.fill(); } line(c, `M0 0V${T + 30}`, k[3], w * .06); let d = ''; if (barbs) for (let i = 0; i < 5; i++) d += `M${-w * .4} ${T + w * .5 + i * w * .36}L0 ${T + w * .8 + i * w * .36}L${w * .4} ${T + w * .5 + i * w * .36}`; line(c, d, alpha(k[3], .45), w * .03); }); ink(c, p, null, '#2a1010', 9); };
    const A = ['#a8481f', '#fbe7bd', '#e8952e', '#3a1614'], B = ['#1f6f6b', '#fbe7bd', '#6fc0a8', '#0f3336'], D = ['#c9622a', '#ffd27a', '#8a2f1a', '#3a1614'];
    for (const [n, lens, w, cols, ph] of [[14, 1080, 190, A, 0], [14, 800, 170, B, .5], [14, 560, 150, D, 0], [16, 390, 112, A, .5]] as [number, number, number, string[], number][]) for (let i = 0; i < n; i++) { const u = (i + ph) / n * TAU, s = Math.sin(u), len = lens * (1 - .28 * s * s); at(c, 256, 1040, u, 1, () => plume(len, w, cols, lens > 500)); }
    at(c, 256, 1040, 0, .98, () => { c.translate(-256, -300); turkey(c, '#2a1010', 8); }); specks(c, 0, 0, W, H, 700, alpha('#2a1010', .35), 2.2, 2);
  },
  // Two old residents, seen through the ice.
  koi(c) {
    rect(c, 0, 0, W, H, grad(c, 0, 0, W, H, '#0a3a48', '#0f5a66', '#0a2f40')); const r = rng(33); for (let i = 0; i < 26; i++) { const x = r() * W, y = r() * H, q = 60 + r() * 170; disc(c, x, y, q, radial(c, x, y, 0, q, alpha('#2fa39a', .24), alpha('#2fa39a', 0))); }
    const o = '#0a2430';
    const fish = (pts: number[][], wmax: number, base: string, patch: string, patch2: string, seed: number) => {
      const wf = (t: number) => wmax * (t < .16 ? .5 + .5 * Math.sin(t / .16 * Math.PI / 2) * .9 : t < .3 ? .95 + (t - .16) * .36 : Math.max(.13, 1 - ((t - .3) / .7) ** 1.35 * .88)), b = ribbon(pts, 70, wf), S = b.s, q = rng(seed), fin = (i: number, side: number, len: number, wd: number, ang: number) => { const [x, y, a] = S[i], w = wf(S[i][3]) * .8; at(c, x + Math.sin(a) * w * side, y - Math.cos(a) * w * side, a + side * -ang, [1, side], () => { const p = P(`M-${wd * .3} 0C${wd * .1} ${-len * .5} ${wd * .6} ${-len} ${wd * 1.5} ${-len * 1.04}C${wd * 1.4} ${-len * .6} ${wd * 1.3} ${-len * .3} ${wd * .7} 6Z`); ink(c, p, alpha(light(base, .3), .9), o, 7); for (let k = 0; k < 6; k++) line(c, `M${wd * (.02 + k * .1)} -4Q${wd * (.3 + k * .13)} ${-len * .5} ${wd * (.72 + k * .13)} ${-len * (.96 - k * .1)}`, alpha(patch, .75), 4); }); };
      c.save(); c.globalAlpha = .3; c.translate(-26, 40); ink(c, b.path, '#02141c', '#02141c', 30); c.restore();
      fin(17, 1, 130, 62, 0); fin(17, -1, 130, 62, 0); fin(40, 1, 74, 40, 0); fin(40, -1, 74, 40, 0);
      const [tx, ty, ta] = S[67]; at(c, tx, ty, ta, wmax / 88, () => { for (const s of [-1, 1]) at(c, 0, 0, 0, [1, s], () => { ink(c, 'M-20 0C40 -20 80 -110 190 -130C260 -140 270 -90 230 -60C190 -30 110 -10 60 14Z', alpha(light(base, .25), .94), o, 8); line(c, 'M20 -6C80 -40 130 -90 220 -104M30 -2C90 -26 140 -56 226 -76M40 2C100 -14 140 -26 200 -42', patch, 6); }); });
      ink(c, b.path, base); clip(c, b.path, () => {
        for (let i = 0; i < 7; i++) { const k = 6 + Math.floor((i + q() * .6) * 9.2), [x, y, a] = S[Math.min(66, k)]; const pts2: number[][] = []; for (let j = 0; j < 8; j++) { const u = j / 8 * TAU, R = wmax * (.5 + q() * .55); pts2.push([x + Math.cos(u) * R + Math.sin(a) * (q() - .5) * wmax, y + Math.sin(u) * R]); } ink(c, curve(pts2, true), i % 3 === 2 ? patch2 : patch); }
        for (let i = 12; i < 68; i++) { const [x, y, a, t] = S[i], w = wf(t), m = 5; for (let j = -m; j <= m; j++) { const off = (j + (i % 2) / 2) / m * w; c.beginPath(); c.arc(x + Math.sin(a) * off, y - Math.cos(a) * off, w / m * .78, a - 1.35, a + 1.35); c.strokeStyle = alpha(o, .34); c.lineWidth = 3.4; c.stroke(); } }
        const sh = new Path2D(); b.r.forEach((p, i) => i ? sh.lineTo(p[0], p[1]) : sh.moveTo(p[0], p[1])); c.strokeStyle = alpha(o, .28); c.lineWidth = wmax * .5; c.stroke(sh); const hl = new Path2D(); S.slice(10, 58).forEach(([x, y, a, t], i) => { const w = wf(t) * .42, X = x + Math.sin(a) * w, Y = y - Math.cos(a) * w; i ? hl.lineTo(X, Y) : hl.moveTo(X, Y); }); c.strokeStyle = alpha('#ffffff', .5); c.lineWidth = wmax * .09; c.lineCap = 'round'; c.stroke(hl);
      });
      ink(c, b.path, null, o, 9); const ds = new Path2D(); S.slice(18, 50).forEach(([x, y], i) => i ? ds.lineTo(x, y) : ds.moveTo(x, y)); c.strokeStyle = o; c.lineWidth = 15; c.stroke(ds); c.strokeStyle = patch; c.lineWidth = 7; c.stroke(ds);
      const [hx, hy, ha] = S[6]; at(c, hx, hy, ha, wmax / 88, () => { for (const s of [-1, 1]) { disc(c, -6, s * 58, 15, '#f7e7b0', o, 6); disc(c, -8, s * 60, 7, '#0a1418'); line(c, `M-34 ${s * 20}C-62 ${s * 30} -70 ${s * 52} -58 ${s * 72}`, o, 13); line(c, `M-34 ${s * 20}C-62 ${s * 30} -70 ${s * 52} -58 ${s * 72}`, base, 6); line(c, `M58 ${s * 82}Q84 ${s * 44} 66 ${s * 8}`, alpha(o, .5), 6); } });
    };
    fish([[330, 270], [180, 480], [130, 760], [300, 960], [370, 1090]], 98, '#fff3e0', '#f25a1c', '#c8301a', 4);
    fish([[190, 1800], [340, 1610], [390, 1360], [230, 1160], [130, 1010]], 104, '#f58a1f', '#ffe2ae', '#d8461a', 11);
    // ice: cracks, trapped bubbles, frost at the ends
    const crack = (x: number, y: number, a: number, L: number, w: number, d: number) => { const p = new Path2D(); p.moveTo(x, y); let X = x, Y = y, A = a; const n = 6; for (let i = 0; i < n; i++) { A += (r() - .5) * .9; X += Math.cos(A) * L / n; Y += Math.sin(A) * L / n; p.lineTo(X, Y); if (d && r() < .62) crack(X, Y, A + (r() < .5 ? -1 : 1) * (.6 + r() * .6), L * .45, w * .55, d - 1); } c.lineJoin = 'miter'; c.strokeStyle = alpha('#bff2f4', .3); c.lineWidth = w * 3.4; c.stroke(p); c.strokeStyle = '#eafcff'; c.lineWidth = w; c.stroke(p); };
    crack(-10, 640, .3, 660, 6.5, 2); crack(530, 1240, 2.8, 620, 6.5, 2); crack(140, -10, 1.2, 420, 5, 2); crack(400, 2060, -1.5, 380, 5, 2);
    for (let i = 0; i < 44; i++) { const x = r() * W, y = r() * H, q = 4 + r() * 13; disc(c, x, y, q, alpha('#dffbff', .2), alpha('#eafcff', .75), 2.6); disc(c, x - q * .3, y - q * .3, q * .22, '#fff'); }
    c.fillStyle = grad(c, 0, 0, 0, 250, alpha('#eafcff', .75), alpha('#eafcff', 0)); c.fillRect(0, 0, W, 250); c.fillStyle = grad(c, 0, H, 0, H - 230, alpha('#eafcff', .75), alpha('#eafcff', 0)); c.fillRect(0, H - 230, W, 230); ink(c, 'M-20 1150L540 640V760L-20 1290Z', alpha('#ffffff', .09)); ink(c, 'M-20 1330L540 820V850L-20 1370Z', alpha('#ffffff', .09));
  },
  // It came in off the water around midnight.
  dragon(c) {
    const o = '#071427', nv = '#0b1f42', cr = '#fbefd2', go = '#f2b63a', red = '#e0452c', te = '#1c8f98'; rect(c, 0, 0, W, H, grad(c, 0, 0, 0, H, '#12305e', nv, '#12305e')); const r = rng(28);
    // the storm itself, turning behind
    for (let k = 0; k < 6; k++) { const a: number[][] = [], b: number[][] = []; for (let i = 0; i <= 30; i++) { const t = i / 30, R = 60 + t * 980, th = k * TAU / 6 + t * 3.6; a.push([256 + Math.cos(th) * R * .75, 1040 + Math.sin(th) * R]); b.unshift([256 + Math.cos(th - .12 - t * .22) * R * .75, 1040 + Math.sin(th - .12 - t * .22) * R]); } ink(c, curve([...a, ...b], true), alpha(k % 2 ? '#2f6fb0' : '#1f4f8c', .6)); }
    for (let i = 0; i < 120; i++) { const x = r() * W, y = r() * H; line(c, `M${x} ${y}l${-10 - r() * 26} ${22 + r() * 40}`, alpha('#cfe6ff', .5), 3); }
    const spine = [[150, 1990], [330, 1920], [430, 1760], [330, 1590], [130, 1500], [76, 1330], [200, 1190], [390, 1110], [438, 930], [300, 790], [120, 730], [84, 560], [170, 440], [262, 412]], wf = (t: number) => 14 + 74 * Math.min(1, t * 1.9) ** .8 - Math.max(0, t - .86) * 170, b = ribbon(spine, 150, wf), S = b.s;
    ringCloud(c, 90, 1660, .95, [cr, '#9cc4dc', '#2f6fb0'], o); ringCloud(c, 430, 1290, .9, [cr, '#9cc4dc', '#2f6fb0'], o); ringCloud(c, 420, 620, .85, [cr, '#9cc4dc', '#2f6fb0'], o);
    // mane of spines on the outer edge
    for (let i = 6; i < 146; i += 4) { const [x, y, a, t] = S[i], w = wf(t), q = 26 + 34 * Math.min(1, t * 1.6); at(c, x + Math.sin(a) * w * .8, y - Math.cos(a) * w * .8, a, 1, () => ink(c, `M${-q * .5} 6C${-q * .5} ${-q * .5} ${-q * .7} ${-q * .9} ${-q * 1.1} ${-q * 1.25}C${-q * .1} ${-q * 1.1} ${q * .5} ${-q * .5} ${q * .5} 6Z`, i % 8 === 6 ? red : go, o, 7)); }
    ink(c, b.path, te); clip(c, b.path, () => {
      for (let i = 3; i < 150; i++) { const [x, y, a, t] = S[i], w = wf(t), m = 4; if (i % 2) for (let j = 1; j <= m; j++) { const off = (j + (i % 4 === 1 ? .5 : 0) - 1.4) / m * w * 1.05, X = x + Math.sin(a) * off, Y = y - Math.cos(a) * off, R = w / m * .98; c.beginPath(); c.arc(X, Y, R, 0, TAU); c.fillStyle = j > 2 ? '#166f86' : (i % 8 === 1 ? '#54c9b8' : '#28a5a6'); c.fill(); c.strokeStyle = o; c.lineWidth = 4; c.stroke(); } }
      // belly plates
      for (let i = 0; i < 149; i += 3) { const p = S[i], q = S[Math.min(149, i + 3)], e = (z: typeof p, k: number) => { const w = wf(z[3]); return [z[0] - Math.sin(z[2]) * w * k, z[1] + Math.cos(z[2]) * w * k]; }; ink(c, polygon([e(p, .3), e(q, .3), e(q, 1.1), e(p, 1.1)]), i % 6 ? '#ffdf94' : cr, o, 4.5); }
    }); ink(c, b.path, null, o, 11);
    // legs
    const paw = (x: number, y: number, a: number, s: number) => at(c, x, y, a, s, () => { for (const [d, w] of [['M0 0C40 10 60 40 56 84', 42]] as [string, number][]) { line(c, d, o, w + 16); line(c, d, te, w); line(c, d, '#54c9b8', 9); } for (const q of [-.8, -.25, .3, .85]) at(c, 56, 92, q, 1, () => { line(c, 'M0 0V34', o, 32); line(c, 'M0 0V34', te, 17); ink(c, 'M-12 34C-12 66 0 76 14 84C12 62 14 50 12 34Z', cr, o, 6); }); });
    paw(420, 1000, -.7, .95); paw(110, 1420, 1.0, .95); paw(96, 640, 1.2, .8);
    // tail flame
    at(c, 150, 1990, .5, 1, () => ink(c, 'M30 -20C-20 -40 -60 -20 -120 -50C-100 -10 -120 0 -150 10C-110 20 -100 40 -110 70C-60 40 -10 40 30 24Z', red, o, 9));
    // head, side on, roaring toward the nose
    at(c, 268, 336, -.5, .98, () => {
      ink(c, 'M-110 40C-170 10 -190 -50 -250 -60C-210 -90 -170 -90 -140 -70C-160 -110 -150 -140 -170 -170C-120 -150 -90 -110 -70 -70Z', red, o, 10); ink(c, 'M-100 70C-160 70 -180 40 -230 40C-200 80 -170 90 -140 92C-160 110 -160 130 -180 150C-130 140 -90 120 -60 90Z', go, o, 10);
      ink(c, 'M-40 -60C-60 -120 -110 -170 -180 -200C-90 -200 -10 -150 0 -66Z', cr, o, 10); ink(c, 'M-60 -118L-30 -128M-92 -152L-62 -166', null, '#c99a4a', 7);
      ink(c, 'M-90 60C-60 110 0 130 60 118C100 110 130 96 140 74L60 66L0 40Z', '#ffdf94', o, 10); ink(c, 'M-30 30L60 40L150 60L140 78L40 84L-20 70Z', '#7a1420', o, 8); ink(c, 'M10 78C50 60 90 70 124 96C90 96 60 100 30 96Z', '#ff7a5a', o, 6);
      ink(c, 'M-110 50C-130 -20 -90 -80 -20 -84C10 -84 24 -66 50 -60C70 -84 110 -84 128 -60C164 -58 184 -30 176 0C172 24 150 34 130 30C90 26 60 36 30 42C0 50 -20 66 -40 84C-70 90 -100 80 -110 50Z', te, o, 11);
      ink(c, 'M60 34L70 62L84 32ZM96 30L106 56L118 29ZM132 28L146 58L154 26ZM26 42L34 62L46 38Z', cr, o, 6); ink(c, 'M52 84L62 62L74 82ZM92 82L100 60L112 78Z', cr, o, 6);
      line(c, 'M-86 20C-80 -30 -50 -56 -10 -56', '#54c9b8', 12); line(c, 'M70 -56C90 -66 108 -62 118 -48', '#54c9b8', 9); ink(c, 'M134 -26C144 -34 158 -30 160 -18C150 -12 140 -14 134 -26Z', o);
      ink(c, 'M-34 -24C-14 -52 24 -48 40 -20C20 -4 -14 -4 -34 -24Z', '#ffe06a', o, 9); ink(c, 'M4 -40L10 -24L4 -8L-2 -24Z', o); ink(c, 'M-44 -40C-10 -76 40 -66 58 -34C30 -50 -10 -52 -44 -40Z', red, o, 8);
      for (const d of ['M150 6C210 0 220 -60 180 -100C168 -112 150 -100 160 -90', 'M140 20C200 40 240 10 250 -40']) { line(c, d, o, 18); line(c, d, go, 8); }
      ink(c, 'M-96 58C-80 90 -90 120 -120 146C-70 140 -50 110 -50 84Z', red, o, 8);
    });
    // breath of snow at the nose, storm clouds at the tail, one bolt
    for (const [x, y, s] of [[80, 120, 56], [180, 56, 38], [452, 90, 44]]) flake(c, x, y, s, '#ffffff', 12, 0, .2);
    ringCloud(c, 390, 2010, 1.1, [cr, '#9cc4dc', '#2f6fb0'], o); ringCloud(c, 60, 1980, .8, [cr, '#9cc4dc', '#2f6fb0'], o); for (let i = 0; i < 40; i++) disc(c, r() * W, 540 + r() * 1500, 3 + r() * 6, '#ffffff');
  },
};
function luminous(f: string) { return f === '#5fd3b8' || f === '#f6e7c4' || f === '#ff7a4a'; }
