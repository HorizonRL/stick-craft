import type { Sticks } from '../sim/flight.ts';
import type { StickMode } from '../state/settings.ts';
import { gimbalXY } from './gimbal.ts';

export interface TracePoint {
  t: number;
  sticks: Sticks;
}

/** How close (in stick travel, -1..1 per axis) your stick must be to the target to count as "on it". */
export const ON_TARGET = 0.2;

/** Distance between two stick sets, per gimbal, in gimbal units (full travel = 1 from center). */
export function gimbalDistances(a: Sticks, b: Sticks, mode: StickMode): [number, number] {
  const ga = gimbalXY(a, mode);
  const gb = gimbalXY(b, mode);
  return [
    Math.hypot(ga.left[0] - gb.left[0], ga.left[1] - gb.left[1]),
    Math.hypot(ga.right[0] - gb.right[0], ga.right[1] - gb.right[1]),
  ];
}

export function isOnTarget(live: Sticks, target: Sticks, mode: StickMode): boolean {
  const [l, r] = gimbalDistances(live, target, mode);
  return l <= ON_TARGET && r <= ON_TARGET;
}

export type Grade = 'perfect' | 'good' | 'miss';

export function gradeOf(fractionOnTarget: number): Grade {
  if (fractionOnTarget >= 0.8) return 'perfect';
  if (fractionOnTarget >= 0.5) return 'good';
  return 'miss';
}

export interface StepResult {
  index: number;
  onTarget: number; // 0..1
  grade: Grade;
}

export interface RunResult {
  onTarget: number; // 0..1, time-weighted over the scored range
  /** positive = your thumbs are late, negative = early (ms) */
  lagMs: number;
  steps: StepResult[];
}

/**
 * Score a run. `segments` are the trick's steps (start time + duration); only trace points inside
 * [from, to] count. Lag is the time shift that best lines your trace up with the target.
 */
export function scoreRun(
  trace: TracePoint[],
  target: (t: number) => Sticks,
  segments: { t0: number; d: number }[],
  from: number,
  to: number,
  mode: StickMode,
): RunResult {
  const pts = trace.filter((p) => p.t >= from && p.t <= to);
  const on = pts.map((p) => isOnTarget(p.sticks, target(p.t), mode));
  const steps: StepResult[] = [];
  segments.forEach((s, index) => {
    // only steps that overlap the scored range (a sample exactly at `to` belongs to the next step)
    if (s.t0 >= to - 1e-6 || s.t0 + s.d <= from + 1e-6) return;
    const inStep = pts.map((p, i) => ({ p, ok: on[i] })).filter(({ p }) => p.t >= s.t0 && p.t < s.t0 + s.d);
    if (!inStep.length) return;
    const frac = inStep.filter((x) => x.ok).length / inStep.length;
    steps.push({ index, onTarget: frac, grade: gradeOf(frac) });
  });

  // timing: try shifting the target by -300..+300 ms and keep the shift with the smallest error
  let bestShift = 0;
  let bestErr = Infinity;
  for (let ms = -300; ms <= 300; ms += 10) {
    const sh = ms / 1000;
    let err = 0;
    let n = 0;
    for (const p of pts) {
      const tt = p.t - sh;
      if (tt < from || tt > to) continue;
      const [l, r] = gimbalDistances(p.sticks, target(tt), mode);
      err += l + r;
      n++;
    }
    if (n > 10 && err / n < bestErr) {
      bestErr = err / n;
      bestShift = ms;
    }
  }

  return {
    onTarget: pts.length ? on.filter(Boolean).length / pts.length : 0,
    lagMs: bestShift,
    steps,
  };
}

export function timingText(lagMs: number): string {
  if (Math.abs(lagMs) <= 40) return 'Right on time';
  return lagMs > 0 ? `${lagMs} ms late` : `${-lagMs} ms early`;
}
