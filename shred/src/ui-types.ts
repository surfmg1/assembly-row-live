import type { Item, Look, Rarity, Slot, TimeOfDay } from './types';
export type RunId = 'row' | 'market' | 'pipe' | 'mystic' | 'free';
export interface RunInfo { id: RunId; name: string; blurb: string; goal: string; medals: [number, number, number]; }
export const RUNS: RunInfo[] = [
  { id: 'row', name: 'The Row', blurb: 'Straight down Assembly Row: five cross streets, five big rollovers, cross traffic, and the truss gates onto the ice.', goal: 'Score and speed', medals: [9000, 22000, 45000] },
  { id: 'market', name: 'Marketplace', blurb: 'The buried lot, cart corrals and plow piles, or up the drift and along the shopping centre roof.', goal: 'Score and speed', medals: [9000, 24000, 50000] },
  { id: 'pipe', name: 'Draw Seven Pipe', blurb: 'A 260 metre superpipe in the park. Wall to wall, as big as you dare.', goal: 'Best run', medals: [12000, 30000, 60000] },
  { id: 'mystic', name: 'Mystic Tow', blurb: 'Hold the bungee behind Sully’s sled, up the frozen river. Ice holes, huts, kickers, geese.', goal: 'Hang on', medals: [9000, 22000, 45000] },
  { id: 'free', name: 'Free ride', blurb: 'The whole hill, no clock. Restart from the top whenever you like.', goal: 'Just ride', medals: [0, 0, 0] },
];
export interface RunResult { run: RunId; score: number; time: number; finished: boolean; clean: boolean; falls: number; bestCombo: number; coins: number;
  tricks: Record<string, number>; maxAir: number; maxSpin: number; topSpeed: number; nearMisses: number; railMetres: number; }
export type Medal = 'none' | 'bronze' | 'silver' | 'gold';
export interface RunReward { lines: { label: string; coins: number }[]; total: number; medal: Medal; newBest: boolean; missionsDone: string[]; }
export interface Pack { id: string; name: string; price: number; blurb: string; count: number; odds: Record<Rarity, number>; slots?: Slot[]; colors: [string, string]; daily?: boolean; guarantee?: Rarity; }
export interface PackPull { item: Item; dupe: boolean; refund: number; }
export interface PackResult { pack: Pack; pulls: PackPull[]; }
export interface MissionView { id: string; text: string; progress: number; target: number; reward: number; done: boolean; }
export interface SaveState { v: 1; coins: number; owned: string[]; look: Look; playlist: string[]; best: Partial<Record<RunId, { score: number; medal: Medal }>>;
  runs: number; lastFree: string; pity: number; missions: { id: string; progress: number }[]; missionPool: number;
  settings: { time: TimeOfDay; quality: 'auto' | 'high' | 'medium' | 'low'; music: number; sfx: number; shuffle: boolean }; seen: string[]; }

/** What the game offers the menus. */
export interface UiHost {
  economy: import('./economy').Economy;
  play(run: RunId): void; retry(): void; resume(): void; quit(): void; pause(): void;
  /** Show the live 3D rider behind the menus wearing `look` (null = the saved look). The rider stands centred in the free part of the screen given by `rect` (0..1 fractions x,y,w,h). */
  stage(view: 'full' | 'body' | 'head' | 'board' | 'hill', look: Look | null, rect: [number, number, number, number]): void;
  setTime(t: TimeOfDay): void; setQuality(q: 'auto' | 'high' | 'medium' | 'low'): void; setVolumes(music: number, sfx: number): void;
  playTrack(id: string): void; nowPlaying(): string | null; skipTrack(): void; sfx(name: string, v?: number): void;
}
export interface HudState { run: RunId; score: number; pending: number; mult: number; comboNames: string[]; comboLeft: number /* 0..1 */; speed: number /* mph */; time: number; coins: number; progress: number /* 0..1 down the course */;
  clean: boolean; charge: number /* ollie 0..1 */; air: number /* seconds, 0 on ground */; tension: number /* bungee 0..1, -1 hidden */; hint: string; }
export interface TouchState { x: number; y: number; jump: boolean; grab: boolean; active: boolean; }
export interface Ui {
  root: HTMLElement; touch: TouchState;
  showMenu(): void; showHud(run: RunId): void; hud(s: HudState): void;
  /** Big centre call-outs: landed combos, bails, near misses, medals. */
  call(text: string, kind: 'land' | 'bail' | 'near' | 'info' | 'huge', sub?: string): void;
  showPause(): void; showResults(r: RunResult, w: RunReward): void; countdown(n: number): void; nowPlaying(trackId: string): void;
  showLoading(p: number, text: string): void; isMenuOpen(): boolean;
}
export type SfxName = 'jump' | 'land' | 'landHard' | 'bail' | 'coin' | 'coinRun' | 'near' | 'grab' | 'railOn' | 'railOff' | 'combo' | 'bank' | 'click' | 'hover' | 'back' | 'equip' | 'packShake' | 'packOpen' | 'revealCommon'
  | 'revealRare' | 'revealEpic' | 'revealLegendary' | 'medal' | 'go' | 'count' | 'honk' | 'goose' | 'turkey' | 'dog' | 'yelp' | 'crash' | 'whoosh' | 'crowd' | 'bell' | 'train' | 'bungee' | 'cash';
