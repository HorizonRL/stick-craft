import type { Sticks } from '../sim/flight.ts';
import type { StickMode } from '../state/settings.ts';

export type XY = [number, number];

/** Map sticks to the two gimbals' (x, y) in -1..1, y up. Mode 2: left = throttle/yaw, right = pitch/roll. */
export function gimbalXY(s: Sticks, mode: StickMode): { left: XY; right: XY } {
  const thrY = s.throttle * 2 - 1;
  if (mode === 2) return { left: [s.yaw, thrY], right: [s.roll, s.pitch] };
  return { left: [s.yaw, s.pitch], right: [s.roll, thrY] };
}
