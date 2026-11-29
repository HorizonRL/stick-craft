import { hold, rot, type Spec } from '../build.ts';

/**
 * Wall / contact tricks, race-track elements and cinematic shots. The simulator has no collisions, so a
 * "tap" is placed exactly where the quad's belly or side comes within a few centimetres of the surface,
 * and the checks make sure the quad never goes through it.
 */

const r = (a: number, b: number, s: number) => {
  const o: number[] = [];
  for (let x = a; x <= b + 1e-9; x += s) o.push(+x.toFixed(3));
  return o;
};
const TOUCH = 'The simulator has no collisions, so the touch is shown as the moment the quad reaches the surface.';

export const CONTACT_SPECS: Spec[] = [
  // ================= walls =================
  {
    id: 'wall-ride', name: 'Wall Ride', source: 'prowhooper', difficulty: 3, tags: ['freestyle', 'proximity'], scene: 'wall-side', diagram: 'top',
    summary: 'Run alongside a wall, roll away from it onto your side and glide past a few centimetres off it.',
    description: 'Fly toward the wall at a shallow angle; a few centimetres away, roll 90° away from it and cut the throttle so the quad glides alongside on its side. Roll level to finish.',
    knobs: { alt: [3, 4], speed: [8, 10], a: r(0.3, 0.6, 0.1), c: [0.4, 0.6] },
    build: (k) => ({
      gateAt: 0.5 + 0.134 + k.a / 2,
      start: { altitude: k.alt, speed: k.speed },
      segments: [hold(0.5, 0.27, ['Approach', 'Alongside the wall']), rot('roll', -90, 0.15, ['Roll away', 'FULL roll 90° away from the wall']), hold(k.a, 0.1, ['Glide', 'Throttle off: glide past on your side']), rot('roll', 90, 0.3, ['Roll level', 'FULL roll back']), hold(k.c, 0.6, ['Catch it', 'Throttle on']), hold(0.5, 0.3, ['Out', 'Away'])],
    }),
    tips: ['Start with a wide gap and close it in over many passes.'], mistakes: ['Rolling toward the wall instead of away'], prerequisites: ['knife-edge'],
  },
  {
    id: 'reverse-wall-ride', name: 'Reverse Wall Ride', source: 'prowhooper', difficulty: 6, tags: ['freestyle', 'proximity'], scene: 'wall-side', diagram: 'top',
    summary: 'Set up a wall ride, spin 180° to face backwards, then roll toward the wall to level out.',
    description: 'Approach as for a wall ride and roll onto your side, then spin 180° on yaw so you glide past the wall backwards, still on your side. Roll smoothly toward the wall to level out.',
    knobs: { alt: [3, 4], speed: [8, 10], a: r(0.2, 0.5, 0.1), b: [-1, 1], c: [0.4, 0.6] },
    build: (k) => ({
      gateAt: 0.5 + 0.134 + 0.27 + k.a / 2,
      start: { altitude: k.alt, speed: k.speed },
      segments: [
        hold(0.5, 0.27, ['Approach', 'Alongside the wall']),
        rot('roll', -90, 0.15, ['Knife edge', 'FULL roll 90° away from the wall']),
        rot('yaw', 180, 0.15, ['Spin backwards', 'FULL yaw 180° on your side: now facing back']),
        hold(k.a, 0.1, ['Glide backwards', 'Past the wall on your side']),
        rot('roll', 90 * k.b, 0.3, ['Roll level', 'FULL roll toward the wall to level out']),
        hold(k.c, 0.6, ['Catch it', 'Throttle on']), hold(0.5, 0.3, ['Out', 'Away']),
      ],
    }),
    tips: ['Wall Ride first.'], mistakes: ['Drifting into the wall during the spin'], prerequisites: ['wall-ride', 'yaw-spin'],
  },
  {
    id: 'roll-tap', name: 'Roll Tap', source: 'prowhooper', difficulty: 4, tags: ['freestyle', 'proximity'], scene: 'wall-side', diagram: 'top', contact: true,
    summary: 'Fly along a wall and roll toward it, tapping it mid-roll, then finish the roll.',
    description: `Fly next to a wall and start a roll toward it: the quad taps the wall partway through the roll, then completes it and flies on. ${TOUCH}`,
    knobs: { alt: [3, 4], speed: [8, 10], c: [0.4, 0.6] },
    build: (k) => ({
      gateAt: 0.5 + 0.2,
      start: { altitude: k.alt, speed: k.speed },
      segments: [hold(0.5, 0.27, ['Along the wall', 'Close beside it']), rot('roll', 360, 0.15, ['Roll + tap', 'FULL roll toward the wall: tap it on the way round']), hold(k.c, 0.6, ['Catch it', 'Throttle on']), hold(0.5, 0.3, ['Out', 'Away'])],
    }),
    tips: ['Start further off the wall than you think.'], mistakes: ['Tapping hard and bouncing off line'], prerequisites: ['wall-ride', 'roll'],
  },
  {
    id: 'wall-tap', name: 'Wall Tap', source: 'prowhooper', difficulty: 3, tags: ['freestyle', 'proximity'], scene: 'wall-ahead', diagram: 'side', contact: true,
    summary: 'Fly at a wall, tip back and cut throttle so the belly kisses it, then pitch forward and fly away.',
    description: `Fly toward a wall, pitch back 90° while cutting the throttle so the quad slows and gently taps the wall with its belly. Pitch forward 90° to level out and fly away. ${TOUCH}`,
    knobs: { alt: [3, 4], speed: [4, 6], a: r(0.2, 0.5, 0.05), b: [0.3, 0.5, 0.7], c: [0.4, 0.6] },
    build: (k) => ({
      gateAt: 0.4 + 0.134 + k.a,
      start: { altitude: k.alt, speed: k.speed },
      segments: [hold(0.4, 0.27, ['Approach', 'Toward the wall']), rot('pitch', -90, 0.1, ['Pitch back', 'FULL pitch back 90°: belly to the wall']), hold(k.a, k.b, ['Tap', 'Slow right down into the wall']), rot('pitch', 90, 0.5, ['Pitch forward', 'FULL pitch forward 90°']), hold(k.c, 0.45, ['Away', 'Fly off'], { pitch: -0.2 }), hold(0.5, 0.3, ['Out', 'Level'])],
    }),
    tips: ['Most of the work is braking: arrive slow.'], mistakes: ['Arriving fast and slapping the wall'], prerequisites: ['hard-stop'],
  },
  {
    id: 'wall-bonk', name: 'Wall Bonk', source: 'rotorriot', difficulty: 4, tags: ['freestyle', 'proximity'], scene: 'wall-ahead', diagram: 'side', contact: true,
    summary: 'Touch a wall with the bottom of the quad mid-line and carry on.',
    description: `Mid-line, present the quad’s belly to a wall and bonk it, then use the thrust that already points away from the wall to carry straight on. ${TOUCH}`,
    knobs: { alt: [3, 4], speed: [5, 7], a: r(0.15, 0.45, 0.05), b: [0.4, 0.6, 0.8], c: [0.4, 0.6] },
    build: (k) => ({
      gateAt: 0.4 + 0.134 + k.a,
      start: { altitude: k.alt, speed: k.speed },
      segments: [hold(0.4, 0.27, ['Line', 'Flying at the wall']), rot('pitch', -90, 0.3, ['Present the belly', 'FULL pitch back 90°']), hold(k.a, k.b, ['Bonk', 'Belly into the wall']), hold(0.3, 0.8, ['Push off', 'Throttle: away from the wall']), rot('pitch', 90, 0.4, ['Level', 'FULL pitch forward 90°']), hold(k.c, 0.35, ['Carry on', 'Fly the line'])],
    }),
    tips: ['A bonk is a touch, not a crash: brake first.'], mistakes: ['Bonking with the props instead of the frame'], prerequisites: ['wall-tap'],
  },
  {
    id: 'loop-tap', name: 'Loop Tap', source: 'prowhooper', difficulty: 6, tags: ['freestyle', 'proximity'], scene: 'wall-ahead', diagram: 'side', contact: true,
    summary: 'Roll 90° and pitch back 45° together to tap the wall facing backwards, then pitch back 180° and roll away.',
    description: `Approach the wall at a shallow angle. With a bit of throttle, roll 90° and pitch back 45° at the same time so you tap it while facing backwards, then pitch back 180° and roll to fly away from the wall. ${TOUCH}`,
    knobs: { alt: [3, 4], speed: [4, 6], a: r(0.15, 0.45, 0.05), b: [0.3, 0.5, 0.7], c: [0.4, 0.6] },
    build: (k) => ({
      gateAt: 0.4 + 0.15 + k.a,
      start: { altitude: k.alt, speed: k.speed },
      segments: [hold(0.4, 0.27, ['Approach', 'Shallow angle to the wall']), hold(0.15, 0.4, ['Roll + pitch back', 'Roll 90° and pitch back 45° together'], { roll: 1, pitch: -0.45 }), hold(k.a, k.b, ['Tap', 'Facing backwards: touch the wall']), rot('pitch', -180, 0.3, ['Pitch back 180°', 'FULL pitch back']), hold(0.15, 0.4, ['Roll', 'Roll away from the wall'], { roll: -1 }), hold(k.c, 0.6, ['Away', 'Throttle on, fly off']), hold(0.5, 0.3, ['Out', 'Level'])],
    }),
    tips: ['The roll and pitch go in together as one move.'], mistakes: ['Doing them one after the other'], prerequisites: ['wall-tap', 'knife-edge'],
  },
  {
    id: 'downtown-tap', name: 'Downtown Tap', source: 'prowhooper', difficulty: 6, tags: ['freestyle', 'proximity'], scene: 'wall-ahead', diagram: 'side', contact: true,
    summary: 'Roll 180° and pitch back 90° together to tap the wall with the belly facing down and away, then front flip out.',
    description: `Approach the wall and do a 180° roll and a 90° pitch back at the same time, so you face downwards and away while the belly taps the wall. After the tap, a front flip and fly away fast. ${TOUCH}`,
    knobs: { alt: [4, 6], speed: [3, 4, 5], a: r(0.1, 0.5, 0.05), b: [0.5, 0.7, 0.9], c: [0] },
    build: (k) => ({
      gateAt: 0.4 + 0.39 + k.a,
      start: { altitude: k.alt, speed: k.speed },
      segments: [hold(0.4, 0.27, ['Approach', 'Toward the wall']), hold(0.39, k.b, ['Roll + pitch back', 'Roll, pitch back and a touch of yaw together: nose down, thrust brakes you'], { roll: 0.7, pitch: -0.35, yaw: 0.6, ramp: 0.04 }), hold(k.a, k.b, ['Tap', 'Belly to the wall, facing down and away']), rot('pitch', 360, 0.1, ['Front flip', 'FULL front flip off the wall']), { d: 1, pilot: { bank: 0 }, title: 'Away', label: 'Level out and fly away fast' }],
    }),
    tips: ['Commit to the combined roll and pitch.'], mistakes: ['Flipping before the tap'], prerequisites: ['wall-tap', 'front-flip'],
  },
  {
    id: 'ceiling-tap', name: 'Ceiling Tap', source: 'prowhooper', difficulty: 6, tags: ['freestyle', 'proximity'], scene: 'ceiling', diagram: 'side', contact: true,
    summary: 'Climb at a ceiling, cut throttle and flip back 180° so the belly taps it, then level out.',
    description: `Throttle up toward a ceiling, cut the throttle with just enough momentum to reach it, and pitch back 180° so the quad touches it with its belly upside down. Then flip back over and level out. ${TOUCH}`,
    knobs: { alt: [2, 3], a: r(0.2, 0.4, 0.05), b: r(0.2, 1.4, 0.05), c: [0.28, 0.32, 0.36] },
    build: (k) => ({
      gateAt: 0.4 + k.a + 0.15 + k.b,
      start: { altitude: k.alt },
      segments: [hold(0.4, 0.25, ['Hover', 'Under the ceiling']), hold(k.a, 0.85, ['Climb', 'Throttle up toward it']), hold(0.15, 0.05, ['Cut', 'Throttle off: momentum carries you']), rot('pitch', -180, 0.05, ['Flip + tap', 'FULL pitch back 180°: belly to the ceiling']), rot('pitch', -180, 0.05, ['Flip back', 'FULL pitch back to upright']), hold(k.c, 0.7, ['Catch it', 'Throttle on']), hold(0.6, 0.25, ['Hover', 'Level'])],
    }),
    tips: ['Cut the throttle early: momentum does the climbing.'], mistakes: ['Climbing too hard and smashing into it'], prerequisites: ['inverted-hang', 'back-flip'],
  },
  {
    id: 'maverick-tap-rewind', name: 'Maverick Tap Rewind', aka: ['Bruce Lee'], source: 'prowhooper', difficulty: 8, tags: ['freestyle', 'proximity'], scene: 'loop-bar', diagram: 'side', goal: 'overUnder', contact: true,
    summary: 'Maverick loop over the bar, pitch down and tap its top with the belly, then Matty back under.',
    description: `Fly under the bar and maverick-loop up. At the top, pitch down 90° and tap the bar with the bottom of the quad, then immediately Matty flip and rewind back under. ${TOUCH}`,
    knobs: { alt: [2.5, 3.5], speed: [6, 8], a: r(0.3, 0.7, 0.1), b: r(0.3, 0.9, 0.2), c: r(0.3, 0.9, 0.2) },
    build: (k) => ({
      start: { altitude: k.alt, speed: k.speed },
      segments: [hold(0.5, 0.27, ['Under the bar', 'Fly beneath it']), hold(k.a, 0.9, ['Maverick up', 'Pitch back with throttle, float up'], { pitch: -0.5 }), hold(k.b, 0.45, ['Over the top', 'Ease the throttle']), rot('pitch', 90, 0.2, ['Pitch down + tap', 'FULL pitch down 90°: belly taps the top']), hold(k.c, 1, ['Matty rewind', 'Push forward with full throttle: back under'], { pitch: 0.8 }), hold(0.7, 0.4, ['Out', 'Level out reversed'])],
    }),
    tips: ['Maverick Loop and Matty Flip first.'], mistakes: ['Tapping too hard and losing the line'], prerequisites: ['maverick-loop', 'matty-flip'],
  },
  {
    id: 'power-switch-tap', name: 'Power Switch Tap', aka: ['Jackie Chan'], source: 'prowhooper', difficulty: 8, tags: ['freestyle', 'proximity'], scene: 'loop-bar', diagram: 'side', goal: 'overUnder', contact: true,
    summary: 'Power loop over the bar, look down and tap its top with the belly, then Matty back under.',
    description: `Fly under the bar and power loop. At the peak, pitch back to look down and tap the bar with the bottom of the quad, then Matty flip to rewind back under it. ${TOUCH}`,
    knobs: { alt: [2.5, 3.5], speed: [10], a: r(0.5, 0.75, 0.05), b: r(0.1, 0.3, 0.1), c: r(0.3, 0.7, 0.1) },
    build: (k) => ({
      start: { altitude: k.alt, speed: k.speed },
      segments: [hold(0.6, 0.27, ['Under the bar', 'Through with speed']), hold(k.a, 1, ['Power loop', 'Pull back with throttle over the bar'], { pitch: -0.6 }), hold(k.b, 0.2, ['Look down + tap', 'Pitch back to look down: belly taps the top'], { pitch: -0.6 }), hold(k.c, 1, ['Matty rewind', 'Push forward with full throttle: back under'], { pitch: 0.9 }), hold(0.7, 0.4, ['Out', 'Level out reversed'])],
    }),
    tips: ['Power Switch first.'], mistakes: ['Tapping on the way up instead of at the peak'], prerequisites: ['power-switch'],
  },
  {
    id: 'slides-grinds', name: 'Slide / Grind', aka: ['Slides', 'Grinds'], source: 'rotorriot', difficulty: 5, tags: ['freestyle'], scene: 'open', diagram: 'side', usesGround: true, contact: true,
    summary: 'Put the quad down on a surface at speed and slide along it under power, then lift off.',
    description: 'Come in fast and low, set the quad down on a smooth surface and keep a little throttle so it skids along it instead of stopping, then add throttle and lift off the end. Smooth, flat surfaces only.',
    knobs: { alt: [1, 1.5], speed: [10, 12], a: r(0.6, 1.4, 0.2), b: [0.1, 0.15, 0.2] },
    build: (k) => ({ start: { altitude: k.alt, speed: k.speed }, segments: [hold(0.4, 0.33, ['Low and fast', 'Line up the surface']), hold(0.5, 0.1, ['Touch down', 'Ease onto it']), hold(k.a, k.b, ['Grind', 'A little throttle: skid along it']), hold(0.4, 0.9, ['Lift off', 'Throttle up off the end'], { pitch: -0.3 }), hold(0.6, 0.35, ['Away', 'Fly on'], { pitch: 0.3 })] }),
    tips: ['Too much throttle lifts you off; too little stops you.'], mistakes: ['Grinding on rough ground'], prerequisites: ['slide-disarm'],
  },
  {
    id: 'rail-slide', name: 'Rail Slide', source: 'iflight', difficulty: 7, tags: ['freestyle'], scene: 'open', diagram: 'side', usesGround: true, contact: true,
    summary: 'A deliberate skid along the ground, finished with a flip off the end.',
    description: 'Drop onto the ground at speed and skid along it on purpose, then punch off the surface and throw a flip as you leave it. Catch and fly away.',
    knobs: { alt: [1, 1.5], speed: [10, 12], a: r(0.5, 1.1, 0.2), c: [0.5, 0.7] },
    build: (k) => ({ start: { altitude: k.alt, speed: k.speed }, segments: [hold(0.4, 0.33, ['Low and fast', 'Line up']), hold(0.5, 0.1, ['Touch down', 'Ease onto the ground']), hold(k.a, 0.1, ['Skid', 'Slide along it']), hold(0.35, 1, ['Punch off', 'Full throttle off the surface']), rot('pitch', -360, 0.05, ['Flip', 'FULL back flip']), hold(k.c, 0.7, ['Catch it', 'Throttle on']), hold(0.5, 0.3, ['Away', 'Fly on'])] }),
    tips: ['Punch hard enough to get flip height.'], mistakes: ['Flipping before you are clear of the ground'], prerequisites: ['slides-grinds', 'back-flip'],
  },

  // ================= race elements =================
  {
    id: 'sideways-power-loop', name: 'Sideways Power Loop', source: 'getfpv', difficulty: 6, tags: ['race'], scene: 'gates-at', diagram: 'side',
    summary: 'A power loop leaned on its side to link two gates without lining up twice.',
    description: 'Through the first gate, lean the quad over and pull a power loop on its side, so it comes around and lines up straight through the second gate. Faster than a full loop followed by re-aligning.',
    knobs: { alt: [3, 4], speed: [10, 12], a: [0.15, 0.25, 0.35], b: r(0.6, 1.2, 0.1), c: [0.2, 0.3] },
    build: (k) => {
      const t1 = 0.35;
      const segs = [hold(0.5, 0.29, ['Gate 1', 'Through the first gate']), hold(k.a, 0.4, ['Lean over', 'Roll onto your side'], { roll: 0.7 }), hold(k.b, 0.95, ['Sideways loop', 'Pull back with throttle around'], { pitch: -0.6 }), hold(k.a, 0.4, ['Level', 'Roll level'], { roll: -0.7 }), hold(0.8, 0.29, ['Gate 2', 'Straight through the second gate'])];
      const t2 = 0.5 + 2 * k.a + k.b + 0.3;
      return { start: { altitude: k.alt, speed: k.speed }, segments: segs, gateAt: [t1, t2] };
    },
    tips: ['Look for the second gate as you come over the top.'], mistakes: ['Looping first, then re-aligning'], prerequisites: ['power-loop', 'hairpin'],
  },
  {
    id: 'race-corkscrew', name: 'Corkscrew (race)', source: 'getfpv', difficulty: 6, tags: ['race'], scene: 'gates-at', diagram: 'top',
    summary: 'Two gates side by side, flown in the same direction with a looping line between them.',
    description: 'Through the first gate, loop round sideways and come back through the gate next to it in the same direction. The sideways loop keeps the next gate in view. Some tracks call it a "tootsie roll".',
    knobs: { alt: [3, 4], speed: [10, 12], a: [0.15, 0.2, 0.25], b: r(1, 2.2, 0.2), c: [0] },
    build: (k) => ({
      start: { altitude: k.alt, speed: k.speed },
      segments: [hold(0.5, 0.29, ['Gate 1', 'Through the first gate']), { d: k.b, pilot: { bank: 55 }, title: 'Loop round', label: 'Bank and pull round toward the next gate' }, { d: 0.8, pilot: { bank: 0 }, title: 'Gate 2', label: 'Level and through the gate beside it' }],
      gateAt: [0.35, 0.5 + k.b + 0.5],
    }),
    tips: ['Keep the loop tight so you come back square.'], mistakes: ['Coming out of the loop at an angle to the second gate'], prerequisites: ['orbit', 's-turn'],
  },
  {
    id: 'carousel', name: 'Carousel', source: 'multigp', difficulty: 5, tags: ['race', 'flow'], scene: 'gates-at', diagram: 'top',
    summary: 'Through one gate, circle round 270° or more, and through the next gate in the same direction.',
    description: 'Gates set in an arc: fly through the first, hold a steady banked circle of 270° or more, and come through the next gate in the same direction. Holding one smooth bank is faster than chopping the turn.',
    knobs: { alt: [3, 4], speed: [10], a: [0], b: r(2.6, 3.6, 0.2), c: [0] },
    build: (k) => ({
      start: { altitude: k.alt, speed: k.speed },
      segments: [hold(0.5, 0.27, ['Gate 1', 'Through the first gate']), { d: 0.6, pilot: { bank: -55 }, title: 'Roll in', label: 'Bank into the circle' }, { d: k.b, pilot: { bank: -55 }, title: 'Circle', label: 'Hold the bank round 270°+' }, { d: 0.6, pilot: { bank: 0 }, title: 'Gate 2', label: 'Level and through the next gate' }],
      gateAt: [0.3, 0.5 + 0.6 + k.b + 0.35],
    }),
    tips: ['Pick a bank and keep it.'], mistakes: ['Tightening late and overshooting the second gate'], prerequisites: ['orbit'],
  },
  {
    id: 'ladder', name: 'Ladder', source: 'multigp', difficulty: 6, tags: ['race'], scene: 'gates-at', diagram: 'side',
    summary: 'A stack of gates passed in the same direction while orbiting up the stack.',
    description: 'Gates stacked one above the other. Pass the first, orbit around while climbing, and pass the next one up in the same direction. Slow down before you enter: a fast entry forces a wide, slow orbit.',
    knobs: { alt: [3], speed: [8, 10], a: [0], b: r(2.6, 3.6, 0.2), c: [1.5, 2, 2.5] },
    build: (k) => ({
      start: { altitude: k.alt, speed: k.speed },
      segments: [hold(0.5, 0.27, ['Lower gate', 'Through the bottom gate']), { d: 0.6, pilot: { bank: -50, climb: k.c } , title: 'Roll in + climb', label: 'Bank and climb' }, { d: k.b, pilot: { bank: -50, climb: k.c }, title: 'Orbit up', label: 'Steady climbing orbit round the stack' }, { d: 0.6, pilot: { bank: 0 }, title: 'Upper gate', label: 'Level and through the next gate up' }],
      gateAt: [0.3, 0.5 + 0.6 + k.b + 0.35],
    }),
    tips: ['Enter slow; the climb is what costs time.'], mistakes: ['Wide orbit from a fast entry'], prerequisites: ['orbit', 'carousel'],
  },
  {
    id: 'hurdle', name: 'Hurdle', source: 'multigp', difficulty: 4, tags: ['race'], scene: 'hurdle-gate', diagram: 'side',
    summary: 'Hop over a low hurdle and drop straight down through the next gate.',
    description: 'Hurdles slow racers down with quick up-and-down changes: pop just over the low bar, then push the nose down and drop through the gate right after it.',
    knobs: { alt: [2, 2.5], speed: [10, 12], a: [0.15, 0.2, 0.25], b: r(0.3, 0.7, 0.1), c: [0.3, 0.45, 0.6] },
    build: (k) => ({
      start: { altitude: k.alt, speed: k.speed },
      segments: [hold(0.3, 0.33, ['Approach', 'At the hurdle']), hold(k.a, 0.6, ['Hop', 'Punch and nose up a touch'], { pitch: -0.4 }), hold(0.25, 0.4, ['Over', 'Just over the bar']), hold(k.c, 0.15, ['Drop', 'Nose down, throttle off'], { pitch: 0.5 }), hold(k.b, 0.45, ['Through', 'Catch and through the gate'], { pitch: -0.3 }), hold(0.6, 0.33, ['On', 'Next gate'])],
      gateAt: [0.3 + k.a + 0.15, 0.3 + k.a + 0.25 + k.c + k.b * 0.7],
    }),
    tips: ['Smallest possible hop: height is time.'], mistakes: ['Big hop that leaves you too high for the gate'], prerequisites: ['s-turn', 'dive-gate'],
  },

  // ================= cinematic shots =================
  {
    id: 'helix', name: 'Helix', aka: ['Spiral'], source: 'droneu', difficulty: 3, tags: ['cinematic'], scene: 'pole-center', diagram: 'top',
    summary: 'Orbit the subject while climbing steadily: one slow spiral.',
    description: 'Hold a gentle bank around the subject and climb at a steady rate at the same time, so the camera spirals up. A full circle every 8–12 s looks best; avoid more than about three circles.',
    knobs: { alt: [3], speed: [6], a: [0], b: r(5, 8, 0.5), c: [0.6, 0.9] },
    build: (k) => ({ start: { altitude: k.alt, speed: k.speed }, segments: [hold(0.4, 0.26, ['Approach', 'Toward the subject']), { d: 0.6, pilot: { bank: -35, climb: k.c }, title: 'Roll in', label: 'Gentle bank, start climbing' }, { d: k.b, pilot: { bank: -35, climb: k.c }, title: 'Spiral up', label: 'Steady bank and steady climb' }, { d: 0.8, pilot: { bank: 0 }, title: 'Roll out', label: 'Level and hold' }] }),
    tips: ['Three things at once: bank, pull and climb. Keep all three constant.'], mistakes: ['Speeding up the climb halfway'], prerequisites: ['orbit', 'pedestal-rise'],
  },
  {
    id: 'parallax-orbit', name: 'Parallax Orbit', source: 'droneu', difficulty: 5, tags: ['cinematic', 'proximity'], scene: 'pole', diagram: 'top',
    summary: 'An orbit flown close past a foreground object so it sweeps across the frame.',
    description: 'Orbit the subject as usual, but put a near object (a tree, wall or rock) 3–6 m off your line so it sweeps past the camera. Slow and steady; avoid it in wind.',
    knobs: { alt: [3, 4], speed: [6, 8], a: [0], b: r(2.4, 3.4, 0.2), c: [0] },
    build: (k) => ({ gateAt: 0.4 + 0.6 + k.b * 0.25, start: { altitude: k.alt, speed: k.speed }, segments: [hold(0.4, 0.26, ['Approach', 'Line up past the near object']), { d: 0.6, pilot: { bank: -45 }, title: 'Roll in', label: 'Bank into the orbit' }, { d: k.b, pilot: { bank: -45 }, title: 'Orbit', label: 'Steady orbit, the near object sweeps past' }, { d: 0.8, pilot: { bank: 0 }, title: 'Roll out', label: 'Level and hold' }] }),
    tips: ['Closer foreground = more parallax, and more risk.'], mistakes: ['Drifting toward the foreground object'], prerequisites: ['orbit'],
  },
  {
    id: 'diagonal-rise-yaw', name: 'Diagonal Rise with Yaw', aka: ['Half Moon Bay shot'], source: 'droneu', difficulty: 2, tags: ['cinematic', 'fundamentals'], scene: 'open', diagram: 'side',
    summary: 'Climb diagonally from a low corner and start a slow yaw halfway.',
    description: 'From low, ease forward and climb at the same time, slow and even. Halfway up, start a slow, steady yaw. A great stick-control drill: three gentle inputs held constant.',
    knobs: { alt: [1.5], a: [1.5, 2, 2.5], b: [0.08, 0.12], c: [0.28, 0.3] },
    build: (k) => ({ start: { altitude: k.alt }, segments: [hold(0.5, 0.25, ['Low corner', 'Hover low']), hold(0.4, 0.27, ['Ease forward', 'Gentle forward tilt'], { pitch: 0.15, ramp: 0.15 }), hold(k.a, k.c, ['Rise', 'Climb diagonally, slow and even'], { ramp: 0.2 }), hold(k.a, k.c, ['Add yaw', 'Keep climbing, add a slow yaw'], { yaw: k.b, ramp: 0.3 }), hold(0.5, 0.25, ['Ease off', 'Level out'], { pitch: -0.15, ramp: 0.2 }), hold(0.6, 0.25, ['Hold', 'Hold the frame'])] }),
    tips: ['Slow is everything: 2–3 m/s.'], mistakes: ['Yawing too fast so the scene swings'], prerequisites: ['pedestal-rise', 'hover-pan'],
  },
  {
    id: 'fly-through-reveal', name: 'Fly-Through Reveal', source: 'droneu', difficulty: 6, tags: ['cinematic', 'proximity'], scene: 'gap-wide', diagram: 'side',
    summary: 'Descend in a straight line through a gap, then level out on the subject behind it.',
    description: 'Line up on a gap from above, descend straight and slow through it, and level out on the subject on the other side. Fly it slowly first; the margins are small.',
    knobs: { alt: [6, 8], speed: [3, 4], a: r(0.6, 1.4, 0.2), c: [0.5, 0.7] },
    build: (k) => ({ gateAt: 0.4 + 0.25 + k.a * 0.6, start: { altitude: k.alt, speed: k.speed }, segments: [hold(0.4, 0.26, ['Line up', 'Gap below and ahead']), hold(0.25, 0.22, ['Nose down', 'Ease the nose down'], { pitch: 0.3 }), hold(k.a, 0.2, ['Descend through', 'Straight and slow through the gap']), hold(0.3, k.c, ['Level out', 'Pull up onto the subject'], { pitch: -0.3 }), hold(0.8, 0.27, ['Reveal', 'Glide toward the subject'])] }),
    tips: ['Line up early; correct nothing inside the gap.'], mistakes: ['Correcting at the last moment'], prerequisites: ['gap-shot', 'low-skim'],
  },
  {
    id: 'follow-chase', name: 'Follow / Chase', aka: ['Tracking shot'], source: 'droneu', difficulty: 3, tags: ['cinematic'], scene: 'open', diagram: 'top',
    summary: 'Match a moving subject’s speed and hold a steady distance behind it.',
    description: 'Get up to the subject’s speed before you start recording, then hold the distance with tiny throttle and pitch corrections, following its line. Never fall behind and then race to catch up.',
    knobs: { alt: [2.5], speed: [8, 10], a: [0], b: r(1.6, 2.4, 0.4), c: [0] },
    build: (k) => ({ start: { altitude: k.alt, speed: k.speed }, segments: [hold(0.6, 0.27, ['Match speed', 'Up to the subject’s speed']), { d: 0.5, pilot: { bank: 20 }, title: 'Follow the line', label: 'Gentle bank where the subject turns' }, { d: k.b, pilot: { bank: 20 }, title: 'Hold distance', label: 'Small corrections only' }, { d: 0.5, pilot: { bank: -20 }, title: 'Follow the bend', label: 'And back the other way' }, { d: k.b, pilot: { bank: -20 }, title: 'Hold distance', label: 'Same gap all the way' }, { d: 0.8, pilot: { bank: 0 }, title: 'Straight', label: 'Straight behind it' }] }),
    tips: ['Practice on a friend on a bike first.'], mistakes: ['Yo-yoing distance'], prerequisites: ['coordinated-turn'],
  },
  {
    id: 'side-follow', name: 'Side Follow', aka: ['Parallel track'], source: 'droneu', difficulty: 4, tags: ['cinematic'], scene: 'open', diagram: 'top',
    summary: 'Fly alongside a moving subject, camera turned to look at it, holding the same gap.',
    description: 'Turn the camera 90° toward the subject and slide sideways with roll at its speed, flying a straight parallel line 6–18 m off it. Hold the distance: the background streams past behind the subject.',
    knobs: { alt: [2.5], speed: [0], a: [0.25, 0.35], b: [0.3, 0.4], c: [2, 2.5] },
    build: (k) => ({ start: { altitude: k.alt }, segments: [hold(0.5, 0.25, ['Hover', 'Alongside the subject']), rot('yaw', 90, 0.25, ['Face it', 'Yaw a quarter turn: camera on the subject']), hold(k.a, 0.27, ['Tilt sideways', 'Roll to start sliding'], { roll: -k.b, ramp: 0.15 }), hold(k.c, 0.27, ['Track', 'Hold the tilt: slide along at its speed'], { ramp: 0.2 }), hold(k.a * 2, 0.27, ['Brake', 'Roll the other way to stop'], { roll: k.b, ramp: 0.15 }), hold(k.a, 0.25, ['Level', 'Level and hold'], { roll: -k.b, ramp: 0.15 }), hold(0.5, 0.25, ['Hold', 'Hover'])] }),
    tips: ['It is a Strafe at speed.'], mistakes: ['Letting the yaw drift so the subject slides out of frame'], prerequisites: ['strafe'],
  },
];
