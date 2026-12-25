// Geometry builder and the one material behind every park feature. Everything is made in code: bevelled boxes, tubes, plates and shells whose
// vertices know where they sit on their own face, so the shader can chip paint at edges, run wood grain along planks and corrugate steel.
import * as THREE from 'three';
import { atlasTexture, atlasRect, type Art } from './jibs-atlas';

/** Surface classes, read by the shader. */
export const M = { matte: 0, paint: 1, steel: 2, wood: 3, snow: 4, glow: 5, glass: 6, concrete: 7, rubber: 8, bark: 9, ice: 10, plastic: 11, corr: 12, dye: 13, bone: 14, gloss: 15, rock: 16, holo: 17, log: 18, panel: 19 } as const;
export type Mat = keyof typeof M;
/** How a part looks. snow: settled snow 0..1; wear: 0..1; ch: light channel for M.glow; grain: force the long axis of a face. */
export interface Look { c?: string; m?: Mat; snow?: number; wear?: number; ch?: number; a?: number }
type V3 = [number, number, number];
const col = new THREE.Color(), cache = new Map<string, V3>();
const rgb = (c: string): V3 => { let v = cache.get(c); if (!v) { col.set(c); cache.set(c, v = [col.r, col.g, col.b]); } return v; };
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, add = (a: V3, b: V3, s = 1): V3 => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const dist = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

export class Mesh {
  P: number[] = []; N: number[] = []; C: number[] = []; S: number[] = []; F: number[] = []; U: number[] = []; I: number[] = [];
  private m = new THREE.Matrix4(); private nm = new THREE.Matrix3(); private stack: THREE.Matrix4[] = []; private v = new THREE.Vector3(); private flip = false;
  get tris() { return this.I.length / 3; }
  /** Draw inside a moved, turned (radians, YXZ) and scaled frame. */
  at(p: V3, r: V3 | THREE.Matrix4 | null, fn: () => void, s: number | V3 = 1): void {
    this.stack.push(this.m.clone()); const t = r instanceof THREE.Matrix4 ? r.clone() : new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(r?.[0] ?? 0, r?.[1] ?? 0, r?.[2] ?? 0, 'YXZ'));
    if (s !== 1) t.multiply(typeof s === 'number' ? new THREE.Matrix4().makeScale(s, s, s) : new THREE.Matrix4().makeScale(...s));
    const q = new THREE.Matrix4().makeTranslation(...p).multiply(t); this.m.multiply(q); this.sync(); fn(); this.m = this.stack.pop()!; this.sync();
  }
  private sync() { this.nm.getNormalMatrix(this.m); this.flip = this.m.determinant() < 0; }
  vert(p: V3, n: V3, f: [number, number, number, number], l: Look, uv: [number, number] = [-1, -1], shade = 1): number {
    const i = this.P.length / 3; this.v.set(...p).applyMatrix4(this.m); this.P.push(this.v.x, this.v.y, this.v.z);
    this.v.set(...n).applyMatrix3(this.nm).normalize(); if (!(this.v.lengthSq() > 0.5)) this.v.set(0, 1, 0); this.N.push(this.v.x * 127, this.v.y * 127, this.v.z * 127, 0);
    const c = rgb(l.c ?? '#ffffff'); for (let k = 0; k < 3; k++) this.C.push(Math.sqrt(Math.max(0, Math.min(1, c[k] * shade))) * 255); this.C.push((l.a ?? 1) * 255);
    this.S.push((l.snow ?? 0) * 255, (l.wear ?? 0.5) * 255, M[l.m ?? 'paint'] * 10 + 5, l.ch ?? 0); this.F.push(...f); this.U.push(...uv); return i;
  }
  tri(a: number, b: number, c: number) { if (this.flip) this.I.push(a, c, b); else this.I.push(a, b, c); }
  /** Flat quad a b c d, anticlockwise from outside. a->b is the face's first axis, a->d its second (grain runs along the second). */
  quad(a: V3, b: V3, c: V3, d: V3, l: Look = {}, o: { n?: [V3, V3, V3, V3]; uv?: [number, number, number, number]; edge?: boolean; shade?: [number, number] } = {}): void {
    let n = norm(cross(sub(b, a), sub(d, a))); if (!isFinite(n[0]) || Math.hypot(...n) < 0.5) n = norm(cross(sub(c, b), sub(d, b)));
    const w = dist(a, b), h = dist(a, d), q = o.n ?? [n, n, n, n], r = o.uv, s = o.shade ?? [1, 1], e = o.edge;
    const i = this.vert(a, q[0], e ? [0, 0, 1, h] : [0, 0, w, h], l, r && [r[0], r[1]], s[0]); this.vert(b, q[1], e ? [0, 0, 1, h] : [w, 0, w, h], l, r && [r[2], r[1]], s[0]);
    this.vert(c, q[2], e ? [0, h, 1, h] : [w, h, w, h], l, r && [r[2], r[3]], s[1]); this.vert(d, q[3], e ? [0, h, 1, h] : [0, h, w, h], l, r && [r[0], r[3]], s[1]); this.tri(i, i + 1, i + 2); this.tri(i, i + 2, i + 3);
  }
  /** Box by centre and full size, edges rounded by b metres. Grain follows the longest side. */
  box(p: V3, s: V3, l: Look = {}, b = 0.015, r?: V3): void {
    if (r) { this.at(p, r, () => this.box([0, 0, 0], s, l, b)); return; }
    const h: V3 = [s[0] / 2, s[1] / 2, s[2] / 2]; b = Math.min(b, h[0] * 0.45, h[1] * 0.45, h[2] * 0.45); const pt = (x: number, y: number, z: number, ax: number): V3 => { // corner signs, inset away from face axis ax
      const q: V3 = [x, y, z]; return [p[0] + q[0] * (h[0] - (ax === 0 ? 0 : b)), p[1] + q[1] * (h[1] - (ax === 1 ? 0 : b)), p[2] + q[2] * (h[2] - (ax === 2 ? 0 : b))]; };
    for (let ax = 0; ax < 3; ax++) for (const g of [1, -1]) {
      let u = (ax + 1) % 3, v = (ax + 2) % 3; const turn = s[u] > s[v]; const c = (a: number, d: number): V3 => { const q: V3 = [0, 0, 0]; q[ax] = g; q[u] = a; q[v] = d; return pt(q[0], q[1], q[2], ax); };
      const f: V3[] = g > 0 ? [c(-1, -1), c(1, -1), c(1, 1), c(-1, 1)] : [c(-1, -1), c(-1, 1), c(1, 1), c(1, -1)]; const long = (g > 0) === turn; if (long) f.push(f.shift()!); void v; u = 0; this.quad(f[0], f[1], f[2], f[3], l);
    }
    if (b < 0.004) return;
    for (let ax = 0; ax < 3; ax++) { const u = (ax + 1) % 3, v = (ax + 2) % 3; for (const a of [1, -1]) for (const d of [1, -1]) { // edge along ax between faces +-u and +-v
      const q = (t: number, face: number): V3 => { const w: V3 = [0, 0, 0]; w[ax] = t; w[u] = a; w[v] = d; return pt(w[0], w[1], w[2], face); }, nu: V3 = [0, 0, 0], nv: V3 = [0, 0, 0]; nu[u] = a; nv[v] = d;
      const A = q(-1, u), B = q(-1, v), C2 = q(1, v), D = q(1, u); if (a * d > 0) this.quad(A, D, C2, B, l, { n: [nu, nu, nv, nv], edge: true }); else this.quad(A, B, C2, D, l, { n: [nu, nv, nv, nu], edge: true }); } }
    for (const x of [1, -1]) for (const y of [1, -1]) for (const z of [1, -1]) { const i = this.vert(pt(x, y, z, 0), [x, 0, 0], [0, 0, 1, 1], l); this.vert(pt(x, y, z, 1), [0, y, 0], [0, 0, 1, 1], l); this.vert(pt(x, y, z, 2), [0, 0, z], [0, 0, 1, 1], l); if (x * y * z > 0) this.tri(i, i + 1, i + 2); else this.tri(i, i + 2, i + 1); }
  }
  /** Tube along points. r may vary with t (0..1). */
  tube(pts: V3[], r: number | ((t: number) => number), l: Look = {}, o: { sides?: number; cap?: boolean; closed?: boolean; up?: V3; flat?: number; stripe?: (t: number) => string } = {}): void {
    const n = pts.length, S = o.sides ?? 8, R = typeof r === 'number' ? () => r : r; let up: V3 = o.up ?? [0, 1, 0], len = 0; const base = this.P.length / 3; const T = (i: number) => o.closed ? norm(sub(pts[(i + 1) % n], pts[(i + n - 1) % n])) : norm(sub(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)]));
    let total = 0; for (let i = 1; i < n; i++) total += dist(pts[i], pts[i - 1]); if (o.closed) total += dist(pts[0], pts[n - 1]);
    const rings = o.closed ? n + 1 : n; let side = cross(T(0), up); if (Math.hypot(...side) < 0.05) side = cross(T(0), [1, 0, 0]); side = norm(side);
    for (let j = 0; j < rings; j++) { const i = j % n, t = T(i); if (j) len += dist(pts[i], pts[(j - 1) % n]); side = norm(add(side, t, -(side[0] * t[0] + side[1] * t[1] + side[2] * t[2]))); up = cross(side, t); const rr = R(j / (rings - 1)), lk = o.stripe ? { ...l, c: o.stripe(j / (rings - 1)) } : l;
      for (let q = 0; q <= S; q++) { const a = q / S * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = o.flat ?? 1, nn = norm([side[0] * c + up[0] * s / k, side[1] * c + up[1] * s / k, side[2] * c + up[2] * s / k]); this.vert(add(add(pts[i], side, c * rr), up, s * rr * k), nn, [rr * a + 0.3, len + 0.3, 99, total + 0.6], lk); } }
    for (let j = 0; j < rings - 1; j++) for (let q = 0; q < S; q++) { const a = base + j * (S + 1) + q, b = a + S + 1; this.tri(a, a + 1, b); this.tri(a + 1, b + 1, b); }
    if (o.cap !== false && !o.closed) for (const e of [0, n - 1]) { const t = T(e), nn: V3 = e ? t : [-t[0], -t[1], -t[2]], c = this.vert(pts[e], nn, [0.3, 0.3, 99, 99], l), k = base + (e ? n - 1 : 0) * (S + 1), first = this.P.length / 3; void c; const iv = this.m.clone().invert(), w = new THREE.Vector3();
      for (let q = 0; q <= S; q++) { w.fromArray(this.P, (k + q) * 3).applyMatrix4(iv); this.vert([w.x, w.y, w.z], nn, [0, 0.3, 99, 99], l); } for (let q = 0; q < S; q++) if (e) this.tri(c, first + q, first + q + 1); else this.tri(c, first + q + 1, first + q); }
  }
  /** Cylinder standing on p. */
  cyl(p: V3, r: number, h: number, l: Look = {}, sides = 14, r2 = r): void { this.tube([p, [p[0], p[1] + h, p[2]]], t => r + (r2 - r) * t, l, { sides, up: [0, 0, 1] }); }
  /** Any smooth sheet p(s,t), s and t 0..1. Two-sided when thick is given (metres along the normal). */
  sheet(p: (s: number, t: number) => V3, ns: number, nt: number, l: Look | ((s: number, t: number) => Look), o: { thick?: number; size?: [number, number]; wrap?: boolean; shade?: (s: number, t: number) => number; skip?: (s: number, t: number) => boolean } = {}): void {
    const e = 1e-3, L = typeof l === 'function' ? l : () => l, sz = o.size ?? [dist(p(0, 0.5), p(1, 0.5)), dist(p(0.5, 0), p(0.5, 1))], nrm: V3[] = [], pos: V3[] = [];
    for (let j = 0; j <= nt; j++) for (let i = 0; i <= ns; i++) { const s = i / ns, t = j / nt; pos.push(p(s, t)); const s0 = o.wrap ? s - e : Math.max(0, s - e), s1 = o.wrap ? s + e : Math.min(1, s + e), t0 = Math.max(0, t - e), t1 = Math.min(1, t + e); let n = cross(sub(p(s1, t), p(s0, t)), sub(p(s, t1), p(s, t0))); if (Math.hypot(...n) < 1e-8) { const q = Math.max(0.03, Math.min(0.97, t)), a = Math.max(0.03, Math.min(0.97, s)), h = 0.02; n = cross(sub(p(a + h, q), p(a - h, q)), sub(p(a, q + h), p(a, q - h))); if (Math.hypot(...n) < 1e-9) n = [0, 1, 0]; } nrm.push(norm(n)); }
    const lay = (off: number, g: number) => { const base = this.P.length / 3; for (let j = 0; j <= nt; j++) for (let i = 0; i <= ns; i++) { const k = j * (ns + 1) + i, s = i / ns, t = j / nt, n = nrm[k]; this.vert(add(pos[k], n, off), [n[0] * g, n[1] * g, n[2] * g], [s * sz[0], t * sz[1], sz[0], sz[1]], L(s, t), [-1, -1], o.shade?.(s, t) ?? 1); }
      for (let j = 0; j < nt; j++) for (let i = 0; i < ns; i++) { if (o.skip?.((i + 0.5) / ns, (j + 0.5) / nt)) continue; const a = base + j * (ns + 1) + i, b = a + ns + 1; if (g > 0) { this.tri(a, a + 1, b + 1); this.tri(a, b + 1, b); } else { this.tri(a, b + 1, a + 1); this.tri(a, b, b + 1); } } };
    lay(0, 1); if (!o.thick) return; lay(-o.thick, -1); const T = o.thick, W = ns + 1, rim = (a: number, b: number, s: number, t: number) => { const A = pos[a], B = pos[b]; this.quad(A, add(A, nrm[a], -T), add(B, nrm[b], -T), B, L(s, t), { edge: true }); };
    if (!o.wrap) for (let j = 0; j < nt; j++) { rim(j * W, (j + 1) * W, 0, j / nt); rim((j + 1) * W + ns, j * W + ns, 1, j / nt); } for (let i = 0; i < ns; i++) { rim(i + 1, i, i / ns, 0); rim(nt * W + i, nt * W + i + 1, i / ns, 1); }
  }
  /** Lumpy ball; good for rocks, snow clods, bulbs. */
  ball(p: V3, r: number | V3, l: Look = {}, seg = 8, lump = 0, seed = 1): void { const R: V3 = typeof r === 'number' ? [r, r, r] : r, H = (x: number, y: number, z: number) => Math.sin(x * 3.1 + seed * 7.7) * Math.sin(y * 2.7 + seed * 3.1) * Math.sin(z * 3.7 + seed * 1.9);
    this.sheet((s, t) => { const a = -s * Math.PI * 2, b = (t - 0.5) * Math.PI, x = Math.cos(a) * Math.cos(b), y = Math.sin(b), z = Math.sin(a) * Math.cos(b), k = 1 + lump * H(x * 1.3, y * 1.3, z * 1.3); return [p[0] + x * R[0] * k, p[1] + y * R[1] * k, p[2] + z * R[2] * k]; }, seg, Math.max(4, seg >> 1), l, { wrap: true, size: [R[0] * 6, R[1] * 3] }); }
  /** Prism: outline in the xy plane (anticlockwise seen from +z), pushed from z0 to z1. */
  prism(o: [number, number][], z0: number, z1: number, l: Look = {}, side: Look = l): void {
    const n = o.length, tr = THREE.ShapeUtils.triangulateShape(o.map(p => new THREE.Vector2(...p)), []); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of o) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    for (const [z, g] of [[z1, 1], [z0, -1]]) { const b = this.P.length / 3; for (const [x, y] of o) this.vert([x, y, z], [0, 0, g], [x - x0, y - y0, x1 - x0, y1 - y0], l); for (const t of tr) if (g > 0) this.tri(b + t[0], b + t[1], b + t[2]); else this.tri(b + t[0], b + t[2], b + t[1]); }
    for (let i = 0; i < n; i++) { const a = o[i], b = o[(i + 1) % n]; this.quad([a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1], side); }
  }
  /** Picture from the sticker atlas on a flat spot: centre, right and up directions, width; height follows the picture. Lay it a few mm proud. */
  decal(id: Art, p: V3, right: V3, up: V3, w: number, l: Look = {}, h?: number): void { const r = atlasRect(id), hh = h ?? w * r.h / r.w, x = norm(right), y = norm(up), c = (a: number, b: number): V3 => add(add(p, x, a * w / 2), y, b * hh / 2); this.quad(c(-1, -1), c(1, -1), c(1, 1), c(-1, 1), { m: 'paint', wear: 0.35, ...l }, { uv: [r.u0, r.v0, r.u1, r.v1] }); }
  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry(), n = this.P.length / 3; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(this.N), 4, true)); g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(this.C), 4, true));
    g.setAttribute('aS', new THREE.BufferAttribute(new Uint8Array(this.S), 4)); g.setAttribute('aF', new THREE.BufferAttribute(new Float32Array(this.F), 4)); g.setAttribute('aT', new THREE.BufferAttribute(new Float32Array(this.U), 2)); g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(this.I) : new Uint16Array(this.I), 1)); g.computeBoundingSphere(); return g;
  }
}

// ---------------------------------------------------------------- material
/** Shared by all features. The engine may set snow (linear colour), spark and glow (0.3 by day .. 1.2 at night). */
export const jibUniforms = { uSnowJ: { value: new THREE.Color(0.86, 0.9, 0.95) }, uSparkJ: { value: 1 }, uGlowJ: { value: 1 }, uTimeJ: { value: 0 }, uAtlas: { value: null as THREE.Texture | null } };
const TABLE: [number, number][] = [[.85, 0], [.42, 0], [.3, 1], [.72, 0], [.82, 0], [.4, 0], [.06, .1], [.9, 0], [.88, 0], [.95, 0], [.1, 0], [.34, 0], [.48, 0], [.8, 0], [.6, 0], [.16, 0], [.95, 0], [.3, 0], [.78, 0], [.38, .55]];
const HEAD = `
varying vec4 vF, vS; varying vec3 vL, vW; varying vec2 vT; uniform vec3 uSnowJ; uniform float uSparkJ, uGlowJ, uTimeJ; uniform float uCh[24]; uniform sampler2D uAtlas;
const vec2 KT[20] = vec2[20](${TABLE.map(t => `vec2(${t[0].toFixed(2)},${t[1].toFixed(2)})`).join(',')});
float jH(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float jN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(jH(i),jH(i+vec2(1,0)),f.x),mix(jH(i+vec2(0,1)),jH(i+vec2(1,1)),f.x),f.y);}
float jF(vec2 p){return jN(p)*.55+jN(p*2.1+7.)*.3+jN(p*4.3+3.)*.15;}
float jR, jM, jSn; int jC; float jB;`;
const BODY = `
{ jC = int(vS.z * .1); vec2 k = KT[clamp(jC,0,19)]; jR = k.x; jM = k.y; jB = 0.; float dist = length(vViewPosition), near = smoothstep(46., 10., dist), wear = vS.y / 255.;
 vec4 art = texture2D(uAtlas, max(vT, vec2(0.))); if (vT.x >= 0.) { if (art.a < .5) discard; diffuseColor.rgb = art.rgb / art.a; }
 vec2 f = vF.xy, sd = vL.xz * .37 + vL.y * .61; float e = min(min(f.x, vF.z - f.x), min(f.y, vF.w - f.y)); vec3 base = diffuseColor.rgb;
 if (jC == 1 || jC == 12 || jC == 19) { float n = jF(f * 7. + floor(sd)), big = jN(f * .9 + 3.7); float chip = smoothstep(.02, -.004, e - (.004 + .05 * wear * wear) * smoothstep(.42, .8, n));
  chip = max(chip, wear * smoothstep(.80, .83, jN(f * vec2(5., 3.) + 11.) * .8 + .28 * n - .10 * (1. - wear))); float scr = smoothstep(.86, .95, jN(vec2(f.x * 55., f.y * 1.3) + 5.)) * smoothstep(.45, .7, big) * wear * near; chip *= step(.02, wear);
  base *= .9 + .2 * big; base = mix(base, base * .62 + vec3(.05, .035, .02), .35 * wear * smoothstep(.5, .9, jF(f * 1.7 + 20.)));
  if (jC == 12) { float w = sin(f.x * 22.4); jB = smoothstep(-.35, .35, w) * .03; base *= .72 + .28 * smoothstep(-.8, .3, w); }
  if (jC == 19) { vec2 q = fract(f / vec2(1.05, .72)), s = min(q, 1. - q) * vec2(1.05, .72); float seam = smoothstep(.012, .004, min(s.x, s.y)); vec2 rv = abs(fract(f / .09) - .5) * .09; float rivet = smoothstep(.012, .006, length(rv)) * smoothstep(.05, .03, min(s.x, s.y)) * smoothstep(.015, .025, min(s.x, s.y)) * near; base *= (1. - .5 * seam) * (1. - .25 * rivet) * (.9 + .16 * jH(floor(f / vec2(1.05, .72)))); jB = rivet * .003; }
  vec3 steel = mix(vec3(.45, .46, .48), vec3(.20, .085, .035), smoothstep(.35, .65, jN(f * 23.))); base = mix(base, steel, chip * .92); base = mix(base, base * 1.25 + .06, scr * .6); jR = mix(jR, .5, chip); jM = mix(jM, .55, chip); jR += .12 * (n - .5); }
 else if (jC == 2) { float s = jN(vec2(f.x * 70., f.y * 2.)); base *= .82 + .3 * s * near + .1 * jN(f * 2.); jR += .16 * (jN(f * 3.) - .4) + .1 * s; base = mix(base, vec3(.16, .075, .035), wear * wear * smoothstep(.62, .8, jF(f * 3.1 + 9.)) * .8); }
 else if (jC == 3) { float pw = .15, id = floor(f.x / pw + .001), q = fract(f.x / pw); float g = jN(vec2(f.x * 48. + id * 9., f.y * 2.2 + id * 5.)), kn = jN(vec2(f.x * 9. + id * 3., f.y * 1.4)); base *= (.72 + .34 * jH(vec2(id, 3.7))) * (.78 + .34 * g); base = mix(base, base * .45, smoothstep(.86, .95, kn) * near);
  float gap = smoothstep(.07, .02, min(q, 1. - q)) * step(pw * 1.6, vF.z); base *= 1. - .72 * gap; jB = -.006 * gap + .0015 * g; base = mix(base, vec3(dot(base, vec3(.33))) * 1.15 + .02, .35 * wear * smoothstep(.3, .8, jN(f * vec2(3., .7)))); float wx = smoothstep(.03, .0, e) * wear; base = mix(base, base * 1.5 + .03, wx * .5); }
 else if (jC == 7) { base *= .8 + .3 * jF(f * 3.) - .12 * smoothstep(.6, .8, jN(f * vec2(7., .7))); jB = .003 * jN(f * 30.); }
 else if (jC == 8) { base *= .8 + .4 * jN(f * 6.); jB = .012 * step(.5, fract(f.y * 5.)) * step(.5, fract(f.x * 3. + floor(f.y * 5.) * .5)); }
 else if (jC == 9) { float r = abs(jN(vec2(f.x * 9., f.y * 1.5)) - .5) * 2., r2 = abs(jN(vec2(f.x * 21., f.y * 4.)) - .5) * 2.; float h = min(r * 1.5, 1.) * .7 + r2 * .3; base *= .34 + .95 * h; jB = h * .035; }
 else if (jC == 18) { float g = jN(vec2(f.x * 40., f.y * 1.8)); base *= .74 + .4 * g; float ck = smoothstep(.05, .0, abs(jN(vec2(f.x * 6., f.y * .5)) - .5)); base *= 1. - .55 * ck; jB = .002 * g - .006 * ck; }
 else if (jC == 10) { float fr = 1. - abs(dot(normalize(vViewPosition), normalize(vNormal))); float ck = smoothstep(.04, .0, abs(jF(f * 1.3 + sd) - .5)) + .6 * smoothstep(.03, .0, abs(jN(f * 3.1) - .5)); base = mix(base * .55, base * 1.25 + .06, .25 + .75 * jF(f * .8)); base = mix(base, vec3(.85, .93, .97), .4 * ck + .35 * fr * fr); jR += .3 * smoothstep(.5, .8, jN(f * 2.)); jB = .01 * jN(f * 2.3); }
 else if (jC == 11) { float s = jN(vec2(f.x * 60., f.y * .9)); base *= .93 + .12 * jN(f); base = mix(base, base * 1.18 + .05, wear * smoothstep(.72, .9, s) * near); base = mix(base, vec3(.02), .5 * wear * smoothstep(.93, .97, jN(vec2(f.x * 20. + 7., f.y * .7)))); }
 else if (jC == 13) { float n = jF(vW.xz * 6.) ; float k2 = smoothstep(.0, .09, e + .11 * (n - .42)); base = mix(uSnowJ, base * (.8 + .3 * n), k2 * .93); }
 else if (jC == 14) { float r = abs(jN(vec2(f.x * 14., f.y * 1.2)) - .5) * 2.; base *= .72 + .3 * min(1., r * 2.2) + .1 * jN(f * 2.); base = mix(base, vec3(.32, .24, .15), .4 * smoothstep(.55, .85, jF(f * 1.1 + 4.))); jB = .006 * r; }
 else if (jC == 16) { float n = jF(vL.xy * 1.9 + vL.z), c = abs(jN(vL.zy * 2.3 + vL.x) - .5); base *= .55 + .8 * n; base *= 1. - .5 * smoothstep(.05, .0, c); jB = .03 * n; }
 else if (jC == 15) { base *= .95 + .08 * jN(f * 3.); }
 else if (jC == 4) { float n = jF(vW.xz * .35), ff = jN(vW.xz * 5.); base = uSnowJ * base * (.93 + .1 * n + .03 * ff); jR = .82 - .1 * n; }
 vec3 wN = normalize((vec4(normalize(vNormal) * (gl_FrontFacing ? 1. : -1.), 0.) * viewMatrix).xyz); float se = jN(vW.xz * 3.1) * .25 + jN(vW.xz * .9 + vW.y) * .2 + .1 * jN(vW.xz * 9.); jSn = vS.x / 255.; jSn *= smoothstep(.62 - .3 * jSn, .74 - .3 * jSn, wN.y - .26 + se); if (jC == 4) jSn = 0.;
 base = mix(base, uSnowJ, jSn); jR = mix(jR, .84, jSn); jM *= 1. - jSn; jB *= 1. - jSn; diffuseColor.rgb = base; }`;
const NORMAL = `
{ float d = length(vViewPosition); if (jB != 0. || jC == 12 || jC == 3) { vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition); float hx = clamp(dFdx(jB), -.02, .02), hy = clamp(dFdy(jB), -.02, .02); vec3 r1 = cross(py, normal), r2 = cross(normal, px); float det = dot(px, r1); vec3 g = sign(det) * (hx * r1 + hy * r2); float s = smoothstep(60., 14., d); normal = normalize(max(abs(det), 1e-9) * normal - g * s); }
 float k = jC == 4 || jC == 13 ? smoothstep(90., 6., d) : jSn * smoothstep(40., 6., d) * .7; if (k > .01) { vec2 p = vW.xz + vW.y * .7; float e = mix(.04, .3, smoothstep(4., 50., d)); 
#define JH(q) (jF((q)*.55)*.16 + jN((q)*2.3)*.035 + jN((q)*9.)*.004)
 float h = JH(p); vec3 wn = vec3(h - JH(p + vec2(e, 0.)), 0., h - JH(p + vec2(0., e))) / e; normal = normalize(normal + (viewMatrix * vec4(wn * k * 1.1, 0.)).xyz); } }`;
const GLOW = `
 if (jC == 5) { float c = vS.w < 24. ? uCh[int(vS.w + .5)] : 1.; totalEmissiveRadiance += diffuseColor.rgb * c * (.55 + .85 * uGlowJ) * (1. - jSn); diffuseColor.rgb *= .35; }
 else if (jC == 10) { float fr = 1. - abs(dot(normalize(vViewPosition), normal)); float c = vS.w > 0. && vS.w < 24. ? uCh[int(vS.w + .5)] : 0.; totalEmissiveRadiance += diffuseColor.rgb * (.10 + .10 * (1. - fr) + c * uGlowJ) * (1. - jSn); }
 else if (jC == 4 || jSn > .5) { float d = length(vViewPosition); if (d < 26. && uSparkJ > 0.) { vec2 g = vW.xz * 38.; vec2 c = floor(g); float r = jH(c); if (r > .965) { vec3 rn = normalize(vec3(jH(c + 3.) - .5, .55, jH(c + 9.) - .5)), vd = normalize((vec4(normalize(vViewPosition), 0.) * viewMatrix).xyz); float gl = pow(max(0., dot(rn, vd)), 90.); totalEmissiveRadiance += uSparkJ * gl * smoothstep(.35, 0., length(fract(g) - .5)) * smoothstep(26., 8., d) * vec3(1.6, 1.8, 2.2); } } }`;
const HOLO = `
 if (jC == 17) { float fr = 1. - abs(dot(normalize(vViewPosition), normal)); float sc = .55 + .45 * step(.5, fract(vW.y * 9. - uTimeJ * .7)); float c = vS.w < 24. ? uCh[int(vS.w + .5)] : 1.; totalEmissiveRadiance = diffuseColor.rgb * (.35 + 1.6 * fr * fr) * sc * c * (.6 + .9 * uGlowJ); diffuseColor.rgb *= .0; diffuseColor.a *= (.22 + .6 * fr) * sc; }`;
let solidMat: THREE.MeshStandardMaterial | null = null, clearMat: THREE.MeshStandardMaterial | null = null, snowMat: THREE.Material | null = null;
function make(clear: boolean, ch: { value: Float32Array }): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, side: clear ? THREE.DoubleSide : THREE.FrontSide, transparent: clear, depthWrite: !clear }); m.name = 'jib';
  m.onBeforeCompile = s => {
    if (!jibUniforms.uAtlas.value) jibUniforms.uAtlas.value = atlasTexture(); Object.assign(s.uniforms, jibUniforms, { uCh: ch });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aF, aS; attribute vec2 aT; varying vec4 vF, vS; varying vec3 vL, vW; varying vec2 vT;').replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb *= color.rgb; vF = aF; vS = aS; vT = aT; vL = position;').replace('#include <project_vertex>', '#include <project_vertex>\nvW = (modelMatrix * vec4(transformed, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>' + HEAD).replace('#include <color_fragment>', '#include <color_fragment>' + BODY).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(jR, .04, 1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = clamp(jM, 0., 1.);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>' + NORMAL).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>' + GLOW + (clear ? HOLO : ''));
  };
  m.customProgramCacheKey = () => clear ? 'jibC' : 'jib'; return m;
}
export const channels = () => ({ value: new Float32Array(24).fill(1) });
/** The shared material, or one of its own when the feature animates its lights. */
export function jibMaterial(clear = false, ch?: { value: Float32Array }): THREE.MeshStandardMaterial { if (ch) return make(clear, ch); if (clear) return clearMat ??= make(true, channels()); return solidMat ??= make(false, channels()); }
/** Let the engine shape jib snow with its own snow material (needs only position, normal and white vertex colours). Call before buildJib. */
export function setJibSnow(m: THREE.Material | null): void { snowMat = m; }
export const jibSnow = (level: THREE.Material | null): THREE.Material => snowMat ?? level ?? jibMaterial();
