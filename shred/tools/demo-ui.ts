// The interface over a painted winter street, with the real economy and a pretend game behind it.
// ?s=menu|locker|packs|opening|hud|results... in shots: __shot(i) walks through SCREENS.
import { createUi } from '../src/ui';
import { createEconomy } from '../src/economy';
import { CATALOG } from '../src/catalog';
import type { HudState, RunResult, UiHost } from '../src/ui-types';
import type { TimeOfDay } from '../src/types';

const cv = document.createElement('canvas'); cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%'; document.body.append(cv);
let time: TimeOfDay = 'dusk', rect: [number, number, number, number] | null = null, view = 'full';
function backdrop() {
  const W = cv.width = innerWidth, H = cv.height = innerHeight, g = cv.getContext('2d')!, sky = g.createLinearGradient(0, 0, 0, H), cols = { dusk: ['#16203f', '#5a4a72', '#e0926a', '#c9b8c4'], bluebird: ['#2f7fcb', '#8cc4ec', '#dff1fb', '#ffffff'], night: ['#05070f', '#0e1730', '#1d2a4a', '#4a5a7a'] }[time];
  cols.forEach((c, i) => sky.addColorStop(i / 4.2, c)); g.fillStyle = sky; g.fillRect(0, 0, W, H); let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 2; k++) for (let i = 0; i < 9; i++) { const w = W * .13, x = k ? W - (i * W * .055) - w * .5 : i * W * .055 - w * .5, h = H * (.62 - i * .045), y = H * .62 - h * .72; g.fillStyle = `hsl(${12 + r() * 14} 34% ${16 + i * 2}%)`; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(255,205,130,.75)'; for (let q = 0; q < 14; q++) if (r() < .55) g.fillRect(x + (q % 3 + .4) * w / 3.4, y + 12 + Math.floor(q / 3) * h * .15, w * .1, h * .07); g.fillStyle = '#e9eef4'; g.fillRect(x - 2, y - 5, w + 4, 6); }
  const sn = g.createLinearGradient(0, H * .5, 0, H); sn.addColorStop(0, '#b9c3d6'); sn.addColorStop(1, '#eef2f7'); g.fillStyle = sn; g.beginPath(); g.moveTo(W * .42, H * .5); g.lineTo(W * .58, H * .5); g.lineTo(W * 1.2, H); g.lineTo(-W * .2, H); g.fill();
  if (rect) { const [x, y, w, h] = rect, cx = (x + w / 2) * W, hh = h * H * .84, by = (y + h * .94) * H; g.fillStyle = 'rgba(30,40,60,.35)'; g.beginPath(); g.ellipse(cx, by, hh * .3, hh * .04, 0, 0, 7); g.fill(); g.fillStyle = '#f2641e'; g.beginPath(); g.roundRect(cx - hh * .12, by - hh * .8, hh * .24, hh * .4, hh * .06); g.fill(); g.fillStyle = '#2c343f'; g.beginPath(); g.roundRect(cx - hh * .1, by - hh * .44, hh * .2, hh * .41, hh * .03); g.fill(); g.fillStyle = '#157a80'; g.beginPath(); g.arc(cx, by - hh * .9, hh * .085, 0, 7); g.fill(); g.fillStyle = '#17191c'; g.beginPath(); g.roundRect(cx - hh * .28, by - hh * .05, hh * .56, hh * .04, 9); g.fill(); }
}
addEventListener('resize', backdrop);
let seed = 11; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const eco = createEconomy(rand, null); let playing: string | null = 't_drift';
eco.state.coins = 9450; eco.state.missions[1].progress = 27; eco.state.missions[2].progress = 2; eco.state.best = { row: { score: 24310, medal: 'silver' }, pipe: { score: 13400, medal: 'bronze' } };
const log: string[] = []; (window as unknown as Record<string, unknown>).__log = log;
const S: HudState = { run: 'row', score: 18420, pending: 2360, mult: 4, comboNames: ['Near miss', 'Rail', 'Backside 540', 'Indy'], comboLeft: .62, speed: 47, time: 41, coins: 63, progress: .46, clean: true, charge: .7, air: 1.4, tension: -1, hint: '' };
const R: RunResult = { run: 'row', score: 47280, time: 74, finished: true, clean: true, falls: 0, bestCombo: 9440, coins: 86, tricks: { 'Backside 540': 2, Indy: 4, Method: 3, Backflip: 1, Rail: 3, 'Near miss': 5, 'Frontside 360': 2 }, maxAir: 2.3, maxSpin: 540, topSpeed: 53, nearMisses: 5, railMetres: 42 };
const host: UiHost = {
  economy: eco, play: run => { log.push('play ' + run); S.run = run; ui.showHud(run); ui.hud(S); }, retry: () => { log.push('retry'); ui.showHud(S.run); ui.hud(S); }, resume: () => { log.push('resume'); ui.showHud(S.run); }, quit: () => { log.push('quit'); ui.showMenu(); }, pause: () => { log.push('pause'); ui.showPause(); },
  stage(v, look, r) { view = v; rect = v === 'hill' ? null : r; log.push('stage ' + view + (look ? ' trial' : '') + ' ' + r.map(x => x.toFixed(2))); backdrop(); }, setTime(t) { time = t; backdrop(); }, setQuality(q) { log.push('q ' + q); }, setVolumes(m, x) { log.push(`vol ${m} ${x}`); },
  playTrack(id) { playing = id; ui.nowPlaying(id); }, nowPlaying: () => playing, skipTrack() { const l = eco.state.playlist; playing = l[(l.indexOf(playing ?? '') + 1) % l.length]; ui.nowPlaying(playing); }, sfx(n) { log.push('sfx ' + n); },
};
const ui = createUi(host); backdrop();
const tab = (n: string) => [...ui.root.querySelectorAll<HTMLElement>('.nav button')].find(b => b.textContent === n)!.click();
const give = (n: number) => { for (let i = 0; i < CATALOG.length && n; i += 3) { const id = CATALOG[i].id; if (!eco.owns(id)) { eco.state.owned.push(id); n--; } } const code = eco.exportCode(); eco.importCode(code); };
give(26);
const W = window as unknown as { __ready: boolean; __shot(i: number): void; ui: typeof ui; eco: typeof eco; S: HudState; R: RunResult; host: UiHost }; W.ui = ui; W.eco = eco; W.S = S; W.R = R; W.host = host;
const SCREENS = [() => ui.showMenu(), () => tab('Locker'), () => tab('Packs'), () => host.play('row'), () => ui.showResults(R, eco.finishRun(R))];
W.__shot = i => SCREENS[i]?.(); ui.showLoading(.4, 'Plowing the hill'); ui.showMenu(); document.fonts.ready.then(() => { W.__ready = true; });
