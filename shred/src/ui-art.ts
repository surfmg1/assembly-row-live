// Pictures the interface paints for itself: foil pack wrappers, the line map, medals. Item thumbnails come from art.ts.
import type { Item } from './types';
import type { Medal, Pack } from './ui-types';
import { paintBoard, paintIcon } from './art';
import { CATALOG } from './catalog';
import { h, rawSvg } from './ui-dom';

export const DISPLAY = '"Sofia Sans Extra Condensed","Shred Narrow","Shred Wide",sans-serif';

// ---------------------------------------------------------------- thumbnails, painted when first seen and kept
const SIZE = typeof innerHeight === 'number' && Math.min(innerWidth, innerHeight) * Math.min(2, devicePixelRatio || 1) > 1000 ? 288 : 192, cache = new Map<string, HTMLCanvasElement>(), waiting = new Map<Element, () => void>();
let queue: (() => void)[] = [], busy = false;
const pump = () => { const t = performance.now(); while (queue.length && performance.now() - t < 7) queue.shift()!(); if (queue.length) requestAnimationFrame(pump); else busy = false; };
const later = (f: () => void) => { queue.push(f); if (!busy) { busy = true; requestAnimationFrame(pump); } };
const watcher = typeof IntersectionObserver === 'function' ? new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { const f = waiting.get(e.target); if (f) { waiting.delete(e.target); later(f); } watcher!.unobserve(e.target); } }, { rootMargin: '160px' }) : null;
function source(item: Item): HTMLCanvasElement {
  let c = cache.get(item.id);
  if (!c) { c = document.createElement('canvas'); c.width = c.height = SIZE; const g = c.getContext('2d')!; g.save(); try { paintIcon(g, SIZE, item); } catch (e) { console.warn('icon', item.id, e); } g.restore(); cache.set(item.id, c); }
  return c;
}
export function thumb(item: Item, locked = false, now = false): HTMLCanvasElement {
  const c = h('canvas', { class: 'thumb' + (locked ? ' locked' : ''), 'aria-hidden': 'true' }); c.width = c.height = SIZE;
  const draw = () => { const g = c.getContext('2d')!; g.drawImage(source(item), 0, 0); };
  if (now || cache.has(item.id) || !watcher) draw(); else { waiting.set(c, draw); watcher.observe(c); }
  return c;
}

// ---------------------------------------------------------------- pack wrappers
type G = CanvasRenderingContext2D;
const rng = (seed: string) => { let s = 7; for (const c of seed) s = (s * 31 + c.charCodeAt(0)) >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
const poly = (g: G, p: number[]) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); };

const flake = (g: G, x: number, y: number, r: number, w: number) => {
  g.save(); g.translate(x, y); g.lineWidth = w; g.lineCap = 'butt';
  for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -r); for (const [a, b] of [[.42, .24], [.64, .27], [.84, .14]]) { g.moveTo(-r * b, -r * (a + b * .72)); g.lineTo(0, -r * a); g.lineTo(r * b, -r * (a + b * .72)); } g.stroke(); }
  g.restore();
};
/** The stepped hill, block by block, with triple deckers and lit windows. */
const hill = (g: G, x0: number, y0: number, w: number, hgt: number, snow: string, wall: string[], light: string) => {
  const n = 5, bw = w / n, bh = hgt / n;
  for (let i = 0; i < n; i++) {
    const x = x0 + i * bw, y = y0 + i * bh;
    g.fillStyle = wall[i % wall.length]; const bt = 96 + (i * 47) % 46; g.fillRect(x + 8, y - bt, bw * .74, bt + 60);
    g.fillStyle = snow; g.fillRect(x + 3, y - bt - 9, bw * .74 + 10, 11);
    g.fillStyle = light; for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) if ((i * 3 + r * 5 + c * 2) % 4) g.fillRect(x + 20 + c * bw * .32, y - bt + 18 + r * 29, bw * .17, 15);
  }
  g.fillStyle = snow; g.beginPath(); g.moveTo(x0 - 20, y0 + 6);
  for (let i = 0; i < n; i++) { const x = x0 + i * bw, y = y0 + i * bh; g.lineTo(x + bw * .42, y + 8); g.lineTo(x + bw, y + bh + 6); }
  g.lineTo(x0 + w + 30, y0 + hgt + 10); g.lineTo(x0 + w + 30, y0 + hgt + 400); g.lineTo(x0 - 20, y0 + hgt + 400); g.closePath(); g.fill();
};
const motif: Record<string, (g: G, W: number, H: number, p: Pack) => void> = {
  daily(g, W, H) { g.strokeStyle = '#fff'; flake(g, W * .5, H * .4, W * .37, 15); g.globalAlpha = .55; flake(g, W * .06, H * .7, W * .16, 7); flake(g, W * .97, H * .19, W * .14, 6); flake(g, W * .93, H * .68, W * .09, 5); g.globalAlpha = 1; },
  street(g, W, H) { g.fillStyle = '#ffe2b0'; g.beginPath(); g.arc(W * .74, H * .24, 56, 0, 7); g.fill(); hill(g, -10, H * .36, W + 20, H * .3, '#fbf4ea', ['#1d2733', '#7a2a16', '#22303f'], '#ffd37a'); },
  storm(g, W, H) { // the satellite view of a nor'easter
    g.save(); g.translate(W * .5, H * .4); g.lineCap = 'round';
    for (let a = 0; a < 5; a++) { g.rotate(Math.PI * 2 / 5); for (let k = 0; k < 3; k++) { g.beginPath(); for (let t = 0; t < 1; t += .02) { const r = 26 + t * W * .56, th = t * 3.3 + k * .15; g.lineTo(Math.cos(th) * r, Math.sin(th) * r * .92); } g.strokeStyle = k ? 'rgba(214,232,248,.5)' : '#f4faff'; g.lineWidth = k ? 6 : 19; g.stroke(); } }
    g.fillStyle = '#0b1328'; g.beginPath(); g.arc(0, 0, 25, 0, 7); g.fill(); g.restore();
  },
  board(g, W, H) {
    const bs = CATALOG.filter(i => i.slot === 'board'), show = [bs.find(b => b.id === 'b_wave') ?? bs[1], bs.find(b => b.id === 'b_flash') ?? bs[2], bs.find(b => b.id === 'b_line') ?? bs[0]];
    show.forEach((it, i) => { if (it?.visual.kind !== 'board') return; const c = document.createElement('canvas'); c.width = 130; c.height = 640; const q = c.getContext('2d')!; q.beginPath(); q.roundRect(0, 0, 130, 640, 65); q.clip(); paintBoard(q, 130, 640, it.visual);
      g.save(); g.translate(W * (.24 + i * .26), H * .43); g.rotate((i - 1) * .3); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 18; g.shadowOffsetY = 10; g.drawImage(c, -56, -262, 112, 524); g.restore(); });
  },
  mixtape(g, W, H, p) {
    g.save(); g.translate(W * .5, H * .4); g.rotate(-.12); g.fillStyle = '#14101f'; g.beginPath(); g.roundRect(-190, -125, 380, 250, 20); g.fill();
    g.fillStyle = '#f7ead2'; g.beginPath(); g.roundRect(-166, -103, 332, 160, 10); g.fill();
    g.fillStyle = p.colors[0]; g.fillRect(-166, -20, 332, 24); g.fillStyle = '#ed8b00'; g.fillRect(-166, 8, 332, 14); g.fillStyle = '#f2c230'; g.fillRect(-166, 26, 332, 10);
    g.fillStyle = '#14101f'; g.beginPath(); g.roundRect(-108, -44, 216, 74, 37); g.fill();
    for (const s of [-1, 1]) { g.save(); g.translate(s * 70, -7); g.fillStyle = '#f7ead2'; g.beginPath(); g.arc(0, 0, 27, 0, 7); g.fill(); g.fillStyle = '#14101f'; for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); g.fillRect(-4, 13, 8, 14); } g.beginPath(); g.arc(0, 0, 10, 0, 7); g.fill(); g.restore(); }
    g.fillStyle = '#14101f'; g.font = `800 42px ${DISPLAY}`; g.textAlign = 'center'; g.fillText('Hill mix, side B', 0, -62);
    g.fillStyle = '#2b2440'; poly(g, [-118, 125, -98, 74, 98, 74, 118, 125]); g.fill(); g.restore();
  },
  gold(g, W, H) {
    const x = W * .5, y = H * .4, r = W * .36; g.save(); g.strokeStyle = 'rgba(255,246,206,.5)'; for (let i = 0; i < 40; i++) { const a = i * Math.PI / 20; g.lineWidth = i % 2 ? 3 : 9; g.beginPath(); g.moveTo(x + Math.cos(a) * r * 1.1, y + Math.sin(a) * r * 1.1); g.lineTo(x + Math.cos(a) * W, y + Math.sin(a) * W); g.stroke(); }
    const q = g.createRadialGradient(x - r * .4, y - r * .5, 10, x, y, r); q.addColorStop(0, '#fff3bd'); q.addColorStop(.5, '#f0b429'); q.addColorStop(1, '#a8690c'); g.fillStyle = q; g.shadowColor = 'rgba(50,20,0,.6)'; g.shadowBlur = 30; g.shadowOffsetY = 14; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.shadowColor = 'transparent';
    g.lineWidth = 7; g.strokeStyle = '#8a530a'; g.beginPath(); g.arc(x, y, r * .83, 0, 7); g.stroke(); g.beginPath(); g.arc(x, y, r * .8, 0, 7); g.clip();
    g.fillStyle = '#8a530a'; g.beginPath(); g.moveTo(x - r, y - r * .2); for (let i = 0; i < 4; i++) { const a = x - r * .8 + i * r * .42, b = y - r * .3 + i * r * .26; g.lineTo(a, b); g.lineTo(a + r * .2, b + r * .03); } g.lineTo(x + r, y + r); g.lineTo(x - r, y + r); g.fill(); g.strokeStyle = '#8a530a'; flake(g, x + r * .32, y - r * .36, r * .27, 6); g.restore();
  },
};

const wraps = new Map<string, HTMLCanvasElement>();
export const forgetWraps = () => wraps.clear();
const PW = 500, PH = 720, CRIMP = 46;
export function wrapper(p: Pack): HTMLCanvasElement {
  const out = h('canvas', { class: 'wrap', 'aria-hidden': 'true' }); out.width = PW; out.height = PH;
  let c = wraps.get(p.id); if (!c) { c = paintWrap(p); wraps.set(p.id, c); }
  out.getContext('2d')!.drawImage(c, 0, 0); return out;
}
function paintWrap(p: Pack): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = PW; c.height = PH; const g = c.getContext('2d')!, r = rng(p.id), dark = p.id === 'daily' ? '#123a5e' : '#fff';
  // zigzag crimped ends, slightly pinched sides
  g.beginPath(); const teeth = 25, tw = PW / teeth; g.moveTo(0, 12);
  for (let i = 0; i < teeth; i++) { g.lineTo((i + .5) * tw, 0); g.lineTo((i + 1) * tw, 12); }
  g.quadraticCurveTo(PW - 9, PH / 2, PW, PH - 12); for (let i = teeth; i > 0; i--) { g.lineTo((i - .5) * tw, PH); g.lineTo((i - 1) * tw, PH - 12); } g.quadraticCurveTo(9, PH / 2, 0, 12); g.closePath(); g.clip();
  const bg = g.createLinearGradient(0, 0, PW * .35, PH); bg.addColorStop(0, p.colors[0]); bg.addColorStop(.52, p.colors[0]); bg.addColorStop(1, p.colors[1]); g.fillStyle = bg; g.fillRect(0, 0, PW, PH);
  g.save(); (motif[p.id] ?? motif.street)(g, PW, PH, p); g.restore();
  // name plate
  const y = PH * .7, pl = g.createLinearGradient(0, y - 50, 0, PH); pl.addColorStop(0, p.colors[1] + '00'); pl.addColorStop(.28, p.id === 'daily' ? '#e9f6fdee' : p.colors[1] + 'ee'); pl.addColorStop(1, p.id === 'daily' ? '#d3ecf8' : p.colors[1]); g.fillStyle = pl; g.fillRect(0, y - 50, PW, PH);
  g.fillStyle = dark; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; const words = p.name.replace(/ Pack$/, '').split(' '), lines = words.length > 1 && p.name.length > 9 ? [words[0], words.slice(1).join(' ')] : [words.join(' ')];
  let fs = lines.length > 1 ? 98 : 134; g.font = `italic 900 ${fs}px ${DISPLAY}`; while (Math.max(...lines.map(l => g.measureText(l).width)) > PW - 64) g.font = `italic 900 ${--fs}px ${DISPLAY}`;
  lines.forEach((l, i) => g.fillText(l, 32, PH - 82 - (lines.length - 1 - i) * fs * .84));
  // foil: creases catch light at random angles, then a broad vertical sheen
  g.globalCompositeOperation = 'soft-light';
  for (let i = 0; i < 46; i++) { const x = r() * PW, yy = CRIMP + r() * (PH - CRIMP * 2), l = 40 + r() * 190, a = (r() - .5) * 1.1 + (r() < .5 ? 0 : 1.5), wd = 6 + r() * 34, cs = Math.cos(a), sn = Math.sin(a); g.fillStyle = r() < .55 ? `rgba(255,255,255,${.12 + r() * .4})` : `rgba(0,0,0,${.1 + r() * .34})`; poly(g, [x, yy, x + cs * l * .5 - sn * wd * .5, yy + sn * l * .5 + cs * wd * .5, x + cs * l, yy + sn * l, x + cs * l * .5 + sn * wd * .1, yy + sn * l * .5 - cs * wd * .1]); g.fill(); }
  const sh = g.createLinearGradient(0, 0, PW, 0); for (const [o, a] of [[0, -.6], [.07, .55], [.16, .05], [.62, -.05], [.8, .4], [.88, .02], [1, -.75]]) sh.addColorStop(o, a < 0 ? `rgba(0,0,0,${-a})` : `rgba(255,255,255,${a})`); g.fillStyle = sh; g.fillRect(0, 0, PW, PH);
  g.globalCompositeOperation = 'source-over';
  for (const yy of [0, PH - CRIMP]) { g.fillStyle = 'rgba(8,10,14,.2)'; g.fillRect(0, yy, PW, CRIMP); for (let x = 0; x < PW; x += 9) { g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(x, yy, 3, CRIMP); g.fillStyle = 'rgba(0,0,0,.24)'; g.fillRect(x + 4, yy, 3, CRIMP); } g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, yy ? yy - 2 : CRIMP, PW, 2); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0, yy ? yy : CRIMP + 2, PW, 1.5); }
  return c;
}

// ---------------------------------------------------------------- medals
const METAL: Record<Medal, [string, string, string]> = { none: ['#3a434c', '#2a3138', '#77838e'], bronze: ['#e59a62', '#a9592a', '#5a2a10'], silver: ['#f2f6f9', '#a3b0bb', '#46525c'], gold: ['#ffe07a', '#e2a013', '#6b4300'] };
export const medal = (m: Medal) => { const [a, b, c] = METAL[m];
  return rawSvg(m === 'none' ? `<circle cx="12" cy="12" r="8.5" fill="none" stroke="${c}" stroke-width="1.6" stroke-dasharray="2.6 2.7"/>` : `<circle cx="12" cy="12" r="10.5" fill="${b}"/><circle cx="12" cy="12" r="8.4" fill="${a}"/><path d="M6.5 14.800l3.6-5.6 2.1 3.2 1.5-2.1 3.8 4.500z" fill="${c}"/>`, '0 0 24 24', 'medal'); };
export const metalColor = (m: Medal) => METAL[m][1];
