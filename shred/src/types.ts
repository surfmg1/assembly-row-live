// Shared contracts. Every module builds against these; do not change them without telling the lead.
import type * as THREE from 'three';

/** World frame: metres, +x east, +y up, +z SOUTH and UPHILL. The hill falls toward -z (the river).
 *  Heading yaw: 0 faces downhill (-z); positive turns right (east). forward = (sin yaw, 0, -cos yaw).
 *  In three.js that is object.rotation.y = -yaw for a model whose forward is -z. */

export type TimeOfDay = 'dusk' | 'bluebird' | 'night';
export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';
export type Slot = 'character' | 'jacket' | 'pants' | 'headwear' | 'goggles' | 'board' | 'sticker' | 'track' | 'trail';

/** How a fabric is painted. `a` main colour, `b` second, `c` accent. */
export type Pattern = 'solid' | 'colorblock' | 'stripes' | 'plaid' | 'camo' | 'puffer' | 'splatter' | 'gradient'
  | 'checker' | 'topo' | 'flames' | 'stars' | 'holo' | 'brick' | 'snowcamo' | 'argyle';
export interface FabricVisual { kind: 'fabric'; pattern: Pattern; a: string; b: string; c: string; metal?: number; glow?: number; }
export interface HeadVisual { kind: 'head'; shape: 'beanie' | 'pompom' | 'helmet' | 'cap' | 'hood' | 'bucket' | 'antlers' | 'crown' | 'lobster'; a: string; b: string; pattern?: Pattern; }
export interface GoggleVisual { kind: 'goggles'; lens: string; lens2: string; frame: string; }
export interface BoardVisual { kind: 'board'; art: string; base: string; }          // art: a painter name in art.ts
export interface StickerVisual { kind: 'sticker'; art: string; }
export interface TrackVisual { kind: 'track'; trackId: string; artist: string; bpm: number; genre: string; cover: [string, string, string]; }
export interface TrailVisual { kind: 'trail'; colors: string[]; style: 'powder' | 'sparks' | 'confetti' | 'embers' | 'aurora' | 'hearts' | 'bubbles'; }
export interface CharacterVisual { kind: 'character'; skin: string; hair: string; hairStyle: 'short' | 'long' | 'bun' | 'curly' | 'bald' | 'ponytail' | 'braids';
  beard?: boolean; build: 'slim' | 'athletic' | 'stocky'; height: number; body: 'human' | 'yeti' | 'robot' | 'snowman'; bio: string; }
export type Visual = FabricVisual | HeadVisual | GoggleVisual | BoardVisual | StickerVisual | TrackVisual | TrailVisual | CharacterVisual;

export interface Item { id: string; slot: Slot; name: string; rarity: Rarity; blurb?: string; visual: Visual; }

/** What is worn. Values are item ids. */
export interface Look { character: string; jacket: string; pants: string; headwear: string; goggles: string; board: string; stickers: (string | null)[]; trail: string; }

export type Grab = 'indy' | 'melon' | 'method' | 'stalefish' | 'nose' | 'tail' | 'mute' | 'roast' | 'japan' | 'crail' | 'seatbelt' | 'rocket';

/** Everything the rider rig needs each frame. The caller places/rotates the root group (heading, slope, spin, flip);
 *  the rig only poses the body relative to the board. */
export interface RiderPose {
  state: 'ride' | 'air' | 'grind' | 'fall' | 'idle' | 'cheer';
  time: number;        // seconds, for idle motion
  speed: number;       // m/s
  crouch: number;      // 0 standing tall .. 1 fully compressed (charging a jump)
  edge: number;        // -1 heel-side .. +1 toe-side carve lean
  brake: number;       // 0..1 board thrown sideways
  grab: Grab | null; grabT: number;       // 0..1 how far into the grab
  spin: number; flip: number;             // rad/s, for arm and head follow-through
  impact: number;      // 0..1 landing compression, decays
  switchStance: boolean;
  tow: THREE.Vector3 | null;              // world position of the tow handle to hold, or null
  fallT: number;       // seconds since the fall began
  look: number;        // -1..1 where the head turns (left/right)
  tweak?: number;      // 0..1 grab boned out
  cork?: number;       // rad/s off-axis
  slide?: number;      // -1..1 on rails: which way the board is across
  press?: number;      // -1 tail .. 1 nose
  plant?: number;      // 0..1 one-hand hand plant on a lip
  wall?: number;       // -1..1 leaning into a wall ride
  stomp?: number;      // 0..1 perfect landing flourish
  scared?: number;     // 0..1 arms windmilling before a bail
  caught?: number;     // 0..1 hands up, busted
  carried?: boolean;   // lying strapped in a rescue sled
  powder?: number;     // 0..1 leaning back, front knee up
}
