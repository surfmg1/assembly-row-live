// Stickers, lettering and signs for the park features, painted once into one canvas. All names are invented.
import * as THREE from 'three';
type Paint = (x: CanvasRenderingContext2D, w: number, h: number) => void;
const F = '"Archivo Black","Arial Black","Helvetica Neue",Impact,Arial,sans-serif', N = '"Barlow Condensed","Arial Narrow","Helvetica Neue",Arial,sans-serif';
const text = (x: CanvasRenderingContext2D, s: string, cx: number, cy: number, size: number, fill: string, o: { font?: string; max?: number; stroke?: string; lw?: number; rot?: number; skew?: number; w?: string } = {}) => {
  x.save(); x.translate(cx, cy); if (o.rot) x.rotate(o.rot); if (o.skew) x.transform(1, 0, o.skew, 1, 0, 0); x.font = `${o.w ?? 900} ${size}px ${o.font ?? F}`; x.textAlign = 'center'; x.textBaseline = 'middle'; const m = x.measureText(s).width; if (o.max && m > o.max) x.scale(o.max / m, 1);
  if (o.stroke) { x.strokeStyle = o.stroke; x.lineWidth = o.lw ?? size * 0.14; x.lineJoin = 'round'; x.strokeText(s, 0, 0); } x.fillStyle = fill; x.fillText(s, 0, 0); x.restore(); };
const round = (x: CanvasRenderingContext2D, w: number, h: number, r: number, fill: string, m = 2) => { x.fillStyle = fill; x.beginPath(); x.roundRect(m, m, w - 2 * m, h - 2 * m, r); x.fill(); };
const disc = (x: CanvasRenderingContext2D, cx: number, cy: number, r: number, fill: string) => { x.fillStyle = fill; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); };
const poly = (x: CanvasRenderingContext2D, p: number[], fill: string) => { x.fillStyle = fill; x.beginPath(); for (let i = 0; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.closePath(); x.fill(); };
const hills = (x: CanvasRenderingContext2D, w: number, y: number, h: number, c: string) => poly(x, [0, y, w * .18, y - h * .5, w * .3, y - h * .25, w * .52, y - h, w * .7, y - h * .35, w * .82, y - h * .6, w, y, w, y + 3, 0, y + 3], c);
const tag = (s: string, a: string, b: string, line: string): Paint => (x, w, h) => { // bubble-letter piece
  for (let i = 0; i < 26; i++) disc(x, w * (.06 + .88 * ((i * 37 % 26) / 26)), h * (.5 + .34 * Math.sin(i * 2.3)), h * (.05 + .05 * (i % 3)), i % 2 ? b + 'aa' : a + '88'); const n = s.length;
  for (let pass = 0; pass < 3; pass++) for (let i = 0; i < n; i++) { const cx = w * (.12 + .76 * (n > 1 ? i / (n - 1) : .5)), cy = h * (.5 + .07 * Math.sin(i * 1.9)), sz = h * .78, r = .12 * Math.sin(i * 2.7 + 1), m = w * .92 / n; const g = x.createLinearGradient(0, -h * .3, 0, h * .3); g.addColorStop(0, '#fff'); g.addColorStop(.35, a); g.addColorStop(1, b);
    x.save(); x.translate(cx + (pass === 0 ? h * .05 : 0), cy + (pass === 0 ? h * .06 : 0)); x.rotate(r); x.font = `900 ${sz}px ${F}`; x.textAlign = 'center'; x.textBaseline = 'middle'; const q = x.measureText(s[i]).width; x.scale(Math.min(1.15, m / q * 1.12), 1); x.lineJoin = 'round'; if (pass < 2) { x.strokeStyle = pass ? line : '#101014'; x.lineWidth = h * (pass ? .1 : .16); x.strokeText(s[i], 0, 0); } else { x.fillStyle = g; x.fillText(s[i], 0, 0); x.fillStyle = '#fff'; x.fillRect(-q * .3, -sz * .26, q * .16, sz * .05); } x.restore(); } };
const ART = {
  bus: [512, 72, (x, w, h) => text(x, 'SCHOOL BUS', w / 2, h / 2 + 3, 62, '#15130c', { max: w - 12 })],
  busSide: [512, 56, (x, w, h) => text(x, 'CROOKED PINE UNIFIED SCHOOLS', w / 2, h / 2 + 2, 42, '#15130c', { max: w - 12, font: N, w: '700' })],
  bus27: [96, 72, (x, w, h) => text(x, '27', w / 2, h / 2 + 3, 62, '#15130c')],
  stop: [128, 128, (x, w) => { const p: number[] = []; for (let i = 0; i < 8; i++) p.push(w / 2 + Math.cos((i + .5) * Math.PI / 4) * w * .49, w / 2 + Math.sin((i + .5) * Math.PI / 4) * w * .49); poly(x, p, '#f4f1ea'); poly(x, p.map(v => w / 2 + (v - w / 2) * .91), '#b8171f'); text(x, 'SEND', w / 2, w / 2 + 3, 40, '#f7f4ee', { font: N }); }],
  polar: [512, 220, (x, w, h) => { hills(x, w * .5, h * .56, h * .46, '#eef4f8'); text(x, 'POLAR', w * .62, h * .36, 120, '#eef4f8', { max: w * .7, skew: -.18 }); text(x, 'LOOP FREIGHT', w * .5, h * .78, 62, '#eef4f8', { max: w * .9, font: N, w: '700' }); }],
  code: [256, 96, (x, w, h) => { text(x, 'PLFU 204417', w / 2, h * .28, 36, '#eef1f2', { font: N, w: '700', max: w - 8 }); text(x, '22G1  MAX 30480 KG', w / 2, h * .72, 26, '#eef1f2', { font: N, w: '600', max: w - 8 }); }],
  hazard: [256, 64, (x, w, h) => { x.fillStyle = '#e9b712'; x.fillRect(0, 0, w, h); for (let i = -2; i < 9; i++) poly(x, [i * 32, h, i * 32 + 16, h, i * 32 + 48, 0, i * 32 + 32, 0], '#17161a'); }],
  propane: [320, 150, (x, w, h) => { round(x, w, h, 14, '#c3262b'); text(x, 'PROPANE', w / 2, h * .36, 58, '#fff', { max: w - 24 }); text(x, 'BONK RESPONSIBLY', w / 2, h * .74, 34, '#ffe9b0', { font: N, w: '700', max: w - 24 }); }],
  diamond: [128, 128, (x, w) => { poly(x, [w / 2, 3, w - 3, w / 2, w / 2, w - 3, 3, w / 2], '#fff'); poly(x, [w / 2, 10, w - 10, w / 2, w / 2, w - 10, 10, w / 2], '#c3262b'); poly(x, [64, 26, 80, 52, 74, 60, 86, 74, 78, 90, 50, 90, 42, 72, 54, 56, 56, 40], '#fff'); }],
  mitten: [192, 96, (x, w, h) => { round(x, w, h, 20, '#12355b'); disc(x, 34, h / 2, 22, '#ff6b3d'); disc(x, 20, h / 2 + 10, 10, '#ff6b3d'); text(x, 'MITTENWORKS', w * .6, h * .5, 30, '#fbf4e4', { max: w * .62 }); }],
  toad: [128, 128, (x, w) => { disc(x, w / 2, w / 2, 62, '#0e0f12'); disc(x, w / 2, w / 2, 56, '#8fd14f'); disc(x, 42, 40, 13, '#fff'); disc(x, 86, 40, 13, '#fff'); disc(x, 44, 42, 6, '#111'); disc(x, 84, 42, 6, '#111'); x.strokeStyle = '#111'; x.lineWidth = 5; x.beginPath(); x.arc(64, 58, 26, .3, 2.84); x.stroke(); text(x, 'TUNDRA TOAD', w / 2, 104, 15, '#0e0f12', { max: 80 }); }],
  halfcab: [224, 80, (x, w, h) => { round(x, w, h, 6, '#f2c230'); poly(x, [0, h, 40, 0, 62, 0, 22, h], '#15161a'); text(x, 'HALFCAB', w * .62, h * .36, 34, '#15161a', { skew: -.2, max: 140 }); text(x, 'GARAGE', w * .6, h * .75, 24, '#15161a', { skew: -.2, max: 130, font: N }); }],
  goblin: [160, 112, (x, w, h) => { round(x, w, h, 30, '#6a2bd9'); text(x, 'WAX', w / 2, h * .32, 44, '#baff3a', { rot: -.06 }); text(x, 'GOBLIN', w / 2, h * .7, 38, '#fff', { rot: -.06, max: w - 24 }); }],
  latelap: [160, 160, (x, w) => { disc(x, 80, 80, 78, '#f3ead7'); disc(x, 80, 80, 70, '#0f4a4a'); disc(x, 80, 74, 30, '#ff9a4d'); x.save(); x.beginPath(); x.rect(0, 74, w, 60); x.clip(); hills(x, w, 112, 48, '#f3ead7'); x.restore(); text(x, 'LATE LAP', 80, 34, 22, '#f3ead7'); text(x, 'CLUB', 80, 130, 22, '#f3ead7'); }],
  slush: [224, 72, (x, w, h) => { round(x, w, h, 36, '#ff4f7b'); text(x, 'slushbucket', w / 2, h / 2, 34, '#fff', { max: w - 36 }); }],
  offpiste: [128, 128, (x, w) => { x.fillStyle = '#101820'; x.fillRect(4, 4, 120, 120); for (let i = 0; i < 5; i++) { x.strokeStyle = ['#ff5d5d', '#ffb14a', '#ffe76a', '#59d8a1', '#4aa8ff'][i]; x.lineWidth = 7; x.beginPath(); x.arc(w / 2, 86, 52 - i * 9, Math.PI, 0); x.stroke(); } text(x, 'RADIO OFFPISTE', w / 2, 106, 15, '#fff', { max: 104 }); }],
  arrow: [128, 96, (x, w, h) => { round(x, w, h, 10, '#101318'); for (let i = 0; i < 3; i++) poly(x, [16 + i * 34, 14, 34 + i * 34, 14, 58 + i * 34 > 122 ? 122 : 54 + i * 34, 48, 34 + i * 34, 82, 16 + i * 34, 82, 36 + i * 34, 48], ['#0e7f86', '#19b8bf', '#5ff3f0'][i]); }],
  toll: [288, 144, (x, w, h) => { round(x, w, h, 6, '#5b3a22'); x.strokeStyle = '#e8d5ac'; x.lineWidth = 4; x.strokeRect(12, 12, w - 24, h - 24); text(x, 'TOLL', w / 2, h * .36, 46, '#f0dfb8'); text(x, 'ONE TRICK EACH WAY', w / 2, h * .7, 28, '#f0dfb8', { max: w - 50, font: N, w: '700' }); }],
  lodge: [288, 96, (x, w, h) => { round(x, w, h, 6, '#3a2416'); text(x, 'HUT No. 9', w / 2, h * .38, 40, '#f4d79a', { max: w - 40 }); text(x, 'COCOA · WAX · NO REFUNDS', w / 2, h * .76, 20, '#f4d79a', { max: w - 40, font: N, w: '700' }); }],
  reg: [320, 88, (x, w, h) => text(x, 'SN-0W7', w / 2, h / 2 + 3, 82, '#1c2430', { max: w - 10, font: N })],
  roundel: [128, 128, (x) => { disc(x, 64, 64, 62, '#f5f5f2'); disc(x, 64, 64, 50, '#e2542c'); hills(x, 128, 84, 44, '#f5f5f2'); }],
  nostep: [192, 40, (x, w, h) => text(x, 'NO STEP · JUMP', w / 2, h / 2 + 1, 28, '#a11d22', { max: w - 8, font: N, w: '700' })],
  order: [256, 128, (x, w, h) => { round(x, w, h, 10, '#ffd21f'); text(x, 'OUT OF ORDER', w / 2, h * .36, 38, '#17161a', { max: w - 24 }); text(x, 'PLEASE GRIND', w / 2, h * .73, 32, '#17161a', { max: w - 24, font: N, w: '700' }); }],
  level99: [256, 80, (x, w, h) => { round(x, w, h, 8, '#0b0d18'); text(x, 'LEVEL 99', w / 2, h / 2 + 2, 48, '#ff4fd8', { max: w - 20 }); }],
  freight: [512, 150, (x, w, h) => { text(x, 'SLOW & STEADY R.R.', w / 2, h * .34, 62, '#f1e6cf', { max: w - 16 }); text(x, 'SSRR 40118   CAPY 100000   LT WT 52300', w / 2, h * .76, 32, '#f1e6cf', { max: w - 16, font: N, w: '700' }); }],
  tagSend: [512, 200, tag('SEND', '#3fe0ff', '#1b52ff', '#ffffff')], tagYeti: [512, 200, tag('YETI', '#ffb52e', '#ff2e7e', '#201040')], tagMelt: [512, 200, tag('MELT', '#b7ff4a', '#12a06a', '#0d2b1e')],
  note: [96, 96, (x) => { text(x, '♪', 48, 50, 92, '#101318', { font: 'Arial, sans-serif' }); }],
  tyre: [512, 48, (x, w, h) => text(x, 'BIG LUG  ·  ALL WINTER  ·  26.5 R25', w / 2, h / 2 + 1, 36, '#9a9a98', { max: w - 10, font: N, w: '700' })],
  slowdown: [192, 128, (x, w, h) => { round(x, w, h, 8, '#ff7a1a'); text(x, 'LOOK', w / 2, h * .3, 44, '#16140f'); text(x, 'THEN LEAP', w / 2, h * .7, 38, '#16140f', { max: w - 20, font: N }); }],
} satisfies Record<string, [number, number, Paint]>;
export type Art = keyof typeof ART;
const W = 1024, H = 2048, rects = {} as Record<Art, { x: number; y: number; w: number; h: number; u0: number; v0: number; u1: number; v1: number }>;
{ let x = 8, y = 8, row = 0; for (const id of (Object.keys(ART) as Art[]).sort((a, b) => ART[b][1] - ART[a][1])) { const [w, h] = ART[id]; if (x + w + 8 > W) { x = 8; y += row + 12; row = 0; } rects[id] = { x, y, w, h, u0: x / W, v0: 1 - (y + h) / H, u1: (x + w) / W, v1: 1 - y / H }; x += w + 12; row = Math.max(row, h); } if (y + row > H) throw new Error('jib atlas full'); }
export const atlasRect = (id: Art) => rects[id];
export const STICKERS: Art[] = ['mitten', 'toad', 'halfcab', 'goblin', 'latelap', 'slush', 'offpiste'];
let tex: THREE.Texture | null = null;
export function atlasTexture(): THREE.Texture {
  if (tex) return tex; const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d')!;
  for (const id of Object.keys(ART) as Art[]) { const r = rects[id], [w, h, p] = ART[id] as [number, number, Paint]; x.save(); x.translate(r.x, r.y); x.beginPath(); x.rect(0, 0, w, h); x.clip(); p(x, w, h); x.restore(); }
  tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.premultiplyAlpha = true; tex.anisotropy = 4; return tex;
}
