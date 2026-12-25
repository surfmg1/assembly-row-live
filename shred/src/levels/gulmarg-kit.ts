// Shared by the two Himalayan and Karakoram places: a tiny model builder, natural cliffs for height(), huts, bridges, cabins, spindrift.
import * as THREE from 'three'; import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'; import type { Kit } from '../level-types'; import { applySnow } from '../snow'; import { groundUniforms } from '../ground'; import { fbm, hash2 } from '../noise';
export type V3 = [number, number, number];
const st = (a: number, b: number, v: number) => { const t = v <= a ? 0 : v >= b ? 1 : (v - a) / (b - a); return t * t * (3 - 2 * t); };
/** A natural launch: snow drifts up behind a rock step, sheer on the downhill side. z = lip, s = metres right of the course line. */
export interface Bluff { z: number; s: number; w: number /* half width */; len: number /* drifted back */; h: number; rag?: number /* raggedness of the lip, metres */; face?: number /* thickness of the drop */ }
/** Sum of the bluffs at d metres right of the line. tilt 0..1 comes back in `cliff` where the face is rock. */
export const cliff = { v: 0 };
export function bluffs(L: Bluff[], d: number, z: number): number { let y = 0; cliff.v = 0; for (const b of L) { if (z > b.z + b.len + 8 || z < b.z - 14) continue; const u = Math.abs(d - b.s) - b.w; if (u > 6) continue; const zz = z - b.z - (b.rag ? (Math.sin(d * 0.21 + b.z) + 0.4 * Math.sin(d * 0.6 + b.s)) * 0.7 * b.rag * st(b.len, 0, Math.abs(z - b.z)) : 0), f = b.face ?? 3.6, side = 1 - st(-3.2, 5, u); if (side <= 0) continue; const t = zz / b.len, up = zz >= 0 ? (t >= 1 ? 0 : (1 - t) * (1 - t) * (1 + 0.35 * t)) : 1 - st(0, f, -zz); y += b.h * up * side; if (zz < 1 && zz > -f - 1) cliff.v = Math.max(cliff.v, side); else if (u > -4 && up * b.h > 2) cliff.v = Math.max(cliff.v, 0.7 * up); } return y; }
/** Smooth bump, 1 in the middle, 0 at the rim. */
export const bump = (a: number, r: number) => { const t = 1 - Math.min(1, (a / r) * (a / r)); return t * t; };

// ---------------------------------------------------------------- builder
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), C = new THREE.Color();
export class Bld {
  private g: THREE.BufferGeometry[] = []; private n = 0; private stack: THREE.Matrix4[] = [new THREE.Matrix4()];
  at(p: V3, yaw: number, fn: () => void, pitch = 0, roll = 0): this { this.stack.push(this.stack[this.stack.length - 1].clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, -yaw, roll, 'YXZ')), new THREE.Vector3(1, 1, 1)))); fn(); this.stack.pop(); return this; }
  geo(g: THREE.BufferGeometry, col: string, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], vary = 0.1): this {
    const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); q.applyMatrix4(M4.compose(new THREE.Vector3(...p), Q.setFromEuler(E.set(...r)), new THREE.Vector3(1, 1, 1))); q.applyMatrix4(this.stack[this.stack.length - 1]);
    const n = q.attributes.position.count, c = new Float32Array(n * 3); C.set(col); const k = 1 + (hash2(++this.n, 7) - 0.5) * 2 * vary; for (let i = 0; i < n; i++) { const w = k * (0.95 + 0.1 * hash2(this.n, i / 3 | 0)); c[i * 3] = C.r * w; c[i * 3 + 1] = C.g * w; c[i * 3 + 2] = C.b * w; } q.setAttribute('color', new THREE.BufferAttribute(c, 3)); this.g.push(q); return this;
  }
  box(w: number, h: number, d: number, p: V3, col: string, r?: V3, vary?: number) { return this.geo(new THREE.BoxGeometry(w, h, d), col, p, r, vary); }
  cyl(r0: number, r1: number, h: number, p: V3, col: string, r?: V3, seg = 10) { return this.geo(new THREE.CylinderGeometry(r1, r0, h, seg), col, p, r); }
  /** Round bar from a to b. */
  bar(a: V3, b: V3, r0: number, col: string, r1 = r0, seg = 8) { const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(), g = new THREE.CylinderGeometry(r1, r0, l, seg); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); return this.geo(g, col, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]); }
  /** Triangular gable end. */
  gable(w: number, h: number, t: number, p: V3, col: string) { const s = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)]), g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false }); g.translate(0, 0, -t / 2); return this.geo(g, col, p); }
  mesh(m: THREE.Material, shadow = true): THREE.Mesh { const o = new THREE.Mesh(mergeGeometries(this.g), m); o.castShadow = shadow; o.receiveShadow = true; o.geometry.computeBoundingSphere(); this.g = []; return o; }
  get empty() { return !this.g.length; }
}
export const solidMat = (snow = 0.9, rough = 0.82) => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough }); return snow ? applySnow(m, snow, 0.25) : m; };
/** Lamp-lit glass: follows the engine's lamp strength. Call tick from one kit.add. */
export const glowMat = () => { const m = new THREE.MeshStandardMaterial({ color: '#2a1c10', emissive: '#ffb45e', emissiveIntensity: 1, roughness: 0.4 }); return { m, tick: () => { m.emissiveIntensity = 0.12 + 2.1 * groundUniforms.uPool.value; } }; };

// ---------------------------------------------------------------- Kashmir timber
const WOOD = ['#6b4429', '#7a5133', '#5c3a24', '#84603f'], TIN = ['#3f6f56', '#8a3a2c', '#44607a', '#5f7f4c'];
/** Timber hut with a steep tin roof. Ridge along local z (downhill), origin at the ground under the middle. */
export function hut(b: Bld, g: Bld, o: { w: number; d: number; wall: number; roof: number; tin: number; seed: number; floor?: number; porch?: boolean }): void {
  const { w, d, wall, roof } = o, c = (i: number) => WOOD[(i + o.seed) % 4], tin = TIN[o.tin % 4], f = o.floor ?? 0; b.box(w + 0.3, 0.7 + f, d + 0.3, [0, (f - 0.7) / 2 + 0.1, 0], '#77706a'); b.box(w - 0.12, wall, d - 0.12, [0, f + wall / 2, 0], '#4a3020');
  const n = Math.round(wall / 0.3); for (let i = 0; i < n; i++) { const y = f + (i + 0.5) * wall / n; for (const s of [-1, 1]) { b.bar([s * w / 2, y, -d / 2 - 0.22], [s * w / 2, y, d / 2 + 0.22], 0.16, c(i), 0.15, 7); b.bar([-w / 2 - 0.22, y + 0.1, s * d / 2], [w / 2 + 0.22, y + 0.1, s * d / 2], 0.16, c(i + 1), 0.15, 7); } }
  for (const s of [-1, 1]) { b.gable(w, roof, 0.14, [0, f + wall, s * d / 2], c(2)); for (let i = 1; i < 6; i++) b.box(0.05, roof * (1 - Math.abs(i - 3) / 3) * 0.98 + 0.02, 0.05, [(i - 3) * w / 6, f + wall + roof * (1 - Math.abs(i - 3) / 3) / 2, s * (d / 2 + 0.09)], '#8d6a48'); }
  const over = 0.7, L = Math.hypot(w / 2 + over, roof * (w / 2 + over) / (w / 2)), a = Math.atan2(roof, w / 2); for (const s of [-1, 1]) { b.at([0, f + wall + roof + 0.1, 0], 0, () => { b.box(L, 0.09, d + 1.7, [s * L / 2 * Math.cos(a), -L / 2 * Math.sin(a), 0], tin, [0, 0, -s * a]); for (let i = 0; i <= Math.round((d + 1.6) / 0.62); i++) b.box(L, 0.07, 0.07, [s * L / 2 * Math.cos(a) + s * 0.05, -L / 2 * Math.sin(a) + 0.07, -(d + 1.6) / 2 + i * 0.62], tin, [0, 0, -s * a], 0.03); }); }
  b.box(0.3, 0.12, d + 1.8, [0, f + wall + roof + 0.16, 0], tin); b.box(0.7, 1.3, 0.7, [w * 0.24, f + wall + roof * 0.86, d * 0.22], '#8a8078');
  const win = (x: number, z: number, ry: number) => { const k = ry ? 1 : 0; g.box(k ? 0.06 : 0.85, 0.95, k ? 0.85 : 0.06, [x, f + wall * 0.56, z], '#ffffff', undefined, 0); for (const e of [-1, 1]) { b.box(k ? 0.12 : 0.1, 1.15, k ? 0.1 : 0.12, [x + (k ? 0 : e * 0.48), f + wall * 0.56, z + (k ? e * 0.48 : 0)], '#d9cfbb'); b.box(k ? 0.13 : 1.06, 0.1, k ? 1.06 : 0.13, [x, f + wall * 0.56 + e * 0.52, z], '#d9cfbb'); } b.box(k ? 0.1 : 0.05, 1, k ? 0.05 : 0.1, [x, f + wall * 0.56, z], '#d9cfbb'); };
  for (const s of [-1, 1]) { win(-w * 0.27, s * (d / 2 + 0.2), 0); win(s * (w / 2 + 0.19), -d * 0.2, 1); win(s * (w / 2 + 0.19), d * 0.24, 1); } b.box(1.05, 2, 0.1, [w * 0.22, f + 1, -d / 2 - 0.2], '#3b2416'); b.box(1.3, 0.12, 0.14, [w * 0.22, f + 2.05, -d / 2 - 0.2], '#d9cfbb'); win(w * 0.27, d / 2 + 0.2, 0);
  if (o.porch) { b.box(w + 0.8, 0.14, 1.7, [0, f + 0.05, -d / 2 - 0.95], '#7a5133'); for (const x of [-w / 2, -w / 6, w / 6, w / 2]) b.bar([x, f, -d / 2 - 1.7], [x, f + wall + 0.05, -d / 2 - 1.7], 0.08, '#6b4429'); b.box(w + 1.2, 0.08, 2.2, [0, f + wall + 0.12, -d / 2 - 1], tin, [-0.2, 0, 0]); for (const y of [0.45, 0.85]) b.bar([-w / 2, f + y, -d / 2 - 1.7], [0, f + y, -d / 2 - 1.7], 0.045, '#8d6a48'); }
}
/** Six-seat gondola cabin standing on its skids; door side +x. */
export function cabin(b: Bld, gl: Bld, col: string, hanger = true): void {
  const s = new THREE.Shape(), w = 1.02, h = 2.05, r = 0.34; s.moveTo(-w + r, 0); s.lineTo(w - r, 0); s.quadraticCurveTo(w, 0, w, r); s.lineTo(w * 1.02, h * 0.55); s.lineTo(w * 0.9, h - r); s.quadraticCurveTo(w * 0.86, h, w * 0.6, h); s.lineTo(-w * 0.6, h); s.quadraticCurveTo(-w * 0.86, h, -w * 0.9, h - r); s.lineTo(-w * 1.02, h * 0.55); s.lineTo(-w, r); s.quadraticCurveTo(-w, 0, -w + r, 0);
  const e = new THREE.ExtrudeGeometry(s, { depth: 1.9, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.14, bevelSegments: 3, curveSegments: 5 }); e.translate(0, 0.2, -0.95); b.geo(e, col, [0, 0, 0], [0, 0, 0], 0.02);
  for (const k of [-1, 1]) { gl.box(1.5, 0.92, 0.05, [0, 1.36, k * 1.1], '#1c2a36', undefined, 0); gl.box(0.05, 0.92, 1.6, [k * 1.13, 1.36, 0], '#1c2a36', [0, 0, k * 0.05], 0); b.box(0.06, 1, 0.07, [k * 1.16, 1.36, 0], '#dfe3e6'); b.box(0.3, 0.62, 0.05, [k * 0.4, 0.72, 1.13], '#d9a23a', [0, 0, 0.12]); b.box(0.12, 0.2, 2.1, [k * 0.6, 0.1, 0], '#2b2f35'); b.box(0.09, 0.14, 2.24, [k * 1.13, 0.86, 0], '#e8eaec'); }
  if (hanger) { b.box(0.7, 0.12, 0.5, [0, 2.36, 0], '#3a4047'); b.bar([0, 2.3, 0], [0, 3.6, 0], 0.06, '#7d858d'); b.box(0.24, 0.3, 0.9, [0, 3.7, 0], '#4b525a'); }
}
/** Tea stall: timber counter under a striped cloth, brass samovars, cups, a bench. Front faces local -z. */
export function teaStall(b: Bld, g: Bld): void {
  for (const x of [-2.1, 2.1]) for (const z of [-1.2, 1.3]) b.bar([x, -0.5, z], [x, z < 0 ? 2.35 : 2.9, z], 0.07, '#6b4429'); for (let i = 0; i < 9; i++) b.box(0.52, 0.05, 3.3, [-2.08 + i * 0.52, 2.7, 0], i % 2 ? '#f0e6cf' : i % 4 ? '#b8392e' : '#2f6b58', [-0.2, 0, 0], 0.03); for (let i = 0; i < 9; i++) b.box(0.5, 0.34, 0.04, [-2.08 + i * 0.52, 2.2, -1.62], i % 2 ? '#f0e6cf' : i % 4 ? '#b8392e' : '#2f6b58');
  b.box(4.1, 0.95, 0.12, [0, 0.45, -1.05], '#7a5133'); for (let i = 0; i < 8; i++) b.box(0.46, 0.9, 0.03, [-1.78 + i * 0.51, 0.45, -1.13], WOOD[i % 4]); b.box(4.5, 0.08, 0.75, [0, 0.96, -0.95], '#9a7348'); b.box(4.1, 2.3, 0.08, [0, 1.15, 1.25], '#5c3a24'); for (const y of [1.3, 1.85]) b.box(3.7, 0.05, 0.36, [0, y, 1.05], '#9a7348');
  for (const [x, s] of [[-1.3, 1], [0.95, 0.8]]) { b.cyl(0.13 * s, 0.17 * s, 0.12, [x, 1.05, -0.9], '#8a5a20'); b.cyl(0.2 * s, 0.24 * s, 0.4 * s, [x, 1.3 * s + (1 - s), -0.9], '#d9a441', undefined, 14); b.cyl(0.22 * s, 0.09 * s, 0.14 * s, [x, 1.57 * s + (1 - s) * 0.98, -0.9], '#c08a30', undefined, 14); b.cyl(0.07 * s, 0.07 * s, 0.24 * s, [x, 1.72 * s + (1 - s) * 0.96, -0.9], '#8a5a20'); b.bar([x, 1.2, -1.1], [x, 1.16, -1.3], 0.022, '#c08a30'); }
  for (let i = 0; i < 9; i++) b.cyl(0.035, 0.05, 0.08, [-0.6 + i * 0.13, 1.04, -1.05 + (i % 2) * 0.12], i % 3 ? '#e9e2d2' : '#4f8f86'); for (let i = 0; i < 12; i++) b.cyl(0.08, 0.08, 0.22, [-1.7 + i * 0.3, 1.44, 1.02], ['#c0392b', '#d9a23a', '#2f6b58', '#e9e2d2'][i % 4]); g.box(0.18, 0.26, 0.18, [-0.1, 2.15, -1], '#ffffff', undefined, 0); g.box(0.18, 0.26, 0.18, [1.7, 2.15, -1], '#ffffff', undefined, 0);
  for (const x of [-1.1, 1.3]) { b.box(1.7, 0.07, 0.36, [x, 0.45, -2.6], '#84603f'); for (const e of [-0.7, 0.7]) b.box(0.08, 0.5, 0.3, [x + e, 0.2, -2.6], '#6b4429'); }
}
/** Hand-pulled wooden sledge. */
export function sledge(b: Bld, col: string): void { for (const s of [-1, 1]) { b.box(0.05, 0.16, 1.15, [s * 0.24, 0.12, 0.05], '#7a5133'); b.bar([s * 0.24, 0.1, -0.5], [s * 0.24, 0.32, -0.78], 0.035, '#7a5133'); } for (let i = 0; i < 5; i++) b.box(0.6, 0.035, 0.17, [0, 0.22, -0.45 + i * 0.25], i % 2 ? col : '#9a7348'); b.bar([-0.26, 0.32, -0.78], [0.26, 0.32, -0.78], 0.03, '#7a5133'); }
/** Fallen deodar trunk between two points (world), with broken limbs and a root plate. */
export function trunk(b: Bld, a: V3, c: V3, r: number, root = true, seed = 1): void {
  b.bar(a, c, r, '#5a4636', r * 0.72, 12); const d = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], l = Math.hypot(...d), n = Math.floor(l / 2.2); for (let i = 1; i < n; i++) { const t = i / n, h = hash2(seed, i) * 6.28, up = Math.abs(Math.sin(h)) * 0.7 - 0.55, x = Math.cos(h) * (r + 0.5 + hash2(i, seed)); const p: V3 = [a[0] + d[0] * t, a[1] + d[1] * t, a[2] + d[2] * t]; b.bar(p, [p[0] + x * (d[2] / l), p[1] + up, p[2] - x * (d[0] / l)], 0.09, '#6d5642', 0.03, 5); }
  if (root) for (let i = 0; i < 9; i++) { const h = i / 9 * 6.28, R = r * (1.9 + hash2(i, seed + 5)); b.bar(a, [a[0] + Math.cos(h) * R * d[2] / l, a[1] + Math.sin(h) * R, a[2] - Math.cos(h) * R * d[0] / l], r * 0.4, '#4a392c', 0.05, 5); }
}
/** Merge a builder into the world, split nothing: call once per cluster so it can be culled. */
export function place(k: Kit, b: Bld, m: THREE.Material, shadow = true) { if (!b.empty) k.add(b.mesh(m, shadow)); }

// ---------------------------------------------------------------- wind
const VS = 'attribute vec2 q; attribute float f; varying vec2 u; varying float vF; varying vec3 w; void main(){ u=q; vF=f; vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }';
const NS = 'float H(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float N(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(H(i),H(i+vec2(1,0)),f.x),mix(H(i+vec2(0,1)),H(i+vec2(1,1)),f.x),f.y);}';
/** Snow streaming over the ground: [x, z, length, width] each, blowing along wind (dx, dz). One draw. */
export function spindrift(k: Kit, list: [number, number, number, number][], wind: [number, number], strength = 0.5, speed = 9): void {
  const P: number[] = [], U: number[] = [], F: number[] = [], I: number[] = [], wl = Math.hypot(...wind), a = wind[0] / wl, c = wind[1] / wl; for (const [x, z, L, W] of list) { const nu = 4, nv = Math.max(4, Math.round(L / 5)); for (const lay of [0, 1]) { const b0 = P.length / 3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = (i / nu - 0.5) * W, v = j / nv * L, X = x + a * v - c * u, Z = z + c * v + a * u; P.push(X, k.ground(X, Z) + 0.35 + lay * 0.8 + v / L * (0.7 + lay * 1.3), Z); U.push(u + lay * 31, v); F.push(Math.sin(Math.PI * i / nu) * Math.sin(Math.PI * Math.min(1, j / nv * 1.02)) * (lay ? 0.65 : 1)); if (i < nu && j < nv) { const q = b0 + j * (nu + 1) + i; I.push(q, q + 1, q + nu + 1, q + 1, q + nu + 2, q + nu + 1); } } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('q', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('f', new THREE.Float32BufferAttribute(F, 1)); g.setIndex(I); const un = { t: { value: 0 }, c: { value: new THREE.Color() }, k: { value: strength } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: un, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: VS, fragmentShader: `varying vec2 u; varying float vF; varying vec3 w; uniform float t,k; uniform vec3 c; ${NS} void main(){ vec2 p=vec2(u.x*.34,u.y*.045-t*${(speed * 0.045).toFixed(3)}); float n=N(p+N(p*.7)*.8)*.6+N(p*vec2(3.1,2.2)+7.)*.4; float s=N(vec2(u.x*2.3,u.y*.12-t*${(speed * 0.14).toFixed(3)})); float a=smoothstep(.42,.86,n*.72+s*.34)*vF; float d=distance(cameraPosition,w); a*=k*smoothstep(2.5,14.,d)*smoothstep(330.,120.,d); if(a<.004)discard; gl_FragColor=vec4(c,a); }` }));
  m.renderOrder = 5; m.onBeforeRender = (_r, s) => { const f = (s as THREE.Scene).fog as THREE.FogExp2 | null; if (f) un.c.value.copy(f.color).multiplyScalar(1.25).addScalar(0.1 * (f.color.r + f.color.g + f.color.b) / 3); }; k.add(m, t => { un.t.value = t % 900; });
}
/** Soft wobble used by both levels for natural edges. */
export const wob = (x: number, z: number, s: number) => fbm(x * s, z * s, 2) - 0.5;
