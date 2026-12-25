// The distant giants: one factory for every hero mountain, ridge line, cloud sea, ring and far city.
//   const p = createPeak('matterhorn', quality); p.position.set(x, y, z); p.scale.setScalar(s); scene.add(p)
// The good side faces +z (toward a rider coming down the hill). They ignore scene fog and carry their own air: p.userData.haze.value 0..1.
// Call setPeakAir(air) when the light changes and advance peakUniforms.uTime. The camera's far plane must reach them (about 9000).
import * as THREE from 'three';
import type { Quality } from './level-types';
import { bakePatch, patchesOf } from './peaks-data';
import { peakMaterial, type Look } from './peaks-shader';
import { cardMesh, type Card } from './peaks-fx';
export { peakUniforms, setPeakAir } from './peaks-shader';
export type PeakId = 'minarets' | 'mammothCrest' | 'halfDome' | 'elCapitan' | 'yosemiteFalls' | 'maroonBells' | 'elkRange' | 'yotei' | 'annupuri' | 'matterhorn' | 'monteRosa' | 'k2' | 'broadPeak' | 'trango' | 'nangaParbat' | 'pirPanjal' | 'volcano' | 'glacierCap' | 'sanGorgonio' | 'bearLake' | 'cloudSea' | 'exoSpires' | 'exoMassif' | 'exoRing' | 'ridgeA' | 'ridgeB' | 'ridgeC' | 'foothills' | 'neonCity';
export const PEAK_INFO: Record<PeakId, { height: number; width: number; note: string }> = {
  minarets: { height: 1070, width: 5000, note: '' }, mammothCrest: { height: 420, width: 3600, note: '' }, halfDome: { height: 820, width: 3000, note: '' }, elCapitan: { height: 800, width: 3600, note: '' }, yosemiteFalls: { height: 700, width: 2000, note: '' },
  maroonBells: { height: 900, width: 2800, note: '' }, elkRange: { height: 620, width: 4800, note: '' }, yotei: { height: 870, width: 5200, note: '' }, annupuri: { height: 480, width: 3400, note: '' }, matterhorn: { height: 1315, width: 3360, note: '' }, monteRosa: { height: 850, width: 5000, note: '' },
  k2: { height: 1500, width: 3700, note: '' }, broadPeak: { height: 1250, width: 4200, note: '' }, trango: { height: 1200, width: 2600, note: '' }, nangaParbat: { height: 1400, width: 5600, note: '' }, pirPanjal: { height: 620, width: 5200, note: '' }, volcano: { height: 420, width: 3400, note: '' }, glacierCap: { height: 360, width: 5000, note: '' },
  sanGorgonio: { height: 560, width: 4600, note: '' }, bearLake: { height: 300, width: 5000, note: '' }, cloudSea: { height: 60, width: 9000, note: '' }, exoSpires: { height: 1500, width: 3200, note: '' }, exoMassif: { height: 1300, width: 4200, note: '' }, exoRing: { height: 5200, width: 14000, note: '' },
  ridgeA: { height: 420, width: 5000, note: '' }, ridgeB: { height: 480, width: 5000, note: '' }, ridgeC: { height: 380, width: 5000, note: '' }, foothills: { height: 180, width: 5000, note: '' }, neonCity: { height: 620, width: 4200, note: '' },
};
interface Def { looks: Look[] /* one per patch, last repeats */; tris: number; haze: number; cards?: Card[] }
const GRANITE: Look = { a: '#a39a8d', b: '#7c766e', c: '#4a4643', tile: 260, bump: 0.75, streak: 0.5, snow: 0.02, dust: 0.55 }, SIERRA: Look = { a: '#6a625b', b: '#45423f', c: '#8b7a68', tile: 300, bump: 1.1, snow: 0.04, dust: 0.75, treeC: '#1d2c24' };
const DEFS: Partial<Record<PeakId, Def>> = {
  matterhorn: { tris: 40000, haze: 0.24, looks: [{ a: '#6b625a', b: '#3f3c3d', c: '#8a7460', tile: 330, bump: 1.1, strata: [46, 0.35, -0.16, 0.22], snow: 0, dust: 0.8 }], cards: [{ k: 1, at: [20, 1300, -30], w: 1500, h: 420, d: 0.9 }, { k: 0, at: [-500, 330, 620], w: 1700, h: 330, d: 0.7 }, { k: 0, at: [900, 420, -300], w: 1500, h: 420, d: 0.8 }] },
  halfDome: { tris: 32000, haze: 0.22, looks: [{ ...GRANITE, tree: [330, 0.8, 11] }, GRANITE], cards: [{ k: 0, at: [-450, 170, 480], w: 1500, h: 230, d: 0.8 }, { k: 0, at: [800, 330, -500], w: 1500, h: 300, d: 0.8 }] },
  minarets: { tris: 44000, haze: 0.24, looks: [{ ...SIERRA, tree: [270, 0.75, 12] }], cards: [{ k: 1, at: [735, 1050, -300], w: 1500, h: 400, d: 0.9 }, { k: 0, at: [1500, 640, -160], w: 1500, h: 520, d: 0.95 }, { k: 0, at: [-1200, 380, 120], w: 1700, h: 260, d: 0.6 }] },
  k2: { tris: 42000, haze: 0.25, looks: [{ a: '#6d5f52', b: '#3d3835', c: '#8f7b63', tile: 330, bump: 1.15, strata: [52, 0.4, 0.12, 0.1], snow: 0.02, dust: 0.8 }], cards: [{ k: 1, at: [20, 1480, -20], w: 1900, h: 520, d: 1 }, { k: 0, at: [-900, 420, 560], w: 2000, h: 420, d: 0.75 }, { k: 0, at: [1100, 620, 260], w: 1500, h: 380, d: 0.7 }] },
  elCapitan: { tris: 32000, haze: 0.22, looks: [{ ...GRANITE, tree: [420, 0.85, 11] }, { ...GRANITE, a: '#b0a596', b: '#8a8175', streak: 0.45 }], cards: [{ k: 0, at: [-600, 190, 480], w: 1800, h: 240, d: 0.8 }, { k: 0, at: [900, 420, -100], w: 1300, h: 300, d: 0.7 }] },
  yotei: { tris: 26000, haze: 0.28, looks: [{ a: '#5f5c5e', b: '#45444a', c: '#6d6660', tile: 380, bump: 0.7, snow: 0.35, dust: 0.9, tree: [330, 0.6, 12], treeC: '#39403f' }], cards: [{ k: 0, at: [150, 800, 60], w: 1500, h: 260, d: 0.8 }, { k: 0, at: [-900, 260, 700], w: 2400, h: 260, d: 0.8 }] },
  nangaParbat: { tris: 40000, haze: 0.3, looks: [{ a: '#6f655b', b: '#443f3d', c: '#86745f', tile: 340, bump: 1, snow: 0.06, dust: 0.8 }], cards: [{ k: 1, at: [30, 1385, -330], w: 1900, h: 480, d: 0.8 }, { k: 0, at: [-1300, 420, 520], w: 2400, h: 360, d: 0.8 }, { k: 0, at: [1500, 520, 200], w: 2200, h: 420, d: 0.8 }] },
  maroonBells: { tris: 38000, haze: 0.22, looks: [{ a: '#7a4a40', b: '#4d2f2c', c: '#96665a', tile: 300, bump: 0.95, strata: [30, 0.6, 0.06, 0.1], snow: 0, dust: 0.75, tree: [230, 0.7, 11], treeC: '#26332a' }], cards: [{ k: 0, at: [-900, 420, 60], w: 1600, h: 260, d: 0.6 }] },
  volcano: { tris: 36000, haze: 0.16, looks: [{ a: '#2b282a', b: '#17161a', c: '#3b2622', tile: 180, bump: 1.2, snow: -0.05, dust: 0.25, lava: 1 }], cards: [{ k: 2, at: [120, 420, -300], w: 2100, h: 1900, d: 0.95 }, { k: 2, at: [-420, 300, -340], w: 1300, h: 1300, d: 0.6 }, { k: 3, at: [170, 470, -262], w: 330, h: 420, d: 1.1 }, { k: 3, at: [-90, 420, -258], w: 250, h: 300, d: 1 }, { k: 3, at: [390, 370, -258], w: 220, h: 230, d: 0.9 }, { k: 3, at: [-330, 360, -258], w: 170, h: 160, d: 0.8 }, { k: 4, at: [300, 60, 1000], w: 500, h: 420, d: 0.6 }] },
  exoSpires: { tris: 44000, haze: 0.2, looks: [{ a: '#a2654a', b: '#6d3f3a', c: '#d79a6a', tile: 240, bump: 0.9, strata: [58, 0.4, 0.05, 0.1], snow: -0.1, dust: 0.5, snowTint: '#f4dccf' }, { a: '#9a5f4c', b: '#54333a', c: '#e0a878', tile: 210, bump: 0.8, strata: [58, 0.8, 0.22, 0], streak: 0.15, snow: 0.05, dust: 0.45, snowTint: '#f4e4e0' }], cards: [{ k: 0, at: [-300, 210, 300], w: 2200, h: 260, d: 0.8 }, { k: 0, at: [500, 760, -300], w: 1500, h: 260, d: 0.6 }] },
  exoMassif: { tris: 42000, haze: 0.24, looks: [{ a: '#8d5a58', b: '#5b3a45', c: '#c98a6a', tile: 260, bump: 0.9, strata: [50, 0.4, 0.05, 0.1], snow: -0.05, dust: 0.5, snowTint: '#f4dccf' }, { a: '#85535a', b: '#472f42', c: '#cf8f72', tile: 280, bump: 0.9, strata: [66, 0.75, -0.6, 0.24], snow: 0.05, dust: 0.5, snowTint: '#f0e6ee' }], cards: [{ k: 1, at: [1000, 1150, -260], w: 1600, h: 420, d: 0.7 }, { k: 0, at: [-200, 220, 560], w: 2400, h: 300, d: 0.8 }] },
  trango: { tris: 46000, haze: 0.22, looks: [{ a: '#7f7063', b: '#544a44', c: '#6b5a4c', tile: 260, bump: 1, snow: 0.04, dust: 0.7 }, { a: '#b48e6c', b: '#7f6552', c: '#5b4a40', tile: 230, bump: 0.85, streak: 0.5, snow: 0, dust: 0.45 }], cards: [{ k: 1, at: [318, 1200, -140], w: 1000, h: 280, d: 0.7 }, { k: 0, at: [-100, 330, 200], w: 2300, h: 330, d: 0.8 }, { k: 0, at: [0, 620, -420], w: 2600, h: 460, d: 0.8 }] },
  broadPeak: { tris: 38000, haze: 0.26, looks: [{ a: '#675c52', b: '#3f3b3a', c: '#8a765f', tile: 330, bump: 1.05, strata: [54, 0.3, -0.12, 0.1], snow: 0.04, dust: 0.8 }], cards: [{ k: 1, at: [680, 1235, -300], w: 1500, h: 400, d: 0.8 }, { k: 0, at: [-900, 460, 420], w: 1900, h: 340, d: 0.8 }] },
  yosemiteFalls: { tris: 32000, haze: 0.16, looks: [{ ...GRANITE, tree: [330, 0.9, 10] }, { ...GRANITE, streak: 0.7, ice: 1 }], cards: [{ k: 0, at: [-10, 235, 60], w: 700, h: 190, d: 0.7 }, { k: 0, at: [700, 180, 300], w: 1200, h: 170, d: 0.6 }] },
  elkRange: { tris: 30000, haze: 0.34, looks: [{ a: '#74524a', b: '#4b3a38', c: '#8f7060', tile: 300, bump: 1, strata: [40, 0.35, 0.05, 0.08], snow: 0.02, dust: 0.75, tree: [250, 0.75, 12], treeC: '#26332a' }] },
  annupuri: { tris: 22000, haze: 0.28, looks: [{ a: '#5f5c5e', b: '#45444a', c: '#6d6660', tile: 380, bump: 0.6, snow: 0.35, dust: 0.9, tree: [330, 0.5, 9], treeC: '#474a4c' }] },
  monteRosa: { tris: 36000, haze: 0.28, looks: [{ a: '#6a625c', b: '#434041', c: '#83715f', tile: 330, bump: 1, snow: 0.08, dust: 0.85 }], cards: [{ k: 0, at: [600, 360, 420], w: 2400, h: 300, d: 0.8 }] },
  pirPanjal: { tris: 30000, haze: 0.32, looks: [{ ...SIERRA, snow: 0.1, tree: [230, 0.85, 12], treeC: '#1f3026' }], cards: [{ k: 0, at: [-800, 210, 500], w: 2600, h: 220, d: 0.7 }] },
  glacierCap: { tris: 34000, haze: 0.28, looks: [{ a: '#3a3739', b: '#232226', c: '#4d4540', tile: 260, bump: 1.1, strata: [34, 0.4, 0, 0.05], snow: 0.02, dust: 0.6, ice: 0.75 }], cards: [{ k: 0, at: [500, 330, -300], w: 3000, h: 260, d: 0.7 }] },
  sanGorgonio: { tris: 26000, haze: 0.36, looks: [{ a: '#8f8375', b: '#6b6156', c: '#9c8d7a', tile: 340, bump: 0.7, snow: 0.02, dust: 0.6, tree: [400, 0.85, 13], treeC: '#24342a' }] },
  mammothCrest: { tris: 28000, haze: 0.24, looks: [{ ...SIERRA, tree: [170, 0.85, 11] }] },
  bearLake: { tris: 30000, haze: 0.2, looks: [{ a: '#857867', b: '#62584c', c: '#94836e', tile: 300, bump: 0.7, snow: -0.05, dust: 0.5, tree: [420, 0.95, 11], treeC: '#22342a', ice: 2 }] },
  ridgeA: { tris: 26000, haze: 0.4, looks: [{ ...SIERRA, tree: [150, 0.8, 11] }] },
  ridgeB: { tris: 24000, haze: 0.4, looks: [{ ...SIERRA, snow: 0.12, tree: [190, 0.75, 11] }] },
  ridgeC: { tris: 22000, haze: 0.4, looks: [{ ...SIERRA, tree: [330, 0.9, 11] }] },
  foothills: { tris: 18000, haze: 0.36, looks: [{ ...SIERRA, tree: [260, 1, 10] }] },
};
export const peaksReady: Promise<void> = Promise.resolve();

// ---------- self shadow: one depth picture from the sun per mountain, redrawn only when the sun moves ----------
const SH = 1024; let depthMat: THREE.ShaderMaterial | null = null; const inv = new THREE.Matrix4(), sd = new THREE.Vector3(), look = new THREE.Matrix4(), up = new THREE.Vector3(0, 1, 0), cc = new THREE.Color(), bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
class SunDepth {
  m = { value: new THREE.Matrix4() }; t: { value: THREE.Texture | null } = { value: null }; on = { value: 0 }; private rt: THREE.WebGLRenderTarget | null = null; private last = new THREE.Vector3(9, 9, 9); private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private sc = new THREE.Scene(); private busy = false; private ball: THREE.Sphere;
  constructor(geos: THREE.BufferGeometry[], private sun: { value: THREE.Vector3 }) { depthMat ??= new THREE.ShaderMaterial({ side: THREE.DoubleSide, colorWrite: false, vertexShader: 'void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'void main(){ gl_FragColor=vec4(1.); }' }); const b = new THREE.Box3(); for (const g of geos) { const m = new THREE.Mesh(g, depthMat); m.frustumCulled = false; this.sc.add(m); b.union(g.boundingBox!); } this.ball = b.getBoundingSphere(new THREE.Sphere()); }
  update(gl: THREE.WebGLRenderer, o: THREE.Object3D) {
    if (this.busy) return; sd.copy(this.sun.value).transformDirection(inv.copy(o.matrixWorld).invert()); if (sd.distanceToSquared(this.last) < 4e-6) return; this.last.copy(sd); this.busy = true;
    if (!this.rt) { const d = new THREE.DepthTexture(SH, SH, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; this.rt = new THREE.WebGLRenderTarget(SH, SH, { depthTexture: d, generateMipmaps: false }); this.t.value = d; }
    const r = this.ball.radius, c = this.cam; c.left = c.bottom = -r; c.right = c.top = r; c.near = 0; c.far = r * 2.02; c.position.copy(this.ball.center).addScaledVector(sd, r * 1.01); c.quaternion.setFromRotationMatrix(look.lookAt(c.position, this.ball.center, Math.abs(sd.y) > 0.98 ? inv.identity() && new THREE.Vector3(0, 0, 1) : up)); c.updateProjectionMatrix(); c.updateMatrixWorld();
    const old = gl.getRenderTarget(), oa = gl.shadowMap.autoUpdate, ac = gl.autoClear; gl.shadowMap.autoUpdate = false; gl.autoClear = true; gl.getClearColor(cc); gl.setRenderTarget(this.rt); gl.clear(); gl.render(this.sc, c); gl.setRenderTarget(old); gl.shadowMap.autoUpdate = oa; gl.autoClear = ac;
    this.m.value.copy(bias).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse); this.on.value = 1; this.busy = false;
  }
  dispose() { this.rt?.dispose(); this.rt?.depthTexture?.dispose(); }
}
import { peakUniforms } from './peaks-shader';
export function createPeak(id: PeakId, quality: Quality): THREE.Object3D {
  const info = PEAK_INFO[id], def = DEFS[id], o = new THREE.Group(); o.name = 'peak:' + id; const haze = { value: def?.haze ?? 0.35 }; o.userData.haze = haze;
  if (!def) { const g = new THREE.ConeGeometry(0.5, 1, 7, 6); g.translate(0, 0.5, 0); g.scale(info.width, info.height, info.width * 0.5); const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: 0xb8c4d8, flatShading: true, fog: false })); m.frustumCulled = false; o.add(m); return o; }
  const ps = patchesOf(id), tot = ps.reduce((a, p) => a + (p.n > 300 ? 3 : 1), 0), bud = def.tris * (quality === 'high' ? 1 : quality === 'medium' ? 0.42 : 0.2); let tris = 0;
  const bk = ps.map(p => bakePatch(p, bud * (p.n > 300 ? 3 : 1) / tot)), sh = new SunDepth(bk.map(b => b.geometry), peakUniforms.uSunD);
  bk.forEach((b, i) => { const m = new THREE.Mesh(b.geometry, peakMaterial(def.looks[Math.min(i, def.looks.length - 1)], info.height, b.nrm, b.mask, haze, sh)); m.name = id + i; if (!i) { m.onBeforeRender = gl => sh.update(gl as THREE.WebGLRenderer, m); b.geometry.addEventListener('dispose', () => sh.dispose()); } o.add(m); tris += b.tris; });
  if (def.cards && quality !== 'low') o.add(cardMesh(def.cards, info.height, haze)); o.userData.tris = tris; return o;
}
