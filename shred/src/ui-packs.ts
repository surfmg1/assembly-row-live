// Packs: the shelf, published odds, and the opening ceremony. Coins are earned by riding; there is nothing to buy with money.
import type { Item } from './types';
import type { Pack, PackResult, UiHost } from './ui-types';
import { clock, fill, fmt, h, price, RARITIES, RARITY, rarityTag, slotName, still, trailSign } from './ui-dom';
import { thumb, wrapper } from './ui-art';
import { glyph, hints } from './ui-glyph';
import { ticket, type Ctx, type Page } from './ui-kit';

const pct = (v: number) => { const p = v * 100; return (p >= 10 || p === 0 ? Math.round(p * 10) / 10 : p.toFixed(1).replace(/\.0$/, '')) + '%'; };
/** The economy decides when the free pack is back; find that moment to the second. */
const nextFree = (host: UiHost, now: number) => { let a = now, b = now + 50 * 36e5; while (b - a > 500) { const m = (a + b) / 2; host.economy.freePackReady(m) ? b = m : a = m; } return b; };

export function packsPage(c: Ctx): Page {
  const { host } = c, eco = host.economy; let sel: Pack = eco.freePackReady() ? eco.packs.find(p => p.daily) ?? eco.packs[0] : eco.packs.find(p => !p.daily) ?? eco.packs[0], free = 0;
  const shelf = h('div', { class: 'shelf', role: 'radiogroup', 'aria-label': 'Packs' }), hero = h('div', { class: 'hero' }), t = ticket('tk-pack');
  t.stub.addEventListener('click', () => { if (eco.canAfford(sel.id)) c.openPack(sel.id); });
  let cells: { p: Pack; b: HTMLButtonElement; cost: HTMLElement }[] = [];
  const build = () => { cells = eco.packs.map(p => { const cost = h('span', { class: 'cost' }), b = h('button', { type: 'button', role: 'radio', class: 'pk', onclick: () => { if (sel === p) { if (eco.canAfford(p.id)) c.openPack(p.id); return; } host.sfx('click'); sel = p; sync(); } }, wrapper(p), h('b', null, p.name), cost); return { p, b, cost }; }); fill(shelf, cells.map(x => x.b)); };
  const wait = () => { const s = Math.max(0, Math.round((free - Date.now()) / 1000)), hr = Math.floor(s / 3600); return hr ? `${hr} h ${Math.floor(s % 3600 / 60)} min` : clock(s); };
  function costs() { const ready = eco.freePackReady(); if (!ready && free < Date.now()) free = nextFree(host, Date.now());
    for (const x of cells) { const sold = !x.p.daily && eco.state.coins >= x.p.price && !eco.canAfford(x.p.id), k = x.p.daily ? (ready ? 'Free now' : wait()) : sold ? 'Sold out' : fmt(x.p.price); if (x.cost.dataset.k !== k) { x.cost.dataset.k = k; fill(x.cost, x.p.daily || sold ? k : price(x.p.price)); } x.b.classList.toggle('poor', !eco.canAfford(x.p.id)); x.b.classList.toggle('gift', !!x.p.daily && ready); } }
  let stubKey = '';
  function stub() {
    const p = sel, can = eco.canAfford(p.id), short = p.price - eco.state.coins, k = p.id + can + short + (p.daily && !can ? wait() : ''); if (k === stubKey) return; stubKey = k; t.stub.disabled = !can;
    if (can) fill(t.stub, h('b', null, 'Open'), p.daily ? h('span', null, 'Free') : price(p.price)); else if (p.daily) fill(t.stub, h('span', null, 'Next one in'), h('b', { class: 'sm' }, wait())); else if (short > 0) fill(t.stub, h('span', null, 'You need'), price(short), h('span', null, 'more')); else fill(t.stub, h('b', { class: 'sm' }, 'Sold out'));
  }
  function sync() {
    costs(); stub(); for (const x of cells) x.b.setAttribute('aria-checked', String(x.p === sel));
    const left = eco.pityLeft();
    fill(t.main, h('h2', null, sel.name), h('p', null, sel.blurb), h('div', { class: 'odds', role: 'table', 'aria-label': 'Odds for each pull' }, RARITIES.map(r => h('div', { role: 'row' }, h('b', { role: 'cell' }, trailSign(r), pct(sel.odds[r])), h('span', { role: 'cell' }, RARITY[r].name)))),
      h('p', { class: 'fine' }, left <= 1 ? 'Your next pull is a certain legendary.' : `Odds are per pull. A legendary is certain within ${left} pulls. Duplicates pay coins back.`));
    if (hero.dataset.id !== sel.id) { hero.dataset.id = sel.id; const w = wrapper(sel); fill(hero, h('button', { type: 'button', class: 'hero-pk', tabindex: '-1', 'aria-hidden': 'true', onclick: () => t.stub.click() }, w, h('i', { class: 'glint' }))); }
  }
  hero.addEventListener('pointermove', e => { const b = hero.getBoundingClientRect(), k = hero.firstElementChild as HTMLElement | null; if (k && !still()) k.style.transform = `rotateY(${((e.clientX - b.left) / b.width - .5) * 34}deg) rotateX(${-((e.clientY - b.top) / b.height - .5) * 22}deg)`; });
  hero.addEventListener('pointerleave', () => { const k = hero.firstElementChild as HTMLElement | null; if (k) k.style.transform = ''; });
  build();
  return { body: h('div', { class: 'pg pg-packs' }, h('h2', { class: 'opt' }, 'Packs'), h('p', { class: 'lede' }, 'Coins come from riding, never real money.'), shelf), dock: t.el, hero, refresh: sync, tick() { costs(); stub(); },
    show() { stubKey = ''; build(); hero.dataset.id = ''; sync(); c.stage('hill', null); } };
}

// ------------------------------------------------------------------ opening
export function createOpening(c: Ctx, closed: () => void) {
  const { host } = c, eco = host.economy, el = h('section', { class: 'open', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Opening a pack', hidden: true });
  let timers: number[] = [], skip: (() => void) | null = null, current: Pack | null = null;
  const after = (ms: number, f: () => void) => { timers.push(window.setTimeout(f, ms)); }, clear = () => { timers.forEach(clearTimeout); timers = []; };
  const close = () => { clear(); skip = null; el.hidden = true; el.textContent = ''; closed(); };
  function start(id: string): boolean {
    const res = eco.openPack(id); if (!res) { host.sfx('back'); return false; }
    clear(); current = res.pack; el.hidden = false; el.className = 'open shake'; const quick = still();
    const top = wrapper(res.pack), bot = wrapper(res.pack), pk = h('button', { type: 'button', class: 'op-pack', 'aria-label': `Tear open ${res.pack.name}`, onclick: () => skip?.() }, h('div', { class: 'op-top' }, top), h('div', { class: 'op-bot' }, bot), h('i', { class: 'op-light' }));
    fill(el, pk, h('p', { class: 'op-tip' }, glyph('cross', true), 'Tear it open')); pk.focus({ preventScroll: true });
    host.sfx('packShake');
    if (!quick) pk.animate([0, -5, 6, -8, 9, -7, 10, -11, 8, 0].map((a, i) => ({ transform: `rotate(${a * .55}deg) translate3d(${a}px,${(i % 3 - 1) * 3}px,0) scale(${1 + i * .008})` })), { duration: 1050, easing: 'linear' });
    let torn = false; const tear = () => { if (torn) return; torn = true; clear(); host.sfx('packOpen'); el.className = 'open torn'; skip = () => { clear(); deal(res); }; after(quick ? 0 : 430, () => deal(res)); };
    skip = tear; after(quick ? 300 : 1050, tear); return true;
  }
  function deal(res: PackResult) {
    clear(); skip = null; el.className = 'open dealt'; const n = res.pulls.length, quick = still(); let left = n;
    const title = h('h2', null, 'Pick a card to flip'), foot = h('div', { class: 'op-foot' }), row = h('div', { class: 'cards', 'data-n': n, style: `--n:${n}` });
    const all = h('button', { type: 'button', class: 'btn big' }, glyph('triangle', true), 'Reveal all'), backs: ((fast?: boolean) => void)[] = [];
    const finish = () => {
      const back = res.pulls.reduce((a, p) => a + p.refund, 0), fresh = res.pulls.filter(p => !p.dupe).length;
      title.textContent = fresh === n ? 'All new. Go wear it.' : fresh ? `${fresh} new, ${fmt(back)} coins back` : `Nothing new, ${fmt(back)} coins back`;
      const p = current!, can = eco.canAfford(p.id), again = h('button', { type: 'button', class: 'btn big', disabled: !can, onclick: () => start(p.id) }, 'Open another ', p.daily ? null : price(p.price)), done = h('button', { 'data-done': '', type: 'button', class: 'btn big ' + (can && !p.daily ? 'dim' : ''), onclick: () => { host.sfx('back'); close(); } }, glyph('circle', true), 'Done');
      fill(foot, p.daily ? null : again, done); const f = document.activeElement; if (!f || !el.contains(f) || f.classList.contains('up')) done.focus({ preventScroll: true }); // never on 'Open another': a mashed button must not spend coins
    };
    res.pulls.forEach((p, i) => {
      const it = p.item, r = it.rarity; let open = false;
      const face = h('div', { class: 'cd-face' }, h('div', { class: 'cd-art' }, thumb(it, false, true)), h('div', { class: 'cd-text' }, rarityTag(r), h('b', null, it.name), h('span', null, slotName(it.slot))));
      const btn = h('button', { type: 'button', class: 'cd', 'data-r': r, 'aria-label': `Card ${i + 1}, face down, ${RARITY[r].name}` }, h('div', { class: 'cd-in' }, h('div', { class: 'cd-back' }, h('span', null, 'AR'), h('i')), face));
      const act = h('div', { class: 'cd-act' }), cell = h('div', { class: 'cell', style: `--k:${i}` }, btn, act);
      const flip = (fast = false) => {
        if (open) return; open = true; left--; btn.classList.add('up'); if (fast && r !== 'legendary') btn.classList.add('fast'); btn.setAttribute('aria-label', `${it.name}, ${RARITY[r].name}, ${p.dupe ? `duplicate, ${p.refund} coins back` : 'new'}`);
        host.sfx(r === 'legendary' ? 'revealLegendary' : r === 'epic' ? 'revealEpic' : r === 'rare' ? 'revealRare' : 'revealCommon');
        if (r === 'legendary') moment(it);
        const show = () => { if (p.dupe) { fill(act, h('span', { class: 'dupe' }, 'Duplicate', price('+' + fmt(p.refund)))); host.sfx('coin'); } else fill(act, equipButton(it)); }; after(quick || fast ? 60 : 330, show); if (!left) after(quick || fast ? 80 : 380, finish);
      };
      backs.push(flip); btn.addEventListener('click', () => flip()); row.append(cell);
      if (!quick) cell.animate([{ transform: `translate3d(${(n / 2 - i - .5) * 60}%,30%,0) scale(.35) rotate(${(i - n / 2) * 9}deg)`, opacity: 0 }, { opacity: 1, offset: .35 }, { transform: 'none', opacity: 1 }], { duration: 420, delay: i * 65, easing: 'cubic-bezier(.2,1.1,.3,1)', fill: 'backwards' });
    });
    all.addEventListener('click', () => { all.disabled = true; let k = 0; const go = res.pulls.some(p => p.item.rarity === 'legendary'); backs.forEach(f => { after(quick ? 0 : k++ * (go ? 170 : 95), () => f(true)); }); });
    fill(foot, all); fill(el, title, row, foot, h('div', { class: 'hintbar' }, hints([{ b: 'cross', k: 'Enter', t: 'Flip' }, { b: 'triangle', k: 'T', t: 'Reveal all' }, { b: 'circle', k: 'Esc', t: 'Done' }]))); (row.querySelector('.cd') as HTMLElement).focus({ preventScroll: true });
  }
  function equipButton(it: Item): HTMLElement {
    const track = it.slot === 'track', st = it.slot === 'sticker'; if (track) return h('span', { class: 'dupe ok' }, 'Added to your mix');
    const b: HTMLButtonElement = h('button', { type: 'button', class: 'btn', onclick: () => { const spot = st ? Math.max(0, eco.state.look.stickers.findIndex(x => !x)) : 0; eco.equip(it.slot, it.id, spot); if (!eco.state.seen.includes(it.id)) { eco.state.seen.push(it.id); eco.save(); } host.sfx('equip'); b.textContent = st ? 'On your board' : 'Equipped'; b.disabled = true; b.classList.add('ok'); (el.querySelector<HTMLElement>('.cd:not(.up)') ?? el.querySelector<HTMLElement>('.op-foot .btn:not([disabled])'))?.focus({ preventScroll: true }); } }, st ? 'Stick it on' : 'Equip now'); return b;
  }
  /** A legendary takes the whole screen for a beat. Any tap ends it. */
  function moment(it: Item) {
    const m = h('div', { class: 'moment', onclick: () => m.remove() }, h('i', { class: 'rays' }), h('div', { class: 'mo-in' }, trailSign('legendary'), thumb(it, false, true), h('b', null, it.name), h('span', null, it.blurb ?? 'Legendary'))); el.append(m); after(still() ? 1600 : 2300, () => m.remove());
  }
  return { el, start, close, isOpen: () => !el.hidden, all() { const m = el.querySelector('.moment'); if (m) m.remove(); else if (skip) skip(); else if (el.querySelector('.cd:not(.up)')) el.querySelector<HTMLButtonElement>('.op-foot .btn')?.click(); }, back() { const m = el.querySelector('.moment'); if (m) return m.remove(); if (skip) return skip(); const all = el.querySelector<HTMLButtonElement>('.op-foot .btn'); if (el.querySelector('.cd:not(.up)')) all?.click(); else close(); } };
}
