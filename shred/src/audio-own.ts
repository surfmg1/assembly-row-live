// Plays the player's own songs: a streaming media element into the mix where the browser allows it, a decoded buffer where it blocks blob media, a plain element for files on disk.
import type { SongDetail, Songs } from './songs';

interface Voice { el: HTMLAudioElement | null; plain: boolean; g: GainNode | null; id: string | null; d: SongDetail | null; url: string; src: AudioBufferSourceNode | null; t0: number; ok: boolean /* can start now */; on: boolean; tok: number; vol: number; aim: number; tc: number; heard: boolean; from: number }
const blank = (el: HTMLAudioElement | null, plain: boolean): Voice => ({ el, plain, g: null, id: null, d: null, url: '', src: null, t0: 0, ok: false, on: false, tok: 0, vol: 0, aim: 0, tc: 0.2, heard: false, from: 0 });
export interface OwnHooks { /** The song is sounding. */ started(id: string, xf: number): void; /** It cannot be played at all. */ failed(id: string): void }

export class OwnPlayer {
  /** Set by createAudio: loudness of the whole music bus, for elements that cannot be routed. */
  level = 1; private ctx: AudioContext | null = null; private bus: GainNode | null = null; private ear: AnalyserNode | null = null; private buf = new Float32Array(256); private routed: Voice[] = []; private bare: Voice[] = []; private raw: Voice | null = null; private cur: Voice | null = null; private next: Voice | null = null; private xf = 0.6; private noEl = false; private blocked = false; private blessed = false; private asleep = false; private ramp: ReturnType<typeof setInterval> | null = null; private tok = 0;
  constructor(private songs: Songs | null, private hook: OwnHooks) {}
  attach(ctx: AudioContext, out: AudioNode): void { this.ctx = ctx; const b = this.bus = ctx.createGain(); b.connect(out); const e = this.ear = ctx.createAnalyser(); e.fftSize = 256; b.connect(e); }
  /** Seconds left of the sounding song, Infinity when nothing sounds. */
  get left(): number { const v = this.cur; return v?.d ? this.len(v) - this.at(v) : Infinity; }
  get pos(): number { return this.cur ? this.at(this.cur) : 0; }
  get id(): string | null { return this.cur?.id ?? null; }
  get plain(): boolean { return !!this.cur?.plain; }
  busy(id: string): boolean { return this.next && this.want ? this.next.id === id : this.cur?.id === id; }
  private want = false;
  private at(v: Voice): number { return v.src ? Math.max(0, this.ctx!.currentTime - v.t0) : v.el?.currentTime ?? 0; }
  private len(v: Voice): number { if (v.src?.buffer) return v.src.buffer.duration; if (v.el?.ended) return this.at(v); const n = v.d!.length; return n > 0 ? n : v.el && v.el.duration > 0 ? v.el.duration : Infinity; }

  private make(plain: boolean): Voice {
    const el = new Audio(), v: Voice = blank(el, plain); el.preload = 'auto'; if (!plain) { v.g = this.ctx!.createGain(); v.g.gain.value = 0; this.ctx!.createMediaElementSource(el).connect(v.g).connect(this.bus!); }
    el.addEventListener('error', () => { if (v.id && v.url) this.broke(v); }); (plain ? this.bare : this.routed).push(v); return v;
  }
  /** An idle element, a new one, or the one that has been fading out longest. */
  private voice(plain: boolean): Voice { const pool = (plain ? this.bare : this.routed), idle = pool.filter(v => v !== this.cur && v !== this.next), v = idle.find(x => !x.on) ?? (pool.length < 3 ? this.make(plain) : idle.sort((a, b) => a.tok - b.tok)[0]); if (v.id) this.free(v); return v; }
  /** Get a song ready so that it can start without a gap. */
  preload(id: string): void { if (this.next?.id === id) return; if (this.next) this.drop(this.next); this.want = false; this.load(id); }
  play(id: string, xf = 0.6): void { this.xf = xf; this.held = false; if (this.next && this.next.id !== id) { this.drop(this.next); this.next = null; } this.want = true; if (!this.next) this.load(id); else if (this.next.ok || !this.next.el) this.go(this.next); }
  /** False when songs are decoded whole and cannot overlap. */
  get overlaps(): boolean { return !this.noEl; }
  private load(id: string): void {
    const d = this.songs?.detail(id); if (!d || !this.ctx) { queueMicrotask(() => this.hook.failed(id)); return; } const file = !!d.src && typeof location !== 'undefined' && location.protocol === 'file:'; if (this.noEl && !d.src) { this.next = this.rawVoice(id, d); if (this.want || !this.cur) void this.decode(this.next); return; }
    let v: Voice; try { v = this.voice(file); } catch { this.noEl = true; this.load(id); return; } const tok = ++this.tok; Object.assign(v, { id, d, tok, ok: false, on: false, heard: false, from: 0 }); this.next = v; if (v.g) { v.g.gain.cancelScheduledValues(0); v.g.gain.value = 0; }
    const set = (u: string): void => { if (v.tok !== tok || v.id !== id) return; v.url = u; const el = v.el!; el.volume = v.plain ? 0 : 1; v.vol = v.aim = 0; el.src = u; el.load(); v.ok = true; if (this.want && this.next === v) this.go(v); };
    if (d.src) set(d.src); else this.songs!.blob(id).then(b => { if (v.tok === tok) set(URL.createObjectURL(b)); }, () => { if (v.tok === tok) this.fail(v); });
  }
  private fail(v: Voice): void { const id = v.id!; this.drop(v); this.hook.failed(id); }
  private rawVoice(id: string, d: SongDetail): Voice { return Object.assign(blank(null, false), { id, d, tok: ++this.tok }); }
  /** The element would not have it: read the whole song into memory instead. Only one such song is held at a time. */
  private broke(v: Voice, at = 0): void { const { id, d } = v; if (!id || !d) return; if (d.src) { this.fail(v); return; } const was = v === this.cur, next = v === this.next; this.free(v); if (was) this.cur = null; if (!was && !next) return; const r = this.rawVoice(id, d); r.from = at; this.next = r; if (was) { this.want = true; this.xf = 0.1; } if (this.want) void this.decode(r); }
  private async decode(v: Voice): Promise<void> {
    if (v.ok || v.vol < 0) return; v.vol = -1; const c = this.ctx!; if (this.raw && this.raw !== v) this.out(this.raw, 0.4);
    try { const b = await this.songs!.blob(v.id!), d = await b.arrayBuffer(); if (this.next !== v) return; if (this.raw && this.raw !== v) { const o = this.raw; await new Promise(r => setTimeout(r, 450)); this.free(o); if (this.cur === o) this.cur = null; } const x = await new Promise<AudioBuffer>((ok, no) => { const p = c.decodeAudioData(d, ok, no) as Promise<AudioBuffer> | undefined; p?.catch?.(no); }); if (this.next !== v) return;
      const s = c.createBufferSource(); s.buffer = x; v.g = c.createGain(); v.g.gain.value = 0; s.connect(v.g).connect(this.bus!); v.src = s; v.ok = true; this.raw = v; if (this.want) this.go(v); } catch { if (this.next === v) this.fail(v); }
  }
  private go(v: Voice): void {
    if (v.src) { const c = this.ctx!, t = c.currentTime + 0.03; v.src.start(t, v.from); v.t0 = t - v.from; this.swap(v); return; } if (!v.el) { void this.decode(v); return; }
    if (this.asleep) return; const tok = v.tok; Promise.resolve(v.el.play()).then(() => { if (v.tok === tok && this.next === v && this.want) this.swap(v); else if (v.tok === tok && this.cur !== v && !v.on) v.el!.pause(); }, (e: Error) => { if (v.tok !== tok) return; if (e?.name === 'NotAllowedError') this.blocked = true; /* waits for the next touch */ });
  }
  private swap(v: Voice): void { const o = this.cur; this.cur = v; this.next = null; this.want = false; this.blocked = false; v.on = true; if (o && o !== v) this.out(o, this.xf); this.fade(v, v.d!.gain, Math.min(this.xf, 0.35) + 0.01); this.hook.started(v.id!, this.xf); }
  private fade(v: Voice, to: number, sec: number): void { v.aim = to; v.tc = sec / 3; if (v.g) { const p = v.g.gain, t = this.ctx!.currentTime; p.cancelScheduledValues(t); p.setTargetAtTime(to, t, sec / 3); } else if (this.ramp === null) this.ramp = setInterval(() => this.bareLevels(), 33); }
  /** Volume of plain elements, moved in small steps. */
  private bareLevels(): void { let live = false; for (const v of this.bare) if (v.on && v.el) { live = true; v.vol += (v.aim * this.level - v.vol) * Math.min(1, 0.033 / Math.max(0.03, v.tc)); if (v.aim > 0 && Math.abs(v.vol - v.aim * this.level) < 0.02) v.tc = 0.07; v.el.volume = Math.max(0, Math.min(1, v.vol)); } if (!live && this.ramp !== null) { clearInterval(this.ramp); this.ramp = null; } }
  private out(v: Voice, sec: number): void { this.fade(v, 0, sec); const tok = v.tok; setTimeout(() => { if (v.tok === tok && v !== this.cur) this.free(v); }, sec * 1700 + 60); }
  private drop(v: Voice): void { if (this.next === v) this.next = null; if (this.cur === v) this.cur = null; this.free(v); }
  private free(v: Voice): void { v.on = v.ok = false; v.tok = ++this.tok; v.id = v.d = null; if (v.src) { v.src.disconnect(); v.g?.disconnect(); try { v.src.stop(); v.src.buffer = null; } catch { /* never started */ } v.src = null; if (this.raw === v) this.raw = null; } const u = v.url; v.url = ''; if (v.el && u) { v.el.pause(); v.el.removeAttribute('src'); v.el.load(); if (u.startsWith('blob:')) URL.revokeObjectURL(u); } }
  /** A song is on its way in. */
  get pending(): boolean { return this.want && !!this.next; }
  /** Forget whatever was about to start. */
  cancel(): void { this.want = false; if (this.next) this.drop(this.next); }
  stop(sec = 0.6): void { this.want = false; if (this.next) this.drop(this.next); const c = this.cur; this.cur = null; if (c) this.out(c, sec); }
  /** A touch or key press: phones only let elements start after one has been started by hand, so start them all once in silence. */
  touch(): void {
    if (!this.ctx) return; if (!this.blessed && !this.noEl && this.songs?.songs().length) {
      this.blessed = true; const file = typeof location !== 'undefined' && location.protocol === 'file:';
      for (const plain of file ? [false, true] : [false]) try { const pool = plain ? this.bare : this.routed; while (pool.length < 3) this.make(plain); for (const v of pool) if (!v.id) { const el = v.el!, u = URL.createObjectURL(hushWav()), end = () => { URL.revokeObjectURL(u); if (el.src === u) { el.pause(); el.removeAttribute('src'); } }; el.src = u; Promise.resolve(el.play()).then(end, (e: Error) => { if (e?.name === 'NotAllowedError') this.blessed = false; else if (e?.name === 'NotSupportedError' && !plain) this.noEl = true; end(); }); } } catch { this.noEl = true; }
    }
    if (this.blocked && this.next?.ok && this.want) { this.blocked = false; this.go(this.next); } const v = this.cur; if (v?.el && v.el.paused && !v.el.ended && !this.asleep && !this.held) void v.el.play().catch(() => {});
  }
  /** Paused by the person with a media key: stays so until they ask again. */
  held = false; pause(on: boolean): void { this.held = on; const v = this.cur; if (!v) return; if (v.el) { if (on) v.el.pause(); else void v.el.play().catch(() => {}); } }
  /** The page went to the background or came back. */
  sleep(on: boolean): void { this.asleep = on; for (const v of [...this.routed, ...this.bare]) if (v.on && v.el) { if (on) v.el.pause(); else if (v === this.cur && !this.held) void v.el.play().catch(() => {}); } if (!on && this.next?.ok && this.want) this.go(this.next); }
  /** Some pages may stream a blob but get only silence into the mix. Noticed after 2.5 s of exact zeros. */
  tick(): void { const v = this.cur; if (!v || v.plain || v.src || v.heard || !this.ear || !v.el || v.el.paused || this.ctx!.state !== 'running') return; this.ear.getFloatTimeDomainData(this.buf); for (const x of this.buf) if (x !== 0) { v.heard = true; return; } if (v.el.currentTime > 2.5) { this.noEl = true; this.broke(v, v.el.currentTime); } }
}
let hw: Blob | null = null;
function hushWav(): Blob { if (hw) return hw; const n = 800, v = new DataView(new ArrayBuffer(44 + n)), s = (o: number, t: string) => { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); }; s(0, 'RIFF'); v.setUint32(4, 36 + n, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); s(36, 'data'); v.setUint32(40, n, true); for (let i = 0; i < n; i++) v.setUint8(44 + i, 128); return hw = new Blob([v.buffer], { type: 'audio/wav' }); }
