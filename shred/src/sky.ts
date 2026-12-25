// Sky dome, sun or moon, clouds and stars, plus the light rig for each time of day.
import * as THREE from 'three';
import type { TimeOfDay } from './types';
import type { Air, Moon } from './level-types';
/** Assembly Row's light. Mountains bring their own (LevelDef.times). */
export const MOODS: Record<TimeOfDay, Air> = {
  dusk: { zen: '#0b1a45', mid: '#3f5f9e', hor: '#d39a80', glow: '#ff9a4d', glowAmt: 1.15, sun: '#ffb184', sunI: 2.0, dir: [-0.78, 0.3, 0.42], sky: '#86a2dc', ground: '#a09aa0', fill: 1.3, fog: '#8488a2', fogD: 0.0017, stars: 0.3, cloud: 0.55, cloudC: '#e2a08c', warm: 0.9, expo: 0.98, spark: 0.8, snowfall: 0.3, bloom: 0.5, shafts: 0.35, flare: 0.3, tint: [1.02, 0.99, 1.02] },
  bluebird: { zen: '#1450b4', mid: '#4b93e6', hor: '#e2f1ff', glow: '#fff2d8', glowAmt: 0.8, sun: '#fff0d8', sunI: 3.3, dir: [0.55, 0.62, 0.52], sky: '#a9cdfa', ground: '#cdd8e8', fill: 0.85, fog: '#d3e5f7', fogD: 0.0009, stars: 0, cloud: 0.36, cloudC: '#ffffff', warm: 0.04, expo: 0.92, spark: 1.6, snowfall: 0, bloom: 0.22, shafts: 0.3, flare: 0.6, tint: [1.02, 1.0, 0.98] },
  night: { zen: '#04081a', mid: '#0d1734', hor: '#4a3a4a', glow: '#8a5a3c', glowAmt: 0.8, sun: '#b4c6ff', sunI: 1.1, dir: [0.42, 0.62, 0.35], sky: '#5a72bd', ground: '#5f5b74', fill: 1.25, fog: '#2c3150', fogD: 0.0032, stars: 0.8, cloud: 0.5, cloudC: '#3a3a55', warm: 1.3, expo: 1.14, spark: 0.45, snowfall: 1, bloom: 0.62, shafts: 0, flare: 0, tint: [1.0, 0.99, 1.03] },
};
/** Haze that glows toward the sun, on every fogged material that sees the key light. */
export function patchFog() {
  THREE.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\n varying float vFogDepth; varying vec3 vFogV;\n#endif';
  THREE.ShaderChunk.fog_vertex = '#ifdef USE_FOG\n vFogDepth = - mvPosition.z; vFogV = mvPosition.xyz;\n#endif';
  THREE.ShaderChunk.fog_pars_fragment = '#ifdef USE_FOG\n uniform vec3 fogColor; varying float vFogDepth; varying vec3 vFogV;\n#ifdef FOG_EXP2\n uniform float fogDensity;\n#else\n uniform float fogNear; uniform float fogFar;\n#endif\n#endif';
  THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
#ifdef FOG_EXP2
 float fogD_ = length(vFogV); float fogFactor = 1.0 - exp( - fogDensity * fogDensity * fogD_ * fogD_ ); fogFactor = max(fogFactor, 1.0 - exp(-fogDensity * .55 * fogD_));
#else
 float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
#endif
 vec3 fogC_ = fogColor;
#if ( NUM_DIR_LIGHTS > 0 ) && defined( USE_LIGHTS_ )
#endif
#ifdef FOG_SUN
 float fs_ = max(dot(normalize(vFogV), directionalLights[0].direction), 0.0); fogC_ += directionalLights[0].color * (0.10*pow(fs_, 4.0) + 0.16*pow(fs_, 24.0));
#endif
 gl_FragColor.rgb = mix( gl_FragColor.rgb, fogC_, fogFactor );
#endif`;
  // only the lit shaders know the lights
  for (const k of ['meshphysical_frag', 'meshlambert_frag', 'meshphong_frag'] as const) THREE.ShaderChunk[k] = THREE.ShaderChunk[k].replace('#include <fog_fragment>', '#if NUM_DIR_LIGHTS > 0\n#define FOG_SUN\n#endif\n#include <fog_fragment>');
  for (const k of ['standard', 'physical', 'lambert', 'phong'] as const) THREE.ShaderLib[k].fragmentShader = k === 'lambert' ? THREE.ShaderChunk.meshlambert_frag : k === 'phong' ? THREE.ShaderChunk.meshphong_frag : THREE.ShaderChunk.meshphysical_frag;
}

const SPAN = 62; // half width of the shadow map in metres
export class Sky {
  dome: THREE.Mesh; sun = new THREE.DirectionalLight(0xffffff, 1); hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1); fog = new THREE.FogExp2(0xffffff, 0.002); mood: Air = MOODS.dusk; private env: THREE.WebGLRenderTarget | null = null; private mat: THREE.ShaderMaterial; readonly dir = new THREE.Vector3();
  indoor = false;
  constructor(private scene: THREE.Scene, private gl: THREE.WebGLRenderer, shadow: number) {
    const C = () => ({ value: new THREE.Color() });
    this.mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { zen: C(), mid: C(), hor: C(), glow: C(), gd: { value: new THREE.Vector3() }, ga: { value: 1 }, sd: { value: new THREE.Vector3() }, sc: C(), stars: { value: 0 }, cloud: { value: 0 }, cc: C(), fogC: C(), t: { value: 0 }, night: { value: 0 }, aur: { value: 0 }, nm: { value: 0 }, md: { value: [0, 1, 2].map(() => new THREE.Vector4(0, 1, 0, 0)) }, ma: { value: [0, 1, 2].map(() => new THREE.Color()) }, mb: { value: [0, 1, 2].map(() => new THREE.Color()) }, mr: { value: [0, 1, 2].map(() => new THREE.Vector4()) }, sunS: { value: 1 } },
      vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position,1.); gl_Position = p.xyww; }',
      fragmentShader: `varying vec3 d; uniform vec3 zen,mid,hor,glow,gd,sd,sc,cc,fogC; uniform float ga,stars,cloud,t,night,aur,sunS; uniform int nm; uniform vec4 md[3]; uniform vec3 ma[3],mb[3]; uniform vec4 mr[3];
float H(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float N(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(H(i),H(i+vec2(1,0)),f.x),mix(H(i+vec2(0,1)),H(i+vec2(1,1)),f.x),f.y);}
float F(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*N(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
void main(){ vec3 r = normalize(d); float h = max(r.y,0.); vec3 c = mix(hor, mid, smoothstep(0.,.28,h)); c = mix(c, zen, smoothstep(.16,.85,h));
 float g = max(0.,dot(r,normalize(gd))); c += glow*ga*(pow(g,5.)*.45*exp(-h*4.5)+pow(g,40.)*.5);
 float sd_ = max(0.,dot(r,normalize(sd))); if (night > .5) { float disc = smoothstep(.9995,.99965,sd_); vec2 mu = (r-normalize(sd)*dot(r,normalize(sd))).xy*90.; c += disc*vec3(.95,.97,1.)*(1.5-.6*N(mu*2.)) + vec3(.35,.42,.6)*pow(sd_,900.)*.6 + vec3(.12,.15,.24)*pow(sd_,60.); } else c += sc*(smoothstep(1.-.0004*sunS,1.-.0001*sunS,sd_)*14.*step(stars,.34) + pow(sd_,700.)*.8);
 if (stars > 0.) { vec2 q = vec2(atan(r.z,r.x)*160., r.y*190.); vec2 i = floor(q); float s = H(i); vec2 o = fract(q)-vec2(.3+.4*H(i+2.),.3+.4*H(i+5.)); c += stars*step(.987,s)*smoothstep(.12,.0,length(o))*(.4+1.2*H(i+8.))*smoothstep(.06,.35,h)*vec3(.9,.95,1.1); }
 for (int i=0;i<3;i++) { if (i>=nm) break; vec3 mD=normalize(md[i].xyz); float R=md[i].w; float cs=dot(r,mD); if (cs<.2) continue; vec3 ux=normalize(cross(vec3(0.,1.,0.),mD)), uy=cross(mD,ux); vec2 q=vec2(dot(r,ux),dot(r,uy))/R; float l=length(q);
  if (mr[i].w>.0) { float ct=cos(mr[i].w), st_=sin(mr[i].w); vec2 rq=vec2(ct*q.x+st_*q.y,-st_*q.x+ct*q.y); rq.y/=.22; float rl=length(rq); float back=step(0.,(-st_*q.x+ct*q.y)); float ring=smoothstep(1.35,1.42,rl)*smoothstep(2.35,2.2,rl)*(.45+.55*N(vec2(rl*22.,3.)))*(1.-smoothstep(1.74,1.78,rl)*smoothstep(1.86,1.82,rl)); if (l>1.||back<.5) c=mix(c,mr[i].rgb*(.6+.4*max(0.,dot(normalize(sd),mD)*.5+.5)),ring*.75); }
  if (l<1.02) { vec3 nn=vec3(q,sqrt(max(0.,1.-l*l))); vec3 sl=normalize(sd); vec3 L=vec3(dot(sl,ux),dot(sl,uy),-dot(sl,mD)); float li=smoothstep(-.12,.45,dot(nn,normalize(L+vec3(0.,0.,.35)))); float band=F(vec2(q.x*2.+float(i)*7.,q.y*(4.+3.*float(i)))+q*2.); float cra=N(q*9.+float(i)*20.); vec3 mc=mix(ma[i],mb[i],smoothstep(.35,.7,band)); mc*=.8+.35*cra; vec3 lit=mc*(.04+1.05*li); float al=smoothstep(1.02,.985,l); c=mix(c, mix(lit, c, .22+.35*(1.-smoothstep(0.,.5,r.y))*(1.-night)), al); } }
 if (aur > 0. && r.y > .02) { vec2 p=r.xz/(r.y+.25); float s_=0.; vec3 ac=vec3(0.); for(int i=0;i<3;i++){ float fi=float(i); float w_=F(vec2(p.x*.7+fi*3.1+t*.012,fi*9.))*2.6-1.3+fi*.45; float d_=abs(p.y*.8+w_); float ray=.55+.45*N(vec2(p.x*14.+fi*5.,t*.25)); float b_=exp(-d_*d_*9.)*ray*(.4+.9*N(vec2(p.x*1.3-t*.05,fi*4.))); ac+=b_*mix(vec3(.12,1.,.5),vec3(.55,.2,.9),smoothstep(.0,.55,r.y+fi*.08)); } c+=ac*aur*smoothstep(.02,.2,r.y)*.85; }
 if (cloud > 0. && r.y > .01) { vec2 p = r.xz/(r.y+.16)*1.1 + vec2(t*.004,0.); float f = F(p*vec2(1.,2.2)); float m = smoothstep(1.-cloud*.92,1.25-cloud*.5,f+.14*F(p*4.)) * smoothstep(.01,.16,r.y); vec3 lit = mix(cc, cc*.45+zen*.5, smoothstep(.45,.8,f)); lit += glow*pow(g,4.)*.5*ga; c = mix(c, lit, m*.72); }
 c = mix(fogC, c, smoothstep(-.02,.07,r.y)); gl_FragColor = vec4(c,1.); }` });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), this.mat); this.dome.frustumCulled = false; this.dome.renderOrder = -10; scene.add(this.dome); scene.fog = this.fog;
    const s = this.sun; s.castShadow = shadow > 0; s.shadow.mapSize.set(shadow || 512, shadow || 512); const c = s.shadow.camera; c.left = c.bottom = -SPAN; c.right = c.top = SPAN; c.near = 1; c.far = 420; s.shadow.bias = -0.0006; s.shadow.normalBias = 0.05; s.shadow.radius = 3; scene.add(s, s.target, this.hemi);
  }
  set(t: TimeOfDay, air?: Air, moons: Moon[] = []) {
    const m = this.mood = air || MOODS[t], u = this.mat.uniforms; for (const k of ['zen', 'mid', 'hor', 'glow'] as const) (u[k].value as THREE.Color).set(m[k]); (u.cc.value as THREE.Color).set(m.cloudC); (u.sc.value as THREE.Color).set(m.sun); (u.fogC.value as THREE.Color).set(m.fog); u.gd.value.set(...m.dir); if (t !== 'night') u.gd.value.y *= 0.45; u.aur.value = m.aurora || 0; u.nm.value = Math.min(3, moons.length); moons.slice(0, 3).forEach((q, i) => { u.md.value[i].set(...q.dir, Math.tan(q.size * Math.PI / 360)); u.ma.value[i].set(q.a); u.mb.value[i].set(q.b); if (q.ring) { const k = new THREE.Color(q.ring); u.mr.value[i].set(k.r, k.g, k.b, q.ringTilt ?? 0.4); } else u.mr.value[i].set(0, 0, 0, 0); }); u.sd.value.set(...m.dir); u.ga.value = m.glowAmt; u.stars.value = m.stars; u.cloud.value = m.cloud; u.night.value = t === 'night' ? 1 : 0;
    this.dir.set(...m.dir).normalize(); this.sun.color.set(m.sun); this.sun.intensity = m.sunI; this.hemi.color.set(m.sky); this.hemi.groundColor.set(m.ground); this.hemi.intensity = m.fill; this.fog.color.set(m.fog); this.fog.density = m.fogD;
    const p = new THREE.PMREMGenerator(this.gl), s = new THREE.Scene(), d = new THREE.Mesh(new THREE.SphereGeometry(5, 32, 20), this.mat.clone()); const mm = d.material as THREE.ShaderMaterial; mm.vertexShader = 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }'; mm.uniforms = u; s.add(d);
    const fl = new THREE.Mesh(new THREE.CircleGeometry(4.9, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(m.ground).multiplyScalar(0.55 * m.fill) })); fl.rotation.x = -Math.PI / 2; fl.position.y = -0.35; s.add(fl); this.env?.dispose(); this.env = p.fromScene(s, 0.02); this.scene.environment = this.env.texture; this.scene.environmentIntensity = m.sunI > 4 ? 0.42 : 0.6; p.dispose(); mm.dispose();
  }
  follow(x: number, y: number, z: number, time: number) { const s = this.sun, k = 2 * SPAN / (s.shadow.mapSize.x || 1024); x = Math.round(x / k) * k; z = Math.round(z / k) * k; s.target.position.set(x, y, z); s.position.set(x, y, z).addScaledVector(this.dir, 190); s.target.updateMatrixWorld(); this.mat.uniforms.t.value = time; }
}
