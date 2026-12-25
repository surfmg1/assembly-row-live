// One lighting and air model for everything far away: rock, wind-packed snow, treeline, self shadow, haze that thickens toward the foot.
import * as THREE from 'three';
import type { Air } from './level-types';
const C = (r = 1, g = 1, b = 1) => ({ value: new THREE.Color(r, g, b) });
export const peakUniforms = {
  /** thick haze colour (the horizon), thin haze colour (blue air), light scattered around the sun */
  uHazeC: C(), uAirC: C(), uGlowC: C(), uGlowP: { value: 5 }, /** global multiplier on every peak's haze amount */ uHazeK: { value: 1 },
  uSunD: { value: new THREE.Vector3(0.55, 0.62, 0.52).normalize() }, uSunC: C(), uSkyC: C(), uGroundC: C(), uSnowC: C(0.94, 0.96, 0.99), uLow: { value: 0 }, uCloudy: { value: 0.4 }, uNight: { value: 0 }, uWarm: { value: 1 }, uTime: { value: 0 },
};
const t0 = new THREE.Color(), t1 = new THREE.Color();
export function setPeakAir(a: Air): void {
  const u = peakUniforms; u.uSunD.value.set(...a.dir).normalize(); const el = u.uSunD.value.y; u.uLow.value = 1 - THREE.MathUtils.smoothstep(el, 0.1, 0.42); u.uSunC.value.set(a.sun).multiplyScalar(a.sunI / Math.PI * 1.22);
  const env = t0.set(a.mid).lerp(t1.set(a.hor), 0.35).multiplyScalar(0.3); u.uSkyC.value.set(a.sky).multiplyScalar(a.fill / Math.PI).add(env); u.uGroundC.value.set(a.ground).multiplyScalar(a.fill / Math.PI * 0.75).add(env.multiplyScalar(0.5));
  u.uHazeC.value.set(a.fog); u.uAirC.value.set(a.mid).lerp(t1.set(a.fog), 0.3); u.uGlowC.value.set(a.glow).multiplyScalar(a.glowAmt); u.uHazeK.value = THREE.MathUtils.clamp(0.72 + a.fogD * 420, 0.8, 1.9); u.uCloudy.value = Math.min(1, a.cloud); u.uNight.value = a.stars > 0.5 && a.sunI < 1.5 ? 1 : 0; u.uWarm.value = a.warm ?? 0.5;
}
// ---------- tiling detail: R relief, GB its slope, A soft breakup noise ----------
let detail: THREE.DataTexture | null = null;
export function detailTexture(): THREE.DataTexture {
  if (detail) return detail; const n = 256, h = new Float32Array(n * n), s = new Float32Array(n * n), H = (x: number, y: number, k: number) => { let v = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(k, 1274126177); v = Math.imul(v ^ (v >>> 13), 1274126177); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };
  const N = (x: number, y: number, p: number, k: number) => { const X = Math.floor(x), Y = Math.floor(y), a = x - X, b = y - Y, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), m = (q: number) => ((q % p) + p) % p; const A = H(m(X), m(Y), k), B = H(m(X + 1), m(Y), k), D = H(m(X), m(Y + 1), k), E = H(m(X + 1), m(Y + 1), k); return A + (B - A) * u + (D - A) * v + (A - B - D + E) * u * v; };
  const W = (x: number, y: number, p: number, k: number) => { const X = Math.floor(x), Y = Math.floor(y), m = (q: number) => ((q % p) + p) % p; let a = 9, b = 9, id = 0; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const u = H(m(X + i), m(Y + j), k), v = H(m(X + i), m(Y + j), k + 7), d = Math.hypot(X + i + u - x, Y + j + v - y); if (d < a) { b = a; a = d; id = u; } else if (d < b) b = d; } return [b - a, id]; };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = i / n, y = j / n, wx = (N(x * 8, y * 8, 8, 1) - 0.5) * 0.09, wy = (N(x * 8, y * 8, 8, 2) - 0.5) * 0.09; let f = 0, a = 0.5, g = 0, q = 0.5; for (let o = 0, p = 4; o < 6; o++, p *= 2) { f += a * (1 - Math.abs(N((x + wx) * p, (y + wy) * p, p, 10 + o) * 2 - 1)); g += q * N(x * p, y * p, p, 30 + o); a *= 0.52; q *= 0.55; }
    const [e1, i1] = W((x + wx) * 7, (y + wy) * 7, 7, 50), [e2, i2] = W((x + wx) * 19, (y + wy) * 19, 19, 51); h[j * n + i] = f * 0.62 + i1 * 0.3 + i2 * 0.14 + Math.min(1, e1 * 5) * 0.12 + Math.min(1, e2 * 4) * 0.07; s[j * n + i] = g; }
  const d = new Uint8Array(n * n * 4), at = (i: number, j: number) => h[((j + n) % n) * n + (i + n) % n]; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = (j * n + i) * 4, c = (v: number) => Math.max(0, Math.min(255, v)); d[k] = c((h[j * n + i] - 0.25) * 235); d[k + 1] = c(127.5 + (at(i + 1, j) - at(i - 1, j)) * 420); d[k + 2] = c(127.5 + (at(i, j + 1) - at(i, j - 1)) * 420); d[k + 3] = c((s[j * n + i] - 0.18) * 400); }
  detail = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); detail.wrapS = detail.wrapT = THREE.RepeatWrapping; detail.magFilter = THREE.LinearFilter; detail.minFilter = THREE.LinearMipmapLinearFilter; detail.generateMipmaps = true; detail.anisotropy = 4; detail.needsUpdate = true; return detail;
}
/** GLSL shared by mountains, clouds, city and ring: haze(colour, world position, height fraction 0..1, amount) */
export const AIR_GLSL = `
uniform vec3 uHazeC,uAirC,uGlowC,uSunD,uSunC,uSkyC,uGroundC,uSnowC; uniform float uHazeK,uLow,uCloudy,uNight,uWarm,uTime,uHaze; uniform sampler2D uTile;
vec3 hazeCol(vec3 dir,float k){ float g=max(0.,dot(dir,uSunD)); float gg=max(0.,dot(normalize(vec3(dir.x,dir.y*.35,dir.z)),normalize(vec3(uSunD.x,uSunD.y*.35,uSunD.z)))); return mix(uAirC,uHazeC,smoothstep(.15,.8,k))+uGlowC*(pow(gg,5.)*.36+pow(g,28.)*.4)*(.35+.65*k); }
float hazeAmt(float hf){ float b=uHaze*uHazeK; return clamp(1.-(1.-clamp(b,0.,.97))*(1.-exp(-(max(hf,0.)+.012)*9./(.35+b*2.2))),0.,1.); }
vec3 air(vec3 c,vec3 w,float hf){ vec3 d=normalize(w-cameraPosition); float k=hazeAmt(hf); return mix(c,hazeCol(d,k),k); }`;

export interface Look { a: string; b: string; c: string /* streaks and bands */; tile: number /* metres per detail tile */; bump: number; strata?: [number, number, number, number] /* period m, strength, dip x, dip z */; streak?: number; snow: number /* bias -1..1 */; dust: number; tree?: [number, number, number] /* height m, density, cell m */; treeC?: string; lava?: number; ice?: number; tint?: string; snowTint?: string; gloss?: number }
export function peakMaterial(l: Look, height: number, nrm: THREE.Texture, mask: THREE.Texture, haze: { value: number }, sh: { m: { value: THREE.Matrix4 }; t: { value: THREE.Texture | null }; on: { value: number } }): THREE.ShaderMaterial {
  const col = (c: string) => ({ value: new THREE.Color(c) });
  return new THREE.ShaderMaterial({ name: 'peak', fog: false, uniforms: { ...peakUniforms, uHaze: haze, uTile: { value: detailTexture() }, uNrm: { value: nrm }, uMsk: { value: mask }, uShM: sh.m, uSh: sh.t, uShOn: sh.on, uH: { value: height }, rA: col(l.a), rB: col(l.b), rC: col(l.c), sTint: col(l.snowTint ?? '#ffffff'), tC: col(l.treeC ?? '#1c2b24'), uS: { value: new THREE.Vector4(l.tile, l.bump, l.snow, l.dust) }, uSt: { value: new THREE.Vector4(...(l.strata ?? [100, 0, 0, 0])) }, uT: { value: new THREE.Vector3(...(l.tree ?? [-1, 0, 20])) }, uX: { value: new THREE.Vector4(l.streak ?? 0, l.lava ?? 0, l.ice ?? 0, l.gloss ?? 0) } },
    vertexShader: 'varying vec3 vL,vW; varying vec2 vU; void main(){ vL=position; vU=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `${AIR_GLSL}
varying vec3 vL,vW; varying vec2 vU; uniform sampler2D uNrm,uMsk; uniform sampler2DShadow uSh; uniform mat4 uShM; uniform mat4 modelMatrix; uniform float uShOn,uH; uniform vec3 rA,rB,rC,sTint,tC,uT; uniform vec4 uS,uSt,uX;
void tri(vec3 p,vec3 w,float s,out vec4 v,out vec3 g){ vec4 a=texture2D(uTile,p.zy*s,-.3),b=texture2D(uTile,p.xz*s,-.3),c=texture2D(uTile,p.xy*s,-.3); v=a*w.x+b*w.y+c*w.z; vec2 A=a.yz*2.-1.,B=b.yz*2.-1.,D=c.yz*2.-1.; g=vec3(B.x*w.y+D.x*w.z,A.y*w.x+D.y*w.z,A.x*w.x+B.y*w.y); }
float shadow(vec3 p,float r){ if(uShOn<.5) return 1.; vec4 q=uShM*vec4(p,1.); if(q.x<.002||q.y<.002||q.x>.998||q.y>.998) return 1.; float e=r/1024.; q.z-=.0012; return .25*(texture(uSh,vec3(q.xy+vec2(e,.4*e),q.z))+texture(uSh,vec3(q.xy+vec2(-.4*e,e),q.z))+texture(uSh,vec3(q.xy+vec2(-e,-.4*e),q.z))+texture(uSh,vec3(q.xy+vec2(.4*e,-e),q.z))); }
void main(){ vec4 tA=texture2D(uNrm,vU,-.4),tB=texture2D(uMsk,vU); vec3 N=normalize(tA.xyz*2.-1.); float cav=tA.w-.5, hf=vL.y/uH; vec3 V=normalize(cameraPosition-vW);
 vec3 w=pow(abs(N),vec3(3.)); w/=w.x+w.y+w.z; vec4 d1,d2; vec3 g1,g2; float s=1./uS.x; tri(vL,w,s,d1,g1); tri(vL.yzx,w.yzx,s*4.7,d2,g2); g2=g2.zxy; vec3 g=g1+g2*.75; g-=N*dot(g,N);
 float steep=1.-N.y;
 // rock
 vec3 Nr=normalize(N-g*uS.y); float lay=0.; vec3 rk=mix(rA,rB,smoothstep(.25,.75,d1.a*.6+d2.r*.55)); 
 if(uSt.y>0.){ float y=(vL.y+vL.x*uSt.z+vL.z*uSt.w+(d1.a-.5)*uSt.x*.5)/uSt.x; float b=texture2D(uTile,vec2(.37,y*.21)).a*.6+texture2D(uTile,vec2(.81,y*.83)).a*.4; lay=smoothstep(.36,.62,b); rk=mix(rk,mix(rC,rk*1.12,lay),uSt.y); }
 if(uX.x>0.){ float f=texture2D(uTile,vec2((vL.x+vL.z*.7)*s*2.1,vL.y*s*.17)).a*.65+texture2D(uTile,vec2((vL.x+vL.z*.7)*s*7.,vL.y*s*.4)).a*.35; rk=mix(rk,rC,uX.x*smoothstep(.52,.72,f)*smoothstep(.45,.8,steep)); rk*=1.+uX.x*.35*smoothstep(.5,.3,f); }
 rk*=(.62+.62*d2.r)*(1.+cav*.8); 
 // snow: settled depth from the sculpt, cut to a crisp edge by the rock's own relief
 float sn=tB.r*1.35+(d1.a-.5)*.5-(d2.r-.45)*.42-cav*.7+uS.z; float fw=max(fwidth(sn)*.6,.035); float cov=smoothstep(.5-fw,.5+fw,sn); float dq=Nr.y+(d2.r-.45)*.9+(d2.a-.5)*.5; float dw=max(fwidth(dq)*.6,.08); float dust=uS.w*smoothstep(.62-dw,.62+dw,dq)*smoothstep(-.35,.2,uS.z+tB.r+.1); cov=max(cov,dust);
 vec3 Ns=normalize(N-(g1*.16+g2*.1)*(.25+steep)); vec3 snC=uSnowC*sTint; vec3 alb=mix(rk,snC,cov); vec3 n=normalize(mix(Nr,Ns,cov));
 float wat=0.; if(uX.z>1.5){ wat=smoothstep(.45,.55,tB.g); } else if(uX.z>0.){ float ic=tB.g*uX.z; vec3 iceC=mix(vec3(.42,.62,.74),vec3(.8,.9,.95),smoothstep(.3,.7,d2.r)); alb=mix(alb,iceC,ic); }
 // conifers below the tree line
 float tr=0.; if(uT.y>0.){ vec2 c=texture2D(uTile,vL.xz/(uT.z*46.)).ra, c2=texture2D(uTile,vL.zx/(uT.z*13.)+.4).ra; c.y=mix(c.y,texture2D(uTile,vL.xz/2300.+.17).a,.5); vec2 tp=vec2(vL.x+vL.z*.12,vL.y*.8+vL.z*.24); float spk=texture2D(uTile,tp/(uT.z*8.),-.8).r*.3+texture2D(uTile,tp/(uT.z*3.1)+.3,-.8).r*.7; float line=uT.x*(.72+.75*c.y); float den=uT.y*smoothstep(0.,uT.x*.45,line-vL.y)*smoothstep(.80,.50,steep)*smoothstep(.12,.75,c.y*.55+c2.y*.6+uT.y*.12-.05); float aw=max(fwidth(spk)*.5,.05); tr=smoothstep(-aw,aw,den*.82-spk)*step(.02,den); alb=mix(alb,tC*(.55+1.1*c2.x),tr*.94); n=normalize(mix(n,vec3(n.x,n.y*.45,n.z)+g2*.7,tr*.7)); }
 vec3 Nw=normalize(mat3(modelMatrix)*n), Nb=normalize(mat3(modelMatrix)*N); float ao=mix(.35,1.,tB.b)*(1.+min(cav,0.)*.7);
 // light
 float nl=dot(Nw,uSunD), nb=dot(Nb,uSunD); float wrap=.10*cov*(1.-tr); float dif=max(0.,(nl+wrap)/(1.+wrap))*smoothstep(-.06,.10,nb); float sh=shadow(vL+N*7.,1.3);
 sh*=mix(1.,smoothstep(-.02,.42,hf+(d1.a-.5)*.12),uLow*.8); vec2 cu=vW.xz*.00032+vec2(uTime*.0016,uTime*.0007); float cl=texture2D(uTile,cu).a; sh*=1.-uCloudy*.7*(1.-uLow*.6)*smoothstep(.5,.68,cl);
 vec3 amb=mix(uGroundC,uSkyC,Nw.y*.5+.5)*ao; vec3 L=uSunC*dif*sh; vec3 c=alb*(L+amb);
 c+=snC*cov*uSunC*sh*.05*pow(max(0.,dot(normalize(uSunD+V),Nw)),24.); c+=uX.w*uSunC*sh*pow(max(0.,dot(normalize(uSunD+V),Nw)),40.)*(1.-cov);
 if(wat>0.){ float rp=texture2D(uTile,vL.xz/210.+uTime*.004).a-.5; float fr=pow(1.-max(0.,V.y),4.); vec3 rf=mix(uHazeC,uAirC,.55); vec3 wc=mix(vec3(.012,.045,.075)*(uSkyC+uSunC*.6)*2.2,rf,.12+.8*fr*(.8+rp*.4)); vec3 hv=normalize(uSunD+V); wc+=uSunC*pow(max(0.,hv.y+rp*.03),900.)*6.; float shelf=smoothstep(.62,.5,tB.g+(d1.a-.5)*.25); c=mix(c,mix(wc,uSnowC*(uSunC*uSunD.y+uSkyC)*.8,shelf*.8),wat); }
 c=air(c,vW,hf);
 if(uX.y>0.){ float lv=tB.g; float t=uTime*.05; float a=texture2D(uTile,vL.xz*.006+vec2(0.,-t)).a,b=texture2D(uTile,vL.xz*.019+vec2(.3,-t*1.7)).r; float crust=smoothstep(.62,.35,a*.6+b*.5); float hot=smoothstep(.25,.75,lv+(b-.5)*.3); vec3 lc=mix(vec3(1.,.10,.012),vec3(1.,.55,.12),smoothstep(.4,1.,hot*(.4+crust))); c=mix(c,lc*(.18+3.4*crust*hot),hot*(1.-.35*hazeAmt(hf))); c+=vec3(1.,.2,.04)*.35*smoothstep(.02,.4,lv)*(1.-hot)*(.4+.6*uWarm)*alb*2.; }
 gl_FragColor=vec4(c,1.); }` });
}
