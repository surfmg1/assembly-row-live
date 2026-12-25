// Board bases: one color, one shape, one word you can read from the chairlift.
import { type C, TAU, alpha, at, curve, dark, disc, flake, ink, light, line, luma, mix, polygon, rect, rng, star, text, textUnits } from './art-kit';
import { goose } from './art-fig';
const W = 512, H = 2048;
type Base = [word: string, second: string, draw: (c: C, a: string, b: string) => void];
const cx = 256;
const BASES: Record<string, Base> = {
  line: ['ROW', '#fff4e2', (c, _a, b) => { disc(c, cx, 250, 150, null, b, 44); ink(c, 'M256 170L326 262H284V330H228V262H186Z', b); }],
  retro: ['78', '#f3b52f', (c, _a, b) => { ['#f8ebcf', b, '#ee7b22', '#cf3f22'].forEach((f, i) => disc(c, cx, 300, 236 - i * 56, f)); }],
  brick: ['BRICK', '#f1e2cf', (c, _a, b) => flake(c, cx, 280, 216, b, 17, 0)],
  topo: ['STEEP', '#f2541a', (c, _a, b) => { for (let i = 0; i < 6; i++) ink(c, curve([[cx - 220 + i * 34, 300], [cx - 90 + i * 12, 90 + i * 32], [cx + 150 - i * 22, 130 + i * 28], [cx + 216 - i * 36, 330 - i * 4], [cx + 30, 480 - i * 30], [cx - 150 + i * 20, 440 - i * 22]], true), null, b, 15); }],
  chair: ['DIBS', '#fbf0d9', (c, a, b) => { for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const x = i * 85.4, y = j * 85.4, v = (i + j) % 2; v ? rect(c, x - 3, y + 8, 92, 70, b) : rect(c, x + 8, y - 3, 70, 92, mix(a, '#f2641e', 1)); } }],
  plow: ['PLOW', '#17181d', (c, _a, b) => { for (let i = -3; i < 5; i++) ink(c, `M${i * 170} 500L${i * 170 + 500} 0H${i * 170 + 585}L${i * 170 + 85} 500Z`, b); }],
  checker: ['MELT', '#ff5b3a', (c, _a, b) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) rect(c, i * 128, j * 128, 128, 128, b); }],
  geese: ['HONK', '#f8f0de', (c, _a, b) => at(c, cx, 290, 0, .98, () => { c.translate(-270, -270); goose(c, b, 1, true); ink(c, 'M0 0h512v512h-512Z', null); })],
  owl: ['HOOT', '#ff7a4a', (c, a, b) => { for (const x of [138, 374]) { disc(c, x, 280, 112, b); disc(c, x, 280, 78, '#f6e7c4'); disc(c, x, 280, 44, a); } ink(c, 'M256 320L300 390L256 470L212 390Z', b); }],
  decker: ['RENT', '#fbf3e2', (c, a, b) => { for (let j = 0; j < 3; j++) { rect(c, 90, 90 + j * 140, 332, 116, b); for (let i = 0; i < 3; i++) rect(c, 112 + i * 104, 110 + j * 140, 80, 76, j === 1 && i === 1 ? '#f3b52f' : a); } ink(c, 'M60 76L256 10L452 76Z', b); }],
  skyline: ['LATE', '#f4694c', (c, _a, b) => { for (let i = 0; i < 8; i++) line(c, `M256 ${90 + i * 22}L${20 + i * 26} 480M256 ${90 + i * 22}L${492 - i * 26} 480`, b, 8); ink(c, 'M236 30H276L330 480H182Z', '#fbe9c6'); }],
  wave: ['MYSTIC', '#e9dcc0', (c, a, b) => { for (let j = 0; j < 5; j++) for (let i = -1; i < 4; i++) for (const [q, f] of [[100, b], [78, a], [56, b], [34, a]] as [number, string][]) disc(c, i * 200 + (j % 2) * 100, 130 + j * 88, q, f); rect(c, 0, 505, W, 120, a); }],
  lobster: ['HOT', '#fff3dc', (c, _a, b) => { for (const x of [130, 256, 382]) line(c, `M${x} 460C${x - 80} 370 ${x + 80} 270 ${x} 180C${x - 40} 130 ${x} 80 ${x + 10} 60`, b, 46); }],
  flash: ['WICKED', '#c92a2a', (c, _a, b) => at(c, cx, 280, 0, 1, () => { ink(c, star(5, 226, 100), b, '#1a1618', 20); disc(c, 0, 0, 46, '#1a1618'); })],
  pixel: ['STORM', '#ffd02e', (c, _a, b) => { ['..XXXX', '.XXXX.', '.XXX..', 'XXXXXX', '...XXX', '..XXX.', '..XX..', '.XX...'].forEach((s, j) => [...s].forEach((h, i) => { if (h === 'X') rect(c, 76 + i * 60, 40 + j * 60, 60, 60, b); })); }],
  constellation: ['NORTH', '#e9c46a', (c, _a, b) => at(c, cx, 270, 0, 1, () => { ink(c, star(4, 240, 44), b); at(c, 0, 0, TAU / 8, 1, () => ink(c, star(4, 130, 34), b)); disc(c, 0, 0, 176, null, b, 8); })],
  turkey: ['GOBBLE', '#ffd27a', (c, a, b) => { for (let i = 0; i < 9; i++) at(c, cx, 480, (i - 4) * .36, 1, () => { ink(c, 'M0 0C-20 -200 -66 -300 -60 -380A60 60 0 0 1 60 -380C66 -300 20 -200 0 0Z', i % 2 ? b : '#e8952e', a, 14); }); }],
  glitch: ['DELAY', '#f6f7ff', (c) => { const r = rng(3); for (let i = 0; i < 26; i++) rect(c, r() * 400 - 40, i * 19, 80 + r() * 340, 13, ['#15e6f0', '#ff2a7a', '#f6f7ff', '#ffd02e'][i % 4]); }],
  glass: ['ROSE', '#f0a01c', (c, a, b) => { const J = ['#c81e3a', b, '#1f4fd0', '#0f8f7a']; for (let i = 0; i < 12; i++) at(c, cx, 280, i * TAU / 12, 1, () => ink(c, 'M0 -50L58 -190A62 62 0 0 0 -58 -190Z', J[i % 4], a, 14)); disc(c, cx, 280, 52, '#fff0c0', a, 14); }],
  koi: ['DEEP', '#f58a1f', (c, _a, b) => { ink(c, 'M256 30C370 130 380 300 300 400C340 430 380 470 400 530C340 510 290 490 256 450C222 490 172 510 112 530C132 470 172 430 212 400C132 300 142 130 256 30Z', b); ink(c, 'M256 60C310 150 316 200 256 260C196 200 202 150 256 60Z', '#fff3e0'); }],
  holo: ['ICE', '#9ff0ea', (c, a) => { const f = ['#ff8ad0', '#c79bff', '#7fb4ff', '#6ff0ea', '#fff09a', '#a6ffb4'], p = [[256, 20], [440, 170], [400, 400], [256, 540], [112, 400], [72, 170]]; for (let i = 0; i < 6; i++) ink(c, polygon([p[i], p[(i + 1) % 6], [256, 250]]), f[i], a, 12); }],
  dragon: ['GALE', '#f2b63a', (c, _a, b) => { for (const s of [0, Math.PI]) at(c, cx, 280, s, 1, () => { const p: number[][] = []; for (let i = 0; i <= 24; i++) { const t = i / 24; p.push([Math.cos(t * 5) * (24 + t * 210), Math.sin(t * 5) * (24 + t * 210)]); } c.lineCap = 'round'; c.lineWidth = 52; c.strokeStyle = b; c.stroke(curve(p)); }); }],
};
export function boardBase(c: C, art: string, base: string): void {
  const [word, sec, draw] = BASES[art] ?? BASES.line; rect(c, 0, 0, W, H, base); draw(c, base, sec);
  // the word, set to fill the length from under the nose shape to the tail
  const col = Math.abs(luma(sec) - luma(base)) > .22 ? sec : luma(base) > .5 ? '#17181d' : '#fff6e6', L = 1330, h = 330, lw = 84, k = (h - lw) / 6, lu = lw / k, gap = lu * .82 + .75, w = textUnits(word, lu, gap) * k, s = Math.min(1.75, L / w);
  at(c, 92, 640 + (1330 + w * s) / 2, -Math.PI / 2, [s, 1], () => text(c, word, 0, 0, h, lw, col, false, gap));
  c.fillStyle = alpha(luma(base) > .5 ? dark(base, .5) : light(base, .5), .05); for (let x = 6; x < W; x += 16) c.fillRect(x, 0, 4, H);
}
