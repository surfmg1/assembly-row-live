// Yosemite: granite all the way down. A sub-dome, onion-skin slabs, a cirque of domes over a frozen lake, giant sequoias, a gully under a frozen waterfall, and a valley full of rangers.
import type { LevelDef, Surface } from '../level-types'; import { curve, fbm, n2, profile, ridged, smooth, mix } from '../noise';
import { bandAt, domeAt, sheets, type Band, type Dome } from './yosemite-kit'; import { dress } from './yosemite-mesh';
const L = 2200;
const base = profile([[0, 0.06], [-26, 0.2], [-90, 0.46], [-200, 0.4], [-480, 0.42], [-540, 0.3], [-620, 0.36], [-810, 0.34], [-862, 0.1], [-900, 0.035], [-965, 0.03], [-990, 0.12], [-1025, 0.36], [-1340, 0.31], [-1400, 0.46], [-1650, 0.48], [-1730, 0.36], [-1800, 0.2], [-1900, 0.16], [-2050, 0.13], [-2150, 0.09], [-2200, 0.05], [-2300, 0.01]], -L - 200);
export const center = curve([[0, 0], [-60, 0], [-210, 16], [-430, -32], [-640, 22], [-790, -8], [-930, -4], [-1040, 10], [-1120, 0], [-1190, -8], [-1250, -24], [-1350, 4], [-1480, 42], [-1610, 22], [-1720, -14], [-1860, -6], [-2000, 4], [-2200, 0]]);
export const half = curve([[0, 20], [-80, 26], [-460, 28], [-560, 34], [-680, 42], [-950, 44], [-1040, 30], [-1330, 28], [-1395, 15], [-1640, 14], [-1710, 26], [-1800, 34], [-2200, 38]]);
/** Cliffs, top to bottom. The ramp side is the careful line. */
export const BANDS: Band[] = [
  { z: -128, h: 6, easy: 1, a: 6, b: 18 }, { z: -262, h: 8, easy: -1, a: 5, b: 18, bow: 9 }, { z: -402, h: 11, easy: 1, a: 6, b: 19, bow: 11 }, { z: -1015, h: 6, easy: -1, a: 4, b: 18 }, { z: -1412, h: 7, easy: -1, a: 1, b: 9, ramp: 40, bow: 3 }, { z: -1652, h: 13, easy: -1, a: 0, b: 9, ramp: 60, bow: 4 }];
/** Domes of the cirque; the first four are in the way on purpose, the rest are the skyline. */
export const DOMES: Dome[] = [{ x: -4, z: -575, r: 34, up: 80, down: 34, h: 9 }, { x: 34, z: -668, r: 32, up: 90, down: 36, h: 13 }, { x: -20, z: -742, r: 34, up: 80, down: 36, h: 12 }, { x: 38, z: -802, r: 26, up: 60, down: 30, h: 9 },
  { x: -150, z: -700, r: 92, up: 150, down: 90, h: 86 }, { x: 178, z: -760, r: 100, up: 140, down: 100, h: 104 }, { x: -170, z: -930, r: 90, up: 100, down: 90, h: 74 }, { x: 205, z: -985, r: 96, up: 90, down: 90, h: 66 }, { x: -330, z: -560, r: 130, up: 170, down: 120, h: 130 }, { x: 420, z: -620, r: 170, up: 200, down: 150, h: 170 }];
export const LAKE = { x: -4, z: -925, rx: 47, rz: 46 }, GULLY = (z: number) => smooth(-1350, -1410, z) * smooth(-1705, -1650, z);
/** The Merced: where the middle of the river is. */
export const river = (x: number) => -1978 + 9 * Math.sin(x / 36) + x * 0.05;
export const BRIDGE = { x: 13, w: 5 };
const lake = (x: number, z: number) => { const u = (x - LAKE.x) / LAKE.rx, v = (z - LAKE.z) / LAKE.rz; return u * u + v * v; };
export const yosemite: LevelDef = {
  id: 'yosemite', name: 'Yosemite', place: 'Sierra Nevada, California', grade: 'black', blurb: 'Granite domes, frozen waterfalls and giant trees. You are not supposed to be here.', goal: 'Reach the meadow',
  facts: 'For a few evenings in late February the sun can light Horsetail Fall on El Capitan like fire.', length: L, par: 112, medals: [14000, 34000, 70000], x0: -176, x1: 232,
  height(x, z) {
    const c = center(z), w = half(z), d = x - c, ad = Math.abs(d), out = Math.max(0, ad - w); let y = base(z);
    for (const b of BANDS) if (z < b.z + 24) y += bandAt(b, d, z, x); else y += b.h;
    const slabs = smooth(-40, -90, z) * smooth(-560, -480, z), cirque = smooth(-520, -600, z) * smooth(-1030, -985, z), gully = GULLY(z), valley = smooth(-1690, -1800, z + (ad > 190 ? 420 * (n2(x * 0.003, 2) - 0.6) * smooth(190, 420, ad) : 0)), grove = smooth(-1000, -1050, z) * smooth(-1370, -1330, z);
    if (slabs > 0) y += slabs * sheets(x, z, 23, 1.25);
    if (cirque > 0) { if (z < -500 && z > -1100) for (const o of DOMES) y += domeAt(o, x, z); y += cirque * 34 * smooth(20, 150, out); const k = lake(x, z); if (k < 1.3) y += -1.1 * smooth(1.25, 0.95, k); }
    // the ridge you start on falls away both sides; lower down the walls close in
    const ridge = 1 - smooth(-440, -600, z); if (ridge > 0) y += ridge * (0.012 * Math.min(out, 16) ** 2 - 210 * smooth(20, 260, out) - 0.1 * Math.min(500, Math.max(0, out - 260)));
    if (grove > 0) y += grove * (0.16 * Math.min(out, 170) + 1.6 * Math.sin(d * 0.16 + z * 0.02) * smooth(0, 16, ad));
    if (gully > 0) { y += gully * ((d > 0 ? 96 * smooth(1, 24, out) + 0.5 * Math.min(110, Math.max(0, out - 24)) : 9 * smooth(0, 16, out) + 0.42 * Math.min(120, Math.max(0, out - 14))) + 3.4 * Math.min(1.3, ad / w) ** 2); }
    if (valley > 0) { const m = x > 0 ? smooth(-1880, -1960, z) * smooth(-2230, -2120, z) : 0, nx = 18 * n2(z * 0.012, 8) + 5 * m * ridged(z * 0.03, 4, 2); y += valley * (330 * smooth(118 + 32 * m, 330 - 104 * m, Math.abs(x) + nx)); }
    if (ad > 190) { const f = smooth(190, 620, ad); y += f * ((ridged(x * 0.0021 + 3, z * 0.0021, 4) - 0.32) * 260 + (n2(x * 0.0011 + 9, z * 0.0011) - 0.5) * 120) - 260 * smooth(900, 1700, ad); }
    if (z < -1930 && z > -2030) { const r = Math.abs(z - river(x)); y -= 2.3 * smooth(6.4, 3.4, r); }
    const rough = smooth(0, 40, out); y += (fbm(x * 0.012, z * 0.012, 3) - 0.5) * (26 * rough * (1 - valley * 0.9)); const flat = cirque > 0 && lake(x, z) < 1.4 ? smooth(0.95, 1.35, lake(x, z)) : 1; y += (fbm(x * 0.055, z * 0.055, 2) - 0.5) * (0.9 + 2.4 * smooth(0, 20, out)) * flat * (1 - 0.6 * valley);
    if (z > 40) y += ridged(x * 0.005, z * 0.005, 3) * 60 * smooth(60, 420, z) * smooth(500, 60, Math.abs(x)); return y;
  },
  center, half,
  surface(x, z, _y, slope, o: Surface) {
    const c = center(z), q = Math.abs(x - c) / half(z), slabs = smooth(-40, -90, z) * smooth(-560, -480, z), cirque = smooth(-540, -600, z) * smooth(-1030, -985, z), gully = GULLY(z), n = n2(x * 0.045 + 3, z * 0.018) * 0.65 + n2(x * 0.16, z * 0.09 + 7) * 0.35;
    // bare granite: worn noses, sheets the wind has cleaned, and everything too steep to hold snow
    o.alt = Math.max(smooth(0.66, 0.92, slope), (slabs + cirque * 0.8) * smooth(0.5, 0.6, n + 0.16 * smooth(0.5, 1.5, q)) * smooth(0.12, 0.3, slope)); o.rock = smooth(1.5, 1.9, slope); if (o.rock > 0.5) o.alt *= 0.4;
    o.powder = mix(0.2, 0.75, smooth(0.7, 1.3, q)) * (1 - 0.5 * slabs); if (gully > 0) o.powder = 0.35; const k = z > -1000 && z < -850 ? lake(x, z) : 9; if (k < 1.1) { o.ice = smooth(1.02, 0.9, k) * smooth(0.25, 0.45, n2(x * 0.05, z * 0.05)); o.powder = 0; o.alt = 0; }
    if (gully > 0) o.ice = gully * smooth(0.62, 0.74, n2(x * 0.1, z * 0.03)) * smooth(0.95, 0.5, q); if (z < -1930 && z > -2030 && Math.abs(z - river(x)) < 4.6) { o.ice = 0.9; o.alt = 0; o.powder = 0; } o.groom = 0;
  },
  ground: { snow: '#f2f5fa', shade: '#9bb4e6', rockA: '#74757a', rockB: '#aeadab', strata: 0.05, alt: '#b4b4b4', altB: '#7d7f84', ice: '#4d8ea6' },
  time: 'dusk', timeNames: { dusk: 'Firefall', bluebird: 'Bluebird', night: 'Moonlight' },
  times: {
    dusk: { zen: '#27407c', mid: '#8a8eb8', hor: '#ffc08c', sun: '#ffa862', sunI: 5.6, dir: [-0.74, 0.21, -0.62], glow: '#ffa050', glowAmt: 1.2, sky: '#6f98e6', ground: '#9a9aa6', fill: 0.68, fog: '#cdaa9c', fogD: 0.0004, cloud: 0.4, cloudC: '#ffb290', stars: 0.05, snowfall: 0, expo: 0.95, bloom: 0.36, spark: 1.1, shafts: 0.9, flare: 0.9, warm: 0.95, tint: [1, 1, 1] },
    bluebird: { zen: '#1550ac', mid: '#5597e4', hor: '#dcebf7', sun: '#fff0d8', sunI: 3.9, dir: [-0.66, 0.44, 0.24], glow: '#fff1d6', glowAmt: 0.75, sky: '#9cc2f4', ground: '#cdd5e2', fill: 0.72, fog: '#c2d7ec', fogD: 0.00036, cloud: 0.2, cloudC: '#ffffff', stars: 0, snowfall: 0, expo: 1.0, bloom: 0.2, spark: 1.6, shafts: 0.5, flare: 0.8, warm: 0.12, tint: [1.02, 1, 0.98] },
    night: { zen: '#04081c', mid: '#0f2048', hor: '#2f4468', sun: '#c2d2ff', sunI: 1.75, dir: [-0.62, 0.52, -0.3], glow: '#6a80b8', glowAmt: 0.5, sky: '#5a78c8', ground: '#4c587c', fill: 0.95, fog: '#1f2d4e', fogD: 0.00075, cloud: 0.2, cloudC: '#3b4a70', stars: 1, snowfall: 0, expo: 1.35, bloom: 0.55, spark: 0.9, shafts: 0.1, flare: 0, warm: 1.25 },
  },
  rules: { hurt: 34, rescue: 'helicopter', rescueLine: 'Valley rescue flew you out. They have questions.', offCourse: 60, law: { who: 'ranger', mph: 33, zones: [[-1790, -2160]], speed: 15.5, line: 'The rangers have your board. It is now evidence.' } },
  ambience: 'alpine', tracks: ['t_vert', 't_chair'],
  species: [{ kind: 'jeffrey', weight: 4, min: 0.7, max: 1.3 }, { kind: 'fir', weight: 5, min: 0.6, max: 1.25 }, { kind: 'boulder', weight: 1.1, min: 0.6, max: 1.9 }, { kind: 'snag', weight: 0.3 }],
  forest(x, z, _y, slope) {
    const c = center(z), w = half(z), d = Math.abs(x - c) - w; if (d < 1.5 || slope > 0.95) return 0; if (Math.abs(x) > 176 && d > 190) { const e = 12, g = Math.hypot(yosemite.height(x + e, z) - yosemite.height(x - e, z), yosemite.height(x, z + e) - yosemite.height(x, z - e)) / (2 * e); if (g > 0.8) return 0; } const cl = smooth(0.4, 0.7, fbm(x * 0.02, z * 0.02, 2));
    if (z > -520) return 0.012 + 0.05 * cl * smooth(30, 120, d); if (z > -1000) { if (lake(x, z) < 1.35) return 0; for (const o of DOMES) if (domeAt(o, x, z) > 5) return 0; return (0.02 + 0.2 * cl) * smooth(2, 26, d); }
    if (z > -1360) return (0.05 + 0.24 * cl) * smooth(3, 18, d); if (z > -1690) return x > c ? 0 : 0.42 * smooth(1.5, 9, d);
    if (Math.abs(z - river(x)) < 10 || (z > -1935 && z < -1862 && x < c - w + 4 && d < 30)) return 0; return (z < -2060 ? 0.05 : 0.12 + 0.4 * cl) * smooth(2, 14, d);
  },
  build(k) { dress(k); },
};
