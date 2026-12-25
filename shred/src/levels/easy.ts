// Small helpers shared by several places.
import type { Kit } from '../level-types'; import { smooth } from '../noise';
/** Rises between a and b going down the hill, falls between c and d (a > b > c > d). */
export const win = (z: number, a: number, b: number, c: number, d: number) => smooth(a, b, z) * smooth(d, c, z);
/** Coins along the flight off a natural lip. */
export function arc(k: Kit, z: number, s: number, n = 5, v = 21): void { const [x, q] = k.at(z, s), g = k.ground(x, q + 0.5), sl = Math.max(-0.6, Math.min(0.2, (g - k.ground(x, q + 3.5)) / 3)), gr = 7 * (k.level.gravity ?? 1), P: [number, number, number][] = []; for (let i = 0; i < n; i++) { const t = 0.12 + i * 0.16, zz = q - v * t, y = g + 0.5 + (sl * v + 1.2) * t - gr * t * t; P.push([x, Math.max(0.9, y - k.ground(x, zz) + 0.9), zz]); } k.coins(P); }
/** Coins that draw a line through [z, s] points. */
export function trail(k: Kit, pts: [number, number][], n = 6): void { for (let i = 0; i < pts.length - 1; i++) { const [a, s] = pts[i], [b, q] = pts[i + 1]; k.coinLine(...k.at(a, s), ...k.at(b, q), n); } }
export const day = { stars: 0, snowfall: 0, bloom: 0.2, shafts: 0.4, flare: 0.8, warm: 0.12 };
