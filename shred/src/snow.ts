// Snow that settles on anything facing up. Patch a standard material once; works with instancing and skinning.
import * as THREE from 'three';
export const snowUniforms = { uSnowTint: { value: new THREE.Color(0.86, 0.9, 0.96) } };
/** amount 0..1: how much of an upward face is covered. */
export function applySnow<T extends THREE.Material>(mat: T, amount = 0.9, sharp = 0.25): T {
  const prev = mat.onBeforeCompile, key = mat.customProgramCacheKey ? mat.customProgramCacheKey() : '';
  mat.onBeforeCompile = (s, r) => {
    prev?.call(mat, s, r); s.uniforms.uSnowTint = snowUniforms.uSnowTint;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSnowW;')
      .replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 sw = vec4(transformed,1.0);\n#ifdef USE_INSTANCING\nsw = instanceMatrix*sw;\n#endif\nvSnowW = (modelMatrix*sw).xyz; }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vSnowW; uniform vec3 uSnowTint;
float snH(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float snN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(snH(i),snH(i+vec2(1,0)),f.x),mix(snH(i+vec2(0,1)),snH(i+vec2(1,1)),f.x),f.y);}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{ vec3 sN = normalize((vec4(normal,0.0)*viewMatrix).xyz); float e = snN(vSnowW.xz*3.1)*0.25+snN(vSnowW.xz*0.9+vSnowW.y)*0.2;
float c = ${amount.toFixed(3)}*smoothstep(${(0.62 - sharp).toFixed(3)}, ${(0.62 + sharp * 0.4).toFixed(3)}, sN.y - 0.2 + e);
diffuseColor.rgb = mix(diffuseColor.rgb, uSnowTint, c); roughnessFactor = mix(roughnessFactor, 0.85, c); metalnessFactor *= 1.0 - c; totalEmissiveRadiance *= 1.0 - c; }`);
  };
  mat.customProgramCacheKey = () => key + '|snow' + amount + ',' + sharp; return mat;
}
