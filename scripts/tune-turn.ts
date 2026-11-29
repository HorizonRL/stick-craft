// Searches stick inputs for a level, constant-radius banked turn of a given width,
// then appends an exact "level out" correction so the quad exits at cruise attitude.
// Usage: node --experimental-strip-types scripts/tune-turn.ts <speed> <turnDeg> <rollStick> <targetWidth> [left]
declare const process: { argv: string[] };
import { buildTimeline, type Segment } from '../src/sim/timeline.ts';
import {
  simulate,
  stickToRate,
  attitude,
  cruiseFor,
  initialState,
  qMul,
  type Quat,
} from '../src/sim/flight.ts';

const speed = Number(process.argv[2] ?? 12);
const turnDeg = Number(process.argv[3] ?? 180);
const rollStick = Number(process.argv[4] ?? 0.7);
const targetWidth = Number(process.argv[5] ?? 16);
const dir = process.argv[6] === 'left' ? -1 : 1;
const cruise = +cruiseFor(speed).throttle.toFixed(2);
const ALT = 6;
const r = (a: number, b: number, s: number) => {
  const o: number[] = [];
  for (let x = a; x <= b + 1e-9; x += s) o.push(+x.toFixed(3));
  return o;
};

function invRate(rate: number): number {
  // solve x * (200 + 470 x^2) = |rate|
  const target = Math.min(670, Math.abs(rate));
  let x = 0.5;
  for (let i = 0; i < 30; i++) {
    const f = stickToRate(x) - target;
    const df = 200 + 3 * 470 * x * x;
    x = Math.max(0, Math.min(1, x - f / df));
  }
  return Math.sign(rate) * x;
}

function velHeading(samples: ReturnType<typeof simulate>) {
  let prev = 0;
  let acc = 0;
  return samples.map((s, i) => {
    const h = (Math.atan2(s.vel[0], -s.vel[2]) * 180) / Math.PI;
    if (i === 0) {
      prev = h;
      return 0;
    }
    let d = h - prev;
    if (d > 180) d -= 360;
    if (d < -180) d += 360;
    acc += d;
    prev = h;
    return acc;
  });
}

/** Append a segment whose constant body rates rotate the quad exactly onto level cruise attitude at its current heading. */
export function levelOut(segs: Segment[], dur = 0.3, spd = speed, alt = ALT): Segment[] {
  const tl = buildTimeline(segs);
  const s = simulate({ altitude: alt, speed: spd }, tl.duration, tl.sticksAt, 1);
  const q = s[s.length - 1].q;
  const a = attitude(q);
  // target: same heading, cruise tilt, no roll
  const tilt = (cruiseFor(spd).tiltDeg * Math.PI) / 180;
  const h = (-a.heading * Math.PI) / 180; // world yaw (positive = left)
  const qy: Quat = [0, Math.sin(h / 2), 0, Math.cos(h / 2)];
  const qp: Quat = [Math.sin(-tilt / 2), 0, 0, Math.cos(-tilt / 2)];
  const target = qMul(qy, qp);
  // body-frame delta: q * d = target  ->  d = conj(q) * target
  const conj: Quat = [-q[0], -q[1], -q[2], q[3]];
  let d = qMul(conj, target);
  if (d[3] < 0) d = [-d[0], -d[1], -d[2], -d[3]];
  const ang = 2 * Math.acos(Math.min(1, d[3]));
  const sn = Math.sqrt(1 - d[3] * d[3]) || 1;
  const axis = [d[0] / sn, d[1] / sn, d[2] / sn];
  const rateDeg = ((ang / dur) * 180) / Math.PI;
  // body rates (x,y,z) = -(pitch, yaw, roll) stick rates
  return [
    ...segs,
    {
      d: dur,
      thr: +cruiseFor(spd).throttle.toFixed(2),
      pitch: +invRate(-axis[0] * rateDeg).toFixed(2),
      yaw: +invRate(-axis[1] * rateDeg).toFixed(2),
      roll: +invRate(-axis[2] * rateDeg).toFixed(2),
      ramp: 0.05,
    },
    { d: 0.6, thr: +cruiseFor(spd).throttle.toFixed(2) },
  ];
}

if (process.argv[1]?.endsWith('tune-turn.ts')) search();
function search() {
let best: { score: number; segs: Segment[]; info: string } | null = null;
for (const bank of [35, 45, 55, 65, 75])
  for (const pitch of r(0.1, 0.7, 0.05))
    for (const yaw of r(0, 0.4, 0.05))
      for (const thr of r(0.3, 1, 0.05)) {
        const rd = bank / stickToRate(rollStick);
        const probe: Segment[] = [
          { d: 0.4, thr: cruise },
          { d: rd, thr: cruise, roll: rollStick * dir },
          { d: 8, thr, pitch: -pitch, yaw: yaw * dir },
        ];
        const tl0 = buildTimeline(probe);
        const s0 = simulate({ altitude: ALT, speed }, tl0.duration, tl0.sticksAt, 4);
        const h0 = velHeading(s0);
        const iHit = h0.findIndex((h) => Math.abs(h) >= turnDeg - 6);
        if (iHit < 0) continue;
        const carve = s0[iHit].t - 0.4 - rd;
        if (carve < 0.3 || carve > 7) continue;
        // quick reject on the probe: altitude must stay near level during the carve
        const probeAlt = s0.slice(0, iHit + 1).map((x) => Math.abs(x.pos[1] - ALT));
        if (Math.max(...probeAlt) > 4) continue;
        const segs = levelOut([
          { d: 0.4, thr: cruise },
          { d: +rd.toFixed(3), thr: cruise, roll: rollStick * dir },
          { d: +carve.toFixed(2), thr, pitch: -pitch, yaw: yaw * dir },
        ]);
        const tl = buildTimeline(segs);
        const s = simulate({ altitude: ALT, speed }, tl.duration, tl.sticksAt, 4);
        const end = s[s.length - 1];
        const a = attitude(end.q);
        if (a.upsideDown) continue;
        const altDev = Math.max(...s.map((x) => Math.abs(x.pos[1] - ALT)));
        const xs = s.map((x) => x.pos[0]);
        const width = Math.max(...xs) - Math.min(...xs);
        const vEnd = Math.hypot(end.vel[0], end.vel[2]);
        const hEnd = velHeading(s).at(-1)!;
        const score =
          altDev * 1.5 +
          Math.abs(width - targetWidth) * 0.35 +
          Math.abs(Math.abs(hEnd) - turnDeg) * 0.12 +
          Math.max(0, speed * 0.7 - vEnd) * 0.8;
        if (!best || score < best.score)
          best = {
            score,
            segs,
            info: `bank ${bank} heading ${hEnd.toFixed(0)} altDev ${altDev.toFixed(1)} width ${width.toFixed(1)} vEnd ${vEnd.toFixed(1)} exit roll ${a.roll.toFixed(0)} pitch ${a.pitch.toFixed(0)}`,
          };
      }
console.log(`speed ${speed} cruise ${cruise}`);
console.log(best?.info);
console.log(JSON.stringify(best?.segs));
}
void initialState;
