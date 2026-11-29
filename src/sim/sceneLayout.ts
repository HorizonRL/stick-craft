import type { Sample, Sticks } from './flight.ts';
import type { Trick } from '../data/tricks.ts';

/** Scene props placed relative to the simulated path. Shared by the 3D view and the 2D diagram. */
export type SceneProp =
  | { kind: 'gate'; x: number; z: number; width: number; height: number }
  | { kind: 'tower'; x: number; z: number; size: number; height: number }
  | { kind: 'building'; x: number; z: number; width: number; depth: number; height: number }
  | { kind: 'tree'; x: number; z: number; height: number }
  /** axis-aligned block: walls, ceilings, perch tops. y0 = bottom */
  | { kind: 'box'; x: number; y0: number; z: number; sx: number; sy: number; sz: number };

/**
 * For tricks that go over an object and later back under it (or the other way round): find the vertical
 * plane the path crosses at the most different heights, and put a gate bar halfway between those passes.
 */
export function findLoopBar(samples: Sample[]): { x: number; z: number; bar: number; sep: number; low: number } | null {
  let zmin = Infinity;
  let zmax = -Infinity;
  for (const s of samples) {
    zmin = Math.min(zmin, s.pos[2]);
    zmax = Math.max(zmax, s.pos[2]);
  }
  let best: { x: number; z: number; bar: number; sep: number; low: number } | null = null;
  for (let c = zmin + 0.3; c <= zmax - 0.3; c += 0.25) {
    const xs: { x: number; y: number }[] = [];
    for (let i = 1; i < samples.length; i++) {
      const a = samples[i - 1].pos;
      const b = samples[i].pos;
      if ((a[2] - c) * (b[2] - c) <= 0 && a[2] !== b[2]) {
        const k = (c - a[2]) / (b[2] - a[2]);
        xs.push({ x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k });
      }
    }
    if (xs.length < 2) continue;
    const lo = xs.reduce((m, p) => (p.y < m.y ? p : m));
    const hi = xs.reduce((m, p) => (p.y > m.y ? p : m));
    if (lo.y < 1) continue;
    // the bar must sit between the passes: no pass may be within 0.5 m of it
    const bar = (lo.y + hi.y) / 2;
    if (xs.some((p) => Math.abs(p.y - bar) < 0.5)) continue;
    const sep = hi.y - lo.y;
    if (!best || sep > best.sep) best = { x: lo.x, z: c, bar, sep, low: lo.y };
  }
  return best;
}

export function sceneLayout(scene: Trick['scene'], samples: Sample[], anchor?: number | [number, number]): SceneProp[] {
  const anchorAt = Array.isArray(anchor) ? anchor[0] : anchor;
  const anchor2 = Array.isArray(anchor) ? anchor[1] : undefined;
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
    case 'gates-at': {
      // two race gates: the quad passes through each at its moment
      return [anchorAt ?? 0.25, anchor2 ?? samples[samples.length - 1].t * 0.8].map((t) => {
        const g = at(t);
        return { kind: 'gate' as const, x: g.pos[0], z: g.pos[2], width: 3.2, height: Math.max(1.6, g.pos[1]) + 1.2 };
      });
    }
    case 'hurdle-gate': {
      // a low hurdle the quad hops over, then a gate it drops under
      const h = at(anchorAt ?? 0.4);
      const g = at(anchor2 ?? samples[samples.length - 1].t * 0.7);
      return [
        { kind: 'gate', x: h.pos[0], z: h.pos[2], width: 3.2, height: Math.max(0.6, h.pos[1] - 1) },
        { kind: 'gate', x: g.pos[0], z: g.pos[2], width: 3.2, height: Math.max(1.6, g.pos[1]) + 1.2 },
      ];
    }
    case 'loop-bar': {
      const b = findLoopBar(samples);
      if (b && b.sep >= 1.6) return [{ kind: 'gate', x: b.x, z: b.z, width: 3.2, height: b.bar }];
      const g = at(gateAt);
      return [{ kind: 'gate', x: g.pos[0], z: g.pos[2], width: 3.2, height: Math.max(1.6, g.pos[1]) + 1.2 }];
    }
    case 'pole': {
      // a thin pole just to the quad's right at gateAt
      const p = at(gateAt);
      return [{ kind: 'tower', x: p.pos[0] + 1.6, z: p.pos[2], size: 0.4, height: top.pos[1] + 3 }];
    }
    case 'pole-center': {
      // a thin pole in the middle of an orbit
      const mid = samples.slice(Math.floor(samples.length * 0.2), Math.ceil(samples.length * 0.8));
      const cx = mid.reduce((a, s) => a + s.pos[0], 0) / mid.length;
      const cz = mid.reduce((a, s) => a + s.pos[2], 0) / mid.length;
      return [{ kind: 'tower', x: cx, z: cz, size: 0.4, height: top.pos[1] + 3 }];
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
    case 'wall-side': {
      // a long wall running alongside the path, its face ~0.5 m to the quad's right at gateAt
      const p = at(gateAt);
      return [{ kind: 'box', x: p.pos[0] + 0.5 + 0.2, y0: 0, z: p.pos[2], sx: 0.4, sy: Math.max(8, p.pos[1] + 4), sz: 30 }];
    }
    case 'wall-ahead': {
      // a wall across the path, its face just in front of the quad at gateAt (the touch point)
      const p = at(gateAt);
      return [{ kind: 'box', x: p.pos[0], y0: 0, z: p.pos[2] - 0.3 - 0.2, sx: 16, sy: Math.max(8, p.pos[1] + 4), sz: 0.4 }];
    }
    case 'ceiling': {
      // a ceiling slab just above the quad at gateAt
      const p = at(gateAt);
      return [{ kind: 'box', x: p.pos[0], y0: p.pos[1] + 0.3, z: p.pos[2], sx: 14, sy: 0.4, sz: 14 }];
    }
    case 'perch': {
      // a tall narrow block whose top the quad settles onto at gateAt
      const p = at(gateAt);
      return [{ kind: 'box', x: p.pos[0], y0: 0, z: p.pos[2], sx: 1.4, sy: Math.max(0.5, p.pos[1] - 0.1), sz: 1.4 }];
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
