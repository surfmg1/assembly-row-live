// The shared skeleton: GLB reader, joints, limb solver. Used by the player, the crews, other riders and the pedestrians.
import * as THREE from 'three';
// @ts-ignore esbuild binary loader
import riderGlb from '../assets/rider.glb';
// @ts-ignore esbuild binary loader
import gearGlb from '../assets/rider-gear.glb';

// ---------------------------------------------------------------- models
type Ranges = Record<string, [number, number]>;
export interface Model { geo: THREE.BufferGeometry; ranges?: Ranges; cut?: number[]; morph?: Float32Array; name: string }
export interface Pack { models: Map<string, Model>; bones: string[]; joints: [number, number, number][]; image(name: string): Uint8Array | null; extras: Record<string, unknown> }
/** Reads the pipeline's own GLBs at once, without a loader round trip. */
export function unpack(src: Uint8Array): Pack {
  const u8 = src.byteOffset % 4 ? src.slice() : src, dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), jl = dv.getUint32(12, true), json = JSON.parse(new TextDecoder().decode(u8.subarray(20, 20 + jl))), bin = u8.byteOffset + 28 + jl, buf = u8.buffer as ArrayBuffer;
  const N: Record<string, number> = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  const read = (i: number, scale: number, norm: boolean): Float32Array => {
    const a = json.accessors[i], v = json.bufferViews[a.bufferView], n = N[a.type], out = new Float32Array(a.count * n), off = bin + v.byteOffset, [arr, size, k] = a.componentType === 5122 ? [new Int16Array(buf, off, v.byteLength >> 1), 2, 32767] : a.componentType === 5123 ? [new Uint16Array(buf, off, v.byteLength >> 1), 2, 65535] : [new Int8Array(buf, off, v.byteLength), 1, 127], st = (v.byteStride || size * n) / size, m = (norm ? scale / k : scale);
    for (let e = 0; e < a.count; e++) for (let c = 0; c < n; c++) out[e * n + c] = arr[e * st + c] * m; return out; };
  const models = new Map<string, Model>();
  for (const m of json.meshes) {
    const p = m.primitives[0], at = p.attributes, g = new THREE.BufferGeometry(), s = m.extras.scale as number, bytes = (i: number) => { const a = json.accessors[i], v = json.bufferViews[a.bufferView]; return new Uint8Array(buf.slice(bin + v.byteOffset, bin + v.byteOffset + a.count * 4)); };
    g.setAttribute('position', new THREE.BufferAttribute(read(at.POSITION, s, true), 3)); { const a = json.accessors[at.POSITION], o = new Int8Array(buf, bin + json.bufferViews[a.bufferView].byteOffset, a.count * 8), n = new Float32Array(a.count * 3); for (let e = 0; e < a.count; e++) { let x = o[e * 8 + 6] / 127, y = o[e * 8 + 7] / 127; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const q = x; x = (1 - Math.abs(y)) * (x >= 0 ? 1 : -1); y = (1 - Math.abs(q)) * (y >= 0 ? 1 : -1); } const l = Math.hypot(x, y, z) || 1; n[e * 3] = x / l; n[e * 3 + 1] = y / l; n[e * 3 + 2] = z / l; } g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); }
    if (at.TEXCOORD_0 !== undefined) g.setAttribute('uv', new THREE.BufferAttribute(read(at.TEXCOORD_0, 1 / 2048, false), 2));
    if (at.TEXCOORD_1 !== undefined) g.setAttribute('uv1', new THREE.BufferAttribute(read(at.TEXCOORD_1, 1, true), 2));
    if (at.COLOR_0 !== undefined) g.setAttribute('color', new THREE.BufferAttribute(bytes(at.COLOR_0), 4, true));
    if (at.JOINTS_0 !== undefined) { g.setAttribute('skinIndex', new THREE.BufferAttribute(bytes(at.JOINTS_0), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(bytes(at.WEIGHTS_0), 4, true)); }
    const ia = json.accessors[p.indices], iv = json.bufferViews[ia.bufferView]; g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf.slice(bin + iv.byteOffset, bin + iv.byteOffset + ia.count * 2)), 1));
    models.set(m.name, { name: m.name, geo: g, ranges: m.extras.ranges, cut: m.extras.cut, morph: at._MORPH !== undefined ? read(at._MORPH, s, true) : undefined });
  }
  return { models, bones: json.extras.bones, joints: json.extras.joints, extras: json.extras, image: n => { const i = json.extras.images?.[n]; if (i === undefined) return null; const v = json.bufferViews[i]; return new Uint8Array(buf.slice(bin + v.byteOffset, bin + v.byteOffset + v.byteLength)); } };
}
let pack: Pack | null = null, gear: Pack | null = null; export const P = () => pack ??= unpack(riderGlb), GP = () => gear ??= unpack(gearGlb);
const dataTex = (fill: [number, number, number]) => { const c = document.createElement('canvas'); c.width = c.height = 4; const g = c.getContext('2d')!; g.fillStyle = `rgb(${fill})`; g.fillRect(0, 0, 4, 4); const t = new THREE.Texture(c); t.channel = 1; t.anisotropy = 4; t.needsUpdate = true; return t; };
let normalMap: THREE.Texture | null = null, aoMap: THREE.Texture | null = null; export const NM = () => normalMap ??= dataTex([128, 128, 255]), AO = () => aoMap ??= dataTex([255, 255, 255]);
async function decode(t: THREE.Texture, bytes: Uint8Array | null) {
  if (!bytes) return; const bmp = await createImageBitmap(new Blob([bytes as BlobPart], { type: 'image/webp' }), { imageOrientation: 'flipY', colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  t.dispose(); t.image = bmp; t.flipY = false; t.needsUpdate = true;
}
/** Resolves when the baked fold and occlusion maps are decoded. createRider() may be called before that. */
export const riderReady: Promise<void> = (async () => { try { await Promise.all([decode(NM(), P().image('normal')), decode(AO(), P().image('ao'))]); } catch (e) { console.error('rider maps', e); } })();

// ---------------------------------------------------------------- joints
export const BONES = ['hips', 'spine', 'chest', 'neck', 'head', 'clavL', 'uarmL', 'larmL', 'handL', 'clavR', 'uarmR', 'larmR', 'handR', 'ulegL', 'llegL', 'footL', 'ulegR', 'llegR', 'footR', 'hood', 'tail'] as const;
export const [HIPS, SPINE, CHEST, NECK, HEAD, CLAV, UARM, LARM, HAND] = [0, 1, 2, 3, 4, 5, 6, 7, 8], ULEG = 13, LLEG = 14, FOOT = 15, HOOD = 19, TAIL = 20;     // arms: +4 for the right side, legs: +3
export type V3 = THREE.Vector3; export type Q4 = THREE.Quaternion;
export const vec = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), quat = () => new THREE.Quaternion(), X = vec(1), Y = vec(0, 1), Z = vec(0, 0, 1);
export const clamp = (v: number, a = 0, b = 1) => v < a ? a : v > b ? b : v, mix = (a: number, b: number, t: number) => a + (b - a) * t, ss = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const t1 = vec(), t2 = vec(), t3 = vec(), t4 = vec(), bx = vec(), by = vec(), bz = vec(), mm = new THREE.Matrix4(), qa = quat(), qb = quat(), qc = quat();
/** Orientation of a limb: its axis runs along `dir`, its bend faces `pole`. */
export function limbFrame(out: Q4, dir: V3, pole: V3): Q4 { by.copy(dir).normalize(); bx.copy(pole).addScaledVector(by, -pole.dot(by)); if (bx.lengthSq() < 1e-8) bx.set(by.y, -by.x, 0.01); bx.normalize(); bz.crossVectors(bx, by); mm.makeBasis(bx, by, bz); return out.setFromRotationMatrix(mm); }

/** The solver shared by every body: positions and rotations of all joints in body space (unscaled rig metres). */
export class Rig {
  rest: V3[]; pos: V3[]; q: Q4[]; bones: THREE.Bone[]; skeleton: THREE.Skeleton; root = new THREE.Group(); private bind: Q4[] = []; private len: number[] = []; shoulder = 1;
  constructor(joints: [number, number, number][]) {
    this.rest = joints.map(j => vec(...j)); this.rest[HOOD].set(-0.06, 1.42, 0); this.rest[TAIL].set(-0.16, 1.02, 0); this.pos = this.rest.map(v => v.clone()); this.q = this.rest.map(quat);
    this.bones = this.rest.map((_, i) => { const b = new THREE.Bone(); b.name = BONES[i]; this.root.add(b); return b; }); this.skeleton = new THREE.Skeleton(this.bones, this.rest.map(v => new THREE.Matrix4().makeTranslation(-v.x, -v.y, -v.z)));
    const R = this.rest, seg = (i: number, a: number, b: number, c: number) => { const axis = t1.copy(R[b]).sub(R[a]); this.len[i] = axis.length(); this.bind[i] = quat(); };
    for (const [a, b, c] of [[UARM, LARM, HAND], [UARM + 4, LARM + 4, HAND + 4], [ULEG, LLEG, FOOT], [ULEG + 3, LLEG + 3, FOOT + 3]]) { seg(a, a, b, c); seg(b, b, c, c); const mid = t3.copy(R[a]).add(R[c]).multiplyScalar(0.5), pole = t4.copy(R[b]).sub(mid); limbFrame(this.bind[a], t1.copy(R[b]).sub(R[a]), pole).invert(); limbFrame(this.bind[b], t1.copy(R[c]).sub(R[b]), pole).invert(); }
  }
  mesh(geo: THREE.BufferGeometry, mat: THREE.Material) { const m = new THREE.SkinnedMesh(geo, mat); m.bind(this.skeleton, new THREE.Matrix4()); m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; this.root.add(m); return m; }
  /** child joint carried rigidly by its parent */
  carry(child: number, parent: number, sx = 1) { const p = this.pos[child].copy(this.rest[child]).sub(this.rest[parent]); if (sx !== 1) p.z *= sx; p.applyQuaternion(this.q[parent]).add(this.pos[parent]); return p; }
  /** two-bone IK: a = first joint (already placed). Returns how far the target is out of reach. */
  reach(a: number, target: V3, pole: V3, soft = 0.997): number {
    const A = this.pos[a], l1 = this.len[a], l2 = this.len[a + 1]; t1.copy(target).sub(A); let d = t1.length(); const max = (l1 + l2) * soft, over = Math.max(0, d - max); if (d < 1e-5) { t1.set(0, -1, 0); d = 1; } t1.divideScalar(d); const D = clamp(d, Math.abs(l1 - l2) + 0.02, max), x = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    t2.copy(pole).addScaledVector(t1, -pole.dot(t1)).normalize(); const M = this.pos[a + 1].copy(A).addScaledVector(t1, x).addScaledVector(t2, h), E = this.pos[a + 2].copy(A).addScaledVector(t1, D); t3.copy(t2);
    limbFrame(this.q[a], t4.copy(M).sub(A), t3).multiply(this.bind[a]); limbFrame(this.q[a + 1], t4.copy(E).sub(M), t3).multiply(this.bind[a + 1]); return over;
  }
  max(a: number) { return this.len[a] + this.len[a + 1]; }
  write() { for (let i = 0; i < this.bones.length; i++) { this.bones[i].position.copy(this.pos[i]); this.bones[i].quaternion.copy(this.q[i]); } }
}
