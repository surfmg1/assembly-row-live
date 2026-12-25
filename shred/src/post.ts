// One compact post chain: MSAA HDR scene, wide soft bloom, filmic grade, speed blur, vignette, fine grain.
import * as THREE from 'three';
export class Post {
  private rt: THREE.WebGLRenderTarget; private mips: THREE.WebGLRenderTarget[] = []; private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private quad: THREE.Mesh; private sc = new THREE.Scene(); private down: THREE.ShaderMaterial; private up: THREE.ShaderMaterial; private out: THREE.ShaderMaterial; ok: boolean;
  constructor(private gl: THREE.WebGLRenderer, samples: number, private levels: number) {
    this.ok = gl.extensions.has('EXT_color_buffer_float') || gl.extensions.has('EXT_color_buffer_half_float'); const type = this.ok ? THREE.HalfFloatType : THREE.UnsignedByteType;
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type, samples, depthBuffer: true }); for (let i = 0; i < levels; i++) this.mips.push(new THREE.WebGLRenderTarget(4, 4, { type, depthBuffer: false }));
    const vs = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }', S = (f: string, uniforms: Record<string, THREE.IUniform>, blend = false) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: 'varying vec2 u; ' + f, uniforms, depthTest: false, depthWrite: false, transparent: blend, blending: blend ? THREE.AdditiveBlending : THREE.NoBlending, toneMapped: false });
    this.down = S(`uniform sampler2D t; uniform vec2 px; uniform float first; vec3 s(vec2 o){ vec3 c=texture2D(t,u+o*px).rgb; c=min(c,vec3(24.)); if(first>.5){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(.85,1.7,l); c/=1.+l*.12; } return c; }
void main(){ vec3 a=s(vec2(0.))*.25; a+=(s(vec2(-1.))+s(vec2(1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.)))*.125; a+=(s(vec2(-2.,0.))+s(vec2(2.,0.))+s(vec2(0.,2.))+s(vec2(0.,-2.)))*.0625; gl_FragColor=vec4(a,1.); }`, { t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 } });
    this.up = S('uniform sampler2D t; uniform vec2 px; uniform float k; void main(){ vec3 a=texture2D(t,u).rgb*.25; for(int i=0;i<4;i++){ vec2 o=i==0?vec2(1.,0.):i==1?vec2(-1.,0.):i==2?vec2(0.,1.):vec2(0.,-1.); a+=texture2D(t,u+o*px).rgb*.125; vec2 q=i==0?vec2(1.):i==1?vec2(-1.):i==2?vec2(1.,-1.):vec2(-1.,1.); a+=texture2D(t,u+q*px).rgb*.0625; } gl_FragColor=vec4(a*k,1.); }', { t: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 1 } }, true);
    this.out = S(`uniform sampler2D t,b; uniform float bloom,expo,speed,time,hurt; uniform vec3 tint; uniform vec2 res;
vec3 aces(vec3 v){ v*=.6; v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v; v=(v*(v+.0245786)-.000090537)/(v*(.983729*v+.4329510)+.238081); return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*v,0.,1.); }
float H(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){ vec2 c=u-vec2(.5,.46); float r=length(c*vec2(1.,.8)); vec3 a;
 if(speed>.02){ float k=speed*.045*smoothstep(.22,.75,r); a=vec3(0.); float j=H(u*res+time); for(int i=0;i<7;i++){ float f=(float(i)+j)/7.; a+=min(texture2D(t,u-c*k*f).rgb,vec3(12.)); } a/=7.; } else a=texture2D(t,u).rgb;
 a+=texture2D(b,u).rgb*bloom; a*=expo; a=aces(a*1.35); a*=tint; float l=dot(a,vec3(.2126,.7152,.0722)); a=mix(vec3(l),a,1.1-.6*hurt); a=mix(a,a*a*(3.-2.*a),.16);
 a*=1.-smoothstep(.42,1.05,r)*(.42+.3*hurt); a=pow(max(a,0.),vec3(1./2.2)); a+=(H(u*res+fract(time)*61.)-.5)*.018; gl_FragColor=vec4(a,1.); }`, { t: { value: null }, b: { value: null }, bloom: { value: 0.5 }, expo: { value: 1 }, speed: { value: 0 }, time: { value: 0 }, hurt: { value: 0 }, tint: { value: new THREE.Vector3(1, 1, 1) }, res: { value: new THREE.Vector2(1, 1) } });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.out); this.quad.frustumCulled = false; this.sc.add(this.quad);
  }
  size(w: number, h: number) { this.rt.setSize(w, h); let a = w >> 1, b = h >> 1; for (const m of this.mips) { m.setSize(Math.max(2, a), Math.max(2, b)); a >>= 1; b >>= 1; } this.out.uniforms.res.value.set(w, h); }
  private pass(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) { this.quad.material = m; this.gl.setRenderTarget(to); this.gl.render(this.sc, this.cam); }
  render(scene: THREE.Scene, cam: THREE.Camera, o: { bloom: number; expo: number; speed: number; time: number; hurt: number; tint: [number, number, number] }) {
    const gl = this.gl; gl.setRenderTarget(this.rt); gl.clear(); gl.render(scene, cam); const auto = gl.autoClear; gl.autoClear = false; let src: THREE.WebGLRenderTarget = this.rt; const d = this.down.uniforms, p = this.up.uniforms;
    for (let i = 0; i < this.levels; i++) { d.t.value = src.texture; d.px.value.set(1 / src.width, 1 / src.height); d.first.value = i ? 0 : 1; this.pass(this.down, this.mips[i]); src = this.mips[i]; }
    for (let i = this.levels - 1; i > 0; i--) { p.t.value = this.mips[i].texture; p.px.value.set(1 / this.mips[i].width, 1 / this.mips[i].height); p.k.value = 0.85; this.pass(this.up, this.mips[i - 1]); }
    const u = this.out.uniforms; u.t.value = this.rt.texture; u.b.value = this.mips[0].texture; u.bloom.value = o.bloom * 0.55; u.expo.value = o.expo; u.speed.value = o.speed; u.time.value = o.time; u.hurt.value = o.hurt; u.tint.value.set(...o.tint); this.pass(this.out, null); gl.autoClear = auto;
  }
}
