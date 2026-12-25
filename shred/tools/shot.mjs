// Bundle an entry and photograph it. Usage: node tools/shot.mjs <entry.ts> <outPrefix> [WxH] [n]
// The entry must set window.__ready = true when it can draw, and define window.__shot(i): render frame i ONCE, synchronously
// (no animation loop: software GL here is slow). The canvas needs preserveDrawingBuffer or to be drawn inside __shot.
import { build } from 'esbuild'; import { chromium } from 'playwright-core'; import { mkdirSync, writeFileSync } from 'node:fs'; import { dirname } from 'node:path';
const [entry, out, size = '1280x720', n = '1'] = process.argv.slice(2); const [w, h] = size.split('x').map(Number);
const r = await build({ entryPoints: [entry], bundle: true, write: false, format: 'iife', target: 'es2022', loader: { '.glb': 'binary', '.bin': 'binary', '.webp': 'dataurl', '.png': 'dataurl', '.jpg': 'dataurl' }, logLevel: 'error' });
mkdirSync(dirname(out) || '.', { recursive: true });
await (await import('./lock.mjs')).lock(); const b = await chromium.launch({ executablePath: process.env.CHROME || (await import('node:child_process')).execSync('ls -d /opt/pw-browsers/chromium-*/chrome-linux*/chrome').toString().split('\n')[0], args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: w, height: h } }); const errs = [];
p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text().slice(0, 600)); }); p.on('pageerror', e => errs.push('PAGE ' + String(e.stack || e).slice(0, 800)));
await p.route('http://x.test/', rt => rt.fulfill({ contentType: 'text/html', body: '<!doctype html><meta charset=utf-8><style>html,body{margin:0;height:100%;overflow:hidden;background:#223}</style><body></body>' }));
await p.goto('http://x.test/'); await p.addScriptTag({ content: r.outputFiles[0].text });
await p.waitForFunction(() => window.__ready, null, { timeout: 180000 }).catch(() => errs.push('never ready'));
for (let i = 0; i < +n; i++) { const t = Date.now(); await p.evaluate(i => window.__shot(i), i); writeFileSync(`${out}${+n > 1 ? '-' + i : ''}.jpg`, await p.screenshot({ type: 'jpeg', quality: 88, timeout: 180000 })); console.log('shot', i, Date.now() - t, 'ms'); }
console.log('js kB', (r.outputFiles[0].text.length / 1024) | 0, 'errors', JSON.stringify([...new Set(errs)].slice(0, 6), null, 1)); await b.close();
