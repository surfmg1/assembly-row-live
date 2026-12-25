// How a snowboarder moves. Turns a RiderPose into joints, board, flex and loose-cloth values; knows nothing about meshes, so the player,
// boarding crews and far riders all share it. Rig frame: board points -z, chest faces +x (toe side), left foot in front. Riding switch the
// caller turns the group half round: travel is +z and everything that has a front mirrors in z.
import * as THREE from 'three';
import type { Grab, RiderPose } from './types';
import { CHEST, CLAV, FOOT, HAND, HEAD, HIPS, HOOD, LARM, LLEG, NECK, Rig, SPINE, TAIL, UARM, ULEG, X, Y, Z, clamp, mix, qa, qb, qc, quat, ss, vec, type Q4, type V3 } from './rider-rig';

// ---------------------------------------------------------------- springs: every pose channel is critically damped
const CH = ['hy', 'hx', 'hz', 'lean', 'side', 'pitch', 'twist', 'htwist', 'headY', 'headP', 'headR', 'knee', 'by', 'bx', 'bz', 'bRoll', 'bPitch', 'bYaw', 'lx', 'ly', 'lz', 'rx', 'ry', 'rz', 'gr',
  'fn', 'ft', 'snow', 'dl', 'dr', 'press', 'plant'] as const;
type Ch = typeof CH[number]; export type Pose = Record<Ch, number>;
const blank = (): Pose => { const o = {} as Pose; for (const k of CH) o[k] = 0; return o; };
const SPEED: Partial<Pose> = { hy: 15, hx: 12, hz: 9, lean: 9, side: 9, pitch: 11, twist: 8, htwist: 9, headY: 8, headP: 9, by: 14, bx: 12, bz: 12, bRoll: 12, bPitch: 12, bYaw: 12, lx: 8, ly: 7, lz: 8, rx: 7, ry: 6.5, rz: 7, gr: 14, fn: 22, ft: 22, snow: 16, dl: 7, dr: 7, press: 10, plant: 9 };

// ---------------------------------------------------------------- grabs. Written for a regular rider: hand 0 leads, 1 trails; x > 0 is the toe edge.
interface GrabDef { h: [number, number, number, number][]; a: Partial<Pose>; t: Partial<Pose>; elbow?: [number, number, number] }
const E = 0.137;
export const GRABS: Record<Grab, GrabDef> = {
  indy: { h: [[1, E, 0.010, 0.05]], a: { hy: 0.56, hx: -0.17, hz: 0.02, pitch: 0.95, side: 0.10, twist: 0.06, bRoll: 0.22, by: 0.13, bPitch: 0.06, lx: -0.22, ly: 1.24, lz: -0.68, knee: 0.55, headY: 1.10, headP: -0.05 }, t: { bPitch: -0.34, bYaw: -0.42, hz: 0.10, hy: 0.05, ly: 0.18, lz: -0.04, side: 0.08, bRoll: 0.12 } },
  melon: { h: [[0, -E, 0.010, -0.06]], a: { hy: 0.55, hx: -0.10, hz: 0.0, pitch: 0.62, side: -0.32, twist: 0.55, bRoll: -0.28, by: 0.14, bYaw: 0.22, rx: 0.12, ry: 1.24, rz: 0.66, knee: 0.35 }, t: { bPitch: -0.32, bYaw: 0.40, hz: 0.13, hy: 0.06, bRoll: -0.16, ry: 0.14 } },
  method: { h: [[0, -E, 0.012, -0.13]], a: { hy: 0.76, hx: 0.08, hz: 0.02, pitch: -0.10, side: -0.32, twist: 0.58, htwist: 0.22, bRoll: -0.98, bx: -0.32, by: 0.38, bYaw: 0.30, rx: 0.22, ry: 1.46, rz: 0.56, knee: 0.10, headP: -0.22, headY: 1.05 }, t: { bRoll: -0.42, by: 0.09, bx: -0.06, bYaw: 0.38, pitch: -0.30, ry: 0.14, rz: 0.06, hx: 0.05, side: -0.06 } },
  stalefish: { h: [[1, -E, 0.010, 0.11]], a: { hy: 0.55, hx: -0.02, hz: 0.04, pitch: 0.42, side: 0.42, twist: -0.42, bRoll: -0.32, by: 0.15, bYaw: -0.18, lx: 0.24, ly: 1.24, lz: -0.62, knee: 0.48, headY: 0.85 }, t: { bPitch: -0.36, bYaw: -0.30, hz: 0.11, hy: 0.05, ly: 0.18, bRoll: -0.12 } },
  nose: { h: [[0, 0.05, 0.03, -0.735]], a: { hy: 0.60, hz: -0.10, hx: -0.10, pitch: 0.60, side: -0.62, twist: 0.30, bPitch: 0.50, by: 0.16, bz: 0.06, rx: -0.02, ry: 1.28, rz: 0.66, headP: 0.12 }, t: { bPitch: 0.34, by: 0.05, hz: 0.04, ry: 0.16, bYaw: 0.14 } },
  tail: { h: [[1, 0.05, 0.03, 0.735]], a: { hy: 0.60, hz: 0.08, hx: -0.10, pitch: 0.56, side: 0.62, twist: -0.10, bPitch: -0.50, by: 0.16, bz: -0.06, lx: 0.12, ly: 1.26, lz: -0.66 }, t: { bPitch: -0.32, hz: 0.06, by: 0.04, ly: 0.18, bYaw: -0.16 } },
  mute: { h: [[0, E, 0.010, -0.10]], a: { hy: 0.56, hx: -0.15, hz: 0.0, pitch: 0.88, side: -0.12, twist: -0.08, bRoll: 0.16, by: 0.14, bYaw: -0.12, rx: -0.26, ry: 1.24, rz: 0.66, knee: 0.42, headY: 0.92 }, t: { bYaw: -0.62, bRoll: 0.10, bPitch: 0.10, twist: 0.10, ry: 0.20, hz: 0.04 } },
  roast: { h: [[1, -E, 0.008, 0.01]], elbow: [0.9, -0.1, 0.35], a: { hy: 0.50, hx: -0.12, hz: 0.02, pitch: 1.20, side: 0.02, twist: -0.12, bRoll: -0.08, by: 0.15, knee: 1.15, lx: 0.06, ly: 1.24, lz: -0.70, headY: 0.95, headP: 0.02 }, t: { bPitch: -0.34, bYaw: -0.24, hz: 0.12, hy: 0.05, ly: 0.16 } },
  japan: { h: [[0, E, 0.012, -0.20]], elbow: [0.4, -0.2, -0.9], a: { hy: 0.70, hx: 0.06, hz: 0.04, pitch: 0.28, side: -0.36, twist: 0.20, bRoll: -0.86, bx: -0.24, by: 0.30, bYaw: 0.34, rx: 0.02, ry: 1.46, rz: 0.60, knee: -0.05, headY: 0.95, headP: -0.18 }, t: { bRoll: -0.36, by: 0.10, bx: -0.08, pitch: -0.28, bYaw: 0.24, ry: 0.14, hx: 0.05 } },
  crail: { h: [[1, 0.115, 0.018, -0.52]], elbow: [0.7, 0.3, 0.6], a: { hy: 0.55, hx: -0.12, hz: -0.06, pitch: 1.02, side: -0.40, twist: 0.92, htwist: 0.3, bPitch: 0.30, bRoll: 0.16, by: 0.15, lx: -0.44, ly: 1.16, lz: -0.40, knee: 0.35, headY: 1.35 }, t: { bPitch: 0.26, bYaw: 0.40, hz: -0.05, ly: 0.18, hy: 0.04 } },
  seatbelt: { h: [[0, 0.110, 0.020, 0.60]], elbow: [0.8, 0.3, -0.5], a: { hy: 0.54, hx: -0.12, hz: 0.06, pitch: 1.00, side: 0.40, twist: -0.80, htwist: -0.2, bPitch: -0.36, bRoll: 0.14, by: 0.15, rx: -0.46, ry: 1.14, rz: 0.34, knee: 0.35, headY: 0.40 }, t: { bPitch: -0.24, bYaw: -0.30, hz: 0.05, ry: 0.20, hy: 0.04 } },
  rocket: { h: [[0, -0.110, 0.030, -0.640], [1, 0.110, 0.030, -0.640]], elbow: [0.25, -0.9, 0.55], a: { hy: 0.58, hz: 0.12, hx: -0.06, pitch: 0.80, side: -0.12, twist: 1.18, htwist: 0.5, bPitch: 0.62, by: 0.18, bz: 0.02, knee: 0.3, headY: 1.5, headP: -0.05 }, t: { bPitch: 0.34, by: 0.06, hz: 0.08, hy: 0.06, pitch: -0.10 } },
};
const GK: Record<string, { a: [Ch, number][]; t: [Ch, number][] }> = {}; for (const g in GRABS) { const d = GRABS[g as Grab]; GK[g] = { a: Object.entries(d.a) as [Ch, number][], t: Object.entries(d.t) as [Ch, number][] }; }

const EDGE_R = 0.045, ANKLE = vec(-0.045, 0.140, 0.275), ROLL = 0.24;          // foot sole above the snow at scale 1; the caller leans the group by this much per unit of edge
const FLEX0 = 0.10;                                                            // the board bends beyond this distance from its centre
export const bendAt = (z: number, fn: number, ft: number) => fn * Math.max(0, -z - FLEX0) ** 2 + ft * Math.max(0, z - FLEX0) ** 2;
const LIE = quat().setFromRotationMatrix(new THREE.Matrix4().makeBasis(vec(0, 1, 0), vec(0, 0, 1), vec(1, 0, 0))); // chest up, head uphill

/** Where the board and body ended up, for whoever draws them. */
export class Body {
  object = new THREE.Group(); inner = new THREE.Group(); board = new THREE.Group(); scale = 1;
  /** nose and tail bend of the board (y = f * d^2 past the bindings), for flexBoard() */
  flex = { value: new THREE.Vector2() }; hang = { value: new THREE.Vector2() };
  /** offset of a hanging strap end, in the rest frame */
  sway = { value: new THREE.Vector3() };
  /** gloves in the group's frame */
  hands = [vec(), vec()];
  /** gestures: glove targets in rig space with a weight each; head turn added on top */
  over = { lk: 0, rk: 0, l: vec(), r: vec(), headY: 0, hk: 0 };
  /** 0 tumble, 1 belly slide, 2 seat slide; undefined picks one to suit the speed */
  fallStyle: number | undefined = undefined;
  private cur = blank(); private vel = blank(); private tgt = blank(); private first = true; private airT = 0; private wasAir = false; private lastFall = -1; private prevY = 0; private flutter = 0; private hoodV = 0; private hoodA = 0; private hangV = new THREE.Vector2(); private swayV = vec(); private edgeP = 0; private edgeV = 0; private fk = 0; private rolls = 1; private yawF = 0;
  private pH = vec(); private hipQ = quat(); private torsoQ = quat(); private lt = vec(); private rt = vec(); private pole = vec(); private tow = vec(); private gp = [vec(), vec()]; private fallQ = quat(); private inv = new THREE.Matrix4(); private tmp = vec(); private tmp2 = vec(); private eul = new THREE.Euler(); private gk = 0;
  constructor(readonly rig: Rig) { this.object.add(this.inner); this.inner.add(rig.root, this.board); const c = this.cur; c.hy = 0.92; c.lx = c.rx = 0.1; c.ly = c.ry = 0.85; c.lz = -0.42; c.rz = 0.42; }
  setScale(s: number) { this.scale = s; this.rig.root.scale.setScalar(s); }
  private noise(t: number, s: number) { return Math.sin(t * 1.7 + s) * 0.5 + Math.sin(t * 3.1 + s * 2.3) * 0.3 + Math.sin(t * 5.3 + s * 4.1) * 0.2; }
  private L0 = (k: Ch, v: number, w: number) => this.to(k, v, w);
  private to(k: Ch, v: number, w: number) { this.tgt[k] += (v - this.tgt[k]) * w; }
  private bend(out: Q4, k: number, tw: number, sw: number, lean: number) { const c = this.cur; out.setFromAxisAngle(Y, tw * sw); out.multiply(qa.setFromAxisAngle(X, c.side * k * sw)); out.multiply(qa.setFromAxisAngle(Z, -(c.pitch - 0.13) * k)); out.premultiply(qa.setFromAxisAngle(Z, lean * mix(0.9, 0.45, k))); }
  private torso() {
    const R = this.rig; R.pos[HIPS].copy(this.pH); R.q[HIPS].copy(this.hipQ); R.carry(SPINE, HIPS); R.q[SPINE].copy(this.hipQ).slerp(this.torsoQ, 0.45); R.carry(CHEST, SPINE); R.q[CHEST].copy(this.torsoQ); R.carry(NECK, CHEST);
    for (let i = 0; i < 2; i++) { const c = CLAV + i * 4; R.carry(c, CHEST); R.q[c].copy(this.torsoQ); R.carry(c + 1, c, R.shoulder); }
  }
  private boardPoint(out: V3, x: number, y: number, z: number) { return out.set(x, y + bendAt(z, this.flex.value.x, this.flex.value.y), z).applyQuaternion(this.board.quaternion).add(this.board.position).divideScalar(this.scale); }

  update(p: RiderPose, dt: number) {
    dt = clamp(dt, 0.0001, 0.1); const T_ = this.tgt, R = this.rig, tmp = this.tmp, tmp2 = this.tmp2, pole = this.pole, scale = this.scale, board = this.board, inner = this.inner;
    if (p.carried) { this.carried(p, dt); return; }
    const time = p.time, sp = clamp(p.speed / 22), sw = p.switchStance ? -1 : 1, st = p.state, air = st === 'air', fall = st === 'fall', ride = st === 'ride'; this.airT = air ? this.airT + dt : 0;
    const vel = this.vel, cur = this.cur; if (air && !this.wasAir) { vel.hy += 2.6; vel.ly += 1.4; vel.ry += 1.8; } this.wasAir = air;
    const cr = clamp(p.crouch), e = clamp(p.edge, -1, 1), im = clamp(p.impact), toe = Math.max(0, e), heel = Math.max(0, -e), chat = ride ? sp * sp : 0, br = clamp(p.brake); for (const k of CH) T_[k] = 0;
    this.edgeV += ((e - this.edgeP) / dt - this.edgeV) * Math.min(1, dt * 14); this.edgeP = e;
    // ---- riding: low, hips over the back foot, shoulders half open to the hill. The leading arm hangs, the trailing one floats out as the balance pole.
    const a1 = 0.35 + 0.65 * sp, n1 = this.noise(time * 0.8, 1), n2 = this.noise(time * 0.65, 4), n3 = this.noise(time * 1.05, 9);
    T_.hy = 0.742 - 0.100 * sp - 0.225 * cr + 0.012 * n1 * a1; T_.hx = -0.115 - 0.035 * sp - 0.075 * cr + 0.012 * n3 * a1; T_.hz = 0.045 + 0.040 * sp + 0.022 * n2 * a1; T_.pitch = 0.36 + 0.24 * sp + 0.40 * cr + 0.03 * n3 * a1; T_.side = -0.10 - 0.09 * sp + 0.03 * n2; T_.twist = 0.86 + 0.14 * sp + 0.05 * n1 * a1; T_.htwist = 0.36; T_.headY = 1.46; T_.headP = -0.04 - 0.10 * cr; T_.knee = 0.34 + 0.10 * cr; T_.snow = ride ? 1 : 0;
    T_.lx = -0.50 + 0.03 * n2 * a1; T_.ly = 0.80 - 0.09 * sp - 0.18 * cr + 0.03 * n3 * a1; T_.lz = -0.27; T_.rx = 0.44 + 0.04 * n1 * a1; T_.ry = 0.95 - 0.08 * sp - 0.22 * cr + 0.045 * n2 * a1; T_.rz = 0.36 + 0.05 * sp;
    if (ride) {
      // between two edges the rider rises, floats the board across and sinks into the new one
      const cross = Math.exp(-((e / 0.32) ** 2)) * clamp(Math.abs(this.edgeV) / 2.6), d = Math.abs(e), deep = d * d * (0.5 + 0.5 * ss(0.15, 0.6, sp)); T_.hy += 0.125 * cross; T_.pitch -= 0.16 * cross; T_.ly += 0.10 * cross; T_.ry += 0.13 * cross; T_.rz += 0.05 * cross;
      // toe side: knees and hips driven over the edge, chest proud, trailing glove skims the snow
      const tk = toe * 0.35 + (toe > 0 ? deep : 0) * 0.65, hk = heel * 0.35 + (heel > 0 ? deep : 0) * 0.65;
      T_.bRoll += -0.44 * tk + 0.46 * hk; T_.fn += 0.05 * deep; T_.ft += 0.05 * deep;
      T_.lean += -0.40 * tk + 0.38 * hk; T_.hx += 0.17 * tk - 0.15 * hk; T_.hy -= 0.13 * tk + 0.125 * hk; T_.pitch += -0.02 * tk + 0.34 * hk; T_.twist += -0.04 * tk + 0.10 * hk; T_.side += 0.16 * tk - 0.06 * hk; T_.htwist += 0.10 * tk; T_.knee -= 0.12 * tk; T_.hz -= 0.03 * d;
      T_.lx += 0.46 * tk - 0.04 * hk; T_.ly += 0.26 * tk + 0.02 * hk; T_.lz -= 0.52 * tk; T_.rx += 0.10 * tk + 0.06 * hk; T_.ry += -0.34 * tk + 0.12 * hk; T_.rz += -0.04 * tk + 0.02 * hk;
      const fast = ss(0.22, 0.5, sp); T_.dr += ss(0.62, 0.95, toe) * fast; T_.dl += ss(0.62, 0.95, heel) * fast;
      const w = clamp(p.wall ?? 0, -1, 1); if (w) { const a = Math.abs(w), wt = Math.max(0, w), wh = Math.max(0, -w); T_.lean += -0.42 * wt + 0.42 * wh; T_.hx += 0.10 * wt - 0.10 * wh; T_.hy -= 0.12 * a; T_.pitch += 0.12 * a; T_.dr += ss(0.4, 0.9, wt); T_.dl += ss(0.4, 0.9, wh); T_.ly += 0.32 * wt; T_.ry += 0.28 * wh; T_.fn += 0.05 * a; T_.ft += 0.05 * a; }
      const pw = clamp(p.powder ?? 0) * (1 - 0.6 * d); if (pw) { T_.hz += 0.125 * pw; T_.side += 0.20 * pw; T_.bPitch += 0.17 * pw; T_.by += 0.045 * pw; T_.hy += 0.015 * pw; T_.pitch -= 0.10 * pw; this.to('lx', -0.40, pw); this.to('ly', 1.08 + 0.05 * n2, pw); this.to('lz', -0.50, pw); this.to('rx', 0.50, pw); this.to('ry', 1.00 - 0.05 * n1, pw); this.to('rz', 0.50, pw); T_.fn += 0.12 * pw; }
      // chatter: tips flap, body soaks it up
      if (chat) { const n = Math.sin(time * 41) * Math.sin(time * 17.3 + 1); T_.hy += n * 0.012 * chat; T_.ly += Math.sin(time * 23 + 1) * 0.013 * chat; T_.ry += Math.sin(time * 26) * 0.016 * chat; T_.fn += 0.05 * chat * Math.max(0, Math.sin(time * 37)); T_.ft += 0.03 * chat * Math.max(0, Math.sin(time * 31 + 2)); }
    }
    // braking: the caller swings the board across; sit away from the travel, eyes stay on it
    if (br > 0.001 && !air && !fall) { T_.lean += 0.32 * br; T_.hx -= 0.13 * br; T_.hy -= 0.15 * br; T_.hz -= 0.08 * br; T_.side += 0.18 * br; T_.pitch += 0.26 * br; T_.headY -= 1.34 * br; T_.twist -= 0.72 * br; T_.htwist -= 0.32 * br; this.to('lx', 0.26, br); this.to('ly', 0.74, br); this.to('lz', -0.50, br); this.to('rx', 0.10, br); this.to('ry', 0.98, br); this.to('rz', 0.62, br); T_.bRoll += 0.22 * br; T_.fn += 0.04 * br; T_.ft += 0.04 * br; }
    if (im > 0.001) { T_.hy -= 0.25 * im; T_.hx -= 0.05 * im; T_.pitch += 0.36 * im; T_.ly -= 0.10 * im; T_.ry -= 0.20 * im; T_.lz -= 0.07 * im; T_.rz += 0.08 * im; T_.knee += 0.22 * im; T_.fn += 0.13 * im; T_.ft += 0.13 * im; T_.dl *= 1 - im; T_.dr *= 1 - im; }
    const sm = clamp(p.stomp ?? 0); if (sm > 0.001 && ride) { const b = Math.sin(time * 15); T_.hy += -0.03 * sm; T_.pitch += (-0.12 - 0.04 * b) * sm; T_.headP += (0.10 + 0.12 * b) * sm; T_.dl *= 1 - sm; T_.dr *= 1 - sm; this.to('rx', 0.36, sm); this.to('ry', 1.17 + 0.09 * b, sm); this.to('rz', 0.24, sm); this.to('lx', -0.42, sm); this.to('ly', 0.86, sm); this.to('lz', -0.44, sm); }
    if (st === 'grind') {
      const s = clamp(p.slide ?? 0, -1, 1) * sw, a = Math.abs(s), face = Math.max(0, -s), blind = Math.max(0, s), w = time * 1.6, q1 = this.noise(w, 1), q2 = this.noise(w * 1.15, 5);
      T_.hy = 0.735 - 0.2 * cr; T_.hx = -0.10; T_.hz = 0.0; T_.pitch = 0.26 + 0.3 * cr; T_.side = -0.04; T_.twist = 0.78; T_.htwist = 0.28; T_.lx = -0.38 + q1 * 0.05; T_.ly = 1.00 + q2 * 0.10; T_.lz = -0.50; T_.rx = 0.46 + q2 * 0.05; T_.ry = 1.10 - q2 * 0.10; T_.rz = 0.46; T_.lean = this.noise(time * 1.8, 2) * 0.06; T_.headP = -0.18;
      if (a) { // the caller has turned the board across the rail: shoulders fight back towards the travel, knees soft, arms along the board
        T_.hy -= 0.075 * a; T_.pitch += 0.14 * a; T_.knee += 0.42 * a; T_.hx += -0.03 * face + 0.05 * blind; T_.twist = mix(T_.twist, face > 0 ? 0.02 : 1.02, a); T_.htwist = mix(T_.htwist, face > 0 ? 0.0 : 0.34, a); T_.headY = mix(T_.headY, face > 0 ? 0.05 : 2.05, a);
        this.to('lx', (face > 0 ? 0.26 : -0.34) + q1 * 0.05, a); this.to('ly', 0.98 + q2 * 0.10, a); this.to('lz', face > 0 ? -0.66 : -0.52, a); this.to('rx', (face > 0 ? 0.04 : 0.44) - q1 * 0.05, a); this.to('ry', 1.14 - q2 * 0.10, a); this.to('rz', face > 0 ? 0.64 : 0.36, a); }
    }
    // presses and butters: weight on one end, that end of the board flat and bent, the other high
    const pr = ride || st === 'grind' ? clamp(p.press ?? 0, -1, 1) : 0, ap = Math.abs(pr); if (ap > 0.001) { T_.press = pr; T_.hz = mix(T_.hz, 0, ap) - 0.21 * pr; T_.side = mix(T_.side, 0, ap) + 0.14 * pr; T_.bPitch = -0.235 * pr; T_.fn += 0.36 * Math.max(0, pr); T_.ft += 0.36 * Math.max(0, -pr); this.to('hy', 0.74, ap); this.to('lx', -0.30, ap); this.to('rx', 0.36, ap); this.to('ly', pr > 0 ? 0.90 : 1.36, ap); this.to('lz', -0.54, ap); this.to('ry', pr > 0 ? 1.38 : 0.92, ap); this.to('rz', 0.54, ap); }
    if (air) {
      const ext = Math.exp(-this.airT / 0.16), k = 1 - ext, w = 1 - 0.8 * ss(0.1, 0.5, Math.abs(p.spin) + Math.abs(p.flip)); T_.hy = mix(0.95, 0.70, k); T_.hx = mix(-0.08, -0.13, k); T_.hz = 0.02; T_.pitch = 0.16 + 0.34 * k; T_.side = -0.06; T_.twist = 0.72; T_.htwist = 0.28; T_.lean = e * -0.08; T_.lx = -0.30 + 0.04 * n1 * w; T_.ly = 0.94 + 0.05 * n2 * w; T_.lz = -0.52; T_.rx = 0.34 + 0.04 * n3 * w; T_.ry = 1.18 + 0.05 * n1 * w; T_.rz = 0.52; T_.headP = -0.14; T_.by = 0.06 * k; T_.bPitch = 0.10 * k + 0.20 * ext; T_.ft = 0.20 * ext; T_.fn = -0.03 * k; T_.knee = 0.42; T_.headY = 1.34;
      const s = clamp(p.spin / 7, -1, 1), f = clamp(Math.abs(p.flip) / 6), c = clamp((p.cork ?? 0) / 6, -1, 1);
      if (s) { const a = Math.abs(s); T_.twist += -s * 0.42; T_.headY += -s * 0.36; T_.side += s * 0.05; T_.lx += 0.20 * a - s * 0.08; T_.lz += 0.26 * a; T_.ly -= 0.14 * a; T_.rx += 0.12 * a + s * 0.10; T_.rz -= 0.24 * a; T_.ry -= 0.28 * a; T_.hy -= 0.05 * a; }
      if (f) { T_.hy -= 0.17 * f; T_.pitch += 0.42 * f; T_.lx += 0.18 * f; T_.rx += 0.16 * f; T_.ly -= 0.18 * f; T_.ry -= 0.30 * f; T_.lz += 0.22 * f; T_.rz -= 0.20 * f; T_.headP += p.flip > 0 ? 0.30 * f : -0.30 * f; T_.headY -= 0.3 * f; }
      if (c) { const a = Math.abs(c); T_.hy -= 0.09 * a; T_.side -= 0.34 * c; T_.pitch += 0.18 * a; T_.headR += 0.30 * c; T_.lean += 0.12 * c; T_.lx += 0.10 * a; T_.ly -= 0.20 * a; T_.lz += 0.12 * a; T_.ry += 0.14 * a; T_.rz -= 0.10 * a; }
    }
    // grabs: the board tweaks, the torso folds, the glove is pinned to the edge further down
    const g = p.grab, gt = air || p.plant ? ss(0, 1, clamp(p.grabT)) : 0, pl = clamp(p.plant ?? 0); let gd = g && gt > 0 ? GRABS[g] : null, gw = gd ? gt : 0;
    if (gd) { const K = GK[g!], tw = clamp(p.tweak ?? 0) * gt; for (let i = 0; i < K.a.length; i++) this.to(K.a[i][0], K.a[i][1], gt); for (let i = 0; i < K.t.length; i++) T_[K.t[i][0]] += K.t[i][1] * tw; }
    // hand plant: the whole figure is turned over the trailing glove, which stays at the group's origin; the other hand holds the heel edge
    if (pl > 0 && !fall) {
      T_.plant = pl; T_.snow = 0; if (!gd) { gd = GRABS.melon; gw = pl; } this.to('hy', 0.66, pl); this.to('hx', -0.06, pl); this.to('hz', 0.03, pl); this.to('pitch', 0.30, pl); this.to('side', -0.20, pl); this.to('twist', 0.50, pl); this.to('bRoll', -0.34, pl); this.to('by', 0.12, pl); this.to('bYaw', 0.35, pl); this.to('bPitch', -0.30 * clamp(0.5 + (p.tweak ?? 0)), pl); this.to('headY', 1.0, pl); this.to('headP', 0.35, pl);
      this.to('rx', 0.02, pl); this.to('ry', 1.80, pl); this.to('rz', 0.30, pl); }
    if (st === 'idle') {
      const w = Math.sin(time * 0.42), br2 = Math.sin(time * 1.35); T_.hy = 0.955 + br2 * 0.003; T_.hx = -0.075; T_.hz = 0.048 * w; T_.pitch = 0.02 + br2 * 0.012; T_.twist = 0.10 + 0.05 * w; T_.htwist = 0.05; T_.side = -0.035 * w; T_.headY = 0.10 + p.look * 0.85 + 0.10 * this.noise(time * 0.35, 2); T_.headP = 0.03 + 0.05 * this.noise(time * 0.3, 7); T_.headR = 0.05 * w; T_.knee = 0.20;
      T_.lx = 0.10 + 0.02 * br2; T_.ly = 0.80; T_.lz = -0.40; T_.rx = 0.08 - 0.02 * br2; T_.ry = 0.80; T_.rz = 0.40;
      const cy = time % 11, adj = ss(4.2, 4.9, cy) * ss(7.0, 6.2, cy); if (adj > 0) { T_.rx = mix(T_.rx, 0.235 + 0.01 * Math.sin(time * 9), adj); T_.ry = mix(T_.ry, 1.50, adj); T_.rz = mix(T_.rz, 0.115, adj); T_.headP += 0.10 * adj; }          // settles the goggles now and then
    } else if (st === 'cheer') { const b = Math.abs(Math.sin(time * 7.2)); T_.hy = 0.90 + 0.045 * b; T_.hx = -0.08; T_.hz = 0; T_.side = 0; T_.pitch = -0.02; T_.twist = 0.30; T_.headY = 0.55 + p.look * 0.4; T_.headP = -0.22; T_.rx = 0.12; T_.ry = 1.62 + 0.20 * b; T_.rz = 0.30; T_.lx = 0.26; T_.ly = 1.02 + 0.08 * b; T_.lz = -0.44; T_.gr = 1; }
    else T_.headY += -p.look * 0.35;
    // about to go down: upright, arms turning like mills, one hip out
    const sc = clamp(p.scared ?? 0); if (sc > 0.001 && !fall) { const w = time * 13, b = Math.sin(time * 7.5); this.to('hy', 0.87 - 0.05 * b, sc); this.to('hx', -0.02 + 0.09 * b, sc); this.to('pitch', 0.05 - 0.24 * b, sc); this.to('side', 0.18 * Math.sin(time * 5.3), sc); this.to('twist', 0.75 + 0.2 * Math.sin(time * 6), sc); this.to('headP', 0.05, sc); T_.lean += 0.12 * b * sc; T_.dl *= 1 - sc; T_.dr *= 1 - sc;
      this.to('lx', -0.18 + 0.32 * Math.sin(w), sc); this.to('ly', 1.26 + 0.42 * Math.cos(w), sc); this.to('lz', -0.46, sc); this.to('rx', 0.34 + 0.30 * Math.sin(w + 2.4), sc); this.to('ry', 1.26 + 0.42 * Math.cos(w + 2.4), sc); this.to('rz', 0.40, sc); }
    // busted: stands up straight, palms at ear height, looks at the boots
    const cg = clamp(p.caught ?? 0); if (cg > 0.001 && !fall) { const b = Math.sin(time * 1.7); this.to('hy', 0.925, cg); this.to('hx', -0.075, cg); this.to('hz', 0.01 * b, cg); this.to('lean', 0, cg); this.to('bRoll', 0, cg); this.to('pitch', 0.06, cg); this.to('side', 0, cg); this.to('twist', 0.42, cg); this.to('htwist', 0.05, cg); this.to('headY', 0.25 + 0.15 * b, cg); this.to('headP', -0.20, cg); T_.dl *= 1 - cg; T_.dr *= 1 - cg; this.to('lx', -0.10, cg); this.to('ly', 1.64 + 0.012 * b, cg); this.to('lz', -0.50, cg); this.to('rx', 0.28, cg); this.to('ry', 1.62 - 0.012 * b, cg); this.to('rz', 0.42, cg); }
    // towing: both hands on the handle, weight thrown back against the rope
    const tow = this.tow; let towK = 0; if (p.tow && !fall) {
      this.object.updateWorldMatrix(true, false); this.inv.copy(this.object.matrixWorld).invert(); tow.copy(p.tow).applyMatrix4(this.inv).divideScalar(scale); towK = 1; const a = Math.atan2(-tow.z * sw, tow.x + 0.05); T_.hy = 0.70 - 0.14 * cr; T_.hz = 0.21; T_.hx = -0.13 + (toe - heel) * 0.1; T_.side = 0.46; T_.bPitch = 0.05; T_.by = 0.038; T_.pitch = 0.12 + 0.3 * cr; T_.twist = clamp(a * 0.62, -0.6, 1.0); T_.htwist = 0.3; T_.headP = -0.05; T_.knee = 0.3; T_.lean *= 0.6; T_.bRoll *= 0.6; T_.dl = T_.dr = 0; }
    // ---- falls
    let tum = 0, lie = 0, sit = 0, prone = 0, kneel = 0, yaw = 0; if (fall) {
      const t = p.fallT; if (t < this.lastFall || this.lastFall < 0) { this.first = this.lastFall >= 0; const r = Math.abs(Math.sin(p.time * 91.7) * 4375.85) % 1, v = p.speed; this.fk = this.fallStyle ?? (v < 7 ? (r < 0.75 ? 2 : 1) : v < 13 ? (r < 0.4 ? 1 : r < 0.75 ? 2 : 0) : r < 0.62 ? 0 : 1); this.rolls = v > 17 ? 2 : 1; } this.lastFall = t; T_.snow = 0; T_.side = 0; T_.hz = 0; T_.dl = T_.dr = 0; T_.htwist = 0.1;
      const L0 = this.L0;
      if (this.fk === 0) { // over the nose, onto the back, then sitting in the snow
        tum = 1 - ss(1.0, 1.35, t); lie = ss(0.62, 1.12, t); sit = ss(1.6, 2.15, t); const fl = tum * ss(0.02, 0.2, t), w = time * 9.5;
        T_.hy = mix(0.80, 0.62, ss(0, 0.3, t)) + 0.10 * Math.sin(w * 0.8); T_.hx = -0.10; T_.pitch = 0.35 + fl * 0.55 * Math.sin(w * 0.7 + 1); T_.side = fl * 0.4 * Math.sin(w * 0.9); T_.twist = fl * 0.6 * Math.sin(w * 0.6 + 2); T_.headY = 0.3 + fl * 0.4 * Math.sin(w * 0.5); T_.headP = fl * 0.35 * Math.sin(w * 0.8 + 1); T_.knee = 0.4;
        T_.lx = 0.20 + 0.35 * Math.sin(w); T_.ly = 1.15 + 0.38 * Math.cos(w * 1.1); T_.lz = -0.50 + 0.15 * Math.sin(w * 1.3); T_.rx = 0.10 + 0.35 * Math.sin(w + 2.2); T_.ry = 1.10 + 0.40 * Math.cos(w * 0.95 + 1); T_.rz = 0.50 + 0.15 * Math.cos(w * 1.2);
        L0('bRoll', mix(0.10, 0.62, sit), lie); L0('pitch', mix(-1.18, 0.36, sit), lie); L0('hy', mix(0.115, 0.135, sit), lie); L0('hx', mix(-0.72, -0.60, sit), lie); T_.side *= 1 - lie; T_.twist *= 1 - lie; L0('headY', 0.15 + Math.sin(time * 1.5) * 0.4 * sit, lie); L0('headP', mix(0.25, 0.05, sit), lie);
        L0('lx', mix(-1.02, -0.62, sit), lie); L0('ly', mix(0.10, 0.09, sit), lie); L0('lz', mix(-0.60, -0.42, sit), lie); L0('rx', mix(-1.10, -0.34, sit), lie); L0('ry', mix(0.12, 0.50, sit), lie); L0('rz', mix(0.58, 0.24, sit), lie);
      } else if (this.fk === 1) { // catches the toe edge: down on the chest, board whips up behind, slides head first, gets to the knees
        prone = ss(0.06, 0.36, t); kneel = ss(1.55, 2.1, t); yaw = ss(0.10, 0.50, t) * 1.45; const whip = ss(0.26, 0.48, t) * ss(1.05, 0.62, t), b = Math.sin(time * 19) * (1 - ss(0.5, 1.4, t)), P1 = prone, K1 = kneel;
        L0('hy', mix(0.150 + 0.02 * b + 0.05 * whip, 0.47, K1), P1); L0('hx', mix(0.66, 0.24, K1), P1); L0('pitch', mix(1.52 - 0.30 * whip, 0.86, K1), P1); L0('twist', 0.12 * Math.sin(time * 3) * (1 - K1), P1); L0('headY', 0.35 * Math.sin(time * 2.2) * K1, P1); L0('headP', mix(0.05, -0.55 + 0.1 * Math.sin(time * 9), K1), P1); L0('bRoll', mix(-1.30 - 0.75 * whip, -1.12, K1), P1); L0('by', 0.50 * whip, P1); L0('bx', 0.24 * whip, P1); L0('knee', 0.25, P1); T_.side = 0.10 * b;
        L0('lx', mix(1.36, 0.60, K1), P1); L0('ly', 0.10 + 0.05 * Math.max(0, b), P1); L0('lz', mix(-0.40, -0.27, K1), P1); L0('rx', mix(1.18, 0.56, K1), P1); L0('ry', 0.10 + 0.08 * whip, P1); L0('rz', mix(0.55, 0.30, K1), P1);
      } else { // the board washes out: down on the seat, board first, hands braking behind
        lie = ss(0.02, 0.26, t); sit = mix(0.42, 1, ss(1.05, 1.6, t)); yaw = ss(0.05, 0.40, t) * 1.35 * (1 - 0.35 * ss(1.0, 1.7, t)); const b = Math.sin(time * 21) * (1 - ss(0.6, 1.3, t)), s2 = ss(1.05, 1.6, t), wipe = ss(1.7, 2.0, t);
        L0('bRoll', mix(0.34, 0.62, s2) + 0.05 * b, lie); L0('pitch', mix(-0.52, 0.34, s2), lie); L0('hy', 0.135 + 0.018 * Math.max(0, b), lie); L0('hx', mix(-0.66, -0.58, s2), lie); L0('twist', 0.10, lie); L0('headY', 0.1 + 0.3 * Math.sin(time * 5) * s2, lie); L0('headP', mix(0.0, -0.25, s2), lie);
        L0('lx', mix(-1.02, -0.80, s2), lie); L0('ly', 0.09 + 0.04 * b, lie); L0('lz', mix(-0.46, -0.40, s2), lie); L0('rx', mix(-0.98, mix(-0.22, -0.26, wipe), s2), lie); L0('ry', mix(0.10, mix(0.46, 0.80, wipe), s2) - 0.04 * b, lie); L0('rz', mix(0.52, mix(0.26, 0.10, wipe), s2), lie); }
    } else { this.lastFall = -1; this.yawF = 0; }
    // ---- springs
    if (this.first) { for (const k of CH) { cur[k] = T_[k]; vel[k] = 0; } this.first = false; }
    else for (const k of CH) { const w = (SPEED[k] ?? 10) * (gt > 0 && (k === 'hy' || k === 'pitch' || k === 'side') ? 1.25 : prone > 0 && t_fast(k) ? 1.6 : 1), d = cur[k] - T_[k], q = (vel[k] + w * d) * dt, x = Math.exp(-w * dt); vel[k] = (vel[k] - w * q) * x; cur[k] = T_[k] + (d + q) * x; }
    const C = cur, flex = this.flex.value; if (sw > 0) flex.set(C.fn, C.ft); else flex.set(C.ft, C.fn);
    // ---- board: rolled on its edge it stands on that edge; in the snow it pivots about the edge that digs in
    board.visible = true; const roll = C.bRoll; board.position.set(C.bx, C.by + C.snow * 0.128 * Math.abs(Math.sin(roll)), C.bz * sw); board.quaternion.setFromEuler(this.eul.set(C.bPitch * sw, C.bYaw * sw, roll, 'YXZ'));
    if (lie > 0) { tmp.set(-0.125, 0, 0).applyQuaternion(board.quaternion); board.position.x += (-0.125 - tmp.x) * lie; board.position.y += (0.02 - tmp.y) * lie; }
    if (prone > 0) { tmp.set(0.135, 0, 0).applyQuaternion(board.quaternion); board.position.y += (0.0 - tmp.y) * prone; }
    if (Math.abs(C.press) > 0.01) { let lo = 9; for (let i = -7; i <= 7; i++) { const z = i * 0.1; lo = Math.min(lo, tmp.set(0, bendAt(z, flex.x, flex.y), z).applyQuaternion(board.quaternion).y); } board.position.y -= lo; }
    // ---- feet are bolted to it
    for (let i = 0; i < 2; i++) { const f = FOOT + i * 3, s = i ? 1 : -1, fk = i ? flex.y : flex.x, d = ANKLE.z - FLEX0; R.pos[f].set(ANKLE.x * scale, EDGE_R + (ANKLE.y - EDGE_R) * scale + fk * d * d, ANKLE.z * s).applyQuaternion(board.quaternion).add(board.position).divideScalar(scale); R.q[f].copy(board.quaternion); if (fk) R.q[f].multiply(qa.setFromAxisAngle(X, -s * 2 * d * fk)); }
    // ---- hips and spine. lean tips the whole body about the board's long axis.
    const lean = C.lean, sl = Math.sin(lean), cl = Math.cos(lean), pH = this.pH, hipQ = this.hipQ, torsoQ = this.torsoQ; pH.set(C.hx, C.hy, C.hz * sw); { const x = pH.x, y = pH.y; pH.x = x * cl - y * sl; pH.y = x * sl + y * cl; }
    const twist = C.twist, legRoom = 1 - clamp((0.75 - pH.y) / 0.5) * 0.25; this.bend(hipQ, prone > 0 ? mix(0.42 * legRoom, 0.96, prone) : 0.42 * legRoom, C.htwist, sw, lean); this.bend(torsoQ, 1, twist, sw, lean);
    // a grab pulls the whole upper body until the gloves really reach the edge
    this.torso(); let mask = 0;
    if (gd && gw > 0) {
      for (let n = 0; n < gd.h.length; n++) { const h = gd.h[n], i = sw > 0 ? h[0] : 1 - h[0]; if (pl > 0 && h[0] === 1) continue; mask |= 1 << i; this.boardPoint(this.gp[i], h[1], h[2], h[3] * sw); }
      for (let it = 0; it < 5; it++) { let worst = 0; for (let i = 0; i < 2; i++) { if (!(mask & (1 << i))) continue; const a = UARM + i * 4; tmp.copy(this.gp[i]).sub(R.pos[a]); const d = tmp.length(), need = d - (R.max(a) * 0.985 + 0.080); if (need > worst) { worst = need; tmp2.copy(tmp).multiplyScalar(need / d * gw * 1.02); } } if (worst <= 0) break; pH.add(tmp2); this.torso(); }
    }
    // hips never sit through the boots
    for (let i = 0; i < 2; i++) { const f = FOOT + i * 3; tmp.copy(R.rest[ULEG + i * 3]).sub(R.rest[HIPS]).applyQuaternion(hipQ).add(pH).sub(R.pos[f]); const d = tmp.length(), max = R.max(ULEG + i * 3) * 0.996, min = 0.30; if (d > max) pH.addScaledVector(tmp, (max - d) / d); else if (d < min && !fall) pH.addScaledVector(tmp, (min - d) / d * 0.5); } this.torso();
    // ---- legs
    for (let i = 0; i < 2; i++) { const h = ULEG + i * 3, s = i ? 1 : -1; R.carry(h, HIPS); R.q[h].copy(hipQ); pole.set(1, 0.12, s * C.knee).applyQuaternion(board.quaternion); if (lie > 0) pole.lerp(tmp.set(0.35, 1, s * 0.35), lie * 0.8); if (prone > 0) pole.lerp(tmp.set(0.5, -1, s * 0.3), prone * 0.8); tmp2.copy(R.pos[FOOT + i * 3]); R.reach(h, tmp2, pole); R.pos[FOOT + i * 3].copy(tmp2); }
    // ---- arms: targets are in rig space; in switch the leading hand is the right one
    const lt = this.lt, rtg = this.rt; if (sw > 0) { lt.set(C.lx, C.ly, C.lz); rtg.set(C.rx, C.ry, C.rz); } else { rtg.set(C.lx, C.ly, -C.lz); lt.set(C.rx, C.ry, -C.rz); }
    if (!fall && st !== 'idle') { const x = lean * 0.75, s = Math.sin(x), c = Math.cos(x); this.tip(lt, s, c); this.tip(rtg, s, c); }
    if (C.dl > 0.01 || C.dr > 0.01) { const lead = sw > 0 ? lt : rtg, trail = sw > 0 ? rtg : lt, sy = Math.tan(ROLL * e), b = 0.012 * Math.sin(time * 29); if (C.dl > 0.01) { const y = -0.76 * sy; lead.lerp(tmp.set(-0.76, y + 0.075 + b, -0.20 * sw), clamp(C.dl)); } if (C.dr > 0.01) { const y = 0.70 * sy; trail.lerp(tmp.set(0.70, y + 0.075 + b, 0.22 * sw), clamp(C.dr)); } }
    if (mask) for (let i = 0; i < 2; i++) if (mask & (1 << i)) { const v = i ? rtg : lt, a = R.pos[UARM + i * 4]; tmp.copy(this.gp[i]).sub(a); const d = tmp.length(); tmp.multiplyScalar((d - 0.080) / d).add(a); v.lerp(tmp, ss(0.05, 0.8, gw)); }
    if (towK) for (let i = 0; i < 2; i++) { const v = i ? rtg : lt, s = i ? 1 : -1, a = R.pos[UARM + i * 4]; tmp2.copy(tow); tmp2.x += 0.02; tmp2.addScaledVector(tmp.set(0, 0, 1).applyQuaternion(torsoQ), s * 0.075); tmp.copy(tmp2).sub(a); const d = tmp.length(); v.copy(a).addScaledVector(tmp, (d - 0.085) / d); }
    const O = this.over; if (O.lk > 0.001) lt.lerp(O.l, O.lk); if (O.rk > 0.001) rtg.lerp(O.r, O.rk);
    for (let i = 0; i < 2; i++) {
      const c = CLAV + i * 4, a = c + 1, s = i ? 1 : -1, v = i ? rtg : lt; tmp.copy(v).sub(R.pos[a]); const lift = clamp(tmp.y / 0.5, -0.4, 1); R.q[c].copy(torsoQ).multiply(qa.setFromAxisAngle(X, -s * lift * 0.34)); R.carry(a, c, R.shoulder);
      pole.set(-0.62 - Math.max(0, lift) * 0.2, -0.62 + Math.max(0, lift) * 0.5, s * 0.55); if (cg > 0) pole.lerp(tmp.set(-0.1, -1, s * 0.7), cg); if (mask & (1 << i)) { const eb = gd!.elbow; if (eb) pole.set(eb[0], eb[1], eb[2] * sw); else pole.set(-0.3, 0.25, s * 0.9); if (eb && gd!.h.length > 1) pole.z = Math.abs(eb[2]) * s; } pole.applyQuaternion(torsoQ); if (prone > 0) pole.lerp(tmp.set(-0.2, 0.5, s), prone); R.reach(a, v, pole); const h = a + 2; R.q[h].copy(R.q[a + 1]); if (i && C.gr > 0.01) R.q[h].premultiply(qa.setFromAxisAngle(tmp.copy(R.pos[h]).sub(R.pos[a + 1]).normalize(), C.gr * 2.7)); if (st === 'idle') R.q[h].multiply(qa.setFromAxisAngle(X, s * 0.10));
    }
    // ---- head: level with the horizon, down the line, never past what a neck allows
    const want = clamp(C.headY + O.headY * O.hk, twist - 1.25, twist + 1.12) * sw; qb.setFromAxisAngle(Y, want).multiply(qa.setFromAxisAngle(Z, C.headP)).multiply(qa.setFromAxisAngle(X, C.headR * sw)); if (prone > 0) qb.slerp(qc.copy(torsoQ).multiply(qa.setFromAxisAngle(Z, mix(0.95, 0.25, kneel))), prone); else if (lie > 0) qb.slerp(qc.copy(torsoQ), lie * (1 - sit) * 0.85); else { qb.premultiply(qa.setFromAxisAngle(Z, lean * 0.22 + (ride ? e * 0.10 : 0))); if (air && gt > 0) qb.slerp(torsoQ, 0.12); } R.q[HEAD].copy(qb); R.q[NECK].copy(torsoQ).slerp(qb, 0.45); R.carry(HEAD, NECK);
    this.loose(sp, air, st === 'idle', dt); R.write();
    // ---- whole-figure turns: tumbling over the nose, sliding on belly or seat, hand plants
    if (fall && tum > 0.001) {
      const t = p.fallT, turn = ss(0.05, 1.15, t), pv = tmp2.set(-0.05, 0.50, 0), fallQ = this.fallQ.setFromAxisAngle(tmp.set(0.94, 0.12, 0.32 * sw).normalize(), -turn * Math.PI * 2 * this.rolls * sw); inner.quaternion.copy(fallQ); let low = 0; for (let k = 0; k < LOWS.length; k++) { const i = LOWS[k][0], r = LOWS[k][1]; tmp.copy(R.pos[i]).multiplyScalar(scale).sub(pv).applyQuaternion(fallQ); low = Math.min(low, tmp.y - r); }
      for (let i = -1; i < 2; i += 2) { tmp.set(0, 0.03, 0.74 * i).applyQuaternion(board.quaternion).add(board.position).sub(pv).applyQuaternion(fallQ); low = Math.min(low, tmp.y); } inner.position.set(0, -low, 0).sub(tmp.copy(pv).applyQuaternion(fallQ)); inner.position.y += Math.sin(Math.PI * clamp(t / 0.55)) * 0.16; const k = 1 - tum; inner.position.multiplyScalar(1 - k);
      if (tum < 1) inner.quaternion.slerp(qa.identity(), k * (turn >= 0.999 ? 1 : k));
    } else if (yaw) { this.yawF = yaw; inner.quaternion.setFromAxisAngle(Y, yaw * sw); inner.position.set(0, prone > 0 && kneel < 1 ? Math.sin(Math.PI * clamp(p.fallT / 0.42)) * 0.10 : 0, 0); tmp.set(prone > 0 ? 0.45 : -0.35, 0, 0).applyQuaternion(inner.quaternion); inner.position.x -= tmp.x * 0.9; inner.position.z -= tmp.z * 0.6; }
    else if (C.plant > 0.005) { const k = ss(0, 1, C.plant), i = sw > 0 ? 1 : 0; tmp2.set(0, -1, 0).applyQuaternion(qa.copy(this.object.quaternion).invert()); tmp.set(tmp2.z + 0.22 * sw, 0, -tmp2.x + 0.08).normalize(); inner.quaternion.setFromAxisAngle(tmp, Math.acos(clamp(tmp2.y, -1, 1)) * 0.88 * k); /* head to the ground whatever wall the group stands on */ tmp.copy(R.pos[HAND + i * 4]).sub(R.pos[LARM + i * 4]).normalize().multiplyScalar(0.10).add(R.pos[HAND + i * 4]).multiplyScalar(scale).applyQuaternion(inner.quaternion); inner.position.set(-tmp.x, 0.02 - tmp.y, -tmp.z).multiplyScalar(k); }
    else { inner.position.set(0, 0, 0); inner.quaternion.identity(); }
    this.gloves();
  }
  private tip(v: V3, s: number, c: number) { const a = v.x, b = v.y; v.x = a * c - b * s * 0.8; v.y = a * s * 0.6 + b; }
  private gloves() { const R = this.rig; for (let i = 0; i < 2; i++) this.hands[i].copy(R.pos[HAND + i * 4]).sub(R.pos[LARM + i * 4]).normalize().multiplyScalar(0.080).add(R.pos[HAND + i * 4]).multiplyScalar(this.scale); }
  /** hood, back hem, hair and strap ends lag behind the chest */
  private loose(sp: number, air: boolean, idle: boolean, dt: number) {
    const R = this.rig, tmp = this.tmp, torsoQ = this.torsoQ, hipQ = this.hipQ; this.flutter += dt * (6 + sp * 26); const fl = this.flutter, vy = clamp((R.pos[CHEST].y + this.cur.by - this.prevY) / dt, -3, 3); this.prevY = R.pos[CHEST].y + this.cur.by; this.hoodV += (-this.hoodA * 160 - this.hoodV * 11 - vy * 26) * dt; this.hoodA = clamp(this.hoodA + this.hoodV * dt, -0.7, 0.7); const hoodA = this.hoodA, flap = (Math.sin(fl) * 0.5 + Math.sin(fl * 1.7 + 1) * 0.5) * (idle ? 0.004 : 0.02 + 0.05 * sp);
    R.carry(HOOD, CHEST); R.q[HOOD].copy(torsoQ).multiply(qa.setFromAxisAngle(Z, clamp(-hoodA * 0.5, -0.30, 0.16) - (air ? 0.12 : 0) + flap)); R.carry(TAIL, HIPS); R.q[TAIL].copy(hipQ).slerp(torsoQ, 0.3).multiply(qa.setFromAxisAngle(Z, clamp(-hoodA * 0.45, -0.35, 0.10) - 0.10 * sp - flap * 1.4)).multiply(qa.setFromAxisAngle(X, flap));
    const hang = this.hang.value, hv = this.hangV; tmp.set(0, -1, 0).applyQuaternion(qc.copy(this.inner.quaternion).multiply(R.q[HEAD]).invert()); const hx = clamp(Math.atan2(tmp.x, Math.max(0.2, -tmp.y)), -0.75, 0.55), hz = clamp(Math.atan2(-tmp.z, Math.max(0.2, -tmp.y)), -0.6, 0.6); hv.x += ((hx - hang.x - vy * 0.05 - sp * 0.12) * 90 - hv.x * 10) * dt; hv.y += ((hz - hang.y + flap) * 90 - hv.y * 10) * dt; hang.addScaledVector(hv, dt); hang.clampScalar(-0.9, 0.9);
    // strap ends: gravity plus the wind of the run, seen from the back of the pack
    const s = this.sway.value, v = this.swayV; tmp.set(0.10 * Math.sin(fl * 0.8), -1 - vy * 0.22, (idle ? 0 : 1.5 * sp) * (1 + 0.35 * Math.sin(fl * 1.3)) + 0.25 * sp * Math.sin(fl * 2.1)).applyQuaternion(qc.copy(this.inner.quaternion).multiply(torsoQ).invert()); const l = Math.max(1, tmp.length()); tmp.divideScalar(l); tmp.y += 1; v.addScaledVector(tmp.sub(s), 140 * dt).multiplyScalar(Math.max(0, 1 - 9 * dt)); s.addScaledVector(v, dt); if (s.lengthSq() > 4) s.setLength(2);
  }
  /** On the back in the sled, blanket and own board on top, one thumb up. Origin and heading are the sled's. */
  private carried(p: RiderPose, dt: number) {
    const R = this.rig, C = this.cur, pH = this.pH.set(0, 0.885, 0), tmp = this.tmp, pole = this.pole, t = p.time, s1 = Math.sin(t * 1.4), inner = this.inner, board = this.board; this.first = true; this.lastFall = -1; for (const k of CH) this.vel[k] = 0; C.by = 0;
    this.hipQ.identity(); this.torsoQ.setFromAxisAngle(Z, -0.10 - 0.012 * s1); this.torso(); this.flex.value.set(0, 0);
    for (let i = 0; i < 2; i++) { const h = ULEG + i * 3, s = i ? 1 : -1; R.carry(h, HIPS); R.q[h].copy(this.hipQ); tmp.copy(pH); tmp.x -= 0.02; tmp.y -= 0.79; tmp.z = 0.10 * s; R.reach(h, tmp, pole.set(1, 0, s * 0.2)); R.q[h + 2].identity(); }
    for (let i = 0; i < 2; i++) { const c = CLAV + i * 4, a = c + 1, s = i ? 1 : -1, thumb = i === 1 ? ss(-0.3, 0.3, Math.sin(t * 0.8)) : 0; R.q[c].copy(this.torsoQ); R.carry(a, c, R.shoulder); tmp.set(0.30, 1.00, s * 0.10); if (i) { tmp.x = mix(0.30, 0.44, thumb); tmp.y = mix(0.94, 1.16, thumb); tmp.z = mix(0.10, 0.26, thumb); } R.reach(a, tmp, pole.set(-0.3, -0.5, s)); R.q[a + 2].copy(R.q[a + 1]); if (i) R.q[a + 2].premultiply(qa.setFromAxisAngle(tmp.copy(R.pos[a + 2]).sub(R.pos[a + 1]).normalize(), 1.6 * thumb)); }
    qb.setFromAxisAngle(Y, 0.22 * Math.sin(t * 0.6)).multiply(qa.setFromAxisAngle(Z, -0.32)); R.q[HEAD].copy(qb); R.q[NECK].copy(this.torsoQ).slerp(qb, 0.5); R.carry(HEAD, NECK);
    inner.quaternion.copy(LIE); inner.position.set(0, 0.245, 0.06).sub(tmp.copy(pH).multiplyScalar(this.scale).applyQuaternion(LIE)); this.loose(0, false, true, dt); R.write();
    qc.copy(LIE).invert(); board.visible = true; board.position.set(0.02, 0.372, -0.36).sub(inner.position).applyQuaternion(qc); board.quaternion.copy(qc).multiply(qa.setFromAxisAngle(Y, 0.04)); this.gloves();
  }
  handsWorld(out: [V3, V3]) { this.inner.updateWorldMatrix(true, false); out[0].copy(this.hands[0]).applyMatrix4(this.inner.matrixWorld); out[1].copy(this.hands[1]).applyMatrix4(this.inner.matrixWorld); }
}
const t_fast = (k: Ch) => k === 'hy' || k === 'hx' || k === 'pitch' || k === 'bRoll' || k === 'lx' || k === 'rx' || k === 'ly' || k === 'ry';
const LOWS: [number, number][] = [[HEAD, 0.24], [CHEST, 0.18], [HIPS, 0.17], [HAND, 0.09], [HAND + 4, 0.09], [UARM, 0.12], [UARM + 4, 0.12], [LLEG, 0.10], [LLEG + 3, 0.10]];
/** Bends a board (or anything in its frame) with Body.flex. */
export function flexBoard<T extends THREE.Material>(m: T, flex: { value: THREE.Vector2 }): T {
  const prev = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { prev?.call(m, s, r); s.uniforms.uFlex = flex; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec2 uFlex;').replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n{ float a = max(0., -position.z - ${FLEX0.toFixed(2)}), b = max(0., position.z - ${FLEX0.toFixed(2)}); objectNormal.z += objectNormal.y * 2. * (uFlex.x * a - uFlex.y * b); }`).replace('#include <begin_vertex>', `#include <begin_vertex>\n{ float a = max(0., -position.z - ${FLEX0.toFixed(2)}), b = max(0., position.z - ${FLEX0.toFixed(2)}); transformed.y += uFlex.x * a * a + uFlex.y * b * b; }`); };
  const key = m.customProgramCacheKey(); m.customProgramCacheKey = () => key + '|flex'; return m;
}
