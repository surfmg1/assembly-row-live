// Creative park features. JIBS gives sizes for placing them; buildJib lays one into the world through the Kit.
// x, z is where the rider meets the feature; everything extends downhill from there along yaw. Heights follow the hill between x,z and its far end.
import type { Kit, Opt } from './level-types';
import { J, type JibInfo } from './jibs-base';
import { RAILS } from './jibs-rails'; import { SNOW } from './jibs-snow'; import { BUILT } from './jibs-build';
const ALL = { ...BUILT, ...RAILS, ...SNOW };
export type JibKind = keyof typeof ALL;
export type { JibInfo } from './jibs-base';
export { jibHooks, NOTES, type JibHooks } from './jibs-base';
export { jibUniforms, setJibSnow } from './jibs-mesh';
/** name; len and w of the feature itself; clear: run-in metres to keep open before it; run: landing metres to keep open after it. */
export const JIBS: Record<JibKind, JibInfo> = ALL;
export const jibsReady: Promise<void> = Promise.resolve(); // all made in code: nothing to load
export function buildJib(kind: JibKind, k: Kit, x: number, z: number, o: Opt = {}): void { const d = ALL[kind], j = new J(k, d, x, z, o, kind); d.build(j); j.done(); }
