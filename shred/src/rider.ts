// The player: meshes, clothes and materials. Joints come from rider-rig.ts, movement from rider-pose.ts; crews, other riders and the sled are
// in rider-crew.ts, pedestrians in rider-ped.ts. Models: blender/rider*.py.
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { BoardVisual, CharacterVisual, FabricVisual, GoggleVisual, HeadVisual, Item, Look, RiderPose, StickerVisual } from './types';
import { paintBoard, paintBoardBase, paintFabric, paintSticker } from './art';
import { AO, GP, HEAD, NM, P, Rig, clamp, mix, ss, t1, t2, t3, t4, vec } from './rider-rig';
import { Body, flexBoard } from './rider-pose';
export { riderReady } from './rider-rig';
export { createPed, type Ped } from './rider-ped';
export { createBoarder, createCrew, createToboggan, HITCH, type Crew, type CrewKind, type Gesture, type Toboggan } from './rider-crew';

export interface Rider {
  object: THREE.Group; setLook(look: Look, get: (id: string) => Item | undefined): void; update(p: RiderPose, dt: number): void; hands(out: [THREE.Vector3, THREE.Vector3]): void;
  /** Riding pack on human bodies: true always (the mountains), false never, 'auto' (default) lets the jacket decide. */
  setPack(on: boolean | 'auto'): void;
  /** Forces how falls look: 0 tumble, 1 belly slide, 2 seat slide; undefined picks one to suit the speed. */
  fallStyle(k?: 0 | 1 | 2): void;
}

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

/** Boots, gloves and riding pack joined into one skinned mesh. */
function gearGeometry() {
  const parts = [P().models.get('boots')!, P().models.get('gloves')!, GP().models.get('pack')!], cnt = parts.map(p => p.geo.getAttribute('position').count), n = cnt[0] + cnt[1] + cnt[2], geo = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), nrm = new Float32Array(n * 3), uv = new Float32Array(n * 2), si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4), sway = new Float32Array(n), shade = new Float32Array(n * 3), zone = new Uint8Array(n); let v = 0; const ix: number[][] = [];
  parts.forEach((p, k) => { const g = p.geo, c = g.getAttribute('color'); pos.set(g.getAttribute('position').array, v * 3); nrm.set(g.getAttribute('normal').array, v * 3); uv.set(g.getAttribute('uv1').array, v * 2); si.set(g.getAttribute('skinIndex').array, v * 4); sw.set(g.getAttribute('skinWeight').array, v * 4); for (let i = 0; i < cnt[k]; i++) { const o = v + i; shade[o * 3] = c.getX(i); shade[o * 3 + 1] = k < 2 ? c.getY(i) : c.getX(i); shade[o * 3 + 2] = k < 2 ? c.getZ(i) : c.getX(i); if (k === 2) { zone[o] = Math.round(c.getY(i) * 16); sway[o] = c.getZ(i) * 0.16; } } ix.push(Array.from(g.index!.array, i => i + v)); v += cnt[k]; });
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3)); geo.setAttribute('uv1', new THREE.BufferAttribute(uv, 2)); geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true)); geo.setAttribute('sway', new THREE.BufferAttribute(sway, 1)); geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); geo.setIndex(new THREE.BufferAttribute(new Uint16Array(ix[0].length + ix[1].length + ix[2].length), 1));
  const show = (...on: boolean[]) => { const a = geo.index!; let c = 0; ix.forEach((l, i) => { if (on[i]) { (a.array as Uint16Array).set(l, c); c += l.length; } }); geo.setDrawRange(0, c); a.needsUpdate = true; }; show(true, true, true);
  return { geo, base: pos.slice(), nrm, shade, zone, show, gloves: [cnt[0], cnt[0] + cnt[1]] as const, pack: [cnt[0] + cnt[1], n] as const };
}
export function createRider(): Rider {
  const pk = P(), rig = new Rig(pk.joints), sol = new Body(rig), object = sol.object, boardG = sol.board; object.name = 'rider';
  // ---- skinned parts
  const own = (n: string) => { const m = pk.models.get(n)!; const g = m.geo.clone(); return { ...m, geo: g, base: (m.geo.getAttribute('position').array as Float32Array).slice(), nrm: m.geo.getAttribute('normal').array as Float32Array }; };
  const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ vertexColors: true, normalMap: NM(), aoMap: AO(), aoMapIntensity: 1, ...o });
  const cloth = () => { const depth = { value: 0.0009 }, map = paintTex(512, 512, true); return { depth, map, mat: relief(new THREE.MeshPhysicalMaterial({ vertexColors: true, normalMap: NM(), normalScale: new THREE.Vector2(1.15, 1.15), aoMap: AO(), aoMapIntensity: 1.1, map, roughness: 0.74, sheen: 0.55, sheenRoughness: 0.55, side: THREE.DoubleSide }), depth), key: '' }; };
  const jacketC = cloth(), pantsC = cloth(), jacket = own('jacket'), pants = own('pants'), gear = gearGeometry(), headM = own('head');
  const skinMat = std({ roughness: 0.52, color: '#c68a5e' }), gearMat = std({ roughness: 0.6 });
  gearMat.onBeforeCompile = s => { s.uniforms.uSway = sol.sway; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float sway; uniform vec3 uSway;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += uSway * sway;'); };
  const mJacket = rig.mesh(jacket.geo, jacketC.mat), mPants = rig.mesh(pants.geo, pantsC.mat), mGear = rig.mesh(gear.geo, gearMat), mHead = rig.mesh(headM.geo, skinMat); mHead.name = 'skin'; mJacket.name = 'jacket'; mPants.name = 'pants'; mGear.name = 'gear';
  const jacketIndex = jacket.geo.index!.array.slice() as Uint16Array, showRanges = (keys: string[]) => { const ix = jacket.geo.index!, a = ix.array as Uint16Array; let n = 0; for (const k in jacket.ranges) if (keys.includes(k)) { const [s, c] = jacket.ranges[k]; a.set(jacketIndex.subarray(s, s + c), n); n += c; } jacket.geo.setDrawRange(0, n); ix.needsUpdate = true; };
  /** the yeti wears the trousers as shorts; the fur hides the cut */
  const pantsIndex = pants.geo.index!.array.slice() as Uint16Array; let short = false; const shorts = (on: boolean) => { if (on === short) return; short = on; const ix = pants.geo.index!, a = ix.array as Uint16Array; let n = 0; for (let i = 0; i < pantsIndex.length; i += 3) { const y = (pants.base[pantsIndex[i] * 3 + 1] + pants.base[pantsIndex[i + 1] * 3 + 1] + pants.base[pantsIndex[i + 2] * 3 + 1]) / 3; if (!on || (y > 0.53 && y < 0.815)) { a[n++] = pantsIndex[i]; a[n++] = pantsIndex[i + 1]; a[n++] = pantsIndex[i + 2]; } } pants.geo.setDrawRange(0, n); ix.needsUpdate = true; };
  // ---- rigid parts on the head
  const headB = rig.bones[HEAD], rigidGeo = (n: string) => pk.models.get(n)!; const solid = (geo: THREE.BufferGeometry, mat: THREE.Material, parent: THREE.Object3D = headB) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; parent.add(m); return m; };
  const hairMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, bumpMap: T().hair, bumpScale: 1.2 }), hang = sol.hang, hair = solid(rigidGeo('hair_short').geo.clone(), hairMat), beard = solid(rigidGeo('beard').geo, hairMat); hair.name = 'hair';
  hairMat.onBeforeCompile = s => { s.uniforms.uHang = hang; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec2 uHang;').replace('#include <begin_vertex>', `#include <begin_vertex>
{ float drop = max(0., -.035 - position.y), w = drop / (drop + .05) * min(1., drop * 14.); vec2 a = uHang * w; float c = cos(a.x), n = sin(a.x); vec3 p = transformed + vec3(0., .035, 0.); p.xy = vec2(c * p.x - n * p.y, n * p.x + c * p.y); c = cos(a.y); n = sin(a.y); p.yz = vec2(c * p.y - n * p.z, n * p.y + c * p.z); transformed = p - vec3(0., .035, 0.); }`); };
  const uL = { a: { value: new THREE.Color() }, b: { value: new THREE.Color() } }, lensMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0.92, roughness: 0.07, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.5, map: null });
  lensMat.defines = { ...lensMat.defines, USE_UV: '' }; lensMat.onBeforeCompile = s => { s.uniforms.uLa = uL.a; s.uniforms.uLb = uL.b; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uLa, uLb;').replace('#include <lights_physical_fragment>', `{ float nv = saturate(dot(normal, normalize(vViewPosition))); float k = smoothstep(0., 1., (vUv.y - .5) * .75 + (vUv.x - .5) * .35 + .28 + pow(1. - nv, 1.4) * 1.1); diffuseColor.rgb = mix(uLa, uLb, k); totalEmissiveRadiance += diffuseColor.rgb * .05; }\n#include <lights_physical_fragment>`); };
  const lens = solid(rigidGeo('lens').geo, lensMat); lens.name = 'lens'; const frameMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38 }), frame = solid(rigidGeo('gogframe').geo, frameMat); frame.name = 'goggle-frame';
  const strapGeo = rigidGeo('strap').geo.clone(), strapBase = (strapGeo.getAttribute('position').array as Float32Array).slice(), strapMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, bumpMap: T().rib, bumpScale: 0.6 }), strap = solid(strapGeo, strapMat); strap.name = 'goggle-strap';
  const hatMap = paintTex(256, 256, true), hatA = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }), hatB = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }), hats: THREE.Mesh[] = []; const hat = (i: number, geo: THREE.BufferGeometry, mat: THREE.Material) => { const m = hats[i] ??= solid(geo, mat); m.geometry = geo; m.material = mat; m.visible = true; m.name = 'headwear'; return m; };
  // ---- board
  const bg = boardGeometry(), topTex = paintTex(320, 1280), baseTex = paintTex(256, 1024), topMat = new THREE.MeshPhysicalMaterial({ map: topTex, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.08 }), baseMat = new THREE.MeshStandardMaterial({ map: baseTex, roughness: 0.3 }), edgeMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.75 });
  const mTop = solid(bg.top, topMat, boardG), mBase = solid(bg.base, baseMat, boardG), mEdge = solid(bg.edge, edgeMat, boardG); for (const m of [topMat, baseMat, edgeMat]) flexBoard(m, sol.flex); mTop.name = 'topsheet'; mBase.name = 'base'; mEdge.name = 'edge';
  const bindGeo = rigidGeo('bindings').geo.clone(); { const c = bindGeo.getAttribute('color'), a = new Float32Array(c.count * 3); for (let i = 0; i < c.count; i++) { a[i * 3] = c.getX(i); a[i * 3 + 1] = c.getY(i); a[i * 3 + 2] = c.getZ(i); } bindGeo.setAttribute('zone', new THREE.BufferAttribute(a, 3)); bindGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(c.count * 3), 3)); }
  const bindMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.1 }), bindings = solid(bindGeo, flexBoard(bindMat, sol.flex), boardG); bindings.name = 'bindings';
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
    push(pants, (_x, y) => (k > 0 ? 0.014 : k < 0 ? -0.009 : 0) * ss(0.12, 0.3, y)); { const a = gear.geo.getAttribute('position') as THREE.BufferAttribute, o = a.array as Float32Array, b = gear.base, n = gear.nrm, g = k > 0 ? 0.0022 : fem > 0.5 ? -0.0018 : 0; for (let i = gear.gloves[0] * 3; i < gear.gloves[1] * 3; i++) o[i] = b[i] + n[i] * g; const d = k > 0 ? 0.017 : k < 0 ? -0.010 : 0; for (let i = gear.pack[0] * 3; i < gear.pack[1] * 3; i += 3) { const x = b[i] + 0.05, z = b[i + 2], l = Math.hypot(x, z) || 1; o[i] = b[i] + x / l * d; o[i + 2] = z + z / l * d; } a.needsUpdate = true; }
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
    topTex.needsUpdate = true; g = ctx(baseTex); g.save(); paintBoardBase(g, 256, 1024, v); g.restore(); baseTex.needsUpdate = true;
  };
  const tintBindings = (accent: THREE.Color) => { const z = bindGeo.getAttribute('zone') as THREE.BufferAttribute, c = bindGeo.getAttribute('color') as THREE.BufferAttribute, k = new THREE.Color(); for (let i = 0; i < z.count; i++) { const part = z.getY(i), ao = 0.35 + 0.65 * z.getZ(i); if (part > 0.9) k.setRGB(0.028, 0.03, 0.034); else if (part < 0.1) k.copy(accent); else k.setRGB(0.085, 0.088, 0.098); c.setXYZ(i, k.r * ao, k.g * ao, k.b * ao); } c.needsUpdate = true; };

  // ---- boots, gloves and the pack are one mesh: colours per vertex, parts by index
  let packMode: boolean | 'auto' = 'auto', packId = ''; const dressGear = () => { const human = bodyKind === 'human'; let h = 7; for (let i = 0; i < packId.length; i++) h = (h * 31 + packId.charCodeAt(i)) >>> 0; gear.show(bodyKind !== 'robot', human, human && (packMode === true || (packMode === 'auto' && h % 5 < 3))); mGear.visible = bodyKind !== 'robot'; };
  const tintGear = (j: FabricVisual, p: FabricVisual) => {
    const G0 = DARK.clone().lerp(tc.set(j.b), 0.18), B0 = new THREE.Color('#767b85').lerp(tc.set(p.b), 0.15), lum = (c: THREE.Color) => 0.3 * c.r + 0.55 * c.g + 0.15 * c.b, ja = new THREE.Color(j.a), main = new THREE.Color(lum(ja) < 0.05 ? '#8d9299' : '#1b1e24').lerp(tc.set(j.b), 0.30); if (Math.abs(lum(main) - lum(ja)) < 0.05) main.multiplyScalar(lum(ja) > 0.12 ? 0.3 : 2.4); let acc = new THREE.Color(j.c); if (Math.abs(lum(acc) - lum(main)) < 0.06) acc = new THREE.Color(j.b).lerp(new THREE.Color('#ffffff'), 0.25); if (Math.abs(lum(acc) - lum(main)) < 0.04) acc.set('#e2783a');
    const web = new THREE.Color('#15161a'), loose = new THREE.Color('#d2201c'), buckle = new THREE.Color('#0d0e10'), a = gear.geo.getAttribute('color') as THREE.BufferAttribute, o = a.array as Float32Array; for (let i = 0; i < a.count; i++) { const s = gear.shade, z = gear.zone[i], c = i < gear.gloves[0] ? B0 : i < gear.gloves[1] ? G0 : z === 12 ? main : z === 13 ? acc : z === 14 ? loose : z === 15 ? buckle : web; o[i * 3] = c.r * s[i * 3]; o[i * 3 + 1] = c.g * s[i * 3 + 1]; o[i * 3 + 2] = c.b * s[i * 3 + 2]; } a.needsUpdate = true;
  };

  const setLook: Rider['setLook'] = (look, get) => {
    const key = JSON.stringify(look); if (key === lookKey) return; const vis = <K extends Item['visual']['kind']>(id: string | null, kind: K) => { const v = id ? get(id)?.visual : undefined; return v && v.kind === kind ? v as Extract<Item['visual'], { kind: K }> : null; };
    const c: CharacterVisual = vis(look.character, 'character') ?? { kind: 'character', skin: '#c68a5e', hair: '#2a1a14', hairStyle: 'short', build: 'athletic', height: 1.76, body: 'human', bio: '' };
    const j: FabricVisual = vis(look.jacket, 'fabric') ?? { kind: 'fabric', pattern: 'solid', a: '#d8552b', b: '#1f2b3a', c: '#f0e8d8' }, p: FabricVisual = vis(look.pants, 'fabric') ?? { kind: 'fabric', pattern: 'solid', a: '#3a4350', b: '#222222', c: '#dddddd' }, h: HeadVisual = vis(look.headwear, 'head') ?? { kind: 'head', shape: 'beanie', a: '#157a80', b: '#f2a13c' }, g: GoggleVisual = vis(look.goggles, 'goggles') ?? { kind: 'goggles', lens: '#ff9a2e', lens2: '#ffd57a', frame: '#1d2026' }, b: BoardVisual = vis(look.board, 'board') ?? { kind: 'board', art: 'line', base: '#222222' };
    lookKey = key; bodyKind = c.body; const human = c.body === 'human'; fabric(jacketC, j); fabric(pantsC, p); setBoard(b, look.stickers.map(s => vis(s, 'sticker')));
    scale = clamp(c.height / 1.76, 0.9, 1.16); sol.setScale(scale); bindings.scale.setScalar(1); shape(human ? c : { ...c, build: c.body === 'yeti' ? 'stocky' : 'athletic' }, human ? FEM[look.character] ?? (c.beard ? 0 : ['bun', 'ponytail', 'braids'].includes(c.hairStyle) ? 0.8 : 0.3) : 0);
    skinMat.color.set(c.skin); hairMat.color.set(c.hair); tintGear(j, p); packId = look.jacket;
    // clothing shown per body
    const hoodUp = h.shape === 'hood', ped = c.body === 'yeti'; mHead.visible = human || ped; dressGear(); mPants.visible = human || ped; shorts(ped); mJacket.visible = human || ped; showRanges([...(ped ? ['jacket0'] : ['jacket0', 'jacket1', 'jacket2']), ...(hoodUp ? [] : ['hood3'])]);
    for (const l of alts.values()) for (const m of l) m.visible = false; if (!human) for (const m of alt(c.body)) m.visible = true;
    // hair, trimmed to what a hat leaves showing
    const style = c.hairStyle; hair.visible = human && style !== 'bald' && !(hoodUp && style !== 'long' && style !== 'braids'); if (hair.visible) { const m = rigidGeo('hair_' + style), cut = m.cut!, open = h.shape === 'antlers' || h.shape === 'crown'; hair.geometry = m.geo; m.geo.setDrawRange(0, open ? Infinity : hoodUp ? cut[0] : h.shape === 'cap' ? cut[2] : cut[1]); } beard.visible = human && !!c.beard;
    headwear(h); for (const m of hats) { const big = c.body === 'yeti' ? 1.16 : c.body === 'snowman' ? 1.18 : c.body === 'robot' ? 1.10 : 1; m.scale.setScalar(big); if (h.shape === 'crown' && human && style !== 'bald') { const w = style === 'curly' ? 1.36 : 1.14; m.scale.set(w, style === 'curly' ? 1.20 : 1.08, w); } }
    // goggles: the strap runs over the hat, or under a helmet or hood
    const gs = c.body === 'yeti' ? 1.14 : c.body === 'snowman' ? 1.12 : c.body === 'robot' ? 1.06 : 1, over: Partial<Record<HeadVisual['shape'], number>> = { beanie: 0.0155, pompom: 0.0155, cap: 0.010, bucket: 0.004, helmet: 0.030, lobster: 0.020, antlers: human && style !== 'bald' ? 0.014 : 0.002, crown: human && style !== 'bald' ? 0.014 : 0.002 }, push = (over[h.shape] ?? 0.002); for (const m of [lens, frame, strap]) m.scale.setScalar(gs); strap.visible = !hoodUp; beard.scale.setScalar(1);
    { const a = strapGeo.getAttribute('position') as THREE.BufferAttribute, o = a.array as Float32Array; for (let i = 0; i < o.length; i += 3) { const x = strapBase[i] - 0.004, z = strapBase[i + 2], r = Math.hypot(x, z) || 1, k = push * ss(1.24, 1.52, Math.abs(Math.atan2(z, x))) / r; o[i] = strapBase[i] + x * k; o[i + 1] = strapBase[i + 1]; o[i + 2] = z + z * k; } a.needsUpdate = true; }
    uL.a.value.set(g.lens); uL.b.value.set(g.lens2); frameMat.color.set(g.frame); strapMat.color.set(g.lens).lerp(tc.set(g.frame), 0.55); tintBindings(tc.set(j.a).lerp(DARK, 0.15).clone());
  };

  const update: Rider['update'] = (p, dt) => { sol.update(p, dt); };
  return { object, setLook, update, hands: out => sol.handsWorld(out), setPack: on => { if (on !== packMode) { packMode = on; dressGear(); } }, fallStyle: k => { sol.fallStyle = k; } };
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
