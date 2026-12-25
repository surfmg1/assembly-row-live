// Street furniture, trees, vehicles, animals and coins. Modelled in Blender (blender/props*.py), drawn with one "uber" material:
// vertex colour rgb = sqrt(albedo * baked AO), alpha = a surface class (rubber, chrome, paint, glass, lamp ...), so a whole prop is one draw call.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { TimeOfDay } from './types';
import { applySnow, snowUniforms } from './snow';
// @ts-ignore binary loader
import glbTrees from '../assets/props_trees.glb';
// @ts-ignore binary loader
import glbVehicles from '../assets/props_vehicles.glb';
// @ts-ignore binary loader
import glbStatics from '../assets/props_statics.glb';
// @ts-ignore binary loader
import glbAnimals from '../assets/props_animals.glb';

/** yaw as in types.ts (0 looks at -z). tilt = [pitch, roll] in radians (Euler YXZ, yaw last); a negative pitch lifts the +z end, for rails on the hill. */
export interface Place { x: number; y: number; z: number; yaw?: number; s?: number; tilt?: [number, number]; colour?: string }
export type StaticKind = 'tree' | 'treeLit' | 'pine' | 'xmasTree' | 'lamp' | 'lotLamp' | 'bench' | 'truss' | 'cone' | 'barrel' | 'dumpster' | 'hydrant' | 'mailbox' | 'cafeTable' | 'planter' | 'snowman' | 'cartCorral' | 'cart' | 'buriedCar' | 'signPost' | 'flexPost' | 'iceHut' | 'railDown' | 'railFlat' | 'fence' | 'barrier' | 'present' | 'signalMast';
export type VehicleKind = 'sedan' | 'suv' | 'hatch' | 'van' | 'pickup' | 'plow' | 'snowmobile' | 'trainCar' | 'bus';
export interface Vehicle { object: THREE.Group; size: [number, number, number]; update(speed: number, time: number, dt: number): void }
export type AnimalKind = 'goose' | 'turkey' | 'dog' | 'squirrel' | 'rat';
export interface Animal { object: THREE.Group; update(state: 'idle' | 'walk' | 'run' | 'flap', speed: number, time: number, dt: number): void }
export interface Props {
  scatter(kind: StaticKind, list: Place[]): THREE.Object3D;
  vehicle(kind: VehicleKind, colour?: string): Vehicle;
  /** Extra: many still vehicles, instanced, snowed in and with their lights off. Use this for parked cars. */
  parked(kind: VehicleKind, list: Place[]): THREE.Object3D;
  animal(kind: AnimalKind): Animal;
  setTime(t: TimeOfDay): void;
  coin(count?: number): THREE.InstancedMesh;
}

// ---------------------------------------------------------------- assets
interface Asset { geo: THREE.BufferGeometry; extra: Record<string, any> }
const assets = new Map<string, Asset>();
/** The file stores one side of symmetric parts (the first `tris` triangles): add the other side, x flipped. */
function mirror(g: THREE.BufferGeometry, tris: number): void {
  if (!tris || !g.index) return;
  const ix = g.index.array, n = g.getAttribute('position').count, map = new Int32Array(n).fill(-1), from: number[] = [], add: number[] = [];
  for (let i = 0; i < tris * 3; i += 3) for (const j of [i, i + 2, i + 1]) { const v = ix[j]; if (map[v] < 0) { map[v] = n + from.length; from.push(v); } add.push(map[v]); }
  for (const k of ['position', 'normal', 'color']) {
    const a = g.getAttribute(k) as THREE.BufferAttribute, s = a.itemSize, src = a.array, d = new (src.constructor as Float32ArrayConstructor)((n + from.length) * s); d.set(src);
    from.forEach((v, i) => { for (let c = 0; c < s; c++) d[(n + i) * s + c] = src[v * s + c]; if (k !== 'color') d[(n + i) * s] *= -1; });
    g.setAttribute(k, new THREE.BufferAttribute(d, s, a.normalized));
  }
  const out = n + from.length > 65535 ? new Uint32Array(ix.length + add.length) : new Uint16Array(ix.length + add.length); out.set(ix); out.set(add, ix.length); g.setIndex(new THREE.BufferAttribute(out, 1));
}
/** Unpack _P (int16 xyz + octahedral normal), _C (colour + class) and bone data into ordinary attributes in metres. */
function plain(node: THREE.Mesh): THREE.BufferGeometry {
  const g = node.geometry, out = new THREE.BufferGeometry(), p = g.getAttribute('_p'), n = p.count, s = node.scale.x, t = node.position, P = new Float32Array(n * 3), N = new Int8Array(n * 3);
  for (let i = 0, k = 0; i < n; i++, k += 3) {
    P[k] = p.getX(i) * s + t.x; P[k + 1] = p.getY(i) * s + t.y; P[k + 2] = p.getZ(i) * s + t.z;
    const u = p.getW(i) & 65535, a = (u >> 8) / 127.5 - 1, b = (u & 255) / 127.5 - 1, z = 1 - Math.abs(a) - Math.abs(b), x = z < 0 ? (1 - Math.abs(b)) * (a < 0 ? -1 : 1) : a, y = z < 0 ? (1 - Math.abs(a)) * (b < 0 ? -1 : 1) : b, l = 127 / Math.hypot(x, y, z);
    N[k] = x * l; N[k + 1] = y * l; N[k + 2] = z * l;
  }
  out.setAttribute('position', new THREE.BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.BufferAttribute(N, 3, true));
  const bytes = (from: string, to: string, norm: boolean) => { const a = g.getAttribute(from); if (!a) return; const d = new Uint8Array(n * 4); for (let i = 0; i < n * 4; i++) d[i] = a.getComponent(i >> 2, i & 3); out.setAttribute(to, new THREE.BufferAttribute(d, 4, norm)); };
  bytes('_c', 'color', true); bytes('_j', 'skinIndex', false); bytes('_w', 'skinWeight', true);
  if (g.index) out.setIndex(new THREE.BufferAttribute(g.index.array.slice(), 1));
  mirror(out, (node.userData.mirror as number | undefined) ?? 0); out.computeBoundingSphere(); out.computeBoundingBox(); return out;
}
const load = (bytes: Uint8Array) => new Promise<void>((ok, no) => new GLTFLoader().parse(bytes.slice().buffer as ArrayBuffer, '', g => {
  g.scene.traverse(o => { const m = o as THREE.Mesh; if (m.geometry) assets.set(m.name, { geo: plain(m), extra: m.userData }); }); ok();
}, no));
export const propsReady: Promise<void> = Promise.all([glbTrees, glbVehicles, glbStatics, glbAnimals].map(b => load(b as Uint8Array))).then(() => undefined);
const get = (name: string): Asset => { const a = assets.get(name); if (!a) throw new Error('props: no mesh ' + name); return a; };

// ---------------------------------------------------------------- materials
const uGlow = { value: 1 }, uTime = { value: 0 }, uView = { value: 720 };
const tick = () => { uTime.value = performance.now() * 0.001 % 3600; };
/** rough, metal, emissive, clearcoat by class; order as in props_lib.py */
const TABLE: [number, number, number, number][] = [
  [.92, 0, 0, 0], [.5, 0, 0, 0], [.36, .1, 0, .4], [.42, .8, 0, 0], [.13, 1, 0, 0], [.4, .22, 0, 1], [.05, 0, 0, 1], [.5, 0, 2.2, 0], [.4, 0, 6, 0], [.25, 0, 4.2, 0],
  [.4, 0, 6, 0], [.4, 0, 5, 0], [.4, 0, 4, 0], [.35, 0, 9, 0], [.8, 0, 0, 0], [.27, 1, 0, 0], [.4, 0, 1.5, 0], [.62, 0, 0, 0], [.93, 0, 0, 0], [.3, 0, 0, 0]];
const fx = (n: number) => n.toFixed(3);
interface UberOpts { snow?: number; pin?: boolean; lit?: 1 | 2; coat?: boolean; two?: boolean; tint?: string; lights?: number }
const uberCache = new Map<string, THREE.MeshStandardMaterial>();
function uber(o: UberOpts = {}): THREE.MeshStandardMaterial {
  const id = JSON.stringify(o), hit = uberCache.get(id); if (hit) return hit;
  const m = o.coat ? new THREE.MeshPhysicalMaterial({ clearcoat: 1, clearcoatRoughness: .06 }) : new THREE.MeshStandardMaterial();
  m.vertexColors = true; m.roughness = m.metalness = 1; if (o.two) m.side = THREE.DoubleSide; m.name = 'props';
  const uTint = { value: new THREE.Color(o.tint ?? '#ffffff') }, lights = { value: o.lights ?? 1 };
  m.onBeforeCompile = s => {
    s.uniforms.uGlow = uGlow; s.uniforms.uTime = uTime; s.uniforms.uTint = uTint; s.uniforms.uSnowCol = snowUniforms.uSnowTint; s.uniforms.uLights = lights;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
varying vec4 vTint; varying float vPhase;
#ifdef USE_INSTANCING
attribute vec3 aTint;
#endif`).replace('#include <color_vertex>', `#include <color_vertex>
vColor.rgb *= color.rgb; vPhase = 0.0;
#ifdef USE_INSTANCING
vTint = vec4(aTint, position.y); vPhase = step(0.7, abs(instanceMatrix[0].x));
#else
vTint = vec4(1.0, 1.0, 1.0, position.y);
#endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vTint; varying float vPhase; uniform float uGlow, uTime, uLights; uniform vec3 uTint, uSnowCol;
const vec4 CLS[20] = vec4[20](${TABLE.map(t => `vec4(${t.map(fx).join(',')})`).join(',')});`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
int cls = clamp(int(vColor.a * 25.5 + 0.5), 0, 19); vec4 K = CLS[cls]; float cSnow = 1.0, cSnowed = 0.0;
roughnessFactor = K.x; metalnessFactor = K.y;
if (cls == 5 || cls == 17) diffuseColor.rgb *= uTint * vTint.rgb;
if (cls == 14) diffuseColor.rgb *= uSnowCol;
if (K.z > 0.0 || cls == 6) cSnow = 0.0;
if (K.z > 0.0) { float g = K.z * uGlow * uLights;
  if (cls >= 10 && cls <= 12) { float t = mod(uTime + vPhase * 12.0, 24.0); g = cls == 12 ? step(t, 8.5) : cls == 11 ? step(8.5, t) * step(t, 11.0) : step(11.0, t); g *= K.z * (0.35 + 0.65 * min(1.0, uGlow)); }
  if (cls == 13) { float t = fract(uTime * 1.6); g = K.z * (0.15 + step(t, 0.12) + step(0.2, t) * step(t, 0.32)) * (0.5 + 0.5 * min(1.0, uGlow)); }
  totalEmissiveRadiance = diffuseColor.rgb * g; diffuseColor.rgb *= 0.55; }`)
      .replace('#include <lights_physical_fragment>', `${o.lit ? `totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.56, 0.22) * uGlow * ${o.lit === 2 ? '0.42' : '0.75 * exp(-max(0.0, vTint.a - 2.2) * 0.32)'};\n` : ''}#include <lights_physical_fragment>
#ifdef USE_CLEARCOAT
material.clearcoat *= K.w * (1.0 - cSnowed);
#endif`);
  };
  const tag = 'uber' + (o.lit ? 'L' + o.lit : '') + (o.coat ? 'C' : ''); m.customProgramCacheKey = () => tag;
  if (o.snow) {
    applySnow(m, o.snow); const inner = m.onBeforeCompile, key = m.customProgramCacheKey();
    m.onBeforeCompile = (s, r) => { inner.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('float c = ', 'float c = cSnow*').replace('totalEmissiveRadiance *= 1.0 - c;', 'totalEmissiveRadiance *= 1.0 - c; cSnowed = c;');
      if (o.coat) s.fragmentShader = s.fragmentShader.replace('sN.y - 0.2 + e', o.pin ? 'sN.y - 0.62 + e * 1.35' : 'sN.y - 0.4 + e * 1.2'); // painted metal shows through in patches
      if (o.pin) s.vertexShader = s.vertexShader.replace('vSnowW = (modelMatrix*sw).xyz;', 'vSnowW = position * 1.6 + 3.7;'); }; // moving things keep their snow pattern
    m.customProgramCacheKey = () => key + (o.pin ? 'P' : '');
  }
  uberCache.set(id, m); return m;
}

/** Soft round lights: string bulbs and lamp halos. One Points cloud per call; stays at least ~2 px so far trees still sparkle. */
const bulbCache = new Map<string, THREE.ShaderMaterial>(), size2 = new THREE.Vector2();
function bulbs(pos: number[], size: number, power: number, colour: (i: number, c: THREE.Color) => void, halo = false): THREE.Points {
  const n = pos.length / 3, g = new THREE.BufferGeometry(), C = new Uint8Array(n * 4), c = new THREE.Color();
  for (let i = 0; i < n; i++) { colour(i, c); C[i * 4] = Math.sqrt(c.r) * 255; C[i * 4 + 1] = Math.sqrt(c.g) * 255; C[i * 4 + 2] = Math.sqrt(c.b) * 255; C[i * 4 + 3] = (i * 97 + (i >> 3) * 31) % 256; }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('aCol', new THREE.BufferAttribute(C, 4, true)); g.computeBoundingSphere();
  const key = `${size}|${power}|${halo}`; let m = bulbCache.get(key);
  if (!m) {
    m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true,
      uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uGlow, uTime, uView, uSize: { value: size }, uPower: { value: power } },
      vertexShader: `attribute vec4 aCol; varying vec3 vC; uniform float uGlow, uTime, uView, uSize, uPower;
#include <fog_pars_vertex>
void main() { vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
  float px = uSize * projectionMatrix[1][1] * uView * 0.5 / max(0.1, -mvPosition.z), lo = ${halo ? '3.0' : 'max(2.2, uView * 0.0030)'};
  float a = aCol.a * 6.2832, tw = ${halo ? '1.0' : '0.72 + 0.28 * sin(uTime * (1.3 + aCol.a * 2.1) + a * 7.0) + 0.55 * smoothstep(0.985, 1.0, sin(uTime * 0.9 + a * 3.0))'};
  gl_PointSize = clamp(px, lo, ${halo ? '260.0' : '46.0'}); float k = min(1.0, px / lo);
  vC = aCol.rgb * aCol.rgb * uPower * uGlow * tw * ${halo ? 'k' : 'max(0.22, k)'};
  #include <fog_vertex>
}`, fragmentShader: `varying vec3 vC;
#include <common>
#include <fog_pars_fragment>
void main() { float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard; float h = 1.0 - d;
  float a = ${halo ? 'h * h * h * 0.55 + pow(h, 9.0) * 0.8' : 'smoothstep(0.52, 0.12, d) + h * h * 0.16'}, fogF = 0.0;
  #ifdef USE_FOG
    #ifdef FOG_EXP2
      fogF = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
    #else
      fogF = smoothstep(fogNear, fogFar, vFogDepth);
    #endif
  #endif
  gl_FragColor = vec4(vC * a * (1.0 - fogF), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
    bulbCache.set(key, m);
  }
  const p = new THREE.Points(g, m); p.onBeforeRender = r => { tick(); r.getDrawingBufferSize(size2); const t = r.getRenderTarget(); uView.value = t ? t.height : size2.y; }; p.renderOrder = 2; return p;
}

// ---------------------------------------------------------------- placing
const hash = (x: number, z: number) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };
const eul = new THREE.Euler(0, 0, 0, 'YXZ'), quat = new THREE.Quaternion(), pos = new THREE.Vector3(), scl = new THREE.Vector3();
function placeMatrix(p: Place, out: THREE.Matrix4): THREE.Matrix4 {
  eul.set(p.tilt?.[0] ?? 0, -(p.yaw ?? 0), p.tilt?.[1] ?? 0); return out.compose(pos.set(p.x, p.y, p.z), quat.setFromEuler(eul), scl.setScalar(p.s ?? 1));
}
interface Spec { mesh: string[]; far?: string[]; mat: UberOpts; near?: number; cull?: number; tints?: string[]; bulbs?: number; halo?: [number, string, number]; whole?: boolean }
const TREES = ['tree0', 'tree1'], TREEFAR = TREES.map(t => t + '_far');
const SPEC: Record<StaticKind, Spec> = {
  tree: { mesh: TREES, far: TREEFAR, mat: { snow: .95, two: true }, near: 40 }, treeLit: { mesh: TREES, far: TREEFAR, mat: { snow: .8, two: true, lit: 1 }, near: 40, bulbs: 1 },
  pine: { mesh: ['pine0', 'pine1'], far: ['pine0_far', 'pine1_far'], mat: { snow: .22, two: true }, near: 45 }, xmasTree: { mesh: ['xmasTree'], mat: { snow: .2, two: true, lit: 2 }, bulbs: 1.7 },
  lamp: { mesh: ['lamp'], mat: { snow: .9 }, cull: 330, halo: [1.8, '#ffc27c', .75] }, lotLamp: { mesh: ['lotLamp'], mat: { snow: .9 }, halo: [2.5, '#ffdcae', .7] },
  bench: { mesh: ['bench'], mat: { snow: .9 }, cull: 170 }, truss: { mesh: ['truss'], mat: { snow: .9 }, whole: true }, cone: { mesh: ['cone'], mat: { snow: .5 }, cull: 190 }, barrel: { mesh: ['barrel'], mat: { snow: .8 }, cull: 210 },
  dumpster: { mesh: ['dumpster'], mat: { snow: .9 }, cull: 220, tints: ['#23543a', '#23406b', '#5a5f63'] }, hydrant: { mesh: ['hydrant'], mat: { snow: .9 }, cull: 160 }, mailbox: { mesh: ['mailbox'], mat: { snow: .9 }, cull: 180 },
  cafeTable: { mesh: ['cafeTable'], mat: { snow: .9 }, cull: 150 }, planter: { mesh: ['planter'], mat: { snow: .6, two: true }, cull: 200 }, snowman: { mesh: ['snowman'], mat: {}, cull: 260 },
  cartCorral: { mesh: ['cartCorral'], mat: { snow: .9 }, cull: 220 }, cart: { mesh: ['cart'], mat: { snow: .4, two: true }, cull: 130 },
  buriedCar: { mesh: ['buriedCar'], mat: { snow: .9, coat: true }, cull: 200, tints: ['#8e1b1f', '#28456e', '#3c4247', '#b9bcc0', '#2f5a45'] },
  signPost: { mesh: ['signPost'], mat: { snow: .9 }, cull: 200 }, flexPost: { mesh: ['flexPost'], mat: { snow: .3 }, cull: 160 }, iceHut: { mesh: ['iceHut'], mat: { snow: .95 }, tints: ['#a8322b', '#2f6485', '#c9a03a'] },
  railDown: { mesh: ['railDown'], mat: {} }, railFlat: { mesh: ['railFlat'], mat: {} }, fence: { mesh: ['fence'], mat: { snow: .3, two: true }, cull: 180 }, barrier: { mesh: ['barrier'], mat: { snow: .9 }, cull: 260 },
  present: { mesh: ['present0', 'present1'], mat: { snow: .35 }, cull: 170, tints: ['#b3151d', '#17603a', '#1f4f9a', '#c8962a', '#6b2a78'] }, signalMast: { mesh: ['signalMast'], mat: { snow: .9 } },
};
let detail = 1;
const tintCol = new THREE.Color(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
function instanced(a: Asset, mat: THREE.Material, mats: THREE.Matrix4[], tint: (i: number) => string | undefined): THREE.InstancedMesh {
  const g = new THREE.BufferGeometry(); g.index = a.geo.index; for (const k in a.geo.attributes) g.setAttribute(k, a.geo.attributes[k]); g.boundingBox = a.geo.boundingBox; g.boundingSphere = a.geo.boundingSphere;
  const T = new Float32Array(mats.length * 3); mats.forEach((_, i) => { tintCol.set(tint(i) ?? '#ffffff').toArray(T, i * 3); });
  g.setAttribute('aTint', new THREE.InstancedBufferAttribute(T, 3));
  const m = new THREE.InstancedMesh(g, mat, mats.length); mats.forEach((x, i) => m.setMatrixAt(i, x)); m.computeBoundingSphere(); m.castShadow = m.receiveShadow = true; return m;
}
type Slot = [THREE.InstancedMesh, number, THREE.Matrix4]; // where one placed prop lives
/** Hide or restore one prop of a scatter() or parked() object; index = position in the list that was passed. */
export function hideInstance(obj: THREE.Object3D, index: number, hidden: boolean): void {
  for (const [m, i, mat] of (obj.userData.slots as Slot[][] | undefined)?.[index] ?? []) { m.setMatrixAt(i, hidden ? ZERO : mat); m.instanceMatrix.needsUpdate = true; }
}
/** Groups places into 90 m cells along the hill so off-screen blocks are culled and far ones drop detail. Values are list indices. */
function cells(list: Place[], whole: boolean, long: number, key: (p: Place) => number): number[][] {
  const out = new Map<string, number[]>();
  list.forEach((p, i) => { const k = `${key(p)}|${whole ? 0 : Math.floor(p.x / 110)}|${whole ? 0 : Math.floor(p.z / long)}`; const a = out.get(k); if (a) a.push(i); else out.set(k, [i]); });
  return [...out.values()];
}
const centre = (list: Place[], ids: number[]) => { const c = new THREE.Vector3(); for (const i of ids) c.add(pos.set(list[i].x, list[i].y, list[i].z)); return c.divideScalar(ids.length); };
function cellObject(list: Place[], ids: number[], build: (m: THREE.Matrix4[], far: boolean) => THREE.Object3D[], hasFar: boolean, near: number, cull: number): THREE.Object3D {
  const c = centre(list, ids); let r = 0;
  const mats = ids.map(i => { const p = list[i], m = placeMatrix(p, new THREE.Matrix4()); m.elements[12] -= c.x; m.elements[13] -= c.y; m.elements[14] -= c.z; r = Math.max(r, Math.hypot(p.x - c.x, p.z - c.z)); return m; });
  const wrap = (o: THREE.Object3D[]) => { if (o.length === 1) return o[0]; const g = new THREE.Group(); g.add(...o); return g; };
  if (!hasFar && !cull) { const o = wrap(build(mats, false)); o.position.copy(c); return o; }
  const l = new THREE.LOD(); l.position.copy(c); l.addLevel(wrap(build(mats, false)), 0); if (hasFar) l.addLevel(wrap(build(mats, true)), near * detail + r); if (cull) l.addLevel(new THREE.Object3D(), cull * (.4 + .6 * detail) + r); return l;
}
function scatter(kind: StaticKind, list: Place[]): THREE.Object3D {
  const out = new THREE.Group(), sp = SPEC[kind], mat = uber(sp.mat), slots: Slot[][] = list.map(() => []); out.name = kind; out.userData.slots = slots;
  if (kind === 'tree' || kind === 'treeLit' || kind === 'pine') list = list.map(p => ({ ...p, yaw: (p.yaw ?? 0) + hash(p.z, p.x) * 6.28, s: (p.s ?? 1) * (.88 + .26 * hash(p.x + 7, p.z)) })); // no two alike
  const variant = (p: Place) => Math.floor(hash(p.x, p.z) * sp.mesh.length), M = new THREE.Matrix4(), q = new THREE.Vector3();
  for (const ids of cells(list, !!sp.whole, 90, variant)) {
    const v = variant(list[ids[0]]), at = (j: number) => list[ids[j]];
    out.add(cellObject(list, ids, (m, far) => {
      const i = instanced(get(far ? sp.far![v] : sp.mesh[v]), mat, m, j => at(j).colour ?? sp.tints?.[Math.floor(hash(at(j).z, at(j).x) * sp.tints.length)]);
      m.forEach((x, j) => slots[ids[j]].push([i, j, x])); if (kind === 'signalMast') i.onBeforeRender = tick;
      const o: THREE.Object3D[] = [i];
      if (kind === 'xmasTree') for (const [y, w, h] of [[0, 2.02, 1.70], [2.2, 1.86, 1.66]]) { const g = instanced(get('pine0'), mat, m.map(x => new THREE.Matrix4().multiplyMatrices(x, new THREE.Matrix4().compose(new THREE.Vector3(0, .45, 0), quat.setFromEuler(eul.set(0, y, 0)), scl.set(w, h, w)))), () => undefined); o.push(g); }
      if (kind === 'truss') { const b = m.filter((_, j) => Math.abs(at(j).x) < 1.5), z = ids.map(k => list[k].z).sort((a, c) => a - c), mid = z[z.length >> 1], w = b.length > 1 ? m.filter((_, j) => at(j).z === mid) : b; if (w.length) o.push(instanced(get('trussBanner'), mat, w, () => undefined)); }
      return o;
    }, !!sp.far, sp.near ?? 0, sp.cull ?? 0));
    if (!sp.bulbs && !sp.halo) continue;
    const C = centre(list, ids), P: number[] = [], src = sp.bulbs ? get(sp.mesh[v] + '_lights').geo.getAttribute('position') : null, lamps = (get(sp.mesh[v]).extra.lamps ?? []) as [number, number, number][];
    for (const k of ids) { placeMatrix(list[k], M); const n = src ? src.count : lamps.length; for (let i = 0; i < n; i++) { if (src) q.fromBufferAttribute(src, i); else q.set(...lamps[i]); q.applyMatrix4(M).sub(C); P.push(q.x, q.y, q.z); } }
    const b = sp.halo ? bulbs(P, sp.halo[0], sp.halo[2], (_, c) => { c.set(sp.halo![1]); }, true) : bulbs(P, .075 * sp.bulbs!, 3.6, (i, c) => { c.set(sp.bulbs! > 1 ? ['#ffb45e', '#ffb45e', '#ffd9a0', '#ffb45e', '#ff4a36', '#ffb45e', '#5fc26a'][i % 7] : i % 9 === 3 ? '#ffe2b4' : '#ffb765'); }); b.position.copy(C); out.add(b);
  }
  return out;
}

// ---------------------------------------------------------------- vehicles
const PALETTE: Record<VehicleKind, string> = { sedan: '#5b6a78', suv: '#e8eaec', hatch: '#1f4e8c', van: '#f2f2ee', pickup: '#a3161a', plow: '#f26a10', snowmobile: '#1c7a3d', trainCar: '#e87511', bus: '#f0b91c' };
const wheelM = new THREE.Matrix4(), wheelT = new THREE.Matrix4(), wheelR = new THREE.Matrix4();
type Wheel = [number, number, number, number]; // x, y, z, scale
const wheelMatrix = (w: Wheel, a: number, out: THREE.Matrix4) => { out.makeTranslation(w[0], w[1], w[2]); out.multiply(wheelR.makeRotationX(-a)); if (w[0] < 0) out.multiply(wheelT.makeRotationY(Math.PI)); return out.multiply(wheelT.makeScale(w[3], w[3], w[3])); };
function vehicle(kind: VehicleKind, colour?: string): Vehicle {
  const a = get(kind), object = new THREE.Group(), mat = uber({ snow: kind === 'snowmobile' ? .25 : .8, pin: true, coat: true, tint: colour ?? PALETTE[kind] }), body = new THREE.Group(); object.name = kind; object.add(body); object.userData.hitch = a.extra.hitch; // [x, y, z] of the tow point, where there is one
  const mesh = (n: string) => { const m = new THREE.Mesh(get(n).geo, mat); m.castShadow = m.receiveShadow = true; if (kind === 'plow') m.onBeforeRender = tick; return m; };
  if (assets.has(kind + '_far')) { const l = new THREE.LOD(); l.addLevel(mesh(kind), 0); l.addLevel(mesh(kind + '_far'), 38 * detail); body.add(l); } else body.add(mesh(kind));
  const wheels = (a.extra.wheels ?? []) as Wheel[], radius = (a.extra.radius ?? .33) as number; let spin: THREE.InstancedMesh | null = null, ang = 0;
  if (wheels.length) { spin = instanced(get(a.extra.wheel as string), uber({}), wheels.map(w => wheelMatrix(w, 0, new THREE.Matrix4())), () => undefined); object.add(spin); }
  const b = a.geo.boundingBox!, size: [number, number, number] = [b.max.x - b.min.x, b.max.y - Math.max(0, b.min.y), b.max.z - b.min.z], soft = kind === 'trainCar' ? 0 : kind === 'snowmobile' ? 1.6 : 1;
  return { object, size, update(speed, time, dt) {
    if (spin && speed !== 0) { ang = (ang + speed * dt / radius) % (Math.PI * 2); for (let i = 0; i < wheels.length; i++) spin.setMatrixAt(i, wheelMatrix(wheels[i], ang, wheelM)); spin.instanceMatrix.needsUpdate = true; }
    const k = Math.min(1, Math.abs(speed) / 12) * soft; body.position.y = Math.sin(time * 9.1) * .006 * k + Math.sin(time * 23) * .002 * soft; body.rotation.z = Math.sin(time * 5.3) * .006 * k; body.rotation.x = Math.sin(time * 6.7 + 1) * .005 * k;
  } };
}
function parked(kind: VehicleKind, list: Place[]): THREE.Object3D {
  const out = new THREE.Group(), a = get(kind), mat = uber({ snow: .95, coat: true, lights: .04 }), bare = uber({ snow: .4 }), far = assets.has(kind + '_far'), wheels = (a.extra.wheels ?? []) as Wheel[], W = wheels.map(w => wheelMatrix(w, w[2] * 3, new THREE.Matrix4())), slots: Slot[][] = list.map(() => []);
  out.userData.slots = slots; out.name = kind + 'Parked';
  for (const ids of cells(list, false, 90, () => 0)) out.add(cellObject(list, ids, (m, lo) => {
    const b = instanced(get(lo ? kind + '_far' : kind), mat, m, j => list[ids[j]].colour ?? PALETTE[kind]), o: THREE.Object3D[] = [b]; m.forEach((x, j) => slots[ids[j]].push([b, j, x]));
    if (wheels.length) { const wm = m.flatMap(x => W.map(y => new THREE.Matrix4().multiplyMatrices(x, y))), w = instanced(get(a.extra.wheel as string), bare, wm, () => undefined); w.castShadow = false; wm.forEach((x, j) => slots[ids[Math.floor(j / wheels.length)]].push([w, j, x])); o.push(w); }
    return o;
  }, far, 38, 0));
  return out;
}

// ---------------------------------------------------------------- animals: one skinned mesh (one draw) each, posed by hand
interface BoneDef { n: string; p: number; at: [number, number, number] }
const smooth01 = (v: number) => { const t = Math.min(1, Math.max(0, v)); return t * t * (3 - 2 * t); };
const STRIDE: Record<AnimalKind, number> = { goose: .34, turkey: .5, dog: .75, squirrel: .3, rat: .17 };
let animals = 0;
function animal(kind: AnimalKind): Animal {
  const a = get(kind), defs = a.extra.bones as BoneDef[], object = new THREE.Group(), bones = defs.map(d => { const b = new THREE.Bone(); b.name = d.n; return b; });
  const B: Record<string, THREE.Bone> = {}; let bodyY = 0;
  defs.forEach((d, i) => { const p = d.p < 0 ? [0, 0, 0] : defs[d.p].at; bones[i].position.set(d.at[0] - p[0], d.at[1] - p[1], d.at[2] - p[2]); if (d.p >= 0) bones[d.p].add(bones[i]); B[d.n] = bones[i]; if (d.n === 'body') bodyY = bones[i].position.y; });
  const mesh = new THREE.SkinnedMesh(a.geo, uber({ two: true })); mesh.add(bones[0]); mesh.castShadow = mesh.receiveShadow = true; object.add(mesh); object.name = kind; mesh.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(bones));
  mesh.boundingSphere = a.geo.boundingSphere!.clone(); mesh.boundingSphere.radius *= 1.7;
  const seed = ++animals * 2.618, four = kind === 'dog' || kind === 'squirrel' || kind === 'rat'; let ph = seed, alarm = 0, flap = 0;
  const r = (n: string, x: number, y = 0, z = 0) => { const b = B[n]; if (b) b.rotation.set(x, y, z); };
  // wings are modelled spread; `open` 0 sweeps them back along the flanks
  const wx = B.wingL?.position.x ?? 0, wy = B.wingL?.position.y ?? 0, out = kind === 'goose' ? .062 : .045;
  const wing = (side: 1 | -1, open: number, beat: number, tip: number) => {
    const b = side > 0 ? B.wingL : B.wingR, e = side > 0 ? B.wingL2 : B.wingR2; if (!b || !e) return; const o = smooth01(open), q = 1 - o;
    b.rotation.set(0, -1.76 * q * side, (-.98 * q + beat * o) * side, 'ZYX'); b.position.x = (wx + out * q) * side; b.position.y = wy - .085 * q; b.scale.set(1 - .28 * q, 1, 1 - .24 * q); e.rotation.set(0, -.08 * q * side, tip * o * side);
  };
  return { object, update(state, speed, time, dt) {
    const run = state === 'run', fl = state === 'flap', idle = state === 'idle', k = 1 - Math.exp(-dt * 7); alarm += ((run || fl ? 1 : 0) - alarm) * k; flap += ((fl ? 1 : run && !four ? .35 : 0) - flap) * k;
    if (!idle) ph += Math.max(.4, speed) * dt / STRIDE[kind] * Math.PI * (run ? .75 : 1); const t = time + seed, s = Math.sin(ph), c = Math.cos(ph), amp = idle ? 0 : run ? 1 : .62;
    if (four) { // walk: diagonal pairs; run: bounding
      const lag = run ? .55 : Math.PI, h0 = run ? 2.6 : Math.PI, h1 = run ? 3.1 : 0;
      r('fl', s * amp * .8); r('fr', Math.sin(ph + lag) * amp * .8); r('bl', Math.sin(ph + h0) * amp * .8); r('br', Math.sin(ph + h1) * amp * .8);
      r('fl2', -Math.max(0, c) * amp * .9); r('fr2', -Math.max(0, Math.cos(ph + lag)) * amp * .9); r('bl2', -Math.max(0, Math.cos(ph + h0)) * amp * .7); r('br2', -Math.max(0, Math.cos(ph + h1)) * amp * .7);
      B.body.position.y = bodyY * (1 + (idle ? Math.sin(t * 2.2) * .006 : Math.abs(run ? s : Math.sin(ph * 2) * .25) * (run ? .16 : .04))); r('body', run ? s * .16 : 0, 0, idle ? 0 : s * .02);
      const wag = kind === 'dog' ? Math.sin(t * (idle ? 9 : 12)) * .5 : Math.sin(t * 3) * .12;
      r('tail', (kind === 'squirrel' ? (idle ? Math.sin(t * 7) * .05 : -.55 * alarm) : 0) + (kind === 'dog' ? -.2 * alarm : 0), wag); r('tail2', kind === 'squirrel' ? -.5 * alarm + (idle ? Math.max(0, Math.sin(t * 11)) * .12 : 0) : 0, wag * .8);
      r('head', (run ? -s * .12 : Math.sin(ph) * .05 * amp) - (idle && kind !== 'dog' ? Math.max(0, Math.sin(t * .9)) * .35 : 0), idle ? Math.sin(t * .7) * .5 + Math.sin(t * 1.9) * .2 : 0);
    } else {
      r('legL', s * .62 * amp); r('legR', -s * .62 * amp); r('footL', -Math.max(0, c) * .7 * amp); r('footR', -Math.max(0, -c) * .7 * amp);
      B.body.position.y = bodyY + (idle ? Math.sin(t * 1.7) * .004 : Math.abs(s) * .022) + (fl ? .05 + Math.abs(Math.sin(t * 17)) * .05 : 0); r('body', -(kind === 'goose' ? .16 * alarm : .1 * alarm - .05), 0, idle ? 0 : s * .09);
      const low = kind === 'goose' && run ? alarm : 0, bob = idle ? 0 : Math.sin(ph * 2) * .10 * (1 - alarm), look = idle ? Math.sin(t * .6) * .6 + Math.sin(t * 1.7) * .25 : 0, w = Math.sin(t * (fl ? 17 : 13)), fold = Math.cos(t * (fl ? 17 : 13)) * .5 - .05;
      r('neck0', -1.02 * low + bob, look * .4); r('neck1', -.38 * low - bob * .8, look * .4); r('head', 1.28 * low - (idle ? Math.max(0, Math.sin(t * .43) - .6) * 1.2 : 0), look * .6);
      wing(1, flap, w * .75 + .12, fold); wing(-1, flap, w * .75 + .12, fold);
      if (B.fan) { const o = .12 + .88 * Math.max(alarm, idle ? smooth01(Math.sin(t * .25) * 3 - 1.6) : 0); B.fan.scale.set(o, .6 + .4 * o, 1); r('fan', .95 * (1 - o)); }
    }
  } };
}

// ----------------------------------------------------------------
/** quality only moves the distances at which far versions take over; medium or low suits phones. */
export function createProps(quality: 'high' | 'medium' | 'low' = 'high'): Props {
  detail = quality === 'high' ? 1 : quality === 'medium' ? .6 : .3;
  return { scatter, vehicle, parked, animal,
    setTime(t) { uGlow.value = t === 'dusk' ? 1 : t === 'night' ? 1.3 : .12; },
    coin(count = 900) {
      const m = instanced(get('coin'), uber({ coat: true }), Array.from({ length: count }, () => ZERO), () => undefined);
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.name = 'coins'; return m;
    } };
}
