// All menus, the in-run display and the touch controls. Builds DOM over the canvas; the 3D world stays visible behind it.
import type { Look } from './types';
import type { HudState, RunId, RunResult, RunReward, TouchState, Ui, UiHost } from './ui-types';
import { LEVELS } from './ui-types';
import { sheet } from './ui.css';
import { getItem } from './catalog';
import { coin, fill, fmt, h } from './ui-dom';
import { forgetWraps } from './ui-art';
import { focusables, moveFocus, padNav, type Dir, type Extra } from './ui-nav';
import { glyph, hints, setPadKind, type Hint } from './ui-glyph';
import { ridePage } from './ui-ride';
import { audioFiles, musicPage } from './ui-music';
import { settingsPage } from './ui-settings';
import { createHud } from './ui-hud';
import { createTouch } from './ui-touch';
import { lockerPage } from './ui-locker';
import { createOpening, packsPage } from './ui-packs';
import { createLoading, createPause, createResults } from './ui-results';
import { missionsPage } from './ui-tabs';
import type { Ctx, Page, Tab, View } from './ui-kit';

const FONTS = 'https://fonts.googleapis.com/css2?family=Overpass:wght@400;600;800&family=Sofia+Sans+Extra+Condensed:ital,wght@0,700;0,800;0,900;1,900&display=swap';
const TABS: [Tab, string][] = [['ride', 'Ride'], ['locker', 'Locker'], ['packs', 'Packs'], ['missions', 'Missions'], ['music', 'Music'], ['settings', 'Settings']];
type Screen = 'none' | 'loading' | 'menu' | 'hud' | 'pause' | 'results';

export function createUi(host: UiHost): Ui {
  document.head.append(h('style', { 'data-ui': '' }, sheet()));
  if (!document.querySelector('style[data-fonts], link[href*="fonts.googleapis.com"]')) document.head.append(h('link', { rel: 'stylesheet', href: FONTS }));
  const eco = host.economy, state: TouchState = { x: 0, y: 0, jump: false, grab: false, active: false }, touch = createTouch(state);
  let screen: Screen = 'none', tab: Tab = 'ride', run: RunId = LEVELS[0].runs[0].id, since = 0;

  // ---- stage: tell the game which part of the screen is clear
  let want: { view: View; look: Look | null } | null = null, asked = 0;
  const sendStage = () => { asked = 0; if (!want) return; const e = (screen === 'results' ? results.el : menu).querySelector<HTMLElement>('.stage'); if (!e || screen === 'hud' || screen === 'pause') return; const r = e.getBoundingClientRect(), W = innerWidth || 1, H = innerHeight || 1, f = (v: number) => Math.min(1, Math.max(0, v)); if (r.width < 4 || r.height < 4) return; host.stage(want.view, want.look, [f(r.left / W), f(r.top / H), f(r.width / W), f(r.height / H)]); };
  const stage = (view: View, look: Look | null) => { want = { view, look }; if (!asked) asked = requestAnimationFrame(sendStage); };

  // ---- menu
  const purse = h('b', null, fmt(eco.state.coins)), purseBox = h('div', { class: 'purse', role: 'status', 'aria-label': 'Coins' }, coin(), purse), stageEl = h('div', { class: 'stage' });
  const nav = h('div', { class: 'nav', role: 'tablist', 'aria-label': 'Menu' }), menu = h('main', { class: 'menu', hidden: true });
  const nb = h('span'), notes = h('div', { class: 'notice', role: 'status' }, glyph('ps'), nb); let nt = 0;
  const notice = (text: string, pad = false, ms = 4200) => { nb.textContent = text; notes.classList.toggle('is-pad', pad); notes.classList.add('on'); clearTimeout(nt); nt = window.setTimeout(() => notes.classList.remove('on'), ms); };
  const ctx: Ctx = { host, stage, go, notice, openPack: id => { if (opening.start(id)) menu.inert = true; } };
  const pages = { ride: ridePage(ctx), locker: lockerPage(ctx), packs: packsPage(ctx), missions: missionsPage(ctx), music: musicPage(ctx), settings: settingsPage(ctx, () => touch.wanted() ? 'touch' : 'keys') };
  const opening = createOpening(ctx, () => { menu.inert = false; pages.packs.refresh?.(); (menu.querySelector<HTMLElement>('.tk-stub:not([disabled])') ?? menu.querySelector<HTMLElement>('.pk[aria-checked="true"]'))?.focus({ preventScroll: true }); });
  const hintbar = h('div', { class: 'hintbar' });
  const newDot = h('i', { class: 'newdot', hidden: true }), giftDot = h('i', { class: 'newdot', hidden: true });
  const tabBtns = TABS.map(([id, name]) => { const b = h('button', { type: 'button', role: 'tab', onclick: () => { if (tab !== id) host.sfx('click'); go(id); } }, h('span', null, name), id === 'locker' ? newDot : id === 'packs' ? giftDot : null); nav.append(b); return b; });
  const navBox = h('div', { class: 'navbox' }, glyph('l1', true), nav, glyph('r1', true));
  menu.append(navBox, pages.ride.mark, purseBox, stageEl, hintbar);
  function dots() { newDot.hidden = eco.state.owned.every(id => eco.state.seen.includes(id) || getItem(id)?.slot === 'track'); giftDot.hidden = !eco.freePackReady(); }
  function go(t: Tab, focus = false) {
    const old = pages[tab] as Page, p = pages[t] as Page; if (old !== p) old.hide?.(); tab = t; menu.dataset.tab = t; tabBtns.forEach((b, i) => b.setAttribute('aria-selected', String(TABS[i][0] === t)));
    for (const e of [...menu.querySelectorAll('.pg,.pg-travel,.tk,.hero')]) if (e !== p.body && e !== p.dock && e !== p.hero) e.remove();
    if (!p.body.isConnected) menu.insertBefore(p.body, purseBox); if (p.dock && !p.dock.isConnected) menu.append(p.dock); if (p.hero && !p.hero.isConnected) stageEl.append(p.hero);
    p.show?.(); dots(); fill(hintbar, hints(hintsFor(t))); if (focus) (t === 'ride' ? menu.querySelector<HTMLElement>('.in-ride') : tabBtns[TABS.findIndex(x => x[0] === t)])?.focus({ preventScroll: true });
    tabBtns[TABS.findIndex(x => x[0] === t)].scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  function hintsFor(t: Tab): Hint[] {
    const back: Hint = { b: 'circle', k: 'Esc', t: 'Back' };
    return t === 'ride' ? [{ b: 'cross', k: 'Enter', t: 'Ride' }, { b: 'dlr', k: '← →', t: 'Places' }, { b: 'square', k: 'X', t: 'Time of day' }, { b: 'triangle', k: 'T', t: 'Surprise me' }] : t === 'locker' ? [{ b: 'cross', k: 'Enter', t: 'Wear' }, { b: 'triangle', k: 'T', t: 'Try on' }, { b: 'square', k: 'X', t: 'Next gear' }, back]
      : t === 'packs' ? [{ b: 'cross', k: 'Enter', t: 'Choose' }, { b: 'square', k: 'X', t: 'Open pack' }, back] : t === 'music' ? [{ b: 'cross', k: 'Enter', t: 'Play' }, { b: 'square', k: 'X', t: 'Next song' }, { b: 'triangle', k: 'T', t: 'Shuffle' }, back] : t === 'settings' ? [{ b: 'cross', k: 'Enter', t: 'Choose' }, { b: 'rs', t: 'Scroll' }, back] : [back];
  }
  let shown = eco.state.coins, roll = 0;
  const money = () => { cancelAnimationFrame(roll); const a = shown, b = eco.state.coins, t0 = performance.now(); if (a === b) return; const step = (t: number) => { const k = Math.min(1, Math.max(0, (t - t0) / 450)); shown = Math.round(a + (b - a) * k); purse.textContent = fmt(shown); if (k < 1) roll = requestAnimationFrame(step); }; roll = requestAnimationFrame(step); };
  eco.onChange(() => { money(); if (screen === 'menu') { (pages[tab] as Page).refresh?.(); dots(); } });

  // ---- the other screens
  const hud = createHud(() => host.pause()), pause = createPause(ctx, touch.wanted), loading = createLoading(), results = createResults(ctx, () => host.quit());
  const root = h('div', { class: 'asu', lang: 'en' }, hud.el, touch.el, hud.calls, hud.toast, menu, results.el, pause.el, opening.el, loading.el, h('div', { class: 'dropper' }, h('b', null, 'Drop your songs')), notes);
  document.body.append(root);
  touch.onUse(() => root.classList.add('has-touch')); if (touch.wanted()) root.classList.add('has-touch');

  function show(s: Screen) {
    screen = s; since = performance.now(); root.dataset.screen = s; menu.hidden = s !== 'menu'; if (s !== 'menu') (pages[tab] as Page).hide?.(); pause.el.hidden = s !== 'pause'; loading.el.hidden = s !== 'loading'; if (s !== 'results') results.hide(); if (s !== 'menu' && opening.isOpen()) opening.close(); menu.inert = false;
    touch.release(); if (s !== 'loading') loading.drop(); if (s === 'hud') { (document.activeElement as HTMLElement | null)?.blur?.(); pad.stop(); } else pad.start();
  }
  const top = (): HTMLElement | null => opening.isOpen() ? opening.el : screen === 'menu' ? menu : screen === 'pause' ? pause.el : screen === 'results' ? results.el : null;
  const step = (d: number) => { if (screen === 'menu' && !opening.isOpen()) { host.sfx('click'); go(TABS[(TABS.findIndex(x => x[0] === tab) + d + TABS.length) % TABS.length][0], true); } };
  const back = () => { if (opening.isOpen()) opening.back(); else if (screen === 'pause') host.resume(); else if (screen === 'results') host.quit(); else if (screen === 'menu' && tab !== 'ride') { host.sfx('back'); go('ride', true); } };
  const steer = (d: Dir) => { const r = top(); if (!r) return; if (r === menu && tab === 'ride' && pages.ride.steer(d)) return; moveFocus(r, d); };
  const extra = (b: Extra) => {
    if (opening.isOpen()) { if (b === 'triangle') opening.all(); return; }
    if (screen === 'pause') { if (b === 'square') host.retry(); else host.skipTrack(); return; }
    if (screen === 'results') { if (b === 'square' && results.el.querySelector('.rs-act .btn:nth-child(3)') && performance.now() - since > 350) host.play(results.next()); return; }
    if (screen !== 'menu') return;
    if (tab === 'ride') b === 'triangle' ? pages.ride.surprise() : pages.ride.nextTime(); else if (tab === 'locker') b === 'triangle' ? pages.locker.preview() : pages.locker.nextSlot(); else if (tab === 'packs') { if (b === 'square') menu.querySelector<HTMLElement>('.tk-stub:not([disabled])')?.click(); } else if (tab === 'music') { if (b === 'square') menu.querySelector<HTMLElement>('.tk-stub')?.click(); else menu.querySelector<HTMLElement>('.pg-top .sw')?.click(); }
  };
  const press = (e: HTMLElement) => { const why = e.dataset.mouse; if (why) { host.sfx('back'); notice(why, false, 5200); return; } e.click(); };
  const pad = padNav({ root: top, back, start: () => { if (screen === 'pause') host.resume(); }, tab: step, extra, steer, press, used: () => root.classList.add('by-key') });
  // ---- controller comes and goes
  let padOn = false; const watchPad = (quiet = false) => { const on = host.pad.connected(); if (on) setPadKind(host.pad.kind()); if (on === padOn) return; padOn = on; root.classList.toggle('has-pad', on); if (!quiet || on) { notice(on ? (host.pad.kind() === 'ps' ? 'PlayStation controller connected' : 'Controller connected') : 'Controller disconnected', true); if (on) root.classList.add('by-key'); } if (screen === 'pause') pause.show(run); };
  addEventListener('gamepadconnected', () => watchPad()); addEventListener('gamepaddisconnected', () => setTimeout(watchPad, 0)); setInterval(watchPad, 700); watchPad(true);
  // ---- songs dropped anywhere on the menus
  let over = 0; const carries = (e: DragEvent) => !!e.dataTransfer && [...e.dataTransfer.types].includes('Files');
  addEventListener('dragenter', e => { if (!carries(e)) return; e.preventDefault(); over++; if (screen === 'menu') root.classList.add('dropping'); }); addEventListener('dragleave', e => { if (carries(e) && --over <= 0) { over = 0; root.classList.remove('dropping'); } });
  addEventListener('dragover', e => { if (carries(e)) { e.preventDefault(); e.dataTransfer!.dropEffect = screen === 'menu' ? 'copy' : 'none'; } });
  addEventListener('drop', e => { over = 0; root.classList.remove('dropping'); if (!carries(e)) return; e.preventDefault(); if (screen !== 'menu' || opening.isOpen()) return; const f = [...e.dataTransfer!.files]; if (tab !== 'music') go('music'); pages.music.take(audioFiles(f).length ? audioFiles(f) : f); });
  function showMenu() { show('menu'); shown = eco.state.coins; purse.textContent = fmt(shown); go(tab === 'ride' ? tab : 'ride', true); }

  // ---- keyboard. Runs before the game's own listener, and swallows only the keys it uses.
  addEventListener('keydown', e => {
    const r = top(); if (!r) return; const a = document.activeElement as HTMLElement | null, typing = a instanceof HTMLTextAreaElement, range = a instanceof HTMLInputElement, eat = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    root.classList.add('by-key');
    if (e.key === 'Escape') { eat(); if (typing) a.blur(); else back(); return; }
    if (typing || e.ctrlKey || e.metaKey || e.altKey) { e.stopImmediatePropagation(); return; }
    const dir = ({ ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' } as const)[e.key as 'ArrowLeft'];
    if (dir) { if (range && (dir === 'left' || dir === 'right')) { e.stopImmediatePropagation(); return; } eat(); steer(dir); return; }
    if (e.key === 'Tab') { const f = focusables(r); if (!f.length) return; const i = f.indexOf(a!); if (i < 0 || (e.shiftKey ? i === 0 : i === f.length - 1)) { eat(); f[e.shiftKey ? f.length - 1 : 0].focus(); } return; }
    const go1 = e.key === 'Enter' || e.key === ' ', k = e.key.toLowerCase();
    if (go1 && e.repeat) return eat(); // a jump still held at the finish must not press anything
    if (screen === 'results' && !opening.isOpen()) { if (k === 'r' || (go1 && (!a || !r.contains(a) || a.dataset.first !== undefined))) { eat(); if (performance.now() - since > 350 && !e.repeat) host.retry(); return; } }
    if (k === 'f' && !e.repeat) { eat(); host.fullscreen(); return; }
    if (screen === 'pause' && (k === 'p' || k === 'r')) { eat(); if (!e.repeat) k === 'p' ? host.resume() : host.retry(); return; }
    if (go1) { if (a && a !== document.body && r.contains(a)) { e.stopImmediatePropagation(); return; } eat(); if (opening.isOpen()) opening.back(); else if (screen === 'menu' && tab === 'ride') host.play(pages.ride.run()); else moveFocus(r, 'down'); return; }
    if (screen === 'menu') { if (!e.repeat) { if (k === 'm') host.skipTrack(); else if (k === 'q' || k === 'e') { if (!opening.isOpen()) step(k === 'q' ? -1 : 1); } else if (k === 'x' || k === 't') extra(k === 'x' ? 'square' : 'triangle'); } e.stopImmediatePropagation(); }
  }, true);
  root.addEventListener('pointerdown', () => root.classList.remove('by-key'), true);
  let hov: Element | null = null; root.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const b = (e.target as Element).closest('button:not([disabled])'); if (b && b !== hov) host.sfx('hover', .35); hov = b; });
  let rs = 0; addEventListener('resize', () => { cancelAnimationFrame(rs); rs = requestAnimationFrame(() => { hud.measure(); if (screen === 'menu' || screen === 'results') sendStage(); }); });
  setInterval(() => { if (screen === 'menu' && !document.hidden) { (pages[tab] as Page).tick?.(); } }, 1000);
  // Pack art carries type painted on canvas: paint it again once the web font has really arrived.
  const fonts = (tries: number) => { Promise.all(['italic 900', '800'].map(w => document.fonts.load(`${w} 100px "Sofia Sans Extra Condensed"`))).then(f => { if (f[0].length) { forgetWraps(); pages.ride.forget(); if (tab === 'packs' && screen === 'menu' && !opening.isOpen()) pages.packs.show?.(); } else if (tries) setTimeout(fonts, 700, tries - 1); }).catch(() => { }); };
  if (document.fonts) fonts(10);

  return {
    root, touch: state, showMenu,
    showHud(r) { run = r; show('hud'); hud.reset(r); }, hud(s: HudState) { if (screen === 'hud') hud.update(s); },
    call: hud.call, countdown: hud.countdown,
    showPause() { show('pause'); pause.show(run); },
    showResults(r: RunResult, w: RunReward) { show('results'); results.show(r, w); stage('full', null); },
    nowPlaying(id) { const mine = id.startsWith('own_') ? host.music.songs().find(s => s.id === id) : undefined; if (mine) { if (screen === 'hud') hud.track(mine.title, mine.artist); else if (screen === 'menu') (pages[tab] as Page).tick?.(); return; } const it = getItem(id); if (it?.visual.kind === 'track') { if (screen === 'hud') hud.track(it.name, it.visual.artist.split(',')[0]); else if (screen === 'menu') (pages[tab] as Page).tick?.(); } },
    showLoading(p, t, level) { if (screen !== 'loading') show('loading'); loading.show(p, t, level); },
    sign(text, sub, tone) { if (screen === 'hud') hud.sign(text, sub, tone); },
    isMenuOpen: () => screen !== 'hud' && screen !== 'none',
  };
}
