// Side stories around the city (docs/story.md), ids q01..q20. They open as the main story moves on.
import type { HomeMission } from './types';
import { SIDES1 } from './sides1';
import { SIDES2 } from './sides2';
import { SIDES3 } from './sides3';
import { SIDES4 } from './sides4';

export const SIDE_MISSIONS: HomeMission[] = [...SIDES1, ...SIDES2, ...SIDES3, ...SIDES4];
/** @deprecated kept for older imports; every side story now lives in SIDE_MISSIONS. */
export const HOME_MISSIONS: HomeMission[] = [];
export const TOWN_MISSIONS: HomeMission[] = SIDE_MISSIONS;
