import type { Spec } from '../build.ts';
import { LOOP_SPECS } from './loops.ts';
import { FREESTYLE_SPECS } from './freestyle.ts';
import { CONTACT_SPECS } from './contact.ts';
import { COMMUNITY_SPECS } from './community.ts';

/** Every trick authored as a spec (definition + tunable knobs). */
export const ALL_SPECS: Spec[] = [...LOOP_SPECS, ...FREESTYLE_SPECS, ...CONTACT_SPECS, ...COMMUNITY_SPECS];
