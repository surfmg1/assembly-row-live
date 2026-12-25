// Pause, results and loading.
import type { RunId, RunResult, RunReward } from './ui-types';
import { RUNS } from './ui-types';
import { coin, fill, fmt, h, still } from './ui-dom';
import { medal, metalColor } from './ui-art';
import { wordmark, type Ctx } from './ui-kit';
import { KEYS, keyTable, volumes } from './ui-tabs';

export function createPause(c: Ctx, touch: () => boolean) {
  const { host } = c, el = h('section', { class: 'pause', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Paused', hidden: true });
  return { el, show(run: RunId) {
    el.hidden = false; const resume = h('button', { type: 'button', class: 'btn huge', 'data-first': '', onclick: () => host.resume() }, 'Keep riding');
    fill(el, h('div', { class: 'plate' }, h('div', { class: 'band' }, h('h2', null, 'Paused'), h('span', null, RUNS.find(r => r.id === run)?.name ?? '')), h('div', { class: 'ps-in' }, h('div', { class: 'ps-btns' }, resume, h('button', { type: 'button', class: 'btn dim', onclick: () => host.retry() }, 'Start over'), h('button', { type: 'button', class: 'btn dim', onclick: () => host.quit() }, 'Quit to menu')),
      h('div', { class: 'ps-side' }, volumes(c), h('button', { type: 'button', class: 'btn dim', onclick: () => host.skipTrack() }, 'Next song'), touch() ? null : keyTable(KEYS.slice(0, 6)))))); resume.focus({ preventScroll: true });
  } };
}

export function createResults(c: Ctx, menu: () => void) {
  const { host } = c, el = h('section', { class: 'results', 'aria-label': 'Results', hidden: true }); let raf = 0;
  function show(r: RunResult, w: RunReward) {
    cancelAnimationFrame(raf); el.hidden = false; const info = RUNS.find(x => x.id === r.run)!, order = RUNS.filter(x => x.medals[2]), next = order[(order.findIndex(x => x.id === r.run) + 1) % order.length];
    const score = h('b', { class: 'rs-score', 'aria-label': `${fmt(r.score)} points` }, still() ? fmt(r.score) : '0'), total = h('b', null, fmt(w.total));
    const goal = w.medal === 'gold' || !info.medals[2] ? '' : (() => { const i = ['none', 'bronze', 'silver'].indexOf(w.medal), gap = info.medals[i] - r.score; return gap > 0 ? `${fmt(gap)} more for ${['bronze', 'silver', 'gold'][i]}` : ''; })();
    const stamp = w.medal === 'none' ? null : h('div', { class: 'stamp', 'data-m': w.medal, style: `--m:${metalColor(w.medal)}` }, medal(w.medal), h('b', null, w.medal[0].toUpperCase() + w.medal.slice(1)));
    const tricks = Object.entries(r.tricks).sort((a, b) => b[1] - a[1]), shown = tricks.slice(0, 8);
    const facts: [string, string][] = [['Best combo', fmt(r.bestCombo)], ['Top speed', `${Math.round(r.topSpeed)} mph`], ['Longest air', `${r.maxAir.toFixed(1)} s`], ['Falls', r.falls ? String(r.falls) : 'None']]; if (r.maxSpin >= 180) facts.push(['Biggest spin', `${Math.round(r.maxSpin / 180) * 180}°`]);
    const slip = h('div', { class: 'slip' }, h('div', { class: 'rs-head' }, h('h2', null, r.finished || r.run === 'free' ? info.name : `${info.name}, not finished`), score, h('p', { class: 'rs-note' }, w.newBest ? h('em', null, 'New best') : null, goal), stamp),
      h('div', { class: 'rs-cols' }, h('div', null, h('div', { class: 'rs-h' }, h('h3', null, 'Coins'), h('b', { 'aria-label': `${fmt(w.total)} in all` }, coin(), total)), h('ul', { class: 'lines' }, w.lines.map(l => { const mi = w.missionsDone.includes(l.label); return h('li', mi ? { class: 'mi' } : null, h('span', null, mi ? h('em', null, 'Mission') : null, l.label), h('b', null, '+' + fmt(l.coins))); }))),
        h('div', null, h('div', { class: 'rs-h' }, h('h3', null, 'Tricks'), h('b', null, fmt(tricks.reduce((a, x) => a + x[1], 0)))), shown.length ? h('ul', { class: 'lines tr' }, shown.map(([n, k]) => h('li', null, h('span', null, n), h('b', null, String(k)))), tricks.length > 8 ? h('li', null, h('span', null, `and ${tricks.length - 8} more`)) : null) : h('p', { class: 'none' }, 'None landed. Hold jump, let go at the lip, then spin.'))),
      h('dl', { class: 'facts' }, facts.map(([k, v]) => h('div', null, h('dt', null, k), h('dd', null, v)))));
    const retry = h('button', { type: 'button', class: 'btn huge', 'data-first': '', onclick: () => host.retry() }, 'Retry');
    fill(el, slip, h('div', { class: 'stage' }), h('div', { class: 'rs-act' }, retry, r.run === 'free' ? null : h('button', { type: 'button', class: 'btn dim', onclick: () => host.play(next.id) }, h('span', null, 'Next run'), h('b', null, next.name)), h('button', { type: 'button', class: 'btn dim', onclick: () => { host.sfx('back'); menu(); } }, 'Menu')));
    retry.focus({ preventScroll: true });
    if (!still()) { const t0 = performance.now(), dur = Math.min(1100, 350 + r.score / 40); let tick = 0; const step = (t: number) => { const k = Math.min(1, Math.max(0, (t - t0) / dur)), e = 1 - (1 - k) ** 3; score.textContent = fmt(r.score * e); if (++tick % 5 === 0 && k < 1) host.sfx('count', .25); if (k < 1) raf = requestAnimationFrame(step); else { stamp?.classList.add('in'); if (stamp) host.sfx('medal'); if (w.total) host.sfx('cash'); } }; raf = requestAnimationFrame(step); } else stamp?.classList.add('in');
  }
  return { el, show, hide() { cancelAnimationFrame(raf); el.hidden = true; } };
}

export function createLoading() {
  const fillEl = h('i', { class: 'hl-done' }), dot = h('i', { class: 'hl-dot' }), run = h('div', { class: 'hl-run' }, dot), text = h('p', { role: 'status' }), track = h('div', { class: 'hl-track', role: 'progressbar', 'aria-label': 'Loading', 'aria-valuemin': 0, 'aria-valuemax': 100 }, fillEl, h('div', { class: 'hl-ticks' }, [0, 20, 40, 60, 80, 100].map(p => h('i', { style: `left:${p}%` }))), run);
  const el = h('section', { class: 'loading', hidden: true }, h('div', { class: 'ld-in' }, wordmark(), track, text));
  return { el, show(p: number, t: string) { const k = Math.min(1, Math.max(0, p)); el.hidden = false; fillEl.style.transform = `scaleX(${k})`; run.style.transform = `translateX(${k * 100}%)`; track.setAttribute('aria-valuenow', String(Math.round(k * 100))); if (text.textContent !== t) text.textContent = t; } };
}
