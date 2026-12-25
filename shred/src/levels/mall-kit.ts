// Building blocks for the two invented places: a geometry collector with one lit material for everything solid, and shared shader pieces.
import * as THREE from 'three'; import { peakUniforms } from '../peaks';
export type V3 = [number, number, number];
/** uPow: shop power 0..1, uRed: emergency light, uDay: daylight through the roof, uT: seconds. Set from the air's `warm` (see mall.ts). */
export const mu = { uPow: { value: 1 }, uRed: { value: 0 }, uDay: { value: 0 }, uT: { value: 0 } };
export const fogU = () => ({ fogColor: { value: new THREE.Color() }, fogDensity: { value: 0.003 }, fogNear: { value: 1 }, fogFar: { value: 9e3 } });
export const NOISE = `float mH(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float mN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mH(i),mH(i+vec2(1,0)),f.x),mix(mH(i+vec2(0,1)),mH(i+vec2(1,1)),f.x),f.y);}
float mF(vec2 p){return mN(p)*.55+mN(p*2.1+7.)*.3+mN(p*4.3+3.)*.15;}
uniform float uPow,uRed,uDay,uT;`;
export const FOG = `uniform vec3 fogColor; uniform float fogDensity; float mFog(float d){ return max(1.-exp(-fogDensity*fogDensity*d*d),1.-exp(-fogDensity*.55*d)); }`;
/** m: emission mode. 0 mains, 1 red in a blackout, 2 always, 3 server rack, 4 flat windows, 5 running chevrons. */
export interface Skin { c?: string; e?: string; k?: number /* emissive strength */; m?: number; r?: number; metal?: number; snow?: number }
const tc = new THREE.Color();
export class Geo {
  P: number[] = []; N: number[] = []; C: number[] = []; E: number[] = []; M: number[] = []; I: number[] = [];
  get n() { return this.P.length / 3; }
  private skin(count: number, s: Skin) { tc.set(s.c ?? '#6b7078'); const c = [tc.r, tc.g, tc.b]; tc.set(s.e ?? '#000000'); const k = s.k ?? 1, e = [tc.r * k, tc.g * k, tc.b * k, s.m ?? 0], m = [s.r ?? 0.6, s.metal ?? 0, s.snow ?? 0]; for (let i = 0; i < count; i++) { this.C.push(...c); this.E.push(...e); this.M.push(...m); } }
  tri(a: V3, b: V3, c: V3, s: Skin = {}) { const o = this.n; const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z) || 1; for (const p of [a, b, c]) { this.P.push(...p); this.N.push(x / l, y / l, z / l); } this.I.push(o, o + 1, o + 2); this.skin(3, s); return this; }
  /** Anticlockwise seen from the front. */
  quad(a: V3, b: V3, c: V3, d: V3, s: Skin = {}) { const o = this.n, ux = c[0] - a[0], uy = c[1] - a[1], uz = c[2] - a[2], vx = d[0] - b[0], vy = d[1] - b[1], vz = d[2] - b[2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z) || 1; for (const p of [a, b, c, d]) { this.P.push(...p); this.N.push(x / l, y / l, z / l); } this.I.push(o, o + 1, o + 2, o, o + 2, o + 3); this.skin(4, s); return this; }
  /** Box about a centre with half sizes, turned by yaw (about y, positive to the right) and pitch (nose down positive). */
  box(c: V3, h: V3, s: Skin = {}, yaw = 0, pitch = 0, roll = 0) {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll); const q = (x: number, y: number, z: number): V3 => { x *= h[0]; y *= h[1]; z *= h[2]; let t = x * cr - y * sr; y = x * sr + y * cr; x = t; t = y * cp + z * sp; z = z * cp - y * sp; y = t; return [c[0] + x * cy - z * sy, c[1] + y, c[2] + x * sy + z * cy]; };
    const v = [q(-1, -1, -1), q(1, -1, -1), q(1, 1, -1), q(-1, 1, -1), q(-1, -1, 1), q(1, -1, 1), q(1, 1, 1), q(-1, 1, 1)]; this.quad(v[4], v[5], v[6], v[7], s); this.quad(v[1], v[0], v[3], v[2], s); this.quad(v[0], v[4], v[7], v[3], s); this.quad(v[5], v[1], v[2], v[6], s); this.quad(v[7], v[6], v[2], v[3], s); this.quad(v[0], v[1], v[5], v[4], s); return this;
  }
  /** Round bar through points; r may vary along it (t 0..1). */
  tube(pts: V3[], r: number | ((t: number) => number), s: Skin = {}, sides = 6, closed = false) {
    const n = pts.length, o = this.n, T = new THREE.Vector3(), U = new THREE.Vector3(0, 1, 0), A = new THREE.Vector3(), B = new THREE.Vector3(); for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)]; T.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); if (i === 0 && Math.abs(T.y) > 0.95) U.set(1, 0, 0); A.crossVectors(U, T).normalize(); if (A.lengthSq() < 0.1) A.set(1, 0, 0); B.crossVectors(T, A); U.copy(B); const R = typeof r === 'number' ? r : r(i / (n - 1)); for (let j = 0; j < sides; j++) { const w = j / sides * Math.PI * 2, x = Math.cos(w), y = Math.sin(w), nx = A.x * x + B.x * y, ny = A.y * x + B.y * y, nz = A.z * x + B.z * y; this.P.push(pts[i][0] + nx * R, pts[i][1] + ny * R, pts[i][2] + nz * R); this.N.push(nx, ny, nz); if (i < n - 1) { const p = o + i * sides + j, q = o + i * sides + (j + 1) % sides; this.I.push(p, q, p + sides, q, q + sides, p + sides); } } }
    if (closed) for (const [i, f] of [[0, 1], [n - 1, 0]]) for (let j = 1; j < sides - 1; j++) { const b = o + i * sides; if (f) this.I.push(b, b + j + 1, b + j); else this.I.push(b, b + j, b + j + 1); } this.skin(n * sides, s); return this;
  }
  /** Grid surface; faces along du x dv unless flipped. */
  sheet(nu: number, nv: number, f: (u: number, v: number) => V3, s: Skin | ((u: number, v: number) => Skin) = {}, flip = false) {
    const o = this.n, w = nu + 1; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, p = f(u, v), e = u > 0.99 ? -1e-3 : 1e-3, e2 = v > 0.99 ? -1e-3 : 1e-3, a = f(u + e, v), b = f(u, v + e2), k = Math.sign(e * e2), ux = a[0] - p[0], uy = a[1] - p[1], uz = a[2] - p[2], vx = b[0] - p[0], vy = b[1] - p[1], vz = b[2] - p[2]; let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = (Math.hypot(x, y, z) || 1) * (flip ? -1 : 1) * k; x /= l; y /= l; z /= l; this.P.push(...p); this.N.push(x, y, z); this.skin(1, typeof s === 'function' ? s(u, v) : s); if (i < nu && j < nv) { const q = o + j * w + i; if (flip) this.I.push(q, q + w, q + 1, q + 1, q + w, q + w + 1); else this.I.push(q, q + 1, q + w, q + 1, q + w + 1, q + w); } } return this;
  }
  geometry() { const g = new THREE.BufferGeometry(), f = (k: string, a: number[], s: number) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); f('position', this.P, 3); f('normal', this.N, 3); f('color', this.C, 3); f('aE', this.E, 4); f('aM', this.M, 3); g.setIndex(this.I); g.computeBoundingSphere(); return g; }
  mesh(double = false, shadow = true) { const m = new THREE.Mesh(this.geometry(), solid(double)); m.castShadow = shadow; m.receiveShadow = true; return m; }
}
const mats = new Map<string, THREE.MeshStandardMaterial>();
/** The one lit material: colour, emission and surface come from the vertices. `extra` GLSL may change diffuseColor and `snw` (vWp, vNw known). */
export function solid(double = false, extra = ''): THREE.MeshStandardMaterial {
  const key = double + extra; let m = mats.get(key); if (m) return m; m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0, emissive: 0xffffff, side: double ? THREE.DoubleSide : THREE.FrontSide });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, mu);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aE; attribute vec3 aM; varying vec4 vE; varying vec3 vM,vWp,vNw;').replace('#include <project_vertex>', '#include <project_vertex>\nvec4 wq = vec4(transformed,1.); vec3 wn=normal;\n#ifdef USE_INSTANCING\n wq = instanceMatrix*wq; wn=mat3(instanceMatrix)*wn;\n#endif\nvWp=(modelMatrix*wq).xyz; vE=aE; vM=aM; vNw=normalize(mat3(modelMatrix)*wn);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vE; varying vec3 vM,vWp,vNw; ${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n float mg=mF(vWp.xz*.7+vWp.y*.9); diffuseColor.rgb*=.72+.5*mg; float snw=vM.z*smoothstep(.35,.75,vNw.y+(mg-.5)*.7); ${extra} diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.9,.97),snw);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(clamp(vM.x+(mg-.5)*.25,.05,1.),.85,snw);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vM.y*(1.-snw);')
      .replace('#include <emissivemap_fragment>', `{ vec3 e=vE.rgb; float md=vE.a; if(md<.5) e*=uPow; else if(md<1.5) e=mix(e,vec3(1.,.06,.03)*max(e.r,max(e.g,e.b))*(.75+.25*sin(uT*2.6)),uRed); else if(md<2.5) {}
 else if(md<3.5){ vec2 q=vec2(vWp.z+vWp.x*.37,vWp.y); vec2 c=floor(q*vec2(9.,7.)); float h=mH(c); vec2 f=fract(q*vec2(9.,7.)); float on=step(.72,h)*step(.35,fract(h*17.+uT*(.4+h*2.)))*smoothstep(.5,.2,abs(f.x-.5))*smoothstep(.5,.25,abs(f.y-.5)); float far=smoothstep(60.,18.,distance(vWp,cameraPosition)); vec3 lc=h>.96?vec3(1.,.25,.1):h>.9?vec3(1.,.65,.15):vec3(.1,.75,1.); e=mix(vec3(.02,.12,.17),lc*2.2*on+vec3(.01,.03,.04),far)*(.25+.75*uPow)*vE.rgb; }
 else if(md<4.5){ vec2 q=vec2(vWp.z+vWp.x,vWp.y); e*=(.35+.65*uPow)*(.5+.6*mN(q*vec2(1.5,.4))); }
 else { float w=fract((vWp.z+vWp.x*.3)*.22+uT*.9); e*=.18+smoothstep(.0,.1,w)*smoothstep(.6,.3,w)*1.3; }
 totalEmissiveRadiance = e*(1.-snw); }`); };
  m.customProgramCacheKey = () => 'mallsolid' + extra; mats.set(key, m); return m;
}
/** Custom unlit surface with the level's fog. `body` writes vec4 o from vW (world), vU (uv), vN (normal), dist. */
export function glowMat(body: string, o: { uniforms?: Record<string, THREE.IUniform>; add?: boolean; blend?: boolean; attrs?: string; vert?: string /* may move p (local) */; frag?: string; double?: boolean; offset?: boolean; nofog?: boolean } = {}): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({ fog: true, transparent: !!(o.add || o.blend), depthWrite: !(o.add || o.blend), blending: o.add ? THREE.AdditiveBlending : o.blend ? THREE.NormalBlending : THREE.NoBlending, side: o.double ? THREE.DoubleSide : THREE.FrontSide, polygonOffset: !!o.offset, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: { ...fogU(), ...mu, ...peakUniforms, ...(o.uniforms || {}) },
    vertexShader: `varying vec3 vW,vN; varying vec2 vU; uniform float uT; ${o.attrs || ''}\nvoid main(){ vec3 p=position; vec3 n=normal; vU=uv; ${o.vert || ''}\n vec4 q=vec4(p,1.);\n#ifdef USE_INSTANCING\n q=instanceMatrix*q; n=mat3(instanceMatrix)*n;\n#endif\n vec4 w=modelMatrix*q; vW=w.xyz; vN=normalize(mat3(modelMatrix)*n); gl_Position=projectionMatrix*viewMatrix*w; ${o.offset ? 'gl_Position.z-=.0006*gl_Position.w;' : ''} }`,
    fragmentShader: `varying vec3 vW,vN; varying vec2 vU; ${NOISE} ${FOG} uniform vec3 uSunC,uSkyC,uGroundC,uSunD; uniform float uWarm,uNight; ${o.frag || ''}\nvoid main(){ vec4 o=vec4(0.,0.,0.,1.); float dist=distance(vW,cameraPosition); ${body}\n ${o.nofog ? '' : o.add ? 'o.rgb*=1.-mFog(dist);' : 'o.rgb=mix(o.rgb,fogColor,mFog(dist));'} gl_FragColor=o; }` });
}
