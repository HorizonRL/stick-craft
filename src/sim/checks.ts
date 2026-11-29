import { attitude, type Sample } from './flight.ts';
import { findLoopBar, sceneLayout, type SceneProp } from './sceneLayout.ts';
import type { Trick } from '../data/tricks.ts';

/** Checks every trick must pass. Shared by scripts/verify-tricks.ts and scripts/autotune.ts. */

type Box = { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number; what: string };

/** Solid boxes for each obstacle (gate posts and bar, towers, buildings, walls). Trees are skipped. */
function solids(p: SceneProp): Box[] {
  const box = (x: number, z: number, sx: number, sz: number, y0: number, y1: number, what: string): Box => ({
    x0: x - sx / 2,
    x1: x + sx / 2,
    y0,
    y1,
    z0: z - sz / 2,
    z1: z + sz / 2,
    what,
  });
  switch (p.kind) {
    case 'gate':
      return [
        box(p.x - p.width / 2, p.z, 0.15, 0.15, 0, p.height, 'gate post'),
        box(p.x + p.width / 2, p.z, 0.15, 0.15, 0, p.height, 'gate post'),
        box(p.x, p.z, p.width, 0.15, p.height - 0.075, p.height + 0.075, 'gate bar'),
      ];
    case 'tower':
      return [box(p.x, p.z, p.size, p.size, 0, p.height, 'tower')];
    case 'building':
      return [box(p.x, p.z, p.width, p.depth, 0, p.height, 'building')];
    case 'box':
      return [box(p.x, p.z, p.sx, p.sz, p.y0, p.y0 + p.sy, 'wall')];
    default:
      return [];
  }
}

function collision(samples: Sample[], boxes: Box[], slack = 0.05): { t: number; what: string } | null {
  for (const s of samples) {
    const [x, y, z] = s.pos;
    for (const b of boxes) {
      if (x > b.x0 + slack && x < b.x1 - slack && y > b.y0 + slack && y < b.y1 - slack && z > b.z0 + slack && z < b.z1 - slack)
        return { t: s.t, what: b.what };
    }
  }
  return null;
}

export interface CheckResult {
  issues: string[];
  minAlt: number;
  maxAlt: number;
  exitPitch: number;
  exitRoll: number;
  heading: number;
  /** vertical gap between the over and under passes, for over-and-under tricks */
  loopSep?: number;
}

export function checkFlight(
  trick: Pick<Trick, 'scene' | 'gateAt' | 'usesGround'>,
  samples: Sample[],
  goal?: 'overUnder' | 'under' | 'returns' | 'none',
  /** stricter checks used when tuning new tricks: normal exit attitude, no runaway climbs */
  strict = false,
): CheckResult {
  const end = samples[samples.length - 1];
  const a = attitude(end.q);
  const minAlt = Math.min(...samples.map((s) => s.pos[1]));
  const maxAlt = Math.max(...samples.map((s) => s.pos[1]));
  const issues: string[] = [];
  if (minAlt <= 0.06 && !trick.usesGround) issues.push('HIT GROUND');
  if (a.upsideDown) issues.push('ENDS INVERTED');
  if (Math.abs(a.roll) > 15) issues.push(`roll ${a.roll.toFixed(0)}`);
  if (strict && (a.pitch > 40 || a.pitch < -60)) issues.push(`ends pitched ${a.pitch.toFixed(0)}°`);
  if (strict && !trick.usesGround && minAlt < 0.8) issues.push(`skims the ground (${minAlt.toFixed(1)} m)`);
  if (strict && maxAlt > samples[0].pos[1] + 16 && maxAlt > 18) issues.push(`climbs to ${maxAlt.toFixed(0)} m`);
  const hit = collision(samples, sceneLayout(trick.scene, samples, trick.gateAt).flatMap(solids));
  if (hit) issues.push(`THROUGH ${hit.what.toUpperCase()} at ${hit.t.toFixed(2)}s`);
  let loopSep: number | undefined;
  if (goal === 'returns') {
    const d = Math.hypot(end.pos[0] - samples[0].pos[0], end.pos[2] - samples[0].pos[2]);
    if (d > 5) issues.push(`ends ${d.toFixed(0)} m from the start`);
  }
  if (goal === 'overUnder') {
    const b = findLoopBar(samples);
    loopSep = b?.sep ?? 0;
    if (!b || b.sep < 1.6) issues.push(`NOT OVER AND UNDER (gap ${(b?.sep ?? 0).toFixed(1)} m)`);
  }
  return { issues, minAlt, maxAlt, exitPitch: a.pitch, exitRoll: a.roll, heading: a.heading, loopSep };
}
