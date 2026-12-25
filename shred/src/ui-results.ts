// Pause, results and loading.
import type { LevelId } from './level-types';
import type { Outcome, RunId, RunResult, RunReward } from './ui-types';
import { LEVELS, levelOf, RUNS, runInfo } from './ui-types';
import { getItem } from './catalog';
import { paintPoster, releaseInk } from './posters';
import { coin, fill, fmt, h, rawSvg, still } from './ui-dom';
import { medal, metalColor } from './ui-art';
import { controlList, glyph, hints } from './ui-glyph';
import { wordmark, type Ctx } from './ui-kit';
import { note } from './ui-record';
import { gradeSign } from './ui-ride';
import { KEYS, keyTable } from './ui-settings';
import { volumes } from './ui-tabs';

export function createPause(c: Ctx, touch: () => boolean) {
  const { host } = c, el = h('section', { class: 'pause', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Paused', hidden: true });
  return { el, show(run: RunId) {
    el.hidden = false; const r = runInfo(run), l = levelOf(run), resume = h('button', { type: 'button', class: 'btn huge', 'data-first': '', onclick: () => host.resume() }, 'Keep riding'), pad = host.pad.connected();
    fill(el, h('div', { class: 'plate' }, h('div', { class: 'band' }, h('h2', null, 'Paused'), h('span', null, gradeSign(l.grade), r.name === l.name ? l.name : `${r.name}, ${l.name}`)), h('div', { class: 'ps-in' },
      h('div', { class: 'ps-btns' }, resume, h('button', { type: 'button', class: 'btn dim', onclick: () => host.retry() }, 'Start over', glyph('square', true)), h('button', { type: 'button', class: 'btn dim', onclick: () => host.skipTrack() }, 'Next song', glyph('triangle', true)), h('button', { type: 'button', class: 'btn dim', onclick: () => host.quit() }, 'Quit to menu'), volumes(c)),
      h('div', { class: 'ps-side' }, pad ? controlList(9) : touch() ? null : keyTable(KEYS.slice(0, 9))))),
      h('div', { class: 'hintbar' }, hints([{ b: 'cross', k: 'Enter', t: 'Choose' }, { b: ['options', 'circle'], k: 'Esc', t: 'Keep riding' }, { b: 'square', k: 'R', t: 'Start over' }]))); resume.focus({ preventScroll: true });
  } };
}

const pickOf = <T>(l: T[], seed: number) => l[Math.abs(Math.floor(seed)) % l.length];
/** The paperwork for a run that did not end at the bottom. */
interface Form { title: string; stamp: string; rows(r: RunResult, who: string, seed: number): [string, string][] }
const FORMS: Record<Exclude<Outcome, 'finished'>, Form> = {
  rescued: { title: 'Accident report', stamp: 'Carried out', rows: (_r, who, s) => [['Rider', who], ['Injuries', pickOf(['Pride, mostly', 'One bruised ego', 'Nothing a hot chocolate can’t fix', 'Both legs fine. Dignity missing'], s)], ['Rider says', pickOf(['“I meant to do that.”', '“The tree came out of nowhere.”', '“Did anyone film it?”', '“Again.”'], s / 7)]] },
  caught: { title: 'Citation', stamp: 'Pass pulled', rows: (r, who, s) => [['Issued to', who], ['Clocked at', `${Math.round(r.topSpeed)} mph`], ['Fine', pickOf(['One lift pass, punched', 'Forty minutes of safety video', 'Write “slow means slow” 100 times', 'No waffles until Thursday'], s)]] },
  buried: { title: 'Beacon search', stamp: 'Dug out', rows: (_r, who, s) => [['Found', who], ['Found by', pickOf(['A very good dog', 'Two skiers and a sandwich', 'The beacon, eventually', 'One mitten sticking out'], s)], ['Lesson', pickOf(['Start faster', 'Snow has right of way', 'Look up before you look cool'], s / 7)]] },
  lost: { title: 'Lost property', stamp: 'Unclaimed', rows: (_r, who, s) => [['Item', who], ['Also lost', pickOf(['One goggle lens', 'The left mitten', 'Track of time', 'All momentum'], s)], ['Collect from', pickOf(['Further down than planned', 'The bottom of a hole', 'Ask at the desk'], s / 7)]] },
};
/** The whole descent in one line: how far you got, and how far you ever got. */
function descent(pct: number, best: number, done: boolean): HTMLElement {
  const X = (p: number) => 8 + p * 384, Y = (p: number) => 10 + p * 46 + Math.sin(p * 9) * 5 * (1 - p), line = (a: number, b: number) => { let d = ''; for (let i = 0; i <= 30; i++) { const p = a + (b - a) * i / 30; d += `${i ? 'L' : 'M'}${X(p).toFixed(1)} ${Y(p).toFixed(1)}`; } return d; };
  const flag = !done && best > pct + .015 ? `<path d="M${X(best)} ${Y(best)}v-15h12l-4 4 4 4h-12" fill="none" stroke="#17191c" stroke-width="2.400" stroke-linejoin="round"/>` : '';
  return h('div', { class: 'descent' }, rawSvg(`<path d="${line(0, 1)}" fill="none" stroke="#17191c" stroke-opacity=".28" stroke-width="7" stroke-linecap="round"/><path d="${line(0, Math.max(.002, pct))}" fill="none" stroke="#17191c" stroke-width="12" stroke-linecap="round"/><path d="${line(0, Math.max(.002, pct))}" fill="none" stroke="#ed8b00" stroke-width="7" stroke-linecap="round"/>${flag}<circle cx="${X(pct)}" cy="${Y(pct)}" r="8" fill="#fff" stroke="#17191c" stroke-width="4"/>`, '0 -8 400 76', 'dsc'));
}

export function createResults(c: Ctx, menu: () => void) {
  const { host } = c, el = h('section', { class: 'results', 'aria-label': 'Results', hidden: true }); let raf = 0, next: RunId = 'row';
  function show(r: RunResult, w: RunReward) {
    cancelAnimationFrame(raf); el.hidden = false; const info = runInfo(r.run), l = levelOf(r.run), order = RUNS.filter(x => x.medals[2]); next = order[(order.findIndex(x => x.id === r.run) + 1) % order.length].id; const ni = runInfo(next), nl = levelOf(next);
    const free = !info.medals[2], out: Outcome = r.outcome ?? (r.finished ? 'finished' : 'lost'), done = out === 'finished', pct = done ? 1 : Math.min(.99, Math.max(0, r.percent)), was = note(r.run, pct, done && !free), hard = l.grade === 'black' || l.grade === 'double' || l.grade === 'triple', best = Math.max(was.before.pct, pct), form = done ? null : FORMS[out];
    const who = getItem(host.economy.state.look.character)?.name ?? 'You', seed = Math.round(r.score + r.time * 13 + r.topSpeed * 7);
    const score = h('b', { class: 'rs-score', 'aria-label': `${fmt(r.score)} points` }, still() ? fmt(r.score) : '0'), total = h('b', null, fmt(w.total));
    const goal = w.medal === 'gold' || free ? '' : (() => { const i = ['none', 'bronze', 'silver'].indexOf(w.medal), gap = info.medals[i] - r.score; return gap > 0 ? `${fmt(gap)} more for ${['bronze', 'silver', 'gold'][i]}` : ''; })();
    const stamp = form ? h('div', { class: 'stamp word' }, h('b', null, form.stamp)) : w.medal === 'none' ? null : h('div', { class: 'stamp', 'data-m': w.medal, style: `--m:${metalColor(w.medal)}` }, medal(w.medal), h('b', null, w.medal[0].toUpperCase() + w.medal.slice(1)));
    const madeIt = done && hard && !free ? h('div', { class: 'stamp word made' }, h('b', null, 'Made it down')) : null;
    const tricks = Object.entries(r.tricks).sort((a, b) => b[1] - a[1]), cap = form ? 5 : 7, shown = tricks.slice(0, cap), lines = w.lines.slice(0, form ? 5 : 8);
    const facts: [string, string][] = [['Best combo', fmt(r.bestCombo)], ['Top speed', `${Math.round(r.topSpeed)} mph`], ['Longest air', `${r.maxAir.toFixed(1)} s`], ['Falls', r.falls ? String(r.falls) : 'None']]; if (r.gaps?.length) facts.push(['Gaps', String(r.gaps.length)]); else if (r.maxSpin >= 180) facts.push(['Biggest spin', `${Math.round(r.maxSpin / 180) * 180}°`]);
    const where = h('div', { class: 'rs-where' }, h('div', null, h('b', null, `${Math.round(pct * 100)}%`), h('span', null, 'of the way down')), descent(pct, best, done), h('p', null, done ? (was.before.down ? 'Down again.' : was.before.tries ? `First time down, on try ${was.before.tries + 1}.` : 'Down on the first try.') : was.further && was.before.tries ? 'Further than ever.' : was.before.down ? 'You have been to the bottom before.' : was.before.tries ? `Your best is ${Math.round(best * 100)}%.` : 'A first try.'));
    const slip = h('div', { class: 'slip', 'data-o': out }, form ? h('div', { class: 'fm-head' }, h('h2', null, form.title), h('span', null, gradeSign(l.grade), l.name)) : null,
      form && r.line ? h('p', { class: 'fm-line' }, r.line) : null, form ? h('dl', { class: 'fm' }, form.rows(r, who, seed).map(([k, v]) => h('div', null, h('dt', null, k), h('dd', null, v)))) : null,
      h('div', { class: 'rs-head' }, form ? null : h('h2', null, info.name === l.name ? l.name : `${info.name}, ${l.name}`), score, h('p', { class: 'rs-note' }, w.newBest ? h('em', null, 'New best') : null, goal || (done && r.line ? r.line : '')), stamp, madeIt),
      free ? null : where,
      h('div', { class: 'rs-cols' }, h('div', null, h('div', { class: 'rs-h' }, h('h3', null, 'Coins'), h('b', { 'aria-label': `${fmt(w.total)} in all` }, coin(), total)), h('ul', { class: 'lines' }, lines.map(x => { const mi = w.missionsDone.includes(x.label); return h('li', mi ? { class: 'mi' } : null, h('span', null, mi ? h('em', null, 'Mission') : null, x.label), h('b', null, '+' + fmt(x.coins))); }))),
        h('div', null, h('div', { class: 'rs-h' }, h('h3', null, 'Tricks'), h('b', null, fmt(tricks.reduce((a, x) => a + x[1], 0)))), shown.length ? h('ul', { class: 'lines tr' }, shown.map(([n, k]) => h('li', null, h('span', null, n), h('b', null, String(k)))), tricks.length > cap ? h('li', null, h('span', null, `and ${tricks.length - cap} more`)) : null) : h('p', { class: 'none' }, 'None landed. Hold jump, let go at the lip, then spin.'))),
      h('dl', { class: 'facts' }, facts.map(([k, v]) => h('div', null, h('dt', null, k), h('dd', null, v)))));
    const retry = h('button', { type: 'button', class: 'btn huge', 'data-first': '', onclick: () => host.retry() }, done ? 'Retry' : 'Try again', glyph('cross', true));
    fill(el, slip, h('div', { class: 'stage' }), h('div', { class: 'rs-act' }, retry, free ? null : h('button', { type: 'button', class: 'btn dim', onclick: () => host.play(next) }, h('span', null, nl === l ? 'Next run' : 'Next place', glyph('square', true)), h('b', null, nl === l ? ni.name : nl.name)), h('button', { type: 'button', class: 'btn dim', onclick: () => { host.sfx('back'); menu(); } }, h('span', { class: 'gl-only' }, glyph('circle', true)), 'Menu')));
    slip.scrollTop = 0; retry.focus({ preventScroll: true });
    const land = () => { for (const s of [stamp, madeIt]) s?.classList.add('in'); };
    if (!still()) { const t0 = performance.now(), dur = Math.min(form ? 600 : 1100, 350 + r.score / 40); let tick = 0; const step = (t: number) => { const k = Math.min(1, Math.max(0, (t - t0) / dur)), e = 1 - (1 - k) ** 3; score.textContent = fmt(r.score * e); if (++tick % 5 === 0 && k < 1) host.sfx('count', .25); if (k < 1) raf = requestAnimationFrame(step); else { land(); if (stamp || madeIt) host.sfx(form ? 'landHard' : 'medal'); if (w.total) host.sfx('cash'); } }; raf = requestAnimationFrame(step); } else land();
  }
  return { el, show, next: () => next, hide() { cancelAnimationFrame(raf); el.hidden = true; } };
}

const TIPS: Record<LevelId, string> = {
  bigbear: 'Hold jump, let go right at the lip. That is most of snowboarding.', row: 'Snowbanks are ramps. So are cars, if nobody is looking.', colorado: 'Stay in the open bowl for speed, duck into the trees for near misses.', mammoth: 'Slow signs mean it. Ease off before the plate turns red.',
  niseko: 'In deep powder, keep your speed up or you will sink.', yosemite: 'Granite does not give. Land on snow.', alps: 'Crevasses only swallow slow riders. Jump them.', iceland: 'Steam jets throw you upward. Time them.',
  gulmarg: 'Do not look back. The number at the bottom of the screen looks back for you.', mall: 'Drones only chase what goes too fast in the slow zones.', karakoram: 'One bad fall ends it. Points are optional here, balance is not.', exo: 'Light gravity: spin later, and spin more.',
};
export function createLoading() {
  const fillEl = h('i', { class: 'hl-done' }), dot = h('i', { class: 'hl-dot' }), run = h('div', { class: 'hl-run' }, dot), text = h('p', { role: 'status' }), track = h('div', { class: 'hl-track', role: 'progressbar', 'aria-label': 'Loading', 'aria-valuemin': 0, 'aria-valuemax': 100 }, fillEl, h('div', { class: 'hl-ticks' }, [0, 20, 40, 60, 80, 100].map(p => h('i', { style: `left:${p}%` }))), run);
  const art = h('canvas', { class: 'ld-art', 'aria-hidden': 'true' }), who = h('div', { class: 'ld-who' }), tip = h('p', { class: 'ld-tip' }), mark = wordmark(), box = h('div', { class: 'ld-in' }, mark, who, track, h('div', { class: 'ld-foot' }, text, tip)), el = h('section', { class: 'loading', hidden: true }, h('div', { class: 'ld-pan' }, art), box); let shown: LevelId | null = null, dims = '';
  function dress(id: LevelId) {
    const W = innerWidth || 1, H = innerHeight || 1, k = Math.min(devicePixelRatio || 1, 2200 / Math.max(W, H)), key = id + W + 'x' + H; if (key === dims) return; dims = key; art.width = Math.round(W * k); art.height = Math.round(H * k); const l = LEVELS.find(x => x.id === id)!;
    try { paintPoster(art.getContext('2d')!, art.width, art.height, id, undefined, { bare: true, margin: false }); } catch (e) { console.warn('poster', id, e); } releaseInk(); fill(who, gradeSign(l.grade), h('h2', null, l.name), h('span', null, l.place)); tip.textContent = TIPS[id];
  }
  return { el, show(p: number, t: string, level?: LevelId) {
    el.hidden = false; if (level && level !== shown) { shown = level; } if (level) dress(level); else shown = null; el.classList.toggle('poster', !!level);
    const k = Math.min(1, Math.max(0, p)); fillEl.style.transform = `scaleX(${k})`; run.style.transform = `translateX(${k * 100}%)`; track.setAttribute('aria-valuenow', String(Math.round(k * 100))); if (text.textContent !== t) text.textContent = t;
  }, /** Give the big canvas back once the run starts. */ drop() { if (dims) { dims = ''; art.width = art.height = 1; } } };
}
