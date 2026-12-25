// Small builder shared by Yosemite and Zermatt: land shapes for the height functions, and hand-made structures with procedural wood, stone, bark and ice.
import * as THREE from 'three'; import { applySnow } from '../snow'; import { groundUniforms } from '../ground'; import { iceMat } from '../nature-mat'; import { n2, smooth, mix } from '../noise'; import type { Kit } from '../level-types';
export type V3 = [number, number, number];

// ---------- land ----------
/** A cliff band across the hill: the land above the line stands `h` higher. Steep where you are greedy, a ramp where you are careful. */
export interface Band { z: number; h: number; bow?: number /* how far the middle juts out */; easy: number /* side of the ramp: -1 left, 1 right */; a: number; b: number /* the ramp begins and is complete this many metres off centre, toward the easy side */; face?: number /* metres of run in the face */; ramp?: number }
export function bandAt(b: Band, d: number, z: number, x: number): number {
  const r = b.ramp ?? 46; if (z > b.z + 24) return b.h; if (z < b.z - 24 - r - 34) return 0; const e = smooth(b.a, b.b, d * b.easy), line = b.z - (b.bow ?? 6) * Math.exp(-d * d / 420) + (n2(x * 0.07 + b.z, 5) - 0.5) * 7 + e * r * 0.35, f = mix(b.face ?? 4.5, r, e), t = (line - z) / f;
  return b.h * (1 - 0.8 * smooth(0, 1, t) - 0.2 * smooth(0, 1, (line - z - f * 0.7) / 30));
}
/** A rounded dome of rock: long gentle back, short steep nose. */
export interface Dome { x: number; z: number; r: number; up: number; down: number; h: number }
export function domeAt(o: Dome, x: number, z: number): number { if (Math.abs(x - o.x) > o.r + 14 || z > o.z + o.up + 14 || z < o.z - o.down - 14) return 0; const big = o.h > 30; if (big) { const w = 26 * (n2(x * 0.016 + o.x, z * 0.016) - 0.5); x += w; z += w * 0.8; }
  const u = (x - o.x) / o.r, back = z > o.z, v = (z - o.z) / (back ? o.up : o.down), q2 = u * u + v * v; if (q2 >= 1) return 0; const k = 1 - q2, a = k * k, b = 1 - Math.pow(q2, 1.3), y = o.h * (back ? mix(a, b, smooth(0.9, 0.2, Math.abs(v)) * 0.55) : mix(a, b, 0.55)); if (!big) return y;
  const t = y / 9 + 1.6 * n2(x * 0.02, z * 0.02 + o.z), f = t - Math.floor(t); return y + 4.2 * (smooth(0.62, 1, f) - f) * smooth(0, 14, y); } // shells peeling off
/** Onion-skin sheets: long flat treads that end in a small curved step. */
export function sheets(x: number, z: number, period: number, a: number): number { const u = (-z + 16 * n2(x * 0.021, z * 0.006 + 40)) / period, f = u - Math.floor(u); return a * (f < 0.84 ? f / 0.84 : (1 - f) / 0.16) * (0.35 + 1.3 * n2(Math.floor(u) * 7.7, x * 0.03)); }

// ---------- structures ----------
export type Col = string | number; const cc = new THREE.Color(), va = new THREE.Vector3(), vb = new THREE.Vector3(), vn = new THREE.Vector3();
export type Look = 'wood' | 'stone' | 'slab' | 'bark' | 'plain' | 'glow' | 'ice';
/** Collects shapes of one look, in world coordinates (through `m`), into one mesh. uv is in metres. */
export class Bld {
  P: number[] = []; N: number[] = []; U: number[] = []; C: number[] = []; A: number[] = []; I: number[] = []; m = new THREE.Matrix4();
  constructor(public look: Look) {}
  /** Local frame: x right, y up, -z ahead for yaw 0. */
  at(x: number, y: number, z: number, yaw = 0, s = 1) { this.m.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -yaw, 0)), new THREE.Vector3(s, s, s)); return this; }
  private v(p: THREE.Vector3, n: THREE.Vector3, u: number, v: number, c: THREE.Color, ao: number, th: number) { this.P.push(p.x, p.y, p.z); this.N.push(n.x, n.y, n.z); this.U.push(u, v); this.C.push(c.r * ao, c.g * ao, c.b * ao); this.A.push(1, 0, 0.5, th); return this.P.length / 3 - 1; }
  /** Flat polygon, corners counter-clockwise seen from outside. */
  poly(q: V3[], col: Col, uv?: [number, number][]) {
    const w = q.map(p => new THREE.Vector3(...p).applyMatrix4(this.m)); vn.copy(va.subVectors(w[1], w[0])).cross(vb.subVectors(w[2], w[0])).normalize(); cc.set(col); const n = vn.clone(), side = Math.abs(n.y) > 0.8 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0).cross(n).normalize(), up = n.clone().cross(side).normalize();
    const id = w.map((p, i) => this.v(p, n, uv ? uv[i][0] : p.dot(side), uv ? uv[i][1] : p.dot(up), cc, 1, 0.5)); for (let i = 1; i < id.length - 1; i++) this.I.push(id[0], id[i], id[i + 1]); return this;
  }
  box(x: number, y: number, z: number, w: number, h: number, d: number, col: Col, rot?: [number, number, number]) {
    const keep = this.m.clone(); if (rot) this.m.multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(1, 1, 1))); const o: V3 = rot ? [0, 0, 0] : [x, y, z], a = o[0] - w / 2, b = o[0] + w / 2, c = o[1] - h / 2, e = o[1] + h / 2, f = o[2] - d / 2, g = o[2] + d / 2;
    this.poly([[a, c, g], [b, c, g], [b, e, g], [a, e, g]], col).poly([[b, c, f], [a, c, f], [a, e, f], [b, e, f]], col).poly([[b, c, g], [b, c, f], [b, e, f], [b, e, g]], col).poly([[a, c, f], [a, c, g], [a, e, g], [a, e, f]], col).poly([[a, e, g], [b, e, g], [b, e, f], [a, e, f]], col).poly([[a, c, f], [b, c, f], [b, c, g], [a, c, g]], col); this.m.copy(keep); return this;
  }
  /** Smooth sheet: f(i/nu, j/nv) gives a point; wrap closes it round u. flip turns it inside out. */
  sheet(nu: number, nv: number, f: (u: number, v: number) => V3, col: (u: number, v: number, p: V3) => [Col, number?, number?], o: { flip?: boolean; wrap?: boolean; su?: number; sv?: number } = {}) {
    const G: THREE.Vector3[] = [], L: V3[] = [], w = nu + 1; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = f(o.wrap && i === nu ? 0 : i / nu, j / nv); L.push(p); G.push(new THREE.Vector3(...p).applyMatrix4(this.m)); }
    const g = (i: number, j: number) => { if (o.wrap) i = ((i % nu) + nu) % nu; return G[Math.min(nv, Math.max(0, j)) * w + Math.min(nu, Math.max(0, i))]; }, base = this.P.length / 3; let run = 0;
    for (let j = 0; j <= nv; j++) { if (j) run += g(0, j).distanceTo(g(0, j - 1)); let al = 0; for (let i = 0; i <= nu; i++) { if (i) al += g(i, j).distanceTo(g(i - 1, j)); va.subVectors(g(i + 1, j), g(i - 1, j)); vb.subVectors(g(i, j + 1), g(i, j - 1)); vn.crossVectors(va, vb).normalize(); if (o.flip) vn.negate(); if (!isFinite(vn.x) || vn.lengthSq() < 0.5) vn.set(0, 1, 0); const [c, ao, th] = col(i / nu, j / nv, L[j * w + i]); cc.set(c); this.v(G[j * w + i], vn, al * (o.su ?? 1), run * (o.sv ?? 1), cc, ao ?? 1, th ?? 0.5); } }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = base + j * w + i, b = a + 1, c = a + w, d = c + 1; if (o.flip) this.I.push(a, c, b, b, c, d); else this.I.push(a, b, c, b, d, c); } return this;
  }
  /** Round bar from a to b. */
  bar(a: V3, b: V3, r0: number, r1 = r0, col: Col = '#888', n = 8, caps = true) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A).normalize(), u = (Math.abs(d.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)).cross(d).normalize(), w = d.clone().cross(u), at = (k: number, t: number): V3 => { const q = k * Math.PI * 2, r = mix(r0, r1, t), p = A.clone().lerp(B, t).addScaledVector(u, Math.cos(q) * r).addScaledVector(w, Math.sin(q) * r); return [p.x, p.y, p.z]; };
    this.sheet(n, 1, at, () => [col], { wrap: true }); if (caps) { const ring = (t: number) => Array.from({ length: n }, (_, i) => at(i / n, t)); if (r1 > 0.01) this.poly(ring(1), col); if (r0 > 0.01) this.poly(ring(0).reverse(), col); } return this;
  }
  /** Outline (x, y) counter-clockwise, extruded from z0 (near) to z1 (far, smaller). */
  extrude(q: [number, number][], z0: number, z1: number, col: Col, ends = true) { const n = q.length; if (ends) { this.poly(q.map(p => [p[0], p[1], z0]), col); this.poly(q.map(p => [p[0], p[1], z1] as V3).reverse(), col); } for (let i = 0; i < n; i++) { const a = q[i], b = q[(i + 1) % n]; this.poly([[a[0], a[1], z0], [a[0], a[1], z1], [b[0], b[1], z1], [b[0], b[1], z0]], col); } return this; }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2)); if (this.look === 'ice') g.setAttribute('aV', new THREE.Float32BufferAttribute(this.A, 4)); else g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3)); g.setIndex(this.I); return g; }
  mesh(snow = 0.95, mat?: THREE.Material): THREE.Mesh { const m = new THREE.Mesh(this.geo(), mat ?? lookMat(this.look, snow)); m.castShadow = this.look !== 'glow'; m.receiveShadow = true; return m; }
}
const PAT: Record<string, string> = {
  plain: 'float ph = kN(vU*3.)*.3; float pk = .86+.28*kN(vU*.9+vK.y);',
  wood: 'float row = floor(vU.y/.24), fy = fract(vU.y/.24); float ph = smoothstep(0.,.1,fy)*smoothstep(1.,.9,fy) + .35*kN(vec2(vU.x*1.3+row*7., vU.y*26.)); float pk = (.62+.5*kH(vec2(row,3.)))*(.72+.45*kN(vec2(vU.x*1.1+row*5., vU.y*24.)))*mix(.45,1.,smoothstep(0.,.09,fy));',
  stone: 'vec2 q = vU/vec2(.95,.48); float row = floor(q.y); q.x += kH(vec2(row,1.))*.8+.5*mod(row,2.)+(kN(vU*1.7)-.5)*.18; q.y += (kN(vU*1.3+9.)-.5)*.2; vec2 id = floor(q), f = fract(q); float ed = min(min(f.x,1.-f.x)*.95, min(f.y,1.-f.y)*.48); float ph = smoothstep(0.,.07,ed)*(.8+.4*kN(vU*5.)); float pk = mix(.42,.72+.5*kH(id),smoothstep(.01,.055,ed))*(.78+.4*kN(vU*4.));',
  slab: 'vec2 q = vU/vec2(.85,.62); float row = floor(q.y); q.x += kH(vec2(row,7.)); vec2 id = floor(q), f = fract(q); float ph = (1.-f.y)*.9+.25*kH(id+4.)+.2*kN(vU*6.); float pk = (.62+.62*kH(id))*(.8+.35*kN(vU*5.))*mix(.45,1.,smoothstep(0.,.1,f.y)*smoothstep(0.,.04,min(f.x,1.-f.x)));',
  bark: 'float fw = kN(vec2(vU.x*2.6+kN(vU*vec2(.8,.16))*2.2, vU.y*.26)); float ph = fw*2.2+kN(vec2(vU.x*9.,vU.y*.9))*.5; float pk = (.42+.85*smoothstep(.2,.75,fw))*(.75+.45*kN(vec2(vU.x*8.,vU.y*1.2)));',
};
const mats = new Map<string, THREE.Material>();
/** One material per look and snow amount. Glow is lamp light: update() keeps it in step with the hour. */
export function lookMat(look: Look, snow = 0.95): THREE.Material {
  const key = look + snow; let M = mats.get(key); if (M) return M; if (look === 'ice') M = iceMat({ deep: '#1f7fb8', pale: '#bfe4f4', snow, H: 8, rough: 0.16 });
  else if (look === 'glow') M = new THREE.MeshStandardMaterial({ color: 0x2a1c0e, vertexColors: true, emissive: 0xffa24a, emissiveIntensity: 1, roughness: 0.4 });
  else { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.FrontSide }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vU; varying vec3 vK;').replace('#include <project_vertex>', '#include <project_vertex>\nvU = uv; vK = (modelMatrix*vec4(transformed,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vU; varying vec3 vK; float kH(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float kN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(kH(i),kH(i+vec2(1,0)),f.x),mix(kH(i+vec2(0,1)),kH(i+vec2(1,1)),f.x),f.y);}')
        .replace('#include <color_fragment>', `#include <color_fragment>\n${PAT[look]} float kD = length(vViewPosition); diffuseColor.rgb *= mix(pk, .85, smoothstep(40.,160.,kD));`)
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ float k = .035*smoothstep(45.,6.,kD); if (k > 0.) { vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition), r1 = cross(dy,normal), r2 = cross(normal,dx); float dt = dot(dx,r1); normal = normalize(abs(dt)*normal - sign(dt)*(dFdx(ph)*k*r1 + dFdy(ph)*k*r2)); } }'); }; m.customProgramCacheKey = () => 'yk' + look; M = snow > 0 ? applySnow(m, snow) : m; }
  mats.set(key, M); return M;
}
/** Lamp-lit things: call once per level. */
export const warmth = () => groundUniforms.uPool.value as number;
export function keepWarm(k: Kit) { const m = lookMat('glow') as THREE.MeshStandardMaterial; k.add(new THREE.Object3D(), () => { m.emissiveIntensity = 0.15 + 2.4 * warmth(); }); }
/** Invisible name plate in the snow: the first time you ride over it, its name scores. */
export function spot(k: Kit, name: string, x: number, z: number, w: number, len: number) { const y0 = k.ground(x, z); k.patch(x, z, { w, len, yaw: 0, name, mesh: new THREE.Object3D(), h: (u, v) => k.ground(x + u, z - v) - y0 + 0.03 }); }
export { smooth, mix, n2 };
