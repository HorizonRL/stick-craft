// Searches stick inputs for Barani, Power Swap, Side Loop, Stall Rewind and Reverse Knife Edge.
// Usage: node --experimental-strip-types scripts/tune-batch.ts <barani|swap|sideloop|stallrewind|rke>
declare const process: { argv: string[] };
import { fly } from '../src/sim/fly.ts';
import { attitude, qRotate, type Sample } from '../src/sim/flight.ts';
import type { Segment } from '../src/sim/timeline.ts';

const mode = process.argv[2];
const r = (a: number, b: number, s: number) => {
  const o: number[] = [];
  for (let x = a; x <= b + 1e-9; x += s) o.push(+x.toFixed(3));
  return o;
};
type Best = { score: number; segs: Segment[]; info: string; start: object };
let best: Best | null = null;
const keep = (b: Best) => {
  if (!best || b.score < best.score) best = b;
};
const at = (s: Sample[], t: number) => s.find((p) => p.t >= t) ?? s[s.length - 1];

/** Gate set at time `gateT`; returns bar height and whether the path goes over it and later back under it. */
function overAndUnder(s: Sample[], gateT: number, backDir: 1 | -1 | 0) {
  const g = at(s, gateT);
  const bar = Math.max(1.6, g.pos[1]) + 1.2;
  let iTop = 0;
  s.forEach((p, i) => {
    if (p.pos[1] > s[iTop].pos[1]) iTop = i;
  });
  const apex = s[iTop].pos[1];
  // after the apex, the quad must pass the gate's z again, moving in backDir (+1 = toward +z), under the bar
  let under: Sample | null = null;
  for (let i = iTop + 1; i < s.length; i++) {
    const a = s[i - 1].pos[2] - g.pos[2];
    const b = s[i].pos[2] - g.pos[2];
    if (a * b <= 0 && (backDir === 0 || Math.sign(s[i].vel[2]) === backDir)) {
      under = s[i];
      break;
    }
  }
  return { bar, apex, under, gz: g.pos[2] };
}

if (mode === 'barani' || mode === 'swap') {
  // under the gate, half power loop to inverted at the top, 180° yaw (barani) or roll (swap), then a Matty back under
  const start = { altitude: 2.5, speed: 10 };
  for (const d1 of r(0.45, 0.8, 0.05))
    for (const t2 of [0, 0.1, 0.2])
      for (const a3 of [...r(-1, -0.4, 0.1), ...r(0.4, 1, 0.1)])
        for (const t3 of r(0.3, 1, 0.1))
          for (const d3 of r(0.2, 0.8, 0.05)) {
            const swap: Segment = mode === 'barani' ? { d: 0.27, thr: t2, yaw: 1, ramp: 0.04 } : { d: 0.27, thr: t2, roll: 1, ramp: 0.04 };
            const segs: Segment[] = [
              { d: 0.6, thr: 0.27 },
              { d: d1, thr: 1, pitch: -0.6 },
              swap,
              { d: d3, thr: t3, pitch: a3 },
              { d: 0.7, thr: 0.4 },
            ];
            const { samples: s } = fly(start, segs, 4);
            const minAlt = Math.min(...s.map((p) => p.pos[1]));
            if (minAlt < 1) continue;
            const a = attitude(s[s.length - 1].q);
            if (a.upsideDown || Math.abs(a.roll) > 20) continue;
            const o = overAndUnder(s, 0.55, mode === 'barani' ? -1 : 0);
            if (!o.under) continue;
            const clearOver = o.apex - o.bar;
            const clearUnder = o.bar - o.under.pos[1];
            if (clearOver < 1 || clearUnder < 0.6 || o.under.pos[1] < 0.8) continue;
            keep({
              score: Math.abs(clearOver - 2.5) + Math.abs(clearUnder - 1.4) * 2 + Math.abs(a.roll) * 0.05 + Math.abs(a.pitch + 20) * 0.02 + d1 + d3,
              segs,
              start,
              info: `bar ${o.bar.toFixed(1)} apex ${o.apex.toFixed(1)} back under at ${o.under.pos[1].toFixed(1)} (t ${o.under.t.toFixed(2)}) min ${minAlt.toFixed(1)} exit pitch ${a.pitch.toFixed(0)} roll ${a.roll.toFixed(0)} hdg ${a.heading.toFixed(0)}`,
            });
          }
} else if (mode === 'sideloop') {
  // under the gate, yaw 90°, then a loop on the roll axis back over the bar and under it again
  const start = { altitude: 2.5, speed: 10 };
  for (const r1 of [0.5, 0.6, 0.7, -0.5, -0.6, -0.7])
    for (const d1 of r(0.4, 0.8, 0.05))
      for (const r2 of [0.4, 0.5, 0.6, 0.7])
        for (const t2 of [0.15, 0.25, 0.35])
          for (const d2 of r(0.2, 0.7, 0.05)) {
            const sg = Math.sign(r1);
            // finish the 360° of roll with full stick and throttle
            const ar = Math.abs(r1);
            const done = (ar * (200 + 470 * ar * ar)) * d1 + (r2 * (200 + 470 * r2 * r2)) * d2;
            const left = 360 - done;
            if (left < 30) continue;
            const d3 = left / 670;
            const segs: Segment[] = [
              { d: 0.6, thr: 0.27 },
              { d: 0.134, thr: 0.4, yaw: 1, ramp: 0.03 },
              { d: d1, thr: 1, roll: r1 },
              { d: d2, thr: t2, roll: r2 * sg },
              { d: +d3.toFixed(3), thr: 0.95, roll: sg },
              { d: 0.7, thr: 0.35 },
            ];
            const { samples: s } = fly(start, segs, 4);
            const minAlt = Math.min(...s.map((p) => p.pos[1]));
            if (minAlt < 1) continue;
            const a = attitude(s[s.length - 1].q);
            if (a.upsideDown || Math.abs(a.roll) > 20) continue;
            const o = overAndUnder(s, 0.55, 0);
            if (!o.under) continue;
            const clearOver = o.apex - o.bar;
            const clearUnder = o.bar - o.under.pos[1];
            if (clearOver < 1 || clearUnder < 0.6 || o.under.pos[1] < 0.8) continue;
            const side = Math.max(...s.map((p) => Math.abs(p.pos[0])));
            keep({
              score: Math.abs(clearOver - 2.5) + Math.abs(clearUnder - 1.4) * 2 + side * 0.3 + Math.abs(a.roll) * 0.05,
              segs,
              start,
              info: `bar ${o.bar.toFixed(1)} apex ${o.apex.toFixed(1)} back under at ${o.under.pos[1].toFixed(1)} sideways drift ${side.toFixed(1)} exit roll ${a.roll.toFixed(0)} pitch ${a.pitch.toFixed(0)}`,
            });
          }
} else if (mode === 'stallrewind') {
  // climb at the pillar, cut throttle to stall, tip back and descend backwards along the climb path, level out low
  const start = { altitude: 2, speed: 8 };
  for (const p1 of r(0.3, 0.6, 0.1))
    for (const climb of r(0.3, 0.8, 0.1))
      for (const stall of r(0.2, 0.6, 0.1))
        for (const back of r(0.3, 0.7, 0.1))
          for (const t4 of r(0.12, 0.26, 0.02))
            for (const D of r(0.8, 2.2, 0.2)) {
              const segs: Segment[] = [
                { d: 0.4, thr: 0.26 },
                { d: 0.2, thr: 0.9, pitch: -p1 },
                { d: climb, thr: 0.8 },
                { d: stall, thr: 0.05 },
                { d: 0.25, thr: 0.2, pitch: -back },
                { d: D, thr: t4 },
                { d: 0.25, thr: 0.5, pitch: back },
                { d: 0.6, thr: 0.27 },
              ];
              const { samples: s } = fly(start, segs, 4);
              const minAlt = Math.min(...s.slice(5).map((p) => p.pos[1]));
              if (minAlt < 1) continue;
              const a = attitude(s[s.length - 1].q);
              if (a.upsideDown) continue;
              let iTop = 0;
              s.forEach((p, i) => {
                if (p.pos[1] > s[iTop].pos[1]) iTop = i;
              });
              const top = s[iTop];
              const end = s[s.length - 1];
              const backDist = end.pos[2] - top.pos[2];
              const up = s.slice(0, iTop);
              const down = s.slice(iTop);
              let err = 0;
              let n = 0;
              for (const d of down) {
                const u = up.reduce((m, p) => (Math.abs(p.pos[1] - d.pos[1]) < Math.abs(m.pos[1] - d.pos[1]) ? p : m), up[0]);
                if (Math.abs(u.pos[1] - d.pos[1]) < 0.3) {
                  err += Math.abs(u.pos[2] - d.pos[2]);
                  n++;
                }
              }
              if (n < 10 || backDist < 4 || top.pos[1] < 7) continue;
              keep({
                score: err / n + Math.abs(end.pos[1] - 2.5) * 0.6 + Math.abs(a.pitch) * 0.04 + Math.hypot(end.vel[0], end.vel[2]) * 0.15,
                segs,
                start,
                info: `apex ${top.pos[1].toFixed(1)} | descent off the climb path by ${(err / n).toFixed(2)} m avg | came back ${backDist.toFixed(1)} m | end alt ${end.pos[1].toFixed(1)} | exit pitch ${a.pitch.toFixed(0)} | end speed ${Math.hypot(...end.vel).toFixed(1)}`,
              });
            }
} else if (mode === 'rke') {
  // approach a narrow gap, combined pitch + roll so you pass through backwards on your side, then roll level
  const start = { altitude: 4, speed: 10 };
  for (const p of r(0.6, 1, 0.05))
    for (const ro of r(0.3, 1, 0.05))
      for (const yw of r(-1, 1, 0.1))
      for (const d of r(0.2, 0.4, 0.01)) {
        const segs: Segment[] = [
          { d: 0.4, thr: 0.27 },
          { d, thr: 0.15, pitch: p, roll: ro, yaw: yw, ramp: 0.04 },
          { d: 0.35, thr: 0.15 },
        ];
        const { samples: s } = fly(start, segs, 2);
        const q = at(s, 0.4 + d + 0.1).q;
        const fwd = qRotate(q, [0, 0, -1]);
        const right = qRotate(q, [1, 0, 0]);
        // want: nose pointing back (+z, level), right axis pointing straight up or down (on its side)
        const score = Math.hypot(fwd[0], fwd[1], fwd[2] - 1) + Math.hypot(right[0], right[2]) * 1.5;
        keep({
          score,
          segs,
          start,
          info: `nose (${fwd.map((x) => x.toFixed(2)).join(', ')}) right-axis (${right.map((x) => x.toFixed(2)).join(', ')})`,
        });
      }
}
const b = best as Best | null;
console.log(b?.info);
console.log(JSON.stringify(b?.start));
console.log(JSON.stringify(b?.segs));
