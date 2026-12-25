// The trench a board leaves: a height map that wraps around the rider, read by the snow shader.
import * as THREE from 'three';
export const TRACK_SPAN = 64;
export const trackUniforms = { uTrack: { value: null as THREE.Texture | null }, uTrackC: { value: new THREE.Vector2() }, uTrackOn: { value: 0 } };
export class TrackMap {
  rt: THREE.WebGLRenderTarget; private sc = new THREE.Scene(); private cam = new THREE.OrthographicCamera(0, TRACK_SPAN, TRACK_SPAN, 0, -1, 1); private mesh: THREE.Mesh; private pos: Float32Array; private uv: Float32Array; private n = 0; private MAX = 220; private cx = 1e9; private cz = 1e9; private fresh = true;
  private last = new Map<number, [number, number, number, number]>();
  constructor(private gl: THREE.WebGLRenderer, public size = 1024) {
    this.rt = new THREE.WebGLRenderTarget(size, size, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    const g = new THREE.BufferGeometry(); this.pos = new Float32Array(this.MAX * 18); this.uv = new Float32Array(this.MAX * 18); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('q', new THREE.BufferAttribute(this.uv, 3).setUsage(THREE.DynamicDrawUsage));
    const m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, side: THREE.DoubleSide, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, vertexShader: 'attribute vec3 q; varying vec3 v; void main(){ v=q; gl_Position=projectionMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 v; void main(){ float a=abs(v.x); float t=smoothstep(.62,.40,a)*v.z; float b=smoothstep(.5,.68,a)*smoothstep(1.,.74,a)*v.z; gl_FragColor=vec4(t,b,0.,1.); }' });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.sc.add(this.mesh); trackUniforms.uTrack.value = this.rt.texture;
  }
  clear() { this.fresh = true; this.last.clear(); this.n = 0; }
  lift(id = 0) { this.last.delete(id); }
  /** Extend track `id` to here. ax,az: unit vector across the board. w: half width of the trench in metres. d: depth 0..1 */
  add(x: number, z: number, ax: number, az: number, w: number, d: number, id = 0) {
    const l = this.last.get(id); if (l && Math.hypot(x - l[0], z - l[1]) < 0.12) return; w *= 1.9; const c: [number, number, number, number] = [x, z, ax * w, az * w]; this.last.set(id, c); if (!l || Math.hypot(x - l[0], z - l[1]) > 4) return; if (l[2] * c[2] + l[3] * c[3] < 0) { l[2] = -l[2]; l[3] = -l[3]; }
    const S = TRACK_SPAN, ox = Math.floor(x / S) * S, oz = Math.floor(z / S) * S, bx = x - ox, bz = z - oz; for (const sx of [0, bx < 5 ? S : bx > S - 5 ? -S : 0]) for (const sz of [0, bz < 5 ? S : bz > S - 5 ? -S : 0]) { this.quad(l, c, sx - ox, sz - oz, d); if (sz === 0 && !(bz < 5 || bz > S - 5)) break; } if (!(bx < 5 || bx > S - 5)) { /* drawn once */ }
  }
  private quad(a: number[], b: number[], ox: number, oz: number, d: number) { if (this.n >= this.MAX) return; const P = this.pos, Q = this.uv, k = this.n++ * 18, v = [[a[0] - a[2], a[1] - a[3], -1], [a[0] + a[2], a[1] + a[3], 1], [b[0] - b[2], b[1] - b[3], -1], [b[0] - b[2], b[1] - b[3], -1], [a[0] + a[2], a[1] + a[3], 1], [b[0] + b[2], b[1] + b[3], 1]]; for (let i = 0; i < 6; i++) { P[k + i * 3] = v[i][0] + ox; P[k + i * 3 + 1] = v[i][1] + oz; P[k + i * 3 + 2] = 0; Q[k + i * 3] = v[i][2]; Q[k + i * 3 + 1] = 0; Q[k + i * 3 + 2] = d; } }
  /** Call once a frame before drawing the scene. */
  render(x: number, z: number) {
    const gl = this.gl, S = TRACK_SPAN, T = this.size, px = S / T, rt = gl.getRenderTarget(), auto = gl.autoClear, cc = new THREE.Color(); gl.getClearColor(cc); const ca = gl.getClearAlpha(); x = Math.round(x / px) * px; z = Math.round(z / px) * px; gl.autoClear = false; gl.setRenderTarget(this.rt); gl.setClearColor(0, 1);
    if (this.fresh || Math.abs(x - this.cx) > S / 2 || Math.abs(z - this.cz) > S / 2) { gl.clear(true, false, false); this.fresh = false; }
    else { // wipe the strips that just came into the window
      const strip = (from: number, to: number, vert: boolean) => { const a = Math.min(from, to), n = Math.round(Math.abs(to - from) / px) + 2; if (n <= 2) return; let i = Math.floor(a / px) - 1; i = ((i % T) + T) % T; this.rt.scissorTest = true; for (const [s, w] of i + n > T ? [[i, T - i], [0, i + n - T]] : [[i, n]]) { if (vert) this.rt.scissor.set(s, 0, w, T); else this.rt.scissor.set(0, s, T, w); gl.setRenderTarget(this.rt); gl.clear(true, false, false); } this.rt.scissorTest = false; gl.setRenderTarget(this.rt); };
      const h = S / 2, sx = Math.sign(x - this.cx) || 1, sz = Math.sign(z - this.cz) || 1; strip(this.cx + sx * h, x + sx * h, true); strip(this.cz + sz * h, z + sz * h, false);
    }
    this.cx = x; this.cz = z; trackUniforms.uTrackC.value.set(x, z); trackUniforms.uTrackOn.value = 1;
    if (this.n) { const g = this.mesh.geometry; g.setDrawRange(0, this.n * 6); g.attributes.position.needsUpdate = true; g.attributes.q.needsUpdate = true; gl.render(this.sc, this.cam); this.n = 0; }
    gl.setRenderTarget(rt); gl.setClearColor(cc, ca); gl.autoClear = auto;
  }
}
/** GLSL: signed snow displacement (metres-ish) from the track, 0 outside the window. */
export const TRACK_GLSL = `uniform sampler2D uTrack; uniform vec2 uTrackC; uniform float uTrackOn;
vec2 trk(vec2 p){ return texture2D(uTrack, p/${TRACK_SPAN}.0).rg; }
float trkMask(vec2 p){ vec2 d=abs(p-uTrackC); return uTrackOn*step(max(d.x,d.y),${TRACK_SPAN / 2 - 0.6}); }`;
