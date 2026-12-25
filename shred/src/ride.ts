// The ride: deterministic snowboard physics, tricks and scoring. No DOM, no three.js. Fixed 120 Hz steps.
import { groundAt, pipeProfile, pipeFloor, PIPE, PIPE_LIP, BOUNDS, RIVER_Z } from './terrain';
import type { Grab } from './types';
import type { RunId, RunResult } from './ui-types';

export const G = 14, DT = 1 / 120;
export interface Controls { steer: number; push: number; jump: boolean; grab: boolean; butter: boolean }
export interface Box { x0: number; x1: number; z0: number; z1: number; y0: number; y1: number }
export interface Post { x: number; z: number; r: number; y: number; h: number; soft?: boolean; id?: number; kind?: string; gone?: boolean }
export interface Rail { ax: number; ay: number; az: number; bx: number; by: number; bz: number }
export interface Mover { x: number; y: number; z: number; yaw: number; hw: number; hl: number; h: number; vx: number; vz: number; kind: string; soft: boolean; cd: number; on: boolean }
export interface Coin { x: number; y: number; z: number; got: boolean }
export interface Hole { x: number; z: number; r: number }
export interface Scene { boxes: Box[]; posts: Post[]; rails: Rail[]; movers: Mover[]; coins: Coin[]; holes: Hole[] }
export interface Sled { x: number; z: number; yaw: number; v: number; s: number; on: boolean }
export type Ev = { t: 'jump' | 'land' | 'bail' | 'railOn' | 'railOff' | 'near' | 'coin' | 'bank' | 'smash' | 'hop' | 'trick' | 'finish' | 'respawn' | 'splash' | 'scrape' | 'lip'; v: number; name?: string; x?: number; z?: number; id?: number };

/** Sled path on the river: west along the south side, around the boathouse, back east to the overlook. */
const P0 = 140, PW = -430, R = 27, ZS = -212;
export const SLED_LEN = (P0 - PW) + Math.PI * R + (0 - PW);
export function sledPath(s: number): [number, number, number] {
  const a = P0 - PW, wob = (x: number) => 9 * Math.sin(x / 47), dw = (x: number) => 9 / 47 * Math.cos(x / 47);
  if (s < a) { const x = P0 - s, k = Math.min(1, (a - s) / 40); return [x, ZS + wob(x) * k, Math.atan2(-1, dw(x) * k)]; }
  if (s < a + Math.PI * R) { const t = (s - a) / R; return [PW - R * Math.sin(t), ZS - R + R * Math.cos(t), -Math.PI / 2 + t]; }
  const u = s - a - Math.PI * R, x = PW + u, k = Math.min(1, u / 40); return [x, ZS - 2 * R + wob(x) * k * 0.8, Math.atan2(1, -dw(x) * k * 0.8)];
}
const TAU = Math.PI * 2;
const wrap = (a: number) => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
const clamp = (v: number, a: number, b: number) => v < a ? a : v > b ? b : v;
const RR = 0.38; // rider radius
const SPIN_PTS = [0, 200, 600, 1100, 1800, 2700, 3900, 5400, 7200], FLIP_PTS = [0, 900, 2600, 5600, 9500];
const GRAB_NAME: Record<Grab, string> = { indy: 'Indy', melon: 'Melon', method: 'Method', stalefish: 'Stalefish', nose: 'Nose grab', tail: 'Tail grab' };
export const STARTS: Record<RunId, { x: number; z: number; yaw: number }> = {
  row: { x: 0, z: 636, yaw: 0 }, market: { x: -140, z: 636, yaw: 0 }, pipe: { x: PIPE.x, z: PIPE.z0 - 2, yaw: 0 }, mystic: { x: P0 + 11, z: ZS, yaw: -Math.PI / 2 }, free: { x: -60, z: 636, yaw: 0 },
};
export const FINISH_Z = -205;

export class Ride {
  run: RunId = 'row'; mode: 'ground' | 'air' | 'rail' | 'fall' | 'pipe' | 'pipeAir' | 'done' = 'ground';
  x = 0; y = 0; z = 0; vx = 0; vy = 0; vz = 0;
  yaw = 0; courseYaw = 0; boardOff = 0;         // boardOff: butter or rail rotation on top of yaw
  nx = 0; ny = 1; nz = 0;                       // smoothed surface normal
  steer = 0; edge = 0; charge = 0; brake = 0; tuck = 0; butter = 0; impact = 0;
  spin = 0; flip = 0; spinV = 0; flipV = 0;     // rotation since take-off
  grab: Grab | null = null; grabT = 0; grabTime = 0; private grabbed: Partial<Record<Grab, number>> = {};
  airT = 0; airTop = 0; private takeY = 0; switchStance = false; private takeSwitch = false;
  a = 0; va = 0; vd = 0; private lipSide = 1; pipeU = 0; private pipeVy0 = 1; private psi0 = 0; private hits = 0;
  rail = -1; railU = 0; railV = 0; railDist = 0; private railCd = 0;
  fallT = 0; inv = 0; time = 0; private safe: number[] = [0, 0, 0]; private safeT = 0;
  score = 0; pending = 0; mult = 0; names: string[] = []; comboT = 0; private used: Record<string, number> = {};
  falls = 0; coins = 0; coinRun = 0; private coinT = 0; tricks: Record<string, number> = {}; bestCombo = 0; maxAir = 0; maxSpin = 0; topSpeed = 0; near = 0; railMetres = 0; finished = false; doneT = 0; progress = 0;
  sled: Sled = { x: 0, z: 0, yaw: 0, v: 0, s: 0, on: false }; tension = 0;
  private stuck = 0; private spinTo = 0; private flipTo = 0; private pJump = false; private pGrab = false; private butterSpin = 0; private butterTime = 0;
  constructor(public sc: Scene) {}

  get speed() { return this.mode === 'pipe' ? Math.hypot(this.va, this.vd) : this.mode === 'pipeAir' ? Math.hypot(this.vy, this.vd) : Math.hypot(this.vx, this.vz, this.mode === 'air' ? this.vy : 0); }
  reset(run: RunId) {
    const s = STARTS[run], sc = this.sc; const keep = new Ride(sc); Object.assign(this, keep); this.run = run;
    this.x = s.x; this.z = s.z; this.yaw = this.courseYaw = s.yaw; this.y = groundAt(s.x, s.z);
    for (const c of sc.coins) c.got = false; for (const p of sc.posts) p.gone = false;
    if (run === 'pipe') { this.mode = 'pipe'; this.a = -PIPE_LIP + 0.6; this.va = 3; this.vd = 5; this.placePipe(); this.y = pipeFloor(this.z) + pipeProfile(this.a).dy; }
    else { this.vx = Math.sin(this.yaw) * 4; this.vz = -Math.cos(this.yaw) * 4; }
    if (run === 'mystic') { this.sled.on = true; this.moveSled(0); this.y = groundAt(this.x, this.z); }
    this.safe = [this.x, this.z, this.yaw];
  }
  result(): RunResult {
    return { run: this.run, score: this.score, time: this.time, finished: this.finished, clean: this.falls === 0, falls: this.falls, bestCombo: this.bestCombo, coins: this.coins, tricks: { ...this.tricks },
      maxAir: this.maxAir, maxSpin: this.maxSpin, topSpeed: this.topSpeed * 2.237, nearMisses: this.near, railMetres: this.railMetres };
  }

  // --- scoring ---------------------------------------------------------------------------------
  private add(name: string, pts: number, ev: Ev[], count = true) {
    const n = this.used[name] = (this.used[name] || 0) + 1; pts = Math.round(pts * Math.max(0.4, 1 - 0.15 * (n - 1)) / 10) * 10;
    this.pending += pts; if (count) { this.mult++; this.names.push(name); if (this.names.length > 5) this.names.shift(); }
    this.tricks[name] = (this.tricks[name] || 0) + 1; this.comboT = 2.6; ev.push({ t: 'trick', v: pts, name });
  }
  private bank(ev: Ev[]) {
    if (!this.pending) { this.mult = 0; this.names = []; return; }
    const t = Math.round(this.pending * this.multiplier); this.score += t; this.bestCombo = Math.max(this.bestCombo, t); ev.push({ t: 'bank', v: t });
    this.pending = 0; this.mult = 0; this.names = [];
  }
  get multiplier() { return this.mult ? 1 + (Math.min(this.run === 'pipe' ? 5 : 12, this.mult) - 1) * 0.5 : 1; }

  bail(ev: Ev[], why = '') {
    if (this.mode === 'fall' || this.mode === 'done' || this.inv > 0) return;
    ev.push({ t: 'bail', v: this.speed, name: why }); this.falls++; this.pending = 0; this.mult = 0; this.names = []; this.comboT = 0;
    if (this.mode === 'pipe' || this.mode === 'pipeAir') { const p = pipeProfile(this.a); this.vx = -Math.sign(this.a) * 3 * Math.cos(p.ang); this.vz = -this.vd * 0.6; this.vy = 2; }
    this.mode = 'fall'; this.fallT = 0; this.rail = -1; this.charge = 0; this.grab = null; this.grabT = 0; this.vy = Math.max(this.vy, 2.5); this.boardOff = 0;
  }
  private respawn(ev: Ev[]) {
    this.inv = 1.6; this.vy = 0; this.spin = this.flip = this.spinV = this.flipV = 0; this.nx = this.nz = 0; this.ny = 1;
    if (this.run === 'pipe') { this.mode = 'pipe'; this.a = -PIPE.flat * 0.6; this.va = 9; this.vd = 8; this.placePipe(); }
    else if (this.run === 'mystic') { const s = this.sled, [x, z, yaw] = sledPath(Math.max(0, s.s - 9)); this.x = x; this.z = z; this.yaw = yaw; this.vx = Math.sin(yaw) * s.v; this.vz = -Math.cos(yaw) * s.v; this.mode = 'ground'; }
    else { this.x = this.safe[0]; this.z = Math.min(this.z, this.safe[1]); this.yaw = 0; this.freeSpot(); this.vx = 0; this.vz = -8; this.mode = 'ground'; }
    if (this.run !== 'pipe') this.y = groundAt(this.x, this.z); ev.push({ t: 'respawn', v: 0 });
  }
  /** Nudge out of anything solid. */
  private freeSpot() {
    const ok = (x: number) => { for (const b of this.sc.boxes) if (x > b.x0 - 1.5 && x < b.x1 + 1.5 && this.z > b.z0 - 1 && this.z < b.z1 + 16 && groundAt(x, this.z) < b.y1 - 0.5) return false;
      for (const p of this.sc.posts) if (!p.soft && Math.abs(p.x - x) < 1.5 && this.z - p.z < 9 && this.z - p.z > -1) return false; return true; };
    for (let d = 0; d < 70; d += 0.75) for (const s of [1, -1]) if (ok(this.x + s * d)) { this.x += s * d; return; }
  }

  // --- main step -------------------------------------------------------------------------------
  step(c: Controls, ev: Ev[], dt = DT) {
    const jumpUp = !c.jump && this.pJump, grabDown = c.grab && !this.pGrab; this.pJump = c.jump; this.pGrab = c.grab;
    if (this.mode === 'done') { this.doneT += dt; this.coast(dt); return; }
    this.time += dt; this.inv = Math.max(0, this.inv - dt); this.railCd = Math.max(0, this.railCd - dt); this.coinT = Math.max(0, this.coinT - dt);
    this.impact = Math.max(0, this.impact - dt * 2.6);
    this.steer += (c.steer - this.steer) * Math.min(1, dt * 9);
    if (this.sled.on) this.moveSled(dt);
    if (this.mode === 'fall') this.stepFall(dt, ev);
    else if (this.mode === 'pipe') this.stepPipe(c, jumpUp, dt, ev);
    else if (this.mode === 'pipeAir') this.stepPipeAir(c, grabDown, dt, ev);
    else if (this.mode === 'rail') this.stepRail(c, jumpUp, dt, ev);
    else if (this.mode === 'air') this.stepAir(c, grabDown, dt, ev);
    else this.stepGround(c, jumpUp, dt, ev);
    if ((this.mode as string) !== 'fall') { if (this.run !== 'pipe') this.hits2(dt, ev); this.pickups(ev); }
    if (this.mode === 'ground' && !this.sled.on && this.speed < 1.6 && c.push > -0.4) { this.stuck += dt; if (this.stuck > 1.6) { this.stuck = 0; this.respawn(ev); } } else this.stuck = 0;
    const sp = this.mode === 'pipe' ? this.speed * 0.9 : this.mode === 'pipeAir' ? 0 : this.mode === 'fall' ? 0 : Math.hypot(this.vx, this.vz); if (sp > 29 && (globalThis as any).DBG) console.log('FAST', this.mode, sp.toFixed(0), this.x.toFixed(0), this.z.toFixed(0), this.vy.toFixed(1)); if (sp > this.topSpeed) this.topSpeed = sp;
    if ((this.mode === 'ground' || this.mode === 'pipe') && this.comboT > 0) { this.comboT -= dt * (this.butter > 0.5 ? 0.25 : 1); if (this.comboT <= 0) this.bank(ev); }
    this.finishCheck(ev);
  }

  private stepGround(c: Controls, jumpUp: boolean, dt: number, ev: Ev[]) {
    const tow = this.sled.on; let sp = Math.hypot(this.vx, this.vz);
    this.courseYaw = tow ? this.sled.yaw : 0;
    // edges and steering
    const want = this.steer, turn = (2.5 - Math.min(1.15, sp * 0.052)) * (this.butter > 0.5 ? 0.45 : 1) * (tow ? 0.9 : 1);
    this.edge += (want * Math.min(1, sp / 8) - this.edge) * Math.min(1, dt * 8);
    this.yaw += want * turn * dt;
    let rel = wrap(this.yaw - this.courseYaw); const lim = tow ? 1.0 : 1.35;
    if (Math.abs(want) < 0.1) rel -= rel * Math.min(1, dt * (tow ? 1.6 : 0.8)); rel = clamp(rel, -lim, lim); this.yaw = this.courseYaw + rel;
    this.brake += ((c.push < -0.4 && !tow ? 1 : 0) - this.brake) * Math.min(1, dt * 7);
    this.tuck += ((c.push > 0.4 ? 1 : 0) - this.tuck) * Math.min(1, dt * 6);
    // butter: nose press, steer spins the board
    const bt = c.butter && sp > 4; this.butter += ((bt ? 1 : 0) - this.butter) * Math.min(1, dt * 10);
    if (bt) { this.butterTime += dt; this.butterSpin += (want * 6.5 - this.butterSpin) * Math.min(1, dt * 5); this.boardOff += this.butterSpin * dt; this.comboT = Math.max(this.comboT, 0.6); }
    else if (this.butterTime > 0) {
      const turns = Math.round(Math.abs(this.boardOff) / Math.PI);
      if (this.butterTime > 0.45) this.add(turns ? 'Butter ' + turns * 180 : 'Butter', 90 + this.butterTime * 160 + turns * 190, ev);
      if (turns % 2) { this.switchStance = !this.switchStance; } this.boardOff = wrap(this.boardOff - turns * Math.PI * Math.sign(this.boardOff)); this.butterTime = 0; this.butterSpin = 0;
    } else this.boardOff *= Math.exp(-dt * 10);
    // slope
    const e = 0.4, gx = (groundAt(this.x + e, this.z) - groundAt(this.x - e, this.z)) / (2 * e), gz = (groundAt(this.x, this.z + e) - groundAt(this.x, this.z - e)) / (2 * e);
    const lx = clamp(gx, -1.2, 1.2), lz = clamp(gz, -1.2, 1.2), q = G / (1 + lx * lx + lz * lz);
    const fx = Math.sin(this.yaw), fz = -Math.cos(this.yaw);
    // velocity aligns with the board through the edge; a little slip feels like snow
    const vf = this.vx * fx + this.vz * fz, vl = this.vx * -fz + this.vz * fx; const grip = Math.exp(-dt * (this.brake > 0.5 ? 2 : 5.5));
    let nf = vf, nl = vl * grip; nf = Math.sign(vf || 1) * Math.sqrt(vf * vf + (vl * vl - nl * nl) * 0.93); // carving keeps most of its speed
    this.vx = fx * nf - fz * nl; this.vz = fz * nf + fx * nl;
    this.vx -= q * lx * 0.8 * dt; this.vz -= q * lz * dt;
    sp = Math.hypot(this.vx, this.vz);
    const drag = 0.36 + 0.0052 * (1 - 0.34 * this.tuck) * sp * sp + Math.abs(this.edge) * 0.35 + this.brake * 9.5 + this.charge * -0.2;
    let ns = Math.max(0, sp - drag * dt); if (!tow && ns < 6 && this.brake < 0.4) ns += 5 * dt;
    if (sp > 1e-4) { this.vx *= ns / sp; this.vz *= ns / sp; } else { this.vx = fx * 0.5; this.vz = fz * 0.5; }
    if (tow) this.pull(dt);
    // crouch and pop
    if (c.jump) this.charge = Math.min(1, this.charge + dt / 0.55);
    const ny = this.move(dt, ev); if ((this.mode as string) !== 'ground') return;
    const g = groundAt(this.x, this.z);
    if (jumpUp) { { const v = Math.max(0, this.vy); this.takeOff(v + (3.2 + 3.2 * this.charge) * (1 - Math.min(0.65, v / 14)), ev, true); }; return; }
    // follow the snow, or fly off it
    const free = this.y + this.vy * dt - 0.5 * G * dt * dt;
    if (free > g + 0.05 && sp > 6) { if (this.vy > 0.9 || free > g + 0.12) { this.takeOff(this.vy, ev, false); return; } }
    this.vy = clamp((g - this.y) / dt, -30, 14) * 0.35 + this.vy * 0.65; this.y = g;
    void ny; const k = Math.min(1, dt * 10); const l = Math.hypot(gx, 1, gz); this.nx += (-gx / l - this.nx) * k; this.ny += (1 / l - this.ny) * k; this.nz += (-gz / l - this.nz) * k;
    if (!c.jump) this.charge = Math.max(0, this.charge - dt * 4);
    this.safeT += dt; if (this.safeT > 0.5 && this.inv <= 0) { this.safeT = 0; this.safe = [this.x, this.z, this.yaw]; }
  }
  private pull(dt: number) {
    const s = this.sled, hx = s.x - Math.sin(s.yaw) * 1.6, hz = s.z + Math.cos(s.yaw) * 1.6; let dx = hx - this.x, dz = hz - this.z; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
    const over = Math.hypot(this.vx, this.vz) - s.v * 1.45; if (over > 0) { const k = 1 - Math.min(0.5, over * 0.25 * dt); this.vx *= k; this.vz *= k; } const st = d - 9.5; this.tension = clamp(st / 7, 0, 1);
    if (st > 0) { const sep = -((this.vx - Math.sin(s.yaw) * s.v) * dx + (this.vz + Math.cos(s.yaw) * s.v) * dz), a = Math.min(st * 7, 50) + Math.max(0, sep) * 2.2; this.vx += dx * a * dt; this.vz += dz * a * dt; }
    // Swinging wide on the rope gives real sideways drive
    const side = this.steer * 7.5 * dt; this.vx += Math.cos(s.yaw) * side; this.vz += Math.sin(s.yaw) * side;
  }
  private moveSled(dt: number) {
    const s = this.sled; s.v += (Math.min(21, 9 + s.s * 0.06) - s.v) * Math.min(1, dt * 0.9);
    if (this.mode === 'fall') s.v = Math.max(9, s.v - 12 * dt); s.s = Math.min(SLED_LEN, s.s + s.v * dt); const [x, z, yaw] = sledPath(s.s); s.x = x; s.z = z; s.yaw = yaw;
  }

  private takeOff(vy: number, ev: Ev[], popped: boolean) {
    this.mode = 'air'; vy = vy > 8.5 ? 8.5 + (vy - 8.5) * 0.3 : vy; this.vy = vy; this.airT = 0; this.takeY = this.y; this.airTop = this.y; this.spin = this.flip = this.spinTo = this.flipTo = 0; this.spinV = this.steer * 1.5; this.flipV = 0; this.grabbed = {}; this.grab = null; this.grabT = 0;
    this.takeSwitch = this.switchStance; this.boardOff = 0; this.butter = 0; this.butterTime = 0; if (popped || vy > 2.5) ev.push({ t: 'jump', v: vy }); this.charge = 0;
  }
  private rotate(c: Controls, grabDown: boolean, dt: number, room: number) {
    // spin and flip wind up while held; when released they settle on the nearest clean landing
    const st = Math.abs(c.steer) > 0.25 ? c.steer : 0, fl = Math.abs(c.push) > 0.35 ? c.push : 0; // push up = front flip = positive
    if (st) this.spinTo = NaN, this.spinV += (st * (this.grab ? 8.6 : 7.6) - this.spinV) * Math.min(1, dt * 5);
    else { if (isNaN(this.spinTo)) this.spinTo = Math.round((this.spin + this.spinV * 0.2) / Math.PI) * Math.PI; const d = this.spinTo - this.spin; this.spinV += (clamp(d * 9, -7.5, 7.5) - this.spinV) * Math.min(1, dt * 14); }
    if (fl) this.flipTo = NaN, this.flipV += (fl * 7.4 - this.flipV) * Math.min(1, dt * 6);
    else { if (isNaN(this.flipTo)) this.flipTo = Math.round((this.flip + this.flipV * 0.25) / TAU) * TAU; const d = this.flipTo - this.flip; this.flipV += (clamp(d * 9, -8.5, 8.5) - this.flipV) * Math.min(1, dt * 14); }
    this.spin += this.spinV * dt; this.flip += this.flipV * dt;
    if (grabDown && !this.grab) this.grab = c.jump ? 'method' : c.steer < -0.4 ? 'melon' : c.steer > 0.4 ? 'stalefish' : c.push > 0.4 ? 'nose' : c.push < -0.4 ? 'tail' : 'indy';
    if (this.grab && c.grab && room > 0.12) { this.grabT = Math.min(1, this.grabT + dt * 6); this.grabbed[this.grab] = (this.grabbed[this.grab] || 0) + dt; }
    else if (this.grab) { this.grabT = Math.max(0, this.grabT - dt * 8); if (this.grabT === 0) this.grab = null; }
  }
  private stepAir(c: Controls, grabDown: boolean, dt: number, ev: Ev[]) {
    this.airT += dt; this.vy -= G * dt; if (this.sled.on) this.pull(dt * 0.6);
    const drift = c.steer * 2.2 * dt, cy = this.courseYaw; this.vx += Math.cos(cy) * drift; this.vz += Math.sin(cy) * drift;
    const g0 = groundAt(this.x, this.z), room = this.vy < 0 ? (this.y - g0) / Math.max(1, -this.vy + 3) : 1; this.rotate(c, grabDown, dt, room);
    this.y += this.vy * dt; this.airTop = Math.max(this.airTop, this.y); this.edge *= Math.exp(-dt * 4); this.brake *= Math.exp(-dt * 5); this.tuck *= Math.exp(-dt * 3); this.charge *= Math.exp(-dt * 8);
    const k = Math.min(1, dt * 1.6); this.nx -= this.nx * k; this.nz += (0.12 * -Math.cos(cy) * -1 - this.nz) * k; this.ny += (1 - this.ny) * k;
    this.move(dt, ev); if ((this.mode as string) !== 'air') return; if (this.tryRail(ev)) return;
    const g = groundAt(this.x, this.z);
    if (this.y <= g) { this.y = g; const hitN = -this.vy; const e = 0.5, dz = (groundAt(this.x + this.vx * 0.02, this.z + this.vz * 0.02) - g) / 0.02; void e; this.landed(Math.max(0, clamp(dz, -14, 3) - this.vy), ev, () => { this.mode = 'ground'; this.vy = clamp(dz, -14, 4); if (hitN > 16) { this.vx *= 0.8; this.vz *= 0.8; } const a = Math.atan2(this.vx, -this.vz); this.yaw = this.courseYaw + clamp(wrap(a - this.courseYaw), -1.35, 1.35); }); }
  }
  /** Judge the landing, name the trick, or bail. hit = speed into the snow. */
  private landed(hit: number, ev: Ev[], ok: () => void) {
    const nf = Math.round(this.flip / TAU), ferr = Math.abs(this.flip - nf * TAU), ns = Math.round(this.spin / Math.PI), serr = Math.abs(this.spin - ns * Math.PI);
    if (this.inv <= 0 && (ferr > 1.05 || serr > 1.12 || hit > 25)) { this.bail(ev, ferr > 1.05 ? 'Under-rotated' : serr > 1.12 ? 'Caught an edge' : 'Too flat'); return; }
    this.impact = clamp(hit / 11, 0.15, 1); if (Math.abs(ns) % 2) this.switchStance = !this.switchStance;
    ev.push({ t: 'land', v: hit, name: serr < 0.35 && ferr < 0.35 ? 'clean' : 'sketchy' });
    const air = this.airT, turns = Math.min(8, Math.abs(ns)), flips = Math.min(4, Math.abs(nf)); let best: Grab | null = null, bt = 0; for (const k in this.grabbed) { const v = this.grabbed[k as Grab]!; if (v > bt) { bt = v; best = k as Grab; } }
    const parts: string[] = []; let pts = 0;
    if (this.takeSwitch && (turns || flips || bt > 0.25)) { parts.push('Switch'); pts += 150; }
    if (flips) { const n = this.flip < 0 ? 'Backflip' : 'Frontflip'; parts.push(turns >= 2 && flips ? (flips > 1 ? 'Double cork' : 'Cork') : (flips > 1 ? ['', '', 'Double ', 'Triple ', 'Quad '][flips] : '') + n); pts += FLIP_PTS[flips]; }
    if (turns) { parts.push((flips ? '' : (this.spin > 0) !== this.takeSwitch ? 'Backside ' : 'Frontside ') + turns * 180); pts += SPIN_PTS[turns]; this.maxSpin = Math.max(this.maxSpin, turns * 180); }
    if (best && bt > 0.22) { parts.push(GRAB_NAME[best]); pts += 200 + Math.min(2, bt) * 500; }
    if (air > this.maxAir) this.maxAir = air;
    if (air > 1.1) { pts += (air - 1.1) * 450; if (!parts.length) parts.push('Big air'); }
    if (serr < 0.35 && ferr < 0.35 && pts > 400) pts *= 1.15;
    if (pts > 0) this.add(parts.join(' '), pts, ev); else if (this.comboT > 0) this.comboT = Math.max(this.comboT, 1.2);
    this.spin = this.flip = this.spinV = this.flipV = 0; this.grab = null; this.grabT = 0; ok();
  }

  // --- moving and hitting things ------------------------------------------------------------------
  private move(dt: number, ev: Ev[]) {
    this.x += this.vx * dt; this.z += this.vz * dt;
    const lo = BOUNDS.x0 + 1, hi = BOUNDS.x1 - 1.5;
    if (this.run !== 'mystic' && this.z > RIVER_Z) { if (this.x < lo) { this.x = lo; if (this.vx < 0) this.vx *= -0.3; } if (this.x > hi) { this.x = hi; if (this.vx > 0) this.vx *= -0.3; } }
    if (this.z < BOUNDS.z0) { this.z = BOUNDS.z0; this.vz = Math.abs(this.vz) * 0.3; }
    for (const b of this.sc.boxes) {
      if (this.y > b.y1 - 0.45 || this.y + 1.7 < b.y0) continue; const cx = clamp(this.x, b.x0, b.x1), cz = clamp(this.z, b.z0, b.z1); let dx = this.x - cx, dz = this.z - cz; const d2 = dx * dx + dz * dz; if (d2 >= RR * RR) continue;
      let pen: number; if (d2 > 1e-9) { const d = Math.sqrt(d2); dx /= d; dz /= d; pen = RR - d; } else { const l = this.x - b.x0, r = b.x1 - this.x, n = this.z - b.z0, s = b.z1 - this.z, m = Math.min(l, r, n, s); dx = m === l ? -1 : m === r ? 1 : 0; dz = dx ? 0 : m === n ? -1 : 1; pen = m + RR; }
      this.x += dx * pen; this.z += dz * pen; this.wall(dx, dz, ev); if (this.mode === 'fall') return 0;
    }
    return 0;
  }
  private wall(nx: number, nz: number, ev: Ev[], limit = 8.5) {
    const vn = this.vx * nx + this.vz * nz; if (vn >= 0) return;
    if (-vn > limit && this.inv <= 0) { this.vx -= 1.4 * vn * nx; this.vz -= 1.4 * vn * nz; this.vx *= 0.4; this.vz *= 0.4; this.bail(ev, 'Hit a wall'); return; }
    this.vx -= 1.15 * vn * nx; this.vz -= 1.15 * vn * nz; const f = 1 - Math.min(0.25, -vn * 0.03); this.vx *= f; this.vz *= f; if (-vn > 2) ev.push({ t: 'scrape', v: -vn });
    if (this.mode === 'ground') { const a = Math.atan2(this.vx, -this.vz); this.yaw = this.courseYaw + clamp(wrap(a - this.courseYaw), -1.35, 1.35); }
  }
  private hits2(dt: number, ev: Ev[]) {
    void dt; const sp = Math.hypot(this.vx, this.vz);
    for (const p of this.sc.posts) {
      if (p.gone) continue; const dx = this.x - p.x, dz = this.z - p.z; if (dx > 2.4 || dx < -2.4 || dz > 2.4 || dz < -2.4) continue; const d = Math.hypot(dx, dz), up = this.y - p.y; if (up > p.h) continue;
      if (d < p.r + RR) {
        if (p.soft) { p.gone = true; this.vx *= 0.94; this.vz *= 0.94; ev.push({ t: 'smash', v: sp, name: p.kind, x: p.x, z: p.z, id: p.id }); this.add('Smash', 60, ev, false); continue; }
        const nx = d > 1e-5 ? dx / d : 0, nz = d > 1e-5 ? dz / d : 1; this.x = p.x + nx * (p.r + RR); this.z = p.z + nz * (p.r + RR); this.wall(nx, nz, ev, 6.5); if (this.mode === 'fall') return;
      }
    }
    for (const m of this.sc.movers) {
      if (!m.on) continue; m.cd = Math.max(0, m.cd - dt); const dx = this.x - m.x, dz = this.z - m.z; if (dx * dx + dz * dz > 90) continue;
      const s = Math.sin(m.yaw), c = -Math.cos(m.yaw), l = dx * s + dz * c, w = dx * -c + dz * s, al = Math.abs(l), aw = Math.abs(w), up = this.y - m.y;
      if (al < m.hl + RR && aw < m.hw + RR && up < m.h) {
        if (up > m.h - 0.75 && this.mode === 'air' && this.vy < 0) { this.vy = 6.2; this.y = m.y + m.h; m.cd = 4; this.add(m.kind === 'plow' ? 'Plow hop' : m.soft ? 'Leapfrog' : 'Car hop', m.kind === 'plow' ? 900 : 500, ev); ev.push({ t: 'hop', v: 1, name: m.kind }); continue; }
        if (this.inv > 0) continue;
        if (m.soft) { this.vx *= 0.5; this.vz *= 0.5; this.bail(ev, m.kind === 'ped' ? 'Watch the people!' : 'Animal crossing'); ev.push({ t: 'smash', v: sp, name: m.kind, x: m.x, z: m.z, id: -1 }); m.cd = 4; return; }
        this.vx = m.vx * 0.8 + (dx > 0 ? 3 : -3); this.vz = m.vz * 0.8 + this.vz * 0.2; this.vy = 3; this.bail(ev, m.kind === 'plow' ? 'Plowed' : 'Traffic'); return;
      }
      if (m.cd <= 0 && sp > 9 && al < m.hl + 1.5 && aw < m.hw + 1.5 && up < m.h + 1.4) { m.cd = 5; this.near++; this.add(m.kind === 'plow' ? 'Plow near miss' : up > m.h - 0.3 ? 'Cleared it' : 'Near miss', m.kind === 'plow' ? 500 : 250, ev); ev.push({ t: 'near', v: sp, name: m.kind }); }
    }
    if (this.mode === 'ground') for (const h of this.sc.holes) if (Math.hypot(this.x - h.x, this.z - h.z) < h.r - 0.2 && this.inv <= 0) { ev.push({ t: 'splash', v: sp, x: h.x, z: h.z }); this.vx *= 0.3; this.vz *= 0.3; this.bail(ev, 'Went for a swim'); return; }
  }
  private pickups(ev: Ev[]) {
    const pr = this.mode === 'pipeAir' ? 1.9 : 1.5;
    for (const c of this.sc.coins) { if (c.got) continue; const dx = c.x - this.x, dz = c.z - this.z; if (dx > 2 || dx < -2 || dz > 2 || dz < -2) continue; if (dx * dx + dz * dz < pr * pr && Math.abs(c.y - this.y - 0.9) < 1.7) { c.got = true; this.coins++; this.coinRun = this.coinT > 0 ? this.coinRun + 1 : 0; this.coinT = 0.9; if (this.comboT > 0) this.comboT = Math.max(this.comboT, 1.1); ev.push({ t: 'coin', v: this.coinRun, x: c.x, z: c.z }); } }
  }

  // --- rails ------------------------------------------------------------------------------------------
  private tryRail(ev: Ev[]) {
    if (this.railCd > 0 || this.vy > 2.5) return false;
    for (let i = 0; i < this.sc.rails.length; i++) {
      const r = this.sc.rails[i]; if (Math.abs(r.ax - this.x) + Math.abs(r.az - this.z) > 45) continue; const dx = r.bx - r.ax, dy = r.by - r.ay, dz = r.bz - r.az, l2 = dx * dx + dz * dz, u = ((this.x - r.ax) * dx + (this.z - r.az) * dz) / l2; if (u < -0.02 || u > 0.97) continue;
      const px = r.ax + dx * u, pz = r.az + dz * u, py = r.ay + dy * u; if (Math.hypot(this.x - px, this.z - pz) > 0.85 || this.y > py + 0.45 || this.y < py - 0.55) continue;
      const len = Math.sqrt(l2), s = (this.vx * dx + this.vz * dz) / len; if (Math.abs(s) < 3) continue;
      const turns = Math.round(this.spin / Math.PI); if (Math.abs(this.flip - Math.round(this.flip / TAU) * TAU) > 1.2) { this.bail(ev, 'Under-rotated'); return true; }
      if (Math.abs(turns) >= 1 || this.airT > 1.1) this.landed(0, ev, () => {}); this.mode = 'rail'; this.rail = i; this.railU = Math.max(0, u); this.railV = s; this.railDist = 0; this.boardOff = 0; this.spin = this.flip = 0; this.grab = null; this.grabT = 0; this.butterSpin = 0; ev.push({ t: 'railOn', v: s }); return true;
    }
    return false;
  }
  private stepRail(c: Controls, jumpUp: boolean, dt: number, ev: Ev[]) {
    const r = this.sc.rails[this.rail], dx = r.bx - r.ax, dy = r.by - r.ay, dz = r.bz - r.az, len = Math.hypot(dx, dy, dz);
    this.railV += -G * dy / len * 0.8 * dt; this.railV -= Math.sign(this.railV) * 0.5 * dt; if (Math.abs(this.railV) < 9) this.railV += Math.sign(this.railV) * 4 * dt; this.railU += this.railV * dt / len; const d = Math.abs(this.railV) * dt; this.railDist += d; this.railMetres += d; this.comboT = Math.max(this.comboT, 1.5);
    const u = clamp(this.railU, 0, 1); this.x = r.ax + dx * u; this.y = r.ay + dy * u + 0.04; this.z = r.az + dz * u; const k = this.railV / len; this.vx = dx * k; this.vz = dz * k; this.vy = dy * k; this.yaw = Math.atan2(this.vx, -this.vz);
    if (c.jump) this.charge = Math.min(1, this.charge + dt / 0.5); const side = Math.abs(c.steer) > 0.3 ? Math.sign(c.steer) * Math.PI / 2 : 0; this.boardOff += (side - this.boardOff) * Math.min(1, dt * 9);
    this.nx *= 0.9; this.nz *= 0.9; this.ny = 1;
    if (jumpUp || this.railU <= 0 || this.railU >= 1) {
      if (this.railDist > 1.2) this.add(Math.abs(this.boardOff) > 0.8 ? 'Boardslide' : 'Rail', 150 + this.railDist * 55, ev); ev.push({ t: 'railOff', v: this.railDist }); this.railCd = 0.35; const pop = jumpUp ? 3.4 + 2.6 * this.charge : 1.6; this.rail = -1; this.takeOff(Math.max(0, this.vy) + pop, ev, jumpUp);
    }
  }

  // --- the half pipe: position is an arc length across the profile plus z ----------------------------
  private placePipe() { const p = pipeProfile(this.a); this.x = PIPE.x + p.dx; this.y = pipeFloor(this.z) + p.dy; }
  private stepPipe(c: Controls, jumpUp: boolean, dt: number, ev: Ev[]) {
    const p = pipeProfile(this.a), grade = clamp((pipeFloor(this.z + 1) - pipeFloor(this.z - 1)) / 2, 0.05, 0.4);
    let s = Math.hypot(this.va, this.vd), psi = Math.atan2(this.va, this.vd); psi = clamp(psi + this.steer * 2.1 * dt, -1.45, 1.45);
    if (Math.abs(p.ang) < 0.3 && Math.abs(this.steer) < 0.2) psi += (Math.sign(this.va || 1) * 1.02 - psi) * Math.min(1, dt * 1.2); // hold a good line wall to wall
    this.va = s * Math.sin(psi); this.vd = s * Math.cos(psi); this.va -= G * Math.sin(p.ang) * dt; this.vd += G * grade * Math.cos(p.ang) * dt;
    this.tuck += ((c.push > 0.4 ? 1 : 0) - this.tuck) * Math.min(1, dt * 6); this.brake += ((c.push < -0.4 ? 1 : 0) - this.brake) * Math.min(1, dt * 7);
    // pumping the transitions: crouch in the flat, extend on the wall
    const pump = Math.abs(p.ang) > 0.2 && this.va * p.ang > 0 && c.jump ? 3.2 : 0; s = Math.hypot(this.va, this.vd);
    const drag = 0.25 + 0.0042 * (1 - 0.3 * this.tuck) * s * s + this.brake * 7 - pump; const f = Math.max(0, s - drag * dt) / (s || 1); this.va *= f; this.vd *= f; if (this.vd > 8) this.vd -= (this.vd - 8) * 2.5 * dt;
    this.edge += (clamp(p.ang * 0.7 + this.steer * 0.6, -1, 1) - this.edge) * Math.min(1, dt * 7); if (c.jump) this.charge = Math.min(1, this.charge + dt / 0.6); else if (!jumpUp) this.charge = Math.max(0, this.charge - dt * 3);
    this.a += this.va * dt; this.z -= this.vd * dt; const q = pipeProfile(this.a); this.nx = -Math.sin(q.ang); this.ny = Math.cos(q.ang); this.nz = 0.1; this.yaw = psi; this.boardOff *= Math.exp(-dt * 10);
    if (Math.abs(this.a) >= PIPE_LIP && this.va * this.a > 0) {
      this.lipSide = Math.sign(this.a); this.a = this.lipSide * PIPE_LIP; const pop = 0.6 + 2.6 * this.charge; this.vy = Math.abs(this.va) * Math.sin(PIPE.lipAngle) + pop; if (this.vy > 12) this.vy = 12 + (this.vy - 12) * 0.35; this.pipeVy0 = this.vy; this.psi0 = psi; this.hits++; this.placePipe();
      this.airT = 0; this.takeY = this.y; this.airTop = this.y; this.spin = this.flip = this.spinTo = this.flipTo = 0; this.spinV = this.flipV = 0; this.grabbed = {}; this.grab = null; this.grabT = 0; this.takeSwitch = this.switchStance; this.mode = 'pipeAir'; this.charge = 0; this.pipeU = 0; ev.push({ t: 'jump', v: this.vy }); return;
    }
    this.placePipe();
  }
  private stepPipeAir(c: Controls, grabDown: boolean, dt: number, ev: Ev[]) {
    this.airT += dt; this.vy -= G * dt; this.z -= this.vd * dt; const lip = pipeFloor(this.z) + pipeProfile(this.a).dy; const room = this.vy < 0 ? (this.y - lip) / Math.max(1, -this.vy + 3) : 1; this.rotate(c, grabDown, dt, room);
    this.y += this.vy * dt; this.airTop = Math.max(this.airTop, this.y); this.pipeU = clamp(0.5 - this.vy / (2 * this.pipeVy0), 0, 1); const q = pipeProfile(this.a); this.x = PIPE.x + q.dx + this.lipSide * 0.5 * Math.sin(Math.PI * this.pipeU); this.edge *= Math.exp(-dt * 4);
    this.yaw = this.psi0 * (1 - 2 * this.pipeU); // up the wall, then nose back down it
    if (this.y <= lip && this.vy < 0) { const h = this.airTop - this.takeY; if (h > 2.2) this.add('Pipe air ' + Math.round(h * 3.28) + ' ft', h * 90, ev, false); const vy = this.vy; this.landed(2, ev, () => { this.mode = 'pipe'; this.a = this.lipSide * (PIPE_LIP - 0.05); this.va = this.lipSide * vy * 0.985; this.placePipe(); }); ev.push({ t: 'lip', v: h }); }
  }
  /** Rider frame for drawing in the pipe: up the wall / down the wall. Angle within the wall plane, 0 = down-pipe. */
  get inPipe() { return this.mode === 'pipe' || this.mode === 'pipeAir'; }

  private stepFall(dt: number, ev: Ev[]) {
    this.fallT += dt; const pipe = this.run === 'pipe'; const f = Math.exp(-dt * 1.5); this.vx *= f; this.vz *= f; this.vy -= G * dt; this.y += this.vy * dt; this.x += this.vx * dt; this.z += this.vz * dt;
    if (pipe) { const m = PIPE.flat + 1; this.x = clamp(this.x, PIPE.x - m, PIPE.x + m); } else { const v = this.mode; this.mode = 'air'; const i = this.inv; this.inv = 9; this.x -= this.vx * dt; this.z -= this.vz * dt; this.move(dt, ev); this.inv = i; this.mode = v; }
    const g = pipe ? pipeFloor(this.z) : groundAt(this.x, this.z); if (this.y < g) { this.y = g; this.vy = Math.abs(this.vy) > 3 ? -this.vy * 0.25 : 0; }
    if (this.fallT > 1.75) this.respawn(ev);
  }
  private finishCheck(ev: Ev[]) {
    if (this.run === 'pipe') { this.progress = clamp((PIPE.z0 - this.z) / (PIPE.z0 - PIPE.z1), 0, 1); if (this.z < PIPE.z1 && this.mode === 'pipe') this.end(ev); }
    else if (this.run === 'mystic') { this.progress = this.sled.s / SLED_LEN; if (this.sled.s >= SLED_LEN - 1 && this.mode === 'ground') this.end(ev); }
    else { this.progress = clamp((636 - this.z) / (636 - FINISH_Z), 0, 1); if (this.z < FINISH_Z && this.mode === 'ground') this.end(ev); }
  }
  private end(ev: Ev[]) {
    this.bank(ev); this.finished = true; if (this.run !== 'pipe' && this.run !== 'mystic') { const par = 62, b = Math.max(0, Math.round((par - this.time) * 60 / 10) * 10); this.score += b; } this.mode = 'done'; this.doneT = 0; this.sled.on = false;
    if (this.run === 'pipe') { this.vx = this.va * 0.4; this.vz = -this.vd; this.y = groundAt(this.x, this.z); } ev.push({ t: 'finish', v: this.score });
  }
  private coast(dt: number) {
    const sp = Math.hypot(this.vx, this.vz); this.brake += (1 - this.brake) * Math.min(1, dt * 4); const ns = Math.max(0, sp - 9 * dt); if (sp > 0) { this.vx *= ns / sp; this.vz *= ns / sp; }
    this.x += this.vx * dt; this.z += this.vz * dt; const g = this.run === 'pipe' ? pipeFloor(this.z) : groundAt(this.x, this.z); this.y = g; this.edge *= 0.97; this.nx *= 0.97; this.nz *= 0.97; this.ny = 1; this.charge = 0; this.tuck = 0; this.impact *= 0.97;
  }
}
