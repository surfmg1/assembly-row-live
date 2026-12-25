// Things to grind.
import { J, BLUE, TEAL, PINK, curve, clamp, ease, lerp, smooth, jibHooks, NOTES, type H2 } from './jibs-base';
import { def, steelRail, slideBox, lineRail, post, stickers, ring, at, fine, RAINBOW, RL, RH, type V3, type A3, type Def } from './jibs-parts';
const TAU = Math.PI * 2;

const rainbowRail = def('Rainbow rail', 21.2, 4.8, 10, 18, 'g b k d', j => {
  j.ramp(0, RL, 2.6, RH); const v0 = RL + 0.3, L = 12, A = (t: number) => RH + 0.02 + 1.15 * Math.sin(Math.PI * t) ** 1.2 - 0.25 * t, pts: A3[] = Array.from({ length: 13 }, (_, i) => [0, A(i / 12), v0 + L * i / 12]);
  lineRail(j, pts, 'Rainbow rail', true); const n = 34, q = j.hi ? 9 : 6;
  RAINBOW.forEach((c, i) => { const r = 0.085, off = i * 0.158; j.hard.tube(curve(n, t => { const sq = 1 - 0.055 * i, tt = 0.5 + (t - 0.5) * sq, v = v0 + L * tt; return [0, j.L(v) + A(tt) - r - off, -v]; }), r, { c, wear: i ? 0.25 : 0.6 }, { sides: q }); });
  for (const s of [-1, 1]) for (let i = 1; i < 6; i++) { const t = i / 6, v = v0 + L * t, y = j.L(v) + A(t) - 1.0; if (y > j.g(0, v)) post(j, s * 0.12, v, y, 0.035, { c: '#eceff2', wear: 0.5 }); }
  for (const [v, k] of [[v0 + 0.35, 1], [v0 + L - 0.1, 1.15]] as const) for (let i = 0; i < 7; i++) { const a = i * 0.9, r = i ? 0.55 : 0; j.snowM.ball([Math.cos(a) * r * 1.2, j.g(0, v) + 0.12 + (i ? 0 : 0.12), -v + Math.sin(a) * r * 1.0], [0.42 * k, 0.36 * k, 0.42 * k], { m: 'snow' }, 10, 0.1, i); } // the clouds it comes out of
});

const kinkRail = def('Kink rail', 19.6, 4.4, 10, 22, 'b k d', j => {
  j.ramp(0, RL, 2.4, RH, { dye: TEAL }); const v = RL + 0.3, P: A3[] = [[0, RH + 0.04, v], [0, 1.45, v + 3.2], [0, 0.5, v + 7.4], [0, 1.1, v + 10.8]];
  steelRail(j, P, { r: 0.055, twin: 0.26, look: { c: '#ff8a1c', wear: 0.95 }, posts: [v + 0.5, v + 3.2, v + 5.3, v + 7.4, v + 10.2], name: 'Kink rail', coins: true, soft: false });
  for (const k of [3.2, 7.4]) for (const d of [-0.13, 0.13]) { const p = at(P, v + k); j.hard.tube([[d, j.L(v + k - 0.09) + p[1] - 0.055 + (k < 5 ? -0.02 : 0.02), -(v + k - 0.09)], [d, j.L(v + k + 0.09) + p[1] - 0.055, -(v + k + 0.09)]], 0.063, { c: '#8e9298', m: 'steel', wear: 0.9 }, { sides: 9 }); } // weld collars
  j.hard.box([0.32, j.g(0, v + 5.3) + 0.62, -(v + 5.3)], [0.02, 0.42, 0.62], { c: '#101318' }, 0.004); j.hard.decal('halfcab', [0.334, j.g(0, v + 5.3) + 0.62, -(v + 5.3)], [0, 0, 1], [0, 1, 0], 0.55); j.hard.box([0, j.g(0, v + 5.3) + 0.5, -(v + 5.3)], [0.62, 0.03, 0.05], { c: '#33383f' }, 0.005);
});

const sRail = def('S rail', 23.4, 5, 10, 21, 'b k d', j => {
  j.ramp(0, RL, 2.4, RH); const v0 = RL + 0.3, L = 14.6, P: A3[] = Array.from({ length: 17 }, (_, i) => { const t = i / 16; return [1.15 * Math.sin(TAU * t) * smooth(0, 0.2, t) * smooth(1, 0.8, t), RH + 0.02 + 0.12 * Math.sin(Math.PI * t), v0 + L * t]; });
  steelRail(j, P, { r: 0.085, look: { c: '#f3f4f2', wear: 0.6 }, stripe: t => Math.floor(t * 28) % 2 ? '#d7202b' : '#f4f3ee', posts: [0.8, 3.65, 7.3, 10.9, 13.8].map(a => v0 + a), name: 'S rail', coins: true, sides: 12 });
});

const waterfallBox = def('Waterfall box', 22.6, 6, 10, 22, 'b k d', j => {
  j.ramp(0, RL + 2, 3, 1.25); const v0 = RL + 2.3, P: A3[] = [[0, 1.27, v0]]; let a = 1.27, v = v0; // three shelves with curled drops between them
  const steps = [[2.6, 0.5], [2.6, 0.5], [0, 0]] as const; for (const [flat, drop] of steps) { if (!flat) break; v += flat; P.push([0, a + 0.1, v]); for (let i = 1; i <= 5; i++) { const t = i / 5; P.push([0, a + 0.1 - (drop + 0.1) * ease(t), v + 1.8 * t]); } v += 1.8; a -= drop; } P.push([0, a + 0.12, v + 3.4]);
  slideBox(j, P, 1.0, { top: t => ['#0f6fd1', '#1488de', '#25a4ea', '#1488de'][Math.floor(t * 22) % 4], side: '#1c4f7d', name: 'Waterfall box', sticker: ['mitten', 'latelap', 'slush', 'toad'], coins: true });
  for (const d of [v0 + 2.6, v0 + 7.0]) for (let i = 0; i < 9; i++) { const u = -0.42 + i * 0.105, p = at(P, d + 1.75), y0 = j.L(d + 0.1) + at(P, d + 0.1)[1], y1 = j.L(d + 1.75) + p[1]; void y0; for (const s of [0, 1]) j.snowM.ball([u + 0.04 * s, y1 + 0.0 + 0.03 * j.r(), -(d + 1.7 + 0.12 * j.r() + s * 0.12)], 0.045 + 0.04 * j.r(), { m: 'snow' }, 6); } // foam
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const q = v0 + 2.8 + i * 3.4; j.hard.ball([s * (0.95 + 0.15 * i), j.g(s, q) + 0.1, -q], [0.42, 0.36, 0.5], { c: '#6d7078', m: 'rock', snow: 0.9 }, 9, 0.25, i + 3); }
});

const doubleLine = def('Double line', 31.4, 9.4, 12, 22, 'b k d', j => {
  for (const s of [-1, 1]) j.ramp(0, RL, 2.4, RH, { u: s * 2.4, dye: s < 0 ? BLUE : PINK, name: s < 0 ? 'Double line left' : 'Double line right' });
  const v = RL + 0.3; steelRail(j, [[-2.4, RH, v], [-2.4, RH + 0.05, v + 8]], { r: 0.075, look: { c: '#1fb5b0', wear: 0.8 }, posts: [v + 0.5, v + 4, v + 7.5], name: 'Left one', coins: true });
  slideBox(j, [[2.4, RH, v], [2.4, RH + 0.05, v + 8]], 0.9, { top: '#ff5aa0', side: '#2a2030', name: 'Right one', sticker: ['goblin', 'offpiste', 'slush'] });
  const w = v + 13.5; for (const s of [-1, 1]) j.ramp(w - 6, 6, 2.4, 0.7, { u: s * 2.4, dye: s < 0 ? BLUE : PINK, name: 'Double line two' });
  slideBox(j, [[-2.4, 0.7, w + 0.3], [-2.4, 0.95, w + 4.4], [-2.4, 0.55, w + 9]], 0.9, { top: '#18b7c4', side: '#16303a', name: 'Left two', sticker: ['toad', 'mitten', 'latelap'], coins: true });
  steelRail(j, [[2.4, 0.7, w + 0.3], [2.4, 1.05, w + 4.4], [2.4, 0.55, w + 9]], { r: 0.055, twin: 0.24, look: { c: '#f2f2ee', wear: 0.9 }, posts: [w + 0.8, w + 4.4, w + 8.4], name: 'Right two' });
  for (const [a, y] of [[0, 1], [w - 4, 1]] as const) { void y; j.flag(-4, a + 4, '#1fb5b0'); j.flag(4, a + 4, '#ff5aa0'); }
});

const picnicTableLine = def('Picnic table line', 17.8, 5, 10, 21, 'g b k', j => {
  j.ramp(0, RL, 2.6, 0.86, { dye: '#e8a52a' }); const v0 = RL + 0.35, a = 0.88, T = 2.55, G = 0.75, wood = ['#b98a52', '#a9743f', '#c39a63'];
  for (let i = 0; i < 3; i++) { const v = v0 + i * (T + G) + T / 2; j.onHill(v, () => { const m = j.hard, c = wood[i], y = a * j.cos;
      for (let b = 0; b < 5; b++) m.box([-0.34 + b * 0.17, y - 0.025, 0], [0.155, 0.05, T], { c, m: 'log', wear: 0.8, snow: 0.12 }, 0.01); for (const s of [-1, 1]) for (let b = 0; b < 2; b++) m.box([s * (0.78 + b * 0.16), y - 0.36, 0], [0.145, 0.045, T], { c, m: 'log', snow: 0.95 }, 0.01);
      for (const z of [-0.85, 0.85]) { m.box([0, y - 0.09, z], [0.84, 0.08, 0.045], { c, m: 'log' }, 0.006); m.box([0, y - 0.42, z], [1.9, 0.09, 0.045], { c, m: 'log' }, 0.006); for (const s of [-1, 1]) { m.at([s * 0.48, y - 0.55, z + 0.05], [0, 0, s * 0.42], () => m.box([0, 0, 0], [0.09, 1.25, 0.045], { c, m: 'log' }, 0.006)); } m.box([0, y - 0.3, z * 0.55], [0.07, 0.07, 0.95], { c, m: 'log' }, 0.006, [z > 0 ? -0.55 : 0.55, 0, 0]); }
      for (const s of [-1, 1]) m.box([s * 0.425, y - 0.028, 0], [0.014, 0.058, T + 0.01], { c: '#c5cad0', m: 'steel', wear: 0.4 }, 0.003); // angle iron on the edges
      m.decal((['latelap', 'toad', 'goblin'] as const)[i], [0.08, y + 0.004, 0.4 - i * 0.3], [1, 0, 0.15], [0.15, 0, -1], 0.34); });
    for (const s of [-1, 1]) j.drift(s * 0.75, v, 0.5, 1.35, 0.2); }
  const e = v0 + 3 * T + 2 * G; lineRail(j, [[0, a, v0], [0, a, e]], 'Table line', true); j.box(-0.4, 0.4, v0 + 0.4, e - 0.1, v => j.g(0, v) - 1, v => j.L(v) + a - 0.12);
  j.prop('snowman', 1.9, v0 + 4.2, { yaw: -Math.PI / 2 }); j.prop('barrel', -1.95, v0 + 7.4); const y = j.L(v0 + 4) + a - 0.36; for (let i = 0; i < 3; i++) { const v = v0 + 3.4 + i * 0.25; j.hard.cyl([0.92, y + 0.02 + (v0 + 4 - v) * -j.slope, -v], 0.045, 0.1, { c: ['#c22', '#1b7f8c', '#eee'][i], wear: 0.2 }, 10); }
});

const propaneTankBonk = def('Propane tank', 14.4, 5.2, 10, 21, 'b k d', j => {
  j.ramp(0, RL, 2.8, 1.05, { dye: '#e0262c' }); const v = RL + 1.7, r = 0.62, a = 1.32, T = 4.4; let wob = 0, last = 0, hit = 0;
  j.onHill(v + T / 2, () => { const m = j.hard, y = a * j.cos - r, body = { c: '#eef0ee', wear: 0.5 } as const; m.tube(curve(22, t => { const x = (t - 0.5) * 2; return [0, y, -x * T / 2]; }), t => { const x = Math.abs(t - 0.5) * T, e = x - (T / 2 - r * 0.62); return e <= 0 ? r : r * Math.sqrt(Math.max(0.0004, 1 - (e / (r * 0.62)) ** 2)); }, body, { sides: j.hi ? 22 : 14, cap: false });
    for (const z of [-1.25, 1.25]) { m.tube(ring([0, y, z], r + 0.008, 'z', 24), 0.022, { c: '#8f969c', m: 'steel' }, { sides: 6, closed: true, up: [0, 0, 1], flat: 1 }); for (const s of [-1, 1]) m.box([s * 0.32, y - r - 0.14, z], [0.12, 0.75, 0.16], { c: '#3a3f46', wear: 0.8 }, 0.015); m.box([0, y - r + 0.02, z], [0.95, 0.1, 0.18], { c: '#3a3f46', wear: 0.8 }, 0.015); }
    for (const s of [-1, 1]) { m.sheet((p, q) => { const an = (q - 0.5) * 0.92 + 0.22, R = r + 0.007; return [s * Math.cos(an) * R, y + Math.sin(an) * R, s * (0.5 - p) * 2.2]; }, 2, 5, { c: '#c3262b', wear: 0.5 }, { size: [2.2, 0.6] }); m.decal('propane', [s * (r + 0.012), y + 0.14, 0], [0, 0, -s], [-s * 0.21, 0.98, 0], 1.15); m.decal('diamond', [s * (r * 0.985 + 0.012), y + 0.1, -s * 1.62], [0, 0, -s], [-s * 0.17, 0.98, 0], 0.42); }
    m.cyl([0, y + r * 0.75, 1.62], 0.13, 0.16, { c: '#d8dadb', wear: 0.4 }, 12); m.cyl([0, y - r * 0.2, T / 2 - 0.02], 0.06, 0.05, { c: '#b8860b', m: 'steel' }, 8); m.at([0.15, y + 0.28, T / 2 - 0.12], [Math.PI / 2, 0, 0], () => m.cyl([0, 0, 0], 0.09, 0.03, { c: '#f5f5f0' }, 12)); });
  for (const s of [-1, 1]) { j.drift(s * 0.5, v + T / 2, 0.8, 2.2, 0.32); } lineRail(j, [[0, a, v + 0.2], [0, a, v + T - 0.2]], 'Tank bonk', true); j.box(-r + 0.12, r - 0.12, v + 0.3, v + T - 0.2, q => j.g(0, q) - 1, q => j.L(q) + a - 0.35);
  j.gap('Over the tank', 0, v - 0.6, v + T + 0.6, 1.6, 450); void last; void wob; void hit;
  let cd = 0; j.tick((_t, dt, u, w, y, sp) => { cd = Math.max(0, cd - dt); if (cd > 0 || Math.abs(u) > 0.9 || w < v - 0.3 || w > v + T) return; const top = j.L(w) + a; if (y < top + 0.3 && y > top - 0.6) { cd = 2.5; jibHooks.onBonk?.('tank', ...j.world(0, top, w), sp); } });
});

const neonLoopRail = def('Neon loop rail', 28.5, 6, 10, 22, 'b k d', j => {
  const ch = j.lights(); j.ramp(0, RL, 2.6, RH, { dye: '#ff2ad0' }); const v0 = RL + 0.3, L = 19.5, P: A3[] = Array.from({ length: 14 }, (_, i) => { const t = i / 13; return [0, RH + 0.03 + 0.55 * Math.sin(Math.PI * t) ** 2 + 0.12 * Math.sin(TAU * 1.5 * t) * t * (1 - t) * 4, v0 + L * t]; });
  steelRail(j, P, { r: 0.075, look: { c: '#20242c', wear: 0.6 }, posts: [0.6, 6.4, 13, 19].map(a => v0 + a), name: 'Neon rail', coins: true }); const F = fine(P, 0.4);
  for (const s of [-1, 1]) j.hard.tube(F.map(p => [s * 0.085, j.L(p[2]) + p[1] - 0.11, -p[2]] as V3), 0.026, { c: s < 0 ? '#ff2ad0' : '#22e8ff', m: 'glow', ch: 23 }, { sides: 6 });
  const R = 2.35, N = 5, seg = j.hi ? 26 : 18; // a coil of neon that winds round the line you ride
  for (let q = 0; q < N * 4; q++) j.hard.tube(curve(Math.round(seg / 4) + 1, t => { const f = (q + t) / (N * 4), a = f * N * TAU + Math.PI * 1.5, v = v0 + 1.2 + (L - 2.4) * f, p = at(P, v); return [Math.cos(a) * R, j.L(v) + p[1] + 1.05 + Math.sin(a) * R * 0.96, -v]; }), 0.05, { c: ['#ff2ad0', '#b43cff', '#4b6bff', '#22e8ff'][q % 4], m: 'glow', ch: 1 + q }, { sides: 7, cap: false });
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const v = v0 + 3 + i * 4.4, u = s * 2.5; j.hard.tube([[u, j.g(u, v) - 0.3, -v], [u, j.L(v) + 1.9, -v], [u - s * 0.35, j.L(v) + 2.9, -v]], 0.045, { c: '#20242c', wear: 0.5 }, { sides: 7 }); j.foot(u, v, 0.32); }
  j.tick((t, _d, _u, v) => { const f = (v - v0 - 1.2) / (L - 2.4) * N * 4; for (let q = 0; q < N * 4; q++) { const d = Math.abs(q - f), run = 0.65 + 0.35 * Math.sin(t * 3 - q * 0.8); ch[1 + q] = run + 2.4 * Math.max(0, 1 - d / 2.2); } ch[23] = 0.9 + 0.1 * Math.sin(t * 40) * (Math.sin(t * 0.7) > 0.96 ? 1 : 0); });
  j.light(0, v0 + L / 2, 8, 0.7);
});

/** Long ramp up, landing, flight of steps down with a rail each side: shared by piano and escalator. */
interface Flight { v0: number; v1: number; a0: number; a1: number; w: number; H: H2; y(v: number): number }
function stairs(j: J, name: string, w: number, a0: number, n: number, run: number, lip = 12.5, dye = BLUE): Flight {
  const v0 = lip + 1.6, v1 = v0 + n * run, a1 = 0.22, y = (v: number) => j.L(v) + (v <= v0 ? a0 : lerp(a0, a1, clamp((v - v0) / (v1 - v0)))); j.ramp(0, lip, w, a0, { shape: ease, dye, end: a0 });
  const H: H2 = (u, v) => Math.abs(u) > w / 2 ? -60 : y(v); j.patch(-w / 2, w / 2, lip - 0.1, v1 + 0.2, H, name, 0.6); return { v0, v1, a0, a1, w, H, y };
}
const handrail = (j: J, f: Flight, u: number, up: number, look: { c: string; m?: 'paint' | 'steel' | 'rubber' }, r: number, name: string) => { const e = f.v1 + 0.5, P: A3[] = [[u, f.a0 + up, f.v0 - 1.2], [u, f.a0 + up, f.v0], [u, f.a1 + up, f.v1], [u, f.a1 + up, e]]; steelRail(j, P, { r, look: { wear: 0.7, ...look }, name, coins: u > 0 }); return P; };

const pianoStairs = def('Piano stairs', 27.4, 8.6, 12, 12, 'g b k d', j => {
  const ch = j.lights(), n = 10, run = 1.15, w = 4.6, f = stairs(j, 'Piano stairs', w, 1.9, n, run, 13, '#111318'), m = j.hard; for (let i = 1; i < 23; i++) ch[i] = 0;
  const Y = (i: number) => f.y(f.v0 + (i + 0.5) * run), glow = ['#ff4b5c', '#ff8a2b', '#ffd12e', '#7ddb3b', '#26c77d', '#22c6d6', '#2f8bff', '#6a5cff', '#b14bff', '#ff4bc8'];
  m.box([0, f.y(f.v0) - 0.12, -(f.v0 - 0.8)], [w, 0.2, 1.7], { c: '#15161a', m: 'gloss' }, 0.03); for (let i = 0; i < n; i++) { const v = f.v0 + (i + 0.5) * run, y = Y(i) + 0.03; // white key as a tread, black keys at the back edge, a light bar under the nose
    for (let q = 0; q < 1; q++) m.box([0, y - 0.09, -v], [w, 0.18, run - 0.035], { c: '#f6f3ea', m: 'gloss', ch: 0 }, 0.025); m.box([0, y + 0.002, -v], [w * 0.96, 0.012, run * 0.82], { c: glow[i], m: 'glow', ch: 1 + i }, 0); m.box([0, y - 0.13, -(v + run / 2 - 0.0)], [w - 0.1, 0.05, 0.03], { c: glow[i], m: 'glow', ch: 11 + i }, 0); m.box([0, y - 0.42, -(v + run / 2 - 0.12)], [w - 0.06, 0.5, 0.06], { c: '#101114', m: 'gloss' }, 0.01);
    if (![2, 6, 9].includes(i)) for (const s of [-1, 1]) m.box([s * (w * 0.5 - 0.62), y + 0.045, -(v + run * 0.5)], [1.05, 0.07, 0.5], { c: '#0c0d10', m: 'gloss' }, 0.02); m.decal('note', [w * 0.1 * (i % 2 ? 1 : -1), y + 0.012, -v + 0.1], [1, 0, 0], [0, 0, -1], 0.3, { m: 'gloss' }); }
  for (const s of [-1, 1]) { m.sheet((a, t) => { const v = lerp(f.v0 - 1.6, f.v1 + 0.1, t), hi = f.y(v) + 0.06, lo = Math.min(hi - 0.1, j.g(s * w / 2, v) - 0.2); return [s * (w / 2 + 0.06), s > 0 ? lerp(lo, hi, a) : lerp(hi, lo, a), -v]; }, 1, 14, { c: '#101116', m: 'gloss', wear: 0 }, { size: [1.5, 13] }); m.tube(fine([[s * (w / 2 + 0.06), 0, f.v0 - 1.6], [s * (w / 2 + 0.06), 0, f.v0], [s * (w / 2 + 0.06), 0, f.v1 + 0.1]], 1).map(p => [p[0], f.y(p[2]) + 0.06, -p[2]] as V3), 0.045, { c: '#d8b45a', m: 'steel', wear: 0.2 }, { sides: 8 });
    const P = handrail(j, f, s * (w / 2 + 0.36), 0.62, { c: '#c71f2d' }, 0.075, s < 0 ? 'Bass rail' : 'Treble rail'); for (let v = f.v0 - 0.9; v < f.v1 + 0.4; v += 2.4) post(j, P[0][0], v, j.L(v) + at(P, v)[1] - 0.1, 0.045, { c: '#d8b45a', m: 'steel', wear: 0.3 }); }
  let on = -1; const lit = new Float32Array(n); j.tick((t, dt, u, v, y) => { const i = Math.floor((v - f.v0) / run), over = i >= 0 && i < n && Math.abs(u) < w / 2 + 0.8 && y > Y(i) - 0.6 && y < Y(i) + 1.6; if (over && i !== on) { on = i; lit[i] = 3; jibHooks.onNote?.(n - 1 - i, NOTES[n - 1 - i], ...j.world(0, Y(i), f.v0 + (i + 0.5) * run)); } else if (!over) on = -1; for (let q = 0; q < n; q++) { lit[q] *= Math.exp(-dt * 1.8); const idle = 0.16 * Math.max(0, Math.sin(t * 1.4 - q * 0.6)) ** 4; ch[1 + q] = 0.02 + lit[q] + idle; ch[11 + q] = 0.8 + lit[q]; } });
});

const escalatorRail = def('Escalator', 27, 6.6, 12, 12, 'k d t', j => {
  const ch = j.lights(), w = 2.6, n = 26, run = 0.42, f = stairs(j, 'Escalator', w, 2.0, n, run, 13.5, '#ff4fd8'), m = j.hard, dv = f.v1 - f.v0;
  for (let i = 0; i < n; i++) { const v = f.v0 + (i + 0.5) * run, y = f.y(v) - 0.01; m.box([0, y - 0.03, -v], [w - 0.1, 0.06, run], { c: '#8b9198', m: 'steel', wear: 0.6 }, 0.006); m.box([0, y - 0.16, -(v + run / 2)], [w - 0.1, 0.28, 0.02], { c: '#5d636b', m: 'steel', wear: 0.7 }, 0); m.box([0, y + 0.003, -(v + run / 2 - 0.025)], [w - 0.12, 0.012, 0.04], { c: '#ffd21f', m: 'glow', ch: 1 + (i % 3) }, 0); if (j.hi) for (let q = 0; q < 9; q++) m.box([-w / 2 + 0.25 + q * (w - 0.5) / 8, y + 0.006, -v + 0.03], [0.05, 0.014, run * 0.72], { c: '#4a4f57', m: 'steel' }, 0); }
  m.box([0, f.y(f.v0) - 0.05, -(f.v0 - 0.8)], [w, 0.1, 1.66], { c: '#9ba1a8', m: 'panel', wear: 0.7 }, 0.01);
  for (const s of [-1, 1]) { const u = s * (w / 2 + 0.16), side = (a: number, b: number, l: { c: string; m: 'panel' | 'glass' | 'glow'; ch?: number }, d: number) => m.sheet((p, t) => { const v = lerp(f.v0 - 1.6, f.v1 + 0.6, t), hi = f.y(v) + b, lo = a < -5 ? j.g(u, v) - 0.2 : f.y(v) + a; return [u + d, s > 0 ? lerp(lo, hi, p) : lerp(hi, lo, p), -v]; }, 1, 16, l, { size: [1.6, dv + 2] });
    side(-9, 0.12, { c: '#c4c8cd', m: 'panel' }, s * 0.14); side(0.12, 0.72, { c: '#131722', m: 'glass' }, s * 0.02); side(0.13, 0.2, { c: s < 0 ? '#ff4fd8' : '#23e5ff', m: 'glow', ch: 22 }, s * 0.03); m.tube(fine([[u, 0, f.v0 - 1.6], [u, 0, f.v0], [u, 0, f.v1], [u, 0, f.v1 + 0.6]], 0.8).map(p => [p[0] + s * 0.02, f.y(p[2]) + 0.12, -p[2]] as V3), 0.05, { c: '#d5d8db', m: 'steel' }, { sides: 6 });
    const P = handrail(j, f, u, 0.78, { c: '#1a1b1f', m: 'rubber' }, 0.075, s < 0 ? 'Up side' : 'Down side'); void P; m.tube(ring([u, f.y(f.v0 - 1.2) + 0.42, -(f.v0 - 1.25)], 0.36, 'x', 12, -Math.PI / 2, Math.PI / 2).map(p => p as V3), 0.07, { c: '#1a1b1f', m: 'rubber' }, { sides: 8 }); }
  m.at([-0.25, f.y(f.v0 - 0.7) + 0.62, -(f.v0 - 1.0)], [-0.1, 0.3, 0.06], () => { m.box([0, 0, 0], [0.02, 0.02, 0.02], {}, 0); }); m.at([w / 2 + 0.32, f.y(f.v0 + 1.4) - 0.35, -(f.v0 + 1.4)], [0, Math.PI / 2, 0], () => m.decal('order', [0, 0, 0.005], [1, -j.slope, 0], [0, 1, 0], 1.0)); m.at([-w / 2 - 0.32, f.y(f.v0 + 1.4) - 0.35, -(f.v0 + 1.4)], [0, -Math.PI / 2, 0], () => m.decal('level99', [0, 0, 0.005], [1, j.slope, 0], [0, 1, 0], 1.1));
  j.tick((t, _d, _u, v) => { const near = v > f.v0 - 3 && v < f.v1 + 2 ? 1 : 0; for (let q = 0; q < 3; q++) ch[1 + q] = 0.25 + (1 + near) * (Math.floor(t * 6) % 3 === q ? 1 : 0); ch[22] = 0.8 + 0.4 * near + (Math.sin(t * 31) * Math.sin(t * 1.3) > 0.9 ? -0.5 : 0); });
});

const crystalRail = def('Crystal rail', 22, 7, 10, 21, 'k d t', j => {
  const ch = j.lights(), m = j.hard; j.ramp(0, RL, 2.6, RH, { dye: '#19d3c5' }); const v0 = RL + 0.3, L = 13, P: A3[] = Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [0.25 * Math.sin(t * 5), RH + 0.02 + 0.5 * Math.sin(Math.PI * t * 0.9), v0 + L * t]; });
  const F = fine(P, 0.5); m.tube(F.map(p => [p[0], j.L(p[2]) + p[1] - 0.12, -p[2]] as V3), t => 0.13 - 0.04 * smooth(0.85, 1, t), { c: '#5fe6da', m: 'ice', ch: 1 }, { sides: 6 }); lineRail(j, P, 'Crystal rail', true);
  const shard = (u: number, v: number, h: number, r: number, tilt: number, dir: number, c: string, k: number) => { const g = Math.min(j.g(u, v), j.L(v)) - 0.4; m.at([u, g, -v], [Math.sin(dir) * tilt, dir * 3, Math.cos(dir) * tilt], () => { const o: V3[] = [], n = 6; for (let i = 0; i < n; i++) { const a = i / n * TAU, q = r * (0.8 + 0.35 * Math.abs(Math.sin(i * 2.7 + u))); o.push([Math.cos(a) * q, 0, Math.sin(a) * q]); } const tip: V3 = [r * 0.25, h + 0.4, r * 0.1], sh = h * 0.72 + 0.4;
      for (let i = 0; i < n; i++) { const a = o[i], b = o[(i + 1) % n], A: V3 = [a[0] * 0.92, sh * (0.92 + 0.12 * Math.sin(i * 3)), a[2] * 0.92], B: V3 = [b[0] * 0.92, sh * (0.92 + 0.12 * Math.sin(((i + 1) % n) * 3)), b[2] * 0.92], l = { c, m: 'ice', ch: k } as const; m.quad(b, a, A, B, l, { shade: [0.75, 1] }); m.quad(B, A, tip, tip, l, { shade: [1, 1.1] }); } }); j.drift(u, v, r * 1.8, r * 1.8, r * 0.7); };
  const C = ['#46d9cf', '#6f8cff', '#a56bff', '#37b7ff']; for (let i = 0; i < 9; i++) { const v = v0 + 0.8 + i * 1.5, p = at(P, v), s = i % 2 ? 1 : -1; shard(p[0] + s * 0.1, v, p[1] - 0.08, 0.17, 0.05 * s, i, C[i % 4], 2 + i); for (let q = 0; q < 3; q++) { const u = s * (1.1 + q * 0.55 + j.r() * 0.4); shard(u, v + j.rr(-0.5, 0.5), 0.6 + q * 0.5 + j.r() * 1.0, 0.13 + 0.1 * q, 0.25 + 0.2 * j.r(), s > 0 ? Math.PI + j.rr(-0.6, 0.6) : j.rr(-0.6, 0.6), C[(i + q) % 4], 2 + i); } }
  j.light(0, v0 + 6, 6, 0.4); j.tick((t, _d, _u, v, y) => { const on = y > j.L(v) + 0.4 && v > v0 && v < v0 + L ? 1 : 0; ch[1] = 0.5 + on * 1.2; for (let i = 0; i < 9; i++) { const d = Math.abs(v - (v0 + 0.8 + i * 1.5)); ch[2 + i] = 0.25 + 0.2 * Math.sin(t * 1.3 + i) + 2.2 * Math.max(0, 1 - d / 3); } });
});

const logSlide = def('Giant log', 25.8, 6, 10, 22, 'g b k d', j => {
  j.ramp(0, 11, 3, 1.4, { shape: ease }); const v0 = 11.4, L = 14, r = 0.78, a = 1.42, m = j.hard, R = (t: number) => r * (1 - 0.3 * t), Y = (t: number) => j.L(v0 + L * t) + a - 0.02; // top shaved flat and waxed blonde by many boards
  const bark = { c: '#6f4a30', m: 'bark', snow: 0.35 } as const; m.sheet((s, t) => { const rr = R(t) * (1 + 0.05 * Math.sin(s * 19 + t * 7)), an = lerp(Math.PI / 2 - 0.62, -Math.PI * 1.5 + 0.62, s), cy = Y(t) - R(t) * Math.sin(Math.PI / 2 - 0.62); return [Math.cos(an) * rr, cy + Math.sin(an) * rr, -(v0 + L * t)]; }, j.hi ? 22 : 14, 26, bark, { size: [4.6, L] });
  m.sheet((s, t) => { const w = R(t) * Math.cos(Math.PI / 2 - 0.62) * 1.0; return [(s - 0.5) * 2 * w, Y(t) + 0.015 * Math.sin(s * Math.PI) + 0.012 * Math.sin(t * 60) * Math.sin(s * 9), -(v0 + L * t)]; }, 5, 30, { c: '#dcb27a', m: 'log', wear: 0.7, snow: 0.06 }, { size: [0.9, L] });
  for (const [t, g] of [[0, 1], [1, -1]] as const) { const cy = Y(t) - R(t) * 0.81, rr = R(t); for (let k = 0; k < 6; k++) { const a0 = rr * (1 - k / 6), a1 = rr * (1 - (k + 1) / 6); m.sheet((s, q) => { const an = s * TAU * g, x = lerp(a0, a1, q), top = Y(t); return [Math.cos(an) * x, Math.min(top - 0.005, cy + Math.sin(an) * x), -(v0 + L * t) + g * 0.004 * k]; }, 20, 1, { c: k % 2 ? '#c99a62' : '#a87443', m: 'matte' }, { wrap: true }); } }
  for (const [t, an, l] of [[0.22, 0.15, 1.1], [0.36, 2.9, 1.5], [0.55, 0.3, 1.3], [0.7, 3.0, 0.9], [0.84, 0.1, 1.2]]) { const v = v0 + L * t, cy = Y(t) - R(t) * 0.8, d: V3 = [Math.cos(an), Math.sin(an) * 0.5 + 0.12, -0.55]; m.tube(curve(5, q => [d[0] * (R(t) * 0.7 + l * q), cy + d[1] * l * q - 0.1 * q * q, -v + d[2] * l * q]), q => 0.12 * (1 - 0.55 * q), bark, { sides: 7 }); }
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) j.drift(s * r * 0.95, v0 + 1.5 + i * 3.6, 0.55, 1.9, 0.38); j.rail([[0, Y(0.01) + 0.02, v0], [0, Y(1), v0 + L]], 'Log slide', true); j.box(-r + 0.1, r - 0.1, v0 + 0.5, v0 + L, v => j.g(0, v) - 1, v => j.L(v) + a - 0.3);
  m.decal('toad', [0.0, Y(0.08) + 0.03, -(v0 + 1.4)], [1, 0, 0], [0, 0, -1], 0.3);
});

const buriedTorii = def('Snowed-in torii', 20.6, 13, 10, 20, 'b k', j => { // ride through the gate with respect; the grind is the plain timber rail beside the path
  const m = j.hard, v = 9, W = 5.2, top = 3.35, red = { c: '#d1391f', m: 'log', wear: 0.25, snow: 0.5 } as const, blk = { c: '#191a1d', wear: 0.3, snow: 1 } as const, Y = Math.max(j.g(-W / 2, v), j.g(W / 2, v), j.g(0, v));
  for (const s of [-1, 1]) { const u = s * W / 2, g = j.g(u, v); m.tube([[u * 1.05, g - 0.5, -v], [u, Y + top, -v]], t => 0.24 - 0.03 * t, red, { sides: 16 }); j.drift(u, v, 1.0, 1.3, 0.75); j.box(u - 0.2, u + 0.2, v - 0.2, v + 0.2, g - 1, Y + top); }
  const beam = (y: number, w: number, h: number, d: number, up: number, l: typeof red | typeof blk) => m.sheet((s, t) => { const a = t * TAU + Math.PI / 4, k = Math.SQRT2, x = (s - 0.5) * w, cy = y + up * ((s - 0.5) * 2) ** 2 * h, c = Math.max(-1, Math.min(1, Math.cos(a) * k)), q = Math.max(-1, Math.min(1, Math.sin(a) * k)); return [x, cy + q * h / 2, -v - c * d / 2 * (q > 0 ? 1.08 : 1)]; }, 16, 24, l, { size: [w, 1.2] });
  beam(Y + top - 0.75, W + 1.0, 0.24, 0.2, 0, red); beam(Y + top + 0.12, W + 2.1, 0.3, 0.34, 0.55, red); beam(Y + top + 0.36, W + 2.5, 0.2, 0.5, 0.95, blk); m.box([0, Y + top - 0.33, -v], [0.34, 0.62, 0.12], blk, 0.02);
  for (const s of [-1, 1]) for (const [y, w] of [[top - 0.75, W + 1.0]] as const) { m.box([s * (W / 2 + 0.0), Y + y + 0.17, -v], [0.36, 0.09, 0.42], red, 0.01); void w; } j.snowM.sheet((s, t) => { const x = (s - 0.5) * (W + 2.5), a = t * Math.PI; return [x, Y + top + 0.45 + 0.95 * 0.2 * ((s - 0.5) * 2) ** 2 + Math.sin(a) * (0.22 + 0.05 * Math.sin(x * 2.1)), -v + Math.cos(a) * -0.3]; }, 18, 6, { m: 'snow' }, { size: [7, 1] });
  m.tube(curve(24, t => [(t - 0.5) * (W - 0.4), Y + top - 1.0 - 0.16 * Math.sin(Math.PI * t), -v + 0.17]), t => 0.045 + 0.05 * Math.sin(Math.PI * t), { c: '#d8c48d', m: 'log', wear: 0.4 }, { sides: 9 }); for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 1.05, y = Y + top - 1.0 - 0.16 * Math.sin(Math.PI * (x / (W - 0.4) + 0.5)) - 0.08; for (let q = 0; q < 3; q++) m.box([x + (q % 2) * 0.09, y - 0.1 - q * 0.15, -v + 0.19 + q * 0.006], [0.13, 0.17, 0.006], { c: '#fbfaf5', m: 'matte' }, 0, [0, 0, q % 2 ? 0.25 : -0.12]); }
  j.coins(Array.from({ length: 5 }, (_, i) => [0, j.g(0, v - 3 + i * 1.6) + 0.9, v - 3 + i * 1.6]));
  const u = 4.4, P: A3[] = [[u, RH, RL + 0.3], [u, RH + 0.05, RL + 12]]; j.ramp(0, RL, 2.2, RH, { u, dye: null }); steelRail(j, P, { r: 0.11, look: { c: '#a87b4d', m: 'log', wear: 0.9, snow: 0.15 }, name: 'Timber side rail', sides: 10, posts: [] }); for (let i = 0; i < 5; i++) post(j, u, RL + 1 + i * 2.7, j.L(RL + 1 + i * 2.7) + RH - 0.14, 0.085, { c: '#7d5a39', m: 'log', snow: 0.3 });
  for (const s of [-1, 1]) { const x = s * 3.5, q = v - 2.6, g = j.g(x, q), st = { c: '#8b8d8c', m: 'concrete', snow: 1 } as const; if (s > 0) continue; m.box([x, g + 0.2, -q], [0.6, 0.5, 0.6], st, 0.04); m.cyl([x, g + 0.4, -q], 0.13, 0.75, st, 10, 0.11); m.box([x, g + 1.2, -q], [0.52, 0.12, 0.52], st, 0.03); m.box([x, g + 1.42, -q], [0.3, 0.32, 0.3], { c: '#ffb45e', m: 'glow' }, 0.01); for (const a of [-1, 1]) for (const b of [-1, 1]) m.box([x + a * 0.17, g + 1.42, -q + b * 0.17], [0.07, 0.34, 0.07], st, 0.01); m.tube([[x, g + 1.56, -q], [x, g + 1.9, -q]], t => 0.44 * (1 - t) ** 1.6 + 0.05, st, { sides: 6, up: [0, 0, 1] }); j.drift(x, q, 0.6, 0.6, 0.3); j.light(x, q, 4, 0.7); }
});

const ribTunnel = def('Rib tunnel', 26.8, 8, 10, 21, 'k d t', j => { // something enormous lay down here a long time ago, on its back
  const m = j.hard; j.ramp(0, RL, 2.8, RH, { dye: '#ff8a3c' }); const v0 = RL + 0.4, L = 18, P: A3[] = Array.from({ length: 10 }, (_, i) => { const t = i / 9; return [0.35 * Math.sin(t * 4.2), RH + 0.02 + 0.32 * Math.sin(Math.PI * t), v0 + L * t]; }), bone = { c: '#e6dcc4', m: 'bone', snow: 0.45 } as const;
  lineRail(j, P, 'Spine line', true); const F = fine(P, 0.3); m.tube(F.map(p => [p[0], j.L(p[2]) + p[1] - 0.16, -p[2]] as V3), t => 0.14 + 0.02 * Math.sin(t * L * 7), { ...bone, snow: 0, wear: 0.6 }, { sides: 9 });
  const N = 17; for (let i = 0; i < N; i++) { const v = v0 + 0.5 + i * (L - 1) / (N - 1), p = at(P, v), y = j.L(v) + p[1] - 0.2, k = 0.55 + 0.45 * Math.sin(Math.PI * (0.15 + 0.75 * i / (N - 1))); m.tube([[p[0], y, -v + 0.27], [p[0], y - 0.02, -v + 0.12], [p[0], y - 0.02, -v - 0.12], [p[0], y, -v - 0.27]], t => 0.16 + 0.08 * Math.sin(Math.PI * t), bone, { sides: 10 }); for (const s of [-1, 1]) m.tube([[p[0] + s * 0.1, y - 0.02, -v], [p[0] + s * 0.42 * k, y - 0.1, -v - 0.16]], t => 0.085 * (1 - 0.6 * t), bone, { sides: 6 }); m.tube([[p[0], y - 0.1, -v], [p[0], j.g(p[0], v) - 0.2, -v]], 0.11, bone, { sides: 6 });
    if (i % 2 === 0) for (const s of [-1, 1]) { const H = 3.9 * k, W = 2.7 * (0.6 + 0.4 * k), broke = (i === 6 && s > 0) || (i === 12 && s < 0) ? 0.55 : 1; m.tube(curve(j.hi ? 14 : 9, t => { const q = t * broke, a = q * 2.45; return [p[0] + s * (0.25 + W * Math.sin(a) ** 0.85 * (1 - 0.12 * q)), y - 0.15 + H * (1 - Math.cos(a)) * 0.52, -v + 0.5 * q * q]; }), t => (0.13 + 0.05 * Math.sin(t * 3)) * (1 - 0.62 * t * broke), bone, { sides: 8 }); j.drift(p[0] + s * 1.5, v, 0.9, 0.7, 0.3); } }
  j.gap('Through the ribs', 0, v0 + 1, v0 + L - 1, 2, 500);
});

export const RAILS = { rainbowRail, kinkRail, sRail, waterfallBox, doubleLine, picnicTableLine, propaneTankBonk, neonLoopRail, pianoStairs, escalatorRail, crystalRail, logSlide, buriedTorii, ribTunnel } satisfies Record<string, Def>; void stickers; void PINK;
