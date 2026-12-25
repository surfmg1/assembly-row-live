// Page side of tools/demo-audio-songs.mjs: the real engine and song store, with a file picker and a few probes.
import { createAudio } from '../src/audio';
import { createSongs } from '../src/songs';
const W = window as unknown as Record<string, unknown>, els: HTMLAudioElement[] = [], A = window.Audio; W.Audio = function () { const a = new A(); els.push(a); return a; };
const songs = createSongs(), audio = createAudio(songs), inp = document.createElement('input'); inp.type = 'file'; inp.multiple = true; document.body.append(inp); W.__els = els; W.__a = audio; W.__s = songs; W.__said = null; W.__prog = [];
const long: string[] = []; try { new PerformanceObserver(l => { for (const e of l.getEntries()) long.push(`${Math.round(e.duration)}@${Math.round(e.startTime)}`); }).observe({ entryTypes: ['longtask'] }); } catch { /* fine */ } W.__long = long;
songs.onChange(() => (W.__prog as number[]).push(songs.importing()));
inp.onchange = () => { long.push('import@' + Math.round(performance.now())); const t = performance.now(); void songs.import([...inp.files!]).then(s => { W.__said = s; W.__ms = Math.round(performance.now() - t); }); };
document.addEventListener('click', () => audio.unlock()); W.__ride = false; let air = false; W.__air = (v: boolean) => { air = v; };
const st = { speed: 15, edge: 0.4, air: false, grind: false, pipe: false, brake: 0, tow: false, paused: false, surface: { ice: 0, powder: 0.6 } };
let e = 0, eMax = 0, b0 = 0, beats = 0; const loop = () => { if (W.__ride) { st.air = air; audio.ride(st); } e = audio.energy(); eMax = Math.max(eMax, e); const b = audio.beat(); if (b < b0 - 0.4) beats++; b0 = b; requestAnimationFrame(loop); }; loop();
W.__stat = () => { const r = { cur: audio.current, title: songs.songs().find(s => s.id === audio.current)?.title, energyMax: +eMax.toFixed(2), beats, els: els.map(x => `${x.paused ? 'off' : 'ON'}@${x.currentTime.toFixed(1)}/${(x.duration || 0).toFixed(1)} v${x.volume.toFixed(2)}`).join(' ') }; eMax = 0; beats = 0; return r; };
/** Edges of a stored song: peak in the first and last 60 ms, loudest jump there, and length once decoded. */
W.__edges = async (i: number) => { const s = songs.songs()[i], c = new OfflineAudioContext(2, 1, 48000), b = await c.decodeAudioData(await (await songs.blob(s.id)).arrayBuffer()), d = b.getChannelData(0), n = 2880, f = (a: number) => { let pk = 0, j = 0; for (let k = a; k < a + n; k++) { pk = Math.max(pk, Math.abs(d[k])); if (k) j = Math.max(j, Math.abs(d[k] - d[k - 1])); } return [+pk.toFixed(3), +j.toFixed(3)]; }; return { title: s.title, meta: s.length, dec: +b.duration.toFixed(3), head: f(0), tail: f(d.length - n), gain: +songs.detail(s.id)!.gain.toFixed(3) }; };
W.__ready = true;
