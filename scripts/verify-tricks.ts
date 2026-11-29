// Runs every trick through the flight model and prints how it ends up.
// Checks: no unplanned ground contact, ends upright and roughly level, never flies through an obstacle,
// and over-and-under tricks really pass over the object and back under it.
// Usage: npm run verify-tricks            (all tricks)
//        npm run verify-tricks -- <id...>  (only these)
declare const process: { argv: string[]; exitCode?: number };
import { TRICKS, SPEC_GOALS } from '../src/data/tricks.ts';
import { fly } from '../src/sim/fly.ts';
import { attitude, initialState } from '../src/sim/flight.ts';
import { checkFlight } from '../src/sim/checks.ts';

const only = process.argv.slice(2);
let bad = 0;
let count = 0;
for (const trick of TRICKS) {
  if (only.length && !only.includes(trick.id)) continue;
  count++;
  const { timeline: tl, samples } = fly(trick.start, trick.segments, 2);
  const end = samples[samples.length - 1];
  const a0 = attitude(initialState(trick.start).q);
  const c = checkFlight(trick, samples, SPEC_GOALS[trick.id]);
  if (c.issues.length) bad++;
  console.log(
    `${trick.id.padEnd(24)} dur ${tl.duration.toFixed(2)}s | pitch ${a0.pitch.toFixed(0)}→${c.exitPitch.toFixed(0)} roll ${c.exitRoll.toFixed(0)} hdg ${c.heading.toFixed(0)} | alt ${trick.start.altitude}→${end.pos[1].toFixed(1)} (min ${c.minAlt.toFixed(1)} max ${c.maxAlt.toFixed(1)})${c.loopSep !== undefined ? ` | over/under gap ${c.loopSep.toFixed(1)} m` : ''} ${c.issues.length ? '  <-- ' + c.issues.join(', ') : ''}`,
  );
}
console.log(bad ? `\n${bad} of ${count} trick(s) need tuning` : `\nall ${count} tricks pass: upright, airborne, clear of obstacles`);
if (bad) process.exitCode = 1;
