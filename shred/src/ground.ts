// Meshes and materials for the hill, the kickers, the half pipe, the river ice and the rail line.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BOUNDS, CROSS, KICKERS, PIPE, PIPE_LIP, RIVER_Z, STRIP, groundAt, gradeAt, plainAt, pipeFloor, pipeProfile, type Kicker } from './terrain';
import type { Box } from './ride';

/** World light and occlusion map: R warm light pools from lamps and lit trees, G darkness beside walls and under trees. */
const LX0 = -256, LX1 = 100, LZ0 = -180, LZ1 = 340, LW = 768, LH = 1024;
export interface Light { x: number; z: number; r: number; i: number }
export class LightMap {
  data = new Uint8Array(LW * LH * 4); tex: THREE.DataTexture;
  constructor(lights: Light[], boxes: Box[], trees: { x: number; z: number; r: number }[]) {
    const acc = new Float32Array(LW * LH), ao = new Float32Array(LW * LH), sx = (LX1 - LX0) / LW, sz = (LZ1 - LZ0) / LH;
    const splat = (a: Float32Array, x: number, z: number, r: number, amt: number, reach: number) => {
      const i0 = Math.max(0, Math.floor((x - reach - LX0) / sx)), i1 = Math.min(LW - 1, Math.ceil((x + reach - LX0) / sx)), j0 = Math.max(0, Math.floor((z - reach - LZ0) / sz)), j1 = Math.min(LH - 1, Math.ceil((z + reach - LZ0) / sz));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = LX0 + (i + 0.5) * sx - x, dz = LZ0 + (j + 0.5) * sz - z, d2 = dx * dx + dz * dz; if (d2 > reach * reach) continue; const e = 1 - d2 / (reach * reach); a[j * LW + i] += amt * e * e / Math.pow(1 + d2 / (r * r), 1.2); } };
    for (const l of lights) splat(acc, l.x, l.z, l.r, l.i, l.r * 3.4);
    for (const t of trees) splat(ao, t.x, t.z, t.r, 0.55, t.r * 2.5);
    for (const b of boxes) { const m = 3.2, i0 = Math.max(0, Math.floor((b.x0 - m - LX0) / sx)), i1 = Math.min(LW - 1, Math.ceil((b.x1 + m - LX0) / sx)), j0 = Math.max(0, Math.floor((b.z0 - m - LZ0) / sz)), j1 = Math.min(LH - 1, Math.ceil((b.z1 + m - LZ0) / sz));
      if (b.y1 - b.y0 < 2) continue; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = LX0 + (i + 0.5) * sx, z = LZ0 + (j + 0.5) * sz, dx = Math.max(b.x0 - x, 0, x - b.x1), dz = Math.max(b.z0 - z, 0, z - b.z1), d = Math.hypot(dx, dz); if (d < m) { const k = j * LW + i, v = 0.6 * (1 - d / m) ** 2; if (v > ao[k]) ao[k] = v; } } }
    for (let i = 0; i < LW * LH; i++) { this.data[i * 4] = Math.min(255, acc[i] * 110); this.data[i * 4 + 1] = Math.min(255, ao[i] * 255); this.data[i * 4 + 3] = 255; }
    this.tex = new THREE.DataTexture(this.data, LW, LH, THREE.RGBAFormat); this.tex.minFilter = this.tex.magFilter = THREE.LinearFilter; this.tex.needsUpdate = true;
  }
  /** Warm light at a point, 0..~2.3 */
  at(x: number, z: number) { const i = Math.floor((x - LX0) / (LX1 - LX0) * LW), j = Math.floor((z - LZ0) / (LZ1 - LZ0) * LH); return i < 0 || j < 0 || i >= LW || j >= LH ? 0 : this.data[(j * LW + i) * 4] / 110; }
}

export const groundUniforms = { uPool: { value: 1 }, uPoolC: { value: new THREE.Color(1, 0.62, 0.3) }, uMap: { value: null as THREE.Texture | null }, uSpark: { value: 1 }, uSnowC: { value: new THREE.Color(0.86, 0.9, 0.95) }, uDetail: { value: 1 } };
const NOISE = `
float gH(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float gN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gH(i),gH(i+vec2(1,0)),f.x),mix(gH(i+vec2(0,1)),gH(i+vec2(1,1)),f.x),f.y);}
float gF(vec2 p){return gN(p)*.55+gN(p*2.1+7.)*.3+gN(p*4.3+3.)*.15;}
float band(float x,float c,float w,float s){return smoothstep(w+s,w-s,abs(x-c));}`;
/** kind 0 hill, 1 river ice, 2 pipe, 3 built features */
export function snowMaterial(kind: 0 | 1 | 2 | 3): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82, metalness: 0, vertexColors: true });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, groundUniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;').replace('#include <project_vertex>', '#include <project_vertex>\nvG = (modelMatrix * vec4(transformed,1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vG; uniform float uPool,uSpark,uDetail; uniform vec3 uPoolC,uSnowC; uniform sampler2D uMap; float gRough; float gIce; vec3 gPool; ${NOISE}
float hgt(vec2 p){ float h = gF(p*0.55)*0.16 + gN(p*2.3)*0.035;
#if ${kind} == 0
 if (p.y > 332.0) h += sin(p.x*20.0)*0.006*smoothstep(332.0,345.0,p.y)*smoothstep(.35,.6,gN(p*.045+3.)); 
#elif ${kind} == 2
 h = gF(p*0.7)*0.05 + sin(p.x*3.0+p.y*18.0)*0.004;
#endif
 return h; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{ vec2 p = vG.xz; float dist = length(vViewPosition); vec3 snow = uSnowC; float n = gF(p*0.35), f = gN(p*5.0); gIce = 0.0; gRough = 0.8 - 0.1*n;
 snow *= 0.93 + 0.1*n + 0.03*f;
#if ${kind} == 0
 if (p.y < 332.0 && p.y > -131.0 && vG.y < 500.0) {
  // where wheels go: packed grey-brown snow, two dark wet ruts per lane
  float cs = 0.0; ${CROSS.map(([a, b]) => `cs = max(cs, band(p.y,(${((a + b) / 2).toFixed(1)}),${((b - a) / 2 - 1.5).toFixed(1)},1.2));`).join(' ')}
  float inX = step(-250.0,p.x)*step(p.x,84.0)*step(p.x > -181.0 && p.x < -104.0 ? 1.0 : 0.0, 0.5);
  float wob = (gN(p*0.035)-.5)*1.3, rx = p.x+wob;
  float road = max(band(p.x,0.0,4.4,1.0), max(band(p.x,-93.0,7.0,1.2), max(band(p.x,-232.0,6.0,1.2), band(p.x,69.0,5.0,1.2)))) ;
  float ruts = 0.0; ruts = max(ruts, band(abs(rx),1.55,.3,.18)); ruts = max(ruts, band(abs(rx),3.25,.3,.18)); ruts = max(ruts, band(abs(abs(rx+93.0)-3.2),.85,.3,.18)); ruts = max(ruts, band(abs(abs(rx+232.0)-3.2),.85,.3,.18));
  float lot = step(-181.0,p.x)*step(p.x,-104.0); ruts = max(ruts, lot*.6*band(mod(rx+181.0,13.0),1.2,.3,.2)); ruts = max(ruts, lot*.6*band(mod(rx+181.0,13.0),3.0,.3,.2));
  float wz = p.y + (gN(p.yx*0.05)-.5)*1.0, cr = 0.0; ${CROSS.map(([a, b]) => { const c = (a + b) / 2, w = (b - a) * 0.2; return `cr = max(cr, band(abs(abs(wz-(${c.toFixed(1)}))-${w.toFixed(2)}),.85,.3,.18));`; }).join(' ')}
  float packed = max(road, cs*inX) * (0.55+0.45*gN(p*0.7)); float wet = max(ruts*max(road,lot*.7), cr*cs*inX) * smoothstep(.25,.6,gN(p*vec2(.5,.16)+9.)) * smoothstep(420.,60.,dist);
  float dirt = gF(p*1.7);
  snow = mix(snow, vec3(.60,.62,.65)*(.8+.35*dirt), packed*.55); snow = mix(snow, vec3(.10,.105,.12)*(0.6+dirt), wet*.8); gRough = mix(gRough, .28, wet*.8);
  // trodden sidewalks along the Row
  float walk = band(abs(p.x),10.3,1.3,.5); vec2 ft = vec2(p.x*2.6, p.y*1.25); float st = smoothstep(.62,.8,gN(ft*1.4)); snow *= 1.0 - walk*(.10+.22*st);
 }
#elif ${kind} == 1
 // wind-scoured ice between snow drifts
 float drift = gF(p*vec2(.045,.085)) + .35*gN(p*vec2(.35,.7)) ; float ice = smoothstep(.74,.60,drift) * smoothstep(-172.0,-184.0,p.y); 
 float cr1 = abs(gN(p*.23)-.5), cr2 = abs(gN(p*.6+20.)-.5); ice = mix(ice, .42, smoothstep(70.,260.,dist)); float crack = (smoothstep(.018,.0,cr1)+.6*smoothstep(.02,.0,cr2))*smoothstep(80.,20.,dist);
 vec3 icec = mix(vec3(.035,.09,.13), vec3(.12,.24,.30), gF(p*.4)); icec = mix(icec, vec3(.62,.75,.82), clamp(crack,0.,1.)*.75); icec += .05*gN(p*9.0);
 snow = mix(snow, icec, ice*.92); gIce = ice; gRough = mix(gRough, .13+.25*gN(p*3.0), ice);
#elif ${kind} == 2
 float gl = smoothstep(.45,.75,gN(p*vec2(1.2,.3))); snow = mix(snow, vec3(.68,.8,.92), .35*gl); gRough = mix(.7,.34,gl);
#endif
 vec4 lm = vec4(0.0); vec2 luv = vec2((p.x-(${LX0}.0))/${LX1 - LX0}.0,(p.y-(${LZ0}.0))/${LZ1 - LZ0}.0); if (luv.x>0.&&luv.x<1.&&luv.y>0.&&luv.y<1.) lm = texture2D(uMap, luv);
 snow *= 1.0 - .55*lm.g; gPool = uPoolC * lm.r * 2.3 * uPool; diffuseColor.rgb *= snow; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRough;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ float d = length(vViewPosition), k = uDetail * smoothstep(90.0, 6.0, d) * (1.0-.85*gIce); if (k > .01) { vec2 p = vG.xz; float e = mix(.04,.3,smoothstep(4.,50.,d)); float h = hgt(p); vec3 wn = vec3(h-hgt(p+vec2(e,0.)), 0.0, h-hgt(p+vec2(0.,e)))/e; normal = normalize(normal + (viewMatrix*vec4(wn*k*1.1,0.)).xyz); } }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
 totalEmissiveRadiance += diffuseColor.rgb * gPool;
 { float d = length(vViewPosition); if (d < 26.0 && uSpark > 0.0) { vec2 g = vG.xz*38.0; vec2 c = floor(g); float r = gH(c); if (r > .965) { vec3 rn = normalize(vec3(gH(c+3.)-.5, .55, gH(c+9.)-.5)); vec3 vd = normalize((vec4(normalize(vViewPosition),0.)*viewMatrix).xyz); float gl = pow(max(0.,dot(rn, vd)), 90.0); vec2 q = fract(g)-.5; totalEmissiveRadiance += uSpark * gl * smoothstep(.35,.0,length(q)) * smoothstep(26.,8.,d) * (vec3(1.6,1.8,2.2)+gPool*3.) * (1.-gIce); } } }`);
  };
  m.customProgramCacheKey = () => 'ground' + kind; return m;
}

const white = (n: number) => new Uint8Array(n * 3).fill(255);
function grid(xs: number[], zs: number[], h: (x: number, z: number) => number, skip?: (x0: number, x1: number, z0: number, z1: number) => boolean): THREE.BufferGeometry {
  const nx = xs.length, nz = zs.length, pos = new Float32Array(nx * nz * 3), nor = new Float32Array(nx * nz * 3); let k = 0;
  for (const z of zs) for (const x of xs) { const e = 0.4, gx = (h(x + e, z) - h(x - e, z)) / (2 * e), gz = (h(x, z + e) - h(x, z - e)) / (2 * e), cx = Math.max(-3, Math.min(3, gx)), cz = Math.max(-3, Math.min(3, gz)), l = Math.hypot(cx, 1, cz); pos[k] = x; pos[k + 1] = h(x, z); pos[k + 2] = z; nor[k] = -cx / l; nor[k + 1] = 1 / l; nor[k + 2] = -cz / l; k += 3; }
  const idx: number[] = []; for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { if (skip?.(xs[i], xs[i + 1], zs[j], zs[j + 1])) continue; const a = j * nx + i; idx.push(a, a + nx, a + 1, a + 1, a + nx, a + nx + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(white(nx * nz), 3, true)); g.setIndex(idx); return g;
}
const range = (a: number, b: number, s: number) => { const n = Math.max(1, Math.round((b - a) / s)); return Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n); };
const uniq = (a: number[]) => a.sort((p, q) => p - q).filter((v, i) => !i || v - a[i - 1] > 1e-4);

function kickerGeo(k: Kicker): THREE.BufferGeometry {
  const c = Math.cos(k.yaw || 0), s = Math.sin(k.yaw || 0), big = k.w > 20, hw = k.w / 2 + 0.8, us = big ? [...range(-hw, -hw + 1.2, 0.3), ...range(-hw + 3, hw - 3, 3), ...range(hw - 1.2, hw, 0.3)] : [-hw, -hw + 0.35, -hw + 0.75, -hw + 1.15, -k.w / 4, 0, k.w / 4, hw - 1.15, hw - 0.75, hw - 0.35, hw], vs = range(0, k.len, big ? 2 : 0.8); vs[0] = 0.002;
  const P: number[] = [], N: number[] = [], C: number[] = [], I: number[] = []; const w = (u: number, b: number): [number, number] => [k.x - s * b + c * u, k.z + c * b + s * u];
  for (const b of vs) for (const u of us) { const [x, z] = w(u, b), y = groundAt(x, z) + 0.015, e = 0.3, gx = (groundAt(...w(u + e, b)) - groundAt(...w(u - e, b))) / (2 * e), b1 = Math.min(k.len, b + e), b0 = Math.max(0.002, b - e), gb = (groundAt(...w(u, b1)) - groundAt(...w(u, b0))) / (b1 - b0), l = Math.hypot(gx, 1, gb); P.push(x, y, z); N.push((-gx * c + gb * s) / l, 1 / l, (-gx * s - gb * c) / l); const line = !big && Math.abs(u) < k.w / 2 && (b < 0.5 || Math.abs(b - 2.4) < 0.5) && Math.abs(u) !== 0; C.push(...(line ? [60, 130, 225] : [255, 255, 255])); }
  const nu = us.length; for (let j = 0; j < vs.length - 1; j++) for (let i = 0; i < nu - 1; i++) { const a = j * nu + i; I.push(a, a + 1, a + nu, a + 1, a + nu + 1, a + nu); }
  // the front face under the lip
  const base = P.length / 3; for (const u of us) { const [x, z] = w(u, 0.002), y = groundAt(x, z) + 0.015, [x2, z2] = w(u, -0.12); P.push(x, y, z, x2, plainAt(x2, z2) - 0.6, z2); for (let q = 0; q < 2; q++) { N.push(s * 0.95, 0.25, -c * 0.95); C.push(...(q ? [255, 255, 255] : [225, 235, 250])); } }
  for (let i = 0; i < nu - 1; i++) { const a = base + i * 2; I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(C), 3, true)); g.setIndex(I); return g;
}

export function buildGround(quality: 'high' | 'medium' | 'low', boxes: Box[]): THREE.Group {
  const g = new THREE.Group(), st = quality === 'high' ? 1 : quality === 'medium' ? 1.5 : 2.2, S = STRIP, hill = snowMaterial(0);
  const inS = (x: number, z: number) => x > S.x0 + 0.28 && x < S.x1 - 0.28 && z > S.z0 + 0.28 && z < S.z1 - 0.28;
  const h = (x: number, z: number) => { const y = groundAt(x, z), strip = x > S.x0 && x < S.x1 && z > S.z0 && z < S.z1; return strip && !inS(x, z) ? y - S.h : y; };
  const saved = KICKERS.splice(0); // the terrain mesh leaves the kickers to their own sharp-edged meshes
  const xs = uniq([-300, -290, -275, ...range(-262, -216, st), S.x0 + 0.24, S.x0 + 0.32, ...range(S.x0 + 1, S.x1 - 1, Math.max(2, st * 1.4)), S.x1 - 0.32, S.x1 - 0.24, ...range(-181, -80, st), ...range(-80, -13, 6), ...range(-12.5, 12.5, Math.min(st, 1.2) * 0.85), ...range(13, 56, 6), ...range(57, 88, st * 1.4), 92, 97]);
  const zAll = uniq([...range(RIVER_Z - 4, 662, st), S.z0 + 0.24, S.z0 + 0.32, S.z1 - 0.32, S.z1 - 0.24]);
  const covered = (x0: number, x1: number, z0: number, z1: number) => { for (const b of boxes) if (x0 > b.x0 + 0.5 && x1 < b.x1 - 0.5 && z0 > b.z0 + 0.5 && z1 < b.z1 - 0.5 && b.y1 > plainAt(x0, z0) + 2 && !inS(x0, z0)) return true; return false; };
  const CH = 62, split = [0, xs.findIndex(x => x >= -104), xs.findIndex(x => x >= -12.5 - 0.01), xs.length - 1];
  for (let z = zAll[0]; z < 661; z += CH) { const zs = zAll.filter(v => v >= z - st - 0.01 && v <= z + CH + 0.01); for (let q = 0; q < 3; q++) { const m = new THREE.Mesh(grid(xs.slice(split[q], split[q + 1] + 1), zs, h, covered), hill); m.receiveShadow = true; g.add(m); } }
  // wide shoulders either side so the hill never ends in mid air
  const far = (x0: number, x1: number, s: number) => { const m = new THREE.Mesh(grid(range(x0, x1, s), range(-184, 760, 14), (x, z) => plainAt(x < 0 ? Math.max(x, -200) : x, Math.min(z, 700)) - (x < 0 ? Math.max(0, -290 - x) * 0.02 : Math.max(0, x - 260) * 0.03) - 0.05), hill); m.receiveShadow = true; g.add(m); };
  far(-900, -290, 24); far(96, 700, 14); { const m = new THREE.Mesh(grid(range(-300, 97, 14), range(655, 900, 14), (_x, z) => plainAt(0, 655) + (z - 655) * 0.05 - 0.05), hill); g.add(m); }
  KICKERS.push(...saved);
  const kg = mergeGeometries(KICKERS.map(kickerGeo)); const km = new THREE.Mesh(kg, snowMaterial(3)); km.receiveShadow = true; km.castShadow = quality !== 'low'; g.add(km);

  // river
  const ice = snowMaterial(1); const rv = new THREE.Mesh(grid(range(-700, 420, 10), range(-420, RIVER_Z + 4, 6), (_x, z) => z > -180 ? 0.02 : 0), ice); rv.receiveShadow = true; g.add(rv);
  const bank = new THREE.Mesh(grid(range(-900, 600, 10), range(-620, -300, 5), (x, z) => { const t = Math.min(1, Math.max(0, (-302 - z) / 14)); return t * t * (3 - 2 * t) * 3.2 - 0.12 + Math.max(0, -330 - z) * 0.02 + Math.sin(x * 0.05) * t * 0.5; }), hill); g.add(bank);

  // half pipe: outer slope, deck, wall, floor
  const pipe = snowMaterial(2), pos: number[] = [], nor: number[] = [], col: number[] = [], idx: number[] = [], zs = range(PIPE.z1 - 26, PIPE.z0 + 16, quality === 'high' ? 2 : 3); const NA = 34;
  const half: { a?: number; out?: number }[] = []; half.push({ out: 3 }, { out: 2 }, { out: 1 }, { out: 0.02 }); for (let i = 0; i <= NA; i++) half.push({ a: -PIPE_LIP + (i / NA) * 2 * PIPE_LIP }); half.push({ out: -0.02 }, { out: -1 }, { out: -2 }, { out: -3 });
  for (const z of zs) { const zc = Math.min(PIPE.z0, z), fl = pipeFloor(zc) + (z - zc) * 0.02, fade = Math.min(1, Math.max(0, (z - (PIPE.z1 - 22)) / 22)), top = pipeProfile(PIPE_LIP);
    for (const c of half) { let x: number, y: number, nx = 0, ny = 1; if (c.a !== undefined) { const p = pipeProfile(c.a); x = PIPE.x + p.dx; y = fl + p.dy * fade; nx = -Math.sin(p.ang) * fade; ny = Math.cos(p.ang * fade); } else { const o = c.out!, s = -Math.sign(o), m = Math.abs(o), deckY = fl + (top.dy + 0.12) * fade; x = PIPE.x + s * (top.dx + (m < 1 ? 0.12 : m === 1 ? 3 : PIPE.deck)); y = deckY; if (m === 3) { const gy = gradeAt(z) - 0.3, dh = Math.max(0, deckY - gy); x += s * dh * 1.15; y = gy; nx = s * 0.6; ny = 0.75; } if (m === 2) { nx = s * 0.3; ny = 0.95; } }
      pos.push(x, y, z); nor.push(nx, ny, 0.12); const lip = c.out !== undefined && Math.abs(c.out) < 1; col.push(...(lip ? [70, 140, 230] : [255, 255, 255])); } }
  const nc = half.length; for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < nc - 1; i++) { const a = j * nc + i; idx.push(a, a + nc, a + 1, a + 1, a + nc, a + nc + 1); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); pg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); pg.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(col), 3, true)); pg.setIndex(idx); const pm = new THREE.Mesh(pg, pipe); pm.receiveShadow = true; g.add(pm);

  // rail line beside the street, on its own bed, then over the river on a girder bridge
  const steel = new THREE.MeshStandardMaterial({ color: 0x6d6a68, roughness: 0.35, metalness: 0.9 }), rust = new THREE.MeshStandardMaterial({ color: 0x5a3a2c, roughness: 0.8, metalness: 0.3 }), wood = new THREE.MeshStandardMaterial({ color: 0x4a4038, roughness: 0.95 });
  const rails: THREE.BufferGeometry[] = [], ties: THREE.BufferGeometry[] = [], girders: THREE.BufferGeometry[] = [];
  for (let z = -396; z < 640; z += 12) for (const cx of TRACKS) for (const s of [-0.72, 0.72]) { const a = trackY(z), b = trackY(z + 12), L = Math.hypot(12, b - a), r = new THREE.BoxGeometry(0.08, 0.16, L + 0.05); r.rotateX(-Math.atan2(b - a, 12)); r.translate(cx + s, (a + b) / 2 + 0.2, z + 6); rails.push(r); }
  for (let z = -396; z < 640; z += quality === 'high' ? 1.4 : 2.8) for (const cx of TRACKS) { const t = new THREE.BoxGeometry(2.5, 0.14, 0.24); t.translate(cx, trackY(z) + 0.08, z); ties.push(t); }
  for (const s of [-1, 1]) { const b = new THREE.BoxGeometry(0.4, 2.2, 150); b.translate((TRACKS[0] + TRACKS[1]) / 2 + s * 4.6, TRACK_BRIDGE - 0.4, -251); girders.push(b); } for (let z = -186; z > -330; z -= 6) { const b = new THREE.BoxGeometry(9, 0.6, 0.4); b.translate((TRACKS[0] + TRACKS[1]) / 2, TRACK_BRIDGE - 1, z); girders.push(b); }
  for (const z of [-184, -239, -300]) for (const s of [-1, 1]) { const b = new THREE.CylinderGeometry(0.9, 1.1, TRACK_BRIDGE + 1, 12); b.translate((TRACKS[0] + TRACKS[1]) / 2 + s * 3.4, TRACK_BRIDGE / 2 - 1, z); girders.push(b); }
  for (const [l, m] of [[rails, steel], [ties, wood], [girders, rust]] as const) { const x = new THREE.Mesh(mergeGeometries(l), m); x.receiveShadow = true; g.add(x); }
  return g;
}
export const TRACKS = [98, 102.4]; export const TRACK_BRIDGE = 6.4;
/** Height of the track bed: follows the smooth grade, then levels out over the river. */
export const trackY = (z: number) => { const g = gradeAt(z) + 0.15; return Math.max(g, TRACK_BRIDGE + 0.8 * Math.max(0, 1 - Math.abs(z + 130) / 60) - 0.8 * Math.max(0, 1 - Math.abs(z + 130) / 60)); };
