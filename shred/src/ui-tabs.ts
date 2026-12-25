// Ride, Missions, Music and Settings tabs.
import type { RunId } from './ui-types';
import { RUNS } from './ui-types';
import type { TrackVisual } from './types';
import { CATALOG } from './catalog';
import { fill, fmt, h, icon, plural, price, rawSvg } from './ui-dom';
import { medal, thumb } from './ui-art';
import { choice, onoff, slider, ticket, wordmark, type Ctx, type Page } from './ui-kit';

// ------------------------------------------------------------------ Ride
export function ridePage(c: Ctx): Page & { run(): RunId; pick(r: RunId): void; mark: HTMLElement } {
  const { host } = c, eco = host.economy; let run: RunId = 'row';
  const rows = RUNS.map((r, i) => { const m = h('span', { class: 'st-medal' }), b = h('button', { type: 'button', role: 'radio', class: 'stn', style: `--i:${i}`, onclick: () => { if (run === r.id) return host.play(run); host.sfx('click'); pick(r.id); }, ondblclick: () => host.play(r.id) }, h('i', { class: 'st-dot' }), h('span', { class: 'st-name' }, r.name), m); return { r, b, m }; });
  // Orange line with 45 degree bends, one step down the hill per station. Free ride is a dashed branch: no score, no service pattern.
  let d = 'M0 0'; for (let i = 0; i < 3; i++) d += `L${i} ${i + .28}L${i + 1} ${i + .72}L${i + 1} ${i + 1}`;
  const map = h('div', { class: 'map', role: 'radiogroup', 'aria-label': 'Choose a run' }, rawSvg(`<path d="${d}" class="ml"/><path d="M3 3L3 3.280L4 3.720L4 4" class="ml dash"/>`, '0 0 4 4', 'map-line'), rows.map(x => x.b));
  map.querySelector('svg')!.setAttribute('preserveAspectRatio', 'none');
  const sky = choice('Time of day', [['dusk', 'Dusk'], ['bluebird', 'Bluebird'], ['night', 'Night snow']], () => eco.state.settings.time, v => { eco.state.settings.time = v; eco.save(); host.setTime(v); host.sfx('click'); });
  sky.el.classList.add('sky');
  const t = ticket('tk-ride'); t.stub.append(h('b', null, 'Ride')); t.stub.dataset.first = ''; t.stub.addEventListener('click', () => host.play(run));
  function pick(id: RunId) { run = id; refresh(); }
  function refresh() {
    const best = eco.state.best;
    for (const { r, b, m } of rows) { const on = r.id === run; b.setAttribute('aria-checked', String(on)); const g = best[r.id]?.medal ?? 'none'; fill(m, r.medals[2] ? medal(g) : null); b.setAttribute('aria-label', `${r.name}${g === 'none' ? '' : `, ${g} medal`}`); }
    const r = RUNS.find(x => x.id === run)!, b = best[run]; t.stub.setAttribute('aria-label', `Ride ${r.name}`);
    fill(t.main, h('h2', null, r.name), h('p', null, r.blurb), r.medals[2] ? h('div', { class: 'aims' }, (['bronze', 'silver', 'gold'] as const).map((m, i) => h('span', { class: (b?.score ?? 0) >= r.medals[i] ? 'got' : '' }, medal(m), fmt(r.medals[i]))), h('span', { class: 'best' }, b ? `Best ${fmt(b.score)}` : 'No score yet')) : h('div', { class: 'aims' }, h('span', { class: 'best' }, b ? `Best ${fmt(b.score)}` : 'No medals here. Just snow.')));
  }
  refresh();
  return { body: h('div', { class: 'pg pg-ride' }, map, sky.el), dock: t.el, mark: wordmark(true), show() { sky.sync(); refresh(); c.stage('full', null); }, refresh, run: () => run, pick };
}

// ------------------------------------------------------------------ Missions
export function missionsPage(c: Ctx): Page {
  const list = h('div', { class: 'flyers' }), body = h('div', { class: 'pg' }, h('h2', { class: 'opt' }, 'Missions'), h('p', { class: 'lede opt' }, 'Finish one and a new one goes up.'), list);
  const refresh = () => fill(list, c.host.economy.missions().map((m, i) => h('article', { class: 'flyer', 'data-i': i }, h('h3', null, m.text),
    h('div', { class: 'fl-bar', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': m.target, 'aria-valuenow': m.progress, 'aria-label': m.text }, h('i', { style: `transform:scaleX(${Math.min(1, m.progress / m.target)})` })),
    h('div', { class: 'fl-foot' }, h('span', null, m.target === 1 ? (m.done ? 'Done' : 'Not yet') : `${fmtN(m.progress)} of ${fmtN(m.target)}`), price(m.reward)))));
  return { body, refresh, show() { refresh(); c.stage('full', null); } };
}
const fmtN = (n: number) => Number.isInteger(n) ? fmt(n) : fmt(Math.floor(n)) + '.' + Math.round(n % 1 * 10);

// ------------------------------------------------------------------ Music
export const BUDS = '<path d="M12 78C12 40 40 62 52 40S66 14 84 14M150 78c0-38-28-16-40-38S96 14 78 14" fill="none" stroke="#f3f6f8" stroke-width="3.50" stroke-linecap="round"/><g fill="#f3f6f8"><path d="M4 76c0-9 6-14 13-13s11 8 9 15-7 9-11 9v12c0 3-7 3-7 0V86c-3-2-4-6-4-10z"/><path d="M158 76c0-9-6-14-13-13s-11 8-9 15 7 9 11 9v12c0 3 7 3 7 0V86c3-2 4-6 4-10z"/></g><g fill="#14171a"><circle cx="19" cy="73" r="4.50"/><circle cx="143" cy="73" r="4.50"/></g>';
export function musicPage(c: Ctx): Page {
  const { host } = c, eco = host.economy, tracks = CATALOG.filter(i => i.slot === 'track'), grid = h('div', { class: 'crates' });
  const v = (id: string) => tracks.find(x => x.id === id)?.visual as TrackVisual | undefined;
  const t = ticket('tk-music'); t.stub.append(icon('skip'), h('b', null, 'Next song')); t.stub.addEventListener('click', () => { host.skipTrack(); setTimeout(refresh, 60); });
  const shuffle = onoff('Shuffle', () => eco.state.settings.shuffle, x => { eco.state.settings.shuffle = x; eco.save(); host.sfx('click'); });
  const cells = tracks.map(it => {
    const tv = it.visual as TrackVisual, own = () => eco.owns(it.id);
    const play = h('button', { type: 'button', class: 'sleeve', onclick: () => { if (!own()) { host.sfx('back'); return c.go('packs'); } host.playTrack(it.id); refresh(); } });
    const mix = h('button', { type: 'button', role: 'switch', class: 'mix', onclick: () => { if (eco.state.playlist.includes(it.id) && eco.state.playlist.length === 1) { host.sfx('back'); return; } host.sfx('click'); eco.equip('track', it.id); refresh(); } });
    const el = h('article', { class: 'rec' }, play, h('div', { class: 'rec-t' }, h('b', null, it.name), h('span', null, tv.artist.split(',')[0])), mix); let was = '';
    return { el, sync() {
      const o = own(), on = host.nowPlaying() === it.id, inn = eco.state.playlist.includes(it.id), key = `${o}${on}${inn}`; if (key === was) return; was = key;
      el.classList.toggle('on', on); el.classList.toggle('no', !o); fill(play, h('i', { class: 'vinyl' }), thumb(it), h('span', { class: 'sl-ico' }, icon(o ? 'play' : 'lock')));
      play.setAttribute('aria-label', o ? `Play ${it.name}, ${tv.genre}, ${tv.bpm} beats a minute` : `${it.name}, locked. Find it in packs`);
      if (o) { mix.hidden = false; mix.setAttribute('aria-checked', String(inn)); mix.setAttribute('aria-label', `${it.name} in my mix`); fill(mix, h('i', null, inn ? icon('check') : null), inn ? 'In my mix' : 'Add to mix'); } else { mix.hidden = true; }
    } };
  });
  fill(grid, cells.map(x => x.el));
  const count = h('p', { class: 'lede' });
  function refresh() {
    for (const x of cells) x.sync(); const own = tracks.filter(x => eco.owns(x.id)).length; fill(count, `${own} of ${tracks.length} records found. ${plural(eco.state.playlist.length, 'song plays', 'songs play')} on your runs.`);
    const id = host.nowPlaying(), it = tracks.find(x => x.id === id), tv = id ? v(id) : undefined;
    fill(t.main, h('div', { class: 'np' }, rawSvg(BUDS.replace(/#f3f6f8/g, '#17191c').replace('#14171a', '#f6f3ea'), '0 0 162 104', 'buds'), h('div', null, h('h2', null, it?.name ?? 'Nothing playing'), h('p', null, tv ? `${tv.artist}. ${tv.genre[0].toUpperCase() + tv.genre.slice(1)}, ${tv.bpm} bpm.` : 'Pick a record to put it on.')))); shuffle.sync();
  }
  return { body: h('div', { class: 'pg' }, h('div', { class: 'pg-top' }, h('h2', null, 'Music'), shuffle.el), count, grid), dock: t.el, refresh, tick: refresh, show() { refresh(); c.stage('head', null); } };
}

// ------------------------------------------------------------------ Settings
export const KEYS: [string, string][] = [['A D or arrows', 'Steer. Spin in the air'], ['W', 'Tuck. Front flip in the air'], ['S', 'Brake. Backflip in the air'], ['Space', 'Hold to crouch, let go to ollie'], ['E or J', 'Grab. Add a direction for a different one'], ['Shift', 'Butter and slide'], ['R', 'Restart'], ['Esc or P', 'Pause'], ['M', 'Next song']];
const PAD: [string, string][] = [['Stick', 'Steer, spin and flip'], ['A', 'Jump'], ['X', 'Grab'], ['B', 'Butter'], ['Start', 'Pause']];
const TOUCH: [string, string][] = [['Left thumb', 'Steer, spin and flip'], ['Jump', 'Hold to crouch, let go to ollie'], ['Grab', 'Hold in the air, with a direction. Butters on the snow']];
export const keyTable = (rows: [string, string][]) => h('dl', { class: 'keys' }, rows.flatMap(([k, v]) => [h('dt', null, k), h('dd', null, v)]));
export function volumes(c: Ctx): HTMLElement[] {
  const s = c.host.economy.state.settings, push = () => c.host.setVolumes(s.music, s.sfx), done = () => { c.host.economy.save(); };
  return [slider('Music', () => s.music, v => { s.music = v; push(); }, done), slider('Sounds', () => s.sfx, v => { s.sfx = v; push(); }, () => { done(); c.host.sfx('coin'); })];
}
export function settingsPage(c: Ctx, controls: () => 'touch' | 'keys'): Page {
  const { host } = c, eco = host.economy, body = h('div', { class: 'pg pg-set' });
  function build() {
    const q = choice('Picture quality', [['auto', 'Auto'], ['high', 'High'], ['medium', 'Medium'], ['low', 'Low']], () => eco.state.settings.quality, v => { eco.state.settings.quality = v; eco.save(); host.setQuality(v); host.sfx('click'); });
    const code = h('textarea', { readonly: true, rows: 3, 'aria-label': 'Your save code', spellcheck: 'false' }); code.value = eco.exportCode(); code.addEventListener('focus', () => code.select());
    const said = h('p', { class: 'note', role: 'status' }), copy = h('button', { type: 'button', class: 'btn', onclick: async () => {
      code.value = eco.exportCode(); let ok = false; try { await navigator.clipboard.writeText(code.value); ok = true; } catch { code.focus(); code.select(); try { ok = document.execCommand('copy'); } catch { ok = false; } }
      host.sfx('click'); said.textContent = ok ? 'Copied. Keep it somewhere safe.' : 'The code is selected. Copy it from the box.'; } }, 'Copy code');
    const paste = h('textarea', { rows: 3, 'aria-label': 'Paste a save code', placeholder: 'Paste a save code here', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off' });
    const load = h('button', { type: 'button', class: 'btn', onclick: () => { if (!paste.value.trim()) { said.textContent = 'Paste a code into the second box first.'; paste.focus(); return; }
      if (eco.importCode(paste.value)) { host.sfx('cash'); const s = eco.state.settings; host.setTime(s.time); host.setQuality(s.quality); host.setVolumes(s.music, s.sfx); build(); body.querySelector<HTMLElement>('.note')!.textContent = 'Loaded. Everything is back in your locker.'; } else { host.sfx('back'); said.textContent = 'That code did not match. Copy the whole thing, starting with SHRED1.'; } } }, 'Load code');
    const first: 'touch' | 'keys' = controls(), sets = [h('div', null, h('h3', null, 'Keyboard'), keyTable(KEYS)), h('div', null, h('h3', null, 'Gamepad'), keyTable(PAD)), h('div', null, h('h3', null, 'Touch'), keyTable(TOUCH))]; if (first === 'touch') sets.unshift(sets.pop()!);
    fill(body, h('h2', null, 'Sound'), volumes(c), h('h2', null, 'Picture'), q.el, h('h2', null, 'Controls'), h('div', { class: 'ctl' }, sets),
      h('h2', null, 'Save code'), h('p', { class: 'lede' }, 'Your coins and gear live in this browser. Take them to another one with this code. Loading a code replaces what is here.'), h('div', { class: 'code' }, code, copy, paste, load), said,
      h('h2', null, 'Credits'), h('p', { class: 'lede' }, 'A fan-made game about a real street. Not affiliated with the businesses or agencies named in it. Coins come from riding and cannot be bought.'),
      h('p', { class: 'lede' }, 'Built with Three.js, MIT license. Map data © OpenStreetMap contributors, available under the Open Database License (ODbL).'));
  }
  return { body, show() { build(); c.stage('hill', null); }, refresh() { } };
}

