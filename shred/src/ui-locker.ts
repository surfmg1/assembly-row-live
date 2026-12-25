// Locker: slot rail, item grid with locked silhouettes, four sticker spots, instant preview on the live rider.
import type { Item, Look, Slot, BoardVisual, CharacterVisual } from './types';
import { CATALOG, getItem } from './catalog';
import { paintBoard, paintSticker } from './art';
import { fill, h, icon, RARITIES, rarityTag, SLOTS, trailSign, RARITY } from './ui-dom';
import { thumb } from './ui-art';
import { ticket, type Ctx, type Page } from './ui-kit';

const SPOTS = ['Nose', 'Front foot', 'Back foot', 'Tail'];
const bySlot = new Map<Slot, Item[]>();
for (const s of SLOTS) bySlot.set(s.slot, CATALOG.filter(i => i.slot === s.slot).sort((a, b) => RARITIES.indexOf(a.rarity) - RARITIES.indexOf(b.rarity)));

export function lockerPage(c: Ctx): Page & { slot(s: Slot): void; nextSlot(): void; preview(): void } {
  const { host } = c, eco = host.economy; let slot: Slot = 'character', picked: string | null = null, spot = 0;
  const rail = h('div', { class: 'rail', role: 'tablist', 'aria-label': 'Gear' }), head = h('div', { class: 'lk-head' }), spots = h('div', { class: 'spots', role: 'radiogroup', 'aria-label': 'Sticker spot' }), grid = h('div', { class: 'grid' });
  const railBtns = SLOTS.map(s => { const dot = h('i', { class: 'newdot', hidden: true }), b = h('button', { type: 'button', role: 'tab', onclick: () => { host.sfx('click'); open(s.slot); } }, s.name, dot); rail.append(b); return { s, b, dot }; });
  const t = ticket('tk-gear'); let act: () => void = () => { }; t.stub.addEventListener('click', () => act());
  let tiles: { it: Item; el: HTMLButtonElement; own: boolean }[] = [];
  const worn = (it: Item) => slot === 'sticker' ? eco.state.look.stickers.includes(it.id) : (eco.state.look as unknown as Record<string, string>)[slot] === it.id;
  const wornId = () => slot === 'sticker' ? eco.state.look.stickers[spot] ?? null : (eco.state.look as unknown as Record<string, string>)[slot];
  const trial = (id: string): Look => { const l = eco.state.look; if (slot !== 'sticker') return { ...l, [slot]: id }; const st = [...l.stickers]; while (st.length < 4) st.push(null); st[spot] = id; return { ...l, stickers: st }; };
  const view = () => SLOTS.find(s => s.slot === slot)!.view;

  function open(s: Slot) { const same = s === slot && tiles.length; slot = s; picked = null; if (!same) build(); sync(); c.stage(view(), null); grid.scrollTop = 0; railBtns.find(x => x.s.slot === s)?.b.scrollIntoView({ block: 'nearest', inline: 'center' }); }
  function build() {
    tiles = bySlot.get(slot)!.map(it => { const own = eco.owns(it.id), el = h('button', { type: 'button', class: 'tile', 'data-r': it.rarity, onclick: () => tap(it) }, thumb(it, !own), h('span', { class: 'tl-sign' }, trailSign(it.rarity))); return { it, el, own }; });
    fill(grid, tiles.map(x => x.el)); grid.dataset.slot = slot;
  }
  function tap(it: Item) {
    if (!eco.owns(it.id)) { picked = it.id; host.sfx('back'); c.stage(view(), trial(it.id)); sync(); return; }
    if (slot === 'sticker' && wornId() === it.id) { eco.equip('sticker', null, spot); picked = null; host.sfx('back'); }
    else { picked = null; if (wornId() !== it.id) { eco.equip(slot, it.id, spot); host.sfx('equip'); } }
    c.stage(view(), null); sync();
  }
  /** Items stop being "new" once their slot has been looked at. */
  function markSeen() { const s = eco.state.seen, add = bySlot.get(slot)!.filter(i => eco.owns(i.id) && !s.includes(i.id)); if (add.length) { for (const i of add) s.push(i.id); eco.save(); } return new Set(add.map(i => i.id)); }
  let fresh = new Set<string>(), freshSlot: Slot | null = null;
  function sync() {
    if (freshSlot !== slot) { fresh = markSeen(); freshSlot = slot; }
    const seen = eco.state.seen; for (const { s, b, dot } of railBtns) { b.setAttribute('aria-selected', String(s.slot === slot)); const n = bySlot.get(s.slot)!.some(i => eco.owns(i.id) && !seen.includes(i.id)); dot.hidden = !n; b.setAttribute('aria-label', s.name + (n ? ', new gear' : '')); }
    const all = bySlot.get(slot)!, have = all.filter(i => eco.owns(i.id)).length;
    fill(head, h('h2', null, SLOTS.find(s => s.slot === slot)!.name), h('span', null, `${have} of ${all.length} found`), h('div', { class: 'found' }, h('i', { style: `transform:scaleX(${have / all.length})` })));
    spots.hidden = slot !== 'sticker'; if (slot === 'sticker') syncSpots();
    for (const x of tiles) { const own = eco.owns(x.it.id); if (own !== x.own) { x.own = own; x.el.replaceChild(thumb(x.it, !own), x.el.firstChild!); }
      const w = worn(x.it), here = wornId() === x.it.id; x.el.classList.toggle('worn', w); x.el.classList.toggle('pick', picked ? picked === x.it.id : here); x.el.classList.toggle('no', !own); x.el.classList.toggle('new', fresh.has(x.it.id));
      let tag = x.el.querySelector('.tl-tag'); const want = w ? 'on' : !own ? 'lock' : fresh.has(x.it.id) ? 'new' : ''; if (tag && (tag as HTMLElement).dataset.k !== want) { tag.remove(); tag = null; } if (!tag && want) x.el.append(h('span', { class: 'tl-tag', 'data-k': want }, want === 'on' ? icon('check') : want === 'lock' ? icon('lock') : 'New'));
      x.el.setAttribute('aria-label', `${x.it.name}, ${RARITY[x.it.rarity].name.toLowerCase()}, ${w ? 'wearing' : own ? 'owned' : 'locked'}`); x.el.setAttribute('aria-pressed', String(w)); }
    detail();
  }
  function syncSpots() {
    const st = eco.state.look.stickers, bv = getItem(eco.state.look.board)?.visual as BoardVisual | undefined, deck = h('canvas', { class: 'deck', 'aria-hidden': 'true' }); deck.width = 640; deck.height = 120;
    const g = deck.getContext('2d')!; g.beginPath(); g.roundRect(0, 0, 640, 120, 60); g.clip(); if (bv) { g.save(); g.translate(640, 0); g.rotate(Math.PI / 2); paintBoard(g, 120, 640, bv); g.restore(); }
    /* the board lies nose to the right, so its lettering reads the right way up */
    fill(spots, deck, [3, 2, 1, 0].map(i => { const n = SPOTS[i], it = st[i] ? getItem(st[i]!) : undefined, cv = h('canvas'); cv.width = cv.height = 96; if (it?.visual.kind === 'sticker') paintSticker(cv.getContext('2d')!, 96, it.visual);
      return h('button', { type: 'button', role: 'radio', class: 'spot', 'aria-checked': String(i === spot), 'aria-label': `${n}, ${it ? it.name : 'empty'}`, onclick: () => { spot = i; host.sfx('click'); picked = null; sync(); (spots.querySelectorAll('.spot')[3 - i] as HTMLElement).focus({ preventScroll: true }); } }, it ? cv : null); }));
  }
  function detail() {
    const id = picked ?? wornId(), it = id ? getItem(id) : undefined;
    if (!it) { fill(t.main, h('h2', null, SPOTS[spot]), h('p', null, 'Nothing here yet. Pick a sticker to put it on this part of the board.')); t.el.classList.add('nostub'); return; }
    const own = eco.owns(it.id), bio = it.visual.kind === 'character' ? (it.visual as CharacterVisual).bio : '';
    t.el.classList.remove('nostub'); fill(t.main, h('div', { class: 'tk-tags' }, rarityTag(it.rarity)), h('h2', null, it.name), it.blurb ? h('p', null, it.blurb) : null, bio ? h('p', { class: 'bio' }, bio) : null);
    if (own && slot === 'sticker') { fill(t.stub, h('b', null, 'Peel off')); t.stub.disabled = false; act = () => tap(it); }
    else if (own && picked) { fill(t.stub, h('b', null, 'Wear it')); t.stub.disabled = false; act = () => tap(it); }
    else if (own) { fill(t.stub, icon('check'), h('b', null, 'On')); t.stub.disabled = true; }
    else { fill(t.stub, h('b', null, 'Find in packs')); t.stub.disabled = false; act = () => { host.sfx('click'); c.go('packs'); }; }
  }
  build();
  return { body: h('div', { class: 'pg pg-lock' }, rail, h('div', { class: 'lk-main' }, head, spots, grid)), dock: t.el, slot: open,
    nextSlot() { host.sfx('click'); open(SLOTS[(SLOTS.findIndex(s => s.slot === slot) + 1) % SLOTS.length].slot); tiles[0]?.el.focus({ preventScroll: true }); },
    /** Hold the focused item up to the rider without wearing it. */
    preview() { const x = tiles.find(q => q.el === document.activeElement); if (!x) return; host.sfx('hover'); picked = picked === x.it.id ? null : x.it.id; c.stage(view(), picked ? trial(picked) : null); sync(); },
    refresh() { for (const x of tiles) if (eco.owns(x.it.id) !== x.own) { freshSlot = null; break; } sync(); },
    show() { picked = null; freshSlot = null; sync(); c.stage(view(), null); }, hide() { picked = null; } };
}
