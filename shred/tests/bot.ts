// A simple rider used by the tests and for tuning: steers at gaps, pops off kickers, spins.
import { Ride, DT, type Controls, type Ev } from '../src/ride';
import { KICKERS, groundAt, PIPE_LIP } from '../src/terrain';
import type { Course } from '../src/course';
import type { RunId } from '../src/ui-types';
export function bot(course: Course, run: RunId, tricks = 1, maxT = 180, x0?: number) {
  const r = new Ride(course.scene), ev: Ev[] = [], log: Record<string, number> = {}, bails: string[] = [], names: string[] = []; r.reset(run); if (x0 !== undefined) r.x = x0;
  const c: Controls = { steer: 0, push: 0, jump: false, grab: false, butter: false }; let bad = 0, line = r.x, hop = 0; const track: string[] = [];
  for (let i = 0; i * DT < maxT && r.mode !== 'done'; i++) {
    const t = i * DT; if (i % 2 === 0) course.update(t, DT * 2, r.x, r.z, r.speed);
    if (run === 'pipe') { c.steer = r.mode === 'pipeAir' ? (tricks && r.vy > -r.speed * 0.3 && r.airT > 0.1 && r.vy > 2 ? Math.sign(r.a) : 0) : 0; c.jump = r.mode === 'pipe' && Math.abs(r.a) > 1 && r.va * r.a > 0 && Math.abs(r.a) < PIPE_LIP - 0.5; c.grab = r.mode === 'pipeAir' && r.airT > 0.15 && r.vy > -6; }
    else if (i % 6 === 0) {
      const fx = Math.sin(r.yaw), fz = -Math.cos(r.yaw); let best = 0, bs = -1e9; const cx = Math.cos(r.courseYaw), cz = Math.sin(r.courseYaw);
      for (const o of [0, -2, 2, -4, 4, -7, 7]) { let s = -Math.abs(o) * 0.35 - (run === 'mystic' ? 0 : Math.abs(r.x + cx * o - line) * 0.12);
        const hit = (x: number, z: number, rad: number) => { const dx = x - r.x, dz = z - r.z, f = dx * Math.sin(r.courseYaw) - dz * Math.cos(r.courseYaw), w = dx * cx + dz * cz; if (f > 0 && f < 26 && Math.abs(w - o * Math.min(1, f / 12)) < rad + 0.9) s -= 30 / (f + 4); };
        for (const p of course.scene.posts) if (!p.gone && !p.soft) hit(p.x, p.z, p.r); for (const m of course.scene.movers) { const dt = 0.8; hit(m.x + m.vx * dt, m.z + m.vz * dt, Math.abs(Math.sin(m.yaw)) * m.hl + Math.abs(Math.cos(m.yaw)) * m.hw); } for (const h of course.scene.holes) hit(h.x, h.z, h.r);
        for (const b of course.scene.boxes) { if (groundAt(r.x, r.z) > b.y1 - 0.5) continue; for (const f of [4, 10, 18]) { const x = r.x + Math.sin(r.courseYaw) * f + cx * o, z = r.z - Math.cos(r.courseYaw) * f + cz * o; if (x > b.x0 - 0.8 && x < b.x1 + 0.8 && z > b.z0 - 0.8 && z < b.z1 + 0.8) s -= 12; } }
        for (const k of KICKERS) { const dx = k.x - r.x, dz = k.z - r.z, f = dx * Math.sin(r.courseYaw) - dz * Math.cos(r.courseYaw), w = dx * cx + dz * cz; if (f > 0 && f < 30 && Math.abs(w - o) < 1.2) s += 2.2; } if (s > bs) { bs = s; best = o; } }
      const want = r.courseYaw + Math.atan2(best, 9), rel = Math.atan2(Math.sin(want - r.yaw), Math.cos(want - r.yaw)); void fx; void fz; c.steer = r.mode === 'air' ? 0 : Math.max(-1, Math.min(1, rel * 2.2));
      const lip = KICKERS.find(k => { const dx = k.x - r.x, dz = k.z - r.z, f = dx * Math.sin(k.yaw || 0) - dz * Math.cos(k.yaw || 0), w = dx * Math.cos(k.yaw || 0) + dz * Math.sin(k.yaw || 0); return f > 0 && f < 12 && Math.abs(w) < k.w / 2; });
      if (lip) { const f = Math.hypot(lip.x - r.x, lip.z - r.z); c.jump = f > 1.6; hop = 1; } else c.jump = false;
      if (r.mode === 'air' && tricks && hop) { const g = groundAt(r.x + r.vx * 0.3, r.z + r.vz * 0.3), left = (r.y - g) / Math.max(1, -r.vy + 4); c.steer = left > 0.35 && r.airT < 0.8 ? 1 : 0; c.grab = left > 0.2; } else { c.grab = false; if (r.mode === 'ground' && !lip) hop = 0; }
    }
    ev.length = 0; r.step(c, ev); for (const e of ev) { log[e.t] = (log[e.t] || 0) + 1; if (e.t === 'bail') bails.push(`${e.name}@${r.x.toFixed(0)},${r.z.toFixed(0)}`); if (e.t === 'trick') names.push(`${e.name}:${e.v}`); }
    if (!(isFinite(r.x) && isFinite(r.y) && isFinite(r.z) && isFinite(r.speed))) { bad++; break; } if (i % 480 === 0) track.push(`${r.x.toFixed(0)},${r.z.toFixed(0)}@${r.speed.toFixed(0)}`);
  }
  return { r, log, bails, names, bad, track };
}
