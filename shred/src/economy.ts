// Coins, packs, missions, saving. Coins come from riding and nothing else: there is no real money anywhere in this game.
//
// TRICK VOCABULARY expected in RunResult.tricks (a map of trick name to how many times it was LANDED in the run). Matching is by
// case-insensitive regex on each key, so 'Backside 540 Indy' as one key counts as a 540, as backside and as an indy.
//   spins     'Backside 180' 'Frontside 360' ... any number that is a multiple of 180; 'Switch' anywhere in the key marks a switch trick
//   flips     'Backflip' 'Frontflip' 'Double Backflip' 'Cork' 'Double cork' (anything with 'flip' or 'cork')
//   grabs     'Indy' 'Melon' 'Method' 'Stalefish' 'Nose grab' 'Tail grab'
//   rails     'Rail' (any key with 'Rail' or 'Boardslide' or '50-50'); metres come from RunResult.railMetres
//   snow      'Butter' 'Butter 360' (never counted as an air spin) 'Nose press' 'Tail press'      other  'Near miss' (count also comes from RunResult.nearMisses)
// Units: maxSpin in degrees, maxAir and time in seconds, topSpeed in mph, railMetres in metres.
import type { Item, Look, Rarity, Slot } from './types';
import { RUNS } from './ui-types';
import type { Medal, MissionView, Pack, PackPull, PackResult, RunId, RunResult, RunReward, SaveState } from './ui-types';
import { CATALOG, DEFAULT_LOOK, STARTERS, getItem } from './catalog';

export const SAVE_KEY = 'arshred-v1';
export const START_COINS = 600;
export const PITY_LIMIT = 30;          // after this many pulls without a legendary the next pull is one
export const PREFER_UNOWNED = 0.7;     // chance that a pull is taken from the unowned items of its rarity
export const REFUND: Record<Rarity, number> = { common: 30, rare: 90, epic: 240, legendary: 700 };
export const STICKER_SPOTS = 4;
export const RARITIES: Rarity[] = ['common', 'rare', 'epic', 'legendary'];
const COIN_CAP = 9_999_999;

export interface Economy {
  state: SaveState;
  /** `odds` are the exact chances of every ordinary pull. The Mixtape's change as tracks are found, and are updated in place. */
  packs: Pack[];
  /** Null if it cannot be opened (coins, daily pack already used, no tracks left). */
  openPack(id: string, now?: number): PackResult | null;
  /** True when openPack(id) would work right now (the daily pack counts as affordable when it is ready). */
  canAfford(id: string): boolean;
  /** Stickers: index 0..3, null clears. Tracks: toggles the track in the playlist (the last one stays). */
  equip(slot: Slot, id: string | null, index?: number): void;
  owns(id: string): boolean;
  /** missionsDone holds the mission TEXTS, ready to print. */
  finishRun(r: RunResult): RunReward;
  freePackReady(now?: number): boolean;
  missions(): MissionView[];
  exportCode(): string; importCode(s: string): boolean;
  onChange(cb: () => void): void;
  /** Pulls left until a legendary is certain: 1 means the next one is. */
  pityLeft(): number;
  /** Call after editing state.settings, state.playlist or state.seen directly. (Also saved when the page is hidden.) */
  save(): void;
}

// ---------------------------------------------------------------- packs
const makePacks = (): Pack[] => [
  { id: 'daily', name: 'Daily Flurry', price: 0, count: 3, daily: true, colors: ['#9fd8f2', '#2a5d8f'], blurb: 'Three pulls, free once a day. It always snows somewhere.', odds: { common: .62, rare: .28, epic: .085, legendary: .015 } },
  { id: 'street', name: 'Street Pack', price: 600, count: 3, colors: ['#f2641e', '#22303f'], blurb: 'Three pulls from everything on the hill.', odds: { common: .58, rare: .29, epic: .105, legendary: .025 } },
  { id: 'storm', name: 'Nor’easter Pack', price: 1500, count: 5, guarantee: 'rare', colors: ['#5f86b8', '#101a33'], blurb: 'Five pulls. At least one is rare or better.', odds: { common: .46, rare: .34, epic: .16, legendary: .04 } },
  { id: 'board', name: 'Board Room', price: 1100, count: 3, slots: ['board', 'sticker'], colors: ['#1e8f8a', '#2a1a14'], blurb: 'Three pulls. Boards and stickers only.', odds: { common: .5, rare: .33, epic: .13, legendary: .04 } },
  { id: 'mixtape', name: 'Mixtape', price: 900, count: 2, slots: ['track', 'trail'], colors: ['#c03a78', '#22124a'], blurb: 'Two pulls. The first is always a track you do not have; no track ever repeats.', odds: { common: .44, rare: .34, epic: .16, legendary: .06 } },
  { id: 'gold', name: 'Golden Token', price: 4000, count: 3, guarantee: 'epic', colors: ['#f2bd3a', '#5a3208'], blurb: 'Three pulls. At least one is epic or legendary.', odds: { common: .28, rare: .4, epic: .25, legendary: .07 } },
];
const MIX_ODDS: Record<Rarity, number> = { common: .44, rare: .34, epic: .16, legendary: .06 };

// ---------------------------------------------------------------- missions
interface Mission { id: string; text: string; target: number; reward: number; sum?: boolean; run?: RunId; get(r: RunResult): number }
/** `sum`: progress adds up over runs. Otherwise it has to happen in one run and progress shows the best attempt. */
const count = (re: RegExp) => (r: RunResult) => { let n = 0; for (const k in r.tricks) if (re.test(k)) n += r.tricks[k] || 0; return n; };
const spins = (deg: number) => (r: RunResult) => {
  let n = 0;
  for (const k in r.tricks) { const m = /butter/i.test(k) ? null : /(\d{3,4})/.exec(k); if (m && +m[1] >= deg) n += r.tricks[k] || 0; }
  return n || (r.maxSpin >= deg ? 1 : 0);
};
const flag = (f: (r: RunResult) => boolean) => (r: RunResult) => f(r) ? 1 : 0;
const GRAB = /indy|melon|method|stalefish|nose ?grab|tail ?grab/i, GRABS = [/indy/i, /melon/i, /method/i, /stalefish/i, /nose ?grab/i, /tail ?grab/i];
const FLIP = /flip|cork/i, RAIL = /rail|boardslide|50-50/i;
const m = (id: string, text: string, target: number, reward: number, get: (r: RunResult) => number, x: { sum?: boolean; run?: RunId } = {}): Mission => ({ id, text, target, reward, get, ...x });
const MISSIONS: Mission[] = [
  // Early ones first: the order is the order they are dealt.
  m('m_360', 'Land a 360', 1, 120, spins(360)),
  m('m_coins40', 'Pick up 40 coins in one run', 40, 120, r => r.coins),
  m('m_grab3', 'Land 3 grabs', 3, 120, count(GRAB), { sum: true }),
  m('m_near5', 'Get 5 near misses in one run', 5, 160, r => r.nearMisses),
  m('m_rail20', 'Ride 20 m of rail in one run', 20, 150, r => r.railMetres),
  m('m_finish3', 'Finish 3 runs', 3, 150, flag(r => r.finished), { sum: true }),
  m('m_speed40', 'Reach 40 mph', 40, 140, r => r.topSpeed),
  m('m_combo3', 'Bank a 3,000 point combo', 3000, 160, r => r.bestCombo),
  m('m_pipe', 'Drop into Draw Seven Pipe and score 8,000', 8000, 180, r => r.score, { run: 'pipe' }),
  m('m_method3', 'Land 3 Methods', 3, 180, count(/method/i), { sum: true }),
  m('m_cleanrow', 'Ride The Row without a fall', 1, 220, flag(r => r.clean && r.finished), { run: 'row' }),
  m('m_mystic', 'Hang on to the end of Mystic Tow', 1, 220, flag(r => r.finished), { run: 'mystic' }),
  m('m_air2', 'Stay in the air for 2 seconds', 2, 180, r => r.maxAir),
  m('m_backflip', 'Land a Backflip', 1, 200, count(/back ?flip/i)),
  m('m_butter5', 'Butter 5 times', 5, 150, count(/butter|press/i), { sum: true }),
  m('m_market', 'Score 12,000 at the Marketplace', 12000, 220, r => r.score, { run: 'market' }),
  m('m_540', 'Land a 540', 1, 200, spins(540)),
  m('m_near25', 'Rack up 25 near misses', 25, 260, r => r.nearMisses, { sum: true }),
  m('m_switch3', 'Land 3 tricks switch', 3, 220, count(/switch/i), { sum: true }),
  m('m_rail60', 'Ride 60 m of rail in one run', 60, 280, r => r.railMetres),
  m('m_coins500', 'Collect 500 coins on the hill', 500, 300, r => r.coins, { sum: true }),
  m('m_speed50', 'Reach 50 mph', 50, 240, r => r.topSpeed),
  m('m_indy5', 'Land 5 Indys', 5, 200, count(/indy/i), { sum: true }),
  m('m_front', 'Land a Frontflip', 1, 240, count(/front ?flip/i)),
  m('m_720', 'Land a 720', 1, 300, spins(720)),
  m('m_combo8', 'Bank an 8,000 point combo', 8000, 320, r => r.bestCombo),
  m('m_grabs4', 'Land 4 different grabs in one run', 4, 280, r => GRABS.filter(g => count(g)(r) > 0).length),
  m('m_air3', 'Stay in the air for 3 seconds', 3, 300, r => r.maxAir),
  m('m_cleanmarket', 'Ride the Marketplace without a fall', 1, 260, flag(r => r.clean && r.finished), { run: 'market' }),
  m('m_stale', 'Land 2 Stalefish in one run', 2, 220, count(/stalefish/i)),
  m('m_rails10', 'Hit 10 rails', 10, 240, count(RAIL), { sum: true }),
  m('m_row22', 'Score 22,000 on The Row', 22000, 350, r => r.score, { run: 'row' }),
  m('m_near10', 'Get 10 near misses in one run', 10, 300, r => r.nearMisses),
  m('m_flips3', 'Land 3 flips in one run', 3, 320, count(FLIP)),
  m('m_melon5', 'Land 5 Melons', 5, 200, count(/melon/i), { sum: true }),
  m('m_clean3', 'Finish 3 runs without a fall', 3, 380, flag(r => r.clean && r.finished), { sum: true }),
  m('m_pipe30', 'Score 30,000 in Draw Seven Pipe', 30000, 400, r => r.score, { run: 'pipe' }),
  m('m_coins120', 'Pick up 120 coins in one run', 120, 280, r => r.coins),
  m('m_mystic22', 'Score 22,000 on Mystic Tow', 22000, 380, r => r.score, { run: 'mystic' }),
  m('m_900', 'Land a 900', 1, 420, spins(900)),
  m('m_speed60', 'Reach 60 mph', 60, 360, r => r.topSpeed),
  m('m_combo20', 'Bank a 20,000 point combo', 20000, 500, r => r.bestCombo),
];
const MISSION_BY_ID = new Map(MISSIONS.map(x => [x.id, x]));
const DEALT = 3;

// ---------------------------------------------------------------- rewards
export const MEDAL_BONUS: Record<Medal, number> = { none: 0, bronze: 100, silver: 250, gold: 550 };
const MEDALS: Medal[] = ['none', 'bronze', 'silver', 'gold'];
export const medalFor = (run: RunId, score: number): Medal => {
  const t = RUNS.find(r => r.id === run)?.medals;
  if (!t || !t[2]) return 'none';
  return score >= t[2] ? 'gold' : score >= t[1] ? 'silver' : score >= t[0] ? 'bronze' : 'none';
};
/** 1 coin per 100 points up to 20,000, 0.6 up to 50,000, then it flattens out. */
export const scoreCoins = (score: number): number => {
  const s = Math.max(0, Number.isFinite(score) ? score : 0) / 100;
  return Math.round(Math.min(s, 200) + Math.max(0, Math.min(s, 500) - 200) * .6 + (s > 500 ? 10 * Math.sqrt(s - 500) * .6 : 0));
};

// ---------------------------------------------------------------- saves
export const dayKey = (t: number): string => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const int = (v: unknown, lo: number, hi: number, dflt: number) => typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.floor(v))) : dflt;
const num = (v: unknown, lo: number, hi: number, dflt: number) => typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : dflt;
const obj = (v: unknown): Record<string, unknown> => v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, unknown> : {};
const strs = (v: unknown): string[] => Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
const oneOf = <T extends string>(v: unknown, all: readonly T[], dflt: T): T => all.includes(v as T) ? v as T : dflt;

/** Turns anything at all into a valid save. Unknown items are dropped, starters are always owned, worn items must be owned. */
export function sanitise(raw: unknown, now = Date.now()): SaveState {
  const s = obj(raw), known = new Set(strs(s.owned).filter(id => getItem(id)));
  for (const id of STARTERS) known.add(id);
  const owned = CATALOG.filter(i => known.has(i.id)).map(i => i.id);
  const L = obj(s.look), wear = (slot: Exclude<Slot, 'sticker' | 'track'>): string => { const id = L[slot]; return typeof id === 'string' && known.has(id) && getItem(id)?.slot === slot ? id : DEFAULT_LOOK[slot]; };
  const stick = Array.isArray(L.stickers) ? L.stickers : DEFAULT_LOOK.stickers;
  const look: Look = {
    character: wear('character'), jacket: wear('jacket'), pants: wear('pants'), headwear: wear('headwear'), goggles: wear('goggles'), board: wear('board'), trail: wear('trail'),
    stickers: Array.from({ length: STICKER_SPOTS }, (_, i) => { const id = stick[i]; return typeof id === 'string' && known.has(id) && getItem(id)?.slot === 'sticker' ? id : null; }),
  };
  const isTrack = (id: string) => known.has(id) && getItem(id)?.slot === 'track';
  let playlist = [...new Set(strs(s.playlist).filter(isTrack))];
  if (!playlist.length) playlist = owned.filter(isTrack);
  const best: SaveState['best'] = {}, b = obj(s.best);
  for (const r of RUNS) { const e = obj(b[r.id]); if (typeof e.score === 'number' && Number.isFinite(e.score) && e.score >= 0) { const score = Math.floor(e.score); best[r.id] = { score, medal: medalFor(r.id, score) }; } }
  const missions: SaveState['missions'] = [];
  for (const x of Array.isArray(s.missions) ? s.missions : []) { const o = obj(x), d = MISSION_BY_ID.get(String(o.id)); if (d && missions.length < DEALT && !missions.some(k => k.id === d.id)) missions.push({ id: d.id, progress: num(o.progress, 0, d.target, 0) }); }
  const set = obj(s.settings), day = typeof s.lastFree === 'string' && /^\d{4}-\d\d-\d\d$/.test(s.lastFree) ? s.lastFree : '';
  const out: SaveState = {
    v: 1, coins: int(s.coins, 0, COIN_CAP, START_COINS), owned, look, playlist, best, runs: int(s.runs, 0, 1e9, 0),
    lastFree: day > dayKey(now + 864e5) ? '' : day,      // a clock that was wrong once must not lock the daily pack for years
    pity: int(s.pity, 0, PITY_LIMIT, 0), missions, missionPool: int(s.missionPool, 0, 1e9, 0),
    settings: { time: oneOf(set.time, ['dusk', 'bluebird', 'night'], 'dusk'), quality: oneOf(set.quality, ['auto', 'high', 'medium', 'low'], 'auto'), music: num(set.music, 0, 1, .7), sfx: num(set.sfx, 0, 1, .8), shuffle: typeof set.shuffle === 'boolean' ? set.shuffle : true },
    seen: [...new Set([...STARTERS, ...strs(s.seen).filter(id => known.has(id))])],
  };
  dealMissions(out);
  return out;
}
function dealMissions(s: SaveState) {
  while (s.missions.length < DEALT) {
    const next = MISSIONS[s.missionPool++ % MISSIONS.length];
    if (!s.missions.some(x => x.id === next.id)) s.missions.push({ id: next.id, progress: 0 });
  }
}

// Save codes: SHRED1.<owned items, 3 characters each>.<everything else, base64url JSON>.<checksum>
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const fnv = (t: string) => { let h = 0x811c9dc5; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193); } return h >>> 0; };
export const itemTag = (id: string) => { const h = fnv(id), v = (h ^ h >>> 18) & 0x3ffff; return B64[v >> 12] + B64[v >> 6 & 63] + B64[v & 63]; };
const check = (t: string) => fnv('row' + t).toString(36).padStart(7, '0');
const enc = (t: string) => btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const dec = (t: string) => atob(t.replace(/-/g, '+').replace(/_/g, '/'));

// ---------------------------------------------------------------- the economy
export function createEconomy(rand: () => number = Math.random, storage?: Storage | null): Economy {
  let store: Storage | null = null;
  try { store = storage === undefined ? (typeof window !== 'undefined' ? window.localStorage : null) : storage; } catch { store = null; }
  const listeners: (() => void)[] = [];
  let raw: unknown = null;
  try {
    const t = store?.getItem(SAVE_KEY);
    if (t) { try { raw = JSON.parse(t); } catch { store?.setItem(SAVE_KEY + '-broken', t); } }
  } catch { /* storage blocked */ }
  const state = sanitise(raw);
  const owned = new Set(state.owned);
  const packs = makePacks(), mix = packs.find(p => p.id === 'mixtape')!;

  const tracksLeft = (r: Rarity) => CATALOG.filter(i => i.slot === 'track' && i.rarity === r && !owned.has(i.id));
  const refreshMix = () => {   // only rarities that still hold an unowned track, so the first pull is always new music
    let sum = 0; for (const r of RARITIES) sum += tracksLeft(r).length ? MIX_ODDS[r] : 0;
    for (const r of RARITIES) mix.odds[r] = sum ? (tracksLeft(r).length ? MIX_ODDS[r] / sum : 0) : MIX_ODDS[r];
    if (!sum) mix.blurb = 'You own every track. Sold out, congratulations.';
  };
  const save = () => { try { store?.setItem(SAVE_KEY, JSON.stringify(state)); } catch { /* full or blocked: play on */ } };
  const changed = () => { state.owned = CATALOG.filter(i => owned.has(i.id)).map(i => i.id); refreshMix(); save(); for (const cb of listeners) try { cb(); } catch (e) { console.error(e); } };
  refreshMix();
  try { if (store && typeof window !== 'undefined') { window.addEventListener('pagehide', save); document.addEventListener('visibilitychange', () => { if (document.hidden) save(); }); } } catch { /* no window */ }

  const pay = (n: number) => { state.coins = Math.min(COIN_CAP, Math.max(0, Math.round(state.coins + (Number.isFinite(n) ? n : 0)))); };
  const rollRarity = (odds: Record<Rarity, number>, floor = 0): Rarity => {
    let sum = 0; for (let i = floor; i < 4; i++) sum += odds[RARITIES[i]];
    let u = rand() * sum;
    for (let i = floor; i < 4; i++) { const w = odds[RARITIES[i]]; if (w > 0 && u < w) return RARITIES[i]; u -= w; }
    for (let i = 3; i >= floor; i--) if (odds[RARITIES[i]] > 0) return RARITIES[i];
    return RARITIES[floor];
  };
  const pick = (pack: Pack, r: Rarity): Item => {
    let pool = CATALOG.filter(i => i.rarity === r && (!pack.slots || pack.slots.includes(i.slot)));
    if (pack.id === 'mixtape') { const t = pool.filter(i => i.slot === 'track' && !owned.has(i.id)); pool = t.length ? t : pool.filter(i => i.slot !== 'track'); }
    const fresh = pool.filter(i => !owned.has(i.id));
    if (fresh.length && rand() < PREFER_UNOWNED) pool = fresh;
    return pool[Math.min(pool.length - 1, Math.floor(rand() * pool.length))];
  };

  const freePackReady = (now = Date.now()) => dayKey(now) > state.lastFree;
  const available = (p: Pack | undefined, now?: number): p is Pack => !!p && (p.daily ? freePackReady(now) : state.coins >= p.price) && (p.id !== 'mixtape' || RARITIES.some(r => tracksLeft(r).length > 0));

  const wearable = ['character', 'jacket', 'pants', 'headwear', 'goggles', 'board', 'trail'] as const;
  const eco: Economy = {
    state, packs,
    canAfford: id => available(packs.find(p => p.id === id)),
    openPack(id, now = Date.now()) {
      const pack = packs.find(p => p.id === id);
      if (!available(pack, now)) return null;
      if (pack.daily) state.lastFree = dayKey(now); else pay(-pack.price);
      const odds = { ...pack.odds }, floor = pack.guarantee ? RARITIES.indexOf(pack.guarantee) : 0, pulls: PackPull[] = [];
      let best = 0;
      for (let i = 0; i < pack.count; i++) {
        const last = i === pack.count - 1;
        const r = state.pity >= PITY_LIMIT ? 'legendary' : rollRarity(odds, last && best < floor ? floor : 0);
        const item = pick(pack, r), dupe = owned.has(item.id), refund = dupe ? REFUND[r] : 0;
        best = Math.max(best, RARITIES.indexOf(r));
        state.pity = r === 'legendary' ? 0 : state.pity + 1;
        if (dupe) pay(refund); else { owned.add(item.id); if (item.slot === 'track' && !state.playlist.includes(item.id)) state.playlist.push(item.id); }
        pulls.push({ item, dupe, refund });
      }
      const result = { pack: { ...pack, odds }, pulls };
      changed();
      return result;
    },
    equip(slot, id, index = 0) {
      if (id !== null && (!owned.has(id) || getItem(id)?.slot !== slot)) return;
      if (slot === 'sticker') { if (!Number.isInteger(index) || index < 0 || index >= STICKER_SPOTS) return; state.look.stickers[index] = id; }
      else if (id === null) return;
      else if (slot === 'track') { const i = state.playlist.indexOf(id); if (i < 0) state.playlist.push(id); else if (state.playlist.length > 1) state.playlist.splice(i, 1); }
      else { const s = wearable.find(w => w === slot); if (s) state.look[s] = id; }
      changed();
    },
    owns: id => owned.has(id),
    finishRun(r) {
      const lines: RunReward['lines'] = [], add = (label: string, coins: number) => { if (coins > 0) lines.push({ label, coins: Math.round(coins) }); };
      const score = Math.max(0, Math.floor(Number.isFinite(r.score) ? r.score : 0)), info = RUNS.find(x => x.id === r.run), done = r.finished || r.run === 'free';
      const base = scoreCoins(score);
      add('Coins picked up', int(r.coins, 0, 5000, 0));
      add('Score', base);
      if (r.clean && done && score > 0) add('Clean run', base * .5);
      if (r.finished) add('Finished', 60);
      const prev = state.best[r.run], medal = medalFor(r.run, score), had = prev?.medal ?? 'none', newBest = score > 0 && score > (prev?.score ?? 0);
      if (MEDALS.indexOf(medal) > MEDALS.indexOf(had)) add(`First ${medal} on ${info?.name ?? 'this run'}`, MEDAL_BONUS[medal] - MEDAL_BONUS[had]);
      if (newBest) state.best[r.run] = { score, medal };
      const missionsDone: string[] = [];
      for (const slot of state.missions) {
        const d = MISSION_BY_ID.get(slot.id); if (!d || (d.run && d.run !== r.run)) continue;
        const got = Math.max(0, d.get(r) || 0);
        slot.progress = Math.min(d.target, d.sum ? slot.progress + got : Math.max(slot.progress, got));
        if (slot.progress >= d.target) { missionsDone.push(d.text); add(d.text, d.reward); }
      }
      state.missions = state.missions.filter(x => x.progress < (MISSION_BY_ID.get(x.id)?.target ?? 0));
      dealMissions(state);
      const total = lines.reduce((a, l) => a + l.coins, 0);
      state.runs++; pay(total); changed();
      return { lines, total, medal, newBest, missionsDone };
    },
    freePackReady,
    missions: () => state.missions.map(x => { const d = MISSION_BY_ID.get(x.id)!; return { id: d.id, text: d.text, progress: Math.floor(x.progress * 10) / 10, target: d.target, reward: d.reward, done: x.progress >= d.target }; }),
    exportCode() {
      const { owned: _o, seen: _s, v: _v, ...rest } = state;
      const body = `${state.owned.map(itemTag).join('')}.${enc(JSON.stringify(rest))}`;
      return `SHRED1.${body}.${check(body)}`;
    },
    importCode(code) {
      try {
        const p = String(code).replace(/\s+/g, '').split('.');
        if (p.length !== 4 || p[0] !== 'SHRED1' || check(p[1] + '.' + p[2]) !== p[3]) return false;
        const tags = new Set(p[1].match(/.{3}/g) ?? []), ids = CATALOG.filter(i => tags.has(itemTag(i.id))).map(i => i.id);
        const next = sanitise({ ...obj(JSON.parse(dec(p[2]))), owned: ids, seen: ids });
        Object.assign(state, next); owned.clear(); for (const id of next.owned) owned.add(id);
        changed(); return true;
      } catch { return false; }
    },
    onChange(cb) { listeners.push(cb); },
    pityLeft: () => PITY_LIMIT - state.pity + 1,
    save,
  };
  save();
  return eco;
}
export const MISSION_COUNT = MISSIONS.length;
