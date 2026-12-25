import * as THREE from 'three';
import { Ride, DT, STARTS, type Controls, type Ev } from './ride';
import { buildCourse, type Course } from './course';
import { buildGround, LightMap, groundUniforms, TRACKS, trackY, type Light } from './ground';
import { groundAt, pipeFloor, PIPE, KICKERS, START_Z } from './terrain';
import { Sky } from './sky'; import { Post } from './post'; import { Snowfall, Powder, Groove } from './fx';
import { createRider, createPed, riderReady, type Ped, type Rider } from './rider';
import { createProps, propsReady, hideInstance, type Animal, type Place, type StaticKind, type Vehicle, type VehicleKind } from './props';
import { buildCity } from './city'; import { createEconomy } from './economy'; import { getItem } from './catalog'; import { createAudio } from './audio'; import { createUi } from './ui';
import type { Look, RiderPose, TimeOfDay, TrailVisual } from './types'; import { RUNS, type HudState, type RunId, type SfxName, type Ui, type UiHost } from './ui-types';

type Q = 'high' | 'medium' | 'low';
const W = window as unknown as { __noLoop?: boolean; __shred?: unknown };
const coarse = matchMedia('(pointer: coarse)').matches, cores = navigator.hardwareConcurrency || 4;
const autoQ = (): Q => coarse ? 'medium' : cores >= 6 ? 'high' : 'medium';
const eco = createEconomy(); const st = () => eco.state.settings;
let quality: Q = st().quality === 'auto' ? autoQ() : st().quality as Q;

const gl = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!W.__noLoop });
gl.shadowMap.enabled = quality !== 'low'; gl.shadowMap.type = THREE.PCFShadowMap; gl.domElement.id = 'view'; gl.domElement.setAttribute('aria-label', 'Snowboarding game view'); document.body.prepend(gl.domElement);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(66, 1, 0.12, 2600), audio = createAudio();
const sky = new Sky(scene, gl, quality === 'high' ? 2048 : quality === 'medium' ? 1024 : 0), post = new Post(gl, quality === 'high' ? 4 : quality === 'medium' ? 2 : 0, quality === 'high' ? 6 : 4);
const fall = new Snowfall(quality === 'high' ? 3200 : 1400), powder = new Powder(quality === 'low' ? 420 : 900), groove = new Groove(); scene.add(fall.points, powder.points, groove.mesh);
const warm = new THREE.PointLight(0xffb070, 0, 9, 1.6); scene.add(warm);

let course!: Course, ride!: Ride, rider!: Rider, lm!: LightMap, ui!: Ui, city: ReturnType<typeof buildCity>, props: ReturnType<typeof createProps>, coins: THREE.InstancedMesh, sled: Vehicle; const train: Vehicle[] = [];
interface View { obj: THREE.Object3D; car?: Vehicle; ped?: Ped; animal?: Animal } const views: (View | null)[] = []; const softObj: Partial<Record<StaticKind, THREE.Object3D>> = {};
let mode: 'load' | 'menu' | 'count' | 'play' | 'pause' | 'results' = 'load', run: RunId = 'row', time = 0, acc = 0, countT = 0, endT = 0, slow = 0, shake = 0, hurt = 0, fovV = 66, scale = 1, W0 = 1, H0 = 1, hintT = 0, engine = 0;
const ctl: Controls = { steer: 0, push: 0, jump: false, grab: false, butter: false }, keys = new Set<string>(), evs: Ev[] = [];
const stage = { view: 'hill' as Parameters<UiHost['stage']>[0], look: null as Look | null, rect: [0, 0, 1, 1] as [number, number, number, number], spin: 0, spinV: 0 };

// ---------- sizes and quality ----------
const dprCap = () => Math.min(devicePixelRatio || 1, quality === 'high' ? 1.75 : quality === 'medium' ? 1.5 : 1);
function resize() { W0 = innerWidth; H0 = innerHeight; const d = dprCap() * scale, w = Math.max(2, Math.round(W0 * d)), h = Math.max(2, Math.round(H0 * d)); gl.setPixelRatio(1); gl.setSize(w, h, false); gl.domElement.style.width = W0 + 'px'; gl.domElement.style.height = H0 + 'px'; post.size(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); }
addEventListener('resize', resize);
let slowFrames = 0, fastFrames = 0; function adapt(ms: number) { if (ms > 200) return; if (ms > 24) { slowFrames++; fastFrames = 0; } else if (ms < 15) fastFrames++; else slowFrames = Math.max(0, slowFrames - 1); if (slowFrames > 90 && scale <= 0.5 && sky.sun.castShadow) { sky.sun.castShadow = false; slowFrames = 0; } if (slowFrames > 40 && scale > 0.5) { scale = Math.max(0.5, scale * 0.86); slowFrames = 0; resize(); } if (fastFrames > 700 && scale < 1) { scale = Math.min(1, scale * 1.1); fastFrames = 0; resize(); } }

// ---------- time of day ----------
function setTime(t: TimeOfDay) {
  st().time = t; sky.set(t); const m = sky.mood; groundUniforms.uPool.value = m.pool; groundUniforms.uSpark.value = m.spark; const a = new THREE.Color(m.hemiS).multiplyScalar(0.55 * m.hemiI).add(new THREE.Color(m.sun).multiplyScalar(0.2 * m.sunI)); powder.tint.copy(a); fall.set(m.snow, a.clone().multiplyScalar(1.1)); city?.setTime(t); props?.setTime(t);
}

// ---------- input ----------
const KEYMAP: Record<string, string> = { KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', Space: 'j', KeyE: 'g', KeyJ: 'g', ShiftLeft: 'b', ShiftRight: 'b', KeyK: 'b' };
addEventListener('keydown', e => {
  audio.unlock(); if (mode === 'load' || (e.target as HTMLElement)?.tagName === 'INPUT' || (e.target as HTMLElement)?.tagName === 'TEXTAREA') return; const k = KEYMAP[e.code];
  if (mode === 'play' || mode === 'count') { if (k) { keys.add(k); e.preventDefault(); } if (e.repeat) return; if (e.code === 'KeyR') host.retry(); if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); e.stopImmediatePropagation(); host.pause(); } }
  if (e.code === 'KeyM' && !e.repeat && mode !== 'menu') host.skipTrack();
}, true);
addEventListener('keyup', e => { const k = KEYMAP[e.code]; if (k) keys.delete(k); }); addEventListener('blur', () => { keys.clear(); if (mode === 'play') host.pause(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play') host.pause(); }); addEventListener('pointerdown', () => audio.unlock(), true);
let padStart = false; function readInput() {
  const t = ui.touch; let x = (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0), y = (keys.has('u') ? 1 : 0) - (keys.has('d') ? 1 : 0), j = keys.has('j'), g = keys.has('g'), b = keys.has('b');
  if (t.active) { x = x || Math.sign(t.x) * Math.pow(Math.abs(t.x), 1.3); y = y || (Math.abs(t.y) > 0.45 ? t.y : 0); j ||= t.jump; g ||= t.grab; if (t.grab && ride.mode === 'ground') b = true; }
  const p = navigator.getGamepads?.()?.find(q => q?.connected); if (p) { const dz = (v: number) => Math.abs(v) < 0.16 ? 0 : v; x = x || dz(p.axes[0]); y = y || -dz(p.axes[1]); j ||= p.buttons[0]?.pressed; g ||= p.buttons[2]?.pressed || p.buttons[5]?.pressed; b ||= p.buttons[1]?.pressed; const s = !!p.buttons[9]?.pressed; if (s && !padStart && mode === 'play') host.pause(); padStart = s; }
  ctl.steer = Math.max(-1, Math.min(1, x)); ctl.push = Math.max(-1, Math.min(1, y)); ctl.jump = !!j; ctl.grab = !!g; ctl.butter = !!b;
}
let drag = 0; gl.domElement.addEventListener('pointerdown', e => { if (mode === 'menu') { drag = e.clientX || 1; gl.domElement.setPointerCapture(e.pointerId); } }); gl.domElement.addEventListener('pointermove', e => { if (drag) { stage.spin += (e.clientX - drag) * 0.011; stage.spinV = 0; drag = e.clientX || 1; } }); for (const k of ['pointerup', 'pointercancel']) gl.domElement.addEventListener(k, () => { drag = 0; });

// ---------- the menus' view of the game ----------
const playSfx = (n: SfxName, v = 1) => audio.sfx(n, v);
let shown = ''; const ensureMusic = () => { if (!audio.current && eco.state.playlist.length) audio.next(eco.state.playlist, st().shuffle); shown = ''; };
function begin(r: RunId, count: boolean) {
  run = r; ride.reset(r); for (const k in softObj) { const n = course.places[k as StaticKind]!.length; for (let i = 0; i < n; i++) hideInstance(softObj[k as StaticKind]!, i, false); } falling.length = 0; course.update(time, 0, ride.x, ride.z, 0); groove.clear(); rider.setLook(eco.state.look, getItem); drawCoins(); acc = 0; slow = 0; hurt = 0; endT = 0; camInit = false; keys.clear(); hintT = 0;
  cam.clearViewOffset(); resK = 0; cam.fov = 66; ui.showHud(r); mode = count ? 'count' : 'play'; countT = count ? 2.4 : 0; lastCount = 9; if (!count) playSfx('go'); ensureMusic();
}
const host: UiHost = {
  economy: eco, play: r => begin(r, true), retry: () => begin(run, false), resume: () => { if (mode === 'pause') { mode = 'play'; ui.showHud(run); keys.clear(); } },
  pause: () => { if (mode === 'play' || mode === 'count') { mode = 'pause'; ui.showPause(); } }, quit: () => { mode = 'menu'; ride.reset('row'); ui.showMenu(); },
  stage: (view, look, rect) => { stage.view = view; stage.rect = rect; stage.look = look; if (rider) rider.setLook(look || eco.state.look, getItem); if (view === 'board') stage.spin = 0; },
  setTime: t => { setTime(t); eco.save(); }, setQuality: q => { st().quality = q; eco.save(); quality = q === 'auto' ? autoQ() : q; gl.shadowMap.enabled = quality !== 'low'; sky.sun.castShadow = quality !== 'low'; scene.traverse(o => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m && !Array.isArray(m)) m.needsUpdate = true; }); scale = 1; resize(); },
  setVolumes: (m, s) => { st().music = m; st().sfx = s; audio.volumes(m, s); eco.save(); }, playTrack: id => { audio.unlock(); audio.play(id); }, nowPlaying: () => audio.current, skipTrack: () => { shown = audio.next(eco.state.playlist, st().shuffle); if (shown) ui.nowPlaying(shown); }, sfx: (n, v) => playSfx(n as SfxName, v),
};

// ---------- drawing the rider ----------
const pose: RiderPose = { state: 'idle', time: 0, speed: 0, crouch: 0, edge: 0, brake: 0, grab: null, grabT: 0, spin: 0, flip: 0, impact: 0, switchStance: false, tow: null, fallT: 0, look: 0 };
const V = () => new THREE.Vector3(), up = V(), fw = V(), rt = V(), bk = V(), v1 = V(), v2 = V(), v3 = V(), hands: [THREE.Vector3, THREE.Vector3] = [V(), V()], M = new THREE.Matrix4(), q1 = new THREE.Quaternion(), qb = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), handle = V(), qs = new THREE.Quaternion(); let board = 0, lastSwitch = false;
function placeRider(dt: number) {
  const r = ride, sw = r.switchStance ? 1 : 0; up.set(r.nx, r.ny, r.nz).normalize(); const a = r.yaw;
  if (r.inPipe) { const s = r.a < 0 ? -1 : 1, ang = Math.min(PIPE.lipAngle, Math.max(0, (Math.abs(r.a) - PIPE.flat) / PIPE.radius)) * s, g = (pipeFloor(r.z + 1) - pipeFloor(r.z - 1)) / 2; v1.set(Math.cos(ang), Math.sin(ang), 0); v2.set(0, -g, -1).normalize(); up.set(-Math.sin(ang), Math.cos(ang), 0); fw.copy(v2).multiplyScalar(Math.cos(a)).addScaledVector(v1, Math.sin(a)); }
  else fw.set(Math.sin(a), 0, -Math.cos(a));
  fw.addScaledVector(up, -fw.dot(up)).normalize(); rt.crossVectors(fw, up); bk.copy(fw).negate(); M.makeBasis(rt, up, bk); qb.setFromRotationMatrix(M); if (r.mode === 'air' || r.mode === 'rail') qs.slerp(qb, 1 - Math.exp(-dt * 7)); else qs.slerp(qb, 1 - Math.exp(-dt * 22)); if (!camInit) qs.copy(qb);
  const flying = r.mode === 'air' || r.mode === 'pipeAir', bt = -1.3 * r.brake * (sw ? -1 : 1) + r.boardOff; board += (bt - board) * Math.min(1, dt * 14); if (lastSwitch !== r.switchStance) { lastSwitch = r.switchStance; board = bt; }
  const o = rider.object; o.quaternion.copy(qs); const roll = r.mode === 'ground' || r.mode === 'pipe' ? -r.edge * 0.24 : 0; if (roll) o.quaternion.multiply(q1.setFromAxisAngle(Z, roll)); if (r.flip) o.quaternion.multiply(q1.setFromAxisAngle(X, -r.flip)); o.quaternion.multiply(q1.setFromAxisAngle(Y, -(r.spin + board + sw * Math.PI)));
  v1.set(0, 0.95, 0); v2.copy(v1).applyQuaternion(o.quaternion); v3.copy(v1).applyQuaternion(qs); const k = flying ? 1 : 0; o.position.set(r.x, r.y + 0.03 + (r.mode === 'rail' ? 0.02 : 0), r.z).addScaledVector(v3, k).addScaledVector(v2, -k);
  pose.state = r.mode === 'fall' ? 'fall' : flying ? 'air' : r.mode === 'rail' ? 'grind' : r.mode === 'done' ? (r.doneT > 0.8 ? 'cheer' : 'ride') : 'ride'; pose.time = time; pose.speed = r.speed; pose.crouch = Math.min(1, Math.max(r.charge, r.tuck * 0.55, r.inPipe && !flying ? Math.abs(r.nx) * 0.3 : 0)); pose.edge = r.edge * (sw ? -1 : 1); pose.brake = r.brake; pose.grab = r.grab; pose.grabT = r.grabT; pose.spin = r.spinV; pose.flip = r.flipV; pose.impact = r.impact; pose.switchStance = r.switchStance; pose.fallT = r.fallT; pose.look = Math.max(-1, Math.min(1, ctl.steer * 0.6));
  if (r.sled.on && r.mode !== 'fall') { const s = r.sled; v1.set(s.x - Math.sin(s.yaw) * 1.7, groundAt(s.x, s.z) + 0.6, s.z + Math.cos(s.yaw) * 1.7); v2.set(r.x, r.y + 1.12, r.z); v3.copy(v1).sub(v2).normalize(); handle.copy(v2).addScaledVector(v3, 0.72); pose.tow = handle; drawRope(v1, handle, r.tension); } else { pose.tow = null; rope.visible = false; }
  o.visible = r.inv <= 0 || r.mode === 'fall' || Math.floor(time * 14) % 2 === 0 || r.inv > 9; rider.update(pose, dt); const p = lm.at(r.x, r.z); warm.position.set(r.x + 1.1, r.y + 2.7, r.z + 2); warm.intensity = sky.mood.pool * (2.4 + p * 6);
}
const rope = (() => { const n = 18, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); const idx: number[] = []; for (let i = 0; i < n - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); g.setIndex(idx); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xff7a1a, side: THREE.DoubleSide })); m.frustumCulled = false; m.visible = false; scene.add(m); return m; })();
function drawRope(a: THREE.Vector3, b: THREE.Vector3, tension: number) { rope.visible = true; const p = rope.geometry.attributes.position as THREE.BufferAttribute, sag = (1 - tension) * 0.7; for (let i = 0; i < 18; i++) { const t = i / 17, x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t - Math.sin(Math.PI * t) * sag, z = a.z + (b.z - a.z) * t, w = 0.028 - 0.01 * tension; p.setXYZ(i * 2, x, y + w, z); p.setXYZ(i * 2 + 1, x, y - w, z); } p.needsUpdate = true; }

// ---------- camera ----------
let camInit = false, resK = 0; const cp = V(), ct = V(), want = V(), look = V(); let camYaw = 0;
function chase(dt: number) {
  const r = ride, sp = r.speed; let dist = 4.5 + sp * 0.05, h = 1.85 + sp * 0.018; const air = r.mode === 'air' || r.mode === 'pipeAir' ? Math.min(1, r.airT * 1.4) : 0; dist += air * 1.6;
  if (r.inPipe) { const f = pipeFloor(r.z), hy = r.y - f; want.set(PIPE.x + (r.x - PIPE.x) * 0.42, f + 2.3 + hy * 0.62, r.z + 8.2); look.set(PIPE.x + (r.x - PIPE.x) * 0.86, r.y + 0.75, r.z - 2.5); }
  else { const tr = r.sled.on ? r.sled.yaw * 1 : r.yaw * 0.55; let d = tr - camYaw; d = Math.atan2(Math.sin(d), Math.cos(d)); camYaw = camInit ? camYaw + d * Math.min(1, dt * 3.2) : tr; const sx = Math.sin(camYaw), cz = Math.cos(camYaw);
    want.set(r.x - sx * dist, r.y + h, r.z + cz * dist); want.y = Math.max(want.y, groundAt(want.x, want.z) + 1.15); if (r.mode === 'air') want.y -= Math.min(0.9, air * 0.8); look.set(r.x + sx * 4.5, r.y + 0.95 - Math.min(1.6, sp * 0.05), r.z - cz * 4.5); }
  // after the finish the camera swings round to your face and leaves room for the score sheet
  const done = r.mode === 'done' ? Math.min(1, r.doneT / 2.4) : 0; if (done > 0) { const e = done * done * (3 - 2 * done), a = r.yaw + e * 2.5 + time * 0.05 * e, d2 = dist * (1 - e) + 4.6 * e; want.set(r.x - Math.sin(a) * d2, r.y + 1.5 + (1 - e), r.z + Math.cos(a) * d2); want.y = Math.max(want.y, groundAt(want.x, want.z) + 0.6); look.set(r.x, r.y + 1.0, r.z); }
  const tgt = mode === 'results' ? 1 : 0; resK += (tgt - resK) * Math.min(1, dt * 4); if (resK > 0.004) { const w = gl.domElement.width, h = gl.domElement.height, tall = w < h; cam.setViewOffset(w, h, tall ? 0 : -w * 0.22 * resK, tall ? h * 0.3 * resK : 0, w, h); } else if (cam.view?.enabled) cam.clearViewOffset();
  if (!camInit) { cp.copy(want); ct.copy(look); camInit = true; }
  // stiff along the line, soft in height, so jumps read
  const k = 1 - Math.exp(-dt * 11), ky = 1 - Math.exp(-dt * (r.mode === 'air' ? 5 : 9)); cp.x += (want.x - cp.x) * k; cp.z += (want.z - cp.z) * (1 - Math.exp(-dt * 16)); cp.y += (want.y - cp.y) * ky; ct.x += (look.x - ct.x) * k; ct.z += (look.z - ct.z) * (1 - Math.exp(-dt * 18)); ct.y += (look.y - ct.y) * (1 - Math.exp(-dt * 8));
  if (!r.inPipe) { cp.y = Math.max(cp.y, groundAt(cp.x, cp.z) + 0.9); for (const b of course.scene.boxes) if (cp.x > b.x0 - 0.4 && cp.x < b.x1 + 0.4 && cp.z > b.z0 - 0.4 && cp.z < b.z1 + 0.4 && cp.y < b.y1) { const l = cp.x - b.x0, q = b.x1 - cp.x; if (Math.min(l, q) < 6) cp.x = l < q ? b.x0 - 0.45 : b.x1 + 0.45; else cp.y = b.y1 + 1; } }
  shake = Math.max(0, shake - dt * 2.6); const s = shake * shake * 0.22 + Math.min(0.016, sp * sp * 0.00002); cam.position.set(cp.x + (Math.random() - 0.5) * s, cp.y + (Math.random() - 0.5) * s, cp.z); cam.up.set(0, 1, 0); cam.lookAt(ct); cam.rotateZ(-(r.inPipe ? 0 : r.edge * 0.035));
  const portrait = cam.aspect < 0.8, f = (portrait ? 76 : 60) + Math.min(24, Math.max(0, sp - 8) * 1.35) + air * 3; fovV += (f - fovV) * Math.min(1, dt * 3); cam.fov = fovV; cam.updateProjectionMatrix();
}
const MENU = { x: 0, z: START_Z - 10 };
function menuCam(dt: number) {
  stage.spinV += ((drag ? 0 : 0.0) - stage.spinV) * dt; const [rx, ry, rw, rh] = stage.rect, o = rider.object, gy = groundAt(MENU.x, MENU.z), v = stage.view; const baseYaw = v === 'board' ? 0.35 : v === 'head' ? Math.PI / 2 - 0.5 : Math.PI / 2 - 0.35; o.visible = v !== 'hill'; o.position.set(MENU.x, gy + 0.03, MENU.z); o.quaternion.setFromAxisAngle(X, 0.13); o.quaternion.multiply(q1.setFromAxisAngle(Y, -(baseYaw + stage.spin + Math.sin(time * 0.35) * 0.12)));
  Object.assign(pose, { state: 'idle', time, speed: 0, crouch: 0, edge: 0, brake: 0, grab: null, grabT: 0, spin: 0, flip: 0, impact: 0, switchStance: false, tow: null, look: Math.sin(time * 0.3) * 0.3 }); rope.visible = false; rider.update(pose, dt); warm.position.set(MENU.x + 2.4, gy + 2.8, MENU.z + 2.8); warm.intensity = sky.mood.pool * 9;
  const tall = v === 'head' ? 0.75 : v === 'body' ? 1.7 : v === 'board' ? 1.9 : v === 'full' ? 2.25 : 2.6, cy = v === 'head' ? 1.55 : v === 'body' ? 1.15 : v === 'board' ? 0.35 : 0.95, fov = 34; const fitH = tall / Math.max(0.2, rh * 0.86), fitW = (v === 'board' ? 1.9 : tall * 0.62) / Math.max(0.15, rw * 0.92 * W0 / H0), dist = Math.max(fitH, fitW) / (2 * Math.tan(fov * Math.PI / 360)), el = v === 'board' ? 0.75 : 0.1;
  want.set(MENU.x, gy + cy + Math.sin(el) * dist, MENU.z + Math.cos(el) * dist); want.y = Math.max(want.y, groundAt(want.x, want.z) + 0.35); look.set(MENU.x, gy + cy, MENU.z); if (!camInit) { cp.copy(want); ct.copy(look); camInit = true; } const k = 1 - Math.exp(-dt * 5); cp.lerp(want, k); ct.lerp(look, k); cam.fov = fov; fovV = 66; cam.position.copy(cp); cam.up.set(0, 1, 0); cam.lookAt(ct); const w = gl.domElement.width, h = gl.domElement.height; offX += ((0.5 - (rx + rw / 2)) * w - offX) * k; offY += ((0.5 - (ry + rh / 2)) * h - offY) * k; cam.setViewOffset(w, h, offX, offY, w, h);
}
let offX = 0, offY = 0;

// ---------- world dressing ----------
const mtx = new THREE.Matrix4(), mq = new THREE.Quaternion(), mp = V(), ms = V();
function drawCoins() { const l = course.scene.coins, a = time * 3, cx = mode === 'menu' ? MENU.x : ride.x, cz = mode === 'menu' ? MENU.z : ride.z, far = quality === 'high' ? 170 : 110, max = coins.instanceMatrix.count; let n = 0; for (let i = 0; i < l.length && n < max; i++) { const c = l[i], dz = c.z - cz, dx = c.x - cx; if (c.got || dz > 26 && run !== 'mystic' || dz > far || dz < -far || dx > far || dx < -far) continue; ms.setScalar(1); mq.setFromAxisAngle(Y, a + i * 0.35); mp.set(c.x, c.y + Math.sin(a * 0.8 + i * 0.5) * 0.07, c.z); coins.setMatrixAt(n++, mtx.compose(mp, mq, ms)); } coins.count = n; coins.instanceMatrix.needsUpdate = true; }
interface Falling { obj: THREE.Object3D; t: number } const falling: Falling[] = [];
function dress(dt: number) {
  const cx = cam.position.x, cz = cam.position.z, far = quality === 'high' ? 190 : quality === 'medium' ? 140 : 100;
  for (let i = 0; i < course.movers.length; i++) {
    const v = views[i], d = course.movers[i]; if (!v) continue; const m = d.m, D = Math.hypot(m.x - cx, m.z - cz), lim = v.car ? far : v.ped ? far * 0.62 : far * 0.42, vis = D < lim && !(v.animal && !m.on); v.obj.visible = vis; if (!vis) continue; v.obj.position.set(m.x, m.y, m.z); v.obj.rotation.set(d.pitch, -m.yaw, 0, 'YXZ');
    if (v.car) { v.obj.scale.setScalar(Math.max(0.01, d.scale)); v.car.update(d.sp, time, dt); } else if (v.ped) v.ped.update(d.state === 'cheer' || d.state === 'startled' || d.state === 'stand' ? d.state : 'walk', d.sp, time + i, dt); else if (v.animal) v.animal.update(d.state === 'flap' || d.state === 'run' || d.state === 'walk' ? d.state : 'idle', d.sp, time + i * 0.37, dt);
  }
  const s = ride.sled, on = ride.run === 'mystic' && mode !== 'menu'; sled.object.visible = on; if (on) { sled.object.position.set(s.x, groundAt(s.x, s.z), s.z); sled.object.rotation.set(0, -s.yaw, 0); sled.update(s.v, time, dt); if (s.v > 3 && mode === 'play') for (const o of [-0.4, 0.4]) powder.emit(s.x - Math.sin(s.yaw) * 1.5 + Math.cos(s.yaw) * o, 0.15, s.z + Math.cos(s.yaw) * 1.5 + Math.sin(s.yaw) * o, -Math.sin(s.yaw) * 3 + Math.random() - 0.5, 1.5 + Math.random() * 1.5, Math.cos(s.yaw) * 3 + Math.random() - 0.5, 0.5, 0.7, 0.3); }
  const T = 1150, tz = 660 - (time * 17) % T; for (let i = 0; i < train.length; i++) { const z = tz + i * 20.4, o = train[i].object, vis = z > -390 && z < 630; o.visible = vis; if (!vis) continue; const a = trackY(z - 7), b = trackY(z + 7); o.position.set(TRACKS[0], (a + b) / 2 + 0.28, z); o.rotation.set(-Math.atan2(b - a, 14), 0, 0); train[i].update(17, time, dt); }
}
/** One missing model should never stop the game from loading. */
const safe = <T,>(f: () => T): T | null => { try { return f(); } catch (e) { console.error(e); return null; } };
function loadWorld() {
  city = buildCity(quality); course = buildCourse(city.colliders); ride = new Ride(course.scene); scene.add(city.object); scene.add(buildGround(quality, course.scene.boxes));
  const P = course.places, L: Light[] = [], T: { x: number; z: number; r: number }[] = []; for (const p of P.treeLit || []) { L.push({ x: p.x, z: p.z, r: 3.2, i: 0.85 }); T.push({ x: p.x, z: p.z, r: 0.7 }); } for (const p of P.lamp || []) L.push({ x: p.x * 0.92, z: p.z, r: 4, i: 1 }); for (const p of P.lotLamp || []) L.push({ x: p.x, z: p.z, r: 7, i: 0.8 }); for (const p of P.xmasTree || []) L.push({ x: p.x, z: p.z, r: 7, i: 1.4 }); for (const p of P.buriedCar || []) T.push({ x: p.x, z: p.z, r: 1.6 }); for (const p of P.pine || []) T.push({ x: p.x, z: p.z, r: 1.5 });
  lm = new LightMap(L, course.scene.boxes, T); groundUniforms.uMap.value = lm.tex;
  props = createProps(quality); for (const p of P.buriedCar || []) { const g = Math.atan((groundAt(p.x, p.z + 2) - groundAt(p.x, p.z - 2)) / 4), w = p.yaw || 0; p.tilt = [-g * Math.cos(w), g * Math.sin(w)]; } for (const k in P) { const o = safe(() => props.scatter(k as StaticKind, P[k as StaticKind]!)); if (!o) continue; scene.add(o); if (['cone', 'barrel', 'cart', 'snowman', 'present'].includes(k)) softObj[k as StaticKind] = o; }
  coins = props.coin(900); coins.count = 0; coins.castShadow = false; coins.frustumCulled = false; scene.add(coins);
  const lots: Partial<Record<VehicleKind, Place[]>> = {}, tiltAt = (x: number, z: number, yaw: number): [number, number] => { const g = Math.atan((groundAt(x, z + 2) - groundAt(x, z - 2)) / 4); return [-g * Math.cos(yaw), g * Math.sin(yaw)]; };
  for (const d of course.movers) if (d.path === 'still' && d.look.v) (lots[d.look.v] ||= []).push({ x: d.m.x, y: d.m.y, z: d.m.z, yaw: d.m.yaw, colour: d.look.colour, tilt: tiltAt(d.m.x, d.m.z, d.m.yaw) }); for (const k in lots) scene.add(props.parked(k as VehicleKind, lots[k as VehicleKind]!));
  for (const d of course.movers) { let v: View | null = null; const l = d.look; if (l.v && d.path === 'still') { /* instanced above */ } else if (l.v) { const c = props.vehicle(l.v, l.colour); v = { obj: c.object, car: c }; } else if (l.ped !== undefined) { const c = createPed(l.ped); v = { obj: c.object, ped: c }; } else if (l.a) { const c = safe(() => props.animal(l.a!)); if (c) v = { obj: c.object, animal: c }; } views.push(v); if (v) { v.obj.visible = false; scene.add(v.obj); } }
  sled = props.vehicle('snowmobile'); scene.add(sled.object); for (let i = 0; i < 5; i++) { const t = props.vehicle('trainCar'); train.push(t); scene.add(t.object); }
  finishArch(); rider = createRider(); scene.add(rider.object); rider.object.traverse(o => { o.castShadow = true; });
}
/** The banner you ride under, on the ice and at the foot of the pipe. */
function finishArch() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 128; const g = c.getContext('2d')!; g.fillStyle = '#14171c'; g.fillRect(0, 0, 1024, 128); g.fillStyle = '#ed8b00'; g.fillRect(0, 0, 1024, 14); g.fillStyle = '#fff'; g.font = '700 76px "Helvetica Neue", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('MYSTIC RIVER   FINISH', 512, 74); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const m = new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.55 }), leg = new THREE.MeshStandardMaterial({ color: 0x20242b, roughness: 0.6, metalness: 0.5 });
  for (const [x, z, w] of [[0, -200, 13], [-140, -200, 13], [PIPE.x, PIPE.z1 - 6, 15]]) { const y = x === PIPE.x ? pipeFloor(z) : groundAt(x, z), b = new THREE.Mesh(new THREE.BoxGeometry(w, w / 8, 0.25), m); b.position.set(x, y + 5.4, z); scene.add(b); for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.35, 6.4, 0.35), leg); l.position.set(x + s * w / 2, y + 3, z); l.castShadow = true; scene.add(l); if (x !== PIPE.x) course.scene.posts.push({ x: x + s * w / 2, z, r: 0.25, y, h: 6 }); } }
}

// ---------- what happens when things happen ----------
const col = new THREE.Color(); function trail(dt: number) {
  const it = getItem(eco.state.look.trail)?.visual as TrailVisual | undefined, r = ride; if (!it || r.mode === 'fall' || r.speed < 5) return; const n = it.style === 'powder' ? 0 : r.mode === 'air' || r.mode === 'pipeAir' ? 2 : r.mode === 'rail' ? 2 : 1; for (let i = 0; i < n; i++) { if (Math.random() > dt * 60) continue; col.set(it.colors[Math.floor(Math.random() * it.colors.length)]); const glow = it.style !== 'confetti' && it.style !== 'bubbles', gr = it.style === 'embers' || it.style === 'bubbles' ? -0.8 : it.style === 'aurora' || it.style === 'hearts' ? 0.2 : 3; powder.emit(r.x + (Math.random() - 0.5) * 0.7, r.y + 0.15 + Math.random() * 0.2, r.z + (Math.random() - 0.5) * 0.7, (Math.random() - 0.5) * 1.6, Math.random() * 1.6, (Math.random() - 0.5) * 1.6, it.style === 'aurora' ? 0.6 : 0.16, 0.9 + Math.random() * 0.6, 0.8, col, glow, gr); }
}
function spray(dt: number) {
  const r = ride; if (r.mode !== 'ground' && r.mode !== 'pipe') { groove.lift(); return; } const sp = r.speed, e = r.edge, c = Math.cos(r.yaw), s = Math.sin(r.yaw), want = (Math.abs(e) * sp * 0.16 + r.brake * sp * 0.5 + sp * 0.03 + r.butter * 1.5) * dt * 60 * (quality === 'low' ? 0.5 : 1); let n = Math.floor(want + Math.random());
  v1.set(1, 0, 0).applyQuaternion(rider.object.quaternion); v2.set(0, 0, 1).applyQuaternion(qs); const vx = r.inPipe ? 0 : r.vx, vz = r.inPipe ? -r.vd : r.vz; while (n-- > 0) { const side = r.brake > 0.4 ? 0 : -Math.sign(e), l = Math.random() * 1.3 - 0.2, k = 0.6 + Math.random(); powder.emit(r.x + v2.x * l + c * side * 0.12, r.y + v2.y * l + 0.05, r.z + v2.z * l + s * side * 0.12, vx * 0.42 + c * side * (1.5 + Math.abs(e) * 5) * k + (Math.random() - 0.5) * 1.6, (0.6 + Math.abs(e) * 3.2 + r.brake * 3.5) * k, vz * 0.42 + s * side * (1.5 + Math.abs(e) * 5) * k + (Math.random() - 0.5) * 1.6, 0.16 + Math.random() * 0.34, 0.45 + Math.random() * 0.6, 0.32); }
  groove.add(r.x, r.y, r.z, v1.x, v1.y, v1.z, 0.12 - Math.abs(e) * 0.05 + r.brake * 0.5 + Math.abs(Math.sin(r.boardOff)) * 0.6, 0.3 + Math.abs(e) * 0.22);
}
const NICE: Record<string, SfxName> = { goose: 'goose', turkey: 'turkey', dog: 'dog', ped: 'yelp', plow: 'honk', car: 'honk' };
function react(list: Ev[]) {
  const r = ride; for (const e of list) switch (e.t) {
    case 'jump': playSfx('jump', Math.min(1, e.v / 9)); powder.burst(r.x, r.y, r.z, 10, 2, 0.4); break;
    case 'land': playSfx(e.v > 11 ? 'landHard' : 'land', Math.min(1, e.v / 12)); shake = Math.min(1, 0.25 + e.v / 22); powder.burst(r.x, r.y, r.z, Math.min(46, 8 + e.v * 3), 1.5 + e.v * 0.26, 0.5); if (e.name === 'sketchy') ui.call('Sketchy', 'info'); break;
    case 'lip': break;
    case 'bail': playSfx('bail'); shake = 1; hurt = 1; slow = 0.35; powder.burst(r.x, r.y, r.z, 60, 5, 0.6); ui.call(e.name || 'Wipeout', 'bail', r.sled.on ? 'Sully is waiting' : 'Clean bonus lost'); break;
    case 'railOn': playSfx('railOn'); shake = 0.3; break; case 'railOff': playSfx('railOff'); break;
    case 'near': playSfx('near'); playSfx(NICE[e.name || ''] || 'whoosh', 0.7); break;
    case 'coin': playSfx(e.v > 0 ? 'coinRun' : 'coin', e.v); for (let i = 0; i < 6; i++) powder.emit(e.x!, r.y + 1, e.z!, r.vx * 0.5 + (Math.random() - 0.5) * 5, 1 + Math.random() * 3, r.vz * 0.5 + (Math.random() - 0.5) * 5, 0.07, 0.5, 0.9, col.set('#ffd27a'), true); break;
    case 'bank': if (e.v >= 300) { ui.call('+' + e.v.toLocaleString('en-US'), e.v >= 6000 ? 'huge' : 'land', e.v >= 12000 ? 'Unreal combo' : e.v >= 6000 ? 'Massive combo' : 'Combo banked'); playSfx(e.v >= 6000 ? 'crowd' : 'bank'); } break;
    case 'trick': if (e.v >= 150) { playSfx('combo', Math.min(12, r.mult)); if (e.v >= 2500) ui.call(e.name!, 'huge', e.v.toLocaleString('en-US')); } break;
    case 'hop': playSfx('bungee'); shake = 0.6; ui.call(e.name === 'plow' ? 'Off the plow!' : 'Off the roof!', 'near'); break;
    case 'smash': playSfx(NICE[e.name || ''] || 'crash', 0.8); powder.burst(e.x!, r.y, e.z!, 26, 4, 0.4); if (e.id !== undefined && e.id >= 0 && softObj[e.name as StaticKind]) hideInstance(softObj[e.name as StaticKind]!, e.id, true); break;
    case 'splash': playSfx('crash'); powder.burst(e.x!, 0, e.z!, 70, 5, 0.5, col.set('#9fc6de')); break;
    case 'finish': playSfx('crowd'); playSfx('bell'); ui.call(r.falls ? 'Finished' : 'Clean run!', 'huge', r.score.toLocaleString('en-US')); for (let i = 0; i < 90; i++) powder.emit(r.x + (Math.random() - 0.5) * 9, r.y + 4 + Math.random() * 2, r.z - 4 + (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 3, Math.random() * 3, (Math.random() - 0.5) * 3, 0.16, 2.4, 0.95, col.setHSL(Math.random(), 0.85, 0.55), false, 1.4); break;
    case 'respawn': groove.lift(); camInit = false; break;
  }
}
const hud: HudState = { run: 'row', score: 0, pending: 0, mult: 1, comboNames: [], comboLeft: 0, speed: 0, time: 0, coins: 0, progress: 0, clean: true, charge: 0, air: 0, tension: -1, hint: '' };
const HINT = () => ui.touch.active || coarse ? ['Left thumb steers. Push up to go faster.', 'Hold Jump, let go at the lip.', 'In the air: stick spins and flips, Grab scores.'] : ['A and D steer. W tucks, S brakes.', 'Hold Space, let go at the lip.', 'In the air: A and D spin, W and S flip, E grabs.'];
function drawHud() { const r = ride; hud.run = run; hud.score = r.score; hud.pending = r.pending; hud.mult = r.multiplier; hud.comboNames = r.names; hud.comboLeft = Math.min(1, r.comboT / 2.6); hud.speed = r.speed * 2.237; hud.time = r.time; hud.coins = r.coins; hud.progress = r.progress; hud.clean = r.falls === 0; hud.charge = r.charge; hud.air = r.mode === 'air' || r.mode === 'pipeAir' ? r.airT : 0; hud.tension = r.sled.on ? r.tension : -1; hud.hint = eco.state.runs < 3 && hintT < 16 ? HINT()[Math.min(2, Math.floor(hintT / 5.4))] : ''; ui.hud(hud); }

// ---------- the loop ----------
let last = 0, lastCount = 9; const sfxRide = { speed: 0, edge: 0, air: false, grind: false, pipe: false, brake: 0, tow: false, paused: true };
function tick(dt: number) {
  time += dt; const playing = mode === 'play' || mode === 'results';
  if (mode === 'count') { countT -= dt; const n = Math.ceil(countT / 0.6 - 1); if (n !== lastCount && n >= 0) { lastCount = n; ui.countdown(n); playSfx(n ? 'count' : 'go'); } if (countT <= 0.6) mode = 'play'; }
  if (playing) {
    readInput(); if (mode === 'results') { ctl.steer = ctl.push = 0; ctl.jump = ctl.grab = ctl.butter = false; } slow = Math.max(0, slow - dt); hurt = Math.max(0, hurt - dt * 0.9); const sdt = dt * (slow > 0 ? 0.35 : 1); acc = Math.min(acc + sdt, 0.075); hintT += dt; course.update(time, sdt, ride.x, ride.z, ride.speed); evs.length = 0; while (acc >= DT) { ride.step(ctl, evs); acc -= DT; } react(evs);
    if (ride.mode === 'done' && mode === 'play') { endT += dt; if (endT > 2.1) { const res = ride.result(), rw = eco.finishRun(res); mode = 'results'; ui.showResults(res, rw); } }
  } else if (mode === 'menu') course.update(time, dt, 0, START_Z, 0);
  if (mode === 'menu') menuCam(dt); else if (mode !== 'pause') { placeRider(dt); if (mode !== 'count') { spray(dt); trail(dt); } chase(dt); }
  const rx = mode === 'menu' ? MENU.x : ride.x, rz = mode === 'menu' ? MENU.z : ride.z; sky.follow(rx, mode === 'menu' ? groundAt(rx, rz) : ride.y, rz - 14, time); if (mode !== 'pause') { dress(dt); drawCoins(); const px = gl.domElement.height / (2 * Math.tan(cam.fov * Math.PI / 360)); powder.update(dt, px); fall.update(cam.position, time, px); city.update(time, cam.position); }
  const r = ride; Object.assign(sfxRide, { speed: r.speed, edge: r.edge, air: r.mode === 'air' || r.mode === 'pipeAir', grind: r.mode === 'rail', pipe: r.inPipe, brake: r.brake, tow: r.sled.on, paused: mode !== 'play' || r.mode === 'fall' }); audio.ride(sfxRide); let pd = 999; for (const d of course.movers) if (d.m.kind === 'plow') pd = Math.min(pd, Math.hypot(d.m.x - r.x, d.m.z - r.z)); audio.plow(mode === 'play' ? pd : 999); engine = pd;
  if (mode === 'play' || mode === 'count') { drawHud(); if (audio.current && audio.current !== shown) { shown = audio.current; ui.nowPlaying(shown); } }
}
function render() { const m = sky.mood, sp = mode === 'play' && !ride.inPipe ? Math.max(0, Math.min(1, (ride.speed - 13) / 17)) : 0; if (!post.ok) { gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = m.expo * 1.25; gl.setRenderTarget(null); gl.render(scene, cam); } else { gl.toneMapping = THREE.NoToneMapping; post.render(scene, cam, { bloom: m.bloom * (1 + audio.energy() * 0.25), expo: m.expo, speed: quality === 'high' ? sp : 0, time, hurt: hurt * 0.8, tint: m.tint }); } }
function frame(t: number) { requestAnimationFrame(frame); const ms = t - last; last = t; tick(Math.min(0.06, Math.max(0.001, ms / 1000))); render(); if (mode === 'play') adapt(ms); }

(async () => {
  ui = createUi(host); const step = async (p: number, s: string) => { ui.showLoading(p, s); await new Promise(r => W.__noLoop ? r(0) : requestAnimationFrame(() => setTimeout(r, 0))); };
  resize(); await step(0.08, 'Waking Sully up'); await Promise.all([riderReady, propsReady]); await step(0.4, 'Plowing Grand Union, badly'); loadWorld(); await step(0.85, 'Stringing the lights'); setTime(st().time); audio.volumes(st().music, st().sfx); host.stage('hill', null, [0, 0, 1, 1]); ride.reset('row'); if (eco.state.playlist.length) audio.next(eco.state.playlist, st().shuffle);
  if (!W.__noLoop) { try { await gl.compileAsync(scene, cam); } catch { /* compiles on first use instead */ } } await step(1, 'Ready'); mode = 'menu'; ui.showMenu(); void KICKERS; void RUNS; void STARTS; void engine;
  W.__shred = { ride: () => ride, tick, render, begin, setTime, course, keys, ui, eco, ctl, cam, gl, scene, ground: (r: Ride) => { r.y = groundAt(r.x, r.z); r.vy = 0; camInit = false; }, setMode: (m: typeof mode) => { mode = m; } }; if (!W.__noLoop) requestAnimationFrame(t => { last = t; frame(t); }); else W.__shred && ((window as unknown as { __ready: boolean }).__ready = true);
})().catch(e => { console.error(e); const d = document.createElement('p'); d.style.cssText = 'position:fixed;inset:auto 16px 16px;color:#fff;font:16px/1.5 system-ui'; d.textContent = 'The mountain did not load. This game needs WebGL 2: try a current Chrome, Safari, Edge or Firefox. (' + String((e as Error).message || e).slice(0, 160) + ')'; document.body.append(d); });
