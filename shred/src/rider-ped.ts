// Pedestrians: one skinned mesh each, walking, standing, startled or cheering.
import * as THREE from 'three';
import { CHEST, CLAV, HEAD, HIPS, HOOD, NECK, Rig, SPINE, TAIL, ULEG, X, Y, Z, clamp, mix, qa, qb, quat, ss, t4, unpack, vec, type Pack } from './rider-rig';
// @ts-ignore esbuild binary loader
import pedGlb from '../assets/rider-peds.glb';

export interface Ped { object: THREE.Group; update(state: 'walk' | 'stand' | 'startled' | 'cheer', speed: number, time: number, dt: number): void }
let peds: Pack | null = null; const PP = () => peds ??= unpack(pedGlb);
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
