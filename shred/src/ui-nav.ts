// Moving around menus with arrow keys or a gamepad: nearest focusable control in the pressed direction.
const FOCUS = 'button:not([disabled]),input:not([disabled]),textarea,a[href],[tabindex="0"]';
type Dir = 'left' | 'right' | 'up' | 'down';

const visible = (e: HTMLElement) => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && getComputedStyle(e).visibility !== 'hidden'; };
export const focusables = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>(FOCUS)].filter(visible);

export function moveFocus(root: HTMLElement, dir: Dir): boolean {
  const list = focusables(root), cur = document.activeElement as HTMLElement | null;
  if (!list.length) return false;
  if (!cur || !root.contains(cur) || !list.includes(cur)) { (root.querySelector<HTMLElement>('[data-first]') ?? list[0]).focus(); return true; }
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
  best.focus({ preventScroll: true }); best.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  return true;
}

const PAD_DIR: [number, Dir][] = [[12, 'up'], [13, 'down'], [14, 'left'], [15, 'right']];
/** Polls the pad only while a menu is open. The game's own input owns it the rest of the time. */
export function padNav(o: { root(): HTMLElement | null; back(): void; start(): void; tab(d: number): void; used(): void }): { start(): void; stop(): void } {
  let raf = 0, held = '', next = 0, prev: boolean[] = [], first = true;
  const step = (t: number) => {
    raf = requestAnimationFrame(step);
    const pads = navigator.getGamepads?.() ?? []; let pad: Gamepad | null = null;
    for (const p of pads) if (p?.connected) { pad = p; break; }
    const root = o.root(); if (!pad || !root) return;
    let d: Dir | '' = '';
    for (const [i, n] of PAD_DIR) if (pad.buttons[i]?.pressed) d = n;
    const x = pad.axes[0] ?? 0, y = pad.axes[1] ?? 0;
    if (!d && Math.max(Math.abs(x), Math.abs(y)) > 0.55) d = Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : (y > 0 ? 'down' : 'up');
    if (d && (d !== held || t > next)) {
      next = t + (d !== held ? 380 : 130); o.used();
      const f = document.activeElement;
      if (f instanceof HTMLInputElement && f.type === 'range' && root.contains(f) && (d === 'left' || d === 'right')) { d === 'left' ? f.stepDown() : f.stepUp(); f.dispatchEvent(new Event('input', { bubbles: true })); }
      else moveFocus(root, d);
    }
    held = d;
    const now = [0, 1, 4, 5, 9].map(i => !!pad!.buttons[i]?.pressed);
    // Buttons already held when the menu opens (a jump at the finish line) do not count until released.
    if (!first) { if (now[0] && !prev[0]) { const f = document.activeElement as HTMLElement | null; if (f && root.contains(f)) f.click(); else moveFocus(root, 'down'); }
      if (now[1] && !prev[1]) o.back(); if (now[2] && !prev[2]) o.tab(-1); if (now[3] && !prev[3]) o.tab(1); if (now[4] && !prev[4]) o.start(); }
    first = false; prev = now;
  };
  return { start() { if (!raf) { first = true; held = ''; raf = requestAnimationFrame(step); } }, stop() { cancelAnimationFrame(raf); raf = 0; } };
}
