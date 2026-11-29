import type { Segment } from '../sim/timeline.ts';
import type { StartCondition } from '../sim/flight.ts';

export type Tag = 'freestyle' | 'cinematic' | 'race' | 'fundamentals' | 'proximity' | 'flow';

export interface Trick {
  id: string;
  name: string;
  aka?: string[];
  /** 1..10 */
  difficulty: number;
  tags: Tag[];
  summary: string;
  /** what the drone actually does, in words */
  description: string;
  start: StartCondition;
  segments: Segment[];
  tips: string[];
  mistakes: string[];
  prerequisites: string[];
  /** which props to place in the scene */
  scene?: 'open' | 'gate' | 'gap' | 'tower' | 'tree' | 'building';
  /** which 2D diagram to open on (default: picked from the path shape) */
  diagram?: 'side' | 'top';
  /** for gate and gap scenes: seconds into the trick when the quad passes through (default 0.25) */
  gateAt?: number;
}

export const TIERS = [
  { name: 'Fundamentals', min: 1, max: 2, color: '#3ddc97' },
  { name: 'Beginner', min: 3, max: 4, color: '#4cc9f0' },
  { name: 'Intermediate', min: 5, max: 6, color: '#f9c74f' },
  { name: 'Advanced', min: 7, max: 8, color: '#f8961e' },
  { name: 'Expert', min: 9, max: 10, color: '#f94144' },
] as const;

export function tierOf(difficulty: number) {
  return TIERS.find((t) => difficulty >= t.min && difficulty <= t.max) ?? TIERS[TIERS.length - 1];
}

export const ALL_TAGS: Tag[] = ['fundamentals', 'freestyle', 'cinematic', 'race', 'proximity', 'flow'];

// cruise values from cruiseFor(): 8 m/s -> 0.26, 12 m/s -> 0.29, 15 m/s -> 0.33
const C12 = 0.29;
const C15 = 0.33;

export const TRICKS: Trick[] = [
  {
    id: 'punch-out',
    name: 'Punch Out',
    difficulty: 1,
    tags: ['fundamentals', 'cinematic'],
    summary: 'Full throttle straight up, then chop and settle. The first throttle-control drill.',
    description:
      'From a level hover, slam the throttle to 100%. The quad rockets straight up, then you chop the throttle and let it coast to a stop before catching it back into a hover. It teaches you how much power you really have and how the quad carries momentum.',
    start: { altitude: 3 },
    scene: 'open',
    segments: [
      { d: 0.6, thr: 0.25, title: 'Hover', label: 'Stable hover — hold attitude, sticks centered' },
      { d: 0.9, thr: 1.0, ramp: 0.05, title: 'Punch it', label: 'PUNCH — throttle to 100%' },
      { d: 1.1, thr: 0.05, title: 'Chop throttle', label: 'Chop throttle — let it coast up and slow' },
      { d: 0.5, thr: 0.45, title: 'Catch it', label: 'Catch it on the way down' },
      { d: 0.9, thr: 0.25, title: 'Settle', label: 'Settle back into hover' },
    ],
    tips: [
      'Keep pitch and roll centered — any tilt during the punch sends the quad sideways at speed.',
      'Look for the "hang" at the top: that weightless moment is where most freestyle tricks happen.',
      'Catch early. It takes longer to stop a falling quad than you think.',
    ],
    mistakes: ['Catching too late and bouncing off the ground', 'Accidentally adding pitch while punching'],
    prerequisites: [],
  },
  {
    id: 'reveal',
    name: 'Reveal Pull-Back',
    aka: ['Pull-back rise'],
    difficulty: 2,
    tags: ['cinematic', 'fundamentals'],
    summary: 'Fly backwards and up away from a subject to reveal the scene behind it.',
    description:
      'Starting close to a subject, tilt the quad back and add a touch of throttle. It drifts backward and climbs smoothly, so the camera pulls away and the landscape opens up in frame. Smoothness is everything here — tiny, slow stick moves.',
    start: { altitude: 2 },
    scene: 'tree',
    segments: [
      { d: 0.5, thr: 0.25, title: 'Face the subject', label: 'Hover facing the subject' },
      { d: 0.35, thr: 0.27, pitch: -0.3, ramp: 0.12, title: 'Ease back', label: 'Ease pitch back ~25°' },
      { d: 2.0, thr: 0.3, ramp: 0.15, title: 'Drift back + up', label: 'Hold the angle, smooth throttle — drift back and up' },
      { d: 0.35, thr: 0.27, pitch: 0.3, ramp: 0.12, title: 'Level out', label: 'Ease pitch forward to level' },
      { d: 0.8, thr: 0.24, title: 'Hold', label: 'Hold and settle' },
    ],
    tips: [
      'Use low rates / expo for cinematic work; the stick moves here are a few millimetres.',
      'Throttle and pitch move together: more tilt = more throttle to keep the climb steady.',
    ],
    mistakes: ['Jerky pitch inputs show up as horizon bobbing', 'Climbing too fast and losing the subject'],
    prerequisites: ['punch-out'],
  },
  {
    id: 'coordinated-turn',
    name: 'Coordinated Turn',
    aka: ['Bank turn', 'Carve'],
    difficulty: 2,
    tags: ['fundamentals', 'race', 'cinematic', 'flow'],
    summary: 'Roll into a steep bank, pull back to carve, roll out. The base of every line.',
    description:
      'In acro you don’t turn with yaw. You bank the quad with roll, then pull back on pitch and add throttle so the thrust swings the quad round. This level 180° carve is the core of racing lines and smooth cinematic flow.',
    start: { altitude: 5, speed: 12 },
    scene: 'gate',
    segments: [
      { d: 0.4, thr: C12, title: 'Cruise', label: 'Fly straight at the turn' },
      { d: 0.249, thr: C12, roll: 0.7, title: 'Roll in', label: 'Bank hard right, about 75°' },
      { d: 2.07, thr: 0.6, pitch: -0.3, title: 'Pull + throttle', label: 'Pull back and add throttle to carve round' },
      { d: 0.3, thr: C12, pitch: 0.51, yaw: 0.51, roll: -0.65, ramp: 0.05, title: 'Roll out', label: 'Roll level and settle the nose' },
      { d: 0.6, thr: C12, title: 'Cruise out', label: 'Fly out the other way' },
    ],
    tips: [
      'Pitch does the turning; yaw only tidies up the nose.',
      'Turning costs lift — add throttle while you pull or you will sink.',
      'Look through the turn to where you want to exit.',
    ],
    mistakes: ['Turning with yaw only (the quad skids flat)', 'Sinking in the turn from not adding throttle'],
    prerequisites: ['punch-out'],
  },
  {
    id: 'orbit',
    name: 'Orbit',
    difficulty: 3,
    tags: ['cinematic', 'flow'],
    summary: 'A steady 360° banked circle around a subject, keeping it in frame.',
    description:
      'Hold a constant bank and constant pull so the quad traces a clean circle around the subject. Small yaw keeps the subject near the side of the frame. The trick is consistency: same bank, same speed, same altitude all the way round.',
    start: { altitude: 4, speed: 10 },
    scene: 'tree',
    segments: [
      { d: 0.4, thr: 0.27, title: 'Approach', label: 'Fly toward the subject' },
      { d: 0.681, thr: 0.27, roll: -0.4, title: 'Roll in', label: 'Ease into a steep left bank' },
      { d: 1.84, thr: 0.6, pitch: -0.5, yaw: -0.3, title: 'Hold the bank', label: 'Steady pull and left yaw all the way round' },
      { d: 0.3, thr: 0.27, pitch: 0.15, yaw: -0.15, roll: 0.69, ramp: 0.05, title: 'Roll out', label: 'Roll level' },
      { d: 0.6, thr: 0.27, title: 'Exit', label: 'Fly away' },
    ],
    tips: ['Pick an imaginary centre and keep the same distance from it.', 'Throttle stays constant — any change shows as altitude wobble.'],
    mistakes: ['Circle turns into an egg (inconsistent pull)', 'Losing altitude on the far side'],
    prerequisites: ['coordinated-turn'],
  },
  {
    id: 's-turn',
    name: 'S-Turn Slalom',
    difficulty: 3,
    tags: ['race', 'flow'],
    summary: 'Two linked opposite carves — the backbone of gate-to-gate racing.',
    description:
      'Bank right and carve, then roll straight through to a left bank and carve back. The transition between turns is where races are won: a quick, clean roll from one bank to the other without losing height.',
    start: { altitude: 4, speed: 12 },
    scene: 'gate',
    segments: [
      { d: 0.4, thr: C12, title: 'Line up', label: 'Straight at the first gate' },
      { d: 0.249, thr: C12, roll: 0.7, title: 'Roll right', label: 'Bank hard right' },
      { d: 1.05, thr: 0.6, pitch: -0.3, title: 'Carve right', label: 'Pull back with throttle' },
      { d: 0.498, thr: 0.9, roll: -0.7, title: 'Roll through', label: 'Straight through to a left bank, throttle up' },
      { d: 1.05, thr: 0.5, pitch: -0.3, title: 'Carve left', label: 'Pull back again' },
      { d: 0.3, thr: C12, pitch: 0.32, yaw: -0.36, roll: 0.72, ramp: 0.05, title: 'Roll level', label: 'Settle level' },
      { d: 0.6, thr: C12, title: 'Punch out', label: 'On to the next gate' },
    ],
    tips: ['Commit the roll fully in transitions — half-banks make wide lines.', 'Keep throttle up through the transition.'],
    mistakes: ['Pausing level between turns', 'Over-rotating the roll and losing height'],
    prerequisites: ['coordinated-turn'],
  },
  {
    id: 'front-flip',
    name: 'Front Flip',
    aka: ['Flip'],
    difficulty: 3,
    tags: ['freestyle'],
    summary: 'Pop up, cut throttle, full forward pitch for 360°, catch.',
    description:
      'Give a short punch to gain height, then drop throttle to near zero and push pitch fully forward. The quad tumbles nose-over through a full 360° in about half a second. Center the stick right as it comes level and catch it with throttle.',
    start: { altitude: 6 },
    scene: 'open',
    segments: [
      { d: 0.5, thr: 0.25, title: 'Hover', label: 'Hover' },
      { d: 0.25, thr: 0.75, ramp: 0.05, title: 'Pop up', label: 'Pop up — short punch' },
      { d: 0.53, thr: 0.05, pitch: 1, ramp: 0.05, title: 'Flip', label: 'Throttle off, FULL pitch forward' },
      { d: 0.45, thr: 0.5, title: 'Catch it', label: 'Center pitch at level — catch with throttle' },
      { d: 0.8, thr: 0.25, title: 'Hover', label: 'Back to hover' },
    ],
    tips: [
      'Throttle near zero during the rotation — thrust while upside-down drives you into the ground.',
      'Full stick deflection. Half-hearted flips are slow and lose more height.',
      'Practice on the simulator until the release timing is automatic.',
    ],
    mistakes: ['Releasing pitch too late (over-rotation)', 'Keeping throttle on while inverted'],
    prerequisites: ['punch-out'],
  },
  {
    id: 'roll',
    name: 'Roll',
    difficulty: 3,
    tags: ['freestyle'],
    summary: 'Same as a flip, on the roll axis. 360° sideways in half a second.',
    description:
      'Pop up, cut throttle, full roll stick in one direction. The quad spins a full 360° around its nose and you catch it level. Rolls are visually smoother than flips because the camera keeps looking forward.',
    start: { altitude: 6 },
    scene: 'open',
    segments: [
      { d: 0.5, thr: 0.25, title: 'Hover', label: 'Hover' },
      { d: 0.25, thr: 0.75, ramp: 0.05, title: 'Pop up', label: 'Pop up' },
      { d: 0.53, thr: 0.05, roll: 1, ramp: 0.05, title: 'Roll', label: 'Throttle off, FULL roll right' },
      { d: 0.45, thr: 0.5, title: 'Catch it', label: 'Center roll at level — catch' },
      { d: 0.8, thr: 0.25, title: 'Hover', label: 'Hover' },
    ],
    tips: ['Watch the horizon spin — release as it comes level.', 'Try both directions; most pilots have a weak side.'],
    mistakes: ['Adding pitch accidentally (the "diagonal roll")'],
    prerequisites: ['punch-out'],
  },
  {
    id: 'power-loop',
    name: 'Power Loop',
    difficulty: 4,
    tags: ['freestyle', 'cinematic'],
    summary: 'Through the gate, up and over in a full vertical loop, and back through.',
    description:
      'Fly through a gate with speed, pull back while punching so the quad goes up and over, chop the throttle while inverted at the top and let it fall, then punch again at the bottom to catch it and fly back through the gate. The camera sees the gate, the sky, then the gate again from above.',
    start: { altitude: 2.5, speed: 10 },
    scene: 'gate',
    gateAt: 0.55,
    segments: [
      { d: 0.6, thr: 0.27, title: 'Punch through', label: 'Fly through the gate with speed' },
      { d: 0.6, thr: 1, pitch: -0.6, title: 'Pull back + throttle', label: 'Right stick back, throttle up — up and over the top' },
      { d: 0.5, thr: 0.35, pitch: -0.5, title: 'Chop throttle', label: 'Inverted at the top — drop throttle and let it fall' },
      { d: 0.22, thr: 0.95, pitch: -1, title: 'Catch it', label: 'Punch the throttle at the bottom to stop the fall' },
      { d: 0.7, thr: 0.27, title: 'Back through', label: 'Level out and fly back through the gate' },
    ],
    tips: [
      'The loop shape is controlled by throttle, not just pitch: too much at the top makes it tall and egg-shaped.',
      'Keep roll and yaw dead centered or the loop twists sideways.',
      'Start big and high, then tighten it up.',
    ],
    mistakes: ['Not enough throttle on the way down (hitting the ground)', 'Floating too long at the top and stalling'],
    prerequisites: ['front-flip', 'coordinated-turn'],
  },
  {
    id: 'split-s',
    name: 'Split-S',
    aka: ['Split S', 'Flip-S'],
    difficulty: 4,
    tags: ['race', 'freestyle'],
    summary: 'Half roll to inverted, pull through a half loop — reverse direction while dropping height.',
    description:
      'Roll 180° to inverted, then pull back on pitch. Because you are upside-down, pulling back swings the nose down toward the ground and round, so you exit flying the opposite direction, lower than you started. Racers use it to dive under a gate or reverse direction fast.',
    start: { altitude: 14, speed: 12 },
    scene: 'gate',
    segments: [
      { d: 0.45, thr: C12, title: 'Cruise', label: 'Cruise' },
      { d: 0.28, thr: 0.12, roll: 1, ramp: 0.05, title: 'Half roll', label: 'Half roll — FULL roll to inverted' },
      { d: 0.08, thr: 0.12, title: 'Inverted', label: 'Pause inverted (sticks center)' },
      { d: 0.4, thr: 0.65, pitch: -0.72, title: 'Pull through', label: 'Pull back + throttle — nose sweeps down and through' },
      { d: 1.0, thr: C12, title: 'Exit', label: 'Exit upright, opposite direction' },
    ],
    tips: ['Make sure you have the height — a split-S always loses altitude.', 'Be fully inverted before pulling, or you exit at an angle.'],
    mistakes: ['Pulling before the roll finishes (exit in a diagonal)', 'Too little throttle in the pull'],
    prerequisites: ['roll', 'power-loop'],
  },
  {
    id: 'barrel-roll',
    name: 'Barrel Roll',
    difficulty: 5,
    tags: ['freestyle', 'cinematic', 'flow'],
    summary: 'A slow roll while flying forward, keeping momentum so the path corkscrews.',
    description:
      'Rather than a quick snap roll, roll steadily while keeping throttle and a touch of pitch so the quad carries forward along a corkscrew path. Done well, the horizon rotates smoothly while the scene keeps flowing toward the camera.',
    start: { altitude: 6, speed: 12 },
    scene: 'open',
    segments: [
      { d: 0.5, thr: C12, title: 'Cruise', label: 'Cruise' },
      { d: 0.4, thr: 0.8, pitch: -0.5, title: 'Nose up', label: 'Lift the nose above the horizon + throttle up' },
      { d: 1.03, thr: 0.35, roll: 0.75, ramp: 0.1, title: 'Roll', label: 'Steady roll right ~350°/s, ride the arc' },
      { d: 0.4, thr: 0.45, pitch: 0.5, title: 'Nose down', label: 'Push the nose back down to cruise' },
      { d: 0.7, thr: C12, title: 'Cruise out', label: 'Cruise out' },
    ],
    tips: ['Throttle up before the roll — you lose lift while sideways and inverted.', 'Smooth, constant roll rate. Don’t stab the stick.'],
    mistakes: ['Losing too much altitude', 'Uneven roll speed (looks jerky on camera)'],
    prerequisites: ['roll', 'coordinated-turn'],
  },
  {
    id: 'hairpin',
    name: 'Hairpin Flick',
    aka: ['180 turn', 'Knife-edge turn'],
    difficulty: 5,
    tags: ['race'],
    summary: 'Snap to knife-edge, pull with throttle, snap level: a 180° turn about 10 m wide at full speed.',
    description:
      'Snap the quad onto its side, then pull back with throttle. Because it is sideways, the pull swings it round horizontally instead of up. Snap back level going the other way. Racers use this around flags and hairpin gates.',
    start: { altitude: 4, speed: 15 },
    scene: 'gate',
    segments: [
      { d: 0.4, thr: C15, title: 'Approach', label: 'Full speed at the flag' },
      { d: 0.112, thr: C15, roll: 1, ramp: 0.04, title: 'Knife edge', label: 'Snap roll right to about 75°' },
      { d: 1.77, thr: 0.5, pitch: -0.35, title: 'Pull through', label: 'Pull back with throttle and swing round' },
      { d: 0.3, thr: C15, pitch: 0.59, yaw: 0.62, roll: -0.64, ramp: 0.05, title: 'Snap level', label: 'Roll level, nose settles' },
      { d: 0.6, thr: C15, title: 'Punch out', label: 'Full throttle the other way' },
    ],
    tips: ['Throttle is what keeps you from sliding wide — don’t be shy.', 'Start the roll a little before the turn point.'],
    mistakes: ['Not rolling far enough (you climb instead of turning)', 'Rolling past 90° (you dive into the ground)'],
    prerequisites: ['s-turn', 'roll'],
  },
  {
    id: 'hammerhead',
    name: 'Hammerhead',
    aka: ['Top stall', 'Stall turn', 'Yaw over'],
    difficulty: 6,
    tags: ['freestyle', 'cinematic'],
    summary: 'Climb vertical, stall at the top, yaw the nose over and dive back down the way you came.',
    description:
      'Pull up to vertical and let the quad run out of momentum. Right at the stall, a full yaw input pivots the nose over sideways (because the quad is standing on its tail, yaw swings the nose across the sky). Dive straight down, then pull out and fly back toward where you came from.',
    start: { altitude: 5, speed: 12 },
    scene: 'tower',
    segments: [
      { d: 0.45, thr: C12, title: 'Approach', label: 'Approach' },
      { d: 0.54, thr: 0.7, pitch: -0.6, title: 'Pull vertical', label: 'Pull back to vertical' },
      { d: 0.55, thr: 0.45, title: 'Climb', label: 'Climb straight up — sticks centered' },
      { d: 0.4, thr: 0.08, title: 'Stall', label: 'Chop throttle — let it stall' },
      { d: 0.27, thr: 0.08, yaw: 1, ramp: 0.05, title: 'Yaw over', label: 'FULL yaw at the stall — nose swings over' },
      { d: 0.3, thr: 0.05, title: 'Dive', label: 'Dive straight down' },
      { d: 0.46, thr: 0.95, pitch: -0.6, title: 'Pull out', label: 'Pull back + throttle — pull out' },
      { d: 0.9, thr: C12, title: 'Fly out', label: 'Fly back out' },
    ],
    tips: [
      'The yaw must happen at the very top when speed is near zero, otherwise it becomes a twisting climb.',
      'Give yourself lots of height for the pull-out.',
    ],
    mistakes: ['Yawing too early while still climbing fast', 'Pull-out too late'],
    prerequisites: ['power-loop'],
  },
  {
    id: 'building-dive',
    name: 'Building Dive',
    aka: ['Dive', 'Tower dive'],
    difficulty: 6,
    tags: ['cinematic', 'freestyle', 'proximity'],
    summary: 'Tip over the edge, fall nose-down along the wall, then pull out with full throttle.',
    description:
      'Creep over the edge of a tall structure, flick the nose past vertical so the camera looks straight down the face, and fall with throttle low. Near the bottom, pull back while punching to arrest the fall and swoop out level. The money shot of FPV cinematics.',
    start: { altitude: 40, speed: 3 },
    scene: 'building',
    segments: [
      { d: 0.6, thr: 0.26, title: 'Creep out', label: 'Creep over the edge' },
      { d: 0.24, thr: 0.12, pitch: 0.8, title: 'Tip over', label: 'Flip the nose down past vertical' },
      { d: 1.75, thr: 0.12, title: 'Fall', label: 'Fall — low throttle, nose locked down' },
      { d: 0.38, thr: 1.0, pitch: -0.6, title: 'Pull + punch', label: 'Pull back + FULL throttle' },
      { d: 0.9, thr: 0.8, title: 'Ride it out', label: 'Ride the pull-out' },
      { d: 0.8, thr: 0.33, title: 'Swoop away', label: 'Swoop away level' },
    ],
    tips: [
      'Your pull-out height is your safety margin. Start the pull earlier than you think.',
      'A tiny bit of throttle during the fall keeps the props loaded and the quad stable (less prop wash).',
      'Wind matters a lot near tall buildings — check it first.',
    ],
    mistakes: ['Pulling out too late', 'Too much forward speed at the top so you drift away from the wall'],
    prerequisites: ['front-flip', 'power-loop'],
  },
  {
    id: 'inverted-yaw-spin',
    name: 'Inverted Yaw Spin',
    difficulty: 7,
    tags: ['freestyle'],
    summary: 'Roll inverted, spin twice on yaw while falling, roll out and catch.',
    description:
      'Pop up and roll to inverted. While falling upside-down with throttle off, hold full yaw: the quad spins flat like a frisbee with the camera looking down. After two turns, roll out and catch it. Disorienting — you need to know your heading the whole time.',
    start: { altitude: 10, speed: 3 },
    scene: 'open',
    segments: [
      { d: 0.4, thr: 0.26, title: 'Drift', label: 'Drift forward' },
      { d: 0.4, thr: 0.85, ramp: 0.05, title: 'Pop up', label: 'Pop up' },
      { d: 0.27, thr: 0.05, roll: 1, ramp: 0.05, title: 'Roll inverted', label: 'FULL roll to inverted' },
      { d: 1.07, thr: 0.0, yaw: 1, ramp: 0.05, title: 'Spin', label: 'FULL yaw — two flat spins inverted' },
      { d: 0.27, thr: 0.05, roll: 1, ramp: 0.05, title: 'Roll out', label: 'FULL roll out to upright' },
      { d: 0.7, thr: 0.7, title: 'Catch it', label: 'Catch with throttle' },
      { d: 0.6, thr: 0.26, title: 'Hover', label: 'Hover' },
    ],
    tips: ['Count the spins by the ground features passing under the camera.', 'Keep throttle at zero while inverted.'],
    mistakes: ['Losing count of spins and rolling out in the wrong direction', 'Too little pop — not enough height'],
    prerequisites: ['roll', 'hammerhead'],
  },
  {
    id: 'corkscrew-dive',
    name: 'Corkscrew Dive',
    aka: ['Rolling dive'],
    difficulty: 8,
    tags: ['freestyle', 'cinematic', 'proximity'],
    summary: 'A building dive with continuous rolls on the way down. The world spins around the camera.',
    description:
      'Same entry as a building dive, but once the nose is pointing straight down, hold roll: the quad spins around its own nose while falling, so the camera corkscrews down the wall. Stop the roll with the camera facing the wall, then pull out.',
    start: { altitude: 45, speed: 3 },
    scene: 'building',
    segments: [
      { d: 0.6, thr: 0.26, title: 'Creep out', label: 'Creep over the edge' },
      { d: 0.22, thr: 0.12, pitch: 0.8, title: 'Tip over', label: 'Nose straight down' },
      { d: 0.3, thr: 0.12, title: 'Settle', label: 'Settle the fall' },
      { d: 1.07, thr: 0.12, roll: 1, ramp: 0.08, title: 'Roll', label: 'FULL roll — two spins down the wall' },
      { d: 0.35, thr: 0.12, title: 'Stop the roll', label: 'Stop the roll facing the wall' },
      { d: 0.38, thr: 1.0, pitch: -0.6, title: 'Pull + punch', label: 'Pull back + FULL throttle' },
      { d: 0.9, thr: 0.8, title: 'Ride it out', label: 'Ride the pull-out' },
      { d: 0.7, thr: 0.33, title: 'Away', label: 'Away' },
    ],
    tips: ['Stopping the roll exactly is the hard part — the pull-out direction depends on it.', 'Nail the plain Building Dive first.'],
    mistakes: ['Stopping the roll at a wrong angle and pulling out sideways', 'Spending too long in the roll'],
    prerequisites: ['building-dive', 'roll'],
  },
  {
    id: 'rubiks-cube',
    name: "Rubik's Cube",
    difficulty: 9,
    tags: ['freestyle'],
    summary: 'Rapid-fire 90° flicks on alternating axes, each one stopped dead. Pure stick precision.',
    description:
      'A sequence of quick 90° snaps: roll, pitch, roll, pitch… each started and stopped crisply so the quad looks like it is clicking through the faces of a cube. Every flick has to stop exactly at 90°, or the final orientation is off and you exit at a weird angle.',
    start: { altitude: 10 },
    scene: 'open',
    segments: [
      { d: 0.4, thr: 0.25, title: 'Hover', label: 'Hover' },
      { d: 0.25, thr: 0.75, ramp: 0.05, title: 'Pop up', label: 'Pop up' },
      { d: 0.135, thr: 0.1, roll: 1, ramp: 0.03, title: 'Roll 90°', label: 'Flick roll 90°' },
      { d: 0.06, thr: 0.1, ramp: 0.03, title: 'Stop', label: 'Stop' },
      { d: 0.135, thr: 0.1, pitch: 1, ramp: 0.03, title: 'Pitch 90°', label: 'Flick pitch 90°' },
      { d: 0.06, thr: 0.1, ramp: 0.03, title: 'Stop', label: 'Stop' },
      { d: 0.135, thr: 0.1, roll: 1, ramp: 0.03, title: 'Roll 90°', label: 'Flick roll 90°' },
      { d: 0.06, thr: 0.1, ramp: 0.03, title: 'Stop', label: 'Stop' },
      { d: 0.135, thr: 0.1, pitch: 1, ramp: 0.03, title: 'Pitch 90°', label: 'Flick pitch 90°' },
      { d: 0.06, thr: 0.1, ramp: 0.03, title: 'Stop', label: 'Stop' },
      { d: 0.135, thr: 0.1, roll: 1, ramp: 0.03, title: 'Roll 90°', label: 'Flick roll 90°' },
      { d: 0.06, thr: 0.1, ramp: 0.03, title: 'Stop', label: 'Stop' },
      { d: 0.135, thr: 0.1, pitch: 1, ramp: 0.03, title: 'Pitch 90°', label: 'Flick pitch 90°' },
      { d: 0.5, thr: 0.75, title: 'Catch it', label: 'Catch' },
      { d: 0.6, thr: 0.25, title: 'Hover', label: 'Hover' },
    ],
    tips: ['Practice single 90° flicks with a hard stop first.', 'Higher rates and crisp stick centering make this much easier.'],
    mistakes: ['Over-rotating each flick (errors stack up)', 'Not enough height for the sequence'],
    prerequisites: ['front-flip', 'roll', 'inverted-yaw-spin'],
  },
  {
    id: 'yaw-spin',
    name: 'Yaw Spin',
    aka: ['Pirouette', 'Helicopter'],
    difficulty: 2,
    tags: ['fundamentals', 'freestyle'],
    summary: 'Hold a hover and spin flat on the spot with full yaw.',
    description:
      'Hold a steady hover and push the yaw stick all the way over. The quad spins flat in place while you hold height with throttle. It trains you to keep throttle steady while the view whips round, and to find your heading again.',
    start: { altitude: 3 },
    scene: 'open',
    segments: [
      { d: 0.6, thr: 0.25, title: 'Hover', label: 'Steady hover, sticks centered' },
      { d: 1.094, thr: 0.25, yaw: 1, title: 'Full yaw', label: 'Two full spins, throttle steady' },
      { d: 0.9, thr: 0.25, title: 'Stop', label: 'Center yaw and hold the hover' },
    ],
    tips: ['Pick a landmark and count it passing to know when to stop.', 'Keep your thumb off the pitch and roll axis while you yaw.'],
    mistakes: ['Drifting because the yaw stick also nudges pitch', 'Stopping facing the wrong way'],
    prerequisites: ['punch-out'],
  },
  {
    id: 'hard-stop',
    name: 'Hard Stop',
    aka: ['Brake', 'Flare'],
    difficulty: 2,
    tags: ['fundamentals', 'race'],
    summary: 'Tilt back with throttle to kill your speed, then level into a hover.',
    description:
      'Flying forward, pull the nose up past level so the thrust points backwards, and add throttle. The quad brakes hard. Push the nose back down as it stops and you are in a hover. This is how you avoid overshooting a gate or a landing spot.',
    start: { altitude: 4, speed: 12 },
    scene: 'gate',
    segments: [
      { d: 0.5, thr: C12, title: 'Cruise', label: 'Flying forward' },
      { d: 0.36, thr: 0.3, pitch: -0.6, title: 'Flare', label: 'Pull back so the nose points above the horizon' },
      { d: 1.22, thr: 0.34, title: 'Brake', label: 'Hold the angle, throttle up a little' },
      { d: 0.23, thr: 0.3, pitch: 0.6, title: 'Level out', label: 'Push the nose down to level' },
      { d: 1, thr: 0.25, title: 'Hover', label: 'Stopped and hovering' },
    ],
    tips: ['The steeper you flare, the harder you stop, and the more throttle you need to hold height.', 'Level out just before you stop, or you start flying backwards.'],
    mistakes: ['Not enough throttle in the flare (the quad drops)', 'Holding the flare too long and going backwards'],
    prerequisites: ['punch-out'],
    gateAt: 0.25,
  },
  {
    id: 'back-flip',
    name: 'Back Flip',
    difficulty: 3,
    tags: ['freestyle'],
    summary: 'Pop up, cut throttle, full back pitch for 360°, catch.',
    description:
      'The front flip in reverse. Pop up, drop the throttle and pull pitch fully back. The quad goes over backwards, so the camera sweeps up through the sky before the ground comes back into view. Center the stick as it comes level and catch it.',
    start: { altitude: 6 },
    scene: 'open',
    segments: [
      { d: 0.5, thr: 0.25, title: 'Hover', label: 'Steady hover' },
      { d: 0.25, thr: 0.75, ramp: 0.05, title: 'Pop up', label: 'Short punch' },
      { d: 0.53, thr: 0.05, pitch: -1, ramp: 0.05, title: 'Flip', label: 'Throttle off, FULL pitch back' },
      { d: 0.45, thr: 0.5, title: 'Catch it', label: 'Center pitch at level, catch with throttle' },
      { d: 0.8, thr: 0.25, title: 'Hover', label: 'Back to hover' },
    ],
    tips: ['Same timing as the front flip, just the other way.', 'Watch for the horizon to come back from the top of the screen.'],
    mistakes: ['Releasing early because the sky view is disorienting'],
    prerequisites: ['front-flip'],
  },
  {
    id: 'inverted-hang',
    name: 'Inverted Hang',
    aka: ['Hang time'],
    difficulty: 4,
    tags: ['freestyle', 'cinematic'],
    summary: 'Punch up, roll upside down at the top and float there before rolling back.',
    description:
      'Punch up, then roll to inverted right as the quad runs out of climb. With throttle off it hangs upside down at the top of its arc, camera looking at the ground from above. Roll back upright before it starts falling fast, and catch it.',
    start: { altitude: 4 },
    scene: 'open',
    segments: [
      { d: 0.4, thr: 0.25, title: 'Hover', label: 'Steady hover' },
      { d: 0.35, thr: 0.8, ramp: 0.05, title: 'Punch', label: 'Punch up hard' },
      { d: 0.27, thr: 0.05, roll: 1, ramp: 0.05, title: 'Roll inverted', label: 'Throttle off, FULL roll to upside down' },
      { d: 0.55, thr: 0, title: 'Hang', label: 'Sticks centered, float at the top' },
      { d: 0.27, thr: 0.05, roll: 1, ramp: 0.05, title: 'Roll out', label: 'Keep rolling the same way to upright' },
      { d: 0.6, thr: 0.55, title: 'Catch it', label: 'Throttle on to stop the fall' },
      { d: 0.6, thr: 0.25, title: 'Hover', label: 'Back to hover' },
    ],
    tips: ['Time the roll for the top of the climb, when the quad is nearly still.', 'Keep rolling the same direction to come out; it looks smoother.'],
    mistakes: ['Leaving throttle on while inverted (it drives you down)', 'Hanging too long and dropping too far'],
    prerequisites: ['roll', 'punch-out'],
  },
  {
    id: 'double-flip',
    name: 'Double Flip',
    difficulty: 5,
    tags: ['freestyle'],
    summary: 'Two front flips back to back without catching in between.',
    description:
      'A bigger pop, then hold full forward pitch through two full rotations before you center the stick. It falls further than a single flip, so you need more height and a firm catch.',
    start: { altitude: 8 },
    scene: 'open',
    segments: [
      { d: 0.4, thr: 0.25, title: 'Hover', label: 'Steady hover' },
      { d: 0.35, thr: 0.9, ramp: 0.05, title: 'Big pop', label: 'Longer punch for more height' },
      { d: 1.07, thr: 0.05, pitch: 1, ramp: 0.05, title: 'Two flips', label: 'Throttle off, hold FULL pitch forward for 720°' },
      { d: 0.5, thr: 0.6, title: 'Catch it', label: 'Center pitch at level, firm throttle' },
      { d: 0.6, thr: 0.25, title: 'Hover', label: 'Back to hover' },
    ],
    tips: ['Count the horizons: center the stick on the second one.', 'Get the single flip clean first.'],
    mistakes: ['Stopping after one and a half rotations', 'Catching too late after the longer fall'],
    prerequisites: ['front-flip', 'back-flip'],
  },
  {
    id: 'dive-gate',
    name: 'Dive Gate',
    difficulty: 5,
    tags: ['race'],
    summary: 'Tip the nose down from height, dive through a low gate and pull out.',
    description:
      'Coming in high, push the nose down and cut throttle so the quad drops toward a gate below you. Aim through the middle, then pull back with throttle right after you pass it to level out without touching the ground.',
    start: { altitude: 10, speed: 12 },
    scene: 'gate',
    gateAt: 1.8,
    segments: [
      { d: 0.4, thr: C12, title: 'Approach high', label: 'Line up above the gate' },
      { d: 0.2, thr: 0.15, pitch: 0.6, title: 'Nose down', label: 'Push pitch forward, throttle off' },
      { d: 1.15, thr: 0.2, title: 'Dive', label: 'Aim through the middle of the gate' },
      { d: 0.3, thr: 0.95, pitch: -0.6, title: 'Pull out', label: 'Pull back with throttle as you pass it' },
      { d: 0.8, thr: C12, title: 'Fly on', label: 'Level and on to the next gate' },
    ],
    tips: ['Start the pull-out as the gate passes under the camera, not after.', 'Less throttle in the dive keeps the speed in check.'],
    mistakes: ['Pulling out too late and clipping the ground', 'Diving too steep and overshooting the gate'],
    prerequisites: ['s-turn', 'front-flip'],
  },
  {
    id: 'knife-edge',
    name: 'Knife Edge',
    aka: ['Knife edge gap'],
    difficulty: 6,
    tags: ['proximity', 'freestyle'],
    summary: 'Snap onto your side to fit through a gap narrower than the quad is wide.',
    description:
      'Approach a narrow gap, snap the quad 90° onto its side just before it, and fly through sideways. On its side the quad has no lift, so it falls a little: snap back level right after the gap and catch the drop with throttle.',
    start: { altitude: 5, speed: 12 },
    scene: 'gap',
    diagram: 'top',
    gateAt: 0.62,
    segments: [
      { d: 0.35, thr: C12, title: 'Approach', label: 'Line up with the gap' },
      { d: 0.134, thr: 0.1, roll: 1, ramp: 0.03, title: 'Snap sideways', label: 'FULL roll right to 90°' },
      { d: 0.4, thr: 0.05, title: 'Through', label: 'Hold it on its side through the gap' },
      { d: 0.134, thr: 0.1, roll: -1, ramp: 0.03, title: 'Snap back', label: 'FULL roll left to level' },
      { d: 0.45, thr: 0.75, title: 'Catch it', label: 'Throttle up to stop the drop' },
      { d: 0.35, thr: C12, title: 'Fly on', label: 'Cruise away' },
    ],
    tips: ['Practice the snap and snap-back in open air before trying a real gap.', 'Aim a little high: you lose height while sideways.'],
    mistakes: ['Snapping too early and falling below the gap', 'Over-rotating past 90°'],
    prerequisites: ['roll', 's-turn'],
  },
];

export const trickById = (id: string) => TRICKS.find((t) => t.id === id);
