// Buildings, resort gear, culture, the mall, the alien camp, lifts and other people on the hill. Models: blender/scenery_*.py.
// Every kind is instanced and drawn with one material (scenery-mat.ts); lettering, flames, steam and light halos are extra draws only where needed.
import { extraActor, extraScatter } from './scenery-extra';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { ActorKind, Quality, SceneryKind } from './level-types';
import type { Place } from './props';
import { sceneryMat, sprite, uSteam, uTime, uView, uWarm } from './scenery-mat';
import { SPEC, type Box6, type Info } from './scenery-spec';
import { fontsReady, textQuads } from './scenery-sign';
import { buildLift } from './scenery-lift';
import { ACTOR, type Actor } from './scenery-actors';
// @ts-ignore binary loader
import glbA from '../assets/scenery_resort.glb';
// @ts-ignore binary loader
import glbB from '../assets/scenery_culture.glb';
// @ts-ignore binary loader
import glbC from '../assets/scenery_mall.glb';
// @ts-ignore binary loader
import glbD from '../assets/scenery_alien.glb';
// @ts-ignore binary loader
import glbE from '../assets/scenery_actors.glb';
export type { Actor } from './scenery-actors';
export type SceneryPlace = Place & { text?: string };
export interface Scenery {
  scatter(kind: SceneryKind, list: SceneryPlace[]): THREE.Object3D;
  /** Collision and light data in the model's own frame: rotate by yaw and scale by s. */
  info(kind: SceneryKind): { radius: number; h: number; boxes?: Box6[]; lights?: [number, number, number][] };
  actor(kind: ActorKind): Actor;
  /** From the valley terminal (0) to the top (1). The object already stands in the world: add it as it is. */
  lift(kind: 'chair' | 'gondola' | 'tbar', x0: number, z0: number, x1: number, z1: number, ground: (x: number, z: number) => number): { object: THREE.Object3D; update(time: number): void; towers: [number, number][] };
  update(time: number, dt: number): void; setWarm(v: number): void;
}

// ---------------------------------------------------------------- models (same packing as the props: int16 position + octahedral normal, colour + class)
interface Asset { geo: THREE.BufferGeometry; extra: Record<string, any> }
const assets = new Map<string, Asset>();
function mirror(g: THREE.BufferGeometry, tris: number): void {
  if (!tris || !g.index) return; const ix = g.index.array, n = g.getAttribute('position').count, map = new Int32Array(n).fill(-1), from: number[] = [], add: number[] = [];
  for (let i = 0; i < tris * 3; i += 3) for (const j of [i, i + 2, i + 1]) { const v = ix[j]; if (map[v] < 0) { map[v] = n + from.length; from.push(v); } add.push(map[v]); }
  for (const k of ['position', 'normal', 'color']) { const a = g.getAttribute(k) as THREE.BufferAttribute, s = a.itemSize, src = a.array, d = new (src.constructor as Float32ArrayConstructor)((n + from.length) * s); d.set(src); from.forEach((v, i) => { for (let c = 0; c < s; c++) d[(n + i) * s + c] = src[v * s + c]; if (k !== 'color') d[(n + i) * s] *= -1; }); g.setAttribute(k, new THREE.BufferAttribute(d, s, a.normalized)); }
  const out = n + from.length > 65535 ? new Uint32Array(ix.length + add.length) : new Uint16Array(ix.length + add.length); out.set(ix); out.set(add, ix.length); g.setIndex(new THREE.BufferAttribute(out, 1));
}
function unpack(node: THREE.Mesh): THREE.BufferGeometry {
  const g = node.geometry, out = new THREE.BufferGeometry(), p = g.getAttribute('_p'), n = p.count, s = node.scale.x, t = node.position, P = new Float32Array(n * 3), N = new Int8Array(n * 3);
  for (let i = 0, k = 0; i < n; i++, k += 3) { P[k] = p.getX(i) * s + t.x; P[k + 1] = p.getY(i) * s + t.y; P[k + 2] = p.getZ(i) * s + t.z; const u = p.getW(i) & 65535, a = (u >> 8) / 127.5 - 1, b = (u & 255) / 127.5 - 1, z = 1 - Math.abs(a) - Math.abs(b), x = z < 0 ? (1 - Math.abs(b)) * (a < 0 ? -1 : 1) : a, y = z < 0 ? (1 - Math.abs(a)) * (b < 0 ? -1 : 1) : b, l = 127 / Math.hypot(x, y, z); N[k] = x * l; N[k + 1] = y * l; N[k + 2] = z * l; }
  out.setAttribute('position', new THREE.BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.BufferAttribute(N, 3, true));
  const bytes = (from: string, to: string, norm: boolean) => { const a = g.getAttribute(from); if (!a) return; const d = new Uint8Array(n * 4); for (let i = 0; i < n * 4; i++) d[i] = a.getComponent(i >> 2, i & 3); out.setAttribute(to, new THREE.BufferAttribute(d, 4, norm)); }; bytes('_c', 'color', true); bytes('_j', 'skinIndex', false); bytes('_w', 'skinWeight', true);
  if (g.index) out.setIndex(new THREE.BufferAttribute(g.index.array.slice(), 1)); mirror(out, (node.userData.mirror as number | undefined) ?? 0); out.computeBoundingSphere(); out.computeBoundingBox(); return out;
}
const inflate = async (b: Uint8Array): Promise<ArrayBuffer> => b[0] === 0x1f && b[1] === 0x8b ? new Response(new Blob([b.slice().buffer as ArrayBuffer]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : b.slice().buffer as ArrayBuffer;
const load = async (bytes: Uint8Array) => { const data = await inflate(bytes); return new Promise<void>((ok, no) => new GLTFLoader().parse(data, '', g => { g.scene.traverse(o => { const m = o as THREE.Mesh; if (m.geometry) assets.set(m.name, { geo: unpack(m), extra: m.userData }); }); ok(); }, no)); };
export const sceneryReady: Promise<void> = Promise.all([fontsReady(), ...[glbA, glbB, glbC, glbD, glbE].map(b => load(b as Uint8Array))]).then(() => undefined);
/** Grey boxes stand in for anything not modelled yet. */
function crude(boxes: Box6[], colour = '#8d7f70'): THREE.BufferGeometry {
  const P: number[] = [], N: number[] = [], I: number[] = [], C: number[] = [], c = new THREE.Color(colour);
  for (const [x0, x1, z0, z1, y0, y1] of boxes) { const b = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), o = P.length / 3; P.push(...b.attributes.position.array); N.push(...b.attributes.normal.array); I.push(...Array.from(b.index!.array, v => v + o)); for (let i = 0; i < b.attributes.position.count; i++) C.push(Math.sqrt(c.r) * 255, Math.sqrt(c.g) * 255, Math.sqrt(c.b) * 255, 0); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(C), 4, true)); g.setIndex(I); g.computeBoundingBox(); g.computeBoundingSphere(); return g;
}
function get(name: string, kind?: SceneryKind): Asset {
  const a = assets.get(name); if (a) return a; const s = kind && SPEC[kind], r = s ? s.radius || .5 : .5, geo = crude(s?.boxes ?? [[-r, r, -r, r, 0, s?.h ?? 1]]), b = { geo, extra: {} }; assets.set(name, b); return b;
}

// ---------------------------------------------------------------- placing
const hash = (x: number, z: number) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };
const eul = new THREE.Euler(0, 0, 0, 'YXZ'), quat = new THREE.Quaternion(), pos = new THREE.Vector3(), scl = new THREE.Vector3(), tint = new THREE.Color();
const matrix = (p: Place, out = new THREE.Matrix4()) => { eul.set(p.tilt?.[0] ?? 0, -(p.yaw ?? 0), p.tilt?.[1] ?? 0); return out.compose(pos.set(p.x, p.y, p.z), quat.setFromEuler(eul), scl.setScalar(p.s ?? 1)); };
function instanced(a: Asset, mat: THREE.Material, mats: THREE.Matrix4[], col: (i: number) => string | undefined): THREE.InstancedMesh {
  const g = new THREE.BufferGeometry(); g.index = a.geo.index; for (const k in a.geo.attributes) g.setAttribute(k, a.geo.attributes[k]); g.boundingBox = a.geo.boundingBox; g.boundingSphere = a.geo.boundingSphere;
  const T = new Float32Array(mats.length * 3); mats.forEach((_, i) => { tint.set(col(i) ?? '#ffffff').toArray(T, i * 3); }); g.setAttribute('aTint', new THREE.InstancedBufferAttribute(T, 3)); const m = new THREE.InstancedMesh(g, mat, mats.length); mats.forEach((x, i) => m.setMatrixAt(i, x)); m.computeBoundingSphere(); m.castShadow = m.receiveShadow = true; return m;
}
export function createScenery(quality: Quality): Scenery {
  const detail = quality === 'high' ? 1 : quality === 'medium' ? .7 : .45, puffs = quality === 'high' ? 14 : quality === 'medium' ? 9 : 5;
  function scatter(kind: SceneryKind, list: SceneryPlace[]): THREE.Object3D {
    const ex = extraScatter(kind, list); if (ex) return ex;
    const out = new THREE.Group(), sp = SPEC[kind], names = sp.mesh ?? [kind], mat = sceneryMat({ snow: sp.snow ?? 0, two: sp.two }); out.name = kind; if (!list.length) return out;
    const pick = (p: SceneryPlace, i: number) => names.length === 1 ? 0 : kind === 'escalator' ? (p.text === 'broken' ? 1 : 0) : kind === 'komainu' ? i % 2 : Math.floor(hash(p.x, p.z) * names.length), groups = new Map<string, number[]>();
    list.forEach((p, i) => { const k = `${pick(p, i)}|${sp.whole ? 0 : Math.floor(p.z / 130)}|${sp.whole ? 0 : Math.floor(p.x / 160)}`, a = groups.get(k); if (a) a.push(i); else groups.set(k, [i]); });
    const M = new THREE.Matrix4(), v = new THREE.Vector3(), cull = sp.cull ?? (sp.h > 5 ? 0 : 420);
    for (const ids of groups.values()) {
      const c = new THREE.Vector3(); for (const i of ids) c.add(pos.set(list[i].x, list[i].y, list[i].z)); c.divideScalar(ids.length); let r = 0; const a = get(names[pick(list[ids[0]], ids[0])], kind);
      const mats = ids.map(i => { const m = matrix(list[i]), e = m.elements; e[12] -= c.x; e[13] -= c.y; e[14] -= c.z; r = Math.max(r, Math.hypot(e[12], e[14])); return m; }), g = new THREE.Group();
      g.add(instanced(a, mat, mats, j => list[ids[j]].colour ?? sp.tints?.[Math.floor(hash(list[ids[j]].z, list[ids[j]].x) * sp.tints.length)]));
      const each = <T,>(src: T[], f: (e: T, m: THREE.Matrix4, i: number) => void) => mats.forEach((m, j) => { for (const e of src) f(e, m, j); }), lamps = (a.extra.lamps ?? []) as [number, number, number, number?, string?][];
      if (lamps.length) { const l: Parameters<typeof sprite>[1] = []; each(lamps, (e, m) => l.push({ p: v.set(e[0], e[1], e[2]).applyMatrix4(m).toArray() as [number, number, number], s: e[3] ?? .5, c: e[4] ?? '#ffb765', k: .8 })); g.add(sprite('halo', l)); }
      if (sp.fire) { const l: Parameters<typeof sprite>[1] = []; each(sp.fire, (e, m) => l.push({ p: v.set(e[0], e[1], e[2]).applyMatrix4(m).toArray() as [number, number, number], s: e[3] })); g.add(sprite('fire', l)); const b: typeof l = []; each([sp.fire[0]], (e, m) => { const q = v.set(e[0], e[1], e[2]).applyMatrix4(m).toArray() as [number, number, number]; b.push({ p: q, s: 1, c: '#ff8a30' }); }); g.add(sprite('ember', b, puffs)); }
      if (sp.steam) { const l: Parameters<typeof sprite>[1] = []; each(sp.steam, (e, m) => l.push({ p: v.set(e[0], e[1], e[2]).applyMatrix4(m).toArray() as [number, number, number], s: e[3] * (list[ids[0]].s ?? 1) })); g.add(sprite('steam', l, Math.ceil(puffs * .6))); }
      if (sp.text) g.add(textQuads(kind, ids.map((i, j) => ({ m: mats[j], text: list[i].text ?? sp.text!.def, colour: list[i].colour, seed: Math.floor(hash(list[i].x + 3, list[i].z) * 997) })), sp.text));
      if (cull) { const l = new THREE.LOD(); l.position.copy(c); l.addLevel(g, 0); l.addLevel(new THREE.Object3D(), cull * detail + r); out.add(l); } else { g.position.copy(c); out.add(g); }
    }
    void M; return out;
  }
  const info = (kind: SceneryKind): Info => { const s = SPEC[kind]; return { radius: s.radius, h: s.h, boxes: s.boxes, lights: s.lights }; };
  function actor(kind: ActorKind): Actor {
    const ex = extraActor(kind); if (ex) return { ...ex, ...ACTOR[kind] };
    const d = ACTOR[kind], [w, h, l] = d.size, m = new THREE.Mesh(crude([[-w / 2, w / 2, -l / 2, l / 2, 0, h]], '#a05a40'), sceneryMat({ pin: true })), object = new THREE.Group(); m.castShadow = true; object.add(m); object.name = kind; return { object, ...d, update() { /* stand-in */ } };
  }
  const lift: Scenery['lift'] = (kind, x0, z0, x1, z1, ground) => buildLift(kind, x0, z0, x1, z1, ground, { inst: (n, m, t) => instanced(get(n), sceneryMat({ snow: .6, pin: true }), m, t), station: l => scatter('liftStation', l) }, detail);
  return { scatter, info, actor, lift, update(time) { uTime.value = time % 3600; }, setWarm(v) { uWarm.value = v; uSteam.value.setRGB(1, 1, 1).lerp(tint.set('#7d86a8'), Math.min(1, Math.max(0, (v - .3) / .9))); } };
}
export const _parts = { get, assets, instanced, uView };
