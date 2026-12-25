# Assembly Row Shred: build contract

An arcade-realistic, third-person snowboarding game in one HTML file (Three.js r183, WebGL2). After the storm of the century,
Somerville's Assembly Row is a San-Francisco-steep hill running down to the frozen Mystic River. Personal, non-commercial project.
Mood target: the owner's night photos. Black-blue sky, bare trees wrapped in warm white string lights, warm brick, glowing shopfronts,
black lamp posts, deep plowed snow. Think SSX energy with a grounded, real place. It is Christmas week.

## Rules for every agent
- Work only in `/home/claude/assembly-row-live/shred`. Create/edit ONLY the files you own (listed below). Read `src/types.ts`, `src/terrain.ts`, `src/snow.ts` first; never edit them. No git commands. Do not install packages (three, esbuild, tsx, typescript, playwright-core are there).
- World frame, heading and pose types are in `src/types.ts`. Models: metres, +y up, forward is **-z**, origin on the ground at the centre.
- Everything ships inside one HTML file under a strict CSP: no network, no `fetch` (blob: and data: included), no WASM, no workers, no eval. Import GLBs as `import glb from '../assets/x.glb'` (esbuild `binary` loader gives a Uint8Array) and use `GLTFLoader.parse(glb.slice().buffer, '', cb)`. GLBs must contain NO textures (loader would fetch blobs); use named materials, vertex colours (baked AO is great) and textures painted on canvas at runtime. No Draco/meshopt; KHR_mesh_quantization is fine.
- No third-party logos, no copyrighted characters, music or art. Plain-text shop names on signs are fine.
- TypeScript strict; `npx tsc --noEmit -p .` must be clean for your files. Colours: normal three.js colour management; canvas colour textures need `colorSpace = SRGBColorSpace`. Use MeshStandardMaterial/MeshPhysicalMaterial; the lead supplies sun, sky environment map, fog, tone mapping (ACES), bloom (emissive above ~1 blooms). Tag nothing with your own lights unless told.
- Performance: must run on phones. Merge/instance aggressively, keep draw calls low, no per-frame allocation, dispose nothing mid-run.
- To look at your work: write `tools/demo-<you>.ts` and run `node tools/shot.mjs tools/demo-<you>.ts shots/<you> 1280x720 <n>`, then Read the JPEG. It is slow software GL on 2 shared cores: few shots, only the frames you need, no animation loop. Look critically, compare against "would this pass in a good indie game?", and iterate until yes. Silhouette, proportion, bevels and material response matter most.
- Blender: `/home/claude/w/bl/bin/python script.py` with `import bpy` (5.2 LTS, headless). Put scripts in `blender/`, output in `assets/`.
- Finish with a SHORT report: files, sizes, API deviations, known weaknesses. Leave the work type-checked.

## Module APIs (exact names)
```ts
// rider.ts  (agent RIDER; also blender/rider*.py, assets/rider*.glb, tools/demo-rider.ts)
export interface Rider { object: THREE.Group; /* origin: centre of the board on the snow, board points -z */
  setLook(look: Look, get: (id: string) => Item | undefined): void; update(p: RiderPose, dt: number): void;
  hands(out: [THREE.Vector3, THREE.Vector3]): void; }
export function createRider(): Rider;
export interface Ped { object: THREE.Group; update(state: 'walk'|'stand'|'startled'|'cheer', speed: number, time: number, dt: number): void }
export function createPed(seed: number): Ped;       // winter-dressed pedestrians, varied, cheap (<=4k tris, 1-2 draws)
export const riderReady: Promise<void>;

// art.ts, catalog.ts, economy.ts  (agent COSMETICS; also tests/economy.test.ts, tools/demo-art.ts)
export function paintFabric(c: CanvasRenderingContext2D, size: number, v: FabricVisual): void;   // seamless square tile = 0.6 m of cloth
export function paintBoard(c: CanvasRenderingContext2D, w: number, h: number, v: BoardVisual): void; // topsheet, portrait, y=0 is the NOSE
export function paintBoardBase(c: CanvasRenderingContext2D, w: number, h: number, v: BoardVisual): void;
export function paintSticker(c: CanvasRenderingContext2D, size: number, v: StickerVisual): void;  // transparent background, die-cut white edge
export function paintIcon(c: CanvasRenderingContext2D, size: number, item: Item): void;           // shop/locker thumbnail for ANY item
export const CATALOG: Item[]; export function getItem(id: string): Item | undefined;
export const DEFAULT_LOOK: Look;
export interface Economy { state: SaveState; packs: Pack[]; openPack(id: string): PackResult | null; canAfford(id: string): boolean; equip(slot: Slot, id: string | null, index?: number): void;
  owns(id: string): boolean; finishRun(r: RunResult): RunReward; freePackReady(now?: number): boolean; missions(): MissionView[]; exportCode(): string; importCode(s: string): boolean; onChange(cb: () => void): void; }
export function createEconomy(rand?: () => number, storage?: Storage | null): Economy;

// audio.ts, music.ts  (agent AUDIO)
export interface Audio { unlock(): void; volumes(music: number, sfx: number): void; play(trackId: string): void; stop(): void; next(ids: string[], shuffle?: boolean): string; readonly current: string | null;
  sfx(name: SfxName, v?: number): void; ride(s: { speed: number; edge: number; air: boolean; grind: boolean; pipe: boolean; brake: number; tow: boolean; paused: boolean }): void; // call per frame
  plow(distance: number): void; beat(): number /* 0..1 phase */; energy(): number /* 0..1 smoothed loudness for light pulses */ }
export function createAudio(): Audio;

// ui.ts, ui.css.ts  (agent UI; tools/demo-ui.ts)
export function createUi(host: UiHost): Ui;           // types in src/ui-types.ts

// city.ts, facade*.ts  (agent CITY; tools/demo-city.ts)
export interface Collider { x0: number; x1: number; z0: number; z1: number; y0: number; y1: number }
export interface City { object: THREE.Group; colliders: Collider[]; setTime(t: TimeOfDay): void; update(time: number, cam: THREE.Vector3): void }
export function buildCity(quality: 'high'|'medium'|'low'): City;

// props.ts  (agent PROPS; blender/props*.py, assets/props*.glb, tools/demo-props.ts)
export interface Place { x: number; y: number; z: number; yaw?: number; s?: number; tilt?: [number, number] }
export type StaticKind = 'tree'|'treeLit'|'pine'|'xmasTree'|'lamp'|'lotLamp'|'bench'|'truss'|'cone'|'barrel'|'dumpster'|'hydrant'|'mailbox'|'cafeTable'|'planter'|'snowman'|'cartCorral'|'cart'|'buriedCar'|'signPost'|'flexPost'|'iceHut'|'railDown'|'railFlat'|'fence'|'barrier'|'present'|'signalMast';
export type VehicleKind = 'sedan'|'suv'|'hatch'|'van'|'pickup'|'plow'|'snowmobile'|'trainCar'|'bus';
export interface Vehicle { object: THREE.Group; size: [number, number, number]; update(speed: number, time: number, dt: number): void }
export type AnimalKind = 'goose'|'turkey'|'dog'|'squirrel'|'rat';
export interface Animal { object: THREE.Group; update(state: 'idle'|'walk'|'run'|'flap', speed: number, time: number, dt: number): void }
export interface Props { scatter(kind: StaticKind, list: Place[]): THREE.Object3D; vehicle(kind: VehicleKind, colour?: string): Vehicle; animal(kind: AnimalKind): Animal; setTime(t: TimeOfDay): void; coin(): THREE.InstancedMesh /* 1 m-scale T-token style coin mesh, count 400, spin done by caller */ }
export const propsReady: Promise<void>; export function createProps(): Props;
```

## Economy types and run list: see `src/ui-types.ts`.

## Tracks (ids fixed; COSMETICS lists them as items, AUDIO composes them; all original)
| id | title | artist | genre | bpm |
|---|---|---|---|---|
| t_drift | Orange Line Drift | Low Platform | lo-fi hip hop | 84 |
| t_lights | Row Lights | Neon Garland | synthwave | 104 |
| t_ban | Parking Ban | SPACE SAVER | trap | 142 |
| t_floors | Sully Floors It | The Tow Ropes | pop punk | 174 |
| t_vert | Vert on Draw Seven | Deck Theory | boom bap | 92 |
| t_ice | Mystic Ice | Harbor Seals | liquid drum and bass | 172 |
| t_plow | Slow Plow | Salt and Sand | dub | 76 |
| t_turkey | Turkey Trot | Medford Wildlife | funk | 112 |
| t_chair | First Chair | Upper Deck | house | 124 |
| t_noreaster | Nor'easter | Whiteout Unit | neurofunk | 174 |
| t_bells | Bells on the Hill | Traditional, after Leontovych (1916, public domain melody) | orchestral trap | 150 |
| t_zakim | Zakim at 2 A.M. | Blue Cable Trio | jazz hop | 88 |
