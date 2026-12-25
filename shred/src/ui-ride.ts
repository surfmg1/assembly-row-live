// Ride: a wall of travel posters. The chosen one opens like a folder: poster on the left, lift ticket on the right.
import type { Grade, LevelId } from './level-types';
import type { LevelInfo, RunId } from './ui-types';
import { LEVELS, levelOf, runInfo } from './ui-types';
import type { TimeOfDay } from './types';
import { paintPoster, posterLife, releaseInk } from './posters';
import { fill, fmt, h, icon, rawSvg, still } from './ui-dom';
import { medal } from './ui-art';
import { glyph } from './ui-glyph';
import type { Dir } from './ui-nav';
import { choice, wordmark, type Ctx, type Page } from './ui-kit';
import { way } from './ui-record';

export const GRADE: Record<Grade, { name: string; says: string }> = { green: { name: 'Green circle', says: 'Everyone gets down' }, blue: { name: 'Blue square', says: 'Most people get down' }, black: { name: 'Black diamond', says: 'Falls hurt here' }, double: { name: 'Double black', says: 'Few get to the bottom' }, triple: { name: 'Triple black', says: 'Almost nobody gets down' } };
const DIA = (x: number, c: string) => `<path d="M${x} 2.500l8.500 10.500L${x} 23.500L${x - 8.5} 13z" fill="${c}" stroke="#fff" stroke-width="1.700"/>`;
export const gradeSign = (g: Grade) => rawSvg(g === 'green' ? '<circle cx="13" cy="13" r="10" fill="#2f9e58" stroke="#fff" stroke-width="1.700"/>' : g === 'blue' ? '<path d="M3.500 3.500h19v19h-19z" fill="#2070d8" stroke="#fff" stroke-width="1.700"/>' : g === 'black' ? DIA(13, '#101215') : g === 'double' ? DIA(11, '#101215') + DIA(28, '#101215') : DIA(11, '#d42a2a') + DIA(28, '#d42a2a') + DIA(45, '#d42a2a'), `0 0 ${g === 'double' ? 39 : g === 'triple' ? 56 : 26} 26`, 'grade ' + g);
export const warnSign = () => rawSvg('<path d="M12 1.500L23.500 21.500H.5z" fill="#17191c"/><path d="M12 8v7.200" stroke="#ffd23f" stroke-width="2.700"/><circle cx="12" cy="18.200" r="1.600" fill="#ffd23f"/>', '0 0 24 23', 'ico');
const N = LEVELS.length, mod = (a: number) => ((a % N) + N) % N;
/** Has any run here been ridden to the bottom? */
export const downAt = (l: LevelInfo) => l.runs.some(r => way(r.id).down);

export function ridePage(c: Ctx): Page & { run(): RunId; mark: HTMLElement; steer(d: Dir): boolean; surprise(): void; nextTime(): void; forget(): void } {
  const { host } = c, eco = host.economy; let at = 0, run: RunId = LEVELS[0].runs[0].id; const lastRun: Partial<Record<LevelId, RunId>> = {};
  const wall = h('div', { class: 'wall' }), car = h('div', { class: 'car' }), life = h('canvas', { class: 'po-life', 'aria-hidden': 'true' });
  const cards = LEVELS.map((l, i) => { const cv = h('canvas', { 'aria-hidden': 'true' }), tag = h('span', { class: 'po-tag', hidden: true }, icon('check'), 'Made it down'), el = h('button', { type: 'button', class: 'po', tabindex: '-1', 'aria-label': l.name, style: `--a:${l.colors[0]};--b:${l.colors[1]}`, onclick: () => { if (dragged) return; if (i === at) { host.play(run); return; } host.sfx('click'); show(i); } }, cv, tag); return { l, el, cv, tag, size: 0, d: 99 }; });
  const info = h('div', { class: 'info' }); car.append(...cards.map(x => x.el), info);
  const marks = LEVELS.map((l, i) => h('button', { type: 'button', class: 'mk', 'aria-label': `${l.name}, ${GRADE[l.grade].name}`, onclick: () => { if (i !== at) { host.sfx('click'); show(i); } } }, gradeSign(l.grade)));
  const sky = choice<TimeOfDay>('Time of day', [['bluebird', 'Bluebird'], ['dusk', 'Dusk'], ['night', 'Night']], () => eco.state.settings.time, v => { eco.state.settings.time = v; eco.save(); host.setTime(v); host.sfx('click'); }); sky.el.classList.add('sky'); 
  const lucky = h('button', { type: 'button', class: 'btn big lucky', onclick: () => surprise() }, glyph('triangle', true), 'Surprise me'), foot = h('div', { class: 'foot' }, h('div', { class: 'sky-box' }, glyph('square', true), sky.el), h('div', { class: 'trail', role: 'group', 'aria-label': 'Places, easiest first' }, h('i', { class: 'trail-line' }), marks), lucky);

  // ---- the ticket
  const stub = h('button', { type: 'button', class: 'in-ride', 'data-first': '', onclick: () => host.play(run) }, h('b', null, 'Ride'), glyph('cross', true));
  function ticket(focusRun = false) {
    const l = LEVELS[at], r = runInfo(run), w = way(run), best = eco.state.best[run], many = l.runs.length > 1, hadFocus = document.activeElement === stub;
    const rows = l.runs.map(x => { const m = eco.state.best[x.id]?.medal ?? 'none'; return h('button', { type: 'button', role: 'radio', class: 'rn', 'aria-checked': String(x.id === run), 'data-run': x.id, onclick: () => { if (x.id === run) host.play(run); else { host.sfx('click'); pick(x.id); } } }, h('i'), h('b', null, x.name), way(x.id).down && x.medals[2] ? icon('check') : null, x.medals[2] ? medal(m) : null); });
    const got = best?.score ?? 0, aims = r.medals[2] ? h('div', { class: 'aims' }, (['bronze', 'silver', 'gold'] as const).map((m, i) => h('span', { class: got >= r.medals[i] ? 'won' : '' }, medal(m), fmt(r.medals[i]), got >= r.medals[i] ? icon('check') : null))) : null;
    const pct = Math.round(w.pct * 100), reach = !r.medals[2] ? null : h('div', { class: 'reach' }, h('div', { class: 'reach-bar' }, h('i', { style: `transform:scaleX(${w.pct})` })), h('span', null, w.down ? 'You made it to the bottom.' : pct ? `Best try: ${pct}% of the way down.` : 'Not ridden yet.'));
    fill(info, h('div', { class: 'in-top' }, gradeSign(l.grade), h('div', null, h('b', null, GRADE[l.grade].name), h('span', null, GRADE[l.grade].says)), h('div', { class: 'in-best' }, h('span', null, 'Best score'), h('b', null, best ? fmt(best.score) : 'None yet'))),
      h('div', { class: 'in-mid' }, many ? h('div', { class: 'rns', role: 'radiogroup', 'aria-label': `Runs at ${l.name}` }, rows) : [h('h2', null, r.name), h('p', null, l.blurb)], h('p', null, r.blurb), h('p', { class: 'in-goal' }, icon('flag'), r.goal)),
      h('p', { class: 'danger' }, warnSign(), h('span', null, l.danger)), aims, reach, stub);
    stub.setAttribute('aria-label', `Ride ${r.name}, ${l.name}`);
    if (focusRun) info.querySelector<HTMLElement>(`[data-run="${run}"]`)?.focus({ preventScroll: true }); else if (hadFocus) stub.focus({ preventScroll: true });
  }
  function pick(id: RunId) { run = id; lastRun[LEVELS[at].id] = id; ticket(info.contains(document.activeElement) && document.activeElement !== stub); }

  // ---- layout: chosen poster and its ticket in the middle, the others hanging on both sides
  let W = 0, HH = 0, u = 1;
  function place(quick = false) {
    const s = getComputedStyle(car); W = car.clientWidth; HH = car.clientHeight; if (W < 10 || HH < 10) return; u = parseFloat(getComputedStyle(stub).getPropertyValue('min-height')) / 64 || 1; const stack = s.getPropertyValue('--stack').trim() === '1', gap = 22 * u, small = .84;
    const ph = stack ? Math.min(HH, W * .66 * 1.5) : HH, pw = ph * 2 / 3, iw = stack ? 0 : info.offsetWidth, x0 = Math.round((W - pw - iw) / 2); if (!stack) info.style.transform = `translate3d(${x0 + pw}px,0,0)`; else info.style.transform = '';
    cards.forEach((q, i) => { let d = mod(i - at); if (d > N / 2) d -= N; const jump = Math.abs(d - q.d) > 1 && q.d !== 99 && Math.abs(d) + Math.abs(q.d) > N / 2 + 1, sc = d ? small : 1, x = d === 0 ? x0 : d > 0 ? x0 + pw + iw + gap + (d - 1) * (pw * small + gap) : x0 - gap - pw * small + (d + 1) * (pw * small + gap), seen = x < W + 60 * u && x + pw * sc > -60 * u;
      q.el.classList.toggle('jump', quick || jump || q.d === 99); q.d = d; q.el.style.width = pw + 'px'; q.el.style.height = ph + 'px'; q.el.style.transform = `translate3d(${x.toFixed(1)}px,${(ph * (1 - sc) / 2).toFixed(1)}px,0) scale(${sc})`; q.el.classList.toggle('on', d === 0); q.el.style.visibility = seen ? '' : 'hidden'; q.el.style.zIndex = String(20 - Math.abs(d)); });
    want(ph);
  }
  // ---- painting: nearest first, one poster a frame
  let queue: number[] = [], busy = 0, tall = 0;
  function want(ph: number) { tall = Math.min(1320, Math.round(ph * Math.min(2, devicePixelRatio || 1))); queue = cards.map((q, i) => i).filter(i => cards[i].size < tall * .8 || cards[i].size > tall * 2).sort((a, b) => Math.abs(cards[a].d) - Math.abs(cards[b].d)); if (queue.length && !busy) busy = requestAnimationFrame(work); }
  function work() { busy = 0; const i = queue.shift(); if (i === undefined) return; const q = cards[i], hh = tall, w = Math.round(hh * 2 / 3); q.cv.width = w; q.cv.height = hh; try { paintPoster(q.cv.getContext('2d')!, w, hh, q.l.id); } catch (e) { console.warn('poster', q.l.id, e); } q.size = hh; q.el.classList.add('ready'); if (queue.length) busy = requestAnimationFrame(() => { busy = window.setTimeout(work, Math.abs(cards[queue[0]].d) > 2 ? 60 : 0); }); else releaseInk(); }
  // ---- the chosen poster is alive: snow falls in it
  let on = false, lifeT = 0; const beat = () => { clearTimeout(lifeT); if (!on || still()) return; if (!document.hidden && !dragging) { const cv = cards[at].cv; if (life.width !== Math.round(cv.width * .7)) { life.width = Math.round(cv.width * .7); life.height = Math.round(cv.height * .7); } if (cards[at].size) posterLife(life.getContext('2d')!, life.width, life.height, LEVELS[at].id, performance.now() / 1000); } lifeT = window.setTimeout(beat, 50); };

  function show(i: number, quick = false) {
    at = mod(i); const l = LEVELS[at]; run = lastRun[l.id] ?? l.runs[0].id; wall.style.setProperty('--a', l.colors[0]); wall.style.setProperty('--b', l.colors[2]); life.getContext('2d')!.clearRect(0, 0, life.width, life.height); cards[at].el.append(life);
    ticket(); if (!quick && !still()) info.animate([{ opacity: 0 }, { opacity: 0, offset: .3 }, { opacity: 1 }], { duration: 300 }); sync(); place(quick);
  }
  function sync() { cards.forEach((q, i) => { q.tag.hidden = !downAt(q.l); marks[i].setAttribute('aria-current', String(i === at)); marks[i].classList.toggle('done', downAt(q.l)); }); sky.sync(); }
  let spin = 0; function surprise() {
    clearTimeout(spin); let to = at; while (to === at) to = Math.floor(Math.random() * N); const l = LEVELS[to]; lastRun[l.id] = l.runs[Math.floor(Math.random() * l.runs.length)].id; if (still()) { show(to); stub.focus({ preventScroll: true }); return; }
    const dir = mod(to - at) <= N / 2 ? 1 : -1; let left = Math.min(mod((to - at) * dir), N) + (Math.abs(to - at) < 3 ? N : 0); if (left > N) left -= N; const go = () => { host.sfx('click'); show(at + dir); if (--left > 0 && at !== to) spin = window.setTimeout(go, 90 + 260 / (left + .6)); else { host.sfx('equip'); cards[at].el.animate([{ filter: 'brightness(1.5)' }, { filter: 'none' }], 400); stub.focus({ preventScroll: true }); } }; go();
  }
  // swipe and wheel
  let dragging = false, dragged = false, sx = 0, sy = 0, pid = -1, wheel = 0; car.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; pid = e.pointerId; dragging = true; dragged = false; }); addEventListener('pointerup', () => { dragging = false; pid = -1; setTimeout(() => { dragged = false; }, 0); });
  car.addEventListener('pointermove', e => { if (!dragging || e.pointerId !== pid) return; const dx = e.clientX - sx; if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(e.clientY - sy) * 1.3) { dragged = true; host.sfx('click'); show(at + (dx < 0 ? 1 : -1)); sx = e.clientX; if (e.pointerType !== 'mouse') dragging = false; } });
  car.addEventListener('wheel', e => { const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.shiftKey ? e.deltaY : 0; if (Math.abs(d) < 12 || performance.now() < wheel) return; wheel = performance.now() + 260; e.preventDefault(); host.sfx('click'); show(at + Math.sign(d)); }, { passive: false });

  const body = h('div', { class: 'pg-travel' }, wall, car, foot); let first = true; if (typeof ResizeObserver === 'function') new ResizeObserver(() => { if (on) place(true); }).observe(car);
  return {
    body, mark: wordmark(true), run: () => run, surprise, forget() { for (const q of cards) q.size = 0; if (on) place(true); },
    nextTime() { const o: TimeOfDay[] = ['bluebird', 'dusk', 'night'], b = [...sky.el.children] as HTMLElement[]; b[(o.indexOf(eco.state.settings.time) + 1) % 3].click(); },
    steer(d) { const a = document.activeElement as HTMLElement | null; if (d === 'up' || d === 'down') { if (a?.classList.contains('rn')) { const rs = LEVELS[at].runs, i = rs.findIndex(x => x.id === run) + (d === 'down' ? 1 : -1); if (rs[i]) { host.sfx('click'); run = rs[i].id; lastRun[LEVELS[at].id] = run; ticket(true); return true; } } return false; } if (a?.closest('.nav,.foot')) return false; host.sfx('click'); show(at + (d === 'right' ? 1 : -1)); if (!info.contains(document.activeElement)) stub.focus({ preventScroll: true }); return true; },
    show() { on = true; if (first) { first = false; show(LEVELS.findIndex(l => l === levelOf(run)), true); } else { ticket(); sync(); place(true); } beat(); c.stage('hill', null); }, hide() { on = false; clearTimeout(lifeT); clearTimeout(spin); }, refresh() { ticket(); sync(); },
  };
}
