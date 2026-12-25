// Things built out of snow: big jumps, walls, bowls and one doughnut.
import { J, BLUE, TEAL, PINK, BURIED, curve, clamp, ease, kick, lerp, smooth, type H2 } from './jibs-base';
import { def, flightCoins, lipRise, type V3, type Def } from './jibs-parts';
const TAU = Math.PI * 2;
/** Table with a rounded knuckle and a landing: a over the hill line from v0, flat to vk, back on the snow at v1. */
function table(j: J, v0: number, vk: number, v1: number, a: number, w: number, o: { u?: number; name?: string; dye?: string } = {}): H2 {
  const c = o.u ?? 0, A = (v: number) => v < vk ? a : a * (1 - smooth(0, 1, (v - vk) / (v1 - vk)) * 0.35 - 0.65 * clamp((v - vk) / (v1 - vk))), H: H2 = (u, v) => { const x = j.flank(u - c, w, A(v)); return x === BURIED ? BURIED : lerp(j.L(v), j.g(u, v), smooth(vk, v1, v)) + x - 0.02; }, m = w / 2 + 0.35 + a * 0.85;
  j.snow(c - m, c + m, v0, v1, H, { nu: Math.round(m * 3), us: [c - w / 2, c + w / 2, c - w / 2 - 0.4, c + w / 2 + 0.4, c - m + 0.3, c + m - 0.3], nv: Math.ceil((v1 - v0) * 0.9), name: o.name });
  j.dye(H, [[c - w / 2 + 0.15, vk - 0.2], [c + w / 2 - 0.15, vk - 0.2]], 0.34, o.dye ?? BLUE); for (let i = 1; i < 4; i++) j.dye(H, [[c - w / 2 + 0.3, vk + (v1 - vk) * i * 0.22], [c - w / 2 + 1.3, vk + (v1 - vk) * i * 0.22]], 0.14, o.dye ?? BLUE), j.dye(H, [[c + w / 2 - 1.3, vk + (v1 - vk) * i * 0.22], [c + w / 2 - 0.3, vk + (v1 - vk) * i * 0.22]], 0.14, o.dye ?? BLUE);
  for (const s of [-1, 1]) { j.dye(H, [[c + s * (w / 2 - 0.05), v0 + 0.2], [c + s * (w / 2 - 0.05), vk]], 0.16, o.dye ?? BLUE); j.flag(c + s * (w / 2 + 0.3), vk, '#ff6a1f', H); } return H;
}

const moneyBooter = def('Money booter', 45, 15, 26, 8, 'b k d t', j => {
  const h = 3.2, l = 15; j.ramp(0, l, 8, h, { name: 'Money booter' }); table(j, l + 0.05, l + 14, l + 30, h - 0.75, 9); j.gap('Money booter', 0, l + 0.5, l + 14, 5, 900); flightCoins(j, l, h + j.L(l), 16.5, lipRise(j, h, l, 16.5), 6);
  for (const s of [-1, 1]) { j.flag(s * 4.6, 3, '#1d7fe0'); j.flag(s * 4.6, 8, '#1d7fe0'); } // three carved steps for the shapers, and a rake left standing
  j.hard.tube([[-6.3, j.g(-6.3, l + 3) - 0.1, -(l + 3)], [-6.0, j.g(-6.3, l + 3) + 1.9, -(l + 3.3)]], 0.02, { c: '#c9a35c', m: 'wood' }, { sides: 6 }); j.hard.box([-6.0, j.g(-6.3, l + 3) + 1.92, -(l + 3.3)], [0.8, 0.09, 0.04], { c: '#2c6fb8', m: 'plastic' }, 0.01);
});

const threePack = def('Three pack', 83, 10, 18, 8, 'g b k d', j => {
  const D: [number, number, number, number, string][] = [[0, 9, 1.5, 6, BLUE], [28, 10, 1.8, 6.5, TEAL], [56, 11, 2.1, 7, PINK]]; D.forEach(([v, l, h, t, c], i) => { j.ramp(v, l, 5.4, h, { dye: c, name: 'Three pack ' + (i + 1) }); table(j, v + l + 0.05, v + l + t, v + l + t + 9, h - 0.5, 6, { dye: c }); flightCoins(j, v + l, h + j.L(v + l), 14.5, lipRise(j, h, l, 14.5), 4); });
  j.gap('Three pack', 0, 9.5, 15, 4, 250); j.gap('Three pack, two', 0, 38.5, 44.5, 4, 350); j.gap('Three pack, three', 0, 67.5, 74, 4, 500);
});

const stepUp = def('Step-up', 35, 14, 20, 8, 'b k d', j => {
  const h = 1.9, l = 10; j.ramp(0, l, 6, h); const v0 = 14.2, w = 8, a = 2.5, A = (v: number) => v < 17 ? a * ease((v - v0) / 2.8) : v < 25 ? a : a * (1 - ease((v - 25) / 10)), H: H2 = (u, v) => { const x = j.flank(u, w, A(v)); return x === BURIED || v < v0 + 0.05 ? BURIED : lerp(j.g(u, v), j.L(v), smooth(v0, 17, v) * smooth(35, 28, v)) + x - 0.03; };
  j.snow(-6.8, 6.8, v0, 35, H, { nu: 36, nv: 34, us: [-4, 4, -4.4, 4.4], vs: [16.2, 16.6, 17] }); j.dye(H, [[-3.9, 16.9], [3.9, 16.9]], 0.4, TEAL); j.dye(H, [[-3.9, 17], [-3.9, 25]], 0.14, TEAL); j.dye(H, [[3.9, 17], [3.9, 25]], 0.14, TEAL); for (const s of [-1, 1]) { j.flag(s * 4.2, 17, '#0fb3b0', H); j.flag(s * 3.4, l, '#1d7fe0'); }
  j.gap('Step up', 0, l + 0.4, 17, 4, 550); flightCoins(j, l, h + j.L(l), 15, lipRise(j, h, l, 15), 4, 0, 0.15, 0.6);
});

const hipJump = def('Hip', 33, 16, 20, 8, 'b k d t', j => {
  const h = 2.4, l = 12; j.ramp(0, l, 6.4, h); const v0 = l + 0.05, A = (v: number) => v < 20 ? h - 0.45 : (h - 0.45) * (1 - ease((v - 20) / 13)), H: H2 = (u, v) => { const a = Math.abs(u), d = 2.6 * smooth(v0 - 2, v0 + 3, v), x = A(v) - (a < 0.9 ? 0.12 * a * a : 0.0972 + (a - 0.9) * lerp(0.95, 0.42, d / 2.6)); return x < -0.4 ? BURIED : lerp(j.L(v), j.g(u, v), smooth(22, 33, v)) + x - 0.02; };
  j.snow(-7.6, 7.6, v0, 33, H, { nu: 44, nv: 26 }); j.dye(H, [[0, v0 + 0.3], [0, 25]], 0.3, BLUE); for (const s of [-1, 1]) { j.dye(H, [[s * 0.4, 15], [s * 4.6, 20]], 0.18, BLUE); j.dye(H, [[s * 0.4, 18], [s * 4.4, 23]], 0.18, BLUE); j.flag(s * 3.8, l, '#ff6a1f'); }
  j.gap('Hip transfer left', -3.6, l + 0.5, 20, 2.8, 500); j.gap('Hip transfer right', 3.6, l + 0.5, 20, 2.8, 500); for (const s of [-1, 1]) j.coins([0, 1, 2, 3].map(i => [s * (1 + i * 1.0), j.L(l + 2 + i * 2.2) + h + 1.25 - 0.2 * i * i, l + 2 + i * 2.2]));
});

const spineRidge = def('Spine', 27, 10, 14, 8, 'g b k d', j => {
  const h = 1.9, A = (v: number) => h * ease(v / 9) * (1 - ease((v - 18) / 9)), H: H2 = (u, v) => { const a = Math.abs(u + 0.7 * Math.sin(v * 0.33)) / 3.9; if (a >= 1) return BURIED; const p = Math.pow(1 - a, 1.45); return lerp(j.g(u, v), j.L(v), 0.8 * smooth(0, 4, v) * smooth(27, 22, v)) + A(v) * (p - 0.13 * Math.max(0, 1 - a * 7)) - 0.02; };
  j.snow(-4.8, 4.8, 0, 27, H, { nu: 40, nv: 40 }); const cr = (v: number): [number, number] => [-0.7 * Math.sin(v * 0.33), v]; j.dye(H, Array.from({ length: 24 }, (_, i) => cr(3 + i * 0.9)), 0.26, PINK); j.coins(Array.from({ length: 8 }, (_, i) => { const v = 7 + i * 2.2, s = i % 4 < 2 ? 1 : -1, u = -0.7 * Math.sin(v * 0.33) + s * 1.7; return [u, H(u, v) + 0.9, v]; }));
  for (const v of [3, 24]) { const [u] = cr(v); j.flag(u - 3.6, v, '#ff5aa0'); j.flag(u + 3.6, v, '#ff5aa0'); }
});

const quarterWall = def('Quarter wall', 36, 20, 16, 16, 'b k d t', j => {
  const h = 4, R = 4.6, U = (v: number) => 6.8 - 8.2 * smooth(6, 30, v), T = (v: number) => smooth(0, 12, v) * (1 - ease((v - 27) / 9)), H: H2 = (u, v) => { const d = u - (U(v) - R), t = T(v); if (d <= 0) return BURIED; const y = d < R ? h * Math.pow(d / R, 2.15) : d < R + 1.6 ? h : h - (d - R - 1.6) * 1.05; if (y < 0) return BURIED; return lerp(j.g(u, v), j.L(v), t) + y * t - 0.03; };
  j.snow(-6.5, 13, 0, 36, H, { nu: 66, nv: 44 }); const lip = (a: number, b: number, o = 0): [number, number][] => Array.from({ length: 26 }, (_, i) => { const v = lerp(a, b, i / 25); return [U(v) + o, v]; }); j.dye(H, lip(2.5, 30, 0.12), 0.42, TEAL);
  for (const v of [9, 13.5, 18, 22.5]) j.dye(H, Array.from({ length: 9 }, (_, i) => [U(v + i * 0.18) - R * 0.95 * (i / 8), v + i * 0.18] as [number, number]), 0.09, TEAL); j.dye(H, lip(8, 27, -0.55), 0.07, BLUE);
  j.coins(Array.from({ length: 7 }, (_, i) => { const v = 8 + i * 2.6, u = U(v) - 1.7 + 0.9 * Math.sin(i / 6 * Math.PI); return [u, H(u, v) + 1.0, v]; })); j.gap('Over the corner', 2.5, 20, 31, 4, 700); for (const v of [10, 17, 24]) j.flag(U(v) + 1.1, v, v === 17 ? '#ff6a1f' : '#0fb3b0', H);
});

const halfDonutBowl = def('Doughnut bowl', 22, 24, 16, 12, 'g b k d', j => {
  const cv = 9, R = 7.4, h = 1.9, H: H2 = (u, v) => { const dx = u, dz = v - cv, r = Math.hypot(dx, dz), f = smooth(-0.75, 0.45, dz / (r || 1)); if (f <= 0) return BURIED; const d = r - R, p = d < 0 ? 1 - clamp(-d / 4) : 1 - clamp(d / 4.6), q = p <= 0 ? 0 : p * p * (3 - 2 * p); return q <= 0 ? BURIED : j.g(u, v) + (h * q - 0.03) * f; };
  j.snow(-12, 12, 1.5, 22, H, { nu: 52, nv: 44 }); const P = (r: number, a0: number, a1: number): [number, number][] => Array.from({ length: 40 }, (_, i) => { const a = lerp(a0, a1, i / 39); return [Math.sin(a) * r, cv + Math.cos(a) * r]; }); j.dye(H, P(R + 0.05, -1.75, 1.75), 1.5, PINK); j.dye(H, P(R - 1.4, -1.6, 1.6), 0.12, PINK); j.dye(H, P(R + 1.5, -1.6, 1.6), 0.12, PINK);
  const C = ['#ffffff', '#ffd12e', '#2f8bff', '#41c96a', '#7a35d6', '#ff7a1c']; for (let i = 0; i < 46; i++) { const a = -1.6 + 3.2 * j.r(), r = R + j.rr(-0.55, 0.6), u = Math.sin(a) * r, v = cv + Math.cos(a) * r, q = j.r() * TAU, y = H(u, v) + 0.045; j.hard.tube([[u - Math.cos(q) * 0.13, y, -v - Math.sin(q) * 0.13], [u + Math.cos(q) * 0.13, y, -v + Math.sin(q) * 0.13]], 0.05, { c: C[i % 6], m: 'plastic', wear: 0 }, { sides: 6 }); }
  j.coins(P(R - 1.3, -1.1, 1.1).filter((_, i) => i % 5 === 0).map(([u, v]) => [u, H(u, v) + 0.9, v])); 
});

const volcanoKicker = def('Little volcano', 23, 23, 16, 18, 'b k d', j => {
  const cv = 11.4, Rb = 11.2, rc = 2.7, h = 2.05, ch = j.lights(), m = j.hard, H: H2 = (u, v) => { const r = Math.hypot(u, v - cv); if (r > Rb) return BURIED; const a = r > rc ? h * kick((Rb - r) / (Rb - rc)) : h - 0.62 * ease((rc - r) / 1.3); return lerp(j.g(u, v), j.L(v), 0.85 * smooth(Rb, 6, r)) + a - 0.03; };
  j.snow(-11.4, 11.4, 0.1, 22.8, H, { nu: 56, nv: 56, name: 'Little volcano', tint: (u, v) => { const r = Math.hypot(u, v - cv); return r < 1.6 ? '#5a5050' : r < 2.6 ? '#b9b0ae' : '#ffffff'; } });
  const lava = { c: '#ff5a14', m: 'glow', ch: 1 } as const, y0 = (u: number, v: number) => H(u, v) + 0.03; m.sheet((s, t) => { const a = s * TAU, r = t * 1.45 * (1 + 0.14 * Math.sin(a * 5) + 0.08 * Math.sin(a * 9 + 1)), u = Math.sin(a) * r, v = cv + Math.cos(a) * r; return [u, y0(u, v) + 0.015 * (1 - t), -v]; }, 30, 4, (_s, t) => ({ ...lava, c: t < 0.4 ? '#ffb02e' : t < 0.75 ? '#ff6a14' : '#c62808' }), { wrap: true });
  for (let i = 0; i < 4; i++) { const a0 = 0.78 + i * TAU / 4, n = 14; m.sheet((s, t) => { const a = a0 + 0.24 * Math.sin(t * 6 + i) * (0.4 + t), r = 1.3 + t * 6.2, w = (0.34 - 0.2 * t) * (1 + 0.4 * Math.sin(t * 17 + i)), q = (s - 0.5) * 2 * w, u = Math.sin(a) * r + Math.cos(a) * q, v = cv + Math.cos(a) * r - Math.sin(a) * q; return [u, y0(u, v) - 0.012 + 0.03 * (1 - Math.abs(s - 0.5) * 2), -v]; }, 3, n, (s, t) => ({ m: 'glow', ch: 2 + i, c: s === 0 || s === 1 ? '#5c1206' : t < 0.4 ? '#ff9a28' : '#ff4a10' })); }
  for (let i = 0; i < 26; i++) { const a = i * 2.4 + 0.3, r = i < 13 ? 2.75 + 0.3 * j.r() : 4 + 5 * j.r(), u = Math.sin(a) * r, v = cv + Math.cos(a) * r; if (Math.abs(u) < 1.6 || (i < 13 && Math.abs(v - cv) < 1.4)) continue; const q = i < 13 ? j.rr(0.16, 0.34) : j.rr(0.1, 0.28); m.ball([u, H(u, v) + q * 0.2, -v], [q * 1.2, q * 0.8, q], { c: '#3a3034', m: 'rock', snow: 0.55 }, 7, 0.3, i); }
  const ring: [number, number][] = Array.from({ length: 41 }, (_, i) => [Math.sin(i / 40 * TAU) * (rc + 0.15), cv + Math.cos(i / 40 * TAU) * (rc + 0.15)]); j.dye(H, ring, 0.22, '#ff6a1f'); j.light(0, cv, 7, 0.9);
  j.gap('Over the crater', 0, cv - rc, cv + rc, 3, 500); flightCoins(j, cv - rc, h + j.L(cv - rc), 15, lipRise(j, h, Rb - rc, 15), 5); j.tick(t => { ch[1] = 1.7 + 0.5 * Math.sin(t * 1.7) + 0.2 * Math.sin(t * 7.3); for (let i = 0; i < 4; i++) ch[2 + i] = 1.1 + 0.5 * Math.sin(t * 1.3 + i * 1.9); });
});

const pipeSegment = def('Natural pipe', 34, 18, 14, 10, 'b k d', j => {
  const h = 3.3, F = 2.7, R = 3.3, H: H2 = (u, v) => { const t = smooth(0, 6, v), d = Math.abs(u) - F; if (d <= 0) return BURIED; const y = d < R ? h * Math.pow(d / R, 2.1) : d < R + 1 ? h : h - (d - R - 1) * 1.7; return y <= 0 ? BURIED : lerp(j.g(u, v), j.L(v), t) + y * t - 0.03; };
  for (const s of [-1, 1]) { const a = s < 0 ? -9.0 : F - 0.2, b = s < 0 ? -F + 0.2 : 9.0; j.snow(a, b, 0, 34, H, { nu: 26, nv: 36, front: true, us: [s * (F + R), s * (F + R - 0.25), s * (F + R + 1)], name: 'Natural pipe' }); j.dye(H, Array.from({ length: 28 }, (_, i) => [s * (F + R + 0.1), 2 + i * 32 / 27]), 0.34, BLUE); j.dye(H, Array.from({ length: 28 }, (_, i) => [s * (F + 0.4), 3 + i * 31 / 27]), 0.08, BLUE); for (const v of [8, 16, 24, 32]) { j.dye(H, Array.from({ length: 7 }, (_, i) => [s * (F + 0.4 + (R - 0.6) * i / 6), v] as [number, number]), 0.08, BLUE); j.flag(s * (F + R + 0.8), v, v % 16 ? '#1d7fe0' : '#ff6a1f', H); } }
  j.coins(Array.from({ length: 10 }, (_, i) => { const v = 6 + i * 2.8, u = 4.6 * Math.sin(i * 0.9); return [u, Math.max(H(u, v), j.g(u, v)) + 0.9, v]; }));
});

const snowDonut = def('Snow doughnut', 12.6, 11.4, 10, 10, 'g b k d', j => {
  j.ramp(0, 7, 3, 0.75, { dye: PINK }); const v = 10.4, R = 3.75, r = 1.02, cy = j.g(0, v) + 1.95, m = j.hard, S = j.hi ? 44 : 30, W = (a: number, b: number) => 1 + 0.05 * Math.sin(a * 7 + b) + 0.03 * Math.sin(a * 3 - b * 2), T = (a: number, b: number, q: number): V3 => { const k = r * W(a, b) + q; return [Math.cos(a) * (R + Math.cos(b) * k), cy + Math.sin(a) * (R + Math.cos(b) * k), -v + Math.sin(b) * k]; };
  j.snowM.sheet((s, t) => T(-s * TAU, t * TAU, 0), S, 16, { m: 'snow' }, { wrap: true, size: [23, 6] }); const drip = (a: number, side: number) => 1.02 + 0.2 * Math.sin(a * 9 + side) + 0.13 * Math.sin(a * 17 + 2 * side) + 0.08 * Math.sin(a * 5);
  for (const side of [1, -1]) m.sheet((s, t) => { const a = -s * TAU, b = side * Math.PI / 2 + (t - 0.5) * 2 * drip(a, side), e = 1 - (Math.abs(t - 0.5) * 2) ** 6; return T(a, b, 0.075 * e - 0.02); }, S * 2, 10, { c: side > 0 ? '#ff5fa8' : '#6a3a22', m: 'gloss', wear: 0 }, { wrap: true, size: [23, 2.4] });
  const C = ['#ffffff', '#ffd12e', '#2f8bff', '#41c96a', '#7a35d6', '#ff7a1c']; for (const side of [1, -1]) for (let i = 0; i < (j.hi ? 90 : 50); i++) { const a = j.r() * TAU, b = side * Math.PI / 2 + (j.r() - 0.5) * 1.5, p = T(a, b, 0.075), q = j.r() * TAU, e: V3 = [-Math.sin(a) * Math.cos(q) + Math.cos(a) * Math.sin(q), Math.cos(a) * Math.cos(q) + Math.sin(a) * Math.sin(q), 0]; if (p[1] < j.g(0, v) - 0.1) continue; m.tube([[p[0] - e[0] * 0.12, p[1] - e[1] * 0.12, p[2]], [p[0] + e[0] * 0.12, p[1] + e[1] * 0.12, p[2]]], 0.042, { c: C[i % 6], m: 'plastic', wear: 0 }, { sides: 5 }); }
  for (const s of [-1, 1]) { j.drift(s * R, v, 1.9, 1.9, 0.7); j.box(Math.min(s * 2.35, s * 4.7), Math.max(s * 2.35, s * 4.7), v - 0.8, v + 0.8, j.g(0, v) - 1, j.g(0, v) + 3.4); } j.box(-2.3, 2.3, v - 0.7, v + 0.7, cy + R - r, cy + R + r - 0.1);
  j.gap('Doughnut hole', 0, v - 1.4, v + 1.4, 2.4, 400); j.coins(Array.from({ length: 5 }, (_, i) => { const a = i / 5 * TAU + 0.3; return [Math.cos(a) * 1.1, cy + 0.15 + Math.sin(a) * 0.9, v]; }));
});

export const SNOW = { moneyBooter, threePack, stepUp, hipJump, spineRidge, quarterWall, halfDonutBowl, volcanoKicker, pipeSegment, snowDonut } satisfies Record<string, Def>; void curve;
