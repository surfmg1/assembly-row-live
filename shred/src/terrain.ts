// The hill. One pure function, groundAt(x, z), is the truth for physics, meshes and placement.
// Assembly Row's real street grid is kept, but the ground is tilted: each block drops steeply and each cross street is a
// near-flat bench, so every intersection rolls over into a natural jump, San Francisco style, down to the frozen Mystic.

/** Cross streets as [zNorth, zSouth, name]. */
export const CROSS: [number, number, string][] = [
  [-131, -115, 'Great River Road'], [-68, -56, 'Artisan Way'], [-6, 6, 'Canal Street'], [62, 78, 'Foley Street'], [150, 166, 'Revolution Drive'],
];
export const RIVER_Z = -176, RIVER_Y = 0, TOP_Z = 300;
/** Above the city (z > 330) the hill opens into the Winter Hill slope park, where runs start. */
export const PARK_Z = 335, START_Z = 640;
export const BOUNDS = { x0: -248, x1: 80, z0: -300, z1: 655 };
/** Corridors that must stay open (no buildings): the streets riders use. [x0,x1,z0,z1] */
export const CORRIDORS: [string, number, number, number, number][] = [
  ['Assembly Row', -11.5, 11.5, -131, 330], ['Grand Union Boulevard', -104, -82, -131, 330], ['Marketplace lot', -181, -104, -140, 330],
  ['Middlesex Avenue', -248, -217, -140, 330], ['Track-side street', 58, 80, -131, 170],
];
/** The Marketplace strip: a long low building whose roof is rideable. */
export const STRIP = { x0: -216, x1: -182, z0: -110, z1: 150, h: 8.5 };
/** Half pipe in Draw Seven Park, east of the tracks. Runs from z0 (top) down to z1. */
export const PIPE = { x: 160, z0: 215, z1: -45, flat: 3.2, radius: 6.4, lipAngle: 1.45, deck: 9, mound: 26 };

const STEP = 0.5, ZMIN = -400, N = 2300;
const slopeRaw = (z: number) => {
  if (z < RIVER_Z) return 0;
  if (z >= START_Z - 6) return 0.02;
  if (z >= TOP_Z) return z < PARK_Z ? 0.13 : 0.165;
  if (z >= 250) return 0.24;
  for (const [a, b] of CROSS) if (z >= a && z <= b) return 0.012;
  return 0.175;
};
const table = new Float64Array(N + 1);
{ let acc = 0; const s: number[] = [];
  for (let i = 0; i <= N; i++) s.push(slopeRaw(ZMIN + i * STEP));
  for (let i = 0; i <= N; i++) { let m = 0, k = 0; for (let j = -4; j <= 4; j++) { const v = s[i + j]; if (v !== undefined) { m += v; k++; } } acc += m / k * STEP; table[i] = acc; } }
const lerpTable = (z: number) => { const u = Math.min(N - 1e-6, Math.max(0, (z - ZMIN) / STEP)), i = Math.floor(u), t = u - i; return table[i] * (1 - t) + table[i + 1] * t; };
/** Street level along the stepped hill. */
export const baseAt = (z: number) => lerpTable(z);
const TOP_Y = baseAt(TOP_Z); // unchanged by the park above it
/** Smooth constant grade used east of the tracks (rail line, park). */
export const gradeAt = (z: number) => z < -168 ? 0 : TOP_Y * (z + 168) / (TOP_Z + 168);
export const sstep = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

export interface Mound { x: number; z: number; rx: number; rz: number; h: number }
/** Snow kicker ridden toward -z (yaw 0) unless yaw given: rises over `len`, ends in a lip at (x,z). */
export interface Kicker { x: number; z: number; w: number; len: number; h: number; yaw?: number }
/** Long plowed bank: ridge along z (or x) you can carve like a wave. */
export interface Bank { x0: number; x1: number; z0: number; z1: number; h: number }
export const MOUNDS: Mound[] = [], KICKERS: Kicker[] = [], BANKS: Bank[] = [];

const inStrip = (x: number, z: number) => x > STRIP.x0 && x < STRIP.x1 && z > STRIP.z0 && z < STRIP.z1;
/** Ground without mounds, kickers and banks: use this to seat buildings and props. */
export function plainAt(x: number, z: number): number {
  const e = sstep(80, 88, x);
  let y = e <= 0 ? baseAt(z) : e >= 1 ? gradeAt(z) : baseAt(z) * (1 - e) + gradeAt(z) * e;
  if (z > RIVER_Z - 6 && z < RIVER_Z + 10) y = Math.max(y, 0);
  return y;
}
export const pipeFloor = (z: number) => { const t = Math.min(1, Math.max(0, (z - PIPE.z1) / (PIPE.z0 - PIPE.z1))); return gradeAt(z) + PIPE.mound * t * t * (1.6 - 0.6 * t) + 0.4; };
/** Half-pipe cross-section by arc length a from the centre (signed): offset from centre and height above the floor. */
export function pipeProfile(a: number): { dx: number; dy: number; ang: number } {
  const s = Math.sign(a) || 1, m = Math.abs(a);
  if (m <= PIPE.flat) return { dx: a, dy: 0, ang: 0 };
  const th = Math.min(PIPE.lipAngle, (m - PIPE.flat) / PIPE.radius);
  return { dx: s * (PIPE.flat + PIPE.radius * Math.sin(th)), dy: PIPE.radius * (1 - Math.cos(th)), ang: s * th };
}
export const PIPE_LIP = PIPE.flat + PIPE.radius * PIPE.lipAngle;

export function groundAt(x: number, z: number): number {
  let y = plainAt(x, z);
  if (inStrip(x, z)) return y + STRIP.h;
  for (const m of MOUNDS) { const u = (x - m.x) / m.rx, v = (z - m.z) / m.rz, d = u * u + v * v; if (d < 1) { const k = 1 - d; y += m.h * k * k * (3 - 2 * k); } }
  for (const b of BANKS) {
    if (x <= b.x0 || x >= b.x1 || z <= b.z0 || z >= b.z1) continue;
    const alongZ = b.z1 - b.z0 > b.x1 - b.x0, u = alongZ ? (x - b.x0) / (b.x1 - b.x0) : (z - b.z0) / (b.z1 - b.z0);
    const e = alongZ ? Math.min(z - b.z0, b.z1 - z) : Math.min(x - b.x0, b.x1 - x);
    y += b.h * Math.sin(Math.PI * u) ** 2 * sstep(0, 5, e);
  }
  for (const k of KICKERS) {
    const c = Math.cos(k.yaw || 0), s = Math.sin(k.yaw || 0), dx = x - k.x, dz = z - k.z;
    const back = -(dx * s - dz * c), side = dx * c + dz * s; // distance before the lip, and across
    if (back < 0 || back > k.len || Math.abs(side) > k.w / 2 + 0.8) continue;
    const t = 1 - back / k.len; y += k.h * t * t * (1 - sstep(k.w / 2 - 0.3, k.w / 2 + 0.8, Math.abs(side)));
  }
  return y;
}
/** Unit surface normal. */
export function normalAt(x: number, z: number, e = 0.35): [number, number, number] {
  const dx = (groundAt(x + e, z) - groundAt(x - e, z)) / (2 * e), dz = (groundAt(x, z + e) - groundAt(x, z - e)) / (2 * e), l = Math.hypot(dx, 1, dz);
  return [-dx / l, 1 / l, -dz / l];
}
