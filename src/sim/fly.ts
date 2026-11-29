import {
  G,
  SIM_HZ,
  THRUST_TO_WEIGHT,
  attitude,
  cruiseFor,
  initialState,
  qRotate,
  step,
  stickToRate,
  type DroneState,
  type Sample,
  type StartCondition,
  type Sticks,
} from './flight.ts';
import { buildTimeline, type Segment, type Timeline } from './timeline.ts';

const DEG = Math.PI / 180;

/** Inverse of stickToRate: the stick deflection that gives `rate` deg/s. */
export function stickForRate(rate: number): number {
  const target = Math.min(670, Math.abs(rate));
  let x = Math.min(1, target / 200);
  for (let i = 0; i < 25; i++) {
    const f = stickToRate(x) - target;
    const df = 200 + 3 * 470 * x * x;
    x = Math.max(0, Math.min(1, x - f / df));
  }
  return Math.sign(rate) * x;
}

interface PilotRef {
  alt: number;
  speed: number;
  t0: number;
}

type PilotCmd = NonNullable<Segment['pilot']>;

/**
 * What a pilot's thumbs do to hold a level, coordinated banked turn:
 * feed-forward body rates for the turn, plus small corrections for bank, nose angle, sideslip and height.
 */
function pilotSticks(s: DroneState, cmd: PilotCmd, ref: PilotRef, t: number): Sticks {
  const bankDeg = cmd.bank;
  const a = attitude(s.q);
  const vh = Math.hypot(s.vel[0], s.vel[2]);
  const bank = bankDeg * DEG;
  // turning about world vertical at ω (right bank -> heading increases -> negative rotation about +Y)
  const omega =
    cmd.rate !== undefined
      ? Math.sign(bankDeg || 1) * cmd.rate * DEG
      : (G * Math.tan(Math.max(-1.4, Math.min(1.4, bank)))) / Math.max(vh, 3);
  const qInv: typeof s.q = [-s.q[0], -s.q[1], -s.q[2], s.q[3]];
  const upInBody = qRotate(qInv, [0, 1, 0]);
  // body angular velocity (rad/s) for the turn, then convert to stick "rate" convention (deg/s):
  // pitch stick + = nose down = -wx, yaw stick + = -wy, roll stick + = -wz
  let pitchRate = (omega * upInBody[0]) / DEG;
  let yawRate = (omega * upInBody[1]) / DEG;
  let rollRate = (omega * upInBody[2]) / DEG;

  // bank hold
  // bank from the up and right axes, valid all the way round (attitude().roll folds past 90°)
  const right = qRotate(s.q, [1, 0, 0]);
  const bankNow = Math.atan2(-right[1], a.up[1]) / DEG;
  let bankErr = bankDeg - bankNow;
  if (bankErr > 180) bankErr -= 360;
  if (bankErr < -180) bankErr += 360;
  rollRate += 5 * bankErr;
  // nose angle: hold the cruise tilt for the reference speed (nose-down positive stick)
  const noseTarget = -cruiseFor(ref.speed).tiltDeg;
  pitchRate += 4 * (a.pitch - noseTarget);
  // sideslip: keep the nose over the direction of travel
  if (vh > 2) {
    const travel = Math.atan2(s.vel[0], -s.vel[2]) / DEG;
    let slip = travel - a.heading;
    if (slip > 180) slip -= 360;
    if (slip < -180) slip += 360;
    yawRate += 2.5 * slip;
  }

  // height hold: thrust so that the vertical component carries the weight, plus a PD correction
  const up = a.up;
  const climb = cmd.climb ?? 0;
  const wantAlt = ref.alt + climb * (t - ref.t0);
  const wantUp = G + 2.2 * (wantAlt - s.pos[1]) - 2.8 * (s.vel[1] - climb);
  const thrust = wantUp / Math.max(0.35, up[1]);
  const throttle = cmd.throttle ?? Math.max(0.05, Math.min(1, thrust / (G * THRUST_TO_WEIGHT)));

  return {
    throttle,
    pitch: stickForRate(pitchRate),
    yaw: stickForRate(yawRate),
    roll: stickForRate(rollRate),
  };
}

export interface Flight {
  timeline: Timeline;
  samples: Sample[];
}

/** Thumb smoothing for controller output: sticks can't jump instantly. */
const STICK_TAU = 0.06;

/**
 * Fly a trick. Plain segments are played back as authored; pilot segments are flown by the controller
 * and the sticks it used are recorded, so the timeline's sticksAt() returns what was actually flown.
 */
export function fly(start: StartCondition, segs: Segment[], every = 4): Flight {
  const base = buildTimeline(segs);
  const dt = 1 / SIM_HZ;
  const n = Math.ceil(base.duration * SIM_HZ);
  let s = initialState(start);
  const recorded: Sticks[] = new Array(n + 1);
  const samples: Sample[] = [];
  let ref: PilotRef | null = null;
  let prev: Sticks = base.sticksAt(0);

  for (let i = 0; i <= n; i++) {
    const t = i * dt;
    const seg = base.segments[base.segmentAt(Math.min(t, base.duration - 1e-6))];
    let sticks: Sticks;
    if (seg.pilot) {
      if (!ref) ref = { alt: s.pos[1], speed: Math.max(4, Math.hypot(s.vel[0], s.vel[2])), t0: t };
      const want = pilotSticks(s, seg.pilot, ref, t);
      const k = 1 - Math.exp(-dt / STICK_TAU);
      sticks = {
        throttle: prev.throttle + (want.throttle - prev.throttle) * k,
        yaw: prev.yaw + (want.yaw - prev.yaw) * k,
        pitch: prev.pitch + (want.pitch - prev.pitch) * k,
        roll: prev.roll + (want.roll - prev.roll) * k,
      };
    } else {
      ref = null;
      sticks = base.sticksAt(t);
    }
    recorded[i] = sticks;
    prev = sticks;
    if (i % every === 0 || i === n) samples.push({ ...s, t, sticks });
    if (i < n) s = step(s, sticks, dt);
  }

  const hasPilot = segs.some((x) => x.pilot);
  if (!hasPilot) return { timeline: base, samples };
  const sticksAt = (t: number): Sticks => {
    const f = Math.max(0, Math.min(n, t * SIM_HZ));
    const i = Math.floor(f);
    const a = recorded[i];
    const b = recorded[Math.min(n, i + 1)];
    const k = f - i;
    return {
      throttle: a.throttle + (b.throttle - a.throttle) * k,
      yaw: a.yaw + (b.yaw - a.yaw) * k,
      pitch: a.pitch + (b.pitch - a.pitch) * k,
      roll: a.roll + (b.roll - a.roll) * k,
    };
  };
  return { timeline: { ...base, sticksAt }, samples };
}
