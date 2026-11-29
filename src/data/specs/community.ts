import { hold, rot, type Spec } from '../build.ts';
import type { Segment } from '../../sim/timeline.ts';

/**
 * Tricks from the community trick index (get-the-manual.github.io): its catalogue page defines Vortex,
 * Dolphin Dive, Inverse HalfCube and Infinite Boomerang. Four more (Maverick to Matty, Wide Boomerang,
 * Roll Backwards, Backward Climb) have no written definition anywhere we found; they are built from their
 * names and their defined parent tricks, and their descriptions say so.
 */

const r = (a: number, b: number, s: number) => {
  const o: number[] = [];
  for (let x = a; x <= b + 1e-9; x += s) o.push(+x.toFixed(3));
  return o;
};
const FROM_NAME = 'The source lists this trick only by name and a video, so this breakdown is built from the name and its parent tricks.';

const halfMattyCycle = (n: number, push: number, thr: number): Segment[] => [
  hold(0.25, 0.85, [`Pop ${n}`, 'Short punch for height']),
  hold(push, thr, [`Push ${n}`, 'Pitch away (forward) with throttle'], { pitch: 0.8 }),
  rot('roll', 180, 0.3, [`Roll ${n}`, 'FULL roll 180°: facing the pole again']),
  hold(0.35, 0.45, [`Settle ${n}`, 'Throttle on, settle facing it']),
];

export const COMMUNITY_SPECS: Spec[] = [
  {
    id: 'vortex', name: 'Vortex', aka: ['Toilet Flush'], source: 'trickindex', difficulty: 6, tags: ['freestyle', 'proximity'], scene: 'pole', diagram: 'top',
    summary: 'Past a pole, pitch back 180° to look behind you, then roll one and a half turns.',
    description: 'Flying past a pole or bridge pier, pitch back 180° so the camera looks behind you at it, then roll 540° (one and a half turns). You come out upright, facing back at the pole.',
    knobs: { alt: [4, 6, 8], speed: [6, 8], b: [0.5, 0.65, 0.8], c: [0.4, 0.6, 0.8] },
    build: (k) => ({
      gateAt: 0.45,
      start: { altitude: k.alt, speed: k.speed },
      segments: [hold(0.5, 0.27, ['Past the pole', 'Fly by it']), rot('pitch', -180, 0.1, ['Look back', 'FULL pitch back 180°: look behind you']), rot('roll', 540, 0.1, ['Roll 540°', 'FULL roll one and a half turns']), hold(k.c, k.b, ['Catch it', 'Throttle on, facing the pole']), hold(0.5, 0.3, ['Settle', 'Hold'])],
    }),
    tips: ['Keep the pole in view through the roll.'], mistakes: ['Stopping the roll at 360°'], prerequisites: ['roll', 'cradle'],
  },
  {
    id: 'dolphin-dive', name: 'Dolphin Dive', source: 'trickindex', difficulty: 5, tags: ['freestyle'], scene: 'open', diagram: 'side',
    summary: 'Climb to a stall, then pitch away 180° at the top and dive out.',
    description: 'Punch up and let the quad stall at the top. Right at the stall, pitch away (forward) 180° and dive, then pull out with throttle: the path arcs like a dolphin breaching and diving back in.',
    knobs: { alt: [3, 5], speed: [4, 6], a: r(0.3, 0.6, 0.1), b: r(0.3, 0.9, 0.2), c: [0.8, 1] },
    build: (k) => ({
      start: { altitude: k.alt, speed: k.speed },
      segments: [hold(0.4, 0.27, ['Cruise', 'Flying forward']), hold(k.a, 0.85, ['Climb', 'Punch up']), hold(0.35, 0.05, ['Stall', 'Throttle off at the top']), rot('pitch', 180, 0.05, ['Pitch away', 'FULL pitch forward 180° at the stall']), hold(0.35, 0.1, ['Dive', 'Nose down, falling']), hold(k.b, k.c, ['Pull out', 'Pitch back with throttle'], { pitch: -0.6 }), hold(0.6, 0.3, ['Away', 'Level out'])],
    }),
    tips: ['Pitch at the very top, not on the way up.'], mistakes: ['Pulling out too late'], prerequisites: ['stall', 'front-flip'],
  },
  {
    id: 'inverse-halfcube', name: 'Inverse HalfCube', source: 'trickindex', difficulty: 6, tags: ['freestyle'], scene: 'open',
    summary: 'A full yaw spin, a half flip away, then a half roll.',
    description: 'Pop up, spin a full 360° on yaw, pitch away 180° so you are upside down facing back, then roll 180° to come upright facing the way you came.',
    knobs: { alt: [8, 10], b: [0.55, 0.7], c: [0.4, 0.6] },
    build: (k) => ({
      start: { altitude: k.alt },
      segments: [hold(0.4, 0.25, ['Hover', 'Steady hover']), hold(0.3, 0.85, ['Pop up', 'Punch for height']), rot('yaw', 360, 0.2, ['Yaw 360°', 'FULL yaw spin']), rot('pitch', 180, 0.05, ['Half flip', 'FULL pitch away 180°']), rot('roll', 180, 0.05, ['Half roll', 'FULL roll 180° upright']), hold(k.c, k.b, ['Catch it', 'Facing back the way you came']), hold(0.6, 0.25, ['Hover', 'Back to hover'])],
    }),
    tips: ['Three separate, crisp moves.'], mistakes: ['Blending the flip into the roll'], prerequisites: ['yaw-spin', 'rubiks-cube'],
  },
  {
    id: 'infinite-boomerang', name: 'Infinite Boomerang', source: 'trickindex', difficulty: 7, tags: ['freestyle', 'proximity'], scene: 'pole', diagram: 'side',
    summary: 'Reverse Split-S in front of a pole, come out facing it, and repeat the same way.',
    description: 'In front of a pole, do a Reverse Split-S (pitch away, then roll 180°) so you come out facing the pole again, and immediately repeat it in the same direction, again and again. Shown here with two cycles.',
    knobs: { alt: [6, 9, 12], speed: [4, 6], a: r(0.2, 0.5, 0.05), b: [0.3, 0.45, 0.6], c: [0] },
    build: (k) => ({
      gateAt: 0.45,
      start: { altitude: k.alt, speed: k.speed },
      segments: [hold(0.5, 0.27, ['In front of the pole', 'Facing it']), ...halfMattyCycle(1, k.a, k.b), ...halfMattyCycle(2, k.a, k.b), hold(0.5, 0.3, ['Out', 'Fly off'])],
    }),
    tips: ['Same direction every cycle.'], mistakes: ['Drifting away from the pole with each cycle'], prerequisites: ['half-matty'],
  },
  {
    id: 'maverick-to-matty', name: 'Maverick to Matty', source: 'trickindex', difficulty: 6, tags: ['freestyle'], scene: 'loop-bar', diagram: 'side', goal: 'overUnder',
    summary: 'Float back over the bar maverick-style, then Matty flip back under it.',
    description: `Fly a Maverick Loop up and back over the bar, facing forward, then at the top push into a Matty flip and come back under it. ${FROM_NAME}`,
    knobs: { alt: [2.5, 3.5], speed: [6, 8], a: r(0.3, 0.7, 0.1), b: r(0.3, 0.9, 0.2), c: r(0.3, 0.9, 0.2) },
    build: (k) => ({
      start: { altitude: k.alt, speed: k.speed },
      segments: [hold(0.5, 0.27, ['Under the bar', 'Fly beneath it']), hold(k.a, 0.9, ['Maverick up', 'Pitch back with throttle, float up'], { pitch: -0.5 }), hold(k.b, 0.45, ['Over the top', 'Ease the throttle, facing forward']), hold(k.c, 1, ['Matty', 'Push FORWARD with full throttle: back under'], { pitch: 0.8 }), hold(0.7, 0.4, ['Out', 'Level out'])],
    }),
    tips: ['Maverick Loop and Matty Flip first.'], mistakes: ['Pushing before you are over the top'], prerequisites: ['maverick-loop', 'matty-flip'],
  },
  {
    id: 'wide-boomerang', name: 'Wide Boomerang', source: 'trickindex', difficulty: 5, tags: ['freestyle', 'flow'], scene: 'pole-center', diagram: 'top', goal: 'returns',
    summary: 'A boomerang on a much wider arc around the obstacle, back to where you started.',
    description: `The Boomerang on a wider line: slow down, swing out wide around the obstacle with yaw and a touch of roll, and come back to your starting point in one long arc. ${FROM_NAME}`,
    knobs: { alt: [3, 4], speed: [5, 6, 7], a: r(0.8, 2.2, 0.2), b: r(0.6, 2, 0.2), c: [0.5, 0.7, 0.9] },
    build: (k) => ({
      start: { altitude: k.alt, speed: k.speed },
      segments: [hold(0.6, 0.27, ['Approach', 'Toward the obstacle']), hold(0.25, 0.35, ['Pitch back + roll', 'Pitch back with a little right roll'], { pitch: -0.4, roll: 0.15 }), hold(k.a, 0.32, ['Swing wide', 'Gentle yaw left, wide around it'], { yaw: -k.c, roll: 0.1 }), hold(k.b, 0.42, ['Back', 'Throttle up, pitch forward toward the start'], { pitch: 0.25 }), hold(0.8, 0.26, ['Hover', 'Hover where you began'])],
    }),
    tips: ['Same inputs as the Boomerang, just gentler and longer.'], mistakes: ['Arc collapsing into a tight turn'], prerequisites: ['boomerang'],
  },
  {
    id: 'roll-backwards', name: 'Roll Backwards', source: 'trickindex', difficulty: 4, tags: ['freestyle'], scene: 'open', diagram: 'side',
    summary: 'A full roll while flying backwards.',
    description: `Fly backwards with the nose tilted up, pop a little, cut the throttle and throw a full 360° roll, then catch and keep drifting backwards. ${FROM_NAME}`,
    knobs: { alt: [6, 8], speed: [-4, -6], b: [0.5, 0.65], c: [0.4, 0.6] },
    build: (k) => ({ start: { altitude: k.alt, speed: k.speed }, segments: [hold(0.5, 0.25, ['Backwards', 'Drifting backwards']), hold(0.25, 0.75, ['Pop', 'Short punch']), rot('roll', 360, 0.05, ['Roll', 'Throttle off, FULL roll 360°']), hold(k.c, k.b, ['Catch it', 'Throttle on']), hold(0.6, 0.25, ['Drift', 'Keep drifting backwards'])] }),
    tips: ['Same timing as a normal roll.'], mistakes: ['Losing the backwards motion'], prerequisites: ['roll', 'reveal'],
  },
  {
    id: 'backward-climb', name: 'Backward Climb', source: 'trickindex', difficulty: 2, tags: ['cinematic', 'fundamentals'], scene: 'open', diagram: 'side',
    summary: 'Tilt back and climb steadily while flying backwards.',
    description: `Tip the nose back and add throttle so the quad climbs while moving backwards at a steady angle, then level out at the top. A steeper, faster version of the Reveal Pull-Back. ${FROM_NAME}`,
    knobs: { alt: [2], a: [1.2, 1.6, 2], b: [0.36, 0.4, 0.44], c: [0] },
    build: (k) => ({ start: { altitude: k.alt }, segments: [hold(0.5, 0.25, ['Hover', 'Facing the subject']), hold(0.35, 0.3, ['Tip back', 'Ease the nose back'], { pitch: -0.4, ramp: 0.12 }), hold(k.a, k.b, ['Climb backwards', 'Steady throttle: up and back'], { ramp: 0.15 }), hold(0.35, 0.25, ['Level out', 'Ease the nose forward'], { pitch: 0.4, ramp: 0.12 }), hold(0.6, 0.24, ['Hold', 'Settle'])] }),
    tips: ['Throttle and tilt move together.'], mistakes: ['Too much tilt, so it drifts instead of climbing'], prerequisites: ['reveal'],
  },
];
