import type { Item, Look, Rarity, Slot, TimeOfDay } from './types';
export { RUNS, LEVELS, runInfo, levelOf } from './level-list'; export type { RunId, RunInfo, LevelInfo } from './level-list';
import type { RunId } from './level-list';
/** How the run ended. finished = made it down; rescued = hurt and carried out; caught = patrol, ranger, guard or drone; buried = avalanche; lost = fell into something. */
export type Outcome = 'finished' | 'rescued' | 'caught' | 'buried' | 'lost';
export interface RunResult { run: RunId; score: number; time: number; finished: boolean; clean: boolean; falls: number; bestCombo: number; coins: number;
  tricks: Record<string, number>; maxAir: number; maxSpin: number; topSpeed: number; nearMisses: number; railMetres: number;
  outcome: Outcome; percent: number /* 0..1 of the way down */; line: string /* one sentence about how it ended, may be empty */; condition: number /* 0..1 left at the end */; gaps: string[]; }
export type Medal = 'none' | 'bronze' | 'silver' | 'gold';
export interface RunReward { lines: { label: string; coins: number }[]; total: number; medal: Medal; newBest: boolean; missionsDone: string[]; }
export interface Pack { id: string; name: string; price: number; blurb: string; count: number; odds: Record<Rarity, number>; slots?: Slot[]; colors: [string, string]; daily?: boolean; guarantee?: Rarity; }
export interface PackPull { item: Item; dupe: boolean; refund: number; }
export interface PackResult { pack: Pack; pulls: PackPull[]; }
export interface MissionView { id: string; text: string; progress: number; target: number; reward: number; done: boolean; }
export interface SaveState { v: 1; coins: number; owned: string[]; look: Look; playlist: string[]; best: Partial<Record<RunId, { score: number; medal: Medal }>>;
  runs: number; lastFree: string; pity: number; missions: { id: string; progress: number }[]; missionPool: number;
  settings: { time: TimeOfDay; quality: 'auto' | 'high' | 'medium' | 'low'; music: number; sfx: number; shuffle: boolean }; seen: string[]; /** best 0..1 of the way down, per run, for runs not finished yet */ bestPct?: Partial<Record<RunId, number>>; }

/** What the game offers the menus. */
export interface UiHost {
  economy: import('./economy').Economy;
  play(run: RunId): void; retry(): void; resume(): void; quit(): void; pause(): void;
  /** Show the live 3D rider behind the menus wearing `look` (null = the saved look). The rider stands centred in the free part of the screen given by `rect` (0..1 fractions x,y,w,h). */
  stage(view: 'full' | 'body' | 'head' | 'board' | 'hill', look: Look | null, rect: [number, number, number, number]): void;
  setTime(t: TimeOfDay): void; setQuality(q: 'auto' | 'high' | 'medium' | 'low'): void; setVolumes(music: number, sfx: number): void;
  playTrack(id: string): void; nowPlaying(): string | null; skipTrack(): void;
  /** The player's own songs, kept in this browser only. */
  music: { songs(): OwnSong[]; importing(): number /* 0..1, -1 idle */; import(files: File[]): Promise<string /* what happened, one friendly sentence */>; remove(id: string): void; clear(): void; onChange(cb: () => void): void };
  /** Controller in use. rumble: 0..1 low and high motor, ms. */
  pad: { connected(): boolean; name(): string; kind(): 'ps' | 'xbox' | 'other'; rumble(low: number, high: number, ms: number): void; rumbleOn(): boolean; setRumble(on: boolean): void };
  fullscreen(): void; sfx(name: string, v?: number): void;
}
export interface HudState { run: RunId; score: number; pending: number; mult: number; comboNames: string[]; comboLeft: number /* 0..1 */; speed: number /* mph */; time: number; coins: number; progress: number /* 0..1 down the course */;
  clean: boolean; charge: number /* ollie 0..1 */; air: number /* seconds, 0 on ground */; tension: number /* bungee 0..1, -1 hidden */; hint: string;
  condition: number /* 0..1 health, -1 hidden */; heat: number /* 0..1 how much trouble you are in, -1 hidden */; chase: number /* metres to whoever is chasing you, -1 none */; chaser: string /* 'Ski patrol' ... */; slide: number /* metres to the avalanche behind you, -1 none */;
  flow: number /* 0..1 meter */; flowOn: boolean; limit: number /* speed limit in mph where you are, 0 none */; altitude: number /* metres */; level: string; }
/** ids start with 'own_'. */
export interface OwnSong { id: string; title: string; artist: string; length: number }
export interface TouchState { x: number; y: number; jump: boolean; grab: boolean; active: boolean; }
export interface Ui {
  root: HTMLElement; touch: TouchState;
  showMenu(): void; showHud(run: RunId): void; hud(s: HudState): void;
  /** Big centre call-outs: landed combos, bails, near misses, medals. */
  call(text: string, kind: 'land' | 'bail' | 'near' | 'info' | 'huge', sub?: string): void;
  showPause(): void; showResults(r: RunResult, w: RunReward): void; countdown(n: number): void; nowPlaying(trackId: string): void;
  showLoading(p: number, text: string, level?: import('./level-types').LevelId): void; /* level given = full poster card for that place while it is built */
  /** Quiet lower-third as you pass a landmark or get a warning. */
  sign(text: string, sub?: string, tone?: 'plain' | 'warn'): void; isMenuOpen(): boolean;
}
export type SfxName = 'jump' | 'land' | 'landHard' | 'bail' | 'coin' | 'coinRun' | 'near' | 'grab' | 'railOn' | 'railOff' | 'combo' | 'bank' | 'click' | 'hover' | 'back' | 'equip' | 'packShake' | 'packOpen' | 'revealCommon'
  | 'revealRare' | 'revealEpic' | 'revealLegendary' | 'medal' | 'go' | 'count' | 'honk' | 'goose' | 'turkey' | 'dog' | 'yelp' | 'crash' | 'whoosh' | 'crowd' | 'bell' | 'train' | 'bungee' | 'cash' | 'whistle' | 'siren' | 'heli' | 'radio' | 'rumbleSlide' | 'crack' | 'splash' | 'steam' | 'zap' | 'bonk' | 'flowOn' | 'flowOff' | 'perfect' | 'monkey' | 'raven' | 'bearGrowl' | 'alarm' | 'cheer';
