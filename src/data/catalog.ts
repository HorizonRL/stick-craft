import type { Tag } from './tricks.ts';

/**
 * The trick encyclopedia: every named trick gathered from the FPV community that does not have a
 * full stick breakdown yet. Definitions are paraphrased from the cited source; entries without one
 * are listed by name only. Nothing here has invented stick inputs.
 */

export type SourceId = 'prowhooper' | 'rotorriot' | 'iflight' | 'trickindex' | 'getfpv' | 'droneu';

export const SOURCES: Record<SourceId, { name: string; url: string }> = {
  prowhooper: { name: 'Prowhooper trick encyclopedia', url: 'https://prowhooper.com/all-tricks/' },
  rotorriot: { name: 'Rotor Riot Tricktionary', url: 'https://rotorriot.com/blogs/tutorials-guides/fpv-freestyle-tricktionary' },
  iflight: {
    name: 'iFlight (national championship trick tiers)',
    url: 'https://www.iflight.com/en-WHAT-IS-FPV-FREESTYLE-AND-HOW-IS-IT-DIFFERENT-THAN-DRONE-RACING-blog1.html',
  },
  trickindex: { name: 'Community freestyle trick index', url: 'https://get-the-manual.github.io/fpv/30_Polety/20_Obuchenie_tryukam' },
  getfpv: { name: 'GetFPV: the eight common track elements', url: 'https://www.getfpv.com/learn/fpv-flight-academy/drone-racing-the-eight-common-track-elements/' },
  droneu: { name: 'Drone U: types of shots in drone cinematography', url: 'https://www.thedroneu.com/blog/types-of-shots-in-drone-cinematography/' },
};

export type Level = 'Beginner' | 'Novice' | 'Intermediate' | 'Advanced' | 'Master';
export const LEVELS: Level[] = ['Beginner', 'Novice', 'Intermediate', 'Advanced', 'Master'];

export interface CatalogEntry {
  name: string;
  family: string;
  level?: Level;
  tags: Tag[];
  /** paraphrased definition from the source, if it gives one */
  description?: string;
  source: SourceId;
  /** some entries can never be broken down here (contact with walls, ground, perches) */
  contact?: boolean;
}

const pw = (name: string, family: string, level: Level, description?: string, extra: Partial<CatalogEntry> = {}): CatalogEntry => ({
  name,
  family,
  level,
  tags: ['freestyle'],
  description,
  source: 'prowhooper',
  ...extra,
});

export const CATALOG: CatalogEntry[] = [
  // ---------- Prowhooper: open air ----------
  pw('Cubik’s Rube', 'Open Air', 'Intermediate'),
  pw('Snapback', 'Open Air', 'Novice'),
  pw('Inverted Uh-uh', 'Open Air', 'Intermediate'),

  // ---------- Prowhooper: powerloops ----------
  pw('Power Split', 'Powerloops', 'Intermediate'),
  pw('Power Flip', 'Powerloops', 'Intermediate'),
  pw('Reversed Power Flip', 'Powerloops', 'Intermediate'),
  pw(
    'Power Swap',
    'Powerloops',
    'Intermediate',
    'Half a power loop, a 180° roll while looking at the sky, then the second half of a Matty flip back under the object. Also called a "Failrani".',
  ),
  pw('Power Switch', 'Powerloops', 'Advanced'),
  pw('Loop to Matty', 'Powerloops', 'Advanced'),
  pw('Inverted 360 Powerloop', 'Powerloops', 'Master'),
  pw(
    'Barani',
    'Powerloops',
    'Master',
    'Half a power loop so the horizon sits in the top half of the view, a precise 180° inverted yaw spin, then a Matty flip back under the object.',
  ),
  pw('Beginner Switch', 'Powerloops', 'Beginner'),
  pw('Immelloop', 'Powerloops', 'Intermediate'),
  pw('Immelmatt', 'Powerloops', 'Advanced'),
  pw('Rollani', 'Powerloops', 'Master'),
  pw('Flipani', 'Powerloops', 'Master'),

  // ---------- Prowhooper: maverick loops ----------
  pw('Maverick Loop', 'Maverick Loops', 'Beginner'),
  pw('Mavvy Roll', 'Maverick Loops', 'Novice'),
  pw('Half Mavvy', 'Maverick Loops', 'Advanced'),
  pw('Mavik’s Loop', 'Maverick Loops', 'Advanced'),
  pw('Mavani', 'Maverick Loops', 'Advanced'),
  pw('Donkey Loop', 'Maverick Loops', 'Master'),
  pw('Mavvelmann', 'Maverick Loops', 'Novice'),

  // ---------- Prowhooper: matty flips ----------
  pw('Beginner Matty', 'Matty Flips', 'Beginner'),
  pw('Matty Twister', 'Matty Flips', 'Intermediate'),
  pw('540 Half Matty', 'Matty Flips', 'Advanced'),
  pw('Matty 360', 'Matty Flips', 'Advanced'),
  pw('Forani', 'Matty Flips', 'Advanced'),
  pw('Anti Matty', 'Matty Flips', 'Novice'),
  pw('Power Matty', 'Matty Flips', 'Intermediate'),
  pw('Matty Roll', 'Matty Flips', 'Advanced'),

  // ---------- Prowhooper: split S ----------
  pw('540 Split S', 'Split S', 'Novice'),
  pw('Splitback', 'Split S', 'Intermediate'),
  pw('Split Yaw', 'Split S', 'Intermediate'),
  pw('Split Stall Matty Rewind', 'Split S', 'Intermediate'),

  // ---------- Prowhooper: pole dancing ----------
  pw('Side-Lock Rewind', 'Pole Dancing', 'Beginner'),
  pw('Whiplash', 'Pole Dancing', 'Beginner'),
  pw('Pole Dance', 'Pole Dancing', 'Advanced'),
  pw(
    'Trippy Spin',
    'Pole Dancing',
    'Intermediate',
    'Start with a Cradle. Once inverted with the object at the top of the screen, orbit it with coordinated roll and opposite yaw, keeping it top-center.',
    { tags: ['freestyle', 'proximity'] },
  ),
  pw(
    'Trippy Switch',
    'Pole Dancing',
    'Intermediate',
    'One inverted Trippy Spin orbit, then a throttle blip and a switch of the roll/yaw coordination to orbit the other way.',
    { tags: ['freestyle', 'proximity'] },
  ),
  pw('Double Rolling Trippy Spin', 'Pole Dancing', 'Master'),

  // ---------- Prowhooper: jump ropes ----------
  pw('Jump Rope', 'Jump Ropes', 'Beginner'),
  pw('Cinnamon Roll', 'Jump Ropes', 'Beginner'),
  pw('Burrito Roll', 'Jump Ropes', 'Novice'),
  pw(
    'Side Loop',
    'Jump Ropes',
    'Novice',
    'A 90° yaw as you pass under the object, then throttle and roll toward it to go over inverted; cut throttle while holding the roll and level out as you pass back under.',
  ),
  pw('Double Dutch', 'Jump Ropes', 'Intermediate'),

  // ---------- Prowhooper: rewinds ----------
  pw(
    'Stall Rewind',
    'Rewinds',
    'Beginner',
    'Climb toward a tall object, cut throttle to stall just before it, then descend and retrace your path with throttle.',
  ),
  pw('Stall Flip Rewind', 'Rewinds', 'Novice'),
  pw('Stall 360 Rewind', 'Rewinds', 'Novice'),
  pw(
    'Stall Matty Rewind',
    'Rewinds',
    'Intermediate',
    'Fly past the object and climb halfway up it, cut throttle just before stalling into a segmented front flip, and finish with a Matty motion flying backward past it.',
  ),
  pw('Stall Half Matty Rewind', 'Rewinds', 'Intermediate'),
  pw('Stall 540 Half Matty Rewind', 'Rewinds', 'Advanced'),

  // ---------- Prowhooper: wall tricks (contact) ----------
  pw('Wall Ride', 'Wall Tricks', 'Beginner', 'Glide along a wall as close as you can without touching it.', {
    tags: ['freestyle', 'proximity'],
    source: 'rotorriot',
  }),
  pw('Wall Tap', 'Wall Tricks', 'Beginner', undefined, { contact: true, tags: ['freestyle', 'proximity'] }),
  pw('Roll Tap', 'Wall Tricks', 'Novice', undefined, { contact: true, tags: ['freestyle', 'proximity'] }),
  pw('Loop Tap', 'Wall Tricks', 'Intermediate', undefined, { contact: true, tags: ['freestyle', 'proximity'] }),
  pw('Ceiling Tap', 'Wall Tricks', 'Intermediate', undefined, { contact: true, tags: ['freestyle', 'proximity'] }),
  pw(
    'Reverse Wall Ride',
    'Wall Tricks',
    'Intermediate',
    'Approach as for a wall ride, quickly turn to face backward (180° yaw, or a 180° roll plus 180° flip), then roll smoothly toward the wall to level out.',
    { tags: ['freestyle', 'proximity'] },
  ),
  pw('Downtown Tap', 'Wall Tricks', 'Intermediate', undefined, { contact: true, tags: ['freestyle', 'proximity'] }),
  pw('Maverick Tap Rewind', 'Wall Tricks', 'Advanced', undefined, { contact: true, tags: ['freestyle', 'proximity'] }),
  pw('Power Switch Tap', 'Wall Tricks', 'Advanced', undefined, { contact: true, tags: ['freestyle', 'proximity'] }),

  // ---------- Prowhooper: gaps ----------
  pw(
    'Reverse Knife Edge',
    'Gaps',
    'Intermediate',
    'Toward a gap 2–4× the quad’s size, a simultaneous 90° roll and 180° pitch so you go through backwards on your side, then roll level.',
    { tags: ['freestyle', 'proximity'] },
  ),
  pw('Ninja Star', 'Gaps', 'Advanced', undefined, { tags: ['freestyle', 'proximity'] }),

  // ---------- Prowhooper: miscellaneous ----------
  pw('Face Punch', 'Miscellaneous', 'Beginner'),
  pw('Slide Disarm', 'Miscellaneous', 'Novice', undefined, { contact: true }),
  pw('Perch', 'Miscellaneous', 'Novice', 'Land on top of something with an accurate, well-timed touchdown.', { contact: true, source: 'rotorriot' }),
  pw('Eject Roll', 'Miscellaneous', 'Novice'),
  pw('Stellar Eject Roll', 'Miscellaneous', 'Advanced'),
  pw('Blind Loop', 'Miscellaneous', 'Intermediate'),
  pw('True Barani', 'Miscellaneous', 'Intermediate'),

  // ---------- Rotor Riot ----------
  {
    name: 'Wall Bonk',
    family: 'Contact',
    tags: ['freestyle', 'proximity'],
    description: 'Use the bottom of the quad to touch walls or ceilings mid-line.',
    source: 'rotorriot',
    contact: true,
  },
  {
    name: 'Slides / Grinds',
    family: 'Contact',
    tags: ['freestyle'],
    description: 'Slide the quad along rails, floors and similar surfaces.',
    source: 'rotorriot',
    contact: true,
  },

  // ---------- iFlight championship tiers ----------
  {
    name: 'Gap Pass Flip / Roll',
    family: 'Gaps',
    level: 'Intermediate',
    tags: ['freestyle', 'proximity'],
    description: 'A flip or roll while passing through a gap.',
    source: 'iflight',
  },
  {
    name: 'Power Loop Through a Gap',
    family: 'Powerloops',
    level: 'Advanced',
    tags: ['freestyle', 'proximity'],
    description: 'A power loop through a small or tiny gap.',
    source: 'iflight',
  },
  {
    name: 'Proximity Flip',
    family: 'Proximity',
    level: 'Advanced',
    tags: ['freestyle', 'proximity'],
    description: 'A flip close to or over an object while keeping it in the camera view.',
    source: 'iflight',
  },
  {
    name: 'Knife-Edge Flip',
    family: 'Open Air',
    level: 'Advanced',
    tags: ['freestyle'],
    description: 'A vertical flip end over end, like a cartwheel.',
    source: 'iflight',
  },
  {
    name: 'Knife-Edge Proximity',
    family: 'Proximity',
    level: 'Advanced',
    tags: ['freestyle', 'proximity'],
    description: 'Flipping over an object on a vertical axis.',
    source: 'iflight',
  },
  {
    name: 'Rail Slide',
    family: 'Contact',
    level: 'Advanced',
    tags: ['freestyle'],
    description: 'A deliberate skid along the ground or an obstacle, with a flip.',
    source: 'iflight',
    contact: true,
  },

  // ---------- community trick index (names only) ----------
  ...[
    'Corkscrew (freestyle)',
    'Death Spiral',
    'Superman Flip',
    'Khalifa Loop',
    'Vortex (Toilet Flush)',
    'The Ellipse',
    'Inward Flip',
    'Bhop',
    '360 Flip',
    'Maverick to Matty',
    'Drunk Slalom',
    'Roll Backwards',
    'Trippy Rewind',
    'Ladder Climb',
    'Coin Flip',
    'Backward Climb',
    'Split S Rewind',
    'Side Rewind',
    'Dolphin Dive',
    'Boomerang',
    'Wide Boomerang',
    'Infinite Boomerang',
    'Inverse HalfCube',
    'Pile ou Face',
    'Inverse to Matty',
    'Flat Yaw',
  ].map((name): CatalogEntry => ({ name, family: 'Community', tags: ['freestyle'], source: 'trickindex' })),

  // ---------- racing elements ----------
  // names from GetFPV's list of common track elements (its page could not be read, so no definitions)
  ...['Reverse Split-S', 'Corkscrew (race)', 'Carousel', 'Ladder', 'Hurdle'].map(
    (name): CatalogEntry => ({ name, family: 'Race elements', tags: ['race'], source: 'getfpv' }),
  ),
  {
    name: 'Sideways Power Loop',
    family: 'Race elements',
    tags: ['race'],
    description: 'A power loop on its side, used to link two stacked gates faster than a full loop and re-align.',
    source: 'getfpv',
  },

  // ---------- cinematic shots ----------
  {
    name: 'Helix',
    family: 'Cinematic shots',
    tags: ['cinematic'],
    description: 'Orbit the subject while climbing or descending, about one circle every 8–12 seconds.',
    source: 'droneu',
  },
  {
    name: 'Diagonal Rise with Yaw',
    family: 'Cinematic shots',
    tags: ['cinematic'],
    description: 'Climb diagonally from a low corner, starting a slow yaw halfway.',
    source: 'droneu',
  },
  {
    name: 'Fly-Through Reveal',
    family: 'Cinematic shots',
    tags: ['cinematic', 'proximity'],
    description: 'Descend in a straight line through a gap, then level out on the subject.',
    source: 'droneu',
  },
  {
    name: 'Follow / Chase',
    family: 'Cinematic shots',
    tags: ['cinematic'],
    description: 'Trail a moving subject at a steady distance, matching its speed before recording.',
    source: 'droneu',
  },
  {
    name: 'Side Follow',
    family: 'Cinematic shots',
    tags: ['cinematic'],
    description: 'Fly parallel to a moving subject, 6–18 m to the side, holding the distance.',
    source: 'droneu',
  },
  {
    name: 'Parallax Orbit',
    family: 'Cinematic shots',
    tags: ['cinematic', 'proximity'],
    description: 'An orbit with a near object kept 3–6 m away so it sweeps across the frame.',
    source: 'droneu',
  },
];

export const LEVEL_DIFFICULTY: Record<Level, number> = { Beginner: 2, Novice: 3, Intermediate: 5, Advanced: 7, Master: 9 };
