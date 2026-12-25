// The band: bakes each track's clips into buffers in small slices, then plays the arrangement from a look-ahead timer.
import { impulse, rng, type Chs, type Gen } from './audio-dsp';
import { Clip, drums, hits, type Kit, type Track } from './audio-kit';
import { GAINS } from './audio-gains';
import { SONGS_A } from './audio-songs-a';
import { SONGS_B } from './audio-songs-b';
import { OwnPlayer } from './audio-own';
import type { Songs } from './songs';

export const TRACKS: Record<string, Track> = Object.fromEntries([...SONGS_A, ...SONGS_B].map(t => [t.id, t]));
export const barSec = (t: Track) => (t.beats ?? 4) * 60 / t.bpm;
export interface Ev { clip: string; t: number; dur: number; cut: boolean }
interface Section { t: number; dur: number; m?: [number, number]; d?: [number, number] }
export interface Plan { ev: Ev[]; sec: Section[]; len: number; first: Map<string, number>; kicks: Map<string, number[]> }
/** Unroll the song into timed clip starts for one pass. */
export function plan(tr: Track): Plan {
  const bar = barSec(tr), ev: Ev[] = [], sec: Section[] = [], first = new Map<string, number>(); let b0 = 0;
  for (const [bars, parts, o] of tr.song) {
    sec.push({ t: b0 * bar, dur: bars * bar, ...o });
    for (const p of parts.split(/\s+/)) {
      const m = /^(\w+)(?:@(\d+)(?:-(\d+))?)?$/.exec(p); if (!m || !tr.clips[m[1]]) throw new Error(`${tr.id}: bad part ${p}`);
      const d = tr.clips[m[1]], a = m[2] ? +m[2] : 0, e = m[3] ? +m[3] : m[2] ? a + d.bars : bars; if (e > bars) throw new Error(`${tr.id}: ${p} runs past its section`);
      for (let b = a; b < e; b += d.bars) { const n = Math.min(d.bars, e - b), t = (b0 + b) * bar; ev.push({ clip: m[1], t, dur: n * bar, cut: n < d.bars }); if (t < (first.get(m[1]) ?? 1e9)) first.set(m[1], t); }
    }
    b0 += bars;
  }
  ev.sort((x, y) => x.t - y.t); const kicks = new Map<string, number[]>();
  for (const k in tr.clips) { const p = tr.clips[k].pat?.k; if (p) kicks.set(k, hits(new Clip(8000, tr, tr.clips[k].bars, 1, 0, 1), p).filter(h => h.v > 0.4).map(h => h.t)); }
  return { ev, sec, len: b0 * bar, first, kicks };
}
/** Render one clip. */
export function* bake(tr: Track, name: string, kit: Kit, sr: number): Generator<void, Chs, void> {
  const d = tr.clips[name]; let seed = d.seed ?? 0; for (const ch of tr.id + name) seed = (seed * 31 + ch.charCodeAt(0)) | 0;
  const c = new Clip(sr, tr, d.bars, d.mono ? 1 : 2, d.tail ?? (d.pat ? 1.2 : 0.8), seed);
  if (d.pat) yield* drums(c, kit, d.pat, d.bus ?? tr.bus ?? {}); if (d.f) yield* d.f(c) as Gen; if (d.post) yield* d.post(c);
  // trim silence, fade the very end and guard against NaN
  let end = 0; for (const x of c.c) { let i = x.length - 1; while (i > 0 && !(Math.abs(x[i]) > 0.0004)) i--; end = Math.max(end, i + 1); }
  const out = c.c.map(x => x.slice(0, Math.max(64, end))), f = Math.min(1200, end); for (const x of out) for (let i = 0; i < f; i++) x[x.length - 1 - i] *= i / f; return out;
}
/** Basses and pads have nothing above 6 kHz, so they are kept at half rate to save memory and time. */
const HALF = new Set(['bs', 'sb', 'pd']);
/** Everything a track needs, produced a little at a time in the order the song needs it. */
export class Baker {
  clips = new Map<string, Chs>(); ir: Chs | null = null; done = false; used = 0; readonly plan: Plan; private it: Gen;
  constructor(readonly tr: Track, readonly sr: number, private onClip?: (name: string, c: Chs, sr: number) => void) { this.plan = plan(tr); this.it = this.run(); }
  private *run(): Gen {
    const kit = yield* this.tr.kit(this.sr, rng(77)); this.ir = yield* impulse(this.sr, this.tr.rv, rng(123));
    for (const [n] of [...this.plan.first].sort((a, b) => a[1] - b[1])) { const sr = this.rate(n), c = yield* bake(this.tr, n, kit, sr); if (this.onClip) this.onClip(n, c, sr); this.clips.set(n, this.onClip ? [] : c); yield; }
  }
  rate(n: string): number { return HALF.has(this.tr.clips[n].ch) ? this.sr / 2 : this.sr; }
  /** Work for at most `ms`. */
  work(ms: number): void { const t0 = performance.now(); while (!this.done) { if (this.it.next().done) this.done = true; if (performance.now() - t0 >= ms) break; } this.used += performance.now() - t0; }
  all(): void { while (!this.done) if (this.it.next().done) this.done = true; }
  /** True when every clip that starts before `t` is there. */
  ready(t: number): boolean { if (!this.ir) return false; if (this.done) return true; for (const [n, at] of this.plan.first) if (at < t && !this.clips.has(n)) return false; return true; }
}
/** Soft ceiling at about -1.4 dBFS. Input is halved first so the curve covers +6 dB. */
export function ceiling(ctx: BaseAudioContext): { in: GainNode; out: WaveShaperNode } {
  const g = ctx.createGain(), w = ctx.createWaveShaper(), n = 2049, cv = new Float32Array(n), k = 0.62, top = 0.85; g.gain.value = 0.5;
  for (let i = 0; i < n; i++) { const x = (i / (n - 1) * 2 - 1) * 2, a = Math.abs(x); cv[i] = Math.sign(x) * (a < k ? a : k + (top - k) * Math.tanh((a - k) / (top - k))); }
  w.curve = cv; g.connect(w); return { in: g, out: w };
}
/** Fast limiter, its automatic make-up gain undone, then the ceiling. */
export function mastered(ctx: BaseAudioContext): { in: AudioNode; out: AudioNode } {
  const h = ctx.createBiquadFilter(), l = ctx.createDynamicsCompressor(), u = ctx.createGain(), c = ceiling(ctx); h.type = 'highpass'; h.frequency.value = 24; h.Q.value = 0; h.connect(l); l.threshold.value = -4; l.ratio.value = 20; l.knee.value = 0; l.attack.value = 0.002; l.release.value = 0.09; u.gain.value = 0.77; l.connect(u).connect(c.in); return { in: h, out: c.out };
}
/** One playing track: channel strips, sends, ducking, section filters. */
export class Deck {
  readonly out: GainNode; readonly plan: Plan; t0 = 0; started = false; missed = 0; limit = Infinity;
  private ch = new Map<string, { g: GainNode; base: number; duck: number }>(); private bufs = new Map<string, AudioBuffer>(); private live = new Set<AudioBufferSourceNode>(); private fm: BiquadFilterNode; private fd: BiquadFilterNode; private conv: ConvolverNode; private nodes: AudioNode[] = [];
  private pend: [Ev, number][] = []; private loop = 0; private i = 0; private s = 0;
  constructor(private ctx: BaseAudioContext, readonly tr: Track, dest: AudioNode, planned: Plan) {
    this.plan = planned; const G = GAINS[tr.id] ?? { m: 1, ch: {} }, N = <T extends AudioNode>(n: T): T => { this.nodes.push(n); return n; }, gain = (v: number) => { const g = N(ctx.createGain()); g.gain.value = v; return g; };
    const sum = gain(1), cp = N(ctx.createDynamicsCompressor()), post = gain(G.m); this.out = gain(1); cp.threshold.value = -20; cp.ratio.value = 2; cp.knee.value = 8; cp.attack.value = 0.02; cp.release.value = 0.2; let last: AudioNode = sum; for (const [ty, f, q, d = 0] of tr.tone ?? []) { const e = N(ctx.createBiquadFilter()); e.type = ({ hs: 'highshelf', ls: 'lowshelf', pk: 'peaking', hp: 'highpass', lp: 'lowpass', bp: 'bandpass' } as const)[ty]; e.frequency.value = f; e.Q.value = q; e.gain.value = d; last.connect(e); last = e; }
    last.connect(cp).connect(post).connect(this.out).connect(dest);
    const lp = () => { const f = N(ctx.createBiquadFilter()); f.type = 'lowpass'; f.frequency.value = 20000; f.Q.value = 0.3; f.connect(sum); return f; }; this.fm = lp(); this.fd = lp();
    this.conv = N(ctx.createConvolver()); this.conv.normalize = false; const rin = gain(1); rin.connect(this.conv).connect(this.fm);
    const din = gain(1), dl = N(ctx.createDelay(2)), dr = N(ctx.createDelay(2)), fb = gain(tr.dl.fb), dlp = N(ctx.createBiquadFilter()), dhp = N(ctx.createBiquadFilter()), pl = N(ctx.createChannelMerger(2)), t = tr.dl.st * 15 / tr.bpm;
    din.channelCount = 1; din.channelCountMode = 'explicit'; dl.delayTime.value = dr.delayTime.value = t; dlp.type = 'lowpass'; dlp.frequency.value = tr.dl.lp; dhp.type = 'highpass'; dhp.frequency.value = 280;
    din.connect(dlp).connect(dhp).connect(dl).connect(dr).connect(fb).connect(dlp); dl.connect(pl, 0, 0); dr.connect(pl, 0, 1); pl.connect(this.fm); const tap = gain(0.25); pl.connect(tap).connect(rin);
    for (const k in tr.ch) { const c = tr.ch[k], base = G.ch[k] ?? 0.3, g = gain(base), drum = k === 'dr' || k === 'tp'; g.connect(drum ? this.fd : this.fm); if (c.rv) { const s = gain(c.rv); g.connect(s).connect(rin); } if (c.dl) { const s = gain(c.dl); g.connect(s).connect(din); } this.ch.set(k, { g, base, duck: c.duck ?? 0 }); }
  }
  add(name: string, c: Chs, sr: number): void { const b = this.ctx.createBuffer(c.length, c[0].length, sr); for (let i = 0; i < c.length; i++) b.getChannelData(i).set(c[i]); this.bufs.set(name, b); }
  impulse(c: Chs, sr: number): void { if (this.conv.buffer) return; const same = sr === this.ctx.sampleRate, n = same ? c[0].length : Math.floor(c[0].length * this.ctx.sampleRate / sr), b = this.ctx.createBuffer(2, n, this.ctx.sampleRate); for (let i = 0; i < 2; i++) { const d = b.getChannelData(i); if (same) d.set(c[i]); else for (let j = 0; j < n; j++) { const p = j * sr / this.ctx.sampleRate, q = p | 0; d[j] = c[i][q] + ((c[i][q + 1] ?? 0) - c[i][q]) * (p - q); } } this.conv.buffer = b; }
  share(o: Map<string, AudioBuffer>): void { this.bufs = o; } get buffers() { return this.bufs; }
  start(t: number): void { this.t0 = t; this.started = true; }
  /** Position in seconds since the start. */
  pos(now: number): number { return this.started ? now - this.t0 : 0; }
  /** Queue everything that begins before `until`. A late start joins the clip part-way through, so stalls never shift the beat. */
  schedule(now: number, until: number): void {
    const { ev, sec, len } = this.plan; if (!this.started) return;
    // clips that were still baking when their turn came join as soon as they are ready
    if (this.pend.length) { const p = this.pend; this.pend = []; for (const [e, b] of p) if (b + e.t + e.dur > now) this.fire(e, b, now); }
    for (;;) {
      const base = this.t0 + this.loop * len; if (this.loop >= this.limit) return;
      while (this.s < sec.length && base + sec[this.s].t < until) { const s = sec[this.s++]; for (const [f, r] of [[this.fm, s.m], [this.fd, s.d]] as const) { const t = Math.max(now, base + s.t); f.frequency.setValueAtTime(r ? r[0] : 20000, t); if (r) f.frequency.exponentialRampToValueAtTime(r[1], base + s.t + s.dur - 0.01); } }
      while (this.i < ev.length && base + ev[this.i].t < until) this.fire(ev[this.i++], base, now);
      if (this.i < ev.length) return; if (base + len >= until) return; this.loop++; this.i = 0; this.s = 0;
    }
  }
  private fire(e: Ev, base: number, now: number): void {
    const b = this.bufs.get(e.clip), def = this.tr.clips[e.clip], ch = this.ch.get(def.ch)!, t = base + e.t; if (!b) { this.missed++; this.pend.push([e, base]); return; }
    const late = Math.max(0, now + 0.005 - t), end = t + e.dur; if (late >= b.duration || (late && now >= end)) return; const s = this.ctx.createBufferSource(); s.buffer = b;
    if (e.cut || late) { const g = this.ctx.createGain(); s.connect(g).connect(ch.g); if (late) { g.gain.setValueAtTime(0, t + late); g.gain.linearRampToValueAtTime(1, t + late + 0.02); } if (e.cut) { g.gain.setValueAtTime(1, Math.max(t + late + 0.021, end - 0.004)); g.gain.linearRampToValueAtTime(0, Math.max(t + late + 0.03, end + 0.02)); } s.onended = () => { g.disconnect(); this.live.delete(s); }; }
    else { s.connect(ch.g); s.onended = () => { s.disconnect(); this.live.delete(s); }; }
    s.start(t + late, late); if (e.cut) s.stop(end + 0.03); this.live.add(s);
    const ks = this.plan.kicks.get(e.clip); if (!ks || !this.tr.duck) return; const rel = this.tr.duck[1];
    for (const k of ks) { if (k >= e.dur || t + k < now) continue; for (const c of this.ch.values()) if (c.duck) { c.g.gain.setTargetAtTime(c.base * (1 - c.duck), Math.max(now, t + k - 0.004), 0.004); c.g.gain.setTargetAtTime(c.base, t + k + 0.035, rel * 0.6); } }
  }
  fade(to: number, t: number, sec: number): void { const g = this.out.gain; g.cancelScheduledValues(t); g.setValueAtTime(to ? 0.0001 : g.value, t); g.linearRampToValueAtTime(to, t + sec); }
  get sources() { return this.live.size; }
  dispose(): void { this.started = false; for (const s of this.live) { try { s.onended = null; s.stop(); s.disconnect(); } catch { /* already over */ } } this.live.clear(); for (const n of this.nodes) n.disconnect(); }
}

interface Slot { deck: Deck; baker: Baker; id: string }
const LOOK = 1.7, AHEAD = 9, XF = 1.4, isOwn = (id: string | null): id is string => !!id && id.startsWith('own_');
/** Chooses, bakes, crossfades and advances tracks, built-in and the player's own alike. Works as plain state when there is no AudioContext. */
export class Music {
  current: string | null = null; private ids: string[] = []; private shuffle = false; private on: Slot | null = null; private want: Slot | null = null; private ahead: { id: string; slot: Slot | null } | null = null; private dying: { s: Slot; t: number }[] = [];
  private cache: { id: string; baker: Baker; bufs: Map<string, AudioBuffer> }[] = []; private pump: ReturnType<typeof setTimeout> | null = null; private timer: ReturnType<typeof setInterval> | null = null; private bag: string[] = []; private bad = new Set<string>(); private count = -1;
  /** Milliseconds of baking per slice; the caller lowers it while the rider is moving. */
  slice = 4; onChange: (id: string) => void = () => {}; readonly own: OwnPlayer;
  constructor(private ctx: AudioContext | null, private out: AudioNode | null, private songs: Songs | null = null) { this.own = new OwnPlayer(songs, { started: (id, xf) => this.began(id, xf), failed: id => this.lost(id) }); songs?.onChange(() => this.changed()); }
  attach(ctx: AudioContext, out: AudioNode): void { this.ctx = ctx; this.out = out; if (this.songs) this.own.attach(ctx, out); this.timer = setInterval(() => this.tick(), 110); const id = this.current; if (id) this.play(id); }
  /** Can this be played? Own songs get the benefit of the doubt until the browser has listed them. */
  valid(id: string): boolean { return !!TRACKS[id] || (isOwn(id) && !!this.songs && !this.bad.has(id) && (!this.songs.loaded || !!this.songs.detail(id))); }
  private set(id: string): void { if (this.current !== id) { this.current = id; this.onChange(id); } }
  private began(id: string, xf: number): void { if (this.on) { this.kill(this.on, this.ctx!.currentTime, Math.min(xf, 0.6)); this.on = null; } this.cache = this.cache.filter(c => c.id === this.ahead?.id); this.set(id); this.session(id); }
  private lost(id: string): void { this.bad.add(id); if (this.ahead?.id === id) this.ahead = null; if (this.current === id) this.move(); }
  private move(): void { const n = this.pick(); if (n && n !== this.current && this.valid(n)) this.play(n); else this.stop(); }
  private changed(): void { const n = this.songs!.songs().length; if (n !== this.count) { this.count = n; this.bad.clear(); } const c = this.current; if (!isOwn(c) || !this.songs!.loaded) return; if (!this.valid(c)) this.move(); else if (this.ctx && !this.own.busy(c)) this.own.play(c); }
  /** Name the song on the lock screen and obey the media keys. */
  private session(id: string): void { const ms = (globalThis as { navigator?: { mediaSession?: MediaSession } }).navigator?.mediaSession, s = this.songs?.songs().find(x => x.id === id); if (!ms || !s) return; try { ms.metadata = new MediaMetadata({ title: s.title, artist: s.artist }); ms.setActionHandler('pause', () => this.own.pause(true)); ms.setActionHandler('play', () => this.own.pause(false)); ms.setActionHandler('nexttrack', () => this.move()); } catch { /* a nicety */ } }
  private slot(id: string): Slot {
    const ctx = this.ctx!, hit = this.cache.find(c => c.id === id), baker: Baker = hit ? hit.baker : new Baker(TRACKS[id], ctx.sampleRate, (n, c, sr) => slot.deck.add(n, c, sr)), slot: Slot = { id, baker, deck: null as unknown as Deck };
    slot.deck = new Deck(ctx, TRACKS[id], this.out!, baker.plan); if (hit) { slot.deck.share(hit.bufs); this.cache = this.cache.filter(c => c !== hit); } this.cache.push({ id, baker, bufs: slot.deck.buffers }); if (this.cache.length > 2) { const i = this.cache.findIndex(c => c.id !== this.on?.id && c.id !== id); if (i >= 0) this.cache.splice(i, 1); } return slot;
  }
  play(id: string): void {
    if (!this.valid(id)) return; if (id === this.current && (!this.ctx || this.want?.id === id || this.on?.id === id || this.own.busy(id))) return; this.set(id); if (!this.ctx) return;
    if (this.want && this.want !== this.on) this.want.deck.dispose(); this.want = null;
    if (isOwn(id)) { this.ahead?.slot?.deck.dispose(); this.ahead = null; if (this.own.id === id) { this.own.cancel(); this.own.pause(false); } else if (this.songs!.loaded) this.own.play(id); return; }
    this.own.cancel(); if (this.on?.id === id) { this.on.deck.limit = Infinity; return; }
    if (this.ahead?.id === id && this.ahead.slot) this.want = this.ahead.slot; else { this.ahead?.slot?.deck.dispose(); this.want = this.slot(id); } this.ahead = null; this.work(); this.tick();
  }
  stop(): void { this.current = null; this.want?.deck.dispose(); this.want = null; this.ahead?.slot?.deck.dispose(); this.ahead = null; if (this.on && this.ctx) this.kill(this.on, this.ctx.currentTime, 0.6); this.on = null; this.own.stop(); }
  private kill(s: Slot, t: number, sec: number) { s.deck.fade(0, t, sec); s.deck.limit = 0; this.dying.push({ s, t: t + sec + 0.1 }); }
  /** The track after the current one, from a shuffled bag or in order. */
  pick(): string | null { const ids = this.ids.filter(i => this.valid(i)); if (!ids.length) return this.current; if (ids.length === 1) return ids[0];
    if (!this.shuffle) return ids[(ids.indexOf(this.current ?? '') + 1) % ids.length];
    this.bag = this.bag.filter(i => ids.includes(i) && i !== this.current); if (!this.bag.length) { this.bag = ids.filter(i => i !== this.current); for (let i = this.bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]]; } } return this.bag.pop()!; }
  list(ids: string[], shuffle: boolean): void { this.ids = ids.slice(); this.shuffle = shuffle; }
  private work(): void { if (this.pump !== null) return; const go = () => { this.pump = null; const b = [this.want, this.on, this.ahead?.slot].find(s => s && !s.baker.done); if (!b) return; const urgent = b === this.want && !this.on, behind = b === this.on && !b.baker.ready(b.deck.pos(this.ctx!.currentTime) + 12); b.baker.work(urgent || behind ? Math.max(this.slice, 5) : this.slice); if (b.baker.ir) b.deck.impulse(b.baker.ir, this.ctx!.sampleRate); this.pump = setTimeout(go, urgent ? 4 : 14); }; this.pump = setTimeout(go, 0); }
  tick(): void {
    const ctx = this.ctx; if (!ctx) return; const now = ctx.currentTime, own = this.own; own.tick(); this.dying = this.dying.filter(d => now < d.t || (d.s.deck.dispose(), false));
    if (this.want && ctx.state === 'running' && this.want.baker.ready(this.on || own.id ? AHEAD : 5)) { const w = this.want; this.want = null; if (w.baker.ir) w.deck.impulse(w.baker.ir, ctx.sampleRate); const t = now + 0.06; if (this.on) this.kill(this.on, now, 0.6); if (this.on || own.id) w.deck.fade(1, t, 0.6); own.stop(); w.deck.start(t); this.on = w; }
    const on = this.on, mine = !on && own.id !== null; if (!on && !mine) return; const end = on ? on.deck.plan.len * 2 : 0, p = on ? on.deck.pos(now) : 0, left = on ? end - p : own.left;
    // near the end (built-in tracks play twice), hand over to the next track in the player's list
    if (!this.want && !own.pending && (mine || on!.deck.limit === Infinity)) {
      if (this.ahead && !this.ahead.slot && !this.valid(this.ahead.id)) this.ahead = null;
      if (!this.ahead && left < 45 && this.ids.length > 1) { const id = this.pick(); if (id && id !== (on ? on.id : own.id) && this.valid(id)) { this.ahead = { id, slot: isOwn(id) ? null : this.slot(id) }; this.work(); } }
      const a = this.ahead; if (a && !a.slot && left < 12) own.preload(a.id);
      if (a?.slot && (on ? p > end - LOOK : left < XF) && a.slot.baker.ready(AHEAD)) {
        this.ahead = null; let t = now + 0.05; if (on) { on.deck.limit = 2; on.deck.schedule(now, now + LOOK); t = Math.max(t, on.deck.t0 + end); } a.slot.deck.impulse(a.slot.baker.ir!, ctx.sampleRate); a.slot.deck.start(t); if (on) { on.deck.out.gain.setTargetAtTime(0, t + 0.6, 0.5); this.dying.push({ s: on, t: t + 3.5 }); } else { a.slot.deck.fade(1, t, 0.6); own.stop(XF); } this.on = a.slot; this.set(a.id);
      } else if (a && !a.slot && left < (on ? 0.15 : own.overlaps ? XF : 0.05)) { this.ahead = null; if (on) on.deck.limit = 2; this.set(a.id); own.play(a.id, XF); }
      else if (!a && mine && left < 0.13) own.play(own.id!, 0.1); // the only song there is: round again
    }
    this.on?.deck.schedule(now, now + LOOK); this.work();
  }
  /** 0..1 through the beat, or -1 when it has to be listened for. */
  beat(): number { const c = this.ctx, d = this.on?.deck; if (!c) return 0; const lat = c.baseLatency || 0; if (!d) { const id = this.own.id, i = id ? this.songs!.detail(id) : null; if (!i) return 0; if (!i.bpm) return -1; const x = (this.own.pos - lat - (i.beat ?? 0)) * i.bpm / 60; return x - Math.floor(x); } const x = d.pos(c.currentTime - lat) * d.tr.bpm / 60; return x < 0 ? 0 : x - Math.floor(x); }
  get nodes(): number { return this.on?.deck.sources ?? 0; }
  dispose(): void { if (this.timer) clearInterval(this.timer); if (this.pump) clearTimeout(this.pump); this.on?.deck.dispose(); this.want?.deck.dispose(); this.ahead?.slot?.deck.dispose(); this.own.stop(0); }
}
