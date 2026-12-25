// Small DOM helpers for the interface. Every string reaches the page as a text node, never as markup.
import type { Rarity, Slot } from './types';

type Child = Node | string | number | null | undefined | false;
export type Props = Record<string, unknown> & { class?: string; style?: string };

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props?: Props | null, ...kids: (Child | Child[])[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (props) for (const k in props) {
    const v = props[k];
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') el.className = String(v);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v as EventListener);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  add(el, kids);
  return el;
}
export function add(el: Element, kids: (Child | Child[])[]): void {
  for (const c of kids) {
    if (Array.isArray(c)) add(el, c);
    else if (c instanceof Node) el.appendChild(c);
    else if (c !== null && c !== undefined && c !== false) el.appendChild(document.createTextNode(String(c)));
  }
}
export const fill = (el: Element, ...kids: (Child | Child[])[]) => { el.textContent = ''; add(el, kids); };
/** Fixed, trusted markup only (icons below). */
const svg = (inner: string, box = '0 0 24 24', cls = 'ico') => { const t = document.createElement('template'); t.innerHTML = `<svg class="${cls}" viewBox="${box}" aria-hidden="true" focusable="false">${inner}</svg>`; return t.content.firstChild as SVGElement; };
export const rawSvg = svg;

const ICONS = {
  pause: '<path d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z" fill="currentColor"/>',
  play: '<path d="M8 4.8v14.4L19.5 12z" fill="currentColor"/>',
  skip: '<path d="M5 5v14l9.5-7zM16 5h3v14h-3z" fill="currentColor"/>',
  lock: '<path d="M6 10.5h12V20H6z" fill="currentColor"/><path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3" fill="none" stroke="currentColor" stroke-width="2.2"/>',
  check: '<path d="M5 12.500l4.5 4.500L19 7.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="square"/>',
  flag: '<path d="M6 21.500V3.500h13l-3.500 4.500 3.500 4.500H6" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linejoin="round" stroke-linecap="round"/>',
  shuffle: '<path d="M3 7h4l9 10h4M3 17h4l2.5-2.800M13 9.600L16 7h4M18 4l3 3-3 3M18 14l3 3-3 3" fill="none" stroke="currentColor" stroke-width="2"/>',
  back: '<path d="M14.5 5L7.5 12l7 7" fill="none" stroke="currentColor" stroke-width="2.6"/>',
  buds: '<path d="M7.2 4.200a3.2 3.2 0 1 0 1.9 5.800v3.200M16.8 4.200a3.2 3.2 0 1 1-1.9 5.800v3.2" fill="currentColor"/><path d="M8.1 12v3.600c0 3.2 3.9 1.8 3.9 5.4 0-3.6 3.9-2.2 3.9-5.400V12" fill="none" stroke="currentColor" stroke-width="1.7"/>',
};
export const icon = (n: keyof typeof ICONS) => svg(ICONS[n]);

export const fmt = (n: number) => { let s = String(Math.abs(Math.round(n))), o = ''; while (s.length > 3) { o = ',' + s.slice(-3) + o; s = s.slice(0, -3); } return (n < -0.5 ? '-' : '') + s + o; };
export const clock = (t: number) => { const s = Math.max(0, Math.floor(t)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
export const plural = (n: number, one: string, many = one + 's') => `${fmt(n)} ${n === 1 ? one : many}`;
export const still = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Rarities use the trail signs every rider already knows, so they read without colour. */
export const RARITY: Record<Rarity, { name: string; sign: string; color: string }> = {
  common: { name: 'Common', sign: 'Green circle', color: '#3fb56b' }, rare: { name: 'Rare', sign: 'Blue square', color: '#2f86ff' },
  epic: { name: 'Epic', sign: 'Black diamond', color: '#ff4f6a' }, legendary: { name: 'Legendary', sign: 'Double black', color: '#ffc42e' },
};
export const RARITIES: Rarity[] = ['common', 'rare', 'epic', 'legendary'];
export const trailSign = (r: Rarity) => {
  const c = RARITY[r].color;
  return r === 'legendary' ? svg(`<g fill="#0d0f11" stroke="${c}" stroke-width="2"><path d="M9 3l7.5 9L9 21 1.5 12z"/><path d="M23 3l7.5 9L23 21l-7.5-9z"/></g>`, '0 0 32 24', 'sign wide')
    : svg(r === 'common' ? `<circle cx="12" cy="12" r="8.5" fill="${c}" stroke="#fff" stroke-width="1.5"/>` : r === 'rare' ? `<path d="M4 4h16v16H4z" fill="${c}" stroke="#fff" stroke-width="1.5"/>`
      : `<path d="M12 2l9 10-9 10L3 12z" fill="#0d0f11" stroke="${c}" stroke-width="2"/>`, '0 0 24 24', 'sign');
};
export const rarityTag = (r: Rarity) => h('span', { class: 'rar', 'data-r': r }, trailSign(r), RARITY[r].name);
export const coin = () => svg('<circle cx="12" cy="12" r="11" fill="#c98a1b"/><circle cx="12" cy="12" r="9.3" fill="#ffcf5c"/><circle cx="12" cy="12" r="7.4" fill="none" stroke="#a86d10" stroke-width="1"/><path d="M6.8 14.500l3.3-5 2.2 3.2 1.5-2 3.4 3.800z" fill="#8a560a"/>', '0 0 24 24', 'coin');
export const price = (n: number | string) => h('span', { class: 'price' }, coin(), typeof n === 'number' ? fmt(n) : n);

export const SLOTS: { slot: Slot; name: string; one: string; view: 'full' | 'body' | 'head' | 'board' }[] = [
  { slot: 'character', name: 'Rider', one: 'rider', view: 'full' }, { slot: 'jacket', name: 'Jacket', one: 'jacket', view: 'body' }, { slot: 'pants', name: 'Pants', one: 'pair of pants', view: 'body' },
  { slot: 'headwear', name: 'Head', one: 'hat', view: 'head' }, { slot: 'goggles', name: 'Goggles', one: 'pair of goggles', view: 'head' }, { slot: 'board', name: 'Board', one: 'board', view: 'board' },
  { slot: 'sticker', name: 'Stickers', one: 'sticker', view: 'board' }, { slot: 'trail', name: 'Trail', one: 'trail', view: 'full' },
];
export const slotName = (s: Slot) => s === 'track' ? 'Song' : s === 'sticker' ? 'Sticker' : SLOTS.find(x => x.slot === s)?.name ?? s;
