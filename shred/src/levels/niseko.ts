// Niseko: the deep one. A wide face looking at Yotei, stacked pillows, a birch glade with two gullies, an avenue of torii, a lane of lanterns and a hot spring at the end.
import type { LevelDef } from '../level-types'; import { curve, fbm, hash2, n2, profile, ridged, smooth, mix } from '../noise';
import { buriedRoof, cloth, inariShrine, lampMat, lanternCaps, lanternGeo, many, matte, merge, box, cyl, mushroomGeo, paper, put, ramenStand, sasaGeo, snowSlab, steam, vendingRow, type Spot } from './niseko-fx';
const L = 1900, base = profile([[0, 0.05], [-26, 0.24], [-110, 0.35], [-300, 0.31], [-352, 0.24], [-392, 0.45], [-640, 0.45], [-690, 0.28], [-760, 0.31], [-1050, 0.33], [-1100, 0.25], [-1340, 0.25], [-1400, 0.2], [-1660, 0.19], [-1740, 0.17], [-1840, 0.09], [-1900, 0.03], [-2060, 0.01]], -L - 200);
const center = curve([[0, 0], [-190, -16], [-390, 22], [-640, -34], [-880, 30], [-1090, -8], [-1220, 4], [-1350, -2], [-1520, -16], [-1690, 4], [-1900, 0]]);
const half = (z: number) => 44 - 15 * smooth(-300, -400, z) + 5 * smooth(-680, -740, z) - 9 * smooth(-1050, -1110, z) - 12 * smooth(-1350, -1410, z) + 13 * smooth(-1670, -1730, z);
const V0 = -1418, VS = 18, VN = 14, slot = (z: number) => Math.round((V0 - z) / VS), vill = (z: number) => smooth(-1392, -1408, z) * smooth(-1682, -1666, z);
/** Two gullies through the birches, metres right of the centre line. */
const G1 = (z: number) => -13 + 6.5 * Math.sin(z * 0.03), G2 = (z: number) => 13 + 6 * Math.sin(z * 0.026 + 1.9), glade = (z: number) => smooth(-712, -752, z) * smooth(-1062, -1030, z);
const cosb = (d: number, w: number) => Math.abs(d) < w ? 0.5 + 0.5 * Math.cos(Math.PI * d / w) : 0;
/** One pillow of the stack: nearly flat on top, rounding over, then gone. f 0..1 down the hill. */
const pil = (f: number) => f - Math.pow(f, 3.4);
function pillows(d: number, z: number): number { const w = 8.6, a = (d + 2 * Math.sin(z * 0.05)) / w, i = Math.floor(a), u = Math.abs((a - i) * 2 - 1), big = i < 0 ? 1 : 0.55, len = i < 0 ? 17 : 12, t = -z / len + hash2(i, 5) * 1, f = t - Math.floor(t); return pil(f) * len * 0.45 * big * (1 - Math.pow(u, 5)) * (0.8 + 0.45 * hash2(i, Math.floor(t))) * 1.12; }
/** A natural lip across the face at z0: the ground eases off for len metres, then falls away. */
const lip = (z: number, z0: number, len: number, h: number, fall = 7) => z > z0 + len || z < z0 - fall ? 0 : z >= z0 ? h * Math.pow((z0 + len - z) / len, 2) : h * (0.5 + 0.5 * Math.cos(Math.PI * (z0 - z) / fall));
const RZ = -1452, RZ2 = -1566;
export const niseko: LevelDef = {
  id: 'niseko', name: 'Niseko', place: 'Hokkaido, Japan', grade: 'blue', blurb: 'Bottomless powder through silver birch, lanterns at night, a steaming finish.', goal: 'Reach the hot spring',
  facts: 'Mount Yotei, 1,898 metres, is nicknamed Ezo Fuji for its almost perfect cone.', length: L, par: 122, medals: [12000, 30000, 62000], x0: -170, x1: 168,
  height(x, z) {
    const c = center(z), d = x - c, w = half(z), ad = Math.abs(d), v = vill(z), out = Math.max(0, ad - w - 24 * v), side = d < 0 ? -1 : 1; let y = base(z);
    const up = mix(0.3, 1, smooth(-230, -420, z)) * smooth(-1890, -1700, z); y += 0.0046 * Math.min(out, 80) ** 2 * (0.35 + 1.2 * n2(z * 0.006 + side * 9, 7)) * up + Math.max(0, out - 80) * 0.16 * up;
    y += (fbm(x * 0.012, z * 0.012, 3) - 0.5) * 17 * smooth(0, 60, out);
    if (v < 1) { const o = 1 - v, sm = smooth(-1780, -1720, z); y += o * (0.25 + 0.75 * sm) * ((fbm(x * 0.034 + 9, z * 0.05, 2) - 0.5) * 3.4 * smooth(0, -60, z) + (n2(x * 0.16, z * 0.16) - 0.5) * 0.5); const e = smooth(w - 4, w + 14, ad) * o; if (e > 0 && out < 150) y += e * pil(((-z / 11 + hash2(Math.floor(d / 9), 3)) % 1 + 1) % 1) * 4.4 * (1 - Math.pow(Math.abs(((d / 9) % 1 + 1) % 1 * 2 - 1), 4)); }
    if (z > -330 && z < 0) { const s = x * 0.05; y += lip(z, -128 + 7 * Math.sin(s), 40, 2.5) + lip(z, -214 + 9 * Math.sin(s + 2), 46, 3.7) + lip(z, -292 + 6 * Math.sin(s + 4), 40, 3.1); }
    const pz = smooth(-384, -408, z) * smooth(-644, -624, z); if (pz > 0) y += pz * pillows(d, z);
    y += lip(z, -664, 20, 1.5, 3) * smooth(w + 6, w, ad) - 3 * cosb(z + 672, 8.5) * smooth(w + 16, w + 2, ad); // the creek
    const gl = glade(z); if (gl > 0) { y -= gl * (3 * cosb(d - G1(z), 8.5) + 2.5 * cosb(d - G2(z), 8)); y += gl * 1.3 * cosb(d - (G1(z) + G2(z)) / 2, 7); }
    if (z < -1095 && z > -1360) { const a = smooth(-1095, -1115, z) * smooth(-1360, -1335, z); y += a * (0.9 * cosb(d - 7, 9) * 0 + 1.9 * cosb(d + 23, 7) + lip(z, -1160, 26, 1.7) * smooth(-2, -5, d) + lip(z, -1236, 28, 2) * smooth(-2, -5, d) + lip(z, -1306, 24, 1.6) * smooth(-2, -5, d)); }
    if (v > 0) { const zc = V0 - slot(z) * VS, t = smooth(w - 0.5, w + 2.5, ad) * (1 - smooth(w + 18, w + 30, ad)) * v; y += (base(zc) - base(z)) * t + v * (0.9 * cosb(ad - w + 0.8, 2.4) + 1.1 * smooth(w - 1, w + 2, ad)); }
    if (z > 40) y += ridged(x * 0.004, z * 0.004, 3) * 60 * smooth(40, 420, z); if (z < -L - 60) y -= smooth(-L - 60, -L - 600, z) * 45; return y;
  },
  center, half,
  surface(x, z, _y, slope, o) { const d = x - center(z), a = Math.abs(d) / half(z); o.groom = smooth(0.95, 0.75, a) * (vill(z) * 0.55 + 0.8 * smooth(-1790, -1840, z)) + smooth(-1085, -1110, z) * smooth(-1365, -1345, z) * smooth(7, 4, Math.abs(d - 7)) * 0.75; o.powder = mix(0.62, 0.95, smooth(0.6, 1.1, a)); o.rock = smooth(1.5, 1.9, slope); },
  ground: { snow: '#f2f5fc', shade: '#93afe8', rockA: '#4d4a4c', rockB: '#7b7672', strata: 0.1 },
  time: 'night', timeNames: { night: 'Lantern night', dusk: 'Pink Yotei', bluebird: 'The one clear morning' },
  times: {
    night: { zen: '#050a1e', mid: '#12224c', hor: '#3a4a78', sun: '#b9ccff', sunI: 2.6, dir: [0.5, 0.34, -0.72], glow: '#7f92d0', glowAmt: 0.6, sky: '#5872c8', ground: '#4a5080', fill: 0.75, fog: '#26335c', fogD: 0.0011, cloud: 0.42, cloudC: '#46507a', stars: 0.7, snowfall: 0.85, expo: 1.3, bloom: 0.6, spark: 0.9, shafts: 0, flare: 0, warm: 1.35, tint: [1.02, 0.99, 1.02] },
    dusk: { zen: '#22367c', mid: '#8a86c4', hor: '#ffc0a4', sun: '#ffa474', sunI: 5.4, dir: [-0.64, 0.19, -0.74], glow: '#ff9c78', glowAmt: 1, sky: '#6f8ee6', ground: '#8f86a8', fill: 0.62, fog: '#d6aeb0', fogD: 0.00038, cloud: 0.5, cloudC: '#ffb0aa', stars: 0.12, snowfall: 0.18, expo: 0.95, bloom: 0.4, spark: 1.2, shafts: 0.6, flare: 0.8, warm: 0.85, tint: [1.02, 0.99, 1.02] },
    bluebird: { zen: '#1a55b0', mid: '#66a6ea', hor: '#e3eefa', sun: '#ffe9c4', sunI: 4.1, dir: [0.7, 0.28, -0.56], glow: '#ffe6b8', glowAmt: 1, sky: '#9dc0f4', ground: '#cfd9ea', fill: 0.72, fog: '#c6daf0', fogD: 0.00045, cloud: 0.2, cloudC: '#ffffff', stars: 0, snowfall: 0.06, expo: 1, bloom: 0.26, spark: 1.8, shafts: 0.8, flare: 0.8, warm: 0.12, tint: [1.02, 1, 0.98] },
  },
  rules: { hurt: 18, rescue: 'toboggan', rescueLine: 'Only your hat was showing. Patrol dug you out and found you some soup.', offCourse: 45 },
  ambience: 'forest', tracks: ['t_chair', 't_vert'],
  species: [{ kind: 'birch', weight: 6, min: 0.75, max: 1.25 }, { kind: 'firHeavy', weight: 3.4, min: 0.6, max: 1.25 }, { kind: 'boulder', weight: 0.4, min: 0.5, max: 1.2 }],
  forest(x, z, _y, slope) {
    const c = center(z), w = half(z), d = Math.abs(x - c) - w; if (slope > 1.4) return 0; if (vill(z) > 0) return d < 26 ? 0 : 0.42 * smooth(26, 34, d); if (d < 3) return 0; if (z < -1682) return d < 30 ? 0 : 0.35; if (z < -1335 && z > -1392 && x > c && d < 26) return 0;
    const clump = smooth(0.34, 0.66, fbm(x * 0.021, z * 0.021, 2)), open = mix(0.12, 1, smooth(-190, -400, z)); return (0.12 + 0.5 * clump) * open * smooth(3, 13, d);
  },
  build(k) {
    const hd = (z: number) => Math.atan((center(z - 4) - center(z + 4)) / 8), on = (z: number, s: number, y = 0): [number, number, number] => { const [a, b] = k.at(z, s); return [a, y, b]; };
    // ---- 1. the upper gate: open face, wind lips, snow ghosts, Yotei ahead
    k.sign(-14, 'The Upper Gate', 'Mount Yotei ahead'); k.scenery('startGate', center(-7), -7, { text: 'UPPER GATE', yaw: hd(-7) }); for (let i = 0; i < 12; i++) k.scenery('bamboo', ...k.at(-20 - i * 26, (i % 2 ? 1 : -1) * (half(-20 - i * 26) - 1)));
    for (const [z, s, q] of [[-60, -33, 1.1], [-96, 34, 1], [-118, 30, 0.8], [-150, -36, 1.2], [-176, 6, 0.9], [-236, -24, 1.1], [-250, 30, 1.2], [-262, 25, 0.8], [-318, -30, 1], [-330, -25, 0.8]]) k.tree('firHeavy', ...k.at(z, s), { s: q });
    k.coinLine(...k.at(-80, -6), ...k.at(-118, -10), 6); k.coinLine(...k.at(-170, -14), ...k.at(-206, -14), 6); k.coins([0, 1, 2, 3, 4].map(i => on(-216 - i * 5, -14, 2.6 - (i - 1) ** 2 * 0.12))); k.coinLine(...k.at(-250, 10), ...k.at(-284, 14), 6); k.gap('The big roll', center(-226), -214, -236, 26, 600);
    k.lift(center(-350) + 66, -352, center(0) + 62, 12, 'chair');
    k.kicker(...k.at(-268, 16), { w: 7, len: 12, h: 2.5 }); k.gap('Yotei booter', center(-290) + 16, -268, -288, 9, 700);
    // ---- 2. pillow lines
    k.sign(-366, 'Pillow Lines', 'Left is deep. Right is easy'); for (const [z, s] of [[-402, -9], [-470, -13], [-545, -9], [-606, -14]]) k.coins([0, 1, 2, 3, 4].map(i => on(z - i * 4.6, s, 1.2 + Math.sin(i / 4 * Math.PI) * 0.8))); k.coinLine(...k.at(-440, 12), ...k.at(-468, 14), 5); k.coinLine(...k.at(-520, 15), ...k.at(-548, 10), 5);
    const rock: Spot[] = [], RK: [number, number, number][] = [[-428, 1.5, 0.75], [-452, -21, 1], [-498, 3, 0.8], [-512, 23, 1], [-530, -20.5, 0.9], [-574, 1.5, 0.75], [-590, 22, 1.1], [-616, -22, 1]]; for (const [z, s, q] of RK) { const [a, b] = k.at(z, s); k.tree('boulder', a, b, { s: q, yaw: s }); rock.push({ x: a, y: k.ground(a, b) + 1.45 * q, z: b, s: q * 1.15, yaw: s }); }
    k.gap('Double pillow', center(-505) - 11, -480, -505, 11, 900); k.gap('Creek gap', center(-672), -664, -680, 28, 900); k.sign(-646, 'Send it', 'Creek below');
    // ---- 3. birch glade: islands of trees between and beside two gullies
    k.sign(-722, 'Shirakaba Glade', 'Silver birch, two gullies'); for (let z = -742; z > -1046; z -= 4.6) for (let s = -31; s < 32; s += 5.2) { const S = s + k.rr(-1.7, 1.7), Z = z + k.rr(-1.8, 1.8), a = Math.abs(S - G1(Z)), b = Math.abs(S - G2(Z)); if (a < 6.8 || b < 6.6 || n2(S * 0.09 + 40, Z * 0.03) < 0.47) continue; if (Math.abs(S) > half(Z) + 2 || k.rnd() < 0.42) continue; k.tree('birch', ...k.at(Z, S), { s: k.rr(0.8, 1.2) }); }
    for (const [z, g] of [[-770, 0], [-842, 1], [-900, 0], [-960, 1], [-1010, 0]]) k.coins([0, 1, 2, 3, 4, 5].map(i => { const Z = z - i * 5, f = g ? G2 : G1; return on(Z, f(Z) + Math.sin(i * 1.1) * 3, 0.9); }));
    const log = (z: number, g: (q: number) => number, n: string) => { const s = g(z - 6); k.rail([on(z, s - 1.2, 0.75), on(z - 7, s, 1.25), on(z - 14, s + 1.2, 1.3)], { style: 'log', name: n }); }; log(-812, G1, 'Fallen birch'); log(-930, G2, 'Long log'); log(-985, G1, 'Fallen birch');
    k.mound(...k.at(-880, 0), 5, 11, 1.6); k.gap('Root hop', center(-890), -880, -894, 9, 700);
    // ---- 4. the avenue: ride through the gates or on the drifts beside them; never on them
    k.sign(-1092, 'Torii Avenue', 'Through the gates, or the drifts on the left'); for (let i = 0; i < 13; i++) { const z = -1116 - i * 17; k.scenery('torii', ...k.at(z, 7), { yaw: hd(z), s: 1 }); if (i % 2 === 0) { k.scenery('stoneLantern', ...k.at(z - 8, 13)); if (i % 4 === 0) k.scenery('stoneLantern', ...k.at(z - 8, 1)); } }
    k.coinLine(...k.at(-1108, 7), ...k.at(-1142, 7), 7); k.coinLine(...k.at(-1210, 7), ...k.at(-1244, 7), 7); for (const z of [-1158, -1234, -1304]) k.coins([0, 1, 2, 3].map(i => on(z - i * 5, -12, 1.6 + 1.1 * Math.sin((i + 0.6) / 4 * Math.PI)))); for (let i = 0; i < 26; i++) { const z = -1100 - i * 9.6; k.tree('firHeavy', ...k.at(z, i % 2 ? 19.5 + k.rr(-1, 2) : -26 + k.rr(-3, 1)), { s: k.rr(1, 1.35) }); }
    k.gap('Lantern drift', center(-1245) - 12, -1236, -1252, 9, 700);
    // the fox shrine, in its own clearing off the line
    { const [x, z] = k.at(-1366, 42); inariShrine(k, x, z, hd(-1366) - Math.PI / 2 - 0.25); k.scenery('torii', ...k.at(-1364, 31.5), { yaw: -Math.PI / 2 + hd(-1364), s: 0.62 }); k.scenery('stoneLantern', ...k.at(-1359, 34)); k.scenery('stoneLantern', ...k.at(-1370, 34)); k.actor('fox', ...k.at(-1352, 33), { path: 'still', yaw: -1.8 }); k.actor('fox', ...k.at(-1375, 38), { path: 'still', yaw: -1.2 }); }
    // ---- 5. the village lane
    k.sign(-1398, 'Yokocho', 'Lanterns, soup, roofs'); const st: [number, number, number, number][] = [], ven: [number, number, number][] = [], lay = 'MMRMVMMKMMMVMM', lel = 'VMMMMVMRMMMMKM';
    for (let i = 0; i < VN; i++) for (const sd of [1, -1]) { const z = V0 - i * VS, t = (sd > 0 ? lay : lel)[i], a = hd(z), yaw = a - sd * Math.PI / 2, w = half(z); if (t === 'M') k.scenery('machiya', ...k.at(z, sd * (w + 7.2)), { yaw }); else if (t === 'R') { const [x, q] = k.at(z, sd * (w + 3.8)); st.push(...ramenStand(k, x, q, yaw)); for (let j = 0; j < 3; j++) k.actor('ped', ...k.at(z - 1.6 + j * 1.7, sd * (w + 1.2)), { path: 'still', yaw: -yaw * 0 + a + sd * Math.PI / 2 }); k.tree('firHeavy', ...k.at(z + 4, sd * (w + 12)), { s: 1 }); } else if (t === 'V') { for (let j = 0; j < 3; j++) { const [x, q] = k.at(z - 1.4 + j * 1.35, sd * (w + 3)); ven.push([x, q, yaw]); } k.tree('birch', ...k.at(z - 4, sd * (w + 7)), { s: 1 }); k.tree('firHeavy', ...k.at(z + 4, sd * (w + 8)), { s: 0.9 }); } else { k.scenery('cabin', ...k.at(z, sd * (w + 7)), { yaw }); } }
    vendingRow(k, ven); steam(k, st, '#fff1de', 1, 7, 0.4);
    // paper lanterns across and along the lane
    const lan: Spot[] = [], cap: Spot[] = [], pole: Spot[] = [], C = ['#ff5a34', '#ffd49a', '#ff5a34', '#ffe6c0']; for (let i = 0; i <= 14; i++) { const z = V0 + 9 - i * VS, w = half(z) - 0.4, P = [on(z, -w, 6.2), on(z, w, 6.2)]; for (const p of P) pole.push({ x: p[0], y: k.ground(p[0], p[2]) - 0.5, z: p[2] }); k.wire(P, { sag: 1.1 }); const y0 = k.ground(P[0][0], P[0][2]) + 6.2, y1 = k.ground(P[1][0], P[1][2]) + 6.2; for (let j = 1; j < 9; j++) { const t = j / 9, x = mix(P[0][0], P[1][0], t), q = mix(P[0][2], P[1][2], t), y = mix(y0, y1, t) - Math.sin(Math.PI * t) * 1.1 - 0.85; const e = { x, y, z: q, s: 1.05 }; lan.push({ ...e, c: C[(i + j) % 4] }); cap.push(e); } k.light(...k.at(z, 0), 7, 0.36); k.light(...k.at(z, w - 2), 5, 0.34); k.light(...k.at(z, 2 - w), 5, 0.34); }
    many(k, lanternGeo(), lampMat(1.9), lan, false); many(k, lanternCaps(), matte(), cap, false, 170); many(k, merge([cyl(0.09, 0.12, 7, '#3b2c22', 0, 3.4, 0, 8), snowSlab(0.4, 0.2, 0.4, 0, 6.85, 0)]), matte(), pole); for (const p of pole) k.box(p.x - 0.15, p.x + 0.15, p.z - 0.15, p.z + 0.15, p.y, p.y + 6.5);
    // two storehouses buried to the eaves: snowbank up, roof, gap
    const roof = (z: number, s: number, name: string) => { const w = 6.4, len = 25, v0 = 10, yaw = hd(z - 12), h = (_u: number, v: number) => 2.6 * smooth(0, v0, v) - 0.115 * v + 0.55 * smooth(len - 6, len, v) - 0.045 * _u * _u; const [x, q] = k.at(z, s), y = k.ground(x, q); k.patch(x, q, { w, len, yaw, h, mesh: buriedRoof(k, x, q, yaw, w, len, h, v0), slick: 0, name }); for (let v = v0 + 1; v < len; v += 2) { const X = x + Math.sin(yaw) * v, Z = q - Math.cos(yaw) * v; k.box(X - w / 2 + 0.3, X + w / 2 - 0.3, Z - 1, Z + 1, y - 8, y + h(w / 2, v) - 0.35); } k.coins([0, 1, 2, 3, 4].map(i => { const v = 9 + i * 3.6, X = x + Math.sin(yaw) * v, Z = q - Math.cos(yaw) * v; return [X, y + h(0, v) + 0.9 - k.ground(X, Z), Z] as [number, number, number]; })); k.gap(name + ' gap', x + Math.sin(yaw) * 34, q - len + 1.5, q - len - 9, 7, 1000); };
    roof(RZ, -7.6, 'Storehouse'); roof(RZ2, 7.4, 'Sake cellar'); k.coinLine(...k.at(-1500, 5), ...k.at(-1535, 2), 7); k.coinLine(...k.at(-1622, -5), ...k.at(-1655, 0), 7);
    for (let i = 0; i < 8; i++) { const z = -1440 - i * 29, sd = i % 2 ? 1 : -1; k.actor('ped', ...k.at(z, sd * (half(z) - 1.6)), { path: 'still', yaw: hd(z) - sd * 1.5 }); }
    // ---- 6. the hot spring
    k.sign(-1690, 'The Onsen', 'Mind the monkeys'); const fz = -1862; k.scenery('onsen', 27, fz, { yaw: -Math.PI / 2 + 0.25 }); k.scenery('machiya', -36, fz + 4, { yaw: Math.PI / 2 - 0.15 }); k.scenery('machiya', -34, fz - 42, { yaw: Math.PI / 2 + 0.25 }); k.scenery('lodge', 14, -1962, { yaw: 0.1 + Math.PI });
    { // open pool among boulders
      const X = -19, Z = -1886, y = k.ground(X, Z); const wm = new k.THREE.MeshStandardMaterial({ color: '#3f8f94', roughness: 0.12, metalness: 0, emissive: '#1c5a5c', emissiveIntensity: 0.35 }); const pool = new k.THREE.Mesh(new k.THREE.CircleGeometry(5.6, 40), wm); pool.rotation.x = -Math.PI / 2; pool.scale.set(1, 0.8, 1); pool.position.set(X, y + 0.32, Z); k.add(pool); for (let i = 0; i < 17; i++) { const a = i / 17 * 6.283, r = 1 + 0.06 * Math.sin(i * 5); k.tree('boulder', X + Math.cos(a) * 5.9 * r, Z + Math.sin(a) * 4.8 * r, { s: 0.42 + 0.16 * (i % 3), y: 0.1 }); } steam(k, [[X - 2, y + 0.3, Z, 1.5], [X + 2, y + 0.3, Z + 1, 1.6], [X, y + 0.3, Z - 2, 1.4], [X + 1, y + 0.3, Z + 2.4, 1.2]], '#f2f6ff', 1.1, 9, 0.42); k.light(X, Z, 8, 0.8);
      for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28 + 0.3; k.actor('monkey', X + Math.cos(a) * (i % 3 ? 3.6 : 6.8), Z + Math.sin(a) * (i % 3 ? 2.7 : 5.8), { path: 'still', yaw: -a + 1.5 }); } }
    for (const [x, z] of [[20, fz + 5], [19.5, fz - 5], [30, fz + 9], [16, fz - 9], [-13, -1838]]) k.actor('monkey', x, z, { path: 'still' }); k.scenery('finishArch', 0, -L + 2, { text: 'NISEKO' }); for (let i = 0; i < 6; i++) { k.scenery('stoneLantern', (i % 2 ? 1 : -1) * 12.5, -1800 - i * 15); } for (let i = 0; i < 6; i++) k.actor('ped', (i % 2 ? 1 : -1) * k.rr(10.5, 12), -1908 - i * 4, { path: 'still', yaw: i % 2 ? -1.6 : 1.6 });
    { const t = cloth(['yu'], '#1d3a78', '#f4efe4', 3); const g = new k.THREE.PlaneGeometry(3.4, 1.1); g.rotateY(Math.PI); g.translate(0, 2.3, 0); const [x, z] = [-28.6, fz + 4]; put(k, g, paper(t, 0.5), x, k.ground(x, z), z, Math.PI / 2 - 0.15); }
    k.kicker(...k.at(-1758, -9), { w: 7, len: 11, h: 2 }); k.kicker(...k.at(-1764, 9), { w: 8, len: 13, h: 2.9 }); k.gap('Steam gap', 0, -1758, -1780, 16, 900);
    // ---- everywhere: snow mushrooms, bamboo grass, life
    const cp: Spot[] = [], sasa: Spot[] = []; for (let i = 0; i < 150; i++) { const z = -60 - k.rnd() * 1610, sd = k.rnd() < 0.5 ? -1 : 1, w = half(z); if (vill(z) > 0 || (z < -1330 && sd > 0)) continue; const [x, q] = k.at(z, sd * (w + k.rr(4, 26))); cp.push({ x, y: k.ground(x, q) + 1.05, z: q, s: k.rr(0.55, 1.25), yaw: k.rnd() * 6, sy: k.rr(0.8, 1.25) }); }
    for (let i = 0; i < 520; i++) { const z = i < 300 ? -720 - k.rnd() * 640 : -1395 - k.rnd() * 400, sd = k.rnd() < 0.5 ? -1 : 1, w = half(z), s = sd * (w + (vill(z) > 0 ? k.rr(-1, 2.4) : k.rr(-3, 9))); const [x, q] = k.at(z, s); sasa.push({ x, y: k.ground(x, q) - 0.12, z: q, s: k.rr(0.8, 1.7), yaw: k.rnd() * 6.28 }); }
    many(k, mushroomGeo(true), matte(0.9), cp); many(k, mushroomGeo(false), matte(0.9), rock); many(k, sasaGeo(), matte(0.7), sasa, false, 260);
    for (let i = 0; i < 3; i++) k.actor(i % 2 ? 'skier' : 'boarder', center(-80), -80 - i * 60, { path: 'down', v: k.rr(9.5, 12), phase: i * 41 }); k.actor('deer', ...k.at(-700, 33), { path: 'shy' }); k.actor('deer', ...k.at(-704, 36), { path: 'shy' }); k.actor('fox', ...k.at(-1070, -20), { path: 'shy' }); for (const z of [-300, -1010]) k.actor('raven', ...k.at(z, 8), { path: 'shy', v: 2 });
    k.peak('yotei', { x: 180, z: -4300, y: -60, s: 1.45 }); k.peak('ridgeA', { x: -2700, z: -3900, y: -90, s: 0.9 }); k.peak('foothills', { x: -300, z: -3000, y: -60, s: 0.9 }); k.peak('annupuri', { x: 100, z: 1900, y: 520, s: 1, yaw: Math.PI }); k.mist(100, -8, -2350, 2600, 700, { density: 0.4 });
  },
};
