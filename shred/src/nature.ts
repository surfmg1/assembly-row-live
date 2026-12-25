// Forests, rock, ice and stranger growth for every mountain. Everything is grown, painted and photographed at run time: no asset files.
// lods[0] near (use inside ~40 m), lods[1] mid (~40-110 m), lods[2] far: a 6 triangle card that turns to the camera by itself.
// Shadows: near and mid cast correct ones with three's default depth material; for lean and wind to match exactly set
// mesh.customDepthMaterial = geometry.userData.depthMaterial when it exists.
import * as THREE from 'three';
import type { NatureSpecies, Quality, TreeKind } from './level-types';
import { atlasShader, bake, Geo, Rng } from './nature-kit';
import { impostorMaterial, plantMaterial, rockMat } from './nature-mat';
import { TREES, type Recipe } from './nature-trees';
import { EXOTIC, rockGeometry, SOLIDS, type Solid } from './nature-rocks';
export { natureUniforms } from './nature-kit';
export { rockGeometry };

/** Nothing is loaded; kept for the shared contract. */
export const natureReady: Promise<void> = Promise.resolve();
/** Suggested switch distances in metres (near to mid, mid to far) by quality; multiply by the instance scale. */
export const NATURE_LOD: Record<Quality, [number, number]> = { high: [36, 105], medium: [22, 70], low: [12, 45] };
export function rockMaterial(a: string, b: string, strata = 0): THREE.Material { const key = a + b + strata; let m = rocks.get(key); if (!m) rocks.set(key, m = rockMat({ a, b, strata })); return m; }
const rocks = new Map<string, THREE.Material>(), cache = new Map<string, NatureSpecies>();

function plant(r: Recipe, q: Quality): NatureSpecies {
  const T = [performance.now()], tk = () => T.push(performance.now()); const k = q === 'high' ? 1 : 0.5, at = r.paint(k); tk(); const tex = at.finish((r.snowFull ?? 9) * k, (r.bumpK ?? 0.55) / Math.sqrt(k)), o = { ...r.look, tex, H: r.H }, P = plantMaterial(o), a = new Geo(), b = new Geo(); r.grow(a, 0, new Rng(r.seed)); r.grow(b, 1, new Rng(r.seed + 1));
  tk(); const F = bake(a, r.H * 1.02, r.R, atlasShader(at), { px: (r.px ?? 256) * (q === 'high' ? 1 : 0.5), frames: r.frames ?? (q === 'high' ? 8 : 4), texel: (r.texel ?? 0.004) / k, glow: r.look.glow ? [1, 1, 1] : undefined }); at.levels.length = 0; tk(); (globalThis as any).__nt = [...((globalThis as any).__nt ?? []), T.slice(1).map((v, i) => Math.round(v - T[i])).join('/')];
  const far = impostorMaterial({ ...o, tex: F.tex, grid: F.geo.userData.grid }), near = q === 'low' ? b : a, G = [near.build(), b.build(), F.geo]; G[0].userData.depthMaterial = G[1].userData.depthMaterial = P.depth;
  return { lods: [{ geometry: G[0], material: P.mat }, { geometry: G[1], material: P.mat }, { geometry: G[2], material: far }], radius: r.radius, height: r.H, sink: r.sink };
}
function solid(s: Solid, q: Quality): NatureSpecies {
  const a = new Geo(), b = new Geo(), m = s.mat(); s.grow(a, 0, new Rng(s.seed)); s.grow(b, 1, new Rng(s.seed)); const F = bake(a, s.H, s.R, s.shade, { px: s.px ?? 128, frames: q === 'high' ? 8 : 4, y0: -0.4, glow: s.glowK ? [1, 1, 1] : undefined });
  const far = impostorMaterial({ tex: F.tex, H: s.H, grid: F.geo.userData.grid, lean: 0, hue: 0, stand: false, thru: s.glowK || s.rough ? new THREE.Color(1.2, 1.2, 1.2) : new THREE.Color(0, 0, 0), glow: s.glowK ? new THREE.Color(1, 1, 1) : undefined, glowK: s.glowK, rough: s.rough });
  return { lods: [{ geometry: (q === 'low' ? b : a).build(), material: m }, { geometry: b.build(), material: m }, { geometry: F.geo, material: far }], radius: s.radius, height: s.H, sink: s.sink };
}
export function species(kind: TreeKind, quality: Quality): NatureSpecies {
  const id = kind + quality; let s = cache.get(id); if (!s) { s = kind in SOLIDS ? solid(SOLIDS[kind as keyof typeof SOLIDS], quality) : plant({ ...TREES, ...EXOTIC }[kind as keyof typeof TREES & keyof typeof EXOTIC] as Recipe, quality); cache.set(id, s); } return s;
}
