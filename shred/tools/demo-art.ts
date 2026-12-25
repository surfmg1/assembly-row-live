// Contact sheets of all painted artwork. node tools/shot.mjs tools/demo-art.ts shots/art 1600x1000 7
// Sheets: 0-1 boards (11 each), 2 bases, 3 stickers, 4 fabrics, 5-6 icons.
import { CATALOG } from '../src/catalog';
import { paintBoard, paintBoardBase, paintFabric, paintIcon, paintSticker } from '../src/art';
import type { BoardVisual, FabricVisual, StickerVisual } from '../src/types';

const cv = document.createElement('canvas'); cv.width = innerWidth; cv.height = innerHeight; cv.style.cssText = 'position:fixed;inset:0'; document.body.append(cv);
const g = cv.getContext('2d')!, W = cv.width, H = cv.height;
const ms: Record<string, number> = {};
function off(key: string, w: number, h: number, f: (c: CanvasRenderingContext2D) => void) {
  const o = document.createElement('canvas'); o.width = w; o.height = h; const c = o.getContext('2d')!, t = performance.now(); f(c); c.getImageData(0, 0, 1, 1); ms[key] = performance.now() - t; return o;
}
const bg = (c: string) => { g.fillStyle = c; g.fillRect(0, 0, W, H); };
const label = (s: string, x: number, y: number, col = '#222') => { g.fillStyle = col; g.font = '12px sans-serif'; g.textAlign = 'center'; g.fillText(s, x, y); };
const of = (slot: string) => CATALOG.filter(i => i.slot === slot);
/** Real board outline: rounded nose and tail, slight waist. */
function outline(x: number, y: number, w: number, h: number) {
  const r = w * .5, k = w * .05; g.beginPath(); g.moveTo(x, y + r * 1.25); g.bezierCurveTo(x, y + r * .3, x + w * .22, y, x + w / 2, y); g.bezierCurveTo(x + w * .78, y, x + w, y + r * .3, x + w, y + r * 1.25);
  g.quadraticCurveTo(x + w - k * 2, y + h / 2, x + w, y + h - r * 1.25); g.bezierCurveTo(x + w, y + h - r * .3, x + w * .78, y + h, x + w / 2, y + h); g.bezierCurveTo(x + w * .22, y + h, x, y + h - r * .3, x, y + h - r * 1.25); g.quadraticCurveTo(x + k * 2, y + h / 2, x, y + r * 1.25); g.closePath();
}
function boards(list: ReturnType<typeof of>, base = false) {
  bg('#cfd6de'); const n = list.length, cw = W / n, w = Math.min(cw * .9, (H - 40) / 4.6), h = Math.min(H - 40, w * 4.6);
  list.forEach((it, i) => { const v = it.visual as BoardVisual, o = off((base ? 'base ' : 'board ') + v.art, 512, 2048, c => (base ? paintBoardBase : paintBoard)(c, 512, 2048, v)); const x = i * cw + (cw - w) / 2; g.save(); outline(x, 8, w, h); g.clip(); g.imageSmoothingQuality = 'high'; g.drawImage(o, x, 8, w, h); g.restore(); outline(x, 8, w, h); g.strokeStyle = '#222'; g.lineWidth = 1.5; g.stroke(); label(it.name, x + w / 2, H - 12); });
}
function icons(list: typeof CATALOG, cols: number) {
  bg('#232a38'); const s = Math.floor(W / cols), rows = Math.ceil(list.length / cols), sh = Math.min(s, Math.floor(H / rows));
  list.forEach((it, i) => { const q = sh - 18, o = off('icon ' + it.id, 256, 256, c => paintIcon(c, 256, it)), x = (i % cols) * s, y = Math.floor(i / cols) * sh; g.drawImage(o, x + (s - q) / 2, y, q, q); label(it.name, x + s / 2, y + sh - 6, '#cdd5e0'); });
}
const sheets: (() => void)[] = [
  () => boards(of('board').slice(0, 11)), () => boards(of('board').slice(11)), () => boards(of('board'), true),
  () => { bg('#5d6a7c'); of('sticker').forEach((it, i) => { const s = Math.min(W / 8, H / 3), o = off('sticker ' + it.id, 256, 256, c => paintSticker(c, 256, it.visual as StickerVisual)); g.drawImage(o, (i % 8) * s, Math.floor(i / 8) * s, s, s); }); },
  () => { bg('#eee'); const l = [...of('jacket'), ...of('pants')]; l.forEach((it, i) => { const s = Math.floor(Math.min(W / 8, H / 5)), o = off('fabric ' + it.id, 256, 256, c => paintFabric(c, 256, it.visual as FabricVisual)), x = (i % 8) * (W / 8), y = Math.floor(i / 8) * s; for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) g.drawImage(o, x + a * (s / 2 - 5), y + b * (s / 2 - 8), s / 2 - 5, s / 2 - 8); label(it.name, x + s / 2, y + s - 4); }); },
  () => icons(CATALOG.filter(i => ['character', 'jacket', 'pants', 'headwear', 'goggles'].includes(i.slot)), 13),
  () => icons(CATALOG.filter(i => ['board', 'track', 'trail', 'sticker'].includes(i.slot)), 12),
];
const order = (globalThis as unknown as { __order?: number[] }).__order ?? [...sheets.keys()]; // set by a wrapper entry to photograph a subset
Object.assign(window, { __ready: true, __shot(i: number) { sheets[order[i] ?? i](); const slow = Object.entries(ms).filter(e => e[1] > 25).map(e => `${e[0]} ${e[1].toFixed(0)}ms`); if (slow.length) console.warn('slow: ' + slow.join(', ')); for (const k in ms) delete ms[k]; } });
