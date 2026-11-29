import { hold, rot, type Spec } from '../build.ts';
import type { Segment } from '../../sim/timeline.ts';

/**
 * Loop families from the Prowhooper encyclopedia: powerloops, maverick loops, matty flips, split S.
 * Each is written from its definition; knobs are searched by scripts/autotune.ts so the quad really goes
 * over the object and back under it (goal 'overUnder' places the bar between the two passes).
 */

const r = (a: number, b: number, s: number) => {
  const o: number[] = [];
  for (let x = a; x <= b + 1e-9; x += s) o.push(+x.toFixed(3));
  return o;
};

// ---------- shared pieces ----------
const approachUnder = () => hold(0.6, 0.27, ['Under the bar', 'Through the gate with speed']);
const pullUp = (d: number) => hold(d, 1, ['Pull back + throttle', 'Up and over the bar'], { pitch: -0.6 });
const finishLoop = (b: number, c: number): Segment[] => [
  hold(b, 0.35, ['Finish the loop', 'Pull back over the top'], { pitch: -0.8 }),
  hold(c, 0.95, ['Catch it', 'Punch at the bottom to stop the fall'], { pitch: -1 }),
  hold(0.7, 0.3, ['Back through', 'Level out and fly back under']),
];
const mattyBack = (c: number): Segment[] => [
  hold(c, 1, ['Matty back', 'Push FORWARD with full throttle, back down and under'], { pitch: 0.9 }),
  hold(0.7, 0.4, ['Out', 'Level out, flying away reversed']),
];
const LOOP_KNOBS = { alt: [2.5, 3.5, 5], speed: [10], a: r(0.5, 0.75, 0.05), b: r(0.2, 0.6, 0.1), c: r(0.1, 0.45, 0.05) };
const loopStart = (k: { alt: number; speed: number }) => ({ altitude: k.alt, speed: k.speed });

// maverick: a loop where the camera keeps looking forward (tilt back, float over backwards, tilt forward)
const maverickUp = (a: number, b: number): Segment[] => [
  hold(0.5, 0.27, ['Under the bar', 'Fly beneath it']),
  hold(a, 0.9, ['Tilt back + throttle', 'Gradually pitch back: rise and drift backwards'], { pitch: -0.5 }),
  hold(b, 0.45, ['Over the top', 'Ease the throttle, still facing forward']),
];
const maverickDown = (a: number, c: number): Segment[] => [
  hold(a, 0.45, ['Tilt forward', 'Pitch forward to level'], { pitch: 0.5 }),
  hold(c, 0.5, ['Back under', 'Throttle on, back under the bar facing forward']),
  hold(0.6, 0.3, ['Out', 'Fly on']),
];
const MAV_KNOBS = { alt: [2.5, 3.5, 5], speed: [6, 8], a: r(0.3, 0.7, 0.1), b: r(0.3, 0.9, 0.2), c: r(0.4, 1.2, 0.2) };

// matty from over the object: climbing approach, pop, push forward over the top
const mattyStart = (k: { alt: number; speed: number }) => ({ altitude: k.alt, speed: k.speed, climb: 4 });
const mattyApproach = (): Segment[] => [
  hold(0.4, 0.27, ['Approach', 'Fly at the bar, climbing a little']),
  hold(0.2, 0.9, ['Pop', 'Short punch to clear the top']),
];
const MATTY_KNOBS = { alt: [3, 5, 7], speed: [9], a: r(0.3, 0.7, 0.2), b: r(0.4, 1.3, 0.15), c: r(0.3, 1, 0.175) };
// immelmann-style tricks must reach fully inverted at the top before the half roll
const IMMEL_KNOBS = { alt: [2.5, 3.5, 5], speed: [10], a: r(0.8, 1.1, 0.05), b: r(0.2, 0.6, 0.1), c: r(0.1, 0.7, 0.1) };
const BLIND_KNOBS = { alt: [3, 5, 7], speed: [8, 10], a: r(0.4, 1, 0.1), b: r(0.2, 0.8, 0.15), c: r(0.1, 0.5, 0.1) };

// split S: over the object, roll, dive down the back and pull through under it
const splitStart = (k: { alt: number; speed: number }) => ({ altitude: k.alt, speed: k.speed });
const SPLIT_KNOBS = { alt: [8, 11, 14], speed: [12], a: r(0.3, 0.7, 0.05), b: r(0.5, 0.8, 0.15), c: [0] };

export const LOOP_SPECS: Spec[] = [
  // ================= powerloops =================
  {
    id: 'power-flip', name: 'Power Flip', source: 'prowhooper', difficulty: 6, tags: ['freestyle'], scene: 'loop-bar', diagram: 'side', goal: 'overUnder',
    summary: 'A power loop with a back flip thrown in at the peak.',
    description: 'Start a power loop under the bar. At the very top, upside down, throw a full back flip, then finish the loop and come back under.',
    knobs: LOOP_KNOBS,
    build: (k) => ({ start: loopStart(k), segments: [approachUnder(), pullUp(k.a), rot('pitch', -360, 0, ['Back flip', 'Throttle off, FULL pitch back 360° at the top']), ...finishLoop(k.b, k.c)] }),
    tips: ['Same as the Power Roll, on the pitch axis.', 'Throttle to zero for the flip.'], mistakes: ['Flipping before the peak'], prerequisites: ['power-loop', 'back-flip'],
  },
  {
    id: 'reversed-power-flip', name: 'Reversed Power Flip', source: 'prowhooper', difficulty: 6, tags: ['freestyle'], scene: 'loop-bar', diagram: 'side', goal: 'overUnder',
    summary: 'A power loop with a front flip at the peak.',
    description: 'Like the Power Flip, but the flip at the top goes forward. Pull up into the loop, throw a full front flip upside down at the peak, then finish the loop back under the bar.',
    knobs: LOOP_KNOBS,
    build: (k) => ({ start: loopStart(k), segments: [approachUnder(), pullUp(k.a), rot('pitch', 360, 0, ['Front flip', 'Throttle off, FULL pitch forward 360° at the top']), ...finishLoop(k.b, k.c)] }),
    tips: ['The front flip fights the loop direction: commit to it.'], mistakes: ['Under-rotating, so the loop finishes crooked'], prerequisites: ['power-flip', 'front-flip'],
  },
  {
    id: 'inverted-360-powerloop', name: 'Inverted 360 Powerloop', source: 'prowhooper', difficulty: 10, tags: ['freestyle'], scene: 'loop-bar', diagram: 'side', goal: 'overUnder',
    summary: 'A power loop with a full 360° yaw spin while upside down at the peak.',
    description: 'Pull up into a power loop. At the peak, upside down, spin a full 360° on yaw, then finish the loop back under the bar. The yaw has to stop exactly where it started or the loop finishes off line.',
    knobs: LOOP_KNOBS,
    build: (k) => ({ start: loopStart(k), segments: [approachUnder(), pullUp(k.a), rot('yaw', 360, 0, ['Inverted 360', 'FULL yaw 360° while upside down']), ...finishLoop(k.b, k.c)] }),
    tips: ['Learn the inverted yaw spin on its own first.'], mistakes: ['Stopping the yaw short or long'], prerequisites: ['power-loop', 'inverted-yaw-spin'],
  },
  {
    id: 'power-split', name: 'Power Split', source: 'prowhooper', difficulty: 6, tags: ['freestyle'], scene: 'loop-bar', diagram: 'side', goal: 'overUnder',
    summary: 'Power loop up and over, then rewind into a Split S back over and under the bar.',
    description: 'Start a power loop. Just past the peak, half roll and pull through like a Split S, so instead of finishing the loop you rewind back over the bar and drop under it the other way.',
    knobs: LOOP_KNOBS,
    build: (k) => ({
      start: loopStart(k),
      segments: [
        approachUnder(), pullUp(k.a),
        rot('roll', 180, 0.1, ['Half roll', 'FULL roll 180° just past the peak']),
        hold(k.b + 0.2, 0.7, ['Split S', 'Pull back with throttle: rewind back over and under'], { pitch: -0.7 }),
        hold(k.c + 0.4, 0.35, ['Out', 'Level out flying the other way']),
      ],
    }),
    tips: ['The roll happens just after the top, not before.'], mistakes: ['Rolling at the bottom of the loop instead'], prerequisites: ['power-loop', 'split-s'],
  },
  {
    id: 'power-switch', name: 'Power Switch', source: 'prowhooper', difficulty: 8, tags: ['freestyle'], scene: 'loop-bar', diagram: 'side', goal: 'overUnder',
    summary: 'Power loop past the peak, level out, and rewind into a Matty back under.',
    description: 'Start under the bar and power loop up and over. Past the peak, level the quad out and switch into a Matty flip: push forward with throttle so you rewind back down and under the bar.',
    knobs: LOOP_KNOBS,
    build: (k) => ({
      start: loopStart(k),
      segments: [approachUnder(), pullUp(k.a), hold(0.15, 0.2, ['Level out', 'Past the peak: stop the rotation'], { pitch: -0.4 }), ...mattyBack(k.c + 0.2)],
    }),
    tips: ['The switch from pulling to pushing is the whole trick.'], mistakes: ['Hesitating at the top and stalling'], prerequisites: ['power-loop', 'matty-flip'],
  },
  {
    id: 'loop-to-matty', name: 'Loop to Matty', source: 'prowhooper', difficulty: 8, tags: ['freestyle'], scene: 'loop-bar', diagram: 'side', goal: 'overUnder',
    summary: 'Half a power loop to look back at the gate, then a Matty out the back.',
    description: 'Fly through, then half power loop, pitching back far enough to see the gate behind you. Then pitch forward into a Matty: you come back down moving backwards through the top of the gate and out the back.',
    knobs: LOOP_KNOBS,
    build: (k) => ({
      start: loopStart(k),
      segments: [approachUnder(), pullUp(k.a + 0.1), hold(0.12, 0.3, ['Look back', 'Keep pitching back until you see the gate'], { pitch: -0.6 }), ...mattyBack(k.c + 0.25)],
    }),
    tips: ['Look for the gate before you push.'], mistakes: ['Pushing too early and missing the gate'], prerequisites: ['power-switch'],
  },
  {
    id: 'beginner-switch', name: 'Beginner Switch', source: 'prowhooper', difficulty: 3, tags: ['freestyle'], scene: 'loop-bar', diagram: 'side', goal: 'overUnder',
    summary: 'Drift back over the bar facing forward, stall, rewind back over, then back under.',
    description: 'Pass under the bar, then gradually pitch back with throttle so you float up and back over its top while still facing forward. Past it, stall, then rewind back over with throttle, ease off over the top and drop back under it moving backwards.',
    knobs: MAV_KNOBS,
    build: (k) => ({
      start: loopStart(k),
      segments: [
        ...maverickUp(k.a, k.b),
        hold(0.35, 0.15, ['Stall', 'Let it stall past the bar']),
        hold(0.4, 0.7, ['Rewind', 'Throttle back on: back over the top']),
        ...maverickDown(k.a, k.c),
      ],
    }),
    tips: ['A gentle version of the power switch: no flips at all.'], mistakes: ['Pitching back so far the camera loses the bar'], prerequisites: ['maverick-loop'],
  },
  {
    id: 'immelloop', name: 'Immelloop', source: 'prowhooper', difficulty: 6, tags: ['freestyle'], scene: 'loop-bar', diagram: 'side', goal: 'overUnder',
    summary: 'Half loop over the bar, half roll upright, then a beginner Matty back under.',
    description: 'From under the bar, pitch back with throttle until you are upside down over it, roll 180° upright, then cut throttle and pitch back: when it falls past, throttle back on and fly backwards under the bar.',
    knobs: IMMEL_KNOBS,
    build: (k) => ({
      start: loopStart(k),
      segments: [
        approachUnder(), pullUp(k.a),
        rot('roll', 180, 0.2, ['Half roll', 'FULL roll 180° to upright']),
        hold(k.b, 0.05, ['Cut + pitch back', 'Throttle off, pitch back'], { pitch: -0.6 }),
        hold(k.c + 0.3, 0.9, ['Back under', 'Throttle on, fly backwards under the bar']),
        hold(0.6, 0.35, ['Out', 'Away']),
      ],
    }),
    tips: ['It is an Immelmann that falls back the way it came.'], mistakes: ['Rolling before you are fully inverted'], prerequisites: ['immelmann', 'beginner-matty'],
  },
  {
    id: 'immelmatt', name: 'Immelmatt', source: 'prowhooper', difficulty: 8, tags: ['freestyle'], scene: 'loop-bar', diagram: 'side', goal: 'overUnder',
    summary: 'Half loop over the bar, half roll, then a full Matty back under.',
    description: 'Pitch back with throttle until upside down over the bar, roll 180° upright, then cut throttle and flip forward 180° into a Matty. Throttle on and fly backwards under the bar.',
    knobs: { ...IMMEL_KNOBS, alt: [5, 7, 9], b: r(-0.6, 0.6, 0.2), c: r(0.1, 0.9, 0.2) },
    build: (k) => ({
      start: loopStart(k),
      segments: [
        approachUnder(), pullUp(k.a),
        rot('roll', 180, 0.2, ['Half roll', 'FULL roll 180° to upright']),
        rot('pitch', 180, 0.05, ['Matty flip', 'Throttle off, FULL pitch forward 180°']),
        hold(k.c + 0.3, 0.95, ['Back under', 'Throttle on, keep pitching: fly backwards under the bar'], { pitch: k.b * 1.5 }),
        hold(0.6, 0.35, ['Out', 'Away']),
      ],
    }),
    tips: ['Learn the Immelloop first.'], mistakes: ['Not enough throttle after the Matty'], prerequisites: ['immelloop', 'matty-flip'],
  },
  {
    id: 'rollani', name: 'Rollani', source: 'prowhooper', difficulty: 10, tags: ['freestyle'], scene: 'loop-bar', diagram: 'side', goal: 'overUnder',
    summary: 'A Barani with a full roll added after the inverted yaw.',
    description: 'Power loop up from under the bar. At the peak, a 180° inverted yaw spin, then a full 360° roll, then a Matty flip back under the bar.',
    knobs: LOOP_KNOBS,
    build: (k) => ({
      start: loopStart(k),
      segments: [approachUnder(), pullUp(k.a), rot('yaw', 180, 0.1, ['Inverted yaw', 'FULL yaw 180° upside down']), rot('roll', 360, 0, ['Roll 360°', 'FULL roll, throttle off']), ...mattyBack(k.c + 0.25)],
    }),
    tips: ['Barani first, then add the roll.'], mistakes: ['Losing too much height in the roll'], prerequisites: ['barani'],
  },
  {
    id: 'flipani', name: 'Flipani', source: 'prowhooper', difficulty: 10, tags: ['freestyle'], scene: 'loop-bar', diagram: 'side', goal: 'overUnder',
    summary: 'A Barani with a full front flip added after the inverted yaw.',
    description: 'Power loop up from under the bar. At the peak, a 180° inverted yaw spin, then a full 360° front flip, then a Matty flip back under the bar.',
    knobs: LOOP_KNOBS,
    build: (k) => ({
      start: loopStart(k),
      segments: [approachUnder(), pullUp(k.a), rot('yaw', 180, 0.1, ['Inverted yaw', 'FULL yaw 180° upside down']), rot('pitch', 360, 0, ['Front flip', 'FULL pitch forward 360°, throttle off']), ...mattyBack(k.c + 0.25)],
    }),
    tips: ['Barani first, then add the flip.'], mistakes: ['Flip and Matty blur together and you lose track'], prerequisites: ['barani', 'front-flip'],
  },
  {
    id: 'true-barani', name: 'True Barani', source: 'prowhooper', difficulty: 6, tags: ['freestyle'], scene: 'loop-bar', diagram: 'side', goal: 'overUnder',
    summary: 'Over the bar into a juicy flick, a 180° inverted yaw, then the back half of a power loop under it.',
    description: 'Fly over the bar and flick forward to upside down with a throttle blip, spin 180° on yaw while inverted, then pull through the second half of a power loop to come back under the bar.',
    knobs: MATTY_KNOBS,
    build: (k) => ({
      start: mattyStart(k),
      segments: [
        ...mattyApproach(),
        rot('pitch', 180, 0.6, ['Juicy flick', 'FULL pitch forward with a blip, to upside down']),
        rot('yaw', 180, 0.1, ['Inverted yaw', 'FULL yaw 180° upside down']),
        hold(k.b, 0.95, ['Pull through', 'Pull back with throttle: down and under the bar'], { pitch: -0.7 }),
        hold(0.6, 0.35, ['Out', 'Away']),
      ],
    }),
    tips: ['Each part is a trick you already know.'], mistakes: ['Pulling before the yaw finishes'], prerequisites: ['juicy-flick', 'inverted-yaw-spin'],
  },
  {
    id: 'blind-loop', name: 'Blind Loop', source: 'prowhooper', difficulty: 6, tags: ['freestyle'], scene: 'loop-bar', diagram: 'side', goal: 'overUnder',
    summary: 'Spin 180° just before the bar, then power loop over it facing away from it.',
    description: 'Approach the bar and just before it spin 180° on yaw, so you are moving forward while facing back. Immediately throttle up and pitch back gradually: a power loop you fly without seeing where you are going, finishing back under the bar.',
    knobs: BLIND_KNOBS,
    build: (k) => ({
      start: loopStart(k),
      segments: [hold(0.45, 0.27, ['Approach', 'Fly at the bar']), rot('yaw', 180, 0.3, ['Yaw 180°', 'FULL yaw: now facing backwards']),
        hold(k.a, 1, ['Blind loop', 'Throttle up and keep the rotation going over the bar'], { pitch: 0.6 }),
        hold(k.b, 0.35, ['Over the top', 'Ease the throttle'], { pitch: 0.8 }),
        hold(k.c, 0.95, ['Catch it', 'Throttle on through the bottom'], { pitch: 1 }),
        hold(0.7, 0.3, ['Out', 'Fly on'])],
    }),
    tips: ['Trust your loop timing: you cannot see the bar on the way up.'], mistakes: ['Yawing too late and clipping the bar'], prerequisites: ['power-loop', 'yaw-spin'],
  },

  // ================= maverick loops =================
  {
    id: 'maverick-loop', name: 'Maverick Loop', source: 'prowhooper', difficulty: 3, tags: ['freestyle', 'flow'], scene: 'loop-bar', diagram: 'side', goal: 'overUnder',
    summary: 'A loop over and back under the bar where the camera keeps looking forward the whole time.',
    description: 'Fly beneath the bar, add throttle and gradually pitch back so you rise and drift backwards over its top, easing the throttle as you pass over. Then pitch forward and drop back under it, still facing forward. No flip at any point.',
    knobs: MAV_KNOBS,
    build: (k) => ({ start: loopStart(k), segments: [...maverickUp(k.a, k.b), ...maverickDown(k.a, k.c)] }),
    tips: ['Think "float back over it", not "loop".'], mistakes: ['Pitching back so far it becomes a power loop'], prerequisites: ['cradle', 'hard-stop'],
  },
  {
    id: 'mavvy-roll', name: 'Mavvy Roll', source: 'prowhooper', difficulty: 4, tags: ['freestyle'], scene: 'loop-bar', diagram: 'side', goal: 'overUnder',
    summary: 'A maverick loop with a full roll at the peak.',
    description: 'Fly a maverick loop and, at the peak while floating back over the bar, throw a full 360° roll. Then finish the loop back under.',
    knobs: MAV_KNOBS,
    build: (k) => ({ start: loopStart(k), segments: [...maverickUp(k.a, k.b), rot('roll', 360, 0.1, ['Roll 360°', 'FULL roll at the peak, throttle low']), ...maverickDown(k.a, k.c)] }),
    tips: ['Roll at the slowest point.'], mistakes: ['Rolling on the way up'], prerequisites: ['maverick-loop', 'roll'],
  },
  {
    id: 'half-mavvy', name: 'Half Mavvy', source: 'prowhooper', difficulty: 8, tags: ['freestyle'], scene: 'loop-bar', diagram: 'side', goal: 'overUnder',
    summary: 'A maverick loop into a swift half roll, then a Half Matty to finish under the bar.',
    description: 'Float back over the bar maverick-style, snap a 180° roll, then finish with a Half Matty: push forward with throttle and come back under the bar.',
    knobs: MAV_KNOBS,
    build: (k) => ({ start: loopStart(k), segments: [...maverickUp(k.a, k.b), rot('roll', 180, 0.1, ['Half roll', 'FULL roll 180°']), ...mattyBack(k.c * 0.5 + 0.1)] }),
    tips: ['Learn the Half Matty first.'], mistakes: ['Slow roll that kills your momentum'], prerequisites: ['maverick-loop', 'half-matty'],
  },
  {
    id: 'maviks-loop', name: 'Mavik’s Loop', source: 'prowhooper', difficulty: 8, tags: ['freestyle'], scene: 'loop-bar', diagram: 'side', goal: 'overUnder',
    summary: 'A maverick loop with a Rubik’s Cube at the peak.',
    description: 'Float back over the bar maverick-style. At the peak, pitch down 180° into a Rubik’s Cube (half flip, full roll, half flip), then continue and finish the loop under the bar.',
    knobs: MAV_KNOBS,
    build: (k) => ({
      start: loopStart(k),
      segments: [
        ...maverickUp(k.a, k.b),
        rot('pitch', 180, 0.05, ['Half flip', 'FULL pitch down 180°']),
        rot('roll', 360, 0.05, ['Full roll', 'FULL roll 360° upside down']),
        rot('pitch', 180, 0.05, ['Half flip', 'FULL pitch 180° back upright']),
        ...maverickDown(k.a, k.c),
      ],
    }),
    tips: ['Rubik’s Cube first, in open air.'], mistakes: ['Running out of height before the finish'], prerequisites: ['maverick-loop', 'rubiks-cube'],
  },
  {
    id: 'mavani', name: 'Mavani', source: 'prowhooper', difficulty: 8, tags: ['freestyle'], scene: 'loop-bar', diagram: 'side', goal: 'overUnder',
    summary: 'A Barani done with a maverick loop: pitch down to invert, yaw 180°, Matty back under.',
    description: 'Float back over the bar maverick-style. At the peak, pitch down 180° to go inverted, spin 180° on yaw, then Matty flip back under the bar.',
    knobs: MAV_KNOBS,
    build: (k) => ({
      start: loopStart(k),
      segments: [...maverickUp(k.a, k.b), rot('pitch', 180, 0.05, ['Pitch down', 'FULL pitch 180° to upside down']), rot('yaw', 180, 0.1, ['Inverted yaw', 'FULL yaw 180°']), ...mattyBack(k.c * 0.5 + 0.1)],
    }),
    tips: ['Like a Barani, but with no power loop.'], mistakes: ['Yawing while still pitching'], prerequisites: ['maverick-loop', 'barani'],
  },
  {
    id: 'donkey-loop', name: 'Donkey Loop', source: 'prowhooper', difficulty: 10, tags: ['freestyle'], scene: 'loop-bar', diagram: 'side', goal: 'overUnder',
    summary: 'A maverick loop with an inverted 360° yaw spin in the middle.',
    description: 'Maverick loop over the bar. During the loop, pitch down 180° to invert, spin a full 360° on yaw, pitch back upright and complete the loop under the bar.',
    knobs: MAV_KNOBS,
    build: (k) => ({
      start: loopStart(k),
      segments: [
        ...maverickUp(k.a, k.b),
        rot('pitch', 180, 0.05, ['Pitch down', 'FULL pitch 180° to upside down']),
        rot('yaw', 360, 0, ['Inverted 360', 'FULL yaw 360°']),
        rot('pitch', 180, 0.05, ['Pitch back over', 'FULL pitch 180° upright']),
        ...maverickDown(k.a, k.c),
      ],
    }),
    tips: ['Lots of height: three rotations at the top.'], mistakes: ['Losing count of the yaw'], prerequisites: ['mavani', 'inverted-yaw-spin'],
  },
  {
    id: 'mavvelmann', name: 'Mavvelmann', source: 'prowhooper', difficulty: 4, tags: ['freestyle'], scene: 'loop-bar', diagram: 'side', goal: 'overUnder',
    summary: 'An Immelmann flown maverick-style: drift back over the bar, flick to inverted, roll upright.',
    description: 'Start under the bar, pitch back with throttle and float back over it. Above it, a quick 180° pitch-down flick to inverted, then a 180° roll to level out and fly away.',
    knobs: MAV_KNOBS,
    build: (k) => ({
      start: loopStart(k),
      segments: [
        ...maverickUp(k.a, k.b),
        rot('pitch', 180, 0.1, ['Flick down', 'FULL pitch 180° to upside down']),
        rot('roll', 180, 0.2, ['Half roll', 'FULL roll 180° to upright']),
        hold(k.c, 0.6, ['Away', 'Throttle on and fly away']),
      ],
    }),
    tips: ['The flick is quick: snap and stop.'], mistakes: ['Rolling the wrong way and ending crooked'], prerequisites: ['maverick-loop', 'immelmann'],
  },

  // ================= matty flips =================
  {
    id: 'beginner-matty', name: 'Beginner Matty', source: 'prowhooper', difficulty: 3, tags: ['freestyle'], scene: 'loop-bar', diagram: 'side', goal: 'overUnder',
    summary: 'Drift backwards over the bar, drop under it, and climb back over: a loop flown backwards.',
    description: 'Start over the bar moving backwards. Ease the throttle and pitch so you drop down and fly under it while still moving backwards, then climb back up and over to finish the loop.',
    knobs: { alt: [5, 6.5, 8], speed: [-4, -6], a: r(0.4, 1, 0.2), b: r(0.3, 0.9, 0.2), c: r(0.4, 1.2, 0.2) },
    build: (k) => ({
      start: { altitude: k.alt, speed: k.speed },
      segments: [
        hold(0.4, 0.3, ['Over the bar', 'Drifting backwards over it']),
        hold(k.a, 0.15, ['Drop', 'Ease the throttle: sink behind the bar'], { pitch: 0.2 }),
        hold(k.b, 0.75, ['Under', 'Throttle on as you pass under it, still backwards'], { pitch: -0.2 }),
        hold(k.c, 0.55, ['Climb back over', 'Climb up and back over the top']),
        hold(0.5, 0.3, ['Settle', 'Level over the bar']),
      ],
    }),
    tips: ['Slow and smooth: it is a backwards drift, not a flip.'], mistakes: ['Losing the backwards motion as you drop'], prerequisites: ['cradle'],
  },
  {
    id: 'matty-twister', name: 'Matty Twister', source: 'prowhooper', difficulty: 6, tags: ['freestyle'], scene: 'loop-bar', diagram: 'side', goal: 'overUnder',
    summary: 'Over the bar, pitch down, a full roll, and straight into a Matty under it.',
    description: 'From over the bar, pitch down and throw a full 360° roll, then without stopping flow into a Matty flip and pass back under the bar.',
    knobs: MATTY_KNOBS,
    build: (k) => ({
      start: mattyStart(k),
      segments: [
        ...mattyApproach(),
        hold(0.15, 0.4, ['Pitch down', 'Start pitching forward over the bar'], { pitch: 0.8 }),
        rot('roll', 360, 0.1, ['Roll 360°', 'FULL roll']),
        hold(0.35, 0.55, ['Push over', 'Keep pitching forward, power on'], { pitch: 0.8 }),
        hold(k.b, 0.8, ['Matty', 'Keep pushing forward with throttle: thrust points back'], { pitch: 0.55 }),
        hold(k.c, 0.45, ['Back under', 'Level out, backwards under the bar']),
      ],
    }),
    tips: ['One fluid motion: no pause between roll and Matty.'], mistakes: ['Rolling too slow'], prerequisites: ['matty-flip', 'roll'],
  },
  {
    id: '540-half-matty', name: '540 Half Matty', source: 'prowhooper', difficulty: 8, tags: ['freestyle'], scene: 'gate', diagram: 'side', goal: 'under',
    summary: 'A one-and-a-half roll straight into the second half of a Matty.',
    description: 'Over the bar, throw a 540° roll (one and a half turns) so you end up inverted, then immediately the second half of a Matty: push forward with throttle and come back under the bar.',
    knobs: MATTY_KNOBS,
    build: (k) => ({
      gateAt: 0.6 + (0.81) + k.b * 0.8,
      start: mattyStart(k),
      segments: [...mattyApproach(), rot('roll', 540, 0.05, ['Roll 540°', 'FULL roll one and a half turns']), hold(k.b, 0.95, ['Matty half', 'Push FORWARD with full throttle, down and under'], { pitch: 0.9 }),
        hold(0.7, 0.4, ['Out', 'Level out past the bar'])],
    }),
    tips: ['Count it as "full roll, half roll".'], mistakes: ['Stopping at 360° and pushing upright'], prerequisites: ['half-matty', 'double-roll'],
  },
  {
    id: 'matty-360', name: 'Matty 360', aka: ['Helter Skelter'], source: 'prowhooper', difficulty: 8, tags: ['freestyle'], scene: 'loop-bar', diagram: 'side', goal: 'overUnder',
    summary: 'A Matty flip with a full 360° yaw spin while the quad is vertical.',
    description: 'Fly a Matty flip over the bar and, while the quad is pointing straight down in the middle of it, spin a full 360° on yaw. Then finish the Matty and pass under the bar.',
    knobs: { ...MATTY_KNOBS, alt: [5, 7, 9, 11] },
    build: (k) => ({
      start: mattyStart(k),
      segments: [
        ...mattyApproach(),
        hold(0.25, 0.55, ['Push over', 'Pitch forward until the nose points down'], { pitch: 0.8 }),
        rot('yaw', 360, 0.45, ['Yaw 360°', 'FULL yaw while pointing down']),
        hold(0.25, 0.55, ['Keep pushing', 'Continue over'], { pitch: 0.8 }),
        hold(k.b, 0.8, ['Finish the Matty', 'Keep pushing forward with throttle'], { pitch: 0.55 }),
        hold(k.c, 0.45, ['Back under', 'Level out, backwards under the bar']),
      ],
    }),
    tips: ['Spin when the nose points at the ground.'], mistakes: ['Spinning too early, while still level'], prerequisites: ['matty-flip', 'yaw-spin'],
  },
  {
    id: 'forani', name: 'Forani', source: 'prowhooper', difficulty: 8, tags: ['freestyle'], scene: 'gate', diagram: 'side', goal: 'under',
    summary: 'Juicy flick on the approach, a 180° inverted yaw, then the back half of a Matty to pass under the object.',
    description: 'On the approach, flick forward to upside down with a throttle blip, spin 180° on yaw while inverted, then push forward with throttle through the second half of a Matty and pass under the bar.',
    knobs: MATTY_KNOBS,
    build: (k) => ({
      gateAt: 0.6 + (0.54) + k.b * 0.8,
      start: mattyStart(k),
      segments: [
        ...mattyApproach(),
        rot('pitch', 180, 0.6, ['Juicy flick', 'FULL pitch forward with a blip, to upside down']),
        rot('yaw', 180, 0.1, ['Inverted yaw', 'FULL yaw 180°']),
        hold(k.b, 0.95, ['Matty half', 'Push FORWARD with full throttle, down and under'], { pitch: 0.9 }),
        hold(0.7, 0.4, ['Out', 'Level out past the bar']),
      ],
    }),
    tips: ['It is a Barani that starts with a juicy flick.'], mistakes: ['Not enough throttle in the Matty half'], prerequisites: ['juicy-flick', 'barani'],
  },
  {
    id: 'anti-matty', name: 'Anti Matty', aka: ['Inverse to Matty'], source: 'prowhooper', difficulty: 4, tags: ['freestyle'], scene: 'loop-bar', diagram: 'side', goal: 'overUnder',
    summary: 'Over the bar, cut throttle and back flip a little past 360° to face backwards, then fly back under.',
    description: 'Fly over the bar, cut throttle and do a full back flip, over-rotating 15–30° so you end up facing backwards and nose-up. Then throttle on and pitch forward to level out, flying backwards under the bar.',
    knobs: { alt: [5, 7, 9], speed: [9], a: [0, 0.5, 1], b: r(0.4, 1.6, 0.2), c: r(0, 1, 0.2) },
    build: (k) => ({
      start: { altitude: k.alt, speed: k.speed },
      segments: [
        hold(0.4, 0.27, ['Over the bar', 'Fly over it']),
        rot('pitch', -(390 + k.a * 20), 0.05, ['Back flip + a bit', 'Throttle off, FULL pitch back 15–30° past a full flip: nose up']),
        hold(k.b, 0.25 + k.c * 0.6, ['Throttle', 'Throttle on: the tilted-back thrust stops you and pulls you back']),
        hold(0.3, 0.4, ['Level out', 'Pitch forward to level'], { pitch: 0.4 }),
        hold(0.6, 0.33, ['Back under', 'Backwards under the bar']),
      ],
    }),
    tips: ['The over-rotation is what turns it into a backwards exit.'], mistakes: ['Stopping at exactly 360° and flying on forwards'], prerequisites: ['back-flip', 'matty-flip'],
  },
  {
    id: 'power-matty', name: 'Power Matty', source: 'prowhooper', difficulty: 6, tags: ['freestyle'], scene: 'loop-bar', diagram: 'side', goal: 'overUnder',
    summary: 'Over the bar, cut throttle and flip 540° forward, then throttle and pitch to fly back under.',
    description: 'Fly over the bar, cut throttle and do a one-and-a-half front flip. Then add throttle and pitch forward to level out, passing back under the bar.',
    knobs: MATTY_KNOBS,
    build: (k) => ({
      start: mattyStart(k),
      segments: [...mattyApproach(), rot('pitch', 540, 0.05, ['Flip 540°', 'Throttle off, FULL pitch forward 1.5 turns']), ...mattyBack(k.b)],
    }),
    tips: ['Height is your friend: 540° takes a while.'], mistakes: ['Catching at 360° by habit'], prerequisites: ['matty-flip', 'double-flip'],
  },
  {
    id: 'matty-roll', name: 'Matty Roll', source: 'prowhooper', difficulty: 8, tags: ['freestyle'], scene: 'loop-bar', diagram: 'side', goal: 'overUnder',
    summary: 'Over the bar, flip forward 270° to face the sky, a full roll, then throttle back under.',
    description: 'Fly over the bar, cut throttle and pitch forward 270° so the camera faces the sky. Immediately throw a full 360° roll, then throttle on and pitch forward to level out under the bar.',
    knobs: MATTY_KNOBS,
    build: (k) => ({
      start: mattyStart(k),
      segments: [
        ...mattyApproach(),
        rot('pitch', 270, 0.05, ['Flip 270°', 'Throttle off, FULL pitch forward until facing the sky']),
        rot('roll', 360, 0.05, ['Roll 360°', 'FULL roll']),
        hold(k.b * 0.5, 0.95, ['Throttle + level', 'Throttle on and pitch forward'], { pitch: 0.6 }),
        hold(k.c, 0.5, ['Back under', 'Level out under the bar']),
      ],
    }),
    tips: ['Stop the flip exactly at 270°.'], mistakes: ['Rolling on a tilted axis because the flip over-ran'], prerequisites: ['matty-flip', 'roll'],
  },

  // ================= split S =================
  {
    id: '540-split-s', name: '540 Split S', source: 'prowhooper', difficulty: 4, tags: ['freestyle', 'race'], scene: 'loop-bar', diagram: 'side', goal: 'overUnder',
    summary: 'A Split S that starts with a one-and-a-half roll.',
    description: 'Over the bar, throw a 540° roll so you end up inverted, then dive down the back of it, pitch back gradually and add throttle to level out under it.',
    knobs: SPLIT_KNOBS,
    build: (k) => ({
      start: splitStart(k),
      segments: [
        hold(0.45, 0.29, ['Cruise', 'Over the bar']),
        rot('roll', 540, 0.12, ['Roll 540°', 'FULL roll one and a half turns']),
        hold(k.a, k.b, ['Pull through', 'Pitch back with throttle: down and under'], { pitch: -0.72 }),
        hold(1, 0.29, ['Exit', 'Level, flying back under']),
      ],
    }),
    tips: ['Count "full, half" on the roll.'], mistakes: ['Pulling after only 360° and going up instead'], prerequisites: ['split-s', 'double-roll'],
  },
  {
    id: 'splitback', name: 'Splitback', source: 'prowhooper', difficulty: 6, tags: ['freestyle'], scene: 'loop-bar', diagram: 'side', goal: 'overUnder',
    summary: 'Half roll over the bar, a full back flip, then pull through under it.',
    description: 'Over the bar, half roll to inverted and immediately throw a full back flip, then pitch back gradually with throttle to pull through and pass under the bar.',
    knobs: SPLIT_KNOBS,
    build: (k) => ({
      start: splitStart(k),
      segments: [
        hold(0.45, 0.29, ['Cruise', 'Over the bar']),
        rot('roll', 180, 0.12, ['Half roll', 'FULL roll to inverted']),
        rot('pitch', -360, 0.05, ['Back flip', 'Throttle off, FULL pitch back 360°']),
        hold(k.a, k.b, ['Pull through', 'Pitch back with throttle: down and under'], { pitch: -0.72 }),
        hold(1, 0.29, ['Exit', 'Level, flying back under']),
      ],
    }),
    tips: ['Split S first, back flip first.'], mistakes: ['Losing the bar during the flip'], prerequisites: ['split-s', 'back-flip'],
  },
  {
    id: 'split-yaw', name: 'Split Yaw', source: 'prowhooper', difficulty: 6, tags: ['freestyle'], scene: 'loop-bar', diagram: 'side', goal: 'overUnder',
    summary: 'A Split S over the bar with a 180° yaw on the way down, ending backwards under it.',
    description: 'Fly at the bar, Split S over it, and while descending the back, spin 180° on yaw so you pass under it moving backwards.',
    knobs: SPLIT_KNOBS,
    build: (k) => ({
      start: splitStart(k),
      segments: [
        hold(0.45, 0.29, ['Cruise', 'At the bar']),
        rot('roll', 180, 0.12, ['Half roll', 'FULL roll to inverted']),
        hold(k.a, k.b, ['Pull down', 'Pitch back with throttle down the back'], { pitch: -0.72 }),
        rot('yaw', 180, 0.4, ['Yaw 180°', 'FULL yaw while descending']),
        hold(1, 0.32, ['Backwards under', 'Level out, backwards under the bar']),
      ],
    }),
    tips: ['Yaw once the nose is pointing down.'], mistakes: ['Yawing too late, after the bar'], prerequisites: ['split-s', 'yaw-spin'],
  },
  {
    id: 'split-stall-matty-rewind', name: 'Split Stall Matty Rewind', source: 'prowhooper', difficulty: 6, tags: ['freestyle'], scene: 'loop-bar', diagram: 'side', goal: 'overUnder',
    summary: 'Half roll on the approach, look down at the object, stall, then rewind into a Matty under it.',
    description: 'Roll 180° on the approach and pitch back slightly to look down at the object. Add throttle to stall, then rewind into a Matty flip and finish under it.',
    knobs: { alt: [10, 14, 18], speed: [12], a: r(0.25, 0.65, 0.1), b: [0.3, 0.5, 0.7, 0.9], c: [0.4, 0.6, 0.8, 1] },
    build: (k) => ({
      start: splitStart(k),
      segments: [
        hold(0.45, 0.29, ['Cruise', 'Over the object']),
        rot('roll', 180, 0.12, ['Half roll', 'FULL roll to inverted']),
        hold(k.a, 0.12, ['Look down', 'Pitch back until the nose points at the object'], { pitch: -0.6 }),
        hold(0.35, k.b, ['Stall', 'Throttle: the thrust now points back and stops you']),
        hold(0.5, 0.95, ['Matty rewind', 'Push forward with throttle: rewind back under'], { pitch: k.c }),
        hold(1, 0.32, ['Out', 'Level out under it']),
      ],
    }),
    tips: ['The stall is where you reverse direction: be patient.'], mistakes: ['Pushing before the quad has stopped'], prerequisites: ['split-s', 'matty-flip'],
  },
];
