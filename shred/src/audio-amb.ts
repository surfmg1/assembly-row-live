// The sound of each place: one or two generated loops, and now and then something far off. Rendered at half rate and kept very quiet.
import { burst, drive, eq, mixIn, rng, type Chs } from './audio-dsp';
import { arch, crunch, mumble, noiseLoop, norm, slow, TAU, thump, ting, tone, type Sfx } from './audio-fx';
import type { Ambience } from './level-types';

export type BedName = 'needles' | 'gusts' | 'howl' | 'babble' | 'lift' | 'city' | 'vent' | 'neon' | 'drones' | 'magma' | 'fumes';
export type FarName = 'twoNote' | 'bough' | 'gustHit' | 'pa' | 'call' | 'chirps' | 'blub';
const wind = (sec: number, k: number, depth: number, rate: number, fx: Parameters<typeof noiseLoop>[2]) => noiseLoop(sec, (r, _t, s) => { s[0] += k * ((r() * 2 - 1) - s[0]); return s[0] * Math.max(0.12, 1 + depth * slow(r, s, 1, rate) + 0.2 * slow(r, s, 2, rate * 9)); }, fx);
/** A loop built from sines whose every movement fits the loop a whole number of times. */
function* chord(sr: number, sec: number, parts: [number, number, number, number][]): Generator<void, Chs, void> {
  const n = Math.round(sec * sr), c: Chs = [new Float32Array(n), new Float32Array(n)]; let k = 0; for (const [f0, g, am, fm] of parts) { k++; const f = Math.round(f0 * sec) / sec; for (let h = 0; h < 2; h++) { const y = c[h], ph = h * 1.3 + k; for (let i = 0; i < n; i++) { const t = i / sr / sec * TAU, a = 0.5 + 0.5 * Math.sin(am * t + ph * 2); y[i] += g * a * a * Math.sin(TAU * f * i / sr + fm * Math.sin(t * (1 + k % 3) + ph)); if ((i & 2047) === 0) yield; } } } return c;
}
export const AMB_LOOPS: Record<BedName, (sr: number) => Generator<void, Chs, void>> = {
  needles: wind(7.3, 0.35, 0.6, 0.00006, function* (c, sr) { yield* eq(c, sr, ['hp', 380, 0.6], ['pk', 1500, 0.6, 4], ['lp', 3800, 0.6]); }),
  gusts: wind(8.9, 0.05, 0.85, 0.00005, function* (c, sr) { yield* eq(c, sr, ['hp', 90, 0.7], ['pk', 330, 0.7, 5], ['lp', 1800, 0.6]); }),
  // wind across an edge: narrow whistling bands that come and go
  *howl(sr) { const c = yield* chord(sr, 8, [[392, 0.3, 2, 9], [441, 0.22, 3, 12], [587, 0.16, 1, 14], [660, 0.1, 4, 16]]); const r = rng(311); let z = 0; const n = c[0].length; for (let i = 0; i < n; i++) { z += 0.004 * ((r() * 2 - 1) - z); const g = 0.5 + 9 * z * Math.sin(Math.PI * i / n); c[0][i] *= g; c[1][i] *= g; if ((i & 4095) === 0) yield; } return norm(c, 0.2); },
  // many people talking a long way off
  *babble(sr) { const n = Math.round(7 * sr), m = Math.round(0.6 * sr), c: Chs = [new Float32Array(n + m), new Float32Array(n + m)]; for (let k = 0; k < 9; k++) { const x: Chs = [new Float32Array(n + m)], r = rng(500 + k); yield* mumble(x, sr, r, r() * 0.4, 7, k % 2 ? 46 + r() * 5 : 56 + r() * 7, 0.6, 0.9 + 0.25 * r()); mixIn(c, sr, x, 0, 0.5, k / 4 - 1, 1, 0.45); } yield* eq(c, sr, ['hp', 180, 0.7], ['lp', 1700, 0.6]); for (const x of c) { for (let i = 0; i < m; i++) { const q = i / m; x[i] = x[i] * Math.sqrt(q) + x[n + i] * Math.sqrt(1 - q); } } return norm(c.map(x => x.slice(0, n)), 0.2); },
  // chairlift: motor hum, and a grip clattering over the tower wheels
  *lift(sr) { const c = yield* chord(sr, 9, [[59.4, 0.5, 0, 0], [118.8, 0.4, 1, 0.4], [178.2, 0.16, 2, 0.5], [237.6, 0.12, 1, 0.8], [475, 0.05, 3, 1]]), r = rng(521); for (const t of [2.2, 6.7]) for (let i = 0; i < 6; i++) yield* burst(c, sr, t + i * 0.085, { f: 620 + 260 * r(), q: 2.5, dec: 0.05, g: 0.7 * Math.sin((i + 1) * 0.45) }, r, t < 5 ? -0.3 : 0.3); return norm(c, 0.2); },
  city: noiseLoop(8.3, (r, _t, s) => { s[0] += 0.018 * ((r() * 2 - 1) - s[0]); s[1] += 0.12 * ((r() * 2 - 1) - s[1]); return s[0] * 4 * (1 + 0.4 * slow(r, s, 2, 0.00006)) + s[1] * 0.35 * Math.max(0, 0.4 + 0.8 * slow(r, s, 3, 0.00004)); }, function* (c, sr) { yield* eq(c, sr, ['hp', 50, 0.7], ['pk', 160, 0.7, 3], ['lp', 1100, 0.6]); }),
  *vent(sr) { const c = yield* chord(sr, 7, [[59.9, 0.12, 0, 0], [119.8, 0.09, 1, 0.3], [179.7, 0.04, 2, 0.4]]), w = yield* wind(7, 0.04, 0.12, 0.0001, function* (x, q) { yield* eq(x, q, ['hp', 60, 0.7], ['pk', 240, 0.6, 3], ['lp', 1500, 0.5]); })(sr); mixIn(c, sr, w, 0, 1.6); return norm(c, 0.2); },
  // tube transformer with a loose contact
  *neon(sr) { const n = Math.round(6 * sr), c: Chs = [new Float32Array(n), new Float32Array(n)], r = rng(533); let g = 1, w = 0; for (let i = 0; i < n; i++) { if (--w < 0) { const fl = g > 0.9 && r() < 0.12; w = Math.floor(sr * (fl ? 0.03 : 0.25 + r())); g = fl ? 0.25 : 1; } const p = (i / sr * 120) % 1, v = (p < 0.12 ? 1 - p / 0.06 : 0) * g + 0.2 * Math.sin(TAU * 120 * i / sr); c[0][i] = v; c[1][i] = v * 0.7; if ((i & 2047) === 0) yield; } yield* eq(c, sr, ['hp', 110, 0.7], ['pk', 1900, 1, 6], ['lp', 5200, 0.7]); return norm(c, 0.2); },
  // slow beating harmonics of a very low note, with an inharmonic glimmer above
  *drones(sr) { const c = yield* chord(sr, 14, [[43.6, 0.6, 1, 1.5], [65.4, 0.5, 2, 2], [87.6, 0.35, 1, 2], [130.9, 0.32, 3, 3], [163.5, 0.2, 2, 3], [196.6, 0.2, 5, 4], [245, 0.13, 3, 4], [349, 0.08, 4, 6], [466, 0.05, 7, 7], [741, 0.025, 6, 9], [1108, 0.014, 9, 12]]); yield* drive(c, 1.4, 0.8); return norm(c, 0.2); },
  magma: noiseLoop(8.1, (r, t, s) => { s[0] += 0.006 * ((r() * 2 - 1) - s[0]); if (r() < 0.00012) { s[2] = 1; s[3] = 34 + 30 * r(); } s[2] *= 0.9996; return s[0] * 14 * (1 + 0.5 * slow(r, s, 1, 0.00005)) + 0.5 * s[2] * Math.sin(TAU * s[3] * t); }, function* (c, sr) { yield* eq(c, sr, ['hp', 26, 0.7], ['pk', 70, 0.8, 4], ['lp', 420, 0.6]); }),
  fumes: wind(6.7, 0.8, 0.45, 0.0001, function* (c, sr) { yield* eq(c, sr, ['hp', 1700, 0.6], ['pk', 4200, 0.7, 3]); }),
};
const far = { t60: 1.8, mix: 0.6, size: 1.5, lp: 3500 };
export const AMB_SFX: Record<FarName, Sfx> = {
  // a small bird's two clear notes, the second lower
  twoNote: { len: 2.4, peak: 0.5, jit: 1, half: true, *make(c, sr) { yield* tone(c, sr, 0, 0.42, t => 3920 - 60 * t, arch(0.03, 0.42, 0.09)); yield* tone(c, sr, 0.52, 0.2, () => 3340, arch(0.03, 0.2, 0.04)); yield* tone(c, sr, 0.75, 0.3, t => 3330 - 90 * t, arch(0.025, 0.3, 0.12)); }, verb: { ...far, lp: 6000 } },
  // snow sliding off a branch, which springs back
  bough: { len: 2.2, peak: 0.6, jit: 2, half: true, *make(c, sr, r) { yield* crunch(c, sr, r, 0, 0.6, { f: 2400, f2: 1100, g: 0.35, dens: 0.02, a: 0.25, body: 0.2 }); yield* burst(c, sr, 0.62, { f: 240, q: 0.5, dec: 0.3, g: 1.6, a: 0.01, type: 'lp' }, r); yield* thump(c, sr, 0.62, 70, 0.9, 0.16); yield* crunch(c, sr, r, 0.64, 0.5, { f: 1500, g: 0.5, body: 0.8 }); yield* burst(c, sr, 0.8, { f: 3200, q: 0.5, a: 0.15, dec: 1, g: 0.16 }, r); }, verb: { t60: 0.9, mix: 0.3, lp: 3500 } },
  gustHit: { len: 4.5, peak: 0.6, jit: 3, half: true, *make(c, sr, r) { yield* burst(c, sr, 0, { f: 260, f2: 620, q: 0.6, a: 1.6, hold: 0.3, dec: 2.2, g: 1.4 }, r); yield* burst(c, sr, 0.3, { f: 900, f2: 1500, q: 1.6, a: 1.4, hold: 0.1, dec: 1.8, g: 0.35 }, r); } },
  // two chimes, then an announcement nobody could make out
  pa: { len: 5.2, peak: 0.5, half: true, *make(c, sr, r) { yield* ting(c, sr, 0, 76, 0.7, 0, 1, 'bell'); yield* ting(c, sr, 0.45, 72, 0.7, 0, 1, 'bell'); const x: Chs = [new Float32Array(c[0].length)]; yield* mumble(x, sr, r, 1.2, 2.6, 57, 0.9, 1.12); yield* eq(x, sr, ['hp', 300, 0.7], ['lp', 1300, 0.7]); mixIn(c, sr, x, 0, 1); }, verb: { t60: 2.6, mix: 0.8, size: 1.7, lp: 2200 } },
  // something large, answering itself
  call: { len: 5.5, peak: 0.5, jit: 5, half: true, *make(c, sr, r) { yield* tone(c, sr, 0, 1.7, t => 190 + 260 * Math.pow(Math.sin(Math.PI * t / 1.9), 2) + 6 * Math.sin(t * 34), arch(0.4, 1.7, 0.7), [[1.5, 0.35], [2.02, 0.25], [3.1, 0.12]], -0.4); yield* tone(c, sr, 2, 1.5, t => 330 - 120 * t + 9 * Math.sin(t * 27), t => 0.6 * arch(0.3, 1.5, 0.8)(t), [[1.5, 0.4], [2.71, 0.2]], 0.4); yield* burst(c, sr, 0.1, { f: 700, q: 3, a: 0.6, hold: 0.3, dec: 0.8, g: 0.2 }, r); }, verb: { t60: 3, mix: 0.8, size: 1.8, lp: 3000 } },
  chirps: { len: 2.4, peak: 0.34, jit: 6, half: true, *make(c, sr, r) { let t = 0; for (let i = 0; i < 11; i++) { const f = 1300 + 900 * r(), d = 0.035 + 0.04 * r(); yield* tone(c, sr, t, d, q => f * (1 + 11 * q), q => Math.sin(Math.PI * q / d) * (1 - i / 14), [[2.4, 0.3]], r() - 0.5); t += 0.07 + 0.011 * i; } }, verb: { ...far, t60: 2.2 } },
  blub: { len: 1.4, peak: 0.6, jit: 4, half: true, *make(c, sr, r) { for (let i = 0; i < 5; i++) { const f = 65 + 60 * r(), d = 0.09 + 0.09 * r(); yield* tone(c, sr, i * 0.16 + 0.08 * r(), d, q => f * (1 + 6 * q), q => Math.sin(Math.PI * q / d), [[2, 0.3]], r() - 0.5); } yield* burst(c, sr, 0.1, { f: 380, q: 0.7, dec: 0.4, g: 0.3 }, r); }, verb: { t60: 0.9, mix: 0.3, lp: 1500 } },
};
/** Loops of each place with their level (loops are all 0.2 RMS). */
export const BEDS: Record<Ambience, [BedName, number][]> = {
  town: [['city', 0.075]], forest: [['needles', 0.05], ['gusts', 0.025]], alpine: [['gusts', 0.085]], wind: [['gusts', 0.11], ['howl', 0.016]], park: [['babble', 0.028], ['lift', 0.022], ['gusts', 0.02]], mall: [['vent', 0.06], ['neon', 0.01]], alien: [['drones', 0.085], ['gusts', 0.02]], volcano: [['magma', 0.13], ['fumes', 0.018]],
};
export const BEDS_HALF = new Set<string>(Object.keys(AMB_LOOPS));
/** Distant one-shots: sound, how often, gain, low-pass for distance. every: mean seconds between them. */
type Far = [FarName | 'raven' | 'dog' | 'honk' | 'train' | 'bell' | 'cheer' | 'crowd' | 'steam' | 'zap' | 'rumbleSlide' | 'crack', number, number, number];
export const SHOTS: Record<Ambience, { every: number; list: [Far, ...Far[]] }> = {
  town: { every: 14, list: [['honk', 3, 0.05, 900], ['dog', 2, 0.05, 1200], ['bell', 1, 0.06, 1400], ['train', 1, 0.07, 700]] }, forest: { every: 11, list: [['twoNote', 4, 0.07, 9000], ['bough', 3, 0.16, 3000], ['raven', 1, 0.07, 1800]] },
  alpine: { every: 13, list: [['gustHit', 5, 0.17, 2500], ['raven', 1, 0.07, 1700], ['rumbleSlide', 1, 0.05, 260]] }, wind: { every: 9, list: [['gustHit', 5, 0.24, 3000], ['crack', 1, 0.06, 900], ['rumbleSlide', 1, 0.06, 240]] },
  park: { every: 12, list: [['cheer', 3, 0.07, 1500], ['crowd', 1, 0.05, 1300], ['dog', 1, 0.04, 1200], ['bell', 1, 0.05, 1500]] }, mall: { every: 15, list: [['pa', 4, 0.12, 2200], ['zap', 2, 0.05, 2200]] },
  alien: { every: 10, list: [['call', 4, 0.14, 2200], ['chirps', 3, 0.08, 4000], ['steam', 1, 0.04, 1200]] }, volcano: { every: 8, list: [['blub', 4, 0.2, 1200], ['steam', 3, 0.07, 2500], ['rumbleSlide', 1, 0.11, 320]] },
};
type Who = 'patrol' | 'ranger' | 'guard' | 'drone' | 'police';
/** How each pursuer sounds: engine loop level, and calls (first one most often) with gain. */
export const CHASE: Record<Who, { engine: number; calls: ['whistle' | 'radio' | 'siren' | 'alarm' | 'zap', number][] }> = { patrol: { engine: 0.4, calls: [['whistle', 0.75], ['radio', 0.6]] }, ranger: { engine: 0.55, calls: [['radio', 0.75], ['whistle', 0.6]] }, guard: { engine: 0.16, calls: [['radio', 0.75], ['alarm', 0.4], ['whistle', 0.55]] }, drone: { engine: 0, calls: [['alarm', 0.3], ['zap', 0.35]] }, police: { engine: 0.35, calls: [['siren', 0.75], ['radio', 0.5]] } };
export const chaseKind = (who: string): Who => /drone|bot|probe/i.test(who) ? 'drone' : /polic|cop|sheriff/i.test(who) ? 'police' : /guard|secur/i.test(who) ? 'guard' : /ranger|warden/i.test(who) ? 'ranger' : 'patrol';
