// The ground of the mountains: snow, ice, groomed corduroy, powder, rock and one special material per place.
import * as THREE from 'three'; import type { GroundLook } from './level-types'; import { TRACK_GLSL, trackUniforms } from './track'; import { groundUniforms } from './ground';
export interface LandTex { a: THREE.Texture; b: THREE.Texture; x0: number; z0: number; w: number; d: number }
const NOISE = `float gH(vec2 p){vec3 q=fract(vec3(p.xyx+61.7)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float gN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gH(i),gH(i+vec2(1,0)),f.x),mix(gH(i+vec2(0,1)),gH(i+vec2(1,1)),f.x),f.y);}
float gF(vec2 p){return gN(p)*.55+gN(p*2.1+7.)*.3+gN(p*4.3+3.)*.15;}
vec2 gD(vec2 p,float e){float a=gN(p);return vec2(a-gN(p+vec2(e,0.)),a-gN(p+vec2(0.,e)))/e;}`;
const col = (c: string) => { const k = new THREE.Color(c); return `vec3(${k.r.toFixed(4)},${k.g.toFixed(4)},${k.b.toFixed(4)})`; };
/** feature: used for kickers and built snow (no maps, always clean groomed snow). far: outside the mapped area. */
// Soft shadows without the woven per-pixel noise three.js uses (it needs temporal smoothing we do not have): nine smooth taps, tent weighted.
{ const C = THREE.ShaderChunk as unknown as Record<string, string>, K = 'shadowmap_pars_fragment', a = C[K].indexOf('float phi = interleavedGradientNoise'), b = C[K].indexOf(') * 0.2;', a);
  if (a > 0 && b > a) C[K] = C[K].slice(0, a) + `vec2 sp = texelSize * clamp( shadowRadius * .62, .6, 1.7 ); shadow = 0.; for ( int j = -1; j <= 1; j ++ ) for ( int i = -1; i <= 1; i ++ ) shadow += texture( shadowMap, vec3( shadowCoord.xy + vec2( float( i ), float( j ) ) * sp, shadowCoord.z ) ) * float( ( 2 - abs( i ) ) * ( 2 - abs( j ) ) ) * .0625;` + C[K].slice(b + 8); }
export function landMaterial(L: GroundLook, T: LandTex | null, mode: 'land' | 'feature' | 'far', both = false): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, metalness: 0, vertexColors: mode === 'feature', side: both ? THREE.DoubleSide : THREE.FrontSide, shadowSide: THREE.BackSide });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, groundUniforms, trackUniforms, T ? { uA: { value: T.a }, uB: { value: T.b } } : {});
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vG; varying vec3 vGN;').replace('#include <project_vertex>', '#include <project_vertex>\nvG = (modelMatrix * vec4(transformed,1.0)).xyz; vGN = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vG; varying vec3 vGN; uniform float uPool,uSpark,uDetail; uniform vec3 uPoolC; ${T ? 'uniform sampler2D uA,uB;' : ''} ${NOISE} ${TRACK_GLSL}
float gRough,gIce,gRock,gAlt,gPow,gGroom,gTr; vec3 gPool,gEm; vec2 gT;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{ vec2 p = vG.xz; float dist = length(vViewPosition), slope = 1.0 - vGN.y; vec4 a = vec4(0.,0.,${mode === 'feature' ? '.8,.1' : '0.,.6'}), b = vec4(0.);
 ${T ? `vec2 tuv = (p - vec2(${T.x0.toFixed(1)},${T.z0.toFixed(1)}))/vec2(${T.w.toFixed(1)},${T.d.toFixed(1)}); a = texture2D(uA,tuv); b = texture2D(uB,tuv);` : mode === 'far' ? 'a.r = smoothstep(.22,.42, slope + (gF(p*.02)-.5)*.35);' : ''}
 float n1 = gF(p*.35), n2_ = gN(p*2.7), n3 = gF(p*.045);
 // break the soft map edges into real ones
 float br = (gF(p*.55)-.5)*.75 + (gN(p*3.1)-.5)*.28; gRock = smoothstep(.42,.58, a.r + br*step(.02,a.r)*smoothstep(1.,.3,abs(a.r-.5)*1.2)); gIce = smoothstep(.35,.7,a.g+br*.5*step(.03,a.g)); gGroom = smoothstep(.3,.6,a.b)*(1.-gRock); gPow = a.a*(1.-gGroom)*(1.-gRock); gAlt = smoothstep(.4,.6,b.r+br*.8*step(.02,b.r));
 vec3 snow = ${col(L.snow)}*(.955+.05*n1+.02*n2_); snow = mix(snow, snow*${col(L.shade)}*1.25, .22*(1.-n3)); gRough = .78-.1*n1;
 // wind: long sastrugi streaks on open slopes
 float sas = gN(vec2(p.x*.5+gN(p*.08)*6., p.y*.09)); snow *= 1.-.045*smoothstep(.45,.8,sas)*(1.-gGroom);
 vec3 icec = mix(${col(L.ice || '#5f8fa8')}, ${col(L.ice || '#5f8fa8')}*.45, gF(p*.4)); float cr = smoothstep(.02,.0,abs(gN(p*.23)-.5))+.6*smoothstep(.02,.0,abs(gN(p*.7+20.)-.5)); icec = mix(icec, vec3(.72,.83,.9), clamp(cr,0.,1.)*.6*smoothstep(90.,20.,dist)); snow = mix(snow, icec, gIce*.85); gRough = mix(gRough,.16+.2*n2_,gIce);
 // rock, layered by height, streaked by water, dusted with snow
 float sy = vG.y*${(0.35 + (L.strata || 0) * 0.6).toFixed(2)} + gF(p*.06)*5.; float lay = mix(gN(p*.4), .5+.5*sin(sy*2.2+gN(vec2(sy*3.,p.x*.05))*4.), ${(L.strata ?? 0.25).toFixed(2)}); vec3 rk = mix(${col(L.rockA)},${col(L.rockB)}, lay)*(.6+.75*gF(vec2(p.x+p.y,vG.y)*.9)); float dust = smoothstep(.62,.95,vGN.y+(n2_-.5)*.5+(n1-.5)*.4); rk = mix(rk, ${col(L.snow)}*.95, dust*.9); snow = mix(snow, rk, gRock); gRough = mix(gRough,.88-.2*(1.-dust)*lay,gRock);
 gEm = vec3(0.);
 ${L.alt ? `vec3 al = mix(${col(L.alt)}, ${col(L.altB || L.alt)}, gF(p*.21)*.7+.3*gN(p*6.)); snow = mix(snow, al, gAlt); gRough = mix(gRough,.9,gAlt);` : ''}
 ${L.glowCracks ? `{ float g = max(gAlt,gRock*(1.-dust)); float ck = smoothstep(.055,.0,abs(gF(p*.16)-.5))*smoothstep(.45,.62,gN(p*.05+3.)); gEm += ${col(L.glowCracks)}*ck*g*(2.4+1.2*gN(p*.9)); snow *= 1.-ck*g*.5; }` : ''}
 // carved trench
 float tm = trkMask(p)*(1.-gRock)*(1.-.85*gIce); gT = tm > 0. ? trk(p)*tm : vec2(0.); gTr = gT.x*(.45+.75*gPow); snow *= 1.-.30*gTr; snow = mix(snow, snow*${col(L.shade)}*1.12, gTr*.55); snow *= 1.+.05*gT.y;
 vec2 luv = vec2(0.); gPool = uPoolC*b.g*2.6*uPool; diffuseColor.rgb *= snow*(1.-.5*b.b); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRough;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
 normal = normalize((viewMatrix*vec4(normalize(vGN),0.)).xyz);
{ vec2 p = vG.xz; float d = length(vViewPosition), k = uDetail*smoothstep(130.,8.,d); vec2 g = vec2(0.); float sn = (1.-gRock)*(1.-.9*gIce);
 g += (gD(p*.45,.12)*.45*.16 + gD(p*1.7,.1)*1.7*.03*(1.-gGroom) )*sn*k; if (d < 40.) g += gD(p*7.,.2)*7.*.0035*sn*smoothstep(40.,8.,d);
 g += vec2(cos(gN(p*.02)*1.2+p.x*21.),0.)*.05*gGroom*smoothstep(26.,7.,d);
 float sw = gN(vec2(p.x*.5+gN(p*.08)*6., p.y*.09)); g.x += (sw-gN(vec2(p.x*.5+.06+gN(p*.08)*6., p.y*.09)))*.9*sn*k*(1.-gGroom)*.5;
 if (gRock > .01) g += (gD(p*.8+vG.y*.7,.1)*.8*.5 + gD(p*3.1+vG.y*2.,.1)*3.1*.10)*gRock*smoothstep(400.,12.,d);
 if (trkMask(p) > 0. && d < 46.) { float e = .07; vec2 a0 = trk(p-vec2(e,0.)), a1 = trk(p+vec2(e,0.)), b0 = trk(p-vec2(0.,e)), b1 = trk(p+vec2(0.,e)); float dp = .07+.17*gPow; g += (vec2((a1.x-a0.x),(b1.x-b0.x))*dp - vec2((a1.y-a0.y),(b1.y-b0.y))*dp*.5)/(2.*e)*sn*smoothstep(46.,22.,d); }
 normal = normalize(normal + (viewMatrix*vec4(g.x,0.,g.y,0.)).xyz); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
 totalEmissiveRadiance += diffuseColor.rgb*gPool + gEm;
 { float d = length(vViewPosition); if (d < 30. && uSpark > 0. && gRock < .5) { vec2 g = vG.xz*34.; vec2 c = floor(g); float r = gH(c); if (r > .955) { vec3 rn = normalize(vec3(gH(c+3.)-.5,.5,gH(c+9.)-.5)); vec3 vd = normalize((vec4(normalize(vViewPosition),0.)*viewMatrix).xyz); float gl = pow(max(0.,dot(rn,vd)),80.); vec2 q = fract(g)-.5; totalEmissiveRadiance += uSpark*gl*smoothstep(.34,.0,length(q))*smoothstep(30.,8.,d)*(vec3(1.7,1.8,2.1)+gPool*3.)*(1.-gIce); } } }`)
      // light scattering through snow: a soft wrap that keeps shadows blue, not black
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
 { float w = dot(normal, directionalLights[0].direction); reflectedLight.directDiffuse += directionalLights[0].color*diffuseColor.rgb*RECIPROCAL_PI*.16*smoothstep(-.45,.1,w)*(1.-smoothstep(.1,.5,w))*(1.-gRock)*vec3(1.,.93,.9); }
#endif`);
  };
  m.customProgramCacheKey = () => 'land' + mode + JSON.stringify(L) + (T ? [T.x0, T.z0, T.w, T.d].join() : ''); return m;
}
