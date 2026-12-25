import { RUNS } from '../src/ui-types';
import { test } from 'node:test';
import assert from 'node:assert/strict';

// A canvas that accepts everything and checks that no NaN ever reaches it.
let drawn = 0, bad = '';
const okNum = (a: unknown[], what: string) => { drawn++; for (const v of a) if (typeof v === 'number' && !Number.isFinite(v)) bad ||= what + '(' + a.join(', ') + ')'; };
const COLOR = /^(#[0-9a-f]{3}|#[0-9a-f]{6}|rgba?\([-\d., e]+\)|hsla?\([^)]+\))$/i;
const gradient = () => ({ addColorStop(p: number, c: string) { okNum([p], 'addColorStop'); if (p < 0 || p > 1 || !COLOR.test(c)) bad ||= `stop ${p} ${c}`; } });
class FakePath { constructor(d?: unknown) { if (typeof d === 'string' && /NaN|undefined/.test(d)) bad ||= 'path ' + d.slice(0, 80); return new Proxy(this, { get: (_t, k) => (...a: unknown[]) => okNum(a, String(k)) }); } }
function fakeContext(): CanvasRenderingContext2D {
  const st: Record<string, unknown> = { canvas: { width: 1, height: 1 } }; let depth = 0;
  return new Proxy(st, {
    get(t, k: string) {
      if (k in t) return t[k];
      if (k === 'depth') return depth;
      if (k === 'save') return () => { depth++; }; if (k === 'restore') return () => { depth--; };
      if (/^create(Linear|Radial|Conic)Gradient$/.test(k)) return (...a: unknown[]) => { okNum(a, k); if (k === 'createRadialGradient' && ((a[2] as number) < 0 || (a[5] as number) < 0)) bad ||= 'negative radius'; return gradient(); };
      if (k === 'createPattern') return () => ({}); if (k === 'createImageData') return (w: number, h: number) => ({ data: new Uint8ClampedArray(Math.round(w) * Math.round(h) * 4) });
      if (k === 'arc' || k === 'ellipse') return (...a: unknown[]) => { okNum(a, k); if ((a[2] as number) < 0) bad ||= k + ' radius ' + a[2]; };
      return (...a: unknown[]) => okNum(a, k);
    },
    set(t, k: string, v) { t[k] = v; if ((k === 'fillStyle' || k === 'strokeStyle') && typeof v === 'string' && !COLOR.test(v)) bad ||= `${k} ${v}`; if (k === 'lineWidth' && !(v >= 0)) bad ||= 'lineWidth ' + v; return true; },
  }) as unknown as CanvasRenderingContext2D;
}
Object.assign(globalThis, { Path2D: FakePath, document: { createElement: () => { const c = fakeContext(); return { width: 0, height: 0, getContext: () => c }; } } });

const { CATALOG, DEFAULT_LOOK, STARTERS, getItem } = await import('../src/catalog');
const E = await import('../src/economy');
const { createEconomy, RARITIES, REFUND, PITY_LIMIT, SAVE_KEY, START_COINS, itemTag, sanitise, scoreCoins, dayKey, MEDAL_BONUS } = E;
const art = await import('../src/art');
import type { Rarity, Slot } from '../src/types';
import type { RunResult } from '../src/ui-types';

const rng = (a: number) => () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const memory = (init: Record<string, string> = {}) => { const m = new Map(Object.entries(init)); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, removeItem: (k: string) => { m.delete(k); }, clear: () => m.clear(), key: () => null, get length() { return m.size; }, map: m } as unknown as Storage & { map: Map<string, string> }; };
const run = (x: Partial<RunResult> = {}): RunResult => ({ run: 'row', score: 0, time: 60, finished: true, clean: false, falls: 1, bestCombo: 0, coins: 0, tricks: {}, maxAir: 0, maxSpin: 0, topSpeed: 0, nearMisses: 0, railMetres: 0, ...x });
const total = (r: { lines: { coins: number }[] }) => r.lines.reduce((a, l) => a + l.coins, 0);

test('catalog: ids, visuals, spread and starters', () => {
  assert.equal(new Set(CATALOG.map(i => i.id)).size, CATALOG.length); assert.equal(new Set(CATALOG.map(i => i.name)).size, CATALOG.length); assert.equal(new Set(CATALOG.map(i => itemTag(i.id))).size, CATALOG.length, 'save tags must be unique');
  const kind: Record<Slot, string> = { character: 'character', jacket: 'fabric', pants: 'fabric', headwear: 'head', goggles: 'goggles', board: 'board', sticker: 'sticker', track: 'track', trail: 'trail' };
  const want: Record<Slot, number> = { character: 10, jacket: 24, pants: 16, headwear: 16, goggles: 12, board: 22, sticker: 24, track: 12, trail: 10 };
  for (const s of Object.keys(want) as Slot[]) { const l = CATALOG.filter(i => i.slot === s); assert.equal(l.length, want[s], s); assert.ok(l.some(i => STARTERS.includes(i.id)), 'starter for ' + s); }
  for (const i of CATALOG) { assert.equal(i.visual.kind, kind[i.slot]); assert.ok(i.blurb && i.blurb.length < 90, i.id); const colors = JSON.stringify(i.visual).match(/#[^"]*/g) ?? []; for (const c of colors) assert.match(c, /^#[0-9a-f]{6}$/i, i.id); }
  assert.equal(new Set(CATALOG.flatMap(i => i.visual.kind === 'head' ? [i.visual.shape] : [])).size, 9); assert.equal(new Set(CATALOG.flatMap(i => i.visual.kind === 'fabric' ? [i.visual.pattern] : [])).size, 16);
  const share = (r: Rarity) => CATALOG.filter(i => i.rarity === r).length / CATALOG.length; assert.ok(Math.abs(share('common') - .45) < .04 && Math.abs(share('rare') - .30) < .04 && Math.abs(share('epic') - .17) < .03 && Math.abs(share('legendary') - .08) < .02);
  for (const id of [...STARTERS, ...Object.values(DEFAULT_LOOK).flat()]) if (id) assert.ok(getItem(id), id); for (const id of ['t_drift', 't_vert', 't_floors']) assert.ok(STARTERS.includes(id));
  for (const id of Object.values(DEFAULT_LOOK).flat()) if (id) assert.ok(STARTERS.includes(id), id + ' must be owned');
});

test('every item paints without an error or a bad number', () => {
  for (const i of CATALOG) {
    const v = i.visual, go = (what: string, f: (c: CanvasRenderingContext2D) => void) => { const c = fakeContext(); drawn = 0; bad = ''; f(c); assert.equal(bad, '', `${i.id} ${what}`); assert.ok(drawn > 5, `${i.id} ${what} drew nothing`); assert.equal((c as unknown as { depth: number }).depth, 0, `${i.id} ${what} leaves the context saved`); };
    go('icon', c => art.paintIcon(c, 192, i)); if (v.kind === 'fabric') go('fabric', c => art.paintFabric(c, 256, v)); if (v.kind === 'sticker') { assert.ok(art.STICKER_ART[v.art], v.art); go('sticker', c => art.paintSticker(c, 256, v)); }
    if (v.kind === 'board') { assert.ok(art.BOARD_ART[v.art], v.art); go('top', c => art.paintBoard(c, 512, 2048, v)); go('base', c => art.paintBoardBase(c, 512, 2048, v)); }
  }
});

test('published odds are the odds used, over 200k pulls', () => {
  const eco = createEconomy(rng(11), null), pack = eco.packs.find(p => p.id === 'street')!, n: Record<Rarity, number> = { common: 0, rare: 0, epic: 0, legendary: 0 }; let pulls = 0;
  assert.ok(!pack.guarantee);
  while (pulls < 200_000) { eco.state.coins = 1e6; eco.state.pity = 0; for (const p of eco.openPack('street')!.pulls) { n[p.item.rarity]++; pulls++; } }
  for (const r of RARITIES) assert.ok(Math.abs(n[r] / pulls - pack.odds[r]) < .004, `${r} ${n[r] / pulls} vs ${pack.odds[r]}`);
  for (const p of eco.packs) assert.ok(Math.abs(RARITIES.reduce((a, r) => a + p.odds[r], 0) - 1) < 1e-9, p.id);
});

test('guarantees hold and slots are respected', () => {
  const eco = createEconomy(rng(5), null);
  for (let k = 0; k < 4000; k++) { eco.state.coins = 1e6; eco.state.pity = 0; const s = eco.openPack('storm')!, g = eco.openPack('gold')!, b = eco.openPack('board')!; assert.equal(s.pulls.length, 5); assert.ok(s.pulls.some(p => p.item.rarity !== 'common')); assert.ok(g.pulls.some(p => p.item.rarity === 'epic' || p.item.rarity === 'legendary')); assert.ok(b.pulls.every(p => p.item.slot === 'board' || p.item.slot === 'sticker')); }
});

test('pity: a legendary is certain after 30 dry pulls', () => {
  const eco = createEconomy(() => 0, null); let dry = 0, seen = 0;   // rand 0 always rolls common
  for (let k = 0; k < 40; k++) { eco.state.coins = 1e6; for (const p of eco.openPack('street')!.pulls) { if (p.item.rarity === 'legendary') { assert.equal(dry, PITY_LIMIT); dry = 0; seen++; } else dry++; } } assert.ok(seen >= 3);
const e2 = createEconomy(rng(2), null); let since = 0, longest = 0; for (let k = 0; k < 20000; k++) { e2.state.coins = 1e6; for (const p of e2.openPack('street')!.pulls) { since = p.item.rarity === 'legendary' ? 0 : since + 1; longest = Math.max(longest, since); } assert.equal(e2.state.pity, since); assert.equal(e2.pityLeft(), PITY_LIMIT - since + 1); } assert.equal(longest, PITY_LIMIT);
});

test('duplicates refund, new items are owned, the balance adds up', () => {
  const eco = createEconomy(rng(8), null); let dupes = 0;
  for (let k = 0; k < 400; k++) { eco.state.coins = 5000; const had = new Set(eco.state.owned), r = eco.openPack('storm')!; let refund = 0; for (const p of r.pulls) { assert.equal(p.dupe, had.has(p.item.id)); assert.equal(p.refund, p.dupe ? REFUND[p.item.rarity] : 0); refund += p.refund; dupes += +p.dupe; had.add(p.item.id); assert.ok(eco.owns(p.item.id)); } assert.equal(eco.state.coins, 5000 - 1500 + refund); }
  assert.ok(dupes > 100); assert.equal(eco.state.owned.length, CATALOG.length);
});

test('unowned items are preferred', () => { let fresh = 0, n = 0; for (let s = 0; s < 300; s++) { const e = createEconomy(rng(s), null); for (const p of e.openPack('street')!.pulls) { n++; fresh += +!p.dupe; } } assert.ok(fresh / n > .9, String(fresh / n)); });

test('mixtape: every pack has a new track, never a repeat, sold out at the end, odds stay honest', () => {
  for (let s = 0; s < 60; s++) { const e = createEconomy(rng(s), null), mix = e.packs.find(p => p.id === 'mixtape')!; let packs = 0;
    while (e.canAfford('mixtape') || packs === 0) { e.state.coins = 1e5; if (s % 2) e.state.pity = 0; const before = { ...mix.odds }, r = e.openPack('mixtape')!; assert.deepEqual(r.pack.odds, before); assert.ok(!r.pulls[0].dupe && r.pulls[0].item.slot === 'track', r.pulls[0].item.id); assert.ok(r.pulls.every(p => p.item.slot === 'trail' || (p.item.slot === 'track' && !p.dupe))); assert.ok(++packs < 12); }
    assert.equal(CATALOG.filter(i => i.slot === 'track' && e.owns(i.id)).length, 12); e.state.coins = 1e5; assert.equal(e.openPack('mixtape'), null); assert.equal(e.state.coins, 1e5); assert.equal(e.state.playlist.length, 12); }
});

test('daily pack: once per local calendar day', () => {
  const e = createEconomy(rng(1), null), day = new Date(2026, 11, 24, 23, 59).getTime(); assert.ok(e.freePackReady(day)); const c = e.state.coins, r = e.openPack('daily', day)!; assert.equal(r.pulls.length, 3); assert.ok(e.state.coins >= c);
  assert.ok(!e.freePackReady(day)); assert.equal(e.openPack('daily', day), null); assert.ok(e.freePackReady(day + 2 * 60e3)); assert.ok(!e.freePackReady(day - 864e5), 'turning the clock back gives nothing'); assert.ok(e.openPack('daily', day + 2 * 60e3));
  assert.equal(sanitise({ lastFree: '2099-01-01' }, day).lastFree, ''); assert.equal(sanitise({ lastFree: dayKey(day) }, day).lastFree, dayKey(day));
});

test('coins never go negative and packs cannot be opened on credit', () => {
  const e = createEconomy(rng(3), null); assert.equal(e.state.coins, START_COINS); assert.ok(e.canAfford('street')); e.state.coins = 599; assert.ok(!e.canAfford('street')); assert.equal(e.openPack('street'), null); assert.equal(e.openPack('nope'), null); assert.equal(e.state.coins, 599);
  e.finishRun(run({ score: NaN, coins: -50 })); e.finishRun(run({ score: -9, coins: Infinity })); assert.ok(e.state.coins >= 599 && Number.isInteger(e.state.coins)); for (let i = 0; i < 300; i++) { e.openPack(['street', 'storm', 'board', 'mixtape', 'gold'][i % 5]); assert.ok(e.state.coins >= 0); }
});

test('run rewards land in the intended range', () => {
  const pay = (x: Partial<RunResult>, warm = 0) => { const e = createEconomy(rng(1), null); e.state.missions = [{ id: 'm_combo20', progress: 0 }, { id: 'm_900', progress: 0 }, { id: 'm_speed60', progress: 0 }]; if (warm) e.state.best.row = { score: warm, medal: 'gold' }; const c = e.state.coins, r = e.finishRun(run(x)); assert.equal(r.total, total(r)); assert.equal(e.state.coins, c + r.total); return r; };
  for (const x of [{ score: 10000, coins: 90 }, { score: 14000, coins: 80 }, { score: 14000, coins: 90, clean: true }, { score: 20000, coins: 100, clean: true }]) { const t = pay(x, 60000).total; assert.ok(t >= 225 && t <= 465, JSON.stringify(x) + ' ' + t); }
  const great = pay({ score: 48000, coins: 210, clean: true }, 60000).total; assert.ok(great > 780 && great < 1000, String(great)); assert.ok(pay({ score: 2000, coins: 15, finished: false }, 60000).total < 60); assert.ok(scoreCoins(1e9) < 1e5 && scoreCoins(50000) < 2 * scoreCoins(25000));
});

test('medals pay once, bests are kept', () => {
  const e = createEconomy(rng(1), null); let r = e.finishRun(run({ score: 9500 })); assert.equal(r.medal, 'bronze'); assert.ok(r.newBest); assert.ok(r.lines.some(l => /bronze/.test(l.label) && l.coins === MEDAL_BONUS.bronze)); r = e.finishRun(run({ score: 9400 })); assert.ok(!r.newBest && !r.lines.some(l => /First/.test(l.label))); r = e.finishRun(run({ score: 46000 })); assert.ok(r.lines.some(l => /gold/.test(l.label) && l.coins === MEDAL_BONUS.gold - MEDAL_BONUS.bronze)); assert.deepEqual(e.state.best.row, { score: 46000, medal: 'gold' }); assert.equal(e.finishRun(run({ run: 'free', score: 90000, finished: false })).medal, 'none');
});

test('missions: vocabulary, sums, single-run bests, rotation', () => {
  const e = createEconomy(rng(1), null), set = (id: string) => { e.state.missions = [{ id, progress: 0 }, ...['m_900', 'm_combo20', 'm_speed60'].filter(x => x !== id).slice(0, 2).map(x => ({ id: x, progress: 0 }))]; }, done = (id: string, x: Partial<RunResult>) => { set(id); const text = e.missions()[0].text; return e.finishRun(run(x)).missionsDone.includes(text); };
  assert.ok(done('m_720', { tricks: { 'Backside 720': 1 } })); assert.ok(done('m_720', { tricks: { 'Switch Frontside 1080 Indy': 1 } })); assert.ok(!done('m_720', { tricks: { 'Backside 540': 2 } })); assert.ok(!done('m_360', { tricks: { 'Butter 360': 1 } })); assert.ok(done('m_flips3', { tricks: { Cork: 1, 'Double cork': 1, Backflip: 1 } })); assert.ok(done('m_near5', { nearMisses: 5 })); assert.ok(done('m_cleanrow', { clean: true })); assert.ok(!done('m_cleanrow', { clean: true, run: 'market' })); assert.ok(done('m_backflip', { tricks: { Backflip: 1 } })); assert.ok(!done('m_backflip', { tricks: { Frontflip: 1 } })); assert.ok(done('m_grabs4', { tricks: { Indy: 1, Melon: 1, Method: 2, 'Nose grab': 1 } })); assert.ok(done('m_butter5', { tricks: { Butter: 5 } })); assert.ok(done('m_speed50', { topSpeed: 50.2 })); assert.ok(done('m_rail60', { railMetres: 61 })); assert.ok(done('m_mystic', { run: 'mystic' }));
  set('m_method3'); e.finishRun(run({ tricks: { Method: 2 } })); assert.equal(e.missions().find(m => m.id === 'm_method3')!.progress, 2); assert.equal(e.finishRun(run({ tricks: { 'Backside 360 Method': 1 } })).missionsDone.length, 1); set('m_rail20'); e.finishRun(run({ railMetres: 12 })); e.finishRun(run({ railMetres: 11 })); assert.equal(e.missions().find(m => m.id === 'm_rail20')!.progress, 12);
  assert.ok(E.MISSION_COUNT >= 40); const f = createEconomy(rng(1), null), ids = new Set<string>(); for (let i = 0; i < 1500; i++) { const v = f.missions(); assert.equal(v.length, 3); assert.equal(new Set(v.map(m => m.id)).size, 3); assert.ok(v.every(m => !m.done && m.reward > 0)); v.forEach(m => ids.add(m.id)); f.finishRun(run({ run: RUNS[i % RUNS.length].id, gaps: ['G1', 'G2', 'G3'], finished: true, percent: 1, score: 60000, clean: true, bestCombo: 30000, coins: 200, maxAir: 4, maxSpin: 1080, topSpeed: 70, nearMisses: 20, railMetres: 90, tricks: { 'Switch Backside 1080': 5, Backflip: 3, Frontflip: 3, Indy: 5, Melon: 5, Method: 5, Stalefish: 5, Butter: 5, '50-50': 10, Boardslide: 3, Lipslide: 3, 'Switch-up Boardslide': 2, 'Nose press': 2, 'Tweaked Mute': 3, 'Indy to Melon': 2, 'Double cork 1080 Japan': 2, 'Powder slash': 9, 'Tree shave': 20, 'Cliff drop 70 ft': 1, Geyser: 1, 'Hand plant': 1, 'Pipe air 24 ft': 1, Bonk: 2, 'Dodged ski patrol': 1, 'Outran the avalanche': 1 } })); } assert.ok(ids.size >= E.MISSION_COUNT - 3, String(ids.size));   // the three rarest wait behind another hard one
});

test('equip only what is owned; stickers have four spots; the playlist never empties', () => {
  const e = createEconomy(rng(1), null); e.equip('jacket', 'j_gold'); assert.equal(e.state.look.jacket, DEFAULT_LOOK.jacket); e.equip('jacket', 'p_khaki'); assert.equal(e.state.look.jacket, DEFAULT_LOOK.jacket); e.equip('jacket', 'j_depot'); assert.equal(e.state.look.jacket, 'j_depot'); e.equip('sticker', 's_cone', 3); e.equip('sticker', null, 0); e.equip('sticker', 's_cone', 9); assert.deepEqual(e.state.look.stickers, [null, null, null, 's_cone']); for (const t of ['t_drift', 't_vert', 't_floors']) e.equip('track', t); assert.equal(e.state.playlist.length, 1); assert.ok(DEFAULT_LOOK.stickers[0], 'the default look is not shared state');
});

test('save, reload, codes', () => {
  const s = memory(), e = createEconomy(rng(4), s); let calls = 0; e.onChange(() => calls++); e.state.coins = 20000; e.openPack('storm'); e.openPack('gold'); e.equip('jacket', 'j_depot'); e.finishRun(run({ score: 23000, coins: 40 })); assert.equal(calls, 4); e.state.settings.time = 'night'; e.save();
  const again = createEconomy(rng(9), s); assert.deepEqual(again.state, e.state); const code = e.exportCode(); assert.match(code, /^[\w.-]+$/); assert.ok(code.length < 1800, String(code.length));
  const other = createEconomy(rng(1), null); assert.ok(other.importCode(' ' + code.slice(0, 40) + '\n' + code.slice(40))); assert.deepEqual({ ...other.state, seen: [] }, { ...e.state, seen: [] }); assert.ok(e.state.owned.every(id => other.owns(id)));
  const before = JSON.stringify(other.state); for (const b of ['', 'hello', code.slice(0, -1), code.replace('SHRED1', 'SHRED2'), code.slice(0, 30) + (code[30] === 'A' ? 'B' : 'A') + code.slice(31), '....']) assert.equal(other.importCode(b), false, b.slice(0, 12)); assert.equal(JSON.stringify(other.state), before);
});

test('corrupt and hostile saves recover', () => {
  for (const raw of ['{', 'null', '[]', '7', '"x"', '{"coins":"lots","owned":5,"look":null}', '{"coins":-40}', '{"coins":1e999}', JSON.stringify({ v: 9, coins: 12.7, owned: ['j_gold', 'nope', 4, 'j_gold'], look: { jacket: 'j_gold', pants: 'j_gold', stickers: ['s_heart', 's_cone'] }, playlist: ['x'], missions: [{ id: 'gone' }, { id: 'm_360', progress: 99 }, 3], best: { row: { score: 'a' }, pipe: { score: 13000, medal: 'gold' } }, settings: { music: 9, time: 'noon' }, pity: 900 })]) {
    const s = memory({ [SAVE_KEY]: raw }), e = createEconomy(rng(1), s); assert.ok(e.state.coins >= 0 && Number.isInteger(e.state.coins)); assert.equal(e.missions().length, 3); assert.ok(STARTERS.every(id => e.owns(id))); assert.ok(e.state.playlist.length > 0); assert.equal(e.state.look.stickers.length, 4); assert.ok(e.state.settings.music <= 1); assert.ok(e.openPack('daily'));
  }
  const s = memory({ [SAVE_KEY]: JSON.stringify({ owned: ['j_gold'], look: { jacket: 'j_gold', pants: 'j_gold' }, best: { pipe: { score: 13000, medal: 'gold' } } }) }), e = createEconomy(rng(1), s); assert.equal(e.state.look.jacket, 'j_gold'); assert.equal(e.state.look.pants, DEFAULT_LOOK.pants); assert.equal(e.state.best.pipe!.medal, 'bronze');
  const broken = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } } as unknown as Storage; const b = createEconomy(rng(1), broken); b.finishRun(run({ score: 5000 })); assert.ok(b.openPack('street'));
});
