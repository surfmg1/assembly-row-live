// In-run display. hud() runs every frame: it compares against cached values and touches the DOM only on change.
import type { HudState, RunId } from './ui-types';
import { levelOf, runInfo } from './ui-types';
import type { LevelId } from './level-types';
import { BUDS } from './ui-tabs';
import { clock, coin, fmt, h, icon, rawSvg, still } from './ui-dom';

const arc = (cls: string) => { const ring = h('i', { class: 'arc-ring' }), el = h('div', { class: 'arc ' + cls }, h('i', { class: 'arc-track' }), ring); return { el, ring }; };
const START: Record<LevelId, [string, string]> = { bigbear: ['Summit', 'Village'], row: ['Hilltop', 'Mystic River'], colorado: ['Bowl', 'Lodge'], mammoth: ['Cornice', 'Main Lodge'], niseko: ['Peak', 'Hot spring'], yosemite: ['Rim', 'Meadow'], alps: ['Glacier', 'Village'], iceland: ['Crater', 'Black beach'], gulmarg: ['Top station', 'Meadow'], mall: ['Level 99', 'Street'], karakoram: ['Shoulder', 'Base camp'], exo: ['Ice peak', 'Lander'] };
const SPECIAL: Record<string, [string, string]> = { pipe: ['Drop in', 'Last hit'], mystic: ['Boathouse', 'Last buoy'] }, STREETS = [.298, .483, .63, .761, .889], FT = 3.28084;
const BODY = '<path d="M24 2.500a7.500 7.500 0 0 1 4.200 13.700l7.300 3.300 9.200 8.500a3 3 0 0 1-3.800 4.600L32.500 26.500l-1.500 9 7 9.500-1.500 11.500a3 3 0 0 1-6-.5l.6-9.500-8-6.500-7.600 6.300-.2 10.200a3 3 0 0 1-6 .4L8 45l6.500-10-1.300-8.500-8 6.300a3 3 0 0 1-3.900-4.500l9-8.700 7.700-3.300A7.500 7.500 0 0 1 24 2.500z" transform="translate(-.5 0)"/><path d="M1 60.500c2 2.500 4 3 7 3h32c3 0 5-.5 7-3" fill="none" stroke-width="4" stroke-linecap="round"/>';
const beat = (x: number) => `L${x + 22} 26l5-7 5 7h7l5 7 7-30 8 40 6-17h7l5-6 6 6`, ECG = `<path d="M0 26${beat(0)}${beat(100)}${beat(200)}H300" fill="none" stroke="currentColor" stroke-width="4.500" stroke-linejoin="round" stroke-linecap="round"/>`;
/** The front of an avalanche, seen from just ahead of it: high at the edges, low in the middle. */
const POWDER = (seed: number, y: number) => { let d = `M-20 260V${y}`; const n = 30; for (let i = 0; i <= n; i++) { const k = i / n, e = Math.abs(k - .5) * 2, w = 1200 / n, top = y + 70 - e ** 2.2 * 120 - Math.abs(Math.sin(i * 2.3 + seed)) * 26, r = w * (.62 + .3 * Math.abs(Math.sin(i * 1.7 + seed))); d += `L${(k * 1200 - w / 2).toFixed(0)} ${(top + 14).toFixed(0)}a${r.toFixed(0)} ${r.toFixed(0)} 0 0 1 ${w.toFixed(0)} 0`; } return d + 'L1220 260z'; };

export function createHud(onPause: () => void) {
  const score = h('b', { class: 'hud-score' }, '0'), coins = h('b', null, '0'), coinBox = h('div', { class: 'hud-coins' }, coin(), coins);
  const time = h('span', { class: 'hud-time' }, '0:00'), clean = h('span', { class: 'hud-clean' }, 'No falls');
  const speed = h('b', null, '0'), speedBox = h('div', { class: 'hud-speed' }, speed, h('span', null, 'mph'));
  const dot = h('i', { class: 'hl-dot' }), done = h('i', { class: 'hl-done' }), ticks = h('div', { class: 'hl-ticks' }), from = h('span'), to = h('span');
  const line = h('div', { class: 'hud-line' }, h('div', { class: 'hl-track' }, done, ticks, h('div', { class: 'hl-run' }, dot)), h('div', { class: 'hl-ends' }, from, to));
  const names = h('div', { class: 'cb-names' }), pend = h('b', { class: 'cb-pts' }), mult = h('b', { class: 'cb-mult' }), bar = h('i', { class: 'cb-fill' });
  const combo = h('div', { class: 'hud-combo' }, names, h('div', { class: 'cb-sum' }, pend, mult), h('div', { class: 'cb-bar' }, bar));
  const charge = arc('charge'), tension = arc('tension'), air = h('div', { class: 'hud-air' }), hint = h('div', { class: 'hud-hint' });
  // condition: a body that drains and a heart line that tires
  const vitIn = h('div', { class: 'vit-in' }, rawSvg(BODY, '0 0 48 66', 'vit-b')), ecg = h('div', { class: 'vit-e' }, rawSvg(ECG, '0 0 300 52', 'vit-l')), vit = h('div', { class: 'hud-vit', role: 'img', 'aria-label': 'Condition' }, h('div', { class: 'vit-body' }, rawSvg(BODY, '0 0 48 66', 'vit-b dim'), vitIn), h('div', { class: 'vit-win' }, ecg));
  // flow, speed law, whoever or whatever is behind you
  const flowIn = h('i'), flowT = h('span', null, 'Flow'), flow = h('div', { class: 'hud-flow' }, flowT, h('div', { class: 'fl-tube' }, flowIn)), alt = h('span', { class: 'hud-alt' });
  const slowNo = h('b'), slowRing = rawSvg('<path d="M60 7l53 53-53 53L7 60z" class="sl-bg"/><path d="M60 7l53 53-53 53L7 60z" class="sl-heat" pathLength="100"/>', '0 0 120 120', 'sl-sign'), heatPath = slowRing.querySelector<SVGPathElement>('.sl-heat')!, slow = h('div', { class: 'hud-slow' }, slowRing, h('span', null, 'Slow'), slowNo, h('em', null, 'mph'));
  const chWho = h('b'), chM = h('strong'), chBar = h('i'), chase = h('div', { class: 'hud-chase', role: 'status' }, h('i', { class: 'lamp' }), h('div', null, h('div', { class: 'ch-t' }, chWho, chM), h('div', { class: 'ch-b' }, chBar)), h('i', { class: 'lamp two' }));
  const slM = h('b'), slIn = h('div', { class: 'av-in' }, rawSvg(`<path d="${POWDER(1, 40)}" fill="#9fb9d8"/>`, '0 0 1200 260', 'av-1'), rawSvg(`<path d="${POWDER(4, 84)}" fill="#f4f9ff"/>`, '0 0 1200 260', 'av-2')), slide = h('div', { class: 'hud-av' }, slIn, h('div', { class: 'av-t' }, h('span', null, 'Avalanche'), slM));
  for (const s of slIn.querySelectorAll('svg')) s.setAttribute('preserveAspectRatio', 'none');
  const sgT = h('b'), sgS = h('span'), sgn = h('div', { class: 'hud-sign', role: 'status' }, h('i'), h('div', null, sgT, sgS)), edge = h('i', { class: 'hud-edge' });
  const pause = h('button', { class: 'hud-pause', 'aria-label': 'Pause', onclick: onPause, tabindex: '-1' }, icon('pause'));
  const callA = h('div', { class: 'call' }), callB = h('div', { class: 'call' }), count = h('div', { class: 'count' }, rawSvg('<path d="M50 3l47 47-47 47L3 50z" fill="#ed8b00" stroke="#ed8b00" stroke-width="5" stroke-linejoin="round"/><path d="M50 7l43 43-43 43L7 50z" fill="none" stroke="#14110a" stroke-width="2" stroke-linejoin="round"/>', '0 0 100 100', 'count-sign'), h('b'));
  const toastText = h('span'), toast = h('div', { class: 'toast', role: 'status' }, rawSvg(BUDS, '0 0 162 104', 'buds'), toastText);
  const el = h('section', { class: 'hud', 'aria-label': 'Run' }, h('div', { class: 'hud-tl' }, score, h('div', { class: 'hud-sub' }, coinBox, time, clean)), line, h('div', { class: 'hud-tr' }, pause), vit,
    h('div', { class: 'hud-br' }, slow, speedBox, flow), h('div', { class: 'hud-near' }, tension.el, charge.el, air), hint, combo, chase, sgn);
  el.prepend(edge, slide); speedBox.append(alt);
  const calls = h('div', { class: 'calls', 'aria-live': 'polite' }, callA, callB, count);

  const was = { score: -1, coins: -1, time: -1, clean: true, speed: -1, prog: -1, names: '', pend: -1, mult: -1, left: -1, charge: -1, tension: -9, air: -1, hint: '\0', cond: -9, flow: -1, flowOn: false, limit: -1, heat: -9, chase: -9, chaser: '', slide: -9, alt: -99999 };
  const pop = (e: Element, s = 1.25) => { if (!still()) e.animate([{ transform: `scale(${s})` }, { transform: 'scale(1)' }], { duration: 220, easing: 'cubic-bezier(.2,1.4,.4,1)' }); };
  let slowOver = false, flip = false, trackW = 0, lastRun: RunId | null = null;
  const measure = () => { trackW = line.querySelector('.hl-track')!.clientWidth; was.prog = -1; };

  function reset(run: RunId) {
    if (run !== lastRun) {
      lastRun = run; const lv = levelOf(run), se = SPECIAL[run] ?? START[lv.id]; from.textContent = se[0]; to.textContent = se[1]; ticks.textContent = '';
      const at = run === 'row' || run === 'market' || run === 'free' ? STREETS : [.25, .5, .75];
      for (const p of [0, ...at, 1]) ticks.appendChild(h('i', { style: `left:${(p * 100).toFixed(1)}%` }));
      el.dataset.run = run; el.setAttribute('aria-label', runInfo(run).name);
    }
    for (const c of [callA, callB]) { c.getAnimations().forEach(a => a.cancel()); c.textContent = ''; }
    count.classList.remove('on'); combo.classList.remove('on'); for (const e of [chase, slide, slow, sgn]) e.classList.remove('on'); el.classList.remove('sliding'); was.chase = was.slide = was.limit = was.heat = was.cond = -9; was.names = ''; measure();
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
    // condition
    const cn = s.condition < 0 ? -1 : Math.round(Math.min(1, s.condition) * 50); if (cn !== was.cond) { vit.classList.toggle('on', cn >= 0); if (cn >= 0) { vitIn.style.clipPath = `inset(${100 - cn * 2}% 0 0 0)`; ecg.style.transform = `scaleY(${(.25 + .75 * cn / 50).toFixed(2)})`; vit.dataset.s = cn <= 14 ? 'low' : cn <= 28 ? 'mid' : 'ok'; if (cn < was.cond && was.cond > 0) { vit.classList.remove('hit'); void vit.offsetWidth; vit.classList.add('hit'); } } was.cond = cn; }
    // flow
    const fw = Math.round(Math.min(1, Math.max(0, s.flow)) * 60); if (fw !== was.flow) { flowIn.style.transform = `scaleX(${fw / 60})`; flow.classList.toggle('some', fw > 0); was.flow = fw; }
    if (s.flowOn !== was.flowOn) { el.classList.toggle('flowing', s.flowOn); flowT.textContent = s.flowOn ? 'In the flow' : 'Flow'; if (s.flowOn) pop(flow, 1.3); was.flowOn = s.flowOn; }
    // speed law
    const li = Math.round(s.limit); if (li !== was.limit) { slow.classList.toggle('on', li > 0); if (li > 0) slowNo.textContent = String(li); was.limit = li; }
    const ht = s.heat < 0 ? 0 : Math.round(Math.min(1, s.heat) * 50); if (ht !== was.heat) { heatPath.style.strokeDashoffset = String(100 - ht * 2); slow.classList.toggle('hot', ht > 0); slow.classList.toggle('boil', ht >= 36); was.heat = ht; } const over = li > 0 && v > li; if (over !== slowOver) { slow.classList.toggle('over', over); slowOver = over; }
    // behind you
    if (s.chaser !== was.chaser) { chWho.textContent = s.chaser || 'Patrol'; was.chaser = s.chaser; } const ch = s.chase < 0 ? -1 : Math.round(s.chase); if (ch !== was.chase) { chase.classList.toggle('on', ch >= 0); if (ch >= 0) { chM.textContent = ch + ' m'; chBar.style.transform = `scaleX(${Math.max(.03, 1 - Math.min(1, ch / 80)).toFixed(2)})`; chase.classList.toggle('near', ch < 15); } was.chase = ch; }
    const sl = s.slide < 0 ? -1 : Math.round(s.slide); if (sl !== was.slide) { if ((sl >= 0) !== (was.slide >= 0)) { slide.classList.toggle('on', sl >= 0); el.classList.toggle('sliding', sl >= 0); } if (sl >= 0) { slM.textContent = sl + ' m'; slIn.style.transform = `translate3d(0,${Math.round(Math.min(1, Math.max(0, (sl - 6) / 90)) * 74)}%,0)`; slide.classList.toggle('near', sl < 25); } was.slide = sl; }
    const al = Math.round(s.altitude * FT / 10) * 10; if (al !== was.alt) { alt.textContent = fmt(al) + ' ft'; was.alt = al; }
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
  let st = 0; const sq: [string, string, string][] = [];
  const nextSign = () => { const n = sq.shift(); if (!n) { st = 0; return; } sgT.textContent = n[0]; sgS.textContent = n[1]; sgS.hidden = !n[1]; sgn.dataset.tone = n[2]; sgn.classList.add('on'); st = window.setTimeout(() => { sgn.classList.remove('on'); st = window.setTimeout(nextSign, 320); }, n[2] === 'warn' ? 3600 : 3000); };
  function sign(text: string, sub = '', tone: 'plain' | 'warn' = 'plain') { if (tone === 'warn') { sq.length = 0; clearTimeout(st); st = 0; sgn.classList.remove('on'); } else if (sq.length > 1) sq.shift(); sq.push([text, sub, tone]); if (!st) nextSign(); }
  let tt = 0;
  function track(title: string, artist: string) {
    toastText.textContent = ''; toastText.append(h('b', null, title), artist ? h('span', null, artist) : ''); toast.classList.add('on'); clearTimeout(tt); tt = window.setTimeout(() => toast.classList.remove('on'), 4200);
  }
  return { el, calls, toast, update, reset, call, countdown, track, measure, sign };
}
