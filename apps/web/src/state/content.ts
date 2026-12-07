// One place where the game reads story content. In production this is exactly the shared content;
// in development an end-to-end script can inject sample beats (window.__sajag.inject) while the
// writers are still working, without any fixture living in the shared package.
import { CHAPTERS, SIDE_MISSIONS, type Chapter, type HomeMission } from '@sajag/shared';

let beats: Chapter[] = CHAPTERS;
let sides: HomeMission[] = SIDE_MISSIONS;
let version = 0;

export const BEATS = () => beats;
export const SIDES = () => sides;
/** Bumps whenever content changes, so cached derivations can rebuild. */
export const contentVersion = () => version;

export function injectContent(b: Chapter[], s: HomeMission[]) {
  if (!import.meta.env.DEV) return;
  beats = b; sides = s; version++;
}
