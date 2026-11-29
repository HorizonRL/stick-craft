import { hold, rot, type Spec } from '../build.ts';
import type { Segment } from '../../sim/timeline.ts';

/**
 * Open-air, rewind, pole-dancing, jump-rope, gap and miscellaneous tricks, from Prowhooper, iFlight's
 * championship tiers and the fpvtricksdb / fpv-compass trick databases. Knobs are searched by autotune.
 */

const r = (a: number, b: number, s: number) => {
  const o: number[] = [];
  for (let x = a; x <= b + 1e-9; x += s) o.push(+x.toFixed(3));
  return o;
};
const hover = (k: { alt: number }) => ({ altitude: k.alt });
const popUp = (d = 0.3, thr = 0.85): Segment => hold(d, thr, ['Pop up', 'Punch for height'], { ramp: 0.05 });
const catchIt = (d: number, thr: number): Segment => hold(d, thr, ['Catch it', 'Center the sticks and catch with throttle']);
const backToHover = (): Segment => hold(0.6, 0.25, ['Hover', 'Back to hover']);
const OPEN_KNOBS = { alt: [8, 10, 13], b: [0.55, 0.7, 0.85], c: [0.4, 0.6, 0.8] };

// the proven stall-rewind body (climb at the pillar, stall, slide back down), with something at the stall
const stallRewind = (k: { b: number; c: number }, atStall: Segment[]): Segment[] => [
  hold(0.4, 0.26, ['Approach', 'Fly low at the object']),
  hold(0.2, 0.9, ['Pull up', 'Nose up with a punch'], { pitch: -0.3 }),
  hold(0.4, 0.8, ['Climb', 'Climb toward the top of it']),
  hold(0.3, 0.05, ['Cut', 'Throttle off just before the top']),
  ...atStall,
  hold(0.25, 0.2, ['Tip back', 'Pitch back to point the thrust away'], { pitch: -0.7 }),
  hold(k.b, k.c, ['Rewind', 'Under hover throttle: slide back down the way you came']),
  hold(0.25, 0.5, ['Level out', 'Pitch forward to level'], { pitch: 0.7 }),
  hold(0.6, 0.27, ['Away', 'Fly backwards away from it']),
];
const REWIND_KNOBS = { alt: [2, 3.5], speed: [8], b: r(1.2, 2.6, 0.2), c: [0.1, 0.12, 0.14, 0.16, 0.18] };

// trippy spin: an upside-down orbit around a pole that slowly drops, flown by the pilot controller
const trippyOrbit = (bank: number, d: number, thr: number, rate: number, label: string): Segment => ({
  d,
  pilot: { bank, throttle: thr, rate },
  title: 'Trippy orbit',
  label,
});
const TRIPPY_KNOBS = { alt: [16, 20, 25], speed: [5], a: [1.2, 1.6, 2], b: [0.2, 0.35, 0.5], c: [140, 200] };

// jump rope: yaw 90°, hop sideways over the object, drop down the far side
const jumpUp = (a: number): Segment[] => [
  hold(0.4, 0.27, ['Approach', 'Fly at the object']),
  rot('yaw', 90, 0.6, ['Yaw 90°', 'FULL yaw a quarter turn, throttle up']),
  hold(a, 0.55, ['Hop up', 'Throttle with a slight roll toward it (left)'], { roll: -0.3 }),
];
const jumpDown = (b: number, c: number): Segment[] => [
  hold(b, 0.1, ['Over the top', 'Cut throttle, small opposite roll'], { roll: 0.3 }),
  hold(c, 0.35, ['Catch it', 'Throttle on down the far side']),
  hold(0.5, 0.3, ['Out', 'Fly on']),
];
const ROPE_KNOBS = { alt: [2, 3], speed: [6, 8], a: r(0.2, 0.45, 0.05), b: r(0.3, 0.7, 0.1), c: r(0.3, 0.9, 0.2) };

// side loop / cinnamon roll: a loop on the roll axis after a quarter yaw (sign of b picks the side)
const sideLoop = (k: { a: number; b: number; c: number }, labels: [string, string][]): Segment[] => {
  const dir = Math.sign(k.b) || 1;
  return [
    hold(0.5, 0.27, ['Under it', 'Fly beneath the object']),
    rot('yaw', 90, 0.4, ['Yaw 90°', 'FULL yaw a quarter turn as you pass under']),
    hold(k.a, 1, labels[0], { roll: 0.6 * dir }),
    hold(Math.abs(k.b), 0.25, labels[1], { roll: 0.5 * dir }),
    hold(k.c, 0.95, ['Level out', 'Throttle back on, roll level as you pass back under'], { roll: 1 * dir }),
    hold(0.7, 0.3, ['Out', 'Fly on']),
  ];
};
const SIDELOOP_KNOBS = { alt: [2.5, 3.5, 5], speed: [8, 10], a: r(0.4, 0.9, 0.1), b: [-0.6, -0.4, -0.2, 0.2, 0.4, 0.6], c: r(0.1, 0.4, 0.1) };

export const FREESTYLE_SPECS: Spec[] = [
  // ================= open air =================
  {
    id: 'cubiks-rube', name: 'Cubik’s Rube', source: 'prowhooper', difficulty: 6, tags: ['freestyle'], scene: 'open',
    summary: 'Half roll, full flip, half roll the same way: the inverse of a Rubik’s Cube.',
    description: 'Pop up, roll 180° to inverted, flip a full 360° while upside down, then finish with another 180° roll in the same direction to come back upright.',
    knobs: OPEN_KNOBS,
    build: (k) => ({ start: hover(k), segments: [hold(0.4, 0.25, ['Hover', 'Steady hover']), popUp(), rot('roll', 180, 0.05, ['Half roll', 'FULL roll to inverted']), rot('pitch', 360, 0.05, ['Full flip', 'FULL pitch 360° upside down']), rot('roll', 180, 0.05, ['Half roll', 'FULL roll the same way, upright']), catchIt(k.c, k.b), backToHover()] }),
    tips: ['Both half rolls go the same way.'], mistakes: ['Rolling back the way you came on the second half'], prerequisites: ['rubiks-cube'],
  },
  {
    id: 'snapback', name: 'Snapback', source: 'prowhooper', difficulty: 4, tags: ['freestyle'], scene: 'gate', goal: 'under', diagram: 'side',
    summary: 'Under the bar, pitch back with a little throttle to upside down, then snap a half roll.',
    description: 'Fly beneath the bar, add a little throttle while pitching back until fully inverted, then a quick 180° roll to finish, tracking the bar as you go.',
    knobs: { alt: [2.5, 3.5], speed: [8, 10], a: r(0.8, 1.1, 0.05), b: [0.4, 0.6], c: r(0.4, 1, 0.2) },
    build: (k) => ({
      gateAt: 0.45,
      start: { altitude: k.alt, speed: k.speed },
      segments: [hold(0.6, 0.27, ['Under the bar', 'Fly beneath it']), hold(k.a, k.b + 0.2, ['Pitch back', 'A little throttle, pitch back to upside down'], { pitch: -0.6 }), rot('roll', 180, 0.2, ['Snap roll', 'FULL roll 180° to upright']), hold(k.c, 0.45, ['Out', 'Fly away'])],
    }),
    tips: ['Smaller and snappier than an Immelmann.'], mistakes: ['Rolling before you are fully inverted'], prerequisites: ['immelmann'],
  },
  {
    id: 'inverted-uh-uh', name: 'Inverted Uh-uh', source: 'prowhooper', difficulty: 6, tags: ['freestyle'], scene: 'open',
    summary: 'Flip upside down and shake your head on yaw: 45° left, 90° right, 90° left, 45° right.',
    description: 'A quick throttle blip, half flip to inverted, then wag the yaw: 45° left, 90° right, 90° left, 45° right, back to facing forward. Half flip back upright and catch.',
    knobs: OPEN_KNOBS,
    build: (k) => ({
      start: hover(k),
      segments: [
        hold(0.4, 0.25, ['Hover', 'Steady hover']), hold(0.2, 0.8, ['Blip', 'Quick throttle blip']),
        rot('pitch', 180, 0.05, ['Half flip', 'FULL pitch to upside down']),
        rot('yaw', -45, 0, ['Yaw left 45°', 'Quick yaw left']), rot('yaw', 90, 0, ['Yaw right 90°', 'Quick yaw right']),
        rot('yaw', -90, 0, ['Yaw left 90°', 'Quick yaw left']), rot('yaw', 45, 0, ['Yaw right 45°', 'Back to facing forward']),
        rot('pitch', 180, 0.05, ['Half flip', 'FULL pitch back to upright']), catchIt(k.c, k.b), backToHover(),
      ],
    }),
    tips: ['Each yaw is a quick flick, stopped dead.'], mistakes: ['Ending off-heading because the flicks are uneven'], prerequisites: ['inverted-yaw-spin'],
  },

  // ================= rewinds =================
  {
    id: 'stall-flip-rewind', name: 'Stall Flip Rewind', source: 'prowhooper', difficulty: 4, tags: ['freestyle', 'proximity'], scene: 'pillar', diagram: 'side',
    summary: 'Climb at a tall object, flip at the stall, then rewind back down and away.',
    description: 'Fly low at a tall object, pitch back with throttle toward its top, cut the throttle just before the top and flip while the quad stalls. Then tip back and rewind down and away, flying backwards.',
    knobs: REWIND_KNOBS,
    build: (k) => ({ start: { altitude: k.alt, speed: k.speed }, segments: stallRewind(k, [rot('pitch', -360, 0.05, ['Flip', 'FULL back flip while it stalls'])]) }),
    tips: ['Flip at the moment it stops climbing.'], mistakes: ['Flipping too early, still moving up fast'], prerequisites: ['stall-rewind', 'back-flip'],
  },
  {
    id: 'stall-360-rewind', name: 'Stall 360 Rewind', source: 'prowhooper', difficulty: 4, tags: ['freestyle', 'proximity'], scene: 'pillar', diagram: 'side',
    summary: 'Climb at a tall object, roll a full 360° at the stall, then rewind back down.',
    description: 'Same as the Stall Flip Rewind, but with a full 360° roll while the quad hangs at the top, before rewinding down and away.',
    knobs: REWIND_KNOBS,
    build: (k) => ({ start: { altitude: k.alt, speed: k.speed }, segments: stallRewind(k, [rot('roll', 360, 0.05, ['Roll 360°', 'FULL roll while it stalls'])]) }),
    tips: ['A roll keeps the object in view longer than a flip.'], mistakes: ['Rolling on a tilted axis'], prerequisites: ['stall-rewind', 'roll'],
  },
  {
    id: 'stall-matty-rewind', name: 'Stall Matty Rewind', source: 'prowhooper', difficulty: 6, tags: ['freestyle', 'proximity'], scene: 'pillar', diagram: 'side',
    summary: 'Climb halfway up an object, stall into a segmented front flip, and Matty backwards past it.',
    description: 'Fly past the object and climb halfway up it, cut the throttle just before the stall and start a segmented front flip, then finish with a Matty motion, flying backwards past it.',
    knobs: { alt: [2, 3.5], speed: [8], a: r(0.4, 1.2, 0.2), b: r(0.4, 1.2, 0.2), c: [0.5, 0.7, 0.9] },
    build: (k) => ({
      start: { altitude: k.alt, speed: k.speed },
      segments: [
        hold(0.4, 0.26, ['Approach', 'Fly at the object']), hold(0.2, 0.9, ['Pull up', 'Nose up with a punch'], { pitch: -0.3 }),
        hold(0.35, 0.8, ['Climb', 'Halfway up it']), hold(0.2, 0.05, ['Cut', 'Throttle off before the stall']),
        rot('pitch', 180, 0.05, ['Half flip', 'FULL pitch forward 180°']), hold(0.15, 0, ['Pause', 'Hold it: segmented flip']),
        hold(k.a, k.c, ['Matty', 'Push forward with throttle: fly backwards past it'], { pitch: 0.6 }),
        hold(k.b, 0.35, ['Away', 'Backwards, away from it']),
      ],
    }),
    tips: ['The pause in the flip is what makes it a rewind.'], mistakes: ['No pause, so it reads as a plain flip'], prerequisites: ['stall-rewind', 'matty-flip'],
  },
  {
    id: 'stall-half-matty-rewind', name: 'Stall Half Matty Rewind', source: 'prowhooper', difficulty: 6, tags: ['freestyle', 'proximity'], scene: 'gap-wide', diagram: 'top',
    summary: 'Yaw 180° as you pass through, then a Half Matty to rewind back through the way you came.',
    description: 'Fly at the gap and spin 180° on yaw as you pass through it. Once clear, add a little throttle and do a Half Matty: the push sends you back, and you rewind back through the same gap.',
    knobs: { alt: [3, 4, 6], speed: [6, 8], a: r(0.2, 0.6, 0.1), b: r(0.3, 1.1, 0.2), c: [0.5, 0.7] },
    build: (k) => ({
      gateAt: 0.6,
      start: { altitude: k.alt, speed: k.speed },
      segments: [
        hold(0.5, 0.27, ['Approach', 'Fly at the gap']), rot('yaw', 180, 0.27, ['Yaw 180°', 'FULL yaw as you pass through']),
        hold(0.25, 0.3, ['Clear it', 'Drift past']), hold(k.a, k.c, ['Half Matty', 'Push forward with throttle'], { pitch: 0.8 }),
        rot('roll', 180, 0.3, ['Half roll', 'FULL roll to upright']), hold(k.b, 0.45, ['Rewind', 'Back through the gap']),
        hold(0.5, 0.3, ['Out', 'Away']),
      ],
    }),
    tips: ['Half Matty on its own first.'], mistakes: ['Pushing too hard and climbing over instead'], prerequisites: ['half-matty', 'yaw-spin'],
  },
  {
    id: 'stall-540-half-matty-rewind', name: 'Stall 540 Half Matty Rewind', source: 'prowhooper', difficulty: 8, tags: ['freestyle', 'proximity'], scene: 'gap-wide', diagram: 'top',
    summary: 'Yaw 180° through the gap, then a 540 Half Matty rewind back through it.',
    description: 'Spin 180° on yaw as you pass through the gap. Once clear, add a little throttle and do a 540 Half Matty (one and a half rolls into the back half of a Matty) to rewind back through it.',
    knobs: { alt: [6, 9, 12], speed: [6, 8], a: r(0.2, 0.6, 0.1), b: r(0.3, 1.1, 0.2), c: [0.5, 0.7] },
    build: (k) => ({
      gateAt: 0.6,
      start: { altitude: k.alt, speed: k.speed },
      segments: [
        hold(0.5, 0.27, ['Approach', 'Fly at the gap']), rot('yaw', 180, 0.27, ['Yaw 180°', 'FULL yaw as you pass through']),
        hold(0.25, 0.3, ['Clear it', 'Drift past']), rot('roll', 540, 0.1, ['Roll 540°', 'FULL roll one and a half turns']),
        hold(k.a, k.c, ['Matty half', 'Push forward with throttle'], { pitch: 0.8 }), hold(k.b, 0.45, ['Rewind', 'Back through the gap']),
        hold(0.5, 0.3, ['Out', 'Away']),
      ],
    }),
    tips: ['Count the roll: full, then half.'], mistakes: ['Rolling 360° by habit'], prerequisites: ['stall-half-matty-rewind', '540-half-matty'],
  },

  // ================= pole dancing =================
  {
    id: 'side-lock-rewind', name: 'Side-Lock Rewind', source: 'prowhooper', difficulty: 3, tags: ['freestyle', 'proximity'], scene: 'pole', diagram: 'top',
    summary: 'Pass a pole, roll toward it and pitch back to keep it in view, stall, then blip to rewind away.',
    description: 'Fly past the pole, roll 90° toward it while pitching back so it stays in view. Hold it until the quad stalls, blip the throttle to rewind, then roll away to level out, flying backwards away from it.',
    knobs: { alt: [3, 4], speed: [6, 8], a: r(0.2, 0.6, 0.1), b: r(0.2, 0.8, 0.2), c: [0.6, 0.8] },
    build: (k) => ({
      gateAt: 0.45,
      start: { altitude: k.alt, speed: k.speed },
      segments: [
        hold(0.5, 0.27, ['Past the pole', 'Fly by it']), rot('roll', 90, 0.4, ['Roll toward it', 'FULL roll 90° toward the pole']),
        hold(k.a, 0.45, ['Pitch back', 'Keep it in view'], { pitch: -0.5 }), hold(k.b, 0.3, ['Stall', 'Hold until it stops']),
        hold(0.2, k.c, ['Blip', 'Throttle blip: rewind']), rot('roll', -90, 0.4, ['Roll away', 'FULL roll level']),
        hold(0.6, 0.35, ['Away', 'Backwards away from it']),
      ],
    }),
    tips: ['Keep the pole centred the whole time.'], mistakes: ['Rolling away before the rewind starts'], prerequisites: ['cradle'],
  },
  {
    id: 'whiplash', name: 'Whiplash', source: 'prowhooper', difficulty: 3, tags: ['freestyle', 'proximity'], scene: 'pole', diagram: 'top',
    summary: 'Fly past a pole, look back at it, then roll toward it while pitching forward to level.',
    description: 'Like a Cradle: fly toward the pole, tip back to look back at it, then roll toward it while pitching forward until level, whipping around it.',
    knobs: { alt: [3, 4], speed: [6, 8], a: r(0.2, 0.6, 0.1), b: [0.4, 0.5, 0.6], c: [0.3, 0.45, 0.6] },
    build: (k) => ({
      gateAt: 0.45,
      start: { altitude: k.alt, speed: k.speed },
      segments: [
        hold(0.5, 0.26, ['Past the pole', 'Fly by it']), hold(0.22, 0.4, ['Look back', 'Tip back to keep it in view'], { pitch: -0.75 }),
        hold(k.a, k.c, ['Whip round', 'Roll toward it while pitching forward'], { roll: k.b, pitch: 0.5 }),
        hold(0.6, 0.3, ['Level out', 'Level and away']),
      ],
    }),
    tips: ['It is a Cradle with a roll on the exit.'], mistakes: ['Losing sight of the pole'], prerequisites: ['cradle'],
  },
  {
    id: 'pole-dance', name: 'Pole Dance', source: 'prowhooper', difficulty: 8, tags: ['freestyle', 'proximity'], scene: 'pole', diagram: 'top',
    summary: 'Two whiplashes back to back around the same pole.',
    description: 'Fly at the pole and, in one seamless motion, do two whiplashes in a row: look back, whip round it, and straight into the second one the other way.',
    knobs: { alt: [3, 4], speed: [6, 8], a: r(0.2, 0.6, 0.1), b: [0.4, 0.5, 0.6], c: [0.3, 0.45, 0.6] },
    build: (k) => ({
      gateAt: 0.45,
      start: { altitude: k.alt, speed: k.speed },
      segments: [
        hold(0.5, 0.26, ['Past the pole', 'Fly by it']), hold(0.22, 0.4, ['Look back', 'Tip back to keep it in view'], { pitch: -0.75 }),
        hold(k.a, k.c, ['Whip round', 'Roll toward it while pitching forward'], { roll: k.b, pitch: 0.5 }),
        hold(0.22, 0.4, ['Look back', 'Tip back again'], { pitch: -0.75 }),
        hold(k.a, k.c, ['Whip round', 'Roll the other way while pitching forward'], { roll: -k.b, pitch: 0.5 }),
        hold(0.6, 0.3, ['Level out', 'Level and away']),
      ],
    }),
    tips: ['No pause between the two.'], mistakes: ['Drifting away from the pole on the second whip'], prerequisites: ['whiplash'],
  },
  {
    id: 'trippy-spin', name: 'Trippy Spin', aka: ['Inverted orbit', 'Cyclone'], source: 'prowhooper', difficulty: 6, tags: ['freestyle', 'proximity'], scene: 'pole-center', diagram: 'top',
    summary: 'An upside-down orbit around a pole: roll and opposite yaw together, keeping it top-centre.',
    description: 'Start with a Cradle, then roll past vertical so you are upside down with the pole at the top of the screen, and orbit it with coordinated roll and opposite yaw. Upside down the thrust points down, so the orbit drops: start high. Roll out upright and catch.',
    knobs: TRIPPY_KNOBS,
    build: (k) => ({
      start: { altitude: k.alt, speed: k.speed },
      segments: [
        hold(0.4, 0.26, ['Approach', 'Toward the pole']), hold(0.22, 0.35, ['Cradle', 'Tip back to keep it in view'], { pitch: -0.7 }),
        trippyOrbit(-120, k.a, k.b, k.c, 'Upside down: roll and opposite yaw round the pole'),
        { d: 0.9, pilot: { bank: 0 }, title: 'Roll out', label: 'Roll upright and catch' },
      ],
    }),
    tips: ['Keep the pole at the top centre of the screen.'], mistakes: ['Yawing the same way as the roll'], prerequisites: ['cradle', 'inverted-yaw-spin'],
  },
  {
    id: 'trippy-switch', name: 'Trippy Switch', source: 'prowhooper', difficulty: 6, tags: ['freestyle', 'proximity'], scene: 'pole-center', diagram: 'top',
    summary: 'One trippy orbit, a throttle blip, then switch and orbit back the other way.',
    description: 'Do one Trippy Spin orbit, then roll a bit further, blip the throttle and switch the roll/yaw coordination to orbit the other way.',
    knobs: TRIPPY_KNOBS,
    build: (k) => ({
      start: { altitude: k.alt, speed: k.speed },
      segments: [
        hold(0.4, 0.26, ['Approach', 'Toward the pole']), hold(0.22, 0.35, ['Cradle', 'Tip back to keep it in view'], { pitch: -0.7 }),
        trippyOrbit(-120, k.a * 0.6, k.b, k.c, 'Upside down orbit one way'),
        hold(0.15, 0.7, ['Blip + switch', 'Throttle blip, switch the coordination']),
        trippyOrbit(120, k.a * 0.6, k.b, k.c, 'Upside down orbit the other way'),
        { d: 0.9, pilot: { bank: 0 }, title: 'Roll out', label: 'Roll upright and catch' },
      ],
    }),
    tips: ['The blip gives you the moment to switch.'], mistakes: ['Switching without the blip and falling out'], prerequisites: ['trippy-spin'],
  },
  {
    id: 'double-rolling-trippy-spin', name: 'Double Rolling Trippy Spin', source: 'prowhooper', difficulty: 10, tags: ['freestyle', 'proximity'], scene: 'pole-center', diagram: 'top',
    summary: 'A trippy spin with full rolls thrown in during the orbit, blipping throttle each time upright.',
    description: 'Orbit the pole upside down as in a Trippy Spin, but keep the quad rolling: throw full rolls during the orbit and add a bit of throttle each time it comes upright to keep the roll rate steady.',
    knobs: TRIPPY_KNOBS,
    build: (k) => ({
      start: { altitude: k.alt + 4, speed: k.speed },
      segments: [
        hold(0.4, 0.26, ['Approach', 'Toward the pole']), hold(0.22, 0.35, ['Cradle', 'Tip back'], { pitch: -0.7 }),
        trippyOrbit(-120, k.a * 0.4, k.b, k.c, 'Upside down orbit'), rot('roll', -360, 0.4, ['Roll', 'FULL roll, blip when upright']),
        trippyOrbit(-120, k.a * 0.4, k.b, k.c, 'Back into the orbit'), rot('roll', -360, 0.4, ['Roll', 'FULL roll, blip when upright']),
        { d: 0.9, pilot: { bank: 0 }, title: 'Roll out', label: 'Roll upright and catch' },
      ],
    }),
    tips: ['The throttle blips keep the rolls even.'], mistakes: ['Falling out of the orbit during the rolls'], prerequisites: ['trippy-spin', 'roll'],
  },
  {
    id: 'trippy-rewind', name: 'Trippy Rewind', source: 'fpvtricksdb', difficulty: 8, tags: ['freestyle', 'proximity'], scene: 'pole-center', diagram: 'top',
    summary: 'Trippy spin, brake the orbit, then orbit back the way you came and roll out.',
    description: 'Start a trippy spin around the pole, brake the orbit with throttle and opposite inputs, reverse the yaw and orbit back the way you came, then roll out upright.',
    knobs: TRIPPY_KNOBS,
    build: (k) => ({
      start: { altitude: k.alt, speed: k.speed },
      segments: [
        hold(0.4, 0.26, ['Approach', 'Toward the pole']), hold(0.22, 0.35, ['Cradle', 'Tip back'], { pitch: -0.7 }),
        trippyOrbit(-120, k.a * 0.6, k.b, k.c, 'Upside down orbit'),
        hold(0.2, 0.6, ['Brake', 'Throttle and opposite inputs: stop the orbit'], { yaw: 0.4 }),
        trippyOrbit(-120, k.a * 0.6, k.b, -k.c, 'Orbit back the way you came'),
        { d: 0.9, pilot: { bank: 0 }, title: 'Roll out', label: 'Roll upright and catch' },
      ],
    }),
    tips: ['Brake fully before reversing.'], mistakes: ['Reversing while still moving, which tangles the orbit'], prerequisites: ['trippy-spin'],
  },

  // ================= jump ropes =================
  {
    id: 'jump-rope', name: 'Jump Rope', source: 'prowhooper', difficulty: 3, tags: ['freestyle', 'proximity'], scene: 'tower', diagram: 'top',
    summary: 'Turn a quarter on yaw and hop sideways over the object.',
    description: 'Approach the object, yaw 90° with throttle and a slight roll toward it so you hop up and sideways over it. At the peak, cut the throttle and add a small opposite roll to drop down the far side.',
    knobs: ROPE_KNOBS,
    build: (k) => ({ start: { altitude: k.alt, speed: k.speed }, segments: [...jumpUp(k.a), ...jumpDown(k.b, k.c)] }),
    tips: ['Small hops first.'], mistakes: ['Too much roll, so you hop away instead of over'], prerequisites: ['hover-turn', 'stall'],
  },
  {
    id: 'double-dutch', name: 'Double Dutch', source: 'prowhooper', difficulty: 6, tags: ['freestyle', 'proximity'], scene: 'tower', diagram: 'top',
    summary: 'A jump rope with a full roll the opposite way at the peak.',
    description: 'Do a Jump Rope, and at the peak throw a full 360° roll in the opposite direction, then complete the jump down the far side.',
    knobs: ROPE_KNOBS,
    build: (k) => ({ start: { altitude: k.alt, speed: k.speed }, segments: [...jumpUp(k.a), rot('roll', 360, 0.1, ['Roll 360°', 'FULL roll the other way at the peak']), ...jumpDown(k.b * 0.5, k.c)] }),
    tips: ['Jump Rope first.'], mistakes: ['Rolling the same way as the hop'], prerequisites: ['jump-rope', 'roll'],
  },
  {
    id: 'burrito-roll', name: 'Burrito Roll', source: 'prowhooper', difficulty: 4, tags: ['freestyle', 'proximity'], scene: 'tower', diagram: 'top',
    summary: 'Start a second jump rope but roll the other way before crossing and rewind down the same side.',
    description: 'Do one Jump Rope; as you start another, before crossing over, roll in the opposite direction and rewind back down the same side.',
    knobs: ROPE_KNOBS,
    build: (k) => ({
      start: { altitude: k.alt, speed: k.speed },
      segments: [
        ...jumpUp(k.a), ...jumpDown(k.b, 0.4),
        hold(k.a, 0.55, ['Start another', 'Hop up again toward it'], { roll: -0.3 }),
        rot('roll', 360, 0.2, ['Roll back', 'FULL roll the other way before crossing']),
        hold(k.c, 0.35, ['Rewind', 'Drop back down the same side'], { roll: 0.2 }),
        hold(0.5, 0.3, ['Out', 'Fly on']),
      ],
    }),
    tips: ['The roll replaces the crossing.'], mistakes: ['Crossing over anyway'], prerequisites: ['jump-rope'],
  },
  {
    id: 'side-loop', name: 'Side Loop', source: 'prowhooper', difficulty: 4, tags: ['freestyle', 'proximity'], scene: 'loop-bar', diagram: 'side', goal: 'overUnder',
    summary: 'Yaw a quarter as you pass under, then loop over the object on the roll axis and back under.',
    description: 'Yaw 90° as you pass beneath the object, then throttle and roll toward it to fly over it upside down. Cut throttle while holding the roll, then throttle back on and level out as you pass back under.',
    knobs: SIDELOOP_KNOBS,
    build: (k) => ({ start: { altitude: k.alt, speed: k.speed }, segments: sideLoop(k, [['Roll over', 'Throttle and roll toward it: up and over'], ['Cut', 'Throttle off over the top, keep rolling']]) }),
    tips: ['It is a power loop on the roll axis.'], mistakes: ['Forgetting the quarter yaw'], prerequisites: ['power-loop', 'hover-turn'],
  },
  {
    id: 'cinnamon-roll', name: 'Cinnamon Roll', source: 'prowhooper', difficulty: 3, tags: ['freestyle', 'proximity'], scene: 'loop-bar', diagram: 'side', goal: 'overUnder',
    summary: 'Turn a quarter before passing under, then orbit up over the top and back under, camera on the object.',
    description: 'Turn 90° before passing under the object, add throttle and start an orbit that takes you over the top while keeping the camera on it, then lower the throttle and finish the second half back under.',
    knobs: SIDELOOP_KNOBS,
    build: (k) => ({ start: { altitude: k.alt, speed: k.speed }, segments: sideLoop(k, [['Orbit up', 'Throttle and roll: up and over, camera on it'], ['Over the top', 'Lower throttle, keep rolling']]) }),
    tips: ['Watch the object, not the horizon.'], mistakes: ['Orbit too wide to pass back under'], prerequisites: ['side-loop'],
  },

  // ================= gaps =================
  {
    id: 'ninja-star', name: 'Ninja Star', source: 'prowhooper', difficulty: 8, tags: ['freestyle', 'proximity'], scene: 'gap', diagram: 'top',
    summary: 'Knife edge into a narrow gap and spin a full 360° on yaw while passing through.',
    description: 'Approach a gap about 2–3 times the quad’s size, roll 90° onto your side, spin a full 360° on yaw while passing through, then roll level.',
    knobs: { alt: [4, 5, 6], speed: [8, 10], c: [0.4, 0.6, 0.8] },
    build: (k) => ({
      gateAt: 0.35 + 0.134 + 0.27,
      start: { altitude: k.alt, speed: k.speed },
      segments: [hold(0.35, 0.27, ['Approach', 'Line up with the gap']), rot('roll', 90, 0.1, ['Knife edge', 'FULL roll 90°']), rot('yaw', 360, 0.1, ['Spin through', 'FULL yaw 360° through the gap']), rot('roll', -90, 0.3, ['Roll level', 'FULL roll back']), hold(k.c, 0.65, ['Catch it', 'Throttle on']), hold(0.5, 0.3, ['Out', 'Away'])],
    }),
    tips: ['On its side, a yaw spin turns in the gap’s plane.'], mistakes: ['Spinning before you are square on your side'], prerequisites: ['knife-edge', 'yaw-spin'],
  },
  {
    id: 'gap-pass-roll', name: 'Gap Pass Roll', aka: ['Gap Pass Flip / Roll'], source: 'iflight', difficulty: 4, tags: ['freestyle', 'proximity'], scene: 'gap-wide', diagram: 'top',
    summary: 'A full roll while passing through a gap.',
    description: 'Fly at a gap and throw a full 360° roll so the rotation happens as you pass through it. Catch it on the far side.',
    knobs: { alt: [3, 4, 5], speed: [8, 10], c: [0.4, 0.6] },
    build: (k) => ({
      gateAt: 0.4 + 0.27,
      start: { altitude: k.alt, speed: k.speed },
      segments: [hold(0.4, 0.27, ['Approach', 'Line up with the gap']), rot('roll', 360, 0.15, ['Roll through', 'FULL roll 360° through the gap']), hold(k.c, 0.55, ['Catch it', 'Throttle on']), hold(0.5, 0.3, ['Out', 'Away'])],
    }),
    tips: ['Start the roll a moment before the gap.'], mistakes: ['Losing height in the roll and clipping the bottom'], prerequisites: ['gap-shot', 'roll'],
  },

  // ================= misc =================
  {
    id: 'face-punch', name: 'Face Punch', source: 'prowhooper', difficulty: 2, tags: ['freestyle', 'proximity'], scene: 'open', diagram: 'side',
    summary: 'Fly straight at the pilot, at head height, and pull up at the last moment.',
    description: 'Prowhooper’s description is just "fly straight into your face". Here: come in low and fast straight at where you stand, at head height, and pop up over at the last second. Only ever with a tiny whoop, and at your own risk.',
    knobs: { alt: [1.7], speed: [8, 10], a: [0.2, 0.3, 0.4] },
    build: (k) => ({ start: { altitude: k.alt, speed: k.speed }, segments: [hold(1, 0.27, ['Straight at you', 'Head height, right at the pilot']), hold(k.a, 0.95, ['Pull up', 'Punch and pitch back over your head'], { pitch: -0.5 }), hold(0.6, 0.35, ['Over', 'Level out behind you'], { pitch: 0.3 })] }),
    tips: ['Whoops only. Seriously.'], mistakes: ['Doing this with a 5"'], prerequisites: ['punch-out'],
  },
  {
    id: 'eject-roll', name: 'Eject Roll', source: 'prowhooper', difficulty: 4, tags: ['freestyle', 'proximity'], scene: 'pillar', diagram: 'side',
    summary: 'Climb in front of an object, blip at the peak, pitch down and roll 360° on the way down.',
    description: 'Fly toward the object and climb in front of it. At the peak, blip the throttle, pitch down 180°, then a full 360° roll as you dive back down. Pull out and fly away.',
    knobs: { alt: [2, 3], speed: [8], a: r(0.3, 0.7, 0.1), b: r(0.3, 0.7, 0.1), c: [0.8, 1] },
    build: (k) => ({
      start: { altitude: k.alt, speed: k.speed },
      segments: [
        hold(0.4, 0.27, ['Approach', 'Fly at the object']), hold(0.25, 0.9, ['Pull up', 'Nose up with a punch'], { pitch: -0.5 }),
        hold(k.a, 0.85, ['Climb', 'Climb in front of it']), hold(0.15, 0.7, ['Blip', 'Throttle blip at the peak']),
        rot('pitch', 180, 0.05, ['Pitch down', 'FULL pitch 180° over the top']), rot('roll', 360, 0.1, ['Roll 360°', 'FULL roll as you dive']),
        hold(k.b, k.c, ['Pull out', 'Pitch back with throttle'], { pitch: -0.6 }), hold(0.6, 0.35, ['Away', 'Fly away']),
      ],
    }),
    tips: ['Blip right at the top, when you are slowest.'], mistakes: ['Pulling out too late'], prerequisites: ['stall', 'roll'],
  },
  {
    id: 'stellar-eject-roll', name: 'Stellar Eject Roll', source: 'prowhooper', difficulty: 8, tags: ['freestyle', 'proximity'], scene: 'pillar', diagram: 'side',
    summary: 'An eject roll that finishes the roll with a Matty, flying backwards away.',
    description: 'Start an Eject Roll, but finish the 360° roll with a Matty flip motion: push forward with throttle so you fly away backwards from the object.',
    knobs: { alt: [2, 3, 4], speed: [8], a: r(0.3, 0.7, 0.1), b: r(0.3, 0.9, 0.2), c: [0.8, 1] },
    build: (k) => ({
      start: { altitude: k.alt, speed: k.speed },
      segments: [
        hold(0.4, 0.27, ['Approach', 'Fly at the object']), hold(0.25, 0.9, ['Pull up', 'Nose up with a punch'], { pitch: -0.5 }),
        hold(k.a, 0.85, ['Climb', 'Climb in front of it']), hold(0.15, 0.7, ['Blip', 'Throttle blip at the peak']),
        rot('pitch', 180, 0.05, ['Pitch down', 'FULL pitch 180° over the top']), rot('roll', 360, 0.1, ['Roll 360°', 'FULL roll as you dive']),
        hold(k.b, k.c, ['Matty', 'Push forward with throttle: fly away backwards'], { pitch: 0.7 }), hold(0.6, 0.35, ['Away', 'Backwards away']),
      ],
    }),
    tips: ['Eject Roll first.'], mistakes: ['Pulling (not pushing) at the end'], prerequisites: ['eject-roll', 'matty-flip'],
  },
  {
    id: 'slide-disarm', name: 'Slide Disarm', source: 'prowhooper', difficulty: 4, tags: ['freestyle'], scene: 'open', diagram: 'side', usesGround: true,
    summary: 'Fast and low, disarm so the quad slides along the ground, then rearm and fly off.',
    description: 'Build speed close to the ground, drop onto it and disarm so the quad slides along the surface. Rearm before it stops and fly away. Only on smooth ground, and only with a quad that can take it.',
    knobs: { alt: [1, 1.5], speed: [10, 12], a: r(0.4, 1.2, 0.2) },
    build: (k) => ({ start: { altitude: k.alt, speed: k.speed }, segments: [hold(0.4, 0.33, ['Low and fast', 'Build speed near the ground']), hold(0.5, 0.1, ['Drop', 'Ease off onto the ground']), hold(k.a, 0, ['Disarm: slide', 'Disarmed: it slides on its belly']), hold(0.4, 0.9, ['Rearm + punch', 'Rearm before it stops, punch off'], { pitch: -0.3 }), hold(0.6, 0.35, ['Away', 'Fly off'], { pitch: 0.3 })] }),
    tips: ['Smooth surfaces only: grass grabs and flips the quad.'], mistakes: ['Rearming too late, after it stops'], prerequisites: ['takeoff-landing', 'low-skim'],
  },
  {
    id: 'perch', name: 'Perch', source: 'prowhooper', difficulty: 4, tags: ['freestyle', 'proximity'], scene: 'perch', diagram: 'side',
    summary: 'Land upright on top of something tall, disarm, rearm and fly away.',
    description: 'Fly to the top of an object at least 4.5 m tall, brake, sink onto its top and land. Disarm, then rearm and fly off. (The simulator has no collision with the top, so the touchdown is shown as a hover just above it.)',
    knobs: { alt: [6, 7], speed: [4, 6], a: r(0.4, 1.2, 0.2) },
    build: (k) => ({
      gateAt: 0.5 + 0.3 + k.a + 0.3 + 0.8 + 0.3,
      start: { altitude: k.alt, speed: k.speed },
      segments: [
        hold(0.5, 0.27, ['Approach', 'Toward the top of it']), hold(0.3, 0.3, ['Flare', 'Tip back to brake'], { pitch: -0.4 }),
        hold(k.a, 0.27, ['Brake', 'Hold until you stop']), hold(0.3, 0.27, ['Level', 'Level out over the top'], { pitch: 0.4 }),
        hold(0.8, 0.23, ['Sink', 'Just under hover: settle down']), hold(0.6, 0.25, ['Touch down', 'On the top: disarm, then rearm']),
        hold(0.5, 0.45, ['Lift off', 'Throttle up']), hold(0.6, 0.3, ['Away', 'Fly off'], { pitch: 0.2 }),
      ],
    }),
    tips: ['Approach slowly and stop completely before you sink.'], mistakes: ['Landing with sideways drift and sliding off'], prerequisites: ['takeoff-landing', 'hard-stop'],
  },

  // ================= iFlight championship tiers =================
  {
    id: 'proximity-flip', name: 'Proximity Flip', source: 'iflight', difficulty: 7, tags: ['freestyle', 'proximity'], scene: 'tower', diagram: 'side',
    summary: 'A flip right over an object, keeping it in the camera view.',
    description: 'Fly at an object, pop just enough to clear it and flip forward over it so the camera keeps it in view through the rotation. Catch on the far side.',
    knobs: { alt: [3, 4], speed: [5, 7], a: [0.2, 0.25, 0.3], c: [0.4, 0.6] },
    build: (k) => ({
      gateAt: 0.4 + k.a + 0.27,
      start: { altitude: k.alt, speed: k.speed },
      segments: [hold(0.4, 0.27, ['Approach', 'Fly at the object']), hold(k.a, 0.85, ['Pop', 'Just enough to clear it']), rot('pitch', 360, 0.05, ['Flip over it', 'FULL front flip over the top']), hold(k.c, 0.65, ['Catch it', 'Throttle on past it']), hold(0.5, 0.3, ['Out', 'Away'])],
    }),
    tips: ['Smaller pop than you think.'], mistakes: ['Flipping late, after the object'], prerequisites: ['front-flip', 'flip-in-flight'],
  },
  {
    id: 'knife-edge-flip', name: 'Knife-Edge Flip', aka: ['Sideways flip', 'Cartwheel'], source: 'iflight', difficulty: 7, tags: ['freestyle'], scene: 'open',
    summary: 'Roll onto your side and flip end over end, like a cartwheel.',
    description: 'Pop up, roll 90° onto your side, then a full 360° pitch flip: on its side, that flip turns the quad end over end like a cartwheel. Roll back level and catch.',
    knobs: OPEN_KNOBS,
    build: (k) => ({ start: hover(k), segments: [hold(0.4, 0.25, ['Hover', 'Steady hover']), popUp(), rot('roll', 90, 0.1, ['Knife edge', 'FULL roll 90° onto your side']), rot('pitch', 360, 0.05, ['Cartwheel', 'FULL pitch 360°']), rot('roll', -90, 0.1, ['Roll level', 'FULL roll back']), catchIt(k.c, k.b), backToHover()] }),
    tips: ['Square on your side before the flip.'], mistakes: ['Flipping at 60° roll, which tumbles diagonally'], prerequisites: ['knife-edge', 'front-flip'],
  },
  {
    id: 'knife-edge-proximity', name: 'Knife-Edge Proximity', source: 'iflight', difficulty: 8, tags: ['freestyle', 'proximity'], scene: 'tower', diagram: 'side',
    summary: 'A cartwheel flip over an object.',
    description: 'Fly at an object, pop to clear it, roll onto your side and cartwheel over it (a pitch flip while on your side), then roll level on the far side.',
    knobs: { alt: [3, 4], speed: [5, 7], a: [0.25, 0.3, 0.35], c: [0.4, 0.6] },
    build: (k) => ({
      gateAt: 0.4 + k.a + 0.134 + 0.27,
      start: { altitude: k.alt, speed: k.speed },
      segments: [hold(0.4, 0.27, ['Approach', 'Fly at the object']), hold(k.a, 0.85, ['Pop', 'Clear it']), rot('roll', 90, 0.1, ['Knife edge', 'FULL roll 90°']), rot('pitch', 360, 0.05, ['Cartwheel over', 'FULL pitch 360° over it']), rot('roll', -90, 0.2, ['Roll level', 'FULL roll back']), hold(k.c, 0.65, ['Catch it', 'Throttle on']), hold(0.5, 0.3, ['Out', 'Away'])],
    }),
    tips: ['Knife-Edge Flip in open air first.'], mistakes: ['Clipping the object with a wing'], prerequisites: ['knife-edge-flip', 'proximity-flip'],
  },

  // ================= community databases =================
  {
    id: 'corkscrew', name: 'Corkscrew', aka: ['Corkscrew (freestyle)'], source: 'fpvtricksdb', difficulty: 5, tags: ['freestyle', 'flow'], scene: 'open', diagram: 'side',
    summary: 'Hold roll while flying straight, punching only when upright: the path screws forward.',
    description: 'Fly straight and high, punch and start holding roll. Let the throttle fall toward hover as the horizon comes back level, then a quick full punch and an immediate cut, once per rotation, only when upright. Centre the roll and settle to exit.',
    knobs: { alt: [10, 13, 16], speed: [10, 12], a: [0.85, 0.95, 1] },
    build: (k) => {
      const rate = k.a * (200 + 470 * k.a * k.a);
      const q = +(90 / rate).toFixed(3);
      const h = +(180 / rate).toFixed(3);
      const punch = (d: number, n: number) => hold(d, 0.8, [`Punch ${n}`, 'Upright: quick full punch'], { roll: k.a });
      const cut = (n: number) => hold(h, 0.05, [`Cut ${n}`, 'Upside down: cut throttle, keep rolling'], { roll: k.a });
      return {
        start: { altitude: k.alt, speed: k.speed },
        segments: [hold(0.4, 0.3, ['Straight and high', 'Fly a straight line']), punch(q, 1), cut(1), punch(h, 2), cut(2), punch(h, 3), cut(3), punch(q, 4), hold(0.6, 0.35, ['Exit', 'Centre the roll, settle'])],
      };
    },
    tips: ['Punch only when upright; never when inverted.'], mistakes: ['Punching while inverted and diving'], prerequisites: ['barrel-roll'],
  },
  {
    id: 'boomerang', name: 'Boomerang', source: 'fpvtricksdb', difficulty: 5, tags: ['freestyle', 'proximity'], scene: 'pole-center', diagram: 'top', goal: 'returns',
    summary: 'Arc out around an obstacle and come back to where you started in one smooth curve.',
    description: 'Approach the obstacle, pitch back with a little right roll, yaw left, then throttle up and pitch forward. The quad swings out around the obstacle and comes back to its starting point in one smooth arc. Centre the yaw and hover.',
    knobs: { alt: [3, 4], speed: [5, 7], a: r(0.6, 1.8, 0.2), b: r(0.4, 1.6, 0.2), c: [0.4, 0.6, 0.8, 1] },
    build: (k) => ({
      start: { altitude: k.alt, speed: k.speed },
      segments: [hold(0.4, 0.27, ['Approach', 'Toward the obstacle']), hold(0.25, 0.35, ['Pitch back + roll', 'Pitch back with a little right roll'], { pitch: -0.5, roll: 0.2 }), hold(k.a, 0.45, ['Yaw left', 'Yaw left round it'], { yaw: -k.c, roll: 0.15 }), hold(k.b, 0.6, ['Throttle + forward', 'Throttle up, pitch forward back toward the start'], { pitch: 0.3 }), hold(0.8, 0.26, ['Hover', 'Centre the yaw, hover where you began'])],
    }),
    tips: ['One smooth arc: no stops.'], mistakes: ['Overshooting the start'], prerequisites: ['orbit', 'hard-stop'],
  },
  {
    id: 'split-s-rewind', name: 'Split-S Rewind', aka: ['Split S Rewind'], source: 'fpvtricksdb', difficulty: 6, tags: ['freestyle', 'proximity'], scene: 'wall-ahead', diagram: 'side', goal: 'returns',
    summary: 'Roll and look down at the obstacle, punch to stop dead just short of it, then retrace your entry path.',
    description: 'Throttle up as you reach the obstacle, look down and roll while cutting throttle. A quick throttle punch with pitch up stops all motion, then roll out in the other direction and retrace your entry path.',
    knobs: { alt: [5, 7, 9], speed: [6, 8], a: r(0.3, 0.7, 0.1), b: r(0.6, 2, 0.35), c: [-0.6, -0.3, 0, 0.3, 0.6] },
    build: (k) => ({
      gateAt: 0.3 + 0.269 + k.a + 0.3,
      start: { altitude: k.alt, speed: k.speed },
      segments: [
        hold(0.3, 0.6, ['Throttle up', 'Up at the obstacle']), rot('roll', 180, 0.1, ['Roll', 'FULL roll, cut throttle']),
        hold(k.a, 0.05, ['Look down', 'Pull the nose down onto it'], { pitch: -0.6 }),
        hold(0.3, 0.9, ['Punch + pitch up', 'Quick punch: stop all motion'], { pitch: -0.3 }),
        hold(0.3, 0.4, ['Roll out', 'Settle level, now heading back'], { pitch: k.c }),
        hold(k.b, 0.4, ['Retrace', 'Back along your entry path']),
      ],
    }),
    tips: ['Get as close to the obstacle as you dare.'], mistakes: ['Rolling out the same way you rolled in'], prerequisites: ['split-s', 'hard-stop'],
  },
  {
    id: 'flat-yaw-spin', name: 'Coordinated Flat Yaw Spin', aka: ['Flat Yaw'], source: 'fpvtricksdb', difficulty: 4, tags: ['freestyle', 'flow'], scene: 'open', diagram: 'top',
    summary: 'Low and steady, spin on yaw with roll the same way so the quad carves round instead of skidding.',
    description: 'Fly forward low at steady throttle, start a yaw spin and add roll in the same direction, adding throttle as you come round so you don’t sink. Stop the spin facing your new line and keep flying.',
    knobs: { alt: [2.5, 3.5], speed: [6, 8], a: [0.45, 0.55, 0.65], b: [0.2, 0.3, 0.4], c: [0.35, 0.45] },
    build: (k) => ({ start: { altitude: k.alt, speed: k.speed }, segments: [hold(0.4, 0.27, ['Cruise', 'Low and steady']), hold(k.a, k.c, ['Flat spin', 'Yaw spin with roll the same way, throttle up'], { yaw: 1, roll: k.b }), hold(0.7, 0.3, ['New line', 'Stop facing your new line, keep flying'])] }),
    tips: ['The roll is what keeps it from skidding.'], mistakes: ['Sinking because the throttle stayed put'], prerequisites: ['yaw-spin', 'coordinated-turn'],
  },
  {
    id: 'sideways-rewind', name: 'Sideways Rewind', aka: ['Side Rewind'], source: 'fpvtricksdb', difficulty: 5, tags: ['freestyle', 'proximity'], scene: 'pole', diagram: 'top',
    summary: 'Pass a pole a few metres off, roll toward it, stop dead pointing at it, and swing back past.',
    description: 'Approach an object a few metres to one side, roll toward it, and once pointed at it pitch back and boost the throttle to stop. Then swing back past it in the opposite direction.',
    knobs: { alt: [3, 4], speed: [6, 8], a: r(0.2, 0.6, 0.1), b: r(0.4, 1, 0.2), c: [0.4, 0.6] },
    build: (k) => ({
      gateAt: 0.45,
      start: { altitude: k.alt, speed: k.speed },
      segments: [hold(0.5, 0.27, ['Approach', 'A few metres to one side']), hold(0.2, 0.4, ['Roll toward it', 'Roll toward the pole'], { roll: 0.6 }), hold(k.a, 0.9, ['Stop', 'Pitch back and boost: stop dead'], { pitch: -0.6 }), hold(k.b, 0.45, ['Swing back', 'Back past it the other way']), hold(0.3, 0.35, ['Level', 'Roll level'], { roll: -k.c }), hold(0.5, 0.3, ['Out', 'Away'])],
    }),
    tips: ['Point at the object before you brake.'], mistakes: ['Braking while still sideways'], prerequisites: ['hard-stop', 'cradle'],
  },
];
