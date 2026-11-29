import type { Sticks } from './flight.ts';

/**
 * A trick is authored as a list of segments. Each segment holds a stick position for `d` seconds,
 * blending in from the previous one over `ramp` seconds (real thumbs aren't instant).
 */
export interface Segment {
  d: number;
  /** throttle 0..1 (ignored on pilot segments, which work out their own) */
  thr?: number;
  yaw?: number;
  pitch?: number;
  roll?: number;
  ramp?: number;
  /**
   * Fly this step with a pilot controller instead of fixed sticks: hold `bank` degrees
   * (+ = right) in a level, coordinated turn at the height the pilot steps started at.
   * `bank: 0` levels out and holds straight flight. The corrections become the stick inputs.
   * Works well up to about 55° of bank; steeper banks start losing height.
   */
  pilot?: {
    bank: number;
    /** climb (+) or descend (-) at this rate in m/s instead of holding height */
    climb?: number;
    /** hold this throttle instead of holding height (steep or inverted orbits that descend) */
    throttle?: number;
    /** turn at this many deg/s instead of the level-turn rate for the bank */
    rate?: number;
  };
  /** short step title, shown big (e.g. "Pull back + throttle") */
  title?: string;
  /** one-line explanation shown under the title */
  label?: string;
}

export interface Timeline {
  duration: number;
  segments: (Segment & { t0: number })[];
  sticksAt: (t: number) => Sticks;
  segmentAt: (t: number) => number;
}

const DEFAULT_RAMP = 0.07;

function toSticks(s: Segment): Sticks {
  return { throttle: s.thr ?? 0, yaw: s.yaw ?? 0, pitch: s.pitch ?? 0, roll: s.roll ?? 0 };
}

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const smooth = (k: number) => k * k * (3 - 2 * k);

export function buildTimeline(segs: Segment[]): Timeline {
  let t = 0;
  const segments = segs.map((s) => {
    const out = { ...s, t0: t };
    t += s.d;
    return out;
  });
  const duration = t;

  const segmentAt = (time: number) => {
    for (let i = segments.length - 1; i >= 0; i--) if (time >= segments[i].t0) return i;
    return 0;
  };

  const sticksAt = (time: number): Sticks => {
    const i = segmentAt(Math.min(time, duration - 1e-6));
    const cur = toSticks(segments[i]);
    if (i === 0) return cur;
    const ramp = Math.min(segments[i].ramp ?? DEFAULT_RAMP, segments[i].d);
    const local = time - segments[i].t0;
    if (ramp <= 0 || local >= ramp) return cur;
    const prev = toSticks(segments[i - 1]);
    const k = smooth(local / ramp);
    return {
      throttle: lerp(prev.throttle, cur.throttle, k),
      yaw: lerp(prev.yaw, cur.yaw, k),
      pitch: lerp(prev.pitch, cur.pitch, k),
      roll: lerp(prev.roll, cur.roll, k),
    };
  };

  return { duration, segments, sticksAt, segmentAt };
}
