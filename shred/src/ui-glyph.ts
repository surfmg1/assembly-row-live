// Controller buttons as plain drawn shapes, the hint strip, and the picture of the pad with its labels.
import { h, rawSvg } from './ui-dom';

export type Btn = 'cross' | 'circle' | 'square' | 'triangle' | 'l1' | 'r1' | 'l2' | 'r2' | 'ls' | 'rs' | 'dlr' | 'dud' | 'dup' | 'dpad' | 'options' | 'create' | 'touch' | 'ps';
export type PadKind = 'ps' | 'xbox' | 'other';
let kind: PadKind = 'ps';
const SHAPE: Partial<Record<Btn, string>> = { cross: '<path d="M10.500 10.500l11 11M21.500 10.500l-11 11"/>', circle: '<circle cx="16" cy="16" r="6.200"/>', square: '<path d="M10.300 10.300h11.400v11.400H10.300z"/>', triangle: '<path d="M16 8.900l7 11.900H9z"/>' };
const LETTER: Partial<Record<Btn, string>> = { cross: 'A', circle: 'B', square: 'X', triangle: 'Y' };
const WHERE: Partial<Record<Btn, [number, number]>> = { cross: [16, 22.6], circle: [22.6, 16], square: [9.4, 16], triangle: [16, 9.4] };
const text = (t: string, x: number, y: number, size: number) => `<text x="${x}" y="${y}" font-size="${size}" text-anchor="middle" fill="currentColor" stroke="none">${t}</text>`;
/** The drawing alone, on a 32 high box; wide ones say so. */
function art(b: Btn): [string, number] {
  const face = '<circle cx="16" cy="16" r="14.500" class="g-b"/>', line = (s: string) => `<g fill="none" stroke="currentColor" stroke-width="2.700" stroke-linejoin="round" stroke-linecap="round">${s}</g>`;
  if (SHAPE[b]) { if (kind === 'ps') return [face + line(SHAPE[b]!), 32]; if (kind === 'xbox') return [face + text(LETTER[b]!, 16, 23.4, 21), 32]; const w = WHERE[b]!; return [face + Object.values(WHERE).map(p => `<circle cx="${p![0]}" cy="${p![1]}" r="${p === w ? 4.6 : 2.4}" fill="currentColor"${p === w ? '' : ' opacity=".45"'}/>`).join(''), 32]; }
  if (b === 'l1' || b === 'r1') return [`<path d="${b === 'l1' ? 'M12 5h26a4 4 0 0 1 4 4v14a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4v-8A10 10 0 0 1 12 5z' : 'M32 5H6a4 4 0 0 0-4 4v14a4 4 0 0 0 4 4h32a4 4 0 0 0 4-4v-8A10 10 0 0 0 32 5z'}" class="g-b"/>` + text(kind === 'xbox' ? (b === 'l1' ? 'LB' : 'RB') : b.toUpperCase(), 22, 23, 18), 44];
  if (b === 'l2' || b === 'r2') return [`<path d="${b === 'l2' ? 'M20 1.500h16a5 5 0 0 1 5 5V26a4.500 4.500 0 0 1-4.500 4.500h-29A4.500 4.500 0 0 1 3 26C3 12 9 1.500 20 1.500z' : 'M24 1.500H8a5 5 0 0 0-5 5V26a4.500 4.500 0 0 0 4.500 4.500h29A4.500 4.500 0 0 0 41 26C41 12 35 1.500 24 1.500z'}" class="g-b"/>` + text(kind === 'xbox' ? (b === 'l2' ? 'LT' : 'RT') : b.toUpperCase(), 22.5, 25, 18), 44];
  if (b === 'ls' || b === 'rs') return ['<circle cx="16" cy="16" r="14.500" class="g-b"/><circle cx="16" cy="16" r="9.500" fill="none" stroke="currentColor" stroke-width="2"/>' + text(b === 'ls' ? 'L' : 'R', 16, 21.4, 15), 32];
  if (b[0] === 'd') { const on = (a: boolean) => a ? 'fill="currentColor"' : 'fill="currentColor" opacity=".3"', lr = b !== 'dud' && b !== 'dup'; return [`<path d="M11.500 2h9v9.500H30v9h-9.500V30h-9v-9.500H2v-9h9.500z" class="g-b"/><path d="M16 4.500l3.600 5h-7.200z" ${on(b !== 'dlr')}/><path d="M16 27.500l3.600-5h-7.200z" ${on(b === 'dud' || b === 'dpad')}/><path d="M4.500 16l5-3.600v7.200z" ${on(lr)}/><path d="M27.500 16l-5-3.600v7.200z" ${on(lr)}/>`, 32]; }
  if (b === 'touch') return ['<path d="M5 6h34a3 3 0 0 1 3 3.500l-2.500 14a3.500 3.500 0 0 1-3.500 3H8a3.500 3.500 0 0 1-3.500-3L2 9.500A3 3 0 0 1 5 6z" class="g-b"/>' + '<path d="M15 16h14" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"/>', 44];
  if (b === 'ps') return [face + '<path d="M16 9.500l6.500 5.500v7h-4.500v-4.500h-4V22H9.500v-7z" fill="currentColor"/>', 32];
  const inner = b === 'create' ? (kind === 'xbox' ? '<path d="M9.500 10h8v8h-8zM14.500 14.500h8v8h-8z" fill="none" stroke="currentColor" stroke-width="2"/>' : line('<path d="M16 8.500v4M10 10.500l2.300 3M22 10.500l-2.300 3"/><path d="M11 19.500h10"/>')) : line('<path d="M10 11h12M10 16h12M10 21h12"/>');
  return [`<rect x="4.500" y="3" width="23" height="26" rx="10" class="g-b"/>${inner}`, 32];
}
const paint = (e: Element) => { const [s, w] = art((e as HTMLElement).dataset.b as Btn); e.textContent = ''; e.append(rawSvg(s, `0 0 ${w} 32`, w > 32 ? 'gs wide' : 'gs')); };
const NAME: Record<Btn, string> = { cross: 'Cross', circle: 'Circle', square: 'Square', triangle: 'Triangle', l1: 'L1', r1: 'R1', l2: 'L2', r2: 'R2', ls: 'Left stick', rs: 'Right stick', dlr: 'D-pad left or right', dud: 'D-pad up or down', dup: 'D-pad up', dpad: 'D-pad', options: 'Options', create: 'Create', touch: 'Touchpad', ps: 'PS' };
/** A button picture that redraws itself when a different kind of pad is plugged in. `pad` = only shown while a pad is connected. */
export function glyph(b: Btn, pad = false): HTMLElement { const e = h('span', { class: 'gl' + (pad ? ' pad' : ''), 'data-b': b, role: 'img', 'aria-label': NAME[b] }); paint(e); return e; }
export function setPadKind(k: PadKind) { if (k === kind) return; kind = k; for (const e of document.querySelectorAll('.gl[data-b]')) paint(e); }
export const padKind = () => kind;

export interface Hint { b: Btn | Btn[]; k?: string; t: string }
/** What each button does here. Shows pad shapes, or keys when someone is on the keyboard. */
export const hints = (list: Hint[]) => list.map(x => h('span', { class: 'hint' + (x.k ? '' : ' nokey') }, (Array.isArray(x.b) ? x.b : [x.b]).map(b => glyph(b)), x.k ? h('kbd', null, x.k) : null, h('span', null, x.t)));

export const CONTROLS: [Btn[], string, string?][] = [
  [['ls'], 'Steer', 'Spin and flip in the air'], [['cross', 'r2'], 'Hold, let go to jump'], [['rs'], 'Hold in the air for a grab', 'Eight directions, eight grabs'], [['l2'], 'Brake', 'Tweak the grab in the air'],
  [['l1', 'r1'], 'Cork left or right in the air'], [['square'], 'Quick grab'], [['circle'], 'Butter', 'Press on a rail, hand plant on the pipe lip'], [['triangle'], 'Change camera'],
  [['dlr'], 'Change song'], [['dup'], 'Hide the display'], [['touch', 'create'], 'Restart the run'], [['options'], 'Pause'],
];
export const controlList = (n = 99) => h('ul', { class: 'clist' }, CONTROLS.slice(0, n).map(([b, t, u]) => h('li', null, h('span', { class: 'cl-b' }, b.map(x => glyph(x))), h('span', null, h('b', null, t), u ? h('small', null, u) : null))));

/** A pad seen from the front, with a line from every control to what it does. Our own drawing of a generic two-stick pad. */
export function padPicture(): HTMLElement {
  const L: [string, string, string, number, number, number][] = [['L2', 'Brake', 'Tweak the grab in the air', 372, 62, 46], ['L1', 'Cork left in the air', '', 372, 92, 118], ['D-pad', 'Left, right: change song', 'Up: hide the display', 366, 186, 190], ['Left stick', 'Steer', 'Spin and flip in the air', 430, 262, 282], ['Create, touchpad', 'Restart the run', '', 418, 132, 374]];
  const R: [string, string, string, number, number, number][] = [['R2', 'Jump', 'Hold, then let go', 628, 62, 30], ['R1', 'Cork right in the air', '', 628, 92, 94], ['Triangle', 'Change camera', '', 634, 154, 150], ['Circle', 'Butter on snow', 'Press on a rail, hand plant in the pipe', 668, 188, 212], ['Cross', 'Jump', 'Hold, then let go', 634, 222, 282], ['Square', 'Quick grab', '', 600, 188, 344], ['Right stick', 'Hold for a grab in the air', 'Eight directions', 570, 262, 400], ['Options', 'Pause', '', 582, 132, 462]];
  const lab = (a: typeof L, right: boolean) => a.map(([k, t, u, x, y, ly]) => { const ex = right ? 722 : 278, tx = right ? 734 : 266, an = right ? 'start' : 'end'; return `<path d="M${x} ${y}L${right ? Math.max(x + 14, 700) : Math.min(x - 14, 300)} ${ly - 6}H${ex}" class="pp-l"/><circle cx="${x}" cy="${y}" r="4.500" class="pp-d"/><text x="${tx}" y="${ly - 8}" text-anchor="${an}" class="pp-k">${k}</text><text x="${tx}" y="${ly + 14}" text-anchor="${an}" class="pp-t">${t}</text>${u ? `<text x="${tx}" y="${ly + 32}" text-anchor="${an}" class="pp-u">${u}</text>` : ''}`; }).join('');
  const body = 'M352 116C378 100 420 104 444 110H556C580 104 622 100 648 116C684 132 706 214 718 300C726 362 716 398 690 402C660 406 640 366 618 324C612 312 602 306 590 306H410C398 306 388 312 382 324C360 366 340 406 310 402C284 398 274 362 282 300C294 214 316 132 352 116Z';
  const btn = (x: number, y: number, s: string) => `<circle cx="${x}" cy="${y}" r="16" class="pp-b"/><g transform="translate(${x - 16} ${y - 16})" fill="none" stroke="#f3f6f8" stroke-width="2.600" stroke-linejoin="round" stroke-linecap="round">${s}</g>`, stick = (x: number) => `<circle cx="${x}" cy="262" r="37" class="pp-w"/><circle cx="${x}" cy="262" r="28" class="pp-b"/><circle cx="${x}" cy="262" r="17" fill="none" stroke="#59636d" stroke-width="3"/>`;
  const svg = `<path d="M338 82C340 58 352 46 372 46H398C410 46 414 54 414 66V82z" class="pp-s"/><path d="M662 82C660 58 648 46 628 46H602C590 46 586 54 586 66V82z" class="pp-s"/><path d="M334 106C346 88 372 84 418 88V104z" class="pp-s2"/><path d="M666 106C654 88 628 84 582 88V104z" class="pp-s2"/><path d="${body}" class="pp-p"/><path d="M430 118H570L560 200C558 210 552 214 544 214H456C448 214 442 210 440 200z" class="pp-w"/><path d="M430 118L440 200C442 210 448 214 456 214H544C552 214 558 210 560 200L570 118" fill="none" stroke="#ed8b00" stroke-width="3"/><rect x="411" y="122" width="10" height="22" rx="5" class="pp-b"/><rect x="579" y="122" width="10" height="22" rx="5" class="pp-b"/>`
    + `<path d="M357 158h18v20l-9 9-9-9zM357 218h18v-20l-9-9-9 9zM336 179v18h20l9-9-9-9zM396 179v18h-20l-9-9 9-9z" class="pp-b"/>${btn(634, 154, SHAPE.triangle!)}${btn(668, 188, SHAPE.circle!)}${btn(634, 222, SHAPE.cross!)}${btn(600, 188, SHAPE.square!)}${stick(430)}${stick(570)}<rect x="488" y="238" width="24" height="7" rx="3.500" class="pp-b"/>${lab(L, false)}${lab(R, true)}`;
  return h('div', { class: 'padpic' }, rawSvg(svg, '0 14 1000 500', 'pp'), controlList());
}
