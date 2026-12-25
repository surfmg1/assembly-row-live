// How far down each run you have made it. The save file has no room for this, so it sits beside it in the same browser.
import type { RunId } from './ui-types';
const KEY = 'arshred-way'; export interface Way { pct: number /* 0..1 */; down: boolean; tries: number }
let all: Record<RunId, Way> | null = null;
const load = () => { if (all) return all; all = {}; try { const o: unknown = JSON.parse(localStorage.getItem(KEY) || '{}'); if (o && typeof o === 'object') for (const [k, v] of Object.entries(o as Record<string, Partial<Way>>)) if (v && typeof v.pct === 'number' && Number.isFinite(v.pct)) all[k] = { pct: Math.min(1, Math.max(0, v.pct)), down: !!v.down, tries: Math.max(0, Math.floor(Number(v.tries)) || 0) }; } catch { /* private window: keep it for this visit */ } return all; };
export const way = (id: RunId): Way => load()[id] ?? { pct: 0, down: false, tries: 0 };
/** Remember a run. Returns the best from before, and whether this one went further. */
export function note(id: RunId, pct: number, down: boolean): { before: Way; further: boolean } {
  const before = way(id), p = down ? 1 : Math.min(1, Math.max(0, Number.isFinite(pct) ? pct : 0)); load()[id] = { pct: Math.max(before.pct, p), down: before.down || down, tries: before.tries + 1 };
  try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* see above */ } return { before, further: p > before.pct + .004 };
}
