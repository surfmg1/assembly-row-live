import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createAudio } from '../src/audio';
import { Baker, Deck, Music, plan, TRACKS } from '../src/music';
import { problems } from '../src/audio-kit';
import { LOOPS, renderAll, SFX } from '../src/audio-sfx';
import type { Chs } from '../src/audio-dsp';

const IDS = ['t_drift', 't_lights', 't_ban', 't_floors', 't_vert', 't_ice', 't_plow', 't_turkey', 't_chair', 't_noreaster', 't_bells', 't_zakim'], BPM = [84, 104, 142, 174, 92, 172, 76, 112, 124, 174, 150, 88];
const ok = (c: Chs, name: string) => { let pk = 0; for (const x of c) for (let i = 0; i < x.length; i++) { if (!Number.isFinite(x[i])) assert.fail(name + ' has NaN'); pk = Math.max(pk, Math.abs(x[i])); } assert.ok(pk > 0.001, name + ' is silent'); return pk; };

test('works as plain state without an AudioContext', () => {
  const a = createAudio(); assert.equal(a.current, null); a.unlock(); a.volumes(0.5, 2); a.sfx('coin', 3); a.ride({ speed: 10, edge: 0.5, air: false, grind: false, pipe: false, brake: 0, tow: false, paused: false }); a.plow(5); assert.equal(a.beat(), 0); assert.equal(a.energy(), 0);
  a.play('t_ice'); assert.equal(a.current, 't_ice'); a.play('nope'); assert.equal(a.current, 't_ice');
  assert.equal(a.next(['t_drift', 't_ice', 't_vert']), 't_vert'); assert.equal(a.next(['t_drift', 't_ice', 't_vert']), 't_drift'); assert.equal(a.next(['t_plow']), 't_plow'); assert.ok(a.next([]) in TRACKS);
  const seen = new Set<string>(); let last = a.current; for (let i = 0; i < 12; i++) { const n = a.next(IDS, true); assert.notEqual(n, last); last = n; seen.add(n); } assert.ok(seen.size >= 11, 'shuffle plays nearly everything before repeating'); a.stop(); assert.equal(a.current, null);
});
test('twelve tracks at the contracted tempos, 60 to 100 seconds, no holes in the arrangement', () => {
  assert.deepEqual(Object.keys(TRACKS).sort(), [...IDS].sort());
  IDS.forEach((id, i) => { const t = TRACKS[id], p = plan(t); assert.equal(t.bpm, BPM[i]); assert.ok(p.len >= 60 && p.len <= 100, `${id} ${p.len}`); assert.ok(t.song.length >= 5, id + ' has sections'); let end = 0; for (const e of p.ev) { assert.ok(e.t <= end + 1e-6, `${id} gap at ${e.t}`); end = Math.max(end, e.t + e.dur); } assert.ok(Math.abs(end - p.len) < 1e-6, id); for (const n in t.clips) assert.ok(p.first.has(n), `${id}.${n} is never played`); });
});
test('every clip renders to clean audio and every bar adds up', () => {
  for (const id of IDS) { const b = new Baker(TRACKS[id], 16000); b.all(); assert.ok(b.ir && b.ready(1e9)); for (const [n, c] of b.clips) ok(c, `${id}.${n}`); } assert.deepEqual(problems, []);
});
test('every effect and ride loop renders, unclipped', () => { for (const n of [...Object.keys(SFX), ...Object.keys(LOOPS)]) assert.ok(ok(renderAll(n, 16000), n) <= 1, n); });

// a context that only records what is asked of it
class P { value = 0; ev: [string, number, number][] = []; setValueAtTime(v: number, t: number) { this.ev.push(['set', v, t]); } linearRampToValueAtTime(v: number, t: number) { this.ev.push(['lin', v, t]); } exponentialRampToValueAtTime(v: number, t: number) { assert.ok(v > 0); this.ev.push(['exp', v, t]); } setTargetAtTime(v: number, t: number) { assert.ok(t >= 0 && Number.isFinite(v)); this.ev.push(['tgt', v, t]); } cancelScheduledValues() {} }
class Node_ { gain = new P(); frequency = new P(); Q = new P(); delayTime = new P(); threshold = new P(); ratio = new P(); knee = new P(); attack = new P(); release = new P(); playbackRate = new P(); buffer: { duration: number } | null = null; onended = null; at: [number, number] | null = null; connect(n: unknown) { return n; } disconnect() {} start(t: number, o = 0) { this.at = [t, o]; } stop() { assert.ok(this.at, 'stop before start'); } }
const fake = () => { const src: Node_[] = [], mk = () => new Node_(); return { src, sampleRate: 48000, createGain: mk, createDynamicsCompressor: mk, createBiquadFilter: mk, createConvolver: mk, createDelay: mk, createChannelMerger: mk, createBuffer: (c: number, n: number, sr: number) => ({ duration: n / sr, getChannelData: () => new Float32Array(n) }), createBufferSource: () => { const n = new Node_(); src.push(n); return n; } }; };
test('the look-ahead scheduler queues each clip once, loops, and joins late clips part-way', () => {
  const c = fake(), t = TRACKS.t_chair, p = plan(t), d = new Deck(c as unknown as BaseAudioContext, t, new Node_() as unknown as AudioNode, p); for (const n of p.first.keys()) d.add(n, [new Float32Array(48000 * 2 * t.clips[n].bars)], 48000);
  d.start(1); for (let now = 0.9; now < 1 + p.len - 2; now += 0.3) d.schedule(now, now + 1.7); assert.equal(c.src.length, p.ev.length, 'one source per event'); assert.ok(c.src.every((s, i) => Math.abs(s.at![0] - 1 - p.ev[i].t) < 1e-9 && s.at![1] === 0));
  const n = c.src.length; d.schedule(1 + p.len + 3, 1 + p.len + 4.7); const late = c.src.slice(n).filter(s => s.at![1] > 0); assert.ok(late.length > 0, 'stalled timer joins mid-clip'); for (const s of late) assert.ok(Math.abs(s.at![0] - s.at![1] - (1 + p.len)) < 1e-6, 'and stays on the grid'); assert.equal(d.missed, 0);
});
test('after two passes the player hands over to the next track in the list, on the downbeat', async t => {
  const c = Object.assign(fake(), { currentTime: 1, state: 'running', baseLatency: 0, sampleRate: 8000 }), heard: string[] = [], m = new Music(null, null); t.after(() => m.dispose()); m.onChange = id => heard.push(id); m.slice = 40; m.list(['t_ban', 't_turkey'], false); m.play('t_ban'); m.attach(c as unknown as AudioContext, new Node_() as unknown as AudioNode);
  const wait = async (f: () => boolean) => { for (let i = 0; i < 3000 && !f(); i++) { await new Promise(r => setTimeout(r, 5)); m.tick(); } assert.ok(f()); };
  await wait(() => c.src.length > 0); const t0 = c.src[0].at![0], len = plan(TRACKS.t_ban).len; await new Promise(r => setTimeout(r, 300));
  for (; c.currentTime < 2 * len - 40; c.currentTime += 1) m.tick(); assert.equal(m.current, 't_ban'); await new Promise(r => setTimeout(r, 3000)); // the next track bakes while this one plays
  for (; c.currentTime < 2 * len + 4; c.currentTime += 0.1) m.tick(); assert.equal(m.current, 't_turkey'); assert.deepEqual(heard, ['t_ban', 't_turkey']); assert.ok(c.src.some(s => Math.abs(s.at![0] - (t0 + 2 * len)) < 1e-6 && s.at![1] === 0), 'starts exactly where the old one ends'); const b = m.beat(); assert.ok(b >= 0 && b < 1);
  m.play('t_ban'); assert.equal(m.current, 't_ban'); await wait(() => m.nodes >= 0); m.stop(); assert.equal(m.current, null); m.dispose();
});
