// Facade materials: one array-textured wall material (brick, panel, stone, siding...), one interior-mapped glass material,
// signs, railings, light pools and bulbs. Everything is painted or computed at startup; no files, no lights.
import * as THREE from 'three';
import type { TimeOfDay } from './types';
import { applySnow } from './snow';

export type Quality = 'high' | 'medium' | 'low';
/** Wall layers in the array texture. */
export const L = { brick: 0, roman: 1, panel: 2, stone: 3, rib: 4, plain: 5, wood: 6, snow: 7, lap: 8 } as const;
/** Room kinds for the glass shader. Shops use K.shop + theme (0..7). */
export const K = { apt: 0, office: 1, lobby: 2, cinema: 3, garage: 4, dark: 5, shop: 8 } as const;
export const THEME = { clothes: 0, shoes: 1, cafe: 2, bar: 3, toys: 4, beauty: 5, dining: 6, sport: 7 } as const;
/** I-93: deck height above the river plain and grade, shared by the mesh and the moving lights. */
export const I93 = { x0: -286, x1: -263, y: 11, z0: -168, slope: 74.4 / 468, from: -620, to: 720 };

export const U = {
  uTime: { value: 0 }, uGlow: { value: 1 }, uLit: { value: new THREE.Vector4(0.55, 0.55, 1, 1) }, uDay: { value: 0.25 }, uShop: { value: 1 },
  uSign: { value: 1.6 }, uBulb: { value: 1 }, uPool: { value: 1 }, uWarm: { value: new THREE.Color(1, 0.6, 0.3) }, uWin: { value: 1 }, uPx: { value: 600 },
};
export function setFacadeTime(t: TimeOfDay) {
  const v = t === 'dusk' ? [1, .56, .6, .2, 1.35, 1.5, 1, 1, 1] : t === 'night' ? [1.1, .42, .45, .015, 1.15, 1.6, 1.1, 1.05, 1.1] : [0.03, .1, .3, 1, .5, .3, .22, 0, .12];
  U.uGlow.value = v[0]; U.uLit.value.set(v[1], v[2], 1, 1); U.uDay.value = v[3]; U.uShop.value = v[4]; U.uSign.value = v[5]; U.uBulb.value = v[6]; U.uPool.value = v[7]; U.uWin.value = v[8];
}

export function rng(seed: number) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const h2 = (a: number, b: number) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

/** RG = normal xy, B = brightness / 2, A = mortar or joint mask. */
function layerTexture(size: number): THREE.DataArrayTexture {
  const N = size, NL = 9, out = new Uint8Array(N * N * 4 * NL), H = new Float32Array(N * N), noise = new Float32Array(N * N);
  for (let o = 0; o < 4; o++) { // tileable value noise, 4 octaves
    const c = 8 << o, g = new Float32Array(c * c), a = 0.5 / (1 << o), r = rng(77 + o); for (let i = 0; i < c * c; i++) g[i] = r();
    for (let y = 0; y < N; y++) { const fy = y / N * c, y0 = fy | 0, y1 = (y0 + 1) % c; let ty = fy - y0; ty = ty * ty * (3 - 2 * ty);
      for (let x = 0; x < N; x++) { const fx = x / N * c, x0 = fx | 0, x1 = (x0 + 1) % c; let tx = fx - x0; tx = tx * tx * (3 - 2 * tx);
        noise[y * N + x] += a * ((g[y0 * c + x0] * (1 - tx) + g[y0 * c + x1] * tx) * (1 - ty) + (g[y1 * c + x0] * (1 - tx) + g[y1 * c + x1] * tx) * ty); } }
  }
  const speck = rng(5), sp = new Float32Array(N * N); for (let i = 0; i < N * N; i++) sp[i] = speck();
  const bond = (cols: number, rows: number, joint: number, shift: number, vary: number, strength: number, li: number, layer: (x: number, y: number, id: number, i: number) => number) => {
    const base = li * N * N * 4, ids = new Float32Array((cols + 1) * rows); for (let r = 0; r < rows; r++) for (let c = 0; c <= cols; c++) ids[r * (cols + 1) + c] = h2(c + 3.1 + li * 17, r + 1.7);
    for (let y = 0; y < N; y++) { const fy = y / N * rows, r = fy | 0, dy = Math.min(fy - r, 1 - fy + r) / rows, off = (r % 2) * shift;
      for (let x = 0; x < N; x++) { const i = y * N + x, fx = x / N * cols + off, c0 = Math.floor(fx), dx = Math.min(fx - c0, 1 - fx + c0) / cols, id = ids[r * (cols + 1) + c0 % cols];
        const m = joint < 0.1 ? 1 : Math.min(1, Math.max(0, Math.min(dx, dy) * 512 / joint - 0.5 + (noise[i] - 0.5) * 0.7)); H[i] = m * strength + layer(x / N, y / N, id, i);
        out[base + i * 4 + 2] = Math.min(255, 127 * (1 + (id - 0.5) * vary + (noise[i] - 0.48) * 0.5 + (sp[i] - 0.5) * 0.12)); out[base + i * 4 + 3] = 255 * (1 - m); } }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, dx = H[y * N + (x + 1) % N] - H[y * N + (x + N - 1) % N], dy = H[((y + 1) % N) * N + x] - H[((y + N - 1) % N) * N + x];
      out[base + i * 4] = Math.max(0, Math.min(255, 128 - dx * 90)); out[base + i * 4 + 1] = Math.max(0, Math.min(255, 128 - dy * 90)); }
  };
  bond(8, 24, 3.2, 0.5, 0.62, 0.9, L.brick, (_x, _y, id, i) => noise[i] * 0.7 + sp[i] * 0.12 + id * 0.25);
  bond(4, 24, 2.4, 0.5, 0.34, 0.8, L.roman, (_x, _y, id, i) => noise[i] * 0.6 + sp[i] * 0.1 + id * 0.3);
  bond(2, 2, 2.2, 0, 0.1, 1.1, L.panel, (_x, _y, id) => id * 0.02);
  bond(3, 6, 2.6, 0.5, 0.22, 1, L.stone, (_x, _y, id, i) => noise[i] * 0.5 + sp[i] * 0.1 + id * 0.1);
  bond(1, 1, 0, 0, 0, 0, L.rib, x => Math.min(1, Math.max(0, Math.abs((x * 8) % 1 - 0.5) * 5 - 0.7)) * 1.6);
  bond(1, 1, 0, 0, 0, 0, L.plain, (_x, _y, _id, i) => noise[i] * 0.5 + sp[i] * 0.05);
  bond(8, 1, 2.5, 0, 0.5, 1.1, L.wood, (_x, y, id, i) => noise[(i + (id * 97 | 0) * N) % (N * N)] * 0.3 + Math.sin(y * 12.566 + noise[i] * 9 + id * 40) * 0.05);
  bond(1, 1, 0, 0, 0, 0, L.snow, (_x, _y, _id, i) => noise[i] * 2.4 + sp[i] * 0.1);
  bond(1, 1, 0, 0, 0, 0, L.lap, (_x, y) => { const f = (y * 8) % 1; return f * 1.6 * (f < 0.94 ? 1 : (1 - f) / 0.06); });
  const t = new THREE.DataArrayTexture(out, N, N, NL); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}

/** Walls. Attributes: aCol (sqrt colour, ao), aMat (layer, warm glow, self light, -). UVs come from world position. */
export function wallMaterial(q: Quality): THREE.MeshStandardMaterial {
  const tex = { value: layerTexture(q === 'high' ? 512 : 256) }, mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, metalness: 0 });
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uLayers: tex, uGlow: U.uGlow, uWarm: U.uWarm, uSign: U.uSign });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 aCol; attribute vec4 aMat; varying vec4 vC; varying vec3 vWp; varying vec3 vWn; varying vec2 vGl; flat varying float vLay;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vC = vec4(aCol.rgb*aCol.rgb, aCol.a); vLay = floor(aMat.x*255.+.5); vGl = aMat.yz; vWp = position; vWn = normal;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
precision highp sampler2DArray; uniform sampler2DArray uLayers; uniform float uGlow,uSign; uniform vec3 uWarm;
varying vec4 vC; varying vec3 vWp; varying vec3 vWn; varying vec2 vGl; flat varying float vLay;
const float SCL[9] = float[9](.625,.625,.4167,.4167,1.0,.4,.7,.22,1.0);
const float ROU[9] = float[9](.88,.86,.42,.8,.45,.82,.62,.9,.55);
const float NST[9] = float[9](.9,.8,.5,.7,.9,.35,.7,.5,.9);`)
      .replace('#include <map_fragment>', `
int li = int(vLay); vec3 wn = normalize(vWn), tw, bw; vec2 wuv;
if (abs(wn.y) > .7) { tw = vec3(1,0,0); bw = vec3(0,0,-1); wuv = vWp.xz*vec2(1.,-1.); } else { tw = normalize(vec3(wn.z,0.,-wn.x)); bw = cross(wn,tw); wuv = vec2(dot(vWp,tw), vWp.y); }
vec4 ly = texture(uLayers, vec3(wuv*SCL[li], vLay)); float big = texture(uLayers, vec3(wuv*.031+.37, 5.)).b*2.;
vec2 nt = (ly.rg*2.-1.+.004)*NST[li]; vec3 gNw = normalize(wn + tw*nt.x + bw*nt.y);
vec3 wc = vC.rgb*ly.b*2.*mix(1.,big,li==2?.16:.42);
wc = li < 2 ? mix(wc, vec3(.36,.33,.3)*(.35+dot(vC.rgb,vec3(.8))), ly.a*.75) : wc*(1.-ly.a*.6);
diffuseColor.rgb = wc*mix(1.,vC.a,.85);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(ROU[li] + (.5-ly.b)*.4, .2, 1.);')
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix*vec4(gNw,0.)).xyz);')
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
totalEmissiveRadiance += diffuseColor.rgb*uWarm*(vGl.x*2.2*uGlow) + vC.rgb*vGl.y*4.*uSign;`)
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectSpecular *= vC.a*vC.a; reflectedLight.indirectDiffuse *= .35+.65*vC.a;');
  };
  mat.customProgramCacheKey = () => 'cityWall';
  return applySnow(mat, 0.96, 0.22);
}

/* ------------------------------------------------ interiors ------------------------------------------------ */
const CW = 512, CH = 256;
function interiorAtlas(): THREE.CanvasTexture {
  const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 2048; const c = cv.getContext('2d')!, r = rng(42);
  const R = (x: number, y: number, w: number, h: number, f: string) => { c.fillStyle = f; c.fillRect(x, y, w, h); };
  const pick = (a: string[]) => a[r() * a.length | 0];
  const cloth = ['#b8433a', '#2e4a6b', '#d9d2c4', '#1f2227', '#5d6f52', '#c99a4b', '#7a5a78', '#e7e4de', '#8a8f96', '#34302c'];
  const cell = (n: number, f: () => void) => { c.save(); c.beginPath(); c.rect((n % 4) * CW, (n >> 2) * CH, CW, CH); c.clip(); c.translate((n % 4) * CW, (n >> 2) * CH); f(); c.restore(); };
  const wall = (a: string, b: string) => { const g = c.createLinearGradient(0, 0, 0, CH); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, 0, CW, CH); };
  const pend = (x: number, y: number, s = 9) => { R(x - 1, 0, 2, y, '#221c18'); const g = c.createRadialGradient(x, y, 1, x, y, s * 4); g.addColorStop(0, 'rgba(255,236,190,1)'); g.addColorStop(.22, 'rgba(255,214,140,.75)'); g.addColorStop(1, 'rgba(255,190,110,0)'); c.fillStyle = g; c.fillRect(x - s * 4, y - s * 4, s * 8, s * 8); };
  const person = (x: number, base: number, h: number, col = pick(cloth), skin = pick(['#c99877', '#8a5a3c', '#e2b896', '#6b4530'])) => {
    const w = h * .26, leg = pick(['#1d2026', '#2b3548', '#3a342e']); R(x - w * .36, base - h * .48, w * .3, h * .48, leg); R(x + w * .06, base - h * .48, w * .3, h * .48, leg);
    c.fillStyle = col; c.beginPath(); c.roundRect(x - w / 2, base - h * .86, w, h * .42, w * .28); c.fill(); R(x - w * .64, base - h * .82, w * .2, h * .34, col); R(x + w * .44, base - h * .82, w * .2, h * .34, col);
    c.fillStyle = skin; c.beginPath(); c.arc(x, base - h * .93, h * .068, 0, 7); c.fill(); c.fillStyle = pick(['#1c1512', '#3b2618', '#7a5a30', '#b8433a']); c.beginPath(); c.arc(x, base - h * .95, h * .07, 3.0, 6.4); c.fill(); };
  const rack = (x: number, y: number, w: number, h: number) => { R(x, y, w, 3, '#8c8c8c'); for (let i = 0; i < w - 6; i += 7 + r() * 5) { const l = h * (.55 + r() * .35); R(x + 3 + i, y + 3, 9, l, pick(cloth)); R(x + 3 + i, y + 3, 2, l, 'rgba(0,0,0,.25)'); } };
  const shelf = (x: number, y: number, w: number, rows: number, dy: number, item: (x: number, y: number) => number) => { for (let k = 0; k < rows; k++) { const yy = y + dy * (k + 1); R(x, yy - dy + 3, w, dy, 'rgba(255,240,210,.12)'); R(x, yy, w, 4, '#6d5236'); for (let i = 4; i < w - 12;) i += item(x + i, yy) + 2 + r() * 5; } };
  const glow = (x: number, y: number, s: number) => { const g = c.createRadialGradient(x, y, 4, x, y, s); g.addColorStop(0, '#fff2cc'); g.addColorStop(.4, 'rgba(255,214,140,.5)'); g.addColorStop(1, 'rgba(255,214,140,0)'); c.fillStyle = g; c.fillRect(x - s, y - s, s * 2, s * 2); };
  // --- back walls 0..15
  cell(0, () => { wall('#efe6d6', '#c8b89c'); rack(20, 60, 150, 90); rack(190, 60, 130, 90); rack(345, 60, 150, 90); shelf(20, 160, 480, 2, 34, (x, y) => { const w = 18 + r() * 8, n = 2 + r() * 3 | 0; for (let i = 0; i < n; i++) R(x, y - 6 * (i + 1), w, 5, pick(cloth)); return w; }); R(196, 14, 120, 30, '#2a2521'); });
  cell(1, () => { wall('#f3f1ec', '#cfcac0'); shelf(18, 20, 476, 6, 36, (x, y) => { c.fillStyle = pick(['#d8432f', '#f2f2f2', '#26303c', '#e8a13a', '#3f7fb5', '#4c4c4c', '#7fb069']); c.beginPath(); c.ellipse(x + 10, y - 5, 11, 5, 0, 0, 7); c.fill(); R(x, y - 3, 22, 3, '#fff'); return 24; }); });
  cell(2, () => { wall('#5c4031', '#3f2b20'); for (let i = 0; i < 3; i++) { R(60 + i * 135, 22, 120, 64, '#171513'); for (let k = 0; k < 6; k++) { R(70 + i * 135, 32 + k * 9, 50 + r() * 30, 3, '#e9dcc0'); R(160 + i * 135, 32 + k * 9, 12, 3, '#d8a048'); } } R(20, 150, 472, 106, '#8a5f3c'); R(20, 146, 472, 8, '#e8dfcf'); R(40, 108, 130, 40, '#ffe9bd'); for (let i = 0; i < 14; i++) R(46 + i * 9, 124 + (i % 2) * 11, 7, 7, pick(['#c98a45', '#a3602a', '#e8c07a'])); R(330, 100, 70, 46, '#b9bcc0'); R(345, 112, 40, 8, '#33363a'); person(240, 200, 118, '#1f2a24'); person(430, 200, 112, '#1f2a24'); pend(110, 96); pend(230, 92); pend(350, 96); pend(460, 92); });
  cell(3, () => { wall('#3a2219', '#241410'); R(40, 24, 432, 120, '#ffb35c'); for (let k = 0; k < 3; k++) { R(40, 60 + k * 40, 432, 4, '#2b1a10'); for (let x = 46; x < 462; x += 9 + r() * 4) { const h = 20 + r() * 12; R(x, 60 + k * 40 - h, 6, h, pick(['#3c5a2a', '#7a2f16', '#d8b56a', '#e9e2d0', '#1e3b45'])); } } R(10, 168, 492, 88, '#5a3520'); R(10, 162, 492, 8, '#c9a06a'); person(180, 210, 124, '#e8e4da'); pend(90, 70, 7); pend(256, 70, 7); pend(420, 70, 7); });
  cell(4, () => { wall('#f7d64a', '#e8b52c'); for (let i = 0; i < 90; i++) { const w = 18 + (r() * 4 | 0) * 9; R((r() * 54 | 0) * 9, (r() * 11 | 0) * 14, w, 13, pick(['#d8352a', '#1f64b4', '#f2f2ee', '#2f9a4a', '#f2b01e', '#e8742a'])); } shelf(10, 150, 490, 3, 32, (x, y) => { const w = 14 + r() * 14, h = 16 + r() * 10; R(x, y - h, w, h, pick(['#d8352a', '#1f64b4', '#2f9a4a', '#ffffff', '#7a3fa0'])); R(x + 2, y - h + 3, w - 4, 5, '#ffe36a'); return w; }); });
  cell(5, () => { wall('#fbf4ee', '#e6d5c8'); for (let i = 0; i < 6; i++) { const x = 18 + i * 82; R(x, 30, 66, 170, '#fffaf0'); for (let k = 0; k < 4; k++) { R(x, 68 + k * 42, 66, 3, '#c7a78c'); for (let j = 0; j < 6; j++) { const h = 10 + r() * 16; R(x + 5 + j * 10, 68 + k * 42 - h, 7, h, pick(['#d88fa0', '#2d2a2a', '#e8c9a0', '#9fc3c0', '#b8433a'])); } } } R(0, 214, 512, 42, '#b99a82'); });
  cell(6, () => { wall('#7a3b28', '#55281b'); for (let y = 0; y < 180; y += 10) for (let x = (y / 10 % 2) * 12; x < 512; x += 24) R(x, y, 23, 9, `rgba(${150 + r() * 50 | 0},${80 + r() * 30 | 0},${55 + r() * 20 | 0},.45)`); R(60, 50, 90, 64, '#1c1a18'); R(66, 56, 78, 52, '#c9a86a'); R(330, 44, 120, 70, '#1c1a18'); R(337, 51, 106, 56, '#46707a'); R(0, 178, 512, 78, '#3d1613'); for (let i = 0; i < 8; i++) R(i * 64, 178, 3, 78, '#250c0a'); pend(110, 84); pend(256, 76); pend(400, 84); });
  cell(7, () => { wall('#dfe6ea', '#b4bfc6'); R(0, 0, 512, 46, '#17191c'); for (let i = 0; i < 5; i++) rack(14 + i * 100, 64, 84, 80); shelf(14, 160, 484, 2, 36, (x, y) => { R(x, y - 20, 26, 20, pick(['#d8432f', '#202428', '#f0f0f0', '#2f7fc0'])); return 27; }); });
  cell(8, () => { wall('#d9c9ae', '#b79f7e'); R(60, 50, 110, 74, '#3a2c20'); R(66, 56, 98, 62, '#7d9aa0'); R(90, 84, 60, 28, '#c98f56'); R(340, 40, 120, 180, '#6e4c30'); for (let k = 0; k < 5; k++) for (let x = 346; x < 452; x += 8) R(x, 48 + k * 34, 6, 26 - r() * 8, pick(cloth)); R(40, 170, 200, 60, '#64707c'); R(40, 150, 200, 26, '#73808d'); });
  cell(9, () => { wall('#ece4d6', '#cdbfa8'); for (let i = 0; i < 7; i++) { R(20 + i * 68, 24, 64, 66, i === 3 ? '#a5a9ac' : '#f6f2ea'); R(78 + i * 68, 60, 3, 18, '#777'); } R(20, 92, 480, 44, '#b9c6c4'); R(12, 140, 490, 9, '#4a4642'); R(20, 149, 480, 107, '#e3dccf'); R(360, 24, 70, 232, '#c4c8cb'); R(200, 112, 40, 28, '#33363a'); pend(150, 90, 7); pend(300, 90, 7); });
  cell(10, () => { wall('#c5b3a2', '#a58f7c'); R(140, 110, 230, 90, '#5c4634'); R(130, 170, 250, 70, '#e8e2d6'); R(150, 156, 80, 24, '#fff'); R(280, 156, 80, 24, '#fff'); R(180, 34, 150, 52, '#2a2624'); R(186, 40, 138, 40, '#cfa67a'); R(60, 150, 50, 70, '#6e4c30'); glow(85, 130, 60); });
  cell(11, () => { wall('#e9edf0', '#c9d0d5'); R(20, 40, 210, 190, 'rgba(120,160,170,.45)'); for (let i = 0; i < 5; i++) R(20 + i * 52, 40, 3, 190, '#4a4f55'); R(60, 80, 90, 50, '#16222c'); R(66, 86, 78, 38, '#5fa7c9'); R(280, 60, 100, 60, '#f8f8f8'); for (let k = 0; k < 5; k++) R(290, 70 + k * 9, 30 + r() * 50, 3, pick(['#3b7fb5', '#c0503a', '#555'])); R(420, 30, 70, 226, '#8c6c4c'); });
  cell(12, () => { wall('#8c6846', '#6b4c30'); for (let x = 0; x < 512; x += 12) R(x, 0, 2, 256, 'rgba(30,18,8,.35)'); R(150, 160, 220, 96, '#efe9df'); R(150, 154, 220, 8, '#33302c'); R(190, 50, 140, 60, '#e8d6b0'); R(30, 60, 80, 110, '#3c5058'); person(260, 200, 110, '#26303c'); pend(200, 120, 8); pend(320, 120, 8); });
  cell(13, () => { wall('#6b0f12', '#3b070a'); for (let x = 0; x < 512; x += 16) { const g = c.createLinearGradient(x, 0, x + 16, 0); g.addColorStop(0, '#4a080a'); g.addColorStop(.5, '#b01c1e'); g.addColorStop(1, '#4a080a'); c.fillStyle = g; c.fillRect(x, 0, 16, 130); } for (let i = 0; i < 5; i++) { R(24 + i * 98, 60, 64, 100, '#ffe9b0'); R(29 + i * 98, 65, 54, 90, pick(['#1f3f6b', '#7a2f5a', '#2f6b4a', '#c9672a', '#222'])); c.fillStyle = pick(['#ffd76a', '#9fd8e8', '#f0f0f0']); c.beginPath(); c.arc(56 + i * 98, 100, 16, 0, 7); c.fill(); } R(0, 190, 512, 66, '#2a1a10'); R(0, 184, 512, 8, '#ffcf7a'); });
  cell(14, () => { wall('#9a9c98', '#6f716e'); for (let i = 0; i < 4; i++) R(60 + i * 128, 0, 22, 256, '#b4b6b0'); R(0, 0, 512, 30, '#c9cbc4'); });
  cell(15, () => { wall('#7e8f96', '#5f6e74'); R(170, 90, 180, 100, '#0c1016'); const g = c.createLinearGradient(170, 90, 350, 190); g.addColorStop(0, '#5fa7ff'); g.addColorStop(.5, '#bfe2ff'); g.addColorStop(1, '#4a6fd0'); c.fillStyle = g; c.fillRect(176, 96, 168, 88); R(140, 200, 240, 40, '#4a3626'); });
  // --- cut-outs 16..31 (alpha), drawn part-way into the room for parallax
  cell(16, () => { for (const [x, w] of [[30, 110], [330, 120]]) { rack(x, 140, w, 90); R(x + 2, 140, 3, 116, '#777'); R(x + w - 4, 140, 3, 116, '#777'); } person(210, 256, 168); person(258, 256, 158); person(476, 256, 150); });
  cell(17, () => { for (const x of [70, 180, 330, 440]) { const col = pick(cloth), h = 176; R(x - 15, 256 - h * .5, 11, h * .5, '#2b2d33'); R(x + 4, 256 - h * .5, 11, h * .5, '#2b2d33'); c.fillStyle = col; c.beginPath(); c.moveTo(x - 24, 256 - h * .84); c.lineTo(x + 24, 256 - h * .84); c.lineTo(x + 20, 256 - h * .42); c.lineTo(x - 20, 256 - h * .42); c.fill(); R(x - 32, 256 - h * .82, 9, h * .4, col); R(x + 23, 256 - h * .82, 9, h * .4, col); c.fillStyle = '#e9e4da'; c.beginPath(); c.ellipse(x, 256 - h * .94, 10, 13, 0, 0, 7); c.fill(); R(x - 14, 256 - h * .86, 28, 7, pick(cloth)); } });
  const table = (x: number, y: number, w: number) => { R(x - w / 2, y, w, 5, '#7a5636'); R(x - 2, y + 5, 4, 256 - y, '#22201e'); R(x - 6, y - 9, 7, 9, '#f4efe6'); };
  cell(18, () => { person(70, 262, 128); table(105, 196, 60); person(140, 262, 122); person(300, 262, 126); table(336, 196, 60); person(372, 262, 130); person(465, 256, 170); });
  cell(19, () => { for (let i = 0; i < 5; i++) { const x = 60 + i * 98; R(x - 14, 186, 28, 6, '#2a1c14'); R(x - 2, 192, 4, 64, '#555'); if (i !== 2) person(x, 246, 134); } });
  cell(20, () => { for (let i = 0; i < 26; i++) R(20 + (r() * 26 | 0) * 18, 256 - 16 * (1 + (r() * 5 | 0)), 17, 15, pick(['#d8352a', '#1f64b4', '#f2b01e', '#2f9a4a', '#f2f2ee'])); person(230, 256, 108, '#e8742a'); person(270, 256, 164); person(410, 256, 100, '#2f9a4a'); });
  cell(21, () => { for (const x of [90, 256, 420]) { R(x - 56, 196, 112, 7, '#e8ddca'); R(x - 48, 203, 96, 53, '#8c7358'); for (let i = 0; i < 5; i++) { const h = 12 + r() * 26; R(x - 48 + i * 20, 196 - h, 15, h, pick(cloth)); } } });
  cell(22, () => { person(60, 266, 124); table(98, 194, 64); person(136, 266, 124); pend(98, 90, 6); person(330, 266, 126); table(370, 194, 66); person(410, 266, 122); pend(370, 90, 6); person(235, 256, 168, '#f0ece2'); });
  cell(23, () => { for (const x of [80, 200, 420]) { R(x - 40, 236, 80, 14, '#22252a'); R(x + 30, 150, 6, 90, '#444a52'); R(x + 14, 140, 26, 16, '#59b7d8'); person(x - 8, 238, 150, pick(['#d8432f', '#2f7fc0', '#7fb069'])); } });
  cell(24, () => { c.fillStyle = '#4e5a66'; c.beginPath(); c.roundRect(60, 176, 220, 80, 14); c.fill(); c.fillStyle = '#5d6b78'; c.beginPath(); c.roundRect(70, 156, 200, 50, 12); c.fill(); R(90, 170, 40, 30, '#c98f56'); R(400, 210, 30, 46, '#b86a46'); for (let i = 0; i < 14; i++) { c.fillStyle = pick(['#3f5e3a', '#2f4a30', '#55744a']); c.beginPath(); c.ellipse(415 + (r() - .5) * 60, 170 + (r() - .5) * 90, 9, 26, (r() - .5) * 2, 0, 7); c.fill(); } });
  cell(25, () => { person(190, 262, 170); table(280, 190, 120); R(330, 150, 8, 40, '#7a5636'); R(330, 196, 40, 6, '#7a5636'); pend(280, 80, 8); });
  cell(26, () => { R(370, 120, 4, 136, '#33302c'); glow(372, 104, 64); c.fillStyle = '#ffeebf'; c.beginPath(); c.moveTo(352, 122); c.lineTo(392, 122); c.lineTo(384, 88); c.lineTo(360, 88); c.fill(); c.fillStyle = '#7a5a40'; c.beginPath(); c.roundRect(180, 170, 110, 86, 16); c.fill(); });
  cell(27, () => { for (let i = 0; i < 4; i++) { const x = 20 + i * 126; R(x, 196, 108, 6, '#d8d2c6'); R(x + 4, 202, 4, 54, '#555'); R(x + 100, 202, 4, 54, '#555'); R(x + 24, 160, 46, 28, '#1b1f25'); R(x + 27, 163, 40, 22, pick(['#6fb0d8', '#9fc8d8', '#d8e6ea'])); if (r() > .5) person(x + 84, 262, 116); } });
  cell(28, () => { person(120, 256, 160); person(170, 256, 150); person(400, 256, 164); R(300, 210, 60, 10, '#3a3f45'); });
  cell(29, () => { for (let i = 0; i < 8; i++) person(50 + i * 56, 256, 138 + r() * 28); });
  cell(30, () => { for (let i = 0; i < 4; i++) { const x = 6 + i * 128, col = pick(['#c9ccd0', '#2b2f36', '#7a1f1c', '#27405e', '#e8e8e6', '#55585c']); c.fillStyle = col; c.beginPath(); c.roundRect(x, 190, 112, 46, 14); c.fill(); c.beginPath(); c.roundRect(x + 16, 162, 80, 40, 16); c.fill(); R(x + 24, 170, 64, 22, '#1a2128'); R(x + 4, 204, 18, 9, '#ff4a35'); R(x + 90, 204, 18, 9, '#ff4a35'); R(x + 10, 234, 20, 18, '#111'); R(x + 82, 234, 20, 18, '#111'); } });
  cell(31, () => { c.fillStyle = '#1f4429'; for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(130, 60 + k * 36); c.lineTo(104 - k * 16, 122 + k * 40); c.lineTo(156 + k * 16, 122 + k * 40); c.fill(); } for (let i = 0; i < 60; i++) { const y = 90 + r() * 150, w = (y - 60) * .38; c.fillStyle = pick(['#fff0b0', '#ff5a40', '#ffd75a', '#7fd0ff']); c.beginPath(); c.arc(130 + (r() - .5) * 2 * w, y, 3, 0, 7); c.fill(); } c.fillStyle = '#ffe68a'; c.beginPath(); c.arc(130, 58, 8, 0, 7); c.fill(); person(330, 260, 168); });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.premultiplyAlpha = true; t.anisotropy = 4; return t;
}

/** Glass with interior mapping. Attributes: aUv (metres), aSz (window size, m), aK (kind, seed, panes x, panes y), aF (sqrt frame colour, sill height / 4 m). */
export function glassMaterial(): THREE.MeshStandardMaterial {
  const tex = { value: interiorAtlas() }, mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.06, metalness: 0 });
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uRooms: tex, uLit: U.uLit, uDay: U.uDay, uShop: U.uShop });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec2 aUv, aSz; attribute vec4 aK, aF; varying vec2 vU; flat varying vec2 vSz; flat varying vec4 vK; flat varying vec4 vF; varying vec3 vWp; flat varying vec3 vWn;`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvU = aUv; vSz = aSz; vK = floor(aK*255.+.5); vF = vec4(aF.rgb*aF.rgb, aF.a*4.); vWp = position; vWn = normalize(normal);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D uRooms; uniform vec4 uLit; uniform float uDay,uShop;
varying vec2 vU; flat varying vec2 vSz; flat varying vec4 vK; flat varying vec4 vF; varying vec3 vWp; flat varying vec3 vWn; float gFr; float gOcc;
float hs(float a,float b){ return fract(sin(a*12.9898+b*78.233)*43758.5453); }
vec4 room(float cell, vec2 p, float lod){ p = clamp(p, .006, .994); float cx = mod(cell,4.), cy = floor(cell/4.); return textureLod(uRooms, vec2((cx+p.x)*.25, 1.-(cy+1.-p.y)*.125), lod); }
vec3 interior(vec3 V, float px, float kind, float seed, vec2 sz){
  vec3 T = vec3(vWn.z,0.,-vWn.x); vec3 d = vec3(dot(V,T), V.y, max(.02,-dot(V,vWn)));
  d.xy += step(abs(d.xy), vec2(1e-4))*2e-4;
  bool shop = kind > 7.5, apt = kind < .5, office = kind > .5 && kind < 1.5, garage = kind > 3.5 && kind < 4.5, hall = kind > 1.5 && kind < 3.5; float theme = kind-8.; bool tall = !apt;
  vec3 R; vec2 o = vec2(.15, vF.a);
  if (shop) R = vec3(sz.x+.3, max(3.6,sz.y+vF.a+.1), 6.5); else if (apt) { R = vec3(sz.x+1.4, max(2.6,sz.y+vF.a+.15), 4.2); o.x = .7; }
  else if (hall) R = vec3(sz.x+.3, max(3.6,sz.y+vF.a+.1), 9.); else { R = vec3(sz.x, max(2.9,sz.y+vF.a+.05), office ? 8. : 15.); o.x = 0.; }
  vec3 p = vec3(vU+o, 0.);
  if (office || garage) { float n = max(1.,floor(sz.x/6.5+.5)), w = sz.x/n, i = min(n-1.,floor(vU.x/w)); p.x -= i*w; R.x = w; if (office) seed += i*17.; }
  float h0 = hs(seed,1.3), h1 = hs(seed,2.7), h2_ = hs(seed,5.1), h3 = hs(seed,9.7);
  float lit = step(h0, apt ? uLit.x : office ? uLit.y : kind > 4.5 && !shop ? -1. : 1.);
  vec3 tt = (mix(p, R-p, step(0.,d)))/(abs(d)); float t = min(tt.x,min(tt.y,tt.z)); vec3 q = p+d*t;
  float dist = length(vWp-cameraPosition);
  float lod = clamp(log2(512./R.x*px*(dist+t)/max(.25,d.z))-.3, 0., 6.);
  float back = shop ? theme : apt ? (h1 < .62 ? 8.+floor(h1/.62*3.) : (h1 < .82 ? 15. : 8.)) : office ? 11. : kind < 2.5 ? 12. : kind < 3.5 ? 13. : 14.;
  vec3 wcol = apt ? mix(vec3(.72,.6,.45), vec3(.6,.62,.6), step(.7,h2_)) : hall ? vec3(.62,.5,.38) : shop ? room(theme, vec2(.02,.8), 5.).rgb : garage ? vec3(.42,.43,.41) : vec3(.7,.71,.7);
  vec3 col; float zf = q.z/R.z;
  if (t == tt.z) { float cor = min(min(q.x,R.x-q.x),min(q.y,R.y-q.y)); col = room(back, q.xy/R.xy, lod).rgb*(.72+.28*smoothstep(0.,.5,cor)); }
  else { if (t == tt.x) col = shop || hall ? room(back, vec2(zf*.8+.1, q.y/R.y), lod+.5).rgb*.8 : wcol*.75;
    else if (d.y < 0.) { col = apt || shop && theme > 1.5 ? vec3(.3,.19,.11) : vec3(.36,.35,.34); col *= .7+.3*step(.06,fract(q.x*2.)); }
    else { col = wcol*.85; vec2 g = apt ? vec2(9.) : office ? abs(fract(vec2(q.x/R.x*2., q.z/2.7))-.5)*vec2(R.x*.5,2.7) : abs(fract(q.xz*vec2(.5,.42))-.5)*vec2(2.,2.4);
      float lamp = office ? smoothstep(.17,.1,g.y)*smoothstep(R.x*.25-.15,R.x*.25-.25,g.x) : garage ? smoothstep(.12,.08,g.x)*smoothstep(.75,.7,g.y) : smoothstep(.16,.1,length(g)); col += lamp*4.5; }
    col *= .6+.4*smoothstep(0.,.8,R.z-q.z); }
  vec3 lp = vec3(R.x*(.2+.6*h2_), R.y*.72, R.z*(.35+.4*h3)), lv = q-lp;
  float lum = apt ? 1.7/(.7+dot(lv,lv)*.22) : garage ? .8 : mix(1.35,.95,zf);
  vec3 tint = apt ? (h1 > .62 && h1 < .72 ? vec3(.5,.68,1.) : mix(vec3(1.,.5,.2), vec3(1.,.72,.45), h3*h3)) : office ? mix(vec3(1.,.93,.8), vec3(.82,.93,1.), h3) : garage ? vec3(1.,.95,.8) : hall ? vec3(1.,.74,.46) : theme == 5. || theme == 1. || theme == 7. ? vec3(1.,.86,.68) : vec3(1.,.72,.42);
  col *= lum;
  float mh = tall ? 2.75 : 2.5, tm = (R.z*(apt ? .5 : .42))/d.z; vec3 m = p+d*tm;
  if (tm < t && m.y < mh && (tall || h3 > .35)) { float mc = shop ? theme+16. : apt ? (h2_ < .2 ? 31. : 24.+floor(h2_*2.99)) : back+16.; vec4 a = room(mc, vec2(m.x/R.x, m.y/mh), lod); col = col*(1.-a.a)+a.rgb*lum*.75; }
  if (shop && (theme < 1.5 || theme == 5. || theme == 7.)) { float tn = .75/d.z; vec3 n = p+d*tn; if (tn < t && n.y > .45 && n.y < 2.75) { vec4 a = room(h2_ > .45 ? 17. : 21., vec2(n.x/R.x, (n.y-.45)/2.3), lod); col = col*(1.-a.a)+a.rgb*1.3; } }
  float power = (shop ? 1.05*uShop : apt ? .95 : office ? .8 : garage ? .5 : 1.1*uShop)*(.75+.5*hs(seed,3.3));
  if (apt) { vec2 cq = vU+d.xy*(.14/d.z); float dr = h3 < .35 ? .1+h2_*.35 : 0.; float cover = 1.-smoothstep(dr-.01,dr+.01,min(cq.x,sz.x-cq.x)/sz.x); if (dr == 0.) cover = 0.; float fold = .75+.25*sin(cq.x*26.+sin(cq.y*2.)*.6);
    if (h3 > .55) { float b = sz.y*(1.-h1*.75), in1 = smoothstep(b-.02,b,cq.y); cover = max(cover, in1); fold = mix(fold, .85+.15*sin(cq.y*90.)*step(px*dist*60.,1.), in1); } col = mix(col, vec3(.82,.72,.58)*fold*mix(.4,.75,h2_), cover); }
  if (office && h3 > .6) { float b = sz.y*(1.-h1*.5); col = mix(col, vec3(.62,.62,.6)*.8, smoothstep(b-.02,b,vU.y)*.85); }
  return col*(tint*power*lit + vec3(.55,.68,.9)*uDay*.16*(1.-.6*zf) + vec3(.02,.025,.04)*.35);
}`)
      .replace('#include <map_fragment>', `
vec3 Vr = vWp-cameraPosition, Vw = normalize(Vr); float pxa = max(length(fwidth(Vw)),1e-5); vec2 pn = max(vK.zw, 1.); vec2 qf = vU/vSz*pn, pid = floor(clamp(qf, vec2(0.), pn-.001)); vec2 ps = vSz/pn;
vec2 fd = min(fract(qf),1.-fract(qf))*ps; vec2 edge = min(vU, vSz-vU); vec2 fw = fwidth(vU)+1e-5;
vec2 bar = clamp((vec2(.03)-fd)/fw+.5,0.,1.)*step(1.5,pn)*min(vec2(1.),.09/fw); vec2 eb = clamp((vec2(.055)-edge)/fw+.5,0.,1.); gFr = max(max(bar.x,bar.y),max(eb.x,eb.y));
if (vK.x == 4.) gFr = 0.;
vec3 inside = interior(Vw, pxa, vK.x, vK.y, vSz);
float frost = vK.x > 7.5 ? smoothstep(.55,0.,edge.y+.12*sin(vU.x*3.+vK.y))*.12 + smoothstep(.35,0.,length(edge))*.15 : smoothstep(.22,0.,edge.y)*.16;
diffuseColor.rgb = mix(vec3(.012,.016,.022)+vec3(.5)*frost, vF.rgb, gFr);
vec2 tl = (vec2(hs(pid.x+vK.y,pid.y+1.),hs(pid.y+vK.y,pid.x+7.))-.5)*.02; vec3 wT = vec3(vWn.z,0.,-vWn.x);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.06+frost, .5, gFr);')
      .replace('#include <normal_fragment_maps>', `{ vec3 nw = normalize(vWn+wT*tl.x+vec3(0.,tl.y,0.)); normal = normalize((viewMatrix*vec4(nw,0.)).xyz); float ry = reflect(Vw,nw).y; gOcc = mix(.4, 1., smoothstep(.02,.42,ry)); }`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
material.specularColor = material.specularColorBlended = vK.x == 4. ? vec3(0.) : mix(vec3(.13,.145,.16), vec3(.04), gFr);
float fz = pow(1.-abs(dot(Vw,vWn)),5.); totalEmissiveRadiance += inside*(1.-gFr)*(.88-.7*fz)*(1.-frost);`)
      .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n#if defined(RE_IndirectSpecular)\nradiance *= gOcc;\n#endif');
  };
  mat.customProgramCacheKey = () => 'cityGlass';
  return mat;
}

const FOG_K = `float fk = 1.;
#ifdef USE_FOG
#ifdef FOG_EXP2
 fk = exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);
#else
 fk = 1.-smoothstep(fogNear,fogFar,vFogDepth);
#endif
#endif
`;
/** Bulbs as soft round points with a hot core. aB: size (m), phase, mode (0 steady, 1 twinkle, 2 chase, 3 traffic, 4 slow blink), speed. */
export function bulbMaterial(): THREE.ShaderMaterial {
  const u = THREE.UniformsUtils.clone(THREE.UniformsLib.fog); Object.assign(u, { uTime: U.uTime, uBulb: U.uBulb, uPx: U.uPx });
  return new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true,
    vertexShader: `attribute vec3 color; attribute vec4 aB; uniform float uTime,uPx; varying vec3 vC;
#include <common>
#include <fog_pars_vertex>
void main(){ vec3 p = position; float k = 1.; int m = int(aB.z+.5);
 if (m == 1) k = .72+.28*sin(uTime*(1.5+aB.y*3.)+aB.y*40.);
 else if (m == 2) k = .3+.9*step(.5, fract(uTime*1.1-aB.y));
 else if (m == 3) { p.z = mod(p.z-(${I93.from.toFixed(1)})+uTime*aB.w, ${(I93.to - I93.from).toFixed(1)})+(${I93.from.toFixed(1)}); p.y += max(0.,p.z-(${I93.z0.toFixed(1)}))*${I93.slope.toFixed(5)}; }
 else if (m == 4) k = .15+smoothstep(.3,.9,sin(uTime*2.+aB.y*6.283));
 vec4 mvPosition = modelViewMatrix*vec4(p,1.); gl_Position = projectionMatrix*mvPosition;
 float s = aB.x*uPx*projectionMatrix[1][1]/max(.1,-mvPosition.z), c = clamp(s, 2.2, 160.); gl_PointSize = c; vC = color*k*min(1., s*s/(c*c)*1.6+.12*min(1.,s));
#include <fog_vertex>
}`,
    fragmentShader: `uniform float uBulb; varying vec3 vC;
#include <common>
#include <fog_pars_fragment>
void main(){ float r = length(gl_PointCoord-.5)*2.; if (r > 1.) discard; float core = smoothstep(.34,.2,r), halo = pow(1.-r,2.6); vec3 c = vC*(core*2.6+halo*.55)+vec3(core*.5)*max(vC.r,max(vC.g,vC.b));
 ${FOG_K} gl_FragColor = vec4(c*uBulb*max(fk,.5), 1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
  });
}

/** Additive warm spill on the snow. Vertex colours, fades with fog. */
export function poolMaterial(): THREE.MeshBasicMaterial {
  const m = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -12 });
  m.onBeforeCompile = s => { s.uniforms.uPool = U.uPool; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uPool;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= uPool;')
    .replace('#include <fog_fragment>', FOG_K + 'gl_FragColor.rgb *= fk;'); };
  m.customProgramCacheKey = () => 'cityPool'; return m;
}
/** Railings: vertical pickets cut out of a quad. */
export function railMaterial(): THREE.MeshStandardMaterial {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d')!; g.fillStyle = '#000'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 6); g.fillRect(0, 56, 64, 5); for (let i = 0; i < 4; i++) g.fillRect(i * 16 + 5, 0, 5, 64);
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4;
  return new THREE.MeshStandardMaterial({ color: 0x15171a, alphaMap: t, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.4 });
}
/** Keep far silhouettes readable: fog never covers more than `cap`. */
export function capFog<T extends THREE.Material>(m: T, cap: number): T {
  const p = m.onBeforeCompile, k = m.customProgramCacheKey ? m.customProgramCacheKey() : '';
  m.onBeforeCompile = (s, r) => { p?.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <fog_fragment>', THREE.ShaderChunk.fog_fragment.replace('gl_FragColor.rgb = mix', `fogFactor = min(fogFactor, ${cap.toFixed(2)});\n\tgl_FragColor.rgb = mix`)); };
  m.customProgramCacheKey = () => k + '|cap' + cap; return m;
}
