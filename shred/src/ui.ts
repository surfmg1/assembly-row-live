// All menus, the in-run display and the touch controls. Builds DOM over the canvas; the 3D world stays visible behind it.
import type { Look } from './types';
import type { HudState, RunId, RunResult, RunReward, TouchState, Ui, UiHost } from './ui-types';
import css from './ui.css';
import { getItem } from './catalog';
import { coin, fmt, h } from './ui-dom';
import { forgetWraps } from './ui-art';
import { focusables, moveFocus, padNav } from './ui-nav';
import { createHud } from './ui-hud';
import { createTouch } from './ui-touch';
import { lockerPage } from './ui-locker';
import { createOpening, packsPage } from './ui-packs';
import { createLoading, createPause, createResults } from './ui-results';
import { missionsPage, musicPage, ridePage, settingsPage } from './ui-tabs';
import type { Ctx, Page, Tab, View } from './ui-kit';

const FONTS = 'https://fonts.googleapis.com/css2?family=Overpass:wght@400;600;800&family=Sofia+Sans+Extra+Condensed:ital,wght@0,700;0,800;0,900;1,900&display=swap';
const TABS: [Tab, string][] = [['ride', 'Ride'], ['locker', 'Locker'], ['packs', 'Packs'], ['missions', 'Missions'], ['music', 'Music'], ['settings', 'Settings']];
type Screen = 'none' | 'loading' | 'menu' | 'hud' | 'pause' | 'results';

export function createUi(host: UiHost): Ui {
  document.head.append(h('style', { 'data-ui': '' }, css));
  if (!document.querySelector('style[data-fonts], link[href*="fonts.googleapis.com"]')) document.head.append(h('link', { rel: 'stylesheet', href: FONTS }));
  const eco = host.economy, state: TouchState = { x: 0, y: 0, jump: false, grab: false, active: false }, touch = createTouch(state);
  let screen: Screen = 'none', tab: Tab = 'ride', run: RunId = 'row', since = 0;

  // ---- stage: tell the game which part of the screen is clear
  let want: { view: View; look: Look | null } | null = null, asked = 0;
  const sendStage = () => { asked = 0; if (!want) return; const e = (screen === 'results' ? results.el : menu).querySelector<HTMLElement>('.stage'); if (!e || screen === 'hud' || screen === 'pause') return; const r = e.getBoundingClientRect(), W = innerWidth || 1, H = innerHeight || 1, f = (v: number) => Math.min(1, Math.max(0, v)); if (r.width < 4 || r.height < 4) return; host.stage(want.view, want.look, [f(r.left / W), f(r.top / H), f(r.width / W), f(r.height / H)]); };
  const stage = (view: View, look: Look | null) => { want = { view, look }; if (!asked) asked = requestAnimationFrame(sendStage); };

  // ---- menu
  const purse = h('b', null, fmt(eco.state.coins)), purseBox = h('div', { class: 'purse', role: 'status', 'aria-label': 'Coins' }, coin(), purse), stageEl = h('div', { class: 'stage' });
  const nav = h('div', { class: 'nav', role: 'tablist', 'aria-label': 'Menu' }), menu = h('main', { class: 'menu', hidden: true });
  const ctx: Ctx = { host, stage, go, openPack: id => { if (opening.start(id)) menu.inert = true; } };
  const pages = { ride: ridePage(ctx), locker: lockerPage(ctx), packs: packsPage(ctx), missions: missionsPage(ctx), music: musicPage(ctx), settings: settingsPage(ctx, () => touch.wanted() ? 'touch' : 'keys') };
  const opening = createOpening(ctx, () => { menu.inert = false; pages.packs.refresh?.(); (menu.querySelector<HTMLElement>('.tk-stub:not([disabled])') ?? menu.querySelector<HTMLElement>('.pk[aria-checked="true"]'))?.focus({ preventScroll: true }); });
  const newDot = h('i', { class: 'newdot', hidden: true }), giftDot = h('i', { class: 'newdot', hidden: true });
  const tabBtns = TABS.map(([id, name]) => { const b = h('button', { type: 'button', role: 'tab', onclick: () => { if (tab !== id) host.sfx('click'); go(id); } }, name, id === 'locker' ? newDot : id === 'packs' ? giftDot : null); nav.append(b); return b; });
  menu.append(nav, pages.ride.mark, purseBox, stageEl);
  function dots() { newDot.hidden = eco.state.owned.every(id => eco.state.seen.includes(id) || getItem(id)?.slot === 'track'); giftDot.hidden = !eco.freePackReady(); }
  function go(t: Tab, focus = false) {
    const old = pages[tab] as Page, p = pages[t] as Page; if (old !== p) old.hide?.(); tab = t; menu.dataset.tab = t; tabBtns.forEach((b, i) => b.setAttribute('aria-selected', String(TABS[i][0] === t)));
    for (const e of [...menu.querySelectorAll('.pg,.tk,.hero')]) if (e !== p.body && e !== p.dock && e !== p.hero) e.remove();
    if (!p.body.isConnected) menu.insertBefore(p.body, purseBox); if (p.dock && !p.dock.isConnected) menu.append(p.dock); if (p.hero && !p.hero.isConnected) stageEl.append(p.hero);
    p.show?.(); dots(); if (focus) (t === 'ride' ? menu.querySelector<HTMLElement>('.tk-stub') : tabBtns[TABS.findIndex(x => x[0] === t)])?.focus({ preventScroll: true });
    tabBtns[TABS.findIndex(x => x[0] === t)].scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  let shown = eco.state.coins, roll = 0;
  const money = () => { cancelAnimationFrame(roll); const a = shown, b = eco.state.coins, t0 = performance.now(); if (a === b) return; const step = (t: number) => { const k = Math.min(1, Math.max(0, (t - t0) / 450)); shown = Math.round(a + (b - a) * k); purse.textContent = fmt(shown); if (k < 1) roll = requestAnimationFrame(step); }; roll = requestAnimationFrame(step); };
  eco.onChange(() => { money(); if (screen === 'menu') { (pages[tab] as Page).refresh?.(); dots(); } });

  // ---- the other screens
  const hud = createHud(() => host.pause()), pause = createPause(ctx, touch.wanted), loading = createLoading(), results = createResults(ctx, () => host.quit());
  const root = h('div', { class: 'asu', lang: 'en' }, hud.el, touch.el, hud.calls, hud.toast, menu, results.el, pause.el, opening.el, loading.el);
  document.body.append(root);
  touch.onUse(() => root.classList.add('has-touch')); if (touch.wanted()) root.classList.add('has-touch');

  function show(s: Screen) {
    screen = s; since = performance.now(); root.dataset.screen = s; menu.hidden = s !== 'menu'; pause.el.hidden = s !== 'pause'; loading.el.hidden = s !== 'loading'; if (s !== 'results') results.hide(); if (s !== 'menu' && opening.isOpen()) opening.close(); menu.inert = false;
    touch.release(); if (s === 'hud') { (document.activeElement as HTMLElement | null)?.blur?.(); pad.stop(); } else pad.start();
  }
  const top = (): HTMLElement | null => opening.isOpen() ? opening.el : screen === 'menu' ? menu : screen === 'pause' ? pause.el : screen === 'results' ? results.el : null;
  const step = (d: number) => { if (screen === 'menu' && !opening.isOpen()) { host.sfx('click'); go(TABS[(TABS.findIndex(x => x[0] === tab) + d + TABS.length) % TABS.length][0], true); } };
  const back = () => { if (opening.isOpen()) opening.back(); else if (screen === 'pause') host.resume(); else if (screen === 'results') host.quit(); else if (screen === 'menu' && tab !== 'ride') { host.sfx('back'); go('ride', true); } };
  const pad = padNav({ root: top, back, start: () => { if (screen === 'pause') host.resume(); }, tab: step, used: () => root.classList.add('by-key') });
  function showMenu() { show('menu'); shown = eco.state.coins; purse.textContent = fmt(shown); go(tab === 'ride' ? tab : 'ride', true); }

  // ---- keyboard. Runs before the game's own listener, and swallows only the keys it uses.
  addEventListener('keydown', e => {
    const r = top(); if (!r) return; const a = document.activeElement as HTMLElement | null, typing = a instanceof HTMLTextAreaElement, range = a instanceof HTMLInputElement, eat = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    root.classList.add('by-key');
    if (e.key === 'Escape') { eat(); if (typing) a.blur(); else back(); return; }
    if (typing || e.ctrlKey || e.metaKey || e.altKey) { e.stopImmediatePropagation(); return; }
    const dir = ({ ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' } as const)[e.key as 'ArrowLeft'];
    if (dir) { if (range && (dir === 'left' || dir === 'right')) { e.stopImmediatePropagation(); return; } eat(); moveFocus(r, dir); return; }
    if (e.key === 'Tab') { const f = focusables(r); if (!f.length) return; const i = f.indexOf(a!); if (i < 0 || (e.shiftKey ? i === 0 : i === f.length - 1)) { eat(); f[e.shiftKey ? f.length - 1 : 0].focus(); } return; }
    const go1 = e.key === 'Enter' || e.key === ' ', k = e.key.toLowerCase();
    if (go1 && e.repeat) return eat(); // a jump still held at the finish must not press anything
    if (screen === 'results' && !opening.isOpen()) { if (k === 'r' || (go1 && (!a || !r.contains(a) || a.dataset.first !== undefined))) { eat(); if (performance.now() - since > 350 && !e.repeat) host.retry(); return; } }
    if (screen === 'pause' && (k === 'p' || k === 'r')) { eat(); if (!e.repeat) k === 'p' ? host.resume() : host.retry(); return; }
    if (go1) { if (a && a !== document.body && r.contains(a)) { e.stopImmediatePropagation(); return; } eat(); if (opening.isOpen()) opening.back(); else if (screen === 'menu' && tab === 'ride') host.play(pages.ride.run()); else moveFocus(r, 'down'); return; }
    if (screen === 'menu') { if (k === 'm' && !e.repeat) host.skipTrack(); e.stopImmediatePropagation(); }
  }, true);
  root.addEventListener('pointerdown', () => root.classList.remove('by-key'), true);
  let hov: Element | null = null; root.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const b = (e.target as Element).closest('button:not([disabled])'); if (b && b !== hov) host.sfx('hover', .35); hov = b; });
  let rs = 0; addEventListener('resize', () => { cancelAnimationFrame(rs); rs = requestAnimationFrame(() => { hud.measure(); if (screen === 'menu' || screen === 'results') sendStage(); }); });
  setInterval(() => { if (screen === 'menu' && !document.hidden) { (pages[tab] as Page).tick?.(); } }, 1000);
  // Pack art carries type painted on canvas: paint it again once the web font has really arrived.
  const fonts = (tries: number) => { Promise.all(['italic 900', '800'].map(w => document.fonts.load(`${w} 100px "Sofia Sans Extra Condensed"`))).then(f => { if (f[0].length) { forgetWraps(); if (tab === 'packs' && screen === 'menu' && !opening.isOpen()) pages.packs.show?.(); } else if (tries) setTimeout(fonts, 700, tries - 1); }).catch(() => { }); };
  if (document.fonts) fonts(10);

  return {
    root, touch: state, showMenu,
    showHud(r) { run = r; show('hud'); hud.reset(r); }, hud(s: HudState) { if (screen === 'hud') hud.update(s); },
    call: hud.call, countdown: hud.countdown,
    showPause() { show('pause'); pause.show(run); },
    showResults(r: RunResult, w: RunReward) { show('results'); results.show(r, w); stage('full', null); },
    nowPlaying(id) { const it = getItem(id); if (it?.visual.kind === 'track') { if (screen === 'hud') hud.track(it.name, it.visual.artist.split(',')[0]); else if (screen === 'menu') (pages[tab] as Page).tick?.(); } },
    showLoading(p, t) { if (screen !== 'loading') show('loading'); loading.show(p, t); },
    isMenuOpen: () => screen !== 'hud' && screen !== 'none',
  };
}
