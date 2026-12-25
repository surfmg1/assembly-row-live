// Pieces shared by the menu tabs: the shared context, the paper ticket, the wordmark, sliders and switches.
import type { Look } from './types';
import type { UiHost } from './ui-types';
import { h } from './ui-dom';

export type Tab = 'ride' | 'locker' | 'packs' | 'missions' | 'music' | 'settings';
export type View = 'full' | 'body' | 'head' | 'board' | 'hill';
export interface Ctx {
  host: UiHost;
  /** Ask the game to frame the rider in the clear part of the screen. Remembered, and sent again after a resize. */
  stage(view: View, look: Look | null): void;
  go(tab: Tab, focus?: boolean): void;
  openPack(id: string): void;
  /** One line at the top of the screen for a few seconds. */
  notice(text: string): void;
}
/** One tab: `body` is the enamel board, `dock` the paper ticket beside the rider, `hero` anything shown on the stage itself. */
export interface Page { body: HTMLElement; dock?: HTMLElement; hero?: HTMLElement; show?(): void; hide?(): void; refresh?(): void; tick?(): void }

/** Lift ticket: paper on the left says what is selected, the tear-off stub on the right does it. */
export function ticket(cls = ''): { el: HTMLElement; main: HTMLElement; stub: HTMLButtonElement } {
  const main = h('div', { class: 'tk-main' }), stub = h('button', { class: 'tk-stub', type: 'button' });
  return { el: h('div', { class: 'tk ' + cls }, main, stub), main, stub };
}
export function wordmark(big = false): HTMLElement {
  const word = (c: string) => h('span', { class: c, 'aria-hidden': 'true' }, 'SHRED');
  return h(big ? 'h1' : 'div', { class: 'mark', 'aria-label': 'Assembly Row Shred' }, h('span', { class: 'mk-row', 'aria-hidden': 'true' }, 'ASSEMBLY ROW'), h('span', { class: 'mk-shred', 'aria-hidden': 'true' }, word('up'), word('dn'), h('i', { class: 'mk-line' })));
}
export function slider(label: string, get: () => number, set: (v: number) => void, done?: () => void): HTMLElement {
  const out = h('output', null, String(Math.round(get() * 100)));
  const inp = h('input', { type: 'range', min: 0, max: 100, step: 5, 'aria-label': label }); inp.value = String(Math.round(get() * 100));
  const paint = () => { inp.style.setProperty('--v', inp.value + '%'); out.textContent = inp.value; }; paint();
  inp.addEventListener('input', () => { paint(); set(+inp.value / 100); }); inp.addEventListener('change', () => done?.());
  return h('label', { class: 'sl' }, h('span', null, label), inp, out);
}
export function choice<T extends string>(label: string, opts: [T, string][], get: () => T, set: (v: T) => void): { el: HTMLElement; sync(): void } {
  const bs = opts.map(([v, t]) => h('button', { type: 'button', role: 'radio', class: 'ch', 'data-v': v, onclick: () => { set(v); sync(); } }, t));
  const sync = () => { const c = get(); bs.forEach((b, i) => b.setAttribute('aria-checked', String(opts[i][0] === c))); }; sync();
  return { el: h('div', { class: 'chs', role: 'radiogroup', 'aria-label': label }, bs), sync };
}
export const onoff = (label: string, get: () => boolean, set: (v: boolean) => void): { el: HTMLButtonElement; sync(): void } => {
  const b = h('button', { type: 'button', role: 'switch', class: 'sw' }, h('i'), label); const sync = () => b.setAttribute('aria-checked', String(get())); sync();
  b.addEventListener('click', () => { set(!get()); sync(); }); return { el: b, sync };
};
