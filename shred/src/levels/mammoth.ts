// Mammoth: off a wind-loaded cornice at 11,000 feet, down a gully the wind carved like a half pipe, through old firs, into an enormous park.
import type { Kit, LevelDef, Pt } from '../level-types'; import { curve, fbm, hash2, mix, n2, profile, ridged, smooth } from '../noise';
import { arc, drift, lips, plume, type Lip } from './mammoth-kit'; import { curl, floods, woolly } from './mammoth-parts';
const L = 2100, CZ = -64;
const base = profile([[0, 0.1], [-40, 0.15], [-62, 0.14], [-80, 0.42], [-200, 0.45], [-290, 0.38], [-360, 0.29], [-500, 0.31], [-660, 0.29], [-700, 0.36], [-770, 0.22], [-820, 0.4], [-880, 0.24], [-940, 0.36], [-1000, 0.25],
  [-1050, 0.27], [-1070, 0.2], [-1092, 0.15], [-1103, 0.4], [-1132, 0.42], [-1150, 0.2], [-1190, 0.27], [-1206, 0.2], [-1230, 0.14], [-1241, 0.42], [-1272, 0.43], [-1292, 0.2], [-1330, 0.28], [-1350, 0.2], [-1378, 0.13], [-1390, 0.43], [-1426, 0.44], [-1446, 0.22],
  [-1500, 0.27], [-1520, 0.3], [-1660, 0.28], [-1690, 0.2], [-1750, 0.16], [-1790, 0.115], [-1940, 0.11], [-1965, 0.24], [-2010, 0.2], [-2030, 0.32], [-2055, 0.12], [-2100, 0.03], [-2220, 0.02]], -L - 200);
const center = curve([[60, 0], [0, 0], [-80, 0], [-200, -26], [-350, 6], [-470, 44], [-590, 14], [-700, -34], [-830, -50], [-960, -14], [-1050, 0], [-1240, 0], [-1410, 0], [-1470, 14], [-1530, 20], [-1660, 20], [-1730, 4], [-1840, -34], [-1950, -8], [-2030, 0], [-2160, 0]]);
const half = (z: number) => 40 + 6 * smooth(-60, -140, z) - 25 * smooth(-330, -410, z) + 3 * smooth(-650, -720, z) + 5 * smooth(-1000, -1060, z) - 4 * smooth(-1460, -1510, z) + 3 * smooth(-1660, -1710, z) + 10 * smooth(-1960, -2050, z);
const edge = (x: number) => CZ + 5 * Math.sin(x * 0.041 + 0.6) + 2.2 * Math.sin(x * 0.13); // where the cornice breaks
const bite = (x: number) => 0.56 * smooth(-17, -8, x) + 0.44 * smooth(9, 17, x) - 0.75 * smooth(58, 82, x) + 0.5 * smooth(-60, -90, x); // 0 shoulder .. 1 the big one
// wind lips and rock kicks, s = metres right of the line
const at = (z: number, s: number, w: number, len: number, h: number, cut = 3): Lip => ({ x: center(z) + s, z, w, len, h, cut });
const LIPS = [at(-168, -17, 22, 15, 1.9), at(-196, 14, 26, 17, 2.4), at(-262, -8, 30, 16, 2.1), at(-318, 12, 24, 15, 2), at(-402, 0, 16, 13, 1.6), at(-446, 13, 13, 13, 2.1), at(-497, -13, 13, 14, 2.3), at(-548, 12, 13, 13, 2.2), at(-600, -12, 13, 14, 2.4), at(-652, 0, 18, 15, 2.2), at(-742, 10, 14, 12, 1.5), at(-806, 11, 15, 12, 1.6), at(-868, -12, 14, 13, 1.7), at(-932, 9, 15, 13, 1.7), at(-1968, 0, 60, 24, 1.4, 9)].sort((a, b) => b.z - a.z);
const ROCKS = [at(-150, -33, 20, 17, 7, 2.4), at(-232, 25, 22, 19, 8.5, 2.4), at(-268, -36, 17, 14, 6, 2.4), at(-300, 37, 15, 14, 6, 2.4), at(-205, -52, 26, 20, 12, 3), at(-170, 58, 26, 22, 14, 3)].sort((a, b) => b.z - a.z);
const near = (l: Lip[], x: number, z: number) => z > l[l.length - 1].z - 12 && z < l[0].z + 26 ? lips(l, x, z) : 0;
/** The gully: 0..1 along the run. */
const gul = (z: number) => smooth(-372, -430, z) * smooth(-690, -636, z), pip = (z: number) => smooth(-1512, -1534, z) * smooth(-1668, -1650, z);

export const mammoth: LevelDef = {
  id: 'mammoth', name: 'Mammoth', place: 'Eastern Sierra, California', grade: 'blue', blurb: 'Off the cornice at 11,000 feet, wind lips, and the biggest park in the west.', goal: 'Reach the lodge',
  facts: 'Mammoth Mountain is a lava dome volcano, 11,053 feet high. From the top you look west to the Minarets and Mount Ritter.', length: L, par: 118, medals: [12000, 30000, 62000], x0: -170, x1: 170,
  height(x, z) {
    const c = center(z), d = x - c, ad = Math.abs(d), w = half(z), out = Math.max(0, ad - w), side = d < 0 ? -1 : 1; let y = z > 8 ? base(8) - 0.34 * (z - 8) : base(z);
    if (z > -200) { const v = edge(x) - z, f = Math.min(1, Math.max(0, bite(x))), hs = 9.2 * f, hl = 7 * Math.min(1, f * 1.6); y += hs * (1 - smooth(0, 3.2, v)) + hl * (1 - smooth(2, 42, v)) + (17 - hs - hl) * (1 - smooth(0, 132, v)); if (v < 0 && v > -9) y += 0.7 * f * Math.exp(-(((v + 2) / 2.6) ** 2)); }
    const upper = smooth(-620, -380, z), rough = fbm(x * 0.012, z * 0.012, 3) - 0.5;
    if (z > -700 && out > 0) { const rim = smooth(-40, -150, z), r = ridged(x * 0.011 + 3, z * 0.009, 3); y += rim * upper * (0.0058 * Math.min(out, 70) ** 2 + Math.max(0, out - 70) * 0.3) + upper * smooth(4, 60, out) * r * 30 * (0.35 + 0.65 * rim); if (z > -40) y -= out * 0.16 * smooth(-40, 0, z); }
    const g = gul(z); if (g > 0) { const k = 9 * (0.85 + 0.3 * Math.sin(z * 0.043 + side * 1.4)), t = Math.min(1, Math.max(0, (ad - 4.5) / 15.5)); y += g * (k * t * t - Math.min(2.6, Math.max(0, ad - 21.5) * 0.16) + 0.012 * Math.max(0, ad - 40) ** 2 * (ad < 90 ? 1 : 0) + (ad >= 90 ? 30 + (ad - 90) * 0.3 : 0)); }
    if (z < -640) { const k = smooth(-640, -760, z) * smooth(-2010, -1800, z); y += k * (0.0036 * Math.min(out, 80) ** 2 * (0.5 + n2(z * 0.007 + side * 5, 1.5)) + Math.max(0, out - 80) * 0.2); }
    const p = pip(z); if (p > 0) { const t = Math.min(1, Math.max(0, (ad - 5.5) / 9.5)); y += p * (ad < 15 ? 5.6 * (1 - Math.sqrt(Math.max(0, 1 - t * t * 0.93))) / 0.7354 : ad < 20 ? 5.6 : 5.6 * (1 - smooth(20, 30, ad))); }
    y += near(LIPS, x, z) + near(ROCKS, x, z); y += rough * 15 * smooth(2, 60, out) * smooth(-L - 700, -L - 200, z) + (n2(x * 0.06, z * 0.05) - 0.5) * (0.7 + 1.5 * smooth(0, 20, out)) * (1 - p);
    if (z < -L - 60) { const v = -L - 60 - z; y += -26 * smooth(0, 260, v) + 230 * smooth(500, 1500, v) * (0.35 + 0.9 * n2(x * 0.0021 + 3, z * 0.0024 + 1)) * (1 + 0.5 * (n2(x * 0.007, z * 0.007) - 0.5)); } return y;
  },
  center, half,
  surface(x, z, _y, slope, o) {
    const ad = Math.abs(x - center(z)), d = ad / half(z), park = smooth(-985, -1040, z), top = smooth(-360, -300, z), nn = n2(x * 0.09, z * 0.09);
    o.rock = smooth(0.92, 1.3, slope + (nn - 0.5) * 0.35) * smooth(-900, -700, z) + smooth(0.72, 0.84, n2(x * 0.03 + 7, z * 0.026)) * smooth(1.05, 1.35, d) * smooth(-700, -560, z) * 0.9; if (z < edge(x) + 3 && z > edge(x) - 7 && Math.abs(x) < 60) o.rock *= 0.15; o.rock *= 1 - gul(z) * (ad < 26 ? 1 : 0);
    o.groom = Math.max(smooth(1.02, 0.86, d) * park, smooth(0.42, 0.3, d) * smooth(-690, -720, z) * (1 - park), smooth(-20, -10, z) * smooth(0.5, 0.35, d) * smooth(20, 6, z)); o.powder = mix(mix(0.42, 0.62, smooth(0.2, 0.9, d)), 0.3, top * smooth(0.6, 0.8, nn)); o.ice = z > -70 ? smooth(0.66, 0.8, nn) * 0.45 : pip(z) * (ad < 15 ? 0.3 : 0);
  },
  ground: { snow: '#f2f5fb', shade: '#93b4ea', rockA: '#564b47', rockB: '#a08d7e', strata: 0.12, ice: '#8fb4cc' },
  time: 'bluebird', timeNames: { bluebird: 'Bluebird, wind at the top', dusk: 'Alpenglow', night: 'Night park' },
  times: {
    bluebird: { zen: '#123f97', mid: '#4389de', hor: '#dcebf7', sun: '#ffecd0', sunI: 5.4, dir: [0.7, 0.35, -0.6], glow: '#ffeec9', glowAmt: 0.85, sky: '#7fadf0', ground: '#b9c8e2', fill: 0.68, fog: '#bcd4ee', fogD: 0.00033, cloud: 0.2, cloudC: '#ffffff', stars: 0, snowfall: 0, expo: 1.0, bloom: 0.26, spark: 1.8, shafts: 0.75, flare: 0.85, warm: 0.12, tint: [1.02, 1, 0.98] },
    dusk: { zen: '#1b2c6e', mid: '#7a78b8', hor: '#ff9d86', sun: '#ffa36e', sunI: 5.8, dir: [-0.78, 0.2, -0.58], glow: '#ff8a5a', glowAmt: 1.0, sky: '#7288dc', ground: '#a9869c', fill: 0.58, fog: '#c79d9e', fogD: 0.00045, cloud: 0.42, cloudC: '#ff9d92', stars: 0.12, snowfall: 0, expo: 0.97, bloom: 0.42, spark: 1.2, shafts: 0.9, flare: 0.9, warm: 0.95, tint: [1.01, 1, 1.02] },
    night: { zen: '#040919', mid: '#0e1c44', hor: '#2c3a62', sun: '#b7caff', sunI: 1.35, dir: [0.5, 0.52, -0.45], glow: '#50629a', glowAmt: 0.5, sky: '#5b76c6', ground: '#535a7c', fill: 1.15, fog: '#1f2a4c', fogD: 0.0009, cloud: 0.22, cloudC: '#39456a', stars: 1, snowfall: 0.12, expo: 1.38, bloom: 0.7, spark: 0.7, shafts: 0, flare: 0, warm: 1.35 },
  },
  rules: { hurt: 18, rescue: 'toboggan', rescueLine: 'Ski patrol strapped you in and took the scenic way down.', offCourse: 70, law: { who: 'patrol', mph: 32, zones: [[-1785, -1935]], speed: 15.5, line: 'Pass pulled. Broadway is a slow zone, even for you.' } },
  ambience: 'alpine', tracks: ['t_vert', 't_noreaster'],
  species: [{ kind: 'fir', weight: 4, min: 0.7, max: 1.35 }, { kind: 'firHeavy', weight: 6, min: 0.75, max: 1.45 }, { kind: 'jeffrey', weight: 1.2, min: 0.8, max: 1.2 }, { kind: 'snag', weight: 0.35 }],
  forest(x, z, _y, slope) {
    if (z > -560 || slope > 0.95) return 0; const c = center(z), out = Math.abs(x - c) - half(z), line = smooth(-560, -760, z); if (out < 1.5) return 0; if (z < -1960) return out < 34 ? 0 : 0.22; if (Math.abs(x - liftX(z)) < 8) return 0;
    const clump = smooth(0.34, 0.66, fbm(x * 0.024, z * 0.024, 2)); return line * (0.08 + 0.56 * clump) * smooth(1, 12, out) * (z < -1010 && z > -1760 ? smooth(3, 22, out) : 1);
  },
  build(k) { top(k); alley(k); firs(k); park(k); lodge(k); },
};
const GA: [number, number] = [-110, -1000], GB: [number, number] = [89, -6], liftX = (z: number) => z > GA[1] ? GA[0] + (GB[0] - GA[0]) * (z - GA[1]) / (GB[1] - GA[1]) : 999;

function top(k: Kit) {
  k.sign(-6, 'Mammoth Mountain', '11,053 feet'); k.scenery('startGate', 0, -5, { text: 'MAMMOTH', colour: '#1f4e8c' }); k.lift(...GA, ...GB, 'gondola');
  k.scenery('patrolHut', 30, 2, { yaw: -0.8 }); k.scenery('trailSign', -20, -30, { text: 'SHOULDER', yaw: 0.1 }); k.scenery('trailSign', -4, -44, { text: 'CORNICE' }); k.scenery('trailSign', 23, -40, { text: 'BIG DROP' });
  for (const [x, z] of [[-26, -38], [-23, -50], [-20, -58], [7, -52], [7, -59], [40, -50], [47, -56]]) k.scenery('bamboo', x, z);
  curl(k, Array.from({ length: 62 }, (_, i): [number, number, number] => { const x = -13 + i * 1.15; return [x, edge(x) - 0.2, 0.25 + 1.5 * Math.min(1, bite(x))]; }));
  plume(k, Array.from({ length: 60 }, (_, i): Pt => { const x = -95 + i * 3.4; return [x, k.ground(x, edge(x) + 1.5), edge(x) + 0.5]; }), 5.5, [9, -26], 0.6); drift(k, -80, 80, -372, 22, [0.55, -1], 0.62, (x, z) => 0.5 + 0.5 * smooth(-230, -60, z) * (0.6 + 0.4 * n2(x * 0.05, 2)));
  // three ways in, each with its line of coins
  k.coinLine(-24, -30, -26, -110, 9); arc(k, 0, edge(0) + 0.6, { v: 12, vy: -1, n: 8, dt: 0.16 }); arc(k, 27, edge(27) + 0.6, { v: 12, vy: -1, n: 9, dt: 0.17 }); k.gap('Cornice air', 0, edge(0) + 2.5, edge(0) - 13, 9, 700); k.gap('The big drop', 28, edge(28) + 3, edge(28) - 16, 11, 1500);
  k.sign(-112, 'Cornice Bowl', 'Wind lips on the shoulders');
  for (const l of LIPS) if (l.z > -340) arc(k, l.x, l.z, { v: 21, vy: 2.2, n: 6, dt: 0.13 }); for (const r of ROCKS.slice(0, 5)) if (Math.abs(r.x - center(r.z)) < 40) { arc(k, r.x, r.z, { v: 20, vy: 1.5, n: 7, dt: 0.16 }); k.gap(r.z > -200 ? 'Lava rock drop' : r.z > -250 ? 'Volcano step' : 'Side rock', r.x, r.z + 3, r.z - 12, r.w / 2, 900); }
  // dark volcanic blocks along the rims and at the feet of the cliffs
  for (let i = 0; i < 150; i++) { const z = k.rr(-560, 20), c = center(z), s = (k.rnd() < 0.5 ? -1 : 1) * (half(z) + 4 + k.rnd() ** 1.6 * 95), x = c + s; if (Math.abs(x - liftX(z)) < 9 || (z > -90 && Math.abs(x) < 62)) continue; const b = k.rnd(); k.tree(b < 0.62 ? 'boulder' : b < 0.86 ? 'basalt' : 'spire', x, z, { s: k.rr(0.5, 1.5) + (Math.abs(s) > 70 ? k.rnd() * 1.6 : 0) }); }
  for (const r of ROCKS) for (const d of [-1, 1]) for (let i = 0; i < 2; i++) k.tree('boulder', r.x + d * (r.w / 2 + k.rr(-0.5, 2)), r.z - k.rr(-7, 3), { s: k.rr(0.6, 1.15) });
}
function alley(k: Kit) {
  k.sign(-376, 'Wind Lip Alley', 'The wind builds it. You ride it.'); k.scenery('trailSign', ...k.at(-368, -17), { text: 'WIND LIP ALLEY' });
  LIPS.forEach(l => { if (l.z > -390 || l.z < -660) return; const s = Math.sign(l.x - center(l.z)); arc(k, l.x, l.z, { v: 20, vy: 5, yaw: -s * 0.1, n: 6 }); });
  // the greedy way round: up on the decks
  for (const [z, s] of [[-470, -19], [-524, 19], [-576, -19], [-628, 19]] as const) { const P: Pt[] = []; for (let i = 0; i < 9; i++) { const zz = z + 18 - i * 4.5, q = s * (0.45 + 0.55 * Math.sin(Math.PI * i / 8)); P.push([center(zz) + q, 0.9, zz]); } k.coins(P); }
  k.gap('Alley transfer', center(-548) + 12, -546, -566, 12, 800); k.gap('Exit lip', center(-652), -650, -670, 9, 700); for (let z = -400; z > -660; z -= 52) for (const s of [-24, 24]) k.scenery('bamboo', ...k.at(z, s)); k.actor('raven', ...k.at(-500, 6), { path: 'shy', v: 2 });
}
function firs(k: Kit) {
  k.sign(-690, 'Treeline', 'Left through the firs, right for the groomer');
  // islands of old firs split the run in two
  for (const [z, s, n, r] of [[-742, -6, 9, 7], [-800, -4, 10, 8], [-862, 5, 9, 7], [-924, -5, 9, 7]] as const) for (let i = 0; i < n; i++) { const a = i * 2.4, q = r * Math.sqrt((i + 0.4) / n), [x, y] = k.at(z + Math.cos(a) * q * 1.9, s + Math.sin(a) * q * 0.62); k.tree(i % 3 ? 'firHeavy' : 'fir', x, y, { s: k.rr(0.75, 1.35) }); }
  k.jib('logSlide', ...k.at(-712, -15)); k.jib('treeBonk', ...k.at(-778, 14)); k.jib('logSlide', ...k.at(-890, 13)); k.jib('whaleTail', ...k.at(-965, -8));
  for (const [z, s] of [[-752, -16], [-820, -16], [-905, -15], [-838, 13], [-958, 10]] as const) { k.mound(...k.at(z, s), 5, 5, 1.3); k.coinLine(...k.at(z + 12, s), ...k.at(z - 16, s), 7); } for (const l of LIPS) if (l.z < -700 && l.z > -960) arc(k, l.x, l.z, { v: 20, vy: 3.5, n: 5 });
  k.actor('fox', ...k.at(-840, -20), { path: 'shy', v: 1.6 }); k.actor('deer', ...k.at(-930, 27), { path: 'shy', v: 1.4 }); k.gap('Hemlock hop', center(-806) + 11, -804, -822, 9, 600);
}
function park(k: Kit) {
  k.sign(-1014, 'The Big Park', 'Three jumps, a hip, a pipe'); k.scenery('trailSign', ...k.at(-1006, -24), { text: 'THE BIG PARK' });
  // the line everyone came for: left big, right friendly
  for (const [z, h, name] of [[-1086, 3.6, 'Minaret one'], [-1222, 4.3, 'Minaret two'], [-1370, 5, 'Minaret three']] as const) { k.kicker(-7, z, { w: 9, len: h * 3.8, h, yaw: 0 }); k.kicker(9, z + 3, { w: 7.5, len: 11, h: h * 0.52, yaw: 0 }); k.gap(name, -7, z, z - 26, 6.5, 900 + h * 150); for (const s of [-13.6, -0.2, 14.6]) for (const o of [0, -24]) k.scenery('bamboo', s, z + o); }
  k.jib('sRail', 20, -1128); k.jib('rainbowRail', -20, -1130); k.jib('waterfallBox', 19, -1268); k.jib('propaneTankBonk', -19, -1272); k.jib('picnicTableLine', 19, -1310); k.jib('kinkRail', -20, -1296);
  // the hip: a whale of snow you send sideways off
  const hx = center(-1486); k.mound(hx + 17, -1492, 13, 21, 5.2); k.kicker(hx + 3, -1470, { w: 9, len: 13, h: 3, yaw: 0.42 }); k.gap('The great hip', hx + 9, -1469, -1486, 9, 1100); k.kicker(hx - 13, -1474, { w: 7, len: 10, h: 1.8, yaw: -0.05 });
  // natural-snow superpipe
  k.sign(-1524, 'Snowdrift Pipe', 'Eighteen feet, no concrete, no machine'); for (let i = 0; i < 5; i++) { const s = i % 2 ? -1 : 1, z = -1550 - i * 24, P: Pt[] = []; for (let j = 0; j < 8; j++) { const t = j / 7, q = s * 14.5 * Math.sin(Math.PI * t), zz = z + 12 - t * 24; P.push([center(zz) + q, 0.9 + (Math.abs(q) > 13 ? 1.2 : 0), zz]); } k.coins(P); } for (const s of [-15.8, 15.8]) for (let z = -1545; z > -1660; z -= 22) k.scenery('bamboo', center(z) + s, z, { colour: '#e5432d' });
  k.jib('quarterWall', ...k.at(-1690, -17)); k.jib('containerWallride', ...k.at(-1690, 18)); k.sign(-1694, 'The Mammoth', 'Over the back, down the trunk'); woolly(k, center(-1716) - 0, -1700);
  const F: [number, number, number][] = []; for (const z of [-1060, -1150, -1250, -1345, -1440]) for (const s of [-1, 1]) F.push([center(z) + s * (half(z) + 6), z + s * 14, -s]); for (const z of [-1560, -1620, -1690]) for (const s of [-1, 1]) F.push([center(z) + s * 31, z, -s]); floods(k, F);
  for (let i = 0; i < 10; i++) k.actor(i % 2 ? 'boarder' : 'skier', ...k.at(-1080 - i * 41, (i % 2 ? 1 : -1) * k.rr(27, 31)), { path: 'still', yaw: i % 2 ? -1.6 : 1.6 }); k.scenery('snowcat', ...k.at(-1448, -29), { yaw: 2.6 }); for (const z of [-1110, -1246, -1400]) k.scenery('snowgun', ...k.at(z, z === -1246 ? -30 : 30), { yaw: z === -1246 ? 1.8 : -1.8 });
  for (let i = 0; i < 2; i++) k.actor(i % 2 ? 'boarder' : 'skier', center(-100), -100 - i * 60, { path: 'down', v: k.rr(9, 12), phase: i * 41 });
}
function lodge(k: Kit) {
  k.sign(-1764, 'Slow zone', 'Broadway. Patrol is watching'); for (const [z, s] of [[-1784, -9], [-1784, 9], [-1840, 0], [-1892, -10]] as const) k.scenery('slowBanner', ...k.at(z, s), { text: 'SLOW' }); for (const z of [-1786, -1812, -1838, -1864, -1890, -1916]) for (const s of [-1, 1]) k.scenery('fenceNet', ...k.at(z, s * (half(z) - 1)), { yaw: Math.PI / 2 + Math.atan((center(z - 5) - center(z + 5)) / 10) });
  k.scenery('patrolHut', ...k.at(-1822, half(-1822) + 6), { yaw: -1.4 }); for (let i = 0; i < 9; i++) k.actor(i % 3 ? 'skier' : 'boarder', ...k.at(-1800 - i * 15, k.rr(-15, 15)), { path: 'pace', span: k.rr(7, 13), v: k.rr(1.6, 3) }); k.actor('dog', ...k.at(-1870, 12), { path: 'pace', span: 8, v: 2 });
  for (const [z, s, e] of [[-1800, -6, 8], [-1830, 9, -8], [-1866, -8, 7], [-1900, 6, 0]] as const) k.coinLine(...k.at(z, s), ...k.at(z - 24, e), 7);
  // one last hit in front of the deck
  k.sign(-1958, 'Main Lodge', 'One for the deck'); k.kicker(-9, -2012, { w: 8, len: 13, h: 3, yaw: 0 }); k.kicker(9, -2010, { w: 8, len: 11, h: 1.9, yaw: 0 }); k.gap('Lodge send', -9, -2012, -2034, 7, 1200);
  k.scenery('finishArch', 0, -L + 4, { text: 'MAIN LODGE', colour: '#1f4e8c' }); k.scenery('lodge', 2, -L - 42, { yaw: Math.PI, s: 1.5 }); k.scenery('lodge', -46, -L - 6, { yaw: 2.1 }); k.scenery('cabin', 46, -2084, { yaw: -1.9 }); k.scenery('cabin', 50, -2060, { yaw: -1.6 }); k.scenery('aframe', -47, -2066, { yaw: 1.7, solid: 2 });
  for (const [x, z] of [[-19, -2076], [21, -2082], [-22, -2120], [20, -2124]]) k.scenery('firePit', x, z); for (let i = 0; i < 12; i++) k.scenery('picnicTable', (i % 2 ? 1 : -1) * (25 + (i % 3) * 4), -2062 - i * 5.4, { yaw: k.rr(-0.4, 0.4) }); for (let i = 0; i < 14; i++) k.actor('ped', (i % 2 ? 1 : -1) * k.rr(17, 24), -2046 - i * 4.5, { path: 'still', yaw: i % 2 ? -1.6 : 1.6 });
  const P: [number, number][] = [-2036, -2068, -2100, -2130].flatMap((z): [number, number][] => [[-27, z], [27, z]]); for (const [x, z] of P) k.scenery('stringPole', x, z); for (let i = 0; i < 6; i++) k.wire([[P[i][0], 5.1, P[i][1]], [P[i + 2][0], 5.1, P[i + 2][1]]], { bulbs: true }); for (let i = 0; i < 8; i += 2) k.wire([[P[i][0], 5.1, P[i][1]], [0, 7.5, P[i][1]], [P[i + 1][0], 5.1, P[i + 1][1]]], { bulbs: true, sag: 0.8 });
  // the skyline this place is known for, and the Sierra around it
  k.peak('minarets', { x: -160, z: -5300, y: 230, s: 1.45 }); k.peak('ridgeA', { x: 3300, z: -4600, y: 60, s: 1.25, yaw: 0.35 }); k.peak('ridgeC', { x: -3500, z: -4500, y: 90, s: 1.3, yaw: -0.35 }); k.peak('mammothCrest', { x: -2700, z: -700, y: 120, s: 1.1, yaw: -1.4 }); k.peak('ridgeB', { x: 2900, z: -900, y: 60, s: 1.1, yaw: 1.4 }); k.peak('foothills', { x: 0, z: 3600, y: 60, s: 1.2, yaw: Math.PI }); k.mist(0, 6, -3000, 2600, 900, { density: 0.35 });
}
void hash2;
