// Missions tab, the earbuds drawing and the volume sliders.
import { fill, fmt, h, price } from './ui-dom';
import { slider, type Ctx, type Page } from './ui-kit';

export function missionsPage(c: Ctx): Page {
  const list = h('div', { class: 'flyers' }), body = h('div', { class: 'pg' }, h('h2', { class: 'opt' }, 'Missions'), h('p', { class: 'lede opt' }, 'Finish one and a new one goes up.'), list);
  const refresh = () => fill(list, c.host.economy.missions().map((m, i) => h('article', { class: 'flyer', 'data-i': i }, h('h3', null, m.text),
    h('div', { class: 'fl-bar', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': m.target, 'aria-valuenow': m.progress, 'aria-label': m.text }, h('i', { style: `transform:scaleX(${Math.min(1, m.progress / m.target)})` })),
    h('div', { class: 'fl-foot' }, h('span', null, m.target === 1 ? (m.done ? 'Done' : 'Not yet') : `${fmtN(m.progress)} of ${fmtN(m.target)}`), price(m.reward)))));
  return { body, refresh, show() { refresh(); c.stage('full', null); } };
}
const fmtN = (n: number) => Number.isInteger(n) ? fmt(n) : fmt(Math.floor(n)) + '.' + Math.round(n % 1 * 10);

export const BUDS = '<path d="M12 78C12 40 40 62 52 40S66 14 84 14M150 78c0-38-28-16-40-38S96 14 78 14" fill="none" stroke="#f3f6f8" stroke-width="3.50" stroke-linecap="round"/><g fill="#f3f6f8"><path d="M4 76c0-9 6-14 13-13s11 8 9 15-7 9-11 9v12c0 3-7 3-7 0V86c-3-2-4-6-4-10z"/><path d="M158 76c0-9-6-14-13-13s-11 8-9 15 7 9 11 9v12c0 3 7 3 7 0V86c3-2 4-6 4-10z"/></g><g fill="#14171a"><circle cx="19" cy="73" r="4.50"/><circle cx="143" cy="73" r="4.50"/></g>';
export function volumes(c: Ctx): HTMLElement[] {
  const s = c.host.economy.state.settings, push = () => c.host.setVolumes(s.music, s.sfx), done = () => { c.host.economy.save(); };
  return [slider('Music', () => s.music, v => { s.music = v; push(); }, done), slider('Sounds', () => s.sfx, v => { s.sfx = v; push(); }, () => { done(); c.host.sfx('coin'); })];
}
