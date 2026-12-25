// Photographs the scenery in groups under the engine's sky, post chain and snow. window.__shot(i): see SHOTS.
import * as THREE from 'three';
import { createScenery, sceneryReady, type SceneryPlace } from '../src/scenery';
import type { ActorKind, SceneryKind } from '../src/level-types';
import type { TimeOfDay } from '../src/types';
import { createProps, propsReady } from '../src/props';
import { Sky } from '../src/sky'; import { Post } from '../src/post'; import { snowMaterial, groundUniforms, LightMap } from '../src/ground';
const gl = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true }); gl.setSize(innerWidth, innerHeight); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap; document.body.append(gl.domElement);
const S = createScenery('high'), P = createProps('high'), post = new Post(gl, 4, 6); post.size(innerWidth, innerHeight);
type L = [SceneryKind, SceneryPlace | SceneryPlace[]];
interface Shot { n: string; t: TimeOfDay; cam: [number, number, number, number, number, number, number?]; put: L[]; act?: [ActorKind, number, number, number, 'idle' | 'walk' | 'run' | 'alarm', number][]; more?(s: THREE.Scene): void; floor?: string; time?: number; bare?: boolean }
const at = (x: number, z: number, yaw = 0, o: Partial<SceneryPlace> = {}): SceneryPlace => ({ x, y: 0, z, yaw, ...o }), Q = Math.PI;
const ALIEN = '#8a5a44', MALL = '#3a3c44';
const SHOTS: Shot[] = [
  { n: 'cabins', t: 'dusk', cam: [-9, 2.4, -17, 0, 2, 0, 46], put: [['cabin', [at(-4, 2, -.15), at(8, 4, .2)]], ['firePit', at(-3, -8)], ['picnicTable', [at(1.6, -7, .3), at(5, -6, -.2), at(3, -10, .1), at(7, -9.5, 0)]], ['stringPole', [at(-7, -6), at(9, -4)]], ['cabin', at(20, 9, .5)]] },
  { n: 'fire', t: 'night', cam: [-3.4, 1.9, -3.8, .2, .9, 0, 42], put: [['firePit', at(0, 0)], ['picnicTable', [at(3.4, 1.5, .4), at(3, 5, .1)]], ['campFire', at(-4, 3)], ['cabin', at(1, 12, 0)]] },
  { n: 'aframe', t: 'bluebird', cam: [7.6, 2.3, -9, 0, 1.8, 0, 42], put: [['aframe', at(0, 0)], ['trailSign', [at(-5, -3, 0, { text: 'Village|Easiest way down', colour: '#1f7a43' })]], ['bamboo', [at(4, -4), at(4, 0), at(4, 4)]], ['fenceNet', [at(-9, 3, .3)]]] },
  { n: 'lodge', t: 'dusk', cam: [-17, 3.2, -26, 0, 4, 0, 46], put: [['lodge', at(0, 0)], ['firePit', at(-7, -15)], ['snowcat', at(12, -14, .6)]] },
  { n: 'gates', t: 'bluebird', cam: [-3, 2.6, 15, 0, 3, 0, 60], put: [['startGate', at(0, 0, 0, { text: 'START' })], ['slowBanner', [at(-10, 4, .2, { text: 'SLOW' })]], ['trailSign', [at(8.2, 5, 0, { text: '>Bear Hollow|1.2 miles', colour: '#1d4f9c' }), at(11, 6, 0, { text: 'Widowmaker', colour: '#15171a' })]], ['snowgun', at(-9, -3, 2.4)], ['bamboo', [at(4, 6), at(-4, 6)]]] },
  { n: 'finish', t: 'dusk', cam: [2, 2.4, 19, 0, 3.6, 0, 58], put: [['finishArch', at(0, 0)], ['fenceNet', [at(-13, 3, 0), at(13, 3, 0)]], ['patrolHut', at(16, -9, -.5)], ['yurt', at(-17, -10, .4)], ['tent', [at(-10, -6, .5), at(9, -7, -.4)]]] },
  { n: 'lift', t: 'bluebird', cam: [15, 4, -14, 2, 6, 22, 60], put: [], more: s => lift(s, 'chair', 0, 0, 6, 190) },
  { n: 'gondola', t: 'bluebird', cam: [20, 5, -12, 0, 7, 26, 60], put: [], more: s => lift(s, 'gondola', 0, 0, 0, 260) },
  { n: 'chair', t: 'bluebird', cam: [9, 7.5, 34, 2.4, 8.1, 46, 50], put: [], more: s => lift(s, 'chair', 0, 0, 0, 190) },
  { n: 'torii', t: 'dusk', cam: [2.5, 1.9, 12, 0, 3.2, 0, 55], put: [['torii', [at(0, 0), at(0, -9), at(0, -18), at(0, -27)]], ['stoneLantern', [at(5, 2), at(-5, 2), at(5, -7), at(-5, -7), at(5, -16), at(-5, -16)]], ['komainu', [at(-4.6, 4.6, Q * .9), at(4.6, 4.6, -Q * .9)]]] },
  { n: 'onsen', t: 'night', cam: [-9, 3.4, -11, 0, 1.4, 1, 50], put: [['onsen', at(0, 0)], ['stoneLantern', [at(-6.4, 1)]], ['machiya', at(17, 14, .3)]] },
  { n: 'machiya', t: 'dusk', cam: [-10, 2.2, -15, 0, 3.4, 0, 50], put: [['machiya', at(0, 0)], ['stoneLantern', at(-8.5, -6)], ['komainu', at(8.6, -6, 0)]] },
  { n: 'alps', t: 'bluebird', cam: [-15, 3, -22, 0, 6, 0, 55], put: [['chalet', [at(-4, 2, -.1), at(26, 14, .5)]], ['church', at(14, 6, .1)], ['mountainHut', at(-24, 16, -.5)]] },
  { n: 'himalaya', t: 'bluebird', cam: [-8, 2.2, -13, 1, 2.4, 0, 52], put: [['chorten', at(5, 2)], ['prayerFlags', [at(3, -3, .3), at(-4, 6, -.4)]], ['woodHut', at(-5, 5, -.2)], ['expeditionTent', [at(1.5, -6.5, .6), at(6.5, -5.5, -.3)]], ['oxygenPile', at(3.9, -7.4)]] },
  { n: 'iceland', t: 'bluebird', cam: [-14, 3, -19, 0, 2.6, 0, 55], put: [['turfHouse', at(-8, 4, -.2)], ['wreckPlane', at(9, -2, 1.1)], ['lighthouse', at(16, 22)], ['geothermalPipe', [at(-16, 10, .9)]]] },
  { n: 'mall', t: 'night', cam: [-5, 2.4, 16, 0, 3.4, 0, 60], floor: MALL, bare: true, put: [['escalator', [at(-5, -3), at(-7.4, -3, 0, { text: 'broken' })]], ['neonSign', [at(5.6, -4, 0, { y: 4.4, text: 'NOODLE 24' }), at(-1, -9, 0, { y: 6, text: 'EVERWINTER' })]], ['holoAd', [at(2.6, -1)]], ['kiosk', at(7, 2, Q)], ['vending', [at(4, 6, Q), at(5.3, 6, Q, { colour: '#ff2fa0' })]], ['mannequin', at(-2, 5, Q)], ['pillar', [at(-9.6, 2), at(9.8, -4)]]] },
  { n: 'mall2', t: 'night', cam: [-9, 3.2, 17, 0, 3.6, 0, 60], floor: MALL, bare: true, put: [['securityGate', at(0, 4)], ['fountainDry', at(-8, 0)], ['monorail', at(8, -4)], ['catwalk', at(-2, -6, 0, { y: 6 })], ['skylight', at(0, 0, 0, { y: 12 })]] },
  { n: 'alien', t: 'dusk', cam: [-11, 2.8, 15, 0, 2.8, 0, 58], floor: ALIEN, bare: true, put: [['habDome', at(6, -6, Q)], ['probe', at(-5, 4, 2.6)], ['rover', at(1, 6, 2.4)], ['antenna', at(-3, -7)], ['bigCrystal', [at(-10, -5), at(-13, 0, 1, { s: .6 })]], ['geyserVent', at(-1, 0)]] },
  { n: 'alien2', t: 'dusk', cam: [4, 3, 34, 0, 6, 0, 60], floor: ALIEN, bare: true, put: [['archRock', at(0, 14)], ['ribBones', at(0, -12)], ['landerPad', at(-20, -26, 0)]] },
  { n: 'people', t: 'bluebird', cam: [-3.4, 1.6, -5.2, 0, .9, 0, 42], put: [], act: [['skier', -1.6, 0, .5, 'run', 8], ['boarder', .2, .5, .3, 'run', 8], ['skier', 1.9, .6, -.3, 'idle', 0], ['boarder', 3.2, 2, .6, 'idle', 0], ['ped', -3, 1.5, 0, 'idle', 0]] },
  { n: 'beasts', t: 'bluebird', cam: [-4.6, 1.7, -7, 0, .9, 0, 44], put: [], act: [['bear', -2.6, 0, .7, 'walk', 1], ['deer', .2, 1.4, .9, 'idle', 0], ['yak', 3.6, 2, .8, 'walk', 1], ['ibex', -5, 3, .9, 'idle', 0], ['fox', .4, -1.8, 1.2, 'walk', 1.4], ['monkey', 2.1, -1.6, .2, 'idle', 0], ['monkey', 3.2, -.9, .9, 'walk', 1], ['raven', -.8, .8, 1.2, 'run', 8], ['dog', -1.4, -2.2, 1, 'walk', 1]] },
  { n: 'machines', t: 'night', cam: [-7, 3.2, -12, 0, 2, 0, 50], put: [], act: [['snowcatDriving', 3, 4, .3, 'run', 4], ['drone', -2.6, 0, .5, 'alarm', 4], ['cleanerBot', -4.4, -1.6, .6, 'walk', 1], ['rockfall', -7, 3, 0, 'run', 6], ['glider', 2, 9, .4, 'run', 8], ['hopper', 1.4, -3.2, .8, 'run', 4]] },
  { n: 'wide', t: 'dusk', cam: [16, 7, 60, 0, 5, 0, 60], put: [['lodge', at(-20, -30, Q)], ['cabin', [at(20, -10, 2), at(26, 6, 1.6), at(18, -26, 2.4)]], ['chairTower', [at(-12, 20)]], ['finishArch', at(0, -4)], ['firePit', at(9, -12)], ['picnicTable', Array.from({ length: 14 }, (_, i) => at(6 + i % 5 * 3, -18 - Math.floor(i / 5) * 3.4, i))]], more: s => lift(s, 'chair', -14, -20, -14, 170) },
];
let cur: { update(t: number): void }[] = [];
function lift(s: THREE.Scene, k: 'chair' | 'gondola' | 'tbar', x0: number, z0: number, x1: number, z1: number) { const l = S.lift(k, x0, z0, x1, z1, (_x, z) => Math.max(0, z) * .22); s.add(l.object); cur.push(l); }
const skies = new Map<string, { s: THREE.Scene; sky: Sky }>();
(window as any).__names = SHOTS.map(s => s.n);
(window as any).__cam = null;
(window as any).__shot = (n: number | string) => {
  const i = typeof n === 'number' ? n : SHOTS.findIndex(s => s.n === n), H = SHOTS[i]; let k = skies.get(H.t); if (!k) { const s = new THREE.Scene(), sky = new Sky(s, gl, 2048); sky.set(H.t); skies.set(H.t, k = { s, sky }); }
  const { s, sky } = k, m = sky.mood, g = new THREE.Group(); s.add(g); cur = []; const time = H.time ?? 7.3, warm = H.t === 'dusk' ? 1 : H.t === 'night' ? 1.3 : .08; S.setWarm(warm); S.update(time, .016); groundUniforms.uPool.value = m.pool; groundUniforms.uSpark.value = m.spark; P.setTime(H.t);
  const sc = { add: (o: THREE.Object3D) => { g.add(o); return sc; } } as unknown as THREE.Scene, lights: { x: number; z: number; r: number; i: number }[] = [], boxes: any[] = [];
  for (const [kind, l] of H.put) { const list = Array.isArray(l) ? l : [l]; g.add(S.scatter(kind, list)); const f = S.info(kind); for (const p of list) { const c = Math.cos(p.yaw ?? 0), q = Math.sin(p.yaw ?? 0); for (const [dx, dz, r] of f.lights ?? []) lights.push({ x: p.x + dx * c - dz * q, z: p.z + dx * q + dz * c, r: r * .42, i: .9 }); } }
  for (const [kind, x, z, yaw, st, v] of H.act ?? []) { const a = S.actor(kind); a.object.position.set(x, kind === 'raven' ? 2.2 : kind === 'drone' ? 2 : kind === 'glider' ? 5 : 0, z); a.object.rotation.y = -yaw; g.add(a.object); for (let j = 0; j < 40; j++) a.update(st, v, 5 + j * .033 + x, .033); }
  H.more?.(sc); for (const c of cur) c.update(time); groundUniforms.uMap.value = new LightMap(lights, boxes, []).tex;
  const geo = new THREE.PlaneGeometry(420, 420, 160, 160).rotateX(-Q / 2), p = geo.attributes.position as THREE.BufferAttribute, C = new Float32Array(p.count * 3).fill(1); for (let j = 0; j < p.count; j++) { const x = p.getX(j), z = p.getZ(j); let y = -.06 + .05 * Math.sin(x * .7) * Math.cos(z * .5); if (H.more && H.n !== 'wide') y += Math.max(0, z) * .22; p.setY(j, y); } geo.setAttribute('color', new THREE.BufferAttribute(C, 3)); geo.computeVertexNormals();
  const floor = new THREE.Mesh(geo, H.floor ? new THREE.MeshStandardMaterial({ color: H.floor, roughness: H.floor === MALL ? .25 : .9 }) : snowMaterial(3)); floor.receiveShadow = true; g.add(floor);
  if (!H.bare) g.add(P.scatter('pine', Array.from({ length: 60 }, (_, j) => ({ x: ((j * 37) % 130) - 65, y: H.more && H.n !== 'wide' ? 6 : 0, z: (H.cam[2] < 0 ? 1 : -1) * (30 + (j * 23) % 50) + (H.n === 'wide' ? -30 : 0), s: 1 + (j % 5) * .16 })).filter(q => !H.more || Math.abs(q.x) > 14)));
  const c = (window as any).__cam ?? H.cam, cam = new THREE.PerspectiveCamera(c[6] ?? 50, innerWidth / innerHeight, .1, 2500); cam.position.set(c[0], c[1], c[2]); cam.lookAt(c[3], c[4], c[5]); cam.updateMatrixWorld(); s.updateMatrixWorld(true); sky.follow(c[3], c[4], c[5], time); gl.info.autoReset = false; gl.info.reset();
  s.traverse(o => { if ((o as THREE.LOD).isLOD) (o as THREE.LOD).update(cam); }); post.render(s, cam, { bloom: m.bloom, expo: m.expo, speed: 0, time: 1, hurt: 0, tint: m.tint }); console.warn(H.n, 'calls', gl.info.render.calls, 'tris', gl.info.render.triangles); s.remove(g);
};
Promise.all([sceneryReady, propsReady]).then(() => { (window as any).__ready = true; }, e => console.error(String(e)));
