// In-run display. hud() runs every frame: it compares against cached values and touches the DOM only on change.
import type { HudState, RunId } from './ui-types';
import { RUNS } from './ui-types';
import { CROSS, TOP_Z, RIVER_Z } from './terrain';
import { BUDS } from './ui-tabs';
import { clock, coin, fmt, h, icon, rawSvg, still } from './ui-dom';

const arc = (cls: string) => { const ring = h('i', { class: 'arc-ring' }), el = h('div', { class: 'arc ' + cls }, h('i', { class: 'arc-track' }), ring); return { el, ring }; };
const START: Record<RunId, [string, string]> = { row: ['Hilltop', 'Mystic River'], market: ['Hilltop', 'Mystic River'], pipe: ['Drop in', 'Last hit'], mystic: ['Boathouse', 'Last buoy'], free: ['Hilltop', 'Mystic River'] };

export function createHud(onPause: () => void) {
  const score = h('b', { class: 'hud-score' }, '0'), coins = h('b', null, '0'), coinBox = h('div', { class: 'hud-coins' }, coin(), coins);
  const time = h('span', { class: 'hud-time' }, '0:00'), clean = h('span', { class: 'hud-clean' }, 'No falls');
  const speed = h('b', null, '0'), speedBox = h('div', { class: 'hud-speed' }, speed, h('span', null, 'mph'));
  const dot = h('i', { class: 'hl-dot' }), done = h('i', { class: 'hl-done' }), ticks = h('div', { class: 'hl-ticks' }), from = h('span'), to = h('span');
  const line = h('div', { class: 'hud-line' }, h('div', { class: 'hl-track' }, done, ticks, h('div', { class: 'hl-run' }, dot)), h('div', { class: 'hl-ends' }, from, to));
  const names = h('div', { class: 'cb-names' }), pend = h('b', { class: 'cb-pts' }), mult = h('b', { class: 'cb-mult' }), bar = h('i', { class: 'cb-fill' });
  const combo = h('div', { class: 'hud-combo' }, names, h('div', { class: 'cb-sum' }, pend, mult), h('div', { class: 'cb-bar' }, bar));
  const charge = arc('charge'), tension = arc('tension'), air = h('div', { class: 'hud-air' }), hint = h('div', { class: 'hud-hint' });
  const pause = h('button', { class: 'hud-pause', 'aria-label': 'Pause', onclick: onPause, tabindex: '-1' }, icon('pause'));
  const callA = h('div', { class: 'call' }), callB = h('div', { class: 'call' }), count = h('div', { class: 'count' }, rawSvg('<path d="M50 3l47 47-47 47L3 50z" fill="#ed8b00" stroke="#ed8b00" stroke-width="5" stroke-linejoin="round"/><path d="M50 7l43 43-43 43L7 50z" fill="none" stroke="#14110a" stroke-width="2" stroke-linejoin="round"/>', '0 0 100 100', 'count-sign'), h('b'));
  const toastText = h('span'), toast = h('div', { class: 'toast', role: 'status' }, rawSvg(BUDS, '0 0 162 104', 'buds'), toastText);
  const el = h('section', { class: 'hud', 'aria-label': 'Run' }, h('div', { class: 'hud-tl' }, score, h('div', { class: 'hud-sub' }, coinBox, time, clean)), line, h('div', { class: 'hud-tr' }, pause), speedBox,
    h('div', { class: 'hud-near' }, tension.el, charge.el, air), hint, combo);
  const calls = h('div', { class: 'calls', 'aria-live': 'polite' }, callA, callB, count);

  const was = { score: -1, coins: -1, time: -1, clean: true, speed: -1, prog: -1, names: '', pend: -1, mult: -1, left: -1, charge: -1, tension: -9, air: -1, hint: '\0' };
  const pop = (e: Element, s = 1.25) => { if (!still()) e.animate([{ transform: `scale(${s})` }, { transform: 'scale(1)' }], { duration: 220, easing: 'cubic-bezier(.2,1.4,.4,1)' }); };
  let flip = false, trackW = 0, lastRun: RunId | null = null;
  const measure = () => { trackW = line.querySelector('.hl-track')!.clientWidth; was.prog = -1; };

  function reset(run: RunId) {
    if (run !== lastRun) {
      lastRun = run; from.textContent = START[run][0]; to.textContent = START[run][1]; ticks.textContent = '';
      const at = run === 'row' || run === 'market' || run === 'free' ? CROSS.map(([a, b]) => (TOP_Z - (a + b) / 2) / (TOP_Z - RIVER_Z)) : [.25, .5, .75];
      for (const p of [0, ...at, 1]) ticks.appendChild(h('i', { style: `left:${(p * 100).toFixed(1)}%` }));
      el.dataset.run = run; el.setAttribute('aria-label', RUNS.find(r => r.id === run)?.name ?? 'Run');
    }
    for (const c of [callA, callB]) { c.getAnimations().forEach(a => a.cancel()); c.textContent = ''; }
    count.classList.remove('on'); combo.classList.remove('on'); was.names = ''; measure();
  }
  function update(s: HudState) {
    const sc = Math.round(s.score); if (sc !== was.score) { if (sc > was.score + 60 && was.score >= 0) pop(score, 1.12); score.textContent = fmt(sc); was.score = sc; }
    if (s.coins !== was.coins) { coins.textContent = fmt(s.coins); if (s.coins > was.coins && was.coins >= 0) pop(coinBox); was.coins = s.coins; }
    const t = Math.floor(s.time); if (t !== was.time) { time.textContent = clock(t); was.time = t; }
    if (s.clean !== was.clean) { clean.classList.toggle('off', !s.clean); was.clean = s.clean; }
    const v = Math.round(s.speed); if (v !== was.speed) { speed.textContent = String(v); was.speed = v; }
    const p = Math.round(Math.min(1, Math.max(0, s.progress)) * 400); if (p !== was.prog) { was.prog = p; dot.style.transform = `translate3d(${(p / 400 * trackW).toFixed(1)}px,0,0)`; done.style.transform = `scaleX(${p / 400})`; }
    const n = s.comboNames, key = n.length ? n.length + n[n.length - 1] : '';
    if (key !== was.names) {
      combo.classList.toggle('on', !!key);
      if (key) { // the last three tricks in full, the rest as a count
        names.textContent = ''; const last = n.slice(-3), more = n.length - last.length;
        if (more > 0) names.appendChild(h('span', { class: 'more' }, `${more} more`));
        last.forEach((x, i) => names.appendChild(h('span', i === last.length - 1 ? { class: 'new' } : null, x)));
        pop(names.lastElementChild!, 1.3);
      }
      was.names = key;
    }
    if (key) {
      const q = Math.round(s.pending); if (q !== was.pend) { pend.textContent = fmt(q); was.pend = q; }
      const m = Math.round(s.mult * 10); if (m !== was.mult) { mult.textContent = 'x' + m / 10; if (m > was.mult && was.mult > 0) pop(mult, 1.5); was.mult = m; }
      const l = Math.round(s.comboLeft * 200); if (l !== was.left) { bar.style.transform = `scaleX(${l / 200})`; if ((l < 60) !== (was.left < 60)) combo.classList.toggle('low', l < 60); was.left = l; }
    }
    const c = Math.round(s.charge * 60); if (c !== was.charge) { charge.el.classList.toggle('on', c > 1); charge.el.classList.toggle('full', c >= 59); charge.ring.style.transform = `rotate(${180 - c * 3}deg)`; was.charge = c; }
    const te = s.tension < 0 ? -1 : Math.round(Math.min(1, s.tension) * 60); if (te !== was.tension) { tension.el.classList.toggle('on', te >= 0); tension.el.classList.toggle('full', te > 48); tension.ring.style.transform = `rotate(${180 - Math.max(0, te) * 3}deg)`; was.tension = te; }
    const a = s.air < 0.35 ? 0 : Math.round(s.air * 10); if (a !== was.air) { if (a) air.textContent = (a / 10).toFixed(1) + ' s'; air.classList.toggle('on', a > 0); was.air = a; }
    if (s.hint !== was.hint) { if (s.hint) hint.textContent = s.hint; hint.classList.toggle('on', !!s.hint); was.hint = s.hint; }
  }
  function call(text: string, kind: 'land' | 'bail' | 'near' | 'info' | 'huge', sub?: string) {
    const on = flip ? callA : callB, old = flip ? callB : callA; flip = !flip; const calm = still();
    if (old.textContent) { old.getAnimations().forEach(a => a.cancel()); const o = old.animate([{ opacity: 1, transform: 'translate3d(0,0,0)' }, { opacity: 0, transform: calm ? 'none' : 'translate3d(40px,34px,0)' }], { duration: 130 }); o.onfinish = () => { old.textContent = ''; }; }
    on.getAnimations().forEach(a => a.cancel()); on.className = 'call ' + kind; on.textContent = ''; on.append(h('b', null, text)); if (sub) on.append(h('span', null, sub));
    const ms = kind === 'huge' ? 1900 : kind === 'near' || kind === 'info' ? 950 : 1300;
    // In from uphill, hold, away downhill: every call-out travels the way the rider does.
    const k: Keyframe[] = calm ? [{ opacity: 0 }, { opacity: 1, offset: .08 }, { opacity: 1, offset: .85 }, { opacity: 0 }]
      : kind === 'bail' ? [{ opacity: 0, transform: 'scale(1.7) rotate(-9deg)' }, { opacity: 1, transform: 'scale(.96) rotate(4deg)', offset: .1 }, { opacity: 1, transform: 'scale(1) rotate(3deg)', offset: .16 }, { opacity: 1, transform: 'scale(1) rotate(3deg)', offset: .8 }, { opacity: 0, transform: 'translate3d(0,46px,0) rotate(9deg)' }]
        : [{ opacity: 0, transform: `translate3d(-70px,-40px,0) scale(${kind === 'huge' ? 1.9 : 1.35})` }, { opacity: 1, transform: 'translate3d(0,0,0) scale(.97)', offset: .1 }, { opacity: 1, transform: 'translate3d(2px,1px,0) scale(1)', offset: .17 }, { opacity: 1, transform: 'translate3d(8px,5px,0) scale(1)', offset: .84 }, { opacity: 0, transform: 'translate3d(90px,54px,0) scale(1)' }];
    const an = on.animate(k, { duration: ms, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'both' }); an.onfinish = () => { on.textContent = ''; an.cancel(); };
  }
  function countdown(n: number) {
    const b = count.querySelector('b')!; b.textContent = n > 0 ? String(n) : 'Go'; count.classList.add('on');
    count.getAnimations().forEach(a => a.cancel());
    const a = count.animate(still() ? [{ opacity: 1 }, { opacity: n > 0 ? 1 : 0 }] : n > 0 ? [{ opacity: 0, transform: 'scale(1.5)' }, { opacity: 1, transform: 'scale(1)', offset: .16 }, { opacity: 1, transform: 'scale(1)', offset: .8 }, { opacity: 0, transform: 'scale(.86)' }]
      : [{ opacity: 1, transform: 'scale(1.1)' }, { opacity: 1, transform: 'scale(1.2)', offset: .3 }, { opacity: 0, transform: 'scale(2.1)' }], { duration: n > 0 ? 980 : 620, easing: 'ease-out', fill: 'both' });
    a.onfinish = () => { count.classList.remove('on'); a.cancel(); };
  }
  let tt = 0;
  function track(title: string, artist: string) {
    toastText.textContent = ''; toastText.append(h('b', null, title), h('span', null, artist)); toast.classList.add('on'); clearTimeout(tt); tt = window.setTimeout(() => toast.classList.remove('on'), 4200);
  }
  return { el, calls, toast, update, reset, call, countdown, track, measure };
}
