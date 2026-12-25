// Drum synthesis, the little score notation the songs are written in, and the track format.
import { burst, chorus, comp, drive, eq, gain, mixIn, modal, mtof, room, sat, swept, synth, vox, rng, type Chs, type Gen, type N, type PluckOpt, pluck, type Eq } from './audio-dsp';

export interface Hit { b: Chs[]; g: number; p: number; r: number; c?: number; soft?: number }
export type Kit = Record<string, Hit>;
export type Pat = Record<string, string>;
export interface Bus { room?: { size?: number; t60?: number; lp?: number; hp?: number; mix?: number }; drv?: number; comp?: Parameters<typeof comp>[2]; eq?: Eq[]; post?: (c: Clip) => Gen }
export interface Chan { lv: number; duck?: number; rv?: number; dl?: number }
export interface Def { ch: string; bars: number; mono?: boolean; tail?: number; seed?: number; pat?: Pat; f?: (c: Clip) => Gen; bus?: Bus; post?: (c: Clip) => Gen }
export interface Track {
  id: string; bpm: number; beats?: number; sw?: number; swU?: number; hum?: number; key: number[];
  rv: { t60: number; lp: number; hp?: number; pre?: number; spring?: boolean }; dl: { st: number; fb: number; lp: number }; duck?: [number, number];
  ch: Record<string, Chan>; kit: (sr: number, r: () => number) => Generator<void, Kit, void>; bus?: Bus; tone?: Eq[]; clips: Record<string, Def>;
  song: [number, string, { m?: [number, number]; d?: [number, number] }?][];
}
/** One clip being rendered: buffers plus the timing of the track it belongs to. */
export class Clip {
  c: Chs; step: number; rnd: () => number; dur: number;
  constructor(public sr: number, public tr: Track, public bars: number, ch: number, tail: number, seed: number) {
    this.step = 15 / tr.bpm; this.dur = bars * this.bar; this.rnd = rng(seed); const n = Math.ceil((this.dur + tail) * sr); this.c = Array.from({ length: ch }, () => new Float32Array(n));
  }
  get bar() { return (this.tr.beats ?? 4) * 4 * this.step; }
  /** Seconds at a sixteenth-step position, with the track's swing. */
  at(s: number): number { const u = this.tr.swU ?? 1, w = this.tr.sw ?? 0, x = s / u, i = Math.floor(x / 2) * 2, f = x - i; return (i + (f < 1 ? f * (1 + w) : 1 + w + (f - 1) * (1 - w))) * u * this.step; }
  seq(str: string, o: { v?: number; gate?: number; oct?: number; at?: number; strum?: number; hum?: number; tr?: number; min?: number } = {}): N[] { return seq(this, str, o); }
}
/** Bars that do not add up, collected for the tests. */
export const problems: string[] = [];
const NAMES: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
export function note(s: string): number { const m = /^([a-g])(#|b)?(-?\d)$/.exec(s); if (!m) throw new Error('bad note ' + s); return NAMES[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (+m[3] + 1) * 12; }
/** Score text: `c4:4` note and length in sixteenths, `c4+e4+g4:8` chord, `.:2` rest, `~` slide, `!` accent, `,` soft, `(ao)` vowels. `|` is decoration. */
export function seq(c: Clip, str: string, o: { v?: number; gate?: number; oct?: number; at?: number; strum?: number; hum?: number; tr?: number; min?: number } = {}): N[] {
  const out: N[] = []; let p = o.at ?? 0, len = 4;
  for (const tk of str.split(/[\s|]+/)) {
    if (!tk) continue; const m = /^(~?)([^:(!,]+)(?:\((\w+)\))?(?::([\d.]+))?([!,]?)$/.exec(tk); if (!m) throw new Error('bad token ' + tk); if (m[4]) len = +m[4];
    if (m[2] !== '.') {
      const t0 = c.at(p), t1 = c.at(p + len), j = (c.rnd() - 0.5) * (o.hum ?? c.tr.hum ?? 0), v = Math.min(1, (o.v ?? 0.78) * (m[5] === '!' ? 1.25 : m[5] === ',' ? 0.6 : 1) * (0.95 + c.rnd() * 0.1));
      m[2].split('+').forEach((s, i) => { const dt = (o.strum ?? 0) * i; out.push({ t: Math.max(0, t0 + j + dt), d: Math.max(o.min ?? 0.03, (t1 - t0) * (o.gate ?? 0.92) - dt), m: note(s) + 12 * (o.oct ?? 0) + (o.tr ?? 0), v, s: m[1] === '~', w: m[3] }); });
    }
    p += len;
  }
  const bar = (c.tr.beats ?? 4) * 4; if (p > c.bars * bar + 1e-6 || Math.abs(p / bar - Math.round(p / bar)) > 1e-6) problems.push(`${c.tr.id}: ${p} steps in "${str.slice(0, 60)}"`);
  return out;
}
const VEL: Record<string, [number, number]> = { X: [1, 1], x: [0.8, 1], o: [0.55, 1], g: [0.28, 1], r: [0.62, 2], t: [0.62, 3], q: [0.6, 4], u: [0.8, 1], d: [0.45, 1] };
export function hits(c: Clip, s: string): { t: number; v: number }[] {
  const p = s.replace(/[\s|]/g, ''), out: { t: number; v: number }[] = [], n = c.bars * (c.tr.beats ?? 4) * 4; if (!p.length) return out;
  for (let i = 0; i < n; i++) { const e = VEL[p[i % p.length]]; if (!e) continue; for (let k = 0; k < e[1]; k++) out.push({ t: c.at(i + k / e[1]), v: e[0] * (e[1] > 1 ? 0.75 + 0.35 * k / e[1] : 1) }); }
  return out;
}
export function* drums(c: Clip, kit: Kit, pat: Pat, bus: Bus): Gen {
  const send: Chs = c.c.map(x => new Float32Array(x.length)), choke = new Map<number, number[]>(); let any = false;
  for (const k in pat) { const h = kit[k]; if (!h) throw new Error('no drum ' + k); if (h.c !== undefined) choke.set(h.c, [...(choke.get(h.c) ?? []), ...hits(c, pat[k]).map(x => x.t)].sort((a, b) => a - b)); }
  for (const k in pat) {
    const h = kit[k]; let rr = 0; const kick = k === 'k';
    for (const e of hits(c, pat[k])) {
      const j = kick ? 0 : (c.rnd() - 0.5) * (c.tr.hum ?? 0.004), v = e.v * (0.94 + c.rnd() * 0.12), stop = h.c !== undefined ? choke.get(h.c)!.find(t => t > e.t + 0.01) ?? 1e9 : 1e9, soft = 1 - (h.soft ?? 0.5) * (1 - Math.min(1, v));
      const t = Math.max(0, e.t + j), rt = kick ? 1 : 0.985 + c.rnd() * 0.03, b = h.b[rr++ % h.b.length]; mixIn(c.c, c.sr, b, t, h.g * v, h.p, rt, soft, stop + 0.004); if (h.r) { any = true; mixIn(send, c.sr, b, t, h.g * v * h.r, h.p, rt, soft, stop + 0.004); } yield;
    }
  }
  if (any && bus.room) yield* room(send, c.c, c.sr, bus.room);
  if (bus.eq) yield* eq(c.c, c.sr, ...bus.eq);
  if (bus.comp) yield* comp(c.c, c.sr, bus.comp);
  if (bus.drv) yield* drive(c.c, bus.drv, 1 / Math.pow(bus.drv, 0.7), 0.04);
  if (bus.post) yield* bus.post(c);
}

// ---------------------------------------------------------------- one-shot drums
const mono = (sr: number, s: number): Chs => [new Float32Array(Math.ceil(s * sr))];
type One = Generator<void, Chs, void>;
export function* kick(sr: number, o: { f0?: number; f1?: number; p?: number; dec?: number; hold?: number; click?: number; cf?: number; drv?: number; air?: number; knock?: number }): One {
  const dec = o.dec ?? 0.28, c = mono(sr, dec * 1.6 + (o.hold ?? 0.03) + 0.02), x = c[0], f0 = o.f0 ?? 190, f1 = o.f1 ?? 50, p = o.p ?? 0.03, h = o.hold ?? 0.03, rnd = rng(11); let ph = 0;
  for (let i = 0; i < x.length; i++) { const t = i / sr, f = f1 + (f0 - f1) * Math.exp(-t / p) + 900 * Math.exp(-t / 0.0025) * (o.knock ?? 0.6); ph += f / sr; const e = t < h ? 1 : Math.exp(-(t - h) * 4.2 / dec); x[i] = Math.sin(2 * Math.PI * ph) * e * Math.min(1, t / 0.0006); if ((i & 1023) === 0) yield; }
  yield* burst(c, sr, 0, { f: o.cf ?? 3200, q: 0.8, dec: 0.012, g: (o.click ?? 0.4) * 1.9 }, rnd); if (o.air) yield* burst(c, sr, 0.001, { f: 700, q: 0.6, dec: 0.07, g: o.air }, rnd);
  yield* drive(c, o.drv ?? 1.6, 1 / sat(o.drv ?? 1.6), 0.05); yield* eq(c, sr, ['hp', 28, 0.7]); fade(c, sr); return c;
}
function fade(c: Chs, sr: number) { for (const x of c) { const m = Math.min(x.length, Math.round(sr * 0.012)); for (let i = 0; i < m; i++) x[x.length - 1 - i] *= i / m; } }
export function* snare(sr: number, o: { f?: number; tone?: number; dec?: number; nz?: number; nd?: number; nf?: number; crack?: number; drv?: number; ring?: number; seed?: number }): One {
  const nd = o.nd ?? 0.17, c = mono(sr, Math.max(nd * 1.3, (o.dec ?? 0.16) * 1.1) + 0.03), f = o.f ?? 186, d = o.dec ?? 0.16, rnd = rng(o.seed ?? 21), x = c[0], tn = o.tone ?? 0.5; let p1 = 0, p2 = 0;
  for (let i = 0; i < x.length; i++) { const t = i / sr, b = 1 + 0.55 * Math.exp(-t / 0.009); p1 += f * b / sr; p2 += f * 1.72 * b / sr; x[i] = (Math.sin(6.283 * p1) * Math.exp(-t * 6 / d) + 0.55 * Math.sin(6.283 * p2) * Math.exp(-t * 9 / d)) * tn * Math.min(1, t / 0.0005); if ((i & 1023) === 0) yield; }
  if (o.ring) yield* modal(c, sr, 0, [[f * 2.32, 0.4, 0.22], [f * 3.4, 0.25, 0.16], [f * 4.1, 0.18, 0.12], [f * 5.9, 0.12, 0.08]], o.ring);
  yield* burst(c, sr, 0.0005, { f: o.nf ?? 1900, q: 0.45, dec: nd, g: (o.nz ?? 0.6) * 1.55, type: 'hp', f2: (o.nf ?? 1900) * 1.5 }, rnd); yield* burst(c, sr, 0, { f: 2600, q: 0.7, dec: 0.022, g: o.crack ?? 0.8 }, rnd);
  yield* drive(c, o.drv ?? 1.5, 0.9 / sat(o.drv ?? 1.5), 0.06); fade(c, sr); return c;
}
export function* clap(sr: number, o: { f?: number; dec?: number; tail?: number; seed?: number; spread?: number } = {}): One {
  const dec = o.dec ?? 0.16, c: Chs = [new Float32Array(Math.ceil((dec * 1.3 + 0.08) * sr)), new Float32Array(Math.ceil((dec * 1.3 + 0.08) * sr))], rnd = rng(o.seed ?? 31), f = o.f ?? 1250, s = o.spread ?? 1;
  for (const [t, g] of [[0, 0.7], [0.0095 * s, 0.8], [0.0205 * s, 0.75]]) yield* burst(c, sr, t, { f: f * (0.94 + rnd() * 0.12), q: 1.1, dec: 0.012, g: g * 1.8 }, rnd, (rnd() - 0.5) * 0.6);
  yield* burst(c, sr, 0.029 * s, { f, q: 0.9, dec, g: 1.5 }, rnd); yield* burst(c, sr, 0.029 * s, { f: 5200, q: 0.6, dec: dec * 0.6, g: 0.35 }, rnd); yield* drive(c, 1.6, 0.7); fade(c, sr); return c;
}
export function* hat(sr: number, o: { dec?: number; hold?: number; hp?: number; metal?: number; seed?: number; tune?: number; a?: number }): One {
  const dec = o.dec ?? 0.05, hold = o.hold ?? 0, c = mono(sr, hold + dec * 1.4 + 0.01), x = c[0], rnd = rng(o.seed ?? 41), F = [205.3, 304.4, 369.6, 522.7, 540, 800].map(f => f * (o.tune ?? 1.55)), ph = F.map(() => rnd()), m = o.metal ?? 0.5, a = o.a ?? 0.0003;
  for (let i = 0; i < x.length; i++) { const t = i / sr; let y = 0; for (let k = 0; k < 6; k++) { ph[k] += F[k] / sr; if (ph[k] >= 1) ph[k] -= 1; y += ph[k] < 0.5 ? 0.3 : -0.3; } const n = rnd() * 2 - 1; x[i] = (y * m * (1 + 0.6 * n) + n * (1 - m) * 0.9) * (t < a ? t / a : t < hold ? 1 - 0.3 * t / hold : (hold ? 0.7 : 1) * Math.exp(-(t - hold) * 5 / dec)); if ((i & 1023) === 0) yield; }
  yield* eq(c, sr, ['hp', o.hp ?? 7200, 0.8], ['hp', (o.hp ?? 7200) * 0.8, 0.7], ['pk', 9500, 1.2, 3], ['lp', 15500, 0.7]); yield* gain(c, 2.5); fade(c, sr); return c;
}
export function* cymbal(sr: number, o: { dec?: number; lo?: number; hi?: number; ping?: number; nz?: number; seed?: number; n?: number; a?: number; lv?: number }): One {
  const dec = o.dec ?? 1.6, n = Math.ceil(dec * 1.15 * sr), c: Chs = [new Float32Array(n), new Float32Array(n)], rnd = rng(o.seed ?? 51), lo = o.lo ?? 420, hi = o.hi ?? 11000, parts: [number, number, number][][] = [[], [], []];
  for (let i = 0; i < (o.n ?? 48); i++) { const f = lo * Math.pow(hi / lo, Math.pow(rnd(), 0.62)); parts[i % 3].push([f, 0.07 * (0.4 + rnd()) * (f < 1500 ? 0.5 : 1), dec * (0.45 + 0.6 * rnd()) * Math.pow(3000 / Math.max(3000, f), 0.45)]); }
  for (let k = 0; k < 3; k++) yield* modal(c, sr, 0, parts[k], 1, k * 0.6 - 0.6, 1e9, 0.1, o.a ?? 0.001);
  if (o.ping) yield* modal(c, sr, 0, [[3180, 0.3, 0.35], [4710, 0.24, 0.28], [6890, 0.2, 0.2], [1090, 0.08, 0.5]], o.ping);
  yield* burst(c, sr, 0, { f: 5200, q: 0.6, dec: dec * 0.55, g: 0.42 * (o.nz ?? 1), type: 'hp', a: o.a ?? 0.0005 }, rnd); yield* eq(c, sr, ['hp', 320, 0.7], ['lp', 14500, 0.7]); yield* gain(c, 1.35 * (o.lv ?? 1)); fade(c, sr); return c;
}
export function* tom(sr: number, f: number, dec = 0.3, o: { sk?: number; drv?: number } = {}): One {
  const c = mono(sr, dec * 1.5), x = c[0], rnd = rng(61); let p = 0; for (let i = 0; i < x.length; i++) { const t = i / sr; p += f * (1 + 0.6 * Math.exp(-t / 0.028)) / sr; x[i] = Math.sin(6.283 * p) * Math.exp(-t * 4.5 / dec) * Math.min(1, t / 0.0006); if ((i & 1023) === 0) yield; }
  yield* modal(c, sr, 0, [[f * 1.59, 0.3, dec * 0.6], [f * 2.14, 0.16, dec * 0.4]], 1); yield* burst(c, sr, 0, { f: 1700, q: 0.6, dec: 0.02, g: o.sk ?? 0.5 }, rnd); yield* drive(c, o.drv ?? 1.5, 0.8); fade(c, sr); return c;
}
/** Tuned wood, skin and metal bits from partial lists. */
export function* perc(sr: number, parts: [number, number, number][], o: { nz?: number; nf?: number; nd?: number; drv?: number; len?: number } = {}): One {
  const c = mono(sr, o.len ?? Math.max(...parts.map(p => p[2]), (o.nd ?? 0) * 1.3) + 0.02); yield* modal(c, sr, 0, parts, 1); if (o.nz) yield* burst(c, sr, 0, { f: o.nf ?? 3000, q: 0.8, dec: o.nd ?? 0.02, g: o.nz }, rng(71)); if (o.drv) yield* drive(c, o.drv, 1 / Math.sqrt(o.drv)); fade(c, sr); return c;
}
export const rim = (sr: number) => perc(sr, [[1720, 0.7, 0.05], [820, 0.5, 0.07], [430, 0.35, 0.06], [2900, 0.25, 0.03]], { nz: 0.5, nf: 3800, nd: 0.012, drv: 1.4 });
export const conga = (sr: number, f: number, slap = 0.3) => perc(sr, [[f, 0.75, 0.26], [f * 1.55, 0.25, 0.13], [f * 2.3, 0.15, 0.08]], { nz: slap, nf: 1700, nd: 0.03, drv: 1.2 });
export const cowbell = (sr: number) => perc(sr, [[562, 0.4, 0.28], [845, 0.4, 0.24], [1690, 0.16, 0.12], [2535, 0.1, 0.08]], { nz: 0.2, nf: 2500, nd: 0.008, drv: 1.8 });
export function* shaker(sr: number, dec = 0.055, hp = 5200, a = 0.012): One { const c = mono(sr, dec * 1.6 + a), r = rng(81); yield* burst(c, sr, 0, { f: hp, q: 0.8, dec, a, g: 0.7, type: 'hp' }, r); yield* burst(c, sr, 0, { f: 7600, q: 2, dec, a, g: 0.7 }, r); fade(c, sr); return c; }
export function* tamb(sr: number, dec = 0.12): One { const c = mono(sr, dec * 1.5); yield* modal(c, sr, 0, [[6120, 0.2, dec], [7480, 0.2, dec * 0.9], [8910, 0.2, dec * 0.8], [10400, 0.16, dec * 0.7], [12100, 0.1, dec * 0.6]], 1); yield* burst(c, sr, 0, { f: 7000, q: 0.7, dec: dec * 0.7, g: 0.5, type: 'hp' }, rng(82)); fade(c, sr); return c; }
/** Wire brush: a swish (slow attack) or a tap. */
export function* brush(sr: number, swish: boolean, seed = 91): One { const c = mono(sr, swish ? 0.5 : 0.22), r = rng(seed); if (swish) { yield* burst(c, sr, 0, { f: 2400, f2: 4200, q: 0.5, a: 0.13, dec: 0.28, g: 0.5 }, r); yield* burst(c, sr, 0, { f: 7000, q: 0.6, a: 0.16, dec: 0.22, g: 0.25, type: 'hp' }, r); } else { yield* burst(c, sr, 0, { f: 2900, q: 0.4, dec: 0.1, g: 0.95 }, r); yield* burst(c, sr, 0.004, { f: 6500, q: 0.5, dec: 0.07, g: 0.35, type: 'hp' }, r); yield* modal(c, sr, 0, [[210, 0.45, 0.09], [345, 0.2, 0.07]], 0.8); } fade(c, sr); return c; }
export function* snap(sr: number): One { const c = mono(sr, 0.16), r = rng(95); yield* burst(c, sr, 0, { f: 2300, q: 2.2, dec: 0.02, g: 1.6 }, r); yield* burst(c, sr, 0.012, { f: 1700, q: 1.4, dec: 0.07, g: 1.1 }, r); fade(c, sr); return c; }
export function* vary(make: (seed: number) => One, n = 3): Generator<void, Chs[], void> { const out: Chs[] = []; for (let i = 0; i < n; i++) out.push(yield* make(100 + i * 37)); return out; }
export const H = (b: Chs | Chs[], g = 1, p = 0, r = 0, c?: number, soft?: number): Hit => ({ b: Array.isArray(b[0]) ? b as Chs[] : [b as Chs], g, p, r, c, soft });

// ---------------------------------------------------------------- shared arranger's tools
/** Noise and tone riser filling the clip, cut dead at the end. */
export function* riser(c: Clip, o: { from?: number; to?: number; tone?: number; g?: number } = {}): Gen {
  const D = c.dur, r = c.rnd; const n = c.c[0].length; for (const x of c.c) for (let i = 0; i < n; i++) { const t = i / c.sr; x[i] += t < D ? (r() * 2 - 1) * Math.pow(t / D, 1.8) * 0.5 * (o.g ?? 1) * Math.min(1, (D - t) / 0.01) : 0; if ((i & 2047) === 0) yield; }
  yield* swept(c.c, c.sr, 'bp', t => (o.from ?? 400) * Math.pow((o.to ?? 9000) / (o.from ?? 400), Math.min(1, t / D)), 1.3);
  if (o.tone) yield* synth(c.c, c.sr, [{ t: 0, d: D - 0.02, m: o.tone, v: 0.8 }], { o: [['saw', 0, 1], ['saw', 12, 0.6]], uni: 5, det: 22, a: D, d: 1, s: 1, r: 0.02, cut: 500, sweep: t => 4.2 * t / D, lv: 0.5, bend: [-1200, D * 1.5] }, r);
}
/** Big soft hit with a long dark tail, for section starts. */
export function* impact(c: Clip, g = 1, f = 42): Gen {
  const n = c.c[0].length; let p = 0; for (let i = 0; i < n; i++) { const t = i / c.sr; p += f * (1 + 1.6 * Math.exp(-t / 0.05)) / c.sr; const y = Math.sin(6.283 * p) * Math.exp(-t * 2.2) * 0.7 * g; for (const x of c.c) x[i] += y; if ((i & 1023) === 0) yield; }
  yield* burst(c.c, c.sr, 0, { f: 2400, f2: 180, q: 0.5, dec: 1.4, g: 0.55 * g, type: 'lp' }, c.rnd); yield* burst(c.c, c.sr, 0, { f: 6000, q: 0.5, dec: 1.1, g: 0.22 * g, type: 'hp' }, c.rnd);
}
/** Strummed electric guitar: strings into preamp saturation and a speaker cabinet. gainAmt 0 = clean. */
export function* guitar(c: Clip, notes: N[], o: PluckOpt & { gain?: number; lv?: number; bright?: number; pre?: number; cab?: number; wah?: (t: number) => number } = {}, pan = 0, seed = 1): Gen {
  const x: Chs = [new Float32Array(c.c[0].length)], sr = c.sr, g = o.gain ?? 0;
  yield* pluck(x, sr, notes, { ...o, lv: 0.8, pan: 0 }, rng(seed)); yield* eq(x, sr, ['hp', g > 3 ? 95 : 85, 0.7], ['pk', 160, 0.8, g > 3 ? 5 : 0], ['pk', 850, 0.7, g > 3 ? 5 : 0], ['hs', 3200, 0.7, g > 3 ? 1 : 4]);
  if (o.wah) yield* swept(x, sr, 'bp', o.wah, 3.2);
  if (g) { yield* drive(x, 1 + g, 0.8, 0.12); yield* eq(x, sr, ['hp', 70, 0.7], ['lp', 7500, 0.6]); if (g > 6) yield* drive(x, 2.2, 0.7, 0.05, true); yield* eq(x, sr, ['hp', 78, 0.8], ['pk', 125, 0.9, 5], ['pk', 420, 0.9, -1.5], ['pk', 2600, 0.9, 0.5], ['hs', 1500, 0.6, -2], ['lp', o.cab ?? 4900, 0.9], ['lp', (o.cab ?? 4900) * 1.15, 0.7]); }
  else yield* eq(x, sr, ['pk', 2300, 0.8, 2], ['lp', o.cab ?? 6200, 0.7]);
  const lv = (o.lv ?? 1) * (g ? 0.42 : 0.9); for (let h = 0; h < c.c.length; h++) { const y = c.c[h], a = lv * (c.c.length > 1 ? Math.min(1, h ? 1 + pan : 1 - pan) : 1); for (let i = 0; i < y.length; i++) { y[i] += x[0][i] * a; if ((i & 16383) === 0) yield; } }
}
/** Vinyl crackle and hiss bed. */
export function* crackle(c: Clip, g = 1): Gen {
  const r = c.rnd, n = Math.round(c.dur * c.sr); for (let h = 0; h < c.c.length; h++) { const x = c.c[h]; let z = 0, b = 0; for (let i = 0; i < n; i++) { const q = r(); if (q < 0.00016) z += (r() - 0.5) * 1.6 * Math.pow(r(), 3) * 5; if (q > 0.99995) z += (r() - 0.5) * 2.2; z *= 0.72; b += 0.25 * ((r() - 0.5) * 0.035 - b); x[i] += (z * 0.5 + b) * g; if ((i & 2047) === 0) yield; } }
  yield* eq(c.c, c.sr, ['hp', 500, 0.7], ['lp', 7800, 0.7]);
}
/** Vinyl scratch: a sampled 'ahh' pushed and pulled under the needle. gestures: [step, length in steps, from, to] in position units. */
export function* scratch(c: Clip, g: [number, number, number, number][], lv = 1): Gen {
  const S = Math.round(c.sr * 0.5), src: Chs = [new Float32Array(S)]; yield* vox(src, c.sr, [{ t: 0, d: 0.42, m: 57, v: 0.9, w: 'ea' }], { uni: 2, det: 20, breath: 0.6 }, c.rnd); yield* burst(src, c.sr, 0, { f: 2200, q: 0.8, dec: 0.12, g: 0.6 }, c.rnd); yield* drive(src, 2.5, 0.6);
  for (const [s, l, a, b] of g) { const t0 = c.at(s), t1 = c.at(s + l), i0 = Math.round(t0 * c.sr), m = Math.round((t1 - t0) * c.sr); let pv = a * S; for (let i = 0; i < m && i0 + i < c.c[0].length; i++) { const q = i / m, p = (a + (b - a) * (0.5 - 0.5 * Math.cos(Math.PI * q))) * S * 0.9, j = Math.max(0, Math.min(S - 2, p | 0)), v = Math.min(1, Math.abs(p - pv) * 1.4), y = (src[0][j] + (src[0][j + 1] - src[0][j]) * (p - j)) * v * Math.min(1, i / 60, (m - i) / 90) * lv * 0.5; pv = p; for (const x of c.c) x[i0 + i] += y; } yield; }
  yield* eq(c.c, c.sr, ['hp', 260, 0.7], ['pk', 1800, 0.8, 4], ['lp', 7000, 0.7]);
}
/** Karplus upright or electric bass with a little body. */
export function* bassString(c: Clip, notes: N[], o: { kind?: 'upright' | 'finger' | 'pick' | 'slap'; lv?: number } = {}): Gen {
  const k = o.kind ?? 'upright', P: PluckOpt = k === 'upright' ? { bright: 0.2, damp: 0.75, t60: 1.6, pos: 0.3, thump: 0.75, rel: 0.09 } : k === 'finger' ? { bright: 0.34, damp: 0.55, t60: 4, pos: 0.22, thump: 0.4, rel: 0.05 } : k === 'slap' ? { bright: 0.85, damp: 0.3, t60: 4, pos: 0.12, thump: 0.45, rel: 0.035 } : { bright: 0.75, damp: 0.3, t60: 6, pos: 0.12, thump: 0.3, rel: 0.04 };
  for (const n of notes) { yield* pluck(c.c, c.sr, [n], { ...P, bend: n.s ? [-200, 0.09] : undefined, lv: o.lv ?? 1 }, c.rnd); yield* modal(c.c, c.sr, n.t, [[mtof(n.m), 0.42, 1.1], [mtof(n.m) * 2, 0.12, 0.5]], n.v * (o.lv ?? 1), 0, n.d, 0.06, 0.004); if (k === 'slap' && n.v > 0.75) yield* burst(c.c, c.sr, n.t, { f: 2600, q: 0.8, dec: 0.018, g: 0.5 * n.v }, c.rnd); if (k === 'upright') yield* burst(c.c, c.sr, n.t, { f: 900, q: 0.8, dec: 0.02, g: 0.12 * n.v }, c.rnd); }
}
export { chorus };
