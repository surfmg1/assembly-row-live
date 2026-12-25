// Coins, packs, missions, saving. Coins come from riding and nothing else: there is no real money anywhere in this game.
//
// TRICK VOCABULARY expected in RunResult.tricks (a map of trick name to how many times it was LANDED in the run; ride.ts writes it).
// Matching is by case-insensitive regex on each key, so 'Backside 540 Indy' as one key counts as a 540, as backside and as an indy.
//   spins     'Backside 180' 'Frontside 360' 'Cork 720 Mute' 'Double cork 1080' ... any multiple of 180; a leading 'Switch' marks a switch trick
//   flips     'Backflip' 'Frontflip' 'Double Backflip' 'Cork' 'Double cork' 'Triple cork' (anything with 'flip' or 'cork')
//   grabs     'Indy' 'Melon' 'Method' 'Stalefish' 'Nose grab' 'Tail grab' 'Mute' 'Roast beef' 'Japan' 'Crail' 'Seatbelt' 'Rocket air';
//             'Tweaked Method' when boned out, 'Indy to Melon' for two grabs in one jump
//   rails     '50-50' 'Boardslide' 'Lipslide' 'Nose press' 'Tail press', each maybe followed by the rail's name and maybe led by 'Switch-up '
//             (a switch-up is not a switch trick); metres come from RunResult.railMetres
//   snow      'Butter' 'Butter 360' (never counted as an air spin) 'Powder slash' 'Tree shave' 'Cliff drop 40 ft' 'Geyser' 'Hand plant' 'Pipe air 24 ft' 'Bonk' 'Smash'
//   people    'Near miss' 'Plow near miss' 'Cleared it' 'Car hop' 'Plow hop' 'Leapfrog' (count also comes from RunResult.nearMisses)
//   trouble   'Dodged ski patrol' 'Dodged the rangers' 'Dodged security' 'Dodged the drones' 'Outran the avalanche'
//   gaps      the gap's own name; RunResult.gaps lists them. Gap names are never read as tricks, whatever words they contain.
// Units: maxSpin in degrees, maxAir and time in seconds, topSpeed in mph, railMetres in metres.
import type { Item, Look, Rarity, Slot } from './types';
import { RUNS, levelOf } from './ui-types';
import type { Grade } from './level-types';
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
/** The player's own songs live in the browser, not in the catalogue. */
const isOwn = (id: string) => id.length < 120 && /^own_[\w.-]+$/.test(id);

export interface Economy {
  state: SaveState;
  /** `odds` are the exact chances of every ordinary pull. The Mixtape's change as tracks are found, and are updated in place. */
  packs: Pack[];
  /** Null if it cannot be opened (coins, daily pack already used, no tracks left). */
  openPack(id: string, now?: number): PackResult | null;
  /** True when openPack(id) would work right now (the daily pack counts as affordable when it is ready). */
  canAfford(id: string): boolean;
  /** Stickers: index 0..3, null clears. Tracks: toggles the track in the playlist (the last one stays); the player's own songs ('own_...') need not be owned. */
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
interface Mission { id: string; text: string; target: number; reward: number; sum?: boolean; run?: RunId; hard?: boolean; get(r: RunResult): number }
type Extra = { sum?: boolean; run?: RunId; hard?: boolean };
/** Landed tricks by name, without the names of gaps. */
const each = (r: RunResult, f: (name: string, n: number) => void) => { for (const k in r.tricks) if (!r.gaps?.includes(k)) f(k, r.tricks[k] || 0); };
const count = (re: RegExp) => (r: RunResult) => { let n = 0; each(r, (k, q) => { if (re.test(k)) n += q; }); return n; };
const spins = (deg: number, also = /./) => (r: RunResult) => {
  let n = 0;
  each(r, (k, q) => { const x = /butter|\bft\b/i.test(k) || !also.test(k) ? null : /\b(\d{3,4})\b/.exec(k); if (x && +x[1] >= deg && +x[1] % 180 === 0) n += q; });
  return n || (also.source === '.' && r.maxSpin >= deg ? 1 : 0);
};
/** Biggest number of feet in a trick such as 'Cliff drop 40 ft'. */
const feet = (re: RegExp) => (r: RunResult) => { let n = 0; each(r, k => { const x = re.test(k) ? /(\d+) ft/i.exec(k) : null; if (x) n = Math.max(n, +x[1]); }); return n; };
const flag = (f: (r: RunResult) => boolean) => (r: RunResult) => f(r) ? 1 : 0;
const down = flag(r => r.finished), pct = (r: RunResult) => r.finished ? 100 : Math.floor(100 * num(r.percent, 0, 1, 0));
export const GRABS = [/\bindy\b/i, /\bmelon\b/i, /\bmethod\b/i, /\bstalefish\b/i, /nose ?grab/i, /tail ?grab/i, /\bmute\b/i, /roast ?beef/i, /\bjapan\b/i, /\bcrail\b/i, /seat ?belt/i, /rocket ?air/i];
const GRAB = new RegExp(GRABS.map(g => g.source).join('|'), 'i'), FLIP = /flip|\bcork/i, CORK = /\bcork/i, RAIL = /rail|boardslide|lipslide|50-50|nose press|tail press/i;
const kinds = (r: RunResult) => GRABS.filter(g => count(g)(r) > 0).length;
const m = (id: string, text: string, target: number, reward: number, get: (r: RunResult) => number, x: Extra = {}): Mission => ({ id, text, target, reward, get, ...x });
/** The order is the order they are dealt: friendly ones first, every place in turn. `hard` ones may take a while, so only one of those is out at a time. */
const MISSIONS: Mission[] = [
  m('m_360', 'Land a 360', 1, 120, spins(360)),
  m('n_bigbear', 'Make it down Big Bear', 1, 150, down, { run: 'bigbear' }),
  m('m_coins40', 'Pick up 40 coins in one run', 40, 120, r => r.coins),
  m('m_grab3', 'Land 3 grabs', 3, 120, count(GRAB), { sum: true }),
  m('n_5050', 'Land a 50-50', 1, 120, count(/50-50/)),
  m('m_near5', 'Get 5 near misses in one run', 5, 160, r => r.nearMisses),
  m('n_slash3', 'Throw 3 powder slashes', 3, 140, count(/powder slash/i), { sum: true }),
  m('m_rail20', 'Ride 20 m of rail in one run', 20, 150, r => r.railMetres),
  m('n_trees10', 'Shave 10 trees', 10, 150, count(/tree shave/i), { sum: true }),
  m('m_finish3', 'Finish 3 runs', 3, 150, down, { sum: true }),
  m('n_bonk', 'Bonk something with the board', 1, 150, count(/\bbonk/i)),
  m('m_speed40', 'Reach 40 mph', 40, 140, r => r.topSpeed),
  m('n_boardslide', 'Land a Boardslide', 1, 150, count(/boardslide/i)),
  m('m_combo3', 'Bank a 3,000 point combo', 3000, 160, r => r.bestCombo),
  m('n_mute2', 'Land 2 Mutes', 2, 160, count(/\bmute\b/i), { sum: true }),
  m('m_pipe', 'Drop into Draw Seven Pipe and score 8,000', 8000, 180, r => r.score, { run: 'pipe' }),
  m('n_colorado', 'Reach the lodge at Aspen Highlands', 1, 240, down, { run: 'colorado' }),
  m('m_method3', 'Land 3 Methods', 3, 180, count(/\bmethod\b/i), { sum: true }),
  m('n_gap', 'Clear a named gap', 1, 180, r => r.gaps?.length ?? 0),
  m('m_cleanrow', 'Ride The Row without a fall', 1, 220, flag(r => r.clean && r.finished), { run: 'row' }),
  m('n_press', 'Press a rail, nose or tail', 1, 180, count(/(nose|tail) press/i)),
  m('m_mystic', 'Hang on to the end of Mystic Tow', 1, 220, down, { run: 'mystic' }),
  m('m_air2', 'Stay in the air for 2 seconds', 2, 180, r => r.maxAir),
  m('n_cliff', 'Drop a cliff and ride away', 1, 200, count(/cliff drop/i)),
  m('m_backflip', 'Land a Backflip', 1, 200, count(/back ?flip/i)),
  m('n_cleanbear', 'Ride Big Bear without a fall', 1, 220, flag(r => r.clean && r.finished), { run: 'bigbear' }),
  m('m_butter5', 'Butter 5 times', 5, 150, count(/butter/i), { sum: true }),
  m('n_tweak2', 'Tweak 2 grabs until it hurts', 2, 200, count(/tweaked/i), { sum: true }),
  m('m_market', 'Score 12,000 at the Marketplace', 12000, 220, r => r.score, { run: 'market' }),
  m('n_mammoth', 'Ride Mammoth from summit to lodge', 1, 260, down, { run: 'mammoth' }),
  m('m_540', 'Land a 540', 1, 200, spins(540)),
  m('n_cork', 'Land a Cork', 1, 240, count(CORK)),
  m('m_near25', 'Rack up 25 near misses', 25, 260, r => r.nearMisses, { sum: true }),
  m('n_pipe15', 'Get 15 ft out of the pipe', 15, 220, feet(/pipe air/i)),
  m('m_switch3', 'Land 3 tricks switch', 3, 220, count(/\bswitch\b(?!-)/i), { sum: true }),
  m('n_niseko', 'Reach the hot spring at Niseko', 1, 280, down, { run: 'niseko' }),
  m('m_rail60', 'Ride 60 m of rail in one run', 60, 280, r => r.railMetres),
  m('n_lipslide', 'Land a Lipslide', 1, 220, count(/lipslide/i)),
  m('m_coins500', 'Collect 500 coins on the hill', 500, 300, r => r.coins, { sum: true }),
  m('n_aspentrees', 'Shave 8 trees in one run at Aspen Highlands', 8, 260, count(/tree shave/i), { run: 'colorado' }),
  m('m_speed50', 'Reach 50 mph', 50, 240, r => r.topSpeed),
  m('n_handplant', 'Hand plant on the lip of the pipe', 1, 260, count(/hand ?plant/i)),
  m('m_indy5', 'Land 5 Indys', 5, 200, count(/\bindy\b/i), { sum: true }),
  m('n_dodge', 'Get chased and get away', 1, 320, count(/^dodged/i)),
  m('m_front', 'Land a Frontflip', 1, 240, count(/front ?flip/i)),
  m('n_slashniseko', 'Throw 5 powder slashes in one run at Niseko', 5, 300, count(/powder slash/i), { run: 'niseko' }),
  m('m_720', 'Land a 720', 1, 300, spins(720)),
  m('n_alps50', 'Get halfway down Zermatt', 50, 320, pct, { run: 'alps' }),
  m('m_combo8', 'Bank an 8,000 point combo', 8000, 320, r => r.bestCombo),
  m('n_switchup', 'Switch up on a rail', 1, 260, count(/switch-up/i)),
  m('m_grabs4', 'Land 4 different grabs in one run', 4, 280, kinds),
  m('n_yosemite', 'Reach the meadow in Yosemite', 1, 500, down, { run: 'yosemite', hard: true }),
  m('m_air3', 'Stay in the air for 3 seconds', 3, 300, r => r.maxAir),
  m('n_gapsmammoth', 'Clear 3 named gaps in one run at Mammoth', 3, 380, r => r.gaps?.length ?? 0, { run: 'mammoth' }),
  m('m_cleanmarket', 'Ride the Marketplace without a fall', 1, 260, flag(r => r.clean && r.finished), { run: 'market' }),
  m('n_twograbs', 'Change grabs in the middle of a jump', 1, 300, count(new RegExp('\\bto (' + GRAB.source + ')', 'i'))),
  m('m_stale', 'Land 2 Stalefish in one run', 2, 220, count(/\bstalefish\b/i)),
  m('n_geyser', 'Take off from a steam jet at Fire and Ice', 1, 320, count(/geyser/i), { run: 'iceland' }),
  m('m_rails10', 'Hit 10 rails', 10, 240, count(RAIL), { sum: true }),
  m('n_alps', 'Reach the village at Zermatt', 1, 550, down, { run: 'alps', hard: true }),
  m('m_row22', 'Score 22,000 on The Row', 22000, 350, r => r.score, { run: 'row' }),
  m('n_oddgrabs', 'Land a Japan, a Crail or a Rocket air', 1, 260, count(/\bjapan\b|\bcrail\b|rocket ?air/i)),
  m('m_near10', 'Get 10 near misses in one run', 10, 300, r => r.nearMisses),
  m('n_mall50', 'Get halfway down Megamall 99', 50, 420, pct, { run: 'mall' }),
  m('m_flips3', 'Land 3 flips in one run', 3, 320, count(FLIP)),
  m('n_iceland', 'Reach the black beach at Fire and Ice', 1, 550, down, { run: 'iceland', hard: true }),
  m('m_melon5', 'Land 5 Melons', 5, 200, count(/\bmelon\b/i), { sum: true }),
  m('n_medalniseko', 'Win a medal at Niseko', 1, 380, flag(r => r.finished && medalFor(r.run, r.score) !== 'none'), { run: 'niseko' }),
  m('m_clean3', 'Finish 3 runs without a fall', 3, 380, flag(r => r.clean && r.finished), { sum: true }),
  m('n_cork720', 'Land a Cork 720 or bigger', 1, 420, spins(720, CORK)),
  m('m_pipe30', 'Score 30,000 in Draw Seven Pipe', 30000, 400, r => r.score, { run: 'pipe' }),
  m('n_outrun', 'Outrun the avalanche at Gulmarg', 1, 700, count(/^outran/i), { run: 'gulmarg', hard: true }),
  m('m_coins120', 'Pick up 120 coins in one run', 120, 280, r => r.coins),
  m('n_cliff60', 'Drop a 60 ft cliff', 60, 400, feet(/cliff drop/i)),
  m('m_mystic22', 'Score 22,000 on Mystic Tow', 22000, 380, r => r.score, { run: 'mystic' }),
  m('n_k25', 'Survive a quarter of the Karakoram', 25, 450, pct, { run: 'karakoram' }),
  m('m_900', 'Land a 900', 1, 420, spins(900)),
  m('n_mall', 'Get out of Megamall 99 onto the street', 1, 1000, down, { run: 'mall', hard: true }),
  m('n_gaps10', 'Clear 10 named gaps', 10, 420, r => r.gaps?.length ?? 0, { sum: true }),
  m('m_speed60', 'Reach 60 mph', 60, 360, r => r.topSpeed),
  m('n_exo30', 'Get a third of the way down Vesper b', 33, 450, pct, { run: 'exo' }),
  m('n_grabs6', 'Land 6 different grabs in one run', 6, 480, kinds),
  m('n_gulmarg', 'Reach the meadow at Gulmarg alive', 1, 1000, down, { run: 'gulmarg', hard: true }),
  m('m_combo20', 'Bank a 20,000 point combo', 20000, 500, r => r.bestCombo),
  m('n_blacks3', 'Finish 3 black runs or harder', 3, 800, flag(r => r.finished && gradeOf(r.run) >= 2), { sum: true, hard: true }),
  m('n_doublecork', 'Land a Double cork', 1, 600, count(/(double|triple) cork/i)),
  m('n_1080', 'Land a 1080', 1, 600, spins(1080)),
  m('n_exo', 'Reach the lander on Vesper b', 1, 1800, down, { run: 'exo', hard: true }),
  m('n_combo40', 'Bank a 40,000 point combo', 40000, 800, r => r.bestCombo),
  m('n_k2', 'Get to the bottom of the Karakoram', 1, 2000, down, { run: 'karakoram', hard: true }),
];
const MISSION_BY_ID = new Map(MISSIONS.map(x => [x.id, x]));
const DEALT = 3;

// ---------------------------------------------------------------- rewards
const GRADES: Grade[] = ['green', 'blue', 'black', 'double', 'triple'], GRADE_NAME = ['green', 'blue', 'black', 'double black', 'triple black'];
/** 0 green .. 4 triple black. */
const gradeOf = (run: RunId) => Math.max(0, GRADES.indexOf(levelOf(run).grade));
/** Score coins are worth more where it is harder; `DOWN` is paid for reaching the bottom, twice that the first time. */
export const GRADE_MULT = [1, 1.1, 1.3, 1.6, 2], DOWN = [40, 80, 200, 450, 1200];
/** Coins for the whole of a hard hill in 'Personal best distance' lines: each new metre pays once. */
const FARTHER = [0, 0, 160, 320, 700];
/** Share of the score coins that survives when a run ends early. */
const EARLY = .6, CAUGHT = .5;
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
  let playlist = [...new Set(strs(s.playlist).filter(id => isTrack(id) || isOwn(id)))];
  if (!playlist.length) playlist = owned.filter(isTrack);
  const best: SaveState['best'] = {}, b = obj(s.best);
  for (const r of RUNS) { const e = obj(b[r.id]); if (typeof e.score === 'number' && Number.isFinite(e.score) && e.score >= 0) { const score = Math.floor(e.score); best[r.id] = { score, medal: medalFor(r.id, score) }; } }
  const bestPct: NonNullable<SaveState['bestPct']> = {}, bp = obj(s.bestPct); for (const r of RUNS) { const v = num(bp[r.id], 0, .999, 0); if (v > 0 && !best[r.id]) bestPct[r.id] = v; }
  const missions: SaveState['missions'] = [];
  for (const x of Array.isArray(s.missions) ? s.missions : []) { const o = obj(x), d = MISSION_BY_ID.get(String(o.id)); if (d && missions.length < DEALT && !missions.some(k => k.id === d.id)) missions.push({ id: d.id, progress: num(o.progress, 0, d.target, 0) }); }
  const set = obj(s.settings), day = typeof s.lastFree === 'string' && /^\d{4}-\d\d-\d\d$/.test(s.lastFree) ? s.lastFree : '';
  const out: SaveState = {
    v: 1, coins: int(s.coins, 0, COIN_CAP, START_COINS), owned, look, playlist, best, runs: int(s.runs, 0, 1e9, 0),
    lastFree: day > dayKey(now + 864e5) ? '' : day,      // a clock that was wrong once must not lock the daily pack for years
    pity: int(s.pity, 0, PITY_LIMIT, 0), missions, missionPool: int(s.missionPool, 0, 1e9, 0),
    settings: { time: oneOf(set.time, ['dusk', 'bluebird', 'night'], 'dusk'), quality: oneOf(set.quality, ['auto', 'high', 'medium', 'low'], 'auto'), music: num(set.music, 0, 1, .7), sfx: num(set.sfx, 0, 1, .8), shuffle: typeof set.shuffle === 'boolean' ? set.shuffle : true },
    seen: [...new Set([...STARTERS, ...strs(s.seen).filter(id => known.has(id))])], bestPct,
  };
  dealMissions(out);
  return out;
}
function dealMissions(s: SaveState) {
  while (s.missions.length < DEALT) {
    const next = MISSIONS[s.missionPool++ % MISSIONS.length];
    if (s.missions.some(x => x.id === next.id) || (next.hard && s.missions.some(x => MISSION_BY_ID.get(x.id)?.hard))) continue;
    s.missions.push({ id: next.id, progress: 0 });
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
      if (id !== null && !(slot === 'track' && isOwn(id)) && (!owned.has(id) || getItem(id)?.slot !== slot)) return;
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
      const g = gradeOf(r.run), base = scoreCoins(score) * GRADE_MULT[g], keep = done ? 1 : r.outcome === 'caught' ? CAUGHT : EARLY;
      add('Coins picked up', int(r.coins, 0, 5000, 0));
      add(g ? `Score, ${GRADE_NAME[g]} x${GRADE_MULT[g]}` : 'Score', base * keep);
      if (r.clean && done && score > 0) add('Clean run', base * .5);
      const prev = state.best[r.run], far = state.bestPct ??= {}, first = r.finished && !prev;
      if (r.finished) add(first ? 'Made it down, first time' : 'Made it down', DOWN[g] * (first ? 2 : 1));
      else if (!done && !prev) {
        const p = num(r.percent, 0, .999, 0), was = far[r.run] ?? 0;
        if (p > was + .01) { far[r.run] = p; add('Personal best distance', FARTHER[g] * (p - was)); }
      }
      // medals and bests belong to people who reached the bottom (the free ride has none to reach)
      const medal: Medal = done ? medalFor(r.run, score) : 'none', had = prev?.medal ?? 'none', newBest = done && score > 0 && score > (prev?.score ?? 0);
      if (MEDALS.indexOf(medal) > MEDALS.indexOf(had)) add(`First ${medal} on ${info?.name ?? 'this run'}`, MEDAL_BONUS[medal] - MEDAL_BONUS[had]);
      if (newBest || first) { state.best[r.run] = { score, medal }; delete far[r.run]; }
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
      const { owned: _o, seen: _s, v: _v, ...all } = state, rest = { ...all, playlist: state.playlist.filter(id => !isOwn(id)) }; // own songs stay on the machine that holds them
      const body = `${state.owned.map(itemTag).join('')}.${enc(JSON.stringify(rest))}`;
      return `SHRED1.${body}.${check(body)}`;
    },
    importCode(code) {
      try {
        const p = String(code).replace(/\s+/g, '').split('.');
        if (p.length !== 4 || p[0] !== 'SHRED1' || check(p[1] + '.' + p[2]) !== p[3]) return false;
        const tags = new Set(p[1].match(/.{3}/g) ?? []), ids = CATALOG.filter(i => tags.has(itemTag(i.id))).map(i => i.id);
        const next = sanitise({ ...obj(JSON.parse(dec(p[2]))), owned: ids, seen: ids });
        next.playlist.push(...state.playlist.filter(id => isOwn(id) && !next.playlist.includes(id)));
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
