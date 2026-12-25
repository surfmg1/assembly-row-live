// Photographs the props in groups. Shots: see SHOTS.
import * as THREE from 'three';
import { createProps, hideInstance, propsReady, type Place, type StaticKind, type VehicleKind, type AnimalKind } from '../src/props';
import type { TimeOfDay } from '../src/types';
const w = innerWidth, h = innerHeight, R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); R.setSize(w, h); document.body.append(R.domElement);
R.toneMapping = THREE.ACESFilmicToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap;
const P = createProps(), only = (window as any).__only as number[] | undefined;
type Cam = [number, number, number, number, number, number, number?];
interface Shot { time: TimeOfDay; cam: Cam; fill(s: THREE.Scene): void }
const sky: Record<TimeOfDay, [string, string, string, string, number, number]> = { // zenith, horizon, fog, sun, sun power, env power
  bluebird: ['#2f6fc4', '#c6dcf2', '#c6dcf2', '#fff1dc', 3.2, .9], dusk: ['#27335e', '#d98d6e', '#6b6480', '#ffb489', 1.2, .75], night: ['#070a16', '#1b2137', '#10131f', '#8fa6d8', .5, .45] };
function env(t: TimeOfDay): THREE.Texture {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d')!, g = x.createLinearGradient(0, 0, 0, 256), k = sky[t]; g.addColorStop(0, k[0]); g.addColorStop(.47, k[1]); g.addColorStop(.52, t === 'night' ? '#20263a' : '#dfe6f0'); g.addColorStop(1, t === 'night' ? '#141827' : '#aab4c6'); x.fillStyle = g; x.fillRect(0, 0, 512, 256);
  x.fillStyle = t === 'bluebird' ? '#8d97a6' : '#2a2a38'; for (let i = 0; i < 40; i++) x.fillRect(i * 13, 114 + (i * 37 % 11), 11, 16);
  const e = new THREE.CanvasTexture(c); e.mapping = THREE.EquirectangularReflectionMapping; e.colorSpace = THREE.SRGBColorSpace; return e;
}
const row = (k: StaticKind, s: THREE.Scene, l: Place[]) => s.add(P.scatter(k, l));
const car = (s: THREE.Scene, k: VehicleKind, x: number, z: number, yaw: number, c?: string, speed = 0) => { const v = P.vehicle(k, c); v.object.position.set(x, 0, z); v.object.rotation.y = -yaw; v.update(speed, 1, .02); s.add(v.object); return v; };
const pet = (s: THREE.Scene, k: AnimalKind, x: number, z: number, yaw: number, st: 'idle' | 'walk' | 'run' | 'flap', t = 1) => { const a = P.animal(k); a.object.position.set(x, 0, z); a.object.rotation.y = -yaw; for (let i = 0; i < 30; i++) a.update(st, st === 'run' ? 3 : 1, t + i * .033, .033); s.add(a.object); };
const Q = Math.PI;
const SHOTS: Shot[] = [
  { time: 'bluebird', cam: [-5.2, 1.7, -7.2, 0, .8, 0, 38], fill: s => { car(s, 'sedan', -2.6, 0, 0); car(s, 'suv', .4, 1.2, 0); car(s, 'hatch', 3.4, 2.4, 0); } },
  { time: 'bluebird', cam: [-7.5, 1.3, -.6, 0, .75, 0, 36], fill: s => { car(s, 'sedan', 0, 0, 0, '#8e1b1f'); car(s, 'suv', 2.4, -5.5, 0, '#2e4a38'); car(s, 'hatch', 2.4, 5, 0); } },
  { time: 'bluebird', cam: [6.5, 2.4, 8.5, 0, .8, 0, 38], fill: s => { car(s, 'sedan', -2.6, 0, 0, '#7a1420'); car(s, 'pickup', .6, 0, 0); car(s, 'van', 4, -3, 0); } },
  { time: 'bluebird', cam: [-8, 2.6, -13, 0, 1.6, 0, 42], fill: s => { car(s, 'plow', -2, 0, 0); car(s, 'bus', 5, 4, 0); car(s, 'snowmobile', -6.5, -5, .3); } },
  { time: 'dusk', cam: [-9, 3.4, -15, 1, 1.8, 0, 42], fill: s => { car(s, 'trainCar', 1, 5, 0); car(s, 'plow', -5, 0, 0); car(s, 'sedan', -9, 4, -.4, '#c7cbd0'); } },
  { time: 'bluebird', cam: [0, 1.8, 16, 0, 3.6, 0, 45], fill: s => { row('tree', s, [{ x: -5, y: 0, z: 0 }, { x: 5, y: 0, z: -4 }, { x: -13, y: 0, z: -30 }, { x: 12, y: 0, z: -40 }, { x: 3, y: 0, z: -60 }]); row('pine', s, [{ x: 0, y: 0, z: -3 }, { x: 10, y: 0, z: -12 }, { x: -9, y: 0, z: -14 }]); } },
  { time: 'night', cam: [0, 2.2, 24, 0, 4.4, 0, 50], fill: s => { const a: Place[] = [], l: Place[] = []; for (let i = 0; i < 9; i++) { a.push({ x: -6.5, y: 0, z: 10 - i * 11 }, { x: 6.5, y: 0, z: 6 - i * 11 }); if (i % 2) l.push({ x: -5, y: 0, z: 5 - i * 11, yaw: Q / 2 }, { x: 5, y: 0, z: 1 - i * 11, yaw: -Q / 2 }); } row('treeLit', s, a); row('lamp', s, l); row('xmasTree', s, [{ x: 0, y: 0, z: -55 }]); for (let i = 0; i < 7; i++) { car(s, (['sedan', 'suv', 'hatch'] as const)[i % 3], -3.6, 4 - i * 7, 0, ['#8c9096', '#23344f', '#7a1420', '#dadcde'][i % 4]); } } },
  { time: 'bluebird', cam: [0, 2.6, 10, 0, 1.1, 0, 45], fill: s => { row('bench', s, [{ x: -5, y: 0, z: 0, yaw: Q }]); row('cafeTable', s, [{ x: -2.6, y: 0, z: .5 }]); row('planter', s, [{ x: -.8, y: 0, z: 0 }]); row('snowman', s, [{ x: .8, y: 0, z: .6, yaw: Q }]); row('mailbox', s, [{ x: 2.1, y: 0, z: 0, yaw: Q }]); row('hydrant', s, [{ x: 3.1, y: 0, z: .8 }]); row('cone', s, [{ x: 3.8, y: 0, z: 1.8 }, { x: -3.8, y: 0, z: 3 }]); row('barrel', s, [{ x: 4.6, y: 0, z: .6 }]); row('present', s, [{ x: -.9, y: 0, z: 2.6 }, { x: -.3, y: 0, z: 2.9, s: .8 }, { x: .4, y: 0, z: 3.4, s: .7 }]); row('flexPost', s, [{ x: 5.4, y: 0, z: 1.6 }]); row('signPost', s, [{ x: -6.6, y: 0, z: -1 }]); row('dumpster', s, [{ x: 7.2, y: 0, z: -1.5, yaw: Q }]); row('barrier', s, [{ x: -3, y: 0, z: -4 }, { x: 0, y: 0, z: -4 }]); row('fence', s, [{ x: 3, y: 0, z: -4 }, { x: 6, y: 0, z: -4 }]); } },
  { time: 'dusk', cam: [6, 3.4, 14, -1, 2.4, -2, 52], fill: s => { row('truss', s, [{ x: 0, y: 0, z: -8 }, { x: 0, y: 0, z: -14 }, { x: 0, y: 0, z: -20 }]); row('buriedCar', s, [{ x: -5, y: 0, z: 4 }, { x: -8, y: 0, z: 3 }]); row('iceHut', s, [{ x: 7, y: 0, z: -4, yaw: Q }, { x: 11, y: 0, z: -6, yaw: Q }]); row('cartCorral', s, [{ x: -10, y: 0, z: -4 }]); row('cart', s, [{ x: -2, y: 0, z: 7, yaw: 2.4 }]); row('railDown', s, [{ x: 2, y: 0, z: 2 }]); row('railFlat', s, [{ x: 4.5, y: 0, z: 3 }]); row('signalMast', s, [{ x: -8, y: 0, z: -10 }]); row('lotLamp', s, [{ x: 12, y: 0, z: -14 }]); row('lamp', s, [{ x: 6.5, y: 0, z: -9, yaw: -Q / 2 }]); } },
  { time: 'bluebird', cam: [-.2, .8, 3.9, 0, .38, 0, 42], fill: s => { pet(s, 'goose', -1.3, .3, 2.2, 'idle'); pet(s, 'goose', -.35, .5, Q * .8, 'run'); pet(s, 'turkey', .75, 0, 2.6, 'flap', 1.02); pet(s, 'dog', 1.65, .9, 1.9, 'walk'); pet(s, 'squirrel', .25, 1.4, 2.2, 'idle'); pet(s, 'rat', -.5, 1.7, 2.0, 'walk'); pet(s, 'goose', -2.1, -.9, 2.6, 'flap', 1.05); } },
  { time: 'bluebird', cam: [5.5, 1.9, -5.2, 0, .8, 0, 40], fill: s => { row('buriedCar', s, [{ x: 0, y: 0, z: 0 }, { x: -4.5, y: 0, z: 1 }]); car(s, 'suv', 4, 5, 0, '#2e4a38'); } },
  { time: 'bluebird', cam: [-9, 2.2, -8.5, -1, 1.5, 0, 38], fill: s => { car(s, 'bus', 1, 2, 0); car(s, 'van', -3.2, 0, 0); } },
  { time: 'dusk', cam: [-4.2, 1.7, -3.6, 0, .8, 0, 38], fill: s => { car(s, 'snowmobile', 0, 0, 0); car(s, 'pickup', 3.6, 2, 0); } },
  { time: 'bluebird', cam: [2, 1.8, 6.2, -1.6, 4.4, 0, 55], fill: s => { row('tree', s, [{ x: -1.5, y: 0, z: 0 }]); row('pine', s, [{ x: 3.4, y: 0, z: -2 }]); row('lamp', s, [{ x: -5, y: 0, z: 1, yaw: Q / 2 }]); } },
  { time: 'bluebird', cam: [-7, 2, -3.5, -1.2, 1.7, -1.2, 36], fill: s => { car(s, 'bus', 0, 0, 0); } },
  { time: 'night', cam: [-2.6, 1.7, 7.5, .3, 3.1, -4, 55], fill: s => { row('treeLit', s, [{ x: 2.6, y: 0, z: 0 }, { x: 2.6, y: 0, z: -11 }, { x: 2.6, y: 0, z: -22 }, { x: -7, y: 0, z: -6 }, { x: -7, y: 0, z: -17 }]); row('lamp', s, [{ x: 3.4, y: 0, z: -6, yaw: -Q / 2 }]); s.add(P.parked('suv', [{ x: .2, y: 0, z: -5 }, { x: .2, y: 0, z: -17, colour: '#7a1420' }])); s.add(P.parked('sedan', [{ x: .2, y: 0, z: -11, colour: '#28456e' }])); row('iceHut', s, [{ x: -5, y: 0, z: -9, yaw: Q * .7 }]); } },
  { time: 'bluebird', cam: [2.4, .75, 2.6, .1, .45, 0, 42], fill: s => { pet(s, 'dog', .4, .3, 2.2, 'idle'); pet(s, 'goose', -.8, .2, 1.9, 'walk'); pet(s, 'turkey', -1.2, -1.4, 1.8, 'walk'); pet(s, 'squirrel', 1.2, 1.1, 2.4, 'idle'); } },
  { time: 'dusk', cam: [0, 4, 150, 0, 2, 60, 62], fill: s => { // the lead's real counts spread over the hill
    const many = (k: StaticKind, n: number, x: number) => { const l: Place[] = []; for (let i = 0; i < n; i++) l.push({ x: (i % 2 ? 1 : -1) * (x + (i * 7 % 5)), y: 0, z: 300 - i * 470 / n, yaw: i % 2 ? -Q / 2 : Q / 2 }); const o = P.scatter(k, l); s.add(o); return o; };
    many('pine', 230, 22); many('treeLit', 85, 7); many('tree', 60, 15); many('buriedCar', 75, 11); many('fence', 65, 30); many('lotLamp', 50, 34); many('lamp', 26, 6); const c = many('cone', 45, 2); for (let i = 0; i < 45; i += 2) hideInstance(c, i, true); hideInstance(c, 2, false); } },
  { time: 'dusk', cam: [0, 1.4, 6, 0, 1, 0, 42], fill: s => { const m = P.coin(8), M = new THREE.Matrix4(); for (let i = 0; i < 8; i++) m.setMatrixAt(i, M.makeRotationY(i * .45).setPosition(-3.5 + i, 1, 0)); s.add(m); } },
];
(window as any).__shot = (i: number) => {
  const S = SHOTS[(only ?? ((globalThis as any).ONLY as number[] | undefined))?.[i] ?? i], s = new THREE.Scene(), k = sky[S.time]; P.setTime(S.time); const e = env(S.time); s.background = e; s.environment = e; s.environmentIntensity = k[5]; s.backgroundIntensity = S.time === 'night' ? .5 : 1; s.fog = new THREE.Fog(k[2], 60, 420);
  const sun = new THREE.DirectionalLight(k[3], k[4]); sun.position.set(-14, 22, 12); if (S.time === 'bluebird' && S.cam[2] < 0) sun.position.z = -14; sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const c = sun.shadow.camera; c.left = c.bottom = -22; c.right = c.top = 22; c.far = 70; sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; s.add(sun);
  const g = new THREE.Mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#dfe6f0', roughness: .9 })); g.receiveShadow = true; s.add(g); S.fill(s);
  const cam = new THREE.PerspectiveCamera(S.cam[6] ?? 45, w / h, .1, 900); cam.position.set(S.cam[0], S.cam[1], S.cam[2]); cam.lookAt(S.cam[3], S.cam[4], S.cam[5]); s.updateMatrixWorld(true); R.render(s, cam); (window as any).__info = [R.info.render.calls, R.info.render.triangles]; console.warn('shot', i, R.info.render.calls, 'calls', R.info.render.triangles, 'tris');
};
propsReady.then(() => { (window as any).__ready = true; }, e => console.error(String(e)));
