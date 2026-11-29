// Search for a Matty flip / outside loop: pitch FORWARD over a point, keep rotating with power,
// and come back underneath it travelling backwards.
declare const process: { argv: string[] };
import { buildTimeline, type Segment } from '../src/sim/timeline.ts';
import { simulate, stickToRate, attitude } from '../src/sim/flight.ts';

const r = (a: number, b: number, s: number) => {
  const o: number[] = [];
  for (let x = a; x <= b + 1e-9; x += s) o.push(+x.toFixed(3));
  return o;
};
const START = { altitude: 3, speed: 9, climb: 4 };
let best: { score: number; segs: Segment[]; info: string } | null = null;

for (const pop of [0, 0.2, 0.35])
  for (const a1 of r(0.3, 0.8, 0.1))
    for (const t1 of r(0.1, 1, 0.15))
      for (const d1 of r(0.2, 0.8, 0.1))
        for (const a2 of r(0.4, 1, 0.15))
          for (const t2 of r(0.3, 1, 0.1)) {
            const rot1 = stickToRate(a1) * d1;
            const left = 360 - rot1;
            if (left < 40) continue;
            const d2 = left / stickToRate(a2);
            if (d2 > 1.4) continue;
            const segs: Segment[] = [
              { d: 0.4, thr: 0.27 },
              ...(pop ? [{ d: pop, thr: 0.9 } as Segment] : []),
              { d: +d1.toFixed(3), thr: t1, pitch: a1 },
              { d: +d2.toFixed(3), thr: t2, pitch: a2 },
              { d: 0.6, thr: 0.4 },
            ];
            const tl = buildTimeline(segs);
            const s = simulate(START, tl.duration, tl.sticksAt, 4);
            const minAlt = Math.min(...s.map((x) => x.pos[1]));
            if (minAlt < 1) continue;
            const a = attitude(s[s.length - 1].q);
            if (a.upsideDown) continue;
            let iTop = 0;
            s.forEach((x, i) => {
              if (x.pos[1] > s[iTop].pos[1]) iTop = i;
            });
            const top = s[iTop];
            // after the apex: find a backward pass (vel z > 0) back across the apex's z, below it
            let under: (typeof s)[number] | null = null;
            for (let i = iTop + 1; i < s.length; i++) {
              const p = s[i - 1];
              const q = s[i];
              if (q.vel[2] > 0.5 && p.pos[2] < top.pos[2] && q.pos[2] >= top.pos[2]) {
                under = q;
                break;
              }
            }
            if (!under) continue;
            const clearance = top.pos[1] - under.pos[1]; // vertical gap between over-pass and under-pass
            if (clearance < 2.5) continue;
            const backSpeed = under.vel[2];
            const score =
              Math.abs(clearance - 4) * 1 + Math.max(0, 3 - backSpeed) * 1.5 + Math.max(0, top.pos[1] - 10) * 0.6 + Math.max(0, 2 - under.pos[1]) * 2;
            if (!best || score < best.score)
              best = {
                score,
                segs,
                info: `apex ${top.pos[1].toFixed(1)}m @z ${top.pos[2].toFixed(1)} | back under at ${under.pos[1].toFixed(1)}m t=${under.t.toFixed(2)} speed ${backSpeed.toFixed(1)} | min ${minAlt.toFixed(1)} | exit pitch ${a.pitch.toFixed(0)} roll ${a.roll.toFixed(0)}`,
              };
          }
console.log(best?.info);
console.log(JSON.stringify(best?.segs));
