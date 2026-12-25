// Shared by Mammoth and Aspen Highlands: a small carpenter (boxes, beams, tubes merged into one draw), wind-blown snow, leaves and coin arcs.
import * as THREE from 'three'; import type { Kit, Pt } from '../level-types'; import { applySnow } from '../snow'; import { smooth } from '../noise';
type V = [number, number, number];
const GRAIN = `float kH(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);} float kN(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(kH(i),kH(i+vec3(1,0,0)),f.x),mix(kH(i+vec3(0,1,0)),kH(i+vec3(1,1,0)),f.x),f.y),mix(mix(kH(i+vec3(0,0,1)),kH(i+vec3(1,0,1)),f.x),mix(kH(i+vec3(0,1,1)),kH(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
let wood: THREE.MeshStandardMaterial | null = null, glow: THREE.MeshStandardMaterial | null = null, bare: THREE.MeshStandardMaterial | null = null;
/** Weathered timber, stone or iron: vertex colour with streaks along the grain (attribute aG = position along, across). */
function mat(snow: number): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0 });
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aG; varying vec3 vKG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvKG = aG;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vKG;\n' + GRAIN).replace('#include <color_fragment>', '#include <color_fragment>\n{ float g = kN(vec3(vKG.x*1.3, vKG.y*26., vKG.z*26.)), k = kN(vKG*vec3(.7,5.,5.)+9.); diffuseColor.rgb *= .62+.5*g*(.6+.4*k)+.32*k; }'); };
  m.customProgramCacheKey = () => 'mckit' + snow; return snow ? applySnow(m, snow, 0.22) : m;
}
export const timber = () => wood ??= mat(0.95), clean = () => bare ??= mat(0), lampMat = () => glow ??= new THREE.MeshStandardMaterial({ color: 0x2a1c0c, emissive: 0xffa246, emissiveIntensity: 2.1, roughness: 0.5 });
const tc = new THREE.Color(), mx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), up = new THREE.Vector3(0, 1, 0), va = new THREE.Vector3(), vb = new THREE.Vector3();
export class Shop {
  P: number[] = []; N: number[] = []; C: number[] = []; G: number[] = []; I: number[] = []; L: number[] = []; private seed = 7; private M = new THREE.Matrix4();
  rnd() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }
  /** Everything after this is placed in a frame at p, turned by yaw (0 = -z, positive right). */
  frame(p: V = [0, 0, 0], yaw = 0) { this.M.makeRotationY(-yaw).setPosition(...p); return this; }
  /** long: which local axis the grain follows. */
  add(g: THREE.BufferGeometry, m: THREE.Matrix4, c: string, long = 1, vary = 0.16) {
    const b = this.P.length / 3, p = g.attributes.position, n = g.attributes.normal, k = 1 - vary / 2 + vary * this.rnd(), o = this.rnd() * 90; tc.set(c).multiplyScalar(k); m.premultiply(this.M);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); va.set(x, y, z).applyMatrix4(m); vb.set(n.getX(i), n.getY(i), n.getZ(i)).transformDirection(m); this.P.push(va.x, va.y, va.z); this.N.push(vb.x, vb.y, vb.z); this.C.push(tc.r, tc.g, tc.b); const a = [x, y, z], s = [m.elements[0], m.elements[5], m.elements[10]]; void s; this.G.push(a[long] + o, a[(long + 1) % 3], a[(long + 2) % 3]); }
    const ix = g.index; if (ix) for (let i = 0; i < ix.count; i++) this.I.push(b + ix.getX(i)); else for (let i = 0; i < p.count; i++) this.I.push(b + i); return this;
  }
  box(p: V, s: V, c: string, r: V = [0, 0, 0], vary = 0.16) { const l = s[0] >= s[1] && s[0] >= s[2] ? 0 : s[1] >= s[2] ? 1 : 2; return this.add(new THREE.BoxGeometry(...s), mx.compose(va.set(...p), q.setFromEuler(e.set(...r)), vb.set(1, 1, 1)).clone(), c, l, vary); }
  /** Square or round timber from a to b. */
  beam(a: V, b: V, w: number, c: string, round = 0, w2 = w) { va.set(...a); vb.set(...b); const l = va.distanceTo(vb), g = round ? new THREE.CylinderGeometry(w2 / 2, w / 2, l, round) : new THREE.BoxGeometry(w, l, w2); const d = vb.clone().sub(va).normalize(), m = new THREE.Matrix4().compose(va.clone().add(vb).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(up, d), new THREE.Vector3(1, 1, 1)); return this.add(g, m, c, 1); }
  /** Flat sheet with corners a b c d (counter clockwise seen from outside). */
  quad(a: V, b: V, c: V, d: V, col: string) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...d], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals(); return this.add(g, new THREE.Matrix4(), col, 0); }
  /** Lit window pane. */
  lamp(p: V, s: V) { va.set(...p).applyMatrix4(this.M); this.L.push(va.x, va.y, va.z, ...s, Math.atan2(this.M.elements[8], this.M.elements[0])); return this; }
  mesh(m: THREE.Material = timber()): THREE.Object3D {
    const o = new THREE.Group(), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3)); g.setAttribute('aG', new THREE.Float32BufferAttribute(this.G, 3)); g.setIndex(this.I); g.computeBoundingSphere(); const a = new THREE.Mesh(g, m); a.castShadow = a.receiveShadow = true; o.add(a);
    if (this.L.length) { const n = this.L.length / 7, w = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), lampMat(), n); for (let i = 0; i < n; i++) { const l = this.L.slice(i * 7, i * 7 + 7); w.setMatrixAt(i, mx.compose(va.set(l[0], l[1], l[2]), q.setFromEuler(e.set(0, l[6], 0)), vb.set(l[3], l[4], l[5]))); } w.computeBoundingSphere(); o.add(w); } return o;
  }
}
/** Coins along the flight you get leaving x,z at v m/s with vy upward. */
export function arc(k: Kit, x: number, z: number, o: { v?: number; vy?: number; yaw?: number; n?: number; up?: number; dt?: number } = {}) { const { v = 19, vy = 5, yaw = 0, n = 7, up: h = 0.9, dt = 0.14 } = o, y0 = k.ground(x, z), P: Pt[] = []; for (let i = 0; i < n; i++) { const t = 0.12 + i * dt, a = x + Math.sin(yaw) * v * t, b = z - Math.cos(yaw) * v * t, g = k.ground(a, b); P.push([a, Math.max(0.9, y0 + vy * t - 7 * t * t + h - g), b]); } k.coins(P); }
const WN = `float H(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float N(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(H(i),H(i+vec2(1,0)),f.x),mix(H(i+vec2(0,1)),H(i+vec2(1,1)),f.x),f.y);}`;
/** Snow smoking along the ground: a sheet laid over the land with streaks that race downwind. */
export function drift(k: Kit, x0: number, x1: number, z0: number, z1: number, wind: [number, number], amt: number, fade: (x: number, z: number) => number = () => 1) {
  const nx = Math.round((x1 - x0) / 4), nz = Math.round((z1 - z0) / 4), P: number[] = [], A: number[] = [], I: number[] = []; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = x0 + (x1 - x0) * i / nx, z = z0 + (z1 - z0) * j / nz, y = Math.max(k.ground(x, z), (k.ground(x - 1.5, z) + k.ground(x + 1.5, z)) / 2, (k.ground(x, z - 1.5) + k.ground(x, z + 1.5)) / 2); P.push(x, y + 0.34, z); const u = i / nx, v = j / nz; A.push(fade(x, z) * smooth(0, 0.12, u) * smooth(1, 0.88, u) * smooth(0, 0.1, v) * smooth(1, 0.9, v)); if (i < nx && j < nz) { const a = j * (nx + 1) + i; I.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('a', new THREE.Float32BufferAttribute(A, 1)); g.setIndex(I); g.computeBoundingSphere(); sheet(k, g, wind, amt, 0);
}
/** Plume torn off a crest: a ribbon standing on the line pts, leaning downwind. */
export function plume(k: Kit, pts: [number, number, number][], rise: number, reach: [number, number], amt: number) {
  const P: number[] = [], A: number[] = [], I: number[] = [], m = 6; pts.forEach(([x, y, z], i) => { for (let j = 0; j <= m; j++) { const t = j / m; P.push(x + reach[0] * t, y - 0.3 + rise * Math.sin(t * 2.0) * (0.7 + 0.3 * Math.sin(x * 0.11)), z + reach[1] * t); A.push(smooth(0, 0.08, t) * smooth(1, 0.25, t) * smooth(0, 3, i) * smooth(pts.length - 1, pts.length - 4, i)); } if (i < pts.length - 1) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j; I.push(a, a + m + 1, a + 1, a + 1, a + m + 1, a + m + 2); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('a', new THREE.Float32BufferAttribute(A, 1)); g.setIndex(I); g.computeBoundingSphere(); sheet(k, g, reach, amt, 1);
}
function sheet(k: Kit, g: THREE.BufferGeometry, w: [number, number], amt: number, tall: number) {
  const l = Math.hypot(...w), u = { t: { value: 0 }, w: { value: new THREE.Vector2(w[0] / l, w[1] / l) }, c: { value: new THREE.Color(1, 1, 1) }, k: { value: amt }, tall: { value: tall } };
  const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'attribute float a; varying float q; varying vec3 v; void main(){ q=a; v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying float q; varying vec3 v; uniform float t,k,tall; uniform vec2 w; uniform vec3 c; ${WN}
void main(){ vec2 p=v.xz; float al=dot(p,w), ac=dot(p,vec2(-w.y,w.x))+tall*v.y*.8; ac+=2.2*N(vec2(al*.05-t*.5,ac*.06)); float s=N(vec2(al*.09-t*1.25,ac*.75))*.6+N(vec2(al*.22-t*2.6,ac*2.1))*.4; float b=N(vec2(al*.03-t*.42,ac*.045+t*.05)); float d=distance(cameraPosition,v); float f=smoothstep(.46,.82,s)*smoothstep(.34,.72,b)*q*smoothstep(1.5,9.,d)*smoothstep(260.,120.,d); gl_FragColor=vec4(c,f*k); }` });
  const o = new THREE.Mesh(g, m); o.renderOrder = 3; o.frustumCulled = true; o.onBeforeRender = (_r, sc) => { const f = (sc as THREE.Scene).fog as THREE.FogExp2 | null; if (f) { const a = Math.max(f.color.r, f.color.g, f.color.b), s = a > 0.35 ? 1.25 : 1.6; u.c.value.copy(f.color).multiplyScalar(s).lerp(tc.setRGB(a * s, a * s, a * s), 0.45); } }; k.add(o, t => { u.t.value = t; });
}
/** Tapered tube through points with a radius per point, for trunks, tusks and roots. */
export function tube(s: Shop, pts: V[], r: (t: number) => number, c: string, sides = 10, seg = 20) {
  const cv = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), F = cv.computeFrenetFrames(seg), P: number[] = [], N: number[] = [], I: number[] = []; for (let i = 0; i <= seg; i++) { const p = cv.getPoint(i / seg), R = r(i / seg); for (let j = 0; j <= sides; j++) { const a = j / sides * Math.PI * 2, x = Math.cos(a), y = Math.sin(a), n = F.normals[i], b = F.binormals[i], X = n.x * x + b.x * y, Y = n.y * x + b.y * y, Z = n.z * x + b.z * y; P.push(p.x + X * R, p.y + Y * R, p.z + Z * R); N.push(X, Y, Z); if (i < seg && j < sides) { const q0 = i * (sides + 1) + j; I.push(q0, q0 + 1, q0 + sides + 1, q0 + 1, q0 + sides + 2, q0 + sides + 1); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return s.add(g, new THREE.Matrix4(), c, 1);
}
/** Natural hits, used inside height(). Wind lip: rolls up over len metres to h, breaks off sharply downhill of zl. */
export interface Lip { x: number; z: number; w: number; len: number; h: number; cut?: number }
export function lips(L: Lip[], x: number, z: number): number { let y = 0; for (const l of L) { const v = z - l.z, c = l.cut ?? 3; if (v > l.len || v < -c) continue; const a = Math.abs(x - l.x) / (l.w / 2); if (a >= 1) continue; const t = 1 - v / l.len; y += l.h * (v >= 0 ? t * t : 1 - smooth(0, c, -v)) * smooth(1, 0.55, a); } return y; }
