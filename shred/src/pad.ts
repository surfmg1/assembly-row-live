// Controllers. DualSense first: standard mapping in Chrome, Edge and Safari, raw HID layouts as a fallback.
export interface PadState { lx: number; ly: number; rx: number; ry: number; jump: boolean; grab: boolean; butter: boolean; camera: boolean; tweak: number; cork: number; pause: boolean; restart: boolean; next: boolean; prev: boolean; hud: boolean; any: boolean }
const S: PadState = { lx: 0, ly: 0, rx: 0, ry: 0, jump: false, grab: false, butter: false, camera: false, tweak: 0, cork: 0, pause: false, restart: false, next: false, prev: false, hud: false, any: false };
const dz = (v: number, d = 0.14) => { const a = Math.abs(v); return a < d ? 0 : Math.sign(v) * Math.min(1, (a - d) / (0.96 - d)); };
export class Pads {
  on = true; private cur: Gamepad | null = null; private last = 0; onchange: (connected: boolean, name: string) => void = () => {}; private edge: Record<string, boolean> = {}; private was = false;
  constructor() { try { this.on = localStorage.getItem('arshred-rumble') !== '0'; } catch { /* private window */ } addEventListener('gamepadconnected', () => this.poll()); addEventListener('gamepaddisconnected', () => this.poll()); }
  private poll(): Gamepad | null { let p: Gamepad | null = null; try { for (const q of navigator.getGamepads?.() || []) if (q?.connected && (!p || q.timestamp > p.timestamp)) p = q; } catch { p = null; } this.cur = p; if (!!p !== this.was) { this.was = !!p; this.onchange(!!p, p ? this.label(p.id) : ''); } return p; }
  private label(id: string) { return /dualsense|0ce6|0df2/i.test(id) ? 'PS5 controller' : /dualshock|054c|playstation|wireless controller/i.test(id) ? 'PlayStation controller' : /xbox|045e/i.test(id) ? 'Xbox controller' : 'Controller'; }
  connected() { return !!this.poll(); } name() { return this.cur ? this.label(this.cur.id) : ''; }
  kind(): 'ps' | 'xbox' | 'other' { const i = this.cur?.id || ''; return /054c|dualsense|dualshock|playstation|wireless controller/i.test(i) ? 'ps' : /045e|xbox/i.test(i) ? 'xbox' : this.cur ? 'other' : 'ps'; }
  /** Buttons pressed since the last call count once (edges) for camera, pause, restart, songs, HUD. */
  read(): PadState | null {
    const p = this.poll(); if (!p) return null; const b = (i: number) => p.buttons[i]?.pressed || (p.buttons[i]?.value || 0) > 0.35, v = (i: number) => p.buttons[i]?.value || 0, raw = p.mapping !== 'standard' && /054c|dualsense|wireless controller/i.test(p.id), m = raw ? { x: 1, o: 2, q: 0, t: 3 } : { x: 0, o: 1, q: 2, t: 3 }, ax = p.axes, e = (k: string, d: boolean) => { const r = d && !this.edge[k]; this.edge[k] = d; return r; };
    S.lx = dz(ax[0] || 0); S.ly = -dz(ax[1] || 0); S.rx = dz(ax[2] || 0, 0.2); S.ry = -dz(ax[raw ? 5 : 3] || 0, 0.2); if (Math.abs(S.rx) > 1.2) S.rx = 0; if (Math.abs(S.ry) > 1.2) S.ry = 0;
    S.jump = b(m.x) || b(7); S.grab = b(m.q); S.butter = b(m.o); S.camera = e('c', b(m.t)); S.tweak = Math.min(1, v(6)); S.cork = (b(5) ? 1 : 0) - (b(4) ? 1 : 0); S.pause = e('p', b(9)); S.restart = e('r', b(8) || b(17)); S.next = e('n', b(15)); S.prev = e('v', b(14)); S.hud = e('h', b(12)); S.any = p.buttons.some(q => q.pressed) || Math.abs(S.lx) + Math.abs(S.ly) > 0.5; return S;
  }
  rumble(low: number, high: number, ms: number) { if (!this.on || !this.cur) return; const t = performance.now(); if (t - this.last < 45 && low < 0.5) return; this.last = t; try { const a = (this.cur as unknown as { vibrationActuator?: { playEffect?(t: string, o: object): Promise<unknown>; pulse?(v: number, d: number): void } }).vibrationActuator; if (a?.playEffect) void a.playEffect('dual-rumble', { startDelay: 0, duration: ms, strongMagnitude: Math.min(1, low), weakMagnitude: Math.min(1, high) }).catch(() => {}); else a?.pulse?.(Math.max(low, high), ms); } catch { /* no motors */ } }
  setRumble(v: boolean) { this.on = v; try { localStorage.setItem('arshred-rumble', v ? '1' : '0'); } catch { /* ok */ } if (v) this.rumble(0.4, 0.4, 180); }
}
