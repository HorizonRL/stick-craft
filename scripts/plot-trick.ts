// ASCII plot of a trick's path, for checking shapes without a browser.
// Usage: node --experimental-strip-types scripts/plot-trick.ts <id> [side|top]
declare const process: { argv: string[] };
import { TRICKS } from '../src/data/tricks.ts';
import { buildTimeline } from '../src/sim/timeline.ts';
import { simulate } from '../src/sim/flight.ts';

const [id, viewArg] = process.argv.slice(2);
const trick = TRICKS.find((t) => t.id === id);
if (!trick) throw new Error('unknown trick ' + id);
const tl = buildTimeline(trick.segments);
const s = simulate(trick.start, tl.duration, tl.sticksAt, 4);
const view = viewArg ?? 'top';
const pts = s.map((p) => (view === 'side' ? [-p.pos[2], p.pos[1]] : [p.pos[0], -p.pos[2]]));
const us = pts.map((p) => p[0]);
const vs = pts.map((p) => p[1]);
const [u0, u1, v0, v1] = [Math.min(...us), Math.max(...us), Math.min(...vs), Math.max(...vs)];
const span = Math.max(u1 - u0, (v1 - v0) * 2, 1);
const W = 70;
const H = Math.max(8, Math.round(((v1 - v0) / span) * W * 0.5) + 1);
const grid = Array.from({ length: H }, () => Array(W).fill(' '));
pts.forEach(([u, v], i) => {
  const x = Math.round(((u - u0) / span) * (W - 1));
  const y = H - 1 - Math.round(((v - v0) / (span / 2)) * ((W - 1) / 2) * (H > 1 ? 1 : 0));
  if (y >= 0 && y < H && x >= 0 && x < W) grid[y][x] = i === 0 ? 'S' : i === pts.length - 1 ? 'E' : grid[y][x] === ' ' ? '.' : grid[y][x];
});
console.log(`${trick.id} ${view}: u ${u0.toFixed(1)}..${u1.toFixed(1)}  v ${v0.toFixed(1)}..${v1.toFixed(1)} m`);
console.log(grid.map((r) => '|' + r.join('')).join('\n'));
