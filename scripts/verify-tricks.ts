// Runs every trick through the flight model and prints how it ends up.
// Usage: npm run verify-tricks
import { TRICKS } from '../src/data/tricks.ts';
import { buildTimeline } from '../src/sim/timeline.ts';
import { simulate, attitude, initialState } from '../src/sim/flight.ts';

let bad = 0;
for (const trick of TRICKS) {
  const tl = buildTimeline(trick.segments);
  const samples = simulate(trick.start, tl.duration, tl.sticksAt);
  const end = samples[samples.length - 1];
  const a0 = attitude(initialState(trick.start).q);
  const a = attitude(end.q);
  const minAlt = Math.min(...samples.map((s) => s.pos[1]));
  const maxAlt = Math.max(...samples.map((s) => s.pos[1]));
  const crashed = minAlt <= 0.06;
  const issues: string[] = [];
  if (crashed) issues.push('HIT GROUND');
  if (a.upsideDown) issues.push('ENDS INVERTED');
  if (Math.abs(a.roll) > 15) issues.push(`roll ${a.roll.toFixed(0)}`);
  if (issues.length) bad++;
  console.log(
    `${trick.id.padEnd(20)} dur ${tl.duration.toFixed(2)}s | pitch ${a0.pitch.toFixed(0)}→${a.pitch.toFixed(0)} roll ${a.roll.toFixed(0)} hdg ${a.heading.toFixed(0)} | alt ${trick.start.altitude}→${end.pos[1].toFixed(1)} (min ${minAlt.toFixed(1)} max ${maxAlt.toFixed(1)}) | pos x ${end.pos[0].toFixed(1)} z ${end.pos[2].toFixed(1)} | spd ${Math.hypot(...end.vel).toFixed(1)} ${issues.length ? '  <-- ' + issues.join(', ') : ''}`,
  );
}
console.log(bad ? `\n${bad} trick(s) need tuning` : '\nall tricks end upright and airborne');
