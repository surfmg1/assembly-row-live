// Settings: one subject at a time, so nothing needs scrolling from the couch.
import { fill, h, rawSvg } from './ui-dom';
import { choice, onoff, type Ctx, type Page } from './ui-kit';
import { glyph, padPicture } from './ui-glyph';
import { volumes } from './ui-tabs';

export const KEYS: [string, string][] = [['A D or arrows', 'Steer. Spin in the air'], ['W and S', 'Tuck and brake. Flips in the air'], ['Space', 'Hold to crouch, let go to jump'], ['E, then a direction', 'Grab'], ['I J K L or numpad', 'Grabs in eight directions'], ['Z and C', 'Cork left and right in the air'], ['Shift', 'Butter. Switch-up on a rail'], ['R', 'Restart'], ['V', 'Change camera'], ['M', 'Next song'], ['H', 'Hide the display'], ['F', 'Full screen'], ['Esc or P', 'Pause']];
const TOUCH: [string, string][] = [['Left thumb', 'Steer, spin and flip'], ['Jump', 'Hold to crouch, let go to jump'], ['Grab', 'Hold in the air, with a direction. Butters on the snow']];
export const keyTable = (rows: [string, string][]) => h('dl', { class: 'keys' }, rows.flatMap(([k, v]) => [h('dt', null, k), h('dd', null, v)]));
type Sec = 'play' | 'pad' | 'keys' | 'monitor' | 'save' | 'credits';
const SECS: [Sec, string][] = [['play', 'Sound and picture'], ['pad', 'Controller'], ['keys', 'Keyboard'], ['monitor', 'Play on a monitor'], ['save', 'Save code'], ['credits', 'Credits']];
const RIG = '<g fill="none" stroke="#f3f6f8" stroke-width="3" stroke-linejoin="round"><path d="M30 34h96v62H30z" fill="#0c0e10"/><path d="M14 96h128l-8 10H22z" fill="#2b3238"/><path d="M232 10h190v110H232z" fill="#0c0e10"/><path d="M312 120l-6 20h42l-6-20M292 140h70" /></g><path d="M126 102c50 34 60 26 80 10s30-40 60-34" fill="none" stroke="#ed8b00" stroke-width="4"/><path d="M234 100l44-40 24 20 32-44 86 76v7H234z" fill="#2070d8"/><path d="M334 36l-13 18 12 6 8-5 13 7z" fill="#fff"/><path d="M38 90l22-24 12 10 16-20 32 34z" fill="#2070d8"/><path d="M470 84c10-7 22-5 28-1h22c6-4 18-6 28 1 12 9 18 42 12 52-6 8-18-2-24-14h-54c-6 12-18 22-24 14-6-10 0-43 12-52z" fill="#f3f6f8"/><path d="M494 85l4 20h22l4-20z" fill="#cfd6dc"/><circle cx="493" cy="113" r="6" fill="#15181b"/><circle cx="525" cy="113" r="6" fill="#15181b"/><path d="M448 62c-8 8-8 22-2 32M438 54c-13 13-13 34-3 48" fill="none" stroke="#ed8b00" stroke-width="3" stroke-linecap="round"/>';

export function settingsPage(c: Ctx, controls: () => 'touch' | 'keys'): Page & { section(s: Sec): void } {
  const { host } = c, eco = host.economy, main = h('div', { class: 'set-main' }), rail = h('div', { class: 'rail', role: 'tablist', 'aria-label': 'Settings' }); let sec: Sec = 'play';
  const btns = SECS.map(([id, name]) => { const b = h('button', { type: 'button', role: 'tab', onclick: () => { host.sfx('click'); section(id); } }, name); b.addEventListener('focus', () => { if (sec !== id && b.closest('.by-key')) section(id); }); rail.append(b); return b; });
  const full = () => h('button', { type: 'button', class: 'btn big', 'data-mouse': 'Your browser wants a key for this one. Press F on the keyboard.', onclick: () => { host.sfx('click'); host.fullscreen(); } }, 'Full screen', h('kbd', null, 'F'));
  const PAGES: Record<Sec, () => (Node | null)[]> = {
    play() {
      const q = choice('Picture quality', [['auto', 'Auto'], ['high', 'High'], ['medium', 'Medium'], ['low', 'Low']], () => eco.state.settings.quality, v => { eco.state.settings.quality = v; eco.save(); host.setQuality(v); host.sfx('click'); });
      const rum = onoff('Controller vibration', () => host.pad.rumbleOn(), v => { host.pad.setRumble(v); host.sfx('click'); if (v) host.pad.rumble(.5, .7, 220); });
      return [h('h2', null, 'Sound'), ...volumes(c), h('h2', null, 'Picture'), q.el, h('p', { class: 'lede' }, 'Auto keeps the game smooth. If it stutters on a 4K monitor, try Medium.'), h('div', { class: 'set-row' }, full(), rum.el)];
    },
    pad: () => [h('h2', null, 'Controller'), h('p', { class: 'lede' }, host.pad.connected() ? `${host.pad.kind() === 'ps' ? 'Your PlayStation controller' : 'Your controller'} is connected.` : 'No controller connected yet. Pair one, then press any button on it.'), padPicture()],
    keys: () => controls() === 'touch' ? [h('h2', null, 'Touch'), keyTable(TOUCH), h('h2', null, 'Keyboard'), keyTable(KEYS)] : [h('h2', null, 'Keyboard'), keyTable(KEYS), h('h2', null, 'Touch screen'), keyTable(TOUCH)],
    monitor: () => [h('h2', null, 'Play on a monitor'), rawSvg(RIG, '0 0 580 150', 'rig'), h('ol', { class: 'steps' }, [
      ['Plug the monitor in.', 'On a MacBook Neo use the left USB-C port. It runs one monitor, up to 4K at 60 Hz.'], ['Move this window onto the monitor.', 'Drag it across, then press F for full screen.'],
      ['Pair the controller.', 'Hold Create and PS until the light bar flashes, then pick it in System Settings, Bluetooth.'], ['Press any button.', 'The browser only sees a controller once you have pressed something on it.']].map(([a, b]) => h('li', null, h('b', null, a), h('span', null, b)))), h('div', { class: 'set-row' }, full())],
    save() {
      const code = h('textarea', { readonly: true, rows: 3, 'aria-label': 'Your save code', spellcheck: 'false' }); code.value = eco.exportCode(); code.addEventListener('focus', () => code.select());
      const said = h('p', { class: 'note', role: 'status' }), copy = h('button', { type: 'button', class: 'btn', onclick: async () => {
        code.value = eco.exportCode(); let ok = false; try { await navigator.clipboard.writeText(code.value); ok = true; } catch { code.focus(); code.select(); try { ok = document.execCommand('copy'); } catch { ok = false; } }
        host.sfx('click'); said.textContent = ok ? 'Copied. Keep it somewhere safe.' : 'The code is selected. Copy it from the box.'; } }, 'Copy code');
      const paste = h('textarea', { rows: 3, 'aria-label': 'Paste a save code', placeholder: 'Paste a save code here', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off' });
      const load = h('button', { type: 'button', class: 'btn', onclick: () => { if (!paste.value.trim()) { said.textContent = 'Paste a code into the second box first.'; paste.focus(); return; }
        if (eco.importCode(paste.value)) { host.sfx('cash'); const s = eco.state.settings; host.setTime(s.time); host.setQuality(s.quality); host.setVolumes(s.music, s.sfx); section('save'); main.querySelector<HTMLElement>('.note')!.textContent = 'Loaded. Everything is back in your locker.'; } else { host.sfx('back'); said.textContent = 'That code did not match. Copy the whole thing, starting with SHRED1.'; } } }, 'Load code');
      return [h('h2', null, 'Save code'), h('p', { class: 'lede' }, 'Your coins, gear and scores live in this browser. Take them to another one with this code. Loading a code replaces what is here. Your own songs do not travel with it.'), h('div', { class: 'code' }, code, copy, paste, load), said];
    },
    credits: () => [h('h2', null, 'Credits'), ...['A fan-made game. Ten of the places are real, and none of the resorts, parks, businesses or agencies named here have anything to do with it. Coins come from riding and cannot be bought.', 'Built with Three.js, MIT license.', 'Map data © OpenStreetMap contributors, available under the Open Database License (ODbL).', 'People made with MakeHuman, whose base mesh and characters are CC0.', 'Lettering: Overpass and Sofia Sans, SIL Open Font License.', 'Please do not try most of this outside.'].map(t => h('p', { class: 'lede cr' }, t))],
  };
  function section(s: Sec) { sec = s; main.dataset.sec = s; btns.forEach((b, i) => b.setAttribute('aria-selected', String(SECS[i][0] === s))); fill(main, PAGES[s]()); main.scrollTop = 0; }
  void glyph;
  return { body: h('div', { class: 'pg pg-set' }, rail, main), section, show() { section(sec); c.stage('hill', null); }, refresh() { }, tick() { if (sec === 'pad') { const t = main.querySelector('.lede'), on = host.pad.connected(); if (t && t.textContent!.startsWith('No') === on) section('pad'); } } };
}
