// Sky dome, sun or moon, clouds and stars, plus the light rig for each time of day.
import * as THREE from 'three';
import type { TimeOfDay } from './types';
export interface Mood { zen: string; mid: string; hor: string; glow: string; glowDir: [number, number, number]; glowAmt: number; sun: string; sunI: number; dir: [number, number, number]; hemiS: string; hemiG: string; hemiI: number; env: number; fog: string; fogD: number; stars: number; cloud: number; cloudC: string; pool: number; expo: number; spark: number; snow: number; bloom: number; tint: [number, number, number] }
export const MOODS: Record<TimeOfDay, Mood> = {
  dusk: { zen: '#0b1a45', mid: '#3f5f9e', hor: '#d39a80', glow: '#ff9a4d', glowDir: [-0.93, 0.03, -0.35], glowAmt: 1.15, sun: '#ffb184', sunI: 1.7, dir: [-0.78, 0.3, 0.42], hemiS: '#86a2dc', hemiG: '#a09aa0', hemiI: 1.3, env: 0.7, fog: '#8488a2', fogD: 0.0017, stars: 0.35, cloud: 0.55, cloudC: '#e2a08c', pool: 0.8, expo: 1.18, spark: 0.7, snow: 0.35, bloom: 0.5, tint: [1.02, 0.99, 1.02] },
  bluebird: { zen: '#1450b4', mid: '#4b93e6', hor: '#e2f1ff', glow: '#fff2d8', glowDir: [0.55, 0.55, 0.62], glowAmt: 0.8, sun: '#fff0d8', sunI: 3.3, dir: [0.55, 0.62, 0.52], hemiS: '#a9cdfa', hemiG: '#cdd8e8', hemiI: 0.85, env: 0.75, fog: '#d3e5f7', fogD: 0.0009, stars: 0, cloud: 0.36, cloudC: '#ffffff', pool: 0.04, expo: 1.12, spark: 1.6, snow: 0, bloom: 0.22, tint: [1.02, 1.0, 0.98] },
  night: { zen: '#04081a', mid: '#0d1734', hor: '#4a3a4a', glow: '#8a5a3c', glowDir: [0.1, 0.02, 0.99], glowAmt: 0.8, sun: '#b4c6ff', sunI: 1.1, dir: [0.42, 0.62, 0.35], hemiS: '#5a72bd', hemiG: '#5f5b74', hemiI: 1.25, env: 0.55, fog: '#2c3150', fogD: 0.0032, stars: 0.8, cloud: 0.5, cloudC: '#3a3a55', pool: 1.3, expo: 1.32, spark: 0.45, snow: 1, bloom: 0.62, tint: [1.0, 0.99, 1.03] },
};
export class Sky {
  dome: THREE.Mesh; sun = new THREE.DirectionalLight(0xffffff, 1); hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1); fog = new THREE.FogExp2(0xffffff, 0.002); mood: Mood = MOODS.dusk; private env: THREE.WebGLRenderTarget | null = null; private mat: THREE.ShaderMaterial; readonly dir = new THREE.Vector3();
  constructor(private scene: THREE.Scene, private gl: THREE.WebGLRenderer, shadow: number) {
    const C = () => ({ value: new THREE.Color() });
    this.mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { zen: C(), mid: C(), hor: C(), glow: C(), gd: { value: new THREE.Vector3() }, ga: { value: 1 }, sd: { value: new THREE.Vector3() }, sc: C(), stars: { value: 0 }, cloud: { value: 0 }, cc: C(), fogC: C(), t: { value: 0 }, night: { value: 0 } },
      vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position,1.); gl_Position = p.xyww; }',
      fragmentShader: `varying vec3 d; uniform vec3 zen,mid,hor,glow,gd,sd,sc,cc,fogC; uniform float ga,stars,cloud,t,night;
float H(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float N(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(H(i),H(i+vec2(1,0)),f.x),mix(H(i+vec2(0,1)),H(i+vec2(1,1)),f.x),f.y);}
float F(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*N(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
void main(){ vec3 r = normalize(d); float h = max(r.y,0.); vec3 c = mix(hor, mid, smoothstep(0.,.28,h)); c = mix(c, zen, smoothstep(.16,.85,h));
 float g = max(0.,dot(r,normalize(gd))); c += glow*ga*(pow(g,5.)*.45*exp(-h*4.5)+pow(g,40.)*.5);
 float sd_ = max(0.,dot(r,normalize(sd))); if (night > .5) { float disc = smoothstep(.9995,.99965,sd_); vec2 mu = (r-normalize(sd)*dot(r,normalize(sd))).xy*90.; c += disc*vec3(.95,.97,1.)*(1.5-.6*N(mu*2.)) + vec3(.35,.42,.6)*pow(sd_,900.)*.6 + vec3(.12,.15,.24)*pow(sd_,60.); } else c += sc*(smoothstep(.9996,.9999,sd_)*14.*step(stars,.0) + pow(sd_,700.)*.8);
 if (stars > 0.) { vec2 q = vec2(atan(r.z,r.x)*160., r.y*190.); vec2 i = floor(q); float s = H(i); vec2 o = fract(q)-vec2(.3+.4*H(i+2.),.3+.4*H(i+5.)); c += stars*step(.987,s)*smoothstep(.12,.0,length(o))*(.4+1.2*H(i+8.))*smoothstep(.06,.35,h)*vec3(.9,.95,1.1); }
 if (cloud > 0. && r.y > .01) { vec2 p = r.xz/(r.y+.16)*1.1 + vec2(t*.004,0.); float f = F(p*vec2(1.,2.2)); float m = smoothstep(1.-cloud*.92,1.25-cloud*.5,f+.14*F(p*4.)) * smoothstep(.01,.16,r.y); vec3 lit = mix(cc, cc*.45+zen*.5, smoothstep(.45,.8,f)); lit += glow*pow(g,4.)*.5*ga; c = mix(c, lit, m*.72); }
 c = mix(fogC, c, smoothstep(-.02,.07,r.y)); gl_FragColor = vec4(c,1.); }` });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), this.mat); this.dome.frustumCulled = false; this.dome.renderOrder = -10; scene.add(this.dome); scene.fog = this.fog;
    const s = this.sun; s.castShadow = shadow > 0; s.shadow.mapSize.set(shadow || 512, shadow || 512); const c = s.shadow.camera; c.left = c.bottom = -34; c.right = c.top = 34; c.near = 1; c.far = 220; s.shadow.bias = -0.0006; s.shadow.normalBias = 0.05; s.shadow.radius = 3; scene.add(s, s.target, this.hemi);
  }
  set(t: TimeOfDay) {
    const m = this.mood = MOODS[t], u = this.mat.uniforms; for (const k of ['zen', 'mid', 'hor', 'glow'] as const) (u[k].value as THREE.Color).set(m[k]); (u.cc.value as THREE.Color).set(m.cloudC); (u.sc.value as THREE.Color).set(m.sun); (u.fogC.value as THREE.Color).set(m.fog); u.gd.value.set(...m.glowDir); u.sd.value.set(...m.dir); u.ga.value = m.glowAmt; u.stars.value = m.stars; u.cloud.value = m.cloud; u.night.value = t === 'night' ? 1 : 0;
    this.dir.set(...m.dir).normalize(); this.sun.color.set(m.sun); this.sun.intensity = m.sunI; this.hemi.color.set(m.hemiS); this.hemi.groundColor.set(m.hemiG); this.hemi.intensity = m.hemiI; this.fog.color.set(m.fog); this.fog.density = m.fogD;
    const p = new THREE.PMREMGenerator(this.gl), s = new THREE.Scene(), d = new THREE.Mesh(new THREE.SphereGeometry(5, 32, 20), this.mat.clone()); const mm = d.material as THREE.ShaderMaterial; mm.vertexShader = 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }'; mm.uniforms = u; s.add(d);
    const fl = new THREE.Mesh(new THREE.CircleGeometry(4.9, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(m.hemiG).multiplyScalar(0.55 * m.hemiI) })); fl.rotation.x = -Math.PI / 2; fl.position.y = -0.35; s.add(fl); this.env?.dispose(); this.env = p.fromScene(s, 0.02); this.scene.environment = this.env.texture; this.scene.environmentIntensity = m.env; p.dispose(); mm.dispose();
  }
  follow(x: number, y: number, z: number, time: number) { const s = this.sun, k = 68 / (s.shadow.mapSize.x || 1024); x = Math.round(x / k) * k; z = Math.round(z / k) * k; s.target.position.set(x, y, z); s.position.set(x, y, z).addScaledVector(this.dir, 110); s.target.updateMatrixWorld(); this.mat.uniforms.t.value = time; }
}
