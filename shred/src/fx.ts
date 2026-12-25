// Snowfall, powder, sparks, and the groove your board cuts.
import * as THREE from 'three';
export class Snowfall {
  points: THREE.Points; private m: THREE.ShaderMaterial;
  constructor(n: number) {
    const p = new Float32Array(n * 3), s = new Float32Array(n); for (let i = 0; i < n; i++) { p[i * 3] = Math.random() * 44; p[i * 3 + 1] = Math.random() * 26; p[i * 3 + 2] = Math.random() * 44; s[i] = Math.random(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('s', new THREE.BufferAttribute(s, 1));
    this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { c: { value: new THREE.Vector3() }, t: { value: 0 }, px: { value: 600 }, amt: { value: 1 }, col: { value: new THREE.Color(1, 1, 1) } },
      vertexShader: 'attribute float s; uniform vec3 c; uniform float t,px,amt; varying float a; void main(){ vec3 b=vec3(44.,26.,44.); vec3 q=position+vec3(sin(t*.7+s*40.)*.5+t*1.4,-t*(1.6+s*1.4),cos(t*.5+s*30.)*.5+t*.6); q=mod(q-c+b*.5,b)-b*.5; vec4 v=viewMatrix*vec4(q+c,1.); gl_Position=projectionMatrix*v; float d=-v.z; gl_PointSize=clamp(px*(.018+.026*s)/max(d,.6),1.,14.); a=step(s,amt)*smoothstep(.4,2.5,d)*smoothstep(22.,14.,length(q))*(.45+.5*s); }',
      fragmentShader: 'uniform vec3 col; varying float a; void main(){ float r=length(gl_PointCoord-.5); if(a<.01) discard; gl_FragColor=vec4(col, a*smoothstep(.5,.1,r)); }' });
    this.points = new THREE.Points(g, this.m); this.points.frustumCulled = false; this.points.renderOrder = 5;
  }
  set(amt: number, col: THREE.Color) { this.m.uniforms.amt.value = amt; this.m.uniforms.col.value.copy(col); this.points.visible = amt > 0.01; }
  update(cam: THREE.Vector3, t: number, px: number) { this.m.uniforms.c.value.copy(cam); this.m.uniforms.t.value = t; this.m.uniforms.px.value = px; }
}
export class Powder {
  points: THREE.Points; private p: Float32Array; private v: Float32Array; private c: Float32Array; private l: Float32Array; private life: Float32Array; private grav: Float32Array; private i = 0; private m: THREE.ShaderMaterial; tint = new THREE.Color(1, 1, 1);
  constructor(private n: number) {
    this.p = new Float32Array(n * 3).fill(-9999); this.v = new Float32Array(n * 3); this.c = new Float32Array(n * 4); this.l = new Float32Array(n * 2); this.life = new Float32Array(n); this.grav = new Float32Array(n);
    const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', this.p, 3], ['c', this.c, 4], ['l', this.l, 2]] as const) { const b = new THREE.BufferAttribute(a, s); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); }
    this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { px: { value: 600 } },
      vertexShader: 'attribute vec4 c; attribute vec2 l; uniform float px; varying vec4 vc; varying float vg; void main(){ vec4 v=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*v; vec4 n=projectionMatrix*vec4(v.xy,v.z+min(l.y*.9+.1,-v.z*.4),1.); gl_Position.z=n.z/n.w*gl_Position.w; float k=l.x; vc=vec4(c.rgb, k<=0.?0.:smoothstep(0.,.35,k)*abs(c.a)); vc.a*=smoothstep(.5,1.6,-v.z); vg=step(c.a,0.); gl_PointSize=k<=0.?0.:clamp(px*l.y*(1.6-k*.6)/max(-v.z,.5),1.,90.); }',
      fragmentShader: 'varying vec4 vc; varying float vg; void main(){ vec2 q=gl_PointCoord-.5; float r=length(q); float a=vc.a*smoothstep(.5,vg>.5?.05:.0,r); if(a<.004) discard; gl_FragColor=vec4(vc.rgb*a*(vg>.5?2.2:1.), vg>.5?a*.25:a); }' });
    this.points = new THREE.Points(g, this.m); this.points.frustumCulled = false; this.points.renderOrder = 6;
  }
  /** glow: additive sparkle instead of lit snow */
  emit(x: number, y: number, z: number, vx: number, vy: number, vz: number, size: number, life: number, alpha = 0.5, col?: THREE.Color, glow = false, grav = 5) {
    const i = this.i; this.i = (i + 1) % this.n; const k = i * 3, c = col || this.tint; this.p[k] = x; this.p[k + 1] = y; this.p[k + 2] = z; this.v[k] = vx; this.v[k + 1] = vy; this.v[k + 2] = vz; this.c[i * 4] = c.r; this.c[i * 4 + 1] = c.g; this.c[i * 4 + 2] = c.b; this.c[i * 4 + 3] = glow ? -alpha : alpha; this.l[i * 2] = 1; this.l[i * 2 + 1] = size; this.life[i] = life; this.grav[i] = grav;
  }
  burst(x: number, y: number, z: number, n: number, sp: number, size = 0.35, col?: THREE.Color, glow = false) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = sp * (0.3 + Math.random()); this.emit(x + Math.cos(a) * 0.3, y + 0.05, z + Math.sin(a) * 0.3, Math.cos(a) * s, sp * (0.3 + Math.random() * 0.8), Math.sin(a) * s, size * (0.4 + Math.random()), 0.5 + Math.random() * 0.7, 0.45, col, glow); } }
  clear() { for (let i = 0; i < this.n; i++) this.l[i * 2] = 0; }
  update(dt: number, px: number) {
    const g = this.points.geometry; for (let i = 0; i < this.n; i++) { const o = i * 2; if (this.l[o] <= 0) continue; this.l[o] -= dt / this.life[i]; const k = i * 3, d = Math.exp(-dt * 2.2); this.v[k] *= d; this.v[k + 2] *= d; this.v[k + 1] = this.v[k + 1] * Math.exp(-dt * 1.2) - this.grav[i] * dt; this.p[k] += this.v[k] * dt; this.p[k + 1] += this.v[k + 1] * dt; this.p[k + 2] += this.v[k + 2] * dt; if (this.l[o] <= 0) this.p[k + 1] = -9999; }
    for (const k in g.attributes) (g.attributes[k] as THREE.BufferAttribute).needsUpdate = true; this.m.uniforms.px.value = px;
  }
}
/** The groove. Four points across so it has a floor and two thrown-up edges. */
export class Groove {
  mesh: THREE.Mesh; private n = 420; private head = 0; private pos: Float32Array; private col: Float32Array; private lx = 0; private lz = 0; private on = false;
  constructor() {
    const n = this.n; this.pos = new Float32Array(n * 12); this.col = new Float32Array(n * 12).fill(1); const idx: number[] = []; for (let i = 0; i < n; i++) { const a = i * 4, b = ((i + 1) % n) * 4; for (let k = 0; k < 3; k++) idx.push(a + k, a + k + 1, b + k, b + k, a + k + 1, b + k + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, fog: false, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 1;
  }
  lift() { this.on = false; }
  clear() { this.col.fill(1); this.on = false; this.mesh.geometry.attributes.color.needsUpdate = true; }
  /** (sx,sy,sz) unit vector across the board; w half width */
  add(x: number, y: number, z: number, sx: number, sy: number, sz: number, w: number, depth: number) {
    if (this.on && Math.hypot(x - this.lx, z - this.lz) < 0.35) return; this.lx = x; this.lz = z; const i = this.head, n = this.n; this.head = (i + 1) % n; const o = [-w - 0.05, -w * 0.85, w * 0.85, w + 0.05]; for (let k = 0; k < 4; k++) { const p = (i * 4 + k) * 3; this.pos[p] = x + sx * o[k]; this.pos[p + 1] = y + sy * o[k] + 0.03; this.pos[p + 2] = z + sz * o[k]; }
    const a = this.on ? depth : 0; for (let k = 0; k < 4; k++) { const c = (i * 4 + k) * 3, d = k === 1 || k === 2 ? a : 0; this.col[c] = 1 - d; this.col[c + 1] = 1 - d * 0.86; this.col[c + 2] = 1 - d * 0.66; }
    for (let j = 1; j < 3; j++) { const q = ((i + j) % n) * 12; for (let k = 0; k < 12; k++) this.col[q + k] = 1; } // gap ahead of the head
    this.on = true; const g = this.mesh.geometry; g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true;
  }
}
