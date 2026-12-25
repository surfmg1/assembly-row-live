import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { createSongs, frameAt, frames, MIX, MIX_LEN, readTags, tidyName, type SongMeta, type SongStore } from '../src/songs';
import { createAudio } from '../src/audio';

const HEAD = [0xff, 0xfb, 0x94, 0x64]; // MPEG-1 layer III, 128 kbps, 48 kHz: 384 bytes, 24 ms
const mp3 = (n: number, o: { info?: boolean; junkAt?: number } = {}): Uint8Array<ArrayBuffer> => { const b = new Uint8Array(n * 384 + (o.info ? 384 : 0) + (o.junkAt ? 7 : 0)); let p = 0; const put = (k: number) => { b.set(HEAD, p); b[p + 100] = k & 255; b[p + 101] = k >> 8 & 255; p += 384; }; if (o.info) { put(0); b.set([...'Info'].map(c => c.charCodeAt(0)), 36); } for (let i = 0; i < n; i++) { if (o.junkAt === i && i) p += 7; put(i); } return b; };
const u32 = (n: number) => [n >>> 24, n >> 16 & 255, n >> 8 & 255, n & 255], syn = (n: number) => [n >> 21 & 127, n >> 14 & 127, n >> 7 & 127, n & 127], lat = (s: string) => [...s].map(c => c.charCodeAt(0)), fr = (id: string, d: number[]) => [...lat(id), ...u32(d.length), 0, 0, ...d], tag = (f: number[], v = 3) => new Uint8Array([...lat('ID3'), v, 0, 0, ...syn(f.length), ...f]);
const file = (name: string, ...p: Uint8Array<ArrayBuffer>[]) => new File(p, name, { type: 'audio/mpeg' });
const fake = (o: { failPut?: string } = {}) => { const m = new Map<string, SongMeta>(), d = new Map<string, Blob>(); const s: SongStore & { m: typeof m } = { m, async all() { return [...m.values()]; }, async put(x, b) { if (o.failPut) throw Object.assign(new Error('no'), { name: o.failPut }); m.set(x.id, x); d.set(x.id, b); }, async get(id) { return d.get(id) ?? null; }, async del(id) { m.delete(id); d.delete(id); }, async clear() { m.clear(); d.clear(); } }; return s; };

test('file names become titles and artists', () => {
  const t = (s: string) => { const r = tidyName(s); return [r.title, r.artist]; };
  assert.deepEqual(t('01 Lean On - Major Lazer.mp3'), ['Lean On', 'Major Lazer']); assert.deepEqual(t('Avicii - Levels (Official Music Video).mp3'), ['Levels', 'Avicii']); assert.deepEqual(t('03. Daft Punk - One More Time [HQ].m4a'), ['One More Time', 'Daft Punk']);
  assert.deepEqual(t('some_song_name.ogg'), ['some song name', '']); assert.deepEqual(t('99 Luftballons.mp3'), ['Luftballons', '']); assert.deepEqual(t('1999.mp3'), ['1999', '']); assert.deepEqual(t('Seven - Nation - Army.wav'), ['Nation - Army', 'Seven']); assert.deepEqual(t('.mp3'), ['Untitled song', '']);
});
test('mp3 frames are walked by their headers, across info frames, junk and tags', async () => {
  assert.deepEqual(frameAt(new Uint8Array(HEAD), 0), { size: 384, sr: 48000, n: 1152, xing: 36 }); assert.equal(frameAt(new Uint8Array([255, 255, 255, 255]), 0), null);
  const w = (await frames(new Blob([mp3(500, { info: true })]), 0))!; assert.equal(w.at.length, 501); assert.equal(w.at[0], 384, 'info frame is not music'); assert.ok(Math.abs(w.sec - 12) < 1e-9);
  const j = (await frames(new Blob([mp3(500, { junkAt: 200 }), new Uint8Array(128).fill(65)]), 0))!; assert.equal(j.at.length, 501); assert.equal(j.at[200], 200 * 384 + 7); assert.equal(j.at[500], 500 * 384 + 7); assert.equal(await frames(new Blob([new Uint8Array(300000).fill(7)]), 0), null);
  const big = (await frames(new Blob([mp3(7000)]), 0))!; assert.equal(big.at.length, 7001, 'chunk borders lose nothing'); assert.ok(big.at.every((x, i) => x === i * 384));
});
test('ID3 titles in every text encoding, ID3v1, chapters', async () => {
  const u16 = (s: string) => [1, 0xff, 0xfe, ...[...s].flatMap(c => [c.charCodeAt(0) & 255, c.charCodeAt(0) >> 8])], a = await readTags(new Blob([tag([...fr('TIT2', u16('Så länge')), ...fr('TPE1', [0, ...lat('Beyonc\xe9')])])])); assert.equal(a.title, 'Så länge'); assert.equal(a.artist, 'Beyoncé');
  const four = tag([...lat('TIT2'), ...syn(201), 0, 0, 3, ...lat('x'.repeat(200)), ...lat('TPE1'), ...syn(3), 0, 0, 3, 0xc3, 0xa9], 4); const b = await readTags(new Blob([four])); assert.equal(b.title.length, 200); assert.equal(b.artist, 'é');
  const v1 = new Uint8Array(128); v1.set(lat('TAG')); v1.set(lat('Old One'), 3); v1.set(lat('Someone'), 33); const c = await readTags(new Blob([mp3(4), v1])); assert.deepEqual([c.title, c.artist], ['Old One', 'Someone']);
  const ch = (id: string, ms: number, t: string) => fr('CHAP', [...lat(id), 0, ...u32(ms), ...u32(0), ...u32(-1), ...u32(-1), ...fr('TIT2', [0, ...lat(t)])]), d = await readTags(new Blob([tag([...ch('b', 700000, 'B - Two'), ...ch('a', 0, 'A - One')])])); assert.deepEqual(d.chapters, [{ title: 'A - One', at: 0 }, { title: 'B - Two', at: 700 }]);
});
test('import, reload, duplicates, removal', async () => {
  const st = fake(), s = createSongs(st); let calls = 0; s.onChange(() => calls++); await s.ready; assert.equal(s.importing(), -1);
  assert.equal(await s.import([file('01 One - Me.mp3', mp3(400)), file('Two.mp3', tag([...fr('TIT2', [0, ...lat('Deux')]), ...fr('TPE1', [0, ...lat('Toi')])]), mp3(500)), new File(['hello'], 'notes.txt', { type: 'text/plain' })]), 'Added 2 songs, saved in this browser. One file was not music this browser can play.');
  assert.deepEqual(s.songs().map(x => [x.title, x.artist, x.length]), [['One', 'Me', 9.6], ['Deux', 'Toi', 12]]); assert.ok(s.songs().every(x => x.id.startsWith('own_'))); assert.ok(calls > 2); assert.equal(s.importing(), -1);
  assert.match(await s.import([file('01 One - Me.mp3', mp3(400))]), /already have that song/); const again = createSongs(st); assert.equal(again.loaded, false); await again.ready; assert.equal(again.songs().length, 2); assert.equal((await again.blob(again.songs()[0].id)).size, 400 * 384);
  again.remove(again.songs()[0].id); assert.equal(again.songs().length, 1); again.clear(); await new Promise(r => setTimeout(r, 5)); assert.equal(st.m.size, 0); await assert.rejects(again.blob('own_x'));
});
test('says so when the browser will not keep songs, and still plays them', async () => {
  const s = createSongs(); await s.ready; assert.match(await s.import([file('A.mp3', mp3(300))]), /^Added one song\. This browser will not keep files/); assert.equal((await s.blob(s.songs()[0].id)).size, 300 * 384);
  const full = createSongs(fake({ failPut: 'QuotaExceededError' })); assert.match(await full.import([file('A.mp3', mp3(300))]), /ran out of room, so it will only stay/); assert.equal((await full.blob(full.songs()[0].id)).size, 300 * 384);
});
test('a long file with chapters is cut at them, one without stays whole', async () => {
  const n = 50200, ch = (id: string, ms: number, t: string) => fr('CHAP', [...lat(id), 0, ...u32(ms), ...u32(0), ...u32(-1), ...u32(-1), ...fr('TIT2', [0, ...lat(t)])]), s = createSongs(fake());
  assert.match(await s.import([file('set.mp3', tag([...ch('a', 0, 'Me - First'), ...ch('b', 600000, 'You - Second')]), mp3(n))]), /^Cut your mix into 2 songs/); assert.deepEqual(s.songs().map(x => [x.title, x.artist, x.length]), [['First', 'Me', 600], ['Second', 'You', 604.8]]);
  const b = new Uint8Array(await (await s.blob(s.songs()[1].id)).arrayBuffer()); assert.equal(b[100] | b[101] << 8, 25000, 'the second piece starts on its own first frame'); assert.match(await s.import([file('Long One.mp3', mp3(n))]), /^Added one song/); assert.equal(s.songs()[2].length, 1204.8);
});
test('songs beside the page are listed first and hidden, not deleted', async () => {
  (globalThis as Record<string, unknown>).SHRED_MUSIC = [{ file: 'music/09 Summer - Calvin Harris.mp3', title: 'Summer', artist: 'Calvin Harris', length: 234 }, { file: 'https://x.test/a.mp3' }, null, { file: 'music/b #1.mp3' }];
  try { const s = createSongs(fake()); assert.deepEqual(s.songs().map(x => x.id), ['own_f0', 'own_f3']); const d = s.detail('own_f0')!; assert.equal(d.src, 'music/09%20Summer%20-%20Calvin%20Harris.mp3'); assert.equal(d.bpm, 128); assert.ok(Math.abs(20 * Math.log10(d.gain) - (-14 + 8.1)) < 0.01); await assert.rejects(s.blob('own_f0')); s.remove('own_f0'); assert.equal(s.detail('own_f0'), null); assert.equal(s.songs().length, 1); } finally { delete (globalThis as Record<string, unknown>).SHRED_MUSIC; }
});
test('own songs mix with built-in tracks in one list', async () => {
  const s = createSongs(fake()), a = createAudio(s); assert.equal(a.next(['own_later', 't_ice']), 'own_later', 'trusted until the browser has answered'); await s.ready; await new Promise(r => setTimeout(r, 1)); assert.equal(a.current, 't_ice', 'an own song that is gone is passed over');
  await s.import([file('01 One - Me.mp3', mp3(400))]); const id = s.songs()[0].id; assert.equal(a.next(['t_ice', id]), id); assert.equal(a.next(['t_ice', id]), 't_ice'); a.play(id); assert.equal(a.current, id); s.remove(id); assert.equal(a.current, 't_ice'); a.play('own_nope'); assert.equal(a.current, 't_ice'); assert.equal(createAudio().next(['own_a', 't_vert']), 't_vert');
});
const UP = '/mnt/user-data/uploads', long = existsSync(UP) ? readdirSync(UP).find(f => /\.mp3$/i.test(f) && statSync(`${UP}/${f}`).size > 5e7) : undefined;
test('the real 73-minute file becomes the 20 songs', { skip: !long }, async () => {
  const s = createSongs(fake()), f = new File([readFileSync(`${UP}/${long}`)], long!, { type: 'audio/mpeg' }); let lag = 0, last = performance.now(); const beat = setInterval(() => { const t = performance.now(); lag = Math.max(lag, t - last - 5); last = t; }, 5); const said = await s.import([f]); clearInterval(beat);
  assert.equal(said, 'Cut your mix into 20 songs and saved them in this browser.'); const L = s.songs(); assert.equal(L.length, 20); assert.ok(lag < 60, `main thread held for ${lag} ms`); let sum = 0;
  for (let i = 0; i < 20; i++) { assert.equal(L[i].title, MIX[i][0]); assert.equal(L[i].artist, MIX[i][1]); assert.ok(Math.abs(L[i].length - MIX[i][3]) < 0.1, `${L[i].title} ${L[i].length}`); const b = new Uint8Array(await (await s.blob(L[i].id)).arrayBuffer()); assert.ok(frameAt(b, 0)); assert.equal(b.length, Math.round(L[i].length / 0.024) * 384); sum += L[i].length; } assert.ok(Math.abs(sum - MIX_LEN) < 0.2, 'nothing lost between songs');
});
