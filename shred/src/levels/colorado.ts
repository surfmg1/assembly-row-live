// Aspen Highlands: the first storm of the year over gold aspens. A knife-edge ridge, a maroon chute, glades full of light, a ghost-town mine, a creek, a log lodge.
import type { Kit, LevelDef, Pt } from '../level-types'; import { curve, fbm, mix, n2, profile, ridged, smooth } from '../noise';
import { Shop, arc, drift, lips, plume, type Lip } from './mammoth-kit'; import { adit, falling, headframe, litter, logBridge, mill, oreTrack, shop, trestle } from './colorado-parts';
const L = 2000;
const base = profile([[0, 0.09], [-30, 0.17], [-74, 0.13], [-112, 0.2], [-136, 0.5], [-230, 0.54], [-300, 0.42], [-380, 0.48], [-450, 0.36], [-490, 0.42], [-600, 0.46], [-690, 0.38], [-740, 0.27], [-800, 0.32], [-850, 0.22], [-900, 0.37], [-960, 0.23], [-1020, 0.36], [-1080, 0.23], [-1140, 0.22],
  [-1185, 0.24], [-1238, 0.21], [-1250, 0.38], [-1284, 0.36], [-1300, 0.2], [-1356, 0.2], [-1364, 0.38], [-1392, 0.36], [-1412, 0.21], [-1500, 0.22], [-1562, 0.2], [-1582, 0.3], [-1640, 0.2], [-1664, 0.2], [-1684, 0.32], [-1740, 0.23], [-1800, 0.25], [-1862, 0.2], [-1884, 0.16], [-1896, 0.37], [-1922, 0.32], [-1944, 0.1], [-2000, 0.03], [-2120, 0.02]], -L - 200);
const center = curve([[60, 0], [0, 0], [-60, 3], [-120, -2], [-230, 24], [-340, -8], [-460, -38], [-530, -22], [-610, -46], [-690, -26], [-800, 18], [-920, -26], [-1040, 14], [-1130, -2], [-1190, -6], [-1400, -6], [-1500, 10], [-1600, -12], [-1720, 10], [-1850, 0], [-1960, 0], [-2060, 0]]);
const half = (z: number) => 10 + 36 * smooth(-105, -215, z) - 33 * smooth(-430, -515, z) + 13 * smooth(-675, -745, z) + 1.5 * smooth(-1130, -1180, z) + 8 * smooth(-1840, -1930, z);
const at = (z: number, s: number, w: number, len: number, h: number, cut = 3): Lip => ({ x: center(z) + s, z, w, len, h, cut });
const LIPS = [at(-44, 0, 12, 11, 0.9), at(-92, 1, 12, 12, 1.1), at(-196, -14, 24, 16, 2.1), at(-262, 16, 26, 16, 2.4), at(-330, -10, 28, 17, 2.3), at(-404, 8, 24, 15, 2), at(-541, -7, 10, 11, 1.6), at(-640, 7, 10, 11, 1.6), at(-694, 0, 20, 14, 2.2), at(-772, -13, 11, 11, 1.4), at(-834, 13, 11, 12, 1.6), at(-906, 0, 12, 13, 1.7), at(-988, -14, 11, 12, 1.6), at(-1062, 12, 12, 12, 1.6), at(-1772, -10, 15, 13, 1.9), at(-1812, 12, 15, 13, 1.9)].sort((a, b) => b.z - a.z);
const BANDS = [at(-222, 24, 20, 15, 6, 2.4), at(-296, 32, 22, 17, 7.5, 2.4), at(-286, -26, 18, 14, 5, 2.4), at(-372, -34, 22, 17, 8, 2.4), at(-590, 0, 6.5, 10, 3.2, 2.2)].sort((a, b) => b.z - a.z);
const near = (l: Lip[], x: number, z: number) => z > l[l.length - 1].z - 12 && z < l[0].z + 26 ? lips(l, x, z) : 0;
const chute = (z: number) => smooth(-470, -520, z) * smooth(-712, -668, z);
/** Creek crossings: z at x = 0, slope across, bridge x. */
const CREEK: [number, number, number][] = [[-1578, 0.16, -20], [-1680, -0.18, 14]], creekZ = (c: [number, number, number], x: number) => c[0] + c[1] * x;

export const colorado: LevelDef = {
  id: 'colorado', name: 'Aspen Highlands', place: 'Elk Mountains, Colorado', grade: 'blue', blurb: 'Early snow under golden aspens, then open bowls in the evening light.', goal: 'Reach the lodge',
  facts: 'Highland Peak is 12,392 feet and people hike the last ridge to ride the bowl. The mine town here is invented; Ashcroft, up the next valley, is a real one.', length: L, par: 112, medals: [10000, 26000, 55000], x0: -170, x1: 170,
  height(x, z) {
    const c = center(z), d = x - c, ad = Math.abs(d), w = half(z), out = Math.max(0, ad - w), side = d < 0 ? -1 : 1; let y = z > 10 ? base(10) - 0.42 * (z - 10) : base(z); const rough = fbm(x * 0.013, z * 0.013, 3) - 0.5;
    if (z > -270) { const dep = (12 + 24 * smooth(20, -80, z)) * (1 - smooth(-112, -266, z)), e = Math.max(0, ad - 5.5 - 1.6 * n2(z * 0.05, side * 4)); if (dep > 0.1) y -= dep * (1 - Math.exp(-e * 0.95 / dep)); y -= Math.max(0, ad - 62) * 0.32 * (1 - smooth(-110, -330, z)); y += smooth(12, 40, ad) * smooth(120, 60, ad) * ridged(x * 0.02, z * 0.018 + 4, 2) * 9 * (1 - smooth(-160, -240, z)); }
    const up = smooth(-160, -290, z) * smooth(-760, -680, z); if (up > 0) y += up * (0.0062 * Math.min(out, 70) ** 2 + Math.max(0, out - 70) * 0.35 + smooth(4, 60, out) * ridged(x * 0.012 + 9, z * 0.011, 3) * 26);
    const h = chute(z); if (h > 0) { const o = Math.max(0, ad - 12 - 2.5 * n2(z * 0.045 + side * 7, 2)), t = Math.min(o * 1.75, 36), T = t + 1.9 * Math.sin(t * 0.55 + z * 0.012 * side); y += h * (0.02 * Math.max(0, Math.min(ad, 14) - 6) ** 2 + (o > 0 ? T - 1.9 * Math.sin(z * 0.012 * side) : 0)); }
    if (z < -690) { const k = smooth(-690, -790, z) * smooth(-1900, -1720, z); y += k * (0.0038 * Math.min(out, 80) ** 2 * (0.55 + 0.9 * n2(z * 0.007 + side * 5, 6.5)) + Math.max(0, out - 80) * 0.24); }
    y += near(LIPS, x, z) + near(BANDS, x, z); y += rough * 14 * smooth(2, 60, out) * smooth(-L - 700, -L - 200, z) + (n2(x * 0.07, z * 0.055) - 0.5) * (0.6 + 1.4 * smooth(0, 20, out));
    if (z < -1540 && z > -1740) for (const q of CREEK) { const e = Math.abs(z - creekZ(q, x)); if (e < 6) y -= 1.15 * (1 - smooth(1.4, 5.2, e)); }
    if (z < -L - 60) { const v = -L - 60 - z; y += -22 * smooth(0, 260, v) + 230 * smooth(480, 1500, v) * (0.35 + 0.9 * n2(x * 0.0022 + 8, z * 0.0023 + 1)); } return y;
  },
  center, half,
  surface(x, z, _y, slope, o) {
    const ad = Math.abs(x - center(z)), d = ad / half(z), nn = n2(x * 0.09, z * 0.09), low = smooth(-1130, -1180, z); o.rock = smooth(0.88, 1.2, slope + (nn - 0.5) * 0.3) * smooth(-860, -720, z) + smooth(0.72, 0.84, n2(x * 0.035 + 7, z * 0.03)) * smooth(1.02, 1.3, d) * smooth(-760, -600, z); if (ad < 6 && z > -130) o.rock = 0;
    o.groom = smooth(0.95, 0.75, d) * low * smooth(-1500, -1440, z) + smooth(0.95, 0.78, d) * smooth(-1735, -1775, z); o.powder = mix(0.45, 0.7, smooth(0.3, 1, d)) * (z > -130 ? 0.5 : 1);
    const g = smooth(-700, -770, z) * smooth(-1880, -1780, z) * (1 - 0.6 * low); o.alt = g * smooth(0.5, 0.74, fbm(x * 0.05 + 3, z * 0.045, 2)) * (0.38 + 0.12 * smooth(0.5, 1.1, d)); o.ice = z > -135 ? smooth(0.7, 0.82, nn) * 0.4 : 0;
  },
  ground: { snow: '#f5f4f6', shade: '#98b0e6', rockA: '#5e302b', rockB: '#a8685a', strata: 0.85, alt: '#c98d2a', altB: '#8f5f22', ice: '#93b2c6' },
  time: 'dusk', timeNames: { dusk: 'Golden hour', bluebird: 'First storm clearing', night: 'Harvest moon' },
  times: {
    dusk: { zen: '#23458f', mid: '#7f9ac8', hor: '#ffd08a', sun: '#ffa554', sunI: 6.2, dir: [-0.6, 0.23, -0.77], glow: '#ffa648', glowAmt: 1.25, sky: '#7c9ce0', ground: '#b09078', fill: 0.62, fog: '#dcb48c', fogD: 0.00048, cloud: 0.4, cloudC: '#ffc890', stars: 0, snowfall: 0, expo: 0.98, bloom: 0.42, spark: 1.4, shafts: 0.95, flare: 0.9, warm: 0.8, tint: [1.02, 1, 0.98] },
    bluebird: { zen: '#2a4f8a', mid: '#7d9cc4', hor: '#dfe6ec', sun: '#fff0d8', sunI: 4.4, dir: [0.66, 0.4, -0.6], glow: '#ffeccc', glowAmt: 0.75, sky: '#93b2e4', ground: '#bcc6d8', fill: 0.78, fog: '#c3d0de', fogD: 0.0008, cloud: 0.68, cloudC: '#eef1f6', stars: 0, snowfall: 0.45, expo: 1.02, bloom: 0.3, spark: 1.2, shafts: 0.8, flare: 0.5, warm: 0.25, tint: [1.01, 1, 0.99] },
    night: { zen: '#060a1c', mid: '#142148', hor: '#4a4258', sun: '#ffe3b8', sunI: 1.5, dir: [-0.5, 0.42, -0.7], glow: '#8a6a4c', glowAmt: 0.6, sky: '#6078c2', ground: '#5e5a70', fill: 1.05, fog: '#2a2f4c', fogD: 0.0009, cloud: 0.3, cloudC: '#4a4a68', stars: 0.95, snowfall: 0.05, expo: 1.36, bloom: 0.7, spark: 0.7, shafts: 0.1, flare: 0, warm: 1.35 },
  },
  rules: { hurt: 18, rescue: 'toboggan', rescueLine: 'Patrol found you by the trail of leaves.', offCourse: 75 },
  ambience: 'forest', tracks: ['t_chair', 't_drift'],
  species: [{ kind: 'aspenGold', weight: 8, min: 0.8, max: 1.45 }, { kind: 'fir', weight: 1.5, min: 0.7, max: 1.4 }, { kind: 'aspenBare', weight: 0.9, min: 0.8, max: 1.3 }],
  forest(x, z, _y, slope) {
    if (z > -700 || slope > 0.95) return 0; const out = Math.abs(x - center(z)) - half(z); if (out < 1.5) return 0; if (z < -1850) return out < 22 ? 0 : 0.3; if (z < -1150 && z > -1510 && out < 9) return 0; if (z > -1210 && z < -1165 && x > 0 && out < 26) return 0; for (const c of CREEK) if (Math.abs(z - creekZ(c, x)) < 5) return 0;
    const clump = smooth(0.3, 0.62, fbm(x * 0.026, z * 0.026, 2)); return smooth(-700, -780, z) * (0.12 + 0.6 * clump) * smooth(1, 9, out);
  },
  build(k) { ridge(k); bowl(k); glades(k); mine(k); creek(k); finish(k); },
};
function ridge(k: Kit) {
  k.sign(-5, 'Highland Peak', '12,392 feet. Thin air, thin ridge'); k.scenery('startGate', 0, -5, { text: 'HIGHLANDS', colour: '#a8451f' }); k.scenery('prayerFlags', -9.5, 3, { yaw: 0.4 }); k.wire([[-8, 3.2, 8], [-1, 4.6, 12], [8, 3, 8]], { flags: true, sag: 0.6 });
  for (const [z, s] of [[-24, 7], [-52, -8], [-78, 8.5], [-100, -8]]) k.scenery('bamboo', ...k.at(z, s)); for (let i = 0; i < 60; i++) { const z = k.rr(-150, 14), s = (i % 2 ? 1 : -1) * k.rr(10, 42); k.tree(i % 5 ? 'boulder' : 'spire', ...k.at(z, s), { s: k.rr(0.45, 1.3) }); }
  k.coinLine(...k.at(-22, 2), ...k.at(-38, 0), 5); for (const l of LIPS) if (l.z > -100) arc(k, l.x, l.z, { v: 13, vy: 2, n: 5 }); k.coins(Array.from({ length: 8 }, (_, i): Pt => { const [x, z] = k.at(-70 - i * 9, -8 - i * 3.4); return [x, 0.9, z]; })); // the early way off, down the left face
  plume(k, Array.from({ length: 40 }, (_, i): [number, number, number] => { const [x, z] = k.at(8 - i * 3.4, 5.5); return [x, k.ground(x, z), z]; }), 4.5, [20, -8], 0.55); drift(k, -70, 80, -340, 10, [1, -0.7], 0.5, (x, z) => smooth(-340, -120, z) * (Math.abs(x) < 60 ? 1 : 0.6));
}
function bowl(k: Kit) {
  k.sign(-132, 'Highland Bowl', 'Everything below you is yours'); for (const l of LIPS) if (l.z < -150 && l.z > -420) arc(k, l.x, l.z, { v: 22, vy: 2, n: 7 }); const N = ['Red band drop', 'Sandstone step', 'Low band', 'Cheap seats'];
  BANDS.forEach((b, i) => { arc(k, b.x, b.z, { v: 21, vy: 1.5, n: 7, dt: 0.16 }); k.gap(i < 4 ? N[i] : 'Over the fin', b.x, b.z + 3, b.z - 13, b.w / 2, i < 4 ? 900 : 800); for (const d of [-1, 1]) for (let j = 0; j < 2; j++) k.tree('spire', b.x + d * (b.w / 2 + k.rr(-0.4, 1.4)), b.z - k.rr(-7, 1), { s: k.rr(0.4, 0.85) }); });
  k.gap('Off the ridge', center(-150), -108, -152, 40, 700); k.actor('raven', ...k.at(-240, 4), { path: 'shy', v: 2 }); for (let i = 0; i < 50; i++) { const z = k.rr(-700, -170); k.tree(i % 4 ? 'boulder' : 'spire', ...k.at(z, (i % 2 ? 1 : -1) * (half(z) + k.rr(6, 60))), { s: k.rr(0.5, 1.6) }); }
  k.sign(-484, 'Maroon Chute', 'Red rock left, red rock right'); for (const [z, s] of [[-506, 5], [-560, 6], [-616, -6], [-664, -5]] as const) k.coinLine(...k.at(z, s), ...k.at(z - 22, -s * 0.8), 7); for (const l of LIPS) if (l.z < -500 && l.z > -700) arc(k, l.x, l.z, { v: 21, vy: 2.5, n: 5 }); k.gap('Chute choke', center(-694), -692, -712, 9, 700);
  for (let i = 0; i < 46; i++) { const z = k.rr(-800, -640); k.tree('fir', ...k.at(z, (i % 2 ? 1 : -1) * (half(z) + k.rr(3, 30))), { s: k.rr(0.5, 1.1) }); }
}
/** Groves inside the run: z, metres right, length, width, trees. The lanes between them are the ride. */
const GROVES: [number, number, number, number, number][] = [[-786, 1, 15, 4.5, 9], [-846, -9, 14, 4, 8], [-858, 8, 14, 4, 7], [-932, -10, 17, 4, 9], [-936, 10, 17, 4, 9], [-1010, 1, 18, 5, 10], [-1076, -10, 13, 4, 7], [-1092, 9, 14, 4, 8]];
function glades(k: Kit) {
  k.sign(-724, 'Golden Glades', 'The storm came before the leaves let go'); for (const [z, s, len, w, n] of GROVES) for (let i = 0; i < n; i++) { const a = i * 2.4, q = Math.sqrt((i + 0.4) / n), [x, zz] = k.at(z + Math.cos(a) * q * len, s + Math.sin(a) * q * w); k.tree(i % 7 === 3 ? 'aspenBare' : 'aspenGold', x, zz, { s: k.rr(0.9, 1.5) }); }
  for (const l of LIPS) if (l.z < -760 && l.z > -1100) arc(k, l.x, l.z, { v: 20, vy: 3.5, n: 6 }); for (const [z, s] of [[-760, 12], [-815, -13], [-880, 0], [-960, 0], [-1030, -13], [-1046, 14]] as const) k.coinLine(...k.at(z, s), ...k.at(z - 26, s * 0.9), 7);
  // windfallen aspens to slide, pillows of new snow on stumps
  for (const [z, s, d, h] of [[-822, 0, 2, 0.75], [-900, -17, 1.5, 0.8], [-1040, 1, -2, 0.8]] as const) { const [a, b] = k.at(z, s), [c, e] = k.at(z - 15, s + d); k.rail([[a, h, b], [c, h + 0.5, e]], { style: 'log', name: 'Fallen aspen' }); k.mound(a, b + 5, 2.4, 4.5, 0.55); } k.jib('logSlide', ...k.at(-962, -15)); k.jib('treeBonk', ...k.at(-990, 15)); k.jib('whaleTail', ...k.at(-1112, 0));
  for (const [z, s] of [[-752, -8], [-800, 14], [-872, -17], [-916, 17], [-1000, 17], [-1052, -4]] as const) k.mound(...k.at(z, s), 4, 5, 1.25); k.gap('Glade gap', center(-906), -904, -922, 9, 700); k.gap('Leaf pile', center(-1062) + 12, -1060, -1076, 8, 600);
  k.actor('deer', ...k.at(-870, 27), { path: 'shy', v: 1.6 }); k.actor('deer', ...k.at(-876, 31), { path: 'shy', v: 1.5 }); k.actor('fox', ...k.at(-1024, -22), { path: 'shy', v: 1.6 }); k.actor('raven', ...k.at(-780, 2), { path: 'shy', v: 2 });
  falling(k, -650, -1900, k.quality === 'high' ? 420 : 200); litter(k, -720, -1880, k.quality === 'high' ? 9000 : 4000, () => { const z = k.rr(-1880, -720), q = k.rnd(), s = (k.rnd() < 0.5 ? -1 : 1) * (q < 0.55 ? k.rr(0, half(z)) : k.rr(half(z), half(z) + 14)), [x, zz] = k.at(z, s); return fbm(x * 0.05 + 3, zz * 0.045, 2) + k.rnd() * 0.25 > 0.6 ? [x, zz] : null; });
}
function mine(k: Kit) {
  const c = -6; k.sign(-1150, 'Lucky Magpie Mine', 'Silver, 1889 to 1893'); k.scenery('trailSign', ...k.at(-1146, -20), { text: 'GHOST TOWN' });
  adit(k, 36, -1168, -0.7); oreTrack(k, [[22, -1180], [16, -1190], [13, -1202], [12, -1216]], 0.55); k.mound(23, -1174, 3, 5, 0.6); trestle(k, c, -1196); headframe(k, c - 19, -1240); k.jib('kinkRail', c + 18, -1250); k.kicker(c - 13, -1212, { w: 6, len: 9, h: 1.5, yaw: 0 });
  mill(k, c, -1300); k.kicker(c - 16, -1322, { w: 7, len: 10, h: 2, yaw: 0 }); k.jib('trainCar', c + 17, -1318); k.gap('Assay office air', c - 16, -1322, -1340, 5, 600); k.jib('picnicTableLine', c - 17, -1366);
  k.sign(-1392, 'Main Street', 'Population: you'); const s = new Shop(); for (const [x, z, w, h, i] of [[-28, -1412, 7, 6.2, 0], [-27, -1424, 6, 5.4, 1], [-25, -1437, 8, 6.6, 2], [20, -1416, 8, 6.4, 3], [22, -1431, 6.5, 5.6, 0], [25, -1444, 7, 6.2, 1]] as const) shop(s, k, x + (x > 0 ? 6 : -4), z, x > 0 ? -Math.PI / 2 : Math.PI / 2, w, h, i); k.add(s.mesh());
  for (const [x, z] of [[-17, -1408], [18, -1418]] as const) k.rail([[x, 0.95, z], [x + 1, 0.95, z - 16]], { style: 'log', name: 'Hitching rail' }); k.kicker(1, -1420, { w: 8, len: 12, h: 2.6, yaw: 0 }); k.gap('High noon', 1, -1420, -1442, 7, 800); k.jib('spineRidge', center(-1470), -1470); k.wire([[-20, 5, -1420], [2, 6.8, -1424], [20, 5, -1428]], { bulbs: true, sag: 0.8 }); for (const [x, z] of [[-20, -1420], [20, -1428]]) k.scenery('stringPole', x, z);
  for (const [z, s] of [[-1290, 12], [-1290, -14], [-1452, -8]] as const) k.coinLine(...k.at(z, s), ...k.at(z - 22, s), 6); k.scenery('campFire', -19, -1396); k.scenery('cabin', -43, -1360, { yaw: 1.3 }); k.scenery('cabin', 38, -1290, { yaw: -1.2 });
}
function creek(k: Kit) {
  k.sign(-1530, 'Castle Creek', 'Hop it or find a bridge'); for (const q of CREEK) { const [, sl, bx] = q, zb = creekZ(q, bx), e = 5; for (const [a, b] of [[-62, bx - e], [bx + e, 62]]) k.crack(a, creekZ(q, a), b, creekZ(q, b), 4.6, { look: 'water' }); logBridge(k, bx, zb + 9, 17); void sl; k.scenery('trailSign', bx + 3.4, zb + 13, { text: 'BRIDGE' }); }
  const a = CREEK[0], b = CREEK[1]; for (const [q, x, h] of [[a, -2, 1.9], [a, 12, 1.2], [b, -4, 2.2], [b, -18, 1.2]] as const) { const z = creekZ(q, x) + 5.5; k.kicker(x, z, { w: 6.5, len: h * 5, h, yaw: 0 }); k.gap(q === a ? 'Creek hop' : 'Castle Creek gap', x, z, z - 13, 5, h > 1.5 ? 700 : 450); }
  k.jib('logSlide', ...k.at(-1612, 12)); for (const [z, s] of [[-1626, -10], [-1730, -8], [-1748, 12]] as const) { k.mound(...k.at(z, s), 5, 5, 1.3); k.coinLine(...k.at(z + 14, s), ...k.at(z - 14, s), 6); } for (let i = 0; i < 26; i++) { const q = CREEK[i % 2], x = k.rr(-60, 60), z = creekZ(q, x) + (i % 4 < 2 ? 1 : -1) * k.rr(4, 6.5); if (Math.abs(x - center(z)) < half(z) + 2) continue; k.tree('boulder', x, z, { s: k.rr(0.35, 0.9) }); } k.actor('deer', ...k.at(-1642, 27), { path: 'shy', v: 1.5 });
}
function finish(k: Kit) {
  k.sign(-1764, 'Last light', 'Follow the lanterns'); for (const l of LIPS) if (l.z < -1700) arc(k, l.x, l.z, { v: 20, vy: 4, n: 6 }); k.jib('snowDonut', ...k.at(-1836, 14)); k.jib('sRail', ...k.at(-1832, -14));
  k.kicker(-8, -1892, { w: 9, len: 14, h: 3.4, yaw: 0 }); k.kicker(9, -1890, { w: 8, len: 11, h: 2, yaw: 0 }); k.gap('Lantern send', -8, -1892, -1916, 7, 1200);
  // strings of light from aspen to aspen, closing in on the lodge
  const P: [number, number][] = [-1800, -1836, -1872, -1908, -1944, -1980, -2012].flatMap((z): [number, number][] => { const h = z > -1860 ? 26 : 27; return [[center(z) - h, z], [center(z) + h, z]]; }); for (const [x, z] of P) k.scenery('stringPole', x, z); for (let i = 0; i < 12; i++) k.wire([[P[i][0], 5.1, P[i][1]], [P[i + 2][0], 5.1, P[i + 2][1]]], { bulbs: true }); for (const i of [8, 10, 12]) k.wire([[P[i][0], 5.1, P[i][1]], [0, 7.6, P[i][1]], [P[i + 1][0], 5.1, P[i + 1][1]]], { bulbs: true, sag: 0.8 });
  k.scenery('finishArch', 0, -L + 4, { text: 'THE LOG LODGE', colour: '#a8451f' }); k.scenery('lodge', 3, -L - 40, { yaw: Math.PI, s: 1.5 }); for (const [x, z, y] of [[-44, -1962, 1.7], [46, -1968, -1.7], [-48, -2002, 1.9], [50, -2006, -1.9]]) k.scenery('cabin', x, z, { yaw: y }); for (const [x, z] of [[-18, -1978], [20, -1984], [-20, -2022], [20, -2026]]) k.scenery('firePit', x, z);
  for (let i = 0; i < 10; i++) k.scenery('picnicTable', (i % 2 ? 1 : -1) * (23 + (i % 3) * 4), -1964 - i * 6, { yaw: k.rr(-0.4, 0.4) }); for (let i = 0; i < 12; i++) k.actor('ped', (i % 2 ? 1 : -1) * k.rr(15, 22), -1950 - i * 5, { path: 'still', yaw: i % 2 ? -1.6 : 1.6 }); k.actor('dog', 14, -1970, { path: 'pace', span: 7, v: 2 }); for (let i = 0; i < 16; i++) { const s = i % 2 ? 1 : -1; k.tree('aspenGold', s * k.rr(33, 40), -1940 - i * 6.5, { s: k.rr(1, 1.5) }); }
  k.peak('maroonBells', { x: 60, z: -5000, y: 210, s: 1.6 }); k.peak('elkRange', { x: -3000, z: -4700, y: 90, s: 1.2, yaw: -0.35 }); k.peak('ridgeA', { x: 3300, z: -4600, y: 90, s: 1.25, yaw: 0.35 }); k.peak('ridgeB', { x: -2900, z: -900, y: 60, s: 1.1, yaw: -1.4 }); k.peak('ridgeC', { x: 2900, z: -900, y: 60, s: 1.1, yaw: 1.4 }); k.peak('elkRange', { x: 200, z: 3800, y: 120, s: 1.1, yaw: Math.PI }); k.mist(0, 6, -2950, 2600, 900, { density: 0.35 });
}
