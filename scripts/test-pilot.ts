// Calibrates pilot-flown turns: prints heading change per step, height band and circle sizes.
// Usage: node --experimental-strip-types scripts/test-pilot.ts orbit <hold>
//        node --experimental-strip-types scripts/test-pilot.ts eight <hold1> <hold2>
declare const process: { argv: string[] };
import { fly } from '../src/sim/fly.ts';
import type { Segment } from '../src/sim/timeline.ts';
import type { Sample } from '../src/sim/flight.ts';

const [mode, h1s, h2s] = process.argv.slice(2);
const h1 = Number(h1s ?? 3);
const h2 = Number(h2s ?? h1);
const segs: Segment[] =
  mode === 'eight'
    ? [
        { d: 0.4, thr: 0.27 },
        { d: 0.6, pilot: { bank: -55 } },
        { d: h1, pilot: { bank: -55 } },
        { d: 0.8, pilot: { bank: 55 } },
        { d: h2, pilot: { bank: 55 } },
        { d: 0.8, pilot: { bank: 0 } },
        { d: 0.6, pilot: { bank: 0 } },
      ]
    : [
        { d: 0.4, thr: 0.27 },
        { d: 0.6, pilot: { bank: -55 } },
        { d: h1, pilot: { bank: -55 } },
        { d: 0.8, pilot: { bank: 0 } },
        { d: 0.6, pilot: { bank: 0 } },
      ];
const { samples } = fly({ altitude: 5, speed: 10 }, segs, 2);
const hdg = (p: Sample) => (Math.atan2(p.vel[0], -p.vel[2]) * 180) / Math.PI;
let t0 = 0;
const out: string[] = [];
for (const seg of segs) {
  const part = samples.filter((p) => p.t >= t0 && p.t <= t0 + seg.d);
  let acc = 0;
  for (let i = 1; i < part.length; i++) {
    let d = hdg(part[i]) - hdg(part[i - 1]);
    if (d > 180) d -= 360;
    if (d < -180) d += 360;
    acc += d;
  }
  out.push(`${seg.pilot ? 'bank ' + seg.pilot.bank : 'manual'} ${seg.d}s: ${acc.toFixed(0)}°`);
  t0 += seg.d;
}
const alts = samples.map((p) => p.pos[1]);
const end = samples[samples.length - 1];
console.log(out.join(' | '));
console.log(
  `alt ${Math.min(...alts).toFixed(2)}..${Math.max(...alts).toFixed(2)} | end heading ${hdg(end).toFixed(0)} | end x ${end.pos[0].toFixed(1)} z ${end.pos[2].toFixed(1)}`,
);
