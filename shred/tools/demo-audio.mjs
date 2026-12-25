// Render music or effects to shots/audio/*.wav through real WebAudio. Usage: node tools/demo-audio.mjs [t_id... | sfx]
import { build } from 'esbuild'; import { chromium } from 'playwright-core'; import { mkdirSync, writeFileSync } from 'node:fs'; import { execSync } from 'node:child_process';
const args = process.argv.slice(2), IDS = ['t_drift', 't_lights', 't_ban', 't_floors', 't_vert', 't_ice', 't_plow', 't_turkey', 't_chair', 't_noreaster', 't_bells', 't_zakim'];
const r = await build({ entryPoints: ['tools/demo-audio.ts'], bundle: true, write: false, format: 'iife', target: 'es2022', logLevel: 'error' }); mkdirSync('shots/audio', { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME || execSync('ls -d /opt/pw-browsers/chromium-*/chrome-linux*/chrome').toString().split('\n')[0], args: ['--no-sandbox'] }), p = await b.newPage();
p.on('pageerror', e => console.log('PAGE', String(e.stack || e).slice(0, 600))); p.on('console', m => { if (m.type() === 'error') console.log(m.text()); });
await p.route('http://x.test/', rt => rt.fulfill({ contentType: 'text/html', body: '<!doctype html><meta charset=utf-8><body></body>' })); await p.goto('http://x.test/'); await p.addScriptTag({ content: r.outputFiles[0].text });
if (args[0] === 'sfx') { for (const n of args[1] ? args.slice(1) : execSync(`node --import tsx -e "import('./src/audio-sfx.ts').then(m=>console.log(Object.keys(m.SFX).join(' ')))"`).toString().trim().split(' ')) { const o = await p.evaluate(n => window.__sfx(n), n); writeFileSync(`shots/audio/sfx-${n}.wav`, Buffer.from(o.wav, 'base64')); } }
else for (const id of args.length ? args : IDS) { const o = await p.evaluate(id => window.__track(id), id); writeFileSync(`shots/audio/${id}.wav`, Buffer.from(o.wav, 'base64')); console.log(id, `len ${o.len.toFixed(2)} bake ${o.bake | 0}ms mix ${o.mix | 0}ms missed ${o.missed}`); }
await b.close();
