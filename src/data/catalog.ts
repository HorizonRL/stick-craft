/** Where trick definitions come from. Each trick page credits and links its source. */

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
