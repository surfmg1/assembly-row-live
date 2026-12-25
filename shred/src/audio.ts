// The game's ears: music player bus, one-shot effects, and the continuous sounds of riding. Safe without an AudioContext.
import { ceiling, mastered, Music, TRACKS } from './music';
import type { Chs } from './audio-dsp';
import { BEDS, BEDS_HALF, CHASE, chaseKind, SHOTS } from './audio-amb';
import { LOOPS, render, SFX, type LoopName, type Sfx, type SoundName } from './audio-sfx';
import type { Songs } from './songs';
import type { Ambience } from './level-types';
import type { SfxName } from './ui-types';

export interface RideState { speed: number; edge: number; air: boolean; grind: boolean; pipe: boolean; brake: number; tow: boolean; paused: boolean; /** What is under the board, 0..1 each. Neither = groomed snow. */ surface?: { ice: number; powder: number } }
export interface Audio {
  /** Call from a user gesture (any number of times): creates or resumes the context. */
  unlock(): void; volumes(music: number, sfx: number): void;
  play(trackId: string): void; stop(): void; next(ids: string[], shuffle?: boolean): string; readonly current: string | null;
  /** v: 0..1 strength for impacts, whooshes, grab-like sounds (default 1); for `coin` the pickup streak 0,1,2..; for `combo` semitones up; for `medal` 0 bronze, 1 silver, 2 gold. */
  sfx(name: SfxName, v?: number): void; ride(s: RideState): void; plow(distance: number): void; beat(): number; energy(): number;
  /** The sound of the place, very quiet under the music, until changed. null = silence. */
  setAmbience(a: Ambience | null): void;
  /** Call these every frame while they matter, like ride(); they fade by themselves when the calls stop. Metres to the avalanche behind you, 999 = none. */
  slide(distance: number): void;
  /** Metres to whoever is after you (999 = nobody) and who that is: 'patrol' | 'ranger' | 'guard' | 'drone' | 'police', or a name containing one of those. */
  chase(distance: number, who: string): void;
  /** Heartbeat when the rider is nearly done for: 0 none .. 1 pounding. */
  heart(level: number): void;
  /** Extra wind on open ridges and summits, 0..1, until changed. */
  windy(v: number): void;
}
interface Aim { p: AudioParam; v: number; eps: number }
interface Layer { buf: LoopName; src: AudioBufferSourceNode | null; f: BiquadFilterNode; g: GainNode; gain: Aim; freq: Aim; rate: number; idle: number }
type Win = { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext };
const clamp = (x: number, a = 0, b = 1) => x !== x ? a : x < a ? a : x > b ? b : x; // NaN counts as a
/** What to render first: the sounds needed soonest. Anything asked for earlier jumps the queue. */
const ORDER: string[] = [...(['click', 'hover', 'back', 'count', 'go', 'glide', 'groom', 'edge', 'jump', 'land', 'coin', 'wind', 'powder', 'landSoft', 'spray', 'whoosh', 'landHard', 'near', 'bail', 'combo', 'bank', 'grab', 'icy', 'landIce', 'railOn', 'railOff', 'grind', 'perfect', 'flowOn', 'flowOff'] satisfies SoundName[]), ...Object.keys(SFX).filter(n => !SFX[n as SfxName].half), ...Object.keys(LOOPS).filter(n => !BEDS_HALF.has(n))];
type LayerName = LoopName | 'engine' | 'gale';
const LAYERS: [LayerName, BiquadFilterType, number, number, LoopName?][] = [['glide', 'lowpass', 2000, 0.4], ['groom', 'lowpass', 3000, 0.4], ['powder', 'lowpass', 1200, 0.4], ['icy', 'highpass', 500, 0.5], ['edge', 'bandpass', 2600, 0.5], ['spray', 'lowpass', 6000, 0.4], ['wind', 'lowpass', 900, 0.6], ['grind', 'highpass', 200, 0.5], ['tow', 'lowpass', 1600, 0.6], ['diesel', 'lowpass', 900, 0.5], ['beeper', 'lowpass', 2500, 0.5], ['roar', 'lowpass', 400, 0.5], ['debris', 'lowpass', 1500, 0.5], ['engine', 'lowpass', 900, 0.5, 'tow'], ['droneFly', 'lowpass', 2500, 0.5], ['gale', 'bandpass', 600, 0.7, 'wind']];
const RIDE: LayerName[] = ['glide', 'groom', 'powder', 'icy', 'edge', 'spray', 'wind', 'grind', 'tow'], PARK_IT = 0.5;

export function createAudio(songs?: Songs): Audio {
  const W = globalThis as unknown as Win, AC = W.AudioContext ?? W.webkitAudioContext, music = new Music(null, null, songs ?? null);
  let ctx: AudioContext | null = null, mv = 0.8, sv = 0.8, mGain: GainNode, sGain: GainNode, rideBus: GainNode, open: BiquadFilterNode, thin: BiquadFilterNode, hush: GainNode, an: AnalyserNode, wave: Float32Array<ArrayBuffer>;
  let aOpen: Aim, aThin: Aim, aHush: Aim, aPan: Aim | null = null, lastRide = -9, lastPlow = -9, airAt = -1, hushed = 0, swell = -9, duckUntil = -9, duckAmt = 0, en = 0, enT = 0, voices = 0;
  let amb: Ambience | null = null, ambBus: GainNode, beds: { n: string; s: AudioBufferSourceNode; g: GainNode }[] = [], shotAt = 0, lastSlide = -9, near = 0, lastChase = -9, chaseAt = 0, lastHeart = -9, beatAt = 0, gale = 0, iceNow = 0, powNow = 0, spec: Float32Array<ArrayBuffer>, hT = -1, bass = 0, floor = 0, period = 0.5, hit = 0;
  const buf = new Map<string, AudioBuffer>(), layers = new Map<LayerName, Layer>(), queue = ORDER.slice(), lastAt = new Map<string, number>(); let job: { name: string; sr: number; it: Generator<void, Chs, void> } | null = null, pump: ReturnType<typeof setTimeout> | null = null;

  const mk = (p: AudioParam, eps: number): Aim => ({ p, v: p.value, eps });
  /** Glide a parameter to a target, but only touch the automation list when the target has really moved. */
  const aim = (a: Aim, v: number, tc: number): void => { if (Math.abs(v - a.v) <= a.eps * Math.max(Math.abs(a.v), 0.02) && (v !== 0 || a.v === 0)) return; a.v = v; a.p.setTargetAtTime(v, ctx!.currentTime, tc); };

  function build(c: AudioContext): void {
    ctx = c; const G = (v: number) => { const g = c.createGain(); g.gain.value = v; return g; }, fin = ceiling(c), m = mastered(c); fin.out.connect(c.destination);
    open = c.createBiquadFilter(); open.type = 'lowpass'; open.frequency.value = 20000; open.Q.value = 0.2; thin = c.createBiquadFilter(); thin.type = 'highpass'; thin.frequency.value = 12; thin.Q.value = 0.2;
    hush = G(1); mGain = G(mv * mv); sGain = G(sv * sv); rideBus = G(1); an = c.createAnalyser(); an.fftSize = 1024; an.smoothingTimeConstant = 0; wave = new Float32Array(1024); spec = new Float32Array(8); ambBus = G(1); ambBus.connect(sGain);
    m.out.connect(open).connect(thin).connect(hush).connect(mGain).connect(fin.in); m.out.connect(an); rideBus.connect(sGain).connect(fin.in);
    aOpen = mk(open.frequency, 0.02); aThin = mk(thin.frequency, 0.03); aHush = mk(hush.gain, 0.01);
    for (const [n, ty, f, q, src] of LAYERS) { const fl = c.createBiquadFilter(), g = G(0); fl.type = ty; fl.frequency.value = f; fl.Q.value = q; fl.connect(g); if (n === 'edge' && c.createStereoPanner) { const p = c.createStereoPanner(); g.connect(p).connect(rideBus); aPan = mk(p.pan, 0.05); } else g.connect(rideBus); layers.set(n, { buf: src ?? n as LoopName, src: null, f: fl, g, gain: mk(g.gain, 0.02), freq: mk(fl.frequency, 0.02), rate: 1, idle: 0 }); }
    music.attach(c, m.in); work(); setInterval(keep, 200);
    if (typeof document !== 'undefined') { document.addEventListener('visibilitychange', () => { music.own.sleep(document.hidden); if (document.hidden) void c.suspend().catch(() => {}); else wake(); }); for (const e of ['touchend', 'pointerdown', 'keydown']) document.addEventListener(e, wake, { passive: true }); }
  }
  /** iOS parks the context on calls, Siri and lock screens as 'interrupted'; any later touch brings it back. */
  function wake(): void { music.own.touch(); if (ctx && ctx.state !== 'running' && ctx.state !== 'closed' && !(typeof document !== 'undefined' && document.hidden)) void ctx.resume().catch(() => {}); }
  /** Render effects a few milliseconds at a time until all are in memory. Beds and distant sounds can live at half rate. */
  function work(): void {
    if (pump !== null || !ctx) return; const go = (): void => {
      pump = null; const c = ctx!, t0 = performance.now(), lim = c.currentTime - lastRide < 0.4 ? 2 : 4;
      while (performance.now() - t0 < lim) { if (!job) { const n = queue.shift(); if (!n) return; if (buf.has(n)) continue; const sr = SFX[n as SfxName]?.half || BEDS_HALF.has(n) ? c.sampleRate / 2 : c.sampleRate; job = { name: n, sr, it: n in LOOPS ? LOOPS[n as LoopName](sr) : render(n as SfxName, sr) }; } const r = job.it.next(); if (r.done) { const x = r.value, b = c.createBuffer(x.length, x[0].length, job.sr); for (let i = 0; i < x.length; i++) b.getChannelData(i).set(x[i]); buf.set(job.name, b); job = null; } }
      pump = setTimeout(go, 10);
    }; pump = setTimeout(go, 0);
  }
  /** Ask for a sound soon. */
  function need(n: string, now = true): boolean { if (buf.has(n)) return true; if (job?.name === n) return false; const i = queue.indexOf(n); if (i > 0 && now) queue.splice(i, 1); if (i !== 0 && (now || i < 0)) { if (now) queue.unshift(n); else queue.push(n); } work(); return false; }
  function layer(n: LayerName, gain: number, freq: number, rate: number, tc = 0.07): void {
    const l = layers.get(n)!, t = ctx!.currentTime; if (gain < 0.002) gain = 0;
    if (gain > 0) { l.idle = t; if (!l.src) { const b = buf.get(l.buf); if (!b) { need(l.buf); return; } const s = ctx!.createBufferSource(); s.buffer = b; s.loop = true; s.playbackRate.value = rate; l.rate = rate; s.connect(l.f); s.start(t, n === 'beeper' ? 0 : Math.random() * b.duration); l.src = s; } }
    if (!l.src) return; aim(l.gain, gain, tc); if (gain > 0) { aim(l.freq, freq, tc); if (Math.abs(rate - l.rate) > 0.01) { l.rate = rate; l.src.playbackRate.setTargetAtTime(rate, t, 0.09); } } else if (t - l.idle > 3) { l.src.stop(); l.src.disconnect(); l.src = null; }
  }
  /** One sound somewhere in the scene: gain, pan, a low-pass for distance, pitch. */
  function shot(n: string, gain: number, pan = 0, lp = 20000, rate = 1, at = 0, bus: AudioNode = ambBus): void {
    const c = ctx!; if (!need(n, false) || voices > 20) return; const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(); s.buffer = buf.get(n)!; s.playbackRate.value = rate; g.gain.value = gain; f.type = 'lowpass'; f.frequency.value = Math.min(lp, c.sampleRate * 0.45); f.Q.value = 0.3; s.connect(f).connect(g); let end: AudioNode = g; if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); g.connect(p); end = p; } end.connect(bus); voices++; s.onended = () => { voices--; end.disconnect(); }; s.start(at || c.currentTime);
  }
  /** The place around you: a couple of loops and now and then something in the distance. */
  function place(t: number): void {
    const want = amb ? BEDS[amb] : []; for (const b of beds) if (!want.some(w => w[0] === b.n)) { b.g.gain.setTargetAtTime(0, t, 0.5); const s = b.s, g = b.g; s.stop(t + 3); s.onended = () => g.disconnect(); } beds = beds.filter(b => want.some(w => w[0] === b.n)); if (!amb) return;
    for (const [n, g] of want) if (!beds.some(b => b.n === n) && need(n, false)) { const s = ctx!.createBufferSource(), o = ctx!.createGain(); s.buffer = buf.get(n)!; s.loop = true; o.gain.value = 0; o.gain.setTargetAtTime(g, t, 1.2); s.connect(o).connect(ambBus); s.start(t, Math.random() * s.buffer.duration); beds.push({ n, s, g: o }); }
    const S = SHOTS[amb]; if (!shotAt) { shotAt = t + 3 + 4 * Math.random(); for (const x of S.list) need(x[0], false); } if (t < shotAt) return; shotAt = t + S.every * (0.5 + Math.random()); let q = Math.random() * S.list.reduce((a, x) => a + x[1], 0); const x = S.list.find(y => (q -= y[1]) <= 0) ?? S.list[0]; shot(x[0], x[2] * (0.6 + 0.4 * Math.random()), Math.random() * 1.6 - 0.8, x[3], 0.94 + 0.12 * Math.random());
  }
  /** Loudness of the music as a whole; elements that cannot be routed follow it by volume alone. */
  const loud = (v: number, tc: number, muffled = 0): void => { aim(aHush, v, tc); music.own.level = mv * mv * v * (1 - 0.35 * muffled); };
  /** Housekeeping: let everything settle when the game stops calling, and set the baking budget. */
  function keep(): void {
    const t = ctx!.currentTime; if (t - lastRide > PARK_IT) { for (const n of RIDE) layer(n, 0, 0, 1, 0.12); airAt = -1; hushed = 0; aim(aOpen, 20000, 0.2); aim(aThin, 12, 0.2); loud(t < duckUntil ? 1 - duckAmt : 1, 0.25); } if (t - lastPlow > PARK_IT) { layer('diesel', 0, 0, 1, 0.2); layer('beeper', 0, 0, 1, 0.2); }
    if (t - lastSlide > PARK_IT) { near = 0; layer('roar', 0, 0, 1, 0.5); layer('debris', 0, 0, 1, 0.5); } if (t - lastChase > PARK_IT) { layer('engine', 0, 0, 1, 0.3); layer('droneFly', 0, 0, 1, 0.3); chaseAt = 0; }
    layer('gale', 0.5 * gale, 500 + 500 * gale, 0.9 + 0.2 * gale, 0.8); place(t); music.slice = t - lastRide < 0.4 ? 2.5 : 4;
  }
  /** Listen to the low end once a frame: `bass` jumps on a kick, and the gaps between jumps give a tempo. */
  function hear(t: number): void {
    const dt = t - hT; if (dt <= 0.004) return; hT = t; an.getFloatFrequencyData?.(spec); let q = 0; for (let i = 1; i < 4; i++) q += Math.pow(10, Math.max(-100, spec[i]) / 10); q = Math.sqrt(q); const up = q - bass, gap = t - hit; bass = q; floor += (q - floor) * Math.min(1, dt * 1.5);
    if (up > floor * 0.45 && q > floor * 1.15 && q > 0.01 && gap > 0.24) { const n = Math.max(1, Math.round(gap / period)), one = gap / n, err = gap - n * period; if (gap > 4 * period || Math.abs(err) < 0.22 * period) { if (n < 5 && one > 0.42 && one < 0.72) period += (one - period) * 0.15; hit = t; } else if (n > 2) hit = t; }
  }

  return {
    unlock() {
      if (!AC) return;
      if (!ctx) { try { const nav = (globalThis as { navigator?: { audioSession?: { type: string } } }).navigator; if (nav?.audioSession) nav.audioSession.type = 'playback'; } catch { /* only on iOS */ } let c: AudioContext; try { c = new AC({ latencyHint: 'interactive' }); } catch { return; } build(c); const s = c.createBufferSource(); s.buffer = c.createBuffer(1, 1, c.sampleRate); s.connect(c.destination); s.start(); }
      wake();
    },
    volumes(m, s) { mv = clamp(m); sv = clamp(s); music.own.level = mv * mv; if (ctx) { mGain.gain.setTargetAtTime(mv * mv, ctx.currentTime, 0.04); sGain.gain.setTargetAtTime(sv * sv, ctx.currentTime, 0.04); } },
    play(id) { music.play(id); }, stop() { music.stop(); }, get current() { return music.current; },
    next(ids, shuffle = false) { music.list(ids, shuffle); const got = music.pick(), id = got && music.valid(got) ? got : Object.keys(TRACKS)[0]; music.play(id); return id; },
    sfx(name, v) {
      const c = ctx; let d: Sfx | undefined = SFX[name]; if (!c || !d || c.state !== 'running' || sv === 0) return; let b = buf.get(name); if (!b) { need(name); return; }
      if (name === 'land') { const k = powNow > 0.5 ? 'landSoft' : iceNow > 0.5 ? 'landIce' : ''; if (k && buf.has(k)) { b = buf.get(k)!; d = SFX[k]; } } // the snow you come down on
      const t = c.currentTime; if (t - (lastAt.get(name) ?? -9) < 0.028 || voices > 18) return; lastAt.set(name, t); const val = v ?? (name === 'coin' || name === 'combo' || name === 'medal' ? 0 : 1), m = d.v?.(name === 'coin' || name === 'combo' || name === 'medal' ? val : clamp(val)) ?? {}, s = c.createBufferSource(), g = c.createGain();
      s.buffer = b; s.playbackRate.value = Math.pow(2, ((m.st ?? 0) + (d.jit ? (Math.random() - 0.5) * d.jit : 0)) / 12); g.gain.value = (m.g ?? 1); s.connect(g).connect(sGain); voices++; s.onended = () => { voices--; g.disconnect(); }; s.start(t);
      if (d!.duck) { duckUntil = t + d.len * 0.75; duckAmt = d.duck * 0.75; aim(aHush, 1 - duckAmt, 0.06); }
    },
    ride(s) {
      const c = ctx; if (!c) return; const t = c.currentTime; lastRide = t; const run = s.paused ? 0 : 1, sp = clamp(Math.abs(s.speed) / 25), e = clamp(Math.abs(s.edge)), snow = run && !s.air && !s.grind ? 1 : 0, f = s.surface, ice = f ? clamp(f.ice) : s.pipe ? 0.8 : 0, pow = f ? clamp(f.powder) * (1 - ice) : 0, hard = 1 - ice - pow; iceNow = ice; powNow = pow;
      const go = snow * Math.pow(sp, 0.9), tg = snow ? 0.06 : 0.025; layer('glide', go * (0.5 * hard + 0.36 * pow + 0.16 * ice) * (1 - 0.35 * e), (650 + 5200 * sp) * (1 - 0.6 * pow), 0.82 + 0.4 * sp, tg);
      layer('groom', go * 0.42 * hard * (1 - 0.6 * e), 900 + 3800 * sp, 0.55 + 0.85 * sp, tg); layer('powder', go * pow * (0.6 + 0.25 * e), 500 + 1500 * sp, 0.8 + 0.4 * sp, tg); layer('icy', go * ice * (0.42 + 0.5 * e), 420 + 500 * sp, 0.8 + 0.45 * sp, tg);
      layer('edge', snow * 0.85 * Math.pow(e, 1.35) * clamp(Math.abs(s.speed) / 11) * (1 + 0.15 * ice - 0.75 * pow), (1700 + 1900 * e + 900 * sp) * (1 + 0.35 * ice - 0.4 * pow), 0.84 + 0.36 * sp + 0.16 * ice, snow ? 0.045 : 0.02); if (aPan && snow) aim(aPan, clamp(s.edge, -1, 1) * 0.3, 0.08);
      layer('spray', snow * (0.8 * clamp(s.brake) + 0.42 * pow * e * e) * clamp(Math.abs(s.speed) / 8), 2200 + 5200 * sp, 0.85 + 0.3 * sp, snow ? 0.05 : 0.03);
      layer('wind', run * ((s.air ? 0.3 : 0.05) * clamp(Math.abs(s.speed) / 12) + 0.45 * sp * sp), 350 + 1500 * sp + (s.air ? 300 : 0), 0.85 + 0.45 * sp, 0.16);
      layer('grind', run && s.grind ? 0.42 + 0.35 * sp : 0, 180, 0.8 + 0.42 * sp, 0.02); layer('tow', run && s.tow ? 0.4 : 0, 700 + 1800 * sp, 0.62 + 0.85 * sp, 0.12);
      // the world hushes in the air, then opens with a small swell on landing
      let h = 0; if (s.air && run) { if (airAt < 0) airAt = t; h = clamp((t - airAt - 0.16) / 0.45); } else { if (hushed > 0.35 && run) swell = t; airAt = -1; } hushed = h;
      const duck = (t < duckUntil ? 1 - duckAmt : 1) * (1 - 0.3 * near), up = t - swell < 0.28 ? 1.14 : 1; aim(aOpen, s.paused ? 800 : 20000 * Math.pow(0.115, h), s.paused ? 0.12 : h > 0 ? 0.14 : 0.05); aim(aThin, 12 + 170 * h, h > 0 ? 0.15 : 0.05); loud((s.paused ? 0.5 : (1 - 0.24 * h) * up) * duck, h > 0 ? 0.14 : 0.06, h);
    },
    plow(d) { const c = ctx; if (!c) return; lastPlow = c.currentTime; const k = d >= 0 && d < 70 ? 1 - d / 70 : 0; layer('diesel', 1.1 * k * k, 260 + 2600 * k * k, 0.96 + 0.1 * k, 0.1); layer('beeper', 0.5 * k * k, 500 + 3600 * k * k, 1, 0.1); },
    setAmbience(a) { if (a === amb) return; amb = a; shotAt = 0; if (ctx) { if (a) for (const b of BEDS[a]) need(b[0]); place(ctx.currentTime); } },
    slide(d) {
      const c = ctx; if (!c) return; lastSlide = c.currentTime; const k = d >= 0 && d < 220 ? 1 - d / 220 : 0, n = near = d >= 0 && d < 45 ? 1 - d / 45 : 0; if (d >= 999 || !k) { layer('roar', 0, 0, 1, 0.4); layer('debris', 0, 0, 1, 0.4); return; }
      layer('roar', 0.12 * k + 1.15 * k * k * k, 140 + 900 * k * k, 0.8 + 0.22 * n, 0.15); layer('debris', 1.1 * n * n + 0.25 * k * k * k, 600 + 6500 * n, 0.85 + 0.25 * n, 0.12); if (n > 0.15 && Math.random() < 0.012 * n) shot('crack', 0.35 * n, Math.random() * 1.4 - 0.7, 2500 + 5000 * n, 0.6 + 0.3 * Math.random(), 0, sGain);
    },
    chase(d, who) {
      const c = ctx; if (!c) return; const t = lastChase = c.currentTime, k = d >= 0 && d < 160 ? 1 - d / 160 : 0, kind = chaseKind(who), w = CHASE[kind], air = kind === 'drone'; layer(air ? 'droneFly' : 'engine', k ? (air ? 0.75 : w.engine) * (0.12 + 0.88 * k * k) : 0, air ? 1200 + 6000 * k : 300 + 2200 * k * k, (air ? 0.85 : 0.95) + 0.3 * k, 0.12); layer(air ? 'engine' : 'droneFly', 0, 0, 1, 0.3); if (!k) { chaseAt = 0; return; }
      if (!chaseAt) { for (const x of w.calls) need(x[0]); chaseAt = t + 0.25; } if (t < chaseAt) return; const x = w.calls[Math.random() < 0.62 ? 0 : 1 + Math.floor(Math.random() * (w.calls.length - 1))] ?? w.calls[0]; shot(x[0], x[1] * (0.18 + 0.82 * k * k), Math.random() * 0.9 - 0.45, 900 + 9000 * k * k, 0.97 + 0.08 * k, 0, sGain); chaseAt = t + SFX[x[0]].len * 0.8 + (3.4 - 2.6 * k) * (0.7 + 0.6 * Math.random());
    },
    heart(v) { const c = ctx; if (!c) return; const t = c.currentTime; v = clamp(v); if (t - lastHeart > PARK_IT || beatAt < t) beatAt = t + 0.05; lastHeart = t; if (v < 0.02) { beatAt = t + 0.05; return; } if (!need('heart')) return; if (beatAt < t + 0.1) { shot('heart', 0.25 + 0.4 * v, 0, 400 + 300 * v, 0.95 + 0.1 * v, beatAt, sGain); beatAt += 60 / (68 + 62 * v); } },
    windy(v) { gale = clamp(v); },
    beat() { const b = music.beat(); if (b >= 0 || !ctx) return Math.max(0, b); const t = ctx.currentTime; hear(t); const x = (t - hit) / period; return x - Math.floor(x); },
    energy() {
      if (!ctx || !music.current) return 0; const t = ctx.currentTime, dt = Math.min(0.2, t - enT); if (dt <= 0) return en; enT = t; let x: number;
      if (music.own.plain) { const b = music.beat(); x = mv === 0 ? 0 : 0.3 + 0.4 * Math.exp(-4 * (b < 0 ? (t * 2) % 1 : b)); } // nothing to listen to: follow the known tempo
      else { an.getFloatTimeDomainData?.(wave); let q = 0; for (let i = 0; i < wave.length; i += 2) q += wave[i] * wave[i]; x = clamp((Math.sqrt(q / (wave.length / 2)) - 0.03) / 0.33); }
      en += (x - en) * (1 - Math.exp(-dt / (x > en ? 0.025 : 0.17))); return en;
    },
  };
}
