// Megamall 99: the lie of the land. Distances are d = -z, metres from the start. Everything architectural reads the same functions as the snow.
import { curve, smooth, n2 } from '../noise';
export const L = 1900, SH = 5.6 /* storey */, BW = 7 /* shop bay */;
/** Chapter borders. */
export const D = { garden: 0, well: 336, food: 736, rink: 978, vent: 1082, servers: 1208, store: 1396, lobby: 1592, front: 1786, end: 1900 };
type Seg = [number, number] | number; // [length, slope] or a sheer drop in metres
const PLAN: Seg[] = [
  [26, 0.1], [54, 0.36], [36, 0.17], [70, 0.4], [34, 0.14], [66, 0.42], [30, 0.2], [20, 0.06], // winter garden
  4.5, [44, 0.44], [36, 0.17], 5.5, [46, 0.45], [36, 0.16], 6, [48, 0.46], [36, 0.17], 4.5, [42, 0.42], [34, 0.18], 5.5, [46, 0.45], [32, 0.17], // the well
  [44, 0.34], [38, 0.14], 2.6, [34, 0.44], [40, 0.16], [36, 0.34], [50, 0.13], // food court
  [104, 0.1], 5, [30, 0.56], [96, 0.43], // rink, the plunge, the duct
  [40, 0.4], [148, 0.29], // servers
  [60, 0.2], [60, 0.32], [62, 0.18], [14, 0.1], // department store
  8, [62, 0.42], [48, 0.17], [54, 0.28], [30, 0.08], // the lobby under the glass
  5.5, [58, 0.5], [20, 0.26], [300, 0.02],
];
const N = 5200, T = new Float32Array(N), LIPS: { d: number; h: number }[] = [];
{ let d = 0, y = 0, i = 0; const put = (to: number, sl: number) => { while (i < N && i * 0.5 < to) { T[i] = y - (i * 0.5 - d) * sl; i++; } y -= (to - d) * sl; d = to; }; for (const s of PLAN) if (typeof s === 'number') { LIPS.push({ d, h: s }); y -= s; } else put(d + s[0], s[1]); put(1e9, 0.02);
  // round the joints, but keep each lip crisp
  const S = T.slice(); for (let k = 0; k < N; k++) { const at = k * 0.5; let r = 14; for (const l of LIPS) r = Math.min(r, Math.max(0, Math.floor((Math.abs(at - l.d) - 0.5) * 2))); let a = 0; for (let q = -r; q <= r; q++) a += S[Math.min(N - 1, Math.max(0, k + q))]; T[k] = a / (2 * r + 1); } const e = T[L * 2]; for (let k = 0; k < N; k++) T[k] -= e; }
export const lips = LIPS;
/** Floor height on the centre line, no banks. */
export const Y = (d: number) => { if (d < 0) return T[0] - d * 0.1; const u = Math.min(N - 2, d * 2), i = u | 0; return T[i] + (T[i + 1] - T[i]) * (u - i); };
export const top = Y(0), levelNo = (y: number) => Math.max(0, Math.round(y / top * 99));
const cx = curve([[0, 0], [-150, 10], [-336, -6], [-520, -26], [-736, 6], [-900, 26], [-1082, 10], [-1208, -10], [-1396, 8], [-1592, -4], [-1786, 0], [-1900, 0]]);
export const center = (z: number) => cx(z);
const HALF: [number, number][] = [[-80, 22], [60, 24], [300, 22], [350, 18], [700, 19], [750, 25], [960, 25], [985, 20], [1064, 20], [1084, 10], [1200, 10], [1222, 22], [1384, 22], [1402, 18], [1580, 18], [1604, 23], [1780, 21], [1810, 24], [2200, 26]];
export const halfD = (d: number) => { for (let i = 1; i < HALF.length; i++) if (d < HALF[i][0]) { const a = HALF[i - 1], b = HALF[i]; return a[1] + (b[1] - a[1]) * smooth(a[0], b[0], d); } return 26; };
export const half = (z: number) => halfD(-z);
/** Distance from the centre line to the wall. */
export const wallD = (d: number) => d < 1070 ? halfD(d) + 7 : d < 1206 ? 11.4 : d < D.store ? 33 : d < D.lobby ? 26 : d < D.front ? 31 : 46;
/** 1 inside the round duct, with a run-in and run-out. */
export const ductK = (d: number) => smooth(1078, 1090, d) * smooth(1214, 1200, d);
export const pipeK = (d: number) => smooth(1212, 1236, d) * smooth(1392, 1366, d);
export const gone = (x: number, z: number) => n2(x * 0.09 + 5, z * 0.07);
export function height(x: number, z: number): number {
  const d = -z, c = center(z), dx = Math.abs(x - c), w = halfD(d); let y = Y(d); const out = Math.max(0, dx - w), t = ductK(d), p = pipeK(d);
  if (t < 1 && p < 1) { y += (out * 0.34 + 0.045 * Math.min(out, 9) ** 2) * (1 - t) * (1 - p) * (d < 1800 ? 1 : 0.5); y += (n2(x * 0.12, z * 0.12) - 0.5) * 0.7 * smooth(4, 20, d) * (1 - t) + (n2(x * 0.035, z * 0.035 + 9) - 0.5) * 1.5 * smooth(20, 60, d) * (1 - p) * (1 - t); }
  if (t > 0) { const q = Math.min(dx, 10.4), r = 11.2; y += (r - Math.sqrt(r * r - q * q) + Math.max(0, dx - 10.4) * 1.5) * t; }
  if (p > 0) { const q = Math.max(0, Math.min(dx, 17.5) - 6.5) / 11; y += (6.4 * q * q * (1.6 - 0.6 * q) + Math.max(0, dx - 17.5) * 0.05) * p; }
  return y;
}
