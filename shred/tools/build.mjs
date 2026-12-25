import { build } from 'esbuild'; import { fontCss } from './fonts.mjs'; import { writeFileSync, mkdirSync } from 'node:fs';
const r = await build({ entryPoints: ['src/main.ts'], bundle: true, write: false, minify: true, format: 'iife', target: 'es2022', legalComments: 'none', charset: 'utf8', loader: { '.glb': 'binary', '.bin': 'binary' }, logLevel: 'warning' });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,viewport-fit=cover"><title>Assembly Row Shred</title>
<meta name="claude:search" content="Snowboarding game down a snowed-in Assembly Row in Somerville: street runs, half pipe, frozen Mystic River, tricks, coins and gear packs.">
<meta name="description" content="Urban snowboarding down a snowed-in Assembly Row."><meta name="theme-color" content="#0b1a45">
${fontCss()}
<style>html,body{margin:0;height:100%;overflow:hidden;background:#0b1430;color:#fff;overscroll-behavior:none;touch-action:none;-webkit-user-select:none;user-select:none}#view{position:fixed;inset:0;display:block}</style></head>
<body><noscript>This game needs JavaScript.</noscript>
<!-- Three.js (MIT). Map data © OpenStreetMap contributors, ODbL. -->
<script>${js}</script></body></html>`;
mkdirSync('dist', { recursive: true }); writeFileSync('dist/index.html', html); console.log('dist/index.html', (html.length / 1024) | 0, 'kB');
