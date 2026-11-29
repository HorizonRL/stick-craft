import type { Tag } from './tricks.ts';

/**
 * The trick encyclopedia: every named trick gathered from the FPV community that does not have a
 * full stick breakdown yet. Definitions are paraphrased from the cited source; entries without one
 * are listed by name only. Nothing here has invented stick inputs.
 */

export type SourceId = 'prowhooper' | 'rotorriot' | 'iflight' | 'trickindex' | 'getfpv' | 'droneu' | 'fpvtricksdb' | 'fpvcompass' | 'multigp';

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
  fpvtricksdb: { name: 'FPV Tricks DB', url: 'https://fpvtricksdb.com/' },
  fpvcompass: { name: 'FPV Compass trick index', url: 'https://www.fpv-compass.xyz/tricks' },
  multigp: { name: 'MultiGP race course obstacles', url: 'https://www.multigp.com/multigp-drone-race-course-obstacles/' },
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

/**
 * Every other named trick we gathered now has a full stick breakdown (see tricks.ts and specs/).
 * These are the only ones left: each exists only as a name and a video title in the community trick
 * index, with no written definition anywhere we could find, so we do not guess at their inputs.
 */
export const CATALOG: CatalogEntry[] = [
  { name: 'Death Spiral', family: 'Community', tags: ['freestyle'], source: 'trickindex' },
  { name: 'Superman Flip', family: 'Community', tags: ['freestyle'], source: 'trickindex' },
  { name: 'Khalifa Loop', family: 'Community', tags: ['freestyle'], source: 'trickindex' },
  { name: 'The Ellipse', family: 'Community', tags: ['freestyle'], source: 'trickindex' },
  { name: 'Inward Flip', family: 'Community', tags: ['freestyle'], source: 'trickindex' },
  { name: 'Bhop', family: 'Community', tags: ['freestyle'], source: 'trickindex' },
  { name: 'Drunk Slalom', family: 'Community', tags: ['freestyle'], source: 'trickindex' },
  { name: 'Pile ou Face', family: 'Community', tags: ['freestyle'], source: 'trickindex' },
  { name: 'Coin Flip', family: 'Community', tags: ['freestyle'], source: 'trickindex' },
  { name: 'Ladder Climb', family: 'Community', tags: ['freestyle'], source: 'trickindex' },
];

export const LEVEL_DIFFICULTY: Record<Level, number> = { Beginner: 2, Novice: 3, Intermediate: 5, Advanced: 7, Master: 9 };
