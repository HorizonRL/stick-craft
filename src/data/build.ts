import type { Segment } from '../sim/timeline.ts';
import type { StartCondition } from '../sim/flight.ts';
import type { Trick } from './tricks.ts';
import { TUNED } from './tuned.ts';

/**
 * Building blocks for authoring tricks from their definitions, plus "specs": tricks with a few tunable
 * numbers (knobs). scripts/autotune.ts searches the knobs until a trick passes every check and stores
 * the winners in tuned.ts, which this file applies.
 */

/** full stick rotation rate with the reference rates (deg/s) */
export const FULL_RATE = 670;

type Text = [title: string, label: string];

/** A rotation of `deg` degrees on one axis at full stick. + = forward / right / right. */
export function rot(axis: 'pitch' | 'roll' | 'yaw', deg: number, thr: number, [title, label]: Text): Segment {
  return { d: +(Math.abs(deg) / FULL_RATE).toFixed(3), thr, [axis]: Math.sign(deg), ramp: 0.04, title, label };
}

/** Hold the sticks (optionally deflected) for `d` seconds. */
export function hold(d: number, thr: number, [title, label]: Text, sticks: Partial<Pick<Segment, 'pitch' | 'roll' | 'yaw' | 'ramp'>> = {}): Segment {
  return { d: +d.toFixed(3), thr, title, label, ...sticks };
}

export interface Knobs {
  /** start altitude (m) */
  alt: number;
  /** start speed (m/s, negative = moving backwards) */
  speed: number;
  /** free timings / values each spec interprets in its own way */
  a: number;
  b: number;
  c: number;
}

export type KnobRanges = Partial<Record<keyof Knobs, number[]>>;

/** What a trick must achieve beyond ending upright, airborne and clear of obstacles. */
export type Goal =
  /** pass over the object and back under it (gate bar placed automatically between the passes) */
  | 'overUnder'
  /** pass under the bar (placed at gateAt, 1.2 m above the quad) */
  | 'under'
  /** end within 5 m (horizontally) of where it started */
  | 'returns'
  | 'none';

export interface Spec extends Omit<Trick, 'start' | 'segments' | 'gateAt'> {
  /** knob candidates; the first value of each list is the default */
  knobs: KnobRanges;
  goal?: Goal;
  build: (k: Knobs) => { start: StartCondition; segments: Segment[]; gateAt?: number | [number, number] };
}

const DEFAULT_KNOBS: Knobs = { alt: 6, speed: 0, a: 0, b: 0, c: 0 };

export function knobsFor(spec: Spec, override?: Partial<Knobs>): Knobs {
  const k = { ...DEFAULT_KNOBS };
  for (const key of Object.keys(spec.knobs) as (keyof Knobs)[]) {
    const first = spec.knobs[key]?.[0];
    if (first !== undefined) k[key] = first;
  }
  return { ...k, ...(TUNED[spec.id] ?? {}), ...(override ?? {}) };
}

export function specToTrick(spec: Spec, override?: Partial<Knobs>): Trick {
  const { knobs: _k, goal: _g, build, ...meta } = spec;
  void _k;
  void _g;
  const built = build(knobsFor(spec, override));
  return { ...meta, start: built.start, segments: built.segments, ...(built.gateAt !== undefined ? { gateAt: built.gateAt } : {}) };
}

/** sum of segment durations (for placing obstacles at a step) */
export const at = (segs: Segment[], index: number, frac = 0.5) =>
  segs.slice(0, index).reduce((t, s) => t + s.d, 0) + segs[index].d * frac;
