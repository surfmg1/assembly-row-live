// The twelve travel posters. All drawn here, from nothing: no copied posters, no logos.
import type { LevelId } from './level-types';
import { LEVELS } from './level-list';
import { box, disc, FACE, flakes, glow, H, mark, noise, rng, TEXT, washes, type G, type Sheet } from './ui-poster-kit';
import { bigbear, colorado, mammoth, niseko, row, yosemite } from './ui-poster-a';
import { alps, exo, gulmarg, iceland, karakoram, mall } from './ui-poster-b';

interface Style { paint(s: Sheet): void; seed: number; at: 'top' | 'low'; ink: string; edge?: string; halo?: string; sub: string; lines?: string[]; slant?: boolean }
const P: Record<LevelId, Style> = {
  bigbear: { paint: bigbear, seed: 4, at: 'top', ink: '#fffaf0', edge: '#1c5aa6', halo: '#4d93d8', sub: '#fffaf0' }, row: { paint: row, seed: 7, at: 'low', ink: '#1b2350', sub: '#1b2350' },
  colorado: { paint: colorado, seed: 12, at: 'low', ink: '#7a1f2c', sub: '#5a1a2c' }, mammoth: { paint: mammoth, seed: 3, at: 'top', ink: '#ffffff', edge: '#0a2f6c', sub: '#ffffff' },
  niseko: { paint: niseko, seed: 21, at: 'low', ink: '#27306a', sub: '#27306a' }, yosemite: { paint: yosemite, seed: 5, at: 'top', ink: '#fffaf0', edge: '#2a62a0', sub: '#fffaf0' },
  alps: { paint: alps, seed: 8, at: 'top', ink: '#ffffff', edge: '#17447f', sub: '#ffffff' }, iceland: { paint: iceland, seed: 31, at: 'low', ink: '#fff0d0', edge: '#101116', halo: '#101116', sub: '#fff0d0' },
  gulmarg: { paint: gulmarg, seed: 14, at: 'low', ink: '#fff4e0', edge: '#0e2620', sub: '#fff4e0' }, mall: { paint: mall, seed: 99, at: 'low', ink: '#ffffff', edge: '#ff2fa0', halo: '#2a0c4c', sub: '#ffffff', slant: true },
  karakoram: { paint: karakoram, seed: 2, at: 'low', ink: '#132a5c', sub: '#132a5c' }, exo: { paint: exo, seed: 41, at: 'low', ink: '#fff3dc', edge: '#3b1450', halo: '#4a1c5e', sub: '#fff3dc' },
};
export interface PosterOpts { /** No title lettering. */ bare?: boolean; /** Paper margin, as on a printed sheet. Default: only on portrait posters. */ margin?: boolean }

const sheet = (g: G, w: number, h: number, seed: number): Sheet => { const S = h / H, half = w / S / 2; return { g, S, L: 300 - half, R: 300 + half, wide: w / h > 1.05, r: rng(seed) }; };
/** Paint a poster into (0,0,w,h). Portrait 2:3 is the printed sheet; any other shape shows more or less country at the sides. `t` in seconds adds what moves. */
export function paintPoster(ctx: G, w: number, h: number, id: LevelId, t?: number, o: PosterOpts = {}): void {
  const st = P[id], a = w / h, margin = o.margin ?? (a > .55 && a < .8), m = margin ? Math.round(h * .0155) : 0; ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.clip();
  if (m) { ctx.fillStyle = '#f8f1e2'; ctx.fillRect(0, 0, w, h); ctx.beginPath(); ctx.rect(m, m, w - m * 2, h - m * 2); ctx.clip(); }
  ctx.save(); const s = sheet(ctx, w, h, st.seed); ctx.scale(s.S, s.S); ctx.translate(-s.L, 0); st.paint(s); if (!o.bare) letter(s, id, st, m / s.S); if (t !== undefined) life(s, id, t); ctx.restore();
  tooth(ctx, w, h); ctx.restore();
}
/** Only the moving parts, for a clear canvas laid over a finished poster. */
export function posterLife(ctx: G, w: number, h: number, id: LevelId, t: number): void { ctx.clearRect(0, 0, w, h); const m = Math.round(h * .0155); ctx.save(); ctx.beginPath(); ctx.rect(m, m, w - m * 2, h - m * 2); ctx.clip(); const s = sheet(ctx, w, h, 1); ctx.scale(s.S, s.S); ctx.translate(-s.L, 0); life(s, id, t); ctx.restore(); }
/** Drop the shading tiles once a batch of posters is done. */
export const releaseInk = washes;

function letter(s: Sheet, id: LevelId, st: Style, m: number) {
  const { g } = s, lv = LEVELS.find(l => l.id === id)!, name = id === 'exo' ? 'VESPER b' : lv.name.toUpperCase(), x0 = Math.max(s.L, s.wide ? s.L : 0) + 34 + m, x1 = Math.min(s.R, 600) - 34 - m, room = s.wide ? 640 : x1 - x0; g.save(); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
  let fs = s.wide ? 190 : st.at === 'top' ? 172 : 150; const set = () => { g.font = `${st.slant ? 'italic ' : ''}900 ${fs}px ${FACE}`; }; set(); const w0 = g.measureText(name).width; if (w0 > room) { fs *= room / w0; set(); } const w = g.measureText(name).width, x = s.wide ? x0 : (x0 + x1) / 2 - w / 2, cap = fs * .7, low = s.wide ? 742 : 832, y = st.at === 'top' ? 40 + m + cap : low;
  if (st.edge && st.slant) { g.strokeStyle = st.edge; g.lineWidth = fs * .075; g.strokeText(name, x, y); } else if (st.edge) { g.fillStyle = st.edge; for (let i = 1; i <= 6; i++) g.fillText(name, x + fs * .0075 * i, y + fs * .0075 * i); } g.fillStyle = st.ink; g.fillText(name, x, y);
  // place line with its trail mark
  const py = y + (st.at === 'top' ? 30 : 31), place = lv.place, r = 9.4, mw = lv.grade === 'double' ? r * 3.55 : lv.grade === 'triple' ? r * 5.1 : r * 2; let ps = 18; g.font = `700 ${ps}px ${TEXT}`; const pw = g.measureText(place).width, max = room - mw - 12; if (pw > max) { ps *= max / pw; g.font = `700 ${ps}px ${TEXT}`; } const tw = g.measureText(place).width, bx = s.wide ? x + 2 : (x0 + x1) / 2 - (tw + mw + 10) / 2;
  mark(g, lv.grade, bx + mw / 2, py - ps * .34, r); if (st.halo) { g.strokeStyle = st.halo; g.lineWidth = 5; g.strokeText(place, bx + mw + 10, py); } g.fillStyle = st.sub; g.fillText(place, bx + mw + 10, py); g.restore();
}
/** Paper tooth: the finest layer, so flat ink never looks like flat plastic. */
let toothTile: HTMLCanvasElement | null = null;
function tooth(g: G, w: number, h: number) {
  if (!toothTile) { const c = toothTile = document.createElement('canvas'), n = 256; c.width = c.height = n; const q = c.getContext('2d')!, im = q.createImageData(n, n), r = rng(5); for (let i = 0; i < n * n; i++) { const v = r(), f = noise((i % n) / 9, Math.floor(i / n / 3)) * .5 + .5; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v > .5 ? 255 : 20; im.data[i * 4 + 3] = v > .985 ? 90 : Math.abs(v - .5) * 26 * (.5 + f); } q.putImageData(im, 0, 0); }
  g.fillStyle = g.createPattern(toothTile, 'repeat')!; g.fillRect(0, 0, w, h);
}

/** What moves: snow, leaves, embers, bulbs. Positions follow from t alone, so it costs no memory. */
function life(s: Sheet, id: LevelId, t: number) {
  const { g } = s, r = rng(77), W = s.R - s.L, fall = (c: string, n: number, v: number, dx: number, a: number, b: number) => { for (let i = 0; i < n; i++) { const q = r(), k = .5 + q, y = (r() * 940 + t * v * k) % 940 - 20, x = s.L + (((r() * W + t * dx * k + Math.sin(t * .9 + i) * 10) % W) + W) % W; disc(g, c, x, y, a + (b - a) * q ** 3); } };
  if (id === 'niseko') fall('#ffffff', 90, 52, -14, 1.2, 5); else if (id === 'row') { fall('#fff3e4', 46, 40, 12, 1, 3.4); } else if (id === 'gulmarg') fall('#fff8ec', 40, 46, 60, 1, 3.4); else if (id === 'karakoram') fall('#ffffff', 60, 30, 150, .8, 2.6); else if (id === 'alps' || id === 'bigbear' || id === 'mammoth') fall('#ffffff', 22, 26, 20, .9, 2.8); else if (id === 'yosemite') fall('#ffffff', 26, 30, 14, .9, 3);
  else if (id === 'colorado') { const c = ['#ffbe2e', '#f09a18', '#ffd75c']; for (let i = 0; i < 26; i++) { const k = .6 + r() * .7, y = (r() * 940 + t * 46 * k) % 940 - 20, x = s.L + (r() * W + Math.sin(t * k + i) * 30 + t * 9) % W; g.save(); g.translate(x, y); g.rotate(t * k * 2 + i); disc(g, c[i % 3], 0, 0, 4.4 * k, 2.6 * k * Math.abs(Math.cos(t * 2 + i)) + .8); g.restore(); } }
  else if (id === 'iceland') { for (let i = 0; i < 46; i++) { const k = (r() + t * (.1 + r() * .14)) % 1, x = 320 + (r() - .5) * 60 + Math.sin(i * 7) * 170 * k, y = 600 - k * 460; g.globalAlpha = 1 - k; disc(g, i % 3 ? '#ff8a2a' : '#ffe08a', x, y, 1 + r() * 2.6); } g.globalAlpha = 1; }
  else if (id === 'mall') { fall('#f3e9ff', 34, 34, 6, .9, 2.8); const on = Math.sin(t * 5) > -.2; if (on) glow(s, '#ff3048', 150, 548, 4, 34, .7); else glow(s, '#ff3048', 470, 506, 4, 30, .7); }
  else if (id === 'exo') { for (let i = 0; i < 34; i++) { const k = r(), tw = .5 + .5 * Math.sin(t * (1 + k * 2) + i * 2); disc(g, '#fff3ff', s.L + r() * W, r() * 330, .5 + tw * 1.8 * k); } for (let i = 0; i < 26; i++) { const y = 900 - (r() * 420 + t * 16) % 420, x = s.L + r() * W + Math.sin(t + i) * 12; disc(g, i % 2 ? '#8ffbe6' : '#ffe6bd', x, y, .8 + r() * 1.8); } }
  void box; void flakes;
}
