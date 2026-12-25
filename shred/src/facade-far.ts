// Everything beyond the playable hill: Boston behind the start, Medford and Everett hills, Encore across the river, I-93, triple-deckers.
import * as THREE from 'three';
import { Builder, FACE, frame, paint, SNOW, type SignAtlas } from './facade-build';
import { I93, K, L, U, capFog, rng } from './facade-mat';
import { gradeAt, plainAt } from './terrain';
import type { TimeOfDay } from './types';

const BODY = { value: new THREE.Color() }, HAZE = { value: 0.4 };
export function setFarTime(t: TimeOfDay) { BODY.value.set(t === 'dusk' ? '#39405f' : t === 'night' ? '#0d1326' : '#7f97b4'); HAZE.value = t === 'dusk' ? 0.34 : t === 'night' ? 0.22 : 0.45; }

/** Painted silhouettes. R warm windows, G body shade, B cool light, A cover. */
function ribbonAtlas(): THREE.CanvasTexture {
  const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 1024; const c = cv.getContext('2d')!, r = rng(9);
  const body = (x: number, y: number, w: number, h: number, g: number) => { c.fillStyle = `rgb(0,${g},0)`; c.fillRect(x, y, w, h); };
  const lit = (x: number, y: number, w: number, h: number, red: number, bl: number, g = 60) => { c.fillStyle = `rgb(${red},${g},${bl})`; c.fillRect(x, y, w, h); };
  const windows = (x: number, y: number, w: number, h: number, p: number, sx = 4, sy = 5) => { for (let j = y + 3; j < y + h - 2; j += sy) for (let i = x + 2; i < x + w - 2; i += sx) if (r() < p) lit(i, j, sx - 2, sy - 3, 90 + r() * 165, r() < 0.25 ? 150 : 20); };
  const tower = (x: number, w: number, h: number, g = 40 + r() * 70, p = 0.4) => { const y = 420 - h; body(x, y, w, h, g); body(x, y, w * 0.32, h, g * 0.6); windows(x, y, w, h, p); };
  // Boston, looking south: harbour and downtown on the left, Back Bay on the right. y 0..420
  for (let i = 0; i < 240; i++) tower(r() * 2048, 14 + r() * 34, 16 + r() * 46 + 30 * Math.exp(-(((r() * 2048) - 700) ** 2) / 90000), 25 + r() * 40, 0.3);
  for (let i = 0; i < 46; i++) { const x = 430 + r() * 520, k = Math.exp(-((x - 690) ** 2) / 30000); tower(x, 20 + r() * 26, 70 + r() * 80 + k * 110); }
  for (let i = 0; i < 20; i++) tower(1250 + r() * 380, 20 + r() * 26, 50 + r() * 70);
  tower(600, 42, 250, 70); tower(668, 34, 286, 95, 0.5); body(668, 134, 34, 4, 130); tower(742, 46, 262, 50, 0.5); tower(816, 38, 230, 80); tower(540, 36, 205, 66); tower(884, 40, 212, 56);
  body(498, 262, 22, 158, 110); c.fillStyle = 'rgb(255,110,40)'; c.beginPath(); c.moveTo(496, 262); c.lineTo(509, 222); c.lineTo(522, 262); c.fill(); lit(504, 268, 10, 10, 255, 120); // Custom House clock tower
  tower(1330, 34, 344, 120, 0.34); c.fillStyle = 'rgb(0,150,0)'; c.fillRect(1330, 76, 34, 5); // Hancock
  tower(1440, 48, 300, 44, 0.55); body(1462, 96, 3, 30, 60); lit(1440, 124, 48, 5, 255, 200); tower(1536, 30, 318, 84, 0.45); // Prudential, One Dalton
  for (const x of [180, 300]) { c.strokeStyle = 'rgb(20,170,255)'; c.lineWidth = 5; c.beginPath(); c.moveTo(x - 16, 420); c.lineTo(x, 262); c.lineTo(x + 16, 420); c.stroke(); lit(x - 3, 236, 6, 30, 90, 255, 160); c.lineWidth = 1; c.strokeStyle = 'rgba(20,150,235,.8)'; for (let k = 1; k < 13; k++) { c.beginPath(); c.moveTo(x, 270 + k * 3); c.lineTo(x - k * 9, 388); c.moveTo(x, 270 + k * 3); c.lineTo(x + k * 9, 388); c.stroke(); } } lit(60, 388, 370, 4, 255, 180, 120); // Zakim
  body(0, 392, 2048, 28, 24); for (let i = 0; i < 900; i++) lit(r() * 2048, 394 + r() * 24, 2, 2, 120 + r() * 135, r() * 120);
  // hills with houses, tiled. y 430..690
  const hill = (y0: number, amp: number, g: number, seed: number) => { const n = (x: number, k: number) => { const f = (((x % 2048) + 2048) % 2048) / 2048 * k, i = Math.floor(f), t = f - i, u = t * t * (3 - 2 * t), h = (j: number) => { const q = Math.sin((j % k) * 91.7 + seed * 47 + k * 13.3) * 4375.85; return q - Math.floor(q); }; return h(i) * (1 - u) + h(i + 1) * u; }; c.fillStyle = `rgb(0,${g},0)`; c.beginPath(); c.moveTo(0, 690); for (let x = 0; x <= 2048; x += 3) c.lineTo(x, y0 - amp * (n(x, 7) * 0.62 + n(x, 19) * 0.3 + n(x, 53) * 0.08) - 3.5 * n(x, 300) - 2 * n(x, 701)); c.lineTo(2048, 690); c.fill(); };
  hill(535, 100, 70, 1.2); for (let i = 0; i < 700; i++) lit(r() * 2048, 545 + r() * 140, 2, 2, 100 + r() * 155, r() < 0.15 ? 190 : 20);
  hill(618, 74, 34, 3.4); for (let i = 0; i < 1300; i++) lit(r() * 2048, 612 + r() * 74, 2 + r() * 1.5, 2, 90 + r() * 165, r() < 0.12 ? 190 : 20); for (let i = 0; i < 26; i++) { const x = r() * 2020, h = 18 + r() * 40; body(x, 606 - h, 14 + r() * 20, h + 30, 40 + r() * 40); windows(x, 606 - h, 14 + r() * 16, h, 0.45); }
  // bare tree line, tiled. y 700..860
  c.strokeStyle = 'rgb(0,14,0)'; const twig = (x: number, y: number, a: number, l: number, d: number) => { if (d < 1 || l < 2) return; const X = x + Math.sin(a) * l, Y = y - Math.cos(a) * l; for (const o of x < 60 ? [0, 2048] : x > 1990 ? [0, -2048] : [0]) { c.lineWidth = Math.max(0.7, d * 0.75); c.beginPath(); c.moveTo(x + o, y); c.lineTo(X + o, Y); c.stroke(); } const n = d > 3 ? 3 : 2; for (let i = 0; i < n; i++) twig(X, Y, a + (r() - 0.5) * 1.25, l * (0.66 + r() * 0.2), d - 1); };
  for (let i = 0; i < 74; i++) twig(i * 27.7 + r() * 16, 862, (r() - 0.5) * 0.15, 22 + r() * 15, 6); c.fillStyle = 'rgb(0,30,0)'; for (let x = 0; x < 2048; x += 6) c.fillRect(x, 850 - r() * 9, 6, 20);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.NoColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
/** Vertical strips along polylines, textured from the atlas. */
function ribbons(): THREE.Mesh {
  const P: number[] = [], T: number[] = [], D: number[] = [], I: number[] = [];
  const add = (pts: [number, number, number, number][], y0: number, y1: number, u0: number, u1: number, dim: number) => { const v0 = 1 - y1 / 1024, v1 = 1 - y0 / 1024, b = P.length / 3, n = pts.length; pts.forEach(([x, y, z, h], i) => { const u = u0 + (u1 - u0) * i / (n - 1); P.push(x, y, z, x, y + h, z); T.push(u, v0, u, v1); D.push(dim, dim); if (i) { const a = b + (i - 1) * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3, a, a + 1, a + 2, a + 1, a + 3, a + 2); } }); };
  const arc = (cx: number, cz: number, R: number, a0: number, a1: number, n: number, y: number, h: number): [number, number, number, number][] => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.sin(a) * R, y, cz + Math.cos(a) * R, h]; });
  const loop = (R: number, a0: number, a1: number, n: number, h: number, dy: number) => arc(0, 60, R, a0, a1, n, 0, h).map(([x, , z, q]) => [x, dy + 52 + 62 * Math.max(-1, Math.min(1, z / (R * 0.8))), z, q] as [number, number, number, number]);
  add(loop(1640, 0, 6.28319, 80, 200, -62), 432, 688, 0, 6, 1); // Winter Hill, Medford, Malden, Everett, one unbroken ring
  add(arc(0, 0, 1560, 0.55, -0.62, 14, 138, 240), 2, 418, 0.0, 1.0, 1); // Boston, due south
  const line = (x0: number, z0: number, x1: number, z1: number, n: number, h: number, g: (x: number, z: number) => number, wob = 3): [number, number, number, number][] => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, x = x0 + (x1 - x0) * t + Math.sin(i * 1.7) * wob, z = z0 + (z1 - z0) * t + Math.cos(i * 2.3) * wob; return [x, g(x, z) - 0.6, z, h * (0.9 + 0.2 * Math.sin(i * 2.9))]; });
  add(line(620, -325, -760, -322, 60, 12, () => 2.6), 702, 860, 0, 14, 0.75); add(line(560, -368, -760, -372, 50, 14, () => 4), 702, 860, 0.37, 11, 0.95);
  for (const [z, y, h] of [[-480, 6, 13], [-575, 8, 13], [-665, 10, 15], [-770, 15, 16], [-890, 20, 18], [-990, 22, 20], [-1110, 25, 21], [-1240, 28, 22], [-1390, 31, 24]]) add(line(760 + (z < -700 ? 500 : 0), z, -900 - (z < -700 ? 500 : 0), z - 12, 60, h, () => y, 9), 702, 860, z * 0.013, z * 0.013 + 11, 1.05);
  for (const x of [-372, -470, -610, -790]) add(line(x, -170, x - 14, 700, 40, 13, (_x, z) => plainAt(-200, z) - (-290 - x) * 0.02 - 1, 6), 702, 860, x * 0.01, x * 0.01 + 8, 0.9);
  add(line(118, 660, 116, 336, 20, 11, (x, z) => plainAt(x, z)), 702, 860, 0.2, 3.6, 0.75); add(line(-296, 330, -300, 668, 20, 12, (_x, z) => plainAt(-200, z)), 702, 860, 0.5, 3.9, 0.75);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setAttribute('dim', new THREE.Float32BufferAttribute(D, 1)); g.setIndex(I);
  const u = THREE.UniformsUtils.clone(THREE.UniformsLib.fog); Object.assign(u, { t: { value: ribbonAtlas() }, uBody: BODY, uHaze: HAZE, uWin: U.uWin });
  const m = new THREE.ShaderMaterial({ uniforms: u, fog: true, transparent: true, depthWrite: false, vertexShader: `attribute float dim; varying vec2 vT; varying float vD;
#include <fog_pars_vertex>
void main(){ vT = uv; vD = dim; vec4 mvPosition = modelViewMatrix*vec4(position,1.); gl_Position = projectionMatrix*mvPosition;
#include <fog_vertex>
}`, fragmentShader: `uniform sampler2D t; uniform vec3 uBody; uniform float uWin,uHaze; varying vec2 vT; varying float vD;
#include <common>
#include <fog_pars_fragment>
void main(){ vec4 a = texture2D(t, vT); if (a.a < .02) discard; vec3 c = uBody*(.55+a.g*1.6)*vD; c += (vec3(1.,.62,.3)*a.r*a.r*(vD > .99 ? 3.4 : 1.5) + vec3(.25,.6,1.)*a.b*a.b*1.1)*uWin;
#ifdef USE_FOG
 if (vD > .99 && vD < 1.01 && vT.y > .3 && vT.y < .59) c = mix(c, fogColor*.95, smoothstep(.41,.345,vT.y)*.85);
 c = mix(c, fogColor, uHaze*(vD > .99 ? 1. : .6));
#endif
 gl_FragColor = vec4(c, a.a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
  const me = new THREE.Mesh(g, m); me.name = 'skyline'; me.frustumCulled = false; me.renderOrder = -5; return me;
}

/** Curved bronze hotel tower on a white arcaded podium. */
function encore(): THREE.Mesh {
  const cv = document.createElement('canvas'), em = document.createElement('canvas'); for (const c of [cv, em]) { c.width = 512; c.height = 1024; } const c = cv.getContext('2d')!, e = em.getContext('2d')!, r = rng(3);
  c.fillStyle = '#6d4527'; c.fillRect(0, 0, 512, 1024); e.fillStyle = '#000'; e.fillRect(0, 0, 512, 1024);
  for (let f = 0; f < 27; f++) { const y = 40 + f * 28; c.fillStyle = '#b98a55'; c.fillRect(0, y + 20, 512, 7); c.fillStyle = f % 9 === 8 ? '#2c1c12' : '#53321d'; c.fillRect(0, y, 512, 20); e.fillStyle = 'rgba(255,160,70,.55)'; e.fillRect(0, y + 20, 512, 6); e.fillStyle = 'rgba(150,80,34,.35)'; e.fillRect(0, y, 512, 20); for (let i = 0; i < 64; i++) { c.fillStyle = 'rgba(30,18,10,.6)'; c.fillRect(i * 8, y, 1, 20); if (r() < 0.2) { e.fillStyle = `rgba(255,${180 + r() * 50 | 0},${95 + r() * 70 | 0},${0.45 + r() * 0.5})`; e.fillRect(i * 8 + 1, y + 3, 6, 15); } } }
  e.fillStyle = '#ffb765'; e.fillRect(0, 30, 512, 8); c.fillStyle = '#4a2e1b'; c.fillRect(0, 0, 512, 32);
  c.fillStyle = '#efe8dc'; c.fillRect(0, 810, 512, 214); for (let i = 0; i < 16; i++) { const x = i * 32; for (const g of [c, e]) { g.fillStyle = g === c ? '#8a6a48' : '#ffbe78'; g.beginPath(); g.moveTo(x + 5, 1010); g.lineTo(x + 5, 900); g.arc(x + 16, 900, 11, Math.PI, 0); g.lineTo(x + 27, 1010); g.fill(); } c.fillStyle = '#d6ccba'; c.fillRect(x, 850, 32, 5); e.fillStyle = '#8a5a30'; e.fillRect(x + 9, 822, 14, 20); }
  const P: number[] = [], T: number[] = [], I: number[] = [], n = 28, R = 78, H = 124; const q = (a: number[], b: number[], cc: number[], d: number[], u0: number, u1: number, v0: number, v1: number) => { const i = P.length / 3; P.push(...a, ...b, ...cc, ...d); T.push(u0, v0, u1, v0, u1, v1, u0, v1); I.push(i, i + 1, i + 2, i, i + 2, i + 3); };
  const at = (t: number, off: number): [number, number] => { const a = (t - 0.5) * 1.15; return [Math.sin(a) * (R + off), Math.cos(a) * (R + off) - R]; }, top = (t: number) => H - 9 * Math.pow(Math.abs(t - 0.35) * 1.5, 2);
  for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, [x0, z0] = at(t0, 0), [x1, z1] = at(t1, 0), [X0, Z0] = at(t0, -21), [X1, Z1] = at(t1, -21); q([x0, 10, z0], [x1, 10, z1], [x1, top(t1), z1], [x0, top(t0), z0], t0, t1, 0.215, 1); q([X1, 10, Z1], [X0, 10, Z0], [X0, top(t0), Z0], [X1, top(t1), Z1], t0, t1, 0.215, 1); q([x0, top(t0), z0], [x1, top(t1), z1], [X1, top(t1), Z1], [X0, top(t0), Z0], 0, 0.01, 0.995, 1); if (i === 0) q([X0, 10, Z0], [x0, 10, z0], [x0, top(t0), z0], [X0, top(t0), Z0], 0, 0.3, 0.215, 1); if (i === n - 1) q([x1, 10, z1], [X1, 10, Z1], [X1, top(t1), Z1], [x1, top(t1), z1], 0, 0.3, 0.215, 1); }
  const bx = (x0: number, x1: number, z0: number, z1: number, h: number, k: number) => { q([x0, -8, z1], [x1, -8, z1], [x1, h, z1], [x0, h, z1], 0, k, 0, 0.208); q([x1, -8, z1], [x1, -8, z0], [x1, h, z0], [x1, h, z1], 0, k * 0.4, 0, 0.208); q([x0, -8, z0], [x0, -8, z1], [x0, h, z1], [x0, h, z0], 0, k * 0.4, 0, 0.208); q([x0, h, z1], [x1, h, z1], [x1, h, z0], [x0, h, z0], 0.4, 0.41, 0.19, 0.195); };
  bx(-92, 86, -44, 16, 17, 2.4); bx(86, 128, -40, 2, 11, 0.7);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); g.computeVertexNormals();
  const tx = (k: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
  const m = capFog(new THREE.MeshStandardMaterial({ map: tx(cv), emissiveMap: tx(em), emissive: 0xffffff, roughness: 0.32, metalness: 0.35 }), 0.4); const p = m.onBeforeCompile; m.onBeforeCompile = (s, x) => { p.call(m, s, x); s.uniforms.uWin = U.uWin; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uWin;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= uWin*1.25;'); };
  const me = new THREE.Mesh(g, m); me.name = 'encore'; me.position.set(52, 6, -470); me.rotation.y = -0.12; return me;
}

/** Deck, piers, lamps, gantries and moving lights of I-93. */
function highway(b: Builder, signs: SignAtlas) {
  const dy = (z: number) => I93.y + Math.max(0, z - I93.z0) * I93.slope, C = paint(0x8d8f8e, L.plain), D = paint(0x5d6062, L.plain), st = paint(0x3f4a48, L.panel), r = rng(8); b.at(0, 0, 'far');
  const G = (z: number) => plainAt(-200, Math.min(700, z)) - 3;
  for (const [z0, z1] of [[I93.from, I93.z0], [I93.z0, 200], [200, I93.to]]) { const F = { ...frame('E', I93.x0, I93.x1, z0, z1, 0), shear: (u: number) => dy(z1 - u) }, W = I93.x1 - I93.x0, len = z1 - z0; b.box(F, 0, len, -0.7, 0, -W, 0, C, FACE.all, 0.02); b.box(F, 0, len, 0, 0.95, -0.35, 0, C, 27, 0.05); b.box(F, 0, len, 0, 0.95, -W, -W + 0.35, C, 27, 0.05); b.box(F, 0, len, 0, 0.9, -W / 2 - 0.3, -W / 2 + 0.3, C, 27, 0.05); b.box(F, 0, len, -2.1, -0.7, -1.6, -1.1, st, 5, 0.02); b.box(F, 0, len, -2.1, -0.7, -W + 1.1, -W + 1.6, st, 5); b.flat(F, 0, len, 0.96, -0.35, 0, 1, SNOW); }
  for (let z = I93.from + 14; z < I93.to; z += 30) { const y = dy(z), g = Math.min(y - 3, z < -168 ? -3 : G(z)); b.wbox(I93.x0 + 2, I93.x1 - 2, y - 3.5, y - 2.0, z - 0.9, z + 0.9, D, 63, 0.4); for (const x of [I93.x0 + 6, I93.x1 - 6]) b.wbox(x - 0.9, x + 0.9, g, y - 3.4, z - 0.8, z + 0.8, D, 27 + 32, 0.4); }
  for (let z = I93.from + 20; z < I93.to; z += 42) { const y = dy(z), x = (I93.x0 + I93.x1) / 2; b.wbox(x - 0.1, x + 0.1, y, y + 10, z - 0.1, z + 0.1, D, 27 + 32); b.wbox(x - 3.2, x + 3.2, y + 10, y + 10.12, z - 0.06, z + 0.06, D, 27 + 32); for (const s of [-3, 3]) b.bulb(x + s, y + 9.85, z, 1.25, 0.82, 0.5, 1.5); }
  for (const [z, t] of [[250, ['BOSTON', 'EXIT 21 MI']], [-60, ['MEDFORD', 'CONCORD NH']], [470, ['ASSEMBLY SQ', 'EXIT 21']]] as [number, string[]][]) { const y = dy(z); for (const x of [I93.x0, I93.x1]) b.wbox(x - 0.2, x + 0.2, y, y + 8.4, z - 0.2, z + 0.2, D, 59); b.wbox(I93.x0, I93.x1, y + 7.9, y + 8.4, z - 0.2, z + 0.2, D, 63); const e = signs.text(t[0], { lines: t, bg: '#0f5b38', edge: '#e8f0ea', px: 34, font: 'sans', pad: 0.6 }); for (const s of [1, -1]) b.sign(frame(s > 0 ? 'S' : 'N', I93.x0 + 2, I93.x0 + 12, z, z), 5, y + 8, 0.35, 8, 8 / e.aspect, e.uv, 0.5); }
  for (let i = 0; i < 130; i++) { const s = i % 2, x = s ? I93.x1 - 4 - (i % 3) * 3.3 : I93.x0 + 4 + (i % 3) * 3.3, z = r() * 1300, v = 17 + r() * 8; for (const k of [-0.7, 0.7]) b.bulb(x + k, I93.y + 0.75, z, s ? 1 : 1.1, s ? 0.09 : 1, s ? 0.05 : 0.85, s ? 0.55 : 0.75, 0, 3, s ? -v : v); }
}
const SIDING = [0x9fb0b8, 0xd8cfae, 0x7a8f86, 0xb9b2a4, 0x8a4a3e, 0xcfd4d6, 0x5f7187, 0xc7a56c, 0x6f7d5e];
/** Somerville triple-decker: three stacked porches, bay window, flat roof under snow. Front faces side k. */
function tripleDecker(b: Builder, x: number, z: number, k: 'E' | 'W' | 'S' | 'N', seed: number, y: number) {
  const r = rng(seed * 7919 + 13), W = 7.6, D = 11, H = 9.6, wallP = paint(SIDING[seed % SIDING.length], L.lap), T = paint(0xe9e7df, L.plain), F = frame(k, x - (k === 'E' || k === 'W' ? D : W) / 2, x + (k === 'E' || k === 'W' ? D : W) / 2, z - (k === 'E' || k === 'W' ? W : D) / 2, z + (k === 'E' || k === 'W' ? W : D) / 2, 0.8);
  b.box(F, 0, W, y - 5, y + H, -D, 0, wallP, 27 + 32); b.box(F, -0.35, W + 0.35, y + H, y + H + 0.35, -D - 0.35, 1.9, T, 63); b.box(F, -0.38, W + 0.38, y + H + 0.35, y + H + 0.75, -D - 0.38, 1.93, SNOW, 27 + 32);
  for (let f = 0; f < 3; f++) { const v = y + 0.5 + f * 3; b.box(F, 0, W * 0.56, v - 0.25, v, 0, 1.8, T, 31, 0.1); b.snow(F, 0, W * 0.56, v, 1.2, 1.8, 0.1); for (const u of [0.1, W * 0.28, W * 0.56 - 0.1]) b.box(F, u - 0.08, u + 0.08, v, v + 2.8, 1.6, 1.76, T, 27, 0.08); b.rail(F, 0, 1.72, W * 0.56, 1.72, v, 0.95);
    b.glass(F, 0.5, 1.45, v, v + 2.2, 0.02, K.apt, r() * 255, 1, 2, T, 0.1); b.glass(F, 2.0, 3.7, v + 0.7, v + 2.2, 0.02, K.apt, r() * 255, 2, 2, T, 0.7); b.box(F, W * 0.62, W - 0.4, v - 0.2, v + 2.6, 0, 0.8, wallP, 31); b.glass(F, W * 0.62 + 0.3, W - 0.7, v + 0.6, v + 2.3, 0.82, K.apt, r() * 255, 2, 2, T, 0.7);
    for (let i = 0; i < 3; i++) for (const s of [1, -1]) { const u = s > 0 ? W + 0.02 : -0.02, w = -2 - i * 3.4, S = { ox: F.ox + F.ux * u + F.nx * w, oz: F.oz + F.uz * u + F.nz * w, ux: -s * F.nx, uz: -s * F.nz, nx: s * F.ux, nz: s * F.uz, len: 1, wash: 0 }; b.glass(S, -0.5, 0.5, v + 0.7, v + 2.2, 0, K.apt, r() * 255, 1, 2, T, 0.7); } }
  if (seed % 3 === 0) for (let i = 0; i < 14; i++) b.fbulb(F, W * 0.56 * i / 13, y + 3.2 - 0.15 * Math.sin(i / 13 * 9.4) ** 2, 1.85, [1, 0.2, 0.2, 1][i % 4], [0.2, 0.9, 0.4, 0.7][i % 4], [0.1, 0.25, 1, 0.2][i % 4], 0.16, i * 0.2, 1);
}

/** Snowy ground past the lead's river bank, out to the hills. */
function FAR_LAND(b: Builder) { b.at(0, 0, 'far'); const y = (z: number) => 2.4 + Math.max(0, -330 - z) * 0.02 + Math.max(0, -640 - z) * 0.02, W = { ox: 0, oz: 0, ux: 1, uz: 0, nx: 0, nz: 1, len: 1, wash: 0 }; for (let z = -600; z > -1650; z -= 105) for (let x = -1700; x < 1700; x += 340) b.quad(W, [x, y(z), z], [x + 340, y(z), z], [x + 340, y(z - 105), z - 105], [x, y(z - 105), z - 105], [0, 1, 0], SNOW); }
export function buildFar(b: Builder, signs: SignAtlas): { objects: THREE.Object3D[]; blades: THREE.Object3D } {
  highway(b, signs); const r = rng(21);
  b.at(0, 0, 'park'); for (let i = 0, z = 344; z < 660; i++, z += 13.5 + (i % 3) * 3) { const x = 127 + (i % 2) * 2.5; tripleDecker(b, x, z, 'W', i, plainAt(x, z - 4)); } for (let i = 0, z = 340; z < 660; i++, z += 15 + (i % 4) * 2.5) tripleDecker(b, -312 - (i % 2) * 3, z, 'E', i + 31, plainAt(-200, z - 4) - 0.6);
  FAR_LAND(b);
  // Neighbourhoods as cheap gabled houses and street lights
  b.at(0, 0, 'far'); const land = (x: number, z: number) => z < -302 ? 3 + Math.max(0, -330 - z) * 0.02 + Math.max(0, -640 - z) * 0.02 : x < 0 ? plainAt(-200, Math.min(z, 700)) - Math.max(0, -290 - x) * 0.02 : gradeAt(Math.min(z, 700));
  const house = (x: number, z: number, s: number) => { const y = land(x, z) - 1, w = 4.2 * s, d = 5.5 * s, h = (5 + r() * 3) * s, P = paint(SIDING[r() * 9 | 0], L.lap), R = h + 3.4 * s, W = { ox: x, oz: z, ux: 1, uz: 0, nx: 0, nz: 1, len: 1, wash: 0 }; b.box(W, -w, w, y, y + h, -d, d, P, 27, 0.02); b.quad(W, [-w, y + h, d], [w, y + h, d], [0, y + R, d], [0, y + R, d], [0, 0, 1], P); b.quad(W, [-w - 0.3, y + h - 0.2, d + 0.3], [0, y + R, d + 0.3], [0, y + R, -d], [-w - 0.3, y + h - 0.2, -d], [-0.63, 0.77, 0], SNOW); b.quad(W, [0, y + R, d + 0.3], [w + 0.3, y + h - 0.2, d + 0.3], [w + 0.3, y + h - 0.2, -d], [0, y + R, -d], [0.63, 0.77, 0], SNOW); for (const q of [W, { ...W, ux: 0, uz: -1, nx: 1, nz: 0 }]) for (let i = 0; i < 3; i++) if (r() < 0.6) { const u = (i - 1) * 2.5 * s, v = y + (r() < 0.5 ? 2.1 : 4.6), o = q === W ? d : w; b.rect(q, u - 0.6, u + 0.6, v, v + 1.5, o + 0.05, paint(r() < 0.8 ? 0xffb45e : 0xfff0d0, L.plain, 0.1 + r() * 0.12)); } if (r() < 0.55) b.bulb(x + (r() - 0.5) * w, y + h * (0.35 + r() * 0.4), z + d + 0.3, 1, 0.62, 0.3, 1.5 + r()); };
  const n = b.detail > 1 ? 1 : b.detail ? 0.7 : 0.45;
  for (let i = 0; i < 560 * n; i++) { const row = r() * 13 | 0, x = -780 + Math.floor(r() * 90) * 16 + r() * 4, z = -500 - row * 34 - r() * 6; if (Math.abs(x - 52) < 150 && z > -560 || Math.abs(x + 275) < 24 && z > -640) continue; house(x, z, 1.15); }
  for (let i = 0; i < 460 * n; i++) { const x = -345 - (r() * 14 | 0) * 30, z = -140 + Math.floor(r() * 38) * 22; house(x, z, 1.1); }
  for (let i = 0; i < 900 * n; i++) { const f = r(), z = -420 - (f * 50 | 0) * 21 - r() * 5, x = -60 + (r() - 0.5) * (1500 + f * 1500); if (Math.abs(x - 52) < 110 && z > -540) continue; b.bulb(x, land(x, z) + 8, z, 1.25, 0.72 + r() * 0.2, 0.36 + r() * 0.3, 2.4 + r() * 1.4); } for (let i = 0; i < 170 * n; i++) { const x = -330 - (r() * 15 | 0) * 30, z = -150 + r() * 850; b.bulb(x, land(x, z) + 7, z, 1.2, 0.72, 0.38, 2); }
  // Gateway Center: big low stores across the water
  const wht = paint(0xd9d7cf, L.panel); for (const [x, z, w, d, h, t, col] of [[-196, -400, 92, 50, 11, 'COSTCO', '#e0262b'], [-86, -430, 70, 44, 11, 'TARGET', '#e0262b'], [-330, -390, 60, 40, 9, 'GATEWAY CENTER', '#ffffff']] as [number, number, number, number, number, string, string][]) { const y = land(x, z); b.wbox(x - w / 2, x + w / 2, y - 3, y + h, z - d / 2, z + d / 2, wht, 27 + 32, 1, 0.12); b.wbox(x - w / 2, x + w / 2, y + h, y + h + 0.4, z - d / 2, z + d / 2, SNOW, 27 + 32); const e = signs.text(t, { col, px: 60, font: 'black' }), F = frame('S', x - w / 2, x + w / 2, z - d / 2, z + d / 2, 0), H = 5; b.sign(F, w / 2, y + h - 3.6, 0.6, H * e.aspect, H, e.uv, 1.5); b.glass(F, w * 0.25, w * 0.75, y + 0.2, y + 3.6, 0.2, K.shop + 7, 9, 12, 1, wht, 0.2); for (let i = 0; i < 6; i++) b.bulb(x - w / 2 + w * i / 5, y + 9, z + d / 2 + 26, 1.1, 0.95, 0.8, 2.4); }
  // Wind turbine to the north-east
  b.wbox(328.4, 331.6, 0, 74, -391.6, -388.4, paint(0xeef0f2, L.plain), 27 + 32); b.wbox(328, 332, 73, 76.5, -394, -385, paint(0xeef0f2, L.plain), 63); b.bulb(330, 78, -390, 1, 0.08, 0.05, 1.6, 0, 4);
  const bl = new THREE.BufferGeometry(), P: number[] = []; for (let k = 0; k < 3; k++) { const a = k * 2.0944, c = Math.cos(a), s = Math.sin(a), q = (x: number, y: number) => [x * c - y * s, x * s + y * c, 0]; for (const v of [q(-1.3, 1), q(1.3, 1), q(0.25, 36), q(-1.3, 1), q(0.25, 36), q(-0.3, 36)]) P.push(...v); } bl.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); bl.computeVertexNormals();
  const blades = new THREE.Mesh(bl, capFog(new THREE.MeshStandardMaterial({ color: 0xf2f4f6, side: THREE.DoubleSide, roughness: 0.5 }), 0.4)); blades.position.set(330, 75, -384.5);
  const enc = encore(); const e = signs.text('Encore', { font: 'italic', px: 90, col: '#fff2d8' }); b.signs.push({ p: [58, 118, -467.5, 15, 1.8, 15 / e.aspect, 0.12, 0.99], uv: e.uv, em: 1.9 });
  return { objects: [ribbons(), enc, blades], blades };
}
