// The player and the pedestrians. Meshes come from blender/rider*.py (skinned to one flat list of joints whose rest
// rotation is identity), everything that moves is solved here: board, legs (two-bone IK to the bindings), torso, arms.
// Rig frame: board points -z, the regular rider's chest faces +x (toe side), left foot in front. Riding switch, the caller turns
// the group half round, so travel is +z and only the head and the arms change sides.
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { BoardVisual, CharacterVisual, FabricVisual, GoggleVisual, HeadVisual, Item, Look, RiderPose, StickerVisual } from './types';
import { paintBoard, paintBoardBase, paintFabric, paintSticker } from './art';
// @ts-ignore esbuild binary loader
import riderGlb from '../assets/rider.glb';
// @ts-ignore esbuild binary loader
import pedGlb from '../assets/rider-peds.glb';

export interface Rider { object: THREE.Group; setLook(look: Look, get: (id: string) => Item | undefined): void; update(p: RiderPose, dt: number): void; hands(out: [THREE.Vector3, THREE.Vector3]): void }
export interface Ped { object: THREE.Group; update(state: 'walk' | 'stand' | 'startled' | 'cheer', speed: number, time: number, dt: number): void }

// ---------------------------------------------------------------- models
type Ranges = Record<string, [number, number]>;
interface Model { geo: THREE.BufferGeometry; ranges?: Ranges; cut?: number[]; morph?: Float32Array; name: string }
interface Pack { models: Map<string, Model>; bones: string[]; joints: [number, number, number][]; image(name: string): Uint8Array | null; extras: Record<string, unknown> }
/** Reads the pipeline's own GLBs at once, without a loader round trip. */
function unpack(src: Uint8Array): Pack {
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
let pack: Pack | null = null, peds: Pack | null = null; const P = () => pack ??= unpack(riderGlb), PP = () => peds ??= unpack(pedGlb);
const dataTex = (fill: [number, number, number]) => { const c = document.createElement('canvas'); c.width = c.height = 4; const g = c.getContext('2d')!; g.fillStyle = `rgb(${fill})`; g.fillRect(0, 0, 4, 4); const t = new THREE.Texture(c); t.channel = 1; t.anisotropy = 4; t.needsUpdate = true; return t; };
let normalMap: THREE.Texture | null = null, aoMap: THREE.Texture | null = null; const NM = () => normalMap ??= dataTex([128, 128, 255]), AO = () => aoMap ??= dataTex([255, 255, 255]);
async function decode(t: THREE.Texture, bytes: Uint8Array | null) {
  if (!bytes) return; const bmp = await createImageBitmap(new Blob([bytes as BlobPart], { type: 'image/webp' }), { imageOrientation: 'flipY', colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  t.dispose(); t.image = bmp; t.flipY = false; t.needsUpdate = true;
}
/** Resolves when the baked fold and occlusion maps are decoded. createRider() may be called before that. */
export const riderReady: Promise<void> = (async () => { try { await Promise.all([decode(NM(), P().image('normal')), decode(AO(), P().image('ao'))]); } catch (e) { console.error('rider maps', e); } })();

// ---------------------------------------------------------------- joints
const BONES = ['hips', 'spine', 'chest', 'neck', 'head', 'clavL', 'uarmL', 'larmL', 'handL', 'clavR', 'uarmR', 'larmR', 'handR', 'ulegL', 'llegL', 'footL', 'ulegR', 'llegR', 'footR', 'hood', 'tail'] as const;
const [HIPS, SPINE, CHEST, NECK, HEAD, CLAV, UARM, LARM, HAND] = [0, 1, 2, 3, 4, 5, 6, 7, 8], ULEG = 13, LLEG = 14, FOOT = 15, HOOD = 19, TAIL = 20;     // arms: +4 for the right side, legs: +3
type V3 = THREE.Vector3; type Q4 = THREE.Quaternion;
const vec = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), quat = () => new THREE.Quaternion(), X = vec(1), Y = vec(0, 1), Z = vec(0, 0, 1);
const clamp = (v: number, a = 0, b = 1) => v < a ? a : v > b ? b : v, mix = (a: number, b: number, t: number) => a + (b - a) * t, ss = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const t1 = vec(), t2 = vec(), t3 = vec(), t4 = vec(), bx = vec(), by = vec(), bz = vec(), mm = new THREE.Matrix4(), qa = quat(), qb = quat(), qc = quat();
/** Orientation of a limb: its axis runs along `dir`, its bend faces `pole`. */
function limbFrame(out: Q4, dir: V3, pole: V3): Q4 { by.copy(dir).normalize(); bx.copy(pole).addScaledVector(by, -pole.dot(by)); if (bx.lengthSq() < 1e-8) bx.set(by.y, -by.x, 0.01); bx.normalize(); bz.crossVectors(bx, by); mm.makeBasis(bx, by, bz); return out.setFromRotationMatrix(mm); }

/** The solver shared by every body: positions and rotations of all joints in body space (unscaled rig metres). */
class Rig {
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

// ---------------------------------------------------------------- springs: every pose channel is critically damped
const CH = ['hy', 'hx', 'hz', 'lean', 'side', 'pitch', 'twist', 'htwist', 'headY', 'headP', 'headR', 'knee', 'by', 'bx', 'bz', 'bRoll', 'bPitch', 'bYaw', 'lx', 'ly', 'lz', 'rx', 'ry', 'rz', 'gl', 'gr'] as const;
type Ch = typeof CH[number]; type Pose = Record<Ch, number>;
const blank = (): Pose => { const o = {} as Pose; for (const k of CH) o[k] = 0; return o; };
const SPEED: Partial<Pose> = { hy: 15, hx: 12, hz: 9, lean: 9, side: 9, pitch: 11, twist: 9, htwist: 9, headY: 8, headP: 9, by: 14, bx: 12, bz: 12, bRoll: 12, bPitch: 12, bYaw: 12, lx: 9, ly: 8, lz: 9, rx: 8.5, ry: 7.5, rz: 8.5, gl: 14, gr: 14 };

// ---------------------------------------------------------------- materials
/** Cloth: baked folds + occlusion from the atlas, print from the painter, and a little relief from the print itself (weave, quilting, seams). */
function relief<T extends THREE.MeshStandardMaterial>(m: T, depth: { value: number }): T {
  m.onBeforeCompile = s => { s.uniforms.uRelief = depth; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uRelief;').replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
#ifdef USE_MAP
{ vec2 gx = dFdx(vMapUv), gy = dFdy(vMapUv); float fade = 1. - smoothstep(1.2, 3.2, max(length(gx), length(gy)) * 512.); const vec3 L = vec3(.3,.55,.15); float h0 = dot(texture2D(map, vMapUv).rgb, L), hx = dot(texture2D(map, vMapUv + gx).rgb, L) - h0, hy = dot(texture2D(map, vMapUv + gy).rgb, L) - h0;
  vec3 sx = dFdx(vViewPosition), sy = dFdy(vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1) * faceDirection; vec3 gr = sign(dt) * (hx * r1 + hy * r2) * uRelief * fade; normal = normalize(abs(dt) * normal + gr); }
#endif`); }; m.customProgramCacheKey = () => 'cloth-relief'; return m;
}
const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function paintTex(w: number, h: number, repeat = false) { const t = new THREE.CanvasTexture(canvas(w, h)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
const ctx = (t: THREE.CanvasTexture) => (t.image as HTMLCanvasElement).getContext('2d')!;
/** Grey height tiles: knit, ribs and hair strands. */
function tile(kind: 'knit' | 'rib' | 'hair') {
  const n = 128, c = canvas(n, n), g = c.getContext('2d')!, im = g.createImageData(n, n); let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, col = Array.from({ length: 64 }, rnd);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let v: number; if (kind === 'knit') { const u = x / n * 16, w = u % 1 - 0.5, k = (y / n * 16 + Math.abs(w) * 1.3) % 1; v = (0.35 + 0.65 * Math.sin(k * Math.PI)) * (0.35 + 0.65 * Math.cos(w * Math.PI)) * (1 - 0.8 * Math.exp(-((w / 0.1) ** 2))); } else if (kind === 'rib') { const u = x / n * 9 % 1, k = y / n * 14 % 1; v = Math.sin(u * Math.PI) ** 0.8 * (0.8 + 0.2 * Math.sin(k * Math.PI)); } else { const i = x / n * 64, a = Math.floor(i), f = i - a; v = mix(col[a], col[(a + 1) % 64], f * f * (3 - 2 * f)) * 0.6 + 0.4 * Math.sin(x / n * Math.PI * 2 * 11 + 0.6 * Math.sin(y / n * Math.PI * 2)) ** 2; }
    const i = (y * n + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = v * 255; im.data[i + 3] = 255; }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
let tiles: { knit: THREE.Texture; rib: THREE.Texture; hair: THREE.Texture } | null = null; const T = () => tiles ??= { knit: tile('knit'), rib: tile('rib'), hair: tile('hair') };

// ---------------------------------------------------------------- the board
const LEN = 1.56, HALF = LEN / 2, CONTACT = 0.60;
/** half width of the outline and height of the base at z */
const outline = (z: number) => { const a = Math.abs(z); if (a <= CONTACT) return 0.1245 + 0.0215 * (a / CONTACT) ** 2; const t = (a - CONTACT) / (HALF - CONTACT); return 0.146 * Math.sqrt(Math.max(0, 1 - t ** 2.35)); };
const rocker = (z: number) => { const a = Math.abs(z); return a < CONTACT ? 0.004 * (1 - (a / CONTACT) ** 2) : 0.062 * ((a - CONTACT) / (HALF - CONTACT)) ** 1.75; };
const DECK = 0.0125;
function boardGeometry(): { top: THREE.BufferGeometry; base: THREE.BufferGeometry; edge: THREE.BufferGeometry } {
  const zs: number[] = []; for (let i = 0; i <= 14; i++) zs.push(-CONTACT + 2 * CONTACT * i / 14); const tip: number[] = []; for (let i = 1; i <= 11; i++) tip.push(CONTACT + (HALF - CONTACT) * Math.sin(i / 11 * Math.PI / 2)); const Zs = [...tip.map(v => -v).reverse(), ...zs, ...tip];
  const thick = (z: number) => { const a = Math.abs(z); return a < 0.42 ? DECK : mix(DECK, 0.0075, ss(0.42, HALF, a)); };
  // cross-section, fractions of the half width and of the thickness; sheets are split by material
  const strip = (cols: [number, number, number][], uv: (x: number, z: number) => [number, number], colour?: [number, number, number][]) => { const p: number[] = [], u: number[] = [], c: number[] = [], ix: number[] = []; const n = cols.length;
    for (const z of Zs) { const w = Math.max(outline(z), 0.0008), y0 = rocker(z), th = thick(z); cols.forEach(([f, inset, h], i) => { const x = f * Math.max(0.0003, w - inset); p.push(x, y0 + h * th, z); u.push(...uv(x, z)); if (colour) c.push(...colour[i]); }); }
    for (let r = 0; r < Zs.length - 1; r++) for (let i = 0; i < n - 1; i++) { const a = r * n + i, b = a + 1, d = a + n, e = d + 1; ix.push(a, d, b, b, d, e); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); if (colour) g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; };
  const uvTop = (x: number, z: number): [number, number] => [x / 0.296 + 0.5, 0.5 - z / LEN], uvBase = (x: number, z: number): [number, number] => [0.5 - x / 0.296, 0.5 - z / LEN];
  const top = strip([[-1, 0.0012, 0.86], [-1, 0.004, 1], [-0.5, 0.004, 1], [0, 0.004, 1], [0.5, 0.004, 1], [1, 0.004, 1], [1, 0.0012, 0.86]], uvTop);
  const base = strip([[1, 0.0022, 0], [0, 0.0022, 0], [-1, 0.0022, 0]], uvBase);
  const W: [number, number, number] = [0.045, 0.047, 0.055], S: [number, number, number] = [0.78, 0.8, 0.84], half = (s: number) => { const a: [number, number, number][] = [[s, 0.0012, 0.86], [s, 0, 0.28], [s, 0, 0.28], [s, 0.0002, 0.02], [s, 0.0022, 0]]; const c = [W, W, S, S, S]; return s > 0 ? strip(a, () => [0, 0], c) : strip(a.reverse(), () => [0, 0], c.reverse()); };
  const l = half(-1), r = half(1), n = l.getAttribute('position').count, join = (k: string, s: number) => new THREE.Float32BufferAttribute([...l.getAttribute(k).array, ...r.getAttribute(k).array], s), edge = new THREE.BufferGeometry(); edge.setAttribute('position', join('position', 3)); edge.setAttribute('color', join('color', 3)); edge.setAttribute('uv', join('uv', 2)); edge.setIndex([...Array.from(l.index!.array), ...Array.from(r.index!.array, i => i + n)]); edge.computeVertexNormals();
  return { top, base, edge: mergeVertices(edge) };
}
/** Where stickers go on the topsheet: along the board (m from the centre, nose negative), across, size, turn. */
const SLOTS: [number, number, number, number][] = [[-0.52, 0.005, 0.165, -0.16], [0.50, -0.008, 0.16, 0.2], [0.035, 0.03, 0.145, 0.1], [-0.075, -0.042, 0.115, -0.3]];

// ---------------------------------------------------------------- character shape
const FEM: Record<string, number> = { c_nia: 1, c_marisol: 0.95, c_june: 0.9, c_priya: 1, c_kenji: 0.12, c_theo: 0.08, c_declan: 0 };
const EDGE_R = 0.045;                                                         // foot sole above the snow at scale 1
const ANKLE = vec(-0.045, 0.140, 0.275);

export function createRider(): Rider {
  const pk = P(), rig = new Rig(pk.joints), object = new THREE.Group(), inner = new THREE.Group(), body = rig.root, boardG = new THREE.Group(); object.name = 'rider'; object.add(inner); inner.add(body, boardG);
  // ---- skinned parts
  const own = (n: string) => { const m = pk.models.get(n)!; const g = m.geo.clone(); return { ...m, geo: g, base: (m.geo.getAttribute('position').array as Float32Array).slice(), nrm: m.geo.getAttribute('normal').array as Float32Array }; };
  const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ vertexColors: true, normalMap: NM(), aoMap: AO(), aoMapIntensity: 1, ...o });
  const cloth = () => { const depth = { value: 0.0009 }, map = paintTex(512, 512, true); return { depth, map, mat: relief(new THREE.MeshPhysicalMaterial({ vertexColors: true, normalMap: NM(), normalScale: new THREE.Vector2(1.15, 1.15), aoMap: AO(), aoMapIntensity: 1.1, map, roughness: 0.74, sheen: 0.55, sheenRoughness: 0.55, side: THREE.DoubleSide }), depth), key: '' }; };
  const jacketC = cloth(), pantsC = cloth(), jacket = own('jacket'), pants = own('pants'), gloves = own('gloves'), boots = own('boots'), headM = own('head');
  const skinMat = std({ roughness: 0.52, color: '#c68a5e' }), gloveMat = std({ roughness: 0.62, color: '#26282d' }), bootMat = std({ roughness: 0.55, color: '#4a4d54' });
  const mJacket = rig.mesh(jacket.geo, jacketC.mat), mPants = rig.mesh(pants.geo, pantsC.mat), mGloves = rig.mesh(gloves.geo, gloveMat), mBoots = rig.mesh(boots.geo, bootMat), mHead = rig.mesh(headM.geo, skinMat); mHead.name = 'skin'; mJacket.name = 'jacket'; mPants.name = 'pants'; mGloves.name = 'gloves'; mBoots.name = 'boots';
  const jacketIndex = jacket.geo.index!.array.slice() as Uint16Array, showRanges = (keys: string[]) => { const ix = jacket.geo.index!, a = ix.array as Uint16Array; let n = 0; for (const k in jacket.ranges) if (keys.includes(k)) { const [s, c] = jacket.ranges[k]; a.set(jacketIndex.subarray(s, s + c), n); n += c; } jacket.geo.setDrawRange(0, n); ix.needsUpdate = true; };
  /** the yeti wears the trousers as shorts; the fur hides the cut */
  const pantsIndex = pants.geo.index!.array.slice() as Uint16Array; let short = false; const shorts = (on: boolean) => { if (on === short) return; short = on; const ix = pants.geo.index!, a = ix.array as Uint16Array; let n = 0; for (let i = 0; i < pantsIndex.length; i += 3) { const y = (pants.base[pantsIndex[i] * 3 + 1] + pants.base[pantsIndex[i + 1] * 3 + 1] + pants.base[pantsIndex[i + 2] * 3 + 1]) / 3; if (!on || (y > 0.53 && y < 0.815)) { a[n++] = pantsIndex[i]; a[n++] = pantsIndex[i + 1]; a[n++] = pantsIndex[i + 2]; } } pants.geo.setDrawRange(0, n); ix.needsUpdate = true; };
  // ---- rigid parts on the head
  const headB = rig.bones[HEAD], rigidGeo = (n: string) => pk.models.get(n)!; const solid = (geo: THREE.BufferGeometry, mat: THREE.Material, parent: THREE.Object3D = headB) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; parent.add(m); return m; };
  const hairMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, bumpMap: T().hair, bumpScale: 1.2 }), hang = { value: new THREE.Vector2() }, hair = solid(rigidGeo('hair_short').geo.clone(), hairMat), beard = solid(rigidGeo('beard').geo, hairMat); hair.name = 'hair';
  hairMat.onBeforeCompile = s => { s.uniforms.uHang = hang; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec2 uHang;').replace('#include <begin_vertex>', `#include <begin_vertex>
{ float drop = max(0., -.035 - position.y), w = drop / (drop + .05) * min(1., drop * 14.); vec2 a = uHang * w; float c = cos(a.x), n = sin(a.x); vec3 p = transformed + vec3(0., .035, 0.); p.xy = vec2(c * p.x - n * p.y, n * p.x + c * p.y); c = cos(a.y); n = sin(a.y); p.yz = vec2(c * p.y - n * p.z, n * p.y + c * p.z); transformed = p - vec3(0., .035, 0.); }`); };
  const uL = { a: { value: new THREE.Color() }, b: { value: new THREE.Color() } }, lensMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0.92, roughness: 0.07, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.5, map: null });
  lensMat.defines = { ...lensMat.defines, USE_UV: '' }; lensMat.onBeforeCompile = s => { s.uniforms.uLa = uL.a; s.uniforms.uLb = uL.b; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uLa, uLb;').replace('#include <lights_physical_fragment>', `{ float nv = saturate(dot(normal, normalize(vViewPosition))); float k = smoothstep(0., 1., (vUv.y - .5) * .75 + (vUv.x - .5) * .35 + .28 + pow(1. - nv, 1.4) * 1.1); diffuseColor.rgb = mix(uLa, uLb, k); totalEmissiveRadiance += diffuseColor.rgb * .05; }\n#include <lights_physical_fragment>`); };
  const lens = solid(rigidGeo('lens').geo, lensMat); lens.name = 'lens'; const frameMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38 }), frame = solid(rigidGeo('gogframe').geo, frameMat); frame.name = 'goggle-frame';
  const strapGeo = rigidGeo('strap').geo.clone(), strapBase = (strapGeo.getAttribute('position').array as Float32Array).slice(), strapMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, bumpMap: T().rib, bumpScale: 0.6 }), strap = solid(strapGeo, strapMat); strap.name = 'goggle-strap';
  const hatMap = paintTex(256, 256, true), hatA = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }), hatB = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }), hats: THREE.Mesh[] = []; const hat = (i: number, geo: THREE.BufferGeometry, mat: THREE.Material) => { const m = hats[i] ??= solid(geo, mat); m.geometry = geo; m.material = mat; m.visible = true; m.name = 'headwear'; return m; };
  // ---- board
  const bg = boardGeometry(), topTex = paintTex(320, 1280), baseTex = paintTex(256, 1024), topMat = new THREE.MeshPhysicalMaterial({ map: topTex, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.08 }), baseMat = new THREE.MeshStandardMaterial({ map: baseTex, roughness: 0.3 }), edgeMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.75 });
  const mTop = solid(bg.top, topMat, boardG), mBase = solid(bg.base, baseMat, boardG), mEdge = solid(bg.edge, edgeMat, boardG); mTop.name = 'topsheet'; mBase.name = 'base'; mEdge.name = 'edge';
  const bindGeo = rigidGeo('bindings').geo.clone(); { const c = bindGeo.getAttribute('color'), a = new Float32Array(c.count * 3); for (let i = 0; i < c.count; i++) { a[i * 3] = c.getX(i); a[i * 3 + 1] = c.getY(i); a[i * 3 + 2] = c.getZ(i); } bindGeo.setAttribute('zone', new THREE.BufferAttribute(a, 3)); bindGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(c.count * 3), 3)); }
  const bindMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.1 }), bindings = solid(bindGeo, bindMat, boardG); bindings.name = 'bindings';
  // ---- alternate bodies
  const alts = new Map<string, THREE.SkinnedMesh[]>(); let bodyKind: CharacterVisual['body'] = 'human';
  const altMat = (kind: string, part: string) => part === 'fur' ? new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.95, sheen: 0.6, sheenRoughness: 0.6, sheenColor: new THREE.Color('#dfeaf5'), side: THREE.DoubleSide }) : part === 'metal' ? new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.36, metalness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.25 }) : part === 'glow' ? new THREE.MeshStandardMaterial({ color: '#0b0d10', emissive: '#ffb23e', emissiveIntensity: 1.6 }) : kind === 'snowman' && part === 'snow' ? new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.82, sheen: 0.5, sheenColor: new THREE.Color('#cfe4ff'), bumpMap: T().knit, bumpScale: 0 }) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide });
  const alt = (kind: string) => { let l = alts.get(kind); if (!l) { l = []; for (const [n, m] of pk.models) if (n.startsWith(kind + '_') || (n === 'scarf_cloth' && kind !== 'yeti')) { const part = n === 'scarf_cloth' ? 'cloth' : n.slice(kind.length + 1), mat = part.startsWith('cloth') && part !== 'cloth2' ? jacketC.mat : part === 'cloth2' ? pantsC.mat : altMat(kind, part), s = rig.mesh(m.geo, mat); s.name = n; l.push(s); if (part === 'fur') { const f = rig.mesh(furLocks(m.geo, 1700), mat); f.name = 'yeti_locks'; l.push(f); } } alts.set(kind, l); } return l; };

  let scale = 1, lookKey = '', shapeKey = '', boardKey = '';
  /** Rewrites the clothes for a build: a push along the normals, never per frame. */
  const shape = (v: CharacterVisual, fem: number) => {
    const k = v.build === 'stocky' ? 1 : v.build === 'slim' ? -1 : 0, key = v.build + fem.toFixed(2) + v.body; if (key === shapeKey) return; shapeKey = key; rig.shoulder = 1 + (k > 0 ? 0.07 : k < 0 ? -0.05 : 0) - 0.06 * fem;
    const push = (m: ReturnType<typeof own>, f: (x: number, y: number, z: number) => number) => { const a = m.geo.getAttribute('position') as THREE.BufferAttribute, o = a.array as Float32Array, b = m.base, n = m.nrm; for (let i = 0; i < o.length; i += 3) { const d = f(b[i], b[i + 1], b[i + 2]); o[i] = b[i] + n[i] * d; o[i + 1] = b[i + 1] + n[i + 1] * d; o[i + 2] = b[i + 2] + n[i + 2] * d; } a.needsUpdate = true; };
    push(jacket, (x, y, z) => { const torso = 1 - ss(0.2, 0.3, Math.abs(z)), collar = 1 - ss(1.36, 1.42, y), g = k > 0 ? 0.022 * torso * (0.55 + 0.45 * Math.exp(-(((y - 0.98) / 0.16) ** 2)) + 0.35 * ss(-0.02, 0.1, x) * Math.exp(-(((y - 1.0) / 0.13) ** 2))) + 0.010 * (1 - torso) : k < 0 ? -0.013 * torso - 0.007 * (1 - torso) : 0; return collar * (g - 0.008 * fem * torso * Math.exp(-(((y - 1.02) / 0.1) ** 2))); });
    push(pants, (_x, y) => (k > 0 ? 0.014 : k < 0 ? -0.009 : 0) * ss(0.12, 0.3, y)); push(gloves, () => k > 0 ? 0.0022 : fem > 0.5 ? -0.0018 : 0);
    const a = headM.geo.getAttribute('position') as THREE.BufferAttribute, o = a.array as Float32Array, b = headM.base, mo = headM.morph!; for (let i = 0; i < o.length; i++) o[i] = b[i] + (mo[i] - b[i]) * fem; if (k) for (let i = 0; i < o.length; i += 3) { const y = b[i + 1], j = Math.exp(-(((y - 1.45) / 0.045) ** 2)) * (k > 0 ? 0.0045 : -0.002); o[i] += headM.nrm[i] * j; o[i + 1] += headM.nrm[i + 1] * j; o[i + 2] += headM.nrm[i + 2] * j; } a.needsUpdate = true;
  };
  const fabric = (c: ReturnType<typeof cloth>, v: FabricVisual) => {
    const key = JSON.stringify(v); if (key === c.key) return; c.key = key; const g = ctx(c.map); g.save(); g.clearRect(0, 0, 512, 512); paintFabric(g, 512, v); g.restore(); c.map.needsUpdate = true; const m = c.mat, metal = v.metal ?? 0;
    m.metalness = metal * 0.75; m.roughness = mix(0.76, 0.3, metal); m.sheen = 0.55 * (1 - metal); m.sheenColor.set(v.a).lerp(new THREE.Color('#ffffff'), 0.35).multiplyScalar(0.5); m.iridescence = v.pattern === 'holo' ? 1 : 0; m.iridescenceIOR = 1.6; c.depth.value = v.pattern === 'puffer' ? 0.012 : 0.0006; const glow = v.glow ?? 0; if (!!glow !== !!m.emissiveMap) { m.emissiveMap = glow ? c.map : null; m.needsUpdate = true; } m.emissive.setScalar(glow ? 1 : 0); m.emissiveIntensity = glow * 1.3;
  };
  const DARK = new THREE.Color('#24262b'), tc = new THREE.Color();
  const headwear = (v: HeadVisual) => {
    for (const h of hats) h.visible = false; const s = v.shape, pat: FabricVisual = { kind: 'fabric', pattern: v.pattern ?? 'solid', a: v.a, b: v.b, c: v.b };
    for (const [m, col] of [[hatA, v.a], [hatB, v.b]] as const) { m.map = null; m.bumpMap = null; m.color.set(col); m.metalness = 0; m.roughness = 0.88; m.clearcoat = 0; m.sheen = 0; m.emissive.setScalar(0); }
    if (v.pattern || s === 'cap' || s === 'bucket' || s === 'hood') { const g = ctx(hatMap); g.save(); g.clearRect(0, 0, 256, 256); paintFabric(g, 256, pat); g.restore(); hatMap.needsUpdate = true; hatA.map = hatMap; hatA.color.set('#ffffff'); hatMap.repeat.set(s === 'hood' ? 1 : s === 'helmet' ? 1 : 2 / 3, s === 'hood' || s === 'helmet' ? 1 : 0.7); }
    const knit = (m: THREE.MeshPhysicalMaterial, t: THREE.Texture, x: number, y: number, k: number) => { t.repeat.set(x, y); m.bumpMap = t; m.bumpScale = k; m.sheen = 0.7; m.sheenRoughness = 0.5; m.sheenColor.copy(m.color).multiplyScalar(0.5); };
    if (s === 'beanie' || s === 'pompom') { knit(hatA, T().knit, 2, 2.4, 2.4); knit(hatB, T().rib, 2.4, 1, 3); hat(0, rigidGeo(s + '_a').geo, hatA); hat(1, rigidGeo(s === 'beanie' ? 'beanie_b' : 'pompom_b0').geo, hatB); if (s === 'pompom') hat(2, rigidGeo('pompom_b1').geo, hatB); }
    else { hat(0, rigidGeo(s + '_a').geo, hatA); hat(1, rigidGeo(s + '_b').geo, hatB); }
    if (s === 'helmet') { hatA.roughness = 0.42; hatA.clearcoat = 0.9; hatA.clearcoatRoughness = 0.12; hatB.color.lerp(DARK, 0.35); }
    if (s === 'crown') { hatA.metalness = 1; hatA.roughness = 0.24; hatB.roughness = 0.35; hatB.sheen = 1; hatB.sheenColor.set(v.b); }
    if (s === 'antlers') hatA.roughness = 0.6; if (s === 'lobster') { hatA.sheen = 1; hatA.sheenRoughness = 0.4; hatA.sheenColor.set(v.b).multiplyScalar(0.6); hatB.color.set('#14110f'); hatB.roughness = 0.15; hatB.clearcoat = 1; }
    for (const m of [hatA, hatB]) m.needsUpdate = true;
  };
  const setBoard = (v: BoardVisual, stickers: (StickerVisual | null)[]) => {
    const key = JSON.stringify([v, stickers]); if (key === boardKey) return; boardKey = key; let g = ctx(topTex); const w = 320, h = 1280; g.save(); paintBoard(g, w, h, v); g.restore();
    stickers.slice(0, 4).forEach((s, i) => { if (!s) return; const [z, x, size, turn] = SLOTS[i], px = size / LEN * h, c = canvas(256, 256), q = c.getContext('2d')!; paintSticker(q, 256, s); g.save(); g.translate((x / 0.296 + 0.5) * w, (z / LEN + 0.5) * h); g.rotate(turn); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 3; g.shadowOffsetY = 1; g.scale(size / 0.296 * w / 256, px / 256); g.drawImage(c, -128, -128); g.restore(); });
    topTex.needsUpdate = true; g = ctx(baseTex); g.save(); g.setTransform(-1, 0, 0, 1, 256, 0); paintBoardBase(g, 256, 1024, v); g.restore(); baseTex.needsUpdate = true;
  };
  const tintBindings = (accent: THREE.Color) => { const z = bindGeo.getAttribute('zone') as THREE.BufferAttribute, c = bindGeo.getAttribute('color') as THREE.BufferAttribute, k = new THREE.Color(); for (let i = 0; i < z.count; i++) { const part = z.getY(i), ao = 0.35 + 0.65 * z.getZ(i); if (part > 0.9) k.setRGB(0.028, 0.03, 0.034); else if (part < 0.1) k.copy(accent); else k.setRGB(0.085, 0.088, 0.098); c.setXYZ(i, k.r * ao, k.g * ao, k.b * ao); } c.needsUpdate = true; };

  const setLook: Rider['setLook'] = (look, get) => {
    const key = JSON.stringify(look); if (key === lookKey) return; const vis = <K extends Item['visual']['kind']>(id: string | null, kind: K) => { const v = id ? get(id)?.visual : undefined; return v && v.kind === kind ? v as Extract<Item['visual'], { kind: K }> : null; };
    const c: CharacterVisual = vis(look.character, 'character') ?? { kind: 'character', skin: '#c68a5e', hair: '#2a1a14', hairStyle: 'short', build: 'athletic', height: 1.76, body: 'human', bio: '' };
    const j: FabricVisual = vis(look.jacket, 'fabric') ?? { kind: 'fabric', pattern: 'solid', a: '#d8552b', b: '#1f2b3a', c: '#f0e8d8' }, p: FabricVisual = vis(look.pants, 'fabric') ?? { kind: 'fabric', pattern: 'solid', a: '#3a4350', b: '#222222', c: '#dddddd' }, h: HeadVisual = vis(look.headwear, 'head') ?? { kind: 'head', shape: 'beanie', a: '#157a80', b: '#f2a13c' }, g: GoggleVisual = vis(look.goggles, 'goggles') ?? { kind: 'goggles', lens: '#ff9a2e', lens2: '#ffd57a', frame: '#1d2026' }, b: BoardVisual = vis(look.board, 'board') ?? { kind: 'board', art: 'line', base: '#222222' };
    lookKey = key; bodyKind = c.body; const human = c.body === 'human'; fabric(jacketC, j); fabric(pantsC, p); setBoard(b, look.stickers.map(s => vis(s, 'sticker')));
    scale = clamp(c.height / 1.76, 0.9, 1.16); body.scale.setScalar(scale); bindings.scale.setScalar(1); shape(human ? c : { ...c, build: c.body === 'yeti' ? 'stocky' : 'athletic' }, human ? FEM[look.character] ?? (c.beard ? 0 : ['bun', 'ponytail', 'braids'].includes(c.hairStyle) ? 0.8 : 0.3) : 0);
    skinMat.color.set(c.skin); hairMat.color.set(c.hair); gloveMat.color.copy(DARK).lerp(tc.set(j.b), 0.18); bootMat.color.set('#767b85').lerp(tc.set(p.b), 0.15);
    // clothing shown per body
    const hoodUp = h.shape === 'hood', ped = c.body === 'yeti'; mHead.visible = human || ped; mGloves.visible = human; mBoots.visible = c.body !== 'robot'; mPants.visible = human || ped; shorts(ped); mJacket.visible = human || ped; showRanges([...(ped ? ['jacket0'] : ['jacket0', 'jacket1', 'jacket2']), ...(hoodUp ? [] : ['hood3'])]);
    for (const l of alts.values()) for (const m of l) m.visible = false; if (!human) for (const m of alt(c.body)) m.visible = true;
    // hair, trimmed to what a hat leaves showing
    const style = c.hairStyle; hair.visible = human && style !== 'bald' && !(hoodUp && style !== 'long' && style !== 'braids'); if (hair.visible) { const m = rigidGeo('hair_' + style), cut = m.cut!, open = h.shape === 'antlers' || h.shape === 'crown'; hair.geometry = m.geo; m.geo.setDrawRange(0, open ? Infinity : hoodUp ? cut[0] : h.shape === 'cap' ? cut[2] : cut[1]); } beard.visible = human && !!c.beard;
    headwear(h); for (const m of hats) { const big = c.body === 'yeti' ? 1.16 : c.body === 'snowman' ? 1.18 : c.body === 'robot' ? 1.10 : 1; m.scale.setScalar(big); if (h.shape === 'crown' && human && style !== 'bald') { const w = style === 'curly' ? 1.36 : 1.14; m.scale.set(w, style === 'curly' ? 1.20 : 1.08, w); } }
    // goggles: the strap runs over the hat, or under a helmet or hood
    const gs = c.body === 'yeti' ? 1.14 : c.body === 'snowman' ? 1.12 : c.body === 'robot' ? 1.06 : 1, over: Partial<Record<HeadVisual['shape'], number>> = { beanie: 0.0155, pompom: 0.0155, cap: 0.010, bucket: 0.004, helmet: 0.030, lobster: 0.020, antlers: human && style !== 'bald' ? 0.014 : 0.002, crown: human && style !== 'bald' ? 0.014 : 0.002 }, push = (over[h.shape] ?? 0.002); for (const m of [lens, frame, strap]) m.scale.setScalar(gs); strap.visible = !hoodUp; beard.scale.setScalar(1);
    { const a = strapGeo.getAttribute('position') as THREE.BufferAttribute, o = a.array as Float32Array; for (let i = 0; i < o.length; i += 3) { const x = strapBase[i] - 0.004, z = strapBase[i + 2], r = Math.hypot(x, z) || 1, k = push * ss(1.24, 1.52, Math.abs(Math.atan2(z, x))) / r; o[i] = strapBase[i] + x * k; o[i + 1] = strapBase[i + 1]; o[i + 2] = z + z * k; } a.needsUpdate = true; }
    uL.a.value.set(g.lens); uL.b.value.set(g.lens2); frameMat.color.set(g.frame); strapMat.color.set(g.lens).lerp(tc.set(g.frame), 0.55); tintBindings(tc.set(j.a).lerp(DARK, 0.15).clone());
  };

  // ---------------------------------------------------------------- animation
  const cur = blank(), vel = blank(), tgt = blank(); for (const k of CH) cur[k] = k === 'hy' ? 0.92 : 0; cur.lx = cur.rx = 0.1; cur.ly = cur.ry = 0.85; cur.lz = -0.42; cur.rz = 0.42; let first = true, airT = 0, wasAir = false, lastFall = -1, prevY = 0, flutter = 0, hoodV = 0, hoodA = 0;
  const pH = vec(), hipQ = quat(), torsoQ = quat(), bQ = quat(), lt = vec(), rtg = vec(), pole = vec(), tow = vec(), gp = vec(), fallQ = quat(), handP = [vec(), vec()], inv = new THREE.Matrix4(), tmp = vec(), tmp2 = vec();
  const boardPoint = (out: V3, x: number, y: number, z: number) => out.set(x, y, z).applyQuaternion(boardG.quaternion).add(boardG.position).divideScalar(scale);
  const noise = (t: number, s: number) => Math.sin(t * 1.7 + s) * 0.5 + Math.sin(t * 3.1 + s * 2.3) * 0.3 + Math.sin(t * 5.3 + s * 4.1) * 0.2;

  let grabK = 0; const toGrab = (k: Ch, v: number) => { tgt[k] = mix(tgt[k], v, grabK); };
  const bend = (out: Q4, k: number, tw: number, sw: number, lean: number) => { out.setFromAxisAngle(Y, tw * sw); out.multiply(qa.setFromAxisAngle(X, cur.side * k * sw)); out.multiply(qa.setFromAxisAngle(Z, -(cur.pitch - 0.13) * k)); out.premultiply(qa.setFromAxisAngle(Z, lean * mix(0.9, 0.45, k))); };
  const solveTorso = () => {
    const R = rig; R.pos[HIPS].copy(pH); R.q[HIPS].copy(hipQ); R.carry(SPINE, HIPS); R.q[SPINE].copy(hipQ).slerp(torsoQ, 0.45); R.carry(CHEST, SPINE); R.q[CHEST].copy(torsoQ); R.carry(NECK, CHEST);
    for (let i = 0; i < 2; i++) { const c = CLAV + i * 4; R.carry(c, CHEST); R.q[c].copy(torsoQ); R.carry(c + 1, c, R.shoulder); } };
  const tipArm = (v: V3, s: number, c: number) => { const a = v.x, b = v.y; v.x = a * c - b * s * 0.8; v.y = a * s * 0.6 + b; };

  const update: Rider['update'] = (p, dt) => {
    dt = clamp(dt, 0.0001, 0.1); const T_ = tgt, time = p.time, sp = clamp(p.speed / 22), sw = p.switchStance ? -1 : 1, st = p.state, air = st === 'air', fall = st === 'fall'; airT = air ? airT + dt : 0;
    if (air && !wasAir) { vel.hy += 2.6; vel.ly += 1.6; vel.ry += 1.6; } wasAir = air;
    // ---- base ride stance. In switch the arms trade places: solve for travel to -z, mirror at the end.
    const cr = clamp(p.crouch), e = clamp(p.edge, -1, 1), im = clamp(p.impact), toe = Math.max(0, e), heel = Math.max(0, -e), chat = st === 'ride' ? sp * sp : 0; for (const k of CH) T_[k] = 0;
    T_.hy = 0.815 - 0.055 * sp - 0.285 * cr + Math.sin(time * 2.1) * 0.006; T_.hx = -0.105 - 0.075 * cr; T_.hz = -0.03; T_.pitch = 0.13 + 0.10 * sp + 0.62 * cr; T_.twist = 0.42; T_.htwist = 0.16; T_.headY = 1.30; T_.headP = -0.06 - 0.10 * cr; T_.knee = 0.34 + 0.1 * cr;
    T_.lx = 0.20; T_.ly = 1.00 - 0.30 * cr; T_.lz = -0.53; T_.rx = -0.10 - 0.16 * cr; T_.ry = 0.97 - 0.30 * cr; T_.rz = 0.50 + 0.05 * sp;
    // carving: toe side drives the knees in and drops the trailing hand to the snow, heel side sits back
    T_.lean += -0.30 * toe + 0.34 * heel; T_.hx += 0.13 * toe - 0.20 * heel; T_.hy -= 0.10 * toe + 0.17 * heel; T_.pitch += 0.10 * toe + 0.36 * heel; T_.twist += 0.16 * toe + 0.05 * heel; T_.side += 0.10 * toe;
    T_.lx += 0.16 * toe + 0.20 * heel; T_.ly += 0.06 * toe - 0.02 * heel; T_.rx += 0.46 * toe + 0.30 * heel; T_.ry -= 0.66 * toe + 0.08 * heel; T_.rz -= 0.02 * toe + 0.05 * heel; T_.knee -= 0.10 * toe;
    // brake: the caller swings the board across; sit away from the travel, eyes stay on it
    const br = clamp(p.brake); if (br > 0.001 && !air) { T_.lean += 0.30 * br; T_.hx -= 0.16 * br; T_.hy -= 0.15 * br; T_.pitch += 0.30 * br; T_.headY -= 1.22 * br; T_.twist -= 0.36 * br; T_.htwist -= 0.12 * br; T_.lx += 0.20 * br; T_.rx += 0.34 * br; T_.ly -= 0.10 * br; T_.ry -= 0.06 * br; T_.lz -= 0.02 * br; }
    if (im > 0.001) { T_.hy -= 0.24 * im; T_.hx -= 0.05 * im; T_.pitch += 0.40 * im; T_.ly -= 0.26 * im; T_.ry -= 0.24 * im; T_.lz -= 0.05 * im; T_.rz += 0.05 * im; T_.knee += 0.15 * im; }
    if (st === 'grind') { T_.hy = 0.735 - 0.2 * cr; T_.pitch = 0.20 + 0.3 * cr; T_.twist = 0.62; T_.lx = 0.10 + noise(time * 1.6, 1) * 0.05; T_.rx = -0.02 + noise(time * 1.6, 3) * 0.05; T_.ly = 1.13 + noise(time * 1.9, 5) * 0.08; T_.ry = 1.11 - noise(time * 1.9, 5) * 0.08; T_.lz = -0.64; T_.rz = 0.64; T_.lean = noise(time * 1.8, 2) * 0.05; T_.headP = -0.16; }
    if (air) {
      const ext = Math.exp(-airT / 0.16), k = 1 - ext; T_.hy = mix(0.95, 0.70, k); T_.hx = mix(-0.08, -0.12, k); T_.pitch = 0.16 + 0.24 * k; T_.lean = e * -0.08; T_.lx = 0.20; T_.ly = 1.10; T_.lz = -0.60; T_.rx = -0.12; T_.ry = 1.12; T_.rz = 0.58; T_.headP = -0.14; T_.by = 0.06 * k; T_.bPitch = 0.10 * k; T_.knee = 0.42;
      const s = clamp(p.spin / 7, -1, 1), f = clamp(Math.abs(p.flip) / 6);
      if (s) { const a = Math.abs(s); T_.twist += -s * 0.42; T_.headY += -s * 0.36; T_.side += s * 0.05; T_.lx += 0.10 * a - s * 0.08; T_.lz += 0.22 * a; T_.ly -= 0.22 * a; T_.rx += 0.20 * a + s * 0.10; T_.rz -= 0.20 * a; T_.ry -= 0.24 * a; T_.hy -= 0.05 * a; }
      if (f) { T_.hy -= 0.17 * f; T_.pitch += 0.42 * f; T_.lx += 0.12 * f; T_.rx += 0.20 * f; T_.ly -= 0.24 * f; T_.ry -= 0.24 * f; T_.lz += 0.18 * f; T_.rz -= 0.16 * f; T_.headP += p.flip > 0 ? 0.30 * f : -0.30 * f; T_.headY -= 0.3 * f; }
    }
    // grabs: the board tweaks, the torso folds, the hand is pinned to the edge further down
    let hand = -1; const g = p.grab, gt = air ? ss(0, 1, clamp(p.grabT)) : 0;
    if (g && gt > 0) {
      grabK = gt; const m = toGrab;
      if (g === 'indy') { hand = 1; boardPoint(gp, 0.137, 0.010, 0.05); m('hy', 0.56); m('hx', -0.16); m('hz', 0.0); m('pitch', 0.92); m('side', 0.10); m('twist', 0.10); m('bRoll', 0.20); m('by', 0.13); m('bPitch', 0.10); m('lx', 0.05); m('ly', 1.18); m('lz', -0.66); m('knee', 0.55); m('headY', 1.15); }
      else if (g === 'melon') { hand = 0; boardPoint(gp, -0.137, 0.010, -0.06); m('hy', 0.55); m('hx', -0.10); m('pitch', 0.62); m('side', -0.32); m('twist', 0.55); m('bRoll', -0.28); m('by', 0.14); m('bYaw', 0.30); m('rx', 0.10); m('ry', 1.22); m('rz', 0.62); m('knee', 0.35); }
      else if (g === 'method') { hand = 0; boardPoint(gp, -0.137, 0.012, -0.13); m('hy', 0.78); m('hx', 0.10); m('hz', 0.02); m('pitch', -0.24); m('side', -0.34); m('twist', 0.62); m('htwist', 0.25); m('bRoll', -1.12); m('bx', -0.36); m('by', 0.42); m('bYaw', 0.42); m('rx', 0.20); m('ry', 1.52); m('rz', 0.50); m('knee', 0.10); m('headP', -0.25); m('headY', 1.05); }
      else if (g === 'stalefish') { hand = 1; boardPoint(gp, -0.137, 0.010, 0.11); m('hy', 0.55); m('hx', -0.02); m('pitch', 0.42); m('side', 0.42); m('twist', -0.42); m('bRoll', -0.34); m('by', 0.15); m('bYaw', -0.26); m('lx', 0.22); m('ly', 1.24); m('lz', -0.60); m('knee', 0.48); }
      else if (g === 'nose') { hand = 0; boardPoint(gp, 0.05, 0.03, -0.735); m('hy', 0.60); m('hz', -0.10); m('hx', -0.10); m('pitch', 0.60); m('side', -0.62); m('twist', 0.30); m('bPitch', 0.62); m('by', 0.16); m('bz', 0.06); m('rx', -0.02); m('ry', 1.28); m('rz', 0.62); m('headP', 0.12); }
      else { hand = 1; boardPoint(gp, 0.05, 0.03, 0.735); m('hy', 0.60); m('hz', 0.08); m('hx', -0.10); m('pitch', 0.56); m('side', 0.62); m('twist', -0.10); m('bPitch', -0.60); m('by', 0.16); m('bz', -0.06); m('lx', 0.12); m('ly', 1.26); m('lz', -0.62); }
    }
    if (st === 'idle') {
      const w = Math.sin(time * 0.42), br2 = Math.sin(time * 1.35); T_.hy = 0.955 + br2 * 0.003; T_.hx = -0.075; T_.hz = 0.048 * w; T_.pitch = 0.02 + br2 * 0.012; T_.twist = 0.10 + 0.05 * w; T_.htwist = 0.05; T_.side = -0.035 * w; T_.headY = 0.10 + p.look * 0.85 + 0.10 * noise(time * 0.35, 2); T_.headP = 0.03 + 0.05 * noise(time * 0.3, 7); T_.headR = 0.05 * w; T_.knee = 0.20;
      T_.lx = 0.10 + 0.02 * br2; T_.ly = 0.80; T_.lz = -0.40; T_.rx = 0.08 - 0.02 * br2; T_.ry = 0.80; T_.rz = 0.40;
      const cy = time % 11, adj = ss(4.2, 4.9, cy) * ss(7.0, 6.2, cy); if (adj > 0) { T_.rx = mix(T_.rx, 0.235 + 0.01 * Math.sin(time * 9), adj); T_.ry = mix(T_.ry, 1.50, adj); T_.rz = mix(T_.rz, 0.115, adj); T_.headP += 0.10 * adj; }          // settles the goggles now and then
    } else if (st === 'cheer') { const b = Math.abs(Math.sin(time * 7.2)); T_.hy = 0.90 + 0.045 * b; T_.hx = -0.08; T_.pitch = -0.02; T_.twist = 0.30; T_.headY = 0.55 + p.look * 0.4; T_.headP = -0.22; T_.rx = 0.12; T_.ry = 1.62 + 0.20 * b; T_.rz = 0.30; T_.lx = 0.26; T_.ly = 1.02 + 0.08 * b; T_.lz = -0.44; T_.gr = 1; }
    else T_.headY += -p.look * 0.35;
    if (chat && !fall) { const n = Math.sin(time * 41) * Math.sin(time * 17.3 + 1); T_.hy += n * 0.010 * chat; T_.ly += Math.sin(time * 23 + 1) * 0.012 * chat; T_.ry += Math.sin(time * 26) * 0.014 * chat; }
    // towing: both hands on the handle, weight thrown back against the rope
    let towK = 0; if (p.tow && !fall) {
      object.updateWorldMatrix(true, false); inv.copy(object.matrixWorld).invert(); tow.copy(p.tow).applyMatrix4(inv).divideScalar(scale); towK = 1; const a = Math.atan2(-tow.z * sw, tow.x + 0.05); T_.hy = 0.70 - 0.14 * cr; T_.hz = 0.21; T_.hx = -0.13 + (toe - heel) * 0.1; T_.side = 0.46; T_.bPitch = 0.05; T_.by = 0.038; T_.pitch = 0.12 + 0.3 * cr; T_.twist = clamp(a * 0.62, -0.6, 1.0); T_.htwist = 0.3; T_.headP = -0.05; T_.knee = 0.3; T_.lean *= 0.6;
    }
    // ---- fall
    let tum = 0, lie = 0, sit = 0; if (fall) {
      const t = p.fallT; if (t < lastFall) first = true; tum = 1 - ss(1.0, 1.35, t); lie = ss(0.62, 1.12, t); sit = ss(1.6, 2.15, t); const fl = tum * ss(0.02, 0.2, t), w = time * 9.5;
      T_.hy = mix(mix(0.80, 0.62, ss(0, 0.3, t)) + 0.10 * Math.sin(w * 0.8), 0.52, lie); T_.hx = mix(-0.10, -0.40, lie); T_.pitch = 0.35 + fl * 0.55 * Math.sin(w * 0.7 + 1); T_.side = fl * 0.4 * Math.sin(w * 0.9); T_.twist = fl * 0.6 * Math.sin(w * 0.6 + 2); T_.headY = 0.3 + fl * 0.4 * Math.sin(w * 0.5); T_.headP = fl * 0.35 * Math.sin(w * 0.8 + 1); T_.knee = 0.4;
      T_.lx = 0.20 + 0.35 * Math.sin(w); T_.ly = 1.15 + 0.38 * Math.cos(w * 1.1); T_.lz = -0.50 + 0.15 * Math.sin(w * 1.3); T_.rx = 0.10 + 0.35 * Math.sin(w + 2.2); T_.ry = 1.10 + 0.40 * Math.cos(w * 0.95 + 1); T_.rz = 0.50 + 0.15 * Math.cos(w * 1.2);
      // lying on the back uphill of the board, then sitting up with the hands behind
      const L = lie; T_.bRoll = mix(0, mix(0.10, 0.62, sit), L); T_.by = 0; T_.pitch = mix(T_.pitch, mix(-1.18, 0.36, sit), L); T_.hy = mix(T_.hy, mix(0.115, 0.135, sit), L); T_.hx = mix(T_.hx, mix(-0.72, -0.60, sit), L); T_.side *= 1 - L; T_.twist *= 1 - L; T_.headY = mix(T_.headY, 0.15 + Math.sin(time * 1.5) * 0.4 * sit, L); T_.headP = mix(T_.headP, mix(0.25, 0.05, sit), L);
      T_.lx = mix(T_.lx, mix(-1.02, -0.62, sit), L); T_.ly = mix(T_.ly, mix(0.10, 0.09, sit), L); T_.lz = mix(T_.lz, mix(-0.60, -0.42, sit), L); T_.rx = mix(T_.rx, mix(-1.10, -0.34, sit), L); T_.ry = mix(T_.ry, mix(0.12, 0.50, sit), L); T_.rz = mix(T_.rz, mix(0.58, 0.24, sit), L);
      lastFall = t;
    } else lastFall = -1;
    // ---- springs
    if (first) { for (const k of CH) { cur[k] = T_[k]; vel[k] = 0; } first = false; }
    else for (const k of CH) { const w = (SPEED[k] ?? 10) * (gt > 0 && (k === 'hy' || k === 'pitch' || k === 'side') ? 1.25 : 1), d = cur[k] - T_[k], q = (vel[k] + w * d) * dt, x = Math.exp(-w * dt); vel[k] = (vel[k] - w * q) * x; cur[k] = T_[k] + (d + q) * x; }
    const C_ = cur, R = rig;
    // ---- board: pivots about its own centre, or about the heel edge when the rider sits in the snow
    boardG.position.set(C_.bx, C_.by, C_.bz * sw); boardG.quaternion.setFromEuler(eul.set(C_.bPitch * sw, C_.bYaw * sw, C_.bRoll, 'YXZ')); if (lie > 0) { tmp.set(-0.125, 0, 0).applyQuaternion(boardG.quaternion); boardG.position.x += (-0.125 - tmp.x) * lie; boardG.position.y += (0.02 - tmp.y) * lie; }
    // ---- feet are bolted to it
    for (let i = 0; i < 2; i++) { const f = FOOT + i * 3, s = i ? 1 : -1; R.pos[f].set(ANKLE.x * scale, EDGE_R + (ANKLE.y - EDGE_R) * scale, ANKLE.z * s).applyQuaternion(boardG.quaternion).add(boardG.position).divideScalar(scale); R.q[f].copy(boardG.quaternion); }
    // ---- hips and spine. lean tips the whole body about the board's long axis.
    const lean = C_.lean, sl = Math.sin(lean), cl = Math.cos(lean); pH.set(C_.hx, C_.hy, C_.hz * sw); { const x = pH.x, y = pH.y; pH.x = x * cl - y * sl; pH.y = x * sl + y * cl; }
    const twist = C_.twist, hipT = C_.htwist;
    const legRoom = 1 - clamp((0.75 - pH.y) / 0.5) * 0.25; bend(hipQ, 0.42 * legRoom, hipT, sw, lean); bend(torsoQ, 1, twist, sw, lean);
    // a grab pulls the whole upper body until the glove really reaches the edge
    solveTorso();
    if (hand >= 0 && gt > 0) {
      const a = UARM + hand * 4; for (let it = 0; it < 4; it++) { tmp.copy(gp).sub(R.pos[a]); const d = tmp.length(), need = d - (R.max(a) * 0.985 + 0.080); if (need <= 0) break; pH.addScaledVector(tmp, need / d * gt * 1.02); solveTorso(); }
    }
    // hips never sit through the boots
    for (let i = 0; i < 2; i++) { const f = FOOT + i * 3; tmp.copy(R.rest[ULEG + i * 3]).sub(R.rest[HIPS]).applyQuaternion(hipQ).add(pH).sub(R.pos[f]); const d = tmp.length(), max = R.max(ULEG + i * 3) * 0.996, min = 0.30; if (d > max) pH.addScaledVector(tmp, (max - d) / d); else if (d < min && !fall) pH.addScaledVector(tmp, (min - d) / d * 0.5); } solveTorso();
    // ---- legs
    for (let i = 0; i < 2; i++) { const h = ULEG + i * 3, s = i ? 1 : -1; R.carry(h, HIPS); R.q[h].copy(hipQ); pole.set(1, 0.12, s * C_.knee).applyQuaternion(boardG.quaternion); if (lie > 0) pole.lerp(tmp.set(0.35, 1, s * 0.35), lie * 0.8); tmp2.copy(R.pos[FOOT + i * 3]); R.reach(h, tmp2, pole); R.pos[FOOT + i * 3].copy(tmp2); }
    // ---- arms: targets are in rig space; in switch the leading hand is the right one
    if (sw > 0) { lt.set(C_.lx, C_.ly, C_.lz); rtg.set(C_.rx, C_.ry, C_.rz); } else { rtg.set(C_.lx, C_.ly, -C_.lz); lt.set(C_.rx, C_.ry, -C_.rz); }
    if (!fall && st !== 'idle') { const x = lean * 0.75, s = Math.sin(x), c = Math.cos(x); tipArm(lt, s, c); tipArm(rtg, s, c); }
    if (hand >= 0 && gt > 0) { const v = hand ? rtg : lt, a = R.pos[UARM + hand * 4]; tmp.copy(gp).sub(a); const d = tmp.length(); tmp.multiplyScalar((d - 0.080) / d).add(a); v.lerp(tmp, ss(0.05, 0.8, gt)); }
    if (towK) { for (let i = 0; i < 2; i++) { const v = i ? rtg : lt, s = i ? 1 : -1, a = R.pos[UARM + i * 4]; tmp2.copy(tow); tmp2.x += 0.02; tmp2.addScaledVector(tmp.set(0, 0, 1).applyQuaternion(torsoQ), s * 0.075); tmp.copy(tmp2).sub(a); const d = tmp.length(); v.copy(a).addScaledVector(tmp, (d - 0.085) / d); } }
    for (let i = 0; i < 2; i++) {
      const c = CLAV + i * 4, a = c + 1, s = i ? 1 : -1, v = i ? rtg : lt; tmp.copy(v).sub(R.pos[a]); const lift = clamp(tmp.y / 0.5, -0.4, 1); R.q[c].copy(torsoQ).multiply(qa.setFromAxisAngle(X, -s * lift * 0.34)); R.carry(a, c, R.shoulder);
      pole.set(-0.62 - Math.max(0, lift) * 0.2, -0.62 + Math.max(0, lift) * 0.5, s * 0.55).applyQuaternion(torsoQ); if (hand === i) pole.set(-0.3, 0.25, s * 0.9).applyQuaternion(torsoQ); R.reach(a, v, pole); const h = a + 2; R.q[h].copy(R.q[a + 1]); if (i && C_.gr > 0.01) R.q[h].premultiply(qa.setFromAxisAngle(tmp.copy(R.pos[h]).sub(R.pos[a + 1]).normalize(), C_.gr * 2.7)); if (st === 'idle') R.q[h].multiply(qa.setFromAxisAngle(X, s * 0.10));
    }
    // ---- head: level with the horizon, down the line, never past what a neck allows
    const chestYaw = twist, want = clamp(C_.headY, chestYaw - 1.25, chestYaw + 1.12) * sw; qb.setFromAxisAngle(Y, want).multiply(qa.setFromAxisAngle(Z, C_.headP)).multiply(qa.setFromAxisAngle(X, C_.headR)); if (lie > 0) qb.slerp(qc.copy(torsoQ), lie * (1 - sit) * 0.85); else { qb.premultiply(qa.setFromAxisAngle(Z, lean * 0.25)); if (st === 'air' && gt > 0) qb.slerp(torsoQ, 0.12); } R.q[HEAD].copy(qb); R.q[NECK].copy(torsoQ).slerp(qb, 0.45); R.carry(HEAD, NECK);
    // ---- loose cloth: hood and back hem lag behind the chest
    flutter += dt * (6 + sp * 26); const vy = (R.pos[CHEST].y + C_.by - prevY) / dt; prevY = R.pos[CHEST].y + C_.by; hoodV += (-hoodA * 160 - hoodV * 11 - clamp(vy, -3, 3) * 26) * dt; hoodA = clamp(hoodA + hoodV * dt, -0.7, 0.7); const flap = (Math.sin(flutter) * 0.5 + Math.sin(flutter * 1.7 + 1) * 0.5) * (st === 'idle' ? 0.004 : 0.02 + 0.05 * sp);
    R.carry(HOOD, CHEST); R.q[HOOD].copy(torsoQ).multiply(qa.setFromAxisAngle(Z, clamp(-hoodA * 0.5, -0.30, 0.16) - (air ? 0.12 : 0) + flap)); R.carry(TAIL, HIPS); R.q[TAIL].copy(hipQ).slerp(torsoQ, 0.3).multiply(qa.setFromAxisAngle(Z, clamp(-hoodA * 0.45, -0.35, 0.10) - 0.10 * sp - flap * 1.4)).multiply(qa.setFromAxisAngle(X, flap));
    // hair ends hang down whatever the head does, with a little swing
    tmp.set(0, -1, 0).applyQuaternion(qc.copy(inner.quaternion).multiply(R.q[HEAD]).invert()); const hx_ = clamp(Math.atan2(tmp.x, Math.max(0.2, -tmp.y)), -0.75, 0.55), hz_ = clamp(Math.atan2(-tmp.z, Math.max(0.2, -tmp.y)), -0.6, 0.6); hangV.x += ((hx_ - hang.value.x - clamp(vy, -3, 3) * 0.05 - sp * 0.12) * 90 - hangV.x * 10) * dt; hangV.y += ((hz_ - hang.value.y + flap) * 90 - hangV.y * 10) * dt; hang.value.addScaledVector(hangV, dt); hang.value.clampScalar(-0.9, 0.9);
    R.write();
    // ---- tumbling: roll the whole figure over the nose, keep the lowest point on the snow
    if (fall && tum > 0.001) {
      const t = p.fallT, turn = ss(0.05, 1.15, t); fallQ.setFromAxisAngle(tmp.set(0.94, 0.12, 0.32 * sw).normalize(), -turn * Math.PI * 2 * sw); inner.quaternion.copy(fallQ); const pv = tmp2.set(-0.05, 0.50, 0); let low = 0; for (let k = 0; k < LOWS.length; k++) { const i = LOWS[k][0], r = LOWS[k][1]; tmp.copy(R.pos[i]).multiplyScalar(scale).sub(pv).applyQuaternion(fallQ); low = Math.min(low, tmp.y - r); }
      for (let i = -1; i < 2; i += 2) { tmp.set(0, 0.03, 0.74 * i).applyQuaternion(boardG.quaternion).add(boardG.position).sub(pv).applyQuaternion(fallQ); low = Math.min(low, tmp.y); } inner.position.set(0, -low, 0).sub(tmp.copy(pv).applyQuaternion(fallQ)); inner.position.y += Math.sin(Math.PI * clamp(t / 0.55)) * 0.16; const k = 1 - tum; inner.position.multiplyScalar(1 - k);
      if (tum < 1) inner.quaternion.slerp(qa.identity(), k * (turn >= 0.999 ? 1 : k));
    } else { inner.position.set(0, 0, 0); inner.quaternion.identity(); }
    for (let i = 0; i < 2; i++) handP[i].copy(tmp.copy(R.pos[HAND + i * 4]).sub(R.pos[LARM + i * 4]).normalize().multiplyScalar(0.080)).add(R.pos[HAND + i * 4]).multiplyScalar(scale);
  };
  const hangV = new THREE.Vector2(), eul = new THREE.Euler(), LOWS: [number, number][] = [[HEAD, 0.24], [CHEST, 0.18], [HIPS, 0.17], [HAND, 0.09], [HAND + 4, 0.09], [UARM, 0.12], [UARM + 4, 0.12], [LLEG, 0.10], [LLEG + 3, 0.10]];
  const hands: Rider['hands'] = out => { inner.updateWorldMatrix(true, false); out[0].copy(handP[0]).applyMatrix4(inner.matrixWorld); out[1].copy(handP[1]).applyMatrix4(inner.matrixWorld); };
  return { object, setLook, update, hands };
}
// ---------------------------------------------------------------- yeti fur: locks planted on the undercoat, skinned with it
function furLocks(src: THREE.BufferGeometry, count: number): THREE.BufferGeometry {
  const p = src.getAttribute('position'), n = src.getAttribute('normal'), si = src.getAttribute('skinIndex'), sw = src.getAttribute('skinWeight'), ix = src.index!, tri = ix.count / 3, cum = new Float32Array(tri); let sum = 0, seed = 11; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const a = vec(), b = vec(), c = vec(), m = vec(), nn = vec(), d = vec(), s = vec();
  for (let i = 0; i < tri; i++) { a.fromBufferAttribute(p, ix.getX(i * 3)); b.fromBufferAttribute(p, ix.getX(i * 3 + 1)); c.fromBufferAttribute(p, ix.getX(i * 3 + 2)); m.copy(a).add(b).add(c).divideScalar(3); const hidden = m.y > 1.61 || (Math.abs(m.z) < 0.155 && m.y > 0.86 && m.y < 1.30) || (m.y > 0.56 && m.y <= 0.86), face = m.x > 0.15 && m.y > 1.42 && Math.abs(m.z) < 0.05; b.sub(a); c.sub(a); sum += hidden || face ? 0 : b.cross(c).length() * (m.y > 1.38 ? 1.7 : 1); cum[i] = sum; }
  const P_ = new Float32Array(count * 12), N_ = new Float32Array(count * 12), C_ = new Uint8Array(count * 16), J_ = new Uint8Array(count * 16), W_ = new Uint8Array(count * 16), I_ = new Uint16Array(count * 6);
  for (let k = 0; k < count; k++) {
    const r = rnd() * sum; let lo = 0, hi = tri - 1; while (lo < hi) { const q = (lo + hi) >> 1; if (cum[q] < r) lo = q + 1; else hi = q; } const i0 = ix.getX(lo * 3), i1 = ix.getX(lo * 3 + 1), i2 = ix.getX(lo * 3 + 2); let u = rnd(), v = rnd(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
    a.fromBufferAttribute(p, i0); b.fromBufferAttribute(p, i1); c.fromBufferAttribute(p, i2); m.copy(a).multiplyScalar(1 - u - v).addScaledVector(b, u).addScaledVector(c, v); nn.fromBufferAttribute(n, i0).addScaledVector(b.fromBufferAttribute(n, i1), 0.7).normalize(); const head = m.y > 1.45 && Math.abs(m.z) < 0.16;
    d.set((rnd() - 0.5) * 0.5 - (head ? 0.25 : 0), -1, (rnd() - 0.5) * 0.4).addScaledVector(nn, 0.34 + rnd() * 0.30); if (d.dot(nn) < 0.12) d.addScaledVector(nn, 0.3); d.normalize(); s.crossVectors(nn, d).normalize(); const L = (head ? 0.045 : 0.062) + rnd() * 0.045, w = 0.013 + rnd() * 0.009;
    const pts = [t1.copy(m).addScaledVector(s, -w).addScaledVector(nn, -0.004), t2.copy(m).addScaledVector(nn, 0.010).addScaledVector(d, L * 0.25), t3.copy(m).addScaledVector(s, w).addScaledVector(nn, -0.004), t4.copy(m).addScaledVector(d, L)], sh = 0.86 + rnd() * 0.14;
    pts.forEach((q, e) => { const o = k * 4 + e; q.toArray(P_, o * 3); a.copy(nn).multiplyScalar(0.8).addScaledVector(s, e === 0 ? -0.5 : e === 2 ? 0.5 : 0).normalize().toArray(N_, o * 3); const l = (e === 3 ? 1 : e === 1 ? 0.84 : 0.60) * sh; C_[o * 4] = 246 * l; C_[o * 4 + 1] = 250 * l; C_[o * 4 + 2] = 255 * Math.min(1, l * 1.05); C_[o * 4 + 3] = 255; for (let z = 0; z < 4; z++) { J_[o * 4 + z] = si.getComponent(i0, z); W_[o * 4 + z] = Math.round(sw.getComponent(i0, z) * 255); } }); I_.set([k * 4, k * 4 + 1, k * 4 + 3, k * 4 + 1, k * 4 + 2, k * 4 + 3], k * 6);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P_, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N_, 3)); g.setAttribute('color', new THREE.BufferAttribute(C_, 4, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(J_, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W_, 4, true)); g.setIndex(new THREE.BufferAttribute(I_, 1)); return g;
}

// ---------------------------------------------------------------- pedestrians
const SKINS = ['#f1cbb0', '#e3b08c', '#c98f66', '#a56b45', '#7d4d30', '#5a3521', '#f4d6c2', '#8f5b3b'], HAIRS = ['#1b1512', '#2c1c14', '#4a2f1e', '#7a5230', '#a8763e', '#b9b4ac', '#5c2a18', '#0f0e10'];
const COATS = ['#b3261f', '#1f3b57', '#20242b', '#c98a2b', '#4b6a4a', '#7d3550', '#d9d3c7', '#2f6f78', '#5a4636', '#3a3f6b', '#e07a3a', '#8a9098'], KNITS = ['#d8452f', '#f0e6d2', '#2f7f86', '#e0a63a', '#6b3f78', '#2b4a7a', '#93a56b', '#d98fa4'], TROUSERS = ['#23314a', '#1d1f24', '#4a4038', '#5b6470', '#2f3a34'], BAGS = ['#f2efe8', '#c23a35', '#1c2b45', '#caa24e', '#2f6b52', '#e9b7c2'];
let pedMat: THREE.MeshStandardMaterial | null = null; const pedIndex = new Map<string, THREE.BufferAttribute>();
const ease = (v: number, t: number, w: number, dt: number) => v + (t - v) * (1 - Math.exp(-w * dt));
export function createPed(seed: number): Ped {
  const pk = PP(); let s = (Math.imul(seed + 1, 2654435761) >>> 0) % 2147483646 + 1; const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647; for (let i = 0; i < 4; i++) rnd(); const pick = <T_,>(a: T_[]) => a[Math.floor(rnd() * a.length)];
  const kind = (['puffer', 'parka', 'peacoat'] as const)[Math.floor(rnd() * 3)], m = pk.models.get(kind)!, long = rnd() < 0.5, hatR = rnd(), hat = hatR < 0.62, pom = hat && rnd() < 0.5, scarf = kind !== 'peacoat' && rnd() < 0.55 && !(kind === 'parka' && long), item = pick(['bags', 'cup', 'phone', 'none', 'bags', 'none'] as const);
  // ---- one compact index per outfit, shared between pedestrians
  const keys = ['core', ...(hat ? ['beanie'] : []), ...(pom ? ['pom'] : []), ...(long ? ['long'] : hat ? [] : ['short']), ...(scarf ? ['scarf'] : []), ...(item === 'none' ? [] : [item])], key = kind + keys.join(); let ix = pedIndex.get(key); if (!ix) { const src = m.geo.index!.array as Uint16Array, parts = keys.map(k => m.ranges![k]), out = new Uint16Array(parts.reduce((a, r) => a + r[1], 0)); let n = 0; for (const [o, c] of parts) { out.set(src.subarray(o, o + c), n); n += c; } ix = new THREE.BufferAttribute(out, 1); pedIndex.set(key, ix); }
  const geo = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'skinIndex', 'skinWeight']) geo.setAttribute(k, m.geo.getAttribute(k)); geo.setIndex(ix);
  // ---- palette, written into this pedestrian's own colours
  const col = (h: string) => new THREE.Color(h), coat = pick(COATS), skin = pick(SKINS), knit = pick(KNITS), pal: THREE.Color[] = [col(skin), col(skin).lerp(col('#a03a3a'), 0.35).multiplyScalar(0.8), col('#0d0c0e'), col(coat), kind === 'parka' ? col(pick(['#cdb99a', '#e6e0d6', '#5a4a3c'])) : col('#ece6da'), col(pick(TROUSERS)), col(pick(['#2a211b', '#17181b', '#5c4632', '#8a6a48'])), col(pick(['#17181b', '#3a2a20', knit])), col(knit), col(pick(HAIRS)), col(rnd() < 0.4 ? knit : pick(KNITS)), col(pick(BAGS)), col(pick(BAGS)), col('#f3f0ea'), col(rnd() < 0.5 ? '#1b1a19' : '#c79a4a')];
  const zc = m.geo.getAttribute('color'), out = new Uint8Array(zc.count * 4); for (let i = 0; i < zc.count; i++) { const z = Math.round(zc.getY(i) * 16), sh = zc.getX(i), c = pal[z] ?? pal[0]; out[i * 4] = Math.min(255, c.r * sh * 255); out[i * 4 + 1] = Math.min(255, c.g * sh * 255); out[i * 4 + 2] = Math.min(255, c.b * sh * 255); out[i * 4 + 3] = 255; } geo.setAttribute('color', new THREE.BufferAttribute(out, 4, true));
  pedMat ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 }); const rig = new Rig(pk.joints), object = new THREE.Group(), body = rig.root; object.name = 'ped'; body.rotation.y = Math.PI / 2; object.add(body); const mesh = rig.mesh(geo, pedMat); mesh.name = 'ped-' + kind; mesh.receiveShadow = false;
  const tall = 0.92 + rnd() * 0.16, wide = 0.94 + rnd() * 0.16; body.scale.set(tall * wide, tall, tall * wide);
  let phase = rnd() * 6, kw = 0, kS = 0, kC = 0, since = 9, was = '', off = rnd() * 20, yaw = 0; const R = rig, hipQ = quat(), chQ = quat(), pole = vec(), tg = vec(), rs = rig.rest;
  const update: Ped['update'] = (state, speed, time, dt) => {
    dt = clamp(dt, 0.0001, 0.1); const T_ = time + off; if (state !== was) { was = state; since = 0; } since += dt; kw = ease(kw, state === 'walk' ? clamp(speed / 1.3, 0.25, 1.35) : 0, 6, dt); kS = ease(kS, state === 'startled' ? 1 : 0, state === 'startled' ? 16 : 5, dt); kC = ease(kC, state === 'cheer' ? 1 : 0, 7, dt); phase += dt * Math.PI * 2 * speed / (1.38 * tall) * (state === 'walk' ? 1 : 0);
    const st = 1 - clamp(kw + kS + kC), sway = Math.sin(T_ * 0.6), hop = kS * Math.max(0, Math.sin(clamp(since / 0.34) * Math.PI)) * 0.15 + kC * Math.abs(Math.sin(T_ * 6.5)) * 0.05, breathe = Math.sin(T_ * 1.6) * 0.004, w = Math.min(1, kw);
    // hips and chest
    R.pos[HIPS].copy(rs[HIPS]); R.pos[HIPS].y += -0.018 - 0.022 * kw * Math.cos(phase * 2) - 0.10 * kS + hop - 0.02 * kC; R.pos[HIPS].z += 0.022 * w * Math.sin(phase) + 0.028 * st * sway; R.pos[HIPS].x += -0.16 * kS - 0.01 * kw;
    hipQ.setFromAxisAngle(Y, 0.12 * w * Math.sin(phase + 1.57)).multiply(qa.setFromAxisAngle(X, 0.03 * w * Math.sin(phase) - 0.03 * st * sway)); chQ.setFromAxisAngle(Y, -0.15 * w * Math.sin(phase + 1.57)).multiply(qa.setFromAxisAngle(Z, -0.06 * kw + 0.30 * kS + 0.05 * kC + breathe)); R.q[HIPS].copy(hipQ); R.carry(SPINE, HIPS); R.q[SPINE].copy(hipQ).slerp(chQ, 0.5); R.carry(CHEST, SPINE); R.q[CHEST].copy(chQ); R.carry(NECK, CHEST); R.carry(HOOD, CHEST); R.q[HOOD].copy(chQ); R.carry(TAIL, HIPS); R.q[TAIL].copy(hipQ);
    for (let i = 0; i < 2; i++) {
      const sg = i ? 1 : -1, h = ULEG + i * 3, f = h + 2, ph = ((phase + (i ? Math.PI : 0)) / (Math.PI * 2) % 1 + 1) % 1, str = 0.36 * Math.min(1.25, kw), swing = ph > 0.58, u = swing ? (ph - 0.58) / 0.42 : ph / 0.58, x = swing ? -str + 2 * str * (u * u * (3 - 2 * u)) : str - 2 * str * u, up = swing ? Math.sin(u * Math.PI) * 0.095 * w : 0, roll = swing ? mix(-0.55, 0.22, u) * w : u > 0.72 ? -0.55 * w * (u - 0.72) / 0.28 : 0.22 * w * Math.max(0, 1 - u * 6);
      R.carry(h, HIPS); R.q[h].copy(hipQ); tg.copy(rs[f]); tg.x += x + kS * (i ? -0.40 : 0.08); tg.y += up + Math.max(0, -roll) * 0.085 + hop + kS * (i ? 0.02 : 0); tg.z += sg * 0.04 * (kS + kC); pole.set(1, 0, sg * 0.12); R.reach(h, tg, pole, 0.9995); R.q[f].setFromAxisAngle(Z, roll - (i ? 0.3 * kS : 0));
      // arms
      const c = CLAV + i * 4, a = c + 1, sw = Math.sin(phase + (i ? 0 : Math.PI) + 1.57) * -1, carry = item === 'bags' ? 0.35 : 1, hold = (item === 'cup' && i === 1) || (item === 'phone' && i === 0) ? 1 - Math.max(kS * 0.9, kC * (item === 'phone' ? 1 : 0.2)) : 0; R.carry(c, CHEST); R.q[c].copy(chQ).multiply(qa.setFromAxisAngle(X, -sg * (0.42 * kC + 0.25 * kS))); R.carry(a, c); tg.copy(rs[a + 2]).sub(rs[a]).applyQuaternion(chQ); tg.z *= item === 'bags' ? 0.80 : 0.52; tg.y -= item === 'bags' ? 0.01 : 0.035; tg.x += sw * 0.21 * kw * carry + 0.02; tg.y += Math.abs(sw) * 0.03 * kw + 0.012; 
      const arms = clamp(kS + kC); if (arms > 0.001) { t4.set(0.36, (item === 'bags' ? -0.06 : 0.10) + 0.04 * Math.sin(T_ * 13 + i), sg * (item === 'bags' ? 0.22 : 0.12)).multiplyScalar(kS / arms); t4.x += kC / arms * 0.06; t4.y += kC / arms * (0.44 + 0.05 * Math.sin(T_ * 9 + i * 2)); t4.z += kC / arms * sg * (0.16 + 0.08 * Math.sin(T_ * 7 + i * 3)); tg.lerp(t4, arms); }
      if (hold > 0) { const sip = item === 'cup' ? ss(0.75, 0.95, Math.sin(T_ * 0.5)) : 0; tg.lerp(t4.set(0.27 - 0.03 * sip, mix(-0.19, 0.12, sip) + (item === 'phone' ? 0.05 : 0), -sg * (item === 'phone' ? 0.10 : 0.05 + 0.08 * sip)).applyQuaternion(chQ), hold); }
      tg.add(R.pos[a]); pole.set(-0.8, -0.35, sg * 0.5).applyQuaternion(chQ); R.reach(a, tg, pole); R.q[a + 2].copy(R.q[a + 1]); if (item === 'bags') R.q[a + 2].slerp(qa.setFromAxisAngle(X, sg * -0.42), 0.92);
    }
    const phone = item === 'phone' ? st + 0.6 * w * (1 - clamp(kS + kC)) : 0; yaw = ease(yaw, (state === 'stand' ? 0.55 * Math.sin(T_ * 0.31) * Math.sin(T_ * 0.17 + 1) : 0) * (1 - phone), 3, dt); qb.setFromAxisAngle(Y, yaw).multiply(qa.setFromAxisAngle(Z, -0.42 * phone + 0.06 * kS + 0.12 * kC)); R.q[HEAD].copy(qb); R.q[NECK].copy(chQ).slerp(qb, 0.5); R.carry(HEAD, NECK); R.write();
  };
  update('stand', 0, 0, 0.016); return { object, update };
}
