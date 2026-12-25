// What stands, drives, walks and waddles on the hill, and where the fun is. Deterministic, no three.js.
import { MOUNDS, KICKERS, BANKS, CROSS, STRIP, PIPE, PIPE_LIP, baseAt, groundAt, pipeFloor, pipeProfile } from './terrain';
import type { Kicker } from './terrain';
import { sledPath, SLED_LEN, type Scene, type Mover, type Box } from './ride';
import type { StaticKind, VehicleKind, AnimalKind, Place } from './props';

export interface MoverDef { m: Mover; look: { v?: VehicleKind; a?: AnimalKind; ped?: number; colour?: string };
  path: 'still' | 'x' | 'z' | 'shy' | 'pace'; a: number; b: number; lane: number; v: number; phase: number; flee: number; hx: number; hz: number; state: 'idle' | 'walk' | 'run' | 'flap' | 'stand' | 'startled' | 'cheer'; sp: number; scale: number; pitch: number }
export interface Course { scene: Scene; places: Partial<Record<StaticKind, Place[]>>; movers: MoverDef[]; update(time: number, dt: number, px: number, pz: number, pv: number): void }

let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const rr = (a: number, b: number) => a + (b - a) * rnd(), pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
export const CAR_COLOURS = ['#7d1f22', '#1f3350', '#c9ccd0', '#2c2f33', '#46614e', '#a58a5b', '#e8e6e0', '#58616b', '#8a3b1c', '#234d5c'];

export function buildCourse(city: Box[]): Course {
  seed = 7; MOUNDS.length = KICKERS.length = BANKS.length = 0;
  const places: Partial<Record<StaticKind, Place[]>> = {}, movers: MoverDef[] = [];
  const sc: Scene = { boxes: city.slice(), posts: [], rails: [], movers: [], coins: [], holes: [] };
  const kick = (x: number, z: number, w: number, len: number, h: number, yaw = 0): Kicker => { const k = { x, z, w, len, h, yaw }; KICKERS.push(k); return k; };
  // ---- terrain features first, everything else sits on them ----
  // Winter Hill slope park
  kick(0, 588, 7, 9, 1.3); kick(-7, 528, 6, 11, 2.2); kick(6, 526, 6, 9, 1.4); kick(0, 446, 9, 13, 2.8); kick(-8, 392, 5, 9, 1.6); kick(8, 372, 5, 9, 1.6);
  kick(-140, 590, 7, 9, 1.3); kick(-133, 530, 7, 12, 2.4); kick(-150, 520, 6, 9, 1.5); kick(-140, 452, 9, 13, 2.8); kick(-150, 385, 6, 10, 1.8);
  kick(-62, 590, 7, 10, 1.6); kick(-52, 520, 7, 11, 2.2); kick(-74, 480, 6, 10, 1.8); kick(-60, 420, 8, 12, 2.6); kick(-92, 372, 6, 10, 1.6);
  BANKS.push({ x0: 17, x1: 27, z0: 440, z1: 600, h: 3.2 }, { x0: -32, x1: -22, z0: 400, z1: 560, h: 3 }, { x0: -118, x1: -108, z0: 430, z1: 590, h: 3 }, { x0: -178, x1: -168, z0: 400, z1: 590, h: 3.2 });
  for (let i = 0; i < 26; i++) MOUNDS.push({ x: rr(-190, 40), z: rr(350, 610), rx: rr(4, 8), rz: rr(5, 9), h: rr(0.5, 1.3) });
  // The Row: a launch off every cross street, and plowed banks to carve
  const benches = CROSS.map(c => c[0]); // north edges, downhill side
  kick(-4.6, benches[4] + 1, 4.4, 8, 1.3); kick(4.4, benches[3] + 1, 4.8, 9, 1.7); kick(-4.4, benches[2] + 1, 4.8, 9, 1.8); kick(4.6, benches[1] + 1, 4.4, 8, 1.6); kick(0, -166, 9, 13, 2.6);
  for (const [z0, z1, s] of [[262, 318, 1], [176, 240, -1], [84, 142, 1], [12, 54, -1], [-50, -12, 1], [-108, -74, -1]] as const) BANKS.push(s > 0 ? { x0: 4.8, x1: 8.6, z0, z1, h: 1.5 } : { x0: -8.6, x1: -4.8, z0, z1, h: 1.5 });
  // Marketplace: drift up to the roof, plow piles in the lot, roof features, and the back alley
  kick(-199, STRIP.z1 + 0.6, 33, 58, 8.7); kick(-199, 92, 6, 9, 1.4); kick(-207, 28, 5, 9, 1.6); kick(-190, -20, 5, 9, 1.6); kick(-199, STRIP.z0 + 2, 9, 10, 1.6);
  for (const [x, z, r, h] of [[-128, 288, 9, 3], [-160, 232, 10, 3.4], [-118, 188, 8, 2.6], [-150, 120, 11, 3.8], [-112, 62, 8, 2.8], [-168, 30, 9, 3.2], [-136, -24, 11, 3.8], [-166, -84, 9, 3], [-116, -100, 9, 3.2]]) MOUNDS.push({ x, z, rx: r * 0.8, rz: r, h });
  kick(-140, 262, 6, 10, 1.9); kick(-172, 172, 5, 9, 1.6); kick(-126, 40, 6, 10, 2); kick(-150, -52, 6, 10, 2); kick(-140, -150, 9, 12, 2.4);
  kick(-232, 240, 6, 10, 1.8); kick(-232, 120, 6, 10, 1.8); kick(-232, 0, 6, 10, 2); kick(-93, 110, 5, 9, 1.6); kick(-93, -60, 5, 9, 1.8);
  BANKS.push({ x0: -224, x1: -217.5, z0: 160, z1: 320, h: 2.4 }, { x0: -248, x1: -242, z0: -100, z1: 200, h: 2.6 }, { x0: -108, x1: -103, z0: 180, z1: 320, h: 2 });
  // Frozen Mystic: kickers beside the sled track
  const lat = (s: number, off: number): [number, number, number] => { const [x, z, yaw] = sledPath(s); return [x + Math.cos(yaw) * off, z + Math.sin(yaw) * off, yaw]; };
  for (let s = 110, i = 0; s < SLED_LEN - 90; s += 74, i++) { if (s > 540 && s < 690) continue; const [x, z, yaw] = lat(s, (i % 2 ? 1 : -1) * rr(5.5, 7)); kick(x, z, 5, 9, 1 + (i % 3) * 0.3, yaw); }

  // ---- helpers ----
  const put = (k: StaticKind, x: number, z: number, o: Partial<Place> = {}) => { const p = { x, y: groundAt(x, z), z, ...o }; (places[k] ||= []).push(p); return p; };
  const post = (x: number, z: number, r: number, h = 4, soft = false, kind = '') => { sc.posts.push({ x, z, r, y: groundAt(x, z), h, soft, kind, id: soft ? (places[kind as StaticKind]?.length || 1) - 1 : -1 }); };
  const solid = (k: StaticKind, x: number, z: number, r: number, h: number, o: Partial<Place> = {}) => { put(k, x, z, o); post(x, z, r, h); };
  const soft = (k: StaticKind, x: number, z: number, r: number, o: Partial<Place> = {}) => { put(k, x, z, o); post(x, z, r, 1.3, true, k); };
  const nearKick = (x: number, z: number, m = 3) => KICKERS.some(k => { const c = Math.cos(k.yaw || 0), s = Math.sin(k.yaw || 0), dx = x - k.x, dz = z - k.z, b = -(dx * s - dz * c), w = dx * c + dz * s; return b > -9 && b < k.len + 5 && Math.abs(w) < k.w / 2 + m; });
  const blocked = (x: number, z: number, m = 1) => city.some(b => x > b.x0 - m && x < b.x1 + m && z > b.z0 - m && z < b.z1 + m);
  const coin = (x: number, z: number, lift = 0.9) => sc.coins.push({ x, y: groundAt(x, z) + lift, z, got: false });
  const coinLine = (x0: number, z0: number, x1: number, z1: number, n: number, lift = 0.9) => { for (let i = 0; i < n; i++) { const t = n < 2 ? 0 : i / (n - 1); coin(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, lift); } };
  /** Coins along the flight you get off a kicker with a decent pop. */
  const coinArc = (k: Kicker, v = 16, n = 6) => { const y0 = groundAt(k.x, k.z + 0.05), c = Math.cos(k.yaw || 0), s = Math.sin(k.yaw || 0); const vy = 2 * k.h / k.len * v * 0.95 - 0.12 * v + 4; for (let i = 0; i < n; i++) { const t = 0.12 + i * 0.13, x = k.x + s * v * t, z = k.z - c * v * t; sc.coins.push({ x, y: Math.max(groundAt(x, z) + 0.9, y0 + vy * t - 7 * t * t + 0.9), z, got: false }); } };
  const rail = (kind: 'railDown' | 'railFlat', x: number, z: number) => {
    const h = kind === 'railDown' ? 6 : 4, top = kind === 'railDown' ? 0.75 : 0.5, ya = groundAt(x, z + h), yb = groundAt(x, z - h), y = (ya + yb) / 2, L = Math.hypot(2 * h, ya - yb) / 2, f = h / L; void f;
    (places[kind] ||= []).push({ x, y, z, tilt: [-Math.atan2(ya - yb, 2 * h), 0] }); sc.rails.push({ ax: x, ay: ya + top, az: z + h, bx: x, by: yb + top, bz: z - h }); for (let i = 0; i < 4; i++) { const zz = z + h - 1.5 - i * (2 * h - 3) / 3; sc.coins.push({ x, y: ya + (yb - ya) * (z + h - zz) / (2 * h) + top + 0.9, z: zz, got: false }); }
  };
  const mover = (o: Partial<MoverDef> & { look: MoverDef['look'] }, size: [number, number, number], kind: string, soft: boolean, x: number, z: number, yaw = 0) => {
    const m: Mover = { x, y: groundAt(x, z), z, yaw, hw: size[0] / 2, hl: size[2] / 2, h: size[1], vx: 0, vz: 0, kind, soft, cd: 0, on: true };
    const d: MoverDef = { m, path: 'still', a: 0, b: 0, lane: 0, v: 0, phase: 0, flee: 0, hx: x, hz: z, state: 'idle', sp: 0, scale: 1, pitch: 0, ...o }; sc.movers.push(m); movers.push(d); return d;
  };
  const SIZE: Record<string, [number, number, number]> = { sedan: [1.85, 1.45, 4.7], suv: [1.95, 1.72, 4.7], hatch: [1.8, 1.5, 4.1], van: [2.1, 2.5, 5.7], pickup: [2, 1.85, 5.6], plow: [3.1, 3.2, 8.4], bus: [2.6, 3.1, 12] };
  const car = (v: VehicleKind, o: Partial<MoverDef>, x: number, z: number, yaw = 0) => mover({ look: { v, colour: pick(CAR_COLOURS) }, ...o }, SIZE[v], v === 'plow' ? 'plow' : 'car', false, x, z, yaw);
  const parked = (x: number, z: number, yaw: number) => { if (nearKick(x, z, 2.5) || blocked(x, z)) return; if (rnd() < 0.42) { put('buriedCar', x, z, { yaw }); mover({ look: {} }, [2.2, 1.35, 4.8], 'car', false, x, z, yaw); } else car(pick(['sedan', 'suv', 'hatch', 'suv'] as VehicleKind[]), {}, x, z, yaw); };
  const ped = (x: number, z: number, o: Partial<MoverDef> = {}, yaw = 0) => mover({ look: { ped: Math.floor(rnd() * 24) }, state: 'stand', flee: 1.6, ...o }, [0.55, 1.75, 0.5], 'ped', true, x, z, yaw);
  const beast = (a: AnimalKind, x: number, z: number, o: Partial<MoverDef> = {}) => mover({ look: { a }, path: 'shy', flee: a === 'goose' ? 4.5 : a === 'turkey' ? 3.4 : a === 'dog' ? 4 : 6, ...o }, a === 'dog' ? [0.45, 0.75, 1] : a === 'rat' || a === 'squirrel' ? [0.2, 0.25, 0.4] : [0.45, 0.8, 0.7], a, true, x, z, rnd() * 6.28);

  // ---- slope park ----
  for (const [x, z] of [[-3, 560], [4, 500], [-10, 484], [9, 472], [0, 418]]) rail(rnd() < 0.5 ? 'railDown' : 'railFlat', x, z);
  for (const [x, z] of [[-143, 562], [-136, 492], [-150, 476], [-140, 418], [-60, 556], [-66, 450], [-84, 520]]) rail('railDown', x, z);
  for (let i = 0; i < 560; i++) {
    const x = rr(-246, 78), z = rr(338, 652), line = Math.min(Math.abs(x), Math.abs(x + 140), Math.abs(x + 62)), edge = x < -200 || x > 42;
    if (line < (edge ? 0 : 23) && !edge) continue; if (!edge && rnd() < 0.5) continue; if (z > 622 && line < 40) continue; if (z < 356 && (Math.abs(x) < 22 || (x < -76 && x > -190) || (x < -210))) continue;
    if (nearKick(x, z, 5) || sc.posts.some(p => Math.hypot(p.x - x, p.z - z) < 4.2) || sc.rails.some(r => Math.abs(r.ax - x) < 4 && z < r.az + 12 && z > r.bz - 10)) continue;
    solid('pine', x, z, 0.35, 7, { s: rr(0.7, 1.35), yaw: rnd() * 6 });
  }
  for (const [x, z] of [[-14, 575], [14, 548], [-12, 505], [15, 430], [-126, 555], [-154, 500], [-128, 470], [-70, 545], [-48, 470], [-13, 402]]) soft('snowman', x, z, 0.55, { yaw: Math.PI });
  // A fence of cones and barrels frames the drop-in to each street
  for (const c of [0, -93, -142, -232]) for (const s of [-1, 1]) { const w = c === -142 ? 36 : c === -232 ? 13 : 10.5; for (let i = 0; i < 6; i++) put('fence', c + s * (w + 1 + i * 2.95 + 1.5), 341 + i * 1.6, { yaw: -s * 0.5 }); }

  // ---- The Row ----
  const inBench = (z: number, m = 0) => CROSS.some(([a, b]) => z > a - m && z < b + m), inBank = (x: number, z: number) => BANKS.some(b => x > b.x0 - 0.5 && x < b.x1 + 0.5 && z > b.z0 - 3 && z < b.z1 + 3);
  for (let z = 322; z > -112; z -= 13.5) for (const s of [-1, 1]) if (!inBench(z, 2.5)) solid('treeLit', s * 9.7, z + rr(-0.5, 0.5), 0.24, 6, { yaw: rnd() * 6, s: rr(0.85, 1.05) });
  for (let z = 315; z > -112; z -= 27) for (const s of [-1, 1]) if (!inBench(z, 1)) solid('lamp', s * 8.9, z, 0.14, 6, { yaw: s > 0 ? -Math.PI / 2 : Math.PI / 2 });
  for (let z = 308; z > -108; z -= rr(8, 13)) for (const s of [-1, 1]) { if (inBench(z, 4) || inBank(s * 7, z) || rnd() < 0.42) continue; parked(s * 7.1, z, s > 0 ? 0 : Math.PI); }
  for (let z = 318; z > -108; z -= rr(6, 11)) for (const s of [-1, 1]) { if (inBench(z, 2) || sc.posts.some(p => Math.abs(p.x - s * 10.4) < 1.4 && Math.abs(p.z - z) < 2)) continue; const k = rnd(); if (k < 0.28) solid('planter', s * 10.6, z, 0.5, 1); else if (k < 0.46) solid('bench', s * 10.5, z, 0.7, 0.8, { yaw: s > 0 ? -Math.PI / 2 : Math.PI / 2 }); else if (k < 0.62) solid('cafeTable', s * 10.5, z, 0.6, 1); else if (k < 0.7) solid('hydrant', s * 9.2, z, 0.25, 0.9); else if (k < 0.76) solid('mailbox', s * 10.4, z, 0.4, 1.2, { yaw: s > 0 ? -Math.PI / 2 : Math.PI / 2 }); else if (k < 0.84) soft('present', s * 10, z, 0.4); }
  for (const [x, z] of [[1.5, 290], [-1.5, 214], [2, 112], [-2.4, 100], [1.5, 34], [-1, -30], [1.8, -92], [-2, 236]]) rail(z % 4 ? 'railDown' : 'railFlat', x, z);
  for (const [a, b, name] of CROSS) { // each cross street: signals, traffic both ways, someone crossing
    const w = b - a, big = name !== 'Artisan Way'; if (big && w >= 15) for (const s of [-1, 1]) solid('signalMast', s * 8.6, s > 0 ? b - 1 : a + 1, 0.2, 5, { yaw: s > 0 ? Math.PI : 0 }); solid('signPost', -8.8, b - 1.2, 0.08, 3);
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) car(rnd() < 0.18 ? (rnd() < 0.5 ? 'bus' : 'van') : pick(['sedan', 'suv', 'hatch', 'pickup'] as VehicleKind[]), { path: 'x', a: -112, b: 88, lane: (a + b) / 2 + s * w * 0.2, v: s * rr(6.5, 9.5), phase: rnd() * 200 + i * 100 }, 0, (a + b) / 2);
    ped(-6, a + 1.4, { path: 'pace', a: -8, b: 8, v: 1.3, phase: rnd() * 20 });
  }
  car('plow', { path: 'z', a: -108, b: 326, lane: -2.4, v: 6.5, phase: 120 }, -2.4, 0, Math.PI); car('plow', { path: 'z', a: -108, b: 326, lane: 2.6, v: 6, phase: 330 }, 2.6, 0, Math.PI);
  car('suv', { path: 'z', a: -108, b: 326, lane: 2.2, v: 7.5, phase: 40 }, 2, 0, Math.PI);
  for (let i = 0; i < 20; i++) { const z = rr(-105, 318), s = rnd() < 0.5 ? -1 : 1; ped(s * 11, z, { path: 'z', a: z - 14, b: z + 14, lane: s * rr(10.9, 11.3), v: (rnd() < 0.5 ? -1 : 1) * rr(0.9, 1.5), phase: rnd() * 60 }); }
  for (const [x, z] of [[-3, 270], [3, 200], [0, 128], [-2, 48], [2, -36], [0, -84]]) { const g = pick(['turkey', 'goose', 'turkey', 'dog'] as AnimalKind[]); for (let i = 0; i < (g === 'dog' ? 1 : 3); i++) beast(g, x + rr(-2.5, 2.5), z + rr(-2, 2)); }
  for (let i = 0; i < 8; i++) beast(i % 2 ? 'squirrel' : 'rat', rr(-8, 8), rr(-100, 310));
  for (const z of [-137, -143.5, -150]) { put('truss', 0, z); for (const s of [-1, 1]) post(s * 4.1, z, 0.45, 8); }
  for (const z of [-125, -121]) for (const s of [-1, 1]) for (let i = 0; i < 2; i++) soft('cone', s * (6 + i * 1.6), z, 0.3);
  solid('xmasTree', 24, -152, 3, 12); for (let i = 0; i < 9; i++) { const t = i / 9 * 6.28; soft('present', 24 + Math.cos(t) * 4.4, -152 + Math.sin(t) * 4.4, 0.45, { yaw: t }); }
  for (let i = 0; i < 26; i++) { const x = rr(-78, 76), z = rr(-172, -135); if (Math.abs(x) < 13 || Math.hypot(x - 24, z + 152) < 8) continue; solid(rnd() < 0.55 ? 'treeLit' : 'tree', x, z, 0.24, 6, { yaw: rnd() * 6 }); }
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) ped(s * (9 + (i % 3) * 0.9), -184 - i * 2.2, { state: 'cheer', flee: 1.2 }, s > 0 ? -Math.PI / 2 : Math.PI / 2);
  for (const s of [-1, 1]) for (let i = 0; i < 8; i++) put('fence', s * 7.4, -180 - i * 3, { yaw: Math.PI / 2 });

  // ---- Marketplace lot, roof and alley; Grand Union ----
  for (let z = 306; z > -120; z -= 17.5) for (let x = -176; x < -108; x += 2.9) {
    const col = Math.floor((x + 181) / 13); if (x + 181 - col * 13 < 5.4 || rnd() < 0.5) continue; // aisles down the hill
    if (nearKick(x, z, 3) || MOUNDS.some(m => Math.hypot((x - m.x) / m.rx, (z - m.z) / m.rz) < 1.35) || movers.some(d => Math.abs(d.hx - x) < 2.5 && Math.abs(d.hz - z) < 5)) continue; parked(x, z, rnd() < 0.5 ? 0 : Math.PI); }
  for (let z = 292; z > -110; z -= 44) for (const x of [-166, -130.5, -114]) { if (nearKick(x, z, 1)) continue; solid('lotLamp', x, z, 0.3, 8); }
  for (const [x, z] of [[-153, 205], [-127, 150], [-166, 92], [-127, 78], [-153, 10], [-114, -8], [-153, -96]]) { put('cartCorral', x, z); mover({ look: {} }, [2.2, 1.1, 5], 'car', false, x, z); }
  for (let i = 0; i < 18; i++) { const x = rr(-178, -108), z = rr(-120, 300); if (!nearKick(x, z)) soft('cart', x, z, 0.5, { yaw: rnd() * 6 }); }
  for (const [x, z] of [[-172, 300], [-146, 228], [-133, 120], [-172, -10], [-133, -70], [-120, 14]]) rail(z % 4 ? 'railDown' : 'railFlat', x, z);
  for (const z of [120, 62, 0, -66]) rail('railDown', z % 4 ? -199 : -192 - (z === 0 ? 14 : 0), z);
  car('plow', { path: 'z', a: -120, b: 322, lane: -146.6, v: 5.5, phase: 200 }, -146, 0, Math.PI); car('plow', { path: 'z', a: -120, b: 322, lane: -93, v: 7, phase: 100 }, -93, 0, Math.PI); car('plow', { path: 'z', a: -120, b: 322, lane: -236, v: 6, phase: 260 }, -236, 0, Math.PI);
  for (let i = 0; i < 6; i++) { const up = i % 2 === 0; car(pick(['sedan', 'suv', 'hatch', 'van'] as VehicleKind[]), { path: 'z', a: -120, b: 322, lane: up ? -90 : -96.5, v: up ? rr(6, 8) : -rr(8, 11), phase: i * 75 + 20 }, -93, 0); }
  for (let z = 310; z > -112; z -= 18) for (const x of [-102.6, -83.4]) if (!inBench(z, 2)) solid(rnd() < 0.5 ? 'treeLit' : 'tree', x, z, 0.24, 6, { yaw: rnd() * 6 });
  for (let i = 0; i < 12; i++) { const z = rr(-105, 145); ped(-180, z, { path: 'z', a: z - 10, b: z + 10, lane: rr(-181, -179), v: rr(0.9, 1.4) * (i % 2 ? 1 : -1), phase: rnd() * 40 }); }
  for (let i = 0; i < 4; i++) { const x = rr(-170, -112), z = rr(-90, 280); for (let j = 0; j < 4; j++) beast(i % 2 ? 'turkey' : 'goose', x + rr(-3, 3), z + rr(-3, 3)); }
  for (let z = 300; z > -120; z -= rr(16, 26)) { const x = rnd() < 0.5 ? rr(-225, -219) : rr(-246, -242), k = rnd(); if (nearKick(x, z)) continue; if (k < 0.4) solid('dumpster', x, z, 1.1, 1.4, { yaw: Math.PI / 2 }); else if (k < 0.7) soft('barrel', x, z, 0.35); else for (let i = 0; i < 3; i++) soft('cone', x + i * 0.9, z, 0.3); }
  for (const z of [200, 60, -60]) rail('railDown', -228, z); for (let i = 0; i < 5; i++) beast('rat', rr(-240, -220), rr(-100, 300));
  for (const z of [-168, 88]) void z; for (let i = 0; i < 10; i++) { const x = rr(-240, -90), z = rr(-172, -138); if (!nearKick(x, z, 4)) solid('tree', x, z, 0.24, 6, { yaw: rnd() * 6 }); }

  // ---- the frozen Mystic ----
  for (let s = 60, i = 0; s < SLED_LEN - 40; s += rr(13, 20), i++) {
    const side = rnd() < 0.5 ? -1 : 1, off = side * rr(4.5, 11.5), [x, z] = lat(s, off); if (nearKick(x, z, 2.2) || (Math.abs(x) < 16 && z > -232) || (Math.abs(x + 140) < 20 && z > -226) || (Math.abs(x + 232) < 18 && z > -226)) continue; const k = rnd();
    if (k < 0.2) sc.holes.push({ x, z, r: rr(1.3, 2.1) }); else if (k < 0.34) solid('iceHut', x, z, 1.5, 2.4, { yaw: rnd() * 6 }); else if (k < 0.46) soft('snowman', x, z, 0.55); else if (k < 0.58) { for (let j = 0; j < 3; j++) soft('cone', x + j, z, 0.3); }
    else if (k < 0.72) { for (let j = 0; j < 4; j++) beast('goose', x + rr(-2, 2), z + rr(-2, 2)); } else if (k < 0.84) ped(x, z, { path: 'pace', a: x - 5, b: x + 5, v: 1.6, phase: rnd() * 9 }); else soft('barrel', x, z, 0.35);
  }
  for (let s = 40; s < SLED_LEN - 30; s += 46) { const o = 8 * Math.sin(s / 41); for (let j = 0; j < 6; j++) { const [x, z] = lat(s + j * 3, o); if (!sc.holes.some(h => Math.hypot(h.x - x, h.z - z) < h.r + 1.5) && !sc.posts.some(p => !p.soft && Math.hypot(p.x - x, p.z - z) < p.r + 1.5)) coin(x, z); } }
  for (let i = 0; i < 46; i++) { const x = rr(-470, 200), z = rnd() < 0.75 ? rr(-312, -301) : rr(-184, -180); if (z > -190 && (Math.abs(x) < 24 || (x > -250 && x < -100))) continue; put(rnd() < 0.6 ? 'pine' : 'tree', x, z, { yaw: rnd() * 6, s: rr(0.8, 1.3) }); }

  // ---- half pipe: coins up the walls and hanging above the coping ----
  for (let i = 0; i < 12; i++) { const side = i % 2 ? 1 : -1, z = PIPE.z0 - 20 - i * 19; for (let j = 0; j < 5; j++) { const a = side * (PIPE.flat + j * (PIPE_LIP - PIPE.flat) / 4.4), q = pipeProfile(a), zz = z - j * 1.5; sc.coins.push({ x: PIPE.x + q.dx - Math.sin(q.ang) * 0.7, y: pipeFloor(zz) + q.dy + 0.9, z: zz, got: false }); }
    const q = pipeProfile(side * PIPE_LIP), zz = z - 9; for (let j = 0; j < 3; j++) sc.coins.push({ x: PIPE.x + q.dx + side * 0.4, y: pipeFloor(zz - j) + q.dy + 1.8 + j * 0.8, z: zz - j, got: false }); }
  for (let z = PIPE.z0 - 8; z > PIPE.z1; z -= 26) for (const s of [-1, 1]) { const x = PIPE.x + s * 13.6; (places.lotLamp ||= []).push({ x: PIPE.x + s * 15.5, y: groundAt(x, z), z, yaw: s > 0 ? 0 : Math.PI }); }

  // ---- coin lines on the street runs ----
  for (const k of KICKERS) if (k.z > -170 && k.len < 20) coinArc(k, k.z > 340 ? 17 : 16);
  for (const b of BANKS) if (b.z1 - b.z0 > 30) { const x = (b.x0 + b.x1) / 2, z = b.z1 - 14; coinLine(x, z, x, z - 16, 6); }
  for (const [x0, z0, x1, z1, n] of [[0, 620, 0, 602, 5], [-140, 620, -140, 602, 5], [-62, 620, -62, 602, 5], [0, 342, 0, 320, 6], [-64, 398, -92, 344, 12], [-3, 256, 3, 238, 6], [0, 186, 0, 170, 5], [3, 74, -3, 60, 5], [0, 22, 3, 8, 5], [-3, -40, 0, -54, 5], [0, -128, 0, -152, 7], [-199, 190, -199, 158, 7], [-199, 130, -199, 105, 6], [-206, 50, -206, 34, 5], [-190, 6, -190, -10, 5], [-199, -84, -199, -104, 5], [-140, 336, -140, 312, 6], [-140, 180, -146, 160, 5], [-120, 110, -126, 90, 5], [-140, -110, -140, -134, 6], [-232, 330, -232, 300, 6], [-232, 90, -232, 70, 5]]) coinLine(x0, z0, x1, z1, n);

  // ---- motion ----
  const saw = (t: number, a: number, b: number) => { const L = b - a, u = ((t % L) + L) % L; return a + u; }, tri = (t: number, a: number, b: number) => { const L = b - a, u = ((t % (2 * L)) + 2 * L) % (2 * L); return u < L ? [a + u, 1] : [b - (u - L), -1]; };
  const update = (time: number, dt: number, px: number, pz: number, pv: number) => {
    for (const d of movers) {
      const m = d.m; if (!m.on) continue;
      if (d.path === 'x') { const x = saw(d.phase + d.v * time, d.a, d.b); m.x = x; m.z = d.lane; m.vx = d.v; m.vz = 0; m.yaw = d.v > 0 ? Math.PI / 2 : -Math.PI / 2; d.scale = Math.min(1, (x - d.a) / 4, (d.b - x) / 4); m.y = groundAt(m.x, m.z); d.sp = Math.abs(d.v); }
      else if (d.path === 'z') { const z = saw(d.phase + d.v * time, d.a, d.b); m.z = z; m.x = d.lane; m.vz = d.v; m.vx = 0; m.yaw = d.v > 0 ? Math.PI : 0; d.scale = Math.min(1, (z - d.a) / 3, (d.b - z) / 3); d.sp = Math.abs(d.v); d.state = 'walk'; if (Math.abs(z - pz) < 220) { m.y = d.look.v ? baseAt(z) : groundAt(m.x, z); if (d.look.v) d.pitch = Math.atan((baseAt(z + 2.4) - baseAt(z - 2.4)) / 4.8) * (d.v > 0 ? 1 : -1); } }
      else if (d.path === 'pace') { const [x, s] = tri(d.phase + d.v * time, d.a, d.b); m.x = x; m.vx = s * d.v; m.vz = 0; m.yaw = s > 0 ? Math.PI / 2 : -Math.PI / 2; d.sp = d.v; d.state = 'walk'; m.y = groundAt(m.x, m.z); }
      if (!m.soft) continue; // living things react to you
      const dx = m.x - px, dz = m.z - pz, dist = Math.hypot(dx, dz);
      if (d.path === 'shy') {
        if (dist < 5 + pv * 0.55 && dz < 3) { const s = dx >= 0 ? 1 : -1; m.x += s * d.flee * dt; m.z -= d.flee * 0.35 * dt; m.yaw = Math.atan2(s, 0.35); m.vx = s * d.flee; m.vz = 0; d.sp = d.flee; d.state = d.look.a === 'goose' && dist < 6 ? 'flap' : 'run'; m.y = groundAt(m.x, m.z); }
        else if (dist > 60) { m.x = d.hx; m.z = d.hz; d.state = 'idle'; d.sp = 0; m.y = groundAt(m.x, m.z); } else { m.vx = m.vz = 0; const w = Math.sin(time * 0.4 + d.hx * 3) > 0.2; d.state = w ? 'walk' : 'idle'; d.sp = w ? 0.4 : 0; if (w) { m.yaw += Math.sin(time * 0.7 + d.hz) * dt; m.x += Math.sin(m.yaw) * 0.4 * dt; m.z -= Math.cos(m.yaw) * 0.4 * dt; m.y = groundAt(m.x, m.z); } }
      } else if (d.look.ped !== undefined && d.path !== 'z') { if (dist < 3 + pv * 0.35 && dz < 2 && d.path !== 'still') { d.state = 'startled'; d.sp = 0; d.phase -= d.v * dt; } }
      else if (d.look.ped !== undefined && dist < 4) d.state = 'startled';
    }
  };
  return { scene: sc, places, movers, update };
}
