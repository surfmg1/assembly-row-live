// Geometry builder: growing typed arrays per ~60 m chunk, and "frames" that let a facade be written in (along, up, out) metres.
import * as THREE from 'three';
import { plainAt } from './terrain';

export interface Paint { r: number; g: number; b: number; l: number; em: number }
const tmpC = new THREE.Color();
/** Colour (sRGB hex) on a wall layer; em 0..1 is self light (LED strips, lamp lenses). */
export function paint(hex: number, l: number, em = 0): Paint { tmpC.setHex(hex); return { r: Math.sqrt(tmpC.r) * 255, g: Math.sqrt(tmpC.g) * 255, b: Math.sqrt(tmpC.b) * 255, l, em: em * 255 }; }

/** A facade plane: u runs to the right seen from the street, v is world height, w points out of the wall. */
export interface Frame { ox: number; oz: number; ux: number; uz: number; nx: number; nz: number; len: number; wash: number; shear?: (u: number) => number }
export function frame(side: 'N' | 'S' | 'E' | 'W', x0: number, x1: number, z0: number, z1: number, wash = 1): Frame {
  if (side === 'E') return { ox: x1, oz: z1, ux: 0, uz: -1, nx: 1, nz: 0, len: z1 - z0, wash };
  if (side === 'W') return { ox: x0, oz: z0, ux: 0, uz: 1, nx: -1, nz: 0, len: z1 - z0, wash };
  if (side === 'N') return { ox: x1, oz: z0, ux: -1, uz: 0, nx: 0, nz: -1, len: x1 - x0, wash };
  return { ox: x0, oz: z1, ux: 1, uz: 0, nx: 0, nz: 1, len: x1 - x0, wash };
}
export const gAt = (F: Frame, u: number) => plainAt(F.ox + F.ux * u + F.nx * 0.4, F.oz + F.uz * u + F.nz * 0.4);

class Geo {
  nv = 0; ni = 0; cap: number; pos: Float32Array; nor: Int8Array; idx: Uint32Array;
  constructor(cap: number) { this.cap = cap; this.pos = new Float32Array(cap * 3); this.nor = new Int8Array(cap * 4); this.idx = new Uint32Array(cap * 1.5 | 0); }
  grow(n: number) { if (this.nv + n <= this.cap) return; this.cap *= 2; const g = <T extends Float32Array | Int8Array | Uint8Array | Uint32Array>(a: T, len: number): T => { const b = new (a.constructor as any)(len); b.set(a); return b; }; this.pos = g(this.pos, this.cap * 3); this.nor = g(this.nor, this.cap * 4); this.idx = g(this.idx, this.cap * 1.5 | 0); this.more(g); }
  more(_g: <T extends Float32Array | Int8Array | Uint8Array | Uint32Array>(a: T, len: number) => T) { /* extra attributes */ }
  tris(k: number) { const v = this.nv; this.idx[this.ni++] = v; this.idx[this.ni++] = v + 1; this.idx[this.ni++] = v + 2; if (k === 4) { this.idx[this.ni++] = v; this.idx[this.ni++] = v + 2; this.idx[this.ni++] = v + 3; } }
  base(): THREE.BufferGeometry { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.pos.slice(0, this.nv * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.nor.slice(0, this.nv * 4), 4, true)); g.setIndex(new THREE.BufferAttribute(this.nv < 65536 ? new Uint16Array(this.idx.subarray(0, this.ni)) : this.idx.slice(0, this.ni), 1)); g.computeBoundingSphere(); return g; }
}
class WallGeo extends Geo {
  col = new Uint8Array(this.cap * 4); mat = new Uint8Array(this.cap * 4);
  more(g: any) { this.col = g(this.col, this.cap * 4); this.mat = g(this.mat, this.cap * 4); }
  build() { const g = this.base(); g.setAttribute('aCol', new THREE.BufferAttribute(this.col.slice(0, this.nv * 4), 4, true)); g.setAttribute('aMat', new THREE.BufferAttribute(this.mat.slice(0, this.nv * 4), 4, true)); return g; }
}
class GlassGeo extends Geo {
  uv = new Float32Array(this.cap * 4); k = new Uint8Array(this.cap * 4); f = new Uint8Array(this.cap * 4);
  more(g: any) { this.uv = g(this.uv, this.cap * 4); this.k = g(this.k, this.cap * 4); this.f = g(this.f, this.cap * 4); }
  build() { const g = this.base(), b = new THREE.InterleavedBuffer(this.uv.slice(0, this.nv * 4), 4); g.setAttribute('aUv', new THREE.InterleavedBufferAttribute(b, 2, 0)); g.setAttribute('aSz', new THREE.InterleavedBufferAttribute(b, 2, 2)); g.setAttribute('aK', new THREE.BufferAttribute(this.k.slice(0, this.nv * 4), 4, true)); g.setAttribute('aF', new THREE.BufferAttribute(this.f.slice(0, this.nv * 4), 4, true)); return g; }
}
export interface Chunk { wall: WallGeo; glass: GlassGeo }
export const FACE = { f: 1, t: 2, b: 4, l: 8, r: 16, all: 31, k: 32 };

export class Builder {
  chunks = new Map<string, Chunk>(); cur!: Chunk;
  bulbs: number[] = []; rails: number[] = []; signs: { p: number[]; uv: number[]; em: number }[] = []; wires: number[] = []; pools: { p: number[]; c: number[]; i: number[] } = { p: [], c: [], i: [] };
  constructor(public detail: number) { this.at(0, 0); }
  /** Choose the chunk later geometry goes to. Pass a name for special groups. */
  at(x: number, z: number, name?: string) { const k = name ?? (x < -170 ? 'strip' + (z < 20 ? 0 : 1) : String(Math.max(0, Math.min(8, Math.floor((z + 120) / 58))))); let c = this.chunks.get(k); if (!c) { c = { wall: new WallGeo(1 << 14), glass: new GlassGeo(1 << 11) }; this.chunks.set(k, c); } this.cur = c; }

  private v(F: Frame, u: number, v: number, w: number, nu: number, nv: number, nw: number, P: Paint, ao: number, gx: number) {
    const G = this.cur.wall, i = G.nv++, x = F.ox + u * F.ux + w * F.nx, z = F.oz + u * F.uz + w * F.nz; if (F.shear) v += F.shear(u);
    G.pos[i * 3] = x; G.pos[i * 3 + 1] = v; G.pos[i * 3 + 2] = z;
    G.nor[i * 4] = (nu * F.ux + nw * F.nx) * 127; G.nor[i * 4 + 1] = nv * 127; G.nor[i * 4 + 2] = (nu * F.uz + nw * F.nz) * 127;
    const o = i * 4; G.col[o] = P.r; G.col[o + 1] = P.g; G.col[o + 2] = P.b; G.col[o + 3] = ao * 255;
    const h = Math.max(0, v - plainAt(x, z)), g = F.wash * 0.42 * Math.exp(-h / 4.2) * (nv < -0.5 ? 1.3 : 1) + gx; G.mat[o] = P.l; G.mat[o + 1] = Math.min(255, g * 255); G.mat[o + 2] = P.em;
  }
  /** Any quad in frame coordinates, counter-clockwise from outside. */
  quad(F: Frame, a: [number, number, number], b: [number, number, number], c: [number, number, number], d: [number, number, number], n: [number, number, number], P: Paint, ao = 1, gx = 0, ao2 = ao, gx2 = gx) {
    const G = this.cur.wall; G.grow(4); G.tris(4);
    this.v(F, a[0], a[1], a[2], n[0], n[1], n[2], P, ao, gx); this.v(F, b[0], b[1], b[2], n[0], n[1], n[2], P, ao, gx); this.v(F, c[0], c[1], c[2], n[0], n[1], n[2], P, ao2, gx2); this.v(F, d[0], d[1], d[2], n[0], n[1], n[2], P, ao2, gx2);
  }
  /** Flat wall rectangle facing out. ao applies bottom, ao2 top. */
  rect(F: Frame, u0: number, u1: number, v0: number, v1: number, w: number, P: Paint, ao = 1, gx = 0, ao2 = ao, gx2 = gx) {
    if (u1 - u0 < 1e-3 || v1 - v0 < 1e-3) return; const G = this.cur.wall; G.grow(4); G.tris(4);
    this.v(F, u0, v0, w, 0, 0, 1, P, ao, gx); this.v(F, u1, v0, w, 0, 0, 1, P, ao, gx); this.v(F, u1, v1, w, 0, 0, 1, P, ao2, gx2); this.v(F, u0, v1, w, 0, 0, 1, P, ao2, gx2);
  }
  /** Side of an opening at u, from w0 (deep) to w1 (outer). dir +1 faces +u. */
  side(F: Frame, u: number, v0: number, v1: number, w0: number, w1: number, dir: number, P: Paint, aoIn = 0.55, gx = 0, aoOut = 1) {
    const G = this.cur.wall; G.grow(4); G.tris(4); const a = dir > 0 ? w1 : w0, b = dir > 0 ? w0 : w1, ao = dir > 0 ? aoOut : aoIn, bo = dir > 0 ? aoIn : aoOut;
    this.v(F, u, v0, a, dir, 0, 0, P, ao, gx); this.v(F, u, v0, b, dir, 0, 0, P, bo, gx); this.v(F, u, v1, b, dir, 0, 0, P, bo, gx); this.v(F, u, v1, a, dir, 0, 0, P, ao, gx);
  }
  /** Horizontal face at height v. up = 1 or -1. */
  flat(F: Frame, u0: number, u1: number, v: number, w0: number, w1: number, up: number, P: Paint, aoIn = 1, gx = 0, aoOut = aoIn) {
    const G = this.cur.wall; G.grow(4); G.tris(4);
    if (up > 0) { this.v(F, u0, v, w1, 0, 1, 0, P, aoOut, gx); this.v(F, u1, v, w1, 0, 1, 0, P, aoOut, gx); this.v(F, u1, v, w0, 0, 1, 0, P, aoIn, gx); this.v(F, u0, v, w0, 0, 1, 0, P, aoIn, gx); }
    else { this.v(F, u0, v, w0, 0, -1, 0, P, aoIn, gx); this.v(F, u1, v, w0, 0, -1, 0, P, aoIn, gx); this.v(F, u1, v, w1, 0, -1, 0, P, aoOut, gx); this.v(F, u0, v, w1, 0, -1, 0, P, aoOut, gx); }
  }
  box(F: Frame, u0: number, u1: number, v0: number, v1: number, w0: number, w1: number, P: Paint, faces = FACE.all, gx = 0, ao = 1) {
    if (faces & 1) this.rect(F, u0, u1, v0, v1, w1, P, ao, gx);
    if (faces & 2) this.flat(F, u0, u1, v1, w0, w1, 1, P, ao, gx);
    if (faces & 4) this.flat(F, u0, u1, v0, w0, w1, -1, P, ao * 0.6, gx, ao);
    if (faces & 8) this.side(F, u0, v0, v1, w0, w1, -1, P, ao * 0.7, gx, ao);
    if (faces & 16) this.side(F, u1, v0, v1, w0, w1, 1, P, ao * 0.7, gx, ao);
    if (faces & 32) { const G = this.cur.wall; G.grow(4); G.tris(4); this.v(F, u1, v0, w0, 0, 0, -1, P, ao, gx); this.v(F, u0, v0, w0, 0, 0, -1, P, ao, gx); this.v(F, u0, v1, w0, 0, 0, -1, P, ao, gx); this.v(F, u1, v1, w0, 0, 0, -1, P, ao, gx); }
  }
  /** World axis box. */
  wbox(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, P: Paint, faces = 63, wash = 0, gx = 0) { const F = WF; F.ox = x0; F.oz = z1; F.wash = wash; this.box(F, 0, x1 - x0, y0, y1, z0 - z1, 0, P, faces, gx); }
  /** A soft ridge of settled snow on a ledge, with a rounded lip hanging a little over the edge. */
  snow(F: Frame, u0: number, u1: number, v: number, w0: number, w1: number, h: number, ends = true, gx = 0) {
    const P = SNOW, e = Math.min(0.1, h * 0.6), a = w1 + e * 0.5, G = this.cur.wall; v -= 0.01;
    G.grow(8); G.tris(4);
    this.v(F, u0, v, w1, 0, -0.2, 0.98, P, 0.75, gx); this.v(F, u1, v, w1, 0, -0.2, 0.98, P, 0.75, gx); this.v(F, u1, v + h * 0.6, a, 0, 0.45, 0.89, P, 1, gx); this.v(F, u0, v + h * 0.6, a, 0, 0.45, 0.89, P, 1, gx);
    G.tris(4); this.v(F, u0, v + h * 0.6, a, 0, 0.45, 0.89, P, 1, gx); this.v(F, u1, v + h * 0.6, a, 0, 0.45, 0.89, P, 1, gx); this.v(F, u1, v + h, w1 - e, 0, 1, 0, P, 1, gx * 0.6); this.v(F, u0, v + h, w1 - e, 0, 1, 0, P, 1, gx * 0.6);
    if (w1 - e - w0 > 0.02) this.flat(F, u0, u1, v + h, w0, w1 - e, 1, P, 0.95, gx * 0.6, 1);
    if (ends) { this.side(F, u0, v, v + h * 0.8, w0, w1, -1, P, 1, gx); this.side(F, u1, v, v + h * 0.8, w0, w1, 1, P, 1, gx); }
  }
  glass(F: Frame, u0: number, u1: number, v0: number, v1: number, w: number, kind: number, seed: number, px: number, py: number, fr: Paint, sill: number) {
    const G = this.cur.glass, W = u1 - u0, H = v1 - v0; if (W < 0.05 || H < 0.05) return; G.grow(4); G.tris(4);
    for (let i = 0; i < 4; i++) { const u = i === 1 || i === 2 ? u1 : u0, v = i > 1 ? v1 : v0, n = G.nv++; G.pos[n * 3] = F.ox + u * F.ux + w * F.nx; G.pos[n * 3 + 1] = v + (F.shear ? F.shear(u) : 0); G.pos[n * 3 + 2] = F.oz + u * F.uz + w * F.nz; G.nor[n * 4] = F.nx * 127; G.nor[n * 4 + 2] = F.nz * 127;
      const o = n * 4; G.uv[o] = u - u0; G.uv[o + 1] = v - v0; G.uv[o + 2] = W; G.uv[o + 3] = H; G.k[o] = kind; G.k[o + 1] = seed & 255; G.k[o + 2] = px; G.k[o + 3] = py; G.f[o] = fr.r; G.f[o + 1] = fr.g; G.f[o + 2] = fr.b; G.f[o + 3] = Math.min(255, Math.max(0, sill * 63.75)); }
  }
  /** Window bars standing proud of the glass. */
  bars(F: Frame, u0: number, u1: number, v0: number, v1: number, w: number, px: number, py: number, P: Paint, d = 0.06, t = 0.05, gx = 0) {
    this.box(F, u0, u0 + t, v0, v1, w, w + d, P, 17, gx); this.box(F, u1 - t, u1, v0, v1, w, w + d, P, 9, gx); this.box(F, u0 + t, u1 - t, v1 - t, v1, w, w + d, P, 5, gx); this.box(F, u0 + t, u1 - t, v0, v0 + t, w, w + d, P, 3, gx);
    for (let i = 1; i < px; i++) { const u = u0 + (u1 - u0) * i / px; this.box(F, u - t * 0.6, u + t * 0.6, v0 + t, v1 - t, w, w + d, P, 25, gx); }
    for (let i = 1; i < py; i++) { const v = v0 + (v1 - v0) * i / py; this.box(F, u0 + t, u1 - t, v - t * 0.6, v + t * 0.6, w, w + d * 0.8, P, 7, gx); }
  }
  bulb(x: number, y: number, z: number, r: number, g: number, b: number, size = 0.16, phase = 0, mode = 0, speed = 0) { this.bulbs.push(x, y, z, r, g, b, size, phase, mode, speed); }
  fbulb(F: Frame, u: number, v: number, w: number, r: number, g: number, b: number, size = 0.16, phase = 0, mode = 0) { this.bulbs.push(F.ox + u * F.ux + w * F.nx, v, F.oz + u * F.uz + w * F.nz, r, g, b, size, phase, mode, 0); }
  /** Railing panel: vertical quad between two points in frame space. */
  rail(F: Frame, u0: number, w0: number, u1: number, w1: number, v: number, h: number) { this.rails.push(F.ox + u0 * F.ux + w0 * F.nx, F.oz + u0 * F.uz + w0 * F.nz, F.ox + u1 * F.ux + w1 * F.nx, F.oz + u1 * F.uz + w1 * F.nz, v, h); }
  /** Sign quad centred at (u,v), w out. turn: 0 flat on the wall, 1 / -1 perpendicular facing +u / -u. */
  sign(F: Frame, u: number, v: number, w: number, W: number, H: number, uv: number[], em = 1, turn = 0) {
    let tx = F.ux, tz = F.uz, nx = F.nx, nz = F.nz; if (turn) { nx = F.ux * turn; nz = F.uz * turn; tx = nz; tz = -nx; }
    const cx = F.ox + u * F.ux + w * F.nx, cz = F.oz + u * F.uz + w * F.nz; this.signs.push({ p: [cx, v, cz, tx * W / 2, tz * W / 2, H / 2, nx, nz], uv, em });
  }
}
const WF: Frame = { ox: 0, oz: 0, ux: 1, uz: 0, nx: 0, nz: 1, len: 1, wash: 0 };
export const SNOW = paint(0xe9eef6, 7);

/* ------------------------------------------------ signs ------------------------------------------------ */
const SANS = '"Helvetica Neue", Helvetica, Arial, "Liberation Sans", sans-serif', COND = '"Arial Narrow", "Roboto Condensed", "Helvetica Neue", "Liberation Sans Narrow", Arial, sans-serif', SERIF = 'Didot, "Bodoni 72", "Playfair Display", Georgia, "Liberation Serif", serif', SLAB = 'Rockwell, "Roboto Slab", Georgia, "DejaVu Serif", serif';
export const FONTS = { sans: `700 % ${SANS}`, black: `900 % ${SANS}`, light: `400 % ${SANS}`, cond: `700 % ${COND}`, serif: `600 % ${SERIF}`, italic: `italic 600 % ${SERIF}`, slab: `800 % ${SLAB}` };
export interface SignStyle { font?: keyof typeof FONTS; col?: string; bg?: string; glow?: string; track?: number; px?: number; edge?: string; sx?: number; lines?: string[]; pad?: number }
interface SignCell { uv: number[]; aspect: number; w: number; h: number; draw: (c: CanvasRenderingContext2D) => void }
/** One 2048 atlas for every sign, packed tallest first once all signs are known. Backed boards have `bg`; without it letters float on the wall with a halo. */
export class SignAtlas {
  private m = document.createElement('canvas').getContext('2d')!; map = new Map<string, SignCell>();
  custom(key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) { let e = this.map.get(key); if (!e) { e = { uv: [0, 0, 1, 1], aspect: w / h, w, h, draw }; this.map.set(key, e); } return e; }
  text(text: string, s: SignStyle = {}) {
    const px = s.px ?? 56, tr = (s.track ?? 0.06) * px, sx = s.sx ?? 1, c = this.m, lines = s.lines ?? [text], font = FONTS[s.font ?? 'sans'].replace('%', px + 'px'); c.font = font;
    const wid = (t: string) => { let w = 0; for (const ch of t) w += c.measureText(ch).width * sx + tr; return w - tr; }, W = Math.max(...lines.map(wid)), pad = (s.pad ?? (s.bg ? 0.42 : 0.3)) * px, lh = px * 1.12, w = W + pad * 2, h = lh * lines.length - lh + px * 0.78 + pad * 1.6;
    return this.custom(text + JSON.stringify(s), w, h, g => {
      if (s.bg) { g.fillStyle = s.bg; g.fillRect(0, 0, w, h); if (s.edge) { g.strokeStyle = s.edge; g.lineWidth = Math.max(2, px * 0.06); g.strokeRect(g.lineWidth, g.lineWidth, w - g.lineWidth * 2, h - g.lineWidth * 2); } }
      c.font = g.font = font; g.textBaseline = 'alphabetic';
      const put = (dx: number, dy: number, fn: (t: string) => void) => lines.forEach((t, i) => { let x = (w - wid(t)) / 2; for (const ch of t) { g.save(); g.translate(x + dx, pad * 0.8 + px * 0.75 + i * lh + dy); g.scale(sx, 1); fn(ch); g.restore(); x += c.measureText(ch).width * sx + tr; } });
      if (!s.bg) { g.shadowColor = s.glow ?? s.col ?? '#fff'; g.shadowBlur = px * 0.3; g.fillStyle = 'rgba(0,0,0,.35)'; put(0, 0, t => g.fillText(t, 0, 0)); g.shadowBlur = 0; g.fillStyle = '#0b0b0c'; put(px * 0.035, px * 0.05, t => g.fillText(t, 0, 0)); }
      g.fillStyle = s.col ?? '#fff'; put(0, 0, t => g.fillText(t, 0, 0));
    });
  }
  texture() {
    const S = 2048, cells = [...this.map.values()], tall = cells.filter(e => e.h > 500), rest = cells.filter(e => e.h <= 500).sort((a, b) => b.h - a.h); let k = 1.15, spots: [number, number][] = [];
    for (; k > 0.3; k *= 0.95) { let tx = S, th = 0; const ts = tall.map(e => { tx -= Math.ceil(e.w * k) + 4; th = Math.max(th, e.h * k); return [tx, 2] as [number, number]; }); let x = 2, y = 2, row = 0; spots = rest.map(e => { const w = Math.ceil(e.w * k) + 4, h = Math.ceil(e.h * k) + 4; if (x + w > (y < th + 6 ? tx : S)) { x = 2; y += row; row = 0; } const p: [number, number] = [x, y]; x += w; row = Math.max(row, h); return p; }).concat(ts); if (y + row <= S) break; }
    const cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d')!; [...rest, ...tall].forEach((e, i) => { const [x, y] = spots[i], w = e.w * k, h = e.h * k; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); g.scale(k, k); e.draw(g); g.restore(); e.uv.splice(0, 4, x / S, 1 - (y + h) / S, (x + w) / S, 1 - y / S); });
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  }
}
