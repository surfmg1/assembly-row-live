// The player's own music. Files stay in this browser (IndexedDB) or, when it will not keep them, in memory until the page closes. Nothing is uploaded and nothing ships with the game.
import { loudness } from './audio-dsp';
import type { OwnSong } from './ui-types';

/** What the audio engine needs to know beyond the title. src: a file beside the page (offline copy), otherwise use blob(id). beat: seconds to the first beat. */
export interface SongDetail { gain: number; length: number; src?: string; bpm?: number; beat?: number }
export interface SongMeta extends OwnSong { n: number; gain: number; bpm?: number; beat?: number }
export interface Songs {
  songs(): OwnSong[]; /** 0..1 while files are being read, -1 idle. */ importing(): number; import(files: File[]): Promise<string>;
  remove(id: string): void; clear(): void; onChange(cb: () => void): void; blob(id: string): Promise<Blob>;
  /** Resolves (never rejects) once the kept songs have been listed. */
  ready: Promise<void>; readonly loaded: boolean; detail(id: string): SongDetail | null;
}
/** Where songs are kept. `all` rejects when the browser will not keep anything. */
export interface SongStore { all(): Promise<SongMeta[]>; put(m: SongMeta, b: Blob): Promise<void>; get(id: string): Promise<Blob | null>; del(id: string): Promise<void>; clear(): Promise<void> }

/** The owner's 73-minute playlist: title, artist, start and length in seconds, tempo, first beat, loudness (LUFS). */
export const MIX: [string, string, number, number, number, number, number][] = [
  ['Lean On', 'Major Lazer & DJ Snake', 0, 178.25, 98, 0.182, -9], ['Closer', 'The Chainsmokers', 178.25, 246.75, 95, 0.099, -10.7], ['Rockabye', 'Clean Bandit', 425, 254, 102, 0.094, -8.6], ['This Is What You Came For', 'Calvin Harris', 679, 239, 124, 0.333, -8.6],
  ['Wake Me Up', 'Avicii', 918, 273.05, 124, 0.256, -15.9], ['Something Just Like This', 'The Chainsmokers', 1191.05, 246.95, 103, 0.058, -9.2], ['Titanium', 'David Guetta', 1438, 245, 126, 0.09, -7.6], ['Animals', 'Martin Garrix', 1683, 187, 128, 0.276, -9],
  ['Summer', 'Calvin Harris', 1870, 234, 128, 0.126, -8.1], ['I Took A Pill In Ibiza', 'Mike Posner', 2104, 236, 102, 0.047, -8.4], ['Alone', 'Alan Walker', 2340, 163, 97, 0.209, -7.3], ['Let Me Love You', 'DJ Snake', 2503, 206, 100, 0.047, -13.7],
  ['We Found Love', 'Rihanna', 2709, 275, 128, 0.248, -12.1], ['Cold Water', 'Major Lazer', 2984, 185, 93, 0.552, -9.6], ['Bad', 'David Guetta & Showtek', 3169, 171.4, 128, 0.426, -10.5], ['Happier', 'Marshmello ft. Bastille', 3340.4, 232.6, 100, 0.287, -6.8],
  ['Waiting For Love', 'Avicii', 3573, 231.2, 128, 0.445, -7.9], ['Solo', 'Clean Bandit', 3804.2, 221.8, 105, 0.572, -8.8], ['The Nights', 'Avicii', 4026, 191, 126, 0.318, -7.6], ['Mama', 'Jonas Blue ft. William Singe', 4217, 185.06, 104, 0.208, -9.2]];
export const MIX_LEN = 4402;
const LONG = 20 * 60, TARGET = -14, gainFor = (lufs: number) => Math.max(0.2, Math.min(2.5, Math.pow(10, (TARGET - lufs) / 20))), plain = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');

/** Let the page breathe. */
const rest = () => new Promise<void>(r => setTimeout(r, 0));

// ---------------------------------------------------------------- MP3 frames
export interface Frame { size: number; sr: number; n: number; xing: number }
const BR = [[0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160]];
/** Layer III frame header at i, or null. */
export function frameAt(b: Uint8Array, i: number): Frame | null {
  if (b[i] !== 255 || (b[i + 1] & 0xe0) !== 0xe0 || i + 4 > b.length) return null; const v = (b[i + 1] >> 3) & 3, layer = (b[i + 1] >> 1) & 3, br = b[i + 2] >> 4, s = (b[i + 2] >> 2) & 3; if (v === 1 || layer !== 1 || br === 0 || br === 15 || s === 3) return null;
  const one = v === 3, sr = [44100, 48000, 32000][s] >> (one ? 0 : v === 2 ? 1 : 2), mono = b[i + 3] >> 6 === 3; return { size: Math.floor((one ? 144000 : 72000) * BR[one ? 0 : 1][br] / sr) + ((b[i + 2] >> 1) & 1), sr, n: one ? 1152 : 576, xing: 4 + (one ? (mono ? 17 : 32) : (mono ? 9 : 17)) };
}
const text = (b: Uint8Array, i: number, n: number) => String.fromCharCode(...b.subarray(i, i + n)), bytes = async (b: Blob, a: number, e: number) => new Uint8Array(await b.slice(a, Math.min(e, b.size)).arrayBuffer());
/** Byte offset of every audio frame (tags and the Xing/Info/VBRI frame left out) plus the end of the last one. Null when it is not an MP3. Reads eight megabytes at a time. */
export async function frames(f: Blob, from: number, tick?: (k: number) => void): Promise<{ at: number[]; sr: number; n: number; sec: number } | null> {
  const at: number[] = [], C = 1 << 23; let pos = from, end = from, sr = 0, n = 0, first = true, t0 = performance.now();
  while (pos < f.size) {
    const b = await bytes(f, pos, pos + C + 8192), lim = Math.min(C, b.length); let i = 0, lost = first;
    while (i < lim) {
      const h = frameAt(b, i), ok = h && (!sr || h.sr === sr) && pos + i + h.size <= f.size + 4;
      if (ok && lost) { const q = frameAt(b, i + h.size), z = q && i + h.size + q.size < b.length ? frameAt(b, i + h.size + q.size) : q; if (!q || q.sr !== h.sr || !z) { if (!first || i + h.size < b.length - 4) { i++; continue; } } } // after a gap, trust a header only when two more follow it
      if (!ok) { if (first && pos + i - from > 262144) return null; lost = true; i++; continue; } lost = false;
      if (first) { first = false; sr = h.sr; n = h.n; const x = text(b, i + h.xing, 4); if (x === 'Xing' || x === 'Info' || text(b, i + 36, 4) === 'VBRI') { i += h.size; continue; } }
      at.push(pos + i); end = pos + i + h.size; i += h.size;
    }
    pos += i; tick?.(Math.min(1, pos / f.size)); if (performance.now() - t0 > 12) { await rest(); t0 = performance.now(); }
  }
  if (at.length < 3) return null; at.push(Math.min(end, f.size)); return { at, sr, n, sec: (at.length - 1) * n / sr };
}

// ---------------------------------------------------------------- names
interface Tag { size: number; title: string; artist: string; chapters: { title: string; at: number }[] }
/** ID3v2.2 to 2.4 at the front of a file, ID3v1 at its end. */
export async function readTags(f: Blob): Promise<Tag> {
  const t: Tag = { size: 0, title: '', artist: '', chapters: [] }, h = await bytes(f, 0, 10);
  if (text(h, 0, 3) === 'ID3') {
    const ss = (b: Uint8Array, i: number) => (b[i] & 127) << 21 | (b[i + 1] & 127) << 14 | (b[i + 2] & 127) << 7 | b[i + 3] & 127, u32 = (b: Uint8Array, i: number) => (b[i] << 24 | b[i + 1] << 16 | b[i + 2] << 8 | b[i + 3]) >>> 0, v = h[3], sz = ss(h, 6); t.size = 10 + sz + (h[5] & 16 ? 10 : 0);
    let b = await bytes(f, 10, 10 + Math.min(sz, 12e6)); if (h[5] & 128 && v < 4) { const o = new Uint8Array(b.length); let n = 0; for (let i = 0; i < b.length; i++) { o[n++] = b[i]; if (b[i] === 255 && b[i + 1] === 0) i++; } b = o.subarray(0, n); }
    const str = (d: Uint8Array): string => { const e = d[0], x = d.subarray(1), be = e === 2 || (e === 1 && x[0] === 254); return new TextDecoder(e === 3 ? 'utf-8' : e === 0 ? 'windows-1252' : be ? 'utf-16be' : 'utf-16le').decode(x).replace(/^\ufeff/, '').split('\0')[0].trim(); };
    const walk = (b: Uint8Array, i: number, on: (id: string, d: Uint8Array) => void): void => { const w = v === 2 ? 6 : 10; while (i + w < b.length && b[i] >= 48) { const id = text(b, i, v === 2 ? 3 : 4); let n = v === 2 ? b[i + 3] << 16 | b[i + 4] << 8 | b[i + 5] : v === 4 ? ss(b, i + 4) : u32(b, i + 4); if (v === 4 && n > 127 && b[i + 10 + n] && !/^[A-Z][A-Z0-9]{3}$/.test(text(b, i + 10 + n, 4))) n = u32(b, i + 4); /* old iTunes wrote plain sizes */ if (n < 1 || i + w + n > b.length) return; on(id, b.subarray(i + w, i + w + n)); i += w + n; } };
    walk(b, h[5] & 64 ? (v === 4 ? ss(b, 0) : u32(b, 0) + 4) : 0, (id, d) => { if (id === 'TIT2' || id === 'TT2') t.title = str(d); else if (id === 'TPE1' || id === 'TP1') t.artist = str(d); else if (id === 'CHAP') { const z = d.indexOf(0) + 1; if (z > 0 && d.length >= z + 16) { const c = { title: '', at: u32(d, z) / 1000 }; walk(d, z + 16, (k, x) => { if (k === 'TIT2') c.title = str(x); }); t.chapters.push(c); } } }); t.chapters.sort((a, b) => a.at - b.at);
  }
  if (!t.title && f.size > 128) { const e = await bytes(f, f.size - 128, f.size); if (text(e, 0, 3) === 'TAG') { const s = (i: number) => new TextDecoder('windows-1252').decode(e.subarray(i, i + 30)).split('\0')[0].trim(); t.title = s(3); t.artist ||= s(33); } }
  return t;
}
/** '01 Lean On - Major Lazer.mp3' reads as title, artist (numbered lists put the title first); 'Avicii - Levels (Official Video).mp3' as artist, title. */
export function tidyName(file: string): { title: string; artist: string } {
  let s = file.replace(/^.*[\\/]/, '').replace(/\.[a-z0-9]{2,5}$/i, ''); if (!/\s/.test(s)) s = s.replace(/_+/g, ' '); s = s.replace(/_/g, ' ').replace(/\s*[([][^()[\]]*\b(official|video|audio|lyrics?|visuali[sz]er|hd|hq|4k|kbps|music video|free download)\b[^()[\]]*[)\]]/gi, '').replace(/\s*\[[\w-]{11}\]\s*$/, '').replace(/\s+/g, ' ').trim();
  const num = /^\d{1,3}(\s*[.)-]\s*|\s+)(?=\D)/.exec(s), listed = !!num && !/[.)-]/.test(num[1]); if (num) s = s.slice(num[0].length); const p = s.split(/\s+[-\u2013\u2014]\s+/).map(x => x.trim()).filter(Boolean); if (p.length < 2) return { title: p[0] || 'Untitled song', artist: '' };
  return listed ? { title: p.slice(0, -1).join(' - '), artist: p[p.length - 1] } : { artist: p[0], title: p.slice(1).join(' - ') };
}

// ---------------------------------------------------------------- how loud it is
type Off = { OfflineAudioContext?: typeof OfflineAudioContext; webkitOfflineAudioContext?: typeof OfflineAudioContext }; let dec: OfflineAudioContext | null = null;
async function decode(b: Blob): Promise<AudioBuffer> { const W = globalThis as unknown as Off, A = W.OfflineAudioContext ?? W.webkitOfflineAudioContext; if (!A) throw new Error('no decoder'); if (!dec) { try { dec = new A(2, 1, 24000); } catch { dec = new A(2, 1, 44100); } } const d = await b.arrayBuffer(); return new Promise((ok, no) => { const p = dec!.decodeAudioData(d, ok, no) as Promise<AudioBuffer> | undefined; p?.catch?.(no); }); }
/** Loudness of up to three 7 s stretches around the middle of a song, so that a quiet bridge does not fool it. `cut` returns a playable piece of the file. */
async function level(sec: number, cut: (a: number, e: number) => Promise<Float32Array[] | null>, sr: () => number): Promise<number | null> {
  let sum = 0, n = 0; for (const k of [0.3, 0.52, 0.74]) { const a = Math.max(0, sec * k - 3.5); if (n && sec < 22) break; try { const c = await cut(a, Math.min(sec, a + 7)); await rest(); if (c && c[0].length > sr()) { const l = loudness(c, sr()); if (l > -60) { sum += Math.pow(10, l / 10); n++; } } } catch { /* measure what can be measured */ } await rest(); } return n ? 10 * Math.log10(sum / n) : null;
}
const channels = (b: AudioBuffer, a = 0, e = 1e9): Float32Array[] => Array.from({ length: Math.min(2, b.numberOfChannels) }, (_, i) => b.getChannelData(i).subarray(Math.floor(a * b.sampleRate), Math.min(b.length, Math.floor(e * b.sampleRate))));
/** Length read by a media element, for formats and sizes that are not decoded here. */
const probe = (b: Blob): Promise<number> => new Promise(ok => { if (typeof Audio === 'undefined') return ok(0); const u = URL.createObjectURL(b), a = new Audio(), done = (n: number) => { clearTimeout(t); a.onloadedmetadata = a.onerror = null; a.removeAttribute('src'); URL.revokeObjectURL(u); ok(n > 0 && n < 1e6 ? n : 0); }, t = setTimeout(() => done(0), 8000); a.preload = 'metadata'; a.onloadedmetadata = () => done(a.duration); a.onerror = () => done(0); a.src = u; });

// ---------------------------------------------------------------- keeping them
function idbStore(): SongStore {
  let db: Promise<IDBDatabase> | null = null, raw = false; const open = () => db ??= new Promise((ok, no) => { const r = indexedDB.open('shred-songs', 1), t = setTimeout(() => no(new Error('storage did not answer')), 4000); r.onupgradeneeded = () => { r.result.createObjectStore('meta', { keyPath: 'id' }); r.result.createObjectStore('data'); }; r.onsuccess = () => { clearTimeout(t); const d = r.result; d.onversionchange = () => { d.close(); db = null; }; d.onclose = () => { db = null; }; ok(d); }; r.onerror = r.onblocked = () => { clearTimeout(t); no(r.error); }; });
  const run = async <T>(w: IDBTransactionMode, f: (m: IDBObjectStore, d: IDBObjectStore) => IDBRequest<T> | void): Promise<T> => { const d = await open(); return new Promise((ok, no) => { const t = d.transaction(['meta', 'data'], w), r = f(t.objectStore('meta'), t.objectStore('data')); t.oncomplete = () => ok((r ? r.result : undefined) as T); t.onerror = t.onabort = () => no(t.error ?? r?.error ?? new Error('storage')); }); };
  return {
    async all() { return await run('readonly', m => m.getAll() as IDBRequest<SongMeta[]>); },
    // some versions of Safari will not store a Blob but do store its bytes
    async put(m, b) { const w = (x: Blob | ArrayBuffer) => run('readwrite', (a, d) => { a.put(m); d.put(x, m.id); }); if (!raw) try { await w(b); return; } catch (e) { if ((e as Error)?.name === 'QuotaExceededError') throw e; } await w(await b.arrayBuffer()); raw = true; },
    async get(id) { const x = await run('readonly', (_, d) => d.get(id) as IDBRequest<Blob | ArrayBuffer | undefined>); return !x ? null : x instanceof Blob ? x : new Blob([x], { type: 'audio/mpeg' }); },
    async del(id) { await run('readwrite', (m, d) => { m.delete(id); d.delete(id); }); }, async clear() { await run('readwrite', (m, d) => { m.clear(); d.clear(); }); },
  };
}
const AUDIO = /\.(mp3|m4a|m4b|aac|ogg|oga|opus|wav|flac|weba|webm|aif|aiff|caf|mp4)$/i, HID = 'shred-songs-hidden';
const say = (n: number, one: string, many: string) => n === 1 ? one : `${n} ${many}`;

export function createSongs(storage?: SongStore): Songs {
  const store = storage ?? idbStore(), mem = new Map<string, Blob>(), subs = new Set<() => void>(), beside = new Map<string, SongDetail>(); let list: SongMeta[] = [], shipped: SongMeta[] = [], keeps = true, loaded = false, prog = -1, told = -1, chain: Promise<unknown> = Promise.resolve(), hidden: string[] = [];
  const tell = () => { for (const f of [...subs]) try { f(); } catch { /* a listener's problem */ } }, step = (p: number) => { prog = p; if (p < 0 || Math.abs(p - told) >= 0.02) { told = p; tell(); } };
  // songs lying beside the page in the offline copy
  try { hidden = JSON.parse(localStorage.getItem(HID) ?? '[]') as string[]; } catch { /* none hidden */ }
  const W = (globalThis as unknown as { SHRED_MUSIC?: unknown }).SHRED_MUSIC;
  if (Array.isArray(W)) W.forEach((r: { file?: unknown; title?: unknown; artist?: unknown; length?: unknown } | null, i) => {
    if (!r || typeof r.file !== 'string' || !r.file || /^([a-z][a-z0-9+.-]*:|\/\/)/i.test(r.file)) return; const id = 'own_f' + i, nm = tidyName(r.file), title = typeof r.title === 'string' && r.title ? r.title : nm.title, artist = typeof r.artist === 'string' ? r.artist : nm.artist, length = Number(r.length) || 0, k = MIX.find(m => plain(m[0]) === plain(title) && Math.abs(m[3] - length) < 1.5), gain = k ? gainFor(k[6]) : 0.56;
    beside.set(id, { gain, length, src: r.file.split('/').map(encodeURIComponent).join('/'), bpm: k?.[4], beat: k?.[5] }); if (!hidden.includes(id)) shipped.push({ id, title, artist, length, gain, n: i });
  });
  const ready = store.all().then(a => { list = [...a.sort((x, y) => x.n - y.n), ...list]; }, () => { keeps = false; }).then(() => { loaded = true; tell(); });
  const view = (m: SongMeta): OwnSong => ({ id: m.id, title: m.title, artist: m.artist, length: m.length }), known = (title: string, len: number) => [...shipped, ...list].some(s => plain(s.title) === plain(title) && Math.abs(s.length - len) < 2);

  async function bring(files: File[]): Promise<string> {
    await ready; let added = 0, again = 0, bad = 0, loose = 0, cutUp = 0, full = false; const total = files.reduce((s, f) => s + f.size, 0) || 1; let seen = 0; step(0);
    if (keeps && files.length) try { void navigator.storage?.persist?.().catch(() => false); } catch { /* asking is optional */ }
    const add = async (title: string, artist: string, length: number, b: Blob, o: { gain: number; bpm?: number; beat?: number }): Promise<void> => {
      if (known(title, length)) { again++; return; } const m: SongMeta = { id: 'own_' + Date.now().toString(36) + Math.floor(Math.random() * 1e9).toString(36), title, artist, length: Math.round(length * 1000) / 1000, n: (list[list.length - 1]?.n ?? 0) + 1, gain: o.gain, bpm: o.bpm, beat: o.beat };
      if (keeps) { try { await store.put(m, b); } catch (e) { full ||= (e as Error)?.name === 'QuotaExceededError'; mem.set(m.id, b); loose++; } } else { mem.set(m.id, b); loose++; } list.push(m); added++; tell();
    };
    for (const f of files) {
      const at = (k: number) => step(Math.min(0.999, (seen + f.size * k) / total));
      try {
        if (!/^audio\//.test(f.type) && !AUDIO.test(f.name)) { bad++; continue; }
        const tag = await readTags(f), name = tidyName(f.name), title = tag.title || name.title, artist = tag.title ? tag.artist : tag.artist || name.artist, long = f.size > 3e6;
        const mp = tag.size || /\.mp3$/i.test(f.name) || /mpeg|mp3/.test(f.type) ? await frames(f, tag.size, k => at(k * (long ? 0.3 : 0.5))) : null;
        if (mp) {
          const F = (s: number) => Math.max(0, Math.min(mp.at.length - 1, Math.round(s * mp.sr / mp.n))), piece = (a: number, e: number) => f.slice(mp.at[F(a)], mp.at[F(e)], 'audio/mpeg'), secs = (a: number, e: number) => (F(e) - F(a)) * mp.n / mp.sr;
          const loud = async (a: number, len: number) => { let sr = 24000; const l = await level(len, async (x, y) => { const b = await decode(piece(a + x, a + y)); sr = b.sampleRate; return channels(b, 0.1); }, () => sr); return l === null ? 0.56 : gainFor(l); };
          const own = mp.sec > LONG && Math.abs(mp.sec - MIX_LEN) <= 3, ch = own ? MIX.map(m => ({ title: m[0], artist: m[1], at: m[2], bpm: m[4], beat: m[5], gain: gainFor(m[6]) })) : mp.sec > LONG && tag.chapters.length > 1 ? tag.chapters.filter(c => c.at < mp.sec - 5).map(c => { const p = tidyName(c.title || 'Untitled song'); return { ...p, at: c.at, bpm: undefined, beat: undefined, gain: 0 }; }) : null;
          if (ch) { const was = added; for (let i = 0; i < ch.length; i++) { const c = ch[i], e = i + 1 < ch.length ? ch[i + 1].at : mp.sec; if (e - c.at < 1) continue; if (known(c.title, secs(c.at, e))) again++; else await add(c.title, c.artist, secs(c.at, e), piece(c.at, e), { gain: c.gain || await loud(c.at, e - c.at), bpm: c.bpm, beat: c.beat }); at(0.3 + 0.7 * (i + 1) / ch.length); } if (added > was) cutUp++; }
          else if (known(title, mp.sec)) again++; else await add(title, artist, mp.sec, f, { gain: await loud(0, mp.sec) });
        } else {
          let len = 0, gain = 0.56; if (f.size < 4e7) try { const b = await decode(f); len = b.duration; const l = await level(len, async (a, e) => channels(b, a, e), () => b.sampleRate); if (l !== null) gain = gainFor(l); } catch { /* try the media element */ } at(0.8); if (!len) len = await probe(f);
          if (!len) bad++; else await add(title, artist, len, f, { gain });
        }
      } catch { bad++; } finally { seen += f.size; at(0); }
    }
    step(-1); const s: string[] = [];
    if (added) s.push(cutUp && added > 1 && !again ? `Cut your mix into ${added} songs${loose ? '' : ' and saved them in this browser'}.` : `Added ${say(added, 'one song', 'songs')}${loose ? '' : ', saved in this browser'}.`);
    if (again) s.push(added ? `${say(again, 'One was', 'were')} already here.` : again === 1 ? 'You already have that song here.' : `You already have those ${again} songs here.`);
    if (bad) s.push(`${say(bad, 'One file was', 'files were')} not music this browser can play.`);
    if (loose) s.push(full ? `This browser ran out of room, so ${loose < added ? loose + ' of them' : added === 1 ? 'it' : 'they'} will only stay until you close the page.` : 'This browser will not keep files for this page, so you will need to add them again next time.'); return s.join(' ') || 'No files were picked.';
  }
  return {
    songs: () => [...shipped, ...list].map(view), importing: () => prog, import(files) { const p = chain.then(() => bring([...files])); chain = p.catch(() => { step(-1); }); return p; },
    remove(id) { if (beside.has(id)) { shipped = shipped.filter(s => s.id !== id); hidden.push(id); try { localStorage.setItem(HID, JSON.stringify(hidden)); } catch { /* back next time */ } } else { list = list.filter(s => s.id !== id); if (!mem.delete(id)) void store.del(id).catch(() => {}); } tell(); },
    clear() { list = []; mem.clear(); if (keeps) void store.clear().catch(() => {}); if (shipped.length) { hidden = [...beside.keys()]; shipped = []; try { localStorage.setItem(HID, JSON.stringify(hidden)); } catch { /* back next time */ } } tell(); },
    onChange(cb) { subs.add(cb); }, ready, get loaded() { return loaded; },
    async blob(id) { const b = mem.get(id) ?? (beside.has(id) ? null : await store.get(id)); if (!b) throw new Error('that song is not in this browser'); return b; },
    detail(id) { const f = beside.get(id); if (f) return shipped.some(s => s.id === id) ? f : null; const m = list.find(s => s.id === id); return m ? { gain: m.gain, length: m.length, bpm: m.bpm, beat: m.beat } : null; },
  };
}
