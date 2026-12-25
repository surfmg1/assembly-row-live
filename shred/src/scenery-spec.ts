// Sizes, collision boxes, warm pools and drawing hints of every scenery kind. Local frame: metres, front faces -z, origin on the ground.
import type { SceneryKind } from './level-types';
export type Box6 = [number, number, number, number, number, number]; // x0, x1, z0, z1, y0, y1
export interface Info { radius: number; h: number; boxes?: Box6[]; lights?: [number, number, number][] }
export interface Spec extends Info {
  mesh?: string[]; snow?: number; two?: boolean; cull?: number; tints?: string[]; whole?: boolean;
  fire?: [number, number, number, number][]; steam?: [number, number, number, number][]; // x, y, z, size
  text?: { size: [number, number]; at: [number, number, number, number?][] /* x, y, z, yaw */; def: string; px: [number, number]; glow?: boolean };
}

export const SPEC: Record<SceneryKind, Spec> = {
  chairTower: { radius: .55, h: 10, snow: .7 }, gondolaTower: { radius: .9, h: 15, snow: .7 },
  lodge: { radius: 0, h: 12.5, snow: .95, boxes: [[-13, 13, -4, 8, 0, 7], [-6, 6, -6, 8, 0, 11], [-13, 13, -10.5, -4, 0, 1]], lights: [[0, -12, 13], [-9, -11, 8], [9, -11, 8]], cull: 0 },
  cabin: { radius: 0, h: 5.6, snow: 0, boxes: [[-3.4, 3.4, -3, 3.6, 0, 3.4], [-1.7, 1.7, -3, 3.6, 0, 5], [-3.4, 3.4, -4.9, -3, 0, .55]], lights: [[0, -5.6, 6]], tints: ['#7a4a2c', '#5e3a26', '#8a5a36'] },
  aframe: { radius: 0, h: 4.2, snow: .0, boxes: [[-2.9, 2.9, -4.2, 4.2, 0, 1.15]], tints: ['#c0161c'] },
  firePit: { radius: 1.55, h: 2.35, snow: .9, lights: [[0, 0, 9]], fire: [[0, .62, 0, .62], [.34, .6, .12, .46], [-.32, .6, -.1, .48], [.05, .6, -.34, .42], [-.08, .6, .36, .44]] },
  picnicTable: { radius: 1, h: .8, snow: .98, cull: 190 }, stringPole: { radius: .14, h: 5.2, snow: .8 },
  liftStation: { radius: 0, h: 6.6, snow: .95, boxes: [[-3.7, 3.7, -5.4, 5.4, 3.5, 6.6], [-.6, .6, -3.2, -2, 0, 3.6], [-.6, .6, 2.6, 3.8, 0, 3.6], [4.6, 6.6, -1.4, 1.4, 0, 2.9]], lights: [[0, -4, 7]], text: { size: [5.2, .8], at: [[3.76, 4.85, 0, Math.PI / 2], [-3.76, 4.85, 0, -Math.PI / 2]], def: 'SUMMIT EXPRESS', px: [832, 128] } },
  snowcat: { radius: 0, h: 3.2, snow: .8, boxes: [[-2.3, 2.3, -4.3, 4, 0, 2], [-1.4, 1.4, -2, .6, 0, 3.2]], tints: ['#c9281e'], lights: [[0, -7, 6]] }, snowgun: { radius: .8, h: 3.6, snow: .5 },
  trailSign: { radius: .2, h: 3.3, snow: .9, text: { size: [2.1, .92], at: [[0, 2.02, .075, 0], [0, 2.02, -.075, Math.PI]], def: 'Village', px: [512, 224] }, cull: 260 },
  slowBanner: { radius: 0, h: 2, snow: .3, two: true, text: { size: [5.7, 1.05], at: [[0, 1.12, .012, 0], [0, 1.12, -.012, Math.PI]], def: 'SLOW', px: [1024, 189] } },
  startGate: { radius: 0, h: 5.8, snow: .8, boxes: [[-6.7, -5.9, -.5, .5, 0, 5.8], [5.9, 6.7, -.5, .5, 0, 5.8]], text: { size: [9.4, 1.15], at: [[0, 4.95, .33, 0], [0, 4.95, -.33, Math.PI]], def: 'START', px: [1024, 125] }, tints: ['#d5281f'] },
  finishArch: { radius: 0, h: 7.4, snow: .6, boxes: [[-8.6, -7, -.8, .8, 0, 5], [7, 8.6, -.8, .8, 0, 5]], text: { size: [9, 1.35], at: [[0, 6.35, .86, 0], [0, 6.35, -.86, Math.PI]], def: 'FINISH', px: [1024, 154] }, tints: ['#d5281f'] },
  fenceNet: { radius: 0, h: 1.4, snow: .2, two: true, cull: 200 }, bamboo: { radius: 0, h: 1.8, snow: .1, cull: 190 },
  patrolHut: { radius: 0, h: 4, snow: .95, boxes: [[-2.3, 2.3, -1.8, 2, 0, 3.2]], lights: [[0, -2.8, 4]] },
  yurt: { radius: 3.4, h: 4, snow: .75, lights: [[0, -4.2, 5]] }, tent: { radius: 1.3, h: 1.5, snow: .4, tints: ['#e07a1f', '#2f7fa8', '#c23a35'] }, campFire: { radius: .7, h: .8, snow: .8, lights: [[0, 0, 7]], fire: [[0, .12, 0, .5], [.18, .1, .1, .36], [-.17, .1, -.08, .38]] },
  torii: { radius: 0, h: 7.4, snow: .9, boxes: [[-4, -3.2, -.4, .4, 0, 6.6], [3.2, 4, -.4, .4, 0, 6.6]] }, stoneLantern: { radius: .5, h: 2.35, snow: .95, lights: [[0, 0, 3.6]], cull: 260 },
  onsen: { radius: 0, h: 5, snow: .95, boxes: [[-4.6, 4.6, 5, 9.4, 0, 4], [-5.3, 5.3, -4.4, 4.2, 0, .7]], lights: [[0, 3.6, 7], [-5, -3, 4], [5, -3, 4]], steam: [[-2, .5, -1, 1.7], [1.8, .5, .6, 1.9], [0, .5, -2.4, 1.6], [-.8, .5, 1.6, 1.5]] },
  machiya: { radius: 0, h: 8.4, snow: .95, boxes: [[-7, 7, -4, 4.5, 0, 6.6], [-7.6, 7.6, -5.4, -4, 0, 3.4]], lights: [[-4, -6, 5], [0, -6, 5], [4, -6, 5]] }, komainu: { radius: .65, h: 2.2, mesh: ['komainuA', 'komainuB'], snow: .9, cull: 260 },
  prayerFlags: { radius: 0, h: 4.2, snow: 0, two: true }, chorten: { radius: 2.1, h: 6.6, snow: .9 }, woodHut: { radius: 0, h: 7.2, snow: 0, boxes: [[-3.8, 3.8, -3.2, 3.4, 0, 4.4]], lights: [[0, -4.8, 5]] },
  expeditionTent: { radius: 1.9, h: 1.75, snow: .35, tints: ['#f0a818', '#f0a818', '#e2571c'], lights: [[0, -1.6, 3]] }, oxygenPile: { radius: .9, h: .8, snow: .6, cull: 200 },
  chalet: { radius: 0, h: 9.6, snow: .97, boxes: [[-5.2, 5.2, -4.8, 4.8, 0, 7.2]], lights: [[0, -7, 8]] }, church: { radius: 0, h: 31, snow: .9, boxes: [[-2.5, 2.5, -9, -4, 0, 17], [-4.2, 4.2, -4, 9, 0, 8.5]], lights: [[0, -10.5, 5]] },
  mountainHut: { radius: 0, h: 10, snow: .95, boxes: [[-7, 7, -4.6, 4.6, 0, 8]], lights: [[0, -7, 8]] }, turfHouse: { radius: 0, h: 5.2, snow: .8, boxes: [[-7.4, 7.4, -3.6, 4.4, 0, 3.6]], lights: [[-4.8, -4.8, 3], [0, -4.8, 3], [4.8, -4.8, 3]] },
  lighthouse: { radius: 2.6, h: 16, snow: .5, lights: [[0, 0, 9]] }, wreckPlane: { radius: 0, h: 3.6, snow: .85, boxes: [[-1.5, 1.5, -9, 8, 0, 2.6], [-6, -1.5, -3.2, .4, 0, 1.2], [1.5, 6, -3.2, .4, 0, 1.2]] },
  geothermalPipe: { radius: 0, h: 1.6, snow: .5, boxes: [[-.5, .5, -6, 6, 0, 1.5]], steam: [[0, 1.5, 3.2, .7]] },
  escalator: { radius: 0, h: 7.1, mesh: ['escalator', 'escalatorBroken'], snow: 0, lights: [[0, -6.5, 4]] }, neonSign: { radius: 0, h: 1.8, snow: 0, text: { size: [6, 1.5], at: [[0, .9, .13, 0], [0, .9, -.13, Math.PI]], def: 'OPEN LATE', px: [768, 192], glow: true }, lights: [[0, 0, 5]] },
  holoAd: { radius: .9, h: 6, snow: 0, lights: [[0, 0, 5]], text: { size: [3, 4.6], at: [[0, 3.4, 0, 0], [0, 3.4, 0, Math.PI]], def: '', px: [256, 392], glow: true } },
  kiosk: { radius: 1.9, h: 3.1, snow: 0, lights: [[0, 0, 5]] }, vending: { radius: .75, h: 2, snow: 0, tints: ['#19e3ff', '#ff2fa0', '#b6ff3a'], lights: [[0, -1.2, 3]] }, mannequin: { radius: 1.2, h: 2.2, snow: 0 }, skylight: { radius: 0, h: 1.6, snow: .5 },
  catwalk: { radius: 0, h: 1.1, snow: 0, boxes: [[-6, 6, -.85, .85, -.25, .05]] }, pillar: { radius: 1, h: 13, snow: 0, lights: [[0, 0, 4]] }, monorail: { radius: 0, h: 11.5, snow: 0, boxes: [[-.8, .8, -.8, .8, 0, 6.6], [-1.6, 1.6, -12, 12, 6.6, 11.3]], lights: [[0, 0, 6]] },
  fountainDry: { radius: 4.1, h: 3.2, snow: 0 }, securityGate: { radius: 0, h: 3.4, snow: 0, boxes: [[-4.6, -3.7, -.5, .5, 0, 3.4], [3.7, 4.6, -.5, .5, 0, 3.4]], lights: [[0, 0, 6]] },
  probe: { radius: 1.9, h: 2.9, snow: 0 }, habDome: { radius: 5.2, h: 4.8, snow: 0, lights: [[0, -7.4, 6]] }, rover: { radius: 1.8, h: 2.3, snow: 0 }, antenna: { radius: 1, h: 9.5, snow: 0 },
  archRock: { radius: 0, h: 17, snow: 0, boxes: [[-14, -8, -3.6, 3.6, 0, 9], [8, 14, -3.6, 3.6, 0, 9]] }, geyserVent: { radius: 2, h: .9, snow: 0, steam: [[0, .7, 0, 1.3], [.1, .8, 0, 1]] }, bigCrystal: { radius: 1.9, h: 7, mesh: ['bigCrystalA', 'bigCrystalB'], snow: 0, tints: ['#49e0c8', '#9a7bff', '#49e0c8', '#ff7ab8'], lights: [[0, 0, 5]] },
  ribBones: { radius: 0, h: 8, snow: 0, boxes: [-11.2, -8, -4.8, -1.6, 1.6, 4.8, 8, 11.2].flatMap((z): Box6[] => [[-5.6, -4.8, z - .4, z + .4, 0, 4], [4.8, 5.6, z - .4, z + .4, 0, 4]]) },
  landerPad: { radius: 0, h: 9.5, snow: 0, boxes: [[-2.6, 2.6, -2.6, 2.6, 0, 9]], lights: [[0, 0, 11]] },
};
