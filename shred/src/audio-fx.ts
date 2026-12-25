// Building blocks shared by the sound effects, the ride loops and the ambience beds.
import { burst, mixIn, modal, mtof, rng, swept, synth, vox, type Chs, type Gen, type Patch } from './audio-dsp';

export type R = () => number; type Make = (c: Chs, sr: number, r: R) => Gen;
/** peak: level after normalising. len: seconds. v: how the caller's value changes gain and pitch (semitones). jit: random detune in semitones. */
export interface Sfx { len: number; peak: number; make: Make; v?: (v: number) => { g?: number; st?: number }; jit?: number; mono?: boolean; verb?: { t60: number; mix: number; size?: number; lp?: number }; duck?: number; /** Kept at half the sample rate: nothing above 11 kHz. */ half?: boolean }
/** Snow being crushed: thousands of tiny ice grains under an envelope, plus the soft body underneath. */
export function* crunch(c: Chs, sr: number, r: R, t: number, dur: number, o: { f: number; g: number; dens?: number; a?: number; body?: number; f2?: number }): Gen {
  const n = Math.ceil((dur + 0.05) * sr), x: Chs = c.map(() => new Float32Array(n)), dens = o.dens ?? 0.05, a = o.a ?? 0.004;
  for (const y of x) { let z = 0; for (let i = 0; i < n; i++) { const q = i / sr, e = (q < a ? q / a : Math.exp(-(q - a) * 4 / dur)); if (r() < dens * (0.35 + e)) z += (r() * 2 - 1) * (0.3 + 1.7 * r() * r()); z *= 0.62; y[i] = (z + (r() * 2 - 1) * 0.16) * e; if ((i & 1023) === 0) yield; } }
  yield* swept(x, sr, 'bp', q => o.f * Math.pow((o.f2 ?? o.f * 0.7) / o.f, Math.min(1, q / dur)), 0.55); mixIn(c, sr, x, t, o.g * 2.4); yield* burst(c, sr, t, { f: 420, q: 0.5, dec: dur * 0.5, g: (o.body ?? 0.5) * o.g, a }, r);
}
export const thump = (c: Chs, sr: number, t: number, f: number, g: number, d = 0.16): Gen => modal(c, sr, t, [[f, 0.9, d], [f * 1.7, 0.35, d * 0.6], [f * 2.6, 0.15, d * 0.35]], g, 0, 1e9, 0.1, 0.002);
export const wood = (c: Chs, sr: number, t: number, g: number, p = 1): Gen => modal(c, sr, t, [[238 * p, 0.6, 0.09], [512 * p, 0.45, 0.06], [905 * p, 0.35, 0.045], [1630 * p, 0.25, 0.03], [2710 * p, 0.15, 0.018]], g);
export function* air(c: Chs, sr: number, r: R, t: number, d: number, f0: number, fm: number, f1: number, g: number, q = 1.1, pan?: [number, number]): Gen {
  const n = Math.ceil(d * sr), x: Chs = c.map(() => new Float32Array(n)); for (const y of x) for (let i = 0; i < n; i++) { y[i] = (r() * 2 - 1) * Math.pow(Math.sin(Math.PI * Math.pow(i / n, 0.8)), 2); if ((i & 2047) === 0) yield; }
  yield* swept(x, sr, 'bp', s => { const k = s / d; return k < 0.45 ? f0 * Math.pow(fm / f0, k / 0.45) : fm * Math.pow(f1 / fm, (k - 0.45) / 0.55); }, q); if (pan && x.length > 1) for (let i = 0; i < n; i++) { const p = pan[0] + (pan[1] - pan[0]) * i / n; x[0][i] *= 1 - Math.max(0, p); x[1][i] *= 1 + Math.min(0, p); } mixIn(c, sr, x, t, g * 1.6);
}
export const COIN: [number, number, number][] = [[1, 0.5, 0.42], [1.003, 0.25, 0.38], [2.42, 0.32, 0.26], [3.87, 0.2, 0.17], [5.31, 0.13, 0.11], [7.9, 0.07, 0.06]];
export const ting = (c: Chs, sr: number, t: number, m: number, g: number, pan = 0, dec = 1, kind: 'coin' | 'bell' = 'coin'): Gen => { const f = mtof(m); return modal(c, sr, t, kind === 'coin' ? COIN.map(p => [f * p[0], p[1], p[2] * dec] as [number, number, number]) : [[f, 0.55, 1.1 * dec], [f * 2.005, 0.22, 0.7 * dec], [f * 3.01, 0.16, 0.4 * dec], [f * 5.4, 0.08, 0.16 * dec]], g, pan); };
export function* coinHit(c: Chs, sr: number, r: R, t: number, m: number, g: number, pan = 0): Gen { yield* ting(c, sr, t, m, g * 0.6, pan, 0.55); yield* ting(c, sr, t + 0.052, m + 5, g, pan, 1); yield* burst(c, sr, t, { f: 8200, q: 0.9, dec: 0.012, g: 0.35 * g, type: 'hp' }, r, pan); }
export const SWELL: Patch = { o: [['saw', 0, 1], ['saw', 12, 0.4]], uni: 5, det: 17, spr: 1, a: 0.05, d: 0.8, s: 0.7, r: 0.5, cut: 1500, env: 1.2, fa: 0.1, fd: 0.9, fs: 0.4 };
export const HORN: Patch = { o: [['brass', 0, 1, -5], ['brass', 0, 1, 5]], uni: 2, det: 9, spr: 0.7, a: 0.025, d: 0.3, s: 0.8, r: 0.12, cut: 900, env: 2.2, fa: 0.05, fd: 0.4, fs: 0.6, bend: [-90, 0.05] };
export function* gobble(c: Chs, sr: number, r: R, t: number, m: number, d: number, g: number): Gen {
  let q = t; while (q < t + d) { const k = (q - t) / d, l = 0.048 + 0.012 * r(); yield* vox(c, sr, [{ t: q, d: l * 0.62, m: m + 5 * Math.sin(k * 3.1) - 7 * k + r() * 1.5, v: g * (0.7 + 0.3 * Math.sin(k * 3.1)), w: 'oa' }], { breath: 0.5, a: 0.004, r: 0.018, shift: 1.55, bend: [500, 0.03] }, r); q += l; }
}
export function* shaped(c: Chs, sr: number, notes: [number, number, number, string, number?][], o: Parameters<typeof vox>[3], r: R): Gen { for (const [t, d, m, w, v] of notes) yield* vox(c, sr, [{ t, d, m, v: v ?? 1, w }], o, r); }

/** Fold the end of a buffer over its start so it repeats without a seam. Equal power for noise. */
export function fold(x: Float32Array, n: number, linear = false): Float32Array { const o = x.slice(0, n), m = x.length - n; for (let i = 0; i < m; i++) { const k = i / m; o[i] = linear ? x[i] * k + x[n + i] * (1 - k) : x[i] * Math.sin(k * Math.PI / 2) + x[n + i] * Math.cos(k * Math.PI / 2); } return o; }
export const noiseLoop = (sec: number, grain: (r: R, t: number, s: Float64Array) => number, fx: (c: Chs, sr: number) => Gen, ch = 2) => function* (sr: number): Generator<void, Chs, void> { const n = Math.round(sec * sr), m = Math.round(0.4 * sr), c: Chs = Array.from({ length: ch }, () => new Float32Array(n + m)); let k = 5; for (const x of c) { const r = rng(900 + k++), s = new Float64Array(8); for (let i = 0; i < n + m; i++) { x[i] = grain(r, i / sr, s); if ((i & 2047) === 0) yield; } } yield* fx(c, sr); return norm(c.map(x => fold(x, n)), 0.2); };
/** Loops are matched by RMS so the mixer gains mean the same thing for each. */
export function norm(c: Chs, rms: number): Chs { let e = 0, pk = 0; for (const x of c) for (let i = 0; i < x.length; i++) { e += x[i] * x[i]; pk = Math.max(pk, Math.abs(x[i])); } const g = Math.min(rms / Math.sqrt(e / (c.length * c[0].length)), 0.98 / pk); for (const x of c) for (let i = 0; i < x.length; i++) x[i] *= g; return c; }
export const slow = (r: R, s: Float64Array, i: number, k: number) => { s[i] += k * ((r() * 2 - 1) - s[i]); return s[i] / Math.sqrt(k); };
/** Bindings, buckles and board edges shaken by an impact. */
export function* rattle(c: Chs, sr: number, r: R, t: number, d: number, g: number): Gen { for (let i = 0; i < 7; i++) { const q = t + d * (i / 7) + 0.012 * r(); yield* modal(c, sr, q, [[1900 + 1500 * r(), 0.5, 0.03], [3900 + 2200 * r(), 0.3, 0.02]], g * (1 - i / 8) * (0.5 + r()), r() - 0.5); } }
export const TAU = 2 * Math.PI;
/** A free oscillator: pitch and loudness are functions of time. h: extra partials as [multiple, level]. */
export function* tone(c: Chs, sr: number, t: number, d: number, f: (t: number) => number, a: (t: number) => number, h: [number, number][] = [], pan = 0): Gen {
  const i0 = Math.round(t * sr), n = Math.min(c[0].length - i0, Math.round(d * sr)), gl = c.length > 1 ? Math.min(1, 1 - pan) : 1, gr = Math.min(1, 1 + pan), H = h.length; let p = 0; for (let i = 0; i < n; i++) { const q = i / sr; p += f(q) / sr; if (p > 1e6) p -= 1e6; let v = Math.sin(TAU * p); for (let k = 0; k < H; k++) v += h[k][1] * Math.sin(TAU * p * h[k][0]); v *= a(q) * Math.min(1, i / 60, (n - i) / 90); c[0][i0 + i] += v * gl; if (c.length > 1) c[1][i0 + i] += v * gr; if ((i & 2047) === 0) yield; }
}
/** Rise and fall: 0 at both ends of d, 1 between a and d - r. */
export const arch = (a: number, d: number, r: number) => (t: number) => Math.max(0, Math.min(1, t / a, (d - t) / r));
/** Mumbled speech without words, as heard through a bad loudspeaker. */
export function* mumble(c: Chs, sr: number, r: R, t: number, d: number, m: number, g: number, shift = 1): Gen { let q = t; const V = 'aeouioea', ph = r() * 6.28; while (q < t + d) { const l = 0.07 + 0.11 * r(); yield* vox(c, sr, [{ t: q, d: l, m: m + 4 * Math.sin(q * 2.3 + ph) + 2 * r() - 3 * (q - t) / d, v: g * (0.6 + 0.4 * r()), w: V[Math.floor(r() * 8)] + V[Math.floor(r() * 8)] }], { breath: 0.35, a: 0.014, r: 0.03, shift }, r); if (r() < 0.45) yield* burst(c, sr, q + l * 0.9, { f: 3200 + 2600 * r(), q: 0.8, dec: 0.04, g: 0.18 * g, a: 0.008 }, r); q += l + 0.03 + (r() < 0.18 ? 0.14 : 0); } }
