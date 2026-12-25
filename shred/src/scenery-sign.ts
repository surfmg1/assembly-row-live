// Lettering: every sign text is painted once into an atlas canvas per scatter() call.
import * as THREE from 'three';
import type { SceneryKind } from './level-types';
import { uTime, uWarm } from './scenery-mat';
const NARROW = '"Sofia Sans Extra Condensed","Avenir Next Condensed","Arial Narrow","Roboto Condensed","Liberation Sans Narrow",Impact,sans-serif', WIDE = 'Overpass,"Avenir Next","Helvetica Neue",Arial,"Liberation Sans",sans-serif';
export const fontsReady = async () => { try { await Promise.all(['900 40px "Sofia Sans Extra Condensed"', '800 40px Overpass', '600 40px Overpass'].map(f => document.fonts.load(f))); } catch { /* system faces will do */ } };
type X = CanvasRenderingContext2D;
/** Largest size at which the text fits, set solid and optically centred. */
function fit(x: X, s: string, cx: number, cy: number, w: number, h: number, face: string, weight = 900, track = 0, mode: 'fill' | 'stroke' | 'size' = 'fill'): number {
  let px = h * 1.32; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; (x as any).letterSpacing = '0px'; x.font = `${weight} ${px}px ${face}`; const m0 = x.measureText(s), wide = m0.width + track * px * s.length; if (wide > w) px *= w / wide;
  x.font = `${weight} ${px}px ${face}`; (x as any).letterSpacing = `${track * px}px`; const m = x.measureText('H'), up = m.actualBoundingBoxAscent; if (up > h) { px *= h / up; x.font = `${weight} ${px}px ${face}`; (x as any).letterSpacing = `${track * px}px`; }
  const a = x.measureText('H').actualBoundingBoxAscent, X0 = cx + track * px / 2; if (mode === 'fill') x.fillText(s, X0, cy + a / 2); else if (mode === 'stroke') x.strokeText(s, X0, cy + a / 2); (x as any).letterSpacing = '0px'; return px;
}
const lum = (c: string) => { const k = new THREE.Color(c); return .3 * k.r + .6 * k.g + .1 * k.b; };
const rr = (x: X, a: number, b: number, w: number, h: number, r: number) => { x.beginPath(); x.roundRect(a, b, w, h, r); };
function wear(x: X, w: number, h: number, seed: number) { let s = seed + 3; const r = () => (s = (s * 48271) % 2147483647) / 2147483647; for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(${r() < .5 ? '255,255,255' : '0,0,0'},${.02 + r() * .05})`; const a = r() * w, b = r() * h; x.fillRect(a, b, 1 + r() * 30, .6 + r() * 1.6); } }
/** Slope rating marks as used on North American hills: circle, square, diamond, double diamond. */
function rating(x: X, cx: number, cy: number, r: number, c: string) {
  const k = new THREE.Color(c), hsl = { h: 0, s: 0, l: 0 }; k.getHSL(hsl); x.fillStyle = '#fff';
  if (hsl.l < .16 || hsl.s < .12) { for (const d of [-r * .62, r * .62]) { x.beginPath(); x.moveTo(cx + d, cy - r); x.lineTo(cx + d + r * .62, cy); x.lineTo(cx + d, cy + r); x.lineTo(cx + d - r * .62, cy); x.fill(); } }
  else if (hsl.h > .2 && hsl.h < .48) { x.beginPath(); x.arc(cx, cy, r * .86, 0, 7); x.fill(); } else if (hsl.h >= .48 && hsl.h < .75) x.fillRect(cx - r * .78, cy - r * .78, r * 1.56, r * 1.56);
  else { x.beginPath(); x.moveTo(cx, cy - r); x.lineTo(cx + r, cy + r * .8); x.lineTo(cx - r, cy + r * .8); x.fill(); }
}
function arrow(x: X, cx: number, cy: number, r: number, dir: string) { x.save(); x.translate(cx, cy); x.rotate(dir === '>' ? 0 : dir === '<' ? Math.PI : dir === '^' ? -Math.PI / 2 : Math.PI / 2); x.lineWidth = r * .38; x.lineCap = 'butt'; x.lineJoin = 'miter'; x.strokeStyle = '#fff'; x.beginPath(); x.moveTo(-r, 0); x.lineTo(r * .7, 0); x.moveTo(r * .05, -r * .72); x.lineTo(r * .78, 0); x.lineTo(r * .05, r * .72); x.stroke(); x.restore(); }

const NEONS = ['#ff2fa0', '#19e3ff', '#b6ff3a', '#ff8a1f', '#a06bff'];
export const neonOf = (i: number) => NEONS[((i % 5) + 5) % 5];
export function paint(kind: SceneryKind, x: X, w: number, h: number, text: string, colour: string | undefined, seed: number) {
  if (kind === 'trailSign') { // text may start with an arrow (< > ^) and use | for a second, smaller line
    const c = colour ?? '#1d4f9c'; x.fillStyle = c; x.fillRect(0, 0, w, h); x.strokeStyle = '#fff'; x.lineWidth = h * .026; rr(x, h * .055, h * .055, w - h * .11, h * .89, h * .07); x.stroke();
    const dir = /^[<>^]/.test(text) ? text[0] : '', [a, b] = text.replace(/^[<>^]\s*/, '').split('|'), r = h * .2, right = dir === '>', ix = right ? w - h * .44 : h * .44, tx = right ? (w - h * .72) / 2 + h * .1 : h * .72 + (w - h * .88) / 2 - h * .02, tw = w - h * 1.06; x.fillStyle = '#fff';
    if (dir) arrow(x, ix, h * .5, r * 1.15, dir); else rating(x, ix, h * .5, r, c); x.fillStyle = '#fff'; fit(x, a.toUpperCase(), tx, b ? h * .40 : h * .5, tw, b ? h * .34 : h * .42, NARROW, 800, .012); if (b) fit(x, b, tx, h * .74, tw, h * .15, WIDE, 600); wear(x, w, h, seed);
  } else if (kind === 'slowBanner') {
    const c = colour ?? '#ff8a00'; x.fillStyle = c; x.fillRect(0, 0, w, h); const ink = lum(c) > .22 ? '#14110d' : '#fff'; x.fillStyle = ink; const s = h * .30; for (const e of [0, 1]) for (let i = 0; i < 3; i++) { const X0 = e ? w - h * .3 - i * s : h * .3 + i * s, d = e ? -1 : 1; x.beginPath(); x.moveTo(X0, h * .22); x.lineTo(X0 + d * s * .5, h * .22); x.lineTo(X0 + d * s * 1.05, h * .5); x.lineTo(X0 + d * s * .5, h * .78); x.lineTo(X0, h * .78); x.lineTo(X0 + d * s * .55, h * .5); x.fill(); }
    fit(x, text.toUpperCase(), w / 2, h / 2, w - h * 3, h * .62, NARROW, 900, .05); x.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 12; i++) { x.beginPath(); x.arc(w * (i + .5) / 12, h * .05, h * .014, 0, 7); x.arc(w * (i + .5) / 12, h * .95, h * .014, 0, 7); x.fill(); }
  } else if (kind === 'startGate' || kind === 'finishArch') {
    const c = colour ?? '#d5281f', fin = kind === 'finishArch'; x.fillStyle = fin ? '#101317' : c; x.fillRect(0, 0, w, h); const n = 4, q = h / n;
    for (let e = 0; e < 2; e++) for (let i = 0; i < 6; i++) for (let j = 0; j < n; j++) { const X0 = e ? w - (i + 1) * q : i * q; if (fin) { x.fillStyle = (i + j) % 2 ? '#f5f7f9' : '#101317'; x.fillRect(X0, j * q, q + .5, q + .5); } }
    if (!fin) { x.fillStyle = 'rgba(255,255,255,.92)'; for (const e of [0, 1]) for (let i = 0; i < 4; i++) { const a = h * (.35 + i * .42), q = h * .2 * (1 - i * .16), X0 = e ? w - a : a, d = e ? -1 : 1; x.beginPath(); x.moveTo(X0, h * .2); x.lineTo(X0 + d * q, h * .2); x.lineTo(X0 + d * (q + h * .34), h * .8); x.lineTo(X0 + d * h * .34, h * .8); x.fill(); } }
    x.fillStyle = '#fff'; fit(x, text.toUpperCase(), w / 2, h / 2, w - h * 3.6, h * .60, NARROW, 900, .10);
  } else if (kind === 'liftStation') { x.fillStyle = colour ?? '#15324f'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; fit(x, text.toUpperCase(), w / 2, h / 2, w * .9, h * .46, WIDE, 800, .06); wear(x, w, h, seed);
  } else if (kind === 'neonSign') {
    const c = colour ?? neonOf(seed), c2 = neonOf(seed + 2); x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.lineJoin = 'round'; x.lineCap = 'round'; const m = h * .13, px = fit(x, text.toUpperCase(), w / 2, h / 2, w - h * .9, h * .44, NARROW, 800, .07, 'size');
    const tube = (col: string, lw: number, draw: () => void) => { x.save(); x.shadowColor = col; x.strokeStyle = col; x.globalAlpha = .55; x.lineWidth = lw * 1.5; x.shadowBlur = h * .16; draw(); x.globalAlpha = 1; x.shadowBlur = h * .05; x.lineWidth = lw; draw(); x.shadowBlur = 0; x.strokeStyle = '#fff'; x.globalAlpha = .82; x.lineWidth = lw * .36; draw(); x.restore(); };
    tube(c, Math.max(3, px * .045), () => fit(x, text.toUpperCase(), w / 2, h / 2, w - h * .9, h * .44, NARROW, 800, .07, 'stroke')); tube(c2, h * .022, () => { rr(x, m, m, w - 2 * m, h - 2 * m, h * .2); x.stroke(); });
  } else if (kind === 'holoAd') ad(x, w, h, text, colour, seed);
}
/** Invented adverts for nothing in particular. */
function ad(x: X, w: number, h: number, text: string, colour: string | undefined, seed: number) {
  const LINES = ['SNOW, BY THE HOUR', 'WINTER IS A SUBSCRIPTION', 'BREATHE PREMIUM', 'YOU LOOK COLD', 'REST IS THEFT', 'LEVEL 99 / NOW LEASING'], s = text || LINES[seed % LINES.length], a = colour ?? neonOf(seed + 1), b = neonOf(seed + 3), k = seed % 4; x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
  const cx = w / 2, cy = h * .36, R = w * .36; x.lineWidth = w * .012; x.strokeStyle = a; x.fillStyle = a;
  if (k === 0) for (let i = 0; i < 6; i++) { x.save(); x.translate(cx, cy); x.rotate(i * Math.PI / 3); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -R); for (const q of [.45, .7]) { x.moveTo(0, -R * q); x.lineTo(R * .22, -R * (q + .2)); x.moveTo(0, -R * q); x.lineTo(-R * .22, -R * (q + .2)); } x.stroke(); x.restore(); }
  else if (k === 1) for (let i = 0; i < 26; i++) { const y = cy - R + 2 * R * i / 25, q = Math.sqrt(Math.max(0, 1 - ((y - cy) / R) ** 2)); x.globalAlpha = .25 + .75 * i / 25; x.fillRect(cx - R * q, y, 2 * R * q, h * .006 + (25 - i) * h * .0004); }
  else if (k === 2) { x.beginPath(); for (let i = 0; i < 5; i++) { const g = R * (1 - i * .17); x.moveTo(cx - g, cy + R * .8 - i * 6); x.lineTo(cx, cy - R + i * R * .3); x.lineTo(cx + g, cy + R * .8 - i * 6); } x.stroke(); }
  else { x.lineWidth = w * .02; for (let i = 0; i < 7; i++) { x.globalAlpha = 1 - i * .12; x.beginPath(); x.ellipse(cx, cy, R * (1 - i * .13), R * (1 - i * .13) * (.35 + .1 * i), i * .42, 0, 7); x.stroke(); } }
  x.globalAlpha = 1; x.fillStyle = b; x.fillRect(w * .1, h * .70, w * .8, h * .006); x.fillStyle = '#fff'; const words = s.split(' '), half = Math.ceil(words.length / 2), l = words.length > 2 ? [words.slice(0, half).join(' '), words.slice(half).join(' ')] : [s]; l.forEach((q, i) => fit(x, q, cx, h * (l.length > 1 ? .775 + i * .1 : .81), w * .84, h * .062, NARROW, 800, .04)); x.fillStyle = a; for (let i = 0; i < 18; i++) x.fillRect(w * .1 + i * w * .045, h * .925, w * (i * 7 % 3 ? .012 : .026), h * .03);
}
let holo: THREE.ShaderMaterial | null = null;
/** Quads carrying the painted faces of one scatter() call. */
export function textQuads(kind: SceneryKind, items: { m: THREE.Matrix4; text: string; colour?: string; seed: number }[], t: { size: [number, number]; at: [number, number, number, number?][]; px: [number, number]; glow?: boolean }): THREE.Mesh {
  const keys = new Map<string, number>(); for (const i of items) { const k = i.text + '|' + (i.colour ?? '') + (kind === 'neonSign' || kind === 'holoAd' ? '|' + i.seed % 20 : ''); if (!keys.has(k)) keys.set(k, keys.size); (i as any).k = keys.get(k); }
  const n = keys.size, cols = Math.max(1, Math.min(n, Math.floor(2048 / t.px[0]))), rows = Math.ceil(n / cols), sc = Math.min(1, 4096 / (rows * t.px[1])), W = Math.round(t.px[0] * sc), H = Math.round(t.px[1] * sc), c = document.createElement('canvas'); c.width = cols * W; c.height = rows * H; const x = c.getContext('2d')!, done = new Set<number>();
  for (const i of items) { const k = (i as any).k as number; if (done.has(k)) continue; done.add(k); x.save(); x.translate(k % cols * W, Math.floor(k / cols) * H); x.beginPath(); x.rect(0, 0, W, H); x.clip(); paint(kind, x, W, H, i.text, i.colour, i.seed); x.restore(); }
  const P: number[] = [], N: number[] = [], U: number[] = [], I: number[] = [], S: number[] = [], v = new THREE.Vector3(), nm = new THREE.Vector3(), r = new THREE.Matrix4(), o = new THREE.Matrix4();
  for (const i of items) for (const a of t.at) { const k = (i as any).k as number, u = k % cols, w = Math.floor(k / cols), b = P.length / 3; o.multiplyMatrices(i.m, r.makeRotationY(a[3] ?? 0).setPosition(a[0], a[1], a[2])); nm.set(0, 0, 1).transformDirection(o); for (const [dx, dy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { v.set(dx * t.size[0] / 2, dy * t.size[1] / 2, 0).applyMatrix4(o); P.push(v.x, v.y, v.z); N.push(nm.x, nm.y, nm.z); U.push((u + (dx + 1) / 2 * .998 + .001) / cols, 1 - (w + (1 - dy) / 2 * .998 + .001) / rows); S.push(i.seed % 17); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('aS', new THREE.Float32BufferAttribute(S, 1)); g.setIndex(I); g.computeBoundingSphere();
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; let mat: THREE.Material;
  if (t.glow) { // neon and holograms: light only, with a restless supply
    const h = kind === 'holoAd'; const m = (holo ??= new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.FrontSide, blending: THREE.AdditiveBlending, fog: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), t: { value: null }, uH: { value: 0 }, uTime, uWarm }, vertexShader: 'attribute float aS; varying vec2 u; varying float s, y;\n#include <fog_pars_vertex>\nvoid main(){ u = uv; s = aS; y = position.y; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}',
      fragmentShader: `uniform sampler2D t; uniform float uTime, uWarm, uH; varying vec2 u; varying float s, y;
#include <common>
#include <fog_pars_fragment>
float h1(float a){ return fract(sin(a * 91.17) * 43758.5); }
void main(){ vec2 q = u; float k = floor(uTime * 11.0), bad = step(0.88, h1(k + s)); float line = floor(y * 9.0 + uTime * 2.0); if (uH > 0.5) q.x += (h1(line + k) - 0.5) * 0.035 * bad; vec3 c = texture2D(t, q).rgb; if (uH > 0.5) { c.r = texture2D(t, q + vec2(0.004, 0.0)).r; c += vec3(0.02, 0.05, 0.07); c *= 0.62 + 0.38 * sin(y * 90.0 - uTime * 9.0); c *= 1.0 - 0.55 * bad; } else c *= mix(1.0, 0.25 + 0.6 * h1(k), step(0.93, h1(floor(uTime * 2.0) + s)));
 float f = 1.0;
#ifdef USE_FOG
#ifdef FOG_EXP2
 f = exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
#endif
#endif
 gl_FragColor = vec4(c * f * (uH > 0.5 ? 1.5 : 3.4) * (0.3 + 0.7 * min(1.0, uWarm)), 1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })).clone(); m.uniforms.t.value = tex; m.uniforms.uH.value = h ? 1 : 0; m.uniforms.uTime = uTime; m.uniforms.uWarm = uWarm; mat = m;
  } else mat = new THREE.MeshStandardMaterial({ map: tex, roughness: kind === 'slowBanner' ? .85 : .45 });
  const mesh = new THREE.Mesh(g, mat); mesh.name = 'text-' + kind; if (t.glow) mesh.renderOrder = 2; else mesh.receiveShadow = true; return mesh;
}
