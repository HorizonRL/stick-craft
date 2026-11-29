import type { Sample, Sticks } from './flight.ts';
import type { Trick } from '../data/tricks.ts';

/** Scene props placed relative to the simulated path. Shared by the 3D view and the 2D diagram. */
export type SceneProp =
  | { kind: 'gate'; x: number; z: number; width: number; height: number }
  | { kind: 'tower'; x: number; z: number; size: number; height: number }
  | { kind: 'building'; x: number; z: number; width: number; depth: number; height: number }
  | { kind: 'tree'; x: number; z: number; height: number };

export function sceneLayout(scene: Trick['scene'], samples: Sample[], anchorAt?: number): SceneProp[] {
  const gateAt = anchorAt ?? 0.25;
  if (!samples.length) return [];
  let top = samples[0];
  let minX = Infinity,
    maxX = -Infinity,
    minZ = Infinity,
    maxZ = -Infinity;
  for (const s of samples) {
    if (s.pos[1] > top.pos[1]) top = s;
    minX = Math.min(minX, s.pos[0]);
    maxX = Math.max(maxX, s.pos[0]);
    minZ = Math.min(minZ, s.pos[2]);
    maxZ = Math.max(maxZ, s.pos[2]);
  }
  const start = samples[0];
  const at = (t: number) => samples.find((s) => s.t >= t) ?? samples[samples.length - 1];

  switch (scene) {
    case 'tower': {
      // pinned to a moment (the quad passes just over it), or under the highest point of the path
      if (anchorAt !== undefined) {
        const p = at(anchorAt);
        return [{ kind: 'tower', x: p.pos[0], z: p.pos[2] - 1.5, size: 3, height: Math.max(1.5, p.pos[1] - 1.2) }];
      }
      return [{ kind: 'tower', x: top.pos[0], z: top.pos[2], size: 2.5, height: Math.max(2, top.pos[1] * 0.55) }];
    }
    case 'pillar':
      // a tall pillar just beyond the highest point: the quad climbs at it and stalls short of it
      return [{ kind: 'tower', x: top.pos[0], z: top.pos[2] - 2.6, size: 2.5, height: top.pos[1] + 4 }];
    case 'building':
      // roof edge just in front of the start point; building extends behind it
      return [{ kind: 'building', x: 0, z: 11, width: 18, depth: 22, height: start.pos[1] - 0.6 }];
    case 'tree': {
      const moving = start.vel[2] !== 0;
      if (!moving) return [{ kind: 'tree', x: start.pos[0], z: start.pos[2] - 4, height: 7.5 }];
      // orbit: the middle of the run is the circling part, so its average position is the circle's centre
      const mid = samples.slice(Math.floor(samples.length * 0.15), Math.ceil(samples.length * 0.85));
      const cx = mid.reduce((a, s) => a + s.pos[0], 0) / mid.length;
      const cz = mid.reduce((a, s) => a + s.pos[2], 0) / mid.length;
      return [{ kind: 'tree', x: cx, z: cz, height: 7.5 }];
    }
    case 'gate': {
      const g = at(gateAt);
      const h = Math.max(1.6, g.pos[1]) + 1.2;
      return [{ kind: 'gate', x: g.pos[0], z: g.pos[2], width: 3.2, height: h }];
    }
    case 'gap':
    case 'gap-wide': {
      // two pillars centred on the quad at gateAt: a slot narrower than the quad (knife edge) or a normal one
      const g = at(gateAt);
      const pillar = 1.2;
      const slot = scene === 'gap' ? 0.5 : 1.8;
      const h = Math.max(6, g.pos[1] + 3);
      return [-1, 1].map((side) => ({
        kind: 'tower' as const,
        x: g.pos[0] + side * (slot / 2 + pillar / 2),
        z: g.pos[2],
        size: pillar,
        height: h,
      }));
    }
    default:
      return [];
  }
}

/** Short all-caps callout of what the thumbs are doing, like "STICK BACK + THROTTLE". */
export function stickCallout(s: Sticks): string {
  const parts: string[] = [];
  if (s.pitch < -0.15) parts.push('STICK BACK');
  else if (s.pitch > 0.15) parts.push('STICK FORWARD');
  if (s.roll > 0.15) parts.push('ROLL RIGHT');
  else if (s.roll < -0.15) parts.push('ROLL LEFT');
  if (s.yaw > 0.15) parts.push('YAW RIGHT');
  else if (s.yaw < -0.15) parts.push('YAW LEFT');
  if (s.throttle > 0.7) parts.push(parts.length ? 'THROTTLE' : 'PUNCH IT');
  else if (s.throttle < 0.13) parts.push('THROTTLE OFF');
  if (!parts.length) return s.throttle > 0.4 ? 'THROTTLE UP' : 'STICKS CENTERED';
  return parts.slice(0, 2).join(' + ');
}
