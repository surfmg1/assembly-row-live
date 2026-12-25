// Bakes every clip under node, checks the score adds up, and writes channel gains. Usage: node --import tsx tools/demo-audio-calibrate.mjs [trackId...]
import { readFileSync, writeFileSync } from 'node:fs';
const { Baker, TRACKS } = await import('../src/music.ts'); const { loudness } = await import('../src/audio-dsp.ts'); const { problems } = await import('../src/audio-kit.ts'); const { GAINS } = await import('../src/audio-gains.ts');
const only = process.argv.slice(2), sr = 48000;
for (const id of only.length ? only : Object.keys(TRACKS)) {
  const tr = TRACKS[id], b = new Baker(tr, sr), t0 = performance.now(); b.ready(1); let worst = 0; while (!b.done) { const a = performance.now(); b.work(1e-9); worst = Math.max(worst, performance.now() - a); } const ms = performance.now() - t0;
  let bytes = 0, bad = 0; const by = {}; for (const [n, c] of b.clips) { for (const x of c) { bytes += x.length * 4; for (let i = 0; i < x.length; i += 7) if (!Number.isFinite(x[i])) bad++; } const k = tr.clips[n].ch; (by[k] ??= []).push([n, loudness(c, b.rate(n))]); }
  const old = GAINS[id] ?? { m: 1, ch: {} }, ch = {}; for (const k in tr.ch) { const l = by[k]; if (!l) { console.log(id, 'channel unused', k); continue; } const p = 10 * Math.log10(l.reduce((s, x) => s + 10 ** (x[1] / 10), 0) / l.length); ch[k] = +(10 ** ((tr.ch[k].lv - p) / 20)).toFixed(4); }
  GAINS[id] = { m: old.m, ch }; const unused = Object.keys(tr.clips).filter(n => !b.clips.has(n));
  console.log(id.padEnd(12), `len ${b.plan.len.toFixed(1)}s bake ${ms | 0}ms worst step ${worst.toFixed(1)}ms ${(bytes / 1e6).toFixed(0)}MB`, bad ? 'NaN ' + bad : '', unused.length ? 'unused ' + unused : '', '\n   ', Object.entries(by).map(([k, l]) => k + '[' + l.map(x => x[0] + ' ' + x[1].toFixed(0)).join(' ') + ']').join(' '));
}
if (problems.length) console.log('PROBLEMS', problems);
writeFileSync('src/audio-gains.ts', `// Written by tools/demo-audio-calibrate.mjs: channel gains that hit each track's stem targets, and the master trim to -14 LUFS.\nexport const GAINS: Record<string, { m: number; ch: Record<string, number> }> = ${JSON.stringify(GAINS, null, 1).replace(/\n {2,}/g, ' ').replace(/ \}/g, ' }')};\n`);
