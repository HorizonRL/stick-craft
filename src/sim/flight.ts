/**
 * Minimal acro-mode quadcopter model.
 *
 * Frame (matches three.js): +Y up, drone forward = -Z, right = +X.
 * In acro (rate) mode the sticks command rotation *rates*; centered sticks hold attitude.
 * Throttle pushes along the drone's body-up axis. That's all a trick really is:
 * a sequence of rotation rates + thrust, which is exactly what this model integrates.
 */

export type Vec3 = [number, number, number];
export type Quat = [number, number, number, number]; // x, y, z, w

/** Stick values. throttle: 0..1, yaw/pitch/roll: -1..1 (right / forward / right = positive). */
export interface Sticks {
  throttle: number;
  yaw: number;
  pitch: number;
  roll: number;
}

export interface Rates {
  /** deg/s at stick center (slope) */
  center: number;
  /** deg/s at full stick */
  max: number;
}

/** Reference rates every trick in the library is authored with. */
export const REFERENCE_RATES: Rates = { center: 200, max: 670 };

export interface DroneState {
  pos: Vec3;
  vel: Vec3;
  q: Quat;
}

export interface Sample extends DroneState {
  t: number;
  sticks: Sticks;
}

export const G = 9.81;
/** thrust-to-weight at full throttle (linearised). hover ≈ 1/TW */
export const THRUST_TO_WEIGHT = 4;
export const HOVER_THROTTLE = 1 / THRUST_TO_WEIGHT;
const DRAG_QUAD = 0.03;
const DRAG_LIN = 0.1;

// ---------- tiny math ----------
export const v3 = {
  add: (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  scale: (a: Vec3, s: number): Vec3 => [a[0] * s, a[1] * s, a[2] * s],
  len: (a: Vec3) => Math.hypot(a[0], a[1], a[2]),
};

export function qMul(a: Quat, b: Quat): Quat {
  const [ax, ay, az, aw] = a;
  const [bx, by, bz, bw] = b;
  return [
    aw * bx + ax * bw + ay * bz - az * by,
    aw * by - ax * bz + ay * bw + az * bx,
    aw * bz + ax * by - ay * bx + az * bw,
    aw * bw - ax * bx - ay * by - az * bz,
  ];
}

export function qNorm(q: Quat): Quat {
  const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1;
  return [q[0] / l, q[1] / l, q[2] / l, q[3] / l];
}

export function qFromAxisAngle(axis: Vec3, angle: number): Quat {
  const s = Math.sin(angle / 2);
  return [axis[0] * s, axis[1] * s, axis[2] * s, Math.cos(angle / 2)];
}

export function qRotate(q: Quat, v: Vec3): Vec3 {
  const [x, y, z, w] = q;
  // t = 2 * cross(q.xyz, v)
  const tx = 2 * (y * v[2] - z * v[1]);
  const ty = 2 * (z * v[0] - x * v[2]);
  const tz = 2 * (x * v[1] - y * v[0]);
  return [
    v[0] + w * tx + (y * tz - z * ty),
    v[1] + w * ty + (z * tx - x * tz),
    v[2] + w * tz + (x * ty - y * tx),
  ];
}

const DEG = Math.PI / 180;

/** Stick deflection -> deg/s. Cubic blend between center sensitivity and max rate (like "Actual" rates). */
export function stickToRate(x: number, r: Rates = REFERENCE_RATES): number {
  const a = Math.min(1, Math.abs(x));
  return Math.sign(x) * a * (r.center + (r.max - r.center) * a * a);
}

/** Pitch angle (deg, nose down positive) and throttle to cruise level at a given speed. */
export function cruiseFor(speed: number): { tiltDeg: number; throttle: number } {
  const drag = DRAG_QUAD * speed * speed + DRAG_LIN * speed;
  const tilt = Math.atan2(drag, G);
  const thrust = Math.hypot(drag, G);
  return { tiltDeg: tilt / DEG, throttle: thrust / (G * THRUST_TO_WEIGHT) };
}

export interface StartCondition {
  /** metres above ground */
  altitude: number;
  /** forward speed m/s along -Z (0 = hover) */
  speed?: number;
  /** override nose-down tilt in degrees (defaults to the cruise tilt for `speed`) */
  tiltDeg?: number;
  /** initial vertical speed m/s */
  climb?: number;
}

export function initialState(start: StartCondition): DroneState {
  const speed = start.speed ?? 0;
  const tilt = (start.tiltDeg ?? cruiseFor(speed).tiltDeg) * DEG;
  // nose down = negative rotation about +X
  return {
    pos: [0, start.altitude, 0],
    vel: [0, start.climb ?? 0, -speed],
    q: qFromAxisAngle([1, 0, 0], -tilt),
  };
}

export function step(s: DroneState, sticks: Sticks, dt: number, rates: Rates = REFERENCE_RATES): DroneState {
  // body rates (rad/s); signs: see frame notes at top
  const wx = -stickToRate(sticks.pitch, rates) * DEG;
  const wy = -stickToRate(sticks.yaw, rates) * DEG;
  const wz = -stickToRate(sticks.roll, rates) * DEG;
  const wl = Math.hypot(wx, wy, wz);
  let q = s.q;
  if (wl > 1e-9) {
    q = qNorm(qMul(q, qFromAxisAngle([wx / wl, wy / wl, wz / wl], wl * dt)));
  }
  const up = qRotate(q, [0, 1, 0]);
  const thrust = Math.max(0, Math.min(1, sticks.throttle)) * THRUST_TO_WEIGHT * G;
  const sp = v3.len(s.vel);
  const drag = v3.scale(s.vel, -(DRAG_QUAD * sp + DRAG_LIN));
  const acc = v3.add(v3.add(v3.scale(up, thrust), drag), [0, -G, 0]);
  const vel = v3.add(s.vel, v3.scale(acc, dt));
  let pos = v3.add(s.pos, v3.scale(vel, dt));
  let outVel = vel;
  if (pos[1] < 0.05) {
    // ground contact: the quad sits on the ground and slides with friction (about 0.7 g)
    pos = [pos[0], 0.05, pos[2]];
    const k = Math.max(0, 1 - 7 * dt);
    outVel = [vel[0] * k, Math.max(0, vel[1]), vel[2] * k];
  }
  return { pos, vel: outVel, q };
}

export const SIM_HZ = 240;

/** Run the model over a stick function and return samples at SIM_HZ / every `every` steps. */
export function simulate(
  start: StartCondition,
  duration: number,
  sticksAt: (t: number) => Sticks,
  every = 4,
): Sample[] {
  const dt = 1 / SIM_HZ;
  let s = initialState(start);
  const out: Sample[] = [{ ...s, t: 0, sticks: sticksAt(0) }];
  const n = Math.ceil(duration * SIM_HZ);
  for (let i = 1; i <= n; i++) {
    const t = i * dt;
    const st = sticksAt(t);
    s = step(s, st, dt);
    if (i % every === 0 || i === n) out.push({ ...s, t, sticks: st });
  }
  return out;
}

/** Euler-ish readout for debugging/HUD: pitch (nose up +), roll (right down +), heading (deg). */
export function attitude(q: Quat) {
  const fwd = qRotate(q, [0, 0, -1]);
  const right = qRotate(q, [1, 0, 0]);
  const up = qRotate(q, [0, 1, 0]);
  return {
    pitch: Math.asin(Math.max(-1, Math.min(1, fwd[1]))) / DEG,
    roll: Math.asin(Math.max(-1, Math.min(1, -right[1]))) / DEG,
    heading: Math.atan2(fwd[0], -fwd[2]) / DEG,
    upsideDown: up[1] < 0,
    up,
    fwd,
  };
}
