// One material for all scenery. Vertex colour rgb = sqrt(albedo * baked AO); alpha byte = surface class * 8 + baked warm light (0..7).
// Wood grain, masonry, roof seams, tiles, neon, embers, crystal ... are painted by the shader in model space, so nothing needs a texture.
import * as THREE from 'three';
import { snowUniforms } from './snow';

export const uTime = { value: 0 }, uWarm = { value: 1 }, uSteam = { value: new THREE.Color(1, 1, 1) }, uView = { value: 720 };
/** Surface classes, in step with blender/scenery_lib.py */
export const CLS = { MATTE: 0, PLASTIC: 1, ENAMEL: 2, STEEL: 3, CHROME: 4, PAINT: 5, GLASS: 6, GLOW: 7, LAMP: 8, WOODX: 9, WOODY: 10, WOODZ: 11, STONE: 12, BRICK: 13, ROCK: 14, SNOW: 15, SHINGLE: 16, TIN: 17, PLASTER: 18, CLOTH: 19, NEON: 20, FLICK: 21, TILE: 22, CONCRETE: 23, CRYSTAL: 24, TURF: 25, SCREEN: 26, FUR: 27, EMBER: 28, STEP: 29, FOIL: 30, FLAG: 31 } as const;
// roughness, metalness, emissive, takes snow
const T: [number, number, number, number][] = [[.92, 0, 0, 1], [.5, 0, 0, 1], [.36, .05, 0, 1], [.44, .75, 0, 1], [.14, 1, 0, .8], [.4, .12, 0, 1], [.05, .1, 0, 0], [.4, 0, 1.9, 0], [.4, 0, 7, 0], [.8, 0, 0, 1], [.8, 0, 0, 1], [.8, 0, 0, 1], [.93, 0, 0, 1], [.93, 0, 0, 1], [.92, 0, 0, 1], [.9, 0, 0, 0],
  [.82, 0, 0, 1], [.42, .45, 0, 1], [.93, 0, 0, 1], [.94, 0, 0, .6], [.4, 0, 4.2, 0], [.4, 0, 4.2, 0], [.3, 0, 0, .8], [.9, 0, 0, 1], [.1, 0, 0, 0], [.95, 0, 0, 1], [.25, 0, 1.6, 0], [.9, 0, 0, .25], [.95, 0, 3.4, 0], [.4, .75, 0, 0], [.24, 1, 0, .3], [.9, 0, 0, .3]];
const vec = (a: number[]) => `vec4(${a.map(v => v.toFixed(3)).join(',')})`;
const NOISE = `float sH(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float sN3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(sH(i),sH(i+vec3(1,0,0)),f.x),mix(sH(i+vec3(0,1,0)),sH(i+vec3(1,1,0)),f.x),f.y),mix(mix(sH(i+vec3(0,0,1)),sH(i+vec3(1,0,1)),f.x),mix(sH(i+vec3(0,1,1)),sH(i+vec3(1,1,1)),f.x),f.y),f.z);}`;

export interface MatOpts { snow?: number; two?: boolean; tint?: string; pin?: boolean /* moving: snow pattern stays on the body */; skin?: boolean }
const cache = new Map<string, THREE.MeshStandardMaterial>();
export function sceneryMat(o: MatOpts = {}): THREE.MeshStandardMaterial {
  const id = JSON.stringify(o), hit = cache.get(id); if (hit) return hit;
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, side: o.two ? THREE.DoubleSide : THREE.FrontSide }); m.name = 'scenery';
  const uTint = { value: new THREE.Color(o.tint ?? '#ffffff') }, uSnow = { value: o.snow ?? 0 };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uTime, uWarm, uTint, uSnowAmt: uSnow, uSnowTint: snowUniforms.uSnowTint });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
varying vec3 vP, vNl, vW; varying vec4 vI; uniform float uTime;
#ifdef USE_INSTANCING
attribute vec3 aTint;
#endif`).replace('#include <begin_vertex>', `#include <begin_vertex>
int vc = int(color.a * 255.0 + 0.5); float vSub = float(vc & 7) / 7.0; vc = vc >> 3;
float ph0 = 0.0;
#ifdef USE_INSTANCING
ph0 = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453);
#endif
vI.a = ph0;
if (vc == 29) transformed += vec3(0.0, 0.2, 0.4) * fract(uTime * 1.25);
if (vc == 31) { float a = uTime * 5.2 + position.x * 1.9 + ph0 * 40.0; transformed.z += vSub * vSub * (0.34 * sin(a) + 0.16 * sin(a * 2.3 + position.y * 4.0)) + 0.10 * vSub; transformed.y += vSub * vSub * 0.10 * (0.5 + 0.5 * sin(a * 0.7 + 1.0)); }`)
      .replace('#include <color_vertex>', `#include <color_vertex>
vColor.rgb *= color.rgb; vP = position; vNl = normal; vI = vec4(1.0, 1.0, 1.0, 0.0);
#ifdef USE_INSTANCING
vI.rgb = aTint;
#endif`).replace('#include <project_vertex>', `#include <project_vertex>
{ vec4 sw = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
sw = instanceMatrix * sw;
#endif
vW = ${o.pin ? 'position * 1.6 + 3.7' : '(modelMatrix * sw).xyz'}; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vP, vNl, vW; varying vec4 vI; uniform float uTime, uWarm, uSnowAmt; uniform vec3 uTint, uSnowTint;
const vec4 CLS[32] = vec4[32](${T.map(vec).join(',')});
${NOISE}`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{ int code = int(vColor.a * 255.0 + 0.5); int cls = clamp(code >> 3, 0, 31); float lit = clamp((vColor.a * 255.0 - float(cls * 8)) / 7.0, 0.0, 1.0);
vec4 K = CLS[cls]; roughnessFactor = K.x; metalnessFactor = K.y; float ph = vI.a, h = 0.0, take = K.w, em = K.z; vec3 q = vP + ph * 13.7;
if (cls == 5 || cls == 19 || cls == 24) diffuseColor.rgb *= uTint * vI.rgb;
vec3 Nn = normalize(vNl), Tn = vec3(0.0, 1.0, 0.0) - Nn * Nn.y; Tn = dot(Tn, Tn) < 0.02 ? vec3(0.0, 0.0, 1.0) : normalize(Tn); vec3 Sn = cross(Tn, Nn); vec2 uv = vec2(dot(vP, Sn), dot(vP, Tn));
float px = length(fwidth(vP)); // metres per pixel: fine detail fades out before it shimmers
if (cls >= 9 && cls <= 11) { vec3 S = cls == 9 ? vec3(0.7, 26.0, 26.0) : cls == 10 ? vec3(26.0, 0.7, 26.0) : vec3(26.0, 26.0, 0.7); float f1 = 1.0 - smoothstep(0.012, 0.05, px);
  float a = sN3(q * S), b = sN3(q * S * vec3(0.35)), c = sN3(q * S * 2.7); float g = mix(0.5, a * 0.6 + c * 0.4, f1); diffuseColor.rgb *= 0.62 + 0.44 * g + 0.34 * b; h = (a * 0.6 + c * 0.4) * 0.006 * f1; roughnessFactor += 0.1 * (g - 0.5); }
else if (cls == 5) { float a = sN3(q * vec3(1.3, 1.3, 1.3)), sc = sN3(vec3(uv.x * 60.0, uv.y * 1.6, 1.0)) * sN3(vec3(uv.x * 9.0, uv.y * 0.8, 4.0)); roughnessFactor += 0.22 * a + 0.3 * smoothstep(0.42, 0.62, sc) * (1.0 - smoothstep(0.01, 0.04, px)); diffuseColor.rgb *= 0.90 + 0.16 * a; }
else if (cls == 12) { float v = uv.y / 0.27 + 0.35 * sN3(vec3(uv.x * 0.8, 3.0, uv.y * 0.3)); float r = floor(v), x = uv.x / 0.46 + sH(vec3(r, 7.0, 1.0)) * 9.0, i = floor(x), e0 = i + 0.32 * sH(vec3(i, r, 2.0)), e1 = i + 1.0 + 0.32 * sH(vec3(i + 1.0, r, 2.0)); if (x < e0) { i -= 1.0; e1 = e0; e0 = i + 0.32 * sH(vec3(i, r, 2.0)); }
  float fy = v - r, d = min(min(x - e0, e1 - x) * 0.46, min(fy, 1.0 - fy) * 0.27) + 0.012 * (sN3(q * 14.0) - 0.5), k = smoothstep(0.006, 0.030 + px, d), n = sN3(q * 9.0); float t = sH(vec3(i, r, 5.0)), far = smoothstep(0.05, 0.16, px);
  vec3 st = diffuseColor.rgb * (0.62 + 0.55 * t + 0.30 * n) * mix(vec3(1.0), mix(vec3(1.10, 0.98, 0.84), vec3(0.90, 0.98, 1.10), sH(vec3(r, i, 9.0))), 0.7); diffuseColor.rgb = mix(mix(diffuseColor.rgb * 0.40, st, k), diffuseColor.rgb * 0.95, far); h = (k * 0.025 + n * 0.008) * (1.0 - far); }
else if (cls == 13) { float v = uv.y / 0.075, r = floor(v), x = uv.x / 0.22 + 0.5 * mod(r, 2.0), i = floor(x); float d = min(min(fract(x), 1.0 - fract(x)) * 0.22, min(fract(v), 1.0 - fract(v)) * 0.075), far = smoothstep(0.012, 0.05, px), k = smoothstep(0.003, 0.009 + px, d); diffuseColor.rgb *= mix(mix(0.62, 0.72 + 0.5 * sH(vec3(i, r, 5.0)), k), 0.92, far); h = k * 0.008 * (1.0 - far); }
else if (cls == 14) { float n = sN3(q * 1.7) * 0.5 + sN3(q * 5.1) * 0.3 + sN3(q * 15.0) * 0.2, c = sN3(q * vec3(2.0, 9.0, 2.0)); diffuseColor.rgb *= 0.55 + 0.75 * n + 0.18 * (c - 0.5); h = n * 0.05 * (1.0 - smoothstep(0.02, 0.12, px)); }
else if (cls == 16) { float v = uv.y / 0.24, r = floor(v), x = uv.x / 0.21 + sH(vec3(r, 3.0, 1.0)) * 5.0, i = floor(x), t = sH(vec3(i, r, 5.0)), far = smoothstep(0.04, 0.14, px); float fy = fract(v + 0.10 * t), fx = min(fract(x), 1.0 - fract(x)); diffuseColor.rgb *= mix((0.62 + 0.62 * t) * smoothstep(0.0, 0.16, fy) * smoothstep(0.01, 0.05, fx) * (0.85 + 0.3 * sN3(q * vec3(30.0, 3.0, 30.0))) + 0.08, 0.86, far); h = (1.0 - fy) * 0.022 * (1.0 - far); }
else if (cls == 17) { float x = uv.x / 0.42, d = min(fract(x), 1.0 - fract(x)) * 0.42, far = smoothstep(0.03, 0.12, px), n = sN3(vec3(q.x * 5.0, q.y * 0.6, q.z * 5.0)), rib = 1.0 - smoothstep(0.012, 0.030 + px, d); diffuseColor.rgb *= (0.82 + 0.32 * n) * (1.0 + 0.10 * rib * (1.0 - far)); roughnessFactor += 0.25 * (n - 0.4); h = rib * 0.028 * (1.0 - far); }
else if (cls == 18) { float n = sN3(q * 1.3), c = sN3(q * 22.0), s = sN3(vec3(q.x * 4.0, q.y * 0.35, q.z * 4.0)); diffuseColor.rgb *= 0.80 + 0.20 * n + 0.10 * s; h = c * 0.004 * (1.0 - smoothstep(0.01, 0.05, px)); }
else if (cls == 23) { float n = sN3(q * 1.1), c = sN3(q * 30.0), s = sN3(vec3(q.x * 3.0, q.y * 0.3, q.z * 3.0)); diffuseColor.rgb *= 0.66 + 0.30 * n + 0.22 * s + 0.08 * c; h = c * 0.003 * (1.0 - smoothstep(0.01, 0.04, px)); }
else if (cls == 22) { vec2 t = uv / 0.6, i = floor(t), f = abs(fract(t) - 0.5); float d = (0.5 - max(f.x, f.y)) * 0.6, k = smoothstep(0.004, 0.010 + px, d), z = sH(vec3(i, 4.0)), cr = abs(sN3(vec3(uv * 2.3, 1.0 + ph * 9.0)) + 0.35 * sN3(vec3(uv * 9.0, 2.0)) - 0.67), ck = (1.0 - smoothstep(0.004, 0.012 + px * 1.5, cr)) * step(0.45, sN3(vec3(uv * 0.45, ph * 20.0))); float gone = step(0.94, z);
  diffuseColor.rgb *= mix(0.35, 0.86 + 0.14 * sH(vec3(i, 8.0)), k) * (1.0 - 0.7 * ck) * (1.0 - 0.55 * gone); roughnessFactor = mix(0.9, 0.26 + 0.5 * gone, k); h = k * 0.004 - ck * 0.004 - gone * 0.01 * k; }
else if (cls == 25) { float n = sN3(q * vec3(38.0, 5.0, 38.0)), b = sN3(q * 2.1); diffuseColor.rgb *= 0.45 + 0.65 * n + 0.45 * b; h = n * 0.03 * (1.0 - smoothstep(0.02, 0.1, px)); }
else if (cls == 27) { float n = sN3(q * vec3(70.0, 34.0, 26.0)), b = sN3(q * 7.0); diffuseColor.rgb *= 0.70 + 0.34 * n + 0.28 * b; h = n * 0.006 * (1.0 - smoothstep(0.006, 0.03, px)); float rim = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 3.0); diffuseColor.rgb *= 1.0 + 0.9 * rim; }
else if (cls == 30) { float n = sN3(q * 8.0) + 0.5 * sN3(q * 19.0); h = n * 0.05 * (1.0 - smoothstep(0.02, 0.1, px)); }
else if (cls == 24) { float fr = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 2.2), n = sN3(q * vec3(6.0, 1.1, 6.0)), c = sN3(q * vec3(1.6, 0.5, 1.6) + vec3(0.0, uTime * 0.12, 0.0)); em = 1.0; totalEmissiveRadiance += diffuseColor.rgb * (0.10 + 0.9 * fr + 0.9 * n * n * c) * (0.55 + 0.6 * uWarm); diffuseColor.rgb *= 0.35 + 0.4 * n; }
else if (cls == 26) { vec2 c = uv * vec2(3.0, 5.0); float t = floor(uTime * 1.5 + ph * 7.0), g = step(0.93, sH(vec3(floor(uv.y * 9.0), floor(uTime * 7.0), ph))) * 0.35; c.x += g * 3.0; vec2 i = floor(c + vec2(t * 0.0, floor(uTime * 0.8))); float a = sH(vec3(i, 1.0 + ph * 50.0)), line = 0.75 + 0.25 * sin(uv.y * 260.0 * (1.0 - smoothstep(0.002, 0.01, px))); vec3 x = mix(diffuseColor.rgb, diffuseColor.brg, step(0.6, a)); totalEmissiveRadiance += x * (0.15 + step(0.45, a) * a * 1.6) * line * em * step(0.06, sH(vec3(floor(uTime * 9.0), ph, 3.0))); diffuseColor.rgb = vec3(0.02); }
else if (cls == 15) { diffuseColor.rgb *= uSnowTint; h = sN3(q * 5.0) * 0.02 + sN3(q * 1.7) * 0.05; }
else if (cls == 28) { float n = sN3(vP * 11.0 + vec3(0.0, uTime * 0.5, 0.0)), b = sN3(vP * 3.0 + vec3(uTime * 0.35, 0.0, 0.0)); totalEmissiveRadiance += diffuseColor.rgb * smoothstep(0.35, 0.8, n * 0.55 + b * 0.6) * em * (0.25 + 0.75 * min(1.0, uWarm + 0.35)); diffuseColor.rgb = vec3(0.03, 0.025, 0.022); }
if (cls == 7) { float w = sN3(vec3(floor(uv.x * 0.9 + ph * 9.0), floor(uv.y * 0.6), ph * 30.0)), y = sN3(vP * vec3(1.4, 0.7, 1.4)); totalEmissiveRadiance += diffuseColor.rgb * em * uWarm * (0.22 + 0.45 * w + 1.25 * y * y); float day = 1.0 - min(1.0, uWarm * 1.2); diffuseColor.rgb = mix(diffuseColor.rgb * 0.4, vec3(0.035, 0.045, 0.055) + diffuseColor.rgb * 0.05 * smoothstep(0.55, 0.6, w), day); roughnessFactor = 0.07; metalnessFactor = 0.25 * day; }
if (cls == 8) { totalEmissiveRadiance += diffuseColor.rgb * em * uWarm; }
if (cls == 20 || cls == 21) { float g = em * (0.35 + 0.65 * min(1.0, uWarm)); if (cls == 21) { float t = uTime * 1.3 + ph * 60.0, f = sH(vec3(floor(t * 14.0), ph * 9.0, 2.0)); g *= mix(1.0, 0.12 + f, step(0.72, sN3(vec3(t, ph * 40.0, 0.0)))); } totalEmissiveRadiance += diffuseColor.rgb * g; diffuseColor.rgb *= 0.3; }
if (h != 0.0) { vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition), r1 = cross(dpy, normal), r2 = cross(normal, dpx); float det = dot(dpx, r1); vec3 gr = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2); normal = normalize(abs(det) * normal - gr * 0.8); }
totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.55, 0.22) * lit * lit * 2.3 * uWarm;
if (take * uSnowAmt > 0.0) { vec3 sn = normalize((vec4(normal, 0.0) * viewMatrix).xyz); float e = sN3(vec3(vW.xz * 3.1, 1.0)) * 0.25 + sN3(vec3(vW.xz * 0.9 + vW.y, 2.0)) * 0.2, c = uSnowAmt * min(1.0, take) * smoothstep(0.37, 0.72, sn.y - 0.2 + e);
  diffuseColor.rgb = mix(diffuseColor.rgb, uSnowTint, c); roughnessFactor = mix(roughnessFactor, 0.85, c); metalnessFactor *= 1.0 - c; totalEmissiveRadiance *= 1.0 - 0.6 * c; }
roughnessFactor = clamp(roughnessFactor, 0.04, 1.0); }`);
  };
  const tag = 'scenery' + (o.pin ? 'P' : ''); m.customProgramCacheKey = () => tag; cache.set(id, m); return m;
}

// ---------------------------------------------------------------- soft lights, steam, fire: camera-facing quads, one draw per call
const FOG_F = `float fogF = 0.0;
#ifdef USE_FOG
#ifdef FOG_EXP2
fogF = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
#else
fogF = smoothstep(fogNear, fogFar, vFogDepth);
#endif
#endif`;
const TAIL = `
#include <tonemapping_fragment>
#include <colorspace_fragment>`;
type SpriteKind = 'halo' | 'steam' | 'fire' | 'ember' | 'beam';
const sprites = new Map<SpriteKind, THREE.ShaderMaterial>();
/** kinds: halo = round glow; steam = rising puffs; fire = flame sheet turning to the camera; ember = sparks; beam = vertical light shaft */
function spriteMat(kind: SpriteKind): THREE.ShaderMaterial {
  const hit = sprites.get(kind); if (hit) return hit; const add = kind !== 'steam';
  const V: Record<SpriteKind, string> = {
    halo: 'vec3 c = aPos.xyz; float s = aPos.w; float keep = 1.0; vA = uWarm;',
    steam: 'float l = 5.0 + 3.0 * aSeed.y, t = fract(uTime / l + aSeed.x); float s = aPos.w * (0.35 + 1.25 * t); vec3 c = aPos.xyz + vec3((aSeed.z - 0.5) * aPos.w * 0.9 + t * t * aPos.w * 1.1, t * aPos.w * 2.3 * (0.6 + 0.7 * aSeed.w), (aSeed.y - 0.5) * aPos.w * 0.9); vA = smoothstep(0.0, 0.16, t) * pow(1.0 - t, 1.5); float r0 = aSeed.x * 6.28 + uTime * 0.12 * (aSeed.z - 0.5);',
    fire: 'vec3 c = aPos.xyz; float s = aPos.w; vA = 0.45 + 0.55 * min(1.0, uWarm + 0.3);',
    ember: 'float l = 1.6 + 1.6 * aSeed.y, t = fract(uTime / l + aSeed.x); vec3 c = aPos.xyz + vec3((aSeed.z - 0.5) * aPos.w * (0.5 + t) + 0.16 * sin(uTime * 3.0 + aSeed.x * 30.0) * t, t * aPos.w * (1.3 + 1.4 * aSeed.w), (aSeed.w - 0.5) * aPos.w * (0.5 + t)); float s = 0.016 * (0.6 + aSeed.y); vA = (1.0 - t) * smoothstep(0.0, 0.1, t) * 5.0;',
    beam: 'vec3 c = aPos.xyz; float s = aPos.w; vA = 1.0;' };
  const F: Record<SpriteKind, string> = {
    halo: 'float d = length(vU) , h = max(0.0, 1.0 - d); gl_FragColor = vec4(vC * vA * (h * h * h * 0.5 + pow(h, 10.0) * 0.9) * (1.0 - fogF), 1.0);',
    steam: 'float d = length(vU), n = sN3(vec3(vU * 1.6 + vS.xy * 9.0, vS.z * 7.0 + uTime * 0.12)) * 0.6 + sN3(vec3(vU * 4.1 + vS.zw * 9.0, uTime * 0.2)) * 0.4; float a = smoothstep(1.0, 0.15, d) * smoothstep(0.18, 0.75, n) * vA * 0.6; if (a < 0.004) discard; gl_FragColor = vec4(mix(vC * uSteam * (0.75 + 0.35 * vU.y * 0.5 + 0.25), fogColor, fogF), a);',
    fire: `vec2 u = vec2(vU.x, vU.y * 0.5 + 0.5); float t = uTime * 1.7 + vS.x * 20.0; float w = sN3(vec3(u.x * 2.4 + vS.y * 9.0, u.y * 2.2 - t * 1.25, t * 0.35)) - 0.5, w2 = sN3(vec3(u.x * 6.0, u.y * 5.0 - t * 2.4, t * 0.6)) - 0.5; float x = u.x + (w * 0.9 + w2 * 0.35) * (0.15 + u.y * 1.1);
 float tongue = 0.62 + 0.5 * sN3(vec3(x * 3.1 + vS.x * 7.0, t * 0.9, 1.0)); float body = 1.0 - smoothstep(0.30, 0.95, abs(x) + u.y * 0.35), top = 1.0 - smoothstep(tongue * 0.45, tongue, u.y + 0.25 * abs(x)); float f = body * top * smoothstep(-0.02, 0.10, u.y); f = f * (0.75 + 0.6 * (w2 + 0.4)); if (f < 0.01) discard; vec3 c = mix(vec3(1.0, 0.13, 0.015), vec3(1.0, 0.42, 0.07), smoothstep(0.1, 0.45, f)); c = mix(c, vec3(1.0, 0.70, 0.26), smoothstep(0.55, 1.1, f)); gl_FragColor = vec4(c * vC * f * 0.85 * vA * (1.0 - fogF), 1.0);`,
    ember: 'float d = length(vU); if (d > 1.0) discard; gl_FragColor = vec4(vC * vA * (1.0 - d) * (1.0 - fogF), 1.0);',
    beam: 'float e = 1.0 - abs(vU.x), y = vU.y * 0.5 + 0.5; gl_FragColor = vec4(vC * vA * e * e * (1.0 - y) * (0.8 + 0.2 * sN3(vec3(vU.x * 2.0, y * 3.0 - uTime * 0.2, vS.x))) * (1.0 - fogF), 1.0);' };
  const size = kind === 'fire' ? 'vec2(s * 0.72, s)' : kind === 'beam' ? 'vec2(s * 0.28, s)' : 'vec2(s)', upright = kind === 'fire' || kind === 'beam';
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, fog: true, side: THREE.DoubleSide, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uTime, uWarm, uSteam, uView },
    vertexShader: `attribute vec4 aPos, aSeed; attribute vec3 aCol; varying vec2 vU; varying vec3 vC; varying float vA; varying vec4 vS; uniform float uTime, uWarm, uView;
#include <fog_pars_vertex>
void main() { vU = position.xy; vC = aCol; vS = aSeed; ${kind === 'steam' ? '' : 'float r0 = 0.0;'} ${V[kind]}
 mat4 M = modelMatrix; vec4 w = M * vec4(c, 1.0); vec2 z = ${size}; vec2 o = position.xy * z;
 ${upright ? 'vec3 d = cameraPosition - w.xyz; d.y = 0.0; d = normalize(d); w.xyz += vec3(d.z, 0.0, -d.x) * o.x + vec3(0.0, o.y + z.y, 0.0); vec4 mvPosition = viewMatrix * w;' : `vec4 mvPosition = viewMatrix * w; float lo = ${kind === 'steam' ? '0.0' : `${kind === 'halo' ? '3.5' : '1.1'} * -mvPosition.z * 2.0 / (projectionMatrix[1][1] * uView)`}; float g = max(1.0, lo / z.x); vA /= mix(1.0, g, 0.75); o *= g; float cs = cos(r0), sn = sin(r0); mvPosition.xy += mat2(cs, sn, -sn, cs) * o;${kind === 'halo' ? ' mvPosition.xyz *= 1.0 - min(0.2, 0.25 / max(0.5, -mvPosition.z));' : ''}`}
 gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`, fragmentShader: `varying vec2 vU; varying vec3 vC; varying float vA; varying vec4 vS; uniform float uTime; uniform vec3 uSteam;
#include <common>
#include <fog_pars_fragment>
${NOISE}
void main() { ${FOG_F}
 ${F[kind].replace('fogColor', kind === 'steam' ? `
#ifdef USE_FOG
fogColor
#else
vC
#endif
` : 'fogColor')}${TAIL}
}` });
  sprites.set(kind, m); return m;
}
const quad = new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]);
/** Each entry: x, y, z, size, colour. seeds > 1 repeats the entry (puffs, sparks). */
export function sprite(kind: SpriteKind, list: { p: [number, number, number]; s: number; c?: string; k?: number }[], repeat = 1): THREE.Mesh {
  const n = list.length * repeat, g = new THREE.InstancedBufferGeometry(), P = new Float32Array(n * 4), S = new Float32Array(n * 4), C = new Float32Array(n * 3), c = new THREE.Color(), b = new THREE.Box3(), v = new THREE.Vector3(); let sd = 7;
  const r = () => (sd = (sd * 48271) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) { const e = list[i % list.length]; P.set([...e.p, e.s], i * 4); S.set([r(), r(), r(), r()], i * 4); c.set(e.c ?? '#ffffff').multiplyScalar(e.k ?? 1).toArray(C, i * 3); b.expandByPoint(v.set(...e.p)); }
  g.setAttribute('position', new THREE.BufferAttribute(quad, 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aPos', new THREE.InstancedBufferAttribute(P, 4)); g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(S, 4)); g.setAttribute('aCol', new THREE.InstancedBufferAttribute(C, 3)); g.instanceCount = n;
  const big = Math.max(...list.map(e => e.s)) * 3.6; g.boundingBox = b; g.boundingSphere = b.getBoundingSphere(new THREE.Sphere()); g.boundingSphere.radius += big; const m = new THREE.Mesh(g, spriteMat(kind)); m.renderOrder = kind === 'steam' ? 3 : 2; m.castShadow = false; m.name = 'sprite-' + kind; m.matrixAutoUpdate = true;
  return m;
}
/** Steel rope: never thinner than about a pixel, so it does not crawl. */
let ropeMat: THREE.MeshStandardMaterial | null = null;
export function rope(paths: THREE.Vector3[][], r: number, colour = '#22252a'): THREE.Mesh {
  if (!ropeMat) { ropeMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, metalness: .3 }); ropeMat.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position; { float d = length((modelViewMatrix * vec4(position, 1.0)).xyz); transformed += normal * max(aR, d * 0.00075); }').replace('#include <common>', '#include <common>\nattribute float aR;'); }; ropeMat.customProgramCacheKey = () => 'rope'; }
  const P: number[] = [], N: number[] = [], C: number[] = [], R: number[] = [], I: number[] = [], c = new THREE.Color(colour), t = new THREE.Vector3(), u = new THREE.Vector3(), w = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  for (const p of paths) for (let i = 0; i < p.length; i++) { t.subVectors(p[Math.min(i + 1, p.length - 1)], p[Math.max(i - 1, 0)]).normalize(); u.crossVectors(t, up); if (u.lengthSq() < 1e-4) u.set(1, 0, 0); u.normalize(); w.crossVectors(u, t); const b = P.length / 3;
    for (let k = 0; k < 3; k++) { const a = k * 2.0944 + Math.PI / 2, x = Math.cos(a), y = Math.sin(a); P.push(p[i].x, p[i].y, p[i].z); N.push(u.x * x + w.x * y, u.y * x + w.y * y, u.z * x + w.z * y); C.push(c.r, c.g, c.b); R.push(r); if (i < p.length - 1) { const j = (k + 1) % 3; I.push(b + k, b + j, b + 3 + j, b + k, b + 3 + j, b + 3 + k); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aR', new THREE.Float32BufferAttribute(R, 1)); g.setIndex(I); g.computeBoundingSphere(); const m = new THREE.Mesh(g, ropeMat); m.name = 'rope'; m.castShadow = true; return m;
}
