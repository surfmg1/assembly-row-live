// Page side of the live check: a real AudioContext, the public API, a synthetic run, and a log of long tasks.
import { createAudio } from '../src/audio';
import { SFX } from '../src/audio-sfx';
import type { SfxName } from '../src/ui-types';
const a = createAudio(), W = window as unknown as Record<string, unknown>; let long: number[] = [], total = 0;
const st = window.setTimeout.bind(window); W.setTimeout = (f: () => void, ms?: number) => st(() => { const t = performance.now(); f(); const d = performance.now() - t; total += d; if (d > 8) long.push(Math.round(d)); }, ms);
W.__a = a; W.__stats = () => { const r = { long: long.slice(0, 40), total: Math.round(total), n: long.length }; long = []; total = 0; return r; };
W.__sweep = async () => { const log: string[] = []; let e = 0, eMax = 0, beats = 0, lb = 0, worst = 0; const names = Object.keys(SFX) as SfxName[];
  for (let f = 0; f < 420; f++) { const t = f / 60, air = t % 2 > 1.2, tt = performance.now(); a.ride({ speed: 8 + 14 * Math.min(1, t / 3), edge: Math.sin(t * 2.4), air, grind: t % 5 > 4.2, pipe: t > 4, brake: t % 3 > 2.6 ? 1 : 0, tow: t > 5, paused: false }); a.plow(Math.abs(40 - f / 6)); if (f % 11 === 0) a.sfx(names[(f / 11 | 0) % names.length]); e = a.energy(); const b = a.beat(); worst = Math.max(worst, performance.now() - tt); if (b < lb) beats++; lb = b; eMax = Math.max(eMax, e); await new Promise(r => st(r, 16)); } log.push(`beats ${beats} energyMax ${eMax.toFixed(2)} worst api frame ${worst.toFixed(2)}ms`); return log; };
W.__ready = true;
