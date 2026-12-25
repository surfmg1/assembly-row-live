// Thumb controls: a stick that appears under the left thumb, Jump and Grab under the right. Each control follows its own pointer id.
import type { TouchState } from './ui-types';
import { h } from './ui-dom';

const R = 54;
/** `state.x` is -1 left .. +1 right; `state.y` is +1 when the thumb pushes UP (tuck / front flip) and -1 when it pulls down (brake / backflip). */
export function createTouch(state: TouchState): { el: HTMLElement; release(): void; wanted(): boolean; onUse(cb: () => void): void } {
  const knob = h('i', { class: 'st-knob' }), base = h('div', { class: 'st-base' }, knob);
  const zone = h('div', { class: 'st-zone' }, base, h('span', { class: 'st-tip' }, 'Steer'));
  const jump = h('div', { class: 'tb tb-jump', role: 'button', 'aria-label': 'Jump. Hold to charge, let go to pop' }, h('b', null, 'Jump')), grab = h('div', { class: 'tb tb-grab', role: 'button', 'aria-label': 'Grab' }, h('b', null, 'Grab'));
  const el = h('div', { class: 'touch' }, zone, grab, jump);
  let id = -1, ox = 0, oy = 0, used = false, cb = () => { };
  const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  const place = (x: number, y: number) => { base.style.transform = `translate3d(${x}px,${y}px,0)`; };
  const zero = () => { id = -1; state.x = state.y = 0; knob.style.transform = ''; base.classList.remove('on'); base.style.transform = ''; };
  const move = (e: PointerEvent) => {
    if (e.pointerId !== id) return;
    let dx = e.clientX - ox, dy = e.clientY - oy; const m = Math.hypot(dx, dy);
    if (m > R * 1.5) { const k = (m - R * 1.5) / m; ox += dx * k; oy += dy * k; const b = zone.getBoundingClientRect(); place(ox - b.left, oy - b.top); dx = e.clientX - ox; dy = e.clientY - oy; } // the base trails a thumb that wanders off
    const l = Math.hypot(dx, dy), k = l > R ? R / l : 1, dead = (v: number) => { const a = Math.min(1, Math.abs(v) / R); return a < 0.12 ? 0 : Math.sign(v) * (a - 0.12) / 0.88; };
    state.x = dead(dx * k); state.y = -dead(dy * k); knob.style.transform = `translate3d(${dx * k}px,${dy * k}px,0)`; e.preventDefault();
  };
  zone.addEventListener('pointerdown', e => {
    if (id !== -1 || (e.pointerType === 'mouse' && e.button !== 0)) return;
    id = e.pointerId; ox = e.clientX; oy = e.clientY; const b = zone.getBoundingClientRect(); place(ox - b.left, oy - b.top); base.classList.add('on'); el.classList.add('used');
    try { zone.setPointerCapture(id); } catch { /* the pointer is already gone */ } state.active = true; e.preventDefault();
  });
  zone.addEventListener('pointermove', move);
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) zone.addEventListener(n, e => { if (e.pointerId === id) zero(); });
  const button = (b: HTMLElement, key: 'jump' | 'grab') => {
    let pid = -1; const up = (e: PointerEvent) => { if (e.pointerId !== pid) return; pid = -1; state[key] = false; b.classList.remove('on'); };
    b.addEventListener('pointerdown', e => { if (pid !== -1) return; pid = e.pointerId; state[key] = true; state.active = true; b.classList.add('on'); try { b.setPointerCapture(pid); } catch { /* gone */ } e.preventDefault(); });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) b.addEventListener(n, up);
    return () => { pid = -1; state[key] = false; b.classList.remove('on'); };
  };
  const off = [button(jump, 'jump'), button(grab, 'grab')];
  el.addEventListener('contextmenu', e => e.preventDefault());
  el.addEventListener('touchstart', e => e.preventDefault(), { passive: false }); el.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
  addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && !used) { used = true; state.active = true; cb(); } }, true);
  addEventListener('keydown', () => { if (state.active && !state.jump && !state.grab && id === -1) state.active = false; }, true);
  const release = () => { zero(); for (const f of off) f(); };
  addEventListener('blur', release); document.addEventListener('visibilitychange', () => { if (document.hidden) release(); });
  return { el, release, wanted: () => coarse || used, onUse(f) { cb = f; } };
}
