// Moving around menus with arrow keys or a gamepad: nearest focusable control in the pressed direction.
const FOCUS = 'button:not([disabled]):not([tabindex="-1"]),input:not([disabled]):not([type="file"]),textarea,a[href],[tabindex="0"]';
export type Dir = 'left' | 'right' | 'up' | 'down';
export type Extra = 'square' | 'triangle';

const visible = (e: HTMLElement) => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && getComputedStyle(e).visibility !== 'hidden'; };
export const focusables = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>(FOCUS)].filter(visible);

export function moveFocus(root: HTMLElement, dir: Dir): boolean {
  const list = focusables(root), cur = document.activeElement as HTMLElement | null;
  if (!list.length) return false;
  if (!cur || !root.contains(cur) || !list.includes(cur)) { (list.find(e => e.dataset.first !== undefined) ?? list[0]).focus(); return true; }
  const a = cur.getBoundingClientRect(), horiz = dir === 'left' || dir === 'right', sign = dir === 'right' || dir === 'down' ? 1 : -1;
  let best: HTMLElement | null = null, score = Infinity;
  // Something square in the way of the arrow wins; a diagonal neighbour counts only if it is further along than it is aside.
  for (const e of list) {
    if (e === cur) continue;
    const b = e.getBoundingClientRect(), dx = (b.left + b.right - a.left - a.right) / 2, dy = (b.top + b.bottom - a.top - a.bottom) / 2;
    const main = (horiz ? dx : dy) * sign;
    if (main < 4) continue;
    const gap = horiz ? Math.max(0, a.top - b.bottom, b.top - a.bottom) : Math.max(0, a.left - b.right, b.left - a.right);
    const over = horiz ? Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) : Math.min(a.right, b.right) - Math.max(a.left, b.left);
    if (over < 0.3 * (horiz ? Math.min(a.height, b.height) : Math.min(a.width, b.width)) && main < Math.abs(horiz ? dy : dx)) continue;
    const s = main + gap * 3.5 + Math.abs(horiz ? dy : dx) * 0.35;
    if (s < score) { score = s; best = e; }
  }
  if (!best) return false;
  // Coming back to a row of tabs lands on the open one.
  const tabs = best.closest('[role="tablist"]'); if (tabs && !tabs.contains(cur)) best = tabs.querySelector<HTMLElement>('[aria-selected="true"]') ?? best;
  best.focus({ preventScroll: true }); best.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  return true;
}

const PAD_DIR: [number, Dir][] = [[12, 'up'], [13, 'down'], [14, 'left'], [15, 'right']];
/** The pad in use: a standard-mapping one if there is a choice. A DualSense also shows up as odd extra devices on some systems. */
export function activePad(): Gamepad | null { let any: Gamepad | null = null; for (const p of navigator.getGamepads?.() ?? []) if (p?.connected) { if (p.mapping === 'standard') return p; any ??= p; } return any; }
/** Polls the pad only while a menu is open. The game's own input owns it the rest of the time. */
export function padNav(o: { root(): HTMLElement | null; back(): void; start(): void; tab(d: number): void; extra(b: Extra): void; steer(d: Dir): void; press(e: HTMLElement): void; used(): void }): { start(): void; stop(): void } {
  let raf = 0, held = '', next = 0, prev: boolean[] = [], first = true, last = 0;
  const step = (t: number) => {
    raf = requestAnimationFrame(step); const dt = Math.min(50, t - last); last = t;
    const pad = activePad(), root = o.root(); if (!pad || !root) return;
    let d: Dir | '' = '';
    for (const [i, n] of PAD_DIR) if (pad.buttons[i]?.pressed) d = n;
    const x = pad.axes[0] ?? 0, y = pad.axes[1] ?? 0, lim = held ? .42 : .58;
    if (!d && Math.max(Math.abs(x), Math.abs(y)) > lim) d = Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : (y > 0 ? 'down' : 'up');
    if (first && d) held = d; // a stick still pushed when the screen changes does not move anything
    if (d && (d !== held || t > next)) {
      const fresh = d !== held; next = t + (fresh ? 380 : 120); if (!first) { o.used();
        const f = document.activeElement;
        if (f instanceof HTMLInputElement && f.type === 'range' && root.contains(f) && (d === 'left' || d === 'right')) { d === 'left' ? f.stepDown() : f.stepUp(); f.dispatchEvent(new Event('input', { bubbles: true })); if (fresh) f.dispatchEvent(new Event('change', { bubbles: true })); }
        else o.steer(d); }
    }
    held = d;
    const ry = pad.axes[3] ?? 0; if (Math.abs(ry) > .2) { const a = document.activeElement, s = scroller(a && root.contains(a) ? a : null, root); if (s) s.scrollTop += ry * dt * 1.1; }
    const now = [0, 1, 4, 5, 9, 2, 3].map(i => !!pad.buttons[i]?.pressed), hit = (i: number) => now[i] && !prev[i];
    // Buttons already held when the menu opens (a jump at the finish line) do not count until released.
    if (!first) {
      if (now.some((v, i) => v && !prev[i])) o.used();
      if (hit(0)) { const f = document.activeElement as HTMLElement | null; if (f && root.contains(f)) o.press(f); else o.steer('down'); }
      else if (hit(1)) o.back(); else if (hit(2)) o.tab(-1); else if (hit(3)) o.tab(1); else if (hit(4)) o.start(); else if (hit(5)) o.extra('square'); else if (hit(6)) o.extra('triangle');
    }
    first = false; prev = now;
  };
  return { start() { first = true; held = ''; if (!raf) raf = requestAnimationFrame(step); }, stop() { cancelAnimationFrame(raf); raf = 0; } };
}
const canScroll = (e: Element) => e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY);
function scroller(from: Element | null, root: HTMLElement): Element | null { for (let e = from; e && e !== root; e = e.parentElement) if (canScroll(e)) return e; return [...root.querySelectorAll('.pg,.set-main,.lk-main,.grid,.slip,.plate')].find(canScroll) ?? null; }
