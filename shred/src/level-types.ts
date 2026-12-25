// Shared contract for the mountains. Every place in the game is a LevelDef; the engine (world.ts) bakes and draws it, ride.ts rides it.
// Frame as in types.ts: metres, +y up, downhill is -z, heading 0 = -z, positive turns right (+x). A run starts at z = 0 and finishes at z = -length.
import type * as THREE from 'three';
import type { TimeOfDay } from './types';

export type LevelId = 'row' | 'bigbear' | 'mammoth' | 'colorado' | 'niseko' | 'yosemite' | 'alps' | 'iceland' | 'gulmarg' | 'karakoram' | 'mall' | 'exo';
export type Grade = 'green' | 'blue' | 'black' | 'double' | 'triple';
export type Quality = 'high' | 'medium' | 'low';

/** Sky, light and air for one time of day. Colours are css hex. */
export interface Air {
  zen: string; mid: string; hor: string;              // sky from overhead to horizon
  sun: string; sunI: number; dir: [number, number, number]; // key light: colour, strength (dusk ~2, noon ~3.4, night ~1), direction TO the sun or moon
  glow: string; glowAmt: number;                       // warm halo in the sky and in the haze around the sun
  sky: string; ground: string; fill: number;           // hemisphere light (sky colour, bounce colour, strength ~1)
  fog: string; fogD: number;                           // haze colour and density (clear 0.00035, misty 0.0016, whiteout 0.006)
  cloud: number; cloudC: string; stars: number;        // 0..1
  snowfall: number;                                    // 0..1
  expo: number; bloom: number; spark: number;          // exposure ~1.1, bloom 0.2 day .. 0.7 night, snow glitter 0..2
  shafts: number; flare: number;                       // god rays and lens flare 0..1
  tint?: [number, number, number];                     // final grade multiplier
  aurora?: number; warm?: number;                      // aurora strength; strength of lamps and windows (0.05 day, 1 dusk, 1.3 night)
}
export interface Moon { dir: [number, number, number]; size: number /* degrees across */; a: string; b: string; ring?: string; ringTilt?: number; lit?: number; banded?: boolean }

/** What covers the ground at a point; each 0..1. The rest is ordinary snow. */
export interface Surface { rock: number; ice: number; groom: number; powder: number; alt: number /* the level's second ground: sand, ash, moss, wood chips */ }
export interface GroundLook { snow: string; shade: string /* tint of snow in shadow */; rockA: string; rockB: string; strata?: number /* 0..1 layered rock */; alt?: string; altB?: string; ice?: string; glowCracks?: string /* emissive cracks in alt/rock ground */ }

export interface Rules {
  /** How much a fall hurts, 0..100. When condition reaches 0 the rescue crew carries you out and the run is over. green ~0-8, blue ~18, black ~34, double ~50, triple ~100 (one mistake). */
  hurt: number;
  /** Speed law. Going over `mph` inside a slow zone (or everywhere when zones is empty) builds heat; at full heat someone chases you. Caught = run over. */
  law?: { who: 'patrol' | 'ranger' | 'guard' | 'drone' | 'police'; mph: number; zones: [number, number][] /* z from, z to (from > to) */; speed: number /* their top speed m/s */; line: string /* what the caught screen says */ };
  avalanche?: { z: number /* triggered when you pass this z */; v0: number; v1: number /* start and end speed m/s */; end: number /* z where it stops */; what: string /* 'avalanche', 'ash flow', 'collapse' */; colour?: string };
  rescue: 'toboggan' | 'helicopter' | 'medbot' | 'rover'; rescueLine: string;
  /** Leaving the corridor by more than this many metres for 2 s puts you back on course (hurts on hard runs). */
  offCourse?: number;
}

export interface LevelDef {
  id: LevelId; name: string; place: string; grade: Grade; blurb: string /* <= 90 chars */; goal: string; facts?: string /* one true, checkable line about the real place, or the idea behind an invented one */;
  length: number; par: number /* seconds for a decent run */; medals: [number, number, number];
  gravity?: number /* 1 = normal game gravity */;
  x0: number; x1: number;                               // lateral size of the finely drawn ground (keep <= 460 m wide)
  /** The land. Pure and deterministic, defined everywhere (also far outside the corridor and beyond start and finish), no kickers. Called ~1M times at load: keep it cheap (<= ~8 noise calls). */
  height(x: number, z: number): number;
  center(z: number): number;                            // course line: gentle curves (|slope| <= 0.55)
  half(z: number): number;                              // half width of the open riding corridor (10..60)
  surface?(x: number, z: number, y: number, slope: number, out: Surface): void;
  ground: GroundLook;
  times: Partial<Record<TimeOfDay, Air>>; time: TimeOfDay /* which one shows it off best */; timeNames?: Partial<Record<TimeOfDay, string>>;
  moons?: Moon[];
  rules: Rules;
  /** Place everything: trees, features, coins, people, scenery. */
  build(k: Kit): void;
  /** Trees and rocks drawn as a forest: chance 0..1 that a ~5 m cell holds something here. Never return > 0 inside the open line of the corridor. */
  forest?(x: number, z: number, y: number, slope: number): number;
  species?: { kind: TreeKind; weight: number; min?: number; max?: number /* scale */ }[];
  ambience: Ambience; tracks?: string[] /* suggested built-in music */;
}
export type Ambience = 'town' | 'forest' | 'alpine' | 'wind' | 'park' | 'mall' | 'alien' | 'volcano';

export type TreeKind = 'fir' | 'firHeavy' | 'jeffrey' | 'aspenGold' | 'aspenBare' | 'birch' | 'deodar' | 'sequoia' | 'larchGold' | 'snag' | 'boulder' | 'spire' | 'seracs' | 'basalt' | 'crystal' | 'fanPlant' | 'glowReed' | 'mallPlanter';
/** scenery.ts */
export type SceneryKind =
  // resort
  | 'chairTower' | 'gondolaTower' | 'lodge' | 'cabin' | 'aframe' | 'firePit' | 'picnicTable' | 'stringPole' | 'liftStation' | 'snowcat' | 'snowgun' | 'trailSign' | 'slowBanner' | 'startGate' | 'finishArch' | 'fenceNet' | 'bamboo' /* marker pole */ | 'patrolHut' | 'yurt' | 'tent' | 'campFire'
  // culture
  | 'torii' | 'stoneLantern' | 'onsen' | 'machiya' | 'komainu' | 'prayerFlags' | 'chorten' | 'woodHut' /* Kashmiri hut */ | 'expeditionTent' | 'oxygenPile' | 'chalet' | 'church' | 'mountainHut' | 'turfHouse' | 'lighthouse' | 'wreckPlane' | 'geothermalPipe'
  // mall
  | 'escalator' | 'neonSign' | 'holoAd' | 'kiosk' | 'vending' | 'mannequin' | 'skylight' | 'catwalk' | 'pillar' | 'monorail' | 'fountainDry' | 'securityGate'
  // alien
  | 'probe' | 'habDome' | 'rover' | 'antenna' | 'archRock' | 'geyserVent' | 'bigCrystal' | 'ribBones' | 'landerPad';
export type ActorKind = 'skier' | 'boarder' | 'ped' | 'monkey' | 'bear' | 'deer' | 'yak' | 'ibex' | 'fox' | 'raven' | 'drone' | 'cleanerBot' | 'glider' | 'hopper' /* alien grazers */ | 'snowcatDriving' | 'rockfall' | 'dog';

export interface Opt { yaw?: number; s?: number; y?: number /* metres above the ground */; tilt?: [number, number]; text?: string; colour?: string; solid?: number /* collision radius */; h?: number /* collision height */ }
export type Pt = [number, number, number]; // x, height above ground, z

/** Everything a level (or a park feature) can do to the world while it is being built. Yaw 0 faces downhill. */
export interface Kit {
  readonly THREE: typeof THREE; readonly quality: Quality; readonly level: LevelDef;
  /** Seeded random 0..1, and a range helper. Never use Math.random. */
  rnd(): number; rr(a: number, b: number): number;
  ground(x: number, z: number): number;               // finished height including mounds and features placed so far
  centre(z: number): number; half(z: number): number;
  /** Point beside the course: s metres to the right of the centre line at z. */
  at(z: number, s?: number): [number, number];
  // --- shapes in the snow
  mound(x: number, z: number, rx: number, rz: number, h: number): void;
  bank(x0: number, x1: number, z0: number, z1: number, h: number): void;
  kicker(x: number, z: number, o?: { w?: number; len?: number; h?: number; yaw?: number; coins?: boolean }): void; // lip at x,z; good sizes: small 6x8x1.2, medium 7x11x2.1, big 9x14x3
  /** A rideable surface above the snow (roof, bus, wall ride, log bridge). Local u across [-w/2,w/2], v along [0,len] from the uphill end to the downhill end; h returns metres above the ground at the uphill end's centre. You can also ride underneath when it is high enough. */
  patch(x: number, z: number, o: { w: number; len: number; yaw?: number; h(u: number, v: number): number; mesh?: THREE.Object3D /* you add your own look; none = snow */; slick?: number /* 0 snow .. 1 metal */; name?: string }): void;
  /** Grind line through points (height is above ground at each point). style only changes the look; 'none' draws nothing (you supplied a mesh). */
  rail(pts: Pt[], o?: { style?: 'round' | 'box' | 'log' | 'neon' | 'pipe' | 'none'; name?: string; coins?: boolean }): void;
  // --- things
  scenery(kind: SceneryKind, x: number, z: number, o?: Opt): void;
  prop(kind: import('./props').StaticKind, x: number, z: number, o?: Opt & { soft?: boolean }): void; // the Assembly Row set: bench, lamp, cone, barrel, snowman, fence ...
  tree(kind: TreeKind, x: number, z: number, o?: Opt): void;
  jib(kind: import('./jibs').JibKind, x: number, z: number, o?: Opt): void;   // ready-made creative park features
  actor(kind: ActorKind, x: number, z: number, o?: { path?: 'still' | 'across' | 'down' | 'pace' | 'shy'; span?: number; v?: number; phase?: number; yaw?: number; s?: number }): void;
  coins(pts: Pt[]): void; coinLine(x0: number, z0: number, x1: number, z1: number, n: number, up?: number): void;
  /** A crack you fall into (crevasse, broken floor, lava) from a to b. deadly = straight to rescue. */
  crack(ax: number, az: number, bx: number, bz: number, width: number, o?: { deadly?: boolean; look?: 'crevasse' | 'lava' | 'void' | 'water' }): void;
  /** Steam, dust or lava jet that launches you. Fires every `every` s. */
  geyser(x: number, z: number, o?: { power?: number; every?: number; phase?: number; colour?: string }): void;
  /** Named gap: clearing it in the air from z0 to z1 (z0 > z1) within |s| of x scores a bonus call-out. */
  gap(name: string, x: number, z0: number, z1: number, halfWidth: number, points?: number): void;
  /** Big quiet message as you pass z (landmark names, warnings). */
  sign(z: number, text: string, sub?: string): void;
  light(x: number, z: number, radius: number, strength: number): void; // warm pool of light on the snow
  wire(pts: Pt[], o?: { bulbs?: boolean; flags?: boolean; sag?: number; colour?: string }): void;
  /** Working chairlift or gondola line up the hill, towers and moving cars. */
  lift(x0: number, z0: number, x1: number, z1: number, kind: 'chair' | 'gondola' | 'tbar'): void;
  /** A hero mountain or skyline from peaks.ts. Angles are what counts: it is drawn hazy and far. dist 1500..4500. */
  peak(id: import('./peaks').PeakId, o: { x: number; z: number; y?: number; s?: number; yaw?: number; haze?: number }): void;
  /** Sheet of cloud or mist lying in the valley. */
  mist(x: number, y: number, z: number, w: number, d: number, o?: { density?: number; colour?: string }): void;
  /** Anything else: your own object and per-frame update. solidBox adds collision. */
  add(o: THREE.Object3D, update?: (time: number, dt: number, rider: { x: number; y: number; z: number; speed: number }) => void): void;
  box(x0: number, x1: number, z0: number, z1: number, y0: number, y1: number): void;
  /** Indoor levels: hide the outdoor sky and use this instead. */
  indoors(o: { ceiling?: number }): void;
}

/** scenery.ts, nature.ts, peaks.ts, jibs.ts all export a ready promise plus a factory. */
export interface NatureSpecies { /** near, mid, far meshes; far may be a couple of crossed quads. Metres, origin at the root on the ground, y up, scale 1 = typical adult. */
  lods: { geometry: THREE.BufferGeometry; material: THREE.Material | THREE.Material[] }[]; radius: number /* trunk collision radius, 0 = none */; height: number; sink?: number /* how deep to push into the ground */ }
