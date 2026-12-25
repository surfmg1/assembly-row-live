// The game's ears: music player bus, one-shot effects, and the continuous sounds of riding. Safe without an AudioContext.
import { ceiling, mastered, Music, TRACKS } from './music';
import type { Chs } from './audio-dsp';
import { LOOPS, render, SFX, type LoopName } from './audio-sfx';
import type { SfxName } from './ui-types';

export interface RideState { speed: number; edge: number; air: boolean; grind: boolean; pipe: boolean; brake: number; tow: boolean; paused: boolean }
export interface Audio {
  /** Call from a user gesture (any number of times): creates or resumes the context. */
  unlock(): void; volumes(music: number, sfx: number): void;
  play(trackId: string): void; stop(): void; next(ids: string[], shuffle?: boolean): string; readonly current: string | null;
  /** v: 0..1 strength for impacts, whooshes, grab-like sounds (default 1); for `coin` the pickup streak 0,1,2..; for `combo` semitones up; for `medal` 0 bronze, 1 silver, 2 gold. */
  sfx(name: SfxName, v?: number): void; ride(s: RideState): void; plow(distance: number): void; beat(): number; energy(): number;
}
interface Aim { p: AudioParam; v: number; eps: number }
interface Layer { src: AudioBufferSourceNode | null; f: BiquadFilterNode; g: GainNode; gain: Aim; freq: Aim; rate: number; idle: number }
type Win = { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext };
const clamp = (x: number, a = 0, b = 1) => x !== x ? a : x < a ? a : x > b ? b : x; // NaN counts as a
/** What to render first: the sounds needed soonest. */
const ORDER: (SfxName | LoopName)[] = ['click', 'hover', 'back', 'count', 'go', 'glide', 'edge', 'jump', 'land', 'coin', 'wind', 'spray', 'whoosh', 'landHard', 'near', 'bail', 'combo', 'bank', 'grab', 'railOn', 'railOff', 'grind', 'equip', 'crash', 'honk', 'dog', 'yelp', 'goose', 'turkey', 'packShake', 'packOpen', 'revealCommon', 'revealRare', 'revealEpic', 'revealLegendary', 'cash', 'coinRun', 'medal', 'tow', 'bungee', 'diesel', 'beeper', 'train', 'bell', 'crowd'];
const LAYERS: [LoopName, BiquadFilterType, number, number][] = [['glide', 'lowpass', 2000, 0.4], ['edge', 'bandpass', 2600, 0.5], ['spray', 'lowpass', 6000, 0.4], ['wind', 'lowpass', 900, 0.6], ['grind', 'highpass', 200, 0.5], ['tow', 'lowpass', 1600, 0.6], ['diesel', 'lowpass', 900, 0.5], ['beeper', 'lowpass', 2500, 0.5]];

export function createAudio(): Audio {
  const W = globalThis as unknown as Win, AC = W.AudioContext ?? W.webkitAudioContext, music = new Music(null, null);
  let ctx: AudioContext | null = null, mv = 0.8, sv = 0.8, mGain: GainNode, sGain: GainNode, rideBus: GainNode, open: BiquadFilterNode, thin: BiquadFilterNode, hush: GainNode, an: AnalyserNode, wave: Float32Array<ArrayBuffer>;
  let aOpen: Aim, aThin: Aim, aHush: Aim, aPan: Aim | null = null, lastRide = -9, lastPlow = -9, airAt = -1, hushed = 0, swell = -9, duckUntil = -9, duckAmt = 0, en = 0, enT = 0, voices = 0;
  const buf = new Map<string, AudioBuffer>(), layers = new Map<LoopName, Layer>(), queue: string[] = [...ORDER], lastAt = new Map<string, number>(); let job: { name: string; it: Generator<void, Chs, void> } | null = null, pump: ReturnType<typeof setTimeout> | null = null;

  const mk = (p: AudioParam, eps: number): Aim => ({ p, v: p.value, eps });
  /** Glide a parameter to a target, but only touch the automation list when the target has really moved. */
  const aim = (a: Aim, v: number, tc: number): void => { if (Math.abs(v - a.v) <= a.eps * Math.max(Math.abs(a.v), 0.02) && (v !== 0 || a.v === 0)) return; a.v = v; a.p.setTargetAtTime(v, ctx!.currentTime, tc); };

  function build(c: AudioContext): void {
    ctx = c; const G = (v: number) => { const g = c.createGain(); g.gain.value = v; return g; }, fin = ceiling(c), m = mastered(c); fin.out.connect(c.destination);
    open = c.createBiquadFilter(); open.type = 'lowpass'; open.frequency.value = 20000; open.Q.value = 0.2; thin = c.createBiquadFilter(); thin.type = 'highpass'; thin.frequency.value = 12; thin.Q.value = 0.2;
    hush = G(1); mGain = G(mv * mv); sGain = G(sv * sv); rideBus = G(1); an = c.createAnalyser(); an.fftSize = 1024; an.smoothingTimeConstant = 0; wave = new Float32Array(1024);
    m.out.connect(open).connect(thin).connect(hush).connect(mGain).connect(fin.in); m.out.connect(an); rideBus.connect(sGain).connect(fin.in);
    aOpen = mk(open.frequency, 0.02); aThin = mk(thin.frequency, 0.03); aHush = mk(hush.gain, 0.01);
    for (const [n, ty, f, q] of LAYERS) { const fl = c.createBiquadFilter(), g = G(0); fl.type = ty; fl.frequency.value = f; fl.Q.value = q; fl.connect(g); if (n === 'edge' && c.createStereoPanner) { const p = c.createStereoPanner(); g.connect(p).connect(rideBus); aPan = mk(p.pan, 0.05); } else g.connect(rideBus); layers.set(n, { src: null, f: fl, g, gain: mk(g.gain, 0.02), freq: mk(fl.frequency, 0.02), rate: 1, idle: 0 }); }
    music.attach(c, m.in); work(); setInterval(keep, 200);
    if (typeof document !== 'undefined') { document.addEventListener('visibilitychange', () => { if (document.hidden) void c.suspend().catch(() => {}); else wake(); }); for (const e of ['touchend', 'pointerdown', 'keydown']) document.addEventListener(e, wake, { passive: true }); }
  }
  /** iOS parks the context on calls, Siri and lock screens as 'interrupted'; any later touch brings it back. */
  function wake(): void { if (ctx && ctx.state !== 'running' && ctx.state !== 'closed' && !(typeof document !== 'undefined' && document.hidden)) void ctx.resume().catch(() => {}); }
  /** Render effects a few milliseconds at a time until all are in memory. */
  function work(): void {
    if (pump !== null || !ctx) return; const go = (): void => {
      pump = null; const c = ctx!, t0 = performance.now(), lim = c.currentTime - lastRide < 0.4 ? 2 : 4;
      while (performance.now() - t0 < lim) { if (!job) { const n = queue.shift(); if (!n) return; if (buf.has(n)) continue; job = { name: n, it: n in LOOPS ? LOOPS[n as LoopName](c.sampleRate) : render(n as SfxName, c.sampleRate) }; } const r = job.it.next(); if (r.done) { const x = r.value, b = c.createBuffer(x.length, x[0].length, c.sampleRate); for (let i = 0; i < x.length; i++) b.getChannelData(i).set(x[i]); buf.set(job.name, b); job = null; } }
      pump = setTimeout(go, 10);
    }; pump = setTimeout(go, 0);
  }
  function layer(n: LoopName, gain: number, freq: number, rate: number, tc = 0.07): void {
    const l = layers.get(n)!, t = ctx!.currentTime; if (gain < 0.002) gain = 0;
    if (gain > 0) { l.idle = t; if (!l.src) { const b = buf.get(n); if (!b) return; const s = ctx!.createBufferSource(); s.buffer = b; s.loop = true; s.playbackRate.value = rate; l.rate = rate; s.connect(l.f); s.start(t, n === 'beeper' ? 0 : Math.random() * b.duration); l.src = s; } }
    if (!l.src) return; aim(l.gain, gain, tc); if (gain > 0) { aim(l.freq, freq, tc); if (Math.abs(rate - l.rate) > 0.01) { l.rate = rate; l.src.playbackRate.setTargetAtTime(rate, t, 0.09); } } else if (t - l.idle > 3) { l.src.stop(); l.src.disconnect(); l.src = null; }
  }
  /** Housekeeping: let everything settle when the game stops calling, and set the baking budget. */
  function keep(): void { const t = ctx!.currentTime; if (t - lastRide > 0.5) { for (const n of ['glide', 'edge', 'spray', 'wind', 'grind', 'tow'] as LoopName[]) layer(n, 0, 0, 1, 0.12); airAt = -1; hushed = 0; aim(aOpen, 20000, 0.2); aim(aThin, 12, 0.2); aim(aHush, t < duckUntil ? 1 - duckAmt : 1, 0.25); } if (t - lastPlow > 0.5) { layer('diesel', 0, 0, 1, 0.2); layer('beeper', 0, 0, 1, 0.2); } music.slice = t - lastRide < 0.4 ? 2.5 : 4; }

  return {
    unlock() {
      if (!AC) return;
      if (!ctx) { try { const nav = (globalThis as { navigator?: { audioSession?: { type: string } } }).navigator; if (nav?.audioSession) nav.audioSession.type = 'playback'; } catch { /* only on iOS */ } let c: AudioContext; try { c = new AC({ latencyHint: 'interactive' }); } catch { return; } build(c); const s = c.createBufferSource(); s.buffer = c.createBuffer(1, 1, c.sampleRate); s.connect(c.destination); s.start(); }
      wake();
    },
    volumes(m, s) { mv = clamp(m); sv = clamp(s); if (ctx) { mGain.gain.setTargetAtTime(mv * mv, ctx.currentTime, 0.04); sGain.gain.setTargetAtTime(sv * sv, ctx.currentTime, 0.04); } },
    play(id) { music.play(id); }, stop() { music.stop(); }, get current() { return music.current; },
    next(ids, shuffle = false) { music.list(ids, shuffle); const id = music.pick() ?? Object.keys(TRACKS)[0]; music.play(id); return id; },
    sfx(name, v) {
      const c = ctx, d = SFX[name]; if (!c || !d || c.state !== 'running' || sv === 0) return; const b = buf.get(name); if (!b) { const i = queue.indexOf(name); if (i > 0) { queue.splice(i, 1); queue.unshift(name); } return; }
      const t = c.currentTime; if (t - (lastAt.get(name) ?? -9) < 0.028 || voices > 18) return; lastAt.set(name, t); const val = v ?? (name === 'coin' || name === 'combo' || name === 'medal' ? 0 : 1), m = d.v?.(name === 'coin' || name === 'combo' || name === 'medal' ? val : clamp(val)) ?? {}, s = c.createBufferSource(), g = c.createGain();
      s.buffer = b; s.playbackRate.value = Math.pow(2, ((m.st ?? 0) + (d.jit ? (Math.random() - 0.5) * d.jit : 0)) / 12); g.gain.value = (m.g ?? 1); s.connect(g).connect(sGain); voices++; s.onended = () => { voices--; g.disconnect(); }; s.start(t);
      if (d.duck) { duckUntil = t + d.len * 0.75; duckAmt = d.duck * 0.75; aim(aHush, 1 - duckAmt, 0.06); }
    },
    ride(s) {
      const c = ctx; if (!c) return; const t = c.currentTime; lastRide = t; const run = s.paused ? 0 : 1, sp = clamp(Math.abs(s.speed) / 25), e = clamp(Math.abs(s.edge)), snow = run && !s.air && !s.grind ? 1 : 0, ice = s.pipe ? 1 : 0;
      layer('glide', snow * 0.62 * Math.pow(sp, 0.9) * (1 - 0.35 * e), (650 + 5200 * sp) * (1 + 0.5 * ice), 0.82 + 0.4 * sp + 0.12 * ice, snow ? 0.06 : 0.025);
      layer('edge', snow * 0.85 * Math.pow(e, 1.35) * clamp(Math.abs(s.speed) / 11) * (1 + 0.15 * ice), (1700 + 1900 * e + 900 * sp) * (1 + 0.35 * ice), 0.84 + 0.36 * sp + 0.16 * ice, snow ? 0.045 : 0.02); if (aPan && snow) aim(aPan, clamp(s.edge, -1, 1) * 0.3, 0.08);
      layer('spray', snow * 0.8 * clamp(s.brake) * clamp(Math.abs(s.speed) / 8), 2200 + 5200 * sp, 0.85 + 0.3 * sp, snow ? 0.05 : 0.03);
      layer('wind', run * ((s.air ? 0.3 : 0.05) * clamp(Math.abs(s.speed) / 12) + 0.45 * sp * sp), 350 + 1500 * sp + (s.air ? 300 : 0), 0.85 + 0.45 * sp, 0.16);
      layer('grind', run && s.grind ? 0.42 + 0.35 * sp : 0, 180, 0.8 + 0.42 * sp, 0.02); layer('tow', run && s.tow ? 0.4 : 0, 700 + 1800 * sp, 0.62 + 0.85 * sp, 0.12);
      // the world hushes in the air, then opens with a small swell on landing
      let h = 0; if (s.air && run) { if (airAt < 0) airAt = t; h = clamp((t - airAt - 0.16) / 0.45); } else { if (hushed > 0.35 && run) swell = t; airAt = -1; } hushed = h;
      const duck = t < duckUntil ? 1 - duckAmt : 1, up = t - swell < 0.28 ? 1.14 : 1; aim(aOpen, s.paused ? 800 : 20000 * Math.pow(0.115, h), s.paused ? 0.12 : h > 0 ? 0.14 : 0.05); aim(aThin, 12 + 170 * h, h > 0 ? 0.15 : 0.05); aim(aHush, (s.paused ? 0.5 : (1 - 0.24 * h) * up) * duck, h > 0 ? 0.14 : 0.06);
    },
    plow(d) { const c = ctx; if (!c) return; lastPlow = c.currentTime; const k = d >= 0 && d < 70 ? 1 - d / 70 : 0; layer('diesel', 1.1 * k * k, 260 + 2600 * k * k, 0.96 + 0.1 * k, 0.1); layer('beeper', 0.5 * k * k, 500 + 3600 * k * k, 1, 0.1); },
    beat() { return music.beat(); },
    energy() {
      if (!ctx || !music.current) return 0; const t = ctx.currentTime, dt = Math.min(0.2, t - enT); if (dt <= 0) return en; enT = t; if (an.getFloatTimeDomainData) an.getFloatTimeDomainData(wave); let q = 0; for (let i = 0; i < wave.length; i += 2) q += wave[i] * wave[i];
      const x = clamp((Math.sqrt(q / (wave.length / 2)) - 0.03) / 0.33); en += (x - en) * (1 - Math.exp(-dt / (x > en ? 0.025 : 0.17))); return en;
    },
  };
}
