// Searches each spec's knobs until the trick passes every check, and writes the winners to src/data/tuned.ts.
// Usage: node --experimental-strip-types scripts/autotune.ts            (all specs)
//        node --experimental-strip-types scripts/autotune.ts <id...>    (only these; others keep their values)
declare const process: { argv: string[]; exitCode?: number };
import { writeFileSync } from 'node:fs';
import { ALL_SPECS } from '../src/data/specs/index.ts';
import { knobsFor, specToTrick, type Knobs, type Spec } from '../src/data/build.ts';
import { TUNED } from '../src/data/tuned.ts';
import { fly } from '../src/sim/fly.ts';
import { cruiseFor } from '../src/sim/flight.ts';
import { checkFlight } from '../src/sim/checks.ts';

const only = process.argv.slice(2);
const out: Record<string, Partial<Knobs>> = { ...TUNED };
const failed: string[] = [];

function* combos(spec: Spec): Generator<Partial<Knobs>> {
  const keys = Object.keys(spec.knobs) as (keyof Knobs)[];
  const lists = keys.map((k) => spec.knobs[k] ?? []);
  const idx = keys.map(() => 0);
  if (!keys.length) {
    yield {};
    return;
  }
  while (true) {
    const c: Partial<Knobs> = {};
    keys.forEach((k, i) => (c[k] = lists[i][idx[i]]));
    yield c;
    let i = 0;
    while (i < keys.length) {
      idx[i]++;
      if (idx[i] < lists[i].length) break;
      idx[i] = 0;
      i++;
    }
    if (i === keys.length) return;
  }
}

for (const spec of ALL_SPECS) {
  if (only.length && !only.includes(spec.id)) continue;
  let best: { score: number; k: Partial<Knobs>; info: string } | null = null;
  let tried = 0;
  const reasons = new Map<string, number>();
  for (const k of combos(spec)) {
    tried++;
    const trick = specToTrick(spec, k);
    const { samples } = fly(trick.start, trick.segments, 3);
    const c = checkFlight(trick, samples, spec.goal, true);
    if (c.issues.length) {
      for (const i of c.issues) {
        const key = i.replace(/-?[0-9]+(.[0-9]+)?/g, '#');
        reasons.set(key, (reasons.get(key) ?? 0) + 1);
      }
      continue;
    }
    const full = knobsFor(spec, k);
    const cruiseTilt = -cruiseFor(Math.abs(full.speed)).tiltDeg;
    // prefer: lower start, exit close to normal flight attitude, a clear over/under gap, not absurdly high
    const score =
      full.alt * 0.08 +
      Math.abs(c.exitPitch - cruiseTilt) * 0.02 +
      Math.abs(c.exitRoll) * 0.03 +
      (c.loopSep !== undefined ? Math.abs(c.loopSep - 3) * 0.3 : 0) +
      Math.max(0, c.maxAlt - 25) * 0.1;
    if (!best || score < best.score)
      best = {
        score,
        k,
        info: `alt ${c.minAlt.toFixed(1)}–${c.maxAlt.toFixed(1)} m, exit pitch ${c.exitPitch.toFixed(0)}° roll ${c.exitRoll.toFixed(0)}°${c.loopSep !== undefined ? `, over/under gap ${c.loopSep.toFixed(1)} m` : ''}`,
      };
  }
  if (best) {
    out[spec.id] = best.k;
    console.log(`ok    ${spec.id.padEnd(26)} (${tried} tried) ${best.info}  ${JSON.stringify(best.k)}`);
  } else {
    failed.push(spec.id);
    const top = [...reasons.entries()].sort((x, y) => y[1] - x[1]).slice(0, 3).map(([k, n]) => `${k} ×${n}`).join('; ');
    console.log(`FAIL  ${spec.id.padEnd(26)} (${tried} tried) ${top}`);
  }
}

const body = Object.keys(out)
  .sort()
  .map((id) => `  '${id}': ${JSON.stringify(out[id]).replace(/"(\w+)":/g, '$1: ')},`)
  .join('\n');
writeFileSync(
  new URL('../src/data/tuned.ts', import.meta.url),
  `// Written by scripts/autotune.ts: the knob values that make each spec-built trick pass every check.\nimport type { Knobs } from './build.ts';\n\nexport const TUNED: Record<string, Partial<Knobs>> = {\n${body}\n};\n`,
);
console.log(failed.length ? `\n${failed.length} spec(s) failed: ${failed.join(', ')}` : '\nall specs tuned');
if (failed.length) process.exitCode = 1;
