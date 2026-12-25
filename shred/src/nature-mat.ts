// Materials for nature.ts. All of them are MeshStandardMaterials, so the engine's sun, sky light, environment, shadows and fog just work.
import * as THREE from 'three';
import { snowUniforms } from './snow';
import { ALPHA, clamp, fbm3, natureUniforms, noise3, type Tex } from './nature-kit';

const f = (n: number) => n.toFixed(4), v3 = (c: THREE.Color) => `vec3(${f(c.r)},${f(c.g)},${f(c.b)})`;
/** Per-plant character from where it stands: same numbers in every LOD and in the shadow pass, so nothing jumps when they switch. */
const PLACE = `
varying vec3 vI; uniform float uTime, uWind;
#ifdef USE_INSTANCING
#define NAT_M (modelMatrix * instanceMatrix)
#else
#define NAT_M modelMatrix
#endif
float natH(vec2 p){ p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
vec3 natBend(vec3 q, vec3 ip, vec3 h, float H, float lean, float sway){
  float t = max(q.y, 0.0) / H, a = h.x * 6.2832; vec2 d = vec2(cos(a), sin(a)); float k = lean * (h.y * h.y * 1.4 + 0.1);
  q.xz += d * k * H * (t * 0.55 + t * t * 0.45) * (h.z > 0.5 ? 1.0 : 0.6);
  float w = sin(uTime * 0.9 + ip.x * 0.11 + ip.z * 0.07) + 0.5 * sin(uTime * 2.3 + ip.z * 0.31 + h.x * 9.0);
  q.xz += vec2(0.8, 0.6) * w * t * t * H * 0.0032 * uWind;
  q.y += sway * sin(uTime * 2.7 + q.x * 1.9 + q.z * 2.3 + h.x * 20.0) * 0.035 * uWind; return q; }`;
const PLACE_MAIN = (H: number, lean: number, sway: string) => `vec3 natP = NAT_M[3].xyz; vI = vec3(natH(natP.xz), natH(natP.zx + 17.3), natH(natP.xz * 1.7 + 41.0));
transformed = natBend(transformed, natP, vI, ${f(H)}, ${f(lean)}, ${sway});`;
/** Sun through the needles, snow and leaves, brightest when you look toward the sun; then baked occlusion. Expects gThru, gAO. */
const LIT = `#include <lights_fragment_begin>
#if NUM_DIR_LIGHTS > 0
{ float back = saturate(dot(geometryViewDir, -directLight.direction)), nl = dot(geometryNormal, directLight.direction); back *= back;
  vec3 leak = mix(directLight.color, directionalLight.color, 0.6 * gAO); // light finds its way round the boughs even in the plant's own shade
  reflectedLight.directDiffuse += leak * RECIPROCAL_PI * gThru * (0.42 * saturate(0.35 - nl * 0.75) + 2.2 * back * back * saturate(0.8 - nl) * (0.35 + 0.65 * back * back)); }
#endif`;
const IBL = `#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_CUBE_UV )
iblIrradiance += getIBLIrradiance( geometryNormal );
#endif`;
const AO = `reflectedLight.directDiffuse *= 0.28 + 0.72 * gAO; reflectedLight.indirectDiffuse *= 0.12 + 0.88 * gAO; reflectedLight.directSpecular *= gAO; reflectedLight.indirectSpecular *= gAO;`;
/** Edges dissolve over the MSAA samples instead of snapping; still a plain cut-out when there is no MSAA. */
const CUTF = (soft?: boolean) => `diffuseColor.a = smoothstep(${soft ? '0.14, 0.75' : '0.3, 0.7'}, diffuseColor.a); if (diffuseColor.a < 0.16) discard;`;
const CUT = (soft?: boolean) => soft ? 'diffuseColor.a = smoothstep(0.1, 0.62, diffuseColor.a); if (diffuseColor.a < 0.14) discard;' : 'diffuseColor.a = smoothstep(0.2, 0.62, diffuseColor.a); if (diffuseColor.a < 0.14) discard;';
const SNOWREF = 'vec3(0.86, 0.9, 0.96)';

export interface PlantOpt { tex: Tex; H: number; lean?: number /* radians-ish */; thru?: THREE.Color /* tint of light coming through leaves */; hue?: number /* 0..1 how much plants differ */; warm?: THREE.Color; cool?: THREE.Color; glow?: THREE.Color; glowK?: number; rough?: number; bump?: number; snowThru?: number; stand?: boolean /* false: a lone thing, not shaded by neighbours */; soft?: boolean /* fine twigs: alpha becomes partial coverage */ }
function common(m: THREE.MeshStandardMaterial, s: { uniforms: Record<string, THREE.IUniform> }, o: PlantOpt) { s.uniforms.uData = { value: o.tex.data }; s.uniforms.uTime = natureUniforms.uTime; s.uniforms.uWind = natureUniforms.uWind; s.uniforms.uSnowTint = snowUniforms.uSnowTint; void m; }
const tint = (o: PlantOpt) => `vec3 hueT = mix(${v3(o.cool ?? new THREE.Color(0.8, 0.95, 1.05))}, ${v3(o.warm ?? new THREE.Color(1.25, 1.08, 0.8))}, vI.y); hueT = mix(vec3(1.0), hueT, ${f(o.hue ?? 0.5)}) * (0.82 + 0.36 * vI.z);`;

/** Near and mid: bark, boughs and leaves out of one atlas. */
export function plantMaterial(o: PlantOpt): { mat: THREE.MeshStandardMaterial; depth: THREE.MeshDepthMaterial } {
  const m = new THREE.MeshStandardMaterial({ map: o.tex.map, alphaTest: ALPHA, side: THREE.DoubleSide, roughness: o.rough ?? 0.86, metalness: 0 }); m.alphaToCoverage = true; m.name = 'nature-plant'; m.userData.data = o.tex.data;
  const thru = o.thru ?? new THREE.Color(1.3, 1.5, 0.6), H = o.H, lean = o.lean ?? 0.05;
  m.onBeforeCompile = s => { common(m, s, o);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 aV; varying vec4 vA;${PLACE}`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvA = aV; ${PLACE_MAIN(H, lean, 'aV.y')}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vA; varying vec3 vI; uniform sampler2D uData; uniform vec3 uSnowTint; uniform float uTime;`)
      .replace('#include <map_fragment>', `vec4 tx = texture2D(map, vMapUv, -0.5), dt = texture2D(uData, vMapUv); ${tint(o)}
float th = 1.04 - vA.z, sn = vA.z > 0.01 ? smoothstep(th, th + 0.14, dt.r) * (gl_FrontFacing ? 1.0 : 0.55) : 0.0;
diffuseColor = vec4(mix(tx.rgb * hueT, uSnowTint * (0.74 + 0.26 * smoothstep(0.1, 0.75, dt.r)), sn), tx.a); float gAO = vA.x; vec3 gThru = mix(tx.rgb * hueT * ${v3(thru)}, uSnowTint * ${f(o.snowThru ?? 0.5)}, sn) * vA.w * ${o.glow ? '0.3' : '1.0'};`)
      .replace('#include <alphatest_fragment>', CUT(o.soft))
      .replace('#include <normal_fragment_begin>', `vec3 normal = normalize(vNormal);
{ vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition); vec2 s0 = dFdx(vMapUv), s1 = dFdy(vMapUv); vec3 c1 = cross(q1, normal), c0 = cross(normal, q0), T = c1 * s0.x + c0 * s1.x, B = c1 * s0.y + c0 * s1.y; float dd = max(dot(T, T), dot(B, B)); if (dd > 0.0) { vec2 nb = (dt.gb * 2.0 - 1.0) * ${f(o.bump ?? 0.9)}; normal = normalize(normal + (T * nb.x + B * nb.y) * inversesqrt(dd)); } }
vec3 nonPerturbedNormal = normal;`)
      .replace('#include <emissivemap_fragment>', o.glow ? `totalEmissiveRadiance += tx.rgb * ${v3(o.glow)} * ${f(o.glowK ?? 1.5)} * dt.a * vA.w * (0.8 + 0.2 * sin(uTime * 0.8 + vI.x * 40.0)) * (1.0 - sn);` : '')
      .replace('#include <lights_fragment_begin>', LIT).replace('#include <lights_fragment_maps>', IBL).replace('#include <aomap_fragment>', AO); };
  const key = `plant|${o.soft}|${f(H)}|${f(lean)}|${v3(thru)}|${o.hue}|${o.snowThru}|${o.bump}|${o.glow?.getHexString()}|${o.glowK}|${o.warm?.getHexString()}|${o.cool?.getHexString()}`; m.customProgramCacheKey = () => key;
  const d = new THREE.MeshDepthMaterial({ map: o.tex.map, alphaTest: ALPHA, side: THREE.DoubleSide });
  d.onBeforeCompile = s => { s.uniforms.uTime = natureUniforms.uTime; s.uniforms.uWind = natureUniforms.uWind; s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 aV;${PLACE}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${PLACE_MAIN(H, lean, 'aV.y')}`); };
  d.customProgramCacheKey = () => `plantD|${f(H)}|${f(lean)}`; return { mat: m, depth: d };
}

/** Far: a card that turns to the camera and shows the photograph taken from that side, lit with its baked normals. */
export function impostorMaterial(o: PlantOpt & { grid: [number, number, number] }): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ map: o.tex.map, alphaTest: ALPHA, side: THREE.DoubleSide, roughness: o.rough ?? 0.86, metalness: 0 }); m.alphaToCoverage = true; m.name = 'nature-far';
  const [C, R, F] = o.grid, thru = o.thru ?? new THREE.Color(1.3, 1.5, 0.6);
  m.onBeforeCompile = s => { common(m, s, o);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vR, vU, vF; varying float vH;${PLACE}`).replace('#include <begin_vertex>', `#include <begin_vertex>
mat4 nM = NAT_M; vec3 lc = transpose(mat3(nM)) * (cameraPosition - nM[3].xyz); vec2 dz = normalize(lc.xz + vec2(1e-5)); vec3 rt = vec3(dz.y, 0.0, -dz.x);
float fr = mod(floor(atan(lc.x, lc.z) * ${f(F / (Math.PI * 2))} + 0.5), ${f(F)}); vMapUv = (vec2(mod(fr, ${f(C)}), floor(fr / ${f(C)})) + uv) / vec2(${f(C)}, ${f(R)});
vH = uv.y; transformed = rt * position.x + vec3(0.0, position.y, 0.0); mat3 vm = mat3(viewMatrix) * mat3(nM); vR = normalize(vm * rt); vU = normalize(vm * vec3(0.0, 1.0, 0.0)); vF = normalize(vm * vec3(dz.x, 0.0, dz.y));
${PLACE_MAIN(o.H, o.lean ?? 0.05, '0.0')}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vI, vR, vU, vF; varying float vH; uniform sampler2D uData; uniform vec3 uSnowTint;`)
      .replace('#include <map_fragment>', `vec4 tx = texture2D(map, vMapUv), dt = texture2D(uData, vMapUv); ${tint(o)} float sn = smoothstep(0.35, 0.8, min(tx.r, min(tx.g, tx.b)));
diffuseColor = vec4(tx.rgb * mix(hueT, uSnowTint / ${SNOWREF}, sn), tx.a); float gAO = dt.b; vec3 gThru = mix(diffuseColor.rgb * ${v3(thru)}, uSnowTint * ${f(o.snowThru ?? 0.5)}, sn) * ${o.glow ? '0.2' : 'dt.a'};`)
      .replace('#include <alphatest_fragment>', CUTF(o.soft))
      .replace('#include <normal_fragment_begin>', `vec2 nx = dt.rg * 2.0 - 1.0; vec3 normal = normalize(vR * nx.x + vU * nx.y + vF * sqrt(max(0.05, 1.0 - dot(nx, nx)))); vec3 nonPerturbedNormal = normal;`)
      .replace('#include <emissivemap_fragment>', o.glow ? `totalEmissiveRadiance += tx.rgb * ${v3(o.glow)} * ${f(o.glowK ?? 1.5)} * dt.a;` : '')
      .replace('#include <lights_fragment_begin>', LIT).replace('#include <lights_fragment_maps>', IBL).replace('#include <aomap_fragment>', `reflectedLight.directDiffuse *= ${o.stand === false ? '1.0' : 'mix(0.5, 1.0, smoothstep(0.1, 0.85, vH))'}; ${AO}`); }; // beyond the shadow map: the lower half of a forest stands in the shade of its neighbours
  const key = `far${o.stand}|${o.soft}|${o.grid}|${f(o.H)}|${f(o.lean ?? 0.05)}|${v3(thru)}|${o.hue}|${o.snowThru}|${o.glow?.getHexString()}|${o.glowK}|${o.warm?.getHexString()}|${o.cool?.getHexString()}`; m.customProgramCacheKey = () => key; return m;
}

// ---------------------------------------------------------------- rock
let rockTex: THREE.DataTexture | null = null; const RT = 256; let rockCpu: Float32Array | null = null;
/** Tiling rock detail: R mottling, G height, BA slope of the height. Fractured noise with cracks, computed once. */
function rockTile(): THREE.DataTexture {
  if (rockTex) return rockTex; const N = RT, h = new Float32Array(N * N), mo = new Float32Array(N * N), wrap = (x: number, y: number, k: number, z: number, fn: (a: number, b: number, c: number) => number) => { const a = x / N * k, b = y / N * k, u = x / N, v = y / N; return (fn(a, b, z) * (1 - u) + fn(a - k, b, z) * u) * (1 - v) + (fn(a, b - k, z) * (1 - u) + fn(a - k, b - k, z) * u) * v; };
  const pts: number[] = []; for (let i = 0; i < 40; i++) pts.push(noise3(i * 7.1, 3.3, 0.5) * 1.4 % 1 * N, noise3(i * 5.7, 9.1, 4.5) * 1.7 % 1 * N, noise3(i * 3.1, 1.1, 2.5));
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = y * N + x, wx = x + (wrap(x, y, 7, 3, noise3) - 0.5) * 26, wy = y + (wrap(x, y, 7, 8, noise3) - 0.5) * 26; let d1 = 1e9, d2 = 1e9, hh = 0; for (let i = 0; i < pts.length; i += 3) { let dx = Math.abs(wx - pts[i]) % N, dy = Math.abs(wy - pts[i + 1]) % N; if (dx > N / 2) dx = N - dx; if (dy > N / 2) dy = N - dy; const d = dx * dx + dy * dy * 1.8; if (d < d1) { d2 = d1; d1 = d; hh = pts[i + 2]; } else if (d < d2) d2 = d; }
    const gate = clamp((wrap(x, y, 4, 17, noise3) - 0.45) * 4), cr = 1 - (1 - clamp((Math.sqrt(d2) - Math.sqrt(d1)) / 3)) * gate, fb = wrap(x, y, 9, 1, (a, b, c) => fbm3(a, b, c, 5)), rd = 1 - Math.abs(wrap(x, y, 6, 23, (a, b, c) => fbm3(a, b, c, 4)) * 2 - 1); h[k] = 0.2 * hh * clamp((Math.sqrt(d2) - Math.sqrt(d1)) / 9) + 0.14 * cr + 0.55 * fb + 0.3 * rd; mo[k] = clamp(0.5 + (wrap(x, y, 5, 5, (a, b, c) => fbm3(a, b, c, 4)) - 0.5) * 1.7 + (wrap(x, y, 60, 2, noise3) - 0.5) * 0.35 - (1 - cr) * 0.3); }
  const d = new Uint8Array(N * N * 4); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = y * N + x, gx = h[y * N + (x + 1) % N] - h[y * N + (x + N - 1) % N], gy = h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x]; d[k * 4] = mo[k] * 255; d[k * 4 + 1] = clamp(h[k]) * 255; d[k * 4 + 2] = clamp(0.5 - gx * 3) * 255; d[k * 4 + 3] = clamp(0.5 - gy * 3) * 255; }
  rockCpu = mo; rockTex = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); rockTex.wrapS = rockTex.wrapT = THREE.RepeatWrapping; rockTex.minFilter = THREE.LinearMipmapLinearFilter; rockTex.magFilter = THREE.LinearFilter; rockTex.generateMipmaps = true; rockTex.anisotropy = 4; rockTex.needsUpdate = true; return rockTex;
}
export const rockMottle = (x: number, y: number) => { rockTile(); const i = ((Math.floor(x * RT) % RT) + RT) % RT, j = ((Math.floor(y * RT) % RT) + RT) % RT; return rockCpu![j * RT + i]; };

export interface RockOpt { a: string; b: string; strata?: number; snow?: number /* 0..1.2 cover */; local?: boolean /* pattern sticks to the object (small instanced rocks) */; aV?: boolean; columns?: boolean }
export function rockMat(o: RockOpt): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0 }); m.name = 'nature-rock'; const A = { value: new THREE.Color(o.a) }, B = { value: new THREE.Color(o.b) }, st = o.strata ?? 0, snow = o.snow ?? 1;
  m.onBeforeCompile = s => { s.uniforms.uRock = { value: rockTile() }; s.uniforms.uRA = A; s.uniforms.uRB = B; s.uniforms.uSnowTint = snowUniforms.uSnowTint;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vRP, vRN; varying vec2 vRA; ${o.aV ? 'attribute vec4 aV;' : ''}`).replace('#include <project_vertex>', `#include <project_vertex>
{ mat4 rm = modelMatrix;
#ifdef USE_INSTANCING
rm = modelMatrix * instanceMatrix;
#endif
vRP = (rm * vec4(transformed, 1.0)).xyz; vRN = mat3(rm) * (objectNormal / vec3(dot(rm[0].xyz, rm[0].xyz), dot(rm[1].xyz, rm[1].xyz), dot(rm[2].xyz, rm[2].xyz))); vRA = ${o.aV ? 'aV.xz' : 'vec2(1.0, 0.5)'}; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vRP, vRN; varying vec2 vRA; uniform sampler2D uRock; uniform vec3 uRA, uRB, uSnowTint;`)
      .replace('#include <map_fragment>', `vec3 rn = normalize(vRN), w = pow(abs(rn), vec3(5.0)); w /= w.x + w.y + w.z; vec3 rp = vRP;
vec4 tX = texture2D(uRock, rp.zy * 0.27), tY = texture2D(uRock, rp.xz * 0.27), tZ = texture2D(uRock, rp.xy * 0.27 + 0.37), big = texture2D(uRock, vec2(rp.x + rp.z * 0.7, rp.y * 1.3 - rp.z * 0.3) * 0.043);
vec4 tR = tX * w.x + tY * w.y + tZ * w.z, tF = texture2D(uRock, (w.y > 0.5 ? rp.xz : w.x > w.z ? rp.zy : rp.xy) * 1.31); vec3 wn = vec3(tF.b - 0.5, tF.a - 0.5, tF.r - 0.5) * 0.35; wn += vec3(0.0, tX.a - 0.5, tX.b - 0.5) * w.x + vec3(tY.b - 0.5, 0.0, tY.a - 0.5) * w.y + vec3(tZ.b - 0.5, tZ.a - 0.5, 0.0) * w.z;
float lay = rp.y * 1.15 + big.g * 2.6 + tR.g * 0.35, band = 0.5 + 0.5 * sin(lay * 2.1) * sin(lay * 5.3 + 1.0), ledge = cos(lay * 5.3 + 1.0);
float mt = clamp(tR.r * 0.75 + big.r * 0.55 - 0.18 + (band - 0.5) * ${f(st)}, 0.0, 1.0); vec3 rc = mix(uRA, uRB, mt) * (0.58 + 0.5 * tR.g + 0.3 * tF.g) * (0.75 + 0.5 * big.g);
rn = normalize(rn + wn * 1.15 + vec3(0.0, ledge * ${f(st * 0.35)}, 0.0)); float cv = mix(rn.y, normalize(vRN).y, 0.6) * 1.1 + (tR.g - 0.45) * 0.4 + (big.g - 0.5) * 0.9 + (tF.g - 0.5) * 0.15 + vRA.y * 0.3 - 0.27, sC = smoothstep(0.50, 0.66, cv - ${f((1 - snow) * 0.6)}) * ${snow > 0 ? '1.0' : '0.0'};
rn = normalize(mix(rn, normalize(vRN) + vec3(0.0, 0.35, 0.0) + wn * 0.25, sC)); diffuseColor.rgb = mix(rc, uSnowTint, sC) ; float gAO = vRA.x;`)
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize((viewMatrix * vec4(rn, 0.0)).xyz); vec3 nonPerturbedNormal = normal;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.95 - 0.25 * tR.r, 0.85, sC);').replace('#include <aomap_fragment>', AO); };
  const key = `rock|${f(st)}|${f(snow)}|${!!o.aV}`; m.customProgramCacheKey = () => key; return m;
}

// ---------------------------------------------------------------- ice and crystal
export interface IceOpt { deep: string; pale: string; glow?: string; glowK?: number; snow?: number; rough?: number; H: number; facet?: boolean }
/** Looks translucent without blending: colour from thickness (aV.w) and view angle, light bleeding through from the far side, frosted snow on top. */
export function iceMat(o: IceOpt): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ roughness: o.rough ?? 0.22, metalness: 0, flatShading: !!o.facet }); m.name = 'nature-ice'; const A = new THREE.Color(o.deep), B = new THREE.Color(o.pale), G = new THREE.Color(o.glow ?? '#000');
  m.onBeforeCompile = s => { s.uniforms.uRock = { value: rockTile() }; s.uniforms.uSnowTint = snowUniforms.uSnowTint; s.uniforms.uTime = natureUniforms.uTime;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vRP, vRN; attribute vec4 aV; varying vec4 vA; varying float vPh;`).replace('#include <project_vertex>', `#include <project_vertex>
{ mat4 rm = modelMatrix;
#ifdef USE_INSTANCING
rm = modelMatrix * instanceMatrix;
#endif
vRP = (rm * vec4(transformed, 1.0)).xyz; vRN = mat3(rm) * (objectNormal / vec3(dot(rm[0].xyz, rm[0].xyz), dot(rm[1].xyz, rm[1].xyz), dot(rm[2].xyz, rm[2].xyz))); vA = aV; vPh = fract(rm[3].x * 0.137 + rm[3].z * 0.211); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vRP, vRN; varying vec4 vA; varying float vPh; uniform sampler2D uRock; uniform vec3 uSnowTint; uniform float uTime;`)
      .replace('#include <map_fragment>', `vec3 rn = normalize(vRN); vec3 w = abs(rn); w /= w.x + w.y + w.z; vec4 tR = texture2D(uRock, vRP.zy * vec2(0.3, 0.16)) * w.x + texture2D(uRock, vRP.xz * 0.3) * w.y + texture2D(uRock, vRP.xy * vec2(0.3, 0.16) + 0.4) * w.z;
vec3 vw = normalize(cameraPosition - vRP), ins = refract(-vw, rn, 0.75); vec4 dp = texture2D(uRock, (vRP.xy + vRP.z * 0.6 + ins.xy * 0.9) * 0.22);
float fc = 1.0 - saturate(dot(rn, vw)), thick = clamp(vA.w + (dp.g - 0.5) * 0.7 - fc * 0.35, 0.0, 1.0); vec3 ic = mix(${v3(B)}, ${v3(A)}, thick); ic = mix(ic, ${v3(B)} * 1.1, smoothstep(0.6, 0.85, tR.g) * 0.35 + smoothstep(0.62, 0.8, dp.r) * 0.3);
float cv = rn.y + (tR.g - 0.45) * 0.45, sC = smoothstep(0.52, 0.68, cv) * ${f(o.snow ?? 1)}; diffuseColor.rgb = mix(ic * 0.9, uSnowTint, sC); float gAO = vA.x; vec3 gThru = mix(mix(${v3(B)}, ${v3(A)}, thick * 0.6) * 1.6, uSnowTint * 0.4, sC); float gIn = 1.0 - sC;`)
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>\nnormal = normalize(normal + (viewMatrix * vec4((tR.b - 0.5), (tR.a - 0.5), (tR.r - 0.5) * 0.6, 0.0)).xyz * ${f(o.facet ? 0.14 : 0.5)});`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = mix(roughness + 0.25 * tR.r, 0.85, sC);`)
      .replace('#include <emissivemap_fragment>', o.glow ? `totalEmissiveRadiance += ${v3(G)} * ${f(o.glowK ?? 0.5)} * gIn * (0.25 + 0.75 * vA.w) * (0.35 + 1.1 * dp.r * dp.r + 0.9 * pow(1.0 - fc, 3.0)) * (0.85 + 0.15 * sin(uTime * 0.7 + vPh * 6.28));` : '')
      .replace('#include <lights_fragment_begin>', LIT).replace('#include <aomap_fragment>', AO); };
  const key = `ice|${o.deep}|${o.pale}|${o.glow}|${o.glowK}|${o.snow}|${o.facet}`; m.customProgramCacheKey = () => key; return m;
}
