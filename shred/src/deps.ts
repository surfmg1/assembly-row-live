// The asset libraries, loaded once and handed to every world.
import { createProps, propsReady } from './props'; import { createScenery, sceneryReady } from './scenery'; import { species, natureReady } from './nature'; import { createPeak, peaksReady, setPeakAir } from './peaks'; import { buildJib, jibsReady } from './jibs';
import type { Deps } from './world'; import type { Quality } from './level-types';
export const assetsReady = () => Promise.all([propsReady, sceneryReady, natureReady, peaksReady, jibsReady]);
export const makeDeps = (q: Quality): Deps => ({ props: createProps(q), scenery: createScenery(q), species, peak: createPeak, jib: buildJib }); export { setPeakAir };
