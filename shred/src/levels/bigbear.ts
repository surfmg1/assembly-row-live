// Big Bear: the friendly one. Jeffrey pines, wide groomers, a playful park, the lake below and a string-lit village at the bottom.
import type { LevelDef } from '../level-types'; import { curve, fbm, n2, profile, ridged, smooth, mix } from '../noise';
const L = 1500, base = profile([[0, 0.05], [-30, 0.2], [-160, 0.26], [-300, 0.17], [-420, 0.27], [-620, 0.2], [-760, 0.29], [-900, 0.18], [-1080, 0.24], [-1300, 0.2], [-1420, 0.1], [-1500, 0.05], [-1620, 0.02]], -L - 200);
const center = curve([[0, 0], [-180, -18], [-420, 42], [-680, -30], [-940, 26], [-1200, -14], [-1500, 0]]);
const half = (z: number) => 24 + 10 * smooth(-60, -200, z) - 7 * smooth(-420, -520, z) * smooth(-760, -640, z) + 14 * smooth(-1340, -1440, z);
export const bigbear: LevelDef = {
  id: 'bigbear', name: 'Big Bear', place: 'San Bernardino Mountains, California', grade: 'green', blurb: 'Sunny pines, a lake view and a playful park down to the village fire pits.', goal: 'Reach the village',
  facts: 'Big Bear Lake sits at about 6,750 feet; the ski slopes look north over the water.', length: L, par: 105, medals: [9000, 24000, 50000], x0: -230, x1: 230,
  height(x, z) {
    const c = center(z), d = x - c, w = half(z), out = Math.max(0, Math.abs(d) - w), side = d < 0 ? -1 : 1; let y = base(z);
    y += 0.0042 * Math.min(out, 90) ** 2 * (0.4 + 1.1 * n2(z * 0.006 + side * 9, 3)) * smooth(-1480, -1250, z); // shoulders rise either side
    y += Math.max(0, out - 90) * 0.12 * smooth(-1500, -1200, z); y += (fbm(x * 0.011, z * 0.011, 3) - 0.5) * 16 * smooth(0, 60, out); y += (fbm(x * 0.05, z * 0.05, 2) - 0.5) * (1.1 + 1.6 * smooth(0, 20, out));
    if (z > 60) y += (ridged(x * 0.004, z * 0.004, 3)) * 40 * smooth(60, 400, z); if (z < -L - 60) y -= smooth(-L - 60, -L - 500, z) * 60; return y;
  },
  center, half,
  surface(x, z, _y, slope, o) { const d = Math.abs(x - center(z)) / half(z); o.groom = smooth(1.0, 0.8, d) * (0.65 + 0.35 * smooth(0.3, 0.6, n2(x * 0.03, z * 0.02))); o.powder = mix(0.25, 0.7, smooth(0.8, 1.3, d)); o.rock = smooth(1.0, 1.4, slope) + smooth(0.82, 0.9, n2(x * 0.035 + 4, z * 0.035)) * smooth(1.25, 1.6, d) * 0.8; },
  ground: { snow: '#f3f6fb', shade: '#9db9ea', rockA: '#8d8277', rockB: '#b9ab98', strata: 0.1 },
  time: 'bluebird', timeNames: { dusk: 'Last chair', bluebird: 'Bluebird', night: 'Night session' },
  times: {
    bluebird: { zen: '#1c58b8', mid: '#5b9fe8', hor: '#dcecf8', sun: '#fff0d6', sunI: 3.4, dir: [0.62, 0.42, 0.45], glow: '#fff0cf', glowAmt: 0.8, sky: '#9fc4f5', ground: '#cbd6e6', fill: 0.8, fog: '#c4daef', fogD: 0.00042, cloud: 0.28, cloudC: '#ffffff', stars: 0, snowfall: 0, expo: 1.05, bloom: 0.22, spark: 1.5, shafts: 0.55, flare: 0.8, warm: 0.15, tint: [1.02, 1, 0.98] },
    dusk: { zen: '#28437f', mid: '#8b93b8', hor: '#ffc48a', sun: '#ff9a50', sunI: 6.2, dir: [-0.62, 0.2, -0.76], glow: '#ff9d4a', glowAmt: 1.2, sky: '#7d9bd6', ground: '#a89a96', fill: 0.62, fog: '#d9ab8e', fogD: 0.00055, cloud: 0.42, cloudC: '#ffc09a', stars: 0.05, snowfall: 0.05, expo: 0.95, bloom: 0.36, spark: 1.1, shafts: 0.9, flare: 0.9, warm: 0.9, tint: [1.03, 1, 0.96] },
    night: { zen: '#050a1e', mid: '#10204a', hor: '#33405f', sun: '#b9caff', sunI: 1.25, dir: [0.4, 0.6, -0.3], glow: '#506090', glowAmt: 0.5, sky: '#5d76c2', ground: '#575a78', fill: 1.15, fog: '#25304e', fogD: 0.0013, cloud: 0.4, cloudC: '#39415f', stars: 0.9, snowfall: 0.7, expo: 1.35, bloom: 0.65, spark: 0.5, shafts: 0, flare: 0, warm: 1.3 },
  },
  rules: { hurt: 6, rescue: 'toboggan', rescueLine: 'Ski patrol gave you a ride. It was very bumpy.', offCourse: 60, law: { who: 'patrol', mph: 32, zones: [[-1180, -1420]], speed: 15, line: 'Pass pulled. The sign did say slow.' } },
  ambience: 'forest', tracks: ['t_vert', 't_chair'],
  species: [{ kind: 'jeffrey', weight: 5, min: 0.7, max: 1.25 }, { kind: 'fir', weight: 4, min: 0.6, max: 1.2 }, { kind: 'boulder', weight: 0.6, min: 0.5, max: 1.4 }, { kind: 'snag', weight: 0.25 }],
  forest(x, z, _y, slope) { const c = center(z), w = half(z), d = Math.abs(x - c) - w; if (d < 2 || slope > 1.1) return 0; if (z < -1395) return d < 26 ? 0 : 0.12; if (Math.abs(x - c - w - 22) < 9 && z < 20) return 0; const clump = smooth(0.35, 0.7, fbm(x * 0.022, z * 0.022, 2)); return (0.1 + 0.5 * clump) * smooth(2, 12, d); },
  build(k) {
    // rhythm: rollers, first kickers, creek gap, red roof plaza, three-pack, village
    for (let z = -70; z > -150; z -= 26) k.mound(...k.at(z, 0), 16, 6, 0.9);
    k.kicker(...k.at(-190, -7), { w: 7, len: 9, h: 1.3 }); k.kicker(...k.at(-196, 8), { w: 7, len: 11, h: 2 }); k.bank(center(-280) + half(-280) - 9, center(-280) + half(-280) + 5, -350, -210, 3.4);
    k.jib('picnicTableLine', ...k.at(-300, -8)); k.jib('rainbowRail', ...k.at(-330, 7)); k.kicker(...k.at(-392, 0), { w: 9, len: 13, h: 2.8 });
    k.jib('aframeRoof', ...k.at(-470, -6)); k.jib('logSlide', ...k.at(-478, 10)); k.jib('hipJump', ...k.at(-560, 0)); k.jib('sRail', ...k.at(-640, -8)); k.jib('propaneTankBonk', ...k.at(-640, 6));
    k.jib('schoolBus', ...k.at(-725, 0)); k.kicker(...k.at(-800, -8), { w: 7, len: 10, h: 1.8 }); k.kicker(...k.at(-812, 8), { w: 7, len: 12, h: 2.4 }); k.jib('threePack', ...k.at(-880, 0)); k.jib('whaleTail', ...k.at(-1080, -10)); k.jib('hoops', ...k.at(-1120, 8)); k.jib('kinkRail', ...k.at(-1160, 0));
    for (const [z, s] of [[-250, 14], [-420, -14], [-600, 15], [-850, 0], [-1000, -12], [-1050, 14], [-1240, 0]]) k.coinLine(...k.at(z, s), ...k.at(z - 24, s * 0.5), 7);
    // chairlift on the right, then people
    const lx = (z: number) => center(z) + half(z) + 22; k.lift(lx(-1380), -1380, lx(10), 14, 'chair');
    for (let i = 0; i < 8; i++) k.actor(i % 3 ? 'boarder' : 'skier', center(-60) + k.rr(-14, 14), -60 - i * 45, { path: 'down', v: k.rr(9, 13), phase: i * 37 }); for (let i = 0; i < 4; i++) { const z = k.rr(-1000, -200); k.actor('raven', center(z), z, { path: 'shy', v: 2 }); } k.actor('bear', ...k.at(-820, -46), { path: 'still' });
    // village plaza
    const vz = -1425; for (const [x, z, y] of [[-34, vz - 10, 1.2], [38, vz - 4, -1.2], [-40, vz - 52, 1.6], [44, vz - 48, -1.5], [-30, vz - 96, 2.2]]) k.scenery('cabin', x, z, { yaw: y }); k.scenery('lodge', 30, vz - 112, { yaw: -2.6 }); k.scenery('firePit', -15, vz - 34); k.scenery('firePit', 18, vz - 58); for (let i = 0; i < 12; i++) { const a = i % 2 ? 1 : -1, x = a * (21 + (i % 3) * 5), z = vz - 14 - i * 6.4; k.scenery('picnicTable', x, z, { yaw: k.rr(-0.3, 0.3) }); }
    const P: [number, number][] = [[-22, vz + 4], [22, vz + 2], [-24, vz - 40], [25, vz - 38], [-22, vz - 80], [23, vz - 82]]; for (const [x, z] of P) k.scenery('stringPole', x, z); for (let i = 0; i < 4; i++) { const a = P[i], b = P[i + 2]; k.wire([[a[0], 6.4, a[1]], [b[0], 6.4, b[1]]], { bulbs: true }); } for (let i = 0; i < 6; i += 2) k.wire([[P[i][0], 6.4, P[i][1]], [P[i + 1][0], 6.4, P[i + 1][1]]], { bulbs: true, sag: 1.2 });
    for (let i = 0; i < 12; i++) k.actor('ped', (i % 2 ? 1 : -1) * k.rr(13, 19), vz - 20 - i * 6, { path: 'still', yaw: i % 2 ? -1.6 : 1.6 });
    k.scenery('startGate', center(-6), -6); k.scenery('finishArch', 0, -L + 4, { text: 'BIG BEAR' }); k.scenery('slowBanner', ...k.at(-1178, 0), { text: 'SLOW' }); for (const z of [-160, -700, -1170]) k.scenery('trailSign', ...k.at(z, half(z) - 1), { text: z === -160 ? 'EASY WAY' : z === -700 ? 'THE PARK' : 'VILLAGE' });
    k.gap('Creek gap', center(-392), -392, -416, 7, 700); k.sign(-20, 'Big Bear', 'Top to Village'); k.sign(-1150, 'Slow zone', 'Patrol is watching');
    k.peak('bearLake', { x: -120, z: -3300, y: -70, s: 1 }); k.peak('ridgeA', { x: -1700, z: -3600, y: -60, s: 1 }); k.peak('ridgeB', { x: 1700, z: -3700, y: -60, s: 1 }); k.peak('sanGorgonio', { x: 500, z: 3000, y: 330, s: 1, yaw: Math.PI });
  },
};
