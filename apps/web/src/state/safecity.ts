// Safe City: crime hotspots around Palanpur, online and on the street (content: CITY_HOTSPOTS in
// packages/shared/src/content/caseboard.ts). Each is cleared by a beat or side story. When the gang is
// taken down (TAKEDOWN_BEAT) and every hotspot is clear, the award beat (AWARD_BEAT) opens.
import { AWARD_BEAT, CITY_HOTSPOTS, PHONE_SCRIPTS, TAKEDOWN_BEAT, type ChapterProgress, type CityHotspot, type WorldState } from '@sajag/shared';
import { isDoneOrSkipped } from './caseboard';

type Flags = WorldState['flags'];

export interface HotspotView extends CityHotspot { cleared: boolean; x?: number; z?: number }

export function hotspots(progress: ChapterProgress[], flags: Flags, locations?: Record<string, { x: number; z: number }>): HotspotView[] {
  return CITY_HOTSPOTS.map((h) => {
    const l = locations?.[h.location];
    return { ...h, cleared: isDoneOrSkipped(progress, flags, h.clearedBy), ...(l ? { x: l.x + (h.dx ?? 0), z: l.z + (h.dz ?? 0) } : {}) };
  });
}

export function safeCity(progress: ChapterProgress[], flags: Flags) {
  const list = hotspots(progress, flags);
  const cleared = list.filter((h) => h.cleared).length;
  return { cleared, total: list.length, percent: Math.round((cleared / list.length) * 100), open: list.filter((h) => !h.cleared) };
}

/** The award waits until the gang is down and the whole city is safe. */
export function awardReady(progress: ChapterProgress[], flags: Flags) {
  return isDoneOrSkipped(progress, flags, TAKEDOWN_BEAT) && safeCity(progress, flags).open.length === 0;
}
export { AWARD_BEAT };

/** Black Kite warnings (w1, w2...) the player answered with a safe choice. */
export function warningsHandled(flags: Flags): number {
  return PHONE_SCRIPTS.filter((sc) => /^w\d/.test(sc.id) && sc.choices?.some((c) => c.good && flags['pa:' + sc.id] === c.id)).length;
}
