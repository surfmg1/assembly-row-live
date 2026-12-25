// Everybody else on the hill: rescue and enforcement crews, other riders, and the rescue sled. One light skinned body (cut from the player's,
// same baked folds) with a palette and markings painted in the shader from the rest pose, so a uniform costs one draw. Boarders use the
// player's pose solver, skiers have a small one of their own.
import * as THREE from 'three';
import type { RiderPose } from './types';
import { AO, CHEST, CLAV, FOOT, GP, HEAD, HIPS, HOOD, LARM, NECK, NM, Rig, SPINE, TAIL, ULEG, X, Y, Z, clamp, mix, qa, qb, quat, ss, vec, type V3 } from './rider-rig';
import { Body } from './rider-pose';

export type CrewKind = 'patrol' | 'ranger' | 'guard' | 'medic' | 'police';
/** 'arrest' reaches for the aim with both hands, 'whistle' lifts the whistle and holds up a palm. */
export type Gesture = 'none' | 'point' | 'whistle' | 'arrest' | 'wave' | 'stop';
export interface Crew {
  object: THREE.Group; mount: 'ski' | 'board';
  update(p: RiderPose, dt: number): void;
  /** aim is a world position (the player, usually); without it the gesture goes down the hill. */
  gesture(g: Gesture, aim?: THREE.Vector3 | null): void;
  /** holding the sled's handles (skiers) */
  haul: boolean;
  /** the light mesh (about 2k triangles), for anything beyond ~35 m */
  setFar(on: boolean): void;
  hands(out: [THREE.Vector3, THREE.Vector3]): void;
}
// palette slots: the zones written by blender/rider_gear.py
const Z_ = { skin: 0, jacket: 1, pants: 2, boots: 3, gloves: 4, hat: 5, hat2: 6, lens: 7, strap: 8, web: 9, metal: 10, glow: 11, gear: 12, accent: 13, hair: 14, buckle: 15 } as const;
type Pal = Partial<Record<keyof typeof Z_, [string, number?]>>;
const BASE: Pal = { skin: ['#c98f66', 0.55], jacket: ['#777777', 0.76], pants: ['#23262c', 0.8], boots: ['#2a2c31', 0.55], gloves: ['#17181b', 0.65], hat: ['#22252a', 0.6], hat2: ['#111214', 0.6], lens: ['#e08a2a', 0.10], strap: ['#15161a', 0.6], web: ['#121316', 0.7], metal: ['#b9bfc6', 0.35], glow: ['#46f0ff', 0.4], gear: ['#1b1d21', 0.7], accent: ['#2a6fb0', 0.4], hair: ['#1b1512', 0.7], buckle: ['#0c0d0f', 0.35] };
interface Kit { mark: number; parts: string[]; far: string[]; pal: Pal; mount: 'ski' | 'board'; glow: number }
const BODY = ['jacket', 'pants', 'boots', 'gloves', 'head'];
const KITS: Record<CrewKind, Kit> = {
  patrol: { mark: 0, mount: 'ski', glow: 0.3, parts: [...BODY, 'hood', 'goggles', 'helmet', 'radio', 'belt'], far: [...BODY, 'goggles', 'helmet'], pal: { jacket: ['#c3161c', 0.72], pants: ['#17191d', 0.8], hat: ['#e9ecef', 0.38], hat2: ['#c3161c', 0.5], lens: ['#f08a24', 0.1], gear: ['#a51217', 0.7], accent: ['#e8e9ea', 0.35], glow: ['#ffb14a', 0.4], hair: ['#4a2f1e', 0.7] } },
  medic: { mark: 3, mount: 'ski', glow: 0.3, parts: [...BODY, 'goggles', 'helmet', 'medpack'], far: [...BODY, 'goggles', 'helmet'], pal: { jacket: ['#e8ecee', 0.74], pants: ['#1b6d72', 0.8], hat: ['#f26a1b', 0.4], hat2: ['#22252a', 0.5], lens: ['#6fd6e8', 0.1], gear: ['#f26a1b', 0.7], accent: ['#1b8f95', 0.35], skin: ['#7d4d30', 0.55], hair: ['#0f0e10', 0.7] } },
  ranger: { mark: 1, mount: 'board', glow: 0, parts: [...BODY, 'hood', 'goggles', 'flathat', 'earband', 'radio', 'belt'], far: [...BODY, 'goggles', 'beanie'], pal: { jacket: ['#66705f', 0.78], pants: ['#3a3f38', 0.82], hat: ['#b19362', 0.85], hat2: ['#3b2b1c', 0.8], lens: ['#c9a23f', 0.1], gear: ['#4a3a28', 0.7], gloves: ['#5a4027', 0.75], accent: ['#7a5a34', 0.45], glow: ['#8a5a20', 0.4] } },
  guard: { mark: 2, mount: 'board', glow: 0.5, parts: [...BODY, 'goggles', 'cap', 'radio', 'belt'], far: [...BODY, 'goggles', 'cap'], pal: { jacket: ['#1d2a44', 0.74], pants: ['#14171d', 0.8], hat: ['#1a2438', 0.8], hat2: ['#1a2438', 0.8], lens: ['#c7d0d8', 0.12], gear: ['#111319', 0.6], accent: ['#d8df2a', 0.4], glow: ['#7dff6a', 0.4], skin: ['#e3b08c', 0.55] } },
  police: { mark: 4, mount: 'board', glow: 3.2, parts: [...BODY, 'helmet', 'visor', 'armor', 'belt'], far: [...BODY, 'goggles', 'helmet'], pal: { jacket: ['#14161a', 0.62], pants: ['#101216', 0.66], boots: ['#0c0d10', 0.4], gloves: ['#0c0d10', 0.5], hat: ['#121418', 0.26], hat2: ['#1b1e24', 0.3], lens: ['#1a5468', 0.07], strap: ['#0a0b0d', 0.4], gear: ['#20242b', 0.42], accent: ['#0f1216', 0.25], metal: ['#3a4048', 0.3], glow: ['#22e6ff', 0.4], buckle: ['#0c0d10', 0.3] } },
};
/** Markings live in the rest pose (metres, chest +x, left -z): plus signs, bands, badges, light lines. */
function uniformMaterial(pal: Pal, mark: number, glow: number, seed = 0): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ normalMap: NM(), aoMap: AO(), aoMapIntensity: 1, roughness: 0.7 }), c = new THREE.Color(), P: THREE.Vector4[] = []; for (const k in Z_) { const i = Z_[k as keyof typeof Z_], v = pal[k as keyof typeof Z_] ?? BASE[k as keyof typeof Z_]!; c.set(v[0]); P[i] = new THREE.Vector4(c.r, c.g, c.b, v[1] ?? 0.7); }
  const u = { uPal: { value: P }, uMark: { value: new THREE.Vector3(mark, glow, seed) } };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aZ; flat varying float vZn; varying float vSh; varying vec3 vRest;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvZn = floor(aZ.y * 16. + .5); vSh = aZ.x; vRest = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform vec4 uPal[16]; uniform vec3 uMark; flat varying float vZn; varying float vSh; varying vec3 vRest; vec4 kC; float kGlow; float kMetal;
float kBox(vec2 p, vec2 h){ vec2 d = abs(p) - h; float s = max(d.x, d.y); return smoothstep(fwidth(s) * .7, -fwidth(s) * .7, s); }
float kPlus(vec2 p, float l, float w){ return max(kBox(p, vec2(l, w)), kBox(p, vec2(w, l))); }
float kBand(float v, float c, float w){ float s = abs(v - c) - w; return smoothstep(fwidth(s) * .7, -fwidth(s) * .7, s); }`)
      .replace('#include <color_fragment>', `{ int z = int(vZn); kC = uPal[z]; vec3 r = vRest; kGlow = z == 11 ? 1. : 0.; kMetal = z == 7 ? .85 : z == 10 ? .8 : 0.; float mk = uMark.x, torso = step(abs(r.z), .24), back = step(r.x, -.06);
 if (z == 0 && r.y > 1.46 && r.x < .05) kC = uPal[14];
 const vec3 WH = vec3(.86, .87, .88), SIL = vec3(.62, .65, .68);
 if (mk < .5) { if (z == 1) { float arm = 1. - torso; kC.rgb = mix(kC.rgb, vec3(.012, .013, .016), smoothstep(1.285, 1.289, r.y) * (1. - .0 * arm)); float pl = torso * (back * kPlus(vec2(r.y - 1.115, r.z), .098, .034) + (1. - back) * kPlus(vec2(r.y - 1.20, r.z - .085), .034, .012)); kC.rgb = mix(kC.rgb, WH, pl); float b = max(torso * kBand(r.y, .965, .012), arm * kBand(length(vec2(r.y - 1.31, abs(r.z) - .187)), .30, .013)); kC.rgb = mix(kC.rgb, SIL, b); } else if (z == 5) kC.rgb = mix(kC.rgb, uPal[1].rgb, kPlus(vec2(r.y - 1.60, abs(r.x - .06)), .030, .010) * step(.05, abs(r.z))); }
 else if (mk < 1.5) { if (z == 1) { kC.rgb *= mix(1., .62, step(1.27, r.y)); float d = length(vec2(r.y - 1.20, r.z + .095)); kC.rgb = mix(kC.rgb, vec3(.72, .46, .10), (1. - back) * torso * smoothstep(.026, .023, d)); float sl = length(vec2(r.y - 1.26, abs(r.z) - .255)); kC.rgb = mix(kC.rgb, vec3(.72, .46, .10), smoothstep(.036, .033, sl) * step(.017, sl) * step(r.x, .0)); } }
 else if (mk < 2.5) { if (z == 1) { float v = step(abs(r.z), mix(.262, .158, smoothstep(1.10, 1.21, r.y))) * step(.90, r.y) * step(r.y, 1.352); vec3 hv = vec3(.62, .80, .02); float b = max(kBand(r.y, 1.00, .020), max(kBand(r.y, 1.125, .020), step(1.125, r.y) * kBand(abs(r.z), .105, .018))); kC.rgb = mix(kC.rgb, mix(hv, SIL * 1.1, b), v); } else if (z == 5) kC.rgb = mix(kC.rgb, vec3(.62, .80, .02), step(.0, r.x) * kBox(vec2(r.y - 1.665, r.z), vec2(.012, .03))); }
 else if (mk < 3.5) { if (z == 1) { kC.rgb = mix(kC.rgb, uPal[12].rgb, step(1.27, r.y)); float arm = 1. - torso; kC.rgb = mix(kC.rgb, uPal[13].rgb, max(torso * kBand(r.y, .965, .014), arm * kBand(length(vec2(r.y - 1.31, abs(r.z) - .187)), .30, .016))); kC.rgb = mix(kC.rgb, uPal[13].rgb, torso * (1. - back) * kPlus(vec2(r.y - 1.20, r.z - .085), .034, .012)); } else if (z == 12) kC.rgb = mix(kC.rgb, WH, kPlus(vec2(r.y - 1.07, r.z), .085, .029) * step(r.x, -.27)) * (1. - .75 * max(kBand(r.y, 1.255, .003), kBand(abs(r.z), .112, .003) * step(r.x, -.27))); else if (z == 5) kC.rgb = mix(kC.rgb, WH, kPlus(vec2(r.y - 1.60, abs(r.x - .06)), .030, .010) * step(.05, abs(r.z))); }
 else if (mk < 4.5) { float g = 0.; if (z == 12 && abs(r.z) < .17 && r.y > .96) { g = back * max(kBand(abs(r.z), .100, .0045) * step(1.02, r.y), kBand(r.y, 1.255, .0045) * step(abs(r.z), .10)); g = max(g, (1. - back) * kBand(r.y, 1.215, .0045) * step(abs(r.z), .085)); } else if (z == 12 && r.y > 1.2 && abs(r.z) > .17) g = kBand(r.y, 1.318, .005); else if (z == 5) g = kBand(abs(r.z), .0, .0055) * step(r.x, .04); else if (z == 13) g = kBand(r.x, -99., .1); kGlow = max(kGlow, g); }
 else if (mk < 5.5) { float s = uMark.z; if (z == 1) { float k = s < .25 ? step(1.17, r.y) : s < .5 ? 1. - torso : s < .75 ? step(.0, r.z) : kBand(r.y, 1.12, .045); kC.rgb = mix(kC.rgb, uPal[13].rgb, k); } }
 else { if (z == 1) { kC.rgb = mix(kC.rgb, WH, step(.2, abs(r.x)) * kPlus(vec2(r.y - .165, r.z - .62), .062, .021)); } }
 diffuseColor.rgb = kC.rgb * vSh; if (kGlow > 0.) diffuseColor.rgb = mix(diffuseColor.rgb, uPal[11].rgb * .3, kGlow); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = kC.a;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = kMetal;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += uPal[11].rgb * kGlow * uMark.y;'); };
  m.customProgramCacheKey = () => 'crew'; return m;
}
// ---------------------------------------------------------------- geometry shared by everyone who wears the same parts
const geos = new Map<string, THREE.BufferGeometry>();
function bodyGeometry(model: 'crew' | 'far', parts: string[]): THREE.BufferGeometry {
  const key = model + parts.join(); let g = geos.get(key); if (g) return g; const m = GP().models.get(model)!, src = m.geo.index!.array as Uint16Array, use = parts.filter(k => m.ranges![k]); let n = 0; for (const k of use) n += m.ranges![k][1]; const ix = new Uint16Array(n); n = 0; for (const k of use) { const [o, c] = m.ranges![k]; ix.set(src.subarray(o, o + c), n); n += c; }
  g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv1', 'skinIndex', 'skinWeight']) g.setAttribute(k, m.geo.getAttribute(k)); g.setAttribute('aZ', m.geo.getAttribute('color')); g.setIndex(new THREE.BufferAttribute(ix, 1)); geos.set(key, g); return g;
}
function rigidGeometry(name: 'cboard' | 'sled') { let g = geos.get(name); if (g) return g; const s = GP().models.get(name)!.geo, flat = GP().extras.flat as [number, number], n = s.getAttribute('position').count, uv = new Float32Array(n * 2); for (let i = 0; i < n; i++) { uv[i * 2] = flat[0]; uv[i * 2 + 1] = flat[1]; } g = new THREE.BufferGeometry(); g.setAttribute('position', s.getAttribute('position')); g.setAttribute('normal', s.getAttribute('normal')); g.setAttribute('aZ', s.getAttribute('color')); g.setAttribute('uv1', new THREE.BufferAttribute(uv, 2)); g.setIndex(s.index); geos.set(name, g); return g; }

// ---------------------------------------------------------------- skiing. Body frame: +x is the way the skis point, +z the skier's right.
const DUCK = 14 * Math.PI / 180, ANK = vec(-0.045, 0.140, 0);
class Skier {
  object = new THREE.Group(); inner = new THREE.Group(); over = { lk: 0, rk: 0, l: vec(), r: vec(), headY: 0, hk: 0 }; haul = false; private hy = 0.9; private e = 0; private pit = 0.35; private hk = 0; private br = 0; private poke = 0; private phase = 0; private pH = vec(); private hq = quat(); private tq = quat(); private tmp = vec(); private pole = vec(); private poles: V3[]; private lift = 0; private scale = 1; hands = [vec(), vec()];
  constructor(readonly rig: Rig) { this.object.add(this.inner); this.inner.add(rig.root); this.inner.rotation.y = Math.PI / 2; this.poles = (GP().extras.pole as [number, number, number][]).map(v => vec(...v)); }
  setScale(s: number) { this.scale = s; this.rig.root.scale.setScalar(s); }
  update(p: RiderPose, dt: number) {
    dt = clamp(dt, 0.0001, 0.1); const R = this.rig, tmp = this.tmp, pole = this.pole, t = p.time, sp = clamp(p.speed / 22), idle = p.state === 'idle' || p.speed < 0.6, air = p.state === 'air', k = 1 - Math.exp(-9 * dt), k2 = 1 - Math.exp(-6 * dt); this.phase += dt * (1.5 + 2.2 * sp);
    this.e += (clamp(p.edge, -1, 1) - this.e) * k; this.br += (clamp(p.brake) - this.br) * k; this.hk += ((this.haul ? 1 : 0) - this.hk) * k2; this.lift += ((air ? 1 : 0) - this.lift) * k; const e = this.e, a = Math.abs(e), br = this.br, haul = this.hk;
    this.hy += ((idle ? 0.90 : 0.785 - 0.085 * sp - 0.22 * clamp(p.crouch) - 0.13 * a - 0.10 * br - 0.20 * clamp(p.impact) - 0.03 * haul) + (idle ? 0.004 * Math.sin(t * 1.4) : 0.014 * Math.sin(this.phase * 2.3)) - this.hy) * k; this.pit += ((idle ? 0.12 : 0.46 + 0.16 * sp + 0.45 * clamp(p.crouch) - 0.10 * br + 0.12 * haul) - this.pit) * k2;
    const hips = this.pH.set(-0.10 - 0.05 * sp - 0.10 * br + (idle ? 0.02 : 0), this.hy, 0.30 * e); this.hq.setFromAxisAngle(X, 0.42 * e).multiply(qa.setFromAxisAngle(Y, 0.16 * e)).multiply(qa.setFromAxisAngle(Z, -(this.pit - 0.13) * 0.5)); this.tq.setFromAxisAngle(X, 0.14 * e + 0.02 * Math.sin(this.phase)).multiply(qa.setFromAxisAngle(Y, 0.20 * e)).multiply(qa.setFromAxisAngle(Z, -(this.pit - 0.13)));
    R.pos[HIPS].copy(hips); R.q[HIPS].copy(this.hq); R.carry(SPINE, HIPS); R.q[SPINE].copy(this.hq).slerp(this.tq, 0.5); R.carry(CHEST, SPINE); R.q[CHEST].copy(this.tq); R.carry(NECK, CHEST); R.carry(HOOD, CHEST); R.q[HOOD].copy(this.tq); R.carry(TAIL, HIPS); R.q[TAIL].copy(this.hq);
    for (let i = 0; i < 2; i++) { // skis: edged together in a turn, the inside one ahead and shorter in the leg; a wedge when braking
      const s = i ? 1 : -1, h = ULEG + i * 3, f = h + 2, roll = 0.46 * e + s * 0.30 * br, inside = Math.max(0, e * s), z = s * (0.115 + 0.16 * br + 0.02 * a + (idle ? 0.03 : 0)); R.q[f].setFromAxisAngle(Y, s * 0.30 * br).multiply(qa.setFromAxisAngle(X, roll)).multiply(qb.setFromAxisAngle(Z, 0.14 * this.lift)).multiply(qb.setFromAxisAngle(Y, s * DUCK)); tmp.set(ANK.x + 0.05, ANK.y, 0).applyAxisAngle(X, roll); R.carry(h, HIPS); R.q[h].copy(this.hq); tmp.x += 0.11 * inside - 0.05 * Math.max(0, -e * s); tmp.y += 0.040 * Math.abs(Math.sin(roll)) + 0.03 * inside + 0.05 * this.lift; tmp.z += z; pole.set(1, 0.1, 0.45 * e - s * 0.45 * br + s * 0.06); const kx = tmp.x, ky = tmp.y, kz = tmp.z; R.reach(h, tmp, pole); R.pos[f].set(kx, ky, kz); }
    for (let i = 0; i < 2; i++) { // hands: out in front with quiet pole work, by the hips when hauling the sled
      const s = i ? 1 : -1, c = CLAV + i * 4, u = c + 1, tap = idle ? 0 : Math.max(0, Math.sin(this.phase + (i ? 0 : Math.PI))) ** 3; tmp.set(idle ? 0.22 : 0.34 + 0.09 * tap, idle ? 0.86 : 0.90 - 0.09 * sp + 0.05 * tap - 0.12 * a * (e * s > 0 ? 1 : -0.6), s * (idle ? 0.34 : 0.33) + 0.16 * e); if (haul > 0.001) tmp.lerp(pole.set(0.0, 0.845, s * 0.305), haul); const w = i ? this.over.rk : this.over.lk; if (w > 0.001) tmp.lerp(i ? this.over.r : this.over.l, w);
      const lift = clamp((tmp.y - R.pos[CHEST].y - 0.2) / 0.5, -0.4, 1); R.carry(c, CHEST); R.q[c].copy(this.tq).multiply(qa.setFromAxisAngle(X, -s * lift * 0.34)); R.carry(u, c, R.shoulder); pole.set(-0.6, -1, s * 0.35).applyQuaternion(this.tq); R.reach(u, tmp, pole); this.pole.set(mix(-0.62, -1, haul), mix(-0.80, 0.18, haul), s * 0.10).normalize(); R.q[u + 2].copy(R.q[u + 1]); tmp.copy(this.poles[i]).applyQuaternion(R.q[u + 2]); R.q[u + 2].premultiply(qa.setFromUnitVectors(tmp, this.pole)); }
    qb.setFromAxisAngle(Y, clamp(0.35 * -e + this.over.headY * this.over.hk + (idle ? 0.4 * Math.sin(t * 0.4) * (1 - this.over.hk) : 0), -1.3, 1.3)).multiply(qa.setFromAxisAngle(Z, -0.06)).multiply(qa.setFromAxisAngle(X, 0.10 * e)); R.q[HEAD].copy(qb); R.q[NECK].copy(this.tq).slerp(qb, 0.5); R.carry(HEAD, NECK); R.write(); this.poke = 0;
    for (let i = 0; i < 2; i++) this.hands[i].copy(R.pos[LARM + 1 + i * 4]).sub(R.pos[LARM + i * 4]).normalize().multiplyScalar(0.08).add(R.pos[LARM + 1 + i * 4]).multiplyScalar(this.scale);
  }
}
// ---------------------------------------------------------------- one person
function person(kit: Kit, pal: Pal, seed: number, tall: number): Crew {
  const rig = new Rig(GP().joints), board = kit.mount === 'board', b = board ? new Body(rig) : null, s = board ? null : new Skier(rig), sol = (b ?? s)!, mat = uniformMaterial(pal, kit.mark, kit.glow, seed); sol.setScale(tall); const object = sol.object; object.name = 'crew';
  const near = bodyGeometry('crew', board ? kit.parts : [...kit.parts, 'skis', 'poles']), hauling = board ? near : bodyGeometry('crew', [...kit.parts, 'skis']), mesh = rig.mesh(near, mat); mesh.name = 'crew-body'; let far: THREE.SkinnedMesh | null = null, isFar = false; if (b) { const m = new THREE.Mesh(rigidGeometry('cboard'), mat); m.castShadow = m.receiveShadow = true; m.name = 'crew-board'; b.board.add(m); } mesh.receiveShadow = false;
  let ges: Gesture = 'none', gk = 0, last: Gesture = 'none', time = 0; const aim = vec(), aimL = vec(), dir = vec(), inv = new THREE.Matrix4(), O = sol.over; let hasAim = false; const inner = sol.inner;
  const gest = (dt: number) => {
    const on = ges !== 'none'; if (on) last = ges; gk += ((on ? 1 : 0) - gk) * (1 - Math.exp(-dt * 8)); if (gk < 0.002) { O.lk = O.rk = O.hk = 0; return; }
    if (hasAim) { inner.updateWorldMatrix(true, false); aimL.copy(aim).applyMatrix4(inv.copy(inner.matrixWorld).invert()).divideScalar(tall); } else if (board) aimL.set(3, 0.8, -8); else aimL.set(8, 0.8, 0);
    const ch = rig.pos[CHEST], yaw = Math.atan2(-(aimL.z - ch.z), aimL.x - ch.x), k = gk, left = yaw > 0.1, sh = rig.pos[left ? 6 : 10], swing = Math.sin(time * 8); O.headY = board ? yaw - 1.42 : yaw; O.hk = k * 0.9; O.lk = O.rk = 0; dir.copy(aimL).sub(sh); dir.y = clamp(dir.y, -1.5, 1.2); dir.normalize(); const T1 = left ? O.l : O.r, T2 = left ? O.r : O.l; let k1 = 0, k2 = 0;
    if (last === 'point') { T1.copy(sh).addScaledVector(dir, 0.60); T1.y += 0.03 * swing; k1 = k; }
    else if (last === 'stop') { T1.copy(sh).addScaledVector(dir, 0.52); T1.y += 0.10; k1 = k; }
    else if (last === 'wave') { T1.copy(sh); T1.y += 0.55; T1.x += 0.05; T1.z += (left ? -1 : 1) * (0.12 + 0.16 * swing); k1 = k; }
    else if (last === 'whistle') { T1.set(0.17, -0.045, left ? -0.02 : 0.02).applyQuaternion(rig.q[HEAD]).add(rig.pos[HEAD]); k1 = k; const so = rig.pos[left ? 10 : 6]; T2.copy(so); T2.y += 0.50; T2.x += 0.10; T2.z += (left ? 1 : -1) * 0.18; k2 = k; }
    else { const u = 0.10 * Math.sin(time * 3); for (let i = 0; i < 2; i++) { const v = i ? O.r : O.l, so = rig.pos[i ? 10 : 6]; dir.copy(aimL).sub(so); dir.y = -0.12 + 0.05 * i; const l = Math.hypot(dir.x, dir.z) || 1; v.copy(so).addScaledVector(dir.divideScalar(l), Math.min(0.55, Math.max(0.36, l - 0.12)) + 0.02 * u); v.y = so.y - 0.16 + 0.06 * i; } O.lk = O.rk = k; return; }
    if (left) { O.lk = k1; O.rk = k2; } else { O.rk = k1; O.lk = k2; }
  };
  const crew: Crew = { object, mount: kit.mount, haul: false, gesture(g, a) { ges = g; hasAim = !!a; if (a) aim.copy(a); }, update(p, dt) { time = p.time; if (s) { s.haul = crew.haul; mesh.geometry = crew.haul ? hauling : near; } gest(dt); sol.update(p, dt); }, setFar(on) { if (on === isFar) return; isFar = on; if (on && !far) { far = rig.mesh(bodyGeometry('far', board ? kit.far : [...kit.far, 'skis']), mat); far.receiveShadow = false; far.name = 'crew-far'; } if (far) far.visible = on; mesh.visible = !on; }, hands(out) { inner.updateWorldMatrix(true, false); out[0].copy(sol.hands[0]).applyMatrix4(inner.matrixWorld); out[1].copy(sol.hands[1]).applyMatrix4(inner.matrixWorld); } };
  return crew;
}
export function createCrew(kind: CrewKind, o: { mount?: 'ski' | 'board'; skin?: string } = {}): Crew { const k = KITS[kind]; return person(o.mount ? { ...k, mount: o.mount } : k, o.skin ? { ...k.pal, skin: [o.skin, 0.55] } : k.pal, 0, kind === 'police' ? 1.06 : 1.02); }
const JK = ['#d8552b', '#1f6f8b', '#e0b13a', '#4b2f6b', '#2f8f5b', '#e9e4d8', '#1b1e24', '#c23a6a', '#3b63c4', '#7a8a3a'], PT = ['#20242b', '#4a4038', '#5b6470', '#2f3a34', '#7a6a4a', '#31405f'], SK = ['#f1cbb0', '#e3b08c', '#c98f66', '#a56b45', '#7d4d30', '#5a3521'];
/** Another rider on the hill. Starts as the far mesh; setFar(false) for the full one. */
export function createBoarder(seed: number, mount: 'board' | 'ski' = 'board', far = true): Crew {
  let s = (Math.imul(seed + 7, 2654435761) >>> 0) % 2147483646 + 1; const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647, pick = (a: string[]) => a[Math.floor(rnd() * a.length)]; for (let i = 0; i < 4; i++) rnd(); const hat = ['helmet', 'beanie', 'beanie', 'cap'][Math.floor(rnd() * 4)], j = pick(JK); let c = pick(JK); if (c === j) c = '#e9e4d8';
  const crew = person({ mark: 5, mount, glow: 0, parts: [...BODY, 'hood', 'goggles', hat], far: [...BODY, 'goggles', hat], pal: {} }, { jacket: [j, 0.76], accent: [c, 0.6], pants: [pick(PT), 0.8], hat: [pick(JK), 0.85], hat2: [pick(JK), 0.85], lens: [pick(['#f08a24', '#6fd6e8', '#c94ad0', '#d8c23a']), 0.1], skin: [pick(SK), 0.55], gear: ['#16181c', 0.6] }, rnd(), 0.95 + rnd() * 0.12); crew.setFar(far); return crew;
}

// ---------------------------------------------------------------- the rescue sled
export interface Toboggan {
  /** Origin on the snow under the patient's hips, front towards -z. Handles reach the skier who stands HITCH metres in front. */
  object: THREE.Group;
  /** Lays a rider in it: call after placing the sled, then rider.update({ ...pose, carried: true }, dt). */
  carry(rider: { object: THREE.Object3D }): void;
  /** Trails behind the skier who holds the handles (set crew.haul = true). ground() gives the snow height. */
  follow(crew: { object: THREE.Object3D }, ground: ((x: number, z: number) => number) | null, dt: number): void;
}
export const HITCH = 2.10;
export function createToboggan(): Toboggan {
  const object = new THREE.Group(), mat = uniformMaterial({ jacket: ['#d8401c', 0.42], pants: ['#23405f', 0.9], gear: ['#1c1e22', 0.8], hat2: ['#dfe3e6', 0.9], strap: ['#17181b', 0.5], web: ['#e0a21c', 0.8], metal: ['#c4cad0', 0.32] }, 6, 0), m = new THREE.Mesh(rigidGeometry('sled'), mat); m.castShadow = m.receiveShadow = true; m.name = 'sled'; object.name = 'toboggan'; object.add(m); let yaw = 0, first = true; const f = vec(), u = vec(), r = vec(), M = new THREE.Matrix4();
  return { object, carry(rider) { rider.object.position.copy(object.position); rider.object.quaternion.copy(object.quaternion); }, follow(crew, ground, dt) {
    const c = crew.object; f.set(0, 0, -1).applyQuaternion(c.quaternion); const w = Math.atan2(f.x, -f.z); if (first) { yaw = w; first = false; } let d = w - yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); yaw += d * (1 - Math.exp(-dt * 4)); const sx = Math.sin(yaw), cz = -Math.cos(yaw), x = c.position.x - sx * HITCH, z = c.position.z - cz * HITCH;
    if (ground) { const y = ground(x, z), a = ground(x + sx * 0.8, z + cz * 0.8), b = ground(x - sx * 0.8, z - cz * 0.8), l = ground(x + cz * 0.3, z - sx * 0.3), q = ground(x - cz * 0.3, z + sx * 0.3); f.set(sx * 1.6, a - b, cz * 1.6).normalize(); r.set(-cz * 0.6, q - l, sx * 0.6).normalize(); u.crossVectors(r, f).normalize(); r.crossVectors(f, u); object.position.set(x, y, z); object.quaternion.setFromRotationMatrix(M.makeBasis(r, u, f.negate())); }
    else { object.position.set(0, 0, HITCH).applyQuaternion(c.quaternion).add(c.position); object.quaternion.copy(c.quaternion); } } };
}
