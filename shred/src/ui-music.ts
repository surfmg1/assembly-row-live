// Music tab: your own songs first, the built-in records under them.
import type { TrackVisual } from './types';
import type { OwnSong } from './ui-types';
import { CATALOG } from './catalog';
import { clock, fill, h, icon, plural, rawSvg } from './ui-dom';
import { thumb } from './ui-art';
import { onoff, ticket, type Ctx, type Page } from './ui-kit';
import { BUDS } from './ui-tabs';
import { glyph } from './ui-glyph';

const NOTE = '<path d="M20 44V14l24-6v29" fill="none" stroke="currentColor" stroke-width="4.500"/><ellipse cx="14.500" cy="44.500" rx="7.500" ry="6" fill="currentColor"/><ellipse cx="38.500" cy="38" rx="7.500" ry="6" fill="currentColor"/>', BIN = '<path d="M6 7h12l-1 13H7zM4 5h16M9.500 5V3h5v2" fill="none" stroke="currentColor" stroke-width="2"/>';
export const AUDIO = /\.(mp3|m4a|aac|flac|wav|ogg|oga|opus|weba|webm|mp4|aiff?|caf)$/i;
export const audioFiles = (l: Iterable<File> | null | undefined): File[] => [...l ?? []].filter(f => f.type.startsWith('audio/') || AUDIO.test(f.name));

export function musicPage(c: Ctx): Page & { take(files: File[]): void } {
  const { host } = c, eco = host.economy, m = host.music, tracks = CATALOG.filter(i => i.slot === 'track'), grid = h('div', { class: 'crates' });
  const list = () => eco.state.playlist, own = (id: string) => id.startsWith('own_');
  const setList = (l: string[]) => { const s = eco.state; s.playlist.splice(0, s.playlist.length, ...l); if (!s.playlist.length) s.playlist.push(...tracks.filter(t => eco.owns(t.id)).map(t => t.id)); eco.save(); };
  const t = ticket('tk-music'); t.stub.append(icon('skip'), h('b', null, 'Next song'), glyph('square', true)); t.stub.addEventListener('click', () => { host.skipTrack(); setTimeout(refresh, 60); });
  const shuffle = onoff('Shuffle', () => eco.state.settings.shuffle, x => { eco.state.settings.shuffle = x; eco.save(); host.sfx('click'); });

  // ---- your songs
  const said = h('p', { class: 'note', role: 'status' }), pick = h('input', { type: 'file', accept: 'audio/*,.mp3,.m4a,.aac,.flac,.wav,.ogg,.opus', multiple: true, hidden: true }), bar = h('div', { class: 'imp', hidden: true }, h('i')), rows = h('ul', { class: 'songs' }), sum = h('div', { class: 'songs-sum' });
  const choose = h('button', { type: 'button', class: 'btn big', 'data-mouse': 'Your browser only opens files from the trackpad or keyboard. Click this one on the Mac.', onclick: () => pick.click() }, 'Choose files'), dz = h('div', { class: 'dz' }, rawSvg(NOTE, '0 0 54 54', 'dz-ico'), h('div', { class: 'dz-t' }, h('b', null, 'Drop your songs here'), h('span', null, 'They stay in this browser on this computer. Nothing is uploaded.')), choose, pick);
  pick.addEventListener('change', () => { const f = [...pick.files ?? []]; pick.value = ''; take(f); });
  let taking = false, ask = '', askT = 0;
  async function take(all: File[]) {
    if (taking) return; const files = audioFiles(all); if (!files.length) { said.textContent = all.length ? 'Those are not songs I can play. Try mp3, m4a, wav or flac.' : ''; host.sfx('back'); return; }
    taking = true; const before = new Set(m.songs().map(s => s.id)), had = before.size > 0; said.textContent = ''; host.sfx('click'); refresh(); let line = '';
    try { line = await m.import(files); } catch (e) { console.warn('import', e); line = 'Those songs would not load. Try them one at a time.'; } taking = false;
    const fresh = m.songs().filter(s => !before.has(s.id)).map(s => s.id);
    if (fresh.length) { setList(had ? [...list(), ...fresh.filter(id => !list().includes(id))] : fresh); host.sfx('cash'); } said.textContent = line + (fresh.length && !had ? ' Your runs now play only your songs. Add records below to mix them in.' : ''); refresh();
  }
  const row = (s: OwnSong) => { const on = host.nowPlaying() === s.id, inn = list().includes(s.id), sure = ask === s.id;
    return h('li', { class: on ? 'on' : '' }, h('button', { type: 'button', class: 'sg-play', 'data-k': 'p' + s.id, 'aria-label': `Play ${s.title}`, onclick: () => { host.playTrack(s.id); refresh(); } }, icon('play')), h('span', { class: 'sg-t' }, h('b', null, s.title), s.artist ? h('span', null, s.artist) : null), h('span', { class: 'sg-l' }, clock(s.length)),
      h('button', { type: 'button', role: 'switch', class: 'mix', 'data-k': 'm' + s.id, 'aria-checked': String(inn), 'aria-label': `${s.title} in my mix`, onclick: () => { host.sfx('click'); if (inn && list().length === 1) { said.textContent = 'Something has to play. Add another song first.'; return; } setList(inn ? list().filter(x => x !== s.id) : [...list(), s.id]); refresh(); } }, h('i', null, inn ? icon('check') : null), h('span', null, 'In my mix')),
      h('button', { type: 'button', class: 'sg-x' + (sure ? ' sure' : ''), 'data-k': 'x' + s.id, 'aria-label': `Remove ${s.title}`, onclick: () => { if (!sure) { ask = s.id; clearTimeout(askT); askT = window.setTimeout(() => { ask = ''; refresh(); }, 3500); refresh(); return; } ask = ''; host.sfx('back'); setList(list().filter(x => x !== s.id)); m.remove(s.id); refresh(); } }, sure ? 'Remove?' : rawSvg(BIN))); };
  let wasKey = '';
  function songs() {
    const p = m.importing(), l = m.songs(), going = taking || p >= 0; bar.hidden = !going; (bar.firstChild as HTMLElement).style.transform = `scaleX(${Math.max(.03, p)})`; if (going) said.textContent = `Adding your songs, ${Math.round(Math.max(0, p) * 100)}%`;
    const key = l.map(s => s.id + s.title + s.artist + Math.round(s.length) + list().includes(s.id)).join() + host.nowPlaying() + ask; if (key === wasKey) return; wasKey = key;
    const f = (document.activeElement as HTMLElement | null)?.dataset.k; dz.classList.toggle('slim', l.length > 0); fill(rows, l.map(row)); const inn = l.filter(s => list().includes(s.id)).length, len = l.reduce((a, s) => a + s.length, 0);
    fill(sum, l.length ? [h('span', null, `${plural(l.length, 'song')}, ${Math.round(len / 60)} min`), h('button', { type: 'button', class: 'btn dim sm', 'data-k': 'all', onclick: () => { host.sfx('click'); setList(inn === l.length ? list().filter(x => !own(x)) : [...list().filter(x => !own(x)), ...l.map(s => s.id)]); refresh(); } }, inn === l.length ? 'Take all out' : 'Put all in'), h('button', { type: 'button', class: 'btn dim sm', 'data-k': 'only', onclick: () => { host.sfx('click'); setList(l.map(s => s.id)); refresh(); } }, 'Only my songs')] : null);
    if (f) (body.querySelector<HTMLElement>(`[data-k="${f}"]`) ?? choose).focus({ preventScroll: true });
  }

  // ---- built-in records
  const cells = tracks.map(it => {
    const tv = it.visual as TrackVisual, has = () => eco.owns(it.id);
    const play = h('button', { type: 'button', class: 'sleeve', onclick: () => { if (!has()) { host.sfx('back'); return c.go('packs'); } host.playTrack(it.id); refresh(); } });
    const mix = h('button', { type: 'button', role: 'switch', class: 'mix', onclick: () => { if (list().includes(it.id) && list().length === 1) { host.sfx('back'); return; } host.sfx('click'); setList(list().includes(it.id) ? list().filter(x => x !== it.id) : [...list(), it.id]); refresh(); } });
    const el = h('article', { class: 'rec' }, play, h('div', { class: 'rec-t' }, h('b', null, it.name), h('span', null, tv.artist.split(',')[0])), mix); let was = '';
    return { el, sync() {
      const o = has(), on = host.nowPlaying() === it.id, inn = list().includes(it.id), key = `${o}${on}${inn}`; if (key === was) return; was = key;
      el.classList.toggle('on', on); el.classList.toggle('no', !o); fill(play, h('i', { class: 'vinyl' }), thumb(it), h('span', { class: 'sl-ico' }, icon(o ? 'play' : 'lock')));
      play.setAttribute('aria-label', o ? `Play ${it.name}, ${tv.genre}, ${tv.bpm} beats a minute` : `${it.name}, locked. Find it in packs`);
      if (o) { mix.hidden = false; mix.setAttribute('aria-checked', String(inn)); mix.setAttribute('aria-label', `${it.name} in my mix`); fill(mix, h('i', null, inn ? icon('check') : null), inn ? 'In my mix' : 'Add to mix'); } else mix.hidden = true;
    } };
  });
  fill(grid, cells.map(x => x.el));
  const count = h('p', { class: 'lede' }); let npKey = '';
  function refresh() {
    songs(); for (const x of cells) x.sync(); const have = tracks.filter(x => eco.owns(x.id)).length; fill(count, `${have} of ${tracks.length} found. More turn up in packs.`);
    const id = host.nowPlaying(), it = tracks.find(x => x.id === id), tv = it?.visual as TrackVisual | undefined, mine = id ? m.songs().find(s => s.id === id) : undefined, key = `${id}${list().length}`; shuffle.sync(); if (key === npKey) return; npKey = key;
    fill(t.main, h('div', { class: 'np' }, rawSvg(BUDS.replace(/#f3f6f8/g, '#17191c').replace('#14171a', '#f6f3ea'), '0 0 162 104', 'buds'), h('div', null, h('h2', null, mine?.title ?? it?.name ?? 'Nothing playing'), h('p', null, mine ? [mine.artist, clock(mine.length)].filter(Boolean).join(', ') : tv ? `${tv.artist}. ${tv.genre[0].toUpperCase() + tv.genre.slice(1)}, ${tv.bpm} bpm.` : 'Pick a song to put it on.'), h('p', null, plural(list().length, 'song plays', 'songs play') + ' on your runs.'))));
  }
  m.onChange(() => refresh());
  const body = h('div', { class: 'pg pg-music' }, h('div', { class: 'pg-top' }, h('h2', null, 'Your songs'), shuffle.el), dz, bar, said, rows, sum, h('h2', { class: 'mu-h' }, 'Records'), count, grid);
  return { body, dock: t.el, refresh, tick: refresh, take, show() { npKey = ''; refresh(); c.stage('head', null); }, hide() { ask = ''; said.textContent = ''; } };
}
