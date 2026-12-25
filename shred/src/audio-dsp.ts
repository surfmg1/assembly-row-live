// Pure-JS DSP used to pre-render every instrument and effect into sample buffers. No WebAudio here, so it runs under node too.
// Everything heavy is a generator that yields about every 1000 samples: the caller decides how much to do per frame.
export type Gen = Generator<void, void, void>;
export type Chs = Float32Array[];
/** A note: start and length in seconds, midi pitch, velocity 0..1, slide from the previous note, vowel path for voices. */
export interface N { t: number; d: number; m: number; v: number; s?: boolean; w?: string }

export function rng(seed: number): () => number {
  let s = seed | 0;
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
export const db = (d: number) => Math.pow(10, d / 20);
export const sat = (x: number) => { if (x > 3) return 1; if (x < -3) return -1; const q = x * x; return x * (27 + q) / (27 + 9 * q); };
const BL = 1024, K = 16;

// ---------------------------------------------------------------- band-limited wavetables, one mip per octave, built on demand
const TN = 2048, MIPS = 10;
const SIN = (() => { const t = new Float32Array(TN + 1); for (let i = 0; i <= TN; i++) t[i] = Math.sin(2 * Math.PI * i / TN); return t; })();
export type Wave = 'saw' | 'sq' | 'tri' | 'sin' | 'reed' | 'brass' | 'glot' | 'p25';
const HARM: Record<Wave, (h: number) => number> = {
  sin: h => h === 1 ? 1 : 0, saw: h => 0.6 / h, sq: h => h & 1 ? 0.8 / h : 0, tri: h => h & 1 ? (h & 2 ? -0.81 : 0.81) / (h * h) : 0,
  reed: h => (h & 1 ? 0.62 : 0.3) / Math.pow(h, 0.95) * (h > 14 ? 14 / h : 1), brass: h => 0.55 / Math.pow(h, 0.8) * Math.exp(-h / 22), glot: h => 0.8 / Math.pow(h, 1.25),
  p25: h => 0.8 * Math.sin(Math.PI * h * 0.25) / h,
};
const tables = new Map<string, Float32Array>();
function table(w: Wave, mip: number): Float32Array {
  if (w === 'sin') return SIN;
  const key = w + mip; let t = tables.get(key); if (t) return t;
  t = new Float32Array(TN + 1); const top = 1024 >> mip, f = HARM[w];
  for (let h = 1; h <= top; h++) { const a = f(h) * (h > top * 0.7 ? 1 - (h / top - 0.7) / 0.45 : 1); if (Math.abs(a) < 1e-5) continue; for (let i = 0, k = 0; i < TN; i++, k = (k + h) & (TN - 1)) t[i] += a * SIN[k]; }
  t[TN] = t[0]; tables.set(key, t); return t;
}
const mipFor = (f: number, sr: number) => { let m = 1, top = 512 * f, lim = sr * 0.46; while (top > lim && m < MIPS) { top *= 0.5; m++; } return m; };

// ---------------------------------------------------------------- subtractive voice: layered unison oscillators, 2/4-pole filter, two envelopes
export interface Patch {
  o: [Wave, number, number, number?][];             // [wave, semitones, level, cents]
  uni?: number; det?: number; spr?: number; nz?: number;
  a?: number; d?: number; s?: number; r?: number;
  cut?: number; res?: number; env?: number; fa?: number; fd?: number; fs?: number; key?: number; pole?: 2 | 4; type?: 'lp' | 'bp' | 'hp'; vf?: number;
  drv?: number; gl?: number; mono?: boolean; vib?: [number, number, number]; lfo?: [number, number, number?]; trem?: [number, number];
  bend?: [number, number]; lv?: number; sweep?: (t: number) => number; form?: (t: number) => [number, number, number]; free?: boolean;
}
export function* synth(c: Chs, sr: number, notes: N[], p: Patch, rnd: () => number = rng(1)): Gen {
  if (!notes.length) return;
  if (p.mono) { yield* voice(c, sr, notes, p, rnd); return; }
  for (const n of notes) yield* voice(c, sr, [n], p, rnd);
}
function* voice(c: Chs, sr: number, notes: N[], p: Patch, rnd: () => number): Gen {
  const U = p.uni ?? 1, V = U * p.o.length, st = c.length > 1, len = c[0].length;
  const ph = new Float64Array(V), rat = new Float64Array(V), gl = new Float32Array(V), gr = new Float32Array(V), wv: Wave[] = [];
  let nrm = 0;
  for (let i = 0, k = 0; i < p.o.length; i++) for (let u = 0; u < U; u++, k++) {
    const [w, semi, lvl, ct = 0] = p.o[i], x = U > 1 ? u / (U - 1) * 2 - 1 : 0;
    rat[k] = Math.pow(2, (semi + (ct + x * Math.abs(x) ** 0.3 * (p.det ?? 0)) / 100) / 12); ph[k] = U > 1 || p.free ? rnd() : 0; wv[k] = w;
    const pan = x * (p.spr ?? 0.7) * (i & 1 ? -1 : 1), g = lvl * (U > 1 ? 1 - Math.abs(x) * 0.35 : 1);
    gl[k] = g * Math.cos((pan + 1) * Math.PI / 4) * 1.414; gr[k] = g * Math.sin((pan + 1) * Math.PI / 4) * 1.414; nrm += g * g;
  }
  const lv = (p.lv ?? 1) / Math.sqrt(Math.max(nrm, 0.25)) * 0.5;
  const a = p.a ?? 0.004, d = p.d ?? 0.3, s = p.s ?? 0.7, r = p.r ?? 0.12, fa = p.fa ?? 0.002, fd = p.fd ?? 0.3, fs = p.fs ?? 0;
  const dt = K / sr, cd = Math.exp(-dt * 3 / d), cr = Math.exp(-dt * 3 / r), cfd = Math.exp(-dt * 3 / fd);
  const last = notes[notes.length - 1], i0 = Math.max(0, Math.round(notes[0].t * sr)), i1 = Math.min(len, Math.ceil((last.t + last.d + r * 2.4) * sr));
  let ni = -1, pit = notes[0].m, tgt = pit, vel = 0, env = 0, stage = 3, fe = 0, fst = 0, on = 0, off = 0, amp0 = 0, pinc = 0;
  let l1 = 0, l2 = 0, l3 = 0, l4 = 0, r1 = 0, r2 = 0, r3 = 0, r4 = 0, ns = 0; const f3 = new Float64Array(12);
  const xl = new Float32Array(K), xr = new Float32Array(K), four = p.pole === 4, bp = p.type === 'bp', hp = p.type === 'hp', drv = p.drv ?? 0, hasF = p.cut !== undefined;
  const cl = c[0], crr = c[1]; let tick = 0;
  for (let i = i0; i < i1; i += K) {
    const t = i / sr;
    while (ni + 1 < notes.length && t >= notes[ni + 1].t - dt * 0.5) {
      const n = notes[++ni]; tgt = n.m; on = n.t; off = n.t + n.d;
      if (n.s && ni > 0) { const g = p.gl ?? 0.08; pinc = (tgt - pit) / Math.max(1, g / dt); if (stage === 3) stage = 0; } else { pit = tgt; pinc = 0; stage = 0; fst = 0; if (!p.mono) { env = 0; fe = 0; } }
      vel = n.v;
    }
    if (pinc !== 0) { pit += pinc; if ((pinc > 0 && pit >= tgt) || (pinc < 0 && pit <= tgt)) { pit = tgt; pinc = 0; } }
    if (stage !== 3 && t >= off) stage = 3;
    if (stage === 0) { env += dt / a; if (env >= 1) { env = 1; stage = 1; } } else if (stage === 1) env = s + (env - s) * cd; else if (stage === 3) env *= cr;
    if (fst === 0) { fe += dt / fa; if (fe >= 1) { fe = 1; fst = 1; } } else fe = fs + (fe - fs) * cfd;
    const age = t - on; let cents = 0;
    if (p.vib && age > p.vib[2]) cents += Math.sin(2 * Math.PI * p.vib[0] * (t + 0.13)) * p.vib[1] * Math.min(1, (age - p.vib[2]) * 4);
    if (p.bend) cents += p.bend[0] * Math.exp(-age * 3 / p.bend[1]);
    const f = mtof(pit + cents / 100);
    xl.fill(0); xr.fill(0);
    for (let k = 0; k < V; k++) {
      const fk = f * rat[k], dp = fk / sr, tb = table(wv[k], mipFor(fk, sr)), a1 = gl[k], a2 = gr[k]; let q = ph[k];
      for (let j = 0; j < K; j++) { q += dp; if (q >= 1) q -= 1; const x = q * TN, z = x | 0, y = tb[z] + (tb[z + 1] - tb[z]) * (x - z); xl[j] += y * a1; xr[j] += y * a2; }
      ph[k] = q;
    }
    if (p.nz) for (let j = 0; j < K; j++) { ns = rnd() * 2 - 1; xl[j] += ns * p.nz; xr[j] += (rnd() * 2 - 1) * p.nz; }
    if (hasF) {
      let oct = (p.env ?? 0) * fe * (1 - (p.vf ?? 0.4) + (p.vf ?? 0.4) * vel) + (p.key ?? 0.3) * (pit - 60) / 12;
      if (p.lfo) oct += Math.sin(2 * Math.PI * (p.lfo[0] * t + (p.lfo[2] ?? 0))) * p.lfo[1];
      if (p.sweep) oct += p.sweep(t);
      const fc = Math.min(sr * 0.45, Math.max(20, p.cut! * Math.pow(2, oct))), g = Math.tan(Math.PI * fc / sr), kk = 2 - 1.9 * (p.res ?? 0.15), b1 = 1 / (1 + g * (g + kk)), b2 = g * b1, b3 = g * b2;
      for (let j = 0; j < K; j++) {
        let x = xl[j]; if (drv) x = sat(x * (1 + drv));
        let v3 = x - l2, v1 = b1 * l1 + b2 * v3, v2 = l2 + b2 * l1 + b3 * v3; l1 = 2 * v1 - l1; l2 = 2 * v2 - l2; let y = bp ? v1 * kk : hp ? x - kk * v1 - v2 : v2;
        if (four) { v3 = y - l4; v1 = b1 * l3 + b2 * v3; v2 = l4 + b2 * l3 + b3 * v3; l3 = 2 * v1 - l3; l4 = 2 * v2 - l4; y = bp ? v1 * kk : hp ? y - kk * v1 - v2 : v2; } xl[j] = y;
        if (st) {
          x = xr[j]; if (drv) x = sat(x * (1 + drv));
          v3 = x - r2; v1 = b1 * r1 + b2 * v3; v2 = r2 + b2 * r1 + b3 * v3; r1 = 2 * v1 - r1; r2 = 2 * v2 - r2; y = bp ? v1 * kk : hp ? x - kk * v1 - v2 : v2;
          if (four) { v3 = y - r4; v1 = b1 * r3 + b2 * v3; v2 = r4 + b2 * r3 + b3 * v3; r3 = 2 * v1 - r3; r4 = 2 * v2 - r4; y = bp ? v1 * kk : hp ? y - kk * v1 - v2 : v2; } xr[j] = y;
        }
      }
    }
    if (p.form) { // three swept formants in parallel: growls and talking basses
      const F = p.form(t);
      for (let q = 0; q < 3; q++) {
        const g = Math.tan(Math.PI * Math.min(F[q], sr * 0.4) / sr), kk = 0.22, b1 = 1 / (1 + g * (g + kk)), b2 = g * b1, b3 = g * b2, w = q === 0 ? 1 : q === 1 ? 0.8 : 0.5, o = q * 4;
        for (let ch = 0; ch < (st ? 2 : 1); ch++) { const X = ch ? xr : xl; let s1 = f3[o + ch * 2], s2 = f3[o + ch * 2 + 1]; if (q === 0) for (let j = 0; j < K; j++) (ch ? tmpR : tmpL)[j] = 0;
          for (let j = 0; j < K; j++) { const v3 = X[j] - s2, v1 = b1 * s1 + b2 * v3, v2 = s2 + b2 * s1 + b3 * v3; s1 = 2 * v1 - s1; s2 = 2 * v2 - s2; (ch ? tmpR : tmpL)[j] += v1 * kk * 2.6 * w; }
          f3[o + ch * 2] = s1; f3[o + ch * 2 + 1] = s2; }
      }
      for (let j = 0; j < K; j++) { xl[j] = xl[j] * 0.25 + tmpL[j]; xr[j] = xr[j] * 0.25 + tmpR[j]; }
    }
    let amp1 = env * Math.pow(vel, 1.2) * lv; if (p.trem) amp1 *= 1 - p.trem[1] * (0.5 + 0.5 * Math.sin(2 * Math.PI * p.trem[0] * t));
    const da = (amp1 - amp0) / K, m = Math.min(K, len - i);
    if (st) for (let j = 0; j < m; j++) { const g = amp0 + da * j; cl[i + j] += xl[j] * g; crr[i + j] += xr[j] * g; }
    else for (let j = 0; j < m; j++) cl[i + j] += xl[j] * (amp0 + da * j);
    amp0 = amp1;
    if ((++tick & 63) === 0) yield;
  }
}
const tmpL = new Float32Array(K), tmpR = new Float32Array(K);

// ---------------------------------------------------------------- FM electric piano: 1:1 pair for the tone bar, 1:14 pair for the tine, pickup bark
export function* epiano(c: Chs, sr: number, notes: N[], o: { idx?: number; tine?: number; bark?: number; trem?: [number, number]; dec?: number; lv?: number } = {}): Gen {
  const st = c.length > 1, len = c[0].length;
  for (const n of notes) {
    const f = mtof(n.m), i0 = Math.max(0, Math.round(n.t * sr)), rel = 0.16, i1 = Math.min(len, Math.ceil((n.t + n.d + rel * 2) * sr)), dp = f / sr, T = (o.dec ?? 1.5) * Math.pow(2, (60 - n.m) / 26);
    let p1 = 0, p2 = 0, p3 = 0, p4 = 0; const kd = Math.exp(-1 / (sr * T)), ki = Math.exp(-1 / (sr * T * 0.35)), kt = Math.exp(-1 / (sr * 0.09)), kr = Math.exp(-3 / (sr * rel));
    let e = 1, ie = (o.idx ?? 1.1) * (0.35 + n.v) * Math.pow(2, (60 - n.m) / 40), te = (o.tine ?? 0.22) * n.v * n.v, rr = 1; const g = 0.32 * Math.pow(n.v, 1.15) * (o.lv ?? 1), off = Math.round((n.t + n.d) * sr), bark = (o.bark ?? 0.5) * n.v, att = Math.round(sr * 0.0015), tr = Math.min(14, sr * 0.42 / f);
    const td = o.trem?.[1] ?? 0, tw = 2 * Math.PI * (o.trem?.[0] ?? 0) / sr;
    for (let i = i0; i < i1; i++) {
      p1 += dp; if (p1 >= 1) p1 -= 1; p2 += dp * 1.0004; if (p2 >= 1) p2 -= 1; p3 += dp * tr; p3 -= p3 | 0; p4 += dp * 1.0011; if (p4 >= 1) p4 -= 1;
      let q = p1 + SIN[(p2 * TN) | 0] * ie * 0.159; q -= Math.floor(q); const z = q * TN, j = z | 0; let y = (SIN[j] + (SIN[j + 1] - SIN[j]) * (z - j)) * 0.8 + SIN[(p4 * TN) | 0] * 0.2;
      y = y * e; y = y + bark * (y * y - 0.35 * e * e) * 0.6; y += SIN[(p3 * TN) | 0] * te;
      e *= kd; ie *= ki; te *= kt; if (i > off) rr *= kr; const at = i - i0 < att ? (i - i0) / att : 1, w = y * g * rr * at;
      if (st) { const m = td ? td * Math.sin(tw * i) : 0; c[0][i] += w * (1 + m); c[1][i] += w * (1 - m); } else c[0][i] += w;
      if ((i & 1023) === 0) yield;
    }
  }
}

// ---------------------------------------------------------------- modal synthesis: sums of decaying partials (piano, bells, vibes, drums)
export function* modal(c: Chs, sr: number, t: number, parts: [number, number, number][], v: number, pan = 0, dur = 1e9, rel = 0.12, att = 0.0008): Gen {
  const st = c.length > 1, len = c[0].length, i0 = Math.max(0, Math.round(t * sr)), gl = st ? Math.cos((pan + 1) * Math.PI / 4) * 1.414 : 1, gr = Math.sin((pan + 1) * Math.PI / 4) * 1.414, off = i0 + dur * sr, na = Math.max(1, att * sr);
  let cnt = 0;
  for (const [f, a, T] of parts) {
    if (f > sr * 0.45 || a * v < 1e-5) continue;
    const w = 2 * Math.PI * f / sr, k0 = Math.exp(-6.9 / (T * sr)), i1 = Math.min(len, i0 + Math.ceil(Math.min(T, dur + rel * 1.4) * sr)); let x = 0, y = a * v, cs = Math.cos(w) * k0, sn = Math.sin(w) * k0;
    const kr = Math.exp(-6.9 / (rel * sr)); let released = false;
    for (let i = i0; i < i1; i++) {
      if (!released && i > off) { released = true; cs *= kr; sn *= kr; }
      const nx = x * cs + y * sn; y = y * cs - x * sn; x = nx; const e = i - i0 < na ? (i - i0) / na : 1;
      c[0][i] += x * gl * e; if (st) c[1][i] += x * gr * e;
      if ((++cnt & 2047) === 0) yield;
    }
  }
}
export function* piano(c: Chs, sr: number, notes: N[], o: { bright?: number; dec?: number; hammer?: number; lv?: number; wide?: number } = {}, rnd: () => number = rng(5)): Gen {
  for (const n of notes) {
    const f = mtof(n.m), B = 0.00025 * Math.pow(2, (n.m - 60) / 14), soft = (0.42 - 0.3 * n.v) / (o.bright ?? 1) * Math.pow(2, (n.m - 60) / 30), T0 = (o.dec ?? 6) * Math.pow(2, (55 - n.m) / 18), parts: [number, number, number][] = [];
    const N_ = Math.min(18, Math.floor(7500 / f));
    for (let h = 1; h <= Math.max(3, N_); h++) {
      const fh = h * f * Math.sqrt(1 + B * h * h), a = Math.abs(Math.sin(h * Math.PI / 7.6)) / Math.pow(h, 0.75) * Math.exp(-(h - 1) * soft) * 0.5, T = T0 / (1 + 0.28 * (h - 1));
      const w = rnd(); if (h < 7) parts.push([fh, a * 0.62, T * 0.45], [fh * (1 + (w - 0.5) * 0.0009), a * 0.38, T]); else parts.push([fh, a * 0.9, T * 0.55]);
    }
    const pan = Math.max(-0.7, Math.min(0.7, (n.m - 62) / 30 * (o.wide ?? 0.8)));
    yield* modal(c, sr, n.t, parts, Math.pow(n.v, 1.2) * 0.55 * (o.lv ?? 1), pan, n.d, 0.2, 0.0012);
    yield* burst(c, sr, n.t, { f: 420 + 900 * n.v, q: 0.6, dec: 0.035, g: 0.16 * (o.hammer ?? 1) * n.v * n.v * (o.lv ?? 1), type: 'bp' }, rnd, pan);
  }
}
/** Enveloped filtered noise burst. */
export function* burst(c: Chs, sr: number, t: number, o: { f: number; q?: number; dec: number; g: number; type?: 'lp' | 'bp' | 'hp'; f2?: number; a?: number; hold?: number; pow?: number }, rnd: () => number, pan = 0): Gen {
  const st = c.length > 1, i0 = Math.max(0, Math.round(t * sr)), T = (o.a ?? 0.0004) + (o.hold ?? 0) + o.dec, i1 = Math.min(c[0].length, i0 + Math.ceil(T * 1.25 * sr)), gl = st ? Math.cos((pan + 1) * Math.PI / 4) * 1.414 : 1, gr = Math.sin((pan + 1) * Math.PI / 4) * 1.414;
  let s1 = 0, s2 = 0, u1 = 0, u2 = 0, b1 = 0, b2 = 0, b3 = 0; const kk = 1 / (o.q ?? 0.7), ty = o.type ?? 'bp', w = st ? 0.35 : 0;
  for (let i = i0; i < i1; i++) {
    const x = (i - i0) / sr;
    if (((i - i0) & 31) === 0) { const f = Math.min(sr * 0.45, o.f2 ? o.f * Math.pow(o.f2 / o.f, Math.min(1, x / T)) : o.f), g = Math.tan(Math.PI * f / sr); b1 = 1 / (1 + g * (g + kk)); b2 = g * b1; b3 = g * b2; }
    const a = o.a ?? 0.0004, h = a + (o.hold ?? 0), e = (x < a ? x / a : x < h ? 1 : Math.exp(-(x - h) * 5 / o.dec)) * o.g, n0 = rnd() * 2 - 1;
    let v3 = n0 - s2, v1 = b1 * s1 + b2 * v3, v2 = s2 + b2 * s1 + b3 * v3; s1 = 2 * v1 - s1; s2 = 2 * v2 - s2; const y = (ty === 'bp' ? v1 * kk : ty === 'hp' ? n0 - kk * v1 - v2 : v2) * e;
    if (!st) c[0][i] += y; else { const n1 = n0 * (1 - w) + (rnd() * 2 - 1) * w * 1.6; v3 = n1 - u2; v1 = b1 * u1 + b2 * v3; v2 = u2 + b2 * u1 + b3 * v3; u1 = 2 * v1 - u1; u2 = 2 * v2 - u2; c[0][i] += y * gl; c[1][i] += (ty === 'bp' ? v1 * kk : ty === 'hp' ? n1 - kk * v1 - v2 : v2) * e * gr; }
    if ((i & 1023) === 0) yield;
  }
}

// ---------------------------------------------------------------- plucked string (extended Karplus-Strong, Lagrange-interpolated so it can bend)
export interface PluckOpt { bright?: number; damp?: number; t60?: number; pos?: number; vib?: [number, number]; bend?: [number, number]; lv?: number; pan?: number; rel?: number; thump?: number }
export function* pluck(c: Chs, sr: number, notes: N[], o: PluckOpt = {}, rnd: () => number = rng(9)): Gen {
  const st = c.length > 1, len = c[0].length, pan = o.pan ?? 0, gl = st ? Math.cos((pan + 1) * Math.PI / 4) * 1.414 : 1, gr = Math.sin((pan + 1) * Math.PI / 4) * 1.414;
  for (const n of notes) {
    const f = mtof(n.m), P = sr / f, sz = 1 << Math.ceil(Math.log2(P * 1.2 + 16)), mask = sz - 1, dl = new Float32Array(sz), dmp = Math.min(0.95, o.damp ?? 0.4), t60 = (o.t60 ?? 3) * Math.pow(2, (52 - n.m) / 24);
    // excitation: one period of noise, softened by velocity, combed by the picking position
    const m = Math.ceil(P), ex = new Float32Array(m); let z = 0; const br = Math.min(0.98, (o.bright ?? 0.6) * (0.45 + 0.55 * n.v)); let mean = 0;
    for (let i = 0; i < m; i++) { z += br * ((rnd() * 2 - 1) - z); ex[i] = z; mean += z; } mean /= m; const pp = Math.max(1, Math.round(m * (o.pos ?? 0.16))); let pk = 1e-6;
    for (let i = 0; i < m; i++) { dl[i] = (ex[i] - mean) - (ex[(i - pp + m) % m] - mean) * 0.85; pk = Math.max(pk, Math.abs(dl[i])); } for (let i = 0; i < m; i++) dl[i] /= pk;
    let w = m & mask, lp = 0, dcx = 0, dcy = 0; const i0 = Math.max(0, Math.round(n.t * sr)), off = i0 + n.d * sr, rel = o.rel ?? 0.06, i1 = Math.min(len, Math.ceil(off + rel * 2 * sr)); const b = 1 - dmp * 0.5, loop = Math.pow(10, -3 * P / sr / t60), krel = Math.pow(10, -3 * P / sr / rel); // -60 dB in t60
    const g = 0.5 * Math.pow(n.v, 1.1) * (o.lv ?? 1); let del = P, wob = 0; const gd = (1 - b) / 1; // delay of the damping filter
    for (let i = i0; i < i1; i++) {
      if (((i - i0) & 63) === 0) { const x = (i - i0) / sr; let ct = 0; if (o.vib && x > 0.18) ct += Math.sin(2 * Math.PI * o.vib[0] * x) * o.vib[1] * Math.min(1, (x - 0.18) * 4); if (o.bend) ct += o.bend[0] * Math.exp(-x * 3 / o.bend[1]); wob = Math.pow(2, -ct / 1200); del = P * wob - gd; }
      const rp = w - del, ip = Math.floor(rp), fr = rp - ip, x0 = dl[(ip - 1) & mask], x1 = dl[ip & mask], x2 = dl[(ip + 1) & mask], x3 = dl[(ip + 2) & mask];
      const c0 = x1, c1 = x2 - x0 / 3 - x1 / 2 - x3 / 6, c2 = (x0 + x2) / 2 - x1, c3 = (x3 - x0) / 6 + (x1 - x2) / 2, y = ((c3 * fr + c2) * fr + c1) * fr + c0;
      const q = b * y + (1 - b) * lp; lp = y; dl[w & mask] = q * (i > off ? krel : loop); w = (w + 1) & 0x3fffffff;
      dcy = y - dcx + 0.9985 * dcy; dcx = y; const s = dcy * g; c[0][i] += s * gl; if (st) c[1][i] += s * gr;
      if ((i & 1023) === 0) yield;
    }
    if (o.thump) yield* modal(c, sr, n.t, [[f, 0.7, 0.35], [95, 0.35, 0.09]], o.thump * n.v * 0.5 * (o.lv ?? 1), pan, n.d);
  }
}

// ---------------------------------------------------------------- sung vowels through parallel formants
const VOW: Record<string, [number, number, number, number, number, number]> = { a: [840, 1230, 2850, 1, 0.55, 0.22], o: [560, 900, 2700, 1, 0.42, 0.1], u: [360, 820, 2600, 1, 0.22, 0.06], e: [560, 2150, 2950, 1, 0.42, 0.3], i: [320, 2650, 3300, 1, 0.3, 0.26], m: [280, 900, 2300, 0.8, 0.05, 0.02] };
export function* vox(c: Chs, sr: number, notes: N[], o: { uni?: number; det?: number; a?: number; r?: number; vib?: [number, number, number]; breath?: number; lv?: number; gl?: number; shift?: number; spr?: number; bend?: [number, number] } = {}, rnd: () => number = rng(3)): Gen {
  const U = o.uni ?? 1, len = c[0].length, st = c.length > 1;
  for (let u = 0; u < U; u++) {
    const x = U > 1 ? u / (U - 1) * 2 - 1 : 0, pan = x * (o.spr ?? 0.7), g0 = st ? Math.cos((pan + 1) * Math.PI / 4) * 1.414 : 1, g1 = Math.sin((pan + 1) * Math.PI / 4) * 1.414, sh = (o.shift ?? 1) * (1 + x * 0.03), ph0 = rnd() * 6.28;
    let ph = rnd(), pit = notes[0]?.m ?? 60, env = 0; const S = new Float64Array(6), F = new Float64Array(9), A = new Float64Array(3);
    for (let ni = 0; ni < notes.length; ni++) {
      const n = notes[ni], nx = notes[ni + 1], a = o.a ?? 0.03, r = o.r ?? 0.08, jit = (rnd() - 0.5) * 0.012 * (U - 1 ? 1 : 0), i0 = Math.max(0, Math.round((n.t + jit) * sr)), tail = nx && nx.t < n.t + n.d + r * 2.4 ? nx.t : n.t + n.d + r * 2.4, i1 = Math.min(len, Math.round((tail + (nx ? jit : 0)) * sr)), path = n.w ?? 'a';
      if (!n.s) pit = n.m;
      for (let i = i0; i < i1; i += K) {
        const age = (i - i0) / sr, tt = i / sr; pit += (n.m - pit) * Math.min(1, K / sr / (o.gl ?? 0.03));
        const q = Math.min(0.999, age / Math.max(0.08, n.d)) * (path.length - 1), k0 = q | 0, fr = q - k0, sm = fr * fr * (3 - 2 * fr), v0 = VOW[path[k0]] ?? VOW.a, v1 = VOW[path[Math.min(path.length - 1, k0 + 1)]] ?? v0;
        for (let k = 0; k < 3; k++) { const f = Math.min(sr * 0.44, (v0[k] + (v1[k] - v0[k]) * sm) * sh), g = Math.tan(Math.PI * f / sr), kk = k === 0 ? 0.16 : 0.09, b1 = 1 / (1 + g * (g + kk)); F[k * 3] = b1; F[k * 3 + 1] = g * b1; F[k * 3 + 2] = g * g * b1; A[k] = (v0[k + 3] + (v1[k + 3] - v0[k + 3]) * sm) * kk * 1.1; }
        let ct = x * (o.det ?? 0); if (o.vib && age > o.vib[2]) ct += Math.sin(2 * Math.PI * (o.vib[0] * (1 + x * 0.06)) * tt + ph0) * o.vib[1] * Math.min(1, (age - o.vib[2]) * 3); if (o.bend) ct += o.bend[0] * Math.exp(-age * 3 / o.bend[1]);
        const f = mtof(pit + ct / 100), dp = f / sr, tb = table('glot', mipFor(f, sr)), tgt = age < n.d ? 1 : 0, ke = Math.exp(-K / sr * (tgt ? 2.5 / a : 3 / r)), e0 = env; env = tgt + (env - tgt) * ke;
        for (let j = 0; j < K && i + j < len; j++) {
          ph += dp; if (ph >= 1) ph -= 1; const z = ph * TN, zi = z | 0, src = tb[zi] + (tb[zi + 1] - tb[zi]) * (z - zi) + (rnd() - 0.5) * (o.breath ?? 0.12); let y = src * 0.02;
          for (let k = 0; k < 3; k++) { const v3 = src - S[k * 2 + 1], w1 = F[k * 3] * S[k * 2] + F[k * 3 + 1] * v3, w2 = S[k * 2 + 1] + F[k * 3 + 1] * S[k * 2] + F[k * 3 + 2] * v3; S[k * 2] = 2 * w1 - S[k * 2]; S[k * 2 + 1] = 2 * w2 - S[k * 2 + 1]; y += w1 * A[k]; }
          y *= (e0 + (env - e0) * j / K) * n.v * (o.lv ?? 1) / Math.sqrt(U); c[0][i + j] += y * g0; if (st) c[1][i + j] += y * g1;
        }
        if (((i - i0) & 1023) < K) yield;
      }
    }
  }
}

// ---------------------------------------------------------------- drawbar organ with key click and a rotating speaker
export function* organ(c: Chs, sr: number, notes: N[], o: { bars?: number[]; click?: number; perc?: number; rot?: number; lv?: number; a?: number; r?: number } = {}, rnd: () => number = rng(4)): Gen {
  const R = [0.5, 1.5, 1, 2, 3, 4, 5, 6, 8], D = o.bars ?? [8, 8, 8, 0, 0, 0, 0, 0, 0], st = c.length > 1, len = c[0].length;
  for (const n of notes) {
    const f = mtof(n.m), i0 = Math.max(0, Math.round(n.t * sr)), r = o.r ?? 0.03, i1 = Math.min(len, Math.ceil((n.t + n.d + r * 2.4) * sr)), a = o.a ?? 0.003, act = R.map((q, i) => [q * f / sr, D[i] / 8 * (q * f < sr * 0.4 ? 1 : 0)]).filter(x => x[1] > 0), ph = act.map(() => rnd()); let e = 0, pe = o.perc ?? 0, pp = 0;
    for (let i = i0; i < i1; i += K) {
      const t = i / sr, on = t < n.t + n.d, e0 = e; e = on ? Math.min(1, e + K / sr / a) : e * Math.exp(-3 * K / sr / r); const w = 2 * Math.PI * (o.rot ?? 6.4) * t, det = 1 + 0.0022 * Math.sin(w), al = 1 + 0.22 * Math.sin(w + 0.8), ar = 1 - 0.22 * Math.sin(w + 0.8);
      const m = Math.min(K, len - i);
      for (let j = 0; j < m; j++) {
        let y = 0; for (let k = 0; k < act.length; k++) { let q = ph[k] + act[k][0] * det; if (q >= 1) q -= 1; ph[k] = q; y += SIN[(q * TN) | 0] * act[k][1]; }
        if (pe > 0.001) { pp += f * 3 / sr; pp -= pp | 0; y += SIN[(pp * TN) | 0] * pe; pe *= 0.99965; }
        if (i - i0 < 160) y += (rnd() - 0.5) * (o.click ?? 0.3); y = sat(y * 0.45) * (e0 + (e - e0) * j / K) * n.v * 0.4 * (o.lv ?? 1);
        if (st) { c[0][i + j] += y * al; c[1][i + j] += y * ar; } else c[0][i + j] += y;
      }
      if (((i - i0) & 1023) < K) yield;
    }
  }
}

// ---------------------------------------------------------------- effects on whole buffers
export type Eq = ['lp' | 'hp' | 'pk' | 'ls' | 'hs' | 'bp', number, number, number?]; // [type, Hz, Q, dB]
export function* eq(c: Chs, sr: number, ...bands: Eq[]): Gen {
  for (const [ty, f, q, g = 0] of bands) {
    const w = 2 * Math.PI * Math.min(f, sr * 0.45) / sr, cs = Math.cos(w), al = Math.sin(w) / (2 * q), A = Math.pow(10, g / 40), sA = 2 * Math.sqrt(A) * al; let b0 = 1, b1 = 0, b2 = 0, a0 = 1, a1 = -2 * cs, a2 = 1 - al;
    if (ty === 'lp') { b1 = 1 - cs; b0 = b2 = b1 / 2; a0 = 1 + al; } else if (ty === 'hp') { b1 = -(1 + cs); b0 = b2 = -b1 / 2; a0 = 1 + al; } else if (ty === 'bp') { b0 = al; b1 = 0; b2 = -al; a0 = 1 + al; }
    else if (ty === 'pk') { b0 = 1 + al * A; b1 = a1; b2 = 1 - al * A; a0 = 1 + al / A; a2 = 1 - al / A; }
    else if (ty === 'ls') { b0 = A * (A + 1 - (A - 1) * cs + sA); b1 = 2 * A * (A - 1 - (A + 1) * cs); b2 = A * (A + 1 - (A - 1) * cs - sA); a0 = A + 1 + (A - 1) * cs + sA; a1 = -2 * (A - 1 + (A + 1) * cs); a2 = A + 1 + (A - 1) * cs - sA; }
    else { b0 = A * (A + 1 + (A - 1) * cs + sA); b1 = -2 * A * (A - 1 + (A + 1) * cs); b2 = A * (A + 1 + (A - 1) * cs - sA); a0 = A + 1 - (A - 1) * cs + sA; a1 = 2 * (A - 1 - (A + 1) * cs); a2 = A + 1 - (A - 1) * cs - sA; }
    b0 /= a0; b1 /= a0; b2 /= a0; a1 /= a0; a2 /= a0;
    for (const x of c) { let z1 = 0, z2 = 0; for (let i = 0; i < x.length; i++) { const v = x[i], y = b0 * v + z1; z1 = b1 * v - a1 * y + z2; z2 = b2 * v - a2 * y; x[i] = y; if ((i & 8191) === 8191) yield; } }
  }
}
/** Swept state-variable filter over the whole buffer: f(t) in Hz. */
export function* swept(c: Chs, sr: number, ty: 'lp' | 'hp' | 'bp', f: (t: number, ch: number) => number, q = 0.8): Gen {
  const kk = 1 / q;
  for (let h = 0; h < c.length; h++) { const x = c[h]; let s1 = 0, s2 = 0, b1 = 0, b2 = 0, b3 = 0;
    for (let i = 0; i < x.length; i++) { if ((i & 31) === 0) { const g = Math.tan(Math.PI * Math.min(sr * 0.45, Math.max(20, f(i / sr, h))) / sr); b1 = 1 / (1 + g * (g + kk)); b2 = g * b1; b3 = g * b2; }
      const u = x[i], v3 = u - s2, v1 = b1 * s1 + b2 * v3, v2 = s2 + b2 * s1 + b3 * v3; s1 = 2 * v1 - s1; s2 = 2 * v2 - s2; x[i] = ty === 'lp' ? v2 : ty === 'bp' ? v1 * kk : u - kk * v1 - v2; if ((i & 4095) === 4095) yield; } }
}
/** Saturation, 2x oversampled. bias adds even harmonics. */
export function* drive(c: Chs, amt: number, out = 1, bias = 0, hard = false): Gen {
  const o = sat(bias), sh = (x: number) => hard ? (x > 1 ? 1 : x < -1 ? -1 : 1.5 * x - 0.5 * x * x * x) : sat(x);
  for (const x of c) { let p = 0, y1 = 0; for (let i = 0; i < x.length; i++) { const u = x[i] * amt + bias, m = sh((u + p) * 0.5) - o, y = sh(u) - o; x[i] = (y1 * 0.25 + m * 0.5 + y * 0.25) * out; y1 = y; p = u; if ((i & 4095) === 4095) yield; } }
}
export function* chorus(c: Chs, sr: number, o: { rate?: number; depth?: number; mix?: number; base?: number } = {}): Gen {
  if (c.length < 2) return; const n = c[0].length, base = (o.base ?? 0.012) * sr, dep = (o.depth ?? 0.0025) * sr, w = 2 * Math.PI * (o.rate ?? 0.7) / sr, mix = o.mix ?? 0.45, D = 4096;
  for (let h = 0; h < 2; h++) { const x = c[h], dl = new Float32Array(D); let l = 0; for (let i = 0; i < n; i++) { dl[i & (D - 1)] = x[i]; if ((i & 15) === 0) l = base + dep * Math.sin(w * i + h * 1.7); const r = i - l, j = Math.floor(r), f = r - j, y = dl[j & (D - 1)] * (1 - f) + dl[(j + 1) & (D - 1)] * f; x[i] = x[i] * (1 - mix * 0.35) + y * mix; if ((i & 4095) === 4095) yield; } }
}
/** Tape: wow and flutter, treble loss, mild saturation. */
export function* tape(c: Chs, sr: number, o: { wow?: number; lp?: number; drv?: number; hp?: number } = {}): Gen {
  const n = c[0].length, D = 4096, wow = (o.wow ?? 1) * sr * 0.0011;
  for (const x of c) { const dl = new Float32Array(D); let l = 0; for (let i = 0; i < n; i++) { dl[i & (D - 1)] = x[i]; if ((i & 15) === 0) { const t = i / sr; l = wow * (2.2 + Math.sin(3.6 * t) + 0.5 * Math.sin(8.3 * t + 1) + 0.05 * Math.sin(41 * t)); } const r = i - l, j = Math.floor(r), f = r - j; x[i] = dl[j & (D - 1)] * (1 - f) + dl[(j + 1) & (D - 1)] * f; if ((i & 4095) === 4095) yield; } }
  if (o.drv) yield* drive(c, o.drv, 1 / Math.sqrt(o.drv), 0.12);
  yield* eq(c, sr, ['hp', o.hp ?? 70, 0.7], ['lp', o.lp ?? 5200, 0.6]);
}
/** Sample-rate and bit reduction, blended: SP-style grit for drums. */
export function* crush(c: Chs, sr: number, rate: number, bits: number, mix = 1): Gen {
  const q = Math.pow(2, bits - 1), inc = rate / sr; for (const x of c) { let ph = 1, h = 0; for (let i = 0; i < x.length; i++) { ph += inc; if (ph >= 1) { ph -= 1; h = Math.round(x[i] * q) / q; } x[i] += (h - x[i]) * mix; if ((i & 8191) === 8191) yield; } }
}
export function* comp(c: Chs, sr: number, o: { th: number; ratio: number; a?: number; r?: number; mk?: number; mix?: number }): Gen {
  const n = c[0].length, ka = Math.exp(-1 / (sr * (o.a ?? 0.005))), kr = Math.exp(-1 / (sr * (o.r ?? 0.12))), sl = 1 - 1 / o.ratio, mk = db(o.mk ?? 0), mix = o.mix ?? 1; let e = 0, g = 1;
  for (let i = 0; i < n; i++) { const x = Math.max(Math.abs(c[0][i]), c.length > 1 ? Math.abs(c[1][i]) : 0); e = x > e ? x + (e - x) * ka : x + (e - x) * kr; if ((i & 7) === 0) { const l = 20 * Math.log10(e + 1e-9) - o.th; g = l > 0 ? Math.pow(10, -l * sl / 20) : 1; } const m = (1 - mix) + g * mk * mix; c[0][i] *= m; if (c.length > 1) c[1][i] *= m; if ((i & 8191) === 8191) yield; }
}
/** Eight-line feedback delay network. Reads `src`, adds to `dst`. */
export function* room(src: Chs, dst: Chs, sr: number, o: { size?: number; t60?: number; lp?: number; hp?: number; mix?: number }): Gen {
  const L = [1031, 1327, 1523, 1871, 2053, 2311, 2539, 2803].map(x => Math.round(x * (o.size ?? 1) * sr / 48000)), d = L.map(x => new Float32Array(x)), p = new Int32Array(8), z = new Float64Array(8), g = L.map(x => Math.pow(10, -3 * x / sr / (o.t60 ?? 0.8))), kl = 1 - Math.exp(-2 * Math.PI * (o.lp ?? 6000) / sr), kh = Math.exp(-2 * Math.PI * (o.hp ?? 180) / sr), n = dst[0].length, y = new Float64Array(8), mix = (o.mix ?? 1) * 0.5; let h1 = 0, h2 = 0, hx = 0, hy = 0;
  for (let i = 0; i < n; i++) {
    const a = i < src[0].length ? src[0][i] : 0, b = src.length > 1 ? (i < src[1].length ? src[1][i] : 0) : a; h1 = a - hx + kh * h1; hx = a; h2 = b - hy + kh * h2; hy = b; let sm = 0;
    for (let k = 0; k < 8; k++) { const v = d[k][p[k]]; z[k] += kl * (v - z[k]); y[k] = z[k] * g[k]; sm += y[k]; } sm *= 0.25;
    for (let k = 0; k < 8; k++) { d[k][p[k]] = (k & 1 ? h2 : h1) * 0.5 + y[k] - sm; if (++p[k] >= L[k]) p[k] = 0; }
    dst[0][i] += (y[0] + y[2] - y[4] + y[6]) * mix; if (dst.length > 1) dst[1][i] += (y[1] - y[3] + y[5] + y[7]) * mix; if ((i & 1023) === 1023) yield;
  }
}
export function* gain(c: Chs, g: number | ((t: number) => number), sr = 1): Gen {
  for (const x of c) { let a = typeof g === 'number' ? g : g(0), s = 0; for (let i = 0; i < x.length; i++) { if (typeof g !== 'number' && (i & 63) === 0) s = (g((i + 64) / sr) - a) / 64; a += s; x[i] *= a; if ((i & 8191) === 8191) yield; } }
}
/** Add `s` into `d` at time t with gain, pan, playback rate, a one-pole low-pass and an optional choke time. */
export function mixIn(d: Chs, sr: number, s: Chs, t: number, g: number, pan = 0, rate = 1, lp = 1, stop = 1e9): void {
  const i0 = Math.round(t * sr), n = d[0].length, m = Math.min(Math.floor((s[0].length - 2) / rate), n - i0, Math.round((stop - t) * sr) + 256), gl = d.length > 1 ? Math.min(1, 1 - pan) : 1, gr = Math.min(1, 1 + pan), cut = Math.round((stop - t) * sr);
  for (let h = 0; h < d.length; h++) { const x = s[h] ?? s[0], y = d[h], a = g * (h ? gr : gl); let z = 0; for (let i = Math.max(0, -i0); i < m; i++) { const p = i * rate, j = p | 0, v = x[j] + (x[j + 1] - x[j]) * (p - j); z += lp * (v - z); y[i0 + i] += z * a * (i > cut ? 1 - (i - cut) / 256 : 1); } }
}
/** Stereo reverb impulse: early reflections, then diffuse noise that darkens as it decays. */
export function* impulse(sr: number, o: { t60: number; lp: number; hp?: number; pre?: number; spring?: boolean }, rnd: () => number): Generator<void, Chs, void> {
  const n = Math.ceil(o.t60 * 1.05 * sr), out: Chs = [new Float32Array(n), new Float32Array(n)], pre = Math.round((o.pre ?? 0.012) * sr); let e = 0;
  for (let h = 0; h < 2; h++) { const x = out[h]; let z = 0, z2 = 0;
    for (let k = 0; k < 9; k++) { const i = pre + Math.round(sr * (0.004 + 0.055 * rnd())); if (i < n) x[i] += (rnd() < 0.5 ? -1 : 1) * 1.6 * (1 - k / 12); }
    for (let i = pre; i < n; i++) { const t = (i - pre) / sr, fc = o.lp * Math.exp(-t * 1.6 / o.t60) + 350, k = 1 - Math.exp(-2 * Math.PI * fc / sr); z += k * ((rnd() * 2 - 1) - z); z2 += k * (z - z2); x[i] += z2 / Math.sqrt(k) * Math.exp(-6.9 * t / o.t60) * Math.min(1, t / 0.01 + 0.2); if ((i & 2047) === 0) yield; }
    if (o.spring) for (let k = 1; k < 5; k++) { let ph = 0; const at = pre + Math.round(sr * (0.045 * k + h * 0.004)); for (let i = 0; i < sr * 0.05 && at + i < n; i++) { ph += (4200 * Math.exp(-i / sr * 60) + 300) / sr; x[at + i] += Math.sin(ph * 6.283) * 1.1 * Math.exp(-i / sr * 40) / k * (k & 1 ? 1 : -1); } } }
  yield* eq(out, sr, ['hp', o.hp ?? 220, 0.7]); for (const x of out) for (let i = 0; i < n; i++) e += x[i] * x[i]; const g = 1 / Math.sqrt(e / 2); for (const x of out) for (let i = 0; i < n; i++) x[i] *= g; return out;
}
/** BS.1770 gated loudness of a buffer, for calibration and tests. */
export function loudness(c: Chs, sr: number): number {
  const P: number[] = [], hop = Math.round(sr * 0.1), F = (f0: number, G: number, Q: number, hp: boolean) => { const k = Math.tan(Math.PI * f0 / sr); if (hp) { const a = 1 + k / Q + k * k; return [1, -2, 1, 2 * (k * k - 1) / a, (1 - k / Q + k * k) / a]; } const Vh = Math.pow(10, G / 20), Vb = Math.pow(Vh, 0.4996667741545416), a = 1 + k / Q + k * k; return [(Vh + Vb * k / Q + k * k) / a, 2 * (k * k - Vh) / a, (Vh - Vb * k / Q + k * k) / a, 2 * (k * k - 1) / a, (1 - k / Q + k * k) / a]; }, A = F(1681.974450955533, 3.999843853973347, 0.7071752369554196, false), B = F(38.13547087602444, 0, 0.5003270373238773, true), nb = Math.floor(c[0].length / hop), e = new Float64Array(nb);
  for (const x of c) { let a1 = 0, a2 = 0, b1 = 0, b2 = 0; for (let i = 0; i < nb * hop; i++) { const v = x[i], y = A[0] * v + a1; a1 = A[1] * v - A[3] * y + a2; a2 = A[2] * v - A[4] * y; const w = y + b1; b1 = -2 * y - B[3] * w + b2; b2 = y - B[4] * w; e[(i / hop) | 0] += w * w; } }
  const mul = c.length === 1 ? 2 : 1; for (let i = 0; i + 4 <= nb; i++) P.push((e[i] + e[i + 1] + e[i + 2] + e[i + 3]) / (4 * hop) * mul); const L = (p: number) => -0.691 + 10 * Math.log10(p + 1e-15), a = P.filter(p => L(p) > -70); if (!a.length) return -99; const m = L(a.reduce((s, p) => s + p, 0) / a.length) - 10, b = a.filter(p => L(p) > m); return L(b.reduce((s, p) => s + p, 0) / b.length);
}
